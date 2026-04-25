function renderUsersPage() {
  if (!isAdmin()) {
    document.getElementById('main-content').innerHTML = '<div class="empty-state"><p>您没有权限访问此页面</p></div>';
    return;
  }

  const main = document.getElementById('main-content');
  main.innerHTML = `<div class="spinner" style="margin:60px auto;display:block"></div>`;

  API.get('/api/users').then(users => {
    const projectsPromise = API.get('/api/projects').catch(() => []);
    const datasetsPromise = API.get('/api/datasets/all').catch(() => []);

    Promise.all([projectsPromise, datasetsPromise]).then(([projects, datasets]) => {
      const projectsMap = {};
      projects.forEach(p => { projectsMap[p.id] = p; });

      const datasetsMap = {};
      datasets.forEach(ds => { datasetsMap[ds.id] = ds; });

      main.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:24px">
          <div>
            <h1 style="font-size:1.5rem;font-weight:700">👥 用户管理</h1>
            <p style="color:var(--gray-500);font-size:.9rem;margin-top:4px">管理系统用户和权限</p>
          </div>
        </div>

        <div class="card" style="margin-bottom:24px">
          <div style="display:flex;gap:16px;border-bottom:1px solid var(--gray-200);padding:0 16px">
            <button 
              class="tab-btn ${_usersPageTab === 'users' ? 'active' : ''}" 
              onclick="switchUsersTab('users')"
            >
              📋 用户列表
            </button>
            <button 
              class="tab-btn ${_usersPageTab === 'assign' ? 'active' : ''}" 
              onclick="switchUsersTab('assign')"
            >
              🎯 任务分配
            </button>
            <button 
              class="tab-btn ${_usersPageTab === 'reports' ? 'active' : ''}" 
              onclick="switchUsersTab('reports')"
            >
              📊 工作报告
            </button>
            <button 
              class="tab-btn ${_usersPageTab === 'disputes' ? 'active' : ''}" 
              onclick="switchUsersTab('disputes')"
            >
              ⚖️ 争议处理
            </button>
          </div>

          <div id="users-tab-content" style="padding:16px">
            ${renderUsersContent(users, projects, datasets, projectsMap, datasetsMap)}
          </div>
        </div>
      `;

      initAllDisputeButtons();
    });
  }).catch(() => {
    main.innerHTML = '<div class="empty-state"><p>加载用户列表失败</p></div>';
  });
}

function renderUsersContent(users, projects, datasets, projectsMap, datasetsMap) {
  if (_usersPageTab === 'users') {
    return renderUsersListContent(users);
  } else if (_usersPageTab === 'assign') {
    return renderTaskAssignmentContent(projects, datasets, projectsMap, users, datasetsMap);
  } else if (_usersPageTab === 'reports') {
    return renderWorkReportsContent(users, projects, datasets);
  } else if (_usersPageTab === 'disputes') {
    return renderDisputesContent(datasets, projectsMap);
  }
  return renderUsersListContent(users);
}

function renderUsersListContent(users) {
  const reviewers = users.filter(u => isReviewerRole(u.role));
  const annotators = users.filter(u => u.role === 'annotator');
  const admins = users.filter(u => u.role === 'admin');

  return `
    <div class="grid grid-3" style="margin-bottom:24px">
      <div class="stat-box">
        <div class="stat-num">${admins.length}</div>
        <div class="stat-label">管理员</div>
      </div>
      <div class="stat-box">
        <div class="stat-num" style="color:var(--primary)">${reviewers.length}</div>
        <div class="stat-label">审核员</div>
      </div>
      <div class="stat-box">
        <div class="stat-num" style="color:var(--success)">${annotators.length}</div>
        <div class="stat-label">标注员</div>
      </div>
    </div>

    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>用户名</th>
            <th>角色</th>
            <th>注册时间</th>
            <th>最后登录</th>
            <th>状态</th>
          </tr>
        </thead>
        <tbody>
          ${users.map(u => `
            <tr>
              <td>${u.id}</td>
              <td style="font-weight:500">${escHtml(u.username)}</td>
              <td>
                <span class="badge ${getRoleBadgeClass(u.role)}">
                  ${ROLE_LABELS[u.role]}
                </span>
              </td>
              <td style="color:var(--gray-500);font-size:.85rem">
                ${u.created_at ? new Date(u.created_at).toLocaleDateString('zh-CN') : '-'}
              </td>
              <td style="color:var(--gray-500);font-size:.85rem">
                ${u.last_login ? new Date(u.last_login).toLocaleString('zh-CN') : '未登录'}
              </td>
              <td>
                <span class="badge ${u.is_active ? 'badge-success' : 'badge-danger'}">
                  ${u.is_active ? '正常' : '禁用'}
                </span>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function getRoleBadgeClass(role) {
  switch (role) {
    case 'admin': return 'badge-danger';
    case 'reviewer': return 'badge-primary';
    case 'first_reviewer': return 'badge-info';
    case 'second_reviewer': return 'badge-info';
    case 'annotator': return 'badge-success';
    default: return 'badge-gray';
  }
}

function switchUsersTab(tabName) {
  _usersPageTab = tabName;
  renderUsersPage();
}

function renderTaskAssignmentContent(projects, datasets, projectsMap, users, datasetsMap) {
  const reviewers = users.filter(u => isReviewerRole(u.role));
  const firstReviewers = users.filter(u => u.role === 'first_reviewer');
  const secondReviewers = users.filter(u => u.role === 'second_reviewer');
  const generalReviewers = users.filter(u => u.role === 'reviewer');

  const datasetsWithStatus = datasets.filter(ds => 
    ds.status === 'submitted' || 
    ds.status === 'pending_first_review' ||
    ds.status === 'pending_second_review'
  );

  const datasetsWithDisputes = datasets.filter(ds => 
    ds.status === 'disputed' || 
    ds.has_disputes
  );

  if (reviewers.length === 0) {
    return `
      <div class="empty-state">
        <p>暂无审核员用户</p>
        <p style="font-size:.9rem;color:var(--gray-500);margin-top:8px">请先创建审核员账号，然后再进行任务分配</p>
      </div>
    `;
  }

  return `
    <div class="card" style="margin-bottom:24px;padding:16px;background:var(--info-light);border:1px solid var(--info)">
      <div style="display:flex;align-items:center;gap:12px">
        <div style="font-size:1.5rem">ℹ️</div>
        <div>
          <div style="font-weight:600;color:var(--info)">多级审核任务分配说明</div>
          <div style="font-size:.9rem;color:var(--info);margin-top:4px">
            审核任务需要逐级分配：<strong>初审员 → 复审员</strong>。每个阶段审核通过后才能进入下一阶段。<br>
            请确保审核任务分配模式（自动/手动）与审核员角色匹配。
          </div>
        </div>
      </div>
    </div>

    <div class="grid grid-3" style="margin-bottom:24px">
      <div class="stat-box">
        <div class="stat-num" style="color:var(--warning)">${datasetsWithStatus.length}</div>
        <div class="stat-label">待分配审核任务</div>
      </div>
      <div class="stat-box">
        <div class="stat-num" style="color:var(--primary)">${firstReviewers.length}</div>
        <div class="stat-label">初审员</div>
      </div>
      <div class="stat-box">
        <div class="stat-num" style="color:var(--success)">${secondReviewers.length}</div>
        <div class="stat-label">复审员</div>
      </div>
      ${datasetsWithDisputes.length > 0 ? `
      <div class="stat-box" style="grid-column:1">
        <div class="stat-num" style="color:var(--danger)">${datasetsWithDisputes.length}</div>
        <div class="stat-label">有争议的数据集</div>
      </div>
      ` : ''}
    </div>

    <div class="card" style="margin-bottom:24px">
      <div class="card-header">
        <span class="card-title">📋 待分配的数据集</span>
      </div>
      ${datasetsWithStatus.length === 0 ? `
        <div class="empty-state" style="padding:40px">
          <p>暂无待分配的数据集</p>
        </div>
      ` : `
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>数据集名称</th>
                <th>所属项目</th>
                <th>当前审核阶段</th>
                <th>当前分配状态</th>
                <th>审核模式</th>
                <th>分配操作</th>
              </tr>
            </thead>
            <tbody>
              ${datasetsWithStatus.map(ds => {
                const project = projectsMap[ds.project_id];
                const reviewLevel = ds.current_review_level || 'first_review';
                const reviewMode = ds.review_mode || 'single';
                
                let currentAssignment = '';
                let assignReviewers = [];
                let assignmentStatusClass = 'badge-warning';
                
                if (reviewLevel === 'first_review') {
                  if (ds.assigned_first_reviewer) {
                    currentAssignment = ds.assigned_first_reviewer;
                    assignmentStatusClass = 'badge-success';
                  } else {
                    currentAssignment = '未分配初审员';
                  }
                  assignReviewers = firstReviewers;
                } else if (reviewLevel === 'second_review') {
                  if (ds.assigned_second_reviewer) {
                    currentAssignment = ds.assigned_second_reviewer;
                    assignmentStatusClass = 'badge-success';
                  } else {
                    currentAssignment = '未分配复审员';
                  }
                  assignReviewers = secondReviewers;
                } else {
                  if (ds.assigned_final_reviewer) {
                    currentAssignment = ds.assigned_final_reviewer;
                    assignmentStatusClass = 'badge-success';
                  } else {
                    currentAssignment = '未分配终审员';
                  }
                  assignReviewers = generalReviewers;
                }
                
                const reviewModeLabel = REVIEW_MODE_LABELS[reviewMode] || reviewMode;
                const reviewModeBadgeClass = REVIEW_MODE_BADGE[reviewMode] || 'badge-gray';
                const reviewLevelLabel = REVIEW_LEVEL_LABELS[reviewLevel] || reviewLevel;
                
                return `
                  <tr>
                    <td>
                      <div style="font-weight:500">${escHtml(ds.name)}</div>
                      ${ds.description ? `<div style="font-size:.8rem;color:var(--gray-500);margin-top:2px">${escHtml(ds.description)}</div>` : ''}
                    </td>
                    <td>${project ? escHtml(project.name) : '-'}</td>
                    <td>
                      <span class="badge badge-info">${reviewLevelLabel}</span>
                    </td>
                    <td>
                      <span class="badge ${assignmentStatusClass}">
                        ${currentAssignment}
                      </span>
                    </td>
                    <td>
                      <span class="badge ${reviewModeBadgeClass}">
                        ${reviewModeLabel}
                      </span>
                    </td>
                    <td>
                      <div style="display:flex;gap:6px;align-items:center">
                        <select 
                          id="assign-select-${ds.id}" 
                          class="form-input" 
                          style="width:auto;min-width:140px;font-size:.85rem"
                        >
                          <option value="">选择审核员...</option>
                          ${assignReviewers.map(u => 
                            `<option value="${u.username}">${escHtml(u.username)} (${u.role === 'first_reviewer' ? '初审' : u.role === 'second_reviewer' ? '复审' : '审核'})</option>`
                          ).join('')}
                          ${generalReviewers.length > 0 ? `
                            <option disabled>────────────────────</option>
                            <option value="_general_">💡 分配给通用审核员</option>
                            ${generalReviewers.map(u => 
                              `<option value="${u.username}">${escHtml(u.username)} (通用审核)</option>`
                            ).join('')}
                          ` : ''}
                        </select>
                        <button 
                          class="btn btn-sm btn-primary" 
                          onclick="assignReviewTask(${ds.id}, '${reviewLevel}')"
                        >
                          分配
                        </button>
                        ${ds.assigned_first_reviewer || ds.assigned_second_reviewer ? `
                          <button 
                            class="btn btn-sm btn-danger-outline" 
                            onclick="clearReviewAssignment(${ds.id}, '${reviewLevel}')"
                            title="取消分配"
                          >
                            ✕
                          </button>
                        ` : ''}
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

    <div class="card">
      <div class="card-header">
        <span class="card-title">👥 审核员列表</span>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>用户名</th>
              <th>角色</th>
              <th>可处理的审核阶段</th>
              <th>已分配任务数</th>
              <th>已完成任务数</th>
              <th>状态</th>
            </tr>
          </thead>
          <tbody>
            ${reviewers.map(u => {
              const assignedCount = datasets.filter(ds => 
                (ds.assigned_first_reviewer === u.username && ds.status === 'pending_first_review') ||
                (ds.assigned_second_reviewer === u.username && ds.status === 'pending_second_review')
              ).length;
              
              const completedCount = datasets.filter(ds => 
                ds.first_reviewer === u.username || 
                ds.second_reviewer === u.username
              ).length;
              
              const roleDesc = u.role === 'first_reviewer' ? '第一阶段审核（初审）' :
                              u.role === 'second_reviewer' ? '第二阶段审核（复审）' :
                              '可被分配到任意阶段';
              
              return `
                <tr>
                  <td style="font-weight:500">${escHtml(u.username)}</td>
                  <td>
                    <span class="badge ${getRoleBadgeClass(u.role)}">
                      ${ROLE_LABELS[u.role]}
                    </span>
                  </td>
                  <td style="font-size:.9rem;color:var(--gray-600)">
                    ${roleDesc}
                  </td>
                  <td>
                    <span class="badge ${assignedCount > 0 ? 'badge-warning' : 'badge-gray'}">
                      ${assignedCount}
                    </span>
                  </td>
                  <td>
                    <span class="badge ${completedCount > 0 ? 'badge-success' : 'badge-gray'}">
                      ${completedCount}
                    </span>
                  </td>
                  <td>
                    <span class="badge ${u.is_active ? 'badge-success' : 'badge-danger'}">
                      ${u.is_active ? '正常' : '禁用'}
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

function renderDisputesContent(datasets, projectsMap) {
  const datasetsWithDisputes = datasets.filter(ds => 
    ds.status === 'disputed' || 
    ds.has_disputes ||
    ds.dispute_count > 0
  );

  const activeDisputes = datasetsWithDisputes.filter(ds => ds.status === 'disputed');
  const resolvedDisputes = datasetsWithDisputes.filter(ds => 
    ds.has_disputes && ds.status !== 'disputed'
  );

  if (datasetsWithDisputes.length === 0) {
    return `
      <div class="empty-state">
        <p>暂无争议数据</p>
        <p style="font-size:.9rem;color:var(--gray-500);margin-top:8px">当审核员与标注员对标注结果产生分歧时，数据会出现在这里</p>
      </div>
    `;
  }

  const statsHtml = `
    <div class="grid grid-2" style="margin-bottom:24px">
      <div class="stat-box">
        <div class="stat-num" style="color:var(--danger)">${activeDisputes.length}</div>
        <div class="stat-label">待处理的争议</div>
      </div>
      <div class="stat-box">
        <div class="stat-num" style="color:var(--primary)">${resolvedDisputes.length}</div>
        <div class="stat-label">已处理的争议</div>
      </div>
    </div>
  `;

  const renderDisputeTable = (dsList, showResolveButton = false) => {
    if (dsList.length === 0) return '';

    return `
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>数据集</th>
              <th>所属项目</th>
              <th>争议条目数</th>
              <th>当前状态</th>
              <th>争议原因</th>
              <th>争议时间</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            ${dsList.map(ds => {
              const project = projectsMap[ds.project_id];
              const disputeCount = ds.dispute_count || 0;
              const statusBadgeClass = ds.status === 'disputed' ? 'badge-danger' : 'badge-gray';
              const statusLabel = ds.status === 'disputed' ? '争议中' : 
                                 ds.status === 'reviewed' ? '已通过' :
                                 ds.status === 'rejected' ? '已退回' :
                                 ds.status === 'annotated' ? '已标注' : ds.status;
              
              const disputeReason = ds.dispute_reason || '标注员对审核结果有异议';
              const disputeTime = ds.disputed_at ? 
                new Date(ds.disputed_at).toLocaleString('zh-CN') : '-';
              
              return `
                <tr>
                  <td>
                    <div style="font-weight:500">${escHtml(ds.name)}</div>
                    ${ds.description ? `<div style="font-size:.8rem;color:var(--gray-500);margin-top:2px">${escHtml(ds.description)}</div>` : ''}
                  </td>
                  <td>${project ? escHtml(project.name) : '-'}</td>
                  <td>
                    <span class="badge ${disputeCount > 0 ? 'badge-danger' : 'badge-gray'}">
                      ${disputeCount} 条
                    </span>
                  </td>
                  <td>
                    <span class="badge ${statusBadgeClass}">
                      ${statusLabel}
                    </span>
                  </td>
                  <td style="max-width:250px">
                    <div style="font-size:.85rem;color:var(--gray-600)">
                      ${escHtml(disputeReason)}
                    </div>
                  </td>
                  <td style="font-size:.85rem;color:var(--gray-500)">
                    ${disputeTime}
                  </td>
                  <td>
                    <div style="display:flex;gap:6px">
                      <button 
                        class="btn btn-sm btn-primary" 
                        onclick="navigate('#/review-dataset/${ds.id}')"
                      >
                        查看详情
                      </button>
                      ${showResolveButton && ds.status === 'disputed' ? `
                        <button 
                          class="btn btn-sm btn-success" 
                          onclick="showResolveDisputeModal(${ds.id})"
                        >
                          调解争议
                        </button>
                      ` : ''}
                    </div>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  };

  let activeSectionHtml = '';
  if (activeDisputes.length > 0) {
    activeSectionHtml = `
      <div class="card" style="margin-bottom:24px">
        <div class="card-header">
          <span class="card-title">⚠️ 待处理的争议</span>
          <span class="badge badge-danger" style="font-size:.85rem">
            ${activeDisputes.length} 个数据集
          </span>
        </div>
        ${renderDisputeTable(activeDisputes, true)}
      </div>
    `;
  }

  let resolvedSectionHtml = '';
  if (resolvedDisputes.length > 0) {
    resolvedSectionHtml = `
      <div class="card">
        <div class="card-header">
          <span class="card-title">✅ 已处理的争议记录</span>
          <span class="badge badge-gray" style="font-size:.85rem">
            ${resolvedDisputes.length} 个数据集
          </span>
        </div>
        ${renderDisputeTable(resolvedDisputes, false)}
      </div>
    `;
  }

  return statsHtml + activeSectionHtml + resolvedSectionHtml;
}

function showResolveDisputeModal(datasetId) {
  openModal(`
    <div class="modal-title">⚖️ 调解争议</div>
    <div style="margin-bottom:16px;padding:12px;background:var(--warning-light);border-radius:6px">
      <div style="font-weight:600;color:var(--warning)">争议处理说明</div>
      <div style="font-size:.9rem;color:var(--warning);margin-top:4px">
        作为管理员，您需要在审核员和标注员之间做出最终裁决。请先查看详细标注内容，再做出决定。
      </div>
    </div>
    <div class="form-group">
      <label>处理方式 *</label>
      <select id="dispute-resolution-type" class="form-input">
        <option value="approve">✅ 支持审核员（通过审核）</option>
        <option value="reject">❌ 支持标注员（退回重标）</option>
        <option value="review">📋 重新分配审核（指定其他审核员）</option>
      </select>
    </div>
    <div class="form-group" id="dispute-new-reviewer-group" style="display:none">
      <label>指定新审核员 *</label>
      <select id="dispute-new-reviewer" class="form-input">
        <option value="">加载中...</option>
      </select>
    </div>
    <div class="form-group">
      <label>处理说明（可选）</label>
      <textarea id="dispute-resolution-note" placeholder="输入您的处理说明，将显示给相关人员"></textarea>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" onclick="closeModal()">取消</button>
      <button class="btn btn-primary" onclick="doResolveDispute(${datasetId})">确认处理</button>
    </div>
  `);

  const resolutionTypeSelect = document.getElementById('dispute-resolution-type');
  const newReviewerGroup = document.getElementById('dispute-new-reviewer-group');
  
  resolutionTypeSelect.addEventListener('change', function() {
    if (this.value === 'review') {
      newReviewerGroup.style.display = 'block';
      loadReviewersForDispute();
    } else {
      newReviewerGroup.style.display = 'none';
    }
  });
}

function loadReviewersForDispute() {
  API.get('/api/users').then(users => {
    const reviewers = users.filter(u => isReviewerRole(u.role));
    const select = document.getElementById('dispute-new-reviewer');
    if (select) {
      select.innerHTML = `
        <option value="">请选择审核员...</option>
        ${reviewers.map(u => 
          `<option value="${u.username}">${escHtml(u.username)} (${ROLE_LABELS[u.role]})</option>`
        ).join('')}
      `;
    }
  }).catch(err => {
    console.error('加载审核员列表失败:', err);
  });
}

function doResolveDispute(datasetId) {
  const resolutionType = document.getElementById('dispute-resolution-type').value;
  const newReviewer = document.getElementById('dispute-new-reviewer')?.value || '';
  const resolutionNote = document.getElementById('dispute-resolution-note')?.value?.trim() || '';

  if (!resolutionType) {
    toast('请选择处理方式', 'error');
    return;
  }

  if (resolutionType === 'review' && !newReviewer) {
    toast('请指定新的审核员', 'error');
    return;
  }

  const payload = {
    action: resolutionType,
    resolution_note: resolutionNote
  };

  if (resolutionType === 'review') {
    payload.new_reviewer = newReviewer;
  }

  API.put(`/api/datasets/${datasetId}/resolve-dispute`, payload)
    .then(() => {
      closeModal();
      toast('争议已处理', 'success');
      renderUsersPage();
    })
    .catch(err => {
      toast(err.message || '处理失败', 'error');
    });
}

function initAllDisputeButtons() {
  setTimeout(() => {
    const reviewCenterBtn = document.getElementById('dispute-review-center-btn');
    if (reviewCenterBtn) {
      reviewCenterBtn.addEventListener('click', (e) => {
        e.preventDefault();
        navigate('#/review-center');
      });
    }
  }, 100);
}
