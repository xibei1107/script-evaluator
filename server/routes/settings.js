const express = require('express');
const router = express.Router();
const { getDB } = require('../db/connection');
const { config, syncConfigFromDB } = require('../config');

// Get all settings (API keys masked)
router.get('/', (req, res, next) => {
  try {
    const db = getDB();
    const rows = db.prepare('SELECT key, value FROM settings').all();
    const settings = {};
    for (const row of rows) {
      let value = row.value;
      // Mask API keys for display: show first 6 + **** + last 4
      if ((row.key.includes('API_KEY') || row.key.includes('api_key')) && value && value.length > 10) {
        value = value.substring(0, 6) + '****' + value.substring(value.length - 4);
      }
      settings[row.key] = value;
    }
    res.json({ settings });
  } catch (err) { next(err); }
});

// Update settings
router.put('/', (req, res, next) => {
  try {
    const db = getDB();
    const allowedKeys = [
      'ACTIVE_MODEL', 'DEEPSEEK_API_KEY', 'DEEPSEEK_BASE_URL', 'DEEPSEEK_MODEL',
      'QIANWEN_API_KEY', 'QIANWEN_BASE_URL', 'QIANWEN_MODEL',
      'TEMPERATURE', 'TIMEOUT_MS'
    ];

    const update = db.prepare('UPDATE settings SET value = ? WHERE key = ?');

    const txn = db.transaction(() => {
      for (const [key, value] of Object.entries(req.body)) {
        if (allowedKeys.includes(key)) {
          update.run(String(value), key);
        }
      }
    });
    txn();

    // Sync runtime config
    syncConfigFromDB();

    res.json({ success: true });
  } catch (err) { next(err); }
});

// Test model connection
router.post('/test-model', async (req, res, next) => {
  try {
    const { model } = req.body; // 'deepseek' | 'qianwen'
    syncConfigFromDB();

    const { callModel } = require('../services/modelRouter');
    const result = await callModel({
      messages: [
        { role: 'system', content: '你是一个助手。' },
        { role: 'user', content: '请回复"连接成功"两个字，不要任何其他内容。' }
      ],
      temperature: 0.1,
      max_tokens: 50,
    });

    res.json({ success: true, message: result });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

module.exports = router;
