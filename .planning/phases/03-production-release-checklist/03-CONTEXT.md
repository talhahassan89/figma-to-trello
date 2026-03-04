# Phase 3: Production Release Checklist - Context

**Gathered:** 2026-03-04
**Status:** Ready for planning

<domain>
## Phase Boundary

Validate the Figma to Trello extension is production-ready through comprehensive testing, prepare documentation, and establish a release strategy. This phase ensures the extension works reliably for end users and provides clear setup/troubleshooting guidance.

</domain>

<decisions>
## Implementation Decisions

### Release Scope
- Ship as private plugin initially (using existing enablePrivatePluginApi: true approach)
- Defer multi-platform support to v1.1 (already noted in PROJECT.md)
- Validate core workflow: auth → board selection → comment filtering → card creation
- All Phase 1 & 2 requirements must pass before release

### Testing & Validation
- Manual end-to-end testing in Figma Desktop with real Figma files and Trello accounts
- Test error paths: invalid credentials, network failures, API rate limits
- Verify persistence works across plugin restarts (token storage, board selection)
- Edge cases: empty pages, deleted comments, Trello list with many items

### Documentation
- README with quick-start: installation, credential setup, basic workflow
- Troubleshooting guide: common credential errors (PAT expired, Trello token invalid)
- Setup instructions: how to get Figma PAT and Trello API key/token (links already in plugin)

### Release Communication
- Version: 1.0.0 (initial release)
- Release notes: what's included, known limitations (see PROJECT.md Out of Scope)
- Distribution: Direct link sharing for beta testers, private plugin

### Claude's Discretion
- Exact test matrix and coverage
- Documentation tone and depth
- Beta feedback process
- Monitoring/analytics (if any)

</decisions>

<specifics>
## Specific Ideas

- Designer workflow should feel smooth and reliable — no unexpected errors
- Error messages should guide users to solutions (already improved in Phase 2)
- Release notes should mention this is MVP validation (v1.1 will expand platform support)

</specifics>

<code_context>
## Existing Code Insights

### Reusable Assets
- UI components ready: Header with connection status, auth form, board/list selectors, comment list, feedback screens
- API validation services: Figma PAT validation, Trello credentials validation
- Message bridge for cross-thread communication
- ClientStorage for token and board selection persistence

### Established Patterns
- Error handling with user-friendly messages (improved in Phase 2)
- Validation on input with visual feedback (spinner, checkmark, cross)
- Two-thread architecture (sandbox + UI iframe) is stable
- Theme-aware CSS using Figma color variables

### Integration Points
- Plugin runs in Figma Desktop via build-figma-plugin
- No external dependencies beyond bundled create-figma-plugin
- All code self-contained in ui.tsx + service modules

</code_context>

<deferred>
## Deferred Ideas

- Multi-platform support (Asana, Monday, MeisterTask) — Phase 2 investigation noted some APIs, but Trello MVP first
- Real-time sync between Figma and Trello — complex, validate MVP first
- AI-enhanced comment completion — noted in PROJECT.md, defer to v1.1
- Community plugin publication — evaluate after private release feedback

</deferred>

---

*Phase: 03-production-release-checklist*
*Context gathered: 2026-03-04*
