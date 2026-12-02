# ナレーションを VOICEVOX で1文ずつ合成し、全体の音声とタイミング表（フレーム）を作る
# 使い方: LD_LIBRARY_PATH=... /opt/vv/venv/bin/python scripts/make-narration.py src/jiten/narration.json public/narr/jiten src/jiten/timeline.json
import json, sys, io, wave, os
from voicevox_core import VoicevoxCore, AccelerationMode

src, outdir, tl_path = sys.argv[1], sys.argv[2], sys.argv[3]
FPS = 30
SR = 24000
data = json.load(open(src, encoding='utf-8'))
voice = data['voice']
speed = data.get('speed', 1.0)
core = VoicevoxCore(acceleration_mode=AccelerationMode.CPU, open_jtalk_dict_dir='/opt/vv/open_jtalk_dic_utf_8-1.11')
core.load_model(voice)
os.makedirs(outdir, exist_ok=True)

GAP_SENT = data.get("gaps",{}).get("sent",0.35)   # 文と文のあいだ
GAP_PARA = data.get("gaps",{}).get("para",0.75)   # 段落のあいだ
TITLE_CARD = 3.0  # 章タイトルを見せる時間（ナレーションの前）
CH_END = data.get("gaps",{}).get("ch_end",1.2)      # 章のおわりの余韻
OPEN_LEAD = data.get("gaps",{}).get("lead",2.0)   # 動画の最初、ナレーションが始まるまで

t = OPEN_LEAD
pcm = bytearray()
def pad_to(sec):
    global pcm
    n = int(round(sec * SR)) * 2
    if len(pcm) < n:
        pcm += b'\x00' * (n - len(pcm))

timeline = {'fps': FPS, 'chapters': []}
idx = 0
for ch in data['chapters']:
    c = {'id': ch['id'], 'title': ch['title'], 'start': round(t * FPS), 'lines': []}
    if ch['title']:
        t += TITLE_CARD
    for pi, para in enumerate(ch['paras']):
        for si, text in enumerate(para):
            spoken = text
            for a, b in data.get('say', {}).items():
                spoken = spoken.replace(a, b)
            q = core.audio_query(spoken, voice)
            q.speed_scale = speed
            q.pre_phoneme_length = 0.05
            q.post_phoneme_length = 0.05
            wav = core.synthesis(q, voice)
            w = wave.open(io.BytesIO(wav))
            assert w.getframerate() == SR and w.getnchannels() == 1
            frames = w.readframes(w.getnframes())
            dur = w.getnframes() / SR
            pad_to(t)
            pcm += frames
            c['lines'].append({'text': text, 'from': round(t * FPS), 'to': round((t + dur) * FPS)})
            open(os.path.join(outdir, '%03d.wav' % idx), 'wb').write(wav)
            idx += 1
            t += dur + (GAP_SENT if si < len(para) - 1 else GAP_PARA)
    t += CH_END
    c['end'] = round(t * FPS)
    timeline['chapters'].append(c)
    print(ch['id'], 'ends at %.1fs' % t, flush=True)
t += data.get('gaps',{}).get('tail',1.5)
pad_to(t)
timeline['total'] = round(t * FPS)
out = wave.open(os.path.join(outdir, 'full.wav'), 'wb')
out.setnchannels(1)
out.setsampwidth(2)
out.setframerate(SR)
out.writeframes(bytes(pcm))
out.close()
json.dump(timeline, open(tl_path, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('total %.1fs (%d frames), %d lines' % (t, timeline['total'], idx))
