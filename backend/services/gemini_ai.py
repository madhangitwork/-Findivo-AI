import os
import json
import base64
import mimetypes

from pathlib import Path
from dotenv import load_dotenv
from google import genai


# Load environment variables
BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

API_KEY = os.getenv("GEMINI_API_KEY")

# Gemini model
MODEL_NAME = "gemini-3.8-flash"

# Initialize Gemini client
client = genai.Client(api_key=API_KEY) if API_KEY else None


def analyze_product(image_path):

    try:
        # Check API key
        if not client:
            raise ValueError("GEMINI_API_KEY is missing from .env")

        # Check image
        image_path = Path(image_path)

        if not image_path.is_file():
            raise FileNotFoundError("Product image not found")

        # Read image
        image_bytes = image_path.read_bytes()

        # Detect image MIME type
        mime_type, _ = mimetypes.guess_type(str(image_path))

        if mime_type not in ["image/jpeg", "image/png", "image/webp"]:
            raise ValueError("Unsupported image format")

        # Convert image to Base64
        image_base64 = base64.b64encode(image_bytes).decode("utf-8")

        # AI instructions
        prompt = """
        Analyze this product image carefully.

        Identify the product and return the following details:

        {
            "product_name": "",
            "category": "",
            "brand": null,
            "color": "",
            "pattern": "",
            "material": null,
            "gender": null,
            "description": "",
            "search_query": ""
        }

        Instructions:

        1. Identify the visible product.
        2. Do not invent brand names.
        3. Do not guess unknown material details.
        4. Use null when information cannot be identified.
        5. Create a useful search_query for finding similar products.
        6. Return ONLY valid JSON.
        """

        # Send image and prompt using Gemini Interactions API
        interaction = client.interactions.create(
            model=MODEL_NAME,
            input=[
                {
                    "type": "text",
                    "text": prompt
                },
                {
                    "type": "image",
                    "data": image_base64,
                    "mime_type": mime_type
                }
            ]
        )

        # Extract AI response
        result = interaction.output_text

        if not result:
            raise ValueError("Gemini returned an empty response")

        result = result.strip()

        # Remove Markdown formatting
        if result.startswith("```"):
            result = result.split("\n", 1)[1]
            result = result.rsplit("```", 1)[0]

        # Convert response to JSON
        product_data = json.loads(result)

        return product_data

    except Exception as error:
        raise Exception(
            f"Product analysis failed: {str(error)}"
        )