# Audit Report: Aayush's Additional Cloudinary & Asset Management Task

**Project:** Hirenza (Campus Placement & Career Intelligence Platform)  
**Auditor:** Senior Full-Stack Engineer & QA Lead  
**Audit Date:** October 25, 2026  
**Repository Branch:** `ashish` (Commit: `69778ac`)  
**Status of Aayush's Additional Task:** **INCOMPLETE (Approx. 20% Completed)**

---

## Executive Summary

Aayush's assigned additional task consists of two core user-facing capabilities:
1. **Student Dashboard:** Uploaded resumes must be stored in Cloudinary, and students must be able to view their resume upload history, switch active resumes, and access previously parsed resumes.
2. **Placement-Officer Dashboard:** Officers creating or editing job drives must be able to upload a company logo/image stored in Cloudinary and displayed across job listings and drive details.

### Verification Verdict

| Feature Area | Implementation Status | Evidence / Findings |
| :--- | :---: | :--- |
| **Cloudinary SDK & Config** | **MISSING (0%)** | `cloudinary` is not declared in `requirements.txt` or `package.json`. No configuration variables exist in `config.py` or `.env.example`. Zero Cloudinary code exists across the repository. |
| **Student Resume History (Backend)** | **PARTIAL (60%)** | `GET /api/v1/resumes/my` and `POST /api/v1/resumes/{id}/activate` are implemented and tested, but files are saved locally/`/tmp` rather than Cloudinary. Secure raw file download is missing. |
| **Student Resume History (Frontend)** | **MISSING (0%)** | `ResumeUpload.jsx` only displays the single active resume. No history table, previous version list, active resume toggle button, or download links exist in the UI. |
| **Company Logo Upload (Backend)** | **PARTIAL (25%)** | `JobDrive.company_logo_url` exists in the database model and schemas, but there is NO logo upload endpoint, file validation, or Cloudinary service. |
| **Company Logo Upload (Frontend)** | **PARTIAL (20%)** | `JobManagement.jsx` renders `job.logo` with a hardcoded Unsplash fallback, but the Create/Edit Job modal has NO image upload input, file picker, or preview. |
| **Cloudinary Tests** | **MISSING (0%)** | Zero tests exist for Cloudinary storage or image uploading. |

**Overall Conclusion:** Aayush's additional task is **NOT COMPLETE**. The underlying foundation contains base database fields and metadata endpoints, but the Cloudinary integration, logo upload pipeline, and frontend history UI are completely missing.

---

## 1. Resume History Implementation Status

### A. Backend Architecture & Endpoints

| Endpoint | Status | Implemented In | Test Coverage |
| :--- | :---: | :--- | :--- |
| `POST /api/v1/resumes/upload` | **PARTIAL** | [backend/app/modules/resumes/router.py](file:///Users/ashishdhn/C%20O%20D%20E/Projects/Placera/backend/app/modules/resumes/router.py#L30) | `test_upload_valid_docx`, `test_upload_valid_pdf` in [test_resumes.py](file:///Users/ashishdhn/C%20O%20D%20E/Projects/Placera/backend/tests/test_resumes.py) |
| `GET /api/v1/resumes/my` | **COMPLETE** | [backend/app/modules/resumes/router.py](file:///Users/ashishdhn/C%20O%20D%20E/Projects/Placera/backend/app/modules/resumes/router.py#L58) | `test_student_lists_my_resumes` in [test_resumes.py](file:///Users/ashishdhn/C%20O%20D%20E/Projects/Placera/backend/tests/test_resumes.py) |
| `GET /api/v1/resumes/{id}` | **COMPLETE** | [backend/app/modules/resumes/router.py](file:///Users/ashishdhn/C%20O%20D%20E/Projects/Placera/backend/app/modules/resumes/router.py#L91) | `test_unauthorized_student_cannot_access_other_resume` (403 ownership enforced) |
| `POST /api/v1/resumes/{id}/activate` | **COMPLETE** | [backend/app/modules/resumes/router.py](file:///Users/ashishdhn/C%20O%20D%20E/Projects/Placera/backend/app/modules/resumes/router.py#L122) | `test_set_active_resume` in [test_resumes.py](file:///Users/ashishdhn/C%20O%20D%20E/Projects/Placera/backend/tests/test_resumes.py) |
| `GET /api/v1/resumes/{id}/download` | **MISSING** | *Not implemented* | No test |
| `DELETE /api/v1/resumes/{id}` | **MISSING** | *Not implemented* | No test |

**Key Backend Findings:**
1. **Storage Mechanism:** Resumes are saved directly to local disk path `storage/resumes/{student_id}/{resume_id}.{ext}` or `/tmp` in serverless execution ([service.py:L268-L278](file:///Users/ashishdhn/C%20O%20D%20E/Projects/Placera/backend/app/modules/resumes/service.py#L268-L278)). They are **not uploaded to Cloudinary**.
2. **Metadata & Parsing:** Parsing heuristics, skill extraction (taxonomy of 52+ skills), CGPA detection, education extraction, and ATS health score calculation work as expected and persist to PostgreSQL `resumes` table.
3. **Active Resume Association:** `StudentProfile.active_resume_id` links the student's active resume. `get_resumes_for_student()` annotates each resume with `is_active_resume: bool`.
4. **File Viewing / Download:** There is no endpoint to retrieve the actual raw PDF/DOCX binary or generate a signed Cloudinary view URL.

### B. Frontend Implementation

| View / Component | Status | Code Location | Missing Functionality |
| :--- | :---: | :--- | :--- |
| `ResumeUpload.jsx` | **PARTIAL** | [frontend/src/pages/ResumeUpload.jsx](file:///Users/ashishdhn/C%20O%20D%20E/Projects/Placera/frontend/src/pages/ResumeUpload.jsx) | Only displays the single active resume. No resume history table or past upload list. |
| `StudentDashboard.jsx` | **MISSING** | [frontend/src/pages/StudentDashboard.jsx](file:///Users/ashishdhn/C%20O%20D%20E/Projects/Placera/frontend/src/pages/StudentDashboard.jsx) | Only contains a static quick-link card to `/student/resume-upload`. No history list. |
| `api.students.getMyResumes()` | **COMPLETE** | [frontend/src/services/api.js](file:///Users/ashishdhn/C%20O%20D%20E/Projects/Placera/frontend/src/services/api.js#L398) | Ready for consumption by UI components. |
| `api.students.activateResume()` | **COMPLETE** | [frontend/src/services/api.js](file:///Users/ashishdhn/C%20O%20D%20E/Projects/Placera/frontend/src/services/api.js#L442) | Implemented in API service client, but never invoked by any frontend component. |

**Key Frontend Findings:**
- When a student navigates to `/student/resume-upload`, `loadActiveResume()` calls `api.students.getMyResumes()`, finds the active resume, and displays its parsed skills and ATS score.
- **There is no UI to view other resumes** previously uploaded by the student.
- A student cannot compare previous ATS scores, view historical upload dates, switch their active resume from the UI, or download their uploaded files.

---

## 2. Company Logo / Image Implementation Status

### A. Backend Architecture & Endpoints

| Resource | Status | Implemented In | Notes |
| :--- | :---: | :--- | :--- |
| `JobDrive.company_logo_url` | **COMPLETE** | [backend/app/modules/jobs/models.py](file:///Users/ashishdhn/C%20O%20D%20E/Projects/Placera/backend/app/modules/jobs/models.py#L67) | Database column `String(512)`, nullable. |
| `JobDriveCreate.company_logo_url` | **COMPLETE** | [backend/app/modules/jobs/schemas.py](file:///Users/ashishdhn/C%20O%20D%20E/Projects/Placera/backend/app/modules/jobs/schemas.py#L13) | Accepts logo URL string. |
| `JobDriveUpdate.company_logo_url` | **COMPLETE** | [backend/app/modules/jobs/schemas.py](file:///Users/ashishdhn/C%20O%20D%20E/Projects/Placera/backend/app/modules/jobs/schemas.py#L42) | Accepts updated logo URL string. |
| `POST /api/v1/jobs/logo` (Upload) | **MISSING** | *Not implemented* | No endpoint exists to accept multipart image files (`.png`, `.jpg`, `.svg`). |
| Image Validation & Cleanup | **MISSING** | *Not implemented* | No image MIME type check, size validation, or old asset replacement logic. |

### B. Frontend Implementation

| View / Component | Status | Code Location | Findings |
| :--- | :---: | :--- | :--- |
| Job Table / Grid Logo Render | **PARTIAL** | [JobManagement.jsx:L517, L659](file:///Users/ashishdhn/C%20O%20D%20E/Projects/Placera/frontend/src/pages/JobManagement.jsx#L517) | Renders `<img src={job.logo} alt={job.company} />`. |
| Unsplash Fallback in API Client | **COMPLETE** | [api.js:L545, L565, L577](file:///Users/ashishdhn/C%20O%20D%20E/Projects/Placera/frontend/src/services/api.js#L545) | Hardcoded fallback: `https://images.unsplash.com/photo-1516321318423-f06f85e504b3...`. |
| Create Job Modal Logo Field | **MISSING** | [JobManagement.jsx:L39-L50](file:///Users/ashishdhn/C%20O%20D%20E/Projects/Placera/frontend/src/pages/JobManagement.jsx#L39) | `initialJobForm` does not include a logo field or file upload input. |
| Image Upload / Preview UI | **MISSING** | [JobManagement.jsx](file:///Users/ashishdhn/C%20O%20D%20E/Projects/Placera/frontend/src/pages/JobManagement.jsx) | Zero file input, drag-and-drop, or thumbnail preview for company logos. |

**Key Findings:**
- Placement officers can upload JD PDFs (`/jobs/extract-jd`), but **cannot upload or edit company logos**.
- All newly created jobs receive the fallback Unsplash tech image URL.
- No Cloudinary image transformation or CDN delivery is implemented.

---

## 3. Cloudinary Integration Status

| Requirement | Status | Evidence |
| :--- | :---: | :--- |
| SDK Dependency in `backend/requirements.txt` | **MISSING** | Not present in [requirements.txt](file:///Users/ashishdhn/C%20O%20D%20E/Projects/Placera/backend/requirements.txt). |
| SDK Dependency in `frontend/package.json` | **MISSING** | Not present in [package.json](file:///Users/ashishdhn/C%20O%20D%20E/Projects/Placera/frontend/package.json). |
| Environment Variables in `config.py` | **MISSING** | No `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, or `CLOUDINARY_API_SECRET` in [config.py](file:///Users/ashishdhn/C%20O%20D%20E/Projects/Placera/backend/app/core/config.py). |
| Placeholders in `.env.example` | **MISSING** | Neither [backend/.env.example](file:///Users/ashishdhn/C%20O%20D%20E/Projects/Placera/backend/.env.example) nor [frontend/.env.example](file:///Users/ashishdhn/C%20O%20D%20E/Projects/Placera/frontend/.env.example) mention Cloudinary. |
| Live Credentials in `.env` | **NOT CONFIGURED** | No Cloudinary credentials present in active `.env`. |
| Cloudinary Upload Service | **MISSING** | 0 occurrences of `cloudinary` in the entire codebase. |
| Public ID / Secure URL Schema Fields | **MISSING** | Neither `resumes` nor `job_drives` table has a `cloudinary_public_id` column. |

---

## 4. Security & Ownership Checks

### Resume Security & PII Protection
- **Current Authorization:** `get_resume_by_id()` in [service.py:L379](file:///Users/ashishdhn/C%20O%20D%20E/Projects/Placera/backend/app/modules/resumes/service.py#L379) checks:
  ```python
  if current_user.role != "placement_officer" and resume.student_id != current_user.id:
      raise HTTPException(status_code=403, detail="Access forbidden")
  ```
- **Cloudinary Security Concern:** Resumes contain sensitive student PII (phone number, home address, email, GPA, work history).
  - Resumes **MUST NOT** be uploaded with `resource_type="raw", type="upload"` as public assets.
  - When implementing Cloudinary for resumes, they must be uploaded as `type="authenticated"` or `type="private"`, requiring time-limited signed delivery URLs for download/viewing.

### Company Logo Security
- **Role Guard:** Job management routes are strictly guarded by `require_placement_officer`. Students attempting to modify jobs receive HTTP 403 Forbidden.
- **Image Validation:** Any upcoming logo upload endpoint must validate image magic bytes (PNG, JPEG, WebP, SVG) and enforce a strict size ceiling (e.g. 2MB) to prevent malicious file uploads.

---

## 5. Database & Migration Status

- **Current Migration Head:** `f73a11b02891` ([f73a11b02891_add_admission_number_to_student_profiles.py](file:///Users/ashishdhn/C%20O%20D%20E/Projects/Placera/backend/migrations/versions/f73a11b02891_add_admission_number_to_student_profiles.py)).
- **Database Schema Audit:**
  - `resumes` table contains `storage_key`, `file_name`, `file_size_bytes`, `mime_type`, `sha256_checksum`, `ats_score`, `extracted_skills`, `detected_cgpa`, `detected_education`, and timestamps. It **does not contain Cloudinary asset metadata** (`cloudinary_public_id`, `secure_url`).
  - `job_drives` table contains `company_logo_url: String(512)` (nullable). It **does not contain Cloudinary public ID** (`logo_public_id`).
  - `student_profiles` contains `active_resume_id: UUID` foreign key to `resumes.id`.
- **Migration Requirement:** Adding `cloudinary_public_id` to `resumes` and `job_drives` will require a new forward Alembic migration (`alembic revision --autogenerate -m "add_cloudinary_fields_to_resumes_and_jobs"`).

---

## 6. Vercel Serverless Deployment Impact

1. **Ephemeral File System:**
   - Vercel Serverless Functions have an ephemeral, read-only file system (with a writable `/tmp` directory that is destroyed on container recycling).
   - Currently, resumes written to `/tmp` are lost when serverless instances cold-restart.
   - **Integrating Cloudinary will resolve this serverless limitation**, providing persistent cloud storage for student resumes and company logos.
2. **Payload Size Limit:**
   - Vercel Serverless Functions enforce a maximum request body size of **4.5 MB**.
   - Current resume limit is 5 MB. Uploads between 4.5 MB and 5.0 MB will fail at the Vercel gateway level unless direct frontend-to-Cloudinary signed upload is utilized, or the ceiling is adjusted to 4.5 MB.
3. **Cold Start & Latency:**
   - Cloudinary upload via backend streaming adds an outbound network hop during request execution. The Vercel function timeout should be at least 15–30 seconds.

---

## 7. Actual Test Results

Checks executed against the active repository on October 25, 2026:

### A. Targeted Resume & Job Tests
- **Command:** `./.venv/bin/pytest tests/test_resumes.py tests/test_jobs.py -q`
- **Result:** `16 passed, 2 warnings in 0.49s` (Exit Code 0)
- **Verified Working:** DOCX/PDF upload, magic byte rejection, 5MB ceiling rejection, `resumes/my` listing, student ownership 403, active resume activation, job creation, job listing, job updating, and officer RBAC.

### B. Full Backend Test Suite
- **Command:** `./.venv/bin/pytest -q`
- **Result:** `167 passed, 23 warnings in 16.79s` (Exit Code 0)
- **Verified Working:** Entire backend test suite passes with zero failures.

### C. Frontend Linting & Production Build
- **Command:** `npm run lint && npm run build`
- **Lint Result:** `0 errors, 0 warnings` (Exit Code 0)
- **Build Result:** `✓ built in 313ms` (Exit Code 0)

---

## 8. Prioritized List of Incomplete Items

| Priority | Task ID | Task Description | Scope |
| :---: | :---: | :--- | :---: |
| **P0 (Critical)** | **CLD-1** | Add `cloudinary>=1.41.0` to `backend/requirements.txt` and declare `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` in `config.py` and `.env.example`. | Backend Config |
| **P0 (Critical)** | **CLD-2** | Implement `CloudinaryService` (`app/core/cloudinary.py`) with authenticated raw upload for resumes and optimized image upload for company logos. | Backend Service |
| **P1 (High)** | **RES-1** | Build **Resume Upload History UI** in [ResumeUpload.jsx](file:///Users/ashishdhn/C%20O%20D%20E/Projects/Placera/frontend/src/pages/ResumeUpload.jsx) or [StudentDashboard.jsx](file:///Users/ashishdhn/C%20O%20D%20E/Projects/Placera/frontend/src/pages/StudentDashboard.jsx) displaying all uploaded resumes, upload dates, ATS scores, active status badge, and a "Set as Active" action button. | Frontend UI |
| **P1 (High)** | **RES-2** | Update `ResumeService.create_resume_upload()` to upload file buffer to Cloudinary (`resource_type="raw"`, `type="authenticated"`), storing the secure URL and public ID. | Backend Service |
| **P1 (High)** | **JOB-1** | Add company logo image upload endpoint `POST /api/v1/jobs/logo` (restricted to placement officers) that validates image MIME types, uploads to Cloudinary, and returns the image URL. | Backend Endpoint |
| **P1 (High)** | **JOB-2** | Add company logo image upload input with thumbnail preview to the Create / Edit Job modal in [JobManagement.jsx](file:///Users/ashishdhn/C%20O%20D%20E/Projects/Placera/frontend/src/pages/JobManagement.jsx). | Frontend UI |
| **P2 (Medium)** | **RES-3** | Add `GET /api/v1/resumes/{id}/download` endpoint providing a signed, time-limited Cloudinary URL for students and placement officers to view/download original resumes. | Backend Endpoint |
| **P2 (Medium)** | **DB-1** | Create an Alembic migration adding `cloudinary_public_id` to `resumes` and `job_drives`. | Database Migration |
| **P2 (Medium)** | **TST-1** | Add automated tests with mocked Cloudinary SDK calls for resume upload, history listing, active switching, and company logo upload. | Testing |

---

## 9. Conclusion

Aayush's additional task is **INCOMPLETE**.

- **What is already present:** The database schema has `company_logo_url` and `active_resume_id`. The backend already possesses metadata endpoints `GET /api/v1/resumes/my` and `POST /api/v1/resumes/{id}/activate`, and the frontend API service has the corresponding client methods.
- **What is missing:**
  1. Cloudinary is completely unconfigured (no dependency, no environment variables, no service layer).
  2. The student dashboard lacks any resume history UI table or active resume switcher.
  3. The placement officer dashboard lacks any company logo upload input or preview in the job creation modal.
  4. Resumes remain stored locally/ephemerally rather than in persistent cloud storage.

Do not claim this feature is complete or functional until the items in Section 8 are implemented, migrated, and verified.
