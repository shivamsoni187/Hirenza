"""Placement Analytics & Dashboard API endpoints.

Aggregates campus placement KPIs, department benchmarks, recruitment drive statistics,
and package metrics for placement officers.
"""

from datetime import datetime, timezone
from decimal import Decimal
import re
import statistics
from typing import List, Optional, Tuple
import uuid

from fastapi import APIRouter, Depends, Query, status
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import desc, func
from sqlalchemy.orm import Session, joinedload

from app.db.session import get_db
from app.modules.applications.models import Application
from app.modules.auth.dependencies import require_placement_officer
from app.modules.jobs.models import JobDrive
from app.modules.users.models import StudentProfile, User

router = APIRouter()

# Map canonical database application status to user-friendly UI display labels
STATUS_DISPLAY_MAP = {
    "APPLIED": "Under Review",
    "UNDER_REVIEW": "Under Review",
    "SHORTLISTED": "Shortlisted",
    "INTERVIEW_SCHEDULED": "Interview Scheduled",
    "SELECTED": "Selected",
    "REJECTED": "Rejected",
}


def parse_salary_range(salary_str: Optional[str]) -> Optional[Tuple[float, float, float]]:
    """Safely extracts minimum, maximum, and midpoint package values in LPA.

    Handles common formats like:
    - "₹18 - ₹24 LPA"
    - "₹22 - ₹30 LPA"
    - "₹50 LPA"
    - "12 - 16 LPA"
    - "10,00,000 - 12,00,000" (raw INR converted to LPA)

    Safeguards:
    - Filters out calendar years (e.g. 2024, 2025, 2026).
    - Ignores malformed, empty, or unparseable text ("Negotiable", "Not Disclosed").
    - Returns None if no plausible numeric compensation is found.

    Returns:
        Tuple of (min_lpa, max_lpa, midpoint_lpa) or None.
    """
    if not salary_str or not isinstance(salary_str, str):
        return None

    cleaned = salary_str.replace(",", "").strip()
    raw_numbers = re.findall(r"\d+(?:\.\d+)?", cleaned)
    if not raw_numbers:
        return None

    nums: List[float] = []
    for num_str in raw_numbers:
        try:
            val = float(num_str)
            # Filter out calendar years (e.g. 2024-2028 batch years)
            if 1900 <= val <= 2100:
                continue
            # Convert raw INR (e.g. 1,000,000) to LPA
            if val >= 50000:
                val = val / 100000.0
            # Plausible LPA range between 0.1 LPA and 500.0 LPA
            if 0.1 <= val <= 500.0:
                nums.append(val)
        except (ValueError, TypeError):
            continue

    if not nums:
        return None

    min_val = min(nums)
    max_val = max(nums)
    midpoint = (min_val + max_val) / 2.0
    return min_val, max_val, midpoint


class DepartmentPlacementStat(BaseModel):
    """Department placement metrics and CTC benchmark."""

    dept: str = Field(..., description="Department or academic discipline name")
    total: int = Field(..., description="Total registered students in department")
    placed: int = Field(..., description="Deduplicated count of placed students in department")
    rate: float = Field(..., description="Placement rate percentage for department")
    avgLpa: Optional[float] = Field(
        None,
        description="Estimated average LPA for placed students in department, or None if unavailable",
    )

    model_config = ConfigDict(from_attributes=True)


class PlacementActivityItem(BaseModel):
    """Activity feed item representing recent student application events."""

    id: str = Field(..., description="Application UUID as string")
    name: str = Field(..., description="Student candidate full name")
    department: str = Field(..., description="Student academic department or discipline")
    targetJob: str = Field(..., description="Target job drive role title")
    status: str = Field(..., description="Application review/selection status")
    appliedDate: Optional[str] = Field(None, description="Formatted application date (YYYY-MM-DD)")
    timestamp: datetime = Field(..., description="Timestamp of recent status update or application")
    avatar: Optional[str] = Field(None, description="Optional avatar URL of candidate")
    raw_status: Optional[str] = Field(None, description="Raw database application status")

    model_config = ConfigDict(from_attributes=True)


class PlacementStatsResponse(BaseModel):
    """Placement dashboard statistics response conforming to PlacementDashboard.jsx."""

    # Primary frontend camelCase metrics
    placementRate: float = Field(..., description="Overall placement rate percentage")
    placedStudents: int = Field(..., description="Distinct placed students (status == SELECTED)")
    registeredStudents: int = Field(..., description="Students with completed profile")
    totalStudents: int = Field(..., description="Total student accounts")
    activeDrives: int = Field(..., description="Currently active recruitment drives")
    partnerCompanies: int = Field(..., description="Distinct recruiting partner companies")
    offersMade: int = Field(..., description="Total placement offers issued across all drives")
    departmentBreakdown: List[DepartmentPlacementStat] = Field(
        default_factory=list,
        description="Discipline-level placement and CTC breakdown",
    )
    averagePackage: Optional[str] = Field(
        None,
        description="Estimated average package across drives with selected applicants",
    )
    medianPackage: Optional[str] = Field(
        None,
        description="Estimated median package across drives with selected applicants",
    )
    highestPackage: Optional[str] = Field(
        None,
        description="Estimated highest package bound across drives with selected applicants",
    )

    # Preserved legacy snake_case metrics for backward compatibility
    placement_rate: float = Field(..., description="Legacy alias for placementRate")
    total_placed: int = Field(..., description="Legacy alias for placedStudents")
    total_students: int = Field(..., description="Legacy alias for totalStudents")
    active_drives: int = Field(..., description="Legacy alias for activeDrives")
    average_ctc: Optional[str] = Field(None, description="Legacy alias for averagePackage")
    highest_ctc: Optional[str] = Field(None, description="Legacy alias for highestPackage")

    model_config = ConfigDict(from_attributes=True)


@router.get(
    "/recent-activity",
    response_model=List[PlacementActivityItem],
    status_code=status.HTTP_200_OK,
    summary="Get recent placement activity",
    description="Retrieves the most recent application status changes and student applications for placement officers.",
)
def get_recent_activity(
    current_user: User = Depends(require_placement_officer),
    db: Session = Depends(get_db),
) -> List[PlacementActivityItem]:
    """Queries the most recent application status updates and student submissions."""
    applications = (
        db.query(Application)
        .options(
            joinedload(Application.student).joinedload(User.student_profile),
            joinedload(Application.job_drive),
        )
        .order_by(desc(Application.updated_at), desc(Application.id))
        .limit(10)
        .all()
    )

    activities: List[PlacementActivityItem] = []
    for app in applications:
        student = app.student
        profile: Optional[StudentProfile] = student.student_profile if student else None
        job: Optional[JobDrive] = app.job_drive

        student_name = (
            profile.full_name
            if profile and profile.full_name
            else (student.email.split("@")[0] if student and student.email else "Candidate")
        )
        dept_val = profile.department if profile and profile.department else "General"
        target_job = job.title if job and job.title else "Campus Recruitment Drive"
        display_status = STATUS_DISPLAY_MAP.get(app.status, app.status.replace("_", " ").title())
        applied_date_str = app.applied_at.strftime("%Y-%m-%d") if app.applied_at else None
        timestamp_val = app.updated_at or app.applied_at or datetime.now(timezone.utc)
        avatar_val = profile.avatar_url if profile and profile.avatar_url else None

        activities.append(
            PlacementActivityItem(
                id=str(app.id),
                name=student_name,
                department=dept_val,
                targetJob=target_job,
                status=display_status,
                appliedDate=applied_date_str,
                timestamp=timestamp_val,
                avatar=avatar_val,
                raw_status=app.status,
            )
        )

    return activities


@router.get(
    "/placement-stats",
    response_model=PlacementStatsResponse,
    status_code=status.HTTP_200_OK,
    summary="Get placement statistics and analytics",
    description="Calculates verified database placement KPIs, department benchmarks, and package estimates for placement officers.",
)
def get_placement_stats(
    graduation_year: Optional[int] = Query(None, description="Filter metrics by student graduation batch year"),
    department: Optional[str] = Query(None, description="Filter metrics by student academic department"),
    current_user: User = Depends(require_placement_officer),
    db: Session = Depends(get_db),
) -> PlacementStatsResponse:
    """Calculates live placement statistics from verified database records.

    Safeguards:
    - Enforces placement officer role authorization.
    - Guards against division by zero on empty databases.
    - Counts students with multiple offers only once in placed counts.
    - Package metrics are derived exclusively from job drives with selected applicants
      and clearly labeled as estimates.
    - Supports optional graduation_year and department cohort filtering while
      preserving backward compatibility when unfiltered.
    - Returns None for package metrics if salary ranges cannot be parsed reliably.
    """
    has_filters = graduation_year is not None or department is not None
    clean_dept = department.strip() if department else None

    # Helper function to apply student profile filters
    def apply_profile_filters(query, model_or_alias=StudentProfile):
        if graduation_year is not None:
            query = query.filter(model_or_alias.graduation_year == graduation_year)
        if clean_dept:
            query = query.filter(func.lower(model_or_alias.department) == clean_dept.lower())
        return query

    # 1. High-level student counts
    if not has_filters:
        total_students = (
            db.query(func.count(User.id))
            .filter(User.role == "student")
            .scalar()
            or 0
        )
        registered_students = (
            db.query(func.count(StudentProfile.id))
            .join(User, StudentProfile.user_id == User.id)
            .filter(User.role == "student")
            .scalar()
            or 0
        )
    else:
        # Filtered cohort counts: only students with matching profiles qualify
        reg_q = (
            db.query(func.count(StudentProfile.id))
            .join(User, StudentProfile.user_id == User.id)
            .filter(User.role == "student")
        )
        reg_q = apply_profile_filters(reg_q, StudentProfile)
        registered_students = reg_q.scalar() or 0
        total_students = registered_students

    # 2. Placements and offers
    if not has_filters:
        placed_students = (
            db.query(func.count(func.distinct(Application.student_id)))
            .filter(Application.status == "SELECTED")
            .scalar()
            or 0
        )
        offers_made = (
            db.query(func.count(Application.id))
            .filter(Application.status == "SELECTED")
            .scalar()
            or 0
        )
    else:
        placed_q = (
            db.query(func.count(func.distinct(Application.student_id)))
            .join(StudentProfile, Application.student_id == StudentProfile.user_id)
            .filter(Application.status == "SELECTED")
        )
        placed_q = apply_profile_filters(placed_q, StudentProfile)
        placed_students = placed_q.scalar() or 0

        offers_q = (
            db.query(func.count(Application.id))
            .join(StudentProfile, Application.student_id == StudentProfile.user_id)
            .filter(Application.status == "SELECTED")
        )
        offers_q = apply_profile_filters(offers_q, StudentProfile)
        offers_made = offers_q.scalar() or 0

    # Placement rate calculation (registered students preferred, fallback to total students)
    if registered_students > 0:
        placement_rate = round((placed_students / registered_students) * 100.0, 1)
    elif total_students > 0:
        placement_rate = round((placed_students / total_students) * 100.0, 1)
    else:
        placement_rate = 0.0

    # 3. Job drives & companies
    active_drives = (
        db.query(func.count(JobDrive.id))
        .filter(JobDrive.status == "ACTIVE")
        .scalar()
        or 0
    )

    partner_companies = (
        db.query(func.count(func.distinct(JobDrive.company)))
        .filter(JobDrive.company.isnot(None), JobDrive.company != "")
        .scalar()
        or 0
    )

    # 4. Department Breakdown
    dept_totals_q = (
        db.query(
            StudentProfile.department,
            func.count(StudentProfile.user_id).label("total"),
        )
    )
    if graduation_year is not None:
        dept_totals_q = dept_totals_q.filter(StudentProfile.graduation_year == graduation_year)
    if clean_dept:
        dept_totals_q = dept_totals_q.filter(func.lower(StudentProfile.department) == clean_dept.lower())
    dept_totals_query = dept_totals_q.group_by(StudentProfile.department).all()

    dept_placed_q = (
        db.query(
            StudentProfile.department,
            func.count(func.distinct(Application.student_id)).label("placed"),
        )
        .join(Application, Application.student_id == StudentProfile.user_id)
        .filter(Application.status == "SELECTED")
    )
    if graduation_year is not None:
        dept_placed_q = dept_placed_q.filter(StudentProfile.graduation_year == graduation_year)
    if clean_dept:
        dept_placed_q = dept_placed_q.filter(func.lower(StudentProfile.department) == clean_dept.lower())
    dept_placed_query = dept_placed_q.group_by(StudentProfile.department).all()
    placed_map = {row[0]: row[1] for row in dept_placed_query}

    dept_salaries_q = (
        db.query(
            StudentProfile.department,
            JobDrive.salary_range,
        )
        .join(Application, Application.student_id == StudentProfile.user_id)
        .join(JobDrive, Application.job_id == JobDrive.id)
        .filter(Application.status == "SELECTED")
    )
    if graduation_year is not None:
        dept_salaries_q = dept_salaries_q.filter(StudentProfile.graduation_year == graduation_year)
    if clean_dept:
        dept_salaries_q = dept_salaries_q.filter(func.lower(StudentProfile.department) == clean_dept.lower())
    dept_salaries_query = dept_salaries_q.all()

    dept_salaries_map: dict[str, list[float]] = {}
    for dept_name, sal_str in dept_salaries_query:
        parsed = parse_salary_range(sal_str)
        if parsed is not None:
            dept_salaries_map.setdefault(dept_name, []).append(parsed[2])  # midpoint

    department_breakdown: List[DepartmentPlacementStat] = []
    for dept_name, total_count in dept_totals_query:
        if not dept_name:
            continue
        placed_count = placed_map.get(dept_name, 0)
        dept_rate = round((placed_count / total_count) * 100.0, 1) if total_count > 0 else 0.0
        dept_midpoints = dept_salaries_map.get(dept_name, [])
        dept_avg_lpa = (
            round(sum(dept_midpoints) / len(dept_midpoints), 1)
            if dept_midpoints
            else None
        )

        department_breakdown.append(
            DepartmentPlacementStat(
                dept=dept_name,
                total=total_count,
                placed=placed_count,
                rate=dept_rate,
                avgLpa=dept_avg_lpa,
            )
        )

    # Sort deterministically by total students descending, then department ascending
    department_breakdown.sort(key=lambda d: (-d.total, d.dept))

    # 5. Cohort Package Estimates (Derived strictly from drives with SELECTED applicants)
    salaries_q = (
        db.query(JobDrive.salary_range)
        .join(Application, Application.job_id == JobDrive.id)
        .filter(Application.status == "SELECTED")
    )
    if has_filters:
        salaries_q = salaries_q.join(StudentProfile, Application.student_id == StudentProfile.user_id)
        salaries_q = apply_profile_filters(salaries_q, StudentProfile)

    placed_salaries_query = salaries_q.all()

    all_midpoints: List[float] = []
    all_max_bounds: List[float] = []

    for (sal_str,) in placed_salaries_query:
        parsed = parse_salary_range(sal_str)
        if parsed is not None:
            _, max_v, mid_v = parsed
            all_midpoints.append(mid_v)
            all_max_bounds.append(max_v)

    if all_midpoints:
        avg_val = sum(all_midpoints) / len(all_midpoints)
        med_val = statistics.median(all_midpoints)
        high_val = max(all_max_bounds)

        average_package = f"₹{avg_val:.1f} LPA (est.)"
        median_package = f"₹{med_val:.1f} LPA (est.)"
        highest_package = f"₹{high_val:.1f} LPA (est.)"
    else:
        average_package = None
        median_package = None
        highest_package = None

    return PlacementStatsResponse(
        placementRate=placement_rate,
        placedStudents=placed_students,
        registeredStudents=registered_students,
        totalStudents=total_students,
        activeDrives=active_drives,
        partnerCompanies=partner_companies,
        offersMade=offers_made,
        departmentBreakdown=department_breakdown,
        averagePackage=average_package,
        medianPackage=median_package,
        highestPackage=highest_package,
        placement_rate=placement_rate,
        total_placed=placed_students,
        total_students=total_students,
        active_drives=active_drives,
        average_ctc=average_package,
        highest_ctc=highest_package,
    )
