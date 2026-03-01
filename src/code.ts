import type { UIMessage, SandboxMessage } from './types/messages'

export default async function () {
  figma.showUI('build/ui.html', { width: 360, height: 600, themeColors: true })

  // On plugin open: read all stored tokens and send to UI
  const figmaPat = await figma.clientStorage.getAsync('figma-pat') as string | undefined
  const trelloApiKey = await figma.clientStorage.getAsync('trello-api-key') as string | undefined
  const trelloToken = await figma.clientStorage.getAsync('trello-token') as string | undefined

  const storedMsg: SandboxMessage = { type: 'STORED_TOKENS', figmaPat, trelloApiKey, trelloToken }
  figma.ui.postMessage(storedMsg)

  figma.ui.onmessage = async (rawMsg: unknown) => {
    const msg = rawMsg as UIMessage

    if (msg.type === 'SAVE_TOKENS') {
      await figma.clientStorage.setAsync('figma-pat', msg.figmaPat)
      await figma.clientStorage.setAsync('trello-api-key', msg.trelloApiKey)
      await figma.clientStorage.setAsync('trello-token', msg.trelloToken)
      const reply: SandboxMessage = { type: 'TOKENS_SAVED' }
      figma.ui.postMessage(reply)
    }

    if (msg.type === 'GET_TOKENS') {
      const figmaPat = await figma.clientStorage.getAsync('figma-pat') as string | undefined
      const trelloApiKey = await figma.clientStorage.getAsync('trello-api-key') as string | undefined
      const trelloToken = await figma.clientStorage.getAsync('trello-token') as string | undefined
      const reply: SandboxMessage = { type: 'STORED_TOKENS', figmaPat, trelloApiKey, trelloToken }
      figma.ui.postMessage(reply)
    }

    if (msg.type === 'CLEAR_TOKENS') {
      await figma.clientStorage.deleteAsync('figma-pat')
      await figma.clientStorage.deleteAsync('trello-api-key')
      await figma.clientStorage.deleteAsync('trello-token')
      const reply: SandboxMessage = { type: 'TOKENS_CLEARED' }
      figma.ui.postMessage(reply)
    }

    if (msg.type === 'OPEN_URL') {
      figma.openExternal(msg.url)
    }

    if (msg.type === 'CORS_TEST_REQUEST') {
      // Signal UI to begin CORS test
      const reply: SandboxMessage = { type: 'CORS_TEST_READY' }
      figma.ui.postMessage(reply)
    }

    // Phase 2: Send file context (fileKey, pageId, pageName) to UI
    if (msg.type === 'GET_FILE_CONTEXT') {
      const reply: SandboxMessage = {
        type: 'FILE_CONTEXT',
        fileKey: figma.fileKey ?? undefined,
        pageId: figma.currentPage.id,
        pageName: figma.currentPage.name,
      }
      figma.ui.postMessage(reply)
    }

    // Phase 2: Filter comment list to current page via node parent chain traversal
    if (msg.type === 'FILTER_COMMENTS_FOR_PAGE') {
      const enriched = msg.comments
        .filter(comment => {
          // Exclude file-level comments (no node anchor) — cannot be page-scoped
          if (!comment.client_meta?.node_id) return false
          // Exclude resolved comments — already actioned
          if (comment.resolved_at !== null) return false
          // Exclude reply comments — only top-level comments are actionable
          if (comment.parent_id !== '') return false

          const node = figma.getNodeById(comment.client_meta.node_id)
          if (!node) return false

          // Walk up the parent chain to find the PAGE ancestor
          let current: BaseNode | null = node
          while (current && current.type !== 'PAGE') {
            current = (current as SceneNode).parent ?? null
          }
          return current?.id === figma.currentPage.id
        })
        .map(comment => {
          // Resolve node name for display (e.g. "Login Screen")
          const nodeId = comment.client_meta?.node_id
          const node = nodeId ? figma.getNodeById(nodeId) : null
          return {
            ...comment,
            nodeName: node?.name ?? undefined,
          }
        })

      const reply: SandboxMessage = {
        type: 'PAGE_COMMENTS',
        comments: enriched,
        pageName: figma.currentPage.name,
      }
      figma.ui.postMessage(reply)
    }

    // Phase 2: Persist board and list selection to clientStorage
    if (msg.type === 'SAVE_BOARD_SELECTION') {
      await figma.clientStorage.setAsync('trello-board-id', msg.boardId)
      await figma.clientStorage.setAsync('trello-list-id', msg.listId)
      const reply: SandboxMessage = { type: 'BOARD_SELECTION_SAVED' }
      figma.ui.postMessage(reply)
    }

    // Phase 2: Read saved board and list selection from clientStorage
    if (msg.type === 'GET_BOARD_SELECTION') {
      const boardId = await figma.clientStorage.getAsync('trello-board-id') as string | undefined
      const listId = await figma.clientStorage.getAsync('trello-list-id') as string | undefined
      const reply: SandboxMessage = { type: 'BOARD_SELECTION', boardId, listId }
      figma.ui.postMessage(reply)
    }
  }

  figma.on('close', () => figma.closePlugin())
}
