# Database Migrations

This directory will hold database schema version migrations managed via **Alembic**.

### Future Setup
When PostgreSQL and SQLAlchemy models are configured:
```bash
# Initialize Alembic
alembic init migrations

# Generate automatic migration from models
alembic revision --autogenerate -m "initial_schema"

# Apply migrations
alembic upgrade head
```
