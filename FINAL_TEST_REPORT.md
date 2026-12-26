# Final validation report — 26 December 2026

Status: corrected candidate; offline gates all green, live browser demonstration still pending.

- Original backend suite: 44 passed, 0 failed (11.20 s). No original test assertions changed.
- SQLite migration upgrade and Alembic schema comparison: passed; no new upgrade operations detected.
- API handover regenerated from live OpenAPI; original endpoint parity test passed.
- Validated v1.1 dataset configured; OCR Python dependencies added.
- Frontend production build: PASSED on the host (vite 8.4.4, 38 modules, dist emitted, exit 0 — see frontend-build-output.txt), built against the already-installed node_modules from the Desktop runtime copy. `npm ci` from a clean network is still the supported install route on a fresh machine.
- Candidate copy verified byte-identical to the Desktop runtime copy across backend/app, backend/tests, frontend/src and seed data; differences are only the candidate's newer migrations 0002/0003, regenerated OpenAPI/client files, and runtime files (venv, DB, storage, caches) deliberately excluded.
- Live external AI, Docker/PostgreSQL and Windows launch scripts not executed. Offline rule-grounded evaluation is distinct from live AI. OCR requires Tesseract installed on the host.
- Synthetic PDF samples included; no guarantee of specific findings. Existing tests cover structured/generic text uploads and PDF processing separately.
- Removed actual environment files, duplicate unused components and generated runtime files. Templates retained. Rotate any previously exposed credentials.

## Remaining acceptance gates
Start both servers and demonstrate all 16 outcomes in SUBMISSION_README.md, including both sample PDF uploads, all three compliance statuses and the dashboard. Verify live AI only if configured with a valid key. Do not represent this candidate as fully browser-tested.
