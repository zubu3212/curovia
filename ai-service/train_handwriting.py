"""Fine-tune the local Orus V0 CTC checkpoint on verified word or line transcriptions."""

import argparse
import csv
import hashlib
import json
import math
from pathlib import Path
import random
import re
import subprocess
import sys
import time

import numpy as np
from PIL import Image, ImageOps
import torch

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT / "models" / "orus-pretrained"))
from ocr_model import CHARS, RecNet, canon, decode, encode

SPLITS = {"train": "Training", "validation": "Validation", "test": "Testing"}
SCRIPTS = ("bangla", "english", "mixed", "other")


def checkpoint(path):
    state = torch.load(path, weights_only=True, map_location="cpu")
    if state["chars"] != CHARS:
        raise ValueError("Checkpoint vocabulary differs from the recognizer vocabulary")
    model = RecNet(**state["cfg"])
    model.load_state_dict(state["model"], strict=True)
    return model, state


def transform(image, height):
    gray = ImageOps.exif_transpose(image).convert("L")
    width = max(4, round(gray.width * height / gray.height))
    if width > 2048:
        raise ValueError("Crop is too wide for a single recognition line")
    gray = gray.resize((width, height), Image.Resampling.LANCZOS)
    return 1 - np.asarray(gray, dtype=np.float32) / 255


def sample(path, label, height):
    with Image.open(path) as image:
        pixels = ImageOps.exif_transpose(image).convert("L")
        digest = hashlib.sha256(str(pixels.size).encode() + pixels.tobytes()).hexdigest()
        return digest, (transform(pixels, height), label)


def load_data(directory, height, manifest=None):
    rows = {split: [] for split in SPLITS}
    if manifest:
        groups = {}
        with manifest.open(encoding="utf-8-sig", newline="") as stream:
            for row in csv.DictReader(stream):
                split, group = row["split"], row["group_id"].strip()
                if split not in rows or not group or groups.setdefault(group, split) != split:
                    raise ValueError("Each page/writer group must be assigned to exactly one valid split")
                rows[split].append((manifest.parent / row["image"], row["transcript"]))
    else:
        for split, folder in SPLITS.items():
            stem = folder.lower()
            with (directory / folder / f"{stem}_labels.csv").open(encoding="utf-8-sig", newline="") as stream:
                rows[split] = [(directory / folder / f"{stem}_words" / row["IMAGE"], row["MEDICINE_NAME"])
                               for row in csv.DictReader(stream)]

    prepared = {split: [] for split in SPLITS}
    labels_by_image = {}
    for split, entries in rows.items():
        for path, text in entries:
            label = canon(text)
            tokens = encode(label)
            if tokens is None:
                raise ValueError(f"Empty or unsupported transcription in {split}")
            digest, item = sample(path, label, height)
            labels_by_image.setdefault(digest, set()).add(label)
            required_steps = len(tokens) + sum(a == b for a, b in zip(tokens, tokens[1:]))
            prepared[split].append((digest, item, required_steps))

    datasets, audit, seen = {}, {}, set()
    # Keep held-out material out of training even when the publisher duplicated images.
    for split in reversed(SPLITS):
        data = []
        skipped = conflicts = short = 0
        for digest, item, required_steps in prepared[split]:
            if len(labels_by_image[digest]) > 1:
                conflicts += 1
                continue
            if digest in seen:
                skipped += 1
                continue
            seen.add(digest)
            if required_steps > math.ceil(item[0].shape[1] / 4):
                short += 1
                continue
            data.append(item)
        if not data:
            raise ValueError(f"No usable images in {split}")
        datasets[split] = data
        audit[split] = {"samples": len(data), "duplicates_skipped": skipped, "conflicts_skipped": conflicts,
                        "too_short_skipped": short, "scripts": {kind: sum(script(label) == kind for _, label in data)
                                                                 for kind in SCRIPTS}}
    return datasets, audit


def collate(items, height, window):
    widths = torch.tensor([ink.shape[1] for ink, _ in items], dtype=torch.long)
    x = torch.zeros(len(items), 1, height * window, 4 * math.ceil(int(max(widths)) / 4))
    center = height if window == 3 else 0
    for i, (ink, _) in enumerate(items):
        x[i, 0, center:center + height, :ink.shape[1]] = torch.from_numpy(ink)
    return x, widths


def script(text):
    bangla = bool(re.search(r"[\u0980-\u09ff]", text))
    english = bool(re.search("[A-Za-z]", text))
    return "mixed" if bangla and english else "bangla" if bangla else "english" if english else "other"


def distance(reference, prediction):
    previous = list(range(len(prediction) + 1))
    for i, symbol in enumerate(reference, 1):
        current = [i]
        for j, other in enumerate(prediction, 1):
            current.append(min(current[-1] + 1, previous[j] + 1, previous[j - 1] + (symbol != other)))
        previous = current
    return previous[-1]


def score(pairs):
    results = {}
    for category in ("overall", *SCRIPTS):
        group = [(ref, pred) for ref, pred in pairs if category == "overall" or script(ref) == category]
        results[category] = {
            "samples": len(group),
            "cer": sum(distance(ref, pred) for ref, pred in group) / sum(len(ref) for ref, _ in group) if group else None,
            "wer": sum(distance(ref.split(), pred.split()) for ref, pred in group)
            / sum(len(ref.split()) for ref, _ in group) if group else None,
            "exact_accuracy": sum(ref == pred for ref, pred in group) / len(group) if group else None,
        }
    return results


def epoch(model, samples, batch_size, loss, optimizer=None):
    model.eval()
    if optimizer:
        model.blocks[-1].train()
        model.blocks[-2].train()
        model.head.train()
    batches = sorted(samples, key=lambda item: item[0].shape[1])
    batches = [batches[i:i + batch_size] for i in range(0, len(batches), batch_size)]
    if optimizer:
        random.shuffle(batches)
    total, pairs = 0, []
    with torch.set_grad_enabled(optimizer is not None):
        for items in batches:
            x, widths = collate(items, model.height, model.window)
            encoded = [encode(label) for _, label in items]
            targets = torch.tensor([token for label in encoded for token in label])
            lengths = torch.tensor([len(label) for label in encoded])
            logits, frames = model(x, widths)
            value = loss(logits.log_softmax(-1).transpose(0, 1), targets, frames, lengths)
            if not torch.isfinite(value):
                raise RuntimeError("CTC loss became non-finite")
            if optimizer:
                optimizer.zero_grad()
                value.backward()
                torch.nn.utils.clip_grad_norm_(model.parameters(), 5)
                optimizer.step()
            else:
                for (_, label), ids, count in zip(items, logits.argmax(-1), frames):
                    pairs.append((label, decode(ids[:int(count)].tolist())))
            total += value.item() * len(items)
    return total / len(samples), score(pairs) if pairs else None


def train(args):
    random.seed(args.seed)
    torch.manual_seed(args.seed)
    torch.set_num_threads(args.threads)
    model, initial = checkpoint(args.pretrained)
    data, audit = load_data(args.dataset, model.height, args.manifest)
    print(json.dumps(audit), flush=True)
    args.output.mkdir(parents=True, exist_ok=True)
    for parameter in model.parameters():
        parameter.requires_grad_(False)
    for layer in (model.blocks[-2], model.blocks[-1], model.head):
        layer.requires_grad_(True)
    optimizer = torch.optim.AdamW(filter(lambda p: p.requires_grad, model.parameters()), lr=args.lr, weight_decay=0.01)
    scheduler = torch.optim.lr_scheduler.ReduceLROnPlateau(optimizer, factor=.5, patience=1)
    loss = torch.nn.CTCLoss(blank=0)
    baseline_validation_loss, baseline_validation = epoch(model, data["validation"], args.batch_size, loss)
    history, best_cer, stale = [], float("inf"), 0
    started = time.perf_counter()
    best_path = args.output / "best.pt"
    for number in range(1, args.epochs + 1):
        lr = optimizer.param_groups[0]["lr"]
        train_loss, _ = epoch(model, data["train"], args.batch_size, loss, optimizer)
        val_loss, validation = epoch(model, data["validation"], args.batch_size, loss)
        cer = validation["overall"]["cer"]
        entry = {"epoch": number, "train_loss": train_loss, "validation_loss": val_loss, "validation_cer": cer, "lr": lr}
        history.append(entry)
        print(json.dumps(entry), flush=True)
        scheduler.step(val_loss)
        if cer < best_cer:
            best_cer, stale = cer, 0
            torch.save({"model": model.state_dict(), "cfg": initial["cfg"], "chars": CHARS, "epoch": number}, best_path)
        else:
            stale += 1
            if stale >= args.patience:
                break
    seconds = time.perf_counter() - started
    baseline, _ = checkpoint(args.pretrained)
    fine_tuned, best = checkpoint(best_path)
    baseline_loss, baseline_score = epoch(baseline, data["test"], args.batch_size, loss)
    test_loss, test_score = epoch(fine_tuned, data["test"], args.batch_size, loss)
    report = {
        "model": "Orus-OCR V0", "base_checkpoint_sha256": hashlib.sha256(args.pretrained.read_bytes()).hexdigest(),
        "dataset": audit, "training_seconds": seconds, "best_epoch": best["epoch"],
        "settings": {"optimizer": "AdamW", "weight_decay": .01, "loss": "CTC", "initial_lr": args.lr,
                     "batch_size": args.batch_size, "max_epochs": args.epochs, "early_stop_patience": args.patience,
                     "threads": args.threads, "seed": args.seed, "trainable_layers": "last two convolutional blocks and CTC head"},
        "baseline_validation": {"loss": baseline_validation_loss, **baseline_validation},
        "pretrained_test": {"loss": baseline_loss, **baseline_score},
        "fine_tuned_test": {"loss": test_loss, **test_score}, "history": history,
    }
    (args.output / "metrics.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    # Plot in a fresh process so Windows NumPy and PyTorch OpenMP runtimes do not collide.
    subprocess.run([sys.executable, str(ROOT / "plot_handwriting_loss.py"), str(args.output / "metrics.json")],
                   check=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dataset", type=Path)
    parser.add_argument("--manifest", type=Path)
    parser.add_argument("--pretrained", type=Path, default=ROOT / "models" / "orus-pretrained" / "orus_rec.pt")
    parser.add_argument("--output", type=Path, default=ROOT / "models" / "orus-prescription-words")
    parser.add_argument("--epochs", type=int, default=6)
    parser.add_argument("--patience", type=int, default=2)
    parser.add_argument("--batch-size", type=int, default=32)
    parser.add_argument("--lr", type=float, default=1e-4)
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--threads", type=int, default=4)
    prediction = parser.add_mutually_exclusive_group()
    prediction.add_argument("--predict", type=Path, help="Transcribe a single cropped word or line using --pretrained")
    args = parser.parse_args()
    if args.predict:
        torch.set_num_threads(args.threads)
        model, _ = checkpoint(args.pretrained)
        _, item = sample(args.predict, "", model.height)
        x, widths = collate([item], model.height, model.window)
        with torch.inference_mode():
            logits, frames = model.eval()(x, widths)
        print(json.dumps({"text": decode(logits[0, :int(frames[0])].argmax(-1).tolist()),
                          "needs_review": True}, ensure_ascii=True))
        return
    if (args.dataset is None) == (args.manifest is None):
        parser.error("Supply one of --dataset or --manifest")
    if min(args.epochs, args.patience, args.batch_size, args.threads) < 1 or args.lr <= 0:
        parser.error("Training settings must be positive")
    train(args)


if __name__ == "__main__":
    main()
