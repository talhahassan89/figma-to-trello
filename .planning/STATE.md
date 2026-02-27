# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-02-25)

**Core value:** Quickly track scattered feedback from design reviews without losing context or recreating information from memory.
**Current focus:** Phase 1 — Foundation and Auth

## Current Position

Phase: 1 of 2 (Foundation and Auth)
Plan: 6 of 6 in current phase (01-04b COMPLETE, 01-04a COMPLETE, 01-03c COMPLETE, 01-03b COMPLETE, 01-03a COMPLETE, 01-02 CODE-COMPLETE, 01-01 VERIFIED)
Status: **PHASE 1 COMPLETE** — All auth foundation work complete; ready for Phase 2
Last activity: 2026-02-27 — 01-04b complete: status confirmation screen and logout dialog
Next: Phase 2 — Feedback collection and Trello board integration

Progress: [██████████████] 100% (Phase 1 foundation and auth complete)

## Performance Metrics

**Velocity:**
- Total plans completed: 6
- Average duration: 40 min
- Total execution time: 240 min

**By Phase:**

| Phase | Plans Complete | Total Plans | Avg Duration |
|-------|---|---|---|
| 01-foundation-and-auth | 6 | 6 | 40 min |

**Recent Trend:**
- Last 6 plans: 01-02 (125 min), 01-03a (15 min), 01-03b (10 min), 01-03c (25 min), 01-04a (12 min), 01-04b (18 min)
- Trend: Fast and stable (focused single-responsibility plans, trending downward)

*Updated after each plan completion*

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.
Recent decisions affecting current work:

- **01-04b Completed Decisions (Phase 1 Final):**
  - Logout button placed in header as subtle menu icon (⋯) to prevent accidental clicks
  - Confirmation dialog required before logout to prevent credential loss
  - Dialog dismissible via Cancel button or clicking overlay (standard UX pattern)
  - StatusScreen shown immediately in AUTHENTICATED state (no additional transitions)
  - Clean shutdown via figma.on('close') ensures no Figma artifacts after plugin close

- **01-04a Completed Decisions:**
  - Header always visible in all states (auth form, authenticated, token invalid) for consistent UX
  - Connection status derived directly from authState (AUTHENTICATED = connected, others = disconnected)
  - Badge clicks trigger clearTokens() to force re-authentication flow
  - CSS custom properties (--badge-color) used for dynamic badge coloring

- **01-03c Completed Decisions:**
  - Inline HTML/CSS/JS in ui.tsx only — external scripts are blocked in Figma sandbox; no React/Preact components
  - Key+token validated atomically — both Trello fields show valid/invalid together
  - Stored tokens re-validated on every plugin open — avoids stale AUTHENTICATED state
  - OPEN_URL delegated via message bridge — UI thread cannot call figma.openExternal directly

- **01-01 Completed Decisions:**
  - Permanent plugin ID registered and committed before code (prevents silent user data loss if ID changes)
  - Private plugin mode (enablePrivatePluginApi: true) chosen for MVP (can migrate to Community later)
  - Post-build HTML wrapper approach for Figma Desktop compatibility
  - Window dimensions 360x520 with native Figma theming

- **01-02 Completed Decisions:**
  - Typed discriminated unions for message bridge (type-safe communication)
  - CORS test uses intentionally invalid tokens (HTTP status proves connectivity, TypeError proves blocking)
  - ClientStorage operations abstracted through message bridge for UI thread access
  - HTML wrapper includes error suppression for bundler permission policy compatibility

- **01-03b Completed Decisions:**
  - No retry on 401/403 — auth failures are deterministic (same as 01-03a)
  - AbortController pattern for 10s timeout (matches 01-03a exactly)
  - Trello name fallback chain: data.fullName ?? data.username ?? "Unknown"

- **01-03a Completed Decisions:**
  - No retry on 401/403 — auth failures are deterministic, retrying wastes time
  - Retry only on transient errors (5xx, 429, network, timeout)
  - AbortController pattern for 10s timeout (broad sandbox compatibility)
  - Name fallback chain: data.name ?? data.email ?? "Unknown"

- **Earlier Phase Decisions:**
  - Start with one platform (Trello) — simplest API, validate before expanding
  - Page-scoped interaction only — avoids overwhelming the user
  - No backend server — PAT + token paste avoids infrastructure complexity
  - Two-thread architecture required — all fetch calls must live in UI iframe, not sandbox; Plugin API cannot read comments

### Pending Todos

None yet.

### Blockers/Concerns

**RESOLVED:**
- **Previous Blocker:** External JavaScript files not executing in Figma sandbox
  - Root cause: `<script src="ui.js"></script>` tags blocked in sandbox
  - Solution tested: Inline `<script>` tags work perfectly
  - Proof: Status page working with inline JS, DOM manipulation, and message bridge communication
  - Implementation: All UI logic lives in ui.tsx and is bundled inline by build-figma-plugin

**Known Limitations (Design Decisions):**
- **Resolved:** Distribution decision — chose private plugin (enablePrivatePluginApi: true) for MVP
- **Resolved:** Message bridge architecture — implemented with typed discriminated unions
- **Resolved:** ClientStorage persistence — wired through message bridge for UI access
- **Documented:** create-figma-plugin bundler includes dependencies that trigger sandbox permission policy violations (camera, microphone, clipboard, display-capture). Not our code; bundler issue.

**Future Phase Blockers:**
- Phase 2: Comment-to-page filtering implementation (matching `comment.client_meta.node_id` to nodes on `figma.currentPage`) needs a prototype with real comment data before committing to implementation

## Session Continuity

Last session: 2026-02-27
Stopped at: Completed 01-04b-PLAN.md — status confirmation screen and logout dialog (PHASE 1 COMPLETE)
Resume file: None
Next: Phase 2 planning and execution (Feedback collection and Trello board integration)
