const fs = require('fs');
const path = require('path');

const manifestPath = path.join(__dirname, '../manifest.json');
const mainJsPath = path.join(__dirname, '../build/main.js');
const uiJsPath = path.join(__dirname, '../build/ui.js');
const uiHtmlPath = path.join(__dirname, '../build/ui.html');

// Read the current manifest
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

// Create the HTML wrapper if ui.js exists
if (fs.existsSync(uiJsPath)) {
  // Read ui.js and inline it into HTML (external scripts blocked in Figma sandbox)
  const uiJsContent = fs.readFileSync(uiJsPath, 'utf8');
  const htmlContent = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <style>
    * {
      box-sizing: border-box;
    }
    body {
      margin: 0;
      padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }
  </style>
</head>
<body>
  <div id="create-figma-plugin"><div id="app"></div></div>
  <script>
    __FIGMA_COMMAND__ = '';
    __SHOW_UI_DATA__ = undefined;
  </script>
  <script>
${uiJsContent}
  </script>
  <script>
    // Suppress any errors from the handler dispatcher trying to run in UI-only context
    // The ui.js IIFE will attempt to call a handler, but we're UI-only
    window.addEventListener('error', function(event) {
      if (event.message && event.message.includes('is not a function')) {
        event.preventDefault();
      }
    });
  </script>
</body>
</html>
`;

  fs.writeFileSync(uiHtmlPath, htmlContent, 'utf8');
  console.log('Created build/ui.html wrapper with inlined ui.js');

  // Also inject the HTML into main.js as __html__ so code.ts can call figma.showUI(__html__, ...)
  if (fs.existsSync(mainJsPath)) {
    let mainJsContent = fs.readFileSync(mainJsPath, 'utf8');

    // Escape the HTML for use in JavaScript string
    const escapedHtml = htmlContent
      .replace(/\\/g, '\\\\')
      .replace(/`/g, '\\`')
      .replace(/\$/g, '\\$');

    // Inject __html__ variable at the beginning
    const injectedMain = `var __html__=\`${escapedHtml}\`;` + mainJsContent;

    fs.writeFileSync(mainJsPath, injectedMain, 'utf8');
    console.log('Injected __html__ into build/main.js');
  }
}

// Update the manifest to point to ui.html instead of ui.js
if (manifest.ui === 'build/ui.js') {
  manifest.ui = 'build/ui.html';
  fs.writeFileSync(manifestPath, JSON.stringify(manifest), 'utf8');
  console.log('Updated manifest.json to point to build/ui.html');
}
