"""Play the built game by understanding only what it says aloud. Usage: play.py <shots folder> 1|2|3|edge"""
import sys,re,json
from pathlib import Path
from playwright.sync_api import sync_playwright
shots,part=Path(sys.argv[1]),sys.argv[2]
url=(Path(__file__).parent.parent/'index.html').resolve().as_uri()
SPY="window.said=[];speechSynthesis.speak=u=>said.push(u.text);speechSynthesis.cancel=()=>{};"
ITEM=dict(水='water',可乐='coke',茶='tea',牛奶='milk',苹果='apple',米饭='rice');N=dict(一=1,两=2,三=3,四=4)
PLACE=dict(学校='school',医院='hospital',商店='shop',饭店='restaurant',火车站='train station',机场='airport');WAY=dict(左='left',前='ahead',右='right')
DIG={c:i for i,c in enumerate('零一二三四五六七八九')}
def num(s):
    n=0;d=None
    for c in s:
        if c=='百':n+=(d or 1)*100;d=None
        elif c=='十':n+=(1 if d is None else d)*10;d=None
        else:d=DIG[c]
    return n+(d or 0)
REPLY={'谢谢你！':'Bú kèqi!','再见！':'Zàijiàn!','你好吗？':'Wǒ hěn hǎo, xièxie.','对不起！':'Méi guānxi!','你叫什么名字？':'Wǒ jiào Xiǎo Lǐ.','你喝水吗？':'Hǎo, xièxie!','今天很热！':'Duì, hěn rè.','你忙吗？':'Wǒ hěn máng.','多少钱？':'Sānshí kuài.','现在几点？':'Sān diǎn.','你喜欢猫吗？':'Xǐhuan, māo hěn kě’ài.','你喜欢喝什么？':'Wǒ xǐhuan hē kělè.','你是中国人吗？':'Bú shì, wǒ shì Měiguó rén.','你会说汉语吗？':'Huì shuō yìdiǎnr.','你住在哪儿？':'Wǒ zhù zài xuéxiào pángbiān.','明天你来吗？':'Lái, míngtiān jiàn!'}
errors=[];seen=set()
def open_(b,init='',size=(375,667)):
    g=b.new_context(viewport=dict(width=size[0],height=size[1])).new_page();g.set_default_timeout(5000)
    g.on('pageerror',lambda e:errors.append(str(e)));g.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    g.add_init_script(SPY+init);g.goto(url);return g
def fit(g,what):
    w,h=g.evaluate("[document.documentElement.scrollWidth-innerWidth,document.documentElement.scrollHeight-innerHeight]");assert w<=0,(what,'too wide',w)
    if h>0:seen.add(f'  scrolls {h}px: {what}')
    assert g.evaluate("[...document.querySelectorAll('button')].every(b=>{const r=b.getBoundingClientRect();return r.height>=43.5&&[...b.children].every(c=>{const q=c.getBoundingClientRect();return q.right<=r.right+1&&q.left>=r.left-1&&q.bottom<=r.bottom+1})})"),(what,'button text spills or is too small')
def step(g,how='right',snap=None):
    """how: right, wrong (one mistake first) or hint."""
    hz=g.evaluate("said[said.length-1]");kind=g.locator('h2').first.inner_text();fresh=kind.split()[0];tag=f'{fresh} {g.viewport_size["width"]}'
    if how=='hint':g.click('[data-act=hint]');assert g.locator('.py').count()==1
    else:assert not g.locator('.py').count(),'the answer is on screen before answering'
    fit(g,tag)
    if snap:g.screenshot(path=shots/f'{snap}-{fresh}.png')
    if kind.startswith('Pack'):
        want={ITEM[m[2]]:N[m[1]] for m in re.finditer('(一|两|三|四)[杯个碗](可乐|水|茶|牛奶|苹果|米饭)',hz)};assert want,hz
        if how=='wrong':
            x=next(i for i in ITEM.values() if i not in want);g.click(f'.add[data-i={x}]');g.click('[data-act=pack]');assert g.locator('b.bad').count();fit(g,tag+' wrong');g.click('[data-act=empty]');assert not g.locator('.add b').count()
        for i,n in want.items():
            for _ in range(n):g.click(f'.add[data-i={i}]')
        fit(g,tag+' packed');g.click('[data-act=pack]')
    elif kind.startswith('Which way'):
        m=re.sub('不去[^，]+，','',hz);t=[WAY[c] for c in re.findall('往(.)走',m)]
        labels=[b.get_attribute('aria-label') for b in g.locator('[data-act=turn]').all()]
        if not t:
            p=PLACE[re.search('去(.+)。',m)[1]];t=[['left','ahead','right'][next(i for i,l in enumerate(labels) if l.endswith(', '+p))]]
        if how=='wrong':
            g.click('[data-act=turn][data-w=%s]'%next(w for w in WAY.values() if w!=t[0]));assert g.locator('b.bad').count();fit(g,tag+' wrong')
        n=g.locator('.bar').get_attribute('aria-valuenow')
        for i,w in enumerate(t):
            g.click(f'[data-act=turn][data-w={w}]')
            if i<len(t)-1:g.get_by_text('turn 2 of 2').wait_for()
        g.wait_for_function("n=>document.querySelector('.bar').getAttribute('aria-valuenow')!==n",arg=n);return hz
    elif kind.startswith('Which house'):
        n=num(re.search('是(.+)号',hz)[1]);opts=[int(b.get_attribute('data-n')) for b in g.locator('[data-act=door]').all()];assert len(set(opts))==4 and n in opts,(hz,n,opts)
        if how=='wrong':g.click(f'[data-act=door][data-n="{next(o for o in opts if o!=n)}"]');assert g.locator('b.bad').count();fit(g,tag+' wrong')
        g.click(f'[data-act=door][data-n="{n}"]')
    else:
        r=REPLY[hz];bs=g.locator('[data-act=talk]').all_inner_texts();assert bs.count(r)==1 and len(set(bs))==3,(hz,bs)
        if how=='wrong':g.click(f'[data-act=talk][data-i="{next(i for i,b in enumerate(bs) if b!=r)}"]');assert g.locator('b.bad').count();fit(g,tag+' wrong')
        g.locator('[data-act=talk]').nth(bs.index(r)).click()
    assert g.locator('b.good').count()==1,(hz,how);fit(g,tag+' done')
    if snap:g.screenshot(path=shots/f'{snap}-{fresh}-done.png')
    g.click('[data-act=next]');return hz
def shift(g,level,hows='',snap=None):
    g.click(f'[data-l="{level}"]') if g.locator(f'[data-l="{level}"]').count() else g.click('[data-act=again]')
    total=int(g.locator('.bar').get_attribute('aria-valuemax'));pay=0
    for i in range(total):
        how=dict(w='wrong',h='hint').get(hows[i%len(hows)],'right') if hows else 'right';pay+=dict(right=3,hint=2,wrong=1)[how];step(g,how,snap if i<9 else None)
    assert g.locator('h1').inner_text()==f'¥{pay} in tips' and f'¥{total*3}.' in g.locator('p').first.inner_text(),(pay,g.locator('#app').inner_text());fit(g,'results');return pay
with sync_playwright() as p:
    b=p.chromium.launch(args=['--mute-audio'])
    if part in '123':
        l=int(part);g=open_(b);fit(g,'home');g.screenshot(path=shots/'home.png')
        shift(g,l,'',f's{l}');shift(g,l,'rwh');g.screenshot(path=shots/f's{l}-end.png')
        for _ in range(4):shift(g,l)
        g.click('[data-act=home]');fit(g,'home again');g.locator('summary').last.click();g.screenshot(path=shots/f's{l}-progress.png')
        s=json.loads(g.evaluate("localStorage.getItem('delivery-run.v1')"));assert s['shifts']==6 and s['best'][part]>0;g.reload();assert g.get_by_text('Best ¥').count()==1
        for size in((320,568),(1280,800)):g=open_(b,size=size);fit(g,'home');shift(g,l,'rwh',f's{l}w{size[0]}')
    else:
        g=open_(b,"Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked')}});");g.click('[data-l="1"]');step(g);g.click('[data-act=leave]');g.get_by_text('not saving progress').wait_for()
        g=open_(b,"try{localStorage.setItem('delivery-run.v1','{\"best\":5,\"miss\":null,\"kinds\":[]}')}catch(e){}");shift(g,1)
        g=open_(b);g.click('[data-l="1"]');g.click('[data-act=pack]');assert not g.locator('b.bad').count();step(g);g.click('[data-act=turn][data-w=left]');g.click('[data-act=leave]') if g.locator('[data-act=leave]').count() else None;g.wait_for_timeout(600);assert g.locator('h1').inner_text()=='Delivery Run'
        # Every sentence the planner can make, over many shifts, must be answerable by listening alone.
        g=open_(b,"Math.random=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(77);matchMedia=()=>({matches:true});")
        for l in(1,2,3)*3:shift(g,l);g.click('[data-act=home]')
        w=p.webkit.launch();d={k:v for k,v in p.devices['iPhone 13'].items() if k!='default_browser_type'};g=w.new_context(**d).new_page();g.set_default_timeout(5000);g.on('pageerror',lambda e:errors.append('webkit '+str(e)))
        g.goto(url);g.evaluate("window.said=[];speechSynthesis.speak=u=>said.push(u.text);0");shift(g,2,'rwh','iphone')
assert not errors,errors
print('\n'.join(sorted(seen)));print('PASS',part)
