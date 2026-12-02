# v2.30.6: the 3D body counts each Knees Over Toes move (Nicholas's Dec 1 log)
import re,subprocess,time,json,urllib.request
from playwright.sync_api import sync_playwright
PORT=8803
srv=subprocess.Popen(['node','server.js','/home/claude/v2/site',str(PORT)],stdout=subprocess.PIPE,text=True);srv.stdout.readline()
base=f'http://localhost:{PORT}';get=lambda p:urllib.request.urlopen(base+p).read().decode()
ok=0;bad=0
def chk(c,m):
 global ok,bad
 print(('PASS ' if c else 'FAIL ')+m);ok+=bool(c);bad+=(not c)
LOG={"w1|Tue|kot-knee-warm-up-backward-walk-tibialis-|1":{"done":True,"min":"5","trips":"15"},"w1|Tue|kot-knee-warm-up-backward-walk-tibialis-|2":{"min":"5","done":True,"trips":"15"},
 "w1|Tue|kot-knee-warm-up-backward-walk-tibialis-|5":{"wt":"45","done":True},"w1|Tue|kot-knee-warm-up-backward-walk-tibialis-|6":{"wt":"45","done":True},
 "w1|Tue|kot-knee-warm-up-backward-walk-tibialis-|3":{"done":True},"w1|Tue|kot-knee-warm-up-backward-walk-tibialis-|7":{"done":True},"w1|Tue|kot-knee-warm-up-backward-walk-tibialis-|8":{"done":True},
 "w1|Tue|barbell-romanian-deadlift|1":{"wt":"135","reps":"10","done":True},"w1|Tue|barbell-romanian-deadlift|2":{"wt":"135","reps":"10","done":True}}
try:
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);ctx=b.new_context(viewport={'width':412,'height':900},timezone_id='America/Chicago');pg=ctx.new_page()
  pg.clock.install(time=1796176800)  # Dec 1 2026 7:20 PM Central
  errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.add_init_script("localStorage.setItem('f2c-tour','done');localStorage.setItem('f2c-wkcards','1')");pg.goto(base+'/');time.sleep(2);pg.fill('#loginEmail','setgrowtrain@gmail.com');pg.click('#sendCode');pg.wait_for_selector('#loginCode',state='visible')
  code=re.search(r'(\d{6})',json.loads(get('/__mail'))[-1]).group(1);pg.fill('#loginCode',code);time.sleep(1)
  if pg.locator('#verifyCode').is_visible() and pg.locator('#verifyCode').is_enabled():pg.locator('#verifyCode').click()
  pg.wait_for_selector('#app:not([hidden])');time.sleep(2)
  for i,n in enumerate(pg.locator('#roster button').all_inner_texts()):
   if 'Nicholas' in n:pg.locator('#roster button').nth(i).click();time.sleep(2)
  ok_plan=pg.evaluate("()=>{const r=F2C_T.rec();return F2C_T.weekDate(1)}");print('   week 1 starts',ok_plan)
  pg.evaluate("L=>{const r=F2C_T.rec();r.log=Object.assign({},L);F2C_T.touch()}",LOG)
  print(pg.evaluate("[1,2,3,5,6,7,8].map(k=>k+':'+F2C_warmMove('KOT knee warm-up: backward walk, tibialis raise, calf raise, ATG split squat, back extension',2,k))"))
  print(pg.evaluate("Object.keys(F2C_T.rec().log).length"), pg.evaluate("F2C_T.rec().plan.days.find(d=>/Tue/.test(d.day)).exercises[0].name"))
  V=pg.evaluate("F2C_volume('day')");print('   sets:',{k:v for k,v in V['sets'].items() if v})
  chk(V['sets']['calves']>=2,"calf raises count for calves")
  chk(V['sets']['quads']>=4,"backward walk and split squat count for quads")
  chk(V['sets']['hamstrings']>=2 and V['sets']['glutes']>=2,"RDL still counts for hamstrings and glutes")
  chk(V['vol']['calves']>0 and V['vol']['quads']>0,"calves and quads light up")
  # a new entry saves the move name
  pg.evaluate("()=>{F2C_T.ui.week=1;F2C_T.ui.day='Tue';F2C_T.show('workouts')}");time.sleep(1.2)
  cf=pg.locator('.warmrow',has_text='Calf raise').first;cf.locator('input[data-f="reps"]').first.fill('20');time.sleep(.4)
  k=cf.locator('input[data-f="reps"]').first.get_attribute('data-k')
  chk(pg.evaluate(f"F2C_T.LOG()['{k}'].mv")=='Calf raise on a step or slant',"each warm-up entry saves which move it was")
  chk(not errs,"no page errors "+str(errs[:2]))
finally:
 srv.kill()
print(f"{ok} pass, {bad} fail")
