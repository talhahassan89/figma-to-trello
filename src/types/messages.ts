import type { FigmaComment, EnrichedComment } from './figma'

// Messages sent FROM the UI thread TO the sandbox
export type UIMessage =
  // --- Phase 1 (existing) ---
  | { type: 'SAVE_TOKENS'; figmaPat: string; trelloApiKey: string; trelloToken: string }
  | { type: 'GET_TOKENS' }
  | { type: 'CLEAR_TOKENS' }
  | { type: 'OPEN_URL'; url: string }
  | { type: 'CORS_TEST_REQUEST' }
  // --- Phase 2 additions ---
  | { type: 'GET_FILE_CONTEXT' }
  | { type: 'FILTER_COMMENTS_FOR_PAGE'; comments: FigmaComment[] }
  | { type: 'SAVE_BOARD_SELECTION'; boardId: string; listId: string }
  | { type: 'GET_BOARD_SELECTION' }

// Messages sent FROM the sandbox TO the UI thread
export type SandboxMessage =
  // --- Phase 1 (existing) ---
  | { type: 'STORED_TOKENS'; figmaPat: string | undefined; trelloApiKey: string | undefined; trelloToken: string | undefined }
  | { type: 'TOKENS_SAVED' }
  | { type: 'TOKENS_CLEARED' }
  | { type: 'CORS_TEST_READY' }
  // --- Phase 2 additions ---
  | { type: 'FILE_CONTEXT'; fileKey: string | undefined; pageId: string; pageName: string }
  | { type: 'PAGE_COMMENTS'; comments: EnrichedComment[]; pageName: string }
  | { type: 'BOARD_SELECTION'; boardId: string | undefined; listId: string | undefined }
  | { type: 'BOARD_SELECTION_SAVED' }
  | { type: 'PAGE_CHANGED'; pageId: string; pageName: string }

export type AuthState = 'LOADING' | 'UNAUTHENTICATED' | 'AUTHENTICATED' | 'TOKEN_INVALID'
