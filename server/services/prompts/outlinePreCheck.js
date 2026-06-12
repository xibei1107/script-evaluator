// 大纲预判（简化版，大纲字数少，做方向性评估）

function buildOutlinePreCheckPrompt(systemMsg, scriptContent, rules, samples) {
  return [
    systemMsg,
    {
      role: 'user',
      content: `请对以下剧本大纲进行"题材风险预判"。

这是一个大纲/梗概，内容较少。请从方向上判断该题材在当前政策和平台环境下的整体风险，以及故事内核是否有结构性问题。

## 审核规则（政策+平台）
${rules.policy || ''}
${rules.platform || ''}

## 剧本大纲
${scriptContent}

请以 JSON 格式输出：
{
  "dimension": "outline_precheck",
  "score": 0-100（综合可行性评分）,
  "conclusion": "recommend|revise_resubmit|not_recommend",
  "reason": "结论原因说明",
  "topic_risk": "low|medium|high（题材风险评估）",
  "core_conflict_assessment": "核心矛盾的评估",
  "directional_advice": "该方向的总体建议",
  "findings": [{ "severity": "yellow|green", "category": "...", "reason": "...", "suggestion": "..." }],
  "suggestions": ["建议1", "建议2", ...],
  "summary": "一句话总结"
}

注意：大纲阶段不做精确标注，只给方向性建议。`
    }
  ];
}

module.exports = { buildOutlinePreCheckPrompt };
