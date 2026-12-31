from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from ..database import db_session
from ..dependencies import get_current_user
from ..schemas import ResourceDemandCreate
from ..services.ranking_service import get_request_explanation, recalculate_rankings

router = APIRouter(prefix="/api/requests", tags=["requests"])


@router.post("", status_code=201)
@router.post("/", status_code=201)
def submit_request(payload: ResourceDemandCreate, current_user: dict = Depends(get_current_user)):
    user_id = current_user["id"]

    with db_session() as conn:
        resource = conn.execute("SELECT * FROM resources WHERE id = ?", (payload.resource_id,)).fetchone()
        if not resource:
            raise HTTPException(status_code=404, detail="Selected resource does not exist.")

        cursor = conn.execute(
            """
            INSERT INTO requests (
              user_id,
              resource_id,
              requested_quantity,
              urgency,
              reason,
              description,
              votes_count,
              priority_score,
              status
            ) VALUES (?, ?, ?, ?, ?, ?, 0, 0, 'pending')
            """,
            (
                user_id,
                payload.resource_id,
                payload.requested_quantity,
                payload.urgency,
                payload.reason,
                payload.description,
            ),
        )
        request_id = cursor.lastrowid
        recalculate_rankings(conn)
        created = get_request_explanation(conn, request_id)

    return {
        "message": "Resource request submitted successfully and queued in explainable ranking engine.",
        "request": created,
    }


@router.get("/my-requests")
def get_my_requests(current_user: dict = Depends(get_current_user)):
    user_id = current_user["id"]
    with db_session() as conn:
        rows = conn.execute(
            """
            SELECT r.id
            FROM requests r
            JOIN resources res ON r.resource_id = res.id
            WHERE r.user_id = ?
            ORDER BY
              CASE WHEN r.status = 'pending' THEN 0 ELSE 1 END,
              r.ranking_position ASC,
              r.created_at DESC,
              r.id DESC
            """,
            (user_id,),
        ).fetchall()
        enriched = [get_request_explanation(conn, row["id"]) for row in rows]
    return {"requests": [item for item in enriched if item is not None]}


@router.get("")
@router.get("/")
def list_requests(
    resource_id: Optional[int] = Query(default=None),
    urgency: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    current_user: dict = Depends(get_current_user),
):
    query = """
      SELECT r.id
      FROM requests r
      JOIN resources res ON r.resource_id = res.id
      JOIN users u ON r.user_id = u.id
      WHERE 1=1
    """
    params: list = []

    if resource_id is not None:
        query += " AND r.resource_id = ?"
        params.append(resource_id)
    if urgency:
        query += " AND r.urgency = ?"
        params.append(urgency.strip().lower())
    if status:
        query += " AND r.status = ?"
        params.append(status.strip().lower())
    if search:
        term = f"%{search.strip()}%"
        query += " AND (res.name LIKE ? OR r.reason LIKE ? OR u.name LIKE ?)"
        params.extend([term, term, term])

    query += """
      ORDER BY
        CASE WHEN r.status = 'pending' THEN 0 ELSE 1 END,
        r.ranking_position ASC,
        r.priority_score DESC,
        r.created_at DESC,
        r.id DESC
    """

    with db_session() as conn:
        rows = conn.execute(query, params).fetchall()
        enriched = [get_request_explanation(conn, row["id"]) for row in rows]
    return {"requests": [item for item in enriched if item is not None]}


@router.get("/{request_id}")
def get_request(request_id: int, current_user: dict = Depends(get_current_user)):
    with db_session() as conn:
        explanation = get_request_explanation(conn, request_id)
    if not explanation:
        raise HTTPException(status_code=404, detail="Request not found.")
    return {"request": explanation}
