from datetime import datetime, timezone
from fastapi import HTTPException, status

from app.core.security import (
    hash_password,
    verify_password,
    create_access_token,
    create_refresh_token,
    decode_token,
)
from app.db.firestore import db, USERS
from app.models.schemas import UserCreate, UserLogin, UserOut, AuthResponse, AccessTokenResponse
from app.services import category_service
from google.cloud.firestore_v1.base_query import FieldFilter
import logging

logger = logging.getLogger("api")


def _user_doc_to_out(user_id: str, data: dict) -> UserOut:
    # Build a fallback display name: first + last, or email
    first_last = f"{data.get('first_name', '')} {data.get('last_name', '')}".strip()
    fallback_name = first_last or data.get("email", "User")
    
    return UserOut(
        id=user_id,
        email=data["email"],
        first_name=data.get("first_name", ""),
        last_name=data.get("last_name", ""),
        city=data.get("city", ""),
        country=data.get("country", ""),
        display_name=data.get("display_name") or fallback_name,
        currency=data.get("currency", "MAD"),
        locale=data.get("locale", "fr-MA"),
        created_at=data.get("created_at"),
    )


async def register(payload: UserCreate) -> AuthResponse:
    firestore = db()

    # Check if email already exists
    existing = (
        firestore.collection(USERS)
        .where(filter=FieldFilter("email", "==", payload.email))
        .limit(1)
        .get()
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    now = datetime.now(timezone.utc)
    user_data = {
        "email": payload.email,
        "first_name": payload.first_name,
        "last_name": payload.last_name,
        "city": payload.city,
        "country": payload.country,
        "display_name": payload.display_name or f"{payload.first_name} {payload.last_name}",
        "currency": payload.currency,
        "locale": payload.locale,
        "hashed_password": hash_password(payload.password),
        "onboarding_complete": False,
        "preferences": {
            "theme": "light",
            "budget_alert_pct": 0.8,
            "notifications": True,
        },
        "created_at": now,
        "updated_at": now,
    }

    # Let Firestore auto-generate the document ID
    _, doc_ref = firestore.collection(USERS).add(user_data)
    user_id = doc_ref.id

    # Seed default categories for this new user so they exist in Firestore.
    await category_service._seed_user_default_categories(user_id)

    access_token = create_access_token(user_id)
    refresh_token = create_refresh_token(user_id)

    return AuthResponse(
        user=_user_doc_to_out(user_id, user_data),
        access_token=access_token,
        refresh_token=refresh_token,
    )


async def login(payload: UserLogin) -> AuthResponse:
    firestore = db()

    docs = (
        firestore.collection(USERS)
        .where(filter=FieldFilter("email", "==", payload.email))
        .limit(1)
        .get()
    )

    if not docs:
        logger.warning(f"Login failed: User with email {payload.email} not found.")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    doc = docs[0]
    data = doc.to_dict()

    if not verify_password(payload.password, data["hashed_password"]):
        logger.warning(f"Login failed: Incorrect password for user {payload.email}.")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    user_id = doc.id
    access_token = create_access_token(user_id)
    refresh_token = create_refresh_token(user_id)

    return AuthResponse(
        user=_user_doc_to_out(user_id, data),
        access_token=access_token,
        refresh_token=refresh_token,
    )


async def refresh_access_token(refresh_token: str) -> AccessTokenResponse:
    # decode_token will raise 401 if invalid or wrong type
    user_id = decode_token(refresh_token, expected_type="refresh")

    # Verify user still exists
    doc = db().collection(USERS).document(user_id).get()
    if not doc.exists:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found.",
        )

    return AccessTokenResponse(access_token=create_access_token(user_id))