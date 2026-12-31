import os
import shutil
import sqlite3
import tempfile
from pathlib import Path
import pytest
from fastapi.testclient import TestClient

from app import config
from app.database import db_session, init_schema
from app.main import app
from app.seed import seed_database
from app.services.ranking_service import calculate_request_score


@pytest.fixture()
def test_client(tmp_path, monkeypatch):
    test_db = tmp_path / "test_allocator.sqlite"
    monkeypatch.setattr(config, "DB_PATH", test_db)
    import app.database as db_mod
    monkeypatch.setattr(db_mod, "DB_PATH", test_db)

    seed_database()
    with TestClient(app) as client:
        yield client


def login_token(client: TestClient, email: str, password: str) -> tuple[str, dict]:
    res = client.post("/api/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200, res.text
    data = res.json()
    return data["token"], data["user"]


def auth_headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


# ---------------------------------------------------------------------------
# 1. Ranking Algorithm Unit Tests
# ---------------------------------------------------------------------------

def test_ranking_score_calculations():
    crit = calculate_request_score(
        {"urgency": "critical", "votes_count": 5, "available_quantity": 10, "requested_quantity": 2},
        5,
    )
    assert crit["breakdown"]["urgency"]["points"] == 50.0
    assert crit["breakdown"]["community"]["points"] == 30.0
    assert crit["breakdown"]["availability"]["points"] == 20.0
    assert crit["priority_score"] == 100.0

    low = calculate_request_score(
        {"urgency": "low", "votes_count": 0, "available_quantity": 0, "requested_quantity": 5},
        5,
    )
    assert low["breakdown"]["urgency"]["points"] == 12.5
    assert low["breakdown"]["community"]["points"] == 0.0
    assert low["breakdown"]["availability"]["points"] == 0.0
    assert low["priority_score"] == 12.5

    limited = calculate_request_score(
        {"urgency": "medium", "votes_count": 2, "available_quantity": 5, "requested_quantity": 4},
        5,
    )
    assert limited["breakdown"]["availability"]["status"] == "Limited"
    assert limited["breakdown"]["availability"]["points"] == 12.0
    assert limited["priority_score"] == 49.0


# ---------------------------------------------------------------------------
# 2. Authentication & Authorization Tests
# ---------------------------------------------------------------------------

def test_auth_lifecycle_and_validation(test_client: TestClient):
    # Health
    health = test_client.get("/api/health")
    assert health.status_code == 200
    assert health.json()["status"] == "online"

    # Unauthenticated blocked
    assert test_client.get("/api/resources").status_code == 401

    # Invalid token blocked
    assert test_client.get("/api/resources", headers=auth_headers("bad.token.here")).status_code == 403

    # Demo accounts
    demo = test_client.get("/api/auth/demo-accounts")
    assert demo.status_code == 200
    assert len(demo.json()["accounts"]) >= 5

    # Validation failures
    assert test_client.post("/api/auth/register", json={"name": "   ", "email": "x@y.com", "password": "password123"}).status_code == 400
    assert test_client.post("/api/auth/register", json={"name": "Valid", "email": "bad-email", "password": "password123"}).status_code == 400
    assert test_client.post("/api/auth/register", json={"name": "Valid", "email": "x@y.com", "password": "123"}).status_code == 400

    # Valid register + duplicate check
    reg = test_client.post(
        "/api/auth/register",
        json={"name": "New Civic User", "email": "civic@example.com", "password": "password123", "role": "user"},
    )
    assert reg.status_code == 201
    token = reg.json()["token"]

    dup = test_client.post(
        "/api/auth/register",
        json={"name": "New Civic User", "email": "civic@example.com", "password": "password123"},
    )
    assert dup.status_code == 409

    # /me
    me = test_client.get("/api/auth/me", headers=auth_headers(token))
    assert me.status_code == 200
    assert me.json()["user"]["email"] == "civic@example.com"

    # Wrong password
    bad_login = test_client.post("/api/auth/login", json={"email": "admin@allocator.com", "password": "wrong"})
    assert bad_login.status_code == 401


# ---------------------------------------------------------------------------
# 3. Resource Management & Validation Tests
# ---------------------------------------------------------------------------

def test_resource_crud_and_validations(test_client: TestClient):
    admin_token, _ = login_token(test_client, "admin@allocator.com", "admin123")
    alice_token, _ = login_token(test_client, "alice@example.com", "user123")

    # Non-admin blocked
    assert test_client.post("/api/resources", json={"name": "Hack", "total_quantity": 5}, headers=auth_headers(alice_token)).status_code == 403

    # Invalid inputs
    assert test_client.post("/api/resources", json={"name": "   ", "total_quantity": 5}, headers=auth_headers(admin_token)).status_code == 400
    assert test_client.post("/api/resources", json={"name": "Bad Qty", "total_quantity": "abc"}, headers=auth_headers(admin_token)).status_code == 400
    assert test_client.post("/api/resources", json={"name": "Bad Qty", "total_quantity": -1}, headers=auth_headers(admin_token)).status_code == 400
    assert test_client.post("/api/resources", json={"name": "Bad Avail", "total_quantity": 5, "available_quantity": 8}, headers=auth_headers(admin_token)).status_code == 400

    # Invalid/missing IDs
    assert test_client.get("/api/resources/invalid", headers=auth_headers(alice_token)).status_code == 400
    assert test_client.get("/api/resources/999999", headers=auth_headers(alice_token)).status_code == 404

    # Create, update, delete
    created = test_client.post(
        "/api/resources",
        json={"name": "Field Solar Charger", "category": "Power & Energy", "description": "Portable solar", "total_quantity": 10, "available_quantity": 10},
        headers=auth_headers(admin_token),
    )
    assert created.status_code == 201
    res_id = created.json()["resource"]["id"]

    updated = test_client.put(
        f"/api/resources/{res_id}",
        json={"total_quantity": 12, "available_quantity": 11},
        headers=auth_headers(admin_token),
    )
    assert updated.status_code == 200
    assert updated.json()["resource"]["allocated_quantity"] == 1

    deleted = test_client.delete(f"/api/resources/{res_id}", headers=auth_headers(admin_token))
    assert deleted.status_code == 200


# ---------------------------------------------------------------------------
# 4. Requests, Community Voting, Ranking, Explainability & Allocation E2E
# ---------------------------------------------------------------------------

def test_end_to_end_request_vote_rank_explain_allocate(test_client: TestClient):
    admin_token, _ = login_token(test_client, "admin@allocator.com", "admin123")
    alice_token, _ = login_token(test_client, "alice@example.com", "user123")
    bob_token, _ = login_token(test_client, "bob@example.com", "user123")
    charlie_token, _ = login_token(test_client, "charlie@example.com", "user123")

    # Admin creates new resource
    res_resp = test_client.post(
        "/api/resources",
        json={"name": "Mobile Radio Set", "category": "Communications", "description": "VHF radios", "total_quantity": 10, "available_quantity": 10},
        headers=auth_headers(admin_token),
    )
    assert res_resp.status_code == 201
    radio_id = res_resp.json()["resource"]["id"]

    # Invalid request submissions
    assert test_client.post("/api/requests", json={"resource_id": radio_id, "requested_quantity": 1}, headers=auth_headers(alice_token)).status_code == 400
    assert test_client.post("/api/requests", json={"resource_id": radio_id, "requested_quantity": 1, "urgency": "high", "reason": "   "}, headers=auth_headers(alice_token)).status_code == 400
    assert test_client.post("/api/requests", json={"resource_id": radio_id, "requested_quantity": 0, "urgency": "high", "reason": "Zero"}, headers=auth_headers(alice_token)).status_code == 400
    assert test_client.post("/api/requests", json={"resource_id": radio_id, "requested_quantity": 1.5, "urgency": "high", "reason": "Float"}, headers=auth_headers(alice_token)).status_code == 400
    assert test_client.post("/api/requests", json={"resource_id": radio_id, "requested_quantity": 1, "urgency": "invalid", "reason": "Bad"}, headers=auth_headers(alice_token)).status_code == 400
    assert test_client.post("/api/requests", json={"resource_id": 999999, "requested_quantity": 1, "urgency": "high", "reason": "Missing"}, headers=auth_headers(alice_token)).status_code == 404

    # Equal-ranking submission A (Alice) and B (Bob)
    req_a = test_client.post(
        "/api/requests",
        json={"resource_id": radio_id, "requested_quantity": 2, "urgency": "high", "reason": "Rescue sector A"},
        headers=auth_headers(alice_token),
    )
    assert req_a.status_code == 201
    req_a_id = req_a.json()["request"]["id"]

    req_b = test_client.post(
        "/api/requests",
        json={"resource_id": radio_id, "requested_quantity": 2, "urgency": "high", "reason": "Rescue sector B"},
        headers=auth_headers(bob_token),
    )
    assert req_b.status_code == 201
    req_b_id = req_b.json()["request"]["id"]

    # Check equal scores & deterministic tie-breaking (A before B)
    lb_before = test_client.get(f"/api/ranking?resource_id={radio_id}", headers=auth_headers(alice_token)).json()["ranking"]
    item_a = next(r for r in lb_before if r["id"] == req_a_id)
    item_b = next(r for r in lb_before if r["id"] == req_b_id)
    assert item_a["priority_score"] == item_b["priority_score"]
    assert item_a["ranking_position"] < item_b["ranking_position"]

    # Self-vote blocked
    self_vote = test_client.post(f"/api/votes/{req_a_id}", headers=auth_headers(alice_token))
    assert self_vote.status_code == 400
    assert self_vote.json()["error"] == "You cannot vote for your own request."

    # Invalid/missing vote IDs
    assert test_client.post("/api/votes/abc", headers=auth_headers(charlie_token)).status_code == 400
    assert test_client.post("/api/votes/999999", headers=auth_headers(charlie_token)).status_code == 404

    # Peer vote on B
    vote_b = test_client.post(f"/api/votes/{req_b_id}", headers=auth_headers(charlie_token))
    assert vote_b.status_code == 200
    assert vote_b.json()["request"]["votes_count"] == 1

    # Duplicate vote blocked
    dup_vote = test_client.post(f"/api/votes/{req_b_id}", headers=auth_headers(charlie_token))
    assert dup_vote.status_code == 409

    # Check my-votes
    my_votes = test_client.get("/api/votes/my-votes", headers=auth_headers(charlie_token)).json()["votedRequestIds"]
    assert req_b_id in my_votes

    # Verify vote changed ranking (B beats A)
    lb_after = test_client.get(f"/api/ranking?resource_id={radio_id}", headers=auth_headers(alice_token)).json()["ranking"]
    item_a2 = next(r for r in lb_after if r["id"] == req_a_id)
    item_b2 = next(r for r in lb_after if r["id"] == req_b_id)
    assert item_b2["priority_score"] > item_a2["priority_score"]
    assert item_b2["ranking_position"] < item_a2["ranking_position"]

    # Verify explanation breakdown sums to priority_score
    exp_b = test_client.get(f"/api/ranking/explain/{req_b_id}", headers=auth_headers(alice_token)).json()["explanation"]
    bd = exp_b["breakdown"]
    assert round(bd["urgency"]["points"] + bd["community"]["points"] + bd["availability"]["points"], 1) == exp_b["priority_score"]

    # Request filtering
    filtered = test_client.get(f"/api/requests?resource_id={radio_id}&urgency=high&status=pending&search=sector+B", headers=auth_headers(admin_token))
    assert filtered.status_code == 200
    assert len(filtered.json()["requests"]) == 1
    assert filtered.json()["requests"][0]["id"] == req_b_id

    # Normal user blocked from allocating
    assert test_client.post(f"/api/allocations/{req_b_id}", json={}, headers=auth_headers(alice_token)).status_code == 403

    # Admin allocates B
    alloc_b = test_client.post(f"/api/allocations/{req_b_id}", json={"notes": "Dispatched to Bob"}, headers=auth_headers(admin_token))
    assert alloc_b.status_code == 200
    assert alloc_b.json()["allocation"]["remaining_available"] == 8
    assert alloc_b.json()["allocation"]["total_allocated"] == 2

    # Double allocation blocked
    assert test_client.post(f"/api/allocations/{req_b_id}", json={}, headers=auth_headers(admin_token)).status_code == 400

    # Vote & withdraw vote on allocated request blocked
    assert test_client.post(f"/api/votes/{req_b_id}", headers=auth_headers(alice_token)).status_code == 400
    assert test_client.delete(f"/api/votes/{req_b_id}", headers=auth_headers(charlie_token)).status_code == 400

    # Cannot delete resource with requests/allocations
    assert test_client.delete(f"/api/resources/{radio_id}", headers=auth_headers(admin_token)).status_code == 400

    # Over-allocation blocked
    huge_req = test_client.post(
        "/api/requests",
        json={"resource_id": radio_id, "requested_quantity": 500, "urgency": "critical", "reason": "Too big"},
        headers=auth_headers(alice_token),
    )
    huge_id = huge_req.json()["request"]["id"]
    over_alloc = test_client.post(f"/api/allocations/{huge_id}", json={}, headers=auth_headers(admin_token))
    assert over_alloc.status_code == 400
    assert "Insufficient" in over_alloc.json()["error"]

    # Allocation history & stats
    hist = test_client.get("/api/allocations/history", headers=auth_headers(admin_token))
    assert hist.status_code == 200
    assert any(h["request_id"] == req_b_id for h in hist.json()["history"])

    stats = test_client.get("/api/stats/overview", headers=auth_headers(admin_token))
    assert stats.status_code == 200
    assert stats.json()["allocated_requests"] >= 2


def test_preserved_production_database_compatibility(tmp_path, monkeypatch):
    prod_db = Path(__file__).resolve().parent.parent / "data" / "allocator.sqlite"
    if not prod_db.exists():
        pytest.skip("Production database not present")

    copy_db = tmp_path / "prod_copy.sqlite"
    shutil.copy2(prod_db, copy_db)
    monkeypatch.setattr(config, "DB_PATH", copy_db)
    import app.database as db_mod
    monkeypatch.setattr(db_mod, "DB_PATH", copy_db)

    with TestClient(app) as client:
        admin_token, admin_user = login_token(client, "admin@allocator.com", "admin123")
        assert admin_user["role"] == "admin"

        alice_token, _ = login_token(client, "alice@example.com", "user123")
        res_list = client.get("/api/resources", headers=auth_headers(alice_token))
        assert res_list.status_code == 200
        assert len(res_list.json()["resources"]) >= 4

        lb = client.get("/api/ranking", headers=auth_headers(alice_token))
        assert lb.status_code == 200
        assert len(lb.json()["ranking"]) >= 1

        hist = client.get("/api/allocations/history", headers=auth_headers(admin_token))
        assert hist.status_code == 200
        assert len(hist.json()["history"]) >= 1
