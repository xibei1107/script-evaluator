// 内容质量分析

function buildQualityAnalysisPrompt(systemMsg, scriptContent, rules, samples) {
  return [
    systemMsg,
    {
      role: 'user',
      content: `请对以下剧本进行"内容质量分析"。

你是资深剧本分析师。请从创作角度评估剧本质量，不涉及政策合规。

评估维度：故事结构、人物塑造、冲突设计、节奏把控、台词质量、情感共鸣。

## 剧本内容
${scriptContent}

请以 JSON 格式输出：
{
  "dimension": "content_quality",
  "score": 0-100,
  "strengths": ["优点1", "优点2", ...],
  "weaknesses": ["缺点1", "缺点2", ...],
  "findings": [{ "severity": "green", "category": "内容质量", "excerpt": "...", "reason": "...", "suggestion": "..." }],
  "summary": "一句话总结内容质量"
}`
    }
  ];
}

module.exports = { buildQualityAnalysisPrompt };
