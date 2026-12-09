import os
import re
import json
import logging
from typing import List, Dict, Any, Optional

logger = logging.getLogger(__name__)

# Standard clinical diagnostic test catalogue for matching
KNOWN_TEST_CATALOG = {
    "fbs": {"name": "Fasting Blood Sugar (FBS)", "category": "BIOCHEMISTRY", "fasting": True, "timing": "সকাল (নাস্তার আগে খালি পেটে)", "instruction": "সকালে রক্ত দেওয়ার পূর্বে ৮-১০ ঘণ্টা উপবাস থাকতে হবে। পানি পান করা যাবে।"},
    "fasting blood sugar": {"name": "Fasting Blood Sugar (FBS)", "category": "BIOCHEMISTRY", "fasting": True, "timing": "সকাল (নাস্তার আগে খালি পেটে)", "instruction": "সকালে রক্ত দেওয়ার পূর্বে ৮-১০ ঘণ্টা উপবাস থাকতে হবে।"},
    "blood sugar fasting": {"name": "Fasting Blood Sugar (FBS)", "category": "BIOCHEMISTRY", "fasting": True, "timing": "সকাল (নাস্তার আগে খালি পেটে)", "instruction": "৮-১০ ঘণ্টা খালি পেটে থাকতে হবে।"},
    "hba1c": {"name": "Hemoglobin A1c (HbA1c)", "category": "BIOCHEMISTRY", "fasting": False, "timing": "যেকোনো সময়ে", "instruction": "গত ৩ মাসের গড় শর্করার মাত্রা নির্দেশক। খালি পেটে থাকা বাধ্যতামূলক নয়।"},
    "lipid profile": {"name": "Lipid Profile (Fasting)", "category": "BIOCHEMISTRY", "fasting": True, "timing": "সকালে খালি পেটে", "instruction": "১০-১২ ঘণ্টা উপবাস প্রয়োজন। আগের রাতে চর্বিযুক্ত খাবার এড়িয়ে চলুন।"},
    "lipid": {"name": "Lipid Profile (Fasting)", "category": "BIOCHEMISTRY", "fasting": True, "timing": "সকালে খালি পেটে", "instruction": "১০-১২ ঘণ্টা উপবাস প্রয়োজন।"},
    "serum creatinine": {"name": "Serum Creatinine with eGFR", "category": "BIOCHEMISTRY", "fasting": False, "timing": "সকাল বা দুপুর", "instruction": "কিডনি কার্যক্ষমতার নির্দেশক রক্ত পরীক্ষা।"},
    "creatinine": {"name": "Serum Creatinine with eGFR", "category": "BIOCHEMISTRY", "fasting": False, "timing": "সকাল বা দুপুর", "instruction": "কিডনি কার্যক্ষমতার পরীক্ষা।"},
    "sgpt": {"name": "SGPT / ALT (Liver Function)", "category": "BIOCHEMISTRY", "fasting": False, "timing": "সকাল বা দুপুর", "instruction": "লিভারের স্বাভাবিক কর্মক্ষমতা যাচাইয়ের রক্ত পরীক্ষা।"},
    "alt": {"name": "SGPT / ALT (Liver Function)", "category": "BIOCHEMISTRY", "fasting": False, "timing": "সকাল বা দুপুর", "instruction": "লিভারের পরীক্ষা।"},
    "cbc": {"name": "Complete Blood Count (CBC with ESR)", "category": "PATHOLOGY", "fasting": False, "timing": "সকাল বা দুপুর", "instruction": "রক্তের সাধারণ সেল কাউন্ট ও হিমোগ্লোবিন পরীক্ষা।"},
    "complete blood count": {"name": "Complete Blood Count (CBC with ESR)", "category": "PATHOLOGY", "fasting": False, "timing": "সকাল বা দুপুর", "instruction": "রক্তের সেল কাউন্ট পরীক্ষা।"},
    "ultrasonography of whole abdomen": {"name": "Ultrasonography of Whole Abdomen", "category": "IMAGING", "fasting": True, "timing": "সকালের নির্ধারিত সময়ে", "instruction": "৬ ঘণ্টা না খেয়ে পেট খালি রাখতে হবে এবং আল্ট্রাসাউন্ডের ১ ঘণ্টা আগে ৪-৫ গ্লাস পানি খেয়ে প্রস্রাবের বেগ তৈরি করতে হবে।"},
    "usg of whole abdomen": {"name": "Ultrasonography of Whole Abdomen", "category": "IMAGING", "fasting": True, "timing": "সকালের নির্ধারিত সময়ে", "instruction": "খালি পেট ও ব্লাডার পূর্ণ রাখতে হবে।"},
    "usg whole abdomen": {"name": "Ultrasonography of Whole Abdomen", "category": "IMAGING", "fasting": True, "timing": "সকালের নির্ধারিত সময়ে", "instruction": "খালি পেট ও ব্লাডার পূর্ণ রাখতে হবে।"},
    "usg": {"name": "Ultrasonography of Whole Abdomen", "category": "IMAGING", "fasting": True, "timing": "সকালের নির্ধারিত সময়ে", "instruction": "পানি খেয়ে ব্লাডার পূর্ণ রাখতে হবে।"},
    "chest x-ray": {"name": "Chest X-Ray (P/A View)", "category": "IMAGING", "fasting": False, "timing": "যেকোনো সময়ে", "instruction": "বুকের এক্স-রে। এক্স-রে রুমে প্রবেশের আগে ধাতব অলংকার খুলে রাখুন।"},
    "cxr": {"name": "Chest X-Ray (P/A View)", "category": "IMAGING", "fasting": False, "timing": "যেকোনো সময়ে", "instruction": "বুকের এক্স-রে।"},
    "ecg": {"name": "Electrocardiogram (ECG 12-Lead)", "category": "CARDIOLOGY", "fasting": False, "timing": "যেকোনো সময়ে", "instruction": "হৃদযন্ত্রের বৈদ্যুতিক ছন্দ পরীক্ষা। টেস্টের আগে ১০ মিনিট শান্তভাবে বিশ্রাম নিন।"},
    "urine r/e": {"name": "Urine Routine Examination (R/M/E)", "category": "PATHOLOGY", "fasting": False, "timing": "সকাল", "instruction": "জীবাণুমুক্ত পাত্রে সকালের প্রথম মধ্যবর্তী প্রস্রাব সংগ্রহ করুন।"},
    "urine r/m/e": {"name": "Urine Routine Examination (R/M/E)", "category": "PATHOLOGY", "fasting": False, "timing": "সকাল", "instruction": "প্রস্রাবের রুটিন পরীক্ষা।"},
    "tsh": {"name": "Thyroid Stimulating Hormone (TSH)", "category": "BIOCHEMISTRY", "fasting": False, "timing": "সকাল (০৮:০০ AM)", "instruction": "সকালে থাইরয়েডের ঔষধ গ্রহণের পূর্বে রক্ত নেওয়া শ্রেয়।"},
    "serum electrolytes": {"name": "Serum Electrolytes (Na+, K+, Cl-)", "category": "BIOCHEMISTRY", "fasting": False, "timing": "সকাল", "instruction": "রক্তের খনিজ উপাদানের ভারসাম্য পরীক্ষা।"},
}

# Medicine identifier regex patterns
MEDICINE_PREFIX_REGEX = re.compile(r"\b(tab|cap|syp|inj|tablet|capsule|syrup|injection|drops)\b\.?\s*", re.IGNORECASE)
DOSE_AMOUNT_REGEX = re.compile(
    r"(?<![\w.])[0-9০-৯]+(?:[./][0-9০-৯]+)?\s*"
    r"(?:টি(?:\s*(?:ট্যাবলেট|ক্যাপসুল))?|ফোঁটা|চা\s*চামচ|"
    r"tablets?|capsules?|drops?|tsp)(?!\w)",
    re.IGNORECASE,
)
DOSE_PART = r"[0-9০-৯]"
DOSE_FREQUENCY_REGEX = re.compile(
    rf"(?<![\d+])({DOSE_PART}\s*\+\s*{DOSE_PART}(?:\s*\+\s*{DOSE_PART})?)(?!\d|\s*\+)"
)
BENGALI_DOSE_DIGITS = str.maketrans("০১২৩৪৫৬৭৮৯", "0123456789")
DOSE_REVIEW_MARKER = "[[dose-review]]"
OCR_REVIEW_MARKER = "[[ocr-review]]"
SCHEDULE_TEXT_REGEX = re.compile(
    r"(?<!\w)(?:সকালে?|দুপুরে?|রাতে?|বিকালে?|"
    r"খাবারের\s+(?:আগে|পর(?:ে)?|সাথে)|খালি\s+পেটে|"
    r"(?:in the\s+)?(?:morning|afternoon|evening)|at\s+(?:night|bedtime)|"
    r"(?:before|after|with)\s+(?:meals?|food|breakfast|lunch|dinner)|"
    r"(?:on an?\s+)?empty\s+stomach)(?!\w)",
    re.IGNORECASE,
)


def prescription_lines(raw_text: str) -> list[str]:
    lines = []
    for raw_line in raw_text.splitlines():
        line = raw_line.strip().replace("＋", "+").replace("﹢", "+")
        if not line:
            continue
        if lines and MEDICINE_PREFIX_REGEX.search(lines[-1]):
            previous = lines[-1]
            combined = f"{previous} {line}"
            match = DOSE_FREQUENCY_REGEX.search(combined)
            if (match and (
                (not DOSE_FREQUENCY_REGEX.search(previous)
                 and DOSE_FREQUENCY_REGEX.match(line)
                 and not MEDICINE_PREFIX_REGEX.search(line))
                or (match.start() < len(previous) < match.end())
            )) or (
                (DOSE_AMOUNT_REGEX.match(line) and not DOSE_AMOUNT_REGEX.search(previous)
                 or SCHEDULE_TEXT_REGEX.match(line) and not SCHEDULE_TEXT_REGEX.search(previous))
                and not re.search(r"\b(?:follow.up|review)\b|ফলো.?আপ|দেখা করবেন", line, re.IGNORECASE)
            ):
                lines[-1] = combined
                continue
        lines.append(line)
    return lines

def extract_structured_prescription(raw_text: str) -> Dict[str, Any]:
    """
    Parses OCR text into structured tests and medications.
    
    CRITICAL MEDICAL SAFETY:
    If the prescription text is empty, illegible, or unrecognizable, 
    it strictly DOES NOT inject default fake medicines. 
    It flags uncertainty and prompts the patient to confirm or enter manually.
    """
    ocr_needs_review = OCR_REVIEW_MARKER in raw_text if raw_text else False
    clean_raw_text = raw_text.replace(OCR_REVIEW_MARKER, "").strip() if raw_text else ""
    if len(clean_raw_text) < 10:
        return {
            "doctor_name": None,
            "clinic_name": None,
            "prescription_date": None,
            "extracted_items": [],
            "extracted_medicines": [],
            "total_items": 0,
            "is_unreadable": True,
            "safety_warning_bangla": "⚠️ প্রেসক্রিপশনের ছবিটি অস্পষ্ট বা লেখা চিহ্নিত করা সম্ভব হয়নি। রোগীর সর্বোচ্চ সুরক্ষার স্বার্থে কিউরোভিয়া কোনো কাল্পনিক ঔষধ বা টেস্ট সাজেস্ট করবে না। অনুগ্রহ করে প্রেসক্রিপশন দেখে নিজে টেস্ট/ঔষধ যোগ করুন অথবা পরিষ্কার ছবি আপলোড করুন।",
            "safety_disclaimer": "Curovia strictly preserves doctor instructions. It never guesses unreadable medications."
        }

    lines = prescription_lines(clean_raw_text)

    doctor_name = "চিকিৎসক (প্রেসক্রিপশন অনুযায়ী)"
    clinic_name = "মেডিকেল সেন্টার / হাসপাতাল"
    prescription_date = None

    # Parse header metadata if present
    for line in lines[:8]:
        lower = line.lower()
        if any(d in lower for d in ["dr.", "prof.", "doctor", "ডাঃ", "ডাক্তার"]):
            doctor_name = line.replace("Doctor:", "").replace("Doctor", "").strip()
        elif any(c in lower for c in ["hospital", "clinic", "medical", "হাসপাতাল"]):
            clinic_name = line.replace("Hospital:", "").replace("Clinic:", "").strip()
        elif any(dt in lower for dt in ["date", "তারিখ"]):
            m = re.search(r"(\d{1,2}[/\-\.]\d{1,2}[/\-\.]\d{2,4})", line)
            if m:
                prescription_date = m.group(1)

    extracted_items: List[Dict[str, Any]] = []
    extracted_medicines: List[Dict[str, Any]] = []
    seen_tests = set()

    for line in lines:
        dose_needs_review = DOSE_REVIEW_MARKER in line
        line = line.replace(DOSE_REVIEW_MARKER, "").strip()
        lower = line.lower()
        has_med_prefix = MEDICINE_PREFIX_REGEX.search(line)

        # 1. Match diagnostic tests
        matched_test = None
        if not has_med_prefix:
            for key, info in KNOWN_TEST_CATALOG.items():
                if re.search(r"\b" + re.escape(key) + r"\b", lower):
                    matched_test = info
                    break

        if matched_test and matched_test["name"] not in seen_tests:
            seen_tests.add(matched_test["name"])
            extracted_items.append({
                "item_type": "DIAGNOSTIC_TEST",
                "item_name": matched_test["name"],
                "raw_text": line,
                "instruction_text": matched_test["instruction"],
                "timing_text": matched_test["timing"],
                "confidence_score": 0.75 if ocr_needs_review else 0.95,
                "is_uncertain": ocr_needs_review,
                "conflict_note": "OCR recognition is uncertain; verify against the prescription." if ocr_needs_review else None
            })
            continue

        # 2. Match prescribed medicines (Tab, Cap, Syp, 1+0+1, mg, etc.)
        has_freq = DOSE_FREQUENCY_REGEX.search(line)
        has_mg = re.search(r"\b\d+\s*(mg|ml|gm|mcg)\b", line, re.IGNORECASE)

        if has_med_prefix or (has_freq and has_mg) or any(w in lower for w in ["seclo", "metformin", "napa", "losartan", "atorvastatin", "sergel", "pantoprazole", "azithromycin", "cefixime", "paracetamol"]):
            meal_relation = None
            schedule_start = has_freq.start() if has_freq else len(line)
            schedule_match = SCHEDULE_TEXT_REGEX.search(line)
            if schedule_match:
                schedule_start = min(schedule_start, schedule_match.start())
            amount_match = DOSE_AMOUNT_REGEX.search(line)
            if amount_match:
                schedule_start = min(schedule_start, amount_match.start())
            for relation, phrases in (
                ("BEFORE_MEAL", ("before meal", "empty stomach", "খালি পেটে", "খাবারের আগে")),
                ("AFTER_MEAL", ("after meal", "খাবারের পর")),
                ("WITH_MEAL", ("with meal", "খাবারের সাথে")),
            ):
                matches = [lower.index(phrase) for phrase in phrases if phrase in lower]
                if matches:
                    meal_relation = relation
                    schedule_start = min(schedule_start, *matches)
                    break

            frequency = re.sub(r"\s+", "", has_freq.group(1)).translate(BENGALI_DOSE_DIGITS) if has_freq else None
            strength = has_mg.group(0) if has_mg else None
            medicine_name = line[:schedule_start].strip(" -–—:;,(") or line
            schedule = line[schedule_start:].strip()
            if has_freq:
                schedule = DOSE_FREQUENCY_REGEX.sub(lambda _: frequency, schedule, count=1)
            uncertain = ocr_needs_review or dose_needs_review or not has_med_prefix or not schedule
            confidence = 0.75 if uncertain else 0.90
            extracted_medicines.append({
                "medicine_name": medicine_name,
                "dosage": strength,
                "frequency": frequency,
                "meal_relation": meal_relation,
                "time_slot": None,
                "sequence_order": None,
                "instructions": schedule,
                "raw_text": line,
                "confidence_score": confidence,
                "is_uncertain": uncertain
            })

            extracted_items.append({
                "item_type": "MEDICATION",
                "item_name": medicine_name,
                "raw_text": line,
                "instruction_text": schedule,
                "timing_text": "",
                "confidence_score": confidence,
                "is_uncertain": uncertain,
                "conflict_note": (
                    "OCR recognition is uncertain; verify against the prescription." if ocr_needs_review
                    else "সময়সূচি শনাক্ত হয়নি। প্রেসক্রিপশন দেখে যোগ করুন।" if not schedule
                    else "শনাক্ত করা ডোজ প্রেসক্রিপশনের সঙ্গে মিলিয়ে নিন।" if dose_needs_review
                    else "শনাক্ত করা ওষুধের নাম প্রেসক্রিপশনের সঙ্গে মিলিয়ে নিন।" if uncertain
                    else None
                )
            })
            continue

        # 3. Follow-up consultation
        if any(w in lower for w in ["follow up", "re-visit", "রিভিউ", "দেখা করবেন", "see after"]):
            extracted_items.append({
                "item_type": "FOLLOW_UP",
                "item_name": "চিকিৎসকের সাথে ফলো-আপ সাক্ষাৎ",
                "raw_text": line,
                "instruction_text": line,
                "timing_text": "টেস্ট রিপোর্ট সম্পন্ন হওয়ার পর",
                "confidence_score": 0.75 if ocr_needs_review else 0.92,
                "is_uncertain": ocr_needs_review,
                "conflict_note": "OCR recognition is uncertain; verify against the prescription." if ocr_needs_review else None
            })

    # STRICT CLINICAL SAFETY:
    # If no items could be identified from the text, return empty list!
    # DO NOT inject fake default items.
    is_unreadable = len(extracted_items) == 0

    return {
        "doctor_name": doctor_name,
        "clinic_name": clinic_name,
        "prescription_date": prescription_date,
        "raw_ocr_preview": clean_raw_text.replace(DOSE_REVIEW_MARKER, "")[:300],
        "extracted_items": extracted_items,
        "extracted_medicines": extracted_medicines,
        "total_items": len(extracted_items),
        "is_unreadable": is_unreadable,
        "safety_warning_bangla": "⚠️ প্রেসক্রিপশনে কোনো পরিচিত টেস্ট বা ঔষধ শনাক্ত করা সম্ভব হয়নি। রোগীর জীবনের নিরাপত্তার স্বার্থে কোনো অনুমানমূলক ঔষধ বা টেস্ট তৈরি করা হয়নি। আপনি চাইলে নিচে 'নতুন টেস্ট/ঔষধ যোগ করুন' বাটনে ক্লিক করে সঠিক তথ্য লিখে নিতে পারেন।" if is_unreadable else None,
        "safety_disclaimer": "কিউরোভিয়া কোনো প্রকার রোগ নির্ণয় করে না বা অনুমানমূলক ঔষধ প্রদান করে না।"
    }
