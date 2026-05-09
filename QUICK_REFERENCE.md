# Quick Reference

## Frontend Routes

- `/` - Landing page
- `/dashboard` - Authenticated dashboard
- `/interview-coach` - Interview setup
- `/interview-coach/session` - Live session
- `/resume-matcher` - Resume analysis

## Backend Routes

- `/interview/start` - Create interview session
- `/interview/submit-answer` - Score answer
- `/interview/feedback` - Final feedback
- `/resume/analyze` - Resume analysis
- `/sarvam/tts` - Text to speech
- `/sarvam/stt` - Speech to text

## Commands

```bash
npm run dev
```

```bash
cd backend
uvicorn app.main:app --reload --port 8000
```
