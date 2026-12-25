'use strict';
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('KD', {
  instantane: () => ipcRenderer.sendSync('kd:instantane'),
  appeler: (methode, ...args) => ipcRenderer.invoke('kd:appel', methode, args),
  sur: (cb) => { ipcRenderer.on('kd:evenement', (_e, type, valeur) => cb(type, valeur)); },
});
