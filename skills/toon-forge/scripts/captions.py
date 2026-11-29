#!/usr/bin/env python3
"""Word-timed caption cards for the hybrid format: 1-2 words per card, changing exactly on word starts.

  python3 captions.py words PROJECT public/audio/voiceover.mp3 src/words.json

Runs OpenAI Whisper with word timestamps (pip install -U openai-whisper) and writes the JSON that
<WordCaptions words={...}/> reads: [{w, start, end}, ...] in seconds. Record the voice yourself — a real voice
with real breaths is the biggest trust signal in the format. Then group into cards:

  python3 captions.py cards src/words.json src/cards.json [--max-words 2]

Cards respect the format rules: never more than 2 words, a stressed word (longer or end-of-sentence) gets its
own card, pauses over 0.4 s start a new card.
"""
import json, sys, os

def words(project, audio, out):
    try:
        import whisper
    except ImportError:
        sys.exit('pip install -U openai-whisper first (and ffmpeg on the PATH)')
    model = whisper.load_model('base')
    res = model.transcribe(audio, word_timestamps=True)
    ws = []
    for seg in res['segments']:
        for w in seg.get('words', []):
            ws.append({'w': w['word'].strip(), 'start': round(w['start'], 3), 'end': round(w['end'], 3)})
    json.dump(ws, open(out, 'w'), ensure_ascii=False, indent=1)
    print(f"{out}: {len(ws)} words")

def cards(words_path, out, max_words=2):
    ws = json.load(open(words_path))
    cards, cur = [], []
    for i, w in enumerate(ws):
        cur.append(w)
        gap = (ws[i + 1]['start'] - w['end']) if i + 1 < len(ws) else 1.0
        stressed = len(w['w']) >= 6 or w['w'].endswith(('.', '!', '?', '…'))
        if len(cur) >= max_words or stressed or gap > 0.4:
            cards.append({'text': ' '.join(x['w'] for x in cur), 'start': cur[0]['start'], 'end': w['end'], 'stress': stressed and len(cur) == 1})
            cur = []
    if cur: cards.append({'text': ' '.join(x['w'] for x in cur), 'start': cur[0]['start'], 'end': cur[-1]['end'], 'stress': False})
    json.dump(cards, open(out, 'w'), ensure_ascii=False, indent=1)
    print(f"{out}: {len(cards)} cards")

if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd == 'words': words(sys.argv[2], sys.argv[3], sys.argv[4])
    elif cmd == 'cards': cards(sys.argv[2], sys.argv[3], int(sys.argv[sys.argv.index('--max-words') + 1]) if '--max-words' in sys.argv else 2)
    else: print(__doc__)
