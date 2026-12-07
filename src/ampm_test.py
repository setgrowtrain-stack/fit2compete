# v2.33: auto-advance, morning tags, a day in parts
import re,subprocess,time,json,urllib.request
from playwright.sync_api import sync_playwright
PORT=8813
srv=subprocess.Popen(['node','server.js','/home/claude/v2/site',str(PORT)],stdout=subprocess.PIPE,text=True);srv.stdout.readline()
base=f'http://localhost:{PORT}';get=lambda p:urllib.request.urlopen(base+p).read().decode()
ok=0;bad=0
def chk(c,m):
 global ok,bad
 print(('PASS ' if c else 'FAIL ')+m);ok+=bool(c);bad+=(not c)
try:
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);pg=b.new_page(viewport={'width':412,'height':900})
  pg.clock.install(time=1796140800+86400-3600)  # Wed Dec 2 2026, 9 am
  errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.add_init_script("localStorage.setItem('f2c-tour','done')");pg.goto(base+'/');time.sleep(2);pg.fill('#loginEmail','setgrowtrain@gmail.com');pg.click('#sendCode');pg.wait_for_selector('#loginCode',state='visible')
  code=re.search(r'(\d{6})',json.loads(get('/__mail'))[-1]).group(1);pg.fill('#loginCode',code);time.sleep(1)
  if pg.locator('#verifyCode').is_visible() and pg.locator('#verifyCode').is_enabled():pg.locator('#verifyCode').click()
  pg.wait_for_selector('#app:not([hidden])');time.sleep(2)
  for i,n in enumerate(pg.locator('#roster button').all_inner_texts()):
   if 'Nicholas' in n:pg.locator('#roster button').nth(i).click();time.sleep(2)
  pg.evaluate("()=>F2C_T.show('today')");time.sleep(1)
  t=pg.locator('.amtoday')
  print("DBG",pg.evaluate("[new Date().toString(),!!window.F2C_todayExtras,(F2C_todayExtras()||'').slice(0,300)]"));chk(t.count()==1 and 'Rowing machine Zone 2' in t.inner_text(),"Today, morning: suggests what can be done now")
  pg.evaluate("()=>{F2C_T.ui.week=F2C_T.currentWeek();F2C_T.ui.day='Wed';F2C_T.show('workouts')}");time.sleep(1.5)
  chk(pg.locator('.wksec.am').count()==1 and 'Rowing machine Zone 2' in pg.locator('.wkrows.wkam').inner_text(),"workout page: morning section lists rowing")
  chips=pg.locator('.amchip').count();chk(chips>=7,f"morning chips on tagged exercises ({chips})")
  pg.locator('.wksec.am').scroll_into_view_if_needed();pg.screenshot(path='shots/ampm_banner.png');kot=pg.locator('.excard').first
  chk(kot.locator('.amchip').count()==0,"KOT warm-up not tagged for morning")
  # pretend the first two exercises were done this morning
  for i in (0,1):
   pg.evaluate(f"()=>document.querySelectorAll('.excard')[{i}].querySelectorAll('[data-f=done]').forEach(c=>{{if(!c.checked){{c.checked=true;c.dispatchEvent(new Event('change',{{bubbles:true}}))}}}})");time.sleep(.3)
  pg.locator('[data-wkstart]').first.click();time.sleep(1.5)
  lab=pg.locator('.wkstep').inner_text()+' '+pg.locator('.excard.wkcur h4').first.inner_text();print("DBG",repr(lab));chk('Exercise 3 of' in lab and 'chin' in lab.lower(),"workout opens on the first exercise not done: "+lab.replace(chr(10),' '))
  for c in pg.locator('.excard.wkcur [data-f="done"]').all():c.evaluate("c=>{c.checked=true;c.dispatchEvent(new Event('change',{bubbles:true}))}");time.sleep(.15)
  time.sleep(.3);chk(pg.locator('#wktoast.on').count()==1 and 'Next' in pg.locator('#wktoast').inner_text(),"toast: "+pg.locator('#wktoast').inner_text())
  time.sleep(2)
  lab=pg.locator('.wkstep').inner_text()+' '+pg.locator('.excard.wkcur h4').first.inner_text();chk('Exercise 4 of' in lab and 'seated cable row' in lab.lower(),"moved to the next exercise on its own: "+lab.replace(chr(10),' '))
  # unchecking cancels; finishing part 1, then part 2
  pg.on('dialog',lambda d:d.accept())
  pg.evaluate("F2C_wkFinish()");time.sleep(1.5);pg.evaluate("document.getElementById('wksum')&&document.getElementById('wksum').classList.remove('on')")
  part=pg.locator('[data-wkpart]')
  chk(part.count()==1 and 'part 2' in part.inner_text().lower(),"after Finish with work left: Start part 2 button")
  sec1=pg.evaluate("F2C_T.rec().wk[Object.keys(F2C_T.rec().wk).find(k=>k.endsWith('|Wed'))].sec")
  pg.clock.run_for(60000);part.click();time.sleep(1.5)
  chk(pg.evaluate("!!F2C_wkActive()") and pg.locator('.wkbar2 .wktime').count()==1,"part 2 running with the timer")
  lab=pg.locator('.wkstep').inner_text()+' '+pg.locator('.excard.wkcur h4').first.inner_text();chk('seated cable row' in lab.lower(),"part 2 opens on the first exercise left: "+lab.replace(chr(10),' '))
  pg.clock.run_for(120000);pg.evaluate("F2C_wkFinish()");time.sleep(1)
  s=pg.evaluate("F2C_T.rec().wk[Object.keys(F2C_T.rec().wk).find(k=>k.endsWith('|Wed'))]")
  chk(len(s.get('parts',[]))==1 and s['sec']>=sec1+100,f"time adds across parts ({sec1} s then {s['sec']} s)")
  chk(not errs,"no page errors "+str(errs[:2]))
  pg.screenshot(path='shots/ampm.png')

finally:
 srv.terminate();print(f"{ok} passed, {bad} failed")
