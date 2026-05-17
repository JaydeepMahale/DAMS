from pathlib import Path

from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse

from app.config import settings

router = APIRouter(prefix="/files", tags=["files"])


@router.get("/{file_path:path}")
async def serve_local_file(file_path: str):
    if not settings.USE_LOCAL_FILE_STORAGE and settings.S3_ENDPOINT_URL:
        raise HTTPException(status_code=404, detail="Local files disabled")
    full = Path(settings.LOCAL_UPLOAD_DIR) / file_path
    if not full.exists() or not full.is_file():
        raise HTTPException(status_code=404, detail="File not found")
    return FileResponse(full)
