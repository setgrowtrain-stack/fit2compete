# v2.48: quick log
import re,subprocess,time,json,urllib.request
from playwright.sync_api import sync_playwright
PORT=8831
srv=subprocess.Popen(['node','server.js','/home/claude/v2/site',str(PORT)],stdout=subprocess.PIPE,text=True);srv.stdout.readline()
base=f'http://localhost:{PORT}';get=lambda p:urllib.request.urlopen(base+p).read().decode()
ok=0;bad=0
def chk(c,m):
 global ok,bad
 print(('PASS ' if c else 'FAIL ')+m);ok+=bool(c);bad+=(not c)
try:
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);pg=b.new_page(viewport={'width':412,'height':900})
  pg.add_init_script("window.__said=[];Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{speak:u=>__said.push(u.text),cancel(){}}});window.SpeechSynthesisUtterance=function(t){this.text=t};");pg.clock.install(time=1796140800+8*86400-3600+36000)  # 7 pm
  errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.add_init_script("localStorage.setItem('f2c-tour','done')");pg.goto(base+'/');time.sleep(2);pg.fill('#loginEmail','setgrowtrain@gmail.com');pg.click('#sendCode');pg.wait_for_selector('#loginCode',state='visible')
  code=re.search(r'(\d{6})',json.loads(get('/__mail'))[-1]).group(1);pg.fill('#loginCode',code);time.sleep(1)
  if pg.locator('#verifyCode').is_visible() and pg.locator('#verifyCode').is_enabled():pg.locator('#verifyCode').click()
  pg.wait_for_selector('#app:not([hidden])');time.sleep(2)
  for i,n in enumerate(pg.locator('#roster button').all_inner_texts()):
   if 'Nicholas' in n:pg.locator('#roster button').nth(i).click();time.sleep(2)
  pg.evaluate("F2C_T.show('today')");time.sleep(2)
  q=pg.locator('.qlcard');chk(q.count()==1 and 'eat or take' in q.inner_text().lower(),"Today shows the quick log box")
  chk(pg.locator('.qlcard .micbtn').count()==1,"the box has the mic button")
  rows=pg.evaluate("F2C_dailyRows('today').map(r=>r.key)");print(rows)
  pg.fill('#qlText',"Had lunch as planned, took my morning pills but not the NAC, and a slice of pepperoni pizza at 4");pg.locator('[data-qlsave]').click();time.sleep(2)
  D=pg.evaluate("F2C_T.DAILY()")
  chk(D['meal'].get('0') or D['meal'].get(0) if isinstance(D['meal'],dict) else D['meal'][0],"lunch checked off")
  sup=D['supp'];ks=list(sup.keys());print({k:v for k,v in sup.items()})
  chk(sup.get('nmn-pro@7:00 AM') is True,"morning pills checked (NMN)")
  chk(any(k.startswith('nac') and v is False for k,v in sup.items()),"NAC left unchecked")
  chk(any('omega' in k and v for k,v in sup.items()),"lunch supplements checked with lunch")
  f=[x for x in D.get('food',[]) if x.get('quick')];chk(len(f)==1 and 'pizza' in f[0]['text'],"pizza sent to the coach: "+str(f and f[0]['text']))
  chk(D['at'].get('meal:0')==720,"lunch time = planned noon: "+str(D['at'].get('meal:0')))
  reqs=json.loads(get('/__requests')) if False else None
  t=pg.locator('.qlitem').first.inner_text();print(t);chk('Checked off' in t and 'pizza' in t,"entry shows what was checked and sent")
  pg.screenshot(path='shots/quick.png',full_page=False)
  pg.locator('[data-qlundo]').first.click();time.sleep(1)
  D=pg.evaluate("F2C_T.DAILY()");m=D['meal']
  chk(not (m.get('0') if isinstance(m,dict) else m[0]) and not any(v for k,v in D['supp'].items()) and not [x for x in D.get('food',[]) if x.get('quick')],"Undo puts everything back")
  P=pg.evaluate("(()=>{const p=F2C_quickParse('took magnesium and my fish oil at 8 pm',F2C_dailyRows('today'));return {pills:[...p.pills.values()].map(v=>v.p.it.name),left:p.left}})()");print(P)
  chk('Magnesium glycinate' in P['pills'] and 'Nordic Naturals Ultimate Omega' in P['pills'] and not P['left'],"single pills by name and by 'fish oil'")
  P=pg.evaluate("(()=>{const p=F2C_quickParse('skipped dinner',F2C_dailyRows('today'));return {m:[...p.meals.values()].map(v=>[v.r.x.title,!!v.skip])}})()");chk(P['m']==[['Dinner',True]],"'skipped dinner' marks dinner skipped "+str(P))
  P=pg.evaluate("(()=>{const p=F2C_quickParse('salmon and green beans',F2C_dailyRows('today'));return [...p.meals.values()].map(v=>v.r.x.title)})()");chk(P==['Dinner'],"foods alone find the meal "+str(P))
  chk(not errs,"no page errors "+str(errs[:2]))
finally:
 srv.terminate();print(f"{ok} passed, {bad} failed")
