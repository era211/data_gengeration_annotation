let _reviewState = {
  datasetId: null,
  dataset: null,
  project: null,
  items: [],
  currentIndex: 0,
  reviewStats: null,
};

let _usersPageTab = 'users';
let _analyticsCharts = {};
let _pendingReviewItem = null;
let _pendingCompleteReview = null;

function getReviewState() {
  return { ..._reviewState };
}

function setReviewState(newState) {
  _reviewState = { ..._reviewState, ...newState };
}

function resetReviewState() {
  _reviewState = {
    datasetId: null,
    dataset: null,
    project: null,
    items: [],
    currentIndex: 0,
    reviewStats: null,
  };
}

function getUsersPageTab() {
  return _usersPageTab;
}

function setUsersPageTab(tab) {
  _usersPageTab = tab;
}

function getAnalyticsCharts() {
  return { ..._analyticsCharts };
}

function setAnalyticsChart(key, chart) {
  _analyticsCharts[key] = chart;
}

function resetAnalyticsCharts() {
  _analyticsCharts = {};
}

function getPendingReviewItem() {
  return _pendingReviewItem;
}

function setPendingReviewItem(item) {
  _pendingReviewItem = item;
}

function getPendingCompleteReview() {
  return _pendingCompleteReview;
}

function setPendingCompleteReview(review) {
  _pendingCompleteReview = review;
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
