import json, os, random
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from common import db, embed
from main import ai, current_user, limited

router = APIRouter()

class Topic(BaseModel):
    topic: str = ""
    subject: str = ""
    file: str = ""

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
    if body.file and not body.topic.strip():
        rows = (db.table("chunks").select("content").eq("user_id", user)
                .eq("file_name", body.file).limit(500).execute().data)
        rows = random.sample(rows, min(8, len(rows)))
    elif body.topic.strip():
        rows = db.rpc("match_chunks", {
            "query_embedding": embed([body.topic])[0], "query_text": body.topic,
            "match_count": 6, "owner": user, "only_file": body.file or None,
            "only_subject": body.subject or None}).execute().data
    else:
        rows = []
    if not rows:
        return {"questions": []}
    notes = "\n\n".join(r["content"] for r in rows)
    return {"questions": ask_json(
        "Using only these notes, write up to 5 two-mark exam questions. "
        "If a topic is given and the notes do not cover it, return []. "
        'Return a JSON list of objects with keys "question" and "model_answer".\n'
        f"TOPIC: {body.topic}\nNOTES:\n{notes}")}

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