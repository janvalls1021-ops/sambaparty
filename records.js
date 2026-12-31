/* SambaParty · rècords dels minijocs. Es guarden al navegador de la tele i es comparteixen amb totes les altres (sync): els 10 millors de cada joc, un per persona.
   Cada joc que en té omple p.mgRec amb el número que es compara; aquí es diu si guanya el més alt (up) o el més baix i com s'escriu. */
window.Records=(function(){
'use strict';
const KEY='sp-records',TOP=10,f=(v,d)=>v.toFixed(d).replace('.',',');
/* des: només compten les marques fetes després d'aquest moment (quan un joc canvia tant que les d'abans ja no es poden comparar) */
const DEF={
  salta:{up:1,t:'Qui ha pujat més amunt',s:v=>v+' m',des:1798248914351},
  castellers:{up:1,t:'El castell més alt',s:v=>v+' pisos'},
  color:{up:1,t:'Punts dels dos primers colors, de 200',s:v=>v+' punts'},
  talla:{t:'Error sumat de tots els talls',s:v=>f(v,1)+' % d\'error'},
  atura:{t:'Qui s\'ha acostat més al segon exacte',s:v=>'±'+f(v,3)+' s'},
  cegues:{t:'Qui s\'ha aturat més a prop de l\'objectiu',s:v=>'±'+f(v,2)+' m'},
  drac:{up:1,t:'La foto amb el drac més ben centrat',s:v=>f(v,1)+' %'},
  mapa:{t:'Quilòmetres d\'error sumant les tres ciutats',s:v=>v+' km d\'error'}
};
/* negatiu: a és millor que b */
const cmp=(id,a,b)=>DEF[id].up?b.v-a.v:a.v-b.v;
function load(){const o={g:{},f:{}};try{const d=JSON.parse(localStorage.getItem(KEY)||'null');if(!d||!d.g||!d.f)return o;
    for(const id in DEF)if(Array.isArray(d.g[id]))o.g[id]=d.g[id].filter(r=>r&&Number.isFinite(r.v)&&typeof r.k==='string'&&typeof r.n==='string'&&!(r.d<DEF[id].des)).slice(0,TOP);
    for(const k in d.f)if(/^data:image\/(png|webp);base64,[\w+/=]+$/.test(d.f[k]))o.f[k]=d.f[k]}catch(e){console.warn('rècords ignorats:',e.message)}return o}
function write(d){const used=new Set(Object.values(d.g).flat().map(r=>r.f));for(const k in d.f)if(!used.has(k))delete d.f[k];
  try{localStorage.setItem(KEY,JSON.stringify(d))}catch(e){console.warn('no es poden desar els rècords',e.message)}}
/* la figura de cos sencer amb la skin, en petit: així el rècord es veu igual encara que el jugador ja no hi sigui */
async function fig(c){const im=new Image();im.src=Mii3D.shot(c,'win','body');await im.decode();const q=document.createElement('canvas');q.width=150;q.height=290;const g=q.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(im,0,0,150,290);return q.toDataURL('image/webp',.85)}
/* desa les marques d'una partida. Torna {win:[jugadors],rec,old} si s'ha batut el millor rècord del joc, o null */
async function add(id,list,charOf){
  if(!DEF[id])return null;const d=load(),L=d.g[id]||(d.g[id]=[]),old=L[0]||null,now=[];
  for(const p of list){if(p.bot||!p.mgRec||!Number.isFinite(p.mgRec.v))continue;
    const r={k:p.id+'|'+p.name.toLowerCase(),n:p.name,c:p.color,v:p.mgRec.v,d:Date.now()};now.push([p,r]);
    const i=L.findIndex(q=>q.k===r.k);if(i>=0){if(cmp(id,r,L[i])>=0)continue;L.splice(i,1)}
    let j=L.findIndex(q=>cmp(id,r,q)<0);if(j<0)j=L.length;if(j>=TOP)continue;L.splice(j,0,r);L.length=Math.min(L.length,TOP); /* si empata, es queda davant qui ho va fer primer */
    const c=charOf(p);if(c)try{const s=await fig(c);r.f=r.k+'|'+[c.face,c.look,c.color].join('|')+(c.photoIm?'|'+c.photoIm.src.length:'');d.f[r.f]=s}catch(e){console.warn('rècord sense figura',e)}}
  /* mentre es feien les figures poden haver arribat rècords d'una altra tele: s'ajunten, no es trepitgen */
  const D=load();join(D,id,L,d.f);write(D);if(!now.length)return null;send(id);
  const best=now.map(x=>x[1]).sort((a,b)=>cmp(id,a,b))[0];if(old&&cmp(id,best,old)>=0)return null;
  return{win:now.filter(x=>!cmp(id,x[1],best)).map(x=>x[0]),rec:best,old}}
/* ---------- els mateixos rècords a totes les teles ----------
   Cada joc té un missatge que es queda desat al primer servidor de net.js (el segon accepta els missatges però no els guarda). Cada tele l'ajunta amb els seus i, si en té algun que hi falta, el torna a enviar:
   si el servidor els perd, la primera tele que s'obri els hi torna a posar. Les fotos de cares de veritat no s'envien mai: només es veuen a la tele on es van fer. */
const REAL=/\.github\.io$/.test(location.hostname),TP='sambaparty/records/'+(REAL?'v1/':'prova/'); /* les proves al PC no toquen els de debò */
const foto=r=>typeof r.f==='string'&&r.f.slice(r.k.length+1).startsWith('foto|'),same=(a,b)=>a.k===b.k&&a.v===b.v&&a.d===b.d;
let cs=[],onNew=null;
/* ajunta la llista L (amb les figures F) a la de d: la millor marca de cadascú i, si empaten, la més antiga */
function join(d,id,L,F){const by=new Map(),ord=(a,b)=>cmp(id,a,b)||a.d-b.d||(a.k<b.k?-1:a.k>b.k?1:0);
  for(const r of[...(d.g[id]||[]),...L]){const q=by.get(r.k);if(!q||ord(r,q)<0||(same(r,q)&&!d.f[q.f]&&F[r.f]))by.set(r.k,r);if(r.f&&F[r.f]&&!d.f[r.f])d.f[r.f]=F[r.f]}
  d.g[id]=[...by.values()].sort(ord).slice(0,TOP)}
/* el que arriba de fora es revisa peça a peça abans de fer-lo servir */
function clean(id,buf){const o={L:[],F:{}};let m;try{m=JSON.parse(buf.toString())}catch(e){return o}if(!m||!Array.isArray(m.L))return o;const F=m.F&&typeof m.F==='object'?m.F:{};
  for(const r of m.L.slice(0,TOP)){if(!r||!Number.isFinite(r.v)||r.v<0||!Number.isFinite(r.d)||r.d>Date.now()+864e5||r.d<DEF[id].des||typeof r.k!=='string'||r.k.length>80||typeof r.n!=='string')continue;
    const q={k:r.k,n:r.n.slice(0,24),c:String(r.c).slice(0,24),v:r.v,d:r.d},s=F[r.f];if(typeof s==='string'&&s.length<80000&&/^data:image\/(png|webp);base64,[\w+/=]+$/.test(s)){q.f=String(r.f);o.F[q.f]=s}o.L.push(q)}
  return o}
function send(id,to){const d=load(),L=d.g[id];if(!L||!L.length)return;const F={},M=L.map(r=>{const q={k:r.k,n:r.n,c:r.c,v:r.v,d:r.d};if(d.f[r.f]&&!foto(r)){q.f=r.f;F[r.f]=d.f[r.f]}return q}),s=JSON.stringify({L:M,F});
  (to?[to]:cs).forEach(c=>c.publish(TP+id,s,{retain:true,qos:1}))}
/* només a la tele. f: s'avisa quan n'arriben de nous */
function sync(f){if(cs.length||typeof mqtt==='undefined')return;onNew=f;
  cs=SPNet.BROKERS.slice(0,1).map(u=>{const c=mqtt.connect(u,{clientId:'sprec_'+Math.random().toString(36).slice(2,12),reconnectPeriod:5000,connectTimeout:15000,keepalive:60,clean:true,resubscribe:false});let seen=new Set();
    c.on('connect',()=>{const s=seen=new Set();c.subscribe(TP+'+',{qos:1},e=>{if(e)return;
      /* els jocs que el servidor no té: s'hi posen els d'aquesta tele */
      setTimeout(()=>{if(s===seen&&c.connected)for(const id in DEF)if(!s.has(id))send(id,c)},6000)})});
    c.on('error',e=>console.warn('rècords',u,e&&e.message));
    c.on('message',(t,buf)=>{const id=t.slice(TP.length);if(!Object.prototype.hasOwnProperty.call(DEF,id)||!buf.length)return;seen.add(id);
      const {L,F}=clean(id,buf),d=load(),old=d.g[id]||[];join(d,id,L,F);const now=d.g[id];
      if(now.length!==old.length||now.some((r,i)=>!same(r,old[i])||r.f!==old[i].f)){write(d);if(onNew)onNew()}
      if(now.some(r=>!L.some(q=>same(q,r))))send(id,c)});
    return c})}
const txt=(id,r)=>DEF[id].s(r.v);
return{DEF,load,add,txt,sync};
})();
