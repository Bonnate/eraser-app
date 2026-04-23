const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("eraserApi", {
  runErase: () => ipcRenderer.invoke("run-erase")
});
