// SuccessScreen component — shown after card creation completes (fully or partially)

export interface CreationResult {
  commentId: string
  commentMessage: string    // Original comment text (for display in the list)
  cardUrl?: string          // shortUrl from Trello API (present on success)
  error?: string            // Error message (present on failure)
}

export interface SuccessScreenProps {
  results: CreationResult[]
  boardShortLink: string        // 8-char Trello board identifier for board URL
  onCreateMore: () => void      // Return to comment list to create more cards
  onRetryFailed: () => void     // Re-attempt failed cards only
  onOpenUrl: (url: string) => void   // Route URL opening through sandbox (OPEN_URL message)
}

export function renderSuccessScreen(props: SuccessScreenProps): string {
  const { results, boardShortLink } = props

  const succeeded = results.filter(r => r.cardUrl)
  const failed = results.filter(r => r.error)
  const boardUrl = `https://trello.com/b/${boardShortLink}`

  const hasFailures = failed.length > 0
  const allFailed = succeeded.length === 0 && failed.length > 0

  const headingText = allFailed
    ? 'Cards could not be created'
    : hasFailures
      ? `${succeeded.length} of ${results.length} cards created`
      : `${succeeded.length} card${succeeded.length === 1 ? '' : 's'} created`

  const iconHTML = allFailed
    ? '<span class="ss-icon ss-icon-fail">!</span>'
    : '<span class="ss-icon ss-icon-ok">✓</span>'

  // Succeeded cards list
  const succeededHTML = succeeded.length > 0 ? `
    <div class="ss-card-list">
      <p class="ss-card-list-label">Created cards:</p>
      ${succeeded.map(r => `
        <div class="ss-card-item">
          <a class="ss-card-link" href="#" data-url="${escapeAttr(r.cardUrl ?? '')}" data-comment-id="${escapeAttr(r.commentId)}">
            ${escapeHtml(truncate(r.commentMessage, 60))}
          </a>
        </div>
      `).join('')}
    </div>
  ` : ''

  // Failed cards section
  const failedHTML = hasFailures ? `
    <div class="ss-failed-section">
      <p class="ss-failed-label">${failed.length} card${failed.length === 1 ? '' : 's'} failed:</p>
      ${failed.map(r => `
        <div class="ss-failed-item">
          <span class="ss-failed-dot"></span>
          <span class="ss-failed-text">${escapeHtml(truncate(r.commentMessage, 60))}</span>
        </div>
      `).join('')}
      <button class="ss-retry-btn" id="ss-retry-failed">Retry failed cards</button>
    </div>
  ` : ''

  const boardLinkHTML = !allFailed ? `
    <a class="ss-board-link" id="ss-board-link" href="#" data-url="${escapeAttr(boardUrl)}">
      View board in Trello
    </a>
  ` : ''

  return `
    <div class="success-screen">
      ${iconHTML}
      <h2 class="ss-heading">${escapeHtml(headingText)}</h2>
      ${boardLinkHTML}
      ${succeededHTML}
      ${failedHTML}
      <button class="ss-more-btn" id="ss-create-more">
        Create more cards
      </button>
    </div>
  `
}

export function getSuccessScreenCSS(): string {
  return `
    .success-screen {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 28px 20px 20px;
      text-align: center;
      overflow-y: auto;
    }

    .ss-icon {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 48px;
      height: 48px;
      border-radius: 50%;
      font-size: 22px;
      font-weight: 700;
      margin-bottom: 14px;
    }

    .ss-icon-ok {
      background: #e6faf2;
      color: #1bc47d;
    }

    .ss-icon-fail {
      background: #fff3f0;
      color: #f24822;
    }

    .ss-heading {
      font-size: 15px;
      font-weight: 600;
      color: var(--figma-color-text, #333);
      margin-bottom: 12px;
    }

    .ss-board-link {
      display: inline-block;
      padding: 7px 16px;
      background: #18a0fb;
      color: #fff;
      text-decoration: none;
      font-size: 12px;
      font-weight: 500;
      border-radius: 5px;
      margin-bottom: 20px;
      transition: background 0.15s;
    }
    .ss-board-link:hover { background: #0d8fe0; }

    .ss-card-list {
      width: 100%;
      text-align: left;
      margin-bottom: 16px;
    }

    .ss-card-list-label {
      font-size: 11px;
      font-weight: 600;
      color: var(--figma-color-text-secondary, #666);
      text-transform: uppercase;
      letter-spacing: 0.4px;
      margin-bottom: 6px;
    }

    .ss-card-item {
      padding: 4px 0;
      border-bottom: 1px solid var(--figma-color-border, #ebebeb);
    }
    .ss-card-item:last-child { border-bottom: none; }

    .ss-card-link {
      font-size: 12px;
      color: #18a0fb;
      text-decoration: none;
      display: block;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .ss-card-link:hover { text-decoration: underline; }

    .ss-failed-section {
      width: 100%;
      text-align: left;
      margin-bottom: 16px;
      padding: 12px;
      background: #fff3f0;
      border-radius: 6px;
      border: 1px solid #f24822;
    }

    .ss-failed-label {
      font-size: 11px;
      font-weight: 600;
      color: #f24822;
      margin-bottom: 8px;
    }

    .ss-failed-item {
      display: flex;
      align-items: flex-start;
      gap: 6px;
      margin-bottom: 4px;
    }

    .ss-failed-dot {
      flex-shrink: 0;
      width: 5px;
      height: 5px;
      background: #f24822;
      border-radius: 50%;
      margin-top: 4px;
    }

    .ss-failed-text {
      font-size: 11px;
      color: var(--figma-color-text, #333);
      line-height: 1.4;
    }

    .ss-retry-btn {
      display: block;
      width: 100%;
      margin-top: 10px;
      padding: 6px;
      border: 1px solid #f24822;
      border-radius: 4px;
      background: transparent;
      color: #f24822;
      font-size: 12px;
      font-family: inherit;
      cursor: pointer;
      text-align: center;
    }
    .ss-retry-btn:hover { background: #fff8f7; }

    .ss-more-btn {
      width: 100%;
      height: 32px;
      margin-top: 4px;
      border: 1px solid var(--figma-color-border, #d0d0d0);
      border-radius: 6px;
      background: transparent;
      color: var(--figma-color-text, #333);
      font-size: 12px;
      font-weight: 500;
      font-family: inherit;
      cursor: pointer;
      transition: background 0.15s;
    }
    .ss-more-btn:hover { background: var(--figma-color-bg-secondary, #f0f0f0); }
  `
}

export function attachSuccessScreenHandlers(props: SuccessScreenProps): void {
  // Board link
  const boardLink = document.getElementById('ss-board-link')
  if (boardLink) {
    boardLink.addEventListener('click', e => {
      e.preventDefault()
      const url = (boardLink as HTMLAnchorElement).dataset.url
      if (url) props.onOpenUrl(url)
    })
  }

  // Individual card links
  const cardLinks = document.querySelectorAll('.ss-card-link')
  cardLinks.forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault()
      const url = (link as HTMLAnchorElement).dataset.url
      if (url) props.onOpenUrl(url)
    })
  })

  // Retry failed
  const retryBtn = document.getElementById('ss-retry-failed')
  if (retryBtn) {
    retryBtn.addEventListener('click', props.onRetryFailed)
  }

  // Create more
  const moreBtn = document.getElementById('ss-create-more')
  if (moreBtn) {
    moreBtn.addEventListener('click', props.onCreateMore)
  }
}

function escapeAttr(s: string): string {
  return s.replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function truncate(s: string, len: number): string {
  if (s.length <= len) return s
  return s.slice(0, len - 1) + '\u2026'
}
