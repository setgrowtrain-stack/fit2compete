# v2.55 set timer for timed work
import re,subprocess,time,json,urllib.request
from playwright.sync_api import sync_playwright
PORT=8853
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
  def rows(day):
    pg.evaluate("([P,O,S,W,day])=>{const r=F2C_T.rec();r.plan.days=P;r.exOrder=O;r.exSect=S;r.swaps=W;F2C_T.show('workouts')}",[L['plan']['days'],L['exOrder'],L['exSect'],L['swaps'],day]);time.sleep(1.5)
    pg.locator(f'#v-workouts [data-day="{day}"]').first.click();time.sleep(2)
    print('  sections',pg.evaluate("[...document.querySelectorAll('.jfsec')].map(s=>s.dataset.jfsec+': '+[...s.querySelectorAll('.jfrow b')].map(b=>b.innerText.slice(0,18)).join(' / '))"))
    return pg.evaluate("[...document.querySelectorAll('.jfrow b')].map(b=>b.innerText.slice(0,26))")
  t=rows('Tue');print('Tue',t)
  chk(t[0].startswith('Backward') and 'Tibialis' in t[1] and t[2].startswith('ATG'),'Tue warm-up first')
  chk(t[3].startswith('Plyo') and t[4].startswith('Barbell Rom'),'Tue plyos before the deadlifts')
  chk(t[-2].startswith('Calf') and t[-1].startswith('Back ext'),'Tue calves and back extension last, as planned')
  m=rows('Mon');print('Mon',m)
  mm=[x for x in pg.evaluate("[...document.querySelectorAll('.jfsec[data-jfsec=main] .jfrow b')].map(b=>b.innerText.slice(0,26))")];print('Mon main',mm);chk(mm[0].startswith('External') or mm[0].startswith('Trap') or mm[0].startswith('Powell'),'Mon warm-up first in the main workout')
  sp=pg.evaluate("[...document.querySelectorAll('.jfsec[data-jfsec=am] .jfrow b')].map(b=>b.innerText.slice(0,26))");print('Mon split',sp)
  chk(any(x.startswith('Incline dumbbell curl') for x in sp),'lateral raise and its partner incline curl stay together in the split')
  i=mm.index(next(x for x in mm if x.startswith('Low-to-high')));chk(mm[i+1].startswith('Hammer'),'fly and hammer curl sit together')
  f=rows('Fri');print('Fri',f)
  chk(not errs,'no page errors '+str(errs[:2]))
finally:
 srv.terminate();print('ok',ok,'bad',bad)
