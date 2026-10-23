"""Transactional email service for Hirenza Backend.

Handles SMTP-based password reset and notification delivery with graceful
unconfigured detection and security safeguards.
"""

from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
import logging
import smtplib
from typing import Tuple

from app.core.config import settings

logger = logging.getLogger("hirenza.email")


def is_smtp_configured() -> bool:
    """Checks whether a valid, non-placeholder SMTP server configuration is present in settings."""
    if not settings.SMTP_HOST or not settings.SMTP_HOST.strip():
        return False
    host = settings.SMTP_HOST.strip().lower()
    # Reject common placeholder domains
    if any(placeholder in host for placeholder in ("example.com", "your-smtp", "your-provider", "dummy", "localhost")):
        return False
    if settings.SMTP_USERNAME:
        u = settings.SMTP_USERNAME.strip().lower()
        if u in ("smtp_user", "your_username", "your-username"):
            return False
    if settings.SMTP_PASSWORD:
        p = settings.SMTP_PASSWORD.strip().lower()
        if p in ("smtp_password", "your_password", "your-password", "re_your_api_key", "your_api_key"):
            return False
    return True



def send_password_reset_email(to_email: str, reset_link: str) -> Tuple[bool, str]:
    """Dispatches a password reset email to the recipient with an active reset link.

    Returns:
        Tuple of (success: bool, detail: str).
    """
    if not is_smtp_configured():
        logger.warning(
            "SMTP is not configured (SMTP_HOST is empty). Cannot dispatch reset link to %s.",
            to_email,
        )
        return False, "SMTP email delivery service is not configured on this server."

    msg = MIMEMultipart("alternative")
    msg["Subject"] = "Hirenza — Reset Your Account Password"
    msg["From"] = f"Hirenza Campus Placement <{settings.SMTP_FROM_EMAIL}>"
    msg["To"] = to_email

    text_content = f"""Hello,

We received a request to reset the password for your Hirenza campus placement account ({to_email}).

To choose a new password, visit the link below:
{reset_link}

This link is single-use and will expire in {settings.RESET_TOKEN_EXPIRE_MINUTES} minutes.
If you did not make this request, you can safely ignore this email; your existing password will remain unchanged.

Best regards,
Hirenza Placement & Career Cell
"""

    html_content = f"""<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body {{
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      margin: 0;
      padding: 0;
      background-color: #F5F7FB;
      color: #181818;
    }}
    .container {{
      max-width: 560px;
      margin: 40px auto;
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 20px;
      overflow: hidden;
      box-shadow: 0 10px 25px -5px rgba(1, 25, 64, 0.08);
    }}
    .header {{
      background: linear-gradient(135deg, #011940 0%, #072658 100%);
      padding: 32px 40px;
      text-align: center;
    }}
    .logo-badge {{
      display: inline-block;
      width: 44px;
      height: 44px;
      background: #FBB72E;
      border-radius: 12px;
      line-height: 44px;
      font-weight: 800;
      color: #011940;
      font-size: 20px;
      margin-bottom: 12px;
    }}
    .header h1 {{
      color: #FFFFFF;
      margin: 0;
      font-size: 22px;
      font-weight: 800;
      letter-spacing: -0.5px;
    }}
    .content {{
      padding: 36px 40px;
      line-height: 1.6;
      font-size: 14px;
      color: #475569;
    }}
    .btn {{
      display: inline-block;
      background-color: #011940;
      color: #FFFFFF !important;
      text-decoration: none;
      padding: 13px 30px;
      border-radius: 12px;
      font-weight: 700;
      font-size: 14px;
      margin: 20px 0;
      box-shadow: 0 4px 12px rgba(1, 25, 64, 0.2);
    }}
    .footer {{
      padding: 24px 40px;
      background: #F8FAFC;
      border-top: 1px solid #E2E8F0;
      font-size: 11px;
      color: #94A3B8;
      text-align: center;
    }}
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="logo-badge">H</div>
      <h1>Hirenza Placement Portal</h1>
    </div>
    <div class="content">
      <p style="font-size: 16px; font-weight: 700; color: #011940; margin-top: 0;">Password Reset Request</p>
      <p>Hello,</p>
      <p>We received a request to reset the password associated with your registered email address (<strong>{to_email}</strong>).</p>
      <div style="text-align: center; margin: 28px 0;">
        <a href="{reset_link}" class="btn" target="_blank">Reset Password</a>
      </div>
      <p style="font-size: 12px; color: #64748B;">
        Or paste this link into your browser:<br>
        <span style="word-break: break-all; color: #011940;">{reset_link}</span>
      </p>
      <p style="font-size: 12px; color: #64748B;">
        This single-use link will expire in <strong>{settings.RESET_TOKEN_EXPIRE_MINUTES} minutes</strong>. If you did not make this request, you can safely disregard this email.
      </p>
    </div>
    <div class="footer">
      &copy; Hirenza &bull; AI-Powered Campus Placement & Career Intelligence Platform
    </div>
  </div>
</body>
</html>
"""

    msg.attach(MIMEText(text_content, "plain"))
    msg.attach(MIMEText(html_content, "html"))

    try:
        server = smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=12)
        if settings.SMTP_USE_TLS:
            server.starttls()
        if settings.SMTP_USERNAME and settings.SMTP_PASSWORD:
            server.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD)
        server.send_message(msg)
        server.quit()
        logger.info("Successfully sent password reset email to %s", to_email)
        return True, "Password reset email sent."
    except Exception as exc:
        logger.error("Failed to send password reset email to %s: %s", to_email, str(exc))
        return False, f"Failed to deliver email: {str(exc)}"
