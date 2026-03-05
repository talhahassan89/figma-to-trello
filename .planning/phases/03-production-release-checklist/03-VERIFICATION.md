---
phase: 03-production-release-checklist
verified: 2026-03-04T15:30:00Z
status: passed
score: 10/10 verification checks passed
re_verification: false
---

# Phase 3: Production Release Checklist — Plan Verification Report

**Phase Goal:** Validate the Figma to Trello extension is production-ready through comprehensive testing, prepare documentation, and establish a release strategy. This ensures the extension works reliably for end users and provides clear setup/troubleshooting guidance.

**Verified:** 2026-03-04
**Status:** All checks passed. Plans are well-structured and ready for execution.

---

## Verification Summary

### 1. Frontmatter Validity — PASSED

All six plans have complete, valid frontmatter:

| Plan | Phase | Type | Wave | Autonomous | Depends On | Files Modified |
|------|-------|------|------|-----------|------------|-----------------|
| 03-01 | 03-production-release-checklist | execute | 1 | true | [] | src/ui.tsx, src/code.ts |
| 03-02 | 03-production-release-checklist | execute | 1 | true | [] | src/ui.tsx |
| 03-03 | 03-production-release-checklist | execute | 2 | true | [03-01, 03-02] | build/main.js, build/ui.html, manifest.json |
| 03-04 | 03-production-release-checklist | execute | 3 | **false** | [03-03] | [] |
| 03-05 | 03-production-release-checklist | execute | 4 | true | [03-04] | README.md, RELEASE-NOTES.md |
| 03-06 | 03-production-release-checklist | execute | 5 | true | [03-04, 03-05] | manifest.json, build/*, README.md, RELEASE-NOTES.md |

**Assessment:** PASSED — All required fields present, correctly typed.

**Note:** 03-04 correctly marked `autonomous: false` because it requires manual human E2E testing in Figma Desktop with real credentials.

---

### 2. Task Specificity and Actionability — PASSED

#### 03-01: Page-Change Refresh Fix
- Task 1 (auto): Add PAGE_CHANGED handler to window.onmessage in src/ui.tsx
  - **Specificity:** HIGH — explicit instruction to add case for 'PAGE_CHANGED' messages
  - **Verification:** grep for PAGE_CHANGED in src/ui.tsx
  - **Addresses:** IMPROVEMENTS.md Gap #1 (comments don't refresh on page change)

- Task 2 (auto): Build and verify plugin compiles cleanly
  - **Specificity:** HIGH — run npm run build, verify no errors, check build artifact sizes
  - **Verification:** File existence and size checks

#### 03-02: Error Message Improvements
- Task 1 (auto): Update Trello card creation error message
  - **Specificity:** HIGH — exact message change documented
  - **Current:** "Couldn't create cards — check your Trello connection and try again."
  - **New:** "Couldn't create cards — check your Trello API Key and Token in Settings and try again."
  - **Addresses:** IMPROVEMENTS.md Gap #2

- Task 2 (auto): Update comment fetch error message for Figma PAT
  - **Specificity:** HIGH — exact message when authFailed: true
  - **New message:** Guides users to Figma PAT expiration/scope issues
  - **Addresses:** IMPROVEMENTS.md Gap #3

#### 03-03: Build and Verify in Figma Desktop
- Task 1 (auto): Run clean build with all Wave 1 fixes
  - **Specificity:** HIGH — npm run build, verify artifacts exist with correct sizes

- Task 2 (checkpoint:human-verify gate="blocking"): Load plugin in Figma Desktop
  - **Specificity:** HIGH — step-by-step instructions for importing via manifest
  - **Blocking:** Yes — plugin must load without crashes before proceeding to test matrix

#### 03-04: Manual E2E Test Matrix
- Task 1 (checkpoint:human-verify gate="blocking"): Execute comprehensive manual E2E test
  - **Specificity:** HIGH — references 03-RESEARCH.md test matrix
  - **Coverage:** 6 test suites, 49 scenarios, all 17 v1 requirements
  - **Critical scenarios marked:** T3-06 (page-change), T5-02 (Figma error), T5-03 (Trello error)
  - **Output:** TEST-RESULTS.md with pass/fail for all scenarios
  - **Blocking:** Yes — all tests must pass before v1.0.0 release gate

#### 03-05: Documentation Creation
- Task 1 (auto): Create README.md with installation and setup
  - **Specificity:** HIGH — detailed section structure provided:
    - What this plugin does (core value)
    - Prerequisites (Figma Desktop, PAT, Trello account)
    - Installation (manifest import steps — critical for non-developers)
    - Getting Figma PAT (with file_comments:read scope requirement explicitly mentioned)
    - Getting Trello API key/token
    - Basic workflow (5+ numbered steps)
    - Troubleshooting table (7 symptom/cause/solution rows)
    - Known limitations
  - **Minimum lines:** 100+
  - **Audience:** Non-technical designers

- Task 2 (auto): Create RELEASE-NOTES.md
  - **Specificity:** HIGH — document structure specified:
    - Header (v1.0.0, release date)
    - Summary
    - What's included (12 features listed)
    - Known limitations (6 items)
    - All 17 v1 requirements with checkmarks
    - Installation link reference
    - Bug report channel
    - v1.1 roadmap
  - **Minimum lines:** 30+

#### 03-06: Release Packaging
- Task 1 (auto): Update package.json version to 1.0.0
  - **Specificity:** HIGH — exact field change documented

- Task 2 (auto): Create release package directory
  - **Specificity:** HIGH — directory structure specified:
    - figma-to-trello-v1.0.0/
    - manifest.json, build/, README.md, RELEASE-NOTES.md
    - No source files, node_modules, or .planning/

- Task 3 (auto): Commit and create git tag
  - **Specificity:** HIGH — exact git commands provided:
    - git add package.json
    - git commit -m "chore: bump version to 1.0.0 for release"
    - git tag -a v1.0.0 -m "Figma to Trello v1.0.0 — production release..."

- Task 4 (auto): Create DISTRIBUTION.md
  - **Specificity:** HIGH — beta tester distribution instructions
  - **Options:** Git clone (for technical testers) vs. zip (for non-technical)
  - **Feedback channel guidance**

**Assessment:** PASSED — All tasks are specific, actionable, and have clear verification criteria.

---

### 3. Dependency Correctness — PASSED

Wave structure and dependencies are correctly ordered:

**Wave 1 (Parallel execution):**
- 03-01: Fix page-change refresh (no dependencies)
- 03-02: Improve error messages (no dependencies)
- Status: Can run in parallel

**Wave 2:**
- 03-03: Build with fixes (depends_on: [03-01, 03-02])
- Status: Must wait for both Wave 1 tasks

**Wave 3:**
- 03-04: E2E test matrix (depends_on: [03-03])
- Status: Must wait for build to complete
- Type: Human-verify (cannot continue until manual testing done)

**Wave 4:**
- 03-05: Documentation (depends_on: [03-04])
- Status: Must wait for E2E to confirm all tests pass
- Justification: README and release notes should document tested, confirmed behavior

**Wave 5:**
- 03-06: Package and tag (depends_on: [03-04, 03-05])
- Status: Waits for both E2E completion AND documentation completion
- Justification: Must include final documentation in release package

**Assessment:** PASSED — No circular dependencies. All dependencies correctly identify prerequisites. Wave ordering ensures fixes → build → test → docs → release.

---

### 4. IMPROVEMENTS.md Gap Coverage — PASSED

All three known gaps are explicitly addressed:

| Gap | IMPROVEMENTS.md Reference | Plan | Task | How Fixed |
|-----|---------------------------|------|------|-----------|
| #1: Comments don't refresh on page change | "Critical Issues" → Section 1 | 03-01 | Task 1 | Add PAGE_CHANGED handler to window.onmessage; re-fetch comments when page changes in comment-select workflow |
| #2: Card creation error too generic | "Error Messages & UX" → Section 2 | 03-02 | Task 1 | Change error message to specifically mention "Trello API Key and Token" |
| #3: Comment fetch error doesn't mention Figma PAT | "Error Messages & UX" → Section 3 | 03-02 | Task 2 | Add error message mentioning Figma PAT expiration/scope when authFailed: true |

**Verification in test matrix (03-04):**
- Gap #1: Test scenario T3-06 "Switch to different page while plugin open" — critical test
- Gap #2: Test scenario T5-03 "Revoke Trello token, try to create cards" — critical test
- Gap #3: Test scenario T5-02 "Revoke Figma PAT after board-select, try to fetch comments" — critical test

**Assessment:** PASSED — All three gaps are clearly addressed with specific fixes and verification scenarios.

---

### 5. Requirements Coverage — PASSED

03-04 declares all 17 v1 requirements in frontmatter:

```
requirements: [AUTH-01, AUTH-02, AUTH-03, AUTH-04, COMMENT-01, COMMENT-02, COMMENT-03, COMMENT-04, COMMENT-05, TASK-01, TASK-02, TASK-03, TASK-04, TASK-05, UX-01, UX-02, UX-03]
```

**Breakdown:**
- AUTH: 4 requirements (authentication)
- COMMENT: 5 requirements (comment management)
- TASK: 5 requirements (card creation)
- UX: 3 requirements (user experience)
- **Total:** 17 requirements ✓

**Mapping to original ROADMAP.md Phase 3:**
> "All Phase 1 & 2 requirements must pass verification (AUTH-01 through UX-03)"

**Assessment:** PASSED — All 17 requirements correctly listed in 03-04 frontmatter. This plan is the verification gate for the entire phase.

---

### 6. Manual E2E Test Matrix Coverage — PASSED

03-04 references comprehensive test matrix from 03-RESEARCH.md covering:

**Test Suite 1: First-Run Authentication** (10 scenarios)
- T1-01 through T1-10: Plugin open, link clicks, validation, persistence

**Test Suite 2: Board and List Selection** (5 scenarios)
- T2-01 through T2-05: Board selector, list selector, persistence

**Test Suite 3: Comment Fetching and Display** (9 scenarios)
- T3-01 through T3-09: Comment list, empty states, filtering, **T3-06 page-change refresh**

**Test Suite 4: Comment Selection and Card Creation** (10 scenarios)
- T4-01 through T4-10: Selection, notes, card creation, success screen, retry

**Test Suite 5: Error Paths and Edge Cases** (11 scenarios)
- T5-01 through T5-11: Credential revocation, network failures, logout, **T5-02 Figma PAT error**, **T5-03 Trello error**

**Test Suite 6: Persistence Across Restarts** (4 scenarios)
- T6-01 through T6-04: Credentials persist, board selection persists, Figma restart, multi-file persistence

**Total:** 49 test scenarios

**Pass Criteria for v1.0.0 Gate:**
- All 49 scenarios executed and pass
- All 17 v1 requirements verified as working
- All three IMPROVEMENTS.md gaps verified fixed
- No crashes or unhandled errors
- Build runs cleanly with npm run build

**Output Artifact:** TEST-RESULTS.md with filled-in test matrix (min 50 lines)

**Assessment:** PASSED — Test matrix is comprehensive and covers all user-visible workflows, error paths, and edge cases.

---

### 7. Documentation Task Quality — PASSED

#### README.md Requirements (03-05, Task 1)

**Expected sections:**
- [x] What this plugin does (core value, 1 paragraph)
- [x] Prerequisites (Figma Desktop, PAT, Trello account)
- [x] Installation (manifest import steps with clear instructions for non-developers)
- [x] Getting Figma PAT (step-by-step with explicit file_comments:read scope requirement)
- [x] Getting Trello API key/token (step-by-step)
- [x] Basic workflow (5+ numbered steps from user perspective)
- [x] Troubleshooting table (7 symptom/cause/solution rows) — covers:
  - "Invalid token" on Figma PAT
  - "Invalid credentials" on Trello
  - Couldn't fetch comments (Figma PAT mention)
  - Couldn't create cards (Trello API Key/Token mention)
  - Comments from previous page
  - No comments shown
  - Plugin not visible after import
- [x] Known limitations (v1.0.0 scope) — mentions:
  - No real-time sync
  - No export history
  - Trello only
  - Private plugin distribution
  - File-level comments excluded
- [x] Getting Help (GitHub Issues link)

**Audience:** Non-technical designers with no Figma plugin experience

**Minimum length:** 100+ lines

**Assessment:** PASSED — README structure aligns with 03-RESEARCH.md documentation architecture. All critical sections present.

#### RELEASE-NOTES.md Requirements (03-05, Task 2)

**Expected sections:**
- [x] Header: "Figma to Trello — v1.0.0 (Release Date: March 5, 2026)"
- [x] Summary: First official release, core value
- [x] What's Included (12 features listed):
  - Figma PAT authentication with validation
  - Trello credentials authentication with validation
  - Page-scoped comment viewing
  - Multi-select comments
  - Board/list selection
  - Sequential card creation with progress
  - Full card content
  - Success confirmation with links
  - Credential and board selection persistence
  - Retry handling
  - Page-change refresh (v1.0.0 fix)
  - Credential-specific error messages (v1.0.0 fix)
- [x] Known Limitations (6 items) referencing PROJECT.md and IMPROVEMENTS.md
- [x] Verified Requirements (all 17 with checkmarks):
  - AUTH-01 through AUTH-04
  - COMMENT-01 through COMMENT-05
  - TASK-01 through TASK-05
  - UX-01 through UX-03
- [x] Installation link to README
- [x] Bug Reports and Feedback channel
- [x] Roadmap: v1.1 planned features

**Minimum length:** 30+ lines

**Assessment:** PASSED — Release notes structure aligned with 03-RESEARCH.md. Includes all required information for beta testers.

---

### 8. Release Packaging Correctness — PASSED

03-06 tasks correctly structure v1.0.0 release:

**Task 1: Version Bump**
- Update package.json version field to "1.0.0"
- Verification: grep '"version"' package.json
- Purpose: Track version in git history

**Task 2: Package Directory Creation**
- Creates figma-to-trello-v1.0.0/ directory
- Contents: manifest.json, build/, README.md, RELEASE-NOTES.md
- Excludes: node_modules, src/, .planning/, .git, source files
- Verification: Directory structure check, file count

**Task 3: Git Commit and Tag**
- Commits package.json version change
- Creates annotated tag: `git tag -a v1.0.0 -m "..."`
- Verification: `git tag -l | grep v1.0.0`, git log confirmation
- Purpose: Mark v1.0.0 release in git history

**Task 4: Distribution Instructions**
- Creates DISTRIBUTION.md in project root (for developers, not beta testers)
- Two options: Git clone (for technical testers), zip (for non-technical)
- Includes: Sharing instructions, feedback channel setup, post-release guidance

**Distribution Model Validation:**
- Private plugin distribution via manifest.json import (correct for enablePrivatePluginApi: true)
- No Community listing (correct — would require removing enablePrivatePluginApi)
- Suitable for beta testers and personal use (correct — MVP validation release)

**Assessment:** PASSED — Release packaging is complete and correct.

---

### 9. Must-Haves Framework Derivation — PASSED

Each plan's must_haves correctly derives from phase context:

#### 03-01: Page-Change Refresh
**Truths (observable behaviors):**
- Plugin reflects current Figma page's comments when user switches pages
- PAGE_CHANGED event from sandbox is handled by UI comment-select workflow
- Comment list clears and reloads for the new page without stale data

**Artifacts:**
- src/ui.tsx: PAGE_CHANGED message handler
- src/code.ts: PAGE_CHANGED message already fired

**Key links:**
- src/code.ts → src/ui.tsx: PAGE_CHANGED message with pageId/pageName
- src/ui.tsx handler → initCommentSelectStep(): Re-fetch comments when in comment-select

**Assessment:** PASSED — Truths are observable, artifacts are concrete, links identify wiring requirements.

#### 03-02: Error Messages
**Truths:**
- When Trello card creation fails, error mentions API Key and Token
- When Figma comment fetch fails with auth error, error mentions Figma PAT
- Error messages guide users to correct credential verification step

**Artifacts:**
- src/ui.tsx: Enhanced error messages in handleCreateCards and initCommentSelectStep

**Key links:**
- handleCreateCards → ErrorScreen: creationError state with Trello-specific message
- initCommentSelectStep → commentsError state: authFailed flag triggers Figma PAT message

**Assessment:** PASSED — Truths are directly testable, artifacts identified, links capture credential-specific error flows.

#### 03-03: Build Verification
**Truths:**
- Final build artifacts exist and are valid
- Plugin loads in Figma Desktop without errors
- All three Wave 1 fixes are included in compiled build

**Artifacts:**
- build/main.js: Compiled sandbox thread (1-10KB)
- build/ui.html: Compiled UI (50-70KB)
- manifest.json: Points to correct build paths

**Key links:**
- manifest.json → build/main.js, build/ui.html: Entry point configuration

**Assessment:** PASSED — Truths are verifiable through artifact inspection and plugin behavior.

#### 03-04: E2E Test Verification
**Truths:**
- All 17 v1 requirements verified working end-to-end in Figma Desktop
- All error paths tested: invalid credentials, network failures, page changes
- Plugin persistence verified: credentials and board selection survive plugin restarts
- All three IMPROVEMENTS.md gaps verified fixed

**Artifacts:**
- TEST-RESULTS.md: Filled-in test matrix with pass/fail for 40+ scenarios

**Key links:**
- 03-RESEARCH.md test matrix → TEST-RESULTS.md: Each scenario executed and recorded

**Assessment:** PASSED — Truths directly map to test matrix coverage. Artifact clearly captures results.

#### 03-05: Documentation
**Truths:**
- README provides clear installation instructions for non-developers
- README covers quick-start workflow with screenshots or clear steps
- Troubleshooting guide addresses all known error scenarios
- Release notes document v1.0.0 deliverables and known limitations

**Artifacts:**
- README.md: 100+ lines with installation, setup, troubleshooting
- RELEASE-NOTES.md: 30+ lines with v1.0.0 scope and requirements

**Key links:**
- README Installation → manifest.json: Instructions for importing development plugin
- README Troubleshooting → IMPROVEMENTS.md: Known issues and resolutions reference

**Assessment:** PASSED — Truths are user-facing deliverables. Artifacts clearly capture documentation requirements.

#### 03-06: Release Packaging
**Truths:**
- Release package contains all necessary files for distribution
- Plugin can be imported from the distribution package
- Git repository tagged with v1.0.0 release
- Release notes and installation instructions available

**Artifacts:**
- figma-to-trello-v1.0.0/: Complete distribution package
- .git/refs/tags/v1.0.0: Git tag marking release
- package.json: Version field set to "1.0.0"

**Key links:**
- manifest.json → build/main.js, build/ui.html: Packaged plugin references build artifacts

**Assessment:** PASSED — Truths are distribution-focused. Artifacts clearly mark release in git history and package directory.

---

### 10. Wave Ordering and Logical Flow — PASSED

**Wave Sequence Analysis:**

**Wave 1 (Parallel fixes):** 03-01, 03-02
- Rationale: Both are source code changes (src/ui.tsx fixes) with no dependencies
- Both must complete before Wave 2 build
- Correct: Independent work can parallelize

**Wave 2 (Build integration):** 03-03
- Rationale: Must wait for both Wave 1 fixes to be merged into src/
- Rebuilds with all fixes included
- Correct: Cannot build with partial fixes

**Wave 3 (Testing):** 03-04
- Rationale: Must wait for Wave 2 build to load in Figma Desktop
- Comprehensive manual E2E test matrix on fixed code
- Human verification gate (blocking)
- Correct: Tests must run on final code, not interim versions

**Wave 4 (Documentation):** 03-05
- Rationale: Must wait for Wave 3 testing to confirm behavior
- README and release notes document tested behavior
- Autonomous: Can be written in parallel with testing, but released after
- Correct: Documentation reflects verified implementation

**Wave 5 (Packaging):** 03-06
- Rationale: Waits for Wave 3 (test confirmation) AND Wave 4 (final docs)
- Version bump, release package creation, git tag
- Marks final release in git history
- Correct: Release only happens after all testing and documentation complete

**Assessment:** PASSED — Wave ordering follows "fix → build → test → docs → release" pattern. Each wave logically depends on previous waves.

---

## No Issues Found

All 10 verification checks passed:

1. ✓ Frontmatter validity (all required fields present and correctly typed)
2. ✓ Task specificity (all tasks are actionable with clear verification criteria)
3. ✓ Dependency correctness (no circular dependencies, proper sequencing)
4. ✓ IMPROVEMENTS.md gap coverage (all 3 gaps explicitly addressed)
5. ✓ Requirements coverage (all 17 v1 requirements listed in 03-04)
6. ✓ Manual E2E test matrix presence (49 scenarios across 6 suites, all critical paths covered)
7. ✓ Documentation task quality (README and release notes structures align with research)
8. ✓ Release packaging correctness (version bump, package directory, git tag, distribution instructions)
9. ✓ Must-haves framework alignment (each plan's must_haves properly derive from phase context)
10. ✓ Wave ordering logic (fixes → build → test → docs → release makes logical sense)

---

## Readiness Assessment

**Plans are READY for execution.**

The Phase 3 planning is complete and well-structured. All plans:
- Have valid frontmatter with correct dependencies and wave assignments
- Contain specific, actionable tasks with clear verification criteria
- Address all known gaps from IMPROVEMENTS.md
- Include comprehensive E2E test matrix covering all 17 v1 requirements
- Provide detailed documentation requirements for non-technical audience
- Include complete release packaging procedures
- Follow logical wave sequencing (fix → build → test → docs → release)

**No rework needed. Ready to begin execution with 03-01 and 03-02 in Wave 1.**

---

_Verified: 2026-03-04T15:30:00Z_
_Verifier: Claude (gsd-plan-verifier)_
_Verification Method: Comprehensive frontmatter, dependency, task specificity, and coverage analysis_
