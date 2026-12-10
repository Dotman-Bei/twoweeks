"""Kokoro (PyTorch) narration: one wav + word timings per scene, from demo/.cache/script.json.
Run: demo/.venv/Scripts/python.exe -I demo/scripts/tts.py   (offline after the first weights download)."""
import json, sys, pathlib
import numpy as np, soundfile as sf
from kokoro import KPipeline

root = pathlib.Path(__file__).resolve().parent.parent
scenes = json.loads((root / ".cache/script.json").read_text(encoding="utf-8"))["scenes"]
voice = sys.argv[1] if len(sys.argv) > 1 else "af_heart"
only = set(sys.argv[2:])
(root / "audio").mkdir(exist_ok=True)
pipe = KPipeline(lang_code="a")  # American English
SR = 24000
for s in scenes:
    if only and s["id"] not in only:
        continue
    chunks, words, offset = [], [], 0.0
    for r in pipe(s["text"], voice=voice, speed=1.0, split_pattern=r"(?<=[.:?])\s+"):
        audio = r.audio.numpy() if hasattr(r.audio, "numpy") else np.asarray(r.audio)
        for t in (r.tokens or []):
            if t.start_ts is None or t.end_ts is None or not t.text.strip():
                continue
            words.append({"text": t.text, "start": round(offset + t.start_ts, 3), "end": round(offset + t.end_ts, 3), "ws": t.whitespace})
        chunks.append(audio)
        offset += len(audio) / SR
        gap = np.zeros(int(0.22 * SR), dtype=np.float32)  # small breath between sentences
        chunks.append(gap)
        offset += 0.22
    wav = np.concatenate(chunks)
    sf.write(root / f"audio/{s['id']}.wav", wav, SR)
    (root / f"audio/{s['id']}.words.json").write_text(json.dumps({"id": s["id"], "duration": len(wav) / SR, "words": words}, indent=1), encoding="utf-8")
    print(s["id"], round(len(wav) / SR, 2), "s", len(words), "tokens", "planned", s["seconds"], flush=True)
