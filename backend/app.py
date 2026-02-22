from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routes.chat import router as chat_router
from routes.ingest import router as ingest_router

app = FastAPI(title="Tigray Offline-GPT", version="0.1.0")

app.include_router(chat_router, prefix="/api")
app.include_router(ingest_router, prefix="/api")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)