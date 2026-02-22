import json

from typing import Optional

from fastapi import APIRouter
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from services.localgpt import answer_query, answer_query_stream

router = APIRouter()

class ChatRequest(BaseModel):
    question: str
    model: Optional[str] = None

class ChatResponse(BaseModel):
    answer: str
    sources: list[str] = []

@router.post("/chat", response_model=ChatResponse)
def chat(req: ChatRequest):
    answer, sources = answer_query(req.question, req.model)
    return ChatResponse(answer=answer, sources=sources)


@router.post("/chat/stream")
def chat_stream(req: ChatRequest):
    token_iter, sources = answer_query_stream(req.question, req.model)

    def event_stream():
        for token in token_iter:
            payload = json.dumps({"type": "token", "value": token})
            yield payload + "\n"
        yield json.dumps({"type": "done", "sources": sources}) + "\n"

    return StreamingResponse(event_stream(), media_type="application/x-ndjson")