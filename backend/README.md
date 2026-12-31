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

## API endpoints

- `GET /api/chapters`: verified chapter list, optionally filtered by class.
- `GET /api/pyq`: verified questions only. Answer keys and explanations are never returned during an attempt.
- `POST /api/submit`: validates and scores 1–90 submitted questions using +4 / -1 / 0, then stores the attempt and every submitted answer.
- `GET /api/attempts`: recent saved attempt summaries.
- `GET /api/mistakes`: incorrect and unanswered responses with the reviewed answer and explanation, for post-test revision.

Attempts are stored in the local SQLite database `neet_edge.db`. Existing installations gain the new tables through SQLAlchemy `create_all`; this is not a general-purpose migration system.

## Tests

From the `backend` directory:

```bash
pip install -r requirements-dev.txt
pytest -q
```

The API tests use an isolated in-memory SQLite database. They cover persistence, mistake-bank retrieval, rejection of unverified questions, empty submissions, and answer-key secrecy.

## Question-bank safety

Only questions with `verified=true` are served. The live-question endpoint never returns answer keys or explanations. Submission is rejected if a question is unavailable, unverified, or missing its answer key. Import questions as unverified until a human has checked the exact source wording, options, year, source page, and answer key. Do not import or publish copyrighted question collections unless the project has permission to use them.

## Current limitations

Authentication and per-student data isolation are not implemented yet. The attempt and mistake endpoints must not be exposed publicly until authentication and authorization are added. Production CORS origins and database configuration must also be set through deployment configuration rather than relying on the local-development defaults in `main.py`.
