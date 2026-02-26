console.log('UI module starting')

import { h, render } from 'preact'
import { useState, useEffect } from 'preact/hooks'
import type { UIMessage, SandboxMessage } from './types/messages'

console.log('Imports complete')

// Helper: send a typed message to the sandbox
function sendToSandbox(msg: UIMessage) {
  parent.postMessage({ pluginMessage: msg }, '*')
}

// CORS test: verify both APIs are reachable from inside the plugin iframe
// These hardcoded values are ONLY for the CORS test and will be replaced by user input in Plan 03.
// The tokens are intentionally invalid — we only care about the HTTP status code, not auth success.
// An HTTP 401/403 response proves CORS is NOT blocked (a CORS block produces a TypeError, not a status code).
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
    // 401/403 = CORS works, API reachable. TypeError = CORS blocked.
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

function App() {
  console.log('App component rendering')
  const [corsResult, setCorsResult] = useState<string>('Running CORS test...')
  const [bridgeResult, setBridgeResult] = useState<string>('Waiting for sandbox...')
  console.log('App state initialized')

  useEffect(() => {
    // Set up message receiver from sandbox
    const handleMessage = async (event: MessageEvent) => {
      const msg = event.data?.pluginMessage as SandboxMessage | undefined
      if (!msg) return

      if (msg.type === 'STORED_TOKENS') {
        setBridgeResult(
          `Bridge OK — figmaPat: ${msg.figmaPat ? 'found' : 'empty'}, trelloApiKey: ${msg.trelloApiKey ? 'found' : 'empty'}, trelloToken: ${msg.trelloToken ? 'found' : 'empty'}`
        )
      }

      if (msg.type === 'CORS_TEST_READY') {
        const result = await runCorsTest()
        setCorsResult(
          `Figma API: ${result.figmaOk ? 'CORS OK' : 'CORS FAIL'} (HTTP ${result.figmaStatus}${result.figmaError ? ' — ' + result.figmaError : ''}) | ` +
          `Trello API: ${result.trelloOk ? 'CORS OK' : 'CORS FAIL'} (HTTP ${result.trelloStatus}${result.trelloError ? ' — ' + result.trelloError : ''})`
        )
      }

      if (msg.type === 'TOKENS_SAVED') {
        setBridgeResult('TOKENS_SAVED received — storage round-trip confirmed')
      }

      if (msg.type === 'TOKENS_CLEARED') {
        setBridgeResult('TOKENS_CLEARED received — logout round-trip confirmed')
      }
    }

    window.onmessage = handleMessage

    // Trigger CORS test via sandbox (sandbox responds with CORS_TEST_READY which triggers actual fetches)
    sendToSandbox({ type: 'CORS_TEST_REQUEST' })

    return () => {
      window.onmessage = null
    }
  }, [])

  return (
    <div style={{ padding: 16, fontFamily: 'sans-serif', fontSize: 12 }}>
      <h3 style={{ margin: '0 0 8px' }}>Phase 1 — Bridge & CORS Test</h3>
      <p><strong>Sandbox bridge:</strong> {bridgeResult}</p>
      <p><strong>CORS test:</strong> {corsResult}</p>
      <p style={{ color: '#888' }}>Both should show "CORS OK" before proceeding to Plan 03.</p>
    </div>
  )
}

console.log('About to call render')
console.log('App container:', document.getElementById('app'))
render(<App />, document.getElementById('app')!)
console.log('Render called')
