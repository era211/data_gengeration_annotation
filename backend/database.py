"""Database configuration and session management."""
from sqlalchemy import create_engine, Column, Integer, String, Text, DateTime, ForeignKey, JSON, Enum as SAEnum, Boolean, Float
from sqlalchemy.orm import DeclarativeBase, sessionmaker, relationship
from datetime import datetime
import enum

DATABASE_URL = "sqlite:///./dataset_annotation.db"

engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


class TaskType(str, enum.Enum):
    text_classification = "text_classification"
    ner = "ner"
    text_generation = "text_generation"
    qa = "qa"
    instruction_tuning = "instruction_tuning"
    event_annotation = "event_annotation"


class EventType(str, enum.Enum):
    accident = "事故灾害"
    crime = "犯罪事件"
    business = "商业事件"
    political = "政治事件"
    social = "社会事件"
    sports = "体育事件"
    entertainment = "娱乐事件"
    technology = "科技事件"
    health = "医疗健康事件"
    education = "教育事件"
    environment = "环境事件"
    transportation = "交通事件"
    financial = "金融事件"
    cultural = "文化事件"
    natural = "自然灾害"


class EventSeverity(str, enum.Enum):
    trivial = "轻微"
    minor = "一般"
    moderate = "中等"
    severe = "严重"
    critical = "极其严重"


class EventUrgency(str, enum.Enum):
    low = "低"
    medium = "中"
    high = "高"
    critical = "紧急"


class SentimentType(str, enum.Enum):
    positive = "正面"
    negative = "负面"
    neutral = "中性"
    mixed = "混合"


class SourceType(str, enum.Enum):
    official = "官方媒体"
    mainstream = "主流媒体"
    social = "社交媒体"
    personal = "个人账号"
    anonymous = "匿名来源"
    professional = "专业媒体"


class ParticipantType(str, enum.Enum):
    individual = "个人"
    organization = "组织"
    government = "政府机构"
    company = "公司企业"
    group = "群体"
    unknown = "未知"


class LocationType(str, enum.Enum):
    building = "建筑物"
    street = "街道"
    district = "区域"
    city = "城市"
    province = "省份"
    country = "国家"
    continent = "大洲"
    virtual = "虚拟空间"
    natural = "自然地点"


class EventStage(str, enum.Enum):
    preparation = "筹备阶段"
    occurrence = "发生阶段"
    development = "发展阶段"
    climax = "高潮阶段"
    resolution = "解决阶段"
    aftermath = "后续影响"
    completed = "已结束"
    ongoing = "进行中"


class TimePrecision(str, enum.Enum):
    exact = "精确时间"
    hour = "小时级"
    day = "天级"
    week = "周级"
    month = "月级"
    year = "年级"
    approximate = "大致时间"
    unknown = "未知"


class AnnotationStatus(str, enum.Enum):
    pending = "pending"
    annotated = "annotated"
    submitted = "submitted"
    reviewed = "reviewed"
    rejected = "rejected"


class DatasetStatus(str, enum.Enum):
    draft = "draft"
    submitted = "submitted"
    reviewed = "reviewed"
    rejected = "rejected"


class ReviewMode(str, enum.Enum):
    quick = "quick"
    item_by_item = "item_by_item"


class ReviewLevel(str, enum.Enum):
    first_review = "first_review"
    second_review = "second_review"
    final_review = "final_review"


class ErrorType(str, enum.Enum):
    missing_annotation = "missing_annotation"
    incorrect_label = "incorrect_label"
    incomplete_annotation = "incomplete_annotation"
    inconsistent_annotation = "inconsistent_annotation"
    boundary_error = "boundary_error"
    classification_error = "classification_error"
    other_error = "other_error"


ERROR_TYPE_LABELS = {
    "missing_annotation": "标注缺失",
    "incorrect_label": "标签错误",
    "incomplete_annotation": "标注不完整",
    "inconsistent_annotation": "标注不一致",
    "boundary_error": "边界错误",
    "classification_error": "分类错误",
    "other_error": "其他错误"
}


class ReviewAssignmentMode(str, enum.Enum):
    manual = "manual"
    auto = "auto"


class DisputeStatus(str, enum.Enum):
    none = "none"
    pending = "pending"
    escalated = "escalated"
    resolved = "resolved"


class ReviewRecord(Base):
    __tablename__ = "review_records"

    id = Column(Integer, primary_key=True, index=True)
    dataset_id = Column(Integer, ForeignKey("datasets.id"), nullable=False)
    data_item_id = Column(Integer, ForeignKey("data_items.id"), nullable=True)
    review_level = Column(SAEnum(ReviewLevel), nullable=False)
    reviewer = Column(String(100), nullable=False)
    approved = Column(Boolean, nullable=False)
    reject_reason = Column(Text, nullable=True)
    error_types = Column(JSON, nullable=True)
    review_comments = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.utcnow())

    dataset = relationship("Dataset", backref="review_records")
    data_item = relationship("DataItem", backref="review_records")


class UserRole(str, enum.Enum):
    annotator = "annotator"
    reviewer = "reviewer"
    first_reviewer = "first_reviewer"
    second_reviewer = "second_reviewer"
    admin = "admin"


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(100), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    role = Column(SAEnum(UserRole), default=UserRole.annotator, nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=lambda: datetime.utcnow())
    updated_at = Column(DateTime, default=lambda: datetime.utcnow(), onupdate=lambda: datetime.utcnow())


class Project(Base):
    __tablename__ = "projects"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=False)
    description = Column(Text, default="")
    task_type = Column(SAEnum(TaskType), nullable=False)
    labels = Column(JSON, default=list)
    created_at = Column(DateTime, default=lambda: datetime.utcnow())
    updated_at = Column(DateTime, default=lambda: datetime.utcnow(), onupdate=lambda: datetime.utcnow())

    datasets = relationship("Dataset", back_populates="project", cascade="all, delete-orphan")


class Dataset(Base):
    __tablename__ = "datasets"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=False)
    description = Column(Text, default="")
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)
    status = Column(SAEnum(DatasetStatus), default=DatasetStatus.draft)
    submitted_at = Column(DateTime, nullable=True)
    reviewer = Column(String(100), nullable=True)
    reviewed_at = Column(DateTime, nullable=True)
    reject_reason = Column(Text, nullable=True)
    review_mode = Column(SAEnum(ReviewMode), default=ReviewMode.quick)
    review_completed = Column(Boolean, default=False)
    reviewed_count = Column(Integer, default=0)
    approved_count = Column(Integer, default=0)
    rejected_count = Column(Integer, default=0)
    
    current_review_level = Column(SAEnum(ReviewLevel), default=ReviewLevel.first_review)
    required_review_levels = Column(JSON, default=list)
    first_review_completed = Column(Boolean, default=False)
    second_review_completed = Column(Boolean, default=False)
    final_review_completed = Column(Boolean, default=False)
    first_reviewer = Column(String(100), nullable=True)
    second_reviewer = Column(String(100), nullable=True)
    final_reviewer = Column(String(100), nullable=True)
    first_reviewed_at = Column(DateTime, nullable=True)
    second_reviewed_at = Column(DateTime, nullable=True)
    final_reviewed_at = Column(DateTime, nullable=True)
    
    review_assignment_mode = Column(SAEnum(ReviewAssignmentMode), default=ReviewAssignmentMode.manual)
    assigned_first_reviewer = Column(String(100), nullable=True)
    assigned_second_reviewer = Column(String(100), nullable=True)
    assigned_final_reviewer = Column(String(100), nullable=True)
    
    has_disputes = Column(Boolean, default=False)
    dispute_count = Column(Integer, default=0)
    
    created_at = Column(DateTime, default=lambda: datetime.utcnow())
    updated_at = Column(DateTime, default=lambda: datetime.utcnow(), onupdate=lambda: datetime.utcnow())

    project = relationship("Project", back_populates="datasets")
    items = relationship("DataItem", back_populates="dataset", cascade="all, delete-orphan")


class DataItem(Base):
    __tablename__ = "data_items"

    id = Column(Integer, primary_key=True, index=True)
    dataset_id = Column(Integer, ForeignKey("datasets.id"), nullable=False)
    content = Column(JSON, nullable=False)
    status = Column(SAEnum(AnnotationStatus), default=AnnotationStatus.pending)
    annotation = Column(JSON, nullable=True)
    annotator = Column(String(100), nullable=True)
    reviewer = Column(String(100), nullable=True)
    reviewed_at = Column(DateTime, nullable=True)
    review_comment = Column(Text, nullable=True)
    
    current_review_level = Column(SAEnum(ReviewLevel), default=ReviewLevel.first_review)
    first_review_status = Column(SAEnum(AnnotationStatus), nullable=True)
    second_review_status = Column(SAEnum(AnnotationStatus), nullable=True)
    final_review_status = Column(SAEnum(AnnotationStatus), nullable=True)
    first_reviewer = Column(String(100), nullable=True)
    second_reviewer = Column(String(100), nullable=True)
    final_reviewer = Column(String(100), nullable=True)
    first_review_comment = Column(Text, nullable=True)
    second_review_comment = Column(Text, nullable=True)
    final_review_comment = Column(Text, nullable=True)
    first_reviewed_at = Column(DateTime, nullable=True)
    second_reviewed_at = Column(DateTime, nullable=True)
    final_reviewed_at = Column(DateTime, nullable=True)
    error_types = Column(JSON, nullable=True)
    
    dispute_status = Column(SAEnum(DisputeStatus), default=DisputeStatus.none)
    dispute_reason = Column(Text, nullable=True)
    dispute_escalated_to = Column(SAEnum(ReviewLevel), nullable=True)
    dispute_resolved_by = Column(String(100), nullable=True)
    dispute_resolved_at = Column(DateTime, nullable=True)
    dispute_resolution = Column(Text, nullable=True)
    
    created_at = Column(DateTime, default=lambda: datetime.utcnow())
    updated_at = Column(DateTime, default=lambda: datetime.utcnow(), onupdate=lambda: datetime.utcnow())

    dataset = relationship("Dataset", back_populates="items")
    event_annotation = relationship("EventAnnotation", back_populates="data_item", uselist=False, cascade="all, delete-orphan")


class EventAnnotation(Base):
    __tablename__ = "event_annotations"

    id = Column(Integer, primary_key=True, index=True)
    data_item_id = Column(Integer, ForeignKey("data_items.id"), nullable=False, unique=True)

    basic_info = Column(JSON, nullable=True)
    time_info = Column(JSON, nullable=True)
    location_info = Column(JSON, nullable=True)
    participant_info = Column(JSON, nullable=True)
    event_type_info = Column(JSON, nullable=True)
    causality_info = Column(JSON, nullable=True)
    sentiment_info = Column(JSON, nullable=True)
    source_info = Column(JSON, nullable=True)
    timeline_info = Column(JSON, nullable=True)
    context_info = Column(JSON, nullable=True)

    created_at = Column(DateTime, default=lambda: datetime.utcnow())
    updated_at = Column(DateTime, default=lambda: datetime.utcnow(), onupdate=lambda: datetime.utcnow())

    data_item = relationship("DataItem", back_populates="event_annotation")


class EventAttributeDefinition(Base):
    __tablename__ = "event_attribute_definitions"

    id = Column(Integer, primary_key=True, index=True)
    category = Column(String(100), nullable=False)
    category_name = Column(String(100), nullable=False)
    attribute_key = Column(String(100), nullable=False)
    attribute_name = Column(String(200), nullable=False)
    attribute_type = Column(String(50), nullable=False)
    description = Column(Text, nullable=True)
    is_required = Column(Boolean, default=False)
    default_value = Column(JSON, nullable=True)
    options = Column(JSON, nullable=True)
    order = Column(Integer, default=0)
    is_active = Column(Boolean, default=True)

    created_at = Column(DateTime, default=lambda: datetime.utcnow())
    updated_at = Column(DateTime, default=lambda: datetime.utcnow(), onupdate=lambda: datetime.utcnow())


class SelectionMode(str, enum.Enum):
    single_word = "single_word"
    phrase = "phrase"
    sentence = "sentence"
    paragraph = "paragraph"
    custom = "custom"


class RelationMode(str, enum.Enum):
    direct_association = "direct_association"
    causal_relation = "causal_relation"
    temporal_relation = "temporal_relation"
    part_whole = "part_whole"
    attribute_of = "attribute_of"


class SelectionAnnotation(Base):
    __tablename__ = "selection_annotations"

    id = Column(Integer, primary_key=True, index=True)
    data_item_id = Column(Integer, ForeignKey("data_items.id"), nullable=False)
    
    selected_text = Column(Text, nullable=False)
    start_offset = Column(Integer, nullable=False)
    end_offset = Column(Integer, nullable=False)
    
    selection_mode = Column(SAEnum(SelectionMode), nullable=False)
    relation_mode = Column(SAEnum(RelationMode), nullable=True)
    
    target_category = Column(String(100), nullable=True)
    target_attribute = Column(String(100), nullable=True)
    
    highlight_color = Column(String(20), nullable=True)
    notes = Column(Text, nullable=True)
    
    annotation_data = Column(JSON, nullable=True)
    
    annotator = Column(String(100), nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.utcnow())
    updated_at = Column(DateTime, default=lambda: datetime.utcnow(), onupdate=lambda: datetime.utcnow())

    data_item = relationship("DataItem", backref="selection_annotations")


class CascadeSelectionCache(Base):
    __tablename__ = "cascade_selection_caches"

    id = Column(Integer, primary_key=True, index=True)
    
    category = Column(String(100), nullable=False)
    level = Column(Integer, nullable=False)
    parent_value = Column(String(200), nullable=True)
    value = Column(String(200), nullable=False)
    label = Column(String(200), nullable=False)
    children_group = Column(String(200), nullable=True)
    
    is_custom = Column(Boolean, default=False)
    is_active = Column(Boolean, default=True)
    
    created_at = Column(DateTime, default=lambda: datetime.utcnow())


class TagSelection(Base):
    __tablename__ = "tag_selections"

    id = Column(Integer, primary_key=True, index=True)
    
    category = Column(String(100), nullable=False)
    tag_key = Column(String(100), nullable=False)
    tag_value = Column(String(200), nullable=False)
    tag_label = Column(String(200), nullable=False)
    
    is_custom = Column(Boolean, default=False)
    usage_count = Column(Integer, default=0)
    is_active = Column(Boolean, default=True)
    
    created_at = Column(DateTime, default=lambda: datetime.utcnow())
    updated_at = Column(DateTime, default=lambda: datetime.utcnow(), onupdate=lambda: datetime.utcnow())


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    Base.metadata.create_all(bind=engine)
