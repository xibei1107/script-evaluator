// Samples page
const SamplesPage = {
  async render() {
    const el = document.getElementById('samples-list');
    try {
      showLoader('加载样本库...');
      const data = await API.getSamples();
      const samples = data.samples || [];

      if (samples.length === 0) {
        el.innerHTML = `<div class="empty-state"><p>暂无样本，对评估报告进行校准后会自动生成样本</p></div>`;
      } else {
        el.innerHTML = samples.map(s => `
          <div class="card sample-card">
            <div class="sample-header">
              <strong>${escapeHtml(s.script_title || '未命名')}</strong>
              <span class="badge ${s.script_type === 'outline' ? 'badge-draft' : 'badge-completed'}">${AppState.scriptTypeLabel(s.script_type)}</span>
              <span class="badge ${
                s.calibration_label === 'approved' ? 'badge-recommend' :
                s.calibration_label === 'rejected' ? 'badge-not-recommend' : 'badge-revise'
              }">${
                s.calibration_label === 'approved' ? '已过审' :
                s.calibration_label === 'rejected' ? '已拒绝' : '修改后过审'
              }</span>
            </div>
            ${s.script_excerpt ? `<p class="text-sm text-muted">${escapeHtml(s.script_excerpt.substring(0, 200))}...</p>` : ''}
            ${s.calibration_notes ? `<p class="text-sm mt-1"><strong>备注:</strong> ${escapeHtml(s.calibration_notes)}</p>` : ''}
            <p class="text-sm text-muted mt-1">校准时间: ${s.calibrated_at || ''}</p>
          </div>
        `).join('');
      }
    } catch (err) {
      el.innerHTML = `<div class="error-state"><h3>加载失败</h3><p>${err.message}</p></div>`;
    } finally {
      hideLoader();
    }
  },

  async exportSamples() {
    try {
      const data = await API.exportSamples();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = 'samples-export.json'; a.click();
      URL.revokeObjectURL(url);
      showToast('样本导出成功', 'success');
    } catch (err) { showToast(err.message, 'error'); }
  },

  importSamples() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        const text = await file.text();
        const data = JSON.parse(text);
        await API.importSamples(data.samples || []);
        showToast('样本导入成功', 'success');
        SamplesPage.render();
      } catch (err) { showToast(`导入失败: ${err.message}`, 'error'); }
    };
    input.click();
  },
};
