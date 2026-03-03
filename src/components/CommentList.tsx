// CommentList component — Step 2 of the Phase 2 workflow
// Shows filtered, sorted comment list with selection controls and Create action button

import type { EnrichedComment } from '../types/figma'
import { renderCommentItem, getCommentItemCSS, attachCommentItemHandlers } from './CommentItem'

export interface CommentListProps {
  // Data
  comments: EnrichedComment[]            // All page-scoped comments (pre-sorted newest-first)
  selectedCommentIds: Set<string>
  commentNotes: Map<string, string>
  authorFilter: string
  pageName: string
  // Loading / error states
  loading: boolean
  error: string                          // Empty string = no error
  // Callbacks
  onAuthorFilterChange: (value: string) => void
  onToggleComment: (id: string, selected: boolean) => void
  onNoteChange: (id: string, note: string) => void
  onSelectAll: () => void
  onClearAll: () => void
  onCreateCards: () => void
  onBack: () => void
  onRetryLoad: () => void
}

export function renderCommentList(props: CommentListProps): string {
  const {
    comments, selectedCommentIds, commentNotes, authorFilter,
    pageName, loading, error,
  } = props

  // Skeleton loader state
  if (loading) {
    return `
      <div class="comment-list">
        <div class="cl-toolbar">
          <div class="cl-page-name">${escapeHtml(pageName || 'Current page')}</div>
        </div>
        ${renderSkeletonRows(4)}
      </div>
    `
  }

  // Error state
  if (error) {
    return `
      <div class="comment-list">
        <div class="cl-toolbar">
          <div class="cl-page-name">${escapeHtml(pageName || 'Current page')}</div>
        </div>
        <div class="cl-error-state">
          <p class="cl-error-text">${escapeHtml(error)}</p>
          <button class="cl-retry-btn" id="cl-retry">Retry</button>
        </div>
      </div>
    `
  }

  // Apply author filter (case-insensitive)
  const filtered = authorFilter.trim()
    ? comments.filter(c =>
        c.user.handle.toLowerCase().includes(authorFilter.trim().toLowerCase())
      )
    : comments

  // Empty state (no comments on page after filtering)
  if (comments.length === 0) {
    return `
      <div class="comment-list">
        <div class="cl-toolbar">
          <div class="cl-page-header">
            <span class="cl-page-label">Page:</span>
            <span class="cl-page-name">${escapeHtml(pageName)}</span>
          </div>
          <div class="cl-toolbar-actions">
            <a class="cl-refresh" id="cl-refresh" href="#" title="Refresh comments">↻</a>
            <a class="cl-back" id="cl-back" href="#">Back</a>
          </div>
        </div>
        <div class="cl-empty-state">
          <p class="cl-empty-icon">&#x1F4AC;</p>
          <p class="cl-empty-title">No comments on this page yet</p>
          <p class="cl-empty-desc">Add comments to frames and components in Figma during design reviews, then return here to export them.</p>
        </div>
      </div>
    `
  }

  // Filter produced 0 results but comments exist
  const emptyFilter = filtered.length === 0 && comments.length > 0
    ? `<div class="cl-filter-empty">No comments from "${escapeHtml(authorFilter)}"</div>`
    : ''

  const selectedCount = selectedCommentIds.size
  const totalCount = comments.length
  const createLabel = selectedCount > 0 ? `Create ${selectedCount} card${selectedCount === 1 ? '' : 's'}` : 'Select comments to create cards'
  const createDisabled = selectedCount === 0 ? 'disabled' : ''

  const itemsHTML = filtered.map(comment =>
    renderCommentItem({
      comment,
      isSelected: selectedCommentIds.has(comment.id),
      note: commentNotes.get(comment.id) ?? '',
      onToggle: props.onToggleComment,
      onNoteChange: props.onNoteChange,
    })
  ).join('')

  return `
    <div class="comment-list">
      <div class="cl-toolbar">
        <div class="cl-page-header">
          <span class="cl-page-label">Page:</span>
          <span class="cl-page-name">${escapeHtml(pageName)}</span>
        </div>
        <div class="cl-toolbar-actions">
          <a class="cl-refresh" id="cl-refresh" href="#" title="Refresh comments">↻</a>
          <a class="cl-back" id="cl-back" href="#">Back</a>
        </div>
      </div>

      <div class="cl-controls">
        <input
          type="text"
          class="cl-filter-input"
          id="cl-author-filter"
          placeholder="Filter by author..."
          value="${escapeAttr(authorFilter)}"
        />
        <div class="cl-bulk-actions">
          <button class="cl-bulk-btn" id="cl-select-all">Select all</button>
          <button class="cl-bulk-btn" id="cl-clear-all">Clear</button>
          <span class="cl-count">${selectedCount} of ${totalCount}</span>
        </div>
      </div>

      <div class="cl-items" id="cl-items">
        ${emptyFilter}
        ${itemsHTML}
      </div>

      <div class="cl-footer">
        <button class="cl-create-btn" id="cl-create" ${createDisabled}>
          ${createLabel}
        </button>
      </div>
    </div>
  `
}

function renderSkeletonRows(count: number): string {
  const row = `
    <div class="cl-skeleton-row">
      <div class="cl-skel-line cl-skel-short"></div>
      <div class="cl-skel-line cl-skel-long"></div>
      <div class="cl-skel-line cl-skel-medium"></div>
    </div>
  `
  return `<div class="cl-skeleton">${row.repeat(count)}</div>`
}

export function getCommentListCSS(): string {
  return `
    ${getCommentItemCSS()}

    .comment-list {
      display: flex;
      flex-direction: column;
      height: 100%;
    }

    .cl-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 10px 16px 8px;
      border-bottom: 1px solid var(--figma-color-border, #ebebeb);
    }

    .cl-page-header {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .cl-page-label {
      font-size: 11px;
      font-weight: 400;
      color: var(--figma-color-text-secondary, #888);
    }

    .cl-page-name {
      font-size: 12px;
      font-weight: 600;
      color: var(--figma-color-text, #333);
    }

    .cl-toolbar-actions {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .cl-refresh {
      font-size: 14px;
      color: #18a0fb;
      text-decoration: none;
      cursor: pointer;
      opacity: 0.8;
    }
    .cl-refresh:hover { opacity: 1; }

    .cl-back {
      font-size: 11px;
      color: #18a0fb;
      text-decoration: none;
    }
    .cl-back:hover { text-decoration: underline; }

    .cl-controls {
      padding: 8px 16px;
      border-bottom: 1px solid var(--figma-color-border, #ebebeb);
    }

    .cl-filter-input {
      width: 100%;
      height: 26px;
      padding: 0 8px;
      border: 1px solid var(--figma-color-border, #d0d0d0);
      border-radius: 4px;
      font-size: 11px;
      font-family: inherit;
      background: var(--figma-color-bg, #fff);
      color: var(--figma-color-text, #333);
      margin-bottom: 8px;
      outline: none;
    }
    .cl-filter-input:focus { border-color: #18a0fb; }

    .cl-bulk-actions {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .cl-bulk-btn {
      padding: 3px 8px;
      border: 1px solid var(--figma-color-border, #d0d0d0);
      border-radius: 3px;
      background: transparent;
      font-size: 11px;
      font-family: inherit;
      color: var(--figma-color-text, #333);
      cursor: pointer;
    }
    .cl-bulk-btn:hover { background: var(--figma-color-bg-secondary, #f0f0f0); }

    .cl-count {
      font-size: 11px;
      color: var(--figma-color-text-secondary, #888);
      margin-left: auto;
    }

    .cl-items {
      flex: 1;
      overflow-y: auto;
      padding: 4px 16px;
    }

    .cl-filter-empty {
      padding: 16px 0;
      font-size: 12px;
      color: var(--figma-color-text-secondary, #888);
      text-align: center;
    }

    .cl-footer {
      padding: 12px 16px;
      border-top: 1px solid var(--figma-color-border, #ebebeb);
    }

    .cl-create-btn {
      width: 100%;
      height: 32px;
      border: none;
      border-radius: 6px;
      font-size: 13px;
      font-weight: 500;
      font-family: inherit;
      cursor: pointer;
      transition: background 0.15s, opacity 0.15s;
    }

    .cl-create-btn:enabled {
      background: #18a0fb;
      color: #fff;
    }
    .cl-create-btn:enabled:hover { background: #0d8fe0; }

    .cl-create-btn:disabled {
      background: var(--figma-color-bg-disabled, #e0e0e0);
      color: var(--figma-color-text-disabled, #999);
      cursor: not-allowed;
    }

    /* Skeleton loader */
    .cl-skeleton { padding: 4px 16px; }

    .cl-skeleton-row {
      padding: 12px 0;
      border-bottom: 1px solid var(--figma-color-border, #ebebeb);
    }

    .cl-skel-line {
      height: 10px;
      background: var(--figma-color-bg-secondary, #f0f0f0);
      border-radius: 4px;
      margin-bottom: 6px;
      animation: cl-pulse 1.4s ease-in-out infinite;
    }

    .cl-skel-short  { width: 40%; }
    .cl-skel-long   { width: 90%; }
    .cl-skel-medium { width: 65%; margin-bottom: 0; }

    @keyframes cl-pulse {
      0%, 100% { opacity: 1; }
      50%       { opacity: 0.4; }
    }

    /* Error state */
    .cl-error-state {
      padding: 24px 16px;
      text-align: center;
    }

    .cl-error-text {
      font-size: 12px;
      color: #f24822;
      margin-bottom: 12px;
      line-height: 1.4;
    }

    .cl-retry-btn {
      padding: 6px 16px;
      border: 1px solid #18a0fb;
      border-radius: 4px;
      background: transparent;
      color: #18a0fb;
      font-size: 12px;
      font-family: inherit;
      cursor: pointer;
    }
    .cl-retry-btn:hover { background: #f0f8ff; }

    /* Empty state */
    .cl-empty-state {
      padding: 32px 16px;
      text-align: center;
    }

    .cl-empty-icon {
      font-size: 32px;
      margin-bottom: 12px;
    }

    .cl-empty-title {
      font-size: 13px;
      font-weight: 600;
      color: var(--figma-color-text, #333);
      margin-bottom: 8px;
    }

    .cl-empty-desc {
      font-size: 12px;
      color: var(--figma-color-text-secondary, #666);
      line-height: 1.5;
    }
  `
}

export function attachCommentListHandlers(props: CommentListProps): void {
  const refreshBtn = document.getElementById('cl-refresh')
  if (refreshBtn) {
    refreshBtn.addEventListener('click', e => { e.preventDefault(); props.onRetryLoad() })
  }

  const backLink = document.getElementById('cl-back')
  if (backLink) {
    backLink.addEventListener('click', e => { e.preventDefault(); props.onBack() })
  }

  const filterInput = document.getElementById('cl-author-filter') as HTMLInputElement | null
  if (filterInput) {
    filterInput.addEventListener('input', () => {
      props.onAuthorFilterChange(filterInput.value)
    })
  }

  const selectAllBtn = document.getElementById('cl-select-all')
  if (selectAllBtn) {
    selectAllBtn.addEventListener('click', props.onSelectAll)
  }

  const clearAllBtn = document.getElementById('cl-clear-all')
  if (clearAllBtn) {
    clearAllBtn.addEventListener('click', props.onClearAll)
  }

  const createBtn = document.getElementById('cl-create') as HTMLButtonElement | null
  if (createBtn) {
    createBtn.addEventListener('click', () => {
      if (!createBtn.disabled) props.onCreateCards()
    })
  }

  const retryBtn = document.getElementById('cl-retry')
  if (retryBtn) {
    retryBtn.addEventListener('click', props.onRetryLoad)
  }

  // Attach per-item handlers for all visible comment items
  const itemContainer = document.getElementById('cl-items')
  if (itemContainer) {
    // Apply author filter to determine which comments are rendered
    const authorFilter = props.authorFilter.trim()
    const visibleComments = authorFilter
      ? props.comments.filter(c =>
          c.user.handle.toLowerCase().includes(authorFilter.toLowerCase())
        )
      : props.comments

    visibleComments.forEach(comment => {
      attachCommentItemHandlers({
        comment,
        isSelected: props.selectedCommentIds.has(comment.id),
        note: props.commentNotes.get(comment.id) ?? '',
        onToggle: props.onToggleComment,
        onNoteChange: props.onNoteChange,
      })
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
