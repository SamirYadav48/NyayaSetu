# bot/legal_bot.py
import requests
from sentence_transformers import SentenceTransformer

MODEL_NAME = 'all-MiniLM-L6-v2'
OLLAMA_URL = 'http://host.docker.internal:11434/api/generate'

model = SentenceTransformer(MODEL_NAME)


def search(query, top_k=5):
    """Search PostgreSQL for most relevant legal sections"""
    from bot.models import LegalChunk
    from pgvector.django import L2Distance

    query_embedding = model.encode([query])[0].tolist()

    results = LegalChunk.objects.annotate(
        distance=L2Distance('embedding', query_embedding)
    ).order_by('distance')[:top_k]

    return [
        {
            'text': r.text,
            'law': r.law,
            'article': r.article_title,
            'article_number': r.article_number,
            'score': float(r.distance),
        }
        for r in results
    ]


def build_context(relevant_sections):
    """Build clean context from retrieved sections"""
    context_parts = []
    for r in relevant_sections:
        clean_text = r['text']
        lines = clean_text.split('\n')
        content_lines = [l for l in lines if not l.startswith('Law:')]
        clean_text = '\n'.join(content_lines).strip()
        header = f"[{r['law']} - Section {r['article_number']}: {r['article']}]"
        context_parts.append(f"{header}\n{clean_text[:600]}")

    return "\n\n".join(context_parts)


def ask(question):
    """Answer a legal question with interpretation and practical solution"""

    relevant = search(question)

    if not relevant:
        return {
            'answer': 'I could not find relevant information for your question in the legal database. Please try rephrasing your question or consult a lawyer.',
            'sources': [],
            'law': 'Unknown'
        }

    context = build_context(relevant)

    # ── Improved prompt ───────────────────────────────
    prompt = f"""You are NyayaSetu, an expert legal assistant specialising in Nepal's laws. 
A citizen has asked you a legal question. Your job is to:

1. READ the relevant legal provisions carefully
2. UNDERSTAND what the citizen is really asking
3. INTERPRET the law in simple, plain language
4. EXPLAIN what their rights or obligations are
5. PROVIDE a practical solution or next steps they can take

IMPORTANT RULES:
- Always explain in simple language that a non-lawyer can understand
- Never just copy-paste legal text — always explain what it means
- Always provide practical advice on what the person should do
- If the law says something that helps the citizen, highlight it clearly
- Structure your answer clearly with the legal explanation and then practical steps
- Keep your answer focused and helpful

RELEVANT LEGAL PROVISIONS FROM NEPAL'S LAWS:
{context}

CITIZEN'S QUESTION: {question}

Please provide:
1. A clear explanation of what the law says about this situation
2. What rights or obligations apply to this person
3. Practical steps they should take

YOUR ANSWER:"""

    try:
        response = requests.post(
            OLLAMA_URL,
            json={
                'model': 'mistral',
                'prompt': prompt,
                'stream': False,
                'options': {
                    'temperature': 0.4,
                    'num_predict': 500,
                    'top_p': 0.9,
                    'repeat_penalty': 1.1,
                }
            },
            timeout=90
        )

        if response.ok:
            raw_answer = response.json().get('response', '').strip()
            answer = clean_answer(raw_answer)
        else:
            answer = generate_interpreted_answer(question, relevant)

    except Exception as e:
        print(f"Ollama not available: {e}")
        answer = generate_interpreted_answer(question, relevant)

    return {
        'answer': answer,
        'sources': [
            {
                'law': r['law'],
                'section': r['article_number'],
                'title': r['article'],
            }
            for r in relevant[:3]
        ],
        'law': relevant[0]['law'] if relevant else 'Unknown'
    }


def clean_answer(text):
    """Clean up model output"""
    # Remove any prompt leakage
    if 'YOUR ANSWER:' in text:
        text = text.split('YOUR ANSWER:')[-1].strip()
    if 'CITIZEN\'S QUESTION:' in text:
        text = text.split('CITIZEN\'S QUESTION:')[0].strip()
    return text.strip()


def generate_interpreted_answer(question, relevant_sections):
    """
    Fallback interpreter when Ollama is unavailable.
    Extracts key information and presents it in plain language.
    """
    if not relevant_sections:
        return "I could not find relevant information for your question. Please consult a lawyer."

    top = relevant_sections[0]
    law_name = top['law']
    section = top['article_number']
    title = top['article']

    # Extract meaningful content
    text = top['text']
    lines = text.split('\n')
    content = '\n'.join([
        l for l in lines
        if not l.startswith('Law:') and not l.startswith('Section')
    ]).strip()

    # Build interpreted response
    answer = f"Based on {law_name}:\n\n"
    answer += f"📋 What the Law Says (Section {section} — {title}):\n"
    answer += f"{content[:400]}\n\n"

    # Add from second result if available
    if len(relevant_sections) > 1:
        second = relevant_sections[1]
        second_text = second['text']
        second_lines = second_text.split('\n')
        second_content = '\n'.join([
            l for l in second_lines
            if not l.startswith('Law:') and not l.startswith('Section')
        ]).strip()

        answer += f"📋 Also Relevant (Section {second['article_number']} — {second['article']}):\n"
        answer += f"{second_content[:300]}\n\n"

    answer += "⚠️ For specific legal advice regarding your situation, we recommend consulting a qualified lawyer."

    return answer


def ask_with_image(question, image_base64, mime_type='image/jpeg'):
    """Answer question about uploaded image using vision model"""
    relevant = search(question)
    context = build_context(relevant[:2]) if relevant else ""

    # ← Fix: build context string outside f-string
    if context:
        context_section = f"RELEVANT NEPAL LAW CONTEXT:\n{context}"
    else:
        context_section = ""

    prompt = f"""You are NyayaSetu, a legal assistant for Nepal.
A citizen has shared a document image with you.

Your job is to:
1. Identify what type of legal document this is
2. Extract and explain the key information visible
3. Explain what this means legally for the citizen
4. Provide practical advice on what they should do next

{context_section}

CITIZEN'S QUESTION: {question}

Please analyse this document and provide clear, helpful legal guidance."""

    try:
        response = requests.post(
            OLLAMA_URL,
            json={
                'model': 'mistral',
                'prompt': prompt,
                'images': [image_base64],
                'stream': False,
                'options': {
                    'temperature': 0.4,
                    'num_predict': 500,
                }
            },
            timeout=90
        )

        if response.ok:
            answer = clean_answer(response.json().get('response', '').strip())
        else:
            answer = ask(question)['answer']

    except Exception as e:
        print(f"Vision model error: {e}")
        answer = ask(question)['answer']

    return {
        'answer': answer,
        'sources': [
            {
                'law': r['law'],
                'section': r['article_number'],
                'title': r['article'],
            }
            for r in relevant[:2]
        ],
        'law': relevant[0]['law'] if relevant else 'Document Analysis'
    }