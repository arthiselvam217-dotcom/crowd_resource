import sqlite3
from contextlib import contextmanager
from pathlib import Path
from .config import DB_PATH


def dict_factory(cursor, row):
    return {col[0]: row[idx] for idx, col in enumerate(cursor.description)}


def get_connection(db_path: Path | None = None) -> sqlite3.Connection:
    target = db_path or DB_PATH
    target.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(target), check_same_thread=False, timeout=15.0)
    conn.row_factory = dict_factory
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


@contextmanager
def db_session(db_path: Path | None = None):
    conn = get_connection(db_path)
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_schema(conn: sqlite3.Connection | None = None):
    own_conn = conn is None
    target_conn = conn or get_connection()
    try:
        target_conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              name TEXT NOT NULL,
              email TEXT UNIQUE NOT NULL,
              password_hash TEXT NOT NULL,
              role TEXT NOT NULL DEFAULT 'user',
              created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS resources (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              name TEXT NOT NULL,
              category TEXT NOT NULL,
              description TEXT,
              total_quantity INTEGER NOT NULL,
              available_quantity INTEGER NOT NULL,
              allocated_quantity INTEGER NOT NULL DEFAULT 0,
              status TEXT NOT NULL DEFAULT 'available',
              created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
              updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS requests (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              user_id INTEGER NOT NULL,
              resource_id INTEGER NOT NULL,
              requested_quantity INTEGER NOT NULL,
              urgency TEXT NOT NULL,
              reason TEXT NOT NULL,
              description TEXT,
              votes_count INTEGER NOT NULL DEFAULT 0,
              priority_score REAL NOT NULL DEFAULT 0,
              ranking_position INTEGER DEFAULT NULL,
              status TEXT NOT NULL DEFAULT 'pending',
              created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
              allocated_at DATETIME DEFAULT NULL,
              FOREIGN KEY(user_id) REFERENCES users(id),
              FOREIGN KEY(resource_id) REFERENCES resources(id)
            );

            CREATE TABLE IF NOT EXISTS votes (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              user_id INTEGER NOT NULL,
              request_id INTEGER NOT NULL,
              created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
              UNIQUE(user_id, request_id),
              FOREIGN KEY(user_id) REFERENCES users(id),
              FOREIGN KEY(request_id) REFERENCES requests(id)
            );

            CREATE TABLE IF NOT EXISTS allocations (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              request_id INTEGER NOT NULL,
              resource_id INTEGER NOT NULL,
              user_id INTEGER NOT NULL,
              allocated_quantity INTEGER NOT NULL,
              allocated_by_user_id INTEGER NOT NULL,
              notes TEXT,
              allocated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
              FOREIGN KEY(request_id) REFERENCES requests(id),
              FOREIGN KEY(resource_id) REFERENCES resources(id),
              FOREIGN KEY(user_id) REFERENCES users(id),
              FOREIGN KEY(allocated_by_user_id) REFERENCES users(id)
            );
            """
        )
        target_conn.commit()
    finally:
        if own_conn:
            target_conn.close()
