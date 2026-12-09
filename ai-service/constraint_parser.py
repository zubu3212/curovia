import re
from typing import Dict, Any

def parse_user_preferences(text: str) -> Dict[str, Any]:
    """
    Interprets natural language preferences in Bangla or English into structured planning constraints.
    Examples:
      - "আমার বাজেট ৫০০০ টাকা, ধানমন্ডি বা পান্থপথ এলাকায় টেস্ট করাতে চাই"
      - "Budget 4000 BDT, Mirpur area, prefer morning hours by rickshaw"
    """
    raw_lower = text.lower()
    
    # 1. Budget extraction (Bengali digits or Arabic digits)
    # Bengali digit mapping: ০=0, ১=1, ২=2, ৩=3, ৪=4, ৫=5, ৬=6, ৭=7, ৮=8, ৯=9
    bn_to_en = {'০':'0', '১':'1', '২':'2', '৩':'3', '৪':'4', '৫':'5', '৬':'6', '৭':'7', '৮':'8', '৯':'9'}
    normalized_text = "".join(bn_to_en.get(c, c) for c in raw_lower)
    
    budget = 5000.0
    amount = r"(?<![\d,])(\d{1,3}(?:,\d{3})+|\d{3,6})(?![\d,])"
    budget_match = re.search(rf"(?:বাজেট|budget)\s*[:=]?\s*(?:৳\s*)?{amount}", normalized_text)
    if not budget_match:
        budget_match = re.search(rf"{amount}\s*(?:টাকা|bdt\b|tk\b)", normalized_text)
    if not budget_match:
        # Check any standalone 4-5 digit number
        number_match = re.search(amount, normalized_text)
        if number_match:
            budget = float(number_match.group(1).replace(",", ""))
    else:
        budget = float(budget_match.group(1).replace(",", ""))

    # 2. Location / Area extraction
    area = "Dhanmondi"
    if any(k in normalized_text for k in ["ধানমন্ডি", "dhanmondi"]):
        area = "Dhanmondi"
    elif any(k in normalized_text for k in ["পান্থপথ", "panthapath", "green road"]):
        area = "Panthapath"
    elif any(k in normalized_text for k in ["মিরপুর", "mirpur"]):
        area = "Mirpur"
    elif any(k in normalized_text for k in ["বনানী", "banani"]):
        area = "Banani"
    elif any(k in normalized_text for k in ["উত্তরা", "uttara"]):
        area = "Uttara"
    elif any(k in normalized_text for k in ["বসুন্ধরা", "bashundhara"]):
        area = "Bashundhara"

    # 3. Transport Mode
    transport = "CAR_RIDESHARE"
    if any(k in normalized_text for k in ["রিকশা", "rickshaw", "রিকশায়"]):
        transport = "RICKSHAW"
    elif any(k in normalized_text for k in ["হেঁটে", "walking", "পায়ে হেঁটে"]):
        transport = "WALKING"
    elif any(k in normalized_text for k in ["বাস", "bus"]):
        transport = "BUS"
    elif any(k in normalized_text for k in ["গাড়ি", "উবার", "uber", "car", "rideshare", "সিএনজি", "cng"]):
        transport = "CAR_RIDESHARE"

    # 4. Available time window
    time_window = "Morning (08:00 - 12:00)"
    if any(k in normalized_text for k in ["বিকাল", "বিকেল", "afternoon", "সন্ধ্যা", "evening"]):
        time_window = "Afternoon (02:00 - 06:00)"
    elif any(k in normalized_text for k in ["সকাল", "morning", "সকালে"]):
        time_window = "Morning (08:00 - 12:00)"

    return {
        "max_budget": budget,
        "preferred_area": area,
        "transport_mode": transport,
        "available_time_window": time_window,
        "max_travel_time_mins": 45,
        "interpreted_from": text,
        "explanation": f"বাজেট ৳{budget:,.0f}, এলাকা {area}, যাতায়াত মাধ্যম {transport}, সময় {time_window} নির্ধারণ করা হয়েছে।"
    }
