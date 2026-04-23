from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from app.core.security import decode_token
from app.db.firestore import db, USERS

security = HTTPBearer()

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    """
    FastAPI dependency to get the currently authenticated user.
    Extracts Bearer token, validates it, and fetches the user from Firestore.
    """
    token = credentials.credentials
    user_id = decode_token(token, expected_type="access")

    # Fetch user from Firestore
    doc = db().collection(USERS).document(user_id).get()
    if not doc.exists:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    user_data = doc.to_dict()
    user_data["id"] = doc.id
    return user_data