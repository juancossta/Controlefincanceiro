const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();

const dbPath = path.join(app.getPath('userData'), 'jbc_fluxo_caixa.db');
let db;

function initDatabase() {
  return new Promise((resolve, reject) => {
    db = new sqlite3.Database(dbPath, (err) => {
      if (err) reject(err);
    });

    db.serialize(() => {
      db.run(`CREATE TABLE IF NOT EXISTS contas (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        descricao TEXT NOT NULL, tipo TEXT NOT NULL, categoria TEXT NOT NULL,
        valor REAL NOT NULL, vencimento TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pendente', observacao TEXT,
        criado_em TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
      )`);

      db.run(`CREATE TABLE IF NOT EXISTS categorias (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nome TEXT NOT NULL UNIQUE, tipo TEXT NOT NULL
      )`);

      const categoriasIniciais = [
        ['Honorários', 'entrada'], ['Consultoria', 'entrada'],
        ['Aluguel', 'saida'], ['Energia/Água', 'saida'],
        ['Software/SaaS', 'saida'], ['Impostos', 'saida'], 
        ['Salários', 'saida'], ['Internet', 'saida'], ['Material Escritório', 'saida']
      ];
      
      const stmt = db.prepare(`INSERT OR IGNORE INTO categorias (nome, tipo) VALUES (?, ?)`);
      categoriasIniciais.forEach(cat => stmt.run(cat));
      stmt.finalize((err) => {
        if (err) reject(err);
        else resolve();
      });
    });
  });
}

ipcMain.handle('contas:listar', () => {
  return new Promise((resolve, reject) => {
    db.all("SELECT * FROM contas ORDER BY vencimento ASC", [], (err, rows) => {
      if (err) reject(err); else resolve(rows);
    });
  });
});

ipcMain.handle('contas:inserir', (event, conta) => {
  return new Promise((resolve, reject) => {
    const sql = `INSERT INTO contas (descricao, tipo, categoria, valor, vencimento, observacao) VALUES (?, ?, ?, ?, ?, ?)`;
    const params = [conta.descricao, conta.tipo, conta.categoria, conta.valor, conta.vencimento, conta.observacao];
    db.run(sql, params, function(err) {
      if (err) reject(err); else resolve({ id: this.lastID });
    });
  });
});

ipcMain.handle('contas:pagar', (event, id) => {
  return new Promise((resolve, reject) => {
    db.run("UPDATE contas SET status = 'pago' WHERE id = ?", [id], (err) => {
      if (err) reject(err); else resolve(true);
    });
  });
});

ipcMain.handle('contas:reverter', (event, id) => {
  return new Promise((resolve, reject) => {
    db.run("UPDATE contas SET status = 'pendente' WHERE id = ?", [id], (err) => {
      if (err) reject(err); else resolve(true);
    });
  });
});

ipcMain.handle('contas:deletar', (event, id) => {
  return new Promise((resolve, reject) => {
    db.run("DELETE FROM contas WHERE id = ?", [id], (err) => {
      if (err) reject(err); else resolve(true);
    });
  });
});

ipcMain.handle('categorias:listar', () => {
  return new Promise((resolve, reject) => {
    db.all("SELECT * FROM categorias ORDER BY nome ASC", [], (err, rows) => {
      if (err) reject(err); else resolve(rows);
    });
  });
});

ipcMain.handle('contas:resumo', () => {
  return new Promise((resolve, reject) => {
    const query = `
      SELECT 
        SUM(CASE WHEN tipo = 'entrada' AND status = 'pago' THEN valor ELSE 0 END) as total_entradas,
        SUM(CASE WHEN tipo = 'saida' AND status = 'pago' THEN valor ELSE 0 END) as total_saidas,
        SUM(CASE WHEN status = 'pendente' THEN valor ELSE 0 END) as total_pendente,
        SUM(CASE WHEN status = 'pendente' AND date(vencimento) < date('now') THEN valor ELSE 0 END) as total_atrasado,
        COUNT(CASE WHEN status = 'pendente' AND date(vencimento) < date('now') THEN 1 END) as qtd_atrasados
      FROM contas
    `;
    db.get(query, [], (err, row) => {
      if (err) reject(err);
      else resolve(row || { total_entradas: 0, total_saidas: 0, total_pendente: 0, total_atrasado: 0, qtd_atrasados: 0 });
    });
  });
});

function createWindow() {
  const win = new BrowserWindow({
    width: 1250, height: 850, frame: false, backgroundColor: '#0f172a',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  win.loadFile('index.html');
  ipcMain.on('window:minimize', () => win.minimize());
  ipcMain.on('window:maximize', () => win.isMaximized() ? win.unmaximize() : win.maximize());
  ipcMain.on('window:close', () => win.close());
}

app.whenReady().then(async () => {
  await initDatabase(); 
  createWindow();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    if (db) db.close();
    app.quit();
  }
});