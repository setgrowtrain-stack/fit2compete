# v2.41: morning and workout sections, morning part session
import re,subprocess,time,json,urllib.request
from playwright.sync_api import sync_playwright
PORT=8820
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
  secs=pg.locator('.wksec').all_inner_texts();chk(len(secs)==2 and 'morning' in secs[0].lower() and 'Workout' in secs[1],"two sections: "+str(secs))
  am=pg.locator('.wkrows.wkam .pirow, .wkrows.wkam [data-nk]').all_inner_texts()
  amt=" | ".join(am).lower();chk(am and 'rowing' in am[0].lower(),"rowing listed first in the morning section: "+(am[0].split(chr(10))[0] if am else ''))
  chk('rowing' in amt and 'lateral raise' in amt and 'overhead press' not in amt,"morning section has rowing and raises, not presses")
  pg.screenshot(path='shots/sections.png',full_page=False)
  chk(pg.locator('[data-wkam]').count()==1 and pg.locator('[data-wkstart]').count()==1,"two buttons: Start morning part and Start workout")
  pg.locator('[data-wkam]').click();time.sleep(1.2)
  lab=pg.locator('.wkstep').inner_text();nm=pg.locator('.excard.wkcur h4').first.inner_text()
  n=pg.evaluate("document.getElementById('v-workouts')._ws.U.length")
  chk(n==7 and 'Exercise 1 of 7' in lab and 'rowing' in nm.lower(),f"morning part runs only the 7 morning moves, rowing first ({lab.split(chr(10))[0]}, first: {nm})")
  chk(pg.evaluate("F2C_wkActive().mode")=='am',"session marked as morning part")
  pg.on('dialog',lambda d:d.accept())
  pg.locator('#wkbar [data-r="finish"]').click();time.sleep(1);pg.evaluate("document.getElementById('wksum')&&document.getElementById('wksum').classList.remove('on')");time.sleep(.5)
  part=pg.locator('[data-wkpart]');chk(part.count()==1,"after the morning part: Start part 2")
  part.click();time.sleep(1.2)
  nm=pg.locator('.excard.wkcur h4').first.inner_text();U=pg.evaluate("document.getElementById('v-workouts')._ws.U.length")
  chk('kot' in nm.lower() and U==11,f"part 2 starts with the KOT warm-up and includes everything (first: {nm}, {U} steps)")
  last=pg.evaluate("(()=>{const v=document.getElementById('v-workouts'),S=v._ws;return S.XS[S.U[S.U.length-1][0]].name})()")
  chk(last and any(x in last.lower() for x in ['rowing','calf','curl','hang','raise','tricep','fly']),"morning moves you skipped come last: "+last)
  chk(not errs,"no page errors "+str(errs[:2]))
finally:
 srv.terminate();print(f"{ok} passed, {bad} failed")
