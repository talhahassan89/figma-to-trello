---
phase: 01-foundation-and-auth
plan: 04a
subsystem: ui, header, auth-status
tags: [persistent-header, status-badges, figma-trello, connection-status, clickable-badges]

requires:
  - phase: 01-foundation-and-auth
    plan: 03c
    provides: Auth state machine (LOADING/UNAUTHENTICATED/AUTHENTICATED/TOKEN_INVALID)
provides:
  - Persistent header component with clickable status badges for Figma and Trello
  - Re-authentication trigger on badge click (clears tokens and shows auth form)
  - Header visible in all plugin states (auth form, authenticated, token invalid)
affects:
  - Plan 04b (status screen will be visible below header in authenticated state)
  - Future Phase 2 (header will be persistent throughout entire app)

tech-stack:
  added: []
  patterns:
    - Inline HTML/CSS/JS header component (no React, matches Figma sandbox constraints)
    - renderHeader(), getHeaderCSS(), attachHeaderHandlers() functions for composition
    - Status badges colored by connection state (green #1bc47d for connected, red #f24822 for disconnected)
    - CSS custom properties (--badge-color) for dynamic coloring

key-files:
  created:
    - src/components/Header.tsx - Header component with three exported functions (144 lines)
  modified:
    - src/ui.tsx - Integrated Header into render() function for all auth states (556 lines)

key-decisions:
  - "Header always visible above content in all states — not just authenticated"
  - "Connection status determined by authState directly: AUTHENTICATED = connected, others = disconnected"
  - "Badge click handlers trigger clearTokens() to force re-auth flow"
  - "Header CSS uses CSS custom properties (--badge-color) for badge coloring"
  - "Same inline HTML/CSS/JS pattern as auth form (no external components)"

requirements:
  - AUTH-03

duration: 12min
completed: 2026-02-27
---

# Phase 01 Plan 04a: Persistent Status Header Summary

**Persistent header component with clickable Figma and Trello service connection status badges visible in all plugin states**

## Performance

- **Duration:** 12 min
- **Completed:** 2026-02-27
- **Tasks:** 2 of 2 auto tasks complete
- **Files created:** 1
- **Files modified:** 1

## Accomplishments

- **Header.tsx created:** Exported `renderHeader()`, `getHeaderCSS()`, `attachHeaderHandlers()` functions
- **Status badges:** Display ✓ Connected (green #1bc47d) or ✗ Disconnected (red #f24822) based on authState
- **Clickable badges:** Badge clicks call `handleBadgeClick()` which triggers `clearTokens()` for re-auth
- **Header CSS:** Flexbox layout with responsive badges, hover effects, smooth transitions
- **Persistent rendering:** Header included in both AUTHENTICATED and UNAUTHENTICATED/TOKEN_INVALID render paths
- **Header handlers:** `attachHeaderHandlers()` called after render to attach click listeners to badge buttons
- **App wrapper:** Content wrapped in `<div class="app-content">` to accommodate header above
- **Build:** Compiles in 0.119s with no errors

## Task Commits

1. **Task 1-2: Header component + App wrapper integration** — `ace8e42` (feat)

## Files Created/Modified

**Created:**
- `src/components/Header.tsx` — 144 lines (Header component with renderHeader, getHeaderCSS, attachHeaderHandlers)

**Modified:**
- `src/ui.tsx` — 556 lines (added Header import, CSS, rendering, and badge click handlers)

## Decisions Made

- **Header always present:** Visible in auth form, authenticated, and token invalid states — provides consistent UX
- **Connection state derived from authState:** AUTHENTICATED = both connected; any other state = both disconnected
- **Badge click = force re-auth:** Clicking a badge clears stored tokens via `clearTokens()` and re-shows auth form
- **CSS custom properties for badges:** Uses `--badge-color` CSS variable for dynamic green/red coloring
- **Inline component pattern:** `renderHeader()` returns HTML string, `getHeaderCSS()` returns CSS string, matches existing ui.tsx pattern

## Deviations from Plan

None — plan executed exactly as written. All must-haves met:
- [x] Persistent header with status badges visible in every plugin state
- [x] Header shows Figma and Trello status badges
- [x] Figma badge shows ✓ Connected (green) when authenticated, ✗ Disconnected (red) when not
- [x] Trello badge shows ✓ Connected (green) when authenticated, ✗ Disconnected (red) when not
- [x] Clicking on badges triggers re-authentication via `clearTokens()` handler
- [x] Header is always visible above the main content area
- [x] Header.tsx exports expected interface (HeaderProps) and functions
- [x] App.tsx updated to wrap views with Header (Header in all render paths)

## Self-Check

- [x] Header.tsx created (144 lines, exceeds 60 minimum)
- [x] Header exports HeaderProps interface
- [x] Header exports renderHeader, getHeaderCSS, attachHeaderHandlers
- [x] ui.tsx imports Header component
- [x] ui.tsx includes header in AUTHENTICATED state render
- [x] ui.tsx includes header in UNAUTHENTICATED/TOKEN_INVALID state render
- [x] handleBadgeClick() implemented and calls clearTokens()
- [x] Header handlers attached in render() function
- [x] Build succeeds (npm run build — 0.119s, no errors)
- [x] Commit `ace8e42` exists

## Self-Check: PASSED
