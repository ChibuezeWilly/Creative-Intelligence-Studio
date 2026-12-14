# Creative Intelligence Studio

**Research. Discover. Develop. Test.**

Creative Intelligence Studio (nuvid.ai) is a web application for organizing brand and product context, collecting market research, turning findings into ranked creative opportunities, drafting creative briefs, and recording performance. It is built for ecommerce and direct-to-consumer teams that want a traceable path from product facts and audience evidence to creative tests.

This repository contains a Next.js frontend and a FastAPI backend. The application is in active development; it currently provides a single-tenant style workspace experience with workspace-scoped records and does not include user authentication or role-based access control.

## Contents

- [What the application does](#what-the-application-does)
- [Technology](#technology)
- [Repository layout](#repository-layout)
- [Requirements](#requirements)
- [Run locally](#run-locally)
- [Configuration](#configuration)
- [Application workflow](#application-workflow)
- [HTTP API](#http-api)
- [Data model](#data-model)
- [AI, research providers, and fallbacks](#ai-research-providers-and-fallbacks)
- [Migrations and demo data](#migrations-and-demo-data)
- [Checks](#checks)
- [Deployment notes](#deployment-notes)
- [Troubleshooting](#troubleshooting)

## What the application does

The interface is organized around a brand workspace and its products. From there, users can:

- Save product details, price, images, ingredients, positioning, audience, brand voice, verified information, and approved or prohibited claims.
- Run web research for a product, or add a source manually. Research results are stored with their source information and can be converted into typed insights with evidence excerpts.
- Generate creative opportunities using product context, research insights, available source material, and recorded performance context.
- Generate and edit creative briefs, including hooks, scripts, storyboard scenes, on-screen text, visual direction, calls to action, and compliance flags. Briefs can be regenerated, approved, and reviewed.
- Create alternate creative variations and capture review decisions through the API.
- Record performance manually or import performance records from CSV, then view aggregate performance summaries.
- Check database and optional integration status in Settings.

The frontend's primary sections are Overview, Products, Research, Creative Opportunities, Creative Studio, Performance, and Settings.

## Technology

| Area | Technologies |
| --- | --- |
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS 4 |
| Backend | Python 3.11+, FastAPI, Pydantic Settings, SQLAlchemy 2 |
| Migrations | Alembic |
| Database | PostgreSQL (the local Compose service uses PostgreSQL 16 with pgvector); SQLite URLs are also supported by the SQLAlchemy connection setup and are useful for lightweight local/test use |
| Research and generation | Optional Exa, Tavily, Google Custom Search, and Groq-compatible chat completions |
| Background work / tracing | ARQ with Redis and Langfuse configuration are included as integration scaffolds |

`research_documents` currently stores normalized text, summaries, metadata, and an optional JSON embedding field. The schema is described as pgvector-ready, but the current migration does not create a native vector column or implement vector search. Similarly, the ARQ worker and creative graph modules are scaffolding; the HTTP workflows presently execute synchronously in the API process.

## Repository layout

```text
.
├── backend/
│   ├── app/
│   │   ├── api/          # FastAPI route modules
│   │   ├── core/         # Configuration, database, logging, observability
│   │   ├── models/       # SQLAlchemy entities
│   │   ├── schemas/      # Pydantic request and response types
│   │   ├── services/     # Research, products, opportunities, briefs, AI clients
│   │   ├── workers/      # ARQ worker configuration
│   │   └── workflows/    # Creative graph scaffold
│   ├── migrations/       # Alembic migration environment and revisions
│   ├── tests/            # Backend test suite
│   ├── Dockerfile
│   ├── alembic.ini
│   ├── pyproject.toml
│   └── requirements.txt
├── frontend/
│   ├── src/app/          # Next.js routes and page components
│   ├── src/components/   # Shared UI components
│   ├── src/lib/          # API client and TypeScript types
│   └── package.json
├── .env.example          # Root example configuration
└── docker-compose.yml    # Local PostgreSQL and Redis services
```

## Requirements

- Python 3.11 or newer
- Node.js compatible with the installed Next.js version and npm
- Docker Desktop / Docker Engine with the Compose plugin, if using the included PostgreSQL and Redis services
- Optional API credentials for external research and LLM generation

## Run locally

### 1. Configure environment variables

Copy the root example file to `.env`:

```powershell
Copy-Item .env.example .env
```

On macOS/Linux:

```bash
cp .env.example .env
```

The backend settings loader reads `.env` from the current backend directory and `../.env`, so the root `.env` works when running commands from `backend/`. Set provider keys in that file only when you want the related integrations. Never commit real credentials.

### 2. Start local services

From the repository root, start PostgreSQL and Redis:

```bash
docker compose up -d
```

The Compose configuration exposes PostgreSQL on `localhost:5432` and Redis on `localhost:6379`. The default database URL in `.env.example` is configured for these credentials. To stop the services while preserving database data, run:

```bash
docker compose down
```

PostgreSQL data is kept in the named `cis_pgdata` volume. Removing that volume deletes local database data.

### 3. Install and start the backend

From the repository root:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

On macOS/Linux, activate the virtual environment with `source .venv/bin/activate` instead. The API listens at `http://localhost:8000`. Interactive API documentation is available at `http://localhost:8000/docs`, with the OpenAPI schema at `http://localhost:8000/openapi.json`.

The health endpoint is available at both `http://localhost:8000/health` and `http://localhost:8000/api/v1/health`. It reports database connectivity and configured integration flags.

### 4. Install and start the frontend

In a second terminal, from the repository root:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000`. The frontend uses `NEXT_PUBLIC_API_URL` as the backend origin and defaults to `http://localhost:8000` if it is not set. If changing the backend address, configure `NEXT_PUBLIC_API_URL` in `frontend/.env.local` and restart the frontend dev server. The frontend environment file is separate from the backend's root `.env`.

### 5. Start exploring

With `SEED_DEMO_DATA=true` (the default), the backend seeds a demo workspace and sample products after the database schema exists. Open Products to review the sample profiles, then follow the product workflow through Research, Creative Opportunities, and Creative Studio. Create a non-demo workspace from Settings when you are ready to enter your own brand context.

## Configuration

Environment variable names are case-insensitive in the backend settings. The root `.env.example` is the canonical list of supported values.

| Variable | Default in example | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | `postgresql+psycopg://postgres:postgres@localhost:5432/creative_intelligence_studio` | SQLAlchemy database connection URL. SQLite URLs can also be used where appropriate. |
| `DATABASE_URL_PASSWORD` | empty | Optional password override applied to `DATABASE_URL`. |
| `PGVECTOR_ENABLED` | `true` | Reported by health/settings as a configuration flag. It does not currently enable native vector storage or search by itself. |
| `REDIS_URL` | `redis://localhost:6379/0` | Redis URL for the ARQ worker scaffold; the API health response only reports whether a URL is configured. |
| `APP_NAME` | `Creative Intelligence Studio` | API display name. |
| `APP_ENV` | `development` | Environment label included in health responses and logs. |
| `LOG_LEVEL` | `INFO` | Backend logging level. |
| `CORS_ORIGINS` | `http://localhost:3000,http://127.0.0.1:3000` | Comma-separated frontend origins allowed by the API. |
| `SEED_DEMO_DATA` | `true` | Seed or verify demo workspace/product records on backend startup when tables are present. |
| `GROQ_API_KEY` | empty | Enables Groq-compatible chat generation for insight, opportunity, and brief generation. |
| `DEFAULT_LLM_PROVIDER` | `groq` | Provider label in configuration; current chat client calls Groq's OpenAI-compatible endpoint. |
| `DEFAULT_LLM_MODEL` | `openai/gpt-oss-120b` | Model sent to the configured Groq endpoint. |
| `EXA_API_KEY` | empty | Optional Exa web search provider. |
| `TAVILY_API_KEY` | empty | Optional Tavily web search provider. |
| `GOOGLE_API_KEY` | empty | Google Custom Search API key; used together with `GOOGLE_CSE_ID`. |
| `GOOGLE_CSE_ID` | empty | Google Programmable Search Engine ID. |
| `LANGFUSE_ENABLED` | `false` | Langfuse tracing configuration flag. |
| `LANGFUSE_PUBLIC_KEY` | empty | Langfuse public key. |
| `LANGFUSE_SECRET_KEY` | empty | Langfuse secret key. |
| `LANGFUSE_HOST` | `https://cloud.langfuse.com` | Langfuse host URL. |
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000` | Frontend-visible backend origin. Set in `frontend/.env.local` for local frontend configuration or in the frontend deployment environment. |

The backend settings model also uses defaults when a value is omitted, but `.env.example` should be used as the starting point to make local setup explicit.

## Application workflow

1. **Create a workspace and product.** A workspace represents a brand or project. Add a product profile with its facts, intended audience, brand voice, positioning, and claims guidance. This information provides context for downstream research and generation.
2. **Collect research.** Run research for a product with one or more configured providers, or add a manual source with text. Search results are saved as research sources. When text is available, the API also creates a normalized research document.
3. **Review insights.** Research runs attempt to extract findings tagged as pain points, hooks, positioning, creative patterns, or unexplored opportunities. Findings retain a source reference and evidence excerpt when available.
4. **Generate creative opportunities.** The generator uses the product profile, research context, and any performance context to propose ranked concepts with a format, target audience, angle, rationale, opening hook, hypothesis, and supporting evidence.
5. **Develop a brief.** Generate a brief from product context and optionally an opportunity, then refine or regenerate its content. Brief data includes scripts and production direction. Compliance flags surface claim-related review items; they do not replace legal or platform review.
6. **Review and measure.** Approve briefs and store review records through the API. Add performance records individually or import CSV, then query a workspace summary to compare formats and capture learnings.

The interface currently chooses the first workspace returned by the API as its active workspace. Workspace selection is not yet a full multi-workspace switcher.

## HTTP API

API routes are mounted under `/api/v1`, except that the health route is also exposed at `/health` for simple probes. UUIDs are used for record identifiers. Request and response shapes are defined in `backend/app/schemas/` and can be inspected in Swagger at `/docs`.

| Method | Path | Purpose |
| --- | --- | --- |
| `GET`, `POST` | `/api/v1/workspaces` | List or create workspaces |
| `GET`, `PATCH` | `/api/v1/workspaces/{workspace_id}` | Read or update a workspace |
| `GET`, `POST` | `/api/v1/products` | List or create products; listing accepts `workspace_id` |
| `GET`, `PATCH` | `/api/v1/products/{product_id}` | Read or update a product |
| `GET`, `POST` | `/api/v1/research/sources` | List or manually add research sources |
| `GET` | `/api/v1/research/documents` | List stored research documents |
| `GET` | `/api/v1/research/insights` | List insights |
| `POST` | `/api/v1/research/run` | Search selected providers, store sources, and extract insights |
| `POST` | `/api/v1/research/sources/{source_id}/extract` | Extract insights from one stored source |
| `GET`, `POST` | `/api/v1/opportunities` | List or manually create opportunities |
| `POST` | `/api/v1/opportunities/generate` | Generate opportunities for a product |
| `GET` | `/api/v1/opportunities/{opportunity_id}` | Read an opportunity |
| `GET`, `POST` | `/api/v1/briefs` | List or manually create briefs |
| `POST` | `/api/v1/briefs/generate` | Generate a brief |
| `GET`, `PATCH` | `/api/v1/briefs/{brief_id}` | Read or update a brief |
| `POST` | `/api/v1/briefs/{brief_id}/regenerate` | Regenerate a brief with optional notes |
| `POST` | `/api/v1/briefs/{brief_id}/approve` | Approve a brief and record a review |
| `GET` | `/api/v1/briefs/{brief_id}/variations` | List creative variations |
| `PATCH` | `/api/v1/briefs/variations/{variation_id}` | Update a creative variation |
| `GET` | `/api/v1/briefs/{brief_id}/reviews` | List reviews for a brief |
| `GET`, `POST` | `/api/v1/briefs/performance` | List or create performance records |
| `POST` | `/api/v1/briefs/performance/import-csv` | Import performance records from CSV text |
| `GET` | `/api/v1/briefs/performance/summary` | Summarize performance by creative format for a workspace |
| `GET` | `/health`, `/api/v1/health` | Check API and database health |

Collection endpoints commonly accept `workspace_id` and/or `product_id` query parameters. See the generated OpenAPI docs for required request fields, validation rules, and response models.

Example health check:

```bash
curl http://localhost:8000/api/v1/health
```

## Data model

All primary entities use UUID identifiers and created/updated timestamps. Workspace ownership is recorded on application data, with indexes used on common workspace and relationship fields.

| Entity | Purpose |
| --- | --- |
| `workspaces` | Brand or project context |
| `products` | Product facts and messaging constraints |
| `research_sources` | Search results and manually entered source material |
| `research_documents` | Normalized source text, summary, and metadata |
| `research_insights` | Typed, source-backed findings |
| `creative_opportunities` | Prioritized concepts for creative tests |
| `creative_briefs` | Scripts and production direction |
| `creative_variations` | Alternative hooks/scripts tied to a brief |
| `creative_reviews` | Review decisions and notes |
| `creative_performance` | Spend, impression, click, conversion, and optional efficiency metrics |

Foreign-key cascades are used for dependent records such as products and briefs. Research source, document, and insight relationships are intentionally represented as separate records so research material can be reviewed independently from generated concepts.

## AI, research providers, and fallbacks

Research and generation integrations are optional. Without external keys, the application can still be used with manually entered research and deterministic generation fallbacks. LLM requests are sent only when `GROQ_API_KEY` is configured; provider/network/response failures are logged and fall back to deterministic outputs in supported service flows.

| Provider | Configuration | Behavior |
| --- | --- | --- |
| Exa | `EXA_API_KEY` | Searches the web and returns article-like sources when configured. |
| Tavily | `TAVILY_API_KEY` | Searches the web and may return a provider summary plus result sources. |
| Google Custom Search | `GOOGLE_API_KEY` and `GOOGLE_CSE_ID` | Uses the Custom Search JSON API when both values are set; the research service can fall back to Google News RSS when unavailable. |
| Groq chat completions | `GROQ_API_KEY`, `DEFAULT_LLM_MODEL` | Generates structured JSON used in research insight extraction and creative generation. |
| Langfuse | `LANGFUSE_ENABLED`, keys, and host | Optional tracing configuration; tracing support is a scaffold and can no-op when not configured. |

Research provider status is returned by the research run endpoint, including skipped providers that lack configuration. Search results and model output should be treated as research assistance: verify source material, product facts, and advertising claims before publishing creative.

## Migrations and demo data

The schema is managed with Alembic from the `backend/` directory:

```bash
alembic upgrade head
```

Other useful commands are `alembic current` to inspect the applied revision and `alembic downgrade -1` to roll back one revision during development. Review migrations and back up important databases before applying schema changes outside development.

When `SEED_DEMO_DATA=true`, startup checks whether the workspace table exists and invokes the idempotent demo seeder. Run migrations before first startup so all seed tables are available. The seed data is for development and demonstration; disable it in environments where demo records are not wanted.

The startup lifespan also contains a compatibility check that adds several newer product columns when missing from an existing products table. Alembic remains the canonical schema migration mechanism; do not rely on this compatibility check instead of maintaining migrations.

## Checks

The backend test suite and lint command can be run from `backend/`:

```bash
pytest
ruff check .
```

Frontend scripts are defined in `frontend/package.json`:

```bash
npm run lint
npm run build
```

Run these from the corresponding package directory. Database-dependent backend tests may use the test configuration in `backend/tests/`; provide external services only if required by a specific test.

## Deployment notes

- **Frontend:** Build and host `frontend/` with a Next.js-compatible platform. Set `NEXT_PUBLIC_API_URL` to the public backend origin at build/runtime as required by the host. Since it is a `NEXT_PUBLIC_` variable, its value is exposed to browser code and must not contain secrets.
- **Backend:** Build from `backend/Dockerfile` or deploy the Python application with Uvicorn. The container command is configured for a platform-provided `PORT`. Set production `DATABASE_URL`, `CORS_ORIGINS`, `APP_ENV`, and `SEED_DEMO_DATA` deliberately. Run `alembic upgrade head` as a release/pre-deploy step after confirming the database connection.
- **Database:** Use a managed PostgreSQL instance for persistent deployment data. The application migration uses JSON fields for flexible lists and metadata. The local Compose image includes pgvector, but current application logic does not require a vector extension.
- **Redis / worker:** `REDIS_URL` and `backend/app/workers/arq_worker.py` provide a starting point for an ARQ worker process. Research and generation routes currently run synchronously; deploying Redis alone does not move those requests into a queue.
- **External providers:** Add only the keys for providers you intend to use, and store them in the deployment platform's secret manager.
- **Access controls:** The current API has no authentication middleware. Place it behind suitable access controls before exposing workspace or product data publicly.

## Troubleshooting

| Symptom | Things to check |
| --- | --- |
| Frontend displays the backend as offline | Confirm the API is running, check `NEXT_PUBLIC_API_URL`, and ensure the frontend origin appears in backend `CORS_ORIGINS`. Restart the frontend after changing its environment file. |
| Health endpoint returns HTTP 503 | The API is running but its database probe failed. Verify PostgreSQL is healthy, `DATABASE_URL` is correct, and migrations have been applied. |
| Research returns no sources | Check the research run's `provider_status`; confirm at least one selected provider has the required key and that outbound network access/provider quotas are available. |
| Generated text looks generic | Configure `GROQ_API_KEY` and check backend logs for provider errors. Deterministic fallback content is used when the LLM is unavailable or returns invalid output. |
| Demo records do not appear | Apply migrations, verify `SEED_DEMO_DATA=true`, and review backend startup logs for seeding errors. |
| PostgreSQL port is already in use | Stop the local service using port 5432 or change the Compose port mapping and update `DATABASE_URL`. |
