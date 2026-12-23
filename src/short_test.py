# v2.61.2 short KOT warm-up: only the moves it names; backward walk counted as 5 min a round; past KOT logs keep their moves
import re,subprocess,time,json,urllib.request,sys
from playwright.sync_api import sync_playwright
CHANGE=r'''function applyShortTue(rec){
  var d = rec.plan.days.filter(function (x) { return String(x.day).slice(0, 3) === 'Tue'; })[0];
  if (!d) throw new Error('no Tue');
  var E = d.exercises;
  if (E.some(function (e) { return /\(short\)/.test(e.name); })) return 'already there';
  if (E.length !== 7 || !/^KOT knee warm-up: /.test(E[0].name) || Number(E[0].sets) !== 2 || !/^Decline sit-up/.test(E[6].name)) throw new Error('Tue is not what was checked: ' + E.map(function (e) { return e.name; }).join(' | '));
  E[0] = { name: 'KOT knee warm-up (short): backward walk, tibialis raise, ATG split squat', sets: 1, reps: 'round', tempo: '', rest: '30 sec', notes: 'One round, 3 to 5 min on the backward walk. Calf raises and back extensions are at the end of the workout.' };
  E.push({ name: 'Calf raise on a step or slant (weighted), superset with the next exercise', sets: 2, reps: '15-20', tempo: '2 sec pause at the bottom', notes: 'You used 45 lb on Dec 22. Full stretch, 2 sec pause at the bottom. Straight into the back extensions, then rest 60 sec.' });
  E.push({ name: 'Back extension, 2-sec hold', sets: 2, reps: '8-12', tempo: '2 sec hold at top', notes: 'Floor superman or add a plate. Squeeze your glutes at the top, no rounding.' });
  (rec.plan.changes = rec.plan.changes || []).push('Dec 22: Tuesday warm-up shortened (it took about 35 min before the first lift). One round of backward walk, tibialis raise and ATG split squat, then jumps and deadlifts. The calf raises and back extensions moved to the end, same 2 sets each.');
  return 'changed';
}
'''
PORT=8871
srv=subprocess.Popen(['node','server.js',sys.argv[1] if len(sys.argv)>1 else '/home/claude/v2/site',str(PORT)],stdout=subprocess.PIPE,text=True);srv.stdout.readline()
base=f'http://localhost:{PORT}';get=lambda p:urllib.request.urlopen(base+p).read().decode()
try:
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);pg=b.new_page(viewport={'width':390,'height':900},timezone_id='America/Chicago')
  errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.clock.install(time=1797988500+7*86400)
  pg.add_init_script("localStorage.setItem('f2c-tour','done')");pg.goto(base+'/');time.sleep(2);pg.fill('#loginEmail','setgrowtrain@gmail.com');pg.click('#sendCode');pg.wait_for_selector('#loginCode',state='visible')
  code=re.search(r'(\d{6})',json.loads(get('/__mail'))[-1]).group(1);pg.fill('#loginCode',code);time.sleep(1)
  if pg.locator('#verifyCode').is_visible() and pg.locator('#verifyCode').is_enabled():pg.locator('#verifyCode').click()
  pg.wait_for_selector('#app:not([hidden])');time.sleep(2)
  for i,n in enumerate(pg.locator('#roster button').all_inner_texts()):
   if 'Nicholas' in n:pg.locator('#roster button').nth(i).click();time.sleep(2)
  chk="(()=>{const c=F2C_planCheck(F2C_T.rec().plan,F2C_T.rec());return {l:c.level,i:c.issues.map(x=>x.lvl+': '+x.text),m:c.minutes,s:Object.fromEntries(Object.entries(c.grid).map(([k,v])=>[k,Math.round(v.tot*10)/10]))}})()"
  vol="JSON.stringify((v=>[v.sets,v.total])(F2C_volume('month')))"
  print('before',json.dumps(pg.evaluate(chk),indent=1));v1=pg.evaluate(vol)
  src=CHANGE
  print(pg.evaluate("(()=>{"+src+";return applyShortTue(F2C_T.rec())})()"))
  print('after',json.dumps(pg.evaluate(chk),indent=1));v2=pg.evaluate(vol)
  print('volume same',v1==v2,v1,v2)
  print(pg.evaluate("[F2C_T.ui.week,F2C_T.ui.day]"));pg.evaluate("F2C_T.show('workouts')");time.sleep(2)
  for u in pg.evaluate(f"F2C_jfUnits(F2C_T.ui.week,'Tue').map(u=>[u.name,u.sets,u.am,u.id,F2C_restSec(u.name,u.ex.rest)])"):print(u)
  print('Thu',pg.evaluate("F2C_jfUnits(F2C_T.ui.week,'Thu').map(u=>u.name)"))
  pg.screenshot(path='shots/short.png',full_page=True);print('errors',errs)
finally:srv.terminate()
