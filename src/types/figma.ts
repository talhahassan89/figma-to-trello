// Figma REST API response types
// Reference: GET /v1/files/:file_key/comments

export interface FigmaCommentUser {
  handle: string      // Display name
  img_url: string     // Avatar URL
}

export interface FigmaCommentClientMeta {
  node_id: string     // ID of the Figma node the comment is pinned to
  node_offset?: {
    x: number
    y: number
  }
}

export interface FigmaComment {
  id: string
  message: string                     // The comment text
  created_at: string                  // ISO 8601 timestamp
  resolved_at: string | null          // null = unresolved
  user: FigmaCommentUser
  client_meta: FigmaCommentClientMeta | null  // null = file-level comment
  order_id: string
  parent_id: string                   // Empty string = top-level; non-empty = reply
}

export interface FigmaCommentsResponse {
  comments: FigmaComment[]
}

// FigmaComment enriched with sandbox-resolved node name
// Returned by the FILTER_COMMENTS_FOR_PAGE → PAGE_COMMENTS round-trip
export interface EnrichedComment extends FigmaComment {
  nodeName?: string   // Name of the node the comment is pinned to (resolved in sandbox)
}
