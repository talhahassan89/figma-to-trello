# Project Research Summary

**Project:** Figma to Trello — Comment Export Plugin
**Domain:** Figma Plugin with External REST API Integration (Trello)
**Researched:** 2026-02-25
**Confidence:** HIGH

## Executive Summary

This is a Figma plugin that bridges design review comments to Trello task cards. The product sits in a well-understood niche — comment-to-task export — with clear user demand validated by existing workarounds (Zapier/Make automations, now-deprecated Trello Power-Up, forum requests). The core architectural constraint that shapes every decision is Figma's mandatory two-thread model: a sandbox thread that has Plugin API access but no browser APIs, and a UI iframe that has full browser APIs but no Plugin API access. Critically, Figma comments cannot be read through the Plugin API at all — they require a separate REST API call from the UI iframe using a personal access token. This is the single most disorienting discovery for new Figma plugin developers and must be locked in as the foundational architectural decision before any feature work begins.

The recommended approach is a serverless plugin using TypeScript, Preact (via `create-figma-plugin`), and direct REST API calls to both `api.figma.com` and `api.trello.com` from the UI iframe. Authentication uses two user-provided credentials: a Figma personal access token (PAT) with `file_comments:read` scope, and a Trello API key plus user token via Trello's simple token grant URL. Both are stored in `figma.clientStorage` in the sandbox thread, passed to the UI via typed `postMessage` envelopes. No backend server is needed for MVP, which keeps infrastructure scope at zero.

The primary risk is scope creep. The core value proposition (select a comment, add context, create a Trello card with a Figma deeplink) is achievable in a single focused phase. The pitfalls research identifies 10 concrete failure modes, all of which cluster into two categories: architectural mistakes in Phase 1 (wrong thread, wrong storage, missing manifest config) and UX mistakes in Phase 2 (no board/list selection, missing error states, no empty state). Addressing architectural pitfalls in the scaffold phase and UX pitfalls in a dedicated polish phase gives a clear, low-risk path to a shippable v1.

---

## Key Findings

### Recommended Stack

The `create-figma-plugin` CLI (esbuild-based) is the correct foundation — it handles the mandatory two-bundle output (separate builds for sandbox and UI), provides TypeScript + JSX support out of the box, and ships a Preact-based UI kit that matches Figma's native design system. Preact is 3KB gzipped vs React's 40KB, which matters for plugin load time. All `@create-figma-plugin/*` packages must be on the same major version (currently 4.x). See `/Users/talhahassan/Code/figma-exten/.planning/research/STACK.md` for full version table.

**Core technologies:**
- TypeScript 5.9.x — language for both threads; `@figma/plugin-typings` provides Plugin API autocomplete and catches cross-thread mistakes at compile time
- Preact 10.x via `@create-figma-plugin/ui` — UI framework; write React syntax, build-figma-plugin auto-converts to Preact; looks native in Figma's panel
- esbuild 0.27.x via `@create-figma-plugin/build` — bundler; handles the two-bundle output requirement automatically
- Figma REST API v1 — only way to read comments; Plugin API has no comment-reading capability
- Trello REST API v1 — `POST /1/cards` with `idList`, `name`, `desc` is all that is needed for card creation
- `figma.clientStorage` — correct and only reliable storage for tokens; 5MB limit, scoped to user + plugin

**What NOT to use:**
- `axios` (14KB overhead; native `fetch` is sufficient)
- `localStorage` in the UI iframe (not reliably persistent in Figma's Electron environment)
- Webpack (slow, requires manual two-bundle config; esbuild is the right tool here)
- Full OAuth server for either Figma or Trello (unnecessary for a personal-use/team plugin)

### Expected Features

The feature dependency chain is strictly linear: authentication unlocks comment listing, which unlocks selection, which unlocks card creation, which unlocks export history. There is no way to reorder this. See `/Users/talhahassan/Code/figma-exten/.planning/research/FEATURES.md` for full prioritization matrix.

**Must have (table stakes — v1):**
- Token-based authentication for both Figma PAT and Trello key/token — without this, nothing works
- List top-level comments from the current Figma page — the core data source
- Multi-select comments for export — users need control; auto-selecting all creates noise
- Optional notes field per selected comment — key UX differentiator; raw comments are too terse for useful Trello cards
- Create Trello cards with structured description (comment text, Figma deeplink, page name, date, author, notes)
- Loading, error, success, and empty states for all async operations
- Logout / disconnect — necessary for account switching and error recovery
- Empty state when page has no comments

**Should have (competitive differentiators — v1.x after validation):**
- Destination selector: choose Trello board and list — without this, cards land in a hardcoded list that doesn't fit users' workflows; Pitfall #8 makes this nearly mandatory
- Export history tracking: badge already-exported comments to prevent duplicate cards
- Persist last-used board/list selection across sessions
- Comment author display in plugin UI

**Defer (v2+):**
- Multi-platform support (Linear, Jira, Asana) — validate single-platform workflow first
- AI comment summarization — defer until manual annotation proves insufficient
- Real-time or two-way sync — full product, not a feature; explicitly identified as an anti-feature
- Screenshot/frame thumbnail attached to Trello card — high value but adds significant complexity (`exportAsync`, base64 upload)
- Resolved-comment filtering

### Architecture Approach

The plugin is two JavaScript bundles communicating exclusively via `postMessage`. The sandbox thread (`code.ts`) reads `figma.currentPage`, `figma.fileKey`, and `figma.clientStorage` — all Figma Plugin API access happens here. The UI iframe (`ui.tsx`) makes all HTTP calls (both Figma REST API and Trello API) and renders the Preact component tree. Typed message envelopes using `@create-figma-plugin/utilities` (`emit`/`on`) make the cross-thread boundary type-safe. State management uses React's built-in `useState` + `useEffect` — no external state library needed for data volumes typical of a Figma file (< 50 comments per page). See `/Users/talhahassan/Code/figma-exten/.planning/research/ARCHITECTURE.md` for full data flow diagrams.

**Major components:**
1. `code.ts` (Sandbox) — reads file context, manages `figma.clientStorage` for both tokens, handles `figma.closePlugin()`
2. `ui.tsx` + component tree — renders auth setup, comment list with checkboxes and note fields, status bar; contains all `fetch` calls
3. `src/services/figmaApi.ts` — wraps `GET /v1/files/:key/comments` with token auth; filters response by current page
4. `src/services/trelloApi.ts` — wraps `GET /1/members/me/boards`, `GET /1/boards/:id/lists`, `POST /1/cards`
5. `src/hooks/useAuth.ts` — bridges `figma.clientStorage` round-trip; manages token state machine (UNAUTHENTICATED → TOKENS_STORED → AUTHENTICATED → TOKEN_INVALID)
6. `manifest.json` — declares `enablePrivatePluginApi: true` (for `figma.fileKey`), `documentAccess: "dynamic-page"`, and `networkAccess.allowedDomains` for both APIs

**Critical manifest flags:**
- `enablePrivatePluginApi: true` — required to access `figma.fileKey`; acceptable for private/org plugins; for public Community listing, switch to user-paste URL extraction
- `documentAccess: "dynamic-page"` — required by Figma's 2024 update for all new plugins

### Critical Pitfalls

The full list of 10 pitfalls with phase mapping is in `/Users/talhahassan/Code/figma-exten/.planning/research/PITFALLS.md`. The following five are the highest-consequence:

1. **Plugin API cannot read comments** — `figma.comments` does not exist; `figma.currentPage.comments` does not exist. All comment reading requires `GET /v1/files/:key/comments` via REST API from the UI iframe. Getting this wrong mid-build requires a major refactor of the entire data access layer.

2. **Main thread vs UI thread confusion causing silent failures** — `fetch` in `code.ts` throws `fetch is not defined`; `figma.*` in `ui.tsx` throws `figma is not defined`. Establish the typed message-passing pattern in the scaffold before any feature code is written. All network calls must live in the UI iframe.

3. **Missing `networkAccess.allowedDomains` in manifest** — Figma blocks unlisted domains with a CSP error that does not look like a CORS error. Both `api.figma.com` and `api.trello.com` must be declared before the first fetch test. This is a silent failure with a misleading error.

4. **Trello list ID not user-configurable** — `POST /1/cards` requires `idList` (the list within a board, not the board ID). Hardcoding a developer's test list ID makes the plugin unusable for any other user. The board/list selection UI is a required flow, not an enhancement. This pitfall is severe enough that it appears in the "Looks Done But Isn't" checklist.

5. **`figma.clientStorage` data loss on plugin ID change** — Storage is keyed by plugin ID. Regenerating the plugin ID during development wipes all stored user credentials. Register the plugin ID in Figma early (Phase 1) and lock it in the manifest.

---

## Implications for Roadmap

Based on the research, a 3-phase structure is recommended. The architecture research provides the build order directly; the pitfalls research identifies which items cannot be deferred.

### Phase 1: Foundation and Architecture Scaffold

**Rationale:** All 10 pitfalls are either prevented here or become significantly more expensive to fix later. The two-thread architecture, credential storage pattern, manifest configuration, and plugin registration must be correct before any feature work begins. The architecture research explicitly states "build these components in order" and lists scaffolding as step 1.

**Delivers:**
- Registered Figma plugin with permanent plugin ID locked in manifest
- Correctly configured manifest with `enablePrivatePluginApi`, `documentAccess: "dynamic-page"`, and `networkAccess.allowedDomains`
- Working two-bundle build pipeline (main + UI) via `create-figma-plugin`
- Typed `postMessage` bridge between sandbox and UI (verified with a round-trip test)
- `figma.clientStorage` read/write working via message bridge
- Auth setup screen: token entry for Figma PAT and Trello key/token
- Tokens stored, retrieved, and passed to UI on startup
- `figma.closePlugin()` called on all exit paths (success, error, UI close)
- Prototype fetch to `api.figma.com` and `api.trello.com` from within the plugin UI (confirms CORS works with null origin)

**Addresses (from FEATURES.md):** Authentication, persistent token storage, logout/disconnect
**Avoids:** Pitfalls 1, 3, 4, 5, 9 — the architectural mistakes that are expensive to fix later

### Phase 2: Core Comment-to-Card Workflow

**Rationale:** The feature dependency chain in FEATURES.md is linear. With the auth layer working, the remaining P1 features can be built end-to-end. The Trello board/list selector is included in this phase because Pitfall #8 identifies it as a required flow, not an optional enhancement — shipping without it makes the plugin unusable for any user other than the developer.

**Delivers:**
- Figma REST API service (`figmaApi.ts`) fetching comments for the current file
- Page-scoped comment filtering (using `client_meta.node_id` matched against `figma.currentPage`)
- Comment list UI with multi-select checkboxes and optional notes field per comment
- Trello board/list selector (fetch boards, fetch lists for selected board, persist selection in `figma.clientStorage`)
- Trello card creation with structured description (comment text, Figma deeplink, page name, date, author, notes)
- Loading, success, error, and empty states for all async operations
- `429` rate limit handling with user-readable error message and `Retry-After` support
- Per-card success/failure feedback for batch creation

**Implements (from ARCHITECTURE.md):** `figmaApi.ts`, `trelloApi.ts`, `CommentList`, `CommentItem`, `StatusBar`, `useComments` hook
**Avoids:** Pitfalls 7 (rate limit handling), 8 (hardcoded list ID), 4 (comment render scope)

### Phase 3: Polish and v1.x Differentiators

**Rationale:** Once the core workflow is validated with real users, the features that prevent duplicate work and improve multi-user team workflows are worth adding. These were explicitly labeled v1.x in FEATURES.md — they require the core flow to be working first.

**Delivers:**
- Export history tracking: store exported comment IDs in `figma.clientStorage`; show "already exported" badge on comment list
- Persist last-used Trello board/list selection
- Comment author display in plugin UI
- UX polish: minimum window size in `figma.showUI()`, differentiated error messages (auth failure vs rate limit vs network error), confirmation with Trello card links after batch creation

**Addresses (from FEATURES.md):** P2 features — export history, author display, destination persistence
**Avoids:** UX pitfalls from PITFALLS.md (no loading state, no empty state, no error differentiation, no post-creation confirmation)

### Phase Ordering Rationale

- **Architecture before features:** The two-thread constraint is non-negotiable. Building any feature before the message bridge and storage layer are working means refactoring later. The ARCHITECTURE.md build order is explicit on this.
- **Board/list selector in Phase 2, not Phase 3:** Pitfall #8 classifies a hardcoded list ID as a shipping blocker, not a v1.x enhancement. The feature research categorizes the board selector as P2, but the pitfalls research overrides this — it cannot be deferred if the plugin is to work for any user.
- **No sync or AI features in any phase:** Real-time sync is explicitly an anti-feature (FEATURES.md). AI summarization is a P3 defer. Both are out of scope for this roadmap.
- **v2+ platform expansion:** Multi-platform support (Linear, Jira) deferred until Trello workflow is validated. The STACK.md notes a platform adapter interface pattern to make this addition clean when the time comes.

### Research Flags

Phases likely needing deeper research during planning:
- **Phase 2 — Comment page filtering:** The approach for matching `comment.client_meta.node_id` to nodes on `figma.currentPage` needs a prototype test with real comment data. The ARCHITECTURE.md notes this "may require additional REST calls to resolve node → page." Validate the filtering logic before committing to the implementation approach.
- **Phase 2 — `figma.fileKey` access:** The `enablePrivatePluginApi: true` flag works for private/org plugins. If the plugin will be distributed on Figma Community, this flag is not available and the user-paste URL extraction approach must be implemented instead. The decision on distribution scope should be made before Phase 2.

Phases with standard patterns (research not needed):
- **Phase 1:** Two-bundle build setup with `create-figma-plugin` is thoroughly documented. TypeScript + Preact + esbuild is the canonical Figma plugin stack. No novel patterns.
- **Phase 3:** Export history with `figma.clientStorage` is a standard pattern. UX polish is implementation work, not research.

---

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | All versions verified against npm registry. Both `api.figma.com` and `api.trello.com` CORS behavior confirmed in official docs and community reports. `create-figma-plugin` version 4.0.3 confirmed as current. |
| Features | HIGH | Feature set validated against real user demand (forum posts, Zapier/Make usage patterns). Competitor analysis (Commentful, Linear plugin, deprecated Trello Power-Up) confirms the table stakes. Dependency chain is logically sound and internally consistent. |
| Architecture | HIGH | Two-thread model is a hard Figma runtime constraint, not a recommendation. All patterns sourced from official Figma developer docs. Auth state machine and data flows are derived from documented API behavior, not inference. |
| Pitfalls | HIGH | All 10 pitfalls sourced from official docs, community forum reports of real failures, and a published build postmortem (Evil Martians, DEV Community). Not theoretical — these are documented failures from real plugin builds. |

**Overall confidence:** HIGH

### Gaps to Address

- **Comment-to-page filtering implementation:** The exact mechanism for filtering comments to the current page using `client_meta.node_id` needs a working prototype before the Phase 2 implementation is finalized. The approach is architecturally sound but node ID matching behavior with Figma's data model needs empirical validation.
- **`figma.fileKey` in production:** The `enablePrivatePluginApi: true` flag works in development and for private plugins. If the plugin moves toward Figma Community listing, the file key acquisition strategy must change (URL extraction or user input). This decision should be made explicitly before or during Phase 1 to avoid a later refactor.
- **Trello token expiry in practice:** The token grant URL supports `expiration=never`, but Trello can still invalidate tokens. The `TOKEN_INVALID` state in the auth state machine needs to handle this gracefully with a clear re-authentication prompt rather than a generic error.

---

## Sources

### Primary (HIGH confidence — official documentation)
- [Figma Plugin Manifest docs](https://developers.figma.com/docs/plugins/manifest/) — api field, editorType, networkAccess, enablePrivatePluginApi
- [How Plugins Run](https://developers.figma.com/docs/plugins/how-plugins-run/) — main thread vs iframe capabilities confirmed
- [Making Network Requests](https://developers.figma.com/docs/plugins/making-network-requests/) — fetch from UI iframe only; CORS null-origin behavior
- [Figma REST API Comments Endpoints](https://developers.figma.com/docs/rest-api/comments-endpoints/) — Plugin API cannot read comments; REST only
- [Figma REST API Authentication](https://developers.figma.com/docs/rest-api/authentication/) — PAT flow, X-Figma-Token header, file_comments:read scope
- [Figma REST API Rate Limits](https://developers.figma.com/docs/rest-api/rate-limits/) — tier system, 429 behavior
- [figma.clientStorage](https://www.figma.com/plugin-docs/api/figma-clientStorage/) — 5MB limit, async API, main-thread only, scoped to user + plugin
- [OAuth with Plugins](https://developers.figma.com/docs/plugins/oauth-with-plugins/) — server requirement for OAuth; PAT alternative
- [Trello REST API Authorization](https://developer.atlassian.com/cloud/trello/guides/rest-api/authorization/) — key+token model, simple token grant URL
- [Trello POST /1/cards](https://developer.atlassian.com/cloud/trello/rest/api-group-cards/) — required fields: idList; optional: name, desc
- [Trello Rate Limits](https://developer.atlassian.com/cloud/trello/guides/rest-api/rate-limits/) — 300 req/10s per key, 100 req/10s per token

### Secondary (HIGH confidence — verified community + tooling)
- [create-figma-plugin](https://yuanqing.github.io/create-figma-plugin/) — Preact-based UI kit, esbuild-powered CLI, version 4.0.3 confirmed
- [@create-figma-plugin/ui npm](https://www.npmjs.com/package/@create-figma-plugin/ui) — version 4.0.3 confirmed
- [@figma/plugin-typings npm](https://www.npmjs.com/package/@figma/plugin-typings) — version 1.123.0 verified via `npm view`
- [Evil Martians: How to make next-level Figma plugins](https://evilmartians.com/chronicles/how-to-make-next-level-figma-plugins-auth-routing-storage-and-more) — auth, routing, clientStorage patterns
- [DEV Community: Every Wall I Hit Building a Figma Plugin](https://dev.to/aryansaxenaa/i-built-a-figma-plugin-to-kill-translation-bugs-before-they-reach-developers-heres-every-wall-i-2o1m) — empirical CORS and async pitfalls from a real build

### Tertiary (MEDIUM confidence — demand validation)
- [Figma Forum: Convert comment/thread to task](https://forum.figma.com/suggest-a-feature-11/convert-comment-thread-to-task-15839) — user demand signal
- [Make: Figma + Trello integration](https://www.make.com/en/integrations/figma/trello) — confirms existing demand for comment-to-card automation
- [Trello and Figma — Figma Learn](https://help.figma.com/hc/en-us/articles/360039828394-Trello-and-Figma) — Power-Up deprecated April 2024; confirms market gap
- [Commentful by Hypermatic](https://www.hypermatic.com/commentful/) — closest competitor analysis

---
*Research completed: 2026-02-25*
*Ready for roadmap: yes*
