const routes = {};

function register(hash, fn) { 
  routes[hash] = fn; 
}

function navigate(hash) { 
  window.location.hash = hash; 
}

function updateNavigationVisibility() {
  const isAnnotatorUser = isAnnotator();
  const isReviewerUser = isReviewer();
  const isAdminUser = isAdmin();
  
  const reviewNavLink = document.getElementById('review-nav-link');
  const analyticsNavLink = document.getElementById('analytics-nav-link');
  const projectsNavLink = document.querySelector('.header-nav a[href="#/projects"]');
  const usersNavLink = document.getElementById('users-nav-link');
  const helpNavLink = document.getElementById('help-nav-link');
  
  if (reviewNavLink) {
    if (isAnnotatorUser) {
      reviewNavLink.style.display = 'none';
    } else {
      reviewNavLink.style.display = '';
    }
  }
  
  if (analyticsNavLink) {
    if (isAnnotatorUser) {
      analyticsNavLink.style.display = 'none';
    } else {
      analyticsNavLink.style.display = '';
    }
  }
  
  if (projectsNavLink) {
    if (isReviewerUser && !isAdminUser) {
      projectsNavLink.style.display = 'none';
    } else {
      projectsNavLink.style.display = '';
    }
  }
  
  if (usersNavLink) {
    if (isAdminUser) {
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
  const isAnnotatorUser = isAnnotator();
  const isReviewerUser = isReviewer();
  const isAdminUser = isAdmin();
  
  if (isReviewerUser && !isAdminUser) {
    return '#/review';
  }
  return '#/projects';
}

function isPageAccessible(hash) {
  const isAnnotatorUser = isAnnotator();
  const isReviewerUser = isReviewer();
  const isAdminUser = isAdmin();
  
  const annotatorPages = ['#/', '#/projects', '#/project', '#/dataset', '#/annotate', '#/help'];
  const reviewerPages = ['#/', '#/review', '#/review-dataset', '#/analytics', '#/analytics-dataset', '#/help'];
  const adminPages = ['#/', '#/projects', '#/project', '#/dataset', '#/annotate', '#/review', '#/review-dataset', '#/analytics', '#/analytics-dataset', '#/users', '#/help'];
  
  if (isAdminUser) {
    return true;
  }
  
  if (isReviewerUser) {
    return reviewerPages.some(p => hash === p || hash.startsWith(p + '/'));
  }
  
  if (isAnnotatorUser) {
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

function initRouter() {
  window.addEventListener('hashchange', renderWithAuth);
  window.addEventListener('load', async () => {
    await checkAuth();
    renderWithAuth();
  });
}
