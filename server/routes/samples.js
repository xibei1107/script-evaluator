const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { getDB } = require('../db/connection');

// List samples
router.get('/', (req, res, next) => {
  try {
    const db = getDB();
    const samples = db.prepare(`
      SELECT * FROM samples ORDER BY created_at DESC
    `).all();
    res.json({ samples });
  } catch (err) { next(err); }
});

// Mark calibration
router.post('/:projectId/calibrate', (req, res, next) => {
  try {
    const db = getDB();
    const { calibration_label, calibration_notes } = req.body;
    const projectId = req.params.projectId;

    // Get project and report data
    const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId);
    if (!project) return res.status(404).json({ error: '项目不存在' });

    const report = db.prepare(`
      SELECT * FROM evaluation_reports WHERE project_id = ? ORDER BY created_at DESC LIMIT 1
    `).get(projectId);

    // Check if sample already exists
    const existing = db.prepare('SELECT id FROM samples WHERE project_id = ?').get(projectId);

    if (existing) {
      db.prepare(`
        UPDATE samples SET calibration_status = 'calibrated', calibration_label = ?,
        calibration_notes = ?, calibrated_at = datetime('now', 'localtime')
        WHERE project_id = ?
      `).run(calibration_label, calibration_notes, projectId);
    } else {
      const id = uuidv4();
      db.prepare(`
        INSERT INTO samples (id, project_id, script_title, script_type, script_excerpt, evaluation_result, calibration_status, calibration_label, calibration_notes, calibrated_at)
        VALUES (?, ?, ?, ?, ?, ?, 'calibrated', ?, ?, datetime('now', 'localtime'))
      `).run(
        id, projectId, project.title, project.script_type,
        project.script_content ? project.script_content.substring(0, 2000) : '',
        report ? JSON.stringify({ score: report.overall_score, conclusion: report.conclusion, rounds: report.rounds_json ? JSON.parse(report.rounds_json) : null }) : null,
        calibration_label, calibration_notes
      );
    }

    res.json({ success: true });
  } catch (err) { next(err); }
});

// Export samples as JSON
router.get('/export', (req, res, next) => {
  try {
    const db = getDB();
    const samples = db.prepare('SELECT * FROM samples WHERE calibration_status = ?').all('calibrated');
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename="samples-export.json"');
    res.json({ samples, exported_at: new Date().toISOString() });
  } catch (err) { next(err); }
});

// Import samples from JSON
router.post('/import', (req, res, next) => {
  try {
    const db = getDB();
    const { samples } = req.body;
    if (!Array.isArray(samples)) return res.status(400).json({ error: '无效的样本数据' });

    const insert = db.prepare(`
      INSERT OR REPLACE INTO samples (id, project_id, script_title, script_type, script_excerpt, evaluation_result, calibration_status, calibration_label, calibration_notes, created_at, calibrated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const txn = db.transaction(() => {
      for (const s of samples) {
        insert.run(
          s.id || uuidv4(), s.project_id || '', s.script_title, s.script_type,
          s.script_excerpt, s.evaluation_result, s.calibration_status || 'calibrated',
          s.calibration_label, s.calibration_notes, s.created_at || new Date().toISOString(),
          s.calibrated_at || new Date().toISOString()
        );
      }
    });
    txn();

    res.json({ success: true, count: samples.length });
  } catch (err) { next(err); }
});

module.exports = router;
