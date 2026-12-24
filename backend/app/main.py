import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import DB_BACKEND, Base, engine
from app import models  # noqa: F401
from app.routes import course, notes, playlist


@asynccontextmanager
async def lifespan(_app: FastAPI):
    # Create database tables on application startup.
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title="Playlist NoteGPT API",
    description="Convert YouTube playlists (up to 50 videos) into structured Markdown study notes using Groq.",
    version="1.0.0",
    lifespan=lifespan,
)

frontend_origin = os.getenv("FRONTEND_URL", "").strip()
allowed_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]
if frontend_origin:
    allowed_origins.append(frontend_origin)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(playlist.router)
app.include_router(course.router)
app.include_router(notes.router)


@app.get("/")
def health_check():
    # Return backend health status and active database engine.
    return {
        "status": "ok",
        "service": "Playlist NoteGPT API",
        "version": "1.0.0",
        "db_backend": DB_BACKEND,
    }
