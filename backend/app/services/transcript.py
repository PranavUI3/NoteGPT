import re
from youtube_transcript_api import YouTubeTranscriptApi
from youtube_transcript_api._errors import (
    CouldNotRetrieveTranscript,
    NoTranscriptFound,
    TranscriptsDisabled,
    VideoUnavailable,
)

PREFERRED_LANGUAGES = ["en", "en-US", "en-GB"]


class TranscriptError(Exception):
    # Raised when no usable caption transcript can be retrieved for a video.
    pass


def clean_transcript_text(raw_text: str) -> str:
    # Remove caption noise tags and collapse redundant whitespace.
    text = re.sub(r"\[(music|applause|laughter|cheering)\]", " ", raw_text, flags=re.IGNORECASE)
    text = text.replace("\n", " ")
    text = re.sub(r"\s+", " ", text).strip()
    return text


def fetch_video_transcript(video_id: str) -> tuple[str, str]:
    # Fetch available YouTube captions and return cleaned text with language code.
    api = YouTubeTranscriptApi()

    try:
        transcript_list = api.list(video_id)
    except TranscriptsDisabled:
        raise TranscriptError("Subtitles/captions are disabled for this video.")
    except VideoUnavailable:
        raise TranscriptError("Video is unavailable or private.")
    except CouldNotRetrieveTranscript as exc:
        raise TranscriptError(f"Could not retrieve captions: {exc}")
    except Exception as exc:
        raise TranscriptError(f"Transcript lookup failed: {exc}")

    selected = None
    try:
        selected = transcript_list.find_manually_created_transcript(PREFERRED_LANGUAGES)
    except NoTranscriptFound:
        try:
            selected = transcript_list.find_generated_transcript(PREFERRED_LANGUAGES)
        except NoTranscriptFound:
            available = list(transcript_list)
            if available:
                selected = available[0]

    if selected is None:
        raise TranscriptError("No transcript found for this video.")

    try:
        fetched = selected.fetch()
    except Exception as exc:
        raise TranscriptError(f"Failed to download transcript content: {exc}")

    parts = []
    for snippet in fetched:
        chunk = snippet.text if hasattr(snippet, "text") else snippet.get("text", "")
        if chunk:
            parts.append(chunk)

    cleaned = clean_transcript_text(" ".join(parts))
    if not cleaned:
        raise TranscriptError("Transcript was empty after cleaning.")

    language = getattr(selected, "language_code", "unknown") or "unknown"
    return cleaned, language
