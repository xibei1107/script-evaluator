const express = require('express');
const router = express.Router({ mergeParams: true });
const { getDB } = require('../db/connection');
const { runEvaluation } = require('../services/evaluator');

// Start evaluation pipeline (SSE streaming)
router.post('/:id/evaluate', async (req, res, next) => {
  try {
    const db = getDB();
    const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id);
    if (!project) return res.status(404).json({ error: '项目不存在' });

    // Update status
    db.prepare("UPDATE projects SET status = 'evaluating', updated_at = datetime('now', 'localtime') WHERE id = ?")
      .run(req.params.id);

    // Set up SSE
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    });

    const send = (event, data) => {
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };

    try {
      const result = await runEvaluation(project, (round, data) => {
        send('round_start', { round: round.num, name: round.name });
        if (data) send('round_done', { round: round.num, result: data });
      });

      // Save report
      const { v4: uuidv4 } = require('uuid');
      const reportId = uuidv4();
      db.prepare(`
        INSERT INTO evaluation_reports (id, project_id, genre, script_type, model_used, overall_score, conclusion, conclusion_reason, rounds_json, suggestions_json)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        reportId,
        project.id,
        project.genre || '',
        project.script_type,
        result.modelUsed,
        result.overallScore,
        result.conclusion,
        result.conclusionReason,
        JSON.stringify(result.rounds),
        JSON.stringify(result.suggestions)
      );

      db.prepare("UPDATE projects SET status = 'completed', updated_at = datetime('now', 'localtime') WHERE id = ?")
        .run(req.params.id);

      send('done', { report_id: reportId, overall_score: result.overallScore, conclusion: result.conclusion });
    } catch (evalErr) {
      db.prepare("UPDATE projects SET status = 'draft', updated_at = datetime('now', 'localtime') WHERE id = ?")
        .run(req.params.id);
      send('error', { message: evalErr.message });
    }

    res.end();
  } catch (err) { next(err); }
});

module.exports = router;
