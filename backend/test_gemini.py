import asyncio
from dotenv import load_dotenv
load_dotenv("backend/.env")

from app.services.gemini_service import generate_json_response

async def main():
    res = await generate_json_response("Say hello in JSON { 'message': 'hello' }")
    print(res)

if __name__ == "__main__":
    asyncio.run(main())
