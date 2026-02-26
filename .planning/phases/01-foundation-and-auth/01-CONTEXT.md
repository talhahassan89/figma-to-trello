# Phase 1: Foundation and Auth - Context

**Gathered:** 2026-02-26
**Status:** Ready for planning

<domain>
## Phase Boundary

Build the plugin's authentication setup UI with secure credential storage. Users enter Figma PAT and Trello API credentials, validate them against the services' APIs, and see connection status at all times. Includes onboarding guidance for obtaining credentials.

</domain>

<decisions>
## Implementation Decisions

### Auth Flow Type
- **Single-page form, not step-by-step wizard** — All auth fields on one page, faster and familiar
- **Two sections: Figma and Trello** — Clear visual separation with guidance for each service
- **One "Save" button** — User fills both sections, clicks save, all credentials validated together
- **Links at top of each section** — "Get your Figma PAT" and "Get your Trello token" links at the top of their respective sections for clarity
- **Skip welcome screen** — Show auth form immediately on first run (no intro/onboarding splash)

### Validation & Error Handling
- **Real-time validation (blur event)** — Each field validated after user finishes entering it
- **Show loading spinner in field** — Visual feedback while API validation is happening
- **Specific error messages** — "Invalid Figma PAT - check Settings > Security" (not generic errors)
- **Auto-retry on network errors** — Retry 2-3 times if API calls fail due to network, then show error
- **Require both credentials** — Block plugin if one credential is invalid; won't proceed until both work

### Post-Auth Experience
- **Show status screen after save** — Display which services are connected before proceeding
- **Re-auth on credential expiry** — If stored credentials fail during plugin use, immediately show auth form with error message and solution
- **Logout confirmation** — Prompt user to confirm before clearing credentials (prevent accidents)

### Status Display
- **Status badges (✓ Connected / ✗ Disconnected)** — Simple indicators next to each service
- **Persistent header** — Status badges shown at top of plugin, always visible
- **Clickable badges** — Clicking a badge allows user to re-authenticate that service
- **Logout button in menu** — Logout option in a menu/settings area (not prominent, not in header)

</decisions>

<specifics>
## Specific Ideas

- Match the pattern of established integrations like Fijira (Jira Integration for Figma) — users expect a simple form with clear instructions
- Make credential entry smooth and clear: users should know exactly what to paste where
- Error messages should be actionable: "check Settings > Security" not just "authentication failed"

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope. Features like re-auth history, token refresh, or multi-account support belong in v2 or future phases.

</deferred>

---

*Phase: 01-foundation-and-auth*
*Context gathered: 2026-02-26*
