import { resolveSubmissionConfig } from "./submission-policy";
import type { PaseoProviderActions } from "@getpaseo/client";

/** Eligibility comes from the host's enabled/ready catalog, not provider families. */
export type RoutingProviders = Pick<PaseoProviderActions, "waitForReady" | "listModels">
  & Partial<Pick<PaseoProviderActions, "listControls">>;

/** Provider-native reviewer controls are supplied only by the verified policy resolver. */
export interface ReviewConfig {
  provider: string;
  options?: Record<string, unknown>;
}

export interface RoutingProvider {
  id: string;
  label: string;
  available: boolean;
  supported: boolean;
  reason: string;
  models: ReadonlyArray<{ id: string; label: string; isDefault?: boolean }>;
}

export async function discoverRoutingProviders(api: RoutingProviders): Promise<RoutingProvider[]> {
  const { entries } = await api.waitForReady({ timeoutMs: 10_000 });
  return Promise.all(entries.filter(entry => entry.enabled).sort((a, b) => a.provider.localeCompare(b.provider)).map(async entry => {
    const available = entry.status === "ready";
    if (!available) return { id: entry.provider, label: entry.label ?? entry.provider, available, supported: false, reason: "Unavailable on this host.", models: [] };
    // Only Claude has a verified native policy. Do not enumerate models for unsupported families.
    if (entry.provider !== "claude" || !api.listControls) return { id: entry.provider, label: entry.label ?? entry.provider, available, supported: false, reason: "Submission-only policy unavailable on this host.", models: [] };
    // Settings expose only usable routes with an enumerated model.
    let models: RoutingProvider["models"] = [];
    try {
      const result = await api.listModels(entry.provider);
      if (!result.error) models = result.models ?? [];
    } catch { /* Fail closed without leaking provider errors. */ }
    if (!models.length) return { id: entry.provider, label: entry.label ?? entry.provider, available, supported: false, reason: "Review models unavailable on this host.", models: [] };
    // The SDK requires provider/model even for controls; preserve model IDs containing slashes.
    const model = models.find(model => model.isDefault) ?? models[0];
    let policy;
    try { policy = await resolveSubmissionConfig(api, `${entry.provider}/${model.id}`, "."); } catch { /* Temporarily unavailable: omit without changing saved consent. */ }
    if (!policy) return { id: entry.provider, label: entry.label ?? entry.provider, available, supported: false, reason: "Submission-only policy unavailable on this host.", models: [] };
    return { id: entry.provider, label: entry.label ?? entry.provider, available, supported: true, reason: "", models };
  }));
}
