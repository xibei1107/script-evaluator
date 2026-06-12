// 制作可行性分析

function buildProductionFeasibilityPrompt(systemMsg, scriptContent, rules, samples) {
  return [
    systemMsg,
    {
      role: 'user',
      content: `请对以下剧本进行"制作可行性分析"。

你是影视制作评估专家。请判断该剧本在实际制作中的可行性。

评估维度：预算匹配度、特效/场景复杂度、演员需求、拍摄周期预估、技术可实现性、题材风险收益比。

## 剧本内容
${scriptContent}

请以 JSON 格式输出：
{
  "dimension": "production_feasibility",
  "score": 0-100,
  "budget_estimate": "low|medium|high",
  "technical_requirements": ["需求1", "需求2", ...],
  "production_risks": ["风险1", "风险2", ...],
  "findings": [{ "severity": "yellow|green", "category": "制作可行", "excerpt": "...", "reason": "...", "suggestion": "..." }],
  "summary": "一句话总结制作可行性"
}`
    }
  ];
}

module.exports = { buildProductionFeasibilityPrompt };
