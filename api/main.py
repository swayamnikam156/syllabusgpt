import logging
import os
import time

from fastapi import BackgroundTasks, Depends, FastAPI, Form, Header, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from google import genai
from pydantic import BaseModel

from common import db, embed
from readers import read_pages

NOT_FOUND = "I could not find this in your material."
MAX_CHUNKS = 600
CHUNK_WORDS, STEP_WORDS = 300, 250

app = FastAPI()
@app.middleware("http")
async def catch_errors(request, call_next):
    """Turn crashes into readable errors, so the browser does not just say 'no connection'."""
    try:
        return await call_next(request)
    except Exception as error:
        logging.exception("Request failed")
        busy = "429" in str(error) or "503" in str(error) or "RESOURCE_EXHAUSTED" in str(error)
        return JSONResponse({"detail": "AI busy" if busy else "Server error"},
                            status_code=503 if busy else 500)


app.add_middleware(CORSMiddleware, allow_origins=[os.environ["WEB_URL"]],
                   allow_methods=["*"], allow_headers=["*"])
ai = genai.Client()

_tokens = {}    # login token -> (user id, expiry time)
_jobs = {}      # (user, file name) -> upload progress
_answers = {}   # (user, question, style, file, subject) -> (expiry time, reply)


def current_user(authorization: str = Header("")):
    token = authorization.removeprefix("Bearer ")
    hit = _tokens.get(token)
    if hit and hit[1] > time.time():
        return hit[0]
    try:
        user = db.auth.get_user(token).user.id
    except Exception:
        raise HTTPException(401, "Please log in")
    now = time.time()
    for old in [t for t, (_, end) in _tokens.items() if end < now]:
        del _tokens[old]
    _tokens[token] = (user, now + 120)
    return user


def use_quota(user):
    if not db.rpc("use_quota", {"owner": user, "max_use": 20}).execute().data:
        raise HTTPException(429, "Daily limit reached")


def limited(user: str = Depends(current_user)):
    use_quota(user)
    return user


def forget(user):
    for key in [k for k in _answers if k[0] == user]:
        del _answers[key]


@app.get("/health")
def health():
    try:
        db.table("usage").select("user_id").limit(1).execute()
    except Exception:
        pass
    return {"ok": True}


class Question(BaseModel):
    question: str
    style: str = ""
    file: str = ""
    subject: str = ""


@app.post("/ask")
def ask(body: Question, user: str = Depends(current_user)):
    key = (user, body.question.strip().lower(), body.style, body.file, body.subject)
    hit = _answers.get(key)
    if hit and hit[0] > time.time():
        return hit[1]
    use_quota(user)
    rows = db.rpc("match_chunks", {
        "query_embedding": embed([body.question], "RETRIEVAL_QUERY")[0],
        "query_text": body.question, "match_count": 6, "owner": user,
        "only_file": body.file or None, "only_subject": body.subject or None}).execute().data
    if not rows:
        return {"answer": NOT_FOUND, "sources": [], "texts": []}
    context = "\n\n".join(f"[{i}] {r['content']}" for i, r in enumerate(rows, 1))
    prompt = ("Use ONLY the notes below, never your own knowledge. "
              f"If they do not contain the answer, reply with only: {NOT_FOUND}\n"
              "Otherwise answer in exam style and cite the note number like [1].\n\n"
              f"NOTES:\n{context}\n\nQUESTION: {body.question}\nSTYLE: {body.style}")
    reply = ai.models.generate_content(model=os.environ["GEMINI_MODEL"], contents=prompt)
    found = NOT_FOUND not in reply.text
    result = {"answer": reply.text,
              "sources": [f"[{i}] {r['file_name']}, page {r['page']}" for i, r in enumerate(rows, 1)] if found else [],
              "texts": [r["content"] for r in rows] if found else []}
    try:
        db.table("history").insert({"user_id": user, "question": body.question,
                                    "answer": reply.text}).execute()
    except Exception:
        pass
    if found:
        _answers[key] = (time.time() + 3600, result)
    return result


def process(user, subject, name, data):
    job = _jobs[(user, name)]
    try:
        parts, numbers = [], []
        for number, text in read_pages(data, name):
            words = text.split()
            for begin in range(0, len(words), STEP_WORDS):
                parts.append(" ".join(words[begin:begin + CHUNK_WORDS]))
                numbers.append(number)
        if not parts:
            raise ValueError("No readable text was found in this file")
        if len(parts) > MAX_CHUNKS:
            raise ValueError("This file is too large for the free plan")
        job["total"] = len(parts)
        vectors = embed(parts, progress=lambda n: job.update(done=n))
        db.table("chunks").delete().eq("user_id", user).eq("file_name", name).execute()
        rows = [{"user_id": user, "subject": subject, "file_name": name, "page": n,
                 "content": t, "embedding": v} for t, n, v in zip(parts, numbers, vectors)]
        for i in range(0, len(rows), 100):
            db.table("chunks").insert(rows[i:i + 100]).execute()
        forget(user)
        job["state"] = "done"
    except Exception as error:
        why = re.search(r"quotaId': '([^']+)'", str(error))
        job["state"], job["message"] = "error", "Upload failed: " + (("Google limit " + why.group(1)) if why else str(error)[:120])
    job["time"] = time.time()


@app.post("/upload")
def upload(file: UploadFile, background: BackgroundTasks, subject: str = Form("General"),
           user: str = Depends(limited)):
    data = file.file.read(5_000_001)
    if len(data) > 5_000_000:
        raise HTTPException(413, "File must be under 5 MB")
    _jobs[(user, file.filename)] = {"state": "working", "done": 0, "total": 0,
                                    "message": "", "time": time.time()}
    background.add_task(process, user, subject, file.filename, data)
    return {"ok": True}


@app.get("/jobs")
def jobs(user: str = Depends(current_user)):
    now = time.time()
    for key in [k for k, j in _jobs.items() if j["state"] != "working" and j["time"] < now - 600]:
        del _jobs[key]
    return {"jobs": [{"name": k[1], **{f: j[f] for f in ("state", "done", "total", "message")}}
                     for k, j in _jobs.items() if k[0] == user]}


@app.get("/files")
def files(user: str = Depends(current_user)):
    rows = db.rpc("my_files", {"owner": user}).execute().data
    return {"files": [r["file_name"] for r in rows]}


@app.delete("/files")
def delete_file(name: str, user: str = Depends(current_user)):
    db.table("chunks").delete().eq("user_id", user).eq("file_name", name).execute()
    forget(user)
    return {"ok": True}


@app.get("/history")
def history(user: str = Depends(current_user)):
    rows = (db.table("history").select("id,question,answer").eq("user_id", user)
            .order("id", desc=True).limit(200).execute().data)
    return {"items": rows}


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


class Help(BaseModel):
    question: str
    draft: str = ""


@app.post("/hint")
def hint(body: Help, user: str = Depends(limited)):
    rows = db.rpc("match_chunks", {
        "query_embedding": embed([body.question], "RETRIEVAL_QUERY")[0],
        "query_text": body.question, "match_count": 6, "owner": user}).execute().data
    if not rows:
        return {"answer": NOT_FOUND, "sources": []}
    context = "\n\n".join(f"[{i}] {r['content']}" for i, r in enumerate(rows, 1))
    task = ("List missing points and claims the notes do not support. Do not rewrite the draft."
            if body.draft.strip() else
            "Give 3 to 5 step-by-step hints. Never write the final answer.")
    prompt = (f"Use only the notes below. Cite note numbers like [1]. {task}\n\n"
              f"NOTES:\n{context}\n\nQUESTION: {body.question}\nDRAFT: {body.draft}")
    reply = ai.models.generate_content(model=os.environ["GEMINI_MODEL"], contents=prompt)
    return {"answer": reply.text,
            "sources": [f"[{i}] {r['file_name']}, page {r['page']}" for i, r in enumerate(rows, 1)]}


@app.delete("/account")
def delete_account(user: str = Depends(current_user)):
    db.auth.admin.delete_user(user)
    forget(user)
    return {"ok": True}


from quiz import router  # noqa: E402
app.include_router(router)



