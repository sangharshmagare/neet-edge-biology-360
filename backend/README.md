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

Attempts are stored in the database configured by `DATABASE_URL`. Local development defaults to SQLite (`neet_edge.db`); production can use PostgreSQL. `backend/database.py` normalizes Render-style `postgres://` URLs and enables connection health checks. Existing installations gain new tables through SQLAlchemy `create_all`; this is not a general-purpose migration system.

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

Authentication and per-student data isolation are not implemented yet. **Do not deploy this API publicly or connect the public frontend to it until authentication and authorization are added.** At present, attempts and mistakes are global to the database, so one student could see another student's records. CORS is not authentication and does not protect API data.

## Render deployment preparation

A root `render.yaml` blueprint describes the FastAPI web service. Before creating a public service:

1. Create a managed PostgreSQL database in Render and copy its internal connection URL into the web service's `DATABASE_URL` environment variable.
2. Keep `CORS_ORIGINS` restricted to the exact frontend origin(s), comma-separated.
3. Do not add database credentials to GitHub or `frontend/config.js`.
4. Do not expose `/api/attempts`, `/api/mistakes`, or `/api/submit` to real students until user authentication, ownership checks, and per-student queries are implemented and tested.
5. Add a migration strategy before schema changes; `create_all` does not alter existing columns.

The Render blueprint uses a free web-service plan as a deployment starting point. Free instances may sleep and are not suitable for reliable exam sessions. A persistent PostgreSQL database is configured separately and may incur charges. No live service is created by committing this blueprint.
