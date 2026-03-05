# Figma to Trello Plugin

## What This Plugin Does

Convert design review comments into Trello cards automatically. During design reviews and stakeholder calls, you add quick comments to Figma components. After the call, open the plugin, select which comments matter, and create Trello cards with full context — comment text, your notes, a link back to the Figma file, the page name, and a timestamp. No more manual transcription or lost feedback.

For more details about the workflow and use cases, see [PROJECT.md](.planning/PROJECT.md).

## Prerequisites

You need three things:

- **Figma Desktop app** (not Figma in a web browser — development plugins only work in Desktop)
- **Figma account** with permission to create a personal access token (most accounts can do this)
- **Trello account** (free plan is fine)

No coding experience required. These are personal-use plugins with just a few credential setup steps.

## Installation

Development plugins in Figma are not installed from an app store. Instead, you import them directly from a configuration file. Here's how:

1. **Download or clone this repository** to your computer
   - If you have `git` installed, run: `git clone https://github.com/yourusername/figma-to-trello.git`
   - Or download the ZIP file from the repository and extract it

2. **Open the Figma Desktop app** (not Figma in your browser)

3. **Open any Figma file** in Figma Desktop (you need an active file open to access the plugin menu)

4. **Import the plugin:**
   - Click the menu icon (three horizontal lines, top-left of Figma)
   - Go to **Plugins** → **Development** → **Import plugin from manifest...**
   - Navigate to the folder you downloaded/cloned and select the `manifest.json` file
   - Click "Import"

5. **The plugin is now installed!**
   - You'll see it in: **Plugins** → **Development** → **Figma to Trello**
   - Click it to open the plugin

The plugin appears in the "Development" submenu because it uses private Figma APIs (only available to development plugins, not plugins published in Figma's Community marketplace). This is normal.

## Getting Your Credentials

Before you can use the plugin, you need to provide it with two sets of credentials: one for Figma, one for Trello. The plugin will validate them before saving.

### Figma Personal Access Token (PAT)

1. **Log in to figma.com** in a web browser
2. **Click your profile picture** (top-left corner of the page)
3. **Select Settings**
4. **Click the Security tab** (on the left sidebar)
5. **Click "Generate new token"** button
6. **Name the token** something memorable like "Figma to Trello Plugin"
7. **Set the expiration** (I recommend "No expiration" for convenience, but you can choose a shorter lifespan)
8. **Select the scope: `file_comments:read`** — This is crucial. Without this permission, the plugin cannot read comments from your files even if your token is otherwise valid.
9. **Click Generate**
10. **Copy the token immediately** — Figma only shows this once. If you close this page without copying, you'll need to generate a new token.
11. **Paste it into the plugin's Figma PAT field**

**Important:** The `file_comments:read` scope is required. If you create a token without this scope, the plugin will reject it with an "Invalid token" error when you try to fetch comments, even though the token itself is technically valid.

### Trello API Key and Token

The plugin guides you through this with clickable help links:

1. **Open the plugin auth form**
2. **Click the "?" next to the "API Key" field** — This opens Trello's Power-Ups admin page
3. **In Trello, click "New"** under "Your Apps" section
4. **Give it a name** like "Figma to Trello" and confirm
5. **Copy your API Key** (shown on the screen after creation)
6. **Paste the API Key into the plugin's API Key field**
7. **In the plugin, enter your Trello username** in the User Token field
8. **Click "Generate Token"** in the plugin (or manually authorize via the auth link)
9. **Copy the token** (a long string of characters) from Trello's result page
10. **Paste it into the plugin's Token field**

**How to find your credentials if you already created them:**
- **API Key:** Log in to https://trello.com/power-ups/admin and look in "Your Apps"
- **Token:** Once you have an API Key, copy the token link from the same page

**Keep your token safe:** The token gives full access to your Trello account from this plugin. Don't share it or commit it to version control.

## Basic Workflow

Once you've installed the plugin and entered your credentials, here's how to use it:

1. **Open Figma Desktop** and a Figma file with comments
2. **Open the plugin** (Plugins → Development → Figma to Trello)
3. **On first run, enter your credentials** (Figma PAT and Trello API key + token)
   - The plugin will validate them immediately
   - If validation fails, check that you used the right credentials and try again
4. **Select a destination Trello board** from the dropdown
5. **Select a destination list** within that board
6. **The plugin fetches comments** from the current page in Figma
   - You'll see a list of all unresolved, top-level comments on this page
   - Each comment shows the component name, who wrote it, when, and the comment text
7. **Check the boxes** of comments you want to turn into Trello cards
   - (Optional) Add extra notes to any comment by clicking the notes icon
8. **Click "Create cards"**
   - The plugin shows progress as it creates each card
   - Each card includes the comment text, your notes, a direct link back to the component in Figma, the page name, and the date
9. **See the success screen** with links to the cards just created
   - You can click any card link to view it in Trello
   - You can click "View board in Trello" to see your entire board
10. **When you're done with one page, go to the next page in Figma and click "Create more cards"**
    - The plugin fetches comments from the new page
    - Repeat steps 7–9

## Troubleshooting

If you hit an error, this section should help.

| Symptom | Cause | Solution |
|---------|-------|----------|
| **"Invalid token" error on Figma PAT field** | Your PAT is expired, revoked, or was created without the `file_comments:read` scope | Regenerate a new PAT. Go to figma.com → Settings → Security → Generate new token. Make sure to select `file_comments:read` scope. |
| **"Invalid credentials" error on Trello field** | Your Trello API key or token is wrong or expired | Generate new Trello credentials. Go to https://trello.com/power-ups/admin and copy the API key. Then click "Token" to authorize and get a new token. |
| **"Couldn't fetch comments — check your Figma PAT"** (error appears after board select) | Your Figma PAT was revoked or expired since you last used the plugin | Click the Figma badge in the plugin header to reconnect, enter your Figma PAT again, and select board + list. |
| **"Couldn't create cards — check your Trello API Key and Token"** | Your Trello token expired or is invalid | Click the Trello badge in the plugin header, re-enter your Trello API key and token, and try creating cards again. |
| **Comments show from the wrong page** | You switched pages in Figma while the plugin was open, and the comments didn't update automatically | Click "Refresh" or close the plugin and reopen it. In v1.0.0, the plugin now automatically updates comments when you switch pages. |
| **No comments showing** | The current page has no unresolved, top-level comments (file-level comments are excluded by design) | Make sure you're on a page that has comments. Resolved comments are hidden. File-level comments (not anchored to a component) are not shown. |
| **Plugin doesn't appear in the menu after import** | You may have used the wrong file during import, or you're using Figma in a web browser (only Figma Desktop supports development plugins) | Re-import the plugin using Figma Desktop: Plugins → Development → Import plugin from manifest, then select the `manifest.json` file. |

## Known Limitations

These are intentional design choices in v1.0.0. Multi-platform and advanced features are planned for v1.1.

- **Comments don't sync in real time** — The plugin exports comments on demand, not in real time. If someone adds a comment while you have the plugin open, you need to refresh to see it.
- **No export history** — The plugin doesn't track which comments you've already exported. If you run the workflow twice on the same page, you might create duplicate cards.
- **Trello only** — v1.0.0 supports Trello. Support for Asana, MeisterTask, and Monday.com is planned for v1.1.
- **Private plugin only** — The plugin is distributed as a development plugin that you import yourself. It's not available in Figma's Community marketplace.
- **File-level comments are excluded** — Comments not attached to a specific component are hidden by design to keep the focus narrow.
- **One file at a time** — The plugin exports comments from one Figma file at a time. Bulk multi-file export is not supported.

## Getting Help

If you hit a problem not covered in this guide:

1. **Check the troubleshooting table above** — most issues are credential-related
2. **Double-check your credentials** — PAT scope, token expiration, API key validity
3. **Report the issue** — If you think you found a bug, open an issue on GitHub or contact the maintainer with:
   - What you were doing when the error occurred
   - The exact error message
   - Your Figma Desktop version (check: Figma menu → About Figma)
   - Your operating system

Thank you for using this plugin. Your feedback helps make it better.
