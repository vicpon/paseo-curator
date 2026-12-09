Curator automatically turns lessons from completed Paseo work into reusable skills that future agents can use. It can preserve a corrected command, a debugging workflow that worked, or a missing tool constraint, so the next session can build on that result.

It does not create a skill after every turn. After a source agent accumulates **10 unique tool calls** across completed turns, Curator queues the threshold-crossing completed turn for a background review. The reviewer is instructed to prefer patching an existing skill before creating one. A review with no durable lesson records `nothing_to_save` and stays silent. Applied changes add **Self-improvement review — updated \<skills\>** to the source timeline; terminal failures add **Curator review failed**.

## Requirements and setup

- Paseo daemon and app with the plugin APIs used by SDK `0.16.0-beta.2`; the manifest declares `>=0.16.0-beta.2`. This minimum does not guarantee compatibility with future breaking releases. Native confinement was checked on Linux with Paseo `0.19.2` and Claude Code `2.1.330`; historical screenshots predate this policy; macOS and Windows were not checked.
- Node.js **22.13.0 or later**, with built-in `node:sqlite`. Git preparation also needs npm on the daemon's PATH.
- An enabled, ready Claude provider with working credentials, access to the selected model, the Claude Code CLI, and actual session support for MCP servers and tool invocations. Reviews consume that provider's quota and may incur usage costs. Readiness alone does not verify credentials or model access.

Reviews first use the source agent's exact provider and model when submission-only access can be enforced. Currently Claude is the verified provider. In **Settings → Plugins → Curator**, **Review provider** selects an explicit alternative if the source route cannot run. It offers only enabled, ready providers with a verified native policy and enumerated models; unsupported saved providers remain inactive. **None** is the default: it disables this alternative, not source-route reviews. **Review model** optionally pins a model; otherwise Curator resolves the selected provider's default. Refresh preserves selections. Disabled/unavailable choices cannot silently switch to another route.

Clearing or changing consent prevents subsequent guarded work when settings are rechecked before sending and during submission/apply. Data already transmitted cannot be recalled. If no supported route can run, Curator records nonfailure queue and audit outcome `skipped` with reason `submission-only-policy-unavailable` (or `native-startup-unavailable` when native initialization fails), sends no source prompt, and does not retry. This differs from a model submitting `nothing_to_save`. Model discovery must succeed for the alternative route.

## Structured review interaction

The reviewer submits through an identity-bound `submit_review` tool. Invalid schema or exact-text arguments return feedback to the same running reviewer for correction within its budget. A review with no lesson must explicitly submit `nothing_to_save` with no operations. Missing submission is a failure; unavailable session capabilities or tool attachment cause a skip before source transmission; final assistant prose never determines success and there is no freeform JSON fallback.

Only the exact plugin-created reviewer and current queue attempt can submit. The plugin retains pre-review snapshots and checks paths, provenance, locks and current authorization through its guarded manager. It records accepted changes and their audit before reporting tool success, so a later provider error cannot hide committed work. Duplicate submissions apply once. Receipts reconcile interrupted database completion; failed rollback needs manual reconciliation. Existing failed reviews are not automatically replayed by this protocol change.

## Security and data

The receiving provider gets a bounded excerpt of the completed turn and a skill index containing names, descriptions and SKILL.md hashes. The excerpt can contain messages, reasoning, tool calls/results, file contents, credentials, secrets and personal information. Size limits do not redact sensitive content. All review routes additionally receive captured skill-file text, bounded to **120,000 serialized characters**; hidden-path and non-text filters are not secret detection.

The reviewer retains the source workspace identity with a native **submission-only** main-agent allowlist. Only `mcp__paseo__submit_review` is callable; native reads, writes, commands, agent commands and unrelated MCP tools are excluded. Plugin-owned snapshots supply bounded skill context. Reviewer-only launch settings disable automatic skills, user/project memory and CLAUDE.md, hooks, attachment expansion and configured MCP discovery; host-managed policy context may still apply. Submission feedback goes to the provider under its data policy and your account settings. Codex and OpenCode lack sufficient exposed native controls for this policy; other providers have no verified adapter and are skipped. See the [provider matrix](docs/routing.md). The plugin itself is trusted, unsandboxed daemon code with filesystem, process and network access.

Path checks, version checks, locks, atomic writes and rollback apply **only to plugin-applied** structured operations; the native allowlist independently restricts model tool access. Locks do not exclude external editors.

## Storage and limits

Skills live in `~/.agents/skills/`. Reviews can patch user-owned skills and add or remove their support files. Only skills marked `created_by: paseo-curator` can be archived by Curator; maintenance marks them stale after 14 inactive days and moves them to `.archive/` after 30, based on Curator's telemetry.

Queue, cadence, telemetry and audit metadata live in `~/.paseo/plugins/curator/curator.sqlite`; mutation intents and receipts live in `.paseo-curator/` under the skill root. Audits record outcomes, identifiers, skill names, counts and hashes, not raw review transcripts. Paseo and the provider separately retain agent history according to their own settings.

Defaults are one reviewer at a time, at most 20 operations, four submission calls within a five-minute submission window per attempt, and three queue attempts. Provider execution waits are capped separately at five minutes after discovery/session creation, so opening the session adds time. These values and storage paths are built in. Curator never auto-approves permission requests. A reviewer that reports a permission stop or reaches the five-minute timeout is archived and loses submission authority. Ambiguous recovery needs manual reconciliation, and rollback uses UTF-8 text rather than byte-preserving binary restoration. Timeline notices do not survive daemon restart; durable audit outcomes remain.

Curator stores bounded source excerpts in its SQLite queue until completion or expiry (24 hours; at most 100 captures). The database and SQLite sidecars are owner-only. Terminal outcomes remove excerpts logically; SQLite pages, WAL, backups and provider history have separate retention. Captures preserve exact source identity across provider-history replacement. See [capture retention, operator deletion, and reliability limits](docs/review-reliability.md).
