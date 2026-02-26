const fs = require('fs');
const path = require('path');

const manifestPath = path.join(__dirname, '../manifest.json');
const uiJsPath = path.join(__dirname, '../build/ui.js');
const uiHtmlPath = path.join(__dirname, '../build/ui.html');

// Read the current manifest
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

// Create the HTML wrapper if ui.js exists
if (fs.existsSync(uiJsPath)) {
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
  </script>
  <script src="ui.js"></script>
</body>
</html>
`;

  fs.writeFileSync(uiHtmlPath, htmlContent, 'utf8');
  console.log('Created build/ui.html wrapper');
}

// Update the manifest to point to ui.html instead of ui.js
if (manifest.ui === 'build/ui.js') {
  manifest.ui = 'build/ui.html';
  fs.writeFileSync(manifestPath, JSON.stringify(manifest), 'utf8');
  console.log('Updated manifest.json to point to build/ui.html');
}
