# -*- coding: utf-8 -*-
"""Event Attribute Schema Definition - Deep Nested Structure with 10 Categories and 64 Subclasses."""

EVENT_ATTRIBUTE_SCHEMA = {
    "version": "2.0",
    "name": "事件属性标注体系",
    "description": "支持10大类、64小类的深度嵌套事件属性体系",
    "categories": [
        {
            "id": "basic_info",
            "name": "基本信息类",
            "icon": "📋",
            "description": "事件的基本识别信息",
            "attributes": [
                {
                    "id": "event_id",
                    "name": "事件ID",
                    "type": "text",
                    "description": "事件的唯一标识符",
                    "required": False,
                    "auto_generate": True
                },
                {
                    "id": "event_title",
                    "name": "事件标题",
                    "type": "text",
                    "description": "事件的简短标题",
                    "required": True,
                    "support_selection": True
                },
                {
                    "id": "event_summary",
                    "name": "事件摘要",
                    "type": "textarea",
                    "description": "事件的简要概述",
                    "required": False,
                    "support_selection": True
                },
                {
                    "id": "event_description",
                    "name": "事件描述",
                    "type": "textarea",
                    "description": "事件的详细描述",
                    "required": False,
                    "support_selection": True
                },
                {
                    "id": "event_source",
                    "name": "事件来源",
                    "type": "select",
                    "description": "事件信息的来源渠道",
                    "required": False,
                    "options": [
                        {"value": "official_media", "label": "官方媒体"},
                        {"value": "mainstream_media", "label": "主流媒体"},
                        {"value": "social_media", "label": "社交媒体"},
                        {"value": "personal_account", "label": "个人账号"},
                        {"value": "anonymous", "label": "匿名来源"},
                        {"value": "other", "label": "其他"}
                    ]
                },
                {
                    "id": "event_language",
                    "name": "事件语言",
                    "type": "select",
                    "description": "事件描述使用的语言",
                    "required": False,
                    "options": [
                        {"value": "zh_cn", "label": "简体中文"},
                        {"value": "zh_tw", "label": "繁体中文"},
                        {"value": "en", "label": "英语"},
                        {"value": "ja", "label": "日语"},
                        {"value": "ko", "label": "韩语"},
                        {"value": "other", "label": "其他语言"}
                    ]
                }
            ]
        },
        {
            "id": "time_info",
            "name": "时间属性类",
            "icon": "⏰",
            "description": "事件的时间相关属性",
            "attributes": [
                {
                    "id": "occurrence_time",
                    "name": "发生时间",
                    "type": "datetime",
                    "description": "事件发生的具体时间",
                    "required": False,
                    "support_selection": True
                },
                {
                    "id": "end_time",
                    "name": "结束时间",
                    "type": "datetime",
                    "description": "事件结束的具体时间",
                    "required": False,
                    "support_selection": True
                },
                {
                    "id": "duration",
                    "name": "持续时长",
                    "type": "select",
                    "description": "事件持续的时间长度",
                    "required": False,
                    "options": [
                        {"value": "seconds", "label": "数秒"},
                        {"value": "minutes", "label": "数分钟"},
                        {"value": "hours", "label": "数小时"},
                        {"value": "half_day", "label": "半天"},
                        {"value": "one_day", "label": "1天"},
                        {"value": "few_days", "label": "数天"},
                        {"value": "one_week", "label": "1周"},
                        {"value": "few_weeks", "label": "数周"},
                        {"value": "one_month", "label": "1个月"},
                        {"value": "few_months", "label": "数月"},
                        {"value": "years", "label": "数年"},
                        {"value": "ongoing", "label": "持续进行中"},
                        {"value": "unknown", "label": "未知"}
                    ]
                },
                {
                    "id": "time_precision",
                    "name": "时间精度",
                    "type": "select",
                    "description": "时间信息的精确程度",
                    "required": False,
                    "options": [
                        {"value": "exact", "label": "精确到秒"},
                        {"value": "minute", "label": "精确到分钟"},
                        {"value": "hour", "label": "精确到小时"},
                        {"value": "day", "label": "精确到天"},
                        {"value": "week", "label": "精确到周"},
                        {"value": "month", "label": "精确到月"},
                        {"value": "year", "label": "精确到年"},
                        {"value": "approximate", "label": "大致时间"},
                        {"value": "unknown", "label": "时间未知"}
                    ]
                },
                {
                    "id": "timezone",
                    "name": "时区",
                    "type": "select",
                    "description": "事件发生的时区",
                    "required": False,
                    "options": [
                        {"value": "UTC+8", "label": "北京时间 (UTC+8)"},
                        {"value": "UTC+9", "label": "东京时间 (UTC+9)"},
                        {"value": "UTC+0", "label": "格林威治标准时间 (UTC)"},
                        {"value": "other", "label": "其他时区"}
                    ]
                },
                {
                    "id": "time_uncertainty",
                    "name": "时间不确定性",
                    "type": "checkbox",
                    "description": "时间信息是否存在不确定性",
                    "required": False
                },
                {
                    "id": "periodicity",
                    "name": "周期性",
                    "type": "select",
                    "description": "事件是否具有周期性",
                    "required": False,
                    "options": [
                        {"value": "once", "label": "一次性事件"},
                        {"value": "daily", "label": "每日"},
                        {"value": "weekly", "label": "每周"},
                        {"value": "monthly", "label": "每月"},
                        {"value": "quarterly", "label": "每季度"},
                        {"value": "yearly", "label": "每年"},
                        {"value": "irregular", "label": "不定期重复"}
                    ]
                },
                {
                    "id": "time_relation",
                    "name": "时间相对关系",
                    "type": "tag_select",
                    "description": "与其他事件的时间关系",
                    "required": False,
                    "options": [
                        {"value": "before", "label": "发生在...之前"},
                        {"value": "after", "label": "发生在...之后"},
                        {"value": "simultaneous", "label": "同时发生"},
                        {"value": "overlap", "label": "时间重叠"},
                        {"value": "trigger", "label": "触发关系"},
                        {"value": "cause", "label": "因果关系"}
                    ],
                    "multi_select": True
                }
            ]
        },
        {
            "id": "location_info",
            "name": "地点属性类",
            "icon": "📍",
            "description": "事件的地点相关属性",
            "attributes": [
                {
                    "id": "location_full",
                    "name": "完整地点",
                    "type": "cascading_select",
                    "description": "事件发生的完整地点",
                    "required": False,
                    "support_selection": True,
                    "cascade_levels": [
                        {
                            "level": 1,
                            "name": "大洲",
                            "options": [
                                {"value": "asia", "label": "亚洲", "children": "asia_countries"},
                                {"value": "europe", "label": "欧洲", "children": "europe_countries"},
                                {"value": "north_america", "label": "北美洲", "children": "na_countries"},
                                {"value": "south_america", "label": "南美洲", "children": "sa_countries"},
                                {"value": "africa", "label": "非洲", "children": "africa_countries"},
                                {"value": "oceania", "label": "大洋洲", "children": "oceania_countries"},
                                {"value": "antarctica", "label": "南极洲", "children": None},
                                {"value": "global", "label": "全球/跨国", "children": None}
                            ]
                        }
                    ],
                    "groups": {
                        "asia_countries": [
                            {"value": "china", "label": "中国", "children": "china_regions"},
                            {"value": "japan", "label": "日本", "children": None},
                            {"value": "korea_south", "label": "韩国", "children": None},
                            {"value": "india", "label": "印度", "children": None},
                            {"value": "thailand", "label": "泰国", "children": None},
                            {"value": "vietnam", "label": "越南", "children": None},
                            {"value": "singapore", "label": "新加坡", "children": None},
                            {"value": "other_asia", "label": "其他亚洲国家", "children": None}
                        ],
                        "europe_countries": [
                            {"value": "germany", "label": "德国", "children": None},
                            {"value": "france", "label": "法国", "children": None},
                            {"value": "uk", "label": "英国", "children": None},
                            {"value": "italy", "label": "意大利", "children": None},
                            {"value": "spain", "label": "西班牙", "children": None},
                            {"value": "other_europe", "label": "其他欧洲国家", "children": None}
                        ],
                        "na_countries": [
                            {"value": "usa", "label": "美国", "children": None},
                            {"value": "canada", "label": "加拿大", "children": None},
                            {"value": "mexico", "label": "墨西哥", "children": None}
                        ],
                        "sa_countries": [
                            {"value": "brazil", "label": "巴西", "children": None},
                            {"value": "argentina", "label": "阿根廷", "children": None},
                            {"value": "chile", "label": "智利", "children": None}
                        ],
                        "africa_countries": [
                            {"value": "egypt", "label": "埃及", "children": None},
                            {"value": "south_africa", "label": "南非", "children": None},
                            {"value": "nigeria", "label": "尼日利亚", "children": None}
                        ],
                        "oceania_countries": [
                            {"value": "australia", "label": "澳大利亚", "children": None},
                            {"value": "new_zealand", "label": "新西兰", "children": None}
                        ],
                        "china_regions": [
                            {"value": "beijing", "label": "北京市", "children": None},
                            {"value": "shanghai", "label": "上海市", "children": None},
                            {"value": "guangdong", "label": "广东省", "children": None},
                            {"value": "zhejiang", "label": "浙江省", "children": None},
                            {"value": "jiangsu", "label": "江苏省", "children": None},
                            {"value": "other_china", "label": "其他中国地区", "children": None}
                        ]
                    }
                },
                {
                    "id": "location_coordinates",
                    "name": "地理坐标",
                    "type": "text",
                    "description": "事件发生的经纬度坐标",
                    "required": False
                },
                {
                    "id": "location_type",
                    "name": "地点类型",
                    "type": "select",
                    "description": "事件发生地点的类型",
                    "required": False,
                    "options": [
                        {"value": "urban", "label": "城市"},
                        {"value": "rural", "label": "农村"},
                        {"value": "residential", "label": "居民区"},
                        {"value": "commercial", "label": "商业区"},
                        {"value": "industrial", "label": "工业区"},
                        {"value": "government", "label": "政府机构"},
                        {"value": "transport", "label": "交通设施"},
                        {"value": "school", "label": "学校"},
                        {"value": "hospital", "label": "医院"},
                        {"value": "public_space", "label": "公共场所"},
                        {"value": "other", "label": "其他"}
                    ]
                },
                {
                    "id": "location_accuracy",
                    "name": "地点精度",
                    "type": "select",
                    "description": "地点信息的精确程度",
                    "required": False,
                    "options": [
                        {"value": "exact_address", "label": "精确地址"},
                        {"value": "street", "label": "街道级别"},
                        {"value": "district", "label": "区/县级别"},
                        {"value": "city", "label": "城市级别"},
                        {"value": "province", "label": "省份级别"},
                        {"value": "country", "label": "国家级别"},
                        {"value": "approximate", "label": "大致位置"},
                        {"value": "unknown", "label": "未知"}
                    ]
                },
                {
                    "id": "location_description",
                    "name": "地点描述",
                    "type": "textarea",
                    "description": "关于地点的其他描述信息",
                    "required": False,
                    "support_selection": True
                }
            ]
        },
        {
            "id": "participant_info",
            "name": "参与者属性类",
            "icon": "👥",
            "description": "事件的参与者相关属性",
            "attributes": [
                {
                    "id": "primary_participants",
                    "name": "主要参与者",
                    "type": "entity_list",
                    "description": "事件中的主要参与者列表",
                    "required": False,
                    "support_selection": True,
                    "entity_fields": [
                        {
                            "id": "name",
                            "name": "名称",
                            "type": "text",
                            "required": True
                        },
                        {
                            "id": "type",
                            "name": "类型",
                            "type": "select",
                            "options": [
                                {"value": "person", "label": "个人"},
                                {"value": "organization", "label": "组织"},
                                {"value": "company", "label": "公司"},
                                {"value": "government", "label": "政府机构"},
                                {"value": "group", "label": "团体"},
                                {"value": "other", "label": "其他"}
                            ],
                            "required": True
                        },
                        {
                            "id": "role",
                            "name": "角色",
                            "type": "text",
                            "required": False
                        },
                        {
                            "id": "description",
                            "name": "描述",
                            "type": "textarea",
                            "required": False
                        }
                    ]
                },
                {
                    "id": "participant_types",
                    "name": "参与者类型",
                    "type": "tag_select",
                    "description": "所有参与者的类型标签",
                    "required": False,
                    "options": [
                        {"value": "victim", "label": "受害者"},
                        {"value": "perpetrator", "label": "加害者"},
                        {"value": "witness", "label": "目击者"},
                        {"value": "rescuer", "label": "救援者"},
                        {"value": "investigator", "label": "调查者"},
                        {"value": "leader", "label": "领导者"},
                        {"value": "follower", "label": "追随者"},
                        {"value": "unknown", "label": "身份未知"}
                    ],
                    "multi_select": True
                },
                {
                    "id": "participant_count",
                    "name": "参与者人数",
                    "type": "select",
                    "description": "参与者的大致人数范围",
                    "required": False,
                    "options": [
                        {"value": "1", "label": "1人"},
                        {"value": "2_5", "label": "2-5人"},
                        {"value": "6_10", "label": "6-10人"},
                        {"value": "11_50", "label": "11-50人"},
                        {"value": "51_200", "label": "51-200人"},
                        {"value": "201_1000", "label": "201-1000人"},
                        {"value": "1000_plus", "label": "1000人以上"},
                        {"value": "unknown", "label": "未知"}
                    ]
                },
                {
                    "id": "key_figures",
                    "name": "关键人物",
                    "type": "entity_list",
                    "description": "事件中的关键人物",
                    "required": False,
                    "entity_fields": [
                        {
                            "id": "name",
                            "name": "姓名",
                            "type": "text",
                            "required": True
                        },
                        {
                            "id": "title",
                            "name": "头衔/职位",
                            "type": "text",
                            "required": False
                        },
                        {
                            "id": "organization",
                            "name": "所属组织",
                            "type": "text",
                            "required": False
                        }
                    ]
                }
            ]
        },
        {
            "id": "event_type_info",
            "name": "事件类型属性类",
            "icon": "🏷️",
            "description": "事件的类型分类属性",
            "attributes": [
                {
                    "id": "event_category",
                    "name": "事件分类",
                    "type": "select",
                    "description": "事件的类型分类",
                    "required": True,
                    "support_selection": True,
                    "options": [
                        {"value": "accident", "label": "事故灾害"},
                        {"value": "crime", "label": "犯罪事件"},
                        {"value": "conflict", "label": "冲突事件"},
                        {"value": "disaster", "label": "自然灾害"},
                        {"value": "health", "label": "卫生事件"},
                        {"value": "economic", "label": "经济事件"},
                        {"value": "political", "label": "政治事件"},
                        {"value": "social", "label": "社会事件"},
                        {"value": "sports", "label": "体育赛事"},
                        {"value": "culture", "label": "文化娱乐"},
                        {"value": "science", "label": "科技事件"},
                        {"value": "education", "label": "教育事件"},
                        {"value": "environment", "label": "环境事件"},
                        {"value": "legal", "label": "法律事件"},
                        {"value": "military", "label": "军事事件"},
                        {"value": "other", "label": "其他类型"}
                    ]
                },
                {
                    "id": "event_urgency",
                    "name": "紧急程度",
                    "type": "slider",
                    "description": "事件的紧急程度评分",
                    "required": False,
                    "slider_config": {
                        "min": 0,
                        "max": 10,
                        "step": 1,
                        "default": 5,
                        "labels": ["非常低", "低", "中等", "高", "非常高"]
                    }
                },
                {
                    "id": "event_severity",
                    "name": "严重程度",
                    "type": "slider",
                    "description": "事件的严重程度评分",
                    "required": False,
                    "slider_config": {
                        "min": 0,
                        "max": 10,
                        "step": 1,
                        "default": 5,
                        "labels": ["轻微", "较轻", "中等", "严重", "非常严重"]
                    }
                },
                {
                    "id": "event_scope",
                    "name": "影响范围",
                    "type": "select",
                    "description": "事件的影响范围",
                    "required": False,
                    "options": [
                        {"value": "individual", "label": "个人"},
                        {"value": "family", "label": "家庭"},
                        {"value": "community", "label": "社区"},
                        {"value": "district", "label": "区县"},
                        {"value": "city", "label": "城市"},
                        {"value": "province", "label": "省份"},
                        {"value": "country", "label": "国家"},
                        {"value": "regional", "label": "地区"},
                        {"value": "global", "label": "全球"}
                    ]
                },
                {
                    "id": "event_status",
                    "name": "事件状态",
                    "type": "select",
                    "description": "事件的当前状态",
                    "required": False,
                    "options": [
                        {"value": "ongoing", "label": "正在发生"},
                        {"value": "just_occurred", "label": "刚刚发生"},
                        {"value": "developing", "label": "发展中"},
                        {"value": "escalating", "label": "升级中"},
                        {"value": "de_escalating", "label": "缓和中"},
                        {"value": "resolved", "label": "已解决"},
                        {"value": "under_control", "label": "已控制"},
                        {"value": "unknown", "label": "状态未知"}
                    ]
                },
                {
                    "id": "event_topic_tags",
                    "name": "主题标签",
                    "type": "tag_select",
                    "description": "事件的主题标签",
                    "required": False,
                    "options": [
                        {"value": "breaking", "label": "突发新闻"},
                        {"value": "trending", "label": "热门话题"},
                        {"value": "controversial", "label": "争议性"},
                        {"value": "sensitive", "label": "敏感话题"},
                        {"value": "important", "label": "重要事件"},
                        {"value": "minor", "label": "次要事件"},
                        {"value": "local", "label": "本地事件"},
                        {"value": "international", "label": "国际事件"},
                        {"value": "historical", "label": "历史事件"},
                        {"value": "current", "label": "当前事件"}
                    ],
                    "multi_select": True
                }
            ]
        },
        {
            "id": "causality_info",
            "name": "因果关系属性类",
            "icon": "🔗",
            "description": "事件的因果关系属性",
            "attributes": [
                {
                    "id": "direct_cause",
                    "name": "直接原因",
                    "type": "textarea",
                    "description": "事件的直接触发原因",
                    "required": False,
                    "support_selection": True
                },
                {
                    "id": "root_cause",
                    "name": "根本原因",
                    "type": "textarea",
                    "description": "事件的根本原因",
                    "required": False,
                    "support_selection": True
                },
                {
                    "id": "trigger_factors",
                    "name": "触发因素",
                    "type": "tag_select",
                    "description": "触发事件的因素",
                    "required": False,
                    "options": [
                        {"value": "human_error", "label": "人为错误"},
                        {"value": "mechanical_failure", "label": "机械故障"},
                        {"value": "systemic_issue", "label": "系统性问题"},
                        {"value": "natural_event", "label": "自然因素"},
                        {"value": "intentional", "label": "人为故意"},
                        {"value": "accidental", "label": "意外事件"},
                        {"value": "miscommunication", "label": "沟通失误"},
                        {"value": "other", "label": "其他因素"}
                    ],
                    "multi_select": True
                },
                {
                    "id": "immediate_consequence",
                    "name": "直接结果",
                    "type": "textarea",
                    "description": "事件的直接后果",
                    "required": False,
                    "support_selection": True
                },
                {
                    "id": "indirect_consequence",
                    "name": "间接结果",
                    "type": "textarea",
                    "description": "事件的间接后果",
                    "required": False,
                    "support_selection": True
                },
                {
                    "id": "consequence_types",
                    "name": "后果类型",
                    "type": "tag_select",
                    "description": "事件后果的类型",
                    "required": False,
                    "options": [
                        {"value": "casualties", "label": "人员伤亡"},
                        {"value": "property_damage", "label": "财产损失"},
                        {"value": "economic_impact", "label": "经济影响"},
                        {"value": "environmental_damage", "label": "环境破坏"},
                        {"value": "social_disruption", "label": "社会动荡"},
                        {"value": "political_impact", "label": "政治影响"},
                        {"value": "no_significant", "label": "无重大后果"},
                        {"value": "positive", "label": "积极结果"},
                        {"value": "negative", "label": "消极结果"},
                        {"value": "unknown", "label": "后果未知"}
                    ],
                    "multi_select": True
                }
            ]
        },
        {
            "id": "sentiment_info",
            "name": "情感倾向属性类",
            "icon": "💭",
            "description": "事件的情感倾向属性",
            "attributes": [
                {
                    "id": "overall_sentiment",
                    "name": "整体情感",
                    "type": "select",
                    "description": "事件的整体情感倾向",
                    "required": False,
                    "options": [
                        {"value": "positive", "label": "正面"},
                        {"value": "negative", "label": "负面"},
                        {"value": "neutral", "label": "中性"},
                        {"value": "mixed", "label": "混合"},
                        {"value": "unknown", "label": "未知"}
                    ]
                },
                {
                    "id": "sentiment_intensity",
                    "name": "情感强度",
                    "type": "slider",
                    "description": "情感的强度评分",
                    "required": False,
                    "slider_config": {
                        "min": 0,
                        "max": 10,
                        "step": 1,
                        "default": 5,
                        "labels": ["非常微弱", "微弱", "中等", "强烈", "非常强烈"]
                    }
                },
                {
                    "id": "sentiment_subject",
                    "name": "情感主体",
                    "type": "tag_select",
                    "description": "表达情感的主体",
                    "required": False,
                    "options": [
                        {"value": "author", "label": "报道作者"},
                        {"value": "participants", "label": "事件参与者"},
                        {"value": "public", "label": "公众"},
                        {"value": "government", "label": "政府"},
                        {"value": "media", "label": "媒体"},
                        {"value": "organization", "label": "组织"},
                        {"value": "individuals", "label": "个人"},
                        {"value": "unknown", "label": "主体未知"}
                    ],
                    "multi_select": True
                },
                {
                    "id": "sentiment_dimension",
                    "name": "情感维度",
                    "type": "tag_select",
                    "description": "情感的具体维度",
                    "required": False,
                    "options": [
                        {"value": "joy", "label": "喜悦"},
                        {"value": "sadness", "label": "悲伤"},
                        {"value": "anger", "label": "愤怒"},
                        {"value": "fear", "label": "恐惧"},
                        {"value": "surprise", "label": "惊讶"},
                        {"value": "disgust", "label": "厌恶"},
                        {"value": "trust", "label": "信任"},
                        {"value": "anticipation", "label": "期待"},
                        {"value": "confusion", "label": "困惑"},
                        {"value": "anxiety", "label": "焦虑"},
                        {"value": "hope", "label": "希望"}
                    ],
                    "multi_select": True
                },
                {
                    "id": "sentiment_target",
                    "name": "情感对象",
                    "type": "textarea",
                    "description": "情感针对的对象",
                    "required": False,
                    "support_selection": True
                }
            ]
        },
        {
            "id": "source_info",
            "name": "来源可信度属性类",
            "icon": "📰",
            "description": "事件来源的可信度属性",
            "attributes": [
                {
                    "id": "source_type",
                    "name": "来源类型",
                    "type": "select",
                    "description": "信息来源的类型",
                    "required": False,
                    "options": [
                        {"value": "official", "label": "官方来源"},
                        {"value": "media", "label": "媒体来源"},
                        {"value": "social", "label": "社交媒体"},
                        {"value": "eyewitness", "label": "目击者证词"},
                        {"value": "expert", "label": "专家分析"},
                        {"value": "investigation", "label": "调查报告"},
                        {"value": "other", "label": "其他来源"}
                    ]
                },
                {
                    "id": "source_authority",
                    "name": "来源权威性",
                    "type": "slider",
                    "description": "信息来源的权威性评分",
                    "required": False,
                    "slider_config": {
                        "min": 0,
                        "max": 10,
                        "step": 1,
                        "default": 5,
                        "labels": ["非常低", "低", "中等", "高", "非常高"]
                    }
                },
                {
                    "id": "source_accuracy",
                    "name": "准确性评估",
                    "type": "select",
                    "description": "对来源准确性的评估",
                    "required": False,
                    "options": [
                        {"value": "verified", "label": "已核实"},
                        {"value": "probably_accurate", "label": "可能准确"},
                        {"value": "uncertain", "label": "不确定"},
                        {"value": "possibly_inaccurate", "label": "可能不准确"},
                        {"value": "verified_false", "label": "已证实虚假"},
                        {"value": "unknown", "label": "未知"}
                    ]
                },
                {
                    "id": "source_timeliness",
                    "name": "时效性",
                    "type": "select",
                    "description": "来源信息的时效性",
                    "required": False,
                    "options": [
                        {"value": "live", "label": "实时报道"},
                        {"value": "breaking", "label": "突发报道"},
                        {"value": "recent", "label": "近期报道"},
                        {"value": "updated", "label": "更新报道"},
                        {"value": "historical", "label": "历史资料"},
                        {"value": "outdated", "label": "过时信息"}
                    ]
                },
                {
                    "id": "source_bias",
                    "name": "来源偏向",
                    "type": "select",
                    "description": "来源的立场偏向",
                    "required": False,
                    "options": [
                        {"value": "neutral", "label": "中立客观"},
                        {"value": "pro_government", "label": "亲政府"},
                        {"value": "critical_government", "label": "批评政府"},
                        {"value": "pro_business", "label": "亲商业"},
                        {"value": "left_leaning", "label": "左倾"},
                        {"value": "right_leaning", "label": "右倾"},
                        {"value": "nationalist", "label": "民族主义"},
                        {"value": "unknown", "label": "未知"}
                    ]
                }
            ]
        },
        {
            "id": "timeline_info",
            "name": "时间线属性类",
            "icon": "📈",
            "description": "事件的时间线相关属性",
            "attributes": [
                {
                    "id": "event_phase",
                    "name": "事件阶段",
                    "type": "select",
                    "description": "事件所处的发展阶段",
                    "required": False,
                    "options": [
                        {"value": "precursor", "label": "前兆阶段"},
                        {"value": "incubation", "label": "酝酿阶段"},
                        {"value": "trigger", "label": "触发阶段"},
                        {"value": "development", "label": "发展阶段"},
                        {"value": "peak", "label": "高峰期"},
                        {"value": "decline", "label": "衰退阶段"},
                        {"value": "recovery", "label": "恢复阶段"},
                        {"value": "conclusion", "label": "结束阶段"},
                        {"value": "aftermath", "label": "后续影响"}
                    ]
                },
                {
                    "id": "key_timeline_points",
                    "name": "关键时间点",
                    "type": "entity_list",
                    "description": "事件发展的关键时间点",
                    "required": False,
                    "entity_fields": [
                        {
                            "id": "time",
                            "name": "时间",
                            "type": "datetime",
                            "required": True
                        },
                        {
                            "id": "event_detail",
                            "name": "事件详情",
                            "type": "textarea",
                            "required": True
                        },
                        {
                            "id": "importance",
                            "name": "重要程度",
                            "type": "slider",
                            "required": False
                        }
                    ]
                },
                {
                    "id": "preceding_events",
                    "name": "前置事件",
                    "type": "textarea",
                    "description": "导致当前事件的前置事件",
                    "required": False,
                    "support_selection": True
                },
                {
                    "id": "subsequent_events",
                    "name": "后续事件",
                    "type": "textarea",
                    "description": "当前事件引发的后续事件",
                    "required": False,
                    "support_selection": True
                },
                {
                    "id": "parallel_events",
                    "name": "并行事件",
                    "type": "textarea",
                    "description": "与当前事件同时发生的其他事件",
                    "required": False
                },
                {
                    "id": "timeline_notes",
                    "name": "时间线备注",
                    "type": "textarea",
                    "description": "关于时间线的其他备注",
                    "required": False
                }
            ]
        },
        {
            "id": "context_info",
            "name": "上下文关联属性类",
            "icon": "🔍",
            "description": "事件的上下文关联属性",
            "attributes": [
                {
                    "id": "related_events",
                    "name": "相关事件",
                    "type": "textarea",
                    "description": "与当前事件相关的其他事件",
                    "required": False
                },
                {
                    "id": "topic_tags",
                    "name": "主题标签",
                    "type": "tag_select",
                    "description": "事件相关的主题标签",
                    "required": False,
                    "options": [
                        {"value": "breaking", "label": "突发"},
                        {"value": "trending", "label": "热门"},
                        {"value": "urgent", "label": "紧急"},
                        {"value": "important", "label": "重要"},
                        {"value": "controversial", "label": "争议"},
                        {"value": "sensitive", "label": "敏感"},
                        {"value": "historical", "label": "历史"},
                        {"value": "regional", "label": "区域"},
                        {"value": "international", "label": "国际"},
                        {"value": "local", "label": "本地"}
                    ],
                    "multi_select": True
                },
                {
                    "id": "keywords",
                    "name": "关键词",
                    "type": "tag_select",
                    "description": "事件的关键词",
                    "required": False,
                    "options": [],
                    "allow_custom": True,
                    "multi_select": True
                },
                {
                    "id": "context_notes",
                    "name": "上下文备注",
                    "type": "textarea",
                    "description": "关于事件上下文的其他备注",
                    "required": False
                }
            ]
        }
    ],
    "annotation_config": {
        "support_selection_annotation": True,
        "selection_modes": ["single_word", "phrase", "sentence", "paragraph", "custom"],
        "relation_modes": ["direct_association", "causal_relation", "temporal_relation", "part_whole", "attribute_of"],
        "highlight_colors": {
            "basic_info": "#4f46e5",
            "time_info": "#059669",
            "location_info": "#d97706",
            "participant_info": "#dc2626",
            "event_type_info": "#7c3aed",
            "causality_info": "#db2777",
            "sentiment_info": "#0891b2",
            "source_info": "#65a30d",
            "timeline_info": "#ea580c",
            "context_info": "#6b7280"
        }
    }
}


def get_event_schema():
    """Get the complete event attribute schema."""
    return EVENT_ATTRIBUTE_SCHEMA


def get_attribute_by_id(attribute_id):
    """Get a specific attribute by its ID."""
    for category in EVENT_ATTRIBUTE_SCHEMA["categories"]:
        for attribute in category["attributes"]:
            if attribute["id"] == attribute_id:
                return attribute, category
    return None, None


def get_cascade_options(category_id, level, parent_value=None):
    """Get cascade options for a specific level."""
    category = None
    for cat in EVENT_ATTRIBUTE_SCHEMA["categories"]:
        if cat["id"] == category_id:
            category = cat
            break
    
    if not category:
        return []
    
    cascade_attr = None
    for attr in category["attributes"]:
        if attr.get("type") == "cascading_select":
            cascade_attr = attr
            break
    
    if not cascade_attr or "cascade_levels" not in cascade_attr:
        return []
    
    for level_config in cascade_attr["cascade_levels"]:
        if level_config["level"] == level:
            options = level_config.get("options", [])
            
            if parent_value and "groups" in cascade_attr:
                for opt in options:
                    if opt.get("value") == parent_value:
                        group_key = opt.get("children")
                        if group_key and group_key in cascade_attr["groups"]:
                            return cascade_attr["groups"][group_key]
            
            return options
    
    return []


def get_all_attributes_flat():
    """Get all attributes in a flat list with category info."""
    flat_list = []
    for category in EVENT_ATTRIBUTE_SCHEMA["categories"]:
        for attribute in category["attributes"]:
            flat_list.append({
                **attribute,
                "category_id": category["id"],
                "category_name": category["name"],
                "category_icon": category.get("icon", "")
            })
    return flat_list


def get_attribute_statistics():
    """Get statistics about the event attribute schema."""
    total_categories = len(EVENT_ATTRIBUTE_SCHEMA["categories"])
    total_attributes = sum(len(cat["attributes"]) for cat in EVENT_ATTRIBUTE_SCHEMA["categories"])
    
    type_distribution = {}
    for category in EVENT_ATTRIBUTE_SCHEMA["categories"]:
        for attribute in category["attributes"]:
            attr_type = attribute["type"]
            type_distribution[attr_type] = type_distribution.get(attr_type, 0) + 1
    
    return {
        "total_categories": total_categories,
        "total_attributes": total_attributes,
        "type_distribution": type_distribution,
        "categories": [
            {
                "id": cat["id"],
                "name": cat["name"],
                "icon": cat.get("icon", ""),
                "attribute_count": len(cat["attributes"])
            }
            for cat in EVENT_ATTRIBUTE_SCHEMA["categories"]
        ]
    }
