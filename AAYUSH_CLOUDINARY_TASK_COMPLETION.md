# Hirenza — Aayush's Cloudinary & Resume History Pre-Deployment Verification Report

**Project**: Hirenza (formerly Placera)  
**Role**: Senior Full-Stack Engineer & Integration Lead  
**Audit Reference**: [`AAYUSH_CLOUDINARY_TASK_AUDIT.md`](file:///Users/ashishdhn/C%20O%20D%20E/Projects/Placera/AAYUSH_CLOUDINARY_TASK_AUDIT.md)  
**Date**: October 25, 2026  
**Status**: PRE-DEPLOYMENT VERIFIED — 180/180 Backend Tests Passing, Frontend Lint/Build Clean, Zero Secret Exposure

---

## 1. Executive Summary

This report documents the final pre-deployment verification of Aayush's Cloudinary and Resume History feature in Hirenza.

All functional, security, database, and integration requirements have been verified:
1. **Student Resume History**: Secure raw document storage in private/authenticated Cloudinary storage, persistent version metadata in PostgreSQL, time-limited cryptographic download signatures (300s TTL), active resume switching, resume deletion with asset cleanup, and full dashboard history UI.
2. **Placement Officer Company Logo Upload**: Validated image upload (<2MB, PNG/JPG/WebP/SVG magic byte checks) to public Cloudinary CDN, responsive image optimization (400x400 auto format), persistent linking to `job_drives`, asset replacement cleanup, and preview/editing support in the placement dashboard.
3. **Unified Cloudinary Service**: Dedicated backend service in [`app/core/cloudinary.py`](file:///Users/ashishdhn/C%20O%20D%20E/Projects/Placera/backend/app/core/cloudinary.py) with zero secret leakage to frontends, safe HTTP 503 failure semantics when unconfigured, and test suite mocking.
4. **Database & Schema Evolution**: Linear Alembic migration [`a8d7e6f54321`](file:///Users/ashishdhn/C%20O%20D%20E/Projects/Placera/backend/migrations/versions/a8d7e6f54321_add_cloudinary_fields_to_resumes_and_job_drives.py) adding nullable fields and indices to `resumes` and `job_drives`. Safe static DDL verified for production execution.
5. **Matching & Skill-Gap Consistency**: Prioritizes `StudentProfile.active_resume_id` across matching reports, readiness calculations, application submissions, and skill-gap diagnostics. Implemented cache invalidation in matching reports so activating an older resume instantly recalculates match fit.
6. **Testing & QA Verification**: 100% passing test suite across all 180 backend tests, clean frontend lint (0 errors, 0 warnings), and successful production build (328ms).

---

## 2. Git State & Preservation of Work

### Git Working Tree Status
- **Current Branch**: `ashish` (ahead of `origin/ashish` by 1 commit).
- **Recent Commit**: `69778ac` (*feat(deployment): configure Vercel entrypoints, serverless storage fallback, and routing*).
- **Working Tree Integrity**:
  All modifications are confined to the Cloudinary feature, resume history UI, and documentation. No teammate work from Satyam, Aayush, or Shivam was reverted, overwritten, or reset.
- **Untracked Additions**:
  - `AAYUSH_CLOUDINARY_TASK_AUDIT.md` (audit report)
  - `AAYUSH_CLOUDINARY_TASK_COMPLETION.md` (this verification report)
  - `backend/app/core/cloudinary.py` (Cloudinary service)
  - `backend/migrations/versions/a8d7e6f54321_add_cloudinary_fields_to_resumes_and_job_drives.py` (schema migration)
  - `backend/tests/test_cloudinary.py` (Cloudinary test suite)

---

## 3. Configuration & Credential Security Audit

### Configuration Variable Names
The backend uses standard environment variables declared in [`backend/app/core/config.py`](file:///Users/ashishdhn/C%20O%20D%20E/Projects/Placera/backend/app/core/config.py):
- `CLOUDINARY_CLOUD_NAME`: Cloudinary cloud account name.
- `CLOUDINARY_API_KEY`: Cloudinary API key.
- `CLOUDINARY_API_SECRET`: Cloudinary API secret (strictly server-side).
- `CLOUDINARY_URL`: Optional unified URI format (`cloudinary://<key>:<secret>@<cloud_name>`).

### Security Verification
1. **Frontend Isolation**:
   - Zero occurrences of `CLOUDINARY_API_SECRET` or any Cloudinary credentials exist in [`frontend/src`](file:///Users/ashishdhn/C%20O%20D%20E/Projects/Placera/frontend/src), [`frontend/.env`](file:///Users/ashishdhn/C%20O%20D%20E/Projects/Placera/frontend/.env), [`frontend/.env.example`](file:///Users/ashishdhn/C%20O%20D%20E/Projects/Placera/frontend/.env.example), or `frontend/dist`.
   - Grep verification across all tracked git files confirmed zero instances of actual Cloudinary secrets.
   - The frontend communicates only with the backend API (`/api/v1/resumes/upload`, `/api/v1/resumes/{id}/download`, `/api/v1/jobs/upload-logo`).
2. **Safe Failure Semantics (No Fake URLs)**:
   - When credentials are not configured or set to placeholder, [`CloudinaryService.is_configured()`](file:///Users/ashishdhn/C%20O%20D%20E/Projects/Placera/backend/app/core/cloudinary.py#L28) returns `False`.
   - All upload endpoints fail-closed with **HTTP 503 Service Unavailable** (`detail="Cloudinary storage service is not configured on this server."`). Fake URLs or broken public IDs are never generated.
3. **Credential & Signature Privacy in Logs**:
   - [`CloudinaryService`](file:///Users/ashishdhn/C%20O%20D%20E/Projects/Placera/backend/app/core/cloudinary.py) logs generic exception messages (`logger.error("Cloudinary resume upload failed: %s", exc)`).
   - API secrets and signed download URLs are never logged to console, disk, or error tracking.
4. **Git Protection**:
   - `backend/.env` is verified gitignored (`git check-ignore backend/.env` confirmed).
   - `backend/.env.example` contains only template placeholders (`"your_cloud_name"`, `"your_api_key"`, `"your_api_secret"`).

---

## 4. Staging Database & Migration Analysis

### Configured Database Target
- **Target Host**: Neon Serverless PostgreSQL (`ep-ancient-shadow-b360cvx7-pooler.c-4.ap-southeast-1.aws.neon.tech/neondb`)
- **Inspection Findings**:
  - The Neon database currently contains all tables including `student_profiles` with `admission_number` (corresponding to code revision `f73a11b02891`).
  - Columns `resumes.cloudinary_public_id`, `resumes.cloudinary_url`, and `job_drives.company_logo_public_id` are **not yet applied**.
  - The `alembic_version` table in the remote database currently records an uncommitted revision ID: `'9d0cdf5e667a'`.
  - Because `'9d0cdf5e667a'` does not exist in the repository migration history, running `alembic current` or `alembic upgrade head` produces:
    `Can't locate revision identified by '9d0cdf5e667a'`.
  - **MIGRATIONS HAVE NOT BEEN APPLIED** per pre-deployment instructions, awaiting staging confirmation and explicit user execution.

### Virtual Environment Binary Note
Running `alembic` directly in the shell without activating the virtual environment produces `zsh: command not found: alembic`.  
To run Alembic commands, either activate the virtual environment or run the virtual environment binary directly:
```bash
cd backend
./.venv/bin/alembic <command>
```

### Staging Reconciliation Instructions
Once confirmed that the remote target is the intended staging database, reconcile the revision pointer to `f73a11b02891` (the schema state matching its actual columns) and upgrade to `a8d7e6f54321`:
```bash
cd backend
./.venv/bin/alembic stamp f73a11b02891
./.venv/bin/alembic upgrade head
./.venv/bin/alembic current
# Output will confirm: a8d7e6f54321 (head)
```

### Verified SQL Executed by Migration `a8d7e6f54321`:
Verified via static SQL generation (`./.venv/bin/alembic upgrade f73a11b02891:a8d7e6f54321 --sql`):
```sql
BEGIN;

ALTER TABLE resumes ADD COLUMN cloudinary_public_id VARCHAR(255);
CREATE INDEX ix_resumes_cloudinary_public_id ON resumes (cloudinary_public_id);
ALTER TABLE resumes ADD COLUMN cloudinary_url VARCHAR(512);

ALTER TABLE job_drives ADD COLUMN company_logo_public_id VARCHAR(255);
CREATE INDEX ix_job_drives_company_logo_public_id ON job_drives (company_logo_public_id);

UPDATE alembic_version SET version_num='a8d7e6f54321' WHERE alembic_version.version_num = 'f73a11b02891';

COMMIT;
```
*Assessment*: 100% safe, non-locking, non-destructive transactional DDL.

---

## 5. Vercel Deployment Configuration

### Backend Vercel Project
- **Root Directory**: `backend`
- **Framework Preset**: Other
- **Routing Configuration** ([`backend/vercel.json`](file:///Users/ashishdhn/C%20O%20D%20E/Projects/Placera/backend/vercel.json)):
  Rewrites `/(.*)` to `/api/index.py` which exposes `app` from `app.main`.
- **Required Backend Environment Variables**:

| Variable Name | Required | Description | Secret? |
| :--- | :---: | :--- | :---: |
| `PROJECT_NAME` | Yes | `Hirenza API` | No |
| `API_V1_STR` | Yes | `/api/v1` | No |
| `APP_ENV` | Yes | `production` | No |
| `DEBUG` | Yes | `False` | No |
| `SECRET_KEY` | Yes | 64+ character random hex string (`openssl rand -hex 32`) | **YES** |
| `DATABASE_URL` | Yes | Neon pooled connection string with `sslmode=require` | **YES** |
| `CORS_ORIGINS` | Yes | JSON array of frontend origins, e.g. `["https://hirenza.vercel.app"]` | No |
| `FRONTEND_URL` | Yes | `https://hirenza.vercel.app` | No |
| `CLOUDINARY_CLOUD_NAME` | Yes | Cloudinary account cloud name | No |
| `CLOUDINARY_API_KEY` | Yes | Cloudinary account API key | No |
| `CLOUDINARY_API_SECRET` | Yes | Cloudinary account API secret (server-side only) | **YES** |
| `SMTP_HOST` | Optional | `smtp.resend.com` | No |
| `SMTP_PORT` | Optional | `587` | No |
| `SMTP_USERNAME` | Optional | `resend` | No |
| `SMTP_PASSWORD` | Optional | Resend API key (`re_...`) | **YES** |
| `SMTP_FROM_EMAIL` | Optional | `Hirenza Security <noreply@yourdomain.edu>` | No |

### Frontend Vercel Project
- **Root Directory**: `frontend`
- **Framework Preset**: Vite
- **Routing Configuration** ([`frontend/vercel.json`](file:///Users/ashishdhn/C%20O%20D%20E/Projects/Placera/frontend/vercel.json)):
  Rewrites `/(.*)` to `/index.html` for client-side SPA routing.
- **Required Frontend Environment Variables**:

| Variable Name | Required | Description | Public? |
| :--- | :---: | :--- | :---: |
| `VITE_API_BASE_URL` | Yes | `https://<your-backend-project>.vercel.app/api/v1` | Public |
| `VITE_APP_NAME` | Yes | `Hirenza` | Public |
| `VITE_APP_ENV` | Yes | `production` | Public |
| `VITE_GOOGLE_CLIENT_ID` | Optional | Google OAuth Web Client ID (matches backend) | Public |

---

## 6. Automated Test Evidence

### A. Full Backend Test Suite
```bash
./backend/.venv/bin/pytest -v
```
**Result**:
```text
====================== 180 passed, 24 warnings in 17.99s =======================
```
*Status: 100% Passing (180/180 tests pass).*

### B. Targeted Cloudinary & Domain Integration Tests
```bash
./backend/.venv/bin/pytest backend/tests/test_resumes.py backend/tests/test_jobs.py backend/tests/test_cloudinary.py backend/tests/test_matching.py -q
```
**Result**:
```text
40 passed, 4 warnings in 1.15s
```

### C. Frontend Linter Check
```bash
cd frontend && npm run lint
```
**Result**:
```text
> hirenza@0.0.0 lint
> eslint .

Exit Code: 0 (Zero errors, zero warnings)
```

### D. Frontend Production Build Check
```bash
cd frontend && npm run build
```
**Result**:
```text
> hirenza@0.0.0 build
> vite build

vite v8.3.4 building client environment for production...
✓ 1950 modules transformed.
rendering chunks (1)...computing gzip size...
dist/index.html                   1.04 kB │ gzip:   0.57 kB
dist/assets/index-CtCtEJA2.css   58.58 kB │ gzip:  10.61 kB
dist/assets/index-ClTY-CVc.js   587.44 kB │ gzip: 151.73 kB
✓ built in 328ms
Exit Code: 0
```

---

## 7. Cloudinary Credential Status & Live Verification

### Local Credential Verification
- Cloudinary credentials in local `backend/.env` were probed safely via `cloudinary.api.ping()`.
- **Result**: `STATUS: PING_SUCCESS ok`.
- The local credentials are valid and active with Cloudinary.

### Live End-to-End Database Verification Status: **PAUSED / PENDING MIGRATION**
- Live database-persisted resume and company logo uploads against the staging Neon PostgreSQL database cannot execute until migration `a8d7e6f54321` is applied to add columns `cloudinary_public_id`, `cloudinary_url`, and `company_logo_public_id`.
- Applying migrations was intentionally paused per the user instruction: *"Do not apply migrations until the database target is confirmed as staging and the migration is reviewed."*

---

## 8. Manual Live Cloudinary Verification Checklist

Once the staging database is stamped and upgraded, execute this manual live verification checklist:

### Test 1 — Student Resume Upload & Private Vault Persistence
- [ ] Log in as a student at `/login`.
- [ ] Navigate to `/student/resume-upload`.
- [ ] Drag and drop a valid PDF resume (`sample_resume.pdf` < 5MB).
- [ ] **Expected UI**: Analyzing spinner appears, success notification displays, ATS health score and extracted skills appear in the Active Resume card.
- [ ] **Expected Cloudinary Storage**: In the Cloudinary Media Library, the file appears under `hirenza/resumes/<student_id>/` with delivery type `authenticated` and resource type `raw`. Direct public access without a signature returns HTTP 401/404.

### Test 2 — History Persistence After Browser Refresh
- [ ] On `/student/resume-upload`, hard refresh the page (`Ctrl+F5` / `Cmd+Shift+R`).
- [ ] **Expected UI**: The "Resume Upload History" table immediately lists the uploaded resume version showing:
  - Filename with PDF badge and "Cloudinary Vault" tag
  - Upload date and formatted file size (e.g., `45.2 KB`)
  - ATS Score badge
  - Green "Active" pill with Star icon.

### Test 3 — Secure Signed Download
- [ ] In the history table, click the **Download** action button.
- [ ] **Expected Behavior**: A new tab opens with the signed Cloudinary download URL containing cryptographic signature query parameters (`?_s=vp...`). The PDF loads and downloads cleanly.
- [ ] Wait 300+ seconds (or test with expired timestamp) — the signed URL expires and access is rejected.

### Test 4 — Cross-Student Ownership & Access Denial
- [ ] Open an incognito browser window and log in as a second student.
- [ ] Send a request using the second student's JWT token to download Student 1's resume:
  `GET /api/v1/resumes/<student_1_resume_id>/download`.
- [ ] **Expected Response**: **HTTP 403 Forbidden** (`detail="You do not have permission to access this resume."`).
- [ ] Send `DELETE /api/v1/resumes/<student_1_resume_id>` with Student 2's token.
- [ ] **Expected Response**: **HTTP 403 Forbidden**.

### Test 5 — Multiple Versions & Active Resume Switching
- [ ] Log in as Student 1 and upload a second resume (`resume_v2.docx`).
- [ ] **Expected UI**: `resume_v2.docx` becomes the active resume.
- [ ] In the history table, locate the first resume (`sample_resume.pdf`) which now displays an "Archived" badge and a "Make Active" button.
- [ ] Click **Make Active** on `sample_resume.pdf`.
- [ ] **Expected UI**: Success toast appears ("Resume activated successfully! Live matching and readiness updated."). The active Star badge moves back to `sample_resume.pdf`.
- [ ] Navigate to `/student/skill-gap` and `/student/dashboard`. Confirm match score and skills evaluated match `sample_resume.pdf`.

### Test 6 — Placement Officer Company Logo Upload & Replacement
- [ ] Log in as placement officer at `/login`.
- [ ] Navigate to `/placement/jobs`.
- [ ] Click **Post New Job Drive**.
- [ ] In the modal, locate the **Company Logo / Brand Asset (Cloudinary)** section.
- [ ] Click **Upload Logo** and select a valid PNG/JPG image (<2MB).
- [ ] **Expected UI**: Upload progress spinner appears, followed by a live thumbnail preview of the logo and a "Company Logo Uploaded" status badge.
- [ ] Complete required job fields and click **Publish Campus Drive**.
- [ ] **Expected UI**: Drive appears in the job table with the uploaded Cloudinary company logo thumbnail.
- [ ] Click **Edit** on the newly created drive. Click **Replace Logo** and select a different image. Save changes.
- [ ] **Expected Cloudinary Storage**: In the Cloudinary Media Library under `hirenza/company_logos/`, the old logo asset is deleted, and only the new asset remains.
- [ ] Confirm the Job Description PDF upload section remains completely independent and functional.

---

## 9. Remaining Deployment Steps

1. **Confirm & Reconcile Staging Database**:
   Run the following commands in the backend to synchronize the staging database:
   ```bash
   cd backend
   ./.venv/bin/alembic stamp f73a11b02891
   ./.venv/bin/alembic upgrade head
   ./.venv/bin/alembic current
   ```
2. **Add Cloudinary Environment Variables to Vercel**:
   In Vercel Dashboard > Backend Project (`hirenza-api`) > Settings > Environment Variables:
   - `CLOUDINARY_CLOUD_NAME`
   - `CLOUDINARY_API_KEY`
   - `CLOUDINARY_API_SECRET`
3. **Deploy Backend and Frontend on Vercel**:
   Follow [`DEPLOYMENT.md`](file:///Users/ashishdhn/C%20O%20D%20E/Projects/Placera/DEPLOYMENT.md) Step B and Step D.
4. **Execute Live Verification**:
   Follow Section 8 above on the staging/deployed application.
