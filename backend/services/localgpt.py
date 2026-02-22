from typing import Iterable, List, Optional, Tuple

from langchain_community.embeddings import HuggingFaceEmbeddings
from langchain_community.vectorstores import Chroma

from config import (
    CHROMA_DIR,
    EMBED_MODEL,
    LLM_PROVIDER,
    OLLAMA_MODEL,
    LLAMA_CPP_MODEL_PATH,
    N_CTX,
    N_THREADS,
)


def _get_llm(model_name: Optional[str] = None):
    if LLM_PROVIDER == "ollama":
        from langchain_community.llms import Ollama

        return Ollama(model=model_name or OLLAMA_MODEL)
    if LLM_PROVIDER == "llama_cpp":
        from langchain_community.llms import LlamaCpp

        return LlamaCpp(
            model_path=LLAMA_CPP_MODEL_PATH,
            n_ctx=N_CTX,
            n_threads=N_THREADS,
            temperature=0.2,
        )
    raise ValueError(f"Unknown LLM_PROVIDER: {LLM_PROVIDER}")


def _build_prompt(context: str, question: str) -> str:
    return (
        "You are an offline tutor. Use ONLY the context below.\n"
        "If the answer is not in the context, say you don't know.\n\n"
        f"Context:\n{context}\n\n"
        f"Question: {question}\nAnswer:"
    )


def _format_sources(docs) -> List[str]:
    sources: List[str] = []
    for doc in docs:
        src = doc.metadata.get("source", "unknown")
        page = doc.metadata.get("page")
        if page is not None:
            sources.append(f"{src} (page {page})")
        else:
            sources.append(src)
    return sources


def _get_retriever():
    embeddings = HuggingFaceEmbeddings(model_name=EMBED_MODEL)
    vectordb = Chroma(
        persist_directory=CHROMA_DIR,
        embedding_function=embeddings,
        collection_name="tigray_textbooks",
    )
    return vectordb.as_retriever(search_kwargs={"k": 8})


def answer_query(question: str, model_name: Optional[str] = None) -> Tuple[str, List[str]]:
    retriever = _get_retriever()
    docs = retriever.invoke(question)

    context = "\n\n".join([doc.page_content for doc in docs])
    prompt = _build_prompt(context, question)

    llm = _get_llm(model_name)
    answer = llm.invoke(prompt)
    sources = _format_sources(docs)

    return str(answer).strip(), sources


def answer_query_stream(
    question: str, model_name: Optional[str] = None
) -> Tuple[Iterable[str], List[str]]:
    retriever = _get_retriever()
    docs = retriever.invoke(question)

    context = "\n\n".join([doc.page_content for doc in docs])
    prompt = _build_prompt(context, question)

    llm = _get_llm(model_name)
    sources = _format_sources(docs)

    def _token_stream() -> Iterable[str]:
        if hasattr(llm, "stream"):
            for chunk in llm.stream(prompt):
                yield str(chunk)
        else:
            yield str(llm.invoke(prompt))

    return _token_stream(), sources