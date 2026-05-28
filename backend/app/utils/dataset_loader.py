import json
import csv
import os
import random

BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DATASETS_DIR = os.path.join(BASE_DIR, 'datasets')

def load_datasets():
    questions = []
    
    # Load JSON
    json_path = os.path.join(DATASETS_DIR, 'interview_question_bank.json')
    if os.path.exists(json_path):
        try:
            with open(json_path, 'r', encoding='utf-8') as f:
                data = json.load(f)
                for item in data:
                    questions.append({
                        'question': item.get('question'),
                        'ideal_answer': item.get('answer'),
                        'role': item.get('role', ''),
                        'topic': item.get('topic', ''),
                        'category': item.get('topic', ''),
                        'difficulty': item.get('difficulty', 'Medium')
                    })
        except Exception as e:
            print('Error loading JSON dataset:', e)
            
    # Load CSV
    csv_path = os.path.join(DATASETS_DIR, 'Software Questions.csv')
    if os.path.exists(csv_path):
        try:
            with open(csv_path, 'r', encoding='utf-8', errors='replace') as f:
                reader = csv.DictReader(f)
                for row in reader:
                    questions.append({
                        'question': row.get('Question'),
                        'ideal_answer': row.get('Answer'),
                        'role': 'Software Developer',
                        'topic': row.get('Category', ''),
                        'category': row.get('Category', ''),
                        'difficulty': row.get('Difficulty', 'Medium')
                    })
        except Exception as e:
            print('Error loading CSV dataset:', e)
            
    return questions

def get_recommended_questions(role: str, limit: int = 3, match_topics=None):
    all_q = load_datasets()
    if not all_q:
        return []
        
    filtered = []
    
    if match_topics:
        # Try to find questions related to topics/skills
        topics_lower = [t.lower() for t in match_topics]
        for q in all_q:
            q_text = str(q.get('question', '')).lower()
            q_topic = str(q.get('topic', '')).lower()
            if any(t in q_topic or t in q_text for t in topics_lower):
                filtered.append(q)
        
    if not filtered and role:
        # Try finding by role
        filtered = [q for q in all_q if role.lower() in str(q.get('role', '')).lower()]
        
    if not filtered:
        filtered = all_q
        
    # shuffle and return
    random.shuffle(filtered)
    ans = filtered[:limit]
    # Return as strings for standard generation but with the ideal answer tracked if we wanted to
    return [q['question'] for q in ans]
