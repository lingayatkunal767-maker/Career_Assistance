import json
import sys
from app.database.supabase import supabase

def upload_data():
    if not supabase:
        print("Supabase client not initialized")
        return
        
    try:
        with open("datasets/interview_question_bank.json", "r") as f:
            data = json.load(f)
            
        print(f"Loaded {len(data)} questions from JSON file.")
        
        # Batch insert to avoid payload limits
        batch_size = 100
        for i in range(0, len(data), batch_size):
            batch = data[i:i+batch_size]
            
            # Optionally remove id if you want the DB to auto-increment
            # for item in batch:
            #     if 'id' in item:
            #         del item['id']
            
            # Replace 'interview_questions' with your actual table name
            response = supabase.table("interview_questions").insert(batch).execute()
            print(f"Inserted batch {i//batch_size + 1}, response: {len(response.data)} items.")
            
        print("Upload complete!")
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    upload_data()
