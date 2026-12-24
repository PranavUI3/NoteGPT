# Playlist NoteGPT (v1)

Turn YouTube playlists into structured **Markdown study notes** using FastAPI, React, TypeScript, and Groq LLM.

## v1 Scope
- **50-video cap:** Extracts and processes up to **50 videos** per playlist (no pagination beyond 50). Displays a clear notice when a playlist has more than 50 videos.
- **Markdown notes only:** Generates structured notes per lecture and compiles combined course notes with a downloadable `.md` file.
- **Intentional v1 exclusions:** No Redis, Celery, Whisper fallback, or ReportLab PDF export. Background processing uses FastAPI `BackgroundTasks`.
- **Database:** Supports MySQL via `DATABASE_URL` and automatically falls back to local SQLite (`playlist_notegpt.db`) if MySQL is unreachable or unconfigured.

## Features
- Paste any public YouTube playlist URL and preview up to 50 extracted lectures before creating a course.
- Automatic caption extraction via `youtube-transcript-api` with noise cleanup and transcript chunking for long lectures.
- Structured Markdown notes generation via Groq (`openai/gpt-oss-120b` by default, configurable with `GROQ_MODEL`).
- Combined course notes document in playlist order with course overview, table of contents, and skipped-lecture appendix.
- Live progress bar polling, per-lecture retry/regenerate, raw Markdown toggle, copy-to-clipboard, transcript viewer drawer, and `.md` download.

## Project Structure

```text
playlist-notegpt/
├── backend/
│   └── app/
│       ├── __init__.py
│       ├── main.py
│       ├── database.py
│       ├── models/
│       │   ├── __init__.py
│       │   ├── course.py
│       │   ├── video.py
│       │   ├── transcript.py
│       │   └── note.py
│       ├── schemas/
│       │   ├── __init__.py
│       │   ├── course.py
│       │   ├── video.py
│       │   └── notes.py
│       ├── routes/
│       │   ├── __init__.py
│       │   ├── playlist.py
│       │   ├── course.py
│       │   └── notes.py
│       └── services/
│           ├── __init__.py
│           ├── playlist.py
│           ├── transcript.py
│           └── notes.py
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.tsx
│   │   │   ├── PlaylistInput.tsx
│   │   │   ├── VideoList.tsx
│   │   │   ├── ProgressBar.tsx
│   │   │   └── NotesViewer.tsx
│   │   ├── pages/
│   │   │   ├── Home.tsx
│   │   │   ├── Dashboard.tsx
│   │   │   └── CourseDetails.tsx
│   │   ├── services/
│   │   │   └── api.ts
│   │   ├── types/
│   │   │   └── index.ts
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css
│   ├── package.json
│   └── vite.config.ts
├── .env
├── .gitignore
├── requirements.txt
└── README.md
```

## Setup & Running Locally

### 1. Environment Variables
Configure `.env` in the project root:

```env
YOUTUBE_API_KEY=your_youtube_data_api_v3_key
GROQ_API_KEY=your_groq_api_key
# Optional: override the default Groq model
GROQ_MODEL=openai/gpt-oss-120b
# MySQL (or leave blank / unreachable to use local SQLite fallback)
DATABASE_URL=mysql+pymysql://root:your_password@localhost:3306/playlist_notegpt
```

### 2. Backend (FastAPI)

From the project root:

```bash
# Create virtual environment (if not already present)
python -m venv backend/.venv

# Activate (Windows PowerShell)
backend\.venv\Scripts\Activate.ps1
# Or Linux/macOS:
# source backend/.venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Start the API server
uvicorn app.main:app --reload --app-dir backend
```

- API base URL: `http://127.0.0.1:8000`
- Interactive Swagger docs: `http://127.0.0.1:8000/docs`

### 3. Frontend (React + Vite + TypeScript)

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

- App URL: `http://localhost:5173`
- Optional: set `VITE_API_URL` in `frontend/.env` if your backend runs on a different URL.

## API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/` | Health check and active DB backend |
| `POST` | `/playlist/preview` | Preview playlist metadata and up to 50 videos |
| `POST` | `/courses` | Create a course from a playlist URL |
| `GET` | `/courses` | List all saved courses with progress summary |
| `GET` | `/courses/{course_id}` | Get course details and ordered video list |
| `DELETE` | `/courses/{course_id}` | Delete a course and cascade related records |
| `POST` | `/courses/{course_id}/process` | Start background transcript and notes generation |
| `GET` | `/courses/{course_id}/progress` | Poll live course processing progress |
| `GET` | `/courses/{course_id}/notes` | Get combined course Markdown notes and lecture list |
| `GET` | `/courses/{course_id}/notes/download` | Download combined course notes as `.md` |
| `GET` | `/courses/{course_id}/videos/{video_id}/notes` | Get transcript and notes for one lecture |
| `POST` | `/courses/{course_id}/videos/{video_id}/process` | Retry/regenerate notes for one lecture |
