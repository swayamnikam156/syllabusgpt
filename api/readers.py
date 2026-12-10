import io, os
import pymupdf
from docx import Document
from fastapi import HTTPException
from google import genai
from google.genai import types
from pptx import Presentation

def ask_file(data, mime, task="Copy all the text in this image. Reply with the text only."):
    client = genai.Client()
    reply = client.models.generate_content(
        model=os.environ["GEMINI_MODEL"],
        contents=[types.Part.from_bytes(data=data, mime_type=mime), task])
    return reply.text or ""

def read_pages(data, name):
    kind = name.lower().rsplit(".", 1)[-1]
    if kind == "pdf":
        pages, scanned = [], 0
        for n, page in enumerate(pymupdf.open(stream=data, filetype="pdf"), 1):
            text = page.get_text()
            if not text.strip() and scanned < 10:
                scanned += 1
                text = ask_file(page.get_pixmap(dpi=150).tobytes("png"), "image/png")
            pages.append((n, text))
        return pages
    if kind in ("png", "jpg", "jpeg"):
        return [(1, ask_file(data, "image/png" if kind == "png" else "image/jpeg"))]
    if kind in ("mp3", "wav"):
        return [(1, ask_file(data, "audio/" + kind,
                             "Transcribe this recording. Reply with the transcript only."))]
    if kind == "docx":
        doc = Document(io.BytesIO(data))
        return [(1, "\n".join(p.text for p in doc.paragraphs))]
    if kind == "pptx":
        slides = Presentation(io.BytesIO(data)).slides
        return [(n, "\n".join(s.text_frame.text for s in slide.shapes if s.has_text_frame))
                for n, slide in enumerate(slides, 1)]
    if kind == "txt":
        return [(1, data.decode("utf-8", errors="ignore"))]
    raise HTTPException(400, "Unsupported file type")