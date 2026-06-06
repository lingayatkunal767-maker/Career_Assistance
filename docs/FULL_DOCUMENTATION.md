# Career Assistance Project - Comprehensive Documentation

This document serves as the exhaustive and definitive reference for the Career Assistance platform. It encompasses every detail of the system architecture, folder structures, frontend components, backend endpoints, database schemas, environment configurations, and the underlying AI evaluation logic.

---

## 1. System Architecture & High-Level Overview

The Career Assistance Platform is a dual-tier web application designed to help candidates prepare for technical and behavioral interviews while tailoring their resumes to specific job descriptions. 

### Core Components
- **Frontend**: Next.js 15 (App Router) client application providing the user interface.
- **Backend**: FastAPI Python server handling computationally heavy tasks, document parsing, and AI interactions.
- **Database**: Supabase (PostgreSQL) storing users, sessions, resumes, and interview feedback.
- **Authentication**: Clerk integrated on the frontend and synced with Supabase for secure session management.

### AI & ML Integrations
- **Groq (Llama-3.3-70b-versatile)**: Used for rapid generation of interview questions and evaluation of candidate answers.
- **Sarvam AI**: Used for Speech-to-Text (STT) during audio-based mock interviews.
- **Scikit-learn & Sentence Transformers**: Utilized for deterministic NLP parsing and calculating ATS score matches.

### Request Flow Example (Mock Interview)
1. User authenticates via Clerk on the Next.js frontend.
2. User selects "Target Role" and uploads a Resume.
3. Frontend sends a `POST /interview/start-with-resume` request.
4. Backend parses the PDF, queries Groq to generate 5 customized questions, and returns a `session_id`.
5. User answers a question using their microphone.
6. Audio blob is sent to `POST /interview/evaluate-audio`.
7. Backend uses Sarvam STT to transcribe the audio to text.
8. Transcribed text is evaluated by Groq for Technical Accuracy, Communication, Confidence, and Completeness.
9. Backend saves the metrics to Supabase and returns the JSON feedback to the Frontend.

---

## 2. Project Folder Structure

### Root Directory
```text
Career_Assistance/
├── backend/            # FastAPI Application
├── frontend/           # Next.js Application
├── supabase/           # Supabase Database Migrations
├── docs/               # Documentation folder
├── README.md           # Project introduction
└── package.json        # Root package commands
```

### Frontend Structure (`frontend/`)
```text
frontend/
├── app/
│   ├── activity/       # User activity history page
│   ├── api/            # Next.js API routes (if any)
│   ├── dashboard/      # Main authenticated dashboard
│   ├── interview-coach/# Interview setup and live session pages
│   ├── resume-matcher/ # ATS Resume scanner page
│   ├── settings/       # User settings page
│   ├── signin/         # Clerk sign-in page
│   ├── globals.css     # Global Tailwind styles
│   └── layout.js       # Root layout with ClerkProvider
├── components/
│   ├── ATSScore.jsx    # Visual donut chart for ATS score
│   ├── DotField.js     # Animated dot matrix background
│   ├── ResumeUpload.jsx# Drag-and-drop file uploader
│   ├── SkillGap.jsx    # Component highlighting missing skills
│   └── ThemeToggle.js  # Dark/Light mode switcher
├── tailwind.config.js  # Tailwind CSS configuration
└── next.config.js      # Next.js configuration
```

### Backend Structure (`backend/`)
```text
backend/
├── app/
│   ├── main.py                 # FastAPI application entry point
│   ├── config.py               # Environment variable loader
│   ├── database/               # Supabase connection utilities
│   ├── routes/
│   │   ├── health.py           # Healthcheck endpoint
│   │   ├── interview.py        # Interview generation & evaluation endpoints
│   │   ├── resume.py           # Resume parsing & ATS scoring endpoints
│   │   ├── sarvam.py           # Sarvam AI STT/TTS endpoints
│   │   └── feedback.py         # Final session feedback endpoints
│   ├── services/
│   │   ├── ats_engine.py       # ATS matching algorithm
│   │   ├── audio_service.py    # Audio transcription logic
│   │   ├── groq_service.py     # Groq LLM integration
│   │   ├── parser.py           # PyMuPDF/PyPDF2 text extraction
│   │   └── skill_extractor.py  # Regex/NLP skill extraction
│   └── utils/
│       └── dataset_loader.py   # Loads static question banks
├── datasets/
│   └── interview_question_bank.json # Static fallback questions
├── requirements.txt            # Python dependencies
└── run.py                      # Uvicorn startup script
```

---

## 3. Environment Variables & Setup

### Frontend (`frontend/.env.local`)
Required keys for authentication and routing:
```env
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
NEXT_PUBLIC_BACKEND_URL=http://localhost:8000
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbG...
```

### Backend (`backend/.env`)
Required keys for database access and AI APIs:
```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=eyJhbG...
GROQ_API_KEY=gsk_...
SARVAM_API_KEY=...
CORS_ORIGINS=["http://localhost:3000"]
```

### Running Locally
**Frontend**:
```bash
cd frontend
npm install
npm run dev
```
**Backend**:
```bash
cd backend
pip install -r requirements.txt
python run.py
```

---

## 4. Backend Endpoints & API Contract

### `POST /interview/start-with-resume`
**Description**: Initializes an interview session using a parsed resume.
- **Request (FormData)**:
  - `clerk_id` (string): User's Clerk ID.
  - `target_role` (string): e.g., "Data Scientist".
  - `difficulty` (string): "beginner", "intermediate", "advanced".
  - `resume` (File): PDF or DOCX file.
- **Response (JSON)**:
  ```json
  {
    "session_id": "uuid-string",
    "questions": [
      "Explain a challenging technical problem.",
      "How do you handle dataset imbalances?"
    ]
  }
  ```

### `POST /interview/evaluate-audio`
**Description**: Receives a raw audio file, transcribes it, and evaluates the answer.
- **Request (FormData)**:
  - `question` (string): The question asked.
  - `audio_file` (File): Audio blob from the user's microphone.
- **Response (JSON)**:
  ```json
  {
    "transcription": "I would use SMOTE to oversample...",
    "evaluation": {
      "technical_accuracy": 8,
      "communication": 7,
      "confidence": 9,
      "completeness": 8,
      "overall_score": 32,
      "feedback": "Good understanding of SMOTE, but you could mention undersampling as well.",
      "strengths": ["Clear explanation", "Correct algorithm choice"],
      "weaknesses": ["Missed alternative approaches"],
      "ideal_answer": "A complete answer would discuss both oversampling (SMOTE) and undersampling techniques."
    }
  }
  ```

### `POST /resume/analyze`
**Description**: Compares a resume against a job description for ATS matching.
- **Request (FormData)**:
  - `resume` (File): PDF file.
  - `job_description` (string): Raw text of the job description.
  - `clerk_id` (string): Optional user ID.
- **Response (JSON)**:
  ```json
  {
    "ats_score": 75,
    "resume_skills": ["Python", "React", "SQL"],
    "job_skills": ["Python", "React", "AWS", "Docker"],
    "missing_skills": ["AWS", "Docker"],
    "ai_feedback": "Your resume aligns well, but you are missing cloud deployments skills like AWS.",
    "file_url": "https://supabase.../resumes/file.pdf",
    "recommended_interview_questions": [
      "How would you deploy a container using Docker on AWS?"
    ]
  }
  ```

---

## 5. Database Schema (Supabase)

The backend connects directly to Supabase. Migrations are stored in `supabase/migrations/`.

### `users` table (Synced with Clerk)
- `id` (UUID, Primary Key)
- `clerk_id` (String, Unique)
- `email` (String)
- `created_at` (Timestamp)

### `resumes` table
- `id` (UUID, Primary Key)
- `clerk_id` (String, Foreign Key)
- `file_url` (String)
- `parsed_text` (Text)
- `skills_extracted` (JSONB - Array of strings)
- `ats_score` (Integer)
- `job_description` (Text)
- `ai_feedback` (Text)
- `created_at` (Timestamp)

### `answers` table
- `id` (UUID, Primary Key)
- `session_id` (String, Indexed)
- `question` (Text)
- `answer` (Text)
- `technical_accuracy` (Integer)
- `communication` (Integer)
- `confidence` (Integer)
- `problem_solving` (Integer)
- `completeness` (Integer)
- `overall_score` (Integer)
- `feedback` (Text)
- `strengths` (JSONB)
- `weaknesses` (JSONB)
- `ideal_answer` (Text)

---

## 6. Data & Evaluation Logic Algorithms

### ATS Engine & Resume Scoring (`ats_engine.py`)
1. **Embedding Generation**: The system uses `SentenceTransformer('all-MiniLM-L6-v2')` to generate dense vector embeddings for both the resume text and the job description. If the transformer model is unavailable, it gracefully falls back to `TfidfVectorizer`.
2. **Cosine Similarity Calculation**: The core matching logic relies on calculating the cosine similarity between the resume vector and the job description vector using the following mathematical formula:
   
   $$\text{Cosine Similarity} = \frac{\mathbf{A} \cdot \mathbf{B}}{\|\mathbf{A}\| \|\mathbf{B}\|} = \frac{\sum_{i=1}^{n} A_i B_i}{\sqrt{\sum_{i=1}^{n} A_i^2} \sqrt{\sum_{i=1}^{n} B_i^2}}$$
   
   Where $\mathbf{A}$ and $\mathbf{B}$ represent the multi-dimensional vector embeddings of the resume and job description respectively.
3. **Calculation**: The final `ats_score` is derived by taking the cosine similarity result (which ranges from 0 to 1) and converting it into a percentage (`score = similarity * 100`).
4. **Gap Analysis**: `skill_extractor.py` is used to identify specific skills present in the JD but missing from the resume. These gaps are then fed into the interview generation engine.

### Interview Evaluation Scoring
The interview scoring evaluates candidate audio transcriptions using a dual approach:
1. **LLM Prompting (`groq_service.py`)**: The transcribed text is sent to an LLM (Llama-3.3-70b-versatile) which critically evaluates the answer based on Technical Accuracy, Communication, Confidence, and Completeness. Each component is graded to produce an `overall_score` out of 50.
   - **Constraints for TTS**: The prompt explicitly commands the model to keep generated questions to a *maximum of 2 sentences and 25 words*. This prevents the Text-to-Speech (TTS) engine from cutting off or taking too long to synthesize speech on the frontend.
2. **Deterministic Overlap & Cosine Scoring**: As an additional or fallback evaluation mechanism, candidate transcripts can be vectorized and compared against the "ideal answer" or expected technical keywords. The overlap score is calculated similarly using the cosine similarity formula:
   
   $$\text{Transcript Score} = \left( \frac{\mathbf{V}_{\text{transcript}} \cdot \mathbf{V}_{\text{ideal}}}{\|\mathbf{V}_{\text{transcript}}\| \|\mathbf{V}_{\text{ideal}}\|} \right) \times 100$$
   
   This ensures scoring is grounded in actual keyword usage and expected topic coverage.

### Audio Pipeline (`audio_service.py` & `sarvam.py`)
Audio recorded from the browser (`MediaRecorder API`) is sent as a `webm` or `wav` blob to the FastAPI backend. It is temporarily saved to disk in `temp_audio/`, passed through the Sarvam AI STT endpoints, and immediately deleted from the server to maintain data privacy.
