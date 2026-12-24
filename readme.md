# Playlist NoteGPT 🎓

**Turn entire YouTube playlists into detailed, structured educational notes using AI.**

Playlist NoteGPT is an AI-powered educational application that converts complete YouTube playlists into detailed study notes. Instead of manually watching every lecture and preparing notes, users can simply provide a YouTube playlist URL and let AI process the lectures and generate organized course notes.

The application extracts video information, retrieves available transcripts, processes the content using Large Language Models (LLMs), and generates a combined course document that can be downloaded as a PDF.

## 🚀 Project Overview

Most YouTube summarization tools focus on processing a single video at a time.

Playlist NoteGPT takes a different approach: it processes an entire playlist and organizes the generated notes into one comprehensive learning document.

**Example:**

A user provides a YouTube playlist containing 43 AI Engineering lectures.

The application will:
1. Extract all videos from the playlist.
2. Retrieve the transcript of each video.
3. Process transcripts using an AI language model.
4. Generate detailed notes for every lecture.
5. Combine all lecture notes into one structured course document.
6. Generate a downloadable PDF.

## ✨ Features

### Planned Features

- **Playlist Processing:** Accept complete YouTube playlist URLs.
- **Automatic Video Extraction:** Retrieve video titles, IDs and playlist order.
- **Transcript Extraction:** Retrieve available captions and support speech-to-text fallback.
- **AI-Powered Notes:** Generate detailed educational notes using LLMs.
- **Course Organization:** Organize notes according to lecture order.
- **Combined Course Notes:** Merge all lecture notes into one document.
- **PDF Export:** Download complete course notes as a PDF.
- **Progress Tracking:** Track the processing status of individual lectures.
- **Persistent Storage:** Save courses, videos, transcripts and notes in MySQL.

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| React.js | Frontend development |
| TypeScript | Type-safe frontend development |
| Tailwind CSS | UI styling |
| Python | Backend development |
| FastAPI | Backend API framework |
| YouTube Data API v3 | Playlist and video information |
| Groq API | AI-powered notes generation |
| Whisper | Speech-to-text fallback |
| MySQL | Database |
| SQLAlchemy | Database ORM |
| Alembic | Database migrations |
| Redis + Celery | Background processing |
| ReportLab | PDF generation |

## 🏗️ Project Structure

```text
playlist-notegpt/
│
├── backend/
│   └── app/
│       ├── __init__.py
│       ├── main.py
│       ├── database.py
│       │
│       ├── models/
│       ├── schemas/
│       ├── routes/
│       └── services/
│
├── frontend/
│
├── .env
├── .gitignore
├── requirements.txt
└── README.md
```

### Backend Structure

| Directory / File | Responsibility |
|---|---|
| `main.py` | FastAPI application entry point |
| `database.py` | MySQL database connection |
| `models/` | SQLAlchemy database models |
| `schemas/` | Pydantic request and response schemas |
| `routes/` | Backend API endpoints |
| `services/` | Business logic and external API integrations |

## ⚙️ Application Workflow

```text
          YouTube Playlist URL
                   |
                   v
          FastAPI Backend
                   |
                   v
        YouTube Playlist Extractor
                   |
                   v
         Extract All Videos
                   |
                   v
        Transcript Extraction
                   |
                   v
          Transcript Processing
                   |
                   v
             Groq LLM
                   |
                   v
        Detailed Lecture Notes
                   |
                   v
          MySQL Database
                   |
                   v
        Combine Lecture Notes
                   |
                   v
           PDF Generator
                   |
                   v
         Complete Course PDF
```

## 💻 Installation and Setup

### 1. Clone the Repository

```bash
git clone YOUR_REPOSITORY_URL
cd playlist-notegpt
```

### 2. Create a Python Virtual Environment

```bash
python -m venv venv
```

Activate the environment.

**Windows:**

```bash
venv\Scripts\activate
```

**Linux / macOS:**

```bash
source venv/bin/activate
```

### 3. Install Dependencies

```bash
pip install -r requirements.txt
```

### 4. Configure Environment Variables

Create a `.env` file in the project root.

```env
# YouTube API
YOUTUBE_API_KEY=your_youtube_api_key

# Groq API
GROQ_API_KEY=your_groq_api_key

# MySQL Database
DATABASE_URL=mysql+pymysql://root:your_password@localhost:3306/playlist_notegpt
```

Replace the placeholder values with your actual credentials.

**Important:** Never upload your `.env` file or expose API keys in the frontend or public repository.

### 5. Create the MySQL Database

Open MySQL and execute:

```sql
CREATE DATABASE playlist_notegpt;
```

### 6. Run the Backend

From the project root:

```bash
uvicorn backend.app.main:app --reload
```

The backend will run at:

`http://127.0.0.1:8000`

FastAPI Swagger documentation:

`http://127.0.0.1:8000/docs`

*Note: The import path above assumes the backend package is configured accordingly. Adjust it if the application entry point is run from inside the backend directory.*

## 🔑 API Configuration

### YouTube Data API v3

1. Visit Google Cloud Console.
2. Create a Google Cloud project.
3. Enable YouTube Data API v3.
4. Generate an API key.
5. Add the key to your `.env` file.

Documentation: https://developers.google.com/youtube/v3

### Groq API

1. Visit Groq Console.
2. Create an API key.
3. Add it to your `.env` file.

Documentation: https://console.groq.com/docs

## 🗄️ Database Design

The application will initially use four main MySQL tables:

| Table | Description |
|---|---|
| `courses` | Stores playlist and course information |
| `videos` | Stores individual video information |
| `transcripts` | Stores extracted transcript content |
| `notes` | Stores AI-generated lecture notes |

Relationships:

- One course can contain multiple videos.
- Each video can have a transcript.
- Each video can have generated notes.

## 📝 AI Notes Generation

The AI notes generator is designed to produce detailed educational content rather than just short summaries.

Each lecture's notes will aim to include:

1. Lecture title and overview.
2. Main topics and subtopics.
3. Important definitions.
4. Detailed explanations.
5. Practical examples.
6. Code examples where applicable.
7. Important concepts and key takeaways.
8. Revision points.

Long transcripts will be divided into smaller chunks before processing to manage context limits and improve the quality of generated notes.

## 🗺️ Development Roadmap

- [ ] Phase 1: YouTube playlist URL validation and video extraction.
- [ ] Phase 2: Transcript extraction.
- [ ] Phase 3: Groq API integration.
- [ ] Phase 4: Detailed AI notes generation.
- [ ] Phase 5: Course-level notes compilation.
- [ ] Phase 6: MySQL database integration.
- [ ] Phase 7: React and TypeScript frontend.
- [ ] Phase 8: PDF generation and export.
- [ ] Phase 9: Background processing and progress tracking.
- [ ] Phase 10: Testing and deployment.

## 🎯 Project Goal

The main goal of Playlist NoteGPT is to make learning from long educational YouTube playlists easier and more organized.

Instead of spending hours manually preparing lecture notes, students can convert entire courses into structured educational documents and focus more on understanding, practicing and revising concepts.

## 👨‍💻 Author

**Developed as a personal AI Engineering and Full Stack Development project.**

Built with Python, FastAPI, React, TypeScript, MySQL and Groq.

---

*Playlist NoteGPT — Learn more. Organize better. Revise smarter.*