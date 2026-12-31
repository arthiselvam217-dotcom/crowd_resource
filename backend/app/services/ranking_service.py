import math
import sqlite3
from typing import Any

WEIGHTS = {
    "URGENCY_MAX": 50,       # 50%
    "VOTES_MAX": 30,         # 30%
    "AVAILABILITY_MAX": 20,  # 20%
}

URGENCY_POINTS = {
    "critical": 50.0,
    "high": 37.5,
    "medium": 25.0,
    "low": 12.5,
}


def round_half_up_1(value: float) -> float:
    return math.floor(value * 10.0 + 0.5) / 10.0


def calculate_request_score(request: dict[str, Any], max_votes_benchmark: int) -> dict[str, Any]:
    """
    Calculate the factor breakdown and explainability details for a single request.
    Preserves the exact weighted scoring formula:
      Priority Score = Urgency (50%) + Community Votes (30%) + Resource Availability (20%)
    """
    # 1. Urgency Component (Max 50)
    urgency_key = (request.get("urgency") or "low").lower()
    urgency_points = URGENCY_POINTS.get(urgency_key, 12.5)

    if urgency_key == "critical":
        urgency_desc = "Critical urgency level (+50.0 pts): high-impact emergency requirement."
    elif urgency_key == "high":
        urgency_desc = "High urgency level (+37.5 pts): time-sensitive organizational need."
    elif urgency_key == "medium":
        urgency_desc = "Medium urgency level (+25.0 pts): standard priority allocation."
    else:
        urgency_desc = "Low urgency level (+12.5 pts): flexible timeline allocation."

    # 2. Community Votes Component (Max 30)
    votes = request.get("votes_count") or 0
    benchmark = max(5, max_votes_benchmark or 5)
    vote_points = 0.0
    if votes > 0:
        vote_points = min(WEIGHTS["VOTES_MAX"], (votes / benchmark) * WEIGHTS["VOTES_MAX"])
        vote_points = round_half_up_1(vote_points)

    if votes >= benchmark:
        vote_desc = f"Strong community backing with {votes} votes (+{vote_points:.1f} pts)."
    elif votes > 0:
        vote_desc = f"Moderate community support with {votes} votes (+{vote_points:.1f} pts)."
    else:
        vote_desc = "No community votes recorded yet (+0.0 pts)."

    # 3. Resource Availability Component (Max 20)
    available = request.get("available_quantity")
    if available is None:
        available = 0
    requested = request.get("requested_quantity") or 1
    avail_points = 0.0

    if available <= 0:
        avail_points = 0.0
        avail_status = "Out of Stock"
        avail_desc = (
            f"Resource is completely out of stock (0 available for {requested} requested). "
            "Priority score reduced."
        )
    elif available < requested:
        avail_points = 0.0
        avail_status = "Insufficient Stock"
        avail_desc = (
            f"Insufficient inventory ({available} available vs {requested} requested). "
            "Cannot be fulfilled immediately."
        )
    else:
        if requested <= available * 0.5:
            avail_points = float(WEIGHTS["AVAILABILITY_MAX"])
            avail_status = "Sufficient"
            avail_desc = (
                f"Sufficient stock available ({available} units in inventory for {requested} requested) (+20.0 pts)."
            )
        else:
            ratio = (available - requested) / available
            avail_points = round_half_up_1(10.0 + 10.0 * ratio)
            avail_status = "Limited"
            avail_desc = (
                f"Limited stock margin ({available} units available for {requested} requested, "
                f"leaving tight inventory) (+{avail_points:.1f} pts)."
            )

    total_score = round_half_up_1(urgency_points + vote_points + avail_points)

    # Synthesized natural language explanation
    if total_score >= 80:
        explanation = (
            f"This request is ranked top-tier because it combines {urgency_key} urgency (+{urgency_points:.1f}), "
            f"strong community validation ({votes} votes, +{vote_points:.1f}), and "
            f"{avail_status.lower()} resource inventory (+{avail_points:.1f})."
        )
    elif total_score >= 60:
        explanation = (
            f"This request holds solid priority with {urgency_key} urgency (+{urgency_points:.1f}) and "
            f"{votes} community votes (+{vote_points:.1f}), though {avail_status.lower()} inventory "
            f"availability (+{avail_points:.1f}) limits peak scoring."
        )
    elif total_score >= 40:
        explanation = (
            f"This request has moderate priority with {urgency_key} urgency (+{urgency_points:.1f}) "
            f"and {votes} votes (+{vote_points:.1f})."
        )
    else:
        explanation = (
            f"This request has low composite score due to {urgency_key} urgency, "
            f"lower community votes ({votes}), and {avail_status.lower()} resource constraints."
        )

    return {
        "priority_score": total_score,
        "explanation": explanation,
        "breakdown": {
            "urgency": {
                "level": request.get("urgency"),
                "points": urgency_points,
                "maxPoints": WEIGHTS["URGENCY_MAX"],
                "description": urgency_desc,
            },
            "community": {
                "votes": votes,
                "points": vote_points,
                "maxPoints": WEIGHTS["VOTES_MAX"],
                "benchmark": benchmark,
                "description": vote_desc,
            },
            "availability": {
                "requested": requested,
                "available": available,
                "status": avail_status,
                "points": avail_points,
                "maxPoints": WEIGHTS["AVAILABILITY_MAX"],
                "description": avail_desc,
            },
        },
    }


def recalculate_rankings(conn: sqlite3.Connection) -> list[dict[str, Any]]:
    """
    Recalculate rankings for all pending requests across the system.
    Updates priority_score and ranking_position in the database.
    Tie-breaker: earliest created_at, then lowest id (deterministic).
    """
    pending_requests = conn.execute(
        """
        SELECT r.*, res.name AS resource_name, res.available_quantity, res.total_quantity,
               res.category AS resource_category, u.name AS user_name, u.email AS user_email
        FROM requests r
        JOIN resources res ON r.resource_id = res.id
        JOIN users u ON r.user_id = u.id
        WHERE r.status = 'pending'
        ORDER BY r.created_at ASC, r.id ASC
        """
    ).fetchall()

    if not pending_requests:
        return []

    max_votes = max((r.get("votes_count") or 0) for r in pending_requests)

    scored = []
    for req in pending_requests:
        calc = calculate_request_score(req, max_votes)
        enriched = {
            **req,
            "priority_score": calc["priority_score"],
            "explanation": calc["explanation"],
            "breakdown": calc["breakdown"],
        }
        scored.append(enriched)

    # Sort descending by priority_score, tiebreak by created_at ASC then id ASC
    scored.sort(key=lambda item: (-item["priority_score"], str(item.get("created_at") or ""), item["id"]))

    for idx, item in enumerate(scored):
        rank = idx + 1
        item["ranking_position"] = rank
        conn.execute(
            """
            UPDATE requests
            SET priority_score = ?, ranking_position = ?
            WHERE id = ?
            """,
            (item["priority_score"], rank, item["id"]),
        )

    conn.commit()
    return scored


def get_request_explanation(conn: sqlite3.Connection, request_id: int) -> dict[str, Any] | None:
    req = conn.execute(
        """
        SELECT r.*, res.name AS resource_name, res.available_quantity, res.total_quantity,
               res.category AS resource_category, u.name AS user_name, u.email AS user_email
        FROM requests r
        JOIN resources res ON r.resource_id = res.id
        JOIN users u ON r.user_id = u.id
        WHERE r.id = ?
        """,
        (request_id,),
    ).fetchone()

    if not req:
        return None

    max_votes_row = conn.execute(
        "SELECT MAX(votes_count) AS max_votes FROM requests WHERE status = 'pending'"
    ).fetchone()
    max_votes = (max_votes_row.get("max_votes") or 0) if max_votes_row else 0

    calculation = calculate_request_score(req, max_votes)

    is_pending = req.get("status") == "pending"
    explanation_text = calculation["explanation"]
    if not is_pending:
        explanation_text = (
            f"Recorded status is '{req.get('status')}' (saved priority score: {req.get('priority_score')}). "
            f"Current factor evaluation against live stock yields {calculation['priority_score']:.1f}/100: "
            + calculation["explanation"]
        )

    return {
        **req,
        "priority_score": calculation["priority_score"] if is_pending else req.get("priority_score"),
        "ranking_position": req.get("ranking_position"),
        "explanation": explanation_text,
        "breakdown": calculation["breakdown"],
        "weights_formula": {
            "urgency_weight": "50% (Max 50.0 pts)",
            "community_weight": "30% (Max 30.0 pts)",
            "availability_weight": "20% (Max 20.0 pts)",
            "formula": "Priority Score = Urgency Points + Community Vote Points + Resource Availability Points",
        },
    }
