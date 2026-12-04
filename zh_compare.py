# 中文版与"未改写"的中文构建逐屏比对 DOM（innerHTML），证明 i18n 改写不影响中文
import asyncio,subprocess,sys,time,re,difflib,json
from playwright.async_api import async_playwright
procs=[subprocess.Popen([sys.executable,'-m','http.server',str(po),'-d',d],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL) for po,d in ((8771,'/workspace/rel-plain'),(8772,'/workspace/canglan-playtest/release'))]
time.sleep(.8)
src=open('lang_flow.py').read()
m=re.search(r"SAVE=(\{.*?\n\s*\"tutorial\".*?\})\n",src,re.S); SAVE=eval(m.group(1))
INIT="""(()=>{let a=123456789;Math.random=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const D=Date,fixed=1780000000000;const t0=D.now();class F extends D{constructor(...x){x.length?super(...x):super(fixed)}static now(){return fixed}};window.Date=F;})()"""
async def grab(port):
    out={}
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':844,'height':390},locale='zh-CN')
        await ctx.add_init_script(INIT)
        pg=await ctx.new_page()
        U=f'http://127.0.0.1:{port}/index.html?test=1'
        errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(U)
        s=dict(SAVE); 
        await pg.evaluate("""s=>{localStorage.clear();localStorage.setItem('canglan-junji-save-v1',JSON.stringify(s));localStorage.setItem('canglan-lang','zh');localStorage.setItem('canglan-install-hint-v1','1')}""",s)
        async def cap(name):
            await pg.wait_for_timeout(500)
            out[name]=await pg.evaluate("()=>{const c=document.cloneNode(true);c.querySelectorAll('canvas,script,style,.scene,.sw-toast').forEach(e=>e.remove());return (c.body.innerHTML).replace(/\\s+/g,' ').replace(/ style=\"[^\"]*\"/g,'')}")
        async def fresh():
            await pg.goto(U); await pg.wait_for_timeout(900)
        await fresh(); await cap('home')
        for name,act,nav in [('campaign','go-campaign',0),('tavern','go-tavern',1),('train','go-train',1),('tower','go-tower',1),('roster','go-roster',1),('daily','go-daily',1),('ach','go-ach',0)]:
            await fresh()
            try:
                if nav: await pg.evaluate("()=>document.querySelector('[data-action=go-campaign]').click()"); await pg.wait_for_timeout(300)
                await pg.evaluate("a=>document.querySelector(`[data-action=${a}]`).click()",act); await cap(name)
            except Exception as e: out[name]='ERR '+str(e)[:80]
        for name,act in [('dboss','go-dboss')]:
            await fresh()
            await pg.evaluate("()=>document.querySelector('[data-action=go-campaign]').click()"); await pg.wait_for_timeout(300)
            await pg.evaluate("()=>document.querySelector('[data-action=go-tower]').click()"); await pg.wait_for_timeout(300)
            await pg.evaluate("a=>document.querySelector(`[data-action=${a}]`).click()",act); await cap(name)
        await fresh()
        await pg.evaluate("()=>document.querySelector('[data-action=open-settings]').click()"); await cap('settings')
        await fresh()
        await pg.evaluate("()=>document.querySelector('[data-action=open-feedback]').click()"); await cap('feedback')
        await fresh()
        await pg.evaluate("()=>document.querySelector('[data-action=go-campaign]').click()"); await pg.wait_for_timeout(300)
        await pg.evaluate("()=>document.querySelector('[data-action=stage]').click()"); await cap('stage')
        await pg.evaluate("()=>document.querySelector('[data-action=to-formation]').click()"); await cap('formation')
        await pg.evaluate("()=>document.querySelector('[data-action=start-battle]').click()"); await pg.wait_for_timeout(2500); await cap('battle')
        out['errs']=str(errs)
        await b.close()
    return out
async def main():
    a=await grab(8771); b=await grab(8772)
    bad=0
    for k in a:
        if a[k]!=b[k]:
            bad+=1
            sm=difflib.SequenceMatcher(None,a[k],b[k],autojunk=False)
            ops=[o for o in sm.get_opcodes() if o[0]!='equal'][:3]
            print('DIFF',k,[(o[0],a[k][o[1]-30:o[2]+30],b[k][o[3]-30:o[4]+30]) for o in ops])
        else: print('same',k,len(a[k]))
    print('diffs',bad)
asyncio.run(main()); [p.terminate() for p in procs]
