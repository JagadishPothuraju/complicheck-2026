# CompliCheck — Submission README

## Project Summary

CompliCheck is a full-stack regulatory compliance platform for Indian financial institutions.
It covers Organization registration, 5-level taxonomy, document upload, AI classification,
paragraph-level compliance evaluation, and a live results dashboard.

---

## Stack

| Layer | Technology |
|---|---|
| Backend | Python 3.11 · FastAPI · SQLAlchemy 2.0 · SQLite (dev) / PostgreSQL+pgvector (prod) |
| AI / Vector | Hybrid BM25 + 256-dim dense vectors + RRF (k=60) · OpenAI / Gemini (optional) |
| Document Processing | PyMuPDF (PDF) · python-docx (DOCX) · pypdf · Tesseract OCR |
| Frontend | React 19 · Vite 8 · Tailwind CSS 4 · React Router v7 |
| Auth | PBKDF2-SHA256 passwords · HS256 JWT · RBAC (org_user / reviewer / admin) |

---

## How to Run Locally

### 1. Start the Backend

```powershell
cd backend
python -m venv .venv
Copy-Item .env.example .env # first run only
.venv\Scripts\python.exe -m pip install -r requirements.txt
.venv\Scripts\python.exe -m uvicorn app.api.main:app --host 127.0.0.1 --port 8000
```

**On first start** the database is created automatically and all seed data is loaded:
- Industry categories, compliance domains, regulatory sources and validated rules (inspect the live taxonomy and knowledge-base endpoints for counts)
- Hybrid BM25 + vector index built from `data/Master_Compliance_Rules_Dataset_v1.1_Validated-v2.xlsx`

Verify at: http://127.0.0.1:8000/health

### 2. Start the Frontend

```powershell
cd frontend
Copy-Item .env.example .env.local # first run only
npm ci
node_modules\.bin\vite --port 5173
```

Open: http://localhost:5173

### 3. First Login

Bootstrap the admin account (only works when zero admins exist):

```
POST http://127.0.0.1:8000/api/v1/auth/bootstrap-admin
{ "email": "admin@yourorg.com", "full_name": "Admin", "password": "YourPassword123!" }
```

No test account is preinstalled. Alternatively register an organization user on the login page.

### One-command launcher (both servers)

```powershell
.\start-dev.ps1
```

---

## Expected Outcomes — Verification

| # | Expected Outcome | How to Verify |
|---|---|---|
| 1 | Organization registration & industry category | Sign in → Organizations → Register. 4 categories: NBFC, Lending Companies, BPO/BPM, Fintech |
| 2 | Category-specific compliance domain display | GET `/api/v1/taxonomy/domains?category=NBFC` → category-specific domains returned |
| 3 | Hierarchical document dropdown | Upload page cascades: Category → Domain → Group → Document Type |
| 4 | Comprehensive document type selection | GET `/api/v1/taxonomy/document-hierarchy` → 12+ groups, all types including Generic |
| 5 | Generic document upload for unlisted types | Upload page → Mode: Generic → AI classifies automatically |
| 6 | Backend document tagging & metadata | Document detail shows domain tags, owner, effective date, version, SHA-256 |
| 7 | AI-assisted document classification | Generic upload → `classification_status: AI_SUGGESTED_NEEDS_CONFIRMATION` with confidence score |
| 8 | PDF text extraction & paragraph segmentation | Any uploaded file → `section_count` + `/documents/{id}` → `paragraphs[]` array |
| 9 | Preservation of page numbers & references | Each paragraph has `page_number`, `section_index`, `heading_context` |
| 10 | Storage of regulatory rules & source metadata | GET `/api/v1/kb/sources` (36 sources) · GET `/api/v1/taxonomy/rules` (113 rules) |
| 11 | Document-to-domain and rule mapping | Document detail → `domain_tags[]` + `primary_domain_code` |
| 12 | Retrieval of applicable regulatory requirements | POST `/api/v1/kb/rules/search` with `mode: hybrid` → RRF-fused results with `retrieval_log_id` |
| 13 | Paragraph-level AI compliance evaluation | POST `/api/v1/documents/{id}/evaluate` → one finding per paragraph×rule pair |
| 14 | COMPLIANT / NON_COMPLIANT / INSUFFICIENT_EVIDENCE identification | Evaluation summary shows counts for all 4 statuses with `finding_kind` |
| 15 | Explanations with Rule IDs & regulatory references | Each finding has `rule_id`, `source_reference`, `official_source_url`, `evidence_quote`, `quote_verified` |
| 16 | Compliance results dashboard | Dashboard page (live KPIs) · GET `/api/v1/organizations/{id}/dashboard` · Export CSV/JSON |

---

## Project Structure

```
complicheck__2026/
├── backend/
│   ├── app/
│   │   ├── api/routes/          # auth, organizations, taxonomy, documents, knowledge_base, audit
│   │   ├── integrations/        # ai_adapter (OpenAI/Gemini/builtin), seed_loader, processor_adapter
│   │   ├── orchestrator/        # end-to-end pipeline
│   │   ├── processing/          # PDF/DOCX extraction, OCR, paragraph segmenter, PII redactor
│   │   ├── security/            # JWT auth, RBAC, tenant isolation, rate limiting, upload guard
│   │   └── vectordb/            # hybrid BM25 + dense embeddings + RRF fusion
│   ├── data/
│   │   └── Master_Compliance_Rules_Dataset_v1.1_Validated-v2.xlsx
│   └── tests/                   # 11 test modules plus fixtures
├── frontend/
│   └── src/
│       ├── api/complicheckClient.ts    # 40-endpoint typed API client
│       ├── pages/               # Dashboard, Organizations, Categories, Documents,
│       │                        # Upload, DocumentDetail, ClassificationReview,
│       │                        # ProcessingStatus, ComplianceResults, KnowledgeBase
│       ├── context/AuthContext.jsx
│       └── layouts/MainLayout.jsx
└── start-dev.ps1                # one-command launcher
```

---

## API Documentation

- **Swagger UI**: http://127.0.0.1:8000/docs
- **ReDoc**: http://127.0.0.1:8000/redoc
- **OpenAPI JSON**: `backend/docs/openapi.json`
- **Postman Collection**: `backend/docs/CompliCheck_Backend_Postman_Collection.json`

---

## Optional: Enable Live LLM (OpenAI / Gemini)

Add to `backend/.env`:

```env
COMPLICHECK_OPENAI_API_KEY=sk-...
# or
COMPLICHECK_GEMINI_API_KEY=AIza...
```

Without a key the builtin rule-grounded engine runs automatically (no external calls needed).

---

## Optional: Production Docker + PostgreSQL

```powershell
 # Set POSTGRES_PASSWORD and COMPLICHECK_JWT_SECRET in your shell first.
.\start_docker.ps1
```

Starts FastAPI + PostgreSQL 16 with pgvector. Docker execution has not been verified. Tesseract must be installed separately for local scanned-PDF OCR.
