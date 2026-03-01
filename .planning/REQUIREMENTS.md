# Requirements: Figma to Trello Extension

**Defined:** 2026-02-25
**Core Value:** Quickly track scattered feedback from design reviews without losing context or recreating information from memory.

## v1 Requirements

Requirements for initial release. Each maps to roadmap phases.

### Authentication & Setup

- [ ] **AUTH-01**: User can enter and validate Figma personal access token (PAT) in plugin UI
- [ ] **AUTH-02**: User can enter and validate Trello API key and user token in plugin UI
- [ ] **AUTH-03**: User can view current auth status (logged in / logged out)
- [ ] **AUTH-04**: User can log out and securely clear stored credentials

### Comment Management

- [x] **COMMENT-01**: User can fetch and view comments from current Figma page only
- [x] **COMMENT-02**: User can view comment context (component name, author, timestamp)
- [x] **COMMENT-03**: User can multi-select which comments to convert to tasks
- [x] **COMMENT-04**: User can add optional notes/context to each comment before export
- [x] **COMMENT-05**: Plugin shows loading and error states during comment fetch

### Task Creation & Export

- [x] **TASK-01**: User can select destination Trello board dynamically
- [x] **TASK-02**: User can select destination list (within selected board) dynamically
- [x] **TASK-03**: User can create Trello card with: comment text + user notes + Figma link + creation date + page name
- [x] **TASK-04**: User receives success confirmation after task creation with link to Trello card
- [x] **TASK-05**: User receives clear error messages if task creation fails (with retry option)

### User Experience

- [ ] **UX-01**: Plugin displays guidance for obtaining Figma PAT (link to Figma settings)
- [ ] **UX-02**: Plugin displays guidance for obtaining Trello token (link to Trello auth URL)
- [x] **UX-03**: Page navigation does not show all-file comments (page-scoped only, as designed)

## v2 Requirements

Deferred to future release. Tracked but not in current roadmap.

### Export History & Tracking

- **HISTORY-01**: Plugin tracks which comments have been exported (prevents duplicate card creation)
- **HISTORY-02**: User can view export history within plugin
- **HISTORY-03**: User can clear export history

### Enhanced Attribution

- **ATTR-01**: Exported Trello card includes comment author name
- **ATTR-02**: User can view which team member made each comment

### Destinations & Multi-Platform

- **DEST-01**: Support for MeisterTask as alternate destination
- **DEST-02**: Support for Asana as alternate destination
- **DEST-03**: Extensible platform selector (easy to add more destinations)

### Automation & Workflows

- **AUTO-01**: Emoji tagging mode (mark comments with ⭐, export all tagged)
- **AUTO-01**: Auto-persist last-used board/list (faster repeat exports)
- **AUTO-03**: Bulk comment operations (tag/select/deselect multiple at once)

## Out of Scope

Explicitly excluded from initial release and future.

| Feature | Reason |
|---------|--------|
| Real-time sync between Figma and Trello | Maintenance burden, complexity (Trello Power-Up deprecated for this reason). Export-on-demand is the right scope. |
| AI summarization/rewriting of comments | Privacy concerns, LLM dependency, adds failure modes. Let designers control their own task descriptions. |
| Comment threading or nested replies | Focus on top-level comments only. Threads add UI complexity without core value. |
| Two-way sync (update Figma from Trello) | Out of scope for MVP. One-direction (Figma → Trello) is the validated workflow. |
| Multi-file aggregation | Cognitive overload (hundreds of comments at once), Figma API rate limits (5 req/min). Export one page/file at a time. |
| Full task management inside Figma | Would duplicate Trello UI. Figma is the review surface, Trello is the task surface. |
| OAuth server infrastructure | Not needed for MVP personal-use plugin. PAT + token paste avoids backend complexity. |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| AUTH-01 | Phase 1 | Pending |
| AUTH-02 | Phase 1 | Pending |
| AUTH-03 | Phase 1 | Pending |
| AUTH-04 | Phase 1 | Pending |
| UX-01 | Phase 1 | Pending |
| UX-02 | Phase 1 | Pending |
| COMMENT-01 | Phase 2 | Complete (02-01) |
| COMMENT-02 | Phase 2 | Complete (02-01) |
| COMMENT-03 | Phase 2 | Complete (02-03) |
| COMMENT-04 | Phase 2 | Complete (02-03) |
| COMMENT-05 | Phase 2 | Complete |
| TASK-01 | Phase 2 | Complete |
| TASK-02 | Phase 2 | Complete |
| TASK-03 | Phase 2 | Complete |
| TASK-04 | Phase 2 | Complete |
| TASK-05 | Phase 2 | Complete |
| UX-03 | Phase 2 | Complete (02-01) |

**Coverage:**
- v1 requirements: 17 total
- Mapped to phases: 17
- Unmapped: 0 ✓

---
*Requirements defined: 2026-02-25*
*Last updated: 2026-02-28 after 02-03 completion (COMMENT-03, COMMENT-04 marked complete)*
