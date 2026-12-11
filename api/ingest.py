import os, sys
from common import db, embed
from readers import read_pages

path, user, subject = sys.argv[1], sys.argv[2], sys.argv[3]
name = os.path.basename(path)
with open(path, "rb") as f:
    pages = read_pages(f.read(), name)

db.table("chunks").delete().eq("user_id", user).eq("file_name", name).execute()
total = 0
for number, text in pages:
    words = text.split()
    parts = [" ".join(words[i:i + 180]) for i in range(0, len(words), 150)]
    if parts:
        db.table("chunks").insert([
            {"user_id": user, "subject": subject, "file_name": name,
             "page": number, "content": t, "embedding": v}
            for t, v in zip(parts, embed(parts))]).execute()
        total += len(parts)
    print(f"Page {number} of {len(pages)}")
print("Done. Chunks saved:", total)