function renderReviewCenterPage() {
  const main = document.getElementById('main-content');
  main.innerHTML = `<div class="spinner" style="margin:60px auto;display:block"></div>`;

  const isAdminUser = isAdmin();
  const isFirstReviewerUser = isFirstReviewer();
  const isSecondReviewerUser = isSecondReviewer();

  let submittedDatasets = [];
  let allDatasets = [];
  let assignedReviews = [];

  const loadData = async () => {
    if (isAdminUser) {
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

    const currentRoleLabel = isFirstReviewerUser ? '初审员' : isSecondReviewerUser ? '复审员' : '审核员';
    const roleInfoHtml = !isAdminUser ? `
      <div style="margin-bottom:16px;padding:12px;background:var(--info-light);border-radius:6px;border:1px solid var(--info)">
        <div style="font-size:.9rem;color:var(--info)">
          <strong>📋 您当前的角色：</strong>${currentRoleLabel}
          ${!isAdminUser ? `&nbsp;|&nbsp;<strong>分配给您的待审核任务：</strong>${submittedDatasets.length} 个` : ''}
        </div>
        ${!isAdminUser && submittedDatasets.length === 0 ? `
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
            ${isAdminUser ? '审核标注员提交的数据集（管理员可查看所有任务）' : '查看和审核分配给您的数据集'}
          </p>
        </div>
      </div>

      ${roleInfoHtml}

      ${renderReviewStats(allDatasets)}

      <div class="card" style="margin-bottom:24px">
        <div class="card-header">
          <span class="card-title">
            ${isAdminUser ? '📤 待审核的数据集' : '📋 分配给您的待审核任务'}
          </span>
          <span class="badge badge-warning" style="font-size:.85rem">${submittedDatasets.length} 个待审核</span>
        </div>
        ${submittedDatasets.length === 0 ? `
          <div class="empty-state" style="padding:40px">
            <p>
              ${isAdminUser ? '暂无待审核的数据集' : '暂无分配给您的审核任务'}
            </p>
            ${!isAdminUser ? `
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
                  ${isAdminUser ? '<th>分配状态</th>' : '<th>审核阶段</th>'}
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
                  if (isAdminUser) {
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
                      ${isAdminUser ? `<td>${assignmentStatus}</td>` : `<td><span class="badge badge-info">${reviewLevelLabel}</span></td>`}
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
  };

  loadData().catch(err => {
    console.error('加载审核数据失败:', err);
    main.innerHTML = '<div class="empty-state"><p>加载失败，请重试</p></div>';
  });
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
