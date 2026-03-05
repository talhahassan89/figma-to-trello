// UI entry point — inline HTML/CSS/JS approach (proven working in Figma sandbox)
// External script tags are blocked; all logic must be compiled into ui.js by the bundler.
// The "component" pattern is implemented as plain TypeScript functions, not a framework.

import type { UIMessage, SandboxMessage, AuthState } from './types/messages'
import { validateFigmaPat } from './services/figmaApi'
import { validateTrelloCredentials } from './services/trelloApi'
import { renderHeader, getHeaderCSS, attachHeaderHandlers } from './components/Header'
import { getStatusScreenCSS } from './components/StatusScreen'
import type { EnrichedComment } from './types/figma'
import type { TrelloBoard, TrelloList } from './types/trello'
import { getComments } from './services/figmaApi'
import { getBoards, getLists, createCard, buildCardDescription, buildFigmaDeeplink, buildCardName } from './services/trelloApi'
import { renderBoardSelector, getBoardSelectorCSS, attachBoardSelectorHandlers } from './components/BoardSelector'
import { renderCommentList, getCommentListCSS, attachCommentListHandlers } from './components/CommentList'
import { renderProgressScreen, getProgressScreenCSS } from './components/ProgressScreen'
import { renderSuccessScreen, getSuccessScreenCSS, attachSuccessScreenHandlers } from './components/SuccessScreen'
import type { CreationResult } from './components/SuccessScreen'
import { renderErrorScreen, getErrorScreenCSS, attachErrorScreenHandlers } from './components/ErrorScreen'

// ---------------------------------------------------------------------------
// Message bridge helper
// ---------------------------------------------------------------------------

function sendToSandbox(msg: UIMessage) {
  parent.postMessage({ pluginMessage: msg }, '*')
}

// ---------------------------------------------------------------------------
// Auth state machine
// ---------------------------------------------------------------------------

interface StoredTokens {
  figmaPat: string
  trelloApiKey: string
  trelloToken: string
}

let authState: AuthState = 'LOADING'
let storedTokens: StoredTokens | null = null
let tokenInvalidError: string | undefined
let disconnectConfirmService: 'figma' | 'trello' | null = null

// ---------------------------------------------------------------------------
// Phase 2 workflow state
// ---------------------------------------------------------------------------

type WorkflowStep = 'board-select' | 'comment-select' | 'creating' | 'success' | 'error'

let workflowStep: WorkflowStep = 'board-select'

// Board/list selection
let boards: TrelloBoard[] = []
let boardsLoading = false
let boardsError = ''
let selectedBoardId = ''
let selectedBoardShortLink = ''    // For success screen board URL
let lists: TrelloList[] = []
let listsLoading = false
let listsError = ''
let selectedListId = ''

// File context (received from sandbox)
let fileKey = ''
let pageId = ''
let pageName = ''

// Comment loading
let comments: EnrichedComment[] = []
let commentsLoading = false
let commentsError = ''
let selectedCommentIds: Set<string> = new Set()
let commentNotes: Map<string, string> = new Map()
let authorFilter = ''
let isEditingFilter = false

// Card creation
let creationProgress = { done: 0, total: 0 }
let creationResults: CreationResult[] = []
let creationError = ''

// Staging variables: hold saved board/list from BOARD_SELECTION until boards have loaded
let savedBoardId: string | null = null
let savedListId: string | null = null

function saveTokens(figmaPat: string, trelloApiKey: string, trelloToken: string) {
  sendToSandbox({ type: 'SAVE_TOKENS', figmaPat, trelloApiKey, trelloToken })
}

function clearTokens() {
  sendToSandbox({ type: 'CLEAR_TOKENS' })
}

function handleBadgeClick(service: 'figma' | 'trello') {
  // When a badge is clicked, show confirmation dialog
  disconnectConfirmService = service
  render()
}

function confirmDisconnect() {
  // User confirmed disconnection — clear tokens and show auth form
  disconnectConfirmService = null
  clearTokens()
}

function cancelDisconnect() {
  // User cancelled disconnection — dismiss dialog
  disconnectConfirmService = null
  render()
}

function setAuthState(state: AuthState, tokens?: StoredTokens, error?: string) {
  authState = state
  storedTokens = tokens ?? null
  tokenInvalidError = error
  render()
}

// ---------------------------------------------------------------------------
// Validation state for each field
// ---------------------------------------------------------------------------

type FieldState = 'idle' | 'validating' | 'valid' | 'invalid'

let figmaPatValue = ''
let figmaPatState: FieldState = 'idle'
let figmaPatError = ''

let trelloKeyValue = ''
let trelloKeyState: FieldState = 'idle'
let trelloKeyError = ''

let trelloTokenValue = ''
let trelloTokenState: FieldState = 'idle'
let trelloTokenError = ''

let isSaving = false

// ---------------------------------------------------------------------------
// Styles (injected once)
// ---------------------------------------------------------------------------

const CSS = `
  * { box-sizing: border-box; margin: 0; padding: 0; }

  body {
    font-family: Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    font-size: 12px;
    color: var(--figma-color-text, #333);
    background: var(--figma-color-bg, #fff);
  }

  #app {
    padding: 16px 0;
    max-width: 360px;
  }

  /* Loading state */
  .loading {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 80px;
    color: var(--figma-color-text-secondary, #666);
  }

  /* Auth form */
  .auth-form { width: 100%; }

  .section {
    border: 1px solid var(--figma-color-border, #e5e5e5);
    border-radius: 6px;
    padding: 12px;
    margin-bottom: 12px;
  }

  .section-title {
    font-weight: 600;
    font-size: 13px;
    margin-bottom: 8px;
    color: var(--figma-color-text, #111);
  }

  .section-link {
    display: inline-block;
    font-size: 11px;
    color: #18a0fb;
    text-decoration: none;
    margin-bottom: 10px;
  }
  .section-link:hover { text-decoration: underline; }

  .inline-help-link {
    display: inline;
    font-size: 10px;
    color: #18a0fb;
    text-decoration: none;
    margin-left: 4px;
    font-weight: bold;
    cursor: pointer;
  }
  .inline-help-link:hover { text-decoration: underline; }

  /* Field wrapper */
  .field-wrap {
    position: relative;
    margin-top: 6px;
  }

  .field-label {
    font-size: 11px;
    color: var(--figma-color-text-secondary, #666);
    margin-bottom: 4px;
    display: block;
  }

  .field-input {
    width: 100%;
    height: 28px;
    padding: 0 28px 0 8px;
    border: 1px solid var(--figma-color-border, #d0d0d0);
    border-radius: 4px;
    font-size: 12px;
    font-family: inherit;
    background: var(--figma-color-bg, #fff);
    color: var(--figma-color-text, #333);
    outline: none;
    transition: border-color 0.15s;
  }
  .field-input:focus {
    border-color: #18a0fb;
  }
  .field-input.valid  { border-color: #1bc47d; }
  .field-input.invalid { border-color: #f24822; }

  /* Inline indicator (spinner / check / cross) inside field */
  .field-indicator {
    position: absolute;
    right: 7px;
    top: 50%;
    transform: translateY(-50%);
    font-size: 13px;
    line-height: 1;
    pointer-events: none;
  }

  @keyframes spin {
    from { transform: translateY(-50%) rotate(0deg); }
    to   { transform: translateY(-50%) rotate(360deg); }
  }
  .field-indicator.spinning {
    animation: spin 0.8s linear infinite;
    color: var(--figma-color-text-secondary, #888);
  }

  .field-error {
    font-size: 11px;
    color: #f24822;
    margin-top: 3px;
    min-height: 14px;
  }

  /* Error banner for TOKEN_INVALID */
  .error-banner {
    background: #fff3f0;
    border: 1px solid #f24822;
    border-radius: 4px;
    padding: 8px 10px;
    font-size: 11px;
    color: #f24822;
    margin-bottom: 12px;
  }

  /* Save button */
  .save-btn {
    width: 100%;
    height: 32px;
    border: none;
    border-radius: 6px;
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    font-family: inherit;
    transition: background 0.15s, opacity 0.15s;
  }
  .save-btn:enabled {
    background: #18a0fb;
    color: #fff;
  }
  .save-btn:enabled:hover { background: #0d8fe0; }
  .save-btn:disabled {
    background: var(--figma-color-bg-disabled, #e0e0e0);
    color: var(--figma-color-text-disabled, #999);
    cursor: not-allowed;
  }

  /* Logout confirmation dialog */
  .logout-dialog-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1000;
  }

  .logout-dialog {
    background: var(--figma-color-bg, #fff);
    border-radius: 8px;
    padding: 24px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    max-width: 320px;
    width: 90%;
  }

  .logout-dialog-title {
    font-size: 14px;
    font-weight: 600;
    color: var(--figma-color-text, #333);
    margin-bottom: 12px;
  }

  .logout-dialog-message {
    font-size: 12px;
    color: var(--figma-color-text-secondary, #666);
    line-height: 1.4;
    margin-bottom: 20px;
  }

  .logout-dialog-buttons {
    display: flex;
    gap: 8px;
    justify-content: flex-end;
  }

  .logout-dialog-btn {
    padding: 8px 16px;
    border-radius: 4px;
    border: none;
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
    font-family: inherit;
    transition: all 0.15s;
  }

  .logout-dialog-btn.cancel {
    background: var(--figma-color-bg-secondary, #f0f0f0);
    color: var(--figma-color-text, #333);
  }
  .logout-dialog-btn.cancel:hover {
    background: var(--figma-color-border, #e0e0e0);
  }

  .logout-dialog-btn.confirm {
    background: #f24822;
    color: #fff;
  }
  .logout-dialog-btn.confirm:hover {
    background: #d63a18;
  }

  ${getHeaderCSS()}
  ${getStatusScreenCSS()}
  ${getBoardSelectorCSS()}
  ${getCommentListCSS()}
  ${getProgressScreenCSS()}
  ${getSuccessScreenCSS()}
  ${getErrorScreenCSS()}
`

// ---------------------------------------------------------------------------
// Render helpers
// ---------------------------------------------------------------------------

function indicatorHTML(state: FieldState): string {
  if (state === 'validating') return '<span class="field-indicator spinning">⟳</span>'
  if (state === 'valid')      return '<span class="field-indicator" style="color:#1bc47d">✓</span>'
  if (state === 'invalid')    return '<span class="field-indicator" style="color:#f24822">✗</span>'
  return ''
}

function inputClass(state: FieldState): string {
  if (state === 'valid')   return 'field-input valid'
  if (state === 'invalid') return 'field-input invalid'
  return 'field-input'
}

function allValid(): boolean {
  return figmaPatState === 'valid' && trelloKeyState === 'valid' && trelloTokenState === 'valid'
}

// ---------------------------------------------------------------------------
// Phase 2 orchestration — board selection
// ---------------------------------------------------------------------------

async function initBoardSelectStep() {
  workflowStep = 'board-select'
  boardsLoading = true
  boardsError = ''
  boards = []
  selectedBoardId = ''
  selectedBoardShortLink = ''
  lists = []
  selectedListId = ''
  // Reset staging vars so a fresh entry always starts clean
  savedBoardId = null
  savedListId = null
  render()

  // Request file context and saved board selection in parallel
  sendToSandbox({ type: 'GET_FILE_CONTEXT' })
  sendToSandbox({ type: 'GET_BOARD_SELECTION' })

  // Fetch boards from Trello
  if (!storedTokens) return
  const result = await getBoards(storedTokens.trelloApiKey, storedTokens.trelloToken)
  boardsLoading = false
  if (result.ok) {
    boards = result.boards
    // Apply saved board/list if BOARD_SELECTION arrived while boards were loading
    if (savedBoardId) {
      const savedBoard = boards.find(b => b.id === savedBoardId)
      if (savedBoard) {
        await handleBoardChange(savedBoardId)
        if (savedListId) handleListChange(savedListId)
      }
    }
  } else {
    boardsError = result.error
  }
  render()
}

async function handleBoardChange(boardId: string) {
  selectedBoardId = boardId
  const board = boards.find(b => b.id === boardId)
  selectedBoardShortLink = board?.shortLink ?? ''
  selectedListId = ''
  listsLoading = true
  listsError = ''
  lists = []
  render()

  if (!storedTokens) return
  const result = await getLists(storedTokens.trelloApiKey, storedTokens.trelloToken, boardId)
  listsLoading = false
  if (result.ok) {
    lists = result.lists
  } else {
    listsError = result.error
  }
  render()
}

function handleListChange(listId: string) {
  selectedListId = listId
  render()
}

function handleContinueToComments() {
  if (!selectedBoardId || !selectedListId) return
  sendToSandbox({ type: 'SAVE_BOARD_SELECTION', boardId: selectedBoardId, listId: selectedListId })
  initCommentSelectStep()
}

// ---------------------------------------------------------------------------
// Phase 2 orchestration — comment loading
// ---------------------------------------------------------------------------

async function initCommentSelectStep() {
  workflowStep = 'comment-select'
  commentsLoading = true
  commentsError = ''
  comments = []
  selectedCommentIds = new Set()
  commentNotes = new Map()
  authorFilter = ''
  render()

  if (!storedTokens || !fileKey) {
    commentsError = "Couldn't load file context — try reloading the plugin."
    commentsLoading = false
    render()
    return
  }

  const result = await getComments(fileKey, storedTokens.figmaPat)
  if (!result.ok) {
    commentsLoading = false
    if (result.authFailed) {
      // Figma PAT expired or invalid — show error in comment list with refresh button
      commentsError = "Couldn't fetch comments — your Figma PAT may have expired or lacks file_comments:read permission. Click the Figma badge in the header to reconnect."
    } else {
      commentsError = result.error
    }
    render()
    return
  }

  // Send all raw comments to sandbox for page-scoping and node-name enrichment
  sendToSandbox({ type: 'FILTER_COMMENTS_FOR_PAGE', comments: result.data.comments })
  // commentsLoading stays true; resolved in PAGE_COMMENTS message handler
}

function handleToggleComment(id: string, selected: boolean) {
  if (selected) {
    selectedCommentIds.add(id)
  } else {
    selectedCommentIds.delete(id)
    commentNotes.delete(id)   // Notes discarded on uncheck (per CONTEXT.md)
  }
  render()
}

function handleNoteChange(id: string, note: string) {
  if (note) {
    commentNotes.set(id, note)
  } else {
    commentNotes.delete(id)
  }
  // Do not re-render on every keystroke — textarea retains its own value
  // Re-render only happens on step transitions
}

function handleAuthorFilterChange(value: string) {
  authorFilter = value
  isEditingFilter = true
  render()
}

function handleSelectAll() {
  // Select all comments currently visible after author filter
  const visible = authorFilter.trim()
    ? comments.filter(c => c.user.handle.toLowerCase().includes(authorFilter.trim().toLowerCase()))
    : comments
  visible.forEach(c => selectedCommentIds.add(c.id))
  render()
}

function handleClearAll() {
  selectedCommentIds = new Set()
  commentNotes = new Map()
  render()
}

function handleBackToBoards() {
  workflowStep = 'board-select'
  render()
}

// ---------------------------------------------------------------------------
// Phase 2 orchestration — card creation
// ---------------------------------------------------------------------------

async function handleCreateCards() {
  const selected = comments.filter(c => selectedCommentIds.has(c.id))
  if (selected.length === 0 || !storedTokens) return

  workflowStep = 'creating'
  creationProgress = { done: 0, total: selected.length }
  creationResults = []
  creationError = ''
  render()

  for (let i = 0; i < selected.length; i++) {
    const comment = selected[i]
    const nodeId = comment.client_meta?.node_id
    const deeplink = buildFigmaDeeplink(fileKey, nodeId)
    const note = commentNotes.get(comment.id)

    const desc = buildCardDescription({
      commentMessage: comment.message,
      notes: note,
      pageName,
      authorHandle: comment.user.handle,
      createdAt: comment.created_at,
      figmaDeeplink: deeplink,
    })

    const cardName = buildCardName(comment.message)

    const result = await createCard(
      storedTokens.trelloApiKey,
      storedTokens.trelloToken,
      selectedListId,
      { name: cardName, desc }
    )

    if (result.ok) {
      creationResults.push({
        commentId: comment.id,
        commentMessage: comment.message,
        cardUrl: result.card.shortUrl,
      })
    } else {
      creationResults.push({
        commentId: comment.id,
        commentMessage: comment.message,
        error: result.error,
      })
    }

    creationProgress.done = i + 1
    render()  // Update progress bar after each card
  }

  const anySucceeded = creationResults.some(r => r.cardUrl)
  const allFailed = !anySucceeded

  if (allFailed) {
    creationError = "Couldn't create cards — check your Trello API Key and Token in Settings and try again."
    workflowStep = 'error'
  } else {
    workflowStep = 'success'
  }
  render()
}

async function handleRetryFailed() {
  // Re-attempt only the failed results, preserving the succeeded ones
  const failed = creationResults.filter(r => r.error)
  const failedIds = new Set(failed.map(r => r.commentId))
  const failedComments = comments.filter(c => failedIds.has(c.id))

  if (failedComments.length === 0 || !storedTokens) return

  workflowStep = 'creating'
  creationProgress = { done: 0, total: failedComments.length }
  // Keep succeeded results; reset only the failed ones
  const succeededResults = creationResults.filter(r => r.cardUrl)
  creationResults = succeededResults
  render()

  for (let i = 0; i < failedComments.length; i++) {
    const comment = failedComments[i]
    const nodeId = comment.client_meta?.node_id
    const deeplink = buildFigmaDeeplink(fileKey, nodeId)
    const note = commentNotes.get(comment.id)

    const desc = buildCardDescription({
      commentMessage: comment.message,
      notes: note,
      pageName,
      authorHandle: comment.user.handle,
      createdAt: comment.created_at,
      figmaDeeplink: deeplink,
    })

    const cardName = buildCardName(comment.message)

    const result = await createCard(
      storedTokens.trelloApiKey,
      storedTokens.trelloToken,
      selectedListId,
      { name: cardName, desc }
    )

    if (result.ok) {
      creationResults.push({
        commentId: comment.id,
        commentMessage: comment.message,
        cardUrl: result.card.shortUrl,
      })
    } else {
      creationResults.push({
        commentId: comment.id,
        commentMessage: comment.message,
        error: result.error,
      })
    }

    creationProgress.done = i + 1
    render()
  }

  const anySucceeded = creationResults.some(r => r.cardUrl)
  workflowStep = anySucceeded ? 'success' : 'error'
  if (!anySucceeded) {
    creationError = "Couldn't create cards — check your Trello API Key and Token in Settings and try again."
  }
  render()
}

function handleCreateMore() {
  // Reset selection state but keep same board/list and already-loaded comments
  selectedCommentIds = new Set()
  commentNotes = new Map()
  creationResults = []
  creationError = ''
  authorFilter = ''
  workflowStep = 'comment-select'
  render()
}

function handleRetryComments() {
  initCommentSelectStep()
}

function handleErrorRetry() {
  handleCreateCards()
}

function handleErrorBack() {
  workflowStep = 'comment-select'
  render()
}

// ---------------------------------------------------------------------------
// Main render — replaces #app innerHTML
// ---------------------------------------------------------------------------

function render() {
  const app = document.getElementById('app')
  if (!app) return

  if (authState === 'LOADING') {
    app.innerHTML = '<div class="loading">Loading…</div>'
    return
  }

  // Determine connection status for header
  const figmaConnected = authState === 'AUTHENTICATED'
  const trelloConnected = authState === 'AUTHENTICATED'

  // Render header with badge click handlers
  const headerHTML = renderHeader({
    figmaConnected,
    trelloConnected,
    onFigmaClick: () => handleBadgeClick('figma'),
    onTrelloClick: () => handleBadgeClick('trello'),
  })

  if (authState === 'AUTHENTICATED') {
    // Re-render header for authenticated state
    const authenticatedHeaderHTML = renderHeader({
      figmaConnected: true,
      trelloConnected: true,
      onFigmaClick: () => handleBadgeClick('figma'),
      onTrelloClick: () => handleBadgeClick('trello'),
    })

    let workflowHTML = ''

    switch (workflowStep) {
      case 'board-select':
        workflowHTML = renderBoardSelector({
          boards,
          lists,
          selectedBoardId,
          selectedListId,
          boardsLoading,
          boardsError,
          listsLoading,
          listsError,
          onBoardChange: handleBoardChange,
          onListChange: handleListChange,
          onContinue: handleContinueToComments,
          onRetryBoards: () => initBoardSelectStep(),
        })
        break

      case 'comment-select':
        workflowHTML = renderCommentList({
          comments,
          selectedCommentIds,
          commentNotes,
          authorFilter,
          pageName,
          loading: commentsLoading,
          error: commentsError,
          onAuthorFilterChange: handleAuthorFilterChange,
          onToggleComment: handleToggleComment,
          onNoteChange: handleNoteChange,
          onSelectAll: handleSelectAll,
          onClearAll: handleClearAll,
          onCreateCards: () => handleCreateCards(),
          onBack: handleBackToBoards,
          onRetryLoad: handleRetryComments,
        })
        break

      case 'creating':
        workflowHTML = renderProgressScreen({
          done: creationProgress.done,
          total: creationProgress.total,
        })
        break

      case 'success':
        workflowHTML = renderSuccessScreen({
          results: creationResults,
          boardShortLink: selectedBoardShortLink,
          onCreateMore: handleCreateMore,
          onRetryFailed: () => handleRetryFailed(),
          onOpenUrl: (url) => sendToSandbox({ type: 'OPEN_URL', url }),
        })
        break

      case 'error':
        workflowHTML = renderErrorScreen({
          message: creationError,
          onRetry: handleErrorRetry,
          onBack: handleErrorBack,
        })
        break
    }

    const serviceName = disconnectConfirmService === 'figma' ? 'Figma' : 'Trello'
    const disconnectDialogHTML = disconnectConfirmService
      ? `
        <div class="logout-dialog-overlay">
          <div class="logout-dialog">
            <div class="logout-dialog-title">Disconnect ${serviceName}?</div>
            <div class="logout-dialog-message">
              This will remove your ${serviceName} credentials and return you to the setup form.
            </div>
            <div class="logout-dialog-buttons">
              <button class="logout-dialog-btn cancel" id="disconnect-cancel">Cancel</button>
              <button class="logout-dialog-btn confirm" id="disconnect-confirm">Disconnect</button>
            </div>
          </div>
        </div>
      `
      : ''

    app.innerHTML = `
      ${authenticatedHeaderHTML}
      <div class="app-content">
        ${workflowHTML}
      </div>
      ${disconnectDialogHTML}
    `

    attachHeaderHandlers({
      figmaConnected: true,
      trelloConnected: true,
      onFigmaClick: () => handleBadgeClick('figma'),
      onTrelloClick: () => handleBadgeClick('trello'),
    })

    // Attach step-specific handlers
    switch (workflowStep) {
      case 'board-select':
        attachBoardSelectorHandlers({
          boards,
          lists,
          selectedBoardId,
          selectedListId,
          boardsLoading,
          boardsError,
          listsLoading,
          listsError,
          onBoardChange: handleBoardChange,
          onListChange: handleListChange,
          onContinue: handleContinueToComments,
          onRetryBoards: () => initBoardSelectStep(),
        })
        break

      case 'comment-select':
        attachCommentListHandlers({
          comments,
          selectedCommentIds,
          commentNotes,
          authorFilter,
          pageName,
          loading: commentsLoading,
          error: commentsError,
          onAuthorFilterChange: handleAuthorFilterChange,
          onToggleComment: handleToggleComment,
          onNoteChange: handleNoteChange,
          onSelectAll: handleSelectAll,
          onClearAll: handleClearAll,
          onCreateCards: () => handleCreateCards(),
          onBack: handleBackToBoards,
          onRetryLoad: handleRetryComments,
        })
        // Restore focus to filter input if user is actively editing it
        if (isEditingFilter) {
          const filterInput = document.getElementById('cl-author-filter') as HTMLInputElement | null
          if (filterInput) {
            filterInput.focus()
            filterInput.setSelectionRange(filterInput.value.length, filterInput.value.length)
          }
          isEditingFilter = false
        }
        break

      case 'success':
        attachSuccessScreenHandlers({
          results: creationResults,
          boardShortLink: selectedBoardShortLink,
          onCreateMore: handleCreateMore,
          onRetryFailed: () => handleRetryFailed(),
          onOpenUrl: (url) => sendToSandbox({ type: 'OPEN_URL', url }),
        })
        break

      case 'error':
        attachErrorScreenHandlers({
          message: creationError,
          onRetry: handleErrorRetry,
          onBack: handleErrorBack,
        })
        break
      // 'creating': no interactive elements, no handlers needed
    }

    attachDisconnectHandlers()
    return
  }

  // UNAUTHENTICATED or TOKEN_INVALID — show auth form
  const errorBanner = authState === 'TOKEN_INVALID'
    ? `<div class="error-banner">Stored credentials are no longer valid: ${tokenInvalidError ?? 'Please re-enter your credentials.'}</div>`
    : ''

  const trelloAuthUrl = trelloKeyValue
    ? `https://trello.com/1/authorize?expiration=never&name=FigmaToTrello&scope=read,write&response_type=token&key=${encodeURIComponent(trelloKeyValue)}`
    : 'https://trello.com/1/authorize?expiration=never&name=FigmaToTrello&scope=read,write&response_type=token&key='

  const saveLabel = isSaving ? 'Saving…' : 'Save credentials'
  const saveDisabled = (!allValid() || isSaving) ? 'disabled' : ''

  app.innerHTML = `
    ${headerHTML}
    <div class="app-content">
      <div class="auth-form">
      ${errorBanner}

      <!-- Figma section -->
      <div class="section">
        <div class="section-title">Figma</div>
        <a class="section-link" id="figma-link" href="#" data-url="https://www.figma.com/settings">Get your Figma PAT →</a>

        <div class="field-wrap">
          <label class="field-label" for="figma-pat">Personal Access Token</label>
          <input
            id="figma-pat"
            type="password"
            class="${inputClass(figmaPatState)}"
            placeholder="figd_…"
            value="${escapeAttr(figmaPatValue)}"
            autocomplete="off"
          />
          ${indicatorHTML(figmaPatState)}
        </div>
        <div class="field-error" id="figma-pat-err">${figmaPatError}</div>
      </div>

      <!-- Trello section -->
      <div class="section">
        <div class="section-title">Trello</div>

        <div class="field-wrap">
          <label class="field-label" for="trello-key">
            API Key
            <a class="inline-help-link" id="trello-key-help" href="#" data-url="https://trello.com/power-ups/admin" title="How to get your API Key">?</a>
          </label>
          <input
            id="trello-key"
            type="password"
            class="${inputClass(trelloKeyState)}"
            placeholder="32-character key"
            value="${escapeAttr(trelloKeyValue)}"
            autocomplete="off"
          />
          ${indicatorHTML(trelloKeyState)}
        </div>
        <div class="field-error" id="trello-key-err">${trelloKeyError}</div>

        <div class="field-wrap" style="margin-top:8px">
          <label class="field-label" for="trello-token">User Token</label>
          <input
            id="trello-token"
            type="password"
            class="${inputClass(trelloTokenState)}"
            placeholder="64-character token"
            value="${escapeAttr(trelloTokenValue)}"
            autocomplete="off"
          />
          ${indicatorHTML(trelloTokenState)}
        </div>
        <div class="field-error" id="trello-token-err">${trelloTokenError}</div>
      </div>

      <button class="save-btn" id="save-btn" ${saveDisabled}>${saveLabel}</button>
      </div>
    </div>
  `

  attachHandlers()
  attachHeaderHandlers({
    figmaConnected,
    trelloConnected,
    onFigmaClick: () => handleBadgeClick('figma'),
    onTrelloClick: () => handleBadgeClick('trello'),
  })
}

function escapeAttr(s: string): string {
  return s.replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

// ---------------------------------------------------------------------------
// Event handlers (re-attached on every render)
// ---------------------------------------------------------------------------

function attachDisconnectHandlers() {
  // Disconnect confirmation dialog handlers (only present in AUTHENTICATED state with dialog open)
  const disconnectCancel = document.getElementById('disconnect-cancel') as HTMLButtonElement | null
  if (disconnectCancel) {
    disconnectCancel.addEventListener('click', cancelDisconnect)
  }

  const disconnectConfirm = document.getElementById('disconnect-confirm') as HTMLButtonElement | null
  if (disconnectConfirm) {
    disconnectConfirm.addEventListener('click', confirmDisconnect)
  }

  // Also allow clicking outside the dialog to cancel
  const overlay = document.querySelector('.logout-dialog-overlay') as HTMLElement | null
  if (overlay) {
    overlay.addEventListener('click', (e) => {
      // Only close if clicking on the overlay itself, not the dialog content
      if (e.target === overlay) {
        cancelDisconnect()
      }
    })
  }
}

function attachHandlers() {
  // External link handler — uses figma.openExternal via sandbox message
  const figmaLink = document.getElementById('figma-link')
  if (figmaLink) {
    figmaLink.addEventListener('click', (e) => {
      e.preventDefault()
      const url = (figmaLink as HTMLAnchorElement).dataset.url ?? 'https://www.figma.com/settings'
      sendToSandbox({ type: 'OPEN_URL', url })
    })
  }

  const trelloLink = document.getElementById('trello-link')
  if (trelloLink) {
    trelloLink.addEventListener('click', (e) => {
      e.preventDefault()
      const url = (trelloLink as HTMLAnchorElement).dataset.url ?? 'https://trello.com'
      sendToSandbox({ type: 'OPEN_URL', url })
    })
  }

  // Trello API Key help link
  const trelloKeyHelp = document.getElementById('trello-key-help')
  if (trelloKeyHelp) {
    trelloKeyHelp.addEventListener('click', (e) => {
      e.preventDefault()
      const url = (trelloKeyHelp as HTMLAnchorElement).dataset.url ?? 'https://trello.com/power-ups/admin'
      sendToSandbox({ type: 'OPEN_URL', url })
    })
  }

  // Figma PAT field
  const figmaPat = document.getElementById('figma-pat') as HTMLInputElement | null
  if (figmaPat) {
    figmaPat.addEventListener('input', () => { figmaPatValue = figmaPat.value })
    figmaPat.addEventListener('blur', async () => {
      if (!figmaPatValue.trim()) {
        figmaPatState = 'idle'; figmaPatError = ''; render(); return
      }
      figmaPatState = 'validating'; render()
      const result = await validateFigmaPat(figmaPatValue.trim())
      figmaPatState = result.valid ? 'valid' : 'invalid'
      figmaPatError = result.error ?? ''
      render()
    })
  }

  // Trello API Key field
  const trelloKey = document.getElementById('trello-key') as HTMLInputElement | null
  if (trelloKey) {
    trelloKey.addEventListener('input', () => { trelloKeyValue = trelloKey.value })
    trelloKey.addEventListener('blur', async () => {
      if (!trelloKeyValue.trim()) {
        trelloKeyState = 'idle'; trelloKeyError = ''; render(); return
      }
      // Validate key+token only if token already entered; otherwise just mark key pending
      if (trelloTokenValue.trim()) {
        trelloKeyState = 'validating'; render()
        const result = await validateTrelloCredentials(trelloKeyValue.trim(), trelloTokenValue.trim())
        trelloKeyState = result.valid ? 'valid' : 'invalid'
        trelloTokenState = result.valid ? 'valid' : 'invalid'
        trelloKeyError = result.valid ? '' : (result.error ?? 'Invalid credentials')
        trelloTokenError = result.valid ? '' : (result.error ?? 'Invalid credentials')
      } else {
        // Key entered but token not yet — reset to idle, will validate together on token blur
        trelloKeyState = 'idle'
        trelloKeyError = ''
      }
      render()
    })
  }

  // Trello Token field — always validates both key + token together
  const trelloToken = document.getElementById('trello-token') as HTMLInputElement | null
  if (trelloToken) {
    trelloToken.addEventListener('input', () => { trelloTokenValue = trelloToken.value })
    trelloToken.addEventListener('blur', async () => {
      if (!trelloTokenValue.trim()) {
        trelloTokenState = 'idle'; trelloTokenError = ''; render(); return
      }
      if (!trelloKeyValue.trim()) {
        trelloTokenState = 'invalid'
        trelloTokenError = 'Enter your API key first'
        render(); return
      }
      trelloKeyState = 'validating'; trelloTokenState = 'validating'; render()
      const result = await validateTrelloCredentials(trelloKeyValue.trim(), trelloTokenValue.trim())
      trelloKeyState = result.valid ? 'valid' : 'invalid'
      trelloTokenState = result.valid ? 'valid' : 'invalid'
      trelloKeyError = result.valid ? '' : (result.error ?? 'Invalid credentials')
      trelloTokenError = result.valid ? '' : (result.error ?? 'Invalid credentials')
      render()
    })
  }

  // Save button
  const saveBtn = document.getElementById('save-btn') as HTMLButtonElement | null
  if (saveBtn) {
    saveBtn.addEventListener('click', async () => {
      if (!allValid() || isSaving) return
      isSaving = true; render()
      saveTokens(figmaPatValue.trim(), trelloKeyValue.trim(), trelloTokenValue.trim())
      // TOKENS_SAVED response handled in message handler below
    })
  }
}

// ---------------------------------------------------------------------------
// Message handler (sandbox → UI)
// ---------------------------------------------------------------------------

window.onmessage = async (event: MessageEvent) => {
  const msg = event.data?.pluginMessage as SandboxMessage | undefined
  if (!msg) return

  if (msg.type === 'STORED_TOKENS') {
    if (msg.figmaPat && msg.trelloApiKey && msg.trelloToken) {
      // Tokens exist — validate them before marking AUTHENTICATED
      const tokens: StoredTokens = {
        figmaPat: msg.figmaPat,
        trelloApiKey: msg.trelloApiKey,
        trelloToken: msg.trelloToken,
      }
      const [figmaResult, trelloResult] = await Promise.all([
        validateFigmaPat(tokens.figmaPat),
        validateTrelloCredentials(tokens.trelloApiKey, tokens.trelloToken),
      ])

      if (figmaResult.valid && trelloResult.valid) {
        setAuthState('AUTHENTICATED', tokens)
        initBoardSelectStep()
      } else {
        const errorMsg = !figmaResult.valid
          ? `Figma: ${figmaResult.error}`
          : `Trello: ${trelloResult.error}`
        // Pre-fill fields for re-auth
        figmaPatValue = tokens.figmaPat
        trelloKeyValue = tokens.trelloApiKey
        trelloTokenValue = tokens.trelloToken
        figmaPatState = 'invalid'; figmaPatError = figmaResult.error ?? ''
        trelloKeyState = 'invalid'; trelloKeyError = !figmaResult.valid ? '' : (trelloResult.error ?? '')
        trelloTokenState = 'invalid'; trelloTokenError = !figmaResult.valid ? '' : (trelloResult.error ?? '')
        setAuthState('TOKEN_INVALID', undefined, errorMsg)
      }
    } else {
      // No tokens stored
      setAuthState('UNAUTHENTICATED')
    }
  }

  if (msg.type === 'TOKENS_SAVED') {
    isSaving = false
    setAuthState('AUTHENTICATED', {
      figmaPat: figmaPatValue.trim(),
      trelloApiKey: trelloKeyValue.trim(),
      trelloToken: trelloTokenValue.trim(),
    })
    initBoardSelectStep()
  }

  if (msg.type === 'TOKENS_CLEARED') {
    figmaPatValue = ''; figmaPatState = 'idle'; figmaPatError = ''
    trelloKeyValue = ''; trelloKeyState = 'idle'; trelloKeyError = ''
    trelloTokenValue = ''; trelloTokenState = 'idle'; trelloTokenError = ''
    isSaving = false
    setAuthState('UNAUTHENTICATED')
  }

  // Phase 2: File context received from sandbox
  if (msg.type === 'FILE_CONTEXT') {
    fileKey = msg.fileKey ?? ''
    pageId = msg.pageId
    pageName = msg.pageName
    // fileKey is used by initCommentSelectStep when user clicks Continue
  }

  // Phase 2: Page-scoped comments received from sandbox
  if (msg.type === 'PAGE_COMMENTS') {
    // Sort newest-first before storing
    comments = [...msg.comments].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    )
    pageName = msg.pageName
    commentsLoading = false
    render()
  }

  // Phase 2: Saved board/list selection loaded from sandbox clientStorage.
  // BOARD_SELECTION may arrive before or after getBoards() resolves. Store the
  // incoming IDs in staging variables; initBoardSelectStep applies them after
  // boards load so pre-selection is never silently dropped.
  if (msg.type === 'BOARD_SELECTION') {
    if (msg.boardId) {
      savedBoardId = msg.boardId
    }
    if (msg.listId) {
      savedListId = msg.listId
    }
    // If boards are already loaded, apply immediately; otherwise initBoardSelectStep
    // will pick them up after getBoards() resolves.
    if (savedBoardId && boards.length > 0) {
      const savedBoard = boards.find(b => b.id === savedBoardId)
      if (savedBoard) {
        handleBoardChange(savedBoardId).then(() => {
          if (savedListId) handleListChange(savedListId)
        })
      }
    }
  }

  // Phase 2: Board selection saved to clientStorage (acknowledgement — no action needed)
  if (msg.type === 'BOARD_SELECTION_SAVED') {
    // No UI update needed — this is a fire-and-forget confirmation
  }

  // Phase 2: User switched pages in Figma — auto-refresh comments for new page
  if (msg.type === 'PAGE_CHANGED') {
    console.log('PAGE_CHANGED received:', msg.pageName, 'workflowStep:', workflowStep)
    pageId = msg.pageId
    pageName = msg.pageName
    // Only auto-refresh if we're currently viewing the comment list
    if (workflowStep === 'comment-select') {
      console.log('Auto-refreshing comments...')
      handleRetryComments()
    }
  }
}

// ---------------------------------------------------------------------------
// Bootstrap — inject CSS and request stored tokens from sandbox
// ---------------------------------------------------------------------------

const styleEl = document.createElement('style')
styleEl.textContent = CSS
document.head.appendChild(styleEl)

render() // Show LOADING state immediately

sendToSandbox({ type: 'GET_TOKENS' }) // Ask sandbox for stored tokens
