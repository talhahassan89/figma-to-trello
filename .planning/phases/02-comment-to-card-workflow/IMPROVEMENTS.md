# Phase 2: Improvements & Refinements

Identified during testing. Address before Phase 2 completion or defer to Phase 3.

## Critical Issues

### 1. Comments Don't Update When Page Changes
**Impact:** Medium - UX issue but doesn't block core workflow
**Symptom:** User switches pages in Figma, but plugin still shows comments from previous page
**Location:** `initCommentSelectStep()` in ui.tsx
**Fix:** Listen for Figma page change events and re-fetch comments when page changes
**Effort:** Low (add event listener + re-fetch logic)
**Priority:** High (core feature - should reflect current page)

## Error Messages & UX

### 2. Card Creation Error Message Too Generic
**Impact:** Low - but affects user troubleshooting
**Current message:** "Couldn't create cards — check your Trello connection and try again."
**Better message:** "Couldn't create cards — check your Trello API Key and Token and try again."
**Reason:** User needs to know specifically what credentials to verify
**Location:** ErrorScreen component message, or handleCreateCards error handler
**Effort:** Low (1-line change)
**Priority:** Medium (polish)

## Testing Coverage

### 3. Missing Test: Page Switch During Workflow
**Gap:** No test for switching pages and verifying comments update
**Should test:**
- Load comments for Page A
- Switch to Page B in Figma
- Comments should update to Page B's comments
- Verify Select All/Clear All and filtering still work

---

## Summary

| Item | Priority | Effort | Status |
|------|----------|--------|--------|
| Comments don't update on page switch | High | Low | Pending |
| Error message too generic | Medium | Low | Pending |
| Page switch test coverage | High | Low | Pending |

