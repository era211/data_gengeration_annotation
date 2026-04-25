"""Dataset management routes."""
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session
from sqlalchemy import func, or_
from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel
from backend.database import get_db, Project, Dataset, DataItem, AnnotationStatus, DatasetStatus, ReviewMode, ReviewLevel, ReviewRecord, ErrorType, ERROR_TYPE_LABELS, ReviewAssignmentMode, DisputeStatus, User, UserRole
from backend.schemas import DatasetCreate, DatasetUpdate, DatasetOut, DataItemCreate, DataItemOut, DataItemAnnotate
from backend.routes.auth import get_current_annotator, get_current_reviewer, get_current_user, can_review_level, get_current_admin

router = APIRouter(prefix="/api/datasets", tags=["datasets"])


def _get_enum_value(enum_value, default):
    if enum_value is None:
        return default
    if hasattr(enum_value, 'value'):
        return enum_value.value
    return str(enum_value)


class ReviewModeUpdate(BaseModel):
    review_mode: str


class ReviewLevelUpdate(BaseModel):
    review_level: str


class MultiLevelReviewRequest(BaseModel):
    approved: bool
    reject_reason: Optional[str] = None
    error_types: Optional[List[str]] = None
    review_comments: Optional[str] = None
    action: Optional[str] = None


def _dataset_out(ds: Dataset, db: Session) -> dict:
    count = db.query(func.count(DataItem.id)).filter(DataItem.dataset_id == ds.id).scalar() or 0
    pending = db.query(func.count(DataItem.id)).filter(
        DataItem.dataset_id == ds.id,
        DataItem.status == AnnotationStatus.pending
    ).scalar() or 0
    annotated = db.query(func.count(DataItem.id)).filter(
        DataItem.dataset_id == ds.id,
        DataItem.status == AnnotationStatus.annotated
    ).scalar() or 0
    
    out = DatasetOut.model_validate(ds)
    return {
        **out.model_dump(), 
        "item_count": count,
        "pending_count": pending,
        "annotated_count": annotated,
        "status": _get_enum_value(ds.status, "draft"),
        "submitted_at": ds.submitted_at.isoformat() if ds.submitted_at else None,
        "reviewer": ds.reviewer,
        "reject_reason": ds.reject_reason,
        "review_mode": _get_enum_value(ds.review_mode, "quick"),
        "review_completed": ds.review_completed,
        "reviewed_count": ds.reviewed_count,
        "approved_count": ds.approved_count,
        "rejected_count": ds.rejected_count,
        "current_review_level": _get_enum_value(ds.current_review_level, "first_review"),
        "required_review_levels": ds.required_review_levels,
        "first_review_completed": ds.first_review_completed,
        "second_review_completed": ds.second_review_completed,
        "final_review_completed": ds.final_review_completed,
        "first_reviewer": ds.first_reviewer,
        "second_reviewer": ds.second_reviewer,
        "final_reviewer": ds.final_reviewer,
        "first_reviewed_at": ds.first_reviewed_at.isoformat() if ds.first_reviewed_at else None,
        "second_reviewed_at": ds.second_reviewed_at.isoformat() if ds.second_reviewed_at else None,
        "final_reviewed_at": ds.final_reviewed_at.isoformat() if ds.final_reviewed_at else None,
        "assigned_first_reviewer": ds.assigned_first_reviewer,
        "assigned_second_reviewer": ds.assigned_second_reviewer,
        "assigned_final_reviewer": ds.assigned_final_reviewer,
    }


@router.get("/project/{project_id}", response_model=list[DatasetOut])
def list_datasets(project_id: int, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    datasets = db.query(Dataset).filter(Dataset.project_id == project_id).order_by(Dataset.created_at.desc()).all()
    return [_dataset_out(ds, db) for ds in datasets]


@router.get("/all", response_model=list[DatasetOut])
def list_all_datasets(
    status: str = None,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    user_role = current_user["role"]
    
    if user_role == UserRole.admin.value:
        query = db.query(Dataset)
        if status:
            try:
                dataset_status = DatasetStatus(status)
                query = query.filter(Dataset.status == dataset_status)
            except ValueError:
                pass
        datasets = query.order_by(Dataset.updated_at.desc()).all()
        return [_dataset_out(ds, db) for ds in datasets]
    
    elif user_role in [UserRole.first_reviewer.value, UserRole.second_reviewer.value, UserRole.reviewer.value]:
        username = current_user["username"]
        query = db.query(Dataset).filter(Dataset.status == DatasetStatus.submitted)
        
        if user_role == UserRole.first_reviewer.value:
            query = query.filter(
                Dataset.assigned_first_reviewer == username,
                Dataset.current_review_level == ReviewLevel.first_review
            )
        elif user_role == UserRole.second_reviewer.value:
            query = query.filter(
                Dataset.assigned_second_reviewer == username,
                Dataset.current_review_level == ReviewLevel.second_review
            )
        elif user_role == UserRole.reviewer.value:
            query = query.filter(
                or_(
                    Dataset.assigned_first_reviewer == username,
                    Dataset.assigned_second_reviewer == username,
                    Dataset.assigned_final_reviewer == username
                )
            )
        
        datasets = query.order_by(Dataset.updated_at.desc()).all()
        return [_dataset_out(ds, db) for ds in datasets]
    
    else:
        return []


@router.post("/project/{project_id}", response_model=DatasetOut, status_code=201)
def create_dataset(project_id: int, data: DatasetCreate, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    ds = Dataset(project_id=project_id, **data.model_dump())
    db.add(ds)
    db.commit()
    db.refresh(ds)
    return _dataset_out(ds, db)


@router.get("/{dataset_id}", response_model=DatasetOut)
def get_dataset(dataset_id: int, db: Session = Depends(get_db)):
    ds = db.query(Dataset).filter(Dataset.id == dataset_id).first()
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found")
    return _dataset_out(ds, db)


@router.put("/{dataset_id}", response_model=DatasetOut)
def update_dataset(dataset_id: int, data: DatasetUpdate, db: Session = Depends(get_db)):
    ds = db.query(Dataset).filter(Dataset.id == dataset_id).first()
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found")
    for field, value in data.model_dump(exclude_none=True).items():
        setattr(ds, field, value)
    db.commit()
    db.refresh(ds)
    return _dataset_out(ds, db)


@router.delete("/{dataset_id}", status_code=204)
def delete_dataset(dataset_id: int, db: Session = Depends(get_db)):
    ds = db.query(Dataset).filter(Dataset.id == dataset_id).first()
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found")
    db.delete(ds)
    db.commit()


# ──────────────── Items ────────────────

@router.get("/{dataset_id}/items", response_model=list[DataItemOut])
def list_items(
    dataset_id: int,
    status: str = None,
    page: int = 1,
    page_size: int = 20,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    ds = db.query(Dataset).filter(Dataset.id == dataset_id).first()
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found")
    
    user_role = current_user["role"]
    username = current_user["username"]
    
    if user_role == UserRole.first_reviewer.value:
        if ds.status != DatasetStatus.submitted:
            return []
        if ds.current_review_level != ReviewLevel.first_review:
            return []
        if ds.assigned_first_reviewer != username:
            raise HTTPException(
                status_code=403,
                detail=f"您没有权限审核此数据集。此数据集已分配给审核员: {ds.assigned_first_reviewer or '未分配'}"
            )
        q = db.query(DataItem).filter(
            DataItem.dataset_id == dataset_id,
            DataItem.status.in_([AnnotationStatus.annotated, AnnotationStatus.submitted]),
            DataItem.first_review_status.is_(None)
        )
    
    elif user_role == UserRole.second_reviewer.value:
        if ds.status != DatasetStatus.submitted:
            return []
        if ds.current_review_level != ReviewLevel.second_review:
            return []
        if ds.assigned_second_reviewer != username:
            raise HTTPException(
                status_code=403,
                detail=f"您没有权限审核此数据集。此数据集已分配给审核员: {ds.assigned_second_reviewer or '未分配'}"
            )
        q = db.query(DataItem).filter(
            DataItem.dataset_id == dataset_id,
            DataItem.first_review_status == AnnotationStatus.reviewed,
            DataItem.second_review_status.is_(None)
        )
    
    elif user_role == UserRole.admin.value:
        q = db.query(DataItem).filter(DataItem.dataset_id == dataset_id)
    
    elif user_role == UserRole.annotator.value:
        if ds.status in [DatasetStatus.submitted, DatasetStatus.reviewed]:
            return []
        q = db.query(DataItem).filter(DataItem.dataset_id == dataset_id)
    
    else:
        q = db.query(DataItem).filter(DataItem.dataset_id == dataset_id)
    
    if status:
        q = q.filter(DataItem.status == status)
    
    items = q.order_by(DataItem.id).offset((page - 1) * page_size).limit(page_size).all()
    return items


@router.post("/{dataset_id}/items", response_model=DataItemOut, status_code=201)
def add_item(dataset_id: int, data: DataItemCreate, db: Session = Depends(get_db)):
    ds = db.query(Dataset).filter(Dataset.id == dataset_id).first()
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found")
    item = DataItem(dataset_id=dataset_id, content=data.content)
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@router.post("/{dataset_id}/items/bulk", status_code=201)
def add_items_bulk(dataset_id: int, items: list[DataItemCreate], db: Session = Depends(get_db)):
    ds = db.query(Dataset).filter(Dataset.id == dataset_id).first()
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found")
    db_items = [DataItem(dataset_id=dataset_id, content=item.content) for item in items]
    db.add_all(db_items)
    db.commit()
    return {"inserted": len(db_items)}


@router.get("/{dataset_id}/items/{item_id}", response_model=DataItemOut)
def get_item(dataset_id: int, item_id: int, db: Session = Depends(get_db)):
    item = db.query(DataItem).filter(DataItem.id == item_id, DataItem.dataset_id == dataset_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    return item


@router.post("/{dataset_id}/items/{item_id}/annotate", response_model=DataItemOut)
def annotate_item(
    dataset_id: int, 
    item_id: int, 
    data: DataItemAnnotate, 
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_annotator)
):
    ds = db.query(Dataset).filter(Dataset.id == dataset_id).first()
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found")
    
    if ds.status == DatasetStatus.submitted:
        raise HTTPException(
            status_code=400, 
            detail="Cannot modify annotation: dataset has been submitted for review"
        )
    
    if ds.status == DatasetStatus.reviewed:
        raise HTTPException(
            status_code=400, 
            detail="Cannot modify annotation: dataset has been reviewed"
        )
    
    item = db.query(DataItem).filter(DataItem.id == item_id, DataItem.dataset_id == dataset_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    
    item.annotation = data.annotation
    item.annotator = data.annotator
    item.status = AnnotationStatus.annotated
    db.commit()
    db.refresh(item)
    return item


@router.post("/{dataset_id}/items/{item_id}/submit")
def submit_for_review(
    dataset_id: int, 
    item_id: int, 
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_annotator)
):
    item = db.query(DataItem).filter(DataItem.id == item_id, DataItem.dataset_id == dataset_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    if item.status != AnnotationStatus.annotated:
        raise HTTPException(status_code=400, detail="Only annotated items can be submitted for review")
    item.status = AnnotationStatus.submitted
    db.commit()
    return {"status": item.status}


@router.get("/{dataset_id}/export")
def export_dataset(dataset_id: int, fmt: str = "jsonl", db: Session = Depends(get_db)):
    ds = db.query(Dataset).filter(Dataset.id == dataset_id).first()
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found")
    items = db.query(DataItem).filter(DataItem.dataset_id == dataset_id).all()
    if fmt == "jsonl":
        import json
        lines = []
        for item in items:
            record = {**item.content, "annotation": item.annotation, "status": item.status.value}
            lines.append(json.dumps(record, ensure_ascii=False))
        content = "\n".join(lines)
        return JSONResponse(content={"data": content, "filename": f"{ds.name}.jsonl"})
    records = [{**item.content, "annotation": item.annotation, "status": item.status.value} for item in items]
    return JSONResponse(content={"data": records, "filename": f"{ds.name}.json"})


@router.post("/{dataset_id}/submit-for-review")
def submit_dataset_for_review(
    dataset_id: int, 
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_annotator)
):
    ds = db.query(Dataset).filter(Dataset.id == dataset_id).first()
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found")
    
    if ds.status == DatasetStatus.submitted:
        raise HTTPException(status_code=400, detail="Dataset already submitted for review")
    
    if ds.status == DatasetStatus.reviewed:
        raise HTTPException(status_code=400, detail="Dataset already reviewed")
    
    pending_items = db.query(DataItem).filter(
        DataItem.dataset_id == dataset_id,
        DataItem.status == AnnotationStatus.pending
    ).count()
    
    if pending_items > 0:
        raise HTTPException(
            status_code=400, 
            detail=f"Cannot submit: there are {pending_items} unannotated items"
        )
    
    ds.status = DatasetStatus.submitted
    ds.submitted_at = datetime.utcnow()
    ds.reviewed_count = 0
    ds.approved_count = 0
    ds.rejected_count = 0
    ds.review_completed = False
    
    db.commit()
    db.refresh(ds)
    
    return {"message": "Dataset submitted for review", "status": ds.status.value}


@router.post("/{dataset_id}/set-review-mode")
def set_review_mode(
    dataset_id: int,
    mode: ReviewModeUpdate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_reviewer)
):
    ds = db.query(Dataset).filter(Dataset.id == dataset_id).first()
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found")
    
    if ds.status != DatasetStatus.submitted:
        raise HTTPException(status_code=400, detail="Can only set review mode for submitted datasets")
    
    if ds.review_completed:
        raise HTTPException(status_code=400, detail="Review already completed, cannot change mode")
    
    try:
        review_mode = ReviewMode(mode.review_mode)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid review mode. Use 'quick' or 'item_by_item'")
    
    ds.review_mode = review_mode
    db.commit()
    db.refresh(ds)
    
    return {
        "message": "Review mode updated",
        "review_mode": ds.review_mode.value
    }


@router.post("/{dataset_id}/review-quick")
def review_dataset_quick(
    dataset_id: int, 
    approved: bool, 
    reject_reason: str = None,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_reviewer)
):
    ds = db.query(Dataset).filter(Dataset.id == dataset_id).first()
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found")
    
    if ds.status != DatasetStatus.submitted:
        raise HTTPException(status_code=400, detail="Dataset is not submitted for review")
    
    if ds.review_mode != ReviewMode.quick:
        raise HTTPException(status_code=400, detail="Dataset is not in quick review mode")
    
    if ds.review_completed:
        raise HTTPException(status_code=400, detail="Review already completed")
    
    if approved:
        ds.status = DatasetStatus.reviewed
        items = db.query(DataItem).filter(DataItem.dataset_id == dataset_id).all()
        for item in items:
            if item.status in [AnnotationStatus.annotated, AnnotationStatus.submitted]:
                item.status = AnnotationStatus.reviewed
                item.reviewer = current_user["username"]
                item.reviewed_at = datetime.utcnow()
        ds.reviewed_count = len(items)
        ds.approved_count = len(items)
        ds.rejected_count = 0
    else:
        ds.status = DatasetStatus.rejected
        ds.reject_reason = reject_reason or "Rejected by reviewer"
        items = db.query(DataItem).filter(DataItem.dataset_id == dataset_id).all()
        for item in items:
            if item.status in [AnnotationStatus.annotated, AnnotationStatus.submitted]:
                item.status = AnnotationStatus.annotated
    
    ds.reviewer = current_user["username"]
    ds.reviewed_at = datetime.utcnow()
    ds.review_completed = True
    
    db.commit()
    db.refresh(ds)
    
    return {
        "message": "Dataset reviewed successfully (quick mode)", 
        "status": ds.status.value,
        "approved": approved,
        "review_mode": "quick"
    }


@router.post("/{dataset_id}/items/{item_id}/review-item")
def review_single_item(
    dataset_id: int, 
    item_id: int, 
    approved: bool,
    reject_reason: str = None,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_reviewer)
):
    ds = db.query(Dataset).filter(Dataset.id == dataset_id).first()
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found")
    
    if ds.status != DatasetStatus.submitted:
        raise HTTPException(
            status_code=400, 
            detail="Cannot review: dataset is not in submitted status"
        )
    
    if ds.review_mode != ReviewMode.item_by_item:
        raise HTTPException(
            status_code=400,
            detail="Cannot review item individually: dataset is not in item-by-item review mode"
        )
    
    if ds.review_completed:
        raise HTTPException(status_code=400, detail="Review already completed")
    
    item = db.query(DataItem).filter(DataItem.id == item_id, DataItem.dataset_id == dataset_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    
    if item.status not in [AnnotationStatus.annotated, AnnotationStatus.submitted, AnnotationStatus.reviewed, AnnotationStatus.rejected]:
        raise HTTPException(
            status_code=400, 
            detail="Cannot review: item is not in a reviewable status"
        )
    
    old_status = item.status
    was_reviewed = old_status in [AnnotationStatus.reviewed, AnnotationStatus.rejected]
    
    if approved:
        item.status = AnnotationStatus.reviewed
    else:
        item.status = AnnotationStatus.rejected
        if item.annotation is None:
            item.annotation = {}
        if reject_reason:
            item.annotation["reject_reason"] = reject_reason
    
    item.reviewer = current_user["username"]
    item.reviewed_at = datetime.utcnow()
    item.review_comment = reject_reason
    
    if not was_reviewed:
        ds.reviewed_count += 1
        if approved:
            ds.approved_count += 1
        else:
            ds.rejected_count += 1
    
    db.commit()
    db.refresh(item)
    db.refresh(ds)
    
    return {
        "status": item.status,
        "reviewed_count": ds.reviewed_count,
        "approved_count": ds.approved_count,
        "rejected_count": ds.rejected_count
    }


@router.post("/{dataset_id}/complete-item-review")
def complete_item_review(
    dataset_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_reviewer)
):
    ds = db.query(Dataset).filter(Dataset.id == dataset_id).first()
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found")
    
    if ds.status != DatasetStatus.submitted:
        raise HTTPException(status_code=400, detail="Dataset is not submitted for review")
    
    if ds.review_mode != ReviewMode.item_by_item:
        raise HTTPException(status_code=400, detail="Dataset is not in item-by-item review mode")
    
    if ds.review_completed:
        raise HTTPException(status_code=400, detail="Review already completed")
    
    total_items = db.query(DataItem).filter(DataItem.dataset_id == dataset_id).count()
    
    if ds.reviewed_count < total_items:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot complete review: only {ds.reviewed_count}/{total_items} items have been reviewed"
        )
    
    if ds.rejected_count > 0:
        ds.status = DatasetStatus.rejected
        ds.reject_reason = f"Item-by-item review: {ds.rejected_count} items rejected, {ds.approved_count} items approved"
    else:
        ds.status = DatasetStatus.reviewed
    
    ds.reviewer = current_user["username"]
    ds.reviewed_at = datetime.utcnow()
    ds.review_completed = True
    
    db.commit()
    db.refresh(ds)
    
    return {
        "message": "Item-by-item review completed",
        "status": ds.status.value,
        "total_items": total_items,
        "reviewed_count": ds.reviewed_count,
        "approved_count": ds.approved_count,
        "rejected_count": ds.rejected_count
    }


@router.get("/{dataset_id}/review-stats")
def get_review_stats(
    dataset_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    ds = db.query(Dataset).filter(Dataset.id == dataset_id).first()
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found")
    
    total_items = db.query(DataItem).filter(DataItem.dataset_id == dataset_id).count()
    
    has_multi_level = ds.required_review_levels and len(ds.required_review_levels) > 0
    
    reviewed_count = ds.reviewed_count or 0
    approved_count = ds.approved_count or 0
    rejected_count = ds.rejected_count or 0
    
    if has_multi_level and not ds.review_completed:
        current_level = ds.current_review_level or ReviewLevel.first_review
        
        items = db.query(DataItem).filter(DataItem.dataset_id == dataset_id).all()
        
        reviewed_count = 0
        rejected_count = 0
        
        for item in items:
            item_status = None
            if current_level == ReviewLevel.first_review:
                item_status = item.first_review_status
            elif current_level == ReviewLevel.second_review:
                item_status = item.second_review_status
            elif current_level == ReviewLevel.final_review:
                item_status = item.final_review_status
            
            if item_status in [AnnotationStatus.reviewed, AnnotationStatus.rejected]:
                reviewed_count += 1
                if item_status == AnnotationStatus.rejected:
                    rejected_count += 1
        
        approved_count = reviewed_count - rejected_count
    
    pending_review = total_items - reviewed_count
    progress_pct = round((reviewed_count / total_items * 100) if total_items > 0 else 0, 2)
    
    return {
        "dataset_id": dataset_id,
        "dataset_name": ds.name,
        "status": _get_enum_value(ds.status, "draft"),
        "review_mode": _get_enum_value(ds.review_mode, "quick"),
        "review_completed": ds.review_completed,
        "total_items": total_items,
        "reviewed_count": reviewed_count,
        "approved_count": approved_count,
        "rejected_count": rejected_count,
        "pending_review": pending_review,
        "review_progress_pct": progress_pct
    }


@router.post("/{dataset_id}/resubmit")
def resubmit_dataset(
    dataset_id: int, 
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_annotator)
):
    ds = db.query(Dataset).filter(Dataset.id == dataset_id).first()
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found")
    
    if ds.status != DatasetStatus.rejected:
        raise HTTPException(status_code=400, detail="Only rejected datasets can be resubmitted")
    
    pending_items = db.query(DataItem).filter(
        DataItem.dataset_id == dataset_id,
        DataItem.status == AnnotationStatus.pending
    ).count()
    
    if pending_items > 0:
        raise HTTPException(
            status_code=400, 
            detail=f"Cannot resubmit: there are {pending_items} unannotated items"
        )
    
    ds.status = DatasetStatus.submitted
    ds.submitted_at = datetime.utcnow()
    ds.reject_reason = None
    ds.reviewed_count = 0
    ds.approved_count = 0
    ds.rejected_count = 0
    ds.review_completed = False
    
    items = db.query(DataItem).filter(DataItem.dataset_id == dataset_id).all()
    for item in items:
        if item.status in [AnnotationStatus.reviewed, AnnotationStatus.rejected]:
            item.status = AnnotationStatus.annotated
            item.reviewer = None
            item.reviewed_at = None
            item.review_comment = None
    
    db.commit()
    db.refresh(ds)
    
    return {"message": "Dataset resubmitted for review", "status": ds.status.value}


@router.post("/{dataset_id}/set-required-review-levels")
def set_required_review_levels(
    dataset_id: int,
    levels: List[str],
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_reviewer)
):
    ds = db.query(Dataset).filter(Dataset.id == dataset_id).first()
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found")
    
    valid_levels = ["first_review", "second_review", "final_review"]
    for level in levels:
        if level not in valid_levels:
            raise HTTPException(status_code=400, detail=f"Invalid review level: {level}")
    
    ds.required_review_levels = levels
    ds.current_review_level = ReviewLevel(levels[0])
    db.commit()
    
    return {
        "message": "Required review levels updated",
        "required_review_levels": ds.required_review_levels,
        "current_review_level": ds.current_review_level.value
    }


@router.post("/{dataset_id}/multi-level-review-quick")
def multi_level_review_quick(
    dataset_id: int,
    request: MultiLevelReviewRequest,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_reviewer)
):
    ds = db.query(Dataset).filter(Dataset.id == dataset_id).first()
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found")
    
    if ds.status != DatasetStatus.submitted:
        raise HTTPException(status_code=400, detail="Dataset is not submitted for review")
    
    if ds.review_completed:
        raise HTTPException(status_code=400, detail="Review already completed")
    
    current_level = ds.current_review_level
    current_level_value = current_level.value if current_level else "first_review"
    
    if not can_review_level(current_user["role"], current_level_value):
        raise HTTPException(
            status_code=403,
            detail=f"您没有权限在 '{current_level_value}' 阶段进行审核。您的角色是 '{current_user['role']}'。"
        )
    
    username = current_user["username"]
    
    if current_level_value == "first_review" and ds.assigned_first_reviewer != username:
        raise HTTPException(
            status_code=403,
            detail=f"您没有权限审核此数据集。此数据集的初审员已分配为: {ds.assigned_first_reviewer or '未分配'}"
        )
    elif current_level_value == "second_review" and ds.assigned_second_reviewer != username:
        raise HTTPException(
            status_code=403,
            detail=f"您没有权限审核此数据集。此数据集的复审员已分配为: {ds.assigned_second_reviewer or '未分配'}"
        )
    elif current_level_value == "final_review" and ds.assigned_final_reviewer != username:
        raise HTTPException(
            status_code=403,
            detail=f"您没有权限审核此数据集。此数据集的终审员已分配为: {ds.assigned_final_reviewer or '未分配'}"
        )
    
    if current_level_value == "second_review" and ds.first_reviewer == username:
        raise HTTPException(
            status_code=403,
            detail="同一人不能同时担任初审员和复审员。您已完成初审，请等待其他审核员进行复审。"
        )
    if current_level_value == "final_review":
        if ds.first_reviewer == username:
            raise HTTPException(
                status_code=403,
                detail="同一人不能同时担任初审员和终审员。"
            )
        if ds.second_reviewer == username:
            raise HTTPException(
                status_code=403,
                detail="同一人不能同时担任复审员和终审员。"
            )
    
    review_level_index = ds.required_review_levels.index(current_level_value) if current_level_value in ds.required_review_levels else 0
    
    all_items = db.query(DataItem).filter(DataItem.dataset_id == dataset_id).all()
    
    items_to_review = []
    for item in all_items:
        if current_level == ReviewLevel.first_review:
            if item.status in [AnnotationStatus.annotated, AnnotationStatus.submitted] and item.first_review_status is None:
                items_to_review.append(item)
        elif current_level == ReviewLevel.second_review:
            if item.first_review_status == AnnotationStatus.reviewed and item.second_review_status is None:
                items_to_review.append(item)
        elif current_level == ReviewLevel.final_review:
            if item.second_review_status == AnnotationStatus.reviewed and item.final_review_status is None:
                items_to_review.append(item)
    
    if len(items_to_review) == 0:
        raise HTTPException(
            status_code=400,
            detail=f"当前级别 '{current_level_value}' 没有需要审核的数据项。请确保数据已完成前一级审核。"
        )
    
    action = request.action or ("approve" if request.approved else "reject")
    
    review_record = ReviewRecord(
        dataset_id=dataset_id,
        data_item_id=None,
        review_level=current_level,
        reviewer=current_user["username"],
        approved=request.approved,
        reject_reason=request.reject_reason,
        error_types=request.error_types,
        review_comments=f"Quick review - action: {action}"
    )
    db.add(review_record)
    
    if current_level == ReviewLevel.first_review:
        ds.first_review_completed = True
        ds.first_reviewer = current_user["username"]
        ds.first_reviewed_at = datetime.utcnow()
    elif current_level == ReviewLevel.second_review:
        ds.second_review_completed = True
        ds.second_reviewer = current_user["username"]
        ds.second_reviewed_at = datetime.utcnow()
    elif current_level == ReviewLevel.final_review:
        ds.final_review_completed = True
        ds.final_reviewer = current_user["username"]
        ds.final_reviewed_at = datetime.utcnow()
    
    result_message = ""
    
    if current_level == ReviewLevel.first_review:
        if action == "approve":
            if review_level_index < len(ds.required_review_levels) - 1:
                next_level = ReviewLevel(ds.required_review_levels[review_level_index + 1])
                ds.current_review_level = next_level
                
                for item in items_to_review:
                    item.first_review_status = AnnotationStatus.reviewed
                    item.first_reviewer = current_user["username"]
                    item.first_reviewed_at = datetime.utcnow()
                    item.current_review_level = next_level
                
                ds.reviewed_count = (ds.reviewed_count or 0) + len(items_to_review)
                ds.approved_count = (ds.approved_count or 0) + len(items_to_review)
                
                db.commit()
                return {
                    "message": f"初审通过，已进入 '{next_level.value}' 阶段",
                    "status": ds.status.value,
                    "current_review_level": ds.current_review_level.value,
                    "review_level": current_level.value,
                    "approved": request.approved,
                    "items_processed": len(items_to_review)
                }
            else:
                ds.status = DatasetStatus.reviewed
                ds.review_completed = True
                ds.reviewer = current_user["username"]
                ds.reviewed_at = datetime.utcnow()
                
                for item in items_to_review:
                    item.first_review_status = AnnotationStatus.reviewed
                    item.status = AnnotationStatus.reviewed
                    item.reviewer = current_user["username"]
                    item.reviewed_at = datetime.utcnow()
                
                ds.reviewed_count = len(items_to_review)
                ds.approved_count = len(items_to_review)
                ds.rejected_count = 0
                result_message = "初审通过，审核完成"
        
        elif action == "reject":
            ds.status = DatasetStatus.rejected
            ds.review_completed = True
            ds.reviewer = current_user["username"]
            ds.reviewed_at = datetime.utcnow()
            ds.reject_reason = request.reject_reason or "Rejected by reviewer"
            
            for item in items_to_review:
                item.first_review_status = AnnotationStatus.rejected
                item.first_review_comment = request.reject_reason
                item.first_reviewer = current_user["username"]
                item.first_reviewed_at = datetime.utcnow()
                item.error_types = request.error_types
                item.status = AnnotationStatus.annotated
            
            ds.reviewed_count = len(items_to_review)
            ds.approved_count = 0
            ds.rejected_count = len(items_to_review)
            result_message = "初审驳回"
        
        else:
            raise HTTPException(
                status_code=400,
                detail=f"无效的操作: {action}。初审快速审核支持: approve, reject"
            )
    
    elif current_level == ReviewLevel.second_review:
        if action == "approve":
            if review_level_index < len(ds.required_review_levels) - 1:
                next_level = ReviewLevel(ds.required_review_levels[review_level_index + 1])
                ds.current_review_level = next_level
                
                for item in items_to_review:
                    item.second_review_status = AnnotationStatus.reviewed
                    item.second_reviewer = current_user["username"]
                    item.second_reviewed_at = datetime.utcnow()
                    item.current_review_level = next_level
                
                ds.reviewed_count = (ds.reviewed_count or 0) + len(items_to_review)
                ds.approved_count = (ds.approved_count or 0) + len(items_to_review)
                
                db.commit()
                return {
                    "message": f"复审通过，已进入 '{next_level.value}' 阶段",
                    "status": ds.status.value,
                    "current_review_level": ds.current_review_level.value,
                    "review_level": current_level.value,
                    "approved": request.approved,
                    "items_processed": len(items_to_review)
                }
            else:
                ds.status = DatasetStatus.reviewed
                ds.review_completed = True
                ds.reviewer = current_user["username"]
                ds.reviewed_at = datetime.utcnow()
                
                for item in items_to_review:
                    item.second_review_status = AnnotationStatus.reviewed
                    item.status = AnnotationStatus.reviewed
                    item.reviewer = current_user["username"]
                    item.reviewed_at = datetime.utcnow()
                
                ds.reviewed_count = len(items_to_review)
                ds.approved_count = len(items_to_review)
                ds.rejected_count = 0
                result_message = "复审通过，审核完成"
        
        elif action == "reject":
            ds.status = DatasetStatus.rejected
            ds.review_completed = True
            ds.reviewer = current_user["username"]
            ds.reviewed_at = datetime.utcnow()
            ds.reject_reason = request.reject_reason or "Rejected by reviewer"
            
            for item in items_to_review:
                item.second_review_status = AnnotationStatus.rejected
                item.second_review_comment = request.reject_reason
                item.second_reviewer = current_user["username"]
                item.second_reviewed_at = datetime.utcnow()
                item.error_types = request.error_types
                item.status = AnnotationStatus.annotated
            
            ds.reviewed_count = len(items_to_review)
            ds.approved_count = 0
            ds.rejected_count = len(items_to_review)
            result_message = "复审驳回"
        
        elif action == "send_back_to_first":
            for item in items_to_review:
                item.second_review_status = None
                item.second_reviewer = None
                item.second_reviewed_at = None
                item.second_review_comment = None
                
                item.first_review_status = None
                item.first_reviewer = None
                item.first_reviewed_at = None
                item.first_review_comment = None
                
                item.current_review_level = ReviewLevel.first_review
            
            ds.current_review_level = ReviewLevel.first_review
            ds.second_review_completed = False
            ds.second_reviewer = None
            ds.second_reviewed_at = None
            
            result_message = "已打回初审，需要重新进行初审"
        
        else:
            raise HTTPException(
                status_code=400,
                detail=f"无效的操作: {action}。复审快速审核支持: approve, reject, send_back_to_first"
            )
    
    elif current_level == ReviewLevel.final_review:
        if action == "approve":
            ds.status = DatasetStatus.reviewed
            ds.review_completed = True
            ds.reviewer = current_user["username"]
            ds.reviewed_at = datetime.utcnow()
            
            for item in items_to_review:
                item.final_review_status = AnnotationStatus.reviewed
                item.status = AnnotationStatus.reviewed
                item.reviewer = current_user["username"]
                item.reviewed_at = datetime.utcnow()
            
            ds.reviewed_count = len(items_to_review)
            ds.approved_count = len(items_to_review)
            ds.rejected_count = 0
            result_message = "终审通过，审核完成"
        
        elif action == "reject":
            ds.status = DatasetStatus.rejected
            ds.review_completed = True
            ds.reviewer = current_user["username"]
            ds.reviewed_at = datetime.utcnow()
            ds.reject_reason = request.reject_reason or "Rejected by reviewer"
            
            for item in items_to_review:
                item.final_review_status = AnnotationStatus.rejected
                item.final_review_comment = request.reject_reason
                item.final_reviewer = current_user["username"]
                item.final_reviewed_at = datetime.utcnow()
                item.error_types = request.error_types
                item.status = AnnotationStatus.annotated
            
            ds.reviewed_count = len(items_to_review)
            ds.approved_count = 0
            ds.rejected_count = len(items_to_review)
            result_message = "终审驳回"
        
        elif action == "send_back_to_second":
            for item in items_to_review:
                item.final_review_status = None
                item.final_reviewer = None
                item.final_reviewed_at = None
                item.final_review_comment = None
                
                item.second_review_status = None
                item.second_reviewer = None
                item.second_reviewed_at = None
                item.second_review_comment = None
                
                item.current_review_level = ReviewLevel.second_review
            
            ds.current_review_level = ReviewLevel.second_review
            ds.final_review_completed = False
            ds.final_reviewer = None
            ds.final_reviewed_at = None
            
            result_message = "已打回复审，需要重新进行复审"
        
        else:
            raise HTTPException(
                status_code=400,
                detail=f"无效的操作: {action}。终审快速审核支持: approve, reject, send_back_to_second"
            )
    
    db.commit()
    db.refresh(ds)
    
    return {
        "message": result_message,
        "status": ds.status.value,
        "current_review_level": ds.current_review_level.value if ds.current_review_level else None,
        "review_level": current_level.value,
        "approved": request.approved,
        "review_completed": ds.review_completed,
        "items_processed": len(items_to_review)
    }


@router.post("/{dataset_id}/items/{item_id}/multi-level-review-item")
def multi_level_review_item(
    dataset_id: int,
    item_id: int,
    request: MultiLevelReviewRequest,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_reviewer)
):
    ds = db.query(Dataset).filter(Dataset.id == dataset_id).first()
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found")
    
    if ds.status != DatasetStatus.submitted:
        raise HTTPException(status_code=400, detail="Dataset is not submitted for review")
    
    if ds.review_completed:
        raise HTTPException(status_code=400, detail="Review already completed")
    
    current_level = ds.current_review_level
    current_level_value = current_level.value if current_level else "first_review"
    
    if not can_review_level(current_user["role"], current_level_value):
        raise HTTPException(
            status_code=403,
            detail=f"您没有权限在 '{current_level_value}' 阶段进行审核。您的角色是 '{current_user['role']}'。"
        )
    
    username = current_user["username"]
    
    if current_level_value == "first_review" and ds.assigned_first_reviewer != username:
        raise HTTPException(
            status_code=403,
            detail=f"您没有权限审核此数据集。此数据集的初审员已分配为: {ds.assigned_first_reviewer or '未分配'}"
        )
    elif current_level_value == "second_review" and ds.assigned_second_reviewer != username:
        raise HTTPException(
            status_code=403,
            detail=f"您没有权限审核此数据集。此数据集的复审员已分配为: {ds.assigned_second_reviewer or '未分配'}"
        )
    elif current_level_value == "final_review" and ds.assigned_final_reviewer != username:
        raise HTTPException(
            status_code=403,
            detail=f"您没有权限审核此数据集。此数据集的终审员已分配为: {ds.assigned_final_reviewer or '未分配'}"
        )
    
    if current_level_value == "second_review" and ds.first_reviewer == username:
        raise HTTPException(
            status_code=403,
            detail="同一人不能同时担任初审员和复审员。您已完成初审，请等待其他审核员进行复审。"
        )
    if current_level_value == "final_review":
        if ds.first_reviewer == username:
            raise HTTPException(
                status_code=403,
                detail="同一人不能同时担任初审员和终审员。"
            )
        if ds.second_reviewer == username:
            raise HTTPException(
                status_code=403,
                detail="同一人不能同时担任复审员和终审员。"
            )
    
    item = db.query(DataItem).filter(DataItem.id == item_id, DataItem.dataset_id == dataset_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    
    old_status = None
    if current_level == ReviewLevel.first_review:
        old_status = item.first_review_status
    elif current_level == ReviewLevel.second_review:
        old_status = item.second_review_status
    elif current_level == ReviewLevel.final_review:
        old_status = item.final_review_status
    
    was_reviewed = old_status in [AnnotationStatus.reviewed, AnnotationStatus.rejected]
    
    if not was_reviewed:
        if current_level == ReviewLevel.first_review:
            if item.status not in [AnnotationStatus.annotated, AnnotationStatus.submitted]:
                raise HTTPException(
                    status_code=400,
                    detail=f"此数据项状态为 '{item.status.value if hasattr(item.status, 'value') else item.status}'，不是已标注状态，无法进行初审。"
                )
            if item.first_review_status is not None:
                raise HTTPException(
                    status_code=400,
                    detail="此数据项已经过初审，无法重复审核。"
                )
        
        elif current_level == ReviewLevel.second_review:
            if item.first_review_status != AnnotationStatus.reviewed:
                raise HTTPException(
                    status_code=400,
                    detail=f"此数据项未通过初审（当前状态: {item.first_review_status.value if item.first_review_status and hasattr(item.first_review_status, 'value') else item.first_review_status}），无法进行复审。"
                )
            if item.second_review_status is not None:
                raise HTTPException(
                    status_code=400,
                    detail="此数据项已经过复审，无法重复审核。"
                )
        
        elif current_level == ReviewLevel.final_review:
            if item.second_review_status != AnnotationStatus.reviewed:
                raise HTTPException(
                    status_code=400,
                    detail=f"此数据项未通过复审（当前状态: {item.second_review_status.value if item.second_review_status and hasattr(item.second_review_status, 'value') else item.second_review_status}），无法进行终审。"
                )
    
    action = request.action or ("approve" if request.approved else "reject")
    
    review_record = ReviewRecord(
        dataset_id=dataset_id,
        data_item_id=item_id,
        review_level=current_level,
        reviewer=current_user["username"],
        approved=request.approved,
        reject_reason=request.reject_reason,
        error_types=request.error_types,
        review_comments=request.review_comments
    )
    db.add(review_record)
    
    result_status = None
    result_message = ""
    
    if current_level == ReviewLevel.first_review:
        if action == "approve":
            item.first_review_status = AnnotationStatus.reviewed
            item.first_reviewer = current_user["username"]
            item.first_reviewed_at = datetime.utcnow()
            result_status = "reviewed"
            result_message = "初审通过"
        elif action == "reject":
            item.first_review_status = AnnotationStatus.rejected
            item.first_reviewer = current_user["username"]
            item.first_reviewed_at = datetime.utcnow()
            item.first_review_comment = request.reject_reason
            result_status = "rejected"
            result_message = "初审驳回"
        else:
            raise HTTPException(
                status_code=400,
                detail=f"无效的操作: {action}。初审支持: approve, reject"
            )
    
    elif current_level == ReviewLevel.second_review:
        if action == "approve":
            item.second_review_status = AnnotationStatus.reviewed
            item.second_reviewer = current_user["username"]
            item.second_reviewed_at = datetime.utcnow()
            result_status = "reviewed"
            result_message = "复审通过"
        
        elif action == "reject":
            item.second_review_status = AnnotationStatus.rejected
            item.second_reviewer = current_user["username"]
            item.second_reviewed_at = datetime.utcnow()
            item.second_review_comment = request.reject_reason
            result_status = "rejected"
            result_message = "复审驳回"
        
        elif action == "send_back_to_first":
            item.second_review_status = None
            item.second_reviewer = None
            item.second_reviewed_at = None
            item.second_review_comment = None
            
            item.first_review_status = None
            item.first_reviewer = None
            item.first_reviewed_at = None
            item.first_review_comment = None
            
            item.current_review_level = ReviewLevel.first_review
            
            result_status = "sent_back_to_first"
            result_message = "已打回初审，需要重新进行初审"
        
        else:
            raise HTTPException(
                status_code=400,
                detail=f"无效的操作: {action}。复审支持: approve, reject, send_back_to_first"
            )
    
    elif current_level == ReviewLevel.final_review:
        if action == "approve":
            item.final_review_status = AnnotationStatus.reviewed
            item.final_reviewer = current_user["username"]
            item.final_reviewed_at = datetime.utcnow()
            result_status = "reviewed"
            result_message = "终审通过"
        elif action == "reject":
            item.final_review_status = AnnotationStatus.rejected
            item.final_reviewer = current_user["username"]
            item.final_reviewed_at = datetime.utcnow()
            item.final_review_comment = request.reject_reason
            result_status = "rejected"
            result_message = "终审驳回"
        elif action == "send_back_to_second":
            item.final_review_status = None
            item.final_reviewer = None
            item.final_reviewed_at = None
            item.final_review_comment = None
            
            item.second_review_status = None
            item.second_reviewer = None
            item.second_reviewed_at = None
            item.second_review_comment = None
            
            item.current_review_level = ReviewLevel.second_review
            
            result_status = "sent_back_to_second"
            result_message = "已打回复审，需要重新进行复审"
        else:
            raise HTTPException(
                status_code=400,
                detail=f"无效的操作: {action}。终审支持: approve, reject, send_back_to_second"
            )
    
    if request.error_types:
        item.error_types = request.error_types
    
    if not was_reviewed and result_status in ["reviewed", "rejected"]:
        ds.reviewed_count = (ds.reviewed_count or 0) + 1
        if result_status == "reviewed":
            ds.approved_count = (ds.approved_count or 0) + 1
        else:
            ds.rejected_count = (ds.rejected_count or 0) + 1
    
    db.commit()
    db.refresh(ds)
    db.refresh(item)
    
    return {
        "item_id": item_id,
        "review_level": current_level.value,
        "action": action,
        "approved": request.approved,
        "status": result_status,
        "message": result_message,
        "reviewed_count": ds.reviewed_count,
        "approved_count": ds.approved_count,
        "rejected_count": ds.rejected_count
    }


@router.post("/{dataset_id}/complete-multi-level-review")
def complete_multi_level_review(
    dataset_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_reviewer)
):
    ds = db.query(Dataset).filter(Dataset.id == dataset_id).first()
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found")
    
    if ds.status != DatasetStatus.submitted:
        raise HTTPException(status_code=400, detail="Dataset is not submitted for review")
    
    if ds.review_completed:
        raise HTTPException(status_code=400, detail="Review already completed")
    
    current_level = ds.current_review_level
    current_level_value = current_level.value if current_level else "first_review"
    
    if not can_review_level(current_user["role"], current_level_value):
        raise HTTPException(
            status_code=403,
            detail=f"您没有权限在 '{current_level_value}' 阶段进行审核。您的角色是 '{current_user['role']}'。"
        )
    
    username = current_user["username"]
    
    if current_level_value == "first_review" and ds.assigned_first_reviewer != username:
        raise HTTPException(
            status_code=403,
            detail=f"您没有权限审核此数据集。此数据集的初审员已分配为: {ds.assigned_first_reviewer or '未分配'}"
        )
    elif current_level_value == "second_review" and ds.assigned_second_reviewer != username:
        raise HTTPException(
            status_code=403,
            detail=f"您没有权限审核此数据集。此数据集的复审员已分配为: {ds.assigned_second_reviewer or '未分配'}"
        )
    elif current_level_value == "final_review" and ds.assigned_final_reviewer != username:
        raise HTTPException(
            status_code=403,
            detail=f"您没有权限审核此数据集。此数据集的终审员已分配为: {ds.assigned_final_reviewer or '未分配'}"
        )
    
    if current_level_value == "second_review" and ds.first_reviewer == username:
        raise HTTPException(
            status_code=403,
            detail="同一人不能同时担任初审员和复审员。您已完成初审，请等待其他审核员进行复审。"
        )
    if current_level_value == "final_review":
        if ds.first_reviewer == username:
            raise HTTPException(
                status_code=403,
                detail="同一人不能同时担任初审员和终审员。"
            )
        if ds.second_reviewer == username:
            raise HTTPException(
                status_code=403,
                detail="同一人不能同时担任复审员和终审员。"
            )
    
    review_level_index = ds.required_review_levels.index(current_level_value) if current_level_value in ds.required_review_levels else 0
    
    all_items = db.query(DataItem).filter(DataItem.dataset_id == dataset_id).all()
    
    items_to_review = []
    for item in all_items:
        if current_level == ReviewLevel.first_review:
            if item.status in [AnnotationStatus.annotated, AnnotationStatus.submitted] and item.first_review_status is None:
                items_to_review.append(item)
        elif current_level == ReviewLevel.second_review:
            if item.first_review_status == AnnotationStatus.reviewed and item.second_review_status is None:
                items_to_review.append(item)
        elif current_level == ReviewLevel.final_review:
            if item.second_review_status == AnnotationStatus.reviewed and item.final_review_status is None:
                items_to_review.append(item)
    
    if len(items_to_review) == 0:
        raise HTTPException(
            status_code=400,
            detail=f"当前级别 '{current_level_value}' 没有需要审核的数据项。请确保数据已完成前一级审核。"
        )
    
    reviewed_count = 0
    rejected_count = 0
    
    for item in items_to_review:
        item_status = None
        if current_level == ReviewLevel.first_review:
            item_status = item.first_review_status
        elif current_level == ReviewLevel.second_review:
            item_status = item.second_review_status
        elif current_level == ReviewLevel.final_review:
            item_status = item.final_review_status
        
        if item_status in [AnnotationStatus.reviewed, AnnotationStatus.rejected]:
            reviewed_count += 1
            if item_status == AnnotationStatus.rejected:
                rejected_count += 1
    
    if reviewed_count < len(items_to_review):
        raise HTTPException(
            status_code=400,
            detail=f"无法完成当前级别审核：只有 {reviewed_count}/{len(items_to_review)} 个数据项已完成审核。"
        )
    
    if current_level == ReviewLevel.first_review:
        ds.first_review_completed = True
        ds.first_reviewer = current_user["username"]
        ds.first_reviewed_at = datetime.utcnow()
    elif current_level == ReviewLevel.second_review:
        ds.second_review_completed = True
        ds.second_reviewer = current_user["username"]
        ds.second_reviewed_at = datetime.utcnow()
    elif current_level == ReviewLevel.final_review:
        ds.final_review_completed = True
        ds.final_reviewer = current_user["username"]
        ds.final_reviewed_at = datetime.utcnow()
    
    ds.reviewed_count = reviewed_count
    ds.approved_count = reviewed_count - rejected_count
    ds.rejected_count = rejected_count
    
    if rejected_count > 0:
        ds.status = DatasetStatus.rejected
        ds.review_completed = True
        ds.reviewer = current_user["username"]
        ds.reviewed_at = datetime.utcnow()
        ds.reject_reason = f"Multi-level review: {rejected_count} items rejected at {current_level.value}"
        
        for item in items_to_review:
            if current_level == ReviewLevel.first_review and item.first_review_status == AnnotationStatus.rejected:
                item.status = AnnotationStatus.annotated
            elif current_level == ReviewLevel.second_review and item.second_review_status == AnnotationStatus.rejected:
                item.status = AnnotationStatus.annotated
            elif current_level == ReviewLevel.final_review and item.final_review_status == AnnotationStatus.rejected:
                item.status = AnnotationStatus.annotated
    elif review_level_index < len(ds.required_review_levels) - 1:
        next_level = ReviewLevel(ds.required_review_levels[review_level_index + 1])
        ds.current_review_level = next_level
        
        for item in items_to_review:
            item.current_review_level = next_level
    else:
        ds.status = DatasetStatus.reviewed
        ds.review_completed = True
        ds.reviewer = current_user["username"]
        ds.reviewed_at = datetime.utcnow()
        
        for item in items_to_review:
            item.status = AnnotationStatus.reviewed
            item.reviewer = current_user["username"]
            item.reviewed_at = datetime.utcnow()
    
    db.commit()
    db.refresh(ds)
    
    return {
        "message": f"Multi-level review completed at {current_level.value}",
        "status": ds.status.value,
        "current_review_level": ds.current_review_level.value if ds.current_review_level else None,
        "review_completed": ds.review_completed,
        "total_items": len(all_items),
        "items_reviewed": len(items_to_review),
        "reviewed_count": reviewed_count,
        "approved_count": reviewed_count - rejected_count,
        "rejected_count": rejected_count
    }


@router.get("/{dataset_id}/error-type-stats")
def get_error_type_stats(
    dataset_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    ds = db.query(Dataset).filter(Dataset.id == dataset_id).first()
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found")
    
    items = db.query(DataItem).filter(
        DataItem.dataset_id == dataset_id,
        DataItem.error_types.isnot(None)
    ).all()
    
    error_stats = {}
    for error_type, label in ERROR_TYPE_LABELS.items():
        error_stats[error_type] = {
            "label": label,
            "count": 0,
            "percentage": 0.0
        }
    
    total_errors = 0
    for item in items:
        if item.error_types:
            for error_type in item.error_types:
                if error_type in error_stats:
                    error_stats[error_type]["count"] += 1
                    total_errors += 1
    
    if total_errors > 0:
        for error_type in error_stats:
            error_stats[error_type]["percentage"] = round(
                (error_stats[error_type]["count"] / total_errors) * 100, 2
            )
    
    return {
        "dataset_id": dataset_id,
        "dataset_name": ds.name,
        "total_items_with_errors": len(items),
        "total_errors": total_errors,
        "error_stats": error_stats
    }


@router.get("/{dataset_id}/annotation-consistency")
def get_annotation_consistency(
    dataset_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    ds = db.query(Dataset).filter(Dataset.id == dataset_id).first()
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found")
    
    project = db.query(Project).filter(Project.id == ds.project_id).first()
    task_type = project.task_type if project else None
    
    items = db.query(DataItem).filter(DataItem.dataset_id == dataset_id).all()
    
    consistency_stats = {
        "dataset_id": dataset_id,
        "dataset_name": ds.name,
        "total_items": len(items),
        "review_levels": ds.required_review_levels,
        "consistency_matrix": {},
        "overall_consistency": 0.0
    }
    
    review_levels = ["first_review", "second_review", "final_review"]
    active_levels = [l for l in review_levels if l in ds.required_review_levels]
    
    if len(active_levels) >= 2:
        for i, level1 in enumerate(active_levels):
            for level2 in active_levels[i+1:]:
                key = f"{level1}_vs_{level2}"
                consistency_stats["consistency_matrix"][key] = {
                    "matches": 0,
                    "mismatches": 0,
                    "consistency_rate": 0.0
                }
                
                matches = 0
                mismatches = 0
                total = 0
                
                for item in items:
                    status1 = None
                    status2 = None
                    
                    if level1 == "first_review":
                        status1 = item.first_review_status
                    elif level1 == "second_review":
                        status1 = item.second_review_status
                    elif level1 == "final_review":
                        status1 = item.final_review_status
                    
                    if level2 == "first_review":
                        status2 = item.first_review_status
                    elif level2 == "second_review":
                        status2 = item.second_review_status
                    elif level2 == "final_review":
                        status2 = item.final_review_status
                    
                    if status1 is not None and status2 is not None:
                        total += 1
                        if status1 == status2:
                            matches += 1
                        else:
                            mismatches += 1
                
                if total > 0:
                    consistency_stats["consistency_matrix"][key]["matches"] = matches
                    consistency_stats["consistency_matrix"][key]["mismatches"] = mismatches
                    consistency_stats["consistency_matrix"][key]["consistency_rate"] = round((matches / total) * 100, 2)
    
    if consistency_stats["consistency_matrix"]:
        total_consistency = sum(
            v["consistency_rate"] for v in consistency_stats["consistency_matrix"].values()
        )
        consistency_stats["overall_consistency"] = round(
            total_consistency / len(consistency_stats["consistency_matrix"]), 2
        )
    
    return consistency_stats


@router.get("/{dataset_id}/review-history")
def get_review_history(
    dataset_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    ds = db.query(Dataset).filter(Dataset.id == dataset_id).first()
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found")
    
    records = db.query(ReviewRecord).filter(
        ReviewRecord.dataset_id == dataset_id
    ).order_by(ReviewRecord.created_at.desc()).all()
    
    history = []
    for record in records:
        history.append({
            "id": record.id,
            "dataset_id": record.dataset_id,
            "data_item_id": record.data_item_id,
            "review_level": record.review_level.value if record.review_level else None,
            "reviewer": record.reviewer,
            "approved": record.approved,
            "reject_reason": record.reject_reason,
            "error_types": record.error_types,
            "review_comments": record.review_comments,
            "created_at": record.created_at.isoformat() if record.created_at else None
        })
    
    return {
        "dataset_id": dataset_id,
        "dataset_name": ds.name,
        "review_history": history,
        "total_records": len(history)
    }


class ReviewAssignmentRequest(BaseModel):
    review_level: str
    reviewer_username: str


class ReviewAssignmentModeUpdate(BaseModel):
    mode: str


class DisputeCreateRequest(BaseModel):
    reason: str


class DisputeResolveRequest(BaseModel):
    resolution: str
    approved: bool


@router.get("/reviewers/available")
def get_available_reviewers(
    review_level: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin)
):
    query = db.query(User).filter(User.is_active == True)
    
    if review_level == "first_review":
        query = query.filter(
            or_(
                User.role == UserRole.first_reviewer,
                User.role == UserRole.admin
            )
        )
    elif review_level == "second_review":
        query = query.filter(
            or_(
                User.role == UserRole.second_reviewer,
                User.role == UserRole.admin
            )
        )
    elif review_level == "final_review":
        query = query.filter(User.role == UserRole.admin)
    else:
        query = query.filter(
            or_(
                User.role == UserRole.first_reviewer,
                User.role == UserRole.second_reviewer,
                User.role == UserRole.admin
            )
        )
    
    users = query.all()
    
    return {
        "reviewers": [
            {
                "id": u.id,
                "username": u.username,
                "role": u.role.value,
                "is_active": u.is_active
            }
            for u in users
        ],
        "total": len(users)
    }


@router.post("/{dataset_id}/set-assignment-mode")
def set_review_assignment_mode(
    dataset_id: int,
    request: ReviewAssignmentModeUpdate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin)
):
    ds = db.query(Dataset).filter(Dataset.id == dataset_id).first()
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found")
    
    try:
        mode = ReviewAssignmentMode(request.mode)
    except ValueError:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid assignment mode: {request.mode}. Valid modes: manual, auto"
        )
    
    ds.review_assignment_mode = mode
    db.commit()
    db.refresh(ds)
    
    return {
        "message": "Review assignment mode updated",
        "dataset_id": dataset_id,
        "assignment_mode": ds.review_assignment_mode.value
    }


@router.post("/{dataset_id}/assign-reviewer")
def assign_reviewer(
    dataset_id: int,
    request: ReviewAssignmentRequest,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin)
):
    ds = db.query(Dataset).filter(Dataset.id == dataset_id).first()
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found")
    
    if ds.status != DatasetStatus.submitted:
        raise HTTPException(status_code=400, detail="Dataset is not submitted for review")
    
    valid_levels = ["first_review", "second_review", "final_review"]
    if request.review_level not in valid_levels:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid review level: {request.review_level}"
        )
    
    reviewer = db.query(User).filter(
        User.username == request.reviewer_username,
        User.is_active == True
    ).first()
    
    if not reviewer:
        raise HTTPException(status_code=404, detail="Reviewer not found")
    
    if request.review_level == "first_review":
        if reviewer.role not in [UserRole.first_reviewer, UserRole.admin]:
            raise HTTPException(
                status_code=400,
                detail=f"User {reviewer.username} is not a first reviewer or admin"
            )
        ds.assigned_first_reviewer = reviewer.username
        
        if not ds.required_review_levels or "first_review" not in ds.required_review_levels:
            if not ds.required_review_levels:
                ds.required_review_levels = ["first_review"]
            elif "first_review" not in ds.required_review_levels:
                ds.required_review_levels = ["first_review"] + ds.required_review_levels
        
        if not ds.current_review_level or ds.current_review_level not in [ReviewLevel.first_review, ReviewLevel.second_review, ReviewLevel.final_review]:
            ds.current_review_level = ReviewLevel.first_review
        
        if ds.review_completed == False and ds.first_review_completed == False:
            ds.current_review_level = ReviewLevel.first_review
            
    elif request.review_level == "second_review":
        if reviewer.role not in [UserRole.second_reviewer, UserRole.admin]:
            raise HTTPException(
                status_code=400,
                detail=f"User {reviewer.username} is not a second reviewer or admin"
            )
        ds.assigned_second_reviewer = reviewer.username
        
        if not ds.required_review_levels:
            ds.required_review_levels = ["first_review", "second_review"]
        elif "second_review" not in ds.required_review_levels:
            ds.required_review_levels = ds.required_review_levels + ["second_review"]
            
    elif request.review_level == "final_review":
        if reviewer.role != UserRole.admin:
            raise HTTPException(
                status_code=400,
                detail=f"User {reviewer.username} is not an admin (required for final review)"
            )
        ds.assigned_final_reviewer = reviewer.username
        
        if not ds.required_review_levels:
            ds.required_review_levels = ["first_review", "second_review", "final_review"]
        elif "final_review" not in ds.required_review_levels:
            ds.required_review_levels = ds.required_review_levels + ["final_review"]
    
    db.commit()
    db.refresh(ds)
    
    return {
        "message": f"Reviewer assigned for {request.review_level}",
        "dataset_id": dataset_id,
        "review_level": request.review_level,
        "assigned_reviewer": reviewer.username
    }


@router.post("/{dataset_id}/auto-assign-reviewers")
def auto_assign_reviewers(
    dataset_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin)
):
    ds = db.query(Dataset).filter(Dataset.id == dataset_id).first()
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found")
    
    if ds.status != DatasetStatus.submitted:
        raise HTTPException(status_code=400, detail="Dataset is not submitted for review")
    
    if not ds.required_review_levels or len(ds.required_review_levels) == 0:
        raise HTTPException(
            status_code=400,
            detail="No review levels configured for this dataset"
        )
    
    assignments = {}
    
    for level in ds.required_review_levels:
        if level == "first_review":
            if ds.assigned_first_reviewer:
                assignments[level] = {
                    "already_assigned": True,
                    "reviewer": ds.assigned_first_reviewer
                }
                continue
            
            first_reviewers = db.query(User).filter(
                or_(
                    User.role == UserRole.first_reviewer,
                    User.role == UserRole.admin
                ),
                User.is_active == True
            ).order_by(User.id).all()
            
            if len(first_reviewers) == 0:
                raise HTTPException(
                    status_code=400,
                    detail="No available first reviewers for auto-assignment"
                )
            
            assigned = first_reviewers[0]
            ds.assigned_first_reviewer = assigned.username
            assignments[level] = {
                "assigned": True,
                "reviewer": assigned.username
            }
        
        elif level == "second_review":
            if ds.assigned_second_reviewer:
                assignments[level] = {
                    "already_assigned": True,
                    "reviewer": ds.assigned_second_reviewer
                }
                continue
            
            second_reviewers = db.query(User).filter(
                or_(
                    User.role == UserRole.second_reviewer,
                    User.role == UserRole.admin
                ),
                User.is_active == True
            ).order_by(User.id).all()
            
            available = [r for r in second_reviewers if r.username != ds.assigned_first_reviewer]
            
            if len(available) == 0:
                raise HTTPException(
                    status_code=400,
                    detail="No available second reviewers for auto-assignment (must be different from first reviewer)"
                )
            
            assigned = available[0]
            ds.assigned_second_reviewer = assigned.username
            assignments[level] = {
                "assigned": True,
                "reviewer": assigned.username
            }
        
        elif level == "final_review":
            if ds.assigned_final_reviewer:
                assignments[level] = {
                    "already_assigned": True,
                    "reviewer": ds.assigned_final_reviewer
                }
                continue
            
            admins = db.query(User).filter(
                User.role == UserRole.admin,
                User.is_active == True
            ).order_by(User.id).all()
            
            available = [
                r for r in admins 
                if r.username not in [ds.assigned_first_reviewer, ds.assigned_second_reviewer]
            ]
            
            if len(available) == 0:
                raise HTTPException(
                    status_code=400,
                    detail="No available admins for final review auto-assignment (must be different from other reviewers)"
                )
            
            assigned = available[0]
            ds.assigned_final_reviewer = assigned.username
            assignments[level] = {
                "assigned": True,
                "reviewer": assigned.username
            }
    
    ds.review_assignment_mode = ReviewAssignmentMode.auto
    db.commit()
    db.refresh(ds)
    
    return {
        "message": "Auto-assignment completed",
        "dataset_id": dataset_id,
        "assignments": assignments,
        "assigned_first_reviewer": ds.assigned_first_reviewer,
        "assigned_second_reviewer": ds.assigned_second_reviewer,
        "assigned_final_reviewer": ds.assigned_final_reviewer
    }


@router.get("/{dataset_id}/disputes")
def get_dataset_disputes(
    dataset_id: int,
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    ds = db.query(Dataset).filter(Dataset.id == dataset_id).first()
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found")
    
    query = db.query(DataItem).filter(
        DataItem.dataset_id == dataset_id,
        DataItem.dispute_status != DisputeStatus.none
    )
    
    if status:
        try:
            dispute_status = DisputeStatus(status)
            query = query.filter(DataItem.dispute_status == dispute_status)
        except ValueError:
            pass
    
    items = query.all()
    
    disputes = []
    for item in items:
        disputes.append({
            "item_id": item.id,
            "dataset_id": item.dataset_id,
            "dispute_status": item.dispute_status.value if item.dispute_status else None,
            "dispute_reason": item.dispute_reason,
            "dispute_escalated_to": item.dispute_escalated_to.value if item.dispute_escalated_to else None,
            "dispute_resolved_by": item.dispute_resolved_by,
            "dispute_resolved_at": item.dispute_resolved_at.isoformat() if item.dispute_resolved_at else None,
            "dispute_resolution": item.dispute_resolution,
            "first_review_status": item.first_review_status.value if item.first_review_status else None,
            "second_review_status": item.second_review_status.value if item.second_review_status else None,
            "final_review_status": item.final_review_status.value if item.final_review_status else None
        })
    
    return {
        "dataset_id": dataset_id,
        "dataset_name": ds.name,
        "total_disputes": len(disputes),
        "disputes": disputes
    }


@router.post("/{dataset_id}/items/{item_id}/raise-dispute")
def raise_dispute(
    dataset_id: int,
    item_id: int,
    request: DisputeCreateRequest,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_reviewer)
):
    ds = db.query(Dataset).filter(Dataset.id == dataset_id).first()
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found")
    
    item = db.query(DataItem).filter(
        DataItem.id == item_id,
        DataItem.dataset_id == dataset_id
    ).first()
    
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    
    if item.dispute_status and item.dispute_status != DisputeStatus.none:
        raise HTTPException(
            status_code=400,
            detail="A dispute is already pending for this item"
        )
    
    current_level = ds.current_review_level
    if current_level:
        level_index = ds.required_review_levels.index(current_level.value) if current_level.value in ds.required_review_levels else -1
        if level_index < len(ds.required_review_levels) - 1:
            next_level = ReviewLevel(ds.required_review_levels[level_index + 1])
            item.dispute_escalated_to = next_level
    
    item.dispute_status = DisputeStatus.pending
    item.dispute_reason = request.reason
    
    if not ds.has_disputes:
        ds.has_disputes = True
    ds.dispute_count = (ds.dispute_count or 0) + 1
    
    db.commit()
    db.refresh(item)
    db.refresh(ds)
    
    return {
        "message": "Dispute raised",
        "item_id": item_id,
        "dataset_id": dataset_id,
        "dispute_status": item.dispute_status.value,
        "dispute_reason": item.dispute_reason,
        "dispute_escalated_to": item.dispute_escalated_to.value if item.dispute_escalated_to else None
    }


@router.post("/{dataset_id}/items/{item_id}/escalate-dispute")
def escalate_dispute(
    dataset_id: int,
    item_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin)
):
    ds = db.query(Dataset).filter(Dataset.id == dataset_id).first()
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found")
    
    item = db.query(DataItem).filter(
        DataItem.id == item_id,
        DataItem.dataset_id == dataset_id
    ).first()
    
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    
    if item.dispute_status != DisputeStatus.pending:
        raise HTTPException(
            status_code=400,
            detail="No pending dispute to escalate"
        )
    
    if item.dispute_escalated_to:
        item.current_review_level = item.dispute_escalated_to
        item.dispute_status = DisputeStatus.escalated
    else:
        item.dispute_status = DisputeStatus.escalated
    
    db.commit()
    db.refresh(item)
    
    return {
        "message": "Dispute escalated",
        "item_id": item_id,
        "dataset_id": dataset_id,
        "dispute_status": item.dispute_status.value,
        "escalated_to": item.current_review_level.value if item.current_review_level else None
    }


@router.post("/{dataset_id}/items/{item_id}/resolve-dispute")
def resolve_dispute(
    dataset_id: int,
    item_id: int,
    request: DisputeResolveRequest,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin)
):
    ds = db.query(Dataset).filter(Dataset.id == dataset_id).first()
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found")
    
    item = db.query(DataItem).filter(
        DataItem.id == item_id,
        DataItem.dataset_id == dataset_id
    ).first()
    
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    
    if item.dispute_status not in [DisputeStatus.pending, DisputeStatus.escalated]:
        raise HTTPException(
            status_code=400,
            detail="No active dispute to resolve"
        )
    
    item.dispute_status = DisputeStatus.resolved
    item.dispute_resolved_by = current_user["username"]
    item.dispute_resolved_at = datetime.utcnow()
    item.dispute_resolution = request.resolution
    
    current_level = ds.current_review_level
    
    if request.approved:
        if current_level == ReviewLevel.first_review:
            item.first_review_status = AnnotationStatus.reviewed
            item.first_reviewer = current_user["username"]
            item.first_reviewed_at = datetime.utcnow()
        elif current_level == ReviewLevel.second_review:
            item.second_review_status = AnnotationStatus.reviewed
            item.second_reviewer = current_user["username"]
            item.second_reviewed_at = datetime.utcnow()
        elif current_level == ReviewLevel.final_review:
            item.final_review_status = AnnotationStatus.reviewed
            item.final_reviewer = current_user["username"]
            item.final_reviewed_at = datetime.utcnow()
    else:
        if current_level == ReviewLevel.first_review:
            item.first_review_status = AnnotationStatus.rejected
            item.first_reviewer = current_user["username"]
            item.first_reviewed_at = datetime.utcnow()
        elif current_level == ReviewLevel.second_review:
            item.second_review_status = AnnotationStatus.rejected
            item.second_reviewer = current_user["username"]
            item.second_reviewed_at = datetime.utcnow()
        elif current_level == ReviewLevel.final_review:
            item.final_review_status = AnnotationStatus.rejected
            item.final_reviewer = current_user["username"]
            item.final_reviewed_at = datetime.utcnow()
    
    remaining_disputes = db.query(DataItem).filter(
        DataItem.dataset_id == dataset_id,
        DataItem.dispute_status.in_([DisputeStatus.pending, DisputeStatus.escalated])
    ).count()
    
    if remaining_disputes == 0:
        ds.has_disputes = False
    
    review_record = ReviewRecord(
        dataset_id=dataset_id,
        data_item_id=item_id,
        review_level=current_level,
        reviewer=current_user["username"],
        approved=request.approved,
        reject_reason=None if request.approved else request.resolution,
        review_comments=f"Dispute resolution: {request.resolution}"
    )
    db.add(review_record)
    
    db.commit()
    db.refresh(item)
    db.refresh(ds)
    
    return {
        "message": "Dispute resolved",
        "item_id": item_id,
        "dataset_id": dataset_id,
        "dispute_status": item.dispute_status.value,
        "resolved_by": item.dispute_resolved_by,
        "resolved_at": item.dispute_resolved_at.isoformat() if item.dispute_resolved_at else None,
        "resolution": item.dispute_resolution,
        "approved": request.approved
    }


@router.get("/my-assigned-reviews")
def get_my_assigned_reviews(
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_reviewer)
):
    username = current_user["username"]
    user_role = current_user["role"]
    
    query = db.query(Dataset).filter(Dataset.status == DatasetStatus.submitted)
    
    if user_role == UserRole.first_reviewer.value:
        query = query.filter(
            Dataset.assigned_first_reviewer == username,
            Dataset.current_review_level == ReviewLevel.first_review
        )
    elif user_role == UserRole.second_reviewer.value:
        query = query.filter(
            Dataset.assigned_second_reviewer == username,
            Dataset.current_review_level == ReviewLevel.second_review
        )
    elif user_role == UserRole.admin.value:
        pass
    elif user_role == UserRole.reviewer.value:
        query = query.filter(
            or_(
                Dataset.assigned_first_reviewer == username,
                Dataset.assigned_second_reviewer == username,
                Dataset.assigned_final_reviewer == username
            )
        )
    
    datasets = query.all()
    
    assigned_reviews = []
    for ds in datasets:
        current_level = ds.current_review_level.value if ds.current_review_level else "first_review"
        
        if user_role == UserRole.admin.value:
            pass
        elif user_role == UserRole.first_reviewer.value:
            if not (ds.assigned_first_reviewer == username and current_level == "first_review"):
                continue
        elif user_role == UserRole.second_reviewer.value:
            if not (ds.assigned_second_reviewer == username and current_level == "second_review"):
                continue
        elif user_role == UserRole.reviewer.value:
            is_assigned = False
            if current_level == "first_review" and ds.assigned_first_reviewer == username:
                is_assigned = True
            elif current_level == "second_review" and ds.assigned_second_reviewer == username:
                is_assigned = True
            elif current_level == "final_review" and ds.assigned_final_reviewer == username:
                is_assigned = True
            if not is_assigned:
                continue
        
        item_count = db.query(func.count(DataItem.id)).filter(
            DataItem.dataset_id == ds.id
        ).scalar() or 0
        
        assigned_reviews.append({
            "dataset_id": ds.id,
            "dataset_name": ds.name,
            "status": ds.status.value,
            "current_review_level": current_level,
            "required_review_levels": ds.required_review_levels,
            "assigned_first_reviewer": ds.assigned_first_reviewer,
            "assigned_second_reviewer": ds.assigned_second_reviewer,
            "assigned_final_reviewer": ds.assigned_final_reviewer,
            "review_assignment_mode": ds.review_assignment_mode.value if ds.review_assignment_mode else None,
            "has_disputes": ds.has_disputes,
            "dispute_count": ds.dispute_count,
            "item_count": item_count,
            "reviewed_count": ds.reviewed_count or 0,
            "approved_count": ds.approved_count or 0,
            "rejected_count": ds.rejected_count or 0,
            "submitted_at": ds.submitted_at.isoformat() if ds.submitted_at else None,
            "project_id": ds.project_id,
            "review_mode": _get_enum_value(ds.review_mode, "quick"),
            "review_completed": ds.review_completed,
            "first_review_completed": ds.first_review_completed,
            "second_review_completed": ds.second_review_completed,
            "final_review_completed": ds.final_review_completed,
            "description": ds.description,
        })
    
    return {
        "username": username,
        "role": user_role,
        "assigned_reviews": assigned_reviews,
        "total": len(assigned_reviews)
    }
