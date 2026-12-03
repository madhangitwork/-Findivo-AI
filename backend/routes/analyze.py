from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from pathlib import Path
from starlette.concurrency import run_in_threadpool
import logging

from services.groq_service import analyze_product

router = APIRouter()

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

BASE_DIR = Path(__file__).resolve().parent.parent
UPLOAD_DIR = BASE_DIR / "uploads"


class AnalyzeRequest(BaseModel):
    filename: str


@router.post("/analyze-image")
async def analyze_image(request: AnalyzeRequest):

    filename = request.filename

    if Path(filename).name != filename:
        raise HTTPException(
            status_code=400,
            detail="Invalid filename"
        )

    image_path = UPLOAD_DIR / filename

    if not image_path.is_file():
        raise HTTPException(
            status_code=404,
            detail=f"Uploaded image not found: {filename}"
        )

    try:
        logger.info("Starting Groq product analysis: %s", filename)

        product_data = await run_in_threadpool(
            analyze_product,
            image_path
        )

        return {
            "status": "success",
            "message": "Product identified successfully",
            "product": product_data
        }

    except Exception as error:
        logger.exception("Groq product analysis failed")

        raise HTTPException(
            status_code=500,
            detail=str(error)
        )