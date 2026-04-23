from datetime import datetime, timezone, timedelta
from typing import Optional
from fastapi import HTTPException, status

from app.db.firestore import db, TRANSACTIONS, GOALS, CATEGORIES
from google.cloud.firestore_v1.base_query import FieldFilter
from app.models.schemas import (
    TransactionCreate,
    TransactionUpdate,
    TransactionOut,
    TransactionListResponse,
    TransactionSummaryResponse,
    MonthlyTrendItem,
    CategoryBreakdownItem,
)


def _normalize_merchant(name: str) -> str:
    """Basic normalization — lowercase, strip extra spaces."""
    return " ".join(name.lower().split())


def _doc_to_out(doc_id: str, data: dict) -> TransactionOut:
    return TransactionOut(
        id=doc_id,
        user_id=data["user_id"],
        amount_centimes=data["amount_centimes"],
        currency=data.get("currency", "MAD"),
        type=data["type"],
        category=data["category"],
        subcategory=data.get("subcategory"),
        merchant_name=data["merchant_name"],
        merchant_normalized=data.get("merchant_normalized"),
        description=data.get("description"),
        date=data["date"],
        emotion_tag=data.get("emotion_tag"),
        is_recurring=data.get("is_recurring", False),
        frequency=data.get("frequency"),
        interval=data.get("interval", 1),
        end_date=data.get("end_date"),
        anomaly_score=data.get("anomaly_score"),
        anomaly_explained=data.get("anomaly_explained"),
        embedding_id=data.get("embedding_id"),
        created_at=data["created_at"],
        updated_at=data["updated_at"],
        goal_id=data.get("goal_id"),
    )


async def create_transaction(
    user_id: str, payload: TransactionCreate
) -> TransactionOut:
    now = datetime.now(timezone.utc)
    data = {
        "user_id": user_id,
        "amount_centimes": payload.amount_centimes,
        "currency": payload.currency,
        "type": payload.type,
        "category": payload.category,
        "subcategory": payload.subcategory,
        "merchant_name": payload.merchant_name,
        "merchant_normalized": _normalize_merchant(payload.merchant_name),
        "description": payload.description,
        "date": payload.date,
        "emotion_tag": payload.emotion_tag,
        "is_recurring": payload.is_recurring,
        "frequency": payload.frequency,
        "interval": payload.interval,
        "end_date": payload.end_date,
        "goal_id": payload.goal_id,
        "source": "manual",
        # AI fields — populated async later
        "anomaly_score": None,
        "anomaly_explained": None,
        "embedding_id": None,
        "created_at": now,
        "updated_at": now,
    }

    _, doc_ref = db().collection(TRANSACTIONS).add(data)
    return _doc_to_out(doc_ref.id, data)


async def list_transactions(
    user_id: str,
    category: Optional[str] = None,
    tx_type: Optional[str] = None,
    limit: int = 20,
    offset: int = 0,
    year: Optional[int] = None,
    month: Optional[int] = None,
    day: Optional[int] = None,
) -> TransactionListResponse:
    query = db().collection(TRANSACTIONS).where(filter=FieldFilter("user_id", "==", user_id))

    if category:
        query = query.where(filter=FieldFilter("category", "==", category))
    if tx_type:
        query = query.where(filter=FieldFilter("type", "==", tx_type))

    # Date Filtering Logic
    if year:
        if month:
            if day:
                start = datetime(year, month, day, 0, 0, 0, tzinfo=timezone.utc)
                end = datetime(year, month, day, 23, 59, 59, tzinfo=timezone.utc)
            else:
                start = datetime(year, month, 1, 0, 0, 0, tzinfo=timezone.utc)
                if month == 12:
                    end = datetime(year + 1, 1, 1, 0, 0, 0, tzinfo=timezone.utc) - timedelta(seconds=1)
                else:
                    end = datetime(year, month + 1, 1, 0, 0, 0, tzinfo=timezone.utc) - timedelta(seconds=1)
        else:
            start = datetime(year, 1, 1, 0, 0, 0, tzinfo=timezone.utc)
            end = datetime(year, 12, 31, 23, 59, 59, tzinfo=timezone.utc)
            
        query = query.where(filter=FieldFilter("date", ">=", start))
        query = query.where(filter=FieldFilter("date", "<=", end))

    query = query.order_by("date", direction="DESCENDING")
    docs = query.get()
    all_txs = [_doc_to_out(d.id, d.to_dict()) for d in docs]

    total = len(all_txs)
    page = all_txs[offset : offset + limit]

    return TransactionListResponse(
        transactions=page,
        total=total,
        has_more=(offset + limit) < total,
    )


async def get_transaction(user_id: str, tx_id: str) -> TransactionOut:
    doc = db().collection(TRANSACTIONS).document(tx_id).get()

    if not doc.exists:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Transaction not found.")

    data = doc.to_dict()
    if data["user_id"] != user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    return _doc_to_out(doc.id, data)


async def _sync_goal_contribution(goal_id: str, delta_centimes: int) -> None:
    """Updates goal amount by delta. Logic shared by update/delete."""
    goal_ref = db().collection(GOALS).document(goal_id)
    goal_doc = goal_ref.get()
    if not goal_doc.exists:
        return

    goal_data = goal_doc.to_dict()
    current = goal_data.get("current_amount_centimes", 0) + delta_centimes
    target = goal_data["target_amount_centimes"]
    
    updates = {
        "current_amount_centimes": max(0, current),
        "updated_at": datetime.now(timezone.utc),
    }
    # Auto-status
    if current >= target:
        updates["status"] = "completed"
    elif current < target and goal_data.get("status") == "completed":
        updates["status"] = "active"
        
    goal_ref.update(updates)


async def update_transaction(
    user_id: str, tx_id: str, payload: TransactionUpdate
) -> TransactionOut:
    doc_ref = db().collection(TRANSACTIONS).document(tx_id)
    doc = doc_ref.get()

    if not doc.exists:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Transaction not found.")

    data = doc.to_dict()
    if data["user_id"] != user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    # ── 1. Calculate Balance Impact ──
    # Note: 'type' is immutable in TransactionUpdate.
    old_impact = -data["amount_centimes"] if data["type"] == "expense" else data["amount_centimes"]
    
    new_amt = payload.amount_centimes if payload.amount_centimes is not None else data["amount_centimes"]
    new_type = data["type"]
    new_impact = -new_amt if new_type == "expense" else new_amt
    
    impact_delta = new_impact - old_impact # e.g. if expense increases by 10, impact_delta is -10
    
    if impact_delta < 0 and data.get("goal_id"):
        # User is spending MORE on a Goal Saving. Check balance.
        current_balance = await get_net_balance(user_id)
        if abs(impact_delta) > current_balance:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Insufficient balance for goal saving. Modification requires {-impact_delta/100:.2f} MAD more than you have ({current_balance/100:.2f} MAD)."
            )

    # ── 2. Sync with Goal if amount changed ──
    goal_id = data.get("goal_id")
    if goal_id and payload.amount_centimes is not None:
        # Note: We only support amount changes for now.
        amt_delta = payload.amount_centimes - data["amount_centimes"]
        await _sync_goal_contribution(goal_id, amt_delta)

    # ── 3. Perform update ──
    updates = payload.model_dump(exclude_none=True)
    if "merchant_name" in updates:
        updates["merchant_normalized"] = _normalize_merchant(updates["merchant_name"])
    updates["updated_at"] = datetime.now(timezone.utc)

    doc_ref.update(updates)
    updated = {**data, **updates}
    return _doc_to_out(tx_id, updated)


async def delete_transaction(user_id: str, tx_id: str) -> None:
    doc_ref = db().collection(TRANSACTIONS).document(tx_id)
    doc = doc_ref.get()

    if not doc.exists:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Transaction not found.")

    data = doc.to_dict()
    if data["user_id"] != user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    # ── Sync with Goal Progress ──
    goal_id = data.get("goal_id")
    if goal_id:
        await _sync_goal_contribution(goal_id, -data["amount_centimes"])

    doc_ref.delete()


async def get_net_balance(user_id: str) -> int:
    docs = (
        db()
        .collection(TRANSACTIONS)
        .where(filter=FieldFilter("user_id", "==", user_id))
        .get()
    )
    net = 0
    for d in docs:
        data = d.to_dict()
        if data["type"] == "income":
            net += data["amount_centimes"]
        elif data["type"] == "expense":
            net -= data["amount_centimes"]
    return net


async def get_transactions_summary(user_id: str) -> TransactionSummaryResponse:
    # 1. Fetch all transactions & categories
    tx_docs = db().collection(TRANSACTIONS).where(filter=FieldFilter("user_id", "==", user_id)).get()
    cat_docs = db().collection(CATEGORIES).where(filter=FieldFilter("user_id", "==", user_id)).get()
    
    cats_map = {d.to_dict()["name"]: d.to_dict() for d in cat_docs}
    
    # 2. Setup ranges
    now = datetime.now()
    # Trend: Current month + 6 past months
    # We'll use YYYY-MM as keys for grouping
    trend_map = {} # key -> {label, exp: 0, inc: 0, sort: datetime, cat_map: {}}
    
    for i in range(7): # 0..6
        # Subtract months
        m = (now.month - 1 - i) % 12 + 1
        y = now.year + (now.month - 1 - i) // 12
        dt = datetime(y, m, 1)
        label = dt.strftime("%b") # e.g. "Mar"
        key = dt.strftime("%Y-%m")
        trend_map[key] = {"label": label, "exp": 0, "inc": 0, "sort": dt, "cat_map": {}}

    # Category breakdown: Current month only (re-used logic for trend_map)
    curr_key = now.strftime("%Y-%m")
    total_inc = 0
    total_exp = 0
    
    # 3. Process transactions
    for doc in tx_docs:
        d = doc.to_dict()
        # Parse date — handle both string and native datetime/Timestamp
        tx_date_raw = d.get("date")
        if not tx_date_raw:
            continue
            
        # Exclude savings (transactions linked to a goal) from Insights summaries
        if d.get("goal_id"):
            continue
            
        if isinstance(tx_date_raw, str):
            try:
                tx_dt = datetime.fromisoformat(tx_date_raw.replace("Z", "+00:00"))
            except:
                continue
        elif hasattr(tx_date_raw, "to_datetime"): # Firestore Timestamp
            tx_dt = tx_date_raw.to_datetime()
        elif isinstance(tx_date_raw, datetime):
            tx_dt = tx_date_raw
        else:
            continue
            
        tx_key = tx_dt.strftime("%Y-%m")
        is_exp = d["type"] == "expense"
        amt = d["amount_centimes"]
        
        # Add to trend if in range
        if tx_key in trend_map:
            if is_exp: 
                trend_map[tx_key]["exp"] += amt
                cat = d["category"]
                trend_map[tx_key]["cat_map"][cat] = trend_map[tx_key]["cat_map"].get(cat, 0) + amt
            else:      
                trend_map[tx_key]["inc"] += amt
            
        # Global current month totals (for API backward compatibility / easy access)
        if tx_key == curr_key:
            if is_exp: total_exp += amt
            else:      total_inc += amt
                
    # 4. Finalize Trend with monthly breakdowns
    def finalize_breakdown(cat_map, total_expense):
        blist = []
        for cat_name, bamt in cat_map.items():
            meta = cats_map.get(cat_name, {})
            color = meta.get("color", "#6366f1")
            icon = meta.get("icon")
            
            bpct = (bamt / total_expense * 100) if total_expense > 0 else 0
            blist.append(CategoryBreakdownItem(
                label=cat_name, val_centimes=bamt, pct=round(bpct, 1), color=color, icon=icon
            ))
        blist.sort(key=lambda x: x.val_centimes, reverse=True)
        return blist

    sorted_months = sorted(trend_map.keys()) # chronological
    trend_list = []
    for k in sorted_months:
        entry = trend_map[k]
        trend_list.append(MonthlyTrendItem(
            month=entry["label"],
            expense_centimes=entry["exp"],
            income_centimes=entry["inc"],
            category_breakdown=finalize_breakdown(entry["cat_map"], entry["exp"])
        ))
    
    # 5. Finalize Category Breakdown for CURRENT MONTH (easy pointer)
    curr_breakdown = trend_list[-1].category_breakdown if trend_list else []
    
    return TransactionSummaryResponse(
        monthly_trend=trend_list,
        category_breakdown=curr_breakdown,
        current_month_total_expense_centimes=total_exp,
        current_month_total_income_centimes=total_inc
    )