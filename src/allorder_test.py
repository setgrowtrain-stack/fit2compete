# v2.55 set timer for timed work
import re,subprocess,time,json,urllib.request
from playwright.sync_api import sync_playwright
PORT=8854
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
  A=json.load(open('/home/claude/data/live_dec29.json'))
  for aid,L in A.items():
   pg.evaluate("([P,O,S,W])=>{const r=F2C_T.rec();r.plan.days=P;r.exOrder=O||{};r.exSect=S||{};r.swaps=W||{};F2C_T.show('workouts')}",[L['plan']['days'],L.get('exOrder'),L.get('exSect'),L.get('swaps')]);time.sleep(1.5)
   for d in [x['day'] for x in L['plan']['days']]:
    loc=pg.locator(f'#v-workouts [data-day="{d}"]')
    if not loc.count():continue
    loc.first.click();time.sleep(1.2)
    U=pg.evaluate("""()=>[...document.querySelectorAll('.jfsec')].map(s=>[s.dataset.jfsec,[...s.querySelectorAll('.jfrow')].map(r=>[r.querySelector('b').innerText.slice(0,40),/Warm-up/.test(r.innerText)])])""")
    probs=[]
    for sec,rows in U:
     seen_lift=False
     for name,warm in rows:
      if warm and seen_lift:probs.append('warm-up after a lift: '+name)
      if not warm:
       if re.search(r'plyo|pogo|box jump|sprint|bound',name,re.I) and seen_lift and not re.search(r'after',name,re.I):probs.append('jumps or sprints after lifting: '+name)
       if re.search(r'deadlift|squat|press|row|curl|pull-up|leg press',name,re.I) and not re.search(r'morning|zone',name,re.I):seen_lift=True
    print(aid[-4:],d,'OK' if not probs else probs)
    chk(not probs,f'{aid[-4:]} {d} order')
  chk(not errs,'no page errors '+str(errs[:2]))
finally:
 srv.terminate();print('ok',ok,'bad',bad)
