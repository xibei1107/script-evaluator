// Hash-based SPA router
const Router = {
  currentModule: null,

  init() {
    window.addEventListener('hashchange', () => this.handleRoute());
    this.renderSidebar();
    this.handleRoute();
  },

  renderSidebar() {
    const navList = document.getElementById('nav-list');
    navList.innerHTML = AppState.modules.map(m => `
      <li>
        <a href="#${m.route}" data-route="${m.route}" onclick="Router.navigate('${m.route}')">
          <span class="nav-icon">${m.icon}</span>
          ${m.label}
        </a>
      </li>
    `).join('');
  },

  updateSidebar() {
    this.renderSidebar();
    this.highlightNav();
  },

  navigate(path) {
    window.location.hash = '#' + path;
  },

  handleRoute() {
    const hash = window.location.hash.slice(1) || '/';
    this.highlightNav();

    // Hide all pages
    document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));

    if (hash === '/' || hash === '') {
      this.showPage('dashboard');
      DashboardPage.render();
    } else if (hash === '/submit') {
      this.showPage('submit');
      SubmitPage.render();
    } else if (hash.startsWith('/report/')) {
      const projectId = hash.split('/')[2];
      this.showPage('report');
      ReportPage.render(projectId);
    } else if (hash === '/samples') {
      this.showPage('samples');
      SamplesPage.render();
    } else if (hash === '/rules') {
      this.showPage('rules');
      RulesPage.render();
    } else if (hash === '/settings') {
      this.showPage('settings');
      SettingsPage.render();
    } else {
      this.showPage('dashboard');
      DashboardPage.render();
    }
  },

  showPage(moduleId) {
    const page = document.getElementById(`page-${moduleId}`);
    if (page) {
      page.classList.remove('hidden');
      this.currentModule = moduleId;
    }
  },

  highlightNav() {
    const hash = window.location.hash.slice(1) || '/';
    document.querySelectorAll('#nav-list a').forEach(a => {
      a.classList.remove('active');
      if (a.getAttribute('data-route') === hash) {
        a.classList.add('active');
      }
    });
  },
};
