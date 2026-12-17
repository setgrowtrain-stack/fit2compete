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
  A=json.load(open('/home/claude/data/nich_new.json'))
  for x in A:
   if not x['plan']:print(x['name'],'no plan');continue
   r=pg.evaluate("([p,a])=>{const c=F2C_planCheck(p,{a});return {lvl:c.level,iss:c.issues.map(i=>i.lvl+': '+i.text),mm:c.minutes,cap:c.cap,tot:Object.fromEntries(Object.entries(c.grid).map(([k,v])=>[k,Math.round(v.tot*10)/10])),mins:c.mins}}",[x['plan'],x['a']])
   print('\n=====',x['name'],x['a'].get('age'),x['a'].get('dob'),'|',str(x['a'].get('goal') or x['a'].get('goals') or x['a'].get('bodyGoal'))[:80])
   print(' minutes',r['mm'],'cap',r['cap'],'glutes',r['tot'].get('glutes'));[print('  ',i) for i in r['iss']]
   un=pg.evaluate("p=>{const out=[];(p.days||[]).forEach(d=>(d.exercises||[]).forEach(e=>{const it=window.F2C_warmItems?F2C_warmItems(e):null;(it&&it.length?it.map(m=>m.name):[e.name]).forEach(n=>{if(!Object.keys(F2C_musclesOf(n)).length)out.push(d.day+': '+n)})}));return out}",x['plan'])
   print(' unmapped:',un)
finally:
 srv.terminate()
