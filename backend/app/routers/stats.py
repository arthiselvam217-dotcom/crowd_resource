from fastapi import APIRouter, Depends
from ..database import db_session
from ..dependencies import get_current_user

router = APIRouter(prefix="/api/stats", tags=["stats"])


@router.get("/overview")
def get_overview(current_user: dict = Depends(get_current_user)):
    with db_session() as conn:
        total_resources = conn.execute("SELECT COUNT(*) AS count FROM resources").fetchone()["count"]
        inventory_stats = conn.execute(
            """
            SELECT SUM(total_quantity) AS total_items,
                   SUM(available_quantity) AS total_available,
                   SUM(allocated_quantity) AS total_allocated
            FROM resources
            """
        ).fetchone()
        total_requests = conn.execute("SELECT COUNT(*) AS count FROM requests").fetchone()["count"]
        pending_requests = conn.execute(
            "SELECT COUNT(*) AS count FROM requests WHERE status = 'pending'"
        ).fetchone()["count"]
        allocated_requests = conn.execute(
            "SELECT COUNT(*) AS count FROM requests WHERE status = 'allocated'"
        ).fetchone()["count"]
        total_votes = conn.execute("SELECT COUNT(*) AS count FROM votes").fetchone()["count"]
        total_users = conn.execute("SELECT COUNT(*) AS count FROM users").fetchone()["count"]
        urgency_breakdown = conn.execute(
            """
            SELECT urgency, COUNT(*) AS count
            FROM requests
            WHERE status = 'pending'
            GROUP BY urgency
            """
        ).fetchall()

    return {
        "total_resources": total_resources,
        "total_items": (inventory_stats["total_items"] or 0) if inventory_stats else 0,
        "total_available": (inventory_stats["total_available"] or 0) if inventory_stats else 0,
        "total_allocated": (inventory_stats["total_allocated"] or 0) if inventory_stats else 0,
        "total_requests": total_requests,
        "pending_requests": pending_requests,
        "allocated_requests": allocated_requests,
        "total_votes": total_votes,
        "total_users": total_users,
        "urgency_breakdown": urgency_breakdown,
    }
