"""
Configuration module — loads environment variables for the truth-engine.
"""

import os
from dotenv import load_dotenv

# Load .env file from the truth-engine root
load_dotenv(os.path.join(os.path.dirname(os.path.dirname(__file__)), ".env"))

# Per-agent OpenAI API keys
OPENAI_API_KEY_EXTRACTOR: str = os.getenv("OPENAI_API_KEY_EXTRACTOR", "")
OPENAI_API_KEY_RESEARCHER: str = os.getenv("OPENAI_API_KEY_RESEARCHER", "")
OPENAI_API_KEY_VERDICT: str = os.getenv("OPENAI_API_KEY_VERDICT", "")
OPENAI_API_KEY_BONUS: str = os.getenv("OPENAI_API_KEY_BONUS", "")

# Per-agent Tavily API keys
TAVILY_API_KEY_EXTRACTOR: str = os.getenv("TAVILY_API_KEY_EXTRACTOR", "")
TAVILY_API_KEY_RESEARCHER: str = os.getenv("TAVILY_API_KEY_RESEARCHER", "")

# Shared model name
OPENAI_MODEL: str = os.getenv("OPENAI_MODEL", "gpt-4o-mini")

# Validation
for name, key in [
    ("OPENAI_API_KEY_EXTRACTOR", OPENAI_API_KEY_EXTRACTOR),
    ("OPENAI_API_KEY_RESEARCHER", OPENAI_API_KEY_RESEARCHER),
    ("OPENAI_API_KEY_VERDICT", OPENAI_API_KEY_VERDICT),
    ("OPENAI_API_KEY_BONUS", OPENAI_API_KEY_BONUS),
]:
    if not key:
        print(f"⚠️  WARNING: {name} is not set. Please update your .env file.")

for name, key in [
    ("TAVILY_API_KEY_EXTRACTOR", TAVILY_API_KEY_EXTRACTOR),
    ("TAVILY_API_KEY_RESEARCHER", TAVILY_API_KEY_RESEARCHER),
]:
    if not key:
        print(f"⚠️  WARNING: {name} is not set. Please update your .env file.")
