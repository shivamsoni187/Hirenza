import uuid
from datetime import datetime
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, JSON, String
from sqlalchemy.orm import relationship
from app.db.session import Base

class JobDrive(Base):
    __tablename__ = "job_drives"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    title = Column(String(255), nullable=False)
    company = Column(String(255), nullable=False)
    min_cgpa = Column(Float, default=0.0)
    skills_required = Column(JSON, default=list)
    description = Column(String(1000), nullable=True, default="")
    status = Column(String(50), default="Active")
    created_at = Column(DateTime, default=datetime.utcnow)

class Resume(Base):
    __tablename__ = "resumes"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    student_id = Column(String(36), ForeignKey("student_profiles.id"), nullable=False)
    filename = Column(String(255), nullable=False)
    is_active = Column(Boolean, default=True)
    extracted_skills = Column(JSON, default=list)
    ats_score = Column(Float, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    student = relationship("StudentProfile", back_populates="resumes")

class StudentProfile(Base):
    __tablename__ = "student_profiles"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String(255), nullable=False)
    email = Column(String(255), unique=True, nullable=False)
    cgpa = Column(Float, nullable=True)
    department = Column(String(255), nullable=True)
    target_role = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    resumes = relationship("Resume", back_populates="student", cascade="all, delete-orphan")

class MatchReport(Base):
    __tablename__ = "match_reports"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    job_id = Column(String(36), nullable=False, index=True)
    student_id = Column(String(36), nullable=False, index=True)
    overall_match_score = Column(Float, nullable=False)
    skills_match = Column(Float, nullable=False)
    experience_fit = Column(Float, default=85.0)
    academic_fit = Column(Float, nullable=False)
    culture_fit = Column(Float, default=90.0)
    matching_keywords = Column(JSON, default=list)
    missing_keywords = Column(JSON, default=list)
    is_latest = Column(Boolean, default=True, index=True)
    created_at = Column(DateTime, default=datetime.utcnow)
