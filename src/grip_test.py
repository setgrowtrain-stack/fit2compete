# v2.57 grip chooser
import re,subprocess,time,json,urllib.request
from playwright.sync_api import sync_playwright
PORT=8846
srv=subprocess.Popen(['node','server.js','/home/claude/v2/site',str(PORT)],stdout=subprocess.PIPE,text=True);srv.stdout.readline()
base=f'http://localhost:{PORT}';get=lambda p:urllib.request.urlopen(base+p).read().decode()
ok=0;bad=0
def chk(c,m):
 global ok,bad
 print(('PASS ' if c else 'FAIL ')+m);ok+=bool(c);bad+=(not c)
try:
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);pg=b.new_page(viewport={'width':390,'height':780})
  errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.clock.install(time=1796140800+8*86400)  # Tue 10 am
  pg.add_init_script("localStorage.setItem('f2c-tour','done')");pg.goto(base+'/');time.sleep(2);pg.fill('#loginEmail','setgrowtrain@gmail.com');pg.click('#sendCode');pg.wait_for_selector('#loginCode',state='visible')
  code=re.search(r'(\d{6})',json.loads(get('/__mail'))[-1]).group(1);pg.fill('#loginCode',code);time.sleep(1)
  if pg.locator('#verifyCode').is_visible() and pg.locator('#verifyCode').is_enabled():pg.locator('#verifyCode').click()
  pg.wait_for_selector('#app:not([hidden])');time.sleep(2)
  for i,n in enumerate(pg.locator('#roster button').all_inner_texts()):
   if 'Nicholas' in n:pg.locator('#roster button').nth(i).click();time.sleep(2)
  pg.evaluate("F2C_T.show('workouts')");time.sleep(2)
  print('  day',pg.evaluate("F2C_T.ui.day"))
  pg.evaluate("(()=>{delete F2C_T.rec().stairSteps;delete F2C_T.rec().stairRise;const W='w'+F2C_T.ui.week+'|'+F2C_T.ui.day+'|',L=F2C_T.LOG();Object.keys(L).filter(k=>k.startsWith(W+'kot-knee')).forEach(k=>delete L[k]);F2C_T.show('workouts')})()");time.sleep(1)
  pg.locator('.jfrow',has_text="chin-up").first.click();time.sleep(1)
  chk(pg.locator('#jfHost .jfgr [data-jfgr=under].on').count()==1,"close-grip chin-up shows Underhand picked")
  pg.locator('#jfHost [data-jfgo="-1"]').last.click();time.sleep(0.6)
  print('   ',pg.locator('#jfHost .jfhead h3').inner_text())
  pg.locator('#jfHost [data-jfback]').click();time.sleep(0.6)
  pg.evaluate("(()=>{const p='w'+F2C_T.ui.week+'|'+F2C_T.ui.day+'|',L=F2C_T.LOG();Object.keys(L).filter(k=>k.startsWith(p)&&/row/.test(k)).forEach(k=>delete L[k]);delete F2C_T.rec().exGrip})()")
  pg.locator('.jfrow',has_text="cable row").first.click();time.sleep(1)
  chk(pg.locator('#jfHost .jfgr button').count()==4,"cable row has the grip chooser")
  pg.locator('#jfHost [data-jfgr=neutral]').click();time.sleep(0.4)
  chk(pg.locator('#jfHost [data-jfgr=neutral].on').count()==1 and 'Neutral' in pg.locator('#jfHost .jfmhow').first.inner_text(),"neutral picked with its cue")
  r=pg.locator('#jfHost .jfset').nth(0);r.locator('[data-f=wt]').fill('120');r.locator('[data-f=reps]').fill('12');pg.locator('#jfHost .jfhead h3').click();time.sleep(0.8)
  v=pg.evaluate("(()=>{const L=F2C_T.LOG();const p='w'+F2C_T.ui.week+'|'+F2C_T.ui.day+'|';const k=Object.keys(L).find(k=>k.startsWith(p)&&/row/.test(k)&&L[k].wt==='120');return k?L[k]:null})()")
  chk(v and v.get('g')=='neutral' and v.get('done'),"set saved with grip: "+str(v))
  pg.screenshot(path='shots/grip.png')
  pg.locator('#jfHost [data-jfback]').click();time.sleep(0.6)
  chk('neutral grip' in pg.locator('.jfrow',has_text="cable row").first.inner_text(),"list row shows the grip")
  chk(pg.locator('.jfrow',has_text="lateral raise").first.count()==1,"ok")
  chk(not errs,"no page errors "+str(errs[:2]))
finally:
 srv.terminate();print(f"{ok} passed, {bad} failed")
