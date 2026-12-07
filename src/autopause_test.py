# v2.38: pause and resume, pick up where you left off
import re,subprocess,time,json,urllib.request
from playwright.sync_api import sync_playwright
PORT=8819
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
  pg.evaluate("()=>{F2C_T.ui.week=F2C_T.currentWeek();F2C_T.ui.day='Wed';F2C_T.show('workouts')}");time.sleep(1.5)
  w=pg.evaluate("F2C_T.currentWeek()")
  pg.locator('[data-wkstart]').first.click();time.sleep(1)
  box=pg.locator('.excard.wkcur [data-f="done"]').first
  box.evaluate("c=>{c.checked=true;c.dispatchEvent(new Event('change',{bubbles:true}))}");time.sleep(.3)
  pg.clock.run_for(200000);time.sleep(.3)   # rest finishes
  lastA=pg.evaluate("Math.max(F2C_wkActive().last||0,F2C_wkActive().setStart||0)")
  now=pg.evaluate('Date.now()');pg.clock.fast_forward(int(lastA+14*60*1000-now));pg.clock.run_for(1000);time.sleep(.3)
  a0=pg.evaluate("F2C_wkActive()");print("DBG",lastA,a0.get("paused"),a0.get("last"),a0.get("setStart"),pg.evaluate("Date.now()"))
  chk(not a0.get("paused"),"14 minutes idle: still running")
  pg.clock.fast_forward(2*60*1000);pg.clock.run_for(1000);time.sleep(.5)
  a=pg.evaluate("F2C_wkActive()")
  chk(a.get('paused') and a.get('autoP'),"16 minutes idle: paused on its own")
  chk(abs(a['paused']-(lastA+15*60*1000))<2000,"pause starts 15 minutes after the last activity")
  chk('15 minutes' in pg.locator('#wkbar .rest.paused').inner_text(),"bar says why it paused")
  # a running rest timer never auto-pauses: resume, check a set, then idle during a long rest
  pg.locator('#wkbar [data-r="resume"]').click();time.sleep(.3)
  chk(not pg.evaluate("!!F2C_wkActive().paused"),"Resume works after an auto-pause")
  # cardio on screen: waits 1 hour
  for i in range(14):
    if 'rowing' in pg.locator('.excard.wkcur h4').first.inner_text().lower():break
    pg.locator('[data-wknext]').click();time.sleep(.3)
  chk('rowing' in pg.evaluate("F2C_wkActive().cur").lower(),"rowing is on screen: "+pg.evaluate("F2C_wkActive().cur"))
  lastB=pg.evaluate("Math.max(F2C_wkActive().last||0,F2C_wkActive().setStart||0)");now=pg.evaluate('Date.now()')
  pg.clock.fast_forward(int(lastB+40*60*1000-now));pg.clock.run_for(1000);time.sleep(.3)
  chk(not pg.evaluate("!!F2C_wkActive().paused"),"rowing, 40 minutes untouched: still running")
  pg.clock.fast_forward(21*60*1000);pg.clock.run_for(1000);time.sleep(.4)
  a=pg.evaluate("F2C_wkActive()")
  chk(a.get('paused') and abs(a['paused']-(lastB+60*60*1000))<2000,"rowing, 61 minutes untouched: paused at the 1 hour mark")
  chk('1 hour' in pg.locator('#wkbar .rest.paused').inner_text(),"bar says 1 hour")
  pg.locator('#wkbar [data-r="resume"]').click();time.sleep(.3)
  # app closed for an hour, same day
  pg.reload();time.sleep(2);pg.clock.fast_forward(60*60*1000);pg.reload();time.sleep(2.5)
  a=pg.evaluate("F2C_wkActive()");chk(a and a.get('paused') and a.get('autoP'),"reopened an hour later: workout kept, paused at 15 minutes idle")
  # next day: closes itself
  pg.clock.fast_forward(24*3600*1000);pg.reload();time.sleep(2.5)
  w=pg.evaluate("F2C_T.currentWeek()")
  chk(pg.evaluate("!F2C_wkActive()"),"next day: the workout ended on its own")
  chk(not errs,"no page errors "+str(errs[:2]))
finally:
 srv.terminate();print(f"{ok} passed, {bad} failed")
