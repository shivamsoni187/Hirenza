"""Resume domain service implementing secure file validation, text extraction,
parsing heuristics, and database persistence.
"""

from decimal import Decimal
import hashlib
import io
from pathlib import Path
import re
from typing import Any, Dict, List, Optional, Tuple
import uuid
import docx
from fastapi import HTTPException, UploadFile, status
import pypdf
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.core.cloudinary import CloudinaryService
from app.core.config import settings
from app.modules.notifications.service import NotificationService
from app.modules.resumes.models import Resume
from app.modules.users.models import StudentProfile, User

# Maximum allowable file size: 5 MB
MAX_RESUME_FILE_SIZE = 5 * 1024 * 1024

# Base private storage directory with serverless fallback
def get_resume_storage_dir() -> Path:
    """Returns local storage directory, falling back to /tmp in serverless execution."""
    import os
    if os.environ.get("VERCEL") or os.environ.get("AWS_LAMBDA_FUNCTION_NAME"):
        return Path("/tmp/storage/resumes")
    try:
        p = Path("storage/resumes")
        p.mkdir(parents=True, exist_ok=True)
        return p
    except OSError:
        return Path("/tmp/storage/resumes")

RESUME_STORAGE_DIR = Path("storage/resumes")

# Comprehensive Placement Skills Taxonomy for keyword matching
PLACEMENT_SKILLS_TAXONOMY = [
    # Programming Languages
    "Python", "JavaScript", "TypeScript", "C++", "Java", "C", "Go", "Rust", "SQL", "HTML", "CSS",
    # Frameworks & Libraries
    "FastAPI", "React", "Next.js", "Node.js", "Express", "Django", "Flask", "Spring Boot",
    "Tailwind CSS", "Redux", "Vue.js", "Angular",
    # Databases & Caching
    "PostgreSQL", "MySQL", "MongoDB", "Redis", "SQLite", "Cassandra", "Elasticsearch",
    # Cloud, DevOps & Tools
    "Docker", "Kubernetes", "AWS", "Azure", "GCP", "Git", "GitHub", "GitLab", "CI/CD",
    "Linux", "Bash", "Terraform", "Nginx",
    # Architecture & APIs
    "REST APIs", "RESTful APIs", "GraphQL", "Microservices", "System Design",
    "Message Queues", "Kafka", "RabbitMQ", "Celery", "WebSockets",
    # AI / Machine Learning & Data
    "Machine Learning", "Deep Learning", "PyTorch", "TensorFlow", "Scikit-Learn",
    "Pandas", "NumPy", "NLP", "Natural Language Processing", "Computer Vision",
    "LangChain", "Vector DBs", "Pinecone", "ChromaDB", "LLMs",
    # Core Fundamentals
    "Data Structures", "Algorithms", "Object-Oriented Programming", "OOP",
    "Database Management Systems", "DBMS", "Operating Systems", "Computer Networks",
    # Methodologies & Practices
    "Agile", "Scrum", "Unit Testing", "PyTest", "Jest", "TDD",
]


class ResumeService:
    """Service layer handling resume upload validation, extraction, and persistence."""

    @staticmethod
    def validate_file(file_name: str, file_bytes: bytes) -> str:
        """Validates file size, extension, and binary magic bytes.

        Returns:
            Validated mime type string ('application/pdf' or
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document').

        Raises:
            HTTPException: If file is oversized, unsupported, or malformed.
        """
        # 1. Enforce size limit
        file_size = len(file_bytes)
        if file_size == 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Uploaded file is empty.",
            )
        if file_size > MAX_RESUME_FILE_SIZE:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail="File size exceeds the 5 MB limit.",
            )

        # 2. Check extension
        lower_name = file_name.lower().strip()
        if lower_name.endswith(".pdf"):
            declared_format = "pdf"
        elif lower_name.endswith(".docx"):
            declared_format = "docx"
        else:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Unsupported file format. Only PDF (.pdf) and Word (.docx) documents are permitted.",
            )

        # 3. Verify magic bytes signature
        if declared_format == "pdf":
            if not file_bytes.startswith(b"%PDF"):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Malformed PDF: missing valid PDF file signature.",
                )
            return "application/pdf"
        else:  # docx
            # DOCX is a zip archive; magic bytes are PK\x03\x04
            if not file_bytes.startswith(b"PK\x03\x04"):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Malformed DOCX: missing valid OpenXML package signature.",
                )
            return "application/vnd.openxmlformats"

    @classmethod
    def extract_text(cls, file_bytes: bytes, mime_type: str) -> str:
        """Extracts plaintext from a PDF or DOCX binary stream."""
        extracted_text = ""
        try:
            if mime_type == "application/pdf":
                reader = pypdf.PdfReader(io.BytesIO(file_bytes))
                pages_text = []
                for page in reader.pages:
                    text = page.extract_text()
                    if text:
                        pages_text.append(text)
                extracted_text = "\n".join(pages_text)
            else:
                doc = docx.Document(io.BytesIO(file_bytes))
                paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]
                # Include text from tables if available
                for table in doc.tables:
                    for row in table.rows:
                        row_text = " | ".join(cell.text.strip() for cell in row.cells if cell.text.strip())
                        if row_text:
                            paragraphs.append(row_text)
                extracted_text = "\n".join(paragraphs)
        except Exception as exc:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"Unable to parse document contents: {str(exc)}",
            )

        return extracted_text.strip()

    @classmethod
    def parse_resume_metadata(cls, text: str) -> Dict[str, Any]:
        """Heuristically extracts technical skills, CGPA, degree, and ATS score from raw text."""
        if not text:
            return {
                "skills": [],
                "cgpa": None,
                "education": None,
                "summary": None,
                "ats_score": 0,
            }

        # 1. Match skills from taxonomy using case-insensitive word-boundary search
        found_skills = []
        for skill in PLACEMENT_SKILLS_TAXONOMY:
            # Escape regex special chars (e.g. C++, .NET)
            pattern = r"(?<!\w)" + re.escape(skill) + r"(?!\w)"
            if re.search(pattern, text, re.IGNORECASE):
                found_skills.append(skill)

        # 2. Extract detected CGPA (e.g. "CGPA: 8.92", "8.92/10", "GPA: 9.1")
        cgpa_match = re.search(r"(?:cgpa|gpa|pointer|aggregate)[\s:]*([0-9]\.[0-9]{1,2})\b", text, re.IGNORECASE)
        if not cgpa_match:
            cgpa_match = re.search(r"\b([0-9]\.[0-9]{1,2})\s*\/\s*10(?:\.0)?\b", text, re.IGNORECASE)

        detected_cgpa: Optional[Decimal] = None
        if cgpa_match:
            try:
                val = Decimal(cgpa_match.group(1))
                if Decimal("0.00") <= val <= Decimal("10.00"):
                    detected_cgpa = val
            except Exception:
                pass

        # 3. Detect Education / Degree
        degree_match = re.search(
            r"(B\.?Tech|B\.?E\.?|Bachelor of Technology|Bachelor of Engineering|M\.?Tech|Master of Technology|BCA|MCA|B\.?Sc|M\.?Sc)"
            r"(?:\s+(?:in|of)\s+([A-Za-z\s&]{3,40}))?",
            text,
            re.IGNORECASE,
        )
        detected_education = None
        if degree_match:
            degree_str = degree_match.group(0).strip()
            # Clean trailing punctuation
            detected_education = re.sub(r"[\n\r]+", " ", degree_str)[:150]

        # 4. Generate Experience / Project Summary
        summary = None
        summary_sentences = []
        for line in text.split("\n"):
            cleaned_line = line.strip()
            if any(k in cleaned_line.lower() for k in ["built", "developed", "architected", "implemented", "designed", "created"]):
                summary_sentences.append(cleaned_line)
                if len(summary_sentences) >= 2:
                    break
        if summary_sentences:
            summary = " ".join(summary_sentences)[:300]
        else:
            # Fallback to the first non-trivial paragraph
            for line in text.split("\n"):
                if len(line.strip()) > 50:
                    summary = line.strip()[:250]
                    break

        # 5. Calculate ATS Readiness Score (Heuristic: 0 - 100)
        # Base: 40 points for valid document formatting and readable text
        score = 40
        # Skills coverage: +3 points per recognized skill (up to 30 points)
        score += min(len(found_skills) * 3, 30)
        # Degree detected: +10 points
        if detected_education:
            score += 10
        # CGPA detected: +10 points
        if detected_cgpa:
            score += 10
        # Substantial technical text (> 500 chars): +10 points
        if len(text) > 500:
            score += 10

        ats_score = min(score, 100)

        return {
            "skills": found_skills,
            "cgpa": detected_cgpa,
            "education": detected_education,
            "summary": summary,
            "ats_score": ats_score,
        }

    @classmethod
    async def process_and_save_resume(
        cls,
        db: Session,
        current_user: User,
        upload_file: UploadFile,
    ) -> Resume:
        """Performs full end-to-end resume ingestion, text parsing, storage, and DB persistence.

        Associates resume with current_user and automatically updates student profile active resume.
        """
        # Read file bytes
        file_bytes = await upload_file.read()
        file_name = upload_file.filename or "resume.pdf"

        # 1. Validate file
        mime_type = cls.validate_file(file_name, file_bytes)

        # 2. Compute SHA256 checksum
        checksum = hashlib.sha256(file_bytes).hexdigest()
        resume_id = uuid.uuid4()
        extension = "pdf" if mime_type == "application/pdf" else "docx"

        # 3. Store file safely in Cloudinary (or local/tmp storage in tests when unconfigured)
        cld_public_id = None
        cld_url = None
        storage_base = get_resume_storage_dir()
        user_storage_dir = storage_base / str(current_user.id)
        storage_filename = f"{resume_id}.{extension}"
        storage_path = user_storage_dir / storage_filename
        storage_key = f"resumes/{current_user.id}/{storage_filename}"

        if CloudinaryService.is_configured():
            cld_res = CloudinaryService.upload_resume(
                file_bytes=file_bytes,
                filename=file_name,
                student_id=current_user.id,
                resume_id=resume_id,
            )
            cld_public_id = cld_res.get("public_id")
            cld_url = cld_res.get("secure_url")
            storage_key = cld_public_id or storage_key
        else:
            if settings.APP_ENV != "test":
                raise HTTPException(
                    status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                    detail="Cloudinary storage service is not configured on this server.",
                )
            try:
                user_storage_dir.mkdir(parents=True, exist_ok=True)
                storage_path.write_bytes(file_bytes)
            except OSError:
                tmp_dir = Path("/tmp")
                (tmp_dir / storage_filename).write_bytes(file_bytes)

        # 4. Extract text and parse metadata
        raw_text = ""
        parse_status_val = "PARSED"
        parsed: Dict[str, Any] = {
            "skills": [],
            "cgpa": None,
            "education": None,
            "summary": None,
            "ats_score": 0,
        }

        try:
            raw_text = cls.extract_text(file_bytes, mime_type)
            if not raw_text:
                parse_status_val = "FAILED"
            else:
                parsed = cls.parse_resume_metadata(raw_text)
        except Exception:
            parse_status_val = "FAILED"

        # 5. Persist into database
        resume = Resume(
            id=resume_id,
            student_id=current_user.id,
            file_name=file_name[:255],
            storage_key=storage_key,
            cloudinary_public_id=cld_public_id,
            cloudinary_url=cld_url,
            file_size_bytes=len(file_bytes),
            mime_type=mime_type,
            sha256_checksum=checksum,
            parse_status=parse_status_val,
            ats_score=parsed["ats_score"],
            extracted_skills=parsed["skills"],
            detected_cgpa=parsed["cgpa"],
            detected_education=parsed["education"],
            experience_summary=parsed["summary"],
            raw_text=raw_text,
        )
        db.add(resume)
        db.flush()

        # 6. Update student profile with active resume and readiness score
        student_profile = db.execute(
            select(StudentProfile).where(StudentProfile.user_id == current_user.id)
        ).scalar_one_or_none()

        if student_profile:
            student_profile.active_resume_id = resume.id
            if parsed["ats_score"]:
                student_profile.readiness_score = parsed["ats_score"]
            if parsed["cgpa"] and not student_profile.cgpa:
                student_profile.cgpa = parsed["cgpa"]
            db.add(student_profile)

        # Notify student of completed resume processing
        NotificationService.create_notification(
            db=db,
            user_id=current_user.id,
            type="RESUME_PROCESSED",
            title="Resume Analysis Completed",
            message=f"Your resume '{file_name}' has been processed. ATS readiness score: {parsed['ats_score']}%.",
            link="/student/resume",
            commit=False,
        )

        db.commit()
        db.refresh(resume)
        return resume

    @staticmethod
    def get_resumes_for_student(db: Session, student_id: uuid.UUID) -> List[Tuple[Resume, bool]]:
        """Returns all resumes belonging to a student, annotated with whether each is active."""
        student_profile = db.execute(
            select(StudentProfile).where(StudentProfile.user_id == student_id)
        ).scalar_one_or_none()
        active_id = student_profile.active_resume_id if student_profile else None

        resumes = db.execute(
            select(Resume)
            .where(Resume.student_id == student_id)
            .order_by(desc(Resume.created_at))
        ).scalars().all()

        return [(r, r.id == active_id) for r in resumes]

    @staticmethod
    def get_resume_by_id(db: Session, resume_id: uuid.UUID, current_user: User) -> Tuple[Resume, bool]:
        """Retrieves a resume with ownership access control."""
        resume = db.execute(
            select(Resume).where(Resume.id == resume_id)
        ).scalar_one_or_none()

        if not resume:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Resume not found.",
            )

        # Access check: owner student or any placement officer
        if current_user.role != "placement_officer" and resume.student_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access forbidden: you do not have permission to view this resume.",
            )

        student_profile = db.execute(
            select(StudentProfile).where(StudentProfile.user_id == resume.student_id)
        ).scalar_one_or_none()
        is_active = bool(student_profile and student_profile.active_resume_id == resume.id)

        return resume, is_active

    @staticmethod
    def set_active_resume(db: Session, resume_id: uuid.UUID, current_user: User) -> Resume:
        """Sets an existing resume as the active resume for the authenticated student."""
        resume = db.execute(
            select(Resume).where(Resume.id == resume_id)
        ).scalar_one_or_none()

        if not resume:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Resume not found.",
            )

        if resume.student_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to modify this resume.",
            )

        student_profile = db.execute(
            select(StudentProfile).where(StudentProfile.user_id == current_user.id)
        ).scalar_one_or_none()

        if not student_profile:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Student profile not found.",
            )

        student_profile.active_resume_id = resume.id
        if resume.ats_score:
            student_profile.readiness_score = resume.ats_score
        db.commit()
        db.refresh(resume)
        return resume

    @staticmethod
    def get_resume_download(db: Session, resume_id: uuid.UUID, current_user: User) -> Dict[str, Any]:
        """Validates ownership and generates a signed Cloudinary URL or local file path."""
        resume, _ = ResumeService.get_resume_by_id(db, resume_id, current_user)

        if resume.cloudinary_public_id and CloudinaryService.is_configured():
            signed_url = CloudinaryService.generate_signed_resume_url(
                public_id=resume.cloudinary_public_id,
                expires_in_seconds=300,
            )
            return {
                "download_url": signed_url,
                "file_name": resume.file_name,
                "expires_in_seconds": 300,
                "is_cloud": True,
            }

        # Fallback to local file or /tmp if available
        storage_base = get_resume_storage_dir()
        user_storage_dir = storage_base / str(resume.student_id)
        extension = "pdf" if resume.mime_type == "application/pdf" else "docx"
        storage_filename = f"{resume.id}.{extension}"
        storage_path = user_storage_dir / storage_filename

        if storage_path.exists():
            return {
                "local_path": str(storage_path),
                "file_name": resume.file_name,
                "mime_type": resume.mime_type,
                "is_cloud": False,
            }

        tmp_path = Path("/tmp") / storage_filename
        if tmp_path.exists():
            return {
                "local_path": str(tmp_path),
                "file_name": resume.file_name,
                "mime_type": resume.mime_type,
                "is_cloud": False,
            }

        # If cloudinary_public_id exists but Cloudinary is not configured on server
        if resume.cloudinary_public_id and not CloudinaryService.is_configured():
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Cloudinary storage service is not configured on this server to generate signed download URLs.",
            )

        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resume source file could not be located in storage.",
        )

    @staticmethod
    def delete_resume(db: Session, resume_id: uuid.UUID, current_user: User) -> bool:
        """Deletes a student resume from DB and Cloudinary with strict ownership checks."""
        resume = db.execute(
            select(Resume).where(Resume.id == resume_id)
        ).scalar_one_or_none()

        if not resume:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Resume not found.",
            )

        if current_user.role != "placement_officer" and resume.student_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access forbidden: you do not have permission to delete this resume.",
            )

        student_profile = db.execute(
            select(StudentProfile).where(StudentProfile.user_id == resume.student_id)
        ).scalar_one_or_none()

        # If deleting the active resume, reassign to next recent or None
        if student_profile and student_profile.active_resume_id == resume.id:
            next_resume = db.execute(
                select(Resume)
                .where(Resume.student_id == resume.student_id, Resume.id != resume.id)
                .order_by(desc(Resume.created_at))
            ).scalars().first()
            student_profile.active_resume_id = next_resume.id if next_resume else None
            student_profile.readiness_score = next_resume.ats_score if (next_resume and next_resume.ats_score) else 0

        # Delete from Cloudinary if public_id exists
        if resume.cloudinary_public_id and CloudinaryService.is_configured():
            CloudinaryService.delete_asset(resume.cloudinary_public_id, resource_type="raw", delivery_type="authenticated")

        db.delete(resume)
        db.commit()
        return True
