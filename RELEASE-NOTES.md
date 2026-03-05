# Figma to Trello — v1.0.0

**Release Date:** March 5, 2026

## Summary

First official release of the Figma to Trello plugin. Converts design review comments into Trello cards automatically, preserving full context (comment text, author, timestamp, Figma deep link, page name, and optional user notes).

## What's Included

- **Figma Personal Access Token (PAT) authentication** with real-time validation
- **Trello API key and token authentication** with validation
- **Page-scoped comment viewing** — only unresolved, top-level comments from the current Figma page (file-level comments excluded by design)
- **Multi-select comments** with the ability to add optional notes to each comment
- **Dynamic board and list selection** — choose your destination Trello board and list from your account
- **Sequential card creation** with live progress feedback
- **Full card content:** comment text, your notes, direct Figma component link, page name, creation date, and author name
- **Success confirmation** with direct links to each created card and a link to the destination board
- **Persistent credentials and board selection** across plugin sessions
- **Retry handling** for partial failures during card creation
- **Page-change refresh** — comments update automatically when you switch pages in Figma
- **Credential-specific error messages** guiding you to the right fix (Figma PAT vs. Trello token)

## Verified Requirements

All 17 v1 requirements have been verified as working in end-to-end testing on Figma Desktop:

- [x] **AUTH-01:** User can enter and validate Figma PAT
- [x] **AUTH-02:** User can enter and validate Trello API key and token
- [x] **AUTH-03:** User can view current auth status
- [x] **AUTH-04:** User can log out and clear stored credentials
- [x] **COMMENT-01:** User can fetch and view page-only comments
- [x] **COMMENT-02:** User can view comment context (component, author, timestamp)
- [x] **COMMENT-03:** User can multi-select comments
- [x] **COMMENT-04:** User can add optional notes per comment
- [x] **COMMENT-05:** Loading and error states shown during comment fetch
- [x] **TASK-01:** User can select Trello board dynamically
- [x] **TASK-02:** User can select Trello list dynamically
- [x] **TASK-03:** Cards include comment text, notes, Figma link, date, page name
- [x] **TASK-04:** User sees success confirmation with card links
- [x] **TASK-05:** User sees clear error messages with retry option
- [x] **UX-01:** Guidance for obtaining Figma PAT (link in plugin)
- [x] **UX-02:** Guidance for obtaining Trello token (link in plugin)
- [x] **UX-03:** Page-scoped comments only (no all-file comments)

## Known Limitations

These are intentional design choices in v1.0.0. Most are planned for future releases.

- **Comments do not sync in real time** — This is an export-on-demand workflow, not real-time sync. If someone adds a comment while you have the plugin open, you need to refresh to see it.
- **No export history** — The plugin doesn't track which comments you've already exported. If you run the workflow twice on the same page, you might create duplicate cards.
- **Trello only** — v1.0.0 supports Trello. Multi-platform support (Asana, MeisterTask, Monday.com) is planned for v1.1.
- **Private plugin distribution only** — The plugin is distributed as a development plugin that you import yourself, not through Figma's Community marketplace.
- **File-level comments excluded** — Comments not anchored to a specific component are intentionally hidden to keep the focus narrow.
- **Single file at a time** — The plugin exports comments from one Figma file at a time. Bulk multi-file export is not supported.

## Installation

For detailed installation instructions, including how to import the development plugin, see [README.md](README.md).

## Known Issues & Workarounds

### Trello Token Access (Note for Users)

**Issue:** The link to the Trello token authorization page in the plugin header may display "App not found" error. This appears to be a temporary issue with Atlassian's redirect system.

**Workaround:** You can still get your Trello token by:
1. Going directly to https://trello.com/power-ups/admin in your browser
2. Finding your Power-Up and copying the API Key
3. Visiting the Trello authorization page manually by constructing the URL: `https://trello.com/1/authorize?expiration=never&name=Figma to Trello&scope=read,write&response_type=token&key=YOUR_API_KEY`
4. Replace `YOUR_API_KEY` with your actual API key from step 2
5. Copy the resulting token and paste it into the plugin

Alternatively, search for "Figma to Trello" in your Trello Power-Ups settings and authorize from there.

**Status:** We've reported this to Atlassian and will update this note once the link is restored. This does not affect core functionality — users can still generate tokens via manual steps.

## Bug Reports and Feedback

Found a bug or have a feature request? Here's how to report it:

- **Open an issue** on GitHub (link to be provided)
- **Include:** The exact steps to reproduce, the error message you saw, your Figma Desktop version (Figma menu → About Figma), and your operating system

Your feedback is valuable and will help shape v1.1.

## What's Next: v1.1 Roadmap

We're planning v1.1 with:

- **Multi-platform support:** Asana, MeisterTask, and Monday.com in addition to Trello
- **Export history:** Track which comments have been exported to prevent duplicate card creation
- **Advanced filtering:** Filter by author, date, or custom tags
- **Bulk operations:** Select/deselect multiple comments at once
- **Community plugin publication:** Distribute through Figma's Community marketplace (removes manual import requirement)
- **UI polish:** Keyboard shortcuts, dark mode, comment search

No firm release date yet. We'll validate v1.0.0 with beta testers and plan v1.1 based on feedback.

## Getting Started

1. Follow the installation instructions in [README.md](README.md)
2. Get your Figma PAT and Trello credentials (steps in README.md)
3. Open the plugin and select your destination board and list
4. Start converting comments into tracked tasks

Thank you for being an early adopter. Your feedback helps us build the right product.
