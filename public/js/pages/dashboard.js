// Dashboard - Project list
const DashboardPage = {
  async render() {
    showLoader('加载项目列表...');
    try {
      await AppState.loadProjects();
      const section = document.getElementById('page-dashboard');
      const listEl = document.getElementById('project-list');
      const emptyEl = document.getElementById('empty-state');

      if (AppState.projects.length === 0) {
        listEl.innerHTML = '';
        emptyEl.classList.remove('hidden');
      } else {
        emptyEl.classList.add('hidden');
        listEl.innerHTML = AppState.projects.map(p => {
          const statusBadge = p.status ? `<span class="badge badge-${p.status}">${AppState.statusLabel(p.status)}</span>` : '';
          const typeBadge = p.script_type ? `<span class="badge badge-draft">${AppState.scriptTypeLabel(p.script_type)}</span>` : '';
          const conclusionBadge = p.conclusion ? `<span class="badge badge-${p.conclusion === 'recommend' ? 'recommend' : p.conclusion === 'revise_resubmit' ? 'revise' : 'not-recommend'}">${AppState.conclusionLabel(p.conclusion)}</span>` : '';
          const scoreDisplay = p.overall_score ? `<span style="font-weight:700;color:var(--${AppState.scoreColor(p.overall_score) === 'high' ? 'green' : AppState.scoreColor(p.overall_score) === 'medium' ? 'yellow' : 'red'})">${p.overall_score}分</span>` : '';

          return `
            <div class="card project-card" onclick="Router.navigate('/report/${p.id}')">
              <div class="card-title">${escapeHtml(p.title)}</div>
              <div class="card-meta">
                ${typeBadge}
                ${statusBadge}
                ${conclusionBadge}
                ${scoreDisplay}
                ${p.word_count ? `<span>${p.word_count.toLocaleString()}字</span>` : ''}
                <span>${p.created_at || ''}</span>
              </div>
              <div style="margin-top:12px;display:flex;gap:8px;">
                <button class="btn btn-outline btn-sm" onclick="event.stopPropagation(); DashboardPage.evaluateProject('${p.id}')">评估</button>
                <button class="btn btn-ghost btn-sm" onclick="event.stopPropagation(); DashboardPage.deleteProject('${p.id}')">删除</button>
              </div>
            </div>
          `;
        }).join('');
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      hideLoader();
    }
  },

  async evaluateProject(id) {
    showToast('正在开始评估...', 'info');
    Router.navigate(`/report/${id}`);
  },

  async deleteProject(id) {
    showModal('确认删除', '<p>删除后数据无法恢复，确定要删除这个项目吗？</p>', [
      { label: '取消', cls: 'btn-outline' },
      { label: '确认删除', cls: 'btn-danger', onClick: async () => {
        try {
          await API.deleteProject(id);
          showToast('项目已删除', 'success');
          DashboardPage.render();
        } catch (err) { showToast(err.message, 'error'); }
      }},
    ]);
  },
};

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
