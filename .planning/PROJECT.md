# Figma to Trello Extension

## What This Is

A Figma extension that converts design review comments into trackable tasks in Trello (or similar task management platform). During design critiques and stakeholder reviews, designers quickly add contextual comments to components. After the call, they select those comments and create Trello cards with full context — turning scattered feedback into actionable work.

## Core Value

Quickly track scattered feedback from design reviews without losing context or recreating information from memory.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] Designer can run extension and see comments from current Figma page
- [ ] Designer can select which comments become tasks
- [ ] Designer can optionally add context/notes to comments before creating tasks
- [ ] Selected comments create tasks in Trello with: comment text, link, date, page name
- [ ] Designer can navigate to next page and repeat the workflow
- [ ] Team members can view tasks tagged with Figma comment source

### Out of Scope

- Multi-platform support (other than initial platform) — defer to v2
- Real-time sync between Figma and Trello
- AI-enhanced comment completion — defer to v2
- Comment threading or replies — focus on top-level comments only
- Bulk operations across multiple files

## Context

**The Pain Point:**
During design reviews and stakeholder calls, feedback comes fast. Designers make quick comments on components ("change color", "add more exploration") to remember context, but these scatter across the design file. After the call, it's hard to recall what was discussed, what was agreed, and what needs to be done. Notes exist, but they require manual transcription into task management systems.

**Use Cases:**

1. **Personal Tracking** (most common): Freelancer or designer gets feedback from stakeholders during review call. They make quick Figma comments during discussion, then after the call they review those comments and create Trello cards for UI fixes and explorations.

2. **Team-wide Tasks** (less common): Design lead or project lead is responsible for communicating with stakeholders. Creates tasks from comments for their team to execute. Team needs to see the original Figma comment for context.

**The Workflow:**
- Designer comments on components during call (brief, contextual, not polished)
- After call: Open Figma file, run extension on current page
- See list of comments on that page, select which become tasks
- Optionally add context/notes, then create Trello cards
- Navigate to next page and repeat
- Each task includes: comment text, direct link, date, page reference

## Constraints

- **Platform**: Start with one simple platform (Trello, MeisterTask, or Todo — whichever has simplest API)
- **Scope**: Page-scoped comments only (avoid overwhelming user with all-file view)
- **Comment types**: Top-level comments only (no nested replies)
- **Timeline**: MVP first, explore extensibility after validation

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Start with one platform | Simpler to ship, learn what works, then expand | — Pending |
| Page-scoped interaction | Keeps users focused, avoids information overload | — Pending |
| Post-call task creation | Allows presence in call, manual selection post-call reduces AI complexity | — Pending |
| Include page/link/date in task | Provides context for later work, enables traceability | — Pending |

---
*Last updated: 2026-02-25 after initialization*
