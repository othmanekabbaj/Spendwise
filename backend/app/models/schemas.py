from pydantic import BaseModel, EmailStr, Field
from typing import Optional, Literal
from datetime import datetime


# ── User ──────────────────────────────────────────────────────────────────

class UserBase(BaseModel):
    email: EmailStr
    first_name: str = ""
    last_name: str = ""
    city: str = ""
    country: str = ""
    currency: str = "MAD"
    display_name: Optional[str] = None
    locale: str = "fr-MA"


class UserCreate(BaseModel):
    email: EmailStr
    first_name: str = Field(min_length=1)
    last_name: str = Field(min_length=1)
    city: str = Field(min_length=1)
    country: str = Field(min_length=1)
    currency: str = "MAD"
    display_name: Optional[str] = None
    locale: str = "fr-MA"
    password: str = Field(min_length=8)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(UserBase):
    id: str
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class TokenRefreshRequest(BaseModel):
    refresh_token: str


class AuthResponse(BaseModel):
    user: UserOut
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class AccessTokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


# ── Transaction ───────────────────────────────────────────────────────────

class TransactionCreate(BaseModel):
    amount_centimes: int = Field(gt=0, description="Amount in centimes. Never use floats.")
    currency: str = "MAD"
    type: Literal["expense", "income"]
    category: str
    subcategory: Optional[str] = None
    merchant_name: str
    description: Optional[str] = None
    date: datetime
    emotion_tag: Optional[Literal["planned", "impulse", "happy", "stressed", "regret"]] = None
    # ── Recurring Settings ──
    is_recurring: bool = False
    frequency: Optional[Literal["daily", "weekly", "monthly", "yearly", "custom"]] = None
    interval: Optional[int] = 1 # e.g. every 2 weeks
    end_date: Optional[datetime] = None
    goal_id: Optional[str] = None


class TransactionUpdate(BaseModel):
    amount_centimes: Optional[int] = Field(None, gt=0)
    category: Optional[str] = None
    subcategory: Optional[str] = None
    merchant_name: Optional[str] = None
    description: Optional[str] = None
    date: Optional[datetime] = None
    emotion_tag: Optional[Literal["planned", "impulse", "happy", "stressed", "regret"]] = None
    is_recurring: Optional[bool] = None
    frequency: Optional[Literal["daily", "weekly", "monthly", "yearly", "custom"]] = None
    interval: Optional[int] = None
    end_date: Optional[datetime] = None
    goal_id: Optional[str] = None


class TransactionOut(TransactionCreate):
    id: str
    user_id: str
    merchant_normalized: Optional[str] = None
    anomaly_score: Optional[float] = None
    anomaly_explained: Optional[str] = None
    embedding_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    goal_id: Optional[str] = None

    class Config:
        from_attributes = True


class TransactionListResponse(BaseModel):
    transactions: list[TransactionOut]
    total: int
    has_more: bool


# ── Insights / Summaries ──────────────────────────────────────────────────

class CategoryBreakdownItem(BaseModel):
    label: str
    val_centimes: int
    pct: float
    color: str
    icon: Optional[str] = None


class MonthlyTrendItem(BaseModel):
    month: str # e.g. "Mar" or "2026-03"
    expense_centimes: int
    income_centimes: int
    category_breakdown: list[CategoryBreakdownItem] = []


class TransactionSummaryResponse(BaseModel):
    monthly_trend: list[MonthlyTrendItem]
    category_breakdown: list[CategoryBreakdownItem]
    current_month_total_expense_centimes: int
    current_month_total_income_centimes: int


# ── Budget ────────────────────────────────────────────────────────────────

class BudgetCreate(BaseModel):
    category: str
    limit_amount_centimes: int = Field(gt=0)
    period: Literal["monthly"] = "monthly"
    alert_at: float = Field(default=0.8, ge=0.0, le=1.0)
    start_date: Optional[datetime] = None


class BudgetUpdate(BaseModel):
    limit_amount_centimes: Optional[int] = Field(None, gt=0)
    alert_at: Optional[float] = Field(None, ge=0.0, le=1.0)


class BudgetOut(BudgetCreate):
    id: str
    user_id: str
    current_spend_centimes: int = 0
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# ── Goal ──────────────────────────────────────────────────────────────────

class GoalCreate(BaseModel):
    title: str
    target_amount_centimes: int = Field(gt=0)
    deadline: Optional[datetime] = None


class GoalUpdate(BaseModel):
    title: Optional[str] = None
    target_amount_centimes: Optional[int] = Field(None, gt=0)
    current_amount_centimes: Optional[int] = Field(None, ge=0)
    deadline: Optional[datetime] = None
    status: Optional[Literal["active", "completed", "paused"]] = None


class GoalContribution(BaseModel):
    amount_centimes: int = Field(gt=0)


class GoalOut(GoalCreate):
    id: str
    user_id: str
    current_amount_centimes: int = 0
    status: Literal["active", "completed", "paused"] = "active"
    projected_completion_date: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# ── Category ──────────────────────────────────────────────────────────────

class CategoryCreate(BaseModel):
    name: str = Field(min_length=1)
    color: str = Field(default="#6366f1", description="Hex color code")
    icon: Optional[str] = None
    description: Optional[str] = None
    type: Literal["expense", "income", "both"] = "both"


class CategoryUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1)
    color: Optional[str] = None
    icon: Optional[str] = None
    description: Optional[str] = None
    type: Optional[Literal["expense", "income", "both"]] = None


class CategoryOut(CategoryCreate):
    id: str
    user_id: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True