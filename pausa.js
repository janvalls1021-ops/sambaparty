/* SambaParty · pausa. Atura de cop el rellotge de la pàgina (temps, temporitzadors, animacions, vídeo i so) i el torna a engegar on era.
   Així cap joc no ha de saber que hi ha pausa: també funciona amb els jocs nous. Ha de ser el primer script que es carrega.
   La connexió tele ↔ mòbils no s'atura mai: net.js, mqtt, dit.js i index.html fan servir REAL, el rellotge de debò */
(()=>{
'use strict';
const W=window,bind=k=>W[k].bind(W),oT=bind('setTimeout'),oI=bind('setInterval'),oCT=bind('clearTimeout'),oCI=bind('clearInterval'),oR=bind('requestAnimationFrame'),oCR=bind('cancelAnimationFrame'),
  pn=performance.now.bind(performance),dn=Date.now.bind(Date);
W.REAL={setTimeout:oT,setInterval:oI,clearTimeout:oCT,clearInterval:oCI,performance:{now:pn,timeOrigin:performance.timeOrigin},Date:new Proxy(Date,{get:(t,k)=>k==='now'?dn:Reflect.get(t,k)})};
let on=false,at=0,off=0,id=1e9; /* at: quan ha començat la pausa; off: temps total en pausa */
const now=()=>(on?at:pn())-off;
performance.now=now;Date.now=()=>Math.round(dn()-off-(on?pn()-at:0));
/* temporitzadors: en pausa es desarmen, i després es tornen a armar amb el temps que els quedava */
const T=new Map(),arm=(t,ms)=>{t.r=oT(()=>{if(t.e){t.due=Math.max(t.due+t.e,now());arm(t,t.due-now())}else T.delete(t.id);t.f.apply(W,t.a)},ms)},
  add=(f,ms,a,rep)=>{ms=Math.max(0,+ms||0);if(typeof f!=='function')return(rep?oI:oT)(f,ms);const t={id:++id,f,a,due:now()+ms,e:rep?Math.max(4,ms):0};T.set(t.id,t);if(!on)arm(t,ms);return t.id},
  del=(i,o)=>{const t=T.get(i);if(t){oCT(t.r);T.delete(i)}else o(i)};
W.setTimeout=(f,ms,...a)=>add(f,ms,a,false);W.setInterval=(f,ms,...a)=>add(f,ms,a,true);W.clearTimeout=i=>del(i,oCT);W.clearInterval=i=>del(i,oCI);
/* fotogrames */
const F=new Map(),ask=(i,o)=>{o.r=oR(t=>{if(on)return;F.delete(i);o.f(t-off)})};
W.requestAnimationFrame=f=>{const i=++id,o={f,r:0};F.set(i,o);if(!on)ask(i,o);return i};
W.cancelAnimationFrame=i=>{const o=F.get(i);if(o){oCR(o.r);F.delete(i)}else oCR(i)};
/* àudio i vídeo: els que sonaven (live) callen, i els que volien començar durant la pausa (wait) s'esperen */
const M=HTMLMediaElement.prototype,oP=M.play,oS=M.pause,live=new Set(),wait=new Set(),C=new Set();
M.play=function(){if(on){wait.add(this);return Promise.resolve()}const p=oP.call(this);live.add(this);live.forEach(m=>{if(m.paused)live.delete(m)});return p};
M.pause=function(){wait.delete(this);live.delete(this);return oS.call(this)};
const AC=W.AudioContext||W.webkitAudioContext;if(AC)W.AudioContext=W.webkitAudioContext=class extends AC{constructor(...a){super(...a);C.add(this)}resume(){return on?Promise.resolve():super.resume()}};
let an=[],cx=[];
W.Pausa={get on(){return on},
  set(v){v=!!v;if(v===on)return;
    if(v){at=pn();on=true;T.forEach(t=>oCT(t.r));
      an=document.getAnimations?document.getAnimations().filter(a=>a.playState==='running'):[];an.forEach(a=>a.pause());
      new Set([...live,...document.querySelectorAll('video,audio')]).forEach(m=>{if(!m.paused){oS.call(m);wait.add(m)}});
      cx=[...C].filter(c=>c.state==='running');cx.forEach(c=>c.suspend());return}
    off+=pn()-at;on=false;
    T.forEach(t=>arm(t,Math.max(0,t.due-now())));F.forEach((o,i)=>{oCR(o.r);ask(i,o)});
    an.forEach(a=>{if(a.playState==='paused')a.play()});wait.forEach(m=>{live.add(m);oP.call(m).catch(()=>{})});wait.clear();cx.forEach(c=>c.resume());an=[];cx=[]}};
})();
