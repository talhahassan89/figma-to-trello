# Stack Research

**Domain:** Figma Plugin with Third-Party API Integration (Trello)
**Researched:** 2026-02-25
**Confidence:** HIGH — versions verified against npm registry and official docs

---

## Figma Plugin Architecture: What You Must Understand First

Before picking libraries, the architectural constraint shapes every other decision.

A Figma plugin runs in **two isolated contexts** that communicate only via `postMessage`:

1. **Main thread (sandbox):** Has access to the Figma scene (`figma.*` API), but NO browser APIs. No `fetch`, no `XMLHttpRequest`, no `localStorage`, no DOM.
2. **UI iframe:** Has full browser APIs (`fetch`, DOM, `localStorage`), but NO access to the Figma scene.

This means:
- Reading Figma comments → must happen in the **UI iframe** (via REST API), then passed to main thread if needed to touch the scene.
- Calling Trello API → must happen in the **UI iframe**.
- Storing user tokens → `figma.clientStorage` (main thread), accessed via message passing from the UI.

The plugin has two entry points declared in `manifest.json`: `main` (sandbox code) and `ui` (iframe HTML/JS). They are **bundled separately**.

---

## Recommended Stack

### Core Technologies

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| TypeScript | 5.9.x | Language for both main + UI code | Figma officially recommends it; `@figma/plugin-typings` provides full autocomplete for the entire Plugin API; catches architectural mistakes (e.g., using `fetch` in wrong thread) at compile time |
| Figma Plugin API | 1.0.0 (manifest `api` field) | Access Figma scene: file key, current page, pass messages | The only way to interact with Figma internals; `figma.fileKey`, `figma.currentPage`, `figma.clientStorage` are all accessed here |
| Figma REST API | v1 (`/v1/files/:key/comments`) | Read comments from current file | The **Plugin API has no method to read comments**; you must call the Figma REST API from the UI iframe using the user's personal access token |
| Trello REST API | v1 (`/1/cards`, `/1/boards`, `/1/lists`) | Create cards in Trello | Simplest task management API: one `POST /1/cards` with `idList`, `name`, `desc` creates a card; no OAuth server needed for personal-use token flow |
| Preact | 10.28.x | UI framework for the plugin panel | 3KB gzipped vs React's 40KB; `create-figma-plugin` UI kit is built on Preact; `build-figma-plugin` CLI auto-swaps React imports to Preact compat, so you can write React syntax and ship Preact |
| esbuild | 0.27.x (via `create-figma-plugin`) | Bundler for both main thread + UI | Sub-second builds; handles the two-bundle output requirement (main + UI) automatically via the `create-figma-plugin` build CLI; TypeScript + JSX/TSX out of the box |

### Supporting Libraries

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| @figma/plugin-typings | 1.123.x | TypeScript types for entire Plugin API | Always — install as `devDependency`; provides type safety for `figma.fileKey`, `figma.currentPage.comments`, `figma.clientStorage`, `postMessage` payloads |
| @create-figma-plugin/ui | 4.0.x | Preact component library matching Figma's design system | Use for all UI: `Button`, `Checkbox`, `TextboxMultiline`, `LoadingIndicator` — looks native, handles Figma's dark/light theme automatically |
| @create-figma-plugin/build | 4.0.x | CLI that wraps esbuild for the two-bundle build | Replaces manual esbuild config; reads `figma.build` section in `package.json`; handles `main` + `ui` bundles with one command |
| @create-figma-plugin/utilities | 4.0.x | Typed `postMessage` helpers (`emit`, `on`) | Makes cross-thread communication type-safe; without it you're casting `event.data as any` everywhere |

### Development Tools

| Tool | Purpose | Notes |
|------|---------|-------|
| Vitest | Unit testing for business logic | Test comment filtering, card payload assembly, token validation — all pure functions that don't touch Figma or Trello live APIs; run with `vitest run` |
| TypeScript compiler (`tsc --noEmit`) | Type checking without bundling | Run in CI; `build-figma-plugin` does not type-check by default — add `--typecheck` flag or run `tsc` separately |
| VS Code + Figma Plugin extension | In-editor plugin development | Figma Desktop's "Open Console" and "Reload Plugin" are your primary debug loop; no browser devtools equivalent for the main sandbox |

---

## Installation

```bash
# Scaffold with create-figma-plugin (recommended starting point)
npm create figma-plugin@latest

# Or install individually into an existing project:

# Core typings (devDependency — not bundled)
npm install -D @figma/plugin-typings typescript

# create-figma-plugin toolkit
npm install -D @create-figma-plugin/build
npm install @create-figma-plugin/ui @create-figma-plugin/utilities

# Testing
npm install -D vitest @testing-library/preact
```

---

## Authentication Strategy

This project requires **two separate auth tokens**, both stored with `figma.clientStorage`:

### Figma REST API (for reading comments)
- **Method:** Personal Access Token (PAT), entered by the user in the plugin UI on first run
- **Header:** `X-Figma-Token: <pat>`
- **Scope needed:** `file_comments:read`
- **Why PAT over OAuth:** OAuth for Figma requires a running server to handle the callback. A PAT is sufficient for a personal-use tool; the user generates one from Figma Settings > Security and pastes it into the plugin once.

### Trello API (for creating cards)
- **Method:** API Key + User Token pair, entered by the user in the plugin UI
- **Query params:** `?key=<api_key>&token=<user_token>`
- **Why not OAuth:** Trello's token flow (`https://trello.com/1/authorize`) is a simple redirect to a page where the user clicks "Allow" and copies the token. No server needed. Trello uses OAuth 1.0a but wraps it in a simple URL-based token grant that doesn't require your app to run a callback server.
- **CORS note:** Trello's API sets `Access-Control-Allow-Origin: *`, so it is callable from the plugin UI iframe's null origin.

### Token Storage Flow
```
User enters PAT + Trello tokens in UI
  → UI sends tokens to main thread via postMessage
  → Main thread calls figma.clientStorage.setAsync('figma_pat', token)
  → On next open, main thread reads clientStorage, sends tokens to UI via postMessage
  → UI uses tokens for all API calls
```

---

## Manifest Configuration

```json
{
  "name": "Figma to Trello",
  "id": "YOUR_PLUGIN_ID",
  "api": "1.0.0",
  "main": "dist/main.js",
  "ui": "dist/ui.html",
  "editorType": ["figma"],
  "networkAccess": {
    "allowedDomains": [
      "api.figma.com",
      "api.trello.com"
    ]
  }
}
```

Key points:
- `api: "1.0.0"` is the current and only major version (Figma has not introduced a v2).
- `editorType: ["figma"]` targets the design editor only (not FigJam, Dev Mode, or Slides).
- `networkAccess.allowedDomains` must explicitly list every domain your plugin fetches from; Figma enforces CSP and blocks unlisted domains.

---

## Alternatives Considered

| Recommended | Alternative | When to Use Alternative |
|-------------|-------------|-------------------------|
| `create-figma-plugin` CLI | Manual esbuild config | When you need very custom build steps not supported by the CLI's plugin API |
| Preact (via `@create-figma-plugin/ui`) | React 19 | If you need React-specific ecosystem (React Server Components, Next.js integrations) — not relevant in plugin context |
| Personal Access Token (Figma) | Figma OAuth 2.0 | When building a public plugin distributed on Figma Community and you cannot ask users to manually create a PAT |
| Key+Token query params (Trello) | Full Trello OAuth 1.0a server flow | When building a public app where users cannot be asked to paste tokens |
| Vitest | Jest | Only if the rest of your toolchain is Webpack-based; Vitest integrates more cleanly with esbuild/ESM output |
| `figma.clientStorage` | Browser `localStorage` | Never use `localStorage` for persistent data in a plugin — the iframe's storage does not persist reliably between plugin sessions |

---

## What NOT to Use

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| `axios` for HTTP | Adds ~13KB to the bundle for functionality that native `fetch` covers entirely; the UI iframe has full browser `fetch` | Native `fetch` in the UI iframe |
| Webpack 5 | Significantly slower builds than esbuild; requires manual config for the two-bundle (main + ui) output; no advantage in this context | `build-figma-plugin` CLI (esbuild-based) |
| `localStorage` / `sessionStorage` in the plugin iframe | Figma does not guarantee iframe persistence between plugin runs; storage is unreliable | `figma.clientStorage` (main thread) via `postMessage` |
| React 19 without Preact compat | 40KB gzipped baseline; plugin UIs should load instantly; React DevTools integration does not work in the Figma sandbox | Preact 10 (write React syntax, `build-figma-plugin` auto-converts imports) |
| Jest | Requires CommonJS transform setup; ESM support is still painful in Jest 29; testing code that uses `fetch` requires additional mocking infrastructure | Vitest — native ESM, zero config with TypeScript |
| Full OAuth server for Trello | Trello's simple token grant achieves the same result without infrastructure; overkill for a personal-use plugin | Trello API Key + User Token |
| Figma Plugin API to read comments | `figma.comments` does not exist in the Plugin API; the main thread sandbox has no comment-reading capability | Figma REST API `GET /v1/files/:key/comments` called from the UI iframe |

---

## Stack Patterns by Variant

**If this remains a personal-use / team-internal plugin (no Figma Community listing):**
- Use PAT (Figma) + API Key/Token (Trello) — simplest auth, no server required
- Store credentials in `figma.clientStorage`
- Ship as an unlisted plugin shared via link

**If this expands to a public Figma Community plugin:**
- Replace Figma PAT flow with Figma OAuth 2.0 (requires a hosted server for the callback)
- Replace Trello key/token paste with OAuth 1.0a server-side flow
- Add a backend service (lightweight Node.js/Express or Cloudflare Workers) to handle token exchange

**If adding more task platforms (Linear, Jira, Asana) in v2:**
- Abstract the task creation behind a platform adapter interface (`createCard(payload): Promise<void>`)
- Each platform implements the adapter; the UI stays platform-agnostic
- No additional bundler or framework changes needed

---

## Version Compatibility

| Package | Compatible With | Notes |
|---------|-----------------|-------|
| `@create-figma-plugin/ui@4.0.3` | `preact@10.x` | The `@create-figma-plugin` suite versions (build, ui, utilities) must all be on the same major version (currently 4.x) |
| `@figma/plugin-typings@1.123.0` | `typescript@5.x` | Plugin typings track the live Plugin API; update regularly to get new API type definitions |
| `typescript@5.9.x` | `esbuild@0.27.x` | esbuild handles TS transpilation; tsc is only used for type checking (`--noEmit`) |
| `vitest@4.0.x` | `typescript@5.x` | No additional config needed for TypeScript with Vitest |

---

## Critical Gotchas

1. **Comments are not in the Plugin API.** `figma.currentPage.comments` does not exist. You must call `GET /v1/files/:file_key/comments` via the Figma REST API from your UI iframe. The file key is available in the main thread via `figma.fileKey` and must be passed to the UI via `postMessage`.

2. **Network requests must come from the UI iframe, not the main thread.** The main sandbox has no `fetch`. Calling `fetch()` in `code.ts` will throw a runtime error.

3. **CORS from the UI iframe uses a null origin.** Only APIs that respond with `Access-Control-Allow-Origin: *` can be called directly. Both `api.figma.com` and `api.trello.com` support this, so there is no CORS blocker for this specific project.

4. **`figma.clientStorage` is main-thread only.** The UI cannot call it directly. Pass tokens from UI to main thread via `postMessage`, store them there, and retrieve them the same way on plugin open.

5. **Manifest `networkAccess.allowedDomains` is required.** If you omit it or forget to list a domain, Figma silently blocks the request with a CSP error — not a standard network error. Always declare both `api.figma.com` and `api.trello.com`.

---

## Sources

- [Figma Plugin Manifest docs](https://developers.figma.com/docs/plugins/manifest/) — api field format, editorType values, networkAccess structure
- [How Plugins Run](https://developers.figma.com/docs/plugins/how-plugins-run/) — main thread vs iframe capabilities confirmed
- [Making Network Requests](https://developers.figma.com/docs/plugins/making-network-requests/) — confirmed fetch must come from UI iframe; CORS null-origin behavior
- [OAuth with Plugins](https://developers.figma.com/docs/plugins/oauth-with-plugins/) — confirmed server requirement for OAuth; PAT alternative strategy
- [Figma REST API Authentication](https://developers.figma.com/docs/rest-api/authentication/) — PAT flow, X-Figma-Token header, file_comments:read scope
- [Figma REST API Comments Endpoints](https://developers.figma.com/docs/rest-api/comments-endpoints/) — GET /v1/files/:key/comments confirmed; Plugin API cannot read comments
- [Trello REST API Authorization](https://developer.atlassian.com/cloud/trello/guides/rest-api/authorization/) — key+token query param auth, no server needed
- [Trello POST /1/cards](https://developer.atlassian.com/cloud/trello/rest/api-group-cards/) — required fields: idList; optional: name, desc
- [figma.clientStorage](https://www.figma.com/plugin-docs/api/figma-clientStorage/) — 5MB limit, async API, main-thread only
- [@create-figma-plugin/ui npm](https://www.npmjs.com/package/@create-figma-plugin/ui) — version 4.0.3 confirmed
- [@figma/plugin-typings npm](https://www.npmjs.com/package/@figma/plugin-typings) — version 1.123.0 verified via `npm view`
- [esbuild](https://esbuild.github.io/) — version 0.27.3 verified via `npm view`; 10-100x faster than Webpack benchmark
- [Figma Libraries and Bundling](https://developers.figma.com/docs/plugins/libraries-and-bundling/) — Webpack and esbuild both documented; community tools (create-figma-plugin) highlighted
- [create-figma-plugin](https://yuanqing.github.io/create-figma-plugin/) — Preact-based UI kit, esbuild-powered CLI, version 4.0.3

---

*Stack research for: Figma Plugin with Trello integration*
*Researched: 2026-02-25*
