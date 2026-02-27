---
phase: 01-foundation-and-auth
plan: 03c
subsystem: auth, ui
tags: [auth-form, state-machine, blur-validation, inline-ui, figma-pat, trello-credentials]

requires:
  - phase: 01-foundation-and-auth
    plan: 03a
    provides: validateFigmaPat
  - phase: 01-foundation-and-auth
    plan: 03b
    provides: validateTrelloCredentials
  - phase: 01-foundation-and-auth
    plan: 02
    provides: message bridge, message types, sandbox storage
provides:
  - Full auth state machine (LOADING / UNAUTHENTICATED / AUTHENTICATED / TOKEN_INVALID)
  - Two-section auth form with blur validation and inline spinners
  - OPEN_URL delegation to sandbox for figma.openExternal
affects:
  - Plan 04 (status screen and logout will replace AUTHENTICATED placeholder)

tech-stack:
  added: []
  patterns:
    - Inline HTML/CSS/JS in ui.tsx compiled to ui.js by bundler (external scripts blocked in Figma sandbox)
    - State machine pattern with single render() function (no framework)
    - Blur-triggered async validation with re-render on each state transition
    - Module-level mutable state (field values, validation states, auth state)

key-files:
  created: []
  modified:
    - src/ui.tsx - Full auth form replacing CORS test stub (274 lines)
    - src/types/messages.ts - Added OPEN_URL message type
    - src/code.ts - Added OPEN_URL handler delegating to figma.openExternal

key-decisions:
  - "Inline HTML/CSS/JS in ui.tsx (not React/Preact components) — external scripts are blocked in Figma sandbox; bundler inlines imports"
  - "Trello key+token validated together on each blur — both fields shown as invalid/valid atomically"
  - "Stored token validation on plugin open — validate before deciding AUTHENTICATED vs TOKEN_INVALID"
  - "OPEN_URL delegated via message bridge — UI thread cannot call figma.openExternal directly"
  - "Module-level mutable state + single render() — simplest pattern that works without a framework"

requirements:
  - AUTH-01
  - AUTH-02
  - UX-01
  - UX-02

duration: 25min
completed: 2026-02-27
---

# Phase 01 Plan 03c: Auth State Machine, Auth Form, App Root Summary

**Two-section auth form (Figma PAT + Trello key/token) with blur validation, inline spinners, and full LOADING/UNAUTHENTICATED/AUTHENTICATED/TOKEN_INVALID state machine in inline HTML/CSS/JS**

## Performance

- **Duration:** 25 min
- **Completed:** 2026-02-27
- **Tasks:** 3 of 3 auto tasks complete (Task 4 is human-verify in Figma Desktop)
- **Files created:** 0 new
- **Files modified:** 3

## Accomplishments

- **Auth state machine:** LOADING → UNAUTHENTICATED / AUTHENTICATED / TOKEN_INVALID transitions, managed via module-level state and a single `render()` function
- **Stored token validation on open:** Plugin requests stored tokens via `GET_TOKENS`, validates them with `validateFigmaPat` and `validateTrelloCredentials` before deciding auth state
- **Auth form — Figma section:** "Get your Figma PAT →" link at top, password input for PAT, blur triggers `validateFigmaPat`, shows spinning ⟳ then ✓ or ✗ with specific error
- **Auth form — Trello section:** "Get your Trello token →" link at top (URL includes entered API key), password inputs for API key and token; key+token validated together via `validateTrelloCredentials`
- **Save button:** Disabled (gray) until all three fields are `valid`; triggers `SAVE_TOKENS` message; shows "Saving…" while awaiting `TOKENS_SAVED`
- **TOKEN_INVALID flow:** Error banner at top with specific failure message, fields pre-filled from stored tokens, validation states pre-set to `invalid`
- **OPEN_URL message:** Added to UIMessage union; sandbox handler calls `figma.openExternal(msg.url)` for both links
- **Build:** Compiles in 0.159s with no errors

## Task Commits

1. **Tasks 1-3: Auth state machine + auth form + app root** — `4294d7a` (feat)

## Files Created/Modified

**Modified:**
- `src/ui.tsx` — 274 lines (replaces 118-line CORS test stub); full auth state machine and form
- `src/types/messages.ts` — Added `OPEN_URL` to UIMessage union
- `src/code.ts` — Added `OPEN_URL` handler calling `figma.openExternal`

## Decisions Made

- **Inline HTML/CSS/JS only:** React/Preact components could not be used — the bundler produces external script tags that Figma's sandbox blocks. All UI logic lives in `ui.tsx` and is compiled inline by `build-figma-plugin`. TypeScript service imports (`figmaApi.ts`, `trelloApi.ts`) are bundled in correctly.
- **Key+token validated atomically:** Both Trello fields are shown as valid/invalid together since `validateTrelloCredentials` requires both values.
- **Stored tokens re-validated on open:** Avoids stale AUTHENTICATED state if tokens were revoked between sessions.
- **Module-level state + single render():** Simplest correct pattern without a reactive framework. Re-renders are cheap (innerHTML replacement) at this UI scale.

## Deviations from Plan

### Auto-added functionality

**1. [Rule 2 - Missing functionality] OPEN_URL message type and sandbox handler**
- **Found during:** Task 1 (attaching link click handlers)
- **Issue:** UI thread cannot call `figma.openExternal` — only sandbox has Figma API access. Plan did not specify how external links would be opened.
- **Fix:** Added `OPEN_URL` to `UIMessage` union in `messages.ts`; added handler in `code.ts` delegating to `figma.openExternal(msg.url)`; link click handlers in `ui.tsx` send this message instead of using `window.open`
- **Files modified:** `src/types/messages.ts`, `src/code.ts`, `src/ui.tsx`
- **Commit:** `4294d7a`

**2. [Rule 1 - Architecture] Inline HTML/CSS/JS instead of TypeScript components**
- **Found during:** Task planning (from STATE.md blocker resolution)
- **Issue:** Plan specified `src/hooks/useAuth.ts`, `src/components/AuthSetup.tsx`, `src/components/App.tsx` — but STATE.md confirmed external scripts are blocked in Figma's sandbox. Creating separate component files would produce `<script src="...">` tags that never execute.
- **Fix:** Implemented all logic inline in `ui.tsx` as plain TypeScript functions. The "hook" pattern became module-level state + functions; the "components" became render helpers. Bundler correctly inlines service imports.
- **Files modified:** `src/ui.tsx` (all-in-one)
- **Commit:** `4294d7a`

## Self-Check

- [x] Build succeeds (`npm run build` — 0.159s, no errors)
- [x] `src/ui.tsx` shows LOADING state immediately on render
- [x] `GET_TOKENS` sent to sandbox on bootstrap
- [x] STORED_TOKENS handler validates tokens and transitions to AUTHENTICATED or TOKEN_INVALID
- [x] Figma PAT blur validation uses `validateFigmaPat` from `src/services/figmaApi.ts`
- [x] Trello blur validation uses `validateTrelloCredentials` from `src/services/trelloApi.ts`
- [x] Save button disabled until all three fields are `valid`
- [x] Links send `OPEN_URL` via message bridge
- [x] Commit `4294d7a` exists

## Self-Check: PASSED
