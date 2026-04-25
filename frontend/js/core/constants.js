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

const ROLE_LABELS_SHORT = {
  annotator: '标注员',
  reviewer: '审核员',
  admin: '管理员'
};

const ROLE_BADGE_COLORS = {
  annotator: 'badge-primary',
  reviewer: 'badge-warning',
  admin: 'badge-success'
};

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

const ERROR_TYPE_LABELS = {
  missing_annotation: '标注缺失',
  incorrect_label: '标签错误',
  incomplete_annotation: '标注不完整',
  inconsistent_annotation: '标注不一致',
  boundary_error: '边界错误',
  classification_error: '分类错误',
  other_error: '其他错误'
};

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
      { title: '阅读文本', content: '仔细阅读需要标注的文本内容。' },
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
      { title: '填写输出', content: '根据指令填写期望的模型输出。' },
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

const PUBLIC_ROUTES = ['#/login', '#/register', '#/'];
