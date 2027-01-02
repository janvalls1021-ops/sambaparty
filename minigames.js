/* SambaParty · proves (minijocs). Cada prova dura ~1-2 minuts i retorna la classificació.
   La tele dibuixa la prova; els mòbils reben {t:'ui',mode:'mg',g:<joc>,...} i responen amb {t:'act',a,v}. */
(function(){
'use strict';
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* --- per poder saltar un joc a mig fer: cada joc té una "època"; si canvia, tot s'atura --- */
let EPOCH=0;const SKIP={skip:true};
/* prova jugable de la pantalla d'explicació: PRAC = {ready} mentre dura; SEEN = preguntes que ja hi han sortit */
let PRAC=null,SEEN={},onReady=null;const rawT=window.setTimeout.bind(window),rawI=window.setInterval.bind(window);
const sleep=ms=>new Promise((r,j)=>{const e=EPOCH;setTimeout(()=>e===EPOCH?r():j(SKIP),ms)});
const pickOne=a=>a[Math.floor(Math.random()*a.length)];
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
/* tria elements que fa temps que no surten (es recorda entre partides) */
function fresh(key,arr,n){
  let used=[];try{used=JSON.parse(localStorage.getItem('sp-used-'+key)||'[]')}catch(e){}
  used=used.filter(i=>i<arr.length);
  const hid=SEEN[key]||[],all=arr.map((x,i)=>i);
  let av=all.filter(i=>!used.includes(i)&&!hid.includes(i));
  if(av.length<n){used=[];av=all.filter(i=>!hid.includes(i));if(av.length<n)av=all}
  const pick=shuffle(av).slice(0,n);
  /* a la prova surt sempre el mateix (el primer de la llista), i no torna a sortir a la partida de debò */
  if(PRAC){SEEN[key]=all.slice(0,n);return arr.slice(0,n)}
  used=used.concat(pick);
  try{localStorage.setItem('sp-used-'+key,JSON.stringify(used))}catch(e){}
  return pick.map(i=>arr[i]);
}
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9 ]/g,'').trim();
const charOf=p=>window.CHARS&&CHARS.find(c=>c.id===p.char);
const headHTML=(p,s)=>charOf(p)?`<img src="${charOf(p).round}" alt="" style="height:${s}px;width:${s}px;border-radius:50%;box-shadow:0 0 0 ${Math.max(2,Math.round(s/22))}px #1f2d3d;flex:none">`:`<b style="display:inline-grid;place-items:center;width:${s}px;height:${s}px;border-radius:50%;background:${p.color};color:#fff;font:400 ${s*.5}px 'Titols'">${esc(p.name[0])}</b>`;

let X=null; /* context de game.js: {ui, players, sfx, listen} */
let handler=null;
function listen(fn){handler=fn}
function stop(){handler=null}
/* CURG: el joc que s'està jugant. Als de DRETS el mòbil va dret, perquè s'hi escriu; a la resta, de costat */
let CURG=null,RECG=null;/* RECG: la prova en marxa, si compta per als rècords. Si es tanca la tele a mig joc, es desen les marques que ja s'havien fet */addEventListener('pagehide',()=>{if(RECG)Records.posa(...RECG)});const DRETS=['dibuixa','mentider'];
function mg(p,data){X.ui(p,'mg',Object.assign({},data,CURG&&{gi:CURG},PRAC&&{prac:1,rd:PRAC.ready.has(p),gi:PRAC.id,pk:PRAC.t}))}
function mgAll(list,data){list.forEach(p=>mg(p,data))}

/* ---------- pantalla de la prova a la tele ---------- */
function css(){
  if($('#mgCss'))return;const st=document.createElement('style');st.id='mgCss';st.textContent=`
#mg{position:fixed;inset:0;z-index:40;display:grid;grid-template-rows:minmax(0,1fr) auto;background:linear-gradient(160deg,rgba(11,40,60,.92),rgba(20,70,95,.9));color:#fff;font-family:Nunito,sans-serif}
/* el joc ocupa tota la pantalla: ni títol a dalt ni peu a baix (als concursos hi ha els concursants) */
#mg>h2{display:none!important}#mg:not(.show) .mgFoot{display:none!important}#mg.show .mgBody{padding:24px 20px 8px}#mg.show .mgFoot{padding:0 14px 10px}
#iris{position:absolute;inset:0;z-index:50;pointer-events:none;overflow:hidden;visibility:hidden}#iris>*{position:absolute;inset:0}#iris canvas{inset:-50%;width:200%;height:200%;will-change:transform,opacity}
#iris .il{background:center/cover;will-change:transform,opacity}#iris .vl{background:radial-gradient(ellipse 58% 62% at 50% 48%,rgba(40,62,70,.42),rgba(6,22,40,.94));will-change:opacity}
#iris .ll{inset:-30%;opacity:0;background:linear-gradient(105deg,transparent 42%,rgba(255,255,255,.5) 50%,transparent 58%)}
#iris .it{display:grid;place-items:center;text-align:center;color:#fff;padding:0 6vw;transition:opacity .2s,transform .2s}#iris .it.out{opacity:0;transform:scale(1.12)}
#iris small{display:block;font:400 4.6vw/1.2 "Titols",sans-serif;text-shadow:var(--relleu);animation:irC .45s both}
#iris b{display:block;font:400 var(--m,14vw)/1.08 "Titols",sans-serif;text-shadow:var(--relleu)}
/* cada paraula cau de prop al seu lloc (190 ms), s'aixafa en picar i es posa bé */
#iris u{display:inline-block;text-decoration:none;animation:irC .45s both;will-change:transform}@keyframes irC{0%{opacity:0;transform:scale(2.5);animation-timing-function:cubic-bezier(.5,0,.9,.6)}17%{opacity:1}42%{transform:scale(1)}56%{transform:scale(1.06,.93)}76%{transform:scale(.98,1.025)}to{transform:none}}
#mg h2{margin:0;font:400 clamp(28px,3.4vw,44px) "Titols",sans-serif;text-shadow:var(--relleu);display:flex;justify-content:space-between;align-items:center;gap:12px}
#mg h2 small{font:800 16px Nunito,sans-serif;opacity:.8}
#mg .mgBody{min-height:0;display:grid;place-items:center;position:relative}
#mg .mgFoot{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
#mg .chip{display:flex;align-items:center;gap:6px;background:rgba(255,255,255,.14);border-radius:99px;padding:4px 12px 4px 4px;font-weight:800}
#mg .chip.ok{background:#2ec4b6}#mg .chip.bad{background:#ff5a5f}#mg .chip.out{opacity:.35}
#mg .big{font:400 clamp(40px,6vw,86px) "Titols",sans-serif;text-align:center;line-height:1.05}
#mg .timer{height:10px;border-radius:9px;background:rgba(255,255,255,.18);overflow:hidden;width:min(700px,90%)}#mg .timer i{display:block;height:100%;background:#ffd166;transition:width .25s linear}
.lanes{display:grid;gap:10px;width:min(980px,100%)}
.lane{position:relative;height:56px;border-radius:16px;background:repeating-linear-gradient(90deg,#f4d48c 0 40px,#ecc677 40px 80px);overflow:hidden;box-shadow:inset 0 -6px 0 rgba(0,0,0,.12)}
.lane .rn{position:absolute;top:2px;transition:left .15s linear}
.lane .fin{position:absolute;right:0;top:0;bottom:0;width:16px;background:repeating-linear-gradient(0deg,#fff 0 8px,#1f2d3d 8px 16px)}
.lane .nm{position:absolute;left:10px;bottom:4px;font:800 13px Nunito;color:#5e3d27;opacity:.7}
.simon{display:grid;grid-template-columns:1fr 1fr;gap:16px;width:min(420px,60vh)}
.simon i{aspect-ratio:1;border-radius:28px;opacity:.35;transition:opacity .12s,transform .12s;border:5px solid rgba(255,255,255,.4)}
.simon i.on{opacity:1;transform:scale(1.06);box-shadow:0 0 40px currentColor}
.zoomBox{width:min(380px,52vh);aspect-ratio:1;border-radius:30px;overflow:hidden;background:#fff3d1;border:6px solid #fff;box-shadow:0 10px 0 rgba(0,0,0,.3)}
.zoomBox img{width:100%;height:100%;object-fit:contain;transition:transform 9s linear}
.qopts{display:grid;grid-template-columns:1fr 1fr;gap:12px;width:min(900px,100%)}.qopts.ban{width:min(1120px,58vw);gap:14px 18px}#mg .qopts.ban>div{font-size:clamp(24px,1.9vw,36px);line-height:1.05;min-height:58px;padding:8px 18px}#mg .qopts.ban b{width:48px;height:48px;font-size:28px}
#mgi{position:absolute;inset:0;z-index:39;display:grid;place-items:center;font-family:Nunito,sans-serif;background:repeating-conic-gradient(from 0deg at 50% 45%,rgba(255,255,255,.08) 0 10deg,transparent 10deg 20deg),radial-gradient(circle at 50% 40%,#5fd0ff,#1c6fd6)}
#mgi .icard{position:relative;box-sizing:border-box;width:96vw;background:#fff8e8;border:4px solid #1f2d3d;border-radius:26px;box-shadow:0 8px 0 rgba(31,45,61,.35);padding:52px 24px 18px;color:#1f2d3d;display:grid;gap:36px;margin-top:34px}
#mgi .iban{position:absolute;left:50%;top:-40px;transform:translateX(-50%);white-space:nowrap;font:400 clamp(36px,4.4vw,64px) "Titols",sans-serif;color:#1f2d3d;background:#fff;border-radius:20px;padding:4px 40px;box-shadow:0 4px 0 rgba(0,0,0,.12),0 10px 24px rgba(0,0,0,.14)}
#mgi .irec{position:absolute;right:26px;top:8px;max-width:24vw;display:flex;align-items:baseline;gap:.5em;font:400 clamp(17px,1.6vw,34px)/1.25 "Titols",sans-serif;white-space:nowrap}#mgi .irec small,#mgi .irec span{flex:none}#mgi .irec small{font:800 .72em Nunito,sans-serif}#mgi .irec b{font-weight:400;overflow:hidden;text-overflow:ellipsis;min-width:0}#mgi .irec span{color:#c8323c}
#mgi .irow{display:grid;grid-template-columns:auto minmax(0,1fr);gap:20px;align-items:stretch}
/* el requadre té la mateixa forma que la pantalla: el joc de debò hi cap sencer, només que més petit */
#mgi .ivid{position:relative;box-sizing:content-box;width:60vw;height:60vh;border:5px solid #1f2d3d;border-radius:20px;overflow:hidden;background:#1c6fd6;box-shadow:0 6px 0 rgba(31,45,61,.3);display:grid;place-items:center}#mgi .ivid video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
#mgi .irules{display:flex;flex-direction:column;gap:12px}
#mgi .ifoot{display:flex;align-items:center;justify-content:space-between;gap:20px}#mgi .ihint{flex:1;text-align:center;font:400 clamp(18px,1.9vw,30px)/1.15 "Titols",sans-serif}#mgi .ihint small{display:block;font:800 clamp(13px,1.35vw,34px) Nunito,sans-serif;opacity:.75}
#mgi .illest{display:inline-block;margin-left:14px;background:#ffc93c;border:4px solid #1f2d3d;border-radius:16px;padding:4px 20px;box-shadow:0 5px 0 #1f2d3d;animation:llest 1.1s ease-in-out infinite}
#iquants{margin-top:10px}
@keyframes llest{50%{transform:scale(1.05)}}
#ibadge{position:absolute;z-index:41;transform:translate(-50%,-60%);background:#ff5a5f;color:#fff;border:4px solid #1f2d3d;border-radius:99px;padding:1px 22px;font:400 clamp(17px,1.6vw,26px) "Titols",sans-serif;box-shadow:0 4px 0 rgba(31,45,61,.35);white-space:nowrap}
#mg.prac{overflow:hidden;transform-origin:0 0}#board:has(#mgi) #mgSkip{top:8px;bottom:auto!important}
#mgi .irule{flex:1;background:#fff;border:4px solid #1f2d3d;border-radius:18px;box-shadow:0 5px 0 rgba(31,45,61,.3);padding:8px 14px;font:800 calc(clamp(14px,min(2.1vw,3.75vh),82px)*var(--rf,1))/1.2 Nunito;text-align:left;display:flex;align-items:center;gap:12px}
#mgi .irule b{display:grid;place-items:center;width:48px;height:48px;border-radius:12px;background:#ff5a5f;color:#fff;border:3px solid #1f2d3d;font:400 30px "Titols";flex:none}
#mgi .iplayers{display:flex;gap:18px;flex-wrap:wrap;justify-content:center}
#mgi .ipl{display:grid;justify-items:center;gap:6px}
#mgi .ihd{width:70px;height:70px;border-radius:50%;border:4px solid #1f2d3d;overflow:hidden;}
#mgi .itag{font:800 clamp(13px,1.1vw,42px) Nunito;max-width:8.5em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;background:#d9dde6;border:3px solid #1f2d3d;border-radius:9px;padding:1px 8px}#mgi .itag.ok{background:#6fd34e}
#mgi .ibtn{font:400 clamp(22px,1.4vw,54px) "Titols",sans-serif;background:#ff5a5f;color:#fff;border:4px solid #1f2d3d;border-radius:18px;box-shadow:inset 0 -6px 0 rgba(0,0,0,.18),0 6px 0 #1f2d3d;min-height:52px;padding:0 26px}
#mg.show{background:radial-gradient(ellipse 30% 70% at 18% 0%,rgba(255,230,150,.28),transparent 70%),radial-gradient(ellipse 30% 70% at 82% 0%,rgba(150,200,255,.28),transparent 70%),radial-gradient(ellipse 60% 25% at 50% 100%,rgba(255,90,140,.35),transparent 70%),linear-gradient(180deg,#2a1450 0%,#1a0d38 60%,#12082a 100%)!important}
#mg.show::before{content:'';position:absolute;left:0;right:0;top:0;height:14px;background:radial-gradient(circle,#ffe38a 0 4px,rgba(255,227,138,.25) 5px,transparent 7px) 0 0/28px 14px;animation:bulbs 1.2s steps(2) infinite;pointer-events:none}
@keyframes bulbs{50%{filter:hue-rotate(120deg) brightness(1.3)}}
#mg.show .big{text-shadow:0 4px 0 rgba(0,0,0,.35)}
#mg.show .qopts div{background:linear-gradient(180deg,rgba(255,255,255,.22),rgba(255,255,255,.08));border:2px solid rgba(255,255,255,.25);box-shadow:0 6px 0 rgba(0,0,0,.3)}
#mg .chip .fg{display:none}
#mg.show .mgFoot{gap:14px;align-items:flex-end}
#mg.show .chip{flex-direction:column;gap:0;padding:0;background:none;border-radius:0}
#mg.show .chip .fg{display:block;height:130px;margin-bottom:-8px;filter:drop-shadow(0 4px 2px rgba(0,0,0,.4))}
#mg.show .chip .hd{display:none}
#mg.show .chip .desk{background:linear-gradient(180deg,#ff5a8a,#c2185b);border:3px solid #ffd166;border-radius:10px 10px 4px 4px;padding:4px 12px;min-width:96px;text-align:center;font:800 14px Nunito;box-shadow:0 6px 0 rgba(0,0,0,.35)}
#mg.show .chip.ok .desk{background:linear-gradient(180deg,#3ee0c8,#1b8a80)}#mg.show .chip.bad .desk{background:linear-gradient(180deg,#ff7b7b,#b8343a)}
.qopts div{background:rgba(255,255,255,.14);border-radius:18px;padding:14px 18px;font:400 26px "Titols";display:flex;gap:12px;align-items:center}
.qopts div b{display:grid;place-items:center;width:40px;height:40px;border-radius:12px;font-size:22px;flex:none}
.qopts div.ok{background:#2ec4b6;outline:8px solid #6fd34e;outline-offset:4px;box-shadow:0 0 0 16px rgba(111,211,78,.35),0 0 40px #6fd34e;transform:scale(1.07);position:relative;z-index:1}.qopts div.ok::after{content:'✔';position:absolute;right:-18px;top:-18px;width:44px;height:44px;border-radius:50%;background:#6fd34e;color:#fff;font:900 28px/44px Nunito;text-align:center;border:4px solid #1f2d3d}.qopts.rev div:not(.ok){opacity:.55}.qopts .who{margin-left:auto;display:flex;padding-left:12px}.qopts .who>*{margin-left:-10px}
.draw{width:min(440px,56vh);aspect-ratio:1;background:#fffdf6;border-radius:26px;box-shadow:0 10px 0 rgba(0,0,0,.3)}
.draw path,.draw circle,.draw ellipse{stroke:#1f2d3d;stroke-width:4.5;stroke-linecap:round;stroke-linejoin:round}
.tbl{display:grid;gap:8px;width:min(720px,100%)}
.tbl div{display:grid;grid-template-columns:50px minmax(0,1fr) auto;gap:12px;align-items:center;background:rgba(255,255,255,.12);border-radius:14px;padding:6px 14px;font:400 24px "Titols"}
/* mòbil */
/* mentre es prova un joc, la tira de dalt és el botó «Estic llest!» */
body.prac #pHdr{display:none!important}
#pbar{flex:none;display:flex;align-items:stretch;gap:8px;box-sizing:border-box;height:54px;-webkit-user-select:none;user-select:none}
#pbar button{flex:1;min-width:0;min-height:0;padding:0 8px;border:4px solid #1f2d3d;border-radius:16px;box-shadow:none;background:#fff;color:#1f2d3d;font:400 clamp(17px,5.6vmin,24px)/1 "Titols",sans-serif;touch-action:manipulation}#pbar .ll{background:#ffc93c}
#pini{position:absolute;inset:0;z-index:17;box-sizing:border-box;display:flex;gap:14px;padding:16px;background:#fff8e8;-webkit-user-select:none;user-select:none}#pini[hidden]{display:none}.hb #pini{bottom:58px} /* que la barra de l'amfitrió no talli els botons */
#pini button{flex:1;min-width:0;min-height:0;padding:12px 6px;border:4px solid #1f2d3d;border-radius:26px;box-shadow:0 5px 0 #1f2d3d;background:#fff;color:#1f2d3d;font:400 clamp(26px,9vmin,44px)/1.05 "Titols",sans-serif;touch-action:manipulation}
#pini .ll{background:#ffc93c}#pini .ll[aria-pressed=true]{background:#6fd34e}@media(orientation:portrait){body.dret #pini{flex-direction:column}}
#pbar.l{position:fixed;z-index:16;left:8px;top:8px;width:calc(100% - 16px)}body.prac .lnd{padding-top:70px}
.mgp .grid4{display:grid;grid-template-columns:1fr 1fr;gap:12px}.mgp .grid4 button{min-height:0;border-radius:26px}
`;document.head.appendChild(st)}
function screen(title,sub,color){
  css();let el=$('#mg');if(!el){el=document.createElement('div');el.id='mg';$('#board').appendChild(el)}
  el.style.display='grid';el.style.background=`linear-gradient(160deg,${color||'#0b283c'}ee,rgba(11,40,60,.94))`;
  el.innerHTML=`<h2><span>${esc(title)}</span><small id="mgInfo">${esc(sub||'')}</small></h2><div class="mgBody" id="mgBody"></div><div class="mgFoot" id="mgFoot"></div>`;
}
function closeScreen(){const el=$('#mg');if(el)el.style.display='none'}
/* transició entre el tauler i els minijocs: la càmera s'allunya fins que es veu l'illa i hi surt el títol; en obrir, al revés. Res de desenfocar (ho va demanar en Jan).
   L'illa és una foto petita ja desenfocada: estirada a tota la pantalla queda igual i no costa gens. Tancada, ho tapa tot */
const ILLA='data:image/webp;base64,UklGRuYIAABXRUJQVlA4INoIAADwRgCdASpAAbQAPrVQoEupPbSirBabM7AWiWNuiIDE9ZE30sq7dOjq6JQVNtP41sUfd06Cn8A3v65G+LTurMJ//en/4B//6/sXQ8iDnGhxACznab/ayFYtF4eAHkvWXt9n00jpcng3fqiy4Cm3GCBHIhpHxT1NJnZfOd5gC1kWcC2pIgtRxBbAEN8//02c23dSVtdNZeY4UubaJ5nOeyAuHahKsDnmXLMKvdupnoGYI1PN/6iJEiYdLk2xH6x2lS+NxEV7R7jgaJ/D5RkCQEns2hSTE2a+D9pk7M5mkgznv6Bzsv8APKILyTPw/T0tEXJ40kgqZOSvm8b4U9K3GEKvABkan/wDfq5hze/4PYOXkfs0YyD0Q/aERW/pT/XoaNvaBF7O+ZxEk+fCOid47QlIH5ZcfdHodVTbnd4oN4rO4LUaP9ezBOAFXUBKf97YfwxlmDjXdTrU4LnDTzSbGvW/rePz6r4t4M3uTUvG6iwbmibOWUdNDwGcA1NnkynnVRPXrv4OxyttScDRQTS+KV5JI1KLI33i29AgD6gRnhQbm6RZsDCtWR6xhI9WnaopRBkBPYZP0WV3PiZJaohi4eH3APcQOKZoOU/5qdivioo2q0bdRNzwxNoJrqwEtltppeyE3RStiHkPgXO9pVw9rz1bpGcvXJ1SnZmoWPGolEbtU7o0DSAfCzA4f11qwykfHCfD02Ym1/sLeL+U9JhrQhHofvUxpyLBiVlwWQ5cqSTiuyuDY1pp6yW6lZRFhrd9UsAA/u3tc3/Abtp4P16p7EjhQOEZTalGdtmeFkiFhpr62trKpFwU1/Cv8m3MVvTap6CnhlkvCjaDQYjRrJ+MU6ERPAeJgMx6tf+BjtO2Oyq8mVHYH9gqbVGe837wmTADfxGHYV+YoFw3gP9umTtoqNPG4gBNR+YYeE1On7AzQqARsJFMYLq8HuY28wAavaoNL4OvO7ynI0c71cb7PcDaR0khmp3ad7oNxBsWfjFdxNvs5IaW94Stg0MdnaAjZ8oeWJgN6fH+HwrPmXbTN/9NmwnYUZL+0T6S6dxHkh6LnS3ve6o/Y2TJUTO7TGidZ3a+Esr69SHjoIVcMLTUhH3ZGsTaNMN3Muhxfn6cpp7Ebsu4C4QVxYeFvKUIwC6HakxmKzvx+m+9iCzE45nDD0MXuLlRldvOiUHHBv5dhBUcbtBwUOPLsRaNv3iUxM8KohQrO2xALs60EmgRZ4XD9tRX+a5S4zv2bkrLDVTvOP5e3twMjn5q7hDyB6fqkPxTonbbV+99ofM0tzvGkHmTqO4vQrO1AfX2VEzxyP0nmCgh4XAMGmhwc42h/g3iz3mYckRMX/X1hgkiTEUwtmGcXJZ0r0Khhm2ZT3Sf06XI4qfF6n8OG6r+X36RXcNuf1eDN+/+yuXyHU2+kMcfk+/18FTgUHSXyz0QmmLFl3vc71xSS2IcvSvRKTzz1JjeajJGimGAWyxX+FPcmVLJISIEUCEN1ILq4oc00XW4Yi9PfqLRfiIUW0bImE2gnuqNO1wBS1+D4yFgxbuAe41dEuy+ShEU9sfHL4rkXx5IRSr+LmFf3Vv7XbJpiJdNpSo76dv+2NnjsMibRahzOXMY4YdbqWEGxgTiJTW/xpz8HNncMIsJfCpMJqLWfVABn76XMhHmQ8qbw/SAUorS8MzN4IC7yj/fTiDf22drjELZi52Vz86Bwxc31qUKy2OhxeaJBjEwvRGmwZgYRfDpRD38J1F/kwDtdPg5NWJNiprgL3GYYajQKYGXjJhUINp3B5ZmCmLZbmByTnIuDM78a0iY9AufjnIRkc99OBXdWTr6ByWUrvPg6dMOxe4+s08gSnMNHusNNGwA9m4cdyue8EFHU53W1kPUushdjtg2uQbL+v2/Gv9KKNXmjFe6nDapmHWcaodeVqShd7Mku3jbhBk+XcJeNA/znaqxxdpyuBGzEtSXahb4TJKtIUrEglHHlc1nctg/D50AbGnGtY98lP16yZIzTMxQBfBtlvppbq4TtXM+GO/EfSaFG7ao0LyoJhGZKYT2HOxkhldCpdKESH0t8wXePV9RmrOju+Sk1vrZnYXjhFNEIw3urnYjvFy4xceKhBxingeGkYHqW04HotBnO4CMlPH0OR6EQ2lBUJBJzgkn1xo+KPi8mR2ZviiK62JIwK7mP45FrfFiYO0BwIXx4ZAeYAioLnFl4ViwtNYPShhlRlA60wygBoEBaKFPDccF6FZf3AETIfpaJ7RfYGh4CI7TLFiYPZtsbm+j3bnN9AHjGPCEdLp1cRY+5gFBlyNqDj6XKxWy1ECk1DqqEABBW0Oy7fcCKpaFX/UmkjfvyUSxhjjBLilqLCA7mma5O1KDU0RP5fh34B21AhdspSzAoZxg7dkYcIaLi7TYRqz4n9NQn9my0oxzpICE9FCJq35prpqLmEtE/JvHstcFJdvc70/u0GBhjDybvmC/kdCz+nT23QwnNpDUqZ5n0EM2DTcdTPwFWVE0mlkUIYJeIAtHXceHqm3/8qmdZN8wUHC/uJd8VOJThu8MfBqvlA/lJ08kwj/IO11uHsTu0U81B4oBP12d5nZxJdZUIJAQsnTjbkEgPqZo0kEq+WE/Y9sUoeYJdmat/1fBtM6C1fx41zDLwMIZxXI+J6up2AafJeII3saLhFls0OHqznp7OrNvmJDH9QScgRQUNegvBtJO6QqfGrixO6KO61CHedQA8GkdZgDpAi3c75+HWlJYu95PXbKVGPk+flYoT/yRMOpbPHSblJKRW9rbPb0xO54O/jp8RDrNgOAoFADQ3X3JTQF648QERhdwATB4USvou8CU8Jf/daNtiIN9cYur8dEinXH2JacCBBp3jugSbo2jow4igkg7+vq4N+XgudL2tjF6TS1isz2JMULpZG/0w4/mBRp+fgUacxjz+2CtQ8cVCqXxFmKswvVMLWamvU26ArjXFLxjSbo7q+jJ2lqfORkjWVDYSCcFpv/Q9fRSGHKloaI9KlPB/9SOTpyiwD5He6AzUbIgAAAA';
/* foto nítida del que es veu (tauler o minijoc), amb el voltant en mirall perquè en encongir-se no es vegi cap vora */
function irisFoto(cv){
  const M=$('#mg'),mg=M&&M.style.display!=='none';if(M&&M.classList.contains('prac'))return false; /* la prova va en petit dins la targeta */
  let c=null;try{c=mg?MG3D.foto():window.Board3D&&Board3D.foto()}catch(e){console.warn('foto',e)}if(!c)return false;
  const w=1280,h=720,g=cv.getContext('2d');if(cv.width!==w*2){cv.width=w*2;cv.height=h*2}g.imageSmoothingQuality='high';g.clearRect(0,0,w*2,h*2);
  g.drawImage(c,w/2,h/2,w,h);
  for(const x of[-1,0,1])for(const y of[-1,0,1])if(x||y){g.save();g.beginPath();g.rect(w/2+x*w,h/2+y*h,w,h);g.clip();g.translate(x?w*(x+2):0,y?h*(y+2):0);g.scale(x?-1:1,y?-1:1);g.drawImage(c,w/2,h/2,w,h);g.restore()}
  return true}
function irisEl(){css();let el=$('#iris');if(!el){el=document.createElement('div');el.id='iris';el.innerHTML='<canvas></canvas><div class="il"></div><div class="vl"></div><div class="ll"></div><div class="it"></div>';el.children[1].style.backgroundImage=`url(mgv/illa.webp),url(${ILLA})`;$('#board').appendChild(el)}return el}
/* la imatge de l'illa es carrega a la sala: fer-ho a la primera ronda aturava la transició */
let illa;function irisWarm(){illa=new Image();illa.src='mgv/illa.webp';illa.decode().catch(()=>{})}
async function iris(close,title,sobre,viu){ /* viu: s'obre sobre l'escena en directe, sense foto (la cinemàtica dels equips ja es mou) */
  const el=irisEl();
  const [ft,il,vl,ll,it]=el.children,id=el._n=(el._n||0)+1,ms=750,cl=k=>Math.max(0,Math.min(1,k)),B=window.Board3D||{};let t0=performance.now(),hi=false;
  const set=k=>{const e=k<.5?4*k*k*k:1-(2-2*k)**3/2,x=cl((e-.25)/.5);el.style.visibility=e>0?'visible':'hidden';
    ft.style.opacity=hi&&x<1?cl(e/.12):0;ft.style.transform=`scale(${1-e*.5}) rotate(${(close?-7:7)*e}deg)`;il.style.opacity=x;il.style.transform=`scale(${1.15+(1-e)*1.5}) rotate(${(close?9:-9)*(1-e)}deg)`;vl.style.opacity=e;if(!close&&e<.12)B.tapat=false};
  /* abans d'obrir, espera (0,8 s com a molt, o 2,5 si encara no s'ha dibuixat res) que l'escena estigui preparada i la imatge vagi fina: si no, el muntatge es menjava l'animació. El títol s'hi queda mentrestant */
  if(!close){const m=t0;let p=t0,ok=0;while(ok<2&&p-m<(window.MG3D&&MG3D.busy()?2500:800)){await new Promise(requestAnimationFrame);const n=performance.now();ok=n-p<40&&!(window.MG3D&&MG3D.busy())?ok+1:0;p=n}if(el._n!==id)return}
  if(close){if(el._v)el._v.cancel();el._v=il.animate({rotate:['-2deg','2deg']},{duration:7000,fill:'both'})} /* l'illa no para mai de moure's a poc a poc */
  hi=!viu&&irisFoto(ft);B.tapat=true;it.classList.add('out');await new Promise(requestAnimationFrame);t0=performance.now();
  await new Promise(res=>{const f=now=>{if(el._n!==id)return res();const k=cl((now-t0)/ms);set(close?k:1-k);if(k<1)requestAnimationFrame(f);else res()};requestAnimationFrame(f)});
  if(el._n!==id)return;
  if(!title)B.tapat=false; /* amb títol, el tauler no es dibuixa fins que s'ha llegit: l'illa el tapa i les lletres anaven a batzegades */
  if(!close){it.innerHTML='';return}
  if(B.settle)B.settle();
  if(title){const w=esc(title).split(' '),L=title.length;it.innerHTML=`<div>${sobre?`<small>${esc(sobre)}</small>`:''}<b style="--m:${L<14?14:L<20?11.5:9.5}vw">${w.map((x,i)=>`<u style="animation-delay:${i*130}ms">${x}</u>`).join(' ')}</b></div>`;it.classList.remove('out');
    /* l'illa nota cada cop, i un raig de llum travessa el títol */w.forEach((x,i)=>il.animate({translate:['0 0','0 .9%','0 -.6%','0 .3%','0 0']},{duration:260,delay:i*130+190,composite:'add'}));
    ll.animate({transform:['translateX(-60%)','translateX(60%)'],opacity:[0,.8,0]},{duration:1100,delay:w.length*130});
    await new Promise(r=>rawT(r,1300+w.length*130));if(el._n===id)B.tapat=false} /* rawT: si un joc s'atura mentrestant (halt), la transició no s'ha de quedar esperant per sempre */
}
/* al plató 3D el text ha d'omplir la pantalla gegant sense sortir-ne: creix (fins a 1,9) o s'encongeix. A baix es guarda lloc per al temps, menys si el joc ja en deixa per a la resposta (mmRes). El que ja ocupa tota l'alçada (galeria, llenç) no creix */
const body=h=>{const b=$('#mgBody');b.innerHTML=h;const e=b.firstElementChild;if(!MG3D.P3||!e)return;const s=e.style,W=b.clientWidth,H=b.clientHeight,cap=(h,w)=>Math.min(h/e.offsetHeight,w/e.offsetWidth);let k=0;
  if(!s.height){s.width='max-content';s.maxWidth=W*.8+'px';k=Math.min(1.9,cap(H-(e.querySelector('#mmRes')?40:110),W-60))}
  k=Math.max(k,Math.min(1,cap(H-40,W-40)));if(k!==1)s.zoom=k};
/* el ninot prem el botó del faristol */
const hit=p=>{if(MG3D.P3)MG3D.P3.hit(p)};
const info=t=>{$('#mgInfo').textContent=t};
let lastFoot=null;
function foot(list,cls,extra){lastFoot=[list,cls,extra];if(MG3D.P3)return MG3D.P3.foot(list,cls,extra);$('#mgFoot').innerHTML=list.map(p=>{const cl=cls?cls(p):'',fi=figImg(p,cl==='ok'?'win':cl==='bad'?'sad':'');return `<span class="chip ${cls?cls(p):''}">${fi?`<img class="fg" src="${fi.src}" alt="">`:''}<span class="hd">${headHTML(p,30)}</span><span class="desk">${esc(p.name)}${extra?' · '+esc(extra(p)):''}</span></span>`}).join('')}
/* compte enrere al ritme del so (audio/fx/compte.mp3): 2, 1 i Som-hi! al tercer pip */
/* segons que queden, al mòbil */
function enrere(e,secs){const c0=Date.now();let ls=-1;const tk=()=>{if(!e.isConnected){clearInterval(iv);return}const l=Math.max(0,Math.ceil(secs-(Date.now()-c0)/1000));if(l!==ls){ls=l;e.textContent='· '+l+' s';e.style.color=l<=5?'#ff5a5f':'';if(l<=5&&l>0)try{navigator.vibrate(60)}catch(x){}}},iv=setInterval(tk,250);tk()}
async function timerBar(ms,stopIf){
  const t0=Date.now();if(!$('#mgTimer'))$('#mgBody').insertAdjacentHTML('beforeend','<div class="timer" id="mgTimer" style="position:absolute;bottom:0"><i style="width:100%"></i></div>');
  if(!$('#mgSecs'))$('#mgBody').insertAdjacentHTML('beforeend','<div id="mgSecs" style="position:absolute;right:6px;bottom:14px;font:400 44px \'Titols\';color:#fff;text-shadow:0 3px 0 rgba(0,0,0,.3)"></div>');
  let lastS=-1;
  while(Date.now()-t0<ms){if(stopIf&&stopIf())break;const left=ms-(Date.now()-t0),sec=Math.ceil(left/1000),i=$('#mgTimer i');if(i){i.style.width=(100-(Date.now()-t0)/ms*100)+'%';i.style.background=sec<=5?'#ff5a5f':''}
    const sEl=$('#mgSecs');if(sEl){sEl.textContent=sec+' s';sEl.style.color=sec<=5?'#ff5a5f':'#fff';sEl.style.transform=sec<=5&&sec!==lastS?'scale(1.25)':'scale(1)';sEl.style.transition='transform .2s'}
    if(sec!==lastS){if(sec<=5&&sec>0)X.sfx('tick');lastS=sec}await sleep(200)}
  const sEl=$('#mgSecs');if(sEl)sEl.remove();
}
async function table(rows,title,ms){
  body(`<div style="display:grid;justify-items:center;gap:14px;width:100%"><div class="big" style="font-size:40px">${esc(title||'Puntuació')}</div><div class="tbl">${rows.map((r,i)=>`<div><span>${r.n||i+1}</span><span style="display:flex;align-items:center;gap:10px">${headHTML(r.p,40)}${esc(r.p.name)}</span><span>${esc(r.txt)}</span></div>`).join('')}</div></div>`);
  await sleep(ms||3200);
}
const nPts=n=>n+(n===1?' punt':' punts');
/* files del resultat final sense punts: només l'ordre, i qui empata té el mateix número */
const onlyOrder=ranked=>ranked.map(p=>({p,txt:'',n:ranked.findIndex(q=>q.mgLabel===p.mgLabel)+1}));
const rankBy=(list,score)=>[...list].sort((a,b)=>score(b)-score(a));

const COLS=[['#ff5a5f','vermell'],['#ffd166','groc'],['#2ec4b6','verd'],['#3a86ff','blau']];
/* =============== BANDERES =============== */
/* [codi, nom, nivell, tres rivals que s'hi assemblen] · les imatges són a flags/, amb el mateix codi */
const FLAGS=[
  /* fàcils: banderes conegudes, però amb opcions que s'hi assemblen */
  ['es','Espanya',1,['Andorra','Colòmbia','Portugal']],['fr','França',1,['Països Baixos','Itàlia','Rússia']],['it','Itàlia',1,['Irlanda','Mèxic','Hongria']],['de','Alemanya',1,['Bèlgica','Espanya','Àustria']],
  ['pt','Portugal',1,['Espanya','Brasil','Itàlia']],['gb','Regne Unit',1,['Austràlia','Estats Units','Nova Zelanda']],['us','Estats Units',1,['Regne Unit','Libèria','Xile']],['br','Brasil',1,['Portugal','Colòmbia','Argentina']],
  ['jp','Japó',1,['Corea del Sud','Bangladesh','Xina']],['ca','Canadà',1,['Suïssa','Perú','Àustria']],['ar','Argentina',1,['Uruguai','Grècia','Hondures']],['mx','Mèxic',1,['Itàlia','Irlanda','Hongria']],
  ['cn','Xina',1,['Vietnam','Turquia','Japó']],['ch','Suïssa',1,['Dinamarca','Àustria','Canadà']],['gr','Grècia',1,['Uruguai','Argentina','Israel']],['se','Suècia',1,['Finlàndia','Noruega','Dinamarca']],
  ['nl','Països Baixos',1,['França','Rússia','Paraguai']],['be','Bèlgica',1,['Alemanya','Romania','Txad']],['ie','Irlanda',1,['Costa d\'Ivori','Itàlia','Mèxic']],['dk','Dinamarca',1,['Suïssa','Noruega','Suècia']],
  ['no','Noruega',1,['Islàndia','Dinamarca','Finlàndia']],['pl','Polònia',1,['Indonèsia','Singapur','Àustria']],['ma','Marroc',1,['Vietnam','Turquia','Tunísia']],['tr','Turquia',1,['Tunísia','Algèria','Vietnam']],
  ['in','Índia',1,['Níger','Irlanda','Costa d\'Ivori']],['au','Austràlia',1,['Nova Zelanda','Regne Unit','Fiji']],['co','Colòmbia',1,['Equador','Veneçuela','Bolívia']],['ua','Ucraïna',1,['Suècia','Kazakhstan','Romania']],
  ['kr','Corea del Sud',1,['Japó','Xina','Corea del Nord']],
  /* mitjanes: es poden endevinar si t'hi fixes */
  ['at','Àustria',2,['Letònia','Líban','Polònia']],['fi','Finlàndia',2,['Suècia','Islàndia','Grècia']],['cl','Xile',2,['Panamà','Cuba','Puerto Rico']],['hr','Croàcia',2,['Sèrbia','Eslovàquia','Eslovènia']],
  ['hu','Hongria',2,['Itàlia','Bulgària','Iran']],['ru','Rússia',2,['Eslovènia','Eslovàquia','Sèrbia']],['cz','Txèquia',2,['Filipines','Eslovàquia','Polònia']],['cu','Cuba',2,['Puerto Rico','Xile','Grècia']],
  ['ro','Romania',2,['Colòmbia','Andorra','Moldàvia']],['id','Indonèsia',2,['Àustria','Polònia','Singapur']],['mc','Mònaco',2,['Malta','Polònia','Singapur']],['ci','Costa d\'Ivori',2,['Irlanda','Níger','Itàlia']],
  ['nz','Nova Zelanda',2,['Austràlia','Fiji','Tuvalu']],['ve','Veneçuela',2,['Colòmbia','Equador','Bolívia']],['ec','Equador',2,['Colòmbia','Veneçuela','Bolívia']],['qa','Qatar',2,['Bahrain','Letònia','Iemen']],
  ['pe','Perú',2,['Canadà','Letònia','Àustria']],['il','Israel',2,['Grècia','Finlàndia','Argentina']],['eg','Egipte',2,['Iraq','Síria','Iemen']],['is','Islàndia',2,['Noruega','Finlàndia','Dinamarca']],
  ['uy','Uruguai',2,['Grècia','Argentina','Cuba']],['vn','Vietnam',2,['Xina','Marroc','Turquia']],['dz','Algèria',2,['Tunísia','Pakistan','Turquia']],['tn','Tunísia',2,['Turquia','Algèria','Marroc']],
  ['rs','Sèrbia',2,['Croàcia','Eslovènia','Eslovàquia']],['bg','Bulgària',2,['Hongria','Itàlia','Iran']],['jm','Jamaica',2,['Sud-àfrica','Brasil','Tanzània']],['za','Sud-àfrica',2,['Jamaica','Kenya','Zimbàbue']],
  ['sg','Singapur',2,['Indonèsia','Polònia','Mònaco']],['ph','Filipines',2,['Txèquia','Cuba','Puerto Rico']],['cy','Xipre',2,['Kosovo','Geòrgia','Malta']],['al','Albània',2,['Montenegro','Sèrbia','Turquia']],
  ['th','Tailàndia',2,['Costa Rica','Cambodja','Països Baixos']],['ir','Iran',2,['Hongria','Bulgària','Tadjikistan']],['pk','Pakistan',2,['Algèria','Turkmenistan','Aràbia Saudita']],['sa','Aràbia Saudita',2,['Pakistan','Algèria','Líbia']],
  ['np','Nepal',2,['Bhutan','Índia','Cambodja']],['ke','Kenya',2,['Malawi','Uganda','Sud-àfrica']],
  /* difícils: països menys vistos o banderes gairebé idèntiques */
  ['td','Txad',3,['Mali','Andorra','Moldàvia']],['ne','Níger',3,['Índia','Costa d\'Ivori','Irlanda']],['lu','Luxemburg',3,['França','Paraguai','Croàcia']],['si','Eslovènia',3,['Eslovàquia','Rússia','Sèrbia']],
  ['sk','Eslovàquia',3,['Eslovènia','Rússia','Sèrbia']],['sn','Senegal',3,['Mali','Guinea','Camerun']],['ml','Mali',3,['Senegal','Guinea','Camerun']],['gn','Guinea',3,['Mali','Senegal','Bolívia']],
  ['bh','Bahrain',3,['Qatar','Letònia','Iemen']],['ee','Estònia',3,['Letònia','Lituània','Botswana']],['lt','Lituània',3,['Bolívia','Ghana','Etiòpia']],['bo','Bolívia',3,['Ghana','Lituània','Guinea']],
  ['md','Moldàvia',3,['Andorra','Romania','Txad']],['sy','Síria',3,['Palestina','Emirats Àrabs Units','Kuwait']],['ye','Iemen',3,['Egipte','Iraq','Sudan']],['kw','Kuwait',3,['Emirats Àrabs Units','Jordània','Palestina']],
  ['ae','Emirats Àrabs Units',3,['Kuwait','Jordània','Sudan']],['tt','Trinitat i Tobago',3,['Namíbia','Tanzània','Saint Kitts i Nevis']],['tz','Tanzània',3,['Trinitat i Tobago','Namíbia','Saint Kitts i Nevis']],['lv','Letònia',3,['Àustria','Qatar','Polònia']],
  ['pa','Panamà',3,['Xile','República Dominicana','Cuba']],['ge','Geòrgia',3,['Suïssa','Malta','Dinamarca']],['am','Armènia',3,['Colòmbia','Lituània','Azerbaidjan']],['az','Azerbaidjan',3,['Uzbekistan','Armènia','Turquia']],
  ['kz','Kazakhstan',3,['Uzbekistan','Ucraïna','Palau']],['iq','Iraq',3,['Egipte','Síria','Iemen']],['jo','Jordània',3,['Palestina','Sudan','Kuwait']],['lb','Líban',3,['Àustria','Perú','Canadà']],
  ['py','Paraguai',3,['Luxemburg','Països Baixos','Croàcia']],['gh','Ghana',3,['Bolívia','Etiòpia','Camerun']],['cm','Camerun',3,['Senegal','Ghana','Mali']],['et','Etiòpia',3,['Ghana','Bolívia','Lituània']],
  ['mt','Malta',3,['Polònia','Mònaco','Geòrgia']],['cr','Costa Rica',3,['Tailàndia','Cuba','Panamà']],['mk','Macedònia del Nord',3,['Kirguizistan','Montenegro','Albània']],['ba','Bòsnia i Hercegovina',3,['Kosovo','Ucraïna','Nauru']],
  ['hn','Hondures',3,['Nicaragua','El Salvador','Argentina']],['gt','Guatemala',3,['Hondures','Nicaragua','Argentina']],['bd','Bangladesh',3,['Japó','Palau','Algèria']],['kh','Cambodja',3,['Tailàndia','Laos','Nepal']],
  ['ug','Uganda',3,['Kenya','Alemanya','Bèlgica']],['na','Namíbia',3,['Tanzània','Sud-àfrica','Trinitat i Tobago']],['lk','Sri Lanka',3,['Bhutan','Montenegro','Índia']],
  /* impossibles: microestats i illes que gairebé ningú coneix, amb opcions igual de desconegudes */
  ['nr','Nauru',4,['Djibouti','Brunei','Sierra Leone']],['tv','Tuvalu',4,['Brunei','Maldives','Kirguizistan']],['pw','Palau',4,['Djibouti','Guinea Bissau','Brunei']],['vu','Vanuatu',4,['Libèria','Illes Marshall','Micronèsia']],
  ['ki','Kiribati',4,['Turkmenistan','Guinea Bissau','Guinea Equatorial']],['sb','Illes Salomó',4,['Lesotho','Burundi','Turkmenistan']],['fm','Micronèsia',4,['Illes Salomó','Vanuatu','Djibouti']],['mh','Illes Marshall',4,['Niue','Kiribati','Palau']],
  ['to','Tonga',4,['Sierra Leone','Turkmenistan','Timor Oriental']],['ws','Samoa',4,['Eritrea','Lesotho','Tuvalu']],['nu','Niue',4,['Burundi','São Tomé i Príncipe','Mongòlia']],
  ['st','São Tomé i Príncipe',4,['Burundi','Nauru','Tadjikistan']],['km','Comores',4,['Guinea Bissau','Palau','Tuvalu']],['dj','Djibouti',4,['Tuvalu','Micronèsia','Timor Oriental']],
  ['gq','Guinea Equatorial',4,['Illes Marshall','Burundi','Nauru']],['gw','Guinea Bissau',4,['Kirguizistan','Comores','Niue']],['sl','Sierra Leone',4,['Comores','Libèria','Tadjikistan']],['lr','Libèria',4,['Micronèsia','Guinea Equatorial','Illes Marshall']],
  ['bi','Burundi',4,['Lesotho','Samoa','Djibouti']],['ls','Lesotho',4,['Nauru','Eswatini','Palau']],['sz','Eswatini',4,['Comores','Burundi','Tonga']],['er','Eritrea',4,['São Tomé i Príncipe','Guinea Bissau','Maldives']],
  ['bt','Bhutan',4,['Tadjikistan','Palau','Eswatini']],['kg','Kirguizistan',4,['Tonga','Niue','Bhutan']],['tm','Turkmenistan',4,['Illes Marshall','Guinea Equatorial','Samoa']],['tj','Tadjikistan',4,['Nauru','Palau','Sierra Leone']],
  ['bn','Brunei',4,['Bhutan','Vanuatu','Nauru']],['tl','Timor Oriental',4,['Vanuatu','Tadjikistan','Samoa']],['mv','Maldives',4,['Comores','Palau','Mongòlia']],['mn','Mongòlia',4,['Nauru','Tadjikistan','Lesotho']]
];
async function banderes(list){
  /* una de fàcil, dues de mitjanes, una de difícil i una d'impossible; a la prova, només la fàcil */
  const pts=new Map(list.map(p=>[p,0])),tm=new Map(pts),qs=(PRAC?[[1,1]]:[[1,1],[2,2],[3,1],[4,1]]).flatMap(([l,k])=>fresh('flags'+l,FLAGS.filter(f=>f[2]===l),k)),LV=['Fàcil','Mitjana','Difícil','Impossible'],L=['A','B','C','D'],LC=['#ff5a5f','#ffb400','#2ec4b6','#3a86ff'];let n=0;
  /* les imatges, a punt abans de començar: el temps no pot córrer sense que es vegi la bandera */
  const src=c=>'flags/'+c+'.webp',ims=qs.map(q=>{const i=new Image();i.src=src(q[0]);return i});await Promise.race([Promise.all(ims.map((i,j)=>i.decode().catch(e=>console.warn('bandera',qs[j][0],e.message)))),sleep(5000)]);
  for(const [cc,right,lv,like] of qs){
    n++;const opts=shuffle([right,...like]);
    const im=ims[n-1],bh=Math.round(Math.min(420,innerHeight*.385,680*(im.naturalHeight||2)/(im.naturalWidth||3)));info('Bandera '+n+' de '+qs.length+' · '+LV[lv-1]);foot(list,null,p=>nPts(pts.get(p)));
    body(`<div style="display:grid;gap:14px;justify-items:center;width:100%"><div class="big" style="font-size:clamp(26px,3vw,40px)"><small style="font-size:.6em;opacity:.85">${LV[lv-1]} · </small>De quin país és aquesta bandera?</div><img src="${src(cc)}" alt="" style="height:${bh}px;border-radius:12px;border:5px solid #fff;box-shadow:0 8px 0 rgba(0,0,0,.25)"><div class="qopts ban">${opts.map((x,i)=>`<div id="qo${i}"><b style="background:${LC[i]}">${L[i]}</b>${esc(x)}<span class="who"></span></div>`).join('')}</div></div>`);
    const ans=new Map(),t0=Date.now();
    mgAll(list,{g:'quiz',title:'De quin país és la bandera?',opts:opts.map((x,i)=>({id:String(i),name:x}))});
    listen((p,d)=>{if(d.a==='choice'&&!ans.has(p)){ans.set(p,{v:+d.v,t:Date.now()});mg(p,{g:'msg',msg:'Resposta enviada!'})}});
    list.filter(p=>p.bot).forEach(p=>setTimeout(()=>{if(!ans.has(p))hit(p),ans.set(p,{v:Math.random()<[.85,.65,.5,.35][lv-1]?opts.indexOf(right):Math.floor(Math.random()*4),t:Date.now()})},1500+Math.random()*6000));
    await timerBar(lv===4?10000:12000,()=>ans.size>=list.length);stop();
    const ri=opts.indexOf(right);$('#qo'+ri).classList.add('ok');$('#qo'+ri).parentNode.classList.add('rev');
    const got=[];list.forEach(p=>{const a=ans.get(p),ok=!!a&&a.v===ri;if(ok){pts.set(p,pts.get(p)+1);tm.set(p,tm.get(p)+a.t-t0);got.push(p)}
      /* la cara de cadascú, al costat del que ha triat; i al mòbil, com li ha anat */
      const w=a&&$('#qo'+a.v+' .who');if(w)w.insertAdjacentHTML('beforeend',headHTML(p,38));
      mg(p,{g:'msg',msg:ok?'Correcte! +1 punt':(a?'':'No has respost. ')+'Era '+right})});
    foot(list,p=>got.includes(p)?'ok':(ans.has(p)?'bad':''),p=>nPts(pts.get(p)));if(MG3D.P3)MG3D.P3.cheer(got);X.sfx(got.length?'good':'bad');
    await sleep(3200);
  }
  /* a igualtat d'encerts, davant qui ha trigat menys a encertar */
  const ranked=[...list].sort((a,b)=>pts.get(b)-pts.get(a)||tm.get(a)-tm.get(b));ranked.forEach(p=>{p.mgLabel=nPts(pts.get(p));p.mgTie=pts.get(p)+'|'+tm.get(p)});return ranked;
}

/* =============== 6. CALCULA =============== */
const EST=[
  ['En quin any es van fer els Jocs Olímpics de Barcelona?',1992,'',0],
  ['Quants metres té una marató?',42195,'m',2],
  ['A quina alçada està la cistella de bàsquet?',305,'cm',2],
  ['Quants ossos té un adult?',206,'',2],
  ['Quants metres fa de llarg una pista de bàsquet FIBA?',28,'m',3],
  ['A quina alçada està la xarxa de voleibol masculí?',243,'cm',3],
  ['A quina distància està la línia de 3 punts FIBA?',675,'cm',3],
  ['Quants km fa la Terra de perímetre a l\'equador?',40075,'km',2],
  ['En quin any es va fundar el FC Barcelona?',1899,'',2],
  ['Quants països té la Unió Europea?',27,'',1],
  ['Quants metres fa d\'alt l\'Everest?',8849,'m',1],
['Quantes tecles té un piano?',88,'',2],
  ['Quants km hi ha per carretera de Barcelona a Madrid?',620,'km',2],
  ['Quants anys va durar la Guerra dels Cent Anys?',116,'anys',2],
  ['Quants grams pesa una pilota de tennis?',58,'g',3],
  ['A quina temperatura bull l\'aigua al cim de l\'Everest?',70,'°C',3],
  ['Quants milions d\'habitants té Catalunya?',8,'milions',1],
  
  
  ['En quin any es va inaugurar la Torre Eiffel?',1889,'',2],
  ['Quants litres de sang té un adult?',5,'litres',1],
  ['En quin any va néixer Gaudí?',1852,'',3],
  ['Quants metres fa la Torre Eiffel?',330,'m',2],
  ['Quants països són membres de l\'ONU?',193,'',2],
  ['A quina velocitat pot córrer un guepard?',110,'km/h',2],
  ['Quants anys va viure Picasso?',91,'anys',2],
  
  ['En quin any va sortir la primera Game Boy?',1989,'',2],
  ['Quants pisos té el Burj Khalifa?',163,'',3],
  ['Quantes hores té una setmana?',168,'h',1],
  ['Quants ossos té una mà humana?',27,'',3],
  ['A quina temperatura es fon el ferro?',1538,'°C',3],
  ['Quants grams de sucre porta una llauna de Coca-Cola?',35,'g',2],
  ['Quants metres fa el Tibidabo?',512,'m',2],
  ['En quin any es va fer el primer Mundial de futbol?',1930,'',2],
  ['Quantes síl·labes té "electroencefalograma"?',9,'',1],
  
  ['Quants dies triga la Lluna a fer una volta a la Terra (aprox.)?',27,'dies',2],
  ['Quants km fa de llarg la Gran Muralla xinesa (aprox.)?',21000,'km',3],
  ['Quants metres de profunditat té la fossa de les Mariannes?',11000,'m',3],
  ['En quin any es va estrenar la primera pel·lícula de Star Wars?',1977,'',2],
  
  ['Quants anys té la Terra (milions d\'anys)?',4500,'milions',2],
  ['Quants metres fa la Sagrada Família amb la torre de Jesús?',172,'m',2],
  ['Quants grams pesa un ou de gallina mitjà?',60,'g',2]
];
/* els anys, sense punt; la resta, amb punts de milers: 384.400 */
const nEst=(v,any)=>(v<0?'−':'')+(any?String(Math.abs(v)):String(Math.abs(v)).replace(/\B(?=(\d{3})+$)/g,'.'));
async function calcula(list){
  const L=(l,n)=>fresh('est-'+l,EST.filter(x=>x[3]===l),n),qs=PRAC?L(0,1):[...L(1,1),...L(2,2),...L(3,2)],pts=new Map(list.map(p=>[p,0]));let n=0;
  for(const [q,ansV,unit,lvl] of qs){
    const any=/^En quin any/.test(q),N=v=>nEst(v,any),NU=v=>N(v)+(unit?' '+unit:''),pr=PRAC?'Pregunta de prova':'Pregunta '+(n+1)+' de '+qs.length;n++;
    info(pr+' · guanya qui s\'hi acosta més');
    body(`<div style="display:grid;gap:16px;justify-items:center"><div class="big" style="font-size:28px;color:#ffd166">${pr} · ${['fàcil','fàcil','mitjana','difícil'][lvl]}</div><div class="big" style="font-size:clamp(30px,3.6vw,52px);max-width:900px">${esc(q)}${unit?`<br><small style="font-size:26px;opacity:.7">(en ${esc(unit)})</small>`:''}</div></div>`);
    const ans=new Map(),lum=()=>foot(list,p=>ans.has(p)?'ok':'',p=>nPts(pts.get(p)));lum();
    mgAll(list,{g:'number',q,un:unit,any:any?1:0,secs:18});
    /* es pot canviar mentre falti algú: el mòbil no surt del teclat */
    listen((p,d)=>{if(d.a==='number'&&d.v!==''&&isFinite(+d.v)){ans.set(p,Math.round(+d.v));lum()}});
    list.filter(p=>p.bot).forEach(p=>setTimeout(()=>{if(ans.has(p))return;hit(p);
      const g=(Math.random()+Math.random()+Math.random()-1.5)/.5,k=lvl||1,e=Math.random()<[0,.3,.12,.05][k]?0:any?g*[0,3,9,20][k]:g*ansV*[0,.12,.22,.35][k];
      let v=Math.max(0,ansV+e);if(e&&!any&&v>=200){const m=10**(String(Math.round(v)).length-2);v=Math.round(v/m)*m}ans.set(p,any?Math.min(2026,Math.round(v)):Math.round(v));lum()},2500+Math.random()*9500));
    await timerBar(18000,()=>ans.size>=list.length);await sleep(300);stop();
    const dist=p=>Math.abs(ans.get(p)-ansV),ord=[...ans.keys()].sort((a,b)=>dist(a)-dist(b)),lloc=p=>ord.filter(o=>dist(o)<dist(p)).length;
    /* 3, 2 i 1 punts als tres que s'hi acosten més (a la mateixa distància, els mateixos punts) i 1 més si és exacte */
    const gua=new Map(list.map(p=>[p,ans.has(p)?Math.max(0,3-lloc(p))+(dist(p)?0:1):0]));list.forEach(p=>pts.set(p,pts.get(p)+gua.get(p)));
    mgAll(list,{g:'msg',msg:'Mira la tele!'});await linia(q,ansV,ans,N,NU,unit);
    list.forEach(p=>{const d=ans.has(p)?ans.get(p)-ansV:null;mg(p,{g:'msg',msg:'Era '+NU(ansV)+'. '+(d===null?'No has respost.':d===0?'Exacte!':'Has dit '+N(ans.get(p))+': '+NU(Math.abs(d))+(any?Math.abs(d)===1?' any':' anys':'')+(d>0?' de més.':' de menys.'))+(gua.get(p)?' +'+nPts(gua.get(p))+'.':'')+(PRAC?'':' En total, '+nPts(pts.get(p)))})});
    foot(list,p=>ans.has(p)&&!lloc(p)?'ok':'',p=>nPts(pts.get(p)));if(MG3D.P3)MG3D.P3.cheer(ord.filter(p=>!lloc(p)));
    await table(ord.map(p=>{const d=ans.get(p)-ansV;return{p,n:lloc(p)+1,txt:N(ans.get(p))+(d?' ('+(d>0?'+':'−')+N(Math.abs(d))+')':' · exacte!')+(gua.get(p)?' · '+nPts(gua.get(p)):'')}}).concat(list.filter(p=>!ans.has(p)).map(p=>({p,n:'–',txt:'no ha respost'}))),'Era '+NU(ansV),3600);
  }
  const ranked=rankBy(list,p=>pts.get(p));ranked.forEach(p=>p.mgLabel=nPts(pts.get(p)));return ranked;
}
/* la línia dels números: les cares al número que ha dit cadascú, i una fletxa que avança fins a la resposta */
async function linia(q,T,ans,N,NU,unit){
  const vs=[...new Set(ans.values())].sort((a,b)=>a-b),all=vs.concat(T).sort((a,b)=>a-b),qu=k=>all[Math.round((all.length-1)*k)],sp=Math.max(qu(.75)-qu(.25),Math.abs(T)*.02,2);
  /* qui se'n va molt lluny queda a la punta: si no, tots els altres quedarien enganxats */
  let lo=Math.max(all[0],Math.min(T,qu(.25)-2.5*sp)),hi=Math.min(all[all.length-1],Math.max(T,qu(.75)+2.5*sp));if(hi-lo<2){lo-=1;hi+=1}
  const X0=v=>8+84*(clamp(v,lo,hi)-lo)/(hi-lo),W=Math.min(1000,innerWidth*.72),fi=[],gr=vs.map(v=>{const ps=[...ans.keys()].filter(p=>ans.get(p)===v),t=(v<lo?'« ':'')+N(v)+(v>hi?' »':''),x=X0(v),w=Math.max(58+(ps.length-1)*42,t.length*14)/W*100+1;let r=0;while((fi[r]||[]).some(o=>Math.abs(o.x-x)<(o.w+w)/2))r++;(fi[r]=fi[r]||[]).push({x,w});return{v,ps,t,x,r}});
  const gran=fi.length<4,cara=gran?52:38,F=cara+26,H=Math.max(1,fi.length)*F;
  body(`<div style="display:grid;gap:10px;justify-items:center;width:100%"><div class="big" style="font-size:28px;max-width:900px">${esc(q)}</div><div id="lnT" class="big" style="font-size:52px;color:#ffd166">?</div>
    <div style="position:relative;width:${W}px;height:${H+44}px">${gr.map((o,i)=>`<div id="lnG${i}" style="position:absolute;left:${o.x}%;bottom:${40+o.r*F}px;transform:translateX(-50%);display:grid;justify-items:center;font:400 22px/24px 'Titols';white-space:nowrap;transition:color .3s"><span style="display:flex">${o.ps.map((p,k)=>`<span style="margin-left:${k?-10:0}px">${headHTML(p,cara)}</span>`).join('')}</span>${o.t}</div>${o.r?`<i style="position:absolute;left:${o.x}%;bottom:32px;width:2px;height:${o.r*F+6}px;background:rgba(255,255,255,.3)"></i>`:''}`).join('')}
      <div style="position:absolute;left:0;right:0;bottom:24px;height:10px;border-radius:9px;background:rgba(255,255,255,.3)"><i id="lnB" style="display:block;height:100%;width:0;border-radius:9px;background:#ffd166"></i></div>
      <div id="lnF" style="position:absolute;left:0;bottom:-4px;transform:translateX(-50%);width:0;height:0;border:13px solid transparent;border-bottom:22px solid #ffd166;border-top:0"></div></div></div>`);
  await sleep(1300);let tk=0;const xT=X0(T);
  await loop(2200,(dt,el)=>{const u=Math.min(1,el/2150),k=1-(1-u)**3,x=xT*k,e=$('#lnF');if(!e)return false;e.style.left=x+'%';$('#lnB').style.width=x+'%';$('#lnT').textContent=N(x<8?Math.round(lo):Math.round(lo+(x-8)/84*(hi-lo)));if(x-tk>6){tk=x;X.sfx('tick')}});
  if($('#lnT'))$('#lnT').textContent=NU(T);const m=Math.min(...vs.map(v=>Math.abs(v-T)));gr.forEach((o,i)=>{const e=$('#lnG'+i);if(e&&Math.abs(o.v-T)===m)e.style.color='#4be05c'});X.sfx('good');await sleep(1700);
}

/* =============== 7. PINTURILLO =============== */
/* dibuixos: cada peça es traça i després s'omple de color. p=path, c=cercle "cx cy r", e=el·lipse "cx cy rx ry" */
const DRAW=[
  {w:['bolet','seta'],d:[['p','M82 110H118L126 178H74Z','#fff3e0'],['p','M34 114C34 44 166 44 166 114Z','#ff5a5f'],['c','100 80 12','#ffffff'],['c','66 94 9','#ffffff'],['c','136 94 9','#ffffff']]},
  {w:['globus'],d:[['p','M100 142C94 158 108 166 100 190',null],['e','100 78 46 56','#ff5a5f'],['p','M100 134L90 146H110Z','#ff5a5f'],['e','84 58 8 14','#ffc2c4']]},
  {w:['paraigua','paraigües'],d:[['p','M100 100V166Q100 182 86 182Q74 182 74 168',null],['p','M24 104C24 26 176 26 176 104Q163 90 150 104Q125 88 100 104Q75 88 50 104Q37 90 24 104Z','#3a86ff'],['p','M100 46V30',null]]},
  {w:['gat','gatet'],d:[['p','M52 70L56 26L86 50Z','#f4a259'],['p','M148 70L144 26L114 50Z','#f4a259'],['e','100 102 58 54','#f4a259'],['c','78 92 8','#6cbf5a'],['c','122 92 8','#6cbf5a'],['p','M92 110H108L100 120Z','#ff8fab'],['p','M100 120Q92 134 80 126M100 120Q108 134 120 126M58 112L20 104M58 122L20 128M142 112L180 104M142 122L180 128',null]]},
  {w:['llapis','llapiç'],d:[['p','M40 78H138V118H40Z','#ffc93c'],['p','M138 78L176 98L138 118Z','#f4d9b0'],['p','M164 91L176 98L164 105Z','#1f2d3d'],['p','M24 78H40V118H24Z','#ff8fab'],['p','M40 98H138',null]]},
  {w:['espelma','vela'],d:[['p','M76 84H124V176H76Z','#fff3b0'],['p','M100 84V68',null],['p','M100 20C122 46 116 68 100 68C84 68 78 46 100 20Z','#ff9d3c'],['p','M56 176H144V190H56Z','#b0bec5']]},
  {w:['ulleres'],d:[['c','58 104 34','#c8f0fc'],['c','142 104 34','#c8f0fc'],['p','M92 100Q100 90 108 100M24 100L12 84M176 100L188 84',null]]},
  {w:['pizza'],d:[['p','M30 50Q100 16 170 50L100 184Z','#ffd166'],['p','M30 50Q100 16 170 50L164 64Q100 32 36 64Z','#d98c4a'],['c','82 78 11','#ff5a5f'],['c','122 82 11','#ff5a5f'],['c','100 122 11','#ff5a5f']]},
  {w:['clau','claus'],d:[['c','56 100 32','#ffc93c'],['c','56 100 12','#fffdf6'],['p','M88 92H180V108H170V126H156V108H146V120H132V108H88Z','#ffc93c']]},
  {w:['lluna'],d:[['p','M122 24A78 78 0 1 0 172 142A64 64 0 0 1 122 24Z','#ffe08a'],['c','66 96 7',null],['c','88 142 9',null],['c','160 50 3','#ffd166'],['c','178 84 3','#ffd166']]},
  {w:['ninot de neu','ninot','ninot de nadal'],d:[['c','100 142 46','#ffffff'],['c','100 74 32','#ffffff'],['p','M72 46H128V54H72ZM82 46V18H118V46Z','#1f2d3d'],['c','90 68 3','#1f2d3d'],['c','110 68 3','#1f2d3d'],['p','M100 76L130 82L100 86Z','#ff9d3c'],['c','100 124 3','#1f2d3d'],['c','100 144 3','#1f2d3d'],['p','M56 128L24 104M144 128L176 104',null]]},
  {w:['vaixell','barca','barco','veler'],d:[['p','M100 24V128',null],['p','M106 30L160 118H106Z','#ffffff'],['p','M94 44L50 118H94Z','#ff5a5f'],['p','M30 128H170L146 166H54Z','#8a5a2b'],['p','M10 172Q28 160 46 172T82 172T118 172T154 172T190 172',null]]},
  {w:['coet','cohet','cohete','nau','nau espacial','cohetes'],d:[['p','M100 20C130 50 135 110 125 150H75C65 110 70 50 100 20Z','#f2f2f2'],['p','M100 20C112 32 118 42 120 50H80C82 42 88 32 100 20Z','#ff5a5f'],['c','100 82 14','#5bc0eb'],['p','M75 118L48 165L78 150Z','#ff5a5f'],['p','M125 118L152 165L122 150Z','#ff5a5f'],['p','M84 152Q100 205 116 152Z','#ffb400'],['p','M92 152Q100 180 108 152Z','#ff7a1a']]},
  {w:['far','faro'],d:[['p','M20 178Q40 168 60 178T100 178T140 178T180 178V195H20Z','#19b5c9'],['p','M80 172L90 62H110L120 172Z','#ffffff'],['p','M84 138H116L118 154H82Z','#ff5a5f'],['p','M87 100H113L115 116H85Z','#ff5a5f'],['p','M88 40H112V62H88Z','#ffd166'],['p','M84 40L100 20L116 40Z','#ff5a5f'],['p','M88 51L38 34L38 68Z','#fff3b0'],['p','M112 51L162 34L162 68Z','#fff3b0']]},
  {w:['cactus'],d:[['p','M70 150H130L122 186H78Z','#d98c4a'],['p','M88 150V62Q100 38 112 62V150Z','#3cb35c'],['p','M88 112H72Q60 112 60 100V80Q60 70 68 70Q76 70 76 80V96H88Z','#3cb35c'],['p','M112 96H128Q140 96 140 84V64Q140 54 132 54Q124 54 124 64V80H112Z','#3cb35c'],['c','100 52 7','#ff8fab'],['p','M95 82l-5-2M105 102l5-2M95 126l-5 2M105 70l5-2',null]]},
  {w:['pop','pulpo','polp'],d:[['p','M70 98C60 130 84 140 66 168','#b388ff'],['p','M88 100C84 136 102 142 90 172','#b388ff'],['p','M112 100C116 136 98 142 110 172','#b388ff'],['p','M130 98C140 130 116 140 134 168','#b388ff'],['p','M58 102C50 38 150 38 142 102Z','#b388ff'],['c','84 80 7','#1f2d3d'],['c','116 80 7','#1f2d3d'],['p','M88 94Q100 104 112 94',null]]},
  {w:['castell','castillo'],d:[['p','M50 100H150V172H50Z','#c9d6dc'],['p','M50 100V88H62V100H74V88H86V100H98V88H110V100H122V88H134V100H150V88',null],['p','M28 172V70H60V172Z','#b0bec5'],['p','M140 172V70H172V172Z','#b0bec5'],['p','M24 70L44 32L64 70Z','#ff5a5f'],['p','M136 70L156 32L176 70Z','#ff5a5f'],['p','M86 172V136Q100 118 114 136V172Z','#8a5a2b'],['p','M44 32V14L60 20L44 26','#ffd166'],['p','M156 32V14L172 20L156 26','#ffd166']]},
  {w:['tortuga'],d:[['p','M55 128Q50 152 62 152Q72 152 70 128Z','#9be38b'],['p','M130 128Q128 152 140 152Q152 152 146 128Z','#9be38b'],['p','M40 130C40 66 160 66 160 130Z','#3cb35c'],['p','M70 130L80 100L100 90L120 100L130 130M80 100L100 116L120 100M100 116V130',null],['c','172 116 14','#9be38b'],['c','176 112 2.5','#1f2d3d'],['p','M40 126L24 134L40 136Z','#9be38b']]},
  {w:['hamburguesa','burger','hamburger'],d:[['p','M40 96C40 48 160 48 160 96Z','#f4a259'],['p','M38 100Q50 92 62 100T86 100T110 100T134 100T162 100V108H38Z','#6cbf5a'],['p','M42 108H158L140 124L120 110L100 126L80 110L60 124Z','#ffd166'],['p','M40 118H160V136Q160 142 154 142H46Q40 142 40 136Z','#7a4a1e'],['p','M40 146H160V158Q160 168 150 168H50Q40 168 40 158Z','#f4a259'],['c','80 70 2.5','#fff'],['c','100 62 2.5','#fff'],['c','120 70 2.5','#fff'],['c','96 80 2.5','#fff'],['c','132 82 2.5','#fff'],['c','66 84 2.5','#fff']]},
  {w:['pingüí','pinguino','pinguins'],d:[['p','M56 100Q38 132 60 152Z','#1f2d3d'],['p','M144 100Q162 132 140 152Z','#1f2d3d'],['e','100 110 45 66','#1f2d3d'],['e','100 124 30 48','#ffffff'],['c','88 76 7','#ffffff'],['c','112 76 7','#ffffff'],['c','89 77 3','#1f2d3d'],['c','111 77 3','#1f2d3d'],['p','M90 88L110 88L100 102Z','#ffb400'],['p','M76 174Q88 186 100 174Z','#ffb400'],['p','M100 174Q112 186 124 174Z','#ffb400']]},
  {w:['guitarra','guitarres'],d:[['p','M100 94C78 94 72 114 82 124C54 132 58 176 100 179C142 176 146 132 118 124C128 114 122 94 100 94Z','#d98c4a'],['c','100 144 11','#5e3d27'],['p','M95 98V30H105V98Z','#8a5a2b'],['p','M91 30V10H109V30Z','#5e3d27'],['p','M86 164H114',null],['p','M98 30V164M102 30V164',null]]},
  {w:['dinosaure','dinosaurio','dino','trex','t rex','tiranosaure'],d:[['p','M40 140Q60 120 80 120L90 80Q95 55 125 55Q150 55 155 75L150 90L120 92L118 110Q130 130 120 150L125 175H110L105 155H85L82 175H68L70 150Q50 150 40 140Z','#6cbf5a'],['c','135 68 4','#1f2d3d'],['p','M118 112L132 118L126 126',null],['p','M128 90L131 96L134 90L137 96L140 90',null],['p','M92 78L84 68L96 73M98 64L94 52L104 59M108 58L108 46L116 55','#ffd166']]},
  {w:['bicicleta','bici'],d:[['c','52 138 30','#ffffff'],['c','148 138 30','#ffffff'],['c','52 138 4','#1f2d3d'],['c','148 138 4','#1f2d3d'],['p','M52 138L86 88H134L148 138M86 88L108 138L134 88M108 138H52',null],['p','M78 78H98','#ff5a5f'],['p','M134 88L128 66H146','#ff5a5f']]},
  {w:['platja','sol i platja'],d:[['p','M0 150Q50 140 100 150T200 150V200H0Z','#19b5c9'],['p','M0 170H200V200H0Z','#f4d48c'],['c','100 80 32','#ffd166'],['p','M100 32V14M100 128V146M52 80H34M148 80H166M66 46L54 34M134 46L146 34M66 114L54 126M134 114L146 126',null],['p','M86 76a4 4 0 1 0 1 0M114 76a4 4 0 1 0 1 0M86 92Q100 104 114 92',null]]},
{w:['casa','caseta','casa'],d:[['p','M40 100L100 45L160 100Z','#ff5a5f'],['p','M50 100H150V175H50Z','#ffd166'],['p','M88 175V135H112V175Z','#8a5a2b'],['p','M62 115H82V135H62Z','#5bc0eb'],['p','M118 115H138V135H118Z','#5bc0eb'],['p','M125 70V45H140V82Z','#b0bec5']]},
  {w:['arbre','pomera','arbol'],d:[['p','M90 190V120H110V190Z','#8a5a2b'],['c','100 85 50','#3cb35c'],['c','70 100 28','#2e9e4f'],['c','132 100 28','#2e9e4f'],['c','85 70 6','#ff5a5f'],['c','120 90 6','#ff5a5f']]},
  {w:['peix','pez','peixos'],d:[['e','95 100 55 32','#ffb400'],['p','M148 100L185 70V130Z','#f77f00'],['c','68 92 7','#ffffff'],['c','68 92 3','#1f2d3d'],['p','M90 80Q100 100 90 120',null],['p','M40 108Q50 114 58 108',null]]},
  {w:['gelat','helado','gelats','cucurull'],d:[['p','M70 105L100 185L130 105Z','#e0a96d'],['c','100 92 32','#ff8fab'],['c','100 55 26','#fff3b0'],['c','100 30 7','#ff5a5f'],['p','M80 120L120 140M85 140L115 125',null]]},
  {w:['sol','sun'],d:[['c','100 100 40','#ffd166'],['p','M100 20V45M100 155V180M20 100H45M155 100H180M43 43L61 61M139 139L157 157M157 43L139 61M61 139L43 157',null],['c','86 92 4','#1f2d3d'],['c','114 92 4','#1f2d3d'],['p','M84 112Q100 126 116 112',null]]},
  {w:['cotxe','coche','cotxes','auto'],d:[['p','M30 140V115Q30 105 45 105L65 80Q72 72 85 72H120Q132 72 140 82L158 105Q172 106 172 118V140Z','#3a86ff'],['p','M72 103L86 84H112V103Z','#c8f0fc'],['p','M120 84H134L148 103H120Z','#c8f0fc'],['c','62 142 16','#1f2d3d'],['c','140 142 16','#1f2d3d'],['c','62 142 6','#b0bec5'],['c','140 142 6','#b0bec5']]}
];
/* =============== utilitats per a proves amb llenç =============== */
const HIMG={};
function headImg(p){const c=charOf(p);if(!c)return null;if(!HIMG[c.id]){const i=new Image();i.src=c.round;HIMG[c.id]=i}return HIMG[c.id].complete&&HIMG[c.id].naturalWidth?HIMG[c.id]:null}
function canvas(){body('<canvas id="cv" style="width:100%;height:100%;display:block;object-fit:contain"></canvas>');const c=$('#cv'),d=Math.min(2,devicePixelRatio||1);c.width=c.clientWidth*d;c.height=c.clientHeight*d;const g=c.getContext('2d');g.scale(d,d);return {c,g,W:c.clientWidth,H:c.clientHeight}}
const loop=(ms,fn)=>new Promise((res,rej)=>{const e=EPOCH,t0=performance.now();let last=t0;const f=now=>{if(e!==EPOCH){rej(SKIP);return}const dt=Math.max(0,Math.min(.05,(now-last)/1000));last=now;const el=now-t0;if(fn(dt,el)===false||el>=ms){res();return}requestAnimationFrame(f)};requestAnimationFrame(f)});

/* =============== 12. DIBUIXA TU =============== */
const WORDS=['efecte dòmino','apagada','tsunami','embussament','jet lag','selfie','wifi','fotosíntesi','gol en pròpia porta','eclipsi solar','festa sorpresa','casa encantada','ciutat submarina','carrera de relleus','mal de cap','atracament','pícnic','ressaca','tempesta de neu','terratrèmol','allau','naufragi','abducció','reciclatge','gravetat','camuflatge','hibernació','migració','evolució','eco','reflex al mirall','ombra','miratge','arc de Sant Martí doble','llum de lluna','posta de sol','marea alta','vertigen','insomni','al·lèrgia','esternut','singlot','pessigolles','calfreds','gelosia','enveja','vergonya','nostàlgia','sorpresa','por a les altures','claustrofòbia','cita a cegues','primer petó','comiat de solter','embaràs','jubilació','herència','mudança','entrevista de feina','examen final','graduació','casament','divorci','funeral víking','coronació','revolució','vaga','manifestació','eleccions','frontera','duana','passaport','esclavitud','democràcia','monopoli','inflació','hipoteca','loteria','casino','borsa','criptomoneda','influencer','streamer','youtuber','fake news','spoiler','meme','emoji','hashtag','captcha','clau USB','núvol (informàtic)','realitat virtual','intel·ligència artificial','robot aspirador','dron','patinet elèctric','semàfor intel·ligent'];
/* tres nivells segons el que costa de dibuixar: qui dibuixa en tria una de cada */
const PINT=[
  'casa sol arbre flor gat gos peix poma cotxe lluna núvol avió cor clau dau mà ull nas orella dent bolet cactus castell cargol globus ulleres gelat pizza pastís pilota rellotge escala serp cuc papallona tortuga elefant girafa conill porc plàtan cirera pastanaga barret gorra samarreta mitjó sabata paraigua bombeta espelma corona llapis llibre tassa ampolla barca vaixell tren bicicleta coet muntanya illa pont palmera llamp roda espasa guitarra fantasma tisores regal robot iglú piruleta quadre corda anell telèfon televisor porta'.split(' ').concat('ou ferrat','arc de Sant Martí'),
  'abella aranya arpa balena banyera bigoti bruixa bufanda cadenat cafetera camell campana cangur cavall cistella cocodril croissant cullera forquilla drac dinosaure dutxa endoll eriçó escombra esquelet estel far flamenc foguera formatge formiga granota gira-sol hamburguesa helicòpter imant lupa maduixa maleta medusa mirall monopatí motxilla mussol ninot niu ocell ovella patinet petxina pingüí pinta pinya pinzell pirata pop porró raïm ratolí ratpenat rosa semàfor síndria sirena sobre sofà tambor tauró tenda trompeta unicorn vaca xemeneia ànec àncora volcà calavera escut dofí cranc castanya sandvitx torrada piràmide tractor tobogan zebra'.split(' '),
  'aspiradora astronauta bomber calaix carretó cometa cuiner eclipsi espantaocells esquirol grapadora gronxador grua hamaca jardí mag malabarista molinet pagès pallasso paracaigudes pissarra planxa raqueta submarí termòmetre tireta tornado tsunami vampir ventilador xiulet xurro calçot gegant extraterrestre ambulància bàscula bústia congelador despertador hipopòtam karaoke coala mosquit panera tió dentista pícnic'.split(' ').concat('nau espacial','avet de Nadal','canya de pescar','Caputxeta Vermella','os panda','pa amb tomàquet','muntanya russa')];
/* respostes que també valen */
const SYN={'plàtan':['banana'],televisor:['tele','televisio','tv'],'telèfon':['mobil'],cotxe:['auto'],barca:['bot','vaixell'],vaixell:['barco','barca','creuer'],bicicleta:['bici'],coet:['nau','nau espacial'],'nau espacial':['nau','coet','ovni'],estel:['cometa','estrella'],cometa:['estel','estrella fugaç'],llamp:['raig','llampec'],'arc de Sant Martí':['arc','arc iris'],'mà':['ma','ma oberta'],ull:['ulls'],quadre:['pintura'],gorra:['barret'],barret:['gorra'],piruleta:['xupa xup','caramel'],'avet de Nadal':['arbre de nadal','avet'],'ou ferrat':['ou'],pilota:['bola','balo'],'pastís':['tarta'],sabata:['sabates','bamba'],escombra:['escoba'],'monopatí':['skate'],patinet:['patinete'],dinosaure:['dino'],hamburguesa:['burger'],'sofà':['sillo'],'ratolí':['rata'],ninot:['nino'],calavera:['crani'],esquelet:['esquelets','ossos'],sandvitx:['entrepa','bocata'],foguera:['foc','fogata'],drac:['dragon'],pop:['polp'],'ànec':['anec'],'síndria':['meló d\'aigua'],extraterrestre:['alien','marcia'],mag:['magia','mago'],hamaca:['gandula'],panera:['cistella'],cistella:['panera','cistell'],congelador:['nevera'],coala:['koala'],'os panda':['panda'],'pa amb tomàquet':['pa amb tomata'],'Caputxeta Vermella':['caputxeta'],'canya de pescar':['canya'],tornado:['huraca','remoli'],tsunami:['ona','onada'],gronxador:['gronxadors'],despertador:['rellotge'],'tió':['tio de nadal','caga tio'],pallasso:['clown'],tenda:['tenda de campanya'],xurro:['xurros'],calçot:['ceba'],castell:['castells'],'muntanya russa':['muntanyes russes'],'gira-sol':['gira sol'],'iglú':['iglu'],pagès:['granger'],submarí:['submari']};
/* 'ok' si és la paraula (amb article, en plural o un sinònim), 'quasi' si només falla una lletra o dues, i res si no */
const llev=(a,b)=>{let r=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){let q=r[0];r[0]=i;for(let j=1;j<=b.length;j++){const t=r[j];r[j]=Math.min(r[j]+1,r[j-1]+1,q+(a[i-1]===b[j-1]?0:1));q=t}}return r[b.length]};
function encert(v,word,alt){
  const net=x=>norm(String(x).replace(/-/g,' ')).replace(/\s+/g,' ').replace(/^(un|una|uns|unes|el|la|els|les) (?=.)/,''),a=net(v);if(!a)return'';
  const junt=x=>x.replace(/ /g,''),w=net(word),ok=[w].concat((alt||[]).concat(SYN[word]||[]).map(net));
  if(ok.some(x=>junt(x)===junt(a)||(x.length>2&&sing(x)===sing(a)||x===a.replace(/ns$/,''))))return'ok';
  return w.length>3&&llev(junt(a),junt(w))<=(w.length>5?2:1)?'quasi':'';
}
const PAPER='#fffdf6';
/* un traç sencer {c,w,p}, a qualsevol mida: serveix per a la tele i per al mòbil */
function tracat(g,q,W,H,k){const p=q.p;if(!p.length)return;g.strokeStyle=g.fillStyle=q.c;g.lineWidth=q.w*k;g.beginPath();g.arc(p[0][0]*W,p[0][1]*H,g.lineWidth/2,0,7);g.fill();if(p.length<2)return;g.beginPath();g.moveTo(p[0][0]*W,p[0][1]*H);p.forEach(e=>g.lineTo(e[0]*W,e[1]*H));g.stroke()}
async function dibuixa(list){
  const pts=new Map(list.map(p=>[p,0])),hum=list.filter(p=>!p.bot),order=PRAC&&hum.length?[hum[(PRAC.k=(PRAC.k??-1)+1)%hum.length]]:shuffle(list).slice(0,PRAC?1:99),used=new Set(),gal=[];let n=0; /* a la prova, un sol dibuix; cada volta dibuixa algú diferent */
  const nova=l=>{let w;for(let i=0;i<8;i++){w=fresh('pint'+l,PINT[l],1)[0];if(!used.has(norm(w)))break}return w};
  for(const dr of order){
    n++;let botDraw=null,word=null,lvl=0;
    if(dr.bot){botDraw=pickOne(DRAW.filter(d=>!used.has(norm(d.w[0]))));word=botDraw.w[0]}
    else{ /* el dibuixant tria entre una de fàcil, una de mitjana i una de difícil (10 s; si no tria, la fàcil) */
      const ops=[0,1,2].map(nova);let ch=-1;if(MG3D.P3)MG3D.P3.painter(dr);info('Ronda '+n+' de '+order.length);
      body(`<div class="big" style="font-size:clamp(34px,4vw,56px);padding-left:2.2em">${esc(dr.name)}<br>tria què dibuixarà... ✏️</div>`);
      list.filter(p=>p!==dr).forEach(p=>mg(p,{g:'msg',msg:dr.name+' està triant què dibuixarà ✏️'}));
      mg(dr,{g:'choice',title:'Tria què vols dibuixar',opts:ops.map((w,i)=>({id:String(i),name:w+['  · fàcil','  · mitjana','  · difícil, +1 punt'][i]}))});
      listen((p,d)=>{if(p===dr&&d.a==='choice'&&ops[+d.v]&&ch<0)ch=+d.v});
      const tc=Date.now();while(ch<0&&Date.now()-tc<10000)await sleep(150);stop();lvl=Math.max(0,ch);word=ops[lvl]}
    used.add(norm(word));
    if(MG3D.P3)MG3D.P3.painter(dr);info('Ronda '+n+' de '+order.length+' · dibuixa '+dr.name+'! Els altres, endevineu');foot(list,p=>p===dr?'ok':'',p=>nPts(pts.get(p)));
    body(`<div style="display:grid;grid-template-columns:minmax(0,1fr);justify-items:center;gap:10px;width:100%"><canvas id="dc" width="900" height="600" style="width:720px;aspect-ratio:3/2;background:${PAPER};border-radius:24px;box-shadow:0 10px 0 rgba(0,0,0,.3)"></canvas></div>`);
    const c=$('#dc'),g=c.getContext('2d');g.lineCap='round';g.lineJoin='round';
    let S=[],live=true,full=null; /* S: els traços, per poder-los desfer */
    const got=new Map(),t0=Date.now(),D=PRAC?20000:list.length>=6?30000:40000,k=Math.floor(Math.random()*1e9),of=list.length-1,secs=()=>Math.max(1,Math.ceil((D-(Date.now()-t0))/1000));
    /* pista: quantes lletres té, i cada 10 s se'n destapa una */
    const lletra=ch=>/[ -]/.test(ch),shown=new Set();const hintEl=document.createElement('div');hintEl.style.cssText="position:fixed;right:6.6vw;top:8vh;z-index:5;background:#fff;border-radius:16px;padding:.7vw .8vw;box-shadow:0 5px 0 rgba(0,0,0,.2);font:400 "+Math.max(1.1,Math.min(2.4,15.5/(.85*Math.max(...word.split(' ').map(x=>x.length))))).toFixed(2)+"vw/1.2 'Titols',sans-serif;letter-spacing:.25em;color:#1f2d3d;text-align:center;max-width:17.5vw;box-sizing:border-box";
    const tapada=()=>[...word].map((ch,i)=>ch===' '?'\u00a0':lletra(ch)||shown.has(i)?ch.toUpperCase():'_').join(''),drawHint=()=>{hintEl.textContent=tapada().replace(/\u00a0/g,' ')};drawHint();$('#mg').appendChild(hintEl);
    const hintIv=setInterval(()=>{const left=[...word].map((ch,i)=>i).filter(i=>!shown.has(i)&&!lletra(word[i]));if(left.length>2){shown.add(left[Math.floor(Math.random()*left.length)]);drawHint();X.sfx('tick')}},10000);
    const llapis=()=>mg(dr,{g:'drawer',word,k,secs:secs(),fet:got.size,of}); /* amb la mateixa k, el mòbil només canvia el recompte: no toca el dibuix */
    const bo=p=>{got.set(p,Date.now());X.sfx('good');foot(list,q=>q===dr||got.has(q)?'ok':'',q=>nPts(pts.get(q)));if(!dr.bot)llapis()};
    llapis();
    list.filter(p=>p!==dr).forEach(p=>mg(p,{g:'text',title:'Què dibuixa '+dr.name+'?',secs:secs()}));
    listen((p,d)=>{
      if(p===dr&&d.a==='stroke'&&d.v){const v=d.v;
        if(v.clear||v.undo){if(v.clear)S=[];else S.pop();g.clearRect(0,0,900,600);S.forEach(q=>tracat(g,q,900,600,1.5));return}
        const ps=v.p||[];if(!ps.length)return;let q=S[S.length-1];
        if(v.n||!q){q={c:v.c||'#1f2d3d',w:v.w||8,p:ps.slice()};S.push(q);tracat(g,q,900,600,1.5)}else{tracat(g,{c:q.c,w:q.w,p:[q.p[q.p.length-1]].concat(ps)},900,600,1.5);q.p.push(...ps)}
        const l=ps[ps.length-1];if(MG3D.P3)MG3D.P3.stroke(l[0],l[1]);return}
      if(p!==dr&&d.a==='text'&&!got.has(p)){const e=encert(d.v,word,botDraw&&botDraw.w),v='«'+String(d.v).slice(0,20)+'»';
        if(e==='ok'){bo(p);mg(p,{g:'msg',msg:'Correcte! Has estat '+(['el primer','el segon','el tercer'][got.size-1]||'el número '+got.size)})}
        else mg(p,{g:'text',title:e?'Quasi! '+v+' s\'hi assembla molt':'No és '+v+'... prova una altra!',secs:secs()})}
    });
    if(botDraw){ /* el bot dibuixa amb el dibuix preparat */
      const img=new Image();const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="600" height="600">${botDraw.d.map(([t,a,f])=>t==='c'?`<circle cx="${a.split(' ')[0]}" cy="${a.split(' ')[1]}" r="${a.split(' ')[2]}" fill="${f||'none'}" stroke="#1f2d3d" stroke-width="4"/>`:t==='e'?`<ellipse cx="${a.split(' ')[0]}" cy="${a.split(' ')[1]}" rx="${a.split(' ')[2]}" ry="${a.split(' ')[3]}" fill="${f||'none'}" stroke="#1f2d3d" stroke-width="4"/>`:`<path d="${a}" fill="${f||'none'}" stroke="#1f2d3d" stroke-width="4" stroke-linecap="round"/>`).join('')}</svg>`;
      const fins=u=>{g.clearRect(0,0,900,600);g.save();g.beginPath();g.rect(150,0,600*u,600);g.clip();g.drawImage(img,150,0,600,600);g.restore()};
      img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);img.onload=()=>{full=()=>fins(1);let q=0;const iv=setInterval(()=>{if(!live){clearInterval(iv);return}q++;if(MG3D.P3)MG3D.P3.stroke(q/12,Math.random());fins(q/12);if(q>=12)clearInterval(iv)},1200)};
    }
    list.filter(p=>p.bot&&p!==dr).forEach(p=>{if(Math.random()<[.75,.6,.45][lvl])setTimeout(()=>{if(live&&!got.has(p)){hit(p);bo(p)}},6000+Math.random()*(D-9000))});
    await timerBar(D,()=>got.size>=of);live=false;stop();clearInterval(hintIv);hintEl.remove();if(full)full();
    /* 3 punts el primer, 2 el segon i 1 la resta; qui dibuixa, fins a 3 segons quanta gent ho encerta, i 1 més si era difícil */
    const gua=new Map(list.map(p=>[p,0]));[...got.keys()].forEach((p,i)=>gua.set(p,Math.max(1,3-i)));if(got.size)gua.set(dr,Math.max(1,Math.round(3*got.size/of))+(lvl===2?1:0));
    list.forEach(p=>pts.set(p,pts.get(p)+gua.get(p)));
    {const o=document.createElement('canvas');o.width=600;o.height=400;const h=o.getContext('2d');h.fillStyle=PAPER;h.fillRect(0,0,600,400);h.drawImage(c,0,0,600,400);gal.push({p:dr,word,src:o.toDataURL('image/png')})}
    $('#dc').parentNode.style.zoom=1; /* el dibuix torna a la mida d'abans: a dalt hi va la paraula i a baix els punts */
    /* la paraula es destapa lletra a lletra, i després els punts */
    $('#mgBody').insertAdjacentHTML('beforeend',`<div class="big" id="dEra" style="position:absolute;top:8px;background:#ffc93c;color:#1f2d3d;border-radius:20px;padding:4px 30px;font-size:44px;letter-spacing:.08em;white-space:nowrap"></div>`);
    const era=()=>{const e=$('#dEra');if(e)e.textContent=tapada()};era();await sleep(350);
    for(let i=0;i<word.length;i++)if(!shown.has(i)&&!lletra(word[i])){shown.add(i);era();X.sfx('tick');await sleep(Math.min(130,1200/word.length))}
    X.sfx(got.size?'fanfare':'bad');
    $('#mgBody').insertAdjacentHTML('beforeend',`<div style="position:absolute;bottom:10px;display:flex;gap:10px;justify-content:center">${got.size?[dr,...got.keys()].map(p=>`<span style="display:flex;align-items:center;gap:8px;background:${p===dr?'#ff8fab':'#2ec4b6'};color:#1f2d3d;border:4px solid #1f2d3d;border-radius:99px;padding:3px 16px 3px 4px;font:400 28px 'Titols'">${headHTML(p,42)}+${gua.get(p)}</span>`).join(''):`<span style="background:#1f2d3d;border-radius:99px;padding:6px 22px;font:400 26px 'Titols'">Ningú no ho ha encertat!</span>`}</div>`);
    list.forEach(p=>mg(p,{g:'msg',msg:'Era: '+word+'. '+(gua.get(p)?'+'+nPts(gua.get(p))+'. ':'')+(PRAC?'':'En total, '+nPts(pts.get(p)))}));
    foot(list,q=>got.size&&(q===dr||got.has(q))?'ok':'bad',q=>nPts(pts.get(q)));await sleep(3000);
  }
  if(!PRAC&&gal.length>1){ /* galeria: tots els dibuixos de la partida */
    const cols=gal.length===4?2:3,h=gal.length<4?22:15;info('La galeria');mgAll(list,{g:'msg',msg:'Mireu quina galeria!'});
    body(`<div style="display:grid;gap:1.4vh;justify-items:center;align-content:center;height:100%"><div class="big" style="font-size:40px">La galeria</div><div style="display:grid;grid-template-columns:repeat(${cols},auto);gap:1.4vh 2vw;justify-content:center">${gal.map((o,i)=>`<div class="gq" style="opacity:0;display:grid;justify-items:center;gap:4px"><img src="${o.src}" alt="" style="height:${h}vh;aspect-ratio:3/2;border-radius:10px;border:5px solid #ffc93c;box-sizing:border-box"><span style="display:flex;align-items:center;gap:8px;font:400 22px 'Titols'">${headHTML(o.p,28)}${esc(o.word)}</span></div>`).join('')}</div></div>`);
    for(const e of document.querySelectorAll('.gq')){e.style.opacity=1;e.animate([{transform:'scale(.6) rotate(-6deg)',opacity:0},{transform:'none',opacity:1}],{duration:300,easing:'cubic-bezier(.3,1.5,.5,1)'});X.sfx('tick');await sleep(380)}
    await sleep(3800);
  }
  const ranked=rankBy(list,p=>pts.get(p));ranked.forEach(p=>p.mgLabel=nPts(pts.get(p)));return ranked;
}

/* =============== MENTIDER =============== */
const HINT={platja:'estiu',gat:'casa',pizza:'sopar',guitarra:'música',avió:'viatge',cafè:'energia',futbol:'equip',neu:'hivern',cervesa:'estiu',sol:'cel',tren:'viatge',poma:'arbre',Nadal:'desembre',bicicleta:'roda',mar:'aigua',dutxa:'casa',hospital:'salut',cine:'cap de setmana',pluja:'núvol',lleó:'animal',xocolata:'llaminadura',escola:'llibres',bosc:'verd',rei:'història',Instagram:'mòbil',vampir:'por',sofà:'casa',gelat:'fred',pilot:'altura',bolígraf:'paper',muntanya:'caminar',taxi:'ciutat',festa:'nit',mòbil:'butxaca',dentista:'consulta',bombers:'urgència'};
const LIAR=[
  ['platja','piscina',['sorra','onades','tovallola'],['gespa','trampolí','clor']],
  ['gat','gos',['miola','bigotis','esgarrapa'],['borda','passeig','os']],
  ['pizza','hamburguesa',['forn','formatge','italiana'],['pa','carn','patates']],
  ['guitarra','violí',['cordes','acords','pua'],['arc','orquestra','cordes']],
  ['avió','helicòpter',['aeroport','ales','pilot'],['hèlix','rescat','pilot']],
  ['cafè','te',['matí','tassa','negre'],['tassa','bossa','herbes']],
  ['futbol','rugbi',['porteria','gol','pilota'],['melé','oval','pilota']],
  ['neu','gel',['blanc','esquí','fred'],['patinar','glaçó','fred']],
  ['cervesa','vi',['escuma','canya','bar'],['raïm','copa','celler']],
  ['sol','lluna',['calor','dia','estiu'],['nit','fases','estrelles']],
  ['tren','metro',['via','estació','vagó'],['subterrani','parada','vagó']],
  ['poma','pera',['vermella','Newton','mossegada'],['verda','forma','fruita']],
  ['Nadal','Cap d\'Any',['regals','tió','pessebre'],['raïm','campanades','festa']],
  ['bicicleta','moto',['pedals','cadena','casc'],['motor','gasolina','casc']],
  ['mar','riu',['sal','vaixell','blau'],['pont','aigua','corrent']],
  ['dutxa','banyera',['aigua','sabó','ràpid'],['escuma','aigua','relax']],
['hospital','farmàcia',['metge','urgències','llit'],['pastilles','recepta','creu']],
  ['cine','teatre',['crispetes','pantalla','pel·lícula'],['escenari','actors','teló']],
  ['pluja','neu',['paraigua','bassal','gotes'],['blanc','fred','ninot']],
  ['lleó','tigre',['crinera','sabana','rei'],['ratlles','selva','felí']],
  ['xocolata','caramel',['cacau','rajola','dolç'],['enganxós','dolç','embolcall']],
  ['escola','universitat',['nens','pati','mestra'],['campus','examen','carrera']],
  ['bosc','jungla',['arbres','bolets','pins'],['lianes','humitat','arbres']],
  ['rei','príncep',['corona','tron','reina'],['corona','castell','hereu']],
  ['Instagram','TikTok',['fotos','stories','filtres'],['vídeos','ball','scroll']],
  ['vampir','zombi',['sang','ullals','nit'],['cervells','morts','lent']],
  ['sofà','llit',['saló','tele','coixí'],['dormir','llençols','coixí']],
  ['gelat','granissat',['cucurull','bola','gelateria'],['gel','palleta','llimona']],
  ['pilot','astronauta',['avió','cabina','vol'],['espai','coet','casc']],
  ['bolígraf','llapis',['tinta','blau','escriure'],['goma','punta','escriure']],
  ['muntanya','turó',['cim','neu','escalar'],['petit','herba','pujada']],
  ['taxi','autobús',['groc','taxímetre','conductor'],['parada','línia','conductor']],
  ['festa','casament',['música','ballar','amics'],['nuvis','anells','vestit']],
  ['mòbil','ordinador',['trucar','pantalla','apps'],['teclat','ratolí','pantalla']],
  ['dentista','perruquer',['dents','càries','cadira'],['tisores','cabell','cadira']],
  ['bombers','policia',['foc','mànega','camió'],['sirena','multa','cotxe']]
];
/* dues paraules que són gairebé la mateixa: plurals (platja, platges), femenins... */
const sing=x=>x.replace(/ges$/,'ja').replace(/ques$/,'ca').replace(/gues$/,'ga').replace(/es$/,'a').replace(/s$/,'');
const quasi=(a,b)=>{a=norm(a);b=norm(b);if(!a||!b)return false;if(a===b)return true;a=sing(a);b=sing(b);let c=0;while(c<a.length&&c<b.length&&a[c]===b[c])c++;const m=Math.min(a.length,b.length),d=Math.abs(a.length-b.length);return m<5?c===m&&m>2&&d<=1:c>=m-1&&d<=3};
async function mentider(list){
  if(list.length<3)return banderes(list);
  const pts=new Map(list.map(p=>[p,0])),rounds=PRAC?1:3,pairs=fresh('liar',LIAR,rounds),liars=shuffle(list); /* ningú no fa d'impostor dos cops */
  for(let r=0;r<rounds;r++){
    const [w,lw,wc,lc]=pairs[r],liar=liars[r],clue=new Map();
    /* pistes d'una en una: l'impostor mai no és el primer, així sempre té alguna cosa per agafar-se (a la prova, primer els que tenen mòbil) */
    const ord=shuffle(list);if(PRAC)ord.sort((a,b)=>!!a.bot-!!b.bot);if(ord[0]===liar)[ord[0],ord[1]]=[ord[1],ord[0]];
    const secret=p=>p===liar?'Ets l\'IMPOSTOR! Pista: '+(HINT[w]||'?').toUpperCase():'La paraula és: '+w.toUpperCase();
    const cards=cur=>`<div style="display:grid;grid-template-columns:repeat(${ord.length>4?3:ord.length},auto);gap:12px;justify-content:center">${ord.map((p,i)=>`<div style="background:${p===cur?'#ffd166':'rgba(255,255,255,.16)'};color:${p===cur?'#1f2d3d':'#fff'};${cur&&p!==cur&&!clue.has(p)?'opacity:.55;':''}border-radius:18px;padding:10px 18px;display:flex;align-items:center;gap:12px;font:400 42px 'Titols'">${headHTML(p,72)}<span><small style="font:800 20px Nunito;opacity:.8">${i+1}. ${esc(p.name)}</small><br>${esc(clue.get(p)||(p===cur?'...':'—'))}</span></div>`).join('')}</div>`;
    const rt=PRAC?'':`<div class="big" style="font-size:28px;color:#ffd166">Ronda ${r+1} de ${rounds}</div>`;
    info('Ronda '+(r+1)+' de '+rounds+' · hi ha un impostor entre vosaltres');foot(list,null,p=>nPts(pts.get(p)));
    body(`<div class="big" style="font-size:clamp(30px,3.8vw,54px)">${rt}Mireu la vostra paraula al mòbil<br><small style="font:800 22px Nunito;opacity:.85">Per torns, cadascú dirà UNA pista. L'impostor no sap la paraula... i ha de dissimular!</small></div>`);
    list.forEach(p=>mg(p,{g:'msg',msg:secret(p)}));await sleep(4000);
    for(const p of ord){
      body(`<div style="display:grid;gap:14px;justify-items:center;width:100%">${rt}<div class="big" style="font-size:44px">Pista de ${esc(p.name)}</div>${cards(p)}</div>`);
      const put=v=>{clue.set(p,v);foot(list,q=>clue.has(q)?'ok':'',q=>nPts(pts.get(q)))},
        ask=sub=>mg(p,{g:'word',title:secret(p),sub});
      list.forEach(q=>{if(q!==p)mg(q,{g:'msg',msg:secret(q)+' · Torn de '+p.name})});
      ask(p===liar?'Et toca! Mira les pistes de la tele i dissimula':'Et toca! Una pista d\'una sola paraula (no la paraula!)');
      listen((q,d)=>{if(q!==p||d.a!=='text'||clue.has(p))return;const v=String(d.v).trim().split(/\s+/)[0].slice(0,24);if(!v)return;
        /* a l'impostor no se li diu si s'assembla a la paraula: seria xivar-l'hi */
        if(p!==liar&&norm(w).split(' ').concat(w).some(x=>x!=='de'&&quasi(v,x))){ask('S\'assembla massa a la paraula! Escriu-ne una altra');return}
        if([...clue.values()].some(x=>quasi(v,x))){ask('«'+v+'» ja s\'ha dit! Escriu-ne una altra');return}
        put(v);mg(p,{g:'msg',msg:'Pista enviada! Mira la tele'})});
      if(p.bot)setTimeout(()=>{if(!clue.has(p)){hit(p);const lliure=c=>c.filter(x=>![...clue.values()].some(y=>quasi(x,y))),f=lliure(p===liar?lc:wc);put(pickOne(f.length?f:lliure(['típic','bonic','conegut','divertit','especial','curiós','important','antic','modern'])))}},1500+Math.random()*2500);
      await timerBar(20000,()=>clue.has(p));stop();X.sfx('hop');
    }
    body(`<div style="display:grid;gap:14px;justify-items:center;width:100%">${rt}<div class="big" style="font-size:40px">Qui és l\'impostor?</div>${cards()}</div>`);foot(list,null,p=>clue.get(p)||'—');
    X.sfx('ready');await sleep(2500);
    const vote=new Map();
    list.forEach(p=>mg(p,{g:'choice',title:'Qui és l\'impostor?',opts:list.filter(q=>q!==p).map(q=>({id:q.id,name:q.name}))}));
    listen((p,d)=>{if(d.a==='choice'){const q=list.find(x=>x.id===d.v);if(q&&q!==p){vote.set(p,q); /* es pot canviar mentre falti algú */foot(list,x=>vote.has(x)?'ok':'',x=>clue.get(x)||'—')}}});
    list.filter(p=>p.bot).forEach(p=>setTimeout(()=>{if(vote.has(p))return;hit(p);const others=list.filter(q=>q!==p);vote.set(p,p!==liar&&Math.random()<.45?liar:others[Math.floor(Math.random()*others.length)]);foot(list,x=>vote.has(x)?'ok':'',x=>clue.get(x)||'—')},2000+Math.random()*7000));
    await timerBar(25000,()=>vote.size>=list.length);await sleep(250);stop();
    const cnt=new Map(list.map(p=>[p,0]));vote.forEach(q=>cnt.set(q,cnt.get(q)+1));
    const max=Math.max(...cnt.values()),caught=cnt.get(liar)===max&&max>0;
    vote.forEach((q,p)=>{if(p!==liar&&q===liar)pts.set(p,pts.get(p)+2)});
    /* l'impostor: 3 si s'escapa o 1 si l'enxampen però endevina la paraula. Res per cada vot equivocat: fer d'impostor toca per sort */
    let won=0;
    /* els vots cauen un a un sota de qui han votat, i després es descobreix l'impostor */
    const taula=(tit,sub)=>body(`<div style="display:grid;gap:14px;justify-items:center;width:100%"><div id="imT" class="big" style="font-size:44px">${tit}</div>${sub||''}<div style="display:flex;flex-wrap:wrap;gap:12px;justify-content:center">${ord.map((p,i)=>`<div id="imC${i}" style="background:rgba(255,255,255,.16);border-radius:18px;padding:12px;width:190px;box-sizing:border-box;display:grid;justify-items:center;gap:4px;font:400 24px 'Titols';transition:background .3s,opacity .3s">${headHTML(p,64)}<span>${esc(p.name)}</span><small style="font:800 20px Nunito;opacity:.85">${esc(clue.get(p)||'—')}</small><div id="imV${i}" style="display:flex;flex-wrap:wrap;gap:4px;justify-content:center;min-height:44px;align-content:start"></div></div>`).join('')}</div></div>`),
      cau=(p,anim)=>{const e=$('#imV'+ord.indexOf(vote.get(p)));if(!e)return;e.insertAdjacentHTML('beforeend',headHTML(p,38));if(anim&&e.lastElementChild)e.lastElementChild.animate([{transform:'translateY(-90px) scale(1.5)',opacity:0},{transform:'none',opacity:1}],{duration:320,easing:'cubic-bezier(.3,1.5,.5,1)'})},
      marca=()=>ord.forEach((p,i)=>{const e=$('#imC'+i);if(e)p===liar?(e.style.background='#ff5a5f'):(e.style.opacity=.55)});
    mgAll(list,{g:'msg',msg:'Mira la tele!'});foot(list,null,p=>nPts(pts.get(p)-(p!==liar&&vote.get(p)===liar?2:0)));
    taula('Els vots...');await sleep(700);
    for(const p of shuffle([...vote.keys()])){cau(p,true);X.sfx('tick');await sleep(list.length>4?480:650)}
    await sleep(500);if($('#imT'))$('#imT').textContent="L'impostor és...";X.sfx('ready');await sleep(1700);
    if($('#imT'))$('#imT').textContent=liar.name+'!';marca();X.sfx(caught?'good':'bad');await sleep(1700);
    /* enxampat: encara té una oportunitat, si endevina la paraula */
    let guess=null,saved=false;
    if(caught){
      body(`<div style="display:grid;gap:18px;justify-items:center"><div class="big" style="font-size:48px">Enxampat!</div>${headHTML(liar,120)}<div class="big" style="font-size:34px">Última oportunitat, ${esc(liar.name)}: quina era la paraula?</div></div>`);
      list.forEach(p=>{if(p!==liar)mg(p,{g:'msg',msg:liar.name+' era l\'impostor! No digueu la paraula...'})});
      mg(liar,{g:'text',title:'T\'han enxampat! Quina era la paraula?'});
      listen((p,d)=>{if(p===liar&&d.a==='text'&&guess==null&&String(d.v).trim()){guess=String(d.v).trim().slice(0,30);mg(p,{g:'msg',msg:'Mira la tele!'})}});
      if(liar.bot)setTimeout(()=>{if(guess==null){hit(liar);guess=Math.random()<.35?w:lw}},2000+Math.random()*3000);
      await timerBar(15000,()=>guess!=null);stop();
      const a=norm(String(guess||'').replace(/['’]/g,' ')),t=norm(w);saved=a===t||a.endsWith(' '+t)||(a.length>3&&t.startsWith(a)&&t.length-a.length<=1);
      if(saved)won=1;
    }else won=3;
    pts.set(liar,pts.get(liar)+won);
    X.sfx(!caught||saved?'fanfare':'good');
    list.forEach(p=>{const g=p===liar?won:vote.get(p)===liar?2:0,t=p===liar?(!caught?'T\'has escapat!':saved?'Enxampat, però has endevinat la paraula!':'T\'han enxampat!'):g?(caught?'L\'has enxampat!':'Has votat bé, però s\'ha escapat!'):vote.has(p)?'L\'impostor era '+liar.name:'No has votat. Era '+liar.name;
      mg(p,{g:'msg',msg:t+(g?' +'+nPts(g):'')+(PRAC?'':(/!$/.test(t)&&!g?' ':'. ')+'En total, '+nPts(pts.get(p)))})});
    taula(!caught?'S\'ha escapat! +3':saved?'Enxampat, però l\'ha endevinada! +1':'Enxampat!',`<div class="big" style="font-size:28px">La paraula era <span style="color:#ffd166">${esc(w.toUpperCase())}</span> · ${caught?'ha dit: '+esc(guess||'res'):'la seva pista: '+esc(HINT[w]||'?')}</div>`);
    vote.forEach((q,p)=>cau(p));marca();
    foot(list,p=>p===liar?(caught&&!saved?'bad':'ok'):'',p=>nPts(pts.get(p)));
    /* enxampat: s'obre la trapa sota els seus peus */
    if(MG3D.P3){if(caught&&!saved){await sleep(1100);MG3D.P3.drop([liar]);MG3D.P3.cheer(list.filter(p=>vote.get(p)===liar))}else MG3D.P3.cheer([liar])}
    await sleep(caught?4400:5500);
  }
  const ranked=rankBy(list,p=>pts.get(p));ranked.forEach(p=>p.mgLabel=nPts(pts.get(p)));return ranked;
}

/* =============== MÉS O MENYS =============== */
const MM=[
  {q:'Habitants',u:'hab.',it:[['Madrid',3490000],['Barcelona',1730000],['València',850000],['Bilbao',345000],['Girona',109000],['Lleida',148000],['Andorra la Vella',23000],['Palma',438000],['Sabadell',220000],['París',2100000],['Roma',2750000],['Londres',8900000],['Tòquio',14000000],['Vilafranca del Penedès',41000]]},
  {q:'Any',u:'',it:[['Arribada a la Lluna',1969],['Caiguda del mur de Berlín',1989],['Jocs de Barcelona',1992],['Primer iPhone',2007],['Revolució Francesa',1789],['Descobriment d\'Amèrica',1492],['Fi de la 2a Guerra Mundial',1945],['Naixement de Gaudí',1852],['Primer Mundial de futbol',1930],['Inici de WhatsApp',2009],['Titanic s\'enfonsa',1912],['Euro en monedes',2002]]},
  {q:'Longitud',u:'km',it:[['Nil',6650],['Iangtsé',6300],['Ebre',910],['Danubi',2850],['Tàmesi',346],['Llobregat',157],['Sena',777],['Volga',3530],['Ter',208],['Rin',1230],['Tajo',1007],['Mississipí',3730]]},
{q:'Velocitat màxima',u:'km/h',it:[['Guepard',110],['Lleó',80],['Cavall',70],['Usain Bolt',45],['Gat',48],['Elefant',40],['Cargol',0.05],['Tortuga',0.3],['Falcó pelegrí en picat',390],['Gallina',14],['Esquirol',20],['Dofí',55]]},
  {q:'Calories per 100 g',u:'kcal',it:[['Enciam',15],['Poma',52],['Plàtan',89],['Arròs bullit',130],['Pa',265],['Xocolata',546],['Oli d\'oliva',884],['Ou',155],['Patates fregides',312],['Fuet',450],['Iogurt natural',61],['Ametlles',579]]},
  {q:'Any de naixement',u:'',it:[['Leonardo da Vinci',1452],['Cervantes',1547],['Shakespeare',1564],['Mozart',1756],['Napoleó',1769],['Gaudí',1852],['Einstein',1879],['Picasso',1881],['Dalí',1904],['Freddie Mercury',1946],['Messi',1987],['Beethoven',1770]]}
];
const fmt=v=>v>=10000?Math.round(v).toLocaleString('ca-ES'):String(v);
/* la pregunta de cada tema. Si hi surt «abans o», els botons són ABANS i DESPRÉS */
const MMQ={'Habitants':'Té més habitants o menys?','Any':'Va passar abans o després?','Longitud':'És més llarg o menys?','Velocitat màxima':'Va més ràpid o menys?','Calories per 100 g':'Té més calories o menys?','Any de naixement':'Va néixer abans o després?','Alçada':'Fa més alçada o menys?','Població (milions)':'Té més població o menys?','Any d\'estrena':'Es va estrenar abans o després?','Pes mitjà':'Pesa més o menys?','Vida mitjana':'Viu més anys o menys?','Distància en línia recta des de Barcelona':'És més lluny de Barcelona o menys?','Graus de temperatura de fusió':'Es fon a més graus o a menys?','Superfície':'Té més superfície o menys?','Any de fundació':'Es va fundar abans o després?','Dies d\'embaràs':'L\'embaràs dura més o menys?','Diàmetre':'Fa més diàmetre o menys?','Any de llançament':'Va sortir abans o després?','Durada de la pel·lícula':'Dura més o menys?','Nombre d\'episodis':'Té més episodis o menys?','Picor (escala Scoville)':'Pica més o menys?','Any d\'invenció':'Es va inventar abans o després?','Pes':'Pesa més o menys?','Jugadors per equip al camp':'Té més jugadors o menys?','Any d\'inauguració':'Es va inaugurar abans o després?','Número a la taula periòdica':'Té un número més gran o menys?'};
const mmAny=set=>/^Any/.test(set.q),mmNum=(v,set)=>{const[a,b]=String(v).split('.');return(mmAny(set)?a:a.replace(/\B(?=(\d{3})+$)/g,'.'))+(b?','+b:'')};
/* tria n+1 dades d'un tema de manera que cada comparació sigui tan difícil com toca. dif: com de separades han d'estar, de 0 (la parella
   més ajustada del tema) a 1 (la més diferent). Els anys es comparen per la resta, i la resta de temes, per quantes vegades en té més */
function mmChain(set,dif){
  const V=set.it.map(x=>+x[1]),mn=Math.min(...V.filter(v=>v>0)),f=v=>mmAny(set)?v:Math.log(Math.max(v,mn/3)),D=(a,b)=>Math.abs(f(V[a])-f(V[b])),all=[];
  V.forEach((v,a)=>V.forEach((w,b)=>{if(b>a&&v!==w)all.push(D(a,b))}));all.sort((x,y)=>x-y);const pc=d=>all.findIndex(x=>x>=d-1e-9)/Math.max(1,all.length-1);
  const noz=Math.random()<.6;let best=null,bc=1e9;
  for(let k=0;k<80;k++){const q=[Math.floor(Math.random()*V.length)];let c=Math.random()*.15,up=0,zz=0,ls=0;
    for(const t of dif){let bi=-1,bd=1e9;const l=q[q.length-1];V.forEach((v,i)=>{if(q.includes(i)||v===V[l])return;const d=Math.abs(pc(D(l,i))-t)+Math.random()*.06;if(d<bd){bd=d;bi=i}});if(bi<0){c=1e9;break}c+=bd;const g=V[bi]>V[l]?1:-1;up+=g;if(g===-ls)zz++;ls=g;q.push(bi)}
    if(dif.length>2)c+=Math.abs(up)===dif.length?.25:noz&&zz===dif.length-1?.2:0; /* mai tres respostes iguals, i sovint tampoc una sí i una no: que no es pugui endevinar */
    if(c<bc){bc=c;best=q}}
  return best.map(i=>set.it[i])}
/* rondes 5 a 10: temes amb dades que gairebé es toquen. d: diferència (en anys, unitats o metres) a les rondes 5-7 i a les 8-10 */
const MMF=[
  {q:'Any d\'estrena',u:'',d:[[2,3],[1,2]],it:[['Star Wars',1977],['Grease',1978],['Alien',1979],['E.T.',1982],['Retorn al futur',1985],['Dirty Dancing',1987],['Pretty Woman',1990],['Sol a casa',1990],['Jurassic Park',1993],['El rei lleó',1994],['Forrest Gump',1994],['Toy Story',1995],['Titanic',1997],['Matrix',1999],['Gladiator',2000],['Shrek',2001],['Buscant en Nemo',2003],['Ratatouille',2007],['Up',2009],['Avatar',2009],['Origen (Inception)',2010],['Frozen',2013],['Interstellar',2014],['La La Land',2016],['Coco',2017],['Joker',2019]]},
  {q:'Any de naixement',u:'',d:[[2,3],[1,1]],it:[['Shakira',1977],['Carles Puyol',1978],['Ronaldinho',1980],['Pau Gasol',1980],['Beyoncé',1981],['Britney Spears',1981],['Andrés Iniesta',1984],['Cristiano Ronaldo',1985],['Rafa Nadal',1986],['Messi',1987],['Rihanna',1988],['Adele',1988],['Taylor Swift',1989],['Neymar',1992],['Rosalía',1992],['Alexia Putellas',1994],['Bad Bunny',1994],['Dua Lipa',1995],['Mbappé',1998],['Aitana Bonmatí',1998]]},
  {q:'Any de llançament',u:'',d:[[2,3],[1,1]],it:[['Viquipèdia (en anglès)',2001],['Xbox',2001],['Skype',2003],['Facebook',2004],['YouTube',2005],['Twitter',2006],['Wii',2006],['iPhone',2007],['WhatsApp',2009],['Instagram',2010],['iPad',2010],['Snapchat',2011],['Minecraft',2011],['Tinder',2012],['Telegram',2013],['PlayStation 4',2013],['Nintendo Switch',2017],['PlayStation 5',2020],['ChatGPT',2022]]},
  {q:'Any',u:'',d:[[2,3],[1,2]],it:[['Mort de Franco',1975],['Mort d\'Elvis',1977],['Constitució espanyola',1978],['Mort de John Lennon',1980],['Cop d\'estat del 23-F',1981],['Mundial d\'Espanya',1982],['Accident de Txernòbil',1986],['Caiguda del mur de Berlín',1989],['Mandela surt de la presó',1990],['Fi de la Unió Soviètica',1991],['Jocs de Barcelona',1992],['Neix l\'ovella Dolly',1996],['Mort de Lady Di',1997],['Mundial de França',1998],['Atemptat de les Torres Bessones',2001],['Euro en monedes',2002],['Atemptats d\'Atocha',2004],['Mort de Michael Jackson',2009],['Espanya guanya el Mundial',2010],['Referèndum de l\'1 d\'octubre',2017],['Incendi de Notre-Dame',2019],['Confinament per la covid',2020],['Messi marxa del Barça',2021]]},
  {q:'Número a la taula periòdica',u:'',d:[[2,3],[1,2]],it:[['Hidrogen',1],['Heli',2],['Liti',3],['Carboni',6],['Nitrogen',7],['Oxigen',8],['Fluor',9],['Neó',10],['Sodi',11],['Magnesi',12],['Alumini',13],['Silici',14],['Fòsfor',15],['Sofre',16],['Clor',17],['Potassi',19],['Calci',20],['Ferro',26],['Níquel',28],['Coure',29],['Zinc',30]]},
  {q:'Òscars guanyats',u:'Òscars',d:[[2,3],[1,1]],it:[['Titanic',11],['El retorn del rei',11],['West Side Story',10],['L\'últim emperador',9],['Slumdog Millionaire',8],['Allò que el vent s\'endugué',8],['Oppenheimer',7],['La llista de Schindler',7],['Forrest Gump',6],['La La Land',6],['Gladiator',5],['Parasite',4],['El padrí',3],['Avatar',3],['Toy Story 3',2]]},
  {q:'Alçada',u:'m',d:[[130,420],[5,130]],it:[['Everest',8849],['K2',8611],['Kangchenjunga',8586],['Mont Blanc',4806],['Matterhorn (Cerví)',4478],['Teide',3715],['Mulhacén',3479],['Aneto',3404],['Posets',3369],['Mont Perdut',3355],['Vinhamala',3298],['Pica d\'Estats',3143],['Carlit',2921],['Puigmal',2910],['Canigó',2784],['Pedraforca',2506]]}
];
/* n+1 dades seguides que sempre es porten entre a i b; mai totes cap al mateix costat. Si el tema no en té prou, s'eixampla una mica */
function mmFi(set,n,[a,b]){
  for(let k=1,bo=null;;k++){const q=[pickOne(set.it)];let up=0;
    while(q.length<=n){const l=q[q.length-1],V=set.it.filter(x=>{const d=Math.abs(x[1]-l[1]);return!q.includes(x)&&d>=a&&d<=b});if(!V.length)break;const x=pickOne(V);up+=x[1]>l[1]?1:-1;q.push(x)}
    if(q.length>n){if(Math.abs(up)<n)return q;bo=q}
    if(k%400===0){if(bo)return bo;b+=Math.max(1,b*.2)}}}
async function mesmenys(list){
  const VID=2,NR=PRAC?1:10,INI=[1,5,8,11]; /* vides, rondes com a màxim i en quina comença cada tema: les 4 primeres, de fàcil a mitjana; de la 5 a la 7, molt ajustades; de la 8 a la 10, mínimes */
  const alive=new Set(list),st=new Map(list.map(p=>[p,{v:VID,ok:0,f1:99,out:0}])),cor=p=>{const v=st.get(p).v;return v?'♥'.repeat(v):'fora'};
  let set,seq,cur;
  for(let i=1;i<=NR&&alive.size>1;i++){
    const b=INI.findIndex((x,j)=>i<INI[j+1]),k=i-INI[b];
    if(!k){
      if(!b){set=fresh('mm',MM,1)[0];seq=mmChain(set,PRAC?[.85]:[.85,.65,.45,.3])}else{const q0=set.q;do set=fresh('mmf',MMF,1)[0];while(set.q===q0);seq=mmFi(set,3,set.d[b-1])}cur=seq[0];
      if(!PRAC){info('Tema '+(b+1));foot(list,p=>alive.has(p)?'':'out',cor);
        body(`<div style="display:grid;gap:10px;justify-items:center;text-align:center"><div class="big" style="font-size:34px;color:#ffd166">${b?'Canvi de tema!':'Primer tema'}</div><div class="big" style="font-size:clamp(44px,6vw,96px);line-height:1.1">${esc(set.q)}</div></div>`);
        mgAll(list,{g:'msg',msg:'Tema: '+set.q});X.sfx('whoosh');await sleep(2200)}
    }
    const nx=seq[k+1],up=nx[1]>cur[1],q=MMQ[set.q]||'Té més o menys?',ab=/abans o/.test(q),UP=ab?'DESPRÉS':'MÉS',DN=ab?'ABANS':'MENYS';
    const ans=new Map(),al=[...alive],un=set.u?' '+set.u:'',caps=()=>foot(list,p=>alive.has(p)?'':'out',p=>cor(p)+(ans.has(p)?' ✓':''));
    info(set.q+' · ronda '+i);caps();
    const card=(it,n,col)=>`<div style="background:${col};border-radius:34px;padding:min(4vh,40px) 28px;width:min(38vw,620px);box-sizing:border-box;text-align:center"><div style="font:400 clamp(34px,4vw,64px)/1.1 'Titols'">${esc(it[0])}</div><div ${n==null?'':'class="mmn"'} style="font:400 clamp(38px,3.7vw,70px) 'Titols';white-space:nowrap;color:#ffd166">${esc(n==null?'?':n)}</div></div>`;
    const draw=(n,col)=>body(`<div style="display:grid;gap:12px;justify-items:center">${PRAC?'':`<div class="big" style="font-size:26px;color:#ffd166">Ronda ${i} · ${esc(set.q)}</div>`}<div class="big" style="font-size:clamp(30px,3.5vw,58px);line-height:1.1;text-align:center;max-width:1300px"><span style="color:#ffd166">${esc(nx[0])}</span>: ${esc(q[0].toLowerCase()+q.slice(1,-1))} que ${esc(set.q==='Any'?'«'+cur[0]+'»':cur[0])}?</div><div style="display:flex;gap:26px;align-items:center;justify-content:center">${card(cur,mmNum(cur[1],set)+un,'rgba(255,255,255,.16)')}<div style="font:400 40px 'Titols'">vs</div>${card(nx,n,col)}</div><div id="mmRes" style="min-height:clamp(84px,14vh,150px);display:grid;align-content:center;justify-items:center;text-align:center"></div></div>`);
    draw(null,'rgba(255,255,255,.24)');
    const opts=[{id:'up'+i,name:ab?'DESPRÉS ▶':'MÉS ▲'},{id:'dn'+i,name:ab?'◀ ABANS':'MENYS ▼'}];if(ab)opts.reverse();
    al.forEach(p=>mg(p,{g:'choice',title:nx[0]+': '+q[0].toLowerCase()+q.slice(1,-1)+' que '+(set.q==='Any'?'«'+cur[0]+'»':cur[0])+'?',opts}));
    list.filter(p=>!alive.has(p)).forEach(p=>mg(p,{g:'msg',msg:'Estàs eliminat. Mira la tele!'}));
    /* la resposta es pot canviar mentre falti algú. Porta el número de ronda perquè un toc endarrerit no compti a la següent */
    const put=(p,v)=>{const nou=!ans.has(p);ans.set(p,v);if(nou)caps()};
    listen((p,d)=>{if(d.a==='choice'&&alive.has(p)&&(d.v==='up'+i||d.v==='dn'+i))put(p,d.v.slice(0,2))});
    const pb=PRAC?.85:b?.68-.06*b:.9-.06*k;
    al.filter(p=>p.bot).forEach(p=>setTimeout(()=>{if(!ans.has(p)){hit(p);put(p,(Math.random()<pb)===up?'up':'dn')}},1200+Math.random()*5000));
    await timerBar(10000,()=>ans.size>=al.length);await sleep(250);stop();
    /* el número puja fins al de veritat; qui ha encertat i qui no es diu després, amb paraules i al cartell de cadascú */
    const V=+nx[1],dec=(String(nx[1]).split('.')[1]||'').length,z=mmAny(set)?Math.min(...set.it.map(x=>+x[1]))-20:0;
    draw(mmNum(z,set)+un,'rgba(255,255,255,.24)');
    const el=$('#mgBody .mmn:last-child')&&[...document.querySelectorAll('#mgBody .mmn')].pop(),t0=Date.now(),T=1900;await sleep(500);
    for(let u=0;u<1;){u=Math.min(1,(Date.now()-t0-500)/T);const x=z+(V-z)*(1-(1-u)**3);if(el)el.textContent=mmNum(u<1?x.toFixed(dec):nx[1],set)+un;if(u<1)await sleep(33)}
    const ok=al.filter(p=>ans.get(p)===(up?'up':'dn'));
    if(el)el.parentNode.style.boxShadow='0 0 0 7px #ffd166'; /* ni verd ni vermell: semblaria encert o errada */
    /* si falla tothom, ningú no perd cap vida */
    const mal=ok.length?al.filter(p=>!ok.includes(p)):[];
    ok.forEach(p=>st.get(p).ok++);mal.forEach(p=>{const q=st.get(p);q.v--;if(q.f1===99)q.f1=i;if(!q.v){q.out=i;alive.delete(p)}});
    X.sfx(ok.length===al.length?'good':'bad');
    const RES=up?UP:DN,noms=l=>l.map(p=>esc(p.name)).join(', ').replace(/, ([^,]*)$/,' i $1');
    {const r=$('#mmRes');if(r)r.innerHTML=`<div style="font:400 clamp(40px,5vw,80px)/1.1 'Titols';color:#ffd166">La resposta era ${RES}</div><div style="font:400 clamp(24px,2.6vw,42px)/1.2 'Titols'">${!ok.length?'Heu fallat tots: ningú perd cap vida':!mal.length?'Heu encertat tots!':(mal.length>1?'Han fallat ':'Ha fallat ')+noms(mal)}</div>`}
    foot(list,p=>ok.includes(p)?'ok':al.includes(p)?'bad':'out',p=>ok.includes(p)?'✓ Encert':!al.includes(p)?'fora':!mal.length?'✗ Error':alive.has(p)?'✗ −1 vida':'✗ Eliminat');
    al.forEach(p=>mg(p,{g:'msg',msg:ok.includes(p)?'✓ Has encertat! Era '+RES:(ans.has(p)?'✗ Has fallat: era ':'✗ No has respost: era ')+RES+(!ok.length?'. Heu fallat tots: ningú perd cap vida':alive.has(p)?'. Et queda 1 vida':'. Eliminat!')}));
    if(MG3D.P3)MG3D.P3.cheer(ok);await sleep(900);if(MG3D.P3)MG3D.P3.drop(mal.filter(p=>!alive.has(p)));
    await sleep(2400);cur=nx;
  }
  /* primer els que queden, per vides; després, per ordre d'eliminació. Amb el mateix, va davant qui ha trigat més a fer la primera errada, i si encara empaten, dau */
  const key=p=>{const q=st.get(p);return(q.v?1000*(10+q.v):10*q.out*10)+q.f1};
  const ranked=rankBy(list,key);
  ranked.forEach(p=>{const q=st.get(p);p.mgTie='k'+key(p);p.mgLabel=q.v?(alive.size===1?'Guanyador':q.v+(q.v===1?' vida':' vides')):'Fora a la ronda '+q.out});
  const rows=ranked.map(p=>({p,txt:p.mgLabel,n:ranked.findIndex(q=>q.mgTie===p.mgTie)+1}));
  if(!podi())await table(rows,'Més o menys',3200);
  return ranked;
}

/* =============== PINTA EL COLOR =============== */
const hsl2rgb=(h,s,l)=>{s/=100;l/=100;const k=n=>(n+h/30)%12,a=s*Math.min(l,1-l),f=n=>l-a*Math.max(-1,Math.min(k(n)-3,9-k(n),1));return[255*f(0),255*f(8),255*f(4)]};
/* distància entre dos colors tal com la veu l'ull (OKLab), i nota de 0 a 100: 100 = no es distingeixen, un color qualsevol en treu uns 20 */
const lab=c=>{const[r,g,b]=hsl2rgb(...c).map(v=>(v/=255)<=.04045?v/12.92:((v+.055)/1.055)**2.4),l=Math.cbrt(.4122*r+.5363*g+.0515*b),m=Math.cbrt(.2119*r+.6807*g+.1074*b),k=Math.cbrt(.0883*r+.2817*g+.63*b);return[.2105*l+.7936*m-.0041*k,1.978*l-2.4286*m+.4506*k,.0259*l+.7828*m-.8087*k]};
const cscore=(a,b)=>{const A=lab(a),B=lab(b),d=Math.max(0,Math.hypot(A[0]-B[0],A[1]-B[1],A[2]-B[2])-.01);return Math.round(100*Math.exp(-1*(d/.17)**1.3))};
const hslS=c=>`hsl(${c[0]} ${c[1]}% ${c[2]}%)`;
/* quina de les tres barres li hauria donat més punts posada al lloc bo, i cap on s'ha desviat. a: el color del jugador, b: el bo */
const TONS=[[0,'vermell'],[30,'taronja'],[60,'groc'],[120,'verd'],[180,'turquesa'],[240,'blau'],[285,'lila'],[325,'rosa']];
function cdiu(a,b){const g=[0,1,2].map(i=>{const c=[...a];c[i]=b[i];return cscore(c,b)}),i=g.indexOf(Math.max(...g)),up=a[i]>b[i];
  if(i)return'Massa '+(i===1?up?'viu':'apagat':up?'clar':'fosc');
  /* to: el primer color amb nom cap on s'ha desviat; si s'ha desviat molt, el que ha fet */
  const d=(a[0]-b[0]+540)%360-180,far=Math.abs(d)>60,w=Math.sign(d)||1;
  return'Massa '+TONS.map(([h,n])=>{const e=far?Math.abs((h-a[0]+540)%360-180):(w*(h-b[0])+720)%360;return[!far&&e<15?e+360:e,n]}).sort((x,y)=>x[0]-y[0])[0][1]}
const CMEM=3; /* aquesta ronda és de memòria */
async function color(list){
  const pts=new Map(list.map(p=>[p,0])),rec=new Map(),tot=p=>nPts(pts.get(p)),R=PRAC?1:3,H0=Math.random()*360,ttl=r=>PRAC?'':`<div class="big" style="font-size:30px;color:#ffd166">Color ${r} de ${R}${r===CMEM?' · de memòria':''}</div>`;
  const show=(r,box,txt)=>body(`<div style="display:grid;gap:14px;justify-items:center">${ttl(r)}<div style="width:min(860px,92vh);aspect-ratio:2;border-radius:40px;${box}</div><div class="big" style="font-size:34px">${txt}</div></div>`);
  for(let r=1;r<=R;r++){
    /* colors ben diferents entre rondes: tons separats 120° */
    const tg=PRAC?[200,75,50]:[Math.floor((H0+r*120+(Math.random()-.5)*30)%360),45+Math.floor(Math.random()*45),35+Math.floor(Math.random()*35)],mem=r===CMEM,ple=`background:${hslS(tg)};border:8px solid #fff;box-shadow:0 12px 0 rgba(0,0,0,.3)">`;
    info('Color '+r+' de '+R);foot(list,null,tot);
    if(MG3D.P3)list.forEach(p=>MG3D.P3.paint(p,''));
    if(mem){
      show(r,ple,'Memoritzeu-lo!');mgAll(list,{g:'msg',msg:'Mira la tele i memoritza el color!'});await timerBar(4000);
      show(r,'display:grid;place-items:center;border:8px dashed rgba(255,255,255,.6);font:400 170px/1 \'Titols\';color:rgba(255,255,255,.6)">?','Feu-lo de memòria!');
    }else show(r,ple,'Feu aquest color!');
    const ans=new Map(),prev=new Map();
    /* k: número de la ronda. El mòbil el torna amb el color: un missatge endarrerit de la prova o de la ronda d'abans no compta.
       from: es comença pel to contrari, perquè sempre calgui moure les barres. De memòria, per un de qualsevol: si no, donaria la resposta */
    const k=Math.floor(Math.random()*1e9),val=v=>Array.isArray(v)&&v[3]===k&&v.slice(0,3).every(Number.isFinite)?[clamp(v[0],0,359),clamp(v[1],0,100),clamp(v[2],0,100)]:null,ok=q=>ans.has(q)?'ok':'';
    mgAll(list,{g:'color',secs:22,k,from:[mem?Math.floor(Math.random()*360):(tg[0]+180)%360,60,50]});
    /* un cop enviat, encara es pot canviar mentre falti algú: val l'últim que arriba */
    listen((p,d)=>{const v=val(d.v);if(!v)return;if(d.a==='cprev')prev.set(p,v);if(d.a==='color'){const nou=!ans.has(p);ans.set(p,v);if(nou)foot(list,ok,tot)}});
    list.filter(p=>p.bot).forEach(p=>setTimeout(()=>{if(!ans.has(p)){hit(p);const e=()=>(Math.random()-.5)*(mem?3:2);ans.set(p,[(tg[0]+e()*35+360)%360,clamp(tg[1]+e()*25,0,100),clamp(tg[2]+e()*18,0,100)]);foot(list,ok,tot)}},5000+Math.random()*12000));
    await timerBar(22000,()=>ans.size>=list.length);
    /* el mòbil envia el color quan el seu compte arriba a zero: s'espera un moment que arribi */
    for(let i=0;i<15&&list.some(p=>!ans.has(p)&&p.online);i++)await sleep(100);await sleep(300);stop();
    /* si tot i així no ha arribat, val el darrer color que tenia al mòbil */
    list.forEach(p=>{if(!ans.has(p)&&prev.has(p))ans.set(p,prev.get(p))});
    const rows=list.map(p=>{const a=ans.get(p);return{p,a,n:a?cscore(a,tg):0}}).sort((a,b)=>b.n-a.n),top=rows[0].n;
    foot(list,null,tot);
    body(`<div style="display:grid;gap:14px;justify-items:center;width:100%">${ttl(r)}<div style="display:flex;align-items:center;gap:14px;font:400 30px 'Titols'"><span style="width:90px;height:90px;border-radius:22px;background:${hslS(tg)};border:5px solid #fff"></span>Objectiu</div><div style="display:flex;flex-wrap:wrap;gap:14px;justify-content:center">${rows.map(r=>`<div class="cq" style="display:grid;justify-items:center;gap:6px;font:400 22px 'Titols';opacity:0;transform:scale(.4);transition:transform .3s cubic-bezier(.2,1.6,.4,1),opacity .15s"><div style="position:relative;width:110px;height:110px;border-radius:24px;overflow:hidden;border:4px solid #fff"><i style="position:absolute;inset:0 50% 0 0;background:${hslS(tg)}"></i><i style="position:absolute;inset:0 0 0 50%;background:${r.a?hslS(r.a):'#555'}"></i></div><b style="font:400 40px/1 'Titols';color:${r.n===top?'#ffd166':'#fff'}">${r.n}<small style="font-size:26px"> %</small></b><span style="display:flex;align-items:center;gap:6px">${headHTML(r.p,28)}${esc(r.p.name)}</span></div>`).join('')}</div></div>`);
    /* es destapen un a un, del pitjor al millor; el mòbil de cadascú no ho diu abans que la tele */
    const cq=document.querySelectorAll('#mgBody .cq');await sleep(900);
    for(let i=rows.length-1;i>=0;i--){const q=rows[i];pts.set(q.p,pts.get(q.p)+q.n);if(!mem)rec.set(q.p,(rec.get(q.p)||0)+q.n);
      if(cq[i]){cq[i].style.opacity=1;cq[i].style.transform='none'}if(MG3D.P3)MG3D.P3.paint(q.p,q.a?hslS(q.a):'#555');foot(list,null,tot);
      mg(q.p,q.a?{g:'colres',a:q.a,b:tg,pt:q.n,sum:PRAC?null:pts.get(q.p),diu:q.n>=95?'Gairebé idèntic!':cdiu(q.a,tg)}:{g:'msg',msg:'No ha arribat cap color'});
      if(i){X.sfx('tick');await sleep(i===1?1000:600)}}
    if(r===2&&!PRAC)list.forEach(p=>{if(rec.get(p))p.mgRec={v:rec.get(p)}}); /* el rècord ja està fet: el tercer color no hi compta */
    X.sfx('good');if(MG3D.P3)MG3D.P3.cheer(rows.filter(q=>q.n&&q.n===top).map(q=>q.p));
    await sleep(3600);
  }
  /* guanya qui suma més punts; al podi surten els punts (mgLabel). El rècord només compta els dos primers colors: els de sempre, sense el de memòria */
  const ranked=rankBy(list,p=>pts.get(p));ranked.forEach(p=>{p.mgLabel=tot(p);if(rec.get(p))p.mgRec={v:rec.get(p)}});return ranked;
}

/* ======================================================================
   JOCS D'ACCIÓ (sense escriure)
   ====================================================================== */
const rng=seed=>{let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const HEADIMG={};
function headImg(p){const c=charOf(p);if(!c||!c.img)return null;if(!HEADIMG[c.img]){const im=new Image();im.src=c.img;HEADIMG[c.img]=im}return HEADIMG[c.img]}
function label(g,t,x,y,size,col){g.save();g.font=`800 ${size||15}px Nunito,sans-serif`;g.textAlign='center';g.textBaseline='top';g.lineWidth=4;g.strokeStyle='rgba(0,0,0,.55)';g.strokeText(t,x,y);g.fillStyle=col||'#fff';g.fillText(t,x,y);g.restore()}
/* es dibuixa en unitats w×h, però amb tants píxels com té la pantalla */
/* ---------- control de moviment 2D (inclinació o joystick) ---------- */

/* figura de cos sencer (la mateixa del tauler), preparada un cop per jugador */
const FIGIMG={};
function figImg(p,pose){const c=charOf(p);if(!c||typeof charSVG!=='function')return null;const k=Mii3D.key(c)+'|'+(pose||'');
  if(!FIGIMG[k]){FIGIMG[k]={im:null};(async()=>{const svg=charSVG(c,{pose}).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="600" height="1160" ');const im=new Image();im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);await im.decode();FIGIMG[k].im=im;if(lastFoot&&$('#mgFoot'))foot(...lastFoot)})().catch(()=>{})}
  return FIGIMG[k].im}
/* gosset mono: cos, cap, orelles, llengua i cua que es mou */
/* =============== GEOGUESSER: ciutats al mapa del món =============== */
const MAPV={L0:-180,A1:80,K:4,W:1440,H:552,img:'world.svg'};
/* ciutats de tot el món per dificultat: a cada partida, una fàcil, una mitjana i una difícil. La primera fàcil és la de la prova.
   Les de costa van uns km terra endins (com a molt 24, mig punt): el mapa és simplificat i, si no, queien a l'aigua */
const CITY_E=[['Barcelona',41.39,2.11],['Madrid',40.42,-3.70],['París',48.86,2.35],['Londres',51.51,-0.13],['Roma',41.90,12.50],['Nova York',40.85,-74.09],['Tòquio',35.68,139.69],['Sydney',-33.88,151.16],['Rio de Janeiro',-22.83,-43.21],['El Caire',30.04,31.24],['Los Angeles',34.05,-118.24],['Berlín',52.52,13.40],['Lisboa',38.72,-9.04],['Atenes',37.98,23.73],['Istanbul',41.08,28.91],['Dubai',25.19,55.31],['Pequín',39.90,116.41],['Ciutat de Mèxic',19.43,-99.13],['Buenos Aires',-34.65,-58.38],['Miami',25.78,-80.26],['San Francisco',37.62,-122.42],['Amsterdam',52.37,4.90],['Venècia',45.58,12.33],['Brussel·les',50.85,4.35],['Dublín',53.35,-6.26],['València',39.45,-0.44],['Sevilla',37.39,-5.98],['Palma',39.57,2.65],['Bilbao',43.26,-2.93],['Milà',45.46,9.19],['Andorra la Vella',42.55,1.66]];
const CITY_M=[['Moscou',55.76,37.62],['Bangkok',13.76,100.50],['Toronto',43.65,-79.38],['Ciutat del Cap',-33.96,18.55],['Nova Delhi',28.61,77.21],['Seül',37.57,126.98],['Marràqueix',31.63,-7.99],['Reykjavík',64.10,-21.89],['Viena',48.21,16.37],['Praga',50.08,14.44],['Budapest',47.50,19.04],['Varsòvia',52.23,21.01],['Kíiv',50.45,30.52],['Estocolm',59.33,18.07],['Copenhaguen',55.77,12.48],['Oslo',59.91,10.75],['Hèlsinki',60.20,24.92],['Zuric',47.37,8.54],['Edimburg',55.95,-3.19],['Nàpols',40.85,14.27],['Porto',41.15,-8.55],['Chicago',41.88,-87.63],['Las Vegas',36.17,-115.14],['Washington',38.91,-77.04],['Vancouver',49.17,-123.09],['L\'Havana',23.11,-82.37],['São Paulo',-23.55,-46.63],['Xangai',31.23,121.47],['Hong Kong',22.45,114.13],['Singapur',1.43,103.86],['Bombai',19.17,73.04],['Jerusalem',31.77,35.21],['Melbourne',-37.81,144.96],['Mont-real',45.57,-73.45],['Casablanca',33.52,-7.58],['Munic',48.14,11.58],['Marsella',43.34,5.37],['Manchester',53.48,-2.24],['Boston',42.36,-71.06],['Nova Orleans',29.95,-90.06],['Cancún',21.15,-86.85],['Hiroshima',34.39,132.46],['Tunis',36.80,10.17],['Alger',36.67,3.06],['Brasília',-15.79,-47.88]];
const CITY_H=[['Nairobi',-1.29,36.82],['Lima',-12.05,-77.02],['Santiago de Xile',-33.45,-70.67],['Jakarta',-6.21,106.85],['Manila',14.60,120.98],['Hanoi',21.03,105.85],['Teheran',35.69,51.39],['Lagos',6.55,3.36],['Anchorage',61.18,-149.84],['Auckland',-36.85,174.76],['Bogotà',4.71,-74.07],['Ulan Bator',47.89,106.91],['Addis Abeba',9.03,38.74],['Perth',-31.95,115.86],['Karachi',24.87,67.00],['Quito',-0.18,-78.47],['La Paz',-16.50,-68.15],['Montevideo',-34.79,-56.19],['Caracas',10.48,-66.90],['Dakar',14.74,-17.24],['Accra',5.65,-0.24],['Kinshasa',-4.32,15.31],['Antananarivo',-18.88,47.51],['Johannesburg',-26.20,28.05],['Bagdad',33.31,44.37],['Riad',24.71,46.68],['Katmandú',27.72,85.32],['Colombo',6.93,79.95],['Kuala Lumpur',3.14,101.69],['Taixkent',41.30,69.24],['Bakú',40.44,49.85],['Tbilissi',41.72,44.79],['Honolulu',21.33,-157.88],['Dhaka',23.81,90.41],['Vladivostok',43.25,131.93],['Wellington',-41.29,174.78],['Nuuk',64.33,-51.78],['Asunción',-25.26,-57.58],['Ciutat de Panamà',9.06,-79.56],['San Juan de Puerto Rico',18.42,-66.10],['Khartum',15.50,32.56],['Luanda',-8.90,13.29],['Windhoek',-22.56,17.08],['Dar es Salaam',-6.84,39.16],['Kabul',34.53,69.17],['Rangun',16.87,96.20],['Phnom Penh',11.56,104.93],['Taipei',25.03,121.57],['Novossibirsk',55.03,82.92],['Darwin',-12.56,130.84]];
const geo2n=(lat,lon)=>[((lon-MAPV.L0)*MAPV.K)/MAPV.W,((MAPV.A1-lat)*MAPV.K)/MAPV.H];
const n2geo=(x,y)=>[MAPV.A1-y*MAPV.H/MAPV.K,x*MAPV.W/MAPV.K+MAPV.L0];
const hav=(a,b,c,d)=>{const R=6371,t=Math.PI/180,dl=(c-a)*t,dn=(d-b)*t,h=Math.sin(dl/2)**2+Math.cos(a*t)*Math.cos(c*t)*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(h))};
/* 1 punt menys per cada 50 km: a 5.000 km o més, zero */
const kmPts=km=>Math.max(0,Math.round(100-km/50));
async function mapa(list){
  const pts=new Map(list.map(p=>[p,0])),err=new Map(list.map(p=>[p,0])),cs=PRAC?fresh('wcity2E',CITY_E,1):[...fresh('wcity2E',CITY_E,1),...fresh('wcity2M',CITY_M,1),...fresh('wcity2H',CITY_H,1)],LV=['Fàcil','Mitjana','Difícil'],miss=new Set();let n=0;
  const tot=p=>nPts(pts.get(p)),land=list.some(p=>p.bot)?await MG3D.worldLand().catch(()=>()=>true):null;
  /* a la tele, una bola del món en 3D (globe, a mg3d.js) */
  const G=await MG3D.globe(list),say=(a,b)=>G.title(`<div>${a}</div><div class="big" style="font-size:clamp(34px,4.2vw,64px);line-height:1;color:#fff;text-shadow:var(--relleu);text-align:center">${b}</div>`),yel=t=>`<span style="color:#ffd166">${esc(t)}</span>`;
  for(const [name,lat,lon] of cs){
    n++;const cap=`Ciutat ${n} de ${cs.length} · ${LV[n-1]}`;G.ask(lat,lon);foot(list,null,n>1?tot:null);
    say(cap+' · marqueu-la al mapa del mòbil',`On és ${yel(name)}?`);
    document.querySelector('#s3 .hud').insertAdjacentHTML('beforeend','<div id="mgSecs" style="position:absolute;right:22px;top:12px;font:400 52px \'Titols\';color:#fff;text-shadow:0 3px 0 rgba(0,0,0,.4)"></div><div class="timer" id="mgTimer" style="position:absolute;left:0;top:0;bottom:auto;width:100%;height:9px;border-radius:0"><i style="width:100%"></i></div>');
    const ans=new Map(),prev=new Map(),ok=q=>ans.has(q)?'ok':'',ex=n>1?tot:null;
    /* k: número de la ronda; un missatge endarrerit de la prova o de la ciutat d'abans no compta */
    const k=Math.floor(Math.random()*1e9),val=v=>Array.isArray(v)&&v[2]===k&&Number.isFinite(v[0])&&Number.isFinite(v[1])?[clamp(v[0],0,1),clamp(v[1],0,1)]:null;
    mgAll(list,{g:'map',city:name,secs:25,k});
    listen((p,d)=>{const v=val(d.v);if(!v)return;if(d.a==='mprev')prev.set(p,v);if(d.a==='map'&&!ans.has(p)){ans.set(p,v);mg(p,{g:'msg',msg:'Marcat! Mira la tele'});foot(list,ok,ex)}});
    const [tx,ty]=geo2n(lat,lon);
    /* els bots en saben més de les fàcils que de les difícils */
    const lv=[.025,.055,.1][n-1];
    list.filter(p=>p.bot).forEach(p=>setTimeout(()=>{if(!ans.has(p)){hit(p);const e=()=>(Math.random()+Math.random()-1)*lv;let a=[tx,ty];for(let i=0;i<40;i++){const q=[clamp(tx+e(),0,.999),clamp(ty+e()*2,0,.999)];if(land(...q)){a=q;break}}ans.set(p,a);foot(list,ok,ex)}},4000+Math.random()*12000));
    await timerBar(25000,()=>ans.size>=list.length);
    /* el mòbil envia el punt quan el seu compte arriba a zero: s'espera un moment que arribi */
    for(let i=0;i<15&&list.some(p=>!ans.has(p)&&p.online);i++)await sleep(100);stop();
    list.forEach(p=>{if(!ans.has(p)&&prev.has(p))ans.set(p,prev.get(p))}); /* ha posat el punt però no ha premut Confirmar: també val */
    const rows=list.map(p=>{const a=ans.get(p);if(!a){miss.add(p);return{p,km:Infinity,s:0}}const km=Math.round(hav(lat,lon,...n2geo(a[0],a[1]))),s=kmPts(km);err.set(p,err.get(p)+km);return{p,a,km,s}}).sort((x,y)=>x.km-y.km),on=rows.filter(r=>r.a);
    /* tot alhora: els logos, la xinxeta i les línies, amb un sol zoom */
    mgAll(list,{g:'msg',msg:name+': mira la tele!'});say(cap,`On és ${yel(name)}?`);foot(list,null,ex);{const t=$('#mgTimer');if(t)t.remove()}
    G.reveal(new Map(on.map(r=>[r.p,{ll:n2geo(r.a[0],r.a[1]),txt:fmt(r.km)+' km'}])),1300);X.sfx('zone');await sleep(1600);
    const best=on.filter(r=>r.s&&r.s===rows[0].s);
    rows.forEach(r=>pts.set(r.p,pts.get(r.p)+r.s)); /* se sumen ara: abans, el total ja deia qui havia guanyat */
    X.sfx('good');say(cap+' · '+esc(name),best.length?`${esc(best.map(r=>r.p.name).join(' i '))} ${yel(best[0].s+'/100')}`:'Ningú no s\'hi ha acostat');
    foot(list,null,p=>{const r=rows.find(x=>x.p===p);return cs.length>1&&n>1?`+${r.s} = ${pts.get(p)}`:nPts(r.s)});
    rows.forEach(r=>mg(r.p,{g:'msg',msg:r.a?`${name}: ${r.s} de 100 (a ${fmt(r.km)} km)`:'No has marcat cap lloc'}));
    await sleep(4200);
  }
  /* guanya qui suma més punts. El rècord continua sent en km, com els que ja hi ha desats */
  const ranked=rankBy(list,p=>pts.get(p));ranked.forEach(p=>{p.mgLabel=tot(p);if(!miss.has(p))p.mgRec={v:err.get(p)}});return ranked;
}

/* ======================================================================
   JOCS ANIMATS: salta amunt
   ====================================================================== */
/* =============== empats =============== */
/* grups de jugadors empatats, en ordre: el desempat es fa a la classificació, amb el dau 3D (podiumRow, a game.js) */
function findTies(ranked){
  if(ranked.team)return[]; /* per equips no hi ha desempat: tot l'equip té els mateixos daus */
  const lab=p=>p.mgTie||p.mgLabel,out=[];
  for(let i=0,j;i<ranked.length;i=j){for(j=i+1;j<ranked.length&&lab(ranked[j])&&lab(ranked[j])===lab(ranked[i]);)j++;
    const g=ranked.slice(i,j);if(g.length>1)out.push(g)}
  ranked.forEach(p=>{delete p.mgTie});
  return out;
}
/* =============== instruccions i exemples animats =============== */
const HOW={
  memory:{d:'choice',t:['Quan et toqui, toca 2 cartes al mòbil. Són al mateix lloc que a la tele.','Si fan parella, tornes a tirar (màxim 2 seguides).','1 punt per parella; la d\'or 👑 en val 2. Guanya qui en té més.']},
  banderes:{d:'choice',t:['Surt una bandera a la tele. Cada cop són més difícils!','Tria el país al mòbil abans que s\'acabi el temps.','1 punt per encert. Si empateu, guanya el més ràpid.']},
  calcula:{d:'type',t:['Llegeix la pregunta: la resposta sempre és un número.','Escriu-lo al mòbil. Tens 18 segons.','Punts per als 3 que s\'hi acosten més, i 1 de regal si el claves.']},
  dibuixa:{d:'draw',t:['Un tria una paraula i la dibuixa al mòbil.','Els altres escriuen què és. Com més ràpid, més punts!','Si t\'ho endevinen, qui dibuixa també guanya punts.']},
  mentider:{d:'type',t:['Tots teniu la mateixa paraula, menys l\'impostor.','Per torns, escriviu una pista. Després, voteu qui és l\'impostor.','2 punts si l\'enxampes. Si s\'escapa, l\'impostor en guanya 3.']},
  mesmenys:{d:'choice',t:['Surten dues coses, i una té el número tapat.','Tria si en té MÉS o MENYS. Tens 10 segons.','Cada errada et treu una vida, i en tens 2. Guanya l\'últim que queda!']},
  color:{d:'slider',t:['Mira bé el color de la tele. L\'últim, de memòria!','Mou les 3 barres del mòbil fins que sigui igual i envia\'l.','Com més s\'assembla, més punts.']},
  atura:{d:'stop',t:['La tele et diu un temps, i als 3 segons es tapa el cronòmetre.','Compta mentalment i prem PARA!','Són 3 rondes. Guanya qui s\'equivoca de menys.']},
  mapa:{d:'map',t:['La tele diu una ciutat. Tens 25 segons.','Fes zoom al mapa del mòbil, toca on és i confirma.','Com més a prop, més punts. Són 3 ciutats.']}
};

/* després ve el podi, que ja és la classificació: la taula del final del joc no cal (a la prova i als duels, sí) */
const podi=()=>!PRAC&&!!X&&!X.duel;
const J3=MG3D.init({podi,body,loop,sleep,mg,mgAll,listen,stop,shuffle,esc,headHTML,charOf,rng,sfx:(n,k)=>X&&X.sfx(n,k)});Object.assign(HOW,MG3D.HOW);
const DEMO_CSS=`.demo{position:relative;width:300px;height:300px;border-radius:28px;background:rgba(0,0,0,.25);overflow:hidden;flex:none}
.demo .ph{position:absolute;left:50%;top:50%;width:150px;height:250px;margin:-125px 0 0 -75px;border-radius:24px;background:#1f2d3d;border:6px solid #0b1a26;box-shadow:0 8px 0 rgba(0,0,0,.25)}
.demo .sc{position:absolute;inset:10px;border-radius:14px;background:#f7f3ea;overflow:hidden}
.demo .fg{position:absolute;font-size:40px;filter:drop-shadow(0 3px 2px rgba(0,0,0,.4))}
@keyframes dTap{0%,100%{transform:translate(0,0) scale(1)}50%{transform:translate(0,10px) scale(.92)}}
@keyframes dBtn{0%,100%{transform:scale(1)}50%{transform:scale(.92)}}
@keyframes dJoy{0%{transform:translate(-50%,-50%) translate(0,-30px)}25%{transform:translate(-50%,-50%) translate(30px,0)}50%{transform:translate(-50%,-50%) translate(0,30px)}75%{transform:translate(-50%,-50%) translate(-30px,0)}100%{transform:translate(-50%,-50%) translate(0,-30px)}}
@keyframes dTilt{0%,100%{transform:rotate(-22deg)}50%{transform:rotate(22deg)}}
@keyframes dType{0%{width:0}60%,100%{width:100%}}
@keyframes dPick{0%,30%{background:#3a86ff}40%,100%{background:#2ec4b6}}
@keyframes dDraw{to{stroke-dashoffset:0}}
@keyframes dArr{0%,100%{background:#3a86ff}20%,40%{background:#ffd166}}
@keyframes dDot{0%{left:12%;top:12%}25%{left:62%;top:12%}50%{left:62%;top:62%}75%{left:37%;top:62%}100%{left:37%;top:37%}}
@keyframes dPull{0%,10%{transform:none;opacity:1}55%,70%{transform:translate(-34px,46px);opacity:1}76%,100%{transform:translate(-34px,46px);opacity:0}}
@keyframes dShot{0%,72%{transform:none;opacity:1}92%{transform:translate(58px,-78px);opacity:1}100%{transform:translate(58px,-78px);opacity:0}}
@keyframes dSlide{0%,100%{left:10%}50%{left:75%}}
@keyframes dMole{0%,100%{transform:translateY(60%) scale(.4);opacity:0}30%,70%{transform:none;opacity:1}}
@keyframes dPin{0%{transform:translate(-50%,-300%);opacity:0}40%{transform:translate(-50%,-50%);opacity:1}100%{transform:translate(-50%,-50%)}}
@keyframes dZoom{0%,30%{transform:scale(1)}60%,100%{transform:scale(1.9) translate(10%,10%)}}
@keyframes dCount{0%{content:'0,00'}}
@keyframes dRun{0%{left:5%}100%{left:80%}}`;
function demoHTML(type){
  const ph=inner=>`<div class="ph"><div class="sc">${inner}</div></div>`;
  switch(type){
    case 'tap':return ph(`<div style="position:absolute;inset:30px 14px;border-radius:16px;background:#ff5a5f;display:grid;place-items:center;font:400 26px 'Titols';color:#fff;animation:dBtn .35s infinite">TOCA!</div>`)+`<div class="fg" style="left:160px;top:150px;animation:dTap .35s infinite">👆</div>`;
    case 'joy':return ph(`<div style="position:absolute;left:50%;top:50%;width:100px;height:100px;margin:-50px 0 0 -50px;border-radius:50%;background:#c7d3dd;border:4px solid #1f2d3d"></div><div style="position:absolute;left:50%;top:50%;width:38px;height:38px;border-radius:50%;background:#ff5a5f;border:4px solid #fff;animation:dJoy 2.4s infinite linear"></div>`)+`<div class="fg" style="left:170px;top:170px">👆</div>`;
    case 'sling':return ph(`<div style="position:absolute;inset:0;background:#55c76b"></div><div style="position:absolute;left:92px;top:26px;width:30px;height:14px;border-radius:50%;background:#14251a;border:3px solid #fff"></div><div style="position:absolute;left:34px;top:112px;width:26px;height:26px;border-radius:50%;background:#fff;border:4px solid #1f2d3d;animation:dShot 2.6s infinite"></div>`)+`<div class="fg" style="left:112px;top:128px;animation:dPull 2.6s infinite">👆</div>`;
    case 'type':return ph(`<div style="position:absolute;left:10px;right:10px;top:50px;height:40px;border:3px solid #1f2d3d;border-radius:10px;background:#fff;overflow:hidden"><div style="white-space:nowrap;overflow:hidden;font:800 20px Nunito;color:#1f2d3d;padding:6px;animation:dType 2.4s steps(8) infinite">tamborí|</div></div><div style="position:absolute;left:10px;right:10px;top:110px;height:44px;border-radius:12px;background:#2ec4b6;display:grid;place-items:center;font:800 18px Nunito;color:#fff">Enviar</div><div style="position:absolute;left:6px;right:6px;bottom:6px;height:60px;border-radius:8px;background:repeating-linear-gradient(90deg,#d5dbe0 0 18px,#eef1f3 18px 22px)"></div>`);
    case 'talla':return ph(`<div style="position:absolute;inset:0;display:grid;place-items:center;font-size:100px">🧀</div><div style="position:absolute;left:50%;top:14%;height:72%;border-left:6px dashed #e8303a;transform:rotate(14deg)"></div>`)+`<div class="fg" style="left:150px;top:170px">👆</div>`;
    case 'choice':return ph(`${['A','B','C','D'].map((l,i)=>`<div style="position:absolute;left:10px;right:10px;top:${18+i*52}px;height:42px;border-radius:12px;background:#3a86ff;${i===2?'animation:dPick 2s infinite;':''}color:#fff;font:800 18px Nunito;display:grid;place-items:center">${l}</div>`).join('')}`)+`<div class="fg" style="left:170px;top:170px;animation:dTap 2s infinite">👆</div>`;
    case 'draw':return ph(`<svg viewBox="0 0 130 210" style="position:absolute;inset:0;width:100%;height:100%"><path d="M30 150 Q65 40 100 150 M42 110 H88" fill="none" stroke="#1f2d3d" stroke-width="6" stroke-linecap="round" stroke-dasharray="300" stroke-dashoffset="300" style="animation:dDraw 2.4s infinite"/><circle cx="65" cy="60" r="16" fill="none" stroke="#ff5a5f" stroke-width="5" stroke-dasharray="120" stroke-dashoffset="120" style="animation:dDraw 2.4s .6s infinite"/></svg>`)+`<div class="fg" style="left:160px;top:150px">✏️</div>`;
    case 'arrows':return `<div style="position:absolute;left:20px;top:30px;width:150px;height:150px;background:#2e9e4f;border-radius:16px;background-image:linear-gradient(#1f7a3c 6px,transparent 6px),linear-gradient(90deg,#1f7a3c 6px,transparent 6px);background-size:50px 50px"><div style="position:absolute;width:26px;height:26px;border-radius:50%;background:#ffd166;border:3px solid #fff;animation:dDot 3s infinite steps(1)"></div></div>`+`<div style="position:absolute;right:20px;bottom:30px;width:120px;height:120px">${[['↑',40,0,0],['→',80,40,.75],['↓',40,80,1.5],['←',0,40,2.25]].map(([a,x,y,dl])=>`<div style="position:absolute;left:${x}px;top:${y}px;width:40px;height:40px;border-radius:10px;background:#3a86ff;color:#fff;display:grid;place-items:center;font:800 22px Nunito;animation:dArr 3s ${dl}s infinite">${a}</div>`).join('')}</div>`;
    case 'stop':return ph(`<div style="position:absolute;top:40px;left:0;right:0;text-align:center;font:400 34px 'Titols';color:#1f2d3d" class="dct">0,00</div><div style="position:absolute;left:12px;right:12px;bottom:20px;height:80px;border-radius:16px;background:#ff5a5f;display:grid;place-items:center;font:400 26px 'Titols';color:#fff;animation:dBtn 3s infinite">PARA!</div>`)+`<div class="fg" style="left:170px;top:190px;animation:dTap 3s infinite">👆</div>`;
    case 'run':return `<div style="position:absolute;left:10px;right:10px;top:40px;height:60px;background:#efcd8a;border-radius:10px"><div style="position:absolute;top:8px;font-size:38px;animation:dRun 3s infinite linear">🏃</div><div style="position:absolute;left:55%;right:0;top:0;bottom:0;background:linear-gradient(90deg,rgba(235,240,245,0),rgba(235,240,245,.97))"></div></div>`+`<div style="position:absolute;left:60px;right:60px;bottom:40px;height:90px;border-radius:18px;background:#f77f00;display:grid;place-items:center;font:400 20px 'Titols';color:#fff">MANTÉN<br>PREMUT</div><div class="fg" style="left:150px;top:200px">👆</div>`;
    case 'slider':return ph(`<div style="height:70px;margin:10px;border-radius:12px;background:#ff8fab;animation:dPick 3s infinite"></div>${[0,1,2].map(i=>`<div style="position:relative;height:14px;margin:18px 12px;border-radius:8px;background:linear-gradient(90deg,#ff5a5f,#ffd166,#2ec4b6,#3a86ff)"><i style="position:absolute;top:-6px;width:20px;height:26px;border-radius:7px;background:#fff;border:3px solid #1f2d3d;animation:dSlide ${2+i*.6}s infinite"></i></div>`).join('')}`);
    case 'moles':return ph(`<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;padding:20px 8px">${Array.from({length:9},(_,i)=>`<div style="aspect-ratio:1;border-radius:50%;background:#5e3d27;display:grid;place-items:center;font-size:24px;overflow:hidden">${[1,5,6].includes(i)?`<span style="animation:dMole ${1.2+i*.15}s ${i*.2}s infinite">${i===5?'⭐':i===6?'💣':'🐹'}</span>`:''}</div>`).join('')}</div>`)+`<div class="fg" style="left:160px;top:120px;animation:dTap 1.2s infinite">👆</div>`;
    case 'map':return ph(`<div style="position:absolute;inset:0;background:#7fcbe8;animation:dZoom 3s infinite alternate;transform-origin:60% 40%"><div style="position:absolute;left:25%;top:20%;width:55%;height:45%;background:#f4e7c3;border-radius:40% 30% 45% 35%"></div><div style="position:absolute;left:60%;top:40%;width:16px;height:16px;border-radius:50%;background:#ff5a5f;border:3px solid #fff;animation:dPin 3s infinite"></div></div>`)+`<div class="fg" style="left:120px;top:160px">🤏</div>`;
  }
  return '';
}
/* atura el joc que hi hagi en marxa: tot el que esperava queda tallat i els seus temporitzadors, esborrats */
function halt(){EPOCH++;stop();timers.forEach(t=>{clearTimeout(t);clearInterval(t)});timers.clear()}
/* espera (2,5 s com a molt) que l'escena del joc ja s'hagi dibuixat */
async function aPunt(){const t=performance.now();let ok=0;while(ok<2&&performance.now()-t<2500){await new Promise(requestAnimationFrame);ok=$('#s3')&&!MG3D.busy()?ok+1:0}}
/* deixa quieta a la pantalla l'última imatge del que es veu (amb els rètols) mentre a sota es prepara el que ve. Torna com treure-la */
function tapaFoto(){let f=null;try{f=MG3D.foto()}catch(e){console.warn('foto',e)}if(!f)return null;
  const o=document.createElement('div'),c=document.createElement('canvas'),h=$('#s3 .hud');o.style.cssText='position:absolute;inset:0;z-index:46;overflow:hidden';c.width=f.width;c.height=f.height;c.getContext('2d').drawImage(f,0,0);c.style.cssText='position:absolute;inset:0;width:100%;height:100%';
  o.appendChild(c);if(h){const k=h.cloneNode(true);k.querySelectorAll('*').forEach(e=>e.style.animation='none');o.appendChild(k)}o.id='tapa';$('#board').appendChild(o);return()=>o.remove()}
/* deixa la pantalla del joc a punt (els concursos, amb el plató) */
function setStage(g,list){MG3D.id=g.id;
  const prop={banderes:'btn',mesmenys:'btn',calcula:'keys',color:'easel',dibuixa:'sign',mentider:'sign'}[g.id];
  if(prop){$('#mg').classList.add('show');MG3D.open(list,{prop,ph:['dibuixa','banderes'].includes(g.id)?.27:.35})}else $('#mg').classList.remove('show')}
/* pantalla d'explicació. A l'esquerra corre el joc de debò, en petit, i tothom el pot provar amb el mòbil tantes vegades com vulgui;
   quan tots han premut «Estic llest!» la prova s'atura i comença la partida. No compta cap punt */
async function readyScreen(g,list,rec){
  if(window.Sfx){Sfx.track(g.id==='corda'?null:'prova');Sfx.prep&&Sfx.prep(g.id)} /* música de la prova; a la corda no, que s'ha de sentir el tambor */
  const h=HOW[g.id]||{d:'tap',t:[g.desc]},sol=list.find(p=>p.mgSol);/* als d'1 contra tots, les regles diuen qui va sol: {…} és el text si encara no se sap */aPunt().then(()=>{if(!over&&window.Sfx&&Sfx.jingle)Sfx.jingle('entrada')});
  if(!$('#demoCss')){const st=document.createElement('style');st.id='demoCss';st.textContent=DEMO_CSS;document.head.appendChild(st)}
  const ready=new Set(),M=$('#mg'),B=$('#board');
  const pl=()=>list.map(p=>`<div class="ipl"><span class="ihd" style="background:${p.color}">${charOf(p)?`<img src="${charOf(p).round}" alt="" style="width:100%;height:100%;display:block">`:esc(p.name[0])}</span><span class="itag ${ready.has(p)?'ok':''}">${ready.has(p)?'LLEST ✓':esc(p.name)}</span></div>`).join('');
  const I=document.createElement('div');I.id='mgi';
  /* sota la prova hi ha el vídeo del joc (o l'exemple animat): es veu mentre carrega, o si la prova fallés */
  const mr=rec&&window.Records&&Records.DEF[g.id]&&(Records.load().g[g.id]||[])[0]; /* el rècord a batre */
  I.innerHTML=`<div class="icard"><div class="iban">${esc(g.name)}</div>${mr?`<div class="irec"><small>🏆 Rècord:</small><b>${esc(mr.n)}</b><span>${esc(Records.txt(g.id,mr))}</span></div>`:''}
    <div class="irow"><div class="ivid"><div class="demo">${demoHTML(h.d)}</div>${['golf','cadires','pica','talla','corda','castellers','cec','kart','tira','comba','ganxo','allau','pop'].includes(g.id)?'':`<video src="mgv/${g.id}.mp4?v=1" autoplay muted loop playsinline></video>`}</div><div class="irules">${h.t.map((x,i)=>`<div class="irule"><b>${i+1}</b><span>${esc(x.replace(/\{(.+?)\}/,(_,q)=>sol?sol.name:q))}</span></div>`).join('')}</div></div>
    <div class="ifoot"><div class="iplayers">${pl()}</div><div class="ihint">${DRETS.includes(g.id)?'📱 Poseu el mòbil dret. ':'Al mòbil: '} 🎮 Provar-ho i, quan ho tingueu clar,<span class="illest">👍 Estic llest!</span><small id="iquants"></small></div><button id="rdGo" class="ibtn">Començar ja</button></div></div>`;
  B.appendChild(I);const v=I.querySelector('video');if(v)v.onerror=()=>v.remove();
  const bd=document.createElement('div');bd.id='ibadge';bd.textContent='🎮 PROVA · no compta';B.appendChild(bd);
  /* el joc es dibuixa a mida de pantalla i s'encongeix sencer fins a encaixar al requadre */
  const place=()=>{const q=I.querySelector('.ivid'),R=I.querySelector('.irules');
    /* les regles, tan grosses com es pugui sense passar de l'alçada del requadre */
    for(let f=1;R.style.setProperty('--rf',f),f>.6&&R.offsetHeight>q.offsetHeight+1;f-=.04);
    const r=q.getBoundingClientRect(),b=B.getBoundingClientRect(),x=r.left+q.clientLeft,y=r.top+q.clientTop,k=q.clientWidth/innerWidth;
    M.style.transform=`translate(${x}px,${y}px) scale(${k},${q.clientHeight/innerHeight})`;M.style.borderRadius=15/k+'px';bd.style.left=x-b.left+q.clientWidth/2+'px';bd.style.top=r.bottom-b.top+'px'};
  M.classList.add('prac');place();addEventListener('resize',place);
  PRAC={ready,id:g.id,t:Date.now()};SEEN={};MG3D.q=.7;
  let go,over=false,tm=0;const done=new Promise(r=>go=()=>{over=true;r()}); /* un cop tothom està llest, la prova ja no torna a començar sota el cercle */
  let was='';const upd=()=>{if(over)return;const q=list.map(p=>+ready.has(p)).join();if(q!==was){was=q;I.querySelectorAll('.itag').forEach((e,i)=>{const p=list[i],on=ready.has(p);e.classList.toggle('ok',on);e.textContent=on?'LLEST ✓':p.name})} /* només el que canvia: refer les cares cada segon donava estrebades a la prova */
    const hu=list.filter(p=>ready.has(p)||p.bot||p.online);I.querySelector('#iquants').textContent=`${ready.size} de ${hu.length} a punt`;
    const all=list.every(p=>ready.has(p)||(!p.bot&&!p.online));if(all&&!tm)tm=rawT(go,900);else if(!all&&tm){clearTimeout(tm);tm=0}};
  /* qui prem «Estic llest!» pot continuar provant mentre espera, i desdir-se'n */
  onReady=(p,on)=>{if(over||!list.includes(p)||ready.has(p)===on)return;if(on){ready.add(p);X.sfx('ready')}else ready.delete(p);if(p.lastUI)p.lastUI.rd=on;upd()};
  $('#rdGo').onclick=()=>go();
  list.filter(p=>p.bot).forEach(p=>rawT(()=>onReady&&onReady(p,true),1200+Math.random()*2500));
  const iv=rawI(upd,1000); /* si algú es desconnecta, no s'ha d'esperar per sempre */
  (async()=>{while(!over){
    try{mgAll(list,{g:'msg',msg:'Ara el pots provar! Mira la tele'});setStage(g,list);await g.run(list)}
    catch(e){if(over||e===SKIP)return;console.warn('prova',g.id,e);halt();MG3D.end();M.style.visibility='hidden';bd.remove();mgAll(list,{g:'msg',msg:'Mira la tele: aviat comencem'});return}
    if(over)return;halt();MG3D.end();screen(g.name,g.desc,g.color)}})();
  upd();place(); /* amb el recompte escrit la targeta creix una mica: es torna a encaixar la prova */
  return{done,
    /* treu la prova i deixa la pantalla neta per a la partida. tapa: la targeta s'hi queda, quieta i amb l'última imatge de la prova, fins que la partida ja es veu; llavors s'hi salta de cop, sense cap transició */
    close(tapa){if(over===2)return;over=2;
      if(tapa){const q=I.querySelector('.ivid'),c=document.createElement('canvas');let f=null;try{f=MG3D.foto()}catch(e){console.warn('foto',e)}
        if(f){c.width=f.width;c.height=f.height;c.getContext('2d').drawImage(f,0,0);c.style.cssText='position:absolute;inset:0;width:100%;height:100%';q.appendChild(c)}
        I.style.zIndex=45}clearInterval(iv);clearTimeout(tm);removeEventListener('resize',place);halt();MG3D.end();PRAC=onReady=null;MG3D.q=1;if(!tapa)I.remove();bd.remove();
      list.forEach(p=>{delete p.mgLabel;delete p.mgTie;delete p.mgRes;delete p.mgRec});M.classList.remove('prac','show');M.style.transform=M.style.borderRadius=M.style.visibility='';screen(g.name,g.desc,g.color)},
    async obre(){await aPunt();I.remove()}};
}
/* ===== més repertori perquè no es repeteixi ===== */
EST.push(
["En quin any va caure el mur de Berlín?",1989,"",1],
["En quin any es va inaugurar el Camp Nou?",1957,"",3],
["A quants graus es congela l'aigua (ºF)?",32,"ºF",3],
["En quin any va començar la Primera Guerra Mundial?",1914,"",1],["Quants elements té la taula periòdica?",118,"",2],
["Quants metres fa la Pica d'Estats?",3143,"m",2],["Quants cops batega un cor en repòs per minut (aprox.)?",70,"bpm",2],
["Quantes Champions ha guanyat el Barça masculí?",5,"",2],["En quin any es va començar a construir la Sagrada Família?",1882,"",2],
["Quants km té la costa de Catalunya (aprox.)?",690,"km",3],["Quantes comarques té Catalunya?",43,"",2],["Quants municipis té l'Alt Penedès?",27,"",3],
["Quants anys viu una tortuga gegant (aprox.)?",150,"anys",2],
["Quantes llengües oficials té Suïssa?",4,"",2],["Quantes persones cabran al Camp Nou quan estigui acabat (aprox.)?",105000,"",2],
["Quants segons té un dia?",86400,"s",2],["En quin any es va crear Google?",1998,"",2],["Quants ulls té una aranya normalment?",8,"",2],
["En quin any va morir Freddie Mercury?",1991,"",2],["Quants km/h va el TGV més ràpid en servei (aprox.)?",320,"km/h",2],
["Quants metres fa el Burj Khalifa?",828,"m",3],
);
MM.push(
{q:"Alçada",u:"m",it:[["Everest",8849],["Aneto",3404],["Pica d'Estats",3143],["Montserrat (Sant Jeroni)",1236],["Tibidabo",512],["Torre Eiffel",330],["Sagrada Família",172],["Mont Blanc",4806],["Teide",3715],["Kilimanjaro",5895],["Burj Khalifa",828],["Montseny (Turó de l'Home)",1706]]},
{q:"Població (milions)",u:"M",it:[["Xina",1410],["Índia",1430],["Estats Units",335],["Brasil",216],["Japó",124],["Alemanya",84],["França",68],["Espanya",48],["Catalunya",8],["Andorra",0.08],["Islàndia",0.38],["Portugal",10]]},
{q:"Any d'estrena",u:"",it:[["Titanic",1997],["Star Wars",1977],["El Rei Lleó",1994],["Shrek",2001],["Frozen",2013],["Toy Story",1995],["Harry Potter 3",2004],["Avatar",2009],["Jurassic Park",1993],["Barbie",2023],["Matrix",1999],["Coco",2017]]},
{q:"Pes mitjà",u:"kg",it:[["Balena blava",150000],["Elefant africà",6000],["Hipopòtam",1500],["Girafa",1200],["Os polar",450],["Lleó",190],["Humà",70],["Gos labrador",30],["Gat",4.5],["Gallina",2],["Hàmster",0.1],["Colibrí",0.003]]},
{q:"Vida mitjana",u:"anys",it:[["Tortuga gegant",150],["Elefant",65],["Humà",80],["Cavall",28],["Gos",12],["Gat",15],["Conill",9],["Hàmster",2.5],["Papallona",0.1],["Lloro",50],["Balena de Groenlàndia",200],["Ratolí",2]]},
{q:"Distància en línia recta des de Barcelona",u:"km",it:[["Girona",85],["Lleida",132],["Madrid",505],["París",830],["Londres",1140],["Roma",860],["Nova York",6170],["Tòquio",10400],["Sydney",17200],["Vilafranca del Penedès",40],["Andorra la Vella",136]]},
{q:"Graus de temperatura de fusió",u:"ºC",it:[["Gel",0],["Xocolata",34],["Plom",327],["Alumini",660],["Or",1064],["Ferro",1538],["Tungstè",3422],["Estany",232],["Cera d'espelma",60],["Plata",962],["Coure",1085]]}
);
LIAR.push(
["castell","palau",["torres","muralla","cavallers"],["rei","luxe","jardins"]],["dofí","tauró",["intel·ligent","salta","mar"],["dents","perill","mar"]],
["paella","fideuà",["arròs","diumenge","safrà"],["fideus","allioli","marisc"]],["violí","guitarra",["arc","cordes","orquestra"],["cordes","acords","foc de camp"]],
["coixí","manta",["dormir","tou","plomes"],["llana","sofà","abrigar"]],["fantasma","zombi",["llençol","transparent","por"],["cervells","caminar lent","por"]],
["iglú","tenda",["gel","esquimal","fred"],["acampada","piquetes","muntanya"]],["sushi","paella",["arròs","peix cru","palets"],["arròs","diumenge","safrà"]],
["Halloween","Carnaval",["carabassa","por","caramels"],["disfresses","rua","confeti"]],["pirata","mariner",["lloro","tresor","pota de pal"],["vaixell","nus","gorra"]],
["volcà","guèiser",["lava","erupció","cràter"],["aigua calenta","Islàndia","vapor"]],["astronauta","pilot",["espai","coet","casc"],["avió","cabina","aeroport"]],
["metge","infermer",["recepta","bata","consulta"],["injecció","hospital","torn de nit"]],["ascensor","escales mecàniques",["botó","pis","cabina"],["centre comercial","pujar","esglaons"]],
["Netflix","cinema",["sèrie","sofà","subscripció"],["crispetes","pantalla gran","entrada"]],["selfie","fotografia",["mòbil","braç","filtre"],["càmera","àlbum","record"]],
["pingüí","foca",["gel","esmòquing","no vola"],["gel","bigotis","aplaudir"]],["hamburguesa","entrepà",["pa rodó","carn","patates"],["barra","pernil","esmorzar"]],
["discoteca","concert",["DJ","ballar","nit"],["escenari","entrades","cantant"]],["pastís","galetes",["espelmes","aniversari","nata"],["forn","xocolata","mullar a la llet"]],
["examen","deures",["nota","aula","nervis"],["casa","llibreta","professor"]],["platja nudista","spa",["sense roba","sorra","sol"],["massatge","jacuzzi","barnús"]],
["calçotada","barbacoa",["salsa","pitet","ceba"],["carn","brasa","jardí"]],["castellers","dansaires",["pinya","enxaneta","faixa"],["música","sardana","rotllana"]],
["Caga Tió","Pare Noel",["bastó","tronc","manta"],["barba","trineu","xemeneia"]],["hoquei patins","patinatge",["estic","porteria","bola"],["pista","girs","música"]],
["vermut","aperitiu",["diumenge","olives","vermell"],["patates","abans de dinar","cervesa"]],["festa major","revetlla",["envelat","orquestra","poble"],["coca","petards","Sant Joan"]],
["gimnàs","piscina",["peses","màquines","suar"],["aigua","banyador","nedar"]],["TikTok","Instagram",["vídeos curts","ball","algoritme"],["fotos","històries","seguidors"]]
);
Object.assign(HINT,{castell:'història',dofí:'aigua',paella:'platja',violí:'música',coixí:'casa',fantasma:'nit',iglú:'casa',sushi:'menjar',Halloween:'festa',pirata:'aventura',volcà:'muntanya',astronauta:'feina',metge:'salut',ascensor:'edifici',Netflix:'pantalla',selfie:'foto',pingüí:'animal',hamburguesa:'menjar',discoteca:'festa',pastís:'celebració',examen:'escola','platja nudista':'vacances',calçotada:'menjar','castellers':'tradició','Caga Tió':'Nadal','hoquei patins':'esport',vermut:'beguda','festa major':'estiu',gimnàs:'esport',TikTok:'mòbil'});
WORDS.push("eclipse solar","ressaca","efecte papallona","déjà-vu","gravetat zero","ludopatia","influencer","teletreball","jet lag","nostàlgia","al·lèrgia al pol·len","embús de trànsit","examen de recuperació","calçotada","casteller","tramuntana","festa major","enxaneta","caga tió","sardana","porró","coca de Sant Joan","pubilla","correfoc","gegants i capgrossos","bolet verinós","pluja d'estels","forat negre","marea alta","terratrèmol","tsunami","boira","aurora boreal","càmping","flotador","dutxa d'aigua freda","despertador","insomni","esternut","singlot","mal de panxa","rentadora","paperera de reciclatge","contrasenya oblidada","bateria baixa","cobertura zero","àudio de WhatsApp","videotrucada","emoji","captura de pantalla","codi QR","autocorrector","spoiler","clickbait","maratonar una sèrie","palomitero","cita a cegues","primer petó","proposta de matrimoni","divorci","sogra","nòvia gelosa","mal perdedor","gol en pròpia porta","fora de joc","targeta vermella","VAR","penal fallat","pròrroga","hat-trick","dopatge","mascota de l'equip","olla a pressió","microones","congelador","nevera buida","rebaixes","cua del súper","tiquet de compra","propina","factura de la llum");

const GAMES=[
  {id:'memory',icon:'🃏',name:'Memory',desc:'Troba les parelles: si encertes, tornes a tirar',color:'#e63946',run:J3.memory},
  {id:'calcula',icon:'🧮',name:'Calcula',desc:'Qui s\'acosta més al número guanya',color:'#ffb400',run:calcula},
  {id:'dibuixa',icon:'🎨',name:'Pinturillo',desc:'Un dibuixa al mòbil i els altres endevinen',color:'#ff8fab',run:dibuixa},
  {id:'mentider',icon:'🕵️',name:'L\'impostor',desc:'Tots teniu la paraula menys l\'impostor, que només té una pista',color:'#8338ec',run:mentider},
  {id:'mesmenys',icon:'⚖️',name:'Més o menys',desc:'Encerta o perds una vida',color:'#06a77d',run:mesmenys},
  {id:'color',icon:'🖌️',name:'Pinta el color',desc:'Reprodueix el color de la tele',color:'#ff006e',run:color},
  {id:'atura',icon:'⏱️',name:'Atura el temps',desc:'Para el cronòmetre al segon exacte, a cegues',color:'#3a86ff',run:J3.atura},
  {id:'cegues',icon:'🙈',name:'Cursa a cegues',desc:'Corre i atura\'t just als metres que et diuen',color:'#2e9e4f',run:J3.cegues},
  {id:'salta',icon:'🦘',name:'Salta amunt',desc:'Salta de plataforma en plataforma fins al cel',color:'#3a86ff',run:J3.salta},
  {id:'trilero',icon:'🥤',name:'Triler scam',desc:'Segueix la teva bola sota els gots',color:'#d92f45',run:J3.trilero},
  {id:'drac',icon:'🐉',name:'Foto al drac',desc:'Fes la foto just quan passi el drac',color:'#2fae8f',run:J3.drac},
  {id:'punys',icon:'🥊',name:'Cul calent',desc:'Pica\'ls per darrere i fes-los caure del cel',color:'#e8484f',run:J3.punys},
  {id:'gel',icon:'🐧',name:'Pingüins al gel',desc:'El gel es trenca on trepitges: sigues l\'últim dret',color:'#4cc9f0',run:J3.gel},
  {id:'tren',icon:'🚂',name:'El tren ple',desc:'Compta quants passatgers hi van',color:'#e8484f',run:J3.tren},
  {id:'banderes',icon:'🏳️',name:'Banderes',desc:'Endevina de quin país és la bandera',color:'#3a86ff',run:banderes},
  {id:'mapa',icon:'🌍',name:'GeoGuesser',desc:'Marca la ciutat al mapa del món',color:'#19b5c9',run:mapa},
  {id:'golf',icon:'⛳',name:'Minigolf',desc:'Estira el dit enrere, deixa\'l anar i arriba primer al forat',color:'#3fae57',run:J3.golf},
  {id:'cadires',icon:'🪑',name:'Joc de les cadires',desc:'Quan pari la música, corre a seure: sempre falta una cadira',color:'#ff7a3d',run:J3.cadires},
  {id:'pica',icon:'👹',name:'Pica paret',desc:'Corre mentre l\'ogre pica i queda\'t quiet quan es gira',color:'#6f9a44',run:J3.pica},
  {id:'talla',icon:'🧀',name:'Talla per la meitat',desc:'Fes una ratlla amb el dit i parteix la figura en dues meitats iguals',color:'#f5a623',run:J3.talla},
  {id:'corda',icon:'🪢',name:'Estirar la corda',desc:'Toqueu tots a cada cop de tambor i tireu l\'altre equip a la boca del drac',color:'#d9483b',run:J3.corda},
  {id:'castellers',icon:'🧍',name:'Castellers',desc:'Deixa caure els castellers, compensa la torre i aixeca el castell més alt',color:'#c2303c',run:J3.castellers},
  {id:'cec',icon:'🔦',name:'El cec i el guia',desc:'Un corre a les fosques i l\'altre el guia cridant amb el mapa al mòbil',color:'#4b3f9e',run:J3.cec},
  {id:'kart',icon:'🏎️',name:'Cotxe boig',desc:'Per parelles: un condueix i l\'altre llança plàtans i cocos',color:'#ff7a3d',run:J3.kart},
  {id:'tira',icon:'🎯',name:'Tiraxines',desc:'Per equips: surts volant i has de caure en picat a una diana de dards gegant que gira',color:'#2ba9cd',run:J3.tira},
  {id:'comba',icon:'🤸',name:'Salta la corda',desc:'Per equips: tots a la mateixa corda superllarga! Salteu i aguanteu més que els altres',color:'#ff8a2b',run:J3.comba,proves:1},
  {id:'ganxo',icon:'🧸',name:'La màquina de ganxo',desc:'1 contra tots: un porta el ganxo i els altres són els peluixos',color:'#e23d4b',run:J3.ganxo},
  {id:'allau',icon:'🪵',name:'L\'allau',desc:'1 contra tots: feu recular el gegant fins que caigui al cràter',color:'#e8612c',run:J3.allau},
  {id:'pop',icon:'🐙',name:'El pop enfadat',desc:'1 contra tots: el pop trenca el rai a cops de tentacle i els altres se n\'escapen',color:'#1f9fc4',run:J3.pop}
];
/* =============== MÉS REPERTORI (desembre 2026) =============== */
/* Més o menys: temes nous, sense empats dins de cada tema */
MM.push(
  {q:'Superfície',u:'km²',it:[['Rússia',17098246],['Canadà',9984670],['Xina',9596960],['Brasil',8515767],['Austràlia',7692024],['Índia',3287263],['Argentina',2780400],['França',551695],['Espanya',505990],['Japó',377975],['Itàlia',302073],['Catalunya',32108],['Andorra',468],['Mònaco',2]]},
  {q:'Any de fundació',u:'',it:[['Coca-Cola',1886],['Nintendo',1889],['FC Barcelona',1899],['Real Madrid',1902],['Lego',1932],['McDonald\'s',1940],['Ikea',1943],['Nike',1964],['Microsoft',1975],['Apple',1976],['Amazon',1994],['Netflix',1997],['Google',1998],['Facebook',2004]]},
  {q:'Dies d\'embaràs',u:'dies',it:[['Hàmster',16],['Ratolí',20],['Conill',31],['Gos',63],['Porc',114],['Humà',280],['Cavall',340],['Girafa',450],['Elefant',645]]},
  {q:'Diàmetre',u:'km',it:[['Sol',1392700],['Júpiter',139820],['Saturn',116460],['Urà',50724],['Neptú',49244],['Terra',12742],['Venus',12104],['Mart',6779],['Mercuri',4879],['Lluna',3474],['Plutó',2377]]},
  {q:'Any de llançament',u:'',it:[['Pac-Man',1980],['Tetris',1984],['Super Mario Bros.',1985],['Game Boy',1989],['PlayStation',1994],['Pokémon Vermell i Verd',1996],['Xbox',2001],['Wii',2006],['Minecraft',2011],['GTA V',2013],['Nintendo Switch',2017],['Among Us',2018],['PlayStation 5',2020]]}
);
/* Més o menys: temes nous (desembre 2026) */
MM.push(
  {q:'Durada de la pel·lícula',u:'min',it:[['Titanic',194],['Avatar',162],['El rei lleó',88],['Toy Story',81],['Frozen',102],['Avengers: Endgame',181],['El retorn del rei',201],['Shrek',90],['Barbie',114],['Up',96],['Harry Potter i la pedra filosofal',152]]},
  {q:'Alçada',u:'cm',it:[['Messi',170],['Pau Gasol',213],['Cristiano Ronaldo',187],['Usain Bolt',195],['Taylor Swift',180],['Danny DeVito',147],['Michael Jordan',198],['Shakira',157]]},
  {q:'Nombre d\'episodis',u:'episodis',it:[['Friends',236],['Breaking Bad',62],['Joc de trons',73],['La casa de papel',41],['The Office',201],['The Big Bang Theory',279],['Doctor House',177],['El joc del calamar',22],['Mr. Bean',15]]},
  {q:'Picor (escala Scoville)',u:'SHU',it:[['Pebrot dolç',0],['Pebrot de Padró',1000],['Jalapeño',5000],['Bitxo de caiena',40000],['Habanero',250000],['Carolina Reaper',1600000]]},
  {q:'Any d\'invenció',u:'',it:[['Impremta',1440],['Màquina de vapor',1769],['Telèfon',1876],['Bombeta',1879],['Cotxe',1886],['Avió',1903],['Televisió',1927],['Bolígraf',1938],['Fregona',1956],['Chupa Chups',1958],['Telèfon mòbil',1973],['Web (www)',1989]]},
  {q:'Pes',u:'g',it:[['Bitllet d\'euro',1],['Llapis',6],['Ou',60],['Mòbil',200],['Pilota de futbol',430],['Pilota de bàsquet',600],['Ampolla d\'aigua d\'1 litre',1000],['Portàtil',1500],['Bombona de butà plena',25000]]}
);
/* Pregunta difícil: [pregunta, 'correcta|incorrecta|incorrecta|incorrecta'] */
/* Calcula: [pregunta, resposta, unitat] */
EST.push(
  
  
  ["Quants km fa el diàmetre de la Terra (aprox.)?",12742,'km',3],
  ["A quants km de la Terra és la Lluna (aprox.)?",384400,'km',3],
  ["Quants km² fa Andorra?",468,'km²',3],
  ["Quants metres fa el Canigó?",2784,'m',3],
  ["En quin any es va inaugurar el metro de Barcelona?",1924,'',3],
  ["En quin any va néixer Messi?",1987,'',2],
  ["Quants gols oficials va marcar Messi amb el Barça?",672,'',3],
  ["En quin any es va fundar l'Espanyol?",1900,'',3],
  ["Quantes persones han caminat per la Lluna?",12,'',2],
  ["Quantes dents de llet té un nen?",20,'',2],
  ["Quants graus sota zero és el zero absolut (aprox.)?",273,'ºC',2],
  ["A quina velocitat cau en picat un falcó pelegrí (aprox.)?",390,'km/h',3],
  
  ["Quants jugadors té un equip de waterpolo a l'aigua?",7,'',2],
  
  ["En quin any va sortir el primer llibre de Harry Potter?",1997,'',2],
  ["En quin any es va estrenar 'Toy Story'?",1995,'',2],
  ["Quants cm fa el cèrcol d'una cistella de bàsquet?",45,'cm',3],
  ["En quin any es va construir el mur de Berlín?",1961,'',3],
  ["Quants anys va regnar Elisabet II del Regne Unit?",70,'',1],
  ["Quants metres fa d'alt l'Empire State Building (sense antena)?",381,'m',3],
  ["Quants minuts dura un partit de bàsquet FIBA (sense pròrroga)?",40,'min',2],
  ["En quin any va morir Gaudí?",1926,'',3]
);
/* L'impostor: [paraula, paraula semblant, pistes dels bots normals, pistes del bot impostor] i la categoria que veu l'impostor */
LIAR.push(
  ['tortuga','cargol',['closca','mar','lenta'],['closca','bava','jardí']],
  ['paraigua','impermeable',['pluja','obrir','vareta'],['pluja','caputxa','botons']],
  ['bombeta','espelma',['llum','endoll','interruptor'],['llum','foc','cera']],
  ['ratolí','hàmster',['formatge','cua','trampa'],['gàbia','roda','mascota']],
  ['bruixa','mag',['escombra','olla','berruga'],['barret','conill','vareta']],
  ['cangur','coala',['bossa','salt','Austràlia'],['eucaliptus','arbre','Austràlia']],
  ['escacs','dames',['rei','alfil','torre'],['fitxes','tauler','menjar']],
  ['patinet','monopatí',['manillar','rodes','fre'],['taula','trucs','rampa']],
  ['rellotge','calendari',['agulles','hores','tictac'],['dies','mesos','paret']],
  ['vaixell','submarí',['vela','port','coberta'],['periscopi','fons','torpede']],
  ['microones','forn',['escalfar','minuts','girar'],['pastís','graus','safata']],
  ['tobogan','gronxador',['baixar','parc','relliscar'],['amunt','cadenes','parc']],
  ['ninot de neu','iglú',['pastanaga','bufanda','boles'],['gel','esquimal','casa']],
  ['futbolí','ping-pong',['barres','ninots','bar'],['raqueta','taula','xarxa']],
  ['carta','correu electrònic',['segell','sobre','bústia'],['arrova','ordinador','adjunt']],
  ['veterinari','metge',['animals','vacuna','gos'],['hospital','bata','pacient']],
  ['xurros','bunyols',['xocolata','sucre','fregits'],['Quaresma','crema','fregits']],
  ['tió','arbre de Nadal',['bastó','manta','cantar'],['boles','llums','estrella']],
  ['Park Güell','Sagrada Família',['drac','banc','trencadís'],['torres','obres','temple']]
);
Object.assign(HINT,{tortuga:'animal',paraigua:'roba',bombeta:'casa',ratolí:'animal',bruixa:'conte',cangur:'animal',escacs:'joc',patinet:'transport',rellotge:'temps',vaixell:'mar','microones':'cuina',tobogan:'infància','ninot de neu':'hivern',futbolí:'joc',carta:'missatge',veterinari:'feina',xurros:'esmorzar',tió:'Nadal','Park Güell':'Barcelona'});
/* més repertori (23 de desembre de 2026) */
EST.push(
  
  
  ['Quants minuts té un dia?',1440,'min',1],
  
  
  
  
  ['En quin any es va enfonsar el Titanic?',1912,'',2],
  ['Quantes fitxes té un dòmino clàssic?',28,'',2],
  ['Quants cors té un pop?',3,'',2],
  ['Quantes províncies té Espanya?',50,'',2],
  ['Quants milers de km fa la llum en un segon (aprox.)?',300,'mil km',2],
  ['Quants metres fa la torre de Collserola?',288,'m',3],
  ['En quin any es va inaugurar el Liceu?',1847,'',3],
  ['Quants km fa de llarg el canal de Suez?',193,'km',3],
  ['Quants km² fa Catalunya (aprox.)?',32108,'km²',3],
  ['Quants anys tenia Mozart quan va morir?',35,'anys',3]
);
MM.push(
  {q:'Jugadors per equip al camp',u:'jugadors',it:[['Vòlei platja',2],['Polo',4],['Bàsquet',5],['Voleibol',6],['Handbol',7],['Beisbol',9],['Futbol',11],['Rugbi',15]]},
  {q:'Any d\'inauguració',u:'',it:[['Estàtua de la Llibertat',1886],['Arc de Triomf de Barcelona',1888],['Torre Eiffel',1889],['Empire State Building',1931],['Golden Gate',1937],['Camp Nou',1957],['Òpera de Sydney',1973],['Burj Khalifa',2010]]},
  {q:'Número a la taula periòdica',u:'',it:[['Hidrogen',1],['Heli',2],['Carboni',6],['Oxigen',8],['Sodi',11],['Alumini',13],['Ferro',26],['Coure',29],['Plata',47],['Or',79],['Plom',82],['Urani',92]]}
);
LIAR.push(
  ['zebra','cavall',['ratlles','sabana','pas de vianants'],['galop','estable','genet']],
  ['mussol','ratpenat',['ulls grossos','savi','nit'],['cova','cap per avall','nit']],
  ['croissant','magdalena',['França','mantega','banya'],['motlle','esponjosa','esmorzar']],
  ['castanyes','moniatos',['tardor','paperina','torrades'],['taronja','forn','dolç']],
  ['esquí','surf',['neu','pals','telecadira'],['onades','taula','neoprè']],
  ['ambulància','cotxe de policia',['llitera','sirena','hospital'],['multa','sirena','lladre']],
  ['mosquit','abella',['picada','estiu','nit'],['mel','flor','fibló']],
  ['maleta','motxilla',['rodes','facturar','viatge'],['esquena','escola','excursió']],
  ['girafa','camell',['coll llarg','taques','alta'],['gepa','desert','set']],
  ['karaoke','concert',['micròfon','lletra','desafinar'],['escenari','entrades','públic']]
);
Object.assign(HINT,{zebra:'animal',mussol:'bosc',croissant:'esmorzar',castanyes:'fred','esquí':'esport','ambulància':'urgència',mosquit:'insecte',maleta:'armari',girafa:'animal',karaoke:'festa'});
/* preguntes noves, comprovades (26 de desembre de 2026) */
EST.push(
  ['En quin any es va crear YouTube?',2005,'',1],['En quin any es va crear Facebook?',2004,'',1],['En quin any va sortir a la venda el primer iPhone?',2007,'',1],['En quin any va sortir WhatsApp?',2009,'',1],
  ['En quin any va sortir Instagram?',2010,'',1],['En quin any va morir Michael Jackson?',2009,'',1],['En quin any es va estrenar la pel·lícula Titanic?',1997,'',1],['En quin any va morir Lady Di?',1997,'',1],
  ['Quants anys tenia Amy Winehouse quan va morir?',27,'anys',1],['Quantes caselles té un sudoku?',81,'',1],['Quants segons té una hora?',3600,'s',1],['Quant sumen totes les cares d\'un dau?',21,'',1],
  ['Quantes lletres té l\'alfabet grec?',24,'',1],['Quantes boles hi ha al billar americà, amb la blanca?',16,'',1],['Quantes cartes té la baralla espanyola completa (sense comodins)?',48,'',1],['Quants jugadors té un equip de rugbi al camp?',15,'',1],
  ['Quants metres pot fer de llarg una balena blava (aprox.)?',30,'m',1],['Quants cm fa d\'ample una porteria de futbol?',732,'cm',1],['Quants països d\'Àfrica són membres de l\'ONU?',54,'',1],['En quin any va sortir la versió completa de Minecraft?',2011,'',1],
  ['En quin any va guanyar Espanya el seu primer Mundial masculí de futbol?',2010,'',1],['En quin any es va estrenar la sèrie Joc de trons?',2011,'',1],
  ['Quantes hores dorm un coala al dia (aprox.)?',20,'h',2],['Quants metres fa el Teide?',3715,'m',2],['Quants metres fa el Kilimanjaro?',5895,'m',2],['Quantes caselles té el joc de l\'oca?',63,'',2],
  ['Quina és la puntuació màxima en una partida de bitlles americanes?',300,'punts',2],['Quants minuts té una setmana?',10080,'min',2],['Quantes hores té un any de 365 dies?',8760,'h',2],['Quants minuts triga la llum del Sol a arribar a la Terra (aprox.)?',8,'min',2],
  ['Quants km/h va arribar a córrer Usain Bolt (aprox.)?',45,'km/h',2],['En quin any es va fundar LEGO?',1932,'',2],['En quin any es va fundar IKEA?',1943,'',2],['En quin any va néixer Salvador Dalí?',1904,'',2],
  ['En quin any es va començar a vendre el Monopoly?',1935,'',2],['En quin any va començar la Revolució Francesa?',1789,'',2],['Quants metres fa l\'Estàtua de la Llibertat, amb el pedestal?',93,'m',2],['Quants metres fa la torre de Pisa (aprox.)?',56,'m',2],
  ['Quants episodis té la sèrie Friends?',236,'',2],['Quants episodis té Joc de trons?',73,'',2],['Quants metres fa Montserrat (Sant Jeroni)?',1236,'m',2],
  ['En quin any es va inaugurar el canal de Panamà?',1914,'',3],['En quin any es va fundar la Universitat de Barcelona?',1450,'',3],['En quin any es va fer la primera Exposició Universal de Barcelona?',1888,'',3],['En quin any va caure l\'Imperi Romà d\'Occident?',476,'',3],
  ['Quants km fa de llarg l\'Ebre?',910,'km',3],['Quants metres feia la Gran Piràmide quan la van construir (aprox.)?',147,'m',3]
);
/* preguntes noves (31 de desembre de 2026) */
EST.push(
  ['Quants dies té un any de traspàs?',366,'dies',1],['Quantes cordes té una guitarra clàssica?',6,'',1],['Quants minuts dura un partit de futbol, sense l\'afegit?',90,'min',1],['Quantes caselles té un tauler d\'escacs?',64,'',1],
  ['Quantes estrelles té la bandera de la Unió Europea?',12,'',1],['Quantes estrelles té la bandera dels Estats Units?',50,'',1],['Quants mil·lilitres té una llauna de refresc normal?',330,'ml',1],['En quin any va arribar l\'home a la Lluna?',1969,'',1],
  ['En quin any va acabar la Segona Guerra Mundial?',1945,'',1],['Quants graus fa una volta sencera?',360,'°',1],['Quantes dents té un adult, comptant les del seny?',32,'',1],['A quants metres de la porteria es xuta un penal de futbol?',11,'m',1],
  ['Quants metres fa de llarg una piscina olímpica?',50,'m',1],['En quin any va arribar Colom a Amèrica?',1492,'',1],['En quin any van arribar les monedes i els bitllets d\'euro?',2002,'',1],['En quin any va morir Franco?',1975,'',1],['En quin any va caure Barcelona, l\'Onze de Setembre?',1714,'',1],
  ['Quants mil·límetres fa de llarg un full DIN A4?',297,'mm',2],['En quin any es va estrenar la sèrie Els Simpson?',1989,'',2],['En quin any va néixer Shakira?',1977,'',2],['Quants quadradets de colors té un cub de Rubik de 3x3?',54,'',2],
  ['Quantes vegades va guanyar Rafa Nadal el Roland Garros?',14,'',2],['En quin any va morir Elvis Presley?',1977,'',2],['En quin any va ser l\'accident de Txernòbil?',1986,'',2],['Quantes vèrtebres té el coll d\'una girafa?',7,'',2],
  ['Quants mesos dura l\'embaràs d\'una elefanta (aprox.)?',22,'mesos',2],['Quants km fa el túnel del canal de la Mànega (aprox.)?',50,'km',2],['En quin any va ser l\'Exposició Internacional de Barcelona, la de Montjuïc?',1929,'',2],['Quantes peces té cada jugador d\'escacs en començar?',16,'',2],
  ['Quants dies triga Mercuri a fer la volta al Sol?',88,'dies',3],['Quants dies triga Mart a fer la volta al Sol (aprox.)?',687,'dies',3],['Quants ulls té una abella?',5,'',3],['Quants graus està inclinat l\'eix de la Terra (aprox.)?',23,'°',3],
  ['A quants km/h va el so per l\'aire (aprox.)?',1235,'km/h',3],['Quants metres fa el Salto Ángel, la cascada més alta del món?',979,'m',3],['En quin any va caure Constantinoble?',1453,'',3],['En quin any va néixer Leonardo da Vinci?',1452,'',3],['En quin any es va publicar Frankenstein?',1818,'',3]
);
Object.assign(MMQ,{'Òscars guanyats':'Va guanyar més Òscars o menys?','Durada d\'un any':'Triga més a fer la volta al Sol o menys?'});
MM.push(
  {q:'Any de naixement',u:'',it:[['Frank Sinatra',1915],['Elvis Presley',1935],['John Lennon',1940],['Bob Marley',1945],['Madonna',1958],['Shakira',1977],['Beyoncé',1981],['Taylor Swift',1989],['Rosalía',1992],['Bad Bunny',1994]]},
  {q:'Òscars guanyats',u:'Òscars',it:[['Titanic',11],['Slumdog Millionaire',8],['Oppenheimer',7],['Forrest Gump',6],['La La Land',6],['Gladiator',5],['Parasite',4],['El padrí',3],['Avatar',3],['Toy Story 3',2]]},
  {q:'Superfície',u:'km²',it:[['Groenlàndia',2166000],['Madagascar',587000],['Cuba',109900],['Islàndia',103000],['Sicília',25700],['Còrsega',8700],['Mallorca',3640],['Tenerife',2034],['Menorca',702],['Eivissa',572],['Formentera',83]]},
  {q:'Durada d\'un any',u:'dies',it:[['Mercuri',88],['Venus',225],['Terra',365],['Mart',687],['Júpiter',4333],['Saturn',10759],['Urà',30687],['Neptú',60190]]},
  {q:'Any d\'estrena',u:'',it:[['Bola de Drac (al Japó)',1986],['Els Simpson',1989],['Friends',1994],['Plats bruts',1999],['Polònia',2006],['Breaking Bad',2008],['Joc de trons',2011],['Merlí',2015],['Stranger Things',2016],['La casa de papel',2017],['El joc del calamar',2021]]}
);
LIAR.push(
  ['aeroport','estació de tren',['maletes','passaport','control'],['andana','bitllet','vies']],
  ['barret','gorra',['elegant','copa','cap'],['visera','sol','esport']],
  ['nas','orella',['olor','mocs','ulleres'],['arracada','sentir','música']],
  ['tauró','cocodril',['aleta','dents','mar'],['riu','escates','dents']],
  ['pop','calamar',['ventoses','vuit','gallega'],['anelles','tinta','romana']],
  ['truita de patates','ou ferrat',['ceba','girar','patata'],['rovell','oli','pa']],
  ['pizzeria','bar',['forn','massa','Itàlia'],['barra','cervesa','tapes']],
  ['matalàs','hamaca',['dormir','molles','llit'],['platja','arbres','migdiada']],
  ['tatuatge','pírcing',['agulla','tinta','pell'],['arracada','forat','melic']],
  ['biblioteca','llibreria',['silenci','carnet','prestatges'],['comprar','novetats','Sant Jordi']],
  ['desert','platja',['camell','set','dunes'],['mar','tovallola','sorra']],
  ['sogra','àvia',['parella','dinars','opinions'],['nets','croquetes','jersei']],
  ['semàfor','senyal de trànsit',['vermell','colors','esperar'],['stop','triangle','carretera']],
  ['foc artificial','petard',['cel','colors','festa'],['soroll','metxa','Sant Joan']],
  ['raspall de dents','pinta',['pasta','bany','matí'],['cabell','bany','nusos']],
  ['calçots','espàrrecs',['romesco','brasa','pitet'],['verds','llauna','truita']]
);
Object.assign(HINT,{aeroport:'viatge',barret:'roba',nas:'cara','tauró':'animal',pop:'mar','truita de patates':'sopar',pizzeria:'sortir','matalàs':'casa',tatuatge:'cos',biblioteca:'estudi',desert:'calor',sogra:'família','semàfor':'carrer','foc artificial':'nit','raspall de dents':'higiene','calçots':'hivern'});
PINT[0].push('cadira','taula','llit','got','bandera','caixa','finestra','caramel','coixí','plat','galeta','cullereta');
PINT[1].push('guineu','llop','mico','lleó','gamba','albergínia','alvocat','cigonya','trineu','rentadora','auriculars','micròfon','càmera','escorpí','patata');
PINT[2].push('castellers','caganer','sardana','mal de queixal','home llop','Torre Eiffel','correfoc','selfie','migdiada','sonàmbul','cua del súper','estàtua de la Llibertat');
Object.assign(SYN,{got:['vas'],caixa:['capsa'],guineu:['guilla','rabosa'],mico:['mona','simi'],gamba:['llagostí'],alvocat:['aguacate'],auriculars:['cascos'],micròfon:['micro'],càmera:['càmera de fotos'],castellers:['castell','torre humana'],'mal de queixal':['mal de dents'],'Torre Eiffel':['eiffel'],selfie:['autofoto'],migdiada:['siesta'],cullereta:['cullera'],'estàtua de la Llibertat':['llibertat']});
/* fora repetits (la mateixa pregunta o paraula dues vegades) */
{const dedup=(a,k)=>{const s=new Set(),o=a.filter(x=>{const t=k(x);if(s.has(t))return false;s.add(t);return true});a.length=0;a.push(...o)};
 const nk=t=>String(t).toLowerCase().replace(/[‘’'"«»]/g,'').replace(/\s+/g,' ').trim();
 dedup(EST,x=>nk(x[0]));dedup(LIAR,x=>[nk(x[0]),nk(x[1])].sort().join('/'));[CITY_E,CITY_M,CITY_H].forEach(a=>dedup(a,x=>nk(x[0])))}

let last=[],timers=new Set();
/* quins minijocs tenen gràcia amb n jugadors: amb 5 o 6, Salta amunt parteix massa la pantalla; amb 2, els de grup no funcionen */
/* Castellers, fins a 4 */
/* els d'equips només surten a la casella de duel, i els d'1 contra tots a la seva: mai a les rondes */
const fits=(g,n)=>!g.proves&&!['ganxo','allau','pop','corda','cec','kart','tira','comba'].includes(g.id)&&!(n>4&&['salta','castellers'].includes(g.id))&&!(n<3&&['mentider','dibuixa'].includes(g.id))&&!(n<4&&g.id==='cadires');
/* desa els rècords de la partida i, si algú ha batut el millor de tots, ho anuncia a la tele i al seu mòbil */
async function newRecord(g,list){
  let r=null;try{r=await Records.add(g.id,list,charOf)}catch(e){console.error('rècords',e)}if(!r)return;
  const o=document.createElement('div');o.id='newRec';o.setAttribute('role','status');
  o.innerHTML=`<style>#newRec{position:absolute;inset:0;z-index:45;display:grid;place-content:center;justify-items:center;gap:1.4vh;background:rgba(15,35,55,.96);color:#fff;font-family:"Titols",sans-serif;text-align:center;transition:opacity .3s;animation:nrI .3s}@keyframes nrI{from{opacity:0}}
#newRec h2{margin:0;font:400 clamp(48px,9vh,120px)/1 "Titols",sans-serif;color:#fff;animation:nrT .5s cubic-bezier(.2,1.6,.4,1)}@keyframes nrT{from{transform:scale(.2)}}
#newRec .nrF{display:flex;gap:5vw;justify-content:center}#newRec .nrF div{display:grid;justify-items:center;gap:1vh}#newRec .fig{height:40vh;width:auto;overflow:visible}#newRec .nrF b{font-weight:400;font-size:clamp(24px,3.6vh,48px);color:#fff;border-radius:99px;padding:2px 24px;text-shadow:0 1px 3px rgba(11,40,70,.65)}
#newRec .nrV{font-size:clamp(40px,8vh,104px);line-height:1}#newRec small{font:800 clamp(18px,2.6vh,32px) Nunito,sans-serif}</style>
    <h2>Nou rècord!</h2><div class="nrF">${r.win.map(p=>`<div>${charSVG(charOf(p)||{name:p.name,color:p.color},{pose:'win'})}<b style="background:${p.color}">${esc(p.name)}</b></div>`).join('')}</div>
    <div class="nrV">${esc(Records.txt(g.id,r.rec))}</div><small>${esc(g.name)}${r.old?' · abans: '+esc(r.old.n)+', '+esc(Records.txt(g.id,r.old)):''}</small>`;
  $('#board').appendChild(o);X.sfx('fanfare');r.win.forEach(p=>mg(p,{g:'msg',msg:'Nou rècord! '+Records.txt(g.id,r.rec)}));
  await new Promise(f=>rawT(f,4200));o.style.opacity=0;await new Promise(f=>rawT(f,300));o.remove()}
window.Minigames={irisWarm,
  GAMES,fits,DRETS,get joc(){return CURG}, /* per al registre d'errors */
  iris,
  async play(...a){try{return await this._play(...a)}finally{CURG=null;if(window.Board3D)Board3D.covered=false}},
  async _play(list,ctx,forced){
    X=ctx;
    /* a l'atzar entre els jocs que encara no han sortit en aquesta partida; quan s'han jugat tots, torna a començar */
    const played=ctx.played||new Set();
    const ok=g=>fits(g,list.length);
    let pool=GAMES.filter(g=>ok(g)&&!played.has(g.id));if(!pool.length){played.clear();pool=GAMES.filter(g=>ok(g)&&!last.includes(g.id))}
    const g=forced?GAMES.find(x=>x.id===forced)||GAMES[0]:pool[Math.floor(Math.random()*pool.length)];
    list.forEach(p=>{delete p.mgTie;delete p.mgRes;delete p.mgRec;delete p.mgEq;delete p.mgSol;if(!ctx.duel)delete p.mgDau});/* duel per equips: els equips ja vénen triats */if(ctx.equips)ctx.equips.forEach((t,e)=>t.forEach(p=>p.mgEq=e));if(ctx.sol)ctx.sol.mgSol=1;/* 1 contra tots: qui juga sol */played.delete(g.id);played.add(g.id); /* al final de la llista: l'últim jugat */
    last=[g.id,...last].slice(0,2);CURG=g.id;
    X.sfx('zone');if(window.Board3D)Board3D.covered=true; /* l'illa queda quieta des que es comença a tapar: si no, es continuava dibuixant a sota i la transició anava a batzegades */await iris(true,g.name,ctx.sobre);if(ctx.tapat)ctx.tapat();screen(g.name,g.desc,g.color);const parelles=['cec','kart'].includes(g.id),eqs=['corda','tira','comba'].includes(g.id)||parelles&&list.length>3;
    let skipRes;const skipP=new Promise(r=>skipRes=r);
    const doSkip=()=>{halt();skipRes('skip')};
    const quit=()=>{if(!ctx.practice)return;const o=$('#mgSkip');if(o)o.remove();const b=document.createElement('button');b.textContent='✖ Sortir del joc';b.id='mgSkip';b.style.cssText='position:absolute;'+(['mapa','castellers'].includes(g.id)?'top:16px':'bottom:14px')+';left:18px;z-index:42;min-height:44px;padding:0 18px;font-size:18px;background:#1f2d3d';b.onclick=doSkip;$('#board').appendChild(b)};quit();
    /* pantalla de preparació: instruccions, exemple animat i qui està llest */
    const oT=window.setTimeout,oI=window.setInterval;timers=new Set();
    /* els temporitzadors de la xarxa (mqtt/net.js) no s'han d'esborrar en sortir del joc, o el mòbil es queda sense connexió */
    const mine=()=>!/mqtt|net\.js|audio\.js/.test(new Error().stack||'');
    window.setTimeout=(f,ms,...a)=>{const id=oT(f,ms,...a);if(mine())timers.add(id);return id};window.setInterval=(f,ms,...a)=>{const id=oI(f,ms,...a);if(mine())timers.add(id);return id};
    let ranked;
    try{
      let r0;
      /* els equips surten abans de la prova: valen per a la prova i per a la partida */
      if(eqs){let ob=false;const obre=()=>{if(!ob){ob=true;iris(false,null,null,true)}};r0=await Promise.race([MG3D.equips(list,obre,parelles).catch(e=>{if(e!==SKIP)console.warn('equips',e)}),skipP]);obre();var fi=r0!=='skip'&&tapaFoto();MG3D.end();screen(g.name,g.desc,g.color)}
      /* el cercle no s'obre fins que la targeta de la prova ja hi és: abans s'obria sobre una pantalla buida i la targeta hi saltava després.
         Als jocs per equips, l'última imatge de la cinemàtica es queda fins llavors, i es passa a la targeta de cop */
      let rs;if(r0!=='skip'){rs=await readyScreen(g,list,ctx.records);if(fi)aPunt().then(fi);else iris(false);r0=await Promise.race([rs.done,skipP]);rs.close(r0!=='skip')}
      if(r0!=='skip'){mgAll(list,{g:'msg',msg:'Comença la partida! Mira la tele'})}
      if(window.Sfx&&Sfx.mg)r0==='skip'?Sfx.track(null):Sfx.mg(g.id); /* la música del minijoc comença quan es comença a jugar */
      if(r0!=='skip')setStage(g,list);
      if(r0!=='skip'){if(ctx.records)RECG=[g.id,list];const run=g.run(list).catch(e=>{if(e!==SKIP){console.error('minijoc',g.id,e);halt()}return'skip'}) ; /* un minijoc que falla es salta: no pot aturar la festa */
        rs.obre();ranked=await Promise.race([run,skipP])}else ranked='skip';
    }finally{RECG=null;window.setTimeout=oT;window.setInterval=oI;SEEN={};for(const q of['#mgSkip','#mgi']){const b=$(q);if(b)b.remove()}}
    if(ranked==='skip'){EPOCH++;timers.forEach(t=>{clearTimeout(t);clearInterval(t)});ranked=shuffle(list);ranked.forEach(p=>{p.mgLabel='—';delete p.mgRes});ranked.ties=[];mgAll(list,{g:'msg',msg:'Joc saltat'})}
    else{ranked.forEach(p=>{if(!p.mgRes&&/^(\d+ (punts?|vid(a|es))|Fora a la ronda \d+)$/.test(p.mgLabel||''))p.mgRes=p.mgLabel}); /* als jocs de punts, al podi hi surten els punts */ranked.ties=findTies(ranked);if(ctx.records)await newRecord(g,list)}
    stop();
    /* del joc a la classificació, o a l'illa després d'un duel, s'hi va directe, sense transició. L'illa es dibuixa un cop aquí perquè ja hi sigui, ben posada, al darrere */
    const B=window.Board3D;{const el=$('#iris');if(el){el._n=(el._n||0)+1;el.style.visibility='hidden'}} /* si s'ha saltat el joc quan el cercle encara s'obria */
    if(B){B.covered=B.tapat=false;if(B.settle)B.settle();if(B.foto)B.foto()}
    closeScreen();MG3D.end();
    return ranked;
  },
  onAct(p,d){if(['choice','number','color','map','text'].includes(d.a))hit(p);
    if(d.a==='ready'&&onReady){onReady(p,!!d.v);return true}if(!handler)return false;
    /* joystick: el mòbil repeteix la posició sovint; si calla de cop (sense cobertura), el personatge s'atura */
    if(d.a==='mv'){clearTimeout(p._mv);if(Array.isArray(d.v)&&(d.v[0]||d.v[1]))p._mv=setTimeout(()=>{if(handler)handler(p,{a:'mv',v:[0,0]})},1500)}
    handler(p,d);return true},
  /* ---- mòbil ---- */
  /* opcions per triar: poques, gegants; moltes, llista que es pot lliscar. Es pot canviar d'idea mentre hi sigui */
  choices(box,title,opts,pick){
    const LC=['#ff5a5f','#f29d00','#1fa99b','#3a86ff','#7b61ff','#f77f00'],n=opts.length,c=n>10?'many':n>4?'three':'';
    box.innerHTML=`${title?`<h2>${esc(title)}</h2>`:''}<div class="opts ${c}">${opts.map((o,i)=>`<button data-id="${esc(o.id)}" style="background:${o.ample?'#1f2d3d;grid-column:1/-1':LC[i%6]}">${esc(o.name)}</button>`).join('')}</div>`;box.scrollTop=0;
    const L=box.querySelector('.opts');L.querySelectorAll('button').forEach(b=>b.onclick=()=>{L.classList.add('sent');L.querySelectorAll('.me').forEach(x=>x.classList.remove('me'));b.classList.add('me');try{navigator.vibrate(25)}catch(e){}pick(b.dataset.id)})},
  /* la prova al mòbil: només dos botons, provar-ho o «Estic llest!». Provant, els comandaments queden sols amb «Estic llest!» a dalt */
  pracBar(d,send,box){
    let e=$('#pbar'),s=$('#pini');const on=!!(d.mode==='mg'&&d.prac);document.body.classList.toggle('prac',on);if(!on){if(e)e.remove();if(s)s.remove();return}
    css();if(!e){box.insertAdjacentHTML('beforebegin','<div id="pbar"><button type="button" class="ll">👍 Estic llest!</button></div>');e=$('#pbar');
      const turn=()=>e.classList.toggle('l',!!box.querySelector('.lnd')),ob=new MutationObserver(()=>e.isConnected?turn():ob.disconnect());ob.observe(box,{childList:true,subtree:true});turn()}
    if(!s||s._k!==d.pk){if(s)s.remove();box.insertAdjacentHTML('beforebegin','<div id="pini"><button type="button" class="prv">🎮 Provar-ho</button><button type="button" class="ll"></button></div>');s=$('#pini');s._k=d.pk}
    const buzz=()=>{try{navigator.vibrate(30)}catch(x){}},L=s.querySelector('.ll'),
      /* en tocar i no en deixar anar: amb l'altre dit al joystick, el mòbil no envia cap «click» */
      tap=(b,f)=>{b.onpointerdown=ev=>{ev.preventDefault();buzz();f()}},
      draw=()=>{L.textContent=s._r?'✓ Llest!':'👍 Estic llest!';L.setAttribute('aria-pressed',!!s._r)},
      llest=v=>{s._r=v;draw();send('ready',v?1:0)};
    if(s._r===undefined||!!s._r!==!!d.rd){s._r=!!d.rd;if(s._r)s.hidden=false;draw()}
    /* tornar a provar vol dir que encara no s'està llest */
    tap(s.querySelector('.prv'),()=>{if(s._r)llest(false);s.hidden=true;const t=$('#txv');if(t&&t.focus)t.focus({preventScroll:true})});
    tap(L,()=>llest(!s._r));
    tap(e.querySelector('.ll'),()=>{s.hidden=false;const t=document.activeElement;if(t&&t.id==='txv')t.blur();llest(true)})},
  phone(d,send,box){
    css();box.classList.add('mgp');if(MG3D.phone(d,send,box))return;
    /* el memory es juga amb el mòbil horitzontal: les cartes queden igual que a la tele */
    if(d.g==='mem'){const sel=new Map(d.sel||[]),lock=!d.secs;
      box.innerHTML=`<div class="lnd" style="grid-template-columns:1fr;grid-template-rows:auto 1fr;gap:6px"><b style="display:flex;justify-content:space-between;gap:12px;font:400 22px 'Titols';color:#1f2d3d"><span>${esc(d.hd)} <span id="tsec"></span></span><span>${esc(d.pu)}</span></b><div style="display:grid;grid-template-columns:repeat(${+d.cols||5},1fr);grid-template-rows:repeat(${+d.rows||4},1fr);gap:8px;min-height:0">${d.done.map((f,i)=>{const o=sel.get(i),x=o||f;return`<button data-i="${i}" ${x||lock?'disabled':''} style="min-height:0;padding:0;border-radius:14px;font-size:clamp(24px,9vmin,44px);line-height:1;background:${x?x===d.or?'#ffc93c':'#fff':'#e63946'};opacity:${o?1:f?.3:lock?.6:1};${o?'box-shadow:0 0 0 5px #2ec4b6':''}">${esc(x||'')}</button>`}).join('')}</div></div>`;
      if(d.secs)enrere($('#tsec'),d.secs);let k=2-sel.size;
      box.querySelectorAll('button[data-i]').forEach(b=>b.addEventListener('pointerdown',e=>{e.preventDefault();if(b.disabled||k<1)return;k--;send('pick',+b.dataset.i);b.disabled=true;b.style.opacity=.5;try{navigator.vibrate(20)}catch(x){}}));return}
    if(d.g==='msg'){const h=`<h2 style="font-size:34px;line-height:1.15">${esc(d.msg)}</h2>`;box.innerHTML=h+'<button type="button" class="paB" aria-label="Pausa">⏸</button>';return}
    if(d.g==='die'){box.innerHTML=`<h2>Empat! 🎲</h2><p>Tira el dau per desempatar</p><button class="big fill" id="dieB" style="background:#7b61ff">🎲 TIRA!</button>`;$('#dieB').addEventListener('pointerdown',e=>{e.preventDefault();send('roll',1);try{navigator.vibrate(40)}catch(z){}box.innerHTML='<h2>🎲</h2><p>Mira la tele!</p>'});return}
    if(d.g==='choice'||d.g==='quiz'){
      this.choices(box,d.title||'Tria la resposta',d.opts,id=>send('choice',id));
      return;
    }
    if(d.g==='number'){
      let v='',sent=null;box.innerHTML=`<div class="sd"><div class="col"><h2 style="font-size:${d.q.length>60?19:23}px;line-height:1.15;margin:0">${esc(d.q)} <b id="tsec" style="white-space:nowrap"></b></h2><b id="nv" style="font:400 46px/56px 'Titols';min-height:56px;border:4px solid #1f2d3d;border-radius:20px;background:#fff;white-space:nowrap;text-align:center"></b><button id="nb" class="big" style="background:#2ec4b6;min-height:56px;padding:0 8px">Enviar</button></div><div class="pad9">${['1','2','3','4','5','6','7','8','9','000','0','⌫'].map(k=>`<button data-n="${k}" style="background:${/\d/.test(k)?'#3a86ff':'#8a99a8'}${k==='000'?';font-size:clamp(20px,7vmin,38px)':''}">${k}</button>`).join('')}</div></div>`;
      if(d.secs)enrere($('#tsec'),d.secs);
      const show=()=>{$('#nv').innerHTML=(v?nEst(+v,d.any):'\u00a0')+(d.un?` <small style="font-size:22px;opacity:.6">${esc(d.un)}</small>`:'');const b=$('#nb');b.textContent=sent===null?'Enviar':sent===v?'Enviat ✓':'Canviar';b.style.opacity=sent!==null&&sent===v?.55:1};show();
      box.querySelectorAll('[data-n]').forEach(b=>b.addEventListener('pointerdown',e=>{e.preventDefault();const k=b.dataset.n;v=k==='⌫'?v.slice(0,-1):(v+k).replace(/^0+(?=\d)/,'').slice(0,9);show();try{navigator.vibrate(10)}catch(x){}}));
      $('#nb').onclick=()=>{if(!v||v===sent)return;sent=v;send('number',v);show();try{navigator.vibrate(25)}catch(x){}};
      return;
    }
    if(d.g==='drawer'){
      const quants=()=>d.fet?d.fet===d.of?'Tothom ho ha encertat!':d.fet+' de '+d.of+' ja ho '+(d.fet===1?'ha':'han')+' encertat':'Sense lletres!';
      if(box.querySelector('#pc')&&box._dk===d.k){$('#dgot').textContent=quants();if(d.fet)try{navigator.vibrate(40)}catch(x){}return}
      box._dk=d.k;
      const cols=['#1f2d3d','#8a99a8','#ff5a5f','#ff8fab','#ff7a1a','#ffc93c','#3cb35c','#5bc0eb','#3a5bff','#8a5a2b'],LW=[4,8,16];
      let col=cols[0],goma=false,lw=8,buf=[],nw=true,S=[];const tinta=()=>goma?PAPER:col,gruix=()=>goma?30:lw;
      box.innerHTML=`<div class="sd dib"><div class="llenc"><div style="position:relative;width:100%;width:min(100cqw,150cqh)"><canvas id="pc" width="600" height="400" style="display:block;box-sizing:border-box;width:100%;aspect-ratio:3/2;background:${PAPER};border-radius:18px;border:3px solid #1f2d3d;touch-action:none"></canvas><canvas id="pt" width="600" height="400" style="position:absolute;inset:0;box-sizing:border-box;width:100%;height:100%;border:3px solid transparent;pointer-events:none"></canvas></div></div>
        <div class="col"><h2 style="font-size:${d.word.length>12?17:22}px;line-height:1.1;margin:0">${esc(d.word.toUpperCase())} <b id="tsec" style="white-space:nowrap"></b></h2><p id="dgot" style="font-size:13px;line-height:1.2;margin:0;font-weight:800">${quants()}</p>
        <div id="eines" style="flex:1 1 0;min-height:0;display:grid;grid-template-columns:repeat(4,1fr);grid-template-rows:repeat(4,minmax(0,1fr));gap:5px">${cols.map(c=>`<button data-c="${c}" aria-label="Color" style="background:${c}"></button>`).join('')}${LW.map(w=>`<button data-w="${w}" class="alt" aria-label="Gruix"><i style="display:block;width:${w+2}px;height:${w+2}px;border-radius:50%;background:#1f2d3d"></i></button>`).join('')}<button id="pgom" class="alt" aria-label="Goma"><svg viewBox="0 0 24 24" width="24" height="24"><path d="M9 20L3 14L14 3L21 10L11 20Z" fill="#ff8fab" stroke="#1f2d3d" stroke-width="2" stroke-linejoin="round"/><path d="M8 9L15 16" stroke="#1f2d3d" stroke-width="2"/></svg></button><button id="pund" class="alt" aria-label="Desfer">↶</button><button id="pclr" class="alt" aria-label="Esborra-ho tot">🗑️</button></div></div></div>`;
      if(!$('#einCss')){const st=document.createElement('style');st.id='einCss';st.textContent='#pGame .dib{grid-template-columns:minmax(0,1fr) 184px}#pGame .dib>.llenc{height:100%;container-type:size;display:grid;place-items:center}#pGame .dib>.col{height:100%;gap:4px}#eines{max-height:220px}@media(orientation:portrait){#pGame .dib{display:flex;flex-direction:column;gap:8px}#pGame .dib>.col{display:contents}.dib h2,.dib #dgot{order:-1}.dib h2{font-size:26px!important}.dib #dgot{font-size:16px!important}#pGame .dib>.llenc{width:100%;height:auto;aspect-ratio:3/2;flex:none}#eines{width:100%;max-height:300px}}#pGame #eines button{min-height:0;height:100%;padding:0;font-size:20px;line-height:1;display:grid;place-items:center;border-radius:10px;box-shadow:none}#pGame #eines .sel{outline:4px solid #1f2d3d;outline-offset:-1px;transform:scale(.86)}';document.head.appendChild(st)}
      if(d.secs)enrere($('#tsec'),d.secs);
      const c=$('#pc'),g=c.getContext('2d');g.lineCap='round';g.lineJoin='round';let last=null;
      /* tros final de la línia, fins on hi ha el dit ara mateix: la corba sempre va mig pas enrere i semblava que el toc sortís desplaçat */
      const tg=$('#pt').getContext('2d');tg.lineCap='round';const tip=()=>{tg.clearRect(0,0,600,400);if(!last||!raw)return;tg.strokeStyle=tinta();tg.lineWidth=gruix();tg.beginPath();tg.moveTo(last[0]*600,last[1]*400);tg.lineTo(raw[0]*600,raw[1]*400);tg.stroke()};
      const sel=()=>{box.querySelectorAll('[data-w]').forEach(b=>b.classList.toggle('sel',!goma&&+b.dataset.w===lw));box.querySelectorAll('[data-c]').forEach(b=>b.classList.toggle('sel',!goma&&b.dataset.c===col));$('#pgom').classList.toggle('sel',goma)};
      const pos=e=>{const r=MG3D.rect(c),k=v=>Math.round(clamp(v,0,1)*1000)/1000;return[k((e.x-r.left-c.clientLeft)/c.clientWidth),k((e.y-r.top-c.clientTop)/c.clientHeight)]};
      /* un toc fa un punt; arrossegant es dibuixa la línia. Entre punt i punt es fa una corba, perquè surti rodona encara que vagis de pressa. Mana l'últim dit que toca */
      let did=null,raw=null;const flush=()=>{if(buf.length>1||(buf.length&&nw)){send('stroke',{c:tinta(),w:gruix(),n:nw,p:buf});nw=false;buf=last?[last]:[]}};
      const curve=(q,to)=>{const a=last,n=Math.max(1,Math.min(12,Math.ceil(Math.hypot(to[0]-a[0],to[1]-a[1])/.02)));g.strokeStyle=tinta();g.lineWidth=gruix();g.beginPath();g.moveTo(a[0]*600,a[1]*400);
        for(let i=1;i<=n;i++){const t=i/n,u=1-t,p=[0,1].map(k=>Math.round((u*u*a[k]+2*u*t*q[k]+t*t*to[k])*1000)/1000);g.lineTo(p[0]*600,p[1]*400);buf.push(p);S[S.length-1].p.push(p);last=p}g.stroke()};
      const lift=()=>{if(last){if(raw[0]!==last[0]||raw[1]!==last[1])curve(raw,raw);flush()}did=last=raw=null;buf=[];tip()};
      MG3D.fingers(c,{down(e){lift();did=e.id;last=raw=pos(e);nw=true;buf=[last];S.push({c:tinta(),w:gruix(),p:[last]});tracat(g,S[S.length-1],600,400,1)},
        move(e){if(e.id!==did)return;const p=pos(e);curve(raw,[(raw[0]+p[0])/2,(raw[1]+p[1])/2]);raw=p;tip()},up(e){if(e.id===did)lift()}});
      box.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{lift();col=b.dataset.c;goma=false;sel()});box.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>{lift();lw=+b.dataset.w;goma=false;sel()});$('#pgom').onclick=()=>{lift();goma=!goma;sel()};sel();
      const refa=()=>{g.clearRect(0,0,600,400);S.forEach(q=>tracat(g,q,600,400,1))};
      $('#pund').onclick=()=>{lift();if(!S.length)return;S.pop();refa();send('stroke',{undo:1})};
      $('#pclr').onclick=()=>{lift();S=[];refa();send('stroke',{clear:1})};
      const iv=setInterval(()=>{if(!document.body.contains(c)){clearInterval(iv);return}flush()},90);
      return;
    }
    if(d.g==='colres'){
      const q=(c,t)=>`<div style="flex:1;background:${hslS(c)};display:flex;align-items:flex-end;justify-content:center;padding:8px"><span style="background:#fffdf6;color:#1f2d3d;border-radius:12px;padding:2px 12px;font:400 20px 'Titols'">${t}</span></div>`;
      box.innerHTML=`<div class="sd"><div class="fill" style="display:flex;border-radius:22px;border:4px solid #1f2d3d;overflow:hidden">${q(d.a,'El teu')}${q(d.b,'El bo')}</div><div class="col" style="text-align:center"><h2 style="font-size:44px;line-height:1;margin:0">${d.pt} %<small style="display:block;font-size:20px;line-height:1.3">d'encert</small></h2><p style="font-size:22px;font-weight:800;margin:0">${esc(d.diu)}</p>${d.sum==null?'':`<p style="margin:0">En total, ${nPts(d.sum)}</p>`}</div></div>`;return}
    if(d.g==='color'){
      /* la mostra del teu color ocupa mitja pantalla, per comparar-la bé amb la tele */
      let c=(d.from||[180,60,50]).slice();const ct0=Date.now(),secs=d.secs||22;
      box.innerHTML=`<div class="sd"><div id="csw" class="fill"><b id="ccd"></b></div>
        <div class="col" style="height:100%"><div id="cbars">${['To','Intensitat','Llum'].map(t=>`<div><b>${t}</b><div class="cbar" role="slider" aria-label="${t}"><i></i></div></div>`).join('')}</div>
        <div class="row"><button id="csend" style="min-height:44px">Enviar</button></div></div></div>`;
      if(!$('#cbarCss')){const st=document.createElement('style');st.id='cbarCss';st.textContent='#pGame #csw{position:relative;border-radius:22px;border:4px solid #1f2d3d}#ccd{position:absolute;right:10px;top:10px;background:#fffdf6;border:3px solid #1f2d3d;border-radius:14px;padding:0 10px;font:400 26px/36px "Titols"}#cbars{flex:0 1 200px;min-height:0;display:flex;flex-direction:column;gap:6px}#cbars>div{flex:1 1 0;min-height:0;display:flex;flex-direction:column;gap:3px}#cbars b{font:800 14px/15px Nunito,sans-serif}.cbar{position:relative;box-sizing:border-box;flex:1 1 0;min-height:0;border-radius:14px;border:3px solid #1f2d3d}.cbar i{position:absolute;top:-6px;bottom:-6px;width:40px;box-sizing:border-box;margin-left:-20px;border-radius:14px;background:#fff;border:4px solid #1f2d3d;pointer-events:none}';document.head.appendChild(st)}
      /* barres pròpies: les del navegador, a l'iPhone només es mouen si agafes just el botonet. Aquí val tocar o arrossegar a qualsevol lloc;
         si el dit cau entre dues barres, mou la més propera, i no la deixa fins que l'aixeques */
      let fi=false;const MX=[359,100,100],bars=[...box.querySelectorAll('.cbar')],on=new Map();
      const up=()=>{bars.forEach((b,i)=>b.firstChild.style.left=`calc(20px + (100% - 40px)*${c[i]/MX[i]})`);$('#csw').style.background=hslS(c);
        bars[0].style.background='linear-gradient(90deg,'+[0,60,120,180,240,300,359].map(h=>`hsl(${h} 80% 50%)`).join()+')';bars[1].style.background=`linear-gradient(90deg,hsl(${c[0]} 0% ${c[2]}%),hsl(${c[0]} 100% ${c[2]}%))`;bars[2].style.background=`linear-gradient(90deg,#000,hsl(${c[0]} ${c[1]}% 50%),#fff)`};
      const mv=e=>{if(fi)return;const i=on.get(e.id),r=MG3D.rect(bars[i]);c[i]=Math.round(clamp((e.x-r.left-23)/(r.width-46),0,1)*MX[i]);up()};
      MG3D.fingers($('#cbars'),{down(e){const far=b=>{const r=MG3D.rect(b);return Math.abs(e.y-r.top-r.height/2)};on.set(e.id,bars.reduce((m,b,i)=>far(b)<far(bars[m])?i:m,0));mv(e)},move:mv,up(e){on.delete(e.id)}});up();
      /* fins que no s'acaba el temps, val l'últim que hagis posat */
      const e=$('#ccd');let lc='',ls=-1,sentC=false;const put=a=>{lc=c.join();send(a,[...c,d.k])};
      const tick=()=>{if(!document.body.contains(e)){clearInterval(iv);return}
        const l=Math.max(0,Math.ceil(secs-(Date.now()-ct0)/1000));if(l!==ls){ls=l;e.textContent=l+' s';e.style.color=l<=5?'#ff5a5f':'';if(l<=5&&l>0)try{navigator.vibrate(60)}catch(x){}}
        if(l<=0){fi=true;clearInterval(iv);put('color');return}if(c.join()!==lc)put(sentC?'color':'cprev')},iv=setInterval(tick,250);tick();
      /* un cop enviat, el que canviïs s'envia sol */
      $('#csend').onclick=()=>{if(fi)return;sentC=true;put('color');$('#csend').textContent='Enviat ✓ Encara el pots canviar'};
      return;
    }
    if(d.g==='stopwatch'){
      /* tota la pantalla és el botó. Ningú no el prem per tu: si no toques, la tele ho dona per no aturat (abans, el temporitzador de la prova saltava a mitja partida i marcava 20 s) */
      const t0=performance.now()-(d.ago||0);let done=false;
      box.innerHTML=`<div id="swa" class="fill" style="display:flex;flex-direction:column;gap:10px;touch-action:none"><h2>Atura a ${String(d.target).replace('.',',')} s</h2><p>Compta mentalment i toca la pantalla quan creguis que hi ets!</p><button class="big fill" style="background:#ff5a5f;pointer-events:none">PARA!</button></div>`;
      /* el primer instant no compta: seria un toc que ja venia de la pantalla d'abans */
      MG3D.fingers($('#swa'),{down(){const ms=Math.round(performance.now()-t0);if(done||ms<600)return;done=true;send('swstop',[ms,d.k]);try{navigator.vibrate(40)}catch(x){}box.innerHTML='<h2>Aturat!</h2><p>Mira la tele per saber com t\'ha anat</p>'}});
      return;
    }
    if(d.g==='run'){
      let dist=0,hold=false,tiltRun=false,base=null,ended=false,last=performance.now();const t0=performance.now();
      box.innerHTML=`<h2>Atura't als ${d.target} metres</h2><p style="font-size:15px">Mentre inclines el mòbil endavant (o mantens premut el botó) corres a ritme constant. Quan creguis que ets a ${d.target} m, prem <b>HE ARRIBAT</b>.</p>
        <button id="rtilt" hidden></button>
        <div id="rst" style="font:400 40px 'Titols';text-align:center;margin:10px 0">🧍 Quiet</div>
        <button id="rhold" class="big" style="background:#f77f00;touch-action:none;user-select:none">MANTÉN PER CÓRRER</button>
        <div class="row"><button id="rend" style="background:#2ec4b6;min-height:64px;font-size:22px">HE ARRIBAT!</button></div>`;
      const on=e=>{if(e.beta==null)return;if(base==null)base=e.beta;tiltRun=Math.abs(e.beta-base)>22};
      const en=async()=>{try{if(typeof DeviceOrientationEvent!=='undefined'&&typeof DeviceOrientationEvent.requestPermission==='function'){const r=await DeviceOrientationEvent.requestPermission();if(r!=='granted')throw 0}base=null;window.addEventListener('deviceorientation',on);$('#rtilt').textContent='Inclinació activada (aguanta el mòbil recte i inclina per córrer)';$('#rtilt').style.background='#2ec4b6'}catch(x){$('#rtilt').textContent='Sense inclinació: fes servir el botó'}};
      if(typeof DeviceOrientationEvent!=='undefined'&&typeof DeviceOrientationEvent.requestPermission!=='function')en(); /* sense demanar permís */
      const hb=$('#rhold');hb.addEventListener('pointerdown',e=>{e.preventDefault();hb.setPointerCapture(e.pointerId);hold=true});['pointerup','pointercancel','pointerleave'].forEach(t=>hb.addEventListener(t,()=>{hold=false}));
      const end=()=>{if(ended)return;ended=true;window.removeEventListener('deviceorientation',on);send('runend',Math.round(dist*10)/10);box.innerHTML='<h2>Has parat!</h2><p>Mira la tele per veure on ets</p>'};
      $('#rend').onclick=end;
      let ls=0;const loop=()=>{if(ended||!document.body.contains(hb))return;const now=performance.now(),dt=Math.min(.1,(now-last)/1000);last=now;const r=hold||tiltRun;if(r)dist+=d.speed*dt;
        const s=$('#rst');if(s)s.textContent=r?'🏃 Corrent...':'🧍 Quiet';
        if(now-ls>200){ls=now;send('dist',[Math.round(dist*10)/10,r?1:0])}
        if(now-t0>d.secs*1000){end();return}requestAnimationFrame(loop)};requestAnimationFrame(loop);
      return;
    }
    if(d.g==='map'){
      let pin=null,sent=false,sc=1,tx=0,ty=0;const ptrs=new Map();let pinch=null,pan=null,down=null,grab=null;
      box.innerHTML=`<div class="sd" style="grid-template-columns:minmax(0,1fr) 168px"><div id="mpb" class="fill" style="position:relative;width:100%;border-radius:14px;overflow:hidden;border:3px solid #1f2d3d;touch-action:none;background:#7fcbe8"><div id="mpi" style="position:absolute;left:0;top:0;transform-origin:0 0"><img src="${MAPV.img}" alt="" style="width:100%;height:100%;display:block;pointer-events:none"><i id="mpp" style="display:none;position:absolute;width:20px;height:20px;border-radius:50%;background:#ff5a5f;border:3px solid #fff;box-shadow:0 0 0 2px #1f2d3d;transform:translate(-50%,-50%)"></i></div><b id="mcd" style="position:absolute;right:8px;top:8px;background:#fffdf6;border:3px solid #1f2d3d;border-radius:14px;padding:0 10px;font:400 24px/32px 'Titols';pointer-events:none"></b></div>
        <div class="col"><h2 style="font-size:24px">On és ${esc(d.city)}?</h2><p style="font-size:13px">Toca per marcar i arrossega el punt per afinar</p><div class="row"><button id="mzo" style="font-size:36px;min-height:50px">−</button><button id="mzi" style="font-size:36px;min-height:50px">+</button></div><button id="mpok" disabled style="opacity:.5;min-height:52px;padding:0">Confirmar</button></div></div>`;
      const mb=$('#mpb'),mi=$('#mpi'),pp=$('#mpp'),ok=$('#mpok');
      /* el mapa sempre omple el requadre, sigui alt o ample */
      let BH=0,MW=0;const size=()=>{const o=MW;MW=Math.max(mb.clientHeight*MAPV.W/MAPV.H,mb.clientWidth);BH=MW*MAPV.H/MAPV.W;mi.style.width=MW+'px';mi.style.height=BH+'px';if(o){tx*=MW/o;ty*=MW/o}};size();tx=(mb.clientWidth-MW)/2;
      let wt=0;const apply=()=>{const W=mb.clientWidth,H=mb.clientHeight;sc=clamp(sc,1,12);tx=clamp(tx,W-MW*sc,0);ty=clamp(ty,H-BH*sc,0);/* mentre es mou, el mòbil estira la imatge que ja té; en parar es torna a dibuixar nítida (si no, als mòbils senzills anava a batzegades) */
        mi.style.willChange='transform';clearTimeout(wt);wt=setTimeout(()=>mi.style.willChange='',180);mi.style.transform=`translate(${tx}px,${ty}px) scale(${sc})`;pp.style.transform=`translate(-50%,-50%) scale(${1/sc})`};
      const zoomAt=(f,cx,cy)=>{const ns=clamp(sc*f,1,12);tx=cx-(cx-tx)*ns/sc;ty=cy-(cy-ty)*ns/sc;sc=ns;apply()};
      $('#mzi').onclick=()=>zoomAt(1.8,mb.clientWidth/2,mb.clientHeight/2);$('#mzo').onclick=()=>zoomAt(1/1.8,mb.clientWidth/2,mb.clientHeight/2);
      const loc=e=>{const r=MG3D.rect(mb);return{x:e.x-r.left-mb.clientLeft,y:e.y-r.top-mb.clientTop}};
      /* el punt va on és el dit ara, no on ha començat el toc; i si l'agafes, es mou el mateix que el dit, sense saltar-hi a sota */
      const mark=(x,y)=>{pin=[clamp((x-tx)/sc/MW,0,1),clamp((y-ty)/sc/BH,0,1)];pp.style.display='block';pp.style.left=pin[0]*100+'%';pp.style.top=pin[1]*100+'%';ok.disabled=false;ok.style.opacity=1};
      MG3D.fingers(mb,{
        down(e){ptrs.set(e.id,loc(e));grab=null;
          if(ptrs.size===2){const [a,b]=[...ptrs.values()];pinch={d:Math.max(20,Math.hypot(a.x-b.x,a.y-b.y)),s:sc,tx,ty,mx:(a.x+b.x)/2,my:(a.y+b.y)/2};down=null;pan=null}
          else if(ptrs.size===1){const q=loc(e);down={x:q.x,y:q.y,t:Date.now()};pan={x:q.x,y:q.y,tx,ty};
            if(pin&&!sent){const dx=tx+pin[0]*MW*sc-q.x,dy=ty+pin[1]*BH*sc-q.y;if(Math.hypot(dx,dy)<40)grab=[dx,dy]}}},
        move(e){ptrs.set(e.id,loc(e));
          if(pinch&&ptrs.size>=2){const [a,b]=[...ptrs.values()],dd=Math.hypot(a.x-b.x,a.y-b.y),ns=clamp(pinch.s*dd/pinch.d,1,12),mx=(a.x+b.x)/2,my=(a.y+b.y)/2;
            tx=mx-(pinch.mx-pinch.tx)*ns/pinch.s;ty=my-(pinch.my-pinch.ty)*ns/pinch.s;sc=ns;apply()}
          else if(grab&&ptrs.size===1){const q=loc(e);if(down&&Math.hypot(q.x-down.x,q.y-down.y)>8)down=null;if(!down&&!sent)mark(q.x+grab[0],q.y+grab[1])}
          /* un toc ràpid compta encara que el dit patini una mica; si dura més, és per moure el mapa */
          else if(pan&&ptrs.size===1){const q=loc(e),m=down?Math.hypot(q.x-down.x,q.y-down.y):0;if(down&&m>(Date.now()-down.t<300?28:14)){down=null;pan={x:q.x,y:q.y,tx,ty}}if(!down){tx=pan.tx+(q.x-pan.x);ty=pan.ty+(q.y-pan.y);apply()}}},
        up(e,fi){const z=loc(e);ptrs.delete(e.id);
          /* un toc (encara que sigui lent) posa el punt allà on has tocat; si el dit s'ha arrossegat, era per moure el mapa */
          if(ptrs.size===0&&!sent&&(down&&fi||grab&&!down)){if(down)mark(z.x,z.y);send('mprev',msg())}grab=null;
          if(ptrs.size<2)pinch=null;if(ptrs.size===1){const q=[...ptrs.values()][0];pan={x:q.x,y:q.y,tx,ty}}else pan=null;down=null}});
      const msg=()=>[...pin.map(v=>Math.round(v*100000)/100000),d.k],fin=()=>{if(!pin||sent)return;sent=true;send('map',msg())};ok.onclick=fin;
      /* compte enrere al mòbil; en arribar a zero s'envia el punt tal com estigui */
      const mt0=Date.now(),cd=$('#mcd');let ls=-1;const tick=()=>{if(!document.body.contains(cd)){clearInterval(iv);return}
        const l=Math.max(0,Math.ceil((d.secs||25)-(Date.now()-mt0)/1000));if(l!==ls){ls=l;cd.textContent=l+' s';cd.style.color=l<=5?'#ff5a5f':'#1f2d3d';if(l<=5&&l>0)try{navigator.vibrate(60)}catch(x){}}
        if(l<=0){clearInterval(iv);fin()}},iv=setInterval(tick,250);tick();
      apply();
      /* si la pantalla canvia de mida (barra del navegador, girar), el mapa s'hi adapta i no queda desquadrat */
      if(window.ResizeObserver)new ResizeObserver(()=>{if(mb.clientHeight){size();apply()}}).observe(mb);
      return;
    }
    /* s'escriu amb el teclat del mòbil (body.escriu i body.dret, a game.js) */
    if(d.g==='word'||d.g==='text'){
      const one=d.g==='word',h=`${esc(d.title)}${d.sub?` <small style="font:800 15px Nunito,sans-serif">${esc(d.sub)}</small>`:''}${d.secs?' <b id="tsec" style="white-space:nowrap"></b>':''}`,old=$('#txv');
      /* un altre intent: només canvia el títol; refer el camp tancaria el teclat */
      if(old&&old._g===d.g){$('#txh').innerHTML=h;if(d.secs)enrere($('#tsec'),d.secs);return}
      box.innerHTML=`<h2 id="txh" style="font-size:24px">${h}</h2><input id="txv" type="text" enterkeyhint="send" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="30" placeholder="Toca aquí i escriu"><button id="tb" class="big">Enviar</button>`;
      if(d.secs)enrere($('#tsec'),d.secs);const e=$('#txv');e._g=d.g;
      const go=()=>{const t=e.value.trim();if(!t)return;send('text',t);if(one)e.blur();else{e.value='';e.focus({preventScroll:true})}};
      if(one)e.oninput=()=>{if(/\s/.test(e.value))e.value=e.value.replace(/\s+/g,'')};
      e.onkeydown=k=>{if(k.key==='Enter'){k.preventDefault();go()}};
      $('#tb').onmousedown=k=>k.preventDefault(); /* el camp no perd el focus i el teclat no es tanca */$('#tb').onclick=go;
      const pi=$('#pini');if(!pi||pi.hidden)e.focus({preventScroll:true}); /* l'iPhone només l'obre si es toca el camp */
      return;
    }
  }
};
})();
