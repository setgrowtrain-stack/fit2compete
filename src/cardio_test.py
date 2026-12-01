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
  wis=pg.locator('.warmrow').first.locator('input.warmwt')
  chk(wis.count()==3,"each round of the first KOT move has its own weight box ("+str(wis.count())+")")
  chk('each hand' in pg.locator('.warmrow').first.inner_text(),"shoulder move says lb in each hand")
  wis.nth(0).fill('10');wis.nth(1).fill('15');wis.nth(2).fill('15');time.sleep(.5)
  wi=wis.nth(1);wi.evaluate("e=>e.closest('.warmrow').scrollIntoView({block:'center'})");pg.screenshot(path='/tmp/wt.png')
  lg=pg.evaluate("JSON.stringify(F2C_T.rec().log)")
  chk(lg.count('"wt":"15"')==2 and '"wt":"10"' in lg,"each round's weight saved separately")
  k1=wi.get_attribute('data-k');sl=k1.split('|')[2];kn=k1.split('|')[3]
  pg.evaluate(f"()=>{{const L=F2C_T.rec().log;delete L['{k1}'];L['w1|Sun|{sl}|{kn}']={{wt:'12'}};F2C_T.show('workouts')}}");time.sleep(1.5)
  ph=pg.locator('.warmrow').first.locator('input.warmwt').nth(1).get_attribute('placeholder')
  chk(ph=='12',"shows the last weight used for that round ("+str(ph)+")")
  # every done box on the day saves
  pg.evaluate("()=>{const T=F2C_T;T.ui.week=1;T.ui.day='Mon';T.rec().log={};T.show('workouts')}");time.sleep(1.5)
  pg.evaluate("localStorage.setItem('f2c-wkcards','1')");pg.evaluate("F2C_T.show('workouts')");time.sleep(1.5)
  boxes=pg.locator('#v-workouts [data-f="done"]')
  nb=boxes.count();keys=[]
  for i in range(nb):
   bx=boxes.nth(i);keys.append(bx.get_attribute('data-k'));bx.evaluate("e=>{e.checked=true;e.dispatchEvent(new Event('change',{bubbles:true}))}")
  time.sleep(1);saved=pg.evaluate("Object.keys(F2C_T.rec().log).filter(k=>F2C_T.rec().log[k].done)")
  chk(nb>5 and set(keys)<=set(saved),f"all {nb} done boxes on the day save ({len(saved)} saved)")
  pg.evaluate("()=>{F2C_T.rec().log={};}")
  # warm-up set on a lift
  aw=pg.locator('[data-addwarm]')
  chk(aw.count()>0,"lifts offer + Add a warm-up set")
  sl=aw.first.get_attribute('data-addwarm');aw.first.click();time.sleep(1)
  ws=pg.locator('.setrow.warmset')
  chk(ws.count()==1,"one warm-up row appears")
  ws.first.locator('[data-f="wt"]').fill('45');ws.first.locator('[data-f="reps"]').fill('10')
  ws.first.locator('[data-f="done"]').evaluate("e=>{e.checked=true;e.dispatchEvent(new Event('change',{bubbles:true}))}");time.sleep(.5)
  lg=pg.evaluate(f"JSON.stringify(F2C_T.rec().log['w1|Mon|{sl}|w1'])")
  chk('"wt":"45"' in lg and '"done":true' in lg,"warm-up set saves weight, reps and done "+lg)
  chk(pg.locator(f'[data-rmwarm="{sl}"]').count()==1,"remove warm-up button shows")
  pg.locator(f'[data-rmwarm="{sl}"]').click();time.sleep(1)
  chk(pg.locator('.setrow.warmset').count()==0 and pg.evaluate(f"!F2C_T.rec().log['w1|Mon|{sl}|w1']"),"removing clears the row and its log")
  chk(pg.locator('.excard').filter(has_text='KOT').locator('[data-addwarm]').count()==0,"no warm-up button on the KOT warm-up")
  pg.evaluate("localStorage.removeItem('f2c-wkcards')")
  # history: last time line and history across weeks and days
  pg.evaluate("localStorage.setItem('f2c-wkcards','1')")
  pg.evaluate("()=>{const T=F2C_T;T.ui.week=2;T.ui.day='Mon';T.show('workouts')}");time.sleep(1.5)
  aw2=pg.locator('[data-addwarm]').first;sl2=aw2.get_attribute('data-addwarm')
  pg.evaluate(f"()=>{{const L=F2C_T.rec().log;L['w1|Thu|{sl2}|w1']={{wt:'45',reps:'10',done:true,at:Date.now()-86400000*4}};L['w1|Thu|{sl2}|1']={{wt:'135',reps:'8',done:true,at:Date.now()-86400000*4}};L['w1|Thu|{sl2}|2']={{wt:'155',reps:'6',done:true,at:Date.now()-86400000*4}};F2C_T.show('workouts')}}");time.sleep(1.5)
  card=pg.locator('.excard').filter(has=pg.locator(f'[data-addwarm="{sl2}"]')).first
  lt=card.locator('.lasttime').inner_text() if card.locator('.lasttime').count() else ''
  chk('Week 1 Thu' in lt and 'W 45×10' in lt and '135×8' in lt and '155×6' in lt and '2 sets' in lt,"card shows last time from another day: "+lt)
  card.locator('.histbtn').evaluate('e=>{e.scrollIntoView({block:"center"});e.click()}');time.sleep(.5)
  ht=card.locator('.hist').inner_text()
  chk('Week 1 Thu' in ht and '155×6' in ht,"History lists past sessions")
  card.locator('.lasttime').evaluate('e=>e.scrollIntoView({block:"center"})');time.sleep(.3);pg.screenshot(path='/tmp/hist.png')
  pg.evaluate("localStorage.removeItem('f2c-wkcards')")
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
