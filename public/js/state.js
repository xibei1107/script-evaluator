// Global state management
const AppState = {
  projects: [],
  currentProject: null,
  currentReport: null,
  settings: {},
  modelBadge: 'DeepSeek V4 Pro',

  // Module config
  modules: [
    { id: 'dashboard', label: '项目列表', icon: '📋', route: '/' },
    { id: 'submit', label: '提交剧本', icon: '📤', route: '/submit' },
    { id: 'samples', label: '样本库', icon: '📚', route: '/samples' },
    { id: 'rules', label: '规则库', icon: '📜', route: '/rules' },
    { id: 'settings', label: '设置', icon: '⚙️', route: '/settings' },
  ],

  async loadProjects() {
    try {
      const data = await API.getProjects();
      this.projects = data.projects || [];
    } catch (e) {
      console.error('Failed to load projects:', e);
      this.projects = [];
    }
  },

  async loadSettings() {
    try {
      const data = await API.getSettings();
      this.settings = data.settings || {};
      if (this.settings.ACTIVE_MODEL === 'qianwen') {
        this.modelBadge = '千问 3.7 Max';
      } else {
        this.modelBadge = 'DeepSeek V4 Pro';
      }
      document.getElementById('model-badge').textContent = this.modelBadge;
    } catch (e) {
      console.error('Failed to load settings:', e);
    }
  },

  conclusionLabel(conclusion) {
    const labels = {
      recommend: '建议立项',
      revise_resubmit: '修改后重审',
      not_recommend: '不建议立项',
    };
    return labels[conclusion] || conclusion || '';
  },

  statusLabel(status) {
    const labels = {
      draft: '待评估',
      evaluating: '评估中',
      completed: '已完成',
    };
    return labels[status] || status || '';
  },

  scriptTypeLabel(type) {
    return type === 'outline' ? '大纲' : '全本';
  },

  scoreColor(score) {
    if (score >= 80) return 'high';
    if (score >= 60) return 'medium';
    return 'low';
  },
};
