import os
import re
import time
from groq import Groq

DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b"
CHUNK_CHAR_SIZE = 10000
CHUNK_OVERLAP = 400


class NotesError(Exception):
    # Raised when AI note generation fails after retries.
    pass


def _get_groq_client() -> tuple[Groq, str]:
    # Build a Groq client using environment settings.
    api_key = os.getenv("GROQ_API_KEY", "").strip()
    if not api_key:
        raise NotesError("GROQ_API_KEY is not configured in .env.")
    model = os.getenv("GROQ_MODEL", DEFAULT_GROQ_MODEL).strip() or DEFAULT_GROQ_MODEL
    return Groq(api_key=api_key), model


def _call_groq(client: Groq, model: str, system_prompt: str, user_prompt: str, max_tokens: int = 4096) -> str:
    # Call Groq chat completions with simple retry logic for rate limits or transient errors.
    last_error = None
    for attempt in range(3):
        try:
            response = client.chat.completions.create(
                model=model,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
                temperature=0.3,
                max_tokens=max_tokens,
            )
            content = (response.choices[0].message.content or "").strip()
            if not content:
                raise NotesError("Groq returned empty notes content.")
            return content
        except Exception as exc:
            last_error = exc
            if attempt < 2:
                time.sleep(2 ** (attempt + 1))
    raise NotesError(f"Groq API call failed: {last_error}")


def chunk_transcript(text: str, chunk_size: int = CHUNK_CHAR_SIZE, overlap: int = CHUNK_OVERLAP) -> list[str]:
    # Split long transcripts into overlapping word-safe chunks.
    if len(text) <= chunk_size:
        return [text]

    chunks = []
    start = 0
    while start < len(text):
        end = min(start + chunk_size, len(text))
        if end < len(text):
            split_at = text.rfind(" ", start, end)
            if split_at > start + chunk_size // 2:
                end = split_at
        piece = text[start:end].strip()
        if piece:
            chunks.append(piece)
        if end >= len(text):
            break
        start = max(end - overlap, start + 1)
    return chunks


def generate_lecture_notes(title: str, transcript_text: str) -> str:
    # Generate structured Markdown study notes for a single lecture transcript.
    client, model = _get_groq_client()
    system_prompt = (
        "You are an expert technical educator and study-notes writer. "
        "Convert lecture transcripts into clear, accurate, detailed Markdown notes. "
        "Use simple English, preserve key concepts, avoid fluff, and never invent facts "
        "not supported by the transcript."
    )

    chunks = chunk_transcript(transcript_text)
    if len(chunks) == 1:
        user_prompt = (
            f"Lecture Title: {title}\n\n"
            "Create structured Markdown study notes with these sections:\n"
            "## Overview\n"
            "## Main Topics & Subtopics\n"
            "## Important Definitions\n"
            "## Detailed Explanations\n"
            "## Practical Examples\n"
            "## Code Examples (include only if mentioned or clearly relevant)\n"
            "## Key Takeaways\n"
            "## Revision Questions\n\n"
            f"Transcript:\n{chunks[0]}"
        )
        return _call_groq(client, model, system_prompt, user_prompt, max_tokens=4096)

    chunk_notes = []
    for idx, chunk in enumerate(chunks, start=1):
        part_prompt = (
            f"Lecture Title: {title} (Part {idx} of {len(chunks)})\n\n"
            "Extract thorough, well-structured Markdown notes covering all concepts, "
            "definitions, explanations, examples, and code mentioned in this segment.\n\n"
            f"Transcript Segment:\n{chunk}"
        )
        chunk_notes.append(_call_groq(client, model, system_prompt, part_prompt, max_tokens=2048))

    merge_prompt = (
        f"Lecture Title: {title}\n\n"
        "Combine the partial lecture notes below into one cohesive, deduplicated Markdown document "
        "using these exact sections:\n"
        "## Overview\n"
        "## Main Topics & Subtopics\n"
        "## Important Definitions\n"
        "## Detailed Explanations\n"
        "## Practical Examples\n"
        "## Code Examples (include only if mentioned or clearly relevant)\n"
        "## Key Takeaways\n"
        "## Revision Questions\n\n"
        f"Partial Notes:\n\n" + "\n\n---\n\n".join(chunk_notes)
    )
    return _call_groq(client, model, system_prompt, merge_prompt, max_tokens=4096)


def _slugify_anchor(text: str) -> str:
    # Build a simple Markdown heading anchor link.
    cleaned = re.sub(r"[^a-z0-9\s-]", "", text.lower())
    return re.sub(r"\s+", "-", cleaned).strip("-")


def _generate_course_overview(course_title: str, lecture_titles: list[str]) -> str:
    # Generate a brief course overview via Groq with a clean static fallback.
    fallback = (
        f"This document compiles structured study notes for **{course_title}** "
        f"across **{len(lecture_titles)}** processed lecture(s)."
    )
    if not lecture_titles:
        return fallback
    try:
        client, model = _get_groq_client()
        bullets = "\n".join(f"- {t}" for t in lecture_titles)
        prompt = (
            f"Course Title: {course_title}\n\n"
            f"Lectures:\n{bullets}\n\n"
            "Write a concise 1-paragraph course overview followed by 3-5 bullet points "
            "summarizing the learning outcomes. Do not add extra top-level headings."
        )
        return _call_groq(
            client,
            model,
            "You write concise, helpful Markdown course introductions.",
            prompt,
            max_tokens=800,
        )
    except Exception:
        return fallback


def build_combined_course_notes(course, videos: list) -> str:
    # Build clean Markdown notes document for a single video or multi-video course.
    completed = [v for v in videos if v.note and v.note.content]
    skipped = [v for v in videos if not (v.note and v.note.content)]

    if len(videos) == 1:
        video = videos[0]
        header = [
            f"# {video.title}",
            "",
            f"> **Source video:** https://www.youtube.com/watch?v={video.video_id}",
            "",
        ]
        if video.note and video.note.content:
            return "\n".join(header) + "\n" + video.note.content.strip() + "\n"
        reason = video.error_message or video.status
        return "\n".join(header) + f"\n*Notes unavailable: {reason}*\n"

    lines = [
        f"# {course.title}",
        "",
        f"> **Lectures included:** {len(completed)} of {len(videos)}  ",
        f"> **Source:** [{course.playlist_url}]({course.playlist_url})",
    ]
    if course.is_capped:
        lines.append(
            f"> **v1 Cap Notice:** This playlist has {course.original_total_videos} videos. "
            f"Playlist NoteGPT v1 processes the first 50 videos only."
        )
    lines.extend(["", "## Course Overview", "", _generate_course_overview(course.title, [v.title for v in completed]), ""])

    if completed:
        lines.append("## Table of Contents")
        lines.append("")
        for v in completed:
            heading = f"Lecture {v.position}: {v.title}"
            lines.append(f"- [{heading}](#{_slugify_anchor(heading)})")
        lines.append("")
        lines.append("---")
        lines.append("")

        for v in completed:
            lines.append(f"## Lecture {v.position}: {v.title}")
            lines.append("")
            lines.append(f"*Watch on YouTube:* https://www.youtube.com/watch?v={v.video_id}")
            lines.append("")
            lines.append(v.note.content.strip())
            lines.append("")
            lines.append("---")
            lines.append("")
    else:
        lines.extend(["*No lecture notes have been generated yet.*", ""])

    if skipped:
        lines.append("## Lectures Without Notes")
        lines.append("")
        for v in skipped:
            reason = v.error_message or v.status
            lines.append(f"- **Lecture {v.position}: {v.title}** — {reason}")
        lines.append("")

    return "\n".join(lines).strip() + "\n"
