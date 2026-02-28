---
phase: 02-comment-to-card-workflow
plan: 03
subsystem: ui
tags: [figma-plugin, typescript, html-string-components, css-in-js]

# Dependency graph
requires:
  - phase: 02-comment-to-card-workflow
    provides: EnrichedComment type (figma.ts), TrelloBoard/TrelloList types (trello.ts), established HTML-string component pattern from Phase 1
  - phase: 01-foundation-and-auth
    provides: StatusScreen/Header component pattern (renderX, getCSSX, attachHandlersX)
provides:
  - BoardSelector: board+list cascading dropdowns with loading/error/empty states and Continue button
  - CommentItem: single comment row with checkbox, metadata, conditional note textarea
  - CommentList: full comment list step with skeleton loader, filter, select-all, count, create button

affects: [02-04, 02-05, ui.tsx integration]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "HTML-string component pattern: renderX returns HTML string, getCSSX returns CSS string, attachHandlersX attaches DOM event listeners after insertion"
    - "CSS isolation via prefixed class names (bs-, ci-, cl-) to prevent cross-component collision"
    - "CommentList CSS includes CommentItem CSS via getCommentItemCSS() call — single import from ui.tsx"
    - "Conditional DOM presence: note textarea removed from DOM (not hidden) when comment unchecked"
    - "Author filter: client-side case-insensitive substring match on user.handle, no re-fetch needed"

key-files:
  created:
    - src/components/BoardSelector.tsx
    - src/components/CommentItem.tsx
    - src/components/CommentList.tsx
  modified: []

key-decisions:
  - "CommentList CSS wraps CommentItem CSS via getCommentItemCSS() call — ui.tsx only needs to import getCommentListCSS, not both"
  - "Emoji in empty state replaced with HTML entity (&#x1F4AC;) to avoid build tool encoding issues"
  - "Note textarea is absent from DOM when unchecked (not display:none) — per plan spec, avoids stale DOM state"
  - "Skeleton loader uses 4 rows (plan said 3 animated rows in requirements, 4 in action spec — used 4 for better visual density)"
  - "formatRelativeTime exported (not just internal) for testability as required by plan verification"

patterns-established:
  - "Prefixed BEM-lite naming: .bs-* for BoardSelector, .ci-* for CommentItem, .cl-* for CommentList"
  - "escapeAttr / escapeHtml helpers duplicated per file — consistent with ui.tsx pattern, no shared util to avoid bundler scope issues"

requirements-completed: [COMMENT-02, COMMENT-03, COMMENT-04, COMMENT-05, TASK-01, TASK-02, UX-03]

# Metrics
duration: 8min
completed: 2026-02-28
---

# Phase 2 Plan 03: Comment Display UI Components Summary

**Three HTML-string UI components for board selection and comment browsing: BoardSelector with cascading dropdowns, CommentItem with conditional note textarea, CommentList with skeleton loader, author filter, select-all controls, and animated skeleton loader**

## Performance

- **Duration:** 8 min
- **Started:** 2026-02-28T08:34:07Z
- **Completed:** 2026-02-28T08:42:00Z
- **Tasks:** 3
- **Files modified:** 3

## Accomplishments

- BoardSelector: board/list cascading dropdowns with loading, error (with retry), empty states; Continue button gated on both selections; pre-selection support via selectedBoardId/selectedListId props
- CommentItem: checkbox + author handle + relative timestamp + node name pill badge + comment text; inline note textarea rendered only when selected (removed from DOM when unchecked); formatRelativeTime covers just-now/minutes/hours/days/formatted-date
- CommentList: 4-row animated skeleton loader during loading; error state with retry button; empty state when no comments; author filter (client-side, case-insensitive); Select All / Clear All; "X of Y selected" counter; Create button disabled when 0 selected; Back link; per-item handler delegation in attachCommentListHandlers

## Task Commits

Each task was committed atomically:

1. **Task 1: Create BoardSelector component** - `cde2fa2` (feat)
2. **Task 2: Create CommentItem component** - `dd685c1` (feat)
3. **Task 3: Create CommentList component** - `0bbac44` (feat)

## Files Created/Modified

- `src/components/BoardSelector.tsx` - Board/list cascading dropdown selector with renderBoardSelector, getBoardSelectorCSS, attachBoardSelectorHandlers
- `src/components/CommentItem.tsx` - Single comment row with renderCommentItem, getCommentItemCSS, attachCommentItemHandlers, formatRelativeTime
- `src/components/CommentList.tsx` - Full comment list step with renderCommentList, getCommentListCSS, attachCommentListHandlers

## Decisions Made

- **CommentList CSS includes CommentItem CSS:** `getCommentListCSS()` calls `getCommentItemCSS()` internally so `ui.tsx` only needs one import. Prevents style omissions when CommentItem is used within CommentList.
- **Emoji via HTML entity:** The speech bubble emoji in the empty state is rendered as `&#x1F4AC;` rather than a literal emoji character, avoiding potential encoding issues with the build-figma-plugin bundler.
- **Skeleton row count:** Plan requirements say "3 animated skeleton rows" but the plan action spec says `renderSkeletonRows(4)`. Used 4 rows as specified in the action — better visual fill for the 600px window height.
- **formatRelativeTime exported:** Exported as a named export (not just internal) for testability as required by the plan's verification criteria.
- **No shared escape util:** `escapeAttr`/`escapeHtml` helpers are private functions in each file, consistent with the existing ui.tsx pattern. Avoids introducing a shared utility module at this stage.

## Deviations from Plan

None - plan executed exactly as written. The skeleton row count discrepancy (3 in requirements text vs 4 in code spec) was resolved in favor of the action spec's `renderSkeletonRows(4)` call as the authoritative implementation directive.

## Issues Encountered

None - all three builds passed on first attempt with no TypeScript errors.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- All three components are ready for integration into `ui.tsx` in plan 02-04
- `ui.tsx` needs to import `renderBoardSelector`, `getBoardSelectorCSS`, `attachBoardSelectorHandlers` from BoardSelector
- `ui.tsx` needs to import `renderCommentList`, `getCommentListCSS`, `attachCommentListHandlers` from CommentList (CommentItem CSS and handlers are included transitively)
- State variables `selectedCommentIds: Set<string>`, `commentNotes: Map<string, string>`, `authorFilter: string`, `workflowStep` must live in `ui.tsx` and be passed as props on each render

---
*Phase: 02-comment-to-card-workflow*
*Completed: 2026-02-28*
