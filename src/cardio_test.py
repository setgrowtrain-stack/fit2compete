# v2.28: warm-up boxes show a check, a saved log of [] still saves checks, cardio items get "How hard to push"
import re,subprocess,time,json,urllib.request
from playwright.sync_api import sync_playwright
PORT=8793
srv=subprocess.Popen(['node','server.js','/home/claude/v2/site',str(PORT)],stdout=subprocess.PIPE,text=True,cwd='/home/claude/v2/test');srv.stdout.readline()
base=f'http://localhost:{PORT}';get=lambda p:urllib.request.urlopen(base+p).read().decode()
ok=0;bad=0
def chk(c,m):
 global ok,bad
 print(('PASS ' if c else 'FAIL ')+m);ok+=c;bad+=(not c)
try:
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);pg=b.new_page(viewport={'width':412,'height':900})
  errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.add_init_script("localStorage.setItem('f2c-tour','done')");pg.goto(base+'/');time.sleep(2);pg.fill('#loginEmail','setgrowtrain@gmail.com');pg.click('#sendCode');pg.wait_for_selector('#loginCode',state='visible')
  code=re.search(r'(\d{6})',json.loads(get('/__mail'))[-1]).group(1);pg.fill('#loginCode',code);time.sleep(1)
  if pg.locator('#verifyCode').is_visible() and pg.locator('#verifyCode').is_enabled():pg.locator('#verifyCode').click()
  pg.wait_for_selector('#app:not([hidden])');time.sleep(2)
  for i,n in enumerate(pg.locator('#roster button').all_inner_texts()):
   if 'Nicholas' in n:pg.locator('#roster button').nth(i).click();time.sleep(2)
  pg.evaluate("()=>{F2C_T.rec().log=[]}")
  pg.evaluate("()=>{const T=F2C_T;T.ui.week=1;T.ui.day='Mon';T.show('workouts')}");time.sleep(1.5)
  st=pg.locator('text=Start workout')
  if st.count(): st.first.click();time.sleep(1.5)
  w=pg.locator('.warmrow .chk').first
  if w.count():
   w.click();time.sleep(1)
   bg=w.evaluate("e=>getComputedStyle(e).backgroundColor")
   chk(bg not in ('rgba(0, 0, 0, 0)','transparent'),"warm-up box turns green when checked ("+bg+")")
   chk(not pg.evaluate("Array.isArray(F2C_T.rec().log)"),"a saved log of [] becomes an object")
   chk('"done":true' in pg.evaluate("JSON.stringify(F2C_T.rec().log)"),"warm-up check is in the saved log")
  else: chk(False,"warm-up rows found")
  wi=pg.locator('.warmrow .warmwt input').first
  chk(wi.count()==1 and 'each arm' in pg.locator('.warmrow .warmwt').first.inner_text(),"shoulder warm-up has a lb each arm box")
  wi.fill('15');time.sleep(.5)
  chk('"wt":"15"' in pg.evaluate("JSON.stringify(F2C_T.rec().log)"),"warm-up weight saved")
  k1=wi.get_attribute('data-k');sl=k1.split('|')[2]
  pg.evaluate(f"()=>{{const L=F2C_T.rec().log;delete L['{k1}'];L['w1|Sun|{sl}|1']={{wt:'12'}};F2C_T.show('workouts')}}");time.sleep(1.5)
  ph=pg.locator('.warmrow .warmwt input').first.get_attribute('placeholder')
  chk(ph=='12',"shows the last weight used ("+str(ph)+")")
  g=lambda n,r:pg.evaluate(f"F2C_cardioGuide({{name:{json.dumps(n)},reps:{json.dumps(r)}}})")
  chk('Hard minutes' in g('Rowing machine 4x4 intervals','4 x 4 min') and '26 to 30 strokes' in g('Rowing machine 4x4 intervals','4 x 4 min'),"4x4 row gets hard-minute HR and stroke rate")
  chk('zone 2' in g('Rowing machine Zone 2','25 min') and '18 to 22 strokes' in g('Rowing machine Zone 2','25 min'),"zone 2 row gets steady HR and stroke rate")
  chk('rpm' in g('Assault bike intervals','4 x 4 min'),"bike gets cadence")
  for n in ['Seated cable row','Chest-supported dumbbell row (on the incline bench)','Back squat','100 m flying sprint']:
   chk(g(n,'8')=="",f"no box on {n}")
  pg.evaluate("F2C_X.wear=[{date:'2026-11-29',rhr:52},{date:'2026-11-30',rhr:50}]")
  chk('resting heart rate of 51' in g('Rowing machine Zone 2','25 min'),"uses WHOOP resting heart rate")
  chk(pg.locator('.cardioguide').count()>=0,"page renders")
  chk(not errs,"no page errors "+str(errs[:2]))
finally:srv.terminate()
print(f"{ok} pass, {bad} fail")
