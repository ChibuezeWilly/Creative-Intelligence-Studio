import csv
import io
import uuid
from typing import Any

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models import (
    CreativeBrief,
    CreativeOpportunity,
    CreativePerformance,
    CreativeReview,
    CreativeVariation,
    Product,
)
from app.schemas.creative import (
    CreativeBriefApproveRequest,
    CreativeBriefCreate,
    CreativeBriefGenerateRequest,
    CreativeBriefUpdate,
    CreativeFormatComparison,
    CreativePerformanceCreate,
    CreativePerformanceCsvImport,
    CreativePerformanceSummaryOut,
    CreativeVariationUpdate,
)
from app.services.ai_client import chat_json
from app.services.opportunity_service import get_opportunity
from app.services.product_service import get_product
from app.services.workspace_service import get_workspace


def evaluate_claim_compliance(script: str, hooks: list[str], product: Product) -> list[str]:
    """Check script and hooks against the product's configured prohibited claims."""
    combined = " ".join([script, *hooks]).lower()
    flags: list[str] = []
    for prohibited in product.prohibited_claims or []:
        term = prohibited.strip().lower()
        if term and term in combined:
            flags.append(f"Contains prohibited claim term: '{prohibited}'")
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


def _fallback_studio_payload(
    product: Product,
    opportunity: CreativeOpportunity | None,
    creative_format: str,
    target_platform: str,
) -> dict[str, Any]:
    claim = (product.approved_claims or [product.description[:120]])[0]
    hook_main = (
        opportunity.opening_hook
        if opportunity
        else f"Why most people miss what matters in {product.category or product.name}"
    )
    title = (
        opportunity.title
        if opportunity
        else f"{product.name} — {creative_format.replace('_', ' ').title()}"
    )
    return {
        "title": title[:300],
        "hooks": [
            hook_main,
            f"Stop buying {product.category or 'products'} until you check this one detail.",
            f"We switched to {product.name} for 14 days—here is what changed.",
        ],
        "script": (
            f"[0-3s HOOK] {hook_main}\n"
            f"[3-10s PROBLEM] Most options rely on shortcuts or heavy fillers that leave you disappointed.\n"
            f"[10-20s SOLUTION] {product.name} is formulated to deliver: {claim}.\n"
            f"[20-26s PROOF] Key ingredients: {', '.join(product.ingredients[:3]) or 'clean, verified formula'}.\n"
            f"[26-30s CTA] Try {product.name} today and feel the difference."
        ),
        "storyboard": [
            {
                "scene": 1,
                "duration": "0-3s",
                "visual": f"Tight handheld close-up holding {product.name} in natural lighting.",
                "overlay": hook_main[:70],
            },
            {
                "scene": 2,
                "duration": "3-10s",
                "visual": "Split-screen or quick cut showing common frustration with alternatives.",
                "overlay": "Why standard options fall short",
            },
            {
                "scene": 3,
                "duration": "10-22s",
                "visual": "Product texture/label macro shot highlighting verified ingredients.",
                "overlay": claim[:70],
            },
            {
                "scene": 4,
                "duration": "22-30s",
                "visual": "Clean end-card with product bottle, rating badge, and CTA.",
                "overlay": f"Shop {product.name}",
            },
        ],
        "voiceover": (
            f"{hook_main} Most people don't realize the formula makes all the difference. "
            f"{product.name} {claim.lower()}. Tap below to try it."
        ),
        "on_screen_text": [
            hook_main[:60],
            claim[:60],
            f"Try {product.name}",
        ],
        "visual_direction": (
            f"Natural, high-contrast {target_platform} 9:16 framing; crisp captions at eye level; "
            f"tone aligned with brand voice: {product.brand_voice or 'clear and authentic'}."
        ),
        "cta": f"Shop {product.name} Now",
        "variations": [
            {
                "label": "Variation A — Direct Question Hook",
                "hook": f"Still settling for {product.category or 'results'} that leave you frustrated?",
                "script": f"Open with direct-to-camera question, show {product.name} label, highlight: {claim}.",
                "on_screen_text": ["Ask yourself this", claim[:55]],
                "cta": f"Try {product.name}",
            },
            {
                "label": "Variation B — Ingredient Transparency",
                "hook": f"Flip your label over. Here is what {product.name} does differently.",
                "script": f"Macro shot of ingredient panel ({', '.join(product.ingredients[:2]) or 'clean formula'}), close with approved benefit.",
                "on_screen_text": ["Check the label", "Clean formulation"],
                "cta": "Learn More & Order",
            },
        ],
    }


def _generate_studio_content(
    product: Product,
    opportunity: CreativeOpportunity | None,
    creative_format: str,
    target_platform: str,
    notes: str | None = None,
) -> dict[str, Any]:
    system_prompt = (
        "You are an expert DTC Creative Director. Generate a complete production-ready ad brief and variations. "
        "Use only the approved claims provided. Do not make medical, disease-related, or guaranteed outcome claims. "
        "Never repeat, quote, negate, or discuss prohibited claim wording; avoid mentioning prohibited topics in the ad. "
        "Return strict JSON with keys: "
        "title (str), hooks (list of 3-5 str), script (str), "
        "storyboard (list of 4 objects with scene:int, duration:str, visual:str, overlay:str), "
        "voiceover (str), on_screen_text (list of str), visual_direction (str), cta (str), "
        "variations (list of 2 objects with label:str, hook:str, script:str, on_screen_text:list[str], cta:str)."
    )
    opp_text = (
        f"Opportunity: {opportunity.title}\nAngle: {opportunity.angle}\n"
        f"Opening Hook: {opportunity.opening_hook}\nAudience: {opportunity.target_audience}\n"
        f"Hypothesis: {opportunity.testing_hypothesis}"
        if opportunity
        else "No specific opportunity linked; use product positioning."
    )
    user_prompt = (
        f"Format: {creative_format}\nPlatform: {target_platform}\n"
        f"Product: {product.name} ({product.category or 'General'})\n"
        f"Description: {product.description}\n"
        f"Ingredients: {', '.join(product.ingredients or [])}\n"
        f"Approved Claims: {', '.join(product.approved_claims or [])}\n"
        f"Brand Voice: {product.brand_voice or 'Clear, practical'}\n"
        f"{opp_text}\n"
        f"Notes: {notes or 'None'}"
    )
    data = chat_json(system_prompt, user_prompt, temperature=0.45)
    if isinstance(data, dict) and data.get("script") and data.get("hooks"):
        return data
    return _fallback_studio_payload(product, opportunity, creative_format, target_platform)


def generate_brief(db: Session, payload: CreativeBriefGenerateRequest) -> CreativeBrief:
    get_workspace(db, payload.workspace_id)
    product = get_product(db, payload.product_id)
    if product.workspace_id != payload.workspace_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Product does not belong to the specified workspace.",
        )

    opportunity: CreativeOpportunity | None = None
    creative_format = payload.creative_format
    if payload.opportunity_id is not None:
        opportunity = get_opportunity(db, payload.opportunity_id)
        if opportunity.workspace_id != payload.workspace_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Opportunity does not belong to the specified workspace.",
            )
        creative_format = opportunity.creative_format or creative_format

    generated = _generate_studio_content(
        product, opportunity, creative_format, payload.target_platform, payload.notes
    )
    hooks = [str(h) for h in (generated.get("hooks") or [])]
    script = str(generated.get("script") or "")
    compliance_flags = evaluate_claim_compliance(script, hooks, product)

    brief = CreativeBrief(
        workspace_id=payload.workspace_id,
        product_id=payload.product_id,
        opportunity_id=payload.opportunity_id,
        title=str(generated.get("title") or f"{product.name} Brief")[:300],
        creative_format=creative_format[:80],
        target_platform=payload.target_platform[:64],
        hooks=hooks,
        script=script,
        storyboard=generated.get("storyboard") if isinstance(generated.get("storyboard"), list) else [],
        voiceover=generated.get("voiceover"),
        on_screen_text=[str(t) for t in (generated.get("on_screen_text") or [])],
        visual_direction=generated.get("visual_direction"),
        cta=str(generated.get("cta") or "")[:300] or None,
        compliance_flags=compliance_flags,
        status="draft",
    )
    db.add(brief)
    db.flush()

    for var in generated.get("variations") or []:
        if not isinstance(var, dict):
            continue
        db.add(
            CreativeVariation(
                workspace_id=payload.workspace_id,
                brief_id=brief.id,
                label=str(var.get("label") or "Alternative Variation")[:120],
                hook=str(var.get("hook") or hooks[0] if hooks else ""),
                script=str(var.get("script") or script),
                on_screen_text=[str(t) for t in (var.get("on_screen_text") or [])],
                cta=str(var.get("cta") or brief.cta or "")[:300] or None,
                status="draft",
            )
        )

    if opportunity is not None:
        opportunity.status = "in_studio"

    db.commit()
    db.refresh(brief)
    return brief


def regenerate_brief(
    db: Session, brief_id: uuid.UUID, notes: str | None = None
) -> CreativeBrief:
    brief = get_brief(db, brief_id)
    product = get_product(db, brief.product_id)
    opportunity = get_opportunity(db, brief.opportunity_id) if brief.opportunity_id else None

    generated = _generate_studio_content(
        product, opportunity, brief.creative_format, brief.target_platform, notes
    )
    brief.hooks = [str(h) for h in (generated.get("hooks") or brief.hooks)]
    brief.script = str(generated.get("script") or brief.script)
    brief.storyboard = (
        generated.get("storyboard")
        if isinstance(generated.get("storyboard"), list)
        else brief.storyboard
    )
    brief.voiceover = generated.get("voiceover") or brief.voiceover
    brief.on_screen_text = [str(t) for t in (generated.get("on_screen_text") or brief.on_screen_text)]
    brief.visual_direction = generated.get("visual_direction") or brief.visual_direction
    brief.cta = str(generated.get("cta") or brief.cta or "")[:300] or None
    brief.compliance_flags = evaluate_claim_compliance(brief.script, brief.hooks, product)
    brief.status = "draft"

    db.query(CreativeVariation).filter(CreativeVariation.brief_id == brief.id).delete()
    for var in generated.get("variations") or []:
        if not isinstance(var, dict):
            continue
        db.add(
            CreativeVariation(
                workspace_id=brief.workspace_id,
                brief_id=brief.id,
                label=str(var.get("label") or "Alternative Variation")[:120],
                hook=str(var.get("hook") or (brief.hooks[0] if brief.hooks else "")),
                script=str(var.get("script") or brief.script),
                on_screen_text=[str(t) for t in (var.get("on_screen_text") or [])],
                cta=str(var.get("cta") or brief.cta or "")[:300] or None,
                status="draft",
            )
        )

    db.commit()
    db.refresh(brief)
    return brief


def approve_brief(
    db: Session, brief_id: uuid.UUID, payload: CreativeBriefApproveRequest
) -> CreativeBrief:
    brief = get_brief(db, brief_id)
    product = get_product(db, brief.product_id)
    brief.compliance_flags = evaluate_claim_compliance(brief.script, brief.hooks or [], product)
    brief.status = "approved"
    db.add(
        CreativeReview(
            workspace_id=brief.workspace_id,
            brief_id=brief.id,
            reviewer_name=payload.reviewer_name.strip() or "Creative Lead",
            decision="approved",
            notes=payload.notes,
            compliance_checked=len(brief.compliance_flags) == 0,
        )
    )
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


def update_variation(
    db: Session, variation_id: uuid.UUID, payload: CreativeVariationUpdate
) -> CreativeVariation:
    var = db.query(CreativeVariation).filter(CreativeVariation.id == variation_id).one_or_none()
    if var is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Creative variation not found.")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(var, field, value)
    db.commit()
    db.refresh(var)
    return var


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


def create_performance(
    db: Session, payload: CreativePerformanceCreate
) -> CreativePerformance:
    get_workspace(db, payload.workspace_id)
    brief = get_brief(db, payload.brief_id)
    if brief.workspace_id != payload.workspace_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Brief does not belong to the specified workspace.",
        )
    record = CreativePerformance(**payload.model_dump())
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


def import_performance_csv(
    db: Session, payload: CreativePerformanceCsvImport
) -> list[CreativePerformance]:
    get_workspace(db, payload.workspace_id)
    briefs = list_briefs(db, workspace_id=payload.workspace_id)
    if not briefs:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Create at least one creative brief before importing performance CSV.",
        )
    brief_by_id = {str(b.id): b for b in briefs}
    brief_by_title = {b.title.strip().lower(): b for b in briefs}
    default_brief = briefs[0]

    reader = csv.DictReader(io.StringIO(payload.csv_text.strip()))
    created: list[CreativePerformance] = []
    for row in reader:
        norm = {k.strip().lower(): (v or "").strip() for k, v in row.items() if k}
        if not norm:
            continue
        raw_brief_id = norm.get("brief_id", "")
        raw_title = norm.get("brief_title", "").lower()
        brief = brief_by_id.get(raw_brief_id) or brief_by_title.get(raw_title) or default_brief

        def _float(key: str, default: float | None = None) -> float | None:
            val = norm.get(key, "")
            if not val:
                return default
            try:
                return float(val.replace("$", "").replace("%", "").replace("x", ""))
            except ValueError:
                return default

        def _int(key: str, default: int = 0) -> int:
            val = norm.get(key, "")
            if not val:
                return default
            try:
                return int(float(val.replace(",", "")))
            except ValueError:
                return default

        rec = CreativePerformance(
            workspace_id=payload.workspace_id,
            brief_id=brief.id,
            channel=norm.get("channel") or "meta_ads",
            spend=_float("spend", 0.0) or 0.0,
            impressions=_int("impressions", 0),
            clicks=_int("clicks", 0),
            conversions=_int("conversions", 0),
            roas=_float("roas"),
            hook_rate=_float("hook_rate"),
            hold_rate=_float("hold_rate"),
            notes=norm.get("notes") or "Imported via CSV",
        )
        db.add(rec)
        created.append(rec)

    if not created:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No valid performance rows found in CSV.",
        )

    db.commit()
    for rec in created:
        db.refresh(rec)
    return created


def summarize_performance(
    db: Session, workspace_id: uuid.UUID
) -> CreativePerformanceSummaryOut:
    rows = (
        db.query(CreativePerformance, CreativeBrief)
        .join(CreativeBrief, CreativePerformance.brief_id == CreativeBrief.id)
        .filter(CreativePerformance.workspace_id == workspace_id)
        .all()
    )
    if not rows:
        return CreativePerformanceSummaryOut(
            total_spend=0.0,
            total_conversions=0,
            overall_roas=None,
            by_format=[],
            top_format=None,
            learnings=["Record manual metrics or upload a CSV to compare creative formats."],
        )

    grouped: dict[str, dict[str, Any]] = {}
    total_spend = 0.0
    total_conversions = 0
    roas_values: list[float] = []

    for perf, brief in rows:
        fmt = brief.creative_format
        bucket = grouped.setdefault(
            fmt,
            {
                "records": 0,
                "spend": 0.0,
                "impressions": 0,
                "clicks": 0,
                "conversions": 0,
                "roas": [],
                "hook": [],
                "hold": [],
            },
        )
        bucket["records"] += 1
        bucket["spend"] += perf.spend
        bucket["impressions"] += perf.impressions
        bucket["clicks"] += perf.clicks
        bucket["conversions"] += perf.conversions
        if perf.roas is not None:
            bucket["roas"].append(perf.roas)
            roas_values.append(perf.roas)
        if perf.hook_rate is not None:
            bucket["hook"].append(perf.hook_rate)
        if perf.hold_rate is not None:
            bucket["hold"].append(perf.hold_rate)

        total_spend += perf.spend
        total_conversions += perf.conversions

    by_format: list[CreativeFormatComparison] = []
    for fmt, b in grouped.items():
        ctr = (b["clicks"] / b["impressions"] * 100.0) if b["impressions"] > 0 else 0.0
        by_format.append(
            CreativeFormatComparison(
                creative_format=fmt,
                records=b["records"],
                total_spend=round(b["spend"], 2),
                total_impressions=b["impressions"],
                total_clicks=b["clicks"],
                total_conversions=b["conversions"],
                ctr=round(ctr, 2),
                avg_roas=round(sum(b["roas"]) / len(b["roas"]), 2) if b["roas"] else None,
                avg_hook_rate=round(sum(b["hook"]) / len(b["hook"]), 2) if b["hook"] else None,
                avg_hold_rate=round(sum(b["hold"]) / len(b["hold"]), 2) if b["hold"] else None,
            )
        )

    by_format.sort(key=lambda item: item.avg_roas or 0.0, reverse=True)
    top_format = by_format[0].creative_format if by_format else None
    overall_roas = round(sum(roas_values) / len(roas_values), 2) if roas_values else None

    learnings: list[str] = []
    if top_format and by_format[0].avg_roas is not None:
        learnings.append(
            f"Top performing format is '{top_format.replace('_', ' ')}' with {by_format[0].avg_roas:.2f}x avg ROAS."
        )
    best_hook = max(
        (item for item in by_format if item.avg_hook_rate is not None),
        key=lambda item: item.avg_hook_rate or 0.0,
        default=None,
    )
    if best_hook and best_hook.avg_hook_rate is not None:
        learnings.append(
            f"Highest thumbstop hook rate: '{best_hook.creative_format.replace('_', ' ')}' at {best_hook.avg_hook_rate:.1f}%."
        )
    if len(by_format) > 1:
        learnings.append(
            f"Double down on '{by_format[0].creative_format.replace('_', ' ')}' variations in the next opportunity round."
        )

    return CreativePerformanceSummaryOut(
        total_spend=round(total_spend, 2),
        total_conversions=total_conversions,
        overall_roas=overall_roas,
        by_format=by_format,
        top_format=top_format,
        learnings=learnings,
    )
