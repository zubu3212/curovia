"""Train or run a local medicine-region detector for prescription photos."""

import argparse
import hashlib
import json
import random
import zipfile
from pathlib import Path

import numpy as np
import torch
from PIL import Image, ImageDraw, ImageOps
from torch import nn
from torch.nn import functional as F
from torch.utils.data import DataLoader, TensorDataset

SIZE = 320
GRID = 40
EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}


def image_tensor(path):
    with Image.open(path) as source:
        image = source.convert("L").resize((SIZE, SIZE), Image.Resampling.BILINEAR)
        pixels = np.asarray(ImageOps.autocontrast(image), dtype=np.float32) / 255
    return torch.from_numpy(pixels).unsqueeze(0)


def load_labels(folder, archive_path):
    by_hash = {
        hashlib.sha256(path.read_bytes()).digest(): path
        for path in sorted(folder.iterdir()) if path.suffix.lower() in EXTENSIONS
    }
    samples = {}
    with zipfile.ZipFile(archive_path) as archive:
        members = set(archive.namelist())
        for entry in sorted(members):
            if "/images/" not in entry or Path(entry).suffix.lower() not in EXTENSIONS:
                continue
            digest = hashlib.sha256(archive.read(entry)).digest()
            label = entry.replace("/images/", "/labels/").rsplit(".", 1)[0] + ".txt"
            if digest not in by_hash or label not in members or digest in samples:
                continue
            boxes = []
            for line in archive.read(label).decode("utf-8-sig").splitlines():
                if not line.strip():
                    continue
                cls, x, y, w, h = map(float, line.split())
                if cls != 1 or not (0 <= x < 1 and 0 <= y < 1 and 0 < w <= 1 and 0 < h <= 1):
                    raise ValueError(f"Unexpected box in {label}")
                boxes.append((x, y, w, h))
            samples[digest] = (by_hash[digest], boxes)
    return list(samples.values())


def targets(boxes):
    target = torch.zeros(5, GRID, GRID)
    for x, y, w, h in boxes:
        col, row = int(x * GRID), int(y * GRID)
        target[:, row, col] = torch.tensor([1, x * GRID - col, y * GRID - row, w, h])
    return target


def detector():
    layers = []
    for before, after, stride in ((1, 12, 2), (12, 20, 2), (20, 32, 2),
                                  (32, 48, 1), (48, 48, 1), (48, 48, 1)):
        layers.extend([nn.Conv2d(before, after, 3, stride, 1, bias=False),
                       nn.BatchNorm2d(after), nn.SiLU()])
    head = nn.Conv2d(48, 5, 1)
    with torch.no_grad():
        head.bias[0] = -4
        head.bias[3:] = torch.tensor([-1.4, -3.2])
    return nn.Sequential(*layers, head)


def iou(first, second):
    ax, ay, aw, ah = first
    bx, by, bw, bh = second
    width = max(0, min(ax + aw / 2, bx + bw / 2) - max(ax - aw / 2, bx - bw / 2))
    height = max(0, min(ay + ah / 2, by + bh / 2) - max(ay - ah / 2, by - bh / 2))
    overlap = width * height
    return overlap / (aw * ah + bw * bh - overlap)


def decode(prediction, threshold):
    scores, indices = prediction[0].flatten().topk(40)
    candidates = []
    for score, index in zip(scores.tolist(), indices.tolist()):
        if score < threshold:
            break
        row, col = divmod(index, GRID)
        x, y, w, h = prediction[1:, row, col].tolist()
        box = ((col + x) / GRID, (row + y) / GRID, w, h)
        if all(iou(box, existing) < .35 for _, existing in candidates):
            candidates.append((score, box))
    return candidates


def evaluate(predictions, samples, threshold):
    hits = total_predictions = total_boxes = 0
    for prediction, (_, boxes) in zip(predictions, samples):
        remaining = list(boxes)
        total_boxes += len(remaining)
        for _, box in decode(prediction, threshold):
            total_predictions += 1
            overlap, index = max(
                ((iou(box, actual), index) for index, actual in enumerate(remaining)),
                default=(0, -1),
            )
            if overlap >= .5:
                hits += 1
                remaining.pop(index)
    precision = hits / max(total_predictions, 1)
    recall = hits / max(total_boxes, 1)
    return {"precision": precision, "recall": recall,
            "f1": 2 * precision * recall / max(precision + recall, 1e-9)}


def predict(model, images):
    model.eval()
    with torch.inference_mode():
        return torch.cat([model(batch).sigmoid() for batch in images.split(16)])


def train(folder, archive, output, epochs):
    samples = load_labels(folder, archive)
    if len(samples) < 30:
        raise ValueError("Fewer than 30 unique photos matched the annotation archive")
    random.Random(238).shuffle(samples)
    holdout = len(samples) // 6
    train_set, validation, test = samples[2 * holdout:], samples[:holdout], samples[holdout:2 * holdout]
    print(f"Matched {len(samples)} labeled photos. Train/validation/test: "
          f"{len(train_set)}/{len(validation)}/{len(test)}", flush=True)

    def images(split):
        return torch.stack([image_tensor(path) for path, _ in split])

    train_data = TensorDataset(images(train_set), torch.stack([targets(boxes) for _, boxes in train_set]))
    loader = DataLoader(train_data, batch_size=12, shuffle=True)
    val_images = images(validation)
    model = detector()
    optimizer = torch.optim.AdamW(model.parameters(), lr=.002)
    best_f1 = -1.0
    for epoch in range(1, epochs + 1):
        model.train()
        for batch, target in loader:
            optimizer.zero_grad()
            logits = model(batch)
            positive = target[:, 0].bool()
            probability = logits[:, 0].sigmoid()
            weights = torch.where(positive, 1 - probability, probability).square()
            classification = F.binary_cross_entropy_with_logits(logits[:, 0], target[:, 0], reduction="none")
            loss = (classification * weights).sum() / positive.sum().clamp_min(1)
            if positive.any():
                actual = target[:, 1:].movedim(1, -1)[positive]
                found = logits[:, 1:].sigmoid().movedim(1, -1)[positive]
                scale = torch.tensor([1, 1, 4, 12])
                loss = loss + 4 * F.smooth_l1_loss(found * scale, actual * scale)
            loss.backward()
            optimizer.step()

        predictions = predict(model, val_images)
        threshold, score = max(
            ((level, evaluate(predictions, validation, level)) for level in (.03, .06, .12, .2, .35, .5)),
            key=lambda result: result[1]["f1"],
        )
        print(f"Epoch {epoch}: validation F1 {score['f1']:.3f}", flush=True)
        if score["f1"] > best_f1:
            best_f1 = score["f1"]
            best = {name: value.detach().clone() for name, value in model.state_dict().items()}
            best_threshold = threshold

    model.load_state_dict(best)
    metrics = {
        "label": "medicine region", "iou_threshold": .5, "confidence_threshold": best_threshold,
        "training_photos": len(train_set), "validation_photos": len(validation), "test_photos": len(test),
        "test": evaluate(predict(model, images(test)), test, best_threshold),
    }
    output.mkdir(parents=True, exist_ok=True)
    torch.save(best, output / "prescription_region_detector.pt")
    (output / "prescription_region_metrics.json").write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    print(json.dumps(metrics, indent=2))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("photos", type=Path, help="Folder for training, or one photo for detection")
    parser.add_argument("--labels", type=Path, help="ZIP archive containing YOLO box labels")
    parser.add_argument("--output", type=Path, default=Path("models"))
    parser.add_argument("--epochs", type=int, default=18)
    parser.add_argument("--annotated", type=Path, help="Save a copy of the photo with candidate boxes")
    args = parser.parse_args()
    if args.epochs < 1:
        parser.error("--epochs must be positive")
    if args.annotated and (args.labels or args.annotated.resolve() == args.photos.resolve()):
        parser.error("--annotated requires single-photo detection and a separate output path")
    torch.set_num_threads(4)
    torch.manual_seed(238)
    if args.labels:
        train(args.photos, args.labels, args.output, args.epochs)
    else:
        model = detector()
        model.load_state_dict(torch.load(args.output / "prescription_region_detector.pt", weights_only=True))
        metrics = json.loads((args.output / "prescription_region_metrics.json").read_text(encoding="utf-8"))
        result = decode(predict(model, image_tensor(args.photos).unsqueeze(0))[0], metrics["confidence_threshold"])
        print(json.dumps([{"score": score, "box_xywh_normalized": box} for score, box in result]))
        if args.annotated:
            with Image.open(args.photos) as source:
                preview = source.convert("RGB")
            draw = ImageDraw.Draw(preview)
            for _, (x, y, w, h) in result:
                draw.rectangle(
                    ((x - w / 2) * preview.width, (y - h / 2) * preview.height,
                     (x + w / 2) * preview.width, (y + h / 2) * preview.height),
                    outline="#00a68a", width=max(2, preview.width // 250),
                )
            preview.save(args.annotated)


if __name__ == "__main__":
    main()
