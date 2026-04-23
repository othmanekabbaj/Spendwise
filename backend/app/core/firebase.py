import base64
import json
import firebase_admin
from firebase_admin import credentials, firestore
from app.core.config import settings

_db = None


def _init_firebase() -> None:
    """Initialise Firebase Admin SDK exactly once."""
    if firebase_admin._apps:
        return

    if settings.FIREBASE_SERVICE_ACCOUNT_PATH:
        cred = credentials.Certificate(settings.FIREBASE_SERVICE_ACCOUNT_PATH)
    elif settings.FIREBASE_SERVICE_ACCOUNT_BASE64:
        sa_json = base64.b64decode(settings.FIREBASE_SERVICE_ACCOUNT_BASE64).decode()
        sa_dict = json.loads(sa_json)
        cred = credentials.Certificate(sa_dict)
    else:
        raise RuntimeError(
            "Firebase credentials not configured. "
            "Set FIREBASE_SERVICE_ACCOUNT_PATH or FIREBASE_SERVICE_ACCOUNT_BASE64 in .env"
        )

    firebase_admin.initialize_app(cred, {"projectId": settings.FIREBASE_PROJECT_ID})


def get_db() -> firestore.Client:
    """Return a singleton Firestore client."""
    global _db
    if _db is None:
        _init_firebase()
        _db = firestore.client()
    return _db