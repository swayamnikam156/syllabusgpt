import math, os, time
from dotenv import load_dotenv
from google import genai
from google.genai import types
from supabase import create_client

load_dotenv()
db = create_client(os.environ["SUPABASE_URL"], os.environ["SUPABASE_SECRET_KEY"])
_client = genai.Client()
MODEL = os.environ.get("EMBED_MODEL", "gemini-embedding-001")


def _unit(vector):
    size = math.sqrt(sum(x * x for x in vector)) or 1.0
    return [x / size for x in vector]


def embed(texts, kind="RETRIEVAL_DOCUMENT"):
    """Turn texts into 384-number vectors using the Gemini API (no heavy local model)."""
    vectors = []
    for start in range(0, len(texts), 50):
        batch = texts[start:start + 50]
        for attempt in range(5):
            try:
                reply = _client.models.embed_content(
                    model=MODEL, contents=batch,
                    config=types.EmbedContentConfig(task_type=kind, output_dimensionality=384))
                break
            except Exception:
                if attempt == 4:
                    raise
                time.sleep(2 ** attempt * 2)
        vectors += [_unit(e.values) for e in reply.embeddings]
    return vectors
