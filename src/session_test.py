# v2.37: one-tap sets, summary with effort, spoken countdown
import re,subprocess,time,json,urllib.request
from playwright.sync_api import sync_playwright
PORT=8817
srv=subprocess.Popen(['node','server.js','/home/claude/v2/site',str(PORT)],stdout=subprocess.PIPE,text=True);srv.stdout.readline()
base=f'http://localhost:{PORT}';get=lambda p:urllib.request.urlopen(base+p).read().decode()
ok=0;bad=0
def chk(c,m):
 global ok,bad
 print(('PASS ' if c else 'FAIL ')+m);ok+=bool(c);bad+=(not c)
try:
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);pg=b.new_page(viewport={'width':412,'height':900})
  pg.add_init_script("window.__said=[];Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{speak:u=>__said.push(u.text),cancel(){}}});window.SpeechSynthesisUtterance=function(t){this.text=t};");pg.clock.install(time=1796140800+8*86400-3600)  # Wed Dec 2 2026, 9 am
  errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.add_init_script("localStorage.setItem('f2c-tour','done')");pg.goto(base+'/');time.sleep(2);pg.fill('#loginEmail','setgrowtrain@gmail.com');pg.click('#sendCode');pg.wait_for_selector('#loginCode',state='visible')
  code=re.search(r'(\d{6})',json.loads(get('/__mail'))[-1]).group(1);pg.fill('#loginCode',code);time.sleep(1)
  if pg.locator('#verifyCode').is_visible() and pg.locator('#verifyCode').is_enabled():pg.locator('#verifyCode').click()
  pg.wait_for_selector('#app:not([hidden])');time.sleep(2)
  for i,n in enumerate(pg.locator('#roster button').all_inner_texts()):
   if 'Nicholas' in n:pg.locator('#roster button').nth(i).click();time.sleep(2)
  pg.evaluate("""()=>{const t=F2C_T,w=t.currentWeek(),L=t.LOG();const s=t.slug('Seated dumbbell overhead press');
    /* last week: 95 x 8 on every set */
    for(let k=1;k<=4;k++)L[`w${w-1}|Wed|${s}|${k}`]={wt:'95',reps:'8',done:true};
    t.ui.week=w;t.ui.day='Wed';t.show('workouts')}""");time.sleep(1.5)
  w=pg.evaluate("F2C_T.currentWeek()");print("WEEK",w)
  names=pg.evaluate("[...document.querySelectorAll('.excard h4')].map(h=>h.textContent)");ohp=[n for n in names if 'seated dumbbell overhead' in n.lower()]
  chk(len(ohp)>0,"overhead press on Wednesday: "+str(ohp[:1]))
  card=pg.locator('.excard').filter(has=pg.locator('h4',has_text='Seated dumbbell overhead press')).first
  ph=card.locator('input[data-f="wt"][data-k$="|1"]').first.get_attribute('placeholder');chk(ph=='95',f"weight box shows last time ({ph})")
  pg.locator('[data-wkstart]').first.click();time.sleep(1)
  box=card.locator('[data-f="done"][data-k$="|1"]').first;k=box.get_attribute('data-k')
  box.evaluate("c=>{c.checked=true;c.dispatchEvent(new Event('change',{bubbles:true}))}");time.sleep(.5)
  v=pg.evaluate(f"F2C_T.LOG()['{k}']");chk(v.get('wt')=='95' and v.get('reps')=='8' and v.get('done'),"one tap saved last time's 95 x 8: "+str(v))
  # second set heavier -> personal best
  card.locator('input[data-f="wt"][data-k$="|2"]').first.evaluate("i=>{i.value='100';i.dispatchEvent(new Event('input',{bubbles:true}))}");time.sleep(.2)
  card.locator('[data-f="done"][data-k$="|2"]').first.evaluate("c=>{c.checked=true;c.dispatchEvent(new Event('change',{bubbles:true}))}");time.sleep(.5)
  v2=pg.evaluate(f"F2C_T.LOG()['{k[:-1]}2']");chk(v2.get('wt')=='100' and v2.get('reps')=='8',"typed weight kept, blank reps filled: "+str(v2))
  # rest countdown voice
  pg.clock.run_for(200000);time.sleep(.5)
  said=pg.evaluate("__said");chk('10 seconds' in said and 'Go' in said,"spoken countdown: "+str(said))
  pg.locator('#wkbar [data-r="voice"]').count() and None
  pg.on('dialog',lambda d:d.accept())
  pg.locator('#wkbar [data-r="finish"]').click();time.sleep(1)
  o=pg.locator('#wksum.on');chk(o.count()==1,"summary opens on Done")
  txt=o.inner_text()
  chk('personal best' in txt.lower() and '100 lb' in txt,"personal best listed")
  chk('pounds moved' in txt.lower() and 'muscles worked' in txt.lower(),"time, pounds and muscles shown")
  pg.screenshot(path='shots/summary.png')
  o.locator('[data-rpe="9"]').click();time.sleep(.3)
  chk(pg.evaluate(f"F2C_T.rec().wk['w{w}|Wed'].rpe")==9,"effort rating saved")
  o.locator('[data-wsclose]').click();time.sleep(.3);chk(pg.locator('#wksum.on').count()==0,"summary closes")
  chk(not errs,"no page errors "+str(errs[:2]))
finally:
 srv.terminate();print(f"{ok} passed, {bad} failed")
