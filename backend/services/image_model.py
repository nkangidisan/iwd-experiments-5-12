"""Baseline image classifier built on Pillow.

It does not use a neural network. It reads the image's colour statistics
(brightness, saturation and which colour dominates) and sorts the picture
into one of six scene types. It is a simple, explainable baseline that a
trained model (for example MobileNet in TensorFlow) could replace later
without changing the API.
"""
from PIL import Image, ImageStat

CLASSES = [
    "low light / night",
    "very bright / washed out",
    "greyscale photo",
    "sky, sea or water",
    "plants and nature",
    "sunset or warm light",
]

ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP"}


def open_image(stream):
    """Decode safely with Pillow. Raises ValueError for anything that is not a real image."""
    try:
        img = Image.open(stream)
        img.verify()            # checks the file is not corrupt
    except Exception as exc:
        raise ValueError("file is not a valid image") from exc
    stream.seek(0)
    img = Image.open(stream)
    if img.format not in ALLOWED_FORMATS:
        raise ValueError("only JPEG, PNG or WEBP images are allowed")
    return img


def classify(img):
    original_size = img.size
    small = img.convert("RGB")
    small.thumbnail((128, 128))                     # preprocessing: resize for speed

    r, g, b = ImageStat.Stat(small).mean            # average colour
    hsv = small.convert("HSV")
    _, sat, val = ImageStat.Stat(hsv).mean          # average saturation and brightness
    sat, val = sat / 255, val / 255

    total = r + g + b or 1
    share = {"r": r / total, "g": g / total, "b": b / total}

    if val < 0.22:
        label, conf = CLASSES[0], 1 - val / 0.22 * 0.5
    elif val > 0.88 and sat < 0.25:
        label, conf = CLASSES[1], 0.5 + (val - 0.88) / 0.12 * 0.5
    elif sat < 0.10:
        label, conf = CLASSES[2], 1 - sat / 0.10 * 0.5
    else:
        top = max(share, key=share.get)
        margin = share[top] - sorted(share.values())[1]   # lead over the second colour
        label = {"b": CLASSES[3], "g": CLASSES[4], "r": CLASSES[5]}[top]
        conf = min(0.99, 0.5 + margin * 4)

    return {
        "label": label,
        "confidence": round(max(0.5, min(conf, 0.99)), 3),
        "features": {
            "mean_rgb": [round(r), round(g), round(b)],
            "brightness": round(val, 3),
            "saturation": round(sat, 3),
        },
        "width": original_size[0],
        "height": original_size[1],
        "format": img.format,
    }
