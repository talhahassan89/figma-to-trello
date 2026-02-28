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
let showLogoutDialog = false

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

// Card creation
let creationProgress = { done: 0, total: 0 }
let creationResults: CreationResult[] = []
let creationError = ''

function saveTokens(figmaPat: string, trelloApiKey: string, trelloToken: string) {
  sendToSandbox({ type: 'SAVE_TOKENS', figmaPat, trelloApiKey, trelloToken })
}

function clearTokens() {
  sendToSandbox({ type: 'CLEAR_TOKENS' })
}

function handleBadgeClick(service: 'figma' | 'trello') {
  // When a status badge is clicked, trigger re-authentication
  // This clears stored tokens and shows the auth form to let user re-enter credentials
  clearTokens()
}

function showLogoutConfirmation() {
  // Show the logout confirmation dialog
  showLogoutDialog = true
  render()
}

function confirmLogout() {
  // User confirmed logout — clear tokens and show auth form
  showLogoutDialog = false
  clearTokens()
}

function cancelLogout() {
  // User cancelled logout — dismiss dialog
  showLogoutDialog = false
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
    padding: 16px;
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
    const statusScreenHTML = renderStatusScreen({
      onLogout: showLogoutConfirmation,
    })

    const logoutDialogHTML = showLogoutDialog
      ? `
        <div class="logout-dialog-overlay">
          <div class="logout-dialog">
            <div class="logout-dialog-title">Clear credentials?</div>
            <div class="logout-dialog-message">
              This will remove all stored credentials and return you to the setup form.
            </div>
            <div class="logout-dialog-buttons">
              <button class="logout-dialog-btn cancel" id="logout-cancel">Cancel</button>
              <button class="logout-dialog-btn confirm" id="logout-confirm">Clear credentials</button>
            </div>
          </div>
        </div>
      `
      : ''

    // Re-render header for authenticated state with logout option
    const authenticatedHeaderHTML = renderHeader({
      figmaConnected,
      trelloConnected,
      onFigmaClick: () => handleBadgeClick('figma'),
      onTrelloClick: () => handleBadgeClick('trello'),
      onLogout: showLogoutConfirmation,
    })

    app.innerHTML = `
      ${authenticatedHeaderHTML}
      <div class="app-content">
        ${statusScreenHTML}
      </div>
      ${logoutDialogHTML}
    `
    attachHeaderHandlers({
      figmaConnected,
      trelloConnected,
      onFigmaClick: () => handleBadgeClick('figma'),
      onTrelloClick: () => handleBadgeClick('trello'),
      onLogout: showLogoutConfirmation,
    })
    attachLogoutHandlers()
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
        <a class="section-link" id="trello-link" href="#" data-url="${trelloAuthUrl}">Get your Trello token →</a>

        <div class="field-wrap">
          <label class="field-label" for="trello-key">API Key</label>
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

function attachLogoutHandlers() {
  // Logout confirmation dialog handlers (only present in AUTHENTICATED state with dialog open)
  const logoutCancel = document.getElementById('logout-cancel') as HTMLButtonElement | null
  if (logoutCancel) {
    logoutCancel.addEventListener('click', cancelLogout)
  }

  const logoutConfirm = document.getElementById('logout-confirm') as HTMLButtonElement | null
  if (logoutConfirm) {
    logoutConfirm.addEventListener('click', confirmLogout)
  }

  // Also allow clicking outside the dialog to cancel
  const overlay = document.querySelector('.logout-dialog-overlay') as HTMLElement | null
  if (overlay) {
    overlay.addEventListener('click', (e) => {
      // Only close if clicking on the overlay itself, not the dialog content
      if (e.target === overlay) {
        cancelLogout()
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
  }

  if (msg.type === 'TOKENS_CLEARED') {
    figmaPatValue = ''; figmaPatState = 'idle'; figmaPatError = ''
    trelloKeyValue = ''; trelloKeyState = 'idle'; trelloKeyError = ''
    trelloTokenValue = ''; trelloTokenState = 'idle'; trelloTokenError = ''
    isSaving = false
    setAuthState('UNAUTHENTICATED')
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
