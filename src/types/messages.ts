// Messages sent FROM the UI thread TO the sandbox
export type UIMessage =
  | { type: 'SAVE_TOKENS'; figmaPat: string; trelloApiKey: string; trelloToken: string }
  | { type: 'GET_TOKENS' }
  | { type: 'CLEAR_TOKENS' }
  | { type: 'OPEN_URL'; url: string }   // Delegate openExternal to sandbox (has Figma API access)
  | { type: 'CORS_TEST_REQUEST' } // Used during CORS prototype test only

// Messages sent FROM the sandbox TO the UI thread
export type SandboxMessage =
  | { type: 'STORED_TOKENS'; figmaPat: string | undefined; trelloApiKey: string | undefined; trelloToken: string | undefined }
  | { type: 'TOKENS_SAVED' }
  | { type: 'TOKENS_CLEARED' }
  | { type: 'CORS_TEST_READY' } // Sandbox signals UI to begin CORS test

export type AuthState = 'LOADING' | 'UNAUTHENTICATED' | 'AUTHENTICATED' | 'TOKEN_INVALID'
