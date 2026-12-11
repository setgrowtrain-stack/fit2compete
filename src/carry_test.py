# v2.53.6 farmer's walk: Meters / Feet / Time switch
import re,subprocess,time,json,urllib.request
from playwright.sync_api import sync_playwright
PORT=8845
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
  pg.clock.install(time=1796140800+9*86400)  # Thu 10 am
  pg.add_init_script("localStorage.setItem('f2c-tour','done')");pg.goto(base+'/');time.sleep(2);pg.fill('#loginEmail','setgrowtrain@gmail.com');pg.click('#sendCode');pg.wait_for_selector('#loginCode',state='visible')
  code=re.search(r'(\d{6})',json.loads(get('/__mail'))[-1]).group(1);pg.fill('#loginCode',code);time.sleep(1)
  if pg.locator('#verifyCode').is_visible() and pg.locator('#verifyCode').is_enabled():pg.locator('#verifyCode').click()
  pg.wait_for_selector('#app:not([hidden])');time.sleep(2)
  for i,n in enumerate(pg.locator('#roster button').all_inner_texts()):
   if 'Nicholas' in n:pg.locator('#roster button').nth(i).click();time.sleep(2)
  pg.evaluate("F2C_T.show('workouts')");time.sleep(2)
  print('  day',pg.evaluate("F2C_T.ui.day"))
  pg.locator('.jfrow',has_text="Farmer").first.click();time.sleep(1)
  W=pg.evaluate("'w'+F2C_T.ui.week+'|'+F2C_T.ui.day+'|'")
  chips=pg.locator('#jfHost .jfchips').inner_text()
  chk('131 ft' in chips and '40 sec' in chips,"target shows meters, feet, lengths of 30 ft and time: "+chips.replace(chr(10),' '))
  hd=lambda:pg.locator('#jfHost .jfth').inner_text()
  chk('Lengths' in hd() and pg.locator('#jfHost .jfset').nth(0).locator('[data-f=reps]').get_attribute('placeholder')=='4.5' and '131 ft = 4.5 lengths of your 30 ft space' in pg.locator('#jfHost .jflane').inner_text(),"starts in lengths of your space: 40 m = 4.5 lengths of 30 ft")
  pg.locator('#jfHost [data-jflane]').fill('20');pg.locator('#jfHost .jfhead h3').click();time.sleep(0.6)
  chk(pg.locator('#jfHost .jfset').nth(0).locator('[data-f=reps]').get_attribute('placeholder')=='6.5' and pg.evaluate("F2C_T.rec().laneFt")==20,"20 ft space: 6.5 lengths")
  pg.locator('#jfHost [data-jflane]').fill('30');pg.locator('#jfHost .jfhead h3').click();time.sleep(0.6)
  pg.locator('#jfHost [data-jflaneu]').select_option('yd');time.sleep(0.6)
  chk(pg.locator('#jfHost [data-jflane]').input_value()=='10' and 'your 10 yd space' in pg.locator('#jfHost .jflane').inner_text(),"space in yards: 30 ft shows as 10 yd")
  pg.locator('#jfHost [data-jflaneu]').select_option('ft');time.sleep(0.6)
  pg.locator('#jfHost [data-jfunit=yd]').click();time.sleep(0.4)
  chk('Yards' in hd() and pg.locator('#jfHost .jfset').nth(0).locator('[data-f=reps]').get_attribute('placeholder')=='44',"Yards: 40 m = 44 yd")
  pg.locator('#jfHost [data-jfunit=len]').click();time.sleep(0.4)
  pg.locator('#jfHost [data-jfunit=m]').click();time.sleep(0.4)
  chk('Meters' in hd() and pg.locator('#jfHost .jfset').nth(0).locator('[data-f=reps]').get_attribute('placeholder')=='40',"Meters: 40")
  pg.locator('#jfHost [data-jfunit=ft]').click();time.sleep(0.6)
  chk('Feet' in hd() and pg.locator('#jfHost .jfset').nth(0).locator('[data-f=reps]').get_attribute('placeholder')=='131',"Feet: box suggests 131")
  pg.locator('#jfHost [data-jfunit=sec]').click();time.sleep(0.6)
  chk('Sec' in hd() and pg.locator('#jfHost .jfset').nth(0).locator('[data-f=reps]').get_attribute('placeholder')=='40',"Time: box suggests 40 sec")
  r=pg.locator('#jfHost .jfset').nth(0);r.locator('[data-f=wt]').fill('60');r.locator('[data-f=reps]').fill('45');pg.locator('#jfHost .jfhead h3').click();time.sleep(0.6)
  k=[x for x in pg.evaluate("Object.keys(F2C_T.LOG())") if x.startswith(W+'farmer') and x.endswith('|1')][0]
  v=pg.evaluate(f"F2C_T.LOG()['{k}']")
  chk(v.get('done') and v.get('u')=='sec' and v.get('reps')=='45',"set logged in seconds keeps its unit: "+str(v))
  pg.evaluate("F2C_jfClose()");time.sleep(0.8);pg.locator('.jfrow',has_text="Farmer").first.click();time.sleep(0.8)
  chk(pg.locator('#jfHost [data-jfunit=sec]').get_attribute('class')=='on',"the unit you picked is remembered")
  pg.locator('#jfHost [data-jfunit=ft]').click();time.sleep(0.6)
  chk(pg.locator('#jfHost .jfset').nth(1).locator('[data-f=reps]').get_attribute('placeholder')=='148',"switching to feet converts set 1's 45 sec for the next set (148 ft)")
  pg.screenshot(path='shots/carry.png')
  pg.locator('#jfHost [data-jfunit=len]').click();time.sleep(0.5);pg.screenshot(path='shots/carry.png')
  chk(not errs,"no page errors "+str(errs[:2]))
finally:
 srv.terminate();print(f"{ok} passed, {bad} failed")
