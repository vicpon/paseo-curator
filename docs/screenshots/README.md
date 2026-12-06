# Curator screenshots

## Historical native listing media

- [Routing settings](../../assets/native-routing-settings.png): Review provider and optional Review model, 1060 × 212.
- [Expanded provider menu](../../assets/native-routing-providers.png): None plus the enabled, ready host providers, 1060 × 330.

Captured from the existing Linux Paseo `0.17.0-beta.1` desktop window on 2026-11-20, running Curator from PR #7 at `927ce3d2ec4f7b6dbcbaca92e58c5fceb07efe89`. These captures predate the submission-only reviewer policy. The current helper copy and Claude-only verified provider choices differ; do not use these images as current UI evidence. No live plugin was installed or reloaded for this branch. These are X11 captures, not browser harnesses or generated scenes. Only cropping and a clearly marked opaque redaction of local installation details were applied. The saved Claude/Haiku selection was left unchanged; it is not a required provider or the default. The images contain no project prompts, transcripts, credentials or private workspace names. Raw windows and timeline data remain outside the repository and are not publication assets.

### Missing activity screenshot

The read-only SQLite audit search found positive applied reviews. All available timeline pages were checked for the 17 source agents with such audits; none retained an applied Curator activity item. Three failure items remained on one source agent, appended at 18:31, 18:39 and 18:43 UTC after the current daemon started at 18:06 UTC. They do not prove persistence across a daemon restart. An audit record alone is not a native activity screenshot, so no applied notice was reconstructed, appended or fabricated. A genuine **Self-improvement review — updated …** capture remains outstanding.

### Listing render limitation

The directory-installed plugin shows native settings, but the host detail page reads overview/media/icon from its registry listing. Local manifest assets alone do not prove a complete native registry listing render. See [listing contract and acceptance gaps](../listing.md).

## Historical routing harness screenshots

Genuine browser captures from the [settings harness](../../tests/ui/README.md), using the actual
Curator settings component with HTML host controls and fixture providers/models. These are
not native Paseo screenshots or live provider-confinement evidence. The fixture notice appears
in each capture. Captured 2026-11-20 after selecting Claude and pinning a fixture model, refreshing
providers and reloading the browser.

- [Desktop, 1280px](routing-harness-desktop.png).
- [Compact, 375px](routing-harness-mobile.png), with document width verified as 375px.

See [routing acceptance and limitations](../routing.md) and [documentation index](../README.md).
