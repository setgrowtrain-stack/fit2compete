# v2.52: phone copy with an older plan but newer taps -> server plan wins, phone entries kept, saved without conflict loss
import re,subprocess,time,json,urllib.request
from playwright.sync_api import sync_playwright
PORT=8837
srv=subprocess.Popen(['node','server.js','/home/claude/v2/site',str(PORT)],stdout=subprocess.PIPE,text=True);srv.stdout.readline()
base=f'http://localhost:{PORT}';get=lambda p:urllib.request.urlopen(base+p).read().decode()
ok=0;bad=0
def chk(c,m):
 global ok,bad
 print(('PASS ' if c else 'FAIL ')+m);ok+=bool(c);bad+=(not c)
NID='amw7jxsct43ruw'
try:
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);ctx=b.new_context(viewport={'width':412,'height':860});pg=ctx.new_page()
  errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.add_init_script("localStorage.setItem('f2c-tour','done')");pg.goto(base+'/');time.sleep(2);pg.fill('#loginEmail','setgrowtrain@gmail.com');pg.click('#sendCode');pg.wait_for_selector('#loginCode',state='visible')
  code=re.search(r'(\d{6})',json.loads(get('/__mail'))[-1]).group(1);pg.fill('#loginCode',code);time.sleep(1)
  if pg.locator('#verifyCode').is_visible() and pg.locator('#verifyCode').is_enabled():pg.locator('#verifyCode').click()
  pg.wait_for_selector('#app:not([hidden])');time.sleep(3)
  srvrev=pg.evaluate(f"athletes['{NID}'].rev")
  # make the phone copy stale: older rev, old plan (a calf raise on Wed), newer 'updated', and a new set + check-off
  pg.evaluate(f"""(()=>{{const r=athletes['{NID}'];
   r.rev=r.rev-1;const wed=r.plan.days.find(d=>d.day.startsWith('Wed'));wed.exercises.push({{name:'Single-leg dumbbell calf raise (on a step)',sets:3,reps:'10-15'}});
   r.log=r.log||{{}};r.log['w2|Wed|seated-dumbbell-overhead-press|1']={{wt:'50',reps:'9',done:true}};r.daily=r.daily||{{}};const k=F2C_localDay();r.daily[k]=r.daily[k]||{{meal:{{}},supp:{{}}}};r.daily[k].supp=Object.assign(r.daily[k].supp||{{}},{{'test-pill@7:00 AM':true}});
   r.updated=Date.now()+60000;r.saved=false;saveLocal()}})()""")
  pg.reload();time.sleep(6)
  r=pg.evaluate(f"athletes['{NID}']")
  wed=[e['name'] for d in r['plan']['days'] if d['day'].startswith('Wed') for e in d['exercises']]
  chk(not any('calf' in n.lower() for n in wed),"server plan wins: no calf raise on Wednesday")
  chk(r['log'].get('w2|Wed|seated-dumbbell-overhead-press|1',{}).get('wt')=='50',"phone's logged set kept")
  chk(any(v.get('supp',{}).get('test-pill@7:00 AM') for v in r['daily'].values()),"phone's check-off kept")
  time.sleep(3)
  # what reached the server
  pg.evaluate("athletes={}");sv=pg.evaluate(f"(async()=>{{const x=await gs('listAthletes',TOKEN);return x.athletes.find(a=>a.id==='{NID}')}})()")
  sw=[e['name'] for d in sv['plan']['days'] if d['day'].startswith('Wed') for e in d['exercises']]
  chk(sv['rev']>srvrev and sv['log'].get('w2|Wed|seated-dumbbell-overhead-press|1',{}).get('wt')=='50' and not any('calf' in n.lower() for n in sw),f"saved to the server: rev {srvrev} -> {sv['rev']}, set kept, new plan kept")
  # conflict path: server moves on while the phone has unsaved taps
  m=pg.evaluate("""(()=>{const remote={id:'x',rev:9,plan:{days:[{day:'Wed',exercises:[{name:'A'}]}]},log:{a:{wt:'1'}},daily:{d:{supp:{p:true}}},other:[{id:'o1',what:'x'}]};
   const local={id:'x',rev:8,plan:{days:[{day:'Wed',exercises:[{name:'A'},{name:'Calf'}]}]},log:{b:{wt:'2'}},daily:{d:{meal:{0:true}}},other:[{id:'o2',what:'y'}]};
   return F2C_mergeRec(remote,local)})()""")
  chk(m['rev']==9 and len(m['plan']['days'][0]['exercises'])==1 and set(m['log'])=={'a','b'} and m['daily']['d'].get('supp',{}).get('p') and m['daily']['d'].get('meal',{}).get('0') and len(m['other'])==2,"merge keeps server plan and both sides' entries")
  chk(not errs,"no page errors "+str(errs[:2]))
finally:
 srv.terminate();print(f"{ok} passed, {bad} failed")
