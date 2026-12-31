from fastapi import APIRouter, Depends, HTTPException
from ..database import db_session
from ..dependencies import get_current_user, require_admin
from ..schemas import ResourceCreateRequest, ResourceUpdateRequest
from ..services.ranking_service import recalculate_rankings

router = APIRouter(prefix="/api/resources", tags=["resources"])


@router.get("")
@router.get("/")
def list_resources(current_user: dict = Depends(get_current_user)):
    with db_session() as conn:
        resources = conn.execute(
            """
            SELECT r.*,
                   (SELECT COUNT(*) FROM requests req WHERE req.resource_id = r.id AND req.status = 'pending') AS pending_requests_count,
                   (SELECT COUNT(*) FROM requests req WHERE req.resource_id = r.id AND req.status = 'allocated') AS fulfilled_requests_count
            FROM resources r
            ORDER BY r.name ASC
            """
        ).fetchall()
    return {"resources": resources}


@router.get("/{resource_id}")
def get_resource(resource_id: int, current_user: dict = Depends(get_current_user)):
    with db_session() as conn:
        resource = conn.execute("SELECT * FROM resources WHERE id = ?", (resource_id,)).fetchone()
    if not resource:
        raise HTTPException(status_code=404, detail="Resource not found.")
    return {"resource": resource}


@router.post("", status_code=201)
@router.post("/", status_code=201)
def create_resource(payload: ResourceCreateRequest, admin_user: dict = Depends(require_admin)):
    status = "out_of_stock" if payload.available_quantity == 0 else "available"
    allocated = payload.total_quantity - payload.available_quantity

    with db_session() as conn:
        cursor = conn.execute(
            """
            INSERT INTO resources (name, category, description, total_quantity, available_quantity, allocated_quantity, status)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                payload.name,
                payload.category,
                payload.description,
                payload.total_quantity,
                payload.available_quantity,
                allocated,
                status,
            ),
        )
        new_id = cursor.lastrowid
        new_resource = conn.execute("SELECT * FROM resources WHERE id = ?", (new_id,)).fetchone()
        recalculate_rankings(conn)

    return {
        "message": "Resource created successfully.",
        "resource": new_resource,
    }


@router.put("/{resource_id}")
def update_resource(
    resource_id: int,
    payload: ResourceUpdateRequest,
    admin_user: dict = Depends(require_admin),
):
    with db_session() as conn:
        existing = conn.execute("SELECT * FROM resources WHERE id = ?", (resource_id,)).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Resource not found.")

        new_total = payload.total_quantity if payload.total_quantity is not None else existing["total_quantity"]
        new_available = (
            payload.available_quantity
            if payload.available_quantity is not None
            else existing["available_quantity"]
        )

        if new_total < 0 or new_available < 0:
            raise HTTPException(status_code=400, detail="Quantities cannot be negative.")
        if new_available > new_total:
            raise HTTPException(status_code=400, detail="Available quantity cannot exceed total quantity.")

        calculated_allocated = max(0, new_total - new_available)
        new_status = payload.status or ("out_of_stock" if new_available == 0 else "available")

        conn.execute(
            """
            UPDATE resources
            SET name = ?,
                category = ?,
                description = ?,
                total_quantity = ?,
                available_quantity = ?,
                allocated_quantity = ?,
                status = ?,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
            """,
            (
                payload.name if payload.name is not None else existing["name"],
                payload.category if payload.category is not None else existing["category"],
                payload.description if payload.description is not None else existing["description"],
                new_total,
                new_available,
                calculated_allocated,
                new_status,
                resource_id,
            ),
        )
        updated = conn.execute("SELECT * FROM resources WHERE id = ?", (resource_id,)).fetchone()
        recalculate_rankings(conn)

    return {
        "message": "Resource updated successfully.",
        "resource": updated,
    }


@router.delete("/{resource_id}")
def delete_resource(resource_id: int, admin_user: dict = Depends(require_admin)):
    with db_session() as conn:
        resource = conn.execute("SELECT * FROM resources WHERE id = ?", (resource_id,)).fetchone()
        if not resource:
            raise HTTPException(status_code=404, detail="Resource not found.")

        active_requests = conn.execute(
            "SELECT COUNT(*) AS count FROM requests WHERE resource_id = ?",
            (resource_id,),
        ).fetchone()["count"]
        active_allocations = conn.execute(
            "SELECT COUNT(*) AS count FROM allocations WHERE resource_id = ?",
            (resource_id,),
        ).fetchone()["count"]

        if active_requests > 0 or active_allocations > 0:
            raise HTTPException(
                status_code=400,
                detail=(
                    f"Cannot delete resource '{resource['name']}' because it has "
                    f"{active_requests} request(s) and {active_allocations} allocation history record(s)."
                ),
            )

        conn.execute("DELETE FROM resources WHERE id = ?", (resource_id,))
        recalculate_rankings(conn)

    return {"message": f"Resource '{resource['name']}' deleted successfully."}
