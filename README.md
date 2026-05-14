# CareerPath - Career Assistance Platform

A career assistance platform that combines a Next.js frontend with a FastAPI backend for interview coaching and resume matching.

## Features

- **Clerk Authentication**: Secure sign-in with hosted UI and session sync to Supabase
- **Interview Coach**: Role-based mock interviews with scoring and feedback
- **Resume Matcher**: Compares a resume to a job description and surfaces gaps
- **Theme Toggle**: Dark and light modes
- **Responsive UI**: Desktop sidebar and mobile navigation

## Tech Stack

- **Frontend**: Next.js 15, React 19, Tailwind CSS, Motion
- **Auth**: Clerk
- **Backend**: FastAPI, Python
- **AI**: Google Gemini (resume analysis), Sarvam (STT/TTS)
- **Storage**: Supabase

## Getting Started

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Or from the repo root:

```bash
npm run dev
```

Open http://localhost:3000

### Backend

```bash
cd backend
pip install -r requirements.txt
python run.py
```

Set required environment variables in your local `.env` files:
- Frontend: `.env.local` (Clerk keys)
- Backend: `backend/.env` (Supabase, Gemini, Sarvam)

## Data

- Interview question bank: `backend/datasets/interview_question_bank.json`
- Supabase migrations: `supabase/migrations/`

## Repo Structure

- `frontend/` - Next.js app (App Router)
- `backend/` - FastAPI app
- `supabase/` - database schema + migrations
- `docs/` - quickstart/reference docs
- `legacy_frontend_root/` - backup of the previous root frontend layout

## Interview Scoring Logic (0-10)

Interview scoring is deterministic and based on real overlap signals from the speech-to-text transcript. Implementation lives in [backend/app/services/evaluation_service.py](backend/app/services/evaluation_service.py).

- Tokens are normalized (lowercased, punctuation removed, stopwords removed).
- `match_score` is computed from overlap between answer tokens and reference tokens (expected answer + keywords + topic + skills + JD tags + question).
- If a resume is used, `resume_match_score` is computed from how many extracted resume skills/keywords appear in the transcript.
- Final score is computed from a weighted mix of reference overlap, resume overlap (when available), and an answer-quality signal.

## Documentation

- Quick start: [docs/QUICKSTART.md](docs/QUICKSTART.md)
- Quick reference: [docs/QUICK_REFERENCE.md](docs/QUICK_REFERENCE.md)
