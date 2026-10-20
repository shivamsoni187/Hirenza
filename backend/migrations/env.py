import os
import sys
from logging.config import fileConfig
from pathlib import Path

from alembic import context
from sqlalchemy import engine_from_config, pool

# Ensure backend root directory is in sys.path
backend_dir = Path(__file__).resolve().parents[1]
if str(backend_dir) not in sys.path:
    sys.path.insert(0, str(backend_dir))

from app.core.config import settings
from app.db.base import Base

# Explicitly import all domain models to register them on Base.metadata for Alembic autogenerate
from app.modules.users.models import User, StudentProfile, PlacementOfficerProfile  # noqa: F401
from app.modules.resumes.models import Resume  # noqa: F401
from app.modules.jobs.models import JobDrive  # noqa: F401
from app.modules.applications.models import Application  # noqa: F401
from app.modules.matching.models import MatchReport  # noqa: F401
from app.modules.student_progress.models import (  # noqa: F401
    RoadmapPhase,
    RoadmapTopic,
    StudentTopicProgress,
    StudentSkillGap,
)
from app.modules.interviews.models import InterviewQuestion, InterviewAttempt  # noqa: F401

# this is the Alembic Config object, which provides
# access to the values within the .ini file in use.
config = context.config

# Interpret the config file for Python logging.
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# Set database connection URL dynamically from Settings, env var, or -x db_url=...
x_args = context.get_x_argument(as_dictionary=True)
db_url_override = x_args.get("db_url") or os.getenv("ALEMBIC_DATABASE_URL")
effective_db_url = db_url_override or settings.DATABASE_URL
if effective_db_url:
    config.set_main_option("sqlalchemy.url", effective_db_url)

# Target metadata for Alembic 'autogenerate' support
target_metadata = Base.metadata


def run_migrations_offline() -> None:
    """Run migrations in 'offline' mode."""
    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )

    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    """Run migrations in 'online' mode."""
    configuration = config.get_section(config.config_ini_section, {})
    if effective_db_url:
        configuration["sqlalchemy.url"] = effective_db_url

    connectable = engine_from_config(
        configuration,
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )

    with connectable.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=target_metadata,
        )

        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
