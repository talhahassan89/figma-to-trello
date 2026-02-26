---
phase: 01-foundation-and-auth
plan: 04a
type: execute
wave: 4
depends_on: ["01-03c"]
files_modified:
  - src/components/Header.tsx
  - src/components/App.tsx
autonomous: true

requirements:
  - AUTH-03

must_haves:
  truths:
    - "Persistent header with status badges is visible in every plugin state (auth form, authenticated, etc.)"
    - "Header shows Figma and Trello status badges"
    - "Figma badge shows ✓ Connected (green) when authenticated, ✗ Disconnected (red) when not"
    - "Trello badge shows ✓ Connected (green) when authenticated, ✗ Disconnected (red) when not"
    - "Clicking on a Connected badge triggers re-authentication for that service"
    - "Clicking on a Disconnected badge triggers authentication for that service"
    - "Header is always visible above the main content area"
  artifacts:
    - path: "src/components/Header.tsx"
      provides: "Persistent header component with Figma and Trello status badges"
      exports: ["Header"]
      min_lines: 60
    - path: "src/components/App.tsx"
      provides: "Updated root: includes Header as wrapper around all views"
      min_lines: 80

---

<objective>
Build the persistent status header with clickable Figma and Trello service badges that appear in every plugin state. This establishes the design pattern for Phase 2 where badges will be present throughout the app.

Purpose: AUTH-03 — users need a quick visual status indicator for both connected services. Clicking badges allows quick re-authentication without navigating through the auth form.

Output: A persistent header at the top of every plugin screen showing real-time connection status for both Figma and Trello.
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
@.planning/phases/01-foundation-and-auth/01-03c-SUMMARY.md
</context>

<tasks>

<task type="auto">
  <name>Task 1: Build persistent Header component with status badges</name>
  <files>src/components/Header.tsx</files>
  <action>
Create src/components/Header.tsx — the persistent header with status badges.

Header shows:
- Figma badge: displays ✓ Connected (green) or ✗ Disconnected (red)
- Trello badge: displays ✓ Connected (green) or ✗ Disconnected (red)
- Clickable: clicking either badge triggers a callback for re-authentication
- Always visible: rendered at the top of every plugin view

Interface:
```typescript
interface HeaderProps {
  figmaConnected: boolean
  trelloConnected: boolean
  onFigmaClick: () => void
  onTrelloClick: () => void
}
```

The badges should be simple, clear, and clickable (cursor: pointer on hover).
  </action>
</task>

<task type="auto">
  <name>Task 2: Update App component to wrap views with Header</name>
  <files>src/components/App.tsx</files>
  <action>
Update src/components/App.tsx to:
- Wrap all content (AuthSetup, StatusScreen, etc.) with the Header component
- Pass authState as props to Header to determine connection status:
  - figmaConnected: true if authState is AUTHENTICATED, false otherwise
  - trelloConnected: true if authState is AUTHENTICATED, false otherwise
- Implement onFigmaClick and onTrelloClick handlers to trigger re-authentication

The goal: Header is visible above every screen, not just the auth form.
  </action>
</task>

<task type="verify">
  <name>Task 3: Verify header appears in all states</name>
  <action>
- [ ] npm run build succeeds
- [ ] Plugin opens to auth form: Header visible at top with ✗ Disconnected badges for both services
- [ ] Enter valid credentials and save: Header visible with ✓ Connected badges for both services
- [ ] Clicking Figma badge: triggers re-auth flow for Figma
- [ ] Clicking Trello badge: triggers re-auth flow for Trello
- [ ] Header persists when switching between views
  </action>
</task>

</tasks>
