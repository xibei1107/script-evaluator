const { config } = require('../config');

async function callDeepSeek({ messages, temperature, max_tokens, response_format }) {
  const apiKey = config.deepseek.apiKey;
  if (!apiKey) throw new Error('DeepSeek API Key 未配置，请在设置中填写');

  const baseUrl = config.deepseek.baseUrl.replace(/\/$/, '');
  const model = config.deepseek.model;
  const timeoutMs = config.timeoutMs || 120000;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const body = {
      model,
      messages,
      temperature: temperature ?? config.temperature,
      max_tokens: max_tokens ?? 8192,
      stream: false,
    };

    if (response_format === 'json_object') {
      body.response_format = { type: 'json_object' };
    }

    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => 'Unknown error');
      if (response.status === 401) throw new Error('API Key 无效，请在设置中更新');
      if (response.status === 429) throw new Error('API 请求频率过高，请稍后重试');
      throw new Error(`DeepSeek API 错误 (${response.status}): ${errText}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error('DeepSeek 返回为空，请重试');
    }

    return content;
  } finally {
    clearTimeout(timeout);
  }
}

module.exports = { callDeepSeek };
