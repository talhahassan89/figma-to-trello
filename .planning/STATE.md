---
gsd_state_version: 1.0
milestone: v1.1
milestone_name: "Based on IMPROVEMENTS.md and feedback from Phase 3 testing:"
status: planning
stopped_at: Checkpoint in 03-03-PLAN.md — awaiting Figma Desktop load verification
last_updated: "2026-03-05T06:30:29.675Z"
last_activity: 2026-03-04 — Phase 3 added to roadmap
progress:
  total_phases: 3
  completed_phases: 2
  total_plans: 18
  completed_plans: 15
  percent: 78
---

# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-02-25)

**Core value:** Quickly track scattered feedback from design reviews without losing context or recreating information from memory.
**Current focus:** Phase 2 — Comment-to-Card Workflow

## Current Position

Phase: 3 of 3 (Production Release Checklist)
Plan: 0 of TBD in current phase
Status: **Phase 3 planning** — Production release preparation checklist
Last activity: 2026-03-04 — Phase 3 added to roadmap
Next: Plan Phase 3 production release checklist

Progress: [████████░░] 78%

## Performance Metrics

**Velocity:**
- Total plans completed: 11
- Average duration: 25 min
- Total execution time: 285 min

**By Phase:**

| Phase | Plans Complete | Total Plans | Avg Duration |
|-------|---|---|---|
| 01-foundation-and-auth | 6 | 6 | 40 min |
| 02-comment-to-card-workflow | 5 | 5 | 10 min |

**Recent Trend:**
- Last 10 plans: 01-03a (15 min), 01-03b (10 min), 01-03c (25 min), 01-04a (12 min), 01-04b (18 min), 02-01 (2 min), 02-02 (8 min), 02-03 (8 min), 02-04 (2 min), 02-05 (25 min)
- Trend: Fast and stable (focused single-responsibility plans)

*Updated after each plan completion*
| Phase 03-production-release-checklist P02 | 2 | 2 tasks | 1 files |
| Phase 03-production-release-checklist P01 | 1 | 2 tasks | 0 files |

## Accumulated Context

### Roadmap Evolution

- Phase 3 added (2026-03-04): Production Release Checklist — final validation, documentation, and release preparation

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.
Recent decisions affecting current work:

- **02-05 Completed Decisions:**
  - savedBoardId/savedListId declared as module-level variables (not inside window.onmessage) — initBoardSelectStep() at module scope needs to read/write them; message handler scope would not be accessible
  - AUTHENTICATED render branch replaces StatusScreen with workflowStep switch; StatusScreen no longer rendered but getStatusScreenCSS() kept for CSS injection
  - initBoardSelectStep() called on both STORED_TOKENS validation success and TOKENS_SAVED — both paths that enter AUTHENTICATED state must start the board-select workflow
  - PAGE_COMMENTS sorts comments newest-first in the message handler (orchestration layer), not in CommentList (render layer) — sorting is a data concern, not a display concern

- **02-01 Completed Decisions:**
  - FILTER_COMMENTS_FOR_PAGE excludes file-level comments (null client_meta), resolved comments, and reply comments before page-scoping — reduces noise to actionable top-level unresolved page comments only
  - Parent chain traversal uses (current as SceneNode).parent ?? null cast because BaseNode.parent typing varies across figma-plugin-typings versions
  - figma.fileKey guarded with ?? undefined because it can be undefined in some plugin contexts even with enablePrivatePluginApi: true
  - Window height increased from 520 to 600 to accommodate comment workflow UI
  - Board selection (boardId, listId) persisted to clientStorage using same pattern as Phase 1 credential storage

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

- **02-04 Completed Decisions:**
  - SuccessScreen three-case logic: full success (success icon + board link + card list), partial success (X of Y + board link + failed section + retry), all-failed (fail icon, no board link)
  - Board link hidden in all-failed case — no meaningful "view board" action when zero cards were placed
  - onOpenUrl callback routes all external links through OPEN_URL sandbox message (consistent with 01-03c pattern)
  - escapeHtml applied to all user-generated content in feedback screens (comment messages, error messages) — XSS safety
  - ProgressScreen has no attachHandlers export — no interactive elements on progress screen

- **02-03 Completed Decisions:**
  - CommentList CSS wraps CommentItem CSS via getCommentItemCSS() call — ui.tsx only needs one import (getCommentListCSS)
  - Note textarea is absent from DOM when unchecked (not display:none) — avoids stale DOM state on re-check
  - formatRelativeTime exported for testability (not just internal helper)
  - Skeleton loader uses 4 rows (action spec value, not 3 from requirements text)
  - escapeAttr/escapeHtml are private per-file helpers — consistent with existing ui.tsx pattern

- **02-02 Completed Decisions:**
  - getComments 429 returns rateLimited: true immediately — no retry, user must wait
  - GetCommentsResult uses type alias for discriminated union to allow TypeScript narrowing on ok: true | ok: false branches
  - buildFigmaDeeplink uses /design/ URL format (not legacy /file/) for modern Figma URLs
  - buildCardName uses Unicode U+2026 horizontal ellipsis for truncation, not three ASCII dots

- **Earlier Phase Decisions:**
  - Start with one platform (Trello) — simplest API, validate before expanding
  - Page-scoped interaction only — avoids overwhelming the user
  - No backend server — PAT + token paste avoids infrastructure complexity
  - Two-thread architecture required — all fetch calls must live in UI iframe, not sandbox; Plugin API cannot read comments
- [Phase 03-02]: Trello error includes 'in Settings' to disambiguate credential location; Figma auth error mentions both PAT expiry and missing file_comments:read scope; auth failures directed to badge click (in-app recovery)
- [Phase 03-production-release-checklist]: PAGE_CHANGED handler placed in main window.onmessage dispatcher (not inside initCommentSelectStep) to keep event routing at top-level boundary
- [Phase 03-production-release-checklist]: PAGE_CHANGED auto-refresh only triggers when workflowStep === 'comment-select'; other steps silently absorb page changes

### Pending Todos

None.

### Blockers/Concerns

**RESOLVED:**
- **Previous Blocker:** External JavaScript files not executing in Figma sandbox
  - Root cause: `<script src="ui.js"></script>` tags blocked in sandbox
  - Solution tested: Inline `<script>` tags work perfectly
  - Proof: Status page working with inline JS, DOM manipulation, and message bridge communication
  - Implementation: All UI logic lives in ui.tsx and is bundled inline by build-figma-plugin

- **Previous Concern:** Phase 2 comment-to-page filtering needs prototype with real comment data
  - Resolved: Parent chain traversal (figma.getNodeById + while loop to PAGE type) implemented in 02-01 and compiles cleanly

**Known Limitations (Design Decisions):**
- **Resolved:** Distribution decision — chose private plugin (enablePrivatePluginApi: true) for MVP
- **Resolved:** Message bridge architecture — implemented with typed discriminated unions
- **Resolved:** ClientStorage persistence — wired through message bridge for UI access
- **Documented:** create-figma-plugin bundler includes dependencies that trigger sandbox permission policy violations (camera, microphone, clipboard, display-capture). Not our code; bundler issue.

## Session Continuity

Last session: 2026-03-05T06:30:29.671Z
Stopped at: Checkpoint in 03-03-PLAN.md — awaiting Figma Desktop load verification
Resume file: None
Next: Human verification of complete workflow in Figma Desktop (Task 4)
