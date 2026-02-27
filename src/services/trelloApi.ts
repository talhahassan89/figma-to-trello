/**
 * Trello API validation service.
 * Validates API keys and user tokens by calling the Trello REST API.
 * Includes exponential backoff retry logic for network resilience.
 */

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
