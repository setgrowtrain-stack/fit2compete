# v2.54 methods: every exercise screen has a method / equipment chooser
import re,subprocess,time,json,urllib.request
from playwright.sync_api import sync_playwright
PORT=8846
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
  pg.clock.install(time=1796140800+7*86400)  # Tue 10 am
  pg.add_init_script("localStorage.setItem('f2c-tour','done')");pg.goto(base+'/');time.sleep(2);pg.fill('#loginEmail','setgrowtrain@gmail.com');pg.click('#sendCode');pg.wait_for_selector('#loginCode',state='visible')
  code=re.search(r'(\d{6})',json.loads(get('/__mail'))[-1]).group(1);pg.fill('#loginCode',code);time.sleep(1)
  if pg.locator('#verifyCode').is_visible() and pg.locator('#verifyCode').is_enabled():pg.locator('#verifyCode').click()
  pg.wait_for_selector('#app:not([hidden])');time.sleep(2)
  for i,n in enumerate(pg.locator('#roster button').all_inner_texts()):
   if 'Nicholas' in n:pg.locator('#roster button').nth(i).click();time.sleep(2)
  pg.evaluate("F2C_T.show('workouts')");time.sleep(2)
  print('  day',pg.evaluate("F2C_T.ui.day"))
  pg.evaluate("(()=>{delete F2C_T.rec().exMethod;const W='w'+F2C_T.ui.week+'|'+F2C_T.ui.day+'|',L=F2C_T.LOG();Object.keys(L).filter(k=>k.startsWith(W+'kot-knee')).forEach(k=>delete L[k]);F2C_T.show('workouts')})()");time.sleep(1)
  pg.locator('.jfrow',has_text="Tibialis").first.click();time.sleep(1)
  chk(pg.locator('#jfHost [data-f=wt]').count()==0,"tibialis starts with no weight box")
  pg.locator('#jfHost .jfmth').click();time.sleep(0.3)
  chk(pg.locator('#jfHost [data-jfp=mth] [data-jfmth=tib]').is_visible(),"method list shows tib bar or machine")
  pg.locator('#jfHost [data-jfp=mth] [data-jfmth=tib]').click();time.sleep(0.5)
  chk('Tib bar' in pg.locator('#jfHost .jfmth').inner_text() and pg.locator('#jfHost .jfset').nth(0).locator('[data-f=wt]').count()==1,"tib machine picked: weight box shows")
  r=pg.locator('#jfHost .jfset').nth(0);r.locator('[data-f=wt]').fill('25');r.locator('[data-f=reps]').fill('20');pg.locator('#jfHost .jfhead h3').click();time.sleep(0.8)
  v=pg.evaluate("(()=>{const L=F2C_T.LOG();const k=Object.keys(L).find(k=>k.startsWith('w'+F2C_T.ui.week+'|'+F2C_T.ui.day+'|kot-knee')&&L[k].wt==='25');return k?L[k]:null})()")
  print('   ',v)
  chk(v and v.get('done') and v.get('mth')=='Tib bar or tib machine',"set logged done with the method saved on it, same log key family")
  pg.locator('#jfHost [data-jfgo="1"]').last.click();time.sleep(0.8)
  chk('calf' in pg.locator('#jfHost .jfhead h3').inner_text().lower(),"next is calf raise")
  pg.locator('#jfHost .jfmth').click();time.sleep(0.3)
  chk(pg.locator('#jfHost [data-jfp=mth] [data-jfmth=belt]').is_visible() and pg.locator('#jfHost [data-jfp=mth] [data-jfmth=waist]').is_visible(),"calf has dip belt and plate at waist")
  pg.locator('#jfHost [data-jfp=mth] [data-jfmth=belt]').click();time.sleep(0.5)
  chk('Dip belt' in pg.locator('#jfHost .jfmth').inner_text() and pg.locator('#jfHost .jfmhow').count()==1,"dip belt picked with how-to line")
  pg.screenshot(path='shots/method.png')
  pg.locator('#jfHost .jfmth').click();time.sleep(0.05)
  pg.locator('#jfHost [data-jfmthtxt]').fill('Single leg, backpack');pg.locator('#jfHost [data-jfmthwt]').check();pg.locator('#jfHost [data-jfp=mth] [data-jfmth=other]').click();time.sleep(0.5)
  chk('Single leg, backpack' in pg.locator('#jfHost .jfmth').inner_text(),"custom method saved")
  pg.locator('#jfHost [data-jfgo="1"]').last.click();time.sleep(0.6);pg.locator('#jfHost [data-jfgo="1"]').last.click();time.sleep(0.6)
  print('   ',pg.locator('#jfHost .jfhead h3').inner_text())
  pg.locator('#jfHost .jfnoeq').click();time.sleep(0.3)
  chk(pg.locator('#jfHost [data-jfp=noeq] [data-jfmth=floor]').is_visible() and pg.locator('#jfHost [data-jfp=noeq] [data-jfmth=bw]').count()==0,"back extension: no-equipment list has floor superman, no machine")
  pg.locator('#jfHost [data-jfp=noeq] [data-jfmth=floor]').click();time.sleep(0.5)
  chk('Floor superman' in pg.locator('#jfHost .jfmth').inner_text() and 'Superman' in pg.locator('#jfHost .jfhero img').get_attribute('src'),"floor superman picked; photo changes")
  pg.screenshot(path='shots/noeq.png')
  pg.locator('#jfHost [data-jfback]').click();time.sleep(0.8)
  rows=pg.locator('.jfrow').all()
  for i in range(len(rows)):
   tx=rows[i].inner_text()
   if 'Warm-up' not in tx and 'Backward' not in tx and 'Tibialis' not in tx:
    rows[i].click();break
  time.sleep(1)
  print('   ',pg.locator('#jfHost .jfhead h3').inner_text())
  chk(pg.locator('#jfHost .jfmth').count()==1,"a regular exercise has the chooser too")
  pg.locator('#jfHost .jfnoeq').click();time.sleep(0.3)
  print('    swaps',pg.locator('#jfHost [data-jfp=noeq] [data-jfswap]').count())
  chk(pg.locator('#jfHost [data-jfp=noeq] [data-jfswap]').count()>0,"regular exercise: Don't have the equipment shows other exercises")
  pg.locator('#jfHost .jfmth').click();time.sleep(0.3)
  print('    swaps',pg.locator('#jfHost [data-jfswap]').count(),'methods',pg.locator('#jfHost [data-jfmth]').count())
  chk(pg.locator('#jfHost [data-jfmthtxt]').is_visible(),"regular exercise can type its own method")
  chk(not errs,"no page errors "+str(errs[:2]))
finally:
 srv.terminate();print(f"{ok} passed, {bad} failed")
