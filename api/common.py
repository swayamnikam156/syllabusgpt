import collections
import math
import os
import threading
import time

from dotenv import load_dotenv
from google import genai
from google.genai import types
from supabase import create_client

load_dotenv()
db = create_client(os.environ["SUPABASE_URL"], os.environ["SUPABASE_SECRET_KEY"])
_client = genai.Client()
MODEL = os.environ.get("EMBED_MODEL", "gemini-embedding-001")
LIMIT_DOCS = int(os.environ.get("EMBED_PER_MIN", "40"))   # free tier allows 100 a minute
LIMIT_QUERY = 95

_lock = threading.Lock()
_recent = collections.deque()  # (time, count)


def _wait(count, limit):
    while True:
        with _lock:
            now = time.time()
            while _recent and _recent[0][0] < now - 60:
                _recent.popleft()
            if sum(c for _, c in _recent) + count <= limit:
                _recent.append((now, count))
                return
        time.sleep(1)


def _unit(vector):
    size = math.sqrt(sum(x * x for x in vector)) or 1.0
    return [x / size for x in vector]


def embed(texts, kind="RETRIEVAL_DOCUMENT", progress=None):
    """Turn texts into 384-number vectors with the Gemini API, staying under the free limit."""
    limit = LIMIT_QUERY if kind == "RETRIEVAL_QUERY" else LIMIT_DOCS
    vectors = []
    for start in range(0, len(texts), 25):
        batch = texts[start:start + 25]
        _wait(len(batch), limit)
        for attempt in range(4):
            try:
                reply = _client.models.embed_content(
                    model=MODEL, contents=batch,
                    config=types.EmbedContentConfig(task_type=kind, output_dimensionality=384))
                break
            except Exception as error:
                busy = "429" in str(error) or "503" in str(error)
                if attempt == 3 or not busy or "PerDay" in str(error):
                    raise
                time.sleep(60 if "429" in str(error) else 3)
        vectors += [_unit(e.values) for e in reply.embeddings]
        if progress:
            progress(len(vectors))
    return vectors


