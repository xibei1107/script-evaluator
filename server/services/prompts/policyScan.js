// 政策红线扫描

function buildPolicyScanPrompt(systemMsg, scriptContent, rules, samples) {
  return [
    systemMsg,
    {
      role: 'user',
      content: `请对以下剧本进行"政策红线扫描"。

你是审查合规专家。请逐条对照广电总局的内容审核标准进行评估。评估时务必结合上下文，区分"题材涉及"与"内容违规"。

## 审核规则（广电总局红线）
${rules.policy || '（规则库未加载，请基于通用政策红线进行评估）'}

## 相似案例参考
${formatSamples(samples)}

## 剧本内容
${scriptContent}

## 评估要求
对剧本中每个可能违反政策红线的内容进行标注。注意：
- 如果内容属于扫黑、缉毒等正能量的主旋律题材，不应标记为违规
- 区分直接描写与侧面烘托
- 区分剧情需要的合理呈现与过度渲染

请以 JSON 格式输出：
{
  "dimension": "policy_redline",
  "score": 0-100（100=无政策风险）,
  "findings": [
    {
      "severity": "red|yellow|green",
      "category": "分类（如暴力描写、色情内容、政治敏感等）",
      "excerpt": "原文引用",
      "reason": "为什么这是问题",
      "suggestion": "如何修改",
      "revised_example": "修改后的示例文本"
    }
  ],
  "summary": "一句话总结政策红线风险评估"
}`
    }
  ];
}

function formatSamples(samples) {
  if (!samples || samples.length === 0) return '（暂无相似案例）';
  return samples.map(s =>
    `【${s.script_title}】类型: ${s.script_type}, 校准标签: ${s.calibration_label}, 评估结果: ${s.evaluation_result}`
  ).join('\n');
}

module.exports = { buildPolicyScanPrompt };
