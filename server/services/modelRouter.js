const { callDeepSeek } = require('./deepseek');
const { callQianwen } = require('./qianwen');
const { config } = require('../config');

// Unified interface for multi-model support
async function callModel({ messages, temperature, max_tokens, response_format }) {
  const activeModel = config.activeModel;

  if (activeModel === 'qianwen') {
    return callQianwen({ messages, temperature, max_tokens, response_format });
  }

  // Default: deepseek
  return callDeepSeek({ messages, temperature, max_tokens, response_format });
}

module.exports = { callModel };
