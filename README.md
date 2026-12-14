# Creative Intelligence Studio (`nuvid.ai`) — Phase 1

**Research. Discover. Develop. Test.**

A standalone SaaS workspace that turns product information, customer insights, competitor research, and ad examples into ranked creative opportunities and production-ready creative briefs.

## Architecture Overview

- **Frontend (`frontend/`)**: Next.js 15, React 19, TypeScript, Tailwind CSS v4.
- **Backend (`backend/`)**: FastAPI, SQLAlchemy 2.0, Alembic migrations, Pydantic Settings.
- **Database**: PostgreSQL with `pgvector`-ready document storage (`research_documents`).
- **AI & Observability Scaffolds**:
  - `backend/app/workflows/creative_graph.py` — LangGraph-ready state graph structure.
  - `backend/app/core/observability.py` — Langfuse-ready tracer wrapper (gracefully no-ops when unconfigured).
- **Background Jobs**: `backend/app/workers/arq_worker.py` — Redis + ARQ-ready worker configuration.

## Core Database Entities (Phase 1)

All tables use UUID primary keys, `created_at`/`updated_at` timestamps, and `workspace_id` foreign keys with indexes:

1. `workspaces`
2. `products`
3. `research_sources`
4. `research_documents`
5. `research_insights`
6. `creative_opportunities`
7. `creative_briefs`
8. `creative_variations`
9. `creative_reviews`
10. `creative_performance`

## Local Development

### 1. Start PostgreSQL & Redis (Optional Docker Compose)

```bash
docker compose up -d
```

Copy `.env.example` to `.env` in both the project root and `backend/` (or export environment variables):

```bash
cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```

### 2. Backend Setup & Migrations

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS/Linux: source .venv/bin/activate

pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

Verify health endpoint:
- `GET http://localhost:8000/health`
- `GET http://localhost:8000/api/v1/health`

On startup (with `SEED_DEMO_DATA=true`), an idempotent demo workspace (**Solace Naturals (Demo)**) and sample supplement product are seeded for development.

### 3. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000`.

## Running Checks & Tests

### Backend

```bash
cd backend
pytest
ruff check .
```

### Frontend

```bash
cd frontend
npm run lint
npm run build
```

## Deployment Requirements

- **Frontend**: Deploy `frontend/` to **Vercel** with `NEXT_PUBLIC_API_URL` pointing to the deployed FastAPI origin.
- **Backend**: On Render, create a Docker Web Service with the root directory set to `backend/`. Render will build `backend/Dockerfile`; the container binds Uvicorn to Render's `PORT`. Set `DATABASE_URL` and other required settings in the service environment. Run `alembic upgrade head` as a pre-deploy command after confirming the database connection.
- **Database**: Managed **PostgreSQL 16+** with `pgvector` extension enabled (`DATABASE_URL=postgresql+psycopg://...`).
- **Worker (Phase 2+)**: Managed **Redis** (`REDIS_URL`) running `arq app.workers.arq_worker.WorkerSettings`.
- **Observability (Optional)**: Set `LANGFUSE_ENABLED=true`, `LANGFUSE_PUBLIC_KEY`, and `LANGFUSE_SECRET_KEY`.
