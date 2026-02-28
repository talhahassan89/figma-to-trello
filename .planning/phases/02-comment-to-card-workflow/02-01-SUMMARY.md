---
phase: 02-comment-to-card-workflow
plan: 01
subsystem: api
tags: [figma-api, trello-api, typescript, message-bridge, discriminated-union, clientStorage]

# Dependency graph
requires:
  - phase: 01-foundation-and-auth
    provides: Typed message bridge (UIMessage/SandboxMessage discriminated unions), clientStorage pattern via sandbox, code.ts figma.ui.onmessage handler structure
provides:
  - FigmaComment, FigmaCommentsResponse, EnrichedComment type definitions
  - TrelloBoard, TrelloList, TrelloCard, CardCreatePayload type definitions
  - GET_FILE_CONTEXT / FILE_CONTEXT message round-trip
  - FILTER_COMMENTS_FOR_PAGE / PAGE_COMMENTS message round-trip with parent-chain traversal
  - SAVE_BOARD_SELECTION / BOARD_SELECTION_SAVED persistence via clientStorage
  - GET_BOARD_SELECTION / BOARD_SELECTION retrieval from clientStorage
affects: [02-02, 02-03, 02-04, comment-fetching, board-selection, card-creation]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - Page-scoping via figma.getNodeById + parent chain while-loop to PAGE type ancestor
    - EnrichedComment extends FigmaComment with sandbox-resolved nodeName
    - figma.fileKey ?? undefined guard for contexts where fileKey may be undefined
    - (current as SceneNode).parent ?? null cast for BaseNode parent traversal

key-files:
  created:
    - src/types/figma.ts
    - src/types/trello.ts
  modified:
    - src/types/messages.ts
    - src/code.ts

key-decisions:
  - "FILTER_COMMENTS_FOR_PAGE excludes file-level comments (null client_meta), resolved comments, and reply comments before page-scoping — reduces noise to actionable top-level unresolved page comments only"
  - "Parent chain traversal uses (current as SceneNode).parent ?? null cast because BaseNode.parent typing varies across figma-plugin-typings versions"
  - "figma.fileKey guarded with ?? undefined because it can be undefined in some plugin contexts even with enablePrivatePluginApi: true"
  - "Window height increased from 520 to 600 to accommodate comment workflow UI"
  - "Board selection (boardId, listId) persisted to clientStorage using same pattern as Phase 1 credential storage"

patterns-established:
  - "Page-scoping pattern: walk BaseNode.parent chain until current.type === PAGE, compare current.id to figma.currentPage.id"
  - "EnrichedComment pattern: extend API response type with sandbox-resolved display fields (nodeName)"

requirements-completed: [COMMENT-01, COMMENT-02, UX-03]

# Metrics
duration: 2min
completed: 2026-02-28
---

# Phase 2 Plan 01: Message Bridge and Sandbox Handlers Summary

**Typed message contracts and sandbox handlers for page-scoped comment filtering via figma.getNodeById parent-chain traversal and board selection persistence via clientStorage**

## Performance

- **Duration:** ~2 min
- **Started:** 2026-02-28T08:25:30Z
- **Completed:** 2026-02-28T08:27:07Z
- **Tasks:** 3
- **Files modified:** 4 (2 created, 2 modified)

## Accomplishments
- Created complete Figma REST API type definitions (FigmaComment, EnrichedComment) and Trello type definitions (TrelloBoard, TrelloList, TrelloCard, CardCreatePayload)
- Extended UIMessage and SandboxMessage discriminated unions with all four Phase 2 message pairs without removing any Phase 1 types
- Implemented four sandbox handlers in code.ts: GET_FILE_CONTEXT (sends fileKey/pageId/pageName), FILTER_COMMENTS_FOR_PAGE (parent-chain traversal with exclusion filters), SAVE_BOARD_SELECTION (clientStorage persist), GET_BOARD_SELECTION (clientStorage read)
- Updated plugin window height from 520 to 600 for comment workflow

## Task Commits

Each task was committed atomically:

1. **Task 1: Create Figma and Trello type definition files** - `05a9b80` (feat)
2. **Task 2: Extend message types with all Phase 2 message contracts** - `d53b18f` (feat)
3. **Task 3: Add Phase 2 sandbox handlers and update window height** - `9ae3698` (feat)

**Plan metadata:** (docs commit — see below)

## Files Created/Modified
- `src/types/figma.ts` - FigmaCommentUser, FigmaCommentClientMeta, FigmaComment, FigmaCommentsResponse, EnrichedComment
- `src/types/trello.ts` - TrelloBoard, TrelloList, TrelloCard, CardCreatePayload
- `src/types/messages.ts` - Extended UIMessage and SandboxMessage unions with Phase 2 types; imports FigmaComment, EnrichedComment
- `src/code.ts` - Four Phase 2 handlers added; window height updated to 600; line count 54 → 119

## Decisions Made
- **Parent chain cast:** Used `(current as SceneNode).parent ?? null` instead of `current.parent ?? null` because `BaseNode` does not have a `parent` property in all typings versions — `SceneNode` does. Cast is safe since all non-document nodes implement SceneNode in practice.
- **Comment exclusion order:** File-level (null client_meta) → resolved (resolved_at !== null) → replies (parent_id !== '') → page check. This order is cheapest-first — avoids getNodeById calls for file-level/resolved/reply comments which are the majority.
- **figma.fileKey guard:** `figma.fileKey ?? undefined` because the typings show `string | null | undefined` and the FILE_CONTEXT message types `fileKey: string | undefined`.

## Deviations from Plan

None - plan executed exactly as written. The plan's own NOTE pre-empted the only likely TypeScript issue (parent chain cast) so no unplanned work was needed.

## Issues Encountered

None. TypeScript compiled cleanly on first attempt for all three tasks. The `(current as SceneNode).parent ?? null` cast recommended in the plan resolved the BaseNode typing concern immediately.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- All Phase 2 message contracts are in place; 02-02 (comment fetching UI) can import FigmaComment/EnrichedComment from src/types/figma.ts
- FILTER_COMMENTS_FOR_PAGE handler is fully operational; 02-02 just needs to call it and listen for PAGE_COMMENTS
- GET_BOARD_SELECTION and SAVE_BOARD_SELECTION are wired; board selector UI (02-03) can use them immediately
- No blockers for subsequent plans

---
*Phase: 02-comment-to-card-workflow*
*Completed: 2026-02-28*

## Self-Check: PASSED

- FOUND: src/types/figma.ts
- FOUND: src/types/trello.ts
- FOUND: src/types/messages.ts
- FOUND: src/code.ts
- FOUND: .planning/phases/02-comment-to-card-workflow/02-01-SUMMARY.md
- FOUND commit: 05a9b80 (Task 1)
- FOUND commit: d53b18f (Task 2)
- FOUND commit: 9ae3698 (Task 3)
