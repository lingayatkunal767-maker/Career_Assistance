import sys
import os
sys.path.append('D:\\Career_Assistance\\backend')

from app.services.groq_service import evaluate_interview_answer

try:
    res = evaluate_interview_answer('What is JS?', 'It is a language.')
    print('Result:', res)
except Exception as e:
    print('Global error:', e)
