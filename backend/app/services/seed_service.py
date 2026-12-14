from sqlalchemy.orm import Session

from app.models import (
    CreativeBrief,
    CreativeOpportunity,
    CreativePerformance,
    CreativeReview,
    CreativeVariation,
    Product,
    ResearchDocument,
    ResearchInsight,
    ResearchSource,
    Workspace,
)


def seed_demo_workspace(db: Session) -> Workspace:
    """Create a clearly marked demo workspace and supplement product if none exist."""
    existing = db.query(Workspace).filter(Workspace.slug == "solace-naturals-demo").one_or_none()
    if existing is not None:
        _backfill_demo_products(db, existing)
        _ensure_research_test_product(db, existing)
        return existing

    workspace = Workspace(
        name="Solace Naturals (Demo)",
        slug="solace-naturals-demo",
        industry="DTC Health & Supplements",
        description=(
            "Sample supplement brand workspace for Phase 1 development. "
            "Focused on expanding Meta video ad formats beyond static product shots."
        ),
        is_demo=True,
    )
    db.add(workspace)
    db.flush()

    product = Product(
        workspace_id=workspace.id,
        name="Magnesium Glycinate + L-Theanine Night Complex",
        category="Sleep & Calm Supplement",
        price=38.00,
        currency="USD",
        short_description="Gentle chelated magnesium + L-theanine for calm, grogginess-free evenings.",
        description=(
            "Chelated magnesium glycinate paired with Suntheanine L-theanine in a gentle evening "
            "capsule formulated for adults who struggle to wind down without morning grogginess."
        ),
        image_url="https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=900&q=80",
        images=[
            "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=900&q=80",
            "https://images.unsplash.com/photo-1550572017-edd951aa8f72?auto=format&fit=crop&w=900&q=80",
        ],
        product_url="https://example.com/products/night-complex-demo",
        ingredients=[
            "Magnesium Bisglycinate Chelate (200 mg elemental)",
            "L-Theanine (200 mg)",
            "Chamomile Flower Extract (100 mg)",
        ],
        verified_info=(
            "Third-party tested for heavy metals and potency; vegan capsules; 60-count (30-day supply); "
            "manufactured in an NSF-certified cGMP facility."
        ),
        approved_claims=[
            "Supports restful evening relaxation without next-day grogginess",
            "Gentle chelated magnesium form designed for comfortable digestion",
            "Non-habit-forming nightly wind-down formula",
        ],
        prohibited_claims=[
            "cures insomnia",
            "treats anxiety disorder",
            "replaces prescription sleep medication",
        ],
        target_audience="High-output professionals aged 28-48 experiencing wired-but-tired evenings.",
        brand_voice="Calm, evidence-minded, practical, warm, never hyped or clinical-alarmist.",
        positioning="Restorative evening ritual built for people who rejected melatonin hangover.",
        is_demo=True,
    )
    db.add(product)
    db.flush()
    _ensure_research_test_product(db, workspace)

    source_reviews = ResearchSource(
        workspace_id=workspace.id,
        product_id=product.id,
        source_type="review",
        title="Verified Customer Reviews — Melatonin Alternative Feedback (Demo)",
        source_url="https://example.com/demo/reviews-melatonin-alternative",
        raw_content=(
            "Customers repeatedly report waking up foggy after 5mg melatonin gummies and wanting "
            "a magnesium + L-theanine option that settles racing thoughts without stomach upset."
        ),
        status="ingested",
        metadata_json={"sample_size": 42, "is_demo": True},
    )
    source_ad = ResearchSource(
        workspace_id=workspace.id,
        product_id=product.id,
        source_type="competitor_ad",
        title="Competitor Meta Ad Library — 3-Angle Comparison Breakdown (Demo)",
        source_url="https://example.com/demo/competitor-meta-ad",
        raw_content=(
            "Competitor video opens with a bedside table split-screen comparing melatonin grogginess "
            "against a 2-ingredient evening routine, then shows capsule transparency."
        ),
        status="ingested",
        metadata_json={"platform": "meta_ads", "format": "problem_solution", "is_demo": True},
    )
    db.add_all([source_reviews, source_ad])
    db.flush()

    db.add_all(
        [
            ResearchDocument(
                workspace_id=workspace.id,
                source_id=source_reviews.id,
                normalized_text=source_reviews.raw_content or "",
                summary="Customer frustration with melatonin morning fog and digestive discomfort from cheap magnesium oxide.",
                chunk_index=0,
                metadata_json={"is_demo": True},
            ),
            ResearchDocument(
                workspace_id=workspace.id,
                source_id=source_ad.id,
                normalized_text=source_ad.raw_content or "",
                summary="Split-screen bedside comparison hook paired with ingredient transparency.",
                chunk_index=0,
                metadata_json={"is_demo": True},
            ),
        ]
    )

    db.add_all(
        [
            ResearchInsight(
                workspace_id=workspace.id,
                product_id=product.id,
                source_id=source_reviews.id,
                insight_type="pain_point",
                title="Melatonin morning grogginess drives switching behavior",
                description="Buyers actively look for non-hormonal evening formulas because standard sleep gummies leave them sluggish until noon.",
                evidence_excerpt="Waking up foggy after 5mg melatonin gummies... wanting a magnesium + L-theanine option.",
                confidence=0.88,
                tags=["melatonin-fog", "non-hormonal", "evening-routine"],
            ),
            ResearchInsight(
                workspace_id=workspace.id,
                product_id=product.id,
                source_id=source_ad.id,
                insight_type="creative_pattern",
                title="Myth-busting ingredient comparison outperforms generic lifestyle b-roll",
                description="Explaining why magnesium oxide differs from chelated magnesium glycinate earns high early hold rates.",
                evidence_excerpt="Split-screen comparing melatonin grogginess against a 2-ingredient evening routine.",
                confidence=0.82,
                tags=["myth-busting", "ingredient-education"],
            ),
        ]
    )

    opp1 = CreativeOpportunity(
        workspace_id=workspace.id,
        product_id=product.id,
        title="Why Your Sleep Gummy Leaves You Groggy (Myth-Busting Explainer)",
        creative_format="myth_busting",
        target_audience="Professionals 28-48 who quit melatonin due to morning brain fog",
        angle="Contrast hormone-heavy gummies with gentle chelated magnesium + L-theanine.",
        rationale="Directly addresses the #1 objection surfaced in verified customer reviews without making prohibited medical claims.",
        opening_hook="If your sleep gummy makes 9 AM feel like midnight, check the back of the bottle.",
        testing_hypothesis="Leading with the morning-fog symptom and ingredient label comparison will lift 3-second hook rate above baseline UGC.",
        supporting_evidence=[
            {
                "source_title": source_reviews.title,
                "excerpt": "Waking up foggy after 5mg melatonin gummies",
            }
        ],
        priority_rank=1,
        status="prioritized",
    )
    opp2 = CreativeOpportunity(
        workspace_id=workspace.id,
        product_id=product.id,
        title="2-Minute Nightstand Routine: Wired Brain to Calm Wind-Down",
        creative_format="ugc_testimonial",
        target_audience="Remote founders and parents juggling late screen time",
        angle="Show an authentic 10 PM desk-to-nightstand ritual.",
        rationale="Builds relatable lifestyle proof while staying strictly within approved relaxation claims.",
        opening_hook="I stopped taking melatonin three weeks ago — here is my 10 PM swap.",
        testing_hypothesis="Authentic first-person nightstand framing will improve hold rate through the 15-second mark.",
        supporting_evidence=[
            {
                "source_title": source_ad.title,
                "excerpt": "Bedside table split-screen comparing routines",
            }
        ],
        priority_rank=2,
        status="discovered",
    )
    db.add_all([opp1, opp2])
    db.flush()

    brief = CreativeBrief(
        workspace_id=workspace.id,
        product_id=product.id,
        opportunity_id=opp1.id,
        title="Myth-Busting 30s Meta Video — No Melatonin Hangover",
        creative_format="myth_busting",
        target_platform="meta_video",
        hooks=[
            "If your sleep gummy makes 9 AM feel like midnight, check the label.",
            "Not all magnesium is absorbed the same — here is why the form matters.",
        ],
        script=(
            "[0-3s] Hold two bottles side-by-side at a sunlit desk.\n"
            "[3-12s] Explain why heavy melatonin doses can leave you groggy, whereas "
            "chelated magnesium glycinate + L-theanine supports a calm evening wind-down.\n"
            "[12-24s] Show the 3 clean ingredients and gentle digestion profile.\n"
            "[24-30s] CTA: Try the non-habit-forming Night Complex tonight."
        ),
        storyboard=[
            {"scene": 1, "duration": "0-3s", "visual": "Close-up of label comparison on wooden desk", "overlay": "Why 9 AM feels so heavy"},
            {"scene": 2, "duration": "3-12s", "visual": "Creator explaining chelated glycinate vs oxide", "overlay": "200mg Magnesium Glycinate + L-Theanine"},
            {"scene": 3, "duration": "12-24s", "visual": "Evening tea + capsule routine", "overlay": "Zero melatonin. Zero morning fog."},
            {"scene": 4, "duration": "24-30s", "visual": "Product hero shot + badge", "overlay": "Shop Night Complex"},
        ],
        voiceover="You do not need a heavy hormone dose just to unwind at night...",
        on_screen_text=[
            "Why 9 AM feels so heavy",
            "Chelated Magnesium Glycinate + L-Theanine",
            "Zero melatonin. Non-habit-forming.",
        ],
        visual_direction="Natural morning window light transitioning to warm evening lamp tones.",
        cta="Build a calmer 10 PM ritual — Shop Night Complex",
        compliance_flags=[],
        status="in_review",
    )
    db.add(brief)
    db.flush()

    db.add(
        CreativeVariation(
            workspace_id=workspace.id,
            brief_id=brief.id,
            label="Variation B — Digestive Comfort Angle",
            hook="Tried magnesium before and hated how your stomach felt? Check for 'oxide' on the label.",
            script="Quick label breakdown showing why chelated magnesium bisglycinate is gentle on digestion.",
            on_screen_text=["Check for Magnesium Oxide", "Switch to Chelated Bisglycinate"],
            cta="Try Gentle Night Complex",
            status="draft",
        )
    )
    db.add(
        CreativeReview(
            workspace_id=workspace.id,
            brief_id=brief.id,
            reviewer_name="Creative Lead (Demo)",
            decision="approved",
            notes="Verified all claims match approved product list; ready for studio shoot.",
            compliance_checked=True,
        )
    )
    db.add(
        CreativePerformance(
            workspace_id=workspace.id,
            brief_id=brief.id,
            channel="meta_ads",
            spend=1240.0,
            impressions=58400,
            clicks=1420,
            conversions=64,
            roas=2.68,
            hook_rate=34.2,
            hold_rate=14.8,
            notes="Demo baseline benchmark for Phase 1 dashboard visualization.",
        )
    )

    db.commit()
    db.refresh(workspace)
    return workspace


def _backfill_demo_products(db: Session, workspace: Workspace) -> None:
    """Ensure existing demo products have catalog price, images, and verified info populated."""
    night = (
        db.query(Product)
        .filter(
            Product.workspace_id == workspace.id,
            Product.name == "Magnesium Glycinate + L-Theanine Night Complex",
        )
        .one_or_none()
    )
    if night is not None and night.price is None:
        night.price = 38.00
        night.currency = "USD"
        night.short_description = "Gentle chelated magnesium + L-theanine for calm, grogginess-free evenings."
        night.image_url = "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=900&q=80"
        night.images = [
            "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=900&q=80",
            "https://images.unsplash.com/photo-1550572017-edd951aa8f72?auto=format&fit=crop&w=900&q=80",
        ]
        night.verified_info = (
            "Third-party tested for heavy metals and potency; vegan capsules; 60-count (30-day supply); "
            "manufactured in an NSF-certified cGMP facility."
        )
        db.commit()


def _ensure_research_test_product(db: Session, workspace: Workspace) -> None:
    """Keep a second demo product available for testing product-specific research."""
    name = "Melatonin Sleep Gummies (Research Test)"
    existing = (
        db.query(Product)
        .filter(Product.workspace_id == workspace.id, Product.name == name)
        .one_or_none()
    )
    if existing is None:
        db.add(
            Product(
                workspace_id=workspace.id,
                name=name,
                category="Sleep Supplement",
                price=24.00,
                currency="USD",
                short_description="3 mg melatonin + lemon balm gummies for bedtime routine testing.",
                description=(
                    "Demo product profile for testing product-specific market and audience research. "
                    "Use this sample to add customer reviews, competitor ads, and creative references."
                ),
                image_url="https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80",
                images=[
                    "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80",
                ],
                product_url="https://example.com/products/melatonin-gummies-research-test",
                ingredients=["Melatonin (3 mg)", "Lemon Balm Extract"],
                verified_info="60 pectin-based gummies; natural berry flavor; third-party potency verified.",
                approved_claims=["Supports a consistent bedtime routine"],
                prohibited_claims=["insomnia treatment claims", "anxiety treatment claims"],
                target_audience="Adults comparing sleep and bedtime routine products.",
                brand_voice="Clear, calm, and evidence-minded.",
                positioning="Sample profile for testing the research workflow.",
                is_demo=True,
            )
        )
        db.commit()
    else:
        existing.price = existing.price or 24.00
        existing.currency = existing.currency or "USD"
        existing.short_description = existing.short_description or "3 mg melatonin + lemon balm gummies for bedtime routine testing."
        existing.image_url = "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80"
        existing.images = [existing.image_url]
        existing.verified_info = existing.verified_info or "60 pectin-based gummies; natural berry flavor; third-party potency verified."
        db.commit()
