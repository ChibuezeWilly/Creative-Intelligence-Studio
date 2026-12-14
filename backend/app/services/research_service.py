import uuid

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models import ResearchDocument, ResearchInsight, ResearchSource
from app.schemas.research import ResearchSourceCreate
from app.services.product_service import get_product
from app.services.workspace_service import get_workspace


def list_sources(
    db: Session,
    workspace_id: uuid.UUID | None = None,
    product_id: uuid.UUID | None = None,
) -> list[ResearchSource]:
    query = db.query(ResearchSource)
    if workspace_id is not None:
        query = query.filter(ResearchSource.workspace_id == workspace_id)
    if product_id is not None:
        query = query.filter(ResearchSource.product_id == product_id)
    return query.order_by(ResearchSource.created_at.desc()).all()


def create_source(db: Session, payload: ResearchSourceCreate) -> ResearchSource:
    get_workspace(db, payload.workspace_id)
    if payload.product_id is not None:
        product = get_product(db, payload.product_id)
        if product.workspace_id != payload.workspace_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Product does not belong to the specified workspace.",
            )

    source = ResearchSource(
        workspace_id=payload.workspace_id,
        product_id=payload.product_id,
        source_type=payload.source_type,
        title=payload.title.strip(),
        source_url=payload.source_url,
        raw_content=payload.raw_content,
        status="ingested" if payload.raw_content else "pending",
        metadata_json=payload.metadata_json,
    )
    db.add(source)
    db.flush()

    if payload.raw_content:
        document = ResearchDocument(
            workspace_id=payload.workspace_id,
            source_id=source.id,
            normalized_text=payload.raw_content.strip(),
            summary=payload.raw_content.strip()[:280],
            chunk_index=0,
            metadata_json={"source_type": payload.source_type, "title": payload.title},
        )
        db.add(document)

    db.commit()
    db.refresh(source)
    return source


def list_documents(db: Session, workspace_id: uuid.UUID | None = None) -> list[ResearchDocument]:
    query = db.query(ResearchDocument)
    if workspace_id is not None:
        query = query.filter(ResearchDocument.workspace_id == workspace_id)
    return query.order_by(ResearchDocument.created_at.desc()).all()


def list_insights(
    db: Session,
    workspace_id: uuid.UUID | None = None,
    product_id: uuid.UUID | None = None,
) -> list[ResearchInsight]:
    query = db.query(ResearchInsight)
    if workspace_id is not None:
        query = query.filter(ResearchInsight.workspace_id == workspace_id)
    if product_id is not None:
        query = query.filter(ResearchInsight.product_id == product_id)
    return query.order_by(ResearchInsight.created_at.desc()).all()
