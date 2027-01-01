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
/* apunta les marques i les desa a l'instant, sense figures: així no es perden encara que es tanqui la tele. nous: les que han entrat al top 10 */
function posa(id,list){if(!DEF[id])return null;const d=load(),L=d.g[id]||(d.g[id]=[]),old=L[0]||null,now=[],nous=[];
  for(const p of list){if(p.bot||!p.mgRec||!Number.isFinite(p.mgRec.v))continue;
    const r={k:p.id+'|'+p.name.toLowerCase(),n:p.name,c:p.color,v:p.mgRec.v,d:Date.now()};now.push([p,r]);
    const i=L.findIndex(q=>q.k===r.k);if(i>=0){if(cmp(id,r,L[i])>=0)continue;L.splice(i,1)}
    let j=L.findIndex(q=>cmp(id,r,q)<0);if(j<0)j=L.length;if(j>=TOP)continue;L.splice(j,0,r);L.length=Math.min(L.length,TOP);nous.push([p,r])} /* si empata, es queda davant qui ho va fer primer */
  if(nous.length)write(d);return{old,now,nous}}
/* desa les marques d'un minijoc acabat i després hi posa les figures. Torna {win:[jugadors],rec,old} si s'ha batut el millor rècord del joc, o null */
async function add(id,list,charOf){
  const q=posa(id,list);if(!q||!q.now.length)return null;const{old,now,nous}=q,f={};
  for(const[p,r]of nous){const c=charOf(p);if(c)try{const s=await fig(c);r.f=r.k+'|'+[c.face,c.look,c.color].join('|')+(c.photoIm?'|'+c.photoIm.src.length:'');f[r.f]=s}catch(e){console.warn('rècord sense figura',e)}}
  /* mentre es feien les figures poden haver arribat rècords d'una altra tele: s'ajunten, no es trepitgen */
  const D=load();join(D,id,nous.map(x=>x[1]),f);write(D);send(id);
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
      setTimeout(()=>{if(s===seen&&c.connected)for(const id in DEF)if(!s.has(id))send(id,c);if(!s.has('fama'))famaSend(c)},6000)})});
    c.on('error',e=>console.warn('rècords',u,e&&e.message));
    c.on('message',(t,buf)=>{const id=t.slice(TP.length);if(id==='fama'&&buf.length){seen.add(id);famaIn(buf,c);return}if(!Object.prototype.hasOwnProperty.call(DEF,id)||!buf.length)return;seen.add(id);
      const {L,F}=clean(id,buf),d=load(),old=d.g[id]||[];join(d,id,L,F);const now=d.g[id];
      if(now.length!==old.length||now.some((r,i)=>!same(r,old[i])||r.f!==old[i].f)){write(d);if(onNew)onNew()}
      if(now.some(r=>!L.some(q=>same(q,r))))send(id,c)});
    return c})}
/* ---------- saló de la fama: partides i minijocs guanyats de cadascú, a totes les teles ----------
   Cada tele (tv) només apunta el que ha passat a casa seva, i de cada comptador val el més gran: ajuntant-los mai no es compta res dues vegades.
   P[k]={n,c,d,f?,x?,t:{tv:[partides guanyades,minijocs guanyats,partides jugades]}}; x: la figura porta una foto de cara i no s'envia */
const FK='sp-fama',MAXP=60,IMG=/^data:image\/(png|webp);base64,[\w+/=]+$/,suma=(q,i)=>Object.values(q.t).reduce((s,a)=>s+a[i],0);
const ordF=(a,b)=>suma(b[1],0)-suma(a[1],0)||suma(b[1],1)-suma(a[1],1)||suma(a[1],2)-suma(b[1],2)||(a[0]<b[0]?-1:1);
function cleanF(m){const P=new Map();if(m&&m.P&&typeof m.P==='object')for(const [k,q] of Object.entries(m.P).slice(0,MAXP*2)){if(k.length>80||!q||typeof q.n!=='string'||!Number.isFinite(q.d)||q.d>Date.now()+864e5||!q.t||typeof q.t!=='object')continue;
    const t={};for(const [tv,a] of Object.entries(q.t).slice(0,20))if(/^[a-z0-9]{4,16}$/.test(tv)&&Array.isArray(a)&&a.length===3&&a.every(v=>Number.isInteger(v)&&v>=0&&v<1e5))t[tv]=a;
    const o={n:q.n.slice(0,24),c:String(q.c).slice(0,24),d:q.d,t};if(typeof q.f==='string'&&q.f.length<80000&&IMG.test(q.f)){o.f=q.f;if(q.x)o.x=1}P.set(k,o)}
  return P}
function famaLoad(){let m=null;try{m=JSON.parse(localStorage.getItem(FK)||'null')}catch(e){}return{tv:m&&/^[a-z0-9]{4,16}$/.test(m.tv)?m.tv:Math.random().toString(36).slice(2,10)+'tv',P:cleanF(m)}}
function famaWrite(d){d.P=new Map([...d.P].sort(ordF).slice(0,MAXP));try{localStorage.setItem(FK,JSON.stringify({tv:d.tv,P:Object.fromEntries(d.P)}))}catch(e){console.warn('no es pot desar el saló de la fama',e.message)}}
function famaSend(to){const d=famaLoad();if(!d.P.size)return;const s=JSON.stringify({P:Object.fromEntries([...d.P].sort(ordF).map(([k,q],i)=>{const o={n:q.n,c:q.c,d:q.d,t:q.t};if(q.f&&!q.x&&i<TOP)o.f=q.f;return[k,o]}))});(to?[to]:cs).forEach(c=>c.publish(TP+'fama',s,{retain:true,qos:1}))}
function famaIn(buf,c){let m;try{m=JSON.parse(buf.toString())}catch(e){m=null}const I=cleanF(m),d=famaLoad();let nou=false;
  for(const [k,q] of I){const o=d.P.get(k);if(!o){d.P.set(k,q);nou=true;continue}
    for(const tv in q.t){const a=o.t[tv]||[0,0,0],b=a.map((v,i)=>Math.max(v,q.t[tv][i]));if(!o.t[tv]||b.some((v,i)=>v>a[i])){o.t[tv]=b;nou=true}}
    if(q.d>o.d){o.n=q.n;o.c=q.c;o.d=q.d;nou=true;if(q.f){o.f=q.f;delete o.x}}else if(q.f&&!o.f){o.f=q.f;nou=true}}
  if(nou){famaWrite(d);if(onNew)onNew()}
  /* si aquesta tele en sap alguna cosa que el servidor no té, l'hi envia */
  for(const [k,o] of famaLoad().P){const q=I.get(k);if(!q||Object.keys(o.t).some(tv=>!q.t[tv]||o.t[tv].some((v,i)=>v>q.t[tv][i]))){famaSend(c);return}}}
/* suma 1 al comptador i (0 partida guanyada, 1 minijoc guanyat, 2 partida jugada) de cada jugador de veritat */
function fama(list,i){const d=famaLoad();for(const p of list){if(p.bot)continue;const k=p.id+'|'+p.name.toLowerCase(),o=d.P.get(k)||{t:{}};o.n=p.name;o.c=p.color;o.d=Date.now();(o.t[d.tv]=o.t[d.tv]||[0,0,0])[i]++;d.P.set(k,o)}famaWrite(d)}
/* després de cada minijoc (qui l'ha guanyat) i en acabar la partida (tothom): la figura, un sol cop per partida, i s'envia tot. Així compta encara que la partida no s'acabi */
const FET=new Set();
async function famaFi(list,charOf){for(const p of list){const k=p.id+'|'+p.name.toLowerCase(),c=!p.bot&&!FET.has(k)&&charOf(p);if(!c)continue;try{const s=await fig(c),d=famaLoad(),o=d.P.get(k);if(!o)continue;o.f=s;if(c.face==='foto'||c.photoIm)o.x=1;else delete o.x;famaWrite(d);FET.add(k)}catch(e){console.warn('saló sense figura',e)}}famaSend()}
/* els deu primers, a punt per ensenyar */
const famaTop=()=>[...famaLoad().P].map(([k,q])=>[k,q]).sort(ordF).filter(x=>suma(x[1],0)||suma(x[1],1)).slice(0,TOP).map(([,q])=>({n:q.n,f:q.f,g:suma(q,0),m:suma(q,1),j:suma(q,2)}));
const txt=(id,r)=>DEF[id].s(r.v);
return{DEF,load,posa,add,txt,sync,fama,famaFi,famaTop};
})();
