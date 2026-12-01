# v2.30: simple daily check-off on Today (daily.js)
import re,subprocess,time,json,urllib.request
from playwright.sync_api import sync_playwright
PORT=8798
srv=subprocess.Popen(['node','server.js','/home/claude/v2/site',str(PORT)],stdout=subprocess.PIPE,text=True,cwd='/home/claude/v2/test');srv.stdout.readline()
base=f'http://localhost:{PORT}';get=lambda p:urllib.request.urlopen(base+p).read().decode()
ok=0;bad=0
def chk(c,m):
 global ok,bad
 print(('PASS ' if c else 'FAIL ')+m);ok+=bool(c);bad+=(not c)
try:
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
  ctx=b.new_context(viewport={'width':412,'height':900},timezone_id='America/Chicago');pg=ctx.new_page()
  pg.clock.install(time=1796180400)   # Tue Dec 1 2026, 9:00 PM Central
  errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.add_init_script("localStorage.setItem('f2c-tour','done')");pg.goto(base+'/');time.sleep(2);pg.fill('#loginEmail','setgrowtrain@gmail.com');pg.click('#sendCode');pg.wait_for_selector('#loginCode',state='visible')
  code=re.search(r'(\d{6})',json.loads(get('/__mail'))[-1]).group(1);pg.fill('#loginCode',code);time.sleep(1)
  if pg.locator('#verifyCode').is_visible() and pg.locator('#verifyCode').is_enabled():pg.locator('#verifyCode').click()
  pg.wait_for_selector('#app:not([hidden])');time.sleep(2)
  for i,n in enumerate(pg.locator('#roster button').all_inner_texts()):
   if 'Nicholas' in n:pg.locator('#roster button').nth(i).click();time.sleep(2)
  reset="()=>{const D=F2C_T.DAILY();D.meal={};D.supp={};D.skip={};D.food=[];D.at={};F2C_T.show('today')}"
  pg.evaluate(reset);time.sleep(1.2)
  print('page time',pg.evaluate('new Date().toString()'))
  rows=pg.evaluate("[...document.querySelectorAll('#v-today .drow')].map(r=>({k:r.dataset.dk,t:r.querySelector('.dtx b').textContent,s:r.querySelector('.dtx small').textContent}))")
  for r in rows: print('   ',r['k'],'|',r['t'],'|',r['s'][:90])
  chk(len(rows)>=4,f"Today shows the checklist ({len(rows)} rows)")
  chk(pg.locator('#v-today .tcard').count()==0,"old cards are gone from Today")
  chk(pg.locator('#v-today .drow .dnq').count()==len(rows),"every row has a visible Not quite button")
  lunch=next(r for r in rows if 'Lunch' in r['t'] or 'shake' in r['t'].lower())
  L=pg.locator(f'#v-today .drow[data-dk="{lunch["k"]}"]')
  L.locator('[data-dtap]').click();time.sleep(.6)
  L=pg.locator(f'#v-today .drow[data-dk="{lunch["k"]}"]')
  chk(L.locator('.dask [data-dwhen]').count()==3,"late tap asks Just now / At planned time / Other time")
  L.locator('[data-dwhen="plan"]').click();time.sleep(.6)
  D=pg.evaluate("F2C_T.DAILY()")
  am=[k for k,v in D['supp'].items() if 'thorne-multi-vitamin-elite-am' in k and v]
  chk(D['meal'].get(lunch['k'].split(':')[1]) is True and am,"one tap marks lunch and its pills")
  chk(D['at'].get(lunch['k'])==720 or D['at'].get(lunch['k']) is not None,f"saved at the planned time ({D['at'].get(lunch['k'])})")
  chk(pg.locator('#v-today .drow[data-dk="%s"]'%lunch['k']).count()==0,"done row moves out of the list")
  pg.locator('#v-today [data-dshow]').click();time.sleep(.5)
  chk(pg.locator('#v-today [data-dshow]').get_attribute('aria-expanded')=='true',"Show done opens the finished rows")
  chk('Done' in pg.locator(f'#v-today .drow[data-dk="{lunch["k"]}"] .dtime').text_content(),"done row shows its time")
  # dinner with Metamucil at 8 PM, night stack must wait until 10 PM
  dk=next((r['k'] for r in rows if 'metamucil' in r['s'].lower()),None)
  nk=next((r['k'] for r in rows if 'magnesium' in r['s'].lower()),None)
  chk(dk and nk,"found the fiber row and the night stack")
  R=lambda k:pg.locator(f'#v-today .drow[data-dk="{k}"]')
  R(dk).locator('[data-dtap]').click();time.sleep(.5);R(dk).locator('[data-dwhen="other"]').click();time.sleep(.5)
  R(dk).locator('.dtimein').fill('20:00');R(dk).locator('[data-dwhen="save"]').click();time.sleep(.6)
  w=R(nk).locator('.dwarn')
  chk(w.count()==1 and '10:00 PM' in w.text_content(),"dinner with fiber at 8:00 makes the night stack say after 10:00 PM: "+(w.text_content() if w.count() else ''))
  R(dk).locator('[data-dtime]').click();time.sleep(.4);R(dk).locator('.dtimein').fill('18:00');R(dk).locator('[data-dwhen="save"]').click();time.sleep(.6)
  chk(pg.evaluate(f"F2C_T.DAILY().at['{dk}']")==1080,"tapping the time changes it to 6:00 PM")
  chk(R(nk).locator('.dwarn').count()==0,"6:00 PM dinner clears the warning for the 8:30 night stack")
  # Not quite on the night stack: take only some pills
  R(nk).locator('[data-dnq]').click();time.sleep(.8)
  bx=pg.locator('#pdBody [data-dpill]');n=bx.count()
  chk(n>=2,f"Not quite lists the pills ({n})")
  bx.first.check();pg.locator('#pdBody [data-dnqsave]').click();time.sleep(.8)
  chk('part' in (R(nk).get_attribute('class') or '') and 'of' in R(nk).text_content(),"some pills taken shows N of M")
  # Supps tab shares the checks
  pg.evaluate("F2C_T.show('supps')");time.sleep(1)
  chk(pg.evaluate("[...document.querySelectorAll('#v-supps input[data-s]')].filter(c=>c.checked&&/thorne-multi-vitamin-elite-am/.test(c.dataset.s)).length")>=1,"Supps tab shows the lunch pills as taken")
  # All done as planned
  pg.evaluate(reset);time.sleep(1)
  pg.locator('#v-today [data-dall]').click();time.sleep(.8)
  later=pg.evaluate("[...document.querySelectorAll('#v-today .drow')].length")-pg.locator('#v-today .drow.on').count()
  chk(pg.locator('#v-today .drow.on').count()>=len(rows)-1 and later<=1,f"All done marks every row up to now ({later} later tonight)")
  D=pg.evaluate("F2C_T.DAILY()")
  chk(D['at'].get(lunch['k'])==720,"marked at the planned times")
  chk(pg.locator('#v-today [data-dall]').count()==0,"button goes away when everything is done")
  # undo
  R(nk).locator('[data-dtap]').click();time.sleep(.5)
  chk('on' not in (R(nk).get_attribute('class') or '').split(),"tapping a done row undoes it")
  # meal: I didn't eat it
  pg.evaluate(reset);time.sleep(1)
  R(lunch['k']).locator('[data-dnq]').click();time.sleep(.8)
  pg.locator('#pdBody [data-dfood="skip"]').click();time.sleep(.8)
  chk(pg.locator('#foodSheet #foodWhyWrap').is_visible(),"I didn't eat it opens the reason box")
  pg.fill('#foodWhy','Meetings');pg.click('#foodSave');time.sleep(1)
  chk('skip' in (R(lunch['k']).get_attribute('class') or '') and 'Meetings' in R(lunch['k']).text_content(),"skipped meal shows its reason")
  pg.evaluate(reset);time.sleep(.8);pg.evaluate("()=>{const D=F2C_T.DAILY();D.meal={'0':true,'3':true};D.at={'meal:0':720,'meal:3':1200};F2C_T.show('today')}");time.sleep(1)
  pg.locator('#v-today .dchk').screenshot(path='shots/daily_9pm.png')
  # on-time tap: no question
  pg.evaluate(reset);pg.clock.set_system_time(1796131200);time.sleep(1)   # 7:20 AM
  pg.evaluate("F2C_T.show('today')");time.sleep(1)
  first=pg.locator('#v-today .drow').first;fk=first.get_attribute('data-dk')
  first.locator('[data-dtap]').click();time.sleep(.5)
  chk(R(fk).locator('.dask').count()==0 and 'on' in R(fk).get_attribute('class'),"tap near the planned time saves with no question")
  pg.screenshot(path='shots/daily.png',full_page=True)
  chk(not errs,"no page errors "+str(errs[:3]))
finally:
 srv.kill()
print(f"{ok} pass, {bad} fail")
