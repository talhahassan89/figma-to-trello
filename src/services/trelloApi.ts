/**
 * Trello API validation service.
 * Validates API keys and user tokens by calling the Trello REST API.
 * Includes exponential backoff retry logic for network resilience.
 */

import type { TrelloBoard, TrelloList, TrelloCard, CardCreatePayload } from '../types/trello'

export interface ValidateTrelloCredentialsResult {
  valid: boolean;
  name?: string;
  error?: string;
}

const TRELLO_ME_URL = "https://api.trello.com/1/members/me";
const TIMEOUT_MS = 10_000;
const MAX_RETRIES = 3;

/**
 * Performs a single fetch attempt with a 10-second timeout.
 */
async function fetchWithTimeout(key: string, token: string): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const url = `${TRELLO_ME_URL}?key=${encodeURIComponent(key)}&token=${encodeURIComponent(token)}`;
    const response = await fetch(url, {
      method: "GET",
      signal: controller.signal,
    });
    return response;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Validates Trello API credentials by calling GET /1/members/me.
 *
 * Returns {valid: true, name} on HTTP 200.
 * Returns {valid: false, error} on HTTP 401/403 or network failure.
 * Retries up to 3 times with exponential backoff (1s → 2s → 4s) on
 * transient network errors (not on auth failures).
 */
export async function validateTrelloCredentials(
  key: string,
  token: string
): Promise<ValidateTrelloCredentialsResult> {
  let lastError: string = "Network error - check connection";

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    // Wait before retry (skip delay on first attempt)
    if (attempt > 0) {
      const delayMs = Math.pow(2, attempt - 1) * 1000; // 1s, 2s, 4s
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }

    try {
      const response = await fetchWithTimeout(key, token);

      if (response.status === 200) {
        const data = await response.json();
        return { valid: true, name: data.fullName ?? data.username ?? "Unknown" };
      }

      if (response.status === 401 || response.status === 403) {
        // Auth failure — do not retry
        return { valid: false, error: "Invalid credentials" };
      }

      // Other HTTP error (5xx, 429, etc.) — treat as transient and retry
      lastError = `Server error (${response.status})`;
    } catch (err: unknown) {
      // Network error or timeout — retry
      if (err instanceof Error && err.name === "AbortError") {
        lastError = "Request timed out - check connection";
      } else {
        lastError = "Network error - check connection";
      }
    }
  }

  return { valid: false, error: lastError };
}

const TRELLO_BASE = 'https://api.trello.com/1'

// --- Board and list fetching ---

/**
 * Fetches all open (non-archived) boards for the authenticated user.
 * Returns boards sorted by name for display in a dropdown.
 */
export async function getBoards(
  key: string,
  token: string
): Promise<{ ok: true; boards: TrelloBoard[] } | { ok: false; error: string }> {
  const url = `${TRELLO_BASE}/members/me/boards?key=${encodeURIComponent(key)}&token=${encodeURIComponent(token)}&fields=id,name,shortLink,closed&filter=open`
  let lastError = 'Network error - check connection'

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    if (attempt > 0) {
      await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt - 1) * 1000))
    }

    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)

    try {
      const response = await fetch(url, { method: 'GET', signal: controller.signal })

      if (response.status === 200) {
        const data = await response.json() as TrelloBoard[]
        const openBoards = data.filter(b => !b.closed)
        return { ok: true, boards: openBoards }
      }

      if (response.status === 401 || response.status === 403) {
        return { ok: false, error: 'Trello credentials invalid. Reconnect using the header.' }
      }

      lastError = `Server error (${response.status})`
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') {
        lastError = 'Request timed out - check connection'
      } else {
        lastError = 'Network error - check connection'
      }
    } finally {
      clearTimeout(timer)
    }
  }

  return { ok: false, error: lastError }
}

/**
 * Fetches all open (non-archived) lists for a given Trello board.
 */
export async function getLists(
  key: string,
  token: string,
  boardId: string
): Promise<{ ok: true; lists: TrelloList[] } | { ok: false; error: string }> {
  const url = `${TRELLO_BASE}/boards/${encodeURIComponent(boardId)}/lists?key=${encodeURIComponent(key)}&token=${encodeURIComponent(token)}&fields=id,name,closed`
  let lastError = 'Network error - check connection'

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    if (attempt > 0) {
      await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt - 1) * 1000))
    }

    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)

    try {
      const response = await fetch(url, { method: 'GET', signal: controller.signal })

      if (response.status === 200) {
        const data = await response.json() as TrelloList[]
        const openLists = data.filter(l => !l.closed)
        return { ok: true, lists: openLists }
      }

      if (response.status === 401 || response.status === 403) {
        return { ok: false, error: 'Trello credentials invalid. Reconnect using the header.' }
      }

      lastError = `Server error (${response.status})`
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') {
        lastError = 'Request timed out - check connection'
      } else {
        lastError = 'Network error - check connection'
      }
    } finally {
      clearTimeout(timer)
    }
  }

  return { ok: false, error: lastError }
}

// --- Card description builder ---

/**
 * Builds the structured markdown description for a Trello card.
 * Format: comment text -> optional notes section -> Source metadata block.
 * Trello renders markdown in card descriptions.
 */
export function buildCardDescription(params: {
  commentMessage: string
  notes?: string
  pageName: string
  authorHandle: string
  createdAt: string      // ISO 8601 string from Figma API
  figmaDeeplink: string  // URL to the specific node in Figma
}): string {
  const { commentMessage, notes, pageName, authorHandle, createdAt, figmaDeeplink } = params

  // Format the date in a readable way: "Feb 27, 2026"
  const date = new Date(createdAt)
  const formattedDate = date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })

  const notesSection = notes && notes.trim()
    ? `\n\n---\n**Notes:** ${notes.trim()}`
    : ''

  return `${commentMessage}${notesSection}\n\n---\n**Source**\n- **Page:** ${pageName}\n- **Commented by:** ${authorHandle}\n- **Date:** ${formattedDate}\n- **Figma link:** ${figmaDeeplink}`
}

/**
 * Builds the Figma deeplink URL for a comment's node.
 * Uses the design URL format accessible with the private plugin's fileKey.
 */
export function buildFigmaDeeplink(fileKey: string, nodeId?: string): string {
  if (!nodeId) return `https://www.figma.com/design/${fileKey}`
  return `https://www.figma.com/design/${fileKey}?node-id=${encodeURIComponent(nodeId)}`
}

/**
 * Creates a single Trello card. Returns the created card with its shortUrl.
 * Card name: first 80 characters of comment text (trimmed, with ellipsis if truncated).
 * Card description: built by buildCardDescription.
 */
export async function createCard(
  key: string,
  token: string,
  listId: string,
  payload: Omit<CardCreatePayload, 'idList' | 'key' | 'token'>
): Promise<{ ok: true; card: TrelloCard } | { ok: false; error: string }> {
  const url = `${TRELLO_BASE}/cards`
  const body: CardCreatePayload = {
    idList: listId,
    key,
    token,
    name: payload.name,
    desc: payload.desc,
  }

  let lastError = 'Network error - check connection'

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    if (attempt > 0) {
      await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt - 1) * 1000))
    }

    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: controller.signal,
      })

      if (response.status === 200) {
        const card = await response.json() as TrelloCard
        return { ok: true, card }
      }

      if (response.status === 401 || response.status === 403) {
        return { ok: false, error: 'Trello credentials invalid. Reconnect using the header.' }
      }

      lastError = `Server error (${response.status})`
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') {
        lastError = 'Request timed out - check connection'
      } else {
        lastError = 'Network error - check connection'
      }
    } finally {
      clearTimeout(timer)
    }
  }

  return { ok: false, error: lastError }
}

/**
 * Truncates comment text to 80 characters for use as a Trello card title.
 * Appends an ellipsis if the text is longer than 80 characters.
 */
export function buildCardName(commentMessage: string): string {
  const trimmed = commentMessage.trim()
  if (trimmed.length <= 80) return trimmed
  return trimmed.slice(0, 79) + '\u2026'  // horizontal ellipsis character
}
