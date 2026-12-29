# v2.55 set timer for timed work
import re,subprocess,time,json,urllib.request
from playwright.sync_api import sync_playwright
PORT=8855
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
  for i,n in enumerate(pg.locator("#roster button").all_inner_texts()):
   if "Nicholas" in n:pg.locator("#roster button").nth(i).click();time.sleep(2)
  L=json.load(open('/home/claude/data/live_dec29.json'))['amw7jxsct43ruw']
  L=json.load(open('/home/claude/data/live_dec29.json'))['amw7jxsct43ruw']
  pg.evaluate("([P,V,PH])=>{const r=F2C_T.rec();r.plan.days=P;r.plan.volume=V;r.plan.phases=PH;r.plan.changes=(r.plan.changes||[]).concat([{x:Math.random()}]);F2C_T.show('workouts')}",[L['plan']['days'],L['plan'].get('volume'),L['plan'].get('phases')]);time.sleep(2)
  r=pg.evaluate("""()=>{const t=F2C_T,w=t.ui.week,out={};for(const d of t.rec().plan.days){const day=String(d.day).slice(0,3);
    const ex=d.exercises.map(x=>{const s=t.slug(x.name);return Object.assign({},x,{sets:t.setsFor(+x.sets||1,w)+F2C_extra(w,day,s)})});
    out[day]={min:F2C_dayMinutes({exercises:ex}),plan:F2C_dayMinutes(d),added:d.exercises.reduce((a,x)=>a+F2C_extra(w,day,t.slug(x.name)),0)}};return {w,out}}""")
  print(r)
  chk(all(v['min']<=60 or v['added']==0 for v in r['out'].values()),'no day goes over 60 min because of added sets')
  chk(not errs,'no page errors '+str(errs[:2]))
finally:
 srv.terminate();print('ok',ok,'bad',bad)
