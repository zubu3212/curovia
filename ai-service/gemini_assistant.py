import logging
import os
import time

import requests

logger = logging.getLogger("uvicorn.error")


# Only these public app topics are sent to Gemini. Patient questions and plan
# records stay with the existing local assistant.
TOPICS = {
    "how do i upload a prescription": "Upload a prescription",
    "প্রেসক্রিপশন কীভাবে আপলোড করব": "Upload a prescription",
    "how do i compare test prices": "Compare test prices",
    "টেস্টের দাম কীভাবে তুলনা করব": "Compare test prices",
    "how do i turn on reminders": "Turn on medication reminders",
    "রিমাইন্ডার কীভাবে চালু করব": "Turn on medication reminders",
}

FEATURES = {
    "Upload a prescription": "Open Prescription upload, pick an image or PDF, select Scan, then review the extracted items.",
    "Compare test prices": "Open Compare costs, choose a test, and review the listed prices by diagnostic center.",
    "Turn on medication reminders": "Open Medications and select the Reminders bell. Keep the app open to hear scheduled alarms.",
}

BANGLA_FEATURES = {
    "Upload a prescription": "প্রেসক্রিপশন আপলোড পেজে ছবি বা PDF বেছে স্ক্যান করুন। তারপর শনাক্ত করা তথ্য মিলিয়ে দেখুন।",
    "Compare test prices": "খরচ তুলনা পেজে টেস্টটি বেছে নিন। সেখানে ডায়াগনস্টিক সেন্টার অনুযায়ী দাম দেখাবে।",
    "Turn on medication reminders": "ওষুধের পেজে গিয়ে রিমাইন্ডারের ঘণ্টা আইকনে চাপুন। নির্ধারিত সময়ে অ্যালার্ম শুনতে অ্যাপ খোলা রাখুন।",
}


def answer_app_help(question: str, language: str) -> dict | None:
    topic = TOPICS.get(question.strip().lower().rstrip("?।").strip())
    if not topic:
        return None
    fallback = {
        "answer": FEATURES[topic] if language == "en" else BANGLA_FEATURES[topic],
        "data_source": "Curovia App Guide",
    }
    key = os.getenv("GEMINI_API_KEY", "").strip()
    if not key:
        logger.warning("Gemini fallback: GEMINI_API_KEY is missing.")
        return fallback

    model = os.getenv("CUROVIA_GEMINI_MODEL", "gemini-3.5-flash-lite").strip()
    if not model or not all(character.isascii() and (character.isalnum() or character in "._-") for character in model):
        return fallback

    output_language = "English" if language == "en" else "Bangla"
    payload = {
        "contents": [{"parts": [{"text": (
            f"Explain the following Curovia app steps in {output_language}, in at most 3 short sentences. "
            f"Use only these steps and do not add medical advice or new app features: {FEATURES[topic]}"
        )}]}],
        "generationConfig": {"maxOutputTokens": 1024},
    }
    if model == "gemini-3.5-flash-lite":
        payload["generationConfig"]["thinkingConfig"] = {"thinkingLevel": "minimal"}
    try:
        for attempt in range(2):
            response = requests.post(
                f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
                headers={"x-goog-api-key": key},
                json=payload,
                timeout=(3, 15),
            )
            if response.status_code != 503 or attempt == 1:
                break
            # Retry transient provider unavailability once before using local help.
            time.sleep(0.5)
        response.raise_for_status()
        candidate = response.json()["candidates"][0]
        if candidate.get("finishReason") != "STOP":
            logger.warning("Gemini fallback: response did not finish normally.")
            return fallback
        answer = " ".join(
            part["text"] for part in candidate["content"]["parts"]
            if isinstance(part.get("text"), str) and not part.get("thought")
        ).strip()
    except requests.HTTPError as error:
        logger.warning("Gemini fallback: Google returned HTTP %s.", error.response.status_code)
        return fallback
    except requests.RequestException as error:
        logger.warning("Gemini fallback: request failed (%s).", type(error).__name__)
        return fallback
    except (ValueError, KeyError, IndexError, TypeError):
        logger.warning("Gemini fallback: unexpected response format.")
        return fallback
    return {"answer": answer, "data_source": "Gemini · Curovia app help"} if answer else fallback
