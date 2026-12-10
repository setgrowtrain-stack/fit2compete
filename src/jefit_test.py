# v2.53 JEFIT-style list + exercise screen
import re,subprocess,time,json,urllib.request
from playwright.sync_api import sync_playwright
PORT=8842
srv=subprocess.Popen(['node','server.js','/home/claude/v2/site',str(PORT)],stdout=subprocess.PIPE,text=True);srv.stdout.readline()
base=f'http://localhost:{PORT}';get=lambda p:urllib.request.urlopen(base+p).read().decode()
ok=0;bad=0
def chk(c,m):
 global ok,bad
 print(('PASS ' if c else 'FAIL ')+m);ok+=bool(c);bad+=(not c)
try:
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);pg=b.new_page(viewport={'width':412,'height':860},has_touch=False)
  errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.clock.install(time=1796140800+8*86400)  # Wed 10 am
  pg.add_init_script("localStorage.setItem('f2c-tour','done')");pg.goto(base+'/');time.sleep(2);pg.fill('#loginEmail','setgrowtrain@gmail.com');pg.click('#sendCode');pg.wait_for_selector('#loginCode',state='visible')
  code=re.search(r'(\d{6})',json.loads(get('/__mail'))[-1]).group(1);pg.fill('#loginCode',code);time.sleep(1)
  if pg.locator('#verifyCode').is_visible() and pg.locator('#verifyCode').is_enabled():pg.locator('#verifyCode').click()
  pg.wait_for_selector('#app:not([hidden])');time.sleep(2)
  for i,n in enumerate(pg.locator('#roster button').all_inner_texts()):
   if 'Nicholas' in n:pg.locator('#roster button').nth(i).click();time.sleep(2)
  pg.evaluate("F2C_T.show('workouts')");time.sleep(2)
  W=pg.evaluate("'w'+F2C_T.ui.week+'|'+F2C_T.ui.day+'|'")
  rows=pg.locator('#v-workouts .jfrow');n=rows.count()
  chk(n>=10 and pg.locator('#v-workouts .excard').count()==0,f"list shows compact rows, no big cards ({n} rows)")
  chk(pg.locator('[data-jfsec="am"] .jfrow').count()>=3,"morning section has its exercises")
  chk(pg.locator('[data-jfu$="#0"]').count()>=1,"warm-up moves are their own rows")
  # open lateral raise
  pg.locator('.jfrow',has_text='Cable lateral raise').first.click();time.sleep(1)
  chk(pg.locator('#jfHost .jfx').count()==1 and pg.locator('#jfHost .jfset').count()==4,"exercise screen shows only that exercise with its 4 sets")
  # type numbers -> done without a check tap
  r1=pg.locator('#jfHost .jfset').nth(0);r1.locator('[data-f=wt]').fill('22.5');r1.locator('[data-f=reps]').fill('15');pg.locator('#jfHost .jfhead h3').click();time.sleep(0.6)
  L=pg.evaluate("F2C_T.LOG()");k=[x for x in L if x==W+'cable-lateral-raise|1'];v=L[k[0]] if k else {}
  chk(v.get('done') and v.get('wt')=='22.5' and v.get('reps')=='15',"numbers in = set 1 done: "+str(v))
  chk(pg.locator('#jfHost .jfset').nth(0).get_attribute('class').find('done')>=0,"set 1 shows green")
  st=pg.evaluate("[!!(window.F2C_wkActive&&F2C_wkActive()),!!(window.F2C_restLeft&&F2C_restLeft()),!!document.getElementById('wkbar')]")
  chk(all(st),"logging a set with no workout running starts it and the rest countdown runs "+str(st))
  time.sleep(0.6);chip=pg.locator('#jfHost .jfrest').inner_text();chk('Rest' in chip and 'on' in (pg.locator('#jfHost .jfrest').get_attribute('class') or ''),"rest chip counts down on the screen: "+chip)
  # one-tap log with suggestions
  pg.locator('#jfHost .jfset').nth(1).locator('[data-jfok]').click();time.sleep(0.5)
  L=pg.evaluate("F2C_T.LOG()");v2=[L[x] for x in L if x==W+'cable-lateral-raise|2']
  chk(v2 and v2[0].get('done') and v2[0].get('wt') and v2[0].get('reps'),"✓ logs the suggested numbers in one tap: "+str(v2))
  pg.locator('#jfHost [data-jflog]').click();time.sleep(0.4);pg.locator('#jfHost [data-jflog]').click();time.sleep(0.4)
  chk(pg.locator('#jfHost .jflog').inner_text().startswith('Next exercise'),"after the last set, the button says Next exercise")
  sr=pg.locator('#jfHost .jfset').nth(0).locator('select[data-f=t]');chk(sr.count()==1 and pg.locator('#jfHost .jfset').nth(0).locator('select[data-f=rir]').count()==1,"RIR and Tempo are on each set")
  sr.select_option('3s');pg.locator('#jfHost .jfset').nth(0).locator('select[data-f=rir]').select_option('2');time.sleep(0.4)
  L=pg.evaluate("F2C_T.LOG()");v=L.get(W+'cable-lateral-raise|1',{})
  chk(v.get('t')=='3s' and v.get('rir')=='2' and v.get('done'),"tempo and RIR saved, set still done: "+str(v))
  pg.screenshot(path='shots/jf_tempo.png')
  # change a number after done stays done
  r1=pg.locator('#jfHost .jfset').nth(0);r1.locator('[data-f=reps]').fill('14');pg.locator('#jfHost .jfhead h3').click();time.sleep(0.6)
  L=pg.evaluate("F2C_T.LOG()");v=L.get(W+'cable-lateral-raise|1',{})
  chk(v.get('reps')=='14' and v.get('done'),"numbers can be changed afterwards")
  pg.locator('#jfHost .jflog').click();time.sleep(0.8)
  chk('Cable lateral raise' not in pg.locator('#jfHost .jfhead h3').inner_text(),"Next exercise opens the next one: "+pg.locator('#jfHost .jfhead h3').inner_text())
  pg.locator('#jfHost [data-jfpanel=how]').click();time.sleep(0.8)
  chk(pg.locator('#jfHost [data-jfp=how]').is_visible(),"how-to opens inside the screen")
  pg.screenshot(path='shots/jf_screen.png')
  pg.go_back();time.sleep(1)
  chk(pg.locator('#jfHost .jfx').count()==0 and pg.locator('#v-workouts .jfrow').count()>=10,"phone Back closes the screen and shows the list")
  done_row=pg.locator('.jfrow',has_text='Cable lateral raise').first
  chk('done' in (done_row.get_attribute('class') or ''),"list shows the exercise as done")
  # KOT move screen uses the same table
  pg.locator('[data-jfu$="#0"]').first.click();time.sleep(0.8)
  chk(pg.locator('#jfHost .jfth span').count()>=3 and pg.locator('#jfHost .jfset').count()==3,"warm-up move uses the same Set table (3 rounds)")
  r=pg.locator('#jfHost .jfset').nth(0);r.locator('[data-f=reps]').fill('12');pg.locator('#jfHost .jfhead h3').click();time.sleep(0.6)
  L=pg.evaluate("F2C_T.LOG()");kk=[x for x in L if x.startswith(W+'kot-shoulder-warm-up') and x.endswith('|1') and L[x].get('done')]
  chk(len(kk)==1,"warm-up round done from reps alone (weight optional), same key as before: "+str(kk))
  pg.go_back();time.sleep(1)
  # add push-ups to the morning
  pg.locator('[data-jfadd="am"]').click();time.sleep(0.8);pg.locator('#jfAddF [data-jfpick="Push-up"]').click();pg.locator('#jfAddF [name=reps]').fill('20');pg.locator('#jfAddF [data-jfaddgo]').click();time.sleep(1.5)
  pg.locator('[data-jfsec="am"] .jfrow',has_text='Push-up').last.click();time.sleep(0.8)
  ph=pg.locator('#jfHost .jfset').nth(0).locator('[data-f=wt]').get_attribute('placeholder')
  chk(ph=='BW',"bodyweight exercise shows BW in the weight box: "+str(ph))
  pg.locator('#jfHost .jfset').nth(0).locator('[data-jfok]').click();time.sleep(0.5)
  v=pg.evaluate(f"F2C_T.LOG()['{W}push-up|1']");load=pg.evaluate(f"F2C_setLoad('Push-up',F2C_T.LOG()['{W}push-up|1'],'20')")
  chk(v and v.get('done') and not v.get('wt') and load>0,f"logged with BW: no weight stored, still counted as bodyweight volume ({load} lb)")
  pg.evaluate("F2C_jfClose()");time.sleep(0.8)
  am=pg.locator('[data-jfsec="am"] .jfrow').all_inner_texts()
  chk(any('Push-up' in x and '20' in x for x in am),"push-ups added to the morning section: "+str([x.split(chr(10))[0] for x in am][-2:]))
  # drag push-ups to the top of the morning
  pg.evaluate("(()=>{const r=[...document.querySelectorAll('[data-jfsec=am] .jfrow')];const a=r[0].getBoundingClientRect().top+scrollY;scrollTo(0,a-120)})()");time.sleep(0.5)
  src=pg.locator('[data-jfsec="am"] .jfrow',has_text='Push-up').last.locator('[data-jfgrip]');dst=pg.locator('[data-jfsec="am"] .jfrow').first
  sb=src.bounding_box();db=dst.bounding_box();pg.mouse.move(sb['x']+5,sb['y']+5);pg.mouse.down();
  for s in range(1,15):pg.mouse.move(sb['x']+5,sb['y']+5+(db['y']+5-(sb['y']+5))*s/14);time.sleep(0.03)
  pg.mouse.move(db['x']+5,db['y']+3);pg.mouse.up();time.sleep(1.2)
  print('   order',pg.evaluate("JSON.stringify((F2C_T.rec().exOrder||{})[F2C_T.ui.day])"));print('   boxes',sb,db)
  first=pg.locator('[data-jfsec="am"] .jfrow').first.locator('.jftx b').inner_text()
  chk('Push-up' in first,"drag puts push-ups first: "+first)
  chk('Push-up' in pg.evaluate("JSON.stringify(F2C_T.rec().exOrder)").replace('push-up','Push-up') ,"order saved")
  # start morning part opens first exercise left
  pg.evaluate("F2C_T.show('workouts')");time.sleep(1)
  if pg.locator('[data-wkam]').count():
   pg.locator('[data-wkam]').first.click();time.sleep(1.5)
   chk(pg.locator('#jfHost .jfx').count()==1,"Start morning part opens the first exercise: "+pg.locator('#jfHost .jfhead h3').inner_text())
  pg.screenshot(path='shots/jf_started.png')
  dialogs=[];pg.on('dialog',lambda d:(dialogs.append(d.message),d.dismiss()))
  # log every morning set except the last one, then the last one on screen
  pg.evaluate("""(()=>{const ui=F2C_T.ui,U=F2C_jfUnits(ui.week,ui.day).filter(u=>u.am),L=F2C_T.LOG();let last=null;
   U.forEach(u=>{for(let k=1;k<=u.sets;k++){const key=`w${ui.week}|${ui.day}|${u.s}|${u.warm&&u.kot?u.move*u.rounds+k:k}`;last=[u,key];L[key]=Object.assign(L[key]||{},{wt:'10',reps:'10',min:'25',done:true})}});
   delete L[last[1]].done;F2C_T.touch();window._lastU=last[0].id})()""")
  pg.evaluate("F2C_jfClose()");time.sleep(0.8);pg.evaluate("F2C_jfOpen(F2C_T.ui.week,F2C_T.ui.day,window._lastU)");time.sleep(0.8)
  pg.locator('#jfHost .jfset:not(.done) [data-jfok]').last.click();time.sleep(2.5)
  act=pg.evaluate("!!(window.F2C_wkActive&&F2C_wkActive())")
  chk(not act and not dialogs,f"last morning set logged: the part finished by itself, timer stopped, no question (active={act}, dialogs={dialogs})")
  pg.evaluate("F2C_T.show('workouts')");time.sleep(1.5)
  ow=pg.evaluate("[document.documentElement.scrollWidth,innerWidth,document.querySelector('#v-workouts').scrollWidth,document.querySelector('#v-workouts').clientWidth]")
  chk(ow[0]<=ow[1]+1 and ow[2]<=ow[3]+1,"nothing runs off the side of the screen "+str(ow))
  am=pg.locator('[data-jfsec="am"]');cls=am.get_attribute('class') or ''
  chk('fin' in cls and 'fold' in cls and 'done' in am.locator('.jfsech').inner_text().lower(),"finished morning shows green as done and folds: "+am.locator('.jfsech').inner_text().replace(chr(10),' '))
  pg.evaluate("(()=>{const s=document.getElementById('wksum');if(s)s.classList.remove('on')})()");am.locator('.jfsech').click();time.sleep(1);chk(pg.locator('[data-jfsec="am"] .jfrow').first.is_visible(),"tap opens the finished morning list")
  pg.locator('[data-jfsec="am"]').scroll_into_view_if_needed();pg.screenshot(path='shots/jf_amdone.png')
  chk(not errs,"no page errors "+str(errs[:2]))
finally:
 srv.terminate();print(f"{ok} passed, {bad} failed")
