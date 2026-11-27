import os
import math
from dotenv import load_dotenv
from pydantic import BaseModel
from fastapi import APIRouter, HTTPException,Depends
load_dotenv()
from src.authentification.authentification_function import require_gm
from openai import OpenAI
from uuid import UUID
from src.middleware.timer_function import now_iso
from src.authentification.db import supabase
from datetime import datetime,timezone,timedelta

router = APIRouter()

api_key = os.getenv("DEEPSEEK_API_KEY")
if not api_key:
    raise RuntimeError("api key is missing")

ai_client = OpenAI(
    api_key=api_key,
    base_url="https://api.deepseek.com"
)

class PromptRequest(BaseModel):
    prompt: str

class PromptResponse(BaseModel):
    response: str

SYSTEM_INSTRUCTION = "only answer D&D / tabletop questions. Anything else, reply with exactly No. Keep answers under 200 words. If it can't be answered in 200 words, reply `This needs a longer answer, please use a different AI.`"

AI_COOLDOWN = timedelta(minutes=5)
MAX_PROMPT_CHARS = 400

def ensure_not_locked(campaign_id:str):
    latest = (
        supabase.table("ai_messages")
        .select("created_at")
        .eq("campaign_id",campaign_id)
        .order("created_at",desc=True)
        .limit(1)
        .execute()
    )
    if latest.data:
        last = datetime.fromisoformat(latest.data[0]["created_at"].replace("Z","+00:00"))
        elapsed = datetime.now(timezone.utc) - last
        if elapsed < AI_COOLDOWN:
            minutes_left = math.ceil((AI_COOLDOWN - elapsed).total_seconds() / 60)
            raise HTTPException(status_code=429,detail=f"Oracle is taking a break after giving wise words, try again in {minutes_left} minute(s)....")

@router.post("/api/prompt/{campaign_id}", response_model=PromptResponse)
def process_prompt(campaign_id:UUID,request: PromptRequest,current_user = Depends(require_gm)):
    prompt = request.prompt.strip()
    if not prompt:
        raise HTTPException(status_code=400,detail="Ask the Oracle something first!")
    if len(prompt) > MAX_PROMPT_CHARS:
        raise HTTPException(status_code=400,detail=f"You ask too much! Keep your question within {MAX_PROMPT_CHARS} characters!")

    ensure_not_locked(str(campaign_id))

    try:
        completion = ai_client.chat.completions.create(
            model="deepseek-flash",
            messages=[
                {
                    "role": "system",
                    "content": SYSTEM_INSTRUCTION
                },
                {
                    "role": "user",
                    "content": prompt
                }
            ],
            max_tokens=270,
            temperature=0.3,
        )
    except Exception as e:
        print(f"Error calling LLM API: {e}")
        raise HTTPException(status_code=502,detail="The Oracle could not be reached. Try again later.")

    generated_text = completion.choices[0].message.content
    if not generated_text:
        raise HTTPException(status_code=502,detail="The Oracle stayed silent. Try asking again.")

    try:
        saved = (
            supabase.table("ai_messages")
            .insert({"campaign_id": str(campaign_id),"question":prompt,"answer":generated_text,"is_pinned":False,"ai_type":"rules","created_by":current_user["id"],"created_at":now_iso()})
            .execute()
        )
    except Exception as e:
        print(f"Error saving ai_messages row: {e}")
        raise HTTPException(status_code=500,detail="Your question is not saved into the scroll of the ancient...")
    if not saved.data:
        raise HTTPException(status_code=500,detail="Your question is not saved into the scroll of the ancient...")

    return PromptResponse(response=generated_text)
