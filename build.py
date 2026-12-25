"""Join the source files into index.html (the public page) and dist/delivery-run.html (one offline file).
index.html lists the recorded clips in audio/ (made by generate_audio.py). The offline file has no clips
and always uses the device's own Mandarin voice."""
import json
from pathlib import Path
r = Path(__file__).parent
page = (r/'app.html').read_text()
for mark, name in (('PLAYER', 'clips.js'), ('CONTENT', 'content.js'), ('SHARED', 'shared.js'), ('MAIN', 'main.js')):
    assert page.count(f'/*{mark}*/') == 1
    page = page.replace(f'/*{mark}*/', (r/name).read_text())
assert page.count('/*CLIPS*/') == 1
man = r/'audio'/'manifest.json'
clips = json.loads(man.read_text())['clips'] if man.exists() else {}
missing = [f for v in clips.values() for f in v if not (r/'audio'/f).exists()]
assert not missing, f'{len(missing)} clips in the manifest are missing, run generate_audio.py'
online = page.replace('/*CLIPS*/', 'const CLIPS = ' + json.dumps(clips, ensure_ascii=False, separators=(',', ':')) + ';')
offline = page.replace('/*CLIPS*/', 'const CLIPS = {};')
head = '''<meta name="description" content="Hear an order in Mandarin, pack it, follow the directions, find the door and answer the customer.">
<meta property="og:title" content="Delivery Run">
<meta property="og:description" content="Hear an order in Mandarin, pack it, follow the directions, find the door and answer the customer.">
<meta property="og:image" content="https://0xroshii.github.io/delivery-run/icon.png">
<link rel="icon" href="icon.png">
<link rel="apple-touch-icon" href="icon.png">
'''
assert page.count('<title>') == 1
(r/'index.html').write_text(online.replace('<title>', head + '<title>'))
(r/'dist').mkdir(exist_ok=True)
(r/'dist/delivery-run.html').write_text(offline)
print(len(online), 'characters,', len(clips), 'clip texts;', len(offline), 'characters offline')
