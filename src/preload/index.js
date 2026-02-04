const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('api', {
  startAnalysis: (params) => ipcRenderer.invoke('analyze-data', params)
})