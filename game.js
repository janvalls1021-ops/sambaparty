/* SambaParty · motor de joc
   La tele és l'amfitrió (tauler, regles, animacions); els mòbils són comandaments. */
(function(){
'use strict';
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const rnd=n=>1+Math.floor(Math.random()*n);
const pickR=a=>a[Math.floor(Math.random()*a.length)];
const charOf=p=>window.CHARS&&CHARS.find(c=>c.id===p.char);
const figOf=(p,pose)=>{const c=charOf(p);return charSVG(c||{name:p.name,color:p.color},{pose})};
const pose=(p,k,ms=2800)=>{if(window.Board3D&&Board3D.pose)Board3D.pose(p,k,ms)};

/* ================= REGLES ================= */
/* Y bruixa (et lliguen a la foguera: a la ronda següent, amb dobles surts i avances; si no, t'alliberen i perds el torn) · S sortida · N normal · A +3 · R −3 · K −6 · I intercanvi · D duel · U 1 contra tots · C cofre · F cim */
/* 3 zones de 20 caselles: platja, jungla i muntanya. X = camí estret vora el precipici */
/* sense cofre. Cada zona amb bons i dolents equilibrats; res de dolent just després de l'ogre;
   el duel de la muntanya on s'hi cau de veritat (després de la cova tothom tira des del mateix lloc) */
const LAYOUT='SNNANZNRNINNNNNNDJNN'+'NIYLNNNTNHNNJUNNNEWN'+'ANINXNNDNENRNNQNNIKF'; /* abans del cim: OVNI i −6. Els duels (D i U) són on, sent 4 o 5, s'hi cau cap a 1 cop per partida cadascun (simulat): ho vol en Jan */
/* el tigre fa recular 7, però mai no fa tornar a passar la liana: s'atura a la primera casella després del forat */
const tigreTo=i=>Math.max(0,i-7,i>LAYOUT.indexOf('L')?LAYOUT.indexOf('L')+1:0);
/* duels: si sou 3 o menys, d'1 contra 1; si sou 4, 5 o 6, sempre per equips (mai 1 contra 1). Aquests jocs només surten aquí, mai a les rondes (ho vol en Jan) */
const EQUIP=['corda','cec','kart','tira','comba'];
/* 1 contra tots: qui cau a la casella U juga sol contra la resta (amb 2 jugadors, és un duel normal) */
const UNS=['ganxo','allau','pop'];
const N=LAYOUT.length, LAST=N-1, NEED=6;
const TYPE={
  S:{fill:'#ffffff',side:'#c9d6dc',txt:''},N:{fill:'#fff3d1',side:'#d9b46a',txt:''},
  A:{fill:'#2ec4b6',side:'#1b8a80',txt:'+3'},E:{fill:'#22b07d',side:'#167553',txt:'+4'},H:{fill:'#139a4c',side:'#0b6331',txt:'+5'},
  R:{fill:'#ff8a5f',side:'#b8583a',txt:'−3'},J:{fill:'#ff5a5f',side:'#b8343a',txt:'−4'},M:{fill:'#d62839',side:'#8f1a26',txt:'−5'},K:{fill:'#9e1525',side:'#5e0b15',txt:'−6'},
  Z:{fill:'#1f1f27',side:'#000000',txt:'LIMO'},W:{fill:'#8fd3ff',side:'#4a93c9',txt:'ARC'},
  I:{fill:'#7b61ff',side:'#4c38b8',txt:'OVNI'},D:{fill:'#f77f00',side:'#b05a00',txt:'VS'},U:{fill:'#e0379b',side:'#8f1f62',txt:'TOTS'},
  F:{fill:'#ffffff',side:'#c9d6dc',txt:''},
  L:{fill:'#3f9f50',side:'#25672f',txt:'LIANA'},
  X:{fill:'#6a3a28',side:'#3a1d12',txt:'PRECIPICI'},Q:{fill:'#6f9a44',side:'#3f5a24',txt:'OGRE'},T:{fill:'#c9a46a',side:'#7a5a3a',txt:'FERES'},Y:{fill:'#5b2a86',side:'#36184f',txt:'BRUIXA'}
};
/* cada salt del tauler ha de caber sencer i acabar en una casella blanca, sense topar amb la liana, l'ogre ni el cim */
[...LAYOUT].forEach((c,i)=>{const J={A:[3],E:[4],H:[5],R:[-3],J:[-4],M:[-5],K:[-6],Z:[10],W:[-10],T:[7,tigreTo(i)-i]}[c]||[];J.forEach(d=>console.assert(LAYOUT[i+d]==='N'&&!/[LXQ]/.test(d>0?LAYOUT.slice(i+1,i+d+1):''),'casella incoherent',i,c,d))});
/* als jocs per equips (p.mgDau) tot l'equip té els mateixos daus */
function diceFor(rank,p){return p&&p.mgDau?p.mgDau:rank===0?[6,6]:rank===1?[6,3]:rank===2?[6,2]:[6]}
const diceTxt=d=>d.map(x=>'d'+x).join(' + ');
const ZONES=[
  {name:'La Platja',color:'#ffb400',icon:'🏖️'},{name:'La Jungla',color:'#2e9e4f',icon:'🌴'},{name:'La Muntanya',color:'#8a8f98',icon:'⛰️'}
];

/* ================= MÓN ================= */
const WW=1600, WH=2600;
const ROWS=[[2440,560],[2170,520],[1900,470],[1630,420],[1360,370],[1090,310],[830,250],[590,180]];
const SUMMIT=[800,330];
function catmull(pts,seg){
  const out=[];
  for(let i=0;i<pts.length-1;i++){
    const p0=pts[i-1]||pts[i],p1=pts[i],p2=pts[i+1],p3=pts[i+2]||p2;
    for(let s=0;s<seg;s++){const t=s/seg,t2=t*t,t3=t2*t;
      out.push([0,1].map(k=>0.5*((2*p1[k])+(-p0[k]+p2[k])*t+(2*p0[k]-5*p1[k]+4*p2[k]-p3[k])*t2+(-p0[k]+3*p1[k]-3*p2[k]+p3[k])*t3)));}
  }
  out.push(pts[pts.length-1]);return out;
}
const WAY=(()=>{
  const w=[];
  ROWS.forEach(([y,hw],k)=>{
    const L=[800-hw,y],R=[800+hw,y];
    if(k%2===0){w.push(L,R)}else{w.push(R,L)}
    const nx=ROWS[k+1];
    if(nx){const side=k%2===0?1:-1;w.push([800+side*(Math.max(hw,nx[1])+70),(y+nx[0])/2])}
  });
  w.push([800+60,ROWS[7][0]-140]);w.push(SUMMIT);
  return w;
})();
const DENSE=catmull(WAY,40);
const PTS=(()=>{
  const L=[0];for(let i=1;i<DENSE.length;i++)L.push(L[i-1]+Math.hypot(DENSE[i][0]-DENSE[i-1][0],DENSE[i][1]-DENSE[i-1][1]));
  const out=[];let j=0;
  for(let n=0;n<N;n++){const tg=L[L.length-1]*n/(N-1);while(j<L.length-1&&L[j]<tg)j++;out.push(DENSE[j])}
  out[LAST]=SUMMIT;return out;
})();
const ZSTART=[0,20,40];
const GATE_AT=[LAYOUT.indexOf('X'),LAYOUT.indexOf('Q')]; /* camí estret: tothom s'hi atura */
const ZONE_OF=LAYOUT.split('').map((_,i)=>ZSTART.filter(z=>z<=i).length-1);

function hwAt(y){
  if(y>=ROWS[0][0])return ROWS[0][1];
  for(let i=0;i<ROWS.length-1;i++){const [y0,h0]=ROWS[i],[y1,h1]=ROWS[i+1];if(y<=y0&&y>=y1)return h0+(h1-h0)*(y0-y)/(y0-y1)}
  const [y7,h7]=ROWS[7];return Math.max(90,h7-(y7-y)*0.32);
}
function mountainPath(){
  const L=[],R=[];
  for(let y=2560;y>=360;y-=40){
    const n1=Math.sin(y*0.013)*26+Math.sin(y*0.031)*12, n2=Math.cos(y*0.011)*24+Math.sin(y*0.027)*14;
    const hw=hwAt(y)+150;
    L.push([800-hw+n1,y]);R.push([800+hw+n2,y]);
  }
  const pts=[[0,2600],...L,[740,330],[760,350],[800,340],[840,350],[860,330],...R.reverse(),[WW,2600]];
  return 'M'+pts.map(p=>p[0].toFixed(0)+' '+p[1].toFixed(0)).join(' L')+' Z';
}
function palm(x,y,s,d){return `<g transform="translate(${x} ${y}) scale(${s})"><g class="sway" style="animation-delay:${d||0}s"><path d="M0 0 C-4 -40 6 -80 20 -112" stroke="#8a5a2b" stroke-width="10" fill="none" stroke-linecap="round"/><g fill="#2e9e4f" stroke="#1f6b35" stroke-width="3"><path d="M20 -112 C-12 -132 -44 -120 -58 -98 C-26 -110 -4 -110 20 -112Z"/><path d="M20 -112 C48 -138 84 -130 96 -104 C66 -116 44 -116 20 -112Z"/><path d="M20 -112 C12 -144 28 -158 52 -160 C34 -144 28 -130 20 -112Z"/><path d="M20 -112 C-6 -104 -18 -80 -14 -60 C-2 -84 8 -98 20 -112Z"/><path d="M20 -112 C44 -100 56 -78 52 -58 C42 -82 32 -98 20 -112Z"/></g><circle cx="16" cy="-108" r="7" fill="#7a4a1e"/><circle cx="27" cy="-106" r="7" fill="#7a4a1e"/></g></g>`}
function tree(x,y,s){return `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-8" y="-30" width="16" height="40" rx="4" fill="#6b4226"/><circle cx="0" cy="-60" r="46" fill="#1f7a3c"/><circle cx="-26" cy="-46" r="32" fill="#25904a"/><circle cx="26" cy="-48" r="32" fill="#25904a"/><circle cx="-8" cy="-78" r="26" fill="#3cb35c"/><circle cx="12" cy="-70" r="14" fill="#5fd07a" opacity=".7"/></g>`}
function rock(x,y,s,c){return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-50 0 L-40 -40 L-10 -62 L28 -54 L52 -20 L46 0 Z" fill="${c||'#7d8a93'}" stroke="#4a555c" stroke-width="3"/><path d="M-10 -62 L28 -54 L12 -30 Z" fill="#a9b4ba"/></g>`}
function worldSVG(){
  const road=DENSE.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' ');
  let sq='';
  PTS.forEach((p,i)=>{
    const t=LAYOUT[i];if(t==='F')return;
    const T=TYPE[t],rx=i===0?58:46,ry=rx*0.62;
    sq+=`<g><ellipse cx="${p[0]}" cy="${p[1]+18}" rx="${rx+6}" ry="${ry+4}" fill="rgba(0,0,0,.22)"/><ellipse cx="${p[0]}" cy="${p[1]+10}" rx="${rx}" ry="${ry}" fill="${T.side}" stroke="#1f2d3d" stroke-width="4"/><ellipse cx="${p[0]}" cy="${p[1]}" rx="${rx}" ry="${ry}" fill="${T.fill}" stroke="#1f2d3d" stroke-width="4"/><ellipse cx="${p[0]-rx*0.25}" cy="${p[1]-ry*0.35}" rx="${rx*0.45}" ry="${ry*0.25}" fill="#fff" opacity=".35"/>`+
      (T.txt?`<text x="${p[0]}" y="${p[1]+13}" text-anchor="middle" font-family="Titols,sans-serif" font-size="${T.txt.length>1?36:44}" fill="#fff" stroke="#1f2d3d" stroke-width="7" paint-order="stroke">${T.txt}</text>`
       :`<text x="${p[0]}" y="${p[1]+10}" text-anchor="middle" font-family="Titols,sans-serif" font-size="${i===0?24:28}" fill="#a07a2e">${i===0?'SORTIDA':i}</text>`)+'</g>';
  });
  const smoke=[0,1,2,3].map(i=>`<circle class="smoke" style="animation-delay:${i*1.5}s" cx="${800+(i%2?20:-15)}" cy="300" r="${26+i*4}" fill="#d9d4cf"/>`).join('');
  const clouds=[[200,180,1],[1100,420,1.3],[500,700,.9],[1300,1000,1.1],[150,1300,.8]].map(([x,y,s],i)=>`<g class="cloud" style="animation-duration:${50+i*12}s;animation-delay:-${i*9}s"><g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="0" rx="90" ry="34" fill="#fff"/><ellipse cx="-40" cy="-18" rx="50" ry="36" fill="#fff"/><ellipse cx="34" cy="-26" rx="56" ry="42" fill="#fff"/></g></g>`).join('');
  return `<svg viewBox="0 0 ${WW} ${WH}" width="${WW}" height="${WH}" xmlns="http://www.w3.org/2000/svg">
<defs>
 <linearGradient id="gSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb38a"/><stop offset=".18" stop-color="#7fd6f5"/><stop offset="1" stop-color="#c8f0fc"/></linearGradient>
 <linearGradient id="gMount" gradientUnits="userSpaceOnUse" x1="0" y1="300" x2="0" y2="2600">
  <stop offset="0" stop-color="#4a2f26"/><stop offset=".17" stop-color="#6b3f2e"/>
  <stop offset=".18" stop-color="#8d969c"/><stop offset=".39" stop-color="#7a858c"/>
  <stop offset=".40" stop-color="#4fb06a"/><stop offset=".62" stop-color="#3fa45d"/>
  <stop offset=".63" stop-color="#23853f"/><stop offset=".86" stop-color="#2a9548"/>
  <stop offset=".87" stop-color="#f5d080"/><stop offset="1" stop-color="#ffe3a3"/>
 </linearGradient>
 <linearGradient id="gSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2fc3d6"/><stop offset="1" stop-color="#0e7f9e"/></linearGradient>
 <radialGradient id="gLava"><stop offset="0" stop-color="#ffe066"/><stop offset=".5" stop-color="#ff7a1a"/><stop offset="1" stop-color="#e8452c" stop-opacity="0"/></radialGradient>
 <linearGradient id="gFall" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8fe3f2"/><stop offset=".5" stop-color="#d9f7fd"/><stop offset="1" stop-color="#6fd3e8"/></linearGradient>
</defs>
<rect width="${WW}" height="${WH}" fill="url(#gSky)"/>
${clouds}
<rect y="2380" width="${WW}" height="240" fill="url(#gSea)"/>
<path d="${mountainPath()}" fill="url(#gMount)" stroke="#2b3a2e" stroke-width="6"/>
<!-- platja -->
<path class="wave" d="M0 2560 Q100 2530 200 2560 T400 2560 T600 2560 T800 2560 T1000 2560 T1200 2560 T1400 2560 T1600 2560 T1800 2560 V2600 H0 Z" fill="#7fe3ee" opacity=".8"/>
<path class="wave w2" d="M-200 2585 Q-100 2565 0 2585 T200 2585 T400 2585 T600 2585 T800 2585 T1000 2585 T1200 2585 T1400 2585 T1600 2585 V2600 H-200 Z" fill="#fff" opacity=".55"/>
${palm(120,2420,1.3,0)}${palm(1480,2400,1.4,.7)}${palm(1530,2240,1,1.2)}${palm(70,2250,1.1,.4)}
<g transform="translate(1410 2520)"><path d="M0 0 L0 -110" stroke="#fff" stroke-width="6"/><path d="M-80 -100 Q0 -150 80 -100 Z" fill="#ff5a5f" stroke="#1f2d3d" stroke-width="4"/><path d="M-27 -125 Q0 -150 27 -125 L0 -100 Z" fill="#fff"/></g>
<!-- jungla -->
${tree(130,2070,1)}${tree(1470,2060,1.1)}${tree(200,1820,.9)}${tree(1420,1800,1)}${tree(1300,1980,.7)}${tree(320,1990,.7)}
<path d="M90 1740 C120 1800 100 1860 140 1900" stroke="#1f6b35" stroke-width="6" fill="none"/>
<!-- riu i cascada -->
<path d="M1190 1170 Q1260 1150 1330 1180 L1330 1710 Q1260 1730 1190 1710 Z" fill="url(#gFall)" stroke="#1f6b8a" stroke-width="4"/>
<path class="falls" d="M1215 1180 V1710 M1260 1170 V1715 M1305 1178 V1710" stroke="#fff" stroke-width="8" stroke-dasharray="40 30" opacity=".8"/>
<ellipse cx="1260" cy="1725" rx="130" ry="34" fill="#3fc9e0" stroke="#1f6b8a" stroke-width="4"/>
<ellipse class="splash" cx="1260" cy="1715" rx="80" ry="14" fill="#fff" opacity=".7"/>
${tree(1430,1520,.8)}${tree(170,1500,.9)}${tree(260,1300,.7)}
<!-- coves -->
<path d="M250 1130 Q330 980 410 1130 Z" fill="#2b2f33" stroke="#4a555c" stroke-width="6"/>
<path d="M270 1130 Q330 1010 390 1130" fill="none" stroke="#ffd166" stroke-width="3" stroke-dasharray="6 10" opacity=".6"/>
${rock(1270,1100,1.2)}${rock(1180,960,.8)}${rock(420,860,.9)}${rock(1340,870,.7,'#6b7a85')}${rock(230,960,.7)}
<!-- volcà -->
<path d="M790 360 C770 450 700 520 690 640" stroke="#ff7a1a" stroke-width="16" fill="none" stroke-linecap="round" class="lava"/>
<path d="M830 360 C850 470 930 560 960 700" stroke="#ff7a1a" stroke-width="14" fill="none" stroke-linecap="round" class="lava"/>
<ellipse cx="800" cy="345" rx="120" ry="40" fill="url(#gLava)" class="glow"/>
${smoke}
<!-- camí -->
<path d="${road}" fill="none" stroke="#5e4630" stroke-width="58" stroke-linecap="round" stroke-linejoin="round" opacity=".35" transform="translate(0 10)"/>
<path d="${road}" fill="none" stroke="#f3dca6" stroke-width="50" stroke-linecap="round" stroke-linejoin="round"/>
<path d="${road}" fill="none" stroke="#fff7e0" stroke-width="8" stroke-dasharray="4 26" stroke-linecap="round"/>
${sq}
<!-- cim -->
<g transform="translate(${SUMMIT[0]} ${SUMMIT[1]})"><ellipse cx="0" cy="22" rx="86" ry="30" fill="#5e3d27" stroke="#1f2d3d" stroke-width="4"/><ellipse cx="0" cy="10" rx="86" ry="30" fill="#ffd166" stroke="#1f2d3d" stroke-width="4"/><rect x="-4" y="-150" width="8" height="160" fill="#1f2d3d"/><path class="flag" d="M4 -148 Q50 -160 96 -134 Q50 -110 4 -112 Z" fill="#ff5a5f" stroke="#1f2d3d" stroke-width="4"/><text x="0" y="22" text-anchor="middle" font-family="Titols,sans-serif" font-size="34" fill="#fff" stroke="#1f2d3d" stroke-width="6" paint-order="stroke">CIM</text></g>
</svg>`;
}

/* ================= CSS ================= */
function css(){
  if($('#gameCss'))return;
  const st=document.createElement('style');st.id='gameCss';
  st.textContent=`
#game{position:fixed;inset:0;display:grid;grid-template-columns:minmax(0,1fr);gap:0;padding:0;background:#0e7f9e;z-index:5;font-family:Nunito,system-ui,sans-serif}
#board{position:relative;border-radius:0;overflow:hidden;background:#7fd6f5;box-shadow:0 8px 0 rgba(0,0,0,.25)}
#world{position:absolute;left:0;top:0;width:${WW}px;height:${WH}px;transform-origin:0 0;transition:transform 1s cubic-bezier(.45,.05,.25,1)}
#world>svg{position:absolute;inset:0}
.tok{position:absolute;left:0;top:0;width:96px;height:300px;transition:transform .3s cubic-bezier(.3,.7,.4,1);will-change:transform}
.tok .in{width:100%;height:100%}
.tok .fig{width:100%;height:100%;overflow:visible}
.tok.me .in{filter:drop-shadow(0 0 10px #fff) drop-shadow(0 0 4px #ffd166)}
.cloud{animation:drift 60s linear infinite}
@keyframes drift{from{transform:translateX(-300px)}to{transform:translateX(1900px)}}
.wave{animation:wave 4s ease-in-out infinite alternate}.w2{animation-duration:3s}
@keyframes wave{to{transform:translateX(-120px)}}
.sway{transform-box:fill-box;transform-origin:50% 100%;animation:sway 3.4s ease-in-out infinite alternate}
@keyframes sway{from{transform:rotate(-4deg)}to{transform:rotate(4deg)}}
.falls{animation:fall .8s linear infinite}@keyframes fall{to{stroke-dashoffset:-70}}
.splash{animation:pulse 1.2s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:center}
.glow{animation:pulse 1.6s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:center}
@keyframes pulse{from{transform:scale(.9);opacity:.7}to{transform:scale(1.1);opacity:1}}
.smoke{animation:smoke 6s ease-out infinite;opacity:0;transform-box:fill-box;transform-origin:center}
@keyframes smoke{0%{transform:translate(0,0) scale(.5);opacity:0}15%{opacity:.8}100%{transform:translate(40px,-260px) scale(2.2);opacity:0}}
.lava{stroke-dasharray:30 18;animation:lava 2s linear infinite}@keyframes lava{to{stroke-dashoffset:-96}}
.flag{transform-box:fill-box;transform-origin:0 50%;animation:flag 1s ease-in-out infinite alternate}@keyframes flag{to{transform:skewY(-6deg) scaleX(.92)}}
/* HUD */
.hud{position:absolute;pointer-events:none}
#hTop{top:14px;left:14px;right:14px;display:flex;justify-content:space-between;gap:10px}
.pill{background:rgba(255,253,246,.95);border-radius:99px;padding:8px 18px;font:400 22px "Titols",sans-serif;color:#0b3c5d;box-shadow:0 4px 0 rgba(0,0,0,.18)}
#hZone{color:#fff}
:root{--navy:#1f2d3d;--cream:#fff8e8}
.toy{background:var(--cream);border:4px solid var(--navy);border-radius:20px;box-shadow:0 6px 0 rgba(31,45,61,.35);color:var(--navy)}
.ttl{font-family:"Titols",sans-serif;color:#fff;text-shadow:var(--relleu)}
#hTop{top:14px;left:300px;right:14px;justify-content:center}
#hRoundW{position:absolute;right:14px;top:76px;display:flex;align-items:flex-start}
#hRoundW i{display:none;width:36px;height:50px;background:#c2185b;border:4px solid var(--navy);margin-top:14px}#hRoundW i:first-child{border-right:0;border-radius:10px 0 0 10px}#hRoundW i:last-child{border-left:0;border-radius:0 10px 10px 0}
#hRound{font-size:30px;background:#ff5a5f;border:4px solid var(--navy);border-radius:18px;padding:4px 18px;box-shadow:0 6px 0 rgba(31,45,61,.35)}#hZone[hidden]{display:none}
#hZoneW{position:absolute;right:14px;top:14px;display:flex;gap:8px;align-items:center}
#hZone{display:flex;align-items:center;gap:8px;font-size:28px;padding:6px 16px;border:4px solid var(--navy);border-radius:18px;box-shadow:0 6px 0 rgba(31,45,61,.35)}
#hMute{font:800 14px Nunito;min-height:0;padding:6px 10px;border-radius:12px;border:3px solid var(--navy);background:var(--cream);color:var(--navy);pointer-events:auto;cursor:pointer;box-shadow:0 4px 0 rgba(31,45,61,.35)}
#hRank{left:14px;top:14px;width:200px;display:grid;gap:6px}
#hRank .rk{display:flex;align-items:center;gap:9px;padding:5px 10px 5px 5px;border-radius:16px;transition:transform .25s}
#hRank .rk.now{border-color:#ff5a5f;transform:translateX(8px) scale(1.04)}
#hRank .ps{font:400 22px "Titols";width:32px;height:32px;border-radius:9px;border:3px solid var(--navy);display:grid;place-items:center;flex:none}
#hRank .hc{width:50px;height:50px;border-radius:50%;border:3px solid var(--navy);overflow:hidden;flex:none}
#bdg{display:grid}#bdg>div{padding:0 6px;min-width:0}#bdgT{height:112px;display:grid;place-items:center;position:relative;z-index:3}.med{width:76px;height:76px;border-radius:50%;display:grid;place-items:center;font-size:42px;flex:none}.bdgA{display:flex;align-items:center;gap:18px;padding:12px 34px 12px 14px;animation:bdgIn .4s cubic-bezier(.2,1.6,.4,1)}.bdgA b{display:block;font:400 36px/1.05 'Titols';white-space:nowrap}.bdgA small{display:block;font:800 24px/1.2 Nunito;opacity:.75}.bdgA .qui{font:400 32px/1.1 'Titols';color:#e5383b;opacity:1}.bgr{min-height:200px;padding-bottom:5px;box-sizing:border-box}.bdgG{display:grid;justify-items:center;align-content:start;gap:6px;text-align:center;padding:10px 10px 12px;min-height:174px;position:relative;z-index:2}.bdgG b{text-wrap:balance;font:400 23px/1.05 'Titols'}.bdgG small{text-wrap:balance;font:800 17px/1.15 Nunito;opacity:.85}.bps{display:grid;gap:4px;align-content:start;min-height:calc(var(--mp)*42px)}.bdgP{display:flex;align-items:center;gap:8px;padding:4px 10px 4px 4px;font:400 15px/1 'Titols';animation:bdgIn .35s cubic-bezier(.2,1.6,.4,1)}.bdgP .med{width:32px;height:32px;font-size:18px}@keyframes bdgIn{from{transform:scale(.2) rotate(-12deg);opacity:0}}
#hRank .nm{font-weight:800;font-size:16px;line-height:1.1;flex:1;min-width:0}#hRank .bar{display:block;height:7px;margin-top:5px;border-radius:5px;background:#e3e8ec;overflow:hidden}#hRank .bar i{display:block;height:100%;border-radius:5px}
#hMsg{background:var(--cream)!important;border:4px solid var(--navy);border-radius:22px!important;box-shadow:0 6px 0 rgba(31,45,61,.35)!important;padding-left:110px!important;padding-right:28px!important;text-align:left!important;min-height:64px}
#hMsg .hm{position:absolute;left:14px;top:-28px;width:84px;height:84px;border-radius:50%;border:4px solid var(--navy);overflow:hidden}.hc img,.hm img{width:100%;height:100%;display:block}
#hMsg b,#hMsg span{color:var(--navy)!important}
#hMsg{left:50%;bottom:18px;transform:translateX(-50%);width:max-content;max-width:min(760px,92%);transition:opacity .4s,transform .3s;background:rgba(255,253,246,.97);border-radius:22px;padding:14px 22px;text-align:center;box-shadow:0 6px 0 rgba(0,0,0,.2);transition:transform .3s}
#hMsg b{display:block;font:400 34px/1.1 "Titols",sans-serif;color:#0b3c5d}.prow{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:flex;gap:14px}.pr{display:grid;justify-items:center;gap:4px;background:var(--cream);border:4px solid var(--navy);border-radius:20px;padding:12px 14px;min-width:120px;box-shadow:0 6px 0 rgba(31,45,61,.35);animation:banIn .4s both}.pr>b{font:400 30px 'Titols';color:#0b3c5d}.pr .hc{width:70px;height:70px;border-radius:50%;border:3px solid var(--navy);overflow:hidden}.pr span{font-weight:800;color:#0b3c5d}.pr small{font-weight:800;color:#0b3c5d;opacity:.6}.pr em{display:flex;gap:4px;font-style:normal}.pr em i{font:400 22px 'Titols';font-style:normal;width:34px;height:34px;display:grid;place-items:center;background:#fff;border:3px solid var(--navy);border-radius:8px;color:#0b3c5d}.pr:first-child{border-color:#e0a400;background:#fff6d6}#hMsg.good{border-color:#e0a400!important;background:#fff6d6!important}#hMsg.bad{border-color:#d62839!important;background:#ffe3e3!important}#hMsg.good b{color:#a86b00!important}#hMsg.bad b{color:#b3122a!important}
#hMsg span{display:block;font-weight:800;color:#0b3c5d;opacity:.7;margin-top:4px;min-height:1.2em}
#hMsg.pop{animation:pop .35s}
@keyframes pop{0%{transform:translateX(-50%) scale(.9)}60%{transform:translateX(-50%) scale(1.04)}100%{transform:translateX(-50%) scale(1)}}
#hCenter{inset:0;display:grid;place-items:center;transition:background .3s}
#hCenter>*{pointer-events:none}
.rps{display:flex;gap:14vw;align-items:center}.hnd em{font:400 min(5vw,52px) 'Titols';font-style:normal;color:#fff;letter-spacing:.04em;text-transform:uppercase}.hnd{display:grid;justify-items:center;gap:10px}.rpv{font:400 min(8vw,92px)/1 'Titols';color:#fff;border-radius:26px;padding:14px 44px;box-shadow:0 8px 0 rgba(0,0,0,.25);animation:rpp .3s}@keyframes rpp{from{transform:scale(.6)}60%{transform:scale(1.08)}to{transform:none}}.rpc{display:flex;gap:5vw;align-items:center}.rpc>div{display:grid;justify-items:center;gap:8px;width:min(32vw,360px);padding:18px 14px;border-radius:32px;background:#fff;border:10px solid #cfd8e3;color:#1f2d3d;transition:transform .3s,opacity .3s,filter .3s}.rpc i{font:400 min(3vw,34px)/1.1 'Titols';font-style:normal;color:#fff;border-radius:14px;padding:6px 18px}.rpc span{font-size:min(15vw,170px);line-height:1.1}.rpc em{font:400 min(4.4vw,50px)/1 'Titols';font-style:normal;text-transform:uppercase}.rpc>div.w{border-color:#22b573;transform:scale(1.1)}.rpc>div.l{filter:grayscale(1) brightness(.8);transform:scale(.82)}.hnd span{width:min(24vw,240px);aspect-ratio:1;border-radius:50%;border:7px solid #1f2d3d;display:grid;place-items:center;font-size:min(13vw,130px);box-shadow:0 10px 0 rgba(31,45,61,.4)}.hnd b{font-size:34px}.hnd.sh span{animation:rpsh .25s ease-in-out infinite alternate}.hnd.won span{animation:pop .35s;transform:scale(1.12)}.hnd.lost{opacity:.55;transform:scale(.85)}@keyframes rpsh{from{transform:translateY(0)}to{transform:translateY(-34px) rotate(-8deg)}}
.ban{font:400 clamp(44px,7vw,96px) "Titols",sans-serif;color:#fff;padding:14px 44px;border-radius:28px;text-shadow:0 5px 0 rgba(0,0,0,.25);box-shadow:0 10px 0 rgba(0,0,0,.25);animation:banIn .5s cubic-bezier(.2,1.4,.4,1)}
.ban small{display:block;font:800 20px Nunito,sans-serif;text-shadow:none;opacity:.9;text-align:center}
@keyframes banIn{from{transform:scale(.3) rotate(-8deg);opacity:0}to{transform:none;opacity:1}}
.ban.out{animation:banOut .35s forwards}@keyframes banOut{to{transform:scale(1.4);opacity:0}}
/* daus 3D */
.pips{width:76%;height:76%;display:grid;grid-template:repeat(3,1fr)/repeat(3,1fr)}
.pips i{width:22px;height:22px;border-radius:50%;background:#1f2d3d;place-self:center}
.hSteps{position:absolute;left:50%;top:84px;transform:translateX(-50%);font:400 84px "Titols",sans-serif;color:#fff;text-shadow:0 5px 0 rgba(0,0,0,.35);pointer-events:none;z-index:2}.hSteps.pop{animation:banIn .25s}
.dtot{font:400 70px "Titols",sans-serif;color:#fff;text-shadow:0 5px 0 rgba(0,0,0,.3);text-align:center;margin-top:20px;animation:banIn .4s}
/* cofre */
.card2{background:#fffdf6;border-radius:24px;padding:18px 28px;font:400 34px/1.1 "Titols",sans-serif;color:#0b3c5d;box-shadow:0 8px 0 rgba(0,0,0,.25);text-align:center;max-width:620px;animation:banIn .45s}
/* duel */
#pIntro{inset:0;z-index:7}#pIntro video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transform:scale(.5);transition:opacity .35s,transform .5s cubic-bezier(.2,.8,.2,1);pointer-events:none}#pIntro video.on{opacity:1;transform:none}#pIntro .fos{position:absolute;inset:0;background:#000}
#pIntro .sub{position:absolute;left:0;right:0;bottom:13.5%;text-align:center;font:800 clamp(22px,2.5vw,46px)/1.25 Nunito,sans-serif;color:#fff;text-shadow:0 2px 3px rgba(0,0,0,.85),0 0 26px rgba(0,0,0,.8);padding:0 10%;opacity:0;transform:translateY(8px);transition:opacity .3s}#pIntro .sub.on{opacity:1;transform:none;transition:opacity .45s,transform .45s}#pIntro .sub span{animation:subin .35s}@keyframes subin{from{opacity:0}}
#pIntro .so{position:absolute;left:50%;top:13%;transform:translateX(-50%);font:800 20px Nunito,sans-serif;color:#fff;background:rgba(0,0,0,.55);border-radius:99px;padding:8px 20px}
#skipIntro{position:absolute;right:24px;bottom:2.6%;font:800 18px Nunito,sans-serif;background:rgba(255,255,255,.12);color:#fff;border:1.5px solid rgba(255,255,255,.55);border-radius:99px;padding:7px 22px;box-shadow:none;cursor:pointer}
#quip{right:16px;bottom:110px;display:flex;align-items:flex-end;gap:6px;transform:translateX(130%);transition:transform .35s cubic-bezier(.2,1.4,.4,1);z-index:6}
#quip.on{transform:none}#quip .qfig img{height:250px;width:auto;display:block}#quip .qb{padding:10px 16px;font:400 24px "Titols";max-width:260px;margin-bottom:120px}
.jump{animation:jump .6s ease-in-out infinite alternate}@keyframes jump{to{transform:translateY(-18px)}}
.vs{display:flex;align-items:center;gap:30px}.vs .fig{height:280px;width:auto}
/* 1 contra tots: qui juga sol, enorme; la resta, junts i petits */
.un{display:flex;align-items:flex-end;justify-content:center;gap:2.4vw;margin:0 0 2vh}.un div{display:grid;justify-items:center;gap:6px}.un .fig{width:auto;height:min(34vh,20vw)}.un .unT{display:flex;align-items:flex-end;gap:1vw}.un .unT .fig{height:min(19vh,11vw)}.un span{color:#fff;border-radius:99px;padding:2px 14px;font:400 clamp(16px,2.4vh,28px) "Titols",sans-serif}.un>b{align-self:center;font:400 clamp(44px,9vh,96px)/1 "Titols",sans-serif;color:#e0379b}
/* triar companys al duel per equips */
.tq{display:grid;justify-items:center;gap:2vh}.tq .ttl{font-size:clamp(40px,8vh,84px)}.tqR{display:flex;align-items:stretch;gap:3vw}.tqA,.tqB{display:flex;align-items:flex-end;gap:12px;padding:20px 22px 16px;border-radius:32px;background:rgba(255,253,246,.22)}.tqA{background:#ff5a5f;box-shadow:0 8px 0 #a3262f}
.tqF{position:relative;display:grid;justify-items:center;gap:8px;transition:opacity .3s,filter .3s;--h:min(42vh,20vw)}.tq6 .tqF,.tq6 .tqA i{--h:min(32vh,15.5vw)}.tqF .fig{height:var(--h);width:auto;transition:transform .12s}.tqF b{box-sizing:border-box;max-width:calc(var(--h)*.74);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;background:#fff8e8;color:#1f2d3d;border-radius:99px;padding:3px 10px;font:400 clamp(15px,2.4vh,28px) "Titols",sans-serif}
.tqA i{--h:min(42vh,20vw);width:calc(var(--h)*.52);height:calc(var(--h) + 4vh);border:4px dashed rgba(255,255,255,.75);border-radius:22px;box-sizing:border-box}.tqF.on .fig{transform:translateY(-14px) scale(1.06)}.tqF.on b{background:#ffd166}.tqF.off{opacity:.4;filter:grayscale(1)}
.vs b{font:400 110px "Titols",sans-serif;color:#ffd166;-webkit-text-stroke:5px #1f2d3d}
.lights{position:absolute;inset:0;display:grid;place-items:center}
.reflex{width:100%;height:100%;display:grid;place-items:center;transition:background .1s}
.reflex.wait{background:rgba(255,90,95,.55)}.reflex.go{background:rgba(46,196,182,.75)}
#confetti{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
/* panell lateral */
.side{display:grid;grid-template-rows:auto 1fr;gap:14px;min-height:0}
.side h3{margin:0;font:400 26px "Titols",sans-serif;color:#fff;text-shadow:0 3px 0 rgba(0,0,0,.25)}
#gRank{background:#fffdf6;border-radius:22px;padding:12px;overflow:auto;box-shadow:0 8px 0 rgba(0,0,0,.2)}
#gRank ol{list-style:none;margin:0;padding:0;display:grid;gap:8px}
#gRank li{display:grid;grid-template-columns:46px minmax(0,1fr) auto;gap:8px;align-items:center;background:#fff;border-radius:16px;padding:6px 10px;font-weight:800;color:#0b3c5d;border:3px solid transparent;transition:border-color .2s}
#gRank li.now{border-color:#ff5a5f}
#gRank .hd2{width:46px;height:50px;display:grid;place-items:center}#gRank .hd2 img{max-width:46px;max-height:50px}
#gRank small{display:block;font-weight:700;opacity:.65;font-size:13px}
#gRank .dc{font:400 17px "Titols",sans-serif}
#gRank .bar{height:6px;border-radius:9px;background:#e6edf0;margin-top:4px;overflow:hidden}#gRank .bar i{display:block;height:100%;background:#2ec4b6}
@media(max-width:900px){#game{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr) 160px}}
/* mòbil */
body.ingame{background:radial-gradient(circle,rgba(255,255,255,.18) 3px,transparent 4px) 0 0/26px 26px,linear-gradient(180deg,color-mix(in srgb,var(--me) 70%,#fff),var(--me))!important;background-attachment:fixed}
body.ingame #phone h1{display:none}
body.ingame .card{background:var(--cream,#fff8e8);border:4px solid #1f2d3d;border-radius:22px;box-shadow:0 6px 0 rgba(31,45,61,.35)}
#pHdr{display:flex;align-items:center;gap:12px;padding:10px 14px;margin-bottom:16px;text-align:left}
#pHdr .hc{width:56px;height:56px;border-radius:50%;border:4px solid #1f2d3d;overflow:hidden;flex:none}
#rfTV,#paTV{position:fixed;left:14px;bottom:14px;z-index:70;width:44px;height:44px;min-height:0;padding:0;border:0;border-radius:50%;background:#fff;color:#1f2d3d;font:800 24px/44px Nunito,sans-serif;box-shadow:0 4px 0 rgba(0,0,0,.12);opacity:.45;cursor:pointer}#paTV{left:68px}#rfTV:hover,#rfTV:focus-visible,#paTV:hover,#paTV:focus-visible{opacity:1}
#rfPh,#phone button.paB{flex:none;width:44px;height:44px;min-height:0;padding:0;border:0;border-radius:50%;background:#e8eef4;color:#1f2d3d;font:800 24px/44px Nunito,sans-serif;box-shadow:none}
#pHdr .paB{margin-left:auto}#pGame>.paB{position:absolute;right:12px;top:12px}
#pHdr b{font:400 26px "Titols",sans-serif;color:#1f2d3d}
body.ingame button{border:4px solid #1f2d3d;box-shadow:inset 0 -7px 0 rgba(0,0,0,.18),inset 0 4px 0 rgba(255,255,255,.35),0 6px 0 #1f2d3d;font-family:"Titols",sans-serif;font-weight:400;transition:transform .06s}
body.ingame button:active{transform:translateY(4px);box-shadow:inset 0 -5px 0 rgba(0,0,0,.18),0 2px 0 #1f2d3d}
.ttl{font-family:"Titols",sans-serif;color:#fff;text-shadow:var(--relleu)}
/* tele: estil clar minimalista (targetes blanques, sense vores gruixudes, color només als detalls) */
#hRank .rk,#hRound,#hMute,#hMsg,.pr,.bdgA,.bdgG,.bdgP,#quip .qb,#hCenter .toy:not(button),.card2,.dtot-x{background:#fff!important;border:0!important;box-shadow:0 4px 0 rgba(0,0,0,.12),0 10px 24px rgba(0,0,0,.1)!important;color:#1f2d3d}
#hRank .rk.now{box-shadow:0 0 0 3px #ff5a5f,0 4px 0 rgba(0,0,0,.12)!important}
#hRank .ps{border:0;border-radius:50%;color:#fff}#hRank .rk:nth-child(n+4) .ps{background:#a3afbb!important}#hRank .lf{display:block;font:800 13px Nunito,sans-serif;color:#5f6d7c;margin-top:2px}#hRank .hc,#hMsg .hm,.pr .hc{border:3px solid #fff!important;box-shadow:0 2px 6px rgba(0,0,0,.2)}
#hZoneW .ttl{-webkit-text-stroke:0;text-shadow:none;border-radius:99px!important;font-size:22px;padding:5px 16px}
#hZone{border:0!important;text-shadow:0 2px 0 rgba(0,0,0,.2)!important;box-shadow:0 4px 0 rgba(0,0,0,.12)!important}
#hRound{color:#1f2d3d}#hRound::before{content:'';display:inline-block;width:10px;height:10px;border-radius:50%;background:#ff5a5f;margin-right:8px;vertical-align:2px}
#hMute{border-radius:99px}
#hMsg:empty{display:none}/* abans del primer missatge hi sortia una píndola blanca buida */#hMsg{border-radius:99px!important;padding-left:96px!important}#hMsg .hm{width:72px;height:72px;top:-16px}#hMsg b{color:#1f2d3d!important}#hMsg span{color:#5f6d7c!important;opacity:1}/* a la tele, marcador i missatges una mica més grans: es llegeixen des del sofà */@media(min-width:1700px){#hMsg,#hRank{zoom:1.25}#hRank{width:226px}#hRank .nm{font-size:19px}#hRank .lf{font-size:17px;margin-top:0}#hMsg span{font-size:20px}#hMute{font-size:20px}}@media(min-width:2400px){#hMsg,#hRank{zoom:1.65}}@media(min-width:3400px){#hMsg,#hRank{zoom:2.4}}
#hCenter .ban{background:transparent!important;border:0;box-shadow:none;-webkit-text-stroke:0;color:#fff;text-shadow:var(--relleu);padding:0 20px 22px;position:relative;text-align:center}
#hCenter .ban::after{content:'';position:absolute;left:50%;bottom:0;width:90px;height:8px;margin-left:-45px;border-radius:9px;background:var(--c,#ffd166)}
#hCenter .ban small{opacity:1;margin-top:4px;text-shadow:0 2px 8px rgba(0,0,0,.6)}
#hCenter .dtot{text-shadow:var(--relleu)}
.hSteps{text-shadow:var(--relleu)}.hSteps.pop{animation:stepPop .22s}@keyframes stepPop{from{transform:translateX(-50%) scale(1.3)}to{transform:translateX(-50%)}}
#hCenter .ttl,.vs b,.hnd em{text-shadow:var(--relleu)}
#hCenter .toy .ttl,#pGame .ttl{color:#1f2d3d;text-shadow:none}.pnum.late>div{opacity:0}.pnum.late>.on{opacity:1;animation:pnumIn .32s cubic-bezier(.3,1.5,.5,1)}@keyframes pnumIn{from{opacity:0;transform:scale(.4)}}.pnum{display:grid;justify-items:center}.pnum div{display:grid;justify-items:center;align-content:start;gap:8px}.pnum b{font:400 24px 'Titols';color:#1f2d3d;background:#fff8e8;border:3px solid #1f2d3d;border-radius:99px;padding:2px 12px;white-space:nowrap}.pnum span{width:54px;height:54px;border-radius:50%;display:grid;place-items:center;font:400 32px 'Titols';color:#fff;text-shadow:0 2px 0 rgba(0,0,0,.25);box-shadow:0 4px 0 rgba(0,0,0,.15),0 8px 18px rgba(0,0,0,.2)}#bdg.cols{display:grid;gap:8px;align-items:start}#bdg.cols>div{display:grid;gap:6px;padding:0 4px}#bdg.cols .bdg{gap:8px;padding:6px 10px 6px 6px}#bdg.cols .med{width:44px;height:44px;font-size:24px;flex:none}#bdg.cols b{font-size:15px;line-height:1.1}#bdg.cols small{font-size:12px}#hCenter .toy .toy>div:first-child{border-bottom:0!important}.hnd span{border-color:#fff!important}
.med{border:0;box-shadow:inset 0 -6px 0 rgba(0,0,0,.15),0 4px 10px rgba(0,0,0,.2)}/* mentre es juga, el mòbil és un comandament: la capçalera és una tira fina i els botons omplen la pantalla */
html:has(body.playing){overflow:hidden;overscroll-behavior:none}
body.playing{overflow:hidden;padding:0!important;overscroll-behavior:none;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
body.playing #phone{touch-action:none}body.playing #pGame{touch-action:pan-y;overscroll-behavior:contain}@media(orientation:portrait){body.playing #pGame,body.playing #pGame button{touch-action:none}}/* girada, la llista la mou phoneInit */
body.playing #phone{display:block;min-height:0;padding:0}
/* tota la partida es juga amb el mòbil de costat. Si la pantalla és dreta (gir bloquejat), es gira sencera 90° d'un sol cop; MG3D.fingers i MG3D.rect ja donen el dit i els requadres girats */
body.playing #phone>div{position:fixed;left:0;top:0;box-sizing:border-box;width:100vw;max-width:none;height:100vh;height:var(--H,100dvh);margin:0;display:flex;flex-direction:column;gap:8px;padding:8px;transform:translate(0)}
body.playing.hb #phone>div{padding-bottom:66px}body.playing #phone h1{display:none}body.playing:has(#phone:not([hidden])){background:#19b5c9}
body.playing #hostBar{box-sizing:border-box;height:58px;padding:6px 10px!important}body.playing #hostBar button{min-height:0!important}
@media(orientation:portrait){body.playing #phone>div{left:100%;width:100vh;width:var(--H,100dvh);height:100vw;transform:rotate(90deg);transform-origin:0 0}body.playing #hostBar{left:58px!important;top:0;right:auto!important;bottom:auto!important;width:100vh;width:var(--H,100dvh);transform:rotate(90deg);transform-origin:0 0}}
body.playing #phone>div:has(>.mgp) #pHdr{display:none}body.playing #pGame.mgp{padding:6px 8px 10px}
body.playing #pHdr{flex:none;margin:0;padding:4px 10px;border-radius:16px;box-shadow:0 4px 0 rgba(31,45,61,.35)}
body.playing #pHdr .hc{width:34px;height:34px;border-width:3px}body.playing #pHdr b{font-size:20px}
#pGame{text-align:center;text-wrap:balance;flex:1;min-height:0;overflow:hidden auto;display:flex;flex-direction:column;justify-content:safe center;gap:10px;padding:12px;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
#pGame>*{flex:none}
/* .sd: dues columnes, el comandament i el text al costat */
#pGame .sd{flex:1 1 0;min-height:0;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-rows:minmax(0,1fr);gap:14px;align-items:center}#pGame .sd>.col{display:flex;flex-direction:column;justify-content:center;gap:6px;min-height:0;max-height:100%}#pGame .sd>.fill{height:100%;min-height:0}
/* balls i reaccions mentre no et toca */
#pGame .emoW{flex:1 1 0;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px}#pGame .emM{font:400 clamp(24px,8vmin,36px)/1.15 "Titols",sans-serif;color:#1f2d3d}#pGame .emC{display:flex;gap:10px}#pGame .emC small{display:none}
#pGame .emC button{min-height:46px;margin:0;padding:0 20px;font:800 16px Nunito,sans-serif;background:rgba(31,45,61,.07);color:#5b6b7a;box-shadow:none;border-radius:99px}#pGame .emC button[aria-expanded=true]{background:#1f2d3d;color:#fff}
/* obert: botons i missatge a l'esquerra, i el conjunt a la resta */
#pGame .emoW.ob{display:grid;align-items:stretch;justify-content:stretch;grid-template-columns:128px minmax(0,1fr);grid-template-rows:minmax(0,1fr) auto;gap:8px 12px}#pGame .ob .emM{font-size:17px;align-self:center;max-height:100%;overflow:hidden}#pGame .ob .emC{flex-direction:column}#pGame .ob .emC small{display:block;font:800 14px/1.15 Nunito,sans-serif;min-height:33px}
#pGame .emR[hidden]{display:none!important}#pGame .ob .emR{grid-column:2;grid-row:1/3}
#pGame .emR{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));grid-template-rows:repeat(2,minmax(0,1fr));gap:8px;min-height:0;transition:opacity .2s}#pGame .emR button{min-height:0;margin:0;padding:4px 4px 6px;display:flex;flex-direction:column;align-items:center;gap:2px;background:#e4eef2;color:#1f2d3d;box-shadow:0 4px 0 #bccdd5;font:800 14px/1.1 Nunito,sans-serif;border-radius:16px}
#pGame .emR i{flex:1 1 0;min-height:0;width:100%;border-radius:12px;background:#cfe3ec}#pGame .emR img{display:block;width:100%;height:100%;object-fit:contain}#pGame .emoW.no .emR{opacity:.4}
/* els jocs on s'escriu (Pinturillo i L'impostor) van sencers amb el mòbil dret: així el teclat del mòbil surt com sempre. body.dret el posa phone() */
body.playing.dret #phone>div{left:0;width:100vw;height:var(--P,var(--H,100dvh));transform:none}body.playing.dret #hostBar{left:0!important;top:auto;bottom:0!important;width:100vw;transform:none}body.playing.dret #pGame,body.playing.dret #pGame button{touch-action:pan-y}
/* escrivint, tot a dalt: el teclat tapa la part de baix */
body.escriu #pGame{justify-content:flex-start}body.escriu #pGame #txv{box-sizing:border-box;width:100%;min-height:58px;height:58px;border:4px solid #1f2d3d;border-radius:16px;background:#fff;color:#1f2d3d;font:400 26px "Titols",sans-serif;padding:0 12px;-webkit-user-select:text;user-select:text;touch-action:manipulation}
body.escriu #pGame #tb{min-height:58px;font-size:26px;background:#2ec4b6}@media(orientation:landscape){body.playing.escriu #pGame{display:grid;grid-template-columns:minmax(0,1fr) 150px;gap:4px 10px;align-content:start}body.escriu #pGame #txh{grid-column:1/-1;font-size:20px!important}body.escriu #pGame #txv,body.escriu #pGame #tb{height:48px;min-height:48px;padding:0 10px}body.escriu #pbar{height:42px}/* amb el teclat obert queden uns 120 px */body.escriu:has(#txv:focus) #pbar{display:none}}
#pGame h2{font-size:clamp(24px,7vmin,34px);margin:0;overflow-wrap:anywhere}
#pGame p{margin:0;font-size:17px;line-height:1.3}
#pGame input:not([type=range]){min-height:72px;font-size:28px;text-align:center}
#pGame .row{display:flex;gap:10px;margin:0}#pGame .row button{flex:1;min-width:0;min-height:72px;font-size:22px;padding:0 4px}
/* si tot hi cap, res es pot lliscar: així un toc mal fet no es converteix en un intent de moure la pantalla */
body.playing #pGame.fix,body.playing #pGame.fix button{touch-action:none}
/* .fill: aquest tros es queda tota l'alçada que sobra */
#pGame .fill{flex:1 1 0;min-height:90px}
#pGame .big{width:100%;min-height:90px;font-size:clamp(34px,11vmin,60px);border-radius:28px;touch-action:manipulation}
#pGame .big.wait{background:#ff5a5f}#pGame .big.go{background:#2ec4b6}
#pGame .opts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;grid-auto-rows:minmax(56px,1fr);flex:1 1 0;min-height:min-content}#pGame .opts:not(.three,.many) button:last-child:nth-child(odd){grid-column:1/-1}
#pGame .opts button{align-content:center;align-items:center;color:#fff;width:100%;min-height:0;padding:6px 12px;border-radius:24px;font-size:clamp(24px,9vmin,44px);line-height:1.08;overflow-wrap:anywhere;touch-action:manipulation}
#pGame .opts.three,#pGame .opts.many{grid-template-columns:repeat(3,minmax(0,1fr))}#pGame .opts.three{grid-auto-rows:minmax(44px,1fr)}#pGame .opts.three button{font-size:clamp(20px,5.6vmin,30px);line-height:1;padding:4px 8px}
#pGame .opts.many{flex:none;grid-auto-rows:minmax(62px,auto)}#pGame .opts.many button{font-size:21px}
#pGame .opts.sent button{opacity:.3}#pGame .opts.sent button.me{opacity:1;outline:6px solid #fff;outline-offset:-12px}
#pGame .pad9{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;flex:1 1 0;min-height:0;height:100%;touch-action:none}
#pGame .pad9 button{min-height:0;padding:0;font-size:clamp(28px,10vmin,56px);border-radius:20px;touch-action:none}
#pGame .rollb{width:60vmin;height:60vmin;max-width:300px;max-height:300px;padding:0;border-radius:50%;margin:0 auto;display:grid;place-items:center;font:400 clamp(44px,16vmin,72px) "Titols",sans-serif;color:#1f2d3d;background:radial-gradient(circle at 40% 30%,#ffe38a,#ffc93c 60%,#f0a500);border:6px solid #1f2d3d;box-shadow:inset 0 -14px 0 rgba(0,0,0,.15),0 12px 0 #1f2d3d}
#pGame .rollb:active{transform:translateY(8px);box-shadow:inset 0 -10px 0 rgba(0,0,0,.15),0 4px 0 #1f2d3d}
#pGame .dice{display:flex;justify-content:center;gap:14px;margin:10px 0 16px}
#pGame .die{width:84px;height:84px;border-radius:20px;background:#fff;border:4px solid #1f2d3d;display:grid;place-items:center;font:400 46px "Titols",sans-serif}
.lnd{position:fixed;z-index:15;box-sizing:border-box;display:grid;grid-template-columns:1.15fr 1fr;gap:12px;padding:22px;background:#fff8e8;left:0;top:0;width:100%;height:100%;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;touch-action:none}
#pGame .lnd button{width:100%;height:100%;min-height:0;margin:0;border-radius:26px;background:#ff5a5f;color:#fff;font-size:clamp(34px,11vmin,60px);touch-action:none}
.hb .lnd{padding-bottom:72px}
@media (prefers-reduced-motion:reduce){#game *{animation:none!important}}
`;
  document.head.appendChild(st);
}

/* ================= ESTAT I HUD ================= */
let G=null;const waiters=new Map();
const board=()=>$('#board');
/* missatge curt a baix: només el títol (i la frase si és curta), amb color segons si és bo o dolent; marxa sol */
let sayT=0;function say(b,s){const m=$('#hMsg'),t=String(b||'')+' '+String(s||''),k=/enrere|retroced|perd|FOC|GRR|Compte|Malament|BOOM|cauen|trenca|foguera|Bruixa|volcà/i.test(t)?'bad':/endavant|avança|guany|passa|L'has|Cap amunt|\+|Cofre|àliga/i.test(t)?'good':'';
  m.innerHTML=`${ME?headCirc(ME,'hm'):''}<b>${esc(b)}</b>${s&&String(s).length<=46?`<span>${esc(s)}</span>`:''}`;if(s&&String(s).length>46&&ME&&ME._mode==='watch'&&!ME.bot)ui(ME,'watch',{msg:b+' '+s});m.className='hud '+k;m.style.setProperty('padding-left',ME?'':'28px','important');m.style.opacity=1;m.classList.remove('pop');void m.offsetWidth;m.classList.add('pop');clearTimeout(sayT);sayT=setTimeout(()=>{m.style.opacity=0},3200)}
function center(html,nodim){const c=$('#hCenter');c.innerHTML=html||'';c.style.background=html&&!nodim?'radial-gradient(circle,rgba(11,40,60,.35),rgba(11,40,60,.6))':'transparent'}
async function banner(txt,sub,color,ms){center(`<div class="ban" style="background:${color||'#ff5a5f'};--c:${color||'#ff5a5f'}">${esc(txt)}${sub?`<small>${esc(sub)}</small>`:''}</div>`);await sleep(ms||1500);const b=$('#hCenter .ban');if(b){b.classList.add('out');await sleep(330)}center('')}

/* càmera i fitxes (tauler 3D) */
function camOn(p,z){if(window.Board3D&&Board3D.ready)Board3D.focus(p,z)}
function overview(cop){if(window.Board3D&&Board3D.ready)Board3D.overview(cop)}
function placeAll(){if(window.Board3D&&Board3D.ready)Board3D.place()}
let ME=null;
function setMe(p){ME=p||null;if(window.Board3D&&Board3D.ready)Board3D.setActive(p)}

function headCirc(p,cls){const c=charOf(p);return `<span class="${cls}" style="background:${p.color}">${c?`<img src="${c.round}" alt="">`:`<b style="font:400 24px 'Titols';color:#fff;place-self:center">${esc(p.name[0])}</b>`}</span>`}
function drawRank(cur){
  const el=$('#hRank');if(!el)return;
  const list=[...G.players].sort((a,b)=>b.pos-a.pos);const BG=['#ffc93c','#d9dde6','#e7a46a'];
  el.innerHTML=list.map((p,i)=>`<div class="rk toy ${p===cur?'now':''}"><span class="ps" style="background:${BG[i]||'#fff'}">${i+1}</span>${headCirc(p,'hc')}<span class="nm">${esc(p.name)}${p.inV?' 🌋':p.pos===LAST?' 🏰':''}<small class="lf">${p.pos>=LAST?'Ha arribat!':(LAST-p.pos)+(LAST-p.pos===1?' casella':' caselles')}</small></span></div>`).join('');
}

/* ================= DAUS 3D ================= */
async function rollDice(p,dice,title,sub){
  ui(p,'roll',{dice,label:title});
  setMe(p);if(p.inV)Board3D.focusVolcano();
  say(title||(p.name+', tira els daus!'),sub||'Prem el botó del mòbil');
  center('');const B=await Board3D.diceShow(p,dice);
  await waitAct(p,'roll',true);
  ui(p,'watch',{msg:'Mira la tele!'});Sfx.play('roll');
  const vals=dice.map(s=>rnd(s));
  await Board3D.diceHit(B,vals);Sfx.play('land');
  const sum=vals.reduce((a,b)=>a+b,0);
  stepsHud(sum); /* el total surt al lloc del compte enrere i, si es camina, va baixant des d'aquí */
  ui(p,'rolled',{vals,dice});
  await sleep(1300);center('');Board3D.diceHide(B);{const tk=stepsTok={};setTimeout(()=>{if(stepsTok===tk)stepsHud(0)},1200)}
  if(p.inV)Board3D.focusVolcano();else camOn(p);
  p.lastVals=vals;if(p.st){p.st.luck+=vals.reduce((a,v,i)=>a+v-(dice[i]+1)/2,0)}return sum;
}
/* tirada d'un torn, igual al camí o dins el volcà: amb dobles es tira un altre dau per força i, si repeteix el número, mala sort: s'anul·la tot (torna 0). enough: si ja n'hi ha prou, no cal */
async function throwDice(p,dice,title,sub,enough=1e9){
  const s=await rollDice(p,dice,title,sub),[a,b]=p.lastVals;
  /* la veu només surt amb la tirada més alta o més baixa possible (tots els daus al màxim, o tot uns) */
  if(p.lastVals.every((v,i)=>v===dice[i])){quip('good');pose(p,'win',2200)}else if(p.lastVals.every(v=>v===1)){quip('bad');pose(p,'sad',2200)}
  if(dice.length!==2||a!==b||s>=enough)return s;
  if(p.st)p.st.dob++;
  Sfx.play('good');say('Dobles de '+a+'!',p.name+' ha de tirar un altre dau');
  await banner('Dobles de '+a+'!','Has de tirar un altre dau: si surt un altre '+a+', ho perds tot','#7b61ff',1700);
  const t=await rollDice(p,[6],p.name+': un altre dau!','Qualsevol número menys el '+a);
  if(t!==a){Sfx.play('good');return s+t}
  Sfx.play('bad');pose(p,'sad',2400);await banner('Mala sort! Un altre '+a+'!','Tirada anul·lada: no avances res','#8a99a8',1800);return 0;
}
/* dau de cares per a l'intercanvi */
async function faceDice(p,cands){
  ui(p,'roll',{dice:[],label:'Tira el dau de cares!'});
  setMe(p);
  say(p.name+': intercanvi!','Tira el dau de cares al mòbil: amb qui et toqui, canvies de posició');
  const faces=[0,1,2,3,4,5].map(i=>cands[i%cands.length]);
  return faces[await specialDie(p,faces.map(c=>({color:c.color,img:charOf(c).img})),f=>faces[f].name+'!')];
}
/* dau 3D amb imatges a les cares; torna quina ha sortit */
async function specialDie(p,faces,label){
  const B=await Board3D.diceShow(p,[{mats:await Board3D.faceMats(faces)}]);
  await waitAct(p,'roll',true);ui(p,'watch',{msg:'Mira la tele!'});
  const f=Math.floor(Math.random()*6);Sfx.play('roll');await Board3D.diceHit(B,[f]);Sfx.play('land');
  center(`<div><div class="dtot">${esc(label(f))}</div></div>`,true);await sleep(1300);center('');Board3D.diceHide(B);camOn(p);await sleep(350);return f;
}
const PTERO=`<svg viewBox="0 0 200 200" width="88%" height="88%"><defs><linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd84a"/><stop offset="1" stop-color="#ee9410"/></linearGradient><linearGradient id="h" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#d5deea"/></linearGradient><linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a5a34"/><stop offset="1" stop-color="#4c2c17"/></linearGradient></defs><g stroke="#2a1a12" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"><path d="M34 112L10 136L30 138L14 164L40 162L34 190Q92 198 146 188L140 168L156 164L138 146L120 112Z" fill="url(#c)"/><path d="M96 14Q62 8 42 28L20 26L32 42L8 50L26 62L6 80L27 86L12 108L35 109L26 132L48 127L48 150L66 137L76 158L90 140L106 156L112 136L130 142Q124 124 130 110Q150 98 146 66Q138 24 96 14Z" fill="url(#h)"/><path d="M118 50Q152 40 176 62Q194 80 184 116Q178 106 166 102Q142 104 124 98Q112 78 118 50Z" fill="url(#b)"/></g><path d="M126 86Q148 92 170 88" fill="none" stroke="#2a1a12" stroke-width="5" stroke-linecap="round"/><path d="M130 58Q150 52 166 64" fill="none" stroke="#fff3b0" stroke-width="6" stroke-linecap="round"/><ellipse cx="136" cy="70" rx="5" ry="3.4" fill="#2a1a12"/><circle cx="98" cy="66" r="13" fill="#ffc928" stroke="#2a1a12" stroke-width="5"/><circle cx="101" cy="67" r="6.5" fill="#2a1a12"/><circle cx="104" cy="63" r="2.6" fill="#fff"/><path d="M70 42Q96 40 120 60L112 62Q92 52 72 54Z" fill="#2a1a12" stroke="#2a1a12" stroke-width="4" stroke-linejoin="round"/><g fill="none" stroke="#a9b8cc" stroke-width="5" stroke-linecap="round"><path d="M48 58L36 66M50 78L36 88M58 98L46 110M76 108L70 124M96 112L95 126M66 72L56 80M74 90L66 100"/></g><g fill="none" stroke="#c48a58" stroke-width="5" stroke-linecap="round"><path d="M48 160L50 174M72 166L74 180M98 168L99 182M122 162L125 176"/></g></svg>`;
const TREX=`<svg viewBox="0 0 200 200" width="88%" height="88%"><defs><linearGradient id="o" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb04a"/><stop offset="1" stop-color="#e8741a"/></linearGradient><linearGradient id="p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f79aa6"/><stop offset="1" stop-color="#cf5b6e"/></linearGradient></defs><path d="M100 78Q142 76 160 116Q176 158 142 184Q100 200 58 184Q24 158 40 116Q58 76 100 78Z" fill="url(#o)" stroke="#2a1a12" stroke-width="7"/><g fill="#2a1a12"><path d="M36 132Q52 132 60 142Q48 146 34 144ZM40 160Q54 154 66 162Q56 170 48 172ZM164 132Q148 132 140 142Q152 146 166 144ZM160 160Q146 154 134 162Q144 170 152 172ZM93 190L100 176L107 190Z"/></g><g transform="translate(41 88) rotate(-24)"><path d="M-8 -25Q-7 -44 3 -51Q9 -38 8 -25Z" fill="#fffaf0" stroke="#2a1a12" stroke-width="5" stroke-linejoin="round"/><ellipse rx="24" ry="31" fill="url(#o)" stroke="#2a1a12" stroke-width="7"/><ellipse cy="4" rx="13.5" ry="18" fill="url(#p)"/><ellipse cx="-4" cy="-4" rx="4.5" ry="6" fill="#ffd9dc"/></g><g transform="translate(77 54) rotate(-8)"><path d="M-8 -25Q-7 -44 3 -51Q9 -38 8 -25Z" fill="#fffaf0" stroke="#2a1a12" stroke-width="5" stroke-linejoin="round"/><ellipse rx="24" ry="31" fill="url(#o)" stroke="#2a1a12" stroke-width="7"/><ellipse cy="4" rx="13.5" ry="18" fill="url(#p)"/><ellipse cx="-4" cy="-4" rx="4.5" ry="6" fill="#ffd9dc"/></g><g transform="translate(123 54) rotate(8)"><path d="M-8 -25Q-7 -44 3 -51Q9 -38 8 -25Z" fill="#fffaf0" stroke="#2a1a12" stroke-width="5" stroke-linejoin="round"/><ellipse rx="24" ry="31" fill="url(#o)" stroke="#2a1a12" stroke-width="7"/><ellipse cy="4" rx="13.5" ry="18" fill="url(#p)"/><ellipse cx="-4" cy="-4" rx="4.5" ry="6" fill="#ffd9dc"/></g><g transform="translate(159 88) rotate(24)"><path d="M-8 -25Q-7 -44 3 -51Q9 -38 8 -25Z" fill="#fffaf0" stroke="#2a1a12" stroke-width="5" stroke-linejoin="round"/><ellipse rx="24" ry="31" fill="url(#o)" stroke="#2a1a12" stroke-width="7"/><ellipse cy="4" rx="13.5" ry="18" fill="url(#p)"/><ellipse cx="-4" cy="-4" rx="4.5" ry="6" fill="#ffd9dc"/></g><path d="M100 98Q120 98 128 118Q146 130 138 150Q128 166 112 158Q100 153 88 158Q72 166 62 150Q54 130 72 118Q80 98 100 98Z" fill="url(#p)" stroke="#2a1a12" stroke-width="5"/><path d="M82 117Q88 107 100 107" fill="none" stroke="#ffd9dc" stroke-width="7" stroke-linecap="round"/></svg>`;
async function dinoDice(p){
  ui(p,'roll',{dice:[],label:'Tira el dau de les feres!'});setMe(p);camOn(p);
  const faces=['ptero','trex','ptero','trex','ptero','trex'];
  const img=s=>'data:image/svg+xml,'+encodeURIComponent(s.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ').replace(/width="88%" height="88%"/,'width="512" height="512"'));
  return faces[await specialDie(p,faces.map(f=>f==='ptero'?{color:'#4aa8ee',img:img(PTERO)}:{color:'#3fa35a',img:img(TREX)}),f=>faces[f]==='ptero'?'Àliga!':'Tigre!')];
}

/* ================= COMUNICACIÓ ================= */
let UIN=Date.now();
function send(p,m){if(p.bot)return;if(m&&m.t==='ui'){m.n=++UIN;p.lastUI=m;p.uiAt=Date.now()}if(p.conn&&p.conn.open)try{p.conn.send(m)}catch(e){}}
function ui(p,mode,data){p._mode=mode;const e=mode==='watch'&&emoSt(p);send(p,Object.assign({t:'ui',mode},e?{emo:e}:null,data||{}))}
/* balls i reaccions mentre no et toca: tants com vulguis mentre el teu ninot surti a la tele (v). Un de nou talla el que feies; els 0,4 s són perquè no s'encavalquin els sons */
function emoSt(p){return p.bot||!window.Ball||!window.Board3D||!Board3D.ready?null:{v:Board3D.veu(p)?1:0}}
function emoSend(p,e){p.emV=e.v;if(p.lastUI&&p.lastUI.mode==='watch')p.lastUI.emo=e;send(p,Object.assign({t:'emoS'},e))}
function emoTic(){if(G)G.players.forEach(p=>{if(p.bot||p._mode!=='watch')return;const e=emoSt(p);if(e&&e.v!==p.emV)emoSend(p,e)})}
function emo(p,k){if(!G||p._mode!=='watch')return;const e=emoSt(p);if(!e)return;if(!e.v){emoSend(p,e);return}
  const now=Date.now();if(now-(p.emT||0)<400)return;Ball.treu(p);if(Ball.tauler(p,k))p.emT=now}
function uiAll(mode,data,except){G.players.forEach(p=>{if(p!==except)ui(p,mode,data)})}
function waitAct(p,a,auto,ms){
  return new Promise(res=>{
    const key=p.id+':'+a;let done=false;
    const fin=v=>{if(done)return;done=true;waiters.delete(key);clearTimeout(tm);res(v)};
    waiters.set(key,fin);
    fin.auto=()=>fin(typeof auto==='function'?auto():auto);
    const t=((p.bot||!p.online)&&a!=='press')?900+Math.random()*900:(ms||45000);
    const tm=t===Infinity?0:setTimeout(fin.auto,t); /* Infinity: sense límit. Si el mòbil es desconnecta, offline() tria per ell */
  });
}
/* un mòbil que marxa quan li toca: si en 8 s no ha tornat, la tele juga per ell i la partida segueix */
function offline(p){setTimeout(()=>{if(p.online||!G)return;waiters.forEach((f,k)=>{if(k.startsWith(p.id+':')&&f.auto)f.auto()})},8000)}
function onAct(p,d){if(window.Minigames&&Minigames.onAct(p,d))return;const f=waiters.get(p.id+':'+d.a);if(f)f(d.v)}

/* ================= PROVA: REFLEXOS ================= */
async function reflex(list,title,color){
  await banner(title||'Prova: Reflexos!','Quan es posi VERD, premeu el botó del mòbil',color||'#7b61ff',2000);
  say('Atents...','No premeu fins que es posi verd!');Sfx.play('ready');
  list.forEach(p=>ui(p,'reflex',{phase:'wait'}));
  G.players.filter(p=>!list.includes(p)).forEach(p=>ui(p,'watch',{msg:'Mira la tele: duel en marxa!'}));
  center(`<div class="reflex wait" style="position:absolute;inset:0"><div class="ban" style="background:#ff5a5f">Atents...</div></div>`,true);
  const res=new Map(),early=new Set();
  const listen=list.map(p=>waitAct(p,'press',null,60000).then(v=>{
    if(v&&typeof v==='object'&&v.early){early.add(p);ui(p,'watch',{msg:'T\'has avançat!'})}
    else if(typeof v==='number')res.set(p,v);
  }));
  await sleep(1800+Math.random()*2800);
  center(`<div class="reflex go" style="position:absolute;inset:0"><div class="ban" style="background:#2ec4b6">ARA!</div></div>`,true);
  say('ARA!','');Sfx.play('go');
  list.forEach(p=>{if(!early.has(p))ui(p,'reflex',{phase:'go'})});
  list.forEach(p=>{if(p.bot&&!early.has(p)){const ms=220+Math.random()*420;setTimeout(()=>{const f=waiters.get(p.id+':press');if(f)f(Math.round(ms))},ms)}});
  await Promise.race([Promise.all(listen),sleep(5000)]);
  list.forEach(p=>{const f=waiters.get(p.id+':press');if(f)f(null)});
  center('');
  const ranked=[...list].sort((a,b)=>{const ea=early.has(a),eb=early.has(b);if(ea!==eb)return ea?1:-1;return (res.get(a)??99999)-(res.get(b)??99999)});
  ranked.forEach(p=>p.lastMs=early.has(p)?'avançat':res.has(p)?res.get(p)+' ms':'—');
  return ranked;
}
/* podi 3D a pantalla completa (mg3d.js) */
/* enmig de la partida: els personatges 3D amb els daus que guanya cadascú (5,5 s, o fins que algú toca el mòbil) */
async function podiumRow(ranked,noDice){
  /* cauen tots de dalt amb la seva posició; els empatats tiren un dau 3D, es recol·loquen i llavors surten els daus guanyats.
     L'illa queda darrere, quieta i nítida. Torna l'ordre definitiu */
  const L=[...ranked],team=!!ranked.team,dv=p=>(p.mgDau||[]).reduce((a,b)=>a+b,0),lv=[...new Set(L.map(dv))].sort((a,b)=>b-a),won=p=>dv(p)===lv[0],ties=ranked.ties||[],w=L.length*150,num=l=>l.map((p,i)=>{if(team)return lv.indexOf(dv(p));const t=ties.find(g=>g.includes(p));return t&&l===L?L.indexOf(t[0]):i});
  const nums=l=>num(l).map((i,k)=>`<div><span style="background:${['#ffc93c','#b9c4d0','#e0935a'][i]||'#a3afbb'}">${i+1}</span>${l[k].mgRes?`<b${l[k].mgRes.length>12?' style="font-size:18px"':''}>${esc(l[k].mgRes)}</b>`:''}</div>`).join('');
  center(`<div class="prow" style="flex-direction:column;gap:0"><div class="l3" style="width:${w}px;height:calc(300px + 50vh);margin-top:-50vh"></div><div class="pnum" style="width:${w}px;grid-template-columns:repeat(${L.length},1fr)">${nums(L)}</div></div>`);$('#hCenter .pnum').classList.add('late'); /* el lloc i els punts de cadascú surten quan cau, no abans */Board3D.paused=true; /* l'illa de darrere es queda quieta: dibuixar-la alhora feia anar el podi a batzegades. Sense difuminar-la: Jan ho veia com una altra transició */
  const row=MG3D.lineup($('#hCenter .l3'),L.map((p,i)=>({ch:charOf(p),dice:noDice?[]:diceFor(i,p),win:team?won(p):i===0&&!(ties[0]&&ties[0][0]===p)})),1,{late:1,land:i=>{const e=$('#hCenter .pnum');if(e&&e.children[i])e.children[i].classList.add('on')}});
  L.forEach(p=>ui(p,'watch',{msg:'Mira la tele!'}));
  await sleep(1300+L.length*300);
  let out=L;
  if(ties.length){
    const msg=document.createElement('div');msg.className='ban';msg.style.cssText='position:absolute;left:50%;top:7%;translate:-50% 0;background:#7b61ff;white-space:nowrap';msg.textContent='Empat! Tireu el dau';$('#hCenter').appendChild(msg);Sfx.play('ready');
    /* dins d'un grup cadascú treu un número diferent: el dau no pot tornar a empatar */
    const val=new Map();ties.forEach(g=>{const v=[1,2,3,4,5,6].sort(()=>Math.random()-.5);g.forEach((p,k)=>val.set(p,v[k]))});
    await Promise.all([...val.keys()].map(async p=>{const i=L.indexOf(p);row.ask(i);ui(p,'mg',{g:'die'});await waitAct(p,'roll',true,9000);ui(p,'watch',{msg:'Mira la tele!'});Sfx.play('roll');row.roll(i,val.get(p));await sleep(950);Sfx.play('land')}));
    await sleep(1100);
    out=[...L];ties.forEach(g=>{const at=L.indexOf(g[0]);out.splice(at,g.length,...[...g].sort((a,b)=>val.get(b)-val.get(a)))});
    msg.remove();row.order(out.map(p=>L.indexOf(p)));Sfx.play('whoosh');await sleep(450);
    const e=$('#hCenter .pnum');if(e){e.classList.remove('late');e.innerHTML=nums(out)}await sleep(500);
  }
  if(!noDice){row.dice();Sfx.play('good')}
  const hum=out.filter(p=>!p.bot&&p.online);out.forEach((p,i)=>ui(p,'watch',{msg:team?(won(p)?'Heu guanyat! Els millors daus són per a vosaltres':dv(p)>lv[lv.length-1]?'Heu quedat segons! Mira la tele':'Heu perdut: us toquen els pitjors daus'):['1r','2n','3r','4t'][i]?['1r','2n','3r','4t'][i]+' lloc! Mira la tele':(i+1)+'è lloc! Mira la tele',skip:1}));
  await Promise.race([sleep(noDice?1500:3600),...hum.map(p=>waitAct(p,'skip',null,3700))]);
  hum.forEach(p=>{const f=waiters.get(p.id+':skip');if(f)f(null);ui(p,'watch',{msg:'Mira la tele!'})});Board3D.paused=false;center('');
  return out;
}

/* ================= MOVIMENT ================= */
const seenZone=new Set([0]);
async function stepTo(p,np){
  Sfx.play('hop');
  await Board3D.hop(p,np);
}
const GATES=GATE_AT.map((g,k)=>({g,k,need:5,open:false}));
/* el mini ogre només s'ha de guanyar un cop: qui ja l'ha guanyat hi passa sempre, encara que hagi reculat */
const gateBefore=(np,p)=>GATES.find(G=>!G.open&&G.g===np&&!(p&&p.beatX&&LAYOUT[G.g]==='X'));
/* avança sense creuar cap barrera tancada */
/* els salts (trampolí, limo...) tampoc poden saltar-se la liana: s'aturen just abans */
function capFwd(pos,n,p){p=p||(ME&&ME.pos===pos?ME:null);let t=pos;for(let i=0;i<n&&t<LAST;i++){if(gateBefore(t+1,p)||(LAYOUT[t+1]==='L'&&LAYOUT[pos]!=='L'))break;t++}return t}
async function zoneCheck(p){
  const z=ZONE_OF[p.pos];
  seenZone.add(z); /* ja no s'anuncia l'arribada a cada zona */
}
async function moveBy(p,steps){
  setMe(p);camOn(p);await sleep(250);
  const target=steps>0?capFwd(p.pos,steps):Math.max(0,p.pos+steps);
  while(p.pos!==target)await stepTo(p,p.pos+(target>p.pos?1:-1));
  drawRank(p);await zoneCheck(p);
}
/* moviment de premi o de càstig d'un duel. Qui és lligat a la foguera o dins el volcà ni avança ni recula. Endavant, si es troba la liana, el baby ogre o l'ogre,
   hi arriba i s'hi enfronta allà mateix, però les caselles que li quedaven es perden: d'allà no passa (ho vol en Jan) */
async function duelMou(p,n){
  if(p.inV||p.pos>=LAST||n<0&&!p.pos)return;
  if(p.burn&&LAYOUT[p.pos]==='Y'){setMe(p);camOn(p);say(p.name+' és a la foguera!','Lligat com està, ni avança ni recula');await sleep(1700);return}
  if(n<0)return moveBy(p,n);
  setMe(p);camOn(p);await sleep(250);
  if(LAYOUT[p.pos]==='L'){await liana(p,0);return}
  for(let q=Math.min(n,LAST-1-p.pos);q>0;q--){
    const gt=gateBefore(p.pos+1,p);if(gt){await gateEvent(p,gt,0);drawRank(p);return}
    await stepTo(p,p.pos+1);if(LAYOUT[p.pos]==='L'){drawRank(p);await liana(p,0);return}
  }
  drawRank(p);await zoneCheck(p);
}
async function flyTo(p,target,h){Sfx.play('whoosh');await Board3D.fly(p,target,h||22,1300);drawRank(p);await zoneCheck(p)}
/* moviment amb daus: les barreres aturen i la liana s'activa en passar-hi */
/* compte enrere de les caselles que falten, a dalt de la pantalla */
let stepsTok=null;
function stepsHud(n){stepsTok=null;let e=$('#hSteps');if(!e){e=document.createElement('div');e.id='hSteps';e.className='hud hSteps';board().appendChild(e)}e.style.display=n>0?'':'none';if(n>0&&e.textContent!==String(n)){e.textContent=n;e.classList.remove('pop');void e.offsetWidth;e.classList.add('pop')}}
async function advance(p,steps,rank){
  let left=Math.min(steps,LAST-p.pos);
  setMe(p);camOn(p);stepsHud(left);await sleep(250);
  if(LAYOUT[p.pos]==='L')left=await liana(p,left); /* l'han fet tornar just a la liana: l'ha de tornar a fer */
  while(left>0&&p.pos<LAST){
    const gt=gateBefore(p.pos+1,p);
    if(gt){stepsHud(0);left=await gateEvent(p,gt,left);if(left<0){drawRank(p);return 'blocked'}stepsHud(left);continue}
    const hp=stepTo(p,p.pos+1);await sleep(410);left--;stepsHud(left);await hp; /* el número baixa just quan toca terra */
    if(LAYOUT[p.pos]==='L'){stepsHud(0);left=await liana(p,left);stepsHud(left)}
  }
  stepsHud(0);drawRank(p);await zoneCheck(p);
}
/* camí estret vora el precipici: un mini ogre amb un canó et repta a pedra, paper o tisores; si perds, et dispara i caus dins el volcà */
const HANDS=['🪨','📄','✂️'],HNAMES=['Pedra','Paper','Tisores'];
async function gateEvent(p,gt,left){
  if(LAYOUT[gt.g]==='Q')return wallEvent(p,gt,left);
  await stepTo(p,gt.g);drawRank(p);
  Sfx.play('rumble');Board3D.cannonCam(p);
  await banner('El baby ogre!','Guanya\'l a pedra, paper o tisores... o et dispararà al volcà!','#6a3a28',1600);
  for(let first=true;;first=false){
    say(first?p.name+', tria al mòbil!':'Empat! Una altra!','Pedra, paper o tisores contra el baby ogre');
    ui(p,'pick',{title:first?'Guanya el baby ogre!':'Empat! Torna a triar',opts:HANDS.map((h,i)=>({id:String(i),name:h+' '+HNAMES[i]}))});
    const v=+await waitAct(p,'pick',()=>rnd(3)-1,12000),o=rnd(3)-1,r=(v-o+3)%3; /* 0 empat · 1 guanya · 2 perd */
    ui(p,'watch',{msg:'Mira la tele!'});
    const hand=(h,cls,col,nm,mv)=>`<div class="hnd ${cls}"><span style="background:${col}">${h}</span>${mv?`<em>${mv}</em>`:''}<b class="ttl">${esc(nm)}</b></div>`;
    /* «pedra... paper... tisores!» i després es queda prou estona per veure què ha tret cadascú i qui guanya */
    /* cadascú, al costat on surt a la pantalla (la càmera pot tenir el jugador a la dreta) */
    const dr=Board3D.dreta(p),dos=(a,b)=>dr?b+a:a+b;
    const rpsTxt=(t,bg)=>`<div style="font:400 min(6vw,60px) 'Titols';color:#fff;background:${bg};border:5px solid #1f2d3d;border-radius:22px;padding:2px 36px;box-shadow:0 6px 0 rgba(0,0,0,.3)">${t}</div>`;
    for(const w of['Pedra...','Paper...','Tisores!']){center(`<div style="display:grid;justify-items:center;gap:22px"><div class="rps">${dos(hand('✊',dr?'sh r':'sh',p.color,p.name),hand('✊',dr?'sh':'sh r','#6f9a44','Baby ogre'))}</div>${rpsTxt(w,'#3a86ff')}</div>`,true);Sfx.play('tick');await sleep(480)}
    /* dues targetes grans: primer què ha tret cadascú i, un moment després, qui guanya (la que perd queda petita i grisa) i per què */
    const card=(h,cls,col,nm)=>`<div class="${cls}"><i style="background:${col}">${esc(nm)}</i><span>${HANDS[h]}</span><em>${HNAMES[h]}</em></div>`,
      show=res=>center(`<div style="display:grid;justify-items:center;gap:34px"><div class="rpv" style="${res?'':'visibility:hidden;'}background:${r===1?'#22b573':r===2?'#e5383b':'#5c6b7a'}">${r===1?esc(p.name)+' guanya!':r===2?'Guanya el baby ogre!':'Empat!'}</div><div class="rpc">${dos(card(v,res&&r?(r===1?'w':'l'):'',p.color,p.name),card(o,res&&r?(r===2?'w':'l'):'','#6f9a44','Baby ogre'))}</div><div style="${res?'':'visibility:hidden'}">${rpsTxt(r?['La pedra esclafa les tisores','El paper embolica la pedra','Les tisores tallen el paper'][r===1?v:o]:'Heu tret el mateix: una altra!','#1f2d3d')}</div></div>`);
    show(false);Sfx.play('tick');await sleep(800);show(true);Sfx.play(r===1?'good':r===2?'bad':'tick');await sleep(r?3000:1600);center('');
    if(!r)continue;
    p.beatX=true; /* només un cop per jugador: si ja l'ha guanyat, o ja ha pagat passant pel volcà, no hi torna encara que el tirin enrere */
    if(r===1){say('L\'has guanyat!',left>1?p.name+' passa i avança les '+(left-1)+' que li quedaven':p.name+' passa');await Board3D.cannonSulk(p);return Math.max(0,left-1)}
    break;
  }
  say('FOC!',p.name+' surt disparat cap al volcà!');
  p.inV={from:gt.g,step:0};if(p.st)p.st.vol++;await Board3D.ledgeFall(p);pose(p,'sit');drawRank(p);
  await banner('Dins el volcà!','Als propers torns, avança per les 9 caselles de dins per sortir','#2e2424',2000);
  return -1;
}
/* l'ogre del congost: cal treure el número del cartell; si falles, l'ogre persegueix tothom del tram fins a baix i el número baixa */
const WALL_FROM=LAYOUT.indexOf('X')+1;
async function wallEvent(p,gt,left){
  await stepTo(p,gt.g);drawRank(p);Sfx.play('rumble');
  await banner('L\'ogre sogre!','Treu un '+gt.need+' o més per passar. Si falles... l\'ogre et perseguirà!','#3f5a24',2000);
  const v=await rollDice(p,[6],p.name+': treu un '+gt.need+' o més!','Si no, l\'ogre et persegueix muntanya avall');
  if(v>=gt.need){Sfx.play('fanfare');say(p.name+' s\'encara a l\'ogre sogre!','Ara sí que rebrà de valent!');await Board3D.wallBreak(p);gt.open=true;mom(p,'ogr');pose(p,'win'); /* l'ogre, derrotat, se'n va al seu tron: el pas queda obert per a tothom */await banner('L\'ogre, derrotat!','Se\'n va trist al seu tron: el pas queda obert per a tothom','#6f9a44',1800);return Math.max(0,left-1)}
  const victims=G.players.filter(q=>!q.inV&&q.pos>=WALL_FROM&&q.pos<=gt.g);
  say('L\'ogre s\'enfada!',victims.length>1?'Persegueix tothom qui és al camí!':'Corre muntanya avall!');Sfx.play('crash');
  await Board3D.wallBoulder(victims,WALL_FROM);victims.forEach(q=>pose(q,'sit',3200));
  gt.need=Math.max(2,gt.need-1);Board3D.wallNum(gt.need);drawRank(p);
  await banner('Ara només cal un '+gt.need+'!','L\'ogre es cansa una mica cada cop que algú falla','#6f9a44',1900);
  return -1;
}
async function liana(p,left){
  say(p.name+' s\'agafa a la liana!','Treu 3 o més per sortir propulsat');
  await sleep(700);
  const v=await rollDice(p,[6],p.name+': salta amb la liana!',left?'Menys de 3: caus al forat i perds la resta · 3 o més: dau + el que et quedava':'Menys de 3: caus al forat · 3 o més: avances el que digui el dau');
  if(v<3){
    mom(p,'lia');say('Ai! '+p.name+' rellisca...',left?'Cau al forat i perd les '+left+' caselles que li quedaven':'Cau al forat');
    Sfx.play('whoosh');setTimeout(()=>Sfx.play('crash'),2600);await Board3D.lianaSwing(p,false,capFwd(p.pos,1));pose(p,'sit');drawRank(p);return 0; /* caure té càstig: es perden els passos que quedaven */
  }
  /* la liana el llança el que diu el dau; després camina, una a una, les caselles que li quedaven */
  const target=capFwd(p.pos,v);
  say('La liana el propulsa '+(target-p.pos)+' caselles!',left?'Després camina les '+left+' que li quedaven':'');
  Sfx.play('whoosh');await Board3D.lianaSwing(p,true,target);pose(p,'win');drawRank(p);await zoneCheck(p);return left;
}
async function flySwap(a,b){
  Sfx.play('swap');
  await Board3D.swap(a,b);
  drawRank(a);
}
let FORCE=new URLSearchParams(location.search).get('force');
/* compta un moment de la partida, per a les insígnies del final */
const mom=(p,k,n=1)=>{if(p.st)p.st[k]+=n};
async function resolve(p,rank){
  let t=LAYOUT[p.pos];if(FORCE){t=FORCE;FORCE=null;if(LAYOUT[p.pos]!==t&&LAYOUT.includes(t)){p.pos=LAYOUT.indexOf(t);Board3D.place()}if(t==='F'){G.winner=p;return}if(t==='X'){p.beatX=false;await gateEvent(p,GATES.find(q=>LAYOUT[q.g]==='X'),0);return}if(t==='Q'&&!GATES[1].open){GATES[1].need=1;await wallEvent(p,GATES[1],0);return}} /* ?force=W, per provar: el porta a una casella d'aquella mena (Q: guanya l'ogre; F: guanya la partida; X: el canó) */
  if(t!=='N'&&!p.inV){camOn(p,1.3);await sleep(500)} /* acostament curt a la casella especial */
  const PLUS={A:3,E:4,H:5},MINUS={R:3,J:4,M:5,K:6};
  if(PLUS[t]){const n=PLUS[t];say('Trampolí!',p.name+' rebota '+n+' caselles endavant');Sfx.play('good');await sleep(600);
    const to=capFwd(p.pos,Math.min(n,LAST-1-p.pos));mom(p,'tra');mom(p,'traC',to-p.pos);Sfx.play('whoosh');await Board3D.trampoline(p,to,n);pose(p,'win');drawRank(p);await zoneCheck(p)}
  else if(MINUS[t]){const n=MINUS[t];say('Compte, un goril·la!',p.name+' rep una puntada: '+n+' enrere');Sfx.play('rumble');
    mom(p,'gor');mom(p,'gorC',Math.min(n,p.pos));await Board3D.gorilla(p,Math.max(0,p.pos-n));pose(p,'sit');Sfx.play('bad');drawRank(p)}
  else if(t==='Z'){say('Limusina!',p.name+' puja al cotxe: 10 caselles endavant');Sfx.play('fanfare');await sleep(500);
    const to=capFwd(p.pos,10);mom(p,'lim');quip('good');await Board3D.limo(p,to);pose(p,'win');drawRank(p);await zoneCheck(p)}
  else if(t==='W'){say('L\'arc de Sant Martí!','El follet del calder d\'or envia '+p.name+' 10 caselles enrere');Sfx.play('rumble');await sleep(400);
    quip('bad');await Board3D.slide(p,Math.max(0,p.pos-10));pose(p,'sit');Sfx.play('bad');drawRank(p)}
  else if(t==='I'){
    const others=G.players.filter(x=>x!==p&&x.pos<LAST&&!x.inV&&!x.burn);if(!others.length){say('Un OVNI!','No hi ha ningú per canviar-se');await sleep(1500);return} /* a qui és lligat a la foguera no se l'enduu */
    const o=await faceDice(p,others);
    say('Un OVNI!',p.name+' i '+o.name+' són abduïts i canvien de lloc');Sfx.play('whoosh');
    const before=p.pos;mom(p,'ovn');mom(o,'ovn');await Board3D.ufoSwap(p,o);
    /* qui guanya amb el canvi cau de peu i content; qui hi perd, de cul */
    const [up,down]=p.pos>before?[p,o]:[o,p];pose(up,'win',3200);pose(down,'sit',3200);drawRank(p);
  }
  else if(t==='D'||t==='U'){
    const others=G.players.filter(x=>x!==p);if(!others.length)return;
    if(t==='U'&&others.length>1)return contraTots(p,others);
    if(others.length>2)return duelEquips(p,others);
    say(p.name+' repta a duel!','Tria al mòbil el teu rival');
    ui(p,'pick',{title:'Contra qui fas el duel?',opts:others.map(c=>({id:c.id,name:c.name}))});
    const v=await waitAct(p,'pick',()=>pickR(others).id);ui(p,'watch',{msg:'Mira la tele!'});
    const o=others.find(c=>c.id===v)||others[0];
    center(`<div class="vs" style="animation:banIn .5s">${figOf(p)}<b>VS</b>${figOf(o)}</div>`);await sleep(2000);
    /* tria un minijoc 1 contra 1 entre 3 opcions */
    const opts=duelOpts(G.players.length,G.played);
    center(`<div class="toy" style="padding:24px 30px;text-align:center;pointer-events:auto"><div class="ttl" style="font-size:42px">${esc(p.name)} tria el duel!</div><div style="font-weight:800;margin:6px 0 16px">Si ${esc(p.name)} guanya: +5 per a ell i −5 per a ${esc(o.name)}</div>${gameCards(opts)}</div>`);
    ui(p,'pick',{title:'Tria el minijoc del duel',opts:opts.map(x=>({id:x.id,name:(x.icon||'')+' '+x.name}))});
    const mv=await waitAct(p,'pick',()=>opts[0].id,Infinity);ui(p,'watch',{msg:'Mira la tele!'});center('');
    Sfx.music(false);
    let res=await Minigames.play([p,o],{ui,sfx:(n,k)=>Sfx.mgPlay(n,k),duel:true,played:G.played,records:KEEPS},(opts.find(x=>x.id===mv)||opts[0]).id);
    Sfx.music(true);if(res.ties.length)res=await podiumRow(res,true); /* empat: es tira el dau */
    if(res[0].st)res[0].st.duel++;
    if(res[0]===p){await banner(p.name+' guanya el duel!','+5 per a '+p.name+' · −5 per a '+o.name,'#2ec4b6',1800);
      await duelMou(p,5);await duelMou(o,-5)}
    else{await banner(o.name+' aguanta!','El duel no té premi: ningú es mou','#8a99a8',1800)}
  }
  else if(t==='T'){
    const tg=tigreTo(p.pos),forat=p.pos-tg<7&&tg>0,tt=forat?'fins al forat de la liana':'7 caselles enrere';say('Casella de les feres!','Àliga: 7 endavant · Tigre: '+(forat?tt:'7 enrere'));await sleep(800);
    const kind=await dinoDice(p);
    if(kind==='ptero'){Sfx.play('whoosh');say('Una àliga s\'emporta '+p.name+'!','7 caselles endavant');await Board3D.eagle(p,capFwd(p.pos,7));pose(p,'win');drawRank(p);await zoneCheck(p)}
    else{mom(p,'tig');Sfx.play('rumble');say('GRRRR! Un tigre de Bengala!',p.name+' fuig '+tt);await Board3D.tiger(p,tg);pose(p,'sad');drawRank(p)}
  }
  else if(t==='Y'){
    if(LAYOUT[p.pos]!=='Y'||G.players.some(x=>x!==p&&x.burn)){say('Bruixa!','La foguera ja està ocupada: avui t\'escapes');await sleep(1800);return}
    say('Bruixa!','Els vilatans de Samba vénen a buscar '+p.name+'...');Sfx.play('rumble');await sleep(900);
    await Board3D.witchHunt(p);p.burn=G.round+1;mom(p,'fog');Sfx.play('bad');
    await banner(p.name+' a la foguera!','Al proper torn, amb dobles s\'escapa i avança; si no, perd el torn','#5b2a86',2600);
  }
}

/* 1 contra tots: qui hi cau tria el joc i juga sol contra la resta. Si guanya, +7 per a ell i −3 per a la resta; si no, +3 per a cadascun dels altres i ell no es mou */
async function contraTots(p,others){
  /* cap joc no es repeteix fins que han sortit tots tres: els que ja han sortit es veuen en gris i no es poden triar */
  if(UNS.every(id=>G.uns.includes(id)))G.uns=[];
  const tots=Minigames.GAMES.filter(g=>UNS.includes(g.id)),opts=tots.filter(g=>!G.uns.includes(g.id)),T=[p,...others],fig=x=>`<div>${figOf(x)}<span style="background:${x.color}">${esc(x.name)}</span></div>`;
  clearTimeout(sayT);$('#hMsg').style.opacity=0;Sfx.play('fanfare');others.forEach(x=>ui(x,'watch',{msg:'Tots contra '+p.name+'! Mira la tele'}));
  center(`<div class="toy" style="padding:20px 30px;text-align:center;pointer-events:auto"><div class="ttl" style="font-size:42px;margin-bottom:10px">1 contra ${others.length}: ${esc(p.name)} tria el joc!</div><div class="un">${fig(p)}<b>VS</b><div class="unT">${others.map(fig).join('')}</div></div>${gameCards(tots,G.uns)}<div style="font-weight:800;margin-top:14px">Si guanya ${esc(p.name)}: +7 i els altres −3 · Si guanyen els altres: +3 per a cadascun</div></div>`);
  ui(p,'pick',{title:'Tu contra tots! Tria el joc',opts:opts.map(x=>({id:x.id,name:x.icon+' '+x.name}))});
  const v=await waitAct(p,'pick',()=>pickR(opts).id,Infinity),g=opts.find(x=>x.id===v)||opts[0];ui(p,'watch',{msg:'Mira la tele!'});center('');G.uns.push(g.id);
  /* com als duels per equips: el joc apunta qui guanya a p.mgDau, i després es tornen a posar els daus de la ronda */
  const daus=T.map(x=>x.mgDau);T.forEach(x=>delete x.mgDau);let W=null;
  Sfx.music(false);
  try{await Minigames.play(T,{ui,sfx:(n,k)=>Sfx.mgPlay(n,k),duel:true,sol:p,played:G.played,records:KEEPS},g.id);W=T.filter(x=>x.mgDau&&x.mgDau.length>1)}
  finally{T.forEach((x,i)=>{if(daus[i])x.mgDau=daus[i];else delete x.mgDau;delete x.mgSol});Sfx.music(true)}
  if(!W.length)return; /* joc saltat: ningú es mou */
  const sol=W.includes(p);W.forEach(x=>{if(x.st)x.st.duel++});
  if(sol)await banner(p.name+' guanya contra tots!','+7 per a '+p.name+' · −3 per als altres','#e0379b',2200);
  else await banner('Els altres guanyen!','+3 per a '+W.map(x=>x.name).join(', ').replace(/, ([^,]*)$/,' i $1'),'#2ec4b6',2200);
  for(const x of W)await duelMou(x,sol?7:3);
  if(sol)for(const x of others)await duelMou(x,-3);
}

/* duel per equips, amb tothom: 2 contra 2 si sou 4; 3 contra 3 (corda) o 2 contra 2 contra 2 (els altres) si sou 6; si sou 5, 2 contra 2 i un descansa.
   Qui hi cau tria joc i companys (o els deixa a l'atzar). Si guanya el seu equip, +5 per a ells i −5 per als rivals */
async function duelEquips(p,others){
  const tria=async(title,L)=>{ui(p,'pick',{title,opts:L.map(c=>({id:c.id,name:c.name}))});const v=await waitAct(p,'pick',()=>pickR(L).id,Infinity);ui(p,'watch',{msg:'Mira la tele!'});return L.find(c=>c.id===v)||L[0]};
  /* 3 per triar; el que ja s'ha triat no torna a sortir fins que han sortit tots (al final en poden quedar menys de 3) */
  const tots=Minigames.GAMES.filter(g=>EQUIP.includes(g.id)&&!g.proves);if(tots.every(g=>G.eqs.includes(g.id)))G.eqs=[];
  const opts=freshOpts(tots,new Set(G.eqs));
  say('Duel per equips!',p.name+' tria joc i companys');
  center(`<div class="toy" style="padding:24px 30px;text-align:center;pointer-events:auto"><div class="ttl" style="font-size:42px">Duel per equips!</div><div style="font-weight:800;margin:6px 0 16px">${esc(p.name)} tria el joc. Si guanya el seu equip: +5 per a ells i −5 per als rivals</div>${gameCards(opts)}</div>`);
  const g=await tria('Tria el joc del duel',opts);center('');G.eqs.push(g.id);
  /* companys: qui hi ha caigut els tria d'un en un o ho deixa a l'atzar; a la tele, cada triat salta al seu costat */
  let R=[...others];const A=[p],mida=R.length===5&&['corda','tira','comba'].includes(g.id)?3:2,fig=x=>`<div class="tqF" id="tq-${x.id}">${figOf(x)}<b>${esc(x.name)}</b></div>`;
  center(`<div class="tq${others.length>3?' tq6':''}"><div class="ttl" id="tqT">${esc(p.name)} tria equip!</div><div class="tqR"><div class="tqA">${fig(p)}${'<i></i>'.repeat(mida-1)}</div><div class="tqB">${R.map(fig).join('')}</div></div></div>`);
  const triat=async(x,descansa)=>{R=R.filter(y=>y!==x);const e=$('#tq-'+x.id);if(!e)return;Sfx.play(descansa?'whoosh':'hop');
    if(descansa){e.classList.add('off');e.querySelector('b').textContent='Descansa';await sleep(700);return}
    const de=e.getBoundingClientRect(),h=$('.tqA i');if(h)h.replaceWith(e);else $('.tqA').append(e);const a=e.getBoundingClientRect(),dx=de.left-a.left,dy=de.top-a.top;
    e.animate([{transform:`translate(${dx}px,${dy}px)`},{transform:`translate(${dx/2}px,${dy/2-120}px)`,easing:'ease-in'},{transform:'none',offset:.8},{transform:'scale(1.08,.9)',offset:.9},{transform:'none'}],{duration:620,easing:'ease-out'});await sleep(520);Sfx.play('boing')};
  /* sorteig: la llum passa per tots i es va aturant sobre qui surt */
  const sorteig=async()=>{const x=pickR(R),n=R.length;if(n>1){const k=R.indexOf(x);for(let i=0,N=n*2+k;i<=N;i++){const e=$('#tq-'+R[i%n].id);e&&e.classList.add('on');Sfx.play('tick');await sleep(55+(i/N)**3*170);if(e&&i<N)e.classList.remove('on')}await sleep(200);const e=$('#tq-'+x.id);e&&e.classList.remove('on')}return x};
  const company=async title=>{ui(p,'pick',{title,opts:[...R.map(c=>({id:c.id,name:c.name})),{id:'?',name:'🎲 A l\'atzar',ample:1}]});const v=await waitAct(p,'pick','?',25000);ui(p,'watch',{msg:'Mira la tele!'});return R.find(c=>c.id===v)||sorteig()};
  while(A.length<mida){const x=await company(A.length>1?'I qui més?':'Amb qui fas equip?');A.push(x);await triat(x)}
  if(others.length===4){$('#tqT').textContent='Qui descansa?';await triat(await company('Qui descansa?'),true)}
  R.sort(()=>Math.random()-.5);
  const E=[A];while(R.length)E.push(R.splice(0,mida));
  const T=E.flat(),noms=t=>t.map(x=>x.name).join(', ').replace(/, ([^,]*)$/,' i $1');
  await sleep(700);center(''); /* el VS ja el fa la cinemàtica dels equips */
  /* els jocs d'equip apunten els daus a p.mgDau: es guarden els de la ronda i es tornen a posar en acabar */
  const daus=T.map(x=>x.mgDau);T.forEach(x=>delete x.mgDau);let pt=[];
  Sfx.music(false);
  try{await Minigames.play(T,{ui,sfx:(n,k)=>Sfx.mgPlay(n,k),duel:true,equips:E,played:G.played,records:KEEPS},g.id);
    pt=E.map(t=>(t[0].mgDau||[]).reduce((m,n)=>m+n,0))}
  finally{T.forEach((x,i)=>{if(daus[i])x.mgDau=daus[i];else delete x.mgDau});Sfx.music(true)}
  const top=Math.max(...pt),W=E.filter((t,i)=>pt[i]===top);
  if(W.length>1){await banner('Empat!','El duel no té premi: ningú es mou','#8a99a8',1800);return}
  W[0].forEach(x=>{if(x.st)x.st.duel++});
  if(W[0]!==A){await banner(noms(W[0])+' guanyen!','El duel no té premi: ningú es mou','#8a99a8',2200);return}
  const V=T.filter(x=>!A.includes(x));await banner(noms(A)+' guanyen el duel!','+5 per a ells · −5 per a '+noms(V),'#2ec4b6',2400);
  for(const x of A)await duelMou(x,5);
  for(const x of V)await duelMou(x,-5);
}

/* ================= PARTIDA GUARDADA =================
   La tele desa la partida al seu navegador al començament de cada ronda i de cada torn. Si es tanca o es recarrega, es pot continuar des d'aquell punt
   (mai a mitja animació) i a la mateixa sala. Les fotos van a part perquè pesen i no canvien */
const SAVE='sp-partida',SAVEPH='sp-partida-fotos';let KEEPS=false,LEAVE=false;
/* tancar la tele sense voler a mitja partida: el navegador ho pregunta abans (el botó de refrescar no) */
addEventListener('beforeunload',e=>{if(KEEPS&&!LEAVE){e.preventDefault();e.returnValue=''}});
const PF=['id','char','name','face','look','color','bot','pos','beatX','inV','burn','st','mgDau','cecR'];
function save(order,i){if(!KEEPS)return;try{localStorage.setItem(SAVE,JSON.stringify({v:1,t:Date.now(),room:window.__room||'',n:G.players.length,round:G.round,order:order?order.map(p=>p.id):null,i:i||0,
  players:G.players.map(p=>Object.fromEntries(PF.map(k=>[k,p[k]]))),gates:GATES.map(q=>({need:q.need,open:q.open})),hist:G.hist,played:[...G.played],uns:G.uns,eqs:G.eqs}))}catch(e){console.warn('no es pot desar la partida',e)}}
/* al saló de la fama només hi compten les partides amb dues persones o més */
const deVeres=()=>G.players.filter(p=>!p.bot).length>1;
function saveClear(){KEEPS=false;try{localStorage.removeItem(SAVE);localStorage.removeItem(SAVEPH)}catch(e){}}
/* torna la partida desada, o null si no n'hi ha, és de fa més de 12 hores o està malmesa */
function saved(){try{const d=JSON.parse(localStorage.getItem(SAVE)||'null');if(!d)return null;const ok=v=>Number.isInteger(v),L=d.players,ids=new Set(L.map(p=>p.id));
    if(d.v!==1||!(Date.now()-d.t<432e5)||!/^[A-Z]{4}$/.test(d.room)||!ok(d.round)||d.round<1||!Array.isArray(L)||L.length<2||L.length>6||ids.size!==L.length||d.gates.length!==GATES.length||!Array.isArray(d.hist)||!Array.isArray(d.played)
      ||L.some(p=>!ok(p.pos)||p.pos<0||p.pos>LAST||typeof p.name!=='string'||!/^#[0-9a-f]{6}$/i.test(p.color)||!p.st||p.inV&&!ok(p.inV.step))||d.order&&(d.order.length!==L.length||d.order.some(i=>!ids.has(i))||!ok(d.i)||d.i<0||d.i>=L.length))throw new Error('dades malmeses');
    const ph=JSON.parse(localStorage.getItem(SAVEPH)||'{}');L.forEach(p=>{if(ph[p.id])p.photo=ph[p.id];else if(p.face==='foto')p.face='guineu'});return d}
  catch(e){console.warn('partida guardada ignorada:',e.message);try{localStorage.removeItem(SAVE)}catch(_){}return null}}

/* ================= RONDA ================= */
/* 3 opcions que encara no han sortit (ni en ronda ni en duel); si ja han sortit totes, les que fa més temps. 'key' petita = surt abans */
function freshOpts(pool,played,key=Math.random){
  const rnd=(a,k)=>a.map(g=>[k(g),g]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]),fresh=pool.filter(g=>!played.has(g.id)),old=[...played];
  return rnd((fresh.length?rnd(fresh,key):rnd(pool,g=>old.indexOf(g.id))).slice(0,3),Math.random)}
/* duel: jocs curts i d'un contra un. Cadires musicals no hi surt mai (ho vol en Jan). Els que no caben a les rondes de tanta gent (Salta amunt i Castellers amb 5 o 6) gairebé sempre hi són */
function duelOpts(n,played){
  return freshOpts(Minigames.GAMES.filter(g=>['atura','cegues','salta','trilero','drac','punys','tren','gel','pica','talla','castellers'].includes(g.id)),played,g=>Math.random()-(!Minigames.fits(g,n)&&Math.random()<.85?1:0))}
async function topRoll(p,dice){
  const s=await throwDice(p,dice,p.name+' al cim: treu '+NEED+' o més!','Prem el botó del mòbil',NEED);
  if(s>=NEED){G.winner=p;return}
  mom(p,'cim');
  say(s?'Uf! Només '+s:'Res de res!',p.name+' es queda al cim i ho tornarà a provar a la propera ronda');await sleep(1800);
}
/* arribar al cim: de seguida, una tirada d'un sol dau */
async function arrived(p){
  if(p.pos!==LAST||G.winner)return false;
  Sfx.play('zone');await Board3D.summit(p);await banner('Al cim!',p.name+' tira un dau ara mateix: amb un '+NEED+', guanya!','#ff5a5f',2000);
  await topRoll(p,[6]);return true;
}
async function turn(p,rank){
  drawRank(p);setMe(p);if(window.Board3D&&Board3D.ready)await Board3D.glideTo(p);
  await sleep(300); /* primer s'enfoca bé el personatge, després els daus */
  /* bruixa: lligat a la foguera, tira dos daus: amb dobles s'escapa i avança; si no, perd aquest torn i l'alliberen (a la ronda següent ja juga normal) */
  let esc0=0;
  if(p.burn){const still=LAYOUT[p.pos]==='Y';const due=p.burn<=G.round;
    if(!still){p.burn=null;await Board3D.witchFree(p,true)}
    else if(due){const d=diceFor(rank,p),s=await rollDice(p,d.length>1?d:[6,6],p.name+': treu dobles per escapar-te!','Si no treus dobles, perds el torn'),[a,b]=p.lastVals;
      if(a===b){p.burn=null;if(p.st)p.st.dob++;Sfx.play('good');await banner('Dobles!',p.name+' s\'escapa de la foguera i avança '+s,'#22b573',1700);await Board3D.witchFree(p);esc0=s}
      else{Sfx.play('bad');await banner('No són dobles!',p.name+' perd el torn, però els vilatans l\'alliberen','#5b2a86',2000);p.burn=null;await Board3D.witchFree(p);await sleep(600);return}}}
  const dice=diceFor(rank,p);
  if(p.inV){
    Board3D.focusVolcano();
    const s=await throwDice(p,dice,p.name+' és dins el volcà!','Cal caure en una casella verda (la 4 o la 9)');
    Board3D.focusVolcano();
    const total=p.inV.step+s;
    await Board3D.vHop(p,Math.min(8,total));
    if(total>=8||total===3){
      const left=Math.max(0,total-8);
      await banner('Surts del volcà!',left?'Et queden '+left+' caselles per avançar':'Tornes a la casella on eres','#ff5a1f',1800);
      Sfx.play('whoosh');await Board3D.fromVolcano(p);drawRank(p);
      if(left>0&&await advance(p,left,rank)!=='blocked'&&!await arrived(p))await resolve(p,rank)
    }else{say('Encara dins el volcà','Casella '+(total+1)+' de 9');drawRank(p);await Board3D.volPeek(p)}
    return;
  }
  if(p.pos===LAST){
    await topRoll(p,dice);return;
  }
  const s=esc0||await throwDice(p,dice);
  if(!s){say(p.name+' no es mou','Tirada anul·lada');await sleep(1200);return}
  say(p.name+' avança '+Math.min(s,LAST-p.pos),'');
  if(await advance(p,s,rank)==='blocked'){await sleep(500);return}
  if(await arrived(p))return;
  await sleep(300);
  await resolve(p,rank);
  await sleep(500);
}
async function loop(){
  let RES=G.res;delete G.res;
  while(!G.winner){
    G.round++;
    const nova=cop=>{$('#hRound').textContent='Ronda '+G.round;overview(cop);setMe(null)};
    let ranked=null,from=0;
    if(RES&&RES.order){ranked=RES.order.map(id=>G.players.find(p=>p.id===id));from=RES.i;nova()} /* continuem a mig repartiment de torns: el minijoc d'aquesta ronda ja s'ha jugat */
    RES=null;if(!ranked){
    save();
    $('#hMsg').style.visibility='hidden';
    const QS=new URLSearchParams(location.search),PRACT=QS.get('jocs')||QS.get('prova');
    const forcedMg=PRACT&&(QS.get('mg')||QS.get('prova'))?(QS.get('mg')||QS.get('prova')):PRACT?Minigames.GAMES[(G.round-1+(+QS.get('des')||0))%Minigames.GAMES.length].id:QS.get('mg');
    if(PRACT){const gi=Minigames.GAMES.findIndex(g=>g.id===forcedMg);await banner('Prova '+(gi+1)+' de '+Minigames.GAMES.length,Minigames.GAMES[gi].name,'#7b61ff',1800)}
    /* a partir de la ronda 5, l'últim tria el minijoc entre 3 opcions */
    let pickMg=forcedMg;
    if(!PRACT&&!forcedMg&&G.round>=5){
      nova();const low=Math.min(...G.players.map(p=>p.pos)),cands=G.players.filter(p=>p.pos===low),lp=pickR(cands);
      const ok=o=>Minigames.fits(o,G.players.length);
      const opts=freshOpts(Minigames.GAMES.filter(ok),G.played);
      center(`<div class="toy" style="padding:24px 30px;text-align:center;pointer-events:auto"><div class="ttl" style="font-size:44px">${esc(lp.name)} tria el minijoc!</div><div style="font-weight:800;margin:6px 0 16px">Va últim, així que escull al mòbil</div>${gameCards(opts)}</div>`);
      setMe(lp);ui(lp,'pick',{title:'Tria el minijoc!',opts:opts.map(o=>({id:o.id,name:(o.icon||'')+' '+o.name}))});
      const v=await waitAct(lp,'pick',()=>opts[0].id,Infinity);ui(lp,'watch',{msg:'Mira la tele!'});
      pickMg=(opts.find(o=>o.id===v)||opts[0]).id;Sfx.play('ready');center('');setMe(null); /* el nom del joc triat ja el diu la transició */
    }
    Sfx.music(false); /* la cançó només sona a l'illa */
    ranked=await Minigames.play(G.players,{ui,sfx:(n,k)=>Sfx.mgPlay(n,k),practice:!!PRACT,played:G.played,records:KEEPS,sobre:'Ronda '+G.round,tapat:()=>nova(true)},pickMg); /* una sola transició: la ronda i el joc hi surten junts */;
    Sfx.music(true);
    if(PRACT){$('#hMsg').style.visibility='';await podiumRow(ranked);continue}
    $('#hMsg').style.visibility='';
    ranked=await podiumRow(ranked); /* amb els empats ja desfets */
    ranked.forEach((p,i)=>p.dice=diceFor(i,p));const TM=ranked.some(p=>p.mgDau),WN=TM?ranked.filter(p=>p.mgDau[1]===6):[ranked[0]],LS=TM?ranked.filter(p=>p.mgDau.length<2):ranked.length>1?[ranked[ranked.length-1]]:[];WN.forEach(p=>{if(p.st)p.st.wins++});if(KEEPS&&deVeres()){Records.fama(WN,1);Records.famaFi(WN,charOf).catch(e=>console.warn('saló',e))}LS.forEach(p=>{if(p.st)p.st.last++});
    G.players.filter(p=>!ranked.includes(p)).forEach(p=>p.dice=[6]);
    drawRank(null);
    /* al tauler: qui ha guanyat la prova ho celebra, l'últim està trist */
    WN.forEach(p=>pose(p,'win',7000));LS.forEach(p=>pose(p,'sad',7000));
    }else ranked.forEach((p,i)=>p.dice=diceFor(i,p));
    for(let i=from;i<ranked.length&&!G.winner;i++){
      save(ranked,i);
      $('#hZone').textContent=ZONES[ZONE_OF[ranked[i].pos]].icon+' '+ZONES[ZONE_OF[ranked[i].pos]].name;
      $('#hZone').style.background=ZONES[ZONE_OF[ranked[i].pos]].color;
      uiAll('watch',{msg:'Torn de '+ranked[i].name},ranked[i]);
      try{await turn(ranked[i],i)}catch(e){/* una animació que falla no pot aturar la festa */console.error(e);center('');try{await Board3D.cine(0)}catch(_){}Board3D.place();overview()}
    }
    G.hist.push(G.players.map(p=>p.pos));
  }
  const w=G.winner,FAMA=KEEPS&&deVeres();if(FAMA){Records.fama([w],0);Records.fama(G.players,2)}saveClear();
  /* al cim hi ha el castell: qui guanya tria a qui rescata */
  say(w.name+' arriba al castell!','Tria al mòbil: rescates la princesa o el príncep?');
  ui(w,'pick',{title:'A qui rescates?',opts:[{id:'princesa',name:'👸 La princesa'},{id:'princep',name:'🤴 El príncep'}]});
  const rk=await waitAct(w,'pick',()=>Math.random()<.5?'princesa':'princep',25000);ui(w,'watch',{msg:'Mira la tele!'});
  say(w.name+' rescata '+(rk==='princep'?'el príncep':'la princesa')+'!','Cops a la porta i...');
  await Board3D.rescue(w,rk);
  Sfx.track('victoria');Sfx.play('win');pose(w,'win',0);Board3D.victory(w);setTimeout(()=>Sfx.play('fanfare'),1200);
  say(w.name+' guanya SambaParty!','Enhorabona!');
  await sleep(4500);
  center(`<div style="display:grid;justify-items:center"><div class="ban" style="background:#ffb400">${esc(w.name)} guanya!</div><div style="height:380px;margin-top:10px" class="jump">${figOf(w,'win').replace('class="fig"','class="fig" style="height:380px;width:auto"')}</div></div>`);
  confetti();
  uiAll('end',{winner:w.name});
  await sleep(7000);if(FAMA)Records.famaFi(G.players,charOf).catch(e=>console.warn('saló',e));await progressChart();
  /* final: tornar a jugar a la mateixa sala o tornar al menú */
  /* el gràfic es queda a la pantalla; a sota, tornar a jugar o al menú (també des del mòbil de l'amfitrió) */
  const pcv=$('#pc');const row=document.createElement('div');row.style.cssText='display:flex;gap:16px;justify-content:center;margin-top:14px;pointer-events:auto;zoom:'+Math.max(1,innerWidth/1920);
  row.innerHTML=`<button id="goAgain" class="toy" style="font:400 28px 'Titols',sans-serif;padding:12px 30px;border-radius:20px;border:0;background:#2ec4b6;color:#fff;cursor:pointer">🔄 Tornar a jugar</button><button id="goMenu" class="toy" style="font:400 24px 'Titols',sans-serif;padding:12px 26px;border-radius:20px;border:0;background:#1f2d3d;color:#fff;cursor:pointer">🏠 Tornar al menú principal</button>`;
  (pcv?pcv.parentNode:$('#hCenter')).appendChild(row);
  $('#hCenter').style.pointerEvents='auto';
  const go=again=>{uiAll(again?'again':'menu',{});setTimeout(()=>{
    try{if(again&&window.__room)sessionStorage.setItem('sp-tvroom',window.__room)}catch(e){}
    if(again)location.reload();else location.href=location.pathname},600)};
  window.hostMode&&hostMode('end');
  $('#goAgain').onclick=()=>go(true);$('#goMenu').onclick=()=>go(false);
}

/* ================= PRESENTADOR (ulleres de sol, barret de copa i esmòquing) ================= */
const presenterSVG=()=>`<img src="avatars/presentador.webp" alt="">`;new Image().src='avatars/presentador.webp';
const QUIPS={bad:['Avui no és el teu dia, xato!','Llàstima!…','Això és penós!','De les pitjors tirades que han vist els meus ulls!'],good:['Quina llet, nena!','Fot-li canya!','Això és una passada!']};
let quipT=0;const QAUD={};['bad1','bad2','bad3','bad4','good1','good2','good3'].forEach(k=>{const a=new Audio('audio/'+k+'.mp3?v=2');a.preload=window.QRIN?'none':'auto';QAUD[k]=a});
function quip(kind){
  if(Date.now()-quipT<1800)return;quipT=Date.now();
  const L=QUIPS[kind],i=Math.floor(Math.random()*L.length),t=L[i];
  let el=$('#quip');if(!el){el=document.createElement('div');el.id='quip';el.className='hud';board().appendChild(el)}
  el.innerHTML=`<div class="qfig">${presenterSVG()}</div><div class="qb toy">${esc(t)}</div>`;el.classList.remove('on');void el.offsetWidth;el.classList.add('on');
  try{const a=QAUD[kind+(i+1)];if(a){a.currentTime=0;a.volume=1;Sfx.duck&&Sfx.duck(true);a.onended=()=>Sfx.duck&&Sfx.duck(false);a.play().catch(()=>{})}}catch(e){}
  setTimeout(()=>el.classList.remove('on'),2800);
}
/* intro del presentador amb la seva veu i un vol per l'illa; es pot saltar */
/* la veu i el vídeo de la intro es baixen sencers mentre la gent entra a la sala: si arribessin a mitja intro, tot es desquadraria */
let INTRO=null;
function preIntro(){if(INTRO)return INTRO;const get=u=>(async()=>{for(let i=0;i<4;i++){try{const r=await fetch(u);if(r.ok)return URL.createObjectURL(await r.blob())}catch(e){}await new Promise(r=>setTimeout(r,1500))}return''})();
  const o={a:'',v:''};o.fet=get('audio/gala.mp3?v=3').then(u=>{o.a=u;return get('jocs.mp4?v=6')}).then(u=>o.v=u);return INTRO=o}
async function presenterIntro(){
  const PRE=preIntro();await Promise.race([PRE.fet,sleep(6000)]);
  {const th=document.getElementById('tapHint');if(th)th.remove()} /* l'avís de la sala, a la partida ja sobra */
  Sfx.track(null); /* calla la música del menú: ara parla el presentador */
  /* guió: [segon de l'àudio, text (amb + s'afegeix a la frase), imatge]. Els temps són els de audio/gala.mp3, mesurats */
  const B=Board3D,TALL=14.98,VID=.75/* el vídeo comença aquí: 1,75 s de Minigolf i 1,75 de Cops de puny */,GUIO=[
    [0,'Benvinguts a…',()=>{B.showDins('pilot');B.showTalk(1)}],
    [1.04,'+ SAMBAPARTY!',()=>Sfx.play('teló')],
    [2.2,'L\'objectiu és ben fàcil:',()=>{B.showFora('puja',3750);Sfx.play('whoosh')}], /* un sol vol, de l'illa sencera fins al castell */
    [3.78,'+ arribar el primer a dalt de tot de l\'illa.',()=>{}],
    [5.85,'Abans de cada tirada,',()=>{if(vid.readyState<2){B.showDins('pantalla');return}/* si el vídeo no ha pogut baixar, la pantalla de l'avió en lloc d'un forat */vid.play().catch(()=>{});vid.classList.add('on');setTimeout(()=>{if(vid.classList.contains('on'))B.paused=true},400)}], /* el 3D de darrere es para: si no, el vídeo va a batzegades */
    [6.99,'+ juguem un minijoc…',()=>{}],
    [8.16,'i segons com quedeu,',()=>{}],
    [9.3,'+ us tocaran millors o pitjors daus.',()=>{treuVid();B.showDau();setTimeout(()=>Sfx.play('roll'),330)}], /* el Tronc tira el dau a l'illa */
    [11.38,'Molta sort a tothom!',()=>{B.showDins('pilot')}],
    [12.6,'Amor,',()=>{treuVid();salt=B.showSalt()}], /* salten de l'avió */
    [13.14,'+ pau i llibertat.',()=>{}],
    [14.39,'Som-hi!',()=>{}]];
  const ov=document.createElement('div');ov.id='pIntro';ov.className='hud';ov.style.pointerEvents='auto';
  ov.innerHTML=`<video muted playsinline preload="auto"></video><i class="fos"></i><div class="sub"></div><button id="skipIntro">Saltar</button>`;board().appendChild(ov);
  if(PRE.v){const v=ov.querySelector('video');v.src=PRE.v;v.currentTime=VID}
  ov.querySelector('video').onended=e=>{e.target.classList.remove('on');Board3D.paused=false}; /* en acabar, torna l'avió just abans del salt */
  const fos=ov.querySelector('.fos'),vid=ov.querySelector('video'),sub=ov.querySelector('.sub'),treuVid=()=>{vid.classList.remove('on');B.paused=false;setTimeout(()=>vid.pause(),400)},negre=async(on,ms)=>{fos.style.transition=`opacity ${ms}ms`;fos.style.opacity=on?1:0;await sleep(ms)};
  $('#hMsg').style.visibility='hidden';const hud=['#hRank','#hRoundW','#hZoneW'].map(q=>$(q)).filter(Boolean);
  let done=false,res,salt=null;const fin=new Promise(r=>res=r);
  const au=new Audio(PRE.a||'audio/gala.mp3?v=3');au.preload='auto';
  const end=()=>{if(done)return;done=true;B.paused=false;try{au.pause()}catch(e){}ov.remove();$('#hMsg').style.visibility='';if(!salt){Board3D.showOff();overview();hud.forEach(e=>e.style.opacity=1)}res()}; /* amb el salt en marxa, el marcador torna quan acaba */
  $('#skipIntro').onclick=end;window.__skipIntro=end;
  await sleep(60);await document.fonts.load('60px "Titols"').catch(()=>{});if(done)return;
  B.showOn(vid);B.showFora('nom',4200);Sfx.play('whoosh');await negre(0,600);await sleep(900);if(done)return; /* primer, l'avió per fora */
  /* tot segueix el rellotge de l'àudio; esperem que soni de veritat (a GitHub Pages triga a carregar) */
  let t0=null,live=false,li=0;
  au.addEventListener('playing',()=>{if(t0)au.currentTime=Math.min(TALL-.2,(performance.now()-t0)/1000);else t0=performance.now();live=true},{once:true}); /* si la veu arrenca tard, s'enganxa on toca */
  au.play().catch(()=>{if(done)return;t0=performance.now(); /* sense so (autoplay bloquejat): anem pel rellotge i, si algú clica, la veu s'hi enganxa */
    const hint=document.createElement('div');hint.className='so';hint.textContent='🔊 Clica per sentir la intro';ov.appendChild(hint);
    ov.addEventListener('pointerdown',e=>{if(e.target.id==='skipIntro')return;hint.remove();Sfx.start();au.currentTime=(performance.now()-t0)/1000;au.play().then(()=>{live=true}).catch(()=>{})},{once:true})});
  setTimeout(()=>{if(!t0)t0=performance.now()},4000);
  const tick=()=>{if(done)return;if(!t0){requestAnimationFrame(tick);return}const t=live?(au.ended?TALL:au.currentTime):(performance.now()-t0)/1000;
    while(li<GUIO.length&&t>=GUIO[li][0]){const[,txt,fn]=GUIO[li++],mes=txt[0]==='+';fn();if(!mes){sub.innerHTML='';sub.classList.remove('on');void sub.offsetWidth;sub.classList.add('on')}sub.insertAdjacentHTML('beforeend',`<span>${esc(mes?txt.slice(1):txt)}</span>`)}
    if(t>=TALL-.1&&!ov.fi){ov.fi=1;B.showTalk(0);sub.classList.remove('on');setTimeout(async()=>{if(!salt)await negre(1,450);end()},900)}
    requestAnimationFrame(tick)};
  requestAnimationFrame(tick);
  await fin;return{salt};
}
/* final: tots els personatges en 3D (el guanyador a l'esquerra). Cadascú rep una insígnia gran: surt a dalt, redoble, «i és per a…», baixa fins a la seva columna i el ninot fa el gest que hi lliga.
   De l'últim al guanyador; les petites, al final i de pressa */
async function progressChart(){
  const L=[...G.players].sort((a,b)=>(b===G.winner)-(a===G.winner)||b.pos-a.pos),n=L.length,B=badges(L),
    /* tan gran com hi càpiga (fins a 1,6): des del sofà, les targetes no es podien llegir. 730: rètol, ninots, insígnia gran i botons; 42: alçada d'una de petita */
    mp=Math.max(...[...B.values()].map(b=>b.length-1)),k=Math.max(.7,Math.min(Math.max(1.6,innerWidth/1200),innerWidth*.94/(n*210),innerHeight*.95/(730+42*mp))),cw=Math.min(220*k,Math.floor(innerWidth*.94/n));
  center(`<div style="display:grid;justify-items:center"><div id="bdgT" style="zoom:${k}"></div><div id="pc" style="width:${n*cw}px;height:${1.85*cw}px;margin-top:${-.33*cw}px"></div><div id="bdg" style="--mp:${mp};zoom:${k};width:${n*cw/k}px;grid-template-columns:repeat(${n},minmax(0,1fr))">${L.map(()=>'<div><div class="bgr"></div><div class="bps"></div></div>').join('')}</div></div>`,true);
  Board3D.paused=true;$('#hRank').style.opacity=0;$('#hCenter').style.background='rgba(11,40,60,.62)'; /* l'illa, quieta i fosca al darrere: desenfocar-la en directe feia anar la foto final a batzegades */
  const row=MG3D.lineup($('#pc'),L.map((p,i)=>({ch:charOf(p),win:i===0,sad:n>1&&i===n-1}))),T=$('#bdgT'),col=i=>$('#bdg').children[i],med=b=>`<span class="med" style="background:${b.col}">${b.ico}</span>`;
  await sleep(900);
  for(let i=n-1;i>=0;i--){
    const p=L[i],b=B.get(p)[0];
    T.innerHTML=`<div class="bdgA toy">${med(b)}<span><b>${esc(b.tit)}</b><small>i és per a…</small></span></div>`;Sfx.play('ready');
    await sleep(200);for(const t of[130,110,95,85,75,65]){Sfx.play('tambor');await sleep(t)}
    T.querySelector('small').textContent=p.name+'!';T.querySelector('small').classList.add('qui');Sfx.play('fanfare');row.gest(i,b.gest);await sleep(380);
    /* la targeta baixa des del rètol fins a la columna */
    const c=col(i).firstElementChild,de=T.firstElementChild.getBoundingClientRect();
    c.innerHTML=`<div class="bdgG toy">${med(b)}<b>${esc(b.tit)}</b><small>${esc(b.txt)}</small></div>`;T.innerHTML='';
    const e=c.firstElementChild,a=e.getBoundingClientRect(),z=e.currentCSSZoom||1;
    e.animate([{transform:`translate(${(de.left+de.width/2-a.left-a.width/2)/z}px,${(de.top+de.height/2-a.top-a.height/2)/z}px) scale(.8)`},{transform:'none',offset:.75},{transform:'scale(1.06,.94)',offset:.88},{transform:'none'}],{duration:480,easing:'ease-in'});
    await sleep(380);Sfx.play('land');await sleep(600);
  }
  for(let i=n-1;i>=0;i--)for(const b of B.get(L[i]).slice(1)){Sfx.play('tick');col(i).lastElementChild.insertAdjacentHTML('beforeend',`<div class="bdgP toy">${med(b)}<span>${esc(b.tit)}</span></div>`);await sleep(160)}
}
/* comptadors de cada jugador per a les insígnies. Una partida desada d'abans pot no tenir-los tots: els que falten, a zero */
const ST0=()=>({luck:0,wins:0,last:0,duel:0,dob:0,vol:0,fog:0,lia:0,ogr:0,gor:0,gorC:0,tra:0,traC:0,tig:0,lim:0,ovn:0,cim:0});
const cops=n=>n===1?'1 cop':n+' cops',plu=(n,a,b)=>n+' '+(n===1?a:b),ORD=['','1r','2n','3r','4t','5è','6è'];
/* insígnies: v, quant la mereix; min, a partir de quant es dona; pes, com n'és d'especial; txt, sempre una dada real de la partida; gest, què fa el ninot (gestos de MG3D.lineup) */
const BADGES=[
  {ico:'🚀',tit:'La gran remuntada',v:p=>p.rem.gap,min:8,pes:9,col:'#3a86ff',gest:'salt',txt:p=>`Anava ${ORD[p.rem.de]}, a ${p.rem.gap} caselles del primer, i ha acabat ${ORD[p.rem.a]}`},
  {ico:'👊',tit:'Terror de l\'ogre',v:p=>p.st.ogr,min:1,pes:8,col:'#6f9a44',gest:'cop',txt:()=>'Ha vençut l\'ogre sogre i ha obert el pas'},
  {ico:'🔥',tit:'Carn de foguera',v:p=>p.st.fog,min:1,pes:7,col:'#e0531f',gest:'lligat',txt:p=>'Lligat a la foguera '+cops(p.st.fog)},
  {ico:'🌋',tit:'Client VIP del volcà',v:p=>p.st.vol,min:1,pes:7,col:'#ff5a1f',gest:'volta',txt:p=>'Hi ha caigut '+cops(p.st.vol)},
  {ico:'🌿',tit:'Tarzan de pa sucat amb oli',v:p=>p.st.lia,min:1,pes:6,col:'#3f9f50',gest:'cul',txt:p=>'Ha caigut de la liana '+cops(p.st.lia)},
  {ico:'🏆',tit:'Crac dels minijocs',v:p=>p.st.wins,min:1,pes:6,col:'#ffb400',gest:'salt',txt:p=>'N\'ha guanyat '+p.st.wins},
  {ico:'⚔️',tit:'Duelista temut',v:p=>p.st.duel,min:1,pes:6,col:'#f77f00',gest:'cop',txt:p=>'Ha guanyat '+plu(p.st.duel,'duel','duels')},
  {ico:'🏰',tit:'A les portes del castell',v:p=>p.st.cim,min:2,pes:6,col:'#8a6fd1',gest:'trist',txt:p=>p.st.cim+' tirades al cim sense treure un '+NEED},
  {ico:'🦍',tit:'Sac de boxa del goril·la',v:p=>p.st.gorC,min:3,pes:5,col:'#d62839',gest:'cul',txt:p=>cops(p.st.gor)+' de puny: '+p.st.gorC+' caselles enrere'},
  {ico:'🐅',tit:'El berenar del tigre',v:p=>p.st.tig,min:1,pes:5,col:'#e07b1f',gest:'volta',txt:p=>'L\'ha hagut de córrer '+cops(p.st.tig)},
  {ico:'🍀',tit:'La flor al cul',v:p=>Math.round(p.st.luck),min:3,pes:5,col:'#2ec46a',gest:'salt',txt:p=>'Els daus li han regalat '+Math.round(p.st.luck)+' punts de més'},
  {ico:'🐈‍⬛',tit:'Gafe oficial',v:p=>Math.round(-p.st.luck),min:3,pes:5,col:'#6b5a8e',gest:'trist',txt:p=>'Els daus li han pres '+Math.round(-p.st.luck)+' punts'},
  {ico:'👑',tit:'Sempre al davant',v:p=>p.lid,min:3,pes:4,col:'#d99a00',gest:'salt',txt:p=>p.lid+' rondes en primer lloc'},
  {ico:'🦘',tit:'As del trampolí',v:p=>p.st.traC,min:3,pes:4,col:'#2ec4b6',gest:'salt',txt:p=>plu(p.st.tra,'salt','salts')+': '+p.st.traC+' caselles endavant'},
  {ico:'🕶️',tit:'Vida de luxe',v:p=>p.st.lim,min:1,pes:4,col:'#39424e',gest:'salt',txt:p=>'Ha anat en limusina '+cops(p.st.lim)},
  {ico:'🛸',tit:'Amic dels marcians',v:p=>p.st.ovn,min:1,pes:4,col:'#7b61ff',gest:'volta',txt:p=>'Un OVNI se l\'ha endut '+cops(p.st.ovn)},
  {ico:'🎲',tit:'Mà de dobles',v:p=>p.st.dob,min:2,pes:3,col:'#9a63f5',gest:'salt',txt:p=>'Ha tret dobles '+cops(p.st.dob)},
  {ico:'🐌',tit:'El fanalet vermell',v:p=>p.st.last,min:2,pes:3,col:'#8a6a4a',gest:'trist',txt:p=>'Últim en '+p.st.last+' minijocs'}
];
/* L: de primer a últim. Torna, per a cadascú, la gran primer i fins a dues de petites. Una insígnia només la té qui més la mereix; qui no lidera res en rep una de pròpia, també amb una dada seva */
function badges(L){
  const H=G.hist,lloc=(h,i)=>1+h.filter(x=>x>h[i]).length;
  L.forEach((p,f)=>{const i=G.players.indexOf(p);p.lid=0;p.rem={gap:0};
    H.slice(1).forEach(h=>{const q=lloc(h,i),gap=Math.max(...h)-h[i];if(q===1&&h.filter(x=>x===h[i]).length===1)p.lid++;/* un sol lloc no és cap remuntada, si no és per guanyar */if((f?q>f+2:q>1)&&gap>p.rem.gap)p.rem={gap,de:q,a:f+1}})});
  /* W: les que lidera cadascú; si empaten, totes dues poden rebre-la, però només una se la queda */
  const W=new Map(L.map(p=>[p,[]])),val=(b,p)=>b.pes+Math.min(2,(b.v(p)/b.min-1)*.5),fets=new Set(),got=new Map();
  for(const b of BADGES){const mx=Math.max(...L.map(b.v));if(mx>=b.min)L.filter(p=>b.v(p)===mx).forEach(p=>W.get(p).push(b))}
  /* primer tria qui en té menys per triar, així en queda una de gran per a més gent */
  for(const q=[...L];q.length;){const m=p=>W.get(p).filter(b=>!fets.has(b));q.sort((a,b)=>(m(a).length||99)-(m(b).length||99));const p=q.shift(),b=m(p).sort((a,c)=>val(c,p)-val(a,p))[0];if(b){fets.add(b);got.set(p,[b])}}
  const i0=p=>G.players.indexOf(p),R=H.length-1,own=[
    {ico:'🤗',tit:'Ànima de la festa',col:'#ff6fa5',gest:'salt',txt:()=>'Ha aguantat '+plu(R,'ronda','rondes')},
    {ico:'🥾',tit:'Cames d\'acer',col:'#b9763f',gest:'salt',txt:p=>'Ha arribat fins a la casella '+(Math.max(p.pos,...H.map(h=>h[i0(p)]))+1)+' de '+N},
    {ico:'🧭',tit:'Explorador de l\'illa',col:'#1fa99b',gest:'volta',txt:p=>{const c=new Set(H.map(h=>h[i0(p)])).size;return'Ha dormit en '+plu(c,'casella diferent','caselles diferents')}},
    {ico:'🏃',tit:'Bona gambada',col:'#5b8def',gest:'salt',txt:p=>'La ronda que ha corregut més: '+Math.max(0,...H.slice(1).map((h,r)=>h[i0(p)]-H[r][i0(p)]))+' caselles'},
    {ico:'🧗',tit:'Tossut de mena',col:'#8a99a8',gest:'salt',txt:p=>'S\'ha quedat a '+plu(LAST-p.pos,'casella','caselles')+' del cim'}];
  L.forEach(p=>{if(!got.has(p))got.set(p,[own.shift()||{ico:'🤗',tit:'Bon company',col:'#ff6fa5',gest:'salt',txt:()=>'Ha jugat '+plu(R,'ronda','rondes')}])});
  for(const b of[...BADGES].sort((a,c)=>c.pes-a.pes)){if(fets.has(b))continue;const p=L.filter(p=>W.get(p).includes(b)&&got.get(p).length<3).sort((a,c)=>got.get(a).length-got.get(c).length)[0];if(p)got.get(p).push(b)}
  return new Map(L.map(p=>[p,got.get(p).map(b=>Object.assign({},b,{txt:b.txt(p)}))]));
}
/* fets: jocs que ja han sortit i no es poden triar */
function gameCards(opts,fets=[]){return `<div style="display:flex;gap:18px;justify-content:center">${opts.map(o=>`<div class="toy" style="position:relative;width:190px;padding:0;overflow:hidden;text-align:center${fets.includes(o.id)?';filter:grayscale(1);opacity:.55':''}">${fets.includes(o.id)?'<b style="position:absolute;left:50%;top:48px;transform:translateX(-50%) rotate(-6deg);white-space:nowrap;background:#1f2d3d;color:#fff;border-radius:10px;padding:4px 14px;font:400 22px \'Titols\'">Ja jugat</b>':''}<div style="height:130px;background:${o.color} url(mgv/${o.id}.jpg?v=4) center/cover"></div><div style="font:400 24px 'Titols';padding:8px 6px">${esc(o.name)}</div></div>`).join('')}</div>`}
function confetti(){
  const B=board(),c=document.createElement('canvas');c.id='confetti';B.appendChild(c);
  const ctx=c.getContext('2d');const W=c.width=B.clientWidth,H=c.height=B.clientHeight;
  const cols=['#ff5a5f','#ffb400','#2ec4b6','#7b61ff','#fff','#3a86ff'];
  const P=Array.from({length:180},()=>({x:Math.random()*W,y:-Math.random()*H,v:2+Math.random()*4,w:6+Math.random()*8,a:Math.random()*6,c:pickR(cols)}));
  (function f(){ctx.clearRect(0,0,W,H);P.forEach(p=>{p.y+=p.v;p.a+=0.1;if(p.y>H)p.y=-20;ctx.save();ctx.translate(p.x+Math.sin(p.a)*10,p.y);ctx.rotate(p.a);ctx.fillStyle=p.c;ctx.fillRect(-p.w/2,-p.w/4,p.w,p.w/2);ctx.restore()});requestAnimationFrame(f)})();
}

/* ajustos del comandament, un sol cop */
/* mòbil mentre no et toca: el missatge i, a sota i discrets, dos botons (reacció i ball) que obren el seu conjunt; el mateix botó el tanca.
   Si ja hi és, només canvia el text (els botons no es refan sota el dit) */
function emoPhone(box,d){if(box.querySelector('.emoW')){box.querySelector('.emM').textContent=d.msg||'Mira la tele!';emoPaint(d.emo);return}
  box.innerHTML=`<div class="emoW"><p class="emM">${esc(d.msg||'Mira la tele!')}</p><div class="emC"><button type="button" data-g="REAC" aria-expanded="false">Reacció</button><button type="button" data-g="BALLS" aria-expanded="false">Ball</button><small role="status"></small></div><div class="emR" hidden></div></div>`;
  box.querySelectorAll('.emC button').forEach(b=>b.onclick=()=>emoFill(box,b.getAttribute('aria-expanded')==='true'?'':b.dataset.g));emoPaint(d.emo)}
function emoFill(box,g){const R=box.querySelector('.emR'),L=Ball[g];box.querySelectorAll('.emC button').forEach(b=>b.setAttribute('aria-expanded',b.dataset.g===g));
  R.hidden=!g;box.querySelector('.emoW').classList.toggle('ob',!!g);if(!g)return;
  R.innerHTML=Object.entries(L).map(([k,x])=>`<button type="button" data-k="${k}"><i></i>${esc(x.n)}</button>`).join('');
  R.querySelectorAll('button').forEach(b=>b.onclick=()=>!b.closest('.no')&&window.phoneSend&&phoneSend({t:'emo',k:b.dataset.k}));
  const c=window.ME_INFO&&charOf(ME_INFO);if(c)Ball.icons(c,L,(k,u)=>{const i=R.querySelector(`[data-k=${k}] i`);if(i)i.innerHTML=`<img src="${u}" alt="">`}).catch(e=>console.warn(e))}
function emoPaint(e){const W=document.querySelector('#pGame .emoW');if(!W||!e)return;W.classList.toggle('no',!e.v);W.querySelector('small').textContent=e.v?'':'Ara no surts a la tele'}
function phoneInit(box){if(box._fit)return;
  /* amb la pantalla girada pel CSS, el navegador no sap lliscar la llista: es mou aquí amb el dit, i segueix una mica en deixar-la anar. Si s'ha lliscat, no es prem cap botó */
  {let x=null,v=0,far=0,run=0,slid=0;const can=e=>e.touches.length===1&&innerHeight>innerWidth&&!document.body.classList.contains('dret')&&box.scrollHeight>box.clientHeight+1&&!e.target.closest('.lnd');
  box.addEventListener('touchstart',e=>{run++;x=can(e)?e.touches[0].clientX:null;v=far=0},{passive:true});
  box.addEventListener('touchmove',e=>{if(x===null)return;const n=e.touches[0].clientX,d=n-x;far+=Math.abs(d);if(far<8)return;x=n;v=v*.4+d*.6;box.scrollTop+=d},{passive:true});
  box.addEventListener('touchend',e=>{if(x===null||far<8)return;x=null;slid=e.timeStamp;e.preventDefault();const k=++run,f=()=>{if(k!==run||Math.abs(v)<.5)return;box.scrollTop+=v;v*=.94;requestAnimationFrame(f)};f()},{passive:false});
  box.addEventListener('click',e=>{if(slid&&e.timeStamp-slid<350){e.stopPropagation();e.preventDefault()}},true)}
  box._fit=()=>box.classList.toggle('fix',box.scrollHeight<=box.clientHeight+1);if(window.ResizeObserver)new ResizeObserver(box._fit).observe(box);
  /* si el dit patina una mica o el toc dura massa, el navegador no fa el clic: el fem nosaltres (i si el seu arriba tard, no compta dos cops) */
  let b=null,id=0,x=0,y=0,ck=null,dn=null,dt=0;
  box.addEventListener('pointerdown',e=>{b=e.target.closest('button');id=e.pointerId;x=e.clientX;y=e.clientY},true);
  box.addEventListener('pointercancel',e=>{if(e.pointerId===id)b=null},true);
  box.addEventListener('click',e=>{if((e.isTrusted||window.DITCLK)&&dn&&dn.contains(e.target)&&Date.now()-dt<400){dn=null;e.preventDefault();e.stopImmediatePropagation();return}ck=null},true);
  box.addEventListener('pointerup',e=>{const t=b;if(e.pointerType==='mouse'||!t||e.pointerId!==id)return;b=null;const o=document.elementFromPoint(e.clientX,e.clientY);
    if((Math.hypot(e.clientX-x,e.clientY-y)>60&&!(o&&t.contains(o)))||t.disabled||!t.onclick)return;ck=t;setTimeout(()=>{if(ck===t&&document.body.contains(t)){dn=t;dt=Date.now();t.click()}ck=null},60)},true)}

/* ================= API ================= */
const tileInfo=()=>{const TI={};for(const k in TYPE)TI[k]={fill:TYPE[k].fill,side:TYPE[k].side,label:k==='N'?undefined:k==='S'?'GO':TYPE[k].txt};return TI};
window.Game={preIntro,
  /* l'illa es va fent mentre la gent entra a la sala */
  prepare(){Minigames.irisWarm();Board3D.prepare(LAYOUT,tileInfo(),ZSTART,[]).then(()=>MG3D.lineupWarm([])).then(()=>MG3D.worldWarm()).catch(()=>{})}, /* si falla, l'error surt a start */
  _G:()=>G,offline,
  /* la pantalla que tenia un mòbil que torna; si tenia compte enrere, amb els segons que queden de debò */
  back(p){const m=p.lastUI;if(m&&m.g==='stopwatch')return Object.assign({},m,{ago:Date.now()-p.uiAt});return m&&m.secs>1?Object.assign({},m,{secs:Math.max(1,Math.round(m.secs-(Date.now()-p.uiAt)/1000))}):m},
  saved,saveClear,
  /* back: partida desada que es continua */
  async start(players,back){
    css();
    G={players,round:0,winner:null};
    const sp=Math.max(0,Math.min(LAST,parseInt(new URLSearchParams(location.search).get('pos')||'0',10)||0));
    players.forEach(p=>{p.pos=sp;p.dice=null;p.st=ST0()});G.hist=[players.map(p=>p.pos)];G.played=new Set();G.uns=[];G.eqs=[];
    if(back){players.forEach(p=>{const q=back.players.find(x=>x.id===p.id);PF.slice(7).forEach(k=>p[k]=q[k]);p.st=Object.assign(ST0(),q.st)});G.round=back.round-1;G.hist=back.hist;G.played=new Set(back.played);G.uns=Array.isArray(back.uns)?back.uns.filter(id=>UNS.includes(id)):[];G.eqs=Array.isArray(back.eqs)?back.eqs.filter(id=>EQUIP.includes(id)):[];back.gates.forEach((q,i)=>{GATES[i].need=q.need;GATES[i].open=q.open});G.res=back}
    /* ?prova=joc: s'hi va de dret, sense muntar l'illa, que no es veu */
    {const q=new URLSearchParams(location.search),j=q.get('prova');if(j&&!q.has('cine'))for(;;)await this.playTest(players,j)}
    let el=$('#game');
    if(!el){el=document.createElement('section');el.id='game';document.body.appendChild(el)}
    el.innerHTML=`<div id="board">
      <div class="hud" id="hRank"></div>
      <div class="hud" id="hZoneW"><span class="ttl" id="hZone" hidden></span><span class="ttl" id="hRound">Ronda 1</span><button id="hMute">So: sí</button></div>
      <div class="hud" id="hCenter"></div>
      <div class="hud" id="hMsg" style="opacity:0"></div></div>
      `;
    $('#hMute').onclick=()=>{const on=Sfx.toggle();$('#hMute').textContent='So: '+(on?'sí':'no')};
    drawRank(null);
    setTimeout(()=>Sfx.warm(),80);
    await Board3D.init($('#board'),players,LAYOUT,tileInfo(),ZSTART,[]);
    try{MG3D.lineupWarm(players.map(charOf))}catch(e){console.warn(e)}
    const PROVA=new URLSearchParams(location.search).get('prova'); /* enllaç de prova d'un joc: sense intro ni cinemàtiques */
    /* ?cine: per provar les cinemàtiques una a una. No arrenca la partida; __tile('A') fa caure el primer jugador en aquella casella */
    if(new URLSearchParams(location.search).has('cine')){window.__tile=(t,i)=>{const p=G.players[i||0];FORCE=t;return resolve(p,0)};window.__G=G;return}
    KEEPS=!PROVA&&!new URLSearchParams(location.search).get('jocs');
    if(KEEPS&&!$('#rfTV')){const b=document.createElement('button');b.id='rfTV';b.type='button';b.textContent='↻';b.title='Refrescar (la partida no es perd)';b.setAttribute('aria-label',b.title);b.onclick=()=>{LEAVE=true;location.reload()};document.body.appendChild(b);const q=document.createElement('button');q.id='paTV';q.type='button';q.textContent='⏸';q.title='Pausa (tecla P)';q.setAttribute('aria-label',q.title);q.onclick=()=>pausaTV(true);document.body.appendChild(q)}
    if(KEEPS){const ph={};players.forEach(p=>{if(p.photo)ph[p.id]=p.photo});try{localStorage.setItem(SAVEPH,JSON.stringify(ph))}catch(e){}}
    if(back){const w=GATES.find(q=>LAYOUT[q.g]==='Q');Board3D.restore({open:w&&w.open,need:w&&w.need});drawRank(null);Sfx.start();uiAll('watch',{msg:'Continuem la partida! Mira la tele'});say('Continuem!','La partida segueix on era');
      for(let i=0;i<40&&players.some(p=>!p.bot&&!p.online);i++)await sleep(200); /* fins a 8 s perquè tornin els mòbils: si no, la tele jugaria per ells */
      loop();return}
    if(KEEPS){G.round=1;save();G.round=0} /* ja des de la presentació: si es refresca aquí, es comença per la ronda 1 amb els mateixos jugadors */
    let pi=null;if(!PROVA){overview();uiAll('watch',{msg:'Comença SambaParty! Posa el mòbil de costat i mira la tele'});pi=await presenterIntro()}
    window.hostMode&&hostMode('none'); /* l'amfitrió ja no pot saltar la intro */
    Sfx.start();
    if(!PROVA)await((pi&&pi.salt)||Board3D.startCine()); /* també si s'ha saltat la intro: el salt amb paracaigudes obre la partida */
    say('SambaParty','Que comenci la festa!');
    loop();
  },
  onAct,emo,emoTic,
  /* sala de proves: un sol minijoc, sense illa; en acabar, podi i es torna al quadre de jocs */
  async playTest(players,id){
    css();G=G||{players,round:1,winner:null};G.players=players;
    let el=$('#game');if(!el){el=document.createElement('section');el.id='game';document.body.appendChild(el)}
    el.style.display='';el.innerHTML='<div id="board" style="height:100vh"><div class="hud" id="hCenter"></div><div class="hud" id="hMsg" style="visibility:hidden"></div></div>';
    Sfx.start();Sfx.music(false);
    /* la sala d'espera queda tapada pel joc, però els núvols, les onades i les lletres es continuaven animant a sota i frenaven el joc */
    const T=['#tv','#isla','#proves'].map(q=>$(q)).filter(Boolean).map(e=>[e,e.style.display]);T.forEach(([e])=>e.style.display='none');
    try{
    const ranked=await Minigames.play(players,{ui,sfx:(n,k)=>Sfx.mgPlay(n,k),practice:true},id);
    if(!ranked.every(p=>p.mgLabel==='—'))await podiumRow(ranked); /* si s'ha sortit del joc, res de podi */
    }finally{T.forEach(([e,d])=>e.style.display=d)}
    players.forEach(p=>ui(p,'watch',{msg:'Tria un altre joc a la tele 🎮'}));
    el.style.display='none';el.innerHTML='';
  },
  /* l'amfitrió fa des del mòbil el que caldria clicar a la tele */
  hostCmd(cmd){
    const vis=q=>{const e=document.querySelector(q);return e&&!e.disabled&&e.offsetParent!==null?e:null};
    const list=cmd==='skip'?['#skipIntro','#mgSkip']:['#skipIntro','#rdGo','#goAgain'];
    for(const q of list){const e=vis(q);if(e){e.click();return}}
  },
  /* ---- mòbil ---- */
  emoPaint,
  phone(d,sendAct){
    css();
    const box=$('#pGame');if(!box)return;
    for(const q of['#pIn','#pJoin','#pPick'])$(q).hidden=true; /* si el mòbil s'ha recarregat a mitja partida, la pantalla d'entrar no s'ha de quedar a sobre del comandament */box.hidden=false;box.classList.remove('mgp');document.body.classList.add('playing');scrollTo(0,0);
    const esc1=d.mode==='mg'&&(d.g==='text'||d.g==='word');document.body.classList.toggle('escriu',esc1);document.body.classList.toggle('dret',esc1||d.mode==='mg'&&Minigames.DRETS.includes(d.gi));
    {const a=document.activeElement;if(a&&a.tagName==='INPUT'&&!(esc1&&a.id==='txv'))a.blur()} /* tanca bé el teclat abans de treure el camp: si no, a l'iPhone la pantalla pot quedar desplaçada */
    /* capçalera amb la teva cara i el teu nom */
    const me=window.ME_INFO;if(me&&!$('#pHdr')){const c=charOf(me);box.insertAdjacentHTML('beforebegin',`<div id="pHdr" class="card"><span class="hc" style="background:${me.color}">${c?`<img src="${c.round}" alt="">`:''}</span><b>${esc(me.name)}</b><button type="button" class="paB" aria-label="Pausa">⏸</button><button type="button" id="rfPh" aria-label="Refrescar">↻</button></div>`);$('#rfPh').onclick=()=>location.reload()}
    phoneInit(box);requestAnimationFrame(()=>box._fit());
    Minigames.pracBar(d,sendAct,box);if(d.mode==='mg'){Minigames.phone(d,sendAct,box);return}
    if(d.mode==='watch'&&d.emo&&!d.skip){emoPhone(box,d);return}
    if(d.mode==='watch'){box.innerHTML=`<h2>SambaParty</h2><p>${esc(d.msg||'Mira la tele!')}</p>${d.skip?'<button class="big fill" id="skB" style="background:#2ec4b6">Continua ▶</button>':''}`;if(d.skip)$('#skB').onclick=()=>{sendAct('skip',1);$('#skB').remove()}}
    else if(d.mode==='reflex'){
      if(d.phase==='wait'){
        box.innerHTML=`<h2>Prova de reflexos</h2><p>Encara no!</p><button class="big fill wait" id="rb">Espera...</button>`;
        $('#rb').onclick=()=>{sendAct('press',{early:true});box.innerHTML='<h2>Massa d\'hora!</h2><p>T\'has avançat.</p>'};
      }
      if(d.phase==='go'){
        const t0=performance.now();
        box.innerHTML=`<h2>ARA!</h2><button class="big fill go" id="rb">PREM!</button>`;
        $('#rb').addEventListener('pointerdown',()=>{const ms=Math.round(performance.now()-t0);sendAct('press',ms);box.innerHTML=`<h2>${ms} ms</h2><p>Mira la tele!</p>`},{once:true});
        try{navigator.vibrate&&navigator.vibrate(80)}catch(e){}
      }
    }
    else if(d.mode==='roll'){
      box.innerHTML=`<div class="sd"><div class="col"><h2 class="ttl" style="font-size:36px">És el teu torn!</h2><p>${d.dice&&d.dice.length?'Toca per saltar i colpejar els daus':esc(d.label||'')}</p></div><button class="rollb" id="rb">TIRA!</button></div>`;
      $('#rb').onclick=()=>sendAct('roll',true);
      try{navigator.vibrate&&navigator.vibrate([60,40,60])}catch(e){}
    }
    else if(d.mode==='rolled'){box.innerHTML=`<h2>Has tret ${d.vals.reduce((a,b)=>a+b,0)}</h2><div class="dice">${d.vals.map((v,i)=>`<div class="die" style="background:${i?{6:'#f6bf2f',3:'#cdd6e2',2:'#cf8247'}[d.dice[i]]:'#fff'}">${v}</div>`).join('')}</div><p>Mira la tele!</p>`}
    else if(d.mode==='pick'){
      Minigames.choices(box,d.title,d.opts,id=>sendAct('pick',id));
    }
    else if(d.mode==='again'){try{localStorage.setItem('sp-room',new URLSearchParams(location.search).get('sala')+'|'+Date.now())}catch(e){}box.innerHTML='<h2>Tornem-hi!</h2>';setTimeout(()=>location.reload(),1500)}
    else if(d.mode==='menu'){try{localStorage.removeItem('sp-room')}catch(e){}box.innerHTML='<h2>Fins aviat!</h2>';setTimeout(()=>location.href=location.pathname,800)}
    else if(d.mode==='end'){box.innerHTML=`<h2>${esc(d.winner)} guanya!</h2><p>Gràcies per jugar a SambaParty</p>`}
  }
};
})();
