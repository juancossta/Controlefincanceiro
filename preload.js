const { contextBridge, ipcRenderer } = require('electron');

// ─── API SEGURA VIA contextBridge ─────────────────────────────────────────────
// NUNCA expõe módulos Node diretamente ao renderer.
// Toda comunicação passa por canais IPC tipados e validados.

contextBridge.exposeInMainWorld('api', {
  // ── Contas ─────────────────────────────────────────────────────────────────
  contas: {
    listar:  ()       => ipcRenderer.invoke('contas:listar'),
    inserir: (conta)  => ipcRenderer.invoke('contas:inserir', conta),
    pagar:   (id)     => ipcRenderer.invoke('contas:pagar', id),
    reverter:(id)     => ipcRenderer.invoke('contas:reverter', id),
    deletar: (id)     => ipcRenderer.invoke('contas:deletar', id),
    resumo:  ()       => ipcRenderer.invoke('contas:resumo'),
  },

  // ── Categorias ─────────────────────────────────────────────────────────────
  categorias: {
    listar: () => ipcRenderer.invoke('categorias:listar'),
  },

  // ── Controles da Janela ────────────────────────────────────────────────────
  window: {
    minimize: () => ipcRenderer.send('window:minimize'),
    maximize: () => ipcRenderer.send('window:maximize'),
    close:    () => ipcRenderer.send('window:close'),
  },
});
