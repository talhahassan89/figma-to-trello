// Header component — persistent status badges for Figma and Trello
// This component is inline HTML/CSS/JS (not React) due to Figma sandbox restrictions on external scripts

export interface HeaderProps {
  figmaConnected: boolean
  trelloConnected: boolean
  onFigmaClick: () => void
  onTrelloClick: () => void
  onLogout?: () => void
}

/**
 * Renders the persistent header HTML with status badges
 * Returns HTML string to be inserted into the DOM
 */
export function renderHeader(props: HeaderProps): string {
  const figmaStatus = props.figmaConnected ? '✓ Connected' : '✗ Disconnected'
  const figmaColor = props.figmaConnected ? '#1bc47d' : '#f24822'
  const figmaClass = props.figmaConnected ? 'badge-connected' : 'badge-disconnected'

  const trelloStatus = props.trelloConnected ? '✓ Connected' : '✗ Disconnected'
  const trelloColor = props.trelloConnected ? '#1bc47d' : '#f24822'
  const trelloClass = props.trelloConnected ? 'badge-connected' : 'badge-disconnected'

  return `
    <div class="header">
      <div class="header-title">Status</div>
      <div class="badges-container">
        <button class="badge ${figmaClass}" id="header-figma-badge" style="--badge-color: ${figmaColor}">
          <span class="badge-service">Figma</span>
          <span class="badge-status">${figmaStatus}</span>
        </button>
        <button class="badge ${trelloClass}" id="header-trello-badge" style="--badge-color: ${trelloColor}">
          <span class="badge-service">Trello</span>
          <span class="badge-status">${trelloStatus}</span>
        </button>
      </div>
      ${props.onLogout ? '<button class="header-logout" id="header-logout" title="Logout">⋯</button>' : ''}
    </div>
  `
}

/**
 * Returns the CSS needed for the header
 */
export function getHeaderCSS(): string {
  return `
    .header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 12px 16px;
      border-bottom: 1px solid var(--figma-color-border, #e5e5e5);
      background: var(--figma-color-bg, #fff);
      gap: 12px;
    }

    .header-title {
      font-size: 11px;
      font-weight: 600;
      color: var(--figma-color-text-secondary, #666);
      text-transform: uppercase;
      letter-spacing: 0.5px;
      flex-shrink: 0;
    }

    .badges-container {
      display: flex;
      gap: 8px;
      flex: 1;
      flex-wrap: nowrap;
      justify-content: center;
    }

    .badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      border: 1px solid var(--badge-color, #ccc);
      border-radius: 4px;
      background: transparent;
      font-size: 11px;
      font-weight: 500;
      color: var(--badge-color, #333);
      cursor: pointer;
      transition: all 0.15s ease;
      font-family: inherit;
      white-space: nowrap;
    }

    .badge:hover {
      background: var(--badge-color, #f0f0f0);
      opacity: 0.85;
    }

    .badge:active {
      transform: scale(0.98);
    }

    .badge-service {
      font-weight: 600;
    }

    .badge-status {
      font-weight: 400;
      opacity: 0.9;
    }

    .badge-connected {
      --badge-color: #1bc47d;
    }

    .badge-disconnected {
      --badge-color: #f24822;
    }

    .header-logout {
      flex-shrink: 0;
      padding: 6px 8px;
      border: none;
      background: transparent;
      color: var(--figma-color-text-secondary, #666);
      font-size: 16px;
      line-height: 1;
      cursor: pointer;
      transition: color 0.15s;
      font-family: inherit;
    }

    .header-logout:hover {
      color: var(--figma-color-text, #333);
    }

    /* Ensure app content area adjusts for header */
    #app {
      display: flex;
      flex-direction: column;
      height: 100%;
    }

    .app-content {
      flex: 1;
      overflow-y: auto;
    }
  `
}

/**
 * Attaches click handlers to the header badges
 * Must be called after renderHeader() inserts the HTML into the DOM
 */
export function attachHeaderHandlers(props: HeaderProps): void {
  const figmaBadge = document.getElementById('header-figma-badge')
  if (figmaBadge) {
    figmaBadge.addEventListener('click', props.onFigmaClick)
  }

  const trelloBadge = document.getElementById('header-trello-badge')
  if (trelloBadge) {
    trelloBadge.addEventListener('click', props.onTrelloClick)
  }

  const logoutBtn = document.getElementById('header-logout')
  if (logoutBtn && props.onLogout) {
    logoutBtn.addEventListener('click', props.onLogout)
  }
}
