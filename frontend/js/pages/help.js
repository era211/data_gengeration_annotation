function renderHelpPage() {
  const main = document.getElementById('main-content');
  main.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:24px">
      <div>
        <h1 style="font-size:1.5rem;font-weight:700">📚 使用帮助</h1>
        <p style="color:var(--gray-500);font-size:.9rem;margin-top:4px">系统使用指南与说明</p>
      </div>
    </div>

    <div class="card" style="margin-bottom:20px">
      <div class="card-header"><span class="card-title">📖 快速入门</span></div>
      <div class="help-content">
        <h4>1. 创建项目</h4>
        <p>在「我的项目」页面点击「新建项目」，填写项目名称、描述，并选择任务类型和标签集。</p>
        
        <h4>2. 生成数据集</h4>
        <p>进入项目详情页，点击「生成数据集」，系统将根据项目配置自动生成标注数据。</p>
        
        <h4>3. 进行标注</h4>
        <p>点击数据集列表中的「标注」按钮，进入标注页面完成数据标注。</p>
        
        <h4>4. 审核流程</h4>
        <p>标注完成后提交审核，审核员可以在「审核中心」查看并审核提交的数据集。</p>
      </div>
    </div>

    <div class="card" style="margin-bottom:20px">
      <div class="card-header"><span class="card-title">🎯 任务类型说明</span></div>
      <div class="help-content">
        <table style="width:100%;border-collapse:collapse">
          <thead>
            <tr style="border-bottom:1px solid var(--gray-200)">
              <th style="text-align:left;padding:8px">类型</th>
              <th style="text-align:left;padding:8px">说明</th>
              <th style="text-align:left;padding:8px">输出格式</th>
            </tr>
          </thead>
          <tbody>
            <tr style="border-bottom:1px solid var(--gray-100)">
              <td style="padding:8px"><strong>文本分类</strong></td>
              <td style="padding:8px">将文本分类到预定义的标签中</td>
              <td style="padding:8px"><code>{"text": "...", "label": "..."}</code></td>
            </tr>
            <tr style="border-bottom:1px solid var(--gray-100)">
              <td style="padding:8px"><strong>命名实体识别</strong></td>
              <td style="padding:8px">识别文本中的实体并标注类型</td>
              <td style="padding:8px"><code>{"text": "...", "entities": [...]}</code></td>
            </tr>
            <tr style="border-bottom:1px solid var(--gray-100)">
              <td style="padding:8px"><strong>文本摘要</strong></td>
              <td style="padding:8px">生成文本的摘要内容</td>
              <td style="padding:8px"><code>{"text": "...", "summary": "..."}</code></td>
            </tr>
            <tr style="border-bottom:1px solid var(--gray-100)">
              <td style="padding:8px"><strong>机器翻译</strong></td>
              <td style="padding:8px">翻译文本到目标语言</td>
              <td style="padding:8px"><code>{"source": "...", "target": "..."}</code></td>
            </tr>
            <tr style="border-bottom:1px solid var(--gray-100)">
              <td style="padding:8px"><strong>问答对</strong></td>
              <td style="padding:8px">生成问答形式的数据</td>
              <td style="padding:8px"><code>{"question": "...", "answer": "..."}</code></td>
            </tr>
            <tr style="border-bottom:1px solid var(--gray-100)">
              <td style="padding:8px"><strong>文本续写</strong></td>
              <td style="padding:8px">根据前缀续写文本</td>
              <td style="padding:8px"><code>{"prefix": "...", "continuation": "..."}</code></td>
            </tr>
            <tr>
              <td style="padding:8px"><strong>事件标注</strong></td>
              <td style="padding:8px">标注事件及相关要素</td>
              <td style="padding:8px"><code>{"text": "...", "events": [...]}</code></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="card" style="margin-bottom:20px">
      <div class="card-header"><span class="card-title">👥 角色权限说明</span></div>
      <div class="help-content">
        <table style="width:100%;border-collapse:collapse">
          <thead>
            <tr style="border-bottom:1px solid var(--gray-200)">
              <th style="text-align:left;padding:8px">角色</th>
              <th style="text-align:left;padding:8px">权限</th>
            </tr>
          </thead>
          <tbody>
            <tr style="border-bottom:1px solid var(--gray-100)">
              <td style="padding:8px"><strong>管理员</strong></td>
              <td style="padding:8px">全部权限，包括用户管理、项目管理、审核任务分配、争议处理、数据分析</td>
            </tr>
            <tr style="border-bottom:1px solid var(--gray-100)">
              <td style="padding:8px"><strong>审核员</strong></td>
              <td style="padding:8px">可进行数据审核、审核管理操作</td>
            </tr>
            <tr style="border-bottom:1px solid var(--gray-100)">
              <td style="padding:8px"><strong>初审员</strong></td>
              <td style="padding:8px">仅能进行第一阶段审核（初审）</td>
            </tr>
            <tr style="border-bottom:1px solid var(--gray-100)">
              <td style="padding:8px"><strong>复审员</strong></td>
              <td style="padding:8px">仅能进行第二阶段审核（复审）</td>
            </tr>
            <tr>
              <td style="padding:8px"><strong>标注员</strong></td>
              <td style="padding:8px">进行数据标注和提交审核</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="card">
      <div class="card-header"><span class="card-title">❓ 常见问题</span></div>
      <div class="help-content">
        <div class="accordion-item">
          <div class="accordion-header" onclick="toggleAccordion(this)">
            <span>如何添加新的标注标签？</span>
            <span>▼</span>
          </div>
          <div class="accordion-body">
            在项目详情页，点击项目卡片的「编辑」按钮，在标签输入框中按回车添加新标签。
          </div>
        </div>
        <div class="accordion-item">
          <div class="accordion-header" onclick="toggleAccordion(this)">
            <span>标注数据可以导出吗？</span>
            <span>▼</span>
          </div>
          <div class="accordion-body">
            可以。在数据集列表中点击「导出」按钮，数据将以 JSON 格式导出。
          </div>
        </div>
        <div class="accordion-item">
          <div class="accordion-header" onclick="toggleAccordion(this)">
            <span>审核被退回后如何处理？</span>
            <span>▼</span>
          </div>
          <div class="accordion-body">
            如果标注被审核员退回，您可以在标注页面重新查看数据，根据审核意见修改后重新提交。
          </div>
        </div>
      </div>
    </div>
  `;
}

function toggleAccordion(header) {
  const body = header.nextElementSibling;
  const isExpanded = body.style.display === 'block';
  header.parentNode.parentNode.querySelectorAll('.accordion-body').forEach(b => {
    b.style.display = 'none';
  });
  if (!isExpanded) {
    body.style.display = 'block';
  }
}
