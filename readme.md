# NoteGPT (v1 — Per-Video Notes)

Turn any individual YouTube video into formatted **PDF study notes** using FastAPI, React, TypeScript, Groq LLM, and ReportLab.

## Features
- Paste any public YouTube video URL (`watch?v=`, `youtu.be/`, `/shorts/`, `/live/`, `/embed/`, or raw 11-char video ID).
- Automatic metadata preview via YouTube Data API v3 with **oEmbed fallback** (works even if the YouTube API key hits quota or isn't set).
- Automatic caption extraction via `youtube-transcript-api` with noise cleanup and overlapping chunking for long videos.
- Structured study notes generation via Groq (`GROQ_NOTES_MODEL=openai/gpt-oss-20b` for notes, `GROQ_SUMMARY_MODEL=openai/gpt-oss-120b` for summaries, with automatic fallback to `qwen/qwen3.8-27b` and `allam-2-7b` on rate limits).
- Formatted PDF rendering via ReportLab (headings, bold/italic, tables, callout boxes, dark code blocks, hyperlinks, page footers).
- Embedded **live PDF viewer** right inside the browser with **Open PDF**, **Download PDF**, regenerate button, and collapsible transcript viewer.
- MySQL support via `DATABASE_URL` with automatic local SQLite fallback (`playlist_notegpt.db`).

## Run Locally

### Backend (FastAPI)
```bash
uvicorn app.main:app --reload --app-dir backend
```
- API URL: `http://127.0.0.1:8000`
- Swagger Docs: `http://127.0.0.1:8000/docs`

### Frontend (React + Vite + TypeScript)
```bash
cd frontend
npm install
npm run dev
```
- App URL: `http://localhost:5173`

## Environment Variables (`.env`)
```env
YOUTUBE_API_KEY=your_youtube_data_api_v3_key  # Optional (oEmbed fallback enabled)
GROQ_API_KEY=your_groq_api_key
GROQ_NOTES_MODEL=openai/gpt-oss-20b
GROQ_SUMMARY_MODEL=openai/gpt-oss-120b
DATABASE_URL=mysql+pymysql://root:password@localhost:3306/playlist_notegpt
```

## Key API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/` | Health check and active DB backend |
| `POST` | `/video/preview` | Preview single YouTube video metadata |
| `POST` | `/courses` | Save a YouTube video entry for note generation |
| `GET` | `/courses` | List all saved video notes |
| `GET` | `/courses/{id}` | Get video note details |
| `DELETE` | `/courses/{id}` | Delete saved video notes |
| `POST` | `/courses/{id}/process` | Extract transcript and generate Markdown notes in background |
| `GET` | `/courses/{id}/progress` | Poll live generation status |
| `GET` | `/courses/{id}/videos/{video_id}/notes` | Get transcript and Markdown notes |
| `POST` | `/courses/{id}/videos/{video_id}/process` | Regenerate notes for the video |
| `GET` | `/courses/{id}/pdf` | Stream formatted PDF inline (`?download=true` to download) |
| `GET` | `/courses/{id}/notes/download` | Download raw notes as a `.md` file |
