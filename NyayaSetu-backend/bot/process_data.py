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
    with open(json_file_path, 'r', encoding='utf-8') as f:
        data = json.load(f)

    filename = os.path.basename(json_file_path).replace('.json', '')
    law_name = filename.replace('_', ' ').title()
    print(f"  Processing: {law_name}")

    content = data.get('structured_content', {})

    # Preamble
    preamble = clean_text(content.get('preamble', ''))
    if preamble and len(preamble) > 100:
        chunks.append({
            'text': f"Law: {law_name}\nPreamble:\n{preamble[:800]}",
            'law': law_name,
            'type': 'preamble',
            'article_number': '0',
            'article_title': 'Preamble',
        })

    # Articles
    articles = content.get('articles', [])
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
                'article_number': number,
                'article_title': title_text,
            })

    print(f"  → {len(chunks)} chunks extracted")
    return chunks


def process_all_files():
    all_chunks = []

    print("🔍 Reading JSON files...")
    for filename in os.listdir(DATA_FOLDER):
        if filename.endswith('.json'):
            filepath = os.path.join(DATA_FOLDER, filename)
            chunks = extract_chunks(filepath)
            all_chunks.extend(chunks)

    print(f"\n📚 Total chunks: {len(all_chunks)}")
    print("⚙️  Building embeddings (this takes 2-3 minutes)...")

    texts = [chunk['text'] for chunk in all_chunks]
    embeddings = model.encode(texts, show_progress_bar=True, batch_size=32)

    print("💾 Saving to PostgreSQL...")

    # Clear old data
    deleted = LegalChunk.objects.all().delete()
    print(f"  → Cleared old chunks")

    # Save new chunks with embeddings to PostgreSQL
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