"""Local Qwen OCR with the Curovia adapter, plus an offline TrOCR test."""

import argparse
from functools import lru_cache
import json
import logging
import os
from pathlib import Path
import shutil
from tempfile import TemporaryDirectory
from threading import Lock
from zipfile import ZipFile

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent
HANDOFF = ROOT.parent / "Curovia_Model_Handoff"
BASE_ID = "Qwen/Qwen2.5-VL-3B-Instruct"
MODEL_ROOT = ROOT / "models" / "curovia-handoff"
ADAPTER = MODEL_ROOT / "qwen-adapter"
BASE = MODEL_ROOT / "qwen-base"
INT4_CACHE = MODEL_ROOT / "qwen-base-nf4"
TROCR = MODEL_ROOT / "trocr"
QWEN_FILES = (
    "adapter_config.json", "adapter_model.safetensors", "chat_template.jinja",
    "processor_config.json", "tokenizer.json", "tokenizer_config.json",
)
TROCR_FILES = (
    "config.json", "generation_config.json", "model.safetensors",
    "processor_config.json", "tokenizer.json", "tokenizer_config.json",
)
INFERENCE_LOCK = Lock()


def prepare(kind):
    if kind == "qwen":
        archive = HANDOFF / "Qwen_Bilingual" / "Curovia_Best_Verified_Adapter.zip"
        directory, names, prefix = ADAPTER, QWEN_FILES, ""
    else:
        archive = HANDOFF / "TrOCR_Optional" / "Curovia_TrOCR_Final_Backup.zip"
        directory, names, prefix = TROCR, TROCR_FILES, "model/"
    with ZipFile(archive) as source:
        entries = [source.getinfo(prefix + name) for name in names]
        if kind == "qwen":
            config = json.loads(source.read("adapter_config.json"))
            if config.get("base_model_name_or_path") != BASE_ID or config.get("peft_type") != "LORA":
                raise ValueError("Unexpected Qwen adapter configuration")
        directory.mkdir(parents=True, exist_ok=True)
        for name, entry in zip(names, entries):
            target = directory / name
            with source.open(entry) as data, target.with_suffix(target.suffix + ".part").open("wb") as out:
                shutil.copyfileobj(data, out)
            target.with_suffix(target.suffix + ".part").replace(target)
    return directory


@lru_cache(maxsize=1)
def load_qwen():
    import psutil

    base_path = Path(os.getenv("CUROVIA_QWEN_BASE_DIR") or BASE).resolve(strict=True)
    if not base_path.is_dir() or not all((ADAPTER / name).is_file() for name in QWEN_FILES):
        raise FileNotFoundError("Local Qwen base and prepared adapter are required")
    quantized = os.getenv("CUROVIA_QWEN_INT4") == "1"
    can_cache = quantized and base_path == BASE.resolve()
    cached = can_cache and (INT4_CACHE / ".complete").is_file()
    if cached:
        base_path = INT4_CACHE
    index = json.loads((base_path / "model.safetensors.index.json").read_text(encoding="utf-8"))
    shards = {base_path / name for name in index["weight_map"].values()}
    weight_bytes = sum(shard.stat().st_size for shard in shards)
    available = psutil.virtual_memory().available
    disk_mapped = os.getenv("CUROVIA_QWEN_DISK_MMAP") == "1"
    minimum = 5 * 1024**3 if disk_mapped or quantized else weight_bytes + 2 * 1024**3
    if available < minimum:
        raise MemoryError(
            f"Qwen CPU inference needs at least {minimum / 1024**3:.1f} GiB "
            f"available RAM; {available / 1024**3:.1f} GiB is currently available."
        )
    from peft import PeftModel
    from transformers import AutoProcessor, BitsAndBytesConfig, Qwen2_5_VLForConditionalGeneration

    options = {}
    if quantized and not cached:
        import torch
        options["quantization_config"] = BitsAndBytesConfig(
            load_in_4bit=True, bnb_4bit_quant_type="nf4",
            bnb_4bit_compute_dtype=torch.float32, bnb_4bit_use_double_quant=True,
        )

    processor = AutoProcessor.from_pretrained(ADAPTER, local_files_only=True, trust_remote_code=False)
    model = Qwen2_5_VLForConditionalGeneration.from_pretrained(
        base_path, local_files_only=True, trust_remote_code=False,
        use_safetensors=True, dtype="auto", device_map="cpu",
        disable_mmap=False if disk_mapped else None,
        **options,
    )
    if can_cache and not cached and os.getenv("CUROVIA_QWEN_BUILD_CACHE") == "1":
        try:
            with TemporaryDirectory(prefix="nf4-build-", dir=MODEL_ROOT) as temporary:
                snapshot = Path(temporary) / "snapshot"
                model.save_pretrained(snapshot, max_shard_size="1GB")
                (snapshot / ".complete").touch()
                snapshot.rename(INT4_CACHE)
        except (OSError, RuntimeError, ValueError):
            logging.getLogger(__name__).exception("Could not save the optional Qwen NF4 cache")
    model = PeftModel.from_pretrained(model, ADAPTER, local_files_only=True, is_trainable=False)
    return processor, model.eval()


def read_qwen(image, max_new_tokens=256):
    if not INFERENCE_LOCK.acquire(blocking=False):
        raise TimeoutError("Qwen is already processing another image")
    try:
        processor, model = load_qwen()
        import torch
        messages = [{"role": "user", "content": [
            {"type": "image"},
            {"type": "text", "text": (
                "Transcribe visible prescription text only. Keep Bengali and English spelling, "
                "line order, doses and symbols. Skip unreadable text. Never guess."
            )},
        ]}]
        prompt = processor.apply_chat_template(messages, tokenize=False, add_generation_prompt=True)
        inputs = processor(
            text=[prompt], images=[image.convert("RGB")], return_tensors="pt",
            images_kwargs={"min_pixels": 78400, "max_pixels": 301056},
        )
        with torch.inference_mode():
            output = model.generate(
                **inputs, do_sample=False, use_cache=True,
                max_new_tokens=max_new_tokens, max_time=55,
            )
        return processor.decode(output[0, inputs["input_ids"].shape[1]:], skip_special_tokens=True).strip()
    finally:
        INFERENCE_LOCK.release()


def read_trocr_crop(image):
    import torch
    from transformers import TrOCRProcessor, VisionEncoderDecoderModel

    processor = TrOCRProcessor.from_pretrained(TROCR, local_files_only=True, trust_remote_code=False)
    model = VisionEncoderDecoderModel.from_pretrained(
        TROCR, local_files_only=True, use_safetensors=True,
    ).eval()
    pixels = processor(images=image.convert("RGB"), return_tensors="pt").pixel_values
    with torch.inference_mode():
        output = model.generate(pixels, max_new_tokens=64)
    return processor.batch_decode(output, skip_special_tokens=True)[0].strip()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("kind", choices=("qwen", "trocr"))
    parser.add_argument("--image", type=Path, help="Local test image (a cropped word for TrOCR)")
    args = parser.parse_args()
    print("Prepared:", prepare(args.kind))
    if args.image:
        with Image.open(args.image) as source:
            image = ImageOps.exif_transpose(source).convert("RGB")
        prediction = read_qwen(image) if args.kind == "qwen" else read_trocr_crop(image)
        print(prediction or "[unreadable]")
