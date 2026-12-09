"""Plot training and validation CTC loss from a handwriting training report."""

import argparse
import json
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
from matplotlib import pyplot as plt


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("metrics", type=Path)
    args = parser.parse_args()
    report = json.loads(args.metrics.read_text(encoding="utf-8"))
    history = report["history"]
    epochs = [entry["epoch"] for entry in history]
    fig, axis = plt.subplots(figsize=(7.5, 4.5))
    for key, name in (("train_loss", "Training"), ("validation_loss", "Validation")):
        axis.plot(epochs, [entry[key] for entry in history], marker="o", label=name)
    axis.set(xlabel="Epoch", ylabel="CTC loss", title="Orus OCR fine-tuning", xticks=epochs)
    axis.grid(axis="y", alpha=.25)
    axis.legend()
    fig.tight_layout()
    fig.savefig(args.metrics.with_name("loss.png"), dpi=160)
    plt.close(fig)


if __name__ == "__main__":
    main()
