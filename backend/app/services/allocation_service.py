import sqlite3
from datetime import datetime, timezone
from typing import Any
from .ranking_service import recalculate_rankings


class AllocationError(Exception):
    def __init__(self, message: str, status_code: int = 400):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


def allocate_request(
    conn: sqlite3.Connection,
    request_id: int,
    admin_user_id: int,
    notes: str = "",
) -> dict[str, Any]:
    """
    Perform atomic allocation of a request by an Admin.
    Handles validation, stock deduction, request status update, audit logging,
    and ranking recalculation in a single SQLite transaction.
    """
    request = conn.execute(
        """
        SELECT r.*, res.name AS resource_name, res.available_quantity,
               res.allocated_quantity, res.total_quantity
        FROM requests r
        JOIN resources res ON r.resource_id = res.id
        WHERE r.id = ?
        """,
        (request_id,),
    ).fetchone()

    if not request:
        raise AllocationError(f"Request with ID #{request_id} not found.", status_code=404)

    if request["status"] == "allocated":
        raise AllocationError(
            f"Request #{request_id} has already been allocated on {request['allocated_at']}.",
            status_code=400,
        )

    if request["status"] == "rejected":
        raise AllocationError(
            f"Request #{request_id} has been rejected and cannot be allocated.",
            status_code=400,
        )

    if request["available_quantity"] < request["requested_quantity"]:
        raise AllocationError(
            f"Insufficient resource inventory. Available: {request['available_quantity']}, "
            f"Requested: {request['requested_quantity']}. Cannot complete allocation.",
            status_code=400,
        )

    new_available = request["available_quantity"] - request["requested_quantity"]
    new_allocated = request["allocated_quantity"] + request["requested_quantity"]
    new_resource_status = "out_of_stock" if new_available == 0 else "available"

    conn.execute(
        """
        UPDATE resources
        SET available_quantity = ?,
            allocated_quantity = ?,
            status = ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
        """,
        (new_available, new_allocated, new_resource_status, request["resource_id"]),
    )

    conn.execute(
        """
        UPDATE requests
        SET status = 'allocated',
            allocated_at = CURRENT_TIMESTAMP,
            ranking_position = NULL
        WHERE id = ?
        """,
        (request_id,),
    )

    cursor = conn.execute(
        """
        INSERT INTO allocations (
          request_id,
          resource_id,
          user_id,
          allocated_quantity,
          allocated_by_user_id,
          notes,
          allocated_at
        ) VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
        """,
        (
            request_id,
            request["resource_id"],
            request["user_id"],
            request["requested_quantity"],
            admin_user_id,
            notes or f"Allocated by Admin #{admin_user_id}",
        ),
    )
    allocation_id = cursor.lastrowid
    conn.commit()

    # Recalculate rankings for remaining pending requests after inventory change
    recalculate_rankings(conn)

    return {
        "allocation_id": allocation_id,
        "request_id": request_id,
        "resource_id": request["resource_id"],
        "resource_name": request["resource_name"],
        "user_id": request["user_id"],
        "allocated_quantity": request["requested_quantity"],
        "remaining_available": new_available,
        "total_allocated": new_allocated,
        "allocated_at": datetime.now(timezone.utc).isoformat(),
    }


def get_allocation_history(conn: sqlite3.Connection, limit: int = 100) -> list[dict[str, Any]]:
    return conn.execute(
        """
        SELECT a.id AS allocation_id,
               a.allocated_quantity,
               a.allocated_at,
               a.notes,
               r.id AS request_id,
               r.urgency,
               r.reason,
               res.id AS resource_id,
               res.name AS resource_name,
               res.category AS resource_category,
               u.id AS recipient_user_id,
               u.name AS recipient_name,
               u.email AS recipient_email,
               admin.id AS admin_id,
               admin.name AS admin_name,
               admin.email AS admin_email
        FROM allocations a
        JOIN requests r ON a.request_id = r.id
        JOIN resources res ON a.resource_id = res.id
        JOIN users u ON a.user_id = u.id
        JOIN users admin ON a.allocated_by_user_id = admin.id
        ORDER BY a.allocated_at DESC, a.id DESC
        LIMIT ?
        """,
        (limit,),
    ).fetchall()
