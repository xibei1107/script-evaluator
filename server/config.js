require('dotenv').config();
const path = require('path');
const os = require('os');

// Default data directory in user's home (persistent across restarts)
const homeDataDir = path.join(os.homedir(), '.script-evaluator');

// Ensure directories exist
const fs = require('fs');
[path.join(homeDataDir, 'data'), path.join(homeDataDir, 'uploads'), path.join(homeDataDir, 'exports')].forEach(dir => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

const config = {
  port: parseInt(process.env.PORT || '0'),
  // Active model: 'deepseek' | 'qianwen'
  activeModel: process.env.ACTIVE_MODEL || 'deepseek',
  // DeepSeek
  deepseek: {
    apiKey: process.env.DEEPSEEK_API_KEY || '',
    baseUrl: process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com',
    model: process.env.DEEPSEEK_MODEL || 'deepseek-v4-pro',
  },
  // 千问 (百炼)
  qianwen: {
    apiKey: process.env.QIANWEN_API_KEY || '',
    baseUrl: process.env.QIANWEN_BASE_URL || 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    model: process.env.QIANWEN_MODEL || 'qwen3.7-max',
  },
  temperature: parseFloat(process.env.TEMPERATURE || '0.1'),
  timeoutMs: parseInt(process.env.TIMEOUT_MS || '120000'),
  dbPath: process.env.DB_PATH || path.join(homeDataDir, 'data', 'script-evaluator.db'),
  uploadDir: process.env.UPLOAD_DIR || path.join(homeDataDir, 'uploads'),
  exportDir: process.env.EXPORT_DIR || path.join(homeDataDir, 'exports'),
  maxFileSize: 10 * 1024 * 1024, // 10MB
};

// Sync runtime config from database settings (called after DB init)
function syncConfigFromDB() {
  try {
    const { getDB } = require('./db/connection');
    const db = getDB();
    const rows = db.prepare('SELECT key, value FROM settings').all();
    for (const row of rows) {
      const { key, value } = row;
      if (!value) continue;
      switch (key) {
        case 'ACTIVE_MODEL':
          config.activeModel = value;
          break;
        case 'DEEPSEEK_API_KEY':
          config.deepseek.apiKey = value;
          break;
        case 'DEEPSEEK_BASE_URL':
          config.deepseek.baseUrl = value;
          break;
        case 'DEEPSEEK_MODEL':
          config.deepseek.model = value;
          break;
        case 'QIANWEN_API_KEY':
          config.qianwen.apiKey = value;
          break;
        case 'QIANWEN_BASE_URL':
          config.qianwen.baseUrl = value;
          break;
        case 'QIANWEN_MODEL':
          config.qianwen.model = value;
          break;
        case 'TEMPERATURE':
          config.temperature = parseFloat(value);
          break;
        case 'TIMEOUT_MS':
          config.timeoutMs = parseInt(value);
          break;
      }
    }
  } catch (e) {
    // DB not initialized yet, using defaults
  }
}

module.exports = { config, syncConfigFromDB };

