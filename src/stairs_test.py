# v2.53.7 stairs: step count, height, steps / climb / kcal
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
  chk(pg.locator('#jfHost [data-jfstair=n]').count()==1 and 'how many steps' in pg.locator('#jfHost [data-jfstairtot]').inner_text(),"asks how many steps the stairs have")
  pg.locator('#jfHost [data-jfstair=n]').fill('14');time.sleep(0.4)
  chk('28 steps' in pg.locator('#jfHost [data-jfstairtot]').inner_text() and pg.evaluate("F2C_T.rec().stairSteps")==14,"saves 14 steps; one trip = 28 steps")
  r=pg.locator('#jfHost .jfset').nth(0);r.locator('[data-f=min]').fill('5');r.locator('[data-f=trips]').fill('15');pg.locator('#jfHost .jfhead h3').click();time.sleep(0.8)
  t=pg.locator('#jfHost [data-jfstairtot]').inner_text();print('   ',t)
  chk('15 trips' in t and '420 steps' in t and '123 ft' in t and 'kcal' in t and '84 steps/min' in t,"15 trips x 14 x 2 = 420 steps, 123 ft climbed, kcal, steps/min")
  pg.locator('#jfHost [data-jfstair=rise]').fill('8');time.sleep(0.4)
  chk('140 ft' in pg.locator('#jfHost [data-jfstairtot]').inner_text(),"8 in steps: 140 ft climbed")
  chk(pg.locator('#jfHost .jflog').inner_text().strip()=='Log set 2',"button moves on to Log set 2: "+pg.locator('#jfHost .jflog').inner_text())
  pg.screenshot(path='shots/stairs.png')
  chk(not errs,"no page errors "+str(errs[:2]))
finally:
 srv.terminate();print(f"{ok} passed, {bad} failed")
