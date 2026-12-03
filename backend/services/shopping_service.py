import os
import requests

from dotenv import load_dotenv
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

SERPAPI_KEY = os.getenv("SERPAPI_API_KEY")

SERPAPI_URL = "https://serpapi.com/search.json"


def search_products(query):
    if not SERPAPI_KEY:
        raise ValueError("SERPAPI_API_KEY is missing from backend .env")

    if not query or not query.strip():
        raise ValueError("Please provide a product search query")

    params = {
        "engine": "google_shopping",
        "q": query,
        "api_key": SERPAPI_KEY,
        "gl": "in",
        "hl": "en",
        "location": "Bengaluru, Karnataka, India"
    }

    response = requests.get(
        SERPAPI_URL,
        params=params,
        timeout=30
    )

    response.raise_for_status()

    data = response.json()

    results = data.get("shopping_results", [])

    products = []

    for item in results[:20]:
        products.append({
            "title": item.get("title"),
            "price": item.get("price"),
            "extracted_price": item.get("extracted_price"),
            "source": item.get("source"),
            "image": item.get("thumbnail"),
            "product_link": item.get("product_link"),
            "rating": item.get("rating"),
            "reviews": item.get("reviews"),
            "delivery": item.get("delivery")
        })

    products.sort(
        key=lambda product: (
            product["extracted_price"] is None,
            product["extracted_price"] or float("inf")
        )
    )

    return {
        "status": "success",
        "query": query,
        "total_results": len(products),
        "products": products
    }