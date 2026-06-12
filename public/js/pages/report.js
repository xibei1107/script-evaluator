// Report page - Evaluation report display
const ReportPage = {
  projectId: null,

  async render(projectId) {
    this.projectId = projectId;
    const content = document.getElementById('report-content');

    try {
      showLoader('加载评估报告...');
      await AppState.loadProjects();

      const project = AppState.projects.find(p => p.id === projectId);
      if (!project) { showToast('项目不存在', 'error'); Router.navigate('/'); return; }

      AppState.currentProject = project;

      // If not evaluated yet, show evaluation prompt
      if (project.status === 'draft') {
        content.innerHTML = this.renderEvaluationPrompt(project);
        hideLoader();
        return;
      }

      // If evaluating, show progress
      if (project.status === 'evaluating') {
        content.innerHTML = this.renderEvaluationProgress(project, []);
        hideLoader();
        return;
      }

      // Load report
      let report;
      try {
        const data = await API.getReport(projectId);
        report = data.report;
      } catch (e) {
        // No report yet
        content.innerHTML = this.renderEvaluationPrompt(project);
        hideLoader();
        return;
      }

      AppState.currentReport = report;
      this.renderReport(report, project);
      this.renderHeaderActions(report, project);

    } catch (err) {
      content.innerHTML = `<div class="error-state"><h3>加载失败</h3><p>${err.message}</p></div>`;
    } finally {
      hideLoader();
    }
  },

  renderEvaluationPrompt(project) {
    return `
      <div class="card" style="text-align:center;padding:60px 20px;">
        <div style="font-size:48px;margin-bottom:16px;">📋</div>
        <h3 style="margin-bottom:8px;">${escapeHtml(project.title)}</h3>
        <p class="text-muted mb-2">${AppState.scriptTypeLabel(project.script_type)} · ${(project.word_count || 0).toLocaleString()}字</p>
        <p class="text-muted mb-2">尚未进行评估，点击下方按钮开始</p>
        <button class="btn btn-primary btn-lg" onclick="ReportPage.startEvaluation('${project.id}')">开始评估</button>
      </div>
    `;
  },

  renderEvaluationProgress(project, steps) {
    const stepsHtml = steps.length > 0 ? steps.map(s => `
      <div class="eval-step ${s.status}">
        <span class="step-icon">${s.status === 'done' ? '✓' : s.status === 'running' ? '⟳' : '○'}</span>
        <span>${s.name}</span>
      </div>
    `).join('') : '<p class="text-muted">准备开始评估...</p>';

    return `
      <div class="eval-progress-container">
        <div class="card" style="margin-bottom:16px;">
          <div style="display:flex;align-items:center;gap:16px;">
            <div style="font-size:48px;">🔍</div>
            <div style="flex:1;">
              <h3 style="margin-bottom:4px;">${escapeHtml(project.title)}</h3>
              <p class="text-muted text-sm">${AppState.scriptTypeLabel(project.script_type)} · ${(project.word_count || 0).toLocaleString()}字 · 评估进行中</p>
            </div>
            <button class="btn btn-outline btn-sm" onclick="ReportPage.showScriptPreview('${project.id}')">查看原文</button>
          </div>
        </div>
        <div class="card">
          <h4 style="margin-bottom:12px;">评估进度</h4>
          <div class="eval-steps" id="eval-steps">${stepsHtml}</div>
        </div>
      </div>
    `;
  },

  async showScriptPreview(projectId) {
    try {
      const data = await API.getProject(projectId);
      const project = data.project;
      showModal(project.title, `
        <div class="rule-file-content" style="max-height:500px;white-space:pre-wrap;font-size:13px;">${escapeHtml(project.script_content || '(空)')}</div>
      `, [{ label: '关闭', cls: 'btn-outline' }]);
    } catch (err) {
      showToast('加载失败', 'error');
    }
  },

  renderReport(report, project) {
    document.getElementById('report-title').textContent = project.title;

    const rounds = report.rounds || {};
    const suggestions = report.suggestions || [];
    const scoreColor = AppState.scoreColor(report.overall_score);

    // Collect all findings
    const allFindings = [];
    const roundOrder = ['policy', 'platform', 'quality', 'market', 'production'];
    for (const key of roundOrder) {
      if (rounds[key] && rounds[key].findings) {
        allFindings.push(...rounds[key].findings.map(f => ({ ...f, _dimension: key })));
      }
    }
    const redFindings = allFindings.filter(f => f.severity === 'red');
    const yellowFindings = allFindings.filter(f => f.severity === 'yellow');
    const greenFindings = allFindings.filter(f => f.severity === 'green');

    const content = document.getElementById('report-content');
    content.innerHTML = `
      <div class="report-layout">
        <!-- Left sidebar -->
        <div class="report-sidebar">
          <div class="card score-overview">
            <div class="big-score ${scoreColor}">${report.overall_score}</div>
            <div class="score-label">综合评分</div>
            <div class="mt-1">
              <span class="conclusion-badge ${report.conclusion}">${AppState.conclusionLabel(report.conclusion)}</span>
            </div>
            ${report.conclusion_reason ? `<p class="text-sm text-muted mt-2">${escapeHtml(report.conclusion_reason)}</p>` : ''}
          </div>

          <div class="card">
            <h4 style="margin-bottom:12px;font-size:13px;color:var(--text-secondary);">维度评分</h4>
            <div class="dimension-scores">
              ${roundOrder.map(key => {
                if (!rounds[key]) return '';
                const s = rounds[key].score;
                const sc = AppState.scoreColor(s);
                const labels = { policy: '政策红线', platform: '平台合规', quality: '内容质量', market: '市场适配', production: '制作可行性' };
                return `
                  <div class="dim-item">
                    <span class="dim-label">${labels[key]}</span>
                    <span class="dim-score ${sc}">${s}</span>
                  </div>
                `;
              }).join('')}
            </div>
          </div>

          <div class="card">
            <h4 style="margin-bottom:12px;font-size:13px;color:var(--text-secondary);">问题统计</h4>
            <div style="display:flex;gap:12px;font-size:13px;">
              <span style="color:var(--red);">🔴 红线: ${redFindings.length}</span>
              <span style="color:var(--yellow);">🟡 黄线: ${yellowFindings.length}</span>
              <span style="color:var(--green);">🟢 优化: ${greenFindings.length}</span>
            </div>
          </div>
        </div>

        <!-- Right: Detail -->
        <div class="report-main">
          ${redFindings.length > 0 ? `
          <div class="findings-section red">
            <h3>🔴 红线问题 <span class="count">${redFindings.length}</span></h3>
            ${redFindings.map(f => this.renderFindingCard(f, 'red')).join('')}
          </div>` : ''}

          ${yellowFindings.length > 0 ? `
          <div class="findings-section yellow">
            <h3>🟡 黄线问题 <span class="count">${yellowFindings.length}</span></h3>
            ${yellowFindings.map(f => this.renderFindingCard(f, 'yellow')).join('')}
          </div>` : ''}

          ${greenFindings.length > 0 ? `
          <div class="findings-section green">
            <h3>🟢 优化建议 <span class="count">${greenFindings.length}</span></h3>
            ${greenFindings.map(f => this.renderFindingCard(f, 'green')).join('')}
          </div>` : ''}

          ${rounds.synthesis ? `
          <div class="summary-section">
            <h3>修改方向总结</h3>
            ${rounds.synthesis.confidence ? `
            <p style="margin-bottom:8px;font-size:13px;">
              置信度: <span style="font-weight:700;color:${rounds.synthesis.confidence === 'high' ? 'var(--green)' : rounds.synthesis.confidence === 'medium' ? 'var(--yellow)' : 'var(--red)'}">${rounds.synthesis.confidence === 'high' ? '高' : rounds.synthesis.confidence === 'medium' ? '中' : '低（建议人工复核）'}</span>
            </p>` : ''}
            ${rounds.synthesis.self_check && rounds.synthesis.self_check.cross_validation_summary ? `
            <p style="margin-bottom:12px;font-size:13px;color:var(--text-secondary);">${escapeHtml(rounds.synthesis.self_check.cross_validation_summary)}</p>` : ''}
            ${Array.isArray(suggestions) ? suggestions.map(s => `<p style="margin-bottom:8px;">• ${escapeHtml(s)}</p>`).join('') : ''}
          </div>` : ''}
        </div>
      </div>
    `;
  },

  renderFindingCard(finding, severity) {
    return `
      <div class="finding-card ${severity}">
        <div class="finding-header">
          <span class="finding-category">${escapeHtml(finding.category || finding._dimension || '')}</span>
        </div>
        ${finding.excerpt ? `<div class="finding-excerpt">${escapeHtml(finding.excerpt)}</div>` : ''}
        ${finding.reason ? `<div class="finding-reason"><strong>原因:</strong> ${escapeHtml(finding.reason)}</div>` : ''}
        ${finding.suggestion ? `<div class="finding-suggestion"><strong>建议:</strong> ${escapeHtml(finding.suggestion)}</div>` : ''}
        ${finding.revised_example ? `<div class="finding-example"><strong>修改示例:</strong> "${escapeHtml(finding.revised_example)}"</div>` : ''}
      </div>
    `;
  },

  renderHeaderActions(report, project) {
    const actions = document.getElementById('report-header-actions');
    actions.innerHTML = `
      <button class="btn btn-outline btn-sm" onclick="ReportPage.exportReport('${project.id}')">导出 MD</button>
      <button class="btn btn-outline btn-sm" onclick="ReportPage.reEvaluate('${project.id}')">重新评估</button>
      <button class="btn btn-outline btn-sm" onclick="ReportPage.calibrate('${project.id}')">标记校准</button>
    `;
  },

  // Start evaluation with SSE
  async startEvaluation(projectId) {
    const content = document.getElementById('report-content');
    const steps = [
      { name: '开始评估', status: 'done' },
    ];

    // For full script, show 6 rounds; for outline, show 3
    const project = AppState.currentProject || AppState.projects.find(p => p.id === projectId);
    const isOutline = project && project.script_type === 'outline';

    if (isOutline) {
      steps.push(
        { name: '题材风险预判', status: 'running' },
        { name: '综合研判', status: 'pending' }
      );
    } else {
      steps.push(
        { name: '政策红线扫描', status: 'running' },
        { name: '平台合规评估', status: 'pending' },
        { name: '内容质量分析', status: 'pending' },
        { name: '市场适配分析', status: 'pending' },
        { name: '制作可行性分析', status: 'pending' },
        { name: '综合研判', status: 'pending' }
      );
    }

    content.innerHTML = this.renderEvaluationProgress(project || { title: '...', word_count: 0 }, steps);

    let stepIndex = 0;
    const evalSteps = document.getElementById('eval-steps');

    try {
      await API.evaluateProject(projectId, (event, data) => {
        if (event === 'round_start') {
          stepIndex++;
          if (stepIndex < steps.length) {
            for (let i = 0; i < steps.length; i++) {
              if (i < stepIndex) steps[i].status = 'done';
              else if (i === stepIndex) steps[i].status = 'running';
              else steps[i].status = 'pending';
            }
            evalSteps.innerHTML = steps.map(s => `
              <div class="eval-step ${s.status}">
                <span class="step-icon">${s.status === 'done' ? '✓' : s.status === 'running' ? '⟳' : '○'}</span>
                <span>${s.name}</span>
              </div>
            `).join('');
          }
        }

        if (event === 'done') {
          showToast(`评估完成 - 综合评分: ${data.overall_score}`, 'success');
          // Reload project and report
          AppState.loadProjects().then(() => {
            Router.navigate(`/report/${projectId}`);
          });
        }

        if (event === 'error') {
          showToast(data.message, 'error');
        }
      });
    } catch (err) {
      showToast(`评估失败: ${err.message}`, 'error');
      Router.navigate(`/report/${projectId}`);
    }
  },

  async reEvaluate(projectId) {
    showModal('重新评估', '<p>将删除现有评估报告并重新评估，确定继续？</p>', [
      { label: '取消', cls: 'btn-outline' },
      { label: '重新评估', cls: 'btn-primary', onClick: async () => {
        try {
          await API.deleteReport(projectId);
          showToast('已清除旧报告，正在开始评估...', 'info');
          Router.navigate(`/report/${projectId}`);
        } catch (err) { showToast(err.message, 'error'); }
      }},
    ]);
  },

  async calibrate(projectId) {
    showModal('标记校准', `
      <p class="mb-1">为该评估报告标记人工校准状态</p>
      <div class="form-group">
        <label>校准标签</label>
        <select id="calib-label">
          <option value="approved">已过审</option>
          <option value="rejected">已拒绝</option>
          <option value="revised_approved">修改后过审</option>
        </select>
      </div>
      <div class="form-group">
        <label>备注</label>
        <textarea id="calib-notes" placeholder="校准备注..."></textarea>
      </div>
    `, [
      { label: '取消', cls: 'btn-outline' },
      { label: '确认', cls: 'btn-primary', onClick: async () => {
        try {
          const label = document.getElementById('calib-label').value;
          const notes = document.getElementById('calib-notes').value;
          await API.calibrateSample(projectId, label, notes);
          showToast('校准完成，已加入样本库', 'success');
        } catch (err) { showToast(err.message, 'error'); }
      }},
    ]);
  },

  async exportReport(projectId) {
    try {
      const response = await fetch(`/api/projects/${projectId}/report/export`);
      if (!response.ok) {
        const errData = await response.json().catch(() => ({ error: '导出失败' }));
        throw new Error(errData.error || `HTTP ${response.status}`);
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `评估报告.md`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast('报告已导出', 'success');
    } catch (err) {
      showToast(`导出失败: ${err.message}`, 'error');
    }
  },
};
