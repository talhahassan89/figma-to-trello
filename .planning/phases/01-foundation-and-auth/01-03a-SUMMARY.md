---
phase: 01-foundation-and-auth
plan: 03a
subsystem: auth, api
tags: [figma-api, pat-validation, retry-logic, exponential-backoff, fetch]

requires:
  - phase: 01-foundation-and-auth
    provides: Message bridge, typed message unions, project scaffold
provides:
  - validateFigmaPat function (GET /v1/me, X-Figma-Token header)
  - Exponential backoff retry (max 3, 1s/2s/4s)
  - 10-second AbortController timeout per request
affects:
  - Plan 03b (auth form UI calls this service on PAT blur)

tech-stack:
  added: []
  patterns:
    - AbortController for per-request fetch timeout
    - Exponential backoff retry only on transient errors (not 401/403)
    - Discriminated return type (valid boolean + optional name/error)

key-files:
  created:
    - src/services/figmaApi.ts - Figma PAT validation with retry and timeout

key-decisions:
  - "No retry on 401/403 — auth failures are deterministic, retrying wastes time"
  - "Retry on 5xx/429/network errors — transient failures benefit from backoff"
  - "AbortController (not fetch timeout option) for broad browser/env compatibility"
  - "Return name fallback to email then Unknown — handles edge-case Figma account types"

requirements:
  - AUTH-01

duration: 15min
completed: 2026-02-27
---

# Phase 01 Plan 03a: Figma API Validation Service Summary

**Figma PAT validation via GET /v1/me with exponential backoff retry (max 3, 1s/2s/4s) and 10-second AbortController timeout**

## Performance

- **Duration:** 15 min
- **Completed:** 2026-02-27
- **Tasks:** 1 of 1 auto tasks complete
- **Files created:** 1 new
- **Files modified:** 0

## Accomplishments

- **validateFigmaPat:** Exported async function with signature `(pat: string) => Promise<{valid: boolean, name?: string, error?: string}>`
- **API call:** GET `https://api.figma.com/v1/me` with `X-Figma-Token: {pat}` header
- **Success path:** HTTP 200 returns `{valid: true, name}` (falls back to email, then "Unknown")
- **Auth failure path:** HTTP 401/403 returns `{valid: false, error: "Invalid token"}` — no retry
- **Network failure path:** Catch block returns `{valid: false, error: "Network error - check connection"}`
- **Timeout path:** AbortController aborts after 10s, returns `{valid: false, error: "Request timed out - check connection"}`
- **Retry logic:** Up to 3 retries on transient errors (5xx, 429, network) with delays 1s → 2s → 4s
- **fetchWithTimeout helper:** Internal function wrapping fetch with AbortController for clean separation

## Task Commits

1. **Task 1: Implement Figma API validation service** — `0e31577` (feat)

## Files Created/Modified

**Created:**
- `src/services/figmaApi.ts` — 83 lines; exports `validateFigmaPat` and `ValidateFigmaPatResult` interface

## Decisions Made

- **No retry on auth failures:** 401/403 are deterministic — the token is wrong; retrying wastes time and UX
- **Retry on transient only:** 5xx, 429, network errors, and timeouts are transient; exponential backoff improves resilience
- **AbortController pattern:** Chosen over `fetch` signal option for broader compatibility in Figma's sandbox environment
- **Name fallback chain:** `data.name ?? data.email ?? "Unknown"` handles edge-case Figma account types gracefully

## Deviations from Plan

None — plan executed exactly as written.

## Self-Check

- [x] `src/services/figmaApi.ts` exists (83 lines, above 40 minimum)
- [x] `validateFigmaPat` exported
- [x] GET call to `https://api.figma.com/v1/me` with `X-Figma-Token` header
- [x] HTTP 200 returns `{valid: true, name}`
- [x] HTTP 401/403 returns `{valid: false, error: "Invalid token"}`
- [x] Network error returns `{valid: false, error: "Network error..."}`
- [x] 3 retries with exponential backoff (1s, 2s, 4s)
- [x] 10-second timeout via AbortController
- [x] Commit `0e31577` exists

## Self-Check: PASSED
