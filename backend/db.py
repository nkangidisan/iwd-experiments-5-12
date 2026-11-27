"""MongoDB connection, created once when the app starts."""
import os

from dotenv import load_dotenv
from pymongo import MongoClient, DESCENDING

load_dotenv()

MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017")
DB_NAME = os.getenv("DB_NAME", "insightlab")

# serverSelectionTimeoutMS keeps the API from hanging if MongoDB is not running
client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=3000)
db = client[DB_NAME]
predictions = db["predictions"]


def init_indexes():
    """Newest-first listing and filtering by type are the common queries."""
    predictions.create_index([("created_at", DESCENDING)])
    predictions.create_index("type")


def ping():
    """Return True if MongoDB answers, False otherwise."""
    try:
        client.admin.command("ping")
        return True
    except Exception:
        return False
