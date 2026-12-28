# v2.55 set timer for timed work
import re,subprocess,time,json,urllib.request
from playwright.sync_api import sync_playwright
PORT=8852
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
  r=pg.evaluate("""()=>Object.fromEntries(['Hammer curl','Incline curl','Lateral raise','Rope hammer curl','Cable lateral raise','Single-arm lateral raise','Barbell curl','Dumbbell bench press','Rear-delt fly'].map(n=>[n,F2C_per({name:n,reps:'3x10'}).hand]))""")
  print(r)
  chk(r['Hammer curl'] and r['Incline curl'] and r['Lateral raise'] and r['Rear-delt fly'],'dumbbell moves are per hand')
  chk(not r['Rope hammer curl'] and not r['Cable lateral raise'] and not r['Single-arm lateral raise'] and not r['Barbell curl'],'cable, one-arm and barbell are not')
  chk(not errs,'no page errors')
finally:
 srv.terminate();print('ok',ok,'bad',bad)
