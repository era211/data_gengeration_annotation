function renderProjectsPage() {
  const main = document.getElementById('main-content');
  main.innerHTML = `<div class="spinner" style="margin:60px auto;display:block"></div>`;

  API.get('/api/projects').then(projects => {
    _projectsCache = {};
    projects.forEach(p => { _projectsCache[p.id] = p; });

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

    projects.forEach(p => {
      const editBtn = document.getElementById(`edit-btn-${p.id}`);
      const delBtn = document.getElementById(`del-btn-${p.id}`);
      if (editBtn) editBtn.addEventListener('click', (e) => { e.stopPropagation(); showEditProjectModal(p.id); });
      if (delBtn) delBtn.addEventListener('click', (e) => { e.stopPropagation(); deleteProject(p.id); });
      const card = document.getElementById(`proj-card-${p.id}`);
      if (card) card.addEventListener('click', () => navigate(`#/project/${p.id}`));
    });
  }).catch(() => {
    main.innerHTML = '<div class="empty-state"><p>加载项目列表失败</p></div>';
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

function showCreateProjectModal() {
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
  _labelsChips = ChipsInput('cp-labels-chips');
}

async function doCreateProject() {
  const name = document.getElementById('cp-name').value.trim();
  if (!name) { toast('请输入项目名称', 'error'); return; }
  const data = {
    name,
    description: document.getElementById('cp-desc').value.trim(),
    task_type: document.getElementById('cp-type').value,
    labels: _labelsChips.getValues(),
  };
  try {
    await API.post('/api/projects', data);
    closeModal();
    toast('项目创建成功', 'success');
    renderProjectsPage();
  } catch (e) { toast(e.message, 'error'); }
}

async function showEditProjectModal(id) {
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
  _editLabelsChips = ChipsInput('ep-labels-chips', project.labels);
}

async function doEditProject(id) {
  const name = document.getElementById('ep-name').value.trim();
  if (!name) { toast('请输入项目名称', 'error'); return; }
  try {
    await API.put(`/api/projects/${id}`, {
      name,
      description: document.getElementById('ep-desc').value.trim(),
      labels: _editLabelsChips.getValues(),
    });
    closeModal();
    toast('保存成功', 'success');
    renderProjectsPage();
  } catch (e) { toast(e.message, 'error'); }
}

async function deleteProject(id) {
  if (!confirm('确定要删除这个项目及其所有数据吗？')) return;
  try {
    await API.delete(`/api/projects/${id}`);
    toast('项目已删除', 'success');
    renderProjectsPage();
  } catch (e) { toast(e.message, 'error'); }
}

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

function showCreateDatasetModal(projectId) {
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
}

async function doCreateDataset(projectId) {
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
}

function showGenerateModal(projectId, taskType) {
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
  const genNameInput = document.getElementById('gen-name');
  if (genNameInput) genNameInput.value = `自动生成-${new Date().toLocaleDateString('zh-CN')}`;
}

async function doGenerate(projectId) {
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
}

async function deleteDataset(datasetId, projectId) {
  if (!confirm('确定要删除该数据集及所有标注数据吗？')) return;
  try {
    await API.delete(`/api/datasets/${datasetId}`);
    toast('数据集已删除', 'success');
    renderProjectPage(`#/project/${projectId}`);
  } catch (e) { toast(e.message, 'error'); }
}

async function exportDataset(datasetId, name) {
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
}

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
