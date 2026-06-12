// Rules page
const RulesPage = {
  async render() {
    const el = document.getElementById('rules-content');
    try {
      showLoader('加载规则库...');
      const data = await API.getRules();
      const rules = data.rules || [];

      if (rules.length === 0) {
        el.innerHTML = `<div class="empty-state"><p>规则库为空，将在 prompts/ 目录下自动创建规则文件</p></div>`;
      } else {
        el.innerHTML = rules.map(rule => `
          <div class="card rule-file-card">
            <div class="rule-file-header">
              <h3>${rule.name}</h3>
              <div style="display:flex;gap:8px;">
                <button class="btn btn-outline btn-sm" onclick="RulesPage.editRule('${rule.name}')">编辑</button>
              </div>
            </div>
            <div class="rule-file-content" id="rule-content-${rule.name}">
              加载中...
            </div>
          </div>
        `).join('');

        // Load content for each rule file
        for (const rule of rules) {
          try {
            const contentData = await API.getRuleContent(rule.name);
            const contentEl = document.getElementById(`rule-content-${rule.name}`);
            if (contentEl) contentEl.textContent = contentData.content || '(空)';
          } catch (e) {
            const contentEl = document.getElementById(`rule-content-${rule.name}`);
            if (contentEl) contentEl.textContent = '加载失败';
          }
        }
      }
    } catch (err) {
      el.innerHTML = `<div class="error-state"><h3>加载失败</h3><p>${err.message}</p></div>`;
    } finally {
      hideLoader();
    }
  },

  async editRule(filename) {
    try {
      const data = await API.getRuleContent(filename);
      showModal(`编辑 ${filename}`, `
        <textarea id="rule-editor" style="min-height:400px;width:100%;font-family:monospace;font-size:13px;">${escapeHtml(data.content || '')}</textarea>
      `, [
        { label: '取消', cls: 'btn-outline' },
        { label: '保存', cls: 'btn-primary', onClick: async () => {
          try {
            const content = document.getElementById('rule-editor').value;
            await API.saveRule(filename, content);
            showToast('规则已保存', 'success');
            RulesPage.render();
          } catch (err) { showToast(err.message, 'error'); }
        }},
      ]);
    } catch (err) { showToast(err.message, 'error'); }
  },

  async reloadRules() {
    try {
      await API.reloadRules();
      showToast('规则已重新加载', 'success');
      RulesPage.render();
    } catch (err) { showToast(err.message, 'error'); }
  },
};
