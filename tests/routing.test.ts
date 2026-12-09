import { liveSnapshot, routingSnapshot, routingModels, routingControls } from "./routing-fixtures";
import { describe, expect, expectTypeOf, it, vi } from "vitest";
import type { PluginHookContext } from "@getpaseo/plugin/server";
import type { RoutingProviders } from "../shared/routing";
import { discoverRoutingProviders } from "../shared/routing";
import { createPaseoApi } from "@getpaseo/client";
import type { DaemonClient } from "@getpaseo/client/internal/daemon-client";

const families = ["claude", "codex", "opencode", "omp", "hermes", "glm-acp-agent", "arbitrary-provider"];
const providers = () => ({
  waitForReady: vi.fn(async () => routingSnapshot([
    ...families.map(provider => ({ provider, status: "ready" as const, enabled: true })),
    { provider: "disabled", status: "ready" as const, enabled: false },
    { provider: "unavailable", status: "unavailable" as const, enabled: true },
  ])),
  listModels: vi.fn(async (provider: string) => routingModels(provider, [{ id: "vendor/model", label: "Model" }])),
  listControls: vi.fn(routingControls),
});

describe("host-owned provider eligibility", () => {
  it("offers only enabled providers with a verified submission-only native policy", async () => {
    const api = providers();
    const catalog = await discoverRoutingProviders(api);
    expect(catalog.filter(p => p.supported).map(p => p.id)).toEqual(["claude"]);
    expect(catalog.some(p => p.id === "disabled")).toBe(false);
    expect(catalog.find(p => p.id === "unavailable")?.supported).toBe(false);
    expect(api.listModels).not.toHaveBeenCalledWith("disabled");
    expect(api.listModels).not.toHaveBeenCalledWith("unavailable");
    expect(api.listModels).toHaveBeenCalledTimes(1);
    expect(api.listModels).toHaveBeenCalledWith("claude");
    expect(api.listControls).toHaveBeenCalledTimes(1);
  });
  it("omits unusable model discovery failures", async () => {
    const api = providers();
    api.listModels.mockRejectedValue(new Error("Models unavailable"));
    const catalog = await discoverRoutingProviders(api);
    expect(catalog.filter(p => p.supported)).toEqual([]);
    expect(catalog.find(p => p.id === "omp")?.models).toEqual([]);
  });
  it("matches the real SDK catalog readiness contract independent of ordering", async () => {
    const api = providers();
    api.waitForReady.mockResolvedValue(liveSnapshot);
    const catalog = await discoverRoutingProviders(api);
    expect(catalog.filter(p => p.supported).map(p => p.id)).toEqual(["claude"]);
    api.waitForReady.mockResolvedValue(routingSnapshot([...liveSnapshot.entries].reverse()));
    expect(await discoverRoutingProviders(api)).toEqual(catalog);
  });
});
it("uses the installed SDK catalog contract", () => {
  expectTypeOf<PluginHookContext["paseo"]["providers"]>().toMatchTypeOf<RoutingProviders>();
});

it.each([
  { name: "advertised default", models: [
    { id: "vendor/first", label: "First" },
    { id: "vendor/default", label: "Default", isDefault: true },
  ], expectedModel: "vendor/default" },
  { name: "first advertised model without a default", models: [
    { id: "vendor/first", label: "First" },
    { id: "vendor/second", label: "Second" },
  ], expectedModel: "vendor/first" },
])("discovers a verified choice through the real SDK using the $name", async ({ models, expectedModel }) => {
  const listProviderControls = vi.fn(async (draft: Parameters<DaemonClient["listProviderControls"]>[0]) => ({
    provider: draft.provider, controls: [], options: draft.providerOptions, error: null,
    fetchedAt: "2040-01-01T00:00:00.000Z", requestId: "controls",
  }));
  const listProviderModels = vi.fn(async (provider: string) => routingModels(provider, models));
  const api = createPaseoApi({
    observeEvents: () => ({ ready: Promise.resolve(), subscribe: () => () => {}, release: async () => {} }),
    getProvidersSnapshot: async () => routingSnapshot([{ provider: "claude", label: "Claude", enabled: true, status: "ready" }]),
    listProviderModels, listProviderControls,
  } as never);
  try {
    const catalog = await discoverRoutingProviders(api.providers);
    expect(catalog).toMatchObject([{ id: "claude", supported: true, models }]);
    expect(listProviderModels).toHaveBeenCalledWith("claude", undefined);
    expect(listProviderControls).toHaveBeenCalledOnce();
    expect(listProviderControls).toHaveBeenCalledWith(expect.objectContaining({
      provider: "claude", model: expectedModel, cwd: ".",
      providerOptions: expect.objectContaining({ allowedTools: ["mcp__paseo__submit_review"] }),
    }), undefined);
    const options = listProviderControls.mock.calls[0][0].providerOptions as { extraArgs: Record<string, string> };
    expect(JSON.parse(options.extraArgs.agents)[options.extraArgs.agent].tools).toEqual(["mcp__paseo__submit_review"]);
  } finally { await api.dispose(); }
});
