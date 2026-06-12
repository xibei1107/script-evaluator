const { getDB } = require('../db/connection');

// Find similar calibrated samples using keyword matching
// (simple approach: keyword overlap; future: embeddings)
function findSimilarSamples(scriptContent, scriptType) {
  try {
    const db = getDB();
    const samples = db.prepare(`
      SELECT * FROM samples
      WHERE calibration_status = 'calibrated'
        AND script_type = ?
      ORDER BY calibrated_at DESC
      LIMIT 10
    `).all(scriptType);

    if (samples.length === 0) return [];

    // Extract keywords from script content (simple frequency-based)
    const keywords = extractKeywords(scriptContent);

    // Score each sample by keyword overlap
    const scored = samples.map(s => {
      const sampleKeywords = extractKeywords(s.script_excerpt || '');
      const overlap = keywords.filter(k => sampleKeywords.includes(k));
      return { ...s, similarity: overlap.length };
    });

    // Return top 3 most similar, sorted by similarity
    return scored
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, 3);
  } catch (e) {
    return [];
  }
}

function extractKeywords(text) {
  // Extract meaningful words (Chinese characters: 2+ char bigrams)
  const cleaned = text.replace(/[\s\n\r，。！？、；：""''（）《》…—\-\d\w]/g, '');
  const bigrams = new Set();
  for (let i = 0; i < cleaned.length - 1; i++) {
    bigrams.add(cleaned.substring(i, i + 2));
  }
  return [...bigrams].slice(0, 200);
}

module.exports = { findSimilarSamples };
