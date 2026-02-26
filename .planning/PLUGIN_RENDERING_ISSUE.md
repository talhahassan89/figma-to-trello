# Plugin UI Rendering Issue — Investigation Guide

**Status:** BLOCKING Phase 1 Plans 03-04
**Date:** 2026-02-26
**Impact:** Cannot verify auth form or status UI until resolved

---

## Problem Statement

Plugin UI code is not executing inside Figma Desktop's plugin sandbox.

### Symptoms

1. HTML file loads successfully (confirmed: basic HTML with plain text renders fine)
2. `build/ui.js` JavaScript file loads without 404 errors
3. **BUT:** No JavaScript code from `ui.js` executes
   - No `console.log` statements appear in plugin console
   - No DOM manipulation occurs
   - Plugin window remains blank

### What We've Tried

| Approach | Result | Notes |
|----------|--------|-------|
| Preact + create-figma-plugin | ❌ Fails | Permission policy violations; no code execution |
| Vanilla JS + create-figma-plugin | ❌ Fails | Same result; framework not the issue |
| Basic HTML (no JS) | ✅ Works | Confirms HTML/iframe loads fine |
| Direct `<script>` tag in HTML | ❌ Fails | Script loads but doesn't execute |
| Added `console.log` at top of ui.js | ❌ No output | Code not running at all |

### Hypothesis

The issue is likely **one of these:**

1. **Build Output Structure** — `create-figma-plugin` creates an IIFE (immediately invoked function expression) that may not execute in Figma's sandbox context
2. **Sandbox Execution Policy** — Figma's iframe sandbox has stricter CSP or execution restrictions than expected
3. **Manifest Configuration** — Something in `manifest.json` prevents the UI script from executing
4. **Plugin API Incompatibility** — The way `create-figma-plugin` structures plugin code may be incompatible with how Figma loads UI

---

## Investigation Steps

### Step 1: Verify Figma Plugin Documentation
- [ ] Check official [Figma plugin documentation](https://www.figma.com/plugin-docs/) for proper UI structure
- [ ] Look for examples of HTML + JavaScript UI plugins (not React/Preact)
- [ ] Check if there are specific requirements for script execution context

### Step 2: Try Official Figma UI Template
- [ ] Create a minimal plugin using Figma's official starter template
- [ ] Test if a simple `console.log` executes from the official template
- [ ] If it works, compare structure to our setup

### Step 3: Examine Manifest Configuration
- [ ] Verify `manifest.json` settings are correct for UI plugins
- [ ] Check if `ui` field should point to HTML or JS file
- [ ] Look for any CSP (Content Security Policy) settings that might block script execution

### Step 4: Investigate create-figma-plugin Output
- [ ] Read the actual `build/ui.js` IIFE structure more carefully
- [ ] Check if the IIFE has the right closure variables
- [ ] See if there's a way to manually invoke or patch the IIFE

### Step 5: Try Direct HTML Approach
- [ ] Write HTML file directly without build tool
- [ ] Embed JavaScript inline in the HTML file (not external src)
- [ ] Test if inline `<script>` tags execute

### Step 6: Check Figma's Plugin Console
- [ ] Look for hidden error messages (scroll up/down)
- [ ] Check if there are any warnings about CSP or script loading
- [ ] Try executing code directly in console to see if JS works at all

---

## Possible Solutions (In Order of Likelihood)

### Solution A: Use Official Figma UI Approach
**If:** Official template works where ours doesn't
**Then:**
1. Rewrite UI using official template structure
2. Copy message bridge code to new template
3. Test

### Solution B: Inline JavaScript in HTML
**If:** External `<script src>` doesn't work but inline `<script>` does
**Then:**
1. Embed all JavaScript directly in `build/ui.html`
2. Remove the separate `ui.js` file reference
3. Rebuild to embed code in HTML instead

### Solution C: Patch Build Output
**If:** Issue is with create-figma-plugin IIFE structure
**Then:**
1. Post-process `build/ui.js` after build
2. Wrap IIFE in a different structure or add manual invocation
3. Test patched version

### Solution D: Switch Build Tools
**If:** create-figma-plugin is fundamentally incompatible
**Then:**
1. Use esbuild or rollup directly instead
2. Manually configure HTML generation
3. Have full control over output structure

---

## Next Steps

1. **Before investigating:** Get clarification on whether basic `console.log` works in ANY Figma plugin context
2. **Start with Step 1:** Check official Figma plugin docs for UI requirements
3. **Quick win:** Try official template to see if it works
4. **Then:** Compare and adapt our code to working approach

---

## Code References

**Files involved:**
- `manifest.json` — Plugin configuration
- `build/ui.html` — HTML wrapper we generate
- `build/ui.js` — Bundled UI code (IIFE structure)
- `src/ui.tsx` — Source of UI code (now vanilla JS)

**Key question:** Why does basic HTML work but `<script>` tags don't execute?
