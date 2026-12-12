"""Small self-contained authentication store for the hackathon MVP."""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import secrets
import sqlite3
import time
from pathlib import Path
from typing import Any


AUTH_DB_PATH = Path(__file__).resolve().parent.parent / "data" / "users.db"
AUTH_DB_PATH.parent.mkdir(parents=True, exist_ok=True)
TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7


def init_auth_db() -> None:
    with sqlite3.connect(AUTH_DB_PATH) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
            """
        )
        conn.commit()


def _password_hash(password: str, salt: bytes | None = None) -> str:
    salt = salt or secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 240_000)
    return f"{salt.hex()}${digest.hex()}"


def _password_matches(password: str, stored_hash: str) -> bool:
    try:
        salt_hex, digest_hex = stored_hash.split("$", 1)
        expected = bytes.fromhex(digest_hex)
        actual = hashlib.pbkdf2_hmac(
            "sha256", password.encode(), bytes.fromhex(salt_hex), 240_000
        )
        return hmac.compare_digest(actual, expected)
    except (ValueError, TypeError):
        return False


def create_user(name: str, email: str, password: str) -> dict[str, Any]:
    user_id = secrets.token_urlsafe(12)
    normalized_email = email.strip().lower()
    with sqlite3.connect(AUTH_DB_PATH) as conn:
        try:
            conn.execute(
                "INSERT INTO users (id, name, email, password_hash) VALUES (?, ?, ?, ?)",
                (user_id, name.strip(), normalized_email, _password_hash(password)),
            )
            conn.commit()
        except sqlite3.IntegrityError as exc:
            raise ValueError("An account with this email already exists") from exc
    return {"id": user_id, "name": name.strip(), "email": normalized_email}


def authenticate_user(email: str, password: str) -> dict[str, Any] | None:
    normalized_email = email.strip().lower()
    with sqlite3.connect(AUTH_DB_PATH) as conn:
        row = conn.execute(
            "SELECT id, name, email, password_hash FROM users WHERE email = ?",
            (normalized_email,),
        ).fetchone()
    if not row or not _password_matches(password, row[3]):
        return None
    return {"id": row[0], "name": row[1], "email": row[2]}


def _secret() -> bytes:
    return os.getenv("BOLOREADER_AUTH_SECRET", "local-development-secret").encode()


def create_token(user: dict[str, Any]) -> str:
    payload = {"sub": user["id"], "exp": int(time.time()) + TOKEN_TTL_SECONDS}
    encoded = base64.urlsafe_b64encode(json.dumps(payload, separators=(",", ":")).encode()).rstrip(b"=")
    signature = hmac.new(_secret(), encoded, hashlib.sha256).digest()
    return f"{encoded.decode()}.{base64.urlsafe_b64encode(signature).decode().rstrip('=')}"


def verify_token(token: str) -> str | None:
    try:
        encoded, signature = token.split(".", 1)
        expected = hmac.new(_secret(), encoded.encode(), hashlib.sha256).digest()
        provided = base64.urlsafe_b64decode(signature + "=" * (-len(signature) % 4))
        if not hmac.compare_digest(provided, expected):
            return None
        payload = json.loads(base64.urlsafe_b64decode(encoded + "=" * (-len(encoded) % 4)))
        if int(payload["exp"]) < int(time.time()):
            return None
        return str(payload["sub"])
    except (ValueError, KeyError, TypeError, json.JSONDecodeError):
        return None


def get_user_by_id(user_id: str) -> dict[str, Any] | None:
    with sqlite3.connect(AUTH_DB_PATH) as conn:
        row = conn.execute(
            "SELECT id, name, email FROM users WHERE id = ?", (user_id,)
        ).fetchone()
    return {"id": row[0], "name": row[1], "email": row[2]} if row else None
