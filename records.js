/* SambaParty · rècords dels minijocs. Es guarden al navegador de la tele: els 10 millors de cada joc, un per persona.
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
  write(d);if(!now.length)return null;
  const best=now.map(x=>x[1]).sort((a,b)=>cmp(id,a,b))[0];if(old&&cmp(id,best,old)>=0)return null;
  return{win:now.filter(x=>!cmp(id,x[1],best)).map(x=>x[0]),rec:best,old}}
const txt=(id,r)=>DEF[id].s(r.v);
return{DEF,load,add,txt};
})();
