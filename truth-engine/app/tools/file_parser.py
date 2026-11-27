import io
import base64
import logging
from typing import Optional
from openai import AsyncOpenAI
from app.config import OPENAI_API_KEY_EXTRACTOR, GROQ_VISION_MODEL

# Vision prompt for extracting claims out of an image file
VISION_PROMPT = """You are an expert fact-checking AI. 
I am providing you with an image (such as a screenshot, a photo, an infographic, or a graph).
Please extract all the text verbatim, and specifically list any factual claims made within the image that might need verification.
Return your output as pure text containing the transcription and the core claims. Do NOT invent anything outside of what is explicitly stated in the image.
"""

async def extract_text_from_file(file_bytes: bytes, filename: str, content_type: str) -> str:
    """
    Parses a multimodal file and returns all extracted textual content.
    Supports: PDFs, PPTX Presentations, and Images.
    """
    ext = filename.split(".")[-1].lower() if "." in filename else ""
    
    # 1. PDF Parsing
    if content_type == "application/pdf" or ext == "pdf":
        try:
            import PyPDF2
            pdf_reader = PyPDF2.PdfReader(io.BytesIO(file_bytes))
            text_lines = []
            for page in pdf_reader.pages:
                text_lines.append(page.extract_text() or "")
            return "\n".join(text_lines)
        except Exception as e:
            logging.error(f"Failed to parse PDF: {e}")
            raise ValueError(f"Could not read PDF file: {e}")

    # 2. PowerPoint Parsing
    elif content_type in ["application/vnd.openxmlformats-officedocument.presentationml.presentation", "application/vnd.ms-powerpoint"] or ext in ["pptx", "ppt"]:
        try:
            from pptx import Presentation
            prs = Presentation(io.BytesIO(file_bytes))
            text_lines = []
            for slide in prs.slides:
                for shape in slide.shapes:
                    if hasattr(shape, "text"):
                        text_lines.append(shape.text)
            return "\n".join(text_lines)
        except Exception as e:
            logging.error(f"Failed to parse PPTX: {e}")
            raise ValueError(f"Could not read PowerPoint file: {e}")

    # 3. Image Parsing via Groq Llama Vision
    elif content_type.startswith("image/") or ext in ["png", "jpg", "jpeg", "webp"]:
        try:
            b64_data = base64.b64encode(file_bytes).decode("utf-8")
            mime = content_type if content_type.startswith("image/") else "image/jpeg"
            
            client = AsyncOpenAI(api_key=OPENAI_API_KEY_EXTRACTOR, base_url="https://api.groq.com/openai/v1")
            
            messages = [
                {
                    "role": "user",
                    "content": [
                        {"type": "text", "text": VISION_PROMPT},
                        {
                            "type": "image_url",
                            "image_url": {
                                "url": f"data:{mime};base64,{b64_data}"
                            }
                        }
                    ]
                }
            ]
            
            response = await client.chat.completions.create(
                model=GROQ_VISION_MODEL,
                messages=messages,
                temperature=0.1,
                max_tokens=2048
            )
            
            return response.choices[0].message.content.strip()
        except Exception as e:
            logging.error(f"Failed to OCR image using Vision model: {e}")
            raise ValueError(f"Could not extract text from image: {e}")
            
    # 4. Fallback for plain text
    elif content_type.startswith("text/") or ext in ["txt", "md", "csv"]:
        try:
            return file_bytes.decode("utf-8")
        except UnicodeDecodeError:
            return file_bytes.decode("latin-1")
            
    # Unsupported
    else:
        raise ValueError(f"Unsupported file format: {content_type} ({filename})")
