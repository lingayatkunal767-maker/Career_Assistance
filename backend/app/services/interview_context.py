from __future__ import annotations

from time import time
from typing import Dict, List, Optional


# In-memory session context for resume-driven interviews.
# This keeps the uploaded resume text available for scoring later via session_id.
# It is intentionally simple: best-effort cache for a single backend process.

_MAX_SESSIONS = 200
_TTL_SECONDS = 60 * 60  # 1 hour

_store: Dict[str, dict] = {}
_order: List[str] = []


def _cleanup(now: Optional[float] = None) -> None:
    now = now or time()

    # Remove expired
    expired = []
    for sid, ctx in _store.items():
        created_at = ctx.get("created_at") or 0
        if now - created_at > _TTL_SECONDS:
            expired.append(sid)

    for sid in expired:
        _store.pop(sid, None)

    if expired:
        alive = set(_store.keys())
        global _order
        _order = [sid for sid in _order if sid in alive]

    # Enforce max size
    while len(_store) > _MAX_SESSIONS and _order:
        oldest = _order.pop(0)
        _store.pop(oldest, None)


def set_resume_context(
    session_id: str,
    clerk_id: Optional[str],
    resume_text: str,
    resume_id: Optional[str] = None,
    resume_keywords: Optional[List[str]] = None,
) -> None:
    if not session_id or not resume_text:
        return

    now = time()
    _cleanup(now)

    if session_id not in _store:
        _order.append(session_id)

    _store[session_id] = {
        "clerk_id": clerk_id,
        "resume_id": resume_id,
        "resume_text": resume_text,
        "resume_keywords": resume_keywords or [],
        "created_at": now,
    }


def get_resume_text(session_id: Optional[str]) -> Optional[str]:
    if not session_id:
        return None

    _cleanup()
    ctx = _store.get(session_id)
    if not ctx:
        return None

    return ctx.get("resume_text")


def get_resume_keywords(session_id: Optional[str]) -> Optional[List[str]]:
    if not session_id:
        return None

    _cleanup()
    ctx = _store.get(session_id)
    if not ctx:
        return None

    value = ctx.get("resume_keywords")
    return value if isinstance(value, list) else None
