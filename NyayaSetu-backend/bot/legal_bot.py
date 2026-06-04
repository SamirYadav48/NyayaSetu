# bot/legal_bot.py
import json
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
        text = r['text']
        lines = [l for l in text.split('\n') if not l.startswith('Law:')]
        clean_text = '\n'.join(lines).strip()
        header = f"[{r['law']} — Section {r['article_number']}: {r['article']}]"
        context_parts.append(f"{header}\n{clean_text[:600]}")
    return "\n\n".join(context_parts)


def ask(question):
    """Answer a legal question"""

    # Small talk handler
    greetings = ['hello', 'hi', 'hey', 'namaste', 'good morning', 'good evening', 'good afternoon']
    question_lower = question.lower().strip()
    if any(question_lower == g or question_lower.startswith(g + ' ') for g in greetings):
        return {
            'answer': 'Namaste! 🙏 I am NyayaSetu, your legal assistant for Nepal. I can help you understand your rights under Nepal\'s Constitution, Labour Law, Consumer Protection Law, and Traffic Law. Please ask me any legal question.',
            'sources': [],
            'law': ''
        }

    # Too short handler
    if len(question_lower.split()) < 2:
        return {
            'answer': 'I am NyayaSetu, a legal assistant for Nepal\'s laws. Please ask me a legal question and I will help you understand your rights.',
            'sources': [],
            'law': ''
        }

    relevant = search(question)
    if not relevant:
        return {
            'answer': 'I could not find relevant information for your question. Please try rephrasing or consult a lawyer.',
            'sources': [],
            'law': 'Unknown'
        }

    context = build_context(relevant)

    prompt = f"""You are NyayaSetu, a friendly legal assistant for Nepal. A citizen needs your help.

LEGAL PROVISIONS:
{context}

QUESTION: {question}

Write a helpful response in this EXACT format:

**What this means for you:**
[In 2-3 simple sentences, explain what the law says about their situation in plain everyday language. No legal jargon. Pretend you are explaining to a friend.]

**Your rights:**
[List 2-3 specific rights or protections they have under the law, as simple bullet points]

**What you should do:**
[Give 3 practical step-by-step actions they can take right now]

**Important:** [One sentence warning or important note]

Keep the total response under 250 words. Be warm, clear and helpful."""

    try:
        response = requests.post(
            OLLAMA_URL,
            json={
                'model': 'mistral',
                'prompt': prompt,
                'stream': False,
                'options': {
                    'temperature': 0.3,
                    'num_predict': 350,
                    'top_p': 0.9,
                    'repeat_penalty': 1.1,
                }
            },
            timeout=120
        )
        if response.ok:
            raw_answer = response.json().get('response', '').strip()
            answer = clean_answer(raw_answer)
        else:
            answer = generate_interpreted_answer(question, relevant)
    except Exception as e:
        print(f"Ollama error: {e}")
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
    if 'YOUR ANSWER:' in text:
        text = text.split('YOUR ANSWER:')[-1].strip()
    if 'CITIZEN\'S QUESTION:' in text:
        text = text.split('CITIZEN\'S QUESTION:')[0].strip()
    if 'QUESTION:' in text and text.index('QUESTION:') < 50:
        text = text.split('QUESTION:')[-1].strip()
    return text.strip()


def generate_interpreted_answer(question, relevant_sections):
    """Fallback — gives plain language explanation instead of dumping raw legal text."""
    if not relevant_sections:
        return "I could not find relevant information for your question. Please consult a lawyer."

    top = relevant_sections[0]
    law_name = top['law']
    section = top['article_number']
    title = top['article']

    text = top['text']
    lines = [l for l in text.split('\n')
             if not l.startswith('Law:')
             and not l.startswith('Section')
             and not l.startswith('[')
             and len(l.strip()) > 10]
    content = ' '.join(lines).strip()

    q = question.lower()
    answer = ""

    if any(w in q for w in ['fire', 'fired', 'terminate', 'terminated', 'dismiss', 'dismissal', 'notice']):
        answer += "**What this means for you:**\n"
        answer += f"Under Nepal's {law_name}, your employer cannot simply fire you without following proper legal procedures. "
        answer += f"Section {section} ({title}) sets out the rules they must follow.\n\n"
        answer += "**Your rights:**\n"
        answer += "• You are entitled to proper notice before termination\n"
        answer += "• You may be entitled to compensation if notice was not given\n"
        answer += "• Termination without cause or notice may be legally challenged\n\n"
        answer += "**What you should do:**\n"
        answer += "1. Document everything — keep any messages or letters from your employer\n"
        answer += "2. Visit the Department of Labour and Employment to file a complaint\n"
        answer += "3. Consult a labour lawyer — many offer free initial consultations\n\n"

    elif any(w in q for w in ['salary', 'pay', 'wage', 'payment', 'paid']):
        answer += "**What this means for you:**\n"
        answer += f"Under Nepal's {law_name}, your employer is legally required to pay your salary on time. "
        answer += f"Section {section} ({title}) covers your payment rights.\n\n"
        answer += "**Your rights:**\n"
        answer += "• You have the right to receive your full agreed salary on time\n"
        answer += "• Withholding salary without reason is illegal\n"
        answer += "• You can claim unpaid wages through legal channels\n\n"
        answer += "**What you should do:**\n"
        answer += "1. Send a written demand to your employer for unpaid wages\n"
        answer += "2. File a complaint at the Department of Labour\n"
        answer += "3. Keep records of your work — attendance, contracts, and pay slips\n\n"

    elif any(w in q for w in ['consumer', 'product', 'goods', 'defective', 'refund', 'cheat', 'fraud']):
        answer += "**What this means for you:**\n"
        answer += f"Nepal's {law_name} protects you as a consumer. "
        answer += f"Section {section} ({title}) is relevant to your situation.\n\n"
        answer += "**Your rights:**\n"
        answer += "• You have the right to quality goods and services\n"
        answer += "• You can demand a refund or replacement for defective goods\n"
        answer += "• Fraud or misleading information by a seller is illegal\n\n"
        answer += "**What you should do:**\n"
        answer += "1. Keep your receipt and any evidence of the problem\n"
        answer += "2. First approach the seller formally in writing\n"
        answer += "3. File a complaint with the Department of Commerce if unresolved\n\n"

    else:
        answer += f"**What the law says:**\n"
        answer += f"According to {law_name}, Section {section} ({title}):\n"
        answer += f"{content[:350]}\n\n"
        answer += "**What you should do:**\n"
        answer += "1. Review the specific section of the law relevant to your case\n"
        answer += "2. Document all relevant facts and evidence\n"
        answer += "3. Consult a qualified lawyer for advice specific to your situation\n\n"

    answer += "**Important:** This is general legal information. For advice specific to your situation, please consult a qualified lawyer in Nepal."
    return answer


def ask_with_image(question, image_base64, mime_type='image/jpeg'):
    """
    Step 1: Use LLaVA to actually READ the image (LLaVA is the vision model).
    Step 2: Use Mistral to give legal advice based on what LLaVA extracted.
    Mistral is text-only and CANNOT see images — only LLaVA can.
    """

    # ── STEP 1: LLaVA reads and extracts the image content ────────────────────
    vision_prompt = """You are a document reader assistant. Look at this image carefully.

1. What type of document is this? (e.g. traffic fine, court notice, employment letter, contract, receipt, government notice, etc.)
2. Extract ALL visible text, numbers, dates, amounts, names, and reference numbers from the document.
3. List any deadlines, due dates, or time-sensitive information.
4. Note the issuing authority or organization if visible.

Be thorough and precise. Extract everything you can see."""

    extracted_description = ''

    try:
        vision_response = requests.post(
            OLLAMA_URL,
            json={
                'model': 'llava',
                'prompt': vision_prompt,
                'images': [image_base64],
                'stream': False,
                'options': {
                    'temperature': 0.1,
                    'num_predict': 500,
                }
            },
            timeout=120
        )

        if vision_response.ok:
            extracted_description = vision_response.json().get('response', '').strip()

    except Exception as e:
        print(f"LLaVA vision error: {e}")
        # Fall back to text-only answer if LLaVA fails
        return ask(question)

    if not extracted_description.strip():
        return {
            'answer': "I could not read the document clearly. Please ensure the image is clear and well-lit, then try again.",
            'sources': [],
            'law': 'Document Analysis'
        }

    # ── STEP 2: Search relevant laws based on extracted content ───────────────
    search_query = f"{question} {extracted_description[:300]}"
    relevant = search(search_query, top_k=3)
    context = build_context(relevant) if relevant else ""
    context_section = f"\nRELEVANT NEPAL LAW:\n{context}" if context else ""

    # ── STEP 3: Mistral gives legal advice based on LLaVA's extraction ────────
    legal_prompt = f"""You are NyayaSetu, a legal assistant for Nepal.

A citizen has shared a document image. Here is what the document contains:

DOCUMENT CONTENT (extracted from image):
{extracted_description}

CITIZEN'S QUESTION: {question}
{context_section}

Based on the actual document content above, provide:

**Document Summary:**
[In 1-2 sentences, explain what this document is and what it requires from the citizen]

**What this means for you:**
[Explain the legal implications in simple everyday language — no jargon]

**Your rights:**
[2-3 specific rights the citizen has in this situation]

**Next steps:**
[3 clear, practical actions the citizen should take — be specific to what the document says]

**Deadlines to note:**
[Any time-sensitive dates or deadlines from the document, or "None visible" if not applicable]

**Important:** [One key warning relevant to this specific document]

Keep total response under 300 words. Be warm, specific to the document, and helpful."""

    try:
        legal_response = requests.post(
            OLLAMA_URL,
            json={
                'model': 'mistral',
                'prompt': legal_prompt,
                'stream': False,
                'options': {
                    'temperature': 0.3,
                    'num_predict': 400,
                }
            },
            timeout=120
        )

        if legal_response.ok:
            full_answer = clean_answer(legal_response.json().get('response', '').strip())
        else:
            full_answer = generate_interpreted_answer(question, relevant) if relevant else (
                "I could read your document but could not complete the legal analysis. "
                "Please consult a lawyer for advice on this document."
            )

    except Exception as e:
        print(f"Mistral legal analysis error: {e}")
        full_answer = generate_interpreted_answer(question, relevant) if relevant else (
            "I could read your document but could not complete the legal analysis. "
            "Please consult a lawyer for advice on this document."
        )

    return {
        'answer': full_answer,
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