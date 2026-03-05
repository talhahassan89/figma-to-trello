# Roadmap: Figma to Trello Extension

## Overview

Two phases deliver the full v1 workflow. Phase 1 establishes the architectural scaffold and secure credential management — this must be correct before any feature work begins. Phase 2 builds the end-to-end comment selection and card creation workflow on that foundation. Both phases together produce a shippable plugin that converts design review comments into Trello cards with full context.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [x] **Phase 1: Foundation and Auth** - Scaffold the two-thread architecture, register the plugin, implement credential storage and auth UI with onboarding guidance
- [x] **Phase 2: Comment-to-Card Workflow** - Fetch page-scoped comments, multi-select for export, create Trello cards with full context including board/list selection
- [x] **Phase 3: Production Release Checklist** - Validate extension through comprehensive E2E testing, prepare documentation, and establish release strategy

## Phase Details

### Phase 1: Foundation and Auth
**Goal**: Designer can configure and authenticate the plugin so it is ready to access Figma comments and create Trello cards
**Depends on**: Nothing (first phase)
**Requirements**: AUTH-01, AUTH-02, AUTH-03, AUTH-04, UX-01, UX-02
**Success Criteria** (what must be TRUE):
  1. Designer can open the plugin and see a setup screen that explains how to get a Figma PAT (with a link to Figma settings) and how to get a Trello API key and user token (with a link to Trello auth URL)
  2. Designer can enter a Figma PAT and Trello key/token, and the plugin validates and stores them so they persist across plugin restarts
  3. Designer can see their current auth status (which services are connected and which are not) at a glance within the plugin UI
  4. Designer can log out and have all stored credentials securely cleared, returning the plugin to the unauthenticated state
**Plans**: 6 plans (broken into smaller focused units)

Plans:
- [x] 01-01-PLAN.md — Plugin registration, project scaffold, build pipeline verification (COMPLETE)
- [x] 01-02-PLAN.md — Typed message bridge, clientStorage round-trip, CORS prototype test (COMPLETE)
- [x] 01-03a-PLAN.md — Figma API validation service with retry logic (COMPLETE)
- [x] 01-03b-PLAN.md — Trello API validation service with retry logic (COMPLETE)
- [x] 01-03c-PLAN.md — AuthSetup form, useAuth state machine, App root component (COMPLETE)
- [x] 01-04a-PLAN.md — Persistent status header with service badges (COMPLETE)
- [x] 01-04b-PLAN.md — StatusScreen, logout confirmation, plugin shutdown (COMPLETE)

### Phase 2: Comment-to-Card Workflow
**Goal**: Designer can fetch comments from the current Figma page, select which ones become tasks, add context, and create Trello cards with full traceability
**Depends on**: Phase 1
**Requirements**: COMMENT-01, COMMENT-02, COMMENT-03, COMMENT-04, COMMENT-05, TASK-01, TASK-02, TASK-03, TASK-04, TASK-05, UX-03
**Success Criteria** (what must be TRUE):
  1. Designer can run the plugin on any Figma page and see only the comments from that page (not the whole file), including each comment's text, component name, author, and timestamp
  2. Designer can select any combination of comments using checkboxes and optionally add notes to each selected comment before exporting
  3. Designer can choose which Trello board and list the cards land in, with both populated dynamically from their actual Trello account
  4. Designer can create Trello cards for all selected comments in one action, with each card containing: comment text, any added notes, a direct Figma link, creation date, and page name
  5. Designer sees a success confirmation with a link to each created card, or a clear error message with a retry option if creation fails — and loading/empty states are shown during all async operations
**Plans**: 5 plans

Plans:
- [x] 02-01-PLAN.md — Message bridge types (FigmaComment, TrelloBoard) and sandbox handlers for page-scoped comment filtering, board selection persistence (COMPLETE)
- [x] 02-02-PLAN.md — API service extensions: getComments, getBoards, getLists, createCard, buildCardDescription, buildFigmaDeeplink, buildCardName (COMPLETE)
- [x] 02-03-PLAN.md — UI components: BoardSelector (cascading dropdowns), CommentItem (checkbox + note textarea), CommentList (skeleton loader, filter, select-all, create button) (COMPLETE)
- [x] 02-04-PLAN.md — Feedback screen components: ProgressScreen (spinner + progress bar), SuccessScreen (full/partial/all-failed states, OPEN_URL routing), ErrorScreen (retry + back) (COMPLETE)
- [x] 02-05-PLAN.md — ui.tsx integration: Phase 2 workflow wired into AUTHENTICATED state, all orchestration functions, message handlers, workflowStep state machine (COMPLETE)

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Foundation and Auth | 6/6 | Complete | 2026-02-27 |
| 2. Comment-to-Card Workflow | 5/5 | Complete | 2026-03-02 |
| 3. Production Release Checklist | 6/6 | Complete | 2026-03-05 |

## v1 Release Status

All phases complete. v1.0.0 release ready for beta testing and distribution.

### Phase 3: Production Release Checklist

**Goal**: Validate the Figma to Trello extension is production-ready through comprehensive testing, prepare documentation, and establish a release strategy. This ensures the extension works reliably for end users and provides clear setup/troubleshooting guidance.

**Depends on**: Phase 2

**Requirements**: All Phase 1 & 2 requirements must pass verification (AUTH-01 through UX-03)

**Success Criteria** (what must be TRUE):
  1. All 17 v1 requirements verified working end-to-end in Figma Desktop with real credentials
  2. All three known gaps from IMPROVEMENTS.md fixed and verified
  3. Manual E2E test matrix (49 scenarios across 6 test suites) all passing
  4. README with clear installation instructions (manifest import for non-developers) and troubleshooting guide
  5. Release notes documenting v1.0.0 scope and known limitations
  6. Plugin built and packaged for distribution as private plugin
  7. Git tagged with v1.0.0 release

**Plans**: 6 plans

Plans:
- [x] 03-01-PLAN.md — Fix page-change refresh (comments update when switching pages) (COMPLETE)
- [x] 03-02-PLAN.md — Improve error messages (Trello credentials, Figma PAT clarity) (COMPLETE)
- [x] 03-03-PLAN.md — Build with fixes and verify plugin loads in Figma Desktop (COMPLETE)
- [x] 03-04-PLAN.md — Execute comprehensive manual E2E test matrix (49 scenarios) (COMPLETE)
- [x] 03-05-PLAN.md — Create README.md and RELEASE-NOTES.md documentation (COMPLETE)
- [x] 03-06-PLAN.md — Package release, tag v1.0.0, prepare for distribution (COMPLETE)

---

## Wave Structure

Phases are executed as sequential waves for optimal parallelization:

**Phase 3 Wave Structure:**
- Wave 1 (Parallel): 03-01, 03-02 — Fix page-change and error messages (COMPLETE)
- Wave 2: 03-03 — Build and verify in Figma Desktop (COMPLETE)
- Wave 3: 03-04 — Manual E2E test matrix (COMPLETE — all 49 scenarios passed)
- Wave 4: 03-05 — Documentation (README, release notes) (COMPLETE — 143-line README, 107-line RELEASE-NOTES with Trello token workaround)
- Wave 5: 03-06 — Package, tag, distribution prep (COMPLETE — v1.0.0 package, SECURITY.md, DISTRIBUTION.md, git tag v1.0.0)

---

## Known Refinements for v1.1

Based on IMPROVEMENTS.md and feedback from Phase 3 testing:
- Multi-platform support (Asana, MeisterTask, Monday)
- Export history and duplicate prevention
- Community plugin publication (migrate from private distribution)
- Advanced filtering and bulk operations

