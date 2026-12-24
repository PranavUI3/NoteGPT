import os
import re
import time
from groq import Groq

DEFAULT_NOTES_MODEL = "openai/gpt-oss-20b"
DEFAULT_SUMMARY_MODEL = "openai/gpt-oss-120b"
FALLBACK_MODELS = ["qwen/qwen3.8-27b", "openai/gpt-oss-20b", "openai/gpt-oss-120b", "allam-2-7b"]

# Kept well under Groq's 8,000 TPM free-tier limit.
CHUNK_CHAR_SIZE = 6000
CHUNK_OVERLAP = 300


class NotesError(Exception):
    # Raised when AI note generation fails across all candidate models.
    pass


def _get_groq_client() -> Groq:
    # Build a Groq client using the API key from .env.
    api_key = os.getenv("GROQ_API_KEY", "").strip()
    if not api_key:
        raise NotesError("GROQ_API_KEY is not configured in .env.")
    return Groq(api_key=api_key)


def _model_chain(task: str) -> list[str]:
    # Return an ordered, deduplicated list of Groq models for notes or summary tasks.
    notes_model = os.getenv("GROQ_NOTES_MODEL", DEFAULT_NOTES_MODEL).strip() or DEFAULT_NOTES_MODEL
    summary_model = os.getenv("GROQ_SUMMARY_MODEL", DEFAULT_SUMMARY_MODEL).strip() or DEFAULT_SUMMARY_MODEL
    primary = summary_model if task == "summary" else notes_model
    secondary = notes_model if task == "summary" else summary_model

    ordered = [primary, "qwen/qwen3.8-27b", secondary, *FALLBACK_MODELS]
    deduped = []
    for m in ordered:
        if m and m not in deduped:
            deduped.append(m)
    return deduped


def _is_rate_or_quota_error(exc: Exception) -> bool:
    # Detect 429 rate-limit, TPM, or TPD exhaustion errors from Groq.
    msg = str(exc).lower()
    return "429" in msg or "rate_limit" in msg or "rate limit" in msg or "tokens per day" in msg


def _call_groq(
    client: Groq,
    system_prompt: str,
    user_prompt: str,
    task: str = "notes",
    max_tokens: int = 2400,
) -> str:
    # Call Groq using the primary model and automatically fall back on 429/limit errors.
    models = _model_chain(task)
    errors = []

    for model in models:
        for attempt in range(2):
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
                if content:
                    return content
                errors.append(f"{model}: empty response")
                break
            except Exception as exc:
                err_text = str(exc)
                errors.append(f"{model}: {err_text[:180]}")
                # Immediately switch models on daily/quota limits instead of waiting.
                if _is_rate_or_quota_error(exc):
                    if "tokens per day" in err_text.lower() or "tpd" in err_text.lower():
                        break
                    if attempt == 0:
                        time.sleep(2)
                        continue
                    break
                if attempt == 0:
                    time.sleep(1)
                    continue
                break

    raise NotesError("Groq API call failed across all models: " + " | ".join(errors[:3]))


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
    # Generate structured study notes using GROQ_NOTES_MODEL with automatic fallback.
    client = _get_groq_client()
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
        return _call_groq(client, system_prompt, user_prompt, task="notes", max_tokens=2600)

    chunk_notes = []
    for idx, chunk in enumerate(chunks, start=1):
        part_prompt = (
            f"Lecture Title: {title} (Part {idx} of {len(chunks)})\n\n"
            "Extract concise, well-structured bullet notes covering all key concepts, "
            "definitions, explanations, examples, and code mentioned in this segment.\n\n"
            f"Transcript Segment:\n{chunk}"
        )
        chunk_notes.append(_call_groq(client, system_prompt, part_prompt, task="notes", max_tokens=1600))

    # Keep synthesis input compact if there are many chunks.
    combined_parts = "\n\n---\n\n".join(chunk_notes)
    if len(combined_parts) > 14000:
        return "\n\n---\n\n".join(
            f"### Part {i}\n\n{part}" for i, part in enumerate(chunk_notes, start=1)
        )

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
        f"Partial Notes:\n\n{combined_parts}"
    )
    return _call_groq(client, system_prompt, merge_prompt, task="summary", max_tokens=2800)


def _slugify_anchor(text: str) -> str:
    # Build a simple Markdown heading anchor link.
    cleaned = re.sub(r"[^a-z0-9\s-]", "", text.lower())
    return re.sub(r"\s+", "-", cleaned).strip("-")


def _generate_course_overview(course_title: str, lecture_titles: list[str]) -> str:
    # Generate a brief course overview via GROQ_SUMMARY_MODEL with fallback.
    fallback = (
        f"This document compiles structured study notes for **{course_title}** "
        f"across **{len(lecture_titles)}** processed lecture(s)."
    )
    if not lecture_titles:
        return fallback
    try:
        client = _get_groq_client()
        bullets = "\n".join(f"- {t}" for t in lecture_titles)
        prompt = (
            f"Course Title: {course_title}\n\n"
            f"Lectures:\n{bullets}\n\n"
            "Write a concise 1-paragraph course overview followed by 3-5 bullet points "
            "summarizing the learning outcomes. Do not add extra top-level headings."
        )
        return _call_groq(
            client,
            "You write concise, helpful Markdown course introductions.",
            prompt,
            task="summary",
            max_tokens=700,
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
