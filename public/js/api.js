// API client
const API = {
  async request(method, path, body, isJson = true) {
    const opts = { method, headers: {} };
    if (body && method !== 'GET') {
      if (body instanceof FormData) {
        opts.body = body;
      } else {
        opts.headers['Content-Type'] = 'application/json';
        opts.body = JSON.stringify(body);
      }
    }
    const res = await fetch(path, opts);
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(err.error || `HTTP ${res.status}`);
    }
    return isJson ? res.json() : res;
  },

  // Projects
  getProjects: () => API.request('GET', '/api/projects'),
  getProject: (id) => API.request('GET', `/api/projects/${id}`),
  createProject: (formData) => API.request('POST', '/api/projects', formData),
  deleteProject: (id) => API.request('DELETE', `/api/projects/${id}`),
  updateProject: (id, content) => API.request('PUT', `/api/projects/${id}`, { content }),

  // Evaluation (SSE)
  evaluateProject: (id, onEvent) => {
    return new Promise((resolve, reject) => {
      fetch(`/api/projects/${id}/evaluate`, { method: 'POST' })
        .then(response => {
          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          let buffer = '';

          function read() {
            reader.read().then(({ done, value }) => {
              if (done) { resolve(); return; }
              buffer += decoder.decode(value, { stream: true });
              const lines = buffer.split('\n');
              buffer = lines.pop();
              let currentEvent = 'message';
              for (const line of lines) {
                if (line.startsWith('event: ')) {
                  currentEvent = line.substring(7).trim();
                } else if (line.startsWith('data: ')) {
                  try {
                    const data = JSON.parse(line.substring(6));
                    if (onEvent) onEvent(currentEvent, data);
                    if (currentEvent === 'error') reject(new Error(data.message));
                  } catch (e) { /* parse error */ }
                }
              }
              read();
            }).catch(reject);
          }
          read();
        }).catch(reject);
    });
  },

  // Reports
  getReport: (projectId) => API.request('GET', `/api/projects/${projectId}/report`),
  deleteReport: (projectId) => API.request('DELETE', `/api/projects/${projectId}/report`),

  // Samples
  getSamples: () => API.request('GET', '/api/samples'),
  calibrateSample: (projectId, label, notes) =>
    API.request('POST', `/api/samples/${projectId}/calibrate`, { calibration_label: label, calibration_notes: notes }),
  exportSamples: () => API.request('GET', '/api/samples/export'),
  importSamples: (samples) => API.request('POST', '/api/samples/import', { samples }),

  // Rules
  getRules: () => API.request('GET', '/api/rules'),
  getRuleContent: (filename) => API.request('GET', `/api/rules/${filename}`),
  saveRule: (filename, content) => API.request('PUT', `/api/rules/${filename}`, { content }),
  reloadRules: () => API.request('POST', '/api/rules/reload'),

  // Settings
  getSettings: () => API.request('GET', '/api/settings'),
  updateSettings: (settings) => API.request('PUT', '/api/settings', settings),
  testModel: (model) => API.request('POST', '/api/settings/test-model', { model }),
};
