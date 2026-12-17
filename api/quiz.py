import json, os
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from common import db, embed
from main import ai, current_user, limited

router = APIRouter()

class Topic(BaseModel):
    subject: str = ""
    topic: str

class Attempt(BaseModel):
    topic: str = ""
    question: str
    model_answer: str
    answer: str

def ask_json(prompt):
    reply = ai.models.generate_content(
        model=os.environ["GEMINI_MODEL"], contents=prompt,
        config={"response_mime_type": "application/json"})
    return json.loads(reply.text)

@router.post("/quiz")
def quiz(body: Topic, user: str = Depends(limited)):
    rows = db.rpc("match_chunks", {"query_text": body.topic, "query_embedding": embed([body.topic], "RETRIEVAL_QUERY")[0],
                                   "match_count": 6, "owner": user, "only_subject": body.subject or None}).execute().data
    if not rows:
        return {"questions": []}
    notes = "\n\n".join(r["content"] for r in rows)
    return {"questions": ask_json(
        "Using only these notes, write up to 5 two-mark exam questions on the topic. "
        "If the notes do not cover it, return []. Return a JSON list of objects "
        f'with keys "question" and "model_answer".\nTOPIC: {body.topic}\nNOTES:\n{notes}')}

@router.post("/mark")
def mark(body: Attempt, user: str = Depends(limited)):
    result = ask_json(
        'Mark the student answer out of 2 against the model answer. Return JSON with keys '
        f'"score" (0, 1 or 2) and "feedback" (one sentence).\n{body.model_dump_json()}')
    db.table("attempts").insert({"user_id": user, "topic": body.topic.strip().lower(),
                                 "score": int(result["score"])}).execute()
    return result

@router.get("/progress")
def progress(user: str = Depends(current_user)):
    scores = {}
    rows = db.table("attempts").select("topic,score").eq("user_id", user).execute().data
    for row in rows:
        scores.setdefault(row["topic"], []).append(row["score"])
    topics = [{"topic": t, "percent": round(50 * sum(s) / len(s))} for t, s in scores.items()]
    return {"topics": sorted(topics, key=lambda x: x["percent"])}



