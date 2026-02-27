# Phase 2: Comment-to-Card Workflow - Context

**Gathered:** 2026-02-27
**Status:** Ready for planning

<domain>
## Phase Boundary

Designer opens the plugin on a Figma page, selects a Trello board and list destination, sees comments from that page only, selects which comments to convert to cards, optionally adds notes to each, and creates all selected cards in bulk with full context (comment text, notes, Figma link, creation date, page name).

</domain>

<decisions>
## Implementation Decisions

### Comment Display & Layout
- Display comments as an **individual list** (not grouped by component)
- Show per comment: author & timestamp, component/page context, full comment text
- List layout: **compact** (one-line per comment with essential info)
- Sorting: **chronological (newest first)**
- Filter capability: **filter by author** to show only specific team member comments
- No deep Figma canvas interaction (clicking comment doesn't highlight/navigate)
- Include **Select All / Clear All** buttons for quick selection management
- Display **selection indicators**: "X of Y selected" and "Y total comments"

### Selection & Multi-Select
- Users **can add notes to each selected comment**
- Note input: **inline note field (visible always)** below selected comments
- Note behavior: notes are **discarded if comment is unselected** (no persistence on uncheck)
- Note length: **no character limit**

### Board & List Selection
- Board/list selection happens **as step 1 (before comment selection)**
- UI: **two dropdowns** (Board → List) — select board first, then list from that board
- Board list: show **all boards** (complete list of all accessible boards)
- Memory: **remember and pre-select last selected board/list** on next plugin open

### Empty & Error States
- Empty state (no comments on page): **friendly message + tips** ("No comments on this page. Add comments in Figma to export them.")
- Progress during card creation: **progress bar** showing "Creating cards: X of Y complete"
- Card creation failure: **show error message + Retry button** (allow retry without re-selecting)
- Success confirmation: **link to Trello board** + **option to create more cards** from other comments
- Error detail level: **simple user-friendly messages** (no API error details)
- Loading comments: **skeleton loaders** (placeholder rows that animate while loading)
- Fetch/permission errors: **clear error message with troubleshooting** (e.g., "Couldn't load comments - check your Figma PAT is valid")

### Claude's Discretion
- Scrolling behavior for long comment lists (infinite scroll vs pagination)
- Exact skeleton loader visual design
- Loading indicator appearance and animation
- Specific copy/wording for messages and buttons
- Color scheme and visual styling for selection states
- Spacing and typography details

</decisions>

<specifics>
## Specific Ideas

No specific product references or interaction patterns mentioned. The user prefers a straightforward, clean workflow: destination first, then select comments, add notes, create cards.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 02-comment-to-card-workflow*
*Context gathered: 2026-02-27*
