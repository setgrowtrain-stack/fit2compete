/* ===== v2.18 Guided tour with voice: "Want a quick tour?" card, then tab by tab with a spotlight, captions and a prerecorded voice clip per step.
   Voice clips: site/tour/NN.mp3 (Google AI Studio TTS, voice Fola). If a clip is missing the captions still work.
   localStorage f2c-tour: "done" (finished or skipped) or "no" (Not now). Replay from Settings › Take the tour. ===== */
(function(){
const $=id=>document.getElementById(id),esc_=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[c]);
const LS=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch(e){return null}};
const STEPS=[
 {id:"welcome",tab:"today",t:"Welcome to Fit 2 Compete!",x:"This quick tour shows you where everything is. Tap Next to keep going, or Skip any time."},
 {id:"today",tab:"today",sel:"#v-today .hero",t:"Today",x:"Today is your home base. You'll see today's workout, what's next on your schedule, your water, and the food you've eaten against your target."},
 {id:"workouts",tab:"workouts",sel:"#v-workouts .wkrows, #v-workouts .excard, #v-workouts .daychips",t:"Workouts",x:"Workouts shows your week. Tap any exercise to log your weight and reps. Hit Start workout to go one exercise at a time, with a rest timer after every set."},
 {id:"meals",tab:"meals",sel:"#v-meals .nestix, #v-meals .v2meals",t:"Meals",x:"Meals has your meal plan, your daily targets, and your grocery list. Tap Ate it after each meal so your totals stay right."},
 {id:"supps",tab:"supps",sel:"#v-supps .nesthead, #v-supps .nestix",t:"Supps",x:"Supps lists your supplements by time of day. Check each one off when you take it. Safety notes and timing explain when and why."},
 {id:"body",tab:"body",sel:"#v-body .scanstrip, #holoWrap",t:"Body",x:"Body holds your body scans. Add a new InBody or DEXA scan, and watch your muscle and body fat change over time."},
 {id:"pain",tab:"body",holo:"pain",sel:"#holoWrap",t:"Pain",x:"Something hurting? Mark it on the 3D body. Tap the exact spot, say how bad it is and what it feels like, and your coach builds your plan around it. You'll see this question during setup too."},
 {id:"coach",tab:"coach",sel:"#coachSeg",t:"Coach",x:"Coach has your full written plan. Use Ask your coach to ask a question or request a change. Answers come back within a few hours."},
 {id:"answers",tab:"plan",sel:'#setIndex [data-set="plan"]',t:"Share as much or as little as you want",x:"You decide how much to share. Your name, age, height, weight and goal are all you need for a plan. Add more, like a body scan, lab results, supplements, photos or pain, and your plan gets sharper. Come back any time to add more, and your plan adjusts."},
 {id:"devices",tab:"plan",sel:'#setIndex [data-set="devices"]',t:"Connected devices",x:"Right now, WHOOP is the only device that connects directly, so your sleep, recovery and strain come in on their own. Oura, Garmin, Fitbit and Apple Watch are coming soon. Until then, you can upload their exports or screenshots."},
 {id:"settings",tab:"plan",sel:"#setIndex",t:"Settings",x:"Settings is also where you add family and change the look of the app. You can replay this tour here any time."},
 {id:"done",tab:"today",t:"You're all set",x:"That's the whole app! Log your sets, check things off, and your plan adjusts as you go. Let's get to work!"}];
window.F2C_TOUR_STEPS=STEPS;
let i=-1,au=null,mute=LS("f2c-tourmute")==="1",prevTab=null,offered=false;
const clip=n=>`tour/${STEPS[n].id}.mp3`;let holoPrev=null;
function holoView(s){const H=window.F2C_holoUI;if(!H)return;if(s&&s.holo){if(holoPrev==null)holoPrev=H.view||"3d";H.view=s.holo}else if(holoPrev!=null){H.view=holoPrev;holoPrev=null}}
function tabBtn(t){return document.querySelector(`#ptabs button[data-tab="${t}"]`)}
function go(t){const b=tabBtn(t);if(b)b.click()}
function target(s){if(!s.sel)return null;for(const q of s.sel.split(",")){const e=document.querySelector(q.trim());if(e&&e.offsetHeight)return e}return null}
function ui(){let o=$("tourOv");if(o)return o;o=document.createElement("div");o.id="tourOv";o.innerHTML=`<div id="tourHole"></div><div id="tourCard" role="dialog" aria-live="polite" aria-labelledby="tourT">
 <div class="tourtop"><span id="tourN" class="label"></span><button type="button" id="tourMute" class="linkbtn small"></button><button type="button" id="tourSkip" class="linkbtn small">Skip</button></div>
 <h3 id="tourT"></h3><p id="tourX"></p><div class="tourbar"><i id="tourP"></i></div>
 <div class="tournav"><button type="button" class="btn" id="tourBack">‹ Back</button><button type="button" class="btn primary" id="tourNext">Next ›</button></div></div>`;
 document.body.appendChild(o);$("tourBack").onclick=()=>show(i-1);$("tourNext").onclick=()=>i>=STEPS.length-1?end(true):show(i+1);$("tourSkip").onclick=()=>end(true);
 $("tourMute").onclick=()=>{mute=!mute;LS("f2c-tourmute",mute?"1":"0");muteLbl();if(mute){au&&au.pause()}else play()};
 addEventListener("resize",place);return o}
function muteLbl(){const b=$("tourMute");if(b)b.textContent=mute?"🔇 Sound off":"🔊 Sound on"}
function play(){if(au){au.pause();au=null}if(mute||i<0)return;const a=new Audio(clip(i));au=a;a.onended=()=>{const n=$("tourNext");n&&n.classList.add("ready")};a.play().catch(()=>{});
 if(i+1<STEPS.length){const p=new Audio();p.preload="auto";p.src=clip(i+1)}}
function place(){const h=$("tourHole");if(!h||i<0)return;const e=target(STEPS[i]);if(!e){h.style.cssText="left:50%;top:40%;width:0;height:0";return}
 const r=e.getBoundingClientRect(),card=$("tourCard").getBoundingClientRect(),pad=8,top=Math.max(6,r.top-pad),bot=Math.min(card.top-10,r.bottom+pad);
 h.style.cssText=`left:${Math.max(4,r.left-pad)}px;top:${top}px;width:${Math.min(innerWidth-8,r.width+2*pad)}px;height:${Math.max(40,bot-top)}px`}
function show(n){if(n<0||n>=STEPS.length)return;i=n;const s=STEPS[n];ui();window.F2C_pdClose&&F2C_pdClose();holoView(s);go(s.tab);
 $("tourN").textContent=`${n+1} of ${STEPS.length}`;$("tourT").textContent=s.t;$("tourX").textContent=s.x;$("tourP").style.width=Math.round((n+1)/STEPS.length*100)+"%";
 $("tourBack").disabled=n===0;const nx=$("tourNext");nx.classList.remove("ready");nx.textContent=n===STEPS.length-1?"Done":n===0?"Start the tour ›":"Next ›";muteLbl();
 $("tourHole").style.cssText="left:50%;top:40%;width:0;height:0";
 setTimeout(()=>{const e=target(s);if(e){const y=e.getBoundingClientRect().top+scrollY-70;scrollTo({top:Math.max(0,y),behavior:"instant"})}else scrollTo({top:0,behavior:"instant"});setTimeout(place,80)},s.tab==="body"?900:250);
 play()}
function start(){const o=$("tourAsk");if(o)o.remove();prevTab=(document.querySelector('#ptabs button[aria-selected="true"]')||{}).dataset;prevTab=prevTab&&prevTab.tab;document.body.classList.add("touring");show(0)}
function end(done){if(au){au.pause();au=null}holoView(null);const o=$("tourOv");if(o)o.remove();document.body.classList.remove("touring");i=-1;if(done)LS("f2c-tour","done");go("today");scrollTo({top:0})}
window.F2C_tourStart=start;window.F2C_tourEnd=end;
function ask(){if($("tourAsk")||$("tourOv"))return;const d=document.createElement("div");d.id="tourAsk";d.setAttribute("role","dialog");
 d.innerHTML=`<div class="tourask"><b>Want a 2 minute tour of the app?</b><p>A short walk through each tab, with a voice and captions.</p><div class="tournav"><button type="button" class="btn" id="tourNo">Not now</button><button type="button" class="btn primary" id="tourYes">Yes, show me</button></div><small>You can replay it any time from Settings.</small></div>`;
 document.body.appendChild(d);$("tourYes").onclick=start;$("tourNo").onclick=()=>{LS("f2c-tour","no");d.remove()}}
// offer once per device, when the app's tabs are showing and no sheet or intake is open
function ready(){const app=$("app"),pt=$("ptabs");return app&&!app.hidden&&pt&&pt.offsetHeight&&tabBtn("workouts")&&!document.body.classList.contains("pdlock")&&!$("tgOk")}
const iv=setInterval(()=>{if(offered||LS("f2c-tour"))return clearInterval(iv);if(ready()){offered=true;clearInterval(iv);setTimeout(()=>{if(ready()&&!LS("f2c-tour"))ask()},1500)}},1500);
// Settings row: Take the tour
const TICON='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M10 8.5l6 3.5-6 3.5z"/></svg>',CHEV='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
function addRow(){const l=document.querySelector("#setIndex .pilist");if(!l||l.querySelector("[data-tourgo]"))return;
 l.insertAdjacentHTML("beforeend",`<button type="button" class="pirow" data-tourgo><span class="piic">${TICON}</span><span class="pitx"><b>Take the tour</b><small>2 minutes · how each tab works, with a voice</small></span><span class="pich">${CHEV}</span></button>`)}
let tm=null;new MutationObserver(()=>{clearTimeout(tm);tm=setTimeout(addRow,80)}).observe(document.documentElement,{childList:true,subtree:true});
document.addEventListener("click",e=>{if(e.target.closest&&e.target.closest("[data-tourgo]"))start()});
const st=document.createElement("style");st.textContent=`
#tourOv{position:fixed;inset:0;z-index:9000}
#tourHole{position:fixed;border-radius:16px;box-shadow:0 0 0 9999px rgba(3,8,20,.72),0 0 0 3px var(--accent,#22d3ee);transition:all .35s ease;pointer-events:none}
#tourCard{position:fixed;left:10px;right:10px;bottom:calc(12px + env(safe-area-inset-bottom));max-width:520px;margin:0 auto;background:var(--card,#fff);color:var(--ink,#0f172a);border:1px solid var(--line,#cbd5e1);border-radius:20px;padding:14px 16px;box-shadow:0 16px 40px rgba(0,0,0,.45)}
.tourtop{display:flex;align-items:center;gap:12px}.tourtop .label{flex:1}
#tourCard h3{margin:6px 0 4px}#tourCard p{margin:0 0 10px;line-height:1.45}
.tourbar{height:5px;border-radius:5px;background:rgba(127,127,127,.25);overflow:hidden;margin-bottom:12px}.tourbar i{display:block;height:100%;background:var(--accent,#22d3ee);transition:width .3s}
.tournav{display:grid;grid-template-columns:1fr 2fr;gap:10px}.tournav .btn{justify-content:center;padding:13px;font-size:1rem;border-radius:14px}
#tourNext.ready{animation:wkpulse 1.4s ease-in-out infinite}
#tourAsk{position:fixed;inset:0;z-index:9000;background:rgba(3,8,20,.6);display:flex;align-items:flex-end;justify-content:center;padding:12px}
.tourask{background:var(--card,#fff);color:var(--ink,#0f172a);border:1px solid var(--line,#cbd5e1);border-radius:20px;padding:18px 16px;width:100%;max-width:520px;display:grid;gap:8px;box-shadow:0 16px 40px rgba(0,0,0,.45);margin-bottom:env(safe-area-inset-bottom)}
.tourask b{font-size:1.15rem}.tourask p{margin:0;color:var(--muted)}.tourask small{color:var(--muted);text-align:center}
body.touring{overflow:hidden}`;document.head.appendChild(st);
})();
