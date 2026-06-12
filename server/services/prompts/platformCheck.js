// 平台合规评估

function buildPlatformCheckPrompt(systemMsg, scriptContent, rules, samples) {
  return [
    systemMsg,
    {
      role: 'user',
      content: `请对以下剧本进行"平台合规评估"。

你是平台审核专家。请对照红果、抖音、快手等短剧平台的具体审核口径进行评估。平台标准比广电总局更细致、更市场化，需要判断擦边内容的风险等级。

## 平台审核标准
${rules.platform || '（规则库未加载，请基于通用平台审核标准进行评估）'}

## 相似案例参考
${samples.map(s => `【${s.script_title}】${s.calibration_label}`).join(' | ') || '（暂无）'}

## 剧本内容
${scriptContent}

请以 JSON 格式输出：
{
  "dimension": "platform_compliance",
  "score": 0-100,
  "findings": [{ "severity": "red|yellow|green", "category": "...", "excerpt": "...", "reason": "...", "suggestion": "...", "revised_example": "..." }],
  "summary": "一句话总结平台合规风险"
}`
    }
  ];
}

module.exports = { buildPlatformCheckPrompt };
