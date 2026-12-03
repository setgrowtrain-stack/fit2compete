# v2.30.2: backward walk minutes and timer, bodyweight placeholder, calf raise wording
import re,subprocess,time,json,urllib.request
from playwright.sync_api import sync_playwright
PORT=8799
srv=subprocess.Popen(['node','server.js','/home/claude/v2/site',str(PORT)],stdout=subprocess.PIPE,text=True);srv.stdout.readline()
base=f'http://localhost:{PORT}';get=lambda p:urllib.request.urlopen(base+p).read().decode()
ok=0;bad=0
def chk(c,m):
 global ok,bad
 print(('PASS ' if c else 'FAIL ')+m);ok+=bool(c);bad+=(not c)
try:
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);pg=b.new_page(viewport={'width':420,'height':900});pg.clock.install(time=1796140800)
  errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.add_init_script("localStorage.setItem('f2c-wkcards','1');localStorage.setItem('f2c-tour','done')");pg.goto(base+'/');time.sleep(2);pg.fill('#loginEmail','setgrowtrain@gmail.com');pg.click('#sendCode');pg.wait_for_selector('#loginCode',state='visible')
  code=re.search(r'(\d{6})',json.loads(get('/__mail'))[-1]).group(1);pg.fill('#loginCode',code);time.sleep(1)
  if pg.locator('#verifyCode').is_visible() and pg.locator('#verifyCode').is_enabled():pg.locator('#verifyCode').click()
  pg.wait_for_selector('#app:not([hidden])');time.sleep(2)
  for i,n in enumerate(pg.locator('#roster button').all_inner_texts()):
   if 'Nicholas' in n:pg.locator('#roster button').nth(i).click();time.sleep(2)
  found=None
  for d in ['Tue','Thu','Mon','Wed','Fri','Sat','Sun']:
   pg.evaluate(f"()=>{{F2C_T.ui.week=1;F2C_T.ui.day='{d}';F2C_T.show('workouts')}}");time.sleep(.8)
   if pg.locator('.warmrow',has_text='Backward walk').count():found=d;break
  chk(found,f"found the knee warm-up ({found})")
  bw=pg.locator('.warmrow',has_text='Backward walk').first
  chk(bw.locator('input[data-f="min"]').count()>=1 and bw.locator('input[data-f="wt"]').count()==0,"backward walk has minute boxes, no weight")
  chk('stairs' in bw.inner_text(),"stairs instructions shown")
  t=bw.locator('[data-bwt]');t.click();time.sleep(2.2)
  chk('Stop' in t.inner_text() and '0:0' in t.inner_text(),"timer runs: "+t.inner_text())
  t.click();time.sleep(.6)
  bw=pg.locator('.warmrow',has_text='Backward walk').first
  v=bw.locator('input[data-f="min"]').first.input_value();k=bw.locator('input[data-f="min"]').first.get_attribute('data-k')
  L=pg.evaluate(f"F2C_T.LOG()['{k}']")
  chk(v=='0.5' and L and L.get('min')=='0.5' and L.get('done') is True,f"Stop fills minutes and checks the round ({v}, {L})")
  bw.locator('input[data-f="min"]').first.fill('5');time.sleep(.4)
  chk(pg.evaluate(f"F2C_T.LOG()['{k}'].min")=='5',"typed 5 minutes saved")
  # stairs: 14 steps, 15 trips in each of 2 rounds = 840 steps
  bw=pg.locator('.warmrow',has_text='Backward walk').first
  bw.locator('[data-stairs]').fill('14');tr=bw.locator('input[data-f="trips"]')
  chk(tr.count()>=2,"each round has a trips box")
  tr.nth(0).fill('15');tr.nth(1).fill('15');time.sleep(.5)
  tot=bw.locator('[data-stairtot]').inner_text();print('   ',tot)
  chk('840 steps' in tot and pg.evaluate("F2C_T.rec().stairSteps")==14,"30 trips x 14 steps x 2 = 840 steps, stair count saved")
  pg.evaluate("()=>{F2C_T.show('today');F2C_T.show('workouts')}");time.sleep(.8)
  chk('840 steps' in pg.locator('.warmrow',has_text='Backward walk').first.inner_text(),"total still there after leaving and coming back")
  pg.locator('.warmrow',has_text='Backward walk').first.locator('[data-bwmode]').click();time.sleep(.8)
  bw=pg.locator('.warmrow',has_text='Backward walk').first
  chk('Feet' in bw.locator('.wrlbl').all_inner_texts() and bw.locator('input[data-f="ft"]').count()>=2,"sled mode: a Feet row per round")
  f=bw.locator('input[data-f="ft"]').first;f.fill('60');time.sleep(.4);k=f.get_attribute('data-k')
  chk(pg.evaluate(f"F2C_T.LOG()['{k}'].ft")=='60',"sled feet saved")
  pg.locator('.warmrow',has_text='Backward walk').first.locator('[data-bwmode]').click();time.sleep(.8)
  chk(pg.locator('.warmrow',has_text='Backward walk').first.locator('input[data-f="trips"]').count()>=2,"back to stairs")
  bw=pg.locator('.warmrow',has_text='Backward walk').first
  cf=pg.locator('.warmrow',has_text='Calf raise').first
  chk('hold 2 seconds at the bottom' in cf.inner_text(),"calf raise says the pause is at the bottom")
  chk(cf.locator('input[data-f="wt"]').first.get_attribute('placeholder') in ('BW',) ,"blank weight means bodyweight (placeholder BW)")
  bw.screenshot(path='shots/bw.png')
  chk(not errs,"no page errors "+str(errs[:2]))
finally:
 srv.kill()
print(f"{ok} pass, {bad} fail")
