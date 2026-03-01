# Phase 2: Atomic Testing Breakdown

## Current Status
✅ Plugin loads without errors
✅ Phase 1 auth system intact
⏳ Phase 2 workflow: Untested in parts, blocked on comment fetch

---

## Test Sequence (Execute in Order)

### 🧪 Test 1: Phase 1 Auth Flow Still Works
**Objective:** Verify Phase 1 auth system unchanged
- Open plugin
- Verify you see auth form OR board/list screen (if authenticated)
- Try entering new credentials (Figma PAT, Trello key/token)
- Verify TOKENS_SAVED message sent and credentials stored
- Close and reopen plugin - credentials should persist

**Acceptance:** Auth form renders, credentials save/load, no errors

---

### 🧪 Test 2: Board & List Selection UI
**Objective:** Verify board/list dropdowns populate and selection works
- Start authenticated
- Verify "Board" dropdown appears and shows list of boards
- Select a board
- Verify "List" dropdown appears and shows lists for that board
- Select a list
- Verify "Continue" button becomes enabled
- Click Continue

**Acceptance:** Dropdowns populate, selection works, UI responsive

---

### 🧪 Test 3: Initial Comment Fetch Attempt
**Objective:** Identify where comment fetching breaks
- After clicking Continue in Test 2
- Open browser DevTools → Console tab
- Watch for skeleton rows to appear
- **Check console for errors:**
  - Network tab: Is Figma API call being made?
  - Console: Any fetch errors, timeouts, 401/429 responses?
  - Is getComments() being called at all?

**Acceptance:** Identify exact error or confirm API call succeeds

**If skeleton rows hang 10+ minutes:**
- Figma file might have no comments → Create test file with 2-3 obvious comments
- Figma PAT might be invalid → Generate fresh PAT
- Network timeout → Check internet connection
- Figma API down → Check https://status.figma.com

---

### 🧪 Test 4: Comment List Display
**Objective:** Once comment fetch works, verify UI displays correctly
- After Test 3 succeeds, comments should appear
- Verify comment list shows:
  - Comment text
  - Author handle
  - Timestamp (relative: "5 minutes ago", "yesterday", etc.)
  - Node/component name (e.g., "Login Screen")
- Verify selection counter shows (e.g., "0 of 3 selected")
- Verify "Select All" and "Clear All" buttons visible

**Acceptance:** Comment list renders with all fields, counter works

---

### 🧪 Test 5: Comment Selection & Notes
**Objective:** Verify checkbox selection and inline notes work
- In comment list, click checkbox next to a comment
- Verify checkbox toggles
- Verify "X of Y selected" counter updates
- **For selected comment:** Verify textarea appears below it for notes
- Type some notes in textarea
- Uncheck the comment
- Verify textarea disappears (not just hidden)
- Check another comment
- Verify its textarea appears
- Verify "Select All" button checks all comments
- Verify "Clear All" button unchecks all comments

**Acceptance:** Selection toggles, notes textarea appears/disappears, counter accurate

---

### 🧪 Test 6: Author Filter
**Objective:** Verify comment filtering by author works
- In comment list, look for "Filter by author" input
- Type partial author name (e.g., "jon" if you have a comment from "jonathan")
- Verify comment list filters to show only that author's comments
- Clear filter
- Verify all comments reappear

**Acceptance:** Filter works bidirectionally

---

### 🧪 Test 7: Create Single Card (Minimal)
**Objective:** Test one card creation to verify integration
- Select exactly 1 comment (no notes for now)
- Click "Create Card"
- Watch for progress screen showing "1 of 1"
- Wait for success screen
- Verify success screen shows:
  - ✅ Card created message
  - Link to Trello board
  - Card title (should be comment text or first 79 chars)

**Acceptance:** Card created in Trello, success screen displays

---

### 🧪 Test 8: Verify Card in Trello
**Objective:** Confirm card actually exists with correct content
- From success screen, click the Trello board link
- Search for the card by its title
- Verify card contains:
  - Comment text in description
  - Source block with page name, author, date, Figma link
  - No notes (since Test 7 didn't add any)

**Acceptance:** Card exists in Trello with correct content

---

### 🧪 Test 9: Create Card With Notes
**Objective:** Verify notes field works end-to-end
- Select 1 comment
- Add notes: "This needs design review"
- Click "Create Card"
- Wait for success
- Go to Trello and find the card
- Verify description includes:
  - Original comment text
  - "Notes:" section with your notes
  - Source block

**Acceptance:** Notes appear in card description

---

### 🧪 Test 10: Bulk Create Multiple Cards
**Objective:** Test multiple card creation flow
- Select 3 comments (with different note text for each)
- Click "Create Card"
- Watch progress screen advance from "1 of 3" → "2 of 3" → "3 of 3"
- Success screen should show all 3 cards with links
- Go to Trello and verify all 3 cards created with correct content

**Acceptance:** Multiple cards created sequentially, progress tracked

---

### 🧪 Test 11: "Create More Cards" Flow
**Objective:** Verify you can create more without re-authenticating
- From success screen, click "Create more cards" (or back button)
- Verify you're back at comment list
- Verify board/list are still selected (pre-populated)
- Verify comments are still in view (no re-fetch needed)
- Select different comments
- Create another batch

**Acceptance:** Board/list pre-selected, comments cached, smooth re-entry

---

### 🧪 Test 12: Error Handling - Invalid Board/List
**Objective:** Test error when board/list deleted or access lost
- (Pre-condition: Have access to delete a board temporarily)
- Select a board/list
- Continue to comment selection
- Delete or remove access to that board in Trello
- Try to create a card
- Verify error screen appears with user-friendly message
- Click "Retry" button
- Should attempt again (and fail again, but show error handling works)

**Acceptance:** Error screen shows, retry button available

---

### 🧪 Test 13: Error Handling - No Comments on Page
**Objective:** Test when current Figma page has no comments
- Switch to a different page in Figma that has no comments
- Open/reopen plugin
- Select board/list
- Click Continue
- Verify empty state message appears (not error, just "No comments on this page")
- Verify message is helpful (e.g., "Add comments in Figma to export them")

**Acceptance:** Graceful empty state, not confusing error

---

### 🧪 Test 14: Plugin Persistence
**Objective:** Verify data survives plugin close/reopen
- Complete workflow up to success screen
- Close plugin completely
- Reopen plugin (same file)
- Verify board/list are still selected from before
- Create more cards to confirm selection persisted

**Acceptance:** Board/list selection survives close/reopen

---

### 🧪 Test 15: Token Expiration Handling
**Objective:** Test what happens if Figma PAT expires mid-workflow
- Get to comment list (comments loaded successfully)
- Invalidate your Figma PAT (e.g., regenerate it or wait for expiration)
- Try to create a card (will make another Figma API call internally if needed)
- Verify error message indicates auth issue (not vague network error)
- Verify you can fix it by going back and re-entering credentials

**Acceptance:** Auth errors caught and reported clearly

---

## Summary: Testable Phases

| Phase | Tests | Focus | Goal |
|-------|-------|-------|------|
| **A: UI & UX** | 1-2 | Auth, board/list selection | Basic navigation works |
| **B: Comment Fetch** | 3 | Figma API, error identification | Comments load without hanging |
| **C: Display & Selection** | 4-6 | Comment rendering, filtering | Users can see and select comments |
| **D: Card Creation** | 7-11 | Trello API, bulk ops | Cards created with correct content |
| **E: Error & Edge Cases** | 12-15 | Error states, persistence | Graceful failures, no data loss |

---

## Execution Strategy

**Run sequentially.** Each test depends on previous ones.

**Blocker handling:** If any test fails, pause Phase 2 and file a bug:
- Describe what you expected vs. what happened
- Share console errors and network details
- We'll create a fix-phase to address it

**Success criteria:** All 15 tests pass before Phase 2 completion.

---

*Last updated: 2026-03-01*
*Phase 2 Status: Ready to execute atomic tests*
