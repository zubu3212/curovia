import os
import logging
import asyncio
import uvicorn
from fastapi import FastAPI, File, UploadFile, HTTPException, Form
from fastapi.middleware.cors import CORSMiddleware
from starlette.concurrency import run_in_threadpool
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any

from ocr_engine import extract_text_from_file
from prescription_extractor import extract_structured_prescription
from constraint_parser import parse_user_preferences
from bangla_assistant import answer_bangla_query
from gemini_assistant import answer_app_help

app = FastAPI(
    title="Curovia AI Service",
    description="OCR, Prescription Structuring, Constraint Parsing & Bangla Assistant for Curovia",
    version="1.0.0",
)

# Enable CORS for Spring Boot backend and React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class TextPayload(BaseModel):
    raw_text: str = Field(..., description="Prescription raw text from OCR")

class ConstraintPayload(BaseModel):
    preference_text: str = Field(..., description="User preference text in Bangla or English")

class AssistantQueryPayload(BaseModel):
    question: str = Field(..., description="User question in Bangla")
    language: str = "bn"
    plan_context: Optional[Dict[str, Any]] = Field(default_factory=dict, description="Active confirmed care plan context")

@app.get("/")
def root():
    return {
        "service": "Curovia AI Service",
        "status": "RUNNING",
        "version": "1.0.0",
        "safety_rule": "The system never diagnoses diseases, prescribes medicines, recommends dosages, or modifies doctors' instructions."
    }

@app.get("/health")
def health_check():
    return {"status": "healthy", "service": "curovia-ai-service"}

@app.post("/api/ai/ocr-extract")
async def ocr_extract(file: UploadFile = File(...)):
    """
    Extracts text from uploaded prescription document (Image/PDF).
    """
    try:
        content = await file.read()
        extracted_text = await asyncio.wait_for(
            run_in_threadpool(extract_text_from_file, content, file.filename or "prescription.png"),
            timeout=80,
        )
        return {
            "file_name": file.filename,
            "file_size": len(content),
            "raw_text": extracted_text,
            "status": "SUCCESS"
        }
    except (MemoryError, FileNotFoundError, ImportError, TimeoutError) as exc:
        logging.getLogger(__name__).warning("RapidOCR unavailable: %s", type(exc).__name__)
        raise HTTPException(status_code=503, detail="OCR is temporarily unavailable.") from exc
    except Exception as exc:
        logging.getLogger(__name__).exception("RapidOCR failed")
        raise HTTPException(status_code=500, detail="OCR processing failed.") from exc

@app.post("/api/ai/structure-prescription")
def structure_prescription(payload: TextPayload):
    """
    Structures raw prescription text into test names, timings, instructions, and confidence scores.
    Flags uncertain or ambiguous items for patient confirmation.
    """
    try:
        structured = extract_structured_prescription(payload.raw_text)
        return structured
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Structuring failed: {str(e)}")

@app.post("/api/ai/parse-constraints")
def parse_constraints(payload: ConstraintPayload):
    """
    Converts natural language preferences into structured planning parameters (budget, area, transport).
    """
    try:
        parsed = parse_user_preferences(payload.preference_text)
        return parsed
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Constraint parsing failed: {str(e)}")

@app.post("/api/ai/bangla-assistant")
def bangla_assistant(payload: AssistantQueryPayload):
    """
    Bangla QA assistant answering questions strictly based on confirmed plan data.
    Enforces medical safety guardrails.
    """
    try:
        response = answer_app_help(payload.question, payload.language)
        if response is None:
            response = answer_bangla_query(payload.question, payload.plan_context or {}, payload.language)
        return response
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Assistant processing failed: {str(e)}")

if __name__ == "__main__":
    port = int(os.getenv("PORT", 8000))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=True)
