/* ===== v2.47: "Did you already do a separate workout?" (gym class, club practice, a game, anything outside the plan) =====
   Today card asks once a day. Yes opens a short form: what you did, minutes, how hard (1 to 10), and whether it
   replaces today's planned workout or was extra. It is saved in rec.other[] and as a session in rec.wk so it counts
   for streaks, badges and the family board:
   - replaces: rec.wk["w{n}|{Day}"] = {src:"other", ...}; the Workouts page shows it in place of the plan (track.js style).
   - extra:    rec.wk["w{n}|{Day}|x{i}"] = {src:"other", extra:true, ...}; today's plan stays as is. */
(function(){
const e_=s=>esc(s==null?"":String(s));const T=()=>window.F2C_T;
const ymd=t=>{const d=new Date(t);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const dayKey=()=>{const t=T();return {w:t.currentWeek(),day:["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][new Date().getDay()]}};
let FORM=null;
function todayOthers(r){const d=ymd(Date.now());return (r.other||[]).filter(o=>o.d===d)}
function card(){const r=T().rec();if(!r||r.familyChild)return "";const d=ymd(Date.now()),mine=todayOthers(r);
 if(FORM)return `<div class="sheet otcard"><span class="label">Separate workout</span>
  <textarea id="otwhat" rows="2" placeholder="What did you do? e.g. gym class: basketball, push-ups and sit-ups">${e_(FORM.what||"")}</textarea>
  <div class="otrow"><label>Minutes <input id="otmin" type="number" inputmode="numeric" min="1" max="600" value="${e_(FORM.min||"")}" placeholder="45"></label></div>
  <div class="otrow"><span class="small muted">How hard? 1 = easy, 10 = everything you had</span><div class="otrpe">${[1,2,3,4,5,6,7,8,9,10].map(n=>`<button type="button" data-otrpe="${n}" class="${FORM.rpe===n?"on":""}">${n}</button>`).join("")}</div></div>
  <div class="otrow otrep"><button type="button" data-otrep="1" class="${FORM.replace===true?"on":""}">It replaces today's planned workout</button><button type="button" data-otrep="0" class="${FORM.replace===false?"on":""}">It was extra; I'll still do today's plan</button></div>
  <div class="otrow"><button type="button" class="btn primary" data-otsave>Save</button><button type="button" class="linkbtn small" data-otcancel>Cancel</button></div></div>`;
 if(mine.length)return `<div class="sheet otcard done"><span class="label">Separate workout logged</span>${mine.map(o=>`<div class="otdone"><b>${e_(o.what)}</b><span class="small muted">${o.min} min · effort ${o.rpe}/10 · ${o.replace?"replaced today's plan":"extra"}</span><button type="button" class="linkbtn small" data-otdel="${e_(o.id)}">Remove</button></div>`).join("")}<button type="button" class="linkbtn small" data-otyes>Log another</button></div>`;
 if((r.otherNo||{})[d])return "";
 return `<div class="sheet otcard"><b>Did you already do a separate workout?</b><span class="small muted">Gym class, a club practice, a game, anything outside your plan.</span><div class="otrow"><button type="button" class="btn primary" data-otyes>Yes</button><button type="button" class="btn" data-otno>No</button></div></div>`}
const prev=window.F2C_todayExtras;
/* the question goes at the top of Today */
window.F2C_todayExtras=function(){const h=prev?prev():"";let c="";try{c=card()}catch(e){console.warn("[F2C] other",e)}return c+h};
function rerender(){const y=scrollY;T().show("today");requestAnimationFrame(()=>scrollTo(0,y))}
function save(){const r=T().rec(),what=String((document.getElementById("otwhat")||{}).value||"").trim(),min=parseInt((document.getElementById("otmin")||{}).value,10);
 if(!what){alert("Type what you did.");return}if(!(min>0)){alert("Enter how many minutes.");return}if(!FORM.rpe){alert("Tap how hard it was, 1 to 10.");return}if(FORM.replace==null){alert("Tap whether it replaces today's plan or was extra.");return}
 const {w,day}=dayKey(),now=Date.now(),id="o"+now.toString(36),r_wk=(r.wk=r.wk||{});
 let key=`w${w}|${day}`;
 if(!FORM.replace||(r_wk[key]&&(r_wk[key].end||!r_wk[key].src))){let i=1;while(r_wk[`${key}|x${i}`])i++;key=`${key}|x${i}`}
 r_wk[key]={src:"other",extra:!FORM.replace,title:what,start:now-min*6e4,end:now,sec:min*60,rpe:FORM.rpe,sets:0,lb:0,oid:id};
 (r.other=r.other||[]).push({id,d:ymd(now),what,min,rpe:FORM.rpe,replace:!!FORM.replace,key});
 FORM=null;T().touch();window.F2C_badgeSync&&F2C_badgeSync();rerender()}
document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("[data-otyes],[data-otno],[data-otrpe],[data-otrep],[data-otsave],[data-otcancel],[data-otdel]");if(!t)return;
 const keep=()=>{if(!FORM)return;const a=document.getElementById("otwhat"),b=document.getElementById("otmin");if(a)FORM.what=a.value;if(b)FORM.min=b.value};
 if(t.dataset.otyes!=null){FORM={replace:null};rerender();setTimeout(()=>{const a=document.getElementById("otwhat");a&&a.focus()},50);return}
 if(t.dataset.otno!=null){const r=T().rec();(r.otherNo=r.otherNo||{})[ymd(Date.now())]=1;T().touch();rerender();return}
 if(t.dataset.otrpe){keep();FORM.rpe=+t.dataset.otrpe;rerender();return}
 if(t.dataset.otrep){keep();FORM.replace=t.dataset.otrep==="1";rerender();return}
 if(t.dataset.otsave!=null){keep();save();return}
 if(t.dataset.otcancel!=null){FORM=null;rerender();return}
 if(t.dataset.otdel){const r=T().rec(),o=(r.other||[]).find(x=>x.id===t.dataset.otdel);if(!o||!confirm(`Remove "${o.what}"?`))return;
  if(o.key&&r.wk&&r.wk[o.key]&&r.wk[o.key].oid===o.id)delete r.wk[o.key];r.other=r.other.filter(x=>x.id!==o.id);T().touch();window.F2C_badgeSync&&F2C_badgeSync();rerender()}});
/* Workouts page: a day replaced by an outside workout shows it in place of the plan */
window.F2C_otherFor=function(w,day){try{const s=(T().rec().wk||{})[`w${w}|${day}`];return s&&s.src==="other"&&!s.extra?s:null}catch(e){return null}};
const css=document.createElement("style");css.textContent=`
.otcard{display:grid;gap:8px;border:1px solid rgba(34,211,238,.45)}.otcard textarea{width:100%;min-height:56px;font:inherit}.otrow{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.otrow label{display:flex;gap:8px;align-items:center}.otrow input{width:90px}
.otrpe{display:grid;grid-template-columns:repeat(10,1fr);gap:4px;width:100%}.otrpe button,.otrep button{border:1px solid var(--line);background:transparent;color:inherit;border-radius:10px;font-weight:700;padding:8px 4px}.otrpe button.on,.otrep button.on{background:var(--accent,#22d3ee);color:#0b1220;border-color:transparent}
.otrep{display:grid;grid-template-columns:1fr 1fr}.otrep button{font-weight:600;font-size:.85rem}
.otcard.done{border-color:rgba(34,197,94,.45)}.otdone{display:grid;gap:2px}`;document.head.appendChild(css);
})();
