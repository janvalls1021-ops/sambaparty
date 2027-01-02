/* SambaParty · registre d'errors. Només escolta: no canvia res del joc.
   Cada error es desa al navegador de la tele; els dels mòbils s'hi envien per la connexió de la partida. No surt enlloc més.
   Per veure'ls: obrir el joc amb ?errors al mateix navegador de la tele. Va abans de pausa.js perquè també en vegi els errors */
window.Errors=(()=>{
'use strict';
const KEY='sp-errors',MAX=100,now=Date.now.bind(Date),later=setTimeout.bind(window),
  ver=((document.querySelector('script[src*="errors.js"]')||{src:''}).src.match(/v=(\d+)/)||[])[1]||'?',
  net=(s,n)=>String(s==null?'':s).slice(0,n),
  load=()=>{try{const L=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(L)?L:[]}catch(e){return[]}},
  save=L=>{try{localStorage.setItem(KEY,JSON.stringify(L.slice(-MAX)))}catch(e){}};
let aparell=()=>{const u=navigator.userAgent,m=u.match(/iPhone OS [\d_]+|iPad|Android [\d.]+|Windows|Mac OS X|CrOS|Linux/);return (m?m[0].replace(/_/g,'.'):'?')+' · '+((u.match(/(Edg|OPR|SamsungBrowser|CriOS|FxiOS|Firefox|Chrome|Version)\/[\d]+/)||['?'])[0])+' · '+innerWidth+'x'+innerHeight};
let tv=null; /* mòbil: funció que envia un error a la tele; false si ara no es pot */
/* el mateix error molts cops seguits (un per fotograma) ocupa una sola línia amb el compte */
function posa(o){const L=load(),p=L.find(x=>x.m===o.m&&x.on===o.on&&x.j===o.j&&x.v===o.v&&x.a===o.a&&o.d-x.d<36e5);
  if(p){p.n=(p.n||1)+(o.n||1);p.d=o.d}else L.push(o);save(L)}
const vist=new Map();
function nou(m,on,tipus){m=net(m,300);if(!m)return;
  const k=m+on,t=now(),q=vist.get(k)||{n:0,t:0};q.n++;
  if(vist.size>200)vist.clear();vist.set(k,q);if(q.w)return;const desa=()=>{q.w=0;const n=q.n;if(!n)return;q.n=0;q.t=now();fila(m,on,tipus,n)};
  if(t-q.t<5000){q.w=1;later(desa,5000)}else desa()} /* com a molt, una escriptura cada 5 s per error; els repetits se sumen */
function fila(m,on,tipus,n){
  let j='';try{j=window.Minigames&&Minigames.joc||''}catch(e){}
  const mob=/[?&]sala=/.test(location.search);
  posa({d:now(),v:ver,m,on:net(on,200),t:tipus,j,w:mob?'mòbil':'tele',a:aparell(),n});if(mob)envia()}
/* fitxer:línia de les primeres crides */
const lloc=e=>net(((e&&e.stack)||'').split('\n').map(l=>(l.match(/([\w.-]+\.(?:js|html)|sambaparty\/)(?:\?[^:]*)?:(\d+):(\d+)/)||[]).slice(1).join(':')).filter(Boolean).slice(0,4).join(' < '),200);
addEventListener('error',e=>{try{const t=e.target;
  if(t&&t!==window&&t.tagName){if(/^(SCRIPT|IMG|VIDEO|AUDIO)$/.test(t.tagName)){const s=t.currentSrc||t.src||'';if(s&&!/^(data|blob):/.test(s))nou('No s\'ha pogut carregar '+s.split('/').pop().split('?')[0],'','càrrega')}return}
  nou(e.message,lloc(e.error)||String(e.filename||'').split('/').pop().split('?')[0]+':'+e.lineno+':'+e.colno,'error')}catch(x){}},true);
addEventListener('unhandledrejection',e=>{try{const r=e.reason;if(typeof r==='symbol'||r&&/^(AbortError|NotAllowedError)$/.test(r.name))return; /* so o vídeo que el navegador no deixa sonar encara: no és cap error */
  nou(r&&r.message||r,lloc(r),'promesa')}catch(x){}});
/* errors que el joc ja atrapa i salta: només arribaven a la consola */
for(const k of ['error','warn']){const o=console[k];console[k]=function(...a){try{const e=a.find(x=>x instanceof Error);
  if(e||k==='error')nou(a.map(x=>x instanceof Error?x.message:typeof x==='object'?'':String(x)).filter(Boolean).join(' '),lloc(e),e?'atrapat':'avís')}catch(x){}return o.apply(this,a)}}
function envia(){if(!tv||window.top!==window)return; /* el mòbil virtual de les proves comparteix el registre amb la tele: ja hi és */
  const L=load();if(!L.length)return;const q=[];for(const o of L){if(!tv(o))q.push(o)}save(q)}
/* la tele rep un error d'un mòbil: ve de fora, es neteja i es limita */
let rebuts=0;
function rep(o){if(!o||typeof o!=='object'||++rebuts>200)return;const m=net(o.m,300);if(!m)return;let j='';try{j=window.Minigames&&Minigames.joc||''}catch(e){}
  posa({d:now(),v:net(o.v,8),m,on:net(o.on,200),t:net(o.t,12),j:net(o.j,20)||j,w:'mòbil',a:net(o.a,80),n:Math.min(9999,Math.max(1,o.n|0))})}
function pagina(){const d=document.createElement('section'),L=load().sort((a,b)=>b.d-a.d),hora=t=>new Date(t).toLocaleString('ca',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}),
  linia=o=>[hora(o.d),'v'+o.v,o.w,o.j&&'joc: '+o.j,(o.n>1?o.n+' cops':''),o.a].filter(Boolean).join(' · ');
  d.id='errs';d.style.cssText='position:fixed;inset:0;z-index:90;overflow:auto;background:#fffdf6;color:#1f2d3d;padding:24px;font:600 16px/1.45 Nunito,system-ui,sans-serif';
  const el=(t,x,s)=>{const e=document.createElement(t);e.textContent=x;if(s)e.style.cssText=s;return e},w=el('div','','max-width:900px;margin:auto');d.appendChild(w);
  w.append(el('h1','Registre d\'errors','font-size:38px;margin-bottom:8px'),el('p',L.length?L.length+(L.length===1?' error desat':' errors desats')+' en aquest navegador. Els més nous, a dalt.':'Cap error desat en aquest navegador.','margin:0 0 16px'));
  if(L.length){const b=el('button','Copiar-ho tot'),x=el('button','Esborrar');x.className='alt';x.style.marginLeft='12px';
    b.onclick=async()=>{const t=L.map(o=>linia(o)+'\n  ['+o.t+'] '+o.m+(o.on?'\n  '+o.on:'')).join('\n\n');try{await navigator.clipboard.writeText(t);b.textContent='Copiat'}catch(e){b.textContent='No s\'ha pogut copiar'}};
    x.onclick=()=>{if(confirm('Esborrar tots els errors desats?')){save([]);d.remove();pagina()}};w.append(b,x)}
  for(const o of L){const c=el('div','','border-top:2px solid #d8e3e8;margin-top:16px;padding-top:12px;overflow-wrap:anywhere');c.append(el('div',linia(o),'font-size:14px;color:#55657a'),el('div',o.m,'font-weight:800'),el('div',o.on||'','font:13px/1.4 monospace;color:#55657a'));w.appendChild(c)}
  document.body.appendChild(d)}
return{rep,pagina,load,mobil(f){tv=f;envia()}};
})();
