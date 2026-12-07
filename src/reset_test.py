# v2.38: pause and resume, pick up where you left off
import re,subprocess,time,json,urllib.request
from playwright.sync_api import sync_playwright
PORT=8821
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
  box=pg.locator('.excard.wkcur [data-f="done"]').first;k=box.get_attribute('data-k')
  box.evaluate("c=>{c.checked=true;c.dispatchEvent(new Event('change',{bubbles:true}))}");time.sleep(.3)
  pg.clock.run_for(20*60*1000) if False else pg.clock.fast_forward(10*60*1000);pg.clock.run_for(1000);time.sleep(.3)
  t0=pg.locator('#wkbar .wktime b').inner_text();print('before',t0)
  pg.on('dialog',lambda d:d.accept())
  pg.locator('#wkbar [data-r="resettime"]').click();time.sleep(.5)
  t1=pg.locator('#wkbar .wktime b').inner_text()
  chk(t1 in ('0:00','0:01'),f"Reset puts the clock back to 0:00 (was {t0}, now {t1})")
  chk(pg.evaluate(f"!!F2C_T.LOG()['{k}'].done"),"checked set kept")
  chk(pg.evaluate("!!F2C_wkActive() && !F2C_wkActive().paused"),"workout still running")
  pg.clock.run_for(65000);time.sleep(.3)
  chk(pg.locator('#wkbar .wktime b').inner_text().startswith('1:0'),"clock counts from the reset: "+pg.locator('#wkbar .wktime b').inner_text())
  chk(not errs,"no page errors "+str(errs[:2]))
finally:
 srv.terminate();print(f"{ok} passed, {bad} failed")
