import uuid

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models import CreativeOpportunity
from app.schemas.opportunity import CreativeOpportunityCreate
from app.services.product_service import get_product
from app.services.workspace_service import get_workspace


def list_opportunities(
    db: Session,
    workspace_id: uuid.UUID | None = None,
    product_id: uuid.UUID | None = None,
) -> list[CreativeOpportunity]:
    query = db.query(CreativeOpportunity)
    if workspace_id is not None:
        query = query.filter(CreativeOpportunity.workspace_id == workspace_id)
    if product_id is not None:
        query = query.filter(CreativeOpportunity.product_id == product_id)
    return query.order_by(CreativeOpportunity.priority_rank.asc(), CreativeOpportunity.created_at.desc()).all()


def get_opportunity(db: Session, opportunity_id: uuid.UUID) -> CreativeOpportunity:
    item = db.query(CreativeOpportunity).filter(CreativeOpportunity.id == opportunity_id).one_or_none()
    if item is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Creative opportunity not found.")
    return item


def create_opportunity(db: Session, payload: CreativeOpportunityCreate) -> CreativeOpportunity:
    get_workspace(db, payload.workspace_id)
    product = get_product(db, payload.product_id)
    if product.workspace_id != payload.workspace_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Product does not belong to the specified workspace.",
        )

    item = CreativeOpportunity(**payload.model_dump())
    db.add(item)
    db.commit()
    db.refresh(item)
    return item
