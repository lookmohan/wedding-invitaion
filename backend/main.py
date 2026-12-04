"""
Wedding Invitation – Python FastAPI Backend
Handles: RSVP submissions, Wishes submissions, Admin read APIs
Database: SQLite (via aiosqlite)
"""

import os
import re
import sqlite3
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import Literal, Optional

from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, field_validator

# ── Config ────────────────────────────────────────────────────────────────────
DB_PATH    = os.getenv("DB_PATH", "wedding.db")
ADMIN_KEY  = os.getenv("ADMIN_API_KEY", "change-me-in-production")
FRONTEND_ORIGIN = os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")

# ── Database setup ────────────────────────────────────────────────────────────
def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    with get_db() as conn:
        conn.executescript("""
            CREATE TABLE IF NOT EXISTS rsvps (
                id        INTEGER PRIMARY KEY AUTOINCREMENT,
                name      TEXT    NOT NULL,
                phone     TEXT,
                attending TEXT    NOT NULL,
                guests    INTEGER DEFAULT 0,
                events    TEXT    DEFAULT '',
                created_at TEXT   NOT NULL
            );

            CREATE TABLE IF NOT EXISTS wishes (
                id         INTEGER PRIMARY KEY AUTOINCREMENT,
                name       TEXT    NOT NULL,
                message    TEXT    NOT NULL,
                status     TEXT    DEFAULT 'pending',
                created_at TEXT    NOT NULL
            );
        """)

# ── App lifecycle ─────────────────────────────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    print(f"✅  Database ready at {DB_PATH}")
    yield

app = FastAPI(title="Wedding Invitation API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_ORIGIN, "http://localhost:5173", "http://localhost:4173"],
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)

# ── Helpers ───────────────────────────────────────────────────────────────────
def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()

def clean(s: str) -> str:
    """Strip HTML tags and control characters."""
    s = re.sub(r"<[^>]*>", "", s)
    s = re.sub(r"[\x00-\x1f\x7f]", " ", s)
    return s.strip()

def require_admin(request: Request):
    key = request.headers.get("X-Admin-Key") or request.query_params.get("key")
    if key != ADMIN_KEY:
        raise HTTPException(status_code=401, detail="Unauthorized")

# ── Schemas ───────────────────────────────────────────────────────────────────
PHONE_RE = re.compile(r"^[+\d][\d\s\-]{6,16}$")

class RSVPPayload(BaseModel):
    name:      str
    phone:     Optional[str] = ""
    attending: Literal["yes", "no"]
    guests:    int           = 0
    events:    list[str]     = []

    @field_validator("name")
    @classmethod
    def validate_name(cls, v):
        v = clean(v)
        if len(v) < 2:
            raise ValueError("Name too short")
        return v[:60]

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v):
        if v and not PHONE_RE.match(v):
            raise ValueError("Invalid phone number")
        return v or ""

    @field_validator("guests")
    @classmethod
    def validate_guests(cls, v):
        return max(0, min(v, 50))

    @field_validator("events")
    @classmethod
    def validate_events(cls, v):
        allowed = {"engagement", "reception", "ceremony"}
        return [e for e in v if e in allowed][:10]


class WishPayload(BaseModel):
    name:    str
    message: str

    @field_validator("name")
    @classmethod
    def validate_name(cls, v):
        v = clean(v)
        if len(v) < 2:
            raise ValueError("Name too short")
        return v[:60]

    @field_validator("message")
    @classmethod
    def validate_message(cls, v):
        v = clean(v)
        if len(v) < 2 or len(v) > 500:
            raise ValueError("Message must be 2–500 characters")
        return v


# ── Public endpoints ──────────────────────────────────────────────────────────
@app.get("/", tags=["health"])
def root():
    return {"status": "ok", "service": "Wedding Invitation API"}


@app.post("/api/rsvp", status_code=201, tags=["public"])
def submit_rsvp(payload: RSVPPayload):
    """Accept a guest RSVP."""
    events_str = ",".join(payload.events)
    with get_db() as conn:
        conn.execute(
            """INSERT INTO rsvps (name, phone, attending, guests, events, created_at)
               VALUES (?, ?, ?, ?, ?, ?)""",
            (payload.name, payload.phone, payload.attending,
             payload.guests, events_str, now_iso()),
        )
    return {"message": "RSVP received. Thank you!"}


@app.post("/api/wishes", status_code=201, tags=["public"])
def submit_wish(payload: WishPayload):
    """Accept a guest's wedding wish."""
    with get_db() as conn:
        conn.execute(
            """INSERT INTO wishes (name, message, status, created_at)
               VALUES (?, ?, 'pending', ?)""",
            (payload.name, payload.message, now_iso()),
        )
    return {"message": "Wish received. Thank you!"}


# ── Admin endpoints ───────────────────────────────────────────────────────────
@app.get("/admin/rsvps", tags=["admin"])
def list_rsvps(
    request: Request,
    attending: Optional[str] = Query(None),
    limit: int = Query(100, le=500),
    offset: int = 0,
):
    """List all RSVPs. Pass ?key=<ADMIN_API_KEY> or X-Admin-Key header."""
    require_admin(request)
    with get_db() as conn:
        if attending:
            rows = conn.execute(
                "SELECT * FROM rsvps WHERE attending=? ORDER BY id DESC LIMIT ? OFFSET ?",
                (attending, limit, offset),
            ).fetchall()
            total = conn.execute(
                "SELECT COUNT(*) FROM rsvps WHERE attending=?", (attending,)
            ).fetchone()[0]
        else:
            rows = conn.execute(
                "SELECT * FROM rsvps ORDER BY id DESC LIMIT ? OFFSET ?",
                (limit, offset),
            ).fetchall()
            total = conn.execute("SELECT COUNT(*) FROM rsvps").fetchone()[0]

    return {
        "total": total,
        "offset": offset,
        "limit": limit,
        "rsvps": [dict(r) for r in rows],
    }


@app.get("/admin/wishes", tags=["admin"])
def list_wishes(
    request: Request,
    status: Optional[str] = Query(None),
    limit: int = Query(100, le=500),
    offset: int = 0,
):
    """List all wishes. Optionally filter by status=pending|approved."""
    require_admin(request)
    with get_db() as conn:
        if status:
            rows = conn.execute(
                "SELECT * FROM wishes WHERE status=? ORDER BY id DESC LIMIT ? OFFSET ?",
                (status, limit, offset),
            ).fetchall()
            total = conn.execute(
                "SELECT COUNT(*) FROM wishes WHERE status=?", (status,)
            ).fetchone()[0]
        else:
            rows = conn.execute(
                "SELECT * FROM wishes ORDER BY id DESC LIMIT ? OFFSET ?",
                (limit, offset),
            ).fetchall()
            total = conn.execute("SELECT COUNT(*) FROM wishes").fetchone()[0]

    return {
        "total": total,
        "offset": offset,
        "limit": limit,
        "wishes": [dict(r) for r in rows],
    }


@app.post("/admin/wishes/{wish_id}/approve", tags=["admin"])
def approve_wish(wish_id: int, request: Request):
    """Mark a wish as approved."""
    require_admin(request)
    with get_db() as conn:
        result = conn.execute(
            "UPDATE wishes SET status='approved' WHERE id=?", (wish_id,)
        )
        if result.rowcount == 0:
            raise HTTPException(status_code=404, detail="Wish not found")
    return {"message": f"Wish {wish_id} approved"}


@app.get("/admin/stats", tags=["admin"])
def get_stats(request: Request):
    """Summary stats for the admin dashboard."""
    require_admin(request)
    with get_db() as conn:
        total_rsvp    = conn.execute("SELECT COUNT(*) FROM rsvps").fetchone()[0]
        attending_yes = conn.execute(
            "SELECT COUNT(*) FROM rsvps WHERE attending='yes'"
        ).fetchone()[0]
        attending_no  = conn.execute(
            "SELECT COUNT(*) FROM rsvps WHERE attending='no'"
        ).fetchone()[0]
        total_guests  = conn.execute(
            "SELECT COALESCE(SUM(guests),0) FROM rsvps WHERE attending='yes'"
        ).fetchone()[0]
        wishes_pending  = conn.execute(
            "SELECT COUNT(*) FROM wishes WHERE status='pending'"
        ).fetchone()[0]
        wishes_approved = conn.execute(
            "SELECT COUNT(*) FROM wishes WHERE status='approved'"
        ).fetchone()[0]
        event_counts = conn.execute(
            "SELECT events FROM rsvps WHERE attending='yes' AND events!=''"
        ).fetchall()

    # Count per-event attendance
    events = {"engagement": 0, "reception": 0, "ceremony": 0}
    for row in event_counts:
        for ev in (row[0] or "").split(","):
            if ev in events:
                events[ev] += 1

    return {
        "rsvp": {
            "total": total_rsvp,
            "attending_yes": attending_yes,
            "attending_no": attending_no,
            "total_guests": total_guests,
        },
        "events": events,
        "wishes": {
            "pending": wishes_pending,
            "approved": wishes_approved,
        },
    }
