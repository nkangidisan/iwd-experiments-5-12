"""Sentiment model (VADER) and a small labelled test set used to measure it."""
from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer

_analyzer = SentimentIntensityAnalyzer()

LABELS = ["positive", "neutral", "negative"]


def predict(text):
    """Return label and score for one piece of text.

    VADER gives a compound score from -1 (very negative) to +1 (very positive).
    The usual cut-offs are +0.05 and -0.05.
    """
    scores = _analyzer.polarity_scores(text)
    compound = scores["compound"]
    if compound >= 0.05:
        label = "positive"
    elif compound <= -0.05:
        label = "negative"
    else:
        label = "neutral"
    # confidence: how strongly the text leans to its label
    confidence = abs(compound) if label != "neutral" else scores["neu"]
    return {
        "label": label,
        "score": round(compound, 4),
        "confidence": round(confidence, 4),
        "detail": {k: round(scores[k], 3) for k in ("pos", "neu", "neg")},
    }


# 30 sentences about student life, written and labelled by hand (10 per class).
TEST_SET = [
    ("The canteen food today was delicious", "positive"),
    ("My project demo went really well", "positive"),
    ("I love studying in the new library", "positive"),
    ("The lecturer explained the topic clearly, thank you", "positive"),
    ("Our team won the coding competition", "positive"),
    ("The campus looks beautiful after the rain", "positive"),
    ("I am excited about the trip next week", "positive"),
    ("The new hostel rooms are clean and comfortable", "positive"),
    ("Great news, the results were better than I expected", "positive"),
    ("My friends helped me a lot before the exam", "positive"),
    ("The class starts at 9 am on Tuesday", "neutral"),
    ("The library opens at nine in the morning", "neutral"),
    ("Our semester has five subjects", "neutral"),
    ("The bus goes from the main gate to the city", "neutral"),
    ("I submitted the form on the portal", "neutral"),
    ("The lab is on the second floor", "neutral"),
    ("Exams will be held in December", "neutral"),
    ("He uses a laptop for his notes", "neutral"),
    ("The report must be printed on A4 paper", "neutral"),
    ("The hostel has four blocks", "neutral"),
    ("The bus was late again and I missed my class", "negative"),
    ("The wifi in the hostel is terrible", "negative"),
    ("I failed the quiz and I feel awful", "negative"),
    ("The canteen was dirty and the food was cold", "negative"),
    ("This assignment is confusing and boring", "negative"),
    ("I hate waiting in long queues at the office", "negative"),
    ("My laptop crashed and I lost my notes", "negative"),
    ("The lecture was too long and painful", "negative"),
    ("I am angry that the results are delayed", "negative"),
    ("The air conditioner in the lab is broken again", "negative"),
]


def evaluate():
    """Run the model on TEST_SET and return accuracy, per-class metrics and a confusion matrix."""
    index = {label: i for i, label in enumerate(LABELS)}
    matrix = [[0] * len(LABELS) for _ in LABELS]  # rows = actual, columns = predicted
    for text, actual in TEST_SET:
        predicted = predict(text)["label"]
        matrix[index[actual]][index[predicted]] += 1

    total = len(TEST_SET)
    correct = sum(matrix[i][i] for i in range(len(LABELS)))
    per_class = {}
    for i, label in enumerate(LABELS):
        tp = matrix[i][i]
        predicted_as = sum(matrix[r][i] for r in range(len(LABELS)))
        actual_count = sum(matrix[i])
        precision = tp / predicted_as if predicted_as else 0.0
        recall = tp / actual_count if actual_count else 0.0
        f1 = 2 * precision * recall / (precision + recall) if precision + recall else 0.0
        per_class[label] = {
            "precision": round(precision, 3),
            "recall": round(recall, 3),
            "f1": round(f1, 3),
        }

    macro = {
        m: round(sum(per_class[c][m] for c in LABELS) / len(LABELS), 3)
        for m in ("precision", "recall", "f1")
    }
    return {
        "test_size": total,
        "accuracy": round(correct / total, 3),
        "per_class": per_class,
        "macro": macro,
        "labels": LABELS,
        "confusion_matrix": matrix,
    }
