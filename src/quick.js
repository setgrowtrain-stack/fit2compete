/* ===== v2.48: Quick log on Today: "What did you eat or take?" =====
   One box (type, speak with the mic or Wispr Flow, add photos). On Save:
   - Instant: each part of the text that names something on today's plan checks it off (meals with their supplements,
     single pills, shakes), at the time said ("at noon", "at 2:30") or the planned time when that has passed.
     "all my supplements" / "morning pills" check whole groups. "didn't take X", "no X", "skipped X" leave X unchecked.
   - Everything else, and any photo, goes to the coach as one food entry (same path as "+ Log food"), which estimates
     calories and macros on its next run (within about 3 hours). The coach is told what was already checked off.
   - Each entry is listed on the card with Undo, which puts back only what that entry changed.
   Data: D.quick[] = {id, at, text, keys:[row keys], prev:{meal:{}, supp:{}, mx:{}, at:{}}, foodId, req, coach, photos} */
(function(){
const e_=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[c]);
const T=()=>window.F2C_T,$=id=>document.getElementById(id);
const mine=()=>{try{const r=athletes[cur];return !!(r&&!r.readOnly&&(!r.owner||ME&&(ME.role==="admin"||String(r.owner).toLowerCase()===ME.email)))}catch(e){return true}};
const nowMin=()=>{const d=new Date();return d.getHours()*60+d.getMinutes()};
const clock=m=>{m=((Math.round(m)%1440)+1440)%1440;const h=Math.floor(m/60);return `${h%12||12}:${String(m%60).padStart(2,"0")} ${h<12?"AM":"PM"}`};
let PHOTOS=[],DRAFT="",SHOWALL=false,BUSY=false;

/* ---------- text matching ---------- */
const norm=s=>" "+String(s||"").toLowerCase().replace(/[’']/g,"").replace(/[^a-z0-9+:\- ]+/g," ").replace(/-/g," ").replace(/\s+/g," ").trim()+" ";
const has=(t,w)=>t.includes(" "+w+" ");
const STOP=new Set("the a an and with in of to for my your on at about cup cups oz tbsp tsp g mg mcg scoop scoops cap caps softgel softgels serving servings half now drink water jug optional cooked baked grilled roasted shelled plain large small medium one two three 1 2 3 4 5 6 pro elite ultimate am pm recipe start sip all day sip".split(" "));
const FILLER=new Set("i had ate eat eaten took take taken drank just also today this morning afternoon evening tonight night at for some then plus it that was is so far already did got have a an the my and with too as planned on time like around about".split(" "));
const SLOTS=["breakfast","lunch","dinner","snack","supper","brunch"];
/* extra words for common supplement categories (v1 engine cats) */
const CAT={fish_oil:["fish oil","omega","omegas","omega 3"],multivitamin:["multi","multivitamin","multis","vitamins"],creatine:["creatine"],magnesium:["magnesium","mag"],
 gel_fiber:["metamucil","psyllium","fiber"],nongel_fiber:["benefiber","fiber"],electrolytes:["electrolytes","electrolyte","lmnt","intek"],nad:["nmn","nr"],nac:["nac"],
 melatonin:["melatonin"],ashwagandha:["ashwagandha"],fat_soluble:["vitamin d","d3","vitamin k","k2"],zinc:["zinc"],iron:["iron"],calcium:["calcium"],probiotic:["probiotic"],
 hmb:["hmb"],citrulline:["citrulline"],protein:["protein shake"],caffeine:["pre workout","preworkout","caffeine"]};
const NEG=/\b(didn ?t|did not|don ?t|no|not|skipped|skip|forgot|missed|without|except|but not|instead of)\b/;
const words=s=>norm(s).trim().split(" ").filter(w=>w.length>=3&&!STOP.has(w)&&!/^\d/.test(w));
function clauses(text){return String(text).split(/[\n.;!?]+|,|\band then\b|\bthen\b|\bbut\b|\balso\b|\bplus\b|\band\b(?=\s+(?:i|took|had|ate|drank|my|a|an|the|some)\b)/i).map(s=>s.trim()).filter(Boolean)}
function timeIn(s){s=norm(s);let m=s.match(/ (\d{1,2})(?::(\d{2}))? ?(am|pm)? /);if(has(s,"noon"))return 720;if(has(s,"midnight"))return 0;
 if(!m)return null;let h=+m[1],mm=+(m[2]||0);if(h>23||mm>59)return null;const ap=m[3];if(!ap&&!m[2]&&!/ at /.test(s))return null; // a bare number is an amount, not a time
 if(ap==="pm"&&h<12)h+=12;if(ap==="am"&&h===12)h=0;if(!ap&&h<7)h+=12;return h*60+mm}

/* targets from today's checklist rows: meal rows (they carry their supplements), pills, shakes */
function targets(rows){const T_=[];
 rows.forEach(r=>{const x=r.x;
  if(x.kind==="meal"){const title=norm(x.title);T_.push({r,type:"meal",slots:SLOTS.filter(w=>has(title,w)).concat(has(title,"post workout")?["post workout"]:[]).concat(has(title,"pre workout")?["pre workout"]:[]),
    toks:words([x.title].concat((x.x&&x.x.items)||x.foods||[]).join(" "))})}
  if(x.kind==="supp")T_.push({r,type:"group",when:norm(x.title),toks:[]});
  r.pills.forEach(p=>T_.push({r,type:"pill",p,toks:words(p.it.name),cat:(CAT[p.it.cat]||[])}))});
 /* a token shared by two different rows doesn't identify either one */
 const cnt={};T_.forEach(t=>new Set(t.toks).forEach(w=>{const k=w;(cnt[k]=cnt[k]||new Set()).add(t.r.key+(t.p?t.p.k:""))}));
 T_.forEach(t=>t.uniq=t.toks.filter(w=>cnt[w].size===1));return T_}

function parse(text,rows){const TG=targets(rows),out={meals:new Map(),pills:new Map(),groups:new Map(),off:new Set(),left:[]};
 const gt=timeIn(text);
 clauses(text).forEach(c=>{const n=norm(c),neg=NEG.test(n),tm=timeIn(c);let hit=false;
  /* whole groups: "all my supplements", "morning pills", "bedtime stack" */
  if(/\b(all|every)\b.*\b(supplements?|pills?|vitamins|stack|supps)\b/.test(n)||/\b(morning|fasted|waking|bedtime|bed|night|lunch|dinner|evening)\b.*\b(supplements?|pills?|stack|supps)\b/.test(n)){
   const when=(n.match(/\b(morning|fasted|waking|bedtime|bed|night|lunch|dinner|evening)\b/)||[])[1];
   const now=nowMin();
   rows.forEach(r=>{if(!r.pills.length)return;const w=norm(r.x.title);
    const ok=when?(has(w,when)||(when==="morning"&&(has(w,"waking")||has(w,"fasted")))||(when==="bed"&&has(w,"bedtime"))||(when==="night"&&has(w,"bedtime"))):(r.t==null||r.t<=now+30);
    if(ok){r.pills.forEach(p=>neg?out.off.add(p.k):out.pills.set(p.k,{p,r,tm}));hit=true}})}
  /* single pills by name or category word */
  TG.filter(t=>t.type==="pill").forEach(t=>{const byCat=t.cat.some(w=>n.includes(" "+w+" ")),byTok=t.uniq.some(w=>has(n,w));
   if(byCat||byTok){hit=true;if(neg)out.off.add(t.p.k);else out.pills.set(t.p.k,{p:t.p,r:t.r,tm})}});
  /* meals: slot word in the title (lunch, dinner, post-workout shake), or 2 unique foods, or 1 unique food named alone */
  TG.filter(t=>t.type==="meal").forEach(t=>{const slot=t.slots.some(w=>has(n,w)),u=t.uniq.filter(w=>has(n,w)).length;
   const extra=words(c).filter(w=>!FILLER.has(w)&&!t.toks.includes(w)&&!SLOTS.includes(w)).length;
   if(slot||u>=2||(u===1&&extra<=1)){hit=true;
    const diff=/\b(instead|different|half|only|swapped|subbed|substitut\w*|but)\b/.test(n);
    if(neg&&slot)out.meals.set(t.r.key,{r:t.r,skip:true,why:c});
    else if(diff)out.left.push(c+" (instead of the planned "+t.r.x.title+")");
    else if(!neg)out.meals.set(t.r.key,{r:t.r,tm})}});
  if(!hit){const rest=words(c).filter(w=>!FILLER.has(w));if(rest.length)out.left.push(c)}});
 out.time=clauses(text).length===1?gt:null;return out}

/* ---------- save ---------- */
async function save(){if(BUSY)return;const ta=$("qlText"),text=(ta&&ta.value||"").trim();
 if(!text&&!PHOTOS.length){$("qlSt").textContent="Say or type what you had, or add a photo.";return}
 const rows=(window.F2C_dailyRows&&F2C_dailyRows("today"))||[];const D=T().DAILY();D.at=D.at||{};D.mx=D.mx||{};D.supp=D.supp||{};
 const P=parse(text,rows),now=nowMin();
 const entry={id:"q"+Date.now().toString(36),at:Date.now(),text,keys:[],names:[],prev:{meal:{},supp:{},mx:{},at:{}},photos:PHOTOS.length};
 const keep=(kind,k,v)=>{if(!(k in entry.prev[kind]))entry.prev[kind][k]=v===undefined?null:v};
 const when=(r,tm)=>tm!=null?tm:P.time!=null?P.time:(r.t!=null&&r.t<=now?r.t:now);
 /* meals (each with the supplements and shakes that go with it) */
 P.meals.forEach(({r,tm,skip,why})=>{if(skip){entry.skip=entry.skip||[];entry.skip.push({slot:r.x.i,name:r.x.title,why});return}
  keep("meal",r.x.i,D.meal[r.x.i]);keep("at",r.key,D.at[r.key]);r.pills.forEach(p=>keep("supp",p.k,D.supp[p.k]));(r.x.shakes||[]).forEach(z=>keep("mx",z.k,D.mx[z.k]));
  F2C_dailyMark(r,when(r,tm));entry.keys.push(r.key);entry.names.push(r.x.title+(r.pills.length?` (with ${r.pills.length} supplement${r.pills.length>1?"s":""})`:""))});
 /* single pills */
 const byRow=new Map();P.pills.forEach(v=>{if(P.meals.has(v.r.key))return;(byRow.get(v.r)||byRow.set(v.r,[]).get(v.r)).push(v)});
 byRow.forEach((list,r)=>{list=list.filter(v=>!P.off.has(v.p.k));if(!list.length)return;list.forEach(({p})=>{keep("supp",p.k,D.supp[p.k]);D.supp[p.k]=true;entry.names.push(p.it.name)});
  if(r.pills.every(p=>D.supp[p.k])){keep("at",r.key,D.at[r.key]);D.at[r.key]=when(r,list[0].tm)}});
 /* "didn't take X" wins */
 P.off.forEach(k=>{keep("supp",k,D.supp[k]);D.supp[k]=false});
 if(P.off.size){entry.off=P.off.size;entry.offNames=rows.flatMap(r=>r.pills).filter((p,i,a)=>P.off.has(p.k)&&a.findIndex(z=>z.k===p.k)===i).map(p=>p.it.name)}
 /* skipped meals go in the food log as skipped (same as "I didn't eat it") */
 (entry.skip||[]).forEach(s=>{const id="f"+Date.now().toString(36)+s.slot;keep("meal",s.slot,D.meal[s.slot]);D.meal[s.slot]=false;
  (D.food=D.food||[]).push({id,slot:s.slot,meal:s.name,skipped:true,reason:s.why,text:"",at:Date.now(),est:{calories:0,protein_g:0,carbs_g:0,fat_g:0}});(entry.skipIds=entry.skipIds||[]).push(id)});
 T().touch();window.F2C_mealsChanged&&F2C_mealsChanged();
 /* the rest, and photos, to the coach */
 if(P.left.length||PHOTOS.length){BUSY=true;$("qlSt").textContent="Sending to your coach…";const b=$("qlSave");if(b)b.disabled=true;
  try{const r=await (window.F2C_quickFood||(async()=>null))({text:P.left.join(". "),full:text,checked:entry.names,photos:PHOTOS,time:clock(P.left.map(timeIn).find(x=>x!=null)??P.time??now)});
   if(r){entry.foodId=r.id;entry.req=r.req;entry.coach=P.left.join(", ")||"photo"}}
  catch(e){$("qlSt").textContent=(window.errCopy?errCopy(e):"Couldn't send to the coach.")+" The check-offs were saved.";BUSY=false;if(b)b.disabled=false;(D.quick=D.quick||[]).push(entry);T().touch();return}
  BUSY=false}
 (D.quick=D.quick||[]).push(entry);T().touch();PHOTOS=[];DRAFT="";rerender()}

function undo(id){const D=T().DAILY(),L=D.quick||[],k=L.findIndex(q=>q.id===id);if(k<0)return;const q=L[k];
 Object.entries(q.prev.meal).forEach(([i,v])=>D.meal[i]=!!v);Object.entries(q.prev.supp).forEach(([p,v])=>D.supp[p]=!!v);
 Object.entries(q.prev.mx).forEach(([p,v])=>{if(v)D.mx[p]=v;else if(D.mx)delete D.mx[p]});Object.entries(q.prev.at).forEach(([p,v])=>{if(v==null){if(D.at)delete D.at[p]}else D.at[p]=v});
 const rm=[q.foodId].concat(q.skipIds||[]).filter(Boolean);if(rm.length&&D.food){D.food=D.food.filter(f=>!rm.includes(f.id))}
 if(q.req&&typeof gs==="function")gs("cancelRequest",TOKEN,q.req).catch(()=>{});
 if(q.foodId&&typeof gs==="function")gs("syncMeals",TOKEN,cur,window.isoLocal?isoLocal(new Date()):"",null,[q.foodId]).catch(()=>{});
 L.splice(k,1);T().touch();window.F2C_mealsChanged&&F2C_mealsChanged();rerender()}

/* ---------- card ---------- */
function estOf(q){const D=T().DAILY(),f=(D.food||[]).find(x=>x.id===q.foodId);if(!f)return "";
 return f.est&&f.est.calories!=null&&f.est.calories!==""?`Coach estimate: about ${f.est.calories} kcal, ${f.est.protein_g} g protein`:"Coach estimate coming within about 3 hours"}
function card(){const r=T().rec();if(!r||r.familyChild||!mine())return "";const D=T().DAILY(),L=(D.quick||[]).slice().reverse(),shown=SHOWALL?L:L.slice(0,2);
 return `<div class="sheet qlcard"><span class="label">Quick log</span><b>What did you eat or take?</b>
  <textarea id="qlText" rows="2" placeholder="Say or type it. For example: had lunch as planned, took my fish oil and creatine, plus a protein bar at 4.">${e_(DRAFT)}</textarea>
  <div class="qlrow"><label class="btn small qlpic">📷 Add photo<input id="qlPhoto" type="file" accept="image/*" multiple hidden></label>${PHOTOS.length?`<span class="small muted">${PHOTOS.length} photo${PHOTOS.length>1?"s":""} <button type="button" class="linkbtn small" data-qlclr>Clear</button></span>`:""}<button type="button" class="btn small primary" id="qlSave" data-qlsave>Save</button></div>
  <p class="small muted qlhint">Anything on today's plan is checked off right away. Anything else, and photos, go to your coach for calories and macros.</p>
  <p class="status small" id="qlSt"></p>
  ${shown.map(q=>{const t=new Date(q.at),hm=clock(t.getHours()*60+t.getMinutes());
   const parts=[q.names.length?`Checked off: ${q.names.map(e_).join(", ")}`:"",q.off?`Not taken: ${q.offNames.map(e_).join(", ")}`:"",(q.skip||[]).length?`Skipped: ${q.skip.map(s=>e_(s.name)).join(", ")}`:"",q.coach?`Sent to coach: ${e_(q.coach)}${q.photos?` (+${q.photos} photo${q.photos>1?"s":""})`:""}`:""].filter(Boolean);
   return `<div class="qlitem"><div><span class="small muted">${hm}</span> ${parts.length?parts.join(" · "):"Nothing matched today's plan."}${q.foodId?`<br><span class="small muted">${e_(estOf(q))}</span>`:""}</div><button type="button" class="linkbtn small" data-qlundo="${e_(q.id)}">Undo</button></div>`}).join("")}
  ${L.length>2?`<button type="button" class="linkbtn small" data-qlall>${SHOWALL?"Show fewer":`Show all ${L.length}`}</button>`:""}</div>`}
const prev=window.F2C_todayExtras;
window.F2C_todayExtras=function(){const h=prev?prev():"";let c="";try{c=card()}catch(e){console.warn("[F2C] quick",e)}return c+h};
function rerender(){const y=scrollY;T().show("today");requestAnimationFrame(()=>scrollTo(0,y))}
document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("[data-qlsave],[data-qlundo],[data-qlclr],[data-qlall]");if(!t||!T())return;
 const ta=$("qlText");if(ta)DRAFT=ta.value;
 if(t.dataset.qlsave!=null)return save();
 if(t.dataset.qlundo)return undo(t.dataset.qlundo);
 if(t.dataset.qlclr!=null){PHOTOS=[];return rerender()}
 if(t.dataset.qlall!=null){SHOWALL=!SHOWALL;return rerender()}});
document.addEventListener("change",e=>{if(e.target&&e.target.id==="qlPhoto"){const ta=$("qlText");if(ta)DRAFT=ta.value;PHOTOS=PHOTOS.concat([...e.target.files]).slice(0,6);rerender()}});
document.addEventListener("input",e=>{if(e.target&&e.target.id==="qlText")DRAFT=e.target.value});
window.F2C_quickParse=parse; // for tests
const css=document.createElement("style");css.textContent=`
.qlcard{display:grid;gap:8px;border:1px solid rgba(34,197,94,.45)}.qlcard textarea{width:100%;min-height:58px;font:inherit}
.qlrow{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.qlrow #qlSave{margin-left:auto}.qlpic{cursor:pointer}.qlhint{margin:0}
.qlitem{display:flex;justify-content:space-between;gap:10px;border-top:1px solid var(--line);padding-top:8px;font-size:.88rem}`;document.head.appendChild(css);
})();
