---
phase: 02-comment-to-card-workflow
plan: 05
subsystem: ui
tags: [figma-plugin, trello, typescript, state-machine, comment-to-card]

# Dependency graph
requires:
  - phase: 02-comment-to-card-workflow
    provides: "BoardSelector, CommentList, ProgressScreen, SuccessScreen, ErrorScreen components; getComments, getBoards, getLists, createCard, buildCardDescription, buildFigmaDeeplink, buildCardName services; sandbox message types (FILE_CONTEXT, PAGE_COMMENTS, BOARD_SELECTION, BOARD_SELECTION_SAVED)"
provides:
  - "Complete Phase 2 workflow wired into src/ui.tsx: workflowStep state machine drives all five workflow screens"
  - "Orchestration functions: initBoardSelectStep, handleBoardChange, handleListChange, handleContinueToComments, initCommentSelectStep, handleToggleComment, handleNoteChange, handleAuthorFilterChange, handleSelectAll, handleClearAll, handleBackToBoards, handleCreateCards, handleRetryFailed, handleCreateMore, handleRetryComments, handleErrorRetry, handleErrorBack"
  - "Phase 2 message handlers in window.onmessage: FILE_CONTEXT, PAGE_COMMENTS, BOARD_SELECTION, BOARD_SELECTION_SAVED"
  - "BOARD_SELECTION race condition fix: savedBoardId/savedListId staging variables defer pre-selection until boards load"
  - "Sequential card creation loop with buildCardName + buildCardDescription + buildFigmaDeeplink + createCard"
affects: []

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "workflowStep state machine: module-level string enum drives AUTHENTICATED render branch via switch statement"
    - "Staging variable pattern for race condition: savedBoardId/savedListId hold BOARD_SELECTION message data until async getBoards() resolves"
    - "Component handler attach pattern: render HTML into innerHTML, then call attachXyzHandlers() with same props as renderXyz()"
    - "handleNoteChange does not call render() — avoids re-render on every textarea keystroke; re-render only on step transitions"
    - "handleRetryFailed preserves succeeded results, re-runs only failed comment IDs"
    - "handleCreateMore reuses already-loaded comments without re-fetching (no re-call to getComments)"

key-files:
  created: []
  modified:
    - src/ui.tsx

key-decisions:
  - "savedBoardId/savedListId declared as module-level variables (not inside window.onmessage) — required because initBoardSelectStep (also module-level) references them"
  - "AUTHENTICATED render branch completely replaced: StatusScreen no longer rendered in authenticated state; renderStatusScreen import removed but getStatusScreenCSS kept for CSS injection"
  - "initBoardSelectStep called on both STORED_TOKENS validation success AND TOKENS_SAVED — ensures workflow starts on both first-auth and re-auth paths"
  - "PAGE_COMMENTS sorts comments newest-first before storing in state (not in CommentList component) — sorting is orchestration concern, not render concern"

patterns-established:
  - "workflowStep switch in render(): both HTML render and handler attach use identical switch structure for maintainability"
  - "Staging variable race fix: message handler updates staging var and checks if async data already loaded; async function checks staging var after data loads"

requirements-completed:
  - COMMENT-01
  - COMMENT-02
  - COMMENT-03
  - COMMENT-04
  - COMMENT-05
  - TASK-01
  - TASK-02
  - TASK-03
  - TASK-04
  - TASK-05
  - UX-03

# Metrics
duration: 25min
completed: 2026-02-28
---

# Phase 2 Plan 05: ui.tsx Integration Summary

**Complete Phase 2 comment-to-card workflow wired into ui.tsx: workflowStep state machine (board-select → comment-select → creating → success | error) replaces StatusScreen in AUTHENTICATED state, with full orchestration, message handlers, and BOARD_SELECTION race condition fix**

## Performance

- **Duration:** ~25 min
- **Started:** 2026-02-28T00:00:00Z
- **Completed:** 2026-02-28
- **Tasks:** 3 auto tasks complete + 1 checkpoint pending human verification
- **Files modified:** 1 (src/ui.tsx)

## Accomplishments
- Wired all Phase 2 components (BoardSelector, CommentList, ProgressScreen, SuccessScreen, ErrorScreen) into the AUTHENTICATED render branch via a workflowStep switch statement
- Implemented 17 orchestration functions covering board selection, comment loading, multi-select, card creation loop, retry, and error recovery
- Added Phase 2 sandbox message handlers (FILE_CONTEXT, PAGE_COMMENTS, BOARD_SELECTION, BOARD_SELECTION_SAVED) with BOARD_SELECTION race condition fix using staging variables
- Sequential card creation loop: buildCardName + buildCardDescription + buildFigmaDeeplink + createCard per comment, with real-time progress updates

## Task Commits

Each task was committed atomically:

1. **Task 1: Add Phase 2 imports, state variables, and CSS** - `72c7021` (feat)
2. **Task 2: Add Phase 2 orchestration functions** - `90a2752` (feat)
3. **Task 3: Replace render() AUTHENTICATED branch and add message handlers** - `06323ee` (feat)
4. **Task 4: End-to-end verification in Figma Desktop** - PENDING (checkpoint:human-verify)

## Files Created/Modified
- `src/ui.tsx` - Complete Phase 2 integration: imports, state variables, orchestration functions, render branch, message handlers

## Decisions Made
- `savedBoardId`/`savedListId` declared as module-level variables (not inside `window.onmessage`) — required because `initBoardSelectStep` is defined at module scope and references them before the message handler fires
- `renderStatusScreen` import removed from ui.tsx (AUTHENTICATED branch no longer renders StatusScreen); `getStatusScreenCSS` kept because it is still called in the CSS template literal
- `initBoardSelectStep()` called on both `STORED_TOKENS` validation success and `TOKENS_SAVED` — ensures the board-select workflow starts for both returning users (stored tokens) and first-time users (new token save)
- PAGE_COMMENTS sorts comments newest-first in the message handler (orchestration layer) rather than in the CommentList component (render layer) — sorting is a data concern, not a display concern

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Staging variables declared at module scope instead of inside window.onmessage**
- **Found during:** Task 3 (render and message handler update)
- **Issue:** Plan specified declaring `savedBoardId`/`savedListId` "immediately before the `// Phase 2: File context` comment" inside `window.onmessage`. But `initBoardSelectStep()` (a module-level function) references these variables — they must be accessible from the function's closure scope.
- **Fix:** Declared `savedBoardId` and `savedListId` as module-level state variables alongside other Phase 2 state variables (after `creationError`), not inside the message handler closure.
- **Files modified:** src/ui.tsx
- **Verification:** Build passes; TypeScript sees both variables in scope for both `initBoardSelectStep` and the BOARD_SELECTION message handler
- **Committed in:** 72c7021 (Task 1 commit, state variables section)

---

**Total deviations:** 1 auto-fixed (Rule 1 - Bug: variable scope correction)
**Impact on plan:** Essential fix for correct behavior — plan's suggested placement would have caused a TypeScript compile error (undeclared variable in module-scope function).

## Issues Encountered
None beyond the deviation above.

## User Setup Required
None — no external service configuration required.

## Next Phase Readiness
- Phase 2 is functionally complete pending human end-to-end verification in Figma Desktop (Task 4 checkpoint)
- After verification approval: no further development planned (v1 milestone complete)
- If verification reveals issues: specific failure steps will guide targeted fixes

---
*Phase: 02-comment-to-card-workflow*
*Completed: 2026-02-28*
