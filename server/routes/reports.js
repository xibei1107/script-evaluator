const express = require('express');
const router = express.Router({ mergeParams: true });
const { getDB } = require('../db/connection');

// Get evaluation report for a project
router.get('/:id/report', (req, res, next) => {
  try {
    const db = getDB();
    const report = db.prepare(`
      SELECT er.*, p.title, p.script_type as project_script_type, p.word_count
      FROM evaluation_reports er
      JOIN projects p ON p.id = er.project_id
      WHERE er.project_id = ?
      ORDER BY er.created_at DESC
      LIMIT 1
    `).get(req.params.id);
    if (!report) return res.status(404).json({ error: '评估报告不存在' });

    // Parse JSON fields
    if (report.rounds_json) report.rounds = JSON.parse(report.rounds_json);
    if (report.suggestions_json) report.suggestions = JSON.parse(report.suggestions_json);
    delete report.rounds_json;
    delete report.suggestions_json;

    res.json({ report });
  } catch (err) { next(err); }
});

// Delete evaluation report (for re-evaluation)
router.delete('/:id/report', (req, res, next) => {
  try {
    const db = getDB();
    db.prepare('DELETE FROM evaluation_reports WHERE project_id = ?').run(req.params.id);
    db.prepare("UPDATE projects SET status = 'draft', updated_at = datetime('now', 'localtime') WHERE id = ?")
      .run(req.params.id);
    res.json({ success: true });
  } catch (err) { next(err); }
});

// Export report as markdown
router.get('/:id/report/export', (req, res, next) => {
  try {
    const db = getDB();
    const report = db.prepare(`
      SELECT er.*, p.title
      FROM evaluation_reports er JOIN projects p ON p.id = er.project_id
      WHERE er.project_id = ? ORDER BY er.created_at DESC LIMIT 1
    `).get(req.params.id);
    if (!report) return res.status(404).json({ error: '报告不存在' });

    const rounds = JSON.parse(report.rounds_json || '{}');
    const suggestions = JSON.parse(report.suggestions_json || '[]');
    const { renderMarkdownReport } = require('../services/reportGenerator');
    const md = renderMarkdownReport({ ...report, rounds, suggestions });

    res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    const baseName = report.title || '评估报告';
    const safeName = encodeURIComponent(`${baseName}审核评估报告`);
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${safeName}.md`);
    res.send(md);
  } catch (err) { next(err); }
});

module.exports = router;
