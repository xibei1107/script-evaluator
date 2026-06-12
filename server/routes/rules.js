const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const { USER_RULES_DIR, reloadRules } = require('../services/rulesLoader');

// Ensure user rules directory exists
if (!fs.existsSync(USER_RULES_DIR)) {
  fs.mkdirSync(USER_RULES_DIR, { recursive: true });
}

// List all rule files with their content
router.get('/', (req, res, next) => {
  try {
    const files = fs.readdirSync(USER_RULES_DIR)
      .filter(f => f.endsWith('.md'))
      .map(f => {
        const filePath = path.join(USER_RULES_DIR, f);
        const stat = fs.statSync(filePath);
        return {
          name: f,
          path: filePath,
          size: stat.size,
          updated_at: stat.mtime.toISOString(),
        };
      });

    res.json({ rules: files });
  } catch (err) { next(err); }
});

// Get rule file content
router.get('/:filename', (req, res, next) => {
  try {
    const filePath = path.join(USER_RULES_DIR, req.params.filename);
    if (!fs.existsSync(filePath)) return res.status(404).json({ error: '规则文件不存在' });
    const content = fs.readFileSync(filePath, 'utf-8');
    res.json({ filename: req.params.filename, content });
  } catch (err) { next(err); }
});

// Save/update rule file content
router.put('/:filename', (req, res, next) => {
  try {
    const filePath = path.join(USER_RULES_DIR, req.params.filename);
    fs.writeFileSync(filePath, req.body.content, 'utf-8');
    reloadRules();
    res.json({ success: true });
  } catch (err) { next(err); }
});

// Reload all rules into memory
router.post('/reload', (req, res, next) => {
  try {
    reloadRules();
    res.json({ success: true });
  } catch (err) { next(err); }
});

module.exports = router;
