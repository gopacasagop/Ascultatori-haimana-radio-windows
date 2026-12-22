const { contextBridge, ipcRenderer, webUtils } = require('electron');
const { pathToFileURL } = require('url');

contextBridge.exposeInMainWorld('gopStudio', {
  isElectron: true,
  toFileUrl: (filePath) => {
    if (!filePath) return '';
    try {
      return pathToFileURL(String(filePath)).href;
    } catch (_) {
      const norm = String(filePath).replace(/\\/g, '/');
      return encodeURI(norm.startsWith('/') ? `file://${norm}` : `file:///${norm}`);
    }
  },
  getPathForFile: (file) => {
    if (!file) return '';
    try {
      if (webUtils && typeof webUtils.getPathForFile === 'function') {
        return webUtils.getPathForFile(file) || '';
      }
    } catch (_) {}
    return file.path || '';
  },
  writeNowPlaying: (songTitle) => ipcRenderer.invoke('gop:write-now-playing', songTitle),
  showAbout: () => ipcRenderer.invoke('gop:show-about')
});
