---
phase: 01-foundation-and-auth
plan: 04b
type: execute
wave: 4
depends_on: ["01-04a"]
files_modified:
  - src/components/StatusScreen.tsx
  - src/components/App.tsx
  - src/code.ts
autonomous: true

requirements:
  - AUTH-04

must_haves:
  truths:
    - "After saving credentials, the plugin shows a status screen confirming both services are connected"
    - "Status screen is shown in the AUTHENTICATED state (only visible after successful credential save)"
    - "Logout option is accessible from the header settings/menu area (not as a prominent button)"
    - "Clicking Logout shows a confirmation dialog before clearing credentials"
    - "Confirming logout clears all stored credentials and returns to auth form"
    - "Closing the plugin window calls figma.closePlugin() and stops cleanly"
    - "No persistent Figma toast remains after plugin closes"
  artifacts:
    - path: "src/components/StatusScreen.tsx"
      provides: "Post-save connected status display shown after successful credential save"
      min_lines: 30
    - path: "src/components/App.tsx"
      provides: "Updated root: includes StatusScreen in AUTHENTICATED state, logout confirmation dialog"
      min_lines: 100
    - path: "src/code.ts"
      provides: "Updated sandbox: figma.closePlugin() on all exit paths"
      contains: "figma.closePlugin"

---

<objective>
Build the post-save status confirmation screen, the logout flow with confirmation dialog, and ensure clean plugin teardown on all exit paths.

Purpose: AUTH-04 — users need confirmation that their credentials are saved and the services are connected. Logout must be discoverable but not intrusive. Plugin must close cleanly without leaving artifacts.

Output: A complete auth UX with status confirmation after save, accessible logout with protection against accidental logout, and clean plugin shutdown.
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
@.planning/phases/01-foundation-and-auth/01-04a-SUMMARY.md
</context>

<tasks>

<task type="auto">
  <name>Task 1: Build StatusScreen component</name>
  <files>src/components/StatusScreen.tsx</files>
  <action>
Create src/components/StatusScreen.tsx — the status confirmation screen shown after successful credential save.

The screen displays:
- "You're all set!" or similar confirmation message
- Figma: ✓ Connected
- Trello: ✓ Connected
- Brief description of what the plugin can now do
- Optional: "Ready to proceed to Phase 2" placeholder message
- No action buttons (user can close or interact with Header to logout/re-auth)

The screen is rendered when authState is AUTHENTICATED and the user just saved credentials (Plan 02 will distinguish between "fresh save" and "already authenticated" state if needed).
  </action>
</task>

<task type="auto">
  <name>Task 2: Add logout confirmation dialog and update App component</name>
  <files>src/components/App.tsx</files>
  <action>
Update src/components/App.tsx to:
- Show StatusScreen when authState is AUTHENTICATED
- Add a logout option in the Header settings/menu
- When logout is clicked, show a confirmation dialog:
  - Message: "Clear all stored credentials and return to setup?"
  - Buttons: "Cancel" (dismisses dialog) and "Clear credentials" (confirms logout)
- On confirmation: call clearTokens() which:
  - Clears stored credentials from sandbox
  - Transitions back to UNAUTHENTICATED state
  - Shows auth form again

The logout option should be discoverable (in a menu or settings area) but not prominently displayed to avoid accidental logout.
  </action>
</task>

<task type="auto">
  <name>Task 3: Ensure clean plugin shutdown</name>
  <files>src/code.ts</files>
  <action>
Update src/code.ts (sandbox thread) to:
- Call figma.closePlugin() when the plugin window is closed by the user
- Add handler: figma.on('close', () => figma.closePlugin())
- Ensure no toasts or persistent UI elements remain after plugin closes

This ensures the plugin shuts down cleanly without leaving artifacts in Figma.
  </action>
</task>

<task type="verify">
  <name>Task 4: Verify logout and shutdown flows</name>
  <action>
- [ ] npm run build succeeds
- [ ] After saving valid credentials, StatusScreen appears showing ✓ Connected for both services
- [ ] Header shows settings/menu option for logout
- [ ] Clicking logout shows confirmation dialog with warning text
- [ ] Clicking "Cancel" dismisses dialog, stays on StatusScreen
- [ ] Clicking "Clear credentials" clears tokens and returns to auth form
- [ ] Closing the plugin window stops cleanly
- [ ] No persistent toast in Figma after closing plugin
  </action>
</task>

</tasks>
