"""
Test settings for ChildMind.

Uses SQLite to avoid MySQL test database privilege requirements in local/CI runs.
"""

from .settings import *  # noqa: F401,F403


DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": BASE_DIR / "test_db.sqlite3",
    }
}

PASSWORD_HASHERS = [
    "django.contrib.auth.hashers.MD5PasswordHasher",
]

EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"

if "testserver" not in ALLOWED_HOSTS:
    ALLOWED_HOSTS.append("testserver")
