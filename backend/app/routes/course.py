import threading
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload
from app.database import SessionLocal, get_db
from app.models import Course, Note, Transcript, Video
from app.schemas.course import (
    CourseDetailResponse,
    CourseProgressResponse,
    CourseSummary,
    PlaylistUrlRequest,
)
from app.schemas.video import VideoOut
from app.services.notes import NotesError, build_combined_course_notes, generate_lecture_notes
from app.services.playlist import PlaylistError, fetch_playlist_preview
from app.services.transcript import TranscriptError, fetch_video_transcript

router = APIRouter(prefix="/courses", tags=["Courses"])

_active_lock = threading.Lock()
_active_courses: set[int] = set()
_TERMINAL_STATUSES = {"completed", "failed", "unavailable"}


def _serialize_video(video: Video) -> VideoOut:
    # Convert a Video ORM instance to its API response schema.
    return VideoOut(
        id=video.id,
        course_id=video.course_id,
        video_id=video.video_id,
        title=video.title,
        position=video.position,
        thumbnail_url=video.thumbnail_url,
        status=video.status,
        error_message=video.error_message,
        has_transcript=video.transcript is not None,
        has_notes=video.note is not None,
    )


def _compute_counts(videos: list[Video]) -> tuple[int, int, int, int]:
    # Calculate processed, completed, failed counts and completion percentage.
    total = len(videos)
    completed = sum(1 for v in videos if v.status == "completed")
    failed = sum(1 for v in videos if v.status in {"failed", "unavailable"})
    processed = sum(1 for v in videos if v.status in _TERMINAL_STATUSES)
    percent = int(round((processed / total) * 100)) if total > 0 else 0
    return processed, completed, failed, percent


def _serialize_course_summary(course: Course) -> CourseSummary:
    # Build a CourseSummary payload with live progress stats.
    processed, completed, failed, percent = _compute_counts(course.videos)
    return CourseSummary(
        id=course.id,
        title=course.title,
        playlist_id=course.playlist_id,
        playlist_url=course.playlist_url,
        thumbnail_url=course.thumbnail_url,
        total_videos=course.total_videos,
        original_total_videos=course.original_total_videos,
        is_capped=course.is_capped,
        status=course.status,
        error_message=course.error_message,
        processed_videos=processed,
        completed_videos=completed,
        failed_videos=failed,
        progress_percent=percent,
        created_at=course.created_at,
    )


def process_single_video(db: Session, video: Video, force_refresh: bool = False) -> None:
    # Fetch transcript and generate Markdown notes for one lecture video.
    if video.status == "unavailable":
        return

    video.status = "processing"
    video.error_message = None
    db.commit()

    try:
        if video.transcript is None or force_refresh:
            text, language = fetch_video_transcript(video.video_id)
            if video.transcript is None:
                db.add(Transcript(video_id=video.id, transcript_text=text, language=language))
            else:
                video.transcript.transcript_text = text
                video.transcript.language = language
            db.commit()
            db.refresh(video)

        markdown_notes = generate_lecture_notes(video.title, video.transcript.transcript_text)
        if video.note is None:
            db.add(Note(video_id=video.id, content=markdown_notes))
        else:
            video.note.content = markdown_notes
        video.status = "completed"
        video.error_message = None
        db.commit()
    except (TranscriptError, NotesError) as exc:
        video.status = "failed"
        video.error_message = str(exc)
        db.commit()
    except Exception as exc:
        video.status = "failed"
        video.error_message = f"Unexpected error: {exc}"
        db.commit()


def _run_course_processing(course_id: int) -> None:
    # Background worker that processes pending/failed videos and compiles combined notes.
    db = SessionLocal()
    try:
        course = (
            db.query(Course)
            .options(joinedload(Course.videos).joinedload(Video.transcript), joinedload(Course.videos).joinedload(Video.note))
            .filter(Course.id == course_id)
            .first()
        )
        if not course:
            return

        course.status = "processing"
        course.error_message = None
        db.commit()

        for video in course.videos:
            if video.status in {"completed", "unavailable"}:
                continue
            process_single_video(db, video)

        db.refresh(course)
        videos = (
            db.query(Video)
            .options(joinedload(Video.note))
            .filter(Video.course_id == course_id)
            .order_by(Video.position)
            .all()
        )
        course.combined_notes = build_combined_course_notes(course, videos)

        completed_count = sum(1 for v in videos if v.status == "completed")
        failed_count = sum(1 for v in videos if v.status == "failed")
        if completed_count == 0 and videos:
            course.status = "failed"
            course.error_message = "Could not generate notes for any lecture in this playlist."
        elif failed_count > 0:
            course.status = "partial"
        else:
            course.status = "completed"
        db.commit()
    except Exception as exc:
        course = db.query(Course).filter(Course.id == course_id).first()
        if course:
            course.status = "failed"
            course.error_message = f"Course processing failed: {exc}"
            db.commit()
    finally:
        db.close()
        with _active_lock:
            _active_courses.discard(course_id)


@router.post("", response_model=CourseDetailResponse, status_code=201)
def create_course(payload: PlaylistUrlRequest, db: Session = Depends(get_db)):
    # Extract playlist metadata (capped at 50 videos) and create a course in the database.
    try:
        preview = fetch_playlist_preview(payload.playlist_url)
    except PlaylistError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message)

    course = Course(
        title=preview["title"],
        playlist_id=preview["playlist_id"],
        playlist_url=preview["playlist_url"],
        thumbnail_url=preview["thumbnail_url"],
        total_videos=preview["total_videos"],
        original_total_videos=preview["original_total_videos"],
        is_capped=preview["is_capped"],
        status="pending",
    )
    db.add(course)
    db.flush()

    for item in preview["videos"]:
        db.add(
            Video(
                course_id=course.id,
                video_id=item["video_id"],
                title=item["title"],
                position=item["position"],
                thumbnail_url=item["thumbnail_url"],
                status="pending" if item["is_available"] else "unavailable",
                error_message=None if item["is_available"] else "Video is deleted or private on YouTube.",
            )
        )

    db.commit()
    return get_course(course.id, db)


@router.get("", response_model=list[CourseSummary])
def list_courses(db: Session = Depends(get_db)):
    # Return all courses ordered newest first with progress stats.
    courses = (
        db.query(Course)
        .options(joinedload(Course.videos))
        .order_by(Course.created_at.desc())
        .all()
    )
    return [_serialize_course_summary(c) for c in courses]


@router.get("/{course_id}", response_model=CourseDetailResponse)
def get_course(course_id: int, db: Session = Depends(get_db)):
    # Return full course details and its ordered lecture list.
    course = (
        db.query(Course)
        .options(
            joinedload(Course.videos).joinedload(Video.transcript),
            joinedload(Course.videos).joinedload(Video.note),
        )
        .filter(Course.id == course_id)
        .first()
    )
    if not course:
        raise HTTPException(status_code=404, detail="Course not found.")

    summary = _serialize_course_summary(course)
    return CourseDetailResponse(
        **summary.model_dump(),
        has_combined_notes=bool(course.combined_notes),
        videos=[_serialize_video(v) for v in course.videos],
    )


@router.delete("/{course_id}")
def delete_course(course_id: int, db: Session = Depends(get_db)):
    # Delete a course along with its videos, transcripts, and notes.
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found.")
    db.delete(course)
    db.commit()
    return {"message": "Course deleted.", "course_id": course_id}


@router.post("/{course_id}/process")
def start_processing(course_id: int, background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    # Queue background transcript extraction and Groq note generation for a course.
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found.")

    with _active_lock:
        if course_id in _active_courses:
            return {"message": "Course is already being processed.", "course_id": course_id, "status": "processing"}
        _active_courses.add(course_id)

    course.status = "processing"
    course.error_message = None
    db.commit()
    background_tasks.add_task(_run_course_processing, course_id)
    return {"message": "Processing started.", "course_id": course_id, "status": "processing"}


@router.get("/{course_id}/progress", response_model=CourseProgressResponse)
def get_progress(course_id: int, db: Session = Depends(get_db)):
    # Return live processing progress and per-video status for polling.
    course = (
        db.query(Course)
        .options(
            joinedload(Course.videos).joinedload(Video.transcript),
            joinedload(Course.videos).joinedload(Video.note),
        )
        .filter(Course.id == course_id)
        .first()
    )
    if not course:
        raise HTTPException(status_code=404, detail="Course not found.")

    processed, completed, failed, percent = _compute_counts(course.videos)
    current = next((v.title for v in course.videos if v.status == "processing"), None)

    return CourseProgressResponse(
        course_id=course.id,
        status=course.status,
        total_videos=course.total_videos,
        processed_videos=processed,
        completed_videos=completed,
        failed_videos=failed,
        progress_percent=percent,
        current_video_title=current,
        error_message=course.error_message,
        videos=[_serialize_video(v) for v in course.videos],
    )
