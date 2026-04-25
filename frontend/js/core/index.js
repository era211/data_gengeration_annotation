/* ============================================================
   CORE MODULES - 整合自 app.js 的核心功能
   ============================================================ */

/* ===== API Client ===== */
const API = {
  async request(method, url, body) {
    const opts = { method, headers: { 'Content-Type': 'application/json' } };
    if (body !== undefined) opts.body = JSON.stringify(body);
    const res = await fetch(url, opts);
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: res.statusText }));
      throw new Error(err.detail || 'Request failed');
    }
    if (res.status === 204) return null;
    return res.json();
  },
  get: (url) => API.request('GET', url),
  post: (url, body) => API.request('POST', url, body),
  put: (url, body) => API.request('PUT', url, body),
  delete: (url) => API.request('DELETE', url),
};

/* ===== Auth State ===== */
const _authState = {
  currentUser: null,
  isAuthenticated: false,
  initialized: false,
};

window.getAuthState = function() {
  return { ..._authState };
};

window.isAnnotator = function() {
  if (!_authState.isAuthenticated) return false;
  const role = _authState.currentUser?.role;
  return role === 'annotator' || role === 'admin';
};

window.isReviewer = function() {
  if (!_authState.isAuthenticated) return false;
  const role = _authState.currentUser?.role;
  return role === 'first_reviewer' || role === 'second_reviewer' || role === 'admin';
};

window.isFirstReviewer = function() {
  if (!_authState.isAuthenticated) return false;
  const role = _authState.currentUser?.role;
  return role === 'first_reviewer' || role === 'admin';
};

window.isSecondReviewer = function() {
  if (!_authState.isAuthenticated) return false;
  const role = _authState.currentUser?.role;
  return role === 'second_reviewer' || role === 'admin';
};

window.isAdmin = function() {
  if (!_authState.isAuthenticated) return false;
  return _authState.currentUser?.role === 'admin';
};

function isReviewerRole(role) {
  return role === 'first_reviewer' || role === 'second_reviewer' || role === 'reviewer' || role === 'admin';
}

const ROLE_LABELS = {
  annotator: '标注员',
  reviewer: '通用审核员',
  first_reviewer: '初审员',
  second_reviewer: '复审员',
  admin: '管理员'
};

const ROLE_BADGE = {
  admin: 'badge-danger',
  annotator: 'badge-primary',
  reviewer: 'badge-warning',
  first_reviewer: 'badge-info',
  second_reviewer: 'badge-info'
};

const TASK_LABELS = {
  text_classification: '文本分类',
  ner: '命名实体识别',
  qa: '问答对',
  instruction_tuning: '指令调优',
  event_annotation: '事件标注',
  summarization: '文本摘要',
  translation: '机器翻译',
  text_generation: '文本续写',
};

const TASK_COLORS = {
  text_classification: 'badge-primary',
  ner: 'badge-success',
  qa: 'badge-warning',
  instruction_tuning: 'badge-info',
  event_annotation: 'badge-danger',
  summarization: 'badge-primary',
  translation: 'badge-success',
  text_generation: 'badge-warning',
};

const STATUS_LABELS = {
  pending: '待标注',
  annotated: '已标注',
  submitted: '已提交',
  reviewed: '已通过',
  rejected: '已退回',
};

const STATUS_BADGE = {
  pending: 'badge-gray',
  annotated: 'badge-info',
  submitted: 'badge-warning',
  reviewed: 'badge-success',
  rejected: 'badge-danger',
};

const REVIEW_LEVEL_LABELS = {
  first_review: '第一阶段（初审）',
  second_review: '第二阶段（复审）',
  final_review: '最终审核',
};

const REVIEW_MODE_LABELS = {
  single: '单级审核',
  multi: '多级审核',
};

const REVIEW_MODE_BADGE = {
  single: 'badge-info',
  multi: 'badge-warning',
};

const DATASET_STATUS_LABELS = {
  draft: '草稿',
  submitted: '已提交',
  reviewed: '已通过',
  rejected: '已退回',
  disputed: '争议中',
  pending_first_review: '待初审',
  pending_second_review: '待复审',
};

const DATASET_STATUS_BADGE = {
  draft: 'badge-gray',
  submitted: 'badge-warning',
  reviewed: 'badge-success',
  rejected: 'badge-danger',
  disputed: 'badge-danger',
  pending_first_review: 'badge-warning',
  pending_second_review: 'badge-warning',
};

async function checkAuth() {
  try {
    const user = await API.get('/api/auth/me');
    _authState.currentUser = user;
    _authState.isAuthenticated = true;
    _authState.initialized = true;
    updateHeaderWithUserInfo();
    return true;
  } catch (e) {
    _authState.currentUser = null;
    _authState.isAuthenticated = false;
    _authState.initialized = true;
    return false;
  }
}

function updateHeaderWithUserInfo() {
  const header = document.querySelector('.header');
  if (!header) return;
  
  const reviewNavLink = document.getElementById('review-nav-link');
  if (reviewNavLink) {
    if (_authState.isAuthenticated && (window.isReviewer() || window.isAdmin())) {
      reviewNavLink.style.display = 'inline-block';
    } else {
      reviewNavLink.style.display = 'none';
    }
  }
  
  const usersNavLink = document.getElementById('users-nav-link');
  if (usersNavLink) {
    if (_authState.isAuthenticated && window.isAdmin()) {
      usersNavLink.style.display = 'inline-block';
    } else {
      usersNavLink.style.display = 'none';
    }
  }
  
  const analyticsNavLink = document.getElementById('analytics-nav-link');
  if (analyticsNavLink) {
    if (_authState.isAuthenticated && window.isAdmin()) {
      analyticsNavLink.style.display = 'inline-block';
    } else {
      analyticsNavLink.style.display = 'none';
    }
  }
  
  let userInfoEl = document.getElementById('user-info');
  if (!userInfoEl) {
    userInfoEl = document.createElement('div');
    userInfoEl.id = 'user-info';
    userInfoEl.style.cssText = 'margin-left:auto;display:flex;align-items:center;gap:12px';
    header.appendChild(userInfoEl);
  }

  if (_authState.isAuthenticated) {
    const role = _authState.currentUser.role;
    const roleLabel = ROLE_LABELS[role] || role;
    userInfoEl.innerHTML = `
      <span class="badge ${ROLE_BADGE[role] || 'badge-gray'}" style="font-size:.75rem">${roleLabel}</span>
      <span style="font-size:.9rem;font-weight:500">${_authState.currentUser.username}</span>
      <button class="btn btn-sm btn-secondary" onclick="logout()">退出登录</button>
    `;
  } else {
    userInfoEl.innerHTML = `
      <span style="font-size:.8rem;color:var(--gray-400)">Dataset Annotation Platform v1.0</span>
    `;
  }
}

window.login = async function(username, password) {
  const formData = new FormData();
  formData.append('username', username);
  formData.append('password', password);
  
  try {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      body: formData
    });
    
    if (!response.ok) {
      const err = await response.json().catch(() => ({ detail: '登录失败' }));
      throw new Error(err.detail || 'Login failed');
    }
    
    const result = await response.json();
    _authState.currentUser = result.user;
    _authState.isAuthenticated = true;
    updateHeaderWithUserInfo();
    return result;
  } catch (e) {
    throw e;
  }
};

window.logout = async function() {
  try {
    await API.post('/api/auth/logout');
  } catch (e) {
    console.error('Logout error:', e);
  }
  
  _authState.currentUser = null;
  _authState.isAuthenticated = false;
  updateHeaderWithUserInfo();
  navigate('#/login');
};

/* ===== Toast ===== */
function toast(msg, type = 'info') {
  const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  const iconSpan = document.createElement('span');
  iconSpan.textContent = icons[type] || icons.info;
  const msgSpan = document.createElement('span');
  msgSpan.textContent = msg;
  el.appendChild(iconSpan);
  el.appendChild(msgSpan);
  document.getElementById('toast-container').appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

/* ===== Modal ===== */
function openModal(html) {
  let overlay = document.getElementById('modal-overlay');
  if (overlay) overlay.remove();
  
  overlay = document.createElement('div');
  overlay.id = 'modal-overlay';
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `<div class="modal-content">${html}</div>`;
  document.body.appendChild(overlay);
  
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeModal();
  });
  
  return overlay;
}

function closeModal() {
  const overlay = document.getElementById('modal-overlay');
  if (overlay) overlay.remove();
}

/* ===== Router ===== */
const routes = {};
const PUBLIC_ROUTES = ['#/login', '#/register', '#/'];

function register(hash, fn) { routes[hash] = fn; }
function navigate(hash) { window.location.hash = hash; }

window.addEventListener('hashchange', renderWithAuth);
window.addEventListener('load', async () => {
  await checkAuth();
  renderWithAuth();
});

async function renderWithAuth() {
  const hash = window.location.hash || '#/';
  const isPublic = PUBLIC_ROUTES.includes(hash);
  
  if (!_authState.isAuthenticated && !isPublic) {
    navigate('#/login');
    return;
  }
  
  if (_authState.isAuthenticated && (hash === '#/login' || hash === '#/')) {
    navigate('#/projects');
    return;
  }
  
  if (hash === '#/login') { renderLoginPage(); return; }
  if (hash === '#/register') { renderRegisterPage(); return; }
  
  if (!_authState.isAuthenticated) return;
  
  if (hash === '#/projects' || hash === '#/home') { renderProjectsPage(); return; }
  if (hash.startsWith('#/project/')) { renderProjectPage(hash); return; }
  if (hash.startsWith('#/dataset/')) { renderDatasetPage(hash); return; }
  if (hash.startsWith('#/annotate/')) { renderAnnotatePage(hash); return; }
  if (hash === '#/review' || hash === '#/review-center') { renderReviewCenterPage(); return; }
  if (hash.startsWith('#/review-dataset/')) { renderReviewDatasetPage(hash); return; }
  if (hash === '#/users') { renderUsersPage(); return; }
  if (hash === '#/analytics') { renderAnalyticsPage(); return; }
  if (hash === '#/help') { renderHelpPage(); return; }
  
  renderProjectsPage();
}

/* ===== Utility Functions ===== */
function escHtml(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function fmtDate(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  return d.toLocaleDateString('zh-CN');
}

function itemSummary(content) {
  if (!content) return '';
  if (typeof content === 'string') return content.length > 80 ? content.slice(0, 80) + '...' : content;
  const keys = ['text', 'question', 'instruction', 'source', 'context', 'prompt'];
  for (const k of keys) {
    if (content[k]) {
      const s = String(content[k]);
      return s.length > 80 ? s.slice(0, 80) + '...' : s;
    }
  }
  return JSON.stringify(content).slice(0, 80) + '...';
}

/* ===== Chips Input ===== */
function ChipsInput(containerId, initial = []) {
  const container = document.getElementById(containerId);
  if (!container) return null;

  let values = [...initial];

  function render() {
    container.innerHTML = `
      ${values.map((v, i) => `
        <span class="chip">
          ${escHtml(v)}
          <button type="button" class="chip-remove" data-index="${i}">&times;</button>
        </span>
      `).join('')}
      <input type="text" class="chip-input" placeholder="输入后按回车添加">
    `;

    container.querySelectorAll('.chip-remove').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.index);
        values.splice(idx, 1);
        render();
      });
    });

    const input = container.querySelector('.chip-input');
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const v = input.value.trim();
        if (v && !values.includes(v)) {
          values.push(v);
          input.value = '';
          render();
        }
      }
    });
    input.focus();
  }

  render();

  return {
    getValues: () => [...values],
    setValues: (arr) => { values = [...arr]; render(); }
  };
}
