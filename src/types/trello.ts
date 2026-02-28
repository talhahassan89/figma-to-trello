// Trello REST API response types

export interface TrelloBoard {
  id: string
  name: string
  shortLink: string   // 8-character board identifier used in board URLs
  closed: boolean
}

export interface TrelloList {
  id: string
  name: string
  closed: boolean
}

export interface TrelloCard {
  id: string
  shortUrl: string    // Full card URL, e.g. https://trello.com/c/AbCdEfGh
  name: string
}

// Payload for card creation POST request
export interface CardCreatePayload {
  idList: string
  key: string
  token: string
  name: string        // First 80 chars of comment text
  desc: string        // Structured markdown description
}
