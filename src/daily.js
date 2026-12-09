/* ===== v2.30 Simple daily check-off on Today =====
   One row per meal or supplement stack. Tap the circle = done (meals plus every pill with them).
   "All done as planned" marks everything up to now at its planned time.
   Late tap (more than 45 min after the planned time) asks: Just now / At the planned time / Other time. No typing.
   Every done row shows its time; tap it to change. "Not quite" (visible on every row) opens: which pills you took,
   ate something different, didn't eat it.
   Fiber spacing: gel fiber (psyllium, Metamucil) and vitamins/minerals stay 2 hours apart, worked out from the times saved.
   Data: D.meal[i], D.supp[pillKey] (shared with the Supps tab), D.at[rowKey] = minutes after midnight when it was done. */
(function(){
const $=id=>document.getElementById(id),esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[c]);
const T=()=>window.F2C_T,LATE=45,GAP=120;
const SPACED=["multivitamin","fat_soluble","iron","calcium","zinc","magnesium","medication"];
const mine=()=>{try{const r=athletes[cur];return !!(r&&!r.readOnly&&(!r.owner||ME&&(ME.role==="admin"||String(r.owner).toLowerCase()===ME.email)))}catch(e){return true}};
const clock=m=>{if(m==null||!isFinite(m))return "";m=((Math.round(m)%1440)+1440)%1440;const h=Math.floor(m/60),mm=m%60;return `${h%12||12}:${String(mm).padStart(2,"0")} ${h<12?"AM":"PM"}`};
const hhmm=m=>`${String(Math.floor(m/60)%24).padStart(2,"0")}:${String(Math.round(m)%60).padStart(2,"0")}`;
const nowMin=()=>{const d=new Date();return d.getHours()*60+d.getMinutes()};
const pk=(g,it)=>T().slug(it.name)+"@"+(g.time||"rx");
const FOOD=D=>D.food||[];
let RV={},OPENER={},ask=null,showDone={}; // ask = {key, mode:"late"|"edit"}

/* v2.30.1: meals and supplements are separate rows. A supplement merged into a meal (v2.29) gets its own row again, supplement
   items written into a meal (Metamucil) leave the meal, and a shake or juice inside a meal with other food (LDL juice shake) gets
   its own row (kind "mpart", saved in D.mx). A drink made only of supplements (pre-workout HMB + citrulline) stays one row. */
const toMin=t=>{const m=String(t||"").match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i);if(!m)return null;let h=+m[1],mm=+(m[2]||0);const ap=(m[3]||"").toLowerCase();if(ap==="pm"&&h<12)h+=12;if(ap==="am"&&h===12)h=0;return h*60+mm};
const isShake=s=>/\b(shake|smoothie|juice)\b/i.test(s);
const SEPARATE=false; // Nicholas (Dec 1): keep meal + its supplements as one row; Not quite lists every part to check
function split(items,SG,keepSub){
 const toks=[...new Set((SG||[]).flatMap(g=>(g.items||[]).map(it=>String(it.name||"").toLowerCase().split(/[ (,+]/)[0]).filter(w=>w.length>=3)))];
 const isSupp=s=>{s=String(s).toLowerCase();return /metamucil|psyllium/.test(s)||toks.some(w=>new RegExp("\\b"+w.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")).test(s))};
 const out=[],sup=(gi,g)=>({kind:"supp",i:gi,t:toMin(g.time),time:g.time,title:g.when||"Supplements",sub:(g.items||[]).map(i=>i.name).join(", "),g});
 items.forEach(x=>{if(x.kind!=="meal"){out.push(x);return}
  const its=(x.x&&x.x.items)||[],food=its.filter(s=>!isSupp(s));
  if(its.length&&!food.length){out.push(x);return}
  const shakes=food.filter(isShake),rest=food.filter(s=>!isShake(s)),cut=rest.length&&shakes.length;
  if(!SEPARATE){out.push(Object.assign({},x,{shakes:cut?shakes.map(sh=>({name:String(sh).replace(/\s*\(.*?\)\s*/g," ").trim(),k:"mpart:"+x.i+"|"+T().slug(sh)})):[],foods:rest.length?rest:food}));return}
  const show=cut?rest:food,m=Object.assign({},x,{sg:null});
  if(!keepSub)m.sub=show.slice(0,3).join(", ")+(show.length>3?"…":"");
  if(cut)m.title=String(x.title||"Meal").replace(/\s*(with|\+|and)\s+(the\s+|a\s+|your\s+)?[^,]*\b(shake|smoothie|juice)\b.*$/i,"")||x.title;
  out.push(m);
  if(cut)shakes.forEach(sh=>out.push({kind:"mpart",i:x.i,t:x.t,time:x.time,title:String(sh).replace(/\s*\(.*?\)\s*/g," ").trim(),sub:"With "+m.title.toLowerCase(),part:T().slug(sh),x:x.x}));
  (x.sg||[]).forEach(gi=>{if(SG[gi])out.push(sup(gi,SG[gi]))})});
 const ord={meal:0,mpart:1,supp:2};
 return out.map((x,n)=>[x,n]).sort((a,b)=>(a[0].t??9999)-(b[0].t??9999)||ord[a[0].kind]-ord[b[0].kind]||a[1]-b[1]).map(a=>a[0])}
function build(items,SG,md,keepSub){const D=T().DAILY();D.at=D.at||{};D.mx=D.mx||{};items=split(items,SG,keepSub);
 return items.map(x=>{const groups=x.kind==="meal"?(x.sg||[]).map(gi=>SG[gi]).filter(Boolean):[x.g];
  const pills=[];groups.forEach(g=>(g.items||[]).forEach(it=>pills.push({g,it,k:pk(g,it)})));
  const key=x.kind==="meal"?"meal:"+x.i:x.kind==="mpart"?"mpart:"+x.i+"|"+x.part:"supp:"+(x.time||"")+"|"+(x.title||"");
  const food=x.kind==="meal"?FOOD(D).find(f=>f.slot===x.i):null;
  const sh=x.shakes||[],got=pills.filter(p=>D.supp[p.k]).length+sh.filter(z=>D.mx[z.k]).length,tot=pills.length+sh.length;
  const done=x.kind==="meal"?(!!D.meal[x.i]||!!(food&&!food.skipped)):x.kind==="mpart"?!!D.mx[key]:(pills.length>0&&got===pills.length);
  const skipped=!!(food&&food.skipped)&&!D.meal[x.i];
  const part=!done&&!skipped&&got>0||(done&&tot&&got<tot);
  const sub=x.kind==="supp"?pills.map(p=>p.it.name).join(", "):[x.sub,...pills.map(p=>p.it.name)].filter(Boolean).join(", ");
  return {x,key,pills,food,done,skipped,part,got,tot,sub,at:D.at[key],t:x.t,fiber:pills.some(p=>p.it.cat==="gel_fiber"),vit:pills.some(p=>SPACED.includes(p.it.cat))}})}

/* when a row was (or will be) done */
const whenOf=r=>r.done?(r.at!=null?r.at:r.t):null;
function spacing(rows){const warn={};
 rows.forEach(a=>{const ta=whenOf(a);if(ta==null)return;
  rows.forEach(b=>{if(b===a||b.done||b.skipped||b.t==null)return;
   const clash=(a.fiber&&b.vit)||(a.vit&&b.fiber);if(!clash)return;
   const ok=ta+GAP;if(b.t<ok&&b.t>ta-GAP)warn[b.key]=Math.max(warn[b.key]||0,ok)})});
 return warn}

function rowHtml(r,warn,nowM,canOpen){const x=r.x,ro=!mine();
 const st=r.done?(r.part?"on part":"on"):r.skipped?"skip":r.part?"part":"";
 let meta="";
 if(r.done){const fa=r.food&&!r.food.skipped;meta=`<button type="button" class="dtime" data-dtime="${esc(r.key)}"${ro?" disabled":""}>${fa?"Ate something else":"Done"}${r.at!=null?" "+clock(r.at):""}${r.part?` · ${r.got} of ${r.tot} ${r.pills.length?"items":"parts"}`:""}</button>`}
 else if(r.skipped)meta=`<span class="dnote">Skipped${r.food.reason?": "+esc(r.food.reason):""}</span>`;
 else if(r.part)meta=`<span class="dnote">${r.got} of ${r.tot} checked</span>`;
 const w=warn[r.key];if(w)meta+=`<span class="dwarn">${r.fiber?"Take fiber":"Take"} after ${clock(w)} (2 hours from ${r.fiber?"vitamins":"fiber"})</span>`;
 let askH="";
 if(ask&&ask.key===r.key){const planned=r.t;
  if(ask.mode==="late")askH=`<div class="dask"><span>When?</span><button type="button" class="btn small primary" data-dwhen="now">Just now</button>${planned!=null?`<button type="button" class="btn small" data-dwhen="plan">At ${clock(planned)}</button>`:""}<button type="button" class="btn small" data-dwhen="other">Other time</button></div>`;
  else askH=`<div class="dask"><label><span>Time</span><input type="time" class="dtimein" value="${hhmm(ask.val!=null?ask.val:(r.at!=null?r.at:(planned!=null?planned:nowM)))}"></label><button type="button" class="btn small primary" data-dwhen="save">Save</button><button type="button" class="btn small" data-dwhen="cancel">Cancel</button></div>`}
 return `<div class="drow ${st}" data-dk="${esc(r.key)}"><button type="button" class="dck" data-dtap="${esc(r.key)}" aria-pressed="${r.done}" aria-label="${r.done?"Undo":"Mark done"}: ${esc(x.title)}"${ro?" disabled":""}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg></button>
  <div class="dtx"${canOpen?` data-dopen="${esc(r.key)}" role="button" tabindex="0"`:""}><b>${esc(x.time?x.time+" · ":"")}${esc(x.title)}</b><small>${esc(r.sub)}</small>${meta?`<div class="dmeta">${meta}</div>`:""}</div>
  ${ro?"":`<button type="button" class="dnq" data-dnq="${esc(r.key)}">Not quite</button>`}${askH}</div>`}

window.F2C_dailyHtml=function(items,SG,md,opt){opt=opt||{};const view=opt.view||"today";if(!T())return "";const ROWS=RV[view]=build(items,SG,md,!!opt.keepSub);OPENER[view]=opt.open||null;if(!ROWS.length)return `<p class="muted">${opt.empty||"No meals or supplements scheduled yet."}</p>`;
 const nowM=nowMin(),warn=spacing(ROWS),fin=ROWS.filter(r=>(r.done||r.skipped)&&!(ask&&ask.key===r.key)),open=ROWS.filter(r=>!fin.includes(r)),done=ROWS.filter(r=>r.done||r.skipped).length;
 const due=ROWS.filter(r=>!r.done&&!r.skipped&&(r.t==null||r.t<=nowM+30));
 const allBtn=mine()&&due.length?`<button type="button" class="btn small primary" data-dall="1">${due.length===ROWS.filter(r=>!r.done&&!r.skipped).length?"All done as planned":"All done so far"}</button>`:"";
 const sd=!!showDone[view];return `<div class="dchk" data-dview="${view}"><div class="dhead"><div><span class="label">${esc(opt.label||"Today's checklist")}</span><h4>${done} of ${ROWS.length} done</h4></div>${allBtn}</div>
  ${open.length?`<div class="dlist">${open.map(r=>rowHtml(r,warn,nowM,!!opt.open)).join("")}</div>`:`<p class="muted small dall">Everything on today's list is checked off.</p>`}
  ${fin.length?`<button type="button" class="dshow" data-dshow="1" aria-expanded="${sd}">${sd?"Hide":"Show"} ${fin.length} done</button>${sd?`<div class="dlist dfin">${fin.map(r=>rowHtml(r,warn,nowM,!!opt.open)).join("")}</div>`:""}`:""}
  ${mine()?`<p class="muted small dhint">${esc(opt.hint||"Tap the circle when it's done. Missed something or ate something else? Tap Not quite.")}</p>`:""}</div>`};

let VIEW="today";function rerender(){const y=window.scrollY;try{T().show(VIEW)}catch(e){}window.scrollTo(0,y);requestAnimationFrame(()=>window.scrollTo(0,y));setTimeout(()=>window.scrollTo(0,y),150)}
function mark(r,m){const D=T().DAILY();D.at=D.at||{};
 if(r.x.kind==="meal"){D.meal[r.x.i]=true;delete D.skip["meal"+r.x.i]}if(r.x.kind==="mpart"){D.mx=D.mx||{};D.mx[r.key]=true}(r.x.shakes||[]).forEach(z=>{D.mx=D.mx||{};D.mx[z.k]=true});
 r.pills.forEach(p=>D.supp[p.k]=true);r.pills.forEach(p=>delete D.skip["supp@"+p.g.time]);
 D.at[r.key]=m;T().touch();if(r.x.kind==="meal"&&window.F2C_mealsChanged)F2C_mealsChanged()}
function unmark(r){const D=T().DAILY();if(r.x.kind==="meal")D.meal[r.x.i]=false;if(r.x.kind==="mpart"&&D.mx)delete D.mx[r.key];(r.x.shakes||[]).forEach(z=>{if(D.mx)delete D.mx[z.k]});r.pills.forEach(p=>D.supp[p.k]=false);if(D.at)delete D.at[r.key];T().touch();if(r.x.kind==="meal"&&window.F2C_mealsChanged)F2C_mealsChanged()}
const find=k=>(RV[VIEW]||[]).find(r=>r.key===k);
/* v2.48: quick log (quick.js) reads today's rows and marks them */
window.F2C_dailyRows=v=>RV[v||"today"]||[];window.F2C_dailyMark=(r,m)=>mark(r,m);

function openNotQuite(r){const D=T().DAILY(),x=r.x;
 let hold=$("dnqHold");if(!hold){hold=document.createElement("div");hold.id="dnqHold";hold.hidden=true;document.body.appendChild(hold)}
 const el=document.createElement("div");el.className="dnqbox";hold.appendChild(el);
 let h="";
 {const sh=x.shakes||[],f=r.food,mealOn=x.kind==="meal"&&!!D.meal[x.i];
  const li=(attr,k,on,name,sub)=>`<li><label><input type="checkbox" ${attr}="${esc(k)}" ${on?"checked":""}><span><b>${esc(name)}</b>${sub?" · "+esc(sub):""}</span></label></li>`;
  let L="";
  if(x.kind==="meal"&&!(f&&!f.skipped))L+=li("data-dmeal",x.i,mealOn,"The meal",(x.foods||[]).slice(0,4).join(", "));
  sh.forEach(z=>L+=li("data-dmx",z.k,!!(D.mx||{})[z.k],z.name,""));
  r.pills.forEach(p=>L+=li("data-dpill",p.k,!!D.supp[p.k],p.it.name,p.it.dose||""));
  if(L)h+=`<div class="sheet"><h4>What did you have?</h4><p class="muted small">Check everything you had. Leave off anything you skipped.</p><ul class="checks">${L}</ul></div>`}
 if(x.kind==="meal"){const f=r.food;
  h+=`<div class="sheet"><h4>Meal was different?</h4>${f&&window.F2C_foodNote?F2C_foodNote(x.i):""}${f?"":`<div class="dnqbtns"><button type="button" class="btn" data-dfood="ate">I ate something different</button><button type="button" class="btn" data-dfood="skip">I didn't eat it</button></div>`}</div>`}
 h+=`<div class="sheet"><h4>When</h4><label class="field"><span class="flabel">${r.done?"Done at":"Done at (optional)"}</span><input type="time" id="dnqTime" value="${hhmm(r.at!=null?r.at:(r.t!=null?r.t:nowMin()))}"></label></div>`;
 h+=`<div class="nav"><button type="button" class="btn primary" data-dnqsave="1">Save</button></div>`;
 el.innerHTML=h;
 el.querySelector("[data-dnqsave]").onclick=()=>{const D=T().DAILY();D.at=D.at||{};
  el.querySelectorAll("[data-dpill]").forEach(c=>D.supp[c.dataset.dpill]=c.checked);
  D.mx=D.mx||{};el.querySelectorAll("[data-dmx]").forEach(c=>{if(c.checked)D.mx[c.dataset.dmx]=true;else delete D.mx[c.dataset.dmx]});
  el.querySelectorAll("[data-dmeal]").forEach(c=>{D.meal[x.i]=c.checked;if(c.checked)delete D.skip["meal"+x.i]});if(x.kind==="meal"&&window.F2C_mealsChanged)F2C_mealsChanged();
  const any=[...el.querySelectorAll("[data-dpill],[data-dmx],[data-dmeal]")].some(c=>c.checked),v=($("dnqTime")||{}).value;
  if(v&&(any||D.meal[x.i]&&x.kind==="meal"||r.done)){const [H,M]=v.split(":").map(Number);D.at[r.key]=H*60+M}
  if(!any)delete D.at[r.key];
  T().touch();window.F2C_pdClose&&F2C_pdClose();rerender()};
 el.querySelectorAll("[data-dfood]").forEach(b=>b.onclick=()=>{const skip=b.dataset.dfood==="skip";window.F2C_pdClose&&F2C_pdClose();
  const t=document.createElement("button");t.type="button";t.hidden=true;t.dataset.other=x.i;document.body.appendChild(t);t.click();t.remove();
  if(skip){const rb=document.querySelector('#foodSheet [name="foodMode"][value="skip"]');if(rb){rb.checked=true;rb.dispatchEvent(new Event("change",{bubbles:true}))}}
  else{const ti=$("foodTime");if(ti&&r.t!=null&&nowMin()>r.t+LATE)ti.value=hhmm(r.t)}});
 window.F2C_pdOpen(x.title||"Not quite",[el],"",()=>{el.remove()})}

document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("[data-dtap],[data-dall],[data-dtime],[data-dwhen],[data-dnq],[data-dshow],[data-dopen]");const box=t&&t.closest(".dchk[data-dview]");if(!t||!box||!T())return;VIEW=box.dataset.dview;const ROWS=RV[VIEW]||[];
 if(t.dataset.dshow){showDone[VIEW]=!showDone[VIEW];return rerender()}
 if(t.dataset.dopen&&!e.target.closest("button")){const r=find(t.dataset.dopen),op=OPENER[VIEW];if(r&&op&&window.F2C_pdOpen){const nodes=op(r.x).filter(Boolean);if(nodes.length){nodes.forEach(n=>n.classList.add("dfoods"));F2C_pdOpen(r.x.title||"Meal",nodes,"",()=>nodes.forEach(n=>n.classList.remove("dfoods")))}}return}
 if(!mine())return;const nowM=nowMin();
 if(t.dataset.dall){ROWS.filter(r=>!r.done&&!r.skipped&&(r.t==null||r.t<=nowM+30)).forEach(r=>mark(r,r.t!=null&&r.t<=nowM?r.t:nowM));ask=null;return rerender()}
 if(t.dataset.dtap){const r=find(t.dataset.dtap);if(!r)return;
  if(r.skipped||(r.food&&r.done&&!T().DAILY().meal[r.x.i]))return openNotQuite(r);if(r.done){unmark(r);ask=null;return rerender()}
  if(r.t!=null&&nowM>r.t+LATE){ask={key:r.key,mode:"late"};return rerender()}
  mark(r,nowM);ask=null;return rerender()}
 if(t.dataset.dtime){ask={key:t.dataset.dtime,mode:"edit"};return rerender()}
 if(t.dataset.dnq){const r=find(t.dataset.dnq);ask=null;if(r)openNotQuite(r);return}
 if(t.dataset.dwhen){const row=t.closest(".drow"),r=row&&find(row.dataset.dk);if(!r)return;const w=t.dataset.dwhen;
  if(w==="now"){mark(r,nowM);ask=null}
  else if(w==="plan"){mark(r,r.t);ask=null}
  else if(w==="other"){ask={key:r.key,mode:"edit",val:r.t!=null?r.t:nowM}}
  else if(w==="cancel"){ask=null}
  else if(w==="save"){const v=(row.querySelector(".dtimein")||{}).value;if(!v)return;const [H,M]=v.split(":").map(Number),m=H*60+M;
   if(r.done){const D=T().DAILY();D.at=D.at||{};D.at[r.key]=m;T().touch()}else mark(r,m);ask=null}
  return rerender()}});

const st=document.createElement("style");st.textContent=`
.dchk{margin:6px 0 14px}.dhead{display:flex;justify-content:space-between;align-items:flex-end;gap:10px;margin:0 2px 8px}.dhead h4{margin:2px 0 0}
.dlist{background:var(--card);border-radius:16px;box-shadow:var(--shadow);overflow:hidden}
.drow{display:grid;grid-template-columns:36px minmax(0,1fr) auto;gap:10px;align-items:center;padding:10px 12px;border-top:1px solid var(--line)}
.drow:first-child{border-top:0}
.dck{width:34px;height:34px;border-radius:50%;border:2px solid var(--line);background:none;display:flex;align-items:center;justify-content:center;padding:0;cursor:pointer}
.dck svg{width:20px;height:20px;fill:none;stroke:transparent;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
.drow.on .dck{background:var(--wd-green,#16a34a);border-color:var(--wd-green,#16a34a)}.drow.on .dck svg{stroke:#fff}
.drow.part:not(.on) .dck{border-color:var(--wd-yellow,#d49b00)}
.drow.skip .dck{border-style:dashed}
.drow.on .dtx>b,.drow.skip .dtx>b{color:var(--muted)}
.dtx b{display:block;font-size:.92rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.dtx small{display:block;color:var(--muted);font-size:.78rem;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dmeta{display:flex;flex-wrap:wrap;gap:4px 10px;margin-top:4px}
.dtime{background:none;border:0;padding:0;color:var(--wd-green,#16a34a);font-weight:600;font-size:.8rem;text-decoration:underline;text-underline-offset:2px;cursor:pointer}
.dnote{font-size:.8rem;color:var(--muted)}.dwarn{font-size:.8rem;font-weight:600;color:var(--wd-yellow,#b07d00)}
.dnq{background:none;border:1px solid var(--line);border-radius:999px;padding:6px 10px;font-size:.78rem;color:var(--ink);white-space:nowrap;cursor:pointer}
.dask{grid-column:1/-1;display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:6px 0 0 50px}.dask span{font-size:.85rem;font-weight:600}.dask label{display:flex;align-items:center;gap:6px}
.dask input[type=time]{padding:6px 8px;border-radius:10px;border:1px solid var(--line);background:var(--card);color:var(--ink)}
.dhint{margin:6px 2px 0}.tcard.dfoods .tact,.tcard.dfoods .alt{display:none}.dtx[data-dopen]{cursor:pointer}.dnqbtns{display:flex;flex-wrap:wrap;gap:8px}.dnqbox .sheet{margin-bottom:10px}.dnqbox .checks{list-style:none;padding:0;margin:6px 0 0}.dnqbox .checks li{padding:6px 0}
`;document.head.appendChild(st);
})();
(function(){const st=document.createElement("style");st.textContent=`.dshow{display:block;margin:10px auto 0;background:none;border:0;color:var(--muted);font-weight:600;font-size:.85rem;text-decoration:underline;text-underline-offset:3px;cursor:pointer}.dfin{margin-top:8px}.dall{margin:4px 2px}`;document.head.appendChild(st)})();
