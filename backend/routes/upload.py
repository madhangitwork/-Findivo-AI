from fastapi import APIRouter, UploadFile, File, HTTPException
from pathlib import Path
from PIL import Image
import uuid
import io

router = APIRouter()

# Upload directory
BASE_DIR = Path(__file__).resolve().parent.parent
UPLOAD_DIR = BASE_DIR / "uploads"

UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

# Allowed image formats
ALLOWED_TYPES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp"
}


@router.post("/upload-image")
async def upload_product_image(
    file: UploadFile = File(...)
):

    # Validate file type
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Only JPG, PNG and WEBP images are allowed"
        )

    # Read image
    contents = await file.read()

    # Validate file size
    if not contents:
        raise HTTPException(
            status_code=400,
            detail="Uploaded file is empty"
        )

    if len(contents) > 10 * 1024 * 1024:
        raise HTTPException(
            status_code=400,
            detail="Maximum image size is 10 MB"
        )

    # Validate actual image
    try:
        image = Image.open(io.BytesIO(contents))
        image.verify()

    except Exception:
        raise HTTPException(
            status_code=400,
            detail="Invalid image file"
        )

    # Generate unique filename
    extension = ALLOWED_TYPES[file.content_type]

    filename = f"{uuid.uuid4()}{extension}"

    file_path = UPLOAD_DIR / filename

    # Save image
    file_path.write_bytes(contents)

    return {
        "status": "success",
        "message": "Product image uploaded successfully",
        "filename": filename
    }