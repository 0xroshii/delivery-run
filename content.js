// Every spoken line is {hz, py, en}. Pinyin shows tones as spoken (yì bēi, yí ge, bú kèqi).
const L = (hz, py, en) => ({ hz, py, en });
const ITEMS = [
  { id: 'water', hz: '水', py: 'shuǐ', en: 'water', m: '杯', pic: '💧' },
  { id: 'coke', hz: '可乐', py: 'kělè', en: 'Coke', m: '杯', pic: '🥤' },
  { id: 'tea', hz: '茶', py: 'chá', en: 'tea', m: '杯', pic: '🍵' },
  { id: 'milk', hz: '牛奶', py: 'niúnǎi', en: 'milk', m: '杯', pic: '🥛' },
  { id: 'apple', hz: '苹果', py: 'píngguǒ', en: 'apple', m: '个', pic: '🍎' },
  { id: 'rice', hz: '米饭', py: 'mǐfàn', en: 'rice', m: '碗', pic: '🍚' }
];
const MEASURE = { 杯: ['bēi', 'yì', 'cup of', 'cups of'], 个: ['ge', 'yí', '', ''], 碗: ['wǎn', 'yì', 'bowl of', 'bowls of'] };
const COUNT = [null, ['一', '', 'one'], ['两', 'liǎng', 'two'], ['三', 'sān', 'three'], ['四', 'sì', 'four']];
function amount(item, n) {
  const [py, one, sing, plur] = MEASURE[item.m], c = COUNT[n], unit = n === 1 ? sing : plur;
  return L(c[0] + item.m + item.hz, `${n === 1 ? one : c[1]} ${py} ${item.py}`, `${c[2]} ${unit ? unit + ' ' + item.en : item.en + (n === 1 ? '' : 's')}`);
}
const DIR = {
  left: L('往左走', 'wǎng zuǒ zǒu', 'go left'),
  ahead: L('往前走', 'wǎng qián zǒu', 'go straight ahead'),
  right: L('往右走', 'wǎng yòu zǒu', 'go right')
};
const PLACES = [
  { id: 'school', hz: '学校', py: 'xuéxiào', en: 'school', pic: '🏫' },
  { id: 'hospital', hz: '医院', py: 'yīyuàn', en: 'hospital', pic: '🏥' },
  { id: 'shop', hz: '商店', py: 'shāngdiàn', en: 'shop', pic: '🛍️' },
  { id: 'restaurant', hz: '饭店', py: 'fàndiàn', en: 'restaurant', pic: '🍜' },
  { id: 'station', hz: '火车站', py: 'huǒchēzhàn', en: 'train station', pic: '🚉' },
  { id: 'airport', hz: '机场', py: 'jīchǎng', en: 'airport', pic: '✈️' }
];
const D = [['零', 'líng'], ['一', 'yī'], ['二', 'èr'], ['三', 'sān'], ['四', 'sì'], ['五', 'wǔ'], ['六', 'liù'], ['七', 'qī'], ['八', 'bā'], ['九', 'jiǔ']];
// House numbers from 1 to 199.
function number(n) {
  if (n < 10) return { hz: D[n][0], py: D[n][1] };
  if (n < 100) { const t = Math.floor(n / 10), o = n % 10; return { hz: (t > 1 ? D[t][0] : '') + '十' + (o ? D[o][0] : ''), py: (t > 1 ? D[t][1] : '') + 'shí' + (o ? D[o][1] : '') }; }
  const r = n - 100; if (!r) return { hz: '一百', py: 'yì bǎi' };
  if (r < 10) return { hz: '一百零' + D[r][0], py: 'yì bǎi líng ' + D[r][1] };
  const x = number(r); return { hz: '一百' + (r < 20 ? '一' : '') + x.hz, py: 'yì bǎi ' + (r < 20 ? 'yī' : '') + x.py };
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
const HELP = [L('请再说一遍。', 'Qǐng zài shuō yí biàn.', 'Please say that again.'), L('请慢一点儿。', 'Qǐng màn yìdiǎnr.', 'A little slower, please.')];
const PHRASES = [DIR.left, DIR.right, DIR.ahead, L('去医院', 'qù yīyuàn', 'go to the hospital'), L('我家是八号', 'wǒ jiā shì bā hào', 'my home is number 8'), ...HELP];
// The one word worth practising when a door question goes wrong. Others share the whole question.
const KEY_WORD = {
  '谢谢你！': L('不客气', 'bú kèqi', 'you’re welcome'), '对不起！': L('没关系', 'méi guānxi', 'it’s OK'), '再见！': L('再见', 'zàijiàn', 'goodbye'),
  '多少钱？': L('多少', 'duōshao', 'how much'), '现在几点？': L('现在', 'xiànzài', 'now'), '今天很热！': L('今天', 'jīntiān', 'today'), '明天你来吗？': L('明天', 'míngtiān', 'tomorrow'),
  '你喜欢猫吗？': L('喜欢', 'xǐhuan', 'like'), '你喜欢喝什么？': L('喜欢', 'xǐhuan', 'like'), '你住在哪儿？': L('哪儿', 'nǎr', 'where')
};
const NO = L('不要', 'bú yào', 'don’t want'), ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
// Turns a tag such as "i:coke" or "d:14" into the word that the other games know.
function tagWord(tag) {
  const i = tag.indexOf(':'), k = tag.slice(0, i), v = tag.slice(i + 1);
  if (k === 'i') return ITEMS.find(x => x.id === v); if (k === 'p') return PLACES.find(x => x.id === v); if (k === 'w') return DIR[v]; if (k === 'x') return NO;
  if (k === 'n' || k === 'd') { const w = k === 'n' && v === '2' ? { hz: '两', py: 'liǎng' } : number(+v); return L(w.hz, w.py, ONES[v] || v); }
  const s = (TALK.find(t => t.id === v) || {}).say; return s && (KEY_WORD[v] || L(s.hz.replace(/[！？]/g, ''), s.py.replace(/[!?]/g, ''), s.en));
}
if (typeof module !== 'undefined') module.exports = { ITEMS, amount, DIR, PLACES, number, TALK, PHRASES, KEY_WORD, tagWord };
