# Hirenza — Vercel Deployment & Production Operations Guide

This guide provides end-to-end instructions for deploying **Hirenza** to [Vercel](https://vercel.com) as two decoupled, independently scalable projects:
1. **Backend Project**: FastAPI Python Serverless Application
2. **Frontend Project**: React 19 + Vite + Tailwind CSS Single-Page Application (SPA)

---

## 🏗️ Architecture Overview

```text
┌────────────────────────────┐         ┌──────────────────────────────┐
│     Hirenza Frontend       │         │       Hirenza Backend        │
│  (Vercel SPA: React 19)    │ ──────> │  (Vercel Serverless: FastAPI)│
│  https://hirenza.vercel.app│  HTTPS  │  https://hirenza-api.vercel  │
└────────────────────────────┘         └──────────────┬───────────────┘
               │                                      │
               │                                      ├──────> Neon PostgreSQL (Serverless)
               │                                      ├──────> Resend SMTP (Email Delivery)
               └──────────────────────────────────────┴──────> Google Identity Services (OAuth)
```

---

## Pre-Deployment Prerequisites

1. **Vercel Account**: [https://vercel.com](https://vercel.com)
2. **Neon PostgreSQL Database**: Connection string with SSL enabled
3. **Resend Account** (Optional for email): API key with sending access
4. **Google Cloud Console Project** (Optional for Google login): OAuth 2.0 Web Client ID

---

## Step A — Database Migrations (Run Before Backend Deployment)

> [!IMPORTANT]
> Never run migrations inside serverless functions during request execution. Run migrations from your local terminal or CI/CD runner prior to deploying code that references new schema changes.

1. Ensure your local virtual environment is active:
   ```bash
   cd backend
   source .venv/bin/activate
   ```
2. Set your Neon production database connection string in `backend/.env`:
   ```bash
   DATABASE_URL="postgresql+psycopg://<user>:<password>@<neon-host>/neondb?sslmode=require"
   ```
3. Run Alembic upgrade to verify the database is at head:
   ```bash
   alembic upgrade head
   ```
   *Current migration head is `a8d7e6f54321` (`add_cloudinary_fields_to_resumes_and_job_drives`).*

---

## Step B — Deploy Backend Project on Vercel

1. Log in to the [Vercel Dashboard](https://vercel.com/dashboard) and click **Add New... > Project**.
2. Import your GitHub repository (`Placera` or `Hirenza`).
3. Configure the Project Settings:
   - **Project Name**: `hirenza-api` (or your chosen name)
   - **Framework Preset**: **Other**
   - **Root Directory**: Click *Edit* and select **`backend`**
4. Configure **Environment Variables** in Vercel:

| Variable Name | Environment | Value Description | Secret? |
| :--- | :--- | :--- | :---: |
| `PROJECT_NAME` | All | `Hirenza API` | No |
| `API_V1_STR` | All | `/api/v1` | No |
| `APP_ENV` | Production | `production` | No |
| `DEBUG` | Production | `False` | No |
| `PORT` | All | `8000` | No |
| `SECRET_KEY` | Production | `64+ char random hex string` (`openssl rand -hex 32`) | **YES** |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | All | `10080` (7 days) | No |
| `DATABASE_URL` | Production | Neon pooled connection string with `sslmode=require` | **YES** |
| `DB_POOL_PRE_PING` | All | `True` | No |
| `DB_POOL_SIZE` | All | `5` | No |
| `DB_MAX_OVERFLOW` | All | `10` | No |
| `DB_POOL_RECYCLE` | All | `3600` | No |
| `CORS_ORIGINS` | Production | `["https://hirenza.vercel.app", "http://localhost:5173"]` *(update with frontend URL)* | No |
| `FRONTEND_URL` | Production | `https://hirenza.vercel.app` *(update with frontend URL)* | No |
| `SMTP_HOST` | Production | `smtp.resend.com` | No |
| `SMTP_PORT` | Production | `587` | No |
| `SMTP_USERNAME` | Production | `resend` | No |
| `SMTP_PASSWORD` | Production | Live Resend API key (`re_...`) | **YES** |
| `SMTP_FROM_EMAIL` | Production | `Hirenza Security <noreply@yourdomain.edu>` | No |
| `SMTP_USE_TLS` | Production | `True` | No |
| `GOOGLE_CLIENT_ID` | Production | Google Cloud OAuth Client ID | No |
| `CLOUDINARY_CLOUD_NAME` | Production | Cloudinary cloud name for media asset storage | No |
| `CLOUDINARY_API_KEY` | Production | Cloudinary API key | No |
| `CLOUDINARY_API_SECRET` | Production | Cloudinary API secret (required for signed resume URLs) | **YES** |

5. Click **Deploy**.
6. When deployment finishes, note the assigned deployment URL:
   `https://hirenza-api.vercel.app`

---

## Step C — Verify Backend Deployment

Run these validation requests against your deployed backend:

1. **Root Welcome & Status**:
   ```bash
   curl -s https://<your-backend-project>.vercel.app/
   # Expected JSON: {"message": "Welcome to Hirenza Backend API", ...}
   ```
2. **Liveness Probe**:
   ```bash
   curl -s https://<your-backend-project>.vercel.app/health
   # Expected JSON: {"status": "healthy", ...}
   ```
3. **Database Readiness Probe**:
   ```bash
   curl -s https://<your-backend-project>.vercel.app/ready
   # Expected JSON: {"status": "ready", "database": "connected", ...}
   ```
4. **Interactive OpenAPI Docs**:
   Open `https://<your-backend-project>.vercel.app/api/v1/docs` in your browser to verify Swagger UI.

---

## Step D — Deploy Frontend Project on Vercel

1. In the Vercel Dashboard, click **Add New... > Project**.
2. Select the same GitHub repository.
3. Configure the Project Settings:
   - **Project Name**: `hirenza`
   - **Framework Preset**: **Vite**
   - **Root Directory**: Click *Edit* and select **`frontend`**
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Configure **Environment Variables** in Vercel:

| Variable Name | Environment | Value Description | Public? |
| :--- | :--- | :--- | :---: |
| `VITE_API_BASE_URL` | Production | `https://<your-backend-project>.vercel.app/api/v1` | Public |
| `VITE_APP_NAME` | All | `Hirenza` | Public |
| `VITE_APP_ENV` | Production | `production` | Public |
| `VITE_GOOGLE_CLIENT_ID` | Production | Same Google Cloud OAuth Client ID as backend | Public |

> [!WARNING]
> Vite embeds all `VITE_` variables into static client JS bundles at build time. Never place private secrets (database passwords, JWT secrets, SMTP credentials) in frontend environment settings.

5. Click **Deploy**.
6. Note the deployed frontend URL:
   `https://hirenza.vercel.app`

---

## Step E — Final Origin Binding & Account Linking Safeguards

Once you have both deployed URLs:

1. **Update Backend CORS & Frontend URL**:
   - Go to Backend Project in Vercel > **Settings > Environment Variables**.
   - Update `CORS_ORIGINS`:
     ```json
     ["https://hirenza.vercel.app", "http://localhost:5173"]
     ```
   - Update `FRONTEND_URL`:
     ```text
     https://hirenza.vercel.app
     ```
   - Trigger a redeployment of the backend for environment variables to take effect.

2. **Update Google Cloud Console**:
   - Navigate to [Google Cloud Console > Credentials](https://console.cloud.google.com/apis/credentials).
   - Edit your Web Client ID.
   - Under **Authorized JavaScript origins**, add:
     - `https://hirenza.vercel.app`
     - `http://localhost:5173`
   - Save changes.

---

## Step F — End-to-End Staging Smoke Test Checklist

Test the following user flows on the deployed frontend:

- [ ] **Student Registration**: Register with admission number `2024BTCS001`. Confirm redirect to dashboard.
- [ ] **Malformed Admission Rejection**: Attempt registering with `INVALID123`. Verify rejection with HTTP 422.
- [ ] **Email & Password Login**: Log in with student credentials. Verify JWT token stored and session activated.
- [ ] **Resume Upload & Parsing**: Upload a sample PDF resume (<5MB). Confirm Cloudinary upload, extracted skills, ATS score, and education appear.
- [ ] **Resume Version History**: View resume history table in student dashboard. Verify active indicator, secure download URL generation, and active resume toggling.
- [ ] **Placement Drives & Company Logo**: Post or edit a campus recruitment drive with a custom company logo (<2MB). Confirm Cloudinary image preview and thumbnail display across table and grid views.
- [ ] **Job Application**: Apply to a drive. Verify application state updates and notifications trigger.
- [ ] **Skill Gap Analysis**: View the gap diagnostics matrix and recommended actions.
- [ ] **Learning Roadmap**: Toggle topic checkboxes on `/roadmap`. Confirm progress updates and persists on reload.
- [ ] **Interview Practice**: Submit answer to interview question. Confirm heuristic rubric feedback and attempt saved.
- [ ] **Placement Officer Portal**: Log in as placement officer. Access `/placement/rankings` and view candidates. Confirm students receive 403.
- [ ] **SPA Route Refresh**: Navigate to deep routes (`/dashboard`, `/roadmap`, `/student/resume-upload`) and hard refresh (Ctrl+F5 / Cmd+Shift+R). Verify page reloads cleanly without 404.
- [ ] **Forgot Password**: Request reset link on `/forgot-password`. Confirm generic enumeration-safe response.

---

## Step G — Preview vs Production Environments

Vercel provides separate environments:
- **Production**: Applied to pushes and merges to the `main` branch.
- **Preview**: Applied to pull requests and feature branches.
- **Development**: Applied during local `vercel dev` execution.

If deploying preview environments:
- Ensure backend `CORS_ORIGINS` includes wildcard or preview branch domains if testing preview frontends.
- Note that changes to `VITE_` variables require a **new build/deployment** to take effect because Vite bundles them statically into client assets.
