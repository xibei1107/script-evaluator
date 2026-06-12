const { initialize, getDB } = require('./connection');

async function initDB() {
  await initialize();
  const db = getDB();

  db.exec(`
    -- 项目表
    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      script_type TEXT DEFAULT 'fullscript',
      genre TEXT DEFAULT '',
      script_content TEXT,
      script_filename TEXT,
      word_count INTEGER DEFAULT 0,
      status TEXT DEFAULT 'draft',
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      updated_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    -- 评估报告表
    CREATE TABLE IF NOT EXISTS evaluation_reports (
      id TEXT PRIMARY KEY,
      project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
      genre TEXT DEFAULT '',
      script_type TEXT,
      model_used TEXT,
      overall_score INTEGER,
      conclusion TEXT,
      conclusion_reason TEXT,
      rounds_json TEXT,
      suggestions_json TEXT,
      report_html TEXT,
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    -- 样本库
    CREATE TABLE IF NOT EXISTS samples (
      id TEXT PRIMARY KEY,
      project_id TEXT,
      script_title TEXT,
      script_type TEXT,
      script_excerpt TEXT,
      evaluation_result TEXT,
      calibration_status TEXT DEFAULT 'pending',
      calibration_label TEXT,
      calibration_notes TEXT,
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      calibrated_at TEXT
    );

    -- 设置
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT
    );
  `);

  // Migration: add columns to existing tables
  try { db.exec("ALTER TABLE projects ADD COLUMN genre TEXT DEFAULT ''"); } catch (e) {}
  try { db.exec("ALTER TABLE evaluation_reports ADD COLUMN genre TEXT DEFAULT ''"); } catch (e) {}

  // Seed default settings
  const defaults = [
    ['ACTIVE_MODEL', 'deepseek'],
    ['DEEPSEEK_API_KEY', ''],
    ['DEEPSEEK_BASE_URL', 'https://api.deepseek.com'],
    ['DEEPSEEK_MODEL', 'deepseek-v4-pro'],
    ['QIANWEN_API_KEY', ''],
    ['QIANWEN_BASE_URL', 'https://dashscope.aliyuncs.com/compatible-mode/v1'],
    ['QIANWEN_MODEL', 'qwen3.7-max'],
    ['TEMPERATURE', '0.1'],
    ['TIMEOUT_MS', '120000'],
  ];

  const insert = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
  const txn = db.transaction(() => {
    for (const [k, v] of defaults) {
      insert.run(k, v);
    }
  });
  txn();

  const { syncConfigFromDB } = require('../config');
  syncConfigFromDB();
}

module.exports = { initDB };
