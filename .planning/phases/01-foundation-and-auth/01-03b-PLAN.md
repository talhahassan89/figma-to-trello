---
phase: 01-foundation-and-auth
plan: 03b
type: execute
wave: 3
depends_on: ["01-02"]
files_modified:
  - src/services/trelloApi.ts
autonomous: true

requirements:
  - AUTH-02

must_haves:
  truths:
    - "validateTrelloCredentials(key, token) function exists and is exported"
    - "Function calls GET https://api.trello.com/1/members/me with key and token query params"
    - "Returns {valid: true, name: string} on HTTP 200"
    - "Returns {valid: false, error: string} on HTTP 401 or network error"
    - "Includes retry logic with exponential backoff (max 3 retries)"
    - "Timeout is 10 seconds per request"
  artifacts:
    - path: "src/services/trelloApi.ts"
      provides: "Trello API validation service with retry logic"
      exports: ["validateTrelloCredentials"]
      min_lines: 40

---

<objective>
Create the Trello API validation service. This service validates Trello API keys and user tokens by calling the Trello REST API and provides clear success/error feedback with retry logic for network resilience.

Purpose: Core authentication service for the auth form. Must handle network failures gracefully and provide meaningful error messages.
Output: A reusable validation function that auth form can call on blur.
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
@.planning/phases/01-foundation-and-auth/01-02-SUMMARY.md
</context>

<tasks>

<task type="auto">
  <name>Task 1: Implement Trello API validation service with retry logic</name>
  <files>src/services/trelloApi.ts</files>
  <action>
Create src/services/trelloApi.ts with validateTrelloCredentials function.

Requirements:
- Export function: validateTrelloCredentials(key: string, token: string) -> Promise<{valid: boolean, name?: string, error?: string}>
- Call GET https://api.trello.com/1/members/me?key={key}&token={token}
- On 200: return {valid: true, name: response.fullName || response.username}
- On 401/403: return {valid: false, error: "Invalid credentials"}
- On network error: return {valid: false, error: "Network error - check connection"}
- Retry logic: exponential backoff, max 3 retries, 1s → 2s → 4s
- Timeout: 10 seconds per request
  </action>
</task>

<task type="verify">
  <name>Task 2: Verify API calls and error handling</name>
  <action>
- [ ] validateTrelloCredentials is exported from src/services/trelloApi.ts
- [ ] Function signature matches: (key: string, token: string) => Promise<{valid: boolean, ...}>
- [ ] GET call to https://api.trello.com/1/members/me with key and token query params
- [ ] 200 response returns {valid: true, name}
- [ ] 401 response returns {valid: false, error: "Invalid credentials"}
- [ ] Network error returns {valid: false, error: "Network error..."}
- [ ] Retry logic present: 3 retries with exponential backoff
- [ ] Timeout: 10 seconds per attempt
  </action>
</task>

</tasks>
