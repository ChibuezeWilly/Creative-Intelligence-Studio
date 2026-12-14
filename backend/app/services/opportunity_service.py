import uuid
from typing import Any

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models import (
    CreativeBrief,
    CreativeOpportunity,
    CreativePerformance,
    Product,
    ResearchInsight,
    ResearchSource,
)
from app.schemas.opportunity import (
    CreativeOpportunityCreate,
    CreativeOpportunityGenerateRequest,
)
from app.services.ai_client import chat_json
from app.services.product_service import get_product
from app.services.workspace_service import get_workspace

ALL_CREATIVE_FORMATS = [
    "ugc_testimonial",
    "mini_drama",
    "animated_storytelling",
    "educational_explainer",
    "problem_solution",
    "product_demonstration",
    "myth_busting",
    "expert_led",
    "founder_story",
    "long_form_vsl",
]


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


def _performance_context(db: Session, workspace_id: uuid.UUID) -> str:
    rows = (
        db.query(CreativePerformance, CreativeBrief)
        .join(CreativeBrief, CreativePerformance.brief_id == CreativeBrief.id)
        .filter(CreativePerformance.workspace_id == workspace_id)
        .all()
    )
    if not rows:
        return "No prior performance metrics recorded yet."

    by_format: dict[str, list[float]] = {}
    for perf, brief in rows:
        if perf.roas is not None:
            by_format.setdefault(brief.creative_format, []).append(perf.roas)
    lines = []
    for fmt, roas_list in sorted(by_format.items(), key=lambda kv: sum(kv[1]) / len(kv[1]), reverse=True):
        avg_roas = sum(roas_list) / len(roas_list)
        lines.append(f"- {fmt}: avg ROAS {avg_roas:.2f}x ({len(roas_list)} tests)")
    return "Prior format performance:\n" + "\n".join(lines) if lines else "Performance records exist without ROAS."


def _fallback_opportunities(
    product: Product,
    insights: list[ResearchInsight],
    sources: list[ResearchSource],
    formats: list[str],
    count: int,
) -> list[dict[str, Any]]:
    chosen_formats = formats or ALL_CREATIVE_FORMATS[:count]
    top_claim = (product.approved_claims or [product.description[:120]])[0]
    audience = product.target_audience or f"Buyers evaluating {product.category or product.name}"
    evidence = [
        {"source_title": ins.title, "excerpt": ins.evidence_excerpt or ins.description[:160]}
        for ins in insights[:2]
    ]
    if not evidence and sources:
        evidence = [
            {
                "source_title": src.title,
                "source_url": src.source_url,
                "excerpt": (src.raw_content or src.title)[:160],
            }
            for src in sources[:2]
        ]

    templates = {
        "ugc_testimonial": ("Real Customer Switch Story", "I finally ditched my old routine after 7 nights with this."),
        "mini_drama": ("The 11 PM Kitchen Counter Debate", "Wait—you're still taking the stuff that makes you groggy?"),
        "animated_storytelling": ("What Actually Happens Inside Your Routine", "Here is why 80% of formulas miss the real bottleneck."),
        "educational_explainer": ("3 Ingredient Truths Nobody Checks on the Label", "Flip the bottle over—two words tell you everything."),
        "problem_solution": ("Wired-at-Night to Rested Morning Fix", "Tired of doing everything right and still feeling worn out?"),
        "product_demonstration": ("60-Second Label & Mix Breakdown", "Watch how clean this dissolves compared to sugary alternatives."),
        "myth_busting": ("Why Popular Fixes Backfire", "Stop blaming your schedule—the issue is what you're taking."),
        "expert_led": ("Formulator Breakdown: Why Dose & Form Matter", "Most products use the cheapest form. Here's the difference."),
        "founder_story": ("Why We Built a Cleaner Alternative", "I couldn't find a formula without hidden fillers, so we made one."),
        "long_form_vsl": ("The Complete Guide to Fixing Your Routine", "If you've tried three different brands with zero results, watch this."),
    }

    items: list[dict[str, Any]] = []
    for idx in range(count):
        fmt = chosen_formats[idx % len(chosen_formats)]
        title_suffix, hook = templates.get(fmt, ("High-Contrast Angle", f"Why {product.name} stands out"))
        items.append(
            {
                "title": f"{product.name}: {title_suffix}",
                "creative_format": fmt,
                "target_audience": audience,
                "angle": f"Grounds {fmt.replace('_', ' ')} in approved claim: {top_claim}",
                "rationale": f"Leverages {len(insights)} research findings and product positioning ({product.positioning or product.category or 'DTC differentiation'}).",
                "opening_hook": hook,
                "testing_hypothesis": f"Testing {fmt.replace('_', ' ')} will lift 3-second thumbstop and hold rate vs baseline static ads.",
                "supporting_evidence": evidence,
                "priority_rank": idx + 1,
            }
        )
    return items


def generate_opportunities(
    db: Session,
    payload: CreativeOpportunityGenerateRequest,
) -> list[CreativeOpportunity]:
    get_workspace(db, payload.workspace_id)
    product = get_product(db, payload.product_id)
    if product.workspace_id != payload.workspace_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Product does not belong to the specified workspace.",
        )

    insights = (
        db.query(ResearchInsight)
        .filter(
            ResearchInsight.workspace_id == payload.workspace_id,
            ResearchInsight.product_id == payload.product_id,
        )
        .order_by(ResearchInsight.created_at.desc())
        .limit(20)
        .all()
    )
    sources = (
        db.query(ResearchSource)
        .filter(
            ResearchSource.workspace_id == payload.workspace_id,
            ResearchSource.product_id == payload.product_id,
        )
        .order_by(ResearchSource.created_at.desc())
        .limit(15)
        .all()
    )

    formats = payload.formats or ALL_CREATIVE_FORMATS
    perf_summary = _performance_context(db, payload.workspace_id)

    insight_summary = [
        {
            "type": ins.insight_type,
            "title": ins.title,
            "description": ins.description,
            "excerpt": ins.evidence_excerpt,
        }
        for ins in insights
    ]
    web_source_summary = [
        {
            "provider": src.metadata_json.get("provider", "manual"),
            "source_type": src.source_type,
            "title": src.title,
            "url": src.source_url,
            "snippet": (src.raw_content or "")[:300],
        }
        for src in sources
    ]

    system_prompt = (
        "You are a Creative Strategist for high-performing DTC video ads. "
        "Generate a ranked set of distinct creative opportunities grounded strictly in the product's approved claims "
        "(NEVER use prohibited claims), research insights, and performance learnings. "
        "Return strict JSON with key 'opportunities' as a list of objects. Each object MUST include: "
        "title, creative_format (one of: " + ", ".join(formats) + "), target_audience, angle, rationale, "
        "opening_hook, testing_hypothesis, supporting_evidence (list of {source_title, excerpt}), priority_rank (1..N)."
    )
    user_prompt = (
        f"Count: {payload.count}\n"
        f"Product: {product.name} ({product.category or 'General'})\n"
        f"Description: {product.description}\n"
        f"Ingredients: {', '.join(product.ingredients or [])}\n"
        f"Approved Claims: {', '.join(product.approved_claims or [])}\n"
        f"Prohibited Claims (DO NOT USE): {', '.join(product.prohibited_claims or [])}\n"
        f"Target Audience: {product.target_audience or 'N/A'}\n"
        f"Brand Voice: {product.brand_voice or 'N/A'}\n"
        f"Positioning: {product.positioning or 'N/A'}\n"
        f"Research Insights: {insight_summary}\n"
        f"Live Web & Manual Research Sources: {web_source_summary}\n"
        f"{perf_summary}\n"
        f"Extra Feedback Notes: {payload.feedback_notes or 'None'}"
    )

    llm_data = chat_json(system_prompt, user_prompt, temperature=0.4)
    raw_items: list[dict[str, Any]]
    if isinstance(llm_data, dict) and isinstance(llm_data.get("opportunities"), list) and llm_data["opportunities"]:
        raw_items = llm_data["opportunities"][: payload.count]
    else:
        raw_items = _fallback_opportunities(product, insights, sources, formats, payload.count)

    created: list[CreativeOpportunity] = []
    for idx, item in enumerate(raw_items):
        fmt = str(item.get("creative_format") or formats[idx % len(formats)]).strip().lower()
        opp = CreativeOpportunity(
            workspace_id=payload.workspace_id,
            product_id=payload.product_id,
            title=str(item.get("title") or f"{product.name} Direction #{idx + 1}")[:300],
            creative_format=fmt[:80],
            target_audience=str(item.get("target_audience") or product.target_audience or "Target Buyers")[:300],
            angle=str(item.get("angle") or product.positioning or product.description[:200]),
            rationale=str(item.get("rationale") or "Grounded in product research insights."),
            opening_hook=str(item.get("opening_hook") or f"Stop scrolling if you use {product.name}."),
            testing_hypothesis=str(item.get("testing_hypothesis") or "Higher thumbstop rate vs control."),
            supporting_evidence=item.get("supporting_evidence") if isinstance(item.get("supporting_evidence"), list) else [],
            priority_rank=int(item.get("priority_rank") or (idx + 1)),
            status="discovered",
        )
        db.add(opp)
        created.append(opp)

    db.commit()
    for opp in created:
        db.refresh(opp)
    return created
