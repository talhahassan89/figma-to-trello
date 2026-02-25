# Architecture Research

**Domain:** Figma Plugin with External REST API Integration
**Researched:** 2026-02-25
**Confidence:** HIGH

## Standard Architecture

### System Overview

Figma plugins operate in a mandatory two-thread model enforced by the Figma runtime. There is no escape from this constraint — everything flows through message passing between the sandbox thread and the UI iframe.

```
┌─────────────────────────────────────────────────────────────────┐
│                     FIGMA DESKTOP APP                           │
│                                                                 │
│  ┌──────────────────────────────┐                               │
│  │     SANDBOX THREAD (code.js) │                               │
│  │  ─────────────────────────── │                               │
│  │  • Figma Plugin API access   │                               │
│  │  • figma.currentPage         │                               │
│  │  • figma.fileKey (private)   │                               │
│  │  • figma.clientStorage       │                               │
│  │  • NO fetch / NO DOM         │                               │
│  │  • Runs in QuickJS (WASM)    │                               │
│  └──────────┬───────────────────┘                               │
│             │  postMessage (serialized data only)               │
│             ↕                                                   │
│  ┌──────────┴───────────────────┐                               │
│  │     UI THREAD (iframe)       │                               │
│  │  ─────────────────────────── │                               │
│  │  • React / HTML / CSS        │                               │
│  │  • fetch() available         │                               │
│  │  • NO Figma API access       │                               │
│  │  • Subject to CORS           │                               │
│  └──────────┬───────────────────┘                               │
│             │  HTTP / fetch                                     │
└─────────────┼───────────────────────────────────────────────────┘
              │
    ┌─────────┴──────────────────────────────────────┐
    │           EXTERNAL SERVICES                    │
    │  ┌─────────────────┐  ┌──────────────────────┐ │
    │  │  Figma REST API │  │     Trello REST API  │ │
    │  │  /v1/files/     │  │  /1/cards            │ │
    │  │  {:key}/comments│  │  /1/lists            │ │
    │  └─────────────────┘  └──────────────────────┘ │
    └────────────────────────────────────────────────┘
```

### Component Responsibilities

| Component | Responsibility | Implementation |
|-----------|----------------|----------------|
| `code.ts` (Sandbox) | Figma document access, page/node metadata, token read/write via clientStorage | TypeScript compiled to single JS file |
| `ui.tsx` (UI Thread) | User interface rendering, all HTTP fetch calls, user interactions | React + TypeScript, bundled into single HTML |
| Figma REST API | Source of comment data; comments are not accessible via Plugin API | Called via fetch from UI thread with X-Figma-Token header |
| Trello REST API | Task creation destination | Called via fetch from UI thread with API key + user token |
| `figma.clientStorage` | Persists Figma personal access token and Trello token locally; scoped to user + plugin | Async key-value store, 5MB limit |
| `manifest.json` | Plugin declaration; controls permissions, network access allowlist, API version | Static JSON file at project root |

## Recommended Project Structure

```
figma-exten/
├── manifest.json           # Plugin declaration, network allowlist
├── package.json
├── tsconfig.json
├── webpack.config.js       # Two entry points: code.ts and ui.tsx
├── src/
│   ├── code.ts             # Sandbox thread: Figma API access, clientStorage
│   ├── ui.tsx              # UI thread entry point: React app root
│   ├── components/
│   │   ├── App.tsx         # Root component, manages auth state
│   │   ├── CommentList.tsx # Renders comments with checkboxes
│   │   ├── CommentItem.tsx # Single comment row with optional note field
│   │   ├── AuthSetup.tsx   # Token entry UI for Figma PAT + Trello token
│   │   └── StatusBar.tsx   # Success/error feedback
│   ├── services/
│   │   ├── figmaApi.ts     # Wraps Figma REST API calls (GET comments)
│   │   └── trelloApi.ts    # Wraps Trello REST API calls (POST card)
│   ├── hooks/
│   │   ├── useComments.ts  # Fetches and filters comments for current page
│   │   └── useAuth.ts      # Manages token state, persists via sandbox
│   └── types/
│       ├── figma.ts        # Comment, User, ClientMeta type definitions
│       └── trello.ts       # Card, List, Board type definitions
└── dist/                   # Build output (gitignored)
    ├── code.js             # Compiled sandbox code
    └── ui.html             # Bundled UI with inlined JS
```

### Structure Rationale

- **`src/code.ts`:** Must be a separate entry because it runs in QuickJS and cannot import browser APIs. Webpack compiles it to a standalone JS file.
- **`src/ui.tsx`:** Bundled by webpack into a single HTML file with inlined scripts (Figma requires this; external script tags are blocked).
- **`src/services/`:** All fetch calls live here, isolated from components. Makes testing and future platform additions (e.g., Linear, Jira) straightforward.
- **`src/hooks/`:** Auth and data fetching logic separated from rendering. The `useAuth` hook bridges message passing to/from the sandbox.
- **`src/types/`:** Shared type definitions for both API responses prevent type drift.

## Architectural Patterns

### Pattern 1: Message Passing Bridge

**What:** All communication between the sandbox and UI uses `postMessage` with typed message envelopes.

**When to use:** Any time UI needs Figma document data or needs to write to clientStorage.

**Trade-offs:** Adds indirection and serialization overhead, but unavoidable. Async by nature — no synchronous calls across the boundary.

**Example:**
```typescript
// In code.ts (sandbox side)
figma.ui.onmessage = async (msg) => {
  if (msg.type === 'GET_FILE_CONTEXT') {
    figma.ui.postMessage({
      type: 'FILE_CONTEXT',
      pageId: figma.currentPage.id,
      pageName: figma.currentPage.name,
      // fileKey only available with enablePrivatePluginApi: true
    })
  }
  if (msg.type === 'SAVE_TOKEN') {
    await figma.clientStorage.setAsync(msg.key, msg.value)
    figma.ui.postMessage({ type: 'TOKEN_SAVED', key: msg.key })
  }
  if (msg.type === 'GET_TOKEN') {
    const value = await figma.clientStorage.getAsync(msg.key)
    figma.ui.postMessage({ type: 'TOKEN_VALUE', key: msg.key, value })
  }
}

// In ui.tsx (React side)
parent.postMessage({ pluginMessage: { type: 'GET_FILE_CONTEXT' } }, '*')
window.onmessage = (event) => {
  const msg = event.data.pluginMessage
  if (msg?.type === 'FILE_CONTEXT') { /* use page data */ }
}
```

### Pattern 2: Fetch in UI Thread Only

**What:** All HTTP calls (Figma REST API, Trello API) happen exclusively in the UI iframe via `fetch()`.

**When to use:** Always — the sandbox has no `fetch`. This is not optional.

**Trade-offs:** Tokens must be passed from clientStorage (sandbox) to the UI thread before making requests. This round-trip adds one message-passing cycle at startup.

**Example:**
```typescript
// figmaApi.ts — runs in UI thread
export async function getFileComments(fileKey: string, token: string) {
  const res = await fetch(`https://api.figma.com/v1/files/${fileKey}/comments`, {
    headers: { 'X-Figma-Token': token }
  })
  if (!res.ok) throw new Error(`Figma API error: ${res.status}`)
  return res.json() // { comments: Comment[] }
}

// trelloApi.ts — runs in UI thread
export async function createCard(apiKey: string, token: string, listId: string, card: CardPayload) {
  const res = await fetch('https://api.trello.com/1/cards', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ key: apiKey, token, idList: listId, ...card })
  })
  return res.json()
}
```

### Pattern 3: clientStorage as Credential Store

**What:** Figma's `figma.clientStorage` (sandbox side) stores API tokens persistently. Storage is scoped to user + plugin ID — no other plugin or user can read these values.

**When to use:** For storing Figma personal access tokens and Trello user tokens between sessions.

**Trade-offs:** Storage is "private for stability, not security" per Figma docs — a determined user could extract values from their own client. Acceptable for this use case (user's own tokens). Not a substitute for server-side OAuth for high-security scenarios.

**Example:**
```typescript
// On plugin open: retrieve stored tokens and send to UI
const figmaToken = await figma.clientStorage.getAsync('figma-pat')
const trelloToken = await figma.clientStorage.getAsync('trello-token')
figma.ui.postMessage({ type: 'STORED_TOKENS', figmaToken, trelloToken })
```

## Data Flow

### Primary Flow: Comment Fetch and Card Creation

```
User opens plugin
      ↓
[code.ts] reads figma.currentPage.id + pageName
[code.ts] reads figma.clientStorage for stored tokens
      ↓  postMessage(FILE_CONTEXT + tokens)
[ui.tsx] receives page context and tokens
      ↓  fetch()
[Figma REST API] GET /v1/files/:key/comments
      ↓  returns all file comments
[ui.tsx] filters comments by client_meta.node_id → match to current page
      ↓
[CommentList] renders filtered comments with checkboxes
      ↓  user selects comments + optionally adds notes
[ui.tsx] POST to Trello /1/cards for each selected comment
      ↓  success/failure per card
[StatusBar] shows results
```

### File Key Resolution Flow

The file key is a critical dependency. The Plugin API exposes `figma.fileKey` only with `enablePrivatePluginApi: true` in manifest (for private/org plugins). For public plugins, there is no programmatic way to get the file key — users must provide it manually by pasting the file URL.

```
Option A (private/org plugin):
  [code.ts] → figma.fileKey → postMessage to UI → use in REST call

Option B (public plugin):
  User pastes Figma file URL → UI extracts key from URL pattern
  https://www.figma.com/design/{FILE_KEY}/... → parse FILE_KEY
```

For MVP as a private plugin, Option A is preferred. This is the recommended path.

### Auth Setup Flow

```
Plugin opens, no tokens found in clientStorage
      ↓
[AuthSetup] renders token entry form
      ↓  user enters Figma PAT + Trello API key/token
[ui.tsx] sends SAVE_TOKEN messages to sandbox
      ↓  postMessage(SAVE_TOKEN)
[code.ts] stores in figma.clientStorage
      ↓
Plugin proceeds to CommentList view
```

### Comment Filtering by Page

```
Figma REST API returns ALL comments for the file
      ↓
Each comment has client_meta: { node_id: string }
      ↓
[figmaApi.ts] cross-references node_id with figma.currentPage.id
NOTE: This may require additional REST calls to resolve node → page
Alternative: store pageName in comment body during review call
```

### State Management

```
[ui.tsx React state]
  ↓ (initialize)
useAuth hook → requests tokens from sandbox → sandbox responds
  ↓
useComments hook → calls figmaApi → filters by page → sets comment list
  ↓
CommentList → user interactions → local selection state
  ↓
Submit → trelloApi.createCard for each selected → results → StatusBar
```

No external state library needed for MVP. React's built-in useState + useEffect is sufficient for the data volume (typically <50 comments per page).

## Build Order (Dependencies)

Build these components in order — each depends on the previous:

1. **Project scaffolding** — `manifest.json`, `webpack.config.js`, TypeScript config, two entry points compiling without errors.

2. **Sandbox ↔ UI message bridge** (`code.ts` + message types) — establish the communication channel and verify postMessage round-trips work before adding real logic.

3. **Auth storage layer** — `figma.clientStorage` read/write via message bridge; `AuthSetup` component for token entry. This unblocks all API calls.

4. **Figma REST API service** (`figmaApi.ts`) — verify GET comments works with a real file key and token. This is the data source for everything else.

5. **Comment filtering logic** — filter all-file comments down to the current page using `client_meta.node_id`. This requires testing with real comment data.

6. **Comment list UI** (`CommentList`, `CommentItem`) — render filtered comments, handle selection state, optional note field.

7. **Trello API service** (`trelloApi.ts`) — verify POST /1/cards works with real credentials. Wire to submission action.

8. **End-to-end flow** — connect all pieces; test the full user journey from plugin open to card created.

## Authentication Architecture

### Figma Authentication

The plugin needs a Figma personal access token (PAT) to call the REST API for comments (Plugin API cannot read comments).

**Flow:**
- User generates PAT at Figma Settings > Security > Personal access tokens
- Required scope: `file_comments:read`
- User pastes token into plugin's AuthSetup screen on first run
- Token stored in `figma.clientStorage` via sandbox (scoped to user + plugin)
- On subsequent runs: token loaded from clientStorage automatically

**Token usage:**
```
GET https://api.figma.com/v1/files/:key/comments
Headers: { 'X-Figma-Token': '<PAT>' }
```

**Why not OAuth for Figma:** OAuth requires a publicly accessible server and the full OAuth flow. PAT is appropriate for MVP where the user is always the file owner/editor. OAuth is the v2 upgrade path if distributing publicly.

### Trello Authentication

Trello uses a two-credential model: API key (public, identifies your app) + user token (private, authorizes user's account).

**Flow:**
- Developer generates Trello API key from trello.com/power-ups/admin
- User authorizes the app by visiting:
  `https://trello.com/1/authorize?expiration=never&name=FigmaPlugin&scope=read,write&response_type=token&key={API_KEY}`
- Trello displays a token; user copies it into plugin's AuthSetup screen
- Both API key and user token stored in `figma.clientStorage`

**Token usage:**
```
POST https://api.trello.com/1/cards
Body: { key: API_KEY, token: USER_TOKEN, idList: LIST_ID, name: '...', desc: '...' }
```

**Why not Trello OAuth 1.0:** Requires server-side implementation. Simple token authorization via URL is sufficient for MVP and avoids server dependency entirely.

### Auth State Machine

```
UNAUTHENTICATED
    ↓ user enters tokens
TOKENS_STORED (clientStorage)
    ↓ plugin opens (subsequent sessions)
TOKENS_LOADED (UI has tokens in memory)
    ↓ API call succeeds
AUTHENTICATED (normal operation)
    ↓ API returns 403/401
TOKEN_INVALID → re-prompt user to update token
```

## Manifest Configuration

```json
{
  "name": "Figma to Trello",
  "id": "<assigned-by-figma>",
  "api": "1.0.0",
  "main": "dist/code.js",
  "ui": "dist/ui.html",
  "editorType": ["figma"],
  "documentAccess": "dynamic-page",
  "enablePrivatePluginApi": true,
  "networkAccess": {
    "allowedDomains": [
      "https://api.figma.com",
      "https://api.trello.com"
    ],
    "reasoning": "Fetches Figma file comments via REST API and creates Trello cards on behalf of the user."
  }
}
```

**`enablePrivatePluginApi: true`** is required to access `figma.fileKey`. Without this, the file key must be extracted manually from the URL by the user. This flag is acceptable for private or org-scoped plugins; for public Community plugins, the user-paste approach is required instead.

**`documentAccess: "dynamic-page"`** is required for new plugins per Figma's 2024 dynamic page loading update.

## Integration Points

### External Services

| Service | Integration Pattern | Notes |
|---------|---------------------|-------|
| Figma REST API | Direct fetch from UI iframe with `X-Figma-Token` header | PAT sufficient for MVP; rate limited (Tier 2 for comments) |
| Trello REST API | Direct fetch from UI iframe with `key` + `token` query/body params | No CORS issues; simple POST for card creation |

### Internal Boundaries

| Boundary | Communication | Notes |
|----------|---------------|-------|
| Sandbox (code.ts) ↔ UI (ui.tsx) | postMessage with typed message envelopes | Serialize only plain data; no functions or class instances |
| UI ↔ Figma REST API | fetch() from UI iframe | Must be in networkAccess allowedDomains |
| UI ↔ Trello REST API | fetch() from UI iframe | Must be in networkAccess allowedDomains |
| clientStorage ↔ UI | Always mediated through sandbox; UI cannot call clientStorage directly | Token round-trip adds ~1 message cycle on startup |

## Anti-Patterns

### Anti-Pattern 1: Calling fetch from the Sandbox

**What people do:** Try to use `fetch()` in `code.ts` to call external APIs directly.

**Why it's wrong:** The sandbox runs in QuickJS (WASM) with no browser APIs. `fetch` is undefined. This will throw a runtime error.

**Do this instead:** Put all network calls in the UI iframe. Pass the response data back to the sandbox via postMessage if the sandbox needs to process it.

### Anti-Pattern 2: Accessing Figma API from the UI Thread

**What people do:** Try to call `figma.currentPage` or any `figma.*` API from `ui.tsx`.

**Why it's wrong:** The `figma` global object does not exist in the iframe. The Plugin API is sandboxed to the main thread only.

**Do this instead:** In `code.ts`, read what you need from the Figma API and postMessage the data to the UI.

### Anti-Pattern 3: Using localStorage in the Plugin

**What people do:** Try to use `localStorage.setItem()` in the UI thread to persist tokens.

**Why it's wrong:** The plugin iframe is sandboxed and does not have access to a stable localStorage (the Figma Electron app environment does not guarantee persistence here).

**Do this instead:** Use `figma.clientStorage` in the sandbox thread for any persistent data. Send tokens from the UI to the sandbox via postMessage for storage.

### Anti-Pattern 4: Rendering All Comments from All Pages

**What people do:** Display all comments returned by `GET /v1/files/:key/comments` without filtering.

**Why it's wrong:** A large design file can have hundreds of comments across many pages. The user's mental model is page-scoped. Showing everything overwhelms them.

**Do this instead:** Filter comments by matching `comment.client_meta.node_id` against nodes on `figma.currentPage`. The PROJECT.md explicitly scopes to page-level interaction.

### Anti-Pattern 5: Storing Tokens in setPluginData / setSharedPluginData

**What people do:** Store API tokens on document nodes using `node.setPluginData('token', value)`.

**Why it's wrong:** `setPluginData` is stored in the Figma file itself and synced across collaborators. Anyone with access to the file could potentially extract the token. It is also included in file exports.

**Do this instead:** Use `figma.clientStorage` which is stored locally on the user's machine, scoped to that user and plugin only.

## Scaling Considerations

This is a single-user tool run within a design session. Traditional scaling concerns (concurrent users, database load) do not apply.

| Concern | Reality for this project |
|---------|--------------------------|
| Rate limits | Figma REST API comments endpoint is Tier 2. At expected usage (a few fetches per session), this is not a concern. |
| Comment volume | Figma files rarely exceed 200 top-level comments. Client-side filtering is trivially fast. |
| Trello card creation | Sequential card creation (one per selected comment) is fine at <20 cards per session. |
| Token expiry | Figma PATs can be set to never expire or with defined expiry. Trello tokens can be set to `expiration=never`. Handle 401 responses gracefully in the UI. |

## Sources

- [Figma Plugin Manifest — Official Docs](https://developers.figma.com/docs/plugins/manifest/)
- [Creating a UI — Figma Plugin API](https://developers.figma.com/docs/plugins/creating-ui/)
- [OAuth with Plugins — Figma Plugin API](https://developers.figma.com/docs/plugins/oauth-with-plugins/)
- [figma.clientStorage — Figma Plugin API](https://developers.figma.com/docs/plugins/api/figma-clientStorage/)
- [Figma REST API Comments Endpoints](https://developers.figma.com/docs/rest-api/comments-endpoints/)
- [Figma REST API Authentication](https://developers.figma.com/docs/rest-api/authentication/)
- [How Figma Built the Plugin System](https://www.figma.com/blog/how-we-built-the-figma-plugin-system/)
- [Trello REST API Authorization](https://developer.atlassian.com/cloud/trello/guides/rest-api/authorization/)
- [Trello REST API — Create Card](https://developer.atlassian.com/cloud/trello/rest/api-group-cards/)
- [Read Current Page Comments — Figma Forum](https://forum.figma.com/t/read-current-page-comments/38169)
- [figma.fileKey Access Discussion — Figma Forum](https://forum.figma.com/ask-the-community-7/how-to-use-figma-filekey-45224)

---
*Architecture research for: Figma Plugin with Trello integration*
*Researched: 2026-02-25*
