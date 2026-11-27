"""InsightLab REST API (Flask).

React calls these routes. Flask validates the request, runs the model,
stores the result in MongoDB and returns JSON.
"""
import os
from datetime import datetime, timedelta, timezone

from bson import ObjectId
from bson.errors import InvalidId
from dotenv import load_dotenv
from flask import Flask, jsonify, request
from flask_cors import CORS

import db
from services import image_model, sentiment

load_dotenv()

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 5 * 1024 * 1024          # 5 MB upload limit

# only the React app is allowed to call the API from a browser
CORS(app, origins=os.getenv("FRONTEND_ORIGIN", "http://localhost:5174").split(","))

MODEL_METRICS = sentiment.evaluate()                         # measured once at start-up


def serialize(doc):
    """MongoDB ObjectId and datetime are not JSON, so convert them to strings."""
    doc["id"] = str(doc.pop("_id"))
    # stored as UTC; sent without a timezone suffix so React can append "Z"
    doc["created_at"] = doc["created_at"].replace(tzinfo=None).isoformat(timespec="seconds")
    return doc


def save(record):
    record["created_at"] = datetime.now(timezone.utc)
    result = db.predictions.insert_one(record)
    record["_id"] = result.inserted_id
    return serialize(record)


# ---------------------------------------------------------------- health
@app.get("/api/health")
def health():
    return jsonify({
        "status": "ok",
        "message": "Flask API is running",
        "database": "connected" if db.ping() else "unavailable",
    })


# ---------------------------------------------------------------- sentiment (Experiment 5 and 6)
@app.post("/api/sentiment")
def analyse_sentiment():
    data = request.get_json(silent=True) or {}
    text = (data.get("text") or "").strip()
    source = data.get("source", "typed")          # "typed" or "speech" (Experiment 9)

    if not text:
        return jsonify({"error": "text is required"}), 400
    if len(text) > 1000:
        return jsonify({"error": "text must be 1000 characters or fewer"}), 400

    result = sentiment.predict(text)
    record = save({
        "type": "sentiment",
        "input": text,
        "source": source if source in ("typed", "speech") else "typed",
        **result,
    })
    return jsonify(record), 201


# ---------------------------------------------------------------- image classification (Experiment 8)
@app.post("/api/classify")
def classify_image():
    file = request.files.get("image")
    if not file or file.filename == "":
        return jsonify({"error": "image is required"}), 400
    try:
        img = image_model.open_image(file.stream)
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400

    result = image_model.classify(img)
    record = save({
        "type": "image",
        "input": f"{result['format'].lower()} image, {result['width']}x{result['height']}",
        **result,
    })
    return jsonify(record), 201


# ---------------------------------------------------------------- CRUD on saved predictions
@app.get("/api/predictions")
def list_predictions():
    query = {}
    if request.args.get("type") in ("sentiment", "image"):
        query["type"] = request.args["type"]
    limit = min(int(request.args.get("limit", 50)), 200)
    docs = db.predictions.find(query).sort("created_at", -1).limit(limit)
    return jsonify([serialize(d) for d in docs])


def _object_id(pid):
    try:
        return ObjectId(pid)
    except (InvalidId, TypeError):
        return None


@app.patch("/api/predictions/<pid>")
def update_prediction(pid):
    """Lets the user correct a wrong label."""
    oid = _object_id(pid)
    data = request.get_json(silent=True) or {}
    label = (data.get("label") or "").strip()
    if not oid or not label:
        return jsonify({"error": "valid id and label are required"}), 400
    result = db.predictions.update_one({"_id": oid}, {"$set": {"label": label, "corrected": True}})
    if result.matched_count == 0:
        return jsonify({"error": "prediction not found"}), 404
    return jsonify(serialize(db.predictions.find_one({"_id": oid})))


@app.delete("/api/predictions/<pid>")
def delete_prediction(pid):
    oid = _object_id(pid)
    if not oid:
        return jsonify({"error": "invalid id"}), 400
    result = db.predictions.delete_one({"_id": oid})
    if result.deleted_count == 0:
        return jsonify({"error": "prediction not found"}), 404
    return jsonify({"deleted": pid})


# ---------------------------------------------------------------- dashboard statistics (Experiment 7)
@app.get("/api/stats")
def stats():
    total = db.predictions.count_documents({})
    by_type = {t: db.predictions.count_documents({"type": t}) for t in ("sentiment", "image")}

    # label counts for sentiment, using a MongoDB aggregation pipeline
    label_rows = db.predictions.aggregate([
        {"$match": {"type": "sentiment"}},
        {"$group": {"_id": "$label", "count": {"$sum": 1}}},
    ])
    label_counts = {row["_id"]: row["count"] for row in label_rows}

    image_rows = db.predictions.aggregate([
        {"$match": {"type": "image"}},
        {"$group": {"_id": "$label", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
    ])
    image_counts = [{"label": r["_id"], "count": r["count"]} for r in image_rows]

    # predictions per day for the last 7 days (line chart)
    today = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    start = today - timedelta(days=6)
    day_rows = db.predictions.aggregate([
        {"$match": {"created_at": {"$gte": start}}},
        {"$group": {
            "_id": {"$dateToString": {"format": "%Y-%m-%d", "date": "$created_at"}},
            "count": {"$sum": 1},
            "avg_conf": {"$avg": "$confidence"},
        }},
    ])
    by_day = {r["_id"]: r for r in day_rows}
    days = [(start + timedelta(days=i)).strftime("%Y-%m-%d") for i in range(7)]

    avg = list(db.predictions.aggregate([{"$group": {"_id": None, "c": {"$avg": "$confidence"}}}]))
    last = db.predictions.find_one(sort=[("created_at", -1)])

    return jsonify({
        "total": total,
        "by_type": by_type,
        "sentiment_labels": sentiment.LABELS,
        "sentiment_counts": [label_counts.get(l, 0) for l in sentiment.LABELS],
        "image_counts": image_counts,
        "days": days,
        "daily_counts": [by_day.get(d, {}).get("count", 0) for d in days],
        "daily_confidence": [round(by_day[d]["avg_conf"], 3) if d in by_day else None for d in days],
        "average_confidence": round(avg[0]["c"], 3) if avg else None,
        "last_prediction": last["created_at"].replace(tzinfo=None).isoformat(timespec="seconds") if last else None,
        "model": MODEL_METRICS,
    })


# ---------------------------------------------------------------- errors as JSON
@app.errorhandler(413)
def too_large(_):
    return jsonify({"error": "file is larger than 5 MB"}), 413


@app.errorhandler(404)
def not_found(_):
    return jsonify({"error": "endpoint not found"}), 404


@app.errorhandler(500)
def server_error(_):
    # the traceback stays in the server log, the user gets a short message
    return jsonify({"error": "unexpected server error"}), 500


try:
    db.init_indexes()
except Exception:
    print("Warning: MongoDB is not reachable. Start MongoDB and restart the API.")

if __name__ == "__main__":
    app.run(debug=True, port=5001)
