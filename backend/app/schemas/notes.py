from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel


class VideoNoteOut(BaseModel):
    # Lecture metadata paired with optional Markdown notes and transcript info.
    id: int
    video_id: str
    title: str
    position: int
    status: str
    error_message: Optional[str] = None
    content: Optional[str] = None
    transcript_language: Optional[str] = None
    generated_at: Optional[datetime] = None


class VideoNotesDetailResponse(BaseModel):
    # Detailed transcript and Markdown notes response for one lecture.
    course_id: int
    video_id: int
    youtube_video_id: str
    title: str
    position: int
    status: str
    error_message: Optional[str] = None
    transcript_text: Optional[str] = None
    transcript_language: Optional[str] = None
    notes_content: Optional[str] = None
    generated_at: Optional[datetime] = None


class CourseNotesResponse(BaseModel):
    # Combined course Markdown document and per-lecture notes list.
    course_id: int
    title: str
    status: str
    total_videos: int
    completed_videos: int
    is_capped: bool
    original_total_videos: int
    combined_notes: str
    lectures: List[VideoNoteOut]
