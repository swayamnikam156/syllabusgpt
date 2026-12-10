import json, os
from fastapi import APIRouter, Header, HTTPException
from google import genai
from pydantic import BaseModel
from common import db, embed

router = APIRouter()
ai = genai.Client()

class Topic(BaseModel):
    topic: str

class Attempt(BaseModel):
    topic: str = ""
    question: str
    model_answer: str
    answer: str

def check(password):
    if password != os.environ["APP_PASSWORD"]:
        raise HTTPException(401, "Wrong password")

def ask_json(prompt):
    reply = ai.models.generate_content(
        model=os.environ["GEMINI_MODEL"], contents=prompt,
        config={"response_mime_type": "application/json"})
    return json.loads(reply.text)

@router.post("/quiz")
def quiz(body: Topic, x_app_password: str = Header("")):
    check(x_app_password)
    rows = db.rpc("match_chunks", {"query_embedding": embed([body.topic])[0],
                                   "match_count": 6}).execute().data
    notes = "\n\n".join(r["content"] for r in rows)
    return {"questions": ask_json(
        "Using only these notes, write up to 5 two-mark exam questions on the topic. "
        "If the notes do not cover it, return []. Return a JSON list of objects "
        f'with keys "question" and "model_answer".\nTOPIC: {body.topic}\nNOTES:\n{notes}')}

@router.post("/mark")
def mark(body: Attempt, x_app_password: str = Header("")):
    check(x_app_password)
    result = ask_json(
        'Mark the student answer out of 2 against the model answer. Return JSON with keys '
        f'"score" (0, 1 or 2) and "feedback" (one sentence).\n{body.model_dump_json()}')
    db.table("attempts").insert({"topic": body.topic.strip().lower(),
                                 "score": int(result["score"])}).execute()
    return result

@router.get("/progress")
def progress(x_app_password: str = Header("")):
    check(x_app_password)
    scores = {}
    for row in db.table("attempts").select("topic,score").execute().data:
        scores.setdefault(row["topic"], []).append(row["score"])
    topics = [{"topic": t, "percent": round(50 * sum(s) / len(s))} for t, s in scores.items()]
    return {"topics": sorted(topics, key=lambda x: x["percent"])}