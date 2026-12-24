from fastapi import APIRouter, HTTPException
from app.schemas.course import PlaylistPreviewResponse, PlaylistUrlRequest
from app.services.playlist import PlaylistError, fetch_playlist_preview

router = APIRouter(prefix="/playlist", tags=["Playlist"])


@router.post("/preview", response_model=PlaylistPreviewResponse)
def preview_playlist(payload: PlaylistUrlRequest):
    # Extract playlist metadata and up to 50 videos without saving to the database.
    try:
        return fetch_playlist_preview(payload.playlist_url)
    except PlaylistError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message)
