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
  pg.clock.install(time=1796140800+7*86400)  # Tue 10 am
  pg.add_init_script("localStorage.setItem('f2c-tour','done')");pg.goto(base+'/');time.sleep(2);pg.fill('#loginEmail','setgrowtrain@gmail.com');pg.click('#sendCode');pg.wait_for_selector('#loginCode',state='visible')
  code=re.search(r'(\d{6})',json.loads(get('/__mail'))[-1]).group(1);pg.fill('#loginCode',code);time.sleep(1)
  if pg.locator('#verifyCode').is_visible() and pg.locator('#verifyCode').is_enabled():pg.locator('#verifyCode').click()
  pg.wait_for_selector('#app:not([hidden])');time.sleep(2)
  for i,n in enumerate(pg.locator('#roster button').all_inner_texts()):
   if 'Nicholas' in n:pg.locator('#roster button').nth(i).click();time.sleep(2)
  pg.evaluate("F2C_T.show('workouts')");time.sleep(2)
  print('  day',pg.evaluate("F2C_T.ui.day"))
  pg.evaluate("(()=>{delete F2C_T.rec().stairSteps;delete F2C_T.rec().stairRise;const W='w'+F2C_T.ui.week+'|'+F2C_T.ui.day+'|',L=F2C_T.LOG();Object.keys(L).filter(k=>k.startsWith(W+'kot-knee')).forEach(k=>delete L[k]);F2C_T.show('workouts')})()");time.sleep(1)
  pg.locator('.jfrow',has_text="Backward walk").first.click();time.sleep(1)
  chk(pg.locator('#jfHost [data-jftmgo]').count()==1,"backward walk screen has a Start timer button")
  pg.locator('#jfHost .jfset').nth(0).locator('[data-f=min]').fill('');
  pg.locator('#jfHost [data-jftmgo]').click();time.sleep(0.5)
  chk(pg.locator('#jfHost [data-jftmstop]').count()==1,"timer running with Stop & log")
  pg.clock.fast_forward(4000);time.sleep(0.5)
  print('   ',pg.locator('#jfHost [data-jftm]').inner_text().replace('\n',' | '))
  pg.clock.fast_forward(299000);time.sleep(0.6)
  t=pg.locator('#jfHost [data-jftm]').inner_text();print('   ',t.replace('\n',' | '))
  chk('Time' in t or '+' in t or 'elapsed' in t,"timer reaches the target")
  pg.screenshot(path='shots/timer.png')
  pg.locator('#jfHost [data-jftmstop]').click();time.sleep(0.8)
  v=pg.evaluate("(()=>{const L=F2C_T.LOG(),k='w'+F2C_T.ui.week+'|'+F2C_T.ui.day+'|';const x=Object.keys(L).filter(z=>z.startsWith(k+'kot-knee')).map(z=>L[z]);return x})()")
  print('   ',v)
  chk(any(x.get('min') in ('5','5.0','5.1') and x.get('done') for x in v),"stop logs about 5 min and marks the set done")
  chk(pg.locator('#jfHost .jflog').inner_text().strip()=='Log set 2',"moves on to set 2")
  chk(pg.locator('#jfHost [data-jftmlbl]').inner_text().startswith('Set 2'),"timer ready for set 2")
  chk(not errs,"no page errors "+str(errs[:2]))
finally:
 srv.terminate();print(f"{ok} passed, {bad} failed")
