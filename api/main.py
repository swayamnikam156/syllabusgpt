import os
import pymupdf
from fastapi import FastAPI, Header, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from google import genai
from pydantic import BaseModel
from common import db, embed

NOT_FOUND = "I could not find this in your material."
app = FastAPI()
app.add_middleware(CORSMiddleware, allow_origins=[os.environ["WEB_URL"]],
                   allow_methods=["*"], allow_headers=["*"])
ai = genai.Client()

class Question(BaseModel):
    question: str

def check(password):
    if password != os.environ["APP_PASSWORD"]:
        raise HTTPException(401, "Wrong password")

@app.post("/ask")
def ask(body: Question, x_app_password: str = Header("")):
    check(x_app_password)
    rows = db.rpc("match_chunks", {"query_embedding": embed([body.question])[0],
                                   "match_count": 6}).execute().data
    if not rows:
        return {"answer": NOT_FOUND, "sources": []}
    context = "\n\n".join(f"[{i}] {r['content']}" for i, r in enumerate(rows, 1))
    prompt = ("Answer in exam style using only the notes below. "
              "Cite the note number like [1] after each point. "
              f"If the notes do not answer it, reply exactly: {NOT_FOUND}\n\n"
              f"NOTES:\n{context}\n\nQUESTION: {body.question}")
    reply = ai.models.generate_content(model=os.environ["GEMINI_MODEL"], contents=prompt)
    sources = [f"[{i}] {r['file_name']}, page {r['page']}" for i, r in enumerate(rows, 1)]
    return {"answer": reply.text, "sources": [] if NOT_FOUND in reply.text else sources}

@app.post("/upload")
def upload(file: UploadFile, x_app_password: str = Header("")):
    check(x_app_password)
    data = file.file.read(5_000_001)
    if len(data) > 5_000_000:
        raise HTTPException(413, "PDF must be under 5 MB")
    db.table("chunks").delete().eq("file_name", file.filename).execute()
    for number, page in enumerate(pymupdf.open(stream=data, filetype="pdf"), 1):
        words = page.get_text().split()
        parts = [" ".join(words[i:i + 180]) for i in range(0, len(words), 150)]
        if parts:
            db.table("chunks").insert([
                {"file_name": file.filename, "page": number, "content": t, "embedding": v}
                for t, v in zip(parts, embed(parts))]).execute()
    return {"ok": True}
from quiz import router
app.include_router(router)
