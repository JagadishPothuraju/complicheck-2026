# CompliCheck

Full-stack regulatory compliance platform for Indian financial institutions: organization onboarding, a five-level taxonomy, document upload with AI classification, paragraph-level compliance evaluation, and a live results dashboard.

## Highlights

- Organization registration with industry category (NBFC, Lending Companies, BPO/BPM, Fintech) and category-specific compliance domains.
- Hierarchical document picker (Category → Domain → Group → Document Type) with a Generic path for unlisted document types.
- PDF/DOCX text extraction, paragraph segmentation, and page-number-preserving references.
- Rule knowledge base seeded from the validated master rules dataset (113 rules across 36 regulatory sources).
- Hybrid retrieval (BM25 + dense vectors, RRF fusion) feeding paragraph-level compliance evaluation.
- Findings classified COMPLIANT / NON_COMPLIANT / INSUFFICIENT_EVIDENCE with Rule IDs, regulatory references and evidence quotes.
- Compliance dashboard with live KPIs and CSV/JSON export.

## Stack

| Layer | Technology |
|---|---|
| Backend | Python 3.11 · FastAPI · SQLAlchemy 2.0 · Alembic · SQLite (dev) / PostgreSQL + pgvector (prod) |
| AI / Retrieval | Hybrid BM25 + 256-dim vectors + RRF (k=60) · optional OpenAI / Gemini |
| Document processing | PyMuPDF · python-docx · pypdf · Tesseract OCR |
| Frontend | React 19 · Vite 8 · Tailwind CSS 4 · React Router v7 |
| Auth | PBKDF2-SHA256 passwords · HS256 JWT · org-scoped RBAC |

## Quick start

```powershell
# Backend (creates + seeds the database on first start)
cd backend
python -m venv .venv
Copy-Item .env.example .env
.venv\Scripts\python.exe -m pip install -r requirements.txt
.venv\Scripts\python.exe -m uvicorn app.api.main:app --host 127.0.0.1 --port 8000

# Frontend
cd frontend
Copy-Item .env.example .env.local
npm ci
npm run dev -- --port 5173
```

Or launch both at once from the repo root: `.\start-dev.ps1`.

Admin bootstrap (only when no admin exists):

```
POST http://127.0.0.1:8000/api/v1/auth/bootstrap-admin
{ "email": "admin@yourorg.com", "full_name": "Admin", "password": "YourPassword123!" }
```

## Documentation

- [SUBMISSION_README.md](SUBMISSION_README.md) — setup walkthrough plus a 16-row table mapping every expected project outcome to how to verify it.
- [FINAL_TEST_REPORT.md](FINAL_TEST_REPORT.md) — validation status of this candidate.
- `backend/docs/` — API handover guide, OpenAPI spec, Postman collection, module contracts, architecture sources.
- Swagger UI at `http://127.0.0.1:8000/docs` once the backend is running.

## Repository layout

```
backend/    FastAPI app: routes, orchestrator, processing, vectordb, security, tests, seed data
frontend/   React app: pages, typed API client, auth context, layout
demo/       Sample PDFs for structured and generic upload flows
```

## Notes

- Live LLM calls are optional; a built-in rule-grounded evaluation engine runs when no API key is configured.
- Production Docker Compose (FastAPI + PostgreSQL 16 with pgvector) is included; see `start_docker.ps1`.
