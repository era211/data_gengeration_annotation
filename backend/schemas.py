"""Pydantic schemas for request/response validation."""
from pydantic import BaseModel, Field
from typing import Any, Optional, List, Dict
from datetime import datetime
from backend.database import TaskType, AnnotationStatus


# ──────────────────────────── Event Attribute Schemas ────────────────────────────

class BasicInfo(BaseModel):
    event_id: Optional[str] = Field(None, description="事件唯一标识")
    event_title: Optional[str] = Field(None, description="事件标题")
    event_summary: Optional[str] = Field(None, description="事件摘要")
    event_description: Optional[str] = Field(None, description="事件详细描述")
    event_source: Optional[str] = Field(None, description="事件来源")
    event_language: Optional[str] = Field(None, description="事件语言")


class TimeInfo(BaseModel):
    occurrence_time: Optional[str] = Field(None, description="发生时间")
    end_time: Optional[str] = Field(None, description="结束时间")
    duration: Optional[str] = Field(None, description="持续时长")
    time_precision: Optional[str] = Field(None, description="时间精度")
    timezone: Optional[str] = Field(None, description="时区")
    time_uncertainty: Optional[bool] = Field(None, description="时间不确定性")
    periodicity: Optional[str] = Field(None, description="周期性")
    time_relation: Optional[str] = Field(None, description="时间相对关系")


class LocationInfo(BaseModel):
    occurrence_location: Optional[str] = Field(None, description="发生地点")
    location_type: Optional[str] = Field(None, description="地点类型")
    geo_coordinates: Optional[Dict[str, float]] = Field(None, description="地理坐标")
    country_region: Optional[str] = Field(None, description="国家/地区")
    city_district: Optional[str] = Field(None, description="城市/区县")
    location_confidence: Optional[float] = Field(None, description="地点置信度")
    location_hierarchy: Optional[List[str]] = Field(None, description="地点层级")


class ParticipantInfo(BaseModel):
    primary_participants: Optional[List[Dict[str, Any]]] = Field(None, description="主要参与者")
    secondary_participants: Optional[List[Dict[str, Any]]] = Field(None, description="次要参与者")
    participant_types: Optional[List[str]] = Field(None, description="参与者类型")
    participant_count: Optional[int] = Field(None, description="参与者数量")
    participant_roles: Optional[List[str]] = Field(None, description="参与者角色")
    organization_types: Optional[List[str]] = Field(None, description="组织类型")
    individual_identities: Optional[List[str]] = Field(None, description="个人身份")
    participant_relations: Optional[List[Dict[str, Any]]] = Field(None, description="参与者关系")


class EventTypeInfo(BaseModel):
    main_event_type: Optional[str] = Field(None, description="主事件类型")
    sub_event_type: Optional[str] = Field(None, description="子事件类型")
    event_domain: Optional[str] = Field(None, description="事件领域")
    event_severity: Optional[str] = Field(None, description="事件严重程度")
    event_urgency: Optional[str] = Field(None, description="事件紧急程度")
    event_frequency: Optional[str] = Field(None, description="事件频率")
    event_typicality: Optional[str] = Field(None, description="事件典型性")


class CausalityInfo(BaseModel):
    direct_causes: Optional[List[str]] = Field(None, description="直接原因")
    root_causes: Optional[List[str]] = Field(None, description="根本原因")
    triggering_factors: Optional[List[str]] = Field(None, description="触发因素")
    direct_results: Optional[List[str]] = Field(None, description="直接结果")
    indirect_results: Optional[List[str]] = Field(None, description="间接结果")
    causality_confidence: Optional[float] = Field(None, description="因果置信度")


class SentimentInfo(BaseModel):
    overall_sentiment: Optional[str] = Field(None, description="整体情感")
    positive_sentiment_value: Optional[float] = Field(None, description="正面情感值")
    negative_sentiment_value: Optional[float] = Field(None, description="负面情感值")
    sentiment_intensity: Optional[float] = Field(None, description="情感强度")
    sentiment_subject: Optional[str] = Field(None, description="情感主体")
    sentiment_dimensions: Optional[List[str]] = Field(None, description="情感维度")


class SourceInfo(BaseModel):
    source_type: Optional[str] = Field(None, description="来源类型")
    source_authority: Optional[str] = Field(None, description="来源权威性")
    information_accuracy: Optional[float] = Field(None, description="信息准确性")
    information_timeliness: Optional[str] = Field(None, description="信息时效性")
    information_completeness: Optional[str] = Field(None, description="信息完整性")
    source_reliability_score: Optional[float] = Field(None, description="来源可靠性评分")


class TimelineInfo(BaseModel):
    event_stage: Optional[str] = Field(None, description="事件阶段")
    key_time_points: Optional[List[Dict[str, Any]]] = Field(None, description="关键时间点")
    preceding_events: Optional[List[str]] = Field(None, description="前置事件")
    subsequent_events: Optional[List[str]] = Field(None, description="后续事件")
    parallel_events: Optional[List[str]] = Field(None, description="并行事件")
    timeline_completeness: Optional[str] = Field(None, description="时间线完整性")


class ContextInfo(BaseModel):
    related_events: Optional[List[str]] = Field(None, description="相关事件")
    topic_tags: Optional[List[str]] = Field(None, description="主题标签")
    keywords: Optional[List[str]] = Field(None, description="关键词")
    context_notes: Optional[str] = Field(None, description="上下文备注")


class EventAnnotationCreate(BaseModel):
    data_item_id: int
    basic_info: Optional[BasicInfo] = None
    time_info: Optional[TimeInfo] = None
    location_info: Optional[LocationInfo] = None
    participant_info: Optional[ParticipantInfo] = None
    event_type_info: Optional[EventTypeInfo] = None
    causality_info: Optional[CausalityInfo] = None
    sentiment_info: Optional[SentimentInfo] = None
    source_info: Optional[SourceInfo] = None
    timeline_info: Optional[TimelineInfo] = None
    context_info: Optional[ContextInfo] = None


class EventAnnotationOut(BaseModel):
    id: int
    data_item_id: int
    basic_info: Optional[Dict[str, Any]] = None
    time_info: Optional[Dict[str, Any]] = None
    location_info: Optional[Dict[str, Any]] = None
    participant_info: Optional[Dict[str, Any]] = None
    event_type_info: Optional[Dict[str, Any]] = None
    causality_info: Optional[Dict[str, Any]] = None
    sentiment_info: Optional[Dict[str, Any]] = None
    source_info: Optional[Dict[str, Any]] = None
    timeline_info: Optional[Dict[str, Any]] = None
    context_info: Optional[Dict[str, Any]] = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class EventAttributeDefinitionOut(BaseModel):
    id: int
    category: str
    category_name: str
    attribute_key: str
    attribute_name: str
    attribute_type: str
    description: Optional[str] = None
    is_required: bool
    default_value: Optional[Any] = None
    options: Optional[List[Any]] = None
    order: int
    is_active: bool

    model_config = {"from_attributes": True}


class EventAttributeCategoryOut(BaseModel):
    category: str
    category_name: str
    attributes: List[EventAttributeDefinitionOut]


# ──────────────────────────── Project ────────────────────────────

class ProjectCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    description: str = ""
    task_type: TaskType
    labels: list[str] = []


class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    labels: Optional[list[str]] = None


class ProjectOut(BaseModel):
    id: int
    name: str
    description: str
    task_type: TaskType
    labels: list[str]
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ──────────────────────────── Dataset ────────────────────────────

class DatasetCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    description: str = ""


class DatasetUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None


class DatasetOut(BaseModel):
    id: int
    name: str
    description: str
    project_id: int
    created_at: datetime
    updated_at: datetime
    item_count: int = 0
    pending_count: int = 0
    annotated_count: int = 0
    status: str = "draft"
    submitted_at: Optional[datetime] = None
    reviewer: Optional[str] = None
    reject_reason: Optional[str] = None
    review_mode: str = "quick"
    review_completed: bool = False
    reviewed_count: int = 0
    approved_count: int = 0
    rejected_count: int = 0
    current_review_level: str = "first_review"
    required_review_levels: list[str] = []
    first_review_completed: bool = False
    second_review_completed: bool = False
    final_review_completed: bool = False
    first_reviewer: Optional[str] = None
    second_reviewer: Optional[str] = None
    final_reviewer: Optional[str] = None
    first_reviewed_at: Optional[datetime] = None
    second_reviewed_at: Optional[datetime] = None
    final_reviewed_at: Optional[datetime] = None
    assigned_first_reviewer: Optional[str] = None
    assigned_second_reviewer: Optional[str] = None
    assigned_final_reviewer: Optional[str] = None

    model_config = {"from_attributes": True}


# ──────────────────────────── DataItem ────────────────────────────

class DataItemCreate(BaseModel):
    content: dict[str, Any]


class DataItemAnnotate(BaseModel):
    annotation: dict[str, Any]
    annotator: str = "anonymous"


class DataItemOut(BaseModel):
    id: int
    dataset_id: int
    content: dict[str, Any]
    status: AnnotationStatus
    annotation: Optional[dict[str, Any]]
    annotator: Optional[str]
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ──────────────────────────── Generation ────────────────────────────

class GenerationRequest(BaseModel):
    project_id: int
    dataset_name: str
    count: int = Field(default=10, ge=1, le=1000)
    generation_type: str = "auto"
    extra_params: dict[str, Any] = {}


class ImportRequest(BaseModel):
    project_id: int
    dataset_name: str
    items: list[dict[str, Any]]


# ──────────────────────────── Stats ────────────────────────────

class ProjectStats(BaseModel):
    project_id: int
    total_items: int
    pending: int
    annotated: int
    submitted: int
    reviewed: int
    rejected: int
    progress_pct: float
