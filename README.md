# Praman AI

Praman AI is an AI-assisted fact-checking workspace. Submit a claim, article link, or supported file; review extracted claims, web evidence, per-claim findings, and source links; then export a PDF report or slide deck.

> **Review the sources yourself.** Praman helps organize research, but AI can miss context or misread evidence. A verdict and confidence score are model-generated assessments, not proof. Open the cited sources and check their dates and context before relying on a result.

## What it does

- Accepts pasted text and public HTTP/HTTPS article URLs.
- Accepts documents, images, and audio through file upload.
- Extracts factual claims and prepares searches for each claim.
- Searches the web through Tavily when configured, with DuckDuckGo search as a fallback when no Tavily key is set.
- Uses Groq models to analyze claims against retrieved evidence.
- Shows supported, contradicted, partially true, and unverified findings, with explanations and citations where available.
- Streams verification stages to the interface as the report is prepared.
- Exports completed reports as PDF and PowerPoint slides.
- Keeps the latest 20 completed reports in the current browser's local storage.
- Provides a report assistant for questions about a completed report.

## How a check works

1. Submit text, a URL, or a file.
2. Praman extracts readable content and identifies checkable factual claims.
3. It creates research queries and searches for relevant web sources.
4. The language model compares retrieved evidence with each claim and drafts a verdict and explanation.
5. The workspace presents the results, linked sources, and report downloads for review.

Search availability and result quality depend on the upstream providers, query wording, and the sources they can reach. “Unverified” means the available evidence was insufficient; it does not establish that a claim is false.

## Requirements

- Node.js and npm
- Python 3.10 or newer
- A Groq API key
- A Tavily API key for Tavily web search (optional; DuckDuckGo is used when it is absent)

## Configuration

Create `truth-engine/.env`:

```env
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-120b
GROQ_VISION_MODEL=qwen/qwen3.8-27b

# Optional. Without this, Praman uses DuckDuckGo search.
TAVILY_API_KEY=your_tavily_api_key
```

Do not commit API keys or put them in frontend code. The backend reads its `.env` from the `truth-engine` directory.

The frontend defaults to `http://localhost:8000` for the API. To use another backend URL, set `NEXT_PUBLIC_API_URL` in `files/frontend/.env.local`, for example:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

## Run locally

Open two terminals from the repository root.

**Backend**

```powershell
cd truth-engine
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
# Create .env as described above, then:
python run_backend.py
```

The API is available at [http://localhost:8000](http://localhost:8000); interactive API docs are at [http://localhost:8000/docs](http://localhost:8000/docs).

**Frontend**

```powershell
cd files/frontend
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

For a production frontend build:

```powershell
cd files/frontend
npm run build
npm start
```

## Main API routes

| Route | Purpose |
| --- | --- |
| `POST /verify` | Verify text or a URL; returns streamed progress and a final report. |
| `POST /verify-upload` | Extract and verify an uploaded file. |
| `GET /download/pdf/{session_id}` | Download a generated PDF report. |
| `GET /download/ppt/{session_id}` | Download a generated PowerPoint report. |
| `GET /health` | Check backend and configured provider status. |
| `POST /chat` | Ask the report assistant about a report. |

## Project structure

```text
files/frontend/       Next.js, React, TypeScript, Tailwind UI
truth-engine/app/      FastAPI backend and verification pipeline
truth-engine/reports/  Generated reports (local runtime output)
```

The frontend stores completed report data in the browser and retains up to 20 reports there. Generated report files are stored by the local backend. No sign-in or remote report-sync service is included by default.

## License

No license file is currently included. Unless the repository owner adds a license, reuse and redistribution are subject to the default copyright terms.
