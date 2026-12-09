/* ===== v2.46: badges, points and circles (family + friends) =====
   Each person's app works out their own badges from their records and saves a small public summary (rec.pub):
   first name, points, level, workouts this week, week streak, total workouts, badges with dates. Nothing else is shared:
   no weights, body scans, food or notes. The backend's circle() returns the summaries of family and accepted friends.
   The leaderboard ranks effort (workouts this week, streak, badges, points), not strength, so a teenager and a 46-year-old
   compete on equal terms. No body weight or body fat badges, on purpose. */
(function(){
const e_=s=>esc(s==null?"":String(s));const T=()=>window.F2C_T;
const BADGES=[
 ["first","🎯","First workout","Finish your first workout"],
 ["w5","💪","5 workouts","Finish 5 workouts"],["w10","💪","10 workouts","Finish 10 workouts"],["w25","🏅","25 workouts","Finish 25 workouts"],["w50","🏆","50 workouts","Finish 50 workouts"],["w100","👑","100 workouts","Finish 100 workouts"],
 ["str2","🔥","2-week streak","3+ workouts a week, 2 weeks in a row"],["str4","🔥","4-week streak","3+ workouts a week, 4 weeks in a row"],["str8","🔥","8-week streak","3+ workouts a week, 8 weeks in a row"],["str12","☄️","12-week streak","3+ workouts a week, 12 weeks in a row"],
 ["full","✅","Full week","Every planned training day done in one week"],
 ["pr1","⭐","First personal best","Beat your best weight on any exercise"],["pr10","🌟","10 personal bests","10 personal bests"],["pr25","💫","25 personal bests","25 personal bests"],
 ["early","🌅","Early bird","5 workouts started before 9 AM"],
 ["kot10","🦵","Warm-up pro","Do your Knees Over Toes warm-up 10 times"],
 ["row100","🚣","100 rowing minutes","Row 100 minutes in total"],["row500","🚣","500 rowing minutes","Row 500 minutes in total"],
 ["v10k","🏋️","10K session","Move 10,000 lb in one workout"],["v100k","💯","100K club","Move 100,000 lb in total"],
 ["track1","🏃","First track session","Log a session in the track app"],["track10","🏃","10 track sessions","Log 10 track sessions"],
 ["effort10","🎚️","Honest effort","Rate your effort after 10 workouts"]
];
window.F2C_BADGES=BADGES;
const num=v=>{const x=parseFloat(v);return isFinite(x)?x:0};
const ymd=t=>{const d=new Date(t);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
function mondayOf(t){const d=new Date(t);d.setHours(12,0,0,0);d.setDate(d.getDate()-((d.getDay()+6)%7));return ymd(d)}
function keyDate(r,k){try{const m=k.match(/^w(\d+)\|(\w{3})/);if(!m)return null;const t=T();const d=new Date(t.weekDate(+m[1]));d.setDate(d.getDate()+t.DAYS7.indexOf(m[2]));return d.getTime()}catch(e){return null}}
/* everything below reads only this record */
window.F2C_stats=function(r){
 const out={workouts:0,prs:0,early:0,kot:0,row:0,lbTotal:0,bestSession:0,track:0,rated:0,weeks:{},full:false,got:{}};
 const W=r.wk||{},sess=Object.entries(W).filter(([k,s])=>s&&(s.end||s.src==="track")).map(([k,s])=>({k,s,t:s.start||s.end||keyDate(r,k)||0})).sort((a,b)=>a.t-b.t);
 const mark=(id,t)=>{if(!out.got[id])out.got[id]=ymd(t||Date.now())};
 sess.forEach((x,i)=>{const n=i+1,t=x.t;out.workouts=n;
  [[1,"first"],[5,"w5"],[10,"w10"],[25,"w25"],[50,"w50"],[100,"w100"]].forEach(([c,id])=>{if(n===c)mark(id,t)});
  if(x.s.src==="track"){out.track++;if(out.track===1)mark("track1",t);if(out.track===10)mark("track10",t)}
  if(x.s.start&&new Date(x.s.start).getHours()<9){out.early++;if(out.early===5)mark("early",t)}
  if(x.s.rpe){out.rated++;if(out.rated===10)mark("effort10",t)}
  const lb=num(x.s.lb);out.lbTotal+=lb;if(lb>=10000)mark("v10k",t);if(out.lbTotal>=100000)mark("v100k",t);
  const wk=mondayOf(t);out.weeks[wk]=(out.weeks[wk]||0)+1});
 /* week streak: consecutive weeks with 3+ workouts, ending this week (this week counts once it has 3) or last week */
 const wkKeys=Object.keys(out.weeks).sort();let bestRun=0,run=0,prev=null;
 wkKeys.forEach(w=>{if(out.weeks[w]>=3){const gap=prev?Math.round((new Date(w)-new Date(prev))/6048e5):1;run=gap===1?run+1:1;prev=w;
  [[2,"str2"],[4,"str4"],[8,"str8"],[12,"str12"]].forEach(([c,id])=>{if(run===c)mark(id,new Date(w+"T12:00:00").getTime()+6*864e5)});bestRun=Math.max(bestRun,run)}else{run=0;prev=null}});
 const thisWk=mondayOf(Date.now()),lastWk=mondayOf(Date.now()-7*864e5);
 let streak=0;{let w=(out.weeks[thisWk]||0)>=3?thisWk:lastWk;while((out.weeks[w]||0)>=3){streak++;w=mondayOf(new Date(w+"T12:00:00").getTime()-7*864e5)}}
 out.streak=streak;out.wkN=out.weeks[thisWk]||0;
 /* full week: every planned training day of a plan week finished */
 try{const days=((r.plan||{}).days||[]).filter(d=>(d.exercises||[]).length).map(d=>String(d.day).slice(0,3));const byW={};
  Object.entries(W).forEach(([k,s])=>{const m=k.match(/^w(\d+)\|(\w{3})/);if(m&&s&&(s.end||s.src==="track"))(byW[m[1]]=byW[m[1]]||new Set()).add(m[2])});
  Object.entries(byW).forEach(([w,set])=>{if(days.length&&days.every(d=>set.has(d))){const t=keyDate(r,`w${w}|${days[days.length-1]}`);mark("full",t)}})}catch(e){}
 /* log: personal bests (a new heaviest weight on an exercise after its first session), KOT days, rowing minutes */
 const L=r.log||{},rows=Object.entries(L).filter(([k,v])=>v&&v.done).map(([k,v])=>{const p=k.split("|");return {k,v,wk:+String(p[0]).slice(1),day:p[1],sl:p[2],t:keyDate(r,k)||0}}).sort((a,b)=>a.t-b.t);
 const best={},kotDays=new Set();
 rows.forEach(x=>{const w=num(x.v.wt);
  if(/kot/.test(x.sl))kotDays.add(x.wk+"|"+x.day);
  if(/row/.test(x.sl)&&!/(cable|dumbbell|barbell|seated|chest|t-bar|upright|inverted|bent)/.test(x.sl)){out.row+=num(x.v.min);if(out.row>=100)mark("row100",x.t);if(out.row>=500)mark("row500",x.t)}
  if(w>0&&!/kot/.test(x.sl)){const b=best[x.sl];if(b&&b.day!==x.wk+"|"+x.day&&w>b.w){out.prs++;if(out.prs===1)mark("pr1",x.t);if(out.prs===10)mark("pr10",x.t);if(out.prs===25)mark("pr25",x.t)}
   if(!b||w>b.w)best[x.sl]={w,day:x.wk+"|"+x.day}}});
 out.kot=kotDays.size;if(out.kot>=10)mark("kot10",Date.now());
 const nb=Object.keys(out.got).length;out.pts=out.workouts*10+out.prs*5+nb*25;out.lvl=Math.floor(out.pts/250)+1;
 return out};
function pubOf(r){const s=window.F2C_stats(r),a=r.a||{};
 return {name:String(a.name||"").split(" ")[0]||"Athlete",pts:s.pts,lvl:s.lvl,wkN:s.wkN,streak:s.streak,total:s.workouts,
  badges:BADGES.filter(b=>s.got[b[0]]).map(b=>({id:b[0],d:s.got[b[0]]}))}}
window.F2C_pubOf=pubOf;
/* keep this person's summary current; returns badges that are new since the last save */
window.F2C_badgeSync=function(){try{const t=T(),r=t.rec();if(!r||r.familyChild)return [];const p=pubOf(r),old=r.pub||{};
 const was=new Set((old.badges||[]).map(b=>b.id)),fresh=p.badges.filter(b=>!was.has(b.id));
 const same=JSON.stringify(Object.assign({},old,{up:0}))===JSON.stringify(Object.assign({},p,{up:0}));
 if(!same){r.pub=Object.assign(p,{up:Date.now()});t.touch()}
 return old.badges?fresh:[]}catch(e){console.warn("[F2C] badges",e);return []}};
/* ---- circle (family + friends) from the server, cached 10 minutes ---- */
let CIRC=null,CIRCT=0;
async function circle(force){if(!force&&CIRC&&Date.now()-CIRCT<6e5)return CIRC;if(typeof TOKEN==="undefined"||!TOKEN||typeof gs!=="function")return null;
 try{CIRC=await gs("circle",TOKEN);CIRCT=Date.now()}catch(e){console.warn("[F2C] circle",e)}return CIRC}
function board(people,rel,meId){const list=people.filter(p=>p.rel===rel||p.rel==="me").map(p=>Object.assign({},p,{me:p.id===meId}));
 /* use this device's fresh numbers for the people it holds */
 list.forEach(p=>{try{const a=(typeof athletes!=="undefined"&&athletes?(Array.isArray(athletes)?athletes:Object.values(athletes)):[]).find(x=>x&&x.id===p.id);if(a&&!a.familyChild)p.pub=pubOf(a)}catch(e){}});
 return list.sort((a,b)=>((b.pub||{}).wkN||0)-((a.pub||{}).wkN||0)||((b.pub||{}).streak||0)-((a.pub||{}).streak||0)||((b.pub||{}).pts||0)-((a.pub||{}).pts||0))}
function rowsHtml(list){if(list.length<2)return "";return list.map((p,i)=>{const u=p.pub||{},nb=(u.badges||[]).length;
 return `<div class="bgrow${p.me?" me":""}"><span class="bgrk">${i+1}</span><b>${e_(p.name)}${p.me?" (you)":""}</b><span class="bgst">${u.wkN||0} this week · 🔥${u.streak||0} · 🏅${nb} · ${u.pts||0} pts</span></div>`}).join("")}
/* ---- Today card ---- */
const prevX=window.F2C_todayExtras;
window.F2C_todayExtras=function(){let h=prevX?prevX():"";try{const r=T().rec();if(!r||!r.plan)return h;
 const fresh=window.F2C_badgeSync(),s=window.F2C_stats(r),p=pubOf(r),last=p.badges.slice().sort((a,b)=>a.d<b.d?1:-1)[0],lb=last&&BADGES.find(b=>b[0]===last.id);
 const fam=CIRC?board(CIRC.people||[],"family",r.id):[];
 h+=`<div class="sheet bgcard"><span class="label">🏅 Badges · Level ${p.lvl}</span>
  <div class="bgtop"><span><b>${p.pts}</b> pts · ${p.badges.length} of ${BADGES.length} badges · ${s.wkN} workout${s.wkN===1?"":"s"} this week${s.streak?` · 🔥 ${s.streak}-week streak`:""}</span></div>
  ${fresh.length?`<div class="bgnew">New: ${fresh.map(b=>{const x=BADGES.find(y=>y[0]===b.id);return x?x[1]+" "+e_(x[2]):""}).join(", ")}</div>`:lb?`<div class="small muted">Latest: ${lb[1]} ${e_(lb[2])}</div>`:""}
  ${fam.length>1?`<div class="bgmini">${fam.slice(0,4).map((q,i)=>`<span class="${q.me?"me":""}">${i+1}. ${e_(q.name)} ${(q.pub||{}).wkN||0}</span>`).join("")}</div><div class="small muted">Workouts this week in your family</div>`:""}
  <button type="button" class="btn small" data-bgopen>See badges, family and friends</button></div>`;
 if(!CIRC)circle().then(c=>{if(c&&document.querySelector(".bgcard")&&!document.querySelector(".bgmini")&&(c.people||[]).filter(x=>x.rel==="family"||x.rel==="me").length>1)(window.F2C_bgShow?F2C_bgShow("today"):T().ui.tab==="today"&&T().show("today"))})}catch(e){console.warn("[F2C] badge card",e)}return h};
/* ---- sheet ---- */
async function openSheet(tab){let o=document.getElementById("bgsheet");if(!o){o=document.createElement("div");o.id="bgsheet";document.body.appendChild(o)}
 o.classList.add("on");o.dataset.tab=tab||o.dataset.tab||"badges";draw(o);const c=await circle(true);if(o.classList.contains("on"))draw(o)}
function draw(o){const r=T().rec(),s=window.F2C_stats(r),tab=o.dataset.tab,c=CIRC||{people:[],requests:[],sent:[]};
 let body="";
 if(tab==="badges")body=`<div class="bggrid">${BADGES.slice().sort((a,b)=>(s.got[b[0]]?1:0)-(s.got[a[0]]?1:0)).map(b=>{const d=s.got[b[0]];return `<button type="button" class="bgb${d?" got":""}" data-bghow="${e_(b[2])}: ${e_(d?"earned "+d:b[3])}"><span class="bgi">${b[1]}</span><b>${e_(b[2])}</b></button>`}).join("")}</div>
  <p class="small muted">Tap a badge to see how to earn it.</p>
  <p class="small muted">Points: 10 per workout, 5 per personal best, 25 per badge. Every 250 points is a level.</p>`;
 else if(tab==="family"){const l=board(c.people||[],"family",r.id);body=l.length>1?`<div class="bglist">${rowsHtml(l)}</div><p class="small muted">Ranked by workouts this week, then streak, then points. Only names, badges and these numbers are shared.</p>`:`<p class="muted">No family linked yet. Link family in Settings › Family; then you'll see each other here.</p>`}
 else{const l=board(c.people||[],"friend",r.id);
  body=`${(c.requests||[]).length?`<div class="bgreq"><span class="label">Friend requests</span>${c.requests.map(q=>`<div class="bgrow"><b>${e_(q.name)}</b><span class="small muted">${e_(q.email)}</span><button type="button" class="btn small primary" data-bgacc="${e_(q.email)}">Accept</button><button type="button" class="linkbtn small" data-bgdec="${e_(q.email)}">No thanks</button></div>`).join("")}</div>`:""}
  ${l.length>1?`<div class="bglist">${rowsHtml(l)}</div>`:`<p class="muted">No friends yet. Add someone who uses Fit 2 Compete by their sign-in email; they accept on their side.</p>`}
  <div class="bgadd"><input type="email" id="bgemail" placeholder="Friend's sign-in email" autocomplete="off"><button type="button" class="btn small" data-bgadd>Add friend</button></div>
  ${(c.sent||[]).length?`<p class="small muted">Waiting on: ${c.sent.map(q=>e_(q.name)).join(", ")}</p>`:""}
  ${l.filter(p=>!p.me).length?`<details class="small"><summary>Remove a friend</summary>${l.filter(p=>!p.me).map(p=>`<button type="button" class="linkbtn small" data-bgrm="${e_(p.id)}">${e_(p.name)}</button>`).join(" ")}</details>`:""}
  <p class="small muted">Friends see your first name, badges, points, streak and workouts this week. Nothing else.</p>`}
 o.innerHTML=`<div class="bgbox" role="dialog" aria-label="Badges"><div class="bghead"><b>🏅 Level ${s.lvl} · ${s.pts} pts</b><button type="button" class="linkbtn" data-bgclose>Close</button></div>
  <div class="bgtabs">${[["badges","My badges"],["family","Family"],["friends","Friends"]].map(([k,l])=>`<button type="button" data-bgtab="${k}" class="${tab===k?"on":""}">${l}${k==="friends"&&(c.requests||[]).length?` (${c.requests.length})`:""}</button>`).join("")}</div>${body}</div>`}
document.addEventListener("click",async e=>{const t=e.target.closest&&e.target.closest("[data-bgopen],[data-bgclose],[data-bgtab],[data-bgadd],[data-bgacc],[data-bgdec],[data-bgrm],[data-bghow]");const o=document.getElementById("bgsheet");
 if(!t){if(o&&e.target===o)o.classList.remove("on");return}
 if(t.dataset.bgopen!=null){openSheet();return}
 if(t.dataset.bgclose!=null){o.classList.remove("on");return}
 if(t.dataset.bgtab){o.dataset.tab=t.dataset.bgtab;draw(o);return}
 const toast=m=>{let el=document.getElementById("wktoast");if(!el){el=document.createElement("div");el.id="wktoast";document.body.appendChild(el)}el.textContent=m;el.classList.add("on");clearTimeout(el._t);el._t=setTimeout(()=>el.classList.remove("on"),2600)};
 if(t.dataset.bghow){toast(t.dataset.bghow);return}
 try{
  if(t.dataset.bgadd!=null){const v=(document.getElementById("bgemail")||{}).value||"";if(!v.trim())return;t.disabled=true;const res=await gs("friendInvite",TOKEN,v.trim());toast(res.accepted?"You're now friends.":res.already?"Already connected or waiting.":"Request sent. They'll see it in their app.");await circle(true);draw(o);return}
  if(t.dataset.bgacc){await gs("friendRespond",TOKEN,t.dataset.bgacc,true);toast("Friend added.");await circle(true);draw(o);return}
  if(t.dataset.bgdec){await gs("friendRespond",TOKEN,t.dataset.bgdec,false);await circle(true);draw(o);return}
  if(t.dataset.bgrm){const p=(CIRC.people||[]).find(x=>x.id===t.dataset.bgrm);if(!p||!confirm(`Remove ${p.name} as a friend?`))return;await gs("friendRemove",TOKEN,p.email||"");await circle(true);draw(o);return}
 }catch(err){toast((err&&err.message)||"That didn't work. Try again.");t.disabled=false}});
window.F2C_openBadges=openSheet;
const css=document.createElement("style");css.textContent=`
.bgcard .bgtop{margin:4px 0}.bgnew{color:#f59e0b;font-weight:700;margin:2px 0}.bgmini{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 2px}.bgmini span{background:rgba(148,163,184,.14);border-radius:999px;padding:2px 9px;font-size:.82rem}.bgmini span.me{background:rgba(34,211,238,.22);font-weight:700}
.bgcard .btn{margin-top:6px}
#bgsheet{position:fixed;inset:0;background:rgba(2,6,23,.6);display:none;align-items:flex-end;justify-content:center;z-index:1150}#bgsheet.on{display:flex}
.bgbox{background:var(--card,#16213a);color:var(--ink,#fff);width:min(600px,100%);max-height:90vh;overflow:auto;border-radius:18px 18px 0 0;padding:14px 14px calc(16px + env(safe-area-inset-bottom));display:grid;gap:10px}
.bghead{display:flex;justify-content:space-between;align-items:center}.bgtabs{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.bgtabs button{border:1px solid var(--line);background:transparent;color:inherit;border-radius:10px;padding:8px 4px;font-weight:700}.bgtabs button.on{background:var(--accent,#22d3ee);color:#0b1220;border-color:transparent}
.bggrid{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.bgb{border:1px solid var(--line);border-radius:12px;padding:6px 4px;display:grid;gap:2px;text-align:center;opacity:.45;filter:grayscale(1);background:transparent;color:inherit;font:inherit}.bgb.got{opacity:1;filter:none;border-color:rgba(251,191,36,.6);background:rgba(251,191,36,.08)}.bgi{font-size:1.4rem}.bgb b{font-size:.7rem;line-height:1.15}
.bglist{display:grid;gap:4px}.bgrow{display:grid;grid-template-columns:auto 1fr;gap:2px 10px;align-items:center;padding:8px;border-radius:10px;background:rgba(148,163,184,.08)}.bgrow.me{background:rgba(34,211,238,.14)}.bgrk{grid-row:span 2;font-weight:800;font-size:1.1rem;width:22px;text-align:center}.bgst{font-size:.8rem;color:var(--muted)}
.bgreq .bgrow{grid-template-columns:1fr auto auto}.bgadd{display:flex;gap:6px}.bgadd input{flex:1;min-width:0}`;document.head.appendChild(css);
})();
