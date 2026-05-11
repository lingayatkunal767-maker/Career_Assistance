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
npm install
npm run dev
```

Open http://localhost:3000

### Backend

```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Set required environment variables in your local `.env` files:
- Frontend: `.env.local` (Clerk keys)
- Backend: `backend/.env` (Supabase, Gemini, Sarvam)

## Data

- Interview question bank: `backend/datasets/interview_question_bank.json`
- Supabase migrations: `supabase/migrations/`

## Interview Scoring Logic (0-10)

The interview answer score is based on keyword overlap between the user answer and the reference content (expected answer + keywords + topic + skills + JD tags). Implementation lives in [backend/app/services/evaluation_service.py](backend/app/services/evaluation_service.py).

- The answer and reference are tokenized (lowercased, punctuation removed, stopwords removed).
- Match ratio is computed as $\frac{|overlap|}{|reference|}$.
- Score is $round(match\_ratio \times 10)$, clamped to 0-10.
- If any keyword matches, the score is bumped to at least 4 (unless the answer is too short).
- Answers shorter than 3 tokens are marked incorrect.
- If reference tokens are empty, the score defaults to 5.

**Examples (4 matched keywords):**
- Total reference keywords = 10 → score = round(4/10 × 10) = 4/10
- Total reference keywords = 8 → score = round(4/8 × 10) = 5/10
- Total reference keywords = 5 → score = round(4/5 × 10) = 8/10
- If at least 1 keyword matches, the score will not drop below 4 (unless the answer is too short).

## Documentation

- Quick start: [QUICKSTART.md](QUICKSTART.md)
- Project structure: [PROJECT_STRUCTURE.md](PROJECT_STRUCTURE.md)
- Testing guide: [TESTING.md](TESTING.md)
- Deployment: [DEPLOYMENT.md](DEPLOYMENT.md)
