# Tigray Offline-GPT

Offline RAG chatbot for education using local PDFs, ChromaDB, and a local LLM via Ollama.

## Why
Schools in Tigray face limited internet and depleted libraries. This project brings local knowledge to students using vector search and a CPU-friendly model stack.

## Architecture
- Backend: FastAPI + LangChain + ChromaDB
- LLM: Ollama (external runtime)
- Desktop app: Electron + React

## Prerequisites
- Python 3.10+
- Node.js 18+
- Ollama installed (https://ollama.com/download)

## Backend setup
```
cd backend
py -m pip install -r requirements.txt
py -m uvicorn app:app --reload
```

## Add textbooks (PDFs)
Option A: place PDFs
```
backend\data\pdfs
```
Then ingest:
```
Invoke-RestMethod -Uri http://localhost:8000/api/ingest -Method Post
```

Option B: upload via API
```
Invoke-RestMethod -Uri http://localhost:8000/api/upload -Method Post -InFile your.pdf -ContentType "application/pdf"
```

## Ollama models
Pull a model once, then select it in the UI dropdown.

Examples:
```
ollama pull tinyllama
ollama pull mistral
ollama pull llama3
```

## Desktop app (dev)
```
cd "desktop react"
npm install
npm run dev
```

## Build Windows installer
```
cd "desktop react"
npm run build
```

## Notes
- The desktop app expects the backend running at http://127.0.0.1:8000
- The desktop app only ships the UI. Run backend and Ollama separately.

## Troubleshooting
- If uploads fail, install python-multipart:
  ```
  py -m pip install python-multipart
  ```
- If answers are weak, switch to a stronger model in the UI.
