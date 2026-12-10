import io
import pymupdf
from docx import Document
from fastapi import HTTPException
from pptx import Presentation

def read_pages(data, name):
    kind = name.lower().rsplit(".", 1)[-1]
    if kind == "pdf":
        pdf = pymupdf.open(stream=data, filetype="pdf")
        return [(n, p.get_text()) for n, p in enumerate(pdf, 1)]
    if kind == "docx":
        doc = Document(io.BytesIO(data))
        return [(1, "\n".join(p.text for p in doc.paragraphs))]
    if kind == "pptx":
        slides = Presentation(io.BytesIO(data)).slides
        return [(n, "\n".join(s.text_frame.text for s in slide.shapes if s.has_text_frame))
                for n, slide in enumerate(slides, 1)]
    if kind == "txt":
        return [(1, data.decode("utf-8", errors="ignore"))]
    raise HTTPException(400, "Use a PDF, DOCX, PPTX or TXT file")