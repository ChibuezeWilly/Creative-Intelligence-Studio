import uuid

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.creative import (
    CreativeBriefCreate,
    CreativeBriefOut,
    CreativeBriefUpdate,
    CreativePerformanceOut,
    CreativeReviewOut,
    CreativeVariationOut,
)
from app.services import brief_service

router = APIRouter(prefix="/briefs", tags=["briefs"])


@router.get("", response_model=list[CreativeBriefOut])
def list_briefs(
    workspace_id: uuid.UUID | None = Query(default=None),
    product_id: uuid.UUID | None = Query(default=None),
    db: Session = Depends(get_db),
):
    return brief_service.list_briefs(db, workspace_id=workspace_id, product_id=product_id)


@router.post("", response_model=CreativeBriefOut, status_code=status.HTTP_201_CREATED)
def create_brief(payload: CreativeBriefCreate, db: Session = Depends(get_db)):
    return brief_service.create_brief(db, payload)


@router.get("/performance", response_model=list[CreativePerformanceOut])
def list_performance(
    workspace_id: uuid.UUID | None = Query(default=None),
    db: Session = Depends(get_db),
):
    return brief_service.list_performance(db, workspace_id=workspace_id)


@router.get("/{brief_id}", response_model=CreativeBriefOut)
def get_brief(brief_id: uuid.UUID, db: Session = Depends(get_db)):
    return brief_service.get_brief(db, brief_id)


@router.patch("/{brief_id}", response_model=CreativeBriefOut)
def update_brief(brief_id: uuid.UUID, payload: CreativeBriefUpdate, db: Session = Depends(get_db)):
    return brief_service.update_brief(db, brief_id, payload)


@router.get("/{brief_id}/variations", response_model=list[CreativeVariationOut])
def list_variations(brief_id: uuid.UUID, db: Session = Depends(get_db)):
    return brief_service.list_variations(db, brief_id)


@router.get("/{brief_id}/reviews", response_model=list[CreativeReviewOut])
def list_reviews(brief_id: uuid.UUID, db: Session = Depends(get_db)):
    return brief_service.list_reviews(db, brief_id)
