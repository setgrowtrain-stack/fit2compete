/* ===== v2.27 Sports hub (NASM PES + CSNC playbooks) =====
   One row on Today per sport the athlete plays (intake "sport" plus "otherSports"). Each opens a sheet with:
   season and next competition, performance tests to log (sport-specific, from the PES test battery) with best and last,
   personal records (event marks or lifts), fueling by day type and a game/meet-day timeline in grams for their weight,
   a sweat-rate calculator, and injury prevention for that sport. Youth rules applied (no caffeine, no weight cutting).
   Stored in the athlete record: r.sportHub = {"<sport>": {season, next, tests:{key:[{d,v}]}, prs:[{d,ev,mark}]}}. */
(function(){
const e_=s=>esc(s==null?"":String(s));
const R=()=>window.F2C_T&&F2C_T.rec&&F2C_T.rec();
const DAY=864e5;
const ds=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const today=()=>ds(new Date());
const parse=s=>{const m=/^(\d{4})-(\d\d)-(\d\d)/.exec(String(s||""));return m?new Date(+m[1],+m[2]-1,+m[3],12):null};
const fmt=d=>d.toLocaleDateString("en-US",{month:"short",day:"numeric"});
const ro=r=>!!(r&&r.readOnly);
const youth=r=>{const a=r.a||{};return +a.age>0&&+a.age<18};

/* Tests: [key,label,unit,lowerIsBetter,how]. Times may be typed as m:ss. */
const T={
 y10:["y10","10-yard sprint","s",1,"From a 3-point or 2-point start, best of 2"],
 y40:["y40","40-yard dash","s",1,"Hand or laser timed, best of 2"],
 y60:["y60","60-yard sprint","s",1,"Baseball standard, best of 2"],
 m100:["m100","100 m (practice or meet)","s",1,"Fully timed if possible"],
 vert:["vert","Vertical jump","in",0,"Standing, best of 3"],
 broad:["broad","Standing long jump","in",0,"Two feet, stick the landing, best of 3"],
 pro:["pro","Pro-agility (5-10-5)","s",1,"Best of 2, one each direction"],
 ttest:["ttest","T-test","s",1,"Best of 2"],
 mile15:["mile15","1.5-mile run","m:ss",1,"Flat course or track"],
 k5:["k5","5K time","m:ss",1,"Race or time trial"],
 beep:["beep","Beep test level","level",0,"20 m shuttle, last full level"],
 shuttle300:["shuttle300","300-yard shuttle","s",1,"6 x 50 yd and back, best of 2 with 5 min rest"],
 bench:["bench","Bench press reps (185 lb men, 95 lb women)","reps",0,"Or your own fixed weight; keep it the same each time"],
 pushup:["pushup","Push-ups in 60 s","reps",0,"Full range, chest to fist height"],
 pullup:["pullup","Pull-ups","reps",0,"Dead hang to chin over bar"],
 grip:["grip","Grip strength (best hand)","kg",0,"Hand dynamometer"],
 mbOH:["mbOH","Overhead backward med ball throw (3 kg)","ft",0,"Best of 3"],
 mbRot:["mbRot","Rotational med ball throw (3 kg)","ft",0,"Each side, record the better"],
 swim50:["swim50","50 free (or main event) time","s",1,"Push or dive, note which"],
 sitreach:["sitreach","Sit-and-reach","in",0,"Best of 3"]};
const t=(...k)=>k.map(x=>T[x]);

/* Sport profiles. energy: power | mixed | endurance. prs: label for the personal-record log or null. */
const DEF={energy:"mixed",tests:t("y10","vert","broad","pro"),prs:null,inj:["Ankle sprains and knee ligaments (ACL)","Hamstring and groin strains"],prev:["10 to 15 minute neuromuscular warm-up before every practice: jog, skips, landing and cutting drills, single-leg balance","Nordic hamstring curls and Copenhagen planks twice a week","Strength train 2 to 3 times a week year-round, lighter in season"]};
const P={
 "Football":{energy:"mixed",tests:t("y10","y40","pro","vert","broad","bench"),inj:["Knee ligaments (ACL, MCL) and ankle sprains","Hamstring strains","Shoulder (AC joint, dislocation)","Concussion: any head hit with symptoms means no return that day and a doctor's clearance"],prev:["Neuromuscular warm-up with landing, cutting and deceleration","Nordic hamstring curls twice a week","Neck and upper-back strength","Heat: hydrate and follow heat-index rules in August practices"]},
 "Basketball":{energy:"mixed",tests:t("y10","vert","pro","ttest","beep"),inj:["Ankle sprains","Knee (ACL, patellar tendon)","Finger and hand"],prev:["Landing mechanics and single-leg balance in every warm-up","Ankle and calf strength, consider bracing after a sprain","Patellar tendon care: progressive loading, watch jump volume"]},
 "Baseball":{energy:"power",tests:t("y10","y60","vert","broad","mbRot","grip"),inj:["Throwing shoulder and elbow (UCL)","Hamstring strains","Hand and wrist"],prev:["Arm care: rotator cuff and scapula work 3 times a week","Follow pitch counts and rest days; no year-round pitching","Throwing progression after any time off"]},
 "Softball":{energy:"power",tests:t("y10","y60","vert","broad","mbRot","grip"),inj:["Shoulder and elbow","Knee and ankle","Hamstring strains"],prev:["Arm care: rotator cuff and scapula work 3 times a week","Pitch-count and rest guidelines for pitchers","Landing and cutting in warm-ups"]},
 "Soccer":{energy:"mixed",tests:t("y10","y40","pro","vert","beep"),inj:["Knee ligaments (ACL), especially girls","Ankle sprains","Hamstring and groin strains","Concussion"],prev:["FIFA 11+ style neuromuscular warm-up before every practice","Nordic hamstring curls and Copenhagen planks","Build running volume gradually in pre-season"]},
 "Volleyball":{energy:"power",tests:t("vert","broad","pro","ttest"),inj:["Ankle sprains","Patellar tendon (jumper's knee)","Shoulder"],prev:["Landing mechanics; track jump counts","Shoulder and rotator cuff strength","Ankle balance work"]},
 "Track and field":{energy:"by event",tests:null,prs:"Event PRs (event and mark)",inj:["Hamstring strains (sprinters, hurdlers)","Shin splints and stress fractures (distance)","Achilles and calf","Jumpers: knee and ankle; throwers: shoulder, elbow, back"],prev:["Sprint warm-up: drills, strides, build-ups before max speed","Nordic hamstring curls; calf and foot strength","Add mileage or volume about 10% a week at most","Spikes only on the track; rotate shoes"]},
 "Cross country / distance running":{energy:"endurance",tests:t("mile15","k5","beep"),prs:"Race PRs (distance and time)",inj:["Shin splints and stress fractures","Achilles, plantar fascia, knee (runner's knee)","Low energy availability: missed periods, frequent injuries"],prev:["Increase weekly mileage about 10% at most, with a down week every 3 to 4","Strength training 2 times a week (calves, hips, core)","Eat enough: fuel every run day; girls with missed periods see a doctor"]},
 "Swimming":{energy:"by event",tests:t("swim50","pullup","vert"),prs:"Event PRs (event and time)",inj:["Shoulder (swimmer's shoulder)","Low back (butterfly, breaststroke)","Knee (breaststroke)"],prev:["Rotator cuff and scapula strength","Limit paddle use when the shoulder is sore","Dryland core and hip work"]},
 "Wrestling":{energy:"mixed",tests:t("pullup","pushup","grip","shuttle300"),inj:["Shoulder and elbow","Knee","Neck","Skin infections"],prev:["Neck and grip strength","No crash dieting or dehydration to make weight: follow certified weight rules and lose slowly","Clean gear and skin checks"]},
 "Hockey":{energy:"mixed",tests:t("y10","vert","broad","pro"),inj:["Groin and hip strains","Shoulder (AC joint)","Concussion"],prev:["Copenhagen planks and hip strength","Off-ice sprint and conditioning"]},
 "Lacrosse":{energy:"mixed",tests:t("y10","y40","pro","beep"),inj:["Knee ligaments and ankle","Hamstring","Concussion"],prev:["Neuromuscular warm-up","Nordic hamstring curls"]},
 "Rugby":{energy:"mixed",tests:t("y10","y40","pro","bench","beep"),inj:["Shoulder","Knee and ankle","Concussion"],prev:["Neck and shoulder strength","Tackle technique and graded contact"]},
 "Tennis":{energy:"mixed",tests:t("ttest","pro","y10","vert","grip"),inj:["Shoulder and elbow (tennis elbow)","Ankle and knee","Low back"],prev:["Rotator cuff and forearm strength","Lateral movement and landing work","Heat and hydration plan for long matches"]},
 "Pickleball":{energy:"mixed",tests:t("ttest","pro","grip"),inj:["Achilles and calf","Ankle sprains","Elbow and shoulder","Falls (older players)"],prev:["Calf and Achilles strength","Balance work","Proper court shoes"]},
 "Golf":{energy:"power",tests:t("mbRot","vert","grip"),inj:["Low back","Elbow","Wrist","Shoulder"],prev:["Hip and upper-back mobility","Core anti-rotation strength","Warm up before the first tee"]},
 "Boxing / MMA / martial arts":{energy:"mixed",tests:t("pushup","pullup","grip","shuttle300"),inj:["Hand and wrist","Shoulder","Concussion","Knee"],prev:["Neck strength","Hand wraps and proper gloves","No extreme weight cuts or dehydration"]},
 "Gymnastics / cheer / dance":{energy:"power",tests:t("vert","broad","pullup","sitreach"),inj:["Wrist","Low back","Ankle and Achilles","Low energy availability"],prev:["Wrist and core strength","Landing mechanics","Eat enough; watch for missed periods and disordered eating"]},
 "Powerlifting":{energy:"power",tests:t("vert","broad"),prs:"Lift PRs (squat, bench, deadlift)",inj:["Low back","Shoulder","Hip and knee"],prev:["Technique and warm-up sets before heavy work","Deload every 4 to 6 weeks","Upper back and rotator cuff work"]},
 "Olympic weightlifting":{energy:"power",tests:t("vert","broad"),prs:"Lift PRs (snatch, clean and jerk)",inj:["Wrist","Knee","Shoulder","Low back"],prev:["Mobility for overhead and front rack","Technique work at lighter loads","Deloads"]},
 "CrossFit / functional fitness":{energy:"mixed",tests:t("mile15","pullup","pushup","vert"),prs:"Benchmark workouts and lifts",inj:["Shoulder","Low back","Knee"],prev:["Scale volume of high-rep gymnastics","Technique before speed"]},
 "Hyrox / obstacle racing":{energy:"endurance",tests:t("k5","pushup","pullup","grip"),prs:"Race times",inj:["Calf and Achilles","Knee","Low back"],prev:["Build running volume gradually","Grip and carry strength"]},
 "Triathlon / cycling":{energy:"endurance",tests:t("k5","mile15"),prs:"Race and split times",inj:["Knee","Low back","Neck","Overuse injuries"],prev:["Bike fit","Strength twice a week","Increase volume gradually"]}};
const EV={sprint:t("y10","y40","m100","vert","broad","mbOH"),distance:t("mile15","k5","beep"),throws:t("mbOH","mbRot","broad","vert"),jumps:t("y10","vert","broad","m100")};
function profile(sport,r){const p=Object.assign({},DEF,P[sport]||{});
 if(!p.tests){const pos=((r.a||{}).position||[]).join(" ")+" "+((r.a||{}).otherSportsDetail||"");
  const dist=/distance|middle|3,000|mile|800|cross|1500|1600|3000|3200|5000|steeple|5k|10k/i.test(pos),thr=/throw|shot|discus|javelin/i.test(pos),jmp=/jump/i.test(pos);
  p.tests=dist&&!/sprint|\b(100|200|400) ?m\b|hurdle/i.test(pos)?EV.distance:thr?EV.throws:jmp&&!/sprint/i.test(pos)?EV.jumps:EV.sprint;
  if(dist)p.energyNote="Distance events: aerobic base, threshold work and enough carbs on long days.";else p.energyNote="Sprints, hurdles, jumps and throws: short all-out efforts with full rest; speed and power before fatigue."}
 return p}

function sports(r){const a=r.a||{};if(!Array.isArray(a.focus)||!a.focus.some(f=>/sport/i.test(f)))return [];
 const out=[];if(a.sport&&a.sport!=="Other")out.push(a.sport);else if(a.sport==="Other"&&a.sportOther)out.push(a.sportOther);
 (Array.isArray(a.otherSports)?a.otherSports:[]).forEach(s=>{if(s&&!out.includes(s))out.push(s)});return out}
function H(r,s){r.sportHub=r.sportHub||{};const h=r.sportHub[s]=r.sportHub[s]||{};h.tests=h.tests||{};h.prs=Array.isArray(h.prs)?h.prs:[];
 if(!h.season&&s===(r.a||{}).sport&&(r.a||{}).season)h.season=r.a.season;return h}

const toNum=(v,unit)=>{v=String(v||"").trim();if(!v)return null;if(unit==="m:ss"||/:/.test(v)){const m=/^(\d+):(\d{1,2}(?:\.\d+)?)$/.exec(v);return m?+m[1]*60+ +m[2]:null}const n=parseFloat(v);return isFinite(n)?n:null};
const show=(n,unit)=>n==null?"":unit==="m:ss"?Math.floor(n/60)+":"+String(Math.round(n%60)).padStart(2,"0"):String(Math.round(n*100)/100);
function bestOf(list,lower){if(!list||!list.length)return null;return list.reduce((b,x)=>b==null||(lower?x.v<b.v:x.v>b.v)?x:b,null)}

/* Fueling numbers for this athlete's weight (CSNC playbook). */
function fuel(r,p){const kg=(+(r.a||{}).weight||160)/2.2046,g=x=>Math.round(kg*x/5)*5;const end=p.energy==="endurance";
 return {kg,rows:[["Rest or light day",`${g(3)} to ${g(5)} g`,`${g(1.6)} to ${g(2)} g`],["Normal practice",`${g(5)} to ${g(end?7:6)} g`,`${g(1.6)} to ${g(2)} g`],["Hard or double day",`${g(end?8:6)} to ${g(end?10:8)} g`,`${g(1.7)} to ${g(2.2)} g`],["Game, meet or race day",`${g(6)} to ${g(end?10:8)} g`,`${g(1.6)} to ${g(2)} g`]],
  pre:`${g(1)} to ${g(2.5)} g`,post:`${g(1.2)} g`,prot:`${Math.max(20,Math.min(40,g(0.3)))} to 40 g`}}

function sheet(sport){const r=R(),el=document.createElement("div");el.className="sporthub";if(!r)return el;const p=profile(sport,r),h=H(r,sport),dis=ro(r)?" disabled":"",y=youth(r),f=fuel(r,p);
 const nx=parse(h.next),dn=nx?Math.round((nx-new Date().setHours(12,0,0,0))/DAY):null;
 let x=`<div class="sheet"><span class="label">${e_(h.season||"Season not set")}</span><h3>${nx&&dn>=0?(dn===0?"Competition today":`Next competition in ${dn} day${dn===1?"":"s"}`):"No competition date set"}</h3>
  <div class="spform"><label>Season<select data-sphub="season"${dis}>${["","Off-season","Pre-season","In-season","Post-season / recovering","No set season"].map(o=>`<option${o===h.season?" selected":""}>${o}</option>`).join("")}</select></label>
  <label>Next game, meet or race<input type="date" data-sphub="next" value="${e_(h.next||"")}"${dis}></label></div>
  <p class="small muted">${e_(({"Off-season":"Off-season: build strength, muscle where it helps, and fix movement problems. Most volume of the year.","Pre-season":"Pre-season: turn strength into power and speed; sport-specific conditioning ramps up.","In-season":"In-season: 1 to 2 short strength sessions a week to keep strength and power; protect recovery and sleep.","Post-season / recovering":"Post-season: 2 to 4 weeks of active rest; get any injuries checked."})[h.season]||"Set your season so training and fueling match it.")}</p>
  ${p.energyNote?`<p class="small">${e_(p.energyNote)}</p>`:""}</div>`;

 x+=`<div class="sheet"><span class="label">Performance tests</span><p class="small muted">Test every 4 to 8 weeks, same place and setup. Compare with your own past results first.</p>${p.tests.map(([k,l,unit,lower,how])=>{const L=h.tests[k]||[],b=bestOf(L,lower),last=L[L.length-1],prev=L[L.length-2];
  const trend=last&&prev?(lower?last.v<prev.v:last.v>prev.v)?"up":(last.v===prev.v?"same":"down"):null;
  return `<div class="sptest"><div><b>${e_(l)}</b><small>${e_(how)}</small>${b?`<small>Best ${show(b.v,unit)} ${unit==="m:ss"?"":unit} (${e_(b.d)})${last&&last!==b?` · last ${show(last.v,unit)}`:""}${trend?` <i class="sptr ${trend}">${trend==="up"?"▲ better":trend==="down"?"▼ slower or lower":"="}</i>`:""}</small>`:""}</div>
   <span class="spin"><input type="text" inputmode="decimal" placeholder="${unit}" data-spt="${k}" data-unit="${unit}"${dis}><button class="btn small" type="button" data-sptsave="${k}"${dis}>Log</button></span></div>`}).join("")}</div>`;

 if(p.prs){x+=`<div class="sheet"><span class="label">${e_(p.prs)}</span>${h.prs.length?`<table class="small">${h.prs.slice().reverse().slice(0,12).map(q=>`<tr><td>${e_(q.d)}</td><td>${e_(q.ev)}</td><td><b>${e_(q.mark)}</b></td></tr>`).join("")}</table>`:`<p class="small muted">None logged yet.</p>`}
  <div class="spin"><input type="text" placeholder="Event or lift" id="spPrEv"${dis}><input type="text" placeholder="Mark or time" id="spPrMark"${dis}><button class="btn small" type="button" data-spprsave${dis}>Add</button></div></div>`}

 x+=`<div class="sheet"><span class="label">Fueling for ${Math.round(f.kg*2.2046)} lb</span><table class="small sptab"><tr><th>Day</th><th>Carbs</th><th>Protein</th></tr>${f.rows.map(rw=>`<tr><td>${rw[0]}</td><td>${rw[1]}</td><td>${rw[2]}</td></tr>`).join("")}</table>
  <p class="small"><b>Game, meet or race day</b></p><ul class="small">
  <li>3 to 4 hours before: a normal meal with ${f.pre} carbs, lower in fat and fiber (rice or pasta, chicken, fruit).</li>
  <li>30 to 60 minutes before: a small carb snack if hungry (banana, crackers, sports drink). Water to pale urine.</li>
  <li>During events over an hour: 30 to 60 g carbs an hour (sports drink, chews, fruit); over 2.5 hours, up to 90 g.</li>
  <li>Between heats or games: small, familiar snacks and fluids; nothing new on competition day.</li>
  <li>After: ${f.prot} protein and about ${f.post} carbs within the first hour, then a normal meal.</li>
  ${y?`<li>Under 18: no caffeine or pre-workout products, no weight cutting.</li>`:`<li>Caffeine is optional: 3 to 6 mg per kg 30 to 60 minutes before, only if you've tried it in practice.</li>`}</ul>
  <p class="small muted">Energy warning signs (missed periods, frequent injuries or illness, losing weight fast, always tired) mean eat more and tell your coach.</p></div>`;

 x+=`<div class="sheet"><span class="label">Sweat rate</span><p class="small muted">Weigh before and after a practice in the same clothes, no shoes.</p>
  <div class="spform"><label>Before (lb)<input type="number" step="0.1" id="swPre"></label><label>After (lb)<input type="number" step="0.1" id="swPost"></label><label>Drank during (oz)<input type="number" id="swDrink"></label><label>Minutes<input type="number" id="swMin"></label></div>
  <button class="btn small" type="button" data-sweat>Work it out</button><p class="small" id="swOut">${h.sweat?e_(h.sweat):""}</p></div>`;

 x+=`<div class="sheet"><span class="label">Stay healthy: ${e_(sport)}</span><p class="small"><b>Most common injuries</b></p><ul class="small">${p.inj.map(i=>`<li>${e_(i)}</li>`).join("")}</ul>
  <p class="small"><b>Prevention</b></p><ul class="small">${p.prev.map(i=>`<li>${e_(i)}</li>`).join("")}</ul><p class="small muted">Sharp pain, swelling or pain that changes how you move: stop and see a doctor or athletic trainer. Mark it on the Body tab so your plan works around it.</p></div>`;
 el.innerHTML=x;return el}

function rowHtml(){const r=R();if(!r)return "";const list=sports(r);if(!list.length)return "";
 return `<div class="pilist sportcard">${list.map(s=>{const h=(r.sportHub||{})[s]||{},nx=parse(h.next),dn=nx?Math.round((nx-new Date().setHours(12,0,0,0))/DAY):null;
  const season=h.season||(s===(r.a||{}).sport?(r.a||{}).season:"");const sub=[season,nx&&dn>=0?(dn===0?"competition today":`next competition in ${dn} day${dn===1?"":"s"}`):""].filter(Boolean).join(" · ")||"Tests, fueling and injury prevention";
  return `<button type="button" class="pirow" data-sportopen="${e_(s)}"><span class="piic"><svg viewBox="0 0 24 24" class="hic"><circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18"/></svg></span><span class="pitx"><b>${e_(s)}</b><small>${e_(sub)}</small></span><span class="pich"><svg viewBox="0 0 24 24" class="hic"><path d="M9 6l6 6-6 6"/></svg></span></button>`}).join("")}</div>`}

let cur=null;
function open(s){let hold=document.getElementById("sportHold");if(!hold){hold=document.createElement("div");hold.id="sportHold";hold.hidden=true;document.body.appendChild(hold)}
 hold.innerHTML="";const n=sheet(s);hold.appendChild(n);cur=s;if(window.F2C_pdOpen)F2C_pdOpen(s,[n],"",()=>{cur=null;const h=document.getElementById("sportHold");if(h)h.innerHTML="";redraw()})}
function reopen(){if(!cur)return;const box=document.querySelector("#pdBody .sporthub");if(box){const y=document.getElementById("pdBody").scrollTop;box.replaceWith(sheet(cur));document.getElementById("pdBody").scrollTop=y}}
function redraw(){const el=document.querySelector(".sportcard");if(el)el.outerHTML=rowHtml()||""}

document.addEventListener("click",e=>{const t=e.target;if(!t.closest)return;
 const o=t.closest("[data-sportopen]");if(o){open(o.dataset.sportopen);return}
 if(!cur)return;const r=R();if(!r)return;
 if(t.closest("[data-sweat]")){const v=id=>+(document.getElementById(id)||{}).value||0,pre=v("swPre"),post=v("swPost"),dr=v("swDrink"),mn=v("swMin");const out=document.getElementById("swOut");
  if(!pre||!post||!mn){if(out)out.textContent="Fill in before, after and minutes.";return}
  const lostOz=(pre-post)*16+dr,perHr=lostOz/(mn/60),pct=(pre-post)/pre*100,txt=`About ${Math.round(perHr)} oz of sweat an hour (${Math.round(perHr*29.57)} mL). You lost ${Math.round(pct*10)/10}% of your bodyweight${pct>2?": too much, drink more during practice":""}. After practice drink about ${Math.round((pre-post)*16*1.5)} oz with some salt or a sports drink. During long sessions aim for about ${Math.round(Math.min(perHr,32)*0.8)} oz an hour.`;
  if(out)out.textContent=txt;if(!ro(r)){H(r,cur).sweat=txt;F2C_T.touch()}return}
 if(ro(r))return;
 const ts=t.closest("[data-sptsave]");if(ts){const k=ts.dataset.sptsave,inp=document.querySelector(`[data-spt="${k}"]`),n=toNum(inp&&inp.value,inp&&inp.dataset.unit);if(n==null){if(inp)inp.focus();return}
  const h=H(r,cur);(h.tests[k]=h.tests[k]||[]).push({d:today(),v:n});F2C_T.touch();reopen();return}
 if(t.closest("[data-spprsave]")){const ev=(document.getElementById("spPrEv")||{}).value||"",mk=(document.getElementById("spPrMark")||{}).value||"";if(!ev.trim()||!mk.trim())return;
  const h=H(r,cur);h.prs.push({d:today(),ev:ev.trim().slice(0,60),mark:mk.trim().slice(0,30)});if(h.prs.length>100)h.prs=h.prs.slice(-100);F2C_T.touch();reopen();return}});
document.addEventListener("change",e=>{const t=e.target;if(!cur||!t.dataset||!t.dataset.sphub)return;const r=R();if(!r||ro(r))return;const h=H(r,cur);h[t.dataset.sphub]=t.value;
 if(t.dataset.sphub==="season"&&cur===(r.a||{}).sport)r.a.season=t.value;F2C_T.touch();reopen()});

const _te=window.F2C_todayExtras;window.F2C_todayExtras=function(){let h="";try{h=rowHtml()}catch(err){console.warn("[F2C] sport",err)}return h+(_te?_te.apply(this,arguments):"")};
window.F2C_sports={list:()=>{const r=R();return r?sports(r):[]},open,profile:s=>{const r=R();return r?profile(s,r):null},toNum};

const css=document.createElement("style");css.textContent=`
.sportcard{margin:10px 0}.sporthub .sheet{margin-bottom:10px}.sporthub h3{margin:4px 0 8px}.sporthub ul{margin:4px 0 8px;padding-left:18px}.sporthub li{margin:3px 0}
.spform{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0}.spform label{display:flex;flex-direction:column;gap:4px;font-size:.78rem;color:var(--muted)}
.spform input,.spform select,.spin input{background:var(--bg);color:var(--ink);border:1px solid var(--line);border-radius:10px;padding:8px;font:inherit;min-width:0}
.sptest{display:flex;justify-content:space-between;gap:10px;align-items:center;padding:9px 0;border-top:1px solid var(--line)}.sptest>div{display:flex;flex-direction:column;gap:2px;min-width:0}.sptest small{font-size:.72rem;color:var(--muted)}
.spin{display:flex;gap:6px;align-items:center}.sptest .spin input{width:72px}.sporthub>.sheet>.spin input{flex:1}
.sptr{font-style:normal;font-weight:800}.sptr.up{color:var(--wd-green)}.sptr.down{color:var(--wd-yellow)}
.sporthub table{width:100%;border-collapse:collapse}.sporthub td,.sporthub th{padding:5px 4px;text-align:left;border-top:1px solid var(--line)}`;
document.head.appendChild(css);
})();
