from fastapi import APIRouter, Depends, HTTPException
from ..database import db_session
from ..dependencies import get_current_user
from ..services.ranking_service import get_request_explanation, recalculate_rankings

router = APIRouter(prefix="/api/votes", tags=["votes"])


@router.get("/my-votes")
def get_my_votes(current_user: dict = Depends(get_current_user)):
    with db_session() as conn:
        rows = conn.execute(
            "SELECT request_id FROM votes WHERE user_id = ?",
            (current_user["id"],),
        ).fetchall()
    return {"votedRequestIds": [row["request_id"] for row in rows]}


@router.post("/{request_id}")
def cast_vote(request_id: int, current_user: dict = Depends(get_current_user)):
    user_id = current_user["id"]

    with db_session() as conn:
        request_row = conn.execute("SELECT * FROM requests WHERE id = ?", (request_id,)).fetchone()
        if not request_row:
            raise HTTPException(status_code=404, detail="Request not found.")

        if request_row["status"] != "pending":
            raise HTTPException(
                status_code=400,
                detail=f"Cannot vote on a request with status '{request_row['status']}'.",
            )

        if request_row["user_id"] == user_id:
            raise HTTPException(status_code=400, detail="You cannot vote for your own request.")

        existing_vote = conn.execute(
            "SELECT id FROM votes WHERE user_id = ? AND request_id = ?",
            (user_id, request_id),
        ).fetchone()
        if existing_vote:
            raise HTTPException(status_code=409, detail="You have already voted for this request.")

        conn.execute(
            "INSERT INTO votes (user_id, request_id) VALUES (?, ?)",
            (user_id, request_id),
        )
        conn.execute(
            "UPDATE requests SET votes_count = votes_count + 1 WHERE id = ?",
            (request_id,),
        )
        recalculate_rankings(conn)
        updated_request = get_request_explanation(conn, request_id)

    return {
        "message": "Vote cast successfully!",
        "request": updated_request,
        "voted": True,
    }


@router.delete("/{request_id}")
def withdraw_vote(request_id: int, current_user: dict = Depends(get_current_user)):
    user_id = current_user["id"]

    with db_session() as conn:
        request_row = conn.execute("SELECT * FROM requests WHERE id = ?", (request_id,)).fetchone()
        if not request_row:
            raise HTTPException(status_code=404, detail="Request not found.")

        if request_row["status"] != "pending":
            raise HTTPException(
                status_code=400,
                detail=f"Cannot withdraw vote on a request with status '{request_row['status']}'.",
            )

        existing_vote = conn.execute(
            "SELECT id FROM votes WHERE user_id = ? AND request_id = ?",
            (user_id, request_id),
        ).fetchone()
        if not existing_vote:
            raise HTTPException(status_code=404, detail="You have not voted for this request.")

        conn.execute("DELETE FROM votes WHERE id = ?", (existing_vote["id"],))
        conn.execute(
            "UPDATE requests SET votes_count = MAX(0, votes_count - 1) WHERE id = ?",
            (request_id,),
        )
        recalculate_rankings(conn)
        updated_request = get_request_explanation(conn, request_id)

    return {
        "message": "Vote removed.",
        "request": updated_request,
        "voted": False,
    }
