from google.cloud.firestore import Client
from app.core.firebase import get_db

# Collection name constants — single source of truth
USERS = "users"
TRANSACTIONS = "transactions"
BUDGETS = "budgets"
GOALS = "goals"
CATEGORIES = "categories"
CHAT_SESSIONS = "chat_sessions"


def db() -> Client:
    """Convenience wrapper — returns the Firestore client."""
    return get_db()