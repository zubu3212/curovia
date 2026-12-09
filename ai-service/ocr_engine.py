import os
import io
import logging
from contextlib import closing
from functools import lru_cache
from threading import Lock
import numpy as np
from PIL import Image, ImageEnhance, ImageOps
from prescription_extractor import DOSE_FREQUENCY_REGEX, DOSE_REVIEW_MARKER, MEDICINE_PREFIX_REGEX, OCR_REVIEW_MARKER

logger = logging.getLogger(__name__)
inference_lock = Lock()


@lru_cache(maxsize=1)
def get_rapid_ocr():
    from rapidocr_onnxruntime import RapidOCR

    return RapidOCR(intra_op_num_threads=4, inter_op_num_threads=1)


def extract_text_from_file(file_bytes: bytes, filename: str) -> str:
    """
    Extract prescription text using local RapidOCR or a PDF's embedded text layer.
    """
    ext = os.path.splitext(filename)[1].lower()
    if ext == ".pdf":
        return extract_pdf_text(file_bytes)
    is_image = ext in [".png", ".jpg", ".jpeg", ".bmp", ".tif", ".tiff", ".webp"]

    if is_image:
        try:
            with Image.open(io.BytesIO(file_bytes)) as source:
                image = ImageOps.exif_transpose(source).convert("RGB")
        except (OSError, ValueError):
            return ""
        return read_prescription_image(image)

    if ext == ".txt":
        try:
            decoded = file_bytes.decode("utf-8", errors="ignore")
            printable_ratio = sum(c.isprintable() or c in "\n\r\t" for c in decoded) / max(len(decoded), 1)
            if printable_ratio > 0.85 and len(decoded.strip()) > 15:
                return decoded.strip()
        except Exception:
            pass

    # CLINICAL SAFETY GUARANTEE:
    # If the file contains unreadable handwriting or blank image, return empty string or note.
    # NEVER return fake default medicines.
    return ""


def read_prescription_image(image):
    with inference_lock:
        return read_image_text(image, get_rapid_ocr())


def read_image_text(image, ocr):
    image = image.convert("RGB")
    image.thumbnail((2400, 2400))
    def detect(source):
        pixels = np.ascontiguousarray(np.asarray(source.convert("RGB"))[:, :, ::-1])
        rows, _ = ocr(pixels)
        return [(row[0], row[1].strip(), float(row[2] or 0)) for row in rows or [] if row[1].strip()]

    rows = detect(image)
    if not rows or sum(char.isalnum() for _, line, _ in rows for char in line) < 12:
        adjusted = ImageEnhance.Sharpness(ImageEnhance.Contrast(image.convert("L")).enhance(1.8)).enhance(1.6)
        retry = detect(adjusted)
        if sum(len(line) for _, line, _ in retry) > sum(len(line) for _, line, _ in rows):
            rows = retry
    text = "\n".join(read_dose_regions(image, rows, detect))
    if sum(char.isalnum() for char in text) < 3:
        return ""
    return f"{OCR_REVIEW_MARKER}\n{text}" if any(score < 0.8 for _, _, score in rows) else text


def read_dose_regions(image, rows, detect):
    lines = [line.replace("＋", "+").replace("﹢", "+") for _, line, _ in rows]
    for index, (box, _, _) in enumerate(rows):
        if box is None or not MEDICINE_PREFIX_REGEX.search(lines[index]) or DOSE_FREQUENCY_REGEX.search(lines[index]):
            continue
        next_line = lines[index + 1] if index + 1 < len(lines) else ""
        if DOSE_FREQUENCY_REGEX.match(next_line):
            continue  # The parser already attaches a separate explicit schedule.
        x, y = zip(*box)
        height = max(y) - min(y)
        if height < 5:
            continue
        bottom = min(image.height, int(max(y) + 2 * height))
        for next_box, next_text, _ in rows[index + 1:]:
            if next_box is not None and MEDICINE_PREFIX_REGEX.search(next_text):
                bottom = min(bottom, int(min(point[1] for point in next_box)))
                break
        top = int(max(y))
        left = max(0, int(min(x) - height))
        right = min(image.width, int(max(x) + 3 * height))
        if bottom - top < 5 or right - left < 5:
            continue
        crop = image.crop((left, top, right, bottom))
        handwritten = read_digit_pattern(crop)
        if handwritten:
            lines[index] += f" {handwritten} {DOSE_REVIEW_MARKER}"
            continue
        crop = ImageOps.expand(crop.resize((2 * crop.width, 2 * crop.height)), border=12, fill="white")
        candidates = [
            match.group()
            for _, line, confidence in detect(crop) if confidence >= 0.6
            for match in DOSE_FREQUENCY_REGEX.finditer(line.replace("＋", "+").replace("﹢", "+"))
            if match.group().count("+") == 2
        ]
        if len(candidates) == 1:
            lines[index] += f" {candidates[0]} {DOSE_REVIEW_MARKER}"
    return lines


def read_digit_pattern(crop):
    import cv2

    gray = np.asarray(crop.convert("L"))
    ink = cv2.adaptiveThreshold(gray, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY_INV, 31, 12)
    _, labels, stats, centers = cv2.connectedComponentsWithStats(ink)
    glyphs = []
    for index, (x, y, width, height, area) in enumerate(stats[1:], 1):
        if width < 4 or height < 6 or not 0.55 <= width / height <= 2.2 or area < width * height * 0.2:
            continue
        if height > crop.height * 0.8 or width > 0.16 * crop.width:
            continue
        matrix = (labels[y:y + height, x:x + width] == index).astype("uint8")
        glyphs.append((x, centers[index][1], width, height, classify_dose_glyph(matrix)))
    glyphs.sort()
    matches = []
    for x, y, width, height, symbol in glyphs:
        if symbol not in ("0", "1"):
            continue
        group = [g for g in glyphs if x <= g[0] <= x + 9 * height and abs(g[1] - y) <= 0.42 * height
                 and 0.6 <= g[3] / height <= 1.7][:5]
        if len(group) != 5:
            continue
        if any(not 0 <= b[0] - (a[0] + a[2]) <= 0.9 * height for a, b in zip(group, group[1:])):
            continue
        value = "".join(g[4] for g in group)
        if len(value) == 5 and value[1] == value[3] == "+" and all(value[i] in "01" for i in (0, 2, 4)):
            matches.append(value)
    return matches[0] if len(matches) == 1 else ""


def classify_dose_glyph(matrix):
    import cv2

    height, width = matrix.shape
    row = matrix.mean(axis=1)
    center_columns = matrix[:, width // 3: (2 * width + 2) // 3].mean(axis=0)
    if row[height // 5: 3 * height // 4].max() >= .7 and center_columns.max() >= .68:
        if row[:max(1, height // 4)].mean() <= .47 and row[-max(1, height // 4):].mean() <= .47:
            return "+"
    _, _, holes, centers = cv2.connectedComponentsWithStats(np.pad(1 - matrix, 1, constant_values=1))
    for (_, _, hole_width, hole_height, area), (_, y) in zip(holes[2:], centers[2:]):
        if .30 <= (y - 1) / height <= .65 and hole_width >= .24 * width and hole_height >= .2 * height and area >= .06 * width * height:
            return "0"
    if width >= height and row[:max(1, height // 3)].max() >= .62 and row[height // 3: 3 * height // 5].min() <= .35 and row[-max(1, height // 3):].mean() >= .43:
        return "1"
    return "?"


def extract_pdf_text(data):
    import pypdfium2 as pdfium

    pages = []
    try:
        with closing(pdfium.PdfDocument(data)) as document:
            if len(document) > 20:
                logger.info("Prescription PDF exceeds the 20-page limit")
                return ""
            for index in range(len(document)):
                with closing(document[index]) as page:
                    with closing(page.get_textpage()) as text_page:
                        text = clean_text(text_page.get_text_bounded())
                    if len(text) < 12:
                        scale = min(2.5, 2400 / max(page.get_size()))
                        with closing(page.render(scale=scale)) as bitmap:
                            text = read_prescription_image(bitmap.to_pil()) or text
                    if text:
                        pages.append(text)
    except (pdfium.PdfiumError, OSError):
        logger.warning("Prescription PDF could not be read")
        return ""
    return "\n\n".join(pages)

def clean_text(text: str) -> str:
    """Removes non-printable and null byte characters from OCR string."""
    return "".join(c for c in text if c.isprintable() or c in "\n\r\t").strip()
