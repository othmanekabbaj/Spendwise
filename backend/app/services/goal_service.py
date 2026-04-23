from datetime import datetime, timezone
from fastapi import HTTPException, status

from app.db.firestore import db, GOALS, TRANSACTIONS
from google.cloud.firestore_v1.base_query import FieldFilter
from app.models.schemas import GoalCreate, GoalUpdate, GoalOut, GoalContribution, TransactionCreate
from app.services import transaction_service


def _doc_to_out(doc_id: str, data: dict) -> GoalOut:
    return GoalOut(
        id=doc_id,
        user_id=data["user_id"],
        title=data["title"],
        target_amount_centimes=data["target_amount_centimes"],
        current_amount_centimes=data.get("current_amount_centimes", 0),
        deadline=data.get("deadline"),
        status=data.get("status", "active"),
        projected_completion_date=data.get("projected_completion_date"),
        created_at=data["created_at"],
        updated_at=data["updated_at"],
    )


async def create_goal(user_id: str, payload: GoalCreate) -> GoalOut:
    now = datetime.now(timezone.utc)
    data = {
        "user_id": user_id,
        "title": payload.title,
        "target_amount_centimes": payload.target_amount_centimes,
        "current_amount_centimes": 0,
        "deadline": payload.deadline,
        "status": "active",
        "projected_completion_date": None,
        "created_at": now,
        "updated_at": now,
    }
    _, doc_ref = db().collection(GOALS).add(data)
    return _doc_to_out(doc_ref.id, data)


async def list_goals(user_id: str) -> list[GoalOut]:
    docs = (
        db()
        .collection(GOALS)
        .where(filter=FieldFilter("user_id", "==", user_id))
        .order_by("created_at", direction="DESCENDING")
        .get()
    )
    return [_doc_to_out(d.id, d.to_dict()) for d in docs]


async def get_goal(user_id: str, goal_id: str) -> GoalOut:
    doc = db().collection(GOALS).document(goal_id).get()
    if not doc.exists:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Goal not found.")
    data = doc.to_dict()
    if data["user_id"] != user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")
    return _doc_to_out(doc.id, data)


async def update_goal(user_id: str, goal_id: str, payload: GoalUpdate) -> GoalOut:
    doc_ref = db().collection(GOALS).document(goal_id)
    doc = doc_ref.get()
    if not doc.exists:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Goal not found.")
    data = doc.to_dict()
    if data["user_id"] != user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    updates = payload.model_dump(exclude_none=True)
    updates["updated_at"] = datetime.now(timezone.utc)

    # Auto-complete if current >= target
    current = updates.get("current_amount_centimes", data.get("current_amount_centimes", 0))
    target = updates.get("target_amount_centimes", data["target_amount_centimes"])
    if current >= target and "status" not in updates:
        updates["status"] = "completed"

    doc_ref.update(updates)
    return _doc_to_out(goal_id, {**data, **updates})


async def delete_goal(user_id: str, goal_id: str) -> None:
    doc_ref = db().collection(GOALS).document(goal_id)
    doc = doc_ref.get()
    if not doc.exists:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Goal not found.")
    data = doc.to_dict()
    if data["user_id"] != user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    # ── Cleanup linked transactions ──
    batch = db().batch()
    # Find transactions for this goal
    # Note: Performance is fine for typical goal contribution counts (a few dozen)
    tx_query = db().collection(TRANSACTIONS).where(filter=FieldFilter("goal_id", "==", goal_id)).get()
    for tx in tx_query:
        batch.delete(tx.reference)

    # Delete the goal itself
    batch.delete(doc_ref)
    batch.commit()


async def sync_goal_progress(goal_id: str, delta_centimes: int) -> None:
    """Update goal progress by a delta. Handles status auto-completion."""
    doc_ref = db().collection(GOALS).document(goal_id)
    doc = doc_ref.get()
    if not doc.exists:
        return

    data = doc.to_dict()
    current = data.get("current_amount_centimes", 0) + delta_centimes
    target = data["target_amount_centimes"]
    
    updates = {
        "current_amount_centimes": max(0, current),
        "updated_at": datetime.now(timezone.utc),
    }

    # Auto-status
    if current >= target:
        updates["status"] = "completed"
    elif current < target and data.get("status") == "completed":
        updates["status"] = "active"

    doc_ref.update(updates)


async def contribute_to_goal(
    user_id: str, goal_id: str, payload: GoalContribution
) -> GoalOut:
    doc_ref = db().collection(GOALS).document(goal_id)
    doc = doc_ref.get()
    if not doc.exists:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Goal not found.")
    data = doc.to_dict()
    if data["user_id"] != user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    # 0. Check net balance
    net_balance = await transaction_service.get_net_balance(user_id)
    if payload.amount_centimes > net_balance:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Insufficient balance. Your current balance is {net_balance/100:.2f} MAD.",
        )

    # 1. Update goal amount & status via helper
    await sync_goal_progress(goal_id, payload.amount_centimes)

    # 3. Create a transaction of type expense
    await transaction_service.create_transaction(
        user_id=user_id,
        payload=TransactionCreate(
            amount_centimes=payload.amount_centimes,
            currency="MAD",
            type="expense",
            category="Savings",
            merchant_name=f"Goal: {data['title']}",
            date=datetime.now(timezone.utc),
            description=f"Contribution to {data['title']}",
            goal_id=goal_id,
        ),
    )

    # Reload data for output
    updated_data = doc_ref.get().to_dict()
    return _doc_to_out(goal_id, updated_data)