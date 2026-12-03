from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from services.shopping_service import search_products

router = APIRouter()


class SearchRequest(BaseModel):
    query: str


@router.post("/search")
def search_product(request: SearchRequest):

    try:
        results = search_products(request.query)

        return results

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=str(error)
        )