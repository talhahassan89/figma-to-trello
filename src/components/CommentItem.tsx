// CommentItem component — a single comment row in the comment list

import type { EnrichedComment } from '../types/figma'

export interface CommentItemProps {
  comment: EnrichedComment
  isSelected: boolean
  note: string                           // Current note text for this comment
  onToggle: (id: string, selected: boolean) => void
  onNoteChange: (id: string, note: string) => void
}

/**
 * Formats an ISO 8601 timestamp into a relative string.
 * < 1 min: "just now"
 * < 1 hour: "X minutes ago"
 * < 24 hours: "X hours ago"
 * < 7 days: "X days ago"
 * >= 7 days: "Jan 15" or "Jan 15, 2024" (with year if not current year)
 */
export function formatRelativeTime(isoString: string): string {
  const date = new Date(isoString)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMin = Math.floor(diffMs / 60_000)
  const diffHours = Math.floor(diffMs / 3_600_000)
  const diffDays = Math.floor(diffMs / 86_400_000)

  if (diffMin < 1) return 'just now'
  if (diffMin < 60) return `${diffMin}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`

  const sameYear = date.getFullYear() === now.getFullYear()
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  })
}

export function renderCommentItem(props: CommentItemProps): string {
  const { comment, isSelected, note } = props
  const relTime = formatRelativeTime(comment.created_at)
  const nodeContext = comment.nodeName
    ? `<span class="ci-node">${escapeHtml(comment.nodeName)}</span>`
    : ''

  const checkedAttr = isSelected ? 'checked' : ''
  const selectedClass = isSelected ? 'ci-selected' : ''

  const noteArea = isSelected
    ? `<textarea
        class="ci-note-input"
        id="ci-note-${escapeAttr(comment.id)}"
        placeholder="Add notes (optional)"
        rows="2"
      >${escapeHtml(note)}</textarea>`
    : ''

  return `
    <div class="comment-item ${selectedClass}" data-comment-id="${escapeAttr(comment.id)}">
      <div class="ci-row">
        <input
          type="checkbox"
          class="ci-checkbox"
          id="ci-check-${escapeAttr(comment.id)}"
          data-comment-id="${escapeAttr(comment.id)}"
          ${checkedAttr}
        />
        <div class="ci-content">
          <div class="ci-meta">
            <span class="ci-author">${escapeHtml(comment.user.handle)}</span>
            <span class="ci-sep">·</span>
            <span class="ci-time">${relTime}</span>
            ${nodeContext}
          </div>
          <p class="ci-text">${escapeHtml(comment.message)}</p>
        </div>
      </div>
      ${noteArea}
    </div>
  `
}

export function getCommentItemCSS(): string {
  return `
    .comment-item {
      padding: 10px 0;
      border-bottom: 1px solid var(--figma-color-border, #ebebeb);
    }

    .comment-item:last-child {
      border-bottom: none;
    }

    .comment-item.ci-selected {
      background: var(--figma-color-bg-selected, #f0f7ff);
      margin: 0 -16px;
      padding: 10px 16px;
      border-radius: 4px;
    }

    .ci-row {
      display: flex;
      align-items: flex-start;
      gap: 10px;
    }

    .ci-checkbox {
      flex-shrink: 0;
      margin-top: 2px;
      width: 14px;
      height: 14px;
      cursor: pointer;
      accent-color: #18a0fb;
    }

    .ci-content {
      flex: 1;
      min-width: 0;
    }

    .ci-meta {
      display: flex;
      align-items: center;
      gap: 4px;
      margin-bottom: 4px;
      flex-wrap: wrap;
    }

    .ci-author {
      font-size: 11px;
      font-weight: 600;
      color: var(--figma-color-text, #333);
    }

    .ci-sep {
      font-size: 11px;
      color: var(--figma-color-text-tertiary, #bbb);
    }

    .ci-time {
      font-size: 11px;
      color: var(--figma-color-text-secondary, #888);
    }

    .ci-node {
      font-size: 10px;
      color: var(--figma-color-text-secondary, #888);
      background: var(--figma-color-bg-secondary, #f0f0f0);
      padding: 1px 5px;
      border-radius: 3px;
      margin-left: 4px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 120px;
      display: inline-block;
      vertical-align: middle;
    }

    .ci-text {
      font-size: 12px;
      color: var(--figma-color-text, #333);
      line-height: 1.45;
      word-break: break-word;
    }

    .ci-note-input {
      display: block;
      width: 100%;
      margin-top: 8px;
      padding: 6px 8px;
      border: 1px solid var(--figma-color-border, #d0d0d0);
      border-radius: 4px;
      font-size: 11px;
      font-family: inherit;
      color: var(--figma-color-text, #333);
      background: var(--figma-color-bg, #fff);
      resize: vertical;
      min-height: 48px;
      outline: none;
      transition: border-color 0.15s;
    }

    .ci-note-input:focus {
      border-color: #18a0fb;
    }

    .ci-note-input::placeholder {
      color: var(--figma-color-text-tertiary, #bbb);
    }
  `
}

/**
 * Attaches event handlers to a comment item.
 * Must be called AFTER the comment item HTML is in the DOM.
 */
export function attachCommentItemHandlers(props: CommentItemProps): void {
  const checkbox = document.getElementById(`ci-check-${props.comment.id}`) as HTMLInputElement | null
  if (checkbox) {
    checkbox.addEventListener('change', () => {
      props.onToggle(props.comment.id, checkbox.checked)
    })
  }

  const noteArea = document.getElementById(`ci-note-${props.comment.id}`) as HTMLTextAreaElement | null
  if (noteArea) {
    noteArea.addEventListener('input', () => {
      props.onNoteChange(props.comment.id, noteArea.value)
    })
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
