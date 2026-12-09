# v2.49: quick log for a past day; page keeps its scroll spot on background redraws
import re,subprocess,time,json,urllib.request
from playwright.sync_api import sync_playwright
PORT=8832
srv=subprocess.Popen(['node','server.js','/home/claude/v2/site',str(PORT)],stdout=subprocess.PIPE,text=True);srv.stdout.readline()
base=f'http://localhost:{PORT}';get=lambda p:urllib.request.urlopen(base+p).read().decode()
ok=0;bad=0
def chk(c,m):
 global ok,bad
 print(('PASS ' if c else 'FAIL ')+m);ok+=bool(c);bad+=(not c)
try:
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);pg=b.new_page(viewport={'width':412,'height':800})
  pg.clock.install(time=1796140800+8*86400-3600+36000)  # 7 pm
  errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.add_init_script("localStorage.setItem('f2c-tour','done')");pg.goto(base+'/');time.sleep(2);pg.fill('#loginEmail','setgrowtrain@gmail.com');pg.click('#sendCode');pg.wait_for_selector('#loginCode',state='visible')
  code=re.search(r'(\d{6})',json.loads(get('/__mail'))[-1]).group(1);pg.fill('#loginCode',code);time.sleep(1)
  if pg.locator('#verifyCode').is_visible() and pg.locator('#verifyCode').is_enabled():pg.locator('#verifyCode').click()
  pg.wait_for_selector('#app:not([hidden])');time.sleep(2)
  for i,n in enumerate(pg.locator('#roster button').all_inner_texts()):
   if 'Nicholas' in n:pg.locator('#roster button').nth(i).click();time.sleep(2)
  pg.evaluate("F2C_T.show('today')");time.sleep(2)
  yk,tk=pg.evaluate("[F2C_localDay(new Date(Date.now()-864e5)),F2C_localDay()]")
  wd=pg.evaluate("['sunday','monday','tuesday','wednesday','thursday','friday','saturday'][new Date(Date.now()-2*864e5).getDay()]")
  d=pg.evaluate(f"[F2C_quickDay('yesterday I had dinner'),F2C_quickDay('forgot to log last night'),F2C_quickDay('day before yesterday'),F2C_quickDay('on {wd} I took fish oil'),F2C_quickDay('had lunch')]")
  chk(d==[1,1,2,2,None],"day words: "+str(d))
  chk(pg.locator('[data-qlday="1"]').count()==1 and pg.locator('#qlDaySel option').count()==6,"For: Today / Yesterday / Earlier picker shows")
  # 1. text says yesterday
  pg.fill('#qlText',"Yesterday I had dinner and a slice of pizza at 9 last night");pg.locator('[data-qlsave]').click();time.sleep(2.5)
  Y=pg.evaluate(f"F2C_T.rec().daily['{yk}']||null");T_=pg.evaluate("F2C_T.DAILY()")
  dm=[k for k,v in (Y or {}).get('meal',{}).items() if v]
  chk(Y and len(dm)==1 and "3" in dm,"yesterday: dinner checked off "+str(dm))
  chk(not any(v for v in T_.get('meal',{}).values()),"today's meals untouched")
  f=[x for x in (Y or {}).get('food',[]) if x.get('quick')]
  chk(len(f)==1 and 'pizza' in f[0]['text'] and f[0]['time']=='9:00 PM' and f[0]['meal']=='Dinner',"pizza to coach for yesterday at 9 PM: "+str(f and [f[0]['text'],f[0]['time'],f[0]['meal']]))
  rq=json.loads(get('/__requests')) if False else None
  dk=[k for k in (Y or {}).get('at',{}) if k.startswith('meal:')]
  chk(dk and Y['at'][dk[0]]>=17*60,"dinner time = its planned evening time "+str(dk and Y['at'][dk[0]]))
  t=pg.locator('.qlitem').first.inner_text();chk('for yesterday' in t and 'Dinner' in t,"entry on today's card says for yesterday: "+t.replace('\n',' ')[:120])
  chk('Saved to' in pg.locator('#qlSt').inner_text(),"status says saved to that day")
  # 2. picker: Yesterday chip, no day word
  pg.locator('[data-qlday="1"]').click();time.sleep(1)
  chk('Logging for yesterday' in pg.locator('.qlhint').inner_text(),"hint says logging for yesterday")
  pg.fill('#qlText',"took my magnesium");pg.locator('[data-qlsave]').click();time.sleep(2)
  Y=pg.evaluate(f"F2C_T.rec().daily['{yk}']");T_=pg.evaluate("F2C_T.DAILY()")
  chk(any('magnesium' in k and v for k,v in Y['supp'].items()) and not any('magnesium' in k and v for k,v in T_['supp'].items()),"picker: magnesium on yesterday only")
  chk(pg.locator('[data-qlday="0"].on').count()==1,"picker goes back to Today after saving")
  # 3. undo the past entry
  n0=len(Y.get('quick',[]))
  pg.locator('.qlitem').nth(1).locator('[data-qlundo]').click();time.sleep(1.5)
  Y=pg.evaluate(f"F2C_T.rec().daily['{yk}']")
  chk(len(Y['quick'])==n0-1 and not any(v for v in Y['meal'].values()) and not [x for x in Y.get('food',[]) if x.get('quick')],"Undo on the yesterday entry puts yesterday back")
  # 4. today still works
  pg.fill('#qlText',"had lunch as planned");pg.locator('[data-qlsave]').click();time.sleep(2)
  T_=pg.evaluate("F2C_T.DAILY()");chk(T_['meal'].get('0') or T_['meal'].get(0),"today's quick log still checks today")
  # 5. scroll: a redraw of the same tab keeps the spot; a tab tap goes to the top
  pg.mouse.wheel(0,700);time.sleep(0.6);y1=pg.evaluate("scrollY")
  pg.evaluate("F2C_T.show('today')");time.sleep(0.5);y2=pg.evaluate("scrollY")
  chk(y1>300 and abs(y2-y1)<40,f"redraw keeps the scroll spot ({y1} -> {y2})")
  pg.evaluate("document.querySelector('#v-today').insertAdjacentHTML('beforeend','<i id=mark></i>')");pg.mouse.wheel(0,50);time.sleep(0.3)
  pg.evaluate("F2C_bgShow('today')");time.sleep(1.5)
  chk(pg.locator('#mark').count()==1,"background redraw waits while you're scrolling")
  time.sleep(13)
  chk(pg.locator('#mark').count()==0 and pg.evaluate("scrollY")>300,"then redraws in place once you've stopped "+str(pg.evaluate("scrollY")))
  pg.locator('#ptabs button[data-tab="meals"]').click();time.sleep(0.8);pg.mouse.wheel(0,400);time.sleep(0.5)
  pg.locator('#ptabs button[data-tab="meals"]').click();time.sleep(0.8);chk(pg.evaluate("scrollY")<20,"tapping a tab goes to the top")
  pg.evaluate("F2C_T.show('today')");time.sleep(0.5);pg.screenshot(path='shots/quickpast.png')
  chk(not errs,"no page errors "+str(errs[:2]))
finally:
 srv.terminate();print(f"{ok} passed, {bad} failed")
