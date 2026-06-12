// 综合研判 + 修改建议 + 自检

function buildSynthesisPrompt(systemMsg, scriptContent, roundResults) {
  return [
    systemMsg,
    {
      role: 'user',
      content: `请基于以下五轮评估结果，进行综合研判并给出最终结论。

## 剧本内容（前1000字参考）
${scriptContent.substring(0, 1000)}...

## 五轮评估结果
${roundResults.map(r => `
### 第${r.round}轮：${JSON.stringify(r)}
`).join('\n')}

## 综合研判要求

必须先完成自检，再给出结论：

### 步骤 1：交叉验证（自检）
逐轮检查以下问题：
1. 各轮之间有没有矛盾？例如：政策红线给了高分但平台合规给了低分，这种差异必须解释原因
2. 有没有某个维度被遗漏或评估不足？
3. 前5轮的 findings 是否合理？是否有标注错误（例如把绿线标成红线）？
4. 如果有明显矛盾，请在 reason 中说明，并在评分时做出合理调整

### 步骤 2：加权计算综合评分
按权重计算（政策红线 25%、平台合规 20%、内容质量 25%、市场适配 15%、制作可行性 15%）

### 步骤 3：置信度标注
对最终结论标注置信度：
- high（高置信度）：各轮评分一致，无明显矛盾
- medium（中置信度）：各轮有小差异，但方向一致
- low（低置信度）：各轮评分差异大，建议人工复核

### 步骤 4：结论判断
- recommend（建议立项）：综合评分 ≥ 70，红线 0，黄线 ≤ 2
- revise_resubmit（修改后重审）：有红线但可修改；或黄线3-4条
- not_recommend（不建议立项）：红线 ≥ 5，且涉及核心情节无法简单修改

请以 JSON 格式输出：
{
  "overall_score": 0-100,
  "conclusion": "recommend|revise_resubmit|not_recommend",
  "confidence": "high|medium|low",
  "self_check": {
    "contradictions": ["矛盾1", "矛盾2"] 或 [],
    "adjustments_made": "做了哪些调整及原因",
    "cross_validation_summary": "交叉验证总结"
  },
  "reason": "综合研判原因（详细说明）",
  "red_count": N,
  "yellow_count": N,
  "green_count": N,
  "priority_fixes": ["最重要需要修改的3个问题"],
  "summary_suggestions": ["修改方向建议1", "修改方向建议2", ...],
  "verdict_summary": "一句话总结综合研判"
}`
    }
  ];
}

module.exports = { buildSynthesisPrompt };
