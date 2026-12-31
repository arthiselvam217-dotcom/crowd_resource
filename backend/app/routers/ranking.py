from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from ..database import db_session
from ..dependencies import get_current_user
from ..services.ranking_service import WEIGHTS, get_request_explanation, recalculate_rankings

router = APIRouter(prefix="/api/ranking", tags=["ranking"])


@router.get("")
@router.get("/")
def get_leaderboard(
    resource_id: Optional[int] = Query(default=None),
    current_user: dict = Depends(get_current_user),
):
    with db_session() as conn:
        ranked_all = recalculate_rankings(conn)

    filtered = ranked_all
    if resource_id is not None:
        filtered = [r for r in ranked_all if r["resource_id"] == resource_id]

    return {
        "total": len(filtered),
        "weights": WEIGHTS,
        "ranking": filtered,
    }


@router.get("/explain/{request_id}")
def get_explanation(request_id: int, current_user: dict = Depends(get_current_user)):
    with db_session() as conn:
        explanation = get_request_explanation(conn, request_id)

    if not explanation:
        raise HTTPException(status_code=404, detail="Request not found.")

    return {"explanation": explanation}
