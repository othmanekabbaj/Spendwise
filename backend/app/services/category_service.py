from datetime import datetime, timezone
from fastapi import HTTPException, status
from typing import List, Optional

from app.db.firestore import db, CATEGORIES
from app.models.schemas import CategoryCreate, CategoryUpdate, CategoryOut
from google.cloud.firestore_v1.base_query import FieldFilter
import logging

logger = logging.getLogger("api")

# Default expense categories
EXPENSE_DEFAULTS = [
    {"name": "Food",          "color": "#F59E0B", "icon": "🍔", "type": "expense"},
    {"name": "Transport",     "color": "#3B82F6", "icon": "🚗", "type": "expense"},
    {"name": "Shopping",      "color": "#EC4899", "icon": "🛍️", "type": "expense"},
    {"name": "Bills",         "color": "#6366F1", "icon": "💡", "type": "expense"},
    {"name": "Health",        "color": "#10B981", "icon": "🏥", "type": "expense"},
    {"name": "Entertainment", "color": "#F97316", "icon": "🎉", "type": "expense"},
    {"name": "Education",     "color": "#8B5CF6", "icon": "📚", "type": "expense"},
    {"name": "Travel",        "color": "#06B6D4", "icon": "✈️", "type": "expense"},
    {"name": "Other",         "color": "#9CA3AF", "icon": "🗂️", "type": "expense"},
]

# Default income categories
INCOME_DEFAULTS = [
    {"name": "Salary",     "color": "#10B981", "icon": "💰", "type": "income"},
    {"name": "Freelance",  "color": "#3B82F6", "icon": "💼", "type": "income"},
    {"name": "Investment", "color": "#6366F1", "icon": "📈", "type": "income"},
    {"name": "Gift",       "color": "#F97316", "icon": "🎁", "type": "income"},
    {"name": "Rental",     "color": "#8B5CF6", "icon": "🏠", "type": "income"},
]

DEFAULT_CATEGORIES = EXPENSE_DEFAULTS + INCOME_DEFAULTS


def _category_doc_to_out(category_id: str, data: dict) -> CategoryOut:
    return CategoryOut(
        id=category_id,
        user_id=data["user_id"],
        name=data["name"],
        color=data.get("color", "#6366f1"),
        icon=data.get("icon"),
        description=data.get("description"),
        type=data.get("type", "both"),
        created_at=data.get("created_at"),
        updated_at=data.get("updated_at"),
    )


async def _seed_user_default_categories(user_id: str) -> None:
    firestore = db()
    docs = (
        firestore.collection(CATEGORIES)
        .where(filter=FieldFilter("user_id", "==", user_id))
        .get()
    )

    existing_cats = {doc.to_dict().get("name"): doc for doc in docs}
    now = datetime.now(timezone.utc)

    # 1. Surgical Migration: Ensure every existing category has a 'type'
    default_types = {c["name"]: c["type"] for c in DEFAULT_CATEGORIES}
    
    for name, doc in existing_cats.items():
        data = doc.to_dict()
        if "type" not in data:
            # Assign correct type if it matches a default name, else 'both'
            new_type = default_types.get(name, "both")
            doc.reference.update({"type": new_type, "updated_at": now})
            logger.info(f"Migrated category '{name}' for user {user_id} to type '{new_type}'")

    # 2. Presence Check: Ensure all default categories exist
    for default_cat in DEFAULT_CATEGORIES:
        if default_cat["name"] not in existing_cats:
            category_data = {
                "user_id": user_id,
                "name": default_cat["name"],
                "color": default_cat["color"],
                "icon": default_cat["icon"],
                "description": default_cat.get("description"),
                "type": default_cat["type"],
                "created_at": now,
                "updated_at": now,
            }
            firestore.collection(CATEGORIES).add(category_data)
            logger.info(f"Seeded missing default category '{default_cat['name']}' for user {user_id}")


async def create_category(user_id: str, payload: CategoryCreate) -> CategoryOut:
    firestore = db()

    now = datetime.now(timezone.utc)
    category_data = {
        "user_id": user_id,
        "name": payload.name,
        "color": payload.color,
        "icon": payload.icon,
        "description": payload.description,
        "type": payload.type,
        "created_at": now,
        "updated_at": now,
    }

    _, doc_ref = firestore.collection(CATEGORIES).add(category_data)
    category_id = doc_ref.id

    return _category_doc_to_out(category_id, category_data)


async def get_categories(
    user_id: str,
    type_filter: Optional[str] = None,
) -> List[CategoryOut]:
    await _seed_user_default_categories(user_id)

    firestore = db()
    query = (
        firestore.collection(CATEGORIES)
        .where(filter=FieldFilter("user_id", "==", user_id))
    )
    docs = query.get()

    categories = [
        _category_doc_to_out(doc.id, doc.to_dict()) for doc in docs
    ]

    # Filter by type if requested (expense/income show their own + "both")
    if type_filter in ("expense", "income"):
        categories = [c for c in categories if c.type in (type_filter, "both")]

    # Sort locally — custom categories (newest) first, then alphabetical
    # Fallback to a very old date for categories missing created_at to avoid type errors
    epoch = datetime(1970, 1, 1, tzinfo=timezone.utc)
    categories.sort(key=lambda cat: (cat.created_at or epoch), reverse=True)
    return categories


async def get_category(user_id: str, category_id: str) -> CategoryOut:
    firestore = db()

    doc = firestore.collection(CATEGORIES).document(category_id).get()
    if not doc.exists:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Category not found",
        )

    data = doc.to_dict()
    if data["user_id"] != user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to access this category",
        )

    return _category_doc_to_out(category_id, data)


async def update_category(user_id: str, category_id: str, payload: CategoryUpdate) -> CategoryOut:
    firestore = db()

    doc_ref = firestore.collection(CATEGORIES).document(category_id)
    doc = doc_ref.get()
    if not doc.exists:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Category not found",
        )

    data = doc.to_dict()
    if data["user_id"] != user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to update this category",
        )

    update_data = {}
    if payload.name is not None:
        update_data["name"] = payload.name
    if payload.color is not None:
        update_data["color"] = payload.color
    if payload.icon is not None:
        update_data["icon"] = payload.icon
    if payload.description is not None:
        update_data["description"] = payload.description
    if payload.type is not None:
        update_data["type"] = payload.type

    if update_data:
        update_data["updated_at"] = datetime.now(timezone.utc)
        doc_ref.update(update_data)

    updated_doc = doc_ref.get()
    return _category_doc_to_out(category_id, updated_doc.to_dict())


async def delete_category(user_id: str, category_id: str) -> None:
    firestore = db()

    doc_ref = firestore.collection(CATEGORIES).document(category_id)
    doc = doc_ref.get()
    if not doc.exists:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Category not found",
        )

    data = doc.to_dict()
    if data["user_id"] != user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to delete this category",
        )

    doc_ref.delete()