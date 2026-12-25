# Delivery Run

**Play Live:** https://0xroshii.github.io/delivery-run/

A Mandarin listening game for beginners. You are a delivery rider: hear the order, pack it, follow the directions, find the door, take the money and answer the customer.

Words you miss here also come up more in the other Mandarin games on this site ([Say It First](https://0xroshii.github.io/say-it-first/), [Tone Trainer](https://0xroshii.github.io/tone-trainer/), [Delivery Run](https://0xroshii.github.io/delivery-run/)), through a list kept only in your browser.

## Highlights
- **Everything is heard first.** Pinyin and English appear after you answer. You can ask for a repeat, a slower version, or the pinyin for a smaller tip.
- **Four shifts:** Morning has one-item orders, left and right, and doors 1 to 10. Afternoon adds two items, places and doors up to 99. Night adds changes of mind, two turns in one sentence, floors, prices with 块 and 毛, customer phone calls and doors up to 196. Rush hour has three-item orders, three turns and bills to add up.
- **Doors that sound alike:** 4 and 10, 14 and 40, 25 and 52.
- **Learns what you miss:** missed words, numbers and phrases come up more often.
- **Private:** progress is saved only in your browser.

Lines are recorded neural voices, female and male, at normal and slow speed (`audio/`). A missing clip, or the one-file offline build, uses your device's Mandarin (`zh-CN`) voice. Pinyin shows tones as spoken (yì bēi, bú kèqi).

## Run Locally
```bash
python3 -m http.server 8080
```

## Develop
Words and phrases are in `content.js`, the shift planner and screens in `main.js` and `app.html`. After changing a line, record it with `generate_audio.py`. Rebuild with `python3 build.py`.

Tests:

```bash
uv run --no-project --with pypinyin python tests/pinyin.py
mkdir -p /tmp/shots; for part in 1 2 3 4 edge audio; do uv run --no-project --with playwright python tests/play.py /tmp/shots $part; done
```

## License
[MIT License](LICENSE)
