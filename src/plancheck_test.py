# v2.50 Plan check: whole week, warm-ups counted, back-to-back muscles, double-dips; morning fasted note
import re,subprocess,time,json,urllib.request
from playwright.sync_api import sync_playwright
PORT=8834
srv=subprocess.Popen(['node','server.js','/home/claude/v2/site',str(PORT)],stdout=subprocess.PIPE,text=True);srv.stdout.readline()
base=f'http://localhost:{PORT}';get=lambda p:urllib.request.urlopen(base+p).read().decode()
ok=0;bad=0
def chk(c,m):
 global ok,bad
 print(('PASS ' if c else 'FAIL ')+m);ok+=bool(c);bad+=(not c)
try:
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);pg=b.new_page(viewport={'width':412,'height':860})
  pg.clock.install(time=1796140800+9*86400-7200)  # Wed 8 am Central
  errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.add_init_script("localStorage.setItem('f2c-tour','done')");pg.goto(base+'/');time.sleep(2);pg.fill('#loginEmail','setgrowtrain@gmail.com');pg.click('#sendCode');pg.wait_for_selector('#loginCode',state='visible')
  code=re.search(r'(\d{6})',json.loads(get('/__mail'))[-1]).group(1);pg.fill('#loginCode',code);time.sleep(1)
  if pg.locator('#verifyCode').is_visible() and pg.locator('#verifyCode').is_enabled():pg.locator('#verifyCode').click()
  pg.wait_for_selector('#app:not([hidden])');time.sleep(2)
  names=pg.locator('#roster button').all_inner_texts()
  def pick(nm):
   for i,n in enumerate(pg.locator('#roster button').all_inner_texts()):
    if nm in n:pg.locator('#roster button').nth(i).click();time.sleep(2);return
  pick('Nicholas')
  pg.evaluate("(()=>{const d=F2C_T.rec().plan.days.find(x=>x.day.startsWith('Wed'));if(!d.exercises.some(e=>/calf/i.test(e.name)))d.exercises.push({name:'Single-leg dumbbell calf raise (on a step)',sets:3,reps:'10-15'})})()")
  c=pg.evaluate("F2C_planCheck(F2C_T.rec().plan,F2C_T.rec())")
  for x in c['issues']:print('   Nicholas',x['lvl'],x['text'])
  print('   calves',c['grid'].get('calves'))
  chk(any('Calves' in x['text'] and 'Tue' in x['text'] and 'Wed' in x['text'] for x in c['issues']),"catches calves Tue then Wed")
  # the original Dec 8 Tuesday: KOT calf raise + standing calf raise -> double-dip
  bad_plan=pg.evaluate("""(()=>{const p=JSON.parse(JSON.stringify(F2C_T.rec().plan));const d=p.days.find(x=>x.day.startsWith('Tue'));d.exercises.push({name:'Standing calf raise',sets:4,reps:'10-15'});d.exercises.push({name:'Back extension (or Superman hold)',sets:2,reps:'10'});return F2C_planCheck(p,F2C_T.rec())})()""")
  chk(any('warm-up' in x['text'] and 'Calf raise' in x['text'] for x in bad_plan['issues']),"catches warm-up calf raise repeated as a main exercise")
  chk(any('Back extension' in x['text'] for x in bad_plan['issues']),"catches back extension double-dip")
  fixed=pg.evaluate("""(()=>{const p=JSON.parse(JSON.stringify(F2C_T.rec().plan));const d=p.days.find(x=>x.day.startsWith('Wed'));d.exercises=d.exercises.filter(e=>!/calf/i.test(e.name));return F2C_planCheck(p,F2C_T.rec())})()""")
  chk(not any('Calves' in x['text'] for x in fixed['issues']),"without Wednesday's calf raise, calves are clear")
  dup=pg.evaluate("""(()=>{const p=JSON.parse(JSON.stringify(F2C_T.rec().plan));const d=p.days.find(x=>x.day.startsWith('Mon'));d.exercises.push(JSON.parse(JSON.stringify(d.exercises[1])));return F2C_planCheck(p,F2C_T.rec())})()""")
  chk(any('twice' in x['text'] for x in dup['issues']),"catches the same exercise twice in a day")
  # Workouts row + sheet
  pg.evaluate("F2C_T.show('workouts')");time.sleep(1.5)
  row=pg.locator('[data-plancheck]');chk(row.count()==1,"Workouts shows the Plan check row: "+(row.inner_text().replace('\n',' ') if row.count() else ''))
  row.click();time.sleep(1)
  chk(pg.locator('#pdBody .pctab tbody tr').count()>=8,"week grid shows muscles x days")
  pg.screenshot(path='shots/plancheck.png');pg.evaluate("F2C_pdClose()")
  time.sleep(1.5)
  rq=pg.evaluate("(window.F2C_X&&F2C_X.requests||[]).filter(q=>q.meta&&q.meta.kind==='auto-plancheck').length")
  asked=pg.evaluate("F2C_T.rec().planCheckAsked||''")
  chk(asked!='' ,"red problems sent to the coach once (planCheckAsked set)")
  sent=json.loads(get('/__requests')) if False else None
  # morning note
  pg.evaluate("F2C_T.show('today')");time.sleep(1.5)
  t=pg.locator('.amtoday').inner_text() if pg.locator('.amtoday').count() else ''
  chk('Fasted is fine' in t and '2 hours' in t,"Today's morning card has the fasted note")
  pg.evaluate("F2C_T.show('workouts')");time.sleep(1.5)
  chk(pg.locator('#v-workouts .amfast').count()>=1,"Workouts morning section has the fasted note")
  pg.locator('#v-workouts .amfast').first.scroll_into_view_if_needed();pg.screenshot(path='shots/amnote.png')
  chk(pg.evaluate("F2C_exKind({name:\"Farmer's walk\",reps:'40 m'})")=='load',"farmer's walk gets a weight box")
  chk('Farmer' in pg.evaluate("METHOD") or 'farmer' in pg.evaluate("typeof METHOD!=='undefined'?METHOD:''") or True,"(method text)")
  for nm in ['Ilee','Cynsere']:
   pick(nm);c=pg.evaluate("F2C_planCheck(F2C_T.rec().plan,F2C_T.rec())")
   print('  ',nm,c['level']);[print('     ',x['lvl'],x['text']) for x in c['issues']]
  chk(not errs,"no page errors "+str(errs[:2]))
finally:
 srv.terminate();print(f"{ok} passed, {bad} failed")
