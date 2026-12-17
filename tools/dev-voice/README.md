# Dev's voice

Dev's lines are recorded ahead of time with [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0), voice `hm_omega`, on this computer. No API, key or subscription. The recordings are in `public/voice`.

A recording's name comes from its words. Change a line and its old recording stops being used; the line shows as text only until it is recorded, and `npm test` lists it as missing.

## After changing dialogue

Needs `ffmpeg`, Python with `kokoro-onnx` and `soundfile`, and a folder with `kokoro-v1.0.onnx` and `voices-v1.0.bin` (from the kokoro-onnx releases page).

    node tools/dev-voice/lines.mjs | python tools/dev-voice/record.py MODEL_FOLDER

Only new or changed lines are recorded, and unused recordings are removed. Add `--check` to see how each line will be pronounced without recording. `SPOKEN` in `record.py` holds the few words that are said differently from how they are written.
