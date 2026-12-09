# Curovia handwriting recognition

## Existing pipeline and model selection

Curovia's live AI service uses RapidOCR via ONNX Runtime, image contrast and sharpening, and a narrow glyph-based recovery step for three-part handwritten doses. The installed RapidOCR recognizer's alphabet contains zero Bengali characters. The region checkpoint detects areas of a page. An earlier closed-set SVM experiment classified 78 brand names and was never part of live OCR. Its generated weights were removed in a storage cleanup, and its training script and metrics are retained.

- **Orus-OCR V0** was selected for this run. Its compact CTC recognizer has Bengali and Latin characters, public PyTorch weights, and practical CPU requirements. Fine-tuning keeps the original character vocabulary and uses greedy CTC without dictionary correction or a text generator. The upstream release is for non-commercial research use. [Orus V0 model card](https://huggingface.co/mhabrar/Orus-OCR-V0)
- **Orus-OCR V1** is another bilingual candidate. The checkpoint repository returned HTTP 401 during this run. [Orus V1 source and release information](https://github.com/Orus-Research/Orus-OCR-V1.0)
- **Microsoft TrOCR handwritten** is a useful English benchmark. Its published checkpoint was fine-tuned on IAM handwritten lines, so its English results do not establish Bengali prescription accuracy. [Microsoft checkpoint card](https://huggingface.co/microsoft/trocr-base-handwritten)
- **IndicOCR** supports Bengali and English handwriting and may be worth benchmarking on full pages. Its weights require access approval. An independent prescription test set is needed before comparing it with Curovia. [IndicOCR model card](https://huggingface.co/bodhan-ai/indic-ocr)

## Dataset and results

The local Doctor’s Handwritten Prescription BD dataset contained 4,680 cropped images with 78 handwritten English-script brand names. The CSV labels identify the printed brand transcript for each crop. They provide no ground truth for handwritten Bangla, mixed-script lines, doses, frequency, duration, or diagnostic tests. The separate `D:/capston/picture project` folder contains 535 images with no accompanying transcriptions. Those images were excluded from training and evaluation. [Doctor’s Handwritten Prescription BD dataset](https://data.mendeley.com/datasets/zjjtptvn6f)

| Split | Original | Used | Duplicate images removed | Rows with conflicting labels removed |
| --- | ---: | ---: | ---: | ---: |
| Train | 3,120 | 2,903 | 215 | 2 |
| Validation | 780 | 756 | 24 | 0 |
| Test | 780 | 744 | 32 | 4 |

Splits follow the publisher's assignment. Decoded grayscale image hashes were checked across splits, with test retained ahead of validation and training. Every copy of a hash with conflicting labels was excluded. The publisher CSVs do not identify writers, and exact hashes cannot detect all near-duplicates. Orus V0's model card lists Doctor’s prescriptions among the original training sources, so these results should be treated as a held-out test of this fine-tuning run. They do not establish an independent benchmark of the pretrained model or generalization to unseen writers.

| Model on the 744 held-out crops | CER ↓ | WER ↓ | Exact crop match ↑ |
| --- | ---: | ---: | ---: |
| Pretrained Orus V0 | 9.73% | 30.11% | 71.24% |
| Fine-tuned Orus V0 | 7.63% | 24.93% | 75.54% |

These are case-sensitive edit-distance metrics after the checkpoint's Unicode and whitespace normalization. Exact crop match requires the entire transcript to match. Bangla and mixed-script test samples were both zero, so those scores are unavailable. The scores do not measure complete prescription pages, correct drug–dose association, or dosage safety. The local run used no fabricated samples or labels.

## Training and inference

CPU PyTorch, four threads, seed 42, batch size 32, and six epochs. The last two convolution blocks and the CTC head were fine-tuned. Training used CTC loss, AdamW at an initial learning rate of 0.0001 with weight decay of 0.01, gradient clipping at 5, and a plateau scheduler that halves the learning rate. Validation CER selected the best checkpoint with early stopping patience of two epochs. The selected checkpoint was epoch 6. Training took 37 seconds in the verified run, excluding data loading, baseline evaluation and plotting. Crops are converted to grayscale, resized to the checkpoint height with aspect ratio preserved, normalized to ink intensities in `[0,1]`, and padded in batches.

- Checkpoint: `models/orus-prescription-words/best.pt`
- Metrics and epoch history: `models/orus-prescription-words/metrics.json`
- Training and validation loss graph: `models/orus-prescription-words/loss.png`
- AI files added: `train_handwriting.py`, `plot_handwriting_loss.py`, this report, the Orus V0 weights and source in `models/orus-pretrained`, and the run artifacts listed above.

Run a cropped image from the AI service directory:

```powershell
python train_handwriting.py --predict "path\to\crop.png" --pretrained models/orus-prescription-words/best.pt
```

The command loads the checkpoint's actual weights. It returns a literal CTC transcript and a review flag. It does not complete a medical instruction or expand an abbreviation. It can still misread handwriting, so treat each output as a review suggestion.

To repeat this run, use the existing Python environment with PyTorch, NumPy, Pillow and Matplotlib:

```powershell
$data = Get-ChildItem 'D:/capston' -Directory | Where-Object Name -like '*Handwritten*'
python train_handwriting.py --dataset $data.FullName
```

## Preparing the bilingual evaluation

Use a UTF-8 CSV with the following header. Paths are relative to the manifest. Add only actual word or line crops with a verified, literal transcript. Use the same `group_id` across all crops from a writer, or across the source prescription when writer identity is unknown. Assign the entire group to one split. The trainer rejects group leakage and unsupported vocabulary characters. Record unreadable crops separately for an abstention test instead of assigning a guessed transcript.

```csv
image,transcript,group_id,split
```

The allowed splits are `train`, `validation` and `test`. The next dataset needs human-verified Bangla, English and mixed prescription lines, with verified drug names, abbreviations, diagnostic tests and the exact written dose, frequency and duration. Test complete independent prescriptions as well as their crops. Measure critical-field transcription, crop association and abstention before deciding whether to activate the new checkpoint.

```powershell
python train_handwriting.py --manifest "path\to\verified-lines.csv" --output models/orus-prescription-lines
```

This report describes the earlier Orus experiment. The checkpoint remains runnable offline on word crops. The retired RapidOCR page comparison command is no longer available. See [MODEL_HANDOFF.md](MODEL_HANDOFF.md) for the current Qwen service.

On the supplied `7.jpg`, the live pipeline surfaced four explicit three-part dose values. The candidate surfaced patterns in two detected boxes. This single-image check is not a substitute for a labeled benchmark, but it did not support switching models.

### Local prescription crop queue

The following command prepares cropped regions from the workspace copy of the prescription folder. It runs the local detector, skips exact decoded image duplicates, preserves each source-image group, and leaves all transcription and split cells blank.

The workspace run opened all 535 source images, skipped seven exact duplicates, and produced 18,854 candidate regions from 528 unique pages.

The generated unlabeled crop folder was removed in a storage cleanup. The original images are retained, and the command above can regenerate the queue and crops.

```powershell
python prepare_handwriting_crops.py "D:\New folder (2)\picture project" data/handwriting/picture-project
```

In `data/handwriting/picture-project/unlabeled_crops.csv`, check that each crop contains a complete word or line before entering its exact transcription. Exclude unusable crops, printed headers, and patient-identifying regions from the training manifest. A detector may miss faint handwriting or cut through words, so check the original page and add any missed regions manually. Keep all lines from a prescription together. When multiple prescriptions come from the same writer or are near duplicates, assign them to the same group before selecting splits. The resulting verified manifest can be passed to `train_handwriting.py --manifest`.
