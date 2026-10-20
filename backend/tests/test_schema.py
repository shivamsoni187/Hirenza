"""Unit tests for Placera SQLAlchemy 2.0 schema design, Pydantic validation, and security."""

import uuid
from decimal import Decimal
import pytest
from pydantic import ValidationError
from sqlalchemy.dialects.postgresql import UUID

from app.core.security import get_password_hash, verify_password
from app.db.base import Base
from app.db.seed_questions import CURATED_QUESTIONS
from app.modules.applications.models import Application
from app.modules.applications.schemas import ApplicationRead
from app.modules.auth.schemas import RegisterRequest
from app.modules.interviews.models import InterviewAttempt, InterviewQuestion
from app.modules.jobs.models import JobDrive
from app.modules.jobs.schemas import JobDriveRead
from app.modules.matching.models import MatchReport
from app.modules.resumes.models import Resume
from app.modules.resumes.schemas import ResumeRead
from app.modules.student_progress.models import (
    RoadmapPhase,
    RoadmapTopic,
    StudentSkillGap,
    StudentTopicProgress,
)
from app.modules.users.models import PlacementOfficerProfile, StudentProfile, User
from app.modules.users.schemas import UserBase, UserRead


def test_metadata_tables_registration():
    """Verify that all 13 domain entity tables are registered in Base.metadata."""
    expected_tables = {
        "users",
        "student_profiles",
        "placement_officer_profiles",
        "resumes",
        "job_drives",
        "applications",
        "match_reports",
        "student_skill_gaps",
        "roadmap_phases",
        "roadmap_topics",
        "student_topic_progress",
        "interview_questions",
        "interview_attempts",
    }
    actual_tables = set(Base.metadata.tables.keys())
    assert expected_tables.issubset(actual_tables), f"Missing tables: {expected_tables - actual_tables}"


def test_primary_keys_are_uuid():
    """Verify that primary keys across all domain tables use UUID."""
    for table_name, table in Base.metadata.tables.items():
        pks = list(table.primary_key.columns)
        assert len(pks) == 1, f"Table {table_name} does not have exactly 1 primary key column"
        assert isinstance(pks[0].type, UUID), f"Table {table_name} primary key {pks[0].name} is not UUID"


def test_table_uniqueness_constraints():
    """Verify essential multi-column and unique constraints on metadata."""
    # Applications uniqueness (job_id, student_id)
    app_table = Base.metadata.tables["applications"]
    unique_constraints = {uc.name for uc in app_table.constraints if uc.name}
    assert "uq_applications_job_student" in unique_constraints

    # Roadmap topic progress uniqueness (student_id, topic_id)
    progress_table = Base.metadata.tables["student_topic_progress"]
    progress_ucs = {uc.name for uc in progress_table.constraints if uc.name}
    assert "uq_student_topic_progress" in progress_ucs


def test_table_check_constraints():
    """Verify essential check constraints protecting domain invariants."""
    users_table = Base.metadata.tables["users"]
    user_checks = {ck.name for ck in users_table.constraints if hasattr(ck, "sqltext")}
    assert "ck_users_role" in user_checks

    student_table = Base.metadata.tables["student_profiles"]
    student_checks = {ck.name for ck in student_table.constraints if hasattr(ck, "sqltext")}
    assert "ck_student_profiles_cgpa" in student_checks
    assert "ck_student_profiles_readiness_score" in student_checks

    resumes_table = Base.metadata.tables["resumes"]
    resume_checks = {ck.name for ck in resumes_table.constraints if hasattr(ck, "sqltext")}
    assert "ck_resumes_parse_status" in resume_checks
    assert "ck_resumes_ats_score" in resume_checks

    jobs_table = Base.metadata.tables["job_drives"]
    jobs_checks = {ck.name for ck in jobs_table.constraints if hasattr(ck, "sqltext")}
    assert "ck_job_drives_status" in jobs_checks
    assert "ck_job_drives_min_cgpa" in jobs_checks


def test_circular_dependency_active_resume_use_alter():
    """Verify student_profiles.active_resume_id uses use_alter=True to avoid circular FK blocks."""
    student_table = Base.metadata.tables["student_profiles"]
    active_resume_col = student_table.c.active_resume_id
    fk = list(active_resume_col.foreign_keys)[0]
    assert fk.use_alter is True
    assert fk.name == "fk_student_profiles_active_resume_id"


def test_password_hashing_and_verification():
    """Verify secure password hashing and verification using bcrypt."""
    password = "SuperSecretPassword123!"
    hashed = get_password_hash(password)

    # Hash must be salted bcrypt string
    assert hashed.startswith("$2b$")
    assert hashed != password

    # Verification must succeed for correct password and fail for incorrect
    assert verify_password(password, hashed) is True
    assert verify_password("WrongPassword123!", hashed) is False
    assert verify_password("", hashed) is False
    assert verify_password(password, "") is False


def test_pydantic_role_normalization():
    """Verify Pydantic role validation and normalization for frontend compatibility."""
    # Canonical roles
    user_student = UserBase(email="student@placera.edu", role="student")
    assert user_student.role == "student"

    user_officer = UserBase(email="officer@placera.edu", role="placement_officer")
    assert user_officer.role == "placement_officer"

    # Frontend alias normalization
    user_aliased = UserBase(email="officer@placera.edu", role="placement")
    assert user_aliased.role == "placement_officer"

    # Register request alias normalization
    reg = RegisterRequest(
        name="Officer Priya",
        email="priya@placera.edu",
        password="secretpassword",
        role="placement",
    )
    assert reg.role == "placement_officer"

    # Invalid role must raise ValidationError
    with pytest.raises(ValidationError):
        UserBase(email="admin@placera.edu", role="superuser")


def test_pydantic_schemas_withhold_internal_secrets():
    """Verify response schemas do not leak passwords, raw text, or storage keys."""
    user_fields = UserRead.model_fields.keys()
    assert "hashed_password" not in user_fields
    assert "password" not in user_fields

    resume_fields = ResumeRead.model_fields.keys()
    assert "storage_key" not in resume_fields
    assert "raw_text" not in resume_fields

    job_fields = JobDriveRead.model_fields.keys()
    assert "jd_storage_key" not in job_fields


def test_interview_question_seed_data_integrity():
    """Verify curated interview question seed data contains exactly the 4 frontend mock questions."""
    assert len(CURATED_QUESTIONS) == 4
    categories = {q["category"] for q in CURATED_QUESTIONS}
    assert "Technical (FastAPI & Python)" in categories
    assert "System Design" in categories
    assert "Behavioral (HR / Leadership)" in categories
    assert "Frontend (React & Vite)" in categories

    for q in CURATED_QUESTIONS:
        assert q["difficulty"] in ("Easy", "Medium", "Hard")
        assert len(q["question"]) > 20
        assert len(q["model_answer"]) > 50
        assert isinstance(q["tips"], list)
        assert len(q["tips"]) >= 3
        if q["evaluation_rubric"]:
            assert "keyConcepts" in q["evaluation_rubric"]


def test_partial_unique_indexes_for_latest_invariants():
    """Verify that match_reports and student_skill_gaps have PostgreSQL partial unique indexes for is_latest."""
    # MatchReport partial unique index
    match_table = Base.metadata.tables["match_reports"]
    match_indexes = {idx.name: idx for idx in match_table.indexes}
    assert "uq_match_reports_latest_job_student" in match_indexes
    idx_match = match_indexes["uq_match_reports_latest_job_student"]
    assert idx_match.unique is True
    assert "is_latest = TRUE" in str(idx_match.dialect_options["postgresql"]["where"])

    # StudentSkillGap partial unique index
    gap_table = Base.metadata.tables["student_skill_gaps"]
    gap_indexes = {idx.name: idx for idx in gap_table.indexes}
    assert "uq_student_skill_gaps_latest_student_role" in gap_indexes
    idx_gap = gap_indexes["uq_student_skill_gaps_latest_student_role"]
    assert idx_gap.unique is True
    assert "is_latest = TRUE" in str(idx_gap.dialect_options["postgresql"]["where"])


def test_roadmap_topic_constraints():
    """Verify roadmap_topics has composite unique constraints on phase + order and phase + title."""
    topic_table = Base.metadata.tables["roadmap_topics"]
    constraint_names = {c.name for c in topic_table.constraints if c.name}
    assert "uq_roadmap_topics_phase_order" in constraint_names
    assert "uq_roadmap_topics_phase_title" in constraint_names


def test_roadmap_seed_data_integrity():
    """Verify curated roadmap seed data contains exactly 4 phases and 12 topics matching mockRoadmap."""
    from app.db.seed_roadmap import CURATED_ROADMAP_PHASES

    assert len(CURATED_ROADMAP_PHASES) == 4
    total_topics = 0
    phase_numbers = []

    for phase in CURATED_ROADMAP_PHASES:
        phase_numbers.append(phase["phase_number"])
        assert len(phase["title"]) > 10
        assert "duration" in phase
        assert len(phase["description"]) > 20
        topics = phase["topics"]
        assert len(topics) == 3
        total_topics += len(topics)
        order_indices = [t["order_index"] for t in topics]
        assert order_indices == [1, 2, 3]

    assert phase_numbers == [1, 2, 3, 4]
    assert total_topics == 12

