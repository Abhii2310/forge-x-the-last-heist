"""Record Dev's lines with Kokoro (Apache 2.0), offline. See README.md.

usage: node tools/dev-voice/lines.mjs | python tools/dev-voice/record.py MODEL_DIR [--check]
Only lines without a recording are made, and recordings nobody says any more are removed.
"""
import json, os, re, subprocess, sys, tempfile
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

VOICE, SPEED, LANG = 'hm_omega', 0.94, 'en-gb'  # Dev is always this voice, at this pace
LEVEL = 10 ** (-17.5 / 20)
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/voice')
# How a few things are said aloud. The words on screen are never changed.
SPOKEN = [(r'22:41', 'twenty-two forty-one'), (r'M\. SEN', 'M Sen'), (r'in th\.\.\.', 'in the'), (r'\bCONTROL\b', 'Control'),
          (r'\bSEALED\b', 'Sealed'), (r'\bCOMMS\b', 'comms'), (r'^\.\.\.', ''), (r'\bLUMEN\b', 'Lumen'), (r'\bPIN\b', 'pin'), (r'\bDr\.', 'Doctor'),
          (r'\bA (?=and B|is)', 'Eh '), (r'\bclose (?=whatever|lights)', 'cloze ')]


def spoken(text):
    for a, b in SPOKEN:
        text = re.sub(a, b, text)
    return text if text[-1] in '.,?!' else text + ','


def finish(x, sr):
    """Trim the silence, and give every recording the same loudness."""
    w = int(.02 * sr)
    rms = np.sqrt(np.array([(x[i:i + w] ** 2).mean() for i in range(0, len(x) - w, w)]))
    on = np.flatnonzero(rms > .012)
    x = x[max(0, on[0] - 2) * w:(on[-1] + 5) * w]
    x = x * (LEVEL / np.sqrt((rms[rms > .03] ** 2).mean()))
    fade = np.linspace(0, 1, w)
    x[:w // 2] *= fade[::2][:w // 2]
    x[-w:] *= fade[::-1]
    return x


if __name__ == '__main__':
    lines, models = json.load(sys.stdin), sys.argv[1]
    k = Kokoro(f'{models}/kokoro-v1.0.onnx', f'{models}/voices-v1.0.bin')
    if '--check' in sys.argv:
        for l in lines:
            print(l['text'], '|', k.tokenizer.phonemize(spoken(l['text']), LANG))
        sys.exit()
    os.makedirs(OUT, exist_ok=True)
    wanted = {l['id'] + '.m4a' for l in lines}
    for f in os.listdir(OUT):
        if f.endswith('.m4a') and f not in wanted:
            os.remove(os.path.join(OUT, f))
    style = k.get_voice_style(VOICE)
    with tempfile.TemporaryDirectory() as tmp:
        for n, l in enumerate(lines):
            path = os.path.join(OUT, l['id'] + '.m4a')
            if os.path.exists(path):
                continue
            x, sr = k.create(spoken(l['text']), voice=style, speed=SPEED, lang=LANG)
            sf.write(f'{tmp}/a.wav', finish(x, sr), sr, subtype='FLOAT')
            subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', f'{tmp}/a.wav', '-af', 'highpass=f=70,alimiter=limit=0.8:level=0', '-ar', '24000',
                            '-ac', '1', '-c:a', 'aac', '-b:a', '40k', '-map_metadata', '-1', '-movflags', '+faststart', f'{tmp}/a.m4a'], check=True)
            os.replace(f'{tmp}/a.m4a', path)
            if n % 50 == 0:
                print(n, 'of', len(lines), flush=True)
