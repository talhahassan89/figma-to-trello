// BoardSelector component — Step 1 of the Phase 2 workflow
// Shows board and list dropdowns, pre-selects saved board/list, enables Continue when both selected

import type { TrelloBoard, TrelloList } from '../types/trello'

export interface BoardSelectorProps {
  // Data
  boards: TrelloBoard[]
  lists: TrelloList[]
  selectedBoardId: string
  selectedListId: string
  // Loading / error states
  boardsLoading: boolean
  boardsError: string
  listsLoading: boolean
  listsError: string
  // Callbacks
  onBoardChange: (boardId: string) => void
  onListChange: (listId: string) => void
  onContinue: () => void
  onRetryBoards: () => void
}

export function renderBoardSelector(props: BoardSelectorProps): string {
  const {
    boards, lists, selectedBoardId, selectedListId,
    boardsLoading, boardsError, listsLoading, listsError,
  } = props

  const continueDisabled = (!selectedBoardId || !selectedListId) ? 'disabled' : ''

  // Board dropdown content
  let boardDropdownContent: string
  if (boardsLoading) {
    boardDropdownContent = '<option disabled selected>Loading boards...</option>'
  } else if (boardsError) {
    boardDropdownContent = '<option disabled selected>Failed to load boards</option>'
  } else if (boards.length === 0) {
    boardDropdownContent = '<option disabled selected>No boards found</option>'
  } else {
    const placeholder = selectedBoardId
      ? ''
      : '<option value="" disabled selected>Select a board...</option>'
    const options = boards.map(b =>
      `<option value="${escapeAttr(b.id)}" ${b.id === selectedBoardId ? 'selected' : ''}>${escapeHtml(b.name)}</option>`
    ).join('')
    boardDropdownContent = placeholder + options
  }

  // List dropdown content
  const listDropdownDisabled = !selectedBoardId ? 'disabled' : ''
  let listDropdownContent: string
  if (!selectedBoardId) {
    listDropdownContent = '<option disabled selected>Select a board first</option>'
  } else if (listsLoading) {
    listDropdownContent = '<option disabled selected>Loading lists...</option>'
  } else if (listsError) {
    listDropdownContent = '<option disabled selected>Failed to load lists</option>'
  } else if (lists.length === 0) {
    listDropdownContent = '<option disabled selected>No lists on this board</option>'
  } else {
    const placeholder = selectedListId
      ? ''
      : '<option value="" disabled selected>Select a list...</option>'
    const options = lists.map(l =>
      `<option value="${escapeAttr(l.id)}" ${l.id === selectedListId ? 'selected' : ''}>${escapeHtml(l.name)}</option>`
    ).join('')
    listDropdownContent = placeholder + options
  }

  const boardErrorHTML = boardsError
    ? `<div class="bs-error">${escapeHtml(boardsError)}<button class="bs-retry-btn" id="bs-retry-boards">Retry</button></div>`
    : ''

  const listErrorHTML = listsError
    ? `<div class="bs-error">${escapeHtml(listsError)}</div>`
    : ''

  const listsEmptyNote = selectedBoardId && !listsLoading && !listsError && lists.length === 0
    ? '<p class="bs-empty-note">Add a list in Trello, then select a different board and back to refresh.</p>'
    : ''

  return `
    <div class="board-selector">
      <h2 class="bs-heading">Where should cards go?</h2>

      <div class="bs-field">
        <label class="bs-label" for="board-select">Trello board</label>
        <select
          id="board-select"
          class="bs-select ${boardsError ? 'bs-select-error' : ''}"
          ${boardsLoading || boardsError || boards.length === 0 ? 'disabled' : ''}
        >
          ${boardDropdownContent}
        </select>
        ${boardErrorHTML}
      </div>

      <div class="bs-field">
        <label class="bs-label" for="list-select">List</label>
        <select
          id="list-select"
          class="bs-select ${listsError ? 'bs-select-error' : ''}"
          ${listDropdownDisabled}
        >
          ${listDropdownContent}
        </select>
        ${listErrorHTML}
        ${listsEmptyNote}
      </div>

      <button class="bs-continue-btn" id="bs-continue" ${continueDisabled}>
        Continue
      </button>
    </div>
  `
}

export function getBoardSelectorCSS(): string {
  return `
    .board-selector {
      padding: 20px 16px;
    }

    .bs-heading {
      font-size: 15px;
      font-weight: 600;
      color: var(--figma-color-text, #333);
      margin-bottom: 20px;
    }

    .bs-field {
      margin-bottom: 16px;
    }

    .bs-label {
      display: block;
      font-size: 11px;
      font-weight: 600;
      color: var(--figma-color-text-secondary, #666);
      text-transform: uppercase;
      letter-spacing: 0.4px;
      margin-bottom: 6px;
    }

    .bs-select {
      width: 100%;
      height: 32px;
      padding: 0 8px;
      border: 1px solid var(--figma-color-border, #d0d0d0);
      border-radius: 4px;
      font-size: 12px;
      font-family: inherit;
      background: var(--figma-color-bg, #fff);
      color: var(--figma-color-text, #333);
      cursor: pointer;
      outline: none;
    }

    .bs-select:focus {
      border-color: #18a0fb;
    }

    .bs-select:disabled {
      opacity: 0.6;
      cursor: not-allowed;
      background: var(--figma-color-bg-secondary, #f5f5f5);
    }

    .bs-select-error {
      border-color: #f24822;
    }

    .bs-error {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-top: 6px;
      font-size: 11px;
      color: #f24822;
    }

    .bs-retry-btn {
      padding: 2px 8px;
      border: 1px solid #f24822;
      border-radius: 3px;
      background: transparent;
      color: #f24822;
      font-size: 11px;
      font-family: inherit;
      cursor: pointer;
    }
    .bs-retry-btn:hover { background: #fff3f0; }

    .bs-empty-note {
      margin-top: 6px;
      font-size: 11px;
      color: var(--figma-color-text-secondary, #888);
      line-height: 1.4;
    }

    .bs-continue-btn {
      width: 100%;
      height: 32px;
      margin-top: 8px;
      border: none;
      border-radius: 6px;
      font-size: 13px;
      font-weight: 500;
      font-family: inherit;
      cursor: pointer;
      transition: background 0.15s, opacity 0.15s;
    }

    .bs-continue-btn:enabled {
      background: #18a0fb;
      color: #fff;
    }

    .bs-continue-btn:enabled:hover { background: #0d8fe0; }

    .bs-continue-btn:disabled {
      background: var(--figma-color-bg-disabled, #e0e0e0);
      color: var(--figma-color-text-disabled, #999);
      cursor: not-allowed;
    }
  `
}

export function attachBoardSelectorHandlers(props: BoardSelectorProps): void {
  const boardSelect = document.getElementById('board-select') as HTMLSelectElement | null
  if (boardSelect) {
    boardSelect.addEventListener('change', () => {
      props.onBoardChange(boardSelect.value)
    })
  }

  const listSelect = document.getElementById('list-select') as HTMLSelectElement | null
  if (listSelect) {
    listSelect.addEventListener('change', () => {
      props.onListChange(listSelect.value)
    })
  }

  const continueBtn = document.getElementById('bs-continue') as HTMLButtonElement | null
  if (continueBtn) {
    continueBtn.addEventListener('click', () => {
      if (!continueBtn.disabled) props.onContinue()
    })
  }

  const retryBtn = document.getElementById('bs-retry-boards') as HTMLButtonElement | null
  if (retryBtn) {
    retryBtn.addEventListener('click', props.onRetryBoards)
  }
}

// Escape helpers (same pattern as ui.tsx)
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
