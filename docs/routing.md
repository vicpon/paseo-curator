# Submission-only reviewer routing

Curator requires native model tool confinement. It preserves the exact source provider/model
only when a verified policy can expose **only** `mcp__paseo__submit_review`. Ask/plan labels,
preapproval lists, permission notification hooks and prompt instructions do not establish this
boundary. Ordinary source-agent configuration and permissions are unchanged.

## Provider matrix

| Provider | Current route | Verified control or upstream gap |
| --- | --- | --- |
| Claude | Supported on the tested native runtime, subject to checks on every review | Native `--agents` defines a fresh custom agent with `tools: ["mcp__paseo__submit_review"]`; `--agent` selects that definition for the main thread. This exact allowlist excludes built-in Read/Write/Bash, agent commands and unrelated MCP tools, including other tools on Paseo's injected server. `allowedTools` separately preapproves submission; it is not the confinement control. |
| Codex | Skipped | Paseo's strict provider schema exposes sandbox/approval controls but no native command-tool disable control. Read-only sandboxing still permits reads and commands. MCP `enabled_tools` filtering alone does not satisfy this policy. |
| OpenCode | Skipped | The exposed strict permission-object schema lacks a wildcard with an exact MCP exception. The bare `permission: "deny"` path appends wildcard denial after preapproved grants, denying submission too. Enumerating known native tools would leave unrelated/future MCP tools unconfined. |
| Other native, ACP, custom or plugin providers | Skipped | No verified adapter is implemented. Readiness or a provider name never implies confinement support. No invented capability flag is consulted. |

The official sources checked on 2026-12-06 are:

- [Claude main-thread agent restrictions](https://code.claude.com/docs/en/sub-agents): `--agent`, MCP tool selectors and definition precedence.
- [Claude CLI controls](https://code.claude.com/docs/en/cli-reference) and [environment controls](https://code.claude.com/docs/en/env-vars).
- [Paseo provider options](https://paseo.sh/docs/sdk/provider-options.md) and [plugin hooks](https://paseo.sh/docs/plugins/hooks.md).
- Current official Paseo source at `ad738c02b545eeb26cbbad3954c5fa775e9313c4`: [Claude](https://github.com/getpaseo/paseo/blob/ad738c02b545eeb26cbbad3954c5fa775e9313c4/packages/server/src/server/agent/providers/claude/options.ts), [Codex](https://github.com/getpaseo/paseo/blob/ad738c02b545eeb26cbbad3954c5fa775e9313c4/packages/server/src/server/agent/providers/codex/options.ts), [OpenCode](https://github.com/getpaseo/paseo/blob/ad738c02b545eeb26cbbad3954c5fa775e9313c4/packages/server/src/server/agent/providers/opencode/options.ts).
- OpenCode's pinned [native permission evaluator](https://github.com/anomalyco/opencode/blob/v1.14.46/packages/opencode/src/permission/evaluate.ts): last matching rule wins. Current OpenCode V2 documentation describes a different ABI; it is not treated as the host adapter's contract.

The plugin depends on SDK `0.16.0-beta.2`. Native live checks used Claude Code `2.1.330`
and Linux Paseo `0.19.2`; other operating systems and CLI versions are not certified by those
observations. `listControls` checks option resolution, not native CLI compatibility. Each
actual reviewer initializes its native command catalog before the source excerpt is sent,
without a model inference turn. A native startup failure or missing tool capability/attachment
produces a skip. The catalog handshake has a 30-second bound; model inference/API failures occur
only in the ordinary review run and retain its normal retry budget. No API key, account or provider is
substituted to make a probe pass; subscription credentials remain on their existing route.

## Authorization and skips

None remains the default and revokes alternative-provider consent. It does not disable
supported source-route reviews. An unsupported source never silently routes elsewhere.
An explicitly selected supported alternative can run only after fresh checks of the saved
provider, optional model and settings revision. Missing pinned models cannot be substituted.
The advertised default model, or first advertised model if none is marked default, is used
only when the user has not pinned one.

Unsupported policies and failed no-source native startup are terminal nonfailure `skipped`
queue and audit outcomes. The audit summary distinguishes `submission-only-policy-unavailable` from
`native-startup-unavailable`, with zero operations and no raw provider error. No source excerpt is sent on these paths. They do
not create a failure timeline notice, retry, or replay when settings later change. This is
separate from the model's explicit `nothing_to_save` verdict. Transient discovery/model/
control errors retain the bounded normal retry budget rather than being labeled unsupported.

Provider readiness, exact resolved native options (including the actual opened-session options) and consent are checked before creation,
before source transmission and during submission/apply. A unique native agent-definition
name avoids collisions with preexisting named agents. Reviewer identity/idempotency remains
bound to source, turn, route, policy version and queue attempt, not that random name.
No model turn occurs before source transmission; the startup handshake has no apply authority.
Reviewer sessions are archived and submission bindings revoked when the attempt ends.

Settings offer only enabled, ready, policy-validated providers with enumerated models.
Refresh never saves a substitute or erases consent. Unsupported saved choices remain inactive;
None remains usable while discovery is pending. The selector has no diagnostic provider list.

## Prompt data and retention

Every source review receives the bounded completed-turn excerpt, skill index and up to
120,000 serialized characters of exact plugin-owned skill-file snapshots. Hidden paths and
binary-looking files are omitted; bounds do not redact credentials, secrets or personal data.
No native skill-reading tool is required or available. Omitted files cannot be inspected.

Reviewer-only environment disables attachment expansion, automatic memory and user/project
CLAUDE.md loading. Native launch flags disable skills/commands, filesystem settings/hooks
and configured MCP discovery. Host/provider managed instructions and trusted plugin system prompts may still apply; bounds describe Curator-owned payload. The main-agent
allowlist also excludes any unrelated MCP tools that other plugins inject. Plugins and the
host remain trusted, unsandboxed software; this is model tool confinement, not an OS sandbox
for malicious provider binaries or host plugins.

Source captures retain their existing 24-hour/100-row bounds and owner-only SQLite files;
all terminal states, including skipped, delete their captures logically. SQLite pages, WAL,
backups, provider sessions and generated skills have separate retention. Migration 5 preserves
queue identities, ordering, captures, witnesses and audit rows while adding skipped outcomes.

## Guarded submission and verification

The one callable tool remains identity-bound to the reviewer/source/turn/current claim.
Malformed proposals receive bounded value-free feedback for repair through the same tool,
up to four submissions and five minutes. Normal no-op submissions remain supported. No final
prose or model-provided identity grants authority. Exact snapshots, stale checks, locks,
provenance, path containment, receipts, idempotency and crash reconciliation remain in place.

Automated tests exercise real pinned hook serialization, native provider control resolution,
MCP schema conversion/invocation, unknown-provider skip with no retry, fresh consent and
policy revocation, source isolation, migration/reopen and existing crash/duplicate guarantees.
The opt-in `tests/live-confinement.test.ts` uses the actual Claude provider and native CLI with
real pinned Paseo hooks/MCP bridge, isolated synthetic source/skills/SQLite and a writable
canary. It asserts the native init inventory contains exactly one tool, an error followed by
accepted repair, no unrelated handler calls, a durable no-op audit and an unchanged canary.
Native provider inference is separate from ordinary scripted inference tests.

Live evidence and RED/GREEN logs stay in Hermes scratch. No production plugin install/reload,
daemon restart, account/config change, merge or external registry reply is part of this branch.
The existing published native settings screenshots are historical. Current copy and selector
behavior are covered by component regressions and [opt-in fixture pixel regressions](../tests/ui/README.md); a new native screenshot awaits an authorized
rollout. Browser fixture captures must not be presented as native screenshots.

## Independent review record

| Reviewer | Round | Result and resolution |
| --- | --- | --- |
| GPT | Initial implementation | Requested native startup compatibility proof and an explicit malformed-repair assertion. |
| Claude | Initial implementation | Requested transient-error separation, actual create-option verification, cleanup and stronger probe assertions; identified capture ordering/privacy and disclosure precision concerns. |
| GPT and Claude | Changed-area re-review | Passed the actual effective-options check, real SDK wire mapping, no-source native catalog handshake, distinct skipped reasons, preserved retries, claim/audit migration and exact repair sequence. |
| GPT and Claude | Visual-test review | Passed fixture-only scope; checks use explicit reported color-distance tolerance and cannot be optimized away by Python. |

Controller verification: 441 standard tests pass; the opt-in native inference probe passes
separately. Four retained-baseline fixture comparisons (desktop/compact × refresh/reload)
report zero detected changed pixels at color-distance threshold 0.1. Typecheck, real
production-entry compilation and package validation pass. These local observations do not
stand in for CI on a published commit or a new native settings capture.
