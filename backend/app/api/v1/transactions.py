from fastapi import APIRouter, Depends, status, HTTPException
from app.models.schemas import TransactionCreate, TransactionUpdate, TransactionOut, TransactionListResponse, TransactionSummaryResponse
from app.services import transaction_service
from app.middleware.auth import get_current_user

router = APIRouter(prefix="/transactions", tags=["transactions"])


@router.get("", response_model=TransactionListResponse)
async def list_transactions(
    category: str = None,
    type: str = None,
    year: int = None,
    month: int = None,
    day: int = None,
    limit: int = 50,
    offset: int = 0,
    current_user: dict = Depends(get_current_user),
):
    return await transaction_service.list_transactions(
        user_id=current_user["id"],
        category=category,
        tx_type=type,
        year=year,
        month=month,
        day=day,
        limit=limit,
        offset=offset,
    )


@router.get("/summary", response_model=TransactionSummaryResponse)
async def get_summary(
    current_user: dict = Depends(get_current_user),
):
    return await transaction_service.get_transactions_summary(user_id=current_user["id"])


@router.post("", response_model=TransactionOut, status_code=status.HTTP_201_CREATED)
async def create_transaction(
    payload: TransactionCreate,
    current_user: dict = Depends(get_current_user),
):
    return await transaction_service.create_transaction(
        user_id=current_user["id"], payload=payload
    )


@router.get("/{transaction_id}", response_model=TransactionOut)
async def get_transaction(
    transaction_id: str,
    current_user: dict = Depends(get_current_user),
):
    return await transaction_service.get_transaction(
        user_id=current_user["id"], tx_id=transaction_id
    )


@router.put("/{transaction_id}", response_model=TransactionOut)
async def update_transaction(
    transaction_id: str,
    payload: TransactionUpdate,
    current_user: dict = Depends(get_current_user),
):
    return await transaction_service.update_transaction(
        user_id=current_user["id"], tx_id=transaction_id, payload=payload
    )


@router.delete("/{transaction_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_transaction(
    transaction_id: str,
    current_user: dict = Depends(get_current_user),
):
    await transaction_service.delete_transaction(
        user_id=current_user["id"], tx_id=transaction_id
    )


# ── AI / Advanced Logging Placeholders ────────────────────────────────────

@router.post("/voice")
async def voice_transaction(
    current_user: dict = Depends(get_current_user),
):
    """Placeholder for voice-to-transaction AI processing."""
    return {
        "amount": 340,
        "merchant": "Marjane",
        "category": "food",
        "date": "Today, Mar 31",
        "type": "expense"
    }


@router.post("/ocr")
async def ocr_transaction(
    current_user: dict = Depends(get_current_user),
):
    """Placeholder for receipt OCR processing."""
    return {
        "merchant": "Carrefour — Casablanca",
        "total": 520,
        "date": "Mar 31, 2026",
        "category": "food",
        "items": "8 line items"
    }