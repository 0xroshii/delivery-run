// Every spoken line is {hz, py, en}. Pinyin shows tones as spoken (yì bēi, yí ge, bú kèqi).
// Lines put together from pieces also carry parts: the recorded clips that are played one after another.
const L = (hz, py, en, parts) => ({ hz, py, en, ...(parts ? { parts } : {}) });
// price is in yuan, for the add-up questions. ens is the plural when adding s is wrong.
const ITEMS = [
  { id: 'water', hz: '水', py: 'shuǐ', en: 'water', m: '杯', pic: '💧', price: 2 },
  { id: 'soda', hz: '汽水', py: 'qìshuǐ', en: 'soda', m: '瓶', pic: '🥫', price: 4 },
  { id: 'sparkling', hz: '气泡水', py: 'qìpào shuǐ', en: 'sparkling water', m: '瓶', pic: '🫧', price: 6 },
  { id: 'sodawater', hz: '苏打水', py: 'sūdá shuǐ', en: 'soda water', m: '瓶', pic: '🧊', price: 5 },
  { id: 'mineral', hz: '矿泉水', py: 'kuàngquán shuǐ', en: 'mineral water', m: '瓶', pic: '⛰️', price: 3 },
  { id: 'coke', hz: '可乐', py: 'kělè', en: 'Coke', m: '杯', pic: '🥤', price: 5 },
  { id: 'coffee', hz: '咖啡', py: 'kāfēi', en: 'coffee', m: '杯', pic: '☕', price: 18 },
  { id: 'tea', hz: '茶', py: 'chá', en: 'tea', m: '杯', pic: '🍵', price: 8 },
  { id: 'milktea', hz: '奶茶', py: 'nǎichá', en: 'milk tea', m: '杯', pic: '🧋', price: 12 },
  { id: 'juice', hz: '果汁', py: 'guǒzhī', en: 'juice', m: '杯', pic: '🧃', price: 10 },
  { id: 'milk', hz: '牛奶', py: 'niúnǎi', en: 'milk', m: '盒', pic: '🥛', price: 6 },
  { id: 'beer', hz: '啤酒', py: 'píjiǔ', en: 'beer', m: '瓶', pic: '🍺', price: 9 },
  { id: 'noodles', hz: '牛肉面', py: 'niúròu miàn', en: 'beef noodles', m: '碗', pic: '🍜', price: 25 },
  { id: 'rice', hz: '米饭', py: 'mǐfàn', en: 'rice', m: '碗', pic: '🍚', price: 2 },
  { id: 'friedrice', hz: '炒饭', py: 'chǎofàn', en: 'fried rice', m: '份', pic: '🍛', price: 15 },
  { id: 'dumplings', hz: '饺子', py: 'jiǎozi', en: 'dumplings', m: '份', pic: '🥟', price: 20 },
  { id: 'chicken', hz: '鸡肉', py: 'jīròu', en: 'chicken', m: '份', pic: '🍗', price: 22 },
  { id: 'bun', hz: '包子', py: 'bāozi', en: 'steamed bun', ens: 'steamed buns', m: '个', pic: '🥮', price: 3 },
  { id: 'apple', hz: '苹果', py: 'píngguǒ', en: 'apple', m: '个', pic: '🍎', price: 4 },
  { id: 'watermelon', hz: '西瓜', py: 'xīguā', en: 'watermelon', m: '个', pic: '🍉', price: 16 },
  { id: 'burger', hz: '汉堡', py: 'hànbǎo', en: 'burger', m: '个', pic: '🍔', price: 19 },
  { id: 'sandwich', hz: '三明治', py: 'sānmíngzhì', en: 'sandwich', ens: 'sandwiches', m: '个', pic: '🥪', price: 14 },
  { id: 'cake', hz: '蛋糕', py: 'dàngāo', en: 'cake', m: '个', pic: '🎂', price: 40 },
  { id: 'fruit', hz: '水果', py: 'shuǐguǒ', en: 'fruit', m: '盒', pic: '🍇', price: 15 },
  { id: 'icecream', hz: '巧克力冰淇淋', py: 'qiǎokèlì bīngqílín', en: 'chocolate ice cream', m: '盒', pic: '🍨', price: 12 }
];
// Items that are easy to mix up share a shelf: all the waters, all the drinks, and so on.
const FAMILY = [['water', 'soda', 'sparkling', 'sodawater', 'mineral'], ['coke', 'coffee', 'tea', 'milktea', 'juice', 'milk', 'beer'], ['noodles', 'rice', 'friedrice', 'dumplings', 'chicken', 'bun'], ['apple', 'watermelon', 'fruit', 'cake', 'icecream', 'burger', 'sandwich']];
const MEASURE = { 杯: ['bēi', 'yì', 'cup of', 'cups of'], 个: ['ge', 'yí', '', ''], 碗: ['wǎn', 'yì', 'bowl of', 'bowls of'], 瓶: ['píng', 'yì', 'bottle of', 'bottles of'], 份: ['fèn', 'yí', 'portion of', 'portions of'], 盒: ['hé', 'yì', 'box of', 'boxes of'] };
const COUNT = [null, ['一', '', 'one'], ['两', 'liǎng', 'two'], ['三', 'sān', 'three'], ['四', 'sì', 'four']];
const plural = i => i.ens || (MEASURE[i.m][2] ? i.en : i.en + 's');
function amount(item, n) {
  const [py, one, sing, plur] = MEASURE[item.m], c = COUNT[n], unit = n === 1 ? sing : plur;
  return L(c[0] + item.m + item.hz, `${n === 1 ? one : c[1]} ${py} ${item.py}`, `${c[2]} ${unit ? unit + ' ' + item.en : n === 1 ? item.en : plural(item)}`);
}
// Orders. a, b, c are amounts; x is an item.
const ORDER = {
  one: a => L(`请给我${a.hz}。`, `Qǐng gěi wǒ ${a.py}.`, `Please give me ${a.en}.`, [`请给我${a.hz}`]),
  two: (a, b) => L(`请给我${a.hz}和${b.hz}。`, `Qǐng gěi wǒ ${a.py} hé ${b.py}.`, `Please give me ${a.en} and ${b.en}.`, [`请给我${a.hz}`, `和${b.hz}`]),
  // 不 changes to a rising tone only before a falling one, and 要 is falling, so bú yào is right everywhere here.
  not: (x, a) => L(`我不要${x.hz}，请给我${a.hz}。`, `Wǒ bú yào ${x.py}, qǐng gěi wǒ ${a.py}.`, `I don’t want ${plural(x)}. Please give me ${a.en}.`, [`我不要${x.hz}`, `请给我${a.hz}`]),
  three: (a, b, c) => L(`请给我${a.hz}、${b.hz}和${c.hz}。`, `Qǐng gěi wǒ ${a.py}, ${b.py} hé ${c.py}.`, `Please give me ${a.en}, ${b.en} and ${c.en}.`, [`请给我${a.hz}`, b.hz, `和${c.hz}`]),
  add: (a, b) => L(`请给我${a.hz}，再加${b.hz}。`, `Qǐng gěi wǒ ${a.py}, zài jiā ${b.py}.`, `Please give me ${a.en}, and add ${b.en}.`, [`请给我${a.hz}`, `再加${b.hz}`])
};
const DIR = {
  left: L('往左走', 'wǎng zuǒ zǒu', 'go left'),
  ahead: L('往前走', 'wǎng qián zǒu', 'go straight ahead'),
  right: L('往右走', 'wǎng yòu zǒu', 'go right')
};
const cap = s => s[0].toUpperCase() + s.slice(1);
function turnLine(ways) {
  const [x, y, z] = ways.map(w => DIR[w]);
  if (ways.length === 1) return { ...x, py: cap(x.py) + '.', en: cap(x.en) + '.' };
  if (ways.length === 2) return L(`先${x.hz}，再${y.hz}。`, `Xiān ${x.py}, zài ${y.py}.`, `First ${x.en}, then ${y.en}.`);
  return L(`先${x.hz}，再${y.hz}，然后${z.hz}。`, `Xiān ${x.py}, zài ${y.py}, ránhòu ${z.py}.`, `First ${x.en}, then ${y.en}, then ${z.en}.`);
}
const PLACES = [
  { id: 'school', hz: '学校', py: 'xuéxiào', en: 'school', pic: '🏫' },
  { id: 'hospital', hz: '医院', py: 'yīyuàn', en: 'hospital', pic: '🏥' },
  { id: 'shop', hz: '商店', py: 'shāngdiàn', en: 'shop', pic: '🛍️' },
  { id: 'restaurant', hz: '饭店', py: 'fàndiàn', en: 'restaurant', pic: '🍜' },
  { id: 'station', hz: '火车站', py: 'huǒchēzhàn', en: 'train station', pic: '🚉' },
  { id: 'airport', hz: '机场', py: 'jīchǎng', en: 'airport', pic: '✈️' },
  { id: 'supermarket', hz: '超市', py: 'chāoshì', en: 'supermarket', pic: '🛒' },
  { id: 'bank', hz: '银行', py: 'yínháng', en: 'bank', pic: '🏦' },
  { id: 'hotel', hz: '酒店', py: 'jiǔdiàn', en: 'hotel', pic: '🏨' },
  { id: 'park', hz: '公园', py: 'gōngyuán', en: 'park', pic: '🌳' },
  { id: 'office', hz: '公司', py: 'gōngsī', en: 'office', pic: '🏢' },
  { id: 'cafe', hz: '咖啡店', py: 'kāfēi diàn', en: 'café', pic: '☕' },
  { id: 'bookshop', hz: '书店', py: 'shūdiàn', en: 'bookshop', pic: '📚' },
  { id: 'university', hz: '大学', py: 'dàxué', en: 'university', pic: '🎓' },
  { id: 'cinema', hz: '电影院', py: 'diànyǐngyuàn', en: 'cinema', pic: '🎬' },
  { id: 'subway', hz: '地铁站', py: 'dìtiězhàn', en: 'subway station', pic: '🚇' }
];
// Go to p. With no: not to that place first.
function goLine(p, no) {
  if (!no) return L(`去${p.hz}。`, `Qù ${p.py}.`, `Go to the ${p.en}.`, [`去${p.hz}`]);
  return L(`不去${no.hz}，去${p.hz}。`, `Bú qù ${no.py}, qù ${p.py}.`, `Not to the ${no.en}. Go to the ${p.en}.`, [`不去${no.hz}`, `去${p.hz}`]);
}
const D = [['零', 'líng'], ['一', 'yī'], ['二', 'èr'], ['三', 'sān'], ['四', 'sì'], ['五', 'wǔ'], ['六', 'liù'], ['七', 'qī'], ['八', 'bā'], ['九', 'jiǔ']];
// House numbers from 1 to 199.
function number(n) {
  if (n < 10) return { hz: D[n][0], py: D[n][1] };
  if (n < 100) { const t = Math.floor(n / 10), o = n % 10; return { hz: (t > 1 ? D[t][0] : '') + '十' + (o ? D[o][0] : ''), py: (t > 1 ? D[t][1] : '') + 'shí' + (o ? D[o][1] : '') }; }
  const r = n - 100; if (!r) return { hz: '一百', py: 'yì bǎi' };
  if (r < 10) return { hz: '一百零' + D[r][0], py: 'yì bǎi líng ' + D[r][1] };
  const x = number(r); return { hz: '一百' + (r < 20 ? '一' : '') + x.hz, py: 'yì bǎi ' + (r < 20 ? 'yī' : '') + x.py };
}
// Doors by shift, floors from the night shift on. Sound-alikes are the point: 4 and 10, 14 and 40, 6 and 9, 25 and 52.
const DOORS = [null, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [12, 14, 15, 20, 25, 36, 40, 44, 50, 52, 57, 64, 69, 75, 96], [100, 104, 106, 110, 114, 125, 140, 144, 150, 169, 175, 196],
  [104, 106, 109, 114, 116, 119, 140, 141, 144, 152, 160, 166, 169, 190, 196, 199]];
const FLOORS = [null, null, null, [4, 6, 9, 10, 14, 16, 19, 25, 40], [14, 16, 19, 25, 40, 41, 44, 52, 60]];
const doorLine = n => { const w = number(n); return L(`我家是${w.hz}号。`, `Wǒ jiā shì ${w.py} hào.`, `My home is number ${n}.`); };
const floorLine = n => { const w = number(n); return L(`我住在${w.hz}楼。`, `Wǒ zhù zài ${w.py} lóu.`, `I live on floor ${n}.`); };
// Money in jiao (毛), a tenth of a yuan. 2 alone is 两: liǎng kuài, liǎng máo.
function price(v) {
  const y = Math.floor(v / 10), m = v % 10, hz = [], py = [];
  if (y) { const w = y === 2 ? { hz: '两', py: 'liǎng' } : y === 1 ? { hz: '一', py: 'yí' } : number(y); hz.push(w.hz + '块'); py.push(w.py + ' kuài'); }
  if (m) { hz.push((m === 2 ? '两' : D[m][0]) + '毛'); py.push((m === 2 ? 'liǎng' : m === 1 ? 'yì' : D[m][1]) + ' máo'); }
  return { hz: hz.join(''), py: py.join(' ') };
}
const money = v => v % 10 ? `¥${Math.floor(v / 10)}.${v % 10}0` : `¥${v / 10}`;
// Prices by shift, in jiao: whole yuan first, then yuan and jiao, then 100 to 199.
const PRICES = [null, [10, 20, 30, 40, 50, 60, 70, 80, 90, 100], [120, 140, 150, 200, 250, 360, 400, 440, 500, 520, 600, 690, 750, 960],
  [15, 25, 44, 69, 85, 96, 105, 128, 144, 404], [1040, 1100, 1140, 1250, 1400, 1520, 1660, 1900, 1990]];
const totalLine = v => { const p = price(v); return L(`一共${p.hz}。`, `Yígòng ${p.py}.`, `That’s ${money(v)} altogether.`, [`一共${p.hz}`]); };
const itemPrice = i => { const p = price(i.price * 10); return L(`${i.hz}${p.hz}`, `${i.py} ${p.py}`, `${i.en} is ${money(i.price * 10)}`); };
function sumLine(items) {
  const ps = items.map(itemPrice);
  return L(`${ps.map(p => p.hz).join('，')}，一共多少钱？`, `${cap(ps.map(p => p.py).join(', '))}, yígòng duōshao qián?`, `${cap(ps.map(p => p.en).join(', '))}. How much altogether?`, [...ps.map(p => p.hz), '一共多少钱']);
}
// What customers say at the door. The wrong replies must never make sense as an answer.
const T = (level, say, right, ...wrong) => ({ level, id: say.hz, say, right, wrong });
const BYE = L('再见！', 'Zàijiàn!', 'Goodbye!'), HI = L('你好！', 'Nǐ hǎo!', 'Hello!'), NP = L('不客气！', 'Bú kèqi!', 'You’re welcome!'), NAME_ = L('我叫小李。', 'Wǒ jiào Xiǎo Lǐ.', 'My name is Xiao Li.');
const TALK = [
  T(1, L('谢谢你！', 'Xièxie nǐ!', 'Thank you!'), NP, HI, NAME_),
  T(1, L('再见！', 'Zàijiàn!', 'Goodbye!'), BYE, HI, NAME_),
  T(1, L('你好吗？', 'Nǐ hǎo ma?', 'How are you?'), L('我很好，谢谢。', 'Wǒ hěn hǎo, xièxie.', 'I’m well, thanks.'), NP, BYE),
  T(1, L('对不起！', 'Duìbuqǐ!', 'Sorry!'), L('没关系！', 'Méi guānxi!', 'It’s OK!'), HI, NAME_),
  T(1, L('你叫什么名字？', 'Nǐ jiào shénme míngzi?', 'What’s your name?'), NAME_, NP, L('我很忙。', 'Wǒ hěn máng.', 'I’m busy.')),
  T(1, L('你喝水吗？', 'Nǐ hē shuǐ ma?', 'Would you like some water?'), L('好，谢谢！', 'Hǎo, xièxie!', 'Yes, thanks!'), NAME_, L('没关系！', 'Méi guānxi!', 'It’s OK!')),
  T(2, L('今天很热！', 'Jīntiān hěn rè!', 'It’s hot today!'), L('对，很热。', 'Duì, hěn rè.', 'Yes, very hot.'), NAME_, NP),
  T(2, L('你忙吗？', 'Nǐ máng ma?', 'Are you busy?'), L('我很忙。', 'Wǒ hěn máng.', 'I’m busy.'), NP, L('三十块。', 'Sānshí kuài.', 'Thirty yuan.')),
  T(2, L('多少钱？', 'Duōshao qián?', 'How much is it?'), L('三十块。', 'Sānshí kuài.', 'Thirty yuan.'), L('三点。', 'Sān diǎn.', 'Three o’clock.'), L('三个人。', 'Sān ge rén.', 'Three people.')),
  T(2, L('现在几点？', 'Xiànzài jǐ diǎn?', 'What time is it now?'), L('三点。', 'Sān diǎn.', 'Three o’clock.'), L('三十块。', 'Sānshí kuài.', 'Thirty yuan.'), L('三个人。', 'Sān ge rén.', 'Three people.')),
  T(2, L('你喜欢猫吗？', 'Nǐ xǐhuan māo ma?', 'Do you like cats?'), L('喜欢，猫很可爱。', 'Xǐhuan, māo hěn kě’ài.', 'Yes, cats are cute.'), L('没关系！', 'Méi guānxi!', 'It’s OK!'), L('三点。', 'Sān diǎn.', 'Three o’clock.')),
  T(2, L('你喜欢喝什么？', 'Nǐ xǐhuan hē shénme?', 'What do you like to drink?'), L('我喜欢喝可乐。', 'Wǒ xǐhuan hē kělè.', 'I like drinking Coke.'), L('我喜欢猫。', 'Wǒ xǐhuan māo.', 'I like cats.'), L('我很忙。', 'Wǒ hěn máng.', 'I’m busy.')),
  T(3, L('你是中国人吗？', 'Nǐ shì Zhōngguó rén ma?', 'Are you Chinese?'), L('不是，我是美国人。', 'Bú shì, wǒ shì Měiguó rén.', 'No, I’m American.'), L('三个人。', 'Sān ge rén.', 'Three people.'), L('我喜欢猫。', 'Wǒ xǐhuan māo.', 'I like cats.')),
  T(3, L('你会说汉语吗？', 'Nǐ huì shuō Hànyǔ ma?', 'Can you speak Chinese?'), L('会说一点儿。', 'Huì shuō yìdiǎnr.', 'I can speak a little.'), L('三十块。', 'Sānshí kuài.', 'Thirty yuan.'), L('我住在学校旁边。', 'Wǒ zhù zài xuéxiào pángbiān.', 'I live next to the school.')),
  T(3, L('你住在哪儿？', 'Nǐ zhù zài nǎr?', 'Where do you live?'), L('我住在学校旁边。', 'Wǒ zhù zài xuéxiào pángbiān.', 'I live next to the school.'), L('会说一点儿。', 'Huì shuō yìdiǎnr.', 'I can speak a little.'), L('三点。', 'Sān diǎn.', 'Three o’clock.')),
  T(3, L('明天你来吗？', 'Míngtiān nǐ lái ma?', 'Are you coming tomorrow?'), L('来，明天见！', 'Lái, míngtiān jiàn!', 'Yes, see you tomorrow!'), L('昨天很冷。', 'Zuótiān hěn lěng.', 'Yesterday was cold.'), L('三十块。', 'Sānshí kuài.', 'Thirty yuan.'))
];
// Customers who call while you drive. The answers are meanings, and every wrong one means something else.
const C = (hz, py, en, right, ...wrong) => ({ id: hz, say: L(hz, py, en), right, wrong });
const CALLS = [
  C('不要冰，谢谢。', 'Bú yào bīng, xièxie.', 'No ice, thanks.', 'No ice', 'Less sugar', 'Extra ice'),
  C('少糖，谢谢。', 'Shǎo táng, xièxie.', 'Less sugar, thanks.', 'Less sugar', 'No sugar', 'No ice'),
  C('不要糖。', 'Bú yào táng.', 'No sugar.', 'No sugar', 'Less sugar', 'Extra sugar'),
  C('换一杯热茶。', 'Huàn yì bēi rè chá.', 'Change it to a hot tea.', 'Swap it for a hot tea', 'Add a hot tea', 'Swap it for an iced tea'),
  C('再加一份饺子。', 'Zài jiā yí fèn jiǎozi.', 'Add one more portion of dumplings.', 'One more portion of dumplings', 'Cancel the dumplings', 'Swap the dumplings for rice'),
  C('请放在门口。', 'Qǐng fàng zài ménkǒu.', 'Please leave it at the door.', 'Leave it at the door', 'Bring it inside', 'Wait at the door'),
  C('麻烦快一点。', 'Máfan kuài yìdiǎn.', 'Please be a bit quicker.', 'Please hurry', 'Please slow down', 'Please wait a bit'),
  C('麻烦慢一点。', 'Máfan màn yìdiǎn.', 'Please go a bit slower.', 'Please slow down', 'Please hurry', 'Please wait a bit'),
  C('不要辣。', 'Bú yào là.', 'Not spicy.', 'Not spicy', 'Extra spicy', 'No ice'),
  C('我在楼下。', 'Wǒ zài lóu xià.', 'I’m downstairs.', 'I’m downstairs', 'I’m upstairs', 'I’m not home'),
  C('我在楼上。', 'Wǒ zài lóu shàng.', 'I’m upstairs.', 'I’m upstairs', 'I’m downstairs', 'I’m at the door'),
  C('到了请给我打电话。', 'Dào le qǐng gěi wǒ dǎ diànhuà.', 'Please call me when you arrive.', 'Call me when you arrive', 'Leave it at the door', 'Knock on the door'),
  C('我不在家。', 'Wǒ bú zài jiā.', 'I’m not home.', 'I’m not home', 'I’m upstairs', 'I’m at the door')
];
const HELP = [L('请再说一遍。', 'Qǐng zài shuō yí biàn.', 'Please say that again.'), L('请慢一点儿。', 'Qǐng màn yìdiǎnr.', 'A little slower, please.')];
const PHRASES = [DIR.left, DIR.right, DIR.ahead, L('去医院', 'qù yīyuàn', 'go to the hospital'), L('我家是八号', 'wǒ jiā shì bā hào', 'my home is number 8'),
  L('十四楼', 'shísì lóu', 'floor 14'), L('一共多少钱？', 'Yígòng duōshao qián?', 'How much altogether?'), L('不要冰', 'bú yào bīng', 'no ice'), ...HELP];
// The one word worth practising when a door question goes wrong. Others share the whole question.
const KEY_WORD = {
  '谢谢你！': L('不客气', 'bú kèqi', 'you’re welcome'), '对不起！': L('没关系', 'méi guānxi', 'it’s OK'), '再见！': L('再见', 'zàijiàn', 'goodbye'),
  '多少钱？': L('多少', 'duōshao', 'how much'), '现在几点？': L('现在', 'xiànzài', 'now'), '今天很热！': L('今天', 'jīntiān', 'today'), '明天你来吗？': L('明天', 'míngtiān', 'tomorrow'),
  '你喜欢猫吗？': L('喜欢', 'xǐhuan', 'like'), '你喜欢喝什么？': L('喜欢', 'xǐhuan', 'like'), '你住在哪儿？': L('哪儿', 'nǎr', 'where')
};
const NO = L('不要', 'bú yào', 'don’t want'), ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const bare = l => L(l.hz.replace(/[！？。]/g, ''), l.py.replace(/[!?.]/g, ''), l.en);
// Turns a tag such as "i:coke", "d:14", "f:40", "y:85" or "c:不要冰，谢谢。" into the word that the other games know.
function tagWord(tag) {
  const i = tag.indexOf(':'), k = tag.slice(0, i), v = tag.slice(i + 1);
  if (k === 'i') return ITEMS.find(x => x.id === v); if (k === 'p') return PLACES.find(x => x.id === v); if (k === 'w') return DIR[v]; if (k === 'x') return NO;
  if (k === 'n' || k === 'd') { const w = k === 'n' && v === '2' ? { hz: '两', py: 'liǎng' } : number(+v); return L(w.hz, w.py, ONES[v] || v); }
  if (k === 'f') { const w = number(+v); return L(w.hz + '楼', w.py + ' lóu', 'floor ' + v); }
  if (k === 'y') { const p = price(+v); return L(p.hz, p.py, money(+v)); }
  if (k === 'c') { const c = CALLS.find(x => x.id === v); return c && bare(c.say); }
  const s = (TALK.find(t => t.id === v) || {}).say; return s && (KEY_WORD[v] || bare(s));
}
const partsOf = l => l.parts || [l.hz];
// Every line the game can build, and every clip text they use, for the clip maker and the tests.
function allLines() {
  const out = [], W = Object.keys(DIR), up = n => [1, 2, 3, 4].slice(0, n);
  for (const i of ITEMS) for (const n of up(4)) { const a = amount(i, n); out.push(ORDER.one(a)); if (n < 4) out.push(ORDER.two(a, a), ORDER.three(a, a, a), ORDER.add(a, a)); }
  for (const x of ITEMS) out.push(ORDER.not(x, amount(ITEMS[0], 1)));
  for (const a of W) { out.push(turnLine([a])); for (const b of W) if (b !== a) { out.push(turnLine([a, b])); for (const c of W) if (c !== b) out.push(turnLine([a, b, c])); } }
  for (const p of PLACES) out.push(goLine(p), goLine(PLACES.find(q => q !== p), p));
  for (const list of DOORS.filter(Boolean)) list.forEach(n => out.push(doorLine(n)));
  for (const list of FLOORS.filter(Boolean)) list.forEach(n => out.push(floorLine(n)));
  for (const list of PRICES.filter(Boolean)) list.forEach(v => out.push(totalLine(v)));
  out.push(sumLine(ITEMS));
  TALK.forEach(t => out.push(t.say, t.right, ...t.wrong)); CALLS.forEach(c => out.push(c.say)); out.push(...PHRASES);
  return out;
}
const SPOKEN = [...new Set(allLines().flatMap(partsOf))];
if (typeof module !== 'undefined') module.exports = { ITEMS, FAMILY, amount, ORDER, DIR, turnLine, PLACES, goLine, number, DOORS, FLOORS, doorLine, floorLine, price, money, PRICES, totalLine, sumLine, TALK, CALLS, PHRASES, KEY_WORD, tagWord, partsOf, allLines, SPOKEN };
