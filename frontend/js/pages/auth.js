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
      await login(username, password);
      toast('登录成功', 'success');
      navigate('#/projects');
    } catch (e) {
      toast(e.message || '登录失败', 'error');
    }
  });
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
