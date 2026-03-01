---
phase: 01-foundation-and-auth
verified: 2026-02-27T20:00:00Z
status: passed
score: 4/4 must-haves verified
re_verification: false
---

# Phase 1: Foundation and Auth — Verification Report

**Phase Goal:** Designer can configure and authenticate the plugin so it is ready to access Figma comments and create Trello cards

**Verified:** 2026-02-27
**Status:** PASSED
**Score:** 4/4 observable truths verified

## Executive Summary

Phase 1 is **complete and verified**. All four success criteria from ROADMAP.md are fully implemented and functional:

1. ✓ **Setup screen with guidance links** — Auth form displays two sections (Figma, Trello) with direct links to get credentials
2. ✓ **Credential validation and storage** — Form validates inputs via API calls and persists to figma.clientStorage
3. ✓ **Auth status visibility** — Persistent header shows connection status (✓ Connected / ✗ Disconnected) in all states
4. ✓ **Logout with credential clearing** — Menu-driven logout with confirmation dialog, clean credential removal

## Observable Truths Verification

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Designer can open the plugin and see a setup screen that explains how to get a Figma PAT and Trello key/token | ✓ VERIFIED | src/ui.tsx renders auth form with section titles "Figma" and "Trello"; links point to https://www.figma.com/settings and Trello authorization URL |
| 2 | Designer can enter a Figma PAT and Trello key/token, and the plugin validates and stores them so they persist across plugin restarts | ✓ VERIFIED | src/ui.tsx blur handlers call validateFigmaPat and validateTrelloCredentials; saveTokens sends SAVE_TOKENS message; src/code.ts stores via figma.clientStorage.setAsync; stored tokens re-validated on plugin open and loaded back into form |
| 3 | Designer can see their current auth status at a glance within the plugin UI | ✓ VERIFIED | src/components/Header.tsx renders persistent status badges (Figma + Trello); badges show "✓ Connected" (green #1bc47d) or "✗ Disconnected" (red #f24822) based on authState; header visible in all plugin states (LOADING, UNAUTHENTICATED, AUTHENTICATED, TOKEN_INVALID) |
| 4 | Designer can log out and have all stored credentials securely cleared | ✓ VERIFIED | src/ui.tsx showLogoutConfirmation() displays dialog; confirmLogout() calls clearTokens() which sends CLEAR_TOKENS message; src/code.ts CLEAR_TOKENS handler calls figma.clientStorage.deleteAsync for all three credentials; plugin returns to UNAUTHENTICATED state showing auth form |

## Required Artifacts Verification

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `src/types/messages.ts` | Type definitions for UI↔Sandbox messages | ✓ VERIFIED | Defines UIMessage and SandboxMessage discriminated unions; includes SAVE_TOKENS, GET_TOKENS, CLEAR_TOKENS, OPEN_URL, CORS_TEST_REQUEST; AuthState type with LOADING/UNAUTHENTICATED/AUTHENTICATED/TOKEN_INVALID |
| `src/code.ts` | Sandbox message handlers + clientStorage | ✓ VERIFIED | 52 lines; reads stored tokens on plugin open, sends STORED_TOKENS; handles SAVE_TOKENS (writes 3 keys), GET_TOKENS, CLEAR_TOKENS (deletes 3 keys); OPEN_URL delegates to figma.openExternal; clean shutdown via figma.on('close') |
| `src/ui.tsx` | Auth state machine + form + header integration | ✓ VERIFIED | 693 lines; module-level authState, tokens, field validation states; LOADING → UNAUTHENTICATED/AUTHENTICATED/TOKEN_INVALID state transitions; auth form with two sections, blur validation, Save button; header rendered in all states; logout dialog |
| `src/services/figmaApi.ts` | Figma PAT validation with retry | ✓ VERIFIED | 83 lines; validateFigmaPat exported; GET https://api.figma.com/v1/me with X-Figma-Token header; 10s timeout via AbortController; 3 retries (1s/2s/4s) on transient errors; no retry on 401/403 |
| `src/services/trelloApi.ts` | Trello credentials validation with retry | ✓ VERIFIED | 82 lines; validateTrelloCredentials exported; GET https://api.trello.com/1/members/me with key/token query params; 10s timeout; 3 retries; no retry on 401/403 |
| `src/components/Header.tsx` | Persistent status header component | ✓ VERIFIED | 168 lines; renderHeader() returns HTML with badges; getHeaderCSS() returns CSS; attachHeaderHandlers() wires badge clicks to clearTokens(); badges show connection status by authState |
| `src/components/StatusScreen.tsx` | Post-save status confirmation screen | ✓ VERIFIED | 121 lines; renderStatusScreen() returns "You're all set!" HTML with service list; getStatusScreenCSS() provides styling; shown when authState === AUTHENTICATED |
| `package.json` | Plugin config with ID, build scripts, API domains | ✓ VERIFIED | figma-plugin block with permanent ID 1608774258126076998; enablePrivatePluginApi: true; networkAccess lists api.figma.com and api.trello.com; build script runs build-figma-plugin and fix-manifest.js |

## Key Link Verification

| From | To | Via | Status | Details |
|------|----|----|--------|---------|
| src/ui.tsx auth form | src/services/figmaApi.ts validateFigmaPat | blur event handler, imported function | ✓ WIRED | Line 6 imports validateFigmaPat; line 556 calls await validateFigmaPat(figmaPatValue.trim()) in blur handler; result.valid determines figmaPatState |
| src/ui.tsx auth form | src/services/trelloApi.ts validateTrelloCredentials | blur event handlers (key and token) | ✓ WIRED | Line 7 imports validateTrelloCredentials; lines 574, 602 call validateTrelloCredentials with key+token in blur handlers; both fields show validation state together |
| src/ui.tsx saveTokens() | src/code.ts SAVE_TOKENS handler | sendToSandbox message bridge | ✓ WIRED | Line 34-35 saveTokens sends SAVE_TOKENS message via parent.postMessage; src/code.ts line 17 handles msg.type === 'SAVE_TOKENS', stores all three fields |
| src/ui.tsx on plugin open | src/code.ts STORED_TOKENS broadcast | window.onmessage handler | ✓ WIRED | src/code.ts lines 6-12 read stored tokens and send STORED_TOKENS on startup; src/ui.tsx line 631-657 handles STORED_TOKENS, validates tokens, sets authState |
| src/ui.tsx clearTokens() | src/code.ts CLEAR_TOKENS handler | sendToSandbox message bridge | ✓ WIRED | Line 38-39 clearTokens sends CLEAR_TOKENS; src/code.ts line 33 handles CLEAR_TOKENS, calls figma.clientStorage.deleteAsync 3 times; ui.tsx line 674-679 handles TOKENS_CLEARED, resets state |
| src/ui.tsx badge clicks | src/code.ts clearTokens() | handleBadgeClick calls clearTokens | ✓ WIRED | Lines 42-45 handleBadgeClick calls clearTokens(); lines 356-357, 490-491 pass handleBadgeClick to Header as badge click callbacks |
| src/ui.tsx links | src/code.ts OPEN_URL handler | Link click sends OPEN_URL message | ✓ WIRED | Lines 531, 541 link click handlers send OPEN_URL with URL; src/code.ts line 41 handles OPEN_URL, calls figma.openExternal(msg.url) |
| src/ui.tsx showLogoutConfirmation() | Dialog render in render() | showLogoutDialog state toggle | ✓ WIRED | Line 50 sets showLogoutDialog = true; line 365-379 renders dialog conditionally; confirmLogout/cancelLogout manage dialog state |
| src/code.ts on close | figma.closePlugin() | figma.on('close') handler | ✓ WIRED | Line 52 registers close handler that calls figma.closePlugin(), ensures clean shutdown |

## Requirements Coverage

| Requirement | Plan | Description | Status | Evidence |
|-------------|------|-------------|--------|----------|
| AUTH-01 | 01-01, 01-03a, 01-03c | User can enter and validate Figma PAT in plugin UI | ✓ SATISFIED | src/ui.tsx Figma section with password input (line 434-442); validateFigmaPat called on blur (line 556); validation state displayed with spinner/checkmark/cross (line 442) |
| AUTH-02 | 01-01, 01-03b, 01-03c | User can enter and validate Trello API key and token in plugin UI | ✓ SATISFIED | src/ui.tsx Trello section with two password inputs (lines 453-461, 467-475); validateTrelloCredentials called on both blur (lines 574, 602); validation states linked (both valid/invalid together) |
| AUTH-03 | 01-04a | User can view current auth status (logged in / logged out) | ✓ SATISFIED | src/components/Header.tsx persistent header with status badges; figmaConnected and trelloConnected derived from authState === 'AUTHENTICATED' (src/ui.tsx lines 349-350); badges visible in all states |
| AUTH-04 | 01-04b | User can log out and securely clear stored credentials | ✓ SATISFIED | src/ui.tsx showLogoutConfirmation() shows dialog (line 50); confirmLogout() calls clearTokens() (line 54-57); src/code.ts CLEAR_TOKENS handler deletes all three credentials via figma.clientStorage.deleteAsync (lines 34-36); plugin returns to UNAUTHENTICATED |
| UX-01 | 01-01, 01-03c | Plugin displays guidance for obtaining Figma PAT (link to Figma settings) | ✓ SATISFIED | src/ui.tsx line 430: "Get your Figma PAT →" link with data-url="https://www.figma.com/settings"; click handler sends OPEN_URL message (lines 531-535) |
| UX-02 | 01-01, 01-03c | Plugin displays guidance for obtaining Trello token (link to Trello auth URL) | ✓ SATISFIED | src/ui.tsx line 450: "Get your Trello token →" link with dynamic Trello authorization URL (line 414-416); URL includes entered API key for convenience; click handler sends OPEN_URL (lines 538-544) |

## Anti-Patterns Scan

| File | Pattern | Severity | Status |
|------|---------|----------|--------|
| src/ui.tsx | Multiple render() calls | INFO | Expected: state machine implementation calls render() to update DOM on every state change. No stub code detected. |
| src/services/figmaApi.ts | `return { valid: false, error: lastError }` fallback | INFO | Expected: error handling pattern for network resilience. Not a stub. |
| src/services/trelloApi.ts | `return { valid: false, error: lastError }` fallback | INFO | Expected: consistent error handling with figmaApi.ts. Not a stub. |
| src/components/StatusScreen.tsx | "You're all set!" hardcoded message | INFO | Expected: status screen confirmation message. Not a stub. |

**No blockers or stubs found.** Implementation is substantive throughout.

## Build Verification

```
> figma-to-trello@0.1.0 build
> build-figma-plugin --minify && node scripts/fix-manifest.js

info Building...
success Built in 0.120s
Created build/ui.html wrapper with inlined ui.js
Updated manifest.json to point to build/ui.html
```

Build artifacts verified:
- `build/main.js` (1.9K) — compiled sandbox code
- `build/ui.js` (20K) — compiled UI code
- `build/ui.html` (21K) — HTML wrapper with inlined ui.js

## Human Verification Required

The following aspects require human testing in Figma Desktop (automated verification not possible):

### 1. Full Plugin Startup to Status Screen

**Test:**
1. Open Figma Desktop
2. Load the plugin
3. Enter valid Figma PAT and Trello key/token
4. Click Save
5. Verify the status screen appears with both services showing ✓ Connected

**Expected:**
- Plugin opens showing auth form with two sections
- Header visible at top with ✗ Disconnected badges
- After save, StatusScreen appears with ✓ Connected for both services
- Header persists with ✓ Connected badges

**Why human:** Visual verification of component rendering, form responsiveness, and state transitions cannot be fully automated in CI environment.

### 2. Badge Click Re-Authentication Flow

**Test:**
1. From authenticated state, click Figma or Trello badge
2. Verify auth form reappears with fields cleared
3. Re-enter credentials
4. Verify Save works again

**Expected:**
- Badge click clears tokens and returns to auth form
- Fields are empty (not pre-filled)
- Validation states reset
- Save button disabled until fields re-validated

**Why human:** Requires interactive clicking in Figma plugin UI; state transitions verified manually.

### 3. Logout Confirmation Dialog

**Test:**
1. Click ⋯ (three-dots) button in header
2. Confirmation dialog appears
3. Click "Cancel" — dialog dismisses, stays authenticated
4. Click ⋯ again, click "Clear credentials" — logs out, returns to auth form

**Expected:**
- Dialog shows warning message
- Cancel button dismisses dialog without clearing credentials
- Clear credentials button clears all tokens and returns to auth form
- Clicking outside dialog also dismisses it

**Why human:** Dialog appearance, button functionality, and logout flow require visual and interactive verification.

### 4. Link Opening in Browser

**Test:**
1. In auth form, click "Get your Figma PAT →" link
2. Browser opens to https://www.figma.com/settings
3. Click "Get your Trello token →" link with API key entered
4. Browser opens to Trello authorization URL with key pre-filled

**Expected:**
- Both links open in browser (not in plugin window)
- Trello link includes entered API key in URL for convenience
- Figma link goes to settings page

**Why human:** Opening external URLs and browser behavior cannot be tested in automated CI.

### 5. Persistent Header in All States

**Test:**
1. Start with auth form (UNAUTHENTICATED state) — header visible
2. Enter invalid credentials (TOKEN_INVALID state) — header still visible
3. Save valid credentials (AUTHENTICATED state) — header still visible
4. Click badge to re-auth (back to form) — header still visible

**Expected:**
- Header always visible as top bar
- Badges update color/status based on authState
- No header flickering or reflow

**Why human:** Header persistence and visual consistency across state transitions requires manual observation.

## Phase Completion Checklist

- [x] Plugin registered with permanent ID (1608774258126076998)
- [x] Two-thread architecture scaffold (code.ts + ui.tsx)
- [x] Typed message bridge (messages.ts, handlers in code.ts and ui.tsx)
- [x] ClientStorage round-trip (read on open, save/clear via messages)
- [x] Auth state machine (LOADING/UNAUTHENTICATED/AUTHENTICATED/TOKEN_INVALID)
- [x] Figma API validation service (validateFigmaPat with retry)
- [x] Trello API validation service (validateTrelloCredentials with retry)
- [x] Auth form with two sections and guidance links
- [x] Blur validation for all fields with spinner/checkmark/cross indicators
- [x] Save button enabled only when all fields valid
- [x] Persistent status header with connection badges
- [x] Logout confirmation dialog with credential clearing
- [x] Clean plugin shutdown (figma.closePlugin on close)
- [x] All 6 requirements (AUTH-01, AUTH-02, AUTH-03, AUTH-04, UX-01, UX-02) satisfied
- [x] Build pipeline working (0.120s, no errors)
- [x] No stubs or TODOs in implementation

## Notes

1. **Inline HTML/CSS/JS approach:** All UI logic implemented inline in src/ui.tsx (not React/Preact components) due to Figma sandbox restrictions on external script tags. This is a deliberate architectural choice, not a limitation.

2. **State machine simplicity:** Auth state uses four simple states (LOADING/UNAUTHENTICATED/AUTHENTICATED/TOKEN_INVALID). Phase 2 may introduce additional substates if needed (e.g., distinguish "fresh save" from "already authenticated").

3. **Atomic Trello validation:** Trello API key and token are validated together because the API requires both. Both fields show the same validation state (both valid or both invalid).

4. **Retry strategy:** Both API validators use exponential backoff (1s, 2s, 4s) only for transient errors (5xx, 429, network, timeout). Auth failures (401/403) short-circuit immediately (no retry) since they are deterministic.

5. **Link handling via message bridge:** UI thread cannot call figma.openExternal directly, so link clicks send OPEN_URL messages to sandbox for delegation. This is correct per Figma plugin architecture.

---

**Verified:** 2026-02-27
**Verifier:** Claude (gsd-verifier)
**Phase Status:** Ready for Phase 2
