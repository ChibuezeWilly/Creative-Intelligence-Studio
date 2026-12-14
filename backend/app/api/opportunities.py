import uuid

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.opportunity import (
    CreativeOpportunityCreate,
    CreativeOpportunityGenerateRequest,
    CreativeOpportunityOut,
)
from app.services import opportunity_service

router = APIRouter(prefix="/opportunities", tags=["opportunities"])


@router.get("", response_model=list[CreativeOpportunityOut])
def list_opportunities(
    workspace_id: uuid.UUID | None = Query(default=None),
    product_id: uuid.UUID | None = Query(default=None),
    db: Session = Depends(get_db),
):
    return opportunity_service.list_opportunities(db, workspace_id=workspace_id, product_id=product_id)


@router.post("", response_model=CreativeOpportunityOut, status_code=status.HTTP_201_CREATED)
def create_opportunity(payload: CreativeOpportunityCreate, db: Session = Depends(get_db)):
    return opportunity_service.create_opportunity(db, payload)


@router.post("/generate", response_model=list[CreativeOpportunityOut], status_code=status.HTTP_201_CREATED)
def generate_opportunities(
    payload: CreativeOpportunityGenerateRequest,
    db: Session = Depends(get_db),
):
    return opportunity_service.generate_opportunities(db, payload)


@router.get("/{opportunity_id}", response_model=CreativeOpportunityOut)
def get_opportunity(opportunity_id: uuid.UUID, db: Session = Depends(get_db)):
    return opportunity_service.get_opportunity(db, opportunity_id)
