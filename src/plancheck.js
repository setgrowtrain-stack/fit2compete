/* ===== v2.50 Plan check: every plan, every person, the whole week, warm-ups included =====
   Why: a calf raise was left on Wednesday the day after Tuesday's weighted KOT calf raises (Dec 9). Plan changes were made one
   exercise at a time with nothing checking the whole week. This runs on every plan the app shows and answers:
   - how many hard sets each muscle gets each day and across the week (warm-up moves count; "light" or band moves count half;
     cardio, sprints and stretches don't count as lifting sets);
   - the same muscle trained hard on back-to-back days (calves, biceps, quads...): about 48 hours between hard sessions for a
     muscle is the rule (Schoenfeld, Ogborn and Krieger 2016: 2 times a week beats 1 for the same weekly sets);
   - the same exercise twice in one day, or a warm-up move repeated as a main exercise ("double-dipping");
   - a muscle over 20 hard sets a week (more gives little or nothing back: Schoenfeld, Ogborn and Krieger 2017; Pelland et al. 2024)
     or a main muscle under 6 when the goal is muscle;
   - a hard leg day the day before a sprint or speed day; abs or obliques worked more than 5 days a week.
   Red = must fix: the app sends the problems to the coach as a plan change (once per set of problems) and the plan is fixed on
   the next coach run. Yellow = worth a look. Shown on Workouts as "This week · Plan check" with a week-at-a-glance grid.
   window.F2C_planCheck(plan, rec) -> {level, issues:[{lvl,day,text}], grid:{muscle:{Mon:n,...,tot}}, days} */
(function(){
const T=()=>window.F2C_T;
const e_=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const DAYS=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
const NAMES={chest:"Chest",shoulders:"Shoulders",biceps:"Biceps",triceps:"Triceps",forearms:"Forearms",abs:"Abs",obliques:"Obliques",traps:"Traps",lats:"Lats",upperback:"Upper back",lowerback:"Lower back",glutes:"Glutes",quads:"Quads",hamstrings:"Hamstrings",calves:"Calves"};
const SMALL=new Set(["forearms","abs","obliques"]);          // recover fast; checked by days a week instead
const MAIN=["chest","shoulders","lats","upperback","quads","hamstrings","glutes"];
/* the same movement in a warm-up and again as a main exercise */
const CORE=[["calf raise",/calf raise/i,/seated calf/i],["back extension",/back extension|superman|hyperextension/i],["tibialis raise",/tibialis/i],
 ["external rotation",/external rotation/i],["band pull-apart",/pull.?apart/i],["lateral raise",/lateral raise/i,/light lateral/i]];
const core=n=>{for(const [k,re,not] of CORE)if(re.test(n)&&!(not&&not.test(n)))return k;return null};
const num=v=>{const m=String(v==null?"":v).match(/\d+(\.\d+)?/);return m?+m[0]:1};
const kindOf=name=>window.F2C_exKind?F2C_exKind({name}):"load";
const SKIP=/sprint|stride|\bskips?\b|drill|leg swing|arm swing|backward walk|backward sled|bound|pogo|jog|walk(?!.*farmer)|zone ?2|interval|rower|rowing/i;
const musc=name=>/plank/i.test(name)?{abs:1,obliques:.4}:window.F2C_musclesOf?F2C_musclesOf(name):{};
const slug=s=>String(s||"").toLowerCase().replace(/\(.*?\)/g,"").replace(/[^a-z0-9]+/g," ").trim();
/* one plan exercise -> the moves it is made of. KOT routines and "warm-up: a, b, c" / "shoulder prep: a, b" lists split into moves,
   each done for the item's sets (rounds). */
function moves(ex){const n=String(ex.name||""),sets=Math.max(1,Math.min(10,num(ex.sets)));
 let it=window.F2C_warmItems?F2C_warmItems(ex):null;
 if(!it&&/prep|warm.?up|mobility|activation/i.test(n)&&n.indexOf(":")>0)it=n.slice(n.indexOf(":")+1).split(/,|;|\band\b/i).map(s=>s.trim()).filter(Boolean).map(s=>({name:s}));
 /* warm-up moves are light (not hard sets) except a calf raise, which is usually loaded */
 if(it&&it.length)return it.map(m=>({name:m.name,sets,warm:true,light:!/calf raise/i.test(m.name)||/light|band|bodyweight|easy/i.test(m.name)}));
 if(/warm.?up|cool.?down|stretch|mobility/i.test(n))return [];
 return [{name:n,sets,warm:false,light:false}]}
/* weekly minimum hard sets (a helping muscle counts half). Schoenfeld 2017 / Pelland 2024 dose-response: 10+ for growth;
   NSCA youth position: whole-body, every major group, 2 to 3 days. */
function minsFor(age,gain){
 if(age&&age<18)return {chest:4,lats:4,upperback:4,shoulders:4,quads:4,hamstrings:4,glutes:4,biceps:2,triceps:2,calves:3,abs:4,obliques:2,lowerback:2,traps:1,forearms:1};
 /* v2.59 stage targets: a bodybuilding or physique show needs every muscle at a growth dose (10+ sets, Pelland et al. 2024), not the floor */
 if(gain==="stage")return {chest:12,lats:12,upperback:10,shoulders:12,quads:12,hamstrings:10,glutes:10,biceps:10,triceps:10,calves:10,abs:8,obliques:4,lowerback:4,traps:6,forearms:3};
 if(gain)return {chest:10,lats:10,upperback:8,shoulders:10,quads:10,hamstrings:8,glutes:8,biceps:8,triceps:8,calves:8,abs:6,obliques:3,lowerback:3,traps:4,forearms:2};
 return {chest:6,lats:6,upperback:5,shoulders:6,quads:6,hamstrings:5,glutes:5,biceps:3,triceps:3,calves:4,abs:4,obliques:2,lowerback:2,traps:2,forearms:1}}
window.F2C_planMins=minsFor;
/* v2.60 effort level (a.effort: Essential / Standard / Max) scales the weekly targets; focus areas (a.bodyAreas) get 4 more sets */
const EFF={Essential:0.7,Standard:1,Max:1.3},FOCUSM={Arms:["biceps","triceps"],Shoulders:["shoulders"],Chest:["chest"],Back:["lats","upperback"],Legs:["quads","hamstrings"],Glutes:["glutes"],Calves:["calves"],"Core / waist":["abs","obliques"]};
function effortOf(a){const e=String((a&&a.effort)||"");return /max/i.test(e)?"Max":/essential/i.test(e)?"Essential":"Standard"}
function applyEffort(M,a,age){const f=EFF[effortOf(a)]*(age&&age<18&&effortOf(a)==="Max"?0.9:1),out={};
 for(const k in M)out[k]=Math.max(1,Math.min(20,Math.round(M[k]*f)));
 const areas=[].concat((a&&a.bodyAreas)||[]);areas.forEach(x=>(FOCUSM[x]||[]).forEach(mu=>{if(out[mu]!=null)out[mu]=Math.min(20,out[mu]+(age&&age<18?2:4))}));
 return out}
window.F2C_effortOf=effortOf;
/* v2.61 sport science: what each kind of sport must have in a week. Each item: [key, what, exercise-name test, times a week, why (source)].
   Practice days led by a coach count for the sport's own running, jumping and skill work, so those items aren't asked of the lifting plan. */
const PRACTICE=/practice|windsteppers|\bmeet\b|\bgame\b|scrimmage/i;
const COMP={
 sprint:["Sprint work",/sprint|fly\b|flying|accelerat|block start|starts?\b.*(m|meter)|\b(10|20|30|40|60)\s?m\b|150 m|200 m|hill/i,2,"Speed is trained by sprinting fast with full rest; sprinters typically run max-velocity or acceleration work 2 to 3 times a week."],
 plyo:["Plyometrics",/plyo|jump|bound|hop|pogo|skip|depth|box jump|broad jump|landing/i,2,"Plyometric training improves sprint speed and jump height (Markovic 2007; Slimani et al. 2016 review)."],
 nordic:["Eccentric hamstring work (Nordic curl or slow leg curl)",/nordic|razor curl|eccentric.*hamstring|leg curl.*(3|4|5) sec|slider (leg )?curl|glute.?ham/i,1,"Nordic hamstring training cuts hamstring injuries by about half (van Dyk et al. 2019, BJSM meta-analysis)."],
 strength:["Heavy lower-body strength",/squat|deadlift|\brdl\b|romanian|leg press|split squat|lunge|hip thrust|step.?up|trap bar/i,2,"Stronger legs mean more force into the ground for sprinting and jumping, and strength training cuts sports injuries to about a third (Lauersen et al. 2014, BJSM)."],
 prevent:["Injury-prevention warm-up (landing, balance, single-leg strength, Copenhagen or Nordic)",/kot|fifa|11\+|prevent|landing|balance|single.?leg|copenhagen|nordic|activation|dynamic warm/i,2,"Structured neuromuscular warm-ups like FIFA 11+ lower injuries by about 30% (Soligard et al. 2008, BMJ) and ACL tears by about half in female athletes."],
 cod:["Change of direction / agility",/agility|cone|shuttle|5-10-5|pro agility|cut(ting)?\b|change of direction|\bcod\b|lateral shuffle|defensive slide|ladder/i,1,"Court and field sports are decided by cutting and stopping; practising deceleration and change of direction makes it faster and safer."],
 easy:["Easy aerobic sessions",/easy|zone ?2|recovery run|long run|aerobic|conversational|jog|steady/i,2,"Most of an endurance athlete's training (about 80%) is easy, with about 20% hard (Seiler's 80/20 intensity distribution)."],
 long:["One long session",/long (run|ride|swim|row)|long run|long ride/i,1,"A weekly long session builds the aerobic base distance events depend on."],
 endstr:["Strength training for endurance",/squat|deadlift|\brdl\b|leg press|split squat|lunge|step.?up|calf raise|hip thrust|plyo|jump/i,2,"Heavy and plyometric strength work twice a week improves running and cycling economy without adding bulk (Rønnestad and Mujika 2014; Blagrove et al. 2018)."],
 shoulder:["Shoulder care (external rotation, scapular work)",/external rotation|\ber\b|face pull|y.?t.?w|trap.?3|pull.?apart|scap|thrower|band (row|pull)|powell|rear.?delt/i,2,"Shoulder injury-prevention programs cut shoulder problems in overhead athletes by about 28% (Andersson et al. 2017, BJSM)."],
 rotate:["Rotational power and anti-rotation core",/rotation|rotational|med(icine)? ball|throw|chop|pallof|landmine/i,1,"Throwing, hitting and swinging power comes from the hips and trunk turning hard; train it and resist it."],
 cardio:["Cardio for heart health (150+ min a week moderate, or 75+ vigorous)",/cardio|zone|walk|run|row|bike|cycl|swim|aerobic|class|interval|hiit|elliptical|stair/i,3,"ACSM and WHO: 150 to 300 min of moderate (or 75 to 150 vigorous) activity a week plus strength work on 2+ days."],
 allbody:["Strength work for all major muscles",/press|row|squat|deadlift|lunge|pull|push.?up|curl|extension|raise/i,2,"ACSM and WHO: muscle-strengthening work for all major muscle groups on 2 or more days a week."],
 comp:["Competition lifts, heavy",/squat|bench|deadlift|snatch|clean|jerk/i,3,"Strength is specific: the competition lifts trained 2 to 3 times a week each, much of it above 80% of max."],
 neck:["Neck and trunk strength",/neck|shrug|plank|carry|farmer/i,1,"Neck and trunk strength helps absorb hits and is part of concussion-risk programs in contact and combat sports."]};
function sportKind(a){const sp=String(a.sport||"")+" "+[].concat(a.position||[]).join(" ")+" "+(a.positionText||"")+" "+(a.sportOther||"");
 const hl=[].concat(a.healthGoals||[]).join(" ");const k=[];
 if(/sprint|hurdle|relay|jump/i.test(sp))k.push("sprint");
 if(/distance|cross country|marathon|5k|10k|ultra|triathlon|cycling|middle distance|ironman|open water|distance freestyle/i.test(sp))k.push("endurance");
 if(/football|basketball|soccer|volleyball|lacrosse|rugby|hockey|tennis|pickleball/i.test(sp))k.push("field");
 if(/baseball|softball|pitcher|volleyball|tennis|swim|throws|quarterback/i.test(sp))k.push("overhead");
 if(/baseball|softball|golf|tennis|throws|hitter|pickleball/i.test(sp))k.push("rotate");
 if(/football|rugby|wrestling|boxing|mma|hockey|lacrosse|jiu|judo|kickboxing/i.test(sp))k.push("contact");
 if(/powerlifting|olympic weightlifting/i.test(sp))k.push("strengthsport");
 if(/aerobic|group fitness|class|zumba|hyrox|crossfit/i.test(sp)||/heart|blood pressure|blood sugar|longevity|overall body|endurance|vo2/i.test(hl))k.push("health");
 return [...new Set(k)]}
const KINDS={sprint:["sprint","plyo","nordic","strength"],field:["prevent","cod","plyo","strength"],endurance:["easy","long","endstr"],overhead:["shoulder"],rotate:["rotate"],contact:["neck","strength"],strengthsport:["comp"],health:["cardio","allbody"]};
const COVERED_BY_PRACTICE=new Set(["sprint","plyo","cod","easy","long","rotate"]);
function sportCheck(plan,a){const days=(plan&&plan.days)||[],kinds=sportKind(a),out=[];if(!kinds.length)return out;
 const hasPractice=days.some(d=>(d.exercises||[]).some(e=>PRACTICE.test(e.name))||PRACTICE.test(d.title||""));
 const need=new Set();kinds.forEach(k=>(KINDS[k]||[]).forEach(c=>need.add(c)));
 need.forEach(c=>{const [what,re,n,why]=COMP[c];if(hasPractice&&COVERED_BY_PRACTICE.has(c))return;
  const cnt=days.filter(d=>(d.exercises||[]).some(e=>re.test(String(e.name||"")+" "+String(e.reps||"")))||(c==="sprint"&&/sprint|speed/i.test(d.title||""))).length;
  if(cnt<n)out.push({lvl:"red",day:"",cov:"sport-"+c,text:`${what}: on ${cnt} day${cnt===1?"":"s"} a week; this sport needs ${n}+. ${why}`})});
 return out}
window.F2C_sportKind=sportKind;
const REGIONS=[["upperchest",/incline|low.?to.?high/i,/row|curl|walk|raise/i,3,"Upper chest (incline press or low-to-high fly)"],
 ["midchest",/flat|bench press|\bdips?\b|decline (press|bench press)|push.?up(?! plank)|chest press|pec deck|crossover|(cable|machine) fly/i,/incline|low.?to.?high|plank|tricep/i,3,"Mid and lower chest (flat press, dip or fly)"],
 ["sidedelt",/lateral raise|side raise|upright row|y.?raise/i,/light lateral/i,6,"Side delts (lateral raises)"],
 ["reardelt",/rear.?delt|reverse fly|face pull|reverse pec/i,null,6,"Rear delts"],
 ["calfstand",/calf/i,/seated/i,4,"Standing calf work (gastrocnemius)"],
 ["calfseat",/seated calf/i,null,3,"Seated calf work (soleus)"],
 ["adductor",/adduct|copenhagen|sumo/i,/abduct/i,3,"Inner thighs (adductors)"]];
window.F2C_REGIONS=REGIONS;
/* minutes a day takes: lifts = sets x (about 45 s of work + rest: 2 min on big lifts, 75 s on small ones) + 1 min setup;
   warm-up routines about 1 min per move per round, but 5 min per round for a backward walk (at least 5 in all); cardio and sprints by their stated minutes (else 15);
   sport practice is not counted (it isn't lifting time). */
const BIG=/press|squat|deadlift|\brdl\b|romanian|row\b|pull.?up|chin.?up|leg press|lunge|split squat|hip thrust|dip\b|pulldown/i;
function lenMin(v){const m=String(v||"").match(/(\d+(\.\d+)?)\s*(hour|hr|h\b)?/i);if(!m)return 0;return m[3]?Math.round(+m[1]*60):+m[1]}
function dayMinutes(pd){let t=0,ss=false;(pd.exercises||[]).forEach(ex=>{const n=String(ex.name||""),inSS=ss||/superset/i.test(n);ss=/superset with the next/i.test(n);
  if(/practice|windsteppers|\bmeet\b|game|separate session/i.test(n))return;
  const mv=moves(ex);
  if(!mv.length){t+=Math.max(5,num(String(ex.reps||"").match(/min/i)?ex.reps:5));return}
  if(mv.length>1||mv[0].warm){t+=Math.max(5,mv.reduce((x,m)=>x+m.sets*(/backward (walk|sled)|sled drag/i.test(m.name)?5:1),0));return}
  const m=mv[0];
  if(/plyo|jump|pogo|bound|hop/i.test(n)&&!/min\b/i.test(String(ex.reps||""))){t+=m.sets*1.5+1;return}
  if(SKIP.test(n)){const mm=(String(ex.reps||"")+" "+n).match(/(\d+)\s*(?:to\s*\d+\s*)?min/i);t+=mm?+mm[1]:(m.sets>1?m.sets*3:15);return}
  const slow=/[3-6]\s*sec/i.test(String(ex.tempo||""))?0.25:0,each=/each (leg|side|arm)/i.test(String(ex.reps||""))?1.6:1;
  t+=m.sets*each*(0.75+slow+(inSS?0.6:(BIG.test(n)?2:1.25)))+1});
 return Math.round(t)}
window.F2C_dayMinutes=dayMinutes;
function check(plan,rec){const days=(plan&&plan.days)||[],issues=[],grid={},per={};
 const week=(plan&&plan.week)||[],title=d=>{const w=week.find(x=>String(x.day).slice(0,3)===d);const pd=days.find(x=>String(x.day).slice(0,3)===d);return ((w&&w.session)||"")+" "+((pd&&pd.title)||"")};
 const a=(rec&&rec.a)||{},age=+a.age||(a.dob?Math.floor((Date.now()-new Date(a.dob))/31557600000):0)||0,goalMuscle=/muscle|physique|bodybuild|hypertroph|size|gain|bulk|compet|show|stage|ncaa?bf|nanbf|npc/i.test(JSON.stringify([a.goal,a.bodyGoal,a.bodyGoals,a.goals,a.goalType,a.goalNotes,a.comp,a.competition,plan&&plan.summary,plan&&plan.realism]));
 DAYS.forEach(d=>{per[d]={};});
 days.forEach(pd=>{const d=String(pd.day||"").slice(0,3);if(!per[d])return;const seen={},warmCore={},mainCore={};
  /* a primer, activation or mobility day ("no lifting") is light work: shown, never counted as hard */
  const easyDay=/primer|activation|no lifting|mobility( only)?$|then .*mobility/i.test(title(d));
  (pd.exercises||[]).forEach(ex=>{const s=slug(ex.name);if(s){if(seen[s])issues.push({lvl:"red",day:d,text:`${ex.name} is on ${d} twice.`});seen[s]=1}
   moves(ex).forEach(m=>{if(easyDay)m.light=true;const k=kindOf(m.name);if(SKIP.test(m.name)&&!/farmer|carry|sled push/i.test(m.name))return;if(k==="stretch"&&!m.warm)return;
    const c=core(m.name);if(c){(m.warm?warmCore:mainCore)[c]=(m.warm?warmCore:mainCore)[c]||m.name}
    const mm=musc(m.name);for(const [mu,w] of Object.entries(mm)){if(!NAMES[mu])continue;/* weekly: main muscle a full set, a helping muscle half a set at most (Pelland et al. 2024 count indirect sets as half) */
     if(m.light)continue;const n=m.sets*(w>=0.8?1:Math.min(w,0.5));if(n<=0)continue;
     grid[mu]=grid[mu]||{tot:0};grid[mu][d]=(grid[mu][d]||0)+n;grid[mu].tot+=n;if(w>=0.8&&!m.light)per[d][mu]=(per[d][mu]||0)+m.sets}})});
  for(const c in mainCore)if(warmCore[c])issues.push({lvl:"red",day:d,text:`${d}: ${cap(c)} is in the warm-up (${warmCore[c]}) and again as "${mainCore[c]}". That's the same work twice; keep one.`})});
 /* back-to-back days, Sunday wraps to Monday */
 for(let i=0;i<7;i++){const d1=DAYS[i],d2=DAYS[(i+1)%7];
  for(const mu in per[d1]){if(SMALL.has(mu))continue;const x=per[d1][mu]||0,y=per[d2][mu]||0;
   if(x>=2&&y>=2&&Math.max(x,y)>=3)issues.push({lvl:"red",day:d2,text:`${NAMES[mu]} are worked hard on ${d1} (${r1(x)} sets) and again on ${d2} (${r1(y)} sets). Give a muscle about 48 hours between hard sessions.`})}}
 /* hard legs the day before a sprint or speed day */
 for(let i=0;i<7;i++){const d1=DAYS[i],d2=DAYS[(i+1)%7],legs=(per[d1].quads||0)+(per[d1].hamstrings||0)+(per[d1].glutes||0);
  if(legs>=8&&/sprint|speed|track|plyo|jump|practice/i.test(title(d2))&&!/light|easy/i.test(title(d1)))issues.push({lvl:"yellow",day:d1,text:`${d1} is a hard leg day (${r1(legs)} sets) right before ${d2}'s speed work. Keep ${d1} light or move it.`})}
 /* weekly sets per muscle */
 for(const mu in grid){const t=grid[mu].tot;if(SMALL.has(mu))continue;
  if(t>25)issues.push({lvl:"red",day:"",text:`${NAMES[mu]}: about ${r1(t)} hard sets this week. Over 20 gives little back and costs recovery.`});
  else if(t>20)issues.push({lvl:"yellow",day:"",text:`${NAMES[mu]}: about ${r1(t)} hard sets this week, on the high side (10 to 20 is the usual target).`})}
 /* v2.56 coverage: every muscle group gets its weekly minimum (the old check only caught too much, never too little or none) */
 const stage=goalMuscle&&/physique|bodybuild|compet|show|stage|nanbf|npc|ncaa?bf/i.test(JSON.stringify([a.goal,a.bodyGoal,a.bodyGoals,a.goals,a.goalType,a.goalNotes,a.comp,a.competition,a.division,plan&&plan.summary,plan&&plan.realism]));
 const MIN=applyEffort(minsFor(age,stage&&!(age&&age<18)?"stage":goalMuscle),a,age),who=age&&age<18?"for a young athlete":stage?"for the stage":goalMuscle?"for muscle gain":"for all-round strength";
 for(const mu in MIN){const t=grid[mu]?grid[mu].tot:0,m=MIN[mu];if(t>=m-0.25)continue;
  issues.push({lvl:"red",day:"",cov:mu,text:t<0.5?`${NAMES[mu]}: no sets this week. Every muscle group needs work; aim for at least ${m} ${who}.`:`${NAMES[mu]}: only about ${r1(t)} sets this week. Aim for at least ${m} ${who}.`})}
 /* v2.59 each muscle trained on 2+ days for muscle gain (2 sessions beat 1 for the same weekly sets: Schoenfeld, Ogborn and Krieger 2016) */
 if(goalMuscle&&!(age&&age<18))["chest","lats","upperback","shoulders","quads","hamstrings","glutes","biceps","triceps","calves"].forEach(mu=>{const n=DAYS.filter(d=>(grid[mu]&&grid[mu][d]||0)>=2).length;if(n<2)issues.push({lvl:"red",day:"",cov:mu,text:`${NAMES[mu]} get real work on only ${n} day${n===1?"":"s"}. Train every muscle on at least 2 days a week.`})});
 /* v2.57.2 stage detail for muscle-gain / physique goals: the 15 groups hide parts judges look at */
 if(goalMuscle&&!(age&&age<18)){const R2={};days.forEach(pd=>(pd.exercises||[]).forEach(ex=>moves(ex).forEach(m=>{if(m.warm&&!/calf/i.test(m.name))return;const n=m.name;
   for(const [k,re,not] of REGIONS)if(re.test(n)&&!(not&&not.test(n)))R2[k]=(R2[k]||0)+m.sets})));
  for(const [k,,,min,txt] of REGIONS)if((R2[k]||0)<min)issues.push({lvl:"red",day:"",cov:k,text:`${txt}: ${Math.round(R2[k]||0)} sets this week, aim for ${min}+ for the stage.`})}
 {const n=DAYS.filter(d=>(per[d].abs||0)+(per[d].obliques||0)>=2).length;if(n<2)issues.push({lvl:"red",day:"",cov:"abs",text:`Abs and obliques are trained on ${n} day${n===1?"":"s"}. Train them directly on 3 to 4 days.`})}
 ["abs","obliques"].forEach(mu=>{const n=DAYS.filter(d=>(per[d][mu]||0)>=2).length;if(n>5)issues.push({lvl:"yellow",day:"",text:`${NAMES[mu]} are worked ${n} days a week. 2 to 4 days is plenty.`})});
 /* v2.58 time: each day must fit the time the person said they have (a.length), and lifting days must match a.days */
 const MINS={};days.forEach(pd=>{const d=String(pd.day).slice(0,3);if(DAYS.indexOf(d)>=0)MINS[d]=dayMinutes(pd)});
 const capMin=lenMin(a.length)||60; /* no answer yet: 60 min until they set it */
 /* research-based sessions run about 4 to 8 main exercises; more is a sign the day should be split or trimmed */
 days.forEach(pd=>{const d=String(pd.day).slice(0,3),n=(pd.exercises||[]).filter(e=>{const mv=moves(e);return mv.length===1&&!mv[0].warm&&!SKIP.test(e.name)&&!/practice|windsteppers|meet|game/i.test(e.name)}).length;
  if(n>8)issues.push({lvl:"red",day:d,cov:"count",text:`${d} has ${n} exercises. Keep a session to 4 to 8 main exercises; move or cut the rest.`})});
 if(capMin)DAYS.forEach(d=>{const m=MINS[d];if(!m)return;if(m>capMin*1.2)issues.push({lvl:"red",day:d,cov:"time",text:`${d} takes about ${m} min; you have ${capMin}. Move some exercises to a shorter day or trim sets.`});else if(m>capMin*1.05)issues.push({lvl:"yellow",day:d,text:`${d} runs about ${m} min, a little over your ${capMin}.`})});
 {const lifts=DAYS.filter(d=>{const pd=days.find(x=>String(x.day).slice(0,3)===d);return pd&&(pd.exercises||[]).filter(e=>moves(e).some(m=>!m.warm&&!SKIP.test(m.name))).length>=2}),want=+a.days||0;
  if(want&&lifts.length>want+1)issues.push({lvl:"yellow",day:"",text:`Lifting is on ${lifts.length} days (${lifts.join(", ")}); you said ${want} days a week.`})}
 {const v=DAYS.filter(d=>{const pd=days.find(x=>String(x.day).slice(0,3)===d);return pd&&(pd.exercises||[]).filter(e=>moves(e).some(m=>!m.warm&&!SKIP.test(m.name))).length>=2}).map(d=>MINS[d]).filter(x=>x>=20);if(v.length>=3){const mx=Math.max(...v),mn=Math.min(...v);if(capMin&&mx>capMin&&mn<capMin*0.6)issues.push({lvl:"yellow",day:"",text:`Days are uneven: the longest is about ${mx} min, the shortest about ${mn}. Spread the work out.`})}}
 try{sportCheck(plan,a).forEach(x=>issues.push(x))}catch(e){console.warn("[F2C] sport check",e)}
 {const need=Object.values(MIN).reduce((x,y)=>x+y,0)*0.6*2.3,days=+a.days||0,have=days*capMin;
  if(days&&need>have*0.9)issues.push({lvl:"yellow",day:"",text:`${effortOf(a)} level needs about ${Math.round(need/days+8)} min a session on your ${days} days; you set ${capMin}. Add time or choose a lower level.`})}
 const level=issues.some(x=>x.lvl==="red")?"red":issues.length?"yellow":"green";
 issues.sort((x,y)=>(x.lvl==="red"?0:1)-(y.lvl==="red"?0:1));
 return {level,issues,grid,per,mins:MIN,minutes:MINS,cap:capMin}}
const r1=n=>Math.round(n*10)/10;const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
window.F2C_planCheck=check;
window.F2C_PLAN_RULES=`WEEK CHECK (the app checks every plan and sends it back if any of these fail):
- Look at the whole week, warm-ups included. A loaded warm-up move (the KOT calf raise) counts as hard sets for that muscle; light band and bodyweight warm-up moves don't, but they still count as the same exercise. KOT knee warm-up = weighted calf raise, tibialis raise, ATG split squat, back extension, backward walk. KOT shoulder = external rotation, Powell raise, Trap-3 raise.
- Never put a warm-up move again as a main exercise the same day (no calf raise after a KOT knee warm-up; a seated calf raise is a different emphasis and is OK).
- A muscle trained hard (2+ sets on one day and 3+ on the other) must not be trained hard again the next day. About 48 hours between hard sessions for the same muscle. Forearms, abs and obliques are the exception (but abs/obliques at most 4 to 5 days a week).
- The same exercise only once per day.
- 10 to 20 hard sets per muscle per week for muscle gain; never over 25.
- COVERAGE: every one of these gets at least its weekly minimum (a helping muscle counts half a set): chest, shoulders, lats, upper back, traps, biceps, triceps, forearms, abs, obliques, lower back, glutes, quads, hamstrings, calves. Bodybuilding or physique show: chest, lats, shoulders, quads 12+, upper back, hamstrings, glutes, biceps, triceps, calves 10+, abs 8+, traps 6+, obliques and lower back 4+, each on 2+ days. Muscle gain: big muscles 8 to 10+, arms and calves 8+, abs 6+. Under 18: every group 2 to 4+ (abs 4+), whole-body sessions. Everyone else: big muscles 5 to 6+, arms 3+, calves and abs 4+. Abs and obliques trained directly on 2 to 4 days. No group may be left at zero. TIME: every day fits the time they said they have (count about 45 s per set plus rest: 2 min on big lifts, 75 s on small ones, 1 min setup per exercise, plus warm-up and cardio minutes); lifting days match the days a week they said; spread the work so days are about even. The stated time covers the whole day, split part and cardio included. 4 to 8 main exercises a day. Muscle gain or physique also needs, each week: upper chest 3+ sets (incline), mid or lower chest 3+ (flat press, dip or fly), side delts 6+ (lateral raises), rear delts 6+, standing calves 4+ and seated calves 3+, adductors 3+ (cable adduction, Copenhagen plank or sumo work).
- No hard leg day (8+ sets for quads, hamstrings, glutes) the day before sprints, speed, plyometrics or track practice.
- Include a loaded carry (farmer's walk, 2 to 3 x 30 to 40 m, or 3 x 30 to 60 sec when the space is short, heavy dumbbells, weight is each hand) once a week for adults when equipment allows, counted as traps, grip and core work (it can replace a shrug set).`;

/* ---------- Workouts row and the week sheet ---------- */
const DOT={green:"#22c55e",yellow:"#f59e0b",red:"#ef4444"};
let LAST=null;
function current(){const t=T();if(!t||!t.rec)return null;const r=t.rec();if(!r||!r.plan||!(r.plan.days||[]).length)return null;return check(r.plan,r)}
window.F2C_planCheckRow=function(){try{const c=current();if(!c)return "";LAST=c;autoFix(c);
 const reds=c.issues.filter(x=>x.lvl==="red").length,yel=c.issues.length-reds;
 const s=c.level==="green"?"All clear":reds?`${reds} problem${reds>1?"s":""}${askedFor(c)?" · coach fixing":""}`:`${yel} to look at`;
 return `<div class="pilist pcrow"><button type="button" class="pirow" data-plancheck="1"><span class="piic">📋</span><span class="pitx"><b>Week at a glance</b><small><i style="background:${DOT[c.level]}"></i>${e_(s)}</small></span><span class="pich">›</span></button></div>`}catch(e){console.warn("[F2C] plancheck",e);return ""}};
function sheetHtml(c){const mus=Object.keys(NAMES);
 const cell=n=>{if(!n||n<0.5)return `<td class="pc0">·</td>`;const v=Math.round(n);return `<td class="pc${v>=6?3:v>=3?2:1}">${v}</td>`};
 return `<div id="pcSheet">${c.issues.length?`<ul class="pcis">${c.issues.map(x=>`<li class="${x.lvl}"><i style="background:${DOT[x.lvl]}"></i>${e_(x.text)}</li>`).join("")}</ul>`:`<p class="pcok">✓ All clear. Every muscle group gets its weekly minimum, no muscle is worked hard two days in a row, no warm-up move is repeated, and weekly sets are in range.</p>`}
 ${c.level==="red"?`<p class="small muted">${askedFor(c)?"These went to your coach as a plan change. It's fixed on the next coach run (within about 3 hours).":"The app sends these to your coach to fix."}</p>`:""}
 ${c.minutes&&Object.keys(c.minutes).length?`<p class="label" style="margin-top:12px">About how long each day takes${c.cap?` (you have ${c.cap} min)`:""}</p><div class="pcwrap"><table class="pctab"><tbody><tr>${DAYS.map(d=>`<th>${d.slice(0,2)}</th>`).join("")}</tr><tr>${DAYS.map(d=>{const m=c.minutes[d];return `<td class="${m&&c.cap&&m>c.cap*1.2?"pclowc":""}">${m?m:"·"}</td>`}).join("")}</tr></tbody></table></div>`:""}
 <p class="label" style="margin-top:12px">Hard sets per muscle</p>
 <div class="pcwrap"><table class="pctab"><thead><tr><th></th>${DAYS.map(d=>`<th>${d.slice(0,2)}</th>`).join("")}<th>Wk</th><th>Min</th></tr></thead><tbody>
 ${mus.map(m=>{const g=c.grid[m]||{tot:0},mn=(c.mins||{})[m]||0,lo=g.tot<mn-0.25;return `<tr${lo?' class="pclow"':""}><th>${NAMES[m]}</th>${DAYS.map(d=>cell(g[d])).join("")}<td class="pctot">${Math.round(g.tot)}</td><td class="pcmin">${mn}</td></tr>`}).join("")}</tbody></table></div>
 <p class="small muted">Loaded warm-up moves count (the KOT calf raise); light band and bodyweight warm-up moves don't. A helping muscle counts half a set (a row is a full set for lats, half for biceps). Cardio, sprints and drills aren't counted as lifting sets. Two days in a row is checked on hard sets only.</p></div>`}
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-plancheck]");if(!b)return;const c=current();if(!c)return;
 let hold=document.getElementById("pcHold");if(!hold){hold=document.createElement("div");hold.id="pcHold";hold.hidden=true;document.body.appendChild(hold)}
 hold.innerHTML=sheetHtml(c);const n=document.getElementById("pcSheet");n.hidden=true;window.F2C_pdOpen&&F2C_pdOpen("This week at a glance",[n],"",()=>{})});
/* red problems go to the coach once per set of problems (same text = not asked again) */
const sig=c=>{let h=0;const s=c.issues.filter(x=>x.lvl==="red").map(x=>x.text).join("|");for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return h.toString(36)};
function askedFor(c){try{return (T().rec().planCheckAsked||"")===sig(c)}catch(e){return false}}
let asking=false;const tried=new Set();
async function autoFix(c){try{if(c.level!=="red"||asking||askedFor(c)||!window.F2C_autoRevise||tried.has(sig(c)))return;const r=T().rec();
 const wk=Math.floor((Date.now()/864e5+3)/7),n=r.planCheckWk===wk?(r.planCheckN||0):0;if(n>=2)return;
 asking=true;tried.add(sig(c));const reds=c.issues.filter(x=>x.lvl==="red").map(x=>"- "+x.text).join("\n");
 const change=`The app's week check found these problems in the current plan. Fix each one with the smallest change (move or remove the repeated work; keep everything else the same):\n${reds}\n\n${window.F2C_PLAN_RULES}`;
 await F2C_autoRevise(change,"plancheck");r.planCheckAsked=sig(c);r.planCheckWk=wk;r.planCheckN=n+1;T().touch()}catch(e){console.warn("[F2C] plancheck ask",e)}finally{asking=false}}
const css=document.createElement("style");css.textContent=`.pcrow{margin:10px 0}.pctab tr.pclow th,.pctab tr.pclow .pctot{color:#f87171}.pcmin{color:#7f8ea3;font-size:.75rem}.pctab td.pclowc{color:#f87171;font-weight:700}.pcrow .pirow{border-top:0}
.pcis{list-style:none;margin:0;padding:0;display:grid;gap:8px}.pcis li{display:grid;grid-template-columns:10px 1fr;gap:8px;font-size:.9rem;line-height:1.35}.pcis li i{width:10px;height:10px;border-radius:50%;margin-top:5px}
.pcok{color:#22c55e;font-weight:600}.pcwrap{overflow-x:auto}.pctab{border-collapse:collapse;width:100%;font-size:.8rem}.pctab th,.pctab td{padding:5px 3px;text-align:center}.pctab tbody th{text-align:left;font-weight:600;white-space:nowrap;padding-right:6px}
.pctab td.pc0{color:var(--muted);opacity:.5}.pctab td.pc1{background:rgba(34,211,238,.12)}.pctab td.pc2{background:rgba(34,211,238,.28)}.pctab td.pc3{background:rgba(34,211,238,.5);font-weight:700}.pctab td.pctot{font-weight:700;border-left:1px solid var(--line)}`;document.head.appendChild(css);
})();
