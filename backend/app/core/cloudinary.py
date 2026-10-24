"""Shared Cloudinary asset management service.

Handles authenticated raw file uploads for student resumes, public optimized
image uploads for placement company logos, asset deletion, and signed URL generation.
"""

import logging
import re
import time
from typing import Any, Dict, Optional
import uuid

import cloudinary
import cloudinary.uploader
import cloudinary.utils
from fastapi import HTTPException, status

from app.core.config import settings

logger = logging.getLogger(__name__)


class CloudinaryService:
    """Service layer for Cloudinary cloud storage and asset delivery."""

    @classmethod
    def is_configured(cls) -> bool:
        """Checks if Cloudinary credentials are fully configured."""
        return bool(
            settings.CLOUDINARY_CLOUD_NAME
            and settings.CLOUDINARY_API_KEY
            and settings.CLOUDINARY_API_SECRET
        )

    @classmethod
    def _initialize(cls) -> None:
        """Initializes Cloudinary configuration from application settings."""
        if cls.is_configured():
            cloudinary.config(
                cloud_name=settings.CLOUDINARY_CLOUD_NAME,
                api_key=settings.CLOUDINARY_API_KEY,
                api_secret=settings.CLOUDINARY_API_SECRET,
                secure=True,
            )

    @classmethod
    def upload_resume(
        cls,
        file_bytes: bytes,
        filename: str,
        student_id: uuid.UUID,
        resume_id: Optional[uuid.UUID] = None,
    ) -> Dict[str, Any]:
        """Uploads a student resume as an authenticated raw asset.

        Resumes contain sensitive PII and are uploaded with type='authenticated'
        to ensure they are not publicly accessible on the internet without a
        cryptographically signed URL.

        Returns:
            dict containing public_id, secure_url, bytes, format, etc.
        """
        if not cls.is_configured():
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Cloudinary storage service is not configured on this server.",
            )

        cls._initialize()
        r_id = resume_id or uuid.uuid4()
        sanitized_name = re.sub(r"[^a-zA-Z0-9_\-\.]", "_", filename)
        public_id = f"hirenza/resumes/{student_id}/{r_id}_{sanitized_name}"

        try:
            result = cloudinary.uploader.upload(
                file_bytes,
                resource_type="raw",
                type="authenticated",
                public_id=public_id,
                overwrite=True,
            )
            return {
                "public_id": result.get("public_id", public_id),
                "secure_url": result.get("secure_url"),
                "bytes": result.get("bytes", len(file_bytes)),
                "format": result.get("format", ""),
                "resource_type": "raw",
                "type": "authenticated",
            }
        except Exception as exc:
            logger.error("Cloudinary resume upload failed: %s", exc)
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Failed to upload resume to cloud storage: {str(exc)}",
            )

    @classmethod
    def generate_signed_resume_url(
        cls,
        public_id: str,
        expires_in_seconds: int = 300,
    ) -> str:
        """Generates a cryptographically signed, time-limited URL for a resume asset.

        Default expiration: 300 seconds (5 minutes).
        """
        if not cls.is_configured():
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Cloudinary storage service is not configured on this server.",
            )

        cls._initialize()
        try:
            expires_at = int(time.time()) + expires_in_seconds
            signed_url, _ = cloudinary.utils.cloudinary_url(
                public_id,
                resource_type="raw",
                type="authenticated",
                sign_url=True,
                expires_at=expires_at,
            )
            return signed_url
        except Exception as exc:
            logger.error("Failed to generate signed Cloudinary resume URL: %s", exc)
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Failed to generate secure resume download link: {str(exc)}",
            )

    @classmethod
    def upload_company_logo(
        cls,
        file_bytes: bytes,
        filename: str,
        officer_id: uuid.UUID,
    ) -> Dict[str, Any]:
        """Uploads a company logo as an optimized public image.

        Company logos are non-sensitive public assets, optimized for responsive web delivery.

        Returns:
            dict containing public_id, secure_url, format, etc.
        """
        if not cls.is_configured():
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Cloudinary storage service is not configured on this server.",
            )

        cls._initialize()
        asset_id = uuid.uuid4().hex[:12]
        public_id = f"hirenza/company_logos/logo_{asset_id}"

        try:
            result = cloudinary.uploader.upload(
                file_bytes,
                resource_type="image",
                type="upload",
                public_id=public_id,
                overwrite=True,
                transformation=[
                    {"width": 400, "height": 400, "crop": "limit"},
                    {"quality": "auto", "fetch_format": "auto"},
                ],
            )
            return {
                "public_id": result.get("public_id", public_id),
                "secure_url": result.get("secure_url"),
                "bytes": result.get("bytes", len(file_bytes)),
                "format": result.get("format", "png"),
                "resource_type": "image",
                "type": "upload",
            }
        except Exception as exc:
            logger.error("Cloudinary company logo upload failed: %s", exc)
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Failed to upload company logo to cloud storage: {str(exc)}",
            )

    @classmethod
    def delete_asset(
        cls,
        public_id: str,
        resource_type: str = "image",
        delivery_type: str = "upload",
    ) -> bool:
        """Deletes an asset from Cloudinary storage if it exists."""
        if not cls.is_configured() or not public_id:
            return False

        cls._initialize()
        try:
            res = cloudinary.uploader.destroy(
                public_id,
                resource_type=resource_type,
                type=delivery_type,
            )
            return res.get("result") in ["ok", "not found"]
        except Exception as exc:
            logger.warning("Failed to delete Cloudinary asset '%s': %s", public_id, exc)
            return False
