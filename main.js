{
const $app = document.getElementById('app'), KEY = 'delivery-run.v1', live = t => { document.getElementById('live').textContent = t; };
const SHIFTS = [null,
  ['Morning', 'One item, left and right, doors 1 to 10, one price'],
  ['Afternoon', 'Two items, places, doors up to 99, prices'],
  ['Night', 'Changes of mind, two turns, floors, 块 and 毛, customer calls'],
  ['Rush hour', 'Three items, three turns, add up the bill, doors 100 to 199']];
const LEVELS = [1, 2, 3, 4];
const KIND = { bag: 'Orders', turn: 'Directions', door: 'House and floor numbers', pay: 'Prices', call: 'Customer calls', talk: 'Door talk' };

/* ---------- saved progress ---------- */
let S = { best: {}, miss: {}, kinds: {}, shifts: 0, voice: 'mix' }, canSave = true;
try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && typeof o === 'object') for (const k of Object.keys(S)) if (o[k] && typeof o[k] === typeof S[k]) S[k] = o[k]; } catch (e) {}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); canSave = true; } catch (e) { canSave = false; } }
// Common beginner trouble spots start heavier; a miss makes a word come up more, a clean answer less.
const START = { 'n:2': 4, 'i:coke': 3, 'i:soda': 4, 'i:sparkling': 4, 'i:sodawater': 4, 'i:icecream': 3, 'd:4': 4, 'd:6': 4, 'd:10': 4, 'd:14': 4, 'd:25': 5, 'd:40': 4, 'd:50': 4, 'd:52': 4, 'd:75': 4, 'd:100': 5,
  'd:104': 4, 'd:114': 4, 'd:140': 4, 'f:4': 4, 'f:10': 4, 'f:14': 4, 'f:40': 4, 'y:100': 4, 'y:1000': 4, 't:谢谢你！': 5, 'c:不要冰，谢谢。': 3, 'c:少糖，谢谢。': 3 };
const localWeight = tag => S.miss[tag] || START[tag] || 2;
let more = () => 0; // extra weight for words missed in the other games
const share = (tags, ok) => tags.forEach(t => { const w = tagWord(t); if (w) Shared.note('delivery-run', { hz: w.hz, py: w.py, en: w.en }, ok); });
function pick(list, tag, not = []) {
  const weight = t => localWeight(t) + more((tagWord(t) || {}).hz);
  let from = list.filter(x => !not.includes(x)); if (!from.length) from = list;
  let r = Math.random() * from.reduce((s, x) => s + weight(tag(x)), 0); for (const x of from) if ((r -= weight(tag(x))) < 0) return x; return from[from.length - 1];
}
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- Chinese voice ---------- */
let voice = null, voicesKnown = false;
function pickVoice() {
  if (!('speechSynthesis' in window)) { voicesKnown = true; return; }
  const vs = speechSynthesis.getVoices(); if (vs.length) voicesKnown = true;
  voice = vs.find(v => /zh[-_]CN/i.test(v.lang)) || vs.find(v => /^zh/i.test(v.lang) && !/HK|TW/i.test(v.lang)) || null;
}
pickVoice();
if ('speechSynthesis' in window) speechSynthesis.onvoiceschanged = () => { pickVoice(); if (!R && !$app.querySelector('[data-act=home]')) home(); };
setTimeout(() => { if (!voicesKnown) { voicesKnown = true; if (!R) home(); } }, 2500);
function hush() { Clips.stop(); try { speechSynthesis.cancel(); } catch (e) {} }
function speak(text, rate) {
  if (!('speechSynthesis' in window)) return; if (!voice) pickVoice();
  const u = new SpeechSynthesisUtterance(text); u.lang = 'zh-CN'; if (voice) u.voice = voice; u.rate = rate; speechSynthesis.speak(u);
}
// Recorded neural voices first, joined from parts when a line is built from pieces; the device voice if a clip fails.
// Female and male take turns by step; other = 1 speaks in the other voice (your reply at the door).
const VOICES = { mix: 'female and male', f: 'female', m: 'male' };
const who = other => S.voice === 'f' ? 0 : S.voice === 'm' ? 1 : ((R ? R.n : 0) + other) % 2;
function say(x, rate = .8, other = 0) {
  const l = typeof x === 'string' ? { hz: x } : x; hush();
  if (!Clips.play(l.hz, partsOf(l), rate < .7, who(other), () => speak(l.hz, rate))) speak(l.hz, rate);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); }); addEventListener('pagehide', hush);

/* ---------- planning a shift: three deliveries ---------- */
// The shelf holds what was said plus look-alikes from the same family, so 汽水 sits next to 气泡水 and 苏打水.
function shelf(seen, size) {
  const ids = seen.map(i => i.id), near = shuffle(FAMILY.filter(f => f.some(x => ids.includes(x))).flat());
  for (const x of [...near, ...shuffle(ITEMS.map(i => i.id))]) if (ids.length < size && !ids.includes(x)) ids.push(x);
  return ITEMS.filter(i => ids.includes(i.id));
}
function bagStep(level, used) {
  const it = i => 'i:' + i.id, count = (max, not = []) => pick([1, 2, 3, 4].slice(0, max), x => 'n:' + x, not);
  const a = pick(ITEMS, it, used); used.push(a);
  const n = count(4), A = amount(a, n), want = { [a.id]: n }, tags = ['i:' + a.id, 'n:' + n], seen = [a];
  const another = not => { const b = pick(ITEMS, it, seen); seen.push(b); const m = count(3, not); want[b.id] = m; tags.push('i:' + b.id, 'n:' + m); return amount(b, m); };
  let line;
  if (level === 1) line = ORDER.one(A);
  else if (level === 3 && Math.random() < .6) { const x = pick(ITEMS, it, seen); seen.push(x); tags.push('i:' + x.id); line = ORDER.not(x, A); }
  else if (level === 4 && Math.random() < .5) line = ORDER.add(A, another([]));
  else if (level === 4) { const B = another([]); line = ORDER.three(A, B, another([])); }
  else line = ORDER.two(A, another([n]));
  return { type: 'bag', line, want, tags, shelf: shelf(seen, level === 1 ? 6 : 9) };
}
const WAYS = ['left', 'ahead', 'right'];
function turnStep(level, i) {
  const signs = level > 1 ? shuffle(PLACES).slice(0, 3) : null, way = pick(WAYS, w => 'w:' + w);
  if (level === 1 || (level === 2 && i === 0)) return { type: 'turn', line: turnLine([way]), ways: [way], signs, tags: ['w:' + way] };
  if (level >= 3 && i !== 1) {
    const ways = [way]; while (ways.length < level - 1) ways.push(pick(WAYS, w => 'w:' + w, [ways[ways.length - 1]]));
    return { type: 'turn', line: turnLine(ways), ways, signs: null, tags: ways.map(w => 'w:' + w) };
  }
  const p = pick(signs, s => 'p:' + s.id), at = WAYS[signs.indexOf(p)], no = signs.find(s => s !== p);
  return { type: 'turn', line: goLine(p, level >= 3 ? no : null), ways: [at], signs, tags: ['p:' + p.id] };
}
const NEAR = { 4: [10, 7], 10: [4, 7], 6: [2, 9], 9: [6, 5], 7: [4, 1], 2: [6, 9], 1: [7, 10], 3: [2, 4], 5: [9, 8], 8: [5, 3] };
// Numbers that sound close to n: swapped digits, 4 and 10, 14 and 40, 6 and 9.
function nearNum(n) {
  if (n <= 10) return NEAR[n];
  const base = n > 99 ? 100 : 0, r = n - base, t = Math.floor(r / 10), o = r % 10;
  return [o * 10 + t, o ? t * 10 : t + 10, o ? 10 + o : t, t * 10 + (o === 4 ? 7 : o === 6 ? 9 : o === 9 ? 6 : 4), (t === 4 ? 1 : 4) * 10 + o].map(x => x + base);
}
function options(right, near, fill, ok) {
  const opts = [right]; for (const x of [...near, ...shuffle(fill)]) if (opts.length < 4 && ok(x) && !opts.includes(x)) opts.push(x);
  return opts.sort((a, b) => a - b);
}
function doorStep(level, used, floor) {
  const list = floor ? FLOORS[level] : DOORS[level], k = floor ? 'f:' : 'd:', n = pick(list, x => k + x, used); used.push(n);
  return { type: 'door', floor, line: floor ? floorLine(n) : doorLine(n), n, opts: options(n, nearNum(n), list, x => x > 0 && x < 200), tags: [k + n] };
}
// Prices: a total to hear, or prices to add up. Wrong totals are the sound-alikes and the near misses.
function payStep(level, used) {
  let v, line, tags, near;
  if (level < 4 && (level < 3 || Math.random() < .5)) {
    v = pick(PRICES[level], x => 'y:' + x, used); used.push(v); line = totalLine(v); tags = ['y:' + v];
    const y = Math.floor(v / 10), m = v % 10;
    near = m ? [m * 10 + (y < 10 ? y : y % 10), y * 10, (y + 1) * 10 + m, y * 10 + (m === 4 ? 7 : m === 6 ? 9 : m === 9 ? 6 : 4), y === 4 ? 100 + m : y === 10 ? 40 + m : (y + 10) * 10 + m] : nearNum(y).map(x => x * 10);
  } else {
    const items = []; while (items.length < level - 1) items.push(pick(ITEMS, i => 'i:' + i.id, items));
    v = items.reduce((s, i) => s + i.price * 10, 0); line = sumLine(items); tags = items.map(i => 'i:' + i.id);
    near = [v + 10, v - 10, v + 100, v - 100, v - items[items.length - 1].price * 10, ...nearNum(v / 10).map(x => x * 10)];
  }
  return { type: 'pay', line, v, opts: options(v, near, [v + 20, v - 20, v + 50, v + 30], x => x > 0 && x < 2000), tags };
}
function callStep(used) {
  const c = pick(CALLS, x => 'c:' + x.id, used); used.push(c);
  return { type: 'call', line: c.say, right: c.right, opts: shuffle([c.right, ...c.wrong]), tags: ['c:' + c.id] };
}
function talkStep(level, used) {
  const lv = Math.min(level, 3), pool = TALK.filter(t => t.level <= lv && t.level >= lv - 1), t = pick(pool, x => 't:' + x.id, used); used.push(t);
  return { type: 'talk', line: t.say, right: t.right, opts: shuffle([t.right, ...t.wrong]), tags: ['t:' + t.id] };
}
// Pack, drive, take a call, find the door, get paid, chat.
function plan(level) {
  const steps = [], items = [], doors = [], talks = [], prices = [], calls = [];
  for (let d = 0; d < 3; d++) {
    const mine = [bagStep(level, items), ...[0, 1, 2].slice(0, level >= 3 ? 2 : 3).map(i => turnStep(level, i))];
    if (level >= 3) mine.push(callStep(calls));
    mine.push(doorStep(level, doors, level >= 3 && d === 1));
    if (level > 1 || d === 1) mine.push(payStep(level, prices));
    mine.push(talkStep(level, talks)); if (level === 2 && d === 0) mine.push(talkStep(level, talks));
    mine.forEach(s => { s.d = d; steps.push(s); });
  }
  return steps;
}

/* ---------- pictures ---------- */
const arrow = w => `<svg viewBox="0 0 36 32" aria-hidden="true"><path d="${{ left: 'M31 27V15H7M15 6L6 15L15 24', ahead: 'M18 29V5M9 13L18 4L27 13', right: 'M5 27V15H29M21 6L30 15L21 24' }[w]}" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const TIME = [null, { sky: '#a5daf0', land: '#a9d08a', far: '#8fbd74', road: '#66727c', sun: '#fff1ab' }, { sky: '#ffd9a0', land: '#b9c873', far: '#9fae5e', road: '#6d6a72', sun: '#ff9d5c' }, { sky: '#2b3a67', land: '#3f6458', far: '#345449', road: '#3d4152', sun: '#fdf6d3' }, { sky: '#f08a5d', land: '#8aa05a', far: '#6f8a4a', road: '#55505e', sun: '#ffe08a' }];
function building(x, y, w, h, color, pic) {
  const win = pic ? `<rect x="${x + w * .16}" y="${y + h * .1}" width="${w * .68}" height="${h * .5}" rx="4" fill="#fffdf6"/><text x="${x + w / 2}" y="${y + h * .35}" font-size="${h * .36}" text-anchor="middle" dominant-baseline="central">${pic}</text>`
    : [0, 1, 2, 3].map(i => `<rect x="${x + w * (i % 2 ? .57 : .17)}" y="${y + h * (i > 1 ? .42 : .14)}" width="${w * .26}" height="${h * .18}" rx="2" fill="#fff4c4"/>`).join('');
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${color}"/>${win}<rect x="${x + w * .4}" y="${y + h * .72}" width="${w * .2}" height="${h * .28}" fill="#17324a"/>`;
}
function street(level, signs, n) {
  const c = TIME[level], col = ['#e98a6b', '#6aa6c9', '#e6b84f', '#b58bc4', '#79b58d'], s = i => signs ? signs[i].pic : '', k = i => col[(n * 2 + i) % 5];
  return `<div class="view" id="view"><svg viewBox="0 0 360 214" role="img" aria-label="${signs ? `Left: ${signs[0].en}. Ahead: ${signs[1].en}. Right: ${signs[2].en}.` : 'A crossroads'}"><rect width="360" height="214" fill="${c.sky}"/><circle cx="${[0, 292, 70, 296, 48][level]}" cy="30" r="15" fill="${c.sun}"/>
  <g class="street"><rect x="-200" y="96" width="760" height="140" fill="${c.land}"/><path d="M-200 96Q60 74 180 92T560 96z" fill="${c.far}"/>
  <path d="M166 96H194L300 214H60z" fill="${c.road}"/><rect x="-200" y="138" width="760" height="30" fill="${c.road}"/>
  <g stroke="#fff" stroke-width="3" opacity=".85"><path d="M180 100V132" stroke-dasharray="6 6"/><path d="M180 178V214" stroke-width="6" stroke-dasharray="14 10"/><path d="M-190 153H118M242 153H550" stroke-dasharray="14 12"/></g>
  ${building(146, 32, 68, 62, k(1), s(1))}${building(10, 36, 92, 100, k(0), s(0))}${building(258, 36, 92, 100, k(2), s(2))}
  <g fill="#4e8f56"><circle cx="124" cy="104" r="12"/><circle cx="237" cy="104" r="12"/></g><path d="M124 112V130M237 112V130" stroke="#6b4a34" stroke-width="4"/></g>
  <g><path d="M96 200Q130 180 160 192H200Q230 180 264 200" fill="none" stroke="#17324a" stroke-width="9" stroke-linecap="round"/><path d="M142 214Q146 180 180 180T218 214z" fill="#d9431e"/><circle cx="180" cy="197" r="9" fill="#fff4c4"/><path d="M90 203L108 193M270 203L252 193" stroke="#0c1c2b" stroke-width="13" stroke-linecap="round"/></g></svg></div>`;
}
const door = (n, i) => `<svg viewBox="0 0 150 104" aria-hidden="true"><path d="M8 48L75 8L142 48z" fill="${['#c65a3a', '#3f7fa6', '#8a5f9e', '#4f8d5d'][i]}"/><rect x="20" y="46" width="110" height="56" fill="#fff3d6"/><rect x="28" y="62" width="24" height="40" rx="2" fill="#7a4b32"/><circle cx="47" cy="83" r="2" fill="#ffd86b"/><rect x="60" y="56" width="64" height="38" rx="6" fill="#17324a"/><text x="92" y="76" font-size="28" font-weight="800" fill="#fff" text-anchor="middle" dominant-baseline="central">${n}</text></svg>`;
const lift = n => `<svg viewBox="0 0 150 104" aria-hidden="true"><rect x="4" y="4" width="142" height="96" rx="12" fill="#c9d3da"/><circle cx="75" cy="54" r="38" fill="#fffdf6" stroke="#17324a" stroke-width="5"/><text x="75" y="56" font-size="32" font-weight="800" fill="#17324a" text-anchor="middle" dominant-baseline="central">${n}</text><path d="M18 30l8-10l8 10zM18 78l8 10l8-10z" fill="#17324a"/></svg>`;
const phone = () => `<div class="view"><svg viewBox="0 0 360 120" role="img" aria-label="A customer is calling"><rect width="360" height="120" fill="#ffe9b3"/><rect x="146" y="10" width="68" height="104" rx="12" fill="#17324a"/><rect x="153" y="22" width="54" height="76" rx="4" fill="#bfe3f2"/><circle cx="180" cy="56" r="14" fill="#d9431e"/><path d="M174 56h12" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M110 40q-14 20 0 40M90 28q-26 32 0 64M250 40q14 20 0 40M270 28q26 32 0 64" fill="none" stroke="#d9431e" stroke-width="5" stroke-linecap="round"/></svg></div>`;
function customer(d) {
  const [wall, hair, top] = [['#f0c9a8', '#2b2320', '#3f7fa6'], ['#cfe0b8', '#5a3a28', '#c65a3a'], ['#d9cdea', '#9a9a9a', '#4f8d5d']][d];
  return `<div class="view"><svg viewBox="0 0 360 150" role="img" aria-label="The customer at the door"><rect width="360" height="150" fill="${wall}"/><rect x="118" y="8" width="124" height="142" rx="4" fill="#7a4b32"/><rect x="127" y="16" width="106" height="134" fill="#ffe9b3"/>
  <path d="M136 150Q140 108 180 108T224 150z" fill="${top}"/><rect x="171" y="92" width="18" height="22" fill="#e8b48c"/><ellipse cx="180" cy="72" rx="28" ry="31" fill="#f2c49d"/><path d="M151 72Q146 34 180 34T209 72Q203 54 190 52Q168 58 151 72z" fill="${hair}"/><circle cx="170" cy="74" r="3" fill="#17324a"/><circle cx="191" cy="74" r="3" fill="#17324a"/><path d="M170 87Q180 95 190 87" fill="none" stroke="#17324a" stroke-width="3" stroke-linecap="round"/>
  <rect x="262" y="52" width="26" height="38" rx="4" fill="#17324a"/><circle cx="275" cy="71" r="6" fill="#fff4c4"/><path d="M60 150V112M60 118Q38 112 40 88Q62 92 60 118Q82 110 80 82Q58 88 60 112" stroke="#4e8f56" stroke-width="4" fill="#79b58d"/><rect x="42" y="124" width="36" height="26" rx="4" fill="#c65a3a"/></svg></div>`;
}

/* ---------- screens ---------- */
let R = null;
const on = (a, fn) => $app.querySelectorAll(`[data-act="${a}"]`).forEach(b => b.onclick = () => fn(b));
const cost = () => R.tries ? 1 : R.hint ? 2 : 3;
function home() {
  const fresh = !S.shifts;
  $app.innerHTML = `<h1>Delivery Run</h1><p>Hear the order, pack it, follow the directions, find the door, take the money and answer the customer.</p>
  ${voicesKnown && !voice && !Clips.any ? '<p class="note">No Mandarin voice found, and this game needs one. On iPhone or Mac, add a Chinese (China mainland) voice under Settings, Accessibility, Spoken Content.</p>' : ''}${canSave ? '' : '<p class="note">This browser is not saving progress. Private browsing can cause that.</p>'}
  ${LEVELS.map(l => `<button class="shift" data-act="go" data-l="${l}"><span>${SHIFTS[l][0]}<small>${SHIFTS[l][1]}</small></span><span>${S.best[l] ? `Best ¥${S.best[l]}` : l === 1 && fresh ? 'Start here' : 'New'}</span></button>`).join('')}
  <details class="card"${fresh ? ' open' : ''}><summary>Phrases to know first</summary>${PHRASES.map((p, i) => `<button class="phrase" data-act="ph" data-i="${i}"><span>${p.py}</span><span>${p.en}</span></button>`).join('')}</details>
  ${fresh ? '' : `<details class="card"><summary>My progress</summary>${stats().map(t => `<p>${t}</p>`).join('')}<button data-act="copy">Copy my progress</button><div id="copied"></div></details>`}
  ${Clips.any ? `<button data-act="voice">Voice: ${VOICES[S.voice] || VOICES.mix}</button>` : ''}`;
  on('go', b => begin(+b.dataset.l)); on('ph', b => say(PHRASES[b.dataset.i])); on('copy', copy);
  on('voice', () => { S.voice = { mix: 'f', f: 'm', m: 'mix' }[S.voice] || 'mix'; save(); home(); say('你好！'); }); scrollTo(0, 0);
}
function begin(level) { more = Shared.boost('delivery-run'); R = { level, steps: plan(level), n: 0, tips: 0, max: 0, missed: [] }; open_(); }
function open_() { Object.assign(R, { step: R.steps[R.n], tries: 0, hint: false, done: false, part: 0, bag: {}, out: [], busy: false, msg: '' }); say(R.step.line); draw(); scrollTo(0, 0); }
function settle() {
  const s = R.step, clean = !R.tries && !R.hint; R.pay = cost(); R.tips += R.pay; R.max += 3; R.done = true;
  const k = S.kinds[s.type] || (S.kinds[s.type] = [0, 0]); k[1]++; if (clean) k[0]++; else R.missed.push(s.line);
  if (clean) share(s.tags, true);
  s.tags.forEach(t => { S.miss[t] = Math.max(1, Math.min(9, localWeight(t) + (clean ? -1 : R.tries ? 2 : 1))); }); save();
}
// lost: only the parts of the line that went wrong. The first try is the one that counts.
function wrong(msg, lost) { if (!R.tries) share(lost, false); R.tries++; R.msg = msg; say(R.step.line, .6); draw(); live(`Not quite. ${R.step.line.py} ${R.step.line.en}`); }
function next() { R.n++; if (R.n < R.steps.length) open_(); else finish(); }
function leave() { hush(); R = null; home(); }
function turn(w) {
  if (R.busy || R.done) return; const s = R.step;
  if (w !== s.ways[R.part]) { const lost = [s.tags[R.part]]; if (R.part) { R.part = 0; wrong('Wrong turn, so you’re back at the first crossing.', lost); } else wrong('Not that way.', lost); return; }
  R.busy = true; const last = R.part === s.ways.length - 1, run = R; let then = () => { R.part++; R.busy = false; draw(); };
  if (last) { settle(); R.last = s.line; then = next; }
  document.getElementById('view').classList.add(w); $app.querySelectorAll('.turns button').forEach(b => b.disabled = true);
  setTimeout(() => { if (R === run) then(); }, matchMedia('(prefers-reduced-motion:reduce)').matches ? 60 : 380);
}
const shown = l => `<div><span class="py">${l.py}</span> <span class="hz">${l.hz}</span><br>${l.en}</div>`;
// The button after a step says what comes next.
function onward(s, n) {
  if (!n) return 'Finish the shift'; if (n.d !== s.d) return 'Next delivery';
  return { turn: s.type === 'bag' ? 'Start driving' : 'Keep driving', call: 'Answer the phone', door: s.type === 'call' ? 'Keep driving' : 'Look for the house', pay: 'Knock', talk: s.type === 'talk' ? 'Keep talking' : s.type === 'pay' ? 'Chat' : 'Knock' }[n.type];
}
function draw() {
  const s = R.step, l = s.line, open = R.tries || R.hint || R.done, tip = R.done ? `<b class="good">${R.tries ? 'Got it now.' : 'Right!'} +¥${R.pay}</b>` : '';
  const what = { bag: 'Pack what the customer orders', turn: 'Which way?', door: s.floor ? 'Which floor?' : 'Which house is it?', pay: 'How much do they pay?', call: 'What does the customer want?', talk: 'What do you say back?' }[s.type];
  let body, foot = R.done ? `<button class="main" data-act="next">${onward(s, R.steps[R.n + 1])}</button>` : '';
  if (s.type === 'bag') {
    body = `<div class="shelf">${s.shelf.map(i => { const n = R.bag[i.id] || 0; return `<button class="add" data-act="add" data-i="${i.id}" ${R.done ? 'disabled' : ''} aria-label="Add ${i.en}, ${n} packed"><em aria-hidden="true">${i.pic}</em>${i.en}${n ? `<b>${n}</b>` : ''}</button>`; }).join('')}</div>`;
    if (!R.done) foot = '<div class="row"><button data-act="empty">Empty it</button><button class="main" style="flex:2" data-act="pack">Close the bag</button></div>';
  } else if (s.type === 'turn') {
    body = street(R.level, s.signs, R.n + R.part) + `<div class="row turns">${WAYS.map((w, i) => `<button data-act="turn" data-w="${w}" aria-label="${{ left: 'Left', ahead: 'Ahead', right: 'Right' }[w]}${s.signs ? ', ' + s.signs[i].en : ''}">${arrow(w)}${s.signs ? s.signs[i].en : ''}</button>`).join('')}</div>`;
  } else if (s.type === 'door') body = `<div class="doors">${s.opts.map((n, i) => `<button data-act="door" data-n="${n}" aria-label="${s.floor ? 'Floor' : 'House'} ${n}" class="${R.out.includes(n) ? 'no' : ''}" ${R.done || R.out.includes(n) ? 'disabled' : ''} ${R.done && n === s.n ? 'style="border-color:var(--good);background:#cdeac9"' : ''}>${s.floor ? lift(n) : door(n, i)}</button>`).join('')}</div>`;
  else if (s.type === 'pay') body = customer(s.d) + `<div class="cash">${s.opts.map(v => `<button data-act="pay" data-v="${v}" class="${R.out.includes(v) ? 'no' : R.done && v === s.v ? 'yes' : ''}" ${R.done || R.out.includes(v) ? 'disabled' : ''}>${money(v)}</button>`).join('')}</div>`;
  else body = (s.type === 'call' ? phone() : customer(s.d)) + s.opts.map((o, i) => R.done && o !== s.right ? '' : `<button class="says ${R.done && o === s.right ? 'yes' : R.out.includes(i) ? 'no' : ''}" data-act="${s.type}" data-i="${i}" ${R.done || R.out.includes(i) ? 'disabled' : ''}>${s.type === 'call' ? o : o.py}${R.done && s.type === 'talk' ? `<small>${o.en}</small>` : ''}</button>`).join('');
  $app.innerHTML = `<div class="top"><button data-act="leave">Stop</button><div class="bar" role="progressbar" aria-label="Shift progress" aria-valuemin="0" aria-valuemax="${R.steps.length}" aria-valuenow="${R.n}"><i style="width:${100 * R.n / R.steps.length}%"></i></div><span>¥${R.tips}</span></div>
  <section class="card"><span class="soft">Delivery ${s.d + 1} of 3${s.type === 'turn' && s.ways.length > 1 ? `, turn ${R.part + 1} of ${s.ways.length}` : ''}</span><h2>${what}</h2>
  ${R.tries && !R.done ? `<b class="bad">${R.msg}</b>` : tip}${open ? shown(l) : s.type === 'turn' && R.last && R.steps[R.n - 1].type === 'turn' ? `<span class="soft">Right! That was “${R.last.py}”</span>` : ''}
  <div class="row help"><button data-act="again">Zài shuō yí biàn<small>Say it again</small></button><button data-act="slow">Màn yìdiǎnr<small>Slower</small></button>${open ? '' : '<button data-act="hint">Show pinyin<small>Smaller tip</small></button>'}</div></section>
  ${body}${foot ? `<div class="end">${foot}</div>` : ''}`;
  on('leave', leave); on('again', () => say(l)); on('slow', () => say(l, .45)); on('hint', () => { R.hint = true; draw(); }); on('next', next);
  on('add', b => { const i = b.dataset.i; if ((R.bag[i] || 0) < 9) R.bag[i] = (R.bag[i] || 0) + 1; draw(); $app.querySelector(`.add[data-i=${i}]`).focus({ preventScroll: true }); });
  on('empty', () => { R.bag = {}; draw(); });
  on('pack', () => {
    if (!ITEMS.some(i => R.bag[i.id])) { say(l); R.msg = ''; live('The bag is empty'); return; }
    if (ITEMS.every(i => (R.bag[i.id] || 0) === (s.want[i.id] || 0))) good();
    else wrong('Not quite. Check the bag against the order.', ITEMS.flatMap(i => { const got = R.bag[i.id] || 0, want = s.want[i.id] || 0; return got === want ? [] : !got ? ['i:' + i.id] : want ? ['n:' + want] : s.tags.includes('i:' + i.id) ? ['x:no'] : []; }));
  });
  on('turn', b => turn(b.dataset.w));
  on('door', b => { const n = +b.dataset.n; if (n === s.n) good(); else { R.out.push(n); wrong(`That’s ${n}: ${number(n).py}.`, s.tags); } });
  on('pay', b => { const v = +b.dataset.v; if (v === s.v) good(); else { R.out.push(v); wrong(`That’s ${money(v)}: ${price(v).py}.`, s.tags); } });
  on('call', b => { const i = +b.dataset.i; if (s.opts[i] === s.right) good(); else { R.out.push(i); wrong('That’s not what they asked for.', s.tags); } });
  on('talk', b => { const o = s.opts[b.dataset.i]; if (o === s.right) { good(); say(o, .8, 1); } else { R.out.push(+b.dataset.i); wrong(`You said “${o.en}”`, s.tags); } });
}
function good() { settle(); draw(); live(`Right. ${R.step.line.py} ${R.step.line.en}`); const n = $app.querySelector('[data-act=next]'); if (n) n.scrollIntoView({ block: 'nearest' }); }
function finish() {
  const { level, tips, max, missed } = R, was = S.best[level] || 0; hush(); R = null; S.shifts++; S.best[level] = Math.max(was, tips); save(); Shared.done('delivery-run');
  const lines = missed.filter((l, i) => missed.findIndex(m => m.hz === l.hz) === i);
  $app.innerHTML = `<h1>¥${tips} in tips</h1><p>${SHIFTS[level][0]} shift done. The most you could earn was ¥${max}.${tips > was && was ? ' That’s your best yet.' : ''}</p><button class="main" data-act="again">Work another ${SHIFTS[level][0].toLowerCase()} shift</button><button data-act="home">Finish</button>
  ${lines.length ? `<section class="card"><h2>Hear these again</h2>${lines.map((l, i) => `<button class="phrase" data-act="line" data-i="${i}"><span>${l.py}</span><span>${l.en}</span></button>`).join('')}</section>` : '<p class="note">You understood everything first time, without reading it.</p>'}
`;
  on('line', b => say(lines[b.dataset.i])); on('again', () => begin(level)); on('home', () => { hush(); home(); }); scrollTo(0, 0);
}
const TAG = { i: id => ITEMS.find(i => i.id === id), n: n => ({ py: n === '2' ? 'liǎng' : number(+n).py }), w: w => DIR[w], p: id => PLACES.find(p => p.id === id), d: n => ({ py: number(+n).py }), f: n => ({ py: number(+n).py + ' lóu' }), y: v => price(+v), c: id => (CALLS.find(c => c.id === id) || {}).say, t: id => (TALK.find(t => t.id === id) || {}).say };
const weak = () => Object.entries(S.miss).filter(([t, v]) => v > (START[t] || 2)).sort((a, b) => b[1] - a[1]).map(([t]) => { const i = t.indexOf(':'), x = TAG[t.slice(0, i)] && TAG[t.slice(0, i)](t.slice(i + 1)); return x && x.py; }).filter(Boolean).slice(0, 6);
const stats = () => [...Object.keys(KIND).filter(k => S.kinds[k]).map(k => `${KIND[k]}: ${S.kinds[k][0]} of ${S.kinds[k][1]} understood first time`), `Needs work: ${weak().join(', ') || 'nothing yet'}`];
async function copy() {
  const d = new Date(), iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, box = document.getElementById('copied');
  const text = `### ${iso}: Delivery Run\n- Shifts: ${S.shifts}\n- Best tips: ${LEVELS.filter(l => S.best[l]).map(l => `${SHIFTS[l][0]} ¥${S.best[l]}`).join('; ') || 'none'}\n${stats().map(t => '- ' + t).join('\n')}\n- Listening only. Speaking is not checked.`;
  try { await navigator.clipboard.writeText(text); box.innerHTML = '<p class="note" role="status">Copied. Paste it into your study notes.</p>'; }
  catch (e) { box.innerHTML = '<p class="note">Copying was blocked. Select the text below instead.</p><textarea rows="7" readonly></textarea>'; const a = box.querySelector('textarea'); a.value = text; a.focus(); a.select(); }
}
home();
}
