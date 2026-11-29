/* ===== v2.26 Contest prep (NASM PBC playbook) =====
   Shows for athletes whose body goal is "Bodybuilding / physique competition" and who set a show date.
   Today gets one row ("Contest prep · 14 weeks out · Prep") that opens a sheet with:
   timeline (phases worked back from the show date, stage weight estimate), weekly check-in (weight, waist, how they feel,
   front/side/back photos, rate-of-loss warning, sent to the coach), posing practice log, peak-week checklist (adults only)
   and post-show recovery. Stored in the athlete record: r.prep = {checkins:[], pose:{date:min}, peak:{key:1}, recov:{key:1}}. */
(function(){
const e_=s=>esc(s==null?"":String(s));
const R=()=>window.F2C_T&&F2C_T.rec&&F2C_T.rec();
const DAY=864e5;
const ds=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const today=()=>ds(new Date());
const parse=s=>{const m=/^(\d{4})-(\d\d)-(\d\d)/.exec(String(s||""));return m?new Date(+m[1],+m[2]-1,+m[3],12):null};
const fmt=d=>d.toLocaleDateString("en-US",{month:"short",day:"numeric"});
const COMP="Bodybuilding / physique competition";
function isComp(r){const a=(r&&r.a)||{};return Array.isArray(a.bodyGoals)&&a.bodyGoals.includes(COMP)}
function P(r){r.prep=r.prep||{};const p=r.prep;p.checkins=Array.isArray(p.checkins)?p.checkins:[];p.pose=p.pose||{};p.peak=p.peak||{};p.recov=p.recov||{};return p}
function ro(r){return !!(r&&r.readOnly)}
function youth(r){const a=r.a||{};return +a.age>0&&+a.age<18}
function fem(r){return /^f/i.test((r.a||{}).sex||"")}

/* Stage body fat by division (house defaults from the PBC playbook): men 4 to 6%, women 10 to 15%; bikini and wellness at the top. */
function stageBf(r){const d=String((r.a||{}).division||"").toLowerCase();
 if(fem(r)){if(/bikini|wellness/.test(d))return [12,15];if(/figure|physique/.test(d))return [10,13];if(/body/.test(d))return [9,12];return [10,15]}
 if(/men'?s physique|mens physique|^physique/.test(d))return [5,7];return [4,6]}
function lastScan(){const X=window.F2C_X;const s=((X&&X.body&&X.body.scans)||[]).filter(x=>x.confirmed!==false&&+x.lean>0);return s[s.length-1]||null}
function curWeight(r){const c=P(r).checkins.filter(x=>+x.wt>0);if(c.length)return +c[c.length-1].wt;const s=lastScan();if(s&&+s.weight)return +s.weight;return +(r.a||{}).weight||0}

/* Phases worked back from the show date. Loss at 0.75%/week (middle of the 0.5 to 1% range). */
function timeline(r){const show=parse((r.a||{}).showDate);if(!show)return null;
 const now=new Date();now.setHours(12,0,0,0);const days=Math.round((show-now)/DAY),weeks=Math.ceil(days/7);
 const s=lastScan(),w=curWeight(r),[lo,hi]=stageBf(r);let stage=null,need=null;
 if(s&&+s.lean>0){const lean=+s.lean;stage=[Math.round(lean/(1-lo/100)),Math.round(lean/(1-hi/100))];
  if(w>stage[1])need=Math.ceil(Math.log(stage[1]/w)/Math.log(1-0.0075))}
 const prepWeeks=Math.max(16,need||16);
 const prepStart=new Date(show-prepWeeks*7*DAY),peakStart=new Date(show-7*DAY),trial=new Date(show-21*DAY),recovEnd=new Date(+show+16*7*DAY);
 let phase;if(days<0)phase=-days<=16*7?"recovery":"offseason";else if(days<=7)phase="peak";else if(now>=prepStart)phase="prep";else phase="offseason";
 return {show,days,weeks,stage,need,prepWeeks,prepStart,peakStart,trial,recovEnd,phase,w,tooShort:need&&days>=0&&need>Math.max(0,weeks-1)}}
const PH={offseason:"Off-season",prep:"Prep (cutting)",peak:"Peak week",recovery:"Post-show recovery"};

/* Weekly average of morning weights in check-ins -> % change per week over the last two entries. */
function rate(r){const c=P(r).checkins.filter(x=>+x.wt>0);if(c.length<2)return null;const a=c[c.length-2],b=c[c.length-1];
 const wk=Math.max(1,(parse(b.date)-parse(a.date))/(7*DAY));return (b.wt-a.wt)/a.wt*100/wk}
function rateMsg(r,t){const x=rate(r);if(x==null)return null;const v=Math.round(x*100)/100;
 if(t&&t.phase==="prep"){if(x<-1)return {c:"var(--wd-red)",t:`Losing ${Math.abs(v)}% a week. Faster than 1% a week costs muscle: add about 100 to 200 calories (mostly carbs) and ask your coach.`};
  if(x>-0.5){const prev=P(r).checkins.filter(c=>+c.wt>0);const two=prev.length>=3&&((prev[prev.length-2].wt-prev[prev.length-3].wt)/prev[prev.length-3].wt*100)>-0.5;
   return {c:"var(--wd-yellow)",t:two?`Under 0.5% a week for two check-ins (${v}%). Your coach can trim about 100 to 200 calories or add a little activity.`:`${v}% this week. The target is 0.5 to 1% a week; one slow week is normal.`}}
  return {c:"var(--wd-green)",t:`Losing ${Math.abs(v)}% a week. Right in the 0.5 to 1% target.`}}
 return {c:"var(--ink)",t:`${v>0?"+":""}${v}% bodyweight a week.`}}

/* Posing: 3 times a week until 8 weeks out, then daily. */
function poseWeek(r){const p=P(r).pose;let n=0,min=0;for(let i=0;i<7;i++){const d=new Date(Date.now()-i*DAY);const m=+p[ds(d)]||0;if(m){n++;min+=m}}return {n,min}}
function poseTarget(t){return t&&t.days>=0&&t.days<=56?7:3}

const PEAK=[["trial","Trial run done 2 to 4 weeks out (same food, water and timing you plan to use)"],["taper","Training tapered: lighter volume, pump work only in the last days"],["cardio","Cardio cut way back or stopped so muscles refill"],["carbs","Carb plan confirmed with your coach (load only if you dieted low-carb)"],["water","Water: normal intake; at most a moderate cut the day before. Never stop drinking, never use diuretics"],["sleep","Sleep and stress plan for the week (music, staying busy, no last-minute changes)"],["tan","Tan, suit, jewelry and hair booked or packed"],["bag","Show bag packed: posing suit, oil, food and water for the day, robe, sandals, ID and federation card"],["checkin","Federation check-in time, place and weigh-in rules confirmed"]];
const RECOV=[["food","Raise calories toward maintenance over the first few weeks"],["protein","Keep protein high and loosen food choices"],["noscan","No scans or body-fat checks for the first 3 weeks; weigh less often"],["cardio","Cardio back to the minimum; let everyday activity return on its own"],["train","Back to a normal muscle-building program"],["mood","Watch mood and eating; tell your coach or a doctor if bingeing or body image worries show up"]];

function sheet(){const r=R();if(!r)return document.createElement("div");const t=timeline(r),p=P(r),dis=ro(r)?" disabled":"";const el=document.createElement("div");el.className="prepbox";
 if(!t){el.innerHTML=`<div class="sheet"><p>Add your show date in Settings › Your plan and answers to see your prep timeline.</p></div>`;return el}
 let h=`<div class="sheet"><span class="label">${t.days>=0?(t.days===0?"Show day":t.weeks+" week"+(t.weeks===1?"":"s")+" out"):"Show was "+fmt(t.show)}</span><h3>${e_(PH[t.phase])}</h3>`;
 h+=`<div class="prtl">${[["Prep starts",t.prepStart],["Trial peak",t.trial],["Peak week",t.peakStart],["Show",t.show],["Recovery through",t.recovEnd]].map(([l,d])=>`<div class="${+d<=Date.now()?"pass":""}"><b>${fmt(d)}</b><small>${l}</small></div>`).join("")}</div>`;
 if(t.phase!=="recovery"){if(t.stage)h+=`<p class="small">Estimated stage weight: <b>${t.stage[0]} to ${t.stage[1]} lb</b> (from your latest scan's lean mass at ${stageBf(r).join(" to ")}% body fat${(r.a||{}).division?" for "+e_(r.a.division):""}). Current: ${t.w||"?"} lb.</p>`;
 else h+=`<p class="small muted">Add a body scan to estimate your stage weight.</p>`;
 if(t.tooShort)h+=`<p class="small" style="color:var(--wd-red)">At a safe 0.5 to 1% a week you need about ${t.need} weeks to get there, and the show is ${t.weeks} weeks away. Think about a later show; cutting faster costs muscle.</p>`;
 h+=`<p class="small muted">Lose 0.5 to 1% of your bodyweight a week. Check in weekly with photos. The full rules come from your NASM bodybuilding course.</p>`}
 h+=`</div>`;

 if(t.phase!=="recovery"){const last=p.checkins[p.checkins.length-1],rm=rateMsg(r,t);
  h+=`<div class="sheet"><span class="label">Weekly check-in</span>${last?`<p class="small">Last: ${fmt(parse(last.date))}${+last.wt?" · "+last.wt+" lb":""}${+last.waist?" · waist "+last.waist+" in":""}</p>`:""}${rm?`<p class="small" style="color:${rm.c}"><b>${e_(rm.t)}</b></p>`:""}
  <div class="prform"><label>Average morning weight this week (lb)<input type="number" step="0.1" inputmode="decimal" id="prWt"${dis}></label><label>Waist at the belly button (in)<input type="number" step="0.1" inputmode="decimal" id="prWaist"${dis}></label>
  ${[["prEnergy","Energy"],["prHunger","Hunger"],["prSleep","Sleep"],["prMood","Mood"]].map(([id,l])=>`<label>${l}<select id="${id}"${dis}><option value="">-</option>${[1,2,3,4,5].map(n=>`<option>${n}</option>`).join("")}</select></label>`).join("")}
  ${fem(r)?`<label class="wide">Period this month<select id="prCycle"${dis}><option value="">-</option><option>Normal</option><option>Late or lighter</option><option>Missed</option></select></label>`:""}
  <label class="wide">Front, side and back photos (same light, same spot)<input type="file" accept="image/*" multiple id="prPhotos"${dis}></label>
  <label class="wide">Anything else (training, hunger, pain)<textarea id="prNote" rows="2"${dis}></textarea></label></div>
  <button class="btn" type="button" data-prsave${dis}>Save and send to my coach</button><p class="small muted" id="prSt">${e_(lastSt)}</p>
  ${p.checkins.length?`<details><summary class="small">All check-ins (${p.checkins.length})</summary><table class="small"><tr><th>Date</th><th>Weight</th><th>Waist</th><th>Energy</th></tr>${p.checkins.slice().reverse().map(c=>`<tr><td>${e_(c.date)}</td><td>${e_(c.wt||"")}</td><td>${e_(c.waist||"")}</td><td>${e_(c.energy||"")}</td></tr>`).join("")}</table></details>`:""}</div>`}

 if(t.phase!=="recovery"){const pw=poseWeek(r),tg=poseTarget(t),done=+p.pose[today()]||0;
  h+=`<div class="sheet"><span class="label">Posing practice</span><h3>${pw.n} of ${tg} days this week</h3><p class="small muted">${tg===7?"Inside 8 weeks: practice every day, including holding poses for a full minute.":"Practice at least 3 times a week; daily once you're 8 weeks out."}${pw.min?" "+pw.min+" minutes in the last 7 days.":""}</p>
  <div class="prpose">${[5,10,15,20].map(m=>`<button class="btn small${done===m?" on":""}" type="button" data-prpose="${m}"${dis}>${m} min today</button>`).join("")}${done?`<button class="linkbtn small" type="button" data-prpose="0"${dis}>Clear today</button>`:""}</div></div>`}

 if(t.phase!=="recovery"&&t.days<=28){if(youth(r))h+=`<div class="sheet"><span class="label">Peak week</span><p class="small">Under 18: no peak week changes. Eat and drink normally, keep training light the last few days, sleep well, and practice posing.</p></div>`;
  else{const n=PEAK.filter(([k])=>p.peak[k]).length;h+=`<div class="sheet"><span class="label">Peak week checklist</span><h3>${n} of ${PEAK.length} done</h3><p class="small muted">Optional. The best peak week may change nothing; never try to lose fat this week and never make big last-minute changes.</p>
   ${PEAK.map(([k,l])=>`<label class="prck"><input type="checkbox" data-prpeak="${k}"${p.peak[k]?" checked":""}${dis}><span>${e_(l)}</span></label>`).join("")}</div>`}}

 if(t.phase==="recovery"){const wk=Math.floor(-t.days/7)+1,n=RECOV.filter(([k])=>p.recov[k]).length;
  h+=`<div class="sheet"><span class="label">Post-show recovery · week ${wk}</span><h3>${n} of ${RECOV.length} in place</h3><p class="small muted">Recovery usually takes 2 to 6 months. Hunger, low energy and a pull to binge are normal; plan for them. No cheat days: raise food steadily instead.</p>
   ${RECOV.map(([k,l])=>`<label class="prck"><input type="checkbox" data-prrec="${k}"${p.recov[k]?" checked":""}${dis}><span>${e_(l)}</span></label>`).join("")}</div>`}
 el.innerHTML=h;return el}

function rowHtml(){const r=R();if(!r||!isComp(r))return "";const t=timeline(r);
 const sub=t?(t.days>=0?`${t.weeks} week${t.weeks===1?"":"s"} out · ${PH[t.phase]}`:`${PH[t.phase]} · show was ${fmt(t.show)}`):"Add your show date to see your timeline";
 const rm=t&&rateMsg(r,t);const dot=rm&&/red/.test(rm.c)?"var(--wd-red)":rm&&/yellow/.test(rm.c)?"var(--wd-yellow)":null;
 return `<div class="pilist prepcard"><button type="button" class="pirow" data-prepopen><span class="piic"><svg viewBox="0 0 24 24" class="hic"><path d="M8 21h8M12 17v4M7 4h10v4a5 5 0 0 1-10 0z"/><path d="M7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3"/></svg></span><span class="pitx"><b>Contest prep</b><small>${dot?`<i style="background:${dot}"></i>`:""}${e_(sub)}</small></span><span class="pich"><svg viewBox="0 0 24 24" class="hic"><path d="M9 6l6 6-6 6"/></svg></span></button></div>`}

let openNow=false,lastSt="";
function open(){let hold=document.getElementById("prepHold");if(!hold){hold=document.createElement("div");hold.id="prepHold";hold.hidden=true;document.body.appendChild(hold)}
 hold.innerHTML="";const n=sheet();hold.appendChild(n);openNow=true;if(window.F2C_pdOpen)F2C_pdOpen("Contest prep",[n],"",()=>{openNow=false;const h=document.getElementById("prepHold");if(h)h.innerHTML="";redraw()})}
function reopen(){if(!openNow)return;const box=document.querySelector("#pdBody .prepbox");if(box){const n=sheet();box.replaceWith(n)}}
function redraw(){const el=document.querySelector(".prepcard");if(el)el.outerHTML=rowHtml()||""}

async function save(){const r=R();if(!r||ro(r))return;const st=document.getElementById("prSt"),v=id=>{const x=document.getElementById(id);return x?x.value.trim():""};
 const c={date:today(),wt:+v("prWt")||null,waist:+v("prWaist")||null,energy:+v("prEnergy")||null,hunger:+v("prHunger")||null,sleep:+v("prSleep")||null,mood:+v("prMood")||null,cycle:v("prCycle")||null,note:v("prNote").slice(0,500)||null};
 if(!c.wt&&!c.waist&&!c.note){if(st)st.textContent="Add your weight, waist or a note first.";return}
 const p=P(r),files=[...((document.getElementById("prPhotos")||{}).files||[])].slice(0,6);c.photos=files.length;
 const i=p.checkins.findIndex(x=>x.date===c.date);if(i>=0)p.checkins[i]=c;else p.checkins.push(c);if(p.checkins.length>60)p.checkins=p.checkins.slice(-60);
 F2C_T.touch();if(st)st.textContent="Saved. Sending to your coach…";
 const t=timeline(r),rm=rateMsg(r,t),hist=p.checkins.slice(-6).map(x=>`${x.date}: ${x.wt||"-"} lb, waist ${x.waist||"-"} in, energy ${x.energy||"-"}/5, hunger ${x.hunger||"-"}/5, sleep ${x.sleep||"-"}/5, mood ${x.mood||"-"}/5${x.cycle?", period "+x.cycle:""}${x.note?", note: "+x.note:""}`).join("\n");
 const prompt=`CONTEST PREP WEEKLY CHECK-IN (NASM PBC playbook: Bodybuilding rows on the Rules tab and "1 Bodybuilding and Physique (PBC).md").
Athlete: ${(r.a||{}).name||""}, ${(r.a||{}).age||"?"} y, ${(r.a||{}).sex||""}, division: ${(r.a||{}).division||"not given"}, show date ${(r.a||{}).showDate||"?"}${t?` (${t.weeks} weeks out, phase ${PH[t.phase]}${t.stage?`, estimated stage weight ${t.stage[0]} to ${t.stage[1]} lb`:""})`:""}.
Recent check-ins (newest last):
${hist}
App's rate check: ${rm?rm.t:"not enough check-ins yet"}.
${files.length?`The attached ${files.length} photo(s) are this week's front, side and back physique photos: compare conditioning and weak points with earlier photos if you have them; never estimate an exact body-fat number from a photo.`:"No photos this week."}
Coach this week using the Bodybuilding rules: keep loss at 0.5 to 1% of bodyweight a week (adjust 100 to 200 kcal, mostly carbs or fat, when needed), watch energy, hunger, sleep, mood and periods for low energy warning signs (flag and slow the cut), protect strength, posing practice, and peak week only if adults and close to the show. Never give drug advice.
Reply with ONLY {"summary":"2 to 4 sentences","wins":["..."],"stalls":["..."],"adjust":[{"area":"nutrition|training|cardio|recovery|posing|other","text":"..."}],"week":${t?Math.max(0,t.weeks):0}}.`;
 try{await F2C_submit("checkin",prompt,{images:files,meta:{kind:"prep"}});lastSt="Check-in sent. Your coach answers on the next run, usually within 3 hours."}
 catch(e){lastSt=e&&e.code==="read_only"?"View only.":"Saved here, but it didn't send. Try again."}
 setTimeout(()=>{lastSt=""},60000);
 reopen();redraw()}

document.addEventListener("click",e=>{const t=e.target;if(!t.closest)return;
 if(t.closest("[data-prepopen]")){open();return}
 const r=R();if(!r||ro(r))return;
 const ps=t.closest("[data-prpose]");if(ps){const p=P(r),m=+ps.dataset.prpose;if(m)p.pose[today()]=m;else delete p.pose[today()];F2C_T.touch();reopen();redraw();return}
 if(t.closest("[data-prsave]")){save();return}});
document.addEventListener("change",e=>{const t=e.target,r=R();if(!r||ro(r)||!t.dataset)return;
 if(t.dataset.prpeak){const p=P(r);if(t.checked)p.peak[t.dataset.prpeak]=1;else delete p.peak[t.dataset.prpeak];F2C_T.touch();redraw()}
 if(t.dataset.prrec){const p=P(r);if(t.checked)p.recov[t.dataset.prrec]=1;else delete p.recov[t.dataset.prrec];F2C_T.touch();redraw()}});

const _te=window.F2C_todayExtras;window.F2C_todayExtras=function(){let h="";try{h=rowHtml()}catch(err){console.warn("[F2C] prep",err)}return h+(_te?_te.apply(this,arguments):"")};
window.F2C_prep={timeline:()=>{const r=R();return r?timeline(r):null},open,rate:()=>{const r=R();return r?rate(r):null}};

const css=document.createElement("style");css.textContent=`
.prepcard{margin:10px 0}.prepbox .sheet{margin-bottom:10px}.prepbox h3{margin:4px 0 8px}
.prtl{display:grid;grid-template-columns:repeat(5,1fr);gap:4px;margin:8px 0}.prtl div{background:var(--wd-tile,var(--bg));border-radius:10px;padding:6px 4px;text-align:center}.prtl div.pass{opacity:.55}.prtl b{display:block;font-size:.8rem}.prtl small{font-size:.62rem;color:var(--muted)}
.prform{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0}.prform label{display:flex;flex-direction:column;gap:4px;font-size:.78rem;color:var(--muted)}.prform label.wide{grid-column:1/-1}
.prform input,.prform select,.prform textarea{background:var(--bg);color:var(--ink);border:1px solid var(--line);border-radius:10px;padding:8px;font:inherit}
.prpose{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.prpose .btn.on{background:var(--accent);color:#fff}
.prck{display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-top:1px solid var(--line);font-size:.88rem}.prck input{margin-top:3px;width:18px;height:18px;flex:0 0 18px}
.prepbox table{width:100%;border-collapse:collapse}.prepbox td,.prepbox th{padding:4px;text-align:left;border-top:1px solid var(--line)}`;
document.head.appendChild(css);
})();
