import os
import sys
import json
import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "core.settings")
django.setup()

from bot.models import LegalChunk, LegalDocument
from sentence_transformers import SentenceTransformer

CHUNKS_FILE = "/app/bot/legal_data/rag_chunks.jsonl"
MODEL_NAME  = "all-MiniLM-L6-v2"

print("Loading embedding model...")
model = SentenceTransformer(MODEL_NAME)

LAW_NAME_MAP = {
    "Constitutional Law":      "Constitutional Law",
    "Traffic Law":             "Traffic Law",
    "Labour Law":              "Labour Law",
    "Consumer Protection Law": "Consumer Protection Law",
}

print(f"Reading chunks from {CHUNKS_FILE}...")
chunks = []
with open(CHUNKS_FILE, encoding="utf-8") as f:
    for line in f:
        line = line.strip()
        if line:
            chunks.append(json.loads(line))

print(f"Total chunks to load: {len(chunks)}")

print("Clearing old chunks...")
LegalChunk.objects.all().delete()
LegalDocument.objects.all().delete()

law_docs = {}
for law_name in LAW_NAME_MAP.values():
    doc = LegalDocument.objects.create(
        name=law_name,
        filename=f"{law_name.lower().replace()}.jsonl"
    )