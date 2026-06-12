const { app, BrowserWindow, shell } = require('electron');
const path = require('path');
const fs = require('fs');

// Data directories — consistent with server/config.js
const os = require('os');
const homeDataDir = path.join(os.homedir(), '.script-evaluator');
const dataDir = path.join(homeDataDir, 'data');
const uploadsDir = path.join(homeDataDir, 'uploads');
const exportsDir = path.join(homeDataDir, 'exports');

for (const dir of [dataDir, uploadsDir, exportsDir]) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

process.env.DB_PATH = path.join(dataDir, 'script-evaluator.db');
process.env.UPLOAD_DIR = uploadsDir;
process.env.EXPORT_DIR = exportsDir;
process.env.PORT = '0';

let mainWindow;
let serverPort;

async function startServer() {
  const { startServer: start } = require('../server/index');
  const { port } = await start();
  return port;
}

async function ensureServer() {
  try {
    serverPort = await startServer();
    console.log(`Server started on port ${serverPort}`);
    return true;
  } catch (err) {
    console.error('Server start failed:', err);
    return false;
  }
}

app.whenReady().then(async () => {
  const started = await ensureServer();
  if (!started) {
    console.error('Failed to start server');
    app.quit();
    return;
  }

  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    title: '剧本研判系统',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.loadURL(`http://localhost:${serverPort}`);

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Monitor server and auto-restart on crash
  const checkServer = async () => {
    if (!mainWindow) return;
    try {
      const http = require('http');
      await new Promise((resolve, reject) => {
        const req = http.get(`http://localhost:${serverPort}/api/projects`, (res) => {
          res.resume();
          resolve();
        });
        req.on('error', reject);
        req.setTimeout(3000, () => { req.destroy(); reject(new Error('timeout')); });
      });
    } catch (e) {
      console.log('Server appears down, attempting restart...');
      const ok = await ensureServer();
      if (ok && mainWindow) {
        mainWindow.loadURL(`http://localhost:${serverPort}`);
      }
    }
    setTimeout(checkServer, 10000);
  };
  setTimeout(checkServer, 10000);
});

app.on('window-all-closed', () => {
  app.quit();
});

app.on('before-quit', () => {
  const { closeDB } = require('../server/db/connection');
  closeDB();
});
