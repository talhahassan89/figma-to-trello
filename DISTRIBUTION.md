# Distributing v1.0.0 to Beta Testers

Two options for sharing the release:

## Option 1: Git Clone (for technical testers or those who want automatic updates)

Testers clone the repository and import the manifest:
```
1. git clone https://github.com/[your-repo]/figma-to-trello
2. cd figma-to-trello
3. Open Figma Desktop
4. Plugins → Development → Import plugin from manifest...
5. Select manifest.json from the cloned directory
```

Advantage: `git pull` to get updates.

## Option 2: Zip Distribution (for non-technical testers, one-time install)

```
1. Zip the figma-to-trello-v1.0.0/ directory
2. Email or host the zip file
3. Testers extract the zip
4. Follow README.md Installation section
5. Import plugin from extracted manifest.json
```

Advantage: Simpler, no git knowledge required.

## Sharing Instructions

Include with the release package:
- Link to README.md (installation, setup, troubleshooting)
- Link to RELEASE-NOTES.md (what's included, known limitations)
- Link to GitHub Issues for feedback/bug reports
- Beta feedback deadline (optional)

## Feedback Channel

Create a GitHub Issues template or email address for beta feedback. Collect:
- What worked well
- What was confusing
- Any bugs or errors encountered
- Feature requests for v1.1

## Post-Release

After collecting beta feedback:
1. Fix any critical bugs in a v1.0.1 patch release
2. Plan v1.1 based on feedback themes
3. Update ROADMAP.md with v1.1 scope

---

This documentation file is not distributed to users. It's a reference for you on how to share the plugin.
