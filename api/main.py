import os
from fastapi import FastAPI, Header, HTTPException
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

@app.post("/ask")
def ask(body: Question, x_app_password: str = Header("")):
    if x_app_password != os.environ["APP_PASSWORD"]:
        raise HTTPException(401, "Wrong password")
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