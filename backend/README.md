# NEET EDGE 2027 · Biology 360 API

## Run locally

```bash
cd backend
python -m venv .venv
# Windows: .venv\\Scripts\\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload
```

Health check: `GET /api/health`
Interactive API docs: `/docs`

## Question-bank safety

Only questions with `verified=true` are served. The live-question endpoint never returns answer keys or explanations. Submission is rejected if a verified answer key is missing. Do not import or publish copyrighted question collections unless the project has permission to use them.

## Current scope

This is the first backend foundation. Authentication, durable test sessions, student analytics, import tooling and automated tests are still to be implemented. No PYQ records are bundled yet; source PDFs must be processed and checked before the bank is populated.
