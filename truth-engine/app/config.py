"""
Configuration module — loads environment variables for the truth-engine.
"""

import os
from dotenv import load_dotenv
import groq

# Load .env file from the truth-engine root
load_dotenv(os.path.join(os.path.dirname(os.path.dirname(__file__)), ".env"), override=True)

GROQ_API_KEY: str = os.getenv("GROQ_API_KEY", "")
GROQ_MODEL: str = os.getenv("GROQ_MODEL", "openai/gpt-oss-120b")
GROQ_VISION_MODEL: str = os.getenv("GROQ_VISION_MODEL", "qwen/qwen3.8-27b")
TAVILY_API_KEY: str = os.getenv("TAVILY_API_KEY", "")

# Validation
if not GROQ_API_KEY or GROQ_API_KEY == "your_groq_api_key_here":
    print("WARNING: GROQ_API_KEY is not set. Please update your .env file.")

if not TAVILY_API_KEY:
    print("INFO: TAVILY_API_KEY is not set. The pipeline uses DuckDuckGo search.")

# Shared client instance
groq_client = groq.Groq(api_key=GROQ_API_KEY) if GROQ_API_KEY else None
async_groq_client = groq.AsyncGroq(api_key=GROQ_API_KEY, timeout=90.0) if GROQ_API_KEY else None
GROQ_REASONING_OPTIONS = {"reasoning_effort": "low"} if GROQ_MODEL.startswith("openai/gpt-oss-") else {}
