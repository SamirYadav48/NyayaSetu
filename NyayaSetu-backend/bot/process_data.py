# bot/process_data.py
import json
import os
import sys
import numpy as np

# Setup Django
sys.path.insert(0, '/app')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')

import django
django.setup()

from sentence_transformers import SentenceTransformer
from bot.models import LegalChunk

MODEL_NAME = 'all-MiniLM-L6-v2'
DATA_FOLDER = 'bot/legal_data/'

model = SentenceTransformer(MODEL_NAME)


def clean_text(text):
    if not text:
        return ''
    text = text.replace('www.lawcommission.gov.np', '')
    text = ' '.join(text.split())
    return text.strip()


def extract_chunks(json_file_path):
    chunks = []
    filename = os.path.basename(json_file_path).replace('.jsonl', '').replace('.json', '')
    law_name = filename.replace('_', ' ').title()
    print(f"  Processing: {law_name} ({os.path.basename(json_file_path)})")

    with open(json_file_path, 'r', encoding='utf-8') as f:
        content = f.read().strip()

    if not content:
        print(f"  → File is empty, skipping")
        return chunks

    # ── Detect format ─────────────────────────────────────────────────────
    # JSONL format: each line is a separate JSON object like {"text":..., "metadata":...}
    # Old format: single JSON object with structured_content.articles

    first_line = content.splitlines()[0].strip()

    try:
        first_obj = json.loads(first_line)
        is_jsonl = 'text' in first_obj and 'metadata' in first_obj
    except Exception:
        is_jsonl = False

    if is_jsonl:
        print(f"  → Detected JSONL format")
        for line_num, line in enumerate(content.splitlines(), 1):
            line = line.strip()
            if not line:
                continue
            try:
                obj = json.loads(line)
                text = clean_text(obj.get('text', ''))
                meta = obj.get('metadata', {})
                if text and len(text) > 30:
                    chunks.append({
                        'text': text,
                        'law': meta.get('source_law', law_name),
                        'type': meta.get('type', 'article'),
                        'article_number': str(meta.get('article_number', '')),
                        'article_title': meta.get('article_title', ''),
                    })
            except json.JSONDecodeError as e:
                print(f"  → Skipping line {line_num}: {e}")
                continue

    else:
        print(f"  → Detected structured JSON format")
        try:
            data = json.loads(content)
        except json.JSONDecodeError as e:
            print(f"  → Could not parse JSON: {e}")
            return chunks

        content_data = data.get('structured_content', {})

        # Preamble
        preamble = clean_text(content_data.get('preamble', ''))
        if preamble and len(preamble) > 100:
            chunks.append({
                'text': f"Law: {law_name}\nPreamble:\n{preamble[:800]}",
                'law': law_name,
                'type': 'preamble',
                'article_number': '0',
                'article_title': 'Preamble',
            })

        # Articles
        articles = content_data.get('articles', [])
        for article in articles:
            number = article.get('number', '')
            title_text = article.get('title', '')
            full_text = clean_text(
                article.get('full_text', '') or article.get('content', '')
            )
            if full_text and len(full_text) > 50:
                chunk_text = full_text[:800] if len(full_text) > 800 else full_text
                chunks.append({
                    'text': f"Law: {law_name}\nSection {number}: {title_text}\n\n{chunk_text}",
                    'law': law_name,
                    'type': 'article',
                    'article_number': str(number),
                    'article_title': title_text,
                })

    print(f"  → {len(chunks)} chunks extracted")
    return chunks


def process_all_files():
    all_chunks = []

    print("🔍 Reading JSON files...")
    for filename in os.listdir(DATA_FOLDER):
        if filename.endswith('.json') or filename.endswith('.jsonl'):
            filepath = os.path.join(DATA_FOLDER, filename)
            chunks = extract_chunks(filepath)
            all_chunks.extend(chunks)

    print(f"\n📚 Total chunks: {len(all_chunks)}")

    if len(all_chunks) == 0:
        print("⚠️  No chunks found! Check your file format.")
        return

    print("⚙️  Building embeddings (this takes 2-3 minutes)...")

    texts = [chunk['text'] for chunk in all_chunks]
    embeddings = model.encode(texts, show_progress_bar=True, batch_size=32)

    print("💾 Saving to PostgreSQL...")

    # Clear old data
    deleted = LegalChunk.objects.all().delete()
    print(f"  → Cleared old chunks")

    # Save new chunks
    objects = []
    for chunk, embedding in zip(all_chunks, embeddings):
        objects.append(LegalChunk(
            law=chunk['law'],
            article_number=chunk.get('article_number', ''),
            article_title=chunk.get('article_title', ''),
            chunk_type=chunk.get('type', 'article'),
            text=chunk['text'],
            embedding=embedding.tolist(),
        ))

    # Bulk insert in batches
    batch_size = 50
    for i in range(0, len(objects), batch_size):
        batch = objects[i:i + batch_size]
        LegalChunk.objects.bulk_create(batch)
        print(f"  → Saved {min(i + batch_size, len(objects))}/{len(objects)} chunks")

    total = LegalChunk.objects.count()
    laws = list(LegalChunk.objects.values_list('law', flat=True).distinct())

    print(f"\n✅ Done!")
    print(f"   Total chunks in PostgreSQL: {total}")
    print(f"   Laws indexed: {laws}")


if __name__ == '__main__':
    process_all_files()