const { callModel } = require('./modelRouter');
const { buildSystemMessage } = require('./prompts/systemRole');
const { buildPolicyScanPrompt } = require('./prompts/policyScan');
const { buildPlatformCheckPrompt } = require('./prompts/platformCheck');
const { buildQualityAnalysisPrompt } = require('./prompts/qualityAnalysis');
const { buildMarketFitPrompt } = require('./prompts/marketFit');
const { buildProductionFeasibilityPrompt } = require('./prompts/productionFeasibility');
const { buildOutlinePreCheckPrompt } = require('./prompts/outlinePreCheck');
const { buildSynthesisPrompt } = require('./prompts/synthesis');
const { loadRules } = require('./rulesLoader');
const { findSimilarSamples } = require('./sampleMatcher');
const { config } = require('../config');

// Six-round evaluation pipeline for full scripts
async function runEvaluation(project, onProgress) {
  const scriptContent = project.script_content;
  const scriptType = project.script_type;
  const rules = loadRules();
  const similarSamples = findSimilarSamples(scriptContent, scriptType);

  const systemMsg = buildSystemMessage();

  if (scriptType === 'outline') {
    return runOutlineEvaluation(systemMsg, scriptContent, rules, similarSamples, onProgress);
  }
  return runFullEvaluation(systemMsg, scriptContent, rules, similarSamples, onProgress);
}

// Full script: 6 rounds (1-5 parallel, 6 synthesis)
async function runFullEvaluation(systemMsg, scriptContent, rules, samples, onProgress) {
  const rounds = [
    { num: 1, name: '政策红线扫描', promptFn: buildPolicyScanPrompt, deps: [] },
    { num: 2, name: '平台合规评估', promptFn: buildPlatformCheckPrompt, deps: [] },
    { num: 3, name: '内容质量分析', promptFn: buildQualityAnalysisPrompt, deps: [] },
    { num: 4, name: '市场适配分析', promptFn: buildMarketFitPrompt, deps: [] },
    { num: 5, name: '制作可行性分析', promptFn: buildProductionFeasibilityPrompt, deps: [] },
  ];

  // Run rounds 1-5 in parallel
  onProgress({ num: 0, name: '开始评估' }, null);
  const roundResults = await Promise.all(rounds.map(async (round) => {
    onProgress(round, null);
    const messages = round.promptFn(systemMsg, scriptContent, rules, samples);
    const rawResult = await callModel({
      messages,
      temperature: config.temperature,
      response_format: 'json_object',
    });
    const result = parseJSONResult(rawResult);
    onProgress(round, result);
    return { round: round.num, ...result };
  }));

  // Round 6: Synthesis
  const synthesisRound = { num: 6, name: '综合研判' };
  onProgress(synthesisRound, null);
  const synMessages = buildSynthesisPrompt(systemMsg, scriptContent, roundResults);
  const synRaw = await callModel({
    messages: synMessages,
    temperature: config.temperature,
    response_format: 'json_object',
  });
  const synthesis = parseJSONResult(synRaw);
  onProgress(synthesisRound, synthesis);

  // Calculate weighted score
  const weights = { 1: 0.25, 2: 0.20, 3: 0.25, 4: 0.15, 5: 0.15 };
  const weightedScore = roundResults.reduce((sum, r) => {
    return sum + (r.score || 50) * (weights[r.round] || 0.2);
  }, 0);

  // Collect all findings
  const allFindings = [];
  for (const r of roundResults) {
    if (r.findings) allFindings.push(...r.findings);
  }

  return {
    modelUsed: config.activeModel === 'qianwen' ? 'qianwen' : 'deepseek',
    overallScore: synthesis.overall_score || Math.round(weightedScore),
    conclusion: synthesis.conclusion || determineConclusion(allFindings, Math.round(weightedScore)),
    conclusionReason: synthesis.reason || '',
    rounds: {
      policy: roundResults[0],
      platform: roundResults[1],
      quality: roundResults[2],
      market: roundResults[3],
      production: roundResults[4],
      synthesis: synthesis,
    },
    suggestions: synthesis.summary_suggestions || [],
  };
}

// Outline: 3 rounds
async function runOutlineEvaluation(systemMsg, scriptContent, rules, samples, onProgress) {
  const preCheckRound = { num: 1, name: '题材风险预判' };
  onProgress(preCheckRound, null);
  const preCheckMessages = buildOutlinePreCheckPrompt(systemMsg, scriptContent, rules, samples);
  const preCheckRaw = await callModel({
    messages: preCheckMessages,
    temperature: config.temperature,
    response_format: 'json_object',
  });
  const preCheck = parseJSONResult(preCheckRaw);
  onProgress(preCheckRound, preCheck);

  return {
    modelUsed: config.activeModel === 'qianwen' ? 'qianwen' : 'deepseek',
    overallScore: preCheck.score || 60,
    conclusion: preCheck.conclusion || 'revise_resubmit',
    conclusionReason: preCheck.reason || '大纲阶段预判，建议完善后重新评估',
    rounds: { outline_check: preCheck, synthesis: preCheck },
    suggestions: preCheck.suggestions || [],
  };
}

function parseJSONResult(raw) {
  try {
    // Handle cases where LLM wraps JSON in markdown code blocks
    let cleaned = raw;
    if (cleaned.includes('```json')) {
      cleaned = cleaned.split('```json')[1].split('```')[0];
    } else if (cleaned.includes('```')) {
      cleaned = cleaned.split('```')[1].split('```')[0];
    }
    return JSON.parse(cleaned.trim());
  } catch (e) {
    return { score: 50, findings: [], summary: '解析评估结果失败', error: raw.substring(0, 500) };
  }
}

function determineConclusion(findings, score) {
  const redCount = findings.filter(f => f.severity === 'red').length;
  const yellowCount = findings.filter(f => f.severity === 'yellow').length;

  if (redCount >= 5) return 'not_recommend';
  if (redCount > 0 || yellowCount >= 3) return 'revise_resubmit';
  if (score >= 70) return 'recommend';
  return 'revise_resubmit';
}

module.exports = { runEvaluation };
