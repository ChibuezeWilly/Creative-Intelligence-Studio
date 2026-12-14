from unittest.mock import patch


def test_full_mvp_workflow(client):
    # 1. Create workspace & product with price, images, short_description, verified_info
    ws = client.post(
        "/api/v1/workspaces",
        json={"name": "Aura Wellness", "industry": "DTC Supplements"},
    ).json()

    prod_res = client.post(
        "/api/v1/products",
        json={
            "workspace_id": ws["id"],
            "name": "Calm Focus Elixir",
            "category": "Nootropic Drink",
            "price": 44.0,
            "currency": "USD",
            "short_description": "Clean L-theanine + lion's mane focus elixir.",
            "description": "Zero-crash daily focus blend formulated for deep work.",
            "image_url": "https://example.com/elixir.jpg",
            "images": ["https://example.com/elixir.jpg"],
            "product_url": "https://example.com/products/calm-focus",
            "ingredients": ["L-Theanine 200mg", "Lion's Mane 500mg"],
            "verified_info": "Third-party tested, vegan, zero sugar.",
            "approved_claims": ["Supports calm daytime focus without jitters"],
            "prohibited_claims": ["cures ADHD"],
            "target_audience": "Remote knowledge workers aged 25-45",
            "brand_voice": "Sharp, calm, transparent",
            "positioning": "Jitter-free focus alternative to double espresso",
        },
    )
    assert prod_res.status_code == 201
    product = prod_res.json()
    assert product["price"] == 44.0
    assert product["short_description"] == "Clean L-theanine + lion's mane focus elixir."

    fetched = client.get(f"/api/v1/products/{product['id']}").json()
    assert fetched["verified_info"] == "Third-party tested, vegan, zero sugar."

    # 2. Multi-provider web research (Exa + Tavily + Google) with mocked HTTP results
    mock_results = [
        {
            "provider": "exa",
            "source_type": "article",
            "title": "Exa: Coffee jitter complaints",
            "source_url": "https://exa.example.com/coffee-jitters",
            "raw_content": "Knowledge workers report afternoon crashes from high-caffeine drinks.",
            "metadata_json": {"provider": "exa"},
        },
        {
            "provider": "tavily",
            "source_type": "article",
            "title": "Tavily: L-theanine focus positioning",
            "source_url": "https://tavily.example.com/l-theanine",
            "raw_content": "Competitors lead with calm focus hooks and side-by-side caffeine comparisons.",
            "metadata_json": {"provider": "tavily"},
        },
        {
            "provider": "google",
            "source_type": "article",
            "title": "Google: Nootropic market trend",
            "source_url": "https://news.google.com/articles/nootropic",
            "raw_content": "Demand for jitter-free functional beverages grew 28% YoY.",
            "metadata_json": {"provider": "google_news_rss"},
        },
    ]
    mock_status = {"exa": "ok (1 results)", "tavily": "ok (1 results)", "google": "ok (1 results)"}

    with patch(
        "app.services.research_service.run_multi_provider_research",
        return_value=(mock_results, mock_status),
    ):
        run_res = client.post(
            "/api/v1/research/run",
            json={
                "workspace_id": ws["id"],
                "product_id": product["id"],
                "providers": ["exa", "tavily", "google"],
            },
        )
    assert run_res.status_code == 201
    run_data = run_res.json()
    assert run_data["sources_created"] == 3
    assert run_data["insights_created"] >= 3
    assert all(ins["source_id"] is not None for ins in run_data["insights"])

    # 3. Generate ranked creative opportunities
    opp_res = client.post(
        "/api/v1/opportunities/generate",
        json={"workspace_id": ws["id"], "product_id": product["id"], "count": 3},
    )
    assert opp_res.status_code == 201
    opps = opp_res.json()
    assert len(opps) == 3

    # 4. Generate brief in Creative Production Studio, edit, regenerate, and approve
    brief_res = client.post(
        "/api/v1/briefs/generate",
        json={
            "workspace_id": ws["id"],
            "product_id": product["id"],
            "opportunity_id": opps[0]["id"],
            "target_platform": "meta_video",
        },
    )
    assert brief_res.status_code == 201
    brief = brief_res.json()
    assert len(brief["hooks"]) >= 1
    assert len(brief["storyboard"]) >= 1

    variations = client.get(f"/api/v1/briefs/{brief['id']}/variations").json()
    assert len(variations) >= 1

    approved = client.post(
        f"/api/v1/briefs/{brief['id']}/approve",
        json={"reviewer_name": "Test Lead", "notes": "Looks solid"},
    )
    assert approved.status_code == 200
    assert approved.json()["status"] == "approved"

    # 5. Performance manual entry + CSV import + summary
    perf_res = client.post(
        "/api/v1/briefs/performance",
        json={
            "workspace_id": ws["id"],
            "brief_id": brief["id"],
            "channel": "meta_ads",
            "spend": 400.0,
            "impressions": 20000,
            "clicks": 600,
            "conversions": 25,
            "roas": 2.5,
            "hook_rate": 35.0,
            "hold_rate": 15.0,
        },
    )
    assert perf_res.status_code == 201

    csv_res = client.post(
        "/api/v1/briefs/performance/import-csv",
        json={
            "workspace_id": ws["id"],
            "csv_text": f"brief_id,channel,spend,impressions,clicks,conversions,roas,hook_rate,hold_rate\n{brief['id']},tiktok_ads,300,15000,450,20,2.9,38.0,16.5",
        },
    )
    assert csv_res.status_code == 201
    assert len(csv_res.json()) == 1

    summary = client.get(f"/api/v1/briefs/performance/summary?workspace_id={ws['id']}").json()
    assert summary["total_spend"] == 700.0
    assert summary["total_conversions"] == 45
    assert len(summary["by_format"]) == 1
