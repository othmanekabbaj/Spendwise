from fastapi import APIRouter
from app.api.v1 import auth, transactions, budgets, goals, categories

router = APIRouter(prefix="/api/v1")

router.include_router(auth.router)
router.include_router(transactions.router)
router.include_router(budgets.router)
router.include_router(goals.router)
router.include_router(categories.router)