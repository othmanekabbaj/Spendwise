from datetime import datetime, timezone
from fastapi import HTTPException, status

from app.db.firestore import db, BUDGETS, TRANSACTIONS
from google.cloud.firestore_v1.base_query import FieldFilter
from app.models.schemas import BudgetCreate, BudgetUpdate, BudgetOut
import logging
import traceback

logger = logging.getLogger("api")


def _doc_to_out(doc_id: str, data: dict, spends: dict[str, int]) -> BudgetOut:
    spend = spends.get(data["category"], 0)
    return BudgetOut(
        id=doc_id,
        user_id=data["user_id"],
        category=data["category"],
        limit_amount_centimes=data["limit_amount_centimes"],
        period=data.get("period", "monthly"),
        alert_at=data.get("alert_at", 0.8),
        start_date=data.get("start_date"),
        current_spend_centimes=spend,
        created_at=data["created_at"],
        updated_at=data["updated_at"],
    )


async def _get_all_category_spends(user_id: str) -> dict[str, int]:
    """Fetch all transactions for the current month once and group by category."""
    now = datetime.now(timezone.utc)
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)

    docs = (
        db()
        .collection(TRANSACTIONS)
        .where(filter=FieldFilter("user_id", "==", user_id))
        .get()
    )

    spends = {}
    for d in docs:
        data = d.to_dict()
        # Filter for expenses and current month in memory to avoid needing any composite indexes
        if data.get("type") != "expense":
            continue
            
        dt = data.get("date")
        if not dt or dt < month_start:
            continue
            
        cat = data.get("category")
        amt = data.get("amount_centimes", 0)
        if cat:
            spends[cat] = spends.get(cat, 0) + amt
    return spends


async def create_budget(user_id: str, payload: BudgetCreate) -> BudgetOut:
    # Prevent duplicate budgets for the same category
    existing = (
        db()
        .collection(BUDGETS)
        .where(filter=FieldFilter("user_id", "==", user_id))
        .where(filter=FieldFilter("category", "==", payload.category))
        .limit(1)
        .get()
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"A budget for '{payload.category}' already exists.",
        )

    now = datetime.now(timezone.utc)
    data = {
        "user_id": user_id,
        "category": payload.category,
        "limit_amount_centimes": payload.limit_amount_centimes,
        "period": payload.period,
        "alert_at": payload.alert_at,
        "start_date": payload.start_date or now,
        "created_at": now,
        "updated_at": now,
    }

    _, doc_ref = db().collection(BUDGETS).add(data)
    spends = await _get_all_category_spends(user_id)
    return _doc_to_out(doc_ref.id, data, spends)


async def list_budgets(user_id: str) -> list[BudgetOut]:
    try:
        docs = db().collection(BUDGETS).where(filter=FieldFilter("user_id", "==", user_id)).get()
        spends = await _get_all_category_spends(user_id)
        return [_doc_to_out(d.id, d.to_dict(), spends) for d in docs]
    except Exception as e:
        logger.error(f"[BudgetService] Failed to list budgets for user {user_id}: {str(e)}")
        raise e


async def get_budget(user_id: str, budget_id: str) -> BudgetOut:
    doc = db().collection(BUDGETS).document(budget_id).get()
    if not doc.exists:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Budget not found.")
    data = doc.to_dict()
    if data["user_id"] != user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")
    spends = await _get_all_category_spends(user_id)
    return _doc_to_out(doc.id, data, spends)


async def update_budget(user_id: str, budget_id: str, payload: BudgetUpdate) -> BudgetOut:
    doc_ref = db().collection(BUDGETS).document(budget_id)
    doc = doc_ref.get()
    if not doc.exists:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Budget not found.")
    data = doc.to_dict()
    if data["user_id"] != user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    updates = payload.model_dump(exclude_none=True)
    updates["updated_at"] = datetime.now(timezone.utc)
    doc_ref.update(updates)
    spends = await _get_all_category_spends(user_id)
    return _doc_to_out(budget_id, {**data, **updates}, spends)


async def delete_budget(user_id: str, budget_id: str) -> None:
    doc_ref = db().collection(BUDGETS).document(budget_id)
    doc = doc_ref.get()
    if not doc.exists:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Budget not found.")
    data = doc.to_dict()
    if data["user_id"] != user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")
    doc_ref.delete()