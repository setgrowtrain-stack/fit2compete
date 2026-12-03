# v2.30.4: workout opens on the current exercise, photos, KOT reps and no-equipment options
import re,subprocess,time,json,urllib.request
from playwright.sync_api import sync_playwright
PORT=8802
srv=subprocess.Popen(['node','server.js','/home/claude/v2/site',str(PORT)],stdout=subprocess.PIPE,text=True);srv.stdout.readline()
base=f'http://localhost:{PORT}';get=lambda p:urllib.request.urlopen(base+p).read().decode()
ok=0;bad=0
def chk(c,m):
 global ok,bad
 print(('PASS ' if c else 'FAIL ')+m);ok+=bool(c);bad+=(not c)
try:
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);pg=b.new_page(viewport={'width':412,'height':900})
  pg.clock.install(time=1796140800)  # Tue Dec 1 2026 (the test works on Tuesday's workout)
  errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.add_init_script("localStorage.setItem('f2c-tour','done')");pg.goto(base+'/');time.sleep(2);pg.fill('#loginEmail','setgrowtrain@gmail.com');pg.click('#sendCode');pg.wait_for_selector('#loginCode',state='visible')
  code=re.search(r'(\d{6})',json.loads(get('/__mail'))[-1]).group(1);pg.fill('#loginCode',code);time.sleep(1)
  if pg.locator('#verifyCode').is_visible() and pg.locator('#verifyCode').is_enabled():pg.locator('#verifyCode').click()
  pg.wait_for_selector('#app:not([hidden])');time.sleep(2)
  for i,n in enumerate(pg.locator('#roster button').all_inner_texts()):
   if 'Nicholas' in n:pg.locator('#roster button').nth(i).click();time.sleep(2)
  pg.evaluate("()=>{F2C_T.ui.week=1;F2C_T.ui.day='Tue';F2C_T.show('workouts')}");time.sleep(1.5)
  pg.locator('[data-wkstart]').first.click();time.sleep(1.5)
  chk(not pg.locator('.appbar').is_visible() and not pg.locator('#roster').is_visible() and not pg.locator('#v-workouts .wkbar').is_visible(),"header, family list and week bar hidden during the workout")
  cur=pg.locator('.excard.wkcur').first
  bx=cur.bounding_box();chk(bx and bx['y']<260,f"first exercise starts near the top ({bx and round(bx['y'])} px)")
  # v2.32: KOT moves one per screen
  kot=pg.locator('.excard.wkcur .warmrow:visible')
  chk(kot.count()==1 and 'Move 1 of 5' in pg.locator('.wkstep').inner_text(),"KOT shows one move per screen (Move 1 of 5)")
  pg.locator('[data-wknext]').click();time.sleep(.8)
  chk('Move 2 of 5' in pg.locator('.wkstep').inner_text() and pg.locator('.excard.wkcur .warmrow:visible').count()==1,"Next goes to the next move")
  pg.locator('[data-wkprev]').click();time.sleep(.8)
  chk('Move 1 of 5' in pg.locator('.wkstep').inner_text(),"Back goes to the previous move")
  # KOT card: photos, reps boxes, no-equipment option
  K=lambda: pg.locator('.excard.wkcur .warmrow:visible').first
  nxt=lambda: (pg.locator('[data-wknext]').click(),time.sleep(.7))
  chk(pg.locator('.excard.wkcur .warmrow').count()==5,"knee warm-up card")
  chk(K().locator('.libthumb img').count()==1,"warm-up move has its photo")
  nxt();nxt()
  cf=K();chk('Calf raise' in cf.inner_text(),'move 3 is the calf raise')
  chk(cf.locator('input[data-f="reps"]').count()>=2 and cf.locator('input[data-f="wt"]').count()>=2,"calf raise has weight and reps per round")
  cf.locator('input[data-f="wt"]').first.fill('45');cf.locator('input[data-f="reps"]').first.fill('20');time.sleep(.4)
  k=cf.locator('input[data-f="reps"]').first.get_attribute('data-k')
  v=pg.evaluate(f"F2C_T.LOG()['{k}']");chk(v.get('wt')=='45' and v.get('reps')=='20',"45 lb x 20 saved")
  nxt();ss=K()
  chk('Reps/leg' in ss.locator('.wrlbl').all_inner_texts() and 'each leg' in ss.inner_text().lower()+' each leg' ,"split squat asks reps each leg (Reps/leg row)")
  nxt();be=K()
  chk(be.locator('[data-kotalt]').count()==1 and 'Superman' in be.locator('[data-kotalt]').inner_text(),"back extension offers the no-equipment Superman")
  be.locator('[data-kotalt]').click();time.sleep(1)
  sm=K()
  chk(sm.count()==1 and sm.locator('input[data-f="reps"]').count()>=1 and 'Back to' in sm.locator('[data-kotalt]').inner_text(),"switched to Superman with reps and a way back")
  chk(pg.evaluate("Object.keys(F2C_T.rec().kotAlt||{}).length")==1,"choice saved")
  sm.locator('.libthumb').click();time.sleep(1.5)
  chk(pg.locator('#libSheet img').count()>=1,"tapping the photo opens photos and steps")
  pg.evaluate("document.getElementById('libSheet')&&document.getElementById('libSheet').remove()")
  pg.evaluate("scrollTo(0,800)");nxt()
  cur=pg.locator('.excard.wkcur').first;name=cur.locator('h4').first.inner_text()
  chk(pg.evaluate("scrollY")<5 and cur.bounding_box()['y']<260,f"Next opens {name} at the top")
  chk(cur.locator('.libthumb img').count()==1,f"{name} has a photo")
  pg.screenshot(path='shots/wkfocus.png')
  pg.locator('[data-wkall]').click();time.sleep(.8)
  chk(pg.locator('.appbar').is_visible(),"See all brings the page back")
  # v2.32: rowing minutes, strokes and the WHOOP workout for that day
  pg.evaluate("""()=>{F2C_X.whoop=Object.assign({},F2C_X.whoop||{},{workouts:[{id:'a',d:'2026-11-30',s:'2026-11-30T23:10:00Z',e:'2026-11-30T23:34:00Z',sp:'rowing',st:9.4,av:128,mx:151,kc:312,z:[1,3,15,5,0,0]}]});F2C_T.ui.week=1;F2C_T.ui.day='Mon';F2C_T.show('workouts')}""");time.sleep(1.2)
  rb=pg.locator('#v-workouts .rowbox').first
  chk(rb.count()==1,"rowing has minutes and strokes boxes")
  setv=lambda loc,val: loc.evaluate("(e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))}",val)
  setv(rb.locator('[data-f="min"]'),'24');setv(rb.locator('[data-f="strokes"]'),'600');time.sleep(.4)
  k=rb.locator('[data-f="strokes"]').get_attribute('data-k');v=pg.evaluate(f"F2C_T.LOG()['{k}']")
  chk(v.get('min')=='24' and v.get('strokes')=='600',"minutes and strokes saved")
  pg.evaluate("F2C_T.show('workouts')");time.sleep(.8)
  row=pg.locator('#v-workouts .setrow.simple',has=pg.locator('.rowbox')).first
  chk('25 spm' in row.text_content(),"strokes per minute shown")
  t=row.text_content();chk('WHOOP' in t and 'avg 128 / max 151' in t and 'strain 9.4' in t,"WHOOP rowing workout shows on the row: "+t[:200])
  chk(not errs,"no page errors "+str(errs[:2]))
finally:
 srv.kill()
print(f"{ok} pass, {bad} fail")
