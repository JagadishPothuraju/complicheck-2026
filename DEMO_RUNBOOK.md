# CompliCheck — Meeting Demo Runbook

## Servers (already running for this session)

| Service | URL |
|---|---|
| Frontend | http://127.0.0.1:5173 |
| Backend API | http://127.0.0.1:8000 |
| Swagger docs | http://127.0.0.1:8000/docs |

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Org user (main walkthrough) | demo@complicheck.test | MeetUser123! |
| Admin (user management, audit logs) | meet.admin@complicheck.test | MeetAdmin123! |

Demo organization: **Meet Demo NBFC** (category NBFC, subcategory NBFC-ICC, domains GOV / CMP / AUD / KYC / ITC).

## 10-minute walkthrough

1. **Login** with the org user. Land on the dashboard.
2. **Organizations** — show registration form with industry category picker and category-specific compliance domains (outcome 1, 2, 11).
3. **Categories / Upload page** — show the cascading Category → Domain → Group → Document Type dropdown with the Generic option (outcome 3, 4, 5).
4. **Upload sample 1 (structured)** — mode STRUCTURED, pick the IT/cyber or governance group and a document type, attach `demo\structured_governance.pdf` (outcome 6, 8, 9).
5. **Upload sample 2 (generic)** — mode GENERIC, attach `demo\generic_cyber_privacy.pdf`; watch AI classification return a suggested domain with confidence (outcome 7).
6. **Classification Review** — confirm the AI suggestion for the generic document (outcome 7).
7. **Processing Status** — show extraction and segmentation progress with paragraph and page counts (outcome 8, 9).
8. **Document Detail** — show metadata, domain tags, SHA-256, paragraph list with page numbers and heading context (outcome 6, 9, 11).
9. **Evaluate** from the document detail page; then open **Compliance Results** — show COMPLIANT / NON_COMPLIANT / INSUFFICIENT_EVIDENCE findings with Rule IDs, regulatory references and evidence quotes (outcome 12–15).
10. **Knowledge Base** — 36 regulatory sources and the seeded rule catalogue (outcome 10, 12). Finish on **Dashboard** with live KPIs and CSV/JSON export (outcome 16).

## Notes

- No AI key is configured: the built-in rule-grounded engine runs, so classification and evaluation work offline.
- The uploads in steps 4 and 5 are performed live in the UI so the audience sees the real flow.
- If a fresh start is ever needed: `backend\start.ps1` (or `.venv\Scripts\python.exe run.py`) plus `frontend\npm run dev`, or `.\start-dev.ps1` from the repo root.
