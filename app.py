"""
Language Translation Tool - Flask Backend
Uses the free MyMemory Translation API (no Google Cloud billing required).
"""

import os
import logging

import requests
from flask import Flask, render_template, request, jsonify
from dotenv import load_dotenv

# ----- Setup -----
load_dotenv()  # Loads optional MYMEMORY_EMAIL from .env

app = Flask(__name__)
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

MYMEMORY_URL = "https://api.mymemory.translated.net/get"
MYMEMORY_EMAIL = os.environ.get("MYMEMORY_EMAIL", "").strip()  # optional, raises daily quota
MAX_TEXT_LENGTH = 500  # MyMemory's free/anonymous tier works reliably up to ~500 chars per request


# ----- Routes -----

@app.route("/")
def index():
    """Serve the main translator UI."""
    return render_template("index.html")


@app.route("/translate", methods=["POST"])
def translate_text():
    """
    Accepts JSON: { "text": str, "source": str, "target": str }
    "source" may be "auto" to let MyMemory attempt auto-detection.
    Returns JSON: { "success": bool, "translated_text": str }
    or { "success": false, "error": str } on failure.
    """
    data = request.get_json(silent=True)

    # ----- Input validation -----
    if not data:
        return jsonify({"success": False, "error": "Request body must be JSON."}), 400

    text = (data.get("text") or "").strip()
    source_lang = (data.get("source") or "auto").strip()
    target_lang = (data.get("target") or "").strip()

    if not text:
        return jsonify({"success": False, "error": "Text to translate cannot be empty."}), 400

    if len(text) > MAX_TEXT_LENGTH:
        return jsonify({
            "success": False,
            "error": f"Text exceeds the {MAX_TEXT_LENGTH} character limit for this free API."
        }), 400

    if not target_lang:
        return jsonify({"success": False, "error": "Target language is required."}), 400

    if source_lang != "auto" and source_lang == target_lang:
        return jsonify({
            "success": False,
            "error": "Source and target languages must be different."
        }), 400

    # MyMemory expects "source|target" language codes, e.g. "en|hi".
    # "autodetect" tells it to guess the source language.
    lang_pair = f"{'autodetect' if source_lang == 'auto' else source_lang}|{target_lang}"

    params = {"q": text, "langpair": lang_pair}
    if MYMEMORY_EMAIL:
        # Passing an email raises MyMemory's free daily word limit (5,000 -> 50,000)
        params["de"] = MYMEMORY_EMAIL

    # ----- Call MyMemory Translation API -----
    try:
        response = requests.get(MYMEMORY_URL, params=params, timeout=10)
        response.raise_for_status()
        result = response.json()
    except requests.exceptions.Timeout:
        logger.error("MyMemory API request timed out")
        return jsonify({
            "success": False,
            "error": "Translation service timed out. Please try again."
        }), 504
    except requests.exceptions.RequestException as e:
        logger.error("MyMemory API request failed: %s", e)
        return jsonify({
            "success": False,
            "error": "Could not reach the translation service. Please try again shortly."
        }), 502
    except ValueError:
        logger.error("MyMemory API returned invalid JSON")
        return jsonify({
            "success": False,
            "error": "Translation service returned an unexpected response."
        }), 502

    response_status = result.get("responseStatus")
    if response_status not in (200, "200"):
        details = result.get("responseDetails", "Translation failed.")
        logger.warning("MyMemory API error: %s", details)
        return jsonify({"success": False, "error": str(details)}), 502

    translated_text = result.get("responseData", {}).get("translatedText", "")

    if not translated_text:
        return jsonify({
            "success": False,
            "error": "No translation returned. Please try again."
        }), 502

    return jsonify({"success": True, "translated_text": translated_text}), 200


if __name__ == "__main__":
    app.run(debug=True, port=5000)
