import sys
import os
sys.path.insert(0, '/Users/samiryadav/Desktop/FYP/NyayaSetu-backend')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')

import django
django.setup()

from bot.legal_bot import clean_answer, build_context, generate_interpreted_answer

passed = 0
failed = 0

def test(ut, name, result, expected):
    global passed, failed
    if result == expected:
        print(f"  PASS — {ut}: {name}")
        passed += 1
    else:
        print(f"  FAIL — {ut}: {name}")
        print(f"     Expected: {expected}")
        print(f"     Got:      {result}")
        failed += 1

print("\n=== UT01-UT03: clean_answer() ===")
test("UT01", "Strips YOUR ANSWER prefix", clean_answer("YOUR ANSWER: Hello"), "Hello")
test("UT02", "Strips suffix", clean_answer("Some answer\nCITIZEN'S QUESTION: something").strip(), "Some answer")
test("UT03", "Clean text unchanged", clean_answer("This is a clean answer"), "This is a clean answer")

print("\n=== UT04-UT06: build_context() ===")
chunks = [
    {'text': 'Law: Labour\nSection 1', 'law': 'Labour', 'article': 'Working Hours', 'article_number': '28', 'score': 0.1},
    {'text': 'Law: Labour\nSection 2', 'law': 'Labour', 'article': 'Overtime', 'article_number': '29', 'score': 0.2},
    {'text': 'Law: Labour\nSection 3', 'law': 'Labour', 'article': 'Leave', 'article_number': '30', 'score': 0.3},
]
test("UT04", "3 chunks = 3 headers", build_context(chunks).count('[Labour'), 3)
test("UT05", "Empty list = empty string", build_context([]), "")
chunk_law = [{'text': 'Law: Labour\nActual content', 'law': 'Labour', 'article': 'Test', 'article_number': '1', 'score': 0.1}]
test("UT06", "Law: prefix stripped", 'Law: Labour' not in build_context(chunk_law), True)

print("\n=== UT10-UT12: generate_interpreted_answer() ===")
test("UT10", "Empty = fallback", 'lawyer' in generate_interpreted_answer("test", []).lower(), True)
one = [{'text': 'Law: Labour\n8 hours', 'law': 'Labour', 'article': 'Working Hours', 'article_number': '28', 'score': 0.1}]
test("UT11", "1 section has law name", 'Labour' in generate_interpreted_answer("hours?", one), True)
two = one + [{'text': 'Law: Labour\nOvertime', 'law': 'Labour', 'article': 'Overtime', 'article_number': '29', 'score': 0.2}]
test("UT12", "2 sections has Also Relevant", 'Also Relevant' in generate_interpreted_answer("overtime?", two), True)

print(f"\n=== RESULTS: {passed} PASSED, {failed} FAILED ===\n")