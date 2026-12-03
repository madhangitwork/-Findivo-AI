import os
import json
import base64
import mimetypes

from pathlib import Path
from dotenv import load_dotenv
from groq import Groq


# Load environment variables
BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

API_KEY = os.getenv("GROQ_API_KEY")

# Groq Vision Model
MODEL_NAME = "qwen/qwen3.8-27b"

# Initialize Groq Client
client = Groq(api_key=API_KEY) if API_KEY else None


def analyze_product(image_path):

    try:

        # Check API key
        if not client:
            raise ValueError(
                "GROQ_API_KEY is missing from backend .env"
            )

        # Check image
        image_path = Path(image_path)

        if not image_path.is_file():
            raise FileNotFoundError(
                "Product image not found"
            )

        # Read image
        image_bytes = image_path.read_bytes()

        # Detect MIME type
        mime_type, _ = mimetypes.guess_type(
            str(image_path)
        )

        if mime_type not in [
            "image/jpeg",
            "image/png",
            "image/webp"
        ]:
            raise ValueError(
                "Unsupported image format"
            )

        # Convert image to Base64
        image_base64 = base64.b64encode(
            image_bytes
        ).decode("utf-8")

        image_url = (
            f"data:{mime_type};base64,{image_base64}"
        )

        # AI Prompt
        prompt = """
        Analyze this product image carefully.

        Identify the visible product.

        Return the following JSON structure:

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
        6. Return only valid JSON.
        """

        # Send request to Groq
        response = client.chat.completions.create(

            model=MODEL_NAME,

            messages=[
                {
                    "role": "user",
                    "content": [

                        {
                            "type": "text",
                            "text": prompt
                        },

                        {
                            "type": "image_url",
                            "image_url": {
                                "url": image_url
                            }
                        }

                    ]
                }
            ],

            temperature=0.2,

            max_completion_tokens=700,

            response_format={
                "type": "json_object"
            }
        )

        # Extract response
        result = response.choices[0].message.content

        if not result:
            raise ValueError(
                "Groq returned an empty response"
            )

        # Convert JSON response
        product_data = json.loads(result)

        return product_data

    except Exception as error:

        raise Exception(
            f"Product analysis failed: {str(error)}"
        )