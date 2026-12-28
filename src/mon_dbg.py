# v2.55 set timer for timed work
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
  pg.clock.install(time=1796140800+20*86400)  # Tue 10 am
  pg.add_init_script("localStorage.setItem('f2c-tour','done')");pg.goto(base+'/');time.sleep(2);pg.fill('#loginEmail','setgrowtrain@gmail.com');pg.click('#sendCode');pg.wait_for_selector('#loginCode',state='visible')
  code=re.search(r'(\d{6})',json.loads(get('/__mail'))[-1]).group(1);pg.fill('#loginCode',code);time.sleep(1)
  if pg.locator('#verifyCode').is_visible() and pg.locator('#verifyCode').is_enabled():pg.locator('#verifyCode').click()
  pg.wait_for_selector('#app:not([hidden])');time.sleep(2)
  for i,n in enumerate(pg.locator('#roster button').all_inner_texts()):
   if 'Nicholas' in n:pg.locator('#roster button').nth(i).click();time.sleep(2)
  pg.evaluate("F2C_T.show('workouts')");time.sleep(2)
  print('  day',pg.evaluate("F2C_T.ui.day"))
  pg.evaluate("(()=>{delete F2C_T.rec().stairSteps;delete F2C_T.rec().stairRise;const W='w'+F2C_T.ui.week+'|'+F2C_T.ui.day+'|',L=F2C_T.LOG();Object.keys(L).filter(k=>k.startsWith(W+'kot-knee')).forEach(k=>delete L[k]);F2C_T.show('workouts')})()");time.sleep(1)
  import json
  D=json.load(open('/home/claude/data/nich_new3.json'))[0]['plan']['days']
  pg.evaluate("D=>{const r=F2C_T.rec();r.plan.days=D;F2C_T.show('workouts')}",D);time.sleep(2)
  print('day',pg.evaluate("F2C_T.ui.day"))
  print(pg.evaluate("[...document.querySelectorAll('.jfrow')].map(x=>x.innerText.replace(/\\n/g,' | ').slice(0,70))"))
  print('sections',pg.evaluate("[...document.querySelectorAll('.jfsec,.jfsechd,[data-jffold]')].map(x=>x.innerText.slice(0,60))"))
  secs=lambda:pg.evaluate("[...document.querySelectorAll('.jfsec')].map(s=>s.dataset.jfsec+': '+[...s.querySelectorAll('.jfrow b')].map(b=>b.innerText.slice(0,22)).join(' / '))")
  print('S1',secs())
  pg.locator('.jfrow',has_text='Low-to-high').locator('[data-jfsplit]').click();time.sleep(1.5)
  print('S2',secs())
  print('screen open?',pg.locator('#jfHost .jfx').count())
  pg.locator('.jfrow',has_text='Hammer').locator('[data-jfsplit]').click();time.sleep(1.5)
  print('S3',secs())
  pg.screenshot(path='shots/mon.png')
finally:
 srv.terminate()
