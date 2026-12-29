/* ===== v2.31 Adapt: the plan follows the athlete =====
   Runs when Today renders for an athlete you own. Each rule reads the athlete's own data, decides from published research,
   acts, and leaves a line in r.adapt.log so the athlete sees what changed and why.
   Instant (rules, no coach needed): return-to-training ramp, weekly volume build on priority muscles, eating vs target,
   decision day before a show. Judgment (sent to the coach as an automatic plan update): a new body scan, changed setup answers.
   Data: r.adapt = {scanSeen, intakeAt, log:[{at,id,text}]}. Nothing here changes a plan that a person can't see. */
(function(){
const T=()=>window.F2C_T,X=()=>window.F2C_X||{},DAY=864e5;
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[c]);
const num=s=>{const m=String(s==null?"":s).replace(/,/g,"").match(/-?\d+(?:\.\d+)?/);return m?+m[0]:0};
const iso=d=>{d=new Date(d);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const fmtD=d=>new Date(d).toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric"});
const mine=()=>{try{const r=athletes[cur];return !!(r&&!r.readOnly&&(!r.owner||ME&&(ME.role==="admin"||String(r.owner).toLowerCase()===ME.email)))}catch(e){return false}};

/* The research each rule rests on (shown under "Why"). */
const SRC={
 ramp:"Retraining after a layoff: muscle lost in a few weeks off comes back faster than it was first built, so return at moderate effort and rebuild (Psilander et al., 2019, J Appl Physiol; Staron et al., 1991). Sprint ramp after time off for athletes with sickle cell trait (NATA consensus statement; NCAA guidance).",
 volume:"More weekly hard sets build more muscle up to roughly 10 to 20 sets per muscle a week; add sets gradually (Schoenfeld, Ogborn and Krieger, 2017, J Sports Sci; Baz-Valle et al., 2022). Deload when the plan schedules it.",
 food:"Too little energy blunts muscle gain and hormones in lean athletes (Mountjoy et al., 2018, IOC consensus on RED-S; Helms, Aragon and Fitschen, 2014, JISSN). Fix intake before changing the plan.",
 scan:"Off-season and prep decisions follow measured change in fat and lean mass, adjusting calories in small steps of about 150 to 250 kcal (Helms et al., 2014; Iraki et al., 2019, Sports).",
 intake:"A plan has to match the athlete's current goals, health answers, schedule and equipment; it is rewritten when they change.",
 effort:"Session effort ratings (1 to 10 after each workout) track how hard training is adding up (Foster et al., 2001, J Strength Cond Res); rating-based training holds or lowers the load when effort runs at the top of the scale (Helms et al., 2016, Strength Cond J).",
 show:"Natural bodybuilding prep usually runs about 12 to 16 weeks or more, losing about 0.5 to 1% of body weight a week (Helms et al., 2014; Chappell et al., 2018)."};

/* ---------- training dates (current log plus archived logs) ---------- */
function trainDates(r){const t=T(),out=new Set();
 const add=(L,start)=>{for(const k in L||{}){const v=L[k]||{},p=k.split("|");if(p.length!==4||!(v.done||v.wt||v.reps))continue;
  if(v.at){out.add(iso(v.at));continue}const w=+String(p[0]).slice(1),di=t.DAYS7.indexOf(p[1]);if(!w||di<0||!start)continue;
  const d=new Date(start);d.setDate(d.getDate()+(w-1)*7+di);if(d<=new Date())out.add(iso(d))}};
 add(r.log,t.weekDate(1));
 for(const a of Object.values(r.logArchive||{})){if(!a||!a.planStart)continue;const s=new Date(a.planStart);s.setHours(0,0,0,0);s.setDate(s.getDate()-((s.getDay()+6)%7));add(a.log,s)}
 return [...out].sort()}

/* Rule 1: back after 10+ days without training -> 2-week ramp */
function ramp(r){const ds=trainDates(r);if(ds.length<2)return null;
 const L=d=>new Date(d+"T12:00:00");
 for(let i=ds.length-1;i>0;i--){const gap=Math.round((L(ds[i])-L(ds[i-1]))/DAY);
  if(gap>=10){const until=L(ds[i]);until.setDate(until.getDate()+13);if(new Date()>until)return null;
   return {from:ds[i],until:iso(until),gap:Math.round(gap)}}
  if((new Date()-L(ds[i]))/DAY>20)break}
 return null}

/* Rule 2: weekly volume build on priority muscles (plan.volume start -> target) */
const VMAP=[[/chest/i,"chest"],[/lat|back/i,"lats"],[/delt|shoulder/i,"shoulders"],[/trap/i,"traps"],[/bicep/i,"biceps"],[/tricep/i,"triceps"],[/quad/i,"quads"],[/hamstring/i,"hamstrings"],[/glute/i,"glutes"],[/calf|calves/i,"calves"]];
const BUILD=/rebuild|gain|build|off.?season|base|hypertroph|growth|accumulat/i,NOBUILD=/deload|prep|cut|peak|return|taper|recover|show/i;
const NOTLIFT=/rowing machine|\brower\b|zone ?\d|interval|sprint|\brun\b|jog|walk|stride|warm.?up|stretch|mobility|plank|hold|hang\b/i;
function volumePlan(r,w){const p=r.plan||{},vol=p.volume||[],t=T();if(!vol.length||!window.F2C_musclesOf)return {extra:{},muscles:[]};
 const ph=t.phaseOf(w)||"";if(!BUILD.test(ph)||NOBUILD.test(ph))return {extra:{},muscles:[]};
 /* v2.37: hold the build when recent sessions were rated 9+ out of 10 (session RPE) */
 const rp=Object.values(r.wk||{}).filter(x=>x&&x.rpe&&x.end).sort((a,b)=>b.end-a.end).slice(0,3);
 if(rp.length>=2){const avg=rp.reduce((a,x)=>a+x.rpe,0)/rp.length;if(avg>=9)return {extra:{},muscles:[],held:Math.round(avg*10)/10}}
 let n=0;for(let k=1;k<=w;k++){const q=t.phaseOf(k)||"";if(BUILD.test(q)&&!NOBUILD.test(q))n++}
 const step=n-1;if(step<=0)return {extra:{},muscles:[]};
 const extra={},muscles=[];
 /* v2.61.7 an added set only goes where the day still fits the person's time per session (warm-up and split part included) */
 const capMin=(()=>{const m=String((r.a||{}).length||"").match(/(\d+(\.\d+)?)\s*(hour|hr|h\b)?/i);return m?(m[3]?Math.round(+m[1]*60):+m[1]):60})()||60;
 const fits=(day,k)=>{if(!window.F2C_dayMinutes)return true;const d=(p.days||[]).find(x=>String(x.day).slice(0,3)===day);if(!d)return false;
  const ex=(d.exercises||[]).map(x=>{const kk=`w${w}|${day}|${t.slug(x.name)}`;return Object.assign({},x,{sets:(t.setsFor?t.setsFor(+x.sets||1,w):(+x.sets||1))+(extra[kk]||0)+(kk===k?1:0)})});
  return F2C_dayMinutes({exercises:ex})<=capMin};
 vol.forEach(v=>{const m=(VMAP.find(([re])=>re.test(v.muscle||""))||[])[1];if(!m)return;
  const list=[];let base=0;(p.days||[]).forEach(d=>(d.exercises||[]).forEach(ex=>{if(NOTLIFT.test(ex.name)||/min|sec/i.test(String(ex.reps||"")))return;
   const mm=F2C_musclesOf(ex.name);if((mm[m]||0)>=1){list.push({day:String(d.day).slice(0,3),s:t.slug(ex.name)});base+=+ex.sets||0}}));
  if(!list.length)return;const goal=Math.max(+v.target||0,base),add=Math.min(step,goal-base);if(add<=0)return;
  let left=add,i=0,cap=0;while(left>0&&cap<40){const e=list[i%list.length],k=`w${w}|${e.day}|${e.s}`;if((extra[k]||0)<2&&fits(e.day,k)){extra[k]=(extra[k]||0)+1;left--}i++;cap++}
  const placed=add-left;if(placed>0)muscles.push({muscle:v.muscle,add:placed,base});else muscles.push({muscle:v.muscle,add:0,base,full:true})});
 return {extra,muscles}}
let VCACHE={};
function adaptExtra(w,day,s){const r=T()&&T().rec();if(!r)return 0;const key=(r.id||"")+"|"+w+"|"+((r.plan||{}).changes||[]).length;
 if(!VCACHE[key])VCACHE={[key]:volumePlan(r,w)};return VCACHE[key].extra[`w${w}|${day}|${s}`]||0}
function hookExtra(){if(window.F2C_extra&&window.F2C_extra._adapt)return;const base=window.F2C_extra;
 const f=(w,day,s)=>(base?base(w,day,s):0)+adaptExtra(w,day,s);f._adapt=1;window.F2C_extra=f}

/* Rule 3: eating vs target, last 7 logged days */
function targetCal(r){const t=X().targets;if(t&&+t.cal)return +t.cal;return num(((r.plan||{}).nutrition||{}).calories)}
function eating(r){const t=T(),tgt=targetCal(r);if(!tgt)return null;const days=[];
 for(let i=1;i<=7;i++){const d=new Date();d.setDate(d.getDate()-i);const k=iso(d),D=(r.daily||{})[k];if(!D)continue;
  const md=t.mealDayFor(t.DAYS7[(d.getDay()+6)%7]),food=D.food||[];let cal=0,any=false;
  ((md&&md.meals)||[]).forEach((m,j)=>{if(D.meal&&D.meal[j]&&!food.some(f=>f.slot===j)){cal+=+m.calories||0;any=true}});
  food.forEach(f=>{if(f.est&&f.est.calories!==""&&f.est.calories!=null){cal+=+f.est.calories||0;any=true}});
  if(any)days.push(cal)}
 if(days.length<3)return null;const avg=Math.round(days.reduce((a,b)=>a+b,0)/days.length);
 return {avg,tgt,n:days.length,low:avg<tgt*0.85}}

/* Rule 4: a new scan -> coach updates the plan with the measured change */
function scansSorted(){return ((X().body||{}).scans||[]).filter(s=>s.date&&+s.weight).sort((a,b)=>a.date<b.date?-1:1)}
function scanChange(){const S=scansSorted();if(S.length<2)return null;const b=S[S.length-1],a=S[S.length-2];
 const fm=s=>+s.weight*(+s.bf||0)/100;return {a,b,days:Math.round((new Date(b.date)-new Date(a.date))/DAY),dW:+(b.weight-a.weight).toFixed(1),dFat:+(fm(b)-fm(a)).toFixed(1),dSmm:(+b.smm&&+a.smm)?+(b.smm-a.smm).toFixed(1):null,dLean:(+b.lean&&+a.lean)?+(b.lean-a.lean).toFixed(1):null}}

/* Rule 5: show decision day (12 weeks out) */
function decision(r){const a=r.a||{};if(!a.showDate)return null;const show=new Date(a.showDate+"T12:00:00");if(isNaN(show))return null;
 const dec=new Date(show);dec.setDate(dec.getDate()-84);const left=Math.ceil((dec-new Date())/DAY);
 return {show,dec,left}}

function log(r,id,text){const A=r.adapt=r.adapt||{};A.log=A.log||[];if(A.log.some(x=>x.id===id))return false;A.log.push({at:Date.now(),id,text});if(A.log.length>40)A.log=A.log.slice(-40);return true}

let RUNNING=false,LASTRUN={};
async function run(){const t=T();if(!t||RUNNING||!mine())return;const r=t.rec();if(!r||!r.plan)return;
 hookExtra();RUNNING=true;let dirty=false;
 try{const A=r.adapt=r.adapt||{};
  // new scan
  const S=scansSorted(),last=S[S.length-1];
  if(last){if(!A.scanSeen){A.scanSeen=last.date;dirty=true}
   else if(last.date>A.scanSeen&&X().body){const c=scanChange();A.scanSeen=last.date;dirty=true;
    if(c&&window.F2C_autoRevise){const big=Math.abs(c.dFat)>=1.5||(c.dSmm!=null&&Math.abs(c.dSmm)>=1.5)||Math.abs(c.dW)>=3;
     const ev=`New body scan ${c.b.date} vs ${c.a.date} (${c.days} days): weight ${c.dW>=0?"+":""}${c.dW} lb, fat mass ${c.dFat>=0?"+":""}${c.dFat} lb, body fat ${c.a.bf}% to ${c.b.bf}%`+(c.dSmm!=null?`, skeletal muscle ${c.dSmm>=0?"+":""}${c.dSmm} lb`:"")+(c.dLean!=null?`, lean mass ${c.dLean>=0?"+":""}${c.dLean} lb`:"")+".";
     if(big){try{await window.F2C_autoRevise("AUTOMATIC UPDATE FROM A NEW BODY SCAN\n"+ev+"\nAdjust calories, phase timing and training volume for this change, following the plan's rules: change calories in steps of 150 to 250 kcal, keep protein at or above 1 g per lb of lean mass, and say in summary what changed and why. Keep everything else that is working.","scan");
       log(r,"scan|"+c.b.date,ev+" Your coach is updating your plan for it.")}catch(e){}}
     else log(r,"scan|"+c.b.date,ev+" Small change; the plan stays as it is.")}}}
  // changed setup answers -> plan update (only when the plan was built from saved answers)
  if(r.planIntake&&(!A.intakeAt||Date.now()-A.intakeAt>6*36e5)&&t.build){A.intakeAt=Date.now();dirty=true;try{await t.build(false)}catch(e){}}
  // ramp
  const rp=ramp(r);if(rp&&log(r,"ramp|"+rp.from,`Back after ${rp.gap} days off. Easing back in until ${fmtD(rp.until+"T12:00:00")}: 2 to 3 reps in reserve on every set, sprints at about 85%.`))dirty=true;
  if(dirty)t.touch()}
 finally{RUNNING=false}}

/* ---------- Today card: what the plan is doing right now, and why ---------- */
function card(){const t=T();if(!t)return "";const r=t.rec();if(!r||!r.plan)return "";const rows=[];
 const rp=ramp(r);if(rp)rows.push({t:`Easing back in until ${fmtD(rp.until+"T12:00:00")}`,s:`You were off ${rp.gap} days. Leave 2 to 3 reps in reserve on every set and run sprints at about 85%.`,src:SRC.ramp,c:"y"});
 const w=t.currentWeek(),vp=volumePlan(r,w);if(vp.held)rows.push({t:"Holding the set increase this week",s:`Your last workouts averaged ${vp.held} out of 10 for effort. Same sets as last week until that comes down.`,src:SRC.effort,c:"y"});{const on=vp.muscles.filter(m=>m.add>0),full=vp.muscles.filter(m=>m.full);
 if(on.length)rows.push({t:"Building volume this week",s:on.map(m=>`${m.muscle} +${m.add} set${m.add>1?"s":""}`).join(", ")+". The extra sets are already on your workouts.",src:SRC.volume,c:"g"});
 if(full.length)rows.push({t:"No room for more sets",s:full.map(m=>m.muscle).join(", ")+": those days are already at your time per session. Add a day or more time in Setup, or ask your coach to trade an exercise.",src:SRC.volume,c:"y"})}
 const e=eating(r);if(e&&e.low)rows.push({t:`Eating about ${e.avg.toLocaleString("en-US")} of ${e.tgt.toLocaleString("en-US")} kcal`,s:`Average of your last ${e.n} logged days. This is the first thing to fix: under-eating stops progress no matter how good the training is.`,src:SRC.food,c:"r"});
 const dc=decision(r);if(dc&&dc.left>=0&&dc.left<=21)rows.push({t:`Show decision by ${fmtD(dc.dec)}`,s:`12 weeks before ${fmtD(dc.show)}. Pick the show or a later one; the plan sets the prep phase from your answer (change the show date in Setup).`,src:SRC.show,c:"y"});
 const A=r.adapt||{},recent=(A.log||[]).filter(x=>/^scan\|/.test(x.id)&&Date.now()-x.at<14*DAY).slice(-1);
 recent.forEach(x=>rows.push({t:"New scan read",s:x.text,src:SRC.scan,c:"g"}));
 if(!rows.length)return "";
 return `<div class="sheet adaptcard"><span class="label">Your plan right now</span>${rows.slice(0,4).map(x=>`<div class="adrow"><i class="addot ad-${x.c}"></i><div><b>${esc(x.t)}</b><p>${esc(x.s)}</p><details><summary>Why</summary><p class="muted small">${esc(x.src)}</p></details></div></div>`).join("")}</div>`}

/* chain into Today (the same hook prep.js and sport.js use) */
const prev=window.F2C_todayExtras;
window.F2C_todayExtras=function(){let h="";try{h=card()}catch(e){console.warn("[F2C] adapt",e)}
 const k=(typeof cur!=="undefined"?cur:"")+"|"+new Date().getHours();if(LASTRUN.k!==k){LASTRUN.k=k;setTimeout(()=>run().catch(()=>{}),800)}
 return h+(prev?prev.apply(this,arguments):"")};
window.F2C_adapt={run,ramp:()=>ramp(T().rec()),volume:w=>volumePlan(T().rec(),w||T().currentWeek()),eating:()=>eating(T().rec()),scanChange,decision:()=>decision(T().rec()),SRC};
hookExtra();setTimeout(hookExtra,0);

const st=document.createElement("style");st.textContent=`.adaptcard{padding:12px 14px}.adrow{display:grid;grid-template-columns:12px minmax(0,1fr);gap:10px;margin-top:10px}
.adrow b{font-size:.92rem}.adrow p{margin:2px 0 0;font-size:.85rem;color:var(--muted)}.adrow details summary{font-size:.8rem;color:var(--muted);cursor:pointer;margin-top:2px}
.addot{width:10px;height:10px;border-radius:50%;margin-top:5px}.ad-g{background:var(--wd-green,#16a34a)}.ad-y{background:var(--wd-yellow,#d49b00)}.ad-r{background:var(--wd-red,#dc2626)}`;
document.head.appendChild(st);
})();
