function renderAnalyticsPage() {
  if (!isAdmin()) {
    document.getElementById('main-content').innerHTML = '<div class="empty-state"><p>您没有权限访问此页面</p></div>';
    return;
  }

  const main = document.getElementById('main-content');
  main.innerHTML = `<div class="spinner" style="margin:60px auto;display:block"></div>`;

  const projectsPromise = API.get('/api/projects').catch(() => []);
  const datasetsPromise = API.get('/api/datasets/all').catch(() => []);
  const statsPromise = API.get('/api/projects/stats').catch(() => {});

  Promise.all([projectsPromise, datasetsPromise, statsPromise]).then(([projects, datasets, stats]) => {
    if (typeof Chart !== 'undefined') {
      Object.values(_analyticsCharts).forEach(chart => {
        if (chart && chart.destroy) chart.destroy();
      });
    }
    _analyticsCharts = {};

    const taskTypeStats = {};
    projects.forEach(p => {
      if (!taskTypeStats[p.task_type]) taskTypeStats[p.task_type] = 0;
      taskTypeStats[p.task_type]++;
    });

    const statusStats = {};
    const statusNames = {
      pending: '待标注', annotated: '已标注', submitted: '已提交', 
      reviewed: '已通过', rejected: '已退回'
    };
    datasets.forEach(ds => {
      if (!statusStats[ds.status]) statusStats[ds.status] = 0;
      statusStats[ds.status]++;
    });

    main.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:24px">
        <div>
          <h1 style="font-size:1.5rem;font-weight:700">📊 数据分析</h1>
          <p style="color:var(--gray-500);font-size:.9rem;margin-top:4px">系统概览与统计数据</p>
        </div>
      </div>

      <div class="grid grid-4" style="margin-bottom:24px">
        <div class="stat-box">
          <div class="stat-num">${projects.length}</div>
          <div class="stat-label">项目总数</div>
        </div>
        <div class="stat-box">
          <div class="stat-num">${datasets.length}</div>
          <div class="stat-label">数据集总数</div>
        </div>
        <div class="stat-box">
          <div class="stat-num" style="color:var(--success)">${statusStats.reviewed || 0}</div>
          <div class="stat-label">已通过</div>
        </div>
        <div class="stat-box">
          <div class="stat-num" style="color:var(--primary)">${Object.keys(taskTypeStats).length}</div>
          <div class="stat-label">任务类型</div>
        </div>
      </div>

      <div class="grid grid-2">
        <div class="card">
          <div class="card-header"><span class="card-title">任务类型分布</span></div>
          <div class="chart-container" style="height:300px"><canvas id="task-type-chart"></canvas></div>
        </div>
        <div class="card">
          <div class="card-header"><span class="card-title">数据集状态分布</span></div>
          <div class="chart-container" style="height:300px"><canvas id="status-chart"></canvas></div>
        </div>
      </div>

      <div class="card" style="margin-top:24px">
        <div class="card-header"><span class="card-title">项目详情</span></div>
        ${projects.length === 0 ? `<div class="empty-state" style="padding:40px"><p>暂无项目</p></div>` : `
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>项目名称</th>
                  <th>任务类型</th>
                  <th>数据集数</th>
                  <th>标签数</th>
                  <th>创建时间</th>
                </tr>
              </thead>
              <tbody>
                ${projects.map(p => `
                  <tr>
                    <td style="font-weight:500"><a href="#/project/${p.id}" style="color:var(--primary);text-decoration:none">${escHtml(p.name)}</a></td>
                    <td><span class="badge ${TASK_COLORS[p.task_type]}">${TASK_LABELS[p.task_type]}</span></td>
                    <td>${datasets.filter(d => d.project_id === p.id).length}</td>
                    <td>${p.labels.length}</td>
                    <td style="color:var(--gray-500)">${fmtDate(p.created_at)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `}
      </div>
    `;

    if (typeof Chart !== 'undefined') {
      const taskTypeCtx = document.getElementById('task-type-chart');
      if (taskTypeCtx && Object.keys(taskTypeStats).length > 0) {
        _analyticsCharts.taskType = new Chart(taskTypeCtx, {
          type: 'doughnut',
          data: {
            labels: Object.keys(taskTypeStats).map(t => TASK_LABELS[t] || t),
            datasets: [{
              data: Object.values(taskTypeStats),
              backgroundColor: ['var(--primary)', 'var(--success)', 'var(--warning)', 'var(--info)'],
            }]
          },
          options: { responsive: true, maintainAspectRatio: false }
        });
      }

      const statusCtx = document.getElementById('status-chart');
      if (statusCtx && Object.keys(statusStats).length > 0) {
        _analyticsCharts.status = new Chart(statusCtx, {
          type: 'bar',
          data: {
            labels: Object.keys(statusStats).map(s => statusNames[s] || s),
            datasets: [{
              label: '数量',
              data: Object.values(statusStats),
              backgroundColor: 'var(--primary)',
            }]
          },
          options: { responsive: true, maintainAspectRatio: false }
        });
      }
    }
  }).catch(() => {
    main.innerHTML = '<div class="empty-state"><p>加载统计数据失败</p></div>';
  });
}
