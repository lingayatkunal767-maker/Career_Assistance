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

## Documentation

- Quick start: [QUICKSTART.md](QUICKSTART.md)
- Project structure: [PROJECT_STRUCTURE.md](PROJECT_STRUCTURE.md)
- Testing guide: [TESTING.md](TESTING.md)
- Deployment: [DEPLOYMENT.md](DEPLOYMENT.md)
