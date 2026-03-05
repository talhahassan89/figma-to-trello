---
phase: 03-production-release-checklist
plan: 01
subsystem: ui
tags: [figma-plugin, page-change, comment-refresh, message-bridge]

# Dependency graph
requires:
  - phase: 02-comment-to-card-workflow
    provides: "initCommentSelectStep() function, workflowStep state machine, PAGE_COMMENTS message handler"
provides:
  - "PAGE_CHANGED message handled in window.onmessage — auto-refreshes comment list when user switches Figma pages while on comment-select step"
  - "pageId and pageName module variables updated on page change"
affects: [03-production-release-checklist]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Page-change events dispatched from sandbox via figma.on('currentpagechange') → UI re-fetches comments by calling initCommentSelectStep()"

key-files:
  created: []
  modified:
    - src/ui.tsx
    - src/code.ts
    - src/types/messages.ts

key-decisions:
  - "PAGE_CHANGED handler placed in main window.onmessage dispatcher (not inside initCommentSelectStep) to keep event routing at the top-level and avoid listener duplication"
  - "Only auto-refreshes when workflowStep === 'comment-select' — page changes during board-select, success, or error steps are silently absorbed and take effect when user returns to comment-select"
  - "handleRetryComments() called (not initCommentSelectStep directly) to reuse existing retry logic that calls initCommentSelectStep"

patterns-established:
  - "Page context update pattern: on PAGE_CHANGED, update module-level pageId/pageName first, then conditionally trigger workflow refresh based on current step"

requirements-completed: []

# Metrics
duration: 1min
completed: 2026-03-05
---

# Phase 3 Plan 01: Fix Page-Change Comment Refresh Summary

**PAGE_CHANGED sandbox event wired to window.onmessage in ui.tsx — comment list auto-refreshes when user switches Figma pages while viewing comment-select step**

## Performance

- **Duration:** 1 min (plan was pre-implemented in commit d2d2a67 from Phase 2 v1.1 refinements)
- **Started:** 2026-03-05T06:24:57Z
- **Completed:** 2026-03-05T06:25:46Z
- **Tasks:** 2
- **Files modified:** 0 (all changes already committed)

## Accomplishments

- Verified PAGE_CHANGED handler already implemented in src/ui.tsx (lines 1229-1239)
- Confirmed src/code.ts fires PAGE_CHANGED via `figma.on('currentpagechange', ...)` correctly
- Confirmed PAGE_CHANGED typed in src/types/messages.ts discriminated union
- Build compiles cleanly: main.js (3.5KB), ui.html (57KB) — both within expected size limits

## Task Commits

The plan's work was already committed in a prior session:

1. **Task 1: Add PAGE_CHANGED handler to window.onmessage** - `d2d2a67` (feat: v1.1 complete refinements including auto-refresh)
2. **Task 2: Build and verify plugin compiles cleanly** - verified at plan execution time (build artifacts in gitignored build/ directory)

**Plan metadata:** (docs commit follows)

## Files Created/Modified

The following files were modified in the pre-existing commit `d2d2a67`:

- `src/ui.tsx` - Added PAGE_CHANGED case in window.onmessage at lines 1229-1239; updates pageId/pageName and calls handleRetryComments() when workflowStep === 'comment-select'
- `src/code.ts` - Added `figma.on('currentpagechange', ...)` listener that posts PAGE_CHANGED message with current page id and name
- `src/types/messages.ts` - Added `PAGE_CHANGED` discriminated union member: `{ type: 'PAGE_CHANGED'; pageId: string; pageName: string }`

## Decisions Made

- PAGE_CHANGED handler placed in the main window.onmessage dispatcher — not inside initCommentSelectStep itself — to keep message routing at the top-level boundary and prevent listener duplication on repeated calls
- Only auto-refreshes when workflowStep === 'comment-select' — page changes during board-select, success, or error steps are silently absorbed; the updated pageId/pageName will be used when user navigates to comment-select
- handleRetryComments() called rather than initCommentSelectStep() directly — handleRetryComments() is the canonical "reload comments" entry point already used by the retry button

## Deviations from Plan

None — plan was executed exactly as specified (code was pre-existing from the v1.1 refinements commit; verification confirmed all must_haves satisfied).

## Issues Encountered

None. The PAGE_CHANGED handler was already fully implemented in commit `d2d2a67` as part of "v1.1 complete refinements — auto-refresh, page labels, improved errors". This plan's required changes were already present in the codebase before execution began.

## Next Phase Readiness

- PAGE_CHANGED refresh gap is closed — T3-06 manual test scenario (switch page while plugin open) can be validated
- src/ui.tsx is clean and builds without errors
- Ready to proceed with Phase 3 remaining plans

## Self-Check: PASSED

- FOUND: .planning/phases/03-production-release-checklist/03-01-SUMMARY.md
- FOUND: src/ui.tsx (PAGE_CHANGED handler at lines 1229-1239)
- FOUND: src/code.ts (currentpagechange listener at lines 119-127)
- FOUND: commit d2d2a67 (PAGE_CHANGED implementation)

---
*Phase: 03-production-release-checklist*
*Completed: 2026-03-05*
