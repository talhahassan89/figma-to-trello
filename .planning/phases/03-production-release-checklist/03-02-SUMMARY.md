---
phase: 03-production-release-checklist
plan: 02
subsystem: ui
tags: [error-messages, trello, figma, ux, credentials]

# Dependency graph
requires:
  - phase: 02-comment-to-card-workflow
    provides: initCommentSelectStep, handleCreateCards, handleRetryFailed — error paths being improved
provides:
  - Specific Trello API Key and Token guidance in card creation error
  - Specific Figma PAT and file_comments:read guidance in comment fetch auth error
affects: [03-production-release-checklist]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - Error messages reference exact credential names (API Key/Token, PAT) not generic service names
    - Auth-failure errors include specific permission scope requirements (file_comments:read)
    - Auth-failure errors direct users to the in-app recovery path (Figma badge click)

key-files:
  created: []
  modified:
    - src/ui.tsx

key-decisions:
  - "Trello error includes 'in Settings' to disambiguate where credentials live vs. Trello website"
  - "Figma auth error mentions both expiry AND missing scope — two distinct causes of 401/403"
  - "Figma auth error directs to Figma badge click (in-app action) not credential form directly"
  - "handleRetryFailed updated alongside handleCreateCards — same error path, same message required"

patterns-established:
  - "Auth errors identify the specific credential type (PAT, API Key, Token) not just the service"
  - "Auth errors suggest precise recovery action (badge click, Settings) not generic 'try again'"

requirements-completed: []

# Metrics
duration: 2min
completed: 2026-03-05
---

# Phase 3 Plan 02: Improve Error Messages for Credentials — Summary

**Trello card creation and Figma comment fetch errors now name specific credentials and recovery actions, replacing generic "check your connection" guidance**

## Performance

- **Duration:** 2 min
- **Started:** 2026-03-05T06:24:42Z
- **Completed:** 2026-03-05T06:25:55Z
- **Tasks:** 2
- **Files modified:** 1

## Accomplishments

- Trello error: `handleCreateCards` and `handleRetryFailed` now show "check your Trello API Key and Token in Settings" instead of the previous generic message
- Figma error: `initCommentSelectStep` on `authFailed` now shows "your Figma PAT may have expired or lacks file_comments:read permission. Click the Figma badge in the header to reconnect." instead of vague expiry-only message
- Build verified clean after both changes (no logic changes, only string literals)

## Task Commits

Each task was committed atomically:

1. **Task 1: Update Trello card creation error message** - `80d5646` (fix)
2. **Task 2: Update Figma comment fetch auth error message** - `297f637` (fix)

**Plan metadata:** see final metadata commit

## Files Created/Modified

- `src/ui.tsx` - Updated two error message strings in `handleCreateCards`, `handleRetryFailed`, and `initCommentSelectStep`

## Decisions Made

- Updated both `handleCreateCards` and `handleRetryFailed` with the same message — both are card-creation failure paths and must stay consistent
- Added "in Settings" to Trello error to tell users where in the plugin to go (not Trello's website)
- Added `file_comments:read` to Figma error because missing scope is a distinct, common cause of 401 alongside token expiry
- Directed Figma auth failures to the badge click (in-app reconnect) rather than the credential form to match the existing UX flow established in Phase 1

## Deviations from Plan

None — plan executed exactly as written. Both messages updated as specified, build clean.

## Issues Encountered

None. The Figma comment error message was partially improved in a prior session (mentioned PAT expiry) but lacked the scope guidance and specific recovery action. Both were addressed in Task 2.

## User Setup Required

None — no external service configuration required.

## Next Phase Readiness

- Error messages ready for manual verification in Wave 3 test matrix (scenarios T5-02 and T5-03)
- No blockers for remaining Phase 3 plans

---
*Phase: 03-production-release-checklist*
*Completed: 2026-03-05*
