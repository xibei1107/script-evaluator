// Settings page
const SettingsPage = {
  async render() {
    try {
      showLoader('加载设置...');
      await AppState.loadSettings();
      const s = AppState.settings;
      const el = document.getElementById('settings-content');

      el.innerHTML = `
        <div class="settings-section">
          <h3>模型选择</h3>
          <div class="form-group">
            <label>当前使用模型</label>
            <select id="active-model" onchange="SettingsPage.onModelChange()">
              <option value="deepseek" ${s.ACTIVE_MODEL === 'deepseek' ? 'selected' : ''}>DeepSeek V4 Pro</option>
              <option value="qianwen" ${s.ACTIVE_MODEL === 'qianwen' ? 'selected' : ''}>千问 3.7 Max（百炼）</option>
            </select>
          </div>
        </div>

        <div class="settings-section" id="deepseek-section" style="${s.ACTIVE_MODEL === 'qianwen' ? 'opacity:0.5;' : ''}">
          <h3>DeepSeek 配置</h3>
          <div class="settings-grid">
            <div class="form-group">
              <label>API Key</label>
              <input type="password" id="deepseek-key" value="${s.DEEPSEEK_API_KEY || ''}" placeholder="sk-...">
              <p class="text-sm text-muted" style="margin-top:4px;">当前值: ${s.DEEPSEEK_API_KEY || '(未设置)'}</p>
            </div>
            <div class="form-group">
              <label>Base URL</label>
              <input type="text" id="deepseek-url" value="${s.DEEPSEEK_BASE_URL || 'https://api.deepseek.com'}">
            </div>
            <div class="form-group">
              <label>Model</label>
              <input type="text" id="deepseek-model" value="${s.DEEPSEEK_MODEL || 'deepseek-v4-pro'}">
            </div>
            <div class="form-group" style="display:flex;align-items:flex-end;">
              <button class="btn btn-outline" onclick="SettingsPage.testConnection('deepseek')">测试连接</button>
            </div>
          </div>
        </div>

        <div class="settings-section" id="qianwen-section" style="${s.ACTIVE_MODEL === 'deepseek' ? 'opacity:0.5;' : ''}">
          <h3>千问（百炼）配置</h3>
          <div class="settings-grid">
            <div class="form-group">
              <label>API Key</label>
              <input type="password" id="qianwen-key" value="${s.QIANWEN_API_KEY || ''}" placeholder="sk-...">
              <p class="text-sm text-muted" style="margin-top:4px;">当前值: ${s.QIANWEN_API_KEY || '(未设置)'}</p>
            </div>
            <div class="form-group">
              <label>Base URL</label>
              <input type="text" id="qianwen-url" value="${s.QIANWEN_BASE_URL || 'https://dashscope.aliyuncs.com/compatible-mode/v1'}">
            </div>
            <div class="form-group">
              <label>Model</label>
              <input type="text" id="qianwen-model" value="${s.QIANWEN_MODEL || 'qwen3.7-max'}">
            </div>
            <div class="form-group" style="display:flex;align-items:flex-end;">
              <button class="btn btn-outline" onclick="SettingsPage.testConnection('qianwen')">测试连接</button>
            </div>
          </div>
        </div>

        <div class="settings-section">
          <h3>评估参数</h3>
          <div class="settings-grid">
            <div class="form-group">
              <label>Temperature</label>
              <input type="number" id="temperature" value="${s.TEMPERATURE || '0.3'}" step="0.1" min="0" max="2">
              <p class="text-sm text-muted" style="margin-top:4px;">建议 0.1-0.5，越低越稳定</p>
            </div>
            <div class="form-group">
              <label>超时时间 (毫秒)</label>
              <input type="number" id="timeout" value="${s.TIMEOUT_MS || '120000'}" step="10000" min="30000" max="600000">
            </div>
          </div>
        </div>

        <button class="btn btn-primary btn-lg" onclick="SettingsPage.save()">保存设置</button>
        <span id="save-status" class="text-sm text-muted" style="margin-left:12px;"></span>
      `;
    } catch (err) {
      document.getElementById('settings-content').innerHTML =
        `<div class="error-state"><h3>加载失败</h3><p>${err.message}</p></div>`;
    } finally {
      hideLoader();
    }
  },

  onModelChange() {
    const model = document.getElementById('active-model').value;
    const deepseekSection = document.getElementById('deepseek-section');
    const qianwenSection = document.getElementById('qianwen-section');
    if (model === 'deepseek') {
      deepseekSection.style.opacity = '1';
      qianwenSection.style.opacity = '0.5';
    } else {
      deepseekSection.style.opacity = '0.5';
      qianwenSection.style.opacity = '1';
    }
  },

  async save() {
    const settings = {
      ACTIVE_MODEL: document.getElementById('active-model').value,
      DEEPSEEK_API_KEY: document.getElementById('deepseek-key').value,
      DEEPSEEK_BASE_URL: document.getElementById('deepseek-url').value,
      DEEPSEEK_MODEL: document.getElementById('deepseek-model').value,
      QIANWEN_API_KEY: document.getElementById('qianwen-key').value,
      QIANWEN_BASE_URL: document.getElementById('qianwen-url').value,
      QIANWEN_MODEL: document.getElementById('qianwen-model').value,
      TEMPERATURE: document.getElementById('temperature').value,
      TIMEOUT_MS: document.getElementById('timeout').value,
    };

    try {
      await API.updateSettings(settings);
      document.getElementById('save-status').textContent = '已保存';
      document.getElementById('save-status').style.color = 'var(--green)';
      await AppState.loadSettings();
      Router.updateSidebar();
      setTimeout(() => {
        document.getElementById('save-status').textContent = '';
      }, 2000);
    } catch (err) {
      document.getElementById('save-status').textContent = '保存失败: ' + err.message;
      document.getElementById('save-status').style.color = 'var(--red)';
    }
  },

  async testConnection(model) {
    showToast(`正在测试 ${model === 'deepseek' ? 'DeepSeek' : '千问'} 连接...`, 'info');
    try {
      // Save current settings first
      await SettingsPage.save();
      const result = await API.testModel(model);
      if (result.success) {
        showToast(`${model === 'deepseek' ? 'DeepSeek' : '千问'} 连接成功！返回: ${result.message}`, 'success');
      } else {
        showToast(`连接失败: ${result.error}`, 'error');
      }
    } catch (err) {
      showToast(`连接测试失败: ${err.message}`, 'error');
    }
  },
};
