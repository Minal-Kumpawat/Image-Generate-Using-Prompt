from pydantic import BaseModel, Field
from typing import Optional

class ImageGenerateRequest(BaseModel):
    prompt: str = Field(..., min_length=1, description="The descriptive prompt for image generation")
    model: str = Field(default="dall-e-3", description="The DALL-E model version ('dall-e-2' or 'dall-e-3')")
    size: str = Field(default="1024x1024", description="The image resolution (e.g., '1024x1024', '1024x1792', '1792x1024')")
    quality: str = Field(default="standard", description="Image quality setting ('standard' or 'hd')")
    style: str = Field(default="vivid", description="Style of the generated image ('vivid' or 'natural')")

class ImageResponse(BaseModel):
    id: str
    prompt: str
    revised_prompt: Optional[str] = None
    image_url: str
    model: str
    size: str
    quality: str
    style: str
    created_at: str
