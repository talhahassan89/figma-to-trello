# Feature Research

**Domain:** Figma plugin with external task management integration (Figma-to-Trello comment-to-task workflow)
**Researched:** 2026-02-25
**Confidence:** HIGH

## Feature Landscape

### Table Stakes (Users Expect These)

Features users assume exist. Missing these = product feels incomplete.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| OAuth / token-based authentication to external service | Every integration plugin requires this; users cannot use the plugin without connecting their account | MEDIUM | Figma requires a backend server for OAuth redirect; `figma.clientStorage` stores the token locally per user/plugin (5MB limit, not synced across users). PKCE recommended. No secrets can be safely bundled in plugin code — server is mandatory. |
| List comments from current Figma page | Core workflow starts here; users expect to see what's on screen | LOW | Figma Plugin API exposes `figma.comments` — scope to current page. Top-level comments only is sufficient for MVP. |
| Select which comments become tasks | Users need control; not every comment warrants a card | LOW | Multi-select UI with checkboxes; must clearly show comment text and author. |
| One-click task/card creation in external service | The primary action; must feel instant | MEDIUM | Calls Trello API (or equivalent) with card title, description, source link, date. Needs loading state and clear success/failure feedback. |
| Task includes source link back to Figma comment | Without this, context is lost the moment the card is created | LOW | Figma comment deeplinks are stable. Include page name, file name, comment date, comment author. |
| Clear error states (auth failure, API failure, empty state) | Users need to know when something goes wrong and why | LOW | Four states required: loading, empty (no comments), success, error. Error messages must be human-readable, not raw API errors. |
| Persistent authentication (stay logged in) | Re-authenticating on every plugin open is a deal-breaker | LOW | Store access token in `figma.clientStorage`. Validate token on plugin open with a lightweight API call. |
| Page-scoped view (not whole-file dump) | Showing all comments from an entire Figma file is overwhelming; page-scoping matches mental model | LOW | Filter comments to `figma.currentPage`. Let user navigate pages natively and re-run. |
| Disconnect / logout from external account | Users change accounts, orgs, or need to reset auth | LOW | Clear token from `figma.clientStorage`. No server-side revocation needed for MVP. |

### Differentiators (Competitive Advantage)

Features that set the product apart. Not required, but valuable.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Add context/notes to a comment before creating the task | Raw Figma comments are brief and contextless ("change color", "needs exploration"); annotating before export makes the card actually useful downstream | LOW | Simple text field per selected comment. Notes appended to the card description after the comment text. This is the core UX differentiator vs. raw automation tools like Zapier. |
| Visual indication of which comments have already been exported | Prevents duplicate cards across sessions; shows progress | MEDIUM | Store exported comment IDs in `figma.clientStorage` (or document plugin data). Show "already exported" badge. Must handle edge case where card was deleted in Trello. |
| Destination selector (choose Trello board/list) | Teams have multiple boards; sending everything to a default list creates noise | MEDIUM | Fetch boards and lists from Trello API on auth. Dropdown in plugin UI. Persist last-used destination. |
| Comment author shown in task metadata | Useful for team workflows: clarifies whose feedback it was | LOW | Already available in Figma comment API. Include in card description as part of the structured metadata block. |
| Batch create (create all selected in one action) | Speed; reduces friction for post-review flow with 10+ comments | LOW | Loop through selections client-side; show per-item progress or a summary on completion. Trello API handles individual card creation — batch is a UI concern, not API. |
| Structured card description format | Consistent, scannable format that teams can filter and search | LOW | Template: comment text, then a separator, then metadata block (Source: [Figma link] \| Page: X \| Date: Y \| Commenter: Z \| Notes: ...). Makes cards immediately parseable. |

### Anti-Features (Commonly Requested, Often Problematic)

Features that seem good but create problems.

| Feature | Why Requested | Why Problematic | Alternative |
|---------|---------------|-----------------|-------------|
| Real-time sync between Figma comments and Trello | "Automatically keep everything in sync" sounds appealing | Requires webhooks, a persistent backend, conflict resolution logic, and significantly increases scope. Trello Power-Up for Figma was deprecated in April 2024 partly due to maintenance burden. Sync state is a full product, not a feature. | Post-call, manual export flow. Users run the plugin when they want to create tasks. No sync needed. |
| AI-enhanced comment completion / summarization | "Make the notes smarter automatically" | Adds LLM API dependency, latency, cost, privacy concerns (sending client content to OpenAI), and introduces failure modes. Increases scope significantly. For MVP, manual annotation is faster and more reliable. | Manual notes field. Designer writes the context they know best. Defer AI to v2 after workflow is validated. |
| Multi-file / cross-file comment aggregation | "Show me all comments across all my files" | Figma API rate limits, performance issues, cognitive overload for the user, and breaks the page-scoped mental model that makes the tool fast. | Stay page-scoped. User navigates to each page and runs the plugin. This is already how Figma itself surfaces comments. |
| Two-way sync (update Trello card status back into Figma) | "Mark comment resolved when card is done" | Requires polling or webhooks, additional auth scopes, and creates a dependency on Trello's state model. Resolving Figma comments programmatically can confuse users who use native Figma comments for other purposes. | Designer manually resolves comments in Figma. Keep directionality simple: Figma → Trello only. |
| Comment threading / reply chains | "Include the full conversation context" | Reply threads add significant parsing complexity and can inflate card descriptions to the point of unreadability. MVP addresses top-level design review comments, not discussion threads. | Top-level comment only with the notes field for added context. Designer curates what goes in. |
| Bulk operations across multiple Figma files simultaneously | "Process all my review files at once" | Each file requires its own API context, dramatically increases complexity, and is rarely the actual workflow. Post-review export happens per session per file. | Per-file workflow with page navigation. Matches how designers naturally work through a review. |
| Full task management inside Figma (Kanban, status tracking) | "Manage everything without leaving Figma" | Builds a product that competes with Trello itself. Feature overlap creates confusion about what tool owns the task. Figma is the design environment; Trello is the task manager. | Create the card in Trello with full context, then let Trello own the task lifecycle. Plugin's job ends at creation. |

## Feature Dependencies

```
[OAuth Authentication]
    └──required by──> [Comment Listing]
                          └──required by──> [Comment Selection]
                                                └──required by──> [Task Creation]
                                                                      └──required by──> [Export History Tracking]

[Destination Selector (board/list)]
    └──requires──> [OAuth Authentication]
    └──enhances──> [Task Creation]

[Add Notes to Comment]
    └──enhances──> [Task Creation]
    └──requires──> [Comment Selection]

[Export History Tracking]
    └──requires──> [Task Creation]
    └──enhances──> [Comment Selection] (shows already-exported badge)

[Logout / Disconnect]
    └──requires──> [OAuth Authentication]
    └──conflicts with ongoing──> [Comment Listing] (must clear state on logout)
```

### Dependency Notes

- **OAuth Authentication is the root dependency:** Nothing works without a valid Trello auth token. Must be the first screen users see if not authenticated.
- **Comment Listing requires auth:** The Trello token is needed before the plugin can proceed, but comment listing itself only uses the Figma Plugin API (no Trello call). Auth gates the whole flow.
- **Export History Tracking requires Task Creation to have occurred:** You can only mark a comment as "already exported" after at least one export. Store exported comment IDs in `figma.clientStorage` after successful Trello card creation.
- **Destination Selector enhances Task Creation:** Without it, cards land in a hardcoded default. With it, cards land in the right board. This is a v1.x differentiator.
- **Add Notes enhances Task Creation quality but is not technically required:** Cards can be created with just the comment text. Notes field makes them significantly more useful.
- **Logout conflicts with active state:** On logout, clear token, clear any cached board/list selection, reset to the auth screen. Do not retain comment selection state.

## MVP Definition

### Launch With (v1)

Minimum viable product — what's needed to validate the concept.

- [ ] OAuth authentication to Trello (with persistent token storage via `figma.clientStorage`) — without this the plugin cannot function at all
- [ ] List top-level comments from current Figma page — this is the core data the whole workflow depends on
- [ ] Select which comments to export (multi-select) — users need control; auto-selecting all would create noise
- [ ] Add optional notes/context per selected comment — this is the key UX differentiator that makes cards usable; raw comments alone are often too terse
- [ ] Create Trello cards for selected comments with structured description (comment text, Figma deeplink, page name, date, author, notes) — the primary output; must include source context or the card is useless
- [ ] Success/error/loading states for all async operations — users need feedback; silent failures kill trust
- [ ] Logout / disconnect account — necessary for account switching and error recovery
- [ ] Empty state when page has no comments — obvious but often forgotten; prevents a confusing blank UI

### Add After Validation (v1.x)

Features to add once core workflow is working and users confirm the tool is useful.

- [ ] Destination selector (choose Trello board and list) — trigger: users report cards landing in wrong place or asking "how do I choose the board?"
- [ ] Export history tracking (badge already-exported comments) — trigger: users report creating duplicate cards
- [ ] Comment author display in the plugin UI — trigger: team-workflow users (not just solo designers) report needing to attribute feedback
- [ ] Persist last-used board/list selection — trigger: users complain about re-selecting the same destination every session

### Future Consideration (v2+)

Features to defer until product-market fit is established.

- [ ] Multi-platform support (Linear, Jira, Asana, Notion) — defer until single-platform workflow is validated and user demand for alternatives is confirmed
- [ ] AI-enhanced comment summarization — defer until manual annotation workflow proves insufficient at scale
- [ ] Resolved-comment filtering (hide comments already resolved in Figma) — defer; adds Figma API complexity; manually skipping resolved comments is acceptable in v1
- [ ] Zapier / Make webhook integration — defer; useful for power users but not the core audience (solo designers and small teams)
- [ ] Screenshot/frame thumbnail attached to Trello card — defer; adds significant complexity (Figma exportAsync, base64 upload to Trello) but high value for richer context

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---------|------------|---------------------|----------|
| OAuth authentication (Trello) | HIGH | MEDIUM | P1 |
| List page comments | HIGH | LOW | P1 |
| Select comments | HIGH | LOW | P1 |
| Add notes per comment | HIGH | LOW | P1 |
| Create Trello cards with structured description | HIGH | MEDIUM | P1 |
| Loading / error / success / empty states | HIGH | LOW | P1 |
| Logout / disconnect | MEDIUM | LOW | P1 |
| Destination selector (board + list) | HIGH | MEDIUM | P2 |
| Export history / duplicate prevention | MEDIUM | MEDIUM | P2 |
| Comment author display | MEDIUM | LOW | P2 |
| Persist last-used destination | MEDIUM | LOW | P2 |
| Frame thumbnail on Trello card | MEDIUM | HIGH | P3 |
| Multi-platform support | HIGH | HIGH | P3 |
| AI comment summarization | MEDIUM | HIGH | P3 |
| Resolved-comment filtering | LOW | MEDIUM | P3 |

**Priority key:**
- P1: Must have for launch
- P2: Should have, add when possible
- P3: Nice to have, future consideration

## Competitor Feature Analysis

| Feature | Commentful (Hypermatic) | Linear Plugin | Trello Power-Up (deprecated) | Our Approach |
|---------|------------------------|---------------|-------------------------------|--------------|
| Auth to external service | No (Figma-only) | OAuth to Linear | OAuth to Trello | OAuth to Trello with `figma.clientStorage` token persistence |
| Comment listing | Full Figma comment access, Kanban view | Not comment-focused | Embed Figma in Trello cards | Page-scoped top-level comments only |
| Select comments for export | Manual todo creation | N/A | N/A | Multi-select checkboxes |
| Add context before export | Internal task notes | N/A | N/A | Per-comment notes field (key differentiator) |
| Create task in external tool | Slack/Zapier/Make notifications only (no direct task creation) | Create Linear issues directly from Figma | Embed Figma design in Trello card | Create Trello card with full context from Figma comment |
| Source link back to Figma | Yes (internal) | Yes (Figma deeplink in Linear issue) | Live embed (design, not comment) | Yes (Figma comment deeplink in card description) |
| Export history tracking | Resolved status in Kanban | Issue status sync | N/A | Track exported comment IDs locally (v1.x) |
| Real-time sync | Yes (bidirectional for clients) | Yes (status sync) | Was live embed | Deliberately excluded — export-only |
| External client access | Yes (review links, no Figma account needed) | No | No | Not in scope |
| Page-scoped view | No (all comments, file-wide) | No | No | Yes — core design decision |

## Integration Options

### Trello API (v1 target)
- **Auth:** OAuth 1.0a. Token-based after initial auth. Must use a backend server for the OAuth callback redirect (Figma plugin sandboxing prevents handling OAuth redirects in-plugin).
- **Key endpoints used:** `GET /boards` (list user boards), `GET /boards/{id}/lists` (list columns), `POST /cards` (create card with name, desc, idList)
- **Card description:** Supports plain text and basic markdown. Structured metadata block fits well.
- **Rate limits:** 100 requests per 10 seconds per token. Not a concern for this use case.
- **Deprecation risk:** Trello Power-Up was deprecated April 2024, but the Trello REST API itself remains fully supported. Cards created via API persist normally.

### Other Integration Candidates (v2+)
- **Linear:** Well-documented plugin SDK with first-party Figma integration already existing. Would require separate plugin manifest or forked version. Linear skews engineering/startup teams.
- **Asana:** Official Figma widget for Asana exists. REST API is well-documented. Target audience overlaps with agency/studio workflows.
- **Jira:** Atlassian has deep Figma integration but targets enterprise. Adds complexity with workspace/project hierarchy. Not ideal for MVP audience (freelancers, small teams).
- **Notion:** Live embed of Figma supported natively. API available but Notion database structure varies per team setup. High complexity for consistent card creation.

## Sources

- [Figma Product Integrations](https://www.figma.com/product-integrations/) — official Figma integration directory
- [Commentful by Hypermatic](https://www.hypermatic.com/commentful/) — closest competitor: comment-to-task workflow inside Figma, no external task tool integration
- [Linear Figma Integration](https://linear.app/integrations/figma) — example of deep plugin-to-task-tool integration with issue creation
- [Trello and Figma — Figma Learn](https://help.figma.com/hc/en-us/articles/360039828394-Trello-and-Figma) — official Trello/Figma integration docs (Power-Up deprecated April 2024)
- [OAuth with Plugins — Figma Developer Docs](https://developers.figma.com/docs/plugins/oauth-with-plugins/) — auth architecture requirement (server required)
- [figma.clientStorage API](https://www.figma.com/plugin-docs/api/figma-clientStorage/) — local storage for tokens, 5MB limit, user+plugin scoped
- [How to make next-level Figma plugins: auth, routing, storage](https://evilmartians.com/chronicles/how-to-make-next-level-figma-plugins-auth-routing-storage-and-more) — implementation patterns
- [Figma and Trello Integration via Make](https://www.make.com/en/integrations/figma/trello) — confirms existing demand for comment-to-card automation
- [Asana Figma Integration](https://asana.com/apps/figma) — comparable external integration with sticky-to-task workflow
- [Jira and Figma — Figma Learn](https://help.figma.com/hc/en-us/articles/360039827834-Jira-and-Figma) — enterprise reference for feature scope comparison
- [Creating Tasks in ClickUp from Figma Comments — Make Community](https://community.make.com/t/creating-tasks-in-clickup-from-figma-comments/22318) — confirms manual automation via Make as current workaround (validates this plugin's value)
- [Convert comment/thread to task — Figma Forum](https://forum.figma.com/suggest-a-feature-11/convert-comment-thread-to-task-15839) — user demand signal for native comment-to-task
- [Automate design workflows with Zapier and Figma](https://help.figma.com/hc/en-us/articles/35108701485591-Automate-design-workflows-with-Zapier-and-Figma) — Zapier as existing but high-friction alternative

---
*Feature research for: Figma plugin with external task management integration (comment-to-Trello workflow)*
*Researched: 2026-02-25*
