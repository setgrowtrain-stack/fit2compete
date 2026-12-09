/* ===== v2.36: sessions done in the Fit 2 Compete Track Training app =====
   The backend (2.12.0) returns X().track: [{id,d,title,g,present,items:[{n,reps,t,r,v,done,note}]}] for the athlete.
   On a plan day that has a track session, that session replaces the plan: the planned exercises fold away
   (one tap shows them), the day counts as trained, and its time comes from WHOOP when a workout matches. */
(function(){
const e_=s=>esc(s==null?"":String(s));
function dstr(w,day){const d=new Date(F2C_T.weekDate(w));d.setDate(d.getDate()+F2C_T.DAYS7.indexOf(day));return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
window.F2C_trackFor=function(w,day){try{const T=((window.F2C_X||{}).track)||[];if(!T.length)return null;const ds=dstr(w,day);return T.filter(x=>x.d===ds).pop()||null}catch(e){return null}};
function whoopMatch(ds){try{const W=((window.F2C_X||{}).whoop||{}).workouts||[];return W.filter(x=>x.d===ds&&/track|run|sprint|field/i.test(x.sp||"")).pop()||null}catch(e){return null}}
function bank(k,ts,ds){try{const r=F2C_T.rec();r.wk=r.wk||{};const s=r.wk[k],W=whoopMatch(ds);
 if(s&&!s.end)return; /* a workout running in this app wins */
 if(s&&s.src!=="track")return; /* already trained here this day: keep that record */
 if(s&&s.src==="track"&&(s.sec||!W))return; /* already banked */
 const sec=W?Math.round((new Date(W.e)-new Date(W.s))/1000):0;
 r.wk[k]=Object.assign({},s||{},{src:"track",title:ts.title,start:W?new Date(W.s).getTime():new Date(ds+"T16:00:00").getTime(),end:W?new Date(W.e).getTime():new Date(ds+"T18:00:00").getTime(),sec,sets:ts.items.filter(i=>i.v||i.done).length});F2C_T.touch()}catch(e){console.warn("[F2C] track bank",e)}}
window.F2C_trackDecorate=function(v,cards,w,day){v.querySelectorAll(".trkcard").forEach(x=>x.remove());v.classList.remove("trackday","trackshow");
 const ts=window.F2C_trackFor(w,day);
 /* v2.47: an outside workout (gym class, club practice...) that replaced the day */
 if(!ts&&cards&&cards[0]&&window.F2C_otherFor){const o=F2C_otherFor(w,day);if(o){const at=v.querySelector(".wdwhoop")||v.querySelector(".wherebox")||v.querySelector("[data-wkstart]")||v.querySelector(".wkdone")||cards[0];
  at.insertAdjacentHTML("beforebegin",`<div class="trkcard"><span class="label">Done outside the app · replaces today's plan</span><b class="trkt">${e_(o.title)}</b><div class="small muted">${Math.round((o.sec||0)/60)} min · effort ${o.rpe||"?"}/10</div><button type="button" class="linkbtn small" data-trkplan>Show the plan that was here</button></div>`);v.classList.add("trackday");return}}
 if(!ts||!cards||!cards[0])return;const k=`w${w}|${day}`,ds=dstr(w,day);bank(k,ts,ds);
 const got=ts.items.filter(i=>i.v),rest=ts.items.filter(i=>!i.v);
 const unit=v0=>/^\d+(\.\d+)?$/.test(String(v0).trim())?" s":"";
 const h=`<div class="trkcard"><span class="label">Done in the track app · replaces today's plan</span><b class="trkt">${e_(ts.title)}</b>
  ${got.length?`<div class="trkres">${got.map(i=>`<div><span>${e_(i.n.replace(/\s*\(\d+:\d+ to \d+:\d+\)/,""))}</span><b>${e_(i.v)}${unit(i.v)}</b></div>`).join("")}</div>`:""}
  ${rest.length?`<details><summary class="small">Rest of the session (${rest.length})</summary><ul class="small">${rest.map(i=>`<li>${e_(i.n.replace(/\s*\(\d+:\d+ to \d+:\d+\)/,""))}${i.reps>1?` · ${e_(i.reps)} reps`:""}${i.t?` · ${e_(i.t)}`:""}</li>`).join("")}</ul></details>`:""}
  <button type="button" class="linkbtn small" data-trkplan>Show the plan that was here</button></div>`;
 const at=v.querySelector(".wdwhoop")||v.querySelector(".wherebox")||v.querySelector("[data-wkstart]")||v.querySelector(".wkdone")||cards[0];at.insertAdjacentHTML("beforebegin",h);v.classList.add("trackday")};
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-trkplan]");if(!b)return;const v=document.getElementById("v-workouts");const on=v.classList.toggle("trackshow");b.textContent=on?"Hide the plan":"Show the plan that was here"});
const css=document.createElement("style");css.textContent=`
.trkcard{border:1px solid var(--accent,#22d3ee);border-radius:14px;padding:10px 12px;display:grid;gap:6px;background:rgba(34,211,238,.06)}.trkt{font-size:1.05rem}
.trkres{display:grid;gap:4px}.trkres div{display:flex;justify-content:space-between;gap:10px;border-bottom:1px solid var(--line);padding:3px 0}.trkres b{font-variant-numeric:tabular-nums}
.trkcard ul{margin:4px 0 0 18px;padding:0}.trkcard .linkbtn{justify-self:start}
#v-workouts.trackday:not(.trackshow) .excard,#v-workouts.trackday:not(.trackshow) .amban,#v-workouts.trackday:not(.trackshow) .wherebox,#v-workouts.trackday:not(.trackshow) [data-wkstart],#v-workouts.trackday:not(.trackshow) [data-wkstart]+p,#v-workouts.trackday:not(.trackshow) .wkdone,#v-workouts.trackday:not(.trackshow) .wknav,#v-workouts.trackday:not(.trackshow) .wkrows,#v-workouts.trackday:not(.trackshow) .wknhead{display:none}`;document.head.appendChild(css);
})();
