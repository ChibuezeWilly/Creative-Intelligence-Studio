def test_health_endpoint(client):
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert data["app_name"] == "Creative Intelligence Studio"
    assert data["database"] == "connected"

    v1 = client.get("/api/v1/health")
    assert v1.status_code == 200
    assert v1.json()["status"] == "ok"
