import os
from fastapi import FastAPI, Header, HTTPException, status
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from typing import List, Optional

from app.models import ImageGenerateRequest, ImageResponse
from app.database import init_db, get_all_history, get_image_record, delete_image_record
from app.services import generate_dalle_image

app = FastAPI(
    title="Antigravity Image Generator API",
    description="A sleek, modern DALL-E image generation and history caching API",
    version="1.0.0"
)

# Enable CORS for local testing if needed
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize database on startup
@app.on_event("startup")
def startup_event():
    init_db()

@app.post("/api/generate", response_model=ImageResponse, status_code=status.HTTP_201_CREATED)
async def generate_image(
    request: ImageGenerateRequest,
    x_openai_key: Optional[str] = Header(None, description="Optional custom OpenAI API Key passed from the frontend client")
):
    """
    Triggers DALL-E image generation based on user prompt, downloads the resulting image,
    and returns the local cached copy path and saved history.
    """
    try:
        record = await generate_dalle_image(request, custom_api_key=x_openai_key)
        return record
    except ValueError as val_err:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(val_err)
        )
    except Exception as err:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"An unexpected server error occurred: {str(err)}"
        )

@app.get("/api/history", response_model=List[ImageResponse])
async def get_history():
    """Retrieves all generated images history metadata."""
    try:
        return get_all_history()
    except Exception as err:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch image history: {str(err)}"
        )

@app.delete("/api/history/{id}")
async def delete_history_item(id: str):
    """Deletes a single generated image from the database and deletes the physical file from disk."""
    record = get_image_record(id)
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="History record not found."
        )

    # 1. Attempt to remove physical file from disk
    image_url = record.get("image_url")
    if image_url:
        # Extract filename (e.g., /static/generated/uuid.png -> uuid.png)
        filename = os.path.basename(image_url)
        static_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "static", "generated")
        file_path = os.path.join(static_dir, filename)
        
        if os.path.exists(file_path):
            try:
                os.remove(file_path)
            except Exception as e:
                # Log error and continue to clean DB
                print(f"Warning: Failed to delete physical file {file_path}: {e}")

    # 2. Remove record from database
    deleted = delete_image_record(id)
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to remove history record from database."
        )

    return {"status": "success", "message": f"Image {id} deleted successfully."}

# Mount static files directory
# Create static/generated directory if not exists
STATIC_PATH = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "static")
os.makedirs(os.path.join(STATIC_PATH, "generated"), exist_ok=True)

# Mount the static files
app.mount("/static", StaticFiles(directory=STATIC_PATH), name="static")

# Serve frontend landing page at index
@app.get("/")
async def read_index():
    index_file = os.path.join(STATIC_PATH, "index.html")
    if os.path.exists(index_file):
        return FileResponse(index_file)
    return {"message": "Welcome to Antigravity Image Generator API. Static frontend index.html not found."}
