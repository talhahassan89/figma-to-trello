---
phase: 01-foundation-and-auth
plan: 03b
subsystem: auth, api-services
tags: [trello-api, validation, retry-logic, exponential-backoff, fetch]

# Dependency graph
requires:
  - phase: 01-foundation-and-auth
    provides: Plugin scaffold, build pipeline, message bridge
provides:
  - validateTrelloCredentials(key, token) exported function
  - Trello credential validation via GET /1/members/me
  - Exponential backoff retry for transient network failures
affects:
  - Plan 03c (auth form UI will call validateTrelloCredentials on blur)
  - Plan 04a (auth storage wiring depends on validated credentials)

# Tech tracking
tech-stack:
  added: []
  patterns:
    - AbortController pattern for 10s per-request timeout
    - Exponential backoff retry (1s → 2s → 4s) for transient errors only
    - No retry on 401/403 — auth failures are deterministic
    - encodeURIComponent for safe query parameter encoding

key-files:
  created:
    - src/services/trelloApi.ts - Trello API validation service with retry logic
  modified: []

key-decisions:
  - "No retry on 401/403 — auth failures are deterministic, retrying wastes time (matches 01-03a decision)"
  - "Retry only on transient errors: 5xx, 429, network errors, and timeouts"
  - "AbortController pattern for 10s timeout (broad sandbox compatibility, matches 01-03a)"
  - "Name fallback chain: data.fullName ?? data.username ?? 'Unknown'"

requirements-completed:
  - AUTH-02

# Metrics
duration: 10min
completed: 2026-02-27
---

# Phase 01: Foundation and Auth — Plan 03b Summary

**Trello credential validation service with 3-retry exponential backoff, 10s timeout, and deterministic auth-failure short-circuit**

## Performance

- **Duration:** 10 min
- **Completed:** 2026-02-27
- **Tasks:** 1 of 1 execution tasks complete
- **Files created:** 1 new
- **Files modified:** 0

## Accomplishments

- **validateTrelloCredentials function:** Exported from `src/services/trelloApi.ts`, accepts `(key: string, token: string)`, returns `Promise<{valid: boolean, name?: string, error?: string}>`
- **Trello API call:** GET `https://api.trello.com/1/members/me?key=...&token=...` with `encodeURIComponent` for safe parameter encoding
- **Success path:** HTTP 200 returns `{valid: true, name: data.fullName ?? data.username ?? 'Unknown'}`
- **Auth failure path:** HTTP 401/403 returns `{valid: false, error: "Invalid credentials"}` immediately (no retry)
- **Retry logic:** Up to 3 retries with exponential backoff (1s, 2s, 4s delays) on transient errors (5xx, 429, network, timeout)
- **Timeout:** AbortController aborts each request after 10 seconds; timeout errors return `{valid: false, error: "Request timed out - check connection"}`
- **Pattern match:** Identical structure and error handling philosophy as `src/services/figmaApi.ts` (01-03a)

## Task Commits

1. **Task 1: Implement Trello API validation service with retry logic** — `3b3cf2f` (feat)

## Files Created/Modified

**Created:**
- `src/services/trelloApi.ts` — 82 lines; exports `validateTrelloCredentials` and `ValidateTrelloCredentialsResult` interface

## Decisions Made

- **No retry on 401/403:** Auth failures are deterministic — retrying with the same key/token will always fail. Short-circuiting saves time and avoids unnecessary API calls.
- **AbortController timeout:** Consistent with 01-03a pattern; broad compatibility with Figma sandbox environment.
- **Trello name fields:** Trello API returns `fullName` and `username` (not `name`/`email` like Figma). Fallback chain `fullName ?? username ?? 'Unknown'` covers all cases.

## Deviations from Plan

None — plan executed exactly as written. Implementation mirrors 01-03a (figmaApi.ts) pattern exactly as specified.

## Self-Check

- [x] `src/services/trelloApi.ts` exists (82 lines, exceeds 40-line minimum)
- [x] `validateTrelloCredentials` is exported
- [x] Function signature: `(key: string, token: string) => Promise<ValidateTrelloCredentialsResult>`
- [x] GET call to `https://api.trello.com/1/members/me` with key and token query params
- [x] 200 returns `{valid: true, name}`
- [x] 401/403 returns `{valid: false, error: "Invalid credentials"}`
- [x] Network error returns `{valid: false, error: "Network error - check connection"}`
- [x] Retry logic: 3 retries with exponential backoff (1s, 2s, 4s)
- [x] Timeout: 10 seconds per attempt via AbortController
- [x] Commit `3b3cf2f` exists

## Self-Check: PASSED

---

*Phase: 01-foundation-and-auth*
*Plan: 03b*
*Completed: 2026-02-27*
*Status: Complete*
