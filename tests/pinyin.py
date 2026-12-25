"""Compare every line's pinyin with pypinyin. Prints each difference so a person can judge it."""
import json,re,subprocess
from pypinyin import lazy_pinyin,Style
js="""const c=require('./content.js'),o=[];const add=l=>o.push([l.hz,l.py]);c.ITEMS.forEach(i=>{for(let n=1;n<5;n++)add(c.amount(i,n))});c.PLACES.forEach(add);c.PHRASES.forEach(add);
for(let n=1;n<200;n++)add(c.number(n));c.TALK.forEach(t=>[t.say,t.right,...t.wrong].forEach(add));
c.allLines().filter(l=>!/^请给我|^我不要/.test(l.hz)).forEach(add);c.ITEMS.forEach(i=>{add(c.ORDER.one(c.amount(i,2)));add(c.ORDER.not(i,c.amount(c.ITEMS[0],1)))});console.log(JSON.stringify(o))"""
rows=json.loads(subprocess.check_output(['node','-e',js]));clean=lambda s:re.sub(r"[^\w]",'',s).lower();seen=0;diff={}
for hz,py in rows:
    seen+=1;g=clean(''.join(lazy_pinyin(re.sub(r'[^\u4e00-\u9fff]','',hz),style=Style.TONE)))
    if g!=clean(py):diff[hz]=(py,g)
nums={h:d for h,d in diff.items() if re.fullmatch('[零一二三四五六七八九十百]+',h)}
bad=[(h,d) for h,d in nums.items() if clean(d[0]).replace('yìbǎi','yībǎi')!=d[1].replace('yìbǎi','yībǎi')]
print(seen,'lines; number differences beyond yì bǎi:',bad)
for h,d in diff.items():
    if h not in nums:print(h,*d,sep='  ')
