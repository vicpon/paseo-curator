import { expect, it, vi } from "vitest";
import { PaseoAdapter } from "../server/paseo-adapter";
import { CuratorOrchestrator } from "../server/orchestrator";
import { CuratorStore } from "../server/store";
import { SkillManager } from "../server/skill-manager";
import { makeTempRoot, cleanupRoot } from "./fixtures";
import { reviewHost } from "./review-host";
import { routingSnapshot, routingModels, routingControls } from "./routing-fixtures";

it("unknown source records one nonfailure skip audit with no create/send or retries", async () => {
  const root = makeTempRoot("unsupported");
  const store = new CuratorStore(":memory:"); const host = reviewHost();
  const create = vi.fn();
  const adapter = new PaseoAdapter({ agents: { ref: vi.fn(), create }, providers: {
    waitForReady: async () => routingSnapshot([{ provider: "future", enabled: true, status: "ready" }]),
    listModels: async provider => routingModels(provider, []), listControls: routingControls,
  } }, undefined, host.reviews);
  const orchestrator = new CuratorOrchestrator({ store, skillManager: new SkillManager(root), schedule: () => {}, listSkills: async () => [],
    adapter: { runCurator: adapter.runCurator.bind(adapter), readWholeTurn: async () => ({ sourceAgentId: "source", turnId: "turn", provider: "future/model", model: null,
      cwd: root, entries: [], usedSkillNames: [], toolIterations: 10 }) } });
  try {
    store.enqueue("source", "turn"); await orchestrator.processPending(); await orchestrator.processPending();
    expect(store.get("source", "turn")).toMatchObject({ status: "skipped", attempts: 1 });
    expect(store.listAudit()).toMatchObject([{ outcome: "skipped", summary: "submission-only-policy-unavailable", operationCount: 0 }]);
    expect(create).not.toHaveBeenCalled();
  } finally { await orchestrator.shutdown(); await host.close(); store.close(); cleanupRoot(root); }
});
