import json
import os
import random
from typing import List, Dict, Optional


DATASET_PATH = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "..", "datasets", "interview_question_bank.json")
)

LEVEL_MAP = {
    "junior": "Fresher",
    "fresher": "Fresher",
    "entry": "Fresher",
    "mid": "Intermediate",
    "mid-level": "Intermediate",
    "midlevel": "Intermediate",
    "intermediate": "Intermediate",
    "senior": "Advanced",
    "advanced": "Advanced",
}

_SEED_CHECK_DONE = False


def _get_supabase():
    try:
        from app.database.supabase import supabase
        return supabase
    except Exception:
        return None


def _normalize_level(level: Optional[str]) -> Optional[str]:
    if not level:
        return None
    key = level.strip().lower()
    return LEVEL_MAP.get(key, level)


def _normalize_role(role: Optional[str]) -> Optional[str]:
    if not role:
        return None
    role = role.strip()
    return role if role else None


def _load_local_question_bank() -> List[Dict]:
    if not os.path.exists(DATASET_PATH):
        return []
    try:
        with open(DATASET_PATH, "r", encoding="utf-8") as f:
            data = json.load(f)
            return data if isinstance(data, list) else []
    except Exception:
        return []


def seed_question_bank(force: bool = False) -> dict:
    supabase = _get_supabase()
    if supabase is None:
        return {"status": "error", "detail": "Supabase is not configured"}

    rows = _load_local_question_bank()
    if not rows:
        return {"status": "error", "detail": "Local question bank file not found or empty"}

    if not force:
        try:
            existing = supabase.table("interview_question_bank").select("id").limit(1).execute()
            if existing.data:
                return {"status": "skipped", "inserted": 0}
        except Exception as e:
            return {"status": "error", "detail": f"Seed check failed: {e}"}
    else:
        try:
            supabase.table("interview_question_bank").delete().neq("id", "00000000-0000-0000-0000-000000000000").execute()
        except Exception as e:
            return {"status": "error", "detail": f"Clear failed: {e}"}

    payload = []
    for item in rows:
        payload.append({
            "source_id": item.get("id"),
            "role": item.get("role", ""),
            "level": item.get("level", ""),
            "topic": item.get("topic"),
            "question": item.get("question", ""),
            "answer": item.get("answer", ""),
            "difficulty": item.get("difficulty"),
            "keywords": item.get("keywords") or [],
            "jd_tags": item.get("jd_tags") or [],
            "skills": item.get("skills") or [],
        })

    inserted = 0
    for i in range(0, len(payload), 100):
        try:
            batch = payload[i:i + 100]
            supabase.table("interview_question_bank").insert(batch).execute()
            inserted += len(batch)
        except Exception as e:
            return {"status": "error", "detail": f"Seed insert failed: {e}", "inserted": inserted}

    return {"status": "ok", "inserted": inserted}


def _seed_question_bank_if_needed() -> None:
    global _SEED_CHECK_DONE
    if _SEED_CHECK_DONE:
        return

    supabase = _get_supabase()
    if supabase is None:
        return

    _SEED_CHECK_DONE = True
    result = seed_question_bank(force=False)
    if result.get("status") == "error":
        print(f"[QuestionBank] Seed skipped: {result.get('detail')}")


def _fetch_supabase_rows(role: Optional[str], level: Optional[str]) -> List[Dict]:
    supabase = _get_supabase()
    if supabase is None:
        return []

    _seed_question_bank_if_needed()

    try:
        query = supabase.table("interview_question_bank").select(
            "id, source_id, role, level, topic, question, answer, difficulty, keywords, jd_tags, skills"
        )
        if role:
            query = query.ilike("role", f"%{role}%")
        if level:
            query = query.ilike("level", f"%{level}%")
        response = query.execute()
        return response.data or []
    except Exception as e:
        print(f"[QuestionBank] Supabase fetch skipped: {e}")
        return []


def _filter_rows(rows: List[Dict], role: Optional[str], level: Optional[str]) -> List[Dict]:
    filtered = rows
    if role:
        filtered = [r for r in filtered if (r.get("role") or "").lower() == role.lower()]
    if level:
        filtered = [r for r in filtered if (r.get("level") or "").lower() == level.lower()]
    return filtered


def _dedupe_questions(rows: List[Dict]) -> List[Dict]:
    seen = set()
    unique = []
    for row in rows:
        q = (row.get("question") or row.get("question_text") or "").strip()
        if not q:
            continue
        key = q.lower()
        if key in seen:
            continue
        seen.add(key)
        unique.append(row)
    return unique


def _as_list(value) -> List[str]:
    if value is None:
        return []
    if isinstance(value, list):
        return value
    if isinstance(value, str):
        return [value]
    return []


async def generate_questions(role: str, experience_level: str = "mid", count: int = 5):
    role_value = _normalize_role(role)
    level_value = _normalize_level(experience_level)

    rows = _fetch_supabase_rows(role_value, level_value)
    if not rows:
        rows = _fetch_supabase_rows(None, level_value)
    if not rows:
        rows = _fetch_supabase_rows(role_value, None)
    if not rows:
        rows = _load_local_question_bank()

    if rows:
        rows = _filter_rows(rows, role_value, level_value) or rows
        rows = _dedupe_questions(rows)
        random.shuffle(rows)
        rows = rows[:count]

    if not rows:
        return [{"question": "Can you describe your experience?", "expected_answer": "General experience"}]

    questions = []
    for row in rows:
        questions.append({
            "question_id": row.get("id"),
            "question_bank_id": row.get("id"),
            "question": row.get("question") or row.get("question_text"),
            "expected_answer": row.get("answer") or row.get("expected_answer") or "",
            "difficulty": row.get("difficulty"),
            "role": row.get("role"),
            "level": row.get("level"),
            "topic": row.get("topic"),
            "keywords": _as_list(row.get("keywords")),
            "jd_tags": _as_list(row.get("jd_tags")),
            "skills": _as_list(row.get("skills")),
        })

    return questions
