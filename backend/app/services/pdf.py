from datetime import datetime, timezone
import html
import io
import re
from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    HRFlowable,
    Paragraph,
    Preformatted,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

ACCENT = colors.HexColor("#4F46E5")
INK = colors.HexColor("#0F172A")
BODY = colors.HexColor("#1E293B")
MUTED = colors.HexColor("#64748B")
BORDER = colors.HexColor("#E2E8F0")
CALLOUT_BG = colors.HexColor("#EEF2FF")
CODE_BG = colors.HexColor("#0F172A")
CODE_FG = colors.HexColor("#E2E8F0")
TABLE_HDR = colors.HexColor("#F1F5F9")
PAGE_MARGIN = 18 * mm
CONTENT_WIDTH = A4[0] - (PAGE_MARGIN * 2)

_UNICODE_REPLACEMENTS = {
    "\u2014": "--",
    "\u2013": "-",
    "\u2018": "'",
    "\u2019": "'",
    "\u201c": '"',
    "\u201d": '"',
    "\u2022": "-",
    "\u2026": "...",
    "\u00a0": " ",
    "\u2192": "->",
    "\u2190": "<-",
    "\u21d2": "=>",
    "\u2264": "<=",
    "\u2265": ">=",
    "\u2260": "!=",
    "\u00d7": "x",
    "\u2011": "-",
    "\u2212": "-",
}


def _safe_text(text: str) -> str:
    # Normalize common Unicode punctuation so built-in PDF fonts render cleanly.
    for src, dst in _UNICODE_REPLACEMENTS.items():
        text = text.replace(src, dst)
    return text.encode("latin-1", "ignore").decode("latin-1")


def _inline_markup(text: str) -> str:
    # Convert inline Markdown (**bold**, *italic*, `code`, [link](url)) to ReportLab XML.
    safe = html.escape(_safe_text(text))
    safe = re.sub(
        r"\[([^\]]+)\]\((https?://[^\s)]+)\)",
        r'<a href="\2" color="#4F46E5"><u>\1</u></a>',
        safe,
    )
    safe = re.sub(
        r"`([^`]+)`",
        r'<font name="Courier" size="8.8" color="#334155">\1</font>',
        safe,
    )
    safe = re.sub(r"\*\*([^*]+)\*\*", r"<b>\1</b>", safe)
    safe = re.sub(r"(?<!\*)\*([^*]+)\*(?!\*)", r"<i>\1</i>", safe)
    return safe


def _build_styles():
    # Create consistent editorial typography styles for the generated PDF.
    base = getSampleStyleSheet()
    return {
        "doc_title": ParagraphStyle(
            "DocTitle",
            parent=base["Title"],
            fontName="Helvetica-Bold",
            fontSize=20,
            leading=25,
            textColor=INK,
            alignment=TA_LEFT,
            spaceAfter=4,
        ),
        "meta": ParagraphStyle(
            "Meta",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=8.8,
            leading=13,
            textColor=MUTED,
            spaceAfter=2,
        ),
        "h1": ParagraphStyle(
            "H1",
            parent=base["Heading1"],
            fontName="Helvetica-Bold",
            fontSize=16,
            leading=21,
            textColor=INK,
            spaceBefore=14,
            spaceAfter=6,
            keepWithNext=True,
        ),
        "h2": ParagraphStyle(
            "H2",
            parent=base["Heading2"],
            fontName="Helvetica-Bold",
            fontSize=13,
            leading=18,
            textColor=INK,
            spaceBefore=13,
            spaceAfter=4,
            keepWithNext=True,
        ),
        "h3": ParagraphStyle(
            "H3",
            parent=base["Heading3"],
            fontName="Helvetica-Bold",
            fontSize=10.8,
            leading=15,
            textColor=BODY,
            spaceBefore=9,
            spaceAfter=3,
            keepWithNext=True,
        ),
        "body": ParagraphStyle(
            "Body",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=9.6,
            leading=14.5,
            textColor=BODY,
            spaceAfter=6,
        ),
        "bullet": ParagraphStyle(
            "Bullet",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=9.4,
            leading=14,
            textColor=BODY,
            leftIndent=14,
            firstLineIndent=-8,
            spaceAfter=3,
        ),
        "callout": ParagraphStyle(
            "Callout",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=9.2,
            leading=13.5,
            textColor=colors.HexColor("#312E81"),
        ),
        "code": ParagraphStyle(
            "Code",
            parent=base["Code"],
            fontName="Courier",
            fontSize=8,
            leading=11.5,
            textColor=CODE_FG,
            backColor=CODE_BG,
            leftIndent=8,
            rightIndent=8,
            spaceBefore=4,
            spaceAfter=8,
        ),
        "table_cell": ParagraphStyle(
            "TableCell",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=8.6,
            leading=12,
            textColor=BODY,
        ),
    }


def _make_callout(text: str, styles: dict) -> Table:
    # Wrap blockquote text in a styled tinted callout box.
    para = Paragraph(_inline_markup(text), styles["callout"])
    box = Table([[para]], colWidths=[CONTENT_WIDTH])
    box.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), CALLOUT_BG),
                ("LINEBEFORE", (0, 0), (0, -1), 3, ACCENT),
                ("LEFTPADDING", (0, 0), (-1, -1), 10),
                ("RIGHTPADDING", (0, 0), (-1, -1), 10),
                ("TOPPADDING", (0, 0), (-1, -1), 7),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
            ]
        )
    )
    return box


def _make_code_block(code_lines: list[str], styles: dict) -> Table:
    # Render a fenced code block inside a dark slate padded container.
    raw = _safe_text("\n".join(code_lines))
    pre = Preformatted(raw, styles["code"])
    box = Table([[pre]], colWidths=[CONTENT_WIDTH])
    box.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), CODE_BG),
                ("LEFTPADDING", (0, 0), (-1, -1), 8),
                ("RIGHTPADDING", (0, 0), (-1, -1), 8),
                ("TOPPADDING", (0, 0), (-1, -1), 6),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
            ]
        )
    )
    return box


def _make_table(rows: list[list[str]], styles: dict) -> Table:
    # Convert parsed Markdown table rows into a styled ReportLab Table.
    data = []
    for r_idx, row in enumerate(rows):
        cells = []
        for cell in row:
            text = _inline_markup(cell.strip())
            if r_idx == 0:
                text = f"<b>{text}</b>"
            cells.append(Paragraph(text, styles["table_cell"]))
        data.append(cells)

    col_count = max(len(r) for r in data)
    for r in data:
        while len(r) < col_count:
            r.append(Paragraph("", styles["table_cell"]))

    tbl = Table(data, colWidths=[CONTENT_WIDTH / col_count] * col_count, repeatRows=1)
    tbl.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), TABLE_HDR),
                ("GRID", (0, 0), (-1, -1), 0.5, BORDER),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("LEFTPADDING", (0, 0), (-1, -1), 6),
                ("RIGHTPADDING", (0, 0), (-1, -1), 6),
                ("TOPPADDING", (0, 0), (-1, -1), 5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ]
        )
    )
    return tbl


def _is_table_separator(line: str) -> bool:
    # Detect Markdown table separator rows like | --- | :---: |.
    stripped = line.strip()
    return bool(re.fullmatch(r"\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?", stripped))


def _split_table_row(line: str) -> list[str]:
    # Split a Markdown pipe table line into trimmed cell strings.
    stripped = line.strip().strip("|")
    return [cell.strip() for cell in stripped.split("|")]


def generate_notes_pdf(
    title: str,
    markdown_text: str,
    source_url: str | None = None,
    language: str | None = None,
) -> bytes:
    # Render Markdown study notes into a formatted PDF byte stream using ReportLab.
    buffer = io.BytesIO()
    styles = _build_styles()
    safe_title = _safe_text(title)

    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        leftMargin=18 * mm,
        rightMargin=18 * mm,
        topMargin=18 * mm,
        bottomMargin=18 * mm,
        title=safe_title,
        author="NoteGPT",
    )

    def _draw_footer(canvas, _doc):
        canvas.saveState()
        canvas.setStrokeColor(BORDER)
        canvas.setLineWidth(0.5)
        canvas.line(18 * mm, 13 * mm, A4[0] - 18 * mm, 13 * mm)
        canvas.setFont("Helvetica", 7.8)
        canvas.setFillColor(MUTED)
        short_title = safe_title if len(safe_title) <= 68 else safe_title[:65] + "..."
        canvas.drawString(18 * mm, 8.5 * mm, short_title)
        canvas.drawRightString(A4[0] - 18 * mm, 8.5 * mm, f"Page {canvas.getPageNumber()}")
        canvas.restoreState()

    story = [Paragraph(html.escape(safe_title), styles["doc_title"])]
    meta_parts = [f"Generated {datetime.now(timezone.utc).strftime('%b %d, %Y')}"]
    if language:
        meta_parts.append(f"Captions: {language}")
    story.append(Paragraph("  |  ".join(meta_parts), styles["meta"]))
    if source_url:
        safe_url = html.escape(source_url)
        story.append(
            Paragraph(
                f'Source: <a href="{safe_url}" color="#4F46E5"><u>{safe_url}</u></a>',
                styles["meta"],
            )
        )
    story.append(Spacer(1, 3 * mm))
    story.append(HRFlowable(width="100%", thickness=1.5, color=ACCENT, spaceAfter=8))

    lines = (markdown_text or "").replace("\r\n", "\n").split("\n")
    idx = 0
    in_code = False
    code_lines: list[str] = []

    while idx < len(lines):
        line = lines[idx]
        stripped = line.strip()

        if stripped.startswith("```"):
            if in_code:
                story.append(_make_code_block(code_lines, styles))
                story.append(Spacer(1, 3 * mm))
                code_lines = []
                in_code = False
            else:
                in_code = True
            idx += 1
            continue

        if in_code:
            code_lines.append(line)
            idx += 1
            continue

        if not stripped:
            idx += 1
            continue

        if re.fullmatch(r"(-{3,}|\*{3,}|_{3,})", stripped):
            story.append(Spacer(1, 2 * mm))
            story.append(HRFlowable(width="100%", thickness=0.6, color=BORDER, spaceAfter=6))
            idx += 1
            continue

        if "|" in stripped and idx + 1 < len(lines) and _is_table_separator(lines[idx + 1]):
            table_rows = [_split_table_row(line)]
            idx += 2
            while idx < len(lines) and "|" in lines[idx].strip() and lines[idx].strip():
                table_rows.append(_split_table_row(lines[idx]))
                idx += 1
            story.append(_make_table(table_rows, styles))
            story.append(Spacer(1, 4 * mm))
            continue

        heading_match = re.match(r"^(#{1,4})\s+(.+)$", stripped)
        if heading_match:
            level = len(heading_match.group(1))
            text = _inline_markup(heading_match.group(2).strip())
            if level == 1:
                story.append(Paragraph(text, styles["h1"]))
            elif level == 2:
                story.append(Paragraph(text, styles["h2"]))
                story.append(HRFlowable(width="100%", thickness=0.5, color=BORDER, spaceAfter=4))
            else:
                story.append(Paragraph(text, styles["h3"]))
            idx += 1
            continue

        if stripped.startswith(">"):
            quote_lines = []
            while idx < len(lines) and lines[idx].strip().startswith(">"):
                quote_lines.append(lines[idx].strip().lstrip(">").strip())
                idx += 1
            story.append(_make_callout(" ".join(quote_lines), styles))
            story.append(Spacer(1, 3 * mm))
            continue

        bullet_match = re.match(r"^(\s*)[-*+]\s+(.+)$", line)
        if bullet_match:
            indent = min(len(bullet_match.group(1)) // 2, 3) * 10
            style = ParagraphStyle(
                f"Bullet_{indent}",
                parent=styles["bullet"],
                leftIndent=14 + indent,
            )
            story.append(Paragraph(f"- {_inline_markup(bullet_match.group(2).strip())}", style))
            idx += 1
            continue

        ordered_match = re.match(r"^(\s*)(\d+)\.\s+(.+)$", line)
        if ordered_match:
            indent = min(len(ordered_match.group(1)) // 2, 3) * 10
            style = ParagraphStyle(
                f"Ordered_{indent}",
                parent=styles["bullet"],
                leftIndent=16 + indent,
            )
            story.append(
                Paragraph(
                    f"<b>{ordered_match.group(2)}.</b> {_inline_markup(ordered_match.group(3).strip())}",
                    style,
                )
            )
            idx += 1
            continue

        para_lines = [stripped]
        idx += 1
        while idx < len(lines):
            nxt = lines[idx].strip()
            if (
                not nxt
                or nxt.startswith(("#", "```", ">"))
                or re.match(r"^(\s*)[-*+]\s+", lines[idx])
                or re.match(r"^(\s*)\d+\.\s+", lines[idx])
                or re.fullmatch(r"(-{3,}|\*{3,}|_{3,})", nxt)
            ):
                break
            para_lines.append(nxt)
            idx += 1
        story.append(Paragraph(_inline_markup(" ".join(para_lines)), styles["body"]))

    if code_lines:
        story.append(_make_code_block(code_lines, styles))

    doc.build(story, onFirstPage=_draw_footer, onLaterPages=_draw_footer)
    return buffer.getvalue()
