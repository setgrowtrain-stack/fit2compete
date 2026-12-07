/* ===== v2.8 workout flow: one exercise at a time once a workout starts, and supersets =====
   Supersets: r.ss = {"Mon": [["slug-a","slug-b"], ...]} (per weekday, every week). 2 = superset, 3 = tri-set, 4 = giant set.
   During a running workout (F2C_wkActive().k is this week and day) only the current step shows; a step is one exercise or one superset.
   Step index lives in the active-workout record (A.step); "See all" sets A.showAll. Inside a superset the rest after a set is 10 s
   until the last exercise of the group, then the normal rest. */
(function(){
const e_=s=>esc(s==null?"":String(s));
const R=()=>window.F2C_T&&F2C_T.rec&&F2C_T.rec();
const SL=s=>(window.F2C_T&&F2C_T.slug?F2C_T.slug(s):String(s||"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,40));
const SW=x=>x;
const NAMES={2:"Superset",3:"Tri-set",4:"Giant set"};
function groups(day){const r=R();return (r&&r.ss&&r.ss[day])||[]}
function setGroups(day,g){const r=R();if(!r)return;r.ss=r.ss||{};g=g.filter(x=>x.length>1);if(g.length)r.ss[day]=g;else delete r.ss[day];F2C_T.touch()}
function units(slugs,day){const G=groups(day),U=[];let i=0;
 while(i<slugs.length){const g=G.find(g=>g[0]===slugs[i]&&g.every((s,j)=>slugs[i+j]===s));if(g){U.push(g.map((_,j)=>i+j));i+=g.length}else{U.push([i]);i++}}
 return U}
function act(){try{return window.F2C_wkActive?F2C_wkActive():null}catch(e){return null}}
function redraw(){const y=window.scrollY;try{F2C_T.show("workouts")}catch(e){}window.scrollTo(0,y)}
window.F2C_wkDecorate=function(v,XS,w,day){const cards=[...v.querySelectorAll(":scope .excard")];if(!cards.length||cards.length!==XS.length)return;
 const slugs=cards.map((c,i)=>{const k=c.querySelector("[data-k]");const p=k&&k.dataset.k.split("|");return p&&p.length>=3?p[2]:SL(SW(XS[i]).name)}),U=units(slugs,day),r=R(),ro=!!(r&&r.readOnly);let gi=0;
 U.forEach(u=>{if(u.length<2)return;const L="ABCDEFGH"[gi++]||"",nm=NAMES[u.length];
  u.forEach((ix,j)=>{const c=cards[ix];c.classList.add("ssg");if(j>0)c.classList.add("ssnext");if(j<u.length-1)c.classList.add("ssprev");
   c.insertAdjacentHTML("afterbegin",`<div class="sstag"><span class="sschip">${L}${j+1}</span><div><b>${nm} ${L} · ${j+1} of ${u.length}</b><small>${j<u.length-1?`Do a set, then go straight to ${L}${j+2}`:`Then rest and start the next round at ${L}1`}</small></div>${j===0&&!ro?`<button type="button" class="linkbtn small" data-ssun="${ix}">Unlink</button>`:""}</div>`)})});
 if(!ro)cards.forEach((c,ix)=>{if(ix===cards.length-1)return;const a=U.find(u=>u.includes(ix)),b=U.find(u=>u.includes(ix+1));if(a===b||a[a.length-1]!==ix||a.length+b.length>4)return;
  c.insertAdjacentHTML("beforeend",`<button type="button" class="sslink" data-sslink="${ix}"><svg viewBox="0 0 24 24" class="wic"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>${a.length===1?"Superset":"Add to "+NAMES[a.length].toLowerCase()} with ${e_(SW(XS[ix+1]).name)}</button>`)});
 /* v2.41: a session started as the morning part runs only the morning moves; the main workout runs the rest first, then any morning moves not done yet */
 {const A0=act();const isAm=u=>u.every(ix=>window.F2C_amTag&&F2C_amTag(SW(XS[ix])));
  if(A0&&A0.k===`w${w}|${day}`){const rk=u=>window.F2C_amRank?F2C_amRank(SW(XS[u[0]])):0,am=U.filter(isAm).sort((a,b)=>rk(a)-rk(b)),rest=U.filter(u=>!isAm(u));
   const isPrep=u=>/shoulder prep/i.test((SW(XS[u[0]])||{}).name||""),prep=am.filter(isPrep),amOther=am.filter(u=>!isPrep(u));
   if(A0.mode==="am"&&am.length)U.splice(0,U.length,...am);else if(am.length&&rest.length){const kot=rest.some(u=>/knees over toes|\bkot\b/i.test((SW(XS[u[0]])||{}).name||""));U.splice(0,U.length,...(kot?[]:prep),...rest,...amOther)}}}
 v._ws={XS,slugs,U,w,day,cards};try{window.F2C_amDecorate&&F2C_amDecorate(v,XS,cards,w,day)}catch(e){console.warn("[F2C] am",e)}try{v.querySelectorAll(".wdwhoop").forEach(x=>x.remove());const wh=window.F2C_whoopDay&&F2C_whoopDay(w,day);if(wh&&cards[0])(v.querySelector(".amban")||cards[0]).insertAdjacentHTML("beforebegin",wh)}catch(e){}try{window.F2C_trackDecorate&&F2C_trackDecorate(v,cards,w,day)}catch(e){console.warn("[F2C] track",e)}focus(v)};
function focus(v){const S=v._ws;if(!S)return;const A=act(),mine=A&&A.k===`w${S.w}|${S.day}`,on=!!(mine&&!A.showAll);
 v.classList.toggle("wkfocus",on);v.querySelectorAll(".wkstep,.wknav").forEach(x=>x.remove());S.cards.forEach(c=>c.classList.remove("wkhide","wkcur"));
 if(!mine)return;const n=S.U.length;
 /* v2.33: a workout (or a later part of the day) opens on the first exercise not checked off yet, so morning work is skipped */
 if(on&&!A.sk){A.sk=1;let j=Math.max(0,A.step||0);while(j<n-1&&unitDone(S,S.U[j]))j++;A.step=j;window.F2C_wkSaveActive&&F2C_wkSaveActive()}
 const i=Math.max(0,Math.min(n-1,A.step||0)),u=S.U[i];
 /* v2.40: remember which exercise is on screen (the auto-pause waits longer during cardio) */
 {const cn=u.map(ix=>(S.XS[ix]||{}).name||"").join(" + ");if(A.cur!==cn){A.cur=cn;window.F2C_wkSaveActive&&F2C_wkSaveActive()}}
 const names=u.map(ix=>SW(S.XS[ix]).name),label=u.length>1?`${NAMES[u.length]}: ${names.join(" + ")}`:names[0];
 const top=`<div class="wkstep"><div class="wkstepTop"><b>${on?`Exercise ${i+1} of ${n}${(()=>{const c=u.length===1&&S.cards[u[0]].querySelectorAll(".warmrow").length;return c>1?` · Move ${Math.min(c,((A.subs||{})[i]||0)+1)} of ${c}`:""})()}`:"All exercises"}</b><button type="button" class="linkbtn small" data-wkall>${on?"See all":"One at a time"}</button></div>${on?`<div class="wkprog"><i style="width:${Math.round(i/n*100)}%"></i></div><span class="wksteplabel">${e_(label)}</span>`:""}</div>`;
 if(!on){S.cards[0].insertAdjacentHTML("beforebegin",top);return}
 S.cards.forEach((c,ix)=>c.classList.add(u.includes(ix)?"wkcur":"wkhide"));
 /* v2.32: a warm-up made of separate moves (KOT) shows one move per screen; Next walks through the moves, then the next exercise */
 v.querySelectorAll(".warmrow.wmhide").forEach(x=>x.classList.remove("wmhide"));
 const mv=u.length===1?[...S.cards[u[0]].querySelectorAll(".warmrow")]:[];let sub=0;
 if(mv.length>1){A.subs=A.subs||{};sub=Math.max(0,Math.min(mv.length-1,A.subs[i]||0));mv.forEach((m,j)=>{if(j!==sub)m.classList.add("wmhide")});}
 v._sub={i,sub,m:mv.length};
 /* v2.30.4: a new step opens at the top of the screen (the page header, week bar and day notes are hidden while a workout runs) */
 {const wb=document.getElementById("wkbar"),tb=document.getElementById("ptabs");const hb=(wb?wb.offsetHeight:0)+(tb&&getComputedStyle(tb).position==="fixed"?tb.offsetHeight:0);if(hb)document.documentElement.style.setProperty("--f2cbars",(hb+8)+"px")}
 if(v._lastStep!==A.k+"|"+i+"|"+sub){v._lastStep=A.k+"|"+i+"|"+sub;requestAnimationFrame(()=>window.scrollTo(0,0))}
 S.cards[u[0]].insertAdjacentHTML("beforebegin",top);
 const nx=i<n-1?SW(S.XS[S.U[i+1][0]]).name:"";
 S.cards[u[u.length-1]].insertAdjacentHTML("afterend",`<div class="wknav"><button type="button" class="btn" data-wkprev ${i===0&&!sub?"disabled":""}>‹ Back</button><button type="button" class="btn primary" data-wknext>${i===n-1&&sub>=mv.length-1?"Done ✓":"Next ›"}</button>${mv.length>1&&sub<mv.length-1?`<small>Up next: ${e_((mv[sub+1].querySelector(":scope > div > b")||{}).textContent||"")}</small>`:nx?`<small>Up next: ${e_(nx)}</small>`:""}</div>`);
 ready(v)}
function unitDone(S,u){const b=u.flatMap(ix=>[...S.cards[ix].querySelectorAll("[data-f='done']")]);return b.length>0&&b.every(x=>x.checked)}
/* v2.33: checking off the last set of an exercise (or KOT move) moves on to the next one by itself after a moment */
let autoT=null;
function autoNext(v){clearTimeout(autoT);const A=act();if(!A||!v.classList.contains("wkfocus"))return;const S=v._ws,sb=v._sub||{},i=A.step||0,tag=i+"|"+(sb.sub||0);
 const vis=[...v.querySelectorAll(".excard.wkcur [data-f='done']")].filter(x=>!x.closest(".wmhide"));if(!vis.length||!vis.every(x=>x.checked))return;
 const moreSub=sb.m>1&&sb.i===i&&sb.sub<sb.m-1;let j=i+1;while(j<S.U.length&&unitDone(S,S.U[j]))j++;
 if(!moreSub&&j>=S.U.length)return; /* last one: Finish stays pulsing, nothing finishes on its own */
 const nm=moreSub?((v.querySelectorAll(".excard.wkcur .warmrow")[sb.sub+1]||{}).querySelector?.(":scope > div > b")||{}).textContent:SW(S.XS[S.U[j][0]]).name;
 toast(`Done. Next: ${nm||"next exercise"}`);
 autoT=setTimeout(()=>{const B=act(),sb2=v._sub||{};if(!B||(B.step||0)+"|"+(sb2.sub||0)!==tag)return;
  const vis2=[...v.querySelectorAll(".excard.wkcur [data-f='done']")].filter(x=>!x.closest(".wmhide"));if(!vis2.every(x=>x.checked))return;
  if(moreSub){go(v,1);return}B.step=j;window.F2C_wkSaveActive&&F2C_wkSaveActive();focus(v);window.scrollTo(0,0)},1500)}
function toast(t){let el=document.getElementById("wktoast");if(!el){el=document.createElement("div");el.id="wktoast";document.body.appendChild(el)}el.textContent=t;el.classList.add("on");clearTimeout(el._t);el._t=setTimeout(()=>el.classList.remove("on"),1700)}
function ready(v){const S=v._ws;if(!S||!v.classList.contains("wkfocus"))return;const boxes=[...v.querySelectorAll(".excard.wkcur [data-f='done']")].filter(x=>!x.closest(".wmhide")),b=v.querySelector("[data-wknext]");
 if(!b)return;const done=boxes.length&&boxes.every(x=>x.checked);b.classList.toggle("ready",!!done);
 const last=b.textContent.indexOf("Done")>=0;b.textContent=done?(last?"All sets done · Done ✓":"All sets done · Next ›"):(last?"Done ✓":"Next ›")}
function go(v,d){const A=act();if(!A)return;const n=v._ws.U.length,sb=v._sub||{};
 if(sb.m>1&&sb.i===(A.step||0)){const ns=sb.sub+d;if(ns>=0&&ns<sb.m){A.subs=A.subs||{};A.subs[sb.i]=ns;window.F2C_wkSaveActive&&F2C_wkSaveActive();focus(v);window.scrollTo(0,0);return}}A.step=Math.max(0,Math.min(n-1,(A.step||0)+d));window.F2C_wkSaveActive&&F2C_wkSaveActive();focus(v);
 window.scrollTo(0,0)}
document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("[data-wknext],[data-wkprev],[data-wkall],[data-sslink],[data-ssun]");if(!t)return;const v=document.getElementById("v-workouts");if(!v||!v._ws)return;const S=v._ws;
 if(t.dataset.wknext!=null){const A=act(),sb=v._sub||{};if(A&&(A.step||0)>=S.U.length-1&&!(sb.m>1&&sb.sub<sb.m-1)){window.F2C_wkFinish&&F2C_wkFinish();return}go(v,1);return}
 if(t.dataset.wkprev!=null){go(v,-1);return}
 if(t.dataset.wkall!=null){const A=act();if(!A)return;A.showAll=!A.showAll;window.F2C_wkSaveActive&&F2C_wkSaveActive();focus(v);return}
 if(t.dataset.sslink!=null){const ix=+t.dataset.sslink,a=S.U.find(u=>u.includes(ix)),b=S.U.find(u=>u.includes(ix+1));if(!a||!b)return;
  const mine=new Set(a.concat(b).map(k=>S.slugs[k]));const G=groups(S.day).filter(g=>!g.some(s=>mine.has(s)));G.push(a.concat(b).map(k=>S.slugs[k]));setGroups(S.day,G);redraw();return}
 if(t.dataset.ssun!=null){const s=S.slugs[+t.dataset.ssun];setGroups(S.day,groups(S.day).filter(g=>!g.includes(s)));redraw();return}});
document.addEventListener("change",e=>{if(e.target&&e.target.dataset&&e.target.dataset.f==="done"){const v=document.getElementById("v-workouts");if(v)setTimeout(()=>{ready(v);if(e.target.checked)autoNext(v);else clearTimeout(autoT)},0)}});
window.F2C_wkFocusCard=function(s){const v=document.getElementById("v-workouts"),A=act();if(!v||!v._ws||!A||!s)return;const ix=v._ws.slugs.indexOf(s);if(ix<0)return;
 A.step=Math.max(0,v._ws.U.findIndex(u=>u.includes(ix)));window.F2C_wkSaveActive&&F2C_wkSaveActive();focus(v)};
window.F2C_ssRest=function(k){const p=String(k||"").split("|");if(p.length<3)return null;const g=groups(p[1]).find(g=>g.includes(p[2]));if(!g)return null;return g.indexOf(p[2])<g.length-1?10:null};
const css=document.createElement("style");css.textContent=`
body:has(#v-workouts.wkfocus:not([hidden])) .appbar,body:has(#v-workouts.wkfocus:not([hidden])) #roster,body:has(#v-workouts.wkfocus:not([hidden])) #foot,
#v-workouts.wkfocus>.wkbar,#v-workouts.wkfocus .sheethead,#v-workouts.wkfocus .wkdone,#v-workouts.wkfocus>.daychips{display:none!important}
#v-workouts.wkfocus .wkstep{margin-top:0}
#v-workouts .excard{min-width:0;max-width:100%;overflow:hidden}#v-workouts .excard>*{min-width:0}#v-workouts .excard .exhead>div:not(.libthumb){flex:1;min-width:0}
/* v2.34: less space in a running workout: a warm-up card shows only the current move; long names and the last-time line take one line */
#v-workouts.wkfocus .excard.wkcur:has(.warmrow) .warmhint,#v-workouts.wkfocus .excard.wkcur:has(.warmrow) .rx,#v-workouts.wkfocus .excard.wkcur:has(.warmrow) .exhead .exnote,#v-workouts.wkfocus .excard.wkcur:has(.warmrow) .exhead .libthumb{display:none}
#v-workouts.wkfocus .excard.wkcur:has(.warmrow) .exhead h4{display:block;font-size:.85rem;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#v-workouts.wkfocus .lastwrap{align-items:center;margin:2px 0}#v-workouts.wkfocus .lasttime{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#v-workouts.wkfocus .excard.wkcur:has(.warmrow) .warmrow.wr2{border-top:0;padding-top:0}#v-workouts.wkfocus .warmrow.wmhide{display:none}
/* v2.30.5: tighter exercise cards: name and notes on one line, small photo and video button, less padding */
#v-workouts .excard{padding:10px 12px;margin:8px 0}
#v-workouts .excard .exhead{gap:8px;align-items:flex-start;margin:0}
#v-workouts .excard .exhead>div{min-width:0;line-height:1.3}
#v-workouts .excard .exhead h4{display:inline;font-size:1rem;margin:0}
#v-workouts .excard .exhead .exnote,#v-workouts .excard .exhead .swapped{display:inline;margin:0;font-size:.85rem;color:var(--muted)}
#v-workouts .excard .exhead h4+.exnote::before,#v-workouts .excard .exhead h4+.swapped::before,#v-workouts .excard .exhead .swapped+.exnote::before{content:" · "}
#v-workouts .excard .exhead .libthumb{width:44px;height:44px;margin-right:0;border-radius:10px}
#v-workouts .excard .exhead .demo{font-size:.78rem;padding:5px 9px;white-space:nowrap;flex:none}
#v-workouts .excard .rx{margin:6px 0 4px}#v-workouts .excard .lastwrap{margin:2px 0}
#v-workouts .excard{row-gap:4px;gap:4px}#v-workouts .excard .swapset{margin:0}#v-workouts.wkfocus>.sheet{gap:6px}#v-workouts.wkfocus>.sheet>.wkstep{margin:0 0 4px}
#v-workouts.wkfocus>.sheet{padding:6px 8px;margin-top:0}
body:has(#v-workouts.wkfocus:not([hidden])) #planPanel{padding-top:4px}
#v-workouts.wkfocus .wkstep{padding:6px 10px}#v-workouts.wkfocus .wksteplabel{display:none}#v-workouts.wkfocus .wkprog{margin:4px 0 0}
#v-workouts.wkfocus .excard.wkcur>.histbtn,#v-workouts.wkfocus .excard.wkcur>.hist{display:none}#v-workouts.wkfocus .vidset,#v-workouts.wkfocus .lasttime.nohist{display:none}
#v-workouts.wkfocus .wknav{position:sticky;bottom:calc(var(--f2cbars,160px));z-index:5;background:var(--bg,#0f172a);border-radius:16px;padding:8px 0 4px;box-shadow:0 -6px 16px rgba(0,0,0,.18)}
#v-workouts .excard{background:var(--card);border:1px solid var(--line);border-radius:18px;box-shadow:0 1px 2px rgba(0,0,0,.06),0 8px 22px rgba(0,0,0,.10);margin:14px 0;position:relative}
html.dark #v-workouts .excard{box-shadow:0 1px 0 rgba(255,255,255,.05) inset,0 10px 26px rgba(0,0,0,.38)}
#v-workouts .excard:not(.ssg)::before{content:"";position:absolute;left:0;top:16px;bottom:16px;width:4px;border-radius:0 4px 4px 0;background:var(--accent);opacity:.85}
#v-workouts .excard.ssg{border-left:5px solid var(--accent)}#v-workouts .excard.ssprev{margin-bottom:4px;border-bottom-left-radius:6px;border-bottom-right-radius:6px}#v-workouts .excard.ssnext{margin-top:4px;border-top-left-radius:6px;border-top-right-radius:6px}
.sstag{display:flex;align-items:center;gap:10px;background:var(--accent-soft);border-radius:12px;padding:8px 10px}.sstag>div{flex:1;display:flex;flex-direction:column;min-width:0}.sstag b{font-size:.85rem}.sstag small{font-size:.75rem;color:var(--muted)}
.sschip{background:var(--accent);color:var(--accent-ink,#fff);font-weight:900;border-radius:8px;padding:4px 8px;font-size:.8rem}
.sslink{display:flex;align-items:center;gap:8px;justify-content:center;width:100%;border:1px dashed var(--line);background:none;color:var(--accent);font:inherit;font-weight:700;font-size:.85rem;border-radius:12px;padding:9px;cursor:pointer}.sslink .wic{width:18px;height:18px;margin:0;stroke:currentColor}
.wkfocus .excard.wkhide,.wkfocus .addbox,.wkfocus .sugbox,.wkfocus .wherebox,.wkfocus .daychips,.wkfocus .sslink{display:none!important}
.wkstep{position:sticky;top:56px;z-index:5;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:10px 12px;margin:12px 0 4px;box-shadow:0 6px 16px rgba(0,0,0,.12);display:grid;gap:6px}
.wkstepTop{display:flex;justify-content:space-between;align-items:center}.wkstepTop b{font-size:.95rem}.wksteplabel{font-size:.8rem;color:var(--muted)}
.wkprog{height:6px;border-radius:6px;background:var(--wd-tile2,rgba(127,127,127,.2));overflow:hidden}.wkprog i{display:block;height:100%;background:var(--accent);border-radius:6px;transition:width .3s}
.wknav{display:grid;grid-template-columns:1fr 2fr;gap:10px;margin:12px 0 90px}.wknav .btn{padding:14px;font-size:1rem;border-radius:14px;justify-content:center}.wknav small{grid-column:1/-1;text-align:center;color:var(--muted)}
#wktoast{position:fixed;left:50%;top:calc(14px + env(safe-area-inset-top));transform:translate(-50%,-10px);background:#0f172a;color:#fff;padding:9px 14px;border-radius:999px;font-weight:600;font-size:.9rem;opacity:0;pointer-events:none;transition:.2s;z-index:1000;max-width:90vw;text-align:center}#wktoast.on{opacity:1;transform:translate(-50%,0)}
.wkdone.part{border-color:var(--accent)}
.wknav .ready{animation:wkpulse 1.4s ease-in-out infinite}@keyframes wkpulse{0%,100%{box-shadow:0 0 0 0 color-mix(in srgb,var(--accent) 45%,transparent)}50%{box-shadow:0 0 0 8px transparent}}`;
document.head.appendChild(css);
})();
