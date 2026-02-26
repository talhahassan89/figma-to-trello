// Vanilla HTML/JS UI - no framework dependencies to avoid bundler permission policy issues
// This file contains pure JavaScript that will be compiled to ui.js by the build tool

console.log('UI module starting')

import type { UIMessage, SandboxMessage } from './types/messages'

console.log('Imports complete')

// Helper: send a typed message to the sandbox
function sendToSandbox(msg: UIMessage) {
  parent.postMessage({ pluginMessage: msg }, '*')
}

// CORS test: verify both APIs are reachable from inside the plugin iframe
async function runCorsTest(): Promise<{
  figmaOk: boolean
  trelloOk: boolean
  figmaStatus: number
  trelloStatus: number
  figmaError?: string
  trelloError?: string
}> {
  let figmaOk = false
  let trelloOk = false
  let figmaStatus = 0
  let trelloStatus = 0
  let figmaError: string | undefined
  let trelloError: string | undefined

  try {
    const figmaRes = await fetch('https://api.figma.com/v1/me', {
      headers: { 'X-Figma-Token': 'cors-test-invalid-token' }
    })
    figmaStatus = figmaRes.status
    figmaOk = figmaRes.status === 401 || figmaRes.status === 403 || figmaRes.status === 200
  } catch (e) {
    figmaError = String(e)
    figmaOk = false
  }

  try {
    const trelloRes = await fetch('https://api.trello.com/1/members/me?key=cors-test-invalid&token=cors-test-invalid')
    trelloStatus = trelloRes.status
    trelloOk = trelloRes.status === 401 || trelloRes.status === 403 || trelloRes.status === 200
  } catch (e) {
    trelloError = String(e)
    trelloOk = false
  }

  return { figmaOk, trelloOk, figmaStatus, trelloStatus, figmaError, trelloError }
}

// Initialize UI elements
console.log('About to initialize UI')

const appContainer = document.getElementById('app')
console.log('App container:', appContainer)

if (appContainer) {
  // Create UI structure
  const html = `
    <div style="padding: 16px; font-family: sans-serif; font-size: 12px;">
      <h3 style="margin: 0 0 8px; font-size: 14px;">Phase 1 — Bridge & CORS Test</h3>
      <p><strong>Sandbox bridge:</strong> <span id="bridge-result">Waiting for sandbox...</span></p>
      <p><strong>CORS test:</strong> <span id="cors-result">Starting CORS test...</span></p>
      <p style="color: #888; font-size: 11px;">Both should show "CORS OK" before proceeding to Plan 03.</p>
    </div>
  `
  appContainer.innerHTML = html
  console.log('UI initialized')

  // Set up message receiver from sandbox
  const handleMessage = async (event: MessageEvent) => {
    const msg = event.data?.pluginMessage as SandboxMessage | undefined
    if (!msg) return

    const bridgeEl = document.getElementById('bridge-result')
    const corsEl = document.getElementById('cors-result')

    if (msg.type === 'STORED_TOKENS') {
      if (bridgeEl) {
        bridgeEl.textContent = `Bridge OK — figmaPat: ${msg.figmaPat ? 'found' : 'empty'}, trelloApiKey: ${msg.trelloApiKey ? 'found' : 'empty'}, trelloToken: ${msg.trelloToken ? 'found' : 'empty'}`
      }
    }

    if (msg.type === 'CORS_TEST_READY') {
      const result = await runCorsTest()
      if (corsEl) {
        corsEl.textContent =
          `Figma API: ${result.figmaOk ? 'CORS OK' : 'CORS FAIL'} (HTTP ${result.figmaStatus}${result.figmaError ? ' — ' + result.figmaError : ''}) | ` +
          `Trello API: ${result.trelloOk ? 'CORS OK' : 'CORS FAIL'} (HTTP ${result.trelloStatus}${result.trelloError ? ' — ' + result.trelloError : ''})`
      }
    }

    if (msg.type === 'TOKENS_SAVED') {
      if (bridgeEl) {
        bridgeEl.textContent = 'TOKENS_SAVED received — storage round-trip confirmed'
      }
    }

    if (msg.type === 'TOKENS_CLEARED') {
      if (bridgeEl) {
        bridgeEl.textContent = 'TOKENS_CLEARED received — logout round-trip confirmed'
      }
    }
  }

  window.onmessage = handleMessage

  // Trigger CORS test via sandbox
  console.log('Sending CORS_TEST_REQUEST to sandbox')
  sendToSandbox({ type: 'CORS_TEST_REQUEST' })

  console.log('UI setup complete')
} else {
  console.error('App container not found!')
}
