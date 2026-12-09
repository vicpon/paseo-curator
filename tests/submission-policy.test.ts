import { expect, it, vi } from "vitest";
import { resolveSubmissionConfig } from "../shared/submission-policy";
import { routingControls } from "./routing-fixtures";

it("resolves a native main-agent exact tool allowlist through real Claude controls", async () => {
  const { ClaudeAgentClient } = await import("../node_modules/@getpaseo/server/dist/server/server/agent/providers/claude/agent.js");
  const logger = { child() { return this; }, debug() {}, info() {}, warn() {}, error() {} };
  const client = new ClaudeAgentClient({ logger: logger as never });
  const api = { listControls: vi.fn(async (draft: any) => {
    const result = await client.listControls({ provider: "claude", model: "claude-opus-5-5", cwd: draft.cwd, providerOptions: draft.providerOptions });
    return { ...result, provider: "claude", error: null } as never;
  }) };
  const config = await resolveSubmissionConfig(api, "claude/claude-opus-5-5", "/scratch");
  expect(config).not.toBeNull();
  const args = config!.options.extraArgs;
  expect(JSON.parse(args.agents!)[args.agent!].tools).toEqual(["mcp__paseo__submit_review"]);
  expect(args["strict-mcp-config"]).toBeNull();
  expect(config!.options.allowedTools).toEqual(["mcp__paseo__submit_review"]);
});
it.each(["codex/model", "opencode/model", "omp/model", "hermes/model", "glm-acp-agent/model", "future/model"])("skips unverified native policy %s without guessing options", async provider => {
  const listControls = vi.fn(routingControls);
  expect(await resolveSubmissionConfig({ listControls }, provider, "/scratch")).toBeNull();
  expect(listControls).not.toHaveBeenCalled();
});
it("fails closed when controls are absent, rejected or modified", async () => {
  expect(await resolveSubmissionConfig({}, "claude/model", "/scratch")).toBeNull();
  for (const listControls of [async () => { throw Error("private"); }, async () => ({ error: "bad" })]) {
    await expect(resolveSubmissionConfig({ listControls } as never, "claude/model", "/scratch")).rejects.toThrow("native-policy-check-unavailable");
  }
  expect(await resolveSubmissionConfig({ listControls: async () => ({ error: null, options: {} }) } as never, "claude/model", "/scratch")).toBeNull();
});

it("rejects inherited extra arguments instead of assuming they preserve the policy", async () => {
  const config = await resolveSubmissionConfig({ listControls: async draft => ({ error: null, options: { ...draft.providerOptions,
    extraArgs: { ...(draft.providerOptions as any).extraArgs, tools: "Bash,Read" } } } as never) }, "claude/model", "/scratch");
  expect(config).toBeNull();
});

it("serializes reviewer options into the real SDK providerOptions wire field and reads effective options", async () => {
  const { createPaseoApi } = await import("@getpaseo/client");
  const config = await resolveSubmissionConfig({ listControls: routingControls }, "claude/model", "/scratch");
  const createAgent = vi.fn(async (request: any) => ({ id: "review", options: request.config.providerOptions }));
  const api = createPaseoApi({ createAgent, getLastServerInfoMessage: () => ({ serverId: "fixture" }) } as never);
  try {
    const handle = await api.agents.create({ config: config!, cwd: "/scratch", background: true });
    expect(createAgent).toHaveBeenCalledWith(expect.objectContaining({ config: expect.objectContaining({
      provider: "claude", model: "model", cwd: "/scratch", providerOptions: config!.options,
    }) }));
    expect(createAgent.mock.calls[0][0].config).not.toHaveProperty("options");
    expect(handle.options).toEqual(config!.options);
  } finally { await api.dispose(); }
});

it("pins the actual OpenCode deny-all resolution gap rather than claiming preapproval is confinement", async () => {
  const { OpenCodeProviderOptionsSchema, buildOpenCodePermissionRules } = await import("../node_modules/@getpaseo/server/dist/server/server/agent/providers/opencode/options.js");
  expect(OpenCodeProviderOptionsSchema.safeParse({ permission: { "*": "deny", paseo_submit_review: "allow" } }).success).toBe(false);
  const rules = buildOpenCodePermissionRules({ permission: "deny" }, { preapproved: [{ kind: "mcp", server: "paseo", tool: "submit_review" }] });
  expect(rules).toEqual([{ permission: "paseo_submit_review", pattern: "*", action: "allow" }, { permission: "*", pattern: "*", action: "deny" }]);
});
