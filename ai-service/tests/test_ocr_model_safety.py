import io

import pytest
from PIL import Image

import ocr_engine
from prescription_extractor import OCR_REVIEW_MARKER, extract_structured_prescription
from train_handwriting import script


def test_unreadable_image_stays_empty(monkeypatch):
    monkeypatch.setattr(ocr_engine, "get_rapid_ocr", lambda: lambda pixels: ([], None))
    image = io.BytesIO()
    Image.new("RGB", (16, 16), "white").save(image, format="PNG")
    assert ocr_engine.extract_text_from_file(image.getvalue(), "unreadable.png") == ""


def test_script_classification_includes_bengali_codepoints_and_mixed_text():
    assert script("ৎ") == "bangla"
    assert script("বাংলা Rx") == "mixed"


@pytest.mark.parametrize(("format_name", "filename"), [("PNG", "image.png"), ("PDF", "scan.pdf")])
def test_low_confidence_result_requires_confirmation(monkeypatch, format_name, filename):
    image = io.BytesIO()
    Image.new("RGB", (200, 80), "white").save(image, format=format_name)
    monkeypatch.setattr(ocr_engine, "get_rapid_ocr", lambda: lambda pixels: (
        [(None, "Tab. Napa 500mg 1+0+1", 0.75)], None
    ))
    raw_text = ocr_engine.extract_text_from_file(image.getvalue(), filename)
    assert raw_text.startswith(OCR_REVIEW_MARKER)
    structured = extract_structured_prescription(raw_text)
    assert OCR_REVIEW_MARKER not in structured["raw_ocr_preview"]
    assert structured["extracted_medicines"][0]["is_uncertain"] is True


def test_unavailable_model_is_not_reported_as_unreadable(monkeypatch):
    def unavailable():
        raise MemoryError("Not enough RAM")

    monkeypatch.setattr(ocr_engine, "get_rapid_ocr", unavailable)
    with pytest.raises(MemoryError):
        ocr_engine.read_prescription_image(Image.new("RGB", (16, 16)))


def test_dose_read_from_crop_is_prefilled_for_review():
    image = Image.new("RGB", (300, 130), "white")
    box = [[20, 20], [150, 20], [150, 40], [20, 40]]
    rows = [(box, "Tab. Napa 500mg", 0.97)]
    lines = ocr_engine.read_dose_regions(
        image, rows, lambda crop: [(None, "১+০+১", 0.9)]
    )
    result = extract_structured_prescription("\n".join(lines))
    medicine = result["extracted_medicines"][0]
    assert medicine["instructions"] == "1+0+1"
    assert medicine["is_uncertain"] is True
