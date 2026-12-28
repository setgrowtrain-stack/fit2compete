/* ===== v2.33: exercises that can be done in the morning, so a day can be split in two =====
   Evidence used for the rules (shown under "Why" on the workout page):
   - Cardio done 3+ hours away from lifting barely dents strength or muscle gains (Schumann et al. 2022, Sports Medicine meta-analysis on the interference effect).
   - With weekly sets the same, how the sets are spread out does not change muscle growth (Schoenfeld, Grgic & Krieger 2019, J Sports Sci frequency meta-analysis).
   - Spinal discs are fullest in the first hour after waking; rounding the lower back under load then is riskier (Snook et al. 1998, Spine; Adams et al. 1987).
   - Time of day does not change strength or size gains over weeks (Grgic et al. 2019 meta-analysis).
   Not tagged: the Knees Over Toes warm-up (it works best right before lifting as the warm-up, McGowan 2015), big compound lifts, sprints and jumps (cold and stiff first thing). */
(function(){
const e_=s=>esc(s==null?"":String(s));
const KOT=/knees over toes|\bkot\b/i;
const NOT=/sprint|track repeat|jump|hop|bound|plyo|box|jefferson|good morning|sit.?up|crunch|v.?up|toe touch|leg raise|ab wheel|rollout|deadlift|squat|press|bench|pull.?up|chin.?up|barbell row|dumbbell row|cable row|seated row|bent.?over|t.?bar|pendlay|upright row|inverted row|lunge|hip thrust|nordic/i;
const RULES=[
 {k:"cardio",re:/rowing|rower|\berg\b|zone ?2|bike|cycl|elliptical|stair ?climb|walk|jump rope|swim|ruck|easy row/i,
  note:"Morning works. Keep it 3+ hours before tonight's lifting so it doesn't cut into your strength.",why:"Schumann 2022: cardio 3+ hours from lifting barely affects strength or muscle gains."},
 {k:"mobility",re:/stretch|mobility|foam roll|yoga|couch|90.?90|hip flexor|cat.?cow|dislocat|thoracic|world.?s greatest|pigeon|band distraction|dead hang|shoulder prep|morning prep|pull.?apart/i,
  note:"Morning works. Wait 30 to 60 minutes after waking for anything that rounds your lower back.",why:"Snook 1998: discs are fullest right after waking; limiting early lower-back rounding cut back pain."},
 {k:"core",re:/plank|dead ?bug|bird ?dog|pallof|side bridge|copenhagen/i,
  note:"Morning works. Holds that keep your back still are fine first thing.",why:"Snook 1998 / McGill: still-spine core work is safe early; skip crunch-style moves the first hour."},
 {k:"small",re:/calf raise|lateral raise|rear delt|face pull|reverse fly|curl|tricep|pushdown|rear.?delt|skull|kickback|tibialis|band pull|shrug|wrist/i,
  note:"Can move to the morning. Splitting a day's sets between morning and night builds the same muscle.",why:"Schoenfeld 2019: with the weekly sets the same, spreading them out doesn't change growth."}
];
function tag(ex){const n=String(ex&&ex.name||"");if(!n||KOT.test(n))return null;
 if(/leg curl|farmer|carry/i.test(n))return null; /* heavy enough to belong with the main work */
 if(/after (track|the runs|sprints)/i.test(n))return null; /* v2.61.2 placed after the runs on purpose; superset pairs are kept together in workoutlist.js units() */ /* v2.61.1 placed on purpose: after the runs, paired with its superset partner, or already its own session */
 const r=RULES.find(r=>r.re.test(n));if(!r)return null;if(r.k==="core"?/crunch|sit.?up|v.?up|leg raise|ab wheel|rollout/i.test(n):r.k!=="cardio"&&NOT.test(n))return null;if(r.k==="cardio"&&NOT.test(n)&&!/walk|row(ing|er)|bike/i.test(n))return null;
 if(r.k==="cardio"&&/interval|hard|4 ?x ?4|tabata/i.test(n+" "+(ex.reps||"")))return Object.assign({},r,{note:"Morning works after 5 minutes easy to warm up. Keep it 3+ hours before tonight's lifting."});
 return r}
function mins(ex,r){const t=String(ex.reps||"")+" "+String(ex.name||"");const m=t.match(/(\d+)\s*(?:-|to)?\s*(\d+)?\s*min/i);const sets=parseInt(ex.sets)||1;
 if(m)return (m[2]?+m[2]:+m[1])*(r.k==="cardio"&&sets>1&&!/x/i.test(t)?1:sets>3?1:sets);
 return r.k==="cardio"?20:r.k==="mobility"?Math.max(5,sets*2):Math.max(4,sets*2)}
window.F2C_amTag=tag;
/* v2.43: morning order: cardio first (it's the warm-up), then the shoulder prep / mobility, then small lifts, then core */
const RANK={cardio:0,mobility:1,small:2,core:3};
window.F2C_amRank=ex=>{const r=tag(ex);return r?RANK[r.k]:9};
/* v2.41: how many of a plan day's exercises can be done in the morning (swaps followed) */
window.F2C_amCount=function(w,day){try{const T=window.F2C_T,p=T.rec().plan,d=p&&(p.days||[]).find(x=>String(x.day).slice(0,3)===day);if(!d)return 0;const sw=T.rec().swaps||{};
 const xs=(d.exercises||[]).map(ex=>{const a=sw[`${day}|${T.slug(ex.name)}`];return a?Object.assign({},ex,{name:a}):ex});const n=xs.filter(tag).length;return n&&n<xs.length?n:0}catch(e){return 0}};
const short=n=>String(n||"").split(/[,(]/)[0].trim();
function doneCard(c){const b=[...c.querySelectorAll("[data-f='done']")];return b.length>0&&b.every(x=>x.checked)}
window.F2C_amDecorate=function(v,XS,cards,w,day){v.querySelectorAll(".amchip,.amban").forEach(x=>x.remove());const list=[];
 XS.forEach((ex,i)=>{const r=tag(ex),c=cards[i];if(!r||!c)return;list.push({ex,r,c,done:doneCard(c)});
  const host=c.querySelector(".exhead > div:not(.libthumb)")||c.querySelector(".exhead")||c;
  host.insertAdjacentHTML("beforeend",`<span class="amchip" title="${e_(r.note)}">✂ Can be split off (optional)</span>`)});
 if(!list.length)return;const todo=list.filter(x=>!x.done),A=window.F2C_wkActive?F2C_wkActive():null;if(A&&A.k===`w${w}|${day}`)return;
 const tm=todo.reduce((a,x)=>a+mins(x.ex,x.r),0);
 const h=todo.length?`<div class="amban"><b>✂ Optional split: ${todo.length} can be done at a different time, like a morning routine</b><span>${todo.map(x=>e_(short(x.ex.name))).join(" · ")}. About ${tm} min off tonight; tonight's workout skips what you've checked off.</span><details><summary>Why this is safe</summary><ul>${[...new Set(todo.map(x=>x.r.why))].map(y=>`<li>${e_(y)}</li>`).join("")}<li>The Knees Over Toes warm-up stays at night: it works best right before lifting.</li></ul></details></div>`
  :`<div class="amban done"><b>✂ Split part done</b><span>${list.map(x=>e_(x.ex.name)).join(", ")} checked off.</span></div>`;
 cards[0].insertAdjacentHTML("beforebegin",h)};
/* Today: before 2 pm on a training day, say what could be done this morning */
/* v2.50: the fasted-morning note on every morning list (Nicholas, Dec 9) */
window.F2C_AM_NOTE=`<b>If you do these before eating:</b> fasted is fine for these light moves. Drink water before you start (add electrolytes for a 30 min row). Eat protein within 2 hours after you finish. Dizzy or lightheaded: stop and eat. Heavy lifts stay later, after you've eaten.`;
const prev=window.F2C_todayExtras;
window.F2C_todayExtras=function(){let h=prev?prev():"";try{const T=window.F2C_T;if(!T||!T.rec)return h;const now=new Date();if(now.getHours()>=14)return h;
 const day=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][now.getDay()],p=T.rec().plan,d=p&&(p.days||[]).find(x=>String(x.day).slice(0,3)===day);if(!d)return h;
 const w=T.currentWeek(),L=T.LOG(),sw=T.rec().swaps||{};
 const items=(d.exercises||[]).map(ex=>{const s0=T.slug(ex.name),a=sw[`${day}|${s0}`];return a?Object.assign({},ex,{name:a}):ex}).map(ex=>({ex,r:tag(ex)})).filter(x=>x.r)
  .filter(x=>!Object.keys(L).some(k=>k.startsWith(`w${w}|${day}|${T.slug(x.ex.name)}|`)&&L[k].done));
 if(!items.length)return h;const tm=items.reduce((a,x)=>a+mins(x.ex,x.r),0);
 h+=`<div class="sheet amtoday"><span class="label">✂ Want to split today? Optional</span><p><b>${items.map(x=>e_(short(x.ex.name))).join(" · ")}</b> can be done now or any time before your workout (about ${tm} min off it), or just do everything together later. Open Workouts and check the sets off. If you start the timer, tapping Finish is fine: tonight you'll get a "Start part 2" button that opens on the first exercise left.</p><p class="amfast">${window.F2C_AM_NOTE}</p></div>`}catch(e){console.warn("[F2C] am today",e)}return h};
const css=document.createElement("style");css.textContent=`
.amfast{font-size:.84rem;line-height:1.4;border-left:3px solid #f59e0b;padding:6px 10px;margin:8px 0 0;background:rgba(251,191,36,.08);border-radius:0 8px 8px 0}
.amchip{display:inline-block;margin-left:6px;font-size:.72rem;font-weight:600;color:#f59e0b;background:rgba(251,191,36,.16);border-radius:999px;padding:2px 8px;vertical-align:middle;white-space:nowrap}
.amban{border:1px solid rgba(251,191,36,.55);background:rgba(251,191,36,.1);border-radius:14px;padding:10px 12px;display:grid;gap:4px;font-size:.88rem}.amban b{color:#f59e0b}.amban.done{border-color:rgba(34,197,94,.5);background:rgba(34,197,94,.1)}.amban.done b{color:#22c55e}
.amnote{display:block;font-size:.78rem;color:var(--muted);margin-top:2px}#v-workouts.wkfocus .amnote{display:none}
.amban details{font-size:.82rem}.amban ul{margin:4px 0 0 18px;padding:0}
#v-workouts.wkfocus .amban{display:none}
.amtoday p{margin:4px 0 0}
.wkstarts{display:grid;grid-template-columns:1fr 1fr;gap:8px}.wkstarts .amgo{border:1px solid rgba(251,191,36,.6);color:#f59e0b;background:rgba(251,191,36,.08)}`;document.head.appendChild(css);
})();
