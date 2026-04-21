"""Event attribute management API routes."""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import select, and_
from typing import List, Optional
from datetime import datetime

from backend.database import (
    get_db,
    EventAttributeDefinition,
    EventAnnotation,
    DataItem,
    EventType,
    EventSeverity,
    EventUrgency,
    SentimentType,
    SourceType,
    ParticipantType,
    LocationType,
    EventStage,
    TimePrecision,
)
from backend.schemas import (
    EventAttributeDefinitionOut,
    EventAttributeCategoryOut,
    EventAnnotationCreate,
    EventAnnotationOut,
)

router = APIRouter(prefix="/api/event-attributes", tags=["Event Attributes"])

EVENT_ATTRIBUTE_CATEGORIES = [
    {
        "category": "basic_info",
        "category_name": "基本信息类",
        "attributes": [
            {"key": "event_id", "name": "事件ID", "type": "string", "description": "事件的唯一标识符", "required": False},
            {"key": "event_title", "name": "事件标题", "type": "string", "description": "事件的简短标题", "required": True},
            {"key": "event_summary", "name": "事件摘要", "type": "text", "description": "事件的简要概述", "required": False},
            {"key": "event_description", "name": "事件描述", "type": "text", "description": "事件的详细描述", "required": False},
            {"key": "event_source", "name": "事件来源", "type": "string", "description": "事件信息的来源渠道", "required": False},
            {"key": "event_language", "name": "事件语言", "type": "string", "description": "事件描述使用的语言", "required": False},
        ]
    },
    {
        "category": "time_info",
        "category_name": "时间属性类",
        "attributes": [
            {"key": "occurrence_time", "name": "发生时间", "type": "datetime", "description": "事件发生的具体时间", "required": False},
            {"key": "end_time", "name": "结束时间", "type": "datetime", "description": "事件结束的具体时间", "required": False},
            {"key": "duration", "name": "持续时长", "type": "string", "description": "事件持续的时间长度", "required": False},
            {"key": "time_precision", "name": "时间精度", "type": "enum", "description": "时间信息的精确程度", "required": False, "options": [t.value for t in TimePrecision]},
            {"key": "timezone", "name": "时区", "type": "string", "description": "事件发生的时区", "required": False},
            {"key": "time_uncertainty", "name": "时间不确定性", "type": "boolean", "description": "时间信息是否存在不确定性", "required": False},
            {"key": "periodicity", "name": "周期性", "type": "string", "description": "事件是否具有周期性", "required": False},
            {"key": "time_relation", "name": "时间相对关系", "type": "string", "description": "与其他事件的时间关系", "required": False},
        ]
    },
    {
        "category": "location_info",
        "category_name": "地点属性类",
        "attributes": [
            {"key": "occurrence_location", "name": "发生地点", "type": "string", "description": "事件发生的具体地点", "required": False},
            {"key": "location_type", "name": "地点类型", "type": "enum", "description": "地点的类型分类", "required": False, "options": [t.value for t in LocationType]},
            {"key": "geo_coordinates", "name": "地理坐标", "type": "object", "description": "地点的经纬度坐标", "required": False},
            {"key": "country_region", "name": "国家/地区", "type": "string", "description": "地点所属的国家或地区", "required": False},
            {"key": "city_district", "name": "城市/区县", "type": "string", "description": "地点所属的城市或区县", "required": False},
            {"key": "location_confidence", "name": "地点置信度", "type": "number", "description": "地点信息的置信程度", "required": False},
            {"key": "location_hierarchy", "name": "地点层级", "type": "array", "description": "地点的层级结构", "required": False},
        ]
    },
    {
        "category": "participant_info",
        "category_name": "参与者属性类",
        "attributes": [
            {"key": "primary_participants", "name": "主要参与者", "type": "array", "description": "事件的主要参与方", "required": False},
            {"key": "secondary_participants", "name": "次要参与者", "type": "array", "description": "事件的次要参与方", "required": False},
            {"key": "participant_types", "name": "参与者类型", "type": "array", "description": "参与者的类型分类", "required": False, "options": [t.value for t in ParticipantType]},
            {"key": "participant_count", "name": "参与者数量", "type": "number", "description": "参与事件的总人数", "required": False},
            {"key": "participant_roles", "name": "参与者角色", "type": "array", "description": "参与者在事件中的角色", "required": False},
            {"key": "organization_types", "name": "组织类型", "type": "array", "description": "参与组织的类型", "required": False},
            {"key": "individual_identities", "name": "个人身份", "type": "array", "description": "参与个人的身份信息", "required": False},
            {"key": "participant_relations", "name": "参与者关系", "type": "array", "description": "参与者之间的关系", "required": False},
        ]
    },
    {
        "category": "event_type_info",
        "category_name": "事件类型属性类",
        "attributes": [
            {"key": "main_event_type", "name": "主事件类型", "type": "enum", "description": "事件的主要类型分类", "required": True, "options": [t.value for t in EventType]},
            {"key": "sub_event_type", "name": "子事件类型", "type": "string", "description": "事件的子类型细分", "required": False},
            {"key": "event_domain", "name": "事件领域", "type": "string", "description": "事件所属的领域", "required": False},
            {"key": "event_severity", "name": "事件严重程度", "type": "enum", "description": "事件的严重程度等级", "required": False, "options": [t.value for t in EventSeverity]},
            {"key": "event_urgency", "name": "事件紧急程度", "type": "enum", "description": "事件的紧急程度等级", "required": False, "options": [t.value for t in EventUrgency]},
            {"key": "event_frequency", "name": "事件频率", "type": "string", "description": "事件发生的频率", "required": False},
            {"key": "event_typicality", "name": "事件典型性", "type": "string", "description": "事件的典型程度", "required": False},
        ]
    },
    {
        "category": "causality_info",
        "category_name": "因果关系属性类",
        "attributes": [
            {"key": "direct_causes", "name": "直接原因", "type": "array", "description": "导致事件发生的直接原因", "required": False},
            {"key": "root_causes", "name": "根本原因", "type": "array", "description": "导致事件发生的根本原因", "required": False},
            {"key": "triggering_factors", "name": "触发因素", "type": "array", "description": "触发事件的具体因素", "required": False},
            {"key": "direct_results", "name": "直接结果", "type": "array", "description": "事件导致的直接结果", "required": False},
            {"key": "indirect_results", "name": "间接结果", "type": "array", "description": "事件导致的间接结果", "required": False},
            {"key": "causality_confidence", "name": "因果置信度", "type": "number", "description": "因果关系的置信程度", "required": False},
        ]
    },
    {
        "category": "sentiment_info",
        "category_name": "情感倾向属性类",
        "attributes": [
            {"key": "overall_sentiment", "name": "整体情感", "type": "enum", "description": "事件的整体情感倾向", "required": False, "options": [t.value for t in SentimentType]},
            {"key": "positive_sentiment_value", "name": "正面情感值", "type": "number", "description": "正面情感的量化值", "required": False},
            {"key": "negative_sentiment_value", "name": "负面情感值", "type": "number", "description": "负面情感的量化值", "required": False},
            {"key": "sentiment_intensity", "name": "情感强度", "type": "number", "description": "情感表达的强度", "required": False},
            {"key": "sentiment_subject", "name": "情感主体", "type": "string", "description": "情感所指向的主体", "required": False},
            {"key": "sentiment_dimensions", "name": "情感维度", "type": "array", "description": "情感的多维度分析", "required": False},
        ]
    },
    {
        "category": "source_info",
        "category_name": "来源可信度属性类",
        "attributes": [
            {"key": "source_type", "name": "来源类型", "type": "enum", "description": "信息来源的类型", "required": False, "options": [t.value for t in SourceType]},
            {"key": "source_authority", "name": "来源权威性", "type": "string", "description": "信息来源的权威程度", "required": False},
            {"key": "information_accuracy", "name": "信息准确性", "type": "number", "description": "信息的准确程度", "required": False},
            {"key": "information_timeliness", "name": "信息时效性", "type": "string", "description": "信息的时效程度", "required": False},
            {"key": "information_completeness", "name": "信息完整性", "type": "string", "description": "信息的完整程度", "required": False},
            {"key": "source_reliability_score", "name": "来源可靠性评分", "type": "number", "description": "信息来源的可靠性评分", "required": False},
        ]
    },
    {
        "category": "timeline_info",
        "category_name": "时间线属性类",
        "attributes": [
            {"key": "event_stage", "name": "事件阶段", "type": "enum", "description": "事件当前所处的阶段", "required": False, "options": [t.value for t in EventStage]},
            {"key": "key_time_points", "name": "关键时间点", "type": "array", "description": "事件发展中的关键时间点", "required": False},
            {"key": "preceding_events", "name": "前置事件", "type": "array", "description": "在当前事件之前发生的相关事件", "required": False},
            {"key": "subsequent_events", "name": "后续事件", "type": "array", "description": "在当前事件之后发生的相关事件", "required": False},
            {"key": "parallel_events", "name": "并行事件", "type": "array", "description": "与当前事件同时发生的相关事件", "required": False},
            {"key": "timeline_completeness", "name": "时间线完整性", "type": "string", "description": "事件时间线的完整程度", "required": False},
        ]
    },
    {
        "category": "context_info",
        "category_name": "上下文关联属性类",
        "attributes": [
            {"key": "related_events", "name": "相关事件", "type": "array", "description": "与当前事件相关联的其他事件", "required": False},
            {"key": "topic_tags", "name": "主题标签", "type": "array", "description": "事件的主题标签", "required": False},
            {"key": "keywords", "name": "关键词", "type": "array", "description": "事件的关键词", "required": False},
            {"key": "context_notes", "name": "上下文备注", "type": "text", "description": "关于事件上下文的额外备注", "required": False},
        ]
    },
]


@router.post("/initialize", status_code=status.HTTP_201_CREATED)
def initialize_event_attributes(db: Session = Depends(get_db)):
    """Initialize event attribute definitions in the database."""
    existing_count = db.execute(select(EventAttributeDefinition)).scalar()
    if existing_count:
        return {"message": "Event attributes already initialized", "initialized": False}

    order_counter = 0
    for category in EVENT_ATTRIBUTE_CATEGORIES:
        for attr in category["attributes"]:
            definition = EventAttributeDefinition(
                category=category["category"],
                category_name=category["category_name"],
                attribute_key=attr["key"],
                attribute_name=attr["name"],
                attribute_type=attr["type"],
                description=attr.get("description"),
                is_required=attr.get("required", False),
                options=attr.get("options"),
                order=order_counter,
                is_active=True,
            )
            db.add(definition)
            order_counter += 1

    db.commit()
    return {"message": f"Successfully initialized {order_counter} event attributes", "initialized": True, "count": order_counter}


@router.get("/categories", response_model=List[EventAttributeCategoryOut])
def get_attribute_categories(db: Session = Depends(get_db)):
    """Get all event attribute categories with their attributes."""
    definitions = db.execute(
        select(EventAttributeDefinition)
        .where(EventAttributeDefinition.is_active == True)
        .order_by(EventAttributeDefinition.order)
    ).scalars().all()

    categories_dict = {}
    for defn in definitions:
        if defn.category not in categories_dict:
            categories_dict[defn.category] = {
                "category": defn.category,
                "category_name": defn.category_name,
                "attributes": [],
            }
        categories_dict[defn.category]["attributes"].append(EventAttributeDefinitionOut.model_validate(defn))

    return list(categories_dict.values())


@router.get("/definitions", response_model=List[EventAttributeDefinitionOut])
def get_all_definitions(
    category: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """Get all event attribute definitions, optionally filtered by category."""
    query = select(EventAttributeDefinition).where(EventAttributeDefinition.is_active == True)
    if category:
        query = query.where(EventAttributeDefinition.category == category)
    query = query.order_by(EventAttributeDefinition.order)

    definitions = db.execute(query).scalars().all()
    return [EventAttributeDefinitionOut.model_validate(d) for d in definitions]


@router.get("/statistics")
def get_attribute_statistics(db: Session = Depends(get_db)):
    """Get statistics about event attribute definitions."""
    from sqlalchemy import func

    total_definitions = db.execute(
        select(func.count(EventAttributeDefinition.id)).where(EventAttributeDefinition.is_active == True)
    ).scalar()

    category_counts = db.execute(
        select(
            EventAttributeDefinition.category,
            EventAttributeDefinition.category_name,
            func.count(EventAttributeDefinition.id).label("count")
        ).where(EventAttributeDefinition.is_active == True)
        .group_by(EventAttributeDefinition.category, EventAttributeDefinition.category_name)
        .order_by(EventAttributeDefinition.category)
    ).all()

    return {
        "total_categories": len(category_counts),
        "total_attributes": total_definitions,
        "categories": [
            {"category": c.category, "category_name": c.category_name, "attribute_count": c.count}
            for c in category_counts
        ]
    }


@router.post("/annotations", response_model=EventAnnotationOut)
def create_event_annotation(
    annotation_data: EventAnnotationCreate,
    db: Session = Depends(get_db)
):
    """Create or update an event annotation for a data item."""
    data_item = db.execute(
        select(DataItem).where(DataItem.id == annotation_data.data_item_id)
    ).scalar_one_or_none()

    if not data_item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Data item with id {annotation_data.data_item_id} not found"
        )

    existing = db.execute(
        select(EventAnnotation).where(EventAnnotation.data_item_id == annotation_data.data_item_id)
    ).scalar_one_or_none()

    annotation_dict = annotation_data.model_dump(exclude_unset=True)

    if existing:
        for key, value in annotation_dict.items():
            if hasattr(existing, key) and key != "data_item_id":
                setattr(existing, key, value.model_dump() if hasattr(value, "model_dump") else value)
        existing.updated_at = datetime.utcnow()
        db.commit()
        db.refresh(existing)
        return EventAnnotationOut.model_validate(existing)
    else:
        new_annotation = EventAnnotation(
            data_item_id=annotation_data.data_item_id,
        )
        for key, value in annotation_dict.items():
            if hasattr(new_annotation, key) and key != "data_item_id":
                setattr(new_annotation, key, value.model_dump() if hasattr(value, "model_dump") else value)
        db.add(new_annotation)
        db.commit()
        db.refresh(new_annotation)
        return EventAnnotationOut.model_validate(new_annotation)


@router.get("/annotations/{data_item_id}", response_model=EventAnnotationOut)
def get_event_annotation(data_item_id: int, db: Session = Depends(get_db)):
    """Get event annotation for a specific data item."""
    annotation = db.execute(
        select(EventAnnotation).where(EventAnnotation.data_item_id == data_item_id)
    ).scalar_one_or_none()

    if not annotation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Event annotation for data item {data_item_id} not found"
        )

    return EventAnnotationOut.model_validate(annotation)
