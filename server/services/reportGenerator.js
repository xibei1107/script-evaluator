// Generate markdown report from evaluation data

function renderMarkdownReport(report) {
  const rounds = report.rounds || {};
  const suggestions = report.suggestions || [];

  const conclusionLabels = {
    recommend: '✅ 建议立项',
    revise_resubmit: '⚠️ 修改后重审',
    not_recommend: '❌ 不建议立项',
  };

  const scoreEmoji = (s) => s >= 80 ? '🟢' : s >= 60 ? '🟡' : '🔴';
  const severityIcon = (s) => s === 'red' ? '🔴' : s === 'yellow' ? '🟡' : '🟢';
  const severityLabel = (s) => s === 'red' ? '红线' : s === 'yellow' ? '黄线' : '优化建议';

  let md = '';

  // ===== HEADER =====
  md += `# 📋 剧本研判报告\n\n`;

  // ===== BASIC INFO =====
  md += `| 项目 | 信息 |\n`;
  md += `|------|------|\n`;
  md += `| 剧本名称 | **${report.title || '—'}** |\n`;
  md += `| 故事类型 | ${report.genre || '—'} |\n`;
  md += `| 评估模式 | ${report.script_type === 'outline' ? '大纲预判' : '全本评估'} |\n`;
  md += `| 评估时间 | ${report.created_at || '—'} |\n`;
  md += `\n---\n\n`;

  // ===== OVERALL CONCLUSION =====
  md += `## 🏆 综合结论\n\n`;
  md += `| | |\n`;
  md += `|---|---|\n`;
  md += `| **综合评分** | ${scoreBar(report.overall_score)} |\n`;
  md += `| **研判结论** | ${conclusionLabels[report.conclusion] || report.conclusion} |\n`;

  // Confidence
  if (rounds.synthesis && rounds.synthesis.confidence) {
    const confLabels = { high: '🟢 高', medium: '🟡 中', low: '🔴 低（建议人工复核）' };
    md += `| **置信度** | ${confLabels[rounds.synthesis.confidence] || rounds.synthesis.confidence} |\n`;
  }

  md += `\n**研判原因：**\n${report.conclusion_reason || '—'}\n\n`;

  // Self-check summary
  if (rounds.synthesis && rounds.synthesis.self_check && rounds.synthesis.self_check.cross_validation_summary) {
    md += `**交叉验证：** ${rounds.synthesis.self_check.cross_validation_summary}\n\n`;
  }

  md += `---\n\n`;

  // ===== DIMENSION SCORES =====
  md += `## 📊 维度评分散点图\n\n`;
  md += `| 评估维度 | 评分 | 满分 | 等级 |\n`;
  md += `|----------|------|------|------|\n`;

  const dims = [
    { key: 'policy', label: '政策红线', weight: '25%' },
    { key: 'platform', label: '平台合规', weight: '20%' },
    { key: 'quality', label: '内容质量', weight: '25%' },
    { key: 'market', label: '市场适配', weight: '15%' },
    { key: 'production', label: '制作可行性', weight: '15%' },
  ];

  for (const d of dims) {
    const r = rounds[d.key];
    if (r) {
      const bar = scoreBar(r.score);
      md += `| ${d.label} (权重 ${d.weight}) | ${bar} | 100 | ${scoreEmoji(r.score)} ${r.score}分 |\n`;
      if (r.summary) {
        md += `| ↳ ${r.summary} ||||\n`;
      }
    }
  }

  // Weighted formula
  md += `\n> 综合评分 = 政策红线×25% + 平台合规×20% + 内容质量×25% + 市场适配×15% + 制作可行性×15%\n`;

  md += `\n---\n\n`;

  // ===== FINDINGS =====
  const allFindings = [];
  for (const key of ['policy', 'platform', 'quality', 'market', 'production']) {
    const r = rounds[key];
    if (r && r.findings) {
      allFindings.push(...r.findings.map(f => ({ ...f, _dimension: key })));
    }
  }

  const redFindings = allFindings.filter(f => f.severity === 'red');
  const yellowFindings = allFindings.filter(f => f.severity === 'yellow');
  const greenFindings = allFindings.filter(f => f.severity === 'green');

  md += `## 🔍 问题发现与建议\n\n`;
  md += `| 级别 | 数量 |\n`;
  md += `|------|------|\n`;
  md += `| 🔴 红线 | ${redFindings.length} |\n`;
  md += `| 🟡 黄线 | ${yellowFindings.length} |\n`;
  md += `| 🟢 优化建议 | ${greenFindings.length} |\n`;
  md += `\n`;

  // Red findings
  if (redFindings.length > 0) {
    md += `### 🔴 红线问题\n\n`;
    md += `> 以下问题涉及政策底线，**必须修改**后方可立项。\n\n`;
    redFindings.forEach((f, i) => {
      md += `#### ${i + 1}. ${f.category || '未分类'}\n\n`;
      md += `| | |\n|---|---|\n`;
      if (f.excerpt) md += `| **原文引用** | "${f.excerpt}" |\n`;
      md += `| **违规原因** | ${f.reason || '—'} |\n`;
      md += `| **修改建议** | ${f.suggestion || '—'} |\n`;
      if (f.revised_example) md += `| **修改示例** | "${f.revised_example}" |\n`;
      md += `\n`;
    });
  }

  // Yellow findings
  if (yellowFindings.length > 0) {
    md += `### 🟡 需调整项\n\n`;
    md += `> 以下问题存在风险，建议修改内核后进行二轮评估。\n\n`;
    yellowFindings.forEach((f, i) => {
      md += `**${i + 1}. ${f.category || '未分类'}**\n\n`;
      if (f.excerpt) md += `- 原文：${f.excerpt}\n`;
      md += `- 原因：${f.reason || '—'}\n`;
      md += `- 建议：${f.suggestion || '—'}\n`;
      md += `\n`;
    });
  }

  // Green findings
  if (greenFindings.length > 0) {
    md += `### 🟢 优化建议\n\n`;
    md += `> 以下建议可选择性采纳，不采纳不影响过审。\n\n`;
    greenFindings.forEach((f, i) => {
      md += `${i + 1}. **${f.category || '优化项'}**：${f.suggestion || f.reason || ''}\n`;
    });
    md += `\n`;
  }

  md += `---\n\n`;

  // ===== PRIORITY FIXES & SUGGESTIONS =====
  if (rounds.synthesis && rounds.synthesis.priority_fixes && rounds.synthesis.priority_fixes.length > 0) {
    md += `## ⚡ 优先修改项\n\n`;
    rounds.synthesis.priority_fixes.forEach((fix, i) => {
      md += `${i + 1}. ${fix}\n`;
    });
    md += `\n`;
  }

  if (suggestions.length > 0) {
    md += `## 💡 修改方向总结\n\n`;
    suggestions.forEach(s => {
      md += `- ${s}\n`;
    });
    md += `\n`;
  }

  // ===== STRENGTHS =====
  const strengths = [];
  for (const key of ['quality', 'market']) {
    const r = rounds[key];
    if (r && r.strengths) strengths.push(...r.strengths);
  }
  if (strengths.length > 0) {
    md += `---\n\n`;
    md += `## ✨ 剧本亮点\n\n`;
    strengths.forEach(s => { md += `- ${s}\n`; });
    md += `\n`;
  }

  // ===== FOOTER =====
  md += `---\n\n`;
  md += `*最终立项决策请结合团队经验、预算情况、市场判断等多维度因素综合考量。*\n`;
  md += `*内部评测，禁止外传！*\n`;

  return md;
}

// Generate a visual score bar
function scoreBar(score) {
  if (score == null) return '—';
  const filled = Math.round(score / 10);
  const empty = 10 - filled;
  return `${score}/100 ` + '█'.repeat(filled) + '░'.repeat(empty);
}

module.exports = { renderMarkdownReport };
