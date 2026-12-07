# v2.41: morning and workout sections, morning part session
import re,subprocess,time,json,urllib.request
from playwright.sync_api import sync_playwright
PORT=8822
srv=subprocess.Popen(['node','server.js','/home/claude/v2/site',str(PORT)],stdout=subprocess.PIPE,text=True);srv.stdout.readline()
base=f'http://localhost:{PORT}';get=lambda p:urllib.request.urlopen(base+p).read().decode()
ok=0;bad=0
def chk(c,m):
 global ok,bad
 print(('PASS ' if c else 'FAIL ')+m);ok+=bool(c);bad+=(not c)
try:
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);pg=b.new_page(viewport={'width':412,'height':900})
  pg.add_init_script("window.__said=[];Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{speak:u=>__said.push(u.text),cancel(){}}});window.SpeechSynthesisUtterance=function(t){this.text=t};");pg.clock.install(time=1796140800+8*86400-3600)  # Wed Dec 2 2026, 9 am
  errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.add_init_script("localStorage.setItem('f2c-tour','done')");pg.goto(base+'/');time.sleep(2);pg.fill('#loginEmail','setgrowtrain@gmail.com');pg.click('#sendCode');pg.wait_for_selector('#loginCode',state='visible')
  code=re.search(r'(\d{6})',json.loads(get('/__mail'))[-1]).group(1);pg.fill('#loginCode',code);time.sleep(1)
  if pg.locator('#verifyCode').is_visible() and pg.locator('#verifyCode').is_enabled():pg.locator('#verifyCode').click()
  pg.wait_for_selector('#app:not([hidden])');time.sleep(2)
  for i,n in enumerate(pg.locator('#roster button').all_inner_texts()):
   if 'Nicholas' in n:pg.locator('#roster button').nth(i).click();time.sleep(2)
  pg.evaluate("""()=>{const d=F2C_T.rec().plan.days.find(x=>String(x.day).startsWith('Wed'));const i=d.exercises.findIndex(e=>/lateral raise/i.test(e.name));
    d.exercises.splice(i,0,{name:'Morning shoulder prep: band pull-aparts, band external rotations, light lateral raises',sets:2,reps:'15 / 12 each arm / 15',rest:'30 s',notes:''});
    F2C_T.ui.week=F2C_T.currentWeek();F2C_T.ui.day='Wed';F2C_T.show('workouts')}""");time.sleep(1.5)
  am=[x.split(chr(10))[0] for x in pg.locator('.wkrows.wkam [data-nk]').all_inner_texts()]
  chk(len(am)>=2 and 'rowing' in am[0].lower() and 'shoulder prep' in am[1].lower(),"morning list: rowing, then shoulder prep: "+str(am[:3]))
  pg.locator('[data-wkam]').click();time.sleep(1.2)
  names=pg.evaluate("(()=>{const S=document.getElementById('v-workouts')._ws;return S.U.map(u=>S.XS[u[0]].name)})()")
  chk('rowing' in names[0].lower() and 'shoulder prep' in names[1].lower(),"morning part order: "+str([n[:25] for n in names[:3]]))
  pg.on('dialog',lambda d:d.accept())
  pg.locator('#wkbar [data-r="finish"]').click();time.sleep(1);pg.evaluate("document.getElementById('wksum')&&document.getElementById('wksum').classList.remove('on')");time.sleep(.4)
  pg.evaluate("localStorage.removeItem('f2c_active')");pg.evaluate("(()=>{const r=F2C_T.rec();const k=Object.keys(r.wk).find(k=>k.endsWith('|Wed'));delete r.wk[k]})()")
  pg.evaluate("F2C_T.show('workouts')");time.sleep(1)
  pg.locator('[data-wkstart]').first.click();time.sleep(1.2)
  names=pg.evaluate("(()=>{const S=document.getElementById('v-workouts')._ws;return S.U.map(u=>S.XS[u[0]].name)})()")
  chk('kot' in names[0].lower() and not any('shoulder prep' in n.lower() for n in names),"evening workout: starts with KOT, no shoulder prep: "+str([n[:25] for n in names[:3]]))
  chk(not errs,"no page errors "+str(errs[:2]))
finally:
 srv.terminate();print(f"{ok} passed, {bad} failed")
