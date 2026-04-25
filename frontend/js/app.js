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
  
  let userInfoEl = document.getElementById('user-info');
  if (!userInfoEl) {
    userInfoEl = document.createElement('div');
    userInfoEl.id = 'user-info';
    userInfoEl.style.cssText = 'margin-left:auto;display:flex;align-items:center;gap:12px';
    header.appendChild(userInfoEl);
  }

  if (_authState.isAuthenticated) {
    const roleLabels = {
      annotator: '标注员',
      reviewer: '审核员',
      admin: '管理员'
    };
    const roleBadgeColors = {
      annotator: 'badge-primary',
      reviewer: 'badge-warning',
      admin: 'badge-success'
    };
    const role = _authState.currentUser.role;
    userInfoEl.innerHTML = `
      <span class="badge ${roleBadgeColors[role]}" style="font-size:.75rem">${roleLabels[role]}</span>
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
  const icons = { success: '✅', error: '❌', info: 'ℹ️' };
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  const iconSpan = document.createElement('span');
  iconSpan.textContent = icons[type];
  const msgSpan = document.createElement('span');
  msgSpan.textContent = msg;
  el.appendChild(iconSpan);
  el.appendChild(msgSpan);
  document.getElementById('toast-container').appendChild(el);
  setTimeout(() => el.remove(), 3500);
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

function updateNavigationVisibility() {
  const isAnnotator = window.isAnnotator();
  const isReviewer = window.isReviewer();
  const isAdmin = window.isAdmin();
  
  const reviewNavLink = document.getElementById('review-nav-link');
  const analyticsNavLink = document.getElementById('analytics-nav-link');
  const projectsNavLink = document.querySelector('.header-nav a[href="#/projects"]');
  const usersNavLink = document.getElementById('users-nav-link');
  const helpNavLink = document.getElementById('help-nav-link');
  
  if (reviewNavLink) {
    if (isAnnotator) {
      reviewNavLink.style.display = 'none';
    } else {
      reviewNavLink.style.display = '';
    }
  }
  
  if (analyticsNavLink) {
    if (isAnnotator) {
      analyticsNavLink.style.display = 'none';
    } else {
      analyticsNavLink.style.display = '';
    }
  }
  
  if (projectsNavLink) {
    if (isReviewer && !isAdmin) {
      projectsNavLink.style.display = 'none';
    } else {
      projectsNavLink.style.display = '';
    }
  }
  
  if (usersNavLink) {
    if (isAdmin) {
      usersNavLink.style.display = '';
    } else {
      usersNavLink.style.display = 'none';
    }
  }
  
  if (helpNavLink) {
    helpNavLink.style.display = '';
  }
}

function getRoleBasedRedirect() {
  const isAnnotator = window.isAnnotator();
  const isReviewer = window.isReviewer();
  const isAdmin = window.isAdmin();
  
  if (isReviewer && !isAdmin) {
    return '#/review';
  }
  return '#/projects';
}

function isPageAccessible(hash) {
  const isAnnotator = window.isAnnotator();
  const isReviewer = window.isReviewer();
  const isAdmin = window.isAdmin();
  
  const annotatorPages = ['#/', '#/projects', '#/project', '#/dataset', '#/annotate', '#/help'];
  const reviewerPages = ['#/', '#/review', '#/review-dataset', '#/analytics', '#/analytics-dataset', '#/help'];
  const adminPages = ['#/', '#/projects', '#/project', '#/dataset', '#/annotate', '#/review', '#/review-dataset', '#/analytics', '#/analytics-dataset', '#/users', '#/help'];
  
  if (isAdmin) {
    return true;
  }
  
  if (isReviewer) {
    return reviewerPages.some(p => hash === p || hash.startsWith(p + '/'));
  }
  
  if (isAnnotator) {
    return annotatorPages.some(p => hash === p || hash.startsWith(p + '/'));
  }
  
  return false;
}

async function renderWithAuth() {
  const hash = window.location.hash || '#/';
  const main = document.getElementById('main-content');

  document.querySelectorAll('.header-nav a').forEach(a => {
    a.classList.toggle('active', hash.startsWith(a.getAttribute('href')));
  });

  if (hash === '#/login') {
    if (_authState.isAuthenticated) {
      navigate(getRoleBasedRedirect());
      return;
    }
    renderLoginPage(main);
    return;
  }

  if (hash === '#/register') {
    if (_authState.isAuthenticated) {
      navigate(getRoleBasedRedirect());
      return;
    }
    renderRegisterPage(main);
    return;
  }

  if (!_authState.isAuthenticated) {
    navigate('#/login');
    return;
  }

  updateNavigationVisibility();

  if (!isPageAccessible(hash)) {
    navigate(getRoleBasedRedirect());
    return;
  }

  if (hash === '#' || hash === '#/') {
    navigate(getRoleBasedRedirect());
    return;
  }

  const matched = Object.keys(routes).find(r => hash === r || hash.startsWith(r + '/'));
  if (matched) {
    routes[matched](hash);
  } else {
    main.innerHTML = '<div class="empty-state"><p>页面未找到</p></div>';
  }
}

function renderRegisterPage(main) {
  main.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:center;min-height:60vh">
      <div class="card" style="width:450px;max-width:90vw;padding:24px">
        <div style="text-align:center;margin-bottom:24px">
          <div style="font-size:1.5rem;font-weight:700;margin-bottom:8px">📝 用户注册</div>
          <div style="font-size:.9rem;color:var(--gray-500)">创建新账号以使用系统</div>
        </div>
        <form id="register-form">
          <div class="form-group">
            <label>用户名 *</label>
            <input type="text" id="reg-username" placeholder="请输入用户名（至少3个字符）" class="form-input" autofocus>
          </div>
          <div class="form-group">
            <label>密码 *</label>
            <input type="password" id="reg-password" placeholder="请输入密码（至少4个字符）" class="form-input">
          </div>
          <div class="form-group">
            <label>确认密码 *</label>
            <input type="password" id="reg-confirm" placeholder="请再次输入密码" class="form-input">
          </div>
          <div class="form-group">
            <label>角色 *</label>
            <select id="reg-role" class="form-input">
              <option value="annotator">标注员</option>
              <option value="first_reviewer">初审员</option>
              <option value="second_reviewer">复审员</option>
              <option value="reviewer">通用审核员（需管理员分配任务）</option>
              <option value="admin">管理员</option>
            </select>
            <div style="font-size:.8rem;color:var(--gray-500);margin-top:4px">
              <strong>标注员:</strong> 进行数据标注和提交审核<br>
              <strong>初审员:</strong> 仅能进行第一阶段审核（初审）<br>
              <strong>复审员:</strong> 仅能进行第二阶段审核（复审）<br>
              <strong>通用审核员:</strong> 需管理员分配审核任务后方可进行审核<br>
              <strong>管理员:</strong> 全部权限（包括用户管理、审核任务分配、争议处理）
            </div>
          </div>
          <button type="submit" class="btn btn-primary" style="width:100%;margin-top:8px">注 册</button>
        </form>
        <div style="margin-top:16px;text-align:center">
          <span style="color:var(--gray-500)">已有账号？</span>
          <a href="#/login" style="color:var(--primary);text-decoration:none;font-weight:600">立即登录</a>
        </div>
      </div>
    </div>
  `;

  const form = document.getElementById('register-form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('reg-username').value.trim();
    const password = document.getElementById('reg-password').value;
    const confirm = document.getElementById('reg-confirm').value;
    const role = document.getElementById('reg-role').value;
    
    if (!username || !password || !confirm) {
      toast('请填写所有必填项', 'warning');
      return;
    }
    
    if (username.length < 3) {
      toast('用户名至少需要3个字符', 'warning');
      return;
    }
    
    if (password.length < 4) {
      toast('密码至少需要4个字符', 'warning');
      return;
    }
    
    if (password !== confirm) {
      toast('两次密码输入不一致', 'warning');
      return;
    }

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          password,
          confirmPassword: confirm,
          role
        })
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.detail || '注册失败');
      }
      
      toast(data.message || '注册成功！请登录', 'success');
      navigate('#/login');
    } catch (e) {
      toast(e.message || '注册失败', 'error');
    }
  });
}

function renderLoginPage(main) {
  main.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:center;min-height:60vh">
      <div class="card" style="width:400px;max-width:90vw;padding:24px">
        <div style="text-align:center;margin-bottom:24px">
          <div style="font-size:1.5rem;font-weight:700;margin-bottom:8px">🔐 登录系统</div>
          <div style="font-size:.9rem;color:var(--gray-500)">数据集生成与标注系统</div>
        </div>
        <form id="login-form">
          <div class="form-group">
            <label>用户名</label>
            <input type="text" id="login-username" placeholder="请输入用户名" class="form-input" autofocus>
          </div>
          <div class="form-group">
            <label>密码</label>
            <input type="password" id="login-password" placeholder="请输入密码" class="form-input">
          </div>
          <button type="submit" class="btn btn-primary" style="width:100%;margin-top:8px">登 录</button>
        </form>
        <div style="margin-top:16px;text-align:center">
          <span style="color:var(--gray-500)">没有账号？</span>
          <a href="#/register" style="color:var(--primary);text-decoration:none;font-weight:600">立即注册</a>
        </div>
        <div style="margin-top:16px;padding:12px;background:var(--gray-50);border-radius:6px">
          <div style="font-size:.85rem;font-weight:600;margin-bottom:8px">测试账号:</div>
          <div style="font-size:.8rem;color:var(--gray-600);line-height:1.6">
            <div><strong>管理员:</strong> admin / admin123</div>
            <div><strong>标注员:</strong> annotator / annotator123</div>
            <div><strong>审核员(通用):</strong> reviewer / reviewer123</div>
            <div style="margin-top:8px;padding-top:8px;border-top:1px solid var(--gray-200)">
              <div style="font-weight:600;margin-bottom:4px">多级审核专用:</div>
              <div><strong>初审员:</strong> first_reviewer / first123</div>
              <div><strong>复审员:</strong> second_reviewer / second123</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  const form = document.getElementById('login-form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value;
    
    if (!username || !password) {
      toast('请输入用户名和密码', 'warning');
      return;
    }

    try {
      await window.login(username, password);
      toast('登录成功', 'success');
      navigate('#/projects');
    } catch (e) {
      toast(e.message || '登录失败', 'error');
    }
  });
}

/* ===== Chips Input Component ===== */
function ChipsInput(containerId, initial = []) {
  const wrap = document.getElementById(containerId);
  let chips = [...initial];

  function removeChip(idx) { chips.splice(idx, 1); render(); }

  function render() {
    wrap.innerHTML = '';
    chips.forEach((c, i) => {
      const chip = document.createElement('span');
      chip.className = 'chip';
      const label = document.createTextNode(c);
      const btn = document.createElement('button');
      btn.textContent = '×';
      btn.setAttribute('type', 'button');
      btn.addEventListener('click', () => removeChip(i));
      chip.appendChild(label);
      chip.appendChild(btn);
      wrap.appendChild(chip);
    });
    const inp = document.createElement('input');
    inp.placeholder = '输入后按回车添加';
    inp.addEventListener('keydown', e => {
      if (e.key === 'Enter' && inp.value.trim()) {
        e.preventDefault();
        chips.push(inp.value.trim());
        render();
      } else if (e.key === 'Backspace' && !inp.value && chips.length) {
        chips.pop();
        render();
      }
    });
    wrap.appendChild(inp);
  }

  render();
  return { getValues: () => chips };
}

/* ===== Modal Helpers ===== */
function openModal(html) {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `<div class="modal">${html}</div>`;
  overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });
  document.body.appendChild(overlay);
  return overlay;
}

function closeModal() {
  document.querySelector('.modal-overlay')?.remove();
}

/* ===== Task type labels ===== */
const TASK_LABELS = {
  text_classification: '文本分类',
  ner: '命名实体识别',
  text_generation: '文本生成',
  qa: '问答',
  instruction_tuning: '指令微调',
  event_annotation: '事件属性标注',
};

const TASK_COLORS = {
  text_classification: 'badge-primary',
  ner: 'badge-warning',
  text_generation: 'badge-success',
  qa: 'badge-danger',
  instruction_tuning: 'badge-gray',
  event_annotation: 'badge-info',
};

const STATUS_LABELS = {
  pending: '待标注',
  annotated: '已标注',
  submitted: '已提交审核',
  reviewed: '已审核',
  rejected: '已拒绝',
};

const STATUS_BADGE = {
  pending: 'badge-gray',
  annotated: 'badge-primary',
  submitted: 'badge-warning',
  reviewed: 'badge-success',
  rejected: 'badge-danger',
};

const DATASET_STATUS_LABELS = {
  draft: '草稿',
  submitted: '已提交审核',
  reviewed: '已审核通过',
  rejected: '已退回',
};

const DATASET_STATUS_BADGE = {
  draft: 'badge-info',
  submitted: 'badge-warning',
  reviewed: 'badge-success',
  rejected: 'badge-danger',
};

/* =====================================================================
   PAGE: User Management (#/users)
   ===================================================================== */
register('#/users', renderUsersPage);

let _usersPageTab = 'users';

async function renderUsersPage() {
  const main = document.getElementById('main-content');
  main.innerHTML = `<div class="spinner" style="margin:60px auto;display:block"></div>`;

  const tab = _usersPageTab || 'users';
  
  let content = '';
  
  if (tab === 'users') {
    const users = await API.get('/api/auth/users').catch(() => []);
    content = renderUsersTab(users);
  } else if (tab === 'review-assignment') {
    content = await renderReviewAssignmentTab();
  } else if (tab === 'disputes') {
    content = await renderDisputesTab();
  }

  main.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:24px">
      <div>
        <h1 style="font-size:1.5rem;font-weight:700">管理中心</h1>
        <p style="color:var(--gray-500);font-size:.9rem;margin-top:4px">用户管理、审核任务分配、争议处理</p>
      </div>
      ${tab === 'users' ? `
        <button class="btn btn-primary" onclick="showCreateUserModal()">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          新建用户
        </button>
      ` : ''}
    </div>

    <div class="tabs" style="margin-bottom:24px">
      <button class="tab-btn ${tab === 'users' ? 'active' : ''}" onclick="switchUsersTab('users')">
        👥 用户管理
      </button>
      <button class="tab-btn ${tab === 'review-assignment' ? 'active' : ''}" onclick="switchUsersTab('review-assignment')">
        📋 审核任务管理
      </button>
      <button class="tab-btn ${tab === 'disputes' ? 'active' : ''}" onclick="switchUsersTab('disputes')">
        ⚠️ 争议处理
      </button>
    </div>

    ${content}
  `;
}

function renderUsersTab(users) {
  if (users.length === 0) {
    return `
      <div class="empty-state">
        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="7" r="4"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/></svg>
        <p>还没有用户</p>
      </div>
    `;
  }
  
  return `
    <div class="card">
      <div class="card-header">
        <span class="card-title">用户列表 (${users.length})</span>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>用户名</th>
              <th>角色</th>
              <th>状态</th>
              <th>创建时间</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            ${users.map(u => `
              <tr>
                <td>${u.id}</td>
                <td style="font-weight:500">${escHtml(u.username)}</td>
                <td><span class="badge ${ROLE_BADGE[u.role]}">${ROLE_LABELS[u.role]}</span></td>
                <td><span class="badge ${u.is_active ? 'badge-success' : 'badge-danger'}">${u.is_active ? '正常' : '禁用'}</span></td>
                <td style="color:var(--gray-500)">${fmtDate(u.created_at)}</td>
                <td>
                  <button class="btn btn-sm btn-secondary" onclick="showEditUserModal(${u.id}, '${escHtml(u.username)}', '${u.role}')">编辑</button>
                  <button class="btn btn-sm btn-danger-outline" onclick="deleteUser(${u.id}, '${escHtml(u.username)}')" ${u.username === 'admin' ? 'disabled' : ''}>删除</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

async function renderReviewAssignmentTab() {
  try {
    const allDatasets = await API.get('/api/datasets/all').catch(() => []);
    const submittedDatasets = allDatasets.filter(ds => ds.status === 'submitted');
    
    if (submittedDatasets.length === 0) {
      return `
        <div class="empty-state">
          <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
            <line x1="9" y1="9" x2="15" y2="9"/>
            <line x1="9" y1="15" x2="15" y2="15"/>
          </svg>
          <p>当前没有待审核的数据集</p>
        </div>
      `;
    }
    
    return `
      <div class="card" style="margin-bottom:24px">
        <div class="card-header">
          <span class="card-title">待审核数据集 (${submittedDatasets.length})</span>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>数据集</th>
                <th>当前审核阶段</th>
                <th>审核模式</th>
                <th>分配状态</th>
                <th>进度</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              ${submittedDatasets.map(ds => `
                <tr>
                  <td>
                    <div style="font-weight:500">${escHtml(ds.name)}</div>
                    <div style="font-size:.8rem;color:var(--gray-500)">${ds.item_count || 0} 条数据</div>
                  </td>
                  <td>
                    <span class="badge badge-info">${getReviewLevelLabel(ds.current_review_level)}</span>
                  </td>
                  <td>
                    <span class="badge ${ds.review_assignment_mode === 'auto' ? 'badge-success' : 'badge-secondary'}">
                      ${ds.review_assignment_mode === 'auto' ? '自动分配' : '手动分配'}
                    </span>
                  </td>
                  <td>
                    ${renderAssignmentStatus(ds)}
                  </td>
                  <td>
                    <div style="font-size:.85rem">
                      已审核: ${ds.reviewed_count || 0}/${ds.item_count || 0}<br>
                      通过: ${ds.approved_count || 0}, 拒绝: ${ds.rejected_count || 0}
                    </div>
                  </td>
                  <td>
                    <button class="btn btn-sm btn-primary" onclick="showAssignmentModal(${ds.id}, '${escHtml(ds.name)}', '${ds.current_review_level}')">
                      分配审核员
                    </button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <span class="card-title">说明</span>
        </div>
        <div class="card-body" style="font-size:.9rem;color:var(--gray-600)">
          <div style="margin-bottom:12px"><strong>审核阶段说明：</strong></div>
          <ul style="margin:0 0 0 20px;padding:0">
            <li style="margin-bottom:6px"><strong>初审 (first_review)：</strong>由初审员对已标注数据进行首次审核</li>
            <li style="margin-bottom:6px"><strong>复审 (second_review)：</strong>由复审员对初审通过的数据进行二次审核</li>
            <li style="margin-bottom:6px"><strong>终审 (final_review)：</strong>由管理员对复审通过的数据进行最终审核</li>
          </ul>
          <div style="margin-top:16px;margin-bottom:12px"><strong>分配模式说明：</strong></div>
          <ul style="margin:0 0 0 20px;padding:0">
            <li style="margin-bottom:6px"><strong>手动分配：</strong>管理员手动选择审核员分配任务</li>
            <li style="margin-bottom:6px"><strong>自动分配：</strong>系统自动将任务分配给可用的对应角色审核员</li>
          </ul>
        </div>
      </div>
    `;
  } catch (e) {
    return `
      <div class="empty-state">
        <p style="color:var(--danger)">加载失败：${e.message || '未知错误'}</p>
      </div>
    `;
  }
}

function getReviewLevelLabel(level) {
  const labels = {
    first_review: '初审',
    second_review: '复审',
    final_review: '终审'
  };
  return labels[level] || level || '初审';
}

function renderAssignmentStatus(ds) {
  const currentLevel = ds.current_review_level || 'first_review';
  let assigned = null;
  
  if (currentLevel === 'first_review') {
    assigned = ds.assigned_first_reviewer;
  } else if (currentLevel === 'second_review') {
    assigned = ds.assigned_second_reviewer;
  } else if (currentLevel === 'final_review') {
    assigned = ds.assigned_final_reviewer;
  }
  
  if (assigned) {
    return `<span class="badge badge-success">已分配: ${escHtml(assigned)}</span>`;
  }
  return `<span class="badge badge-warning">未分配</span>`;
}

async function renderDisputesTab() {
  try {
    const allDatasets = await API.get('/api/datasets/all').catch(() => []);
    const datasetsWithDisputes = allDatasets.filter(ds => ds.has_disputes || (ds.dispute_count && ds.dispute_count > 0));
    
    let allDisputes = [];
    
    for (const ds of datasetsWithDisputes) {
      try {
        const disputes = await API.get(`/api/datasets/${ds.id}/disputes`).catch(() => ({ disputes: [] }));
        if (disputes.disputes && disputes.disputes.length > 0) {
          allDisputes = allDisputes.concat(
            disputes.disputes.map(d => ({ ...d, dataset_name: ds.name, dataset_id: ds.id }))
          );
        }
      } catch (e) {
        // 忽略错误
      }
    }
    
    if (allDisputes.length === 0) {
      return `
        <div class="empty-state">
          <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
          </svg>
          <p>当前没有争议数据</p>
        </div>
      `;
    }
    
    const disputeStatusLabels = {
      none: '无争议',
      pending: '待处理',
      escalated: '已升级',
      resolved: '已解决'
    };
    
    const disputeStatusBadge = {
      none: 'badge-secondary',
      pending: 'badge-warning',
      escalated: 'badge-danger',
      resolved: 'badge-success'
    };
    
    return `
      <div class="card">
        <div class="card-header">
          <span class="card-title">争议数据列表 (${allDisputes.length})</span>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>数据集</th>
                <th>数据项ID</th>
                <th>争议状态</th>
                <th>争议原因</th>
                <th>审核状态</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              ${allDisputes.map(d => `
                <tr>
                  <td>
                    <div style="font-weight:500">${escHtml(d.dataset_name)}</div>
                  </td>
                  <td>${d.item_id}</td>
                  <td>
                    <span class="badge ${disputeStatusBadge[d.dispute_status] || 'badge-secondary'}">
                      ${disputeStatusLabels[d.dispute_status] || d.dispute_status}
                    </span>
                  </td>
                  <td style="max-width:300px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${escHtml(d.dispute_reason || '')}">
                    ${escHtml(d.dispute_reason || '-')}
                  </td>
                  <td>
                    <div style="font-size:.85rem">
                      初审: <span class="badge ${d.first_review_status === 'reviewed' ? 'badge-success' : d.first_review_status === 'rejected' ? 'badge-danger' : 'badge-secondary'}">
                        ${d.first_review_status || '-'}
                      </span><br>
                      复审: <span class="badge ${d.second_review_status === 'reviewed' ? 'badge-success' : d.second_review_status === 'rejected' ? 'badge-danger' : 'badge-secondary'}">
                        ${d.second_review_status || '-'}
                      </span>
                    </div>
                  </td>
                  <td>
                    ${d.dispute_status === 'pending' ? `
                      <button class="btn btn-sm btn-info" onclick="showEscalateDisputeModal(${d.dataset_id}, ${d.item_id})">升级争议</button>
                      <button class="btn btn-sm btn-primary" onclick="showResolveDisputeModal(${d.dataset_id}, ${d.item_id})">解决争议</button>
                    ` : d.dispute_status === 'escalated' ? `
                      <button class="btn btn-sm btn-primary" onclick="showResolveDisputeModal(${d.dataset_id}, ${d.item_id})">解决争议</button>
                    ` : `
                      <span class="badge badge-success">已解决</span>
                    `}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  } catch (e) {
    return `
      <div class="empty-state">
        <p style="color:var(--danger)">加载失败：${e.message || '未知错误'}</p>
      </div>
    `;
  }
}

window.switchUsersTab = function (tab) {
  _usersPageTab = tab;
  renderUsersPage();
};

window.showAssignmentModal = async function (datasetId, datasetName, currentLevel) {
  const levelLabel = getReviewLevelLabel(currentLevel);
  
  try {
    const reviewers = await API.get(`/api/datasets/reviewers/available?review_level=${currentLevel}`).catch(() => ({ reviewers: [] }));
    
    openModal(`
      <div class="modal-title">分配审核员 - ${escHtml(datasetName)}</div>
      <div style="margin-bottom:16px">
        <strong>当前审核阶段：</strong><span class="badge badge-info">${levelLabel}</span>
      </div>
      
      <div class="form-group">
        <label>选择审核员</label>
        <select id="assign-reviewer-select" class="form-input">
          <option value="">-- 请选择审核员 --</option>
          ${(reviewers.reviewers || []).map(r => `
            <option value="${r.username}">${r.username} (${ROLE_LABELS[r.role] || r.role})</option>
          `).join('')}
        </select>
        ${(reviewers.reviewers || []).length === 0 ? `
          <div style="font-size:.85rem;color:var(--warning);margin-top:8px">
            ⚠️ 没有可用的${levelLabel}员，请先创建对应角色的用户
          </div>
        ` : ''}
      </div>
      
      <div class="form-group">
        <label>或使用自动分配</label>
        <button class="btn btn-secondary" onclick="doAutoAssignReviewers(${datasetId}, '${datasetName}')" style="width:100%">
          🤖 自动分配审核员
        </button>
        <div style="font-size:.8rem;color:var(--gray-500);margin-top:8px">
          系统会自动将任务分配给可用的对应角色审核员
        </div>
      </div>
      
      <div class="modal-footer">
        <button class="btn btn-secondary" onclick="closeModal()">取消</button>
        <button class="btn btn-primary" onclick="doAssignReviewer(${datasetId}, '${currentLevel}')">确认分配</button>
      </div>
    `);
  } catch (e) {
    toast('加载审核员列表失败', 'error');
  }
};

window.doAssignReviewer = async function (datasetId, reviewLevel) {
  const reviewerUsername = document.getElementById('assign-reviewer-select').value;
  
  if (!reviewerUsername) {
    toast('请选择审核员', 'warning');
    return;
  }
  
  try {
    await API.post(`/api/datasets/${datasetId}/assign-reviewer`, {
      review_level: reviewLevel,
      reviewer_username: reviewerUsername
    });
    
    closeModal();
    toast('审核员分配成功', 'success');
    renderUsersPage();
  } catch (e) {
    toast(e.message || '分配失败', 'error');
  }
};

window.doAutoAssignReviewers = async function (datasetId, datasetName) {
  try {
    const result = await API.post(`/api/datasets/${datasetId}/auto-assign-reviewers`, {});
    
    closeModal();
    toast('自动分配成功', 'success');
    renderUsersPage();
  } catch (e) {
    toast(e.message || '自动分配失败', 'error');
  }
};

window.showEscalateDisputeModal = function (datasetId, itemId) {
  openModal(`
    <div class="modal-title">升级争议</div>
    <div style="margin-bottom:16px;color:var(--gray-600)">
      确定要将此争议升级到更高审核级别吗？<br>
      升级后，争议将由更高层级的审核员处理。
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" onclick="closeModal()">取消</button>
      <button class="btn btn-danger" onclick="doEscalateDispute(${datasetId}, ${itemId})">确认升级</button>
    </div>
  `);
};

window.doEscalateDispute = async function (datasetId, itemId) {
  try {
    await API.post(`/api/datasets/${datasetId}/items/${itemId}/escalate-dispute`, {});
    
    closeModal();
    toast('争议已升级', 'success');
    renderUsersPage();
  } catch (e) {
    toast(e.message || '升级失败', 'error');
  }
};

window.showResolveDisputeModal = function (datasetId, itemId) {
  openModal(`
    <div class="modal-title">解决争议</div>
    <div class="form-group">
      <label>解决方案 *</label>
      <textarea id="resolve-resolution" class="form-input" rows="4" placeholder="请输入解决方案说明"></textarea>
    </div>
    <div class="form-group">
      <label>审核结果</label>
      <select id="resolve-approved" class="form-input">
        <option value="true">✅ 通过（审核通过）</option>
        <option value="false">❌ 拒绝（审核拒绝）</option>
      </select>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" onclick="closeModal()">取消</button>
      <button class="btn btn-primary" onclick="doResolveDispute(${datasetId}, ${itemId})">确认解决</button>
    </div>
  `);
};

window.doResolveDispute = async function (datasetId, itemId) {
  const resolution = document.getElementById('resolve-resolution').value.trim();
  const approved = document.getElementById('resolve-approved').value === 'true';
  
  if (!resolution) {
    toast('请输入解决方案说明', 'warning');
    return;
  }
  
  try {
    await API.post(`/api/datasets/${datasetId}/items/${itemId}/resolve-dispute`, {
      resolution,
      approved
    });
    
    closeModal();
    toast('争议已解决', 'success');
    renderUsersPage();
  } catch (e) {
    toast(e.message || '解决失败', 'error');
  }
};

window.showCreateUserModal = function () {
  openModal(`
    <div class="modal-title">新建用户</div>
    <div class="form-group">
      <label>用户名 *</label>
      <input type="text" id="cu-username" placeholder="请输入用户名（至少3个字符）">
    </div>
    <div class="form-group">
      <label>密码 *</label>
      <input type="password" id="cu-password" placeholder="请输入密码（至少4个字符）">
    </div>
    <div class="form-group">
      <label>确认密码 *</label>
      <input type="password" id="cu-confirm" placeholder="请再次输入密码">
    </div>
    <div class="form-group">
      <label>角色 *</label>
      <select id="cu-role">
        <option value="annotator">标注员</option>
        <option value="first_reviewer">初审员</option>
        <option value="second_reviewer">复审员</option>
        <option value="reviewer">通用审核员（需管理员分配任务）</option>
        <option value="admin">管理员</option>
      </select>
      <div style="font-size:.8rem;color:var(--gray-500);margin-top:8px">
        <strong>标注员:</strong> 进行数据标注和提交审核<br>
        <strong>初审员:</strong> 仅能进行第一阶段审核（初审）<br>
        <strong>复审员:</strong> 仅能进行第二阶段审核（复审）<br>
        <strong>通用审核员:</strong> 需管理员分配审核任务后方可进行审核<br>
        <strong>管理员:</strong> 全部权限（包括用户管理、审核任务分配、争议处理）
      </div>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" onclick="closeModal()">取消</button>
      <button class="btn btn-primary" onclick="doCreateUser()">创建</button>
    </div>
  `);
};

window.doCreateUser = async function () {
  const username = document.getElementById('cu-username').value.trim();
  const password = document.getElementById('cu-password').value;
  const confirm = document.getElementById('cu-confirm').value;
  const role = document.getElementById('cu-role').value;

  if (!username || !password || !confirm) {
    toast('请填写所有必填项', 'warning');
    return;
  }

  if (username.length < 3) {
    toast('用户名至少需要3个字符', 'warning');
    return;
  }

  if (password.length < 4) {
    toast('密码至少需要4个字符', 'warning');
    return;
  }

  if (password !== confirm) {
    toast('两次密码输入不一致', 'warning');
    return;
  }

  try {
    await API.post('/api/auth/users', {
      username,
      password,
      confirmPassword: confirm,
      role
    });
    closeModal();
    toast('用户创建成功', 'success');
    renderUsersPage();
  } catch (e) {
    toast(e.message || '创建失败', 'error');
  }
};

window.showEditUserModal = function (id, username, role) {
  openModal(`
    <div class="modal-title">编辑用户 - ${escHtml(username)}</div>
    <div class="form-group">
      <label>新密码（留空则不修改）</label>
      <input type="password" id="eu-password" placeholder="请输入新密码">
    </div>
    <div class="form-group">
      <label>确认新密码</label>
      <input type="password" id="eu-confirm" placeholder="请再次输入新密码">
    </div>
    <div class="form-group">
      <label>角色</label>
      <select id="eu-role">
        <option value="annotator" ${role === 'annotator' ? 'selected' : ''}>标注员</option>
        <option value="first_reviewer" ${role === 'first_reviewer' ? 'selected' : ''}>初审员</option>
        <option value="second_reviewer" ${role === 'second_reviewer' ? 'selected' : ''}>复审员</option>
        <option value="reviewer" ${role === 'reviewer' ? 'selected' : ''}>通用审核员（需管理员分配任务）</option>
        <option value="admin" ${role === 'admin' ? 'selected' : ''}>管理员</option>
      </select>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" onclick="closeModal()">取消</button>
      <button class="btn btn-primary" onclick="doEditUser(${id})">保存</button>
    </div>
  `);
};

window.doEditUser = async function (id) {
  const password = document.getElementById('eu-password').value;
  const confirm = document.getElementById('eu-confirm').value;
  const role = document.getElementById('eu-role').value;

  if (password && password.length < 4) {
    toast('密码至少需要4个字符', 'warning');
    return;
  }

  if (password && password !== confirm) {
    toast('两次密码输入不一致', 'warning');
    return;
  }

  try {
    const updateData = { role };
    if (password) {
      updateData.password = password;
      updateData.confirmPassword = confirm;
    }
    await API.put(`/api/auth/users/${id}`, updateData);
    closeModal();
    toast('用户更新成功', 'success');
    renderUsersPage();
  } catch (e) {
    toast(e.message || '更新失败', 'error');
  }
};

window.deleteUser = async function (id, username) {
  if (!confirm(`确定要删除用户 "${username}" 吗？此操作不可撤销。`)) {
    return;
  }

  try {
    await API.delete(`/api/auth/users/${id}`);
    toast('用户删除成功', 'success');
    renderUsersPage();
  } catch (e) {
    toast(e.message || '删除失败', 'error');
  }
};

/* =====================================================================
   PAGE: Help (#/help)
   ===================================================================== */
register('#/help', renderHelpPage);

const TASK_GUIDES = {
  text_classification: {
    name: '文本分类标注',
    description: '将文本按照预设的标签进行分类',
    steps: [
      { title: '阅读文本', content: '仔细阅读需要分类的文本内容，理解文本的含义。' },
      { title: '选择标签', content: '根据文本内容，从预定义的标签列表中选择最合适的分类标签。点击标签按钮即可选择。' },
      { title: '保存标注', content: '确认标签选择正确后，点击"保存标注"按钮保存标注结果。' },
      { title: '提交审核', content: '所有数据标注完成后，可以点击"提交审核"按钮将整个数据集提交给审核员审核。' }
    ],
    tips: [
      '如果文本内容不明确，可以与项目负责人沟通确认。',
      '同一类型的文本应该保持一致的分类标准。',
      '如果没有合适的标签，请及时联系管理员添加新标签。'
    ]
  },
  ner: {
    name: '命名实体识别标注',
    description: '标注文本中的实体及其类型',
    steps: [
      { title: '阅读文本', content: '仔细阅读文本内容，识别其中的实体。' },
      { title: '选中文本', content: '用鼠标选中文本中需要标注的实体部分。' },
      { title: '选择实体类型', content: '从弹出的标签列表中选择对应的实体类型。' },
      { title: '保存标注', content: '所有实体标注完成后，点击"保存标注"按钮保存结果。' }
    ],
    tips: [
      '实体应该是连续的文本片段。',
      '同一实体在不同上下文中可能属于不同类型，需要根据具体语境判断。',
      '注意标注实体的边界，不要包含多余的空格或标点符号。'
    ]
  },
  qa: {
    name: '问答标注',
    description: '根据上下文回答问题',
    steps: [
      { title: '阅读上下文', content: '仔细阅读提供的上下文信息，理解背景知识。' },
      { title: '理解问题', content: '明确需要回答的问题，确定问题的核心。' },
      { title: '填写答案', content: '根据上下文内容，在答案框中填写准确的答案。' },
      { title: '保存标注', content: '确认答案正确后，点击"保存标注"按钮。' }
    ],
    tips: [
      '答案应该直接来自于上下文内容。',
      '答案要简洁准确，不要添加额外信息。',
      '如果上下文没有明确答案，请联系项目负责人。'
    ]
  },
  instruction_tuning: {
    name: '指令微调标注',
    description: '根据指令生成期望的模型输出',
    steps: [
      { title: '理解指令', content: '仔细阅读需要执行的指令，明确任务要求。' },
      { title: '查看输入', content: '查看提供的输入内容（如果有）。' },
      { title: '填写输出', content: '根据指令要求，填写期望的模型输出。' },
      { title: '保存标注', content: '检查输出符合指令要求后，点击"保存标注"按钮。' }
    ],
    tips: [
      '输出应该严格遵循指令的格式和内容要求。',
      '确保输出的语言风格和质量符合预期。',
      '对于生成类任务，输出应该自然流畅。'
    ]
  },
  text_generation: {
    name: '文本生成标注',
    description: '根据提示词生成期望的文本',
    steps: [
      { title: '理解提示词', content: '仔细阅读生成提示词，理解生成要求。' },
      { title: '填写生成内容', content: '根据提示词要求，填写期望的生成文本。' },
      { title: '检查质量', content: '检查生成内容的质量，确保符合要求。' },
      { title: '保存标注', content: '确认无误后，点击"保存标注"按钮。' }
    ],
    tips: [
      '生成内容应该符合提示词的主题和风格要求。',
      '注意文本的连贯性和逻辑性。',
      '根据任务类型调整文本长度。'
    ]
  },
  event_annotation: {
    name: '事件属性标注',
    description: '标注事件的各种属性信息',
    steps: [
      { title: '填写基本信息', content: '填写事件的标题、摘要等基本信息。' },
      { title: '填写时间属性', content: '填写事件发生的时间信息（日期、时间、精度）。' },
      { title: '填写地点属性', content: '填写事件发生的地点信息。' },
      { title: '填写参与者', content: '填写事件的参与者信息。' },
      { title: '选择事件类型', content: '选择事件的类型和严重程度。' },
      { title: '填写其他属性', content: '填写因果关系、情感倾向等其他属性。' },
      { title: '保存标注', content: '检查所有属性后，点击"保存标注"按钮。' }
    ],
    tips: [
      '根据文本中的实际信息填写，不要猜测。',
      '不确定的信息可以留空。',
      '事件类型选择要符合项目定义的分类标准。'
    ]
  }
};

const GENERAL_HELP = {
  user_roles: {
    title: '用户角色说明',
    content: `
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:16px">
        <div class="card" style="margin:0">
          <div style="font-weight:600;color:var(--primary);margin-bottom:8px">📝 标注员</div>
          <div style="font-size:.85rem;color:var(--gray-600);line-height:1.6">
            <strong>职责：</strong>进行数据标注和提交审核<br>
            <strong>权限：</strong><br>
            • 查看和管理自己的项目<br>
            • 进行数据标注<br>
            • 提交数据集审核<br>
            • 查看标注历史
          </div>
        </div>
        <div class="card" style="margin:0">
          <div style="font-weight:600;color:var(--warning);margin-bottom:8px">🔍 审核员</div>
          <div style="font-size:.85rem;color:var(--gray-600);line-height:1.6">
            <strong>职责：</strong>审核已提交的数据<br>
            <strong>权限：</strong><br>
            • 查看待审核的数据集<br>
            • 快速审核（整批通过/退回）<br>
            • 逐条审核（逐条通过/拒绝）<br>
            • 填写审核意见
          </div>
        </div>
        <div class="card" style="margin:0">
          <div style="font-weight:600;color:var(--danger);margin-bottom:8px">👑 管理员</div>
          <div style="font-size:.85rem;color:var(--gray-600);line-height:1.6">
            <strong>职责：</strong>管理系统和用户<br>
            <strong>权限：</strong><br>
            • 创建和管理项目<br>
            • 创建和管理用户<br>
            • 配置系统参数<br>
            • 查看所有统计信息
          </div>
        </div>
      </div>
    `
  },
  workflow: {
    title: '工作流程说明',
    content: `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:16px">
        <div style="flex:1;text-align:center;padding:16px;background:var(--primary-light);border-radius:8px">
          <div style="font-size:2rem;margin-bottom:8px">📝</div>
          <div style="font-weight:600;margin-bottom:4px">1. 标注员标注</div>
          <div style="font-size:.85rem;color:var(--gray-600)">标注员完成数据标注</div>
        </div>
        <div style="font-size:1.5rem;color:var(--gray-400)">→</div>
        <div style="flex:1;text-align:center;padding:16px;background:var(--warning-light);border-radius:8px">
          <div style="font-size:2rem;margin-bottom:8px">📤</div>
          <div style="font-weight:600;margin-bottom:4px">2. 提交审核</div>
          <div style="font-size:.85rem;color:var(--gray-600)">标注完成后提交审核</div>
        </div>
        <div style="font-size:1.5rem;color:var(--gray-400)">→</div>
        <div style="flex:1;text-align:center;padding:16px;background:var(--info-light);border-radius:8px">
          <div style="font-size:2rem;margin-bottom:8px">🔍</div>
          <div style="font-weight:600;margin-bottom:4px">3. 审核员审核</div>
          <div style="font-size:.85rem;color:var(--gray-600)">审核员进行审核</div>
        </div>
        <div style="font-size:1.5rem;color:var(--gray-400)">→</div>
        <div style="flex:1;text-align:center;padding:16px;background:var(--success-light);border-radius:8px">
          <div style="font-size:2rem;margin-bottom:8px">✓</div>
          <div style="font-weight:600;margin-bottom:4px">4. 审核完成</div>
          <div style="font-size:.85rem;color:var(--gray-600)">通过/退回修改</div>
        </div>
      </div>
    `
  }
};

async function renderHelpPage() {
  const main = document.getElementById('main-content');
  main.innerHTML = `<div class="spinner" style="margin:60px auto;display:block"></div>`;

  const projects = await API.get('/api/projects').catch(() => []);

  main.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:24px">
      <div>
        <h1 style="font-size:1.5rem;font-weight:700">帮助中心</h1>
        <p style="color:var(--gray-500);font-size:.9rem;margin-top:4px">系统使用说明和标注指南</p>
      </div>
    </div>

    <div class="grid grid-2" style="margin-bottom:24px">
      <div class="card">
        <div class="card-header">
          <span class="card-title">👥 ${GENERAL_HELP.user_roles.title}</span>
        </div>
        <div>
          ${GENERAL_HELP.user_roles.content}
        </div>
      </div>
      <div class="card">
        <div class="card-header">
          <span class="card-title">🔄 ${GENERAL_HELP.workflow.title}</span>
        </div>
        <div>
          ${GENERAL_HELP.workflow.content}
        </div>
      </div>
    </div>

    <div style="margin-bottom:16px">
      <h2 style="font-size:1.2rem;font-weight:600;margin-bottom:16px">📋 标注指南</h2>
      
      ${projects.length === 0 ? `
        <div class="card" style="padding:20px;text-align:center;color:var(--gray-500)">
          还没有创建项目，无法查看具体的标注指南
        </div>
      ` : `
        ${projects.map(p => {
          const guide = TASK_GUIDES[p.task_type] || TASK_GUIDES.text_classification;
          return `
            <div class="card" style="margin-bottom:16px">
              <div class="card-header" style="display:flex;align-items:center;justify-content:space-between">
                <span class="card-title">${escHtml(p.name)}</span>
                <span class="badge ${TASK_COLORS[p.task_type]}">${TASK_LABELS[p.task_type]}</span>
              </div>
              <div style="padding:16px">
                <div style="margin-bottom:16px">
                  <strong>任务描述：</strong>${guide.description}
                </div>
                
                <div style="margin-bottom:16px">
                  <h4 style="font-weight:600;margin-bottom:12px">标注步骤</h4>
                  <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
                    ${guide.steps.map((s, i) => `
                      <div style="padding:12px;background:var(--gray-50);border-radius:6px">
                        <div style="font-weight:600;color:var(--primary);margin-bottom:4px">${i + 1}. ${s.title}</div>
                        <div style="font-size:.85rem;color:var(--gray-600)">${s.content}</div>
                      </div>
                    `).join('')}
                  </div>
                </div>
                
                <div>
                  <h4 style="font-weight:600;margin-bottom:12px">💡 注意事项</h4>
                  <ul style="margin:0;padding-left:20px">
                    ${guide.tips.map(t => `<li style="font-size:.85rem;color:var(--gray-600);margin-bottom:4px">${t}</li>`).join('')}
                  </ul>
                </div>
                
                ${p.labels && p.labels.length > 0 ? `
                  <div style="margin-top:16px;padding-top:16px;border-top:1px solid var(--gray-200)">
                    <h4 style="font-weight:600;margin-bottom:12px">🏷 可用标签</h4>
                    <div style="display:flex;flex-wrap:wrap;gap:8px">
                      ${p.labels.map(l => `<span class="badge badge-primary">${escHtml(l)}</span>`).join('')}
                    </div>
                  </div>
                ` : ''}
              </div>
            </div>
          `;
        }).join('')}
      `}
    </div>
  `;
}

/* =====================================================================
   PAGE: Review Center (#/review)
   ===================================================================== */
register('#/review', renderReviewCenterPage);

async function renderReviewCenterPage() {
  const main = document.getElementById('main-content');
  main.innerHTML = `<div class="spinner" style="margin:60px auto;display:block"></div>`;

  const isAdmin = window.isAdmin();
  const isFirstReviewer = window.isFirstReviewer();
  const isSecondReviewer = window.isSecondReviewer();

  let submittedDatasets = [];
  let allDatasets = [];
  let assignedReviews = [];

  if (isAdmin) {
    [submittedDatasets, allDatasets] = await Promise.all([
      API.get('/api/datasets/all?status=submitted').catch(() => []),
      API.get('/api/datasets/all').catch(() => []),
    ]);
  } else {
    const assignedResult = await API.get('/api/datasets/my-assigned-reviews').catch(() => ({ assigned_reviews: [] }));
    assignedReviews = assignedResult.assigned_reviews || [];
    submittedDatasets = assignedReviews.map(ar => ({
      id: ar.dataset_id,
      name: ar.dataset_name,
      status: ar.status,
      current_review_level: ar.current_review_level,
      required_review_levels: ar.required_review_levels,
      item_count: ar.item_count,
      annotated_count: ar.approved_count || 0,
      pending_count: ar.rejected_count || 0,
      reviewed_count: ar.reviewed_count,
      approved_count: ar.approved_count,
      rejected_count: ar.rejected_count,
      submitted_at: ar.submitted_at,
      project_id: ar.project_id,
      review_mode: ar.review_mode,
      review_completed: ar.review_completed,
      first_review_completed: ar.first_review_completed,
      second_review_completed: ar.second_review_completed,
      final_review_completed: ar.final_review_completed,
      description: ar.description,
      assigned_first_reviewer: ar.assigned_first_reviewer,
      assigned_second_reviewer: ar.assigned_second_reviewer,
      assigned_final_reviewer: ar.assigned_final_reviewer,
      review_assignment_mode: ar.review_assignment_mode,
      has_disputes: ar.has_disputes,
      dispute_count: ar.dispute_count,
    }));
    allDatasets = await API.get('/api/datasets/all').catch(() => []);
  }

  const projects = await API.get('/api/projects').catch(() => []);
  const projectsMap = {};
  projects.forEach(p => { projectsMap[p.id] = p; });

  const currentRoleLabel = isFirstReviewer ? '初审员' : isSecondReviewer ? '复审员' : '审核员';
  const roleInfoHtml = !isAdmin ? `
    <div style="margin-bottom:16px;padding:12px;background:var(--info-light);border-radius:6px;border:1px solid var(--info)">
      <div style="font-size:.9rem;color:var(--info)">
        <strong>📋 您当前的角色：</strong>${currentRoleLabel}
        ${!isAdmin ? `&nbsp;|&nbsp;<strong>分配给您的待审核任务：</strong>${submittedDatasets.length} 个` : ''}
      </div>
      ${!isAdmin && submittedDatasets.length === 0 ? `
        <div style="font-size:.85rem;color:var(--gray-600);margin-top:8px">
          💡 提示：请联系管理员为您分配审核任务。
        </div>
      ` : ''}
    </div>
  ` : '';

  main.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:24px">
      <div>
        <h1 style="font-size:1.5rem;font-weight:700">🔍 审核中心</h1>
        <p style="color:var(--gray-500);font-size:.9rem;margin-top:4px">
          ${isAdmin ? '审核标注员提交的数据集（管理员可查看所有任务）' : '查看和审核分配给您的数据集'}
        </p>
      </div>
    </div>

    ${roleInfoHtml}

    ${renderReviewStats(allDatasets)}

    <div class="card" style="margin-bottom:24px">
      <div class="card-header">
        <span class="card-title">
          ${isAdmin ? '📤 待审核的数据集' : '📋 分配给您的待审核任务'}
        </span>
        <span class="badge badge-warning" style="font-size:.85rem">${submittedDatasets.length} 个待审核</span>
      </div>
      ${submittedDatasets.length === 0 ? `
        <div class="empty-state" style="padding:40px">
          <p>
            ${isAdmin ? '暂无待审核的数据集' : '暂无分配给您的审核任务'}
          </p>
          ${!isAdmin ? `
            <p style="font-size:.85rem;color:var(--gray-500);margin-top:8px">
              请联系管理员为您分配审核任务
            </p>
          ` : ''}
        </div>
      ` : `
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>数据集名称</th>
                ${isAdmin ? '<th>分配状态</th>' : '<th>审核阶段</th>'}
                <th>所属项目</th>
                <th>任务类型</th>
                <th>数据条目</th>
                <th>提交时间</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              ${submittedDatasets.map(ds => {
                const project = projectsMap[ds.project_id];
                const reviewLevel = ds.current_review_level || 'first_review';
                const reviewLevelLabel = REVIEW_LEVEL_LABELS[reviewLevel] || reviewLevel;
                
                let assignmentStatus = '';
                if (isAdmin) {
                  if (reviewLevel === 'first_review') {
                    assignmentStatus = ds.assigned_first_reviewer 
                      ? `<span class="badge badge-success">已分配: ${escHtml(ds.assigned_first_reviewer)}</span>`
                      : `<span class="badge badge-warning">未分配初审员</span>`;
                  } else if (reviewLevel === 'second_review') {
                    assignmentStatus = ds.assigned_second_reviewer 
                      ? `<span class="badge badge-success">已分配: ${escHtml(ds.assigned_second_reviewer)}</span>`
                      : `<span class="badge badge-warning">未分配复审员</span>`;
                  } else {
                    assignmentStatus = ds.assigned_final_reviewer 
                      ? `<span class="badge badge-success">已分配: ${escHtml(ds.assigned_final_reviewer)}</span>`
                      : `<span class="badge badge-warning">未分配终审员</span>`;
                  }
                }
                
                return `
                  <tr>
                    <td>
                      <div style="display:flex;align-items:center;gap:8px">
                        <span style="font-weight:500">${escHtml(ds.name)}</span>
                        <span class="badge ${DATASET_STATUS_BADGE[ds.status]}">${DATASET_STATUS_LABELS[ds.status]}</span>
                      </div>
                      ${ds.description ? `<div style="font-size:.8rem;color:var(--gray-500);margin-top:4px">${escHtml(ds.description)}</div>` : ''}
                    </td>
                    ${isAdmin ? `<td>${assignmentStatus}</td>` : `<td><span class="badge badge-info">${reviewLevelLabel}</span></td>`}
                    <td>${project ? escHtml(project.name) : '-'}</td>
                    <td><span class="badge ${project ? TASK_COLORS[project.task_type] : 'badge-gray'}">${project ? TASK_LABELS[project.task_type] : '-'}</span></td>
                    <td>
                      <div style="font-size:.9rem">
                        <span style="color:var(--success)">${ds.approved_count || 0} 已通过</span> / 
                        <span>${ds.item_count || 0} 总数</span>
                      </div>
                      ${ds.rejected_count > 0 ? `<div style="font-size:.8rem;color:var(--danger);margin-top:2px">✗ 已拒绝: ${ds.rejected_count}</div>` : ''}
                    </td>
                    <td style="color:var(--gray-500);font-size:.85rem">
                      ${ds.submitted_at ? new Date(ds.submitted_at).toLocaleString('zh-CN') : '-'}
                    </td>
                    <td>
                      <div style="display:flex;gap:6px">
                        <button class="btn btn-sm btn-primary" onclick="navigate('#/review-dataset/${ds.id}')">📋 审核</button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      `}
    </div>

    ${renderReviewedDatasets(allDatasets, projectsMap)}
  `;
}

function renderReviewStats(datasets) {
  const submitted = datasets.filter(d => d.status === 'submitted').length;
  const reviewed = datasets.filter(d => d.status === 'reviewed').length;
  const rejected = datasets.filter(d => d.status === 'rejected').length;
  const total = datasets.length;

  return `
    <div class="grid grid-4" style="margin-bottom:24px">
      <div class="stat-box">
        <div class="stat-num" style="color:var(--warning)">${submitted}</div>
        <div class="stat-label">待审核</div>
      </div>
      <div class="stat-box">
        <div class="stat-num" style="color:var(--success)">${reviewed}</div>
        <div class="stat-label">已通过</div>
      </div>
      <div class="stat-box">
        <div class="stat-num" style="color:var(--danger)">${rejected}</div>
        <div class="stat-label">已退回</div>
      </div>
      <div class="stat-box">
        <div class="stat-num">${total}</div>
        <div class="stat-label">总数据集</div>
      </div>
    </div>
  `;
}

function renderReviewedDatasets(datasets, projectsMap) {
  const reviewedDatasets = datasets.filter(d => d.status === 'reviewed' || d.status === 'rejected');
  if (reviewedDatasets.length === 0) return '';

  return `
    <div class="card">
      <div class="card-header">
        <span class="card-title">📋 已审核的数据集</span>
        <span style="color:var(--gray-400);font-size:.85rem">${reviewedDatasets.length} 个已审核</span>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>数据集名称</th>
              <th>所属项目</th>
              <th>状态</th>
              <th>审核人</th>
              <th>审核时间</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            ${reviewedDatasets.map(ds => {
              const project = projectsMap[ds.project_id];
              return `
                <tr>
                  <td style="font-weight:500">${escHtml(ds.name)}</td>
                  <td>${project ? escHtml(project.name) : '-'}</td>
                  <td><span class="badge ${DATASET_STATUS_BADGE[ds.status]}">${DATASET_STATUS_LABELS[ds.status]}</span></td>
                  <td>${ds.reviewer ? escHtml(ds.reviewer) : '-'}</td>
                  <td style="color:var(--gray-500);font-size:.85rem">
                    ${ds.reviewed_at ? new Date(ds.reviewed_at).toLocaleString('zh-CN') : '-'}
                  </td>
                  <td>
                    <button class="btn btn-sm btn-secondary" onclick="navigate('#/review-dataset/${ds.id}')">📋 查看</button>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

const REVIEW_MODE_LABELS = {
  quick: '快速审核',
  item_by_item: '逐条审核'
};

const REVIEW_MODE_DESCRIPTIONS = {
  quick: '对整个数据集快速通过/退回',
  item_by_item: '需要逐条审核每条数据，最后统计结果'
};

const REVIEW_LEVEL_LABELS = {
  first_review: '初审',
  second_review: '复审',
  final_review: '终审'
};

function getReviewModeLabel(mode) {
  return REVIEW_MODE_LABELS[mode] || '快速审核';
}

function getReviewLevelLabel(level) {
  return REVIEW_LEVEL_LABELS[level] || level;
}

/* =====================================================================
   PAGE: Review Dataset Detail (#/review-dataset/:datasetId)
   ===================================================================== */
register('#/review-dataset', renderReviewDatasetPage);

let _reviewState = {
  datasetId: null,
  dataset: null,
  project: null,
  items: [],
  currentIndex: 0,
  reviewStats: null,
};

async function renderReviewDatasetPage(hash) {
  const datasetId = parseInt(hash.split('/')[2]);
  const main = document.getElementById('main-content');
  main.innerHTML = `<div class="spinner" style="margin:60px auto;display:block"></div>`;

  const [dataset, reviewStats] = await Promise.all([
    API.get(`/api/datasets/${datasetId}`).catch(() => null),
    API.get(`/api/datasets/${datasetId}/review-stats`).catch(() => null),
  ]);
  
  if (!dataset) {
    main.innerHTML = '<div class="empty-state"><p>数据集不存在</p></div>';
    return;
  }

  const project = await API.get(`/api/projects/${dataset.project_id}`).catch(() => null);
  const items = await API.get(`/api/datasets/${datasetId}/items?page_size=200`).catch(() => []);

  const previousIndex = _reviewState.currentIndex || 0;
  _reviewState = {
    datasetId,
    dataset,
    project,
    items,
    currentIndex: Math.min(previousIndex, items.length - 1),
    reviewStats,
  };

  const rawStatus = dataset.status;
  const status = String(rawStatus || 'draft').toLowerCase();
  const isSubmitted = status === 'submitted';
  const isReviewed = status === 'reviewed';
  const isRejected = status === 'rejected';
  const isDraft = status === 'draft';
  
  const reviewMode = String(dataset.review_mode || 'quick').toLowerCase();
  const reviewCompleted = dataset.review_completed === true;
  const canChangeMode = isSubmitted && !reviewCompleted;
  const isQuickMode = reviewMode === 'quick';
  const isItemByItemMode = reviewMode === 'item_by_item';

  const currentReviewLevel = dataset.current_review_level || 'first_review';
  const requiredReviewLevels = dataset.required_review_levels || ['first_review', 'second_review'];
  const hasMultiLevelReview = requiredReviewLevels && requiredReviewLevels.length > 1;

  const statusLabel = DATASET_STATUS_LABELS[status] || status;
  const statusBadge = DATASET_STATUS_BADGE[status] || 'badge-secondary';

  main.innerHTML = `
    <div class="breadcrumb">
      <a href="#/review">审核中心</a>
      <span>›</span>
      <span>${escHtml(dataset.name)}</span>
    </div>

    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px">
      <div>
        <h2 style="font-size:1.1rem;font-weight:600">${escHtml(dataset.name)} — 审核</h2>
        <p style="font-size:.85rem;color:var(--gray-500);margin-top:2px">
          项目: ${project ? escHtml(project.name) : '-'} &nbsp;|&nbsp;
          类型: ${project ? TASK_LABELS[project.task_type] : '-'} &nbsp;|&nbsp;
          ${items.length} 条数据
        </p>
      </div>
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
        <span class="badge ${statusBadge}">${statusLabel}</span>
        ${canChangeMode ? `
        <span class="badge ${isQuickMode ? 'badge-info' : 'badge-warning'}" 
              style="cursor:pointer;padding:6px 12px;"
              onclick="toggleReviewMode()"
              title="点击切换审核模式">
          ${getReviewModeLabel(reviewMode)}
          <span style="font-size:.7rem;margin-left:4px">⚙️ 切换</span>
        </span>
        ` : `
        <span class="badge ${isQuickMode ? 'badge-info' : 'badge-warning'}">${getReviewModeLabel(reviewMode)}</span>
        `}
        ${hasMultiLevelReview ? `<span class="badge badge-primary">${getReviewLevelLabel(currentReviewLevel)}</span>` : ''}
      </div>
    </div>

    ${hasMultiLevelReview ? renderMultiLevelReviewProgress(dataset, currentReviewLevel, requiredReviewLevels) : ''}

    ${dataset.reject_reason ? `
    <div style="padding:12px;background:var(--danger-light);border-radius:6px;font-size:.9rem;color:var(--danger);margin-bottom:16px">
      <strong>⚠ 退回原因：</strong>${escHtml(dataset.reject_reason)}
    </div>
    ` : ''}

    ${isSubmitted ? `
    <div style="margin-bottom:16px;padding:14px;background:var(--warning-light);border-radius:6px;border:1px solid var(--warning)">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
        <div style="font-size:1rem;font-weight:600;color:var(--warning)">
          <strong>📤 此数据集已提交审核</strong>
        </div>
      </div>
      
      ${canChangeMode ? `
      <div style="margin-bottom:14px;padding:14px;background:white;border-radius:6px;border:2px solid var(--primary)">
        <div style="font-size:.9rem;font-weight:600;margin-bottom:10px;color:var(--primary)">
          ⚙️ 第一步：选择审核模式
        </div>
        <div style="font-size:.8rem;color:var(--gray-500);margin-bottom:10px">
          请选择以下两种审核模式之一，选择后系统会显示相应的审核操作按钮。
        </div>
        <div style="display:flex;gap:16px;flex-wrap:wrap">
          <label style="display:flex;align-items:flex-start;gap:10px;cursor:pointer;padding:12px 16px;border-radius:8px;background:${isQuickMode ? 'var(--primary-light)' : 'white'};border:2px solid ${isQuickMode ? 'var(--primary)' : 'var(--gray-200)'};flex:1;min-width:200px">
            <input type="radio" name="review-mode" value="quick" ${isQuickMode ? 'checked' : ''} onchange="setReviewMode('quick')" style="margin-top:3px">
            <div>
              <div style="font-weight:600;font-size:.95rem;margin-bottom:4px">🚀 快速审核</div>
              <div style="font-size:.8rem;color:var(--gray-500);line-height:1.4">
                对整个数据集进行快速审核<br>
                <span style="color:var(--success)">✓ 审核通过</span> 或 <span style="color:var(--danger)">✗ 退回修改</span>
              </div>
            </div>
          </label>
          <label style="display:flex;align-items:flex-start;gap:10px;cursor:pointer;padding:12px 16px;border-radius:8px;background:${isItemByItemMode ? 'var(--primary-light)' : 'white'};border:2px solid ${isItemByItemMode ? 'var(--primary)' : 'var(--gray-200)'};flex:1;min-width:200px">
            <input type="radio" name="review-mode" value="item_by_item" ${isItemByItemMode ? 'checked' : ''} onchange="setReviewMode('item_by_item')" style="margin-top:3px">
            <div>
              <div style="font-weight:600;font-size:.95rem;margin-bottom:4px">📝 逐条审核</div>
              <div style="font-size:.8rem;color:var(--gray-500);line-height:1.4">
                逐条审核每条数据<br>
                每条数据可单独 <span style="color:var(--success)">✓ 通过</span> 或 <span style="color:var(--danger)">✗ 拒绝</span>
              </div>
            </div>
          </label>
        </div>
      </div>
      ` : ''}

      ${!dataset.review_completed ? `
      <div style="padding:14px;background:white;border-radius:6px;border:2px solid ${isQuickMode ? 'var(--info)' : 'var(--warning)'}">
        <div style="font-size:.9rem;font-weight:600;margin-bottom:10px;color:${isQuickMode ? 'var(--info)' : 'var(--warning)'}">
          ${isQuickMode ? '🚀 第二步：快速审核操作' : '📝 第二步：逐条审核操作'}
        </div>
        
        ${isQuickMode ? `
        <div style="font-size:.8rem;color:var(--gray-500);margin-bottom:10px">
          快速审核模式：直接对整个数据集进行审核，所有数据将统一处理。
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap">
          <button class="btn btn-success" onclick="showApproveDatasetModal()">
            <span style="font-size:1rem">✓</span> 审核通过
          </button>
          <button class="btn btn-danger" onclick="showRejectDatasetModal()">
            <span style="font-size:1rem">✗</span> 退回修改
          </button>
        </div>
        ` : ''}
        
        ${isItemByItemMode ? `
        <div style="font-size:.8rem;color:var(--gray-500);margin-bottom:10px">
          逐条审核模式：请在下方数据列表中点击每条数据进行审核。审核完成所有数据后，点击"完成审核"按钮。
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">
          ${reviewStats && reviewStats.pending_review === 0 ? `
          <button class="btn btn-primary" onclick="completeItemReview()">
            <span style="font-size:1rem">✓</span> 完成审核
          </button>
          <span style="font-size:.85rem;color:var(--success)">
            ✅ 所有数据已审核完成，点击"完成审核"提交结果
          </span>
          ` : `
          <span style="font-size:.85rem;color:var(--warning)">
            ⏳ 待审核: ${reviewStats?.pending_review || '?'} 条数据 &nbsp;|&nbsp; 
            已审核: ${(reviewStats?.approved_count || 0) + (reviewStats?.rejected_count || 0)} 条
          </span>
          `}
        </div>
        ` : ''}
      </div>
      ` : ''}
      
      ${dataset.review_completed ? `
      <div style="padding:12px;background:var(--info-light);border-radius:6px;font-size:.9rem;color:var(--info);border:1px solid var(--info)">
        <strong>ℹ️ 此数据集已完成审核</strong> — 无法再进行审核操作。
      </div>
      ` : ''}
    </div>
    ` : ''}
    
    ${!isSubmitted ? `
    <div style="margin-bottom:16px;padding:16px;background:var(--warning-light);border-radius:8px;border:2px solid var(--warning)">
      <div style="font-size:1rem;font-weight:600;margin-bottom:10px;color:var(--warning)">
        ⚠️ 数据集状态异常
      </div>
      <div style="font-size:.85rem;color:var(--gray-700);line-height:1.6">
        <p style="margin:6px 0">
          <strong>原始状态值：</strong><code style="background:var(--gray-100);padding:2px 6px;border-radius:4px">${typeof rawStatus === 'object' ? JSON.stringify(rawStatus) : String(rawStatus || 'undefined/null')}</code>
        </p>
        <p style="margin:6px 0">
          <strong>处理后的状态：</strong><code style="background:var(--gray-100);padding:2px 6px;border-radius:4px">${status}</code>
        </p>
        <p style="margin:6px 0">
          <strong>审核完成：</strong>${reviewCompleted ? '是' : '否'}
        </p>
        <p style="margin:6px 0">
          <strong>审核模式：</strong>${getReviewModeLabel(reviewMode)} (${reviewMode})
        </p>
      </div>
      <div style="margin-top:12px;padding-top:12px;border-top:1px solid var(--warning)">
        <div style="font-size:.9rem;font-weight:600;margin-bottom:8px;color:var(--warning)">状态说明：</div>
        ${isReviewed ? `
        <p style="margin:4px 0;color:var(--success)">✅ 此数据集已审核通过，无法再进行审核操作。</p>
        ` : ''}
        ${isRejected ? `
        <p style="margin:4px 0;color:var(--danger)">❌ 此数据集已被退回，需要标注员修改后重新提交。</p>
        ` : ''}
        ${isDraft ? `
        <p style="margin:4px 0;color:var(--info)">📝 此数据集处于草稿状态，还未提交审核。</p>
        ` : ''}
        ${!isReviewed && !isRejected && !isDraft ? `
        <p style="margin:4px 0;color:var(--danger)">❌ 状态值异常：无法识别的状态 "${status}"</p>
        <p style="margin:4px 0;color:var(--gray-600);font-size:.8rem">
          可能的原因：数据库中的枚举值有问题，或数据未正确初始化。
        </p>
        ` : ''}
      </div>
    </div>
    ` : ''}

    ${renderReviewProgress(items, reviewStats)}

    ${isItemByItemMode ? `
    <div style="margin-bottom:16px;display:flex;align-items:center;justify-content:space-between">
      <div>
        <span style="font-size:.9rem;font-weight:600">数据列表</span>
        <span style="font-size:.85rem;color:var(--gray-500);margin-left:8px">点击查看详情并审核</span>
      </div>
      <div style="display:flex;gap:8px">
        <button class="btn btn-sm btn-secondary" onclick="reviewNav(-1)" ${_reviewState.currentIndex === 0 ? 'disabled' : ''}>◀ 上一条</button>
        <span style="font-size:.9rem;display:flex;align-items:center;padding:0 8px">
          ${_reviewState.currentIndex + 1} / ${items.length}
        </span>
        <button class="btn btn-sm btn-secondary" onclick="reviewNav(1)" ${_reviewState.currentIndex >= items.length - 1 ? 'disabled' : ''}>下一条 ▶</button>
      </div>
    </div>
    <div class="card" style="margin-bottom:16px;max-height:200px;overflow-y:auto">
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(100px,1fr));gap:8px;padding:12px" id="review-item-list">
        ${renderReviewItemList(items, _reviewState.currentIndex)}
      </div>
    </div>
    ` : ''}

    <div id="review-detail"></div>
  `;

  renderReviewDetail();
  attachReviewItemListEvents();
}

function renderMultiLevelReviewProgress(dataset, currentReviewLevel, requiredReviewLevels) {
  const levels = requiredReviewLevels || ['first_review', 'second_review'];
  
  if (!levels || levels.length === 0) {
    return '';
  }

  return `
    <div class="card" style="margin-bottom:16px;padding:16px">
      <div style="font-weight:600;margin-bottom:12px">📋 多级审核进度</div>
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
        ${levels.map((level, idx) => {
          const isCompleted = 
            (level === 'first_review' && dataset.first_review_completed) ||
            (level === 'second_review' && dataset.second_review_completed) ||
            (level === 'final_review' && dataset.final_review_completed);
          const isCurrent = currentReviewLevel === level;
          
          let statusClass = 'badge-gray';
          let statusIcon = '○';
          let bgColor = 'var(--gray-50)';
          
          if (isCompleted) {
            statusClass = 'badge-success';
            statusIcon = '✓';
            bgColor = 'var(--success-light)';
          } else if (isCurrent) {
            statusClass = 'badge-warning';
            statusIcon = '▶';
            bgColor = 'var(--warning-light)';
          }
          
          return `
            <div style="display:flex;align-items:center;gap:4px">
              ${idx > 0 ? '<span style="color:var(--gray-400);font-size:1.2rem">→</span>' : ''}
              <div style="display:flex;align-items:center;gap:6px;padding:8px 12px;border-radius:6px;background:${bgColor}">
                <span class="badge ${statusClass}">${statusIcon}</span>
                <span style="font-weight:${isCurrent ? '600' : '400'}">${getReviewLevelLabel(level)}</span>
              </div>
            </div>
          `;
        }).join('')}
      </div>
      ${dataset.first_reviewer || dataset.second_reviewer || dataset.final_reviewer ? `
      <div style="margin-top:12px;padding-top:12px;border-top:1px solid var(--gray-200);font-size:.85rem;color:var(--gray-600)">
        ${dataset.first_reviewer ? `<span>初审人: <strong>${dataset.first_reviewer}</strong>${dataset.first_reviewed_at ? ` (${new Date(dataset.first_reviewed_at).toLocaleString('zh-CN')})` : ''}</span>` : ''}
        ${dataset.second_reviewer ? `<span style="margin-left:16px">复审人: <strong>${dataset.second_reviewer}</strong>${dataset.second_reviewed_at ? ` (${new Date(dataset.second_reviewed_at).toLocaleString('zh-CN')})` : ''}</span>` : ''}
        ${dataset.final_reviewer ? `<span style="margin-left:16px">终审人: <strong>${dataset.final_reviewer}</strong>${dataset.final_reviewed_at ? ` (${new Date(dataset.final_reviewed_at).toLocaleString('zh-CN')})` : ''}</span>` : ''}
      </div>
      ` : ''}
    </div>
  `;
}

function renderReviewItemList(items, currentIndex) {
  return items.map((item, index) => {
    const isActive = index === currentIndex;
    const statusClass = item.status === 'reviewed' ? 'reviewed' : 
                         item.status === 'rejected' ? 'rejected' : 'pending';
    const statusBadge = item.status === 'reviewed' ? '✓' : 
                        item.status === 'rejected' ? '✗' : '';
    
    return `
      <div class="review-item-badge ${isActive ? 'active' : ''} ${statusClass}" 
           data-index="${index}" 
           style="padding:8px 12px;border-radius:6px;cursor:pointer;text-align:center;
                  border:2px solid ${isActive ? 'var(--primary)' : 'var(--gray-200)'};
                  background:${isActive ? 'var(--primary-light)' : 'white'};
                  font-weight:${isActive ? '600' : '400'}">
        <div style="font-size:.9rem">#${index + 1}</div>
        <div style="font-size:.7rem;color:var(--gray-500);margin-top:2px">
          ${statusBadge} ${STATUS_LABELS[item.status] || '待审核'}
        </div>
      </div>
    `;
  }).join('');
}

function attachReviewItemListEvents() {
  const itemList = document.getElementById('review-item-list');
  if (!itemList) return;
  
  const badges = itemList.querySelectorAll('.review-item-badge');
  badges.forEach(badge => {
    badge.addEventListener('click', () => {
      const index = parseInt(badge.getAttribute('data-index'));
      _reviewState.currentIndex = index;
      renderReviewDatasetPage(`#/review-dataset/${_reviewState.datasetId}`);
    });
  });
}

function renderReviewProgress(items, reviewStats) {
  const total = items.length;
  let reviewed = 0;
  let rejected = 0;
  let annotated = 0;
  let pendingReview = 0;
  
  if (reviewStats) {
    reviewed = reviewStats.approved_count || 0;
    rejected = reviewStats.rejected_count || 0;
    pendingReview = reviewStats.pending_review || 0;
    annotated = total - pendingReview;
  } else {
    annotated = items.filter(i => i.status === 'annotated' || i.status === 'submitted' || i.status === 'reviewed').length;
    reviewed = items.filter(i => i.status === 'reviewed').length;
    rejected = items.filter(i => i.status === 'rejected').length;
    pendingReview = total - (reviewed + rejected);
  }

  const progressPct = total > 0 ? Math.round(((reviewed + rejected) / total) * 100) : 0;

  return `
    <div class="grid grid-4" style="margin-bottom:16px">
      <div class="stat-box" style="padding:12px">
        <div class="stat-num" style="font-size:1.2rem">${total}</div>
        <div class="stat-label">总数据</div>
      </div>
      <div class="stat-box" style="padding:12px">
        <div class="stat-num" style="font-size:1.2rem;color:var(--success)">${reviewed}</div>
        <div class="stat-label">已通过</div>
      </div>
      <div class="stat-box" style="padding:12px">
        <div class="stat-num" style="font-size:1.2rem;color:var(--danger)">${rejected}</div>
        <div class="stat-label">已拒绝</div>
      </div>
      <div class="stat-box" style="padding:12px">
        <div class="stat-num" style="font-size:1.2rem;color:var(--gray-400)">${pendingReview}</div>
        <div class="stat-label">待审核</div>
      </div>
    </div>
    ${reviewStats ? `
    <div class="card" style="margin-bottom:16px;padding:16px">
      <div style="display:flex;justify-content:space-between;font-size:.85rem;margin-bottom:6px">
        <span>审核进度</span><span>${progressPct}% (${reviewed + rejected}/${total})</span>
      </div>
      <div class="progress-bar"><div class="progress-fill" style="width:${progressPct}%"></div></div>
    </div>
    ` : ''}
  `;
}

function renderReviewDetail() {
  const { items, currentIndex, project, dataset } = _reviewState;
  const item = items[currentIndex];
  const detailContainer = document.getElementById('review-detail');
  if (!detailContainer) return;

  const status = String(dataset.status || 'draft').toLowerCase();
  const isSubmitted = status === 'submitted';
  const reviewMode = String(dataset.review_mode || 'quick').toLowerCase();
  const isItemByItemMode = reviewMode === 'item_by_item';
  const reviewCompleted = dataset.review_completed === true;
  const canReview = isSubmitted && !reviewCompleted;
  const canReviewItem = isItemByItemMode && canReview;

  let annotationHtml = '';
  const taskType = project.task_type;

  if (taskType === 'text_classification') {
    const label = item.annotation?.label || '未标注';
    annotationHtml = `
      <div class="card" style="margin-bottom:16px">
        <div class="card-header"><span class="card-title">标注内容</span></div>
        <div class="form-group">
          <label>选中标签</label>
          <div style="padding:12px;background:var(--primary-light);border-radius:6px;font-weight:600;color:var(--primary)">
            ${escHtml(label)}
          </div>
        </div>
        ${item.annotation?.note ? `
        <div class="form-group">
          <label>备注</label>
          <div style="padding:12px;background:var(--gray-50);border-radius:6px">
            ${escHtml(item.annotation.note)}
          </div>
        </div>
        ` : ''}
      </div>
    `;
  } else if (taskType === 'ner') {
    const entities = item.annotation?.entities || [];
    annotationHtml = `
      <div class="card" style="margin-bottom:16px">
        <div class="card-header"><span class="card-title">标注的实体</span></div>
        ${entities.length === 0 ? `
          <div style="padding:20px;text-align:center;color:var(--gray-400)">暂无已标注实体</div>
        ` : `
          <div style="display:flex;flex-direction:column;gap:8px">
            ${entities.map(e => `
              <div style="display:flex;align-items:center;gap:8px;padding:10px 12px;background:var(--gray-50);border-radius:6px;border:1px solid var(--gray-200)">
                <span style="font-weight:500">${escHtml(e.text)}</span>
                <span class="badge badge-primary">${escHtml(e.label)}</span>
              </div>
            `).join('')}
          </div>
        `}
      </div>
    `;
  } else if (taskType === 'qa') {
    const answer = item.annotation?.answer || '未标注';
    annotationHtml = `
      <div class="card" style="margin-bottom:16px">
        <div class="card-header"><span class="card-title">标注内容</span></div>
        <div class="form-group">
          <label>答案</label>
          <div style="padding:12px;background:var(--gray-50);border-radius:6px;white-space:pre-wrap">
            ${escHtml(answer)}
          </div>
        </div>
      </div>
    `;
  } else if (taskType === 'instruction_tuning' || taskType === 'text_generation') {
    const output = item.annotation?.output || '未标注';
    annotationHtml = `
      <div class="card" style="margin-bottom:16px">
        <div class="card-header"><span class="card-title">标注内容</span></div>
        <div class="form-group">
          <label>${taskType === 'instruction_tuning' ? '输出' : '生成文本'}</label>
          <div style="padding:12px;background:var(--gray-50);border-radius:6px;white-space:pre-wrap">
            ${escHtml(output)}
          </div>
        </div>
      </div>
    `;
  } else if (taskType === 'event_annotation') {
    const eventData = item.event_annotation || {};
    annotationHtml = renderEventAnnotationReview(eventData);
  }

  detailContainer.innerHTML = `
    <div class="annotation-layout">
      <div>
        <div class="card" style="margin-bottom:16px">
          <div style="font-size:.8rem;color:var(--gray-500);margin-bottom:8px;font-weight:600">原始数据</div>
          <div class="annotation-content-card" style="max-height:400px;overflow-y:auto">
            ${renderRawContent(item, taskType)}
          </div>
        </div>
      </div>
      <div>
        <div class="card" style="margin-bottom:16px">
          <div style="font-size:.85rem;font-weight:600;margin-bottom:12px">标注信息</div>
          <div class="form-group">
            <label>当前状态</label>
            <span class="badge ${STATUS_BADGE[item.status]}">${STATUS_LABELS[item.status]}</span>
          </div>
          <div class="form-group">
            <label>标注人</label>
            <div style="font-weight:500">${item.annotator || '未标注'}</div>
          </div>
        </div>
        ${annotationHtml}
        
        ${canReviewItem ? `
        <div class="card">
          <div style="font-size:.85rem;font-weight:600;margin-bottom:12px">审核操作</div>
          <div style="display:flex;gap:8px">
            <button class="btn btn-success" style="flex:1" onclick="reviewCurrentItem(true)">✓ 通过</button>
            <button class="btn btn-danger" style="flex:1" onclick="reviewCurrentItem(false)">✗ 拒绝</button>
          </div>
        </div>
        ` : ''}
        
        ${canReview && !canReviewItem ? `
        <div class="card" style="background:var(--gray-50);border:none">
          <div style="font-size:.85rem;color:var(--gray-500);text-align:center;padding:12px">
            当前为快速审核模式，请在页面顶部点击"审核通过"或"退回修改"按钮。
            <a href="#" onclick="event.preventDefault(); setReviewMode('item_by_item'); return false;" style="color:var(--primary);margin-left:8px">切换到逐条审核模式</a>
          </div>
        </div>
        ` : ''}
        
        ${item.status === 'rejected' && item.annotation?.reject_reason ? `
        <div class="card" style="margin-top:16px;background:var(--danger-light);border:none">
          <div style="font-size:.85rem;font-weight:600;margin-bottom:8px;color:var(--danger)">拒绝原因</div>
          <div style="color:var(--danger)">${escHtml(item.annotation.reject_reason)}</div>
        </div>
        ` : ''}
      </div>
    </div>
  `;
}

function renderRawContent(item, taskType) {
  const content = item.content || {};
  
  if (taskType === 'text_classification' || taskType === 'ner') {
    return escHtml(content.text || JSON.stringify(content));
  } else if (taskType === 'qa') {
    return `
      <div style="margin-bottom:12px">
        <div style="font-size:.8rem;font-weight:600;color:var(--gray-500);margin-bottom:4px">上下文</div>
        <div>${escHtml(content.context || '')}</div>
      </div>
      <div>
        <div style="font-size:.8rem;font-weight:600;color:var(--warning);margin-bottom:4px">问题</div>
        <div>${escHtml(content.question || '')}</div>
      </div>
    `;
  } else if (taskType === 'instruction_tuning') {
    return `
      <div style="margin-bottom:12px">
        <div style="font-size:.8rem;font-weight:600;color:var(--gray-500);margin-bottom:4px">指令</div>
        <div>${escHtml(content.instruction || '')}</div>
      </div>
      ${content.input ? `
      <div>
        <div style="font-size:.8rem;font-weight:600;color:var(--gray-500);margin-bottom:4px">输入</div>
        <div>${escHtml(content.input)}</div>
      </div>
      ` : ''}
    `;
  } else if (taskType === 'text_generation') {
    return `
      <div style="font-size:.8rem;font-weight:600;color:var(--gray-500);margin-bottom:4px">提示词</div>
      <div>${escHtml(content.prompt || JSON.stringify(content))}</div>
    `;
  } else if (taskType === 'event_annotation') {
    return escHtml(content.text || content.prompt || JSON.stringify(content));
  }
  return escHtml(JSON.stringify(content));
}

function renderEventAnnotationReview(eventData) {
  const basicInfo = eventData.basic_info || {};
  const timeInfo = eventData.time_info || {};
  const locationInfo = eventData.location_info || {};
  const participantInfo = eventData.participant_info || {};
  const eventTypeInfo = eventData.event_type_info || {};
  const causalityInfo = eventData.causality_info || {};
  const sentimentInfo = eventData.sentiment_info || {};
  const sourceInfo = eventData.source_info || {};

  let html = '<div class="card" style="margin-bottom:16px"><div class="card-header"><span class="card-title">事件属性标注</span></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">';

  if (basicInfo.event_title || basicInfo.event_summary) {
    html += `
      <div style="grid-column:span 2">
        <div style="font-size:.8rem;color:var(--gray-500);margin-bottom:4px;font-weight:600">基本信息</div>
        ${basicInfo.event_title ? `<div style="margin-bottom:6px"><strong>标题:</strong> ${escHtml(basicInfo.event_title)}</div>` : ''}
        ${basicInfo.event_summary ? `<div><strong>摘要:</strong> ${escHtml(basicInfo.event_summary)}</div>` : ''}
      </div>
    `;
  }

  if (timeInfo.event_time || timeInfo.event_date) {
    html += `
      <div>
        <div style="font-size:.8rem;color:var(--gray-500);margin-bottom:4px;font-weight:600">时间信息</div>
        ${timeInfo.event_date ? `<div><strong>日期:</strong> ${escHtml(timeInfo.event_date)}</div>` : ''}
        ${timeInfo.event_time ? `<div><strong>时间:</strong> ${escHtml(timeInfo.event_time)}</div>` : ''}
        ${timeInfo.time_precision ? `<div style="font-size:.85rem;color:var(--gray-500)">精度: ${escHtml(timeInfo.time_precision)}</div>` : ''}
      </div>
    `;
  }

  if (locationInfo.location_name || locationInfo.location_type) {
    html += `
      <div>
        <div style="font-size:.8rem;color:var(--gray-500);margin-bottom:4px;font-weight:600">地点信息</div>
        ${locationInfo.location_name ? `<div><strong>名称:</strong> ${escHtml(locationInfo.location_name)}</div>` : ''}
        ${locationInfo.location_type ? `<div><strong>类型:</strong> ${escHtml(locationInfo.location_type)}</div>` : ''}
      </div>
    `;
  }

  if (participantInfo.participants && participantInfo.participants.length > 0) {
    html += `
      <div>
        <div style="font-size:.8rem;color:var(--gray-500);margin-bottom:4px;font-weight:600">参与者</div>
        ${participantInfo.participants.map(p => `
          <div style="margin-bottom:4px">
            ${p.name ? `<strong>${escHtml(p.name)}</strong>` : ''}
            ${p.role ? `(${escHtml(p.role)})` : ''}
          </div>
        `).join('')}
      </div>
    `;
  }

  if (eventTypeInfo.main_event_type || eventTypeInfo.event_severity) {
    html += `
      <div>
        <div style="font-size:.8rem;color:var(--gray-500);margin-bottom:4px;font-weight:600">事件类型</div>
        ${eventTypeInfo.main_event_type ? `<div><strong>主类型:</strong> ${escHtml(eventTypeInfo.main_event_type)}</div>` : ''}
        ${eventTypeInfo.event_severity ? `<div><strong>严重程度:</strong> ${escHtml(eventTypeInfo.event_severity)}</div>` : ''}
      </div>
    `;
  }

  html += '</div></div>';
  return html;
}

window.reviewNav = function (dir) {
  const { items, currentIndex } = _reviewState;
  _reviewState.currentIndex = Math.max(0, Math.min(items.length - 1, currentIndex + dir));
  renderReviewDatasetPage(`#/review-dataset/${_reviewState.datasetId}`);
};

window.setReviewMode = async function (mode) {
  const { datasetId } = _reviewState;
  try {
    await API.post(`/api/datasets/${datasetId}/set-review-mode`, { review_mode: mode });
    toast(`已切换到${REVIEW_MODE_LABELS[mode]}模式`, 'success');
    renderReviewDatasetPage(`#/review-dataset/${datasetId}`);
  } catch (e) {
    toast(e.message, 'error');
  }
};

window.toggleReviewMode = function () {
  const { dataset } = _reviewState;
  const currentMode = dataset.review_mode || 'quick';
  const newMode = currentMode === 'quick' ? 'item_by_item' : 'quick';
  setReviewMode(newMode);
};

window.reviewCurrentItem = async function (approved) {
  const { items, currentIndex, datasetId, dataset } = _reviewState;
  const item = items[currentIndex];
  const hasMultiLevel = dataset?.required_review_levels && dataset.required_review_levels.length > 0;
  const currentLevel = dataset?.current_review_level || 'first_review';

  if (!approved) {
    window._pendingReviewItem = { item, approved, datasetId, hasMultiLevel, currentLevel };
    showRejectItemModal();
    return;
  }

  await doReviewCurrentItem(item, approved, null, null, null);
};

function showRejectItemModal() {
  const pending = window._pendingReviewItem;
  if (!pending) return;
  
  const { item, currentLevel } = pending;
  const itemIndex = _reviewState.currentIndex + 1;
  
  openModal(`
    <div class="modal-title">拒绝数据项 #${itemIndex}</div>
    <div style="margin-bottom:16px">
      <div style="font-size:.85rem;font-weight:600;margin-bottom:8px">当前审核级别: ${REVIEW_LEVEL_LABELS[currentLevel] || currentLevel}</div>
      <div style="font-size:.85rem;color:var(--gray-600);padding:12px;background:var(--gray-50);border-radius:6px;max-height:100px;overflow-y:auto">
        ${escHtml(itemSummary(item.content) || '查看详情了解内容')}
      </div>
    </div>
    <div class="form-group">
      <label>拒绝原因</label>
      <textarea id="reject-item-reason-input" rows="3" placeholder="请输入拒绝原因..."></textarea>
    </div>
    <div class="form-group">
      <label>错误类型（可多选）</label>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
        ${Object.entries(ERROR_TYPE_LABELS).map(([key, label]) => `
          <label style="display:flex;align-items:center;gap:6px;cursor:pointer;padding:6px 8px;border-radius:4px;background:var(--gray-50)">
            <input type="checkbox" class="item-error-type-checkbox" value="${key}">
            <span style="font-size:.8rem">${label}</span>
          </label>
        `).join('')}
      </div>
    </div>
    <div class="form-group">
      <label>审核备注（可选）</label>
      <textarea id="review-item-comments-input" rows="2" placeholder="请输入其他审核备注..."></textarea>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" onclick="closeModal()">取消</button>
      <button class="btn btn-danger" onclick="doRejectCurrentItem()">✗ 确认拒绝</button>
    </div>
  `);
}

window.doRejectCurrentItem = async function () {
  const pending = window._pendingReviewItem;
  if (!pending) return;
  
  const rejectReason = document.getElementById('reject-item-reason-input')?.value?.trim() || '审核未通过';
  const reviewComments = document.getElementById('review-item-comments-input')?.value?.trim() || null;
  
  const errorTypes = [];
  document.querySelectorAll('.item-error-type-checkbox:checked').forEach(cb => {
    errorTypes.push(cb.value);
  });
  
  await doReviewCurrentItem(pending.item, false, rejectReason, errorTypes.length > 0 ? errorTypes : null, reviewComments);
  closeModal();
  window._pendingReviewItem = null;
};

async function doReviewCurrentItem(item, approved, rejectReason, errorTypes, reviewComments) {
  const { datasetId, dataset, items, currentIndex, reviewStats } = _reviewState;
  const hasMultiLevel = dataset?.required_review_levels && dataset.required_review_levels.length > 0;
  const currentLevel = dataset?.current_review_level || 'first_review';

  try {
    let result;
    if (hasMultiLevel) {
      result = await API.post(`/api/datasets/${datasetId}/items/${item.id}/multi-level-review-item`, {
        approved,
        reject_reason: rejectReason,
        error_types: errorTypes,
        review_comments: reviewComments
      });
    } else {
      const url = rejectReason 
        ? `/api/datasets/${datasetId}/items/${item.id}/review-item?approved=${approved}&reject_reason=${encodeURIComponent(rejectReason)}`
        : `/api/datasets/${datasetId}/items/${item.id}/review-item?approved=${approved}`;
      result = await API.post(url);
    }
    
    item.status = approved ? 'reviewed' : 'rejected';
    if (!approved && rejectReason) {
      item.annotation = item.annotation || {};
      item.annotation.reject_reason = rejectReason;
    }
    
    if (_reviewState.reviewStats && result) {
      _reviewState.reviewStats.reviewed_count = result.reviewed_count ?? _reviewState.reviewStats.reviewed_count;
      _reviewState.reviewStats.approved_count = result.approved_count ?? _reviewState.reviewStats.approved_count;
      _reviewState.reviewStats.rejected_count = result.rejected_count ?? _reviewState.reviewStats.rejected_count;
    }
    
    toast(approved ? '已通过审核' : '已拒绝', approved ? 'success' : 'error');
    
    const nextPendingIndex = items.findIndex((it, i) => i > currentIndex && it.status !== 'reviewed' && it.status !== 'rejected');
    
    if (nextPendingIndex !== -1) {
      _reviewState.currentIndex = nextPendingIndex;
      renderReviewDatasetPage(`#/review-dataset/${datasetId}`);
      return;
    }
    
    const allReviewed = items.every(it => it.status === 'reviewed' || it.status === 'rejected');
    
    if (allReviewed) {
      if (hasMultiLevel) {
        const levels = dataset.required_review_levels;
        const currentLevelIndex = levels.indexOf(currentLevel);
        const isLastLevel = currentLevelIndex === levels.length - 1;
        
        if (isLastLevel) {
          window._pendingCompleteReview = { hasMultiLevel, currentLevel, isLastLevel: true };
          showCompleteReviewModal('final');
        } else {
          const nextLevel = levels[currentLevelIndex + 1];
          window._pendingCompleteReview = { hasMultiLevel, currentLevel, nextLevel, isLastLevel: false };
          showCompleteReviewModal('to_next');
        }
      } else {
        window._pendingCompleteReview = { hasMultiLevel: false, currentLevel: null, isLastLevel: true };
        showCompleteReviewModal('simple');
      }
    } else {
      if (currentIndex < items.length - 1) {
        _reviewState.currentIndex = currentIndex + 1;
      }
      renderReviewDatasetPage(`#/review-dataset/${datasetId}`);
    }
  } catch (e) {
    toast(e.message, 'error');
  }
}

function showCompleteReviewModal(type) {
  const pending = window._pendingCompleteReview;
  if (!pending) return;
  
  const { currentLevel, nextLevel, isLastLevel } = pending;
  const { reviewStats, items } = _reviewState;
  
  const approvedCount = reviewStats?.approved_count || 0;
  const rejectedCount = reviewStats?.rejected_count || 0;
  const totalCount = items?.length || 0;
  
  let modalTitle = '';
  let modalContent = '';
  let confirmBtnText = '';
  let confirmBtnClass = '';
  
  if (type === 'to_next') {
    modalTitle = '初审完成，是否提交复审？';
    modalContent = `
      <div style="margin-bottom:16px">
        <p style="font-weight:600;margin-bottom:8px">初审已完成！</p>
        <div style="padding:12px;background:var(--gray-50);border-radius:6px;margin-bottom:12px">
          <div style="display:flex;justify-content:space-between;margin-bottom:4px">
            <span>已通过：</span><span style="font-weight:600;color:var(--success)">${approvedCount} 条</span>
          </div>
          <div style="display:flex;justify-content:space-between;margin-bottom:4px">
            <span>已拒绝：</span><span style="font-weight:600;color:var(--danger)">${rejectedCount} 条</span>
          </div>
          <div style="display:flex;justify-content:space-between">
            <span>总计：</span><span style="font-weight:600">${totalCount} 条</span>
          </div>
        </div>
        <p style="font-size:.85rem;color:var(--gray-500);margin-top:8px">
          确认后，将提交给 ${REVIEW_LEVEL_LABELS[nextLevel] || nextLevel} 审核员进行复审。
        </p>
      </div>
    `;
    confirmBtnText = '✓ 提交复审';
    confirmBtnClass = 'btn-primary';
  } else if (type === 'final') {
    modalTitle = '审核完成确认';
    modalContent = `
      <div style="margin-bottom:16px">
        <p style="font-weight:600;margin-bottom:8px">${REVIEW_LEVEL_LABELS[currentLevel] || currentLevel}已完成！</p>
        <div style="padding:12px;background:var(--gray-50);border-radius:6px;margin-bottom:12px">
          <div style="display:flex;justify-content:space-between;margin-bottom:4px">
            <span>已通过：</span><span style="font-weight:600;color:var(--success)">${approvedCount} 条</span>
          </div>
          <div style="display:flex;justify-content:space-between;margin-bottom:4px">
            <span>已拒绝：</span><span style="font-weight:600;color:var(--danger)">${rejectedCount} 条</span>
          </div>
          <div style="display:flex;justify-content:space-between">
            <span>总计：</span><span style="font-weight:600">${totalCount} 条</span>
          </div>
        </div>
        <p style="font-size:.85rem;color:var(--gray-500);margin-top:8px">
          ${rejectedCount > 0 
            ? '有拒绝的数据，确认后整个数据集将被退回修改。' 
            : '确认后，数据集状态将变为"已审核通过"。'}
        </p>
      </div>
    `;
    confirmBtnText = '✓ 完成审核';
    confirmBtnClass = rejectedCount > 0 ? 'btn-danger' : 'btn-success';
  } else {
    modalTitle = '审核完成确认';
    modalContent = `
      <div style="margin-bottom:16px">
        <p style="font-weight:600;margin-bottom:8px">所有数据已审核完成！</p>
        <div style="padding:12px;background:var(--gray-50);border-radius:6px;margin-bottom:12px">
          <div style="display:flex;justify-content:space-between;margin-bottom:4px">
            <span>已通过：</span><span style="font-weight:600;color:var(--success)">${approvedCount} 条</span>
          </div>
          <div style="display:flex;justify-content:space-between;margin-bottom:4px">
            <span>已拒绝：</span><span style="font-weight:600;color:var(--danger)">${rejectedCount} 条</span>
          </div>
          <div style="display:flex;justify-content:space-between">
            <span>总计：</span><span style="font-weight:600">${totalCount} 条</span>
          </div>
        </div>
        <p style="font-size:.85rem;color:var(--gray-500);margin-top:8px">
          ${rejectedCount > 0 
            ? '有拒绝的数据，确认后整个数据集将被退回修改。' 
            : '确认后，数据集状态将变为"已审核通过"。'}
        </p>
      </div>
    `;
    confirmBtnText = '✓ 完成审核';
    confirmBtnClass = rejectedCount > 0 ? 'btn-danger' : 'btn-success';
  }
  
  openModal(`
    <div class="modal-title">${modalTitle}</div>
    ${modalContent}
    <div class="modal-footer">
      <button class="btn btn-secondary" onclick="closeModal()">稍后再确认</button>
      <button class="btn ${confirmBtnClass}" onclick="doCompleteItemReview()">${confirmBtnText}</button>
    </div>
  `);
}

window.doCompleteItemReview = async function () {
  const pending = window._pendingCompleteReview;
  if (!pending) return;
  
  const { hasMultiLevel } = pending;
  const { datasetId } = _reviewState;
  
  try {
    let result;
    if (hasMultiLevel) {
      result = await API.post(`/api/datasets/${datasetId}/complete-multi-level-review`);
    } else {
      result = await API.post(`/api/datasets/${datasetId}/complete-item-review`);
    }
    
    closeModal();
    window._pendingCompleteReview = null;
    
    if (hasMultiLevel && result.current_review_level && !result.review_completed) {
      const currentLevel = _reviewState.dataset?.current_review_level || 'first_review';
      toast(`已完成${REVIEW_LEVEL_LABELS[currentLevel] || currentLevel}，进入${REVIEW_LEVEL_LABELS[result.current_review_level] || result.current_review_level}`, 'success');
      renderReviewDatasetPage(`#/review-dataset/${datasetId}`);
    } else {
      toast(`审核完成！状态: ${result.status === 'reviewed' ? '已通过' : '已退回'}`, 'success');
      navigate('#/review');
    }
  } catch (e) {
    toast(e.message, 'error');
  }
};

window.showApproveDatasetModal = function () {
  const { datasetId } = _reviewState;
  openModal(`
    <div class="modal-title">确认通过审核</div>
    <div style="margin-bottom:16px">
      <p>确定要通过此数据集的审核吗？</p>
      <p style="font-size:.85rem;color:var(--gray-500);margin-top:8px">
        审核通过后，数据集状态将变为"已审核通过"，标注员无法再修改。
      </p>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" onclick="closeModal()">取消</button>
      <button class="btn btn-success" onclick="approveDataset()">✓ 确认通过</button>
    </div>
  `);
};

window.showRejectDatasetModal = function () {
  const { datasetId, dataset } = _reviewState;
  const currentLevel = dataset?.current_review_level || 'first_review';
  
  openModal(`
    <div class="modal-title">退回修改</div>
    <div style="margin-bottom:16px">
      <div style="font-size:.85rem;font-weight:600;margin-bottom:8px">当前审核级别: ${REVIEW_LEVEL_LABELS[currentLevel] || currentLevel}</div>
    </div>
    <div class="form-group">
      <label>退回原因</label>
      <textarea id="reject-reason-input" rows="3" placeholder="请输入退回原因..."></textarea>
    </div>
    <div class="form-group">
      <label>错误类型（可多选）</label>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        ${Object.entries(ERROR_TYPE_LABELS).map(([key, label]) => `
          <label style="display:flex;align-items:center;gap:6px;cursor:pointer;padding:6px 8px;border-radius:4px;background:var(--gray-50)">
            <input type="checkbox" class="error-type-checkbox" value="${key}">
            <span style="font-size:.85rem">${label}</span>
          </label>
        `).join('')}
      </div>
    </div>
    <div class="form-group">
      <label>审核备注（可选）</label>
      <textarea id="review-comments-input" rows="2" placeholder="请输入其他审核备注..."></textarea>
    </div>
    <div style="font-size:.85rem;color:var(--gray-500);margin-bottom:16px">
      退回后，标注员可以修改标注内容并重新提交。
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" onclick="closeModal()">取消</button>
      <button class="btn btn-danger" onclick="rejectDataset()">✗ 确认退回</button>
    </div>
  `);
};

window.approveDataset = async function () {
  const { datasetId, dataset } = _reviewState;
  const hasMultiLevel = dataset?.required_review_levels && dataset.required_review_levels.length > 0;
  
  try {
    let result;
    if (hasMultiLevel) {
      result = await API.post(`/api/datasets/${datasetId}/multi-level-review-quick`, {
        approved: true,
        review_comments: '审核通过'
      });
    } else {
      result = await API.post(`/api/datasets/${datasetId}/review-quick?approved=true`);
    }
    closeModal();
    
    if (hasMultiLevel && result.current_review_level && !result.review_completed) {
      toast(`已通过${REVIEW_LEVEL_LABELS[dataset.current_review_level] || dataset.current_review_level}，进入${REVIEW_LEVEL_LABELS[result.current_review_level] || result.current_review_level}`, 'success');
      renderReviewDatasetPage(`#/review-dataset/${datasetId}`);
    } else {
      toast('数据集已审核通过', 'success');
      navigate('#/review');
    }
  } catch (e) {
    toast(e.message, 'error');
  }
};

window.rejectDataset = async function () {
  const { datasetId, dataset } = _reviewState;
  const hasMultiLevel = dataset?.required_review_levels && dataset.required_review_levels.length > 0;
  const rejectReason = document.getElementById('reject-reason-input')?.value?.trim() || '审核未通过';
  const reviewComments = document.getElementById('review-comments-input')?.value?.trim() || null;
  
  const errorTypes = [];
  document.querySelectorAll('.error-type-checkbox:checked').forEach(cb => {
    errorTypes.push(cb.value);
  });
  
  try {
    if (hasMultiLevel) {
      await API.post(`/api/datasets/${datasetId}/multi-level-review-quick`, {
        approved: false,
        reject_reason: rejectReason,
        error_types: errorTypes.length > 0 ? errorTypes : null,
        review_comments: reviewComments
      });
    } else {
      await API.post(`/api/datasets/${datasetId}/review-quick?approved=false&reject_reason=${encodeURIComponent(rejectReason)}`);
    }
    closeModal();
    toast('数据集已退回修改', 'error');
    navigate('#/review');
  } catch (e) {
    toast(e.message, 'error');
  }
};

window.completeItemReview = async function () {
  const { datasetId, reviewStats, dataset } = _reviewState;
  const hasMultiLevel = dataset?.required_review_levels && dataset.required_review_levels.length > 0;
  const currentLevel = dataset?.current_review_level || 'first_review';
  
  if (!confirm(`确认完成${REVIEW_LEVEL_LABELS[currentLevel] || currentLevel}？\n\n已通过: ${reviewStats?.approved_count || 0} 条\n已拒绝: ${reviewStats?.rejected_count || 0} 条\n\n如果有拒绝的数据，整个数据集将被退回修改。`)) {
    return;
  }
  
  try {
    let result;
    if (hasMultiLevel) {
      result = await API.post(`/api/datasets/${datasetId}/complete-multi-level-review`);
    } else {
      result = await API.post(`/api/datasets/${datasetId}/complete-item-review`);
    }
    
    if (hasMultiLevel && result.current_review_level && !result.review_completed) {
      toast(`已完成${REVIEW_LEVEL_LABELS[currentLevel] || currentLevel}，进入${REVIEW_LEVEL_LABELS[result.current_review_level] || result.current_review_level}`, 'success');
      renderReviewDatasetPage(`#/review-dataset/${datasetId}`);
    } else {
      toast(`审核完成！状态: ${result.status === 'reviewed' ? '已通过' : '已退回'}`, 'success');
      navigate('#/review');
    }
  } catch (e) {
    toast(e.message, 'error');
  }
};

/* =====================================================================
   PAGE: Projects (#/ or #/projects)
   ===================================================================== */
register('#/', renderProjectsPage);
register('#/projects', renderProjectsPage);

async function renderProjectsPage() {
  const main = document.getElementById('main-content');
  main.innerHTML = `<div class="spinner" style="margin:60px auto;display:block"></div>`;

  const projects = await API.get('/api/projects').catch(() => []);

  // Store projects for safe access from event handlers
  window._projectsCache = {};
  projects.forEach(p => { window._projectsCache[p.id] = p; });

  main.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:24px">
      <div>
        <h1 style="font-size:1.5rem;font-weight:700">我的项目</h1>
        <p style="color:var(--gray-500);font-size:.9rem;margin-top:4px">管理数据集生成与标注项目</p>
      </div>
      <button class="btn btn-primary" onclick="showCreateProjectModal()">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        新建项目
      </button>
    </div>

    ${projects.length === 0 ? `
      <div class="empty-state">
        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 12h6M12 9v6"/></svg>
        <p>还没有项目，点击右上角创建第一个项目</p>
      </div>
    ` : `
      <div class="grid grid-2" id="projects-grid">
        ${projects.map(p => renderProjectCard(p)).join('')}
      </div>
    `}
  `;

  // Attach event listeners after DOM is rendered (safe, no inline JSON)
  projects.forEach(p => {
    const editBtn = document.getElementById(`edit-btn-${p.id}`);
    const delBtn = document.getElementById(`del-btn-${p.id}`);
    if (editBtn) editBtn.addEventListener('click', (e) => { e.stopPropagation(); showEditProjectModal(p.id); });
    if (delBtn) delBtn.addEventListener('click', (e) => { e.stopPropagation(); deleteProject(p.id); });
    const card = document.getElementById(`proj-card-${p.id}`);
    if (card) card.addEventListener('click', () => navigate(`#/project/${p.id}`));
  });
}

function renderProjectCard(p) {
  return `
    <div class="card project-card" id="proj-card-${p.id}" style="cursor:pointer">
      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px">
        <div>
          <div style="font-size:1rem;font-weight:600;margin-bottom:6px">${escHtml(p.name)}</div>
          <span class="badge ${TASK_COLORS[p.task_type]}">${TASK_LABELS[p.task_type]}</span>
        </div>
        <div style="display:flex;gap:4px">
          <button class="btn btn-sm btn-secondary" id="edit-btn-${p.id}">编辑</button>
          <button class="btn btn-sm btn-danger-outline" id="del-btn-${p.id}">删除</button>
        </div>
      </div>
      ${p.description ? `<p style="font-size:.85rem;color:var(--gray-500);margin-top:10px">${escHtml(p.description)}</p>` : ''}
      <div class="stats-row">
        <span>🏷 ${p.labels.length} 个标签</span>
        <span>📅 ${fmtDate(p.created_at)}</span>
      </div>
    </div>
  `;
}

window.showCreateProjectModal = function () {
  const overlay = openModal(`
    <div class="modal-title">新建项目</div>
    <div class="form-group">
      <label>项目名称 *</label>
      <input type="text" id="cp-name" placeholder="输入项目名称">
    </div>
    <div class="form-group">
      <label>项目描述</label>
      <textarea id="cp-desc" placeholder="可选描述"></textarea>
    </div>
    <div class="form-group">
      <label>任务类型 *</label>
      <select id="cp-type">
        ${Object.entries(TASK_LABELS).map(([v,l]) => `<option value="${v}">${l}</option>`).join('')}
      </select>
    </div>
    <div class="form-group">
      <label>标签（按回车添加）</label>
      <div class="chips-input" id="cp-labels-chips"></div>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" onclick="closeModal()">取消</button>
      <button class="btn btn-primary" onclick="doCreateProject()">创建</button>
    </div>
  `);
  window._labelsChips = ChipsInput('cp-labels-chips');
};

window.doCreateProject = async function () {
  const name = document.getElementById('cp-name').value.trim();
  if (!name) { toast('请输入项目名称', 'error'); return; }
  const data = {
    name,
    description: document.getElementById('cp-desc').value.trim(),
    task_type: document.getElementById('cp-type').value,
    labels: window._labelsChips.getValues(),
  };
  try {
    await API.post('/api/projects', data);
    closeModal();
    toast('项目创建成功', 'success');
    renderProjectsPage();
  } catch (e) { toast(e.message, 'error'); }
};

window.showEditProjectModal = async function (id) {
  const project = await API.get(`/api/projects/${id}`).catch(() => null);
  if (!project) return;
  openModal(`
    <div class="modal-title">编辑项目</div>
    <div class="form-group">
      <label>项目名称</label>
      <input type="text" id="ep-name" value="${escHtml(project.name)}">
    </div>
    <div class="form-group">
      <label>项目描述</label>
      <textarea id="ep-desc">${escHtml(project.description)}</textarea>
    </div>
    <div class="form-group">
      <label>标签（按回车添加）</label>
      <div class="chips-input" id="ep-labels-chips"></div>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" onclick="closeModal()">取消</button>
      <button class="btn btn-primary" onclick="doEditProject(${id})">保存</button>
    </div>
  `);
  window._editLabelsChips = ChipsInput('ep-labels-chips', project.labels);
};

window.doEditProject = async function (id) {
  const name = document.getElementById('ep-name').value.trim();
  if (!name) { toast('请输入项目名称', 'error'); return; }
  try {
    await API.put(`/api/projects/${id}`, {
      name,
      description: document.getElementById('ep-desc').value.trim(),
      labels: window._editLabelsChips.getValues(),
    });
    closeModal();
    toast('保存成功', 'success');
    renderProjectsPage();
  } catch (e) { toast(e.message, 'error'); }
};

window.deleteProject = async function (id) {
  if (!confirm('确定要删除这个项目及其所有数据吗？')) return;
  try {
    await API.delete(`/api/projects/${id}`);
    toast('项目已删除', 'success');
    renderProjectsPage();
  } catch (e) { toast(e.message, 'error'); }
};

/* =====================================================================
   PAGE: Project Detail (#/project/:id)
   ===================================================================== */
register('#/project', renderProjectPage);

async function renderProjectPage(hash) {
  const projectId = parseInt(hash.split('/')[2]);
  const main = document.getElementById('main-content');
  main.innerHTML = `<div class="spinner" style="margin:60px auto;display:block"></div>`;

  const [project, datasets, stats] = await Promise.all([
    API.get(`/api/projects/${projectId}`).catch(() => null),
    API.get(`/api/datasets/project/${projectId}`).catch(() => []),
    API.get(`/api/projects/${projectId}/stats`).catch(() => null),
  ]);

  if (!project) { main.innerHTML = '<div class="empty-state"><p>项目不存在</p></div>'; return; }

  main.innerHTML = `
    <div class="breadcrumb">
      <a href="#/projects">项目</a>
      <span>›</span>
      <span>${escHtml(project.name)}</span>
    </div>

    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:20px">
      <div>
        <h1 style="font-size:1.4rem;font-weight:700">${escHtml(project.name)}</h1>
        <div style="display:flex;gap:10px;align-items:center;margin-top:6px">
          <span class="badge ${TASK_COLORS[project.task_type]}">${TASK_LABELS[project.task_type]}</span>
          ${project.description ? `<span style="color:var(--gray-500);font-size:.85rem">${escHtml(project.description)}</span>` : ''}
        </div>
      </div>
      <div style="display:flex;gap:8px">
        <button class="btn btn-secondary" onclick="showGenerateModal(${projectId},'${escHtml(project.task_type)}')">
          ⚡ 生成数据集
        </button>
        <button class="btn btn-primary" onclick="showCreateDatasetModal(${projectId})">
          + 新建数据集
        </button>
      </div>
    </div>

    ${stats ? `
    <div class="grid grid-4" style="margin-bottom:24px">
      <div class="stat-box">
        <div class="stat-num">${stats.total_items}</div>
        <div class="stat-label">总条目</div>
      </div>
      <div class="stat-box">
        <div class="stat-num" style="color:var(--gray-400)">${stats.pending}</div>
        <div class="stat-label">待标注</div>
      </div>
      <div class="stat-box">
        <div class="stat-num" style="color:var(--primary)">${stats.annotated}</div>
        <div class="stat-label">已标注</div>
      </div>
      <div class="stat-box">
        <div class="stat-num" style="color:var(--success)">${stats.reviewed}</div>
        <div class="stat-label">已审核</div>
      </div>
    </div>
    ${stats.total_items > 0 ? `
    <div class="card" style="margin-bottom:24px;padding:16px">
      <div style="display:flex;justify-content:space-between;font-size:.85rem;margin-bottom:6px">
        <span>标注进度</span><span>${stats.progress_pct}%</span>
      </div>
      <div class="progress-bar"><div class="progress-fill" style="width:${stats.progress_pct}%"></div></div>
    </div>
    ` : ''}
    ` : ''}

    <div class="card">
      <div class="card-header">
        <span class="card-title">数据集列表</span>
        <span style="color:var(--gray-400);font-size:.85rem">${datasets.length} 个数据集</span>
      </div>
      ${datasets.length === 0 ? `
        <div class="empty-state" style="padding:40px">
          <p>还没有数据集，点击"生成数据集"或"新建数据集"</p>
        </div>
      ` : `
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>名称</th>
                <th>描述</th>
                <th>条目数</th>
                <th>创建时间</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              ${datasets.map(d => `
                <tr>
                  <td><a href="#/dataset/${d.id}" style="color:var(--primary);text-decoration:none;font-weight:500">${escHtml(d.name)}</a></td>
                  <td style="color:var(--gray-500)">${escHtml(d.description || '-')}</td>
                  <td><span class="badge badge-gray">${d.item_count}</span></td>
                  <td style="color:var(--gray-500)">${fmtDate(d.created_at)}</td>
                  <td>
                    <div style="display:flex;gap:6px">
                      <button class="btn btn-sm btn-primary" onclick="navigate('#/annotate/${d.id}')">标注</button>
                      <button class="btn btn-sm btn-secondary" onclick="exportDataset(${d.id},'${escHtml(d.name)}')">导出</button>
                      <button class="btn btn-sm btn-danger-outline" onclick="deleteDataset(${d.id},${projectId})">删除</button>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `}
    </div>

    ${project.labels.length > 0 ? `
    <div class="card" style="margin-top:20px">
      <div class="card-header"><span class="card-title">标签集</span></div>
      <div class="label-grid">
        ${project.labels.map(l => `<span class="badge badge-primary">${escHtml(l)}</span>`).join('')}
      </div>
    </div>
    ` : ''}
  `;
}

window.showCreateDatasetModal = function (projectId) {
  openModal(`
    <div class="modal-title">新建数据集</div>
    <div class="form-group">
      <label>数据集名称 *</label>
      <input type="text" id="ds-name" placeholder="例如：训练集-v1">
    </div>
    <div class="form-group">
      <label>描述</label>
      <textarea id="ds-desc" placeholder="可选描述"></textarea>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" onclick="closeModal()">取消</button>
      <button class="btn btn-primary" onclick="doCreateDataset(${projectId})">创建</button>
    </div>
  `);
};

window.doCreateDataset = async function (projectId) {
  const name = document.getElementById('ds-name').value.trim();
  if (!name) { toast('请输入数据集名称', 'error'); return; }
  try {
    await API.post(`/api/datasets/project/${projectId}`, {
      name,
      description: document.getElementById('ds-desc').value.trim(),
    });
    closeModal();
    toast('数据集创建成功', 'success');
    renderProjectPage(`#/project/${projectId}`);
  } catch (e) { toast(e.message, 'error'); }
};

window.showGenerateModal = function (projectId, taskType) {
  openModal(`
    <div class="modal-title">⚡ 生成数据集</div>
    <div class="form-group">
      <label>数据集名称 *</label>
      <input type="text" id="gen-name">
    </div>
    <div class="form-group">
      <label>生成数量</label>
      <input type="number" id="gen-count" value="20" min="1" max="500">
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" onclick="closeModal()">取消</button>
      <button class="btn btn-primary" id="gen-btn" onclick="doGenerate(${projectId})">开始生成</button>
    </div>
  `);
  // Set default name safely via DOM (avoid embedding dynamic content in HTML string)
  const genNameInput = document.getElementById('gen-name');
  if (genNameInput) genNameInput.value = `自动生成-${new Date().toLocaleDateString('zh-CN')}`;
};

window.doGenerate = async function (projectId) {
  const name = document.getElementById('gen-name').value.trim();
  const count = parseInt(document.getElementById('gen-count').value) || 10;
  if (!name) { toast('请输入数据集名称', 'error'); return; }
  const btn = document.getElementById('gen-btn');
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span> 生成中...';
  try {
    const res = await API.post('/api/generate', { project_id: projectId, dataset_name: name, count });
    closeModal();
    toast(`成功生成 ${res.generated} 条数据`, 'success');
    renderProjectPage(`#/project/${projectId}`);
  } catch (e) { toast(e.message, 'error'); btn.disabled = false; btn.textContent = '开始生成'; }
};

window.deleteDataset = async function (datasetId, projectId) {
  if (!confirm('确定要删除该数据集及所有标注数据吗？')) return;
  try {
    await API.delete(`/api/datasets/${datasetId}`);
    toast('数据集已删除', 'success');
    renderProjectPage(`#/project/${projectId}`);
  } catch (e) { toast(e.message, 'error'); }
};

window.exportDataset = async function (datasetId, name) {
  try {
    const res = await API.get(`/api/datasets/${datasetId}/export?fmt=json`);
    const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = res.filename || `${name}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast('导出成功', 'success');
  } catch (e) { toast(e.message, 'error'); }
};

/* =====================================================================
   PAGE: Dataset Detail / Item List (#/dataset/:id)
   ===================================================================== */
register('#/dataset', renderDatasetPage);

async function renderDatasetPage(hash) {
  const datasetId = parseInt(hash.split('/')[2]);
  const main = document.getElementById('main-content');
  main.innerHTML = `<div class="spinner" style="margin:60px auto;display:block"></div>`;

  const [ds, items] = await Promise.all([
    API.get(`/api/datasets/${datasetId}`).catch(() => null),
    API.get(`/api/datasets/${datasetId}/items?page=1&page_size=50`).catch(() => []),
  ]);

  if (!ds) { main.innerHTML = '<div class="empty-state"><p>数据集不存在</p></div>'; return; }

  main.innerHTML = `
    <div class="breadcrumb">
      <a href="#/projects">项目</a>
      <span>›</span>
      <a href="#/project/${ds.project_id}">项目详情</a>
      <span>›</span>
      <span>${escHtml(ds.name)}</span>
    </div>

    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:20px">
      <h1 style="font-size:1.3rem;font-weight:700">${escHtml(ds.name)}</h1>
      <div style="display:flex;gap:8px">
        <button class="btn btn-primary" onclick="navigate('#/annotate/${datasetId}')">开始标注</button>
        <button class="btn btn-secondary" onclick="exportDataset(${datasetId},'${escHtml(ds.name)}')">导出</button>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <span class="card-title">数据条目 (${items.length})</span>
      </div>
      ${items.length === 0 ? `<div class="empty-state" style="padding:40px"><p>暂无数据</p></div>` : `
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>内容摘要</th>
                <th>状态</th>
                <th>标注人</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              ${items.map((item, i) => {
                const isPending = item.status === 'pending';
                const isAnnotated = item.status === 'annotated';
                const isSubmitted = item.status === 'submitted' || item.status === 'reviewed';
                const isRejected = item.status === 'rejected';
                
                let buttonHtml = '';
                if (isPending) {
                  buttonHtml = `<button class="btn btn-sm btn-primary" onclick="navigate('#/annotate/${datasetId}/${item.id}')">标注</button>`;
                } else if (isAnnotated || isRejected) {
                  buttonHtml = `<button class="btn btn-sm btn-warning" onclick="navigate('#/annotate/${datasetId}/${item.id}')">修改</button>`;
                } else if (isSubmitted) {
                  buttonHtml = `<button class="btn btn-sm btn-secondary" disabled style="opacity:.6;cursor:not-allowed">已提交审核</button>`;
                }
                
                return `
                <tr>
                  <td style="color:var(--gray-400)">${item.id}</td>
                  <td style="max-width:360px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">
                    ${escHtml(itemSummary(item.content))}
                  </td>
                  <td><span class="badge ${STATUS_BADGE[item.status]}">${STATUS_LABELS[item.status]}</span></td>
                  <td style="color:var(--gray-500)">${item.annotator || '-'}</td>
                  <td>
                    ${buttonHtml}
                  </td>
                </tr>
              `}).join('')}
            </tbody>
          </table>
        </div>
      `}
    </div>
  `;
}

/* =====================================================================
   PAGE: Annotation (#/annotate/:datasetId or #/annotate/:datasetId/:itemId)
   ===================================================================== */
register('#/annotate', renderAnnotatePage);

const ANNOTATION_WORKFLOWS = {
  text_classification: {
    name: '文本分类标注',
    steps: [
      { id: 'content', name: '查看文本', description: '仔细阅读需要分类的文本内容', required: true },
      { id: 'select_label', name: '选择标签', description: '根据文本内容选择合适的分类标签', required: true },
      { id: 'review', name: '确认标注', description: '检查标注是否正确，然后保存', required: true },
    ]
  },
  ner: {
    name: '命名实体识别标注',
    steps: [
      { id: 'content', name: '查看文本', description: '仔细阅读需要标注的文本内容', required: true },
      { id: 'select_entities', name: '标注实体', description: '选中文本中的实体并选择对应的实体类型', required: true },
      { id: 'review', name: '确认标注', description: '检查所有实体是否正确标注', required: true },
    ]
  },
  qa: {
    name: '问答标注',
    steps: [
      { id: 'context', name: '阅读上下文', description: '仔细阅读提供的上下文信息', required: true },
      { id: 'question', name: '理解问题', description: '明确需要回答的问题', required: true },
      { id: 'answer', name: '填写答案', description: '根据上下文内容填写准确的答案', required: true },
      { id: 'review', name: '确认标注', description: '检查答案是否准确完整', required: true },
    ]
  },
  instruction_tuning: {
    name: '指令微调标注',
    steps: [
      { id: 'instruction', name: '理解指令', description: '仔细阅读需要执行的指令', required: true },
      { id: 'input', name: '查看输入', description: '查看提供的输入内容（如有）', required: false },
      { id: 'output', name: '填写输出', description: '根据指令填写期望的模型输出', required: true },
      { id: 'review', name: '确认标注', description: '检查输出是否符合指令要求', required: true },
    ]
  },
  text_generation: {
    name: '文本生成标注',
    steps: [
      { id: 'prompt', name: '理解提示词', description: '仔细阅读生成提示词', required: true },
      { id: 'output', name: '填写生成内容', description: '根据提示词填写期望的生成文本', required: true },
      { id: 'review', name: '确认标注', description: '检查生成内容是否符合要求', required: true },
    ]
  },
  event_annotation: {
    name: '事件属性标注',
    steps: [
      { id: 'basic', name: '基本信息', description: '填写事件的基本信息（标题、摘要等）', required: true },
      { id: 'time', name: '时间属性', description: '填写事件发生的时间信息', required: false },
      { id: 'location', name: '地点属性', description: '填写事件发生的地点信息', required: false },
      { id: 'participant', name: '参与者', description: '填写事件的参与者信息', required: false },
      { id: 'type', name: '事件类型', description: '选择事件的类型和严重程度', required: true },
      { id: 'other', name: '其他属性', description: '填写因果关系、情感倾向等其他属性', required: false },
      { id: 'review', name: '确认标注', description: '检查所有属性是否填写完整', required: true },
    ]
  }
};

function isAnnotationComplete(taskType, item, currentState) {
  const status = item.status;
  if (status === 'annotated' || status === 'submitted' || status === 'reviewed') {
    return true;
  }

  switch (taskType) {
    case 'text_classification':
      if (item.annotation?.label) {
        return true;
      }
      return currentState && currentState.selectedLabel !== undefined && currentState.selectedLabel !== null;
    
    case 'ner':
      if (item.annotation?.entities && item.annotation.entities.length > 0) {
        return true;
      }
      return currentState && currentState.nerEntities && currentState.nerEntities.length > 0;
    
    case 'qa':
      if (item.annotation?.answer && item.annotation.answer.trim().length > 0) {
        return true;
      }
      const qaAnswer = document.getElementById('qa-answer')?.value?.trim();
      return qaAnswer && qaAnswer.length > 0;
    
    case 'instruction_tuning':
      if (item.annotation?.output && item.annotation.output.trim().length > 0) {
        return true;
      }
      const instOutput = document.getElementById('inst-output')?.value?.trim();
      return instOutput && instOutput.length > 0;
    
    case 'text_generation':
      if (item.annotation?.output && item.annotation.output.trim().length > 0) {
        return true;
      }
      const genOutput = document.getElementById('gen-output')?.value?.trim();
      return genOutput && genOutput.length > 0;
    
    case 'event_annotation':
      if (item.event_annotation) {
        const existing = item.event_annotation;
        const basicInfo = existing.basic_info || {};
        const eventTypeInfo = existing.event_type_info || {};
        const hasBasicRequired = basicInfo.event_title && basicInfo.event_title.trim().length > 0;
        const hasEventType = eventTypeInfo.main_event_type && eventTypeInfo.main_event_type.trim().length > 0;
        if (hasBasicRequired || hasEventType) {
          return true;
        }
      }
      
      if (!currentState || !currentState.data) return false;
      const data = currentState.data;
      const basicInfo = data.basic_info || {};
      const eventTypeInfo = data.event_type_info || {};
      const hasBasicRequired = basicInfo.event_title && basicInfo.event_title.trim().length > 0;
      const hasEventType = eventTypeInfo.main_event_type && eventTypeInfo.main_event_type.trim().length > 0;
      return hasBasicRequired || hasEventType;
    
    default:
      return false;
  }
}

function getCurrentAnnotationState(taskType) {
  switch (taskType) {
    case 'text_classification':
      return { selectedLabel: window._selectedLabel };
    
    case 'ner':
      return { nerEntities: window._nerEntities };
    
    case 'event_annotation':
      return { data: _eventAnnotationState?.data };
    
    default:
      return {};
  }
}

function renderWorkflowIndicator(taskType, item) {
  const workflow = ANNOTATION_WORKFLOWS[taskType];
  if (!workflow) return '';

  const currentState = getCurrentAnnotationState(taskType);
  const isComplete = isAnnotationComplete(taskType, item, currentState);

  let completedSteps = new Set();
  
  if (isComplete) {
    workflow.steps.forEach((step, idx) => completedSteps.add(idx));
  } else {
    switch (taskType) {
      case 'text_classification':
        completedSteps.add(0);
        if (currentState.selectedLabel) {
          completedSteps.add(1);
        }
        break;
      
      case 'ner':
        completedSteps.add(0);
        if (currentState.nerEntities && currentState.nerEntities.length > 0) {
          completedSteps.add(1);
        }
        break;
      
      case 'qa':
        completedSteps.add(0);
        completedSteps.add(1);
        const qaAnswer = document.getElementById('qa-answer')?.value?.trim();
        if (qaAnswer && qaAnswer.length > 0) {
          completedSteps.add(2);
        }
        break;
      
      case 'instruction_tuning':
        completedSteps.add(0);
        const instInput = _annotateState?.items?.[_annotateState.currentIndex]?.content?.input;
        if (instInput) completedSteps.add(1);
        else completedSteps.add(1);
        const instOutput = document.getElementById('inst-output')?.value?.trim();
        if (instOutput && instOutput.length > 0) {
          completedSteps.add(2);
        }
        break;
      
      case 'text_generation':
        completedSteps.add(0);
        const genOutput = document.getElementById('gen-output')?.value?.trim();
        if (genOutput && genOutput.length > 0) {
          completedSteps.add(1);
        }
        break;
      
      case 'event_annotation':
        const data = _eventAnnotationState?.data || {};
        const basicInfo = data.basic_info || {};
        if (basicInfo.event_title) completedSteps.add(0);
        else completedSteps.add(0);
        
        const timeInfo = data.time_info || {};
        if (Object.keys(timeInfo).length > 0) completedSteps.add(1);
        
        const locationInfo = data.location_info || {};
        if (Object.keys(locationInfo).length > 0) completedSteps.add(2);
        
        const participantInfo = data.participant_info || {};
        if (Object.keys(participantInfo).length > 0) completedSteps.add(3);
        
        const eventTypeInfo = data.event_type_info || {};
        if (eventTypeInfo.main_event_type) completedSteps.add(4);
        
        const otherInfo = {
          ...data.causality_info,
          ...data.sentiment_info,
          ...data.source_info,
          ...data.timeline_info,
          ...data.context_info
        };
        if (Object.keys(otherInfo).length > 0) completedSteps.add(5);
        break;
    }
  }

  let currentStep = workflow.steps.length - 1;
  for (let i = 0; i < workflow.steps.length; i++) {
    if (!completedSteps.has(i)) {
      currentStep = i;
      break;
    }
  }

  let stepsHtml = workflow.steps.map((step, idx) => {
    const isCompleted = completedSteps.has(idx);
    const isCurrent = idx === currentStep;
    const stepClass = isCompleted ? 'step-completed' : isCurrent ? 'step-current' : 'step-pending';
    const requiredMark = step.required ? '<span style="color:var(--danger);margin-left:2px">*</span>' : '';

    return `
      <div class="workflow-step ${stepClass}" data-step="${idx}">
        <div class="step-icon">
          ${isCompleted ? '✓' : idx + 1}
        </div>
        <div class="step-content">
          <div class="step-name">${step.name}${requiredMark}</div>
          <div class="step-desc">${step.description}</div>
        </div>
      </div>
    `;
  }).join('');

  const statusClass = isComplete ? 'status-complete' : 'status-incomplete';
  const statusText = isComplete ? '✓ 标注完成' : '○ 标注进行中';

  return `
    <div class="workflow-indicator card" style="margin-bottom:16px">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
        <div style="font-weight:600;color:var(--gray-700)">📋 ${workflow.name}</div>
        <div class="workflow-status ${statusClass}">${statusText}</div>
      </div>
      <div class="workflow-steps">
        ${stepsHtml}
      </div>
    </div>
  `;
}

let _annotateState = {
  datasetId: null,
  items: [],
  currentIndex: 0,
  project: null,
  isEditing: false,
};

async function renderAnnotatePage(hash) {
  const parts = hash.split('/');
  const datasetId = parseInt(parts[2]);
  const itemId = parts[3] ? parseInt(parts[3]) : null;
  const main = document.getElementById('main-content');
  main.innerHTML = `<div class="spinner" style="margin:60px auto;display:block"></div>`;

  const [ds, items] = await Promise.all([
    API.get(`/api/datasets/${datasetId}`).catch(() => null),
    API.get(`/api/datasets/${datasetId}/items?page_size=200`).catch(() => []),
  ]);

  if (!ds) { main.innerHTML = '<div class="empty-state"><p>数据集不存在</p></div>'; return; }

  const project = await API.get(`/api/projects/${ds.project_id}`).catch(() => null);
  if (!project) { main.innerHTML = '<div class="empty-state"><p>项目不存在</p></div>'; return; }

  const currentItem = itemId ? items.find(i => i.id === itemId) : items[0];
  const itemStatus = currentItem?.status || 'pending';
  const isAnnotatedOrRejected = itemStatus === 'annotated' || itemStatus === 'rejected';
  
  _annotateState = {
    datasetId,
    items,
    currentIndex: itemId ? items.findIndex(i => i.id === itemId) : 0,
    project,
    dataset: ds,
    isEditing: false,
  };
  if (_annotateState.currentIndex < 0) _annotateState.currentIndex = 0;

  renderAnnotateUI(main);
}

function renderAnnotateUI(main) {
  const { items, currentIndex, project, dataset, datasetId, isEditing } = _annotateState;

  if (items.length === 0) {
    main.innerHTML = `
      <div class="breadcrumb">
        <a href="#/projects">项目</a><span>›</span>
        <a href="#/project/${project.id}">${escHtml(project.name)}</a><span>›</span>
        <a href="#/dataset/${datasetId}">${escHtml(dataset.name)}</a><span>›</span>
        <span>标注</span>
      </div>
      <div class="empty-state"><p>数据集为空，请先生成或导入数据</p></div>
    `;
    return;
  }

  const item = items[currentIndex];
  const itemStatus = item.status || 'pending';
  const isItemPending = itemStatus === 'pending';
  const isItemAnnotated = itemStatus === 'annotated';
  const isItemRejected = itemStatus === 'rejected';
  const isItemSubmitted = itemStatus === 'submitted' || itemStatus === 'reviewed';
  
  const canEditItem = isItemPending || isEditing;
  const showReAnnotateButton = (isItemAnnotated || isItemRejected) && !isEditing;
  const isLocked = !canEditItem && !isItemSubmitted;

  const pending = items.filter(i => i.status === 'pending').length;
  const annotated = items.filter(i => i.status === 'annotated').length;
  const submitted = items.filter(i => i.status === 'submitted').length;
  const reviewed = items.filter(i => i.status === 'reviewed').length;
  const currentState = getCurrentAnnotationState(project.task_type);
  const isComplete = isAnnotationComplete(project.task_type, item, currentState);

  const canGoNext = isComplete || currentIndex === items.length - 1;
  
  const datasetStatus = dataset.status || 'draft';
  const isDatasetSubmitted = datasetStatus === 'submitted' || datasetStatus === 'reviewed';
  const isDatasetRejected = datasetStatus === 'rejected';
  const canSubmitDataset = pending === 0 && datasetStatus === 'draft';
  const canResubmitDataset = pending === 0 && isDatasetRejected;

  main.innerHTML = `
    <div class="breadcrumb">
      <a href="#/projects">项目</a><span>›</span>
      <a href="#/project/${project.id}">${escHtml(project.name)}</a><span>›</span>
      <a href="#/dataset/${datasetId}">${escHtml(dataset.name)}</a><span>›</span>
      <span>标注</span>
    </div>

    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px">
      <div>
        <h2 style="font-size:1.1rem;font-weight:600">${escHtml(dataset.name)} — 标注</h2>
        <p style="font-size:.85rem;color:var(--gray-500);margin-top:2px">
          ${currentIndex+1} / ${items.length} &nbsp;|&nbsp; 
          待标注: ${pending} &nbsp;|&nbsp; 
          已标注: ${annotated} &nbsp;|&nbsp; 
          已提交: ${submitted} &nbsp;|&nbsp; 
          已审核: ${reviewed}
        </p>
      </div>
      <div style="display:flex;gap:8px">
        <button class="btn btn-secondary btn-sm" onclick="annotateNav(-1)" ${currentIndex===0?'disabled':''}>◀ 上一条</button>
        <button class="btn btn-secondary btn-sm ${!canGoNext ? 'btn-disabled' : ''}" 
                onclick="annotateNav(1)" 
                ${!canGoNext ? 'disabled' : ''}>
          下一条 ▶
        </button>
      </div>
    </div>

    <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px">
      <div style="flex:1">
        <div class="progress-bar">
          <div class="progress-fill" style="width:${Math.round((items.filter(i=>i.status!=='pending').length/items.length)*100)}%"></div>
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:8px">
        <span class="badge ${datasetStatus === 'draft' ? 'badge-info' : 
                              datasetStatus === 'submitted' ? 'badge-warning' : 
                              datasetStatus === 'reviewed' ? 'badge-success' : 'badge-danger'}">
          ${datasetStatus === 'draft' ? '📝 草稿' : 
            datasetStatus === 'submitted' ? '📤 已提交审核' : 
            datasetStatus === 'reviewed' ? '✓ 已审核通过' : '✗ 已退回'}
        </span>
      </div>
    </div>

    ${isDatasetRejected && dataset.reject_reason ? `
    <div style="padding:12px;background:var(--danger-light);border-radius:6px;font-size:.9rem;color:var(--danger);margin-bottom:12px">
      <strong>⚠ 审核退回：</strong>${escHtml(dataset.reject_reason)}
    </div>
    ` : ''}

    ${canSubmitDataset ? `
    <div style="margin-bottom:12px;padding:14px;background:var(--success-light);border-radius:6px;display:flex;align-items:center;justify-content:space-between">
      <div style="font-size:.9rem;color:var(--success)">
        <strong>✓ 所有数据已标注完成</strong> — 可以提交给审核员审核
      </div>
      <button class="btn btn-success btn-sm" onclick="submitDatasetForReview()">📤 提交审核</button>
    </div>
    ` : ''}

    ${canResubmitDataset ? `
    <div style="margin-bottom:12px;padding:14px;background:var(--warning-light);border-radius:6px;display:flex;align-items:center;justify-content:space-between">
      <div style="font-size:.9rem;color:var(--warning)">
        <strong>⚠ 数据集已被退回</strong> — 修改后可以重新提交审核
      </div>
      <button class="btn btn-warning btn-sm" onclick="resubmitDatasetForReview()">📤 重新提交</button>
    </div>
    ` : ''}

    ${isDatasetSubmitted && !isDatasetRejected ? `
    <div style="margin-bottom:12px;padding:14px;background:var(--info-light);border-radius:6px">
      <div style="font-size:.9rem;color:var(--info)">
        <strong>🔒 此数据集已提交审核</strong> — 您无法再修改标注内容。
        ${dataset.submitted_at ? `提交时间：${new Date(dataset.submitted_at).toLocaleString()}` : ''}
      </div>
    </div>
    ` : ''}

    ${showReAnnotateButton ? `
    <div style="margin-bottom:12px;padding:14px;background:var(--warning-light);border-radius:6px;display:flex;align-items:center;justify-content:space-between">
      <div style="font-size:.9rem;color:var(--warning)">
        <strong>📋 此数据已${isItemAnnotated ? '标注完成' : '被拒绝'}</strong> — 如需修改请点击"重新标注"
      </div>
      <button class="btn btn-warning btn-sm" onclick="startReAnnotate()">✏️ 重新标注</button>
    </div>
    ` : ''}

    ${isEditing ? `
    <div style="margin-bottom:12px;padding:14px;background:var(--primary-light);border-radius:6px;display:flex;align-items:center;justify-content:space-between">
      <div style="font-size:.9rem;color:var(--primary)">
        <strong>✏️ 正在编辑模式</strong> — 您可以修改标注内容，修改完成后点击"保存标注"
      </div>
      <button class="btn btn-secondary btn-sm" onclick="cancelReAnnotate()">取消编辑</button>
    </div>
    ` : ''}

    <div id="workflow-container"></div>

    <div id="annotate-body"></div>
  `;

  const workflowContainer = document.getElementById('workflow-container');
  if (workflowContainer) {
    workflowContainer.innerHTML = renderWorkflowIndicator(project.task_type, item);
  }

  const isAnnotationLocked = !isEditing && (isItemAnnotated || isItemSubmitted);
  renderAnnotateBody(item, project, isAnnotationLocked);
}

window.startReAnnotate = function () {
  _annotateState.isEditing = true;
  renderAnnotateUI(document.getElementById('main-content'));
};

window.cancelReAnnotate = function () {
  _annotateState.isEditing = false;
  renderAnnotateUI(document.getElementById('main-content'));
};

window.submitDatasetForReview = async function () {
  const confirmed = confirm('确定要将此数据集提交给审核员审核吗？\n提交后您将无法再修改标注内容。');
  if (!confirmed) return;
  
  try {
    await API.post(`/api/datasets/${_annotateState.datasetId}/submit-for-review`);
    _annotateState.dataset.status = 'submitted';
    showSubmitSuccessModal();
  } catch (e) {
    toast(e.message, 'error');
  }
};

window.resubmitDatasetForReview = async function () {
  const confirmed = confirm('确定要重新提交此数据集给审核员审核吗？');
  if (!confirmed) return;
  
  try {
    await API.post(`/api/datasets/${_annotateState.datasetId}/resubmit`);
    _annotateState.dataset.status = 'submitted';
    _annotateState.dataset.reject_reason = null;
    showSubmitSuccessModal();
  } catch (e) {
    toast(e.message, 'error');
  }
};

function showSubmitSuccessModal() {
  const { dataset, project } = _annotateState;
  openModal(`
    <div style="text-align:center;padding:20px">
      <div style="font-size:48px;margin-bottom:16px">🎉</div>
      <div class="modal-title" style="margin-bottom:12px">标注完成！</div>
      <p style="color:var(--gray-500);margin-bottom:20px">
        数据集 <strong>"${escHtml(dataset.name)}"</strong> 已成功提交审核。
      </p>
      <div style="display:flex;gap:12px;justify-content:center">
        <button class="btn btn-secondary" onclick="closeModalAndStay()">继续查看</button>
        <button class="btn btn-primary" onclick="closeModalAndGoHome()">返回标注首页</button>
      </div>
    </div>
  `);
}

window.closeModalAndStay = function () {
  closeModal();
  renderAnnotateUI(document.getElementById('main-content'));
};

window.closeModalAndGoHome = function () {
  closeModal();
  navigate('#/projects');
};

function renderAnnotateBody(item, project, isLocked = false) {
  const body = document.getElementById('annotate-body');
  const taskType = project.task_type;
  const dataset = _annotateState.dataset;
  const datasetStatus = dataset?.status || 'draft';
  const isDatasetSubmitted = datasetStatus === 'submitted' || datasetStatus === 'reviewed';

  if (taskType === 'text_classification') {
    renderClassificationAnnotation(body, item, project.labels, isDatasetSubmitted, isLocked);
  } else if (taskType === 'ner') {
    renderNERAnnotation(body, item, project.labels, isDatasetSubmitted, isLocked);
  } else if (taskType === 'qa') {
    renderQAAnnotation(body, item, isDatasetSubmitted, isLocked);
  } else if (taskType === 'instruction_tuning') {
    renderInstructionAnnotation(body, item, isDatasetSubmitted, isLocked);
  } else if (taskType === 'event_annotation') {
    renderEventAnnotation(body, item, project, isDatasetSubmitted, isLocked);
  } else {
    renderTextGenerationAnnotation(body, item, isDatasetSubmitted, isLocked);
  }
}

/* ----- Text Classification ----- */
function renderClassificationAnnotation(body, item, labels, isDatasetSubmitted = false, isLocked = false) {
  const current = item.annotation?.label || null;
  const isAnnotator = window.isAnnotator();
  const isReviewer = window.isReviewer();
  const isAdmin = window.isAdmin();
  const isItemSubmitted = item.status === 'submitted' || item.status === 'reviewed' || item.status === 'rejected';
  const isSubmitted = isDatasetSubmitted || isItemSubmitted;
  const canAnnotate = isAnnotator && !isSubmitted && !isLocked;
  const canReview = isReviewer && isSubmitted;
  
  body.innerHTML = `
    <div class="annotation-layout">
      <div>
        <div class="card" style="margin-bottom:16px">
          <div style="font-size:.8rem;color:var(--gray-500);margin-bottom:8px;font-weight:600">文本内容</div>
          <div class="annotation-content-card">${escHtml(item.content.text || JSON.stringify(item.content))}</div>
          ${item.content.hint ? `<div style="font-size:.8rem;color:var(--gray-400);margin-top:8px">提示：${escHtml(item.content.hint)}</div>` : ''}
        </div>
        <div class="card">
          <div style="font-size:.85rem;font-weight:600;margin-bottom:12px">选择标签</div>
          <div class="label-grid" id="label-grid">
            ${labels.map(l => `
              <button class="label-btn ${current===l?'selected':''}" 
                      onclick="${canAnnotate ? `selectLabel('${escHtml(l)}')` : ''}"
                      ${!canAnnotate ? 'disabled style="opacity:.6;cursor:not-allowed"' : ''}>
                ${escHtml(l)}
              </button>
            `).join('')}
          </div>
        </div>
      </div>
      <div>
        <div class="card" style="margin-bottom:16px">
          <div style="font-size:.85rem;font-weight:600;margin-bottom:12px">标注信息</div>
          <div class="form-group">
            <label>当前状态</label>
            <span class="badge ${STATUS_BADGE[item.status]}">${STATUS_LABELS[item.status]}</span>
          </div>
          <div class="form-group">
            <label>选中标签</label>
            <div id="selected-label" style="font-size:1rem;font-weight:600;color:var(--primary);min-height:24px">
              ${current || '未选择'}
            </div>
          </div>
          <div class="form-group">
            <label>标注人</label>
            <input type="text" id="annotator" placeholder="你的名字" value="${item.annotator || ''}"
                   ${!canAnnotate ? 'disabled style="opacity:.6;cursor:not-allowed"' : ''}>
          </div>
          <div class="form-group">
            <label>备注（可选）</label>
            <textarea id="annotation-note" placeholder="可选备注"
                      ${!canAnnotate ? 'disabled style="opacity:.6;cursor:not-allowed"' : ''}>${item.annotation?.note || ''}</textarea>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px">
          ${canAnnotate ? `
          <button class="btn btn-primary" onclick="submitAnnotation('classification')">✓ 保存标注</button>
          ` : ''}
          ${item.status==='annotated' && canAnnotate ? `
          <button class="btn btn-warning" onclick="submitItemForReview()">📤 提交审核</button>
          ` : ``}
          ${canReview ? `
          <div style="display:flex;gap:8px">
            <button class="btn btn-success" style="flex:1" onclick="reviewItem(true)">✓ 通过</button>
            <button class="btn btn-danger" style="flex:1" onclick="reviewItem(false)">✗ 拒绝</button>
          </div>
          ` : ``}
          ${!canAnnotate && !canReview && isSubmitted ? `
          <div style="padding:12px;background:var(--info-light);border-radius:6px;font-size:.9rem;color:var(--info)">
            此数据已${isDatasetSubmitted ? '提交审核' : item.status === 'submitted' ? '提交审核' : item.status === 'reviewed' ? '审核通过' : '已拒绝'}，您无权修改。
          </div>
          ` : ''}
        </div>
      </div>
    </div>
  `;
  window._selectedLabel = current;
}

function updateWorkflowDisplay() {
  const { items, currentIndex, project } = _annotateState;
  if (!items || !project) return;
  
  const item = items[currentIndex];
  const currentState = getCurrentAnnotationState(project.task_type);
  const isComplete = isAnnotationComplete(project.task_type, item, currentState);
  
  const workflowContainer = document.getElementById('workflow-container');
  if (workflowContainer) {
    workflowContainer.innerHTML = renderWorkflowIndicator(project.task_type, item);
  }
  
  const nextBtn = document.querySelector('button[onclick="annotateNav(1)"]');
  if (nextBtn) {
    const canGoNext = isComplete || currentIndex >= items.length - 1;
    if (canGoNext) {
      nextBtn.disabled = false;
      nextBtn.classList.remove('btn-disabled');
    } else {
      nextBtn.disabled = true;
      nextBtn.classList.add('btn-disabled');
    }
  }
}

window.selectLabel = function (label) {
  window._selectedLabel = label;
  document.getElementById('selected-label').textContent = label;
  document.querySelectorAll('.label-btn').forEach(btn => {
    btn.classList.toggle('selected', btn.textContent === label);
  });
  updateWorkflowDisplay();
};

/* ----- QA Annotation ----- */
function renderQAAnnotation(body, item, isDatasetSubmitted = false, isLocked = false) {
  const ans = item.annotation?.answer || '';
  const isAnnotator = window.isAnnotator();
  const isReviewer = window.isReviewer();
  const isAdmin = window.isAdmin();
  const isItemSubmitted = item.status === 'submitted' || item.status === 'reviewed' || item.status === 'rejected';
  const isSubmitted = isDatasetSubmitted || isItemSubmitted;
  const canAnnotate = isAnnotator && !isSubmitted && !isLocked;
  const canReview = isReviewer && isSubmitted;
  
  body.innerHTML = `
    <div class="annotation-layout">
      <div>
        <div class="card" style="margin-bottom:16px">
          <div style="font-size:.8rem;color:var(--gray-500);margin-bottom:8px;font-weight:600">上下文</div>
          <div class="annotation-content-card">${escHtml(item.content.context || '')}</div>
        </div>
        <div class="card">
          <div style="font-size:.8rem;color:var(--gray-500);margin-bottom:8px;font-weight:600">问题</div>
          <div class="annotation-content-card" style="background:var(--warning-light)">${escHtml(item.content.question || '')}</div>
        </div>
      </div>
      <div>
        <div class="card" style="margin-bottom:16px">
          <div style="font-size:.85rem;font-weight:600;margin-bottom:12px">填写答案</div>
          <div class="form-group">
            <label>答案</label>
            <textarea id="qa-answer" rows="4" placeholder="请根据上下文填写答案"
                      ${!canAnnotate ? 'disabled style="opacity:.6;cursor:not-allowed"' : ''}>${ans}</textarea>
          </div>
          <div class="form-group">
            <label>标注人</label>
            <input type="text" id="annotator" placeholder="你的名字" value="${item.annotator || ''}"
                   ${!canAnnotate ? 'disabled style="opacity:.6;cursor:not-allowed"' : ''}>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px">
          ${canAnnotate ? `
          <button class="btn btn-primary" onclick="submitAnnotation('qa')">✓ 保存标注</button>
          ` : ''}
          ${canReview ? `
          <div style="display:flex;gap:8px">
            <button class="btn btn-success" style="flex:1" onclick="reviewItem(true)">✓ 通过</button>
            <button class="btn btn-danger" style="flex:1" onclick="reviewItem(false)">✗ 拒绝</button>
          </div>
          ` : ``}
          ${!canAnnotate && !canReview && isSubmitted ? `
          <div style="padding:12px;background:var(--info-light);border-radius:6px;font-size:.9rem;color:var(--info)">
            此数据已${isDatasetSubmitted ? '提交审核' : item.status === 'submitted' ? '提交审核' : item.status === 'reviewed' ? '审核通过' : '已拒绝'}，您无权修改。
          </div>
          ` : ''}
        </div>
      </div>
    </div>
  `;
  
  const qaAnswer = document.getElementById('qa-answer');
  if (qaAnswer && canAnnotate) {
    qaAnswer.addEventListener('input', updateWorkflowDisplay);
  }
}

/* ----- Instruction Tuning ----- */
function renderInstructionAnnotation(body, item, isDatasetSubmitted = false, isLocked = false) {
  const output = item.annotation?.output || '';
  const isAnnotator = window.isAnnotator();
  const isReviewer = window.isReviewer();
  const isAdmin = window.isAdmin();
  const isItemSubmitted = item.status === 'submitted' || item.status === 'reviewed' || item.status === 'rejected';
  const isSubmitted = isDatasetSubmitted || isItemSubmitted;
  const canAnnotate = isAnnotator && !isSubmitted && !isLocked;
  const canReview = isReviewer && isSubmitted;
  
  body.innerHTML = `
    <div class="annotation-layout">
      <div>
        <div class="card" style="margin-bottom:12px">
          <div style="font-size:.8rem;color:var(--gray-500);margin-bottom:6px;font-weight:600">指令 (Instruction)</div>
          <div class="annotation-content-card">${escHtml(item.content.instruction || '')}</div>
        </div>
        ${item.content.input ? `
        <div class="card">
          <div style="font-size:.8rem;color:var(--gray-500);margin-bottom:6px;font-weight:600">输入 (Input)</div>
          <div class="annotation-content-card">${escHtml(item.content.input)}</div>
        </div>
        ` : ''}
      </div>
      <div>
        <div class="card" style="margin-bottom:16px">
          <div style="font-size:.85rem;font-weight:600;margin-bottom:12px">填写输出</div>
          <div class="form-group">
            <label>Output（预期输出）</label>
            <textarea id="inst-output" rows="6" placeholder="请填写期望的模型输出"
                      ${!canAnnotate ? 'disabled style="opacity:.6;cursor:not-allowed"' : ''}>${output}</textarea>
          </div>
          <div class="form-group">
            <label>标注人</label>
            <input type="text" id="annotator" placeholder="你的名字" value="${item.annotator || ''}"
                   ${!canAnnotate ? 'disabled style="opacity:.6;cursor:not-allowed"' : ''}>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px">
          ${canAnnotate ? `
          <button class="btn btn-primary" onclick="submitAnnotation('instruction')">✓ 保存标注</button>
          ` : ''}
          ${canReview ? `
          <div style="display:flex;gap:8px">
            <button class="btn btn-success" style="flex:1" onclick="reviewItem(true)">✓ 通过</button>
            <button class="btn btn-danger" style="flex:1" onclick="reviewItem(false)">✗ 拒绝</button>
          </div>
          ` : ``}
          ${!canAnnotate && !canReview && isSubmitted ? `
          <div style="padding:12px;background:var(--info-light);border-radius:6px;font-size:.9rem;color:var(--info)">
            此数据已${isDatasetSubmitted ? '提交审核' : item.status === 'submitted' ? '提交审核' : item.status === 'reviewed' ? '审核通过' : '已拒绝'}，您无权修改。
          </div>
          ` : ''}
        </div>
      </div>
    </div>
  `;
  
  const instOutput = document.getElementById('inst-output');
  if (instOutput && canAnnotate) {
    instOutput.addEventListener('input', updateWorkflowDisplay);
  }
}

/* ----- Text Generation ----- */
function renderTextGenerationAnnotation(body, item, isDatasetSubmitted = false, isLocked = false) {
  const output = item.annotation?.output || '';
  const isAnnotator = window.isAnnotator();
  const isReviewer = window.isReviewer();
  const isAdmin = window.isAdmin();
  const isItemSubmitted = item.status === 'submitted' || item.status === 'reviewed' || item.status === 'rejected';
  const isSubmitted = isDatasetSubmitted || isItemSubmitted;
  const canAnnotate = isAnnotator && !isSubmitted && !isLocked;
  const canReview = isReviewer && isSubmitted;
  
  body.innerHTML = `
    <div class="annotation-layout">
      <div>
        <div class="card">
          <div style="font-size:.8rem;color:var(--gray-500);margin-bottom:8px;font-weight:600">提示词 (Prompt)</div>
          <div class="annotation-content-card">${escHtml(item.content.prompt || JSON.stringify(item.content))}</div>
        </div>
      </div>
      <div>
        <div class="card" style="margin-bottom:16px">
          <div style="font-size:.85rem;font-weight:600;margin-bottom:12px">填写生成内容</div>
          <div class="form-group">
            <label>生成文本</label>
            <textarea id="gen-output" rows="8" placeholder="请填写期望的生成文本"
                      ${!canAnnotate ? 'disabled style="opacity:.6;cursor:not-allowed"' : ''}>${output}</textarea>
          </div>
          <div class="form-group">
            <label>标注人</label>
            <input type="text" id="annotator" placeholder="你的名字" value="${item.annotator || ''}"
                   ${!canAnnotate ? 'disabled style="opacity:.6;cursor:not-allowed"' : ''}>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px">
          ${canAnnotate ? `
          <button class="btn btn-primary" onclick="submitAnnotation('generation')">✓ 保存标注</button>
          ` : ''}
          ${canReview ? `
          <div style="display:flex;gap:8px">
            <button class="btn btn-success" style="flex:1" onclick="reviewItem(true)">✓ 通过</button>
            <button class="btn btn-danger" style="flex:1" onclick="reviewItem(false)">✗ 拒绝</button>
          </div>
          ` : ``}
          ${!canAnnotate && !canReview && isSubmitted ? `
          <div style="padding:12px;background:var(--info-light);border-radius:6px;font-size:.9rem;color:var(--info)">
            此数据已${isDatasetSubmitted ? '提交审核' : item.status === 'submitted' ? '提交审核' : item.status === 'reviewed' ? '审核通过' : '已拒绝'}，您无权修改。
          </div>
          ` : ''}
        </div>
      </div>
    </div>
  `;
  
  const genOutput = document.getElementById('gen-output');
  if (genOutput && canAnnotate) {
    genOutput.addEventListener('input', updateWorkflowDisplay);
  }
}

/* ----- NER Annotation ----- */
function renderNERAnnotation(body, item, labels, isDatasetSubmitted = false, isLocked = false) {
  const existing = item.annotation?.entities || [];
  window._nerEntities = [...existing];
  window._nerLabels = labels.length ? labels : ['人名', '地名', '机构名', '时间'];
  
  const isAnnotator = window.isAnnotator();
  const isReviewer = window.isReviewer();
  const isAdmin = window.isAdmin();
  const isItemSubmitted = item.status === 'submitted' || item.status === 'reviewed' || item.status === 'rejected';
  const isSubmitted = isDatasetSubmitted || isItemSubmitted;
  const canAnnotate = isAnnotator && !isSubmitted && !isLocked;
  const canReview = isReviewer && isSubmitted;

  body.innerHTML = `
    <div class="annotation-layout">
      <div>
        <div class="card" style="margin-bottom:16px">
          <div style="font-size:.8rem;color:var(--gray-500);margin-bottom:8px;font-weight:600">文本（选中文字后选择标签）</div>
          <div class="annotation-content-card ner-text" id="ner-text-area" ${canAnnotate ? 'onmouseup="handleNERSelection()"' : ''} style="${!canAnnotate ? 'opacity:.6;cursor:not-allowed;user-select:none' : ''}">${escHtml(item.content.text || '')}</div>
        </div>
        <div class="card">
          <div style="font-size:.85rem;font-weight:600;margin-bottom:8px">已标注实体</div>
          <div id="ner-entities-list"></div>
        </div>
      </div>
      <div>
        <div class="card" style="margin-bottom:16px">
          <div style="font-size:.85rem;font-weight:600;margin-bottom:8px">实体类型</div>
          <div class="label-grid">
            ${window._nerLabels.map(l => `
              <button class="label-btn" id="ner-label-${l}" 
                      onclick="${canAnnotate ? `selectNERLabel('${escHtml(l)}')` : ''}"
                      ${!canAnnotate ? 'disabled style="opacity:.6;cursor:not-allowed"' : ''}>${escHtml(l)}</button>
            `).join('')}
          </div>
          <div style="font-size:.8rem;color:var(--gray-400);margin-top:8px">${canAnnotate ? '选中文字后点击标签' : '此数据已提交，无法修改'}</div>
        </div>
        <div class="card" style="margin-bottom:16px">
          <div class="form-group">
            <label>标注人</label>
            <input type="text" id="annotator" placeholder="你的名字" value="${item.annotator || ''}"
                   ${!canAnnotate ? 'disabled style="opacity:.6;cursor:not-allowed"' : ''}>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px">
          ${canAnnotate ? `
          <button class="btn btn-primary" onclick="submitAnnotation('ner')">✓ 保存标注</button>
          ` : ''}
          ${canReview ? `
          <div style="display:flex;gap:8px">
            <button class="btn btn-success" style="flex:1" onclick="reviewItem(true)">✓ 通过</button>
            <button class="btn btn-danger" style="flex:1" onclick="reviewItem(false)">✗ 拒绝</button>
          </div>
          ` : ``}
          ${!canAnnotate && !canReview && isSubmitted ? `
          <div style="padding:12px;background:var(--info-light);border-radius:6px;font-size:.9rem;color:var(--info)">
            此数据已${isDatasetSubmitted ? '提交审核' : item.status === 'submitted' ? '提交审核' : item.status === 'reviewed' ? '审核通过' : '已拒绝'}，您无权修改。
          </div>
          ` : ''}
        </div>
      </div>
    </div>
  `;
  renderNEREntities();
}

window._nerSelection = null;
window._nerSelectedLabel = null;

window.handleNERSelection = function () {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return;
  const text = sel.toString().trim();
  if (!text) return;
  window._nerSelection = { text, start: 0, end: 0 };
  const range = sel.getRangeAt(0);
  window._nerSelectionRange = range;
};

window.selectNERLabel = function (label) {
  window._nerSelectedLabel = label;
  document.querySelectorAll('.label-btn').forEach(b => b.classList.remove('selected'));
  document.getElementById(`ner-label-${label}`)?.classList.add('selected');

  if (window._nerSelection) {
    const sel = window.getSelection();
    if (sel && !sel.isCollapsed) {
      const text = sel.toString().trim();
      if (text) {
        window._nerEntities.push({ text, label });
        window._nerSelection = null;
        sel.removeAllRanges();
        renderNEREntities();
        updateWorkflowDisplay();
      }
    }
  }
};

function renderNEREntities() {
  const list = document.getElementById('ner-entities-list');
  if (!list) return;
  if (!window._nerEntities.length) {
    list.innerHTML = '<p style="color:var(--gray-400);font-size:.85rem">暂无已标注实体</p>';
    return;
  }
  list.innerHTML = window._nerEntities.map((e, i) => `
    <div style="display:flex;align-items:center;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--gray-100)">
      <div>
        <span style="font-size:.9rem">${escHtml(e.text)}</span>
        <span class="badge badge-primary" style="margin-left:6px;font-size:.7rem">${escHtml(e.label)}</span>
      </div>
      <button class="btn btn-sm btn-danger-outline" onclick="removeNEREntity(${i})">×</button>
    </div>
  `).join('');
}

window.removeNEREntity = function (idx) {
  window._nerEntities.splice(idx, 1);
  renderNEREntities();
  updateWorkflowDisplay();
};

/* ----- Submit Annotation ----- */
window.submitAnnotation = async function (type) {
  const item = _annotateState.items[_annotateState.currentIndex];
  const annotator = document.getElementById('annotator')?.value.trim() || 'anonymous';
  let annotation = {};

  if (type === 'classification') {
    if (!window._selectedLabel) { toast('请选择一个标签', 'error'); return; }
    annotation = { label: window._selectedLabel, note: document.getElementById('annotation-note')?.value || '' };
  } else if (type === 'qa') {
    const ans = document.getElementById('qa-answer')?.value.trim();
    if (!ans) { toast('请填写答案', 'error'); return; }
    annotation = { answer: ans };
  } else if (type === 'instruction') {
    const out = document.getElementById('inst-output')?.value.trim();
    if (!out) { toast('请填写输出', 'error'); return; }
    annotation = { output: out };
  } else if (type === 'generation') {
    const out = document.getElementById('gen-output')?.value.trim();
    if (!out) { toast('请填写生成内容', 'error'); return; }
    annotation = { output: out };
  } else if (type === 'ner') {
    annotation = { entities: window._nerEntities };
  }

  try {
    const updated = await API.post(
      `/api/datasets/${_annotateState.datasetId}/items/${item.id}/annotate`,
      { annotation, annotator }
    );
    _annotateState.items[_annotateState.currentIndex] = updated;
    toast('标注已保存', 'success');
    // Auto-advance to next pending
    const nextPending = _annotateState.items.findIndex((it, i) => i > _annotateState.currentIndex && it.status === 'pending');
    if (nextPending !== -1) {
      _annotateState.currentIndex = nextPending;
    } else if (_annotateState.currentIndex < _annotateState.items.length - 1) {
      _annotateState.currentIndex++;
    }
    renderAnnotateUI(document.getElementById('main-content'));
  } catch (e) { toast(e.message, 'error'); }
};

window.annotateNav = function (dir) {
  const { items, currentIndex, project } = _annotateState;
  const item = items[currentIndex];
  
  if (dir > 0) {
    const currentState = getCurrentAnnotationState(project.task_type);
    const isComplete = isAnnotationComplete(project.task_type, item, currentState);
    
    if (!isComplete && currentIndex < items.length - 1) {
      const workflow = ANNOTATION_WORKFLOWS[project.task_type];
      const taskName = workflow ? workflow.name : '当前';
      toast(`请先完成${taskName}后再继续下一条数据`, 'warning');
      return;
    }
  }
  
  _annotateState.currentIndex = Math.max(0, Math.min(items.length - 1, currentIndex + dir));
  renderAnnotateUI(document.getElementById('main-content'));
};

window.reviewItem = async function (approved) {
  const item = _annotateState.items[_annotateState.currentIndex];
  try {
    await API.post(`/api/datasets/${_annotateState.datasetId}/items/${item.id}/review?approved=${approved}`);
    item.status = approved ? 'reviewed' : 'rejected';
    toast(approved ? '已通过审核' : '已拒绝', approved ? 'success' : 'error');
    renderAnnotateUI(document.getElementById('main-content'));
  } catch (e) { toast(e.message, 'error'); }
};

window.submitItemForReview = async function () {
  const item = _annotateState.items[_annotateState.currentIndex];
  try {
    await API.post(`/api/datasets/${_annotateState.datasetId}/items/${item.id}/submit`);
    item.status = 'submitted';
    toast('已提交审核', 'success');
    renderAnnotateUI(document.getElementById('main-content'));
  } catch (e) { toast(e.message, 'error'); }
};

/* ===== Utilities ===== */
function escHtml(str) {
  if (typeof str !== 'string') str = String(str ?? '');
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function fmtDate(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' });
}

function itemSummary(content) {
  if (!content) return '';
  if (typeof content === 'string') return content.slice(0, 60);
  return (content.text || content.prompt || content.instruction || content.question || JSON.stringify(content)).slice(0, 60);
}

/* =====================================================================
   Event Attribute Annotation
   ===================================================================== */

const EVENT_CATEGORIES = [
  {
    key: 'basic_info',
    name: '基本信息类',
    attributes: [
      { key: 'event_id', name: '事件ID', type: 'text', description: '事件的唯一标识符' },
      { key: 'event_title', name: '事件标题', type: 'text', description: '事件的简短标题', required: true },
      { key: 'event_summary', name: '事件摘要', type: 'textarea', description: '事件的简要概述' },
      { key: 'event_description', name: '事件描述', type: 'textarea', description: '事件的详细描述' },
      { key: 'event_source', name: '事件来源', type: 'text', description: '事件信息的来源渠道' },
      { key: 'event_language', name: '事件语言', type: 'text', description: '事件描述使用的语言' },
    ]
  },
  {
    key: 'time_info',
    name: '时间属性类',
    attributes: [
      { key: 'occurrence_time', name: '发生时间', type: 'datetime-local', description: '事件发生的具体时间' },
      { key: 'end_time', name: '结束时间', type: 'datetime-local', description: '事件结束的具体时间' },
      { key: 'duration', name: '持续时长', type: 'text', description: '事件持续的时间长度' },
      { key: 'time_precision', name: '时间精度', type: 'select', description: '时间信息的精确程度', options: ['精确时间', '小时级', '天级', '周级', '月级', '年级', '大致时间', '未知'] },
      { key: 'timezone', name: '时区', type: 'text', description: '事件发生的时区' },
      { key: 'time_uncertainty', name: '时间不确定性', type: 'checkbox', description: '时间信息是否存在不确定性' },
      { key: 'periodicity', name: '周期性', type: 'text', description: '事件是否具有周期性' },
      { key: 'time_relation', name: '时间相对关系', type: 'text', description: '与其他事件的时间关系' },
    ]
  },
  {
    key: 'location_info',
    name: '地点属性类',
    attributes: [
      { key: 'occurrence_location', name: '发生地点', type: 'text', description: '事件发生的具体地点' },
      { key: 'location_type', name: '地点类型', type: 'select', description: '地点的类型分类', options: ['建筑物', '街道', '区域', '城市', '省份', '国家', '大洲', '虚拟空间', '自然地点'] },
      { key: 'geo_coordinates', name: '地理坐标', type: 'text', description: '地点的经纬度坐标 (格式: 经度,纬度)' },
      { key: 'country_region', name: '国家/地区', type: 'text', description: '地点所属的国家或地区' },
      { key: 'city_district', name: '城市/区县', type: 'text', description: '地点所属的城市或区县' },
      { key: 'location_confidence', name: '地点置信度', type: 'number', description: '地点信息的置信程度 (0-1)' },
      { key: 'location_hierarchy', name: '地点层级', type: 'text', description: '地点的层级结构 (用逗号分隔)' },
    ]
  },
  {
    key: 'participant_info',
    name: '参与者属性类',
    attributes: [
      { key: 'primary_participants', name: '主要参与者', type: 'textarea', description: '事件的主要参与方' },
      { key: 'secondary_participants', name: '次要参与者', type: 'textarea', description: '事件的次要参与方' },
      { key: 'participant_types', name: '参与者类型', type: 'multiselect', description: '参与者的类型分类', options: ['个人', '组织', '政府机构', '公司企业', '群体', '未知'] },
      { key: 'participant_count', name: '参与者数量', type: 'number', description: '参与事件的总人数' },
      { key: 'participant_roles', name: '参与者角色', type: 'text', description: '参与者在事件中的角色' },
      { key: 'organization_types', name: '组织类型', type: 'text', description: '参与组织的类型' },
      { key: 'individual_identities', name: '个人身份', type: 'text', description: '参与个人的身份信息' },
      { key: 'participant_relations', name: '参与者关系', type: 'textarea', description: '参与者之间的关系' },
    ]
  },
  {
    key: 'event_type_info',
    name: '事件类型属性类',
    attributes: [
      { key: 'main_event_type', name: '主事件类型', type: 'select', description: '事件的主要类型分类', required: true, options: ['事故灾害', '犯罪事件', '商业事件', '政治事件', '社会事件', '体育事件', '娱乐事件', '科技事件', '医疗健康事件', '教育事件', '环境事件', '交通事件', '金融事件', '文化事件', '自然灾害'] },
      { key: 'sub_event_type', name: '子事件类型', type: 'text', description: '事件的子类型细分' },
      { key: 'event_domain', name: '事件领域', type: 'text', description: '事件所属的领域' },
      { key: 'event_severity', name: '事件严重程度', type: 'select', description: '事件的严重程度等级', options: ['轻微', '一般', '中等', '严重', '极其严重'] },
      { key: 'event_urgency', name: '事件紧急程度', type: 'select', description: '事件的紧急程度等级', options: ['低', '中', '高', '紧急'] },
      { key: 'event_frequency', name: '事件频率', type: 'text', description: '事件发生的频率' },
      { key: 'event_typicality', name: '事件典型性', type: 'text', description: '事件的典型程度' },
    ]
  },
  {
    key: 'causality_info',
    name: '因果关系属性类',
    attributes: [
      { key: 'direct_causes', name: '直接原因', type: 'textarea', description: '导致事件发生的直接原因' },
      { key: 'root_causes', name: '根本原因', type: 'textarea', description: '导致事件发生的根本原因' },
      { key: 'triggering_factors', name: '触发因素', type: 'textarea', description: '触发事件的具体因素' },
      { key: 'direct_results', name: '直接结果', type: 'textarea', description: '事件导致的直接结果' },
      { key: 'indirect_results', name: '间接结果', type: 'textarea', description: '事件导致的间接结果' },
      { key: 'causality_confidence', name: '因果置信度', type: 'number', description: '因果关系的置信程度 (0-1)' },
    ]
  },
  {
    key: 'sentiment_info',
    name: '情感倾向属性类',
    attributes: [
      { key: 'overall_sentiment', name: '整体情感', type: 'select', description: '事件的整体情感倾向', options: ['正面', '负面', '中性', '混合'] },
      { key: 'positive_sentiment_value', name: '正面情感值', type: 'number', description: '正面情感的量化值 (0-1)' },
      { key: 'negative_sentiment_value', name: '负面情感值', type: 'number', description: '负面情感的量化值 (0-1)' },
      { key: 'sentiment_intensity', name: '情感强度', type: 'number', description: '情感表达的强度 (0-1)' },
      { key: 'sentiment_subject', name: '情感主体', type: 'text', description: '情感所指向的主体' },
      { key: 'sentiment_dimensions', name: '情感维度', type: 'text', description: '情感的多维度分析 (用逗号分隔)' },
    ]
  },
  {
    key: 'source_info',
    name: '来源可信度属性类',
    attributes: [
      { key: 'source_type', name: '来源类型', type: 'select', description: '信息来源的类型', options: ['官方媒体', '主流媒体', '社交媒体', '个人账号', '匿名来源', '专业媒体'] },
      { key: 'source_authority', name: '来源权威性', type: 'text', description: '信息来源的权威程度' },
      { key: 'information_accuracy', name: '信息准确性', type: 'number', description: '信息的准确程度 (0-1)' },
      { key: 'information_timeliness', name: '信息时效性', type: 'text', description: '信息的时效程度' },
      { key: 'information_completeness', name: '信息完整性', type: 'text', description: '信息的完整程度' },
      { key: 'source_reliability_score', name: '来源可靠性评分', type: 'number', description: '信息来源的可靠性评分 (0-1)' },
    ]
  },
  {
    key: 'timeline_info',
    name: '时间线属性类',
    attributes: [
      { key: 'event_stage', name: '事件阶段', type: 'select', description: '事件当前所处的阶段', options: ['筹备阶段', '发生阶段', '发展阶段', '高潮阶段', '解决阶段', '后续影响', '已结束', '进行中'] },
      { key: 'key_time_points', name: '关键时间点', type: 'textarea', description: '事件发展中的关键时间点' },
      { key: 'preceding_events', name: '前置事件', type: 'textarea', description: '在当前事件之前发生的相关事件' },
      { key: 'subsequent_events', name: '后续事件', type: 'textarea', description: '在当前事件之后发生的相关事件' },
      { key: 'parallel_events', name: '并行事件', type: 'textarea', description: '与当前事件同时发生的相关事件' },
      { key: 'timeline_completeness', name: '时间线完整性', type: 'text', description: '事件时间线的完整程度' },
    ]
  },
  {
    key: 'context_info',
    name: '上下文关联属性类',
    attributes: [
      { key: 'related_events', name: '相关事件', type: 'textarea', description: '与当前事件相关联的其他事件' },
      { key: 'topic_tags', name: '主题标签', type: 'text', description: '事件的主题标签 (用逗号分隔)' },
      { key: 'keywords', name: '关键词', type: 'text', description: '事件的关键词 (用逗号分隔)' },
      { key: 'context_notes', name: '上下文备注', type: 'textarea', description: '关于事件上下文的额外备注' },
    ]
  },
];

let _eventAnnotationState = {
  schema: null,
  categories: [],
  currentCategory: 0,
  expandedCategories: new Set([0]),
  data: {},
  selectionAnnotations: [],
  currentSelection: null,
  highlightColors: {},
  isSelectionMode: false,
  targetAttribute: null,
  canAnnotate: true,
};

async function renderEventAnnotation(body, item, project, isDatasetSubmitted = false, isLocked = false) {
  _eventAnnotationState.data = {};
  _eventAnnotationState.selectionAnnotations = [];
  
  const isAnnotator = window.isAnnotator();
  const isReviewer = window.isReviewer();
  const isAdmin = window.isAdmin();
  const isItemSubmitted = item.status === 'submitted' || item.status === 'reviewed' || item.status === 'rejected';
  const isSubmitted = isDatasetSubmitted || isItemSubmitted;
  const canAnnotate = isAnnotator && !isSubmitted && !isLocked;
  const canReview = isReviewer && isSubmitted;
  
  _eventAnnotationState.canAnnotate = canAnnotate;
  
  try {
    const [schemaResult, categoriesResult, colorsResult, selectionResult] = await Promise.all([
      API.get('/api/event-attributes/schema').catch(() => null),
      API.get('/api/event-attributes/categories-with-attributes').catch(() => null),
      API.get('/api/event-attributes/highlight-colors').catch(() => null),
      API.get(`/api/event-attributes/selection-annotations/${item.id}`).catch(() => []),
    ]);

    if (schemaResult) {
      _eventAnnotationState.schema = schemaResult;
    }
    if (categoriesResult) {
      _eventAnnotationState.categories = categoriesResult;
    }
    if (colorsResult) {
      _eventAnnotationState.highlightColors = colorsResult;
    }
    if (selectionResult && Array.isArray(selectionResult)) {
      _eventAnnotationState.selectionAnnotations = selectionResult;
    }

    try {
      const existingAnnotation = await API.get(`/api/event-attributes/get-complete-annotation/${item.id}`).catch(() => null);
      if (existingAnnotation) {
        _eventAnnotationState.data = { ...existingAnnotation };
        if (existingAnnotation.selection_annotations) {
          delete _eventAnnotationState.data.selection_annotations;
        }
      }
    } catch (e) {
      console.log('No existing event annotation found');
    }
  } catch (e) {
    console.error('Error loading schema:', e);
  }

  const modeText = canAnnotate ? '✏️ 标注模式' : '✏️ 开启标注';
  const modeBtnClass = _eventAnnotationState.isSelectionMode ? 'btn-primary' : 'btn-secondary';

  body.innerHTML = `
    <div class="event-annotation-container" id="event-annotation-root">
      <div class="layout-split" style="display:grid;grid-template-columns:1fr 1fr;gap:16px;height:calc(100vh - 220px)">
        <div class="card" style="display:flex;flex-direction:column;height:100%;overflow:hidden">
          <div style="display:flex;align-items:center;justify-content:space-between;padding:12px 16px;border-bottom:1px solid var(--gray-200)">
            <div style="font-size:.9rem;font-weight:600">📄 原文内容</div>
            <div style="display:flex;gap:8px">
              ${canAnnotate ? `
              <div style="display:flex;align-items:center;gap:8px;margin-right:12px">
                <span style="font-size:.8rem;color:var(--gray-500)">目标属性:</span>
                <select id="quick-target-select" onchange="setQuickTarget(this.value)" style="width:auto;min-width:160px;font-size:.85rem" class="form-input">
                  <option value="">选择目标属性</option>
                  ${renderQuickTargetOptions()}
                </select>
              </div>
              <button class="btn btn-sm ${modeBtnClass}" 
                      id="selection-mode-btn" onclick="toggleSelectionMode()">
                ${_eventAnnotationState.isSelectionMode ? modeText : '✏️ 开启标注'}
              </button>
              ` : `
              <div style="padding:8px 12px;background:var(--info-light);border-radius:6px;font-size:.85rem;color:var(--info)">
                ${isSubmitted ? '已提交审核，仅可查看' : '您没有标注权限'}
              </div>
              `}
            </div>
          </div>
          <div id="text-content-area" style="flex:1;overflow-y:auto;padding:16px">
            <div id="selectable-text" 
                 class="annotation-content-card" 
                 style="white-space:pre-wrap;line-height:1.8;${canAnnotate ? 'user-select:text' : 'user-select:none'};position:relative">
              ${escHtml(item.content.text || item.content.prompt || JSON.stringify(item.content))}
            </div>
          </div>
          ${canAnnotate ? `
          <div id="selection-toolbar" style="display:none;padding:12px;border-top:1px solid var(--gray-200);background:var(--gray-50)">
            <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
              <div style="display:flex;align-items:center;gap:8px">
                <span style="font-size:.85rem;font-weight:500">选中文本:</span>
                <span id="selected-text-preview" style="font-size:.85rem;color:var(--gray-600);max-width:300px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"></span>
              </div>
              <div style="display:flex;align-items:center;gap:8px;margin-left:auto">
                <div style="display:flex;flex-direction:column;gap:4px">
                  <label style="font-size:.8rem;color:var(--gray-500)">填充到:</label>
                  <div style="display:flex;gap:8px">
                    <select id="target-category-select" onchange="onTargetCategoryChange()">
                      <option value="">选择分类</option>
                      ${_eventAnnotationState.categories.map(cat => `
                        <option value="${escHtml(cat.id)}">${cat.icon || ''} ${escHtml(cat.name)}</option>
                      `).join('')}
                    </select>
                    <select id="target-attribute-select">
                      <option value="">选择属性</option>
                    </select>
                  </div>
                </div>
                <button class="btn btn-sm btn-primary" onclick="confirmSelectionAnnotation()">✓ 确认填充</button>
                <button class="btn btn-sm btn-secondary" onclick="cancelSelection()">✗ 取消</button>
              </div>
            </div>
          </div>
          ` : ''}
        </div>

        <div class="card" style="display:flex;flex-direction:column;height:100%;overflow:hidden">
          <div style="padding:12px 16px;border-bottom:1px solid var(--gray-200)">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
              <div style="font-size:.9rem;font-weight:600">📋 事件属性标注</div>
              <div style="display:flex;gap:8px">
                <button class="btn btn-sm btn-secondary" onclick="toggleAllCategories(true)">全部展开</button>
                <button class="btn btn-sm btn-secondary" onclick="toggleAllCategories(false)">全部收起</button>
              </div>
            </div>
          </div>
          <div id="accordion-container" style="flex:1;overflow-y:auto;padding:16px">
          </div>
          <div style="padding:12px 16px;border-top:1px solid var(--gray-200);background:var(--gray-50)">
            <div class="form-group" style="margin-bottom:12px">
              <label style="font-size:.85rem">标注人</label>
              <input type="text" id="event-annotator" placeholder="你的名字" value="${item.annotator || ''}" 
                     style="height:36px;font-size:.9rem"
                     ${!canAnnotate ? 'disabled style="opacity:.6;cursor:not-allowed"' : ''}>
            </div>
            <div style="display:flex;gap:8px">
              ${canAnnotate ? `
              <button class="btn btn-primary" style="flex:1" onclick="saveEventAnnotation()">✓ 保存标注</button>
              <button class="btn btn-secondary" onclick="resetEventAnnotation()">↺ 重置</button>
              ` : `
              <div style="padding:12px;background:var(--info-light);border-radius:6px;font-size:.9rem;color:var(--info);flex:1;text-align:center">
                ${isSubmitted ? '已提交审核，仅可查看' : '您没有标注权限'}
              </div>
              `}
            </div>
            ${item.status==='annotated' && canAnnotate ? `
            <button class="btn btn-warning" style="width:100%;margin-top:8px" onclick="submitItemForReview()">📤 提交审核</button>
            ` : ``}
            ${canReview ? `
            <div style="display:flex;gap:8px;margin-top:8px">
              <button class="btn btn-success" style="flex:1" onclick="reviewEventItem(true)">✓ 通过</button>
              <button class="btn btn-danger" style="flex:1" onclick="reviewEventItem(false)">✗ 拒绝</button>
            </div>
            ` : ``}
          </div>
        </div>
      </div>
    </div>
  `;

  setupSelectionEventListeners();
  renderAccordionContent();
  renderExistingSelectionAnnotations();
}

function renderQuickTargetOptions() {
  const options = [];
  _eventAnnotationState.categories.forEach(cat => {
    cat.attributes.forEach(attr => {
      if (attr.support_selection) {
        options.push(`<option value="${cat.id}:${attr.id}">${cat.icon} ${cat.name} - ${attr.name}</option>`);
      }
    });
  });
  return options.join('');
}

window.setQuickTarget = function(value) {
  if (value) {
    const [catId, attrId] = value.split(':');
    _eventAnnotationState.targetAttribute = { categoryId: catId, attributeId: attrId };
    
    if (!_eventAnnotationState.isSelectionMode) {
      toggleSelectionMode();
    }
    
    _eventAnnotationState.expandedCategories.add(_eventAnnotationState.categories.findIndex(c => c.id === catId));
    renderAccordionContent();
    toast(`目标已设为: ${_eventAnnotationState.categories.find(c => c.id === catId)?.name} - ${_eventAnnotationState.categories.find(c => c.id === catId)?.attributes.find(a => a.id === attrId)?.name}`, 'info');
  } else {
    _eventAnnotationState.targetAttribute = null;
  }
};

function renderAccordionContent() {
  const container = document.getElementById('accordion-container');
  if (!container) return;

  container.innerHTML = _eventAnnotationState.categories.map((category, catIndex) => {
    const isExpanded = _eventAnnotationState.expandedCategories.has(catIndex);
    const categoryData = _eventAnnotationState.data[category.id] || {};
    const filledCount = Object.keys(categoryData).filter(k => categoryData[k] !== null && categoryData[k] !== undefined && categoryData[k] !== '').length;
    const totalAttrs = category.attributes.length;

    return `
      <div class="accordion-item" data-category="${catIndex}">
        <div class="accordion-header" onclick="toggleCategory(${catIndex})">
          <div style="display:flex;align-items:center;gap:8px;flex:1">
            <span class="accordion-icon" style="transition:transform .2s;display:inline-block;${isExpanded ? 'transform:rotate(90deg)' : ''}">▶</span>
            <span>${category.icon || ''} ${escHtml(category.name)}</span>
            ${filledCount > 0 ? `<span class="badge badge-primary" style="margin-left:8px;font-size:.7rem">${filledCount}/${totalAttrs}</span>` : ''}
          </div>
        </div>
        <div class="accordion-content" style="display:${isExpanded ? 'block' : 'none'};padding:16px;background:var(--gray-50);border-radius:0 0 8px 8px">
          ${renderCategoryAttributes(category, categoryData)}
        </div>
      </div>
    `;
  }).join('');
}

function renderCategoryAttributes(category, categoryData) {
  return `
    <div class="attribute-grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:12px">
      ${category.attributes.map(attr => renderDynamicAttributeInput(category.id, attr, categoryData[attr.id])).join('')}
    </div>
  `;
}

window.toggleCategory = function(index) {
  if (_eventAnnotationState.expandedCategories.has(index)) {
    _eventAnnotationState.expandedCategories.delete(index);
  } else {
    _eventAnnotationState.expandedCategories.add(index);
  }
  renderAccordionContent();
};

window.toggleAllCategories = function(expand) {
  if (expand) {
    _eventAnnotationState.categories.forEach((_, i) => _eventAnnotationState.expandedCategories.add(i));
  } else {
    _eventAnnotationState.expandedCategories.clear();
  }
  renderAccordionContent();
};

function setupSelectionEventListeners() {
  const textArea = document.getElementById('selectable-text');
  if (!textArea) return;

  document.addEventListener('mouseup', handleTextSelection);
  document.addEventListener('mousedown', handleMouseDown);
}

function handleMouseDown(e) {
  if (!_eventAnnotationState.isSelectionMode) return;
  
  const toolbar = document.getElementById('selection-toolbar');
  const textArea = document.getElementById('selectable-text');
  
  if (toolbar && !toolbar.contains(e.target) && textArea && !textArea.contains(e.target)) {
    cancelSelection();
  }
  
  const highlightSpan = e.target.closest('.selection-highlight');
  if (highlightSpan) {
    e.preventDefault();
    e.stopPropagation();
    const annotationId = parseInt(highlightSpan.dataset.annotationId);
    if (annotationId) {
      showAnnotationDetail(annotationId);
    }
  }
}

function handleTextSelection(e) {
  if (!_eventAnnotationState.isSelectionMode) return;
  
  const target = e.target;
  if (target.closest('.selection-highlight')) {
    return;
  }
  
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0 || selection.isCollapsed) {
    return;
  }
  
  const selectedText = selection.toString().trim();
  if (!selectedText || selectedText.length < 1) {
    return;
  }

  const textArea = document.getElementById('selectable-text');
  if (!textArea || !textArea.contains(selection.anchorNode)) {
    return;
  }

  const range = selection.getRangeAt(0);
  const startContainer = range.startContainer;
  const endContainer = range.endContainer;
  
  if (startContainer.nodeType !== Node.TEXT_NODE || endContainer.nodeType !== Node.TEXT_NODE) {
    return;
  }
  
  const startOffset = calculateTextOffset(textArea, startContainer, range.startOffset);
  const endOffset = calculateTextOffset(textArea, endContainer, range.endOffset);
  
  if (startOffset === -1 || endOffset === -1 || startOffset >= endOffset) {
    return;
  }

  _eventAnnotationState.currentSelection = {
    text: selectedText,
    startOffset: startOffset,
    endOffset: endOffset,
    targetCategory: null,
    targetAttribute: null,
  };

  if (_eventAnnotationState.targetAttribute) {
    quickFillSelection(selectedText, startOffset, endOffset);
  } else {
    showSelectionToolbar(selectedText);
  }
}

function calculateTextOffset(container, targetNode, nodeOffset) {
  let offset = 0;
  const walker = document.createTreeWalker(
    container,
    NodeFilter.SHOW_TEXT,
    null,
    false
  );
  
  let node;
  while ((node = walker.nextNode())) {
    if (node === targetNode) {
      return offset + nodeOffset;
    }
    offset += node.length;
  }
  
  return -1;
}

async function quickFillSelection(selectedText, startOffset, endOffset) {
  const { categoryId, attributeId } = _eventAnnotationState.targetAttribute;
  const item = _annotateState.items[_annotateState.currentIndex];
  
  try {
    const annotation = await API.post('/api/event-attributes/selection-annotations', {
      data_item_id: item.id,
      selected_text: selectedText,
      start_offset: startOffset,
      end_offset: endOffset,
      selection_mode: 'custom',
      target_category: categoryId,
      target_attribute: attributeId || null,
      highlight_color: _eventAnnotationState.highlightColors[categoryId] || '#4f46e5',
      annotator: document.getElementById('event-annotator')?.value || 'anonymous',
    });

    _eventAnnotationState.selectionAnnotations.push(annotation);
    
    updateCategoryDataFromSelection(categoryId, attributeId, selectedText);
    
    cancelSelection();
    renderExistingSelectionAnnotations();
    
    const catIndex = _eventAnnotationState.categories.findIndex(c => c.id === categoryId);
    _eventAnnotationState.expandedCategories.add(catIndex);
    renderAccordionContent();
    
    scrollToAttribute(categoryId, attributeId);
    
    const category = _eventAnnotationState.categories.find(c => c.id === categoryId);
    const attr = category?.attributes.find(a => a.id === attributeId);
    toast(`已填充 "${selectedText}" 到 ${category?.name} - ${attr?.name}`, 'success');
  } catch (e) {
    toast('填充失败: ' + e.message, 'error');
    showSelectionToolbar(selectedText);
  }
}

function scrollToAttribute(categoryId, attributeId, maxAttempts = 10) {
  if (maxAttempts <= 0) return;
  
  const attrContainer = document.querySelector(`[data-category="${categoryId}"][data-attr="${attributeId}"]`);
  if (attrContainer) {
    attrContainer.scrollIntoView({ behavior: 'smooth', block: 'center' });
    attrContainer.style.transition = 'background-color 0.3s';
    attrContainer.style.backgroundColor = 'var(--primary-light)';
    setTimeout(() => {
      attrContainer.style.backgroundColor = '';
    }, 1500);
  } else {
    setTimeout(() => {
      scrollToAttribute(categoryId, attributeId, maxAttempts - 1);
    }, 100);
  }
}

function showSelectionToolbar(selectedText) {
  const toolbar = document.getElementById('selection-toolbar');
  const preview = document.getElementById('selected-text-preview');
  
  if (toolbar) {
    toolbar.style.display = 'block';
  }
  if (preview) {
    preview.textContent = selectedText.length > 50 ? selectedText.substring(0, 50) + '...' : selectedText;
  }
}

function onTargetCategoryChange() {
  const categorySelect = document.getElementById('target-category-select');
  const attributeSelect = document.getElementById('target-attribute-select');
  
  const categoryId = categorySelect.value;
  if (!categoryId) {
    attributeSelect.innerHTML = '<option value="">选择属性</option>';
    return;
  }

  const category = _eventAnnotationState.categories.find(c => c.id === categoryId);
  if (!category) {
    attributeSelect.innerHTML = '<option value="">选择属性</option>';
    return;
  }

  const selectableAttrs = category.attributes.filter(a => a.support_selection);
  
  attributeSelect.innerHTML = `
    <option value="">选择属性</option>
    ${selectableAttrs.map(attr => `
      <option value="${escHtml(attr.id)}">${escHtml(attr.name)}</option>
    `).join('')}
  `;
}

async function confirmSelectionAnnotation() {
  if (!_eventAnnotationState.currentSelection) {
    toast('请先选中文本', 'warning');
    return;
  }

  const categorySelect = document.getElementById('target-category-select');
  const attributeSelect = document.getElementById('target-attribute-select');

  const categoryId = categorySelect.value;
  const attributeId = attributeSelect.value;

  if (!categoryId) {
    toast('请选择分类', 'warning');
    return;
  }

  _eventAnnotationState.currentSelection.targetCategory = categoryId;
  _eventAnnotationState.currentSelection.targetAttribute = attributeId;

  const item = _annotateState.items[_annotateState.currentIndex];
  
  try {
    const annotation = await API.post('/api/event-attributes/selection-annotations', {
      data_item_id: item.id,
      selected_text: _eventAnnotationState.currentSelection.text,
      start_offset: _eventAnnotationState.currentSelection.startOffset,
      end_offset: _eventAnnotationState.currentSelection.endOffset,
      selection_mode: 'custom',
      target_category: categoryId,
      target_attribute: attributeId || null,
      highlight_color: _eventAnnotationState.highlightColors[categoryId] || '#4f46e5',
      annotator: document.getElementById('event-annotator')?.value || 'anonymous',
    });

    _eventAnnotationState.selectionAnnotations.push(annotation);
    
    updateCategoryDataFromSelection(categoryId, attributeId, _eventAnnotationState.currentSelection.text);
    
    cancelSelection();
    renderExistingSelectionAnnotations();
    
    const catIndex = _eventAnnotationState.categories.findIndex(c => c.id === categoryId);
    _eventAnnotationState.expandedCategories.add(catIndex);
    renderAccordionContent();
    
    if (attributeId) {
      scrollToAttribute(categoryId, attributeId);
    }
    
    toast('划词标注已添加', 'success');
  } catch (e) {
    toast('添加标注失败: ' + e.message, 'error');
  }
}

function updateCategoryDataFromSelection(categoryId, attributeId, text) {
  if (!_eventAnnotationState.data[categoryId]) {
    _eventAnnotationState.data[categoryId] = {};
  }

  const category = _eventAnnotationState.categories.find(c => c.id === categoryId);
  if (!category || !attributeId) return;

  const attribute = category.attributes.find(a => a.id === attributeId);
  if (!attribute) return;

  if (attribute.type === 'text' || attribute.type === 'textarea' || attribute.type === 'select') {
    _eventAnnotationState.data[categoryId][attributeId] = text;
  } else if (attribute.type === 'tag_select' && attribute.multi_select) {
    if (!_eventAnnotationState.data[categoryId][attributeId]) {
      _eventAnnotationState.data[categoryId][attributeId] = [];
    }
    if (!_eventAnnotationState.data[categoryId][attributeId].includes(text)) {
      _eventAnnotationState.data[categoryId][attributeId].push(text);
    }
  }
}

function cancelSelection() {
  _eventAnnotationState.currentSelection = null;
  const toolbar = document.getElementById('selection-toolbar');
  if (toolbar) {
    toolbar.style.display = 'none';
  }
  
  const categorySelect = document.getElementById('target-category-select');
  const attributeSelect = document.getElementById('target-attribute-select');
  if (categorySelect) categorySelect.value = '';
  if (attributeSelect) attributeSelect.innerHTML = '<option value="">选择属性</option>';
  
  window.getSelection().removeAllRanges();
}

function toggleSelectionMode() {
  _eventAnnotationState.isSelectionMode = !_eventAnnotationState.isSelectionMode;
  
  const btn = document.getElementById('selection-mode-btn');
  const textArea = document.getElementById('selectable-text');
  
  if (btn) {
    btn.className = `btn btn-sm ${_eventAnnotationState.isSelectionMode ? 'btn-primary' : 'btn-secondary'}`;
    btn.textContent = _eventAnnotationState.isSelectionMode ? '✏️ 标注模式' : '✏️ 开启标注';
  }
  
  if (textArea) {
    textArea.style.cursor = _eventAnnotationState.isSelectionMode ? 'text' : 'default';
  }
  
  if (!_eventAnnotationState.isSelectionMode) {
    cancelSelection();
  }
}

function renderExistingSelectionAnnotations() {
  const container = document.getElementById('text-content-area');
  if (!container) return;

  const item = _annotateState.items[_annotateState.currentIndex];
  const text = item.content.text || item.content.prompt || JSON.stringify(item.content);

  let markedText = text;
  const annotations = _eventAnnotationState.selectionAnnotations.slice().sort((a, b) => b.start_offset - a.start_offset);

  annotations.forEach((annot, idx) => {
    const category = _eventAnnotationState.categories.find(c => c.id === annot.target_category);
    const color = annot.highlight_color || '#4f46e5';
    const before = markedText.substring(0, annot.start_offset);
    const selected = markedText.substring(annot.start_offset, annot.end_offset);
    const after = markedText.substring(annot.end_offset);
    
    markedText = before + 
      `<span class="selection-highlight" 
             style="background-color:${color}20;border-bottom:2px solid ${color};padding:2px 0;border-radius:2px;cursor:pointer"
             data-annotation-id="${annot.id}"
             onclick="showAnnotationDetail(${annot.id})"
             title="点击查看标注详情">${selected}</span>` + 
      after;
  });

  const textArea = document.getElementById('selectable-text');
  if (textArea) {
    textArea.innerHTML = markedText;
  }
}

function showAnnotationDetail(annotationId) {
  const annotation = _eventAnnotationState.selectionAnnotations.find(a => a.id === annotationId);
  if (!annotation) return;

  const category = _eventAnnotationState.categories.find(c => c.id === annotation.target_category);
  const attr = category?.attributes.find(a => a.id === annotation.target_attribute);

  const modal = document.createElement('div');
  modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.5);display:flex;align-items:center;justify-content:center;z-index:1000';
  modal.innerHTML = `
    <div class="card" style="width:450px;max-width:90vw;max-height:80vh;overflow:auto">
      <div style="padding:16px;border-bottom:1px solid var(--gray-200);display:flex;align-items:center;justify-content:space-between">
        <div style="font-weight:600">📝 标注详情</div>
        <button onclick="this.closest('.card').parentElement.remove()" style="background:none;border:none;font-size:1.2rem;cursor:pointer">✕</button>
      </div>
      <div style="padding:16px">
        <div class="form-group">
          <label>选中文本</label>
          <div class="annotation-content-card" style="background:var(--gray-50);padding:12px">
            ${escHtml(annotation.selected_text)}
          </div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
          <div class="form-group">
            <label>关联分类</label>
            <div style="font-weight:500">${category ? category.icon + ' ' + category.name : '-'}</div>
          </div>
          <div class="form-group">
            <label>关联属性</label>
            <div style="font-weight:500">${attr ? attr.name : '-'}</div>
          </div>
        </div>
        <div class="form-group">
          <label>位置</label>
          <div style="font-size:.9rem;color:var(--gray-600)">
            偏移: ${annotation.start_offset} - ${annotation.end_offset}
          </div>
        </div>
        ${annotation.notes ? `
        <div class="form-group">
          <label>备注</label>
          <div class="annotation-content-card" style="background:var(--gray-50);padding:12px">
            ${escHtml(annotation.notes)}
          </div>
        </div>
        ` : ''}
      </div>
      <div style="padding:12px 16px;border-top:1px solid var(--gray-200);display:flex;gap:8px">
        <button class="btn btn-danger" style="flex:1" onclick="deleteSelectionAnnotation(${annotation.id}, this)">删除标注</button>
        <button class="btn btn-secondary" onclick="this.closest('.card').parentElement.remove()">关闭</button>
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.remove();
  });
}

window.deleteSelectionAnnotation = async function(annotationId, btn) {
  if (!confirm('确定要删除这个划词标注吗？')) return;
  
  try {
    await API.delete(`/api/event-attributes/selection-annotations/${annotationId}`);
    _eventAnnotationState.selectionAnnotations = _eventAnnotationState.selectionAnnotations.filter(a => a.id !== annotationId);
    
    const modal = btn.closest('[style*="position:fixed"]');
    if (modal) modal.remove();
    
    renderExistingSelectionAnnotations();
    toast('标注已删除', 'success');
  } catch (e) {
    toast('删除失败: ' + e.message, 'error');
  }
};

function renderDynamicAttributeInput(categoryId, attr, value) {
  const requiredMark = attr.required ? '<span style="color:var(--danger)">*</span>' : '';
  const id = `attr-${categoryId}-${attr.id}`;
  const supportSelection = attr.support_selection;
  const canAnnotate = _eventAnnotationState.canAnnotate;
  const disabledAttr = !canAnnotate ? 'disabled' : '';
  const disabledStyle = !canAnnotate ? 'style="opacity:.6;cursor:not-allowed"' : '';

  let inputHtml = '';

  if (attr.type === 'text' || attr.type === 'string') {
    inputHtml = `<input type="text" id="${id}" value="${escHtml(value || '')}" placeholder="请输入${attr.name}" 
                    onchange="updateEventAttribute('${categoryId}', '${attr.id}', this.value)" class="form-input" ${disabledAttr}>`;
  } else if (attr.type === 'textarea') {
    inputHtml = `<textarea id="${id}" rows="3" placeholder="请输入${attr.name}" 
                    onchange="updateEventAttribute('${categoryId}', '${attr.id}', this.value)" class="form-input" ${disabledAttr}>${escHtml(value || '')}</textarea>`;
  } else if (attr.type === 'number' || attr.type === 'slider') {
    if (attr.type === 'slider') {
      inputHtml = `
        <div style="display:flex;align-items:center;gap:12px">
          <input type="range" id="${id}" min="${attr.min_value || 0}" max="${attr.max_value || 1}" step="${attr.step || 0.1}" 
                 value="${value !== undefined && value !== null ? value : 0}"
                 oninput="document.getElementById('${id}-value').textContent = this.value; updateEventAttribute('${categoryId}', '${attr.id}', parseFloat(this.value))"
                 style="flex:1" ${disabledAttr}>
          <span id="${id}-value" style="min-width:36px;text-align:center;font-weight:500">${value !== undefined && value !== null ? value : 0}</span>
        </div>
      `;
    } else {
      inputHtml = `<input type="number" id="${id}" value="${value !== undefined && value !== null ? value : ''}" step="0.01" 
                      placeholder="请输入${attr.name}" 
                      onchange="updateEventAttribute('${categoryId}', '${attr.id}', parseFloat(this.value) || null)" class="form-input" ${disabledAttr}>`;
    }
  } else if (attr.type === 'checkbox' || attr.type === 'boolean') {
    inputHtml = `
      <label style="display:flex;align-items:center;gap:8px;${!canAnnotate ? 'cursor:not-allowed;opacity:.6' : 'cursor:pointer'};padding:8px 12px;background:var(--gray-50);border-radius:6px">
        <input type="checkbox" id="${id}" ${value ? 'checked' : ''} 
               onchange="updateEventAttribute('${categoryId}', '${attr.id}', this.checked)" ${disabledAttr}>
        <span style="font-weight:500">${value ? '已启用' : '未启用'}</span>
      </label>
    `;
  } else if (attr.type === 'select') {
    const options = attr.options || [];
    inputHtml = `
      <select id="${id}" onchange="updateEventAttribute('${categoryId}', '${attr.id}', this.value)" class="form-input" ${disabledAttr}>
        <option value="">请选择${attr.name}</option>
        ${options.map(opt => `
          <option value="${escHtml(opt.value)}" ${value === opt.value ? 'selected' : ''}>${escHtml(opt.label)}</option>
        `).join('')}
      </select>
    `;
  } else if (attr.type === 'datetime' || attr.type === 'datetime-local') {
    inputHtml = `<input type="datetime-local" id="${id}" value="${value || ''}" 
                    onchange="updateEventAttribute('${categoryId}', '${attr.id}', this.value)" class="form-input" ${disabledAttr}>`;
  } else if (attr.type === 'date') {
    inputHtml = `<input type="date" id="${id}" value="${value || ''}" 
                    onchange="updateEventAttribute('${categoryId}', '${attr.id}', this.value)" class="form-input" ${disabledAttr}>`;
  } else if (attr.type === 'tag_select') {
    const selectedValues = Array.isArray(value) ? value : [];
    const options = attr.options || [];
    const multi = attr.multi_select;
    
    if (multi) {
      inputHtml = `
        <div class="tag-select-container" id="${id}" data-category="${categoryId}" data-attr="${attr.id}" data-multi="true">
          <div class="selected-tags" id="${id}-tags">
            ${selectedValues.map(val => `
              <span class="tag-chip" ${!canAnnotate ? 'style="opacity:.6"' : ''}>
                ${escHtml(val)}
                ${canAnnotate ? `<button type="button" onclick="removeTag('${id}', '${escHtml(val)}')">×</button>` : ''}
              </span>
            `).join('')}
          </div>
          ${canAnnotate ? `
          <select class="form-input" style="margin-top:8px" onchange="addTagFromSelect('${id}', this.value); this.value=''">
            <option value="">添加标签...</option>
            ${options.filter(opt => !selectedValues.includes(opt.value)).map(opt => `
              <option value="${escHtml(opt.value)}">${escHtml(opt.label)}</option>
            `).join('')}
            ${attr.allow_custom ? '<option value="_custom_">+ 自定义标签</option>' : ''}
          </select>
          ` : ''}
        </div>
      `;
    } else {
      inputHtml = `
        <select id="${id}" onchange="updateEventAttribute('${categoryId}', '${attr.id}', this.value)" class="form-input" ${disabledAttr}>
          <option value="">请选择${attr.name}</option>
          ${options.map(opt => `
            <option value="${escHtml(opt.value)}" ${value === opt.value ? 'selected' : ''}>${escHtml(opt.label)}</option>
          `).join('')}
        </select>
      `;
    }
  } else if (attr.type === 'cascading_select') {
    const cascadeLevels = attr.cascade_levels || [];
    inputHtml = `
      <div class="cascade-select-container" id="${id}" data-category="${categoryId}" data-attr="${attr.id}">
        <div class="cascade-levels" style="display:flex;flex-direction:column;gap:8px">
          ${cascadeLevels.map((level, idx) => `
            <div class="cascade-level" data-level="${level.level}">
              <label style="font-size:.8rem;color:var(--gray-500);margin-bottom:4px;display:block">${escHtml(level.name)}</label>
              <select class="form-input cascade-select" 
                      id="${id}-level-${level.level}"
                      data-level="${level.level}"
                      onchange="handleCascadeChange('${categoryId}', '${attr.id}', ${level.level}, this.value)"
                      ${disabledAttr}>
                <option value="">请选择${level.name}</option>
                ${level.level === 1 ? (level.options || []).map(opt => `
                  <option value="${escHtml(opt.value)}">${escHtml(opt.label)}</option>
                `).join('') : ''}
              </select>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  } else if (attr.type === 'entity_list') {
    const entities = Array.isArray(value) ? value : [];
    const fields = attr.entity_fields || [];
    
    inputHtml = `
      <div class="entity-list-container" id="${id}" data-category="${categoryId}" data-attr="${attr.id}">
        <div class="entity-items" id="${id}-items">
          ${entities.map((entity, idx) => `
            <div class="entity-item" style="padding:12px;background:var(--gray-50);border-radius:6px;margin-bottom:8px;border:1px solid var(--gray-200)">
              <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px">
                <div style="flex:1">
                  ${fields.map(field => `
                    <div style="margin-bottom:6px">
                      <div style="font-size:.75rem;color:var(--gray-500);margin-bottom:2px">${escHtml(field.name)}</div>
                      <div style="font-size:.9rem">${entity[field.id] ? escHtml(entity[field.id]) : '-'}</div>
                    </div>
                  `).join('')}
                </div>
                ${canAnnotate ? `
                <button type="button" class="btn btn-sm btn-secondary" 
                        onclick="removeEntity('${id}', ${idx})" style="padding:4px 8px">✕</button>
                ` : ''}
              </div>
            </div>
          `).join('')}
        </div>
        ${canAnnotate ? `
        <button type="button" class="btn btn-sm btn-secondary" style="width:100%;margin-top:8px"
                onclick="openEntityModal('${id}', '${categoryId}', '${attr.id}', ${JSON.stringify(fields).replace(/"/g, '&quot;')})">
          + 添加${attr.name}
        </button>
        ` : ''}
      </div>
    `;
  } else {
    inputHtml = `<input type="text" id="${id}" value="${escHtml(value || '')}" placeholder="请输入${attr.name}" 
                    onchange="updateEventAttribute('${categoryId}', '${attr.id}', this.value)" class="form-input" ${disabledAttr}>`;
  }

  return `
    <div class="form-group attribute-item" data-category="${categoryId}" data-attr="${attr.id}" style="padding:12px;background:var(--gray-50);border-radius:8px;border:1px solid var(--gray-100)">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
        <label style="margin-bottom:0;display:flex;align-items:center;gap:6px">
          ${escHtml(attr.name)} ${requiredMark}
          ${supportSelection ? '<span style="font-size:.7rem;background:var(--primary-light);color:var(--primary);padding:2px 6px;border-radius:4px">支持划词</span>' : ''}
        </label>
      </div>
      ${inputHtml}
      ${attr.description ? `<div style="font-size:.75rem;color:var(--gray-400);margin-top:6px">${escHtml(attr.description)}</div>` : ''}
    </div>
  `;
}

window.updateEventAttribute = function(categoryId, attributeId, value) {
  if (!_eventAnnotationState.data[categoryId]) {
    _eventAnnotationState.data[categoryId] = {};
  }
  _eventAnnotationState.data[categoryId][attributeId] = value;
  updateWorkflowDisplay();
};

window.removeTag = function(containerId, value) {
  const container = document.getElementById(containerId);
  if (!container) return;
  
  const categoryId = container.dataset.category;
  const attrId = container.dataset.attr;
  
  if (!_eventAnnotationState.data[categoryId]) {
    _eventAnnotationState.data[categoryId] = {};
  }
  
  let current = _eventAnnotationState.data[categoryId][attrId] || [];
  if (!Array.isArray(current)) current = [];
  
  current = current.filter(v => v !== value);
  _eventAnnotationState.data[categoryId][attrId] = current;
  
  renderAccordionContent();
  updateWorkflowDisplay();
};

window.addTagFromSelect = function(containerId, value) {
  if (!value || value === '_custom_') {
    if (value === '_custom_') {
      const customValue = prompt('请输入自定义标签:');
      if (customValue && customValue.trim()) {
        addTag(containerId, customValue.trim());
      }
    }
    return;
  }
  addTag(containerId, value);
};

function addTag(containerId, value) {
  const container = document.getElementById(containerId);
  if (!container) return;
  
  const categoryId = container.dataset.category;
  const attrId = container.dataset.attr;
  
  if (!_eventAnnotationState.data[categoryId]) {
    _eventAnnotationState.data[categoryId] = {};
  }
  
  let current = _eventAnnotationState.data[categoryId][attrId] || [];
  if (!Array.isArray(current)) current = [];
  
  if (!current.includes(value)) {
    current.push(value);
    _eventAnnotationState.data[categoryId][attrId] = current;
  }
  
  renderAccordionContent();
  updateWorkflowDisplay();
}

window.handleCascadeChange = async function(categoryId, attrId, level, value) {
  const container = document.getElementById(`attr-${categoryId}-${attrId}`);
  if (!container) return;

  const category = _eventAnnotationState.categories.find(c => c.id === categoryId);
  const attr = category?.attributes.find(a => a.id === attrId);
  
  if (!attr || !attr.cascade_levels) return;

  const nextLevel = level + 1;
  const nextLevelSelect = document.getElementById(`attr-${categoryId}-${attrId}-level-${nextLevel}`);
  
  if (!nextLevelSelect || !value) {
    if (nextLevelSelect) {
      nextLevelSelect.innerHTML = '<option value="">请选择</option>';
    }
    updateEventAttribute(categoryId, attrId, null);
    return;
  }

  try {
    const options = await API.get(`/api/event-attributes/cascade-options/${categoryId}/${attrId}?level=${nextLevel}&parent_value=${encodeURIComponent(value)}`);
    
    nextLevelSelect.innerHTML = `
      <option value="">请选择</option>
      ${options.map(opt => `
        <option value="${escHtml(opt.value)}">${escHtml(opt.label)}</option>
      `).join('')}
    `;

    const allSelects = container.querySelectorAll('.cascade-select');
    let finalValue = value;
    allSelects.forEach(sel => {
      if (sel.value && sel.dataset.level > level) {
        finalValue = sel.value;
      }
    });
    
    updateEventAttribute(categoryId, attrId, finalValue);
  } catch (e) {
    console.error('Failed to load cascade options:', e);
  }
};

let _entityModalData = {
  containerId: null,
  categoryId: null,
  attrId: null,
  fields: [],
};

window.openEntityModal = function(containerId, categoryId, attrId, fieldsJson) {
  try {
    const fields = typeof fieldsJson === 'string' ? JSON.parse(fieldsJson) : fieldsJson;
    
    _entityModalData = {
      containerId,
      categoryId,
      attrId,
      fields,
    };

    const modal = document.createElement('div');
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.5);display:flex;align-items:center;justify-content:center;z-index:1000';
    modal.innerHTML = `
      <div class="card" style="width:500px;max-width:90vw;max-height:80vh;overflow:auto">
        <div style="padding:16px;border-bottom:1px solid var(--gray-200);display:flex;align-items:center;justify-content:space-between">
          <div style="font-weight:600">📝 添加实体</div>
          <button onclick="closeEntityModal()" style="background:none;border:none;font-size:1.2rem;cursor:pointer">✕</button>
        </div>
        <div style="padding:16px">
          ${fields.map(field => `
            <div class="form-group">
              <label>${escHtml(field.name)} ${field.required ? '<span style="color:var(--danger)">*</span>' : ''}</label>
              ${renderEntityFieldInput(field)}
            </div>
          `).join('')}
        </div>
        <div style="padding:12px 16px;border-top:1px solid var(--gray-200);display:flex;gap:8px">
          <button class="btn btn-primary" style="flex:1" onclick="saveEntity()">✓ 保存</button>
          <button class="btn btn-secondary" onclick="closeEntityModal()">取消</button>
        </div>
      </div>
    `;
    
    document.body.appendChild(modal);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeEntityModal();
    });
  } catch (e) {
    console.error('Error opening entity modal:', e);
  }
};

function renderEntityFieldInput(field) {
  const id = `entity-field-${field.id}`;
  
  if (field.type === 'textarea') {
    return `<textarea id="${id}" rows="3" class="form-input" placeholder="请输入${field.name}"></textarea>`;
  } else if (field.type === 'select' && field.options) {
    return `
      <select id="${id}" class="form-input">
        <option value="">请选择${field.name}</option>
        ${field.options.map(opt => `
          <option value="${escHtml(opt.value)}">${escHtml(opt.label)}</option>
        `).join('')}
      </select>
    `;
  } else if (field.type === 'number') {
    return `<input type="number" id="${id}" class="form-input" placeholder="请输入${field.name}">`;
  } else if (field.type === 'datetime') {
    return `<input type="datetime-local" id="${id}" class="form-input">`;
  } else {
    return `<input type="text" id="${id}" class="form-input" placeholder="请输入${field.name}">`;
  }
}

window.saveEntity = function() {
  const { containerId, categoryId, attrId, fields } = _entityModalData;
  
  const entity = {};
  let hasError = false;
  
  for (const field of fields) {
    const input = document.getElementById(`entity-field-${field.id}`);
    const value = input?.value?.trim() || '';
    
    if (field.required && !value) {
      toast(`${field.name} 为必填项`, 'warning');
      hasError = true;
      break;
    }
    
    entity[field.id] = value || null;
  }
  
  if (hasError) return;

  if (!_eventAnnotationState.data[categoryId]) {
    _eventAnnotationState.data[categoryId] = {};
  }
  
  let entities = _eventAnnotationState.data[categoryId][attrId] || [];
  if (!Array.isArray(entities)) entities = [];
  
  entities.push(entity);
  _eventAnnotationState.data[categoryId][attrId] = entities;
  
  closeEntityModal();
  renderAccordionContent();
  toast('实体已添加', 'success');
};

window.closeEntityModal = function() {
  const modals = document.querySelectorAll('[style*="position:fixed"]');
  modals.forEach(m => {
    if (m.querySelector('.entity-list-container') || m.querySelector('[id^="entity-field-"]')) {
      m.remove();
    }
  });
  _entityModalData = { containerId: null, categoryId: null, attrId: null, fields: [] };
};

window.removeEntity = function(containerId, index) {
  const container = document.getElementById(containerId);
  if (!container) return;
  
  const categoryId = container.dataset.category;
  const attrId = container.dataset.attr;
  
  if (!_eventAnnotationState.data[categoryId] || !Array.isArray(_eventAnnotationState.data[categoryId][attrId])) {
    return;
  }
  
  _eventAnnotationState.data[categoryId][attrId].splice(index, 1);
  renderAccordionContent();
};

window.saveEventAnnotation = async function () {
  const item = _annotateState.items[_annotateState.currentIndex];
  const annotator = document.getElementById('event-annotator')?.value.trim() || 'anonymous';

  try {
    const saveData = {};
    for (const [catKey, catData] of Object.entries(_eventAnnotationState.data)) {
      if (catData && Object.keys(catData).length > 0) {
        saveData[catKey] = catData;
      }
    }

    if (Object.keys(saveData).length > 0) {
      await API.post(`/api/event-attributes/save-complete-annotation/${item.id}`, saveData, { annotator });
    }

    await API.post(
      `/api/datasets/${_annotateState.datasetId}/items/${item.id}/annotate`,
      { annotation: saveData, annotator }
    );

    toast('事件属性已保存', 'success');

    const nextPending = _annotateState.items.findIndex((it, i) => i > _annotateState.currentIndex && it.status === 'pending');
    if (nextPending !== -1) {
      _annotateState.currentIndex = nextPending;
    } else if (_annotateState.currentIndex < _annotateState.items.length - 1) {
      _annotateState.currentIndex++;
    }
    renderAnnotateUI(document.getElementById('main-content'));
  } catch (e) {
    toast(e.message, 'error');
  }
};

window.resetEventAnnotation = function () {
  if (!confirm('确定要重置当前所有事件属性吗？')) return;
  _eventAnnotationState.data = {};
  _eventAnnotationState.selectionAnnotations = [];
  _eventAnnotationState.currentCategory = 0;
  renderAnnotateUI(document.getElementById('main-content'));
  toast('已重置', 'info');
};

window.reviewEventItem = async function (approved) {
  const item = _annotateState.items[_annotateState.currentIndex];
  try {
    await API.post(`/api/datasets/${_annotateState.datasetId}/items/${item.id}/review?approved=${approved}`);
    item.status = approved ? 'reviewed' : 'rejected';
    toast(approved ? '已通过审核' : '已拒绝', approved ? 'success' : 'error');
    renderAnnotateUI(document.getElementById('main-content'));
  } catch (e) {
    toast(e.message, 'error');
  }
};


const ERROR_TYPE_LABELS = {
  missing_annotation: '标注缺失',
  incorrect_label: '标签错误',
  incomplete_annotation: '标注不完整',
  inconsistent_annotation: '标注不一致',
  boundary_error: '边界错误',
  classification_error: '分类错误',
  other_error: '其他错误'
};

let _analyticsCharts = {};

register('#/analytics', renderAnalyticsPage);
register('#/analytics/', renderAnalyticsPage);
register('#/analytics-dataset', renderAnalyticsDatasetPage);

async function renderAnalyticsPage() {
  const main = document.getElementById('main-content');
  main.innerHTML = `<div class="spinner" style="margin:60px auto;display:block"></div>`;

  const datasets = await API.get('/api/datasets/all').catch(() => []);
  const projects = await API.get('/api/projects').catch(() => []);
  const projectsMap = {};
  projects.forEach(p => { projectsMap[p.id] = p; });

  const reviewedDatasets = datasets.filter(d => d.status === 'reviewed' || d.status === 'rejected');

  main.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:24px">
      <div>
        <h1 style="font-size:1.5rem;font-weight:700">📊 数据分析中心</h1>
        <p style="color:var(--gray-500);font-size:.9rem;margin-top:4px">查看审核统计、错误类型分析和标注一致性</p>
      </div>
    </div>

    ${renderOverviewStats(datasets)}

    <div class="card" style="margin-bottom:24px">
      <div class="card-header">
        <span class="card-title">📋 已审核数据集</span>
        <span style="color:var(--gray-400);font-size:.85rem">${reviewedDatasets.length} 个数据集</span>
      </div>
      ${reviewedDatasets.length === 0 ? `
        <div class="empty-state" style="padding:40px">
          <p>暂无已审核的数据集</p>
        </div>
      ` : `
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>数据集名称</th>
                <th>所属项目</th>
                <th>数据条目</th>
                <th>审核状态</th>
                <th>审核进度</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              ${reviewedDatasets.map(ds => {
                const project = projectsMap[ds.project_id];
                const total = ds.item_count || 0;
                const reviewed = ds.reviewed_count || 0;
                const progress = total > 0 ? Math.round((reviewed / total) * 100) : 0;
                
                return `
                  <tr>
                    <td style="font-weight:500">${escHtml(ds.name)}</td>
                    <td>${project ? escHtml(project.name) : '-'}</td>
                    <td>
                      <div style="font-size:.9rem">
                        <span style="color:var(--success)">${ds.approved_count || 0} 通过</span> / 
                        <span style="color:var(--danger)">${ds.rejected_count || 0} 拒绝</span> / 
                        <span>${total} 总数</span>
                      </div>
                    </td>
                    <td><span class="badge ${DATASET_STATUS_BADGE[ds.status]}">${DATASET_STATUS_LABELS[ds.status]}</span></td>
                    <td>
                      <div style="display:flex;align-items:center;gap:8px">
                        <div class="progress-bar" style="flex:1;height:8px">
                          <div class="progress-fill" style="width:${progress}%;height:100%"></div>
                        </div>
                        <span style="font-size:.85rem;color:var(--gray-500)">${progress}%</span>
                      </div>
                    </td>
                    <td>
                      <button class="btn btn-sm btn-primary" onclick="navigate('#/analytics-dataset/${ds.id}')">📊 分析</button>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      `}
    </div>
  `;
}

function renderOverviewStats(datasets) {
  const total = datasets.length;
  const submitted = datasets.filter(d => d.status === 'submitted').length;
  const reviewed = datasets.filter(d => d.status === 'reviewed').length;
  const rejected = datasets.filter(d => d.status === 'rejected').length;

  let totalItems = 0;
  let totalApproved = 0;
  let totalRejected = 0;
  datasets.forEach(d => {
    totalItems += d.item_count || 0;
    totalApproved += d.approved_count || 0;
    totalRejected += d.rejected_count || 0;
  });

  return `
    <div class="grid grid-4" style="margin-bottom:24px">
      <div class="stat-box">
        <div class="stat-num">${total}</div>
        <div class="stat-label">总数据集</div>
      </div>
      <div class="stat-box">
        <div class="stat-num" style="color:var(--warning)">${submitted}</div>
        <div class="stat-label">待审核</div>
      </div>
      <div class="stat-box">
        <div class="stat-num" style="color:var(--success)">${reviewed}</div>
        <div class="stat-label">已通过</div>
      </div>
      <div class="stat-box">
        <div class="stat-num" style="color:var(--danger)">${rejected}</div>
        <div class="stat-label">已退回</div>
      </div>
    </div>
    <div class="grid grid-3" style="margin-bottom:24px">
      <div class="stat-box">
        <div class="stat-num" style="font-size:1.5rem">${totalItems}</div>
        <div class="stat-label">总数据条目</div>
      </div>
      <div class="stat-box">
        <div class="stat-num" style="font-size:1.5rem;color:var(--success)">${totalApproved}</div>
        <div class="stat-label">已通过条目</div>
      </div>
      <div class="stat-box">
        <div class="stat-num" style="font-size:1.5rem;color:var(--danger)">${totalRejected}</div>
        <div class="stat-label">已拒绝条目</div>
      </div>
    </div>
  `;
}

async function renderAnalyticsDatasetPage(hash) {
  const datasetId = parseInt(hash.split('/')[2]);
  const main = document.getElementById('main-content');
  main.innerHTML = `<div class="spinner" style="margin:60px auto;display:block"></div>`;

  const [dataset, errorStats, consistencyStats, reviewHistory] = await Promise.all([
    API.get(`/api/datasets/${datasetId}`).catch(() => null),
    API.get(`/api/datasets/${datasetId}/error-type-stats`).catch(() => null),
    API.get(`/api/datasets/${datasetId}/annotation-consistency`).catch(() => null),
    API.get(`/api/datasets/${datasetId}/review-history`).catch(() => null),
  ]);

  if (!dataset) {
    main.innerHTML = '<div class="empty-state"><p>数据集不存在</p></div>';
    return;
  }

  main.innerHTML = `
    <div class="breadcrumb">
      <a href="#/analytics">数据分析中心</a>
      <span>›</span>
      <span>${escHtml(dataset.name)}</span>
    </div>

    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:24px">
      <div>
        <h1 style="font-size:1.4rem;font-weight:700">📊 ${escHtml(dataset.name)} - 数据分析</h1>
        <p style="color:var(--gray-500);font-size:.9rem;margin-top:4px">
          状态: <span class="badge ${DATASET_STATUS_BADGE[dataset.status]}">${DATASET_STATUS_LABELS[dataset.status]}</span>
          &nbsp;|&nbsp;
          数据条目: ${dataset.item_count || 0}
        </p>
      </div>
    </div>

    ${renderDatasetOverviewStats(dataset)}

    <div class="grid grid-2" style="margin-bottom:24px">
      <div class="card">
        <div class="card-header">
          <span class="card-title">📈 错误类型统计</span>
        </div>
        <div style="height:300px;padding:16px">
          <canvas id="error-type-chart"></canvas>
        </div>
        ${errorStats ? renderErrorTypeTable(errorStats) : ''}
      </div>
      <div class="card">
        <div class="card-header">
          <span class="card-title">📊 标注一致性分析</span>
        </div>
        <div style="height:300px;padding:16px">
          <canvas id="consistency-chart"></canvas>
        </div>
        ${consistencyStats ? renderConsistencyTable(consistencyStats) : ''}
      </div>
    </div>

    ${renderReviewHistory(reviewHistory)}

    ${renderHeatmapSection(dataset)}
  `;

  setTimeout(() => {
    renderErrorTypeChart(errorStats);
    renderConsistencyChart(consistencyStats);
  }, 100);
}

function renderDatasetOverviewStats(dataset) {
  const total = dataset.item_count || 0;
  const reviewed = dataset.reviewed_count || 0;
  const approved = dataset.approved_count || 0;
  const rejected = dataset.rejected_count || 0;
  const pending = total - reviewed;
  
  const approvalRate = total > 0 ? Math.round((approved / total) * 100) : 0;
  const rejectionRate = total > 0 ? Math.round((rejected / total) * 100) : 0;

  return `
    <div class="grid grid-4" style="margin-bottom:24px">
      <div class="stat-box">
        <div class="stat-num" style="font-size:1.5rem">${total}</div>
        <div class="stat-label">总数据</div>
      </div>
      <div class="stat-box">
        <div class="stat-num" style="font-size:1.5rem;color:var(--success)">${approved}</div>
        <div class="stat-label">已通过 (${approvalRate}%)</div>
      </div>
      <div class="stat-box">
        <div class="stat-num" style="font-size:1.5rem;color:var(--danger)">${rejected}</div>
        <div class="stat-label">已拒绝 (${rejectionRate}%)</div>
      </div>
      <div class="stat-box">
        <div class="stat-num" style="font-size:1.5rem;color:var(--gray-400)">${pending}</div>
        <div class="stat-label">待审核</div>
      </div>
    </div>
    ${dataset.required_review_levels && dataset.required_review_levels.length > 1 ? `
    <div class="card" style="margin-bottom:24px;padding:16px">
      <div style="font-weight:600;margin-bottom:12px">📋 多级审核进度</div>
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
        ${dataset.required_review_levels.map((level, idx) => {
          const isCompleted = 
            (level === 'first_review' && dataset.first_review_completed) ||
            (level === 'second_review' && dataset.second_review_completed) ||
            (level === 'final_review' && dataset.final_review_completed);
          const isCurrent = dataset.current_review_level === level;
          
          let statusClass = 'badge-gray';
          let statusIcon = '○';
          if (isCompleted) {
            statusClass = 'badge-success';
            statusIcon = '✓';
          } else if (isCurrent) {
            statusClass = 'badge-warning';
            statusIcon = '▶';
          }
          
          return `
            <div style="display:flex;align-items:center;gap:4px">
              ${idx > 0 ? '<span style="color:var(--gray-400)">→</span>' : ''}
              <span class="badge ${statusClass}">${statusIcon} ${REVIEW_LEVEL_LABELS[level] || level}</span>
            </div>
          `;
        }).join('')}
      </div>
    </div>
    ` : ''}
  `;
}

function renderErrorTypeTable(errorStats) {
  if (!errorStats || !errorStats.error_stats) return '';
  
  const stats = errorStats.error_stats;
  const entries = Object.entries(stats).filter(([key, value]) => value.count > 0);
  
  if (entries.length === 0) {
    return `
      <div style="padding:16px;text-align:center;color:var(--gray-400)">
        暂无错误类型统计数据
      </div>
    `;
  }

  return `
    <div style="padding:0 16px 16px">
      <div style="font-size:.85rem;font-weight:600;margin-bottom:8px">详细统计</div>
      <div class="table-wrap" style="max-height:200px;overflow-y:auto">
        <table style="font-size:.85rem">
          <thead>
            <tr>
              <th>错误类型</th>
              <th>数量</th>
              <th>占比</th>
            </tr>
          </thead>
          <tbody>
            ${entries.map(([key, value]) => `
              <tr>
                <td style="font-weight:500">${value.label || ERROR_TYPE_LABELS[key] || key}</td>
                <td>${value.count}</td>
                <td>
                  <div style="display:flex;align-items:center;gap:8px">
                    <div class="progress-bar" style="flex:1;height:6px">
                      <div class="progress-fill" style="width:${value.percentage}%;height:100%"></div>
                    </div>
                    <span>${value.percentage}%</span>
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderConsistencyTable(consistencyStats) {
  if (!consistencyStats || !consistencyStats.consistency_matrix) return '';
  
  const matrix = consistencyStats.consistency_matrix;
  const entries = Object.entries(matrix);
  
  if (entries.length === 0) {
    return `
      <div style="padding:16px;text-align:center;color:var(--gray-400)">
        暂无标注一致性分析数据（需要至少2级审核）
      </div>
    `;
  }

  return `
    <div style="padding:0 16px 16px">
      <div style="font-size:.85rem;font-weight:600;margin-bottom:8px">一致性详情</div>
      <div style="font-size:.85rem;color:var(--gray-600);margin-bottom:8px">
        整体一致性: <span style="font-weight:600;color:${consistencyStats.overall_consistency >= 80 ? 'var(--success)' : consistencyStats.overall_consistency >= 60 ? 'var(--warning)' : 'var(--danger)'}">${consistencyStats.overall_consistency}%</span>
      </div>
      <div class="table-wrap" style="max-height:200px;overflow-y:auto">
        <table style="font-size:.85rem">
          <thead>
            <tr>
              <th>对比级别</th>
              <th>一致数量</th>
              <th>不一致数量</th>
              <th>一致率</th>
            </tr>
          </thead>
          <tbody>
            ${entries.map(([key, value]) => {
              const [level1, level2] = key.split('_vs_');
              const label1 = REVIEW_LEVEL_LABELS[level1] || level1;
              const label2 = REVIEW_LEVEL_LABELS[level2] || level2;
              
              return `
                <tr>
                  <td style="font-weight:500">${label1} vs ${label2}</td>
                  <td style="color:var(--success)">${value.matches}</td>
                  <td style="color:var(--danger)">${value.mismatches}</td>
                  <td>
                    <span class="badge ${value.consistency_rate >= 80 ? 'badge-success' : value.consistency_rate >= 60 ? 'badge-warning' : 'badge-danger'}">
                      ${value.consistency_rate}%
                    </span>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderReviewHistory(reviewHistory) {
  if (!reviewHistory || !reviewHistory.review_history || reviewHistory.review_history.length === 0) {
    return '';
  }

  const history = reviewHistory.review_history;

  return `
    <div class="card" style="margin-bottom:24px">
      <div class="card-header">
        <span class="card-title">📜 审核历史记录</span>
        <span style="color:var(--gray-400);font-size:.85rem">${history.length} 条记录</span>
      </div>
      <div style="max-height:300px;overflow-y:auto">
        ${history.map(record => `
          <div style="padding:12px 16px;border-bottom:1px solid var(--gray-100);display:flex;align-items:flex-start;gap:12px">
            <div style="width:12px;height:12px;border-radius:50%;margin-top:6px;flex-shrink:0;background:${record.approved ? 'var(--success)' : 'var(--danger)'}"></div>
            <div style="flex:1">
              <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px">
                <span class="badge ${record.approved ? 'badge-success' : 'badge-danger'}">
                  ${record.approved ? '✓ 通过' : '✗ 拒绝'}
                </span>
                <span class="badge badge-info">${REVIEW_LEVEL_LABELS[record.review_level] || record.review_level}</span>
                <span style="font-weight:500">${record.reviewer}</span>
              </div>
              ${record.data_item_id ? `<div style="font-size:.85rem;color:var(--gray-600);margin-bottom:4px">数据项 #${record.data_item_id}</div>` : ''}
              ${record.reject_reason ? `<div style="font-size:.85rem;color:var(--danger);margin-bottom:4px">原因: ${escHtml(record.reject_reason)}</div>` : ''}
              ${record.error_types && record.error_types.length > 0 ? `
                <div style="font-size:.8rem;color:var(--gray-500);margin-bottom:4px">
                  错误类型: ${record.error_types.map(t => ERROR_TYPE_LABELS[t] || t).join(', ')}
                </div>
              ` : ''}
              ${record.review_comments ? `<div style="font-size:.85rem;color:var(--gray-600)">备注: ${escHtml(record.review_comments)}</div>` : ''}
              <div style="font-size:.75rem;color:var(--gray-400);margin-top:4px">
                ${new Date(record.created_at).toLocaleString('zh-CN')}
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

function renderHeatmapSection(dataset) {
  if (!dataset || !dataset.required_review_levels || dataset.required_review_levels.length < 2) {
    return '';
  }

  const levels = dataset.required_review_levels;

  return `
    <div class="card" style="margin-bottom:24px">
      <div class="card-header">
        <span class="card-title">🔥 标注一致性热力图</span>
      </div>
      <div style="padding:16px">
        <div style="font-size:.85rem;color:var(--gray-500);margin-bottom:16px">
          显示不同审核级别之间的标注一致性分布（示例数据，实际数据需要每条数据的详细对比）
        </div>
        <div style="width:100%;overflow-x:auto">
          <table style="width:100%;border-collapse:collapse">
            <thead>
              <tr>
                <th style="padding:8px;text-align:center;border:1px solid var(--gray-200);background:var(--gray-50)">
                </th>
                ${levels.map(level => `
                  <th style="padding:8px;text-align:center;border:1px solid var(--gray-200);background:var(--gray-50)">
                    ${REVIEW_LEVEL_LABELS[level] || level}
                  </th>
                `).join('')}
              </tr>
            </thead>
            <tbody>
              ${levels.map((level1, i) => `
                <tr>
                  <td style="padding:8px;text-align:center;border:1px solid var(--gray-200);background:var(--gray-50);font-weight:500">
                    ${REVIEW_LEVEL_LABELS[level1] || level1}
                  </td>
                  ${levels.map((level2, j) => {
                    const isSame = i === j;
                    let bgColor = 'var(--gray-50)';
                    let textColor = 'var(--gray-400)';
                    let value = '-';
                    
                    if (!isSame) {
                      value = 'N/A';
                      bgColor = 'var(--gray-100)';
                    }
                    
                    return `
                      <td style="padding:16px;text-align:center;border:1px solid var(--gray-200);background:${bgColor};color:${textColor}">
                        ${isSame ? '<span style="font-weight:600">100%</span>' : value}
                      </td>
                    `;
                  }).join('')}
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        <div style="display:flex;align-items:center;gap:16px;margin-top:16px;font-size:.8rem">
          <div style="display:flex;align-items:center;gap:4px">
            <div style="width:20px;height:20px;background:var(--success);border-radius:2px;opacity:0.3"></div>
            <span>低一致性</span>
          </div>
          <div style="display:flex;align-items:center;gap:4px">
            <div style="width:20px;height:20px;background:var(--success);border-radius:2px;opacity:0.6"></div>
            <span>中一致性</span>
          </div>
          <div style="display:flex;align-items:center;gap:4px">
            <div style="width:20px;height:20px;background:var(--success);border-radius:2px;opacity:1"></div>
            <span>高一致性</span>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderErrorTypeChart(errorStats) {
  const canvas = document.getElementById('error-type-chart');
  if (!canvas) return;

  if (_analyticsCharts.errorType) {
    _analyticsCharts.errorType.destroy();
  }

  if (!errorStats || !errorStats.error_stats) {
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#9ca3af';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('暂无错误类型统计数据', canvas.width / 2, canvas.height / 2);
    return;
  }

  const stats = errorStats.error_stats;
  const labels = [];
  const data = [];
  const colors = [];
  
  const colorPalette = [
    '#ef4444', '#f97316', '#eab308', '#22c55e', 
    '#14b8a6', '#3b82f6', '#8b5cf6', '#ec4899'
  ];

  Object.entries(stats).forEach(([key, value], index) => {
    if (value.count > 0) {
      labels.push(value.label || ERROR_TYPE_LABELS[key] || key);
      data.push(value.count);
      colors.push(colorPalette[index % colorPalette.length]);
    }
  });

  if (labels.length === 0) {
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#9ca3af';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('暂无错误类型统计数据', canvas.width / 2, canvas.height / 2);
    return;
  }

  const ctx = canvas.getContext('2d');
  _analyticsCharts.errorType = new Chart(ctx, {
    type: 'pie',
    data: {
      labels: labels,
      datasets: [{
        data: data,
        backgroundColor: colors,
        borderWidth: 2,
        borderColor: '#ffffff'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            font: { size: 11 },
            padding: 12
          }
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              const total = context.dataset.data.reduce((a, b) => a + b, 0);
              const percentage = Math.round((context.raw / total) * 100);
              return `${context.label}: ${context.raw} (${percentage}%)`;
            }
          }
        }
      }
    }
  });
}

function renderConsistencyChart(consistencyStats) {
  const canvas = document.getElementById('consistency-chart');
  if (!canvas) return;

  if (_analyticsCharts.consistency) {
    _analyticsCharts.consistency.destroy();
  }

  if (!consistencyStats || !consistencyStats.consistency_matrix) {
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#9ca3af';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('需要至少2级审核才能显示一致性分析', canvas.width / 2, canvas.height / 2);
    return;
  }

  const matrix = consistencyStats.consistency_matrix;
  const entries = Object.entries(matrix);

  if (entries.length === 0) {
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#9ca3af';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('需要至少2级审核才能显示一致性分析', canvas.width / 2, canvas.height / 2);
    return;
  }

  const labels = [];
  const consistencyData = [];
  const mismatchData = [];

  entries.forEach(([key, value]) => {
    const [level1, level2] = key.split('_vs_');
    const label1 = REVIEW_LEVEL_LABELS[level1] || level1;
    const label2 = REVIEW_LEVEL_LABELS[level2] || level2;
    labels.push(`${label1} vs ${label2}`);
    consistencyData.push(value.consistency_rate);
    mismatchData.push(100 - value.consistency_rate);
  });

  const ctx = canvas.getContext('2d');
  _analyticsCharts.consistency = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [
        {
          label: '一致 (%)',
          data: consistencyData,
          backgroundColor: '#22c55e',
          borderWidth: 0
        },
        {
          label: '不一致 (%)',
          data: mismatchData,
          backgroundColor: '#ef4444',
          borderWidth: 0
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: {
          stacked: true,
          ticks: { font: { size: 11 } }
        },
        y: {
          stacked: true,
          beginAtZero: true,
          max: 100,
          ticks: { 
            font: { size: 11 },
            callback: function(value) {
              return value + '%';
            }
          }
        }
      },
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            font: { size: 11 },
            padding: 12
          }
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              return `${context.dataset.label}: ${context.raw.toFixed(1)}%`;
            }
          }
        }
      }
    }
  });
}
