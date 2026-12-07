# v2.38: pause and resume, pick up where you left off
import re,subprocess,time,json,urllib.request
from playwright.sync_api import sync_playwright
PORT=8818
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
  # go to exercise 3, check one set
  pg.locator('[data-wknext]').click();time.sleep(.4)
  for i in range(6):
    if 'Exercise 3' in pg.locator('.wkstep').inner_text():break
    pg.locator('[data-wknext]').click();time.sleep(.4)
  box=pg.locator('.excard.wkcur [data-f="done"]').first;k=box.get_attribute('data-k')
  box.evaluate("c=>{c.checked=true;c.dispatchEvent(new Event('change',{bubbles:true}))}");time.sleep(.3)
  # instant save when the app is hidden
  pg.evaluate("()=>{Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>'hidden'});document.dispatchEvent(new Event('visibilitychange'))}")
  saved=pg.evaluate(f"(()=>{{const a=JSON.parse(localStorage.getItem(Object.keys(localStorage).find(x=>/athlet|f2c.*rec|data/i.test(x)&&localStorage.getItem(x).includes('{k}'))||'null'));return !!a}})()")
  chk(saved,"set saved on the phone the moment the app is hidden")
  pg.evaluate("()=>{Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>'visible'})}")
  pg.clock.run_for(60000)
  pg.locator('#wkbar [data-r="pause"]').click();time.sleep(.4)
  chk(pg.locator('#wkbar .rest.paused').count()==1,"Pause shows the paused bar")
  t1=pg.locator('#wkbar .wktime b').inner_text()
  pg.clock.fast_forward(2*3600*1000);time.sleep(.5)
  chk(pg.locator('#wkbar .wktime b').inner_text()==t1,f"workout time frozen while paused ({t1})")
  # close and reopen the app 2 hours later
  pg.reload();time.sleep(2.5)
  chk(pg.evaluate("!!(F2C_wkActive()&&F2C_wkActive().paused)"),"after reopening, the workout is still there and paused (not auto-closed)")
  pg.evaluate("()=>{F2C_T.ui.week=F2C_T.currentWeek();F2C_T.ui.day='Wed';F2C_T.show('workouts')}");time.sleep(1.5)
  lab=pg.locator('.wkstep').inner_text();chk('Exercise 3' in lab,"opens on the same exercise: "+lab.split(chr(10))[0])
  chk(pg.evaluate(f"!!F2C_T.LOG()['{k}'].done"),"the checked set is still saved")
  pg.locator('#wkbar [data-r="resume"]').click();time.sleep(.4)
  chk(pg.locator('#wkbar .rest.paused').count()==0 and pg.locator('#wkbar [data-r="pause"]').count()==1,"Resume picks back up")
  pg.clock.run_for(120000);time.sleep(.3)
  pg.on('dialog',lambda d:d.accept())
  pg.locator('#wkbar [data-r="finish"]').click();time.sleep(1)
  sec=pg.evaluate(f"F2C_T.rec().wk['w{w}|Wed'].sec")
  chk(150<=sec<=400,f"workout time leaves out the 2 hour pause ({sec} s)")
  chk(not errs,"no page errors "+str(errs[:2]))
finally:
 srv.terminate();print(f"{ok} passed, {bad} failed")
