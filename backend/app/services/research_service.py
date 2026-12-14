import uuid
from typing import Any

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models import Product, ResearchDocument, ResearchInsight, ResearchSource
from app.schemas.research import ResearchRunRequest, ResearchRunResponse, ResearchSourceCreate
from app.services.ai_client import chat_json
from app.services.product_service import get_product
from app.services.web_research_service import run_multi_provider_research
from app.services.workspace_service import get_workspace

VALID_INSIGHT_TYPES = {
    "pain_point",
    "hook",
    "positioning",
    "creative_pattern",
    "unexplored_opportunity",
}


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


def get_source(db: Session, source_id: uuid.UUID) -> ResearchSource:
    source = db.query(ResearchSource).filter(ResearchSource.id == source_id).one_or_none()
    if source is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Research source not found.")
    return source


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


def _fallback_extract_insights(
    sources: list[ResearchSource],
    product: Product | None,
) -> list[dict[str, Any]]:
    """Deterministic insight extraction when LLM is unavailable."""
    extracted: list[dict[str, Any]] = []
    type_cycle = [
        "pain_point",
        "hook",
        "positioning",
        "creative_pattern",
        "unexplored_opportunity",
    ]
    for idx, src in enumerate(sources):
        snippet = (src.raw_content or src.title).strip()
        if not snippet:
            continue
        itype = type_cycle[idx % len(type_cycle)]
        product_label = product.name if product else "this product"
        extracted.append(
            {
                "source_id": str(src.id),
                "insight_type": itype,
                "title": f"{src.title[:120]}",
                "description": f"Extracted from {src.source_type} ({src.metadata_json.get('provider', 'manual')}) for {product_label}: {snippet[:260]}",
                "evidence_excerpt": snippet[:280],
                "confidence": 0.72,
                "tags": [src.source_type, str(src.metadata_json.get("provider", "manual"))],
            }
        )
    return extracted


def _extract_insights_with_llm(
    sources: list[ResearchSource],
    product: Product | None,
) -> list[dict[str, Any]]:
    if not sources:
        return []

    source_blocks = [
        {
            "source_id": str(s.id),
            "source_type": s.source_type,
            "title": s.title,
            "source_url": s.source_url,
            "content": (s.raw_content or "")[:1200],
        }
        for s in sources
    ]
    product_context = (
        f"Product: {product.name}\nCategory: {product.category or 'N/A'}\n"
        f"Description: {product.description}\nTarget Audience: {product.target_audience or 'N/A'}\n"
        f"Approved Claims: {', '.join(product.approved_claims or [])}"
        if product
        else "General product research"
    )
    system_prompt = (
        "You are a senior DTC performance marketing researcher. "
        "Extract structured, source-backed insights from the provided research sources. "
        "Return strict JSON with key 'insights' as a list of objects. Each object MUST have: "
        "source_id (exact UUID from input), insight_type (one of: pain_point, hook, positioning, creative_pattern, unexplored_opportunity), "
        "title (short clear headline), description (actionable synthesis), "
        "evidence_excerpt (verbatim or close quote from the source), confidence (0.5 to 0.99), tags (list of short strings). "
        "Aim to cover pain_point, hook, positioning, creative_pattern, and unexplored_opportunity across the sources."
    )
    user_prompt = f"{product_context}\n\nSources:\n{source_blocks}"

    result = chat_json(system_prompt, user_prompt, temperature=0.2)
    if isinstance(result, dict) and isinstance(result.get("insights"), list) and result["insights"]:
        return result["insights"]
    return _fallback_extract_insights(sources, product)


def _persist_extracted_insights(
    db: Session,
    workspace_id: uuid.UUID,
    product_id: uuid.UUID | None,
    sources: list[ResearchSource],
    raw_items: list[dict[str, Any]],
) -> list[ResearchInsight]:
    valid_source_ids = {str(s.id): s.id for s in sources}
    default_source_id = sources[0].id if sources else None
    created: list[ResearchInsight] = []

    for item in raw_items:
        itype = str(item.get("insight_type") or "pain_point").strip().lower()
        if itype not in VALID_INSIGHT_TYPES:
            itype = "pain_point"
        src_key = str(item.get("source_id") or "")
        resolved_source_id = valid_source_ids.get(src_key, default_source_id)
        title = str(item.get("title") or "Research Finding").strip()[:300]
        description = str(item.get("description") or title).strip()
        excerpt = item.get("evidence_excerpt")
        confidence = item.get("confidence")
        tags = item.get("tags") if isinstance(item.get("tags"), list) else []

        insight = ResearchInsight(
            workspace_id=workspace_id,
            product_id=product_id,
            source_id=resolved_source_id,
            insight_type=itype,
            title=title,
            description=description,
            evidence_excerpt=str(excerpt)[:600] if excerpt else None,
            confidence=float(confidence) if isinstance(confidence, (int, float)) else 0.78,
            tags=[str(t) for t in tags[:6]],
        )
        db.add(insight)
        created.append(insight)

    db.flush()
    return created


def extract_insights_for_source(db: Session, source_id: uuid.UUID) -> list[ResearchInsight]:
    source = get_source(db, source_id)
    product = get_product(db, source.product_id) if source.product_id else None
    raw_items = _extract_insights_with_llm([source], product)
    created = _persist_extracted_insights(
        db,
        workspace_id=source.workspace_id,
        product_id=source.product_id,
        sources=[source],
        raw_items=raw_items,
    )
    source.status = "analyzed"
    db.commit()
    for item in created:
        db.refresh(item)
    return created


def run_research(db: Session, payload: ResearchRunRequest) -> ResearchRunResponse:
    get_workspace(db, payload.workspace_id)
    product = get_product(db, payload.product_id)
    if product.workspace_id != payload.workspace_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Product does not belong to the specified workspace.",
        )

    query = (
        payload.query.strip()
        if payload.query and payload.query.strip()
        else f"{product.name} {product.category or ''} customer reviews competitor ads pain points".strip()
    )

    raw_results, provider_status = run_multi_provider_research(
        query=query,
        providers=payload.providers,
        max_results_per_provider=payload.max_results_per_provider,
    )

    created_sources: list[ResearchSource] = []
    for item in raw_results:
        source = ResearchSource(
            workspace_id=payload.workspace_id,
            product_id=payload.product_id,
            source_type=item["source_type"],
            title=item["title"],
            source_url=item.get("source_url"),
            raw_content=item.get("raw_content"),
            status="ingested",
            metadata_json=item.get("metadata_json") or {},
        )
        db.add(source)
        db.flush()

        if source.raw_content:
            db.add(
                ResearchDocument(
                    workspace_id=payload.workspace_id,
                    source_id=source.id,
                    normalized_text=source.raw_content.strip(),
                    summary=source.raw_content.strip()[:280],
                    chunk_index=0,
                    metadata_json={
                        "source_type": source.source_type,
                        "title": source.title,
                        "provider": source.metadata_json.get("provider"),
                    },
                )
            )
        created_sources.append(source)

    created_insights: list[ResearchInsight] = []
    if created_sources:
        raw_insights = _extract_insights_with_llm(created_sources, product)
        created_insights = _persist_extracted_insights(
            db,
            workspace_id=payload.workspace_id,
            product_id=payload.product_id,
            sources=created_sources,
            raw_items=raw_insights,
        )
        for src in created_sources:
            src.status = "analyzed"

    db.commit()
    for src in created_sources:
        db.refresh(src)
    for ins in created_insights:
        db.refresh(ins)

    return ResearchRunResponse(
        query=query,
        sources_created=len(created_sources),
        insights_created=len(created_insights),
        provider_status=provider_status,
        sources=created_sources,
        insights=created_insights,
    )
