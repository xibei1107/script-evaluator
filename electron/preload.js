const { contextBridge, shell } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  openFile: (filePath) => shell.openPath(filePath),
  openExternal: (url) => shell.openExternal(url),
});
