/* ===== v2.29 Speak instead of type =====
   A mic button on every text box and note field. Uses the browser's own speech-to-text (Chrome, Edge, Android, iPhone Safari 14.5+).
   Words are added where the cursor is; tap again to stop. Phones' keyboard mic keeps working too. Hidden where the browser has no speech-to-text. */
(function(){
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR)return;
const SKIP='input[type=number],input[type=email],input[type=password],input[type=time],input[type=date],input[type=url],input[inputmode=decimal],input[inputmode=numeric],input[type=file],input[type=checkbox],input[type=radio],select,#loginCode,#loginEmail,[data-nomic],.setrow input,.srow input,.sname input,.warmcol input';
let rec=null,cur=null,btnOn=null;
function stop(){try{rec&&rec.stop()}catch(e){}}
function start(el,btn){if(rec){const same=cur===el;stop();if(same)return}
 rec=new SR();rec.lang=navigator.language||"en-US";rec.interimResults=true;rec.continuous=true;cur=el;btnOn=btn;btn.classList.add("on");btn.setAttribute("aria-pressed","true");
 const base=el.value,pos=el.selectionStart!=null?el.selectionStart:base.length,before=base.slice(0,pos),after=base.slice(pos);let fin="";
 rec.onresult=e=>{let interim="";for(let i=e.resultIndex;i<e.results.length;i++){const t=e.results[i][0].transcript;if(e.results[i].isFinal)fin+=t;else interim+=t}
  const sp=before&&!/\s$/.test(before)?" ":"",txt=(fin+interim).replace(/^\s+/,"");el.value=before+sp+txt+after;el.dispatchEvent(new Event("input",{bubbles:true}))};
 const end=()=>{btn.classList.remove("on");btn.setAttribute("aria-pressed","false");el.dispatchEvent(new Event("change",{bubbles:true}));rec=null;cur=null;btnOn=null};
 rec.onend=end;rec.onerror=ev=>{if(ev.error==="not-allowed"||ev.error==="service-not-allowed"){btn.title="Microphone is blocked. Allow it in your browser settings, or use your keyboard's mic."}end()};
 try{rec.start()}catch(e){end()}}
function wire(el){if(el._mic||el.matches(SKIP)||el.readOnly||el.disabled)return;if(el.tagName==="INPUT"&&!/^(text|search|)$/.test(el.type||"text"))return;
 const r=el.getBoundingClientRect();if(el.tagName==="INPUT"&&r.width&&r.width<120)return; // small set boxes stay clean
 el._mic=1;const b=document.createElement("button");b.type="button";b.className="micbtn";b.setAttribute("aria-label","Speak instead of typing");b.setAttribute("aria-pressed","false");b.title="Speak instead of typing";
 b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
 b.addEventListener("click",e=>{e.preventDefault();e.stopPropagation();start(el,b)});
 const wrap=document.createElement("span");wrap.className="micwrap"+(el.tagName==="TEXTAREA"?" ta":"");el.parentNode.insertBefore(wrap,el);wrap.appendChild(el);wrap.appendChild(b)}
function scan(root){(root.querySelectorAll?root:document).querySelectorAll("textarea,input").forEach(wire)}
new MutationObserver(ms=>{for(const m of ms)m.addedNodes.forEach(n=>{if(n.nodeType===1){if(n.matches&&n.matches("textarea,input"))wire(n);else scan(n)}})}).observe(document.documentElement,{childList:true,subtree:true});
document.addEventListener("DOMContentLoaded",()=>scan(document));setTimeout(()=>scan(document),500);
document.addEventListener("visibilitychange",()=>{if(document.hidden)stop()});
window.F2C_voice={supported:true,stop};
const st=document.createElement("style");st.textContent=`.micwrap{position:relative;display:block;width:100%;flex:1 1 auto;min-width:0}.micwrap>input,.micwrap>textarea{width:100%;box-sizing:border-box;padding-right:46px!important}.micbtn{position:absolute;right:6px;top:50%;transform:translateY(-50%);width:34px;height:34px;border-radius:50%;border:1px solid var(--line);background:var(--card,transparent);display:grid;place-items:center;cursor:pointer;padding:0;color:var(--muted)}.micwrap.ta .micbtn{top:6px;transform:none}.micbtn svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round}.micbtn.on{background:#dc2626;border-color:#dc2626;color:#fff;animation:micp 1.2s infinite}@keyframes micp{0%,100%{box-shadow:0 0 0 0 rgba(220,38,38,.5)}50%{box-shadow:0 0 0 8px rgba(220,38,38,0)}}`;document.head.appendChild(st);
})();
