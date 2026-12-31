from typing import Optional
from fastapi import APIRouter, Body, Depends, HTTPException, Query
from ..database import db_session
from ..dependencies import get_current_user, require_admin
from ..schemas import AllocationCreateRequest
from ..services.allocation_service import AllocationError, allocate_request, get_allocation_history

router = APIRouter(prefix="/api/allocations", tags=["allocations"])


@router.get("/history")
def allocation_history(
    limit: int = Query(default=100, ge=1, le=500),
    current_user: dict = Depends(get_current_user),
):
    with db_session() as conn:
        history = get_allocation_history(conn, limit)
    return {
        "total": len(history),
        "history": history,
    }


@router.post("/{request_id}")
def execute_allocation(
    request_id: int,
    payload: Optional[AllocationCreateRequest] = Body(default=None),
    admin_user: dict = Depends(require_admin),
):
    notes = (payload.notes if payload else "") or f"Approved and allocated by Admin ({admin_user['name']})"
    with db_session() as conn:
        try:
            allocation = allocate_request(
                conn=conn,
                request_id=request_id,
                admin_user_id=admin_user["id"],
                notes=notes,
            )
        except AllocationError as exc:
            raise HTTPException(status_code=exc.status_code, detail=exc.message)

    return {
        "message": f"Resource '{allocation['resource_name']}' successfully allocated! ({allocation['allocated_quantity']} units).",
        "allocation": allocation,
    }
