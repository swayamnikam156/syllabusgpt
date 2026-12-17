import os
import pymupdf
from fastapi import Depends, FastAPI, Header, HTTPException, UploadFile, Form
from fastapi.middleware.cors import CORSMiddleware
from google import genai
from pydantic import BaseModel
from common import db, embed
from readers import read_pages

NOT_FOUND = "I could not find this in your material."
app = FastAPI()
app.add_middleware(CORSMiddleware, allow_origins=[os.environ["WEB_URL"]],
                   allow_methods=["*"], allow_headers=["*"])
ai = genai.Client()

def current_user(authorization: str = Header("")):
    try:
        return db.auth.get_user(authorization.removeprefix("Bearer ")).user.id
    except Exception:
        raise HTTPException(401, "Please log in")

def limited(user: str = Depends(current_user)):
    if not db.rpc("use_quota", {"owner": user, "max_use": 20}).execute().data:
        raise HTTPException(429, "Daily limit reached")
    return user

class Question(BaseModel):
    subject: str = ""
    file: str = ""
    style: str = ""
    question: str

@app.post("/ask")
def ask(body: Question, user: str = Depends(limited)):
    rows = db.rpc("match_chunks", {"query_text": body.question, "query_embedding": embed([body.question], "RETRIEVAL_QUERY")[0],
                                   "match_count": 6, "owner": user, "only_subject": getattr(body, "subject", "") or None, "only_file": getattr(body, "file", "") or None}).execute().data
    if not rows:
        return {"answer": NOT_FOUND, "sources": []}
    context = "\n\n".join(f"[{i}] {r['content']}" for i, r in enumerate(rows, 1))
    prompt = ("Use ONLY the notes below, never your own knowledge. "
              f"If they do not contain the answer, reply with only: {NOT_FOUND}\n"
              "Otherwise answer in exam style and cite the note number like [1].\n\n"
              f"NOTES:\n{context}\n\nQUESTION: {body.question}\nSTYLE: {body.style}")
    reply = ai.models.generate_content(model=os.environ["GEMINI_MODEL"], contents=prompt)
    sources = [f"[{i}] {r['file_name']}, page {r['page']}" for i, r in enumerate(rows, 1)]
    db.table("history").insert({"user_id": user, "question": body.question, "answer": reply.text}).execute()
    return {"answer": reply.text, "sources": [] if NOT_FOUND in reply.text else sources, "texts": [r["content"] for r in rows]}

@app.post("/upload")
def upload(file: UploadFile, subject: str = Form("General"), user: str = Depends(limited)):
    data = file.file.read(5_000_001)
    if len(data) > 5_000_000:
        raise HTTPException(413, "File must be under 5 MB")
    db.table("chunks").delete().eq("user_id", user).eq("file_name", file.filename).execute()
    for number, page in read_pages(data, file.filename):
        words = page.split()
        parts = [" ".join(words[i:i + 180]) for i in range(0, len(words), 150)]
        if parts:
            db.table("chunks").insert([
                {"user_id": user, "subject": subject, "file_name": file.filename, "page": number,
                 "content": t, "embedding": v}
                for t, v in zip(parts, embed(parts))]).execute()
    return {"ok": True}

from quiz import router
app.include_router(router)
@app.get("/files")
def files(user: str = Depends(current_user)):
    names, start = set(), 0
    while True:
        rows = (db.table("chunks").select("file_name").eq("user_id", user)
                .order("id").range(start, start + 999).execute().data)
        if not rows:
            return {"files": sorted(names)}
        names.update(r["file_name"] for r in rows)
        start += len(rows)

@app.delete("/files")
def delete_file(name: str, user: str = Depends(current_user)):
    db.table("chunks").delete().eq("user_id", user).eq("file_name", name).execute()
    return {"ok": True}
class Help(BaseModel):
    question: str
    draft: str = ""

@app.post("/hint")
def hint(body: Help, user: str = Depends(limited)):
    rows = db.rpc("match_chunks", {"query_text": body.question, "query_embedding": embed([body.question], "RETRIEVAL_QUERY")[0],
                                   "match_count": 6, "owner": user, "only_subject": getattr(body, "subject", "") or None, "only_file": getattr(body, "file", "") or None}).execute().data
    if not rows:
        return {"answer": NOT_FOUND, "sources": []}
    context = "\n\n".join(f"[{i}] {r['content']}" for i, r in enumerate(rows, 1))
    task = ("List missing points and claims the notes do not support. Do not rewrite the draft."
            if body.draft.strip() else
            "Give 3 to 5 step-by-step hints. Never write the final answer.")
    prompt = (f"Use only the notes below. Cite note numbers like [1]. {task}\n\n"
              f"NOTES:\n{context}\n\nQUESTION: {body.question}\nDRAFT: {body.draft}")
    reply = ai.models.generate_content(model=os.environ["GEMINI_MODEL"], contents=prompt)
    sources = [f"[{i}] {r['file_name']}, page {r['page']}" for i, r in enumerate(rows, 1)]
    return {"answer": reply.text, "sources": sources}
@app.get("/history")
def history(user: str = Depends(current_user)):
    rows = (db.table("history").select("id,question,answer").eq("user_id", user)
            .order("id", desc=True).limit(200).execute().data)
    return {"items": rows}



@app.delete("/account")
def delete_account(user: str = Depends(current_user)):
    db.auth.admin.delete_user(user)
    return {"ok": True}




class FileName(BaseModel):
    name: str

@app.post("/summary")
def summary(body: FileName, user: str = Depends(limited)):
    rows = (db.table("chunks").select("content,page").eq("user_id", user)
            .eq("file_name", body.name).order("id").limit(150).execute().data)
    if not rows:
        raise HTTPException(404, "File not found")
    notes = "\n".join(f"[page {r['page']}] {r['content']}" for r in rows)
    prompt = ("Using only these notes, write short revision points with headings. "
              f"Give the page number after each point.\n\nNOTES:\n{notes}")
    reply = ai.models.generate_content(model=os.environ["GEMINI_MODEL"], contents=prompt)
    return {"answer": reply.text, "partial": len(rows) == 150}


