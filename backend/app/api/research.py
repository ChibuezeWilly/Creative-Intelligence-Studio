import uuid

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.research import (
    ResearchDocumentOut,
    ResearchInsightOut,
    ResearchRunRequest,
    ResearchRunResponse,
    ResearchSourceCreate,
    ResearchSourceOut,
)
from app.services import research_service

router = APIRouter(prefix="/research", tags=["research"])


@router.get("/sources", response_model=list[ResearchSourceOut])
def list_sources(
    workspace_id: uuid.UUID | None = Query(default=None),
    product_id: uuid.UUID | None = Query(default=None),
    db: Session = Depends(get_db),
):
    return research_service.list_sources(db, workspace_id=workspace_id, product_id=product_id)


@router.post("/sources", response_model=ResearchSourceOut, status_code=status.HTTP_201_CREATED)
def create_source(payload: ResearchSourceCreate, db: Session = Depends(get_db)):
    return research_service.create_source(db, payload)


@router.get("/documents", response_model=list[ResearchDocumentOut])
def list_documents(
    workspace_id: uuid.UUID | None = Query(default=None),
    db: Session = Depends(get_db),
):
    return research_service.list_documents(db, workspace_id=workspace_id)


@router.get("/insights", response_model=list[ResearchInsightOut])
def list_insights(
    workspace_id: uuid.UUID | None = Query(default=None),
    product_id: uuid.UUID | None = Query(default=None),
    db: Session = Depends(get_db),
):
    return research_service.list_insights(db, workspace_id=workspace_id, product_id=product_id)


@router.post("/run", response_model=ResearchRunResponse, status_code=status.HTTP_201_CREATED)
def run_research(payload: ResearchRunRequest, db: Session = Depends(get_db)):
    return research_service.run_research(db, payload)


@router.post("/sources/{source_id}/extract", response_model=list[ResearchInsightOut])
def extract_source_insights(source_id: uuid.UUID, db: Session = Depends(get_db)):
    return research_service.extract_insights_for_source(db, source_id)
