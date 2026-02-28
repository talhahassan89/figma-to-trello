// ErrorScreen component — shown on full card creation failure

export interface ErrorScreenProps {
  message: string           // User-friendly error message (not raw API response)
  onRetry: () => void       // Re-attempt the full card creation batch
  onBack: () => void        // Return to comment list without losing selection
}

export function renderErrorScreen(props: ErrorScreenProps): string {
  return `
    <div class="error-screen">
      <div class="es-icon">!</div>
      <h2 class="es-heading">Couldn't create cards</h2>
      <p class="es-message">${escapeHtml(props.message)}</p>
      <div class="es-actions">
        <button class="es-retry-btn" id="es-retry">Try again</button>
        <button class="es-back-btn" id="es-back">Back to comments</button>
      </div>
    </div>
  `
}

export function getErrorScreenCSS(): string {
  return `
    .error-screen {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 40px 24px;
      text-align: center;
    }

    .es-icon {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 48px;
      height: 48px;
      border-radius: 50%;
      background: #fff3f0;
      color: #f24822;
      font-size: 22px;
      font-weight: 700;
      margin-bottom: 16px;
    }

    .es-heading {
      font-size: 15px;
      font-weight: 600;
      color: var(--figma-color-text, #333);
      margin-bottom: 10px;
    }

    .es-message {
      font-size: 12px;
      color: var(--figma-color-text-secondary, #666);
      line-height: 1.5;
      margin-bottom: 24px;
      max-width: 260px;
    }

    .es-actions {
      display: flex;
      flex-direction: column;
      gap: 8px;
      width: 100%;
      max-width: 220px;
    }

    .es-retry-btn {
      width: 100%;
      height: 32px;
      border: none;
      border-radius: 6px;
      background: #18a0fb;
      color: #fff;
      font-size: 13px;
      font-weight: 500;
      font-family: inherit;
      cursor: pointer;
      transition: background 0.15s;
    }
    .es-retry-btn:hover { background: #0d8fe0; }

    .es-back-btn {
      width: 100%;
      height: 32px;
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
    .es-back-btn:hover { background: var(--figma-color-bg-secondary, #f0f0f0); }
  `
}

export function attachErrorScreenHandlers(props: ErrorScreenProps): void {
  const retryBtn = document.getElementById('es-retry')
  if (retryBtn) {
    retryBtn.addEventListener('click', props.onRetry)
  }

  const backBtn = document.getElementById('es-back')
  if (backBtn) {
    backBtn.addEventListener('click', props.onBack)
  }
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}
