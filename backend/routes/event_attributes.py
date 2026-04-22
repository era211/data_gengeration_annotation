"""Event attribute management API routes - Schema Driven with Selection Annotation Support."""
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import select, and_, func
from typing import List, Optional, Dict, Any
from datetime import datetime
from pydantic import BaseModel, Field

from backend.database import (
    get_db,
    EventAttributeDefinition,
    EventAnnotation,
    DataItem,
    SelectionAnnotation,
    SelectionMode,
    RelationMode,
    CascadeSelectionCache,
    TagSelection,
)
from backend.event_schema import (
    get_event_schema,
    get_cascade_options,
    get_all_attributes_flat,
    get_attribute_statistics,
    EVENT_ATTRIBUTE_SCHEMA,
)

router = APIRouter(prefix="/api/event-attributes", tags=["Event Attributes"])


class SelectionAnnotationCreate(BaseModel):
    data_item_id: int
    selected_text: str
    start_offset: int
    end_offset: int
    selection_mode: str
    relation_mode: Optional[str] = None
    target_category: Optional[str] = None
    target_attribute: Optional[str] = None
    highlight_color: Optional[str] = None
    notes: Optional[str] = None
    annotation_data: Optional[Dict[str, Any]] = None
    annotator: Optional[str] = None


class SelectionAnnotationOut(BaseModel):
    id: int
    data_item_id: int
    selected_text: str
    start_offset: int
    end_offset: int
    selection_mode: str
    relation_mode: Optional[str] = None
    target_category: Optional[str] = None
    target_attribute: Optional[str] = None
    highlight_color: Optional[str] = None
    notes: Optional[str] = None
    annotation_data: Optional[Dict[str, Any]] = None
    annotator: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class CascadeOptionOut(BaseModel):
    value: str
    label: str
    children_group: Optional[str] = None
    is_custom: bool = False


class TagOptionOut(BaseModel):
    value: str
    label: str
    is_custom: bool = False
    usage_count: int = 0


@router.get("/schema")
def get_full_schema():
    """Get the complete event attribute schema."""
    return get_event_schema()


@router.get("/schema/statistics")
def get_schema_statistics():
    """Get statistics about the event attribute schema."""
    return get_attribute_statistics()


@router.get("/schema/attributes-flat")
def get_flat_attributes():
    """Get all attributes in a flat list with category info."""
    return get_all_attributes_flat()


@router.get("/cascade-options/{category_id}/{attribute_id}")
def get_cascade_options_api(
    category_id: str,
    attribute_id: str,
    level: int = Query(1, ge=1),
    parent_value: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    """Get cascade options for a specific attribute level."""
    schema = get_event_schema()
    
    target_category = None
    for cat in schema["categories"]:
        if cat["id"] == category_id:
            target_category = cat
            break
    
    if not target_category:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Category {category_id} not found"
        )
    
    target_attr = None
    for attr in target_category["attributes"]:
        if attr["id"] == attribute_id:
            target_attr = attr
            break
    
    if not target_attr:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Attribute {attribute_id} not found in category {category_id}"
        )
    
    if target_attr.get("type") != "cascading_select":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Attribute {attribute_id} is not a cascading select"
        )
    
    cascade_levels = target_attr.get("cascade_levels", [])
    
    if level > len(cascade_levels):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid level {level}, max level is {len(cascade_levels)}"
        )
    
    level_config = cascade_levels[level - 1]
    
    options = []
    if level == 1:
        options = level_config.get("options", [])
    else:
        groups = level_config.get("groups", {})
        if parent_value and parent_value in groups:
            options = groups[parent_value]
    
    custom_options = db.execute(
        select(CascadeSelectionCache).where(
            and_(
                CascadeSelectionCache.category == category_id,
                CascadeSelectionCache.level == level,
                CascadeSelectionCache.parent_value == parent_value,
                CascadeSelectionCache.is_custom == True,
                CascadeSelectionCache.is_active == True
            )
        )
    ).scalars().all()
    
    result = []
    for opt in options:
        result.append(CascadeOptionOut(
            value=opt["value"],
            label=opt["label"],
            children_group=opt.get("children"),
            is_custom=False
        ))
    
    for custom in custom_options:
        result.append(CascadeOptionOut(
            value=custom.value,
            label=custom.label,
            children_group=custom.children_group,
            is_custom=True
        ))
    
    return result


@router.post("/cascade-options/{category_id}/{attribute_id}/custom")
def add_custom_cascade_option(
    category_id: str,
    attribute_id: str,
    level: int,
    value: str,
    label: str,
    parent_value: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """Add a custom cascade option."""
    existing = db.execute(
        select(CascadeSelectionCache).where(
            and_(
                CascadeSelectionCache.category == category_id,
                CascadeSelectionCache.level == level,
                CascadeSelectionCache.parent_value == parent_value,
                CascadeSelectionCache.value == value,
                CascadeSelectionCache.is_active == True
            )
        )
    ).scalar_one_or_none()
    
    if existing:
        return {"message": "Option already exists", "option": CascadeOptionOut(
            value=existing.value,
            label=existing.label,
            children_group=existing.children_group,
            is_custom=existing.is_custom
        )}
    
    custom = CascadeSelectionCache(
        category=category_id,
        level=level,
        parent_value=parent_value,
        value=value,
        label=label,
        is_custom=True,
        is_active=True
    )
    db.add(custom)
    db.commit()
    db.refresh(custom)
    
    return {"message": "Custom option added", "option": CascadeOptionOut(
        value=custom.value,
        label=custom.label,
        children_group=custom.children_group,
        is_custom=custom.is_custom
    )}


@router.get("/tag-options/{category_id}/{tag_key}")
def get_tag_options(
    category_id: str,
    tag_key: str,
    db: Session = Depends(get_db)
):
    """Get tag options for a specific tag key."""
    schema = get_event_schema()
    
    target_category = None
    for cat in schema["categories"]:
        if cat["id"] == category_id:
            target_category = cat
            break
    
    if not target_category:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Category {category_id} not found"
        )
    
    target_attr = None
    for attr in target_category["attributes"]:
        if attr["id"] == tag_key:
            target_attr = attr
            break
    
    if not target_attr:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Attribute {tag_key} not found in category {category_id}"
        )
    
    if target_attr.get("type") != "tag_select":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Attribute {tag_key} is not a tag select"
        )
    
    schema_options = target_attr.get("options", [])
    
    custom_tags = db.execute(
        select(TagSelection).where(
            and_(
                TagSelection.category == category_id,
                TagSelection.tag_key == tag_key,
                TagSelection.is_active == True
            )
        ).order_by(TagSelection.usage_count.desc())
    ).scalars().all()
    
    result = []
    seen_values = set()
    
    for opt in schema_options:
        result.append(TagOptionOut(
            value=opt["value"],
            label=opt["label"],
            is_custom=False,
            usage_count=0
        ))
        seen_values.add(opt["value"])
    
    for custom in custom_tags:
        if custom.tag_value not in seen_values:
            result.append(TagOptionOut(
                value=custom.tag_value,
                label=custom.tag_label,
                is_custom=True,
                usage_count=custom.usage_count
            ))
    
    return result


@router.post("/tag-options/{category_id}/{tag_key}/custom")
def add_custom_tag(
    category_id: str,
    tag_key: str,
    value: str,
    label: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """Add a custom tag option."""
    existing = db.execute(
        select(TagSelection).where(
            and_(
                TagSelection.category == category_id,
                TagSelection.tag_key == tag_key,
                TagSelection.tag_value == value,
                TagSelection.is_active == True
            )
        )
    ).scalar_one_or_none()
    
    if existing:
        return {"message": "Tag already exists", "tag": TagOptionOut(
            value=existing.tag_value,
            label=existing.tag_label,
            is_custom=existing.is_custom,
            usage_count=existing.usage_count
        )}
    
    tag = TagSelection(
        category=category_id,
        tag_key=tag_key,
        tag_value=value,
        tag_label=label or value,
        is_custom=True,
        is_active=True,
        usage_count=0
    )
    db.add(tag)
    db.commit()
    db.refresh(tag)
    
    return {"message": "Custom tag added", "tag": TagOptionOut(
        value=tag.tag_value,
        label=tag.tag_label,
        is_custom=tag.is_custom,
        usage_count=tag.usage_count
    )}


@router.post("/selection-annotations", response_model=SelectionAnnotationOut)
def create_selection_annotation(
    annotation: SelectionAnnotationCreate,
    db: Session = Depends(get_db)
):
    """Create a new selection annotation (for text selection based annotation)."""
    data_item = db.execute(
        select(DataItem).where(DataItem.id == annotation.data_item_id)
    ).scalar_one_or_none()
    
    if not data_item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Data item with id {annotation.data_item_id} not found"
        )
    
    new_annotation = SelectionAnnotation(
        data_item_id=annotation.data_item_id,
        selected_text=annotation.selected_text,
        start_offset=annotation.start_offset,
        end_offset=annotation.end_offset,
        selection_mode=SelectionMode(annotation.selection_mode) if annotation.selection_mode else None,
        relation_mode=RelationMode(annotation.relation_mode) if annotation.relation_mode else None,
        target_category=annotation.target_category,
        target_attribute=annotation.target_attribute,
        highlight_color=annotation.highlight_color,
        notes=annotation.notes,
        annotation_data=annotation.annotation_data,
        annotator=annotation.annotator or "anonymous",
    )
    db.add(new_annotation)
    db.commit()
    db.refresh(new_annotation)
    
    return SelectionAnnotationOut.model_validate(new_annotation)


@router.get("/selection-annotations/{data_item_id}", response_model=List[SelectionAnnotationOut])
def get_selection_annotations(
    data_item_id: int,
    db: Session = Depends(get_db)
):
    """Get all selection annotations for a specific data item."""
    annotations = db.execute(
        select(SelectionAnnotation).where(
            SelectionAnnotation.data_item_id == data_item_id
        ).order_by(SelectionAnnotation.created_at)
    ).scalars().all()
    
    return [SelectionAnnotationOut.model_validate(a) for a in annotations]


@router.delete("/selection-annotations/{annotation_id}")
def delete_selection_annotation(
    annotation_id: int,
    db: Session = Depends(get_db)
):
    """Delete a selection annotation."""
    annotation = db.execute(
        select(SelectionAnnotation).where(SelectionAnnotation.id == annotation_id)
    ).scalar_one_or_none()
    
    if not annotation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Selection annotation with id {annotation_id} not found"
        )
    
    db.delete(annotation)
    db.commit()
    
    return {"message": "Selection annotation deleted successfully"}


@router.put("/selection-annotations/{annotation_id}", response_model=SelectionAnnotationOut)
def update_selection_annotation(
    annotation_id: int,
    target_category: Optional[str] = None,
    target_attribute: Optional[str] = None,
    notes: Optional[str] = None,
    annotation_data: Optional[Dict[str, Any]] = None,
    db: Session = Depends(get_db)
):
    """Update a selection annotation."""
    annotation = db.execute(
        select(SelectionAnnotation).where(SelectionAnnotation.id == annotation_id)
    ).scalar_one_or_none()
    
    if not annotation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Selection annotation with id {annotation_id} not found"
        )
    
    if target_category is not None:
        annotation.target_category = target_category
    if target_attribute is not None:
        annotation.target_attribute = target_attribute
    if notes is not None:
        annotation.notes = notes
    if annotation_data is not None:
        annotation.annotation_data = annotation_data
    
    annotation.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(annotation)
    
    return SelectionAnnotationOut.model_validate(annotation)


@router.get("/selection-modes")
def get_selection_modes():
    """Get all available selection modes."""
    return [
        {"value": "single_word", "label": "单词选择"},
        {"value": "phrase", "label": "短语选择"},
        {"value": "sentence", "label": "句子选择"},
        {"value": "paragraph", "label": "段落选择"},
        {"value": "custom", "label": "自定义选择"},
    ]


@router.get("/relation-modes")
def get_relation_modes():
    """Get all available relation modes."""
    return [
        {"value": "direct_association", "label": "直接关联"},
        {"value": "causal_relation", "label": "因果关系"},
        {"value": "temporal_relation", "label": "时间关系"},
        {"value": "part_whole", "label": "部分-整体关系"},
        {"value": "attribute_of", "label": "属性关系"},
    ]


@router.get("/highlight-colors")
def get_highlight_colors():
    """Get all available highlight colors with category mapping."""
    schema = get_event_schema()
    return schema.get("annotation_config", {}).get("highlight_colors", {})


@router.post("/save-complete-annotation/{data_item_id}")
def save_complete_annotation(
    data_item_id: int,
    annotation_data: Dict[str, Any],
    annotator: str = "anonymous",
    db: Session = Depends(get_db)
):
    """Save complete event annotation with all categories."""
    data_item = db.execute(
        select(DataItem).where(DataItem.id == data_item_id)
    ).scalar_one_or_none()
    
    if not data_item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Data item with id {data_item_id} not found"
        )
    
    existing = db.execute(
        select(EventAnnotation).where(EventAnnotation.data_item_id == data_item_id)
    ).scalar_one_or_none()
    
    if existing:
        for category, data in annotation_data.items():
            if hasattr(existing, category):
                setattr(existing, category, data)
        existing.updated_at = datetime.utcnow()
        db.commit()
        db.refresh(existing)
        return {"message": "Annotation updated", "annotation_id": existing.id}
    else:
        new_annotation = EventAnnotation(
            data_item_id=data_item_id,
            **annotation_data
        )
        db.add(new_annotation)
        db.commit()
        db.refresh(new_annotation)
        return {"message": "Annotation created", "annotation_id": new_annotation.id}


@router.get("/get-complete-annotation/{data_item_id}")
def get_complete_annotation(
    data_item_id: int,
    include_selection_annotations: bool = True,
    db: Session = Depends(get_db)
):
    """Get complete event annotation with all categories and selection annotations."""
    result = {}
    
    event_annotation = db.execute(
        select(EventAnnotation).where(EventAnnotation.data_item_id == data_item_id)
    ).scalar_one_or_none()
    
    if event_annotation:
        schema = get_event_schema()
        for category in schema["categories"]:
            cat_id = category["id"]
            cat_data = getattr(event_annotation, cat_id, None)
            if cat_data:
                result[cat_id] = cat_data
    
    if include_selection_annotations:
        selection_annotations = db.execute(
            select(SelectionAnnotation).where(
                SelectionAnnotation.data_item_id == data_item_id
            ).order_by(SelectionAnnotation.created_at)
        ).scalars().all()
        
        result["selection_annotations"] = [
            SelectionAnnotationOut.model_validate(a).model_dump()
            for a in selection_annotations
        ]
    
    return result


@router.get("/categories-with-attributes")
def get_categories_with_attributes():
    """Get all categories with their attributes, including which support selection annotation."""
    schema = get_event_schema()
    result = []
    
    for category in schema["categories"]:
        cat_info = {
            "id": category["id"],
            "name": category["name"],
            "icon": category.get("icon", ""),
            "description": category.get("description", ""),
            "attributes": []
        }
        
        for attr in category["attributes"]:
            attr_info = {
                "id": attr["id"],
                "name": attr["name"],
                "type": attr["type"],
                "description": attr.get("description", ""),
                "required": attr.get("required", False),
                "support_selection": attr.get("support_selection", False),
            }
            
            if "options" in attr:
                attr_info["options"] = attr["options"]
            if "cascade_levels" in attr:
                attr_info["cascade_levels"] = attr["cascade_levels"]
            if attr.get("multi_select"):
                attr_info["multi_select"] = True
            if attr.get("allow_custom"):
                attr_info["allow_custom"] = True
            
            cat_info["attributes"].append(attr_info)
        
        result.append(cat_info)
    
    return result
