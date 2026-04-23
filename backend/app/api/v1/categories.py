from fastapi import APIRouter, Depends, status, HTTPException
from typing import List, Optional
from pydantic import BaseModel
from app.middleware.auth import get_current_user
from app.services import category_service
from app.models.schemas import CategoryCreate, CategoryUpdate, CategoryOut

router = APIRouter(prefix="/categories", tags=["categories"])

class CategorySuggestion(BaseModel):
    category: str
    confidence: float

@router.get("/suggest", response_model=CategorySuggestion)
async def suggest_category(
    q: str,
    current_user: dict = Depends(get_current_user)
):
    """
    Suggests a spending category based on the merchant name.
    """
    q_lower = q.lower()
    
    # ── Basic Keyword Matcher ──
    # In a real app, this would be a ML model or a larger database
    mapping = {
        "marjane": "food",
        "carrefour": "food",
        "bim": "food",
        "mcdonald": "food",
        "kfc": "food",
        "starbucks": "food",
        "glovo": "food",
        
        "iam": "bills",
        "orange": "bills",
        "inwi": "bills",
        "lydec": "bills",
        "radeema": "bills",
        
        "careem": "transport",
        "heetch": "transport",
        "indriver": "transport",
        "shell": "transport",
        "afriquia": "transport",
        "total": "transport",
        
        "zara": "shopping",
        "hm": "shopping",
        "amazon": "shopping",
        "jumia": "shopping",
        
        "netflix": "entertainment",
        "spotify": "entertainment",
        "cinema": "entertainment",
    }
    
    suggested = "food" # Default safety
    confidence = 0.5
    
    for key, cat in mapping.items():
        if key in q_lower:
            suggested = cat
            confidence = 0.9
            break
            
    return CategorySuggestion(category=suggested, confidence=confidence)


@router.post("", response_model=CategoryOut, status_code=status.HTTP_201_CREATED)
async def create_category(
    payload: CategoryCreate,
    current_user: dict = Depends(get_current_user)
):
    """Create a new category."""
    return await category_service.create_category(current_user["id"], payload)


@router.get("", response_model=List[CategoryOut])
async def get_categories(
    type: Optional[str] = None,
    current_user: dict = Depends(get_current_user),
):
    """Get all categories for the current user, optionally filtered by type."""
    return await category_service.get_categories(current_user["id"], type_filter=type)


@router.get("/{category_id}", response_model=CategoryOut)
async def get_category(
    category_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get a specific category by ID."""
    return await category_service.get_category(current_user["id"], category_id)


@router.put("/{category_id}", response_model=CategoryOut)
async def update_category(
    category_id: str,
    payload: CategoryUpdate,
    current_user: dict = Depends(get_current_user)
):
    """Update a category."""
    return await category_service.update_category(current_user["id"], category_id, payload)


@router.delete("/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_category(
    category_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Delete a category."""
    await category_service.delete_category(current_user["id"], category_id)
