/* Alguns iPhones (el d'en Jan) detecten el toc desplaçat, a l'esquerra del dit amb el mòbil de costat; la majoria van bé i no s'han de tocar.
   Aquí es corregeix abans que el toc arribi a cap joc: s'atura el toc original i se'n fa un d'igual al lloc bo. Així val per al tauler, els botons, els joysticks i els jocs nous.
   Només corregeix el mòbil que ha fet la prova (botó petit de la sala, o ?dit): el que s'hi mesura queda desat al mateix mòbil. Durant la partida no es demana res */
(()=>{
const{setTimeout}=REAL; /* es pot calibrar amb el joc en pausa */
if(!/iP(hone|ad|od)/.test(navigator.userAgent)&&!(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)){window.Dit={};return}
const KEY='sp-dit',MAX=60,P=[[.3,.35],[.72,.68],[.3,.68],[.72,.35]];
let C=[0,0],raw=null; /* raw: es mesura, i els tocs han d'arribar tal com són */
try{const s=JSON.parse(localStorage.getItem(KEY)||sessionStorage.getItem(KEY));if(Array.isArray(s)&&s.length===2&&s.every(Number.isFinite))C=s}catch(e){}
const turned=()=>document.body.classList.contains('playing')&&!document.body.classList.contains('dret')&&matchMedia('(orientation:portrait)').matches,
  on=()=>!raw&&(C[0]||C[1])&&turned(),at=(x,y)=>document.elementFromPoint(x,y),
  T=new Map(),W=new Map(); /* a quin element va cada dit, i quanta correcció porta, de principi a fi del toc */
const begin=(M,id,t,x,y)=>{const c=on()?C:null,o={c,el:c&&at(x+c[0],y+c[1])||t};M.set(id,o);return o};
function touch(e){if(!e.isTrusted)return;
  const live=new Set([...e.touches,...e.changedTouches].map(t=>t.identifier));for(const id of[...T.keys()])if(!live.has(id))T.delete(id);
  if(e.type==='touchstart')for(const t of e.changedTouches)begin(T,t.identifier,t.target,t.clientX,t.clientY);
  if([...T.values()].some(o=>o.c)){
    const mk=t=>{const o=T.get(t.identifier)||{el:t.target},[a,b]=o.c||[0,0];return new Touch({identifier:t.identifier,target:o.el,clientX:t.clientX+a,clientY:t.clientY+b,pageX:t.pageX+a,pageY:t.pageY+b,screenX:t.screenX+a,screenY:t.screenY+b,radiusX:t.radiusX,radiusY:t.radiusY,force:t.force})},
      all=[...e.touches].map(mk),ch=[...e.changedTouches].map(mk);
    e.stopImmediatePropagation();
    for(const el of new Set(ch.map(t=>t.target)))if(!el.dispatchEvent(new TouchEvent(e.type,{bubbles:true,cancelable:e.cancelable,composed:true,touches:all,targetTouches:all.filter(t=>t.target===el),changedTouches:ch.filter(t=>t.target===el)}))&&e.cancelable)e.preventDefault();
  }
  if(e.type==='touchend'||e.type==='touchcancel')for(const t of e.changedTouches)T.delete(t.identifier)}
function pointer(e){if(!e.isTrusted||e.pointerType==='mouse')return;
  const o=e.type==='pointerdown'?begin(W,e.pointerId,e.target,e.clientX,e.clientY):W.get(e.pointerId);if(!o)return;
  if(e.type==='pointerup'||e.type==='pointercancel')W.delete(e.pointerId);
  if(!o.c)return;e.stopImmediatePropagation();
  if(!o.el.dispatchEvent(new PointerEvent(e.type,{bubbles:true,cancelable:e.cancelable,composed:true,pointerId:e.pointerId,pointerType:e.pointerType,isPrimary:e.isPrimary,button:e.button,buttons:e.buttons,width:e.width,height:e.height,pressure:e.pressure,clientX:e.clientX+o.c[0],clientY:e.clientY+o.c[1],screenX:e.screenX+o.c[0],screenY:e.screenY+o.c[1]})))e.preventDefault()}
/* el clic del navegador: només es canvia si al lloc bo hi ha un altre botó */
const HOT='button,a,input,textarea,select,label';
function click(e){if(!e.isTrusted||!on()||!e.detail||e.pointerType==='mouse')return;
  const t=at(e.clientX+C[0],e.clientY+C[1]),b=t&&t.closest(HOT);if(!b||b===e.target.closest(HOT))return;
  e.stopImmediatePropagation();e.preventDefault();window.DITCLK=true;try{if(/^(INPUT|TEXTAREA)$/.test(b.tagName))b.focus();b.click()}finally{window.DITCLK=false}}
for(const t of['touchstart','touchmove','touchend','touchcancel'])addEventListener(t,touch,{capture:true,passive:false});
for(const t of['pointerdown','pointermove','pointerup','pointercancel'])addEventListener(t,pointer,true);
addEventListener('click',click,true);

const stop=()=>{if(raw){raw.remove();raw=null}then=null};
let then=null;
/* els 4 punts, a sobre de tot i girats com als jocs. cb(px): píxels corregits; 0 si el mòbil ja va bé, null si els tocs no quadren */
function measure(cb){if(raw)stop();then=cb;const R=[],L=raw=document.createElement('div');L.id='ditM';L.style.cssText='position:fixed;inset:0;z-index:70;background:#fff8e8;touch-action:none;-webkit-user-select:none;user-select:none';
  L.innerHTML='<b style="position:absolute;left:100%;top:0;width:100vh;width:var(--H,100dvh);transform:rotate(90deg);transform-origin:0 0;padding:14px 60px;box-sizing:border-box;text-align:center;font:400 22px Titols;color:#1f2d3d">Mòbil de costat i toca el mig del punt vermell</b><button type="button" aria-label="Tancar" style="position:absolute;left:8px;top:8px;width:48px;min-height:48px;padding:0;background:#8a99a8;box-shadow:none">✕</button><i style="position:absolute;width:64px;height:64px;margin:-32px 0 0 -32px;border-radius:50%;background:radial-gradient(circle,#fff 0 6px,#ff5a5f 7px);pointer-events:none"></i>';
  const i=L.lastChild,put=()=>{i.style.left=P[R.length][0]*100+'%';i.style.top=P[R.length][1]*100+'%'};put();L.querySelector('button').onclick=stop;
  L.addEventListener('touchstart',e=>{e.stopPropagation();if(e.target.closest('button'))return;e.preventDefault();if(e.touches.length>1||R.length>=P.length)return;
    const t=e.changedTouches[0],r=i.getBoundingClientRect(),d=[r.left+r.width/2-t.clientX,r.top+r.height/2-t.clientY];
    if(Math.hypot(...d)>90)return; /* un toc sense voler */
    R.push(d);if(R.length<P.length){put();return}
    const mid=k=>{const a=R.map(q=>q[k]).sort((x,y)=>x-y);return(a[1]+a[2])/2},m=[mid(0),mid(1)],q=Math.hypot(...m);let px=null;
    if(R.filter(q=>Math.hypot(q[0]-m[0],q[1]-m[1])<22).length>=3){ /* menys de 8 px és el pols de la mà: a qui ja li va bé no se li toca res */
      C=q<8?[0,0]:m.map(v=>Math.max(-MAX,Math.min(MAX,Math.round(v))));px=Math.round(Math.hypot(...C));try{localStorage.setItem(KEY,JSON.stringify(C))}catch(_){}}
    setTimeout(()=>{if(raw!==L)return;const f=then;stop();if(f)f(px)},250)},{passive:false});
  document.body.appendChild(L)}
window.Dit={get c(){return C},measure,stop};
})();
