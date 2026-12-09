# v2.47: separate workout card
import re,subprocess,time,json,urllib.request
from playwright.sync_api import sync_playwright
PORT=8824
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
  pg.evaluate("F2C_T.show('today')");time.sleep(2)
  q=pg.locator('.otcard');chk(q.count()==1 and 'separate workout' in q.inner_text().lower(),"Today asks: Did you already do a separate workout?")
  chk(pg.evaluate("(()=>{const a=document.querySelector('.otcard'),b=document.querySelector('.bgcard');return !!a&&!!b&&(a.compareDocumentPosition(b)&4)>0})()"),"question sits above the other cards")
  w0=pg.evaluate("F2C_stats(F2C_T.rec()).workouts")
  pg.locator('[data-otyes]').click();time.sleep(.5)
  pg.fill('#otwhat','Gym class: basketball, push-ups and sit-ups');pg.fill('#otmin','45')
  pg.locator('[data-otrpe="6"]').click();time.sleep(.3)
  chk(pg.input_value('#otwhat').startswith('Gym class'),"typed text kept after tapping effort")
  pg.locator('[data-otrep="1"]').click();time.sleep(.3);pg.screenshot(path='shots/other_form.png')
  pg.locator('[data-otsave]').click();time.sleep(.8)
  d=pg.locator('.otcard.done');chk(d.count()==1 and 'Gym class' in d.inner_text() and '45 min' in d.inner_text(),"logged card shows: "+d.inner_text().replace(chr(10),' / '))
  chk(pg.evaluate("F2C_stats(F2C_T.rec()).workouts")==w0+1,"counts as a workout for badges and the family board")
  day=pg.evaluate("['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][new Date().getDay()]")
  pg.evaluate(f"()=>{{F2C_T.ui.week=F2C_T.currentWeek();F2C_T.ui.day='{day}';F2C_T.show('workouts')}}");time.sleep(1.5)
  c=pg.locator('.trkcard');chk(c.count()==1 and 'outside the app' in c.inner_text().lower() and 'Gym class' in c.inner_text(),"Workouts page shows it in place of today's plan")
  pg.screenshot(path='shots/other_wk.png')
  pg.evaluate("F2C_T.show('today')");time.sleep(1)
  pg.on('dialog',lambda d:d.accept())
  pg.locator('[data-otdel]').click();time.sleep(.6)
  chk(pg.evaluate("F2C_stats(F2C_T.rec()).workouts")==w0 and pg.locator('.otcard.done').count()==0,"Remove takes it back out")
  pg.locator('[data-otno]').click();time.sleep(.5)
  chk(pg.locator('.otcard').count()==0,"No hides the question for today")
  chk(not errs,"no page errors "+str(errs[:2]))
finally:
 srv.terminate();print(f"{ok} passed, {bad} failed")
