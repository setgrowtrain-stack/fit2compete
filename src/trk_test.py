# v2.33: auto-advance, morning tags, a day in parts
import re,subprocess,time,json,urllib.request
from playwright.sync_api import sync_playwright
PORT=8816
srv=subprocess.Popen(['node','server.js','/home/claude/v2/site',str(PORT)],stdout=subprocess.PIPE,text=True);srv.stdout.readline()
base=f'http://localhost:{PORT}';get=lambda p:urllib.request.urlopen(base+p).read().decode()
ok=0;bad=0
def chk(c,m):
 global ok,bad
 print(('PASS ' if c else 'FAIL ')+m);ok+=bool(c);bad+=(not c)
try:
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);pg=b.new_page(viewport={'width':412,'height':900})
  pg.clock.install(time=1796140800+3*86400+3600*5)  # Wed Dec 2 2026, 9 am
  errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.add_init_script("localStorage.setItem('f2c-tour','done')");pg.goto(base+'/');time.sleep(2);pg.fill('#loginEmail','setgrowtrain@gmail.com');pg.click('#sendCode');pg.wait_for_selector('#loginCode',state='visible')
  code=re.search(r'(\d{6})',json.loads(get('/__mail'))[-1]).group(1);pg.fill('#loginCode',code);time.sleep(1)
  if pg.locator('#verifyCode').is_visible() and pg.locator('#verifyCode').is_enabled():pg.locator('#verifyCode').click()
  pg.wait_for_selector('#app:not([hidden])');time.sleep(2)
  for i,n in enumerate(pg.locator('#roster button').all_inner_texts()):
   if 'Nicholas' in n:pg.locator('#roster button').nth(i).click();time.sleep(2)
  import json
  trk=[{"id":"wmx9extha","d":"2026-12-04","title":"Introduction Day and Time Trials","g":"All","present":True,"items":[{"n":"60 m build-ups (0:35 to 0:45)","reps":3,"t":"70/80/90%","r":"","v":"","done":False,"note":""},{"n":"100 m time trial (0:45 to 1:05)","reps":1,"t":"All out","r":"","v":"13.5","done":True,"note":""},{"n":"200 m time trial (1:15 to 1:40)","reps":1,"t":"All out","r":"","v":"","done":False,"note":""},{"n":"Cooldown (1:52 to 2:00)","reps":1,"t":"400 m jog","r":"","v":"","done":False,"note":""}]}]
  wk=[{"id":"a","d":"2026-12-04","s":"2026-12-04T16:03:00-06:00","e":"2026-12-04T17:14:58-06:00","sp":"Track & Field","st":11.2,"av":126,"mx":178,"kc":545,"z":[8,38,9,8,7,3]}]
  pg.evaluate("(a)=>{F2C_X.track=a[0];F2C_X.whoop=Object.assign(F2C_X.whoop||{},{workouts:a[1]});F2C_T.ui.week=F2C_T.currentWeek();F2C_T.ui.day='Fri';F2C_T.show('workouts')}",[trk,wk]);time.sleep(1.5)
  c=pg.locator('.trkcard');print('card',c.count(),'|',c.inner_text().replace(chr(10),' / ') if c.count() else '')
  print('plan hidden', pg.locator('.wkrows:visible').count(), 'start visible', pg.locator('[data-wkstart]:visible').count())
  w=pg.evaluate("F2C_T.currentWeek()");print('banked',pg.evaluate(f"JSON.stringify(F2C_T.rec().wk['w{w}|Fri'])"))
  pg.evaluate("scrollTo(0,0)");c.scroll_into_view_if_needed();pg.screenshot(path='shots/trk.png')
  pg.locator('[data-trkplan]').click();time.sleep(.3);print('disp',pg.evaluate('(()=>{const c=document.querySelector(".excard");let x=c,o=[];while(x&&x.id!=="v-workouts"){o.push(x.tagName+"."+x.className+":"+getComputedStyle(x).display);x=x.parentElement}return o.join(" < ")})()'));print('plan shown', pg.locator('.wkrows:visible').count(), pg.locator('.excard').count(), pg.evaluate('document.getElementById("v-workouts").className'))
  print('KIDS',pg.evaluate('[...document.querySelectorAll(".trkcard ~ *")].map(x=>x.tagName+"."+x.className+":"+getComputedStyle(x).display).join(" | ")'))
  # stale session from yesterday
  pg.evaluate(f"""()=>{{const r=F2C_T.rec();const t=new Date('2026-12-03T19:30:00-06:00').getTime();r.wk['w{w}|Thu']={{start:t}};localStorage.setItem('f2c_active',JSON.stringify({{k:'w{w}|Thu',start:t,setStart:t+40*60e3,step:2}}))}}""")
  a=pg.evaluate("JSON.stringify(F2C_wkActive())");print('active after check',a)
  print('thu',pg.evaluate(f"JSON.stringify(F2C_T.rec().wk['w{w}|Thu'])"))
  print('errs',errs)
finally:
 srv.terminate()
