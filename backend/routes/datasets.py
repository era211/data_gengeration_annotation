"""Dataset management routes."""
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime
from typing import Optional
from pydantic import BaseModel
from backend.database import get_db, Project, Dataset, DataItem, AnnotationStatus, DatasetStatus, ReviewMode
from backend.schemas import DatasetCreate, DatasetUpdate, DatasetOut, DataItemCreate, DataItemOut, DataItemAnnotate
from backend.routes.auth import get_current_annotator, get_current_reviewer, get_current_user

router = APIRouter(prefix="/api/datasets", tags=["datasets"])


class ReviewModeUpdate(BaseModel):
    review_mode: str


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
        "status": ds.status.value if ds.status else "draft",
        "submitted_at": ds.submitted_at.isoformat() if ds.submitted_at else None,
        "reviewer": ds.reviewer,
        "reject_reason": ds.reject_reason,
        "review_mode": ds.review_mode.value if ds.review_mode else "quick",
        "review_completed": ds.review_completed,
        "reviewed_count": ds.reviewed_count,
        "approved_count": ds.approved_count,
        "rejected_count": ds.rejected_count,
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
        "status": ds.status.value,
        "review_mode": ds.review_mode.value,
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
