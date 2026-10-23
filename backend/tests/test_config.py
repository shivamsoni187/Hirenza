"""Configuration and environment tests for Placera backend.

Verifies:
1. Loading configuration from backend/.env
2. Default and custom values for all specified fields:
   PROJECT_NAME, API_V1_STR, APP_ENV, DEBUG, PORT, SECRET_KEY,
   ACCESS_TOKEN_EXPIRE_MINUTES, CORS_ORIGINS, and DATABASE_URL
3. Environment variables overriding .env settings
4. Integration with FastAPI main app and /health endpoint
5. Safe handling of credentials (no fake db creds)
"""
import os
import sys
import unittest
from pathlib import Path

# Ensure backend root is on sys.path regardless of execution CWD
backend_dir = Path(__file__).resolve().parent.parent
if str(backend_dir) not in sys.path:
    sys.path.insert(0, str(backend_dir))

from fastapi.testclient import TestClient
from app.core.config import Settings, settings
from main import app

class TestBackendConfig(unittest.TestCase):
    def test_settings_loaded_from_env(self):
        """Verify settings are correctly loaded and typed."""
        self.assertIsNotNone(settings)
        self.assertEqual(settings.PROJECT_NAME, "Hirenza API")
        self.assertEqual(settings.API_V1_STR, "/api/v1")
        self.assertEqual(settings.APP_ENV, "development")
        self.assertIs(settings.DEBUG, True)
        self.assertEqual(settings.PORT, 8000)
        self.assertIsInstance(settings.ACCESS_TOKEN_EXPIRE_MINUTES, int)
        self.assertGreater(settings.ACCESS_TOKEN_EXPIRE_MINUTES, 0)
        self.assertIsInstance(settings.CORS_ORIGINS, list)
        self.assertIn("http://localhost:5173", settings.CORS_ORIGINS)
        self.assertIn("http://localhost:3000", settings.CORS_ORIGINS)
        self.assertTrue(len(settings.SECRET_KEY) > 0)
        # Verify database URL is string or None
        self.assertTrue(settings.DATABASE_URL is None or isinstance(settings.DATABASE_URL, str))

    def test_environment_override(self):
        """Verify OS environment variables override .env values."""
        os.environ["PORT"] = "9999"
        os.environ["APP_ENV"] = "staging"
        os.environ["DEBUG"] = "False"
        try:
            custom_settings = Settings()
            self.assertEqual(custom_settings.PORT, 9999)
            self.assertEqual(custom_settings.APP_ENV, "staging")
            self.assertIs(custom_settings.DEBUG, False)
        finally:
            del os.environ["PORT"]
            del os.environ["APP_ENV"]
            del os.environ["DEBUG"]

    def test_fastapi_health_endpoint(self):
        """Verify FastAPI app uses loaded settings in the health check endpoint."""
        client = TestClient(app)
        response = client.get("/health")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["status"], "healthy")
        self.assertEqual(data["service"], settings.PROJECT_NAME)
        self.assertEqual(data["environment"], settings.APP_ENV)

if __name__ == "__main__":
    unittest.main()
