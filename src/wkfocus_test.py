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
  # KOT card: photos, reps boxes, no-equipment option
  kot=pg.locator('.excard.wkcur .warmrow')
  chk(kot.count()==5,"knee warm-up card")
  chk(pg.locator('.excard.wkcur .warmrow .libthumb img').count()>=4,"warm-up moves have photos")
  cf=pg.locator('.excard.wkcur .warmrow',has_text='Calf raise').first
  chk(cf.locator('input[data-f="reps"]').count()>=2 and cf.locator('input[data-f="wt"]').count()>=2,"calf raise has weight and reps per round")
  cf.locator('input[data-f="wt"]').first.fill('45');cf.locator('input[data-f="reps"]').first.fill('20');time.sleep(.4)
  k=cf.locator('input[data-f="reps"]').first.get_attribute('data-k')
  v=pg.evaluate(f"F2C_T.LOG()['{k}']");chk(v.get('wt')=='45' and v.get('reps')=='20',"45 lb x 20 saved")
  ss=pg.locator('.excard.wkcur .warmrow',has_text='split squat').first
  chk(ss.locator('input[data-f="reps"]').first.get_attribute('placeholder') in ('reps/leg',) and 'each leg' in ss.inner_text(),"split squat asks reps each leg")
  be=pg.locator('.excard.wkcur .warmrow',has_text='Back extension').first
  chk(be.locator('[data-kotalt]').count()==1 and 'Superman' in be.locator('[data-kotalt]').inner_text(),"back extension offers the no-equipment Superman")
  be.locator('[data-kotalt]').click();time.sleep(1)
  sm=pg.locator('.excard.wkcur .warmrow',has_text='Superman').first
  chk(sm.count()==1 and sm.locator('input[data-f="reps"]').count()>=1 and 'Back to' in sm.locator('[data-kotalt]').inner_text(),"switched to Superman with reps and a way back")
  chk(pg.evaluate("Object.keys(F2C_T.rec().kotAlt||{}).length")==1,"choice saved")
  sm.locator('.libthumb').click();time.sleep(1.5)
  chk(pg.locator('#libSheet img').count()>=1,"tapping the photo opens photos and steps")
  pg.evaluate("document.getElementById('libSheet')&&document.getElementById('libSheet').remove()")
  pg.evaluate("scrollTo(0,800)");pg.locator('[data-wknext]').click();time.sleep(1.2)
  cur=pg.locator('.excard.wkcur').first;name=cur.locator('h4').first.inner_text()
  chk(pg.evaluate("scrollY")<5 and cur.bounding_box()['y']<260,f"Next opens {name} at the top")
  chk(cur.locator('.libthumb img').count()==1,f"{name} has a photo")
  pg.screenshot(path='shots/wkfocus.png')
  pg.locator('[data-wkall]').click();time.sleep(.8)
  chk(pg.locator('.appbar').is_visible(),"See all brings the page back")
  chk(not errs,"no page errors "+str(errs[:2]))
finally:
 srv.kill()
print(f"{ok} pass, {bad} fail")
