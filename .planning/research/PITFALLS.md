# Pitfalls Research

**Domain:** Figma Plugin Development + External API Integration (Trello)
**Researched:** 2026-02-25
**Confidence:** HIGH

---

## Critical Pitfalls

### Pitfall 1: Accessing Comments via the Plugin API (Not Possible)

**What goes wrong:**
Developers assume they can read Figma comments using the Plugin API (e.g., calling some `figma.getComments()` method), build the entire comment-reading architecture around this assumption, and then discover during implementation that the Plugin API has no comment access whatsoever.

**Why it happens:**
The Figma Plugin API and the Figma REST API are two separate systems with different capabilities. The Plugin API controls the document scene (layers, components, nodes). Comments live outside the scene model. Most plugin tutorials and starter code focus exclusively on the Plugin API, creating a blind spot.

**How to avoid:**
Commit to the hybrid architecture from day one: the plugin UI iframe makes a direct REST API call to `GET /v1/files/{file_key}/comments` using the user's personal access token. Do NOT attempt to retrieve comments through `figma.*` methods — none exist. The REST API endpoint requires the `file_comments:read` OAuth scope or a personal access token.

Key endpoint: `GET https://api.figma.com/v1/files/{file_key}/comments`

**Warning signs:**
- Spending time searching the Figma Plugin API docs for a comment-reading method
- Starter templates that don't mention REST API calls
- Any code that calls `figma.root` or traverses scene nodes looking for comments

**Phase to address:**
Architecture/setup phase (before writing any data-access code). Must be decided before the first line of feature code.

---

### Pitfall 2: CORS Failure When Calling External APIs from the Plugin UI

**What goes wrong:**
The plugin UI runs inside a sandboxed iframe with a `null` origin. Fetch calls to the Figma REST API or the Trello API fail with CORS errors because most APIs reject requests from `null` origins — they only allow `Access-Control-Allow-Origin: *` or an explicit origin.

**Why it happens:**
Developers test API calls in the browser (where origin is their localhost) and everything works. When the same code runs inside the Figma plugin iframe, the origin becomes `null`, which triggers CORS policy rejections. This is not a configuration error — it is a fundamental constraint of Figma's plugin sandbox.

**How to avoid:**
There are two verified approaches:
1. **For APIs you control (e.g., a backend proxy):** Set `Access-Control-Allow-Origin: *` or configure the proxy to accept `null` origin explicitly.
2. **For Figma REST API and Trello API (which you don't control):** Both Figma (`api.figma.com`) and Trello (`api.trello.com`) already support `Access-Control-Allow-Origin: *` for their public REST APIs, so direct fetch calls from the plugin UI iframe WILL work — but this must be verified during early prototype testing.

Also: declare all external domains in `manifest.json` under `networkAccess.allowedDomains`. If a domain is not declared, Figma blocks the request with a CSP error before it even reaches CORS.

```json
{
  "networkAccess": {
    "allowedDomains": ["api.figma.com", "api.trello.com"],
    "reasoning": "Fetch Figma comments and create Trello cards"
  }
}
```

**Warning signs:**
- First fetch call to any external API fails in the plugin but works in the browser
- Console shows `null origin` or CSP blocked messages
- `networkAccess` is missing from `manifest.json`

**Phase to address:**
Phase 1 spike/prototype. Build a minimal fetch test against both APIs in the plugin context before building any real feature.

---

### Pitfall 3: Storing Credentials Insecurely (API Keys Hardcoded or in Plugin Code)

**What goes wrong:**
Developers embed Trello API keys, tokens, or Figma personal access tokens directly in the plugin's bundled JavaScript. Since all Figma plugin code is shipped as readable static files, any user who inspects the plugin's source can extract the credentials.

**Why it happens:**
Plugin code has no deployment pipeline in the traditional sense — there is no server-side secret management, no `.env` injection at build time that stays hidden. The final bundle is fully readable. Developers coming from web app backgrounds assume build-time secrets are safe.

**How to avoid:**
- Never hardcode any API credential in the plugin bundle
- User-provided credentials (Trello API key + token) must be entered by the user at runtime and stored in `figma.clientStorage` — NOT in the plugin's source code
- `figma.clientStorage` is encrypted per-user, per-plugin — it is the correct storage mechanism for tokens
- Display a one-time setup screen that prompts the user for their Trello API key and token; store it on first use, re-use on subsequent runs

```typescript
// Correct pattern: store at runtime
await figma.clientStorage.setAsync('trello_token', userProvidedToken);

// Correct pattern: retrieve at runtime
const token = await figma.clientStorage.getAsync('trello_token');
```

**Warning signs:**
- Any `const API_KEY = "..."` in plugin source code
- Any credentials committed to version control (even as "temporary" values)
- Build scripts that inject secrets into the bundle at compile time

**Phase to address:**
Phase 1 architecture. The credential storage pattern must be designed before the first Trello API call is written.

---

### Pitfall 4: main thread vs UI Thread Confusion Causing Silent Failures

**What goes wrong:**
Figma plugins have two execution contexts: the main thread (sandbox) which can access `figma.*` but has NO browser APIs, and the UI thread (iframe) which has full browser API access (fetch, DOM) but CANNOT access `figma.*`. Placing API calls in the wrong context causes silent failures or runtime errors that are hard to diagnose.

Specifically: trying to call `fetch()` from the main thread fails. Trying to call `figma.clientStorage` from the UI thread fails.

**Why it happens:**
The two-context architecture is unique to Figma plugins. New developers expect JavaScript to work uniformly. The error messages are sometimes misleading (referencing undefined variables rather than the architectural constraint).

**How to avoid:**
Follow this strict division:
- **Main thread (`code.ts`):** `figma.*` calls only. Read document info (file key, current page). Access `figma.clientStorage`. Send data to UI via `figma.ui.postMessage()`.
- **UI thread (`ui.html` / `ui.ts`):** All `fetch()` calls. DOM rendering. Receive messages via `window.onmessage`. Send results back via `parent.postMessage({...}, '*')`.

For this project: the flow is Main → gets file key → postMessages to UI → UI fetches Figma comments → UI fetches creates Trello cards → UI postMessages success back → Main calls `figma.closePlugin()`.

**Warning signs:**
- `fetch is not defined` error in the main thread
- `figma is not defined` error in the UI
- `figma.clientStorage` being called from a UI script

**Phase to address:**
Phase 1 architecture and setup. Establish the message-passing pattern in a minimal skeleton before any features are built.

---

### Pitfall 5: Not Calling `figma.closePlugin()` After Completion

**What goes wrong:**
The plugin executes its task but never explicitly calls `figma.closePlugin()`. Figma shows a persistent "Running [plugin name]" toast notification. The plugin occupies the event loop indefinitely. Users must manually close the tab or restart Figma to clear it.

**Why it happens:**
Developers focus on the happy-path flow and forget cleanup. Especially common when the plugin opens a UI — developers assume that closing the UI window ends the plugin, but it does not.

**How to avoid:**
- Always call `figma.closePlugin()` at the natural end of the plugin flow
- Handle the UI close event: `figma.on('close', () => { figma.closePlugin(); })`
- Call `figma.closePlugin('Success message')` with a status message so users see confirmation
- In error paths, call `figma.closePlugin('Error: ...')` to ensure cleanup

**Warning signs:**
- "Running [plugin name]" persists after expected completion
- No `figma.closePlugin()` visible in the main thread's code
- No handler for `figma.on('close', ...)`

**Phase to address:**
Phase 1. Add cleanup handlers in the initial scaffold; they're easy to add early and painful to debug-hunt later.

---

### Pitfall 6: Trello Authentication Confusion — API Key vs Token vs OAuth

**What goes wrong:**
Developers conflate Trello's API key (an app identifier) with the user token (an authorization grant). They either:
- Use only the API key (returns 401 — insufficient permissions)
- Use a hardcoded "test" token for their own account (works in dev but fails for any other user)
- Implement full OAuth 1.0a when it isn't needed for personal use cases

**Why it happens:**
Trello's authentication model has two layers that are easy to conflate. Additionally, Trello uses OAuth 1.0a (not the more common OAuth 2.0), which has different signature requirements and surprises developers used to Bearer tokens.

**How to avoid:**
For this project's use case (individual designer authorizing their own Trello), the simplest and most appropriate path is:
1. User provides their own Trello API key (from https://trello.com/app-key)
2. User generates a user token via the Trello authorization URL: `https://trello.com/1/authorize?key={apiKey}&scope=read,write&expiration=never&name={appName}&response_type=token`
3. Store both in `figma.clientStorage`
4. All API calls use `?key={apiKey}&token={userToken}` query parameters

Do NOT build a full OAuth 1.0a server-side flow for an MVP. Use the simple token grant flow above.

**Warning signs:**
- 401 errors when API key alone is sent
- Token that only works for the developer's own Trello account
- Documentation references to "OAuth 1.0a" signature generation (over-engineering for this use case)

**Phase to address:**
Phase 1 before any Trello API call is written. Establish the auth model first, test it with a direct `curl` or browser request before integrating into the plugin.

---

### Pitfall 7: Figma REST API Rate Limits Misunderstood (Comment Fetching)

**What goes wrong:**
The plugin makes repeated calls to fetch Figma comments — either polling on an interval or calling on every user interaction. Tier 2 endpoints (which include `GET comments`) have strict rate limits. View/Collab seats are limited to 5 requests per minute. Exceeding limits returns a `429` response, which, if unhandled, surfaces as a confusing error to the user.

**Why it happens:**
Developers focus on the happy path (first successful fetch) and don't test repeated usage. Rate limit headers in responses are ignored. The distinction between seat types (View vs Dev) affecting limits is not well-known.

**How to avoid:**
- Fetch comments once on plugin load, cache the result in the UI state for the session
- Do not poll or re-fetch unless the user explicitly triggers a refresh
- Handle `429` responses gracefully: surface a user-facing message ("Rate limited — please wait a moment and try again")
- Read and respect the `Retry-After` header in `429` responses

**Warning signs:**
- Comment fetch called inside event listeners that fire frequently
- No `429` error handling in the fetch wrapper
- No caching layer between the UI and the API call

**Phase to address:**
Phase 1 (fetch architecture) and Phase 2 (error handling pass).

---

### Pitfall 8: Trello List ID Discovery Not Handled in UX

**What goes wrong:**
Creating a Trello card requires a `idList` parameter (the ID of the specific list within a board, e.g., "To Do"). Developers hardcode a test list ID during development and ship without a mechanism for users to select their board and list. The plugin fails for all users who don't happen to have the same list ID.

**Why it happens:**
During development, the developer uses their own Trello account and copy-pastes a list ID from the URL or JSON. It works perfectly. The user-facing configuration step is never built.

**How to avoid:**
Build a board/list selection step into the plugin's setup flow:
1. On first run (or when no list is configured), fetch the user's boards: `GET /1/members/me/boards`
2. Let the user select a board from a dropdown
3. Fetch lists for that board: `GET /1/boards/{boardId}/lists`
4. Let the user select a list
5. Store the selected `idList` in `figma.clientStorage`

This is a required UX flow, not an optional enhancement.

**Warning signs:**
- Any hardcoded list or board ID in the plugin code
- No board/list selection UI in the mockup or spec
- Comments like `// TODO: make this configurable`

**Phase to address:**
Phase 1 (design), Phase 2 (implementation). The Trello setup/configuration flow is a core feature, not an afterthought.

---

### Pitfall 9: `figma.clientStorage` Data Loss on Plugin ID Change

**What goes wrong:**
During development, the plugin's ID changes (e.g., when creating a new plugin entry in Figma, or after a manifest change). All data stored in `figma.clientStorage` becomes inaccessible because storage is keyed by plugin ID. Users lose their saved Trello tokens and board selections.

**Why it happens:**
Plugin IDs are assigned by Figma and tied to storage keys. Developers aren't aware this coupling exists. Common in early development when the plugin hasn't been formally registered yet and the developer is using a local/temp plugin ID.

**How to avoid:**
- Register the plugin in Figma early (during Phase 1) and commit the assigned plugin ID to the manifest — do not regenerate it
- Document the plugin ID as a critical configuration value
- Build a graceful "re-authenticate" flow: if `clientStorage` returns `null` for expected keys, re-prompt for credentials rather than crashing

**Warning signs:**
- The plugin's manifest.json has a generated or placeholder `id` field that changes between sessions
- No fallback handling when `clientStorage.getAsync()` returns `undefined`

**Phase to address:**
Phase 1 setup. Register the plugin ID immediately and lock it down.

---

### Pitfall 10: Scope Creep Before MVP Validation

**What goes wrong:**
Before any user has validated the core workflow (comment → Trello card), the plugin accumulates features: multi-file support, AI comment summarization, real-time sync, comment threading, bulk operations. The MVP is never shipped because "it's not ready yet." By the time something ships, the original use case has been obscured by complexity.

**Why it happens:**
The core value proposition is simple, so it feels incomplete. Developers add features to make it feel more substantial. The out-of-scope items in PROJECT.md represent exactly these temptations.

**How to avoid:**
The PROJECT.md explicitly lists out-of-scope items. Treat this list as a firewall, not a roadmap. The MVP ships when the six active requirements in PROJECT.md are met — nothing more. Validate with real users before adding any v2 features.

Enforce a rule: no new feature work until the current milestone is tested by at least one actual user.

**Warning signs:**
- PRs or branches for multi-platform support before v1 ships
- Time spent on real-time sync architecture before the basic one-way push works
- UI designs for AI-enhanced features appearing in the planning stage

**Phase to address:**
All phases. Build the scope firewall into the Phase 1 definition of done.

---

## Technical Debt Patterns

Shortcuts that seem reasonable but create long-term problems.

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Hardcode Trello list ID for testing | Faster initial development | Plugin unusable by any other user; requires code change to reconfigure | Never — always build the selection UI even if basic |
| Skip error handling on fetch calls | Faster to write | Silent failures; users see blank screens or stuck spinners with no explanation | Never in the fetch layer — always handle `4xx`/`5xx` |
| Use `*` for `networkAccess.allowedDomains` | No manifest maintenance | Security risk; Figma may reject plugin or flag it in review | Never — always enumerate specific domains |
| Store credentials in plugin source code | Skip the clientStorage setup | Credentials exposed to all plugin users; cannot rotate without code deploy | Never |
| Skip `figma.closePlugin()` call | One less line to write | Persistent "Running" toast; plugin runs forever | Never — always add close handlers in initial scaffold |
| Poll Figma comments API instead of fetching once | Appears more "live" | Rate limit exhaustion (5 req/min on Collab seats); poor UX under limits | Never for MVP — fetch once on load |
| Skip board/list selector and document instructions instead | Faster to ship | Confusing setup; users don't know how to find list IDs; high support burden | Only acceptable for a single-user internal tool, not for distribution |

---

## Integration Gotchas

Common mistakes when connecting to external services.

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| Figma REST API (comments) | Attempting to read comments via Plugin API — no such method exists | Use `GET /v1/files/{file_key}/comments` via REST API from the UI iframe |
| Figma REST API (auth) | Embedding a personal access token in source code | Prompt user for their PAT at setup, store in `figma.clientStorage` |
| Figma REST API (file key) | Not knowing how to get the current file's key | Retrieve via `figma.fileKey` in the main thread, then postMessage to UI |
| Trello REST API (card creation) | Using board ID instead of list ID as `idList` param | `idList` must be the ID of the list (column), not the board — fetch lists from `GET /1/boards/{boardId}/lists` |
| Trello REST API (auth) | Building OAuth 1.0a server-side flow when not needed | For personal tools, use the simple token grant URL; store key+token in `figma.clientStorage` |
| Trello REST API (rate limits) | No `429` handling | Check response status, surface user-friendly message, implement `Retry-After` delay |
| Both APIs (CORS) | Expecting CORS to work the same as in a browser | Plugin UI has `null` origin — declare all target domains in `manifest.json` `networkAccess.allowedDomains` |
| Both APIs (network) | Missing `networkAccess` in manifest | CSP blocks all requests silently; declare domains during initial manifest setup |

---

## Performance Traps

Patterns that work at small scale but fail as usage grows.

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|----------------|
| Synchronous main-thread work blocking Figma UI | Entire Figma app freezes, not just plugin | Keep main thread work minimal; use async patterns; add CSS-only spinner for feedback | Any synchronous loop over document nodes > ~100 items |
| Fetching all file comments without filtering | Slow load on files with 100s of comments; all comments visible, not just current-page ones | Filter by `node_id.node_id` matching nodes on `figma.currentPage` | Files with > 50 comments start to feel sluggish |
| Re-fetching comments on every user action | Rate limit hit (5 req/min on Collab seats) | Fetch once on load, cache in UI state; add explicit "Refresh" button | 5+ interactions in 60 seconds on a Collab seat |
| Creating Trello cards sequentially (one at a time) | Slow when user selects 10+ comments | This is acceptable for MVP given the small batch size typical of a design review | Not a real concern until >20 simultaneous card creations |

---

## Security Mistakes

Domain-specific security issues beyond general web security.

| Mistake | Risk | Prevention |
|---------|------|------------|
| Hardcoding any credential in plugin source | Any user who installs the plugin can extract the credential and use it as the developer's identity | All credentials must be runtime-entered by the user and stored in `figma.clientStorage` only |
| Using `*` in `postMessage` target origin | Malicious sites can intercept the message containing the auth token | When posting auth tokens from UI to main thread, use `parent.postMessage({...}, 'https://www.figma.com')` |
| Not validating `figma.currentUser` | Plugin could be triggered in unexpected contexts | Check `figma.currentUser` is not null before proceeding |
| Sending Trello tokens through an untrusted proxy | Man-in-the-middle captures credentials | Call Trello API directly from plugin UI (CORS works); never route credentials through a third-party proxy |
| Storing token in `localStorage` within the plugin iframe | `localStorage` is not accessible in sandboxed iframes with `null` origin; even if it were, it is not scoped to the plugin | Use `figma.clientStorage` in the main thread exclusively |

---

## UX Pitfalls

Common user experience mistakes in this domain.

| Pitfall | User Impact | Better Approach |
|---------|-------------|-----------------|
| No loading state while fetching comments | User thinks plugin is broken; clicks multiple times triggering duplicate fetches | Show a spinner immediately on plugin open; disable interactive elements until data loads |
| No empty state when no comments exist on current page | Blank panel with no explanation — user assumes something is wrong | Show a clear message: "No comments found on this page. Add comments in Figma during your review." |
| Plugin window too small for content | List truncated; controls inaccessible; user frustrated | Set a minimum window size in `figma.showUI()` that accommodates the comments list; allow vertical resize |
| No confirmation after Trello cards are created | User doesn't know if the action succeeded; may press "Create" again | Show a success state with the number of cards created; provide links to the Trello cards created |
| No way to re-authenticate without restarting | User's Trello token expires or they want to switch accounts; no path forward | Build a visible "Disconnect / Re-authenticate" option in plugin settings or a footer action |
| Interrupting the designer with auth setup on every session | Designers lose flow state; abandon the plugin | One-time setup flow with `figma.clientStorage` persistence; subsequent runs skip straight to the comment list |
| No error differentiation — all errors look the same | User cannot take any recovery action | Show error type (auth failed vs rate limited vs network error) with specific recovery instructions per error type |

---

## "Looks Done But Isn't" Checklist

Things that appear complete but are missing critical pieces.

- [ ] **Comment fetching:** Often shows all file comments — verify that results are filtered to the current page only (`figma.currentPage` node IDs)
- [ ] **Trello card creation:** Often works for the developer's account only — verify that any new user can enter their own credentials and successfully create cards
- [ ] **Authentication setup:** Often appears to work but silently falls back to hardcoded values — verify that `figma.clientStorage` is actually used by removing keys and confirming the setup prompt appears
- [ ] **Error states:** Often "tested" only on the happy path — verify by intentionally using an invalid Trello token and confirming a user-readable error is shown (not a raw JSON dump)
- [ ] **Plugin close behavior:** Often forgotten entirely — verify that closing the plugin window stops the plugin (no persistent "Running" toast)
- [ ] **Page navigation:** The PROJECT.md requirement says "navigate to next page and repeat" — verify that switching Figma pages and re-running the plugin loads comments for the new page, not the cached previous page
- [ ] **Trello board/list selection:** Often hardcoded for development — verify with a fresh `figma.clientStorage` (simulating a new user) that the board/list picker appears and saves correctly
- [ ] **networkAccess in manifest:** Often added for dev domains but missing Trello's domain — verify the published manifest includes `api.trello.com` and `api.figma.com`

---

## Recovery Strategies

When pitfalls occur despite prevention, how to recover.

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| Discovered that Plugin API cannot read comments mid-build | HIGH | Refactor comment-reading from Plugin API calls to REST API calls from the UI iframe; add `networkAccess` to manifest; add PAT setup flow |
| CORS errors blocking API calls | MEDIUM | Add target domains to manifest `networkAccess.allowedDomains`; if API doesn't support `null` origin, deploy a lightweight proxy (Cloudflare Worker or similar) |
| Credentials hardcoded and code is in version control | HIGH | Rotate all exposed credentials immediately; implement `figma.clientStorage` pattern; git-rewrite history or treat the credential as permanently compromised |
| Plugin ID changed, all user storage lost | MEDIUM | Lock down plugin ID in manifest immediately; implement graceful re-auth flow that prompts users to reconnect rather than crashing |
| Rate limited by Figma REST API | LOW | Add `429` handler with `Retry-After` support; cache comments in session state to avoid repeated fetches |
| Trello API returning 401 for all users except developer | MEDIUM | Remove hardcoded credentials; implement user-facing API key + token entry with clear instructions linking to Trello's app-key page |
| Plugin shipped without `figma.closePlugin()` | LOW | Add `figma.on('close', () => figma.closePlugin())` and release a patch; users must update |

---

## Pitfall-to-Phase Mapping

How roadmap phases should address these pitfalls.

| Pitfall | Prevention Phase | Verification |
|---------|------------------|--------------|
| Comments only available via REST API (not Plugin API) | Phase 1: Architecture spike | Prototype successfully fetches comments from REST API inside the plugin UI iframe |
| CORS failures from null-origin plugin iframe | Phase 1: Prototype/spike | Test fetch to `api.figma.com` and `api.trello.com` from within plugin UI; confirm no CORS errors |
| Credentials hardcoded or insecure | Phase 1: Auth design | Code review confirms zero hardcoded credentials; `figma.clientStorage` used exclusively |
| Main thread vs UI thread confusion | Phase 1: Architecture scaffold | Documented message-passing contract exists; no `fetch` in main thread, no `figma.*` in UI |
| Missing `figma.closePlugin()` | Phase 1: Initial scaffold | All exit paths (success, error, UI close) call `figma.closePlugin()` |
| Trello auth model confusion | Phase 1: Auth design | Manual test with a second Trello account confirms credentials are user-provided, not developer's |
| Figma REST API rate limits | Phase 2: Error handling pass | Forced `429` test (mock or real) shows user-readable message and no crash |
| Trello list ID not user-configurable | Phase 2: Board/list selection UI | New user flow test: fresh storage → setup prompt appears → board/list selected → ID persisted |
| `figma.clientStorage` data loss on ID change | Phase 1: Plugin registration | Plugin ID committed to manifest and version-controlled; graceful re-auth flow exists |
| Scope creep | All phases | Each phase's definition of done maps exactly to PROJECT.md active requirements; no unlisted features in PRs |

---

## Sources

- [Figma Developer Docs: How Plugins Run](https://developers.figma.com/docs/plugins/how-plugins-run/) — main thread vs UI thread architecture
- [Figma Developer Docs: Making Network Requests](https://developers.figma.com/docs/plugins/making-network-requests/) — `networkAccess`, CORS, `allowedDomains`
- [Figma Developer Docs: OAuth with Plugins](https://developers.figma.com/docs/plugins/oauth-with-plugins/) — token security, PKCE, state parameter
- [Figma Developer Docs: REST API Comments Endpoints](https://developers.figma.com/docs/rest-api/comments-endpoints/) — comments only available via REST, not Plugin API
- [Figma Developer Docs: REST API Rate Limits](https://developers.figma.com/docs/rest-api/rate-limits/) — tier system, leaky bucket, 429 behavior
- [Figma Forum: Figma API Comments (Plugin API limitation)](https://forum.figma.com/t/figma-api-comments/65751) — community confirmation that comments require REST API
- [Figma Forum: CORS issue calling API through Figma Plugin](https://forum.figma.com/report-a-problem-6/cors-issue-while-calling-api-through-figma-plugin-42209) — null origin CORS failures documented by community
- [Figma clientStorage quota exceeded (Figma Forum)](https://forum.figma.com/t/figma-clientstorage-quota-exceeded/42056) — storage limits and data loss patterns
- [Evil Martians: How to make next-level Figma plugins](https://evilmartians.com/chronicles/how-to-make-next-level-figma-plugins-auth-routing-storage-and-more) — auth, routing, storage patterns
- [DEV Community: Every Wall I Hit Building a Figma Plugin](https://dev.to/aryansaxenaa/i-built-a-figma-plugin-to-kill-translation-bugs-before-they-reach-developers-heres-every-wall-i-2o1m) — practical CORS, font, async pitfalls from a real build
- [Figma Blog: How We Built the Figma Plugin System](https://www.figma.com/blog/how-we-built-the-figma-plugin-system/) — foundational architecture rationale
- [Trello Developer Docs: Rate Limits](https://developer.atlassian.com/cloud/trello/guides/rest-api/rate-limits/) — 300 req/10s per key, 100 req/10s per token
- [Trello Developer Docs: Authorization](https://developer.atlassian.com/cloud/trello/guides/rest-api/authorization/) — API key + token model, OAuth 1.0a
- [Atlassian Community: Create card inside specific board from REST API](https://community.atlassian.com/forums/Trello-questions/How-to-create-a-card-inside-a-specific-board-from-REST-Api/qaq-p/1363152) — idList vs board ID confusion
- [Figma Plugin Review Guidelines](https://help.figma.com/hc/en-us/articles/360039958914-Plugin-and-widget-review-guidelines) — submission rejection criteria
- [Figma Developer Docs: Frozen Plugins](https://developers.figma.com/docs/plugins/frozen-plugins/) — blocking the main thread
- [Figma Plugin API: Async Tasks](https://www.figma.com/plugin-docs/async-tasks/) — async patterns, chunking, setTimeout

---
*Pitfalls research for: Figma plugin with external API integration (Trello)*
*Researched: 2026-02-25*
