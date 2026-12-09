"""Generate local, unlabeled line crops for human transcription of prescriptions."""

import argparse
import csv
import hashlib
import json
from pathlib import Path

from PIL import Image, ImageOps
import numpy as np
from rapidocr_onnxruntime import RapidOCR


def prepare(source, output):
    output.mkdir(parents=True, exist_ok=True)
    detector = RapidOCR().text_detector
    seen = set()
    manifest = []
    audit = {"images": 0, "duplicates": 0, "without_boxes": 0, "unreadable": 0, "crops": 0}
    for path in sorted(source.rglob("*")):
        if path.suffix.lower() not in {".jpg", ".jpeg", ".png"} or not path.is_file():
            continue
        audit["images"] += 1
        try:
            with Image.open(path) as original:
                image = ImageOps.exif_transpose(original).convert("RGB")
        except OSError:
            audit["unreadable"] += 1
            continue
        group = hashlib.sha256(str(image.size).encode() + image.tobytes()).hexdigest()
        if group in seen:
            audit["duplicates"] += 1
            continue
        seen.add(group)
        pixels = np.ascontiguousarray(np.asarray(image)[:, :, ::-1])
        boxes, _ = detector(pixels)
        count_before = len(manifest)
        for index, box in enumerate(sorted(boxes, key=lambda box: (box[:, 1].min(), box[:, 0].min()))
                                    if boxes is not None else []):
            left, top = np.floor(box.min(axis=0)).astype(int)
            right, bottom = np.ceil(box.max(axis=0)).astype(int)
            bounds = (max(0, left), max(0, top), min(image.width, right), min(image.height, bottom))
            if bounds[0] >= bounds[2] or bounds[1] >= bounds[3]:
                continue
            name = f"{group}/{index:03}.png"
            crop_path = output / "crops" / name
            crop_path.parent.mkdir(exist_ok=True, parents=True)
            image.crop(bounds).save(crop_path)
            manifest.append({"image": f"crops/{name}", "transcript": "", "group_id": group,
                             "split": "", "source_image": path.relative_to(source).as_posix()})
        if len(manifest) == count_before:
            audit["without_boxes"] += 1
    audit["crops"] = len(manifest)
    manifest_path = output / "unlabeled_crops.csv"
    with manifest_path.open("x", encoding="utf-8-sig", newline="") as stream:
        writer = csv.DictWriter(stream, fieldnames=["image", "transcript", "group_id", "split", "source_image"])
        writer.writeheader()
        writer.writerows(manifest)
    (output / "inventory.json").write_text(json.dumps(audit, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(audit), flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    if not args.source.is_dir():
        parser.error("Source directory does not exist")
    if args.output.exists():
        parser.error("Choose a new output directory")
    prepare(args.source, args.output)
