// StatusScreen component — post-save confirmation screen showing both services are connected
// Displayed when authState is AUTHENTICATED, shown below the persistent header

export interface StatusScreenProps {
  onLogout: () => void
}

/**
 * Renders the status screen HTML — shown when both Figma and Trello are authenticated
 * Displays a confirmation message and connection status
 */
export function renderStatusScreen(props: StatusScreenProps): string {
  return `
    <div class="status-screen">
      <div class="status-icon">✓</div>
      <h1 class="status-title">You're all set!</h1>
      <p class="status-message">Your credentials have been saved and both services are connected.</p>

      <div class="service-list">
        <div class="service-item">
          <span class="service-check">✓</span>
          <span class="service-name">Figma</span>
          <span class="service-status">Connected</span>
        </div>
        <div class="service-item">
          <span class="service-check">✓</span>
          <span class="service-name">Trello</span>
          <span class="service-status">Connected</span>
        </div>
      </div>

      <p class="status-next">Ready to proceed. Use the header settings to manage your connection or logout.</p>
    </div>
  `
}

/**
 * Returns the CSS needed for the status screen
 */
export function getStatusScreenCSS(): string {
  return `
    .status-screen {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 32px 20px;
      text-align: center;
    }

    .status-icon {
      font-size: 48px;
      color: #1bc47d;
      margin-bottom: 16px;
      line-height: 1;
    }

    .status-title {
      font-size: 18px;
      font-weight: 600;
      color: var(--figma-color-text, #333);
      margin-bottom: 8px;
    }

    .status-message {
      font-size: 13px;
      color: var(--figma-color-text-secondary, #666);
      margin-bottom: 24px;
      line-height: 1.4;
    }

    .service-list {
      width: 100%;
      background: var(--figma-color-bg-secondary, #f5f5f5);
      border-radius: 6px;
      padding: 16px;
      margin-bottom: 24px;
    }

    .service-item {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 12px 0;
      font-size: 13px;
    }

    .service-item:not(:last-child) {
      border-bottom: 1px solid var(--figma-color-border, #e5e5e5);
    }

    .service-check {
      flex-shrink: 0;
      width: 20px;
      color: #1bc47d;
      font-weight: 600;
      font-size: 14px;
    }

    .service-name {
      flex: 1;
      text-align: left;
      font-weight: 500;
      color: var(--figma-color-text, #333);
    }

    .service-status {
      flex-shrink: 0;
      font-size: 11px;
      color: #1bc47d;
      font-weight: 500;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .status-next {
      font-size: 12px;
      color: var(--figma-color-text-secondary, #666);
      line-height: 1.4;
    }
  `
}
