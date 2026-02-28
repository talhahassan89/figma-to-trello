/**
 * Figma API validation service.
 * Validates Personal Access Tokens by calling the Figma REST API.
 * Includes exponential backoff retry logic for network resilience.
 */

import type { FigmaCommentsResponse } from '../types/figma'

export interface ValidateFigmaPatResult {
  valid: boolean;
  name?: string;
  error?: string;
}

const FIGMA_ME_URL = "https://api.figma.com/v1/me";
const TIMEOUT_MS = 10_000;
const MAX_RETRIES = 3;

/**
 * Performs a single fetch attempt with a 10-second timeout.
 */
async function fetchWithTimeout(pat: string): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(FIGMA_ME_URL, {
      method: "GET",
      headers: {
        "X-Figma-Token": pat,
      },
      signal: controller.signal,
    });
    return response;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Validates a Figma Personal Access Token by calling GET /v1/me.
 *
 * Returns {valid: true, name} on HTTP 200.
 * Returns {valid: false, error} on HTTP 401/403 or network failure.
 * Retries up to 3 times with exponential backoff (1s → 2s → 4s) on
 * transient network errors (not on auth failures).
 */
export async function validateFigmaPat(
  pat: string
): Promise<ValidateFigmaPatResult> {
  let lastError: string = "Network error - check connection";

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    // Wait before retry (skip delay on first attempt)
    if (attempt > 0) {
      const delayMs = Math.pow(2, attempt - 1) * 1000; // 1s, 2s, 4s
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }

    try {
      const response = await fetchWithTimeout(pat);

      if (response.status === 200) {
        const data = await response.json();
        return { valid: true, name: data.name ?? data.email ?? "Unknown" };
      }

      if (response.status === 401 || response.status === 403) {
        // Auth failure — do not retry
        return { valid: false, error: "Invalid token" };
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

const FIGMA_COMMENTS_URL = (fileKey: string) =>
  `https://api.figma.com/v1/files/${encodeURIComponent(fileKey)}/comments`

export type GetCommentsResult =
  | {
      ok: true
      data: FigmaCommentsResponse
    }
  | {
      ok: false
      error: string
      rateLimited?: true
      authFailed?: true
    }

/**
 * Fetches all comments for a Figma file.
 * Returns the raw FigmaCommentsResponse — page-scoping is done in the sandbox.
 *
 * Error behaviour:
 *  - HTTP 401/403: returns authFailed error immediately (no retry)
 *  - HTTP 429: returns rateLimited error immediately (no retry — user must wait)
 *  - HTTP 5xx / timeout: retries up to 3 times with exponential backoff
 *  - Network failure: retries up to 3 times
 */
export async function getComments(
  fileKey: string,
  pat: string
): Promise<GetCommentsResult> {
  let lastError = 'Network error - check connection'

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    if (attempt > 0) {
      const delayMs = Math.pow(2, attempt - 1) * 1000 // 1s, 2s, 4s
      await new Promise(resolve => setTimeout(resolve, delayMs))
    }

    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)

    try {
      const response = await fetch(FIGMA_COMMENTS_URL(fileKey), {
        method: 'GET',
        headers: { 'X-Figma-Token': pat },
        signal: controller.signal,
      })

      if (response.status === 200) {
        const data = await response.json() as FigmaCommentsResponse
        return { ok: true, data }
      }

      if (response.status === 401 || response.status === 403) {
        return {
          ok: false,
          error: 'Your Figma PAT may have expired. Reconnect using the header to re-authenticate.',
          authFailed: true,
        }
      }

      if (response.status === 429) {
        return {
          ok: false,
          error: 'Figma is temporarily limiting requests. Please wait a moment and try again.',
          rateLimited: true,
        }
      }

      // Transient server error — retry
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
