import os
import uuid
import datetime
import httpx
from typing import Optional, Dict, Any
from dotenv import load_dotenv
from app.models import ImageGenerateRequest
from app.database import save_image_record

load_dotenv()

STATIC_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "static", "generated")

async def generate_dalle_image(request: ImageGenerateRequest, custom_api_key: Optional[str] = None) -> Dict[str, Any]:
    """
    Calls the OpenAI DALL-E API to generate an image, downloads it to local storage,
    and records the transaction in the database history.
    """
    # 1. Resolve API Key (Priority: header/custom key -> env variable)
    api_key = custom_api_key or os.environ.get("OPENAI_API_KEY")
    if not api_key:
        raise ValueError(
            "OpenAI API Key not found. Please provide your API key in the settings panel "
            "or set the OPENAI_API_KEY environment variable on the server."
        )

    # 2. Build the API Payload dynamically
    # DALL-E 2 does not support quality or style parameters.
    payload = {
        "model": request.model,
        "prompt": request.prompt,
        "n": 1,
        "size": request.size
    }
    
    if request.model == "dall-e-3":
        payload["quality"] = request.quality
        payload["style"] = request.style

    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json"
    }

    # 3. Request Image from OpenAI
    url = "https://api.openai.com/v1/images/generations"
    async with httpx.AsyncClient(timeout=120.0) as client:
        try:
            response = await client.post(url, headers=headers, json=payload)
            if response.status_code != 200:
                error_data = response.json()
                error_detail = error_data.get("error", {}).get("message", "Unknown OpenAI API Error")
                
                # Graceful fallback: If the API endpoint doesn't support 'style' or 'quality',
                # retry the request without those parameters.
                retry_needed = False
                if "style" in error_detail.lower() and "style" in payload:
                    del payload["style"]
                    retry_needed = True
                if "quality" in error_detail.lower() and "quality" in payload:
                    del payload["quality"]
                    retry_needed = True
                
                if retry_needed:
                    response = await client.post(url, headers=headers, json=payload)
                    if response.status_code != 200:
                        error_detail = response.json().get("error", {}).get("message", "Unknown OpenAI API Error")
                        raise ValueError(f"OpenAI API Error: {error_detail}")
                else:
                    raise ValueError(f"OpenAI API Error: {error_detail}")
        except httpx.RequestError as exc:
            import traceback
            traceback.print_exc()
            raise ValueError(f"Failed to communicate with OpenAI server: {repr(exc)}")

        data = response.json()
        image_data = data.get("data", [])
        if not image_data:
            raise ValueError("No image data returned from OpenAI API.")

        openai_img_url = image_data[0].get("url")
        b64_json = image_data[0].get("b64_json")
        revised_prompt = image_data[0].get("revised_prompt")

        # 4. Download/Save the image locally to keep it from expiring (OpenAI links expire in 1 hr)
        os.makedirs(STATIC_DIR, exist_ok=True)
        image_id = str(uuid.uuid4())
        local_filename = f"{image_id}.png"
        local_filepath = os.path.join(STATIC_DIR, local_filename)

        try:
            if b64_json:
                import base64
                img_data = base64.b64decode(b64_json)
                with open(local_filepath, "wb") as f:
                    f.write(img_data)
            elif openai_img_url:
                if openai_img_url.startswith("data:image/"):
                    import base64
                    header, base64_data = openai_img_url.split(",", 1)
                    img_data = base64.b64decode(base64_data)
                    with open(local_filepath, "wb") as f:
                        f.write(img_data)
                else:
                    img_response = await client.get(openai_img_url, timeout=30.0)
                    if img_response.status_code == 200:
                        with open(local_filepath, "wb") as f:
                            f.write(img_response.content)
                    else:
                        raise ValueError("Failed to download image from OpenAI storage CDN.")
            else:
                raise ValueError("No image URL or base64 data found in API response.")
        except Exception as exc:
            raise ValueError(f"Error saving generated image locally: {exc}")

    # 5. Save the image record into SQLite database history
    local_image_url = f"/static/generated/{local_filename}"
    created_at = datetime.datetime.utcnow().isoformat() + "Z"

    saved_record = save_image_record(
        id=image_id,
        prompt=request.prompt,
        revised_prompt=revised_prompt,
        image_url=local_image_url,
        model=request.model,
        size=request.size,
        quality=request.quality,
        style=request.style,
        created_at=created_at
    )

    return saved_record
