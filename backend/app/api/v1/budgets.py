from fastapi import APIRouter, Depends, status
from app.models.schemas import BudgetCreate, BudgetUpdate, BudgetOut
from app.services import budget_service
from app.middleware.auth import get_current_user

router = APIRouter(prefix="/budgets", tags=["budgets"])


@router.get("", response_model=list[BudgetOut])
async def list_budgets(current_user: dict = Depends(get_current_user)):
    return await budget_service.list_budgets(user_id=current_user["id"])


@router.post("", response_model=BudgetOut, status_code=status.HTTP_201_CREATED)
async def create_budget(
    payload: BudgetCreate,
    current_user: dict = Depends(get_current_user),
):
    return await budget_service.create_budget(user_id=current_user["id"], payload=payload)


@router.get("/{budget_id}", response_model=BudgetOut)
async def get_budget(
    budget_id: str,
    current_user: dict = Depends(get_current_user),
):
    return await budget_service.get_budget(
        user_id=current_user["id"], budget_id=budget_id
    )


@router.put("/{budget_id}", response_model=BudgetOut)
async def update_budget(
    budget_id: str,
    payload: BudgetUpdate,
    current_user: dict = Depends(get_current_user),
):
    return await budget_service.update_budget(
        user_id=current_user["id"], budget_id=budget_id, payload=payload
    )


@router.delete("/{budget_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_budget(
    budget_id: str,
    current_user: dict = Depends(get_current_user),
):
    await budget_service.delete_budget(
        user_id=current_user["id"], budget_id=budget_id
    )