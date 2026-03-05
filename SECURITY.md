# Security: Credential Handling

## Where are my credentials stored?

Your Figma PAT and Trello API key/token are stored securely in **Figma's clientStorage** — a per-user, encrypted storage provided by the Figma plugin sandbox. Credentials are:
- ✓ Stored only in your local Figma installation
- ✓ Not synced to any server
- ✓ Not saved in git or shared files
- ✓ Automatically cleared when you log out of the plugin

## What happens when I log out?

Clicking "Disconnect" in the plugin immediately:
1. Deletes your Figma PAT from clientStorage
2. Deletes your Trello API key from clientStorage
3. Deletes your Trello token from clientStorage
4. Clears your board/list selection
5. Returns the plugin to the auth form

Your credentials are completely removed and cannot be recovered.

## What does the plugin do with my credentials?

- **Figma PAT**: Sent to Figma's API to fetch comments from your current file
- **Trello API key + token**: Sent to Trello's API to fetch your boards, lists, and create cards

Both API calls happen directly from your computer. We do not store, log, or forward your credentials anywhere.

## What if I see an error message?

If authentication fails, error messages will guide you to the solution (e.g., "check your Figma PAT has file_comments:read permission") but will NOT display your actual token values.

## Best Practices

- Rotate your Trello API tokens periodically (Trello recommends every 90 days)
- Don't share your Figma PAT or Trello tokens with anyone
- If you suspect your credentials are compromised, regenerate them in Figma/Trello settings
- Don't share Figma plugins with others unless you trust them completely (they run in your file's context)

## Questions?

See README.md for credential setup and troubleshooting, or report security concerns via GitHub Issues.
