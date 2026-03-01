# Phase 2: Comment-to-Card Workflow — Research

**Phase:** 02-comment-to-card-workflow
**Researched:** 2026-02-27
**Requirements addressed:** COMMENT-01, COMMENT-02, COMMENT-03, COMMENT-04, COMMENT-05, TASK-01, TASK-02, TASK-03, TASK-04, TASK-05, UX-03
**Confidence:** HIGH — all findings cross-referenced against prior domain research, Phase 1 code, and API documentation

---

## What's Already Built (from Phase 1)

Phase 2 inherits a fully working foundation. Every item below is code-complete and verified in Figma Desktop.

**Auth and credential storage:**
- `figma.clientStorage` round-trip working: sandbox stores and retrieves `figma-pat`, `trello-api-key`, `trello-token`
- `STORED_TOKENS` message sent to UI on every plugin open; tokens available in UI before any feature code runs
- `SAVE_TOKENS`, `CLEAR_TOKENS`, `GET_TOKENS`, `TOKENS_SAVED`, `TOKENS_CLEARED` message types all implemented in `src/code.ts` and `src/types/messages.ts`

**Validation services:**
- `src/services/figmaApi.ts` — `validateFigmaPat(pat)` calls `GET /v1/me`, returns `{valid, name, error}` with 10s timeout and exponential backoff retry (3 attempts, 1s/2s/4s). Auth failures do not retry.
- `src/services/trelloApi.ts` — `validateTrelloCredentials(key, token)` calls `GET /1/members/me`, same retry pattern and return shape.

**Auth state machine:**
- `AuthState` type: `'LOADING' | 'UNAUTHENTICATED' | 'AUTHENTICATED' | 'TOKEN_INVALID'`
- Tokens re-validated against live APIs on every plugin open; stale tokens → `TOKEN_INVALID` state
- `TOKEN_INVALID` pre-fills auth form and shows specific error message

**UI infrastructure (inline HTML/CSS/JS pattern):**
- External script tags are blocked in Figma's sandbox — all UI logic is compiled inline into `dist/ui.html` by `build-figma-plugin`
- Component pattern: plain TypeScript functions that return HTML strings + separate CSS functions + `attachHandlers()` post-render
- CSS is injected once via `<style>` tag on bootstrap; CSS custom properties used for dynamic theming
- `render()` function replaces `#app` innerHTML and re-attaches event handlers on every state change
- Figma CSS variables (`--figma-color-bg`, `--figma-color-text`, `--figma-color-border`, etc.) used throughout for native theming

**Message bridge:**
- Typed discriminated unions (`UIMessage`, `SandboxMessage`) in `src/types/messages.ts`
- `sendToSandbox(msg: UIMessage)` helper wraps `parent.postMessage({ pluginMessage: msg }, '*')`
- `window.onmessage` handler in UI, `figma.ui.onmessage` in sandbox
- `OPEN_URL` message type routes `figma.openExternal()` through sandbox (UI cannot call it directly)

**Component files already created:**
- `src/components/Header.tsx` — `renderHeader()`, `getHeaderCSS()`, `attachHeaderHandlers()` — persistent status badges, logout menu button
- `src/components/StatusScreen.tsx` — `renderStatusScreen()`, `getStatusScreenCSS()` — post-auth confirmation screen

**Plugin configuration:**
- Plugin ID: `1608774258126076998` (permanent, committed to `package.json`)
- `enablePrivatePluginApi: true` — `figma.fileKey` is accessible
- `documentAccess: "dynamic-page"` set
- `networkAccess.allowedDomains`: `["https://api.figma.com", "https://api.trello.com"]` — CORS verified working
- Window: 360x520, `themeColors: true`

**What Phase 2 inherits in `src/ui.tsx`:**
- Module-level `storedTokens` object with `figmaPat`, `trelloApiKey`, `trelloToken` available after `STORED_TOKENS` message
- `authState === 'AUTHENTICATED'` branch currently renders `StatusScreen` — Phase 2 replaces this with the comment workflow

---

## Figma API Requirements

### Comment fetch endpoint

```
GET https://api.figma.com/v1/files/:file_key/comments
Headers: X-Figma-Token: <figmaPat>
```

Returns all top-level comments for the entire file (not scoped to a page). Response shape:

```typescript
interface FigmaCommentsResponse {
  comments: FigmaComment[]
}

interface FigmaComment {
  id: string
  message: string                 // The comment text
  created_at: string              // ISO 8601 timestamp
  resolved_at: string | null      // null = unresolved
  user: {
    handle: string                // Display name
    img_url: string               // Avatar URL
  }
  client_meta: {
    node_id: string               // ID of the node the comment is anchored to
    node_offset?: {
      x: number
      y: number
    }
  } | null                        // null = file-level comment, not node-anchored
  order_id: string                // For ordering; not needed for this use case
  parent_id: string               // Non-empty = reply; empty string = top-level comment
}
```

### File key requirement

`figma.fileKey` is available in the sandbox thread (works because `enablePrivatePluginApi: true`). Phase 2 adds a new message type to send this to the UI:

```
Sandbox → UI: { type: 'FILE_CONTEXT', fileKey: string, pageId: string, pageName: string }
UI → Sandbox: { type: 'GET_FILE_CONTEXT' }
```

The file key is required to construct the comment fetch URL. The page ID and page name are required for filtering and for populating Trello card descriptions.

### Page-scoped comment filtering — the critical unknown

The Figma REST API returns ALL comments for the file. Filtering to the current page requires cross-referencing each `comment.client_meta.node_id` against nodes on `figma.currentPage`.

**The approach (identified in ARCHITECTURE.md and STATE.md as needing prototype validation):**

Each comment's `client_meta.node_id` is the ID of the Figma node (frame, component, layer) the comment is pinned to. To determine if a comment belongs to the current page, the node's parent page must be resolved.

Option A (sandbox-assisted): The sandbox calls `figma.getNodeById(nodeId)` for each comment node ID. If the node exists on `figma.currentPage`, the comment is included. This is the cleanest approach but requires a message round-trip per node (or a batch).

Option B (batch in sandbox): The sandbox, on receiving the full comment list from the UI, filters it by checking each `node_id` against `figma.currentPage.children` (or using `figma.getNodeById` and checking `.parent`). Returns only matched comments to the UI.

Option C (REST-only fallback): Figma does not provide a per-page comments endpoint in the REST API. There is no query parameter to scope to a page. All filtering must happen client-side.

**Known limitation:** Comments with `client_meta: null` are file-level (not pinned to any node) — they should be shown on all pages or excluded entirely. The safest MVP behavior is to exclude them (UX-03 requirement is page-scoped only).

**Known gotcha from STATE.md:** "Comment-to-page filtering implementation (matching `comment.client_meta.node_id` to nodes on `figma.currentPage`) needs a prototype with real comment data before committing to implementation."

**Recommended implementation:** Use sandbox Option B. The UI sends the full comment list to the sandbox via a new message type. The sandbox iterates node IDs against `figma.currentPage`, returns only those matching. This avoids per-node round-trips and keeps filtering logic in the sandbox where Figma API access lives.

New message types needed:
```typescript
// UI → Sandbox: send all comments for filtering
{ type: 'FILTER_COMMENTS_FOR_PAGE'; comments: FigmaComment[] }
// Sandbox → UI: return page-scoped results
{ type: 'PAGE_COMMENTS'; comments: FigmaComment[]; pageName: string }
```

### Figma deeplink format

Each comment should include a direct link back to the Figma file at the relevant frame/node. The deep link format for a private plugin (using `figma.fileKey`):

```
https://www.figma.com/design/{fileKey}?node-id={nodeId}
```

If `client_meta` is null (file-level comment), use the file URL without a node ID:
```
https://www.figma.com/design/{fileKey}
```

### Rate limit considerations

The comments endpoint is Tier 2. Collab/View seats: 5 requests per minute. Dev seats: higher. For this use case (one fetch per plugin session), rate limits are not a concern in normal usage. Handle `429` with a user-friendly message: "Figma rate limited this request — please wait a moment and try again." Read the `Retry-After` response header if present.

---

## Implementation Architecture

### Where comment fetching lives

Comments are fetched in the **UI thread** (`src/ui.tsx`) via `fetch()` — the sandbox has no `fetch`. The fetch happens after:
1. Plugin opens and sends `STORED_TOKENS` to UI
2. UI validates tokens (already done in Phase 1 on every open)
3. If `AUTHENTICATED`, UI sends `GET_FILE_CONTEXT` to sandbox
4. Sandbox responds with `FILE_CONTEXT` (fileKey, pageId, pageName)
5. UI calls `figmaApi.getComments(fileKey, figmaPat)`
6. UI sends full comment list to sandbox for page-scoped filtering
7. Sandbox responds with `PAGE_COMMENTS` (filtered list + pageName confirmation)
8. UI renders comment list

### Trello board/list fetching

Also in the **UI thread**. Both calls use the stored `trelloApiKey` and `trelloToken`.

```
GET https://api.trello.com/1/members/me/boards?key={key}&token={token}&fields=id,name,closed
GET https://api.trello.com/1/boards/{boardId}/lists?key={key}&token={token}&fields=id,name,closed
```

The board dropdown is populated first; the list dropdown is populated after board selection.

### Message bridge additions needed

New message types to add to `src/types/messages.ts`:

```typescript
// UIMessage additions (UI → Sandbox):
| { type: 'GET_FILE_CONTEXT' }
| { type: 'FILTER_COMMENTS_FOR_PAGE'; comments: FigmaComment[] }
| { type: 'SAVE_BOARD_SELECTION'; boardId: string; listId: string }
| { type: 'GET_BOARD_SELECTION' }

// SandboxMessage additions (Sandbox → UI):
| { type: 'FILE_CONTEXT'; fileKey: string; pageId: string; pageName: string }
| { type: 'PAGE_COMMENTS'; comments: FigmaComment[]; pageName: string }
| { type: 'BOARD_SELECTION'; boardId: string | undefined; listId: string | undefined }
| { type: 'BOARD_SELECTION_SAVED' }
```

### New sandbox handlers in `src/code.ts`

```typescript
if (msg.type === 'GET_FILE_CONTEXT') {
  figma.ui.postMessage({
    type: 'FILE_CONTEXT',
    fileKey: figma.fileKey,
    pageId: figma.currentPage.id,
    pageName: figma.currentPage.name,
  })
}

if (msg.type === 'FILTER_COMMENTS_FOR_PAGE') {
  const filtered = msg.comments.filter(comment => {
    if (!comment.client_meta?.node_id) return false
    const node = figma.getNodeById(comment.client_meta.node_id)
    if (!node) return false
    // Walk up the parent chain to find the page
    let current: BaseNode | null = node
    while (current && current.type !== 'PAGE') {
      current = current.parent
    }
    return current?.id === figma.currentPage.id
  })
  figma.ui.postMessage({ type: 'PAGE_COMMENTS', comments: filtered, pageName: figma.currentPage.name })
}

if (msg.type === 'SAVE_BOARD_SELECTION') {
  await figma.clientStorage.setAsync('trello-board-id', msg.boardId)
  await figma.clientStorage.setAsync('trello-list-id', msg.listId)
  figma.ui.postMessage({ type: 'BOARD_SELECTION_SAVED' })
}

if (msg.type === 'GET_BOARD_SELECTION') {
  const boardId = await figma.clientStorage.getAsync('trello-board-id') as string | undefined
  const listId = await figma.clientStorage.getAsync('trello-list-id') as string | undefined
  figma.ui.postMessage({ type: 'BOARD_SELECTION', boardId, listId })
}
```

### Storage and state management

No external state library. Module-level variables in `ui.tsx` (same pattern as Phase 1):

```typescript
// Phase 2 state additions
type WorkflowStep = 'board-select' | 'comment-select' | 'creating' | 'success' | 'error'

let workflowStep: WorkflowStep = 'board-select'
let boards: TrelloBoard[] = []
let selectedBoardId: string = ''
let lists: TrelloList[] = []
let selectedListId: string = ''
let comments: FigmaComment[] = []
let selectedCommentIds: Set<string> = new Set()
let commentNotes: Map<string, string> = new Map()
let commentAuthorFilter: string = ''
let pageCommentCount: number = 0
let creationProgress: { done: number; total: number } = { done: 0, total: 0 }
let creationResults: Array<{ commentId: string; cardUrl: string; error?: string }> = []
let fileKey: string = ''
let pageName: string = ''
let errorMessage: string = ''
```

Board selection (`boardId`, `listId`) is persisted to `figma.clientStorage` via sandbox. Everything else is session-only state — discarded when the plugin closes.

---

## UI Components Needed

All components follow the existing pattern: TypeScript functions returning HTML strings, CSS via a function, handlers attached after DOM insertion. No framework component lifecycle.

### Step 1: Board/List Selector (`BoardSelector`)

Displayed first, before comment loading. Per CONTEXT.md decision: "Board/list selection happens as step 1 (before comment selection)."

Elements:
- Section heading: "Where should cards go?"
- Board dropdown (`<select id="board-select">`): populated from `GET /1/members/me/boards`; skeleton loader while fetching
- List dropdown (`<select id="list-select">`): disabled until board selected; populated from `GET /1/boards/:id/lists`
- "Continue" button: disabled until both board and list selected
- Pre-selects last-used board/list from clientStorage on load

Loading state: show placeholder `<select>` with a single disabled option "Loading boards..." while the API call is in flight. No full-screen skeleton needed — the dropdowns themselves convey loading.

### Step 2: Comment List (`CommentList`)

Displayed after board/list confirmed. Contains:
- Filter bar: text input for author filter (client-side, filters `comments` array by `comment.user.handle`)
- "Select All" / "Clear All" buttons
- Selection count: "X of Y selected" displayed near the action button
- Comment item list (see below)
- "Create X cards" button at bottom: disabled when 0 selected
- "Back" link to return to board selector

Empty state (0 comments on page): friendly message "No comments on this page yet. Add comments in Figma during design reviews to export them here."

Skeleton loader: 3-4 placeholder rows (gray animated rectangles for author + text) while `getComments()` + filtering round-trip completes.

Fetch/permission error: "Couldn't load comments — check your Figma PAT is valid" with a retry button.

### Comment Item (`CommentItem`)

Each comment row contains:
- Checkbox (left)
- Author handle + relative timestamp (e.g., "Maya K · 2 days ago")
- Node/component context if available (e.g., "Login Screen" — derived from node lookup, or omit if not resolvable)
- Full comment text (not truncated; compact line-height)
- When selected: inline `<textarea>` for notes appears below the comment text (always visible on selected comments, per CONTEXT.md)

Note behavior: notes cleared if comment is unchecked. `commentNotes.delete(id)` called on uncheck. No character limit on notes.

Sort: newest first (sort by `comment.created_at` descending before rendering).

### Step 3: Creation Progress

Shown during card creation. Progress bar: "Creating cards: X of Y complete." Each card created one at a time sequentially (not Promise.all — easier to track per-card success/failure and show progress).

### Step 4: Success Screen

After all cards created:
- "Cards created successfully" heading
- Link to Trello board: `https://trello.com/b/{shortLink}` (the board short link is returned in board data from `GET /1/members/me/boards`)
- "Create more cards" button — returns to comment list (same board/list selected, comment list reloaded)
- List of created card names (optional, for confirmation)

If partial failure (some cards failed):
- Show which succeeded and which failed
- Retry button re-attempts only the failed ones (keep `creationResults` state)

### Step 5: Error Screen

For non-partial failures (e.g., auth expired mid-creation, network down):
- Simple message (not raw API error): "Couldn't create cards — check your Trello connection"
- Retry button: re-attempts the full batch without requiring re-selection
- Back button: returns to comment list

---

## Trello Integration

### Board enumeration

```
GET https://api.trello.com/1/members/me/boards
  ?key={key}&token={token}&fields=id,name,shortLink,closed&filter=open
```

Response: array of board objects. Filter `closed !== true` for the dropdown. Show all open boards (per CONTEXT.md: "show all boards — complete list of all accessible boards"). `shortLink` is the 8-character board identifier used for the Trello board URL.

### List enumeration

```
GET https://api.trello.com/1/boards/{boardId}/lists
  ?key={key}&token={token}&fields=id,name,closed
```

Response: array of list objects. Filter `closed !== true`. Typically 3-6 lists per board — no pagination needed.

### Card creation

```
POST https://api.trello.com/1/cards
Content-Type: application/json

{
  "idList": "{listId}",
  "key": "{trelloApiKey}",
  "token": "{trelloToken}",
  "name": "{first 80 chars of comment text}",
  "desc": "{structured description — see below}"
}
```

Response includes `id`, `shortUrl` (the card URL to show in success screen).

### Card description format

Per TASK-03 requirement: "comment text + user notes + Figma link + creation date + page name."

Structured markdown template (Trello supports markdown in descriptions):

```
{comment.message}

---
**Notes:** {note text, if any}

---
**Source**
- **Page:** {pageName}
- **Commented by:** {comment.user.handle}
- **Date:** {formatted comment.created_at}
- **Figma link:** {deeplink URL}
```

If no notes, omit the Notes section entirely.

Card **name** (title): use the first 80 characters of `comment.message`, trimmed. If the comment is longer than 80 chars, append "…". This matches the expected Trello card title UX (short, scannable).

### Bulk card creation strategy

Sequential, one card at a time (not concurrent). This gives:
- Accurate progress bar: update after each card completes
- Per-card error capture: one failure does not abort the rest
- No rate limit concerns: Trello allows 100 req/10s per token

```typescript
for (let i = 0; i < selectedComments.length; i++) {
  const comment = selectedComments[i]
  try {
    const card = await trelloApi.createCard(...)
    results.push({ commentId: comment.id, cardUrl: card.shortUrl })
  } catch (err) {
    results.push({ commentId: comment.id, error: 'Failed to create card' })
  }
  updateProgress(i + 1, selectedComments.length)
}
```

### Trello API types needed in `src/services/trelloApi.ts`

```typescript
export interface TrelloBoard {
  id: string
  name: string
  shortLink: string
  closed: boolean
}

export interface TrelloList {
  id: string
  name: string
  closed: boolean
}

export interface TrelloCard {
  id: string
  shortUrl: string
  name: string
}

export async function getBoards(key: string, token: string): Promise<TrelloBoard[]>
export async function getLists(key: string, token: string, boardId: string): Promise<TrelloList[]>
export async function createCard(key: string, token: string, listId: string, payload: CardPayload): Promise<TrelloCard>
```

All Trello API functions follow the same retry pattern as the existing `validateTrelloCredentials`: 10s timeout via AbortController, exponential backoff on transient errors, no retry on 401/403.

---

## Data Flow

Full end-to-end sequence from plugin open to card creation:

```
1. Plugin opens
   └── [Sandbox] reads clientStorage, sends STORED_TOKENS to UI

2. UI receives STORED_TOKENS
   └── Validates tokens against both APIs (existing Phase 1 logic)
   └── If AUTHENTICATED: proceeds to Phase 2 workflow
   └── If not: shows auth form (existing Phase 1 logic)

3. Phase 2 workflow begins: Board/List Selection
   └── UI sends GET_BOARD_SELECTION to sandbox
   └── Sandbox replies BOARD_SELECTION (previously saved boardId/listId, or undefined)
   └── UI sends GET_FILE_CONTEXT to sandbox
   └── Sandbox replies FILE_CONTEXT (fileKey, pageId, pageName)
   └── UI fetches boards: GET /1/members/me/boards
   └── UI renders board dropdown (pre-selected if saved boardId matches)
   └── User selects board → UI fetches lists: GET /1/boards/{boardId}/lists
   └── User selects list → "Continue" button enables
   └── User clicks Continue → UI sends SAVE_BOARD_SELECTION to sandbox → proceeds to comment step

4. Comment loading
   └── UI shows skeleton loaders
   └── UI fetches comments: GET /v1/files/{fileKey}/comments (using figmaPat)
   └── UI sends FILTER_COMMENTS_FOR_PAGE to sandbox (with all comments)
   └── Sandbox filters by currentPage, replies PAGE_COMMENTS
   └── UI sorts newest-first, renders comment list

5. Comment selection
   └── User filters by author (client-side, no API call)
   └── User checks/unchecks comments (updates selectedCommentIds Set)
   └── User types notes on selected comments (updates commentNotes Map)
   └── Notes cleared on uncheck
   └── Selection count shown: "X of Y selected"
   └── "Create X cards" button enables when >0 selected

6. Card creation
   └── User clicks "Create X cards"
   └── UI shows progress screen
   └── Sequential loop: for each selected comment, POST /1/cards
   └── Progress bar updates after each card
   └── Results collected (success: cardUrl, failure: error message)

7. Success/error display
   └── All succeeded: success screen with board link + "Create more" option
   └── Partial failure: show counts, retry failed cards
   └── Full failure: error screen with retry button
   └── "Create more" resets selectedCommentIds and commentNotes, returns to comment list
```

---

## Key Decisions to Lock Down

### 1. Comment filtering approach: sandbox vs UI-only

The recommended approach (sandbox `figma.getNodeById` loop) is the most reliable but adds a message round-trip and requires the sandbox to process the comment list. The alternative is to skip page-scoping at the UI level and let the sandbox do it in one message.

**Decision to lock:** Use sandbox-assisted filtering (FILTER_COMMENTS_FOR_PAGE → PAGE_COMMENTS). This is the only approach that can definitively associate a node ID with a page without additional REST API calls.

### 2. File-level comments (client_meta: null)

Comments not pinned to any node have `client_meta: null`. They cannot be associated with a page.

**Decision to lock:** Exclude file-level comments entirely in Phase 2. They cannot be page-scoped, which would violate UX-03. A later enhancement could show them on all pages or in a separate section.

### 3. Resolved comments

The Figma API returns both resolved and unresolved comments. `resolved_at` is non-null for resolved ones.

**Decision to lock:** Show only unresolved comments (where `resolved_at === null`). Resolved comments are already "done" from a design-review standpoint and cluttering the list with them would confuse the UX. This is implicit in the page-scoped workflow.

### 4. Reply comments

The Figma API includes reply comments in the same endpoint response. Replies have a non-empty `parent_id`.

**Decision to lock:** Show only top-level comments (where `parent_id === ''`). Replies are shown in context in Figma but don't stand alone as actionable items.

### 5. Plugin window height for Phase 2

The Phase 1 window is 360x520. The comment list with filter bar, items, and action button may need more vertical space.

**Decision to lock:** Increase to 360x600 for Phase 2 (or 360x640 to accommodate longer comment lists). The sandbox `code.ts` sets this; update `figma.showUI()` call dimensions.

### 6. "Create more cards" behavior

After success, "Create more" should reset selection state but keep the same board/list and not re-fetch comments.

**Decision to lock:** Reset `selectedCommentIds` and `commentNotes`, return to the comment-select step, reuse the already-fetched `comments` array. Do not re-fetch from Figma API (avoid redundant rate limit consumption and latency).

### 7. Node name for comment context

Each comment shows "component/page context" (per COMMENT-02). The node name for a comment's `client_meta.node_id` requires a `figma.getNodeById(id).name` call in the sandbox. This information is already available during the filtering step.

**Decision to lock:** During the FILTER_COMMENTS_FOR_PAGE → PAGE_COMMENTS round-trip, include node names in the response:

```typescript
// Enhanced PAGE_COMMENTS response
{ type: 'PAGE_COMMENTS'; comments: Array<FigmaComment & { nodeName?: string }>; pageName: string }
```

This avoids a second round-trip for node names.

---

## Potential Risks and Mitigations

### Risk 1: Large comment count (100+ comments on one page)

**Scenario:** A large file with many comments may cause the list to be unwieldy. 100 comment nodes also means 100 `figma.getNodeById()` calls in the sandbox filtering loop.

**Mitigation:**
- The filtering loop in the sandbox is synchronous and fast — `figma.getNodeById` is an in-memory lookup, not an API call. Even 200 calls complete in milliseconds.
- The UI renders comments all at once (no virtual scroll needed at <200 items). The author filter reduces visible count.
- If performance is observed to be a problem with real data, add a loading message during filtering ("Filtering to current page...") between sending FILTER_COMMENTS_FOR_PAGE and receiving PAGE_COMMENTS.

### Risk 2: Error recovery for partial card creation failures

**Scenario:** 8 of 10 cards created successfully. The 9th fails (Trello 500 error). The user wants to retry only the failed ones.

**Mitigation:**
- `creationResults` array tracks each comment ID alongside its result (success URL or error).
- Success screen shows "8 created, 2 failed — retry failed cards" with a button.
- Retry re-runs the creation loop only for `creationResults.filter(r => r.error)` entries.
- Notes are preserved in the `commentNotes` Map during retry (not reset until user explicitly selects "Create more").

### Risk 3: figma.fileKey unavailable

**Scenario:** Although `enablePrivatePluginApi: true` is already set in `package.json`, if the plugin runs in an unexpected context, `figma.fileKey` may be undefined.

**Mitigation:**
- Guard in the sandbox: if `figma.fileKey` is undefined, send `{ type: 'FILE_CONTEXT', fileKey: undefined, ... }`.
- UI handles undefined fileKey by showing: "Couldn't access this file's data — try reloading the plugin." No crash.

### Risk 4: Comment fetch with invalid/expired Figma PAT (mid-session)

**Scenario:** The PAT is valid on plugin open (auth passes), but the Figma REST API returns 401 during comment fetch (token revoked between open and fetch).

**Mitigation:**
- The existing `figmaApi.ts` retry pattern does not retry on 401/403 — it returns `{valid: false, error: 'Invalid token'}` immediately.
- Phase 2 comment fetch: on 401 response, show error with "Your Figma PAT may have expired. Reconnect in the header to re-authenticate." and a button that triggers the badge click flow (clears tokens, shows auth form).
- This reuses the `TOKEN_INVALID` auth state transition already built in Phase 1.

### Risk 5: Trello board/list fetch returning empty or unexpected structure

**Scenario:** User's Trello account has 0 boards (unlikely), or a board has 0 lists.

**Mitigation:**
- 0 boards: show friendly message "No Trello boards found. Create a board in Trello first, then return here."
- 0 lists on selected board: disable "Continue" button, show "This board has no lists. Add a list in Trello, then reload this dropdown." with a refresh icon.

### Risk 6: Figma API rate limit (429) during comment fetch

**Scenario:** Designer opens the plugin multiple times quickly, hitting the Tier 2 limit (5 req/min on Collab seats).

**Mitigation:**
- Handle 429 explicitly in `getComments()` function: return a descriptive error.
- Show to user: "Figma is temporarily limiting requests. Please wait a moment and click Retry."
- Read `Retry-After` header if present and surface the wait time in the message.
- Do not auto-retry with a delay inside the plugin (could hang the UI); let the user decide when to retry.

### Risk 7: page-scoped filtering returns 0 comments on a valid page

**Scenario:** A page exists but all comments have `client_meta: null` (file-level) or all are resolved or all are replies.

**Mitigation:**
- This is not an error — show the empty state ("No comments on this page yet.").
- The empty state message distinguishes this from a load failure.

---

## Phase 2 New Files

```
src/
  services/
    figmaApi.ts          (MODIFY — add getComments(), update comment types)
    trelloApi.ts         (MODIFY — add getBoards(), getLists(), createCard())
  components/
    BoardSelector.tsx    (NEW — board/list dropdown step)
    CommentList.tsx      (NEW — comment list with filter, select all, count)
    CommentItem.tsx      (NEW — single comment row with checkbox and note field)
    ProgressScreen.tsx   (NEW — card creation progress bar)
    SuccessScreen.tsx    (NEW — post-creation confirmation with board link)
    ErrorScreen.tsx      (NEW — error with retry button)
  types/
    messages.ts          (MODIFY — add Phase 2 message types)
    figma.ts             (NEW — FigmaComment, FigmaCommentsResponse types)
    trello.ts            (NEW — TrelloBoard, TrelloList, TrelloCard types)
  code.ts                (MODIFY — add GET_FILE_CONTEXT, FILTER_COMMENTS_FOR_PAGE, SAVE/GET_BOARD_SELECTION handlers)
  ui.tsx                 (MODIFY — replace StatusScreen branch with Phase 2 workflow)
```

---

## RESEARCH COMPLETE

Phase 2 research finished. Ready for planning.
