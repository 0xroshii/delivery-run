"""Play the built game by understanding only what it says aloud. Usage: play.py <shots folder> 1|2|3|4|edge|audio"""
import sys,re,json,threading,functools,http.server
from pathlib import Path
from playwright.sync_api import sync_playwright
shots,part=Path(sys.argv[1]),sys.argv[2]
url=(Path(__file__).parent.parent/'index.html').resolve().as_uri()
# Lines reach the test either as device speech or as recorded clips; both land in said. Clips are not really played here.
SPY="""window.said=[];window.clips=[];speechSynthesis.speak=u=>said.push(u.text);speechSynthesis.cancel=()=>{};
{const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){if(!this.dataset.say)return play.call(this);said.push(this.dataset.say);clips.push(this.src);this.dispatchEvent(new Event('playing'));return Promise.resolve()}}"""
ITEM=dict(水='water',汽水='soda',气泡水='sparkling',苏打水='sodawater',矿泉水='mineral',可乐='coke',咖啡='coffee',茶='tea',奶茶='milktea',果汁='juice',牛奶='milk',啤酒='beer',
  牛肉面='noodles',米饭='rice',炒饭='friedrice',饺子='dumplings',鸡肉='chicken',包子='bun',苹果='apple',西瓜='watermelon',汉堡='burger',三明治='sandwich',蛋糕='cake',水果='fruit',巧克力冰淇淋='icecream')
ITEMS_RE='|'.join(sorted(ITEM,key=len,reverse=True));N=dict(一=1,两=2,三=3,四=4)
PLACE=dict(学校='school',医院='hospital',商店='shop',饭店='restaurant',火车站='train station',机场='airport',超市='supermarket',银行='bank',酒店='hotel',公园='park',公司='office',咖啡店='café',书店='bookshop',大学='university',电影院='cinema',地铁站='subway station')
WAY=dict(左='left',前='ahead',右='right')
CALL={'不要冰，谢谢。':'No ice','少糖，谢谢。':'Less sugar','不要糖。':'No sugar','换一杯热茶。':'Swap it for a hot tea','再加一份饺子。':'One more portion of dumplings','请放在门口。':'Leave it at the door',
  '麻烦快一点。':'Please hurry','麻烦慢一点。':'Please slow down','不要辣。':'Not spicy','我在楼下。':'I’m downstairs','我在楼上。':'I’m upstairs','到了请给我打电话。':'Call me when you arrive','我不在家。':'I’m not home'}
DIG={c:i for i,c in enumerate('零一二三四五六七八九')};DIG['两']=2
PRICE='[零一二两三四五六七八九十百]+块(?:[一二两三四五六七八九]毛)?'
def jiao(s):y,_,m=s.partition('块');return num(y)*10+(num(m.rstrip('毛')) if m else 0)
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
        want={}
        for m in re.finditer(f'(一|两|三|四)[杯碗个瓶份盒]({ITEMS_RE})',re.sub('我不要[^，]+，','',hz)):want[ITEM[m[2]]]=want.get(ITEM[m[2]],0)+N[m[1]]
        assert want,hz;shelf=[b.get_attribute('data-i') for b in g.locator('.add').all()];assert set(want)<=set(shelf),(hz,shelf)
        if how=='wrong':
            x=next(i for i in shelf if i not in want);g.click(f'.add[data-i={x}]');g.click('[data-act=pack]');assert g.locator('b.bad').count();fit(g,tag+' wrong');g.click('[data-act=empty]');assert not g.locator('.add b').count()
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
            if i<len(t)-1:g.get_by_text(f'turn {i+2} of {len(t)}').wait_for()
        g.wait_for_function("n=>document.querySelector('.bar').getAttribute('aria-valuenow')!==n",arg=n);return hz
    elif kind.startswith('Which house') or kind.startswith('Which floor'):
        n=num(re.search('(?:是|在)(.+?)(?:号|楼)',hz)[1]);opts=[int(b.get_attribute('data-n')) for b in g.locator('[data-act=door]').all()];assert len(set(opts))==4 and n in opts,(hz,n,opts)
        if how=='wrong':g.click(f'[data-act=door][data-n="{next(o for o in opts if o!=n)}"]');assert g.locator('b.bad').count();fit(g,tag+' wrong')
        g.click(f'[data-act=door][data-n="{n}"]')
    elif kind.startswith('How much'):
        v=sum(jiao(x) for x in re.findall(PRICE,hz)) if '多少钱' in hz else jiao(re.search('一共(.+?)。',hz)[1])
        opts=[int(b.get_attribute('data-v')) for b in g.locator('[data-act=pay]').all()];assert len(set(opts))==4 and v in opts,(hz,v,opts)
        if how=='wrong':g.click(f'[data-act=pay][data-v="{next(o for o in opts if o!=v)}"]');assert g.locator('b.bad').count();fit(g,tag+' wrong')
        g.click(f'[data-act=pay][data-v="{v}"]')
    elif kind.startswith('What does the customer want'):
        r=CALL[hz];bs=g.locator('[data-act=call]').all_inner_texts();assert bs.count(r)==1 and len(set(bs))==3,(hz,bs)
        if how=='wrong':g.click(f'[data-act=call][data-i="{next(i for i,b in enumerate(bs) if b!=r)}"]');assert g.locator('b.bad').count();fit(g,tag+' wrong')
        g.locator('[data-act=call]').nth(bs.index(r)).click()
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
    if part in ('1','2','3','4'):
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
        for l in(1,2,3,4)*3:shift(g,l);g.click('[data-act=home]')
        w=p.webkit.launch();d={k:v for k,v in p.devices['iPhone 13'].items() if k!='default_browser_type'};g=w.new_context(**d).new_page();g.set_default_timeout(5000);g.on('pageerror',lambda e:errors.append('webkit '+str(e)))
        g.goto(url);g.evaluate(SPY+";0");shift(g,4,'rwh','iphone')
    if part=='audio':
        # Real clip playback over http (a two-part order plays both parts in order), the fallback, and the offline file.
        class Quiet(http.server.SimpleHTTPRequestHandler):
            def log_message(self,*a):pass
        root=Path(__file__).parent.parent;srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)));threading.Thread(target=srv.serve_forever,daemon=True).start()
        base=f'http://127.0.0.1:{srv.server_port}/';b.close();b=p.chromium.launch(args=['--mute-audio','--autoplay-policy=no-user-gesture-required'])
        REC="""window.said=[];window.played=[];window.ended=0;speechSynthesis.speak=u=>said.push(u.text);speechSynthesis.cancel=()=>{};
        {const play=HTMLMediaElement.prototype.play,seen=new WeakSet();HTMLMediaElement.prototype.play=function(){if(this.dataset.say){played.push([this.dataset.say,this.src]);if(!seen.has(this)){seen.add(this);this.addEventListener('ended',()=>ended++)}}return play.call(this)}}"""
        def page(u,route=False):
            g=b.new_context(viewport=dict(width=375,height=667)).new_page();g.set_default_timeout(8000);got=[]
            g.on('pageerror',lambda e:errors.append(str(e)));g.on('response',lambda r:got.append(r.status) if '/audio/' in r.url else None)
            if route:g.route('**/audio/*.mp3',lambda r:r.fulfill(status=404,body=''))
            g.add_init_script(REC);g.goto(u);return g,got
        man=json.loads((root/'audio/manifest.json').read_text())['clips'];g,got=page(base+'index.html')
        assert g.evaluate("Object.keys(CLIPS).length")==len(man) and g.evaluate("SPOKEN.every(t=>Clips.has([t]))"),'a clip text has no clip'
        assert g.evaluate("allLines().every(l=>Clips.has(partsOf(l)))"),'a line cannot be played from clips'
        g.click('[data-l="2"]');g.wait_for_function('ended>=2');said,played=g.evaluate('[said,played]');hz=played[0][0];a,c=hz.rstrip('。').split('和')
        assert not said and [x[1].rsplit('/',1)[1] for x in played[:2]]==[man[a][0],man['和'+c][0]] and set(got)=={200},(said,played,got)
        print('  two-part order played from 2 clips in order:',a,'+','和'+c)
        g.click('[data-act=slow]');g.wait_for_function('ended>=4');played=g.evaluate('played');assert [x[1].rsplit('/',1)[1] for x in played[2:4]]==[man[a][2],man['和'+c][2]],played
        g.click('[data-act=hint]');g.click('[data-act=leave]');g.click('[data-act=voice]');g.click('[data-act=voice]');assert 'male' in g.locator('[data-act=voice]').inner_text()
        g.wait_for_timeout(1500);n=g.evaluate('ended');g.click('[data-l="1"]');g.wait_for_function('n=>ended>n',arg=n);played=g.evaluate('played');t=played[-1][0].rstrip('。')
        assert played[-1][1].endswith(man[t][1]) and not g.evaluate('said'),played;print('  clips play:',len(played),'plays, all 200, normal/slow and female/male as chosen; no device speech')
        g,got=page(base+'index.html',True);g.click('[data-l="3"]');g.wait_for_function('said.length>=1');said,played=g.evaluate('[said,played]')
        assert said==[played[0][0]] and 404 in got,(said,played,got);print('  missing clip falls back to device speech:',said)
        g,got=page((root/'dist/delivery-run.html').resolve().as_uri());assert not g.evaluate('Clips.any');g.click('[data-l="4"]');said,played=g.evaluate('[said,played]')
        assert len(said)==1 and not played,(said,played);print('  offline file uses device speech:',said);srv.shutdown()
assert not errors,errors
print('\n'.join(sorted(seen)));print('PASS',part)
