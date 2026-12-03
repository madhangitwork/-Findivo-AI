from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routes.upload import router as upload_router
from routes.analyze import router as analyze_router
from routes.search import router as search_router

app = FastAPI(
    title="AI Product Analysis Assistant",
    description="AI-powered product discovery and price comparison",
    version="1.0.0"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "https://findivo-ai.vercel.app"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register upload route
app.include_router(
    upload_router,
    prefix="/api/products",
    tags=["Product Upload"]
)

# Register Groq analysis route
app.include_router(
    analyze_router,
    prefix="/api/products",
    tags=["Groq Product Analysis"]
)

# Register Google Shopping search route
app.include_router(
    search_router,
    prefix="/api/products",
    tags=["Product Search"]
)

@app.get("/")
def home():
    return {
        "message": "AI Product Analysis Assistant API is running!"
    }


@app.get("/health")
def health():
    return {
        "status": "healthy"
    }