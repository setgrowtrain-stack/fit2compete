/* ===== v2.53 Workout list and exercise screens (Nicholas, Dec 9) =====
   List: one compact row per exercise (photo, name, "3 x 8-10 reps", progress), in two sections when a day has morning moves.
   Drag the ⋮⋮ handle to reorder or move a row between sections; "+ Add exercise" at the end of each section.
   Exercise screen: only that exercise. Photo on top, Set | Lbs | Reps table. A set is done the moment its numbers are in;
   the ✓ logs the grey suggested numbers in one tap (tap again to undo). "Log set" does the next set; when all sets are done
   it becomes "Next exercise". How-to, notes and history sit behind buttons inside the screen. The phone's Back button closes it.
   Warm-up routines (KOT knee and shoulder, "Warm-up: a, b, c") show each move as its own row and screen, same table.
   Data is the same as before: LOG keys w{week}|{Day}|{slug}|{set} (KOT: set = move x rounds + round), field done:true,
   so history, badges, progression, volume and the 3D body keep working.
   Order and section: rec.exOrder[Day] = [unit ids], rec.exSect[Day] = {unit id: "am"|"main"} (every week, by weekday). */
(function(){
const T=()=>window.F2C_T,R=()=>T().rec();
const e_=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const $=id=>document.getElementById(id);
const IMG=id=>`lib/img/${encodeURIComponent(id)}/0.jpg`;
const DAYI={Mon:1,Tue:2,Wed:3,Thu:4,Fri:5,Sat:6,Sun:7};
const CARDIO=/rower|rowing|\bbike\b|cycling|treadmill|elliptical|stair ?climb|jump rope|zone ?2|\bjog\b|\brun\b|swim|ski ?erg/i;
const num=v=>{const m=String(v==null?"":v).match(/\d+(\.\d+)?/);return m?m[0]:""};
let CUR=null; // open exercise screen {w,day,id}
/* v2.53.6 carries (farmer's walk): the plan target stays in meters; the screen can log in Meters, Feet or Time.
   rec.carryUnit[slug] = "m"|"ft"|"sec"; each logged set keeps its unit in field u. Conversions: 1 m = 3.281 ft; a loaded carry
   with turns moves about 1 m per second, so 40 m is about 40 sec. */
const CARRY=/farmer|carry/i;
const LANE_FT=30;
function cBase(ex){const r=String(ex.reps||"");return /sec|min|\bs\b/i.test(r)?"sec":/ft|feet/i.test(r)?"ft":/yd|yard/i.test(r)?"yd":"m"}
/* v2.57.3 Lengths: trips across your own space (rec.laneFt, default 30 ft). Default unit for distance carries. */
const laneFt=()=>+((R()||{}).laneFt)||LANE_FT;
/* the space can be typed in feet, yards or meters (rec.laneU); stored in feet */
const LU={ft:1,yd:3,m:3.281},laneU=()=>{const u=(R()||{}).laneU;return LU[u]?u:"ft"};
const laneShow=()=>{const v=laneFt()/LU[laneU()];return String(Math.round(v*10)/10)};
function laneTxt(u){const n=num(String(u.ex.reps||"")),b=cBase(u.ex);if(!n||b==="sec")return "One length = walk your space once. Turn under control.";const m=b==="ft"?n/3.281:b==="yd"?n/1.0936:n,ft=Math.round(m*3.281),lf=laneFt();return `${Math.round(m)} m = ${Math.round(m*1.0936)} yd = ${ft} ft = ${Math.round(ft/lf*2)/2} lengths of your ${laneShow()} ${laneU()} space. Turn under control; each turn counts as part of the walk.`}
function cUnit(u){const r=R()||{};return ((r.carryUnit||{})[u.s])||(cBase(u.ex)==="sec"?"sec":"len")}
function toUnit(val,from,to,lfFrom){const n=parseFloat(val);if(!n||from===to)return val;const lf=laneFt(),m=from==="ft"?n/3.281:from==="yd"?n/1.0936:from==="len"?n*(lfFrom||lf)/3.281:n;
 if(to==="len"){const x=Math.round(m*3.281/lf*2)/2;return String(Math.max(0.5,x))}const out=to==="ft"?m*3.281:to==="yd"?m*1.0936:m;return String(Math.round(out))}
const UL={len:"Lengths",m:"Meters",yd:"Yards",ft:"Feet",sec:"Sec"},US={len:"lengths",m:"m",yd:"yd",ft:"ft",sec:"sec"};
/* v2.53.7 stairs (backward walk): steps on the person's staircase (rec.stairSteps, shared with the old screen) and step height
   (rec.stairRise, inches, default 7) are saved once. Each round logs trips (one trip = up and back down).
   Steps = trips x stairs x 2. Climb = trips x stairs x height. Energy: lifting the body costs mass x 9.81 x climb (J) at about 20%
   efficiency; going down costs about a third of going up. Shown as "about". */
const STAIRS=/backward walk/i;
function stairInfo(u,w,day,L){const r=R()||{},n=+r.stairSteps||0,rise=+r.stairRise||7,lb=(window.F2C_bodyLb&&F2C_bodyLb())||175;let trips=0,min=0;const rows=[];
 for(let k=1;k<=u.sets;k++){const v=L[keyOf(u,w,day,k)]||{},t=+v.trips||0,m=parseFloat(v.min)||0;trips+=t;min+=m;rows.push({k,t,m})}
 const steps=trips*n*2,climbFt=trips*n*rise/12,kg=lb/2.2046,up=kg*9.81*(climbFt*0.3048)/4184/0.2,kcal=Math.round(up*4/3);
 return {n,rise,lb,trips,min,steps,climbFt:Math.round(climbFt),kcal,spm:min?Math.round(steps/min):0,rows}}
function stairHtml(u,w,day,L){const s=stairInfo(u,w,day,L);
 return `<div class="jfstairs"><label>Steps on your stairs<input data-jfstair="n" inputmode="numeric" value="${s.n||""}" placeholder="14" aria-label="Steps on your staircase"></label><label>Step height (in)<input data-jfstair="rise" inputmode="decimal" value="${(R()||{}).stairRise||""}" placeholder="7" aria-label="Step height in inches"></label></div>
  <p class="jfstairtot" data-jfstairtot>${stairTxt(s)}</p>`}
function stairTxt(s){if(!s.n)return "Put in how many steps your stairs have to count your steps and work.";if(!s.trips)return `One trip = up ${s.n} steps and back down = ${s.n*2} steps. Log trips for each round.`;
 return `<b>${s.trips} trips · ${s.steps.toLocaleString("en-US")} steps</b> · ${s.climbFt} ft climbed · about ${s.kcal} kcal${s.spm?` · ${s.spm} steps/min`:""}`}
/* v2.53.1: RIR (reps in reserve) and tempo used are back on every lifting set (Nicholas likes logging tempo); optional, never needed for done */
const RIRS=[["","RIR"],["0","0"],["1","1"],["2","2"],["3","3"],["4","4+"]];
const TEMPOS=[["","Tempo"],["2s","2s down"],["3s","3s down"],["4s","4s down"],["5s","5s down"],["6s","6s down"],["pause","Pause"],["hold","Hold top"],["iso","Iso hold"]];
const lifting=u=>{if(u.warm&&!u.kot)return false;const C=cols(u);return C.some(c=>c.f==="reps")&&!C.some(c=>c.f==="min")&&!/sec/i.test((C.find(c=>c.f==="reps")||{}).l||"")};
const sel=(f,list,v,lbl)=>`<select class="jfsel${v?" on":""}" data-f="${f}" aria-label="${lbl}">${list.map(o=>`<option value="${o[0]}"${o[0]===(v||"")?" selected":""}>${o[1]}</option>`).join("")}</select>`;

/* ---------- v2.54 methods: how you do it today (same exercise, logs stay together) ---------- */
/* [key, label, weighted?, how] ; weighted methods add a needed weight box */
const MTH=[
 [/tibialis/i,[["wall","Wall, bodyweight",0,"Back against a wall, heels out, lift your toes."],["tib","Tib bar or tib machine",1,"Load it, pull the toes up hard, 2 sec down."],["db","Dumbbell between the feet",1,"Sit on a bench edge, dumbbell between your feet, lift the toes."],["band","Band",0,"Band over the top of the foot, anchored in front. Pull the toes back."],["plate","Plate on the toes (seated)",1,"Sit, plate resting on the tops of your feet, lift the toes."]]],
 [/calf/i,[["bw","Bodyweight on a step",0,""],["db","Dumbbell in one hand",1,"Other hand on the rail. One leg at a time when two gets easy."],["belt","Dip belt with a plate",1,"Plate hangs from the belt. Hands on the rail for balance only."],["waist","Plate held at the waist",1,"Hug the plate against your hips. Hand on the rail if needed."],["mach","Calf machine",1,""],["smith","Smith machine on a plate or step",1,""],["legp","Leg press calf press",1,""]]],
 [/backward walk|backward sled|sled drag/i,[["stairs","Stairs",0,"Up backward. Down: backward one trip, forward the next."],["flat","Flat ground or hallway",0,""],["sled","Backward sled drag",1,"Log the sled weight in the box."],["tread","Treadmill walking backward",0,"Slow speed, hold the rails."]]],
 [/split squat|lunge/i,[["bw","Bodyweight",0,""],["db","Dumbbells",1,"Log the weight of one dumbbell."],["kb","Kettlebell",1,""],["vest","Weight vest",1,""],["smith","Smith machine",1,""]]],
 [/back extension|superman|hyperextension/i,[
  ["floor","Floor superman, 2-sec hold (no equipment)",0,"Lie face down, arms overhead. Lift chest, arms and legs, squeeze your glutes, hold 2 sec, lower slow.","Superman"],
  ["rdl","Dumbbell Romanian deadlift (no machine)",1,"Soft knees, push your hips back with a flat back until you feel the hamstrings, squeeze glutes to stand. Log one dumbbell.","Stiff-Legged_Dumbbell_Deadlift"],
  ["band","Band good morning (no machine)",0,"Band under your feet and behind your neck. Hinge at the hips with a flat back, squeeze glutes to stand.","Band_Good_Morning"],
  ["bench","Flat bench, someone holds your legs",0,"Hips at the end of a flat bench, a partner or a heavy object holds your ankles. Lower, then lift to flat.","Hyperextensions_With_No_Hyperextension_Bench"],
  ["revhyp","Reverse hyper off a bench or table",0,"Chest on a bench or sturdy table, hips at the edge. Lift both legs to flat, squeeze, hold 2 sec.","Reverse_Hyperextension"],
  ["ball","Stability ball, feet against a wall",0,"Hips on the ball, feet braced on a wall. Lift your chest to a straight line, hold 2 sec.","Weighted_Ball_Hyperextension"],
  ["bw","Back extension machine, bodyweight",0,"","Hyperextensions_Back_Extensions"],
  ["plate","Back extension machine + plate at the chest",1,"","Hyperextensions_Back_Extensions"]]],
 [/external rotation/i,[["band","Band",0,""],["db","Light dumbbell",1,""],["cable","Cable",1,""]]],
 [/powell|trap.?3|rear raise|y raise|reverse fly/i,[["db","Dumbbells",1,""],["band","Band",0,""],["cable","Cable",1,""],["none","No weight",0,""]]],
 [/pull.?up|chin.?up/i,[["bw","Bodyweight",0,""],["belt","Dip belt with a plate",1,"Put the added weight in the box."],["vest","Weight vest",1,""],["band","Band assisted",0,""],["mach","Assisted machine",1,"Put the assist weight in the box."]]],
 [/\bdips?\b/i,[["bw","Bodyweight",0,""],["belt","Dip belt with a plate",1,""],["band","Band assisted",0,""],["bench","Bench dips",0,""],["mach","Assisted machine",1,""]]],
 [/push.?up/i,[["bw","Bodyweight",0,""],["vest","Weight vest",1,""],["plate","Plate on the back",1,""],["incline","Hands raised (easier)",0,""],["decline","Feet raised (harder)",0,""]]],
 [/plank/i,[["bw","Bodyweight",0,""],["plate","Plate on the back",1,""],["vest","Weight vest",1,""]]],
 [/farmer|carry/i,[["db","Dumbbells",1,""],["kb","Kettlebells",1,""],["trap","Trap bar",1,"Put the total bar weight in the box."],["handles","Farmer handles",1,""],["plates","Plates (pinch grip)",1,""]]],
 [/glute bridge|hip thrust/i,[["bw","Bodyweight",0,""],["bar","Barbell",1,""],["db","Dumbbell on the hips",1,""],["band","Band over the knees",0,""],["mach","Hip thrust machine",1,""]]],
 [/squat/i,[["bw","Bodyweight",0,""],["goblet","Goblet (dumbbell or kettlebell)",1,""],["bar","Barbell",1,""],["smith","Smith machine",1,""],["vest","Weight vest",1,""]]],
 [/curl/i,[["db","Dumbbells",1,""],["bar","Barbell or EZ bar",1,""],["cable","Cable",1,""],["band","Band",0,""],["mach","Machine",1,""]]]];
/* v2.57 grip: pull-ups, chin-ups, pulldowns and rows say which grip. Plan can set ex.grip; the person's pick is kept per exercise (rec.exGrip) and saved on each set (g). */
const GRIPV=/pull.?up|chin.?up|pulldown|pull.?down/i,GRIPR=/\brow\b/i,GRIPNO=/rowing|rower|\berg\b|zone|upright|inverted|renegade/i;
const GRIPS={wide:["Wide overhand","Hands about 1.5 times shoulder width, palms away. More upper lats and width, less biceps."],std:["Shoulder-width overhand","Hands just outside the shoulders, palms away. All-round lats and upper back."],neutral:["Neutral (palms facing)","Parallel handles or a V-handle. Easiest on shoulders and elbows; lats plus biceps."],under:["Underhand (chin-up)","Palms toward you, shoulder width. Most biceps, strong lower lats."]};
function gripKind(u){if(u.warm)return null;const n=u.name;if(GRIPNO.test(n))return null;if(GRIPV.test(n))return "v";if(GRIPR.test(n)&&!/single.?arm|one.?arm|dumbbell|chest.?supported|t-?bar|landmine|kroc/i.test(n))return "r";return null}
function gripOf(n){n=String(n||"");if(/chin.?up|underhand|reverse.?grip|supinat/i.test(n))return "under";if(/neutral|hammer|parallel|v.?(bar|handle)/i.test(n))return "neutral";if(/wide/i.test(n))return "wide";if(/shoulder.?width|standard grip|overhand|pronat/i.test(n))return "std";return ""}
function gripCur(u){if(!gripKind(u))return "";const g=((R()||{}).exGrip||{})[T().slug(u.name)];return g||u.ex.grip&&gripOf(u.ex.grip)||u.ex.grip&&GRIPS[u.ex.grip]&&u.ex.grip||gripOf(u.name)}
window.F2C_jfGrip=u=>gripCur(u);
function gripHtml(u){if(!gripKind(u))return "";const g=gripCur(u);
 return `<div class="jfgr" role="group" aria-label="Grip"><span>Grip</span>${Object.keys(GRIPS).map(k=>`<button type="button" data-jfgr="${k}" class="${g===k?"on":""}">${({wide:"Wide",std:"Standard",neutral:"Neutral",under:"Underhand"})[k]}</button>`).join("")}</div>${g?`<p class="jfmhow">${e_(GRIPS[g][0])}: ${e_(GRIPS[g][1])}</p>`:`<p class="jfmhow">Pick the grip you're using so your numbers line up next time.</p>`}`}
const mKey=u=>T().slug(u.main||u.name);
function mList(u){const n=u.main||u.name;for(const m of MTH)if(m[0].test(n))return m[1];return []}
function mCur(u){const v=((R()||{}).exMethod||{})[mKey(u)];if(!v)return null;if(v.k==="other")return {k:"other",l:v.l,wt:!!v.wt,how:""};const x=mList(u).find(o=>o[0]===v.k);return x?{k:x[0],l:x[1],wt:!!x[2],how:x[3],lib:x[4]||null}:null}
window.F2C_jfMethod=u=>mCur(u);

/* ---------- the day's units ---------- */
function units(w,day){const t=T(),d=t.dayPlan(day),r=R()||{};
 const XS=((d&&d.exercises)||[]).concat(window.F2C_added?F2C_added(w,day):[]).map(x=>t.swapped?t.swapped(x):x);
 const U=[];
 XS.forEach(ex=>{const s=t.slug(ex.name),n=Math.max(1,(t.setsFor?t.setsFor(ex.sets,w):(+ex.sets||1))+(window.F2C_extra?F2C_extra(w,day,s):0));
  const kind=window.F2C_exKind?F2C_exKind(ex):"load";
  const it=kind==="stretch"&&window.F2C_warmItems?F2C_warmItems(ex):null;
  if(it&&it.length){const rounds=Math.max(1,Math.min(6,n));
   it.forEach((m,i)=>U.push({id:s+"#"+i,ex,s,name:m.name,how:m.how||"",lib:m.lib||(window.F2C_libFind?F2C_libFind(m.name):null)||null,kot:!!m.kot,main:m.main||"",move:i,rounds,sets:rounds,warm:true,am:false}))}
  else{const am=!!(window.F2C_amTag&&F2C_amTag(ex));U.push({id:s,ex,s,name:ex.name,how:"",lib:ex.lib||(window.F2C_libFind?F2C_libFind(ex.name):null),sets:n,warm:/warm.?up|cool.?down/i.test(ex.name),am,added:!!ex.addId})}});
 const sec=(r.exSect||{})[day]||{},ord=(r.exOrder||{})[day]||[];
 /* v2.61.2 a separate morning session always sits in the split; superset partners move together (both or neither) */
 U.forEach(u=>{if(!u.warm&&/separate session|\bmorning\b/i.test(u.name))u.am=true});
 for(let i=0;i<U.length-1;i++){const a=U[i],b=U[i+1];if(!a.warm&&!b.warm&&/superset with the next/i.test(a.name)){const both=a.am&&b.am;a.am=b.am=both;a.pair=b.id;b.pairOf=a.id}}
 U.forEach((u,i)=>{if(sec[u.id])u.am=sec[u.id]==="am";u.i=i});
 U.forEach(u=>{if(u.pair){const b=U.find(x=>x.id===u.pair);if(b)b.am=u.am}}); /* a superset's second half follows the first, even with an old saved choice */
 /* v2.61.7 a saved order is a person's drag choices for this weekday. When the plan changes (an exercise renamed or added),
    the new item keeps its plan spot: right after the item before it in the plan, never dumped at the bottom.
    Warm-up routine moves always come first and cool-downs last, whatever the saved order says. */
 const pos={};let last=-1;
 U.forEach(u=>{const k=ord.indexOf(u.id);if(k>=0){last=k;pos[u.id]=k}else pos[u.id]=last+0.001*(u.i+1)});
 const band=u=>u.warm&&/cool.?down/i.test(u.name+" "+(u.ex&&u.ex.name||""))?2:u.warm&&u.move!=null?0:1;
 U.sort((a,b)=>band(a)-band(b)||(band(a)===0?a.i-b.i:pos[a.id]-pos[b.id])||a.i-b.i);
 /* superset partners sit together: the second half goes right after the first */
 U.filter(u=>u.pairOf).forEach(b=>{const j=U.indexOf(b);U.splice(j,1);const k=U.findIndex(x=>x.id===b.pairOf);U.splice(k+1,0,b)});
 return U}
window.F2C_jfUnits=units;

/* ---------- columns for a unit ---------- */
function cols(u){const C=cols0(u),m=mCur(u);if(!m)return C;const i=C.findIndex(c=>c.f==="wt");
 if(m.wt){const c={f:"wt",l:i>=0?C[i].l.replace(/^\+ /,""):"Lbs",m:"decimal"};if(/belt|vest|plate on|assist/i.test(m.l)&&i<0)c.l="+ Lbs";if(/assist/i.test(m.l))c.l="Assist lb";return i>=0?C.map((x,j)=>j===i?c:x):[c].concat(C)}
 if(i>=0&&C[i].opt)return C.filter((x,j)=>j!==i);return C}
function cols0(u){const n=u.name,ex=u.ex;
 if(u.warm&&u.kot){
  if(/backward walk/i.test(n))return [{f:"min",l:"Min",m:"decimal"},{f:"trips",l:"Trips",opt:true}];
  const noWt=/tibialis|superman/i.test(n),arm=/rotation|raise|dumbbell|curl|press|row/i.test(n)&&!/tibialis|calf/i.test(n),leg=/split squat|lunge|single.?leg/i.test(n);
  return (noWt?[]:[{f:"wt",l:arm?"Lb each":"Lbs",m:"decimal",opt:true}]).concat([{f:"reps",l:leg?"Reps/leg":"Reps"}])}
 if(u.warm)return [{f:"reps",l:"Reps / min"}];
 const K=window.F2C_exKind?F2C_exKind(ex):"load",P=window.F2C_per?F2C_per(ex):{};
 if(CARDIO.test(n)&&!/cable|dumbbell|barbell|seated|t-?bar|sprint/i.test(n))return [{f:"min",l:"Min",m:"decimal"}].concat(/row|erg/i.test(n)?[{f:"strokes",l:"Strokes",opt:true}]:[]);
 if(CARRY.test(n))return [{f:"wt",l:"Lb each",m:"decimal"},{f:"reps",l:UL[cUnit(u)]}];
 if(K==="timed")return [{f:"reps",l:"Sec"}];
 if(K==="stretch")return [{f:"reps",l:/sprint|stride|run/i.test(n)?"Reps":"Reps / min"}];
 if(K==="bw")return [{f:"wt",l:"+ Lbs",m:"decimal",opt:true},{f:"reps",l:P.side?"Reps/side":"Reps"}];
 return [{f:"wt",l:P.hand?"Lb each":"Lbs",m:"decimal"},{f:"reps",l:P.side?"Reps/side":"Reps"}]}
const doneBy=(C,v)=>C.filter(c=>!c.opt).every(c=>String((v||{})[c.f]||"").trim()!=="");

/* ---------- keys, previous numbers ---------- */
const keyOf=(u,w,day,k)=>`w${w}|${day}|${u.s}|${u.warm&&u.kot?u.move*u.rounds+k:k}`;
function prevOf(u,w,day,k,L){const set=String(u.warm&&u.kot?u.move*u.rounds+k:k),me=`w${w}|${day}`;let best=null,bs=-1;
 for(const key in L){const p=key.split("|");if(p.length!==4||p[2]!==u.s||p[3]!==set||p[0]+"|"+p[1]===me)continue;const v=L[key];if(!v||!(v.wt||v.reps||v.min||v.trips))continue;
  const sc=v.at||(+p[0].slice(1))*10+(DAYI[p[1]]||0);if(sc>bs){bs=sc;best=v}}
 return best}
function suggest(u,c,prev,first){if(c.f==="reps"&&CARRY.test(u.name)){const cu=cUnit(u),src=prev&&prev.reps?prev:first&&first.reps?first:null;
  if(src)return toUnit(src.reps,src.u||cBase(u.ex),cu,src.lf);return toUnit(num(u.ex.reps),cBase(u.ex),cu)}
 /* v2.58.2 the progression engine's call (2 sessions at the top of the range = add weight; 3 below = drop) sets the starting weight */
 if(c.f==="wt"&&!(first&&first.wt)){const p=window.F2C_progOf?F2C_progOf(u.s):null;if(p&&(p.status==="increase"||p.status==="drop")&&+p.next>0)return String(p.next)}
 if(prev&&prev[c.f])return String(prev[c.f]);if(first&&first[c.f])return String(first[c.f]);
 if(c.f==="wt"&&c.opt)return "BW"; /* v2.53.5: blank = bodyweight (still counted as bodyweight in volume) */
 if(c.f==="reps"){const r=String(u.ex.reps||"");if(u.warm&&!u.kot)return num(r);const m=r.match(/(\d+)\s*(?:-|to)\s*(\d+)/);return m?m[2]:num(r)}
 if(c.f==="min"&&/zone|min/i.test(u.ex.reps||""))return num(u.ex.reps);return ""}
function progress(u,w,day,L){let d=0;for(let k=1;k<=u.sets;k++)if((L[keyOf(u,w,day,k)]||{}).done)d++;return d}

/* ---------- list ---------- */
const shortName=n=>String(n||"");
function rx(u){const r=String(u.ex.reps||"");
 if(CARRY.test(u.name)&&!u.warm){const b=cBase(u.ex),n=num(r);if(n&&b!=="sec"){const m=b==="ft"?n/3.281:b==="yd"?n/1.0936:n,ft=Math.round(m*3.281),lf=laneFt();return `${u.sets} x ${Math.round(ft/lf*2)/2} lengths of your ${laneShow()} ${laneU()} space (${Math.round(m)} m = ${Math.round(m*1.0936)} yd = ${ft} ft · about ${Math.round(m)} sec)`}}if(u.warm&&u.kot)return `${u.rounds} round${u.rounds>1?"s":""}${u.how?"":""}`;
 if(u.warm)return `${u.sets} x ${r||"go"}`;const unit=/sec|min|\bm\b|yd/i.test(r)?"":" reps";return `${u.sets} x ${r}${unit}`}
function moveSplit(w,day,id){const U=units(w,day),u=U.find(x=>x.id===id);if(!u)return;const r=R(),to=u.am?"main":"am";r.exSect=r.exSect||{};r.exSect[day]=r.exSect[day]||{};
 [u.id,u.pair,u.pairOf].filter(Boolean).forEach(k=>r.exSect[day][k]=to);T().touch()}
document.addEventListener("click",e=>{const t=e.target.closest("[data-jfsplit]");if(!t)return;e.preventDefault();e.stopPropagation();const row=t.closest("[data-jfu]");const t2=T();
 moveSplit(t2.ui.week,t2.ui.day,row.dataset.jfu);t2.show("workouts")},true);
function rowHtml(u,w,day,L){const d=progress(u,w,day,L),all=d===u.sets;
 const ph=u.lib?`<img src="${IMG(u.lib)}" alt="" loading="lazy">`:`<span class="jfph">${e_((u.name||"?").trim()[0]||"?")}</span>`;
 return `<div class="jfrow${all?" done":""}" data-jfu="${e_(u.id)}"><span class="jfgrip" data-jfgrip aria-label="Drag to move">⋮⋮</span><span class="jfimg">${ph}</span>
  <span class="jftx"><b>${e_(shortName(u.name))}</b><small>${u.warm?'<i class="jfwu">Warm-up</i>':""}${e_(rx(u))}${(g=>g&&!gripOf(u.name)?" · "+e_(GRIPS[g][0].replace(/ \(.*\)$/,"").toLowerCase())+" grip":"")(gripCur(u))}${d&&!all?` · ${d}/${u.sets}`:""}</small></span><span class="jfst">${all?"✓":d?`<i style="--p:${Math.round(d/u.sets*100)}"></i>`:""}</span>${u.warm||all?"":`<button type="button" class="jfsplitbtn" data-jfsplit aria-label="${u.am?"Move back to the main workout":"Move to the split part"}" title="${u.am?"Back to the main workout":"Do this earlier (split)"}">${u.am?"↩":"✂"}</button>`}</div>`}
/* the old card layout stays available (localStorage f2c-jf=0 or f2c-wkcards=1), mainly for the older tests */
window.F2C_jfOn=()=>{try{return localStorage.getItem("f2c-jf")!=="0"&&localStorage.getItem("f2c-wkcards")!=="1"}catch(e){return true}};
/* WHOOP box and "done in the track app / outside the app" cards, as the old layout had */
window.F2C_jfDecorate=function(v,w,day){const lst=v.querySelector(".jflist");if(!lst)return;
 try{v.querySelectorAll(".wdwhoop").forEach(x=>x.remove());const wh=window.F2C_whoopDay&&F2C_whoopDay(w,day);if(wh)lst.insertAdjacentHTML("beforebegin",wh)}catch(e){}
 try{window.F2C_trackDecorate&&F2C_trackDecorate(v,[lst],w,day)}catch(e){console.warn("[F2C] track",e)}};
window.F2C_jfList=function(w,day){const U=units(w,day),L=T().LOG();if(!U.length)return "";
 const am=U.filter(u=>u.am),main=U.filter(u=>!u.am),two=am.length>0;
 const sec=(k,title,list)=>{const fin=list.length&&list.every(u=>progress(u,w,day,L)>=u.sets);const open=!fin||(window._jfShow||{})[k];return `<div class="jfsec${fin?" fin":""}${open?"":" fold"}" data-jfsec="${k}">${two||k==="am"||fin?`<div class="jfsech"${fin?` data-jffold="${k}" role="button"`:""}><b>${fin?"✓ "+title.replace(/^\S+\s/,"")+" done":title}</b><small>${list.length} exercise${list.length===1?"":"s"}${fin?(open?" · hide":" · show"):""}</small></div>`:""}
  ${k==="am"?`<p class="jfnote jfsplit">Optional: do these at a different time (like a morning routine), or with the workout. Tap ✂ on any exercise to move it here, ↩ to move it back.</p>${window.F2C_AM_NOTE?`<p class="jfnote amfast" data-jfcue>${F2C_AM_NOTE}</p>`:""}`:""}
  <div class="jfrows">${list.map(u=>rowHtml(u,w,day,L)).join("")}</div><button type="button" class="jfadd" data-jfadd="${k}">+ Add exercise</button></div>`};
 const tot=U.reduce((a,u)=>a+u.sets,0),got=U.reduce((a,u)=>a+progress(u,w,day,L),0);
 return `<div class="jflist"><p class="jfsum">${U.length} exercises · ${got} of ${tot} sets done</p>${two?sec("am","✂ Optional split",am):""}${sec("main",two?"🏋 Workout":"Exercises",main)}</div>`};

/* ---------- exercise screen ---------- */
function find(w,day,id){return units(w,day).find(u=>u.id===id)}
function mthPanel(u){const ML=mList(u),mc=mCur(u),r=R()||{};
 let h=`<p class="jfmhd">How are you doing it?</p><p class="muted small">Same exercise, your history stays together.</p><div class="jfmopts">${ML.map(o=>`<button type="button" class="btn small${mc&&mc.k===o[0]?" primary":""}" data-jfmth="${o[0]}">${e_(o[1])}${o[2]?" ⚖":""}</button>`).join("")}</div>
  <div class="jfmother"><input data-jfmthtxt placeholder="Something else? Type it" value="${mc&&mc.k==="other"?e_(mc.l):""}" aria-label="Other method"><label class="small"><input type="checkbox" data-jfmthwt${mc&&mc.k==="other"&&mc.wt?" checked":""}> uses weight</label><button type="button" class="btn small" data-jfmth="other">Use</button></div>
  ${mc?`<p><button type="button" class="linkbtn small" data-jfmth="">Clear method</button></p>`:""}`;
 if(false){const ex=u.ex,base=ex.orig?{name:ex.orig,alts:ex.alts}:ex;let opts=[];try{opts=F2C_swaps.options(base,r.a||{}).filter(o=>o.name!==ex.name)}catch(e){}
  if(opts.length||ex.orig)h+=`<p class="jfmhd">Don't have the equipment?</p><p class="muted small">A different exercise for the same muscles. Your logs follow the one you pick.</p><div class="jfmopts">${ex.orig?`<button type="button" class="btn small primary" data-jfswap="">Back to ${e_(ex.orig)}</button>`:""}${opts.slice(0,8).map(o=>`<button type="button" class="btn small" data-jfswap="${e_(o.name)}">${e_(o.name)}</button>`).join("")}</div>`}
 return h}
/* v2.54.1 "Don't have the equipment?": options that skip machines, then a different exercise for the same muscles, then type your own */
const NEEDS=/machine|smith|leg press|cable/i,FREE=/no equipment|no machine/i;
function swapsFor(u){if(u.warm||!window.F2C_swaps)return [];const ex=u.ex,base=ex.orig?{name:ex.orig,alts:ex.alts}:ex;try{return F2C_swaps.options(base,(R()||{}).a||{}).filter(o=>o.name!==ex.name)}catch(e){return []}}
function noEqPanel(u){const mc=mCur(u),ex=u.ex;
 const M=mList(u).filter(o=>FREE.test(o[1])||!NEEDS.test(o[1])).filter(o=>!(mc&&mc.k===o[0])).sort((a,b)=>(FREE.test(b[1])?2:0)+(b[2]?0:1)-((FREE.test(a[1])?2:0)+(a[2]?0:1)));
 const S=swapsFor(u);
 let h=`<p class="jfmhd">Pick what you can do instead</p>`;
 if(M.length)h+=`<p class="muted small">Same exercise, other ways. Your history stays together.</p><div class="jfmopts">${M.map(o=>`<button type="button" class="btn small" data-jfmth="${o[0]}">${e_(o[1])}${o[2]?" ⚖":""}</button>`).join("")}</div>`;
 if(S.length||ex.orig)h+=`<p class="muted small">A different exercise for the same muscles. Your logs follow the one you pick.</p><div class="jfmopts">${ex.orig?`<button type="button" class="btn small primary" data-jfswap="">Back to ${e_(ex.orig)}</button>`:""}${S.slice(0,8).map(o=>`<button type="button" class="btn small" data-jfswap="${e_(o.name)}">${e_(o.name)}</button>`).join("")}</div>`;
 if(!M.length&&!S.length&&!ex.orig)h+=`<p class="muted small">No built-in swap for this one yet. Type what you'll do instead under Method.</p>`;
 return h+`<p class="muted small">⚖ = uses weight. Something else? Tap Method and type it.</p>`}
/* v2.55 set timer for timed work: backward walk / stairs (min), farmer's walk in Time, wall sits, planks, holds (sec).
   3-2-1 lead-in, counts down to the target, says "Time" and keeps counting (+0:05). Stop puts the time in the set and logs it. */
let TM=null;
function tmField(u){const C=cols(u),m=C.find(c=>c.f==="min");if(m)return {f:"min",unit:"min"};const s=C.find(c=>c.f==="reps"&&/^sec$/i.test(c.l));return s?{f:"reps",unit:"sec"}:null}
const mmss=x=>{x=Math.max(0,Math.round(x));return Math.floor(x/60)+":"+String(x%60).padStart(2,"0")};
function tmTarget(row,f,unit){const i=row&&row.querySelector(`[data-f="${f}"]`);const v=parseFloat(i&&(i.value||i.placeholder))||0;return unit==="min"?v*60:v}
function tmHtml(u,n){const tf=tmField(u);if(!tf)return "";const on=TM&&TM.id===u.id;
 return `<div class="jftm${on?" run":""}" data-jftm><span class="jftmclk" data-jftmclk>${on?"":"0:00"}</span><span class="jftmlbl" data-jftmlbl>${on?"":n?`Set ${n} timer`:"All sets done"}</span>
  ${on?`<button type="button" class="btn primary jftmb" data-jftmstop>■ Stop &amp; log</button><button type="button" class="jftmx" data-jftmx aria-label="Cancel timer">✕</button>`:n?`<button type="button" class="btn primary jftmb" data-jftmgo>▶ Start</button>`:""}</div>`}
function tmTick(){if(!TM)return;const now=Date.now(),el=(now-TM.t0)/1000,lead=3-el;const clk=document.querySelector("#jfHost [data-jftmclk]"),lbl=document.querySelector("#jfHost [data-jftmlbl]");
 if(lead>0){const k=Math.ceil(lead);if(TM.lb!==k){TM.lb=k;window.F2C_beep&&F2C_beep(880,0.15,0.6);window.F2C_say&&F2C_say(String(k))}if(clk)clk.textContent=k;if(lbl)lbl.textContent="Get ready";return}
 if(!TM.go){TM.go=1;window.F2C_beep&&F2C_beep(1320,0.5,0.9);window.F2C_say&&F2C_say("Go");navigator.vibrate&&navigator.vibrate(200)}
 const run=-lead,tg=TM.target,left=tg-run;
 if(tg&&left<=3&&left>0){const k=Math.ceil(left);if(TM.cb!==k){TM.cb=k;window.F2C_beep&&F2C_beep(880,0.15,0.6)}}
 if(tg&&left<=0&&!TM.done){TM.done=1;window.F2C_beep&&F2C_beep(1320,0.8,0.9);window.F2C_say&&F2C_say("Time");navigator.vibrate&&navigator.vibrate([200,80,200])}
 if(TM.unit==="min"&&!tg){const mn=Math.floor(run/60);if(mn>0&&TM.mb!==mn){TM.mb=mn;window.F2C_beep&&F2C_beep(1000,0.25,0.7)}}
 if(clk)clk.textContent=tg?(left>0?mmss(left):"+"+mmss(-left)):mmss(run);
 if(lbl)lbl.textContent=tg?(left>0?`left of ${mmss(tg)} · ${mmss(run)} done`:`Time! Keep going or Stop · ${mmss(run)}`):"elapsed";
 const box=document.querySelector("#jfHost [data-jftm]");if(box)box.classList.toggle("over",!!(tg&&left<=0))}
setInterval(tmTick,200);
window.F2C_tmState=()=>TM;

function screenHtml(u,w,day){const L=T().LOG(),C=cols(u),mc=mCur(u),U=units(w,day),grp=U.filter(x=>x.am===u.am),ix=grp.findIndex(x=>x.id===u.id);
 const first=L[keyOf(u,w,day,1)];
 const rest=window.F2C_restSec?F2C_restSec(u.name,u.ex.rest):60,rs=rest>=60?Math.floor(rest/60)+":"+String(rest%60).padStart(2,"0"):rest+" s";
 let rows="";let nextOpen=0;const carry={};const XT=lifting(u);
 for(let k=1;k<=u.sets;k++){const key=keyOf(u,w,day,k),v=L[key]||{},pv=prevOf(u,w,day,k,L);if(!v.done&&!nextOpen)nextOpen=k;
  const sug=c=>{let s=suggest(u,c,pv,k>1?L[keyOf(u,w,day,k-1)]:null);if((!s||s==="BW")&&carry[c.f])s=carry[c.f];s=s||"";carry[c.f]=v[c.f]||(s!=="BW"?s:"");return s};
  rows+=`<div class="jfset${v.done?" done":""}${!v.done&&nextOpen===k?" cur":""}" data-jfk="${e_(key)}" data-n="${k}"><span class="jfn">${k}</span>${C.map(c=>`<input class="jfin" data-f="${c.f}" inputmode="${c.m||"numeric"}" value="${e_(c.f==="reps"&&CARRY.test(u.name)&&v.reps&&v.u&&v.u!==cUnit(u)?toUnit(v.reps,v.u,cUnit(u),v.lf):(v[c.f]||""))}" placeholder="${e_(sug(c))}" aria-label="${e_(c.l)}, set ${k}">`).join("")}${XT?sel("rir",RIRS,v.rir,"Reps in reserve, set "+k)+sel("t",TEMPOS,v.t,"Tempo used, set "+k):""}<button type="button" class="jfok" data-jfok aria-label="Log set ${k}">✓</button></div>`}
 const allDone=!nextOpen,canSets=!(u.warm&&u.kot),xt=lifting(u);
 const pv1=prevOf(u,w,day,1,L);
 const notes=[u.how,u.ex.notes&&!(u.warm&&u.kot)?u.ex.notes:""].filter(Boolean).join(" ");
 const vid=window.F2C_videos?F2C_videos.videoFor(u.name):{url:"https://www.youtube.com/results?search_query="+encodeURIComponent(u.name+" form shorts")};
 return `<div class="jfx" role="dialog" aria-label="${e_(u.name)}">
  <div class="jfhero">${(mc&&mc.lib)||u.lib?`<img src="${IMG((mc&&mc.lib)||u.lib)}" alt="">`:`<a class="jfvid" href="${e_(vid.url)}" target="_blank" rel="noopener"><b>▶</b><span>Watch how to do it</span></a>`}
   <button type="button" class="jfbtn jfback" data-jfback aria-label="Back to the list">‹</button>
   <div class="jftopr"><button type="button" class="jfbtn" data-jfpanel="how" aria-label="How to">ⓘ</button><button type="button" class="jfbtn" data-jfpanel="hist" aria-label="History">≡</button></div>
   <div class="jfseg">${grp.map((x,i)=>`<i class="${i===ix?"on":progress(x,w,day,L)===x.sets?"ok":""}"></i>`).join("")}</div></div>
  <div class="jfbody">
   <div class="jfhead"><h3>${e_(u.name)}</h3>${pv1&&(pv1.wt||pv1.reps)?`<span class="jflast">Last: ${e_([pv1.wt,pv1.reps].filter(Boolean).join(" × "))}${pv1.mth?` · ${e_(pv1.mth)}`:""}${pv1.g&&GRIPS[pv1.g]?` · ${e_(GRIPS[pv1.g][0].replace(/ \(.*\)$/,""))}`:""}</span>`:""}</div>
   <div class="jfmrow"><button type="button" class="jfmth" data-jfpanel="mth"><span style="overflow:hidden;text-overflow:ellipsis">⇄ ${mc?e_(mc.l.replace(/\s*\([^)]*\)\s*$/,"")):"Method: how you're doing it"}</span><small>change</small></button><button type="button" class="jfnoeq" data-jfpanel="noeq">🚫 Don't have the equipment?</button></div>
   ${mc&&mc.how?`<p class="jfmhow">${e_(mc.how)}</p>`:""}
   ${gripHtml(u)}
   <div class="jfpanel" data-jfp="mth" hidden>${mthPanel(u)}</div>
   <div class="jfpanel" data-jfp="noeq" hidden>${noEqPanel(u)}</div>
   ${CARRY.test(u.name)&&!u.warm?`<div class="jfunit" role="group" aria-label="Log in">${["len","m","yd","ft","sec"].map(k=>`<button type="button" data-jfunit="${k}" class="${cUnit(u)===k?"on":""}">${UL[k]==="Sec"?"Time":UL[k]}</button>`).join("")}</div>
    ${cUnit(u)==="len"?`<div class="jflane"><label>Your space <input data-jflane inputmode="decimal" value="${(R()||{}).laneFt?laneShow():""}" placeholder="${laneU()==="ft"?LANE_FT:laneU()==="yd"?10:9}" aria-label="Length of your walking space"></label><select data-jflaneu aria-label="Space unit">${["ft","yd","m"].map(k=>`<option value="${k}"${laneU()===k?" selected":""}>${({ft:"feet",yd:"yards",m:"meters"})[k]}</option>`).join("")}</select><span data-jflanetx>${laneTxt(u)}</span></div>`:""}`:""}
   <div class="jfchips"><span class="jfrest" data-rs="${e_(rs)}">⏱ Rest ${rs}</span><span>${e_(rx(u))}</span>${u.ex.tempo?`<span>${e_(u.ex.tempo)}</span>`:""}${u.warm?'<span class="jfwu">Warm-up</span>':""}</div>
   ${tmHtml(u,nextOpen)}
   ${notes&&!(mc&&mc.how)?`<p class="jfcue" data-jfcue>${e_(notes)}</p>`:""}
   ${!u.warm&&window.F2C_chip?F2C_chip(u.s):""}
   <div class="jfpanel" data-jfp="how" hidden><div class="jfsteps" data-jfsteps="${e_((mc&&mc.lib)||u.lib||"")}"></div><p><a href="${e_(vid.url)}" target="_blank" rel="noopener">▶ Watch a video</a></p>
    ${u.added?`<p><button type="button" class="linkbtn small" data-jfrm="${e_(u.ex.addId)}">Remove this exercise</button></p>`:""}
    <p><button type="button" class="linkbtn small" data-jfmove>${u.am?"Move to the workout":"Move to the split part"}</button></p></div>
   <div class="jfpanel" data-jfp="hist" hidden>${window.F2C_hist?F2C_hist(u.s,w,day,L):""}</div>
   <div class="jftab${xt?" xt":""}" style="--c:${C.length}"><div class="jfth"><span>Set</span>${C.map(c=>`<span>${e_(c.l)}</span>`).join("")}${xt?`<span title="Reps in reserve: how many more reps you could have done">RIR</span><span>Tempo</span>`:""}<span></span></div>${rows}
    ${u.kot&&STAIRS.test(u.name)?stairHtml(u,w,day,L):""}
    ${xt?`<p class="jfleg">RIR = reps you had left in the tank. Tempo = how you lowered it. Both optional.</p>`:""}
    ${canSets?`<div class="jfsetbtns"><button type="button" class="linkbtn" data-jfaddset>+ Add set</button>${u.sets>1?`<button type="button" class="linkbtn" data-jfdelset>Delete last set</button>`:""}</div>`:""}</div>
  </div>
  <div class="jffoot"><button type="button" class="jfnav" data-jfgo="-1" ${ix<=0?"disabled":""} aria-label="Previous exercise">‹</button>
   <button type="button" class="btn primary jflog" ${allDone?`data-jfgo="1">${ix<grp.length-1?"Next exercise ›":"All done ✓"}`:`data-jflog>Log set ${nextOpen}`}</button>
   <button type="button" class="jfnav" data-jfgo="1" ${ix>=grp.length-1?"disabled":""} aria-label="Next exercise">›</button></div></div>`}
function host(){let h=$("jfHost");if(!h){h=document.createElement("div");h.id="jfHost";document.body.appendChild(h)}return h}
function barH(){const b=$("wkbar");const r=b&&!b.hidden?b.getBoundingClientRect():null;document.body.style.setProperty("--wkbarh",r&&r.height?Math.max(0,innerHeight-r.top+6)+"px":"0px")}
setInterval(()=>{if(CUR)barH()},1000);
setInterval(()=>{if(!CUR)return;const c=document.querySelector("#jfHost .jfrest");if(!c)return;const r=window.F2C_restLeft&&F2C_restLeft();
 if(r&&r.left>0){const s=Math.ceil(r.left);c.textContent=`⏱ Rest ${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}`;c.classList.add("on");c.classList.toggle("last",s<=3)}else{c.textContent="⏱ Rest "+c.dataset.rs;c.classList.remove("on","last")}},250);
function open(w,day,id,push){const u=find(w,day,id);if(!u)return close();CUR={w,day,id};const h=host();h.innerHTML=screenHtml(u,w,day);setTimeout(barH,50);h.hidden=false;document.body.classList.add("jfopen");
 if(push!==false)try{history.pushState({jf:1},"")}catch(e){}
 const y=h.querySelector(".jfset.cur");if(y)setTimeout(()=>y.scrollIntoView({block:"nearest"}),30)}
window.F2C_jfOpen=open;
function rerenderScreen(){if(!CUR)return;const h=host(),ae=document.activeElement,fk=ae&&ae.closest&&ae.closest(".jfset")?[ae.closest(".jfset").dataset.jfk,ae.dataset.f,ae.selectionStart]:ae&&ae.dataset&&ae.dataset.jfstair?["stair",ae.dataset.jfstair]:null,sc=(h.querySelector(".jfbody")||{}).scrollTop||0,open1=[...h.querySelectorAll(".jfpanel:not([hidden])")].map(p=>p.dataset.jfp);
 const u=find(CUR.w,CUR.day,CUR.id);if(!u)return close();h.innerHTML=screenHtml(u,CUR.w,CUR.day);open1.forEach(k=>{const p=h.querySelector(`[data-jfp="${k}"]`);if(p){p.hidden=false;if(k==="how")steps(p)}});const b=h.querySelector(".jfbody");if(b)b.scrollTop=sc;
 if(fk){const el=fk[0]==="stair"?h.querySelector(`[data-jfstair="${fk[1]}"]`):h.querySelector(`.jfset[data-jfk="${CSS.escape(fk[0])}"] [data-f="${fk[1]}"]`);if(el){el.focus({preventScroll:true});try{if(fk[2]!=null)el.setSelectionRange(fk[2],fk[2])}catch(e){}}}}
function close(fromPop){if(!CUR&&!document.body.classList.contains("jfopen"))return;CUR=null;const h=$("jfHost");if(h){h.hidden=true;h.innerHTML=""}document.body.classList.remove("jfopen");
 if(!fromPop)try{if(history.state&&history.state.jf)history.back()}catch(e){}
 try{const y=scrollY;T().show("workouts");requestAnimationFrame(()=>scrollTo(0,y))}catch(e){}}
window.F2C_jfClose=close;
addEventListener("popstate",()=>{if(CUR)close(true)});
let LIBD=null;async function lib(){if(LIBD)return LIBD;try{LIBD=await (await fetch("lib/exercises.json")).json()}catch(e){LIBD=[]}return LIBD}
async function steps(p){const box=p.querySelector("[data-jfsteps]");if(!box||box.dataset.done||!box.dataset.jfsteps)return;box.dataset.done=1;const L=await lib(),x=L.find(z=>z.i===box.dataset.jfsteps);if(x&&x.t)box.innerHTML=`<ol>${x.t.map(s=>`<li>${e_(s)}</li>`).join("")}</ol>`}

/* ---------- logging: numbers in = done ---------- */
function setVal(key,f,val){const L=T().LOG();L[key]=L[key]||{};if(val==="")delete L[key][f];else L[key][f]=val;
 if(f==="reps"&&CUR){const u=find(CUR.w,CUR.day,CUR.id);if(u&&CARRY.test(u.name)){if(val==="")delete L[key].u;else{L[key].u=cUnit(u);if(L[key].u==="len")L[key].lf=laneFt();else delete L[key].lf}}}}
function evalRow(row,fromTap){const u=find(CUR.w,CUR.day,CUR.id);if(!u)return;const key=row.dataset.jfk,C=cols(u),L=T().LOG();const v=L[key]||{};const was=!!v.done,now=doneBy(C,v);
 if(now&&!was){L[key]=Object.assign(L[key]||{},{done:true});{const m=mCur(u);if(m)L[key].mth=m.l;else delete L[key].mth;const g=gripCur(u);if(g)L[key].g=g;else delete L[key].g}
  window.F2C_KI=window.F2C_KI||{};F2C_KI[key]={ex:u.name,rest:u.ex.rest,range:u.ex.reps};
  if(!(window.F2C_wkActive&&F2C_wkActive())&&window.F2C_wkBegin){F2C_wkBegin(`w${CUR.w}|${CUR.day}`,u.am?"am":"main");setTimeout(barH,100)}
  T().touch();window.F2C_setChanged&&F2C_setChanged(key);window.F2C_setDone&&F2C_setDone(key,true);maybeFinish();return true}
 if(!now&&was){L[key].done=false;T().touch();return true}
 T().touch();return false}
const timers={};
document.addEventListener("input",e=>{const t0=e.target;if(t0.dataset&&t0.dataset.jflane!=null&&CUR){const r=R(),v=parseFloat(t0.value);if(v>0)r.laneFt=Math.round(v*LU[laneU()]*10)/10;else delete r.laneFt;T().touch();
  const u=find(CUR.w,CUR.day,CUR.id),p=document.querySelector("#jfHost [data-jflanetx]");if(p&&u)p.textContent=laneTxt(u);
  clearTimeout(window._jfLaneT);window._jfLaneT=setTimeout(()=>{if(CUR&&!document.activeElement.matches("[data-jflane]"))rerenderScreen()},800);return}});
document.addEventListener("change",e=>{const t=e.target;if(!t.dataset||!CUR)return;if(t.dataset.jflaneu!=null){const r=R();r.laneU=t.value;T().touch();rerenderScreen();return}if(t.dataset.jflane!=null)rerenderScreen()});
document.addEventListener("input",e=>{const t=e.target;if(t.dataset&&t.dataset.jfstair&&CUR){const r=R(),v=parseFloat(t.value);if(t.dataset.jfstair==="n"){if(v>0)r.stairSteps=Math.round(v);else delete r.stairSteps}else{if(v>0)r.stairRise=v;else delete r.stairRise}T().touch();
  const p=document.querySelector("#jfHost [data-jfstairtot]"),u=find(CUR.w,CUR.day,CUR.id);if(p&&u)p.innerHTML=stairTxt(stairInfo(u,CUR.w,CUR.day,T().LOG()));return}
 if(t.dataset&&t.dataset.f==="trips"&&CUR)setTimeout(()=>{const p=document.querySelector("#jfHost [data-jfstairtot]"),u=find(CUR.w,CUR.day,CUR.id);if(p&&u)p.innerHTML=stairTxt(stairInfo(u,CUR.w,CUR.day,T().LOG()))},0);
 if(!t.classList||!t.classList.contains("jfin")||!CUR)return;const row=t.closest(".jfset");setVal(row.dataset.jfk,t.dataset.f,t.value.trim());
 clearTimeout(timers[row.dataset.jfk]);timers[row.dataset.jfk]=setTimeout(()=>{if(!CUR)return;const r2=document.querySelector(`.jfset[data-jfk="${CSS.escape(row.dataset.jfk)}"]`);if(r2&&!r2.contains(document.activeElement)&&evalRow(r2))rerenderScreen();else if(r2)evalRow(r2)},1500)});
document.addEventListener("change",e=>{const t=e.target;if(t.classList&&t.classList.contains("jfsel")&&CUR){const row=t.closest(".jfset");setVal(row.dataset.jfk,t.dataset.f,t.value);t.classList.toggle("on",!!t.value);T().touch();return}
 if(!t.classList||!t.classList.contains("jfin")||!CUR)return;const row=t.closest(".jfset");clearTimeout(timers[row.dataset.jfk]);
 setTimeout(()=>{if(!CUR)return;const r2=document.querySelector(`.jfset[data-jfk="${CSS.escape(row.dataset.jfk)}"]`);if(!r2)return;const ch=evalRow(r2);if(ch)rerenderScreen()},0)});
function logRow(row){const L=T().LOG(),key=row.dataset.jfk,v=L[key]||{};
 if(v.done){v.done=false;T().touch();rerenderScreen();return}
 row.querySelectorAll(".jfin").forEach(i=>{const val=(i.value||i.placeholder||"").trim();if(val&&!/^(reps|lb|min|sec|bw)$/i.test(val))setVal(key,i.dataset.f,val)});
 const u=find(CUR.w,CUR.day,CUR.id),C=cols(u);if(!doneBy(C,L[key])){const miss=row.querySelector(".jfin:placeholder-shown");if(miss)miss.focus();return}
 evalRow(row,true);rerenderScreen()}

/* ---------- clicks ---------- */
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-jfunit]");if(b&&CUR){const u=find(CUR.w,CUR.day,CUR.id),r=R();r.carryUnit=r.carryUnit||{};r.carryUnit[u.s]=b.dataset.jfunit;T().touch();rerenderScreen();return}
 const c=e.target.closest&&e.target.closest("[data-jfcue]");if(c)c.classList.toggle("open");
 const f=e.target.closest&&e.target.closest("[data-jffold]");if(f){const k=f.dataset.jffold;window._jfShow=window._jfShow||{};window._jfShow[k]=!window._jfShow[k];try{const y=scrollY;T().show("workouts");requestAnimationFrame(()=>scrollTo(0,y))}catch(x){}}});
document.addEventListener("click",async e=>{const t=e.target.closest&&e.target.closest("[data-jfu],[data-jfback],[data-jfok],[data-jflog],[data-jfgo],[data-jfpanel],[data-jfaddset],[data-jfdelset],[data-jfadd],[data-jfrm],[data-jfmove],[data-jfpick],[data-jfaddgo],[data-jfmth],[data-jfswap],[data-jfgr],[data-jftmgo],[data-jftmstop],[data-jftmx]");if(!t)return;
 const ui=T().ui;
 if(t.dataset.jfu!=null&&!e.target.closest("[data-jfgrip]")){open(ui.week,ui.day,t.dataset.jfu);return}
 if(t.dataset.jfback!=null){close();return}
 if(!CUR&&!t.dataset.jfadd&&t.dataset.jfpick==null&&t.dataset.jfaddgo==null)return;
 if(t.dataset.jfok!=null){logRow(t.closest(".jfset"));return}
 if(t.dataset.jflog!=null){const row=host().querySelector(".jfset.cur")||host().querySelector(".jfset:not(.done)");if(row)logRow(row);return}
 if(t.dataset.jfgo){const U=units(CUR.w,CUR.day),u=U.find(x=>x.id===CUR.id),grp=U.filter(x=>x.am===u.am),ix=grp.findIndex(x=>x.id===u.id),nx=grp[ix+(+t.dataset.jfgo)];
  if(nx)open(CUR.w,CUR.day,nx.id,false);else close();return}
 if(t.dataset.jfpanel){if(/^(mth|noeq)$/.test(t.dataset.jfpanel))host().querySelectorAll(`[data-jfp="${t.dataset.jfpanel==="mth"?"noeq":"mth"}"]`).forEach(x=>x.hidden=true);const p=host().querySelector(`[data-jfp="${t.dataset.jfpanel}"]`);if(p){p.hidden=!p.hidden;if(!p.hidden)steps(p)}return}
 if(t.dataset.jfaddset!=null||t.dataset.jfdelset!=null){const u=find(CUR.w,CUR.day,CUR.id),r=R(),k=`w${CUR.w}|${CUR.day}|${u.s}`;r.extraSets=r.extraSets||{};
  const cur=r.extraSets[k]||0;if(t.dataset.jfaddset!=null)r.extraSets[k]=cur+1;else{if(u.sets<=1)return;const lk=keyOf(u,CUR.w,CUR.day,u.sets),L=T().LOG();delete L[lk];r.extraSets[k]=cur-1;if(!r.extraSets[k])delete r.extraSets[k]}
  T().touch();rerenderScreen();return}
 if(t.dataset.jfmove!=null){moveSplit(CUR.w,CUR.day,CUR.id);rerenderScreen();return}
 if(t.dataset.jfrm){if(!confirm("Remove this exercise?"))return;const r=R(),a=r.addEx||{},id=t.dataset.jfrm;["all","wk"].forEach(sc=>{const o=a[sc]||{};for(const k in o)o[k]=(o[k]||[]).filter(x=>x.addId!==id)});T().touch();close();return}
 if(t.dataset.jfgr){const u=find(CUR.w,CUR.day,CUR.id),r=R(),k=T().slug(u.name);r.exGrip=r.exGrip||{};r.exGrip[k]=t.dataset.jfgr;
  const L=T().LOG();for(let n=1;n<=u.sets;n++){const x=L[keyOf(u,CUR.w,CUR.day,n)];if(x&&!x.done)x.g=t.dataset.jfgr}T().touch();rerenderScreen();return}
 if(t.dataset.jftmgo!=null){const u=find(CUR.w,CUR.day,CUR.id),tf=tmField(u),row=host().querySelector(".jfset.cur")||host().querySelector(".jfset:not(.done)");if(!tf||!row)return;
  try{window.F2C_beep&&F2C_beep(1,0.01,0.0001)}catch(e){}
  TM={id:u.id,w:CUR.w,day:CUR.day,key:row.dataset.jfk,f:tf.f,unit:tf.unit,target:tmTarget(row,tf.f,tf.unit),t0:Date.now()};try{navigator.wakeLock&&navigator.wakeLock.request("screen").then(l=>TM&&(TM.wl=l)).catch(()=>{})}catch(e){}
  rerenderScreen();tmTick();return}
 if(t.dataset.jftmx!=null){try{TM&&TM.wl&&TM.wl.release()}catch(e){}TM=null;rerenderScreen();return}
 if(t.dataset.jftmstop!=null){if(!TM)return;const run=(Date.now()-TM.t0)/1000-3;const x=TM;try{x.wl&&x.wl.release()}catch(e){}TM=null;
  if(run>=1){const val=x.unit==="min"?String(Math.round(run/6)/10):String(Math.round(run));setVal(x.key,x.f,val);
   const row=host().querySelector(`.jfset[data-jfk="${CSS.escape(x.key)}"]`);if(row){const inp=row.querySelector(`[data-f="${x.f}"]`);if(inp)inp.value=val;evalRow(row,true)}else T().touch()}
  rerenderScreen();return}
 if(t.dataset.jfmth!=null){const u=find(CUR.w,CUR.day,CUR.id),r=R(),k=mKey(u);r.exMethod=r.exMethod||{};const v=t.dataset.jfmth;
  if(v==="other"){const tx=(host().querySelector("[data-jfmthtxt]")||{}).value||"";if(!tx.trim()){const i=host().querySelector("[data-jfmthtxt]");i&&i.focus();return}r.exMethod[k]={k:"other",l:tx.trim().slice(0,40),wt:!!(host().querySelector("[data-jfmthwt]")||{}).checked}}
  else if(v)r.exMethod[k]={k:v};else delete r.exMethod[k];
  const L=T().LOG(),m=mCur(u);for(let n=1;n<=u.sets;n++){const x=L[keyOf(u,CUR.w,CUR.day,n)];if(x&&!x.done){if(m)x.mth=m.l;else delete x.mth}}
  host().querySelectorAll('[data-jfp="mth"],[data-jfp="noeq"]').forEach(pp=>pp.hidden=true);T().touch();rerenderScreen();return}
 if(t.dataset.jfswap!=null){const u=find(CUR.w,CUR.day,CUR.id),r=R(),base=u.ex.orig||u.ex.name,day=CUR.day,k=`${day}|${T().slug(base)}`;r.swaps=r.swaps||{};
  if(t.dataset.jfswap)r.swaps[k]=t.dataset.jfswap;else delete r.swaps[k];const nid=T().slug(t.dataset.jfswap||base);
  const o=(r.exOrder||{})[day];if(o){const i=o.indexOf(u.id);if(i>=0)o[i]=nid}const sc=(r.exSect||{})[day];if(sc&&sc[u.id]){sc[nid]=sc[u.id];delete sc[u.id]}
  host().querySelectorAll('[data-jfp="mth"],[data-jfp="noeq"]').forEach(pp=>pp.hidden=true);T().touch();CUR.id=nid;rerenderScreen();return}
 if(t.dataset.jfadd){addSheet(t.dataset.jfadd);return}
 if(t.dataset.jfpick!=null){const f=$("jfAddF");if(f){f.querySelector('[name="nm"]').value=t.dataset.jfpick;f.dataset.lib=t.dataset.lib||"";f.querySelectorAll("[data-jfpick]").forEach(b=>b.classList.toggle("on",b===t))}return}
 if(t.dataset.jfaddgo!=null){const f=$("jfAddF"),g=n=>f.querySelector(`[name="${n}"]`).value.trim(),name=g("nm");if(!name){f.querySelector('[name="nm"]').focus();return}
  const scope=f.querySelector('[name="sc"]:checked').value,sect=f.dataset.sect,day=ui.day,ex={name,sets:+g("sets")||3,reps:g("reps")||"10",rest:"",notes:""};if(f.dataset.lib)ex.lib=f.dataset.lib;else if(window.F2C_libFind){const id=F2C_libFind(name);if(id)ex.lib=id}
  window.F2C_addEx&&F2C_addEx(ex,scope);const r=R(),id=T().slug(name);r.exSect=r.exSect||{};r.exSect[day]=r.exSect[day]||{};r.exSect[day][id]=sect;
  const U=units(ui.week,day).map(u=>u.id).filter(x=>x!==id),lastIx=(()=>{const L=units(ui.week,day);let k=-1;L.forEach((u,i)=>{if(u.id!==id&&(u.am?"am":"main")===sect)k=U.indexOf(u.id)});return k})();
  U.splice(lastIx+1,0,id);r.exOrder=r.exOrder||{};r.exOrder[day]=U;T().touch();window.F2C_pdClose&&F2C_pdClose();setTimeout(()=>{try{T().show("workouts")}catch(e){}},50);return}
});

/* ---------- add exercise ---------- */
const QUICK=[["Push-up","Pushups"],["Pull-up","Pullups"],["Plank","Plank"],["Dumbbell curl","Dumbbell_Bicep_Curl"],["Bodyweight squat","Bodyweight_Squat"],["Glute bridge","Butt_Lift_Bridge"],["Dead bug","Dead_Bug"],["Farmer's walk","Farmers_Walk"],["Band pull-apart","Band_Pull_Apart"],["Jump rope","Rope_Jumping"]];
function addSheet(sect){let hold=$("jfAddHold");if(!hold){hold=document.createElement("div");hold.id="jfAddHold";hold.hidden=true;document.body.appendChild(hold)}
 const day=T().ui.day;
 hold.innerHTML=`<div id="jfAddF" data-sect="${e_(sect)}"><label class="small">Exercise<input name="nm" type="text" placeholder="Search or type a name" autocomplete="off" data-jfsearch></label>
  <div class="jfquick">${QUICK.map(([q,id])=>`<button type="button" class="jfchip" data-jfpick="${e_(q)}" data-lib="${e_(id)}">${e_(q)}</button>`).join("")}</div><div class="jfres" id="jfRes"></div>
  <div class="jfaddrow"><label class="small">Sets<input name="sets" type="number" inputmode="numeric" value="3" min="1"></label><label class="small">Reps<input name="reps" type="text" value="10"></label></div>
  <div class="jfscope"><label><input type="radio" name="sc" value="wk" checked> Today only</label><label><input type="radio" name="sc" value="all"> Every ${e_(day)}</label></div>
  <p class="small muted">It goes at the end of ${sect==="am"?"the split part":"the workout"}. Drag ⋮⋮ to put it anywhere.</p>
  <button type="button" class="btn primary" data-jfaddgo>Add</button></div>`;
 const n=$("jfAddF");n.hidden=true;window.F2C_pdOpen&&F2C_pdOpen("Add exercise",[n],"",()=>{});setTimeout(()=>{const i=n.querySelector('[name="nm"]');i&&i.focus()},200)}
let sT=null;document.addEventListener("input",e=>{if(!e.target.matches||!e.target.matches("[data-jfsearch]"))return;const q=e.target.value.trim().toLowerCase(),f=$("jfAddF");if(f)f.dataset.lib="";
 clearTimeout(sT);sT=setTimeout(async()=>{const box=$("jfRes");if(!box)return;if(q.length<2){box.innerHTML="";return}const L=await lib(),w=q.split(/\s+/);
  const r=L.filter(x=>w.every(k=>x.n.toLowerCase().includes(k))).sort((a,b)=>a.n.length-b.n.length).slice(0,8);
  box.innerHTML=r.map(x=>`<button type="button" class="jfresi" data-jfpick="${e_(x.n)}" data-lib="${e_(x.i)}"><img src="${IMG(x.i)}" alt="" loading="lazy"><span>${e_(x.n)}</span></button>`).join("")},200)});

/* ---------- drag to reorder ---------- */
let DRAG=null;
document.addEventListener("pointerdown",e=>{const g=e.target.closest&&e.target.closest("[data-jfgrip]");if(!g)return;const row=g.closest(".jfrow");if(!row)return;e.preventDefault();
 const r=row.getBoundingClientRect();DRAG={row,y0:e.clientY,dy:r.top-e.clientY,ph:document.createElement("div")};DRAG.ph.className="jfrow jfgap";DRAG.ph.style.height=r.height+"px";
 row.after(DRAG.ph);row.classList.add("drag");row.style.width=r.width+"px";row.style.top=r.top+"px";row.style.left=r.left+"px";try{g.setPointerCapture(e.pointerId)}catch(x){}},{passive:false});
document.addEventListener("pointermove",e=>{if(!DRAG)return;e.preventDefault();DRAG.row.style.top=(e.clientY+DRAG.dy)+"px";
 DRAG.row.style.visibility="hidden";const el=document.elementFromPoint(e.clientX,e.clientY);DRAG.row.style.visibility="";
 const over=el&&el.closest&&el.closest(".jfrow:not(.drag):not(.jfgap)"),rows=el&&el.closest&&el.closest(".jfrows"),sec=el&&el.closest&&el.closest(".jfsec");
 if(over){const b=over.getBoundingClientRect();if(e.clientY<b.top+b.height/2)over.before(DRAG.ph);else over.after(DRAG.ph)}
 else if(sec&&!rows){const rs=sec.querySelector(".jfrows");if(rs&&!rs.contains(DRAG.ph))rs.appendChild(DRAG.ph)}
 if(e.clientY<60)scrollBy(0,-12);else if(e.clientY>innerHeight-140)scrollBy(0,12)},{passive:false});
document.addEventListener("pointerup",()=>{if(!DRAG)return;const {row,ph}=DRAG;DRAG=null;row.classList.remove("drag");row.style.cssText="";ph.replaceWith(row);
 const day=T().ui.day,r=R(),ids=[...document.querySelectorAll("#v-workouts .jfrow[data-jfu]")].map(x=>x.dataset.jfu);r.exOrder=r.exOrder||{};r.exOrder[day]=ids;
 r.exSect=r.exSect||{};r.exSect[day]=r.exSect[day]||{};const sec=row.closest(".jfsec");if(sec&&document.querySelectorAll("#v-workouts .jfsec").length>1)r.exSect[day][row.dataset.jfu]=sec.dataset.jfsec;
 T().touch();setTimeout(()=>{try{const y=scrollY;T().show("workouts");requestAnimationFrame(()=>scrollTo(0,y))}catch(e){}},30)});

/* ---------- starting a workout opens the first exercise left ---------- */
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-wkstart],[data-wkam],[data-wkpart]");if(!b||!window.F2C_jfOn()||!document.querySelector("#v-workouts .jflist"))return;
 setTimeout(()=>{try{const ui=T().ui,A=window.F2C_wkActive&&F2C_wkActive();if(!A)return;const am=A.mode==="am",U=units(ui.week,ui.day),L=T().LOG();
  const pool=am?U.filter(u=>u.am):U.filter(u=>!u.am).concat(U.filter(u=>u.am)),u=pool.find(x=>progress(x,ui.week,ui.day,L)<x.sets);if(u)open(ui.week,ui.day,u.id)}catch(err){console.warn("[F2C] jf start",err)}},250)});
/* v2.53.3: when the last set of the running part is logged, the part finishes by itself: no "Done?" question, the timer stops,
   the summary shows. Morning part = the morning section; workout = everything not in the morning section. */
window.F2C_jfAllDone=function(){try{const A=window.F2C_wkActive&&F2C_wkActive();if(!A)return false;const p=A.k.split("|"),w=+p[0].slice(1),day=p[1],L=T().LOG(),U=units(w,day);
 const pool=A.mode==="am"?U.filter(u=>u.am):U.filter(u=>!u.am);return pool.length>0&&pool.every(u=>progress(u,w,day,L)>=u.sets)}catch(e){return false}};
let finT=null;function maybeFinish(){clearTimeout(finT);finT=setTimeout(()=>{if(!window.F2C_jfAllDone()||!window.F2C_wkFinishNow)return;if(CUR)close();setTimeout(()=>F2C_wkFinishNow(),120)},900)}

const css=document.createElement("style");css.textContent=`
#v-workouts.jfon > .addbox,#v-workouts.jfon .wkn,#v-workouts.jfon .wksplit{display:none!important}
.jflist{margin:8px 0}.jfsum{color:var(--muted);font-size:.82rem;margin:4px 2px 8px}
.jfsec{margin:10px 0 14px}.jfsech{display:flex;align-items:baseline;gap:8px;margin:4px 2px 6px}.jfsech b{font-size:1rem}.jfsech small{color:var(--muted)}.jfsec[data-jfsec="am"] .jfsech b{color:#f59e0b}
.jfnote{margin:0 2px 8px;font-size:.8rem;line-height:1.4}#v-workouts.trackday:not(.trackshow) .jflist{display:none}
.jfrows{display:grid;gap:2px}.jfrow{display:grid;grid-template-columns:20px 64px 1fr 30px;align-items:center;gap:12px;padding:8px 6px;border-radius:12px;cursor:pointer;background:transparent;touch-action:pan-y;user-select:none}
.jfrow:active{background:rgba(255,255,255,.04)}.jfgrip{color:var(--muted);font-size:1rem;letter-spacing:-3px;cursor:grab;touch-action:none;padding:12px 0;text-align:center}
.jfimg{width:64px;height:64px;border-radius:10px;overflow:hidden;background:#2a3346;display:flex;align-items:center;justify-content:center}.jfimg img{width:100%;height:100%;object-fit:cover}
.jfph{font:800 1.4rem/1 Montserrat,system-ui;color:#9fb0c8}.jftx{min-width:0}.jftx b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:1rem;line-height:1.25}
.jftx small{display:block;color:var(--muted);font-size:.9rem;margin-top:3px}.jfwu{font-style:normal;font-size:.7rem;font-weight:700;color:#f59e0b;background:rgba(251,191,36,.14);border-radius:999px;padding:1px 7px;margin-right:6px}
.jfst{font-weight:800;color:#22c55e;text-align:center}.jfst i{display:inline-block;width:22px;height:22px;border-radius:50%;background:conic-gradient(#22d3ee calc(var(--p)*1%),rgba(255,255,255,.12) 0)}
.jfrow.done .jftx b{color:var(--muted)}.jfrow.drag{position:fixed;z-index:9999;background:var(--card,#1d2638);box-shadow:0 10px 30px rgba(0,0,0,.5);pointer-events:none}.jfgap{border:2px dashed rgba(34,211,238,.4);background:transparent}
.jfadd{width:100%;margin-top:6px;padding:12px;border:1px dashed var(--line);border-radius:12px;background:transparent;color:#22d3ee;font:600 .95rem inherit;cursor:pointer}
#jfHost{position:fixed;inset:0;z-index:2500;background:#0f1522;color:#e8edf2;--ink:#e8edf2;--muted:#9fb0c6;--line:#2b3a52;--card:#1a2234;--bg:#0f1522;--head:#e8edf2;color-scheme:dark}
#jfHost a{color:#7fd3ff}#jfHost .muted{color:#9fb0c6}#jfHost .jfpanel,#jfHost .jfsteps,#jfHost .jfsteps li{color:#dbe4ef}
body.jfopen #jfHost::after{content:"";position:fixed;left:0;right:0;bottom:0;height:var(--wkbarh,0px);background:#0f1522;pointer-events:none}body.jfopen{overflow:hidden}body.jfopen #wkbar{z-index:2600}
.jfx{display:flex;flex-direction:column;height:100%}.jfhero{position:relative;height:min(34vh,300px);background:#fff;flex:none;display:flex;align-items:center;justify-content:center}.jfhero img{height:100%;width:100%;object-fit:contain}
.jfph.big{font-size:4rem;color:#9fb0c8}.jfhero:has(.jfph){background:#1d2638}.jfbtn{position:absolute;top:12px;width:44px;height:44px;border-radius:12px;border:0;background:rgba(60,66,80,.55);color:#fff;font-size:1.4rem;cursor:pointer}
.jfback{left:12px;font-size:2rem;line-height:1}.jftopr{position:absolute;top:12px;right:12px;display:flex;gap:8px}.jftopr .jfbtn{position:static}
.jfseg{position:absolute;left:12px;right:12px;bottom:8px;display:flex;gap:4px}.jfseg i{flex:1;height:5px;border-radius:3px;background:rgba(120,130,150,.5)}.jfseg i.ok{background:#22c55e}.jfseg i.on{background:#3b82f6}
.jfbody{flex:1;overflow-y:auto;padding:12px 16px calc(120px + var(--wkbarh,0px))}.jfhead{display:flex;justify-content:space-between;gap:10px;align-items:flex-start}.jfhead h3{margin:0;font-size:1.3rem;line-height:1.2}.jflast{color:#60a5fa;font-weight:700;white-space:nowrap;font-size:.9rem;margin-top:4px}
.jfchips{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.jfchips span{background:#1d2638;border-radius:10px;padding:7px 11px;font-size:.88rem}
.jfpanel{background:#1a2234;border-radius:12px;padding:10px 12px;margin:6px 0 10px;font-size:.9rem;line-height:1.45}.jfpanel ol{margin:6px 0;padding-left:20px}.jfpanel a{color:#60a5fa}
.jftab{margin-top:6px}.jfth,.jfset{display:grid;grid-template-columns:30px repeat(var(--c),1fr) 40px;align-items:center;gap:6px}.jftab.xt .jfth,.jftab.xt .jfset{grid-template-columns:30px repeat(var(--c),minmax(0,1fr)) 52px 70px 40px}
.jfth{color:var(--muted);font-size:.8rem;padding:4px 0}.jfset{padding:5px 0;border-radius:10px}.jfset.cur{background:#1d2638}.jfn{text-align:center;font-weight:700;font-size:1rem}
#jfHost .jfin{width:100%;min-width:0;height:auto;margin:0;box-shadow:none;border-radius:0;background:transparent;border:0;border-bottom:2px solid transparent;color:#fff;font:700 1.3rem/1.2 system-ui;padding:3px 2px;text-align:left}#jfHost .jfin::placeholder{color:#5b667a}#jfHost .jfset.cur .jfin{border-bottom-color:#3b82f6}#jfHost .jfin:focus{outline:none;border-bottom-color:#60a5fa}
.jfok{width:38px;height:38px;border-radius:50%;border:2px solid #3a4558;background:transparent;color:#5b667a;font-size:1.3rem;cursor:pointer}.jfset.done .jfok{background:#22c55e;border-color:#22c55e;color:#06210f}.jfset.done .jfin{color:#a7f3d0}
.jfsel{width:100%;min-width:0;height:34px;padding:0 4px;border-radius:8px;border:1px solid #2c3648;background:#151c2b;color:#7b879b;font:600 .78rem system-ui;appearance:none;-webkit-appearance:none;text-align:center}.jfsel.on{color:#fff;border-color:#3b82f6;background:#1b2a46}
.jfcue{margin:2px 0 8px;font-size:.88rem;line-height:1.4;color:#c9d4e3;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;cursor:pointer}.jfcue.open{display:block}
.jfchips .jfrest.on{background:#0e7490;color:#fff;font-weight:800}.jfchips .jfrest.last{background:#16a34a}
.jfunit{display:flex;gap:6px;margin:6px 0 0}.jfunit button{flex:1;padding:6px 0;border-radius:8px;border:1px solid #2c3648;background:#151c2b;color:#9fb0c8;font:600 .85rem system-ui;cursor:pointer}.jfunit button.on{background:#1b2a46;border-color:#3b82f6;color:#fff}
.jfstairs{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0 4px}.jfstairs label{display:grid;gap:3px;font-size:.78rem;color:var(--muted)}#jfHost .jfstairs input{width:100%;height:36px;border-radius:8px;border:1px solid #2c3648;background:#151c2b;color:#fff;font:700 1.05rem system-ui;padding:0 8px}
.jfstairtot{font-size:.86rem;margin:4px 2px;line-height:1.4}
.jfleg{margin:6px 2px 0;font-size:.76rem;color:var(--muted)}
.jfsetbtns{display:flex;justify-content:space-between;padding:10px 4px}
.jffoot{position:absolute;left:0;right:0;bottom:0;display:grid;grid-template-columns:52px 1fr 52px;gap:10px;padding:12px 16px calc(12px + env(safe-area-inset-bottom));background:linear-gradient(transparent,#0f1522 30%)}
body.jfopen .jffoot{bottom:var(--wkbarh,0px)}.jfnav{height:52px;border-radius:14px;border:0;background:#1d2638;color:#fff;font-size:1.6rem;cursor:pointer}.jfnav:disabled{opacity:.35}.jflog{height:52px;font-size:1.1rem;border-radius:14px}
#jfAddF{display:grid;gap:10px}#jfAddF input[type=text],#jfAddF input[type=number]{width:100%}.jfquick{display:flex;flex-wrap:wrap;gap:6px}.jfchip{border:1px solid var(--line);background:transparent;color:inherit;border-radius:999px;padding:6px 11px;font:600 .82rem inherit;cursor:pointer}.jfchip.on{background:rgba(34,211,238,.2);border-color:#22d3ee}
.jfres{display:grid;gap:4px}.jfresi{display:grid;grid-template-columns:44px 1fr;gap:10px;align-items:center;text-align:left;background:transparent;border:0;color:inherit;padding:4px;border-radius:8px;cursor:pointer}.jfresi.on{background:rgba(34,211,238,.15)}.jfresi img{width:44px;height:44px;object-fit:cover;border-radius:8px}
.jfaddrow{display:grid;grid-template-columns:1fr 1fr;gap:10px}.jfscope{display:flex;gap:16px;font-size:.9rem}`;document.head.appendChild(css);
/* v2.53.2 (Nicholas, Dec 9 11:41): see every set without scrolling; see the whole workout list with less scrolling */
const css2=document.createElement("style");css2.textContent=`.jftm{display:flex;align-items:center;gap:10px;margin:0 0 8px;padding:8px 10px;border-radius:12px;background:#10243a;border:1px solid #1f4a73;min-width:0}.jftm.run{background:#0d2f2a;border-color:#1f7a6a}.jftm.over{background:#123b1d;border-color:#2fbf5a}
.jftmclk{font:700 1.9rem/1 ui-monospace,Menlo,monospace;color:#fff;min-width:84px}.jftmlbl{flex:1;min-width:0;font-size:.8rem;color:#a9c2dd;overflow:hidden;text-overflow:ellipsis}.jftmb{flex:none;padding:8px 12px}.jftmx{flex:none;background:none;border:0;color:#9fb0c6;font-size:1.1rem;padding:4px}
.jfgr{display:flex;align-items:center;gap:5px;margin:0 0 4px;flex-wrap:wrap}.jfgr>span{font-size:.78rem;color:#9fb0c6;margin-right:2px}.jfgr button{padding:5px 9px;border-radius:999px;border:1px solid #2b3a52;background:#101a2a;color:#cfe0f5;font-size:.8rem}.jfgr button.on{background:#22d3ee;border-color:#22d3ee;color:#04202a;font-weight:700}
.jfvid{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;background:linear-gradient(135deg,#0f2640,#16304f);color:#e6f6ff;text-decoration:none}.jfvid b{width:56px;height:56px;border-radius:50%;background:#22d3ee;color:#04202a;display:flex;align-items:center;justify-content:center;font-size:1.5rem;padding-left:4px}.jfvid span{font-weight:700}
.jflane{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin:0 0 8px;font-size:.82rem;color:#a9b8cc}.jflane label{display:flex;align-items:center;gap:6px;color:#dbe7f7}.jflane select{width:auto!important;flex:none;padding:6px 8px;border-radius:8px;border:1px solid #2b3a52;background:#0f1726;color:#fff;font-size:.9rem}.jflane input{width:64px;padding:6px 8px;border-radius:8px;border:1px solid #2b3a52;background:#0f1726;color:#fff;font-size:1rem}
.jfrow:has(.jfsplitbtn){grid-template-columns:18px 48px minmax(0,1fr) 24px 32px!important;gap:8px}.jfsplitbtn{flex:none;margin-left:0;width:32px;height:32px;border-radius:10px;border:1px solid var(--line,#2b3a52);background:transparent;color:var(--muted,#9fb0c6);font-size:1rem;line-height:1;padding:0}
.jfmrow{display:flex;flex-direction:column;gap:5px;margin:0 0 6px;min-width:0}.jfmth,.jfnoeq{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:left}.jfnoeq{padding:6px 10px;border-radius:10px;border:1px solid #5b3a2b;background:#2a1a14;color:#ffd2b8;font-size:.85rem}
.jfmth{display:flex;align-items:center;gap:8px;flex:1 1 auto;width:auto;margin:0;padding:7px 10px;border-radius:10px;border:1px solid #2b3a52;background:#152033;color:#dbe7f7;font-size:.9rem;text-align:left;min-width:0}.jfmth small{margin-left:auto;color:#7fb2ff;flex:none}
.jfmhow{margin:0 0 6px;font-size:.82rem;color:#a9b8cc}.jfmhd{margin:8px 0 2px;font-weight:700}.jfmopts{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.jfmopts .btn{white-space:normal;text-align:left}
.jfmother{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:6px 0}.jfmother input[data-jfmthtxt]{flex:1 1 160px;min-width:0;padding:7px 9px;border-radius:8px;border:1px solid #2b3a52;background:#0f1726;color:#fff}

.jfhero{height:min(22vh,180px)}.jfbtn{top:8px;width:40px;height:40px}.jftopr{top:8px}.jfseg{bottom:6px}
.jfbody{padding:10px 14px calc(70px + var(--wkbarh,0px))}.jfhead h3{font-size:1.05rem}.jflast{font-size:.82rem;margin-top:2px}
.jfchips{gap:6px;margin:6px 0}.jfchips span{padding:4px 9px;font-size:.8rem;border-radius:8px}.jfcue{font-size:.84rem;margin:0 0 6px;-webkit-line-clamp:2}
.jfth{padding:2px 0}.jfset{padding:3px 0}#jfHost .jfin{font-size:1.25rem}.jfsel{height:32px}.jfok{width:36px;height:36px;font-size:1.1rem}.jfleg{margin-top:2px}.jfsetbtns{padding:6px 4px}
.jffoot{grid-template-columns:44px 1fr 44px;gap:8px;padding:6px 12px 8px}.jfnav,.jflog{height:44px;border-radius:12px}.jflog{font-size:1rem}
body.jfopen .wkbar2{bottom:calc(4px + env(safe-area-inset-bottom));left:6px;right:6px;padding:6px 10px;gap:8px;border-radius:14px}
body.jfopen .wkbar2 .label{font-size:9px}body.jfopen .wkbar2 b{font-size:16px}body.jfopen .wkbar2 .rest b{font-size:20px}
body.jfopen .wkbar2 .wkpbtn{font-size:11px;padding:3px 7px}body.jfopen .wkbar2 .wkpbtns{gap:4px}
body.jfopen .wkbar2 .rest{grid-template-columns:auto auto 1fr auto auto auto;grid-template-areas:"l t b m p s";gap:2px 6px}
body.jfopen .wkbar2 .rest .restbar{grid-area:b;align-self:center}body.jfopen .wkbar2 .rest button{padding:4px 7px;font-size:12px}body.jfopen .wkbar2 .rest button[data-r="voice"]{display:none}
body.jfopen .wkbar2 .rest.idle .muted{display:none}body.jfopen .wkbar2 .fin{padding:6px 10px;font-size:13px}
.jfrows{gap:0}.jfrow{grid-template-columns:18px 48px 1fr 24px;gap:10px;padding:4px 4px}.jfimg{width:48px;height:48px;border-radius:8px}
.jftx b{-webkit-line-clamp:1;font-size:.95rem}.jftx small{font-size:.8rem;margin-top:1px}.jfgrip{padding:8px 0}.jfph{font-size:1.1rem}
.jfsec{margin:6px 0 10px}.jfsech{margin:2px 2px 4px}.jfsum{margin:2px 2px 4px;font-size:.78rem}.jfadd{padding:8px;margin-top:4px;font-size:.88rem}
.jfnote{margin:0 2px 4px;font-size:.78rem}.jfnote[data-jfcue]{display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden;cursor:pointer;border-left:3px solid #f59e0b;padding:3px 8px;background:rgba(251,191,36,.08);border-radius:0 6px 6px 0}.jfnote.open{display:block}
#v-workouts.jfon .wkstarts+p{display:none}#v-workouts.jfon .wkstarts{gap:8px}#v-workouts.jfon .wkgo{min-height:42px;padding:8px 10px}
#v-workouts.jfon .wherebox{padding:6px 0;display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px}#v-workouts.jfon .wherebox>.label{font-size:.72rem;margin:0}
#v-workouts.jfon .wherebox .seg button{padding:5px 9px;font-size:.78rem}#v-workouts.jfon .wherebox .eqbox{flex-basis:100%}#v-workouts.jfon .wherebox .eqbox summary{font-size:.74rem}
#v-workouts.jfon .sheethead h3{font-size:1rem;margin:0}#v-workouts.jfon .sheethead .pill{display:none}#v-workouts.jfon > .sheet{padding:10px 10px;gap:6px;row-gap:6px}#v-workouts.jfon .wherebox{margin:0}#v-workouts.jfon .jflist{margin:4px 0}
#v-workouts.jfon .sheethead{margin-bottom:4px}#v-workouts.jfon .wherebox summary{cursor:pointer;list-style:none;padding:2px 0}#v-workouts.jfon .wherebox summary::-webkit-details-marker{display:none}#v-workouts.jfon .wherebox summary .label{display:inline;font-size:.72rem}
#v-workouts.jfon .wkgo{min-height:40px;padding:6px 10px;font-size:.95rem}.jftx small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.jfnote[data-jfcue]{line-height:1.45}.jfnote[data-jfcue]:not(.open){display:block;white-space:nowrap;text-overflow:ellipsis;max-height:none}
body.jfopen .wkbar2 .wkpbtns{display:flex}
/* v2.53.3: nothing may push the page wider than the screen; a finished section is green and folds to one line */
#v-workouts{overflow-x:hidden}#v-workouts.jfon > .sheet,#v-workouts.jfon > .sheet > *,.jflist,.jfsec,.jfrows,.jfrow,.jftx{min-width:0;max-width:100%}.jfrow{width:100%;box-sizing:border-box}.jfnote{overflow:hidden}
#v-workouts .wkdone,#v-workouts .wdwhoop{min-width:0;max-width:100%;overflow-wrap:anywhere}
.jfsec.fin .jfsech{background:rgba(34,197,94,.12);border:1px solid rgba(34,197,94,.45);border-radius:10px;padding:8px 10px;cursor:pointer}.jfsec.fin .jfsech b{color:#22c55e!important}
.jfsec.fold .jfrows,.jfsec.fold .jfadd,.jfsec.fold .jfnote{display:none}#v-workouts.jfon .pcrow .pirow{padding:8px 12px}#v-workouts.jfon .pcrow{margin:6px 0}`;document.head.appendChild(css2);

/* ---------- v2.59 Weekly review: each exercise against the same day last week and the weeks before ----------
   Best set per session as an estimated 1-rep max (Epley: weight x (1 + reps/30); reps alone when there's no weight).
   Up / same / down against the last session; stalled = no gain in the best of the last 3 sessions over the session before them;
   missed = fewer sets done than planned 2 weeks running. Weights already move set to set by the progression engine;
   this looks at the whole exercise. "Send these to my coach" asks for the changes (nothing changes until then). */
const DIDX=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
function sessionsOf(slug){const L=T().LOG(),by={};for(const k in L){const m=k.match(/^w(\d+)\|(\w{3})\|([^|]+)\|(\d+)$/);if(!m||m[3]!==slug)continue;const v=L[k];if(!v||!(v.done||v.reps))continue;
  const id=m[1]+"|"+m[2];(by[id]=by[id]||{wk:+m[1],day:m[2],sets:[]}).sets.push({n:+m[4],wt:parseFloat(v.wt)||0,reps:parseFloat(v.reps)||0,done:!!v.done})}
 return Object.values(by).sort((a,b)=>a.wk-b.wk||DIDX.indexOf(a.day)-DIDX.indexOf(b.day))}
function trained(wk,day){const L=T().LOG(),p="w"+wk+"|"+day+"|";for(const k in L)if(k.startsWith(p)&&L[k]&&L[k].done)return true;return false}
const score=se=>Math.max(0,...se.sets.map(x=>x.wt?x.wt*(1+Math.min(x.reps,15)/30):x.reps));
const best=se=>{let b=null;se.sets.forEach(x=>{if(!b||score({sets:[x]})>score({sets:[b]}))b=x});return b};
const fmtSet=x=>x?(x.wt?`${x.wt} x ${x.reps}`:`${x.reps} reps`):"";
function reviewData(){const t=T(),W=t.currentWeek?t.currentWeek():T().ui.week,out=[];
 DIDX.forEach(day=>{let U=[];try{U=units(W,day)}catch(e){}
  U.filter(u=>!u.warm&&!/sprint|track|row(ing)? machine|zone|walk(?!.*farmer)|stride|skip|practice/i.test(u.name)).forEach(u=>{
   const S=sessionsOf(u.s).filter(x=>x.wk<W||(x.wk===W&&DIDX.indexOf(x.day)<=DIDX.indexOf(day)));if(!S.length)return;
   const last=S[S.length-1],prev=S[S.length-2],sc=S.map(score);let st="new";
   if(prev){const d=(sc[sc.length-1]-sc[sc.length-2])/(sc[sc.length-2]||1);st=d>0.01?"up":d<-0.03?"down":"same"}
   if(S.length>=4){const b3=Math.max(...sc.slice(-3)),before=sc[sc.length-4];if(b3<=before*1.01)st="stalled"}
   /* missed only counts a week where that day was trained (something else logged that day) */
   let miss=0;[W-1,W-2].forEach(wk=>{if(wk<1||!trained(wk,day))return;const se=S.find(x=>x.wk===wk&&x.day===day);const done=se?se.sets.filter(x=>x.done).length:0;if(done<u.sets)miss++});
   out.push({day,name:u.name,s:u.s,st,last:fmtSet(best(last)),lastWk:last.wk,prev:prev?fmtSet(best(prev)):"",n:S.length,missed:miss>=2})})});
 return {W,rows:out}}
window.F2C_review=reviewData;
const RVI={up:"⬆",same:"=",down:"⬇",stalled:"⏸",new:"•"};
function reviewRow(){let r;try{r=reviewData()}catch(e){return ""}if(!r.rows.length)return "";
 const c=k=>r.rows.filter(x=>x.st===k).length,mis=r.rows.filter(x=>x.missed).length,bad=c("stalled")+mis;
 return `<button type="button" class="rvrow${bad?" warn":""}" data-rvopen><span class="rvic">📈</span><span><b>This week vs last week</b><small>${c("up")} up · ${c("same")} same · ${c("down")} down${c("stalled")?` · ${c("stalled")} stalled`:""}${mis?` · ${mis} missed`:""}</small></span><span class="rvgo">›</span></button>`}
function reviewSheet(){const r=reviewData(),st=r.rows.filter(x=>x.st==="stalled"),mi=r.rows.filter(x=>x.missed);
 const asked=((R()||{}).reviewAsked||"")===("w"+r.W);
 const rows=DIDX.map(d=>{const L=r.rows.filter(x=>x.day===d);if(!L.length)return "";return `<p class="rvday">${d}</p>`+L.map(x=>`<div class="rvex rv-${x.st}"><i>${RVI[x.st]}</i><span>${e_(x.name.replace(/,? superset with the next exercise/i,""))}<small>${x.prev?`${e_(x.prev)} → `:""}${e_(x.last)}${x.st==="stalled"?" · no gain in 3 sessions":""}${x.missed?" · sets missed 2 weeks running":""}</small></span></div>`).join("")}).join("");
 return `<div id="rvSheet" class="rvsheet" role="dialog" aria-label="Weekly review"><div class="rvbox"><div class="rvhd"><b>This week vs last week</b><button type="button" data-rvclose aria-label="Close">✕</button></div>
  <p class="muted small">Each exercise's best set, last time against the time before. Weights already go up set by set when you hit the top of the range; this looks for whole exercises that stopped moving.</p>
  ${st.length||mi.length?`<div class="rvfix"><b>Suggested changes</b><ul>${st.map(x=>`<li>${e_(x.day)} ${e_(x.name.replace(/,? superset with the next exercise/i,""))}: stalled at ${e_(x.last)}. Change the rep range or swap to a close variation for 4 to 6 weeks.</li>`).join("")}${mi.map(x=>`<li>${e_(x.day)} ${e_(x.name.replace(/,? superset with the next exercise/i,""))}: planned sets missed 2 weeks running. Trim it or move it to a day you finish.</li>`).join("")}</ul>
   ${asked?`<p class="small">Sent to your coach this week. The plan updates on the next coach run.</p>`:`<button type="button" class="btn primary" data-rvsend>Send these to my coach</button>`}</div>`:`<p class="pcok">✓ Nothing stalled or missed. Keep going.</p>`}
  ${rows}</div></div>`}
document.addEventListener("click",async e=>{const t=e.target.closest("[data-rvopen],[data-rvclose],[data-rvsend]");if(!t)return;
 if(t.dataset.rvopen!=null){document.getElementById("rvSheet")?.remove();document.body.insertAdjacentHTML("beforeend",reviewSheet());return}
 if(t.dataset.rvclose!=null){document.getElementById("rvSheet")?.remove();return}
 if(t.dataset.rvsend!=null){const r=reviewData(),st=r.rows.filter(x=>x.st==="stalled"),mi=r.rows.filter(x=>x.missed);
  const txt="Weekly review (week "+r.W+"). Change only these, keep every muscle's weekly target, the time per session and the rest of the plan:\n"+st.map(x=>`- ${x.day} ${x.name}: no gain in its best set over the last 3 sessions (now ${x.last}). Change the rep range or swap to a close variation that trains the same muscle.`).join("\n")+(mi.length?"\n"+mi.map(x=>`- ${x.day} ${x.name}: planned sets not finished 2 weeks running. Trim or move it so the day gets finished.`).join("\n"):"");
  t.disabled=true;try{await F2C_submit("revise",txt,{meta:{field:"weeklyReview"}});const rr=R();rr.reviewAsked="w"+r.W;T().touch();document.getElementById("rvSheet")?.remove();document.body.insertAdjacentHTML("beforeend",reviewSheet())}catch(err){t.disabled=false;alert("Couldn't send. Try again when you have signal.")}}});
const _dec=window.F2C_jfDecorate;window.F2C_jfDecorate=function(v,w,day){_dec(v,w,day);try{const lst=v.querySelector(".jflist");if(!lst)return;v.querySelectorAll(".rvrow").forEach(x=>x.remove());const h=reviewRow();if(h)lst.insertAdjacentHTML("beforebegin",h)}catch(e){console.warn("[F2C] review",e)}};
const css3=document.createElement("style");css3.textContent=`.rvrow{display:flex;align-items:center;gap:10px;width:100%;margin:6px 0;padding:10px 12px;border-radius:14px;border:1px solid var(--line);background:var(--card);color:var(--ink);text-align:left;cursor:pointer;box-sizing:border-box}
.rvrow b{display:block;font-size:.95rem}.rvrow small{color:var(--muted);font-size:.8rem}.rvrow.warn{border-color:#f59e0b}.rvic{font-size:1.3rem}.rvgo{margin-left:auto;color:var(--muted)}
.rvsheet{position:fixed;inset:0;z-index:3000;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center}.rvbox{background:#0f1522;color:#e8edf2;width:100%;max-width:560px;max-height:88vh;overflow:auto;border-radius:18px 18px 0 0;padding:14px 16px calc(18px + env(safe-area-inset-bottom))}
.rvbox .muted{color:#9fb0c6}.rvhd{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px}.rvhd button{background:none;border:0;color:#cbd5e1;font-size:1.2rem}
.rvday{margin:12px 0 4px;font-weight:800;color:#7fd3ff}.rvex{display:flex;gap:10px;align-items:flex-start;padding:6px 0;border-bottom:1px solid #1e293b}.rvex i{font-style:normal;width:20px;text-align:center;font-weight:800}
.rvex span{flex:1;min-width:0}.rvex small{display:block;color:#9fb0c6}.rv-up i{color:#22c55e}.rv-down i{color:#f87171}.rv-stalled i{color:#f59e0b}.rvfix{background:#1a2234;border:1px solid #f59e0b;border-radius:12px;padding:10px 12px;margin:8px 0}.rvfix ul{margin:6px 0 10px 18px;padding:0}`;document.head.appendChild(css3);
})();
