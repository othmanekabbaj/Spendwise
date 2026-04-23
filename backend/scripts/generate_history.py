import sys
import random
from datetime import datetime, timedelta, timezone
from app.db.firestore import db, TRANSACTIONS, CATEGORIES
from google.cloud.firestore_v1.base_query import FieldFilter

def generate_data(user_id: str):
    # 1. Fetch user's categories to make it realistic
    cat_docs = db().collection(CATEGORIES).where(filter=FieldFilter("user_id", "==", user_id)).get()
    categories = [d.to_dict()["name"] for d in cat_docs]
    
    if not categories:
        categories = ["Food", "Transport", "Shopping", "Entertainment", "Bills"]
        print("Using default categories...")
    
    merchants = {
        "Food": ["Marjane", "Carrefour", "Local Grocer", "McDonalds", "Cafe des Arts"],
        "Transport": ["Careem", "Tramway", "Afriquia Gas", "Shell"],
        "Shopping": ["Zara", "H&M", "Decathlon", "Amazon"],
        "Entertainment": ["Netflix", "Spotify", "Cinema Megarama"],
        "Bills": ["Lydec", "Maroc Telecom", "Orange"],
    }
    
    now = datetime.now(timezone.utc)
    transaction_count = 0
    
    print(f"Generating data for user: {user_id}")
    
    # Generate for the last 6 months
    for month_offset in range(7): # 0 to 6
        # Generate ~15-20 transactions per month
        num_tx = random.randint(15, 20)
        
        # Monthly Salary
        salary_date = (now - timedelta(days=month_offset * 30)).replace(day=1)
        salary_data = {
            "user_id": user_id,
            "amount_centimes": random.randint(1500000, 2500000), # 15k - 25k MAD
            "currency": "MAD",
            "type": "income",
            "category": "Salary",
            "merchant_name": "Employer Inc",
            "merchant_normalized": "employer inc",
            "description": "Monthly Salary",
            "date": salary_date,
            "created_at": salary_date,
            "updated_at": salary_date,
            "source": "generated"
        }
        db().collection(TRANSACTIONS).add(salary_data)
        transaction_count += 1

        for _ in range(num_tx):
            days_ago = (month_offset * 30) + random.randint(0, 28)
            tx_date = now - timedelta(days=days_ago)
            
            cat = random.choice(categories)
            merchant_list = merchants.get(cat, ["Miscellaneous"])
            merchant = random.choice(merchant_list)
            
            # Amount based on category
            if cat == "Food": amt = random.randint(5000, 45000)
            elif cat == "Transport": amt = random.randint(2000, 35000)
            elif cat == "Shopping": amt = random.randint(15000, 250000)
            elif cat == "Bills": amt = random.randint(25000, 150000)
            else: amt = random.randint(1000, 50000)
            
            data = {
                "user_id": user_id,
                "amount_centimes": amt,
                "currency": "MAD",
                "type": "expense",
                "category": cat,
                "merchant_name": merchant,
                "merchant_normalized": merchant.lower(),
                "description": f"Historical {cat} expense",
                "date": tx_date,
                "created_at": tx_date,
                "updated_at": tx_date,
                "source": "generated"
            }
            db().collection(TRANSACTIONS).add(data)
            transaction_count += 1
            
    print(f"Successfully generated {transaction_count} transactions!")

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python generate_history.py <user_id>")
        sys.exit(1)
    
    u_id = sys.argv[1]
    generate_data(u_id)
