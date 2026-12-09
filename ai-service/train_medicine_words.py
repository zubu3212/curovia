"""Train and evaluate a local classifier for cropped handwritten medicine names."""

import argparse
import csv
import hashlib
import io
import json
from pathlib import Path
import zipfile

import cv2
import joblib
import numpy as np
from PIL import Image, ImageOps
from skimage.feature import hog
from sklearn.metrics import accuracy_score
from sklearn.svm import SVC


def word_features(data):
    with Image.open(io.BytesIO(data)) as image:
        gray = ImageOps.autocontrast(ImageOps.exif_transpose(image).convert("L"))
        pixels = np.asarray(gray)

    _, ink = cv2.threshold(pixels, 0, 255, cv2.THRESH_BINARY_INV | cv2.THRESH_OTSU)
    points = cv2.findNonZero(ink)
    if points is not None:
        x, y, width, height = cv2.boundingRect(points)
        pixels = pixels[y:y + height, x:x + width]

    word = cv2.resize(pixels, (120, 40), interpolation=cv2.INTER_AREA)
    padded = cv2.copyMakeBorder(word, 4, 4, 4, 4, cv2.BORDER_CONSTANT, value=255)
    return hog(padded, pixels_per_cell=(8, 8), cells_per_block=(2, 2)).astype(np.float32)


def read_split(archive, split, prior_hashes):
    stem = split.lower()
    labels_file = next(name for name in archive.namelist()
                       if name.endswith(f"/{split}/{stem}_labels.csv"))
    folder = labels_file.rsplit("/", 1)[0]
    rows = csv.DictReader(archive.read(labels_file).decode("utf-8-sig").splitlines())
    features, labels = [], []
    hashes = set()
    skipped = 0

    for row in rows:
        data = archive.read(f"{folder}/{stem}_words/{row['IMAGE']}")
        digest = hashlib.sha256(data).digest()
        if digest in prior_hashes or digest in hashes:
            skipped += 1
            continue
        hashes.add(digest)
        features.append(word_features(data))
        labels.append(row["MEDICINE_NAME"].strip())

    prior_hashes.update(hashes)
    print(f"{split}: {len(labels)} samples, {skipped} exact duplicates skipped", flush=True)
    return np.asarray(features), np.asarray(labels)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("--output", type=Path, default=Path("models"))
    args = parser.parse_args()

    seen = set()
    with zipfile.ZipFile(args.archive) as archive:
        train_x, train_y = read_split(archive, "Training", seen)
        val_x, val_y = read_split(archive, "Validation", seen)
        test_x, test_y = read_split(archive, "Testing", seen)

    model = None
    best_validation = -1.0
    for cost in (1, 10, 30):
        candidate = SVC(C=cost, kernel="rbf", cache_size=256)
        candidate.fit(train_x, train_y)
        score = accuracy_score(val_y, candidate.predict(val_x))
        print(f"C={cost}: validation accuracy {score:.2%}", flush=True)
        if score > best_validation:
            model, best_validation = candidate, score

    report = {
        "task": "Known medicine names in pre-cropped word images",
        "classes": len(model.classes_),
        "training_samples": len(train_y),
        "validation_samples": len(val_y),
        "test_samples": len(test_y),
        "validation_accuracy": best_validation,
        "test_accuracy": accuracy_score(test_y, model.predict(test_x)),
    }
    args.output.mkdir(parents=True, exist_ok=True)
    joblib.dump(model, args.output / "medicine_word_classifier.joblib", compress=3)
    (args.output / "medicine_word_metrics.json").write_text(
        json.dumps(report, indent=2) + "\n", encoding="utf-8"
    )
    print(json.dumps(report, indent=2), flush=True)


if __name__ == "__main__":
    main()
