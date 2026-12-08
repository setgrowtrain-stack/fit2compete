/* ===== v2.37: faster sessions (ideas from JEFIT) =====
   1. One-tap sets: checking a set off with the weight or reps box left blank saves last time's number
      (the grey placeholder). Placeholders that aren't numbers (BW, lb, reps) are left alone, so blank still means bodyweight.
   2. Summary when you tap Done: time, sets, pounds moved, new personal bests, muscles worked, and a 1 to 10
      effort rating (session RPE, Foster et al. 2001). Ratings feed Adapt: two or more recent sessions averaging 9+
      hold the weekly set increase (Helms et al. 2016).
   3. Spoken rest countdown: "10 seconds" and "Go" (Web Speech). Toggle with the speaker button on the rest timer. */
(function(){
const e_=s=>esc(s==null?"":String(s));const T=()=>window.F2C_T;
/* ---- 1. one-tap sets ---- */
const FILL=["wt","reps","min","trips","ft","strokes"];
document.addEventListener("change",e=>{const b=e.target;if(!b||b.dataset==null||b.dataset.f!=="done"||!b.checked||!b.dataset.k)return;
 const k=b.dataset.k;let n=0;
 document.querySelectorAll(`[data-k="${CSS.escape(k)}"]`).forEach(inp=>{if(inp===b||inp.tagName!=="INPUT"||inp.type==="checkbox"||!FILL.includes(inp.dataset.f))return;
  const ph=String(inp.placeholder||"").trim();if(inp.value.trim()||!/^\d+(\.\d+)?$/.test(ph))return;inp.value=ph;inp.classList.add("autofill");n++;inp.dispatchEvent(new Event("input",{bubbles:true}))});
 if(n)setTimeout(()=>document.querySelectorAll(".autofill").forEach(x=>x.classList.remove("autofill")),1200)},false);
/* ---- 3. voice ---- */
window.F2C_voiceOn=()=>{try{return !T().rec().voiceOff}catch(e){return true}};
window.F2C_say=t=>{try{if(!window.F2C_voiceOn()||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.rate=1.05;u.volume=1;speechSynthesis.speak(u)}catch(e){}};
window.F2C_voiceToggle=()=>{const r=T().rec();if(r.voiceOff)delete r.voiceOff;else r.voiceOff=1;T().touch();if(!r.voiceOff)window.F2C_say("Voice on")};
/* ---- 2. summary ---- */
const num=v=>{const x=parseFloat(v);return isFinite(x)?x:null};
function nameOf(key,v){const ki=(window.F2C_KI||{})[key];return (v&&v.mv)||(ki&&ki.ex)||key.split("|")[2]}
window.F2C_wkSummary=function(k){try{const t=T(),r=t.rec(),s=(r.wk||{})[k];if(!s)return;const L=t.LOG(),pre=k+"|";
 const mine=Object.keys(L).filter(x=>x.startsWith(pre)&&L[x].done&&!/\|w\d+$/.test(x));
 /* personal bests: heaviest weight (more reps at the same weight also counts) vs every earlier day */
 const best={},prev={};
 mine.forEach(x=>{const v=L[x],w=num(v.wt);if(w==null||w<=0)return;const nm=nameOf(x,v),sl=t.slug(nm),rp=num(v.reps)||0;const b=best[sl];if(!b||w>b.w||(w===b.w&&rp>b.r))best[sl]={w,r:rp,nm}});
 Object.keys(L).forEach(x=>{if(x.startsWith(pre)||!L[x].done)return;const v=L[x],w=num(v.wt);if(w==null||w<=0)return;const sl=t.slug(nameOf(x,v));if(!best[sl])return;const rp=num(v.reps)||0,p=prev[sl];if(!p||w>p.w||(w===p.w&&rp>p.r))prev[sl]={w,r:rp}});
 const prs=Object.keys(best).filter(sl=>prev[sl]&&(best[sl].w>prev[sl].w||(best[sl].w===prev[sl].w&&best[sl].r>prev[sl].r))).map(sl=>({nm:best[sl].nm,b:best[sl],p:prev[sl]}));
 s.prs=prs.length;
 /* muscles: sets weighted by how much each move works the muscle */
 const mus={};if(window.F2C_musclesOf)mine.forEach(x=>{const m=F2C_musclesOf(nameOf(x,L[x]))||{};Object.keys(m).forEach(q=>mus[q]=(mus[q]||0)+m[q])});
 const top=Object.entries(mus).filter(([,v])=>v>=1).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([q,v])=>`${q} ${Math.round(v)}`);
 const mm=x=>{x=Math.round(x||0);const h=Math.floor(x/3600),m=Math.floor(x%3600/60),sec=x%60;return h?`${h}:${String(m).padStart(2,"0")}:${String(sec).padStart(2,"0")}`:`${m}:${String(sec).padStart(2,"0")}`};
 const pretty=n=>String(n).replace(/-/g," ").replace(/^\w/,c=>c.toUpperCase());
 let o=document.getElementById("wksum");if(!o){o=document.createElement("div");o.id="wksum";document.body.appendChild(o)}
 o.innerHTML=`<div class="wsbox" role="dialog" aria-label="Workout summary"><b class="wst">Workout done</b>
  <div class="wsgrid"><div><span>Time</span><b>${mm(s.sec)}</b></div><div><span>Sets</span><b>${s.sets||0}</b></div><div><span>Pounds moved</span><b>${(s.lb||0).toLocaleString("en-US")}</b></div>${s.avgRest?`<div><span>Avg rest</span><b>${mm(s.avgRest)}</b></div>`:""}</div>
  ${prs.length?`<div class="wspr"><span class="label">New personal best${prs.length>1?"s":""}</span>${prs.map(p=>`<div>🏆 <b>${e_(pretty(p.nm))}</b> ${p.b.w} lb × ${p.b.r||"?"} <span class="muted small">(was ${p.p.w} × ${p.p.r||"?"})</span></div>`).join("")}</div>`:""}
  ${(()=>{const nb=window.F2C_badgeSync?F2C_badgeSync():[];return nb.length?`<div class="wspr"><span class="label">New badge${nb.length>1?"s":""}</span>${nb.map(b=>{const x=(window.F2C_BADGES||[]).find(y=>y[0]===b.id);return x?`<div>${x[1]} <b>${e_(x[2])}</b></div>`:""}).join("")}</div>`:""})()}
  ${top.length?`<div class="small"><span class="label">Muscles worked (sets)</span> ${e_(top.join(" · "))}</div>`:""}
  <div class="wsrpe"><span class="label">How hard was it? 1 = easy, 10 = everything you had</span><div class="wsbtns">${[1,2,3,4,5,6,7,8,9,10].map(n=>`<button type="button" data-rpe="${n}" class="${s.rpe===n?"on":""}">${n}</button>`).join("")}</div></div>
  <button type="button" class="btn primary" data-wsclose>Close</button></div>`;
 o.dataset.k=k;o.classList.add("on");T().touch()}catch(e){console.warn("[F2C] summary",e)}};
document.addEventListener("click",e=>{const o=document.getElementById("wksum");if(!o||!o.classList.contains("on"))return;
 const b=e.target.closest&&e.target.closest("[data-rpe]");if(b){const s=(T().rec().wk||{})[o.dataset.k];if(s){s.rpe=+b.dataset.rpe;T().touch()}o.querySelectorAll("[data-rpe]").forEach(x=>x.classList.toggle("on",x===b));return}
 if(e.target.closest("[data-wsclose]")||e.target===o)o.classList.remove("on")});
const css=document.createElement("style");css.textContent=`
input.autofill{background:rgba(34,211,238,.18)!important;transition:background .6s}
#wksum{position:fixed;inset:0;background:rgba(2,6,23,.6);display:none;align-items:flex-end;justify-content:center;z-index:1200}#wksum.on{display:flex}
.wsbox{background:var(--card,#16213a);color:var(--ink,#fff);width:min(560px,100%);border-radius:18px 18px 0 0;padding:16px 16px calc(16px + env(safe-area-inset-bottom));display:grid;gap:12px;max-height:92vh;overflow:auto}
.wst{font-size:1.2rem}.wsgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(70px,1fr));gap:6px}.wsgrid div{display:grid;gap:2px;text-align:center;background:rgba(148,163,184,.1);border-radius:10px;padding:8px 4px}.wsgrid span{font-size:.7rem;color:var(--muted)}.wsgrid b{font-size:1.05rem;font-variant-numeric:tabular-nums}
.wspr{display:grid;gap:4px}.wsbtns{display:grid;grid-template-columns:repeat(10,1fr);gap:4px;margin-top:6px}.wsbtns button{height:40px;border-radius:10px;border:1px solid var(--line);background:transparent;color:inherit;font-weight:700}.wsbtns button.on{background:var(--accent,#22d3ee);color:#0b1220;border-color:transparent}
.wkbar2 .rest button[data-r="voice"]{min-width:34px}`;document.head.appendChild(css);
})();
