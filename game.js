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
/* Y bruixa (et lliguen a la foguera: no tires la ronda següent) · S sortida · N normal · A +3 · R −3 · I intercanvi · D duel · C cofre · F cim */
/* 3 zones de 20 caselles: platja, jungla i muntanya. X = camí estret vora el precipici */
const LAYOUT='SNNANZNRNCNTINDNNJNC'+'NNYLNMNCNHNWNDNINCNN'+'ANCNXNNNENRCNNQNDNNF';
const N=LAYOUT.length, LAST=N-1, NEED=6;
const TYPE={
  S:{fill:'#ffffff',side:'#c9d6dc',txt:''},N:{fill:'#fff3d1',side:'#d9b46a',txt:''},
  A:{fill:'#2ec4b6',side:'#1b8a80',txt:'+3'},E:{fill:'#22b07d',side:'#167553',txt:'+4'},H:{fill:'#139a4c',side:'#0b6331',txt:'+5'},
  R:{fill:'#ff8a5f',side:'#b8583a',txt:'−3'},J:{fill:'#ff5a5f',side:'#b8343a',txt:'−4'},M:{fill:'#d62839',side:'#8f1a26',txt:'−5'},
  Z:{fill:'#1f1f27',side:'#000000',txt:'LIMO'},W:{fill:'#8fd3ff',side:'#4a93c9',txt:'ARC'},P:{fill:'#b8864b',side:'#6b4a2e',txt:'PONT'},
  I:{fill:'#7b61ff',side:'#4c38b8',txt:'OVNI'},D:{fill:'#f77f00',side:'#b05a00',txt:'VS'},
  C:{fill:'#ffb400',side:'#b07c00',txt:'?'},F:{fill:'#ffffff',side:'#c9d6dc',txt:''},
  L:{fill:'#3f9f50',side:'#25672f',txt:'LIANA'},O:{fill:'#19b5c9',side:'#0e7f9e',txt:'SURF'},B:{fill:'#a0612c',side:'#5e3d27',txt:'BARCA'},
  V:{fill:'#6b7a85',side:'#3d4254',txt:'VAGÓ'},G:{fill:'#e8452c',side:'#8f2a1a',txt:'GÈISER'},
  K:{fill:'#2e2424',side:'#120d0b',txt:'VOLCÀ'},X:{fill:'#6a3a28',side:'#3a1d12',txt:'PRECIPICI'},Q:{fill:'#6f9a44',side:'#3f5a24',txt:'OGRE'},T:{fill:'#c9a46a',side:'#7a5a3a',txt:'FERES'},Y:{fill:'#5b2a86',side:'#36184f',txt:'BRUIXA'}
};
/* cada salt del tauler ha de caber sencer i acabar en una casella blanca, sense topar amb la liana, l'ogre ni el cim */
[...LAYOUT].forEach((c,i)=>{const J={A:[3],E:[4],H:[5],R:[-3],J:[-4],M:[-5],Z:[10],W:[-10],T:[7,-7]}[c]||[];J.forEach(d=>console.assert(LAYOUT[i+d]==='N'&&!/[LXQ]/.test(d>0?LAYOUT.slice(i+1,i+d+1):''),'casella incoherent',i,c,d))});
function diceFor(rank){return rank===0?[6,6]:rank===1?[6,3]:rank===2?[6,2]:[6]}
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
      (T.txt?`<text x="${p[0]}" y="${p[1]+13}" text-anchor="middle" font-family="Lilita One,sans-serif" font-size="${T.txt.length>1?36:44}" fill="#fff" stroke="#1f2d3d" stroke-width="7" paint-order="stroke">${T.txt}</text>`
       :`<text x="${p[0]}" y="${p[1]+10}" text-anchor="middle" font-family="Lilita One,sans-serif" font-size="${i===0?24:28}" fill="#a07a2e">${i===0?'SORTIDA':i}</text>`)+'</g>';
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
<g transform="translate(${SUMMIT[0]} ${SUMMIT[1]})"><ellipse cx="0" cy="22" rx="86" ry="30" fill="#5e3d27" stroke="#1f2d3d" stroke-width="4"/><ellipse cx="0" cy="10" rx="86" ry="30" fill="#ffd166" stroke="#1f2d3d" stroke-width="4"/><rect x="-4" y="-150" width="8" height="160" fill="#1f2d3d"/><path class="flag" d="M4 -148 Q50 -160 96 -134 Q50 -110 4 -112 Z" fill="#ff5a5f" stroke="#1f2d3d" stroke-width="4"/><text x="0" y="22" text-anchor="middle" font-family="Lilita One,sans-serif" font-size="34" fill="#fff" stroke="#1f2d3d" stroke-width="6" paint-order="stroke">CIM</text></g>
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
.pill{background:rgba(255,253,246,.95);border-radius:99px;padding:8px 18px;font:400 22px "Lilita One",sans-serif;color:#0b3c5d;box-shadow:0 4px 0 rgba(0,0,0,.18)}
#hZone{color:#fff}
:root{--navy:#1f2d3d;--cream:#fff8e8}
.toy{background:var(--cream);border:4px solid var(--navy);border-radius:20px;box-shadow:0 6px 0 rgba(31,45,61,.35);color:var(--navy)}
.ttl{font-family:"Lilita One",sans-serif;color:#fff;paint-order:stroke fill;-webkit-text-stroke:7px var(--navy);text-shadow:0 5px 0 rgba(31,45,61,.35)}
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
#hRank .ps{font:400 22px "Lilita One";width:32px;height:32px;border-radius:9px;border:3px solid var(--navy);display:grid;place-items:center;flex:none}
#hRank .hc{width:50px;height:50px;border-radius:50%;border:3px solid var(--navy);overflow:hidden;flex:none}
#bdg{display:grid;gap:12px;width:min(40vw,520px)}.bdg{display:flex;align-items:center;gap:12px;padding:10px 18px 10px 10px;background:#fffaf0;opacity:1;animation:bdgIn .5s cubic-bezier(.2,1.6,.4,1)}.bdg .med{width:76px;height:76px;border-radius:50%;border:5px solid #fff;box-shadow:0 0 0 4px #1f2d3d,inset 0 -7px 0 rgba(0,0,0,.18),0 6px 14px rgba(0,0,0,.25);display:grid;place-items:center;font-size:42px;flex:none}.bdg .hc{width:52px;height:52px;border-radius:50%;overflow:hidden;box-shadow:0 0 0 4px #1f2d3d;flex:none;margin-left:-26px;align-self:flex-end;background:#fff}.bdg b{display:block;font:400 28px/1.05 "Lilita One";color:#1f2d3d}.bdg small{display:block;margin-top:3px;font:800 16px Nunito;color:#1f2d3d;opacity:.8}#bdg.many{gap:6px}#bdg.many .bdg{padding:5px 14px 5px 6px}#bdg.many .med{width:54px;height:54px;font-size:30px}#bdg.many b{font-size:22px}#bdg.many small{font-size:13px}#bdg.many .hc{width:40px;height:40px;margin-left:-20px}@keyframes bdgIn{from{transform:scale(.2) rotate(-12deg);opacity:0}}
#hRank .nm{font-weight:800;font-size:16px;line-height:1.1;flex:1;min-width:0}#hRank .bar{display:block;height:7px;margin-top:5px;border-radius:5px;background:#e3e8ec;overflow:hidden}#hRank .bar i{display:block;height:100%;border-radius:5px}
#hMsg{background:var(--cream)!important;border:4px solid var(--navy);border-radius:22px!important;box-shadow:0 6px 0 rgba(31,45,61,.35)!important;padding-left:110px!important;padding-right:28px!important;text-align:left!important;min-height:64px}
#hMsg .hm{position:absolute;left:14px;top:-28px;width:84px;height:84px;border-radius:50%;border:4px solid var(--navy);overflow:hidden}.hc img,.hm img{width:100%;height:100%;display:block}
#hMsg b,#hMsg span{color:var(--navy)!important}
.ban{border:5px solid var(--navy);paint-order:stroke fill;-webkit-text-stroke:8px var(--navy)}
.ban small{-webkit-text-stroke:0}
#hMsg{left:50%;bottom:18px;transform:translateX(-50%);width:max-content;max-width:min(760px,92%);transition:opacity .4s,transform .3s;background:rgba(255,253,246,.97);border-radius:22px;padding:14px 22px;text-align:center;box-shadow:0 6px 0 rgba(0,0,0,.2);transition:transform .3s}
#hMsg b{display:block;font:400 34px/1.1 "Lilita One",sans-serif;color:#0b3c5d}.prow{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:flex;gap:14px}.pr{display:grid;justify-items:center;gap:4px;background:var(--cream);border:4px solid var(--navy);border-radius:20px;padding:12px 14px;min-width:120px;box-shadow:0 6px 0 rgba(31,45,61,.35);animation:banIn .4s both}.pr>b{font:400 30px 'Lilita One';color:#0b3c5d}.pr .hc{width:70px;height:70px;border-radius:50%;border:3px solid var(--navy);overflow:hidden}.pr span{font-weight:800;color:#0b3c5d}.pr small{font-weight:800;color:#0b3c5d;opacity:.6}.pr em{display:flex;gap:4px;font-style:normal}.pr em i{font:400 22px 'Lilita One';font-style:normal;width:34px;height:34px;display:grid;place-items:center;background:#fff;border:3px solid var(--navy);border-radius:8px;color:#0b3c5d}.pr:first-child{border-color:#e0a400;background:#fff6d6}#hMsg.good{border-color:#e0a400!important;background:#fff6d6!important}#hMsg.bad{border-color:#d62839!important;background:#ffe3e3!important}#hMsg.good b{color:#a86b00!important}#hMsg.bad b{color:#b3122a!important}
#hMsg span{display:block;font-weight:800;color:#0b3c5d;opacity:.7;margin-top:4px;min-height:1.2em}
#hMsg.pop{animation:pop .35s}
@keyframes pop{0%{transform:translateX(-50%) scale(.9)}60%{transform:translateX(-50%) scale(1.04)}100%{transform:translateX(-50%) scale(1)}}
#hCenter{inset:0;display:grid;place-items:center;transition:background .3s}
#hCenter>*{pointer-events:none}
.rps{display:flex;gap:14vw;align-items:center}.hnd em{font:400 min(5vw,52px) 'Lilita One';font-style:normal;color:#fff;-webkit-text-stroke:2px #1f2d3d;paint-order:stroke;letter-spacing:.04em;text-transform:uppercase}.hnd{display:grid;justify-items:center;gap:10px}.hnd span{width:min(24vw,240px);aspect-ratio:1;border-radius:50%;border:7px solid #1f2d3d;display:grid;place-items:center;font-size:min(13vw,130px);box-shadow:0 10px 0 rgba(31,45,61,.4)}.hnd b{font-size:34px}.hnd.sh span{animation:rpsh .25s ease-in-out infinite alternate}.hnd.won span{animation:pop .35s;transform:scale(1.12)}.hnd.lost{opacity:.55;transform:scale(.85)}@keyframes rpsh{from{transform:translateY(0)}to{transform:translateY(-34px) rotate(-8deg)}}
.ban{font:400 clamp(44px,7vw,96px) "Lilita One",sans-serif;color:#fff;padding:14px 44px;border-radius:28px;text-shadow:0 5px 0 rgba(0,0,0,.25);box-shadow:0 10px 0 rgba(0,0,0,.25);animation:banIn .5s cubic-bezier(.2,1.4,.4,1)}
.ban small{display:block;font:800 20px Nunito,sans-serif;text-shadow:none;opacity:.9;text-align:center}
@keyframes banIn{from{transform:scale(.3) rotate(-8deg);opacity:0}to{transform:none;opacity:1}}
.ban.out{animation:banOut .35s forwards}@keyframes banOut{to{transform:scale(1.4);opacity:0}}
/* daus 3D */
.pips{width:76%;height:76%;display:grid;grid-template:repeat(3,1fr)/repeat(3,1fr)}
.pips i{width:22px;height:22px;border-radius:50%;background:#1f2d3d;place-self:center}
.dtot{font:400 70px "Lilita One",sans-serif;color:#fff;text-shadow:0 5px 0 rgba(0,0,0,.3);text-align:center;margin-top:20px;animation:banIn .4s}
/* cofre */
.chest{width:260px;animation:banIn .5s}
.chest .lid{transform-box:fill-box;transform-origin:50% 100%;transition:transform .5s cubic-bezier(.3,1.6,.5,1)}
.chest.open .lid{transform:translateY(-30px) rotate(-18deg)}
.chest .rays{transform-box:fill-box;transform-origin:center;opacity:0;transition:opacity .4s}
.chest.open .rays{opacity:1;animation:rot 6s linear infinite}@keyframes rot{to{transform:rotate(360deg)}}
.card2{background:#fffdf6;border-radius:24px;padding:18px 28px;font:400 34px/1.1 "Lilita One",sans-serif;color:#0b3c5d;box-shadow:0 8px 0 rgba(0,0,0,.25);text-align:center;max-width:620px;animation:banIn .45s}
/* duel */
#pIntro{inset:0;z-index:7}#pIntro video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transform:scale(.5);transition:opacity .35s,transform .5s cubic-bezier(.2,.8,.2,1);pointer-events:none}#pIntro video.on{opacity:1;transform:none}#pIntro .fos{position:absolute;inset:0;background:#000}
#pIntro .sub{position:absolute;left:0;right:0;bottom:13.5%;text-align:center;font:800 clamp(22px,2.5vw,46px)/1.25 Nunito,sans-serif;color:#fff;text-shadow:0 2px 3px rgba(0,0,0,.85),0 0 26px rgba(0,0,0,.8);padding:0 10%;opacity:0;transform:translateY(8px);transition:opacity .3s}#pIntro .sub.on{opacity:1;transform:none;transition:opacity .45s,transform .45s}#pIntro .sub span{animation:subin .35s}@keyframes subin{from{opacity:0}}
#pIntro .so{position:absolute;left:50%;top:13%;transform:translateX(-50%);font:800 20px Nunito,sans-serif;color:#fff;background:rgba(0,0,0,.55);border-radius:99px;padding:8px 20px}
#skipIntro{position:absolute;right:24px;bottom:2.6%;font:800 18px Nunito,sans-serif;background:rgba(255,255,255,.12);color:#fff;border:1.5px solid rgba(255,255,255,.55);border-radius:99px;padding:7px 22px;box-shadow:none;cursor:pointer}
#quip{right:16px;bottom:110px;display:flex;align-items:flex-end;gap:6px;transform:translateX(130%);transition:transform .35s cubic-bezier(.2,1.4,.4,1);z-index:6}
#quip.on{transform:none}#quip .qfig img{height:250px;width:auto;display:block}#quip .qb{padding:10px 16px;font:400 24px "Lilita One";max-width:260px;margin-bottom:120px}
.jump{animation:jump .6s ease-in-out infinite alternate}@keyframes jump{to{transform:translateY(-18px)}}
.vs{display:flex;align-items:center;gap:30px}.vs .fig{height:280px;width:auto}
.vs b{font:400 110px "Lilita One",sans-serif;color:#ffd166;-webkit-text-stroke:5px #1f2d3d}
.lights{position:absolute;inset:0;display:grid;place-items:center}
.reflex{width:100%;height:100%;display:grid;place-items:center;transition:background .1s}
.reflex.wait{background:rgba(255,90,95,.55)}.reflex.go{background:rgba(46,196,182,.75)}
#confetti{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
/* panell lateral */
.side{display:grid;grid-template-rows:auto 1fr;gap:14px;min-height:0}
.side h3{margin:0;font:400 26px "Lilita One",sans-serif;color:#fff;text-shadow:0 3px 0 rgba(0,0,0,.25)}
#gRank{background:#fffdf6;border-radius:22px;padding:12px;overflow:auto;box-shadow:0 8px 0 rgba(0,0,0,.2)}
#gRank ol{list-style:none;margin:0;padding:0;display:grid;gap:8px}
#gRank li{display:grid;grid-template-columns:46px minmax(0,1fr) auto;gap:8px;align-items:center;background:#fff;border-radius:16px;padding:6px 10px;font-weight:800;color:#0b3c5d;border:3px solid transparent;transition:border-color .2s}
#gRank li.now{border-color:#ff5a5f}
#gRank .hd2{width:46px;height:50px;display:grid;place-items:center}#gRank .hd2 img{max-width:46px;max-height:50px}
#gRank small{display:block;font-weight:700;opacity:.65;font-size:13px}
#gRank .dc{font:400 17px "Lilita One",sans-serif}
#gRank .bar{height:6px;border-radius:9px;background:#e6edf0;margin-top:4px;overflow:hidden}#gRank .bar i{display:block;height:100%;background:#2ec4b6}
@media(max-width:900px){#game{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr) 160px}}
/* mòbil */
body.ingame{background:radial-gradient(circle,rgba(255,255,255,.18) 3px,transparent 4px) 0 0/26px 26px,linear-gradient(180deg,color-mix(in srgb,var(--me) 70%,#fff),var(--me))!important;background-attachment:fixed}
body.ingame #phone h1{display:none}
body.ingame .card{background:var(--cream,#fff8e8);border:4px solid #1f2d3d;border-radius:22px;box-shadow:0 6px 0 rgba(31,45,61,.35)}
#pHdr{display:flex;align-items:center;gap:12px;padding:10px 14px;margin-bottom:16px;text-align:left}
#pHdr .hc{width:56px;height:56px;border-radius:50%;border:4px solid #1f2d3d;overflow:hidden;flex:none}
#pHdr b{font:400 26px "Lilita One",sans-serif;color:#1f2d3d}
body.ingame button{border:4px solid #1f2d3d;box-shadow:inset 0 -7px 0 rgba(0,0,0,.18),inset 0 4px 0 rgba(255,255,255,.35),0 6px 0 #1f2d3d;font-family:"Lilita One",sans-serif;font-weight:400;transition:transform .06s}
body.ingame button:active{transform:translateY(4px);box-shadow:inset 0 -5px 0 rgba(0,0,0,.18),0 2px 0 #1f2d3d}
.ttl{font-family:"Lilita One",sans-serif;color:#fff;paint-order:stroke fill;-webkit-text-stroke:7px #1f2d3d;text-shadow:0 5px 0 rgba(31,45,61,.35)}
/* mentre es juga, el mòbil és un comandament: la capçalera és una tira fina i els botons omplen la pantalla */
html:has(body.playing){overflow:hidden;overscroll-behavior:none}
body.playing{overflow:hidden;padding:0!important;overscroll-behavior:none;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
body.playing #phone{touch-action:none}body.playing #pGame{touch-action:pan-y;overscroll-behavior:contain}body.playing input,body.playing textarea{-webkit-user-select:text;user-select:text}
body.playing #phone{display:block;min-height:0;padding:0}
body.playing #phone>div{width:min(620px,100%);height:100vh;height:100dvh;margin:0 auto;display:flex;flex-direction:column;gap:8px;padding:8px}
body.playing.hb #phone>div{padding-bottom:86px}
body.playing #pHdr{flex:none;margin:0;padding:4px 10px;border-radius:16px;box-shadow:0 4px 0 rgba(31,45,61,.35)}
body.playing #pHdr .hc{width:34px;height:34px;border-width:3px}body.playing #pHdr b{font-size:20px}
#pGame{text-align:center;flex:1;min-height:0;overflow:hidden auto;display:flex;flex-direction:column;justify-content:safe center;gap:10px;padding:12px;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
#pGame>*{flex:none}
#pGame h2{font-size:clamp(24px,7vw,34px);margin:0;overflow-wrap:anywhere}
#pGame p{margin:0;font-size:17px;line-height:1.3}
#pGame input:not([type=range]){min-height:72px;font-size:28px;text-align:center}
#pGame .row{display:flex;gap:10px;margin:0}#pGame .row button{flex:1;min-width:0;min-height:72px;font-size:22px;padding:0 4px}
/* .fill: aquest tros es queda tota l'alçada que sobra */
#pGame .fill{flex:1 1 0;min-height:130px}
#pGame .big{width:100%;min-height:120px;font-size:clamp(34px,11vw,60px);border-radius:28px;touch-action:manipulation}
#pGame .big.wait{background:#ff5a5f}#pGame .big.go{background:#2ec4b6}
#pGame .opts{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;grid-auto-rows:minmax(64px,1fr);flex:1 1 0;min-height:min-content}
#pGame .opts button{align-content:center;align-items:center;color:#fff;width:100%;min-height:0;padding:8px 12px;border-radius:24px;font-size:clamp(26px,9vw,46px);line-height:1.08;overflow-wrap:anywhere;touch-action:manipulation}
#pGame .opts.two{grid-template-columns:repeat(2,minmax(0,1fr))}#pGame .opts.two button{font-size:clamp(22px,7.4vw,38px)}
#pGame .opts.many{flex:none;grid-auto-rows:minmax(62px,auto)}#pGame .opts.many button{font-size:21px}
#pGame .opts.sent button{opacity:.3}#pGame .opts.sent button.me{opacity:1;outline:6px solid #fff;outline-offset:-12px}
#pGame .pad9{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;flex:1 1 0;min-height:260px;touch-action:none}
#pGame .pad9 button{min-height:0;padding:0;font-size:clamp(34px,12vw,62px);border-radius:24px;touch-action:none}
#pGame .rollb{width:min(78vw,52vh);height:min(78vw,52vh);border-radius:50%;margin:10px auto;display:grid;place-items:center;font:400 72px "Lilita One",sans-serif;color:#fff;paint-order:stroke fill;-webkit-text-stroke:7px #1f2d3d;background:radial-gradient(circle at 40% 30%,#ffe38a,#ffc93c 60%,#f0a500);border:6px solid #1f2d3d;box-shadow:inset 0 -14px 0 rgba(0,0,0,.15),0 12px 0 #1f2d3d}
#pGame .rollb:active{transform:translateY(8px);box-shadow:inset 0 -10px 0 rgba(0,0,0,.15),0 4px 0 #1f2d3d}
#pGame .dice{display:flex;justify-content:center;gap:14px;margin:10px 0 16px}
#pGame .die{width:84px;height:84px;border-radius:20px;background:#fff;border:4px solid #1f2d3d;display:grid;place-items:center;font:400 46px "Lilita One",sans-serif}
.lnd{position:fixed;z-index:15;box-sizing:border-box;display:grid;grid-template-columns:1.15fr 1fr;gap:12px;padding:12px;background:#fff8e8;left:0;top:0;width:100vw;height:100vh;height:100dvh;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;touch-action:none}
#pGame .lnd button{width:100%;height:100%;min-height:0;margin:0;border-radius:26px;background:#ff5a5f;color:#fff;font-size:clamp(34px,11vmin,60px);touch-action:none}.lnd span{display:none;position:absolute;left:0;right:0;top:20px;text-align:center;font:800 16px Nunito,sans-serif;color:#1f2d3d;pointer-events:none}
.hb .lnd{padding-bottom:84px}
@media(orientation:portrait){.lnd{left:100%;width:100vh;width:100dvh;height:100vw;transform:rotate(90deg);transform-origin:0 0}.lnd span{display:block;right:53%}.hb .lnd{padding-bottom:12px;padding-right:84px}}
@media(orientation:landscape) and (max-height:500px){body.playing #pHdr{display:none}body.playing #phone>div{width:100%}#pGame .opts{grid-template-columns:1fr 1fr}#pGame .opts button{font-size:26px}}
@media (prefers-reduced-motion:reduce){#game *{animation:none!important}}
`;
  document.head.appendChild(st);
}

/* ================= ESTAT I HUD ================= */
let G=null;const waiters=new Map();
const board=()=>$('#board');
/* missatge curt a baix: només el títol (i la frase si és curta), amb color segons si és bo o dolent; marxa sol */
let sayT=0;function say(b,s){const m=$('#hMsg'),t=String(b||'')+' '+String(s||''),k=/enrere|retroced|perd|FOC|GRR|Compte|Malament|BOOM|cauen|trenca|foguera|Bruixa|volcà/i.test(t)?'bad':/endavant|avança|guany|passa|L'has|Cap amunt|\+|Cofre|àliga/i.test(t)?'good':'';
  m.innerHTML=`${ME?headCirc(ME,'hm'):''}<b>${esc(b)}</b>${s&&String(s).length<=46?`<span>${esc(s)}</span>`:''}`;if(s&&String(s).length>46&&ME&&ME._mode==='watch'&&!ME.bot)ui(ME,'watch',{msg:b+' '+s});m.className='hud '+k;m.style.paddingLeft=ME?'':'22px';m.style.opacity=1;m.classList.remove('pop');void m.offsetWidth;m.classList.add('pop');clearTimeout(sayT);sayT=setTimeout(()=>{m.style.opacity=0},3200)}
function center(html,nodim){const c=$('#hCenter');c.innerHTML=html||'';c.style.background=html&&!nodim?'radial-gradient(circle,rgba(11,40,60,.35),rgba(11,40,60,.6))':'transparent'}
async function banner(txt,sub,color,ms){center(`<div class="ban" style="background:${color||'#ff5a5f'}">${esc(txt)}${sub?`<small>${esc(sub)}</small>`:''}</div>`);await sleep(ms||1500);const b=$('#hCenter .ban');if(b){b.classList.add('out');await sleep(330)}center('')}

/* càmera i fitxes (tauler 3D) */
function camOn(p,z){if(window.Board3D&&Board3D.ready)Board3D.focus(p,z)}
function overview(){if(window.Board3D&&Board3D.ready)Board3D.overview()}
function placeAll(){if(window.Board3D&&Board3D.ready)Board3D.place()}
let ME=null;
function setMe(p){ME=p||null;if(window.Board3D&&Board3D.ready)Board3D.setActive(p)}

function headCirc(p,cls){const c=charOf(p);return `<span class="${cls}" style="background:${p.color}">${c?`<img src="${c.round}" alt="">`:`<b style="font:400 24px 'Lilita One';color:#fff;place-self:center">${esc(p.name[0])}</b>`}</span>`}
function drawRank(cur){
  const el=$('#hRank');if(!el)return;
  const list=[...G.players].sort((a,b)=>b.pos-a.pos);const BG=['#ffc93c','#d9dde6','#e7a46a'];
  el.innerHTML=list.map((p,i)=>`<div class="rk toy ${p===cur?'now':''}"><span class="ps" style="background:${BG[i]||'#fff'}">${i+1}</span>${headCirc(p,'hc')}<span class="nm">${esc(p.name)}${p.inV?' 🌋':p.pos===LAST?' 🏰':''}<span class="bar"><i style="width:${Math.round(100*p.pos/LAST)}%;background:${p.color||'#3a86ff'}"></i></span></span></div>`).join('');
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
  center(`<div><div class="dtot">${dice.length>1?vals.join(' + ')+' = ':''}${sum}</div></div>`);
  ui(p,'rolled',{vals,dice});
  await sleep(1300);center('');Board3D.diceHide(B);
  if(p.inV)Board3D.focusVolcano();else camOn(p);
  p.lastVals=vals;if(p.st){p.st.luck+=vals.reduce((a,v,i)=>a+v-(dice[i]+1)/2,0)}return sum;
}
/* tirada d'un torn, igual al camí, dins el volcà o amb un cofre: amb dobles pots tornar a tirar, però si repeteix el número s'anul·la tot (torna 0). enough: si ja n'hi ha prou, no cal preguntar */
async function throwDice(p,dice,title,sub,enough=1e9){
  const s=await rollDice(p,dice,title,sub),[a,b]=p.lastVals;
  if(dice.length!==2||a!==b||s>=enough)return s;
  if(p.st)p.st.dob++;
  Sfx.play('good');say('Dobles de '+a+'!',p.name+', vols tirar un altre dau? Si surt un '+a+', ho perds tot');
  ui(p,'pick',{title:'Dobles de '+a+'! Tires un altre dau?',opts:[{id:'si',name:'🎲 Sí, m\'hi arrisco'},{id:'no',name:'✋ No, avanço '+s}]});
  await banner('Dobles!','Tires un altre dau? Si surt un '+a+', s\'anul·la tota la tirada','#7b61ff',1500);
  const v=await waitAct(p,'pick',()=>p.bot&&Math.random()<.8?'si':'no',15000);ui(p,'watch',{msg:'Mira la tele!'});
  if(v!=='si')return s;
  const t=await rollDice(p,[6],p.name+' s\'hi arrisca!','Qualsevol número menys el '+a);
  if(t!==a){Sfx.play('good');return s+t}
  Sfx.play('bad');quip('bad');pose(p,'sad',2400);await banner('Un altre '+a+'!','Tirada anul·lada: no avances res','#8a99a8',1800);return 0;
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
  center(`<div><div class="dtot">${esc(label(f))}</div></div>`,true);await sleep(1500);center('');Board3D.diceHide(B);camOn(p);return f;
}
const PTERO=`<svg viewBox="0 0 100 100" width="88%" height="88%"><path d="M50 50Q30 28 4 32Q16 42 13 50Q24 52 30 60Q40 57 50 62Q60 57 70 60Q76 52 87 50Q84 42 96 32Q70 28 50 50Z" fill="#6b4426" stroke="#1f2d3d" stroke-width="3" stroke-linejoin="round"/><path d="M42 61L50 86L58 61Z" fill="#f6f2ea" stroke="#1f2d3d" stroke-width="3" stroke-linejoin="round"/><circle cx="50" cy="40" r="11" fill="#f6f2ea" stroke="#1f2d3d" stroke-width="3"/><path d="M52 40L63 45L54 52Z" fill="#f2b521" stroke="#1f2d3d" stroke-width="2.5" stroke-linejoin="round"/><circle cx="48" cy="38" r="2.3" fill="#1f2d3d"/></svg>`;
const TREX=`<svg viewBox="0 0 100 100" width="88%" height="88%"><path d="M22 34L27 12L44 26ZM78 34L73 12L56 26Z" fill="#e8862a" stroke="#1f2d3d" stroke-width="3" stroke-linejoin="round"/><ellipse cx="50" cy="55" rx="35" ry="31" fill="#e8862a" stroke="#1f2d3d" stroke-width="3"/><path d="M50 26v12M39 28l4 10M61 28l-4 10M16 50h11M17 61h9M84 50H73M83 61h-9" stroke="#1f2d3d" stroke-width="4" stroke-linecap="round"/><ellipse cx="50" cy="69" rx="17" ry="12" fill="#ffffff" stroke="#1f2d3d" stroke-width="3"/><ellipse cx="37" cy="51" rx="4.5" ry="5.5" fill="#cde05a" stroke="#1f2d3d" stroke-width="2.5"/><ellipse cx="63" cy="51" rx="4.5" ry="5.5" fill="#cde05a" stroke="#1f2d3d" stroke-width="2.5"/><path d="M44 61h12l-6 6Z" fill="#f08a9a" stroke="#1f2d3d" stroke-width="2" stroke-linejoin="round"/></svg>`;
async function dinoDice(p){
  ui(p,'roll',{dice:[],label:'Tira el dau de les feres!'});setMe(p);camOn(p);
  const faces=['ptero','trex','ptero','trex','ptero','trex'];
  const img=s=>'data:image/svg+xml,'+encodeURIComponent(s.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ').replace(/width="88%" height="88%"/,'width="256" height="256"'));
  return faces[await specialDie(p,faces.map(f=>f==='ptero'?{color:'#5fb8f5',img:img(PTERO),txt:'+7'}:{color:'#3fa35a',img:img(TREX),txt:'−7'}),f=>faces[f]==='ptero'?'Àliga!':'Tigre!')];
}

/* ================= COMUNICACIÓ ================= */
function send(p,m){if(p.bot)return;if(m&&m.t==='ui')p.lastUI=m;if(p.conn&&p.conn.open)try{p.conn.send(m)}catch(e){}}
function ui(p,mode,data){p._mode=mode;send(p,Object.assign({t:'ui',mode},data||{}))}
function uiAll(mode,data,except){G.players.forEach(p=>{if(p!==except)ui(p,mode,data)})}
function waitAct(p,a,auto,ms){
  return new Promise(res=>{
    const key=p.id+':'+a;let done=false;
    const fin=v=>{if(done)return;done=true;waiters.delete(key);clearTimeout(tm);res(v)};
    waiters.set(key,fin);
    const t=((p.bot||!p.online)&&a!=='press')?900+Math.random()*900:(ms||45000);
    const tm=setTimeout(()=>fin(typeof auto==='function'?auto():auto),t);
  });
}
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
/* enmig de la partida: només la fila de cares amb els daus que guanya cadascú (3,5 s, o fins que algú toca el mòbil) */
async function podiumRow(ranked){
  const D=p=>(p.dice||[6]).map(n=>`<i>${n}</i>`).join('');
  center(`<div class="prow">${ranked.map((p,i)=>`<div class="pr" style="animation-delay:${i*.08}s"><b>${i+1}</b>${headCirc(p,'hc')}<span>${esc(p.name)}</span><small>${esc(p.mgLabel||'')}</small><em>${D(p)}</em></div>`).join('')}</div>`);
  Sfx.jingle('classificacio');
  const hum=ranked.filter(p=>!p.bot);hum.forEach(p=>ui(p,'watch',{msg:'Mira la tele',skip:1}));
  await Promise.race([sleep(3500),...hum.map(p=>waitAct(p,'skip',null,3600))]);
  hum.forEach(p=>{const f=waiters.get(p.id+':skip');if(f)f(null);ui(p,'watch',{msg:'Mira la tele!'})});center('');
}
async function podium(ranked){
  Sfx.jingle('classificacio');$('#hMsg').style.visibility='hidden';await MG3D.podium(ranked);$('#hMsg').style.visibility='';
}

/* ================= MOVIMENT ================= */
const seenZone=new Set([0]);
async function stepTo(p,np){
  Sfx.play('hop');
  await Board3D.hop(p,np);
}
const GATES=GATE_AT.map((g,k)=>({g,k,need:5,open:false}));
const gateBefore=np=>GATES.find(G=>!G.open&&G.g===np);
/* avança sense creuar cap barrera tancada */
/* els salts (trampolí, limo...) tampoc poden saltar-se la liana: s'aturen just abans */
function capFwd(pos,n){let t=pos;for(let i=0;i<n&&t<LAST;i++){if(gateBefore(t+1)||(LAYOUT[t+1]==='L'&&LAYOUT[pos]!=='L'))break;t++}return t}
async function zoneCheck(p){
  const z=ZONE_OF[p.pos];
  if(!seenZone.has(z)){seenZone.add(z);Sfx.play('zone');await banner(ZONES[z].name,p.name+' és el primer a arribar-hi',ZONES[z].color,1800)}
}
async function moveBy(p,steps){
  setMe(p);camOn(p);await sleep(250);
  const target=steps>0?capFwd(p.pos,steps):Math.max(0,p.pos+steps);
  while(p.pos!==target)await stepTo(p,p.pos+(target>p.pos?1:-1));
  drawRank(p);await zoneCheck(p);
}
async function flyTo(p,target,h){Sfx.play('whoosh');await Board3D.fly(p,target,h||22,1300);drawRank(p);await zoneCheck(p)}
/* moviment amb daus: les barreres aturen i la liana s'activa en passar-hi */
async function advance(p,steps,rank){
  let left=Math.min(steps,LAST-p.pos);
  setMe(p);camOn(p);await sleep(250);
  if(LAYOUT[p.pos]==='L')left=await liana(p,left); /* l'han fet tornar just a la liana: l'ha de tornar a fer */
  while(left>0&&p.pos<LAST){
    const gt=gateBefore(p.pos+1);
    if(gt){left=await gateEvent(p,gt,left);if(left<0){drawRank(p);return 'blocked'}continue}
    await stepTo(p,p.pos+1);left--;
    if(LAYOUT[p.pos]==='L'){left=await liana(p,left)}
  }
  drawRank(p);await zoneCheck(p);
}
/* camí estret vora el precipici: un mini ogre amb un canó et repta a pedra, paper o tisores; si perds, et dispara i caus dins el volcà */
const HANDS=['🪨','📄','✂️'],HNAMES=['Pedra','Paper','Tisores'];
async function gateEvent(p,gt,left){
  if(LAYOUT[gt.g]==='Q')return wallEvent(p,gt,left);
  await stepTo(p,gt.g);drawRank(p);
  Sfx.play('rumble');Board3D.cannonCam(p);
  await banner('L\'ogre del canó!','Guanya\'l a pedra, paper o tisores... o et dispararà al volcà!','#6a3a28',1600);
  for(let first=true;;first=false){
    say(first?p.name+', tria al mòbil!':'Empat! Una altra!','Pedra, paper o tisores contra el mini ogre');
    ui(p,'pick',{title:first?'Guanya el mini ogre!':'Empat! Torna a triar',opts:HANDS.map((h,i)=>({id:String(i),name:h+' '+HNAMES[i]}))});
    const v=+await waitAct(p,'pick',()=>rnd(3)-1,12000),o=rnd(3)-1,r=(v-o+3)%3; /* 0 empat · 1 guanya · 2 perd */
    ui(p,'watch',{msg:'Mira la tele!'});
    const hand=(h,cls,col,nm,mv)=>`<div class="hnd ${cls}"><span style="background:${col}">${h}</span>${mv?`<em>${mv}</em>`:''}<b class="ttl">${esc(nm)}</b></div>`;
    center(`<div class="rps">${hand('✊','sh',p.color,p.name)}${hand('✊','sh r','#6f9a44','Mini ogre')}</div>`,true);Sfx.play('tick');await sleep(750);
    center(`<div class="rps">${hand(HANDS[v],r===1?'won':r===2?'lost':'',p.color,p.name,HNAMES[v])}${hand(HANDS[o],'r '+(r===2?'won':r===1?'lost':''),'#6f9a44','Mini ogre',HNAMES[o])}</div>`,true);Sfx.play(r===1?'good':r===2?'bad':'tick');await sleep(r?1300:850);center('');
    if(!r)continue;
    if(r===1){quip('good');say('L\'has guanyat!',left>1?p.name+' passa i avança les '+(left-1)+' que li quedaven':p.name+' passa');await Board3D.cannonSulk(p);return Math.max(0,left-1)}
    break;
  }
  say('FOC!',p.name+' surt disparat cap al volcà!');
  quip('bad');p.inV={from:gt.g,step:0};if(p.st)p.st.vol++;await Board3D.ledgeFall(p);pose(p,'sit');Sfx.play('splash');drawRank(p);
  await banner('Dins el volcà!','Als propers torns, avança per les 9 caselles de dins per sortir','#2e2424',2000);
  return -1;
}
/* l'ogre del congost: cal treure el número del cartell; si falles, l'ogre persegueix tothom del tram fins a baix i el número baixa */
const WALL_FROM=LAYOUT.indexOf('X')+1;
async function wallEvent(p,gt,left){
  await stepTo(p,gt.g);drawRank(p);Sfx.play('rumble');
  await banner('L\'ogre del congost!','Treu un '+gt.need+' o més per passar. Si falles... l\'ogre et perseguirà!','#3f5a24',2000);
  const v=await rollDice(p,[6],p.name+': treu un '+gt.need+' o més!','Si no, l\'ogre et persegueix muntanya avall');
  if(v>=gt.need){Sfx.play('fanfare');quip('good');say(p.name+' s\'encara a l\'ogre!','Cops de puny i... puntada voladora!');await Board3D.wallBreak(p);gt.open=true;pose(p,'win'); /* l'ogre, derrotat, se'n va al seu tron: el pas queda obert per a tothom */await banner('L\'ogre, derrotat!','Se\'n va trist al seu tron: el pas queda obert per a tothom','#6f9a44',1800);return Math.max(0,left-1)}
  const victims=G.players.filter(q=>!q.inV&&q.pos>=WALL_FROM&&q.pos<=gt.g);
  say('L\'ogre s\'enfada!',victims.length>1?'Persegueix tothom qui és al camí!':'Corre muntanya avall!');Sfx.play('crash');quip('bad');
  await Board3D.wallBoulder(victims,WALL_FROM);victims.forEach(q=>pose(q,'sit',3200));
  gt.need=Math.max(2,gt.need-1);Board3D.wallNum(gt.need);drawRank(p);
  await banner('Ara només cal un '+gt.need+'!','L\'ogre es cansa una mica cada cop que algú falla','#6f9a44',1900);
  return -1;
}
async function liana(p,left){
  say(p.name+' s\'agafa a la liana!','Treu 3 o més per sortir propulsat');
  await sleep(700);
  const v=await rollDice(p,[6],p.name+': salta amb la liana!','Menys de 3: caus al forat i perds la resta · 3 o més: dau + el que et quedava');
  if(v<3){
    say('Ai! '+p.name+' rellisca...',left?'Cau al forat i perd les '+left+' caselles que li quedaven':'Cau al forat');
    Sfx.play('whoosh');setTimeout(()=>Sfx.play('crash'),2600);setTimeout(()=>quip('bad'),2800);await Board3D.lianaSwing(p,false,capFwd(p.pos,1));pose(p,'sit');drawRank(p);return 0; /* caure té càstig: es perden els passos que quedaven */
  }
  /* la liana el llança el que diu el dau; després camina, una a una, les caselles que li quedaven */
  const target=capFwd(p.pos,v);
  say('La liana el propulsa '+(target-p.pos)+' caselles!',left?'Després camina les '+left+' que li quedaven':'');
  Sfx.play('whoosh');quip('good');await Board3D.lianaSwing(p,true,target);pose(p,'win');drawRank(p);await zoneCheck(p);return left;
}
async function flySwap(a,b){
  Sfx.play('swap');
  await Board3D.swap(a,b);
  drawRank(a);
}
function chestSVG(){
  return `<svg class="chest" viewBox="0 0 260 230"><g class="rays">${[0,1,2,3,4,5,6,7].map(i=>`<path d="M130 120 L${130+Math.cos(i*Math.PI/4)*160} ${120+Math.sin(i*Math.PI/4)*160} L${130+Math.cos(i*Math.PI/4+0.2)*160} ${120+Math.sin(i*Math.PI/4+0.2)*160} Z" fill="#ffe066" opacity=".6"/>`).join('')}</g>
  <rect x="40" y="110" width="180" height="100" rx="12" fill="#a0612c" stroke="#1f2d3d" stroke-width="6"/><rect x="40" y="140" width="180" height="16" fill="#ffb400" stroke="#1f2d3d" stroke-width="4"/><rect x="116" y="130" width="28" height="36" rx="6" fill="#ffd166" stroke="#1f2d3d" stroke-width="4"/>
  <g class="lid"><path d="M36 112 Q36 56 130 56 Q224 56 224 112 Z" fill="#b8733a" stroke="#1f2d3d" stroke-width="6"/><rect x="118" y="56" width="24" height="56" fill="#ffb400" stroke="#1f2d3d" stroke-width="4"/></g></svg>`;
}
const CHESTS=[
  {t:'Vent de cua! Avances 4',f:async p=>moveBy(p,Math.min(4,LAST-1-p.pos))},
  {t:'Una onada t\'arrossega: retrocedeixes 4',f:async p=>{if(!p.pos)return say('Quina sort!','Ja ets a la sortida: no pots recular');await moveBy(p,-Math.min(4,p.pos))}},
  {t:'Tornes a tirar!',f:async(p,rank)=>{const s=await throwDice(p,diceFor(rank),p.name+', torna a tirar!');await advance(p,s,rank);await arrived(p)}},
  {t:'El que va primer retrocedeix 3',f:async p=>{const lead=[...G.players].filter(x=>x!==p&&x.pos<LAST&&!x.inV).sort((a,b)=>b.pos-a.pos)[0];if(lead&&lead.pos>0){say(lead.name+' retrocedeix 3!');await moveBy(lead,-Math.min(3,lead.pos))}else say('Ningú per davant','No recula ningú')}},
  {t:'Tothom menys tu retrocedeix 2',f:async p=>{let n=0;for(const x of G.players)if(x!==p&&x.pos<LAST&&x.pos>0&&!x.inV){n++;say(x.name+' recula 2');await moveBy(x,-Math.min(2,x.pos))}if(!n)say('Ningú pot recular','Tots són a la sortida');setMe(p);camOn(p)}}
];
let FORCE=new URLSearchParams(location.search).get('force');
async function resolve(p,rank){const b=p.pos;await resolveTile(p,rank);if(p.st&&!p.inV){const d=p.pos-b;if(d>0)p.st.fwd+=d;else p.st.back-=d}}
async function resolveTile(p,rank){
  let t=LAYOUT[p.pos];if(FORCE){t=FORCE;FORCE=null}
  if(t!=='N'&&!p.inV){camOn(p,1.3);await sleep(500)} /* acostament curt a la casella especial */
  const PLUS={A:3,E:4,H:5},MINUS={R:3,J:4,M:5};
  if(PLUS[t]){const n=PLUS[t];say('Trampolí!',p.name+' rebota '+n+' caselles endavant');Sfx.play('good');await sleep(600);
    const to=capFwd(p.pos,Math.min(n,LAST-1-p.pos));Sfx.play('whoosh');await Board3D.trampoline(p,to,n);pose(p,'win');drawRank(p);await zoneCheck(p)}
  else if(MINUS[t]){const n=MINUS[t];say('Compte, un goril·la!',p.name+' rep una puntada: '+n+' enrere');Sfx.play('rumble');
    quip('bad');await Board3D.gorilla(p,Math.max(0,p.pos-n));pose(p,'sit');Sfx.play('bad');drawRank(p)}
  else if(t==='Z'){say('Limusina!',p.name+' puja al cotxe: 10 caselles endavant');Sfx.play('fanfare');await sleep(500);
    const to=capFwd(p.pos,10);quip('good');await Board3D.limo(p,to);pose(p,'win');drawRank(p);await zoneCheck(p)}
  else if(t==='W'){say('L\'arc de Sant Martí!','El follet del calder d\'or envia '+p.name+' 10 caselles enrere');Sfx.play('rumble');await sleep(400);
    quip('bad');await Board3D.slide(p,Math.max(0,p.pos-10));pose(p,'sit');Sfx.play('bad');drawRank(p)}
  else if(t==='P'){
    const on=G.players.filter(x=>!x.inV&&LAYOUT[x.pos]==='P');
    if(on.length>=2){say('El pont es trenca!',on.map(x=>x.name).join(', ')+' cauen al riu');Sfx.play('crash');
      const first=LAYOUT.indexOf('P');await Board3D.bridgeBreak(on,Math.max(0,first-3));Sfx.play('splash');drawRank(p)}
    else{say('Pont penjant...','Si algú més hi cau mentre hi ets, el pont es trencarà!');Sfx.play('ready');await sleep(1800)}
  }
  else if(t==='I'){
    const others=G.players.filter(x=>x!==p&&x.pos<LAST&&!x.inV);if(!others.length)return;
    const o=await faceDice(p,others);
    say('Un OVNI!',p.name+' i '+o.name+' són abduïts i canvien de lloc');Sfx.play('whoosh');
    const before=p.pos;await Board3D.ufoSwap(p,o);
    /* qui guanya amb el canvi cau de peu i content; qui hi perd, de cul */
    const [up,down]=p.pos>before?[p,o]:[o,p];pose(up,'win',3200);pose(down,'sit',3200);drawRank(p);
  }
  else if(t==='D'){
    const others=G.players.filter(x=>x!==p);if(!others.length)return;
    say(p.name+' repta a duel!','Tria al mòbil el teu rival');
    ui(p,'pick',{title:'Contra qui fas el duel?',opts:others.map(c=>({id:c.id,name:c.name}))});
    const v=await waitAct(p,'pick',()=>pickR(others).id);ui(p,'watch',{msg:'Mira la tele!'});
    const o=others.find(c=>c.id===v)||others[0];
    center(`<div class="vs" style="animation:banIn .5s">${figOf(p)}<b>VS</b>${figOf(o)}</div>`);await sleep(2000);
    /* tria un minijoc 1 contra 1 entre 3 opcions */
    let pool=Minigames.GAMES.filter(x=>['atura','cegues','salta','trilero','drac','rails','punys','tren'].includes(x.id)) /* curts i d'un contra un */;const opts=pool.sort(()=>Math.random()-.5).slice(0,3);
    center(`<div class="toy" style="padding:24px 30px;text-align:center;pointer-events:auto"><div class="ttl" style="font-size:42px">${esc(p.name)} tria el duel!</div><div style="font-weight:800;margin:6px 0 16px">Si ${esc(p.name)} guanya: +5 per a ell i −5 per a ${esc(o.name)}</div>${gameCards(opts)}</div>`);
    ui(p,'pick',{title:'Tria el minijoc del duel',opts:opts.map(x=>({id:x.id,name:(x.icon||'')+' '+x.name}))});
    const mv=await waitAct(p,'pick',()=>opts[0].id,25000);ui(p,'watch',{msg:'Mira la tele!'});center('');
    Sfx.music(false);
    const res=await Minigames.play([p,o],{ui,sfx:n=>Sfx.play(n),duel:true},(opts.find(x=>x.id===mv)||opts[0]).id);
    Sfx.music(true);
    if(res[0].st)res[0].st.duel++;
    if(res[0]===p){await banner(p.name+' guanya el duel!','+5 per a '+p.name+' · −5 per a '+o.name,'#2ec4b6',1800);quip('good');
      if(p.pos<LAST)await moveBy(p,Math.min(5,LAST-1-p.pos));if(o.pos>0&&o.pos<LAST&&!o.inV)await moveBy(o,-Math.min(5,o.pos))}
    else{quip('bad');await banner(o.name+' aguanta!','El duel no té premi: ningú es mou','#8a99a8',1800)}
  }
  else if(t==='O'){
    say(p.name+' agafa la taula de surf!','Treu 4 o més per pujar a l\'onada');await sleep(600);
    const v=await rollDice(p,[6],p.name+': surf!','4 o més: l\'onada et porta 4 caselles endavant');
    if(v>=4){Sfx.play('splash');say('Quina onada!',p.name+' avança surfejant');await flyTo(p,capFwd(p.pos,4),10)}
    else{say('L\'onada no arriba...','Et quedes on ets');await sleep(1200)}
  }
  else if(t==='B'){
    say(p.name+' puja a la barca!','Els ràpids són traïdors...');await sleep(600);
    const v=await rollDice(p,[6],p.name+': navega pel riu!','1-2: el corrent t\'arrossega 5 enrere · 3-6: avances el que treguis');
    if(v<=2){Sfx.play('splash');say('El corrent t\'arrossega!','5 caselles enrere');await flyTo(p,Math.max(0,p.pos-5),8);pose(p,'sad')}
    else{say('Bona remada!',p.name+' avança '+v);await flyTo(p,capFwd(p.pos,v),8);pose(p,'win')}
  }
  else if(t==='V'){
    say(p.name+' puja a la vagoneta!','Tria un túnel al mòbil: un et porta 3 endavant, l\'altre 3 enrere');
    ui(p,'pick',{title:'Quin túnel tries?',opts:[{id:'e',name:'Túnel esquerre'},{id:'d',name:'Túnel dret'}]});
    const ch=await waitAct(p,'pick',()=>Math.random()<.5?'e':'d');ui(p,'watch',{msg:'Mira la tele!'});
    const good=Math.random()<.5?'e':'d';
    await banner(ch==='e'?'Túnel esquerre':'Túnel dret','Avall que fa baixada!','#6b7a85',1400);
    if(ch===good){Sfx.play('good');say('Túnel bo!',p.name+' avança 3');await flyTo(p,capFwd(p.pos,3),12);pose(p,'win')}
    else{Sfx.play('bad');say('Carreró sense sortida!',p.name+' torna 3 enrere');await flyTo(p,Math.max(0,p.pos-3),12);pose(p,'sad')}
  }
  else if(t==='G'){
    say('Guèiser de lava!','Treu 4 o més per sortir disparat endavant');await sleep(600);
    const v=await rollDice(p,[6],p.name+': el guèiser rugeix!','1-3: et llança 4 enrere · 4-6: 3 endavant');
    Sfx.play('rumble');await Board3D.geyser(p);
    if(v>=4){say('Cap amunt!',p.name+' surt disparat 3 endavant');await flyTo(p,capFwd(p.pos,3),40);pose(p,'win')}
    else{say('Massa calent!',p.name+' surt disparat 4 enrere');await flyTo(p,Math.max(0,p.pos-4),40);pose(p,'sit')}
  }
  else if(t==='K'){
    Sfx.play('rumble');
    await banner('Casella del volcà!','El canó et dispara dins el volcà: 9 caselles per sortir','#2e2424',2000);
    p.inV={from:p.pos,step:0};
    Sfx.play('crash');await Board3D.toVolcano(p);Sfx.play('splash');
    say(p.name+' és dins el volcà!','Als propers torns, avança per les 9 caselles de dins per sortir');drawRank(p);await sleep(1800);
  }
  else if(t==='T'){
    say('Casella de les feres!','Àliga: 7 endavant · Tigre: 7 enrere');await sleep(800);
    const kind=await dinoDice(p);
    if(kind==='ptero'){Sfx.play('whoosh');quip('good');say('Una àliga s\'emporta '+p.name+'!','7 caselles endavant');await Board3D.eagle(p,capFwd(p.pos,7));pose(p,'win');drawRank(p);await zoneCheck(p)}
    else{Sfx.play('rumble');quip('bad');say('GRRRR! Un tigre de Bengala!',p.name+' fuig 7 caselles enrere');await Board3D.tiger(p,Math.max(0,p.pos-7));pose(p,'sad');drawRank(p)}
  }
  else if(t==='Y'){
    if(LAYOUT[p.pos]!=='Y'||G.players.some(x=>x!==p&&x.burn)){say('Bruixa!','La foguera ja està ocupada: avui t\'escapes');await sleep(1800);return}
    say('Bruixa!','Els vilatans de Samba vénen a buscar '+p.name+'...');Sfx.play('rumble');quip('bad');await sleep(900);
    await Board3D.witchHunt(p);p.burn=G.round+1;Sfx.play('bad');
    await banner(p.name+' a la foguera!','Jugarà el minijoc, però no podrà tirar a la propera ronda','#5b2a86',2600);
  }
  else if(t==='C'){
    say('Cofre sorpresa!',p.name+' l\'obre...');
    await Board3D.chest(p);
    const ch=pickR(CHESTS);
    center(`<div class="card2" style="animation:banIn .4s">${esc(ch.t)}</div>`);
    await sleep(2000);center('');await Board3D.chestEnd();
    await ch.f(p,rank);
  }
}

/* ================= PRESENTACIÓ ================= */
async function intro(){
  $('#hMsg').style.visibility='hidden';
  overview();
  const auto=new URLSearchParams(location.search).get('auto');
  const ready=new Set();
  center(`<div class="card2" style="pointer-events:auto;max-width:900px;font-size:20px;text-align:left;font-family:Nunito,sans-serif;font-weight:800">
    <div style="font:400 52px 'Lilita One';text-align:center;color:#ff5a5f">SambaParty</div>
    <div style="display:flex;justify-content:center;gap:10px;margin:6px 0 10px;flex-wrap:wrap">${G.players.map(p=>`<div style="text-align:center"><div id="rf-${p.id}" style="height:150px;opacity:.45;transition:opacity .3s,transform .3s">${figOf(p).replace('class="fig"','class="fig" style="height:150px;width:auto"')}</div><div id="rs-${p.id}" style="font:400 17px 'Lilita One';color:#8a99a8">esperant...</div></div>`).join('')}</div>
    <div style="display:grid;gap:8px">
      <div>🎮 Cada ronda hi ha una prova al mòbil: com millor quedes, millors daus.</div>
      <div>✊ Al camí estret, guanya el mini ogre a pedra, paper o tisores... o et dispararà dins el volcà.</div>
      <div>🏰 Arriba al cim i tira un dau: amb un 6 guanyes. Si no, cada ronda ho tornes a provar (6 o més).</div>
    </div>
    <div style="text-align:center;margin-top:16px"><div id="rdy" style="font:400 22px 'Lilita One';color:#1f2d3d;margin-bottom:8px">Premeu "Estic llest!" al mòbil</div><button id="goStart" disabled style="min-height:64px;font-size:26px;padding:0 48px;opacity:.5">Començar!</button><div><a id="goAny" href="#" style="font-size:14px;color:#8a99a8">començar sense esperar</a></div></div>
  </div>`);
  let go;const started=new Promise(r=>go=r);
  const upd=()=>{if(!$('#rdy'))return;const n=G.players.length-ready.size;$('#rdy').textContent=n?`Esperant ${n} jugador${n>1?'s':''}...`:'Tothom a punt!';
    if(!n){const b=$('#goStart');b.disabled=false;b.style.opacity=1;if(auto==='1')setTimeout(go,800)}};
  G.players.forEach(p=>{ui(p,'ready',{name:p.name});waitAct(p,'ready',true,36e5).then(()=>{if(ready.has(p))return;ready.add(p);Sfx.play('ready');const f=$('#rf-'+p.id),t=$('#rs-'+p.id);if(f){f.style.opacity=1;f.style.transform='translateY(-8px)'}if(t){t.textContent='LLEST ✓';t.style.color='#2ec4b6'}ui(p,'watch',{msg:'Llest! Mira la tele'});upd()})});
  upd();
  $('#goStart').onclick=()=>{if(!$('#goStart').disabled)go()};
  $('#goAny').onclick=e=>{e.preventDefault();go()};
  window.hostMode&&hostMode('ready'); /* l'amfitrió comença des del mòbil */
  await started;window.hostMode&&hostMode('none');
  waiters.forEach((f,k)=>{if(k.endsWith(':ready'))f(true)});
  Sfx.play('fanfare');uiAll('watch',{msg:'Comença SambaParty!'});
  center('');$('#hMsg').style.visibility='';
}

/* ================= RONDA ================= */
async function topRoll(p,dice){
  const s=await throwDice(p,dice,p.name+' al cim: treu '+NEED+' o més!','Prem el botó del mòbil',NEED);
  if(s>=NEED){G.winner=p;return}
  say(s?'Uf! Només '+s:'Res de res!',p.name+' es queda al cim i ho tornarà a provar a la propera ronda');await sleep(1800);
}
/* arribar al cim: de seguida, una tirada d'un sol dau */
async function arrived(p){
  if(p.pos!==LAST||G.winner)return false;
  Sfx.play('zone');await Board3D.summit(p);await banner('Al cim!',p.name+' tira un dau ara mateix: amb un '+NEED+', guanya!','#ff5a5f',2000);
  await topRoll(p,[6]);return true;
}
async function turn(p,rank){
  drawRank(p);setMe(p);if(window.Board3D&&Board3D.ready&&!p.inV)Board3D.glideTo(p);else camOn(p);
  await sleep(1300);
  /* bruixa: si encara és a la foguera, aquesta ronda no tira; després l'alliberen */
  if(p.burn){const still=LAYOUT[p.pos]==='Y';const due=p.burn<=G.round;
    if(!still){p.burn=null;await Board3D.witchFree(p,true)}
    else if(due){p.burn=null;say(p.name+' és lligat a la foguera','Aquesta ronda no pot tirar');Sfx.play('bad');await sleep(2200);
      say('Els vilatans l\'alliberen','A la propera ronda ja podrà tirar');await Board3D.witchFree(p);await sleep(800);return}}
  const dice=diceFor(rank);
  if(p.inV){
    Board3D.focusVolcano();
    const s=await throwDice(p,dice,p.name+' és dins el volcà!','Cal arribar a la sortida (9)');
    Board3D.focusVolcano();
    const total=p.inV.step+s;
    await Board3D.vHop(p,Math.min(8,total));
    if(total>=9){
      const left=total-9;
      await banner('Surts del volcà!',left?'Et queden '+left+' caselles per avançar':'Tornes a la casella on eres','#ff5a1f',1800);
      Sfx.play('whoosh');await Board3D.fromVolcano(p);drawRank(p);
      if(left>0&&await advance(p,left,rank)!=='blocked'&&!await arrived(p))await resolve(p,rank)
    }else{say('Encara dins el volcà','Casella '+(total+1)+' de 9');drawRank(p);await sleep(1400)}
    return;
  }
  if(p.pos===LAST){
    await topRoll(p,dice);return;
  }
  const s=await throwDice(p,dice);
  if(!s){say(p.name+' no es mou','Tirada anul·lada');await sleep(1200);return}
  if(s===1||(dice.length===1&&s<=1)){quip('bad');pose(p,'sad',2200)}else if(s>=11||(dice.length===1&&s===6)){quip('good');pose(p,'win',2200)}
  say(p.name+' avança '+Math.min(s,LAST-p.pos),'');
  if(await advance(p,s,rank)==='blocked'){await sleep(500);return}
  if(await arrived(p))return;
  await sleep(300);
  await resolve(p,rank);
  await sleep(500);
}
async function loop(){
  while(!G.winner){
    G.round++;
    await Minigames.iris(true,'Ronda '+G.round);
    $('#hRound').textContent='Ronda '+G.round;
    overview();setMe(null);
    await Minigames.iris(false);
    await sleep(1200);
    $('#hMsg').style.visibility='hidden';
    const QS=new URLSearchParams(location.search),PRACT=QS.get('jocs')||QS.get('prova');
    const forcedMg=PRACT&&(QS.get('mg')||QS.get('prova'))?(QS.get('mg')||QS.get('prova')):PRACT?Minigames.GAMES[(G.round-1+(+QS.get('des')||0))%Minigames.GAMES.length].id:QS.get('mg');
    if(PRACT){const gi=Minigames.GAMES.findIndex(g=>g.id===forcedMg);await banner('Prova '+(gi+1)+' de '+Minigames.GAMES.length,Minigames.GAMES[gi].name,'#7b61ff',1800)}
    /* a partir de la ronda 5, l'últim tria el minijoc entre 3 opcions */
    let pickMg=forcedMg;
    if(!PRACT&&!forcedMg&&G.round>=5){
      const low=Math.min(...G.players.map(p=>p.pos)),cands=G.players.filter(p=>p.pos===low),lp=pickR(cands);
      let pool=Minigames.GAMES.filter(o=>!G.played.has(o.id));if(pool.length<3)pool=[...Minigames.GAMES];
      const opts=[...pool].sort(()=>Math.random()-.5).slice(0,3);
      center(`<div class="toy" style="padding:24px 30px;text-align:center;pointer-events:auto"><div class="ttl" style="font-size:44px">${esc(lp.name)} tria el minijoc!</div><div style="font-weight:800;margin:6px 0 16px">Va últim, així que escull al mòbil</div>${gameCards(opts)}</div>`);
      setMe(lp);ui(lp,'pick',{title:'Tria el minijoc!',opts:opts.map(o=>({id:o.id,name:(o.icon||'')+' '+o.name}))});
      const v=await waitAct(lp,'pick',()=>opts[0].id,25000);ui(lp,'watch',{msg:'Mira la tele!'});
      pickMg=(opts.find(o=>o.id===v)||opts[0]).id;Sfx.play('ready');
      center(`<div class="ban" style="background:#ffc93c">${esc((opts.find(o=>o.id===pickMg)||opts[0]).name)}!</div>`);await sleep(1600);center('');setMe(null);
    }
    Sfx.music(false); /* la cançó només sona a l'illa */
    const ranked=await Minigames.play(G.players,{ui,sfx:n=>Sfx.play(n),practice:!!PRACT,played:G.played},pickMg);
    Sfx.music(true);
    if(PRACT){$('#hMsg').style.visibility='';ranked.forEach((p,i)=>{p.dice=diceFor(i)});ranked.forEach((p,i)=>ui(p,'watch',{msg:(i+1)+'è lloc · ve la següent prova!'}));await podiumRow(ranked);continue}
    $('#hMsg').style.visibility='';
    ranked.forEach((p,i)=>p.dice=diceFor(i));if(ranked[0].st)ranked[0].st.wins++;if(ranked.length>1&&ranked[ranked.length-1].st)ranked[ranked.length-1].st.last++;
    G.players.filter(p=>!ranked.includes(p)).forEach(p=>p.dice=[6]);
    drawRank(null);
    ranked.forEach((p,i)=>ui(p,'watch',{msg:(i+1)+'è lloc! Mira la tele'}));
    await podiumRow(ranked);
    /* al tauler: qui ha guanyat la prova ho celebra, l'últim està trist */
    pose(ranked[0],'win',7000);if(ranked.length>1)pose(ranked[ranked.length-1],'sad',7000);
    for(let i=0;i<ranked.length&&!G.winner;i++){
      $('#hZone').textContent=ZONES[ZONE_OF[ranked[i].pos]].icon+' '+ZONES[ZONE_OF[ranked[i].pos]].name;
      $('#hZone').style.background=ZONES[ZONE_OF[ranked[i].pos]].color;
      uiAll('watch',{msg:'Torn de '+ranked[i].name},ranked[i]);
      try{await turn(ranked[i],i)}catch(e){/* una animació que falla no pot aturar la festa */console.error(e);center('');try{await Board3D.cine(0)}catch(_){}Board3D.place();overview()}
    }
    G.hist.push(G.players.map(p=>p.pos));
  }
  const w=G.winner;
  /* al cim hi ha el castell: qui guanya tria a qui rescata */
  say(w.name+' arriba al castell!','Tria al mòbil: rescates la princesa o el príncep?');
  ui(w,'pick',{title:'A qui rescates?',opts:[{id:'princesa',name:'👸 La princesa'},{id:'princep',name:'🤴 El príncep'}]});
  const rk=await waitAct(w,'pick',()=>Math.random()<.5?'princesa':'princep',25000);ui(w,'watch',{msg:'Mira la tele!'});
  say(w.name+' rescata '+(rk==='princep'?'el príncep':'la princesa')+'!','Cops a la porta i...');
  await Board3D.rescue(w,rk);
  Sfx.track('victoria');Sfx.play('win');pose(w,'win',0);G.players.filter(q=>q!==w).forEach(q=>pose(q,'sad',0));Board3D.victory(w);setTimeout(()=>Sfx.play('fanfare'),1200);
  say(w.name+' guanya SambaParty!','Enhorabona!');
  await sleep(4500);
  center(`<div style="display:grid;justify-items:center"><div class="ban" style="background:#ffb400">${esc(w.name)} guanya!</div><div style="height:380px;margin-top:10px" class="jump">${figOf(w,'win').replace('class="fig"','class="fig" style="height:380px;width:auto"')}</div></div>`);
  confetti();
  uiAll('end',{winner:w.name});
  await sleep(7000);await progressChart();
  /* final: tornar a jugar a la mateixa sala o tornar al menú */
  /* el gràfic es queda a la pantalla; a sota, tornar a jugar o al menú (també des del mòbil de l'amfitrió) */
  const pcv=$('#pc');const row=document.createElement('div');row.style.cssText='display:flex;gap:16px;justify-content:center;margin-top:14px;pointer-events:auto';
  row.innerHTML=`<button id="goAgain" class="toy" style="font:400 28px 'Lilita One',sans-serif;padding:12px 30px;border-radius:20px;border:0;background:#2ec4b6;color:#fff;cursor:pointer">🔄 Tornar a jugar</button><button id="goMenu" class="toy" style="font:400 24px 'Lilita One',sans-serif;padding:12px 26px;border-radius:20px;border:0;background:#1f2d3d;color:#fff;cursor:pointer">🏠 Tornar al menú principal</button>`;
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
let quipT=0;const QAUD={};['bad1','bad2','bad3','bad4','good1','good2','good3'].forEach(k=>{const a=new Audio('audio/'+k+'.mp3?v=2');a.preload='auto';QAUD[k]=a});
function quip(kind){
  if(Date.now()-quipT<1800)return;quipT=Date.now();
  const L=QUIPS[kind],i=Math.floor(Math.random()*L.length),t=L[i];
  let el=$('#quip');if(!el){el=document.createElement('div');el.id='quip';el.className='hud';board().appendChild(el)}
  el.innerHTML=`<div class="qfig">${presenterSVG()}</div><div class="qb toy">${esc(t)}</div>`;el.classList.remove('on');void el.offsetWidth;el.classList.add('on');
  try{const a=QAUD[kind+(i+1)];if(a){a.currentTime=0;a.volume=1;Sfx.duck&&Sfx.duck(true);a.onended=()=>Sfx.duck&&Sfx.duck(false);a.play().catch(()=>{})}}catch(e){}
  setTimeout(()=>el.classList.remove('on'),2800);
}
/* intro del presentador amb la seva veu i un vol per l'illa; es pot saltar */
async function presenterIntro(){
  {const th=document.getElementById('tapHint');if(th)th.remove()} /* l'avís de la sala, a la partida ja sobra */
  Sfx.track(null); /* calla la música del menú: ara parla el presentador */
  /* guió: [segon de l'àudio, text (amb + s'afegeix a la frase), imatge]. Els temps són els de audio/gala.mp3, mesurats */
  const B=Board3D,TALL=13.6,GUIO=[
    [0,'Benvinguts a…',()=>{B.showDins('pilot');B.showTalk(1)}],
    [.75,'+ SAMBAPARTY!',()=>Sfx.play('teló')],
    [2.25,'Sóc el vostre amfitrió!',()=>B.showDins('amfi')],
    [3.5,'Us espera una illa plena de sorpreses.',()=>{B.showFora('illa',2600);Sfx.play('whoosh')}],
    [6.0,'Cada ronda, un minijoc.',()=>{vid.play().catch(()=>{});vid.classList.add('on');B.showDins('pantalla')}], /* els minijocs, a pantalla completa */
    [7.75,'Com millor quedeu,',()=>{}],
    [8.65,'+ millors daus.',()=>{vid.classList.remove('on');B.showDins('podi');Sfx.play('roll')}],
    [9.75,'El primer que arribi al cim',()=>{B.showFora('cim',2950);Sfx.play('whoosh')}],
    [10.75,'+ i tregui un 6,',()=>{}],
    [11.8,'+ guanya!',()=>{B.showFesta();Sfx.play('teló')}],
    [12.7,'Us estimo!',()=>{salt=B.showSalt()}]];
  const ov=document.createElement('div');ov.id='pIntro';ov.className='hud';ov.style.pointerEvents='auto';
  ov.innerHTML=`<video src="jocs.mp4?v=2" muted playsinline preload="auto"></video><i class="fos"></i><div class="sub"></div><button id="skipIntro">Saltar</button>`;board().appendChild(ov);
  const fos=ov.querySelector('.fos'),vid=ov.querySelector('video'),sub=ov.querySelector('.sub'),negre=async(on,ms)=>{fos.style.transition=`opacity ${ms}ms`;fos.style.opacity=on?1:0;await sleep(ms)};
  $('#hMsg').style.visibility='hidden';const hud=['#hRank','#hRoundW','#hZoneW'].map(q=>$(q)).filter(Boolean);
  let done=false,res,salt=null;const fin=new Promise(r=>res=r);
  const au=new Audio('audio/gala.mp3');au.preload='auto';
  const end=()=>{if(done)return;done=true;try{au.pause()}catch(e){}ov.remove();$('#hMsg').style.visibility='';if(!salt){Board3D.showOff();overview();hud.forEach(e=>e.style.opacity=1)}res()}; /* amb el salt en marxa, el marcador torna quan acaba */
  $('#skipIntro').onclick=end;window.__skipIntro=end;
  await sleep(60);await document.fonts.load('60px "Lilita One"').catch(()=>{});if(done)return;
  B.showOn(vid);B.showFora('nom',4200);Sfx.play('whoosh');await negre(0,600);await sleep(2200);if(done)return; /* primer, l'avió per fora */
  /* tot segueix el rellotge de l'àudio; esperem que soni de veritat (a GitHub Pages triga a carregar) */
  let t0=null,live=false,li=0;
  au.addEventListener('playing',()=>{live=true;if(!t0)t0=performance.now()},{once:true});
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
/* gràfic final: com ha avançat cadascú ronda a ronda */
async function progressChart(){
  if(G.hist)G.hist.push(G.players.map(p=>p.pos)); /* posició final, amb el guanyador al cim */
  if(!G.hist||G.hist.length<2)return;
  const W=1000,H=520,P={l:70,r:120,t:70,b:50};
  center(`<div style="display:flex;gap:22px;align-items:flex-start;justify-content:center;max-width:96vw"><div class="toy" style="padding:16px;pointer-events:auto"><canvas id="pc" width="${W}" height="${H}" style="width:min(54vw,1000px);height:auto;display:block"></canvas></div><div id="bdg"></div></div>`,true);
  const g=$('#pc').getContext('2d'),R=G.hist.length-1,X=i=>P.l+(W-P.l-P.r)*i/R,Y=v=>H-P.b-(H-P.t-P.b)*v/LAST;
  const zc=['#ffe9b0','#c9efb2','#f6c7b0'];ZSTART.forEach((z,k)=>{const z2=ZSTART[k+1]??LAST;g.fillStyle=zc[k];g.fillRect(P.l,Y(z2),W-P.l-P.r,Y(z)-Y(z2))});
  g.fillStyle='#1f2d3d';g.font="400 34px 'Lilita One',sans-serif";g.textAlign='center';g.fillText('Com hem avançat',W/2,44);
  g.font='800 14px Nunito,sans-serif';for(let i=0;i<=R;i++){g.fillText(i?'R'+i:'Inici',X(i),H-P.b+24)}
  g.textAlign='right';[0,20,40,LAST].forEach(v=>g.fillText(v===LAST?'cim':v,P.l-10,Y(v)+5));
  const imgs=await Promise.all(G.players.map(p=>new Promise(r=>{const c=charOf(p);if(!c)return r(null);const im=new Image();im.onload=()=>r(im);im.onerror=()=>r(null);im.src=c.round})));
  const T0=performance.now(),DUR=2600;
  await new Promise(res=>{const f=now=>{const k=Math.max(0,Math.min(1,(now-T0)/DUR)),upto=k*R;
    G.players.forEach((p,j)=>{g.strokeStyle=p.color;g.lineWidth=6;g.lineJoin='round';g.beginPath();
      for(let i=0;i<=Math.floor(upto);i++){const y=Y(G.hist[i][j]+j*.15);i?g.lineTo(X(i),y):g.moveTo(X(i),y)}
      const i0=Math.floor(upto),fr=upto-i0;if(i0<R){g.lineTo(X(i0)+(X(i0+1)-X(i0))*fr,Y(G.hist[i0][j]+(G.hist[i0+1][j]-G.hist[i0][j])*fr))}g.stroke()});
    if(k<1)requestAnimationFrame(f);else res()};requestAnimationFrame(f)});
  G.players.forEach((p,j)=>{const y=Y(G.hist[R][j]),x=X(R)+28+((j%2)*44);if(imgs[j]){const r=imgs[j].naturalWidth/imgs[j].naturalHeight;g.drawImage(imgs[j],x-20*r,y-20,40*r,40)}g.fillStyle=p.color;g.beginPath();g.arc(X(R),y,7,0,7);g.fill()});
  /* i ara, les insígnies, una a una */
  const got=[...badges(G.players)],el=$('#bdg'),many=got.reduce((a,[,b])=>a+b.length,0)>5;el.classList.toggle('many',many);
  for(const [p,bs] of got)for(const b of bs){await sleep(650);Sfx.play('ready');
    el.insertAdjacentHTML('beforeend',`<div class="bdg toy"><span class="med" style="background:${b[5]}">${b[0]}</span>${headCirc(p,'hc')}<span><b>${esc(b[1])}</b><small>${esc(p.name)} · ${esc(b[2])}</small></span></div>`)}
}
/* insígnies de final de partida: cadascuna va a qui més la mereix i ningú marxa sense */
const BADGES=[
  ['🍀','La flor al cul','Els daus l\'estimen',p=>p.st.luck,2,'#2ec46a'],
  ['🐈‍⬛','Gafe oficial','Ni un dau a favor',p=>-p.st.luck,2,'#6b5a8e'],
  ['🏆','Crac dels minijocs','Qui més n\'ha guanyat',p=>p.st.wins,1,'#ffb400'],
  ['🌋','Client VIP del volcà','Hi té habitació pròpia',p=>p.st.vol,1,'#ff5a1f'],
  ['🦍','Sac de boxa del goril·la','Qui més ha volat enrere',p=>p.st.back,4,'#d62839'],
  ['🦘','As del trampolí','Qui més ha volat endavant',p=>p.st.fwd,4,'#2ec4b6'],
  ['⚔️','Duelista temut','Millor no reptar-lo',p=>p.st.duel,1,'#f77f00'],
  ['🎲','Mà de dobles','Dos iguals? Cada dia',p=>p.st.dob,2,'#7b61ff'],
  ['🐌','El fanalet vermell','Últim, però amb estil',p=>p.st.last,2,'#8a6a4a']
];
function badges(players){
  const got=new Map(players.map(p=>[p,[]]));
  for(const b of BADGES){const v=p=>b[3](p),mx=Math.max(...players.map(v));if(mx<b[4])continue;
    got.get(players.filter(p=>v(p)===mx).sort((a,c)=>got.get(a).length-got.get(c).length)[0]).push(b)}
  players.forEach(p=>{if(!got.get(p).length)got.get(p).push(['🤗','Ànima de la festa','Sense tu no seria el mateix',null,0,'#ff6fa5'])});
  return got;
}
function gameCards(opts){return `<div style="display:flex;gap:18px;justify-content:center">${opts.map(o=>`<div class="toy" style="width:190px;padding:0;overflow:hidden;text-align:center"><div style="height:130px;display:grid;place-items:center;background:${o.color};font-size:78px;border-bottom:4px solid #1f2d3d">${o.icon||'🎮'}</div><div style="font:400 24px 'Lilita One';padding:8px 6px">${esc(o.name)}</div></div>`).join('')}</div>`}
function confetti(){
  const B=board(),c=document.createElement('canvas');c.id='confetti';B.appendChild(c);
  const ctx=c.getContext('2d');const W=c.width=B.clientWidth,H=c.height=B.clientHeight;
  const cols=['#ff5a5f','#ffb400','#2ec4b6','#7b61ff','#fff','#3a86ff'];
  const P=Array.from({length:180},()=>({x:Math.random()*W,y:-Math.random()*H,v:2+Math.random()*4,w:6+Math.random()*8,a:Math.random()*6,c:pickR(cols)}));
  (function f(){ctx.clearRect(0,0,W,H);P.forEach(p=>{p.y+=p.v;p.a+=0.1;if(p.y>H)p.y=-20;ctx.save();ctx.translate(p.x+Math.sin(p.a)*10,p.y);ctx.rotate(p.a);ctx.fillStyle=p.c;ctx.fillRect(-p.w/2,-p.w/4,p.w,p.w/2);ctx.restore()});requestAnimationFrame(f)})();
}

/* ================= API ================= */
window.Game={
  _G:()=>G,
  async start(players){
    css();
    G={players,round:0,winner:null};
    const sp=Math.max(0,Math.min(LAST,parseInt(new URLSearchParams(location.search).get('pos')||'0',10)||0));
    players.forEach(p=>{p.pos=sp;p.dice=null;p.st={luck:0,wins:0,last:0,vol:0,back:0,fwd:0,duel:0,dob:0}});G.hist=[players.map(p=>p.pos)];G.played=new Set();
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
    const TI={};for(const k in TYPE)TI[k]={fill:TYPE[k].fill,side:TYPE[k].side,label:k==='N'?undefined:k==='S'?'GO':TYPE[k].txt};
    await Board3D.init($('#board'),players,LAYOUT,TI,ZSTART,[]);
    const PROVA=new URLSearchParams(location.search).get('prova'); /* enllaç de prova d'un joc: sense intro ni cinemàtiques */
    /* ?cine: per provar les cinemàtiques una a una. No arrenca la partida; __tile('A') fa caure el primer jugador en aquella casella */
    if(new URLSearchParams(location.search).has('cine')){window.__tile=(t,i)=>{const p=G.players[i||0];FORCE=t;return resolveTile(p,0)};window.__G=G;return}
    let pi=null;if(!PROVA){await intro();pi=await presenterIntro();}
    Sfx.start();
    if(!PROVA)await((pi&&pi.salt)||Board3D.startCine()); /* també si s'ha saltat la intro: el salt amb paracaigudes obre la partida */
    say('SambaParty','Que comenci la festa!');
    loop();
  },
  onAct,
  /* sala de proves: un sol minijoc, sense illa; en acabar, podi i es torna al quadre de jocs */
  async playTest(players,id){
    css();G=G||{players,round:1,winner:null};G.players=players;
    let el=$('#game');if(!el){el=document.createElement('section');el.id='game';document.body.appendChild(el)}
    el.style.display='';el.innerHTML='<div id="board" style="height:100vh"><div class="hud" id="hCenter"></div><div class="hud" id="hMsg" style="visibility:hidden"></div></div>';
    Sfx.start();Sfx.music(false);
    const ranked=await Minigames.play(players,{ui,sfx:n=>Sfx.play(n),practice:true},id);
    if(!ranked.every(p=>p.mgLabel==='—'))await podium(ranked); /* si s'ha sortit del joc, res de podi */
    players.forEach(p=>ui(p,'watch',{msg:'Tria un altre joc a la tele 🎮'}));
    el.style.display='none';el.innerHTML='';
  },
  /* l'amfitrió fa des del mòbil el que caldria clicar a la tele */
  hostCmd(cmd){
    const vis=q=>{const e=document.querySelector(q);return e&&!e.disabled&&e.offsetParent!==null?e:null};
    const list=cmd==='skip'?['#skipIntro','#mgSkip']:['#skipIntro','#goStart','#goAny','#rdGo','#goAgain'];
    for(const q of list){const e=vis(q);if(e){e.click();return}}
  },
  /* ---- mòbil ---- */
  phone(d,sendAct){
    css();
    const box=$('#pGame');if(!box)return;
    $('#pIn').hidden=true;box.hidden=false;document.body.classList.add('playing');scrollTo(0,0);
    /* capçalera amb la teva cara i el teu nom */
    const me=window.ME_INFO;if(me&&!$('#pHdr')){const c=charOf(me);box.insertAdjacentHTML('beforebegin',`<div id="pHdr" class="card"><span class="hc" style="background:${me.color}">${c?`<img src="${c.round}" alt="">`:''}</span><b>${esc(me.name)}</b></div>`)}
    if(d.mode==='mg'){Minigames.phone(d,sendAct,box);return}
    if(d.mode==='ready'){box.innerHTML=`<h2>Hola, ${esc(d.name||'')}!</h2><p>Quan estiguis a punt, prem el botó</p><button class="big fill" id="rdyB" style="background:#2ec4b6">Estic llest!</button>`;$('#rdyB').onclick=()=>{sendAct('ready',1);box.innerHTML='<h2>Llest!</h2><p>Esperant els altres...</p>'};return}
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
      box.innerHTML=`<h2 class="ttl" style="font-size:36px">És el teu torn!</h2><p>${d.dice&&d.dice.length?'Toca per saltar i colpejar els daus':esc(d.label||'')}</p><button class="rollb" id="rb">TIRA!</button>`;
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
