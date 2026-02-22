from pathlib import Path

from fastapi import APIRouter, File, UploadFile

from config import DATA_DIR
from services.ingest import ingest_files, ingest_pdfs

router = APIRouter()

@router.post("/ingest")
def ingest():
    count = ingest_pdfs()
    return {"chunks_indexed": count}


@router.post("/upload")
async def upload(files: list[UploadFile] = File(...)):
    data_dir = Path(DATA_DIR)
    data_dir.mkdir(parents=True, exist_ok=True)

    saved_paths: list[str] = []
    for uploaded in files:
        if not uploaded.filename:
            continue
        target_path = data_dir / uploaded.filename
        content = await uploaded.read()
        target_path.write_bytes(content)
        saved_paths.append(str(target_path))

    chunks_indexed = ingest_files(saved_paths) if saved_paths else 0
    return {
        "files_saved": [Path(path).name for path in saved_paths],
        "chunks_indexed": chunks_indexed,
    }