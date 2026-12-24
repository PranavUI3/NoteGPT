from typing import Optional
from pydantic import BaseModel


class PlaylistPreviewVideo(BaseModel):
    # Single video item returned in a playlist preview.
    video_id: str
    title: str
    position: int
    thumbnail_url: Optional[str] = None
    is_available: bool = True


class VideoOut(BaseModel):
    # Serialized video record for course detail and progress responses.
    id: int
    course_id: int
    video_id: str
    title: str
    position: int
    thumbnail_url: Optional[str] = None
    status: str
    error_message: Optional[str] = None
    has_transcript: bool = False
    has_notes: bool = False

    model_config = {"from_attributes": True}
