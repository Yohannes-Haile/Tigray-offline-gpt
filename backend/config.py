import os

DATA_DIR = os.getenv("DATA_DIR", r".\data\pdfs")
CHROMA_DIR = os.getenv("CHROMA_DIR", r".\data\chroma")
EMBED_MODEL = os.getenv("EMBED_MODEL", "sentence-transformers/all-MiniLM-L6-v2")

LLM_PROVIDER = os.getenv("LLM_PROVIDER", "ollama")

OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "tinyllama")

LLAMA_CPP_MODEL_PATH = os.getenv("LLAMA_CPP_MODEL_PATH", r".\models\model.gguf")
N_CTX = int(os.getenv("N_CTX", "2048"))
N_THREADS = int(os.getenv("N_THREADS", "4"))