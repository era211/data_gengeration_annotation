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
                        {"value": "professional_media", "label": "专业媒体"},
                        {"value": "government", "label": "政府发布"},
                        {"value": "company", "label": "企业发布"},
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
                        {"value": "fr", "label": "法语"},
                        {"value": "de", "label": "德语"},
                        {"value": "es", "label": "西班牙语"},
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
                    "type": "text",
                    "description": "事件持续的时间长度",
                    "required": False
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
                        {"value": "UTC-5", "label": "东部时间 (UTC-5)"},
                        {"value": "UTC-8", "label": "太平洋时间 (UTC-8)"},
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
                    "id": "occurrence_location",
                    "name": "发生地点",
                    "type": "cascading_select",
                    "description": "事件发生的具体地点（级联选择）",
                    "required": False,
                    "support_selection": True,
                    "cascade_levels": [
                        {
                            "level": 1,
                            "name": "大洲/区域",
                            "options": [
                                {"value": "asia", "label": "亚洲", "children": "asia_countries"},
                                {"value": "europe", "label": "欧洲", "children": "europe_countries"},
                                {"value": "north_america", "label": "北美洲", "children": "na_countries"},
                                {"value": "south_america", "label": "南美洲", "children": "sa_countries"},
                                {"value": "africa", "label": "非洲", "children": "africa_countries"},
                                {"value": "oceania", "label": "大洋洲", "children": "oceania_countries"},
                                {"value": "antarctica", "label": "南极洲", "children": null},
                                {"value": "global", "label": "全球/跨国", "children": null},
                                {"value": "virtual", "label": "虚拟空间", "children": "virtual_types"}
                            ]
                        },
                        {
                            "level": 2,
                            "name": "国家/地区",
                            "groups": {
                                "asia_countries": [
                                    {"value": "china", "label": "中国", "children": "china_regions"},
                                    {"value": "japan", "label": "日本", "children": null},
                                    {"value": "korea_south", "label": "韩国", "children": null},
                                    {"value": "korea_north", "label": "朝鲜", "children": null},
                                    {"value": "india", "label": "印度", "children": null},
                                    {"value": "russia_asia", "label": "俄罗斯（亚洲部分）", "children": null},
                                    {"value": "thailand", "label": "泰国", "children": null},
                                    {"value": "vietnam", "label": "越南", "children": null},
                                    {"value": "singapore", "label": "新加坡", "children": null},
                                    {"value": "malaysia", "label": "马来西亚", "children": null},
                                    {"value": "indonesia", "label": "印度尼西亚", "children": null},
                                    {"value": "philippines", "label": "菲律宾", "children": null},
                                    {"value": "pakistan", "label": "巴基斯坦", "children": null},
                                    {"value": "bangladesh", "label": "孟加拉国", "children": null},
                                    {"value": "iran", "label": "伊朗", "children": null},
                                    {"value": "iraq", "label": "伊拉克", "children": null},
                                    {"value": "saudi_arabia", "label": "沙特阿拉伯", "children": null},
                                    {"value": "uae", "label": "阿联酋", "children": null},
                                    {"value": "israel", "label": "以色列", "children": null},
                                    {"value": "other_asia", "label": "其他亚洲国家", "children": null}
                                ],
                                "europe_countries": [
                                    {"value": "russia_europe", "label": "俄罗斯（欧洲部分）", "children": null},
                                    {"value": "germany", "label": "德国", "children": null},
                                    {"value": "france", "label": "法国", "children": null},
                                    {"value": "uk", "label": "英国", "children": null},
                                    {"value": "italy", "label": "意大利", "children": null},
                                    {"value": "spain", "label": "西班牙", "children": null},
                                    {"value": "poland", "label": "波兰", "children": null},
                                    {"value": "netherlands", "label": "荷兰", "children": null},
                                    {"value": "belgium", "label": "比利时", "children": null},
                                    {"value": "sweden", "label": "瑞典", "children": null},
                                    {"value": "norway", "label": "挪威", "children": null},
                                    {"value": "finland", "label": "芬兰", "children": null},
                                    {"value": "denmark", "label": "丹麦", "children": null},
                                    {"value": "switzerland", "label": "瑞士", "children": null},
                                    {"value": "austria", "label": "奥地利", "children": null},
                                    {"value": "other_europe", "label": "其他欧洲国家", "children": null}
                                ],
                                "na_countries": [
                                    {"value": "usa", "label": "美国", "children": "usa_states"},
                                    {"value": "canada", "label": "加拿大", "children": null},
                                    {"value": "mexico", "label": "墨西哥", "children": null},
                                    {"value": "other_na", "label": "其他北美洲国家", "children": null}
                                ],
                                "sa_countries": [
                                    {"value": "brazil", "label": "巴西", "children": null},
                                    {"value": "argentina", "label": "阿根廷", "children": null},
                                    {"value": "chile", "label": "智利", "children": null},
                                    {"value": "colombia", "label": "哥伦比亚", "children": null},
                                    {"value": "peru", "label": "秘鲁", "children": null},
                                    {"value": "other_sa", "label": "其他南美洲国家", "children": null}
                                ],
                                "africa_countries": [
                                    {"value": "egypt", "label": "埃及", "children": null},
                                    {"value": "south_africa", "label": "南非", "children": null},
                                    {"value": "nigeria", "label": "尼日利亚", "children": null},
                                    {"value": "kenya", "label": "肯尼亚", "children": null},
                                    {"value": "ethiopia", "label": "埃塞俄比亚", "children": null},
                                    {"value": "other_africa", "label": "其他非洲国家", "children": null}
                                ],
                                "oceania_countries": [
                                    {"value": "australia", "label": "澳大利亚", "children": null},
                                    {"value": "new_zealand", "label": "新西兰", "children": null},
                                    {"value": "other_oceania", "label": "其他大洋洲国家", "children": null}
                                ],
                                "virtual_types": [
                                    {"value": "internet", "label": "互联网", "children": null},
                                    {"value": "metaverse", "label": "元宇宙", "children": null},
                                    {"value": "online_game", "label": "网络游戏", "children": null},
                                    {"value": "social_platform", "label": "社交平台", "children": null},
                                    {"value": "other_virtual", "label": "其他虚拟空间", "children": null}
                                ],
                                "china_regions": [
                                    {"value": "beijing", "label": "北京市", "children": null},
                                    {"value": "shanghai", "label": "上海市", "children": null},
                                    {"value": "guangdong", "label": "广东省", "children": null},
                                    {"value": "zhejiang", "label": "浙江省", "children": null},
                                    {"value": "jiangsu", "label": "江苏省", "children": null},
                                    {"value": "shandong", "label": "山东省", "children": null},
                                    {"value": "henan", "label": "河南省", "children": null},
                                    {"value": "sichuan", "label": "四川省", "children": null},
                                    {"value": "hubei", "label": "湖北省", "children": null},
                                    {"value": "hunan", "label": "湖南省", "children": null},
                                    {"value": "fujian", "label": "福建省", "children": null},
                                    {"value": "shaanxi", "label": "陕西省", "children": null},
                                    {"value": "hebei", "label": "河北省", "children": null},
                                    {"value": "anhui", "label": "安徽省", "children": null},
                                    {"value": "liaoning", "label": "辽宁省", "children": null},
                                    {"value": "chongqing", "label": "重庆市", "children": null},
                                    {"value": "tianjin", "label": "天津市", "children": null},
                                    {"value": "jiangxi", "label": "江西省", "children": null},
                                    {"value": "guangxi", "label": "广西壮族自治区", "children": null},
                                    {"value": "yunnan", "label": "云南省", "children": null},
                                    {"value": "shanxi", "label": "山西省", "children": null},
                                    {"value": "guizhou", "label": "贵州省", "children": null},
                                    {"value": "heilongjiang", "label": "黑龙江省", "children": null},
                                    {"value": "jilin", "label": "吉林省", "children": null},
                                    {"value": "gansu", "label": "甘肃省", "children": null},
                                    {"value": "neimenggu", "label": "内蒙古自治区", "children": null},
                                    {"value": "xinjiang", "label": "新疆维吾尔自治区", "children": null},
                                    {"value": "hainan", "label": "海南省", "children": null},
                                    {"value": "ningxia", "label": "宁夏回族自治区", "children": null},
                                    {"value": "qinghai", "label": "青海省", "children": null},
                                    {"value": "xizang", "label": "西藏自治区", "children": null},
                                    {"value": "taiwan", "label": "台湾省", "children": null},
                                    {"value": "hongkong", "label": "香港特别行政区", "children": null},
                                    {"value": "macau", "label": "澳门特别行政区", "children": null},
                                    {"value": "other_china", "label": "其他地区", "children": null}
                                ],
                                "usa_states": [
                                    {"value": "california", "label": "加利福尼亚州", "children": null},
                                    {"value": "texas", "label": "得克萨斯州", "children": null},
                                    {"value": "new_york", "label": "纽约州", "children": null},
                                    {"value": "florida", "label": "佛罗里达州", "children": null},
                                    {"value": "illinois", "label": "伊利诺伊州", "children": null},
                                    {"value": "pennsylvania", "label": "宾夕法尼亚州", "children": null},
                                    {"value": "ohio", "label": "俄亥俄州", "children": null},
                                    {"value": "georgia", "label": "佐治亚州", "children": null},
                                    {"value": "north_carolina", "label": "北卡罗来纳州", "children": null},
                                    {"value": "michigan", "label": "密歇根州", "children": null},
                                    {"value": "other_usa", "label": "其他州", "children": null}
                                ]
                            }
                        },
                        {
                            "level": 3,
                            "name": "具体城市/区域",
                            "allow_custom_input": True
                        }
                    ]
                },
                {
                    "id": "location_type",
                    "name": "地点类型",
                    "type": "tag_select",
                    "description": "地点的类型分类",
                    "required": False,
                    "multi_select": True,
                    "options": [
                        {"value": "building", "label": "建筑物"},
                        {"value": "street", "label": "街道"},
                        {"value": "district", "label": "区域"},
                        {"value": "park", "label": "公园"},
                        {"value": "stadium", "label": "体育场馆"},
                        {"value": "hospital", "label": "医院"},
                        {"value": "school", "label": "学校"},
                        {"value": "office_building", "label": "办公楼"},
                        {"value": "shopping_mall", "label": "商场"},
                        {"value": "restaurant", "label": "餐厅"},
                        {"value": "hotel", "label": "酒店"},
                        {"value": "station", "label": "车站"},
                        {"value": "airport", "label": "机场"},
                        {"value": "port", "label": "港口"},
                        {"value": "mountain", "label": "山区"},
                        {"value": "river", "label": "河流"},
                        {"value": "sea", "label": "海域"},
                        {"value": "forest", "label": "森林"},
                        {"value": "desert", "label": "沙漠"},
                        {"value": "indoor", "label": "室内"},
                        {"value": "outdoor", "label": "室外"},
                        {"value": "other", "label": "其他"}
                    ]
                },
                {
                    "id": "geo_coordinates",
                    "name": "地理坐标",
                    "type": "text",
                    "description": "地点的经纬度坐标 (格式: 经度,纬度)",
                    "required": False
                },
                {
                    "id": "location_confidence",
                    "name": "地点置信度",
                    "type": "slider",
                    "description": "地点信息的置信程度",
                    "required": False,
                    "min_value": 0,
                    "max_value": 1,
                    "step": 0.1
                },
                {
                    "id": "location_hierarchy",
                    "name": "地点层级",
                    "type": "tag_select",
                    "description": "地点的层级结构",
                    "required": False,
                    "multi_select": True,
                    "options": [
                        {"value": "point", "label": "精确点位"},
                        {"value": "street", "label": "街道级别"},
                        {"value": "district", "label": "区县级别"},
                        {"value": "city", "label": "城市级别"},
                        {"value": "province", "label": "省份级别"},
                        {"value": "country", "label": "国家级别"},
                        {"value": "region", "label": "区域级别"},
                        {"value": "continent", "label": "大洲级别"},
                        {"value": "global", "label": "全球范围"}
                    ]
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
                    "description": "事件的主要参与方",
                    "required": False,
                    "support_selection": True,
                    "entity_fields": [
                        {"id": "name", "name": "名称", "type": "text", "required": True},
                        {"id": "type", "name": "类型", "type": "select", "required": True, "options": [
                            {"value": "individual", "label": "个人"},
                            {"value": "organization", "label": "组织"},
                            {"value": "government", "label": "政府机构"},
                            {"value": "company", "label": "公司企业"},
                            {"value": "group", "label": "群体"},
                            {"value": "unknown", "label": "未知"}
                        ]},
                        {"id": "role", "name": "角色", "type": "select", "required": False, "options": [
                            {"value": "initiator", "label": "发起者"},
                            {"value": "victim", "label": "受害者"},
                            {"value": "perpetrator", "label": "施害者"},
                            {"value": "witness", "label": "目击者"},
                            {"value": "mediator", "label": "调解者"},
                            {"value": "beneficiary", "label": "受益者"},
                            {"value": "observer", "label": "观察者"},
                            {"value": "other", "label": "其他"}
                        ]},
                        {"id": "identity", "name": "身份", "type": "text", "required": False}
                    ]
                },
                {
                    "id": "secondary_participants",
                    "name": "次要参与者",
                    "type": "entity_list",
                    "description": "事件的次要参与方",
                    "required": False,
                    "support_selection": True,
                    "entity_fields": [
                        {"id": "name", "name": "名称", "type": "text", "required": True},
                        {"id": "type", "name": "类型", "type": "select", "required": True, "options": [
                            {"value": "individual", "label": "个人"},
                            {"value": "organization", "label": "组织"},
                            {"value": "government", "label": "政府机构"},
                            {"value": "company", "label": "公司企业"},
                            {"value": "group", "label": "群体"},
                            {"value": "unknown", "label": "未知"}
                        ]},
                        {"id": "role", "name": "角色", "type": "select", "required": False}
                    ]
                },
                {
                    "id": "participant_count",
                    "name": "参与者数量",
                    "type": "cascading_select",
                    "description": "参与事件的总人数（范围选择）",
                    "required": False,
                    "cascade_levels": [
                        {
                            "level": 1,
                            "name": "数量级",
                            "options": [
                                {"value": "single", "label": "单人", "children": null},
                                {"value": "small", "label": "少数人 (2-10)", "children": null},
                                {"value": "medium", "label": "中等规模 (11-100)", "children": null},
                                {"value": "large", "label": "大规模 (101-1000)", "children": null},
                                {"value": "huge", "label": "超大规模 (1000+)", "children": null},
                                {"value": "unknown", "label": "人数未知", "children": null}
                            ]
                        }
                    ]
                },
                {
                    "id": "participant_relations",
                    "name": "参与者关系",
                    "type": "tag_select",
                    "description": "参与者之间的关系类型",
                    "required": False,
                    "multi_select": True,
                    "options": [
                        {"value": "family", "label": "亲属关系"},
                        {"value": "colleague", "label": "同事关系"},
                        {"value": "friend", "label": "朋友关系"},
                        {"value": "enemy", "label": "敌对关系"},
                        {"value": "stranger", "label": "陌生人"},
                        {"value": "business", "label": "商业伙伴"},
                        {"value": "legal", "label": "法律关系"},
                        {"value": "hierarchical", "label": "上下级关系"},
                        {"value": "peer", "label": "同辈关系"},
                        {"value": "unknown", "label": "关系未知"}
                    ]
                },
                {
                    "id": "organization_types",
                    "name": "组织类型",
                    "type": "tag_select",
                    "description": "参与组织的类型",
                    "required": False,
                    "multi_select": True,
                    "options": [
                        {"value": "government", "label": "政府机构"},
                        {"value": "state_owned", "label": "国有企业"},
                        {"value": "private", "label": "民营企业"},
                        {"value": "foreign", "label": "外资企业"},
                        {"value": "ngo", "label": "非政府组织"},
                        {"value": "educational", "label": "教育机构"},
                        {"value": "medical", "label": "医疗机构"},
                        {"value": "military", "label": "军事机构"},
                        {"value": "media", "label": "媒体机构"},
                        {"value": "religious", "label": "宗教组织"},
                        {"value": "criminal", "label": "犯罪组织"},
                        {"value": "other", "label": "其他类型"}
                    ]
                },
                {
                    "id": "individual_identities",
                    "name": "个人身份",
                    "type": "tag_select",
                    "description": "参与个人的身份标签",
                    "required": False,
                    "multi_select": True,
                    "options": [
                        {"value": "student", "label": "学生"},
                        {"value": "worker", "label": "工人"},
                        {"value": "professional", "label": "专业人士"},
                        {"value": "manager", "label": "管理人员"},
                        {"value": "entrepreneur", "label": "企业家"},
                        {"value": "government_official", "label": "政府官员"},
                        {"value": "celebrity", "label": "名人"},
                        {"value": "criminal", "label": "犯罪人员"},
                        {"value": "victim", "label": "受害者"},
                        {"value": "witness", "label": "目击者"},
                        {"value": "elderly", "label": "老年人"},
                        {"value": "minor", "label": "未成年人"},
                        {"value": "disabled", "label": "残障人士"},
                        {"value": "foreigner", "label": "外籍人士"},
                        {"value": "other", "label": "其他身份"}
                    ]
                }
            ]
        },
        {
            "id": "event_type_info",
            "name": "事件类型属性类",
            "icon": "🏷️",
            "description": "事件的类型相关属性",
            "attributes": [
                {
                    "id": "main_event_type",
                    "name": "主事件类型",
                    "type": "cascading_select",
                    "description": "事件的主要类型分类（级联选择）",
                    "required": True,
                    "support_selection": True,
                    "cascade_levels": [
                        {
                            "level": 1,
                            "name": "一级分类",
                            "options": [
                                {"value": "accident", "label": "事故灾害", "children": "accident_subtypes"},
                                {"value": "crime", "label": "犯罪事件", "children": "crime_subtypes"},
                                {"value": "business", "label": "商业事件", "children": "business_subtypes"},
                                {"value": "political", "label": "政治事件", "children": "political_subtypes"},
                                {"value": "social", "label": "社会事件", "children": "social_subtypes"},
                                {"value": "sports", "label": "体育事件", "children": "sports_subtypes"},
                                {"value": "entertainment", "label": "娱乐事件", "children": "entertainment_subtypes"},
                                {"value": "technology", "label": "科技事件", "children": "tech_subtypes"},
                                {"value": "health", "label": "医疗健康事件", "children": "health_subtypes"},
                                {"value": "education", "label": "教育事件", "children": "education_subtypes"},
                                {"value": "environment", "label": "环境事件", "children": "environment_subtypes"},
                                {"value": "transportation", "label": "交通事件", "children": "transport_subtypes"},
                                {"value": "financial", "label": "金融事件", "children": "financial_subtypes"},
                                {"value": "cultural", "label": "文化事件", "children": "cultural_subtypes"},
                                {"value": "natural", "label": "自然灾害", "children": "natural_subtypes"},
                                {"value": "other", "label": "其他事件", "children": "other_subtypes"}
                            ]
                        },
                        {
                            "level": 2,
                            "name": "二级分类",
                            "groups": {
                                "accident_subtypes": [
                                    {"value": "traffic_accident", "label": "交通事故", "children": "traffic_detail"},
                                    {"value": "industrial_accident", "label": "工业事故", "children": "industrial_detail"},
                                    {"value": "fire", "label": "火灾事故", "children": "fire_detail"},
                                    {"value": "construction_accident", "label": "建筑事故", "children": null},
                                    {"value": "mining_accident", "label": "矿难事故", "children": null},
                                    {"value": "chemical_accident", "label": "化学品事故", "children": null},
                                    {"value": "nuclear_accident", "label": "核事故", "children": null},
                                    {"value": "other_accident", "label": "其他事故", "children": null}
                                ],
                                "crime_subtypes": [
                                    {"value": "violent_crime", "label": "暴力犯罪", "children": "violent_detail"},
                                    {"value": "property_crime", "label": "财产犯罪", "children": "property_detail"},
                                    {"value": "economic_crime", "label": "经济犯罪", "children": "economic_detail"},
                                    {"value": "drug_crime", "label": "毒品犯罪", "children": null},
                                    {"value": "cyber_crime", "label": "网络犯罪", "children": "cyber_detail"},
                                    {"value": "organized_crime", "label": "有组织犯罪", "children": null},
                                    {"value": "white_collar", "label": "白领犯罪", "children": null},
                                    {"value": "juvenile_crime", "label": "未成年人犯罪", "children": null},
                                    {"value": "other_crime", "label": "其他犯罪", "children": null}
                                ],
                                "business_subtypes": [
                                    {"value": "merger_acquisition", "label": "并购重组", "children": null},
                                    {"value": "financing", "label": "融资事件", "children": null},
                                    {"value": "ipo", "label": "上市事件", "children": null},
                                    {"value": "bankruptcy", "label": "破产清算", "children": null},
                                    {"value": "labor_dispute", "label": "劳资纠纷", "children": null},
                                    {"value": "product_release", "label": "产品发布", "children": null},
                                    {"value": "cooperation", "label": "商业合作", "children": null},
                                    {"value": "lawsuit", "label": "商业诉讼", "children": null},
                                    {"value": "scandal", "label": "企业丑闻", "children": null},
                                    {"value": "other_business", "label": "其他商业事件", "children": null}
                                ],
                                "political_subtypes": [
                                    {"value": "election", "label": "选举事件", "children": null},
                                    {"value": "legislation", "label": "立法事件", "children": null},
                                    {"value": "policy_change", "label": "政策变动", "children": null},
                                    {"value": "diplomatic_event", "label": "外交事件", "children": null},
                                    {"value": "political_scandal", "label": "政治丑闻", "children": null},
                                    {"value": "protest", "label": "抗议示威", "children": null},
                                    {"value": "coup", "label": "政变事件", "children": null},
                                    {"value": "war_conflict", "label": "战争冲突", "children": null},
                                    {"value": "other_political", "label": "其他政治事件", "children": null}
                                ],
                                "social_subtypes": [
                                    {"value": "public_security", "label": "公共安全事件", "children": null},
                                    {"value": "mass_incident", "label": "群体性事件", "children": null},
                                    {"value": "food_safety", "label": "食品安全事件", "children": null},
                                    {"value": "product_safety", "label": "产品安全事件", "children": null},
                                    {"value": "price_fluctuation", "label": "物价波动", "children": null},
                                    {"value": "scam", "label": "诈骗事件", "children": null},
                                    {"value": "discrimination", "label": "歧视事件", "children": null},
                                    {"value": "charity_event", "label": "慈善公益", "children": null},
                                    {"value": "other_social", "label": "其他社会事件", "children": null}
                                ],
                                "sports_subtypes": [
                                    {"value": "competition", "label": "赛事事件", "children": "competition_detail"},
                                    {"value": "athlete_event", "label": "运动员事件", "children": null},
                                    {"value": "referee_controversy", "label": "裁判争议", "children": null},
                                    {"value": "doping_scandal", "label": "兴奋剂丑闻", "children": null},
                                    {"value": "transfer", "label": "转会事件", "children": null},
                                    {"value": "injury", "label": "伤病事件", "children": null},
                                    {"value": "other_sports", "label": "其他体育事件", "children": null}
                                ],
                                "entertainment_subtypes": [
                                    {"value": "celebrity_scandal", "label": "明星绯闻", "children": null},
                                    {"value": "movie_release", "label": "电影上映", "children": null},
                                    {"value": "music_release", "label": "音乐发布", "children": null},
                                    {"value": "award_ceremony", "label": "颁奖典礼", "children": null},
                                    {"value": "concert", "label": "演唱会/演出", "children": null},
                                    {"value": "fashion_event", "label": "时尚活动", "children": null},
                                    {"value": "relationship", "label": "恋爱/婚姻", "children": null},
                                    {"value": "divorce", "label": "离婚事件", "children": null},
                                    {"value": "death", "label": "去世事件", "children": null},
                                    {"value": "other_entertainment", "label": "其他娱乐事件", "children": null}
                                ],
                                "tech_subtypes": [
                                    {"value": "breakthrough", "label": "技术突破", "children": null},
                                    {"value": "product_launch", "label": "产品发布", "children": null},
                                    {"value": "security_vulnerability", "label": "安全漏洞", "children": null},
                                    {"value": "data_breach", "label": "数据泄露", "children": null},
                                    {"value": "ai_ethics", "label": "AI伦理事件", "children": null},
                                    {"value": "patent_dispute", "label": "专利纠纷", "children": null},
                                    {"value": "standard_setting", "label": "标准制定", "children": null},
                                    {"value": "other_tech", "label": "其他科技事件", "children": null}
                                ],
                                "health_subtypes": [
                                    {"value": "epidemic", "label": "传染病疫情", "children": null},
                                    {"value": "food_poisoning", "label": "食物中毒", "children": null},
                                    {"value": "medical_accident", "label": "医疗事故", "children": null},
                                    {"value": "drug_safety", "label": "药品安全", "children": null},
                                    {"value": "vaccine_event", "label": "疫苗事件", "children": null},
                                    {"value": "medical_breakthrough", "label": "医学突破", "children": null},
                                    {"value": "public_health_crisis", "label": "公共卫生危机", "children": null},
                                    {"value": "other_health", "label": "其他医疗事件", "children": null}
                                ],
                                "education_subtypes": [
                                    {"value": "exam_event", "label": "考试事件", "children": null},
                                    {"value": "admission", "label": "招生事件", "children": null},
                                    {"value": "campus_violence", "label": "校园暴力", "children": null},
                                    {"value": "teacher_student_conflict", "label": "师生冲突", "children": null},
                                    {"value": "education_reform", "label": "教育改革", "children": null},
                                    {"value": "tuition_issue", "label": "学费问题", "children": null},
                                    {"value": "other_education", "label": "其他教育事件", "children": null}
                                ],
                                "environment_subtypes": [
                                    {"value": "pollution", "label": "环境污染", "children": "pollution_detail"},
                                    {"value": "climate_event", "label": "气候事件", "children": null},
                                    {"value": "resource_depletion", "label": "资源枯竭", "children": null},
                                    {"value": "biodiversity_loss", "label": "生物多样性丧失", "children": null},
                                    {"value": "environmental_protest", "label": "环保抗议", "children": null},
                                    {"value": "energy_transition", "label": "能源转型", "children": null},
                                    {"value": "other_environment", "label": "其他环境事件", "children": null}
                                ],
                                "transport_subtypes": [
                                    {"value": "traffic_jam", "label": "交通拥堵", "children": null},
                                    {"value": "flight_delay", "label": "航班延误", "children": null},
                                    {"value": "train_delay", "label": "列车延误", "children": null},
                                    {"value": "subway_incident", "label": "地铁事件", "children": null},
                                    {"value": "road_closure", "label": "道路封闭", "children": null},
                                    {"value": "other_transport", "label": "其他交通事件", "children": null}
                                ],
                                "financial_subtypes": [
                                    {"value": "market_crash", "label": "股市崩盘", "children": null},
                                    {"value": "bank_run", "label": "银行挤兑", "children": null},
                                    {"value": "currency_crisis", "label": "货币危机", "children": null},
                                    {"value": "inflation_surge", "label": "通胀飙升", "children": null},
                                    {"value": "interest_rate_change", "label": "利率变动", "children": null},
                                    {"value": "financial_fraud", "label": "金融诈骗", "children": null},
                                    {"value": "other_financial", "label": "其他金融事件", "children": null}
                                ],
                                "cultural_subtypes": [
                                    {"value": "cultural_festival", "label": "文化节日", "children": null},
                                    {"value": "art_exhibition", "label": "艺术展览", "children": null},
                                    {"value": "cultural_exchange", "label": "文化交流", "children": null},
                                    {"value": "cultural_controversy", "label": "文化争议", "children": null},
                                    {"value": "heritage_discovery", "label": "文物发现", "children": null},
                                    {"value": "other_cultural", "label": "其他文化事件", "children": null}
                                ],
                                "natural_subtypes": [
                                    {"value": "earthquake", "label": "地震", "children": null},
                                    {"value": "typhoon", "label": "台风/飓风", "children": null},
                                    {"value": "flood", "label": "洪水", "children": null},
                                    {"value": "drought", "label": "干旱", "children": null},
                                    {"value": "landslide", "label": "山体滑坡", "children": null},
                                    {"value": "tsunami", "label": "海啸", "children": null},
                                    {"value": "volcanic_eruption", "label": "火山喷发", "children": null},
                                    {"value": "tornado", "label": "龙卷风", "children": null},
                                    {"value": "hailstorm", "label": "冰雹", "children": null},
                                    {"value": "blizzard", "label": "暴雪", "children": null},
                                    {"value": "heatwave", "label": "高温热浪", "children": null},
                                    {"value": "cold_wave", "label": "寒潮", "children": null},
                                    {"value": "other_natural", "label": "其他自然灾害", "children": null}
                                ],
                                "other_subtypes": [
                                    {"value": "unknown", "label": "未知类型", "children": null},
                                    {"value": "hybrid", "label": "混合型事件", "children": null}
                                ]
                            }
                        },
                        {
                            "level": 3,
                            "name": "三级分类",
                            "groups": {
                                "traffic_detail": [
                                    {"value": "car_accident", "label": "汽车事故"},
                                    {"value": "truck_accident", "label": "货车事故"},
                                    {"value": "bus_accident", "label": "公交车事故"},
                                    {"value": "train_accident", "label": "火车事故"},
                                    {"value": "plane_crash", "label": "飞机失事"},
                                    {"value": "ship_accident", "label": "船舶事故"},
                                    {"value": "motorcycle_accident", "label": "摩托车事故"},
                                    {"value": "bicycle_accident", "label": "自行车事故"},
                                    {"value": "pedestrian_accident", "label": "行人事故"},
                                    {"value": "other_traffic", "label": "其他交通事故"}
                                ],
                                "industrial_detail": [
                                    {"value": "machine_accident", "label": "机械事故"},
                                    {"value": "electrical_accident", "label": "电气事故"},
                                    {"value": "explosion", "label": "爆炸事故"},
                                    {"value": "toxic_leak", "label": "有毒物质泄漏"},
                                    {"value": "fall_accident", "label": "坠落事故"},
                                    {"value": "collapse", "label": "坍塌事故"},
                                    {"value": "other_industrial", "label": "其他工业事故"}
                                ],
                                "fire_detail": [
                                    {"value": "building_fire", "label": "建筑火灾"},
                                    {"value": "forest_fire", "label": "森林火灾"},
                                    {"value": "vehicle_fire", "label": "车辆火灾"},
                                    {"value": "factory_fire", "label": "工厂火灾"},
                                    {"value": "residential_fire", "label": "住宅火灾"},
                                    {"value": "commercial_fire", "label": "商业场所火灾"},
                                    {"value": "other_fire", "label": "其他火灾"}
                                ],
                                "violent_detail": [
                                    {"value": "murder", "label": "故意杀人"},
                                    {"value": "assault", "label": "故意伤害"},
                                    {"value": "robbery", "label": "抢劫"},
                                    {"value": "rape", "label": "强奸"},
                                    {"value": "kidnapping", "label": "绑架"},
                                    {"value": "domestic_violence", "label": "家庭暴力"},
                                    {"value": "terrorism", "label": "恐怖主义"},
                                    {"value": "other_violent", "label": "其他暴力犯罪"}
                                ],
                                "property_detail": [
                                    {"value": "theft", "label": "盗窃"},
                                    {"value": "burglary", "label": "入室盗窃"},
                                    {"value": "larceny", "label": "抢夺"},
                                    {"value": "fraud", "label": "诈骗"},
                                    {"value": "embezzlement", "label": "侵占"},
                                    {"value": "extortion", "label": "敲诈勒索"},
                                    {"value": "other_property", "label": "其他财产犯罪"}
                                ],
                                "economic_detail": [
                                    {"value": "tax_evasion", "label": "逃税"},
                                    {"value": "money_laundering", "label": "洗钱"},
                                    {"value": "insider_trading", "label": "内幕交易"},
                                    {"value": "market_manipulation", "label": "市场操纵"},
                                    {"value": "bribery", "label": "贿赂"},
                                    {"value": "corruption", "label": "腐败"},
                                    {"value": "other_economic", "label": "其他经济犯罪"}
                                ],
                                "cyber_detail": [
                                    {"value": "hacking", "label": "黑客攻击"},
                                    {"value": "phishing", "label": "网络钓鱼"},
                                    {"value": "malware", "label": "恶意软件"},
                                    {"value": "ddos", "label": "DDoS攻击"},
                                    {"value": "identity_theft", "label": "身份盗用"},
                                    {"value": "online_fraud", "label": "网络诈骗"},
                                    {"value": "other_cyber", "label": "其他网络犯罪"}
                                ],
                                "competition_detail": [
                                    {"value": "championship", "label": "冠军争夺"},
                                    {"value": "upset", "label": "爆冷"},
                                    {"value": "record_breaking", "label": "破纪录"},
                                    {"value": "controversial_decision", "label": "争议判罚"},
                                    {"value": "injury_incident", "label": "伤病事件"},
                                    {"value": "other_competition", "label": "其他赛事事件"}
                                ],
                                "pollution_detail": [
                                    {"value": "air_pollution", "label": "空气污染"},
                                    {"value": "water_pollution", "label": "水污染"},
                                    {"value": "soil_pollution", "label": "土壤污染"},
                                    {"value": "noise_pollution", "label": "噪音污染"},
                                    {"value": "light_pollution", "label": "光污染"},
                                    {"value": "plastic_pollution", "label": "塑料污染"},
                                    {"value": "nuclear_pollution", "label": "核污染"},
                                    {"value": "other_pollution", "label": "其他污染"}
                                ]
                            },
                            "allow_custom_input": True
                        }
                    ]
                },
                {
                    "id": "event_domain",
                    "name": "事件领域",
                    "type": "tag_select",
                    "description": "事件所属的领域",
                    "required": False,
                    "multi_select": True,
                    "options": [
                        {"value": "politics", "label": "政治"},
                        {"value": "economy", "label": "经济"},
                        {"value": "culture", "label": "文化"},
                        {"value": "society", "label": "社会"},
                        {"value": "science", "label": "科技"},
                        {"value": "education", "label": "教育"},
                        {"value": "health", "label": "医疗"},
                        {"value": "environment", "label": "环境"},
                        {"value": "military", "label": "军事"},
                        {"value": "sports", "label": "体育"},
                        {"value": "entertainment", "label": "娱乐"},
                        {"value": "law", "label": "法律"},
                        {"value": "religion", "label": "宗教"},
                        {"value": "international", "label": "国际关系"},
                        {"value": "cross_domain", "label": "跨领域"}
                    ]
                },
                {
                    "id": "event_severity",
                    "name": "事件严重程度",
                    "type": "select",
                    "description": "事件的严重程度等级",
                    "required": False,
                    "options": [
                        {"value": "trivial", "label": "轻微"},
                        {"value": "minor", "label": "一般"},
                        {"value": "moderate", "label": "中等"},
                        {"value": "severe", "label": "严重"},
                        {"value": "critical", "label": "极其严重"}
                    ]
                },
                {
                    "id": "event_urgency",
                    "name": "事件紧急程度",
                    "type": "select",
                    "description": "事件的紧急程度等级",
                    "required": False,
                    "options": [
                        {"value": "low", "label": "低"},
                        {"value": "medium", "label": "中"},
                        {"value": "high", "label": "高"},
                        {"value": "critical", "label": "紧急"}
                    ]
                },
                {
                    "id": "event_scale",
                    "name": "事件规模",
                    "type": "cascading_select",
                    "description": "事件的影响范围",
                    "required": False,
                    "cascade_levels": [
                        {
                            "level": 1,
                            "name": "影响范围",
                            "options": [
                                {"value": "individual", "label": "个体影响", "children": null},
                                {"value": "local", "label": "地方影响", "children": "local_detail"},
                                {"value": "regional", "label": "区域影响", "children": null},
                                {"value": "national", "label": "全国影响", "children": null},
                                {"value": "international", "label": "国际影响", "children": null},
                                {"value": "global", "label": "全球影响", "children": null}
                            ]
                        },
                        {
                            "level": 2,
                            "name": "地方级别",
                            "groups": {
                                "local_detail": [
                                    {"value": "community", "label": "社区/街道"},
                                    {"value": "town", "label": "乡镇"},
                                    {"value": "district", "label": "区县"},
                                    {"value": "city", "label": "城市"}
                                ]
                            }
                        }
                    ]
                },
                {
                    "id": "event_frequency",
                    "name": "事件频率",
                    "type": "select",
                    "description": "事件发生的频率",
                    "required": False,
                    "options": [
                        {"value": "unique", "label": "罕见/首次"},
                        {"value": "rare", "label": "偶发"},
                        {"value": "occasional", "label": "时有发生"},
                        {"value": "frequent", "label": "频繁发生"},
                        {"value": "recurring", "label": "周期性发生"},
                        {"value": "chronic", "label": "长期持续"}
                    ]
                },
                {
                    "id": "event_typicality",
                    "name": "事件典型性",
                    "type": "slider",
                    "description": "事件的典型程度 (0-1)",
                    "required": False,
                    "min_value": 0,
                    "max_value": 1,
                    "step": 0.1
                }
            ]
        },
        {
            "id": "causality_info",
            "name": "因果关系属性类",
            "icon": "🔗",
            "description": "事件的因果关系相关属性",
            "attributes": [
                {
                    "id": "direct_causes",
                    "name": "直接原因",
                    "type": "entity_list",
                    "description": "导致事件发生的直接原因",
                    "required": False,
                    "support_selection": True,
                    "entity_fields": [
                        {"id": "description", "name": "原因描述", "type": "textarea", "required": True},
                        {"id": "type", "name": "原因类型", "type": "tag_select", "required": False, "multi_select": True, "options": [
                            {"value": "human_error", "label": "人为失误"},
                            {"value": "mechanical_failure", "label": "机械故障"},
                            {"value": "natural_factor", "label": "自然因素"},
                            {"value": "social_factor", "label": "社会因素"},
                            {"value": "economic_factor", "label": "经济因素"},
                            {"value": "political_factor", "label": "政治因素"},
                            {"value": "technical_factor", "label": "技术因素"},
                            {"value": "unknown", "label": "未知原因"}
                        ]},
                        {"id": "confidence", "name": "置信度", "type": "slider", "required": False}
                    ]
                },
                {
                    "id": "root_causes",
                    "name": "根本原因",
                    "type": "entity_list",
                    "description": "导致事件发生的根本原因",
                    "required": False,
                    "support_selection": True,
                    "entity_fields": [
                        {"id": "description", "name": "原因描述", "type": "textarea", "required": True},
                        {"id": "analysis_method", "name": "分析方法", "type": "select", "required": False, "options": [
                            {"value": "5_whys", "label": "5为什么分析法"},
                            {"value": "fishbone", "label": "鱼骨图"},
                            {"value": "fault_tree", "label": "故障树分析"},
                            {"value": "expert_opinion", "label": "专家判断"},
                            {"value": "data_analysis", "label": "数据分析"},
                            {"value": "other", "label": "其他方法"}
                        ]}
                    ]
                },
                {
                    "id": "triggering_factors",
                    "name": "触发因素",
                    "type": "entity_list",
                    "description": "触发事件的具体因素",
                    "required": False,
                    "support_selection": True,
                    "entity_fields": [
                        {"id": "description", "name": "因素描述", "type": "text", "required": True},
                        {"id": "timing", "name": "触发时机", "type": "datetime", "required": False}
                    ]
                },
                {
                    "id": "direct_results",
                    "name": "直接结果",
                    "type": "entity_list",
                    "description": "事件导致的直接结果",
                    "required": False,
                    "support_selection": True,
                    "entity_fields": [
                        {"id": "description", "name": "结果描述", "type": "textarea", "required": True},
                        {"id": "impact_level", "name": "影响程度", "type": "select", "required": False, "options": [
                            {"value": "minor", "label": "轻微影响"},
                            {"value": "moderate", "label": "中等影响"},
                            {"value": "severe", "label": "严重影响"},
                            {"value": "catastrophic", "label": "灾难性影响"}
                        ]},
                        {"id": "timeframe", "name": "影响时间范围", "type": "select", "required": False, "options": [
                            {"value": "immediate", "label": "即时影响"},
                            {"value": "short_term", "label": "短期影响"},
                            {"value": "medium_term", "label": "中期影响"},
                            {"value": "long_term", "label": "长期影响"}
                        ]}
                    ]
                },
                {
                    "id": "indirect_results",
                    "name": "间接结果",
                    "type": "entity_list",
                    "description": "事件导致的间接结果",
                    "required": False,
                    "support_selection": True,
                    "entity_fields": [
                        {"id": "description", "name": "结果描述", "type": "textarea", "required": True},
                        {"id": "chain_length", "name": "传导链长度", "type": "number", "required": False},
                        {"id": "mediating_factor", "name": "中介因素", "type": "text", "required": False}
                    ]
                },
                {
                    "id": "causality_confidence",
                    "name": "因果置信度",
                    "type": "slider",
                    "description": "因果关系的置信程度 (0-1)",
                    "required": False,
                    "min_value": 0,
                    "max_value": 1,
                    "step": 0.1
                },
                {
                    "id": "causality_type",
                    "name": "因果关系类型",
                    "type": "tag_select",
                    "description": "因果关系的类型",
                    "required": False,
                    "multi_select": True,
                    "options": [
                        {"value": "direct", "label": "直接因果"},
                        {"value": "indirect", "label": "间接因果"},
                        {"value": "chain", "label": "链式因果"},
                        {"value": "convergent", "label": "汇聚因果"},
                        {"value": "divergent", "label": "发散因果"},
                        {"value": "cyclical", "label": "循环因果"},
                        {"value": "probabilistic", "label": "概率因果"},
                        {"value": "deterministic", "label": "确定因果"},
                        {"value": "spurious", "label": "虚假相关"},
                        {"value": "unknown", "label": "关系未知"}
                    ]
                }
            ]
        },
        {
            "id": "sentiment_info",
            "name": "情感倾向属性类",
            "icon": "💭",
            "description": "事件的情感倾向相关属性",
            "attributes": [
                {
                    "id": "overall_sentiment",
                    "name": "整体情感",
                    "type": "select",
                    "description": "事件的整体情感倾向",
                    "required": False,
                    "support_selection": True,
                    "options": [
                        {"value": "positive", "label": "正面"},
                        {"value": "negative", "label": "负面"},
                        {"value": "neutral", "label": "中性"},
                        {"value": "mixed", "label": "混合"},
                        {"value": "controversial", "label": "争议性"}
                    ]
                },
                {
                    "id": "sentiment_intensity",
                    "name": "情感强度",
                    "type": "slider",
                    "description": "情感表达的强度 (0-1)",
                    "required": False,
                    "min_value": 0,
                    "max_value": 1,
                    "step": 0.1
                },
                {
                    "id": "sentiment_subject",
                    "name": "情感主体",
                    "type": "entity_list",
                    "description": "情感所指向的主体",
                    "required": False,
                    "support_selection": True,
                    "entity_fields": [
                        {"id": "name", "name": "主体名称", "type": "text", "required": True},
                        {"id": "sentiment", "name": "情感倾向", "type": "select", "required": True, "options": [
                            {"value": "positive", "label": "正面"},
                            {"value": "negative", "label": "负面"},
                            {"value": "neutral", "label": "中性"},
                            {"value": "sympathy", "label": "同情"},
                            {"value": "anger", "label": "愤怒"},
                            {"value": "fear", "label": "恐惧"},
                            {"value": "joy", "label": "喜悦"},
                            {"value": "sadness", "label": "悲伤"},
                            {"value": "surprise", "label": "惊讶"},
                            {"value": "disgust", "label": "厌恶"}
                        ]},
                        {"id": "intensity", "name": "强度", "type": "slider", "required": False}
                    ]
                },
                {
                    "id": "sentiment_sources",
                    "name": "情感来源",
                    "type": "tag_select",
                    "description": "情感表达的来源",
                    "required": False,
                    "multi_select": True,
                    "options": [
                        {"value": "official_media", "label": "官方媒体"},
                        {"value": "social_media", "label": "社交媒体"},
                        {"value": "public_opinion", "label": "公众舆论"},
                        {"value": "expert_comment", "label": "专家评论"},
                        {"value": "celebrity_comment", "label": "名人评价"},
                        {"value": "international_media", "label": "国际媒体"},
                        {"value": "other", "label": "其他来源"}
                    ]
                },
                {
                    "id": "sentiment_evolution",
                    "name": "情感演变",
                    "type": "tag_select",
                    "description": "情感态度的演变趋势",
                    "required": False,
                    "multi_select": True,
                    "options": [
                        {"value": "stable", "label": "保持稳定"},
                        {"value": "polarizing", "label": "日趋分化"},
                        {"value": "converging", "label": "趋于一致"},
                        {"value": "shifting_positive", "label": "转向正面"},
                        {"value": "shifting_negative", "label": "转向负面"},
                        {"value": "intensifying", "label": "情感强化"},
                        {"value": "weakening", "label": "情感减弱"},
                        {"value": "uncertain", "label": "趋势不明"}
                    ]
                },
                {
                    "id": "sentiment_dimensions",
                    "name": "情感维度",
                    "type": "tag_select",
                    "description": "情感的多维度分析",
                    "required": False,
                    "multi_select": True,
                    "options": [
                        {"value": "valence", "label": "效价维度 (正负)"},
                        {"value": "arousal", "label": "唤醒维度 (高低)"},
                        {"value": "dominance", "label": "支配维度 (强弱)"},
                        {"value": "social_impact", "label": "社会影响"},
                        {"value": "moral_judgment", "label": "道德判断"},
                        {"value": "temporal_aspect", "label": "时间维度"},
                        {"value": "spatial_aspect", "label": "空间维度"}
                    ]
                }
            ]
        },
        {
            "id": "source_info",
            "name": "来源可信度属性类",
            "icon": "📰",
            "description": "事件来源可信度相关属性",
            "attributes": [
                {
                    "id": "source_type",
                    "name": "来源类型",
                    "type": "cascading_select",
                    "description": "信息来源的类型",
                    "required": False,
                    "cascade_levels": [
                        {
                            "level": 1,
                            "name": "一级分类",
                            "options": [
                                {"value": "official", "label": "官方来源", "children": "official_detail"},
                                {"value": "media", "label": "媒体来源", "children": "media_detail"},
                                {"value": "social", "label": "社交媒体", "children": "social_detail"},
                                {"value": "personal", "label": "个人来源", "children": null},
                                {"value": "anonymous", "label": "匿名来源", "children": null},
                                {"value": "multiple", "label": "多源信息", "children": null},
                                {"value": "unknown", "label": "来源未知", "children": null}
                            ]
                        },
                        {
                            "level": 2,
                            "name": "二级分类",
                            "groups": {
                                "official_detail": [
                                    {"value": "government", "label": "政府发布"},
                                    {"value": "court", "label": "法院公告"},
                                    {"value": "police", "label": "警方通报"},
                                    {"value": "military", "label": "军方发布"},
                                    {"value": "embassy", "label": "使馆声明"},
                                    {"value": "other_official", "label": "其他官方"}
                                ],
                                "media_detail": [
                                    {"value": "mainstream", "label": "主流媒体"},
                                    {"value": "tv", "label": "电视媒体"},
                                    {"value": "newspaper", "label": "报纸媒体"},
                                    {"value": "online_media", "label": "网络媒体"},
                                    {"value": "financial_media", "label": "财经媒体"},
                                    {"value": "tech_media", "label": "科技媒体"},
                                    {"value": "international_media", "label": "国际媒体"},
                                    {"value": "other_media", "label": "其他媒体"}
                                ],
                                "social_detail": [
                                    {"value": "weibo", "label": "微博"},
                                    {"value": "wechat", "label": "微信"},
                                    {"value": "douyin", "label": "抖音"},
                                    {"value": "xiaohongshu", "label": "小红书"},
                                    {"value": "zhihu", "label": "知乎"},
                                    {"value": "tieba", "label": "贴吧"},
                                    {"value": "bilibili", "label": "B站"},
                                    {"value": "other_social", "label": "其他社交平台"}
                                ]
                            },
                            "allow_custom_input": True
                        }
                    ]
                },
                {
                    "id": "source_authority",
                    "name": "来源权威性",
                    "type": "select",
                    "description": "信息来源的权威程度",
                    "required": False,
                    "options": [
                        {"value": "extremely_high", "label": "极高权威性"},
                        {"value": "high", "label": "高权威性"},
                        {"value": "medium", "label": "中等权威性"},
                        {"value": "low", "label": "低权威性"},
                        {"value": "very_low", "label": "极低权威性"},
                        {"value": "unknown", "label": "权威性未知"}
                    ]
                },
                {
                    "id": "information_accuracy",
                    "name": "信息准确性",
                    "type": "slider",
                    "description": "信息的准确程度 (0-1)",
                    "required": False,
                    "min_value": 0,
                    "max_value": 1,
                    "step": 0.1
                },
                {
                    "id": "information_timeliness",
                    "name": "信息时效性",
                    "type": "select",
                    "description": "信息的时效程度",
                    "required": False,
                    "options": [
                        {"value": "real_time", "label": "实时报道"},
                        {"value": "very_timely", "label": "非常及时"},
                        {"value": "timely", "label": "及时"},
                        {"value": "delayed", "label": "滞后"},
                        {"value": "very_delayed", "label": "严重滞后"},
                        {"value": "historical", "label": "历史信息"}
                    ]
                },
                {
                    "id": "information_completeness",
                    "name": "信息完整性",
                    "type": "select",
                    "description": "信息的完整程度",
                    "required": False,
                    "options": [
                        {"value": "complete", "label": "信息完整"},
                        {"value": "mostly_complete", "label": "基本完整"},
                        {"value": "partial", "label": "部分信息"},
                        {"value": "fragmented", "label": "零散信息"},
                        {"value": "very_incomplete", "label": "信息严重不全"}
                    ]
                },
                {
                    "id": "source_reliability_score",
                    "name": "来源可靠性评分",
                    "type": "slider",
                    "description": "信息来源的可靠性评分 (0-1)",
                    "required": False,
                    "min_value": 0,
                    "max_value": 1,
                    "step": 0.1
                },
                {
                    "id": "source_verification_status",
                    "name": "来源验证状态",
                    "type": "tag_select",
                    "description": "信息来源的验证状态",
                    "required": False,
                    "multi_select": True,
                    "options": [
                        {"value": "official_verified", "label": "官方验证"},
                        {"value": "multi_source_cross_verified", "label": "多源交叉验证"},
                        {"value": "expert_verified", "label": "专家验证"},
                        {"value": "fact_checking_verified", "label": "事实核查"},
                        {"value": "partially_verified", "label": "部分验证"},
                        {"value": "unverified", "label": "未验证"},
                        {"value": "disputed", "label": "存在争议"},
                        {"value": "debunked", "label": "已辟谣"}
                    ]
                }
            ]
        },
        {
            "id": "timeline_info",
            "name": "时间线属性类",
            "icon": "📅",
            "description": "事件的时间线相关属性",
            "attributes": [
                {
                    "id": "event_stage",
                    "name": "事件阶段",
                    "type": "select",
                    "description": "事件当前所处的阶段",
                    "required": False,
                    "options": [
                        {"value": "preparation", "label": "筹备阶段"},
                        {"value": "incubation", "label": "酝酿阶段"},
                        {"value": "trigger", "label": "触发阶段"},
                        {"value": "occurrence", "label": "发生阶段"},
                        {"value": "development", "label": "发展阶段"},
                        {"value": "escalation", "label": "升级阶段"},
                        {"value": "climax", "label": "高潮阶段"},
                        {"value": "de_escalation", "label": "降温阶段"},
                        {"value": "resolution", "label": "解决阶段"},
                        {"value": "aftermath", "label": "后续影响"},
                        {"value": "completed", "label": "已结束"},
                        {"value": "ongoing", "label": "进行中"},
                        {"value": "paused", "label": "暂停中"},
                        {"value": "unknown", "label": "阶段未知"}
                    ]
                },
                {
                    "id": "key_time_points",
                    "name": "关键时间点",
                    "type": "entity_list",
                    "description": "事件发展中的关键时间点",
                    "required": False,
                    "support_selection": True,
                    "entity_fields": [
                        {"id": "time", "name": "时间", "type": "datetime", "required": True},
                        {"id": "event", "name": "事件描述", "type": "text", "required": True},
                        {"id": "importance", "name": "重要程度", "type": "select", "required": False, "options": [
                            {"value": "critical", "label": "关键节点"},
                            {"value": "important", "label": "重要节点"},
                            {"value": "notable", "label": "值得注意"},
                            {"value": "minor", "label": "次要节点"}
                        ]}
                    ]
                },
                {
                    "id": "preceding_events",
                    "name": "前置事件",
                    "type": "entity_list",
                    "description": "在当前事件之前发生的相关事件",
                    "required": False,
                    "support_selection": True,
                    "entity_fields": [
                        {"id": "name", "name": "事件名称", "type": "text", "required": True},
                        {"id": "relation_type", "name": "关系类型", "type": "select", "required": False, "options": [
                            {"value": "cause", "label": "因果关系"},
                            {"value": "context", "label": "背景关系"},
                            {"value": "trigger", "label": "触发关系"},
                            {"value": "precondition", "label": "前置条件"},
                            {"value": "warning", "label": "预警信号"}
                        ]},
                        {"id": "time_offset", "name": "时间差", "type": "text", "required": False}
                    ]
                },
                {
                    "id": "subsequent_events",
                    "name": "后续事件",
                    "type": "entity_list",
                    "description": "在当前事件之后发生的相关事件",
                    "required": False,
                    "support_selection": True,
                    "entity_fields": [
                        {"id": "name", "name": "事件名称", "type": "text", "required": True},
                        {"id": "relation_type", "name": "关系类型", "type": "select", "required": False, "options": [
                            {"value": "consequence", "label": "后果影响"},
                            {"value": "response", "label": "应对反应"},
                            {"value": "continuation", "label": "延续发展"},
                            {"value": "chain_reaction", "label": "连锁反应"},
                            {"value": "follow_up", "label": "后续行动"}
                        ]}
                    ]
                },
                {
                    "id": "parallel_events",
                    "name": "并行事件",
                    "type": "entity_list",
                    "description": "与当前事件同时发生的相关事件",
                    "required": False,
                    "support_selection": True,
                    "entity_fields": [
                        {"id": "name", "name": "事件名称", "type": "text", "required": True},
                        {"id": "relation_type", "name": "关系类型", "type": "select", "required": False, "options": [
                            {"value": "interdependent", "label": "相互依赖"},
                            {"value": "competing", "label": "竞争关系"},
                            {"value": "cooperating", "label": "合作关系"},
                            {"value": "independent", "label": "独立并行"},
                            {"value": "influencing", "label": "相互影响"}
                        ]}
                    ]
                },
                {
                    "id": "timeline_completeness",
                    "name": "时间线完整性",
                    "type": "select",
                    "description": "事件时间线的完整程度",
                    "required": False,
                    "options": [
                        {"value": "complete", "label": "时间线完整"},
                        {"value": "mostly_complete", "label": "基本完整"},
                        {"value": "partial", "label": "部分完整"},
                        {"value": "fragmented", "label": "零散破碎"},
                        {"value": "very_incomplete", "label": "严重不完整"}
                    ]
                },
                {
                    "id": "time_uncertainty_notes",
                    "name": "时间不确定性说明",
                    "type": "textarea",
                    "description": "关于时间不确定性的额外说明",
                    "required": False
                }
            ]
        },
        {
            "id": "context_info",
            "name": "上下文关联属性类",
            "icon": "🔍",
            "description": "事件的上下文关联相关属性",
            "attributes": [
                {
                    "id": "related_events",
                    "name": "相关事件",
                    "type": "entity_list",
                    "description": "与当前事件相关联的其他事件",
                    "required": False,
                    "support_selection": True,
                    "entity_fields": [
                        {"id": "name", "name": "事件名称", "type": "text", "required": True},
                        {"id": "relation_type", "name": "关系类型", "type": "tag_select", "required": False, "multi_select": True, "options": [
                            {"value": "similar", "label": "同类事件"},
                            {"value": "contrast", "label": "对比事件"},
                            {"value": "precedent", "label": "先例事件"},
                            {"value": "analogous", "label": "类比事件"},
                            {"value": "causal_chain", "label": "因果链"},
                            {"value": "common_cause", "label": "共因事件"},
                            {"value": "common_effect", "label": "共果事件"}
                        ]},
                        {"id": "relevance", "name": "关联程度", "type": "slider", "required": False}
                    ]
                },
                {
                    "id": "topic_tags",
                    "name": "主题标签",
                    "type": "tag_select",
                    "description": "事件的主题标签",
                    "required": False,
                    "support_selection": True,
                    "multi_select": True,
                    "allow_custom": True,
                    "options": [
                        {"value": "hot_topic", "label": "热点话题"},
                        {"value": "breaking_news", "label": "突发新闻"},
                        {"value": "sensitive_topic", "label": "敏感话题"},
                        {"value": "controversial", "label": "争议性话题"},
                        {"value": "long_term", "label": "长期话题"},
                        {"value": "emerging", "label": "新兴话题"},
                        {"value": "declining", "label": "衰退话题"},
                        {"value": "recurring", "label": "周期性话题"},
                        {"value": "seasonal", "label": "季节性话题"}
                    ]
                },
                {
                    "id": "keywords",
                    "name": "关键词",
                    "type": "tag_select",
                    "description": "事件的关键词",
                    "required": False,
                    "support_selection": True,
                    "multi_select": True,
                    "allow_custom": True,
                    "options": []
                },
                {
                    "id": "industry_related",
                    "name": "涉及行业",
                    "type": "tag_select",
                    "description": "事件涉及的行业领域",
                    "required": False,
                    "multi_select": True,
                    "options": [
                        {"value": "finance", "label": "金融"},
                        {"value": "technology", "label": "科技"},
                        {"value": "education", "label": "教育"},
                        {"value": "healthcare", "label": "医疗"},
                        {"value": "retail", "label": "零售"},
                        {"value": "manufacturing", "label": "制造业"},
                        {"value": "energy", "label": "能源"},
                        {"value": "transportation", "label": "交通"},
                        {"value": "entertainment", "label": "娱乐"},
                        {"value": "media", "label": "媒体"},
                        {"value": "real_estate", "label": "房地产"},
                        {"value": "agriculture", "label": "农业"},
                        {"value": "military", "label": "军事"},
                        {"value": "legal", "label": "法律"},
                        {"value": "environment", "label": "环保"}
                    ]
                },
                {
                    "id": "stakeholders",
                    "name": "利益相关方",
                    "type": "entity_list",
                    "description": "事件涉及的利益相关方",
                    "required": False,
                    "entity_fields": [
                        {"id": "name", "name": "名称", "type": "text", "required": True},
                        {"id": "stake_type", "name": "利益类型", "type": "select", "required": False, "options": [
                            {"value": "positive", "label": "受益方"},
                            {"value": "negative", "label": "受损方"},
                            {"value": "neutral", "label": "中立方"},
                            {"value": "regulator", "label": "监管方"},
                            {"value": "mediator", "label": "调解方"}
                        ]},
                        {"id": "influence", "name": "影响力", "type": "select", "required": False, "options": [
                            {"value": "high", "label": "高影响力"},
                            {"value": "medium", "label": "中等影响力"},
                            {"value": "low", "label": "低影响力"}
                        ]}
                    ]
                },
                {
                    "id": "public_opinion_impact",
                    "name": "舆情影响",
                    "type": "select",
                    "description": "事件对公众舆论的影响程度",
                    "required": False,
                    "options": [
                        {"value": "major", "label": "重大舆情"},
                        {"value": "significant", "label": "较大舆情"},
                        {"value": "moderate", "label": "一般舆情"},
                        {"value": "minor", "label": "轻微舆情"},
                        {"value": "no_impact", "label": "无明显影响"}
                    ]
                },
                {
                    "id": "policy_implications",
                    "name": "政策含义",
                    "type": "tag_select",
                    "description": "事件对政策的影响含义",
                    "required": False,
                    "multi_select": True,
                    "options": [
                        {"value": "policy_change_needed", "label": "需要政策调整"},
                        {"value": "regulation_needed", "label": "需要加强监管"},
                        {"value": "law_amendment", "label": "需要法律修订"},
                        {"value": "standard_setting", "label": "需要标准制定"},
                        {"value": "awareness_raising", "label": "需要提高认知"},
                        {"value": "no_implications", "label": "无明显政策含义"}
                    ]
                },
                {
                    "id": "context_notes",
                    "name": "上下文备注",
                    "type": "textarea",
                    "description": "关于事件上下文的额外备注",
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
            if level == 1:
                return level_config.get("options", [])
            elif parent_value and "groups" in level_config:
                return level_config["groups"].get(parent_value, [])
    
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
