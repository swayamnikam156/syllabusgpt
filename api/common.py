import os
from dotenv import load_dotenv
from fastembed import TextEmbedding
from supabase import create_client

load_dotenv()
db = create_client(os.environ["SUPABASE_URL"], os.environ["SUPABASE_SECRET_KEY"])
model = TextEmbedding("BAAI/bge-small-en-v1.5")

def embed(texts):
    return [v.tolist() for v in model.embed(texts)]