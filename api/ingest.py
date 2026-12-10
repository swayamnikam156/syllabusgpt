import os, sys
import pymupdf
from common import db, embed

path = sys.argv[1]
name = os.path.basename(path)
db.table("chunks").delete().eq("file_name", name).execute()

for number, page in enumerate(pymupdf.open(path), start=1):
    words = page.get_text().split()
    parts = [" ".join(words[i:i + 180]) for i in range(0, len(words), 150)]
    if not parts:
        continue
    rows = [{"file_name": name, "page": number, "content": t, "embedding": v}
            for t, v in zip(parts, embed(parts))]
    db.table("chunks").insert(rows).execute()
    print("Loaded page", number)