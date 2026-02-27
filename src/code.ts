import type { UIMessage, SandboxMessage } from './types/messages'

export default async function () {
  figma.showUI(__html__, { width: 360, height: 520, themeColors: true })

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
  }

  figma.on('close', () => figma.closePlugin())
}
