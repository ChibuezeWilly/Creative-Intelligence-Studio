import uuid

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models import CreativeBrief, CreativePerformance, CreativeReview, CreativeVariation, Product
from app.schemas.creative import CreativeBriefCreate, CreativeBriefUpdate
from app.services.opportunity_service import get_opportunity
from app.services.product_service import get_product
from app.services.workspace_service import get_workspace


def evaluate_claim_compliance(script: str, hooks: list[str], product: Product) -> list[str]:
    """Deterministic check flagging prohibited or risky supplement claims for human review."""
    combined = " ".join([script, *hooks]).lower()
    flags: list[str] = []
    for prohibited in product.prohibited_claims or []:
        term = prohibited.strip().lower()
        if term and term in combined:
            flags.append(f"Contains prohibited claim term: '{prohibited}'")
    for risky_term in ("cure", "treat", "prevent disease", "clinically proven to heal"):
        if risky_term in combined:
            flags.append(f"Medical/disease claim requires compliance review: '{risky_term}'")
    return flags


def list_briefs(
    db: Session,
    workspace_id: uuid.UUID | None = None,
    product_id: uuid.UUID | None = None,
) -> list[CreativeBrief]:
    query = db.query(CreativeBrief)
    if workspace_id is not None:
        query = query.filter(CreativeBrief.workspace_id == workspace_id)
    if product_id is not None:
        query = query.filter(CreativeBrief.product_id == product_id)
    return query.order_by(CreativeBrief.created_at.desc()).all()


def get_brief(db: Session, brief_id: uuid.UUID) -> CreativeBrief:
    brief = db.query(CreativeBrief).filter(CreativeBrief.id == brief_id).one_or_none()
    if brief is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Creative brief not found.")
    return brief


def create_brief(db: Session, payload: CreativeBriefCreate) -> CreativeBrief:
    get_workspace(db, payload.workspace_id)
    product = get_product(db, payload.product_id)
    if product.workspace_id != payload.workspace_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Product does not belong to the specified workspace.",
        )
    if payload.opportunity_id is not None:
        opportunity = get_opportunity(db, payload.opportunity_id)
        if opportunity.workspace_id != payload.workspace_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Opportunity does not belong to the specified workspace.",
            )

    compliance_flags = evaluate_claim_compliance(payload.script, payload.hooks, product)
    brief = CreativeBrief(**payload.model_dump(), compliance_flags=compliance_flags)
    db.add(brief)
    db.commit()
    db.refresh(brief)
    return brief


def update_brief(db: Session, brief_id: uuid.UUID, payload: CreativeBriefUpdate) -> CreativeBrief:
    brief = get_brief(db, brief_id)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(brief, field, value)
    product = get_product(db, brief.product_id)
    brief.compliance_flags = evaluate_claim_compliance(brief.script, brief.hooks or [], product)
    db.commit()
    db.refresh(brief)
    return brief


def list_variations(db: Session, brief_id: uuid.UUID) -> list[CreativeVariation]:
    get_brief(db, brief_id)
    return (
        db.query(CreativeVariation)
        .filter(CreativeVariation.brief_id == brief_id)
        .order_by(CreativeVariation.created_at.asc())
        .all()
    )


def list_reviews(db: Session, brief_id: uuid.UUID) -> list[CreativeReview]:
    get_brief(db, brief_id)
    return (
        db.query(CreativeReview)
        .filter(CreativeReview.brief_id == brief_id)
        .order_by(CreativeReview.created_at.desc())
        .all()
    )


def list_performance(db: Session, workspace_id: uuid.UUID | None = None) -> list[CreativePerformance]:
    query = db.query(CreativePerformance)
    if workspace_id is not None:
        query = query.filter(CreativePerformance.workspace_id == workspace_id)
    return query.order_by(CreativePerformance.created_at.desc()).all()
