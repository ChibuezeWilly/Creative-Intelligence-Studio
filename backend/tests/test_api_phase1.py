def test_demo_workspace_and_crud_flow(client):
    workspaces = client.get("/api/v1/workspaces").json()
    assert len(workspaces) >= 1
    demo = next(item for item in workspaces if item["is_demo"])
    assert "Solace Naturals" in demo["name"]

    products = client.get(f"/api/v1/products?workspace_id={demo['id']}").json()
    assert len(products) == 1
    product_id = products[0]["id"]

    # Create a new workspace + product + research source + opportunity + brief with compliance check
    created_ws = client.post(
        "/api/v1/workspaces",
        json={"name": "Verve Hydration", "industry": "Functional Beverages"},
    )
    assert created_ws.status_code == 201
    ws_id = created_ws.json()["id"]

    created_product = client.post(
        "/api/v1/products",
        json={
            "workspace_id": ws_id,
            "name": "Electrolyte Daily Mix",
            "category": "Hydration",
            "description": "Zero-sugar sodium, potassium, and magnesium drink mix.",
            "ingredients": ["Sodium 500mg", "Potassium 200mg", "Magnesium Malate 60mg"],
            "approved_claims": ["Supports daily hydration during training"],
            "prohibited_claims": ["cures migraines"],
            "target_audience": "Endurance runners and busy commuters",
            "brand_voice": "Crisp, practical, science-literate",
        },
    )
    assert created_product.status_code == 201
    new_product_id = created_product.json()["id"]

    created_source = client.post(
        "/api/v1/research/sources",
        json={
            "workspace_id": ws_id,
            "product_id": new_product_id,
            "source_type": "review",
            "title": "Runner forum hydration feedback",
            "source_url": "https://example.com/hydration-thread",
            "raw_content": "Runners complain about overly sweet electrolyte packets.",
        },
    )
    assert created_source.status_code == 201
    docs = client.get(f"/api/v1/research/documents?workspace_id={ws_id}").json()
    assert len(docs) == 1

    created_opp = client.post(
        "/api/v1/opportunities",
        json={
            "workspace_id": ws_id,
            "product_id": new_product_id,
            "title": "Zero-Sugar Taste Test vs Syrupy Packets",
            "creative_format": "product_demonstration",
            "target_audience": "Morning runners",
            "angle": "Clean mineral taste without artificial sweetness",
            "rationale": "Addresses top taste objection in reviews",
            "opening_hook": "Tired of drinking melted candy after a 5K?",
            "testing_hypothesis": "Taste-contrast opening increases 3s thumbstop rate.",
            "priority_rank": 1,
        },
    )
    assert created_opp.status_code == 201
    opp_id = created_opp.json()["id"]

    # Brief containing a prohibited claim should be flagged deterministically
    created_brief = client.post(
        "/api/v1/briefs",
        json={
            "workspace_id": ws_id,
            "product_id": new_product_id,
            "opportunity_id": opp_id,
            "title": "Taste Contrast 30s Spot",
            "creative_format": "product_demonstration",
            "target_platform": "meta_video",
            "hooks": ["Tired of drinking melted candy after a 5K?"],
            "script": "Show glass pour. Say it cures migraines and hydrates fast.",
            "cta": "Try Electrolyte Daily Mix",
        },
    )
    assert created_brief.status_code == 201
    brief_data = created_brief.json()
    assert len(brief_data["compliance_flags"]) == 1
    assert "cures migraines" in brief_data["compliance_flags"][0]

    # Demo workspace briefs, variations, reviews, performance endpoints
    demo_briefs = client.get(f"/api/v1/briefs?workspace_id={demo['id']}").json()
    assert len(demo_briefs) == 1
    demo_brief_id = demo_briefs[0]["id"]
    assert len(client.get(f"/api/v1/briefs/{demo_brief_id}/variations").json()) == 1
    assert len(client.get(f"/api/v1/briefs/{demo_brief_id}/reviews").json()) == 1
    assert len(client.get(f"/api/v1/briefs/performance?workspace_id={demo['id']}").json()) == 1
    assert product_id != new_product_id
