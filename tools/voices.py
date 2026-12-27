"""Speaks the lines of the lords and of those who fight beside us, with voices that are invented from a description: python tools/voices.py <folder>.
Run it with a Python that has qwen-tts (Apache 2.0). It keeps every take in <folder>, so that a second run only makes what is new. tools/voicepack.py makes the files for the page out of them."""
import json, os, sys
import soundfile as sf, torch
from huggingface_hub import snapshot_download
from qwen_tts import Qwen3TTSModel

OUT, HERE = sys.argv[1], os.path.dirname(os.path.abspath(__file__))
model = Qwen3TTSModel.from_pretrained(snapshot_download('Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign'), device_map='cuda:0', dtype=torch.bfloat16)
for who, (how, lines) in json.load(open(os.path.join(HERE, 'voices.json'), encoding='utf8')).items():
    for what, texts in lines.items():
        for n, text in enumerate(texts):
            to = os.path.join(OUT, f'{who}.{what}.{n}.wav')
            if os.path.exists(to): continue
            torch.manual_seed(11)   # the same voice for all lines of one
            wavs, rate = model.generate_voice_design(text=text, language='English', instruct=how, max_new_tokens=160)
            sf.write(to, wavs[0], rate); print(who, what, n, round(len(wavs[0]) / rate, 1), flush=True)
