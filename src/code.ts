export default function () {
  figma.showUI(__html__, { width: 360, height: 520, themeColors: true })
  figma.on('close', () => figma.closePlugin())
}
