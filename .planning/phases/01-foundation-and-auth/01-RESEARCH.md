# Phase 1: Foundation and Auth — Research

**Phase:** 01-foundation-and-auth
**Researched:** 2026-02-26
**Requirements addressed:** AUTH-01, AUTH-02, AUTH-03, AUTH-04, UX-01, UX-02
**Confidence:** HIGH — all findings drawn from domain research already validated in SUMMARY.md

---

## What This Phase Must Deliver

The plugin is a blank repository today. Phase 1 must produce a working Figma plugin with:

1. A registered plugin ID locked into the manifest
2. A correctly configured build pipeline producing two bundles (sandbox + UI)
3. A typed message-passing bridge verified with a round-trip test
4. `figma.clientStorage` read/write working through the bridge
5. An auth setup screen where the user enters Figma PAT + Trello API key + Trello user token
6. Credentials stored, retrieved on next open, and passed to the UI without re-entry
7. Real-time per-field validation against the actual APIs (blur event, loading spinner, specific error messages)
8. A status screen shown after save, with persistent connection badges in the plugin header
9. Logout with confirmation, clearing all stored credentials
10. Re-auth flow triggered if stored credentials fail during future use
11. Proof-of-concept fetch to both `api.figma.com` and `api.trello.com` confirming CORS works from inside the plugin UI

---

## How Figma Plugins Are Structured

### The Two-Thread Constraint

Every Figma plugin runs in two completely isolated JavaScript contexts that communicate only via `postMessage`. This is not optional — it is enforced by the Figma runtime.

**Sandbox thread (`code.ts`):**
- Runs in QuickJS (WASM) — a restricted JavaScript engine
- Has access to the Figma Plugin API: `figma.currentPage`, `figma.fileKey`, `figma.clientStorage`, `figma.showUI()`, `figma.closePlugin()`
- Has NO browser APIs: no `fetch`, no DOM, no `localStorage`
- Is compiled to a single `dist/code.js` file

**UI thread (iframe):**
- Runs in a sandboxed `<iframe>` inside the Figma desktop app
- Has full browser APIs: `fetch`, DOM, `window`, `document`
- Has NO access to `figma.*` — calling any `figma.*` method here throws `figma is not defined`
- Is compiled to a single `dist/ui.html` file with all scripts inlined (Figma blocks external script tags)

The threads communicate via:
```typescript
// Sandbox → UI:
figma.ui.postMessage({ type: 'STORED_TOKENS', figmaToken: '...', trelloKey: '...', trelloToken: '...' })

// UI → Sandbox:
parent.postMessage({ pluginMessage: { type: 'SAVE_TOKEN', key: 'figma-pat', value: '...' } }, '*')

// UI receives from Sandbox:
window.onmessage = (event) => {
  const msg = event.data.pluginMessage
  if (msg?.type === 'STORED_TOKENS') { /* ... */ }
}

// Sandbox receives from UI:
figma.ui.onmessage = async (msg) => {
  if (msg.type === 'SAVE_TOKEN') { /* ... */ }
}
```

**Planning implication:** Every feature that needs Figma document data (file key, page ID) must go through a message round-trip. Auth is no exception — the UI cannot call `figma.clientStorage` directly.

### Build System

`create-figma-plugin` (esbuild-based) handles the two-bundle requirement automatically. It reads a `figma.build` section in `package.json` instead of a separate config file:

```json
{
  "figma-plugin": {
    "name": "Figma to Trello",
    "id": "<assigned-by-figma>",
    "api": "1.0.0",
    "documentAccess": "dynamic-page",
    "enablePrivatePluginApi": true,
    "editorType": ["figma"],
    "networkAccess": {
      "allowedDomains": ["https://api.figma.com", "https://api.trello.com"],
      "reasoning": "Fetches Figma file comments via REST API and creates Trello cards on behalf of the user."
    },
    "main": {
      "src": "src/code.ts",
      "handler": "default"
    },
    "ui": "src/ui.tsx"
  }
}
```

Run `build-figma-plugin --watch` during development. Output goes to `dist/code.js` and `dist/ui.html`.

**Planning implication:** No webpack config needed. The build system is configured in `package.json`. This eliminates a significant setup surface area.

---

## How Authentication Works

### Figma PAT (for Phase 2 comment reading — set up in Phase 1)

The user must generate a Personal Access Token from Figma Settings > Security > Personal access tokens with scope `file_comments:read`. This token is pasted into the plugin on first run and stored in `figma.clientStorage`. It is sent as a header on all Figma REST API calls:

```
GET https://api.figma.com/v1/files/:key/comments
Headers: X-Figma-Token: <PAT>
```

To validate the PAT during auth setup, call `GET https://api.figma.com/v1/me` — this endpoint is cheap (no file key needed), returns the user's name on success, and returns 403 on an invalid or expired token.

**UX-01 requirement:** The plugin must display a link to Figma Settings so the user knows where to get their PAT. The CONTEXT.md decision is to show this link at the top of the Figma section of the auth form.

### Trello API Key + User Token (two separate credentials)

Trello uses a two-credential model:

1. **API key** — identifies the application; the developer generates this once at `https://trello.com/power-ups/admin` and it is the same for all users of the plugin. This is not a secret — it can be embedded in the plugin or requested from the user.
2. **User token** — authorizes the user's account; each user generates theirs by visiting a Trello authorization URL and copying the displayed token.

The authorization URL (which UX-02 requires the plugin to link to):
```
https://trello.com/1/authorize?expiration=never&name=FigmaToTrello&scope=read,write&response_type=token&key={API_KEY}
```

All Trello API calls use both as query parameters or in the request body:
```
POST https://api.trello.com/1/cards
Body: { key: API_KEY, token: USER_TOKEN, idList: LIST_ID, name: '...', desc: '...' }
```

To validate the Trello token during auth setup, call `GET https://api.trello.com/1/members/me?key={key}&token={token}` — returns the user's name on success, 401 on an invalid token.

**Decision from CONTEXT.md:** User provides both Figma PAT and Trello API key + token in a single-page form, not a wizard. There are two clearly separated sections with links at the top of each.

**Note on Trello API key distribution:** The API key identifies the "app" (this plugin). It is safe to embed it in the plugin source or ship it as a build-time constant — it is not sensitive and does not grant any account access on its own. The user token is the sensitive credential. However, both should come from the user for simplicity and to avoid the developer's API key being used by all users on the developer's rate limit quota. The CONTEXT.md decisions do not specify this; it needs a planning decision. Options:
- Ask user for both API key and token (most flexible, independent per user)
- Embed the developer API key, ask user only for their token (simpler UX, shared quota)

### Token Storage

Tokens are stored in `figma.clientStorage` — an async key-value store in the sandbox thread scoped to the plugin ID + user. It is encrypted per-user and not accessible to other plugins or other users.

```typescript
// In code.ts (sandbox thread only)
await figma.clientStorage.setAsync('figma-pat', figmaPat)
await figma.clientStorage.setAsync('trello-api-key', trelloKey)
await figma.clientStorage.setAsync('trello-token', trelloToken)

// On plugin open, read and send to UI:
const figmaToken = await figma.clientStorage.getAsync('figma-pat') // returns undefined if not set
const trelloKey = await figma.clientStorage.getAsync('trello-api-key')
const trelloToken = await figma.clientStorage.getAsync('trello-token')
figma.ui.postMessage({ type: 'STORED_TOKENS', figmaToken, trelloKey, trelloToken })
```

**Critical:** The UI must always handle the case where `getAsync` returns `undefined` — this happens on first run, after logout, or if the plugin ID changes. The graceful response is to show the auth form.

### Auth State Machine

The auth state drives what the UI renders:

```
LOADING (plugin opening, waiting for sandbox to send stored tokens)
  ↓
UNAUTHENTICATED (no tokens in storage, or tokens cleared on logout)
  → Show AuthSetup form
  → User fills form and clicks Save
  → Per-field validation on blur (API call for each credential)
  → All valid → SAVE_TOKENS → sandbox stores → plugin proceeds to AUTHENTICATED

AUTHENTICATED (tokens loaded and validated)
  → Show status screen then proceed to main plugin UI
  → On any 401/403 from API during use → TOKEN_INVALID

TOKEN_INVALID (stored tokens no longer work)
  → Show auth form with pre-filled fields and specific error message
  → "Your Figma PAT has expired. Please generate a new one in Figma Settings > Security."
  → After correction, same validation flow as initial setup
```

---

## Manifest Configuration

The manifest is generated from `package.json` by `create-figma-plugin`. The key flags for Phase 1:

### `enablePrivatePluginApi: true`

Required to access `figma.fileKey`. Without this flag, `figma.fileKey` is `undefined`. This flag is only available for private or org-internal plugins — Figma Community (public) plugins cannot use it.

**Phase 1 decision required:** Is this plugin private or public?
- **Private plugin:** Use `enablePrivatePluginApi: true`. Simpler. `figma.fileKey` works automatically.
- **Community plugin:** Cannot use this flag. File key must be extracted from the file URL pasted by the user.

The STATE.md notes this as an open blocker: "Distribution decision needed — private plugin vs Figma Community listing changes how `figma.fileKey` is accessed." This must be resolved in Phase 1 because it changes the auth form design (add a URL input field or not).

**Recommendation based on research:** Default to private plugin for MVP. This avoids the URL-input complexity and focuses on validating the core workflow. Switching to Community listing later requires adding a file URL field and URL parsing logic — a contained change.

### `documentAccess: "dynamic-page"`

Required for all new Figma plugins since Figma's 2024 update. Without it, some Plugin APIs related to page access may not work correctly.

### `networkAccess.allowedDomains`

Both `https://api.figma.com` and `https://api.trello.com` must be listed here before any fetch is attempted. If either domain is missing, Figma blocks the request with a CSP error that does not look like a CORS error — it looks like a network failure. Add these in Phase 1 setup before writing any API call code.

### Plugin ID

The plugin ID is assigned by Figma when the plugin is registered via Figma Desktop (Plugins > Development > Create new plugin). It must be committed to version control immediately after registration. If the ID changes, all `figma.clientStorage` data is silently lost for all users. Register early, lock in early.

---

## What the Auth UI Must Do

Based on the CONTEXT.md decisions:

### Auth Form (single page, two sections)

**Section 1: Figma**
- Link at top: "Get your Figma PAT" → `https://www.figma.com/settings` (specifically to Settings > Security)
- Single text input: "Figma Personal Access Token" (type=password, paste-friendly)
- On blur: make API call to `GET /v1/me` with the entered token
- While validating: show loading spinner inside the field
- On success: show green check, store token
- On failure: show specific error — "Invalid Figma PAT. Generate a new one at Figma Settings > Security."
- On network error: retry 2-3 times, then show "Network error — check your connection and try again"

**Section 2: Trello**
- Link at top: "Get your Trello token" → the Trello authorization URL with the API key prefilled
- Two inputs: "Trello API Key" and "Trello User Token" (both type=password)
- On blur for each: validate with `GET /1/members/me`
- Same loading/error/success pattern as Figma section
- Specific error: "Invalid Trello credentials. Check your API key and regenerate your token."

**Save button:**
- Disabled until all fields pass validation
- On click: re-validate all three fields simultaneously (in case the user modified a field after blur)
- Store all tokens in clientStorage via sandbox
- Navigate to status screen

### Status Screen (after save)

Shown immediately after successful credential save:
- "Figma: Connected" badge with green indicator
- "Trello: Connected" badge with green indicator
- Brief confirmation that the plugin is ready to use
- Proceed to main comment workflow (Phase 2)

### Persistent Header Badges

From CONTEXT.md: status badges are always visible at the top of the plugin. Each badge is clickable to trigger re-authentication for that service:
- "✓ Connected" (green) — Figma or Trello is authenticated
- "✗ Disconnected" (red) — credential missing or invalid

The badges are rendered in every view, not just the auth screens. They must be part of the root `App` component, not a specific route.

### Logout

From CONTEXT.md:
- Logout is in a settings menu, not in the main header (prevent accidental clicks)
- Clicking logout shows a confirmation dialog: "Clear all credentials? You'll need to re-enter them to use the plugin."
- On confirm: clear all three keys from `figma.clientStorage`, reset auth state to UNAUTHENTICATED, show auth form
- Logout clears everything — no partial logout per service

---

## CORS Behavior for the Plugin UI

The plugin UI iframe sends requests with a `null` origin. APIs must respond with `Access-Control-Allow-Origin: *` for these requests to succeed.

Both `api.figma.com` and `api.trello.com` do support this. This has been confirmed in the domain research (PITFALLS.md, STACK.md). No proxy is needed.

However, this must be verified with a real prototype fetch in Phase 1 before building the full auth flow. If either API rejects null-origin requests in the Figma runtime (not just in the browser), the fallback is a Cloudflare Worker proxy — but all evidence says this will work directly.

**Prototype test to run in Phase 1:**
1. In the UI thread, call `fetch('https://api.figma.com/v1/me', { headers: { 'X-Figma-Token': '<hardcoded-dev-PAT>' } })`
2. Log the response status to Figma's plugin console
3. Repeat for `fetch('https://api.trello.com/1/members/me?key=<dev-key>&token=<dev-token>')`
4. If both return 200, CORS is confirmed — proceed with the full implementation

---

## Project Structure for Phase 1

Based on the architecture research, Phase 1 produces this structure (subset of the full structure):

```
figma-exten/
├── manifest.json           # Generated by create-figma-plugin from package.json
├── package.json            # figma-plugin config block, scripts, dependencies
├── tsconfig.json           # TypeScript config for both threads
├── src/
│   ├── code.ts             # Sandbox: reads clientStorage, sends tokens to UI, handles close
│   ├── ui.tsx              # UI entry: renders App component
│   ├── components/
│   │   ├── App.tsx         # Root: auth state machine, persistent header with badges
│   │   ├── AuthSetup.tsx   # Two-section auth form (Figma PAT + Trello key/token)
│   │   └── StatusScreen.tsx # Post-save connected status display
│   ├── hooks/
│   │   └── useAuth.ts      # Manages auth state, bridges clientStorage round-trip
│   ├── services/
│   │   ├── figmaApi.ts     # validate(pat): calls GET /v1/me; returns {valid, name, error}
│   │   └── trelloApi.ts    # validate(key, token): calls GET /1/members/me; returns {valid, name, error}
│   └── types/
│       └── messages.ts     # Typed message envelopes for the postMessage bridge
└── dist/                   # Build output (gitignored)
    ├── code.js
    └── ui.html
```

Phase 2 adds `CommentList.tsx`, `CommentItem.tsx`, `figmaApi.getComments()`, `trelloApi.createCard()`, `useComments.ts`.

---

## Build Order for Phase 1

The architecture research is explicit that components must be built in dependency order:

1. **Register the plugin** in Figma Desktop — get the permanent plugin ID, commit it to the manifest
2. **Scaffold the project** — `npm create figma-plugin@latest`, configure `package.json`, verify `build-figma-plugin --watch` produces `dist/code.js` and `dist/ui.html` without errors
3. **Set up the manifest** — add `enablePrivatePluginApi: true`, `documentAccess: "dynamic-page"`, and `networkAccess.allowedDomains` for both APIs
4. **Establish the message bridge** — write `code.ts` with a message handler and `ui.tsx` that sends a test message and receives the response; verify the round-trip works in Figma Desktop
5. **Implement `figma.clientStorage` round-trip** — write `SAVE_TOKEN` / `GET_TOKEN` handlers in `code.ts`; write `useAuth.ts` that sends and receives these messages
6. **Run CORS prototype test** — hardcode dev credentials, make a real fetch to both APIs from within the plugin UI, confirm 200 responses
7. **Build `AuthSetup.tsx`** — two-section form, per-field blur validation calling the real APIs, loading spinners, specific error messages
8. **Build `App.tsx` auth state machine** — LOADING → UNAUTHENTICATED / AUTHENTICATED / TOKEN_INVALID transitions
9. **Build persistent header badges** — status indicators that render in all states
10. **Build `StatusScreen.tsx`** — shown after successful save
11. **Build logout flow** — settings menu with confirmation dialog, clear all tokens, reset to auth form
12. **Add `figma.closePlugin()` handlers** — `figma.on('close', ...)` and on all plugin exit paths

---

## Key Planning Decisions Required

These are gaps that need a decision before the planner can write the task breakdown:

### 1. Distribution scope (private vs Community)

**Decision needed:** Will this plugin be distributed as a private plugin (shared via link) or submitted to Figma Community?

- **Private:** Use `enablePrivatePluginApi: true`, `figma.fileKey` works automatically, no URL input needed
- **Community:** Cannot use private API, must add "Paste your Figma file URL" field to auth form, parse the file key from the URL pattern `https://www.figma.com/design/{FILE_KEY}/...`

**Recommendation:** Default to private for Phase 1. Add URL-paste fallback in a later phase if Community listing becomes a goal.

### 2. Trello API key handling

**Decision needed:** Does the user provide their own Trello API key, or does the developer embed one?

- **User provides their own:** User visits `https://trello.com/power-ups/admin`, generates an API key, pastes it into the plugin. Fully independent per user, no rate limit sharing. More setup friction.
- **Developer embeds one:** Developer generates a single API key and hard-codes it in the plugin build. Users only need to paste their user token. Less friction but all users share the developer's rate limit (300 requests/10 seconds per key — not a concern at small scale).

**Recommendation:** For MVP targeting personal/team use, embedding the developer API key and asking users only for their token is the simpler UX. Both fields remain in the form but the API key can be pre-filled and hidden. This can be changed if the plugin becomes widely distributed.

### 3. Window size for `figma.showUI()`

The CONTEXT.md does not specify. The auth form has two sections with multiple fields each. A minimum height of 480px and width of 320px is needed to display comfortably. The call in `code.ts`:

```typescript
figma.showUI(__html__, { width: 360, height: 520, themeColors: true })
```

`themeColors: true` applies Figma's native light/dark theme to the `@create-figma-plugin/ui` components automatically.

---

## Critical Pitfalls to Prevent in Phase 1

These are the Phase 1-relevant pitfalls from the domain research. Each has a concrete prevention:

| Pitfall | Prevention |
|---------|------------|
| Plugin ID changes, all storage wiped | Register plugin in Figma Desktop in step 1; lock ID into `package.json`/`manifest.json` before writing any code |
| Missing `networkAccess.allowedDomains` | Add both `api.figma.com` and `api.trello.com` during manifest setup (step 3), before any fetch code exists |
| `fetch` called from sandbox thread | Keep `code.ts` to `figma.*` calls only; all network calls go in `services/figmaApi.ts` and `services/trelloApi.ts` (UI thread) |
| Credentials hardcoded in source | Never add any token or key literal to source files; all credentials come from user input stored in `figma.clientStorage` |
| `figma.clientStorage` returns `undefined` and plugin crashes | `useAuth.ts` must handle `undefined` on all three token keys; undefined → show auth form, not an error |
| `figma.closePlugin()` never called | Add `figma.on('close', () => figma.closePlugin())` in `code.ts` setup; verify it fires when user closes the plugin window |
| `localStorage` used in UI thread | Never use `localStorage` in the plugin UI; all persistent data goes through `figma.clientStorage` via the message bridge |
| CORS errors from null origin | Run the prototype fetch test (step 6) before building the auth form; if CORS fails, add a proxy before proceeding |
| Tokens sent via `postMessage` with `*` origin | When posting auth tokens from sandbox to UI, use `'*'` is acceptable since the UI is Figma's own iframe; but sending from UI to sandbox use `parent.postMessage({ pluginMessage: ... }, '*')` — Figma handles the security boundary |

---

## What "Done" Looks Like for This Phase

The phase is complete when:

- [ ] **AUTH-01:** User can enter a Figma PAT, see it validated against the Figma API (with specific success/error feedback), and have it stored between plugin sessions
- [ ] **AUTH-02:** User can enter a Trello API key and user token, see them validated against the Trello API, and have them stored between sessions
- [ ] **AUTH-03:** User sees connection status badges (Connected/Disconnected) for both services, always visible in the plugin header
- [ ] **AUTH-04:** User can log out via settings menu with confirmation, which clears all stored credentials and returns to the auth form
- [ ] **UX-01:** Auth form shows "Get your Figma PAT" link at the top of the Figma section
- [ ] **UX-02:** Auth form shows "Get your Trello token" link (to the Trello authorization URL) at the top of the Trello section
- [ ] Plugin opens immediately to the auth form on first run (no welcome splash screen per CONTEXT.md)
- [ ] On subsequent runs with valid stored tokens, plugin skips the form and shows the connected status screen
- [ ] On subsequent runs with invalid/expired stored tokens, plugin shows the auth form with a specific error message indicating which token failed and why
- [ ] `figma.closePlugin()` is called on all exit paths (window close, logout, error)
- [ ] Prototype fetch to both APIs from inside the plugin UI confirms CORS is not blocked
- [ ] Plugin ID is registered and permanently committed to version control

---

## What This Phase Does NOT Include

To prevent scope creep:

- Comment fetching or display (Phase 2)
- Trello board/list selection (Phase 2) — though the Trello service file is stubbed with type definitions
- Card creation (Phase 2)
- Export history (Phase 3)
- Any UI beyond the auth form, status screen, and header badges

---

## Dependencies and Versions

From the stack research, verified against npm registry as of 2026-02-25:

| Package | Version | Role |
|---------|---------|------|
| `typescript` | `5.9.x` | Language |
| `@figma/plugin-typings` | `1.123.x` | Plugin API types (devDependency) |
| `@create-figma-plugin/build` | `4.0.x` | Build CLI (devDependency) |
| `@create-figma-plugin/ui` | `4.0.x` | Preact UI kit |
| `@create-figma-plugin/utilities` | `4.0.x` | Typed `emit`/`on` helpers |
| `preact` | `10.28.x` | UI framework (auto-aliased by build CLI) |
| `vitest` | `4.0.x` | Unit testing (devDependency) |

All `@create-figma-plugin/*` packages must be on the same major version (4.x). Do not mix versions.

Do NOT install: `axios`, `react` (as a direct import), `webpack`, `jest`.

---

*Research completed: 2026-02-26*
*Phase: 01-foundation-and-auth*
*Ready for planning: yes*
