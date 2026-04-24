"""Dataset management routes."""
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel
from backend.database import get_db, Project, Dataset, DataItem, AnnotationStatus, DatasetStatus, ReviewMode, ReviewLevel, ReviewRecord, ErrorType, ERROR_TYPE_LABELS
from backend.schemas import DatasetCreate, DatasetUpdate, DatasetOut, DataItemCreate, DataItemOut, DataItemAnnotate
from backend.routes.auth import get_current_annotator, get_current_reviewer, get_current_user, can_review_level

router = APIRouter(prefix="/api/datasets", tags=["datasets"])


class ReviewModeUpdate(BaseModel):
    review_mode: str


class ReviewLevelUpdate(BaseModel):
    review_level: str


class MultiLevelReviewRequest(BaseModel):
    approved: bool
    reject_reason: Optional[str] = None
    error_types: Optional[List[str]] = None
    review_comments: Optional[str] = None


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
    
    def _get_enum_value(enum_value, default):
        if enum_value is None:
            return default
        if hasattr(enum_value, 'value'):
            return enum_value.value
        return str(enum_value)
    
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
    db: Session = Depends(get_db)
):
    query = db.query(Dataset)
    if status:
        try:
            dataset_status = DatasetStatus(status)
            query = query.filter(Dataset.status == dataset_status)
        except ValueError:
            pass
    datasets = query.order_by(Dataset.updated_at.desc()).all()
    return [_dataset_out(ds, db) for ds in datasets]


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
):
    ds = db.query(Dataset).filter(Dataset.id == dataset_id).first()
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found")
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
    
    return {
        "dataset_id": dataset_id,
        "dataset_name": ds.name,
        "status": ds.status.value if ds.status else "draft",
        "review_mode": ds.review_mode.value if ds.review_mode else "quick",
        "review_completed": ds.review_completed,
        "total_items": total_items,
        "reviewed_count": ds.reviewed_count,
        "approved_count": ds.approved_count,
        "rejected_count": ds.rejected_count,
        "pending_review": total_items - ds.reviewed_count,
        "review_progress_pct": round((ds.reviewed_count / total_items * 100) if total_items > 0 else 0, 2)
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
    
    items = db.query(DataItem).filter(DataItem.dataset_id == dataset_id).all()
    
    review_record = ReviewRecord(
        dataset_id=dataset_id,
        review_level=current_level,
        reviewer=current_user["username"],
        approved=request.approved,
        reject_reason=request.reject_reason,
        error_types=request.error_types,
        review_comments=request.review_comments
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
    
    if request.approved:
        if review_level_index < len(ds.required_review_levels) - 1:
            next_level = ReviewLevel(ds.required_review_levels[review_level_index + 1])
            ds.current_review_level = next_level
            
            for item in items:
                if item.status in [AnnotationStatus.annotated, AnnotationStatus.submitted]:
                    if current_level == ReviewLevel.first_review:
                        item.first_review_status = AnnotationStatus.reviewed
                        item.first_reviewer = current_user["username"]
                        item.first_reviewed_at = datetime.utcnow()
                    elif current_level == ReviewLevel.second_review:
                        item.second_review_status = AnnotationStatus.reviewed
                        item.second_reviewer = current_user["username"]
                        item.second_reviewed_at = datetime.utcnow()
                    item.current_review_level = next_level
            
            db.commit()
            return {
                "message": f"Quick review approved at {current_level.value}, moving to {next_level.value}",
                "status": ds.status.value,
                "current_review_level": ds.current_review_level.value,
                "review_level": current_level.value,
                "approved": request.approved
            }
        else:
            ds.status = DatasetStatus.reviewed
            ds.review_completed = True
            ds.reviewer = current_user["username"]
            ds.reviewed_at = datetime.utcnow()
            
            for item in items:
                if item.status in [AnnotationStatus.annotated, AnnotationStatus.submitted]:
                    if current_level == ReviewLevel.first_review:
                        item.first_review_status = AnnotationStatus.reviewed
                    elif current_level == ReviewLevel.second_review:
                        item.second_review_status = AnnotationStatus.reviewed
                    elif current_level == ReviewLevel.final_review:
                        item.final_review_status = AnnotationStatus.reviewed
                    item.status = AnnotationStatus.reviewed
                    item.reviewer = current_user["username"]
                    item.reviewed_at = datetime.utcnow()
            
            ds.reviewed_count = len(items)
            ds.approved_count = len(items)
            ds.rejected_count = 0
    else:
        ds.status = DatasetStatus.rejected
        ds.review_completed = True
        ds.reviewer = current_user["username"]
        ds.reviewed_at = datetime.utcnow()
        ds.reject_reason = request.reject_reason or "Rejected by reviewer"
        
        for item in items:
            if item.status in [AnnotationStatus.annotated, AnnotationStatus.submitted]:
                if current_level == ReviewLevel.first_review:
                    item.first_review_status = AnnotationStatus.rejected
                    item.first_review_comment = request.reject_reason
                    item.first_reviewer = current_user["username"]
                    item.first_reviewed_at = datetime.utcnow()
                    item.error_types = request.error_types
                elif current_level == ReviewLevel.second_review:
                    item.second_review_status = AnnotationStatus.rejected
                    item.second_review_comment = request.reject_reason
                    item.second_reviewer = current_user["username"]
                    item.second_reviewed_at = datetime.utcnow()
                    item.error_types = request.error_types
                elif current_level == ReviewLevel.final_review:
                    item.final_review_status = AnnotationStatus.rejected
                    item.final_review_comment = request.reject_reason
                    item.final_reviewer = current_user["username"]
                    item.final_reviewed_at = datetime.utcnow()
                    item.error_types = request.error_types
                item.status = AnnotationStatus.annotated
    
    db.commit()
    db.refresh(ds)
    
    return {
        "message": f"Quick review completed at {current_level.value}",
        "status": ds.status.value,
        "current_review_level": ds.current_review_level.value,
        "review_level": current_level.value,
        "approved": request.approved,
        "review_completed": ds.review_completed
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
    
    if current_level == ReviewLevel.first_review:
        item.first_review_status = AnnotationStatus.reviewed if request.approved else AnnotationStatus.rejected
        item.first_reviewer = current_user["username"]
        item.first_reviewed_at = datetime.utcnow()
        item.first_review_comment = request.reject_reason
    elif current_level == ReviewLevel.second_review:
        item.second_review_status = AnnotationStatus.reviewed if request.approved else AnnotationStatus.rejected
        item.second_reviewer = current_user["username"]
        item.second_reviewed_at = datetime.utcnow()
        item.second_review_comment = request.reject_reason
    elif current_level == ReviewLevel.final_review:
        item.final_review_status = AnnotationStatus.reviewed if request.approved else AnnotationStatus.rejected
        item.final_reviewer = current_user["username"]
        item.final_reviewed_at = datetime.utcnow()
        item.final_review_comment = request.reject_reason
    
    if request.error_types:
        item.error_types = request.error_types
    
    db.commit()
    
    return {
        "item_id": item_id,
        "review_level": current_level.value,
        "approved": request.approved,
        "status": "reviewed" if request.approved else "rejected"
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
    
    items = db.query(DataItem).filter(DataItem.dataset_id == dataset_id).all()
    
    level_status_field = f"{current_level.value}_status"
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
    
    if reviewed_count < len(items):
        raise HTTPException(
            status_code=400,
            detail=f"Cannot complete review: only {reviewed_count}/{len(items)} items have been reviewed at {current_level.value}"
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
        
        for item in items:
            if current_level == ReviewLevel.first_review and item.first_review_status == AnnotationStatus.rejected:
                item.status = AnnotationStatus.annotated
            elif current_level == ReviewLevel.second_review and item.second_review_status == AnnotationStatus.rejected:
                item.status = AnnotationStatus.annotated
            elif current_level == ReviewLevel.final_review and item.final_review_status == AnnotationStatus.rejected:
                item.status = AnnotationStatus.annotated
    elif review_level_index < len(ds.required_review_levels) - 1:
        next_level = ReviewLevel(ds.required_review_levels[review_level_index + 1])
        ds.current_review_level = next_level
        
        for item in items:
            item.current_review_level = next_level
    else:
        ds.status = DatasetStatus.reviewed
        ds.review_completed = True
        ds.reviewer = current_user["username"]
        ds.reviewed_at = datetime.utcnow()
        
        for item in items:
            item.status = AnnotationStatus.reviewed
            item.reviewer = current_user["username"]
            item.reviewed_at = datetime.utcnow()
    
    db.commit()
    db.refresh(ds)
    
    return {
        "message": f"Multi-level review completed at {current_level.value}",
        "status": ds.status.value,
        "current_review_level": ds.current_review_level.value,
        "review_completed": ds.review_completed,
        "total_items": len(items),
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
