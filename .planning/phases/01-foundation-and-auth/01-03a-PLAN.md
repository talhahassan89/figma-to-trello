---
phase: 01-foundation-and-auth
plan: 03a
type: execute
wave: 3
depends_on: ["01-02"]
files_modified:
  - src/services/figmaApi.ts
autonomous: true

requirements:
  - AUTH-01

must_haves:
  truths:
    - "validateFigmaPat(pat) function exists and is exported"
    - "Function calls GET https://api.figma.com/v1/me with X-Figma-Token header"
    - "Returns {valid: true, name: string} on HTTP 200"
    - "Returns {valid: false, error: string} on HTTP 401 or network error"
    - "Includes retry logic with exponential backoff (max 3 retries)"
    - "Timeout is 10 seconds per request"
  artifacts:
    - path: "src/services/figmaApi.ts"
      provides: "Figma API validation service with retry logic"
      exports: ["validateFigmaPat"]
      min_lines: 40

---

<objective>
Create the Figma API validation service. This service validates Figma Personal Access Tokens by calling the Figma REST API and provides clear success/error feedback with retry logic for network resilience.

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
  <name>Task 1: Implement Figma API validation service with retry logic</name>
  <files>src/services/figmaApi.ts</files>
  <action>
Create src/services/figmaApi.ts with validateFigmaPat function.

Requirements:
- Export function: validateFigmaPat(pat: string) -> Promise<{valid: boolean, name?: string, error?: string}>
- Call GET https://api.figma.com/v1/me with header: X-Figma-Token: {pat}
- On 200: return {valid: true, name: response.name}
- On 401/403: return {valid: false, error: "Invalid token"}
- On network error: return {valid: false, error: "Network error - check connection"}
- Retry logic: exponential backoff, max 3 retries, 1s → 2s → 4s
- Timeout: 10 seconds per request
  </action>
</task>

<task type="verify">
  <name>Task 2: Verify API calls and error handling</name>
  <action>
- [ ] validateFigmaPat is exported from src/services/figmaApi.ts
- [ ] Function signature matches: (pat: string) => Promise<{valid: boolean, ...}>
- [ ] GET call to https://api.figma.com/v1/me with X-Figma-Token header
- [ ] 200 response returns {valid: true, name}
- [ ] 401 response returns {valid: false, error: "Invalid token"}
- [ ] Network error returns {valid: false, error: "Network error..."}
- [ ] Retry logic present: 3 retries with exponential backoff
- [ ] Timeout: 10 seconds per attempt
  </action>
</task>

</tasks>
