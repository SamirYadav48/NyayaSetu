# bot/views.py
import os
import base64
import json
import PyPDF2
import concurrent.futures

from django.utils import timezone

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser

from sentence_transformers import SentenceTransformer
from .models import Query, LegalChunk, LegalDocument

embedding_model = SentenceTransformer('all-MiniLM-L6-v2')


# ── Upload Legal Document ──────────────────────────────────────────────────────

class UploadLegalDocumentView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        if not request.user.is_staff:
            return Response({'error': 'Admin only'}, status=403)

        json_file = request.FILES.get('file')
        name = request.data.get('name', '').strip()
        law_category = request.data.get('law_category', '').strip()
        description = request.data.get('description', '').strip()

        if not json_file or not name or not law_category:
            return Response({'error': 'File, name and law_category are required'}, status=400)

        try:
            content = json_file.read().decode('utf-8')
            data = json.loads(content)

            doc = LegalDocument.objects.create(
                name=name,
                filename=json_file.name,
                law_category=law_category,
                description=description,
                uploaded_by=request.user,
            )

            chunks = extract_chunks_from_data(data, law_category)

            if not chunks:
                doc.delete()
                return Response({'error': 'No content found in JSON file'}, status=400)

            texts = [c['text'] for c in chunks]
            embeddings = embedding_model.encode(texts, show_progress_bar=False, batch_size=32)

            chunk_objects = []
            for chunk, embedding in zip(chunks, embeddings):
                chunk_objects.append(LegalChunk(
                    document=doc,
                    law=law_category,
                    article_number=chunk.get('article_number', ''),
                    article_title=chunk.get('article_title', ''),
                    chunk_type=chunk.get('type', 'article'),
                    text=chunk['text'],
                    embedding=embedding.tolist(),
                ))

            LegalChunk.objects.bulk_create(chunk_objects)
            doc.chunk_count = len(chunk_objects)
            doc.save()

            return Response({
                'message': f'Successfully processed {len(chunk_objects)} sections from {name}',
                'document_id': doc.id,
                'chunk_count': len(chunk_objects),
            }, status=201)

        except json.JSONDecodeError:
            return Response({'error': 'Invalid JSON file'}, status=400)
        except Exception as e:
            return Response({'error': str(e)}, status=500)

    def get(self, request):
        if not request.user.is_staff:
            return Response({'error': 'Admin only'}, status=403)
        docs = LegalDocument.objects.all()
        return Response([
            {
                'id': d.id,
                'name': d.name,
                'filename': d.filename,
                'law_category': d.law_category,
                'description': d.description,
                'chunk_count': d.chunk_count,
                'is_active': d.is_active,
                'uploaded_by': d.uploaded_by.email if d.uploaded_by else 'System',
                'created_at': str(d.created_at),
            }
            for d in docs
        ])

    def delete(self, request):
        if not request.user.is_staff:
            return Response({'error': 'Admin only'}, status=403)
        doc_id = request.data.get('document_id')
        try:
            doc = LegalDocument.objects.get(id=doc_id)
            doc.delete()
            return Response({'message': 'Document deleted successfully'})
        except LegalDocument.DoesNotExist:
            return Response({'error': 'Document not found'}, status=404)


def extract_chunks_from_data(data, law_name):
    chunks = []

    def clean_text(text):
        if not text:
            return ''
        text = text.replace('www.lawcommission.gov.np', '')
        text = ' '.join(text.split())
        return text.strip()

    content = data.get('structured_content', {})

    preamble = clean_text(content.get('preamble', ''))
    if preamble and len(preamble) > 100:
        chunks.append({
            'text': f"Law: {law_name}\nPreamble:\n{preamble[:800]}",
            'type': 'preamble',
            'article_number': '0',
            'article_title': 'Preamble',
        })

    for article in content.get('articles', []):
        number = article.get('number', '')
        title_text = article.get('title', '')
        full_text = clean_text(article.get('full_text', '') or article.get('content', ''))
        if full_text and len(full_text) > 50:
            chunk_text = full_text[:800] if len(full_text) > 800 else full_text
            chunks.append({
                'text': f"Law: {law_name}\nSection {number}: {title_text}\n\n{chunk_text}",
                'type': 'article',
                'article_number': number,
                'article_title': title_text,
            })

    return chunks


# ── Ask Bot ────────────────────────────────────────────────────────────────────

class AskBotView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def post(self, request):
        question = request.data.get('question', '').strip()
        image_file = request.FILES.get('image')
        pdf_file = request.FILES.get('pdf')

        if not question and not image_file and not pdf_file:
            return Response(
                {'error': 'Please provide a question or document'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if not os.path.exists('bot/index/legal_index.pkl'):
            return Response(
                {'error': 'Legal database not ready yet.'},
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )

        try:
            extracted_text = ''
            image_base64 = None
            file_type = None

            if pdf_file:
                extracted_text = extract_pdf_text(pdf_file)
                file_type = 'pdf'
                if not question:
                    question = "Please analyse this legal document and explain what it says and what my rights are."

            if image_file:
                image_data = image_file.read()
                image_base64 = base64.b64encode(image_data).decode('utf-8')
                file_type = 'image'
                if not question:
                    question = "Please analyse this legal document image and explain what it says and what my rights are."

            full_question = question
            if extracted_text:
                full_question = f"{question}\n\nDocument content:\n{extracted_text[:2000]}"

            display_question = question
            if file_type == 'pdf':
                display_question = f"📄 PDF: {question}"
            elif file_type == 'image':
                display_question = f"📷 Image: {question}"

            from .legal_bot import ask, ask_with_image

            # ── Run Ollama in background thread ────────
            # This prevents Django from blocking and keeps
            # the server responsive while Ollama processes
            with concurrent.futures.ThreadPoolExecutor() as executor:
                if image_base64:
                    future = executor.submit(
                        ask_with_image,
                        question,
                        image_base64,
                        image_file.content_type
                    )
                else:
                    future = executor.submit(ask, full_question)

                # Wait up to 120 seconds for Ollama to respond
                result = future.result(timeout=120)

            Query.objects.create(
                user=request.user,
                question=display_question,
                answer=result['answer'],
                law=result.get('law', ''),
                sources=result.get('sources', []),
            )

            return Response({
                'question': display_question,
                'answer': result['answer'],
                'sources': result.get('sources', []),
                'law': result.get('law', ''),
                'timestamp': timezone.now().isoformat(),
            })

        except concurrent.futures.TimeoutError:
            return Response(
                {'error': 'Request timed out. Please try a shorter question.'},
                status=status.HTTP_504_GATEWAY_TIMEOUT
            )
        except Exception as e:
            return Response(
                {'error': f'Bot error: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


def extract_pdf_text(pdf_file):
    try:
        reader = PyPDF2.PdfReader(pdf_file)
        text = ''
        for page in reader.pages:
            text += page.extract_text() + '\n'
        return text.strip()
    except Exception as e:
        print(f"PDF extraction error: {e}")
        return ''


# ── Query History ──────────────────────────────────────────────────────────────

class QueryHistoryView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        queries = Query.objects.filter(user=request.user)
        data = [
            {
                'id': q.id,
                'question': q.question,
                'answer': q.answer,
                'law': q.law,
                'sources': q.sources,
                'date': q.created_at.strftime('%b %d'),
                'full_date': q.created_at.isoformat(),
            }
            for q in queries
        ]
        return Response({'count': len(data), 'queries': data})


# ── Bot Status ─────────────────────────────────────────────────────────────────

class BotStatusView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        index_exists = os.path.exists('bot/index/legal_index.pkl')
        return Response({
            'ready': index_exists,
            'message': 'Bot is ready!' if index_exists else 'Legal database not built yet'
        })