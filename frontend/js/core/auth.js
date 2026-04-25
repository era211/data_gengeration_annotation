const _authState = {
  currentUser: null,
  isAuthenticated: false,
  initialized: false,
};

function getAuthState() {
  return { ..._authState };
}

function isAnnotator() {
  if (!_authState.isAuthenticated) return false;
  const role = _authState.currentUser?.role;
  return role === 'annotator' || role === 'admin';
}

function isReviewer() {
  if (!_authState.isAuthenticated) return false;
  const role = _authState.currentUser?.role;
  return role === 'first_reviewer' || role === 'second_reviewer' || role === 'admin';
}

function isFirstReviewer() {
  if (!_authState.isAuthenticated) return false;
  const role = _authState.currentUser?.role;
  return role === 'first_reviewer' || role === 'admin';
}

function isSecondReviewer() {
  if (!_authState.isAuthenticated) return false;
  const role = _authState.currentUser?.role;
  return role === 'second_reviewer' || role === 'admin';
}

function isAdmin() {
  if (!_authState.isAuthenticated) return false;
  return _authState.currentUser?.role === 'admin';
}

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
    if (_authState.isAuthenticated && (isReviewer() || isAdmin())) {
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
    const role = _authState.currentUser.role;
    userInfoEl.innerHTML = `
      <span class="badge ${ROLE_BADGE_COLORS[role]}" style="font-size:.75rem">${ROLE_LABELS_SHORT[role]}</span>
      <span style="font-size:.9rem;font-weight:500">${_authState.currentUser.username}</span>
      <button class="btn btn-sm btn-secondary" onclick="logout()">退出登录</button>
    `;
  } else {
    userInfoEl.innerHTML = `
      <span style="font-size:.8rem;color:var(--gray-400)">Dataset Annotation Platform v1.0</span>
    `;
  }
}

async function login(username, password) {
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
}

async function logout() {
  try {
    await API.post('/api/auth/logout');
  } catch (e) {
    console.error('Logout error:', e);
  }
  
  _authState.currentUser = null;
  _authState.isAuthenticated = false;
  updateHeaderWithUserInfo();
  navigate('#/login');
}
