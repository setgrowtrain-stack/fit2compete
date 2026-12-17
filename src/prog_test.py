# v2.58.2 progression sets the starting weight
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
  pg.evaluate("(()=>{const p='w'+F2C_T.ui.week+'|'+F2C_T.ui.day+'|',L=F2C_T.LOG();Object.keys(L).filter(k=>k.startsWith(p)&&/row/.test(k)).forEach(k=>delete L[k]);window._pg=F2C_progOf;window.F2C_progOf=s=>/row/.test(s)?{status:'increase',next:135,cur:130}:null})()")
  pg.locator('.jfrow',has_text="cable row").first.click();time.sleep(1)
  ph=pg.locator('#jfHost .jfset').nth(0).locator('[data-f=wt]').get_attribute('placeholder');print('   ',ph)
  chk(ph=='135',"increase: starting weight is the next weight (135)")
  r=pg.locator('#jfHost .jfset').nth(0);r.locator('[data-f=wt]').fill('140');r.locator('[data-f=reps]').fill('10');pg.locator('#jfHost .jfhead h3').click();time.sleep(0.8)
  chk(pg.locator('#jfHost .jfset').nth(1).locator('[data-f=wt]').get_attribute('placeholder')=='140',"later sets follow what you did today")
  chk(not errs,"no page errors "+str(errs[:2]))
finally:
 srv.terminate();print(f"{ok} passed, {bad} failed")
