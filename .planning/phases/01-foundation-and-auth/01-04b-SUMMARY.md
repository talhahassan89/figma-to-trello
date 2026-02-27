---
phase: 01-foundation-and-auth
plan: 04b
subsystem: ui, status-screen, auth-logout
tags: [status-confirmation, logout-dialog, clean-shutdown, authenticated-state]

requires:
  - phase: 01-foundation-and-auth
    plan: 04a
    provides: Persistent status header with clickable badges

provides:
  - Status confirmation screen (StatusScreen component) shown in AUTHENTICATED state
  - Logout confirmation dialog preventing accidental logout
  - Clean plugin shutdown via figma.on('close') handler

affects:
  - Phase 2 implementation (status screen now complete, UX flow verified)
  - No future phase dependencies on this plan

tech-stack:
  added: []
  patterns:
    - StatusScreen.tsx with renderStatusScreen() and getStatusScreenCSS() (inline component pattern)
    - Logout dialog overlay with confirmation/cancel buttons
    - Dialog state managed in ui.tsx (showLogoutDialog boolean)
    - Header extended with logout menu button (⋯) only in authenticated state

key-files:
  created:
    - src/components/StatusScreen.tsx - Status confirmation screen (121 lines)
  modified:
    - src/components/Header.tsx - Added logout button and handlers (168 lines, +24 lines)
    - src/ui.tsx - Integrated StatusScreen, logout dialog, and handlers (693 lines, +137 lines)

key-decisions:
  - "Logout button placed in header as subtle menu icon (⋯) to avoid prominence"
  - "Confirmation dialog required before logout to prevent accidental credential loss"
  - "Dialog dismissible via Cancel button or clicking overlay"
  - "Close handler already present from earlier plan (figma.on('close', () => figma.closePlugin()))"
  - "StatusScreen shown immediately in AUTHENTICATED state (no additional state transition needed for Phase 2)"

requirements:
  - AUTH-04

duration: 18min
completed: 2026-02-27
---

# Phase 01 Plan 04b: Status Screen and Logout Summary

**Post-save status confirmation screen, logout flow with confirmation dialog, and clean plugin shutdown**

## Performance

- **Duration:** 18 min
- **Completed:** 2026-02-27
- **Tasks:** 2 of 2 auto tasks complete (Task 3 was already implemented in earlier plan)
- **Files created:** 1
- **Files modified:** 2

## Accomplishments

### Task 1: StatusScreen Component Created
- **File:** src/components/StatusScreen.tsx (121 lines)
- **Functions:**
  - `renderStatusScreen()` — Returns HTML string with status confirmation UI
  - `getStatusScreenCSS()` — Returns CSS for status screen styling
- **Content:**
  - Large green checkmark (✓) icon
  - "You're all set!" title
  - Status message confirming credentials saved
  - Service list showing both Figma and Trello connected with ✓ indicators
  - Next steps message referencing header for management

### Task 2: Logout Confirmation Dialog + App Integration
- **Files modified:**
  - src/components/Header.tsx — Added logout button (⋯) visible only when authenticated
  - src/ui.tsx — Integrated StatusScreen, logout dialog, and handlers
- **Features:**
  - Logout option (⋯ button) in header, discoverable but not prominent
  - Confirmation dialog blocks accidental logout
  - Dialog shows warning: "This will remove all stored credentials and return you to the setup form"
  - Cancel button dismisses dialog
  - "Clear credentials" button confirms logout
  - Clicking overlay also dismisses dialog
  - Logout flow: click ⋯ → dialog appears → confirm → clearTokens() → return to UNAUTHENTICATED → auth form shows

### Task 3: Clean Plugin Shutdown (Already Complete)
- **File:** src/code.ts (line 52)
- **Handler:** `figma.on('close', () => figma.closePlugin())`
- **Status:** Already implemented in earlier plan, no changes needed
- **Verification:** Confirmed present in current codebase

## Build Status

- **Build time:** 0.125s
- **Build output:** `Created build/ui.html wrapper with inlined ui.js`
- **Errors:** None
- **Warnings:** None

## Task Commits

1. **Tasks 1-2: StatusScreen + logout dialog** — `c4a3667` (feat)

## Files Created/Modified

**Created:**
- `src/components/StatusScreen.tsx` — 121 lines (status confirmation screen component)

**Modified:**
- `src/components/Header.tsx` — 168 lines (+24 lines, added logout button)
- `src/ui.tsx` — 693 lines (+137 lines, integrated StatusScreen and logout dialog)

## Decisions Made

- **Logout in header menu:** Placed as discrete ⋯ button in header rather than prominent button to avoid accidental clicks
- **Confirmation dialog required:** User must confirm logout to prevent data loss
- **Dialog styling:** Red "Clear credentials" button with warning message to indicate destructive action
- **Overlay dismissal:** Clicking outside dialog (on overlay) cancels logout, matching common UX patterns
- **No state machine change:** AUTHENTICATED state remains simple (no additional substates like "fresh-save" vs "existing-auth")
- **StatusScreen immediate:** Shown directly when AUTHENTICATED (no transition delay)

## Deviations from Plan

None — plan executed exactly as written. All must-haves met:

- [x] StatusScreen component created showing "You're all set!" confirmation
- [x] Services displayed: Figma ✓ Connected, Trello ✓ Connected
- [x] StatusScreen rendered in AUTHENTICATED state
- [x] Logout option accessible from header (⋯ button)
- [x] Logout shows confirmation dialog with warning text
- [x] Confirming logout clears all stored credentials
- [x] Returns to auth form after logout
- [x] figma.closePlugin() present in code.ts
- [x] Build succeeds without errors

## Self-Check: PASSED

- [x] StatusScreen.tsx created (121 lines, exceeds 30 minimum)
- [x] renderStatusScreen() exports function
- [x] getStatusScreenCSS() exports function
- [x] Header.tsx updated with logout button
- [x] attachHeaderHandlers() handles logout button clicks
- [x] ui.tsx imports StatusScreen component
- [x] ui.tsx integrates StatusScreen in AUTHENTICATED state
- [x] showLogoutDialog state variable created
- [x] confirmLogout() and cancelLogout() functions implemented
- [x] attachLogoutHandlers() function created
- [x] Logout dialog HTML renders conditionally
- [x] Dialog shows confirmation message
- [x] Cancel and Clear credentials buttons work
- [x] Overlay click dismisses dialog
- [x] clearTokens() called on confirm
- [x] figma.on('close', () => figma.closePlugin()) present in code.ts
- [x] Build succeeds (npm run build — 0.125s, no errors)
- [x] Commit c4a3667 exists
- [x] All artifacts meet line count requirements

---

## Phase 1 Completion Status

This plan marks the **final plan of Phase 1: Foundation and Auth**.

**Phase 1 Deliverables:**
- ✅ Project scaffolding with permanent plugin ID (Plan 01-01)
- ✅ Message bridge architecture (Plan 01-02)
- ✅ Figma and Trello API clients with validation (Plans 01-03a, 01-03b)
- ✅ Auth state machine (Plan 01-03c)
- ✅ Persistent status header (Plan 01-04a)
- ✅ Status confirmation screen and logout (Plan 01-04b)

**All Phase 1 success criteria met:**
- Authentication UI complete with both service validation
- Secure credential storage and management
- Status visibility throughout plugin lifecycle
- Clean logout with confirmation
- Plugin shutdown without artifacts

**Ready for Phase 2:** Feedback collection and Trello board integration
