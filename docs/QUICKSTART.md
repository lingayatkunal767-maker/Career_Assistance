# Quick Start Guide

## 1) Install Frontend Dependencies

```bash
cd frontend
npm install
```

## 2) Start Frontend

```bash
cd frontend
npm run dev
```

Or from the repo root:

```bash
npm run dev
```

Open http://localhost:3000

## 3) Start Backend

```bash
cd backend
pip install -r requirements.txt
python run.py
```

## 4) Configure Environment Variables

- Frontend: `.env.local` (Clerk keys)
- Backend: `backend/.env` (Supabase, Gemini, Sarvam)

## First Run Checklist

1. Sign in via Clerk on the landing page.
2. Open the dashboard to verify auth sync.
3. Start an interview session and answer a few questions.
4. Upload a resume and job description to test the matcher.
