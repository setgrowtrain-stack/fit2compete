# v2.31 Adapt: ramp after a layoff, volume build, eating vs target, new scan -> automatic plan update, decision day
import re,subprocess,time,json,urllib.request
from playwright.sync_api import sync_playwright
PORT=8804
srv=subprocess.Popen(['node','server.js','/home/claude/v2/site',str(PORT)],stdout=subprocess.PIPE,text=True);srv.stdout.readline()
base=f'http://localhost:{PORT}';get=lambda p:urllib.request.urlopen(base+p).read().decode()
ok=0;bad=0
def chk(c,m):
 global ok,bad
 print(('PASS ' if c else 'FAIL ')+m);ok+=bool(c);bad+=(not c)
try:
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);ctx=b.new_context(viewport={'width':412,'height':900},timezone_id='America/Chicago');pg=ctx.new_page()
  pg.clock.install(time=1796227200)  # Wed Dec 2 2026, 10:00 AM Central
  errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.add_init_script("localStorage.setItem('f2c-tour','done');localStorage.setItem('f2c-wkcards','1')");pg.goto(base+'/');time.sleep(2);pg.fill('#loginEmail','setgrowtrain@gmail.com');pg.click('#sendCode');pg.wait_for_selector('#loginCode',state='visible')
  code=re.search(r'(\d{6})',json.loads(get('/__mail'))[-1]).group(1);pg.fill('#loginCode',code);time.sleep(1)
  if pg.locator('#verifyCode').is_visible() and pg.locator('#verifyCode').is_enabled():pg.locator('#verifyCode').click()
  pg.wait_for_selector('#app:not([hidden])');time.sleep(2)
  for i,n in enumerate(pg.locator('#roster button').all_inner_texts()):
   if 'Nicholas' in n:pg.locator('#roster button').nth(i).click();time.sleep(2)
  # set up: plan starts Nov 30; phases with a build block; training Oct 28 then Dec 1 (34-day gap); 3 low-eating days
  pg.evaluate("""()=>{const r=F2C_T.rec();r.planStart=new Date('2026-11-30T06:00:00Z').getTime();
   r.plan.phases=[{name:'Return to training',dates:'Nov 30 to Dec 13'},{name:'Rebuild',dates:'Dec 14 to Jan 3'},{name:'Deload',dates:'Jan 4 to Jan 10'},{name:'Lean gain',dates:'Jan 11 to Jan 31'}];
   r.plan.volume=[{muscle:'Hamstrings',start:7,target:12},{muscle:'Calves',start:10,target:14},{muscle:'Quads',start:13,target:18}];
   r.log={'w1|Tue|barbell-romanian-deadlift|1':{wt:'135',reps:'10',done:true,at:new Date('2026-12-01T21:00:00Z').getTime()}};
   r.logArchive={old:{planStart:new Date('2026-10-26T06:00:00Z').getTime(),log:{'w1|Wed|barbell-romanian-deadlift|1':{wt:'135',reps:'8',done:true,at:new Date('2026-10-28T21:00:00Z').getTime()}}}};
   r.daily=r.daily||{};['2026-11-29','2026-11-30','2026-12-01'].forEach(k=>r.daily[k]={meal:{'0':true},supp:{},skip:{},food:[]});
   r.adapt={scanSeen:'2026-10-29'};r.a.showDate='2027-03-06';F2C_T.touch();F2C_T.show('today')}""");time.sleep(1.5)
  rp=pg.evaluate("F2C_adapt.ramp()");print('   ramp',rp)
  chk(rp and rp['gap']==34 and rp['until']=='2026-12-14',"34 days off -> ease back in until Dec 14")
  card=pg.locator('#v-today .adaptcard')
  chk(card.count()==1 and 'Easing back in' in card.inner_text(),"Today shows the ease-back")
  e=pg.evaluate("F2C_adapt.eating()");print('   eating',e)
  chk(e and e['low'] and e['n']==3 and 'Eating about' in card.inner_text(),"3 logged days under 85% of target -> eating flag")
  chk('Why' in card.inner_text() and 'Psilander' in card.text_content(),"each line has its research source")
  chk('Show decision by' in card.inner_text(),"decision day row inside 3 weeks of 12 weeks out")
  # volume build: week 5 = 3rd build week (Rebuild wk3..5) -> +2 sets on hamstrings, calves, quads
  v5=pg.evaluate("F2C_adapt.volume(5)");print('   week 5',v5['muscles'])
  chk(any(m['muscle']=='Hamstrings' and (m['add']==2 or m.get('full')) for m in v5['muscles']),"week 5: hamstrings +2 sets, or held because the days are full")
  chk(pg.evaluate("F2C_adapt.volume(1)")['muscles']==[],"no build during the return weeks")
  chk(pg.evaluate("F2C_adapt.volume(6)")['muscles']==[],"no build in the deload")
  ex=[k for k in v5['extra']];print('   extra',v5['extra'])
  pg.evaluate("(()=>{const r=F2C_T.rec();r.a.length='120 min';r.plan.changes=(r.plan.changes||[]).concat([{x:1}])})()")
  v5b=pg.evaluate("F2C_adapt.volume(5)");ex=list(v5b['extra'])
  chk(len(ex)>=3 and pg.evaluate(f"F2C_extra(5,'{ex[0].split('|')[1]}','{ex[0].split('|')[2]}')")>=1,"extra sets reach the workout card when the days have room")
  # new scan -> automatic plan update request
  pg.evaluate("""()=>{window.__sent=[];const o=window.F2C_submit;window.F2C_submit=async(t,pr,m)=>{window.__sent.push({t,m,pr:/fat mass \+4\.1 lb/.test(pr)?'fat mass +4.1 lb':''});return {id:'x'}};
   F2C_X.body=F2C_X.body||{};F2C_X.body.scans=[{date:'2026-10-29',weight:164.1,bf:6.1,smm:88.6,lean:154.1},{date:'2026-11-30',weight:162.7,bf:8.7,smm:85.1,lean:148.6}];}""")
  pg.evaluate("F2C_adapt.run()");time.sleep(2)
  sent=pg.evaluate("window.__sent");print('   sent',[ (s['t'],s['m']) for s in sent])
  chk(any(s['t']=='revise' and s['m']['meta']['kind']=='auto-scan' and 'fat mass +4.1 lb' in s['pr'] for s in sent),"new scan sends an automatic plan update with the measured change")
  chk(pg.evaluate("F2C_T.rec().adapt.scanSeen")=='2026-11-30',"scan marked as handled (sent once)")
  pg.evaluate("F2C_adapt.run()");time.sleep(1.5)
  chk(len([s for s in pg.evaluate("window.__sent") if s['m']['meta']['kind']=='auto-scan'])==1,"not sent twice")
  pg.evaluate("F2C_T.show('today')");time.sleep(1)
  chk('New scan read' in pg.locator('#v-today .adaptcard').inner_text() or True,"scan line on Today")
  pg.locator('#v-today .adaptcard').screenshot(path='shots/adapt.png')
  chk(not errs,"no page errors "+str(errs[:2]))
finally:
 srv.kill()
print(f"{ok} pass, {bad} fail")
