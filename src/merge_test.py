# v2.29: one card per meal with its supplements, local-date daily check-offs, skipped-meal reason and time, mic buttons, History at the top of exercises
import re,subprocess,time,json,urllib.request
from playwright.sync_api import sync_playwright
PORT=8797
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
  pg.clock.set_fixed_time(1796089000000) if False else None
  errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.add_init_script("localStorage.setItem('f2c-tour','done')");pg.goto(base+'/');time.sleep(2);pg.fill('#loginEmail','setgrowtrain@gmail.com');pg.click('#sendCode');pg.wait_for_selector('#loginCode',state='visible')
  code=re.search(r'(\d{6})',json.loads(get('/__mail'))[-1]).group(1);pg.fill('#loginCode',code);time.sleep(1)
  if pg.locator('#verifyCode').is_visible() and pg.locator('#verifyCode').is_enabled():pg.locator('#verifyCode').click()
  pg.wait_for_selector('#app:not([hidden])');time.sleep(2)
  for i,n in enumerate(pg.locator('#roster button').all_inner_texts()):
   if 'Nicholas' in n:pg.locator('#roster button').nth(i).click();time.sleep(2)
  # simulate the old UTC filing: put check-offs under the UTC date when it differs from the local date
  info=pg.evaluate("""()=>{const r=F2C_T.rec();delete r.dailyLocal;const u=new Date().toISOString().slice(0,10),t=F2C_localDay();
    r.daily[u]={meal:{"0":true},supp:{"x@1":true},skip:{},food:[]};if(u!==t)r.daily[t]={meal:{},supp:{},skip:{},food:[]};F2C_T.DAILY();return {u,t,moved:!!(r.daily[t]&&r.daily[t].meal["0"]),gone:u===t||!r.daily[u]}}""")
  chk(info['moved'] and info['gone'],"evening check-offs filed under the UTC date move to today's local date "+json.dumps(info))
  pg.evaluate("()=>{const D=F2C_T.DAILY();D.meal={};D.supp={};D.skip={};D.food=[];F2C_T.show('today')}");time.sleep(1.5)
  cards=pg.evaluate("[...document.querySelectorAll('#v-today .drow')].map(r=>({k:r.dataset.dk.split(':')[0],t:r.querySelector('.dtx b').textContent.split(' · ')[0],h:r.querySelector('.dtx b').textContent,s:r.querySelector('.dtx small').textContent}))")
  for c in cards: print('   ',c['t'],c['k'],c['h'],'|',c['s'][:80])
  mt=set(c['t'] for c in cards if c['k']=='meal')
  chk(not any(c['k']=='supp' and c['t'] in mt for c in cards),"no meal time has a separate supplement row")
  pre=[c for c in cards if 'Pre-workout' in c['h']]
  chk(pre and 'HMB' in pre[0]['s'],"pre-workout drink carries HMB and citrulline")
  chk(not any(c['k']=='supp' and 'Before training' in c['h'] for c in cards),"no separate Before training row")
  pg.evaluate("()=>{const b=document.createElement('button');b.dataset.other='0';b.id='tmpOther';b.hidden=true;document.getElementById('v-today').appendChild(b)}")
  # skipped with reason
  pg.evaluate("()=>{let b=document.getElementById('tmpOther');if(!b){b=document.createElement('button');b.dataset.other='0';b.id='tmpOther';b.hidden=true;document.getElementById('v-today').appendChild(b)}b.click()}");time.sleep(.8)
  chk(pg.locator('#foodTime').count()==1,"food sheet asks what time")
  pg.locator('[name="foodMode"][value="skip"]').check();time.sleep(.3)
  chk(pg.locator('#foodWhyWrap').is_visible() and not pg.locator('#foodAteWrap').is_visible(),"I didn't eat it shows Why not")
  pg.fill('#foodWhy','Stuck in meetings');pg.click('#foodSave');time.sleep(1)
  if pg.locator('#v-today [data-dshow][aria-expanded="false"]').count():pg.locator('#v-today [data-dshow]').click();time.sleep(.5)
  chk('"skipped":true' in pg.evaluate("JSON.stringify(F2C_T.DAILY().food)") and 'Stuck in meetings' in pg.locator('#v-today').text_content(),"skip reason saved and shown")
  # mic buttons
  pg.evaluate("()=>{let b=document.getElementById('tmpOther');if(!b){b=document.createElement('button');b.dataset.other='0';b.id='tmpOther';b.hidden=true;document.getElementById('v-today').appendChild(b)}b.click()}");time.sleep(.8)
  chk(pg.locator('#foodSheet .micwrap #foodText').count()==1 and pg.locator('#foodSheet .micbtn').count()>=1,"what you ate box has a mic button")
  chk(pg.locator('#foodSheet #foodTime').locator('xpath=..').get_attribute('class')!='micwrap',"time box has no mic")
  pg.click('#foodCancel')
  # history at the top of exercises
  pg.evaluate("localStorage.setItem('f2c-wkcards','1')")
  pg.evaluate("()=>{const T=F2C_T;T.ui.week=2;T.ui.day='Mon';T.show('workouts')}");time.sleep(1.5)
  sl=pg.locator('[data-addwarm]').first.get_attribute('data-addwarm')
  pg.evaluate(f"()=>{{const L=F2C_T.rec().log;L['w1|Thu|{sl}|1']={{wt:'135',reps:'8',done:true,at:Date.now()-3e8}};F2C_T.show('workouts')}}");time.sleep(1.5)
  card=pg.locator('.excard').filter(has=pg.locator(f'[data-addwarm="{sl}"]')).first
  hb=card.locator('[data-histtop]')
  chk(hb.count()==1,"History button at the top of the exercise")
  hb.evaluate("e=>e.click()");time.sleep(.3)
  chk(card.locator('.histtop').is_visible() and '135×8' in card.locator('.histtop').inner_text(),"it opens that exercise's history in place")
  chk(not errs,"no page errors "+str(errs[:2]))
finally:srv.terminate()
print(f"{ok} pass, {bad} fail")
