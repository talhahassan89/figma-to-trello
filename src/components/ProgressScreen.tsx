// ProgressScreen component — displayed during sequential Trello card creation

export interface ProgressScreenProps {
  done: number    // How many cards have been created so far
  total: number   // Total cards to create
}

export function renderProgressScreen(props: ProgressScreenProps): string {
  const { done, total } = props
  const pct = total > 0 ? Math.round((done / total) * 100) : 0

  return `
    <div class="progress-screen">
      <div class="ps-icon">
        <span class="ps-spinner"></span>
      </div>
      <h2 class="ps-heading">Creating cards...</h2>
      <p class="ps-count">
        ${done} of ${total} complete
      </p>
      <div class="ps-bar-track">
        <div class="ps-bar-fill" style="width: ${pct}%"></div>
      </div>
      <p class="ps-note">Please keep the plugin open while cards are being created.</p>
    </div>
  `
}

export function getProgressScreenCSS(): string {
  return `
    .progress-screen {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 40px 24px;
      text-align: center;
    }

    .ps-icon {
      margin-bottom: 20px;
    }

    .ps-spinner {
      display: inline-block;
      width: 32px;
      height: 32px;
      border: 3px solid var(--figma-color-border, #e0e0e0);
      border-top-color: #18a0fb;
      border-radius: 50%;
      animation: ps-spin 0.8s linear infinite;
    }

    @keyframes ps-spin {
      to { transform: rotate(360deg); }
    }

    .ps-heading {
      font-size: 15px;
      font-weight: 600;
      color: var(--figma-color-text, #333);
      margin-bottom: 8px;
    }

    .ps-count {
      font-size: 13px;
      color: var(--figma-color-text-secondary, #666);
      margin-bottom: 16px;
    }

    .ps-bar-track {
      width: 100%;
      max-width: 260px;
      height: 6px;
      background: var(--figma-color-bg-secondary, #ebebeb);
      border-radius: 3px;
      overflow: hidden;
      margin-bottom: 16px;
    }

    .ps-bar-fill {
      height: 100%;
      background: #18a0fb;
      border-radius: 3px;
      transition: width 0.3s ease;
    }

    .ps-note {
      font-size: 11px;
      color: var(--figma-color-text-tertiary, #aaa);
      line-height: 1.4;
    }
  `
}
