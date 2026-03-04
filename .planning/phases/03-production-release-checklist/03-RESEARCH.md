# Phase 3: Production Release Checklist — Research

**Researched:** 2026-03-04
**Domain:** Figma plugin distribution, manual E2E testing, documentation, release preparation
**Confidence:** HIGH

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

- **Release scope:** Ship as private plugin initially (using existing `enablePrivatePluginApi: true` approach)
- **Multi-platform:** Defer multi-platform support to v1.1
- **Validation scope:** Validate core workflow: auth → board selection → comment filtering → card creation
- **Gate:** All Phase 1 and Phase 2 requirements must pass before release
- **Testing approach:** Manual end-to-end testing in Figma Desktop with real Figma files and Trello accounts
- **Error paths to test:** Invalid credentials, network failures, API rate limits
- **Persistence testing:** Verify token storage and board selection survive plugin restarts
- **Edge cases:** Empty pages, deleted comments, Trello list with many items
- **Documentation:** README with quick-start (installation, credential setup, basic workflow)
- **Troubleshooting guide:** Common credential errors (PAT expired, Trello token invalid)
- **Setup instructions:** How to get Figma PAT and Trello API key/token (links already in plugin)
- **Version:** 1.0.0 (initial release)
- **Release notes:** What is included, known limitations (from PROJECT.md Out of Scope)
- **Distribution:** Direct link sharing for beta testers, private plugin

### Claude's Discretion

- Exact test matrix and coverage
- Documentation tone and depth
- Beta feedback process
- Monitoring/analytics (if any)

### Deferred Ideas (OUT OF SCOPE)

- Multi-platform support (Asana, Monday, MeisterTask)
- Real-time sync between Figma and Trello
- AI-enhanced comment completion
- Community plugin publication
</user_constraints>

---

## Summary

Phase 3 is a verification and documentation phase, not an implementation phase. The codebase is feature-complete after Phase 1 and Phase 2. This phase's job is to exercise every user-visible behavior in Figma Desktop with real credentials, confirm all 17 v1 requirements pass, document how to install and use the plugin, and prepare a v1.0.0 release package ready for beta testers.

The distribution mechanism for a private plugin without an Enterprise org plan is to share the built files directly — beta testers import the plugin using the `manifest.json` pointing at pre-built `build/` artifacts. There is no app-store-style review process for this distribution method. The release is a git-tagged package plus instructions, not a published Community listing.

The largest risk in Phase 3 is discovering bugs in error paths that were never exercised in development. The Phase 2 IMPROVEMENTS.md already identified three known gaps: comments not refreshing on page switch, a too-generic card creation error message, and a missing credential-specific error when Figma PAT fails during comment fetch. These must be resolved before v1.0.0 ships.

**Primary recommendation:** Phase 3 has three sequential parts: (1) fix the known gaps from IMPROVEMENTS.md, (2) run the full manual E2E test matrix on fixed code, (3) write documentation and tag v1.0.0. The planner should structure tasks in that order.

---

## What Is Already Built (Phase 3 Inherits)

This is critical context. Phase 3 starts from a complete codebase, not a blank repo.

| Component | Status | File |
|-----------|--------|------|
| Plugin registration | Complete | `manifest.json`, `package.json` |
| Two-thread architecture | Complete | `src/code.ts`, `src/ui.tsx` |
| Figma PAT validation | Complete | `src/services/figmaApi.ts` |
| Trello credentials validation | Complete | `src/services/trelloApi.ts` |
| Auth state machine | Complete | `src/ui.tsx` |
| Persistent status header with badges | Complete | `src/components/Header.tsx` |
| Logout with confirmation dialog | Complete | `src/ui.tsx` |
| Credential persistence (clientStorage) | Complete | `src/code.ts` |
| Page-scoped comment fetching | Complete | `src/services/figmaApi.ts`, `src/code.ts` |
| Comment list with multi-select | Complete | `src/components/CommentList.tsx`, `CommentItem.tsx` |
| Board/list selector (cascading) | Complete | `src/components/BoardSelector.tsx` |
| Board/list persistence | Complete | `src/code.ts`, `src/ui.tsx` |
| Card creation (sequential, with progress) | Complete | `src/services/trelloApi.ts`, `src/ui.tsx` |
| Success screen (full/partial/all-failed) | Complete | `src/components/SuccessScreen.tsx` |
| Error screen with retry/back | Complete | `src/components/ErrorScreen.tsx` |
| Page-change event handling | Complete | `src/code.ts` (event fired), `src/ui.tsx` (handler pending) |

**Known gaps to fix before v1.0.0 (from IMPROVEMENTS.md):**

| Gap | File | Severity | Notes |
|-----|------|----------|-------|
| Comments do not refresh when page changes | `src/ui.tsx` | High — core feature | `PAGE_CHANGED` message is sent from sandbox but UI handler needs to re-fetch comments |
| Card creation error message too generic | `src/ui.tsx` or `ErrorScreen` | Medium — polish | "Check your Trello connection" → "Check your Trello API Key and Token" |
| Comment fetch error does not mention Figma PAT | `src/ui.tsx` | High — error recovery | 401/403 on `getComments()` should guide user to re-check Figma credentials |

These three gaps are pre-identified. The planner should create tasks to fix them before the test matrix runs.

---

## Requirements Status — What Phase 3 Must Verify

All v1 requirements must be verified before release. Phase 1 verified AUTH/UX requirements manually. Phase 2 verified COMMENT/TASK requirements manually. Phase 3 re-verifies the complete set end-to-end as an integrated workflow.

| Req ID | Description | Source Phase | Status |
|--------|-------------|-------------|--------|
| AUTH-01 | User can enter and validate Figma PAT in plugin UI | Phase 1 | Code-complete, requires E2E re-verification |
| AUTH-02 | User can enter and validate Trello API key and user token | Phase 1 | Code-complete, requires E2E re-verification |
| AUTH-03 | User can view current auth status (connected / disconnected) | Phase 1 | Code-complete, requires E2E re-verification |
| AUTH-04 | User can log out and securely clear stored credentials | Phase 1 | Code-complete, requires E2E re-verification |
| COMMENT-01 | User can fetch and view comments from current Figma page only | Phase 2 | Code-complete, requires E2E re-verification |
| COMMENT-02 | User can view comment context (component name, author, timestamp) | Phase 2 | Code-complete, requires E2E re-verification |
| COMMENT-03 | User can multi-select comments | Phase 2 | Code-complete, requires E2E re-verification |
| COMMENT-04 | User can add optional notes before export | Phase 2 | Code-complete, requires E2E re-verification |
| COMMENT-05 | Plugin shows loading and error states during comment fetch | Phase 2 | Code-complete, requires E2E re-verification |
| TASK-01 | User can select destination Trello board dynamically | Phase 2 | Code-complete, requires E2E re-verification |
| TASK-02 | User can select destination Trello list dynamically | Phase 2 | Code-complete, requires E2E re-verification |
| TASK-03 | User can create Trello card with comment text + notes + Figma link + date + page name | Phase 2 | Code-complete, requires E2E re-verification |
| TASK-04 | User receives success confirmation with link to Trello card | Phase 2 | Code-complete, requires E2E re-verification |
| TASK-05 | User receives clear error messages if task creation fails | Phase 2 | Code-complete, requires E2E re-verification |
| UX-01 | Plugin displays guidance for obtaining Figma PAT | Phase 1 | Code-complete — link present at `https://www.figma.com/settings` |
| UX-02 | Plugin displays guidance for obtaining Trello token | Phase 1 | Code-complete — dynamic Trello auth URL in auth form |
| UX-03 | Page navigation does not show all-file comments | Phase 2 | Code-complete, requires E2E re-verification |

---

## Distribution Model: How Private Plugins Work

**Confidence: HIGH** — verified against official Figma docs and forum confirmations.

### Distribution Options for a Plugin Without Enterprise Org

The plugin uses `enablePrivatePluginApi: true`, which means it cannot be published to Figma Community (Community plugins cannot use private APIs). There are two practical distribution paths for beta testers:

**Option A: Development plugin import (chosen for this release)**
- Distribute the `build/` directory plus `manifest.json` as a zip file or git clone
- Testers open Figma Desktop → Plugins → Development → Import plugin from manifest
- They point Figma at the local `manifest.json` and Figma loads the pre-built `build/main.js` and `build/ui.html`
- No review process, no approval, no organization plan required
- Works on any Figma plan (Free, Professional, Organization, Enterprise)
- Limitation: tester must have Figma Desktop (not Figma web); they must keep the files on their machine

**Option B: Organization private plugin (NOT applicable)**
- Requires Figma Organization or Enterprise plan
- The current project is personal-use; this option is not available

**Implication for release documentation:** The README must include clear instructions for importing a development plugin. This is non-obvious to non-developer designers.

### What Files to Distribute

```
figma-to-trello-v1.0.0/
├── manifest.json          # Plugin config pointing to build/main.js and build/ui.html
├── build/
│   ├── main.js            # Compiled sandbox thread (3.5KB)
│   ├── ui.html            # Compiled UI with all scripts inlined (57KB)
│   └── ui.js              # Supporting build artifact
└── README.md              # Quick-start and troubleshooting guide
```

Source code (`.ts` files, `src/`, `node_modules/`) does not need to be distributed. Only the compiled `build/` output and `manifest.json` are required to run the plugin.

### Build Command

```bash
npm run build
```

This runs `build-figma-plugin --minify && node scripts/fix-manifest.js`, producing the `build/` directory. The build must be run before creating the release package.

---

## Manual E2E Test Matrix

**Confidence: HIGH** — derived from the requirements, code, and known gaps.

There is no automated test framework for Figma plugin UI behavior (the plugin runs inside Figma Desktop, not in a browser test harness). Vitest is in the devDependencies but only covers unit-testable utility functions. All user-visible behavior requires manual verification in Figma Desktop with real credentials.

### Test Environment Setup

Before testing, the tester needs:
- Figma Desktop app (not Figma in browser)
- A real Figma file with at least 5 comments spread across 2+ pages
- A Figma PAT with `file_comments:read` scope
- A valid Trello API key and user token
- A Trello board with at least 2 lists
- A second set of intentionally invalid credentials (for error path testing)

### Test Suite 1: First-Run Authentication

| # | Test | Expected Behavior | Pass Criteria |
|---|------|------------------|---------------|
| T1-01 | Open plugin with no stored credentials | Auth form shown; Figma PAT section and Trello section both visible | Form visible, no crash |
| T1-02 | Click "Get your Figma PAT →" link | Opens Figma settings page in browser | Browser tab opens to `https://www.figma.com/settings` |
| T1-03 | Click "Get your Trello token →" link | Opens Trello auth URL in browser | Browser tab opens Trello authorization page |
| T1-04 | Enter valid Figma PAT, tab out | Green checkmark appears; no error | Validation spinner → green check |
| T1-05 | Enter invalid Figma PAT, tab out | Red X with error message | Validation spinner → red X with "Invalid token" or similar |
| T1-06 | Enter valid Trello API key + token, tab out | Green checkmark on both Trello fields | Both Trello fields show green |
| T1-07 | Enter valid Trello key but invalid token, tab out | Red X on Trello fields with error message | Error shown on Trello section |
| T1-08 | Save valid credentials | Plugin transitions to board-select workflow | Board selector appears, boards loaded |
| T1-09 | Close plugin, reopen | Plugin loads directly to board-select (no re-auth) | Stored credentials applied, boards load |
| T1-10 | Header shows "Connected" badges | Both Figma and Trello badges show connected state | Green badges in header |

### Test Suite 2: Board and List Selection

| # | Test | Expected Behavior | Pass Criteria |
|---|------|------------------|---------------|
| T2-01 | Open board selector | List of user's Trello boards appears in dropdown | Real board names shown |
| T2-02 | Select a board | List dropdown populated with that board's lists | Real list names shown |
| T2-03 | Select a list and continue | Plugin proceeds to comment-select | Comments load for current page |
| T2-04 | Close plugin, reopen | Previously selected board and list pre-populated | Dropdowns pre-filled |
| T2-05 | Switch to a different board | List dropdown resets and re-populates | New board's lists shown |

### Test Suite 3: Comment Fetching and Display

| # | Test | Expected Behavior | Pass Criteria |
|---|------|------------------|---------------|
| T3-01 | Open plugin on a page with comments | Comments visible with text, component name, author, timestamp | All comment metadata shown |
| T3-02 | Open plugin on a page with no comments | Empty state message shown | No crash, clear empty state |
| T3-03 | Page has resolved comments | Resolved comments not shown | Only unresolved comments appear |
| T3-04 | Page has file-level comments (no node anchor) | File-level comments not shown | Only anchored page comments appear |
| T3-05 | Page has reply comments | Reply comments not shown | Only top-level comments appear |
| T3-06 | Switch to a different page in Figma while plugin is open | Comments update to the new page | **CRITICAL: Tests the page-change refresh fix from IMPROVEMENTS.md** |
| T3-07 | Switch to a page with no comments after switching from a page with comments | Empty state shown for new page | No stale comments visible |
| T3-08 | Filter comments by author using the author filter | Only matching comments shown | Filter works correctly |
| T3-09 | Loading state during comment fetch | Skeleton loader (4 rows) shown during fetch | Loader appears, then disappears |

### Test Suite 4: Comment Selection and Card Creation

| # | Test | Expected Behavior | Pass Criteria |
|---|------|------------------|---------------|
| T4-01 | Select one comment via checkbox | Checkbox checked; "Create cards" button activatable | Selection tracked |
| T4-02 | Select all comments | All checkboxes checked | Select All works |
| T4-03 | Add notes to a selected comment | Notes textarea visible, text entered | Notes accepted |
| T4-04 | Create cards for 1 selected comment | Progress screen → success screen with card link | Card appears in Trello board |
| T4-05 | Create cards for 3+ selected comments | Progress shows N/total; all succeed | All cards in Trello, all links work |
| T4-06 | Verify created Trello card content | Card contains: comment text, notes, Figma deeplink, page name, date | All fields present in Trello |
| T4-07 | Click card link in success screen | Opens Trello card in browser | Correct Trello card opens |
| T4-08 | Click "View board in Trello" | Opens Trello board in browser | Correct board opens |
| T4-09 | Click "Create more cards" | Returns to comment list with previous page's comments loaded | No re-auth needed |
| T4-10 | Clear selection, pick different comments, create | New cards created | Selection state resets properly |

### Test Suite 5: Error Paths and Edge Cases

| # | Test | Expected Behavior | Pass Criteria |
|---|------|------------------|---------------|
| T5-01 | Revoke Figma PAT, reopen plugin | TOKEN_INVALID state shown; error banner says credentials invalid | No crash, user guided to re-auth |
| T5-02 | Revoke Figma PAT after board-select, try to fetch comments | Error message mentions Figma PAT specifically | **CRITICAL: Tests IMPROVEMENTS.md gap #3** |
| T5-03 | Revoke Trello token, try to create cards | Error screen shown with "Check your Trello API Key and Token" | **CRITICAL: Tests IMPROVEMENTS.md gap #2** |
| T5-04 | Disconnect from internet, try to fetch comments | Network error message shown; retry button available | Clear error, not a crash |
| T5-05 | Disconnect from internet, try to create cards | Error screen shown with retry option | Error screen appears |
| T5-06 | Reconnect internet, click retry | Cards created successfully | Retry works |
| T5-07 | Open plugin on page with 20+ comments | All comments shown; no performance issue | Plugin remains responsive |
| T5-08 | Click badge in header to disconnect | Confirmation dialog shown | Dialog appears, not instant logout |
| T5-09 | Confirm logout | Plugin returns to auth form, credentials cleared | Auth form shown, no stored data |
| T5-10 | Cancel logout | Plugin remains authenticated | No state change |
| T5-11 | Select some comments, go back to board select, come back | Selection preserved (or reset — verify expected behavior) | No crash, consistent state |

### Test Suite 6: Persistence Across Restarts

| # | Test | Expected Behavior | Pass Criteria |
|---|------|------------------|---------------|
| T6-01 | Set credentials, close plugin, reopen | No re-auth required | Auth state restored |
| T6-02 | Select board and list, close plugin, reopen | Board and list pre-populated | Selection restored |
| T6-03 | Close Figma Desktop entirely, reopen | Credentials and board selection still present | clientStorage persists across Figma restarts |
| T6-04 | Use plugin from a different Figma file | Credentials and board selection carry over | clientStorage is user-scoped, not file-scoped |

### Pass Criteria for v1.0.0 Gate

All of the following must be true before tagging v1.0.0:
- All Test Suite 1–6 scenarios pass
- All three IMPROVEMENTS.md gaps are fixed
- All 17 v1 requirements verified as working
- No crash or unhandled error in any test scenario
- Build runs cleanly with `npm run build`

---

## Documentation Architecture

**Confidence: HIGH** — based on the actual plugin mechanics and user workflow.

### README Structure (required)

The README serves two audiences: first-time installers and users who hit problems. Structure accordingly.

```
README.md
├── What this plugin does (1 paragraph, core value)
├── Prerequisites (Figma Desktop, Figma PAT, Trello account)
├── Installation (how to import a development plugin — non-obvious)
├── Getting your credentials
│   ├── Figma PAT (step by step with screenshots if possible)
│   └── Trello API key and token (step by step)
├── Basic workflow (numbered steps: open → select board → pick comments → create)
├── Troubleshooting
│   ├── "Invalid token" error on Figma PAT
│   ├── Trello token invalid / expired
│   ├── Comments not showing (PAT scope issue)
│   ├── Plugin won't open / crashes
│   └── Cards created but content looks wrong
└── Known limitations (v1.0.0)
```

### Installation Instructions (critical — non-obvious for non-developers)

```
Installing a development plugin:
1. Download or clone the repository
2. Open Figma Desktop (not Figma in browser)
3. Open any Figma file
4. Go to: Main Menu → Plugins → Development → Import plugin from manifest...
5. Navigate to and select the manifest.json file
6. The plugin now appears under: Main Menu → Plugins → Development → Figma to Trello
```

This is the most critical documentation gap. Designers do not know what a "manifest file" is or where Development plugins live. The instructions must assume zero prior Figma plugin experience.

### Figma PAT Setup Instructions

Source: Official Figma documentation — confirmed accurate.

```
Getting your Figma Personal Access Token:
1. Log into figma.com in a browser
2. Click your profile picture (top-left) → Settings
3. Select the Security tab
4. Click "Generate new token"
5. Name it (e.g., "Figma to Trello Plugin")
6. Set expiration (choose "No expiration" for convenience)
7. Select scope: file_comments:read
8. Click Generate and copy the token immediately
   (You cannot view it again after leaving this page)
```

**Scope required:** `file_comments:read` — without this scope, the plugin will show an auth error when fetching comments even if the token itself is valid.

### Trello API Key + Token Setup Instructions

Source: Official Atlassian Trello documentation — confirmed accurate.

```
Getting your Trello API Key and Token:
1. Log into trello.com
2. Go to: https://trello.com/power-ups/admin
3. Click "New" to create a Power-Up (required to get an API key)
4. After creation, go to the API Key tab
5. Copy your API Key
6. Click the "Token" link next to your API Key
7. On the authorization page, click "Allow"
8. Copy the 64-character token from the result page
```

**Note:** The plugin's auth form auto-generates the Trello authorization URL when an API key is entered, so users can often skip steps 1–4 if they already have an API key.

### Troubleshooting Guide Content

Based on the actual error handling in the codebase:

| Symptom | Likely Cause | Resolution |
|---------|-------------|------------|
| "Invalid token" on Figma PAT field | PAT expired or `file_comments:read` scope not selected | Regenerate PAT with correct scope |
| "Invalid credentials" on Trello field | API key or token is wrong/expired | Regenerate token at Trello auth URL |
| Comments list shows "couldn't fetch" with Figma PAT mention | PAT was revoked or expired since last use | Re-enter credentials (click Figma badge in header) |
| Card creation shows "Check your Trello API Key and Token" | Trello token expired during session | Re-enter Trello credentials |
| Plugin shows comments from previous page | Known v1 behavior — click "Refresh" or re-open plugin | Fixed in v1.0.0 (page-change refresh) |
| "Empty page" — no comments shown | The page has no unresolved, top-level, node-anchored comments | Check you are on the right page; file-level comments are excluded by design |
| Plugin not visible in menu after import | Import used a wrong file or Figma web (not Desktop) | Re-import using Figma Desktop |

### Release Notes (v1.0.0)

Content to include:

```
Figma to Trello — v1.0.0

First release. Converts design review comments into Trello cards.

## What's included
- Figma PAT authentication with validation
- Trello API key/token authentication with validation
- Page-scoped comment viewing (current page only, top-level unresolved)
- Multi-select comments with optional notes per comment
- Dynamic board and list selection from your Trello account
- Sequential card creation with progress feedback
- Each card contains: comment text, your notes, direct Figma link, page name, creation date
- Success confirmation with direct links to each created card
- Persistent credentials and board selection across plugin sessions
- Retry handling for partial failures

## Known limitations
- Comments do not sync in real time (export-on-demand only)
- No export history (you may create duplicate cards if you run the workflow twice)
- Trello only (multi-platform support planned for v1.1)
- Private plugin distribution only (not available in Figma Community)
- File-level comments (not anchored to a component) are excluded by design
```

---

## Architecture Patterns for Phase 3 Tasks

### Pattern: Fix Before Test

Phase 3 tasks should not mix fixes and verification. The correct order is:

1. Fix all known gaps (IMPROVEMENTS.md items 1–3)
2. Build clean: `npm run build`
3. Run the full test matrix
4. Document findings
5. Write README
6. Tag v1.0.0

This ensures the test matrix runs against the final code, not pre-fix code.

### Pattern: One Fix Per Plan

Each IMPROVEMENTS.md fix is a small, isolated change. The planner should put each fix in its own plan with its own verification step. This keeps the change surface small and easy to verify.

### Pattern: Test Matrix as Verification

The full test matrix from this research document IS the Phase 3 verification. The planner should produce a task that runs through all test scenarios and records pass/fail for each. The output artifact is a filled-in test matrix, not just "all passed."

### Pattern: Build Artifacts First

Before any documentation is written, run `npm run build` on the fixed code and verify:
- `build/main.js` exists and is under 10KB
- `build/ui.html` exists and is under 200KB
- `manifest.json` points to `build/main.js` and `build/ui.html` (correct after `scripts/fix-manifest.js`)
- Plugin loads in Figma Desktop without errors

### Pattern: Package for Distribution

The release package is not the entire repo. It is:

```bash
# From project root after npm run build:
mkdir figma-to-trello-v1.0.0
cp manifest.json figma-to-trello-v1.0.0/
cp -r build/ figma-to-trello-v1.0.0/
cp README.md figma-to-trello-v1.0.0/  # after README is written
```

Zip and share. No `node_modules`, no `src/`, no `.planning/`.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead |
|---------|-------------|-------------|
| Automated browser testing of Figma plugin UI | Puppeteer/Playwright test harness targeting Figma | Manual E2E in Figma Desktop — no automation path for plugin iframe |
| Test account provisioning | Custom credential management | Real personal Figma and Trello accounts (this is a personal-use plugin) |
| Changelog generation | Custom git log parser | Write release notes manually from REQUIREMENTS.md completions |
| Plugin marketplace listing | Community publishing workflow | Development plugin import (private distribution) |
| Automated screenshot documentation | Screenshot tools | Manual screenshots from Figma Desktop during testing |

**Key insight:** Figma plugins run inside Figma Desktop's Electron shell. There is no public API for automating plugin UI interactions from outside the process. Manual testing in Figma Desktop is the only reliable verification method. Do not spend time building automation infrastructure.

---

## Common Pitfalls

### Pitfall 1: Testing Against Stale Build

**What goes wrong:** Fixing code in `src/`, running tests, but the `build/` directory has old compiled artifacts. Test results reflect old behavior.

**How to avoid:** Always run `npm run build` after every code change, before any verification step.

**Warning signs:** Fix seems correct in source but behavior unchanged in plugin. Build timestamp on `build/main.js` is older than source file timestamp.

### Pitfall 2: Testing on Figma Web Instead of Figma Desktop

**What goes wrong:** Figma web has limited plugin support. Development plugins (imported from manifest) only work in Figma Desktop. Testing on web gives false "plugin not available" errors.

**How to avoid:** All E2E testing must use Figma Desktop application.

**Warning signs:** Cannot find "Development" submenu in Plugins menu (web does not show it).

### Pitfall 3: Using the Wrong Figma PAT Scope

**What goes wrong:** PAT created without `file_comments:read` scope validates successfully (200 OK on `/v1/me`) but fails when fetching comments (403 on `/v1/files/:key/comments`). This looks like an auth error but the credentials appear valid in the plugin.

**How to avoid:** Explicitly verify the PAT scope when setting up the test environment. Include scope requirements in the README.

**Warning signs:** Figma PAT validates green but comments fetch returns 403 / auth error.

### Pitfall 4: clientStorage Scoped to Plugin ID — Testing With Wrong ID

**What goes wrong:** If the plugin ID changes (e.g., different `manifest.json` copy), `figma.clientStorage` is keyed to a new ID and all stored data appears gone. Persistence tests fail even though the code is correct.

**How to avoid:** Use the same `manifest.json` (with plugin ID `1608774258126076998`) for all testing. Never regenerate the plugin ID.

**Warning signs:** Persistence tests show no stored credentials even after saving successfully.

### Pitfall 5: Trello Token Expiry During Testing

**What goes wrong:** Trello tokens can be invalidated by Trello (user revokes from account settings, or Trello security action). A test session that worked yesterday fails today with 401.

**How to avoid:** Keep a fresh backup token. If tests start failing with 401 on Trello calls, regenerate the token before debugging the code.

**Warning signs:** Trello API calls return 401 unexpectedly during testing.

### Pitfall 6: README Assumes Developer Context

**What goes wrong:** Documenting "import from manifest" without explaining that this requires Figma Desktop and a Development plugin import flow. Non-developer designers will not know what this means.

**How to avoid:** Write every installation step as if the reader has never built a Figma plugin. Test the instructions with a non-developer if possible.

**Warning signs:** Instructions reference "manifest.json", "build output", or "development plugin" without explaining what these are.

---

## Code Examples

Patterns referenced during Phase 3 fixes:

### Page-Change Refresh (IMPROVEMENTS.md Gap #1)

The sandbox already fires `PAGE_CHANGED` (confirmed in `src/code.ts` line 119–127). The UI needs to handle it by re-fetching comments when in the `comment-select` step.

```typescript
// Source: src/code.ts (already implemented)
figma.on('currentpagechange', () => {
  const reply: SandboxMessage = {
    type: 'PAGE_CHANGED',
    pageId: figma.currentPage.id,
    pageName: figma.currentPage.name,
  }
  figma.ui.postMessage(reply)
})

// In src/ui.tsx window.onmessage handler (to be added):
if (msg.type === 'PAGE_CHANGED') {
  pageId = msg.pageId
  pageName = msg.pageName
  if (workflowStep === 'comment-select') {
    // Re-fetch comments for the new page
    initCommentSelectStep()
  }
}
```

### Card Creation Error Message (IMPROVEMENTS.md Gap #2)

```typescript
// Source: src/ui.tsx handleCreateCards (existing error handler)
// Current (too generic):
creationError = "Couldn't create cards — check your Trello connection and try again."

// Fixed:
creationError = "Couldn't create cards — check your Trello API Key and Token in Settings and try again."
```

### Comment Fetch Auth Error (IMPROVEMENTS.md Gap #3)

```typescript
// Source: src/ui.tsx initCommentSelectStep (existing error handler)
// When getComments returns authFailed: true:
if (result.authFailed) {
  commentsError = "Couldn't fetch comments — your Figma PAT may have expired. Click the Figma badge in the header to reconnect."
}
```

---

## State of the Art

| Old Approach | Current Approach | Impact |
|--------------|-----------------|--------|
| Community plugin (requires no `enablePrivatePluginApi`) | Private distribution via manifest import | Limits distribution to people who can import dev plugins, but allows `figma.fileKey` usage |
| Manual README distribution | Git repo + release zip | Easier for tester to get latest version |
| Testing in browser Figma | Testing in Figma Desktop | Only Desktop supports development plugins |

**Known Figma API status (2026):**
- `file_comments:read` scope is required for PAT-based comment fetching (confirmed current)
- `enablePrivatePluginApi: true` blocks Community listing (confirmed per review guidelines)
- `documentAccess: "dynamic-page"` is required for all new Figma plugins (confirmed current)
- Trello token model (API key + user token via grant URL) remains stable (no deprecation notice)

---

## Open Questions

1. **Page-change refresh exact behavior**
   - What we know: `PAGE_CHANGED` is sent from sandbox; UI currently does not handle it
   - What's unclear: Should the comment list reset immediately (clearing selection) or wait for new comments to load before replacing the list?
   - Recommendation: Clear immediately and show skeleton loader — cleaner UX than showing stale comments while loading

2. **Figma PAT scope error detection**
   - What we know: A PAT without `file_comments:read` will return 403 on the comments endpoint despite passing the `/v1/me` validation check
   - What's unclear: The current 403 handler in `getComments()` returns `authFailed: true` which will suggest re-entering credentials — this is correct but the user's credentials ARE valid, just lacking the scope
   - Recommendation: Accept this as a known edge case; the error message should say "check your Figma PAT and ensure it has `file_comments:read` permission"

3. **Release zip vs. git clone for beta distribution**
   - What we know: Both work for development plugin import
   - What's unclear: Which is better for non-developer testers
   - Recommendation: Git clone is easier to update (`git pull && npm run build`); zip is simpler for one-time install. Provide both options in README.

---

## Sources

### Primary (HIGH confidence — official documentation)

- [Figma: Manage personal access tokens](https://help.figma.com/hc/en-us/articles/8085703771159-Manage-personal-access-tokens) — PAT creation steps, scope configuration
- [Figma: REST API Authentication](https://developers.figma.com/docs/rest-api/authentication/) — `file_comments:read` scope requirement confirmed
- [Figma: Plugin and widget review guidelines](https://help.figma.com/hc/en-us/articles/360039958914-Plugin-and-widget-review-guidelines) — quality standards, private plugin handling
- [Figma: Manage plugins as a developer](https://help.figma.com/hc/en-us/articles/360042293714-Manage-plugins-as-a-developer) — plugin management, organization private plugins
- [Trello: Authorization with REST API](https://developer.atlassian.com/cloud/trello/guides/rest-api/authorization/) — API key + token grant URL, security guidance
- [Figma: figma.clientStorage API](https://www.figma.com/plugin-docs/api/figma-clientStorage/) — 5MB limit, scoped to user + plugin ID, async, persists across restarts
- [Figma: Rate Limits](https://developers.figma.com/docs/rest-api/rate-limits/) — 429 behavior, `Retry-After` header, leaky bucket algorithm
- [Project: IMPROVEMENTS.md](file://.planning/phases/02-comment-to-card-workflow/IMPROVEMENTS.md) — three known gaps confirmed in source code review

### Secondary (MEDIUM confidence — forum/community verified)

- [Figma Forum: How to let others use plugin without publishing](https://forum.figma.com/ask-the-community-7/how-to-let-others-use-the-plugin-without-publishing-it-37163) — confirmed: development plugin import is the only non-Community distribution path
- [Figma Forum: Custom Figma Plugin on non-Enterprise](https://forum.figma.com/ask-the-community-7/custom-figma-plugin-can-it-be-used-not-on-enterprise-plan-40745) — confirmed: development import works on all plans
- [Evil Martians: Next-level Figma plugins](https://evilmartians.com/chronicles/how-to-make-next-level-figma-plugins-auth-routing-storage-and-more) — clientStorage persistence patterns

### Tertiary (LOW confidence — for context only)

- [makeareadme.com](https://www.makeareadme.com/) — README section structure reference
- [DEV Community: README documentation best practices](https://dev.to/erikaheidi/documentation-101-creating-a-good-readme-for-your-software-project-cf8) — documentation structure guidance

---

## Metadata

**Confidence breakdown:**

- Standard stack: HIGH — no new libraries introduced; this is a verification + documentation phase
- Test matrix: HIGH — derived directly from REQUIREMENTS.md, source code, and IMPROVEMENTS.md
- Distribution: HIGH — verified against official Figma docs and forum confirmation
- Documentation structure: HIGH — based on the actual plugin behavior and credential setup flows
- Pitfalls: HIGH — most drawn from real build history documented in STATE.md and IMPROVEMENTS.md

**Research date:** 2026-03-04
**Valid until:** 2026-06-01 (Figma APIs are stable; Trello auth model unchanged)
