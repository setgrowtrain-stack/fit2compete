/* ===== Workout timer, rest countdown with beeps, extra sets, added exercises, coach suggestions ===== */
(function(){
const T=()=>window.F2C_T,$=id=>document.getElementById(id);
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const R=()=>T().rec();
const mmss=s=>{s=Math.max(0,Math.round(s));const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return (h?h+":"+String(m).padStart(2,"0"):m)+":"+String(x).padStart(2,"0")};
function redraw(){const y=scrollY;try{T().show("workouts")}catch(e){}requestAnimationFrame(()=>scrollTo(0,y))}

/* ---------- rest time: the plan's rest if written, else by exercise type ---------- */
window.F2C_restSec=function(name,rest){const r=String(rest||"").toLowerCase();let m;
 if((m=r.match(/(\d+(?:\.\d+)?)\s*(?:-|to|–)\s*(\d+(?:\.\d+)?)\s*(min|m\b|minutes?)/)))return Math.round((+m[1]+ +m[2])/2*60);
 if((m=r.match(/(\d+(?:\.\d+)?)\s*(?:-|to|–)\s*(\d+)\s*(s|sec|seconds?)?/))&&!/min/.test(r))return Math.round((+m[1]+ +m[2])/2);
 if((m=r.match(/(\d+(?:\.\d+)?)\s*(min|m\b|minutes?)/)))return Math.round(+m[1]*60);
 if((m=r.match(/(\d+)\s*(s|sec|seconds?)\b/)))return +m[1];
 if((m=r.match(/^\s*(\d+(?:\.\d+)?)\s*$/)))return +m[1]<=10?Math.round(+m[1]*60):+m[1];
 const n=String(name||"").toLowerCase(),k=window.F2C_exKind?F2C_exKind({name}):"load";
 if(k==="stretch"||k==="timed")return 30;
 if(/squat|deadlift|\brdl\b|bench|overhead press|military|leg press|hip thrust|clean|barbell row|pendlay|t.?bar|pull.?up|chin.?up|\bdip/.test(n))return 150;
 if(k==="bw")return 75;
 return 90};

/* ---------- extra sets and added exercises ---------- */
window.F2C_extra=(w,day,s)=>((R().extraSets||{})[`w${w}|${day}|${s}`])||0;
window.F2C_added=function(w,day){const a=R().addEx||{};
 return [...((a.all||{})[day]||[]).map(x=>Object.assign({},x,{added:"all"})),...((a.wk||{})[`w${w}|${day}`]||[]).map(x=>Object.assign({},x,{added:"wk"}))]};
window.F2C_warmN=(w,day,s)=>((R().warmSets||{})[`w${w}|${day}|${s}`])||0;
/* warm-up sets: optional rows marked W above set 1, keys ...|w1..w3; not counted in sets or pounds lifted */
window.F2C_warmSets=function(w,day,s,L){const n=F2C_warmN(w,day,s);let h="";
 for(let i=1;i<=n;i++){const key=`w${w}|${day}|${s}|w${i}`,v=L[key]||{};let prev=null;for(let pw=w-1;pw>=1&&!prev;pw--){const pv=L[`w${pw}|${day}|${s}|w${i}`];if(pv&&(pv.wt||pv.reps))prev=pv}
  (window.F2C_KI=window.F2C_KI||{})[key]={ex:s,range:"",sets:n,rest:"60 s",warm:true};
  h+=`<div class="setrow warmset${v.done?" isdone":""}"><span class="sn" title="Warm-up set">W</span>
   <label><span class="sr">Weight, warm-up set ${i}</span><input inputmode="decimal" data-k="${key}" data-f="wt" value="${esc(v.wt||"")}" placeholder="${prev&&prev.wt?esc(prev.wt):"bar"}"></label>
   <label><span class="sr">Reps, warm-up set ${i}</span><input inputmode="numeric" data-k="${key}" data-f="reps" value="${esc(v.reps||"")}" placeholder="${prev&&prev.reps?esc(prev.reps):"reps"}"></label>
   <span class="muted small warmlbl">Warm-up</span>
   <label class="chk"><input type="checkbox" data-k="${key}" data-f="done" ${v.done?"checked":""}><span class="sr">Warm-up set ${i} done</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg></label></div>`}
 return h};
window.F2C_setBtns=function(w,day,s,ex){const n=F2C_extra(w,day,s);
 const wn=F2C_warmN(w,day,s),lift=!/warm.?up|cool.?down|stretch|mobility|kot|knees over toes|rower|rowing|bike|treadmill|run|jog|walk|sprint|plank|carry|sled|interval|zone ?2/i.test(ex.name||"")&&!/\d\s*(min|sec|s\b)/i.test(String(ex.reps||""));
 return `<div class="setbtns">${lift?(wn<3?`<button type="button" class="linkbtn small" data-addwarm="${esc(s)}">+ Add a warm-up set</button>`:"")+(wn>0?`<button type="button" class="linkbtn small" data-rmwarm="${esc(s)}">− Remove a warm-up set</button>`:""):""}<button type="button" class="linkbtn small" data-addset="${esc(s)}">+ Add a set</button>${n>0?`<button type="button" class="linkbtn small" data-rmset="${esc(s)}">− Remove the added set</button>`:""}${ex.added?`<button type="button" class="linkbtn small danger" data-rmex="${esc(ex.addId)}" data-scope="${ex.added}">Remove this exercise</button><span class="muted small">${ex.added==="all"?"Added every week":"Added this week"}${ex.why?" · "+esc(ex.why):""}</span>`:""}</div>`};

/* ---------- the workout session for a day ---------- */
const key=(w,day)=>`w${w}|${day}`;
function S(){const r=R();r.wk=r.wk||{};return r.wk}
let ACTIVE=null; // {k, start} mirrored in rec.wk[k]
function load(){try{const a=JSON.parse(localStorage.getItem("f2c_active")||"null");if(a&&R()&&S()[a.k]&&!S()[a.k].end)ACTIVE=a;else ACTIVE=null}catch(e){ACTIVE=null}
 /* v2.36/v2.39: a workout left open closes itself once its day has passed (ending at the last thing done).
    v2.39: 15 minutes with nothing entered (no typing, no checks, no taps, no rest or timer running) pauses it on its own. */
 if(ACTIVE&&!load.busy)autoCheck()}
const IDLE=15*60e3,IDLE_CARDIO=60*60e3;
/* v2.40: cardio on screen (rowing, bike, walk, run, sprints, intervals...) waits 1 hour before pausing; KOT warm-ups don't count as cardio */
const CARDIO=/rowing|rower|\berg\b|zone ?2|bike|cycl|elliptical|stair ?(climb|master)|treadmill|walk|jog|\brun\b|running|swim|ruck|sprint|interval|conditioning|cardio|jump rope|track/i;
function idleLimit(a){const n=String((a&&a.cur)||"");return n&&CARDIO.test(n)&&!/knees over toes|\bkot\b|warm.?up/i.test(n)?IDLE_CARDIO:IDLE}
function lastAct(a){return Math.max(a.last||0,a.setStart||0,a.start||0)}
function autoCheck(){if(!ACTIVE)return false;const now=Date.now(),last=lastAct(ACTIVE);
 if(new Date(ACTIVE.start).toDateString()!==new Date(now).toDateString()){load.busy=1;try{const k=ACTIVE.k;finish(ACTIVE.paused?Math.min(now,Math.max(last,ACTIVE.paused)):Math.min(now,last+60e3));window.F2C_wkClosedNote={k,at:last}}finally{load.busy=0}return true}
 let busyT=false;try{busyT=!!(REST||WORK||BWT)}catch(e){busyT=false}
 const lim=idleLimit(ACTIVE);if(!ACTIVE.paused&&!busyT&&now-last>lim){ACTIVE.paused=last+lim;ACTIVE.autoMin=lim/60e3;ACTIVE.autoP=1;saveActive();keepAwake(false)}
 return false}
let actSave=0;["input","change","click","touchstart"].forEach(ev=>document.addEventListener(ev,()=>{if(!ACTIVE||ACTIVE.paused)return;const now=Date.now();ACTIVE.last=now;if(now-actSave>15000){actSave=now;saveActive()}},{capture:true,passive:true}));window.F2C_wkActive=()=>{load();return ACTIVE};window.F2C_wkSaveActive=()=>saveActive();window.F2C_wkFinish=()=>finish();
function saveActive(){try{ACTIVE?localStorage.setItem("f2c_active",JSON.stringify(ACTIVE)):localStorage.removeItem("f2c_active")}catch(e){}}
/* v2.33: how many of the day's exercises have no set checked off yet (swaps followed) */
window.F2C_wkLeft=function(w,day){try{const t=T(),p=t.rec().plan,d=p&&(p.days||[]).find(x=>String(x.day).slice(0,3)===day);if(!d)return 0;const L=t.LOG(),sw=t.rec().swaps||{};
 return (d.exercises||[]).filter(ex=>{let s=t.slug(ex.name);const a=sw[`${day}|${s}`];if(a)s=t.slug(a);const pre=`w${w}|${day}|${s}|`;return !Object.keys(L).some(k=>k.startsWith(pre)&&L[k].done)}).length}catch(e){return 0}};
window.F2C_wkStart=function(w,day){if(!R())return "";load();const k=key(w,day),s=S()[k];
 if(s&&s.end){const left=window.F2C_wkLeft?F2C_wkLeft(w,day):0,np=(s.parts||[]).length+2;
  /* v2.33: a day can be done in parts (rowing in the morning, lifting at night). Finishing part 1 no longer locks the day. */
  if(!ACTIVE&&left>0)return `<div class="wkdone part"><b>${np===2&&window.F2C_amCount&&F2C_amCount(w,day)?"✂ Split part":"Part "+(np-1)} done · ${mmss(s.sec)}</b><span class="muted small">${left} exercise${left>1?"s":""} left.</span><button type="button" class="btn primary wkgo" data-wkpart="${k}">▶ ${np===2&&window.F2C_amCount&&F2C_amCount(w,day)?"Start the rest":"Start part "+np}</button><button type="button" class="linkbtn small" data-wkreset="${k}">Start over (clear the time)</button></div>`;
  return `<div class="wkdone"><b>Workout time ${mmss(s.sec)}${(s.parts||[]).length?` · ${(s.parts||[]).length+1} parts`:""}${s.autoClosed?" · closed on its own after your last set":""}</b><span class="muted small">${s.sets||0} sets${s.lb?" · "+Math.round(s.lb).toLocaleString("en-US")+" lb lifted":""}${s.avgRest?" · average rest "+mmss(s.avgRest):""}</span>${!ACTIVE?`<button type="button" class="linkbtn small" data-wkpart="${k}">Do more (start another part)</button>`:""}<button type="button" class="linkbtn small" data-wkreset="${k}">Start over</button></div>`}
 if(ACTIVE&&ACTIVE.k===k)return `<div class="wkdone run"><b>Workout running</b><span class="muted small">Timer at the bottom. Put in your numbers and rest starts on its own.</span></div>`;
 if(ACTIVE)return `<p class="muted small">Another workout is still running (${esc(ACTIVE.k.replace("|"," · ").replace(/^w/,"Week "))}).</p><button type="button" class="btn primary wkgo" data-wkendother="${k}">End that one and start today's</button>`;
 const amN=window.F2C_amCount?F2C_amCount(w,day):0;
 if(amN)return `<div class="wkstarts"><button type="button" class="btn primary wkgo" data-wkstart="${k}">▶ Start full workout</button><button type="button" class="btn wkgo amgo" data-wkam="${k}">✂ Split part only</button></div><p class="muted small">Doing it all now? Tap Start full workout. Short on time? The ${amN} split move${amN>1?"s":""} can be done at a different time, like a morning routine.</p>`;
 return `<button type="button" class="btn primary wkgo" data-wkstart="${k}">▶ Start session</button><p class="muted small">Times the whole workout and each set, and counts down your rest after every set you check off.</p>`};

/* ---------- sound ---------- */
let AC=null;function audio(){try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==="suspended")AC.resume()}catch(e){}return AC}
function beep(freq,dur,vol){const a=audio();if(!a)return;const o=a.createOscillator(),g=a.createGain();o.type="square";o.frequency.value=freq;o.connect(g);g.connect(a.destination);
 const t=a.currentTime;g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+0.01);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);o.start(t);o.stop(t+dur+0.02)}
window.F2C_beep=(f,d,v)=>beep(f,d,v);
let wake=null;async function keepAwake(on){try{if(on&&!wake&&navigator.wakeLock)wake=await navigator.wakeLock.request("screen");if(!on&&wake){wake.release();wake=null}}catch(e){}}
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"&&ACTIVE){wake=null;keepAwake(true)}});

/* ---------- rest countdown ---------- */
let WORK=null; // {end,total,key,beeped}
window.F2C_startWork=function(s,sec,btn){audio();if(!ACTIVE){const k=key(T().ui.week,T().ui.day),c0=btn.closest(".excard"),k0=c0&&c0.querySelector("[data-k]"),s0=k0?k0.dataset.k.split("|")[2]:"";start(k);window.F2C_wkFocusCard&&F2C_wkFocusCard(s0)}
 const card=btn.closest(".excard"),rows=[...card.querySelectorAll('[data-f="done"]')],next=rows.find(x=>!x.checked);
 REST=null;WORK={end:Date.now()+sec*1000,total:sec,beeped:{},el:next?next.dataset.k:null};beep(660,0.15,0.4);tick()};
let REST=null; // {end, total, beeped:Set}
function startRest(sec){REST={end:Date.now()+sec*1000,total:sec,beeped:{}};tick()}
/* v2.38: pause and resume. Paused time doesn't count; a paused workout stays open all day and picks up where it left off. */
function elapsedMs(a,now){now=now||Date.now();return now-a.start-(a.pausedMs||0)-(a.paused?now-a.paused:0)}
function pause(){if(!ACTIVE||ACTIVE.paused)return;ACTIVE.paused=Date.now();REST=null;WORK=null;saveActive();keepAwake(false);T().touch();tick();redraw()}
function unpause(){if(!ACTIVE||!ACTIVE.paused)return;const now=Date.now();ACTIVE.pausedMs=(ACTIVE.pausedMs||0)+(now-ACTIVE.paused);delete ACTIVE.paused;delete ACTIVE.autoP;ACTIVE.setStart=now;ACTIVE.last=now;saveActive();keepAwake(true);audio();beep(660,0.08,0.2);tick();redraw()}
/* v2.42: reset the running workout's clock to 0:00; checked sets stay */
function resetTime(){if(!ACTIVE||!confirm("Reset the workout time to 0:00? Your checked sets stay."))return;const now=Date.now();
 Object.assign(ACTIVE,{start:now,setStart:now,last:now,pausedMs:0});delete ACTIVE.paused;delete ACTIVE.autoP;delete ACTIVE.lastRest;REST=null;WORK=null;
 const s=S()[ACTIVE.k];if(s){s.start=now;delete s.prevSec;delete s.parts;delete s.rests;delete s.done}
 saveActive();T().touch();keepAwake(true);tick();redraw()}
window.F2C_wkResetTime=resetTime;
/* v2.53.4: logging a set with no workout running starts one (like JEFIT), so the rest countdown always runs */
window.F2C_wkBegin=function(k,mode){if(ACTIVE)return false;const s=S()[k];if(s&&s.end){resume(k);if(ACTIVE)ACTIVE.mode=mode||"main"}else start(k,mode);saveActive();return true};
window.F2C_restLeft=()=>REST?{left:Math.max(0,(REST.end-Date.now())/1000),total:REST.total}:null;window.F2C_wkFinishNow=()=>finish(null,{noAsk:true});
window.F2C_wkPause=pause;window.F2C_wkResume=unpause;
function endRest(){REST=null;if(ACTIVE){ACTIVE.setStart=Date.now();saveActive()}tick()}
window.F2C_setDone=function(k,checked){if(!ACTIVE||!checked)return;if(ACTIVE.paused)unpause();const L=T().LOG(),v=L[k];if(!v)return;const now=Date.now(),info=(window.F2C_KI||{})[k]||{};
 v.sec=Math.round((now-(ACTIVE.setStart||ACTIVE.start))/1000);v.at=now;
 const s=S()[ACTIVE.k];if(s){s.done=(s.done||0)+1;if(ACTIVE.lastRest)s.rests=(s.rests||[]).concat([ACTIVE.lastRest]).slice(-60)}
 T().touch();const ssr=window.F2C_ssRest?F2C_ssRest(k):null,sec=ssr!=null?ssr:F2C_restSec(info.ex,info.rest);ACTIVE.restFor=k;saveActive();startRest(sec);
 const row=document.querySelector(`[data-k="${CSS.escape(k)}"][data-f="done"]`);const sr=row&&row.closest(".setrow");if(sr){let t=sr.querySelector(".settime");if(!t){t=document.createElement("span");t.className="settime";sr.appendChild(t)}t.textContent=mmss(v.sec)}};
function bar(){let b=$("wkbar");if(!ACTIVE){if(b)b.remove();return null}
 if(!b){b=document.createElement("div");b.id="wkbar";b.className="wkbar2";document.body.appendChild(b);
  b.addEventListener("click",e=>{const t=e.target.closest("button");if(!t)return;audio();
   if(t.dataset.r==="skip"){if(REST&&ACTIVE)ACTIVE.lastRest=Math.round((REST.total*1000-(REST.end-Date.now()))/1000);endRest()}
   else if(t.dataset.r==="minus"&&REST){REST.end-=15000;REST.total-=15;tick()}
   else if(t.dataset.r==="plus"&&REST){REST.end+=15000;REST.total+=15;tick()}
   else if(t.dataset.r==="wstop"){WORK=null;tick()}
   else if(t.dataset.r==="pause")pause();
   else if(t.dataset.r==="resettime")resetTime();
   else if(t.dataset.r==="resume")unpause();
   else if(t.dataset.r==="voice"){window.F2C_voiceToggle&&F2C_voiceToggle();b._h="";tick()}
   else if(t.dataset.r==="finish")finish(null,{noAsk:!!(window.F2C_jfAllDone&&F2C_jfAllDone())})})}
 return b}
let iv=null;
function tick(){if(ACTIVE&&!load.busy&&autoCheck())return;const b=bar();if(!b){clearInterval(iv);iv=null;return}if(!iv)iv=setInterval(tick,200);
 const el=Math.round(elapsedMs(ACTIVE)/1000);let rest="";
 const wt=`<div class="wktime"><span class="label">Workout</span><b>${mmss(el)}</b><span class="wkpbtns"><button type="button" class="wkpbtn" data-r="${ACTIVE.paused?"resume":"pause"}">${ACTIVE.paused?"▶ Resume":"⏸ Pause"}</button><button type="button" class="wkpbtn" data-r="resettime" aria-label="Reset the workout time">↺ Reset</button></span></div>`;
 if(ACTIVE.paused){const html=`${wt}<div class="rest idle paused"><span class="label">Paused</span><b>${mmss((Date.now()-ACTIVE.paused)/1000)}</b><span class="muted small">${ACTIVE.autoP?`Paused on its own after ${ACTIVE.autoMin===60?"1 hour":"15 minutes"} with nothing entered. `:""}Your sets are saved. Tap Resume or check off a set to pick up where you left off.</span></div><button type="button" class="btn small fin" data-r="finish">Done ✓</button>`;if(b._h!==html){b.innerHTML=html;b._h=html}return}
 if(WORK){const left=(WORK.end-Date.now())/1000,whole=Math.ceil(left);
  for(const n of [3,2,1])if(whole===n&&!WORK.beeped[n]){WORK.beeped[n]=1;beep(880,0.12,0.35);navigator.vibrate&&navigator.vibrate(80)}
  if(left<=0){WORK.beeped[0]=1;beep(1320,0.6,0.9);navigator.vibrate&&navigator.vibrate([200,80,200]);const k=WORK.el;WORK=null;
   const box=k&&document.querySelector(`[data-k="${CSS.escape(k)}"][data-f="done"]`);if(box&&!box.checked){box.checked=true;box.dispatchEvent(new Event("change",{bubbles:true}))}else tick();return}
  const pct=Math.max(0,Math.min(100,100*left/WORK.total));
  const html=`${wt}<div class="rest work"><span class="label">Hard interval</span><b class="${whole<=3?"last":""}">${mmss(left)}</b><div class="restbar"><i style="width:${pct}%"></i></div><button type="button" data-r="wstop">Stop</button></div><button type="button" class="btn small fin" data-r="finish">Done ✓</button>`;
  if(b._h!==html){b.innerHTML=html;b._h=html}return}
 if(REST){const left=(REST.end-Date.now())/1000,whole=Math.ceil(left);
  for(const n of [3,2,1])if(whole===n&&!REST.beeped[n]){REST.beeped[n]=1;beep(880,0.12,0.35);navigator.vibrate&&navigator.vibrate(80);window.F2C_say&&F2C_say(String(n))}
  if(whole===10&&REST.total>15&&!REST.beeped[10]){REST.beeped[10]=1;window.F2C_say&&F2C_say("10 seconds")}
  if(left<=0){if(!REST.beeped[0]){REST.beeped[0]=1;window.F2C_say&&F2C_say("Go");beep(1320,0.6,0.9);navigator.vibrate&&navigator.vibrate([200,80,200])}ACTIVE.lastRest=REST.total;endRest();b.classList.add("go");setTimeout(()=>b.classList.remove("go"),1500);return}
  const pct=Math.max(0,Math.min(100,100*left/REST.total));
  rest=`<div class="rest"><span class="label">Rest</span><b class="${whole<=3?"last":""}">${mmss(left)}</b><div class="restbar"><i style="width:${pct}%"></i></div><button type="button" data-r="minus" aria-label="15 seconds less">−15</button><button type="button" data-r="plus" aria-label="15 seconds more">+15</button><button type="button" data-r="skip">Skip</button><button type="button" data-r="voice" aria-label="Spoken countdown ${window.F2C_voiceOn&&F2C_voiceOn()?"on":"off"}">${window.F2C_voiceOn&&F2C_voiceOn()?"🔊":"🔇"}</button></div>`}
 else{const setT=Math.round((Date.now()-(ACTIVE.setStart||ACTIVE.start))/1000);rest=`<div class="rest idle"><span class="label">This set</span><b>${mmss(setT)}</b><span class="muted small">Check off the set when you finish it.</span></div>`}
 const html=`${wt}${rest}<button type="button" class="btn small fin" data-r="finish">Done ✓</button>`;
 if(b._h!==html){b.innerHTML=html;b._h=html}}
function start(k,mode){audio();beep(660,0.08,0.2);const now=Date.now();S()[k]={start:now};ACTIVE={k,start:now,setStart:now,step:0,mode:mode||"main"};saveActive();T().touch();keepAwake(true);tick();redraw()}
function resume(k){const s=S()[k];if(!s||!s.end)return start(k);audio();beep(660,0.08,0.2);const now=Date.now();
 const ps=s.prevSec||0;s.parts=(s.parts||[]).concat([{end:s.end,sec:s.sec-ps}]);s.prevSec=s.sec;delete s.end;
 ACTIVE={k,start:now,setStart:now,step:0,part:s.parts.length+1,mode:"main"};saveActive();T().touch();keepAwake(true);tick();redraw()}
/* v2.53.3: o.noAsk finishes without the "Done with this workout?" question (every set of the part is logged) */
function finish(at,o){if(!ACTIVE)return;if(!at&&!(o&&o.noAsk)&&!confirm("Done with this workout?"))return;const s=S()[ACTIVE.k]||{},now=at||Date.now(),L=T().LOG();if(at)s.autoClosed=1;
 const keys=Object.keys(L).filter(k=>k.startsWith(ACTIVE.k+"|")&&L[k].done&&!/\|w\d+$/.test(k));let lb=0;
 keys.forEach(k=>{const info=(window.F2C_KI||{})[k]||{};lb+=window.F2C_setLoad?F2C_setLoad(info.ex||k.split("|")[2],L[k],info.range):0});
 const rests=s.rests||[];Object.assign(s,{start:s.parts&&s.parts.length?s.start:ACTIVE.start,end:now,sec:(s.prevSec||0)+Math.round(elapsedMs(ACTIVE,ACTIVE.paused?Math.min(now,ACTIVE.paused):now)/1000),sets:keys.length,lb:Math.round(lb),avgRest:rests.length?Math.round(rests.reduce((a,b)=>a+b,0)/rests.length):0});
 const fk=ACTIVE.k;S()[ACTIVE.k]=s;ACTIVE=null;REST=null;saveActive();keepAwake(false);T().touch();tick();redraw();if(!at&&window.F2C_wkSummary)setTimeout(()=>F2C_wkSummary(fk),150)}
document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("[data-wkstart],[data-wkam],[data-wkpart],[data-wkendother],[data-wkreset],[data-addset],[data-rmset],[data-addwarm],[data-rmwarm],[data-rmex],[data-addex],[data-addsug],[data-sugdone],[data-asksug]");if(!t)return;
 const r=R(),w=T().ui.week,day=T().ui.day;
 if(t.dataset.wkstart){start(t.dataset.wkstart);return}
 if(t.dataset.wkpart){resume(t.dataset.wkpart);return}
 if(t.dataset.wkam){start(t.dataset.wkam,"am");return}
 if(t.dataset.wkendother){if(ACTIVE)finish(Math.min(Date.now(),Math.max(ACTIVE.setStart||0,ACTIVE.start)+60e3));const s0=S()[t.dataset.wkendother];s0&&s0.end?resume(t.dataset.wkendother):start(t.dataset.wkendother);return}
 if(t.dataset.wkreset){if(confirm("Clear the time for this workout and start over?")){delete S()[t.dataset.wkreset];T().touch();redraw()}return}
 if(t.dataset.addwarm){r.warmSets=r.warmSets||{};const k=`w${w}|${day}|${t.dataset.addwarm}`;r.warmSets[k]=Math.min(3,(r.warmSets[k]||0)+1);T().touch();redraw();return}
 if(t.dataset.rmwarm){r.warmSets=r.warmSets||{};const k=`w${w}|${day}|${t.dataset.rmwarm}`,L=T().LOG();delete L[`${k}|w${r.warmSets[k]||1}`];r.warmSets[k]=Math.max(0,(r.warmSets[k]||0)-1);if(!r.warmSets[k])delete r.warmSets[k];T().touch();redraw();return}
 if(t.dataset.addset){r.extraSets=r.extraSets||{};const k=`w${w}|${day}|${t.dataset.addset}`;r.extraSets[k]=(r.extraSets[k]||0)+1;T().touch();redraw();return}
 if(t.dataset.rmset){const k=`w${w}|${day}|${t.dataset.rmset}`;r.extraSets[k]=Math.max(0,(r.extraSets[k]||0)-1);if(!r.extraSets[k])delete r.extraSets[k];T().touch();redraw();return}
 if(t.dataset.rmex){if(!confirm("Remove this exercise?"))return;const a=r.addEx||{},id=t.dataset.rmex;
  if(t.dataset.scope==="all")a.all[day]=(a.all[day]||[]).filter(x=>x.addId!==id);else a.wk[`w${w}|${day}`]=(a.wk[`w${w}|${day}`]||[]).filter(x=>x.addId!==id);T().touch();redraw();return}
 if(t.dataset.addex!=null){const f=t.closest(".addex"),g=n=>(f.querySelector(`[name="${n}"]`)||{}).value||"";const name=g("name").trim();if(!name){f.querySelector('[name="name"]').focus();return}
  addEx({name,sets:+g("sets")||3,reps:g("reps").trim()||"10",rest:g("rest").trim(),notes:""},f.querySelector('[name="scope"]:checked').value);return}
 if(t.dataset.addsug!=null){const q=(window.F2C_X||{}).requests||[];const req=q.find(x=>x.id===t.dataset.req);const ex=req&&req.answer&&(req.answer.exercises||[])[+t.dataset.addsug];if(ex){addEx({name:ex.name,sets:+ex.sets||3,reps:String(ex.reps||"10"),rest:String(ex.rest||""),notes:ex.how||"",why:ex.why||""},t.dataset.scope||"all");t.disabled=true;t.textContent="Added"}return}
 if(t.dataset.sugdone){window.F2C_markApplied&&F2C_markApplied(t.dataset.sugdone);r.sugSeen=(r.sugSeen||[]).concat([t.dataset.sugdone]).slice(-30);T().touch();redraw();return}
 if(t.dataset.asksug!=null){const f=t.closest(".asksug"),txt=f.querySelector("textarea").value.trim(),st=f.querySelector(".status");if(!txt){f.querySelector("textarea").focus();return}
  st.textContent="Sending…";askSug(txt,w,day).then(()=>{st.textContent="Sent to your coach.";redraw()}).catch(e=>{st.textContent=e&&e.code==="read_only"?"Only the athlete or parent can ask.":"Couldn't send. Try again."})}},true);
window.F2C_addEx=(ex,scope)=>addEx(ex,scope);
function addEx(ex,scope){const r=R(),w=T().ui.week,day=T().ui.day;r.addEx=r.addEx||{all:{},wk:{}};r.addEx.all=r.addEx.all||{};r.addEx.wk=r.addEx.wk||{};
 ex.addId="x"+Date.now().toString(36)+Math.random().toString(36).slice(2,6);if(scope==="all")(r.addEx.all[day]=r.addEx.all[day]||[]).push(ex);else (r.addEx.wk[`w${w}|${day}`]=r.addEx.wk[`w${w}|${day}`]||[]).push(ex);T().touch();redraw()}

/* ---------- ask the coach what to add ---------- */
async function askSug(goal,w,day){const r=R(),a=r.a||{},d=T().dayPlan(day),p=r.plan||{};
 const today=((d&&d.exercises)||[]).map(x=>`${x.name} ${x.sets}x${x.reps}`).join("; ")||"rest day";
 const week=(p.days||[]).map(x=>`${x.day||x.title}: ${(x.exercises||[]).map(e=>e.name).join(", ")}`).join("\n").slice(0,2500);
 const prompt=`An athlete wants to add something to their training. Suggest 1 to 3 exercises they can add.
WHAT THEY WANT TO WORK ON: ${goal}
DAY: ${day}, week ${w}. TODAY'S PLAN: ${today}
THEIR WEEK:\n${week}
ATHLETE: age ${a.age||"?"}, sex ${a.sex||"?"}, goals ${a.goals||a.goal||"?"}, equipment ${a.equipment||"?"}, injuries ${a.injuries||"none listed"}, phase ${T().phaseOf(w)||"?"}.
Pick moves that fit their equipment and injuries, don't wreck recovery for the rest of the week, and match the goal (for VO2 max: intervals such as 4 x 4 min hard / 3 min easy, or Zone 2). Say how hard to go in plain words.
Reply with ONLY JSON: {"exercises":[{"name":"short exercise name (put the machine in the name, e.g. Rowing machine intervals)","sets":n,"reps":"reps, or time like 4 min","rest":"rest between sets, e.g. 90 s or 3 min","how":"one line: how to do it and how hard","why":"one short line tied to their goal","when":"which day or days to do it"}],"note":"one or two sentences of advice"}`;
 return F2C_submit("question",prompt,{meta:{kind:"suggest",goal:goal.slice(0,200),day,w}})}

/* ---------- add-exercise tools under the day ---------- */
const COMMON=["Rowing machine intervals","Rowing machine steady (Zone 2)","Assault bike intervals","Incline treadmill walk","Stair climber","Jump rope","Sled push","Farmer's carry","Dumbbell bench press","Incline dumbbell press","Cable row","Lat pulldown","Pull-up","Push-up","Dumbbell curl","Cable triceps pushdown","Lateral raise","Face pull","Leg press","Romanian deadlift","Bulgarian split squat","Hip thrust","Leg curl","Calf raise","Hanging leg raise","Plank","Pallof press"];
window.F2C_wkTools=function(w,day){const X=window.F2C_X||{},r=R(),seen=r.sugSeen||[];
 const sug=(X.requests||[]).filter(q=>q.type==="question"&&q.meta&&q.meta.kind==="suggest"&&!seen.includes(q.id));
 const pend=sug.filter(q=>q.status==="new"||q.status==="working"),ans=sug.filter(q=>q.status==="answered"&&q.answer&&Array.isArray(q.answer.exercises));
 let h=ans.map(q=>`<div class="sheet sugbox"><span class="label">Coach suggestions · ${esc(q.meta.goal||"")}</span>${q.answer.note?`<p>${esc(q.answer.note)}</p>`:""}
  ${q.answer.exercises.map((x,i)=>`<div class="sugex"><div><b>${esc(x.name)}</b> <span class="muted">${esc(x.sets||"")} × ${esc(x.reps||"")}${x.rest?" · rest "+esc(x.rest):""}${x.when?" · "+esc(x.when):""}</span>${x.how?`<p class="small">${esc(x.how)}</p>`:""}${x.why?`<p class="muted small">${esc(x.why)}</p>`:""}</div>
   <div class="row"><button type="button" class="btn small primary" data-addsug="${i}" data-req="${esc(q.id)}" data-scope="all">Add every ${esc(day)}</button><button type="button" class="btn small" data-addsug="${i}" data-req="${esc(q.id)}" data-scope="wk">Just this week</button></div></div>`).join("")}
  <div class="nav"><span></span><button type="button" class="linkbtn small" data-sugdone="${esc(q.id)}">Done with these</button></div></div>`).join("");
 if(pend.length)h+=`<div class="note gold">Your coach is picking exercises for "${esc(pend[0].meta.goal||"")}". Usually within 3 hours; they'll show up here.</div>`;
 h+=`<details class="sheet addbox"><summary><b>+ Add an exercise</b> <span class="muted small">browse 876, type one, or ask your coach</span></summary>
  <button type="button" class="libopenbtn" data-libopen><svg viewBox="0 0 24 24" class="wic"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><div><b>Browse the exercise library</b><span>876 exercises with photos and steps · search by muscle or equipment</span></div></button>
  <div class="addex"><h4 class="sect">Or type one in</h4><datalist id="exlist">${COMMON.map(n=>`<option value="${esc(n)}">`).join("")}</datalist>
   <label class="field"><span class="flabel">Exercise</span><input name="name" list="exlist" placeholder="e.g. Rowing machine intervals"></label>
   <div class="row3"><label class="field"><span class="flabel">Sets</span><input name="sets" inputmode="numeric" value="3"></label><label class="field"><span class="flabel">Reps or time</span><input name="reps" placeholder="10 or 4 min"></label><label class="field"><span class="flabel">Rest</span><input name="rest" placeholder="90 s"></label></div>
   <div class="row"><label class="small"><input type="radio" name="scope" value="all" checked> Every ${esc(day)}</label><label class="small"><input type="radio" name="scope" value="wk"> Just this week</label></div>
   <div class="nav"><span></span><button type="button" class="btn primary small" data-addex>Add</button></div></div>
  <div class="asksug"><h4 class="sect">Not sure what to add?</h4><label class="field"><span class="flabel">What do you want to work on?</span><textarea rows="2" placeholder="e.g. More cardio to raise my VO2 max"></textarea></label><div class="nav"><span class="status small"></span><button type="button" class="btn small" data-asksug>Ask my coach</button></div></div></details>`;
 return h};

const st=document.createElement("style");st.textContent=`.setbtns{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center}.linkbtn.danger{color:#b91c1c}
.wkgo{width:100%;font-size:17px;padding:14px}.wkdone{display:grid;gap:2px;padding:10px 12px;border-radius:12px;background:#ecfdf5}.wkdone.run{background:#eff6ff}.wkdone b{font-size:18px}
.settime{grid-column:1/-1;justify-self:end;font-size:12px;color:#64748b;margin-top:-4px}
.wkbar2{position:fixed;left:8px;right:8px;bottom:calc(76px + env(safe-area-inset-bottom));z-index:900;display:grid;grid-template-columns:auto 1fr auto;gap:10px;align-items:center;background:#0f172a;color:#f8fafc;border-radius:16px;padding:10px 12px;box-shadow:0 10px 30px rgba(0,0,0,.35);max-width:720px;margin:0 auto}
.wkbar2 .label{color:#94a3b8;font-size:11px;display:block}.wkbar2 b{font-size:22px;font-variant-numeric:tabular-nums;line-height:1.1}
.wkbar2 .rest{display:grid;grid-template-columns:auto auto auto auto;grid-template-areas:"l t t t" "b b b b" "m p s s";gap:4px 6px;align-items:center}.wkbar2 .rest .label{grid-area:l}.wkbar2 .rest b{grid-area:t;font-size:28px}.wkbar2 .rest b.last{color:#fbbf24}
.wkbar2 .wktime{position:relative}.wkpbtns{display:flex;gap:4px;flex-wrap:wrap}.wkpbtn{display:block;margin-top:4px;font-size:.75rem;font-weight:700;padding:4px 8px;border-radius:999px;border:1px solid var(--line);background:transparent;color:inherit;white-space:nowrap}.wkbar2 .rest.paused b{color:#f59e0b}
.wkbar2 .rest.idle{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 8px}.wkbar2 .rest.idle>*{grid-area:auto}.wkbar2 .rest.idle .muted{flex-basis:100%;font-size:.8rem}.wkbar2 .rest.idle b{font-size:22px}.wkbar2 .rest.idle .muted{color:#94a3b8}
.restbar{grid-area:b;height:6px;border-radius:3px;background:#334155;overflow:hidden}.restbar i{display:block;height:100%;background:#22d3ee;transition:width .2s linear}.rest.work .restbar i{background:#f97316}.rest.work [data-r=wstop]{grid-area:s;background:#1e293b;color:#fff;border:0;border-radius:8px;padding:6px 8px;font-weight:600}
.wkbar2 .rest button{background:#1e293b;color:#f8fafc;border:0;border-radius:8px;padding:6px 8px;font-weight:600}.wkbar2 .rest [data-r=skip]{grid-area:s}
.wkbar2 .fin{background:#22c55e;color:#04210f;border:0}.wkbar2.go{animation:wkgo 1.5s}@keyframes wkgo{0%,40%{background:#16a34a}100%{background:#0f172a}}
body:has(#wkbar) main,body:has(#wkbar) #planPanel{padding-bottom:150px}
.addbox summary{cursor:pointer;list-style:none}.addex,.asksug{display:grid;gap:8px;margin-top:10px}.row3{display:grid;grid-template-columns:1fr 1.3fr 1fr;gap:8px}
.sugex{display:grid;gap:6px;padding:10px 0;border-top:1px solid var(--line,#e2e8f0)}.sugex p{margin:2px 0}`;document.head.appendChild(st);

addEventListener("load",()=>{setTimeout(()=>{try{load();if(ACTIVE){keepAwake(true);tick()}}catch(e){}},1500)});
})();

/* ===== KOT warm-ups as separate moves, where you train today, equipment, interval timer ===== */
(function(){
const T=()=>window.F2C_T,R=()=>T().rec();
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const yt=q=>"https://www.youtube.com/results?search_query="+encodeURIComponent(q+" shorts");
/* Knees Over Toes (ATG) routines. Shoulder trio from ATG shoulder ability; knee flow from the ATG group class. */
const KOT={
 shoulder:[["External rotation (band or light dumbbell)","Elbow at your side or propped on your knee. Rotate out, take 4 seconds back in.","ATG external rotation",null,"External_Rotation"],
  ["Powell raise","Lie on your side on an incline bench, raise a light dumbbell out and up. Rear shoulder.","Powell raise",["Side-lying rear raise on the floor","No bench: lie on your side on the floor and raise a light dumbbell out and up toward the ceiling. Same rear shoulder work.","side lying rear delt raise","Dumbbell_Lying_One-Arm_Rear_Lateral_Raise"],"Dumbbell_Lying_One-Arm_Rear_Lateral_Raise"],
  ["Trap-3 raise","Chest on an incline bench, thumbs up, raise both arms at a 45° angle in a Y. Lower traps.","trap 3 raise",["Bent-over Y raise","No bench: hinge at the hips with a flat back, thumbs up, raise both arms in a Y. Light weight or none.","bent over Y raise",null]]],
 knee:[["Backward walk (or backward sled)","3 to 5 min. No sled: walk backward up the stairs holding the rail. Coming down, alternate: backward one trip, forward the next (slow, about 2 sec a step, hand on the rail). Log trips: one trip = up and back down.","backward sled drag",null,"Backward_Drag"],
  ["Tibialis raise","Back against a wall, heels 1 to 2 ft out, lift your toes. 15 to 25 reps.","tibialis raise"],
  ["Calf raise on a step or slant","Lower to a full stretch and hold 2 seconds at the bottom, then rise all the way up onto your toes. 15 to 20 reps. Bodyweight is fine; add weight when 20 gets easy.","slant calf raise",null,"Rocking_Standing_Calf_Raise"],
  ["ATG split squat (bodyweight)","Front foot up on a step, knee travels past the toes, back knee to the floor. 8 each leg. Put the reps for one leg.","ATG split squat",null,"Split_Squats"],
  ["Back extension, 2-sec hold","Squeeze glutes at the top. 8 reps. No rounding with weight.","back extension 2 second hold",["Superman hold, 2 sec","No bench: lie face down, arms overhead. Lift your chest, arms and legs, squeeze your glutes, hold 2 seconds. 8 to 12 reps.","superman exercise","Superman"],"Hyperextensions_Back_Extensions"]]};
/* v2.30.4: a KOT move can have a no-equipment option (rec.kotAlt[slug of the main name]=1) and a photo from the exercise library */
const kotAltOn=nm=>{try{return !!((window.F2C_T.rec().kotAlt||{})[window.F2C_T.slug(nm)])}catch(e){return false}};
const kotItem=x=>{const alt=x[3],on=alt&&kotAltOn(x[0]),src=on?alt:x;return {name:src[0],how:src[1],q:src[2],lib:on?alt[3]:x[4],main:x[0],alt:alt?alt[0]:"",altOn:!!on,kot:true}};
function items(ex){const n=String(ex.name||""),l=n.toLowerCase();
 if(/kot|knees over toes|atg/.test(l)&&/shoulder/.test(l))return KOT.shoulder.map(kotItem);
 /* v2.61.2: "KOT knee warm-up (short): backward walk, ..." does only the moves it names; the others are main exercises that day */
 if(/kot|knees over toes|atg/.test(l)&&/knee|leg|lower/.test(l)){const all=KOT.knee,list=n.indexOf(":")>0?l.slice(l.indexOf(":")+1):"";
  const pick=/\(short\)/.test(l)&&list?all.filter((x,i)=>[/backward/,/tibialis/,/calf/,/split squat/,/back extension|superman/][i].test(list)):all;return (pick.length?pick:all).map(kotItem)}
 if(!/warm.?up|cool.?down|mobility/.test(l)||n.indexOf(":")<0)return null;
 const parts=n.slice(n.indexOf(":")+1).split(/,|;|\band then\b|\bthen\b/i).map(s=>s.trim()).filter(Boolean);
 return parts.length>1?parts.map(p=>({name:p.charAt(0).toUpperCase()+p.slice(1),how:"",q:p})):null}
/* v2.30.2: stopwatch for timed warm-up moves (backward walk). Beeps at 3 and 5 minutes; Stop fills the next empty round's minutes and checks it off. */
/* v2.30.3: stairs for the backward walk. Steps on your staircase is saved once per person (rec.stairSteps); each round can log trips
   (one trip = up and back down). Steps = trips x stairs x 2. */
const stairN=()=>{try{return +(window.F2C_T.rec().stairSteps)||0}catch(e){return 0}};
function stairTot(keys,L){const n=stairN();let trips=0,rounds=0;keys.forEach(k=>{const t=+((L[k]||{}).trips)||0;if(t){trips+=t;rounds++}});return {n,trips,rounds,steps:trips*n*2}}
function stairTxt(keys,L){const x=stairTot(keys,L);return x.n&&x.trips?`${x.trips} trip${x.trips>1?"s":""} × ${x.n} steps × 2 (up and down) = <b>${x.steps.toLocaleString("en-US")} steps</b>`:x.trips?"Put in your stair count to see total steps.":""}
function stairLine(keys,L){return `<label class="small stairs">Stair count <input class="warmwt" type="number" inputmode="numeric" min="1" step="1" data-stairs="1" value="${stairN()||""}" placeholder="14" aria-label="Steps on your staircase"></label><span class="small stairtot" data-stairtot="${esc(keys.join(","))}">${stairTxt(keys,L)}</span>`}
const stairUpd=()=>{try{const L=window.F2C_T.LOG();document.querySelectorAll("[data-stairtot]").forEach(p=>p.innerHTML=stairTxt(p.dataset.stairtot.split(","),L))}catch(e){}};
document.addEventListener("input",e=>{const t=e.target;if(!t||!t.matches)return;
 if(t.matches("[data-stairs]")){const r=window.F2C_T.rec();if(t.value)r.stairSteps=+t.value;else delete r.stairSteps;window.F2C_T.touch();stairUpd()}
 else if(t.matches('[data-f="trips"]'))setTimeout(stairUpd,0)});
(function(){const st=document.createElement("style");st.textContent=`.warmtrips,.warmreps{margin-top:4px}.kotalt{display:block;margin-top:6px;text-align:left}.warmrow .libthumb{float:left;width:48px;height:48px;margin:0 8px 4px 0}.stairs{display:inline-flex;align-items:center;gap:6px}.stairs .warmwt{width:58px}.stairtot{flex-basis:100%;color:var(--muted)}
.warmrow.wr2{display:block;padding:8px 0}.wrhead{display:grid;grid-template-columns:56px 1fr;column-gap:10px;align-items:start;line-height:1.25;margin-bottom:8px}.wrhead>*{grid-column:2}.wrhead>.libthumb{grid-column:1;grid-row:1 / span 3}.wrhead:not(:has(.libthumb)){display:block}.wrhead b{font-size:1rem}.wrhead>a{justify-self:start}.warmrow.wr2 .libthumb{float:none;width:56px;height:56px;margin:0;flex:none}
.wrhow{margin:2px 0 0;font-size:.84rem;color:var(--muted);line-height:1.35}
.wrgrid{display:grid;grid-template-columns:auto repeat(var(--r),minmax(54px,1fr));gap:6px 8px;align-items:center}.wrgrid .warmwt{width:100%;margin:0;min-width:0;height:40px}.wrlbl{font-size:.8rem;font-weight:600;color:var(--muted);white-space:nowrap}.wrcolh{font-size:.72rem;color:var(--muted);text-align:center}.wrgrid .chk{justify-self:center}
.wrfoot{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin-top:8px}.wrfoot .bwtimer{flex:none}`;document.head.appendChild(st)})();
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-bwmode]");if(!b)return;const T=window.F2C_T,r=T.rec();if(r.bwMode==="sled")delete r.bwMode;else r.bwMode="sled";T.touch();const y=scrollY;T.show("workouts");requestAnimationFrame(()=>scrollTo(0,y))});
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-kotalt]");if(!b)return;const T=window.F2C_T,r=T.rec(),k=T.slug(b.dataset.kotalt);r.kotAlt=r.kotAlt||{};if(r.kotAlt[k])delete r.kotAlt[k];else r.kotAlt[k]=1;T.touch();const y=scrollY;T.show("workouts");requestAnimationFrame(()=>scrollTo(0,y))});
let BWT=null,BAC=null;const bmm=s=>{s=Math.max(0,Math.round(s));return Math.floor(s/60)+":"+String(s%60).padStart(2,"0")};
const bbeep=(f,d)=>{try{BAC=BAC||new (window.AudioContext||window.webkitAudioContext)();if(BAC.state==="suspended")BAC.resume();const o=BAC.createOscillator(),g=BAC.createGain(),t=BAC.currentTime;o.type="square";o.frequency.value=f;o.connect(g);g.connect(BAC.destination);g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(0.4,t+0.01);g.gain.exponentialRampToValueAtTime(0.0001,t+d);o.start(t);o.stop(t+d+0.02)}catch(x){}};
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-bwt]");if(!b)return;
 if(BWT&&BWT.keys===b.dataset.bwt){const sec=(Date.now()-BWT.start)/1000;clearInterval(BWT.iv);BWT=null;
  const mins=Math.max(0.5,Math.round(sec/30)/2),keys=b.dataset.bwt.split(","),inps=keys.map(k=>document.querySelector(`input[data-k="${CSS.escape(k)}"][data-f="min"]`)).filter(Boolean);
  const inp=inps.find(i=>!i.value)||inps[inps.length-1];
  if(inp){inp.value=String(mins);inp.dispatchEvent(new Event("input",{bubbles:true}));const c=document.querySelector(`input[data-k="${CSS.escape(inp.dataset.k)}"][data-f="done"]`);if(c&&!c.checked){c.checked=true;c.dispatchEvent(new Event("change",{bubbles:true}))}}
  b.textContent="▶ Start timer";return}
 if(BWT)clearInterval(BWT.iv);bbeep(660,0.15);
 BWT={keys:b.dataset.bwt,start:Date.now(),beeped:{}};
 BWT.iv=setInterval(()=>{if(!BWT)return;const sec=(Date.now()-BWT.start)/1000,el=document.querySelector(`[data-bwt="${CSS.escape(BWT.keys)}"]`);if(el)el.textContent="■ Stop · "+bmm(sec);
  [180,300].forEach(t=>{if(sec>=t&&!BWT.beeped[t]){BWT.beeped[t]=1;bbeep(880,0.25);setTimeout(()=>bbeep(880,0.25),350)}})},500);
 b.textContent="■ Stop · 0:00"});
/* v2.30.6: which move a warm-up log key belongs to (key k = move index x rounds + round), and the move name saved on each entry,
   so the 3D body counts the muscles of each KOT move */
window.F2C_warmItems=ex=>items(ex);
window.F2C_warmMove=function(exName,sets,k){const it=items({name:exName});if(!it||!k)return null;const rounds=Math.max(1,Math.min(6,parseInt(sets)||1)),i=Math.floor((k-1)/rounds);return it[i]?it[i].name:null};
const saveMv=e=>{const t=e.target;if(!t||!t.dataset||!t.dataset.k)return;const row=t.closest(".warmrow");if(!row)return;const b=row.querySelector(":scope > div > b");if(!b)return;
 try{const L=window.F2C_T.LOG(),v=L[t.dataset.k];if(v&&v.mv!==b.textContent){v.mv=b.textContent;window.F2C_T.touch()}}catch(x){}};
document.addEventListener("input",saveMv);document.addEventListener("change",saveMv);
window.F2C_warmRows=function(ex,w,day,s,n,L){const it=items(ex);if(!it)return null;
 const rounds=Math.max(1,Math.min(6,n));let h=`<p class="muted small warmhint">${rounds>1?rounds+" rounds. Put in weight and reps, then check off each move.":"Check off each move as you do it."}${ex.reps?" "+esc(ex.reps):""}${ex.tempo?" · "+esc(ex.tempo):""}</p>`;
 const lastWt=(k,f)=>{f=f||"wt";for(let pw=w;pw>=1;pw--)for(const dd of ["Sun","Sat","Fri","Thu","Wed","Tue","Mon"]){if(pw===w&&dd===day)continue;const pv=L[`w${pw}|${dd}|${s}|${k}`];if(pv&&pv[f])return pv[f]}return ""};
 const sled=(()=>{try{return window.F2C_T.rec().bwMode==="sled"}catch(e){return false}})();
 it.forEach((m,i)=>{const arm=/rotation|raise|dumbbell|curl|press|row/i.test(m.name)&&!/tibialis|calf/i.test(m.name),noWt=/backward walk|tibialis|superman/i.test(m.name),timed=/backward walk/i.test(m.name),reps=m.kot&&!timed,leg=/split squat|lunge|single.?leg/i.test(m.name);const rk=[];
  /* v2.34: one compact grid per move. Left column says what goes in the boxes; one column per round. */
  const rows=[];const cell=(f,key,v,ph,lbl,step,mode)=>`<input class="warmwt" type="number" inputmode="${mode||"numeric"}" min="0" step="${step||1}" data-k="${key}" data-f="${f}" value="${esc(v[f]||"")}" placeholder="${esc(ph)}" aria-label="${esc(m.name)} ${lbl}">`;
  const R=[];for(let r=1;r<=rounds;r++){const k=i*rounds+r,key=`w${w}|${day}|${s}|${k}`,v=L[key]||{};(window.F2C_KI=window.F2C_KI||{})[key]={ex:m.name,range:ex.reps||"",sets:rounds,rest:"20 s"};rk.push(key);R.push({r,k,key,v})}
  const rr=rounds>1?` round `:"";
  if(timed){rows.push(["Minutes",R.map(x=>cell("min",x.key,x.v,lastWt(x.k,"min")||"min",rr+x.r+" minutes",0.5,"decimal"))]);
   rows.push(sled?["Feet",R.map(x=>cell("ft",x.key,x.v,lastWt(x.k,"ft")||"ft",rr+x.r+" feet pulled",5))]:["Trips",R.map(x=>cell("trips",x.key,x.v,lastWt(x.k,"trips")||"trips",rr+x.r+" trips up and down the stairs"))])}
  else if(!noWt)rows.push([arm?"lb each":"lb",R.map(x=>cell("wt",x.key,x.v,lastWt(x.k)||"BW",rr+x.r+" weight in pounds, blank for bodyweight",2.5,"decimal"))]);
  if(reps)rows.push([leg?"Reps/leg":"Reps",R.map(x=>cell("reps",x.key,x.v,lastWt(x.k,"reps")||"reps",rr+x.r+" reps"))]);
  rows.push(["Done",R.map(x=>`<label class="chk"><input type="checkbox" data-k="${x.key}" data-f="done" ${x.v.done?"checked":""}><span class="sr">${esc(m.name)}, round ${x.r} done</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg></label>`)]);
  const grid=`<div class="wrgrid" style="--r:${rounds}">${rounds>1?`<span></span>${R.map(x=>`<span class="wrcolh">Round ${x.r}</span>`).join("")}`:""}${rows.map(([l,c])=>`<span class="wrlbl">${l}</span>${c.join("")}`).join("")}</div>`;
  const ph=m.lib&&window.F2C_libImgBtn?F2C_libImgBtn(m.lib,m.name):"";
  const tbtn=timed?`<button type="button" class="btn small bwtimer" data-bwt="${esc(rk.join(","))}">${BWT&&BWT.keys===rk.join(",")?"■ Stop · "+bmm((Date.now()-BWT.start)/1000):"▶ Timer"}</button>`:"";
  const extra=timed?`<div class="wrfoot">${tbtn}${sled?`<span class="small muted">Sled: feet per round.</span>`:stairLine(rk,L)}<button type="button" class="linkbtn small" data-bwmode>${sled?"Using stairs?":"Using a sled?"}</button></div>`:"";
  h+=`<div class="warmrow wr2"><div class="wrhead">${ph}<b>${esc(m.name)}</b> <a class="small" href="${esc(yt(m.q))}" target="_blank" rel="noopener">▶ How</a>${m.how?`<p class="wrhow">${esc(m.how)}</p>`:""}</div>${grid}${extra}${m.alt?`<button type="button" class="linkbtn small kotalt" data-kotalt="${esc(m.main)}">${m.altOn?"⇄ Back to "+esc(m.main):"⇄ No equipment? Use "+esc(m.alt)}</button>`:""}</div>`});
 return h};

/* ---------- where you're training today ---------- */
const WHERE=[["usual","My usual spot"],["gym","Full gym"],["limited","Hotel or limited"],["notrack","No track today"]];
const kd=()=>`w${T().ui.week}|${T().ui.day}`;
window.F2C_where=()=>{const r=R();return (r&&r.where&&r.where[kd()])||"usual"};
window.F2C_whereA=function(a){const m=F2C_where();a=a||{};
 if(m==="gym")return Object.assign({},a,{location:"commercial gym"});
 if(m==="limited")return Object.assign({},a,{location:"home",equip:["Bodyweight only / no equipment","Adjustable dumbbells","Resistance bands"],equipNotes:""});
 if(m==="notrack")return Object.assign({},a,{equip:(a.equip||[]).filter(x=>!/track/i.test(x))});
 return a};
const EQUIP=["Bodyweight only / no equipment","Barbell + plates","Power rack / squat rack","Adjustable dumbbells","Fixed dumbbells","Adjustable bench","Cable machine / functional trainer","Pull-up bar","Dip station","Leg press","Hack squat","Leg curl machine","Leg extension machine","Smith machine","Kettlebells","Resistance bands","Suspension trainer (TRX)","Weighted sled","Rower","Bike / air bike","Treadmill","Track or field access","Back extension / GHD","Plate-loaded machines (general)"];
window.F2C_whereBox=function(w,day){const r=R();if(!r)return "";const m=F2C_where(),a=r.a||{},d=T().dayPlan(day),track=((d&&d.exercises)||[]).some(x=>/sprint|\b\d{3}\s*m\b|track|ladder|strides/i.test(x.name));
 const opts=WHERE.filter(([k])=>k!=="notrack"||track);
 const lbl=(WHERE.find(([k])=>k===m)||[,"My usual spot"])[1];
 return `<details class="wherebox"${m!=="usual"?" open":""}><summary class="small"><span class="label">Training at</span> <b>${esc(lbl)}</b> <span class="muted">· change</span></summary><div class="seg">${opts.map(([k,l])=>`<button type="button" data-where="${k}" aria-pressed="${m===k}">${l}</button>`).join("")}</div>
  ${m!=="usual"?`<p class="small">${m==="gym"?"Every exercise below now shows gym options. Tap one to use it today only; your plan stays the same.":m==="limited"?"Options below use only body weight, dumbbells and bands. Today only.":"Track work below shows options for a field, street, hill, bike or rower. Today only."}</p>`:""}
  <details class="eqbox"><summary class="small">My equipment (${(a.equip||[]).length} items) · update it</summary><div class="eqgrid">${EQUIP.map(x=>`<label class="small"><input type="checkbox" value="${esc(x)}" ${(a.equip||[]).includes(x)?"checked":""}> ${esc(x)}</label>`).join("")}</div>
   <label class="field"><span class="flabel">Anything else</span><input name="eqnotes" value="${esc(a.equipNotes||"")}" placeholder="e.g. 50 lb kettlebell, landmine"></label>
   <div class="nav"><span class="status small"></span><button type="button" class="btn small primary" data-eqsave>Save equipment</button></div>
   <p class="muted small">Saving updates your swap options right away and asks your coach to adjust (not rewrite) your plan for the change.</p></details></details>`};

/* ---------- interval (work) timer for timed moves like 4 x 4 min ---------- */
function workSec(reps){const r=String(reps||"").toLowerCase();let m;if((m=r.match(/(\d+(?:\.\d+)?)\s*min/)))return Math.round(+m[1]*60);if((m=r.match(/(\d+)\s*(s|sec)/)))return +m[1];return 0}
window.F2C_workBtn=(ex,s)=>{const sec=workSec(ex.reps);if(!sec||sec<20)return "";return `<button type="button" class="btn small workgo" data-work="${esc(s)}" data-sec="${sec}">▶ Start ${Math.floor(sec/60)}:${String(sec%60).padStart(2,"0")} interval</button>`};

document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("[data-where],[data-eqsave],[data-work]");if(!t)return;const r=R();
 if(t.dataset.where){r.where=r.where||{};if(t.dataset.where==="usual")delete r.where[kd()];else r.where[kd()]=t.dataset.where;T().touch();const y=scrollY;T().show("workouts");requestAnimationFrame(()=>scrollTo(0,y));return}
 if(t.dataset.eqsave!=null){const box=t.closest(".eqbox"),st=box.querySelector(".status");const eq=[...box.querySelectorAll('input[type=checkbox]:checked')].map(x=>x.value),notes=box.querySelector('[name=eqnotes]').value.trim();
  r.a=r.a||{};const changed=JSON.stringify(eq)!==JSON.stringify(r.a.equip||[])||notes!==(r.a.equipNotes||"");if(!changed){st.textContent="No change.";return}
  r.a.equip=eq;r.a.equipNotes=notes;T().touch();st.textContent="Saved. Asking your coach to adjust your plan…";
  Promise.resolve(T().build&&T().build(false)).then(()=>{st.textContent="Saved. Your coach will adjust your plan within about 3 hours."}).catch(()=>{st.textContent="Saved. Swap options are updated."});return}
 if(t.dataset.work){window.F2C_startWork&&F2C_startWork(t.dataset.work,+t.dataset.sec,t)}},true);

const st=document.createElement("style");st.textContent=`.setrow.warmset .sn{color:var(--warn,#d97706);font-weight:800}.setrow.warmset{opacity:.92}.warmlbl{align-self:center}.chk:has(input:checked){background:var(--ok);border-color:var(--ok)}.chk:has(input:checked) svg{stroke:#fff}.warmrow{display:grid;grid-template-columns:1fr auto;gap:10px;align-items:center;padding:8px 0;border-top:1px solid var(--line,#e2e8f0)}.warmrow p{margin:2px 0 0}.warmchk{display:flex;gap:6px}.warmcol{display:flex;flex-direction:column;align-items:center;gap:4px}.warmwt{width:44px;padding:6px 2px;border:1px solid var(--line);border-radius:8px;background:transparent;color:var(--ink);font:inherit;font-size:.95rem;font-weight:700;text-align:center}.warmunit{margin-top:4px}.warmwt::-webkit-inner-spin-button,.warmwt::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}.warmwt{-moz-appearance:textfield}.warmhint{margin:4px 0}
.wherebox{display:grid;gap:8px;margin:8px 0 12px}.wherebox .seg{display:flex;flex-wrap:wrap;gap:6px}.wherebox .seg button{border:1px solid var(--line,#cbd5e1);background:#fff;border-radius:999px;padding:6px 12px;font-weight:600}.wherebox .seg button[aria-pressed=true]{background:#0f172a;color:#fff;border-color:#0f172a}
.eqgrid{display:grid;grid-template-columns:1fr 1fr;gap:4px 10px;margin:8px 0}.workgo{margin-top:6px}`;document.head.appendChild(st);
})();

/* ===== v2.32 Rowing machine: minutes and total strokes per session (log fields "min" and "strokes"); strokes per minute shown =====
   The workout timer still records the session time; the minutes box is for what you actually rowed. */
window.F2C_cardioBoxes=function(ex,key,v){if(!/\b(rower|rowing|row machine|erg)\b/i.test(ex.name||"")||/sprint|\bcable|seated cable|dumbbell|barbell/i.test(ex.name||""))return "";
 const spm=(+v.min&&+v.strokes)?Math.round(v.strokes/v.min):0;
 const W=whoopFor(key,/row|erg/i),wl=W?`<div class="whoopline"><b>WHOOP</b> ${esc(W.sp||"workout")} ${Math.round((new Date(W.e)-new Date(W.s))/6e4)} min${W.av?` · avg ${W.av} / max ${W.mx} bpm`:""}${W.st!=null?` · strain ${W.st}`:""}${W.kc?` · ${W.kc} cal`:""}${W.z?` · ${W.z.map((m,j)=>m&&j>=1?`Z${j} ${m}m`:"").filter(Boolean).join(", ")}`:""}</div>`:"";
 return `<span class="rowbox"><label><span class="sr">Minutes rowed</span><input class="warmwt" type="number" inputmode="decimal" min="0" step="0.5" data-k="${key}" data-f="min" value="${esc(v.min||"")}" placeholder="min"></label><label><span class="sr">Total strokes</span><input class="warmwt" type="number" inputmode="numeric" min="0" step="1" data-k="${key}" data-f="strokes" value="${esc(v.strokes||"")}" placeholder="strokes"></label>${spm?`<small class="spm">${spm} spm</small>`:""}</span>${wl}`};
/* WHOOP workout on the same day as this logged session (sport match first) */
function whoopFor(key,re){try{const W=((window.F2C_X||{}).whoop||{}).workouts||[];if(!W.length)return null;const p=key.split("|"),w=+p[0].slice(1),di=F2C_T.DAYS7.indexOf(p[1]);
 const d=new Date(F2C_T.weekDate(w));d.setDate(d.getDate()+di);const ds=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
 const same=W.filter(x=>x.d===ds);return same.find(x=>re.test(x.sp||""))||null}catch(e){return null}}
window.F2C_whoopFor=whoopFor;
/* v2.35: every WHOOP workout on a plan day (track, sprints, lifting, anything), shown once above the exercises. Rowing also shows on its own row. */
const wfmt=W=>{const mn=Math.round((new Date(W.e)-new Date(W.s))/6e4),z=W.z||[],hard=(z[3]||0)+(z[4]||0)+(z[5]||0),t=new Date(W.s).toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"});
 return `<div class="wdrow"><b>${esc(W.sp||"Workout")}</b> ${t} · ${mn} min${W.av?` · avg ${W.av} / max ${W.mx} bpm`:""}${W.st!=null?` · strain ${W.st}`:""}${W.kc?` · ${W.kc} cal`:""}${z.length?`<div class="wdz">${z.map((m,j)=>`<span class="z${j}">Z${j} ${m||0}m</span>`).join("")}</div><div class="small muted">${hard} min in zones 3 to 5, ${(z[1]||0)+(z[2]||0)} min easy (zones 1 and 2).</div>`:""}</div>`};
window.F2C_whoopDay=function(w,day){try{const W=((window.F2C_X||{}).whoop||{}).workouts||[];if(!W.length)return "";const d=new Date(F2C_T.weekDate(w));d.setDate(d.getDate()+F2C_T.DAYS7.indexOf(day));
 const ds=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"),same=W.filter(x=>x.d===ds).sort((a,b)=>String(a.s).localeCompare(String(b.s)));
 return same.length?`<div class="wdwhoop"><span class="label">WHOOP today</span>${same.map(wfmt).join("")}</div>`:""}catch(e){return ""}};
(function(){const st=document.createElement("style");st.textContent=`.setrow.simple:has(.whoopline){flex-wrap:wrap}.whoopline{flex-basis:100%;order:9;font-size:.8rem;color:var(--muted);margin:6px 0 0 34px}.whoopline b{color:var(--ink)}.setrow.simple .rowbox{display:flex;gap:6px;align-items:center;margin-left:auto;margin-right:8px}.rowbox .warmwt{width:70px}.rowbox .spm{color:var(--muted);font-weight:700}
.wdwhoop{border:1px solid var(--line);border-radius:14px;padding:8px 12px;display:grid;gap:6px;font-size:.88rem}.wdrow+.wdrow{border-top:1px solid var(--line);padding-top:6px}.wdz{display:flex;flex-wrap:wrap;gap:4px;margin:4px 0 2px}.wdz span{font-size:.72rem;font-weight:700;padding:1px 6px;border-radius:6px;background:rgba(148,163,184,.18)}.wdz .z2{background:rgba(59,130,246,.25)}.wdz .z3{background:rgba(52,211,153,.25)}.wdz .z4{background:rgba(251,146,60,.3)}.wdz .z5{background:rgba(239,68,68,.35)}#v-workouts.wkfocus .wdwhoop{display:none}`;document.head.appendChild(st)})();
/* ===== v2.28 How hard to push on cardio (NASM CPT zones + ACSM heart-rate math) =====
   Any rower, bike, run, ski erg, elliptical or interval item gets a box with this athlete's heart-rate targets
   (max HR = 208 - 0.7 x age; resting HR from the last 7 days of WHOOP or other wearable data), stroke rate or cadence,
   the talk test, and how to set a pace on the first session. */
(function(){
const CARDIO=/\b(rower|rowing|row machine|erg\b|bike|cycl|spin|assault|airdyne|treadmill|run|jog|elliptical|stair|ski\s?erg|zone ?2|4x4|4 x 4|interval|hiit|cardio|conditioning)/i;
function restHR(){const W=((window.F2C_X||{}).wear||[]).filter(x=>+x.rhr>30).slice(-7);if(W.length)return Math.round(W.reduce((a,x)=>a+ +x.rhr,0)/W.length);const a=(F2C_T.rec()||{}).a||{};return +a.restingHR||60}
window.F2C_cardioGuide=function(ex){const txt=(ex.name||"")+" "+(ex.notes||"")+" "+(ex.reps||"");if(!CARDIO.test(ex.name||"")||/\b(cable|dumbbell|barbell|upright|seated|t-bar|pendlay|chest-supported|inverted|kettlebell)\b/i.test(ex.name||""))return "";
 if(/sprint|flying|block start|acceleration/i.test(ex.name||"")&&!/row|bike|erg/i.test(ex.name||""))return ""; // track sprints are all-out by design
 const a=(F2C_T.rec()||{}).a||{},age=+a.age||40,mx=Math.round(208-0.7*age),rhr=restHR(),hrr=mx-rhr,p=(lo,hi)=>`${Math.round(lo*mx)} to ${Math.round(hi*mx)}`,k=(lo,hi)=>`${Math.round(rhr+lo*hrr)} to ${Math.round(rhr+hi*hrr)}`;
 const iv=/4x4|4 x 4|interval|hiit|on.*off|x\s?\d+\s?min|rounds?/i.test(txt),row=/rower|rowing|row machine|erg\b/i.test(ex.name||"")&&!/ski/i.test(ex.name||""),bike=/bike|cycl|spin|assault|airdyne/i.test(ex.name||"");
 let L=[];
 if(iv){L.push(`<b>Hard minutes:</b> heart rate ${p(.85,.95)} bpm (85 to 95% of your max of about ${mx}). Breathing hard, only a few words at a time, effort 8 to 9 out of 10. It takes 1 to 2 minutes to climb there; judge by the last 2 minutes of each round.`);
  L.push(`<b>Easy minutes between:</b> about ${p(.6,.7)} bpm. Keep moving slowly; you should be ready to go again when the timer ends.`)}
 else{L.push(`<b>Steady pace (zone 2):</b> heart rate ${k(.6,.7)} bpm, based on your resting heart rate of ${rhr}. You can talk in full sentences but you'd rather not; effort 4 to 5 out of 10. If you can't say a full sentence, slow down.`)}
 if(row)L.push(iv?`<b>Rower:</b> 26 to 30 strokes a minute on the hard minutes, 18 to 20 on the easy ones. Damper 3 to 5. Power comes from the legs, not a faster stroke rate.`:`<b>Rower:</b> 18 to 22 strokes a minute, damper 3 to 5. Hold the same split (time per 500 m) the whole session.`);
 if(bike)L.push(iv?`<b>Bike:</b> 90 to 100 rpm on the hard minutes with enough resistance that your heart rate reaches the target by minute 2; 70 to 80 rpm easy.`:`<b>Bike:</b> 80 to 90 rpm, resistance set so your heart rate sits in the range.`);
 L.push(row?`<b>Your pace:</b> the first time, row by heart rate and note the average split the monitor shows (type it in the Note). Next time, match it; when your heart rate stays lower at that split, take 1 to 2 seconds off.`:`<b>Your pace:</b> go by heart rate the first time and note the speed, watts or level you held. Next time match it; when it feels easier at the same heart rate, go up a little.`);
 L.push(`<span class="muted">Watch your live heart rate on your WHOOP or the machine. Stop for chest pain, dizziness or unusual breathlessness.</span>`);
 return `<details class="cardioguide"><summary>How hard to push</summary><ul>${L.map(x=>`<li>${x}</li>`).join("")}</ul></details>`};
const st=document.createElement("style");st.textContent=`.cardioguide{margin:10px 0;padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:var(--wd-tile,transparent)}.cardioguide summary{font-weight:800;cursor:pointer}.cardioguide ul{margin:8px 0 0;padding-left:18px}.cardioguide li{margin:6px 0;font-size:.9rem;line-height:1.4}`;document.head.appendChild(st);
})();

/* ===== v2.28 History on every exercise: last time on the card, full history across every week and day ===== */
(function(){
const DAYS=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function sessions(s,w,day,L){const S={};for(const k in L){const p=k.split("|");if(p.length<4||p[2]!==s)continue;const sk=p[0]+"|"+p[1];if(sk===`w${w}|${day}`)continue;const v=L[k]||{};if(!(v.wt||v.reps||v.done))continue;(S[sk]=S[sk]||[]).push({n:p[3],v})}
 return Object.keys(S).map(sk=>{const [wk,d]=sk.split("|"),sets=S[sk].sort((a,b)=>{const aw=/^w/.test(a.n),bw=/^w/.test(b.n);return aw!==bw?(aw?-1:1):(parseInt(a.n.replace(/^w/,""))-parseInt(b.n.replace(/^w/,"")))}),at=Math.max(...sets.map(x=>+x.v.at||0));
  return {wk:+wk.slice(1),d,sets,at}}).sort((a,b)=>(b.at-a.at)||(b.wk-a.wk)||(DAYS.indexOf(b.d)-DAYS.indexOf(a.d)))}
function setTxt(x){const v=x.v,wt=v.wt,r=v.reps,t=wt&&r?`${esc(wt)}×${esc(r)}`:wt?`${esc(wt)} lb`:r?`${esc(r)} reps`:"done";return (/^w/.test(x.n)?"W ":"")+t}
function label(se){const dt=se.at?new Date(se.at).toLocaleDateString("en-US",{month:"short",day:"numeric"}):"";return `Week ${se.wk} ${se.d}${dt?" · "+dt:""}`}
function summary(se){const real=se.sets.filter(x=>!/^w/.test(x.n)).length;return `${real} set${real===1?"":"s"}: ${se.sets.map(setTxt).join(" · ")}`}
window.F2C_lastTime=function(s,w,day,L){const ss=sessions(s,w,day,L);
 return `<div class="lastwrap"><p class="lasttime small${ss.length?"":" nohist"}">${ss.length?`<b>Last time</b> (${label(ss[0])}): ${summary(ss[0])}`:"No history for this exercise yet."}</p>${ss.length?`<button type="button" class="btn small histtopbtn" data-histtop="1" aria-expanded="false">History</button>`:""}</div>${ss.length?`<div class="histtop" hidden>${F2C_hist(s,w,day,L)}</div>`:""}`};
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-histtop]");if(!b)return;const box=b.parentNode.nextElementSibling;if(!box)return;box.hidden=!box.hidden;b.textContent=box.hidden?"History":"Hide history";b.setAttribute("aria-expanded",String(!box.hidden))});
window.F2C_hist=function(s,w,day,L){const ss=sessions(s,w,day,L).slice(0,12);if(!ss.length)return `<p class="muted">Nothing logged yet.</p>`;
 return `<ul>${ss.map(se=>`<li><b>${label(se)}</b> ${summary(se)}</li>`).join("")}</ul>`};
const st=document.createElement("style");st.textContent=`.lastwrap{display:flex;align-items:flex-start;gap:10px;margin:6px 0 2px}.lastwrap .lasttime{flex:1;margin:0}.histtopbtn{flex:none}.histtop{margin:4px 0 8px;padding:8px 10px;border:1px solid var(--line);border-radius:10px}.histtop ul{margin:0;padding-left:16px}.histtop li{margin:4px 0;font-size:.88rem}.lasttime{margin:6px 0 2px;color:var(--muted);line-height:1.35}.lasttime b{color:var(--ink)}`;document.head.appendChild(st);
})();
