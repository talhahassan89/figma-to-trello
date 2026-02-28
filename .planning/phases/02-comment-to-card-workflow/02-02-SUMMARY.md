---
phase: 02-comment-to-card-workflow
plan: 02
subsystem: api
tags: [figma-api, trello-api, fetch, typescript, discriminated-unions, markdown]

# Dependency graph
requires:
  - phase: 02-01
    provides: FigmaCommentsResponse, TrelloBoard, TrelloList, TrelloCard, CardCreatePayload types
  - phase: 01-foundation-and-auth
    provides: figmaApi.ts and trelloApi.ts base files with retry/timeout patterns
provides:
  - getComments(fileKey, pat) exported from figmaApi.ts
  - GetCommentsResult discriminated union type exported from figmaApi.ts
  - getBoards(key, token) exported from trelloApi.ts
  - getLists(key, token, boardId) exported from trelloApi.ts
  - createCard(key, token, listId, payload) exported from trelloApi.ts
  - buildCardDescription() exported from trelloApi.ts
  - buildFigmaDeeplink() exported from trelloApi.ts
  - buildCardName() exported from trelloApi.ts
affects:
  - 02-03-comment-display-ui
  - 02-04-card-creation-flow
  - 02-05-polish-and-e2e

# Tech tracking
tech-stack:
  added: []
  patterns:
    - Discriminated union result types (ok: true | ok: false) for all API functions
    - 429 and 401/403 return immediately without retry (same as Phase 1 pattern)
    - AbortController with 10s TIMEOUT_MS used consistently across all fetch calls
    - Figma comments endpoint uses X-Figma-Token header (not query params)
    - Trello API key/token passed as query params (REST API convention)
    - buildCardDescription separates concerns: content formatting from HTTP concerns

key-files:
  created: []
  modified:
    - src/services/figmaApi.ts
    - src/services/trelloApi.ts

key-decisions:
  - "getComments 429 returns rateLimited: true immediately — no retry, user must wait; matches spec"
  - "getComments 401/403 returns authFailed: true immediately — deterministic failure, no retry"
  - "GetCommentsResult uses type alias (not interface) for discriminated union to allow ok: true | ok: false branches"
  - "buildCardDescription formats date with toLocaleDateString en-US for readable output in Trello cards"
  - "buildCardName uses Unicode horizontal ellipsis U+2026 (not three dots) for proper truncation indicator"
  - "createCard accepts Omit<CardCreatePayload, 'idList' | 'key' | 'token'> to prevent caller duplication"
  - "buildFigmaDeeplink uses /design/ URL format (not /file/) for modern Figma URLs"

patterns-established:
  - "Discriminated union pattern: { ok: true; data } | { ok: false; error; optionalFlag?: true }"
  - "Retry loop: for (attempt = 0; attempt <= MAX_RETRIES) with attempt > 0 delay guard"
  - "AbortController per-attempt (not shared): new controller inside loop, clearTimeout in finally"

requirements-completed:
  - COMMENT-01
  - COMMENT-05
  - TASK-01
  - TASK-02
  - TASK-03

# Metrics
duration: 8min
completed: 2026-02-28
---

# Phase 2 Plan 02: API Service Extensions Summary

**Six new API functions extending figmaApi.ts and trelloApi.ts: comment fetching, board/list enumeration, card creation, and structured markdown card description builder**

## Performance

- **Duration:** 8 min
- **Started:** 2026-02-28T08:29:59Z
- **Completed:** 2026-02-28T08:38:00Z
- **Tasks:** 2
- **Files modified:** 2

## Accomplishments
- Extended figmaApi.ts with getComments() that fetches all file comments via X-Figma-Token header, with 429 and 401/403 returning immediately (no retry)
- Extended trelloApi.ts with getBoards(), getLists(), and createCard() following the same retry/timeout pattern as validateTrelloCredentials
- Implemented buildCardDescription() producing structured markdown with comment text, optional notes section, and Source metadata block (page name, author handle, formatted date, Figma deeplink)
- Implemented buildFigmaDeeplink() producing /design/ URLs with optional node-id parameter
- Implemented buildCardName() truncating to 80 chars with horizontal ellipsis (U+2026)
- All functions compile cleanly with no TypeScript errors

## Task Commits

Each task was committed atomically:

1. **Task 1: Add getComments to figmaApi.ts** - `a83cf02` (feat)
2. **Task 2: Add getBoards, getLists, createCard, buildCardDescription to trelloApi.ts** - `45cfc0d` (feat)

## Files Created/Modified
- `src/services/figmaApi.ts` - Added GetCommentsResult type and getComments() function; validateFigmaPat unchanged
- `src/services/trelloApi.ts` - Added getBoards(), getLists(), createCard(), buildCardDescription(), buildFigmaDeeplink(), buildCardName(); validateTrelloCredentials unchanged

## Sample buildCardDescription Output

**With notes:**
```
The button contrast ratio doesn't meet WCAG AA standards

---
**Notes:** Check against Design System component library

---
**Source**
- **Page:** Home
- **Commented by:** alice
- **Date:** Feb 27, 2026
- **Figma link:** https://www.figma.com/design/abc123?node-id=1%3A2
```

**Without notes:**
```
The button contrast ratio doesn't meet WCAG AA standards

---
**Source**
- **Page:** Home
- **Commented by:** alice
- **Date:** Feb 27, 2026
- **Figma link:** https://www.figma.com/design/abc123?node-id=1%3A2
```

## Decisions Made
- `getComments` 429 returns `rateLimited: true` immediately without retry — spec requires this; rate-limit errors are not transient (the user needs to wait)
- `GetCommentsResult` uses a `type` alias (not `interface`) for the discriminated union so TypeScript can narrow on `ok: true | ok: false` branches correctly
- `buildFigmaDeeplink` uses `/design/` URL scheme (not the legacy `/file/` scheme) to match current Figma URLs
- `buildCardName` uses Unicode `\u2026` (horizontal ellipsis) rather than three ASCII dots, matching Trello's own truncation character

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None - build passed on first attempt for both tasks.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- All data-fetching and card-creation service functions are in place
- 02-03 can call getComments() and build the comment display UI
- 02-04 can call createCard() with buildCardDescription() and buildCardName() to create cards
- buildFigmaDeeplink() ready to be called with fileKey from figma.fileKey and node_id from FigmaComment.client_meta.node_id

---
*Phase: 02-comment-to-card-workflow*
*Completed: 2026-02-28*
