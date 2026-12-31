import bcrypt
from fastapi import APIRouter, Depends, HTTPException
from ..database import db_session
from ..dependencies import generate_token, get_current_user
from ..schemas import LoginRequest, RegisterRequest

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/register", status_code=201)
def register(payload: RegisterRequest):
    assigned_role = "admin" if payload.role == "admin" else "user"
    pw_hash = bcrypt.hashpw(payload.password.encode("utf-8"), bcrypt.gensalt(rounds=10)).decode("utf-8")

    with db_session() as conn:
        existing = conn.execute(
            "SELECT id FROM users WHERE email = ?",
            (payload.email,),
        ).fetchone()
        if existing:
            raise HTTPException(status_code=409, detail="An account with this email already exists.")

        cursor = conn.execute(
            """
            INSERT INTO users (name, email, password_hash, role)
            VALUES (?, ?, ?, ?)
            """,
            (payload.name, payload.email, pw_hash, assigned_role),
        )
        user = {
            "id": cursor.lastrowid,
            "name": payload.name,
            "email": payload.email,
            "role": assigned_role,
        }

    token = generate_token(user)
    return {
        "message": "Account registered successfully.",
        "user": user,
        "token": token,
    }


@router.post("/login")
def login(payload: LoginRequest):
    with db_session() as conn:
        user = conn.execute(
            "SELECT * FROM users WHERE email = ?",
            (payload.email,),
        ).fetchone()

    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    stored_hash = user["password_hash"].encode("utf-8")
    if not bcrypt.checkpw(payload.password.encode("utf-8"), stored_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    safe_user = {
        "id": user["id"],
        "name": user["name"],
        "email": user["email"],
        "role": user["role"],
    }
    token = generate_token(safe_user)
    return {
        "message": "Logged in successfully.",
        "user": safe_user,
        "token": token,
    }


@router.get("/me")
def get_me(current_user: dict = Depends(get_current_user)):
    with db_session() as conn:
        user = conn.execute(
            "SELECT id, name, email, role, created_at FROM users WHERE id = ?",
            (current_user["id"],),
        ).fetchone()

    if not user:
        raise HTTPException(status_code=404, detail="User not found.")

    return {"user": user}


@router.get("/demo-accounts")
def get_demo_accounts():
    with db_session() as conn:
        users = conn.execute(
            "SELECT id, name, email, role FROM users ORDER BY id ASC LIMIT 10"
        ).fetchall()
    return {"accounts": users}
