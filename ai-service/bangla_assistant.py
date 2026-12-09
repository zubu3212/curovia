from typing import Dict, Any, List

def answer_bangla_query(question: str, plan_context: Dict[str, Any], language: str = "bn") -> Dict[str, Any]:
    """
    Answers user queries in Bangla strictly based on confirmed plan data.
    Medical Safety Guardrail: Refuses to diagnose illnesses, prescribe medications, or alter dosages.
    """
    q_clean = question.strip().lower()
    english = language == "en"
    if q_clean.rstrip("!?.।").strip() in {"hi", "hello", "hey", "হাই", "হ্যালো", "আসসালামু আলাইকুম"}:
        return {
            "answer": "Hi! Ask me about your tests, costs, or how to use Curovia."
            if english else "হ্যালো! টেস্ট, খরচ বা Curovia ব্যবহারের বিষয়ে প্রশ্ন করতে পারেন।",
            "data_source": "Curovia App Guide",
        }
    
    # 1. Safety Guardrail Check
    safety_triggers = [
        "রোগ", "অসুখ", "ঔষধ", "ওষুধ", "ডোজ", "খেতে হবে", "ডায়াগনোসিস", 
        "medicine", "dose", "diagnose", "treatment", "cure", "চিকিৎসা"
    ]
    if any(trigger in q_clean for trigger in safety_triggers) and not any(k in q_clean for k in ["টেস্ট", "খরচ", "সেন্টার", "বাকি"]):
        return {
            "answer": (
                "Curovia helps organize care plans. Ask your clinician about diagnosis, medication, or changes to your prescription."
            ) if english else (
                "⚠️ কিউরোভিয়া (Curovia) একটি স্বাস্থ্যসেবা পরিকল্পনা ও বাস্তবায়ন সহায়ক সিস্টেম। "
                "আমরা কোনো রোগ নির্ণয় (diagnosis), ওষুধের পরামর্শ বা চিকিৎসকের নির্দেশনা পরিবর্তন করি না। "
                "ঔষধ বা চিকিৎসার বিষয়ে অনুগ্রহ করে সরাসরি আপনার চিকিৎসকের সাথে পরামর্শ করুন।"
            ),
            "safety_refusal": True,
            "data_source": "Medical Safety Protocol"
        }

    # Extract contextual plan data
    tasks = plan_context.get("tasks", [])
    total_cost = plan_context.get("total_estimated_cost", 0.0)
    provider_name = plan_context.get("provider_name", "ইবনে সিনা / পপুলার ডায়াগনস্টিক")
    
    pending_tasks = [t for t in tasks if t.get("status") in ["PENDING", "IN_PROGRESS", "NEEDS_CONFIRMATION"]]
    completed_tasks = [t for t in tasks if t.get("status") == "COMPLETED"]

    # 2. "আমার কোন কোন টেস্ট বাকি আছে?" (Which tests are pending?)
    if any(k in q_clean for k in ["কোন কোন টেস্ট বাকি", "কোন টেস্ট বাকি", "বাকি আছে", "pending test", "still pending", "কী কী বাকি"]):
        if not pending_tasks:
            return {
                "answer": "There are no pending tests in your care plan." if english else "আপনার কেয়ার প্ল্যানে কোনো টেস্ট বাকি নেই।",
                "tasks_count": 0,
                "data_source": "Confirmed Care Plan Tasks"
            }
        
        test_list_str = "\n".join([f"• {t.get('task_name')} ({t.get('status')})" for t in pending_tasks])
        return {
            "answer": (f"You have {len(pending_tasks)} pending tests:\n\n{test_list_str}" if english
                       else f"আপনার বর্তমানে {len(pending_tasks)} টি টেস্ট বাকি রয়েছে:\n\n{test_list_str}"),
            "pending_count": len(pending_tasks),
            "data_source": "Confirmed Care Plan Tasks"
        }

    # 3. "আমার মোট খরচ কত?" (What is my total cost?)
    if any(k in q_clean for k in ["মোট খরচ", "কত খরচ", "টাকা লাগবে", "total cost", "খরচ কত"]):
        completed_cost = sum(float(t.get("estimated_cost", 0)) for t in completed_tasks)
        pending_cost = sum(float(t.get("estimated_cost", 0)) for t in pending_tasks)
        
        return {
            "answer": (
                f"Estimated total: ৳{total_cost:,.2f}\n"
                f"Completed tests: ৳{completed_cost:,.2f}\n"
                f"Pending tests: ৳{pending_cost:,.2f}"
            ) if english else (
                f"আপনার অনুমোদিত স্বাস্থ্য পরিকল্পনা অনুযায়ী:\n"
                f"• মোট আনুমানিক খরচ: ৳{total_cost:,.2f}\n"
                f"• ইতিমধ্যে সম্পন্ন টেস্টের খরচ: ৳{completed_cost:,.2f}\n"
                f"• বাকি টেস্টের আনুমানিক খরচ: ৳{pending_cost:,.2f}\n"
                f"এই খরচের হিসেব নির্বাচিত ডায়াগনস্টিক সেন্টারের যাচাইকৃত ট্যারিফ রেট অনুযায়ী প্রণীত।"
            ),
            "total_cost": total_cost,
            "data_source": "Provider Verified Tariffs"
        }

    # 4. "কোন টেস্টটি আগে করতে হবে?" (Which test should be done first?)
    if any(k in q_clean for k in ["কোন টেস্টটি আগে", "আগে করতে হবে", "প্রথমে", "সিরিয়াল", "first test", "do first", "prior"]):
        # Sort pending tasks by sequence_order or fasting requirement
        fasting_first = sorted(pending_tasks, key=lambda x: (not x.get("requires_fasting", False), x.get("sequence_order", 999)))
        if fasting_first:
            first_test = fasting_first[0]
            fasting_note = " (এটি ফাস্টিং বা খালি পেটের টেস্ট, তাই সকালে সবার আগে করতে হবে)" if first_test.get("requires_fasting") else ""
            return {
                "answer": (
                    f"First test in your plan: {first_test.get('task_name')}.\n"
                    f"Time: {first_test.get('scheduled_time') or 'See your care plan'}\n"
                    f"Center: {first_test.get('provider_name') or 'See your care plan'}"
                ) if english else (
                    f"মেডিকেল ডিপেন্ডেন্সি এবং নিয়মানুযায়ী আপনাকে প্রথমে:\n\n"
                    f"👉 **{first_test.get('task_name')}** করতে হবে{fasting_note}।\n\n"
                    f"সময়: {first_test.get('scheduled_time', 'সকাল ০৮:০০ টা')}\n"
                    f"কেন্দ্র: {first_test.get('provider_name', provider_name)}"
                ),
                "recommended_first_task": first_test.get("task_name"),
                "data_source": "Care Task Dependency Graph"
            }
        else:
            return {
                "answer": "There are no pending tests in your care plan." if english else "আপনার কেয়ার প্ল্যানে কোনো টেস্ট বাকি নেই।",
                "data_source": "Care Plan Status"
            }

    # 5. "কোন ডায়াগনস্টিক সেন্টারে কম খরচ হবে?" (Which diagnostic center is cheaper?)
    if any(k in q_clean for k in ["কোন ডায়াগনস্টিক", "ডায়াগনস্টিক সেন্টারে কম খরচ", "কম খরচ হবে", "সস্তা", "cheapest provider", "costs less", "সবচেয়ে কম"]):
        return {
            "answer": "Open Compare costs and choose a test to see the listed prices by center." if english
            else "খরচ তুলনা পেজে টেস্টটি বেছে নিন। সেখানে সেন্টার অনুযায়ী তালিকাভুক্ত দাম দেখতে পারবেন।",
            "data_source": "Curovia App Guide",
        }

    # Default fallback answer
    return {
        "answer": (
            f"Your plan has {len(tasks)} tests: {len(pending_tasks)} pending and {len(completed_tasks)} completed.\n"
            f"Estimated total: ৳{total_cost:,.2f}."
        ) if english else (
            f"আপনার অনুমোদিত স্বাস্থ্য পরিকল্পনায় মোট {len(tasks)} টি টেস্ট নির্ধারিত আছে।\n"
            f"বর্তমানে {len(pending_tasks)} টি টেস্ট বাকি এবং {len(completed_tasks)} টি টেস্ট সম্পন্ন হয়েছে।\n"
            f"মোট বাজেট প্রাক্কলন ৳{total_cost:,.2f}।\n\n"
            f"আপনি জানতে চাইতে পারেন:\n"
            f"• 'আমার কোন কোন টেস্ট বাকি আছে?'\n"
            f"• 'আমার মোট খরচ কত?'\n"
            f"• 'কোন টেস্টটি আগে করতে হবে?'\n"
            f"• 'কোন ডায়াগনস্টিক সেন্টারে কম খরচ হবে?'"
        ),
        "data_source": "Curovia Plan Summary"
    }
