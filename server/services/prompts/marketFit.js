// 市场适配分析

function buildMarketFitPrompt(systemMsg, scriptContent, rules, samples) {
  return [
    systemMsg,
    {
      role: 'user',
      content: `请对以下剧本进行"市场适配分析"。

你是短剧市场分析专家。请判断该剧本在市场中的适配度。

评估维度：目标人群匹配度、爽点密度、付费转化潜力、赛道竞争状况、题材热度。

## 市场动态参考
${rules.market || '（暂无市场动态数据）'}

## 剧本内容
${scriptContent}

请以 JSON 格式输出：
{
  "dimension": "market_fit",
  "score": 0-100,
  "target_audience": "目标人群描述",
  "selling_points": ["卖点1", "卖点2", ...],
  "competitive_landscape": "赛道竞争分析",
  "monetization_potential": "high|medium|low",
  "findings": [{ "severity": "yellow|green", "category": "市场适配", "excerpt": "...", "reason": "...", "suggestion": "..." }],
  "summary": "一句话总结市场适配度"
}`
    }
  ];
}

module.exports = { buildMarketFitPrompt };
