from fastapi import APIRouter, Depends, status, HTTPException
from app.models.schemas import (
    UserCreate,
    UserLogin,
    AuthResponse,
    AccessTokenResponse,
    TokenRefreshRequest,
    UserOut,
)
from app.services import auth_service
from app.middleware.auth import get_current_user

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
async def register(payload: UserCreate):
    """Create a new account. Returns user + access + refresh tokens."""
    return await auth_service.register(payload)


@router.post("/login", response_model=AuthResponse)
async def login(payload: UserLogin):
    """Authenticate with email + password. Returns user + access + refresh tokens."""
    return await auth_service.login(payload)


@router.post("/refresh", response_model=AccessTokenResponse)
async def refresh(payload: TokenRefreshRequest):
    """Exchange a valid refresh token for a new access token."""
    return await auth_service.refresh_access_token(payload.refresh_token)


@router.get("/me", response_model=UserOut)
async def me(current_user: dict = Depends(get_current_user)):
    """Return the authenticated user's profile."""
    return UserOut(
        id=current_user["id"],
        email=current_user["email"],
        first_name=current_user.get("first_name", ""),
        last_name=current_user.get("last_name", ""),
        city=current_user.get("city", ""),
        country=current_user.get("country", ""),
        display_name=current_user.get("display_name"),
        currency=current_user.get("currency", "MAD"),
        locale=current_user.get("locale", "fr-MA"),
        created_at=current_user.get("created_at"),
    )