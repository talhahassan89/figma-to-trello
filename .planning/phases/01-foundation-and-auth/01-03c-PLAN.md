---
phase: 01-foundation-and-auth
plan: 03c
type: execute
wave: 3
depends_on: ["01-03a", "01-03b"]
files_modified:
  - src/hooks/useAuth.ts
  - src/components/App.tsx
  - src/components/AuthSetup.tsx
  - src/ui.tsx
autonomous: true

requirements:
  - AUTH-01
  - AUTH-02
  - UX-01
  - UX-02

must_haves:
  truths:
    - "Designer opens plugin and sees auth form immediately (no welcome splash)"
    - "Auth form has two sections: Figma (with PAT link at top) and Trello (with token link at top)"
    - "Clicking 'Get your Figma PAT' opens Figma Settings in browser"
    - "Clicking 'Get your Trello token' opens the Trello authorization URL in browser"
    - "After entering a Figma PAT and leaving the field, a spinner appears and then either a check or an error message"
    - "After entering Trello API key and token and leaving each field, each validates independently"
    - "Save button is disabled until all three fields pass validation"
    - "Clicking Save stores all credentials and the plugin reaches AUTHENTICATED state"
    - "On subsequent plugin opens with valid stored credentials, auth form is skipped"
    - "On subsequent plugin opens with invalid stored credentials, auth form shows with specific error message"
  artifacts:
    - path: "src/hooks/useAuth.ts"
      provides: "Auth state machine hook — LOADING, UNAUTHENTICATED, AUTHENTICATED, TOKEN_INVALID states + save/clear functions"
      exports: ["useAuth"]
      min_lines: 60
    - path: "src/components/AuthSetup.tsx"
      provides: "Two-section auth form with blur validation, loading spinners, specific error messages, Save button"
      min_lines: 120
    - path: "src/components/App.tsx"
      provides: "Root component with auth state machine, renders AuthSetup when UNAUTHENTICATED/TOKEN_INVALID"
      min_lines: 50
    - path: "src/ui.tsx"
      provides: "UI entry point that renders App component"
      min_lines: 10
  key_links:
    - from: "src/components/AuthSetup.tsx onBlur handlers"
      to: "src/services/figmaApi.ts validateFigmaPat"
      via: "direct import and call"
      pattern: "validateFigmaPat|onBlur"
    - from: "src/components/AuthSetup.tsx onBlur handlers"
      to: "src/services/trelloApi.ts validateTrelloCredentials"
      via: "direct import and call"
      pattern: "validateTrelloCredentials|onBlur"
    - from: "src/hooks/useAuth.ts saveTokens"
      to: "src/types/messages.ts SAVE_TOKENS"
      via: "sendToSandbox"
      pattern: "SAVE_TOKENS"
    - from: "src/components/App.tsx"
      to: "src/hooks/useAuth.ts useAuth"
      via: "hook call"
      pattern: "useAuth"

---

<objective>
Build the auth state machine hook (useAuth), the two-section AuthSetup form with real-time blur validation and specific error messages, and the App root component that drives the LOADING → UNAUTHENTICATED / AUTHENTICATED / TOKEN_INVALID state transitions.

This plan depends on Plans 01-03a and 01-03b being complete (API validation services must exist before the form can use them).

Purpose: This is the core of Phase 1 — the auth form is the first thing every user sees. It must follow all locked CONTEXT.md decisions exactly: single-page form, two sections, links at top of each section, blur validation, loading spinner in field, specific error messages, no welcome splash.

Output: A fully functional auth setup flow where users can enter credentials, see real-time validation feedback, and have credentials stored persistently.
</objective>

<execution_context>
@/Users/talhahassan/.claude/get-shit-done/workflows/execute-plan.md
@/Users/talhahassan/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@.planning/PROJECT.md
@.planning/ROADMAP.md
@.planning/STATE.md
@.planning/phases/01-foundation-and-auth/01-CONTEXT.md
@.planning/phases/01-foundation-and-auth/01-03a-SUMMARY.md
@.planning/phases/01-foundation-and-auth/01-03b-SUMMARY.md
</context>

<tasks>

<task type="auto">
  <name>Task 1: Build useAuth hook with state machine</name>
  <files>src/hooks/useAuth.ts</files>
  <action>
Create src/hooks/useAuth.ts — the auth state machine hook that manages LOADING → UNAUTHENTICATED / AUTHENTICATED / TOKEN_INVALID states.

The hook handles:
- LOADING: plugin just opened, waiting for sandbox to send stored tokens
- UNAUTHENTICATED: no tokens found, or tokens cleared on logout
- AUTHENTICATED: tokens loaded and validated (or accepted after user input)
- TOKEN_INVALID: stored tokens returned from sandbox but validation failed

The hook communicates with the sandbox via the message bridge and exposes:
- authState (current state)
- storedTokens (if AUTHENTICATED)
- saveTokens(figmaPat, trelloApiKey, trelloToken) — persists to sandbox
- clearTokens() — logout
- setTokenInvalid(error) — mark state as invalid with error message
  </action>
</task>

<task type="auto">
  <name>Task 2: Build AuthSetup form component</name>
  <files>src/components/AuthSetup.tsx</files>
  <action>
Create src/components/AuthSetup.tsx — the two-section auth form following all CONTEXT.md decisions:

- Single page form, two sections (Figma, Trello)
- Link at TOP of each section (not bottom)
- Figma link: "Get your Figma PAT →" pointing to https://www.figma.com/settings
- Trello link: "Get your Trello token →" pointing to dynamically constructed authorization URL (using entered API key if available)
- Three password input fields: Figma PAT, Trello API Key, Trello User Token
- Real-time blur validation:
  - On blur, show loading spinner ⟳ inside the field
  - After validation, show ✓ (green) or ✗ (red) with specific error message
  - Validation uses the validateFigmaPat and validateTrelloCredentials services from Plans 01-03a and 01-03b
- Save button at bottom:
  - Disabled (gray) until all three fields pass validation
  - Enabled (blue) when all valid
  - Shows "Saving..." while saving
- Optional prefill: can show pre-filled values when re-authenticating or on TOKEN_INVALID state
- Specific error messages from validation services (not generic)
  </action>
</task>

<task type="auto">
  <name>Task 3: Build App root component and update ui.tsx</name>
  <files>src/components/App.tsx, src/ui.tsx</files>
  <action>
Create src/components/App.tsx — the root component that:

- Calls useAuth hook to get auth state
- Routes to different screens based on authState:
  - LOADING: show "Loading..." message
  - UNAUTHENTICATED or TOKEN_INVALID: show AuthSetup form (with error banner if TOKEN_INVALID)
  - AUTHENTICATED: show placeholder (Plan 04 will replace this with status screen and header)
- Manages message handler registration for useAuth hook
- Handles save and logout callbacks

Update src/ui.tsx to:
- Import App component
- Render App to the #app div
- No inline JavaScript needed (all UI logic in components)

This completes the auth form feature set before moving to Plan 01-04 (status headers and logout).
  </action>
</task>

<task type="verify">
  <name>Task 4: Verify auth form in Figma Desktop</name>
  <action>
- [ ] npm run build succeeds
- [ ] Plugin opens to the auth form immediately (no welcome splash)
- [ ] Two sections visible: "Figma" and "Trello"
- [ ] "Get your Figma PAT →" link visible at top of Figma section
- [ ] "Get your Trello token →" link visible at top of Trello section
- [ ] Clicking Figma link opens https://www.figma.com/settings in browser
- [ ] Clicking Trello link opens Trello authorization URL in browser
- [ ] Enter invalid Figma PAT, blur: spinner shows, then ✗ with specific error message
- [ ] Enter invalid Trello credentials, blur: spinner shows, then ✗ with specific error messages
- [ ] Save button is disabled (gray) while any field is invalid
- [ ] Save button becomes enabled (blue) when all fields pass validation
  </action>
</task>

</tasks>
