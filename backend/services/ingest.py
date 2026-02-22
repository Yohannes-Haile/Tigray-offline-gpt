from pathlib import Path

from langchain_community.document_loaders import DirectoryLoader, PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_community.embeddings import HuggingFaceEmbeddings
from langchain_community.vectorstores import Chroma

from config import DATA_DIR, CHROMA_DIR, EMBED_MODEL


def _split_docs(docs):
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=1500,
        chunk_overlap=200,
    )
    return splitter.split_documents(docs)


def _upsert_chunks(chunks):
    embeddings = HuggingFaceEmbeddings(model_name=EMBED_MODEL)
    vectordb = Chroma(
        persist_directory=CHROMA_DIR,
        embedding_function=embeddings,
        collection_name="tigray_textbooks",
    )
    vectordb.add_documents(chunks)

def ingest_pdfs() -> int:
    loader = DirectoryLoader(
        DATA_DIR,
        glob="**/*.pdf",
        loader_cls=PyPDFLoader,
        use_multithreading=True,
        show_progress=True,
    )
    docs = loader.load()
    chunks = _split_docs(docs)
    _upsert_chunks(chunks)
    return len(chunks)


def ingest_files(file_paths: list[str]) -> int:
    docs = []
    for path in file_paths:
        pdf_path = Path(path)
        if pdf_path.exists():
            docs.extend(PyPDFLoader(str(pdf_path)).load())
    if not docs:
        return 0
    chunks = _split_docs(docs)
    _upsert_chunks(chunks)
    return len(chunks)