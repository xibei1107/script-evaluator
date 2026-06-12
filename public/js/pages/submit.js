// Submit page - File upload + text paste
const SubmitPage = {
  selectedFile: null,
  detectedType: '',

  render() {
    const area = document.getElementById('submit-area');
    area.innerHTML = `
      <div class="card" style="margin-bottom:16px;">
        <div class="upload-zone" id="upload-zone">
          <div class="upload-icon">📄</div>
          <div class="upload-text">拖拽文件到此处 或 点击选择</div>
          <div class="upload-hint">支持 PDF / Word / Markdown / TXT 格式</div>
          <input type="file" id="file-input" accept=".pdf,.docx,.md,.txt" style="display:none">
        </div>
        <div id="file-info" class="hidden" style="margin-top:16px; padding:12px; background:var(--bg-secondary); border-radius:var(--radius);">
          <div style="display:flex;align-items:center;gap:8px;">
            <span id="file-name" style="font-weight:600;"></span>
            <span id="file-type-badge" class="badge badge-draft"></span>
            <button class="btn btn-ghost btn-sm" onclick="SubmitPage.clearFile()">✕</button>
          </div>
          <div id="file-detect-info" class="text-sm text-muted mt-1"></div>
        </div>
      </div>

      <div class="card" style="margin-bottom:16px;">
        <h3 style="margin-bottom:12px;font-size:14px;">或直接粘贴剧本内容</h3>
        <textarea id="text-input" class="form-group" style="min-height:200px;width:100%;" placeholder="在此粘贴剧本或大纲内容..."></textarea>
        <button class="btn btn-outline btn-sm" onclick="SubmitPage.detectPasted()">检测类型</button>
        <span id="paste-detect-info" class="text-sm text-muted" style="margin-left:8px;"></span>
      </div>

      <button class="btn btn-primary btn-lg" id="submit-btn" onclick="SubmitPage.submit()" disabled>开始评估</button>
    `;

    this.setupUpload();
  },

  setupUpload() {
    const zone = document.getElementById('upload-zone');
    const input = document.getElementById('file-input');

    zone.addEventListener('click', () => input.click());
    zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('drag-over'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
    zone.addEventListener('drop', (e) => {
      e.preventDefault();
      zone.classList.remove('drag-over');
      const file = e.dataTransfer.files[0];
      if (file) this.handleFile(file);
    });
    input.addEventListener('change', () => {
      if (input.files[0]) this.handleFile(input.files[0]);
    });

    document.getElementById('text-input').addEventListener('input', () => {
      document.getElementById('submit-btn').disabled = !document.getElementById('text-input').value.trim();
    });
  },

  handleFile(file) {
    this.selectedFile = file;
    document.getElementById('upload-zone').classList.add('hidden');
    document.getElementById('file-info').classList.remove('hidden');
    document.getElementById('file-name').textContent = file.name;

    const ext = file.name.split('.').pop().toLowerCase();
    document.getElementById('file-type-badge').textContent = ext.toUpperCase();

    // Auto-detect by reading file
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target.result;
      this.detectedType = this.detectType(text);
      document.getElementById('file-detect-info').textContent =
        `自动识别: ${this.detectedType === 'outline' ? '大纲' : '全本剧本'} (${text.length.toLocaleString()}字)`;
    };
    reader.readAsText(file);

    document.getElementById('submit-btn').disabled = false;
  },

  clearFile() {
    this.selectedFile = null;
    this.detectedType = '';
    document.getElementById('upload-zone').classList.remove('hidden');
    document.getElementById('file-info').classList.add('hidden');
    document.getElementById('file-input').value = '';
    const textInput = document.getElementById('text-input');
    document.getElementById('submit-btn').disabled = !this.selectedFile && !textInput.value.trim();
  },

  detectPasted() {
    const text = document.getElementById('text-input').value;
    if (!text.trim()) { showToast('请先粘贴内容', 'error'); return; }
    const type = this.detectType(text);
    document.getElementById('paste-detect-info').textContent =
      `识别结果: ${type === 'outline' ? '大纲' : '全本剧本'} (${text.length.toLocaleString()}字)`;
  },

  detectType(text) {
    const wordCount = text.length;
    const hasDialogues = /[「『""].*?[」』""]/.test(text);
    const hasSceneHeaders = /第[一二三四五六七八九十\d]+[场幕集]/.test(text);
    let score = 0;
    if (wordCount < 3000) score++;
    if (!hasDialogues) score++;
    if (!hasSceneHeaders) score++;
    return score >= 2 ? 'outline' : 'fullscript';
  },

  async submit() {
    const textInput = document.getElementById('text-input').value.trim();

    if (this.selectedFile) {
      // File upload
      const formData = new FormData();
      formData.append('file', this.selectedFile);
      try {
        showLoader('上传并解析文件中...');
        const data = await API.createProject(formData);
        showToast('剧本已提交，正在开始评估...', 'success');
        Router.navigate(`/report/${data.project.id}`);
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        hideLoader();
      }
    } else if (textInput) {
      // Text paste
      try {
        showLoader('提交剧本中...');
        const data = await API.request('POST', '/api/projects', { content: textInput });
        showToast('剧本已提交，正在开始评估...', 'success');
        Router.navigate(`/report/${data.project.id}`);
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        hideLoader();
      }
    }
  },
};
