# v2.46: badges, family board, friends
import re,subprocess,time,json,urllib.request
from playwright.sync_api import sync_playwright
PORT=8823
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
  pg.evaluate("F2C_T.show('today')");time.sleep(2.5)
  st=pg.evaluate("(()=>{const s=F2C_stats(F2C_T.rec());return {w:s.workouts,prs:s.prs,pts:s.pts,lvl:s.lvl,wkN:s.wkN,streak:s.streak,row:s.row,kot:s.kot,got:Object.keys(s.got)}})()")
  print("STATS",st)
  chk(st['w']>=1 and 'first' in st['got'],"stats from the real record: "+str(st['w'])+" workouts")
  card=pg.locator('.bgcard');chk(card.count()==1 and 'level' in card.inner_text().lower(),"Today shows the badge card: "+card.inner_text().replace(chr(10),' / ')[:200])
  pub=pg.evaluate("F2C_T.rec().pub");chk(pub and pub.get('pts')==st['pts'] and 'log' not in pub,"public summary saved with only the shared fields: "+str(list(pub.keys())))
  pg.locator('[data-bgopen]').click();time.sleep(2.5)
  chk(pg.locator('#bgsheet.on .bgb').count()==len(pg.evaluate("F2C_BADGES")) and pg.locator('#bgsheet .bgb.got').count()==len(st['got']),"badge grid: earned ones lit, the rest show how to earn them")
  pg.screenshot(path='shots/badges.png')
  pg.locator('[data-bgtab="family"]').click();time.sleep(.5)
  fam=pg.locator('#bgsheet .bgrow').all_inner_texts();print("FAM",fam)
  chk(len(fam)>=3 and any('(you)' in f for f in fam) and any('Ileanna' in f or 'Ilee' in f for f in fam) and any('Cynsere' in f for f in fam),"family board shows you, Ileanna and Cynsere")
  pg.screenshot(path='shots/family.png')
  pg.locator('[data-bgtab="friends"]').click();time.sleep(.5)
  chk(pg.locator('#bgemail').count()==1,"friends tab has Add friend")
  pg.fill('#bgemail','nobody@nowhere.com');pg.locator('[data-bgadd]').click();time.sleep(1.5)
  chk('sign up' in pg.locator('#wktoast').inner_text().lower(),"non-member gets a clear message: "+pg.locator('#wktoast').inner_text())
  chk(not errs,"no page errors "+str(errs[:2]))
finally:
 srv.terminate();print(f"{ok} passed, {bad} failed")
