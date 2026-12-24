import re
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import PlainTextResponse, Response
from sqlalchemy.orm import Session, joinedload
from app.database import get_db
from app.models import Course, Video
from app.routes.course import process_single_video
from app.schemas.notes import CourseNotesResponse, VideoNoteOut, VideoNotesDetailResponse
from app.services.notes import build_combined_course_notes
from app.services.pdf import generate_notes_pdf

router = APIRouter(prefix="/courses", tags=["Notes"])


def _safe_filename(title: str, ext: str = "pdf") -> str:
    # Convert a title into a safe download filename.
    slug = re.sub(r"[^a-zA-Z0-9]+", "-", title.strip().lower()).strip("-")
    return f"{slug or 'video'}-notes.{ext}"


@router.get("/{course_id}/pdf")
def get_notes_pdf(course_id: int, download: bool = False, db: Session = Depends(get_db)):
    # Stream the generated notes as a formatted PDF for inline viewing or download.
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
        raise HTTPException(status_code=404, detail="Video notes not found.")

    first_video = course.videos[0] if course.videos else None
    if first_video and first_video.note and first_video.note.content and len(course.videos) == 1:
        body_md = first_video.note.content
        source_url = f"https://www.youtube.com/watch?v={first_video.video_id}"
        language = first_video.transcript.language if first_video.transcript else None
    else:
        body_md = course.combined_notes or build_combined_course_notes(course, course.videos)
        source_url = course.playlist_url
        language = None

    if not body_md or not body_md.strip():
        raise HTTPException(status_code=404, detail="Notes have not been generated yet.")

    pdf_bytes = generate_notes_pdf(
        title=course.title,
        markdown_text=body_md,
        source_url=source_url,
        language=language,
    )
    filename = _safe_filename(course.title, ext="pdf")
    disposition = "attachment" if download else "inline"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'{disposition}; filename="{filename}"',
            "Cache-Control": "no-store",
        },
    )


@router.get("/{course_id}/notes", response_model=CourseNotesResponse)
def get_course_notes(course_id: int, db: Session = Depends(get_db)):
    # Return combined course Markdown notes alongside per-lecture notes.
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

    lectures = [
        VideoNoteOut(
            id=v.id,
            video_id=v.video_id,
            title=v.title,
            position=v.position,
            status=v.status,
            error_message=v.error_message,
            content=v.note.content if v.note else None,
            transcript_language=v.transcript.language if v.transcript else None,
            generated_at=v.note.generated_at if v.note else None,
        )
        for v in course.videos
    ]
    completed_count = sum(1 for v in course.videos if v.note and v.note.content)
    combined = course.combined_notes or ""

    return CourseNotesResponse(
        course_id=course.id,
        title=course.title,
        status=course.status,
        total_videos=course.total_videos,
        completed_videos=completed_count,
        is_capped=course.is_capped,
        original_total_videos=course.original_total_videos,
        combined_notes=combined,
        lectures=lectures,
    )


@router.get("/{course_id}/notes/download")
def download_course_notes(course_id: int, db: Session = Depends(get_db)):
    # Download the combined course notes as a Markdown (.md) file.
    course = (
        db.query(Course)
        .options(joinedload(Course.videos).joinedload(Video.note))
        .filter(Course.id == course_id)
        .first()
    )
    if not course:
        raise HTTPException(status_code=404, detail="Course not found.")

    markdown = course.combined_notes or build_combined_course_notes(course, course.videos)
    filename = _safe_filename(course.title, ext="md")
    return PlainTextResponse(
        content=markdown,
        media_type="text/markdown; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/{course_id}/videos/{video_id}/notes", response_model=VideoNotesDetailResponse)
def get_video_notes(course_id: int, video_id: int, db: Session = Depends(get_db)):
    # Return transcript text and Markdown notes for a single lecture video.
    video = (
        db.query(Video)
        .options(joinedload(Video.transcript), joinedload(Video.note))
        .filter(Video.course_id == course_id, Video.id == video_id)
        .first()
    )
    if not video:
        raise HTTPException(status_code=404, detail="Video not found in this course.")

    return VideoNotesDetailResponse(
        course_id=course_id,
        video_id=video.id,
        youtube_video_id=video.video_id,
        title=video.title,
        position=video.position,
        status=video.status,
        error_message=video.error_message,
        transcript_text=video.transcript.transcript_text if video.transcript else None,
        transcript_language=video.transcript.language if video.transcript else None,
        notes_content=video.note.content if video.note else None,
        generated_at=video.note.generated_at if video.note else None,
    )


@router.post("/{course_id}/videos/{video_id}/process", response_model=VideoNotesDetailResponse)
def reprocess_video(course_id: int, video_id: int, db: Session = Depends(get_db)):
    # Re-generate notes for one lecture and refresh combined course notes.
    course = (
        db.query(Course)
        .options(joinedload(Course.videos).joinedload(Video.transcript), joinedload(Course.videos).joinedload(Video.note))
        .filter(Course.id == course_id)
        .first()
    )
    if not course:
        raise HTTPException(status_code=404, detail="Course not found.")

    video = next((v for v in course.videos if v.id == video_id), None)
    if not video:
        raise HTTPException(status_code=404, detail="Video not found in this course.")
    if video.status == "unavailable":
        raise HTTPException(status_code=400, detail="Unavailable videos cannot be processed.")

    process_single_video(db, video, force_refresh=True)

    refreshed_videos = (
        db.query(Video)
        .options(joinedload(Video.note))
        .filter(Video.course_id == course_id)
        .order_by(Video.position)
        .all()
    )
    course.combined_notes = build_combined_course_notes(course, refreshed_videos)
    completed_count = sum(1 for v in refreshed_videos if v.status == "completed")
    failed_count = sum(1 for v in refreshed_videos if v.status == "failed")
    if completed_count > 0 and failed_count == 0:
        course.status = "completed"
        course.error_message = None
    elif completed_count > 0:
        course.status = "partial"
    elif failed_count > 0:
        course.status = "failed"
        course.error_message = video.error_message
    db.commit()

    return get_video_notes(course_id, video_id, db)
