import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = BASE_DIR.parent

load_dotenv(BASE_DIR / ".env")
load_dotenv(PROJECT_ROOT / ".env")

PORT = int(os.getenv("PORT", "5000"))
NODE_ENV = os.getenv("NODE_ENV", "production")
JWT_SECRET = os.getenv("JWT_SECRET", "resource-allocator-secret-key-2026-super-secure")
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_DAYS = 7

DATA_DIR = BASE_DIR / "data"
DB_PATH = Path(os.getenv("DB_PATH", str(DATA_DIR / "allocator.sqlite")))
FRONTEND_DIST_DIR = PROJECT_ROOT / "frontend" / "dist"
