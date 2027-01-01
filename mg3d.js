/* SambaParty · minijocs en 3D a pantalla completa: cursa a cegues, salta amunt, trilero, la foto del drac i el tren.
   MG3D.init(A) rep les eines de minigames.js i torna els jocs; MG3D.phone(d,send,box) dibuixa els comandaments del mòbil. */
(function(){
'use strict';
const T=()=>window.THREE,TAU=Math.PI*2,$=s=>document.querySelector(s);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,k)=>a+(b-a)*k,ease=k=>k*k*(3-2*k),rnd=(a,b)=>a+Math.random()*(b-a),int=(a,b)=>Math.floor(rnd(a,b+1));
const pick=a=>a[Math.floor(Math.random()*a.length)],dec=v=>v.toFixed(1).replace('.',',');
let A=null,R=null,CUR=null,GM=null; /* GM: rellotge de la gràfica (lod.js) */const PR=()=>window.Board3D?Board3D.pr('m-'+(MG3D.id||'')):Math.min(2,devicePixelRatio||1),SPR=()=>PR()*(window.MG3D&&MG3D.q||1); /* MG3D.q: la prova en petit, a menys resolució */

/* ---------- escenari: un sol motor per a tots els jocs ---------- */
function css(){if($('#s3css'))return;const st=document.createElement('style');st.id='s3css';st.textContent=`
#s3{position:absolute;inset:0;overflow:hidden;background:#8fd3f5}#s3 canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
:is(#s3,#tapa) .hud{position:absolute;inset:0;pointer-events:none;font-family:Nunito,sans-serif}
#s3 .pill{position:absolute;display:flex;align-items:center;gap:8px;background:#fff8e8;color:#1f2d3d;border:3px solid #1f2d3d;border-radius:99px;padding:3px 14px 3px 4px;font:400 20px "Titols";box-shadow:0 4px 0 rgba(31,45,61,.35);white-space:nowrap}
#s3 .ttl3{position:absolute;left:50%;top:46%;transform:translate(-50%,-50%);font:400 clamp(44px,7vw,104px)/1.05 "Titols";color:#fff;text-shadow:var(--relleu);text-align:center;width:90%;animation:t3 .4s cubic-bezier(.2,.8,.3,1)}
#s3 .ttl3 small{display:block;font-size:.42em;margin-top:.25em;text-shadow:var(--relleu)}
#s3 .ttl3 .rt{display:inline-block;margin-top:.2em;font-size:1.5em;background:#fff8e8;color:#1f2d3d;text-shadow:none;border:5px solid #1f2d3d;border-radius:.5em;padding:.15em .6em;box-shadow:0 8px 0 rgba(31,45,61,.35)}
@keyframes t3{from{transform:translate(-50%,-30%);opacity:0}}
#s3 .clk{position:absolute;right:20px;top:16px;min-width:76px;height:76px;border-radius:50%;background:#fff8e8;border:4px solid #1f2d3d;display:grid;place-items:center;font:400 34px "Titols";color:#1f2d3d;box-shadow:0 5px 0 rgba(31,45,61,.35)}#s3 .clk.hot{background:#ff5a5f;color:#fff}#s3 .clk:empty{visibility:hidden}
#s3 .res{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:#fff8e8;color:#1f2d3d;border:5px solid #1f2d3d;border-radius:28px;padding:18px 26px;display:grid;gap:8px;min-width:min(560px,80vw);box-shadow:0 10px 0 rgba(31,45,61,.35);animation:t3b .4s}
@keyframes t3b{from{opacity:0;transform:translate(-50%,-30%)}}
#s3 .res div{display:grid;grid-template-columns:40px 50px 1fr auto;gap:12px;align-items:center;font:400 26px "Titols"}#s3 .res div:first-child{color:#e8484f;font-size:32px}
#s3 .pol{background:#fffdf6;border:3px solid #1f2d3d;border-radius:6px;padding:10px 10px 6px;box-shadow:0 10px 18px rgba(0,0,0,.35);font:400 22px "Titols";color:#1f2d3d;display:grid;gap:6px;animation:t3c .5s cubic-bezier(.2,1.5,.4,1) backwards}@keyframes t3c{from{transform:scale(0) rotate(40deg)}}
#s3 .flash{position:absolute;inset:0;background:#fff;animation:fl3 .35s forwards}@keyframes fl3{from{opacity:.75}to{opacity:0}}
#mg.p3{background:#8fd8f7!important}#mg.p3::before,#mg.p3 .mgFoot{display:none!important}#mg.p3 .mgBody{z-index:1;padding:10px 18px 26px!important;overflow:visible}#mg.p3 .timer{bottom:8px!important}#mg.p3 #mgSecs{bottom:20px!important;right:14px!important}
:is(#s3,#tapa) :is(.eqN,.eqV){position:absolute;font-family:"Titols",sans-serif;font-weight:400;line-height:1;color:#fff;text-shadow:var(--relleu);white-space:nowrap;translate:-50% -50%;animation:eqC .3s cubic-bezier(.5,0,.9,.6) both}:where(#s3,#tapa) .eqN{top:10%}:where(#s3,#tapa) .eqV{top:47%}@keyframes eqC{0%{opacity:0;transform:scale(2.6)}45%{opacity:1;transform:scale(1)}65%{transform:scale(1.07,.93)}to{transform:none}}
#s3 .scb{position:absolute;left:16px;top:16px;display:grid;gap:8px}#s3 .scb .pill{position:static}.scb .pill>span:last-child:empty{display:none}.scb .pill:has(>span:last-child:empty){padding-right:4px;justify-self:start}`;document.head.appendChild(st)}
/* les textures d'un joc (noms, cartells, terra) s'alliberen en acabar: si no, cada joc en deixava una trentena a la gràfica. La que surt en un segon joc és compartida i ja no es toca més */
/* textures que han pujat a la gràfica durant aquest joc: també s'han d'alliberar les que ja no són a l'escena (rètols canviats a mitja partida) */
const PUJA=new Set();{const P=window.THREE.Texture.prototype,add=P.addEventListener;P.addEventListener=function(t,f){if(t==='dispose'&&CUR&&!this.isDepthTexture&&!this.isRenderTargetTexture)PUJA.add(this);return add.call(this,t,f)}}
const VIST=new WeakMap();let NJ=0;function frees(m){for(const k in m){const t=m[k];if(!t||!t.isTexture)continue;const v=VIST.get(t);if(v===undefined){VIST.set(t,NJ);t.dispose()}else if(v!==NJ)VIST.set(t,-1)}}
/* la prova es dibuixa a menys resolució (MG3D.q): el que hi triga la gràfica diu quina nitidesa aguantarà la partida de debò */
function end(){if(!CUR)return;if(GM&&(MG3D.q||1)<1&&window.Board3D)Board3D.fit('m-'+(MG3D.id||''),GM.ms(),SPR());NJ++;const c=CUR;CUR=null;P3=null;if(c.sh)c.sh.off();c.sun.shadow.dispose();const M=$('#mg');if(M)M.classList.remove('p3');c.ro.disconnect();c.S.traverse(o=>{if(o.isLight&&o.shadow&&o.shadow.map)o.shadow.dispose();if(o.isBatchedMesh)o.dispose();else if(o.isMesh&&!o.userData.keep)o.geometry.dispose();if(o.isInstancedMesh)o.dispose();if(o.isSkinnedMesh)o.skeleton.dispose();if(o.material)for(const m of[].concat(o.material))frees(m)});frees([...PUJA]);PUJA.clear();if(window.Board3D)Board3D.paused=false}
function stage(o){
  const THREE=T(),H3='<div id="s3"><div class="hud"></div></div>';end();css();if(o.into)o.into.innerHTML=H3;else if(o.host){$('#mg').classList.add('p3');$('#mg').insertAdjacentHTML('afterbegin',H3)}else A.body(H3);const el=(o.into||document).querySelector('#s3');
  if(!R){R=Lod.smooth(new THREE.WebGLRenderer({antialias:false,powerPreference:'high-performance'}));R.toneMapping=THREE.NeutralToneMapping;R.shadowMap.type=THREE.PCFShadowMap;R.shadowMap.autoUpdate=false;R.debug.checkShaderErrors=false;GM=window.Lod?Lod.meter(R):null}
  if(GM)GM.clear();R.shadowMap.enabled=!!o.shadow;R.setScissorTest(false);el.prepend(R.domElement);if(window.Board3D)Board3D.paused=true; /* el tauler no es veu: que no gasti */
  const S=new THREE.Scene(),C=new THREE.PerspectiveCamera(o.fov||40,1,.1,600),sky=new THREE.Color(o.sky||'#9edcf7');S.background=sky;if(o.fog)S.fog=new THREE.Fog(sky.clone().lerp(new THREE.Color('#fff'),.38),o.fog[0],o.fog[1]);const dome=o.flat?null:skyDome(sky);if(dome)S.add(dome);
  S.add(new THREE.HemisphereLight(0xdcecff,0xc2b48c,1.65));const sun=new THREE.DirectionalLight(0xffeccb,2.95);sun.position.set(...(o.sun||[14,26,18]));S.add(sun);
  if(o.shadow){const q=o.shadow;sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-q,right:q,top:q,bottom:-q,near:1,far:120});sun.shadow.bias=-.0006;sun.shadow.normalBias=.04}
  /* el terra i el decorat omplen tot el mapa d'ombres i no es mouen: la seva ombra es guarda (com al tauler) i només es torna a dibuixar la del que es mou */
  const sh=o.shadow&&window.Lod?Lod.shadows(R,sun,S):null;
  const st={S,C,el,sun,sky,dome,sh,hud:el.querySelector('.hud'),W:1,H:1,fr:0,dr:0,
    /* tornar a crear el llenç costa (15-50 ms): un sol cop i només si canvia de mida o de nitidesa. Si no canvia, s'esborra el que hi hagués del joc d'abans */
    size(){const w=el.clientWidth||1280,h=el.clientHeight||720,q=SPR(),c=R.domElement;st.W=w;st.H=h;
      if(R.getPixelRatio()!==q||c.width!==Math.floor(w*q)||c.height!==Math.floor(h*q)||R.getSize(new THREE.Vector2()).x!==w)R.setDrawingBufferSize(w,h,q);else if(!st.dr){const gl=R.getContext();R.setRenderTarget(null);R.setViewport(0,0,w,h);R.state.buffers.color.setMask(true);R.state.buffers.color.setClear(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)}else R.setViewport(0,0,w,h);C.aspect=w/h;C.updateProjectionMatrix()},
    /* el primer cop, els materials es preparen tots alhora i de fons; mentrestant es veu el cel del fons i res no s'encalla */
    warm(){if(st.ok===undefined){st.ok=false;const z=()=>{st.ok=true},m=mostres();
      /* també les peces que surten a mitja partida (espurnes, rètols, fum): si no, la primera feia una batzegada. compileAsync recull els materials a l'instant */
      S.add(m);const q=R.compileAsync(S,C);S.remove(m);q.then(z,z);setTimeout(z,4000)}return st.ok},
    render(){if(!st.warm())return;GM&&GM.next();/* l'ombra segueix el ninot a cada fotograma. Al plató de preguntes (ningú no corre) i als jocs que van justos, un sí i un no: estalvia la meitat */if(st.fr++%2===0||st.fr<6||!(o.host||window.Board3D&&(q=>q.mig||q.lvl>0)(Board3D._quality('m-'+(MG3D.id||'')))))R.shadowMap.needsUpdate=true;st.dr++;st.pinta()},
    /* el primer fotograma es dibuixa tot, també el que queda fora de camera: així les peces ja són a la gràfica i no fan cap estrebada quan surten */
    pinta(){const l=[];if(!st.tot){st.tot=1;S.traverse(o=>{if(o.isMesh&&o.frustumCulled){o.frustumCulled=false;l.push(o)}})}GM?GM.run(()=>R.render(S,C)):R.render(S,C);l.forEach(o=>o.frustumCulled=true)},
    /* pantalla partida: un requadre per jugador (x,y,w,h en tant per 1, des de dalt a l'esquerra) */
    view(x,y,w,h){if(!st.warm())return;const X=x*st.W,Y=(1-y-h)*st.H;R.setScissorTest(true);R.setViewport(X,Y,w*st.W,h*st.H);R.setScissor(X,Y,w*st.W,h*st.H);C.aspect=w*st.W/(h*st.H);C.updateProjectionMatrix();if(!x&&!y)GM&&GM.next();st.dr+=.25;st.pinta()},
    full(){R.setScissorTest(false);R.setViewport(0,0,st.W,st.H);C.aspect=st.W/st.H;C.updateProjectionMatrix()},
    add(h){st.hud.insertAdjacentHTML('beforeend',h);return st.hud.lastElementChild}};
  CUR=st;st.size();st.ro=new ResizeObserver(()=>{if(CUR===st)st.size()});st.ro.observe(el);
  const rit=window.Lod&&Lod.ritme(R);R.esc=1;
  const tk=now=>{if(CUR!==st)return;/* primer, la nitidesa del moment; si no n'hi ha prou, tune abaixa la del joc */if(rit&&(MG3D.q||1)===1&&st.dr>30&&!document.hidden)rit(now);if(window.Board3D&&(MG3D.q||1)===1&&st.dr>30)Board3D.tune('m-'+(MG3D.id||''),()=>st.size(),GM&&GM.ms());requestAnimationFrame(tk)};requestAnimationFrame(tk);return st}
const title=(st,h)=>{const e=st.add(`<div class="ttl3">${h}</div>`);return()=>e.remove()};
const play=(ms,fn)=>A.loop(ms,fn);
async function count(st,fn){for(const n of['3','2','1','Som-hi!']){A.sfx(n==='Som-hi!'?'go':'tick');const off=title(st,n);await play(n==='Som-hi!'?450:700,fn);off()}}
async function results(st,rows,ms,fn,mig){if(!mig&&st.ja)return;/* el joc ja ha ensenyat el resultat: cap a la classificació */st.hud.innerHTML='';/* mig: taula entre rondes. La del final només surt si després no ve el podi */if(!mig&&A.podi()){await play(900,fn);return}st.add(`<div class="res">${rows.map((r,i)=>`<div><span>${r.n||i+1}</span>${A.headHTML(r.p,44)}<span>${A.esc(r.p.name)}</span><span>${A.esc(r.txt)}</span></div>`).join('')}</div>`);A.sfx('good');await play(ms,fn)}
/* resultat sense punts: l'ordre i què ha fet cadascú (p.mgRes: metres, segons, alçada...; f, si a la taula hi va un text més llarg que al podi).
   Qui empata (mateix mgLabel) té el mateix número */
/* quant s'ha desviat de l'objectiu, amb d decimals */
const dif=(e,d)=>+Math.abs(e).toFixed(d)?` (${e>0?'+':'−'}${Math.abs(e).toFixed(d).replace('.',',')})`:' (exacte!)';
const onlyOrder=(L,f)=>L.map(p=>({p,txt:(f?f(p):p.mgRes)||'',n:L.findIndex(q=>q.mgLabel===p.mgLabel)+1}));
const clock=(st)=>{const e=st.add('<div class="clk"></div>');let l=-1;const f=s=>{s=Math.max(0,Math.ceil(s));if(s!==l){l=s;e.textContent=s;e.classList.toggle('hot',s<=5);if(s<=5&&s>0)A.sfx('tick')}};f.fora=()=>e.remove();return f}; /* fora: treu aquest rellotge. Buscar-lo per la pantalla petava si no hi era, i el joc se saltava */

/* ---------- peces compartides ---------- */
/* caixa amb les arestes arrodonides (els mateixos 24 punts que una caixa normal) */
const GEO=new Map(),memo=(k,f)=>{let g=GEO.get(k);if(!g){if(GEO.size>900)GEO.clear();GEO.set(k,g=f())}return g};
function geoOf(p,n,ix){const THREE=T(),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));if(n)g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setIndex(ix);if(!n)g.computeVertexNormals();return g}
const box=(w,h,d)=>memo('b'+w+','+h+','+d,()=>{const H=[w/2,h/2,d/2],b=Math.min(.09,Math.min(w,h,d)*.22),p=[],n=[],ix=[],id={};
  for(let a=0;a<3;a++)for(let q=0;q<8;q++){const s=[q&1?1:-1,q&2?1:-1,q&4?1:-1];id[a+'_'+q]=p.length/3;for(let k=0;k<3;k++){p.push(s[k]*(k===a?H[k]:H[k]-b));n.push(k===a?s[k]:0)}}
  /* la peça és convexa: cada triangle mira cap enfora */
  const tri=(i,j,k)=>{const v=q=>[p[q*3],p[q*3+1],p[q*3+2]],A=v(i),B=v(j),C=v(k),u=[0,1,2].map(q=>B[q]-A[q]),t=[0,1,2].map(q=>C[q]-A[q]),x=u[1]*t[2]-u[2]*t[1],y=u[2]*t[0]-u[0]*t[2],z=u[0]*t[1]-u[1]*t[0];x*(n[i*3]+n[j*3]+n[k*3])+y*(n[i*3+1]+n[j*3+1]+n[k*3+1])+z*(n[i*3+2]+n[j*3+2]+n[k*3+2])>0?ix.push(i,j,k):ix.push(i,k,j)},quad=(a,b,c,e)=>{tri(a,b,c);tri(a,c,e)};
  for(let a=0;a<3;a++){const u=1<<(a+1)%3,v=1<<(a+2)%3,m=1<<a,o=(a+1)%3;
    for(const s of[0,m])quad(id[a+'_'+s],id[a+'_'+(s|u)],id[a+'_'+(s|u|v)],id[a+'_'+(s|v)]);
    /* arestes entre la cara a i la cara o: corren al llarg de l'eix que queda */
    for(const s of[0,m])for(const t of[0,u])quad(id[a+'_'+(s|t)],id[a+'_'+(s|t|v)],id[o+'_'+(s|t|v)],id[o+'_'+(s|t)])}
  for(let q=0;q<8;q++)tri(id['0_'+q],id['1_'+q],id['2_'+q]);return geoOf(p,n,ix)});
/* cilindre amb la vora de dalt i de baix arrodonida */
const cyl=(a,b,h,s)=>memo('c'+a+','+b+','+h+','+s,()=>{s=s||14;const e=Math.min(.08,h*.22,Math.min(a,b)*.3),l=Math.hypot(h,b-a),sx=h/l,sy=(b-a)/l,p=[],n=[],ix=[],R=[[Math.max(0,a-e),h/2,0,1],[a,h/2-e,sx,sy],[b,-h/2+e,sx,sy],[Math.max(0,b-e),-h/2,0,-1]];
  R.forEach(([r,y,u,v])=>{for(let j=0;j<s;j++){const c=Math.sin(j/s*TAU),q=Math.cos(j/s*TAU);p.push(c*r,y,q*r);n.push(c*u,v,q*u)}});p.push(0,h/2,0,0,-h/2,0);n.push(0,1,0,0,-1,0);
  for(let j=0;j<s;j++){const k=(j+1)%s;for(let i=0;i<3;i++){const A=i*s+j,B=(i+1)*s+j,C=(i+1)*s+k,D=i*s+k;ix.push(A,B,C,A,C,D)}ix.push(4*s,j,k,4*s+1,3*s+k,3*s+j)}return geoOf(p,n,ix)});
const cone=(r,h,s)=>new (T().ConeGeometry)(r,h,s||8);
const K=()=>Fig.kit;
/* degradat de colors ja calculat: n passos de a a b (i a c) */
const ramp=(...c)=>memo('r'+c.join(),()=>Array.from({length:17},(_,i)=>{const u=i/16*(c.length-1),k=Math.min(c.length-2,Math.floor(u));return'#'+new (T().Color)(c[k]).lerp(new (T().Color)(c[k+1]),u-k).getHexString()})),
  at=(r,u)=>r[Math.max(0,Math.min(16,Math.round(u*16)))];
/* una mata de fulles: fulles encavallades com teules, fosques a l'arrel i clares a la punta, sobre un cor fosc. lo: poques i grans, per als arbres del fons */
const puffG=(v,lo)=>memo('p'+v+(lo?'l':''),()=>{const p=[],n=[],ix=[],W=lo?7:9,H=lo?4:5,M=lo?30:84,hw=lo?.42:.27,f=(x,y,z)=>1+.1*Math.sin(x*5+v*2)*Math.cos(z*5-v)+.06*Math.sin(y*7+x*4+v);
  for(let i=0;i<=H;i++)for(let j=0;j<W;j++){const a=i/H*Math.PI,b=(j+(i%2)/2)/W*TAU,x=Math.sin(a)*Math.cos(b),y=Math.cos(a),z=Math.sin(a)*Math.sin(b),r=f(x,y,z)*.95;p.push(x*r,y*r,z*r);n.push(x,y,z)}
  for(let i=0;i<H;i++)for(let j=0;j<W;j++){const A=i*W+j,B=i*W+(j+1)%W,C=A+W,D=B+W;i%2?ix.push(A,B,D,A,D,C):ix.push(A,B,C,B,D,C)}
  for(let i=0;i<M;i++){const y=1-2*(i+.5)/M,q=Math.sqrt(1-y*y),a=i*2.4+v,N=[q*Math.cos(a),y,q*Math.sin(a)],U=[-Math.sin(a),0,Math.cos(a)],V=[y*Math.cos(a),-q,y*Math.sin(a)],r=f(...N),t=Math.sin(i*7.1)*.16,b=p.length/3;
    for(const[u,w,o]of[[-hw,-.1,.955],[hw,-.1,.955],[t,lo?.5:.36,1.17]]){for(let k=0;k<3;k++)p.push(N[k]*o*r+U[k]*u+V[k]*w);n.push(...N)}ix.push(b,b+1,b+2)}
  return geoOf(p,n,ix)});
const TREE=[['#2f7a3c','#4fa53c','#8fce52'],['#2b7446','#469844','#79bf55'],['#3b8538','#6aae3c','#a8d65a'],['#22704a','#38904f','#69b45c']];
/* arbre: soca amb arrels i capçada per pisos, fosca a baix i clara a dalt */
function tree(P,x,y,z,s,k,lo){const c=ramp(...TREE[(k||0)%4]),t=(x*7.3+z*3.1)%TAU;
  P.add(memo('trunk',()=>K().tube([[.02,-.1,0,.5],[0,.25,0,.3],[.07,1.2,0,.22],[0,2.6,0,.17]],{seg:8,sub:3})),(a,b)=>at(ramp('#5d4230','#9a7450'),b/2.4),[x,y,z],{s,r:[0,t,0]});
  const kk=(k||0)%4,add=(a,r,h,q,l)=>P.add(puffG(Math.round(a*3)&3,lo),(u,v,w)=>at(c,l-.1+.24*v+.06*Math.sin(u*9+w*7)+clamp((u*u+v*v+w*w-1)*.6,-.08,.26)),[x+Math.cos(a)*r*s,y+h*s,z+Math.sin(a)*r*s],{s:[q*s,q*s*.86,q*s],r:[0,a,0],ck:'t'+[kk,lo?1:0,Math.round(a*3)&3,l]});
  for(let i=0;i<4;i++)add(t+i*1.57,.84,2.55+(i%2)*.22,.95,.3);for(let i=0;i<2;i++)add(t+.6+i*3.14,.46,3.4,.92,.52);add(t,.05,4.05,.78,.74)}
/* avet: faldons de branques amb la vora dentada i caiguda */
const skirtG=()=>memo('skirt',()=>{const p=[0,.5,0],ix=[],W=18;[[.42,.12],[1,-.42],[.3,-.3]].forEach(([r,y],i)=>{for(let j=0;j<W;j++){const o=i===1&&j%2,q=r*(o?.78:1),a=(j+i*.0)/W*TAU;p.push(Math.cos(a)*q,y+(o?.1:0),Math.sin(a)*q)}});
  for(let j=0;j<W;j++){const k=(j+1)%W;ix.push(0,1+k,1+j);for(let i=0;i<2;i++){const A=1+i*W+j,B=1+i*W+k;ix.push(A,B,A+W,B,B+W,A+W)}}return geoOf(p,null,ix)});
function pine(P,x,y,z,s,k){const c=k?ramp('#1f6146','#2f8757','#5fae63'):ramp('#235f3c','#3a8a4c','#74b85a'),t=x*5.1+z;P.add(cyl(.17,.3,1.1,8),'#6f4629',[x,y+.5*s,z],{s});
  [[1.55,1.7,1.55],[1.28,1.55,2.35],[.98,1.4,3.1],[.64,1.25,3.8]].forEach((q,i)=>P.add(skirtG(),(u,v,w)=>at(c,.16+i*.14+(v<-.2?(u*u+w*w>.5?.34:-.1):.1)),[x,y+q[2]*s,z],{s:[q[0]*s,q[1]*s,q[0]*s],r:[0,t+i,0]}))}
/* turons: verd fosc a baix i clar a dalt */
const hillC=i=>{const c=i%2?ramp('#58a851','#79c65a','#a6da6c'):ramp('#4c9b55','#69b862','#97d070');return(x,y,z)=>at(c,.15+y*.75+.06*Math.sin(x*11+z*7))};
/* muntanya de roca amb carenes i neu irregular al cim */
function mountain(P,x,y,z,r,h,sd){const g=memo('mt'+sd%4,()=>{const p=[],ix=[],W=26,H=12;for(let i=0;i<=H;i++)for(let j=0;j<W;j++){const u=i/H,a=j/W*TAU,q=u*(1+.2*Math.abs(Math.sin(a*2.5+sd))*u-.13*Math.abs(Math.sin(a*5.5+sd*2+u*5))+.05*Math.sin(u*17+a*3));p.push(Math.cos(a)*q,1-u+(i?.035*Math.sin(a*7+i*2.3):0),Math.sin(a)*q)}
    for(let i=0;i<H;i++)for(let j=0;j<W;j++){const k=(j+1)%W,A=i*W+j,B=i*W+k;ix.push(A,B,A+W,B,B+W,A+W)}return geoOf(p,null,ix)}),R=ramp('#4f6688','#6a81a3','#8296b5');
  P.add(g,(u,v,w)=>{const e=Math.atan2(w,u);return v>.6+.09*Math.sin(e*6+sd)+.05*Math.sin(e*13)?'#ffffff':at(R,v+.25*Math.sin(e*5+v*9))},[x,y,z],{s:[r,h,r],r:[0,sd,0]})}
/* gespa: textura de brins que es repeteix, amb taques grans pintades als vèrtexs */
let GTX=null;
function lawn(S,w,d,x,y,z,a,b){const THREE=T();if(!GTX){GTX=canvasTex(512,512,(g,W)=>{g.fillStyle='#e9e9e9';g.fillRect(0,0,W,W);g.lineCap='round';for(let i=0;i<5200;i++){const X=rnd(0,W),Y=rnd(0,W),l=rnd(6,17),q=rnd(-5,5),v=Math.random();g.strokeStyle=v<.45?'rgba(165,185,150,.3)':v<.9?'rgba(255,255,240,.45)':'rgba(255,255,205,.6)';g.lineWidth=rnd(1.2,2.6);for(const ox of[0,X<20?W:X>W-20?-W:0])for(const oy of[0,Y<20?W:Y>W-20?-W:0]){g.beginPath();g.moveTo(X+ox,Y+oy);g.lineTo(X+ox+q,Y+oy-l);g.stroke()}}});GTX.wrapS=GTX.wrapT=THREE.RepeatWrapping;GTX.anisotropy=8}
  const g=new THREE.PlaneGeometry(w,d,Math.min(90,Math.ceil(w/4)),Math.min(60,Math.ceil(d/4)));g.rotateX(-Math.PI/2);const p=g.attributes.position,u=g.attributes.uv,c=new Float32Array(p.count*3),A=new THREE.Color(a||'#7cc258'),B=new THREE.Color(b||'#aadb74'),q=new THREE.Color();
  for(let i=0;i<p.count;i++){const X=p.getX(i)+x,Z=p.getZ(i)+z,k=clamp(.5+.3*Math.sin(X*.21+Math.sin(Z*.17)*2)+.25*Math.sin(Z*.31+X*.09)+rnd(-.08,.08),0,1);q.copy(A).lerp(B,k);c.set([q.r,q.g,q.b],i*3);u.setXY(i,X/5.5,Z/5.5)}g.setAttribute('color',new THREE.BufferAttribute(c,3));
  const m=new THREE.Mesh(g,lawn.m||(lawn.m=new THREE.MeshLambertMaterial({vertexColors:true,map:GTX})));m.position.set(x,y,z);m.receiveShadow=true;S.add(m);return m}
/* mar gran: les onades se sumen a elles mateixes, més grosses i girades, i així no es veu cap retícula repetida */
const mar=m=>{m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_maps>',T().ShaderChunk.normal_fragment_maps.replace('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;','vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz + texture2D( normalMap, mat2( .33, .2, -.2, .33 ) * vNormalMapUv + .37 ).xyz - 1.0; mapN.xy *= 1.35;'))};m.customProgramCacheKey=()=>'mar';return m};
/* onades: mapa de normals que es repeteix i es pot fer córrer (offset) */
let WAV=null;const waves=()=>{if(WAV){const THREE=T(),t=new THREE.CanvasTexture(WAV.image);for(const k of['colorSpace','anisotropy','wrapS','wrapT','generateMipmaps','minFilter','magFilter'])t[k]=WAV[k];t.repeat.copy(WAV.repeat);return t}return WAV=waves0(),waves()};
const waves0=()=>{const THREE=T(),Q=128,hf=(x,y)=>{const u=x/Q*TAU,v=y/Q*TAU;return Math.sin(u*2+Math.sin(v))+.7*Math.sin(v*3+Math.sin(u*2)*1.2)+.45*Math.sin(u*5-v*4)+.3*Math.sin(u*7+v*6)},t=canvasTex(Q,Q,g=>{const d=g.createImageData(Q,Q);for(let y=0;y<Q;y++)for(let x=0;x<Q;x++){const a=(hf(x-1,y)-hf(x+1,y))*1.6,b=(hf(x,y-1)-hf(x,y+1))*1.6,l=Math.hypot(a,b,1);d.data.set([(a/l*.5+.5)*255,(b/l*.5+.5)*255,(1/l*.5+.5)*255,255],(y*Q+x)*4)}g.putImageData(d,0,0)});t.colorSpace=THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;return t};
/* cel: més blau a dalt i clar a l'horitzó; segueix st.sky, que alguns jocs canvien */
function skyDome(c){const THREE=T(),m=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{c:{value:c},b:{value:.38}},
  vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}',
  fragmentShader:'uniform vec3 c;uniform float b;varying vec3 d;void main(){float y=normalize(d).y;vec3 h=mix(c,vec3(1.),b);gl_FragColor=vec4(mix(h,c*vec3(.5,.74,1.),smoothstep(-.02,.5,y))*mix(vec3(.72,.88,1.),vec3(1.),smoothstep(-.7,-.05,y)),1.);\n#include <colorspace_fragment>\n}'}));m.frustumCulled=false;m.renderOrder=1;return m}
/* núvol: una sola malla amb la llum ja pintada (base blavosa, cim blanc) */
function cloud(S,x,y,z,s){const THREE=T();cloud.m||(cloud.m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,emissive:0xbfdcf0,emissiveIntensity:.35}));cloud.b||(cloud.b=K().ball(14,10));cloud.k||(cloud.k=new THREE.MeshBasicMaterial({vertexColors:true}));
  const v=(cloud.i=(cloud.i||0)+1)%3,geo=memo('cl'+v,()=>{const P=[[0,.1,0,1.35],[-1.35,-.1,.15,1],[1.35,-.05,.05,1.08],[.6,.75,-.2,.95],[-.6,.6,.1,.9],[2.35,-.3,0,.68],[-2.25,-.32,0,.6],[.2,-.15,.75,.85],[1.1,-.25,.6,.62],[-1,-.28,.65,.6]].map(q=>[q[0]*(v===1?-1:1),q[1]*(v===2?.6:1),q[2],q[3]*(v===2?.92:1)]),b=new THREE.SphereGeometry(1,16,11),p=[],c=[],ix=[],A=b.attributes.position,lo=new THREE.Color('#b7d2ee'),hi=new THREE.Color('#ffffff'),q=new THREE.Color();
      for(const[a,h,d,r]of P){const o=p.length/3;for(let i=0;i<A.count;i++){const X=A.getX(i),Y=A.getY(i),Z=A.getZ(i),yy=Math.max(-.62,h+Y*r*.86);p.push(a+X*r,yy,d+Z*r*.8);q.copy(lo).lerp(hi,clamp(.42+.4*Y+.2*Z-.08*X+yy*.2,0,1));c.push(q.r,q.g,q.b)}for(const i of b.index.array)ix.push(i+o)}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);return g});
  const g=new THREE.Mesh(geo,cloud.k);g.userData.keep=1;g.position.set(x,y,z);g.scale.setScalar(s);S.add(g);return g}
function canvasTex(w,h,fn){const THREE=T(),c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
/* etiqueta flotant: sempre mira la càmera */
function tag(txt,o){o=o||{};const THREE=T(),f=64,c=document.createElement('canvas'),g=c.getContext('2d'),F=`400 ${f}px "Titols",sans-serif`;g.font=F;const w=Math.ceil(g.measureText(txt).width)+56;c.width=w;c.height=100;g.font=F;g.fillStyle='#1f2d3d';g.beginPath();g.roundRect(0,0,w,100,46);g.fill();g.fillStyle=o.bg||'#fff8e8';g.beginPath();g.roundRect(7,7,w-14,86,40);g.fill();g.fillStyle=o.col||'#1f2d3d';g.textAlign='center';g.textBaseline='middle';g.fillText(txt,w/2,54);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthTest:false,transparent:true,toneMapped:false})),h=o.h||.8;s.scale.set(h*w/100,h,1);s.renderOrder=9;return s}
function face(p,h){const THREE=T(),c=document.createElement('canvas');c.width=c.height=160;const g=c.getContext('2d'),t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;g.fillStyle='#1f2d3d';g.beginPath();g.arc(80,80,80,0,7);g.fill();const ch=A.charOf(p);if(ch){const i=new Image();i.onload=()=>{g.drawImage(i,7,7,146,146);t.needsUpdate=true};i.src=ch.round}
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthTest:false,transparent:true,toneMapped:false}));s.scale.set(h,h,1);s.renderOrder=9;return s}
const blob=r=>{const THREE=T();if(!blob.t)blob.t=canvasTex(64,64,c=>{const g=c.createRadialGradient(32,32,2,32,32,31);g.addColorStop(0,'rgba(20,40,40,.5)');g.addColorStop(1,'rgba(20,40,40,0)');c.fillStyle=g;c.fillRect(0,0,64,64)});const m=new THREE.Mesh(new THREE.PlaneGeometry(r*2,r*2),new THREE.MeshBasicMaterial({map:blob.t,transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.y=.03;return m};
/* personatge que corre, salta o seu. step(dt,v): v = metres per segon */
function actor(S,ch,o){o=o||{};const THREE=T(),m=Mii3D.make(ch||{face:'huma',look:'normal',color:'#3a86ff'}),g=new THREE.Group();m.root.scale.setScalar(1);g.add(m.root);if(!o.bare)g.add(blob(.75));S.add(g);
  const a={g,m,ph:Math.random()*9,v:0,pose(k){if(m.spr.material.map!==(k||''))m.spr.material.map=k},
    step(dt,v){a.v+=(v-a.v)*Math.min(1,dt*9);const u=a.v;a.ph+=dt*(u>.1?.5+u*.13:1);const mv=clamp(u/2.6,0,1.3);m.anim(a.ph,mv);m.root.rotation.x=u*.035;m.root.position.y=Math.abs(Math.sin(a.ph*13))*.05*Math.min(u,6)*.55}};return a}
const ringTex=()=>canvasTex(128,128,(g)=>{['#e8303a','#fff','#e8303a','#fff','#e8303a'].forEach((c,i)=>{g.fillStyle=c;g.beginPath();g.arc(64,64,62-i*12.5,0,7);g.fill()})});

/* =============== CURSA A CEGUES =============== */
/* dues curses: la primera és com la de sempre (i l'única que compta per al rècord); a la segona hi ha fang (més lent) i trossos ràpids, i així comptar segons no serveix.
   tg: metres; bot: de quant fallen els bots. Els cartells arriben sempre als 30 m (ho vol en Jan) */
const CEGUES=[{tg:[60,81],bot:14},{tg:[85,111],bot:24,zones:1}],FANG=.45,RAPID=1.6,MAXM=30; /* error màxim per cursa */
async function cegues(list){
  const THREE=T(),U=1.7,VM=5.4,TIP=1.3,PR0=MG3D.q<1,n=list.length,VIS=30,st=stage({fog:[45,150],sky:'#a9e0f7'}),{S,C}=st,TW=n*1.7+1.6;
  /* pista d'atletisme enmig del bosc: cartells fins als 30 m i després, a ull */
  const bosc=[];
  /* el bosc va a trossos: cada finestra només dibuixa els arbres que té al davant */
  {const P=K().Part(),X1=168*U,TR=new Map(),wood=x=>{const k=Math.floor(x/30);if(!TR.has(k))TR.set(k,K().Part());return TR.get(k)};lawn(S,X1+140,150,X1/2,-.03,-30);
    for(let i=0;i<60;i++){const x=-30+i*5.6+rnd(-2,2);(i%3?tree:pine)(wood(x),x,0,-TW/2-rnd(5,9),rnd(.9,1.5),i,i%3>1)}
    for(let i=0;i<60;i++){const x=rnd(-50,X1+50);(i%2?tree:pine)(wood(x),x,0,-TW/2-rnd(12,34),rnd(1.2,2.2),i,1)}
    for(let i=0;i<14;i++)P.add(K().ball(22,12),hillC(i),[-40+i*28,-6,-70-(i%3)*12],{s:[26,rnd(14,26),16]});
    for(let i=0;i<150;i++){const x=rnd(-25,X1+25),z=i%3?-TW/2-rnd(.9,4):TW/2+rnd(.7,3);const F=wood(x);if(i%4)F.add(cone(.1,.5,4),'#5fae3e',[x,.2,z],{r:[rnd(-.3,.3),0,rnd(-.3,.3)]});else{F.add(cyl(.025,.025,.4,5),'#4c9a3a',[x,.2,z]);F.add(K().ball(7,5),pick(['#ff6b8a','#ffd166','#ffffff','#c77dff']),[x,.45,z],{s:.13})}}
    S.add(P.mesh());TR.forEach((q,k)=>{const m=q.mesh();S.add(m);if(k>=0&&k<10)bosc.push([k,m])});
    const tr=canvasTex(512,512,(g,w,h)=>{g.fillStyle='#dd6a4c';g.fillRect(0,0,w,h);for(let i=0;i<5000;i++){g.fillStyle=i%2?'rgba(255,190,150,.16)':'rgba(120,30,20,.13)';g.fillRect(Math.random()*w,Math.random()*h,3,3)}g.fillStyle='rgba(255,255,255,.9)';for(let i=0;i<=n;i++)g.fillRect(0,(i*(h-8))/n,w,8)});tr.wrapS=THREE.RepeatWrapping;tr.repeat.set(X1/8,1);
    const t=new THREE.Mesh(new THREE.PlaneGeometry(X1+60,TW),new THREE.MeshStandardMaterial({map:tr,roughness:.95}));t.rotation.x=-Math.PI/2;t.position.x=X1/2;S.add(t);
    for(let i=0;i<13;i++)cloud(S,-40+i*30,20+(i%3)*6,-58,3+i%3)}
  const board=(txt,x,col)=>{const g=new THREE.Group(),P=K().Part();P.add(cyl(.09,.11,2.2,8),'#8a5a35',[-.8,1.1,0]);P.add(cyl(.09,.11,2.2,8),'#8a5a35',[.8,1.1,0]);P.add(box(2.7,1.25,.16),'#fff8e8',[0,2.3,.05]);P.add(box(2.95,1.5,.1),col||'#1f2d3d',[0,2.3,0]);g.add(P.mesh());
    const tx=canvasTex(256,118,(q,w,h)=>{q.fillStyle='#1f2d3d';q.font='400 92px "Titols",sans-serif';q.textAlign='center';q.textBaseline='middle';q.fillText(txt,w/2,h/2+6,w-16)}),m=new THREE.Mesh(new THREE.PlaneGeometry(2.5,1.15),new THREE.MeshBasicMaterial({map:tx,transparent:true}));m.position.set(0,2.3,.14);g.add(m);g.position.set(x,0,-TW/2-.8);S.add(g);return g};
  board('SORTIDA',0,'#2ec4b6');for(let m=10;m<=VIS;m+=10)board(m+' m',m*U);
  const act=list.map((p,i)=>{const a=actor(S,A.charOf(p));a.p=p;a.d=0;a.x=0;a.sp=0;a.z=(i-(n-1)/2)*1.7;a.g.position.z=a.z;a.g.rotation.y=.95;return a}),of=new Map(act.map(a=>[a.p,a]));
  const cols=n<=1?1:n<=4?2:n<=6?3:4,rows=Math.ceil(n/cols),last=n-(rows-1)*cols;
  const cell=i=>{const r=Math.floor(i/cols),w=r===rows-1?1/last:1/cols;return[(i%cols)*w,r/rows,w,1/rows]};
  const draw=dt=>{act.forEach((a,i)=>{
      /* el mòbil envia la distància 10 cops per segon: aquí s'avança a la velocitat rebuda i es corregeix a poc a poc, sense batzegades */
      a.vx=(a.vx||0)+((a.done?0:a.sp)-(a.vx||0))*Math.min(1,dt*8);a.x+=a.vx*dt;a.x+=(a.d-a.x)*Math.min(1,dt*(a.done?9:2.2));const u=Math.abs(a.vx),tp=u>.25&&u<2.4;a.yw=(a.yw??.95)+((a.vx<-.2?-.95:.95)-(a.yw??.95))*Math.min(1,dt*8);a.g.rotation.y=a.yw;a.step(dt,u);if(tp)a.ph+=dt*.5;a.g.position.y+=((tp?.14:0)-a.g.position.y)*Math.min(1,dt*8); /* de puntetes: passes curtes i enlairat */a.g.position.x=a.x*U});
    S.updateMatrixWorld(); /* un sol cop per fotograma, i no un per finestra */
    act.forEach((a,i)=>{act.forEach(b=>b.g.visible=b===a);const c=cell(i),asp=c[2]*st.W/(c[3]*st.H),X=a.x*U+1.5,D=asp<1.2?9:7.4;C.position.set(X+1.6,2.9,a.z+D);C.lookAt(X,1.75,a.z-1);st.view(...c)})};
  /* fang i trossos ràpids: [inici, final, velocitat], en metres */
  const zg=new THREE.Group();S.add(zg);S.matrixWorldAutoUpdate=false;S.updateMatrixWorld(true);
  const zoneTex=f=>canvasTex(256,256,(g,w)=>{if(f){g.fillStyle='#19b5d6';g.fillRect(0,0,w,w);g.fillStyle='#e9fbff';for(let y=0;y<4;y++)for(let x=0;x<2;x++){const X=x*128+22,Y=y*64+10;g.beginPath();g.moveTo(X,Y);g.lineTo(X+34,Y);g.lineTo(X+76,Y+22);g.lineTo(X+34,Y+44);g.lineTo(X,Y+44);g.lineTo(X+42,Y+22);g.fill()}}
    else{g.fillStyle='#6b4527';g.fillRect(0,0,w,w);for(let i=0;i<90;i++){g.fillStyle=['#5a381e','#7d5432','#8d6240','#4d2f18'][i%4];g.beginPath();g.ellipse(Math.random()*w,Math.random()*w,rnd(6,26),rnd(4,13),0,0,7);g.fill()}}});
  const mkZones=()=>{const z=[];let x=33+rnd(0,4),f=Math.random()<.5;while(x<150){const l=rnd(5,9);z.push([+x.toFixed(1),+(x+l).toFixed(1),f?RAPID:FANG]);x+=l+rnd(4,8);f=Math.random()<.25?f:!f}
    const T2=[zoneTex(0),zoneTex(1)];T2.forEach(t=>t.wrapS=t.wrapT=THREE.RepeatWrapping);const M=T2.map(t=>new THREE.MeshStandardMaterial({map:t,roughness:.9}));
    z.forEach(([a,b,v])=>{const w=(b-a)*U,g=new THREE.PlaneGeometry(w,TW),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*Math.max(1,Math.round(w/5)),u.getY(i)*TW/5);const m=new THREE.Mesh(g,M[v>1?1:0]);m.rotation.x=-Math.PI/2;m.position.set((a+b)/2*U,.012,0);zg.add(m)});return z};
  /* la meta, que cau del cel al final de cada cursa */
  const arc=new THREE.Group();{const P=K().Part();for(const s of[-1,1])P.add(cyl(.22,.26,4.6,12),'#ff5a5f',[0,2.3,s*(TW/2+.3)]);P.add(box(.35,1.1,TW+1.2),'#fff8e8',[0,4.7,0]);for(let i=0;i<14;i++)for(let j=0;j<2;j++)if((i+j)%2)P.add(box(.37,.28,(TW+1.2)/14),'#1f2d3d',[0,4.42+j*.28,-(TW+1.2)/2+(i+.5)*(TW+1.2)/14]);P.add(box(.5,.04,TW),'#ffffff',[0,.02,0]);arc.add(P.mesh());arc.visible=false;S.add(arc)}
  const cells=()=>act.forEach((a,i)=>{const[x,y,w,h]=cell(i);st.add(`<div style="position:absolute;left:${x*100}%;top:${y*100}%;width:${w*100}%;height:${h*100}%;box-sizing:border-box;border:3px solid #1f2d3d"></div>`);a.pl=st.add(`<div class="pill" style="${cols===2&&x>.4?`right:calc(${(1-x-w)*100}% + ${y?14:108}px)`:`left:calc(${x*100}% + 14px)`};top:calc(${y*100}% + 12px);font-size:${cols<3?30:24}px">${A.headHTML(a.p,cols<3?54:44)}<span>${A.esc(a.p.name)}</span>${a.tot===null?'':`<small style="opacity:.75">${dec(a.tot)} m</small>`}<b style="font:inherit;color:#2ec46a"></b></div>`)});
  const NR=PR0?1:CEGUES.length;act.forEach(a=>a.tot=null);
  for(let r=0;r<NR;r++){const Q=CEGUES[r],fi=r===NR-1,Tg=int(...Q.tg),key=int(1,1e9),zones=Q.zones?mkZones():[];
    /* el bosc canvia de lloc a cada cursa: els arbres no serveixen de referència */
    {const o=A.shuffle(bosc.map(b=>b[0]));bosc.forEach(([k,m],i)=>m.position.x=(o[i]-k)*30)}
    st.hud.innerHTML='';arc.visible=false;act.forEach(a=>{Object.assign(a,{d:0,x:0,sp:0,vx:0,done:0,yw:.95});if(a.q){a.g.remove(a.q);a.q=null}});cells();
    /* la distància a fer queda sempre a la vista */
    st.add(`<div class="pill" style="left:50%;top:10px;transform:translateX(-50%);z-index:3;font-size:clamp(30px,3vw,58px);padding:4px 30px;border-width:4px;background:#ffd166">${cols<3?"Atura't als ":''}${Tg} m</div>`);
    const off=title(st,`${NR>1?`<small>Cursa ${r+1} de ${NR}</small>`:''}Atura't als ${Tg} metres<small>${Q.zones?'Compte: el fang frena i les fletxes t\'empenyen!':'Hi ha cartells fins als 30 metres. Després, a ull!'}</small>`),
      msg={g:'run',target:Tg,speed:VM,secs:45,k:key,z:zones};
    if(rows>1)$('#s3 .ttl3').style.top='36%'; /* amb dues files de finestres, que no tapi els noms de la de sota */
    A.mgAll(list,{...msg,wait:1});await play(3800,draw);off();await count(st,draw);
    A.mgAll(list,msg);
    const fin=a=>{if(a.done)return;a.done=1;a.pl.querySelector('b').textContent='✔';A.sfx('hop')};
    A.listen((p,d)=>{const a=of.get(p);if(!a||a.done||!Array.isArray(d.v)||d.v[2]!==key)return;if(d.a==='dist'){a.d=clamp(+d.v[0]||0,0,160);a.sp=clamp(+d.v[1]||0,-VM*RAPID,VM*RAPID)}if(d.a==='runend'){a.d=clamp(+d.v[0]||0,0,160);fin(a);A.mg(p,{g:'msg',msg:'T\'has aturat! Mira la tele'})}});
    act.filter(a=>a.p.bot).forEach(a=>{a.goal=clamp(Tg+(Math.random()+Math.random()-1)*Q.bot,12,150);a.k=rnd(.8,1);a.w=rnd(.3,1)});
    const clk=clock(st);let tt=0;
    await play(47000,dt=>{tt+=dt;clk(46-tt);act.forEach(a=>{if(a.goal&&!a.done&&tt>a.w){const z=zones.find(z=>a.d>=z[0]&&a.d<z[1]);a.sp=(a.goal-a.d<4?TIP:VM*a.k)*(z?z[2]:1);a.d+=a.sp*dt;if(a.d>=a.goal)fin(a)}});draw(dt);return !act.every(a=>a.done)});
    A.stop();A.mgAll(list,{g:'msg',msg:'Objectiu: '+Tg+' m. Mira la tele!'});await play(600,draw);
    /* desenllaç: tots junts a la pista, la càmera la recorre i cau la meta. A la primera cursa, més curt */
    st.hud.innerHTML='';st.full();act.forEach(a=>{a.g.visible=true;a.g.position.y=0;a.g.rotation.y=.95;a.x=a.d;a.g.position.x=a.x*U;a.diff=Math.abs(a.d-Tg);a.er=Math.min(MAXM,a.diff);a.tot=(a.tot||0)+a.er;if(!r&&a.d>0)a.p.mgRec={v:Math.round(a.diff*100)/100};const q=tag(dec(a.d)+' m',{bg:a.p.color,col:'#fff',h:.62});q.position.y=3.5;a.g.add(q);q.visible=false;a.q=q});
    const ord=[...act].sort((a,b)=>a.diff-b.diff),far=Math.max(Tg,...act.map(a=>a.d))*U;
    if(arc.q)arc.remove(arc.q);arc.q=tag(Tg+' m',{bg:'#ffd166',h:1});arc.q.position.y=6;arc.add(arc.q);arc.position.set(Tg*U,30,0);arc.visible=true;arc.hit=0;
    const sh=dt=>{act.forEach(a=>a.step(dt,0));S.updateMatrixWorld();/* aquí l'escena no es posa al dia sola: sense això, la meta es quedava on era a la cursa d'abans (o a la sortida) */st.render()},ms=Math.min(6500,2200+far*45)*(fi?1:.65);
    await play(ms,(dt,el)=>{const X=lerp(0,far+2,ease(Math.min(1,el/ms)));C.position.set(X-3,6.2,TW/2+10);C.lookAt(X+1.5,1,-1);act.forEach(a=>{if(!a.q.visible&&a.g.position.x<X+2){a.q.visible=true;A.sfx('hop')}});sh(dt)});
    A.sfx('whoosh');const px=C.position.clone();await play(1500,(dt,el)=>{const k=ease(Math.min(1,el/900)),b=Math.min(1,el/700);C.position.set(lerp(px.x,Tg*U-6,k),lerp(px.y,5.4,k),lerp(px.z,TW/2+9,k));C.lookAt(lerp(px.x+4.5,Tg*U,k),1.6,-1);arc.position.y=b<1?30*(1-b*b):Math.abs(Math.sin((el-700)/130))*Math.max(0,.8-(el-700)/600);if(b>=1&&!arc.hit){arc.hit=1;A.sfx('land')}sh(dt)});
    act.forEach(a=>A.mg(a.p,{g:'msg',msg:`T'has equivocat de ${dec(a.diff)} m${a.diff>MAXM?` (compten ${MAXM})`:''}.${r?` En total, ${dec(a.tot)} m`:''}`}));
    const pill=()=>st.add(`<div class="pill" style="left:50%;top:14px;transform:translateX(-50%);font-size:30px;padding:6px 22px;background:#ffd166">Objectiu: ${Tg} m</div>`),row=a=>`${dec(a.d)} m${dif(a.d-Tg,1)}`;
    /* de prop, el qui s'hi ha acostat més. El cartell de la meta s'amaga perquè no xoqui amb el nom */
    arc.q.visible=false;pill();A.sfx('fanfare');const w=title(st,`<small>${A.esc(ord[0].p.name)} s'hi ha acostat més!</small>`);$('#s3 .ttl3').style.top='17%';
    const c0=C.position.clone();await play(fi?2400:1500,(dt,el)=>{const k=ease(Math.min(1,el/(fi?1300:800))),x=ord[0].g.position.x,gp=Math.max(-16,Math.min(16,Tg*U-x)),X=x+gp/2,lj=Math.abs(gp)*.55;/* prou lluny perquè també es vegi la meta */C.position.set(lerp(c0.x,X+2.5,k),lerp(c0.y,3+lj*.2,k),lerp(c0.z,Math.max(ord[0].z+8.5+lj,TW/2+6),k));C.lookAt(lerp(Tg*U,X,k),2,lerp(-1,ord[0].z,k));sh(dt)});w();
    if(NR>1&&!(fi&&A.podi())){await results(st,ord.map(a=>({p:a.p,txt:row(a)})),fi?2800:3400,dt=>{if(!sh.t)sh.t=pill();sh(dt)},1)}
    if(fi){const L=[...act].sort((a,b)=>a.tot-b.tot);/* la càmera, amb qui guanya en total */{const X=L[0].g.position.x;C.position.set(X+2.5,3,L[0].z+8.5);C.lookAt(X,2,L[0].z)}L[0].pose('win');if(n>1)L[n-1].pose('sad');L.forEach(a=>{a.p.mgLabel=dec(a.tot)+' m';a.p.mgRes=dec(a.tot)+' m'});
      await results(st,onlyOrder(L.map(a=>a.p),p=>p.mgRes+' d\'error'),4000,dt=>{if(!sh.u&&!A.podi())sh.u=st.add(`<div class="pill" style="left:50%;top:14px;transform:translateX(-50%);font-size:30px;padding:6px 22px;background:#ffd166">${NR>1?'Error de les dues curses':'Error'}</div>`);sh(dt)});return L.map(a=>a.p)}}}

/* =============== SALTA AMUNT =============== */
/* PERF: mitja amplada de la zona del mig (part de la plataforma); PUJA: quant més fort se salta per cada salt perfecte seguit, fins a MAXP; COET: segons d'empenta;
   CAU: quant es baixa en caure (50 = 1 m); FUIG: des d'on hi ha plataformes que desapareixen en trepitjar-les, i quantes */
const SALTA={PERF:.22,PUJA:.06,MAXP:5,COET:.6,CAU:400,FUIG:[4000,.3]};
async function salta(list){
  const THREE=T(),secs=40,n=list.length,CW=300,G=1500,JUMP=820,SPR=1400,k=1/34,st=stage({}),{S,C}=st,R1=A.rng(Math.floor(Math.random()*1e9)),pl=[{y:20,x:150,w:120,t:'n'}];
  /* les plataformes bones mai estan a més d'un salt */
  for(let y=20;y<26000;){const h=Math.min(1,y/7000),gap=72+R1()*(40+h*55);y+=gap;const sp=R1(),t=R1()<.12+h*.16?'m':y>SALTA.FUIG[0]&&sp>=.09&&sp<=.955&&R1()<SALTA.FUIG[1]?'f':'n';pl.push({y,x:40+R1()*(CW-80),w:86-h*16,t,spring:t==='n'&&sp<.09,rocket:t==='n'&&sp>.955&&y>600,ph:R1()*6})}
  pl.sort((a,b)=>a.y-b.y);
  const X=x=>(x-CW/2)*k,Y=y=>y*k,geo={},kit=K();
  {const P=kit.Part();P.add(kit.loft([[-.75,.12,.1],[-.5,.45,.35],[-.15,.95,.62],[0,1,.68]],{seg:18,sub:2}),(x,y)=>y>-.2?'#8a5a35':'#74482a');P.add(kit.loft([[-.12,1,.68],[0,1.06,.74],[.1,1,.68],[.12,.5,.3]],{seg:18,sub:2}),'#62bf45');for(let i=0;i<5;i++)P.add(cone(.05,.2,4),'#4fa636',[-.7+i*.33,.18,(i%2)*.3]);P.add(kit.ball(16,8),'#ffd166',[0,.1,.08],{s:[SALTA.PERF*2,.07,.6]});geo.n=P.mesh().geometry}
  {const P=kit.Part(),b=kit.ball(12,9);[[0,.0,0,.6],[-.55,-.05,0,.42],[.55,-.05,0,.45],[.2,.02,.2,.4]].forEach(q=>P.add(b,'#f4fbff',[q[0],q[1]-.15,q[2]],{s:[q[3],q[3]*.5,q[3]*.8]}));P.add(box(1.7,.12,.8),'#58b9ff',[0,.02,0]);P.add(kit.ball(16,8),'#ffd166',[0,.08,.08],{s:[SALTA.PERF*2,.07,.46]});geo.m=P.mesh().geometry}
  /* cristall de l'espai: desapareix quan el trepitges */
  {const P=kit.Part();for(let i=0;i<5;i++)P.add(cone(.3,.75+(i%2)*.3,5),i%2?'#c79bff':'#8f6bff',[-.72+i*.36,-.38-(i%2)*.12,0],{r:[Math.PI,i,0]});P.add(box(2,.16,.95),'#d9c2ff',[0,0,0]);P.add(kit.ball(16,8),'#ffd166',[0,.08,.08],{s:[SALTA.PERF*2,.07,.46]});geo.f=P.mesh().geometry}
  const shroom=()=>{const P=kit.Part();P.add(kit.loft([[0,.16,.16],[.3,.13,.13],[.36,.15,.15]],{seg:10}),'#fff3df');P.add(kit.loft([[.3,.2,.2],[.32,.48,.48],[.5,.42,.42],[.66,.2,.2],[.7,.02,.02]],{seg:18}),'#ff4d5e');[[0,.69,.06],[.28,.53,.22],[-.28,.55,.2],[0,.5,.4]].forEach(q=>P.add(kit.ball(8,6),'#fff',q,{s:[.09,.06,.09]}));return P.mesh()};
  const rocket=()=>{const P=kit.Part();P.add(kit.loft([[0,.16,.16],[.2,.24,.24],[.6,.22,.22],[.9,.1,.1],[1,.01,.01]],{seg:16}),(x,y)=>y>.62?'#ff4d5e':'#f5f7fb');for(let i=0;i<3;i++)P.add(box(.04,.34,.26),'#ff4d5e',[Math.cos(i*2.1)*.26,.12,Math.sin(i*2.1)*.26],{r:[0,-i*2.1+Math.PI/2,0]});P.add(kit.ball(10,8),'#58b9ff',[0,.55,.2],{s:.09});P.add(cone(.13,.35,8),'#ffb400',[0,-.17,0],{r:[Math.PI,0,0]});return P.mesh()};
  const mat=kit.Part().add(box(1,1,1),'#fff').mesh().material;
  pl.forEach(q=>{const m=q.m=new THREE.Mesh(geo[q.t],mat);m.scale.set(q.w*k/2,1,1);m.position.set(X(q.x),Y(q.y),0);if(q.t!=='m'){m.updateMatrix();m.matrixAutoUpdate=false}S.add(m);if(q.spring){q.s=shroom();q.s.position.set(X(q.x),Y(q.y)+.1,0);S.add(q.s)}if(q.rocket){q.r=rocket();q.r.position.set(X(q.x),Y(q.y)+.6,0);S.add(q.r)}});
  const BK=ramp('#5e3f28','#946740','#b98a5b'),leafC=c=>(u,v,w)=>at(c,.4+.3*v+clamp((u*u+v*v+w*w-1)*.6,-.08,.26));
  /* decorat: selva amb un arbre gegant, després núvols i a dalt l'espai */
  {const P=kit.Part(),tr=[];for(let i=0;i<=16;i++)tr.push([Math.sin(i*.7)*1.6,-4+i*4,-9+Math.cos(i*.7)*1.2,i===16?.4:3-i*.11]);P.add(kit.tube(tr,{seg:44,sub:6}),(x,y,z)=>{const e=Math.atan2(z+9,x)*13+Math.sin(y*.55)*2.2+Math.sin(y*1.7+x)*.7,v=Math.sin(e);return at(BK,.5+.38*v-(v<-.75?.25:0)+.1*Math.sin(y*3.1+e))});
    for(let i=1;i<15;i++){const s=i%2?1:-1,y=i*4;P.add(kit.tube([[s*1.5,y,-9,.7],[s*5,y+1.6,-8.5,.4],[s*8,y+1.4,-8,.2]],{seg:8}),'#946640');for(let j=0;j<5;j++)P.add(puffG(j&3),leafC(ramp(...TREE[(i+j)%4])),[s*(5+j*1.2),y+1.4+Math.sin(j*2)*1.1,-8.5+Math.cos(j*3)],{s:[1.9,1.3,1.5]})}
    for(let i=0;i<26;i++)tree(P,-30+i*2.4,-4.2,-14-(i%4)*4,1.5+i%3*.4,i,1);lawn(S,120,60,0,-.4,-24);P.add(box(44,1.2,4),'#7fcf55',[0,-.1,0]);
    /* terra sota l'herba: amb 5 o 6 finestres se'n veu un bon tros, i abans hi havia cel i l'arbre quedava flotant */P.add(box(44,3.4,3.8),(x,y)=>y>0?'#a8744a':'#8a5a35',[0,-2.2,0]);P.add(box(44,34,3.7),(x,y)=>y>0?'#85562f':'#5e3f28',[0,-20,0]);for(let i=0;i<34;i++)P.add(kit.ball(9,6),i%3?'#b98a5b':'#6f4a2c',[-21+i*1.27,-1.9-(i*7%11)*1.05,1.75],{s:[.34+(i%4)*.09,.22+(i%3)*.06,.2]});S.add(P.mesh());
    for(let i=0;i<46;i++)cloud(S,(i%2?1:-1)*rnd(1,10),44+i*1.9,-rnd(5,16),rnd(1,2.3));
    const pt=[];for(let i=0;i<1700;i++)pt.push(rnd(-60,60),rnd(88,800),-rnd(20,50));const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(pt,3));S.add(new THREE.Points(sg,new THREE.PointsMaterial({color:0xffffff,size:.34})));
    const Q=kit.Part();[[-6,140,-14,3.4,'#ff9f6b'],[7,172,-18,4.6,'#7fd1c0'],[-7,212,-16,3,'#c79bff'],[6,250,-14,3.8,'#ffd166'],[-7,320,-17,4.4,'#7fd1c0'],[6,395,-15,3.4,'#ff8fd0'],[-6,470,-14,4,'#ff9f6b'],[7,560,-18,4.8,'#58b9ff'],[-6,660,-15,3.6,'#ffd166']].forEach(([x,y,z,r,c],i)=>{Q.add(kit.ball(28,20),(a,b)=>kit.mix(c,kit.tone(c,-.25),.5+.5*Math.sin(b*9)),[x,y,z],{s:r});if(i%2)Q.add(kit.ring(1.55,.09,40),'#fff0cf',[x,y,z],{s:[r,r,r*.5],r:[1.2,.3,0]})});S.add(Q.mesh())}
  const act=list.map((p,i)=>{const a=actor(S,A.charOf(p),{bare:1});a.g.scale.setScalar(1.15);a.fl=new THREE.Mesh(cone(.32,1.3,10),new THREE.MeshBasicMaterial({color:0xffa02e}));a.fl.rotation.x=Math.PI;a.fl.position.set(0,-.6,0);a.fl.visible=false;a.g.add(a.fl);a.fg=new THREE.Group();S.add(a.fg);a.fx=sparks(a.fg);a.fx.burst(0,-40,0,3); /* fora de la vista: així el material ja està preparat i no fa cap estrebada */return Object.assign(a,{p,x:150,y:40,vy:0,vx:0,inp:0,best:0,cam:0,lp:0,yaw:0,sq:0,br:new Set(),rk:new Set(),boost:0,pf:0,sk:rnd(.45,1)})}),of=new Map(act.map(a=>[a.p,a]));
  act.forEach((a,i)=>{st.add(`<div style="position:absolute;left:${i/n*100}%;top:0;bottom:0;width:${100/n}%;box-sizing:border-box;border:solid #1f2d3d;border-width:0 3px"></div>`);a.pl=st.add(`<div class="pill" style="left:calc(${i/n*100}% + 12px);top:12px;font-size:${n>5?26:34}px">${A.headHTML(a.p,n>5?40:52)}<span class="m">0 m</span></div>`).querySelector('.m');
    a.co=st.add(`<div style="position:absolute;left:${i/n*100}%;width:${100/n}%;top:86px;text-align:center;font:400 ${n>4?34:42}px 'Titols';color:#fff;text-shadow:var(--relleu);transform-origin:50% 0"></div>`)});
  /* salts perfectes seguits: x2, x3... */
  const combo=a=>{a.co.textContent=a.pf>1?'x'+a.pf:a.pf?'Perfecte!':'';if(a.pf)a.co.animate([{transform:'scale(1.5)'},{transform:'scale(1)'}],{duration:220,easing:'ease-out'})};
  const px=(q,t)=>q.t==='m'?q.x+Math.sin(t*1.1+q.ph)*60:q.x,c1=new THREE.Color('#8fd8f7'),c2=new THREE.Color('#4a86e8'),c3=new THREE.Color('#1b1550');
  let tt=0;
  const step=(a,dt)=>{
    if(a.p.bot){/* va cap a la plataforma més alta on pot caure amb aquest salt (després d'un bolet o un coet, una de ben amunt: si no, tornava sempre al mateix bolet) */
      const top=a.vy>0?a.y+a.vy*a.vy/2/G-18:a.y;if(a.boost<=0&&(a.tg==null||a.tl!==a.lp||pl[a.tg].y>top||a.vy>0&&!a.up)){a.tl=a.lp;let b=null;for(let j=0;j<pl.length&&pl[j].y<top;j++)if(!a.br.has(j)&&pl[j].y>top-300)b=j;a.tg=b;a.er=rnd(-1,1)*70*(1.05-a.sk)}a.up=a.vy>0;if(a.tg!=null)a.inp=clamp((px(pl[a.tg],tt)+a.er-a.x)/38,-1,1)*a.sk}
    a.vx+=(a.inp*430-a.vx)*Math.min(1,dt*(Math.abs(a.inp)>.05?11:8));a.x+=a.vx*dt;if(a.x<-12)a.x+=CW+24;if(a.x>CW+12)a.x-=CW+24;
    const py=a.y;if(a.boost>0){a.boost-=dt;a.vy=1250}else a.vy-=G*dt;a.y+=a.vy*dt;a.sq=Math.max(0,a.sq-dt*4.5);
    if(a.vy<0&&a.boost<=0)for(let i=0;i<pl.length;i++){const q=pl[i];if(q.y>py+1)break;if(a.y>q.y||py<q.y||a.br.has(i)||Math.abs(a.x-px(q,tt))>q.w/2+12)continue;
      const nou=i!==a.lp; /* saltar sempre a la mateixa no encadena res */a.y=q.y;a.sq=1;a.lp=i;
      const ok=nou&&Math.abs(a.x-px(q,tt))<q.w*SALTA.PERF;if(ok||a.pf){a.pf=ok?a.pf+1:0;combo(a)}if(ok){A.sfx('tick');a.fx.burst(X(a.x),Y(a.y)+.2,.6,4+Math.min(8,a.pf*2),['#ffd166','#ffffff'],.7)}
      a.vy=q.spring?SPR:JUMP*(1+SALTA.PUJA*Math.min(SALTA.MAXP,a.pf));if(q.t==='f'){a.br.add(i);a.fx.burst(X(q.x),Y(q.y),.4,12,['#c79bff','#8f6bff','#ffffff'],1);A.sfx('swap')}if(q.spring)A.sfx('whoosh');
      if(q.rocket&&!a.rk.has(i)){a.rk.add(i);a.boost=SALTA.COET;A.sfx('whoosh')}break}
    a.best=Math.max(a.best,a.y);a.cam+=(Math.max(a.cam,a.y)-a.cam)*Math.min(1,dt*6);
    if(a.y<a.cam-330){/* es torna unes quantes plataformes més avall, i els cristalls hi tornen a ser */
      let b=0;for(let j=0;j<a.lp&&pl[j].y<=pl[a.lp].y-SALTA.CAU;j++)if(pl[j].t==='n')b=j;a.lp=b;a.br.clear();if(a.pf){a.pf=0;combo(a)}const q=pl[b];a.y=q.y+30;a.x=px(q,tt);a.vy=JUMP*.6;a.cam=a.y;a.tg=null;A.sfx('bad')}};
  /* les posicions es calculen un sol cop per fotograma, i per a cada jugador només es dibuixa el tros de món que veu */
  S.matrixWorldAutoUpdate=false;S.updateMatrixWorld(true);let lead=null,lt=0;
  const draw=dt=>{pl.forEach(q=>{if(q.t==='m')q.m.position.x=X(px(q,tt));if(q.r)q.r.rotation.y=tt*2});
    if((lt-=dt)<0){lt=.3;const t=[...act].sort((a,b)=>b.best-a.best),w=t[0].best>300&&Math.floor(t[0].best/50)>Math.floor((t[1]?t[1].best:0)/50)?t[0]:null;if(w!==lead){lead=w;act.forEach(a=>a.pl.parentElement.style.background=a===w?'#ffd166':'')}}
    act.forEach(a=>{a.g.position.set(X(a.x),Y(a.y),.1);const want=clamp(a.vx/300,-1,1)*1.1;a.yaw+=(want-a.yaw)*Math.min(1,dt*9);a.g.rotation.y=a.yaw;a.g.scale.set(1.15*(1+a.sq*.22),1.15*(1-a.sq*.26),1.15);a.m.spr.air=clamp(.35+a.vy/900,.15,1);a.ph+=dt;a.m.anim(a.ph,0);a.fl.visible=a.boost>0;a.fl.scale.y=.8+Math.random()*.5;a.fx.step(dt);const x=(a===lead?'👑 ':'')+Math.floor(a.best/50)+' m';if(x!==a.tx)a.pl.textContent=a.tx=x});
    S.updateMatrixWorld();
    const asp=st.W/n/st.H,vh=Math.max(14.5,9.4/asp),D=vh/2/Math.tan(C.fov*Math.PI/360);
    act.forEach((a,i)=>{const cy=Y(a.cam)+vh*.1,h=Y(a.cam),hi=clamp((h-85)/45,0,1);act.forEach(b=>b.g.visible=b.fg.visible=b===a);
      pl.forEach((q,j)=>{const v=Math.abs(Y(q.y)-cy)<vh*.62+2;q.m.visible=v&&!a.br.has(j);if(q.s)q.s.visible=v;if(q.r)q.r.visible=v&&!a.rk.has(j)});
      C.position.set(0,cy+1.2,D);C.lookAt(0,cy,0);st.sky.copy(c1).lerp(c2,clamp((h-35)/55,0,1)).lerp(c3,hi);st.dome.material.uniforms.b.value=lerp(.38,.03,Math.max(hi,clamp((h-50)/45,0,.6)));st.view(i/n,0,1/n,1)})};
  A.mgAll(list,{g:'sides',title:'Salta amunt!'});A.listen((p,d)=>{if(d.a==='mv'&&Array.isArray(d.v)&&of.has(p))of.get(p).inp=clamp(+d.v[0]||0,-1,1)});
  await count(st,draw);const clk=clock(st);$('#s3 .clk').style.cssText='right:50%;top:auto;bottom:16px;transform:translateX(50%)';let l10=11; /* a baix: a dalt tapava un nom */
  await play(secs*1000,(dt,el)=>{let r=dt;while(r>0){const q=Math.min(.012,r);r-=q;tt+=q;act.forEach(a=>step(a,q))}const s=Math.ceil(secs-el/1000);clk(s);if(s<l10&&s>0){l10=s;$('#s3 .clk').classList.add('hot');if(s>5)A.sfx('tick');if(s===10){const o=title(st,'<small>Últims 10 segons!</small>');$('#s3 .ttl3').style.top='24%';setTimeout(o,1500)}}draw(dt)});act.forEach(a=>a.co.remove());
  A.stop();A.mgAll(list,{g:'msg',msg:'Temps! Mira la tele'});const ord=[...act].sort((a,b)=>b.best-a.best);ord[0].pose('win');ord.forEach(a=>{const m=Math.floor(a.best/50);a.p.mgLabel=a.p.mgRes=m+' m';if(m>0)a.p.mgRec={v:m}});
  await results(st,onlyOrder(ord.map(a=>a.p)),3600,dt=>{draw(dt)});return ord.map(a=>a.p)}

/* =============== TRILERO =============== */
/* Dificultat de cada ronda amb N gots. m: cops que es mou cada bola (el mateix per a totes, siguin 3 o 6 gots); d: segons per canvi; two: quantes vegades es mouen dues parelles alhora (0 mai, 1 sempre); e: enganys; bot: quants bots l'encerten.
   Una última de 30 moviments a .18 s era impossible (en Jan ho va provar): la d'ara és el màxim. La fàcil és la mitjana d'abans, i la mitjana queda entremig. Si surt massa fàcil o difícil, toca m i d */
const TRI=(r,N)=>({m:[10,13,16][r],d:[.32,.29,.26][r],two:N>3?[0,.5,1][r]:0,e:[1,1,2][r],bot:[.6,.4,.2][r]});
async function trilero(list){
  const THREE=T(),n=list.length,N=Math.max(3,n),SP=2.5,TX=(N*SP+2.4)/2,st=stage({shadow:16,fog:[60,160],sky:'#a6dcf5',fov:34}),{S,C}=st,kit=K();
  /* parada de fira: taula amb tapet, tendal de ratlles i banderoles */
  const PL0=ramp('#c48a4c','#dca563','#edc084'),PL1=ramp('#87502b','#a5673a','#bd7d4a');
  {const tx=canvasTex(512,512,(g,w)=>{g.fillStyle='#1c9468';g.fillRect(0,0,w,w);for(let i=0;i<9000;i++){g.fillStyle=i%2?'rgba(170,255,210,.09)':'rgba(0,45,30,.13)';g.fillRect(Math.random()*w,Math.random()*w,rnd(1,5),1.5)}});tx.wrapS=tx.wrapT=THREE.RepeatWrapping;tx.repeat.set(TX/2.5,1.2);const m=new THREE.Mesh(new THREE.PlaneGeometry(TX*2-.12,5.8),new THREE.MeshStandardMaterial({map:tx,roughness:1}));m.rotation.x=-Math.PI/2;m.position.y=.066;m.receiveShadow=true;S.add(m)}
  {const P=kit.Part();P.add(box(TX*2+.5,.5,6.4),'#7a4a28',[0,-.28,0]);P.add(box(TX*2,.12,5.9),'#1f8f66',[0,0,0]);for(const s of[-1,1])P.add(box(.12,.2,5.9),'#ffd166',[s*TX,.02,0]);for(const s of[-1,1])P.add(box(TX*2,.2,.12),'#ffd166',[0,.02,s*2.95]);{const m=Math.round(TX*2/1.1),w=(TX*2-.3)/m;P.add(box(TX*2-.4,4,5.2),'#6b3f20',[0,-2.5,0]);for(let i=0;i<m;i++)P.add(new THREE.BoxGeometry(w-.05,4,.16,2,10,1),(x,y)=>at(PL1,.45+.2*Math.sin(i*1.9)+.13*Math.sin(y*3+i*2+Math.sin(x*9)*1.4)),[-TX+.15+(i+.5)*w,-2.5,2.66])}
    for(let i=0;i<Math.ceil(TX*2);i++)P.add(box(1,.12,3.4),i%2?'#fff3d8':'#ff5a5f',[-TX+i+.5,7.4,-4.6],{r:[.35,0,0]});for(const s of[-1,1])P.add(cyl(.16,.16,12,10),'#fff3d8',[s*(TX+.3),1.5,-4]);P.add(box(TX*2+6,14,.2),'#8f5d30',[0,1,-6.75]);{const m=Math.round((TX*2+6)/1.15),w=(TX*2+6)/m;for(let i=0;i<m;i++)P.add(new THREE.BoxGeometry(w-.05,14,.3,2,26,1),(x,y)=>at(PL0,.45+.22*Math.sin(i*2.7)+.13*Math.sin(y*1.7+i*3+Math.sin(x*9+i)*1.4)),[-TX-3+(i+.5)*w,1,-6.6])}
    for(let i=0;i<Math.ceil(TX*1.6);i++)P.add(cone(.42,.8,3),['#ff5a5f','#ffd166','#2ec4b6','#7b61ff','#ff8fd0'][i%5],[-TX+i*1.25+.6,6+Math.sin(i*1.3)*.16,-3.4],{r:[Math.PI,0,0],s:[1,1,.2]});S.add(P.mesh())}
  const cupG=(()=>{const P=kit.Part();P.add(kit.loft([[0,1.02,1.02],[.1,1.06,1.06],[.21,1.01,1.01],[.23,1,1],[.74,.91,.91],[.76,.905,.905],[1.14,.84,.84],[1.16,.835,.835],[1.7,.74,.74],[1.95,.7,.7],[2.05,.5,.5],[2.06,.1,.1]],{seg:36,sub:4}),(x,y)=>y<.22||(y>.75&&y<1.15)?'#ffd166':'#d92f45');P.add(kit.ball(14,10),'#ffd166',[0,2.12,0],{s:.2});return P.mesh().geometry})(),mat=kit.Part().add(box(1,1,1),'#fff').mesh().material;
  const sx=i=>(i-(N-1)/2)*SP;
  const ballOf=p=>{const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d'),t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;g.fillStyle=p.color||'#3a86ff';g.fillRect(0,0,512,256);g.fillStyle='rgba(255,255,255,.28)';g.fillRect(0,22,512,14);g.fillRect(0,220,512,14);const ch=A.charOf(p);if(ch){const i=new Image();i.onload=()=>{g.fillStyle='#fff';g.beginPath();g.arc(128,128,74,0,7);g.fill();g.drawImage(i,58,58,140,140);t.needsUpdate=true};i.src=ch.round}const m=new THREE.Mesh(new THREE.SphereGeometry(.68,32,24),new THREE.MeshStandardMaterial({map:t,roughness:.35}));m.castShadow=true;return m};
  const balls=list.map(p=>{const m=ballOf(p);S.add(m);return m});
  const cups=Array.from({length:N},(_,i)=>{const m=new THREE.Mesh(cupG,mat);m.castShadow=m.receiveShadow=true;m.position.set(sx(i),6,0);S.add(m);return{m,slot:i,ball:-1}});
  const nums=Array.from({length:N},(_,i)=>{const q=tag(String(i+1),{bg:'#ffd166',h:.85});q.position.set(sx(i),.2,2.3);S.add(q);q.visible=false;return q});
  /* mans amb guant blanc, sense braços: tapaven els gots */
  const hand=s=>{const g=new THREE.Group(),P=kit.Part(),b=kit.ball(16,12);P.add(b,'#ffffff',[0,.28,0],{s:[.6,.34,.62]});for(let i=0;i<4;i++)P.add(kit.tube([[-.42+i*.28,.3,.35,.17],[-.46+i*.3,.12,.82,.16],[-.44+i*.29,-.28,.98,.13]],{seg:9}),'#ffffff');P.add(kit.tube([[s*.45,.28,.1,.18],[s*.82,.06,.3,.16],[s*.86,-.25,.45,.12]],{seg:9}),'#ffffff');P.add(kit.loft([[0,.42,.42],[.3,.5,.5],[.5,.44,.44]],{seg:18}),'#ffd166',[0,.35,-.5],{r:[-1.2,0,0]});g.add(P.mesh());g.position.set(s*(TX+2),4.5,-1);S.add(g);return g};
  const H=[hand(-1),hand(1)],home=[[-(TX*.55+1),4.2,-2],[TX*.55+1,4.2,-2]],pts=new Map(list.map(p=>[p,0]));
  const D=(TX+1.2)/Math.tan(C.fov*Math.PI/360)/st.C.aspect;C.position.set(0,5.4+D*.3,Math.max(11,D*.84)+1.5);C.lookAt(0,.75,0);
  const draw=dt=>{cups.forEach(c=>{if(c.ball>=0&&!c.open){const b=balls[c.ball];b.position.x=c.m.position.x;b.position.z=c.m.position.z}});st.render()};
  const toHome=(dt)=>H.forEach((h,i)=>h.position.lerp(new THREE.Vector3(...home[i]),Math.min(1,dt*6)));
  /* marcador: punts de cadascú i qui ja ha respost */
  st.add(`<div class="scb">${list.map((p,i)=>`<div class="pill" id="tb${i}" style="font-size:26px">${A.headHTML(p,54)}<span></span></div>`).join('')}</div>`);
  const hud=ans=>list.forEach((p,i)=>{const e=$('#tb'+i);if(e){e.lastElementChild.textContent=pts.get(p)+(ans&&ans.has(p)?' ✔':'');e.style.background=ans&&ans.has(p)?'#a5ec8f':''}});hud();
  for(let r=0;r<(MG3D.q<1?1:3);r++){ /* a la prova en petit, una sola ronda */
    /* cada bola comença on ha acabat la ronda anterior; només la primera és a l'atzar */const pos=r?list.map((_,i)=>cups.find(c=>c.ball===i).slot):A.shuffle(cups.map((_,i)=>i)).slice(0,n);cups.forEach((c,i)=>{c.slot=i;c.ball=pos.indexOf(i);c.open=0;c.m.position.set(sx(i),6.4,0);c.m.rotation.set(0,0,0)});balls.forEach((b,i)=>{b.position.set(sx(pos[i]),.74,0);b.rotation.set(0,0,0)});nums.forEach(q=>q.visible=false);
    A.mgAll(list,{g:'msg',msg:'Segueix la teva bola a la tele!'});const off=title(st,`<small>Ronda ${r+1} · ${['Fàcil','Mitjana','Difícil'][r]} · ${r?r+1+' punts':'1 punt'}</small>`);$('#s3 .ttl3').style.top='16%';
    await play(2400,(dt,el)=>{toHome(dt);balls.forEach((b,i)=>{b.position.y=.74+Math.abs(Math.sin(el/190+i))*.35;b.rotation.y=Math.sin(el/400+i)*.35});draw(dt)});off();
    /* tapa-les d'una en una */
    for(let i=0;i<N;i++){A.sfx('hop');await play(170,(dt,el)=>{const q=ease(Math.min(1,el/160));cups[i].m.position.y=lerp(6.4,0,q);H[i<N/2?0:1].position.lerp(new THREE.Vector3(cups[i].m.position.x,cups[i].m.position.y+2.1,0),.35);balls.forEach(b=>{b.position.y=.74;b.rotation.set(0,0,0)});draw(dt)});cups[i].m.position.y=0}
    await play(350,dt=>draw(dt));
    const{m,d:dur,e,two:p2,bot}=TRI(r,N),mv=new Map(cups.map(c=>[c,0])),tot=m*N;let last=[],done=0,nE=e;const left=()=>Math.ceil((tot-done)/(2+2*p2)),key=(a,b)=>Math.min(a.slot,b.slot)+'-'+Math.max(a.slot,b.slot);
    while(done<tot){
      /* es mouen els gots que s'han mogut menys: totes les boles costen igual de seguir */
      const two=Math.random()<p2;let prs;for(let k=0;k<12;k++){const by=cups.map(c=>[c,mv.get(c)+Math.random()*2.2]).sort((x,y)=>x[1]-y[1]).slice(0,two?4:2).map(x=>x[0]),o=A.shuffle(by);prs=two?[[o[0],o[1]],[o[2],o[3]]]:[o];if(k>5&&!two)prs=[A.shuffle(cups).slice(0,2)];if(!prs.some(([a,b])=>last.includes(key(a,b))))break}
      last=prs.map(([a,b])=>key(a,b));
      /* engany: les mans ajunten dos gots i els tornen on eren */
      const fake=nE>0&&done>tot*.15&&left()>1&&Math.random()<nE/Math.max(nE,left()-1);if(fake)nE--;
      A.sfx('swap');const from=prs.map(([a,b])=>[a.m.position.x,b.m.position.x]),z=prs.map(([a,b])=>.75+Math.abs(a.slot-b.slot)*.28),ms=dur*1000*(fake?1.25:1);
      await play(ms,(dt,el)=>{const t=Math.min(1,el/(ms-12));prs.forEach(([a,b],i)=>{const u=fake&&!i?.4*Math.sin(t*Math.PI):ease(t),sn=Math.sin(u*Math.PI);a.m.position.x=lerp(from[i][0],from[i][1],u);b.m.position.x=lerp(from[i][1],from[i][0],u);a.m.position.z=sn*z[i];b.m.position.z=-sn*z[i]});
        prs.forEach(([a,b])=>{[a,b].forEach((c,i)=>H[i].position.lerp(new THREE.Vector3(c.m.position.x,2.1,c.m.position.z),Math.min(1,dt*26)))});draw(dt)});
      prs.forEach(([a,b],i)=>{if(fake&&!i){a.m.position.set(from[i][0],0,0);b.m.position.set(from[i][1],0,0);return}
        a.m.position.set(from[i][1],0,0);b.m.position.set(from[i][0],0,0);const k=a.slot;a.slot=b.slot;b.slot=k;for(const c of[a,b])mv.set(c,mv.get(c)+1);done+=2})}
    /* on és la teva? */
    nums.forEach(q=>q.visible=true);const ans=new Map(),by=p=>cups.find(c=>c.ball===list.indexOf(p)),tl=title(st,`<small>On és la teva bola?</small>`);$('#s3 .ttl3').style.top='16%';
    const k0=int(1,1e9);list.forEach(p=>A.mg(p,{g:'gots',N,secs:12,k:k0}));
    /* es pot canviar mentre quedi temps i falti algú: val l'última */
    const put=(p,i)=>{if(!(i>=0&&i<N))return;if(!ans.has(p))A.sfx('ready');ans.set(p,i);hud(ans)};
    A.listen((p,d)=>{if(d.a==='got'&&pts.has(p)&&Array.isArray(d.v)&&d.v[1]===k0)put(p,Math.floor(+d.v[0]))});
    list.filter(p=>p.bot).forEach(p=>setTimeout(()=>{const s=by(p).slot;put(p,Math.random()<bot?s:(s+int(1,N-1))%N)},rnd(900,3200)));
    const clk=clock(st);await play(12000,(dt,el)=>{toHome(dt);clk(12-el/1000);draw(dt);return ans.size<n});A.stop();clk.fora();tl();hud();list.forEach(p=>A.mg(p,{g:'msg',msg:ans.has(p)?'Has triat el '+(ans.get(p)+1)+'. Mira la tele':'Temps! Mira la tele'}));await play(500,dt=>draw(dt));
    /* destapa: cada cara sobre el got que ha triat */
    /* si uns quants trien el mateix got, les cares van de costat, tres per fila, sense tapar-se */
    const mk=[];for(let s=0;s<N;s++){const w=list.filter(p=>ans.get(p)===s),k=w.length;w.forEach((p,i)=>{const row=Math.floor(i/3),inR=Math.min(3,k-row*3),f=face(p,k>1?.72:.95);f.position.set(sx(s)*(1-1.6/C.position.z)+(i%3-(inR-1)/2)*.8,3.1,1.6);S.add(f);mk.push({s,f,p,row,k})})}
    await play(900,dt=>draw(dt));A.sfx('whoosh');cups.forEach(c=>c.open=1);await play(800,(dt,el)=>{const u=ease(Math.min(1,el/600));cups.forEach(c=>{c.m.position.y=u*3.4;c.m.position.z=-u*1.6;c.m.rotation.x=-u*.5});mk.forEach(m=>m.f.position.y=lerp(3.1,2.3,u)+m.row*1.2);draw(dt)});
    const ok=list.filter(p=>ans.get(p)===by(p).slot);/* la ronda 1 val 1 punt, la 2 en val 2 i la 3, 3 (ho vol en Jan) */ok.forEach(p=>pts.set(p,pts.get(p)+r+1));mk.forEach(m=>{const g=tag(ok.includes(m.p)?'✔ +'+(r+1):'✖',{bg:ok.includes(m.p)?'#6fd34e':'#ff5a5f',col:'#fff',h:m.k>1?.36:.55});g.position.copy(m.f.position);g.position.y+=m.k>1?.54:.8;S.add(g);m.g=g});hud();A.sfx(ok.length?'good':'bad');
    list.forEach(p=>A.mg(p,{g:'msg',msg:ok.includes(p)?'L\'has trobada! +'+(r?r+1+' punts':'1 punt'):'Ui! La teva era al '+(by(p).slot+1)}));
    await play(2900,(dt,el)=>{ok.forEach(p=>{const b=balls[list.indexOf(p)];b.position.y=.74+Math.abs(Math.sin(el/170))*.6});draw(dt)});mk.forEach(m=>{S.remove(m.f);S.remove(m.g)});balls.forEach(b=>b.position.y=.74)}
  const ord=[...list].sort((a,b)=>pts.get(b)-pts.get(a));ord.forEach(p=>p.mgLabel=pts.get(p)+(pts.get(p)===1?' punt':' punts'));
  await results(st,ord.map(p=>({p,txt:p.mgLabel})),3400,draw);return ord}

/* =============== LA FOTO DEL DRAC =============== */
function dragon(){const THREE=T(),kit=K(),g=new THREE.Group(),P=kit.Part(),C1='#2fae8f',C2='#f6d98a',C3='#1d7d68';
  P.add(kit.tube([[-5.2,.5,0,.05],[-4,.1,0,.22],[-2.6,.3,0,.5],[-1,.1,0,.95],[.6,0,0,1.1],[1.8,.4,0,.72],[2.7,1.1,0,.5],[3.3,1.5,0,.5]],{seg:18,sub:6}),(x,y,z)=>y<-.35?C2:Math.sin(x*5)>.75?C3:C1);
  P.add(kit.ball(20,16),C1,[3.75,1.65,0],{s:[.78,.62,.62]});P.add(kit.ball(18,12),kit.tone(C1,.12),[4.5,1.45,0],{s:[.62,.36,.44]});P.add(kit.ball(14,8),C2,[4.4,1.15,0],{s:[.55,.2,.38]});
  for(const s of[-1,1]){P.add(kit.ball(12,10),'#fff',[4,1.95,s*.42],{s:.2});P.add(kit.ball(10,8),'#1f2d3d',[4.12,1.98,s*.52],{s:.11});P.add(kit.ball(8,6),'#12332c',[4.98,1.6,s*.2],{s:.07});P.add(kit.tube([[3.5,2.1,s*.3,.15],[3.1,2.65,s*.45,.1],[2.5,2.8,s*.5,.02]],{seg:8}),C2);P.add(cone(.07,.25,5),'#fff',[4.9,1.15,s*.22],{r:[Math.PI,0,0]});P.add(kit.tube([[.9,-.6,s*.6,.34],[1.2,-1.2,s*.75,.22],[1.7,-1.35,s*.75,.16]],{seg:8}),C1);P.add(kit.tube([[-1.2,-.4,s*.6,.4],[-1.5,-1.1,s*.75,.25],[-1,-1.4,s*.75,.18]],{seg:8}),C1)}
  for(let i=0;i<11;i++)P.add(cone(.22-Math.abs(i-5)*.015,.5,4),'#ff7a45',[-3.8+i*.62,[.5,.6,.78,.95,1.05,1.12,1.18,1.2,1.25,1.5,1.95][i]+.0,0],{s:[1,1,.4]});P.add(cone(.34,.6,4),'#ff7a45',[-5.4,.55,0],{r:[0,0,1.6],s:[1,1,.35]});g.add(P.mesh());
  g.w=[-1,1].map(s=>{const W=kit.Part(),sh=new THREE.Shape();sh.moveTo(0,0);sh.lineTo(1.2,3.9);sh.quadraticCurveTo(.1,3.3,-.6,3.6);sh.quadraticCurveTo(-.7,2.5,-1.6,2.5);sh.quadraticCurveTo(-1.3,1.4,-2,.9);sh.quadraticCurveTo(-1,.5,-1.2,0);const e=new THREE.ExtrudeGeometry(sh,{depth:.06,bevelEnabled:false,curveSegments:6});W.add(e,'#ff9d5c',[0,0,0],{flat:1});W.add(kit.tube([[0,0,.03,.16],[1.2,3.9,.03,.06]],{seg:7}),C3);[[-.6,3.6],[-1.6,2.5],[-2,.9]].forEach(q=>W.add(kit.tube([[0,.1,.03,.1],[q[0],q[1],.03,.04]],{seg:6}),C3));const m=W.mesh(),h=new THREE.Group();h.add(m);h.position.set(.7,.75,s*.45);h.rotation.x=s*.8;g.add(h);h.s=s;return h});return g}
/* l'únic engany de la foto (en Jan el vol així): l'ogre, supercontent, volant dalt d'un núvol Kinton */
function dogre(){const kit=K(),g=new(T().Group)(),P=kit.Part(),Y=(x,y)=>y>.1?'#ffe27a':y>-.35?'#ffc93c':'#f0a92e';
  for(const[x,y,z,r]of[[0,-.1,0,1.2],[1.3,-.05,.1,1.05],[-1.25,-.05,0,1.05],[.75,.05,.85,.8],[-.75,.02,.85,.85],[1.9,.3,.2,.7],[-1.8,.35,.1,.72],[0,-.35,.95,.8],[2.45,-.1,0,.6],[-2.6,.05,0,.7],[-3.35,.2,0,.46],[-3.9,.35,0,.3],[-4.3,.48,0,.17]])P.add(kit.ball(18,12),Y,[x,y,z],{s:[r,r*.74,r*.9]});
  g.add(P.mesh());const o=Fig.ogre();o.g.scale.setScalar(.15);o.club.visible=false;o.brows.forEach((b,i)=>{b.rotation.z=(i?-1:1)*.3;b.position.y+=.55});
  /* cara de felicitat: ulls ^ ^, galtes vermelles i un somriure d'orella a orella */
  const F=kit.Part(),arc=(w,y0,y1,z0,z1,r,sg)=>kit.tube(Array.from({length:13},(_,i)=>{const u=i/6-1,q=1-u*u;return[u*w,y0+(y1-y0)*q,z0+(z1-z0)*q,.06+r*Math.pow(q,.6)]}),{seg:10,flat:sg||1});
  for(const k of[-1,1]){F.add(kit.ball(16,12),kit.tone('#86b84a',.04),[k*1.65,.85,3.12],{s:[1.06,1.02,.94]});F.add(kit.tube([[k*1.65-.75,.55,3.95,.1],[k*1.65,1.4,4.12,.24],[k*1.65+.75,.55,3.95,.1]],{seg:8}),'#1c120c',[0,0,0],{flat:1});F.add(kit.ball(12,10),'#f08a7a',[k*2.95,-.35,2.75],{s:[.72,.5,.4]})}
  F.add(arc(3,-.75,-2.75,2.9,4.15,1.05),'#5a1420',[0,0,0],{flat:1});F.add(arc(2.7,-.75,-2.05,3.3,4.85,.42),'#fff8e8',[0,0,0],{flat:1});F.add(kit.ball(14,10),'#e8606a',[0,-3.2,4.55],{s:[.95,.42,.6],flat:1});
  o.head.add(F.mesh());g.add(o.g);g.o=o;g.visible=false;return g}
async function drac(list){
  const THREE=T(),n=list.length,st=stage({shadow:30,fog:[50,190],sky:'#bfe6f7',fov:40,sun:[-20,30,24]}),{S,C}=st,kit=K();
  /* vall tranquil·la: llac, caseta, muntanyes nevades */
  {const P=kit.Part();lawn(S,260,120,0,-.2,-40);for(let i=0;i<9;i++){const x=-72+i*18+rnd(-4,4),h=rnd(24,40);mountain(P,x,-3,-82-(i%2)*14,17,h,i)}
    for(let i=0;i<16;i++)P.add(kit.ball(22,12),hillC(i),[-70+i*9.5,-3,-40-(i%3)*8],{s:[13,rnd(6,11),9]});for(let i=0;i<54;i++){const x=rnd(-44,44),z=-rnd(20,36);(i%2?pine:tree)(P,x,0,z,rnd(1,1.8),i)}for(const s of[-1,1])for(let i=0;i<5;i++)tree(P,s*rnd(13,20),-.1,rnd(-10,3),rnd(1,1.5),i);
    P.add(kit.loft([[-.3,17,8],[-.16,16.6,7.7],[-.1,15.8,7.2]],{seg:60,mod:a=>1+.06*Math.sin(a*3)+.03*Math.sin(a*7)}),'#f0dca8',[0,0,-9]);
    P.add(box(4.4,3,3.4),'#fff1d6',[-11,1.4,-18]);P.add(cone(3.9,2.4,4),'#e0574f',[-11,4,-18],{r:[0,Math.PI/4,0],s:[1,1,.85]});P.add(box(.9,1.7,.1),'#7a4a28',[-11,.8,-16.25]);for(const s of[-1.4,1.4])P.add(box(.8,.8,.1),'#8fd3f5',[-11+s,1.7,-16.25]);P.add(box(.6,1.6,.6),'#b9694a',[-9.8,4.4,-18.5]);
    P.add(box(1.5,.16,7),'#a5713f',[7,.35,-2]);for(let i=0;i<4;i++)for(const s of[-.65,.65])P.add(cyl(.1,.1,1,6),'#7a4a28',[7+s,.1,1-i*2.1]);
    for(let i=0;i<90;i++){const x=rnd(-20,20),z=rnd(1.5,9);P.add(cone(.09,.5,4),'#5fae3e',[x,.1,z],{r:[rnd(-.3,.3),0,rnd(-.3,.3)]});if(i%3===0)P.add(kit.ball(7,5),pick(['#ff6b8a','#ffd166','#fff','#c77dff']),[x+.2,.3,z],{s:.12})}S.add(P.mesh())}
  const wv=waves();wv.repeat.set(4,5);const lake=new THREE.Mesh(new THREE.PlaneGeometry(40,18,60,24),new THREE.MeshStandardMaterial({normalMap:wv,normalScale:new THREE.Vector2(.16,.16),roughness:.2,map:canvasTex(256,128,(g,w,h)=>{g.save();g.scale(1,.5);const q=g.createRadialGradient(128,128,20,128,128,104);q.addColorStop(0,'#2f8fcb');q.addColorStop(.6,'#45aedd');q.addColorStop(.88,'#79d3e6');q.addColorStop(1,'#c4f0ee');g.fillStyle=q;g.fillRect(0,0,256,256);g.restore()})}));lake.geometry.rotateX(-Math.PI/2);{const a=lake.geometry.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i),z=a.getZ(i),q=Math.hypot(x/15.4,z/6.9);if(q>1){a.setX(i,x/q);a.setZ(i,z/q)}}}lake.position.set(0,.0,-9);lake.receiveShadow=true;S.add(lake);
  const cl=[0,1,2,3,4].map(i=>cloud(S,-34+i*17,15+(i%2)*4,-50,2.2+i%3*.6));
  const duck=()=>{const P=kit.Part();P.add(kit.ball(14,10),'#fff3d0',[0,.25,0],{s:[.6,.36,.4]});P.add(kit.ball(12,10),'#2e8b57',[.5,.75,0],{s:.27});P.add(cone(.1,.3,6),'#ff9f1c',[.82,.72,0],{r:[0,0,-Math.PI/2]});P.add(cone(.16,.4,5),'#fff3d0',[-.65,.42,0],{r:[0,0,1]});P.add(kit.ball(6,5),'#1f2d3d',[.64,.83,.2],{s:.05});return P.mesh()},ducks=[0,1,2].map(i=>{const d=duck();d.position.set(-5+i*2,0,-5.5-i*.8);S.add(d);return d});
  const bird=new THREE.Group();{const P=kit.Part();P.add(kit.ball(10,8),'#f7f7f7',[0,0,0],{s:[.5,.2,.2]});P.add(cone(.07,.3,5),'#ff9f1c',[.6,0,0],{r:[0,0,-Math.PI/2]});P.add(box(.3,.05,1.8),'#dfe7ee',[0,.08,0]);bird.add(P.mesh());bird.visible=false;S.add(bird)}
  const dr=dragon();dr.visible=false;S.add(dr);C.position.set(0,4.2,17);C.lookAt(0,5,0);let tt=0;
  const calm=dt=>{tt+=dt;wv.offset.set(tt*.02,tt*.03);ducks.forEach((d,i)=>{const a=tt*.12+i*.7;d.position.x=Math.cos(a)*6;d.position.z=-9+Math.sin(a)*3.4;d.position.y=Math.sin(tt*1.6+i)*.04;d.rotation.y=Math.atan2(-3.4*Math.cos(a),-6*Math.sin(a))/* de cara cap on neda, en fila i sense tocar-se */});cl.forEach((c,i)=>{c.position.x+=dt*.25});const a=lake.geometry.attributes.position;for(let i=0;i<a.count;i++)a.setY(i,Math.sin(a.getX(i)*1.1+tt)*.04+Math.cos(a.getZ(i)*1.6+tt*.8)*.04);a.needsUpdate=true;lake.geometry.computeVertexNormals()};
  /* tres fotos: tc són els segons que triga el drac a arribar al centre. La tercera (.28) ja és el límit dels reflexos */
  const RO=[{tc:.95,dy:[-.6,1],h:'passa a poc a poc'},{tc:.5,dy:null,h:'passa més de pressa. Compte amb els enganys!'},{tc:.28,dy:[-.8,1.2],h:'passa com un llamp!'}],NR=MG3D.q<1?1:3;
  const hw=Math.tan(C.fov*Math.PI/360)*15*C.aspect,L=hw+5.2,ogre=dogre(),tot=new Map(list.map(p=>[p,0])),OBJ={ogre,blanc:bird};S.add(ogre);{const l=[dr,ogre,bird];l.forEach(o=>o.visible=true);R.compile(S,C);l.forEach(o=>o.visible=false)} /* preparats abans: si no, la primera vegada que surten fan una batzegada */
  const DEC={blanc:{len:2.4,put:(s,d)=>{bird.position.set(lerp(-14,14,s/2.4),8+Math.sin(s*9)*.3,0);bird.rotation.x=Math.sin(s*16)*.35}},
    /* surt de darrere les muntanyes, ve volant fins al mig, saluda i marxa disparat per un costat */
    ogre:{len:3.1,put:(s,d)=>{const D=d.dir,V=(x,y,z)=>new THREE.Vector3(x,y,z),Y=d.y-1.7,o=ogre.o,w=Math.sin(s*15)*.3,IN=2,c=d.c||(d.c=new THREE.CatmullRomCurve3([V(-D*20,8,-112),V(-D*19,41,-100),V(-D*8,29,-66),V(-D*13,15,-34),V(-D*7,Y+2.5,-13),V(0,Y,1)])),
        k=Math.min(1,s/IN),out=Math.max(0,s-IN-.5)/.6,p=c.getPointAt(k*(1.25-.25*k)),t=c.getTangentAt(k*(1.25-.25*k)),e=ease(clamp((s-IN+.35)/.5,0,1));
      ogre.position.set(p.x+D*(Math.max(0,s-IN)*.8+out*out*(hw+8)),p.y+Math.sin(s*7)*.2,p.z);const y=Math.atan2(-t.z,t.x),y1=D>0?0:Math.PI,a=y+Math.atan2(Math.sin(y1-y),Math.cos(y1-y))*e;ogre.rotation.y=a;ogre.rotation.z=out?-.14:0;
      o.g.position.set(0,.55+Math.abs(Math.sin(s*9))*.3,.1);o.g.rotation.y=D*.45*e-a;o.head.rotation.z=Math.sin(s*9)*.14;
      /* braços enlaire, saludant */
      o.arms.forEach((m,i)=>{const k=i?1:-1;m.rotation.set(0,0,k*(2.45+w*k));o.el[i].rotation.set(0,0,k*(.35+w*k))})},msg:'Has fotografiat l\'ogre!'}};
  const mini=document.createElement('canvas');mini.width=320;mini.height=Math.round(320/C.aspect);
  /* la foto per al mòbil ha de ser petita: els missatges de més de 15.000 lletres van pel camí lent */
  const petita=()=>{mini.getContext('2d').drawImage(R.domElement,0,0,mini.width,mini.height);let u='';for(const q of[.7,.5,.35,.2]){u=mini.toDataURL('image/jpeg',q);if(u.length<13000)return u}return''};
  for(let r=0;r<NR;r++){const{tc,dy,h}=RO[r],v=L/tc,dir=pick([-1,1]),y0=5+(dy?rnd(...dy):pick([rnd(-1.8,-1.2),rnd(1.6,2.2)]));
    /* els enganys, només a la segona foto (en Jan no en vol cap a l'última), abans del drac i amb temps perquè se'n vagin */
    const ks=r===0?(Math.random()<.6?['blanc']:[]):r===1?(Math.random()<.85?['ogre']:[]):[];
    let at0=rnd(1,2.2);const dec=ks.map(k=>{const d={k,at:at0,dir:pick([-1,1]),x:rnd(-3,3),y:rnd(4.6,6.6)};at0+=DEC[k].len+rnd(.5,1.8);return d}),go=at0+(r===2?rnd(1.5,7):rnd(.6,3.5));
    const snap=new Map(),bots=new Map();let T0=null,t0=null,open=false;
    list.forEach(p=>{if(!p.bot)return;const d=dec.find(d=>d.k!=='blanc'&&Math.random()<.16);if(d)bots.set(p,d.at*1000+rnd(1500,2500))});
    const drake=t=>{const x=-L+v*t;dr.visible=t>=0&&x<L+6;dr.position.set(x*dir,y0+Math.sin(t*3)*.4,2);dr.rotation.y=dir>0?0:Math.PI;dr.rotation.z=.06;dr.w.forEach(w=>w.rotation.x=w.s*(.75+Math.sin(t*26)*.55));return x},
      /* tota l'escena a l'instant ms: així a la foto hi surt el que hi havia de debò, encara que sigui un engany */
      scene=ms=>{let on=null;for(const k in OBJ)OBJ[k].visible=false;dec.forEach(d=>{const s=(ms-T0)/1000-d.at;if(s<0||s>DEC[d.k].len)return;on=d;if(OBJ[d.k])OBJ[d.k].visible=true;DEC[d.k].put(s,d)});return{on,x:t0==null?(dr.visible=false,-99):drake((ms-t0)/1000)}};
    const shoot=(p,at)=>{if(!open||snap.has(p))return;snap.set(p,at);A.sfx('foto');const f=st.add('<div class="flash"></div>');setTimeout(()=>f.remove(),400)};
    A.listen((p,d)=>{if(d.a==='ping')A.mg(p,{g:'pong',v:d.v});if(d.a==='snap'&&tot.has(p)&&Array.isArray(d.v)&&d.v[1]===r)shoot(p,Math.max(T0||0,performance.now()-clamp(+d.v[0]||0,0,400)))});
    dr.visible=false;A.mgAll(list,{g:'msg',msg:NR>1?`Foto ${r+1} de ${NR}. Prepara't!`:'Prepara\'t!'});
    const off=title(st,`${NR>1?`Foto ${r+1} de ${NR}`:'Foto al drac!'}<br><small>El drac ${h}</small>`);await play(2300,dt=>{calm(dt);st.render()});off();
    A.mgAll(list,{g:'snap',k:r,de:NR});open=true;
    await play(60000,dt=>{calm(dt);const now=performance.now();if(T0==null)T0=now;const s=(now-T0)/1000;
      dec.forEach(d=>{if(s>=d.at+1.4&&!d.on){d.on=1;if(d.k!=='blanc')A.sfx('whoosh')}});
      if(s>=go&&t0==null){t0=now;A.sfx('rumble');const e=[[-.5,.5,300],[-.4,.6,280],[-.35,.65,260]][r];list.forEach(p=>{if(p.bot&&!snap.has(p))bots.set(p,now-T0+tc*1000+rnd(e[0],e[1])*e[2])})}
      bots.forEach((t,p)=>{if(now-T0>=t)shoot(p,T0+t)});scene(now);st.render();
      /* si ja ha disparat tothom, no cal esperar el drac */
      const all=snap.size===list.length;return!(t0!=null?now-t0>2*tc*1000+(all?500:1300):all&&now-Math.max(...snap.values())>900)});
    open=false;A.stop();A.mgAll(list,{g:'msg',msg:'Mira les fotos a la tele!'});
    /* revelat: es torna a dibuixar l'escena a l'instant exacte de cada foto */
    const W=st.W,H=st.H;R.setPixelRatio(1);R.setSize(720,Math.round(720/C.aspect),false);
    const rows=list.map(p=>{const at=snap.get(p);if(at==null)return{p,s:0,msg:'Sense foto'};const{on,x}=scene(at),k=1-Math.abs(x)/(hw+3);st.render();const u=R.domElement.toDataURL('image/jpeg',.82),s=dr.visible?Math.max(0,Math.round(100*k)):0;
      if(s&&r===2)p.mgRec={v:Math.round(1000*k)/10};
      return{p,u,m:p.bot?'':petita(),s,msg:s>=95?'Perfecte!':s>80?'Ben centrat!':s>50?'Gairebé!':s?'Per poc!':x>0?'Ja havia passat!':on&&DEC[on.k].msg||'Massa d\'hora!'}});
    R.setPixelRatio(SPR());st.size();dr.visible=false;for(const k in OBJ)OBJ[k].visible=false;
    rows.forEach(q=>tot.set(q.p,tot.get(q.p)+q.s));rows.sort((a,b)=>a.s-b.s);
    const c=n<=3?n:n<=8?Math.ceil(n/2):4,w=Math.min(620,(W-80)/c-24,((H-60)/Math.ceil(n/c)-96)*C.aspect);
    const pan=st.add(`<div style="position:absolute;inset:0;background:rgba(20,40,60,.35);display:grid;grid-template-columns:repeat(${c},auto);gap:18px;justify-content:center;align-content:center;padding:20px">${rows.map((q,i)=>`<div class="pol" style="width:${w}px;box-sizing:border-box;rotate:${(i%2?1:-1)*(1+i%3)*.6}deg;animation-delay:${i*.55}s">${q.u?`<img src="${q.u}" alt="" style="width:100%;display:block">`:`<div style="aspect-ratio:${C.aspect};background:#33414f"></div>`}<span style="display:flex;align-items:center;gap:8px"><span style="flex:none">${A.headHTML(q.p,48)}</span><span style="flex:1;min-width:0;line-height:1.05">${A.esc(q.p.name)}<br><small style="font-size:18px;color:${q.s>50?'#2ea84f':q.s?'#e08a00':'#e8484f'}">${q.msg}</small></span><span style="text-align:right;line-height:1"><b style="font:400 38px 'Titols';color:${q.s>50?'#2ea84f':q.s?'#e08a00':'#e8484f'}">+${q.s}</b>${r?`<br><small style="font-size:18px">Total ${tot.get(q.p)}</small>`:''}</span></span></div>`).join('')}</div>`);
    let k=0;await play(2800+n*550,(dt,el)=>{calm(dt);st.render();while(k<n&&el>=k*550){const q=rows[k++];A.sfx(k===n&&q.s?'good':'hop');A.mg(q.p,{g:'foto',im:q.m||'',s:q.s,msg:q.msg,sum:r?tot.get(q.p):null})}});if(r<NR-1||!A.podi())pan.remove();else st.ja=1} /* a l'última, les fotos s'hi queden fins a la classificació: si no, quedava una estona el llac buit */
  const ord=[...list].sort((a,b)=>tot.get(b)-tot.get(a));ord.forEach(p=>p.mgLabel=p.mgRes=tot.get(p)+(tot.get(p)===1?' punt':' punts'));await results(st,onlyOrder(ord),3400,dt=>{calm(dt);st.render()});return ord}

/* =============== COPS DE PUNY =============== */
/* plataforma rodona al cel: el puny surt disparat i torna. Al cul, fora; de cara, recules (i a la vora, caus) */
async function punys(list){
  let arena=null;const THREE=T(),n=list.length,RD=9+n*.5,st=stage({shadow:RD+8,sky:'#8fd3f5',fog:[60,190],fov:38,sun:[-12,30,14]}),{S,C}=st,kit=K();
  {const P=kit.Part(),q=RD;P.add(kit.loft([[-.9,q*.97,q*.97],[-.7,q+.35,q+.35],[-.15,q+.4,q+.4],[0,q+.25,q+.25],[.02,q+.1,q+.1],[.03,.1,.1]],{seg:72,sub:1}),(x,y,z)=>y<-.05?'#ffc93c':'#fff3d8');
    const fl=new THREE.Mesh(new THREE.CircleGeometry(q*.93,72),new THREE.MeshStandardMaterial({roughness:.8,map:canvasTex(1024,1024,(g,w)=>{const c=w/2,u=c/.93,RG=[[.93,'#3fc1b0'],[.72,'#fff3d8'],[.68,'#59d0c0'],[.44,'#fff3d8'],[.4,'#ff7a6b'],[.16,'#fff3d8']];
      /* lona encoixinada: anelles de color, costures i un xic de desgast */
      RG.forEach(([k,col])=>{g.fillStyle=col;g.beginPath();g.arc(c,c,k*u,0,TAU);g.fill()});for(const[a,b,m]of[[.93,.72,24],[.68,.44,16],[.4,.16,8]])for(let i=0;i<m;i++){const t=(i+.5)/m*TAU,l=(o,st2,wd)=>{g.strokeStyle=st2;g.lineWidth=wd;g.beginPath();g.moveTo(c+Math.cos(t+o)*b*u,c+Math.sin(t+o)*b*u);g.lineTo(c+Math.cos(t+o)*a*u,c+Math.sin(t+o)*a*u);g.stroke()};if(i%2){g.fillStyle='rgba(255,255,255,.1)';g.beginPath();g.arc(c,c,a*u,t,t+TAU/m);g.arc(c,c,b*u,t+TAU/m,t,true);g.fill()}l(0,'rgba(0,55,60,.3)',4);l(.006,'rgba(255,255,255,.3)',2)}
      for(const k of[.93,.72,.68,.44,.4,.16]){g.strokeStyle='rgba(60,40,30,.22)';g.lineWidth=3;g.beginPath();g.arc(c,c,k*u-2,0,TAU);g.stroke()}
      for(let i=0;i<5000;i++){g.fillStyle=i%2?'rgba(255,255,255,.09)':'rgba(0,40,50,.07)';g.fillRect(Math.random()*w,Math.random()*w,rnd(2,6),2)}})}));fl.rotation.x=-Math.PI/2;fl.position.y=.05;fl.receiveShadow=true;
    for(let i=0;i<24;i++){const a=i/24*TAU;P.add(kit.ball(12,8),i%2?'#ff7a6b':'#fff8e8',[Math.cos(a)*(q+.38),-.42,Math.sin(a)*(q+.38)],{s:.26})}
    P.add(kit.loft([[-9.5,.1,.1],[-8.6,1.1,1],[-6,q*.34,q*.32],[-3,q*.66,q*.64],[-.85,q*.95,q*.95]],{seg:22,sub:2,mod:a=>1+.07*Math.sin(a*5)+.04*Math.sin(a*11)}),(x,y)=>y>-1.7?'#79c65a':y>-5?'#b98a5e':'#9c6f48');
    arena=P.mesh();arena.add(fl);S.add(arena);const P2=kit.Part();
    for(const[x,y,z,s]of[[-21,-5,-16,1],[22,-3,-19,1.2],[-17,-12,8,.7],[19,-13,6,.8]]){P2.add(kit.loft([[-4,.1,.1],[-2,1.6,1.5],[-.3,2.9,2.8],[0,2.8,2.7],[.05,.1,.1]],{seg:16,sub:1,mod:a=>1+.08*Math.sin(a*4)}),(X,Y)=>Y>-.4?'#86cf5c':'#b98a5e',[x,y,z],{s});tree(P2,x,y,z,s*.8,x>0?1:0)}
    S.add(P2.mesh())}
  const cl=[];for(let i=0;i<16;i++){const a=i/16*TAU,r=rnd(20,42);cl.push(cloud(S,Math.cos(a)*r,rnd(-17,-7),Math.sin(a)*r-6,rnd(1.5,3.2)))}for(let i=0;i<6;i++)cl.push(cloud(S,-40+i*16,rnd(5,12),-48,rnd(2,3)));
  const coil=kit.tube(Array.from({length:61},(_,i)=>{const a=i/60*TAU*6;return[Math.cos(a)*.2,Math.sin(a)*.2,i/60,.055]}),{seg:7});
  const cs=list.map((p,i)=>{const a=actor(S,A.charOf(p),{}),col=p.color||'#3a86ff',g=a.g,h=i/n*TAU+Math.PI/2;
    const mk=f=>{const P=kit.Part();f(P);const m=P.mesh();g.add(m);return m};
    const gl=mk(P=>{P.add(kit.ball(24,18),col,[0,0,.12],{s:[.5,.46,.5]});P.add(kit.ball(16,12),kit.tone(col,-.15),[-.4,.06,.1],{s:[.2,.2,.32]});P.add(cyl(.34,.38,.3,22),'#fff8e8',[0,0,-.36],{r:[Math.PI/2,0,0]})}),sp=mk(P=>P.add(coil,'#c6ced8'));
    const rg=new THREE.Mesh(new THREE.RingGeometry(.85,1.08,36),new THREE.MeshBasicMaterial({color:col}));rg.rotation.x=-Math.PI/2;rg.position.y=.14;g.add(rg);
    const ar=new THREE.Mesh(new THREE.CircleGeometry(.42,3,Math.PI/2),rg.material);ar.rotation.x=-Math.PI/2;ar.rotation.z=Math.PI;ar.position.set(0,.14,1.32);g.add(ar);
    const nm=tag(p.name,{bg:col,col:'#fff',h:.8});nm.position.y=3.8;g.add(nm);
    const o={p,a,g,gl,sp,nm,rg,ar,x:Math.cos(h)*RD*.7,z:Math.sin(h)*RD*.7,kx:0,kz:0,jx:0,jz:0,y:0,vy:0,pu:0,hits:0,lives:2,dn:false,away:0,safe:0,heat:0,hT:-9,out:false,hit:new Set()};o.yaw=Math.atan2(-o.x,-o.z);return o}),of=new Map(cs.map(c=>[c.p,c]));
  const fm={},fx=[],bg=kit.ball(10,8),puff=(x,y,z,c,k)=>{for(let i=0;i<k;i++){const m=new THREE.Mesh(bg,fm[c]||(fm[c]=new THREE.MeshBasicMaterial({color:c})));m.userData.keep=1;m.position.set(x,y,z);m.scale.setScalar(rnd(.1,.26));S.add(m);fx.push({m,v:new THREE.Vector3(rnd(-4,4),rnd(2,7),rnd(-4,4)),l:rnd(.3,.7)})}};
  st.add(`<div class="scb">${cs.map((c,i)=>`<div class="pill" id="py${i}">${A.headHTML(c.p,54)}<span></span></div>`).join('')}</div>`);
  const hud=()=>cs.forEach((c,i)=>{const e=$('#py'+i);if(e){e.lastElementChild.innerHTML=`<span style="color:#e8303a">${'♥'.repeat(c.lives)}<span style="opacity:.25">${'♥'.repeat(2-c.lives)}</span></span> 🥊${c.hits}`;e.style.fontSize='26px';e.style.opacity=c.out?.4:1}});
  const DUR=.62,REACH=3.7,RMIN=2.4;let run=false,tt=0,shake=0,stop=0,rt=0,R=RD,warned=false; /* rt: segons de joc; quan queden 20 s (als 40) el camp comença a fer-se petit */
  const ext=c=>{const k=1-c.pu/DUR;return c.pu<=0?0:k<.3?ease(k/.3):1-ease((k-.3)/.7)};
  const punch=c=>{if(!run||c.dn||c.pu>0||c.wait>0)return;c.pu=DUR;c.wait=.85;c.hit.clear();A.sfx('whoosh')};
  /* dues vides: el primer cop que et fan fora es torna al camp, protegit 2 s; el segon, eliminat. dn: ara mateix no és al camp */
  const parts=(c,v)=>{for(const m of[c.nm,c.rg,c.ar,c.gl,c.sp])m.visible=v};
  const gone=(c,b)=>{c.dn=true;c.lives--;c.heat=0;c.pu=0;parts(c,false);c.a.pose('tied');if(b){b.hits++;b.cheer=1.2}A.mg(c.p,{g:'buzz'});
    if(c.lives>0){c.away=1.9;A.mg(c.p,{g:'punys',v:1,by:b?b.p.name:''})}else{c.out=true;c.tOut=tt;A.mg(c.p,{g:'msg',msg:(b?'T\'ha fet fora '+b.p.name:'Has caigut')+'! Mira la tele'})}hud()};
  const back=c=>{const al=cs.filter(o=>o!==c&&!o.dn);let bs=-1;for(let i=0;i<16;i++){const a=i/16*TAU,x=Math.cos(a)*R*.55,z=Math.sin(a)*R*.55,d=Math.min(99,...al.map(o=>Math.hypot(o.x-x,o.z-z)))+Math.random()*.5;if(d>bs){bs=d;c.x=x;c.z=z}}
    Object.assign(c,{dn:false,away:0,fly:null,kx:0,kz:0,vy:0,y:7,by:null,wait:0,safe:2.5,yaw:Math.atan2(-c.x,-c.z)});parts(c,true);c.g.visible=true;A.sfx('ready')};
  const eject=(c,b)=>{gone(c,b);shake=.5;stop=.1; /* el cop fort congela el joc una dècima abans que surti volant */A.sfx('crash');puff(c.x,1.6,c.z,'#ffd166',18);puff(c.x,1.4,c.z,'#ff5a5f',12);    const p0=c.g.position.clone(),s=c.x<0?-1:1;c.fly={k:0,s,c:new THREE.CatmullRomCurve3([p0,p0.clone().lerp(C.position,.34).add(new THREE.Vector3(0,4,-3)),p0.clone().lerp(C.position,.72).add(new THREE.Vector3(s*2,1.5,-2)),p0.clone().lerp(C.position,.86).add(new THREE.Vector3(s*5,-14,3))])}};
  const shrink=dt=>{if(!run)return;rt+=dt;R=RD-(RD-RMIN)*clamp((rt-40)/18,0,1);
    if(rt>=40&&!warned){warned=true;A.sfx('ready');const o=title(st,'<small>El camp es fa petit!</small>');setTimeout(o,1800)}
    if(arena)arena.scale.setScalar(R/RD)}; /* tota la plataforma (i l'illa de sota) es fa petita */
  const step=dt=>{tt+=dt;shrink(dt);const al=cs.filter(c=>!c.dn);
    cs.forEach(c=>{c.cheer=Math.max(0,(c.cheer||0)-dt);
      if(c.dn){if(c.away>0&&(c.away-=dt)<=0){back(c);return}if(c.fly){c.fly.k+=dt/1.7;if(c.fly.k<1)c.fly.c.getPoint(c.fly.k,c.g.position);else c.g.visible=false;c.g.rotation.x-=dt*5.5;c.g.rotation.z+=dt*2.2*c.fly.s}
        else{c.vy-=22*dt;c.y+=c.vy*dt;c.x+=c.kx*dt;c.z+=c.kz*dt;c.g.position.set(c.x,c.y,c.z);c.g.rotation.x-=dt*4;if(c.y<-32)c.g.visible=false}return}
      c.pu=Math.max(0,c.pu-dt);c.wait=Math.max(0,(c.wait||0)-dt);c.safe=Math.max(0,c.safe-dt);c.y=Math.max(0,c.y-14*dt);
      if(run&&c.p.bot){c.th=(c.th||rnd(.3,.8))-dt;const o=al.filter(b=>b!==c&&!b.dn&&!(b.safe>0)).sort((a,b)=>Math.hypot(a.x-c.x,a.z-c.z)-Math.hypot(b.x-c.x,b.z-c.z))[0];
        if(o&&c.th<=0){c.th=rnd(.18,.4);const bx=o.x-Math.sin(o.yaw)*2.4-c.x,bz=o.z-Math.cos(o.yaw)*2.4-c.z,dx=o.x-c.x,dz=o.z-c.z,d=Math.hypot(dx,dz)||1,bd=Math.hypot(bx,bz)||1,behind=bd<1.5||Math.random()<.25;let gx=behind?dx/d:bx/bd,gz=behind?dz/d:bz/bd;if(Math.random()<.2){const w=rnd(0,TAU);gx=Math.cos(w);gz=Math.sin(w);c.th=.5}const r=Math.hypot(c.x,c.z);if(r>R*.7){gx-=c.x/r*.8;gz-=c.z/r*.8}c.jx=gx*.9;c.jz=gz*.9;
          if(d<REACH+.4&&(Math.sin(c.yaw)*dx+Math.cos(c.yaw)*dz)/d>.82&&Math.random()<.6)punch(c)}}
      if(!c.p.bot&&tt-(c.mt||0)>1.5)c.jx=c.jz=0; /* el mòbil repeteix la posició cada .3 s: si calla, el ninot no es queda corrent sol */
      const j=run?Math.min(1,Math.hypot(c.jx,c.jz)):0,mv=j>.1?(c.pu>0?j*.5:j):0,kn=Math.hypot(c.kx,c.kz);
      if(mv&&c.pu<=0){const w=Math.atan2(c.jx,c.jz);c.yaw+=Math.atan2(Math.sin(w-c.yaw),Math.cos(w-c.yaw))*Math.min(1,dt*18)}
      const sp=kn>2?0:5.2*mv,r0=Math.hypot(c.x,c.z);c.x+=(j?c.jx/Math.hypot(c.jx,c.jz):0)*sp*dt;c.z+=(j?c.jz/Math.hypot(c.jx,c.jz):0)*sp*dt;
      /* caminant no es cau mai: només t'hi poden empènyer */
      const r1=Math.hypot(c.x,c.z),lim=Math.max(R-.35,r0);if(r1>lim){c.x*=lim/r1;c.z*=lim/r1}
      c.x+=c.kx*dt;c.z+=c.kz*dt;const f=Math.exp(-4.2*dt);c.kx*=f;c.kz*=f;c.v=sp;
      if(Math.hypot(c.x,c.z)>R+.25){const b=c.by&&tt-c.byT<2?c.by:null;const rr=Math.hypot(c.x,c.z)||1,l=Math.hypot(c.kx,c.kz);if(l>.5){c.kx=c.kx/l*5;c.kz=c.kz/l*5}else{c.kx=c.x/rr*4;c.kz=c.z/rr*4}c.vy=4;gone(c,b);A.sfx('bad')}});
    /* els cossos no es travessen */
    for(let i=0;i<al.length;i++)for(let k=0;k<i;k++){const a=al[i],b=al[k];if(a.dn||b.dn)continue;const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz)||.01;if(d<1.5){const m=(1.5-d)/2/d;for(const[c,s]of[[a,-1],[b,1]]){const r0=Math.hypot(c.x,c.z);c.x+=dx*m*s;c.z+=dz*m*s;const r=Math.hypot(c.x,c.z),L=Math.max(R-.35,r0);if(r>L){c.x*=L/r;c.z*=L/r}}}}
    /* el puny només pica mentre surt */
    al.forEach(c=>{if(c.dn||c.pu<=DUR*.6)return;const dx=Math.sin(c.yaw),dz=Math.cos(c.yaw),q=1+ext(c)*REACH;al.forEach(b=>{if(b===c||b.dn||b.safe>0||c.hit.has(b))return;const u=(b.x-c.x)*dx+(b.z-c.z)*dz,w=Math.abs((b.x-c.x)*dz-(b.z-c.z)*dx);if(u<0||u>q+.6||w>.95)return;c.hit.add(b);
        /* només val per darrere de debò (50° a cada costat). De cara o de costat es recula, i més lluny a cada cop seguit (4 s sense rebre'n i torna a ser normal) */
        if(Math.sin(b.yaw)*dx+Math.cos(b.yaw)*dz>.64)eject(b,c);else{if(tt-b.hT>4)b.heat=0;b.hT=tt;const w2=9.5*(1+.3*Math.min(4,b.heat)),hot=b.heat++;b.kx=dx*w2;b.kz=dz*w2;b.by=c;b.byT=tt;b.pu=0;shake=.18;A.sfx('cop');puff(b.x-dx*.6,1.4,b.z-dz*.6,['#ffffff','#ffd166','#ff9a3c','#ff5a5f'][Math.min(3,hot)],9+hot*4);A.mg(b.p,{g:'buzz'})}})});
    for(let i=fx.length-1;i>=0;i--){const f=fx[i];f.l-=dt;f.m.position.addScaledVector(f.v,dt);if(f.g!==0)f.v.y-=16*dt;if(f.l<=0){S.remove(f.m);fx.splice(i,1)}}};
  const draw=dt=>{shake=Math.max(0,shake-dt);cl.forEach((c,i)=>c.position.x+=Math.sin(tt*.3+i)*dt*.25);cs.forEach(c=>{if(!c.dn){c.g.position.set(c.x,c.y,c.z);c.g.visible=!(c.safe>0&&run&&Math.sin(tt*26)<-.35);c.g.rotation.set(-Math.min(.35,Math.hypot(c.kx,c.kz)*.04),c.yaw,0);c.a.step(dt,c.v||0);c.a.pose(c.cheer>0?'win':'');const e=ext(c),z=.85+e*REACH;c.gl.position.set(0,1.25,z);c.gl.scale.setScalar(1+e*.35);c.sp.position.set(0,1.25,.35);c.sp.scale.z=Math.max(.05,z-.75);c.sp.visible=e>.03}else c.a.m.anim(tt,0)});
    const k=Math.tan(C.fov*Math.PI/360),D=Math.max((RD+1.5)/k/C.aspect,(RD+1)*.94/k);C.position.set(Math.sin(tt*61)*shake*.5,D*.74+Math.sin(tt*47)*shake*.5,D*.78);C.lookAt(0,0,.2);st.render()};
  const tick=dt=>{if(stop>0){stop-=dt;draw(0);return}step(dt);draw(dt)},SEC=60,clk=clock(st);list.forEach(p=>A.mg(p,{g:'punys',v:2}));hud();
  A.listen((p,d)=>{const c=of.get(p);if(!c)return;if(d.a==='mv'&&Array.isArray(d.v)){c.jx=clamp(+d.v[0]||0,-1,1);c.jz=clamp(+d.v[1]||0,-1,1);c.mt=tt}if(d.a==='fire')punch(c)});
  await count(st,tick);run=true;await play(SEC*1000,(dt,el)=>{tick(dt);clk(SEC-el/1000);return cs.filter(c=>!c.out).length>1});run=false;
  /* si els últims cauen alhora, compten tots dos com a drets */
  const mx=Math.max(...cs.map(c=>c.out?c.tOut:1e9)),win=c=>!c.out||c.tOut===mx,al=cs.filter(win);al.forEach(c=>{c.cheer=9;c.jx=c.jz=0});hud();A.stop();A.mgAll(al.map(c=>c.p),{g:'msg',msg:al.length===1?'Has guanyat!':'Has aguantat!'});await play(900,tick);A.sfx('good');
  const off=title(st,`<small>${al.length===1?A.esc(al[0].p.name)+' és l\'últim que queda!':'Temps! Han aguantat '+al.length}</small>`);await play(2000,tick);off();
  /* primer els que queden drets (més vides, després més gent feta fora i, si encara empaten, el dau); la resta, per ordre d'eliminació */
  const ord=[...cs].sort((a,b)=>win(b)-win(a)||(win(a)?b.lives-a.lives||b.hits-a.hits:b.tOut-a.tOut)),nth=n=>n+(['','r','n','r','t'][n]||'è'),
    txt=(c,i)=>!win(c)?nth(i+1)+' lloc':al.length===1?'Guanyador!':`${c.lives} ${c.lives===1?'vida':'vides'} · ${c.hits} fora`;
  ord.forEach((c,i)=>{c.p.mgLabel=txt(c,i);c.p.mgTie=win(c)?'d'+c.lives+'-'+c.hits:'o'+c.tOut});await results(st,ord.map((c,i)=>({p:c.p,txt:txt(c,i)})),3600,tick);return ord.map(c=>c.p)}

/* =============== PINGÜINS AL GEL: cada bloc s'esquerda el primer cop que el trepitges i cau el segon =============== */
function penguin(a){const f=a.m.head;if(!f||!f.g)return;const THREE=T(),kit=K(),P=kit.Part(),h=f.hat||{y:0,s:1};
  P.add(new THREE.SphereGeometry(1,22,10,0,TAU,0,Math.PI/2),'#1f2933',[0,.36,-.04],{s:[1.12,.86,1.12]});
  P.add(kit.tube(Array.from({length:25},(_,k)=>{const q=k/24*TAU;return[Math.cos(q)*1.1,.36,Math.sin(q)*1.1-.04,.09]}),{seg:8}),'#f4f7fb');
  for(const s of[-1,1]){P.add(kit.ball(10,8),'#ffffff',[s*.3,.95,.8],{s:.2});P.add(kit.ball(8,6),'#1f2933',[s*.3,.97,.97],{s:.09})}
  P.add(cone(.17,.42,10),'#ff9f1c',[0,.74,1.12],{r:[Math.PI/2,0,0]});
  const m=P.mesh();m.scale.setScalar(h.s);m.position.y=h.y;f.g.add(m)}
async function gel(list){
  const THREE=T(),kit=K(),n=list.length,HS=1.38,SQ=Math.sqrt(3),R0=n<=2?3:n<=4?4:5,RM=n<=2?5:n<=4?6:7,st=stage({shadow:RM*2.6+6,sky:'#1d3b6e',fog:[80,260],fov:36,flat:1,sun:[-12,32,18]}),{S,C}=st;
  /* ---- cel de vespre polar: degradat, estrelles i aurora ---- */
  {const sk=new THREE.Mesh(new THREE.SphereGeometry(320,32,16),new THREE.MeshBasicMaterial({side:THREE.BackSide,fog:false,depthWrite:false,map:canvasTex(8,256,(g,w,h)=>{const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#0b1a3d');q.addColorStop(.38,'#1f3f7a');q.addColorStop(.5,'#6b6fb3');q.addColorStop(.56,'#f2a6b8');q.addColorStop(.62,'#9cc9ee');q.addColorStop(1,'#9cc9ee');g.fillStyle=q;g.fillRect(0,0,w,h)})}));sk.userData.keep=0;S.add(sk);
    const sp=[];for(let i=0;i<500;i++){const a=rnd(0,TAU),e=rnd(.12,1.4);sp.push(Math.cos(a)*Math.cos(e)*300,Math.sin(e)*300,Math.sin(a)*Math.cos(e)*300)}const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));S.add(new THREE.Points(sg,new THREE.PointsMaterial({color:'#ffffff',size:2,sizeAttenuation:false,fog:false,transparent:true,opacity:.85})))}
  const aur=[];{const tx=canvasTex(256,128,(g,w,h)=>{const q=g.createLinearGradient(0,h,0,0);q.addColorStop(0,'rgba(80,255,170,0)');q.addColorStop(.15,'rgba(80,255,170,.85)');q.addColorStop(.5,'rgba(70,220,200,.45)');q.addColorStop(.8,'rgba(170,110,255,.35)');q.addColorStop(1,'rgba(170,110,255,0)');g.fillStyle=q;g.fillRect(0,0,w,h);g.globalCompositeOperation='destination-out';for(let i=0;i<70;i++){g.fillStyle=`rgba(0,0,0,${rnd(.1,.5)})`;g.fillRect(rnd(0,w),0,rnd(2,8),h)}});
    [[-120,48,-150,1],[-140,62,-60,.7],[-110,40,40,.55]].forEach(([z,y,x,o],i)=>{const g=new THREE.PlaneGeometry(260,42,80,1),m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:tx,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}));m.position.set(x*.2,y,z);m.rotation.x=-.15;S.add(m);aur.push({g,b:Float32Array.from(g.attributes.position.array),k:i})})}
  /* ---- llac: aigua fosca, glaçons que suren, costa nevada amb pins, iglú i públic ---- */
  const W=new THREE.Mesh(new THREE.CircleGeometry(300,64),new THREE.MeshStandardMaterial({color:'#17678f',roughness:.2,metalness:.2,normalMap:(()=>{const t=waves();t.repeat.set(43,58);return t})(),normalScale:new THREE.Vector2(.15,.15)}));st.sun.color.set('#e9f1ff');W.rotation.x=-Math.PI/2;W.position.y=-1.4;W.receiveShadow=true;S.add(W);
  const snowC=(x,y)=>y>.15?'#f7fbff':y>-.3?'#dcebf7':'#8fb2cf';
  {const P=kit.Part();
    for(let i=0;i<22;i++){const a=Math.PI*(1.02+i/21*.96),r=rnd(RM*2.6+14,RM*2.6+22),x=Math.cos(a)*r*1.25,z=Math.sin(a)*r-2,s=rnd(4,8);P.add(kit.ball(14,10),snowC,[x,-1.6,z],{s:[s*1.4,s*rnd(.5,1.1),s]})}
    for(let i=0;i<26;i++){const a=Math.PI*(1.08+i/25*.84),r=rnd(RM*2.6+12,RM*2.6+16),x=Math.cos(a)*r*1.25,z=Math.sin(a)*r-2,s=rnd(1,1.7),y=rnd(1.5,3.5);P.add(cyl(.2*s,.3*s,1.2*s,7),'#6b4a33',[x,y+.6*s,z]);[[1.6,1.8,1.6],[1.25,1.6,2.7],[.85,1.4,3.7],[.45,1,4.5]].forEach((q,k)=>{P.add(cone(q[0]*s,q[1]*s,8),k%2?'#2f7a5a':'#2a6e52',[x,y+q[2]*s,z]);P.add(cone(q[0]*s*.82,q[1]*s*.4,8),'#f4f9ff',[x,y+(q[2]+q[1]*.32)*s,z])})}
    /* iglú */
    const ix=-RM*2.6-7,iz=-RM*2.6-4;P.add(new THREE.SphereGeometry(3,22,11,0,TAU,0,Math.PI/2),(x,y,z)=>Math.floor(y*1.6)%2&&Math.floor((Math.atan2(z,x)+9)*3)%2?'#e9f3fb':'#f8fcff',[ix,-1,iz]);P.add(new THREE.CylinderGeometry(1.3,1.3,2.2,14,1,false,0,Math.PI),'#eef6fc',[ix+1.6,-1,iz+2.2],{r:[Math.PI/2,0,-.6]});P.add(cyl(2.8,3.4,.6,18),'#e4f0f9',[ix,-1.2,iz]);
    /* glaçons a l'aigua */
    for(let i=0;i<26;i++){const a=rnd(0,TAU),r=rnd(RM*2.6+3,RM*2.6+13);P.add(cyl(1,1.1,.35,6),'#e6f6ff',[Math.cos(a)*r,-1.35,Math.sin(a)*r],{s:[rnd(.5,1.6),1,rnd(.5,1.6)],r:[0,rnd(0,3),0]})}
    const m=P.mesh();m.receiveShadow=true;S.add(m)}
  /* pingüins de públic damunt d'un glaç gran, al fons */
  const fans=[];{const sx=RM*2.6+5,sz=-RM*2.6-3;const sh=kit.Part();sh.add(cyl(6,6.5,1,7),'#eaf6fd',[sx,-1.2,sz],{s:[1.3,1,.8]});S.add(sh.mesh());
    for(let i=0;i<7;i++){const P=kit.Part(),s=rnd(.7,1);P.add(kit.ball(16,12),'#1f2933',[0,1,0],{s:[.55,.8,.5]});P.add(kit.ball(14,10),'#ffffff',[0,.9,.22],{s:[.4,.62,.32]});P.add(kit.ball(14,10),'#1f2933',[0,1.85,0],{s:.38});for(const q of[-1,1]){P.add(kit.ball(8,6),'#fff',[q*.14,1.95,.3],{s:.09});P.add(kit.ball(6,5),'#111',[q*.14,1.96,.37],{s:.045});P.add(kit.ball(8,6),'#1f2933',[q*.52,1.05,0],{s:[.12,.42,.24],r:[0,0,q*.3]});P.add(kit.ball(8,6),'#ff9f1c',[q*.18,.18,.15],{s:[.16,.07,.25]})}P.add(cone(.1,.28,8),'#ff9f1c',[0,1.82,.42],{r:[Math.PI/2,0,0]});
      const m=P.mesh();m.position.set(sx+(i-3)*1.5+rnd(-.3,.3),-.7,sz+rnd(-1.5,1.5));m.scale.setScalar(s);m.rotation.y=Math.atan2(-m.position.x,-m.position.z);S.add(m);fans.push({m,ph:rnd(0,9),y:m.position.y})}}
  /* neu que cau */
  const SN=700,sa=new Float32Array(SN*3);for(let i=0;i<SN;i++){sa[i*3]=rnd(-45,45);sa[i*3+1]=rnd(-1,30);sa[i*3+2]=rnd(-40,30)}const sgeo=new THREE.BufferGeometry();sgeo.setAttribute('position',new THREE.BufferAttribute(sa,3));
  S.add(new THREE.Points(sgeo,new THREE.PointsMaterial({size:.22,map:canvasTex(32,32,(g)=>{const q=g.createRadialGradient(16,16,1,16,16,15);q.addColorStop(0,'#fff');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,32,32)}),transparent:true,depthWrite:false})));
  /* ---- la plataforma: hexàgons de gel en forma de floc de neu ---- */
  const tex=k=>canvasTex(256,256,(g,w,h)=>{const q=g.createRadialGradient(128,128,10,128,128,128);q.addColorStop(0,k?'#cfeeff':'#eefaff');q.addColorStop(.8,k?'#a2d9f4':'#c9ecfc');q.addColorStop(.93,'#ffffff');q.addColorStop(1,'#ffffff');g.fillStyle=q;g.fillRect(0,0,w,h);
      g.strokeStyle='rgba(255,255,255,.95)';g.lineWidth=5;g.lineCap='round';for(let i=0;i<3;i++){const a=rnd(0,TAU),r=rnd(30,80);g.beginPath();g.moveTo(128+Math.cos(a)*r,128+Math.sin(a)*r);g.lineTo(128+Math.cos(a+.4)*(r+25),128+Math.sin(a+.4)*(r+25));g.stroke()}
      if(k){g.strokeStyle='#2f6f93';const cr=(x,y,a,l,d)=>{if(d>4||l<9)return;const x2=x+Math.cos(a)*l,y2=y+Math.sin(a)*l;g.lineWidth=8-d*1.5;g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.stroke();cr(x2,y2,a+rnd(-.5,.5),l*.78,d+1);if(Math.random()<.6)cr(x2,y2,a+rnd(.6,1.2)*(Math.random()<.5?-1:1),l*.55,d+1)};for(let i=0;i<6;i++)cr(128,128,i/6*TAU+rnd(-.3,.3),rnd(36,52),0)}});
  const side=new THREE.MeshStandardMaterial({color:'#7fd0ef',roughness:.15,metalness:.1,emissive:'#1b6f9e',emissiveIntensity:.35}),top0=new THREE.MeshStandardMaterial({map:tex(0),roughness:.12,metalness:.05}),
    top1=new THREE.MeshStandardMaterial({map:tex(1),roughness:.2,emissive:'#3fc4ff',emissiveIntensity:.12}),top2=new THREE.MeshStandardMaterial({map:tex(1),color:'#ff9a8f',roughness:.2,emissive:'#ff2a2a',emissiveIntensity:.55}),botM=new THREE.MeshStandardMaterial({color:'#4aa7d3'}),
    geo=new THREE.CylinderGeometry(HS*.93,HS*.86,.6,6),ici=new THREE.ConeGeometry(.42,1.3,6);
  const key=(q,r)=>q+','+r,hx=(q,r)=>[SQ*HS*(q+r/2),1.5*HS*r],cube=(q,r)=>[q,r,-q-r],hd=(q,r)=>Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r));
  const map=new Map(),tiles=[];
  for(let q=-RM;q<=RM;q++)for(let r=-RM;r<=RM;r++){const d=hd(q,r);if(d>RM)continue;const c=cube(q,r),axis=c.some(v=>v===0),tip=d>=RM-1&&c.some(v=>Math.abs(v)===1)&&c.some(v=>Math.abs(v)===d);if(!(d<=R0||(axis&&d<=RM)||(tip&&d===RM)))continue;
    const[x,z]=hx(q,r),m=new THREE.Object3D();m.position.set(x,-.3,z);for(let i=0;i<3;i++){const c2=new THREE.Object3D();c2.rotation.x=Math.PI;c2.position.set(rnd(-.6,.6),-.75-rnd(0,.3),rnd(-.6,.6));c2.scale.setScalar(rnd(.5,1));m.add(c2)}
    const t={m,q,r,x,z,s:0,t:0,d};map.set(key(q,r),t);tiles.push(t)}
  /* tots els blocs es dibuixen de cop (costats, base, caramells i la cara de dalt segons l'estat): abans eren 6 dibuixos per bloc, més de 500 per fotograma */
  const part=k=>{const g=new THREE.BufferGeometry(),q=geo.groups[k];for(const a in geo.attributes)g.setAttribute(a,geo.attributes[a]);g.setIndex([...geo.index.array.slice(q.start,q.start+q.count)]);return g},
    inst=(g,m,c,sh)=>{const o=new THREE.InstancedMesh(g,m,c);o.castShadow=o.receiveShadow=sh;o.frustumCulled=false;S.add(o);return o},gt=part(1),
    I0=[inst(part(0),side,tiles.length,true),inst(part(2),botM,tiles.length,true)],IT=[top0,top1,top2].map(m=>inst(gt,m,tiles.length,true)),IC=inst(ici,side,tiles.length*3,false),M0=new THREE.Matrix4().makeScale(0,0,0);
  const lay=all=>{let ch=false;tiles.forEach((t,i)=>{const v=t.m.visible;if(!all&&t.ls===t.s&&t.s!==2&&t.s!==3)return;t.ls=t.s;ch=true;t.m.updateMatrixWorld(true);const X=v?t.m.matrixWorld:M0,k=Math.min(2,t.s);I0.forEach(o=>o.setMatrixAt(i,X));IT.forEach((o,j)=>o.setMatrixAt(i,j===k?X:M0));t.m.children.forEach((c,j)=>IC.setMatrixAt(i*3+j,v?c.matrixWorld:M0))});if(ch)[...I0,...IT,IC].forEach(o=>o.instanceMatrix.needsUpdate=true)};lay(true);
  const HW=Math.max(...tiles.map(t=>Math.hypot(t.x,t.z)))+HS;
  /* la càmera, tan a prop com es pugui amb tot el gel dins de la pantalla (i lloc a dalt per als noms) */
  let CA=0,CD=HW,CZ=0;const enquadra=()=>{CA=C.aspect;const v=new THREE.Vector3(),X0=tiles.map(t=>[t.x,t.z]);
    for(CD=HW;CD<HW*8;CD*=1.02){let a,b,w;for(let i=0;i<6;i++){C.position.set(0,CD*.6,CD*.76+CZ);C.lookAt(0,-1.2,CZ);C.updateMatrixWorld();a=9;b=-9;w=0;
        for(const[x,z]of X0){v.set(x,0,z+HS).project(C);a=Math.min(a,v.y);w=Math.max(w,Math.abs(v.x));v.set(x,0,z-HS).project(C);b=Math.max(b,v.y)}CZ-=((a+b)/2+.08)*CD*.4}
      if(a>-.95&&b<.8&&w<.9)break}};
  const at=(x,z)=>{const fq=(SQ/3*x-z/3)/HS,fr=(2/3*z)/HS,fs=-fq-fr;let q=Math.round(fq),r=Math.round(fr),s=Math.round(fs);const dq=Math.abs(q-fq),dr=Math.abs(r-fr),ds=Math.abs(s-fs);if(dq>dr&&dq>ds)q=-r-s;else if(dr>ds)r=-q-s;return map.get(key(q,r))||null},solid=t=>t&&t.s<3;
  const fm={},fx=[],rip=[],bg=kit.ball(10,8),puff=(x,y,z,c,k,v)=>{for(let i=0;i<k;i++){const m=new THREE.Mesh(bg,fm[c]||(fm[c]=new THREE.MeshBasicMaterial({color:c})));m.userData.keep=1;m.position.set(x,y,z);m.scale.setScalar(rnd(.08,.22));S.add(m);const u=v||3;fx.push({m,v:new THREE.Vector3(rnd(-u,u),rnd(2,6),rnd(-u,u)),l:rnd(.3,.7)})}};
  const ripple=(x,z)=>{const m=new THREE.Mesh(new THREE.RingGeometry(.6,.9,32),new THREE.MeshBasicMaterial({color:'#e8f8ff',transparent:true,opacity:.9,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(x,-1.36,z);S.add(m);rip.push({m,l:1})};
  /* qui acaba de tornar no esquerda res, i el bloc on és no es trenca */
  const held=t=>cs.some(c=>c.safe>0&&!c.out&&!c.air&&c.tile===t);
  const hit=t=>{if(!run||!t||t.s>=2||held(t))return;if(t.s===0){t.s=1;A.sfx('tick');puff(t.x,.1,t.z,'#ffffff',6)}else{t.s=2;t.t=1.8;A.sfx('crash')}};
  /* jugadors disfressats de pingüí, repartits pel mig del floc */
  const used=new Set(),cs=list.map((p,i)=>{const a=actor(S,A.charOf(p),{}),col=p.color||'#3a86ff',g=a.g,h=i/n*TAU+Math.PI/2,rr=Math.max(1,R0-.6)*1.5*HS;penguin(a);
    let t0=null,bd=1e9;tiles.forEach(t=>{if(used.has(t))return;const d=Math.hypot(t.x-Math.cos(h)*rr,t.z-Math.sin(h)*rr);if(d<bd){bd=d;t0=t}});used.add(t0);
    const rg=new THREE.Mesh(new THREE.RingGeometry(.7,.92,32),new THREE.MeshBasicMaterial({color:col}));rg.rotation.x=-Math.PI/2;rg.position.y=.06;g.add(rg);
    const nm=tag(p.name,{bg:col,col:'#fff',h:.8});nm.position.y=3.9;g.add(nm);
    /* cercle al terra: on cauràs quan saltes */
    const mk=new THREE.Mesh(new THREE.RingGeometry(.5,.8,32),new THREE.MeshBasicMaterial({color:col,depthTest:false,transparent:true}));mk.rotation.x=-Math.PI/2;mk.visible=false;S.add(mk);
    return{p,a,g,rg,nm,mk,lives:2,wet:0,safe:0,fly:0,x:t0.x,z:t0.z,y:0,vy:0,jx:0,jz:0,yaw:Math.atan2(-t0.x,-t0.z),air:false,out:false,tile:t0,still:0,sk:rnd(.75,.95)}}),of=new Map(cs.map(c=>[c.p,c]));
  st.add(`<div class="scb">${cs.map((c,i)=>`<div class="pill" id="py${i}" style="font-size:26px">${A.headHTML(c.p,54)}<span></span></div>`).join('')}</div>`);
  const hud=()=>cs.forEach((c,i)=>{const e=$('#py'+i);if(e){e.lastElementChild.innerHTML=c.out?'fora':`<span style="color:#e8303a">♥${c.lives>1?'♥':'<span style="opacity:.25">♥</span>'}</span>`;e.style.opacity=c.out?.35:1}});
  const SP=3.6,G=24,JV=9;let run=false,tt=0,rt=0,warned=false,auto=0,cheer=0; /* salt: 0,75 s d'aire i sempre 3,6 m de llarg, empenyis poc o molt */
  const jump=c=>{if(!run||c.out||c.air||c.wet>0)return;c.air=true;c.vy=JV;c.fly=Math.hypot(c.jx,c.jz)>.1;A.sfx('hop')};
  /* dues vides: el primer cop es torna a un bloc sencer; el segon, fora. Qui cau mentre encara està protegit no en perd cap */
  const fall=c=>{if(c.out||c.wet>0)return;c.air=true;c.nm.visible=c.rg.visible=false;cheer=1.6;A.sfx('bad');A.mg(c.p,{g:'buzz'});
    if(c.lives>1||c.safe>0){if(!(c.safe>0)){c.lives--;A.mg(c.p,{g:'gel',v:1})}c.wet=1.2;c.safe=0}else{c.out=true;c.tOut=tt;A.mg(c.p,{g:'msg',msg:'Has caigut a l\'aigua! Mira la tele'})}hud()};
  const back=c=>{c.wet=0;let best=null,bs=-1e9;tiles.forEach(t=>{if(t.s>1)return;const o=Math.min(9,...cs.filter(q=>q!==c&&!q.out&&!(q.wet>0)).map(q=>Math.hypot(q.x-t.x,q.z-t.z))),
        s=(t.s?-20:0)+tiles.reduce((k,q)=>k+(q!==t&&q.s<2&&Math.hypot(q.x-t.x,q.z-t.z)<2.6?1:0),0)*1.5+Math.min(4,o)-t.d*.3+Math.random();if(s>bs){bs=s;best=t}});
    if(!best){c.out=true;c.tOut=tt;A.mg(c.p,{g:'msg',msg:'Has caigut a l\'aigua! Mira la tele'});hud();return}
    best.s=0;Object.assign(c,{x:best.x,z:best.z,y:4,vy:0,air:true,fly:0,drop:1,spl:0,still:0,safe:2.6,goal:null,wait:0,tile:best});c.nm.visible=c.rg.visible=c.g.visible=true;A.sfx('ready')};
  /* on tocarà a terra, i quant hi falta. Si és per poc, el salt l'acaba de portar fins al bloc */
  const land=c=>{const l=(c.vy+Math.sqrt(Math.max(0,c.vy*c.vy+2*G*Math.max(0,c.y))))/G;return{l,x:c.x+c.dx*l,z:c.z+c.dz*l}},HELP=.8,
    near=(x,z)=>{let b=null,bd=HELP;tiles.forEach(t=>{if(!solid(t))return;const d=Math.hypot(t.x-x,t.z-z),q=d-SQ*HS/2+.25;if(q<bd){bd=q;b={x:x+(t.x-x)/d*Math.max(0,q),z:z+(t.z-z)/d*Math.max(0,q)}}});return b};
  /* el camí fins al bloc no pot tenir un forat més llarg que un salt */
  const clear=(c,t)=>{const dx=t.x-c.x,dz=t.z-c.z,d=Math.hypot(dx,dz);let run=0;for(let u=.6;u<d;u+=.6){if(solid(at(c.x+dx*u/d,c.z+dz*u/d)))run=0;else if((run+=.6)>2.4)return false}return true};
  const think=(c,dt)=>{c.th=(c.th??rnd(.1,.5))-dt;const ct=at(c.x,c.z);
    /* arribat al bloc, s'hi espera una mica (si no tremola) */
    if(c.goal&&c.goal===ct&&Math.hypot(c.goal.x-c.x,c.goal.z-c.z)<.5){c.goal=null;c.wait=rnd(.8,1.6)}if(c.wait>0&&!(ct&&ct.s>=1&&c.still>1.3)&&!(ct&&ct.s===2)){c.wait-=dt;c.jx=c.jz=0;return}
    if(c.th<=0||!c.goal||c.goal.s>=2||(c.goal&&!clear(c,c.goal))||(ct&&ct.s===2&&(!c.goal||c.goal===ct))){c.th=rnd(.8,1.4);let best=null,bs=1e9;
      tiles.forEach(t=>{if(t.s>=2||t===ct)return;const d=Math.hypot(t.x-c.x,t.z-c.z);if(d<1.5||d>5.5||!clear(c,t))return;const occ=cs.some(o=>o!==c&&!o.out&&Math.hypot(o.x-t.x,o.z-t.z)<1.6),s=d*.5+(t.s?4:0)+(occ?3:0)+Math.random()*2.5;if(s<bs){bs=s;best=t}});c.goal=best}
    if(!c.goal){c.jx=c.jz=0;return}const dx=c.goal.x-c.x,dz=c.goal.z-c.z,d=Math.hypot(dx,dz)||1,k=d<.35?0:Math.min(1,d/1.2)*c.sk;c.jx=dx/d*k;c.jz=dz/d*k;
    const ah=at(c.x+dx/d*.8,c.z+dz/d*.8);if(!c.air&&d>.9&&ah&&ah.s>=3&&Math.random()<.97)jump(c)};
  const step=dt=>{tt+=dt;cheer=Math.max(0,cheer-dt);if(run){rt+=dt;
      /* als 30 s el gel es desfà sol: primer un bloc cada mig segon i al final, el doble de pressa */
      if(rt>=30&&!warned){warned=true;A.sfx('ready');const o=title(st,'<small>El gel es desfà!</small>');setTimeout(o,1800)}
      if(rt>=30){auto-=dt;if(auto<=0){auto=lerp(.5,.25,clamp((rt-30)/30,0,1));const L=tiles.filter(t=>t.s<2);if(L.length)hit(pick(L))}}}
    tiles.forEach(t=>{if(t.s===2){if(!run){t.m.position.x=t.x;return}if(!held(t))t.t-=dt;t.m.position.x=t.x+Math.sin(tt*70)*.07;if(t.t<=0){t.s=3;t.vy=0;t.m.position.x=t.x;puff(t.x,0,t.z,'#dff6ff',12)}}
      else if(t.s===3){t.vy-=11*dt;t.m.position.y+=t.vy*dt;t.m.rotation.x+=dt*(t.q%2?1.2:-1);t.m.rotation.z+=dt*.8;if(t.m.position.y<-1.3&&!t.sp){t.sp=1;puff(t.x,-1.2,t.z,'#ffffff',8);ripple(t.x,t.z)}if(t.m.position.y<-7){t.s=4;t.m.visible=false}}});
    cs.forEach(c=>{c.cheer=Math.max(0,(c.cheer||0)-dt);c.dx=c.dz=0;c.mk.visible=false;if(c.safe>0&&!(c.wet>0))c.safe-=dt;
      if(c.wet>0&&!c.out&&((c.wet-=dt)<=0||!run))back(c);
      if(c.out||c.wet>0){c.vy-=G*dt;c.y+=c.vy*dt;if(c.y<-1.3&&!c.spl){c.spl=1;puff(c.x,-1.2,c.z,'#ffffff',16,4);puff(c.x,-1.2,c.z,'#7fd3f7',12,4);ripple(c.x,c.z)}if(c.y<-5)c.g.visible=false;return}
      if(run&&c.p.bot)think(c,dt);
      let jx=c.jx,jz=c.jz;const j=run&&!c.drop?Math.min(1,Math.hypot(jx,jz)):0;c.v=0;
      /* a l'aire, si es deixa anar el joystick, continua cap on anava */
      const go=run&&c.air&&c.fly&&j<=.1;if(go){jx=Math.sin(c.yaw);jz=Math.cos(c.yaw)}
      if(j>.1||go){const w=Math.atan2(jx,jz),L=Math.hypot(jx,jz);c.yaw+=Math.atan2(Math.sin(w-c.yaw),Math.cos(w-c.yaw))*Math.min(1,dt*16);c.v=SP*(c.air?1.35:j);
        /* caminant, la vora del floc i els forats fan de paret: només es cau si es trenca el bloc on ets o si falles un salt */
        c.dx=jx/L*c.v;c.dz=jz/L*c.v;const nx=c.x+c.dx*dt,nz=c.z+c.dz*dt,ok=(x,z)=>solid(at(x,z));{const nt=at(nx,nz);if(c.p.bot&&!c.air&&nt&&nt.s>=3&&Math.random()<.97)jump(c)}if(c.air||ok(nx,nz)||!ok(c.x,c.z))[c.x,c.z]=[nx,nz];else if(ok(nx,c.z))c.x=nx;else if(ok(c.x,nz))c.z=nz}
      if(!c.air)c.drop=0; /* en tornar es cau dret: no es pot sortir del bloc abans de tocar a terra */
      if(c.air&&run&&c.y>0){let q=land(c);if(c.vy<0&&!solid(at(q.x,q.z))){const b=near(q.x,q.z);if(b){const k=Math.min(1,dt/Math.max(dt,q.l));c.x+=(b.x-q.x)*k;c.z+=(b.z-q.z)*k;q=land(c)}}c.mk.visible=true;c.mk.position.set(q.x,.07,q.z)}
      if(c.air){c.vy-=G*dt;c.y+=c.vy*dt;if(c.y<=0){const t=at(c.x,c.z);if(solid(t)&&c.y>-.4){c.y=0;c.vy=0;c.air=false;c.tile=t;c.still=0;hit(t)}else if(c.y<-.4)fall(c)}}
      else{const t=at(c.x,c.z);if(!solid(t)){c.air=true;c.vy=0}else if(t!==c.tile){c.tile=t;c.still=0;hit(t)}else if((c.still+=dt)>3.5){c.still=0;hit(t)}}});
    /* no es travessen; l'empenta no et tira a un forat */
    const al=cs.filter(c=>!c.out&&!(c.wet>0)),nudge=(c,x,z)=>{if(c.air||solid(at(x,z))){c.x=x;c.z=z}};for(let i=0;i<al.length;i++)for(let k=0;k<i;k++){const a=al[i],b=al[k],dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz)||.01;if(d<1.2){const m=(1.2-d)/2/d;nudge(a,a.x-dx*m,a.z-dz*m);nudge(b,b.x+dx*m,b.z+dz*m)}}
    for(let i=fx.length-1;i>=0;i--){const f=fx[i];f.l-=dt;f.m.position.addScaledVector(f.v,dt);f.v.y-=16*dt;if(f.l<=0){S.remove(f.m);fx.splice(i,1)}}
    for(let i=rip.length-1;i>=0;i--){const r=rip[i];r.l-=dt*.8;r.m.scale.setScalar(1+(1-r.l)*4);r.m.material.opacity=r.l*.9;if(r.l<=0){S.remove(r.m);r.m.geometry.dispose();rip.splice(i,1)}}};
  const draw=dt=>{lay();
    for(let i=0;i<SN;i++){sa[i*3+1]-=dt*(1.6+(i%5)*.25);sa[i*3]+=Math.sin(tt*.7+i)*dt*.3;if(sa[i*3+1]<-1.4)sa[i*3+1]=30}sgeo.attributes.position.needsUpdate=true;
    aur.forEach(o=>{const p=o.g.attributes.position.array;for(let i=0;i<p.length;i+=3){const x=o.b[i];p[i+2]=o.b[i+2]+Math.sin(x*.035+tt*.45+o.k*2)*9+Math.sin(x*.09-tt*.3)*3;p[i+1]=o.b[i+1]+Math.sin(x*.05+tt*.6+o.k)*1.5}o.g.attributes.position.needsUpdate=true});
    fans.forEach(f=>{const h=cheer>0?Math.abs(Math.sin(tt*9+f.ph))*.6:Math.abs(Math.sin(tt*2+f.ph))*.06;f.m.position.y=f.y+h;f.m.rotation.z=Math.sin(tt*(cheer>0?10:1.5)+f.ph)*(cheer>0?.2:.05)});
    cs.forEach(c=>{const dn=c.out||c.wet>0;c.g.position.set(c.x,c.y,c.z);c.g.rotation.set(0,c.yaw,0);c.a.step(dt,c.v);c.a.m.spr.air=c.air&&!dn?1:0;c.a.pose(c.cheer>0?'win':dn?'sad':'');if(!dn)c.g.visible=!(c.safe>0&&run&&Math.sin(tt*26)<-.35)});
    if(CA!==C.aspect)enquadra();C.position.set(Math.sin(tt*.12)*1.2,CD*.6,CD*.76+CZ);C.lookAt(0,-1.2,CZ);st.render()};
  const tick=dt=>{step(dt);draw(dt)},SEC=60,clk=clock(st);list.forEach(p=>A.mg(p,{g:'gel',v:2}));hud();
  A.listen((p,d)=>{const c=of.get(p);if(!c)return;if(d.a==='mv'&&Array.isArray(d.v)){c.jx=clamp(+d.v[0]||0,-1,1);c.jz=clamp(+d.v[1]||0,-1,1)}if(d.a==='fire')jump(c)});
  await count(st,tick);run=true;await play(SEC*1000,(dt,el)=>{tick(dt);clk(SEC-el/1000);return cs.filter(c=>!c.out).length>1});run=false;
  /* si els últims cauen alhora, guanyen tots dos */
  const mx=Math.max(...cs.map(c=>c.out?c.tOut:1e9)),al=cs.filter(c=>!c.out||c.tOut===mx);al.forEach(c=>{c.cheer=9;c.jx=c.jz=0});cheer=4;hud();A.stop();A.mgAll(al.map(c=>c.p),{g:'msg',msg:al.length===1?'Has guanyat!':'Has aguantat!'});await play(900,tick);A.sfx('good');
  const off=title(st,`<small>${al.length===1?A.esc(al[0].p.name)+' és l\'últim pingüí dret!':'Temps! Han aguantat '+al.length}</small>`);await play(2000,tick);off();
  const ord=[...cs].sort((a,b)=>(b.out?b.tOut:1e9)-(a.out?a.tOut:1e9)),nth=n=>n+(['','r','n','r','t'][n]||'è'),win=c=>al.includes(c);
  ord.forEach((c,i)=>c.p.mgLabel=win(c)?(al.length===1?'Guanyador':'Dret'):nth(i+1)+' lloc');await results(st,ord.map((c,i)=>({p:c.p,txt:win(c)?(al.length===1?'Guanyador!':'Dret'):nth(i+1)+' lloc'})),3600,tick);return ord.map(c=>c.p)}

/* =============== CADIRES MUSICALS: mentre sona la música es volta; quan para, corre i seu. Cada ronda en cau un (amb dos jugadors, el millor de tres) =============== */
async function cadires(list){
  const THREE=T(),kit=K(),n=list.length,RW=k=>4.4+k*.42,PAS=1.4/* cada engany on caus: un pas més enfora */,FR=RW(n)+PAS*2+.7,st=stage({shadow:FR+9,sky:'#9fdcf7',fog:[60,190],fov:36,sun:[-12,30,18]}),{S,C}=st,SEAT=.78;
  /* ---- plaça de festa major: empedrat, cases, escenari amb altaveus i banderetes ---- */
  {const fl=new THREE.Mesh(new THREE.CircleGeometry(FR,72),new THREE.MeshStandardMaterial({roughness:.95,map:canvasTex(1024,1024,(g,w)=>{g.fillStyle='#d9b98c';g.fillRect(0,0,w,w);const c=w/2;for(let r=c,k=0;r>14;r-=30,k++){const m=Math.max(6,Math.round(r*TAU/46));for(let i=0;i<m;i++){const a=(i+(k%2)/2)/m*TAU,b=TAU/m;g.fillStyle=k%6===2?pick(['#e58a6b','#dd7d60']):pick(['#f3dcb4','#eed3a6','#f7e4c2','#e9cc9d']);g.beginPath();g.arc(c,c,r-2,a+2/r,a+b-2/r);g.arc(c,c,Math.max(1,r-27),a+b-2/r,a+2/r,true);g.closePath();g.fill()}}})}));fl.rotation.x=-Math.PI/2;fl.position.y=.01;fl.receiveShadow=true;S.add(fl);
    const P=kit.Part();{const tx=canvasTex(512,512,(g,w)=>{g.fillStyle='#cdae7e';g.fillRect(0,0,w,w);for(let r=0;r<8;r++)for(let c=0;c<4;c++){g.fillStyle=pick(['#e6cb9c','#e0c292','#ebd3a8','#dcbd8b']);const X=((c+(r%2)/2)*128)%w;for(const o of[0,-w]){g.beginPath();g.roundRect(X+o+2,r*64+2,124,60,7);g.fill()}}for(let i=0;i<2600;i++){g.fillStyle=i%2?'rgba(255,245,215,.2)':'rgba(120,85,45,.13)';g.fillRect(Math.random()*w,Math.random()*w,3,2)}});tx.wrapS=tx.wrapT=THREE.RepeatWrapping;tx.repeat.set(38,38);tx.anisotropy=8;const m=new THREE.Mesh(new THREE.PlaneGeometry(300,300),new THREE.MeshLambertMaterial({map:tx}));m.rotation.x=-Math.PI/2;m.position.y=-.3;m.receiveShadow=true;S.add(m)}P.add(cyl(FR+.5,FR+.7,.3,72),'#c98f5f',[0,-.16,0]);
    const HC=['#ffb27a','#ffe08a','#f58f7c','#9fd8c4','#ffd0b0','#a9c8f0','#f7b7c5'],Z0=-FR-7;
    for(let i=0;i<11;i++){const x=(i-5)*6.1,h=rnd(8,12),z=Z0-3+Math.abs(i-5)*.35,c=HC[i%7];
      P.add(box(6,h,5),c,[x,h/2-.3,z]);P.add(box(6.4,.35,5.6),'#fff3d8',[x,h-.3,z]);P.add(new THREE.CylinderGeometry(.01,4.6,2.2,4),'#d2643f',[x,h+.95,z],{r:[0,Math.PI/4,0],s:[.98,1,.85]});
      for(let f=0;f<2;f++)for(const s of[-1,1]){const wx=x+s*1.45,wy=3.9+f*3;if(wy+1.2>h)continue;P.add(box(1.25,1.8,.12),'#fff8e8',[wx,wy,z+2.52]);P.add(box(.95,1.5,.14),'#4d7fa8',[wx,wy,z+2.56]);for(const q of[-1,1])P.add(box(.5,1.8,.12),kit.tone(['#3d9a7a','#3a6fb0','#b8503f'][i%3],0),[wx+q*.9,wy,z+2.56]);
        if(f===0){P.add(box(2.1,.16,.7),'#8a5a35',[wx,wy-1.05,z+2.85]);for(let q=0;q<5;q++)P.add(kit.ball(7,5),['#ff5a5f','#ffc93c','#ff8fab'][q%3],[wx-.8+q*.4,wy-.82,z+2.95],{s:.24})}}
      P.add(box(1.5,2.6,.16),'#7a4a2c',[x,1,z+2.54])}
    /* escenari */
    const sz=-FR-1.9;P.add(box(9,1,3.4),'#a8683c',[0,.2,sz]);P.add(box(9.3,.18,3.7),'#d9995e',[0,.75,sz]);for(let i=0;i<9;i++)P.add(cone(.52,.75,3),['#ff5a5f','#ffc93c','#2ec4b6'][i%3],[-4.2+i*1.05,.3,sz+1.88],{r:[Math.PI,0,0],s:[1,1,.12]});
    /* fanals i arbres */
    for(const s of[-1,1]){const x=s*(FR+1.6);P.add(cyl(.12,.17,7,10),'#3b4a5c',[x,3.2,-FR*.55]);P.add(kit.ball(12,9),'#fff1b8',[x,6.9,-FR*.55],{s:.45});P.add(cyl(.12,.17,7,10),'#3b4a5c',[s*5.4,3.2,sz-.4]);tree(P,s*(FR+5),-.3,-FR*.2,1.25,s>0?1:0);tree(P,s*(FR+7),-.3,-FR*.75,1.5,2)}
    /* banderetes de pal a pal */
    const str=(a,b,sag)=>{const A3=new THREE.Vector3(...a),B3=new THREE.Vector3(...b),m=Math.round(A3.distanceTo(B3)/.75),at=u=>{const v=A3.clone().lerp(B3,u);v.y-=Math.sin(u*Math.PI)*sag;return v};P.add(kit.tube(Array.from({length:9},(_,i)=>{const v=at(i/8);return[v.x,v.y,v.z,.03]}),{seg:5}),'#5b4636');for(let i=1;i<m;i++){const v=at(i/m);P.add(cone(.27,.6,3),['#ff5a5f','#ffc93c','#2ec4b6','#3a86ff','#ff8fab'][i%5],[v.x,v.y-.32,v.z],{r:[Math.PI,0,0],s:[1,1,.15]})}};
    str([-FR-1.6,6.6,-FR*.55],[-5.4,6.6,sz-.4],1);str([5.4,6.6,sz-.4],[FR+1.6,6.6,-FR*.55],1);str([-5.4,6.6,sz-.4],[5.4,6.6,sz-.4],.9);
    S.add(P.mesh())}
  /* altaveus: el con batega mentre hi ha música */
  const cones=[];for(const s of[-1,1]){const P=kit.Part();P.add(box(1.7,3,1.3),'#2b3440',[0,1.5,0]);P.add(box(1.5,2.8,.06),'#3d4a5a',[0,1.5,.66]);const m=P.mesh();m.position.set(s*3.2,.84,-FR-2.1);S.add(m);for(const[y,r]of[[.95,.6],[2.2,.38]]){const Q=kit.Part();Q.add(new THREE.CylinderGeometry(r,r*.45,.25,24),'#ff5a5f',[0,0,0],{r:[Math.PI/2,0,0]});Q.add(kit.ball(12,9),'#fff3d8',[0,0,.08],{s:r*.36});const c=Q.mesh();c.position.set(0,y,.72);m.add(c);cones.push(c)}}
  /* notes que volen des dels altaveus */
  const ntx=['♪','♫'].map(t=>canvasTex(128,128,g=>{g.font='900 104px sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineWidth=14;g.lineJoin='round';g.strokeStyle='#1f2d3d';g.strokeText(t,64,66);g.fillStyle='#fff';g.fillText(t,64,66)})),NC=['#ffd166','#ff8fab','#7ee0d2','#9cc4ff'],
    notes=Array.from({length:14},(_,i)=>{const m=new THREE.Sprite(new THREE.SpriteMaterial({map:ntx[i%2],color:NC[i%4],transparent:true,depthWrite:false,toneMapped:false}));m.visible=false;S.add(m);return{m,l:0}});
  /* ---- cadires ---- */
  const CC=['#ff5a5f','#3a86ff','#ffb400','#2ec4b6','#b06cff'],spot=(i,k)=>{if(k===1)return[0,0,0];const a=i/k*TAU+(k===2?0:Math.PI/2),r=.75+k*.24;return[Math.cos(a)*r,Math.sin(a)*r,Math.atan2(Math.cos(a),Math.sin(a))]};
  const mkChair=(i,k)=>{const P=kit.Part(),c=CC[i%5],w='#a9693d';P.add(box(1.16,.14,1.06),c,[0,SEAT-.07,0]);for(const x of[-1,1]){P.add(cyl(.065,.055,SEAT-.1,8),w,[x*.48,(SEAT-.1)/2,.42]);P.add(cyl(.065,.055,1.95,8),w,[x*.48,.97,-.46])}for(const y of[1.18,1.5,1.82])P.add(box(.98,.17,.08),y>1.7?c:w,[0,y,-.46]);const m=P.mesh(),[x,z,yaw]=spot(i,k);m.position.set(x,9,z);m.rotation.y=yaw;S.add(m);return{m,x,z,yaw,by:null,t:-.12*i,y:9,off:0}};
  let chairs=[];
  const cs=list.map((p,i)=>{const a=actor(S,A.charOf(p),{}),col=p.color||'#3a86ff',g=a.g,h=i/n*TAU+Math.PI/2;
    const rg=new THREE.Mesh(new THREE.RingGeometry(.7,.92,32),new THREE.MeshBasicMaterial({color:col}));rg.rotation.x=-Math.PI/2;rg.position.y=.05;g.add(rg);
    const nm=tag(p.name,{bg:col,col:'#fff',h:.75});nm.position.y=3.7;g.add(nm);
    /* estrelletes de marejat: una per ensopegada */
    const sg=new THREE.Group(),sm=new THREE.MeshBasicMaterial({color:'#ffd21f'});for(let q=0;q<2;q++){const s=new THREE.Mesh(new THREE.OctahedronGeometry(.19),sm);s.position.set(q?-.75:.75,0,0);s.scale.y=1.5;sg.add(s)}sg.position.y=3;g.add(sg);
    return{p,a,g,rg,nm,sg,x:Math.cos(h)*RW(n),z:Math.sin(h)*RW(n),y:0,yaw:0,jx:0,jz:0,kx:0,kz:0,v:0,slot:h,trip:0,seat:null,out:false,wins:0,cheer:0,tr:0,sk:rnd(.82,.93),flop:0}}),of=new Map(cs.map(c=>[c.p,c]));
  st.add(`<div class="scb">${cs.map((c,i)=>`<div class="pill" id="py${i}" style="font-size:26px">${A.headHTML(c.p,54)}<span></span></div>`).join('')}</div>`);
  const hud=()=>cs.forEach((c,i)=>{const e=$('#py'+i);if(e){e.lastElementChild.textContent=c.out?'fora':n===2&&c.wins?'★'.repeat(c.wins):'';e.style.opacity=c.out?.35:1}});
  const fm={},fx=[],bg=kit.ball(10,8),puff=(x,y,z,c,k)=>{for(let i=0;i<k;i++){const m=new THREE.Mesh(bg,fm[c]||(fm[c]=new THREE.MeshBasicMaterial({color:c})));m.userData.keep=1;m.position.set(x,y,z);m.scale.setScalar(rnd(.08,.2));S.add(m);fx.push({m,v:new THREE.Vector3(rnd(-3,3),rnd(2,5),rnd(-3,3)),l:rnd(.3,.6)})}};
  /* mode: 'volta' (sona la música), 'corre' (ha parat) o '' (entre rondes) */
  let mode='',snd=false,dir=1,tempo=1,vol=1,tt=0,zoom=0,nt=0,VR=RW(n)+1.2;const live=()=>cs.filter(c=>!c.out);
  const music=v=>{snd=v;if(window.Sfx&&Sfx.hold)Sfx.hold(!v)},warp=(r,v)=>{tempo=r;vol=v;if(window.Sfx&&Sfx.warp)Sfx.warp(r,v)};
  /* ---- enganys: la música no calla mai si no és de debò. Qui es mou abans d'hora cau de cul i volta un pas més enfora fins al final de la ronda (màxim dos) ----
     cada engany torna true si aquest cop acaba en parada de debò (fi: probabilitat que passi) */
  const bite=(k,a,b)=>live().forEach(c=>{if(c.p.bot&&!c.trip&&Math.random()<k)setTimeout(()=>{if(mode==='volta'&&!c.out)c.jx=1},rnd(a,b))}),
    /* porta la velocitat i el volum fins a (r,v) en ms */
    llisca=(r,v,ms)=>{const r0=tempo,v0=vol;return play(ms,(dt,el)=>{const u=Math.min(1,el/ms);warp(lerp(r0,r,u),lerp(v0,v,u));tick(dt)})},
    TR={
      apaga:async fi=>{bite(.2,900,2300);await llisca(.2,.4,rnd(1300,2100));await wait(rnd(250,1000));if(Math.random()<fi)return true;await llisca(1,1,350)}, /* s'alenteix fins que gairebé es para */
      ratlla:async()=>{bite(.16,200,700);for(let i=int(2,3);i--;){warp(.3,.9);await wait(rnd(150,260));warp(1,1);await wait(rnd(180,320))}}, /* frenades curtes, com un disc ratllat */
      accelera:async fi=>{bite(.14,1300,2800);await llisca(1.8,1,rnd(1900,3000));await wait(rnd(200,900));if(Math.random()<fi)return true;await llisca(1,1,300)}, /* cada cop més de pressa */
      lluny:async()=>{bite(.18,900,1700);await llisca(1,.06,700);await wait(rnd(800,1700));await llisca(1,1,300)}}, /* gairebé no se sent, però els altaveus encara bateguen */
    /* quants enganys pot tenir cada ronda [mínim, màxim]; a partir de la segona, de tant en tant cap, perquè no es puguin comptar */
    LV=[[1,1],[1,2],[2,3],[2,4]];
  const sit=(c,h)=>{c.seat=h;h.by=c;c.x=h.x;c.z=h.z;c.yaw=h.yaw;c.kx=c.kz=c.v=c.trip=0;c.y=.5;h.t=0;h.sq=1;A.sfx('ready');puff(h.x,SEAT,h.z,'#ffffff',7);A.mg(c.p,{g:'buzz'})};
  const free=()=>chairs.filter(h=>!h.by),near=(c,L)=>L.reduce((b,h)=>{const d=Math.hypot(h.x-c.x,h.z-c.z);return!b||d<b.d?{h,d}:b},null);
  const turn=(c,w,dt,k)=>{c.yaw+=Math.atan2(Math.sin(w-c.yaw),Math.cos(w-c.yaw))*Math.min(1,dt*(k||14))};
  const think=(c,dt)=>{ /* els bots triguen a reaccionar, com tothom, i volten les cadires si els fan nosa */
    if(c.wait>0){c.wait-=dt;c.jx=c.jz=0;return}const q=near(c,free());if(!q){c.jx=c.jz=0;return}
    let dx=q.h.x-c.x,dz=q.h.z-c.z;const r=Math.hypot(c.x,c.z),df=Math.atan2(q.h.z,q.h.x)-Math.atan2(c.z,c.x),da=Math.atan2(Math.sin(df),Math.cos(df));
    if(chairs.length>1&&Math.abs(da)>.7&&r<4){const s=Math.sign(da);dx=-c.z*s+c.x*.25;dz=c.x*s+c.z*.25}
    const d=Math.hypot(dx,dz)||1;c.jx=dx/d*c.sk;c.jz=dz/d*c.sk};
  const step=dt=>{tt+=dt;const al=live();
    cs.forEach(c=>{c.cheer=Math.max(0,c.cheer-dt);c.v=0;
      if(c.out){ /* cau de cul i després se'n va a la vora, a mirar */
        if(c.flop>0){c.flop-=dt;return}if(c.goal){const dx=c.goal[0]-c.x,dz=c.goal[1]-c.z,d=Math.hypot(dx,dz);if(d>.15){c.v=Math.min(6,d*4);c.x+=dx/d*c.v*dt;c.z+=dz/d*c.v*dt;turn(c,Math.atan2(dx,dz),dt)}else turn(c,Math.atan2(-c.x,-c.z),dt,6)}return}
      if(c.seat){c.y+=(0-c.y)*Math.min(1,dt*12);return}
      c.trip=Math.max(0,c.trip-dt);const j=Math.min(1,Math.hypot(c.jx,c.jz)),f=Math.exp(-5*dt);
      if(mode==='volta'){
        /* moure el joystick mentre sona la música: cau de cul, i no s'aixeca fins que el deixa anar */
        if(j>.45){if(!c.trip){c.tr++;A.sfx('cop');puff(c.x,.3,c.z,'#e9cc9d',9);A.mg(c.p,{g:'buzz'})}c.trip=1;if(c.p.bot)c.jx=c.jz=0}
        if(!c.trip){const R=RW(al.length)+PAS*Math.min(2,c.tr),tx=Math.cos(c.slot)*R,tz=Math.sin(c.slot)*R,dx=tx-c.x,dz=tz-c.z,d=Math.hypot(dx,dz);if(d>.02){c.v=Math.min(5.5,d/Math.max(dt,.001));c.x+=dx/d*c.v*dt;c.z+=dz/d*c.v*dt;turn(c,Math.atan2(dx,dz),dt,10)}}}
      else if(mode==='corre'&&!c.trip){
        if(c.p.bot)think(c,dt);
        const l=Math.hypot(c.jx,c.jz);if(l>.12){const k=Math.min(1,l);c.v=6*k*(Math.hypot(c.kx,c.kz)>2?.3:1);c.x+=c.jx/l*c.v*dt;c.z+=c.jz/l*c.v*dt;turn(c,Math.atan2(c.jx,c.jz),dt,18)}}
      c.x+=c.kx*dt;c.z+=c.kz*dt;c.kx*=f;c.kz*=f;const r=Math.hypot(c.x,c.z),L=FR-.6;if(r>L){c.x*=L/r;c.z*=L/r}});
    if(mode==='volta')al.forEach(c=>c.slot+=dir*dt*.42*tempo);
    if(mode==='corre'){A.shuffle(al).forEach(c=>{if(c.seat||c.trip)return;const q=near(c,free());if(q&&q.d<.95)sit(c,q.h)})}
    /* els cossos no es travessen; si hi vas corrent, empenys */
    if(mode){for(let i=0;i<al.length;i++)for(let k=0;k<i;k++){const a=al[i],b=al[k];if(a.seat||b.seat)continue;const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz)||.01;if(d<1.15){const m=(1.15-d)/2/d;a.x-=dx*m;a.z-=dz*m;b.x+=dx*m;b.z+=dz*m;
          if(mode==='corre'&&tt-(a.bT||0)>.5&&tt-(b.bT||0)>.5&&a.v+b.v>4){a.bT=b.bT=tt;const q=a.v+b.v;a.kx-=dx/d*7*b.v/q;a.kz-=dz/d*7*b.v/q;b.kx+=dx/d*7*a.v/q;b.kz+=dz/d*7*a.v/q;A.sfx('cop');puff((a.x+b.x)/2,1.3,(a.z+b.z)/2,'#ffffff',7);[a,b].forEach(c=>A.mg(c.p,{g:'buzz'}))}}}
      al.forEach(c=>{if(!c.seat)chairs.forEach(h=>{if(!h.by&&mode==='corre'&&!c.trip)return;const dx=c.x-h.x,dz=c.z-h.z,d=Math.hypot(dx,dz)||.01;if(d<1.15){c.x=h.x+dx/d*1.15;c.z=h.z+dz/d*1.15}})})}
    for(let i=fx.length-1;i>=0;i--){const f=fx[i];f.l-=dt;f.m.position.addScaledVector(f.v,dt);f.v.y-=14*dt;if(f.l<=0){S.remove(f.m);fx.splice(i,1)}}};
  const draw=dt=>{
    chairs.forEach(h=>{h.t+=dt;if(h.off){h.y+=h.off*dt*14;h.m.rotation.y+=dt*9;h.m.position.y=h.y;return}const u=clamp(h.t/.4,0,1);if(h.y>0){h.y=9*(1-u*u);if(u===1){h.y=0;h.sq=1;h.t=0;puff(h.x,.15,h.z,'#f3dcb4',5);A.sfx('hop')}}h.sq=Math.max(0,(h.sq||0)-dt*3.2);const q=Math.sin(h.sq*9)*h.sq*.16;h.m.scale.set(1+q,1-q,1+q);h.m.position.set(h.x,h.y,h.z)});
    cones.forEach((c,i)=>c.scale.setScalar(1+(snd?Math.abs(Math.sin(tt*7+i))*.16*tempo:0)));
    if(snd&&(nt-=dt)<=0){nt=.22;const o=notes.find(o=>o.l<=0);if(o){const s=Math.random()<.5?-1:1;o.l=1.8;o.m.position.set(s*3.2+rnd(-.5,.5),3,-FR-1.2);o.vx=s*rnd(.2,1.6);o.ph=rnd(0,6)}}
    notes.forEach(o=>{if(snd)o.l-=dt;else if(o.l>0)o.l-=dt*5;o.m.visible=o.l>0;if(!o.m.visible)return;const k=1.8-o.l;o.m.position.x+=(o.vx+Math.sin(tt*4+o.ph))*dt;o.m.position.y+=dt*1.7;o.m.position.z+=dt*.8;o.m.scale.setScalar(Math.min(1,k*4,o.l*2)*1.1+.001)});
    cs.forEach(c=>{const z=c.a.m.lift.scale.y,sq=c.seat?SEAT-.5*z+.12+c.y:0;c.g.position.set(c.x,Math.max(0,sq),c.z);c.rg.visible=c.nm.visible=!c.out;c.sg.rotation.y=tt*4;c.sg.children.forEach((s,i)=>s.visible=!c.out&&!c.seat&&c.tr>i);c.rg.position.y=.05-c.g.position.y;
      c.dn=(c.dn||0)+((c.trip>.2?1:0)-(c.dn||0))*Math.min(1,dt*14);const dn=!c.out&&!c.seat?c.dn:c.out&&c.flop>0?clamp((1.5-c.flop)*4-1,0,1)*Math.min(1,c.flop*4):0;
      c.g.rotation.set(0,c.yaw,0);c.a.step(dt,c.v);
      c.a.pose(c.trip>0?'tied':c.cheer>0?'win':c.seat?'sit':c.out?(c.flop>0?'tied':'sad'):'');
      /* assegut a la cadira o a terra: cames endavant */
      const w=c.a.m.head.wear,s=c.seat?1:dn;if(s>0&&!w.horse)w.legs.forEach((l,i)=>{l.rotation.x=-1.4*s;l.rotation.z=(i?1:-1)*.14*s});if(!c.seat&&dn>.01)c.a.m.root.position.y=-.36*z*dn});
    const k=Math.tan(C.fov*Math.PI/360),al=live(),vr=RW(al.length)+PAS*Math.max(0,...al.map(c=>Math.min(2,c.tr)))+1.2; /* la càmera segueix la rotllana: com menys en queden, més a prop */VR+=(vr-VR)*Math.min(1,dt*1.5);const q=lerp(VR,FR,ease(zoom)),D=Math.max((q+1.2)/k/C.aspect,q*.96/k)*(1-.42*ease(zoom));C.position.set(Math.sin(tt*.15)*1.2,D*.58+zoom*.8,D*.82);C.lookAt(0,.6+zoom*.9,-1.2*(1-zoom));st.render()};
  const tick=dt=>{step(dt);draw(dt)},wait=ms=>play(ms,tick);
  const setup=k=>{chairs.forEach(h=>S.remove(h.m));chairs=Array.from({length:k},(_,i)=>mkChair(i,k));const al=live();al.sort((a,b)=>Math.atan2(a.z,a.x)-Math.atan2(b.z,b.x));const b0=al.length?Math.atan2(al[0].z,al[0].x):0;al.forEach((c,i)=>{c.slot=b0+i/al.length*TAU;c.seat=null;c.trip=c.tr=0;c.y=0})};
  const pad=()=>live().forEach(c=>{c.jx=c.jz=0;A.mg(c.p,{g:'golf'})});
  const order=[];hud();setup(n-1);
  A.listen((p,d)=>{const c=of.get(p);if(c&&d.a==='mv'&&Array.isArray(d.v)){c.jx=clamp(+d.v[0]||0,-1,1);c.jz=clamp(+d.v[1]||0,-1,1)}});
  if(MG3D.q<1&&window.Sfx&&!window.__bgm)Sfx.mg('cadires'); /* a la sala de proves no hi ha cap música posada */
  try{
    cadires.st=st;music(false);pad();await count(st,tick); /* comença en silenci: es posen a voltar quan sona la música */
    for(let r=1;;r++){
      const k=live().length,last=k===2;if(r>1){pad();await wait(900)}
      dir=r%2?1:-1;live().forEach(c=>{c.jx=c.jz=0});mode='volta';music(true);
      {const lv=MG3D.q<1?1:Math.min(3,r-1+(n<4&&r>1?1:0)),k=lv&&Math.random()<.12?0:int(...LV[lv]);let ant='';await wait(rnd(1800,5000));
        for(let q=0;q<k;q++){const fi=q===k-1;ant=pick(Object.keys(TR).filter(x=>x!==ant));if(await TR[ant](fi?.5:.15))break;
          /* després d'un engany sempre hi ha temps d'aixecar-se abans que pari de debò */
          await wait(fi?rnd(1300,3400):rnd(900,2600))}}
      music(false);warp(1,1);mode='corre';live().forEach(c=>{c.wait=rnd(.3,.62)});let off=null,late=0;
      await play(8000,(dt,el)=>{tick(dt);if(!off&&el>950){off=title(st,'Seieu!');$('#s3 .ttl3').style.top='15%';A.sfx('go')}if(off&&!late&&el>1700){late=1;off()}return free().length>0});
      /* si ningú no hi arriba (mòbils aturats), seu qui és més a prop */
      while(free().length){const L=live().filter(c=>!c.seat).map(c=>({c,q:near(c,free())})).sort((a,b)=>a.q.d-b.q.d);if(L.length<2)break;sit(L[0].c,L[0].q.h)}
      mode='';if(off&&!late)off();const lo=live().find(c=>!c.seat);if(!lo)break;live().forEach(c=>{if(c.seat)c.cheer=1.8});
      const seated=live().filter(c=>c.seat);let done=last;if(n===2){seated[0].wins++;done=seated[0].wins===2||MG3D.q<1}
      const fora=n!==2||done;lo.trip=0;lo.kx=lo.kz=0;
      if(fora){lo.out=true;lo.flop=1.5;order.unshift(lo);const i=order.length-1;lo.goalN=[(i%2?1:-1)*(FR-.2-Math.floor(i/2)*.1)*.98,-FR*.3+Math.floor(i/2)*2.1];A.mg(lo.p,{g:'msg',msg:done?'Segon! Mira la tele':'T\'has quedat sense cadira! Mira la tele'})}
      hud();if(fora)setTimeout(()=>A.sfx('bad'),350);else A.sfx('good');
      const t2=title(st,`<small>${fora?A.esc(lo.p.name)+' es queda sense cadira!':'Punt per a '+A.esc(seated[0].p.name)+'!'}</small>`);$('#s3 .ttl3').style.top='16%';await wait(1700);t2();if(fora)lo.goal=lo.goalN;
      if(done||MG3D.q<1)break;
      /* s'aixequen, vola una cadira i les altres es recol·loquen */
      if(n!==2){const h=pick(chairs);seated.forEach(c=>{const r=Math.hypot(c.x,c.z)||1;c.seat=null;c.y=0;const a=r>.1?Math.atan2(c.z,c.x):0;c.x=Math.cos(a)*(r+1.3);c.z=Math.sin(a)*(r+1.3)});chairs.forEach(q=>q.by=null);h.off=1;A.sfx('whoosh');await wait(600)}
      else{const c=seated[0];c.seat=null;c.y=0;c.z+=1.3}
      setup(n===2?1:chairs.length-1)}
  }finally{if(cadires.st===st){warp(1,1);music(true)}} /* passi el que passi, la música torna (si no és que ja ha començat una altra partida: la prova acaba quan la de debò ja compta enrere) */
  const rest=live().sort((a,b)=>!!b.seat-!!a.seat),ord=[...rest,...order];A.stop();const w=ord[0];
  if(!(MG3D.q<1)){w.cheer=9;A.mg(w.p,{g:'msg',msg:'Has guanyat!'});rest.slice(1).forEach(c=>A.mg(c.p,{g:'msg',msg:'Mira la tele'}));A.sfx('win');const off=title(st,`<small>${A.esc(w.p.name)} guanya la cadira!</small>`);$('#s3 .ttl3').style.top='14%';await play(2300,dt=>{zoom=Math.min(1,zoom+dt*1.6);tick(dt)});off()}
  const nth=k=>k+(['','r','n','r','t'][k]||'è');ord.forEach((c,i)=>c.p.mgLabel=i?nth(i+1)+' lloc':'Guanyador');
  await results(st,ord.map((c,i)=>({p:c.p,txt:i?nth(i+1)+' lloc':'Guanyador!'})),3600,tick);return ord.map(c=>c.p)}

/* =============== PICA PARET: mentre l'ogre pica es corre; quan es gira, a qui encara es mou li llança un tronc: o el salta just a temps o se l'emporta rodolant a la sortida. Com més a prop de la paret són, més s'enfada. Guanya qui toca la paret primer o, als 60 segons, qui hi és més a prop =============== */
async function pica(list){
  const THREE=T(),kit=K(),n=list.length,L=75,VM=3.8,SECS=60,PR0=MG3D.q<1,st=stage({fog:[80,210],sky:'#a9e0f7',fov:38}),{S,C}=st;
  /* carrils a banda i banda: el mig queda lliure perquè sempre es vegi l'ogre */
  const lane=i=>(i%2?1:-1)*(2.9+Math.floor(i/2)*1.95),HW=2.9+Math.floor((n-1)/2)*1.95+1.5,WX=HW+4;
  {const P=kit.Part();lawn(S,320,260,0,-.04,-60);P.add(box(HW*2+.7,.05,L+12),'#c99b62',[0,-.02,-L/2+4]);P.add(box(HW*2,.06,L+12),'#ecc98f',[0,0,-L/2+4]);
    /* pedretes del camí, línia de sortida i ratlles cada 10 metres */
    for(let i=0;i<90;i++)P.add(kit.ball(7,5),pick(['#dcb67a','#f5d9a6','#cfa86e']),[rnd(-HW+.3,HW-.3),.03,rnd(-L,8)],{s:[rnd(.12,.34),.04,rnd(.1,.26)]});
    {const c=Math.round(HW*2),w=HW*2/c;for(let i=0;i<c;i++)for(let k=0;k<2;k++)P.add(box(w,.02,.4),(i+k)%2?'#1f2d3d':'#ffffff',[-HW+(i+.5)*w,.045,-1+k*.4])}
    for(let m=10;m<L;m+=10)P.add(box(HW*2,.02,.16),'#fff3d8',[0,.045,-m]);
    for(let i=0;i<52;i++){const s=i%2?1:-1,z=10-i*1.75;(i%3?tree:pine)(P,s*(HW+rnd(3,6.5)),0,z,rnd(.9,1.5),i,i>18)}
    for(let i=0;i<46;i++)(i%2?tree:pine)(P,(i%2?1:-1)*(HW+rnd(9,36)),0,rnd(-L-30,6),rnd(1.2,2.2),i,1);
    for(let i=0;i<90;i++){const x=(i%2?1:-1)*(HW+rnd(.6,2.6)),z=rnd(-L,8);if(i%4)P.add(cone(.1,.5,4),'#5fae3e',[x,.2,z],{r:[rnd(-.3,.3),0,rnd(-.3,.3)]});else{P.add(cyl(.025,.025,.4,5),'#4c9a3a',[x,.2,z]);P.add(kit.ball(7,5),pick(['#ff6b8a','#ffd166','#ffffff','#c77dff']),[x,.45,z],{s:.14})}}
    for(let i=0;i<9;i++)P.add(kit.ball(22,12),hillC(i),[-72+i*18,-5,-L-52-(i%3)*9],{s:[22,rnd(16,30),14]});
    /* la paret: carreus de pedra, merlets i dues torres amb bandera */
    const WZ=-L-1.6,H=8.2,ST=['#b9b3a6','#c7c1b3','#aaa497','#d0cabc'];P.add(box(WX*2,H,1.6),'#8d877b',[0,H/2,WZ]);
    for(let r=0;r<7;r++)for(let c=-1;c<WX;c++){const w=2,x=-WX+c*w+(r%2)+w/2;if(x<-WX+.6||x>WX-.6)continue;P.add(box(w-.12,1.05,.2),ST[(r*3+c*5+20)%4],[x,.62+r*1.16,WZ+.86])}
    for(let x=-WX+1;x<=WX-.5;x+=2.4)P.add(box(1.3,1.2,1.8),'#b9b3a6',[x,H+.6,WZ]);
    for(const s of[-1,1]){P.add(cyl(2.3,2.6,11.5,18),'#c2bcae',[s*(WX+1.4),5.75,WZ]);P.add(cyl(2.75,2.5,1,18),'#aaa497',[s*(WX+1.4),11.6,WZ]);P.add(cone(2.9,3.6,18),'#d2643f',[s*(WX+1.4),13.9,WZ]);P.add(cyl(.07,.07,2.4,6),'#5b4636',[s*(WX+1.4),16.6,WZ]);P.add(box(1.5,.8,.06),'#ffc93c',[s*(WX+1.4)+.8,17.3,WZ])}
    S.add(P.mesh());for(let i=0;i<8;i++)cloud(S,-60+i*17,24+(i%3)*5,-L-55,3+i%3)}
  /* ---- l'ogre: peces i moviments del de l'illa ---- */
  const o=Fig.ogre(),OS=.31,OZ=-L+2.7;o.g.scale.setScalar(OS);o.g.position.z=OZ;S.add(o.g);{const b=blob(3);b.position.set(0,.06,OZ);S.add(b)}
  const HIT=[-1.5,-.35,.1,-.5,1.35],UP=[-2.75,-.75,.05,-.6,2.2],REST=[-.35,-1.1,.1,-.35,.92],ROAR=[-2.9,-.3,-2.3,-.6,3];let ps=[...REST];
  const arm=(p,k)=>{ps=ps.map((v,i)=>lerp(v,p[i],k));o.arms[1].rotation.x=ps[0];o.el[1].rotation.x=ps[1];o.arms[0].rotation.x=ps[2];o.el[0].rotation.x=ps[3];o.club.rotation.x=ps[4]};
  const sign=(t,bg,col)=>{const q=tag(t,{bg,col,h:3});q.position.set(0,11.2,OZ);q.visible=false;S.add(q);return q},qm=sign('?','#ffd166'),em=sign('!','#ff5a5f','#fff'),zz=sign('Zzz…','#cfe3ff'),gr=sign('Grrr!','#d62828','#fff');
  /* l'ogre es posa vermell: materials propis, perquè els de l'illa no canviïn */
  const om=new Map();o.g.traverse(q=>{if(!q.isMesh)return;if(!om.has(q.material)){const w=q.material.clone();w.userData={c:w.color.clone(),e:w.emissive&&w.emissive.clone()};if(w.emissive)w.emissiveIntensity=1;om.set(q.material,w)}q.material=om.get(q.material)});const RED=new THREE.Color(1,.2,.3),tc=new THREE.Color();
  /* el tronc: JD = durada del salt, JW = marge a banda i banda del punt més alt (el tronc és gros: només s'hi passa per sobre quan els peus ja són per damunt).
     JLAG = retard normal d'una tele: es descompta, i el del mòbil també, perquè compti el moment en què s'ha tocat. Amb pols normal se salva més o menys la meitat (ho vol en Jan: difícil, però no tant) */
  const JD=.42,JW=.075,JLAG=.06,JH=1.85,mkLog=()=>{const P=kit.Part();P.add(cyl(.76,.76,1.6,18),'#8a5a35',[0,0,0],{r:[0,0,Math.PI/2]});for(const s of[-1,1]){P.add(cyl(.66,.66,.05,18),'#e9c48d',[s*.8,0,0],{r:[0,0,Math.PI/2]});P.add(cyl(.4,.4,.06,16),'#cf9f63',[s*.81,0,0],{r:[0,0,Math.PI/2]});P.add(cyl(.17,.17,.07,12),'#a8733f',[s*.82,0,0],{r:[0,0,Math.PI/2]})}
    for(let i=0;i<9;i++){const a=i/9*TAU;P.add(box(rnd(.7,1.4),.07,.12),i%2?'#6b4226':'#9c6a40',[rnd(-.1,.1),Math.cos(a)*.76,Math.sin(a)*.76],{r:[a,0,0]})}P.add(cyl(.14,.17,.34,8),'#7a4e2c',[.3,.85,0]);const q=P.mesh();q.castShadow=true;S.add(q);return q};
  /* ---- jugadors ---- */
  const cs=list.map((p,i)=>{const a=actor(S,A.charOf(p)),col=p.color||'#3a86ff',g=a.g,x=lane(i);
    const rg=new THREE.Mesh(new THREE.RingGeometry(.7,.92,32),new THREE.MeshBasicMaterial({color:col}));rg.rotation.x=-Math.PI/2;rg.position.y=.07;g.add(rg);
    const nm=tag(p.name,{bg:col,col:'#fff',h:.62});nm.position.y=3.6;g.add(nm);const ex=tag('!',{bg:'#ff5a5f',col:'#fff',h:1.3});ex.position.y=4.8;ex.visible=false;g.add(ex);const sv=tag('Salvat!',{bg:'#a5ec8f',h:.85});sv.position.y=4.7;sv.visible=false;g.add(sv);
    return{p,a,g,rg,nm,ex,sv,x,off:1e15,log:null,nc:0,sh:0,d:0,v:0,on:false,held:false,fly:null,stun:0,dust:0,br:0,cheer:0,goAt:rnd(.1,.45),stopAt:1e9}}),of=new Map(cs.map(c=>[c.p,c]));
  /* barra de dalt: per on va cadascú, encara que sigui lluny */
  const bar=st.add('<div style="position:absolute;left:50%;top:26px;width:min(56%,900px);height:18px;transform:translateX(-50%);background:#fff8e8;border:4px solid #1f2d3d;border-radius:99px;box-shadow:0 4px 0 rgba(31,45,61,.35)"><div style="position:absolute;right:-20px;top:50%;transform:translateY(-50%);width:26px;height:46px;border:4px solid #1f2d3d;border-radius:6px;background:repeating-linear-gradient(#b9b3a6 0 9px,#7f796d 9px 12px)"></div></div>');
  cs.forEach(c=>{bar.insertAdjacentHTML('beforeend',`<div style="position:absolute;top:50%;left:0;transform:translate(-50%,-50%)">${A.headHTML(c.p,40)}</div>`);c.hd=bar.lastElementChild});
  const fm={},fx=[],bg=kit.ball(8,6),puff=(x,y,z,c,k,s)=>{for(let i=0;i<k;i++){const m=new THREE.Mesh(bg,fm[c]||(fm[c]=new THREE.MeshBasicMaterial({color:c})));m.userData.keep=1;m.position.set(x,y,z);m.scale.setScalar(rnd(.08,.2)*(s||1));S.add(m);fx.push({m,v:new THREE.Vector3(rnd(-3,3),rnd(1.5,5),rnd(-1,4)),l:rnd(.3,.6)})}};
  /* ---- torns de l'ogre: pica → gest → gira → mira → torna. I les trampes (en Jan vol que enganyi molt):
     finta: el mateix gest, però només gira mig cap i no enxampa ningú · pausa: es queda amb la porra enlaire, i o continua picant o es gira de cop
     sobtat: es gira a mig picar, sense gest · retorn: fa com que ja torna a picar i es torna a girar.
     Quan no avisa, gira més a poc a poc (.47 s): amb bons reflexos encara es pot parar a temps ----
     nivell: [cops mín., cops màx., ritme ràpid, ritme lent, durada del gest, fintes, pauses, sobtats, retorns] */
  const LV=[[4,7,.42,.6,.52,.2,.25,0,.15],[2,7,.3,.68,.42,.32,.35,.2,.28],[1,8,.22,.78,.34,.4,.4,.3,.38]];
  let tt=0,run=false,win=null,zoom=0,s='pica',t=0,dur=0,hits=0,gap=.5,gk=1,hp=0,first=true,look=0,yaw=Math.PI,roar=0,lv=LV[0],rage=0,grr=0,again=false,dbl=false,quick=0,hot=0,pau=-1,ret=0,tr='';
  const mood=()=>{const q=Math.max(...cs.map(c=>c.fly?0:c.d))/L,v=q<1/3?0:q<2/3?1:2;if(v>rage&&run&&!PR0){grr=1.1;A.sfx('rumble')}rage=v},
    /* enfadat: a vegades es torna a girar de seguida; furiós: a més, fa veure que s'adorm */
    next=()=>{mood();if(again){again=false;chop();hits=1;gap=.42;gk=1;quick=.36;return}if(rage===2&&Math.random()<.3){to('dorm',rnd(1.3,2.8));quick=.32;return}chop()},
    chop=()=>{lv=LV[PR0?1:tt<13?0:tt<30?1:2];s='pica';t=0;hits=int(lv[0],lv[1]);gap=rnd(lv[2],lv[3]);gk=pick([1,1,.88,1.12]);if(hits*gap<.9)hits=Math.ceil(.9/gap);hp=0;
      /* on farà la trampa, si en fa: a partir del segon cop */
      pau=!first&&hits>2&&Math.random()<lv[6]?int(1,hits-2):-1;tr=!first&&Math.random()<lv[7]?'sobtat':''},
    sobte=()=>{to('gira',.47);botsStop(.12);quick=0},
    to=(k,d)=>{s=k;t=0;dur=d},seen=()=>s==='mira'&&t>.2,
    botsStop=k=>cs.forEach(c=>{if(c.p.bot){c.stopAt=tt+(Math.random()<.16?rnd(.75,1.15):k?rnd(k,.42):rnd(.2,lv[4]+.05));c.goAt=1e9}}),botsGo=()=>cs.forEach(c=>{if(c.p.bot){c.goAt=tt+rnd(.15,.6);c.stopAt=1e9}});
  const brain=dt=>{t+=dt;
    if(s==='pica'){hp+=dt/gap;if(hp>=1){hp-=1;hits--;gap=clamp(gap*gk,.2,.85);A.sfx('cop');puff(1.2,4.4,-L-.5,'#d0cabc',5,1.6);
      if(hits<=0){if(tr&&!quick)sobte();else{to('gest',quick||lv[4]);botsStop()}}else if(hits===pau){pau=-1;to('pausa',rnd(.55,1.3))}}}
    else if(s==='pausa'&&t>=dur){if(Math.random()<.45)sobte();else{s='pica';t=0;hp=0}}
    else if(s==='dorm'&&t>=dur){to('gest',quick);botsStop()}
    else if(s==='gest'&&t>=dur){if(!first&&!quick&&Math.random()<lv[5])to('finta',rnd(.35,.7));else to('gira',.3);first=false;quick=0}
    else if(s==='finta'&&t>=dur){chop();botsGo()}
    else if(s==='gira'&&t>=dur){to('mira',ret?rnd(.7,1.3):rnd(.9,2.3));A.sfx('ready')}
    else if(s==='mira'&&t>=dur&&roar<=0&&!cs.some(c=>c.log&&!c.log.ok)){mood();if(!ret&&Math.random()<lv[8]){ret=1;to('torna',rnd(.45,.8));botsGo();return}const r0=ret;ret=0;if(r0){again=false;dbl=true;to('torna',.35);botsGo();return}again=!again&&!dbl&&rage>0&&Math.random()<.35;dbl=again;to('torna',.35);botsGo()}
    else if(s==='torna'&&t>=dur){if(ret)sobte();else next()}};
  /* enxampat: el tronc vola fins a uns metres al davant i després roda. Cada un va a una velocitat diferent, i més de pressa si ja t'havien enxampat */
  const caught=c=>{c.on=c.held=false;c.v=0;const gapz=L-2.7-c.d,far=clamp(gapz*.6,1.5,13),T=.95+Math.max(.42,rnd(.6,1.15)-c.nc*.12);c.nc++;c.log={t:0,T,far,m:null,bt:c.p.bot?T-JD/2+(Math.random()+Math.random()+Math.random()-1.5)*.31:1e9};roar=.9;c.ex.visible=true;A.sfx('bad');A.mg(c.p,{g:'tronc'})},
    jump=(c,ago=0)=>{const g=c.log;if(g&&!g.ok&&g.j===undefined){g.j=g.t-ago;g.jv=g.t;g.jd=JD-ago;A.sfx('hop')}}, /* ago: segons que fa que ha tocat. El salt es veu sencer, una mica més curt */
    roll=(c,dt)=>{const g=c.log;g.t+=dt;if(g.t>=g.bt&&g.j===undefined)jump(c);if(g.t>.4){if(!g.m){g.m=mkLog();c.ex.visible=false;A.sfx('whoosh')}
        const u=clamp((g.t-.4)/.55,0,1),w=(g.t-.95)/(g.T-.95),z1=-c.d-g.far;if(u<1){g.m.position.set(c.x*u,lerp(5,.8,u*u)+Math.sin(u*Math.PI)*3,lerp(OZ,z1,u))}else{if(!g.dn){g.dn=1;A.sfx('crash');puff(c.x,.2,z1,'#e9cc9d',8,1.5)}g.m.position.set(c.x,.8,lerp(z1,-c.d,w));if((g.du=(g.du||0)-dt)<0){g.du=.07;puff(c.x,.15,g.m.position.z,'#d9b57c',1,1.2)}}g.m.rotation.x+=dt*13}
      if(!g.ok&&g.t>=g.T){if(g.j!==undefined&&Math.abs(g.T-g.j-JD/2)<=JW){g.ok=true;c.sh=1.3;A.sfx('good');A.mg(c.p,{g:'corre'})}
        else{c.log=null;c.fly={t:0,z:-c.d,ms:.8+c.d*.012,m:g.m};A.sfx('crash');A.mg(c.p,{g:'msg',msg:'Cap a la sortida!'})}}
      else if(g.ok&&g.t>g.T+.9){S.remove(g.m);puff(c.x,.8,g.m.position.z,'#8a5a35',8,1.6);c.log=null}};
  const step=dt=>{tt+=dt;if(run)brain(dt);roar=Math.max(0,roar-dt);
    cs.forEach(c=>{c.cheer=Math.max(0,c.cheer-dt);c.sh=Math.max(0,c.sh-dt);if(c.log){roll(c,dt);if(c.log&&!c.log.ok)return}
      if(c.fly){const f=c.fly,u=Math.min(1,(f.t+=dt)/f.ms);c.d=-f.z*(1-u);f.u=u;if(f.m){f.m.position.set(c.x,.8,-c.d-1.15);f.m.rotation.x+=dt*15}
          if(u>=1){c.fly=null;c.d=0;c.stun=.6;if(f.m){S.remove(f.m);puff(c.x,.8,-1,'#8a5a35',12,1.8)}A.sfx('crash');puff(c.x,.2,0,'#e9cc9d',10,1.4);if(run)A.mg(c.p,{g:'corre'})}return}
      c.stun=Math.max(0,c.stun-dt);
      if(c.p.bot&&run){if(tt>=c.stopAt)c.held=false;else if(tt>=c.goAt)c.held=true}
      /* qui torna de la sortida no surt fins que l'ogre es gira: si no, el tornaria a enxampar a l'instant */
      if(c.lock&&s!=='mira'&&s!=='gira')c.lock=false;c.on=run&&c.held&&!c.stun&&!c.lock;if(run&&tt>=SECS){c.on=false;c.v=0} /* s'ha acabat el temps: només s'espera qui encara té un tronc a sobre */
      const v0=c.v;c.v=c.on?Math.min(VM,c.v+9*dt):Math.max(0,c.v-10.5*dt);c.br=c.v<v0&&c.v>.3?1:0;c.d+=c.v*dt;
      if(c.br&&(c.dust-=dt)<0){c.dust=.06;puff(c.x,.12,-c.d,'#d9b57c',1,1.2)}
      if(run&&c.d>=L){c.d=L;if(!win)win=c}
      if(run&&!win&&seen()&&c.v>.3){c.lock=true;caught(c)}});
    for(let i=fx.length-1;i>=0;i--){const f=fx[i];f.l-=dt;f.m.position.addScaledVector(f.v,dt);f.v.y-=14*dt;if(f.l<=0){S.remove(f.m);fx.splice(i,1)}}};
  const cam=new THREE.Vector3(0,7.6,13),at=new THREE.Vector3(0,3,-24);let sad=false;
  const draw=dt=>{const k=Math.min(1,dt*14);
    /* ogre: gira tot el cos, i el cap va una mica al davant */
    const hr=sad?0:rage/2;hot+=(hr-hot)*Math.min(1,dt*2);om.forEach(w=>{const u=w.userData;w.color.copy(u.c).multiply(tc.setRGB(1,1,1).lerp(RED,hot));if(u.e)w.emissive.copy(u.e).add(tc.setRGB(.42*hot,.015*hot,0))});grr=Math.max(0,grr-dt);if(run&&rage===2&&Math.random()<dt*7)puff(pick([-1.9,1.9]),7,OZ,'#ffffff',1,2.2);
    const thr=cs.some(c=>c.log&&c.log.t>.38&&c.log.t<.75);const ty=sad?0:s==='mira'||s==='gira'?0:s==='finta'?Math.PI*.72:Math.PI;yaw+=(ty-yaw)*Math.min(1,dt*(s==='gira'?(dur>.4?8:13):9));o.g.rotation.y=yaw;
    o.head.rotation.y+=((s==='finta'?-1.05:0)-o.head.rotation.y)*k;o.head.rotation.x+=((sad?.5:s==='dorm'?.62+Math.sin(tt*3)*.08:s==='gest'?-.35:s==='pausa'?-.18:s==='pica'?.12:0)-o.head.rotation.x)*k;
    if(sad)arm([.1,-.2,.1,-.2,2.84],k*.5);else if(thr)arm([-1.1,-.15,-1.2,-.1,1.6],Math.min(1,dt*24));else if(roar>0)arm(ROAR,k);else if(s==='pausa')arm(UP,k);else if(s==='pica'&&run){const q=hp<.72?hp/.72:1-(hp-.72)/.28;arm(HIT.map((v,i)=>lerp(v,UP[i],q)),Math.min(1,dt*30))}else arm(REST,k);
    o.body.rotation.x=s==='pica'&&run?.1*(1-Math.min(1,hp*2)):0;o.body.position.y=Math.sin(tt*2.2)*.2;o.jaw.rotation.x+=((roar>0?.6:.04)-o.jaw.rotation.x)*k;o.brows.forEach((b,i)=>b.rotation.z=(i?1:-1)*(sad?.4:-.3-hot*.3));
    zz.visible=run&&s==='dorm';gr.visible=run&&grr>0&&s!=='gest'&&s!=='finta'&&s!=='mira'&&s!=='gira'&&s!=='dorm';qm.visible=run&&(s==='gest'||s==='finta');em.visible=run&&(s==='gira'||s==='mira');
    cs.forEach(c=>{const f=c.fly,u=f&&f.u||0,g=c.log,ju=g&&g.j!==undefined?(g.t-g.jv)/g.jd:1,jy=ju<1?Math.sin(ju*Math.PI)*JH:0;c.a.m.spr.air=jy?1:0;c.sv.visible=c.sh>0;c.g.position.set(c.x,f?Math.abs(Math.sin(u*Math.PI*3))*1.4+.3:jy?jy:c.cheer>0?Math.abs(Math.sin(tt*8))*.35:0,-c.d);c.g.rotation.y=c.yaw===undefined?Math.PI:c.yaw;c.a.step(dt,c.v);
      c.a.pose(f||c.stun?'tied':c.cheer>0?'win':sad&&c!==win?'sad':'');const r=c.a.m.root;if(f){r.rotation.x=u*TAU*4;r.position.y=0}else if(c.br)r.rotation.x=-.24;c.rg.visible=!f;c.nm.visible=!zoom;
      c.hd.style.left=c.d/L*100+'%';c.hd.style.zIndex=Math.round(c.d)});
    /* la càmera segueix l'últim, i s'enlaira si el grup s'estira: hi surt tothom i l'ogre al fons */
    const lo=Math.min(...cs.map(c=>c.d)),hi=Math.max(...cs.map(c=>c.d)),b=Math.min(lo,L-15),tan=Math.tan(C.fov*Math.PI/360),D=Math.max(15.5,(HW+.4)/tan/C.aspect+1),e=Math.min(1,dt*2.4);
    if(!zoom){cam.lerp(new THREE.Vector3(0,7.4+(hi-lo)*.05,-b+D+(hi-lo)*.05),e);at.lerp(new THREE.Vector3(0,2.6,-b-20),e)}
    else{const w=zoom;const q=Math.sign(w.x);cam.lerp(new THREE.Vector3(q*Math.max(6.6,Math.abs(w.x)+.6),5.6,-w.d+12.5),e);at.lerp(new THREE.Vector3(w.x-q*1.2,3,-w.d),e)}
    C.position.copy(cam);C.lookAt(at);st.render()};
  const tick=dt=>{step(dt);draw(dt)},wait=ms=>play(ms,tick);
  /* el botó arriba com un joystick (mv): si el mòbil calla de cop, el joc ja el deixa anar tot sol */
  A.listen((p,d)=>{const c=of.get(p);if(!c||!Array.isArray(d.v))return;
    /* l'hora del mòbil passada a la de la tele, com als Castellers */
    const bota=d.a==='bota',ts=+d.v[bota?0:2],t=performance.now(),ok=isFinite(ts);if(ok)c.off=Math.min(c.off,t-ts);
    if(d.a==='mv')c.held=+d.v[0]>.5;else if(bota)jump(c,clamp((ok?(t-ts-c.off)/1000:0)+JLAG,0,.3))});
  A.mgAll(list,{g:'corre'});await count(st,tick);
  tt=0;chop();run=true;const clk=clock(st);
  await play(SECS*1000,dt=>{tick(dt);clk(Math.max(0,SECS-tt));return !win&&(tt<SECS||cs.some(c=>c.log&&!c.log.ok))});
  run=false;A.stop();$('#s3 .clk')?.remove();
  /* qui encara volava ja és a la sortida */
  cs.forEach(c=>{for(const q of[c.log,c.fly])if(q&&q.m)S.remove(q.m);c.log=null;c.ex.visible=false;if(c.fly){c.fly=null;c.d=0}c.v=0;c.held=false});
  const ord=[...cs].sort((a,b)=>b.d-a.d||(b===win)-(a===win)),w=ord[0],m=c=>c===win?L+' m':dec(Math.min(L-.1,c.d))+' m';
  ord.forEach(c=>{c.p.mgRes=m(c);c.p.mgLabel=c===win?'Paret!':m(c)});
  if(!PR0){cs.forEach(c=>A.mg(c.p,{g:'msg',msg:c===win?'Has tocat la paret!':'Mira la tele'}));sad=!!win;w.cheer=9;w.yaw=.3*(w.x<0?1:-1);zoom=w;bar.remove();A.sfx(win?'win':'good');
    const off=title(st,`<small>${win?A.esc(w.p.name)+' toca la paret!':w.p.mgLabel===ord[1]?.p.mgLabel?'S\'ha acabat el temps!':A.esc(w.p.name)+' és qui hi ha arribat més a prop!'}</small>`);$('#s3 .ttl3').style.top='14%';await wait(2800);off()}
  await results(st,onlyOrder(ord.map(c=>c.p),p=>of.get(p)===win?'Toca la paret!':p.mgRes),PR0?2200:3600,tick);return ord.map(c=>c.p)}

/* =============== TALLA PER LA MEITAT: una figura gegant i una ratlla amb el dit. Tres rondes, de fàcil a difícil; guanya qui s'ha desviat menys sumant-les ===============
   Les figures són a figs.js (contorn) i a figs/ (imatge), i surten iguals a la tele i al mòbil. pts: el contorn, entre -1 i 1 amb la y cap amunt */
const FIGS={};(window.FIGDATA||'').trim().split('\n').forEach(r=>{const[id,nm,lv,side,p]=r.trim().split('|');if(p)FIGS[id]={nm,lv:+lv,side,pts:p.split(' ').map(q=>q.split(',').map(v=>v/1000))}});
const line=(g,a,b,c,d)=>{g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.stroke()};
/* la imatge d'una figura. Es demana abans que calgui; si no arriba, la figura surt d'un sol color i es pot jugar igual */
const figure=id=>{const f=FIGS[id];if(!f.img){f.img=new Image();f.ok=new Promise(r=>{f.img.onload=f.img.onerror=r});f.img.src='figs/'+id+'.webp?v=2'}return f};
/* pinta la figura en un llenç quadrat que va de -FM a FM. bare: només la imatge, sense el color de sota */
const FM=1.06;
function figDraw(g,w,id,bare){const f=figure(id),s=w/2/FM,ok=f.img.complete&&f.img.naturalWidth;if(!ok||!bare){g.beginPath();f.pts.forEach((p,i)=>g[i?'lineTo':'moveTo'](w/2+p[0]*s,w/2-p[1]*s));g.closePath();g.fillStyle=f.side;g.fill()}if(ok){g.imageSmoothingQuality='high';g.drawImage(f.img,0,0,w,w)}}
const areaOf=p=>{let a=0;for(let i=0,j=p.length-1;i<p.length;j=i++)a+=p[j][0]*p[i][1]-p[i][0]*p[j][1];return Math.abs(a/2)};
/* talla el contorn per la recta que passa per a i b. Torna els trossos de cada banda, [[...],[...]] (una banda en pot tenir més d'un), o null si no el travessa */
function slice(pts,l){let[ax,ay,bx,by]=l;const L=Math.hypot(bx-ax,by-ay);if(!(L>.01))return null;const ux=(bx-ax)/L,uy=(by-ay)/L;
  /* si la recta passa just per un vèrtex, es mou una milionèsima: així cada creuament és net */
  for(let k=0;k<9&&pts.some(p=>Math.abs((p[0]-ax)*-uy+(p[1]-ay)*ux)<1e-8);k++){ax-=uy*1.7e-6;ay+=ux*1.7e-6}
  const sd=p=>(p[0]-ax)*-uy+(p[1]-ay)*ux>=0,n=pts.length,X=[];
  for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n];if(sd(a)===sd(b))continue;const da=(a[0]-ax)*-uy+(a[1]-ay)*ux,db=(b[0]-ax)*-uy+(b[1]-ay)*ux,t=da/(da-db),p=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];X.push({i,p,t:(p[0]-ax)*ux+(p[1]-ay)*uy,up:sd(b)})}
  if(!X.length)return null;
  /* ordenats al llarg de la recta, cada parell de creuaments és un tall per dins: és per on es tanca cada tros */
  [...X].sort((a,b)=>a.t-b.t).forEach((x,k,s)=>{x.mate=s[k^1]});
  const out=[[],[]];X.forEach(x0=>{if(x0.used)return;const lp=[];let x=x0;do{x.used=1;const y=X[(X.indexOf(x)+1)%X.length];lp.push(x.p);for(let i=(x.i+1)%n;;i=(i+1)%n){lp.push(pts[i]);if(i===y.i)break}lp.push(y.p);x=y.mate}while(x!==x0&&!x.used);out[x0.up?0:1].push(lp)});
  return out[0].length&&out[1].length?out:null}
const share=s=>{const[a,b]=s.map(q=>q.reduce((t,p)=>t+areaOf(p),0));return a/(a+b)*100};
/* les figures que ja han sortit es recorden al navegador de la tele, com els camps del Minigolf */
const figSeen=new Set((()=>{try{const a=JSON.parse(localStorage.getItem('sp-talla'));return Array.isArray(a)?a.filter(k=>FIGS[k]):[]}catch(e){return[]}})());
async function talla(list){
  const THREE=T(),kit=K(),n=list.length,PR0=MG3D.q<1,SECS=10,st=stage({flat:1,shadow:13,sky:'#c98d55',fov:30,sun:[-7,11,20]}),{S,C}=st;
  /* taula de fusta vista des de dalt */
  {const tx=canvasTex(1024,1024,(g,w)=>{for(let i=0;i<8;i++){g.fillStyle=['#d99c62','#d29459','#dfa56c','#cf9055'][i%4];g.fillRect(0,i*128,w,128);g.fillStyle='#a8693a';g.fillRect(0,i*128,w,5);g.strokeStyle='rgba(130,75,35,.22)';g.lineWidth=2;for(let k=0;k<7;k++){const y=i*128+14+k*16;g.beginPath();g.moveTo(0,y);g.bezierCurveTo(w*.3,y+rnd(-9,9),w*.7,y+rnd(-9,9),w,y);g.stroke()}g.fillStyle='#a8693a';g.fillRect((i*389)%w,i*128,5,128)}});tx.wrapS=tx.wrapT=THREE.RepeatWrapping;tx.repeat.set(3,2);const m=new THREE.Mesh(new THREE.PlaneGeometry(42,28),new THREE.MeshStandardMaterial({map:tx,roughness:.85}));m.receiveShadow=true;m.position.z=-.3;S.add(m)}
  const plate=(g,col)=>{const P=kit.Part(),r={r:[Math.PI/2,0,0]};P.add(cyl(1.42,1.3,.14,64),col,[0,0,-.12],r);P.add(cyl(1.33,1.33,.06,64),'#fffaf0',[0,0,-.06],r);P.add(cyl(1.1,1.1,.03,64),'#f1e8d8',[0,0,-.035],r);g.add(P.mesh())};
  /* figures planes, com un adhesiu: sense llum damunt, i la vora (també la del tall) del blau fosc del contorn */
  const DP=.05,mats={},matOf=id=>mats[id]||(mats[id]=(()=>{const t=canvasTex(1024,1024,(g,w)=>{g.fillStyle=figure(id).side;g.fillRect(0,0,w,w);figDraw(g,w,id)});t.repeat.set(.5/FM,.5/FM);t.offset.set(.5,.5);t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;return[new THREE.MeshBasicMaterial({map:t,toneMapped:false}),new THREE.MeshBasicMaterial({color:'#1f2d3d',toneMapped:false})]})());
  const solid=(id,loops)=>{const g=new THREE.Group();loops.forEach(p=>{const m=new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape(p.map(q=>new THREE.Vector2(q[0],q[1]))),{depth:DP,bevelEnabled:false}),matOf(id));m.castShadow=m.receiveShadow=true;g.add(m)});return g};
  const D=5/Math.tan(C.fov*Math.PI/360);let tt=0,parts=[];
  const cs=list.map((p,i)=>({p,i,tot:0,l:null,ok:false,g:null})),of=new Map(cs.map(c=>[c.p,c]));
  st.add(`<div class="scb">${cs.map((c,i)=>`<div class="pill" id="ty${i}" style="font-size:26px">${A.headHTML(c.p,54)}<span></span></div>`).join('')}</div>`);
  const hud=(cut)=>cs.forEach((c,i)=>{const e=$('#ty'+i);if(e){e.lastElementChild.textContent=cut?(c.l?'✔':'…'):dec(c.tot)+' %';e.style.background=cut&&c.l?'#a5ec8f':''}});
  const big=new THREE.Group();plate(big,'#1f2d3d');S.add(big);let fig=null,pop=0,cells=[];
  const tick=dt=>{tt+=dt;pop=Math.min(1,pop+dt*2.6);const b=1+2.7*Math.pow(pop-1,3)+1.7*Math.pow(pop-1,2);big.scale.setScalar(3.05*Math.max(.001,b));
    cells.forEach(c=>{c.t+=dt;if(c.t<0)return;
      /* el ganivet: una ratlla blanca que creua la figura; tot seguit els dos trossos se separen */
      if(c.knife){const u=clamp(c.t/.16,0,1);c.knife.visible=c.t<.42;c.knife.scale.x=u;c.knife.position.set(c.k0[0]+(c.k1[0]-c.k0[0])*u/2,c.k0[1]+(c.k1[1]-c.k0[1])*u/2,DP+.12);if(!c.snd){c.snd=1;A.sfx('whoosh')}
        const e=ease(clamp((c.t-.2)/.4,0,1));c.a.position.set(c.nx*.13*e,c.ny*.13*e,0);c.b.position.set(-c.nx*.13*e,-c.ny*.13*e,0);const v=c.t>.55;if(v&&!c.on){c.on=1;A.sfx('hop')}c.lb.forEach(q=>q.visible=v)}
      if(c.t>.55)c.res.visible=true});
    C.position.set(0,-3.2,D*.985);C.lookAt(0,0,0);st.render()},wait=ms=>play(ms,tick);
  const clear=()=>{cells.forEach(c=>S.remove(c.g));cells=[]};
  /* a la prova, sempre el formatge, que no surt mai a la partida. De debò, a l'atzar i sense repetir-ne cap fins que han sortit totes les d'aquell nivell */
  const pickFig=r=>{if(PR0)return'cheese-wedge';let l=Object.keys(FIGS).filter(k=>FIGS[k].lv===r),q=l.filter(k=>!figSeen.has(k));if(!q.length){l.forEach(k=>figSeen.delete(k));q=l}const k=pick(q);figSeen.add(k);try{localStorage.setItem('sp-talla',JSON.stringify([...figSeen]))}catch(e){}return k};
  /* els bots busquen la meitat exacta en una direcció qualsevol i es desvien una mica, més com més difícil és la figura */
  const botLine=(f,r)=>{const a=rnd(0,Math.PI),ux=Math.cos(a),uy=Math.sin(a),at=o=>[-uy*o-ux,ux*o-uy,-uy*o+ux,ux*o+uy];let lo=-1.5,hi=1.5;for(let k=0;k<24;k++){const m=(lo+hi)/2,s=slice(f.pts,at(m));if(s?share(s)>50:m<0)lo=m;else hi=m}return at((lo+hi)/2+(Math.random()+Math.random()-1)*(.13+r*.06))};
  const RN=PR0?1:3;
  for(let r=0;r<RN;r++){const ONE=!PR0&&r===RN-1; /* a l'última ronda, una sola ratlla */
    clear();const id=pickFig(r),f=figure(id);A.mgAll(list,{g:'msg',msg:PR0?'Prepara el dit!':'Ronda '+(r+1)+' de 3. '+(ONE?'Una sola ratlla, sense repetir!':'Prepara el dit!'),fig:id});await Promise.race([f.ok,A.sleep(4000)]);big.visible=true;pop=0;if(fig)big.remove(fig);fig=solid(id,[f.pts]);big.add(fig);cs.forEach(c=>{c.l=null;c.ok=false});hud();
    A.sfx('ready');
    const off=title(st,`${PR0?'Prepareu el dit!':'Ronda '+(r+1)+' de 3'}<small>Talleu ${A.esc(f.nm)} per la meitat!${ONE?'<br>Compte: una sola ratlla!':''}</small>`);$('#s3 .ttl3').style.top='50%';await wait(ONE?3000:2300);off();
    A.sfx('go');hud(1);const clk=clock(st);A.mgAll(list,{g:'talla',fig:id,secs:SECS,one:ONE?1:0});
    A.listen((p,d)=>{const c=of.get(p);if(!c||c.ok)return;if(d.a==='tall'&&Array.isArray(d.v)&&d.v.length===4){const l=d.v.map(Number);if(l.every(v=>Math.abs(v)<4)&&slice(f.pts,l)){if(!c.l)A.sfx('hop');c.l=l;hud(1)}}if(d.a==='fet'&&c.l)c.ok=true});
    cs.forEach(c=>{if(c.p.bot)c.at=rnd(1.5,PR0?4:7)});
    /* un segon de marge perquè arribi l'última ratlla dels mòbils */
    await play(SECS*1000+1000,(dt,el)=>{const s=el/1000;clk(SECS-s);cs.forEach(c=>{if(c.p.bot&&!c.l&&s>c.at){c.l=botLine(f,r);c.ok=true;A.sfx('hop');hud(1)}});tick(dt);return!cs.every(c=>c.ok)});
    A.stop();$('#s3 .clk')?.remove();A.mgAll(list,{g:'msg',msg:'Mira els talls a la tele!'});await wait(350);
    /* tots els talls alhora, un plat per jugador */
    big.visible=false;const cols=n<=3?n:n===4?2:3,rows=Math.ceil(n/cols),W=10*st.W/st.H-3.2,sz=Math.min(W/cols/3,(rows>1?8.7:8)/rows/3.45);
    cs.forEach((c,i)=>{const g=new THREE.Group(),row=Math.floor(i/cols),k=row===rows-1?n-row*cols:cols;g.position.set(1.5+(i%cols-(k-1)/2)*Math.min(W/cols,sz*3.5),(rows-1)/2*4.55-row*4.55+(rows>1?.1:.3*sz),0);g.scale.setScalar(sz);plate(g,c.p.color||'#3a86ff');S.add(g);
      const s=c.l&&slice(f.pts,c.l),o={g,t:-.35-i*.32,c};c.dev=50;
      if(s){const pc=Math.round(share(s)*10)/10;c.dev=Math.round(Math.abs(pc-50)*10)/10;const[x1,y1,x2,y2]=c.l,L=Math.hypot(x2-x1,y2-y1),ux=(x2-x1)/L,uy=(y2-y1)/L;o.nx=-uy;o.ny=ux;o.a=solid(id,s[0]);o.b=solid(id,s[1]);g.add(o.a,o.b);
        const all=s.flat(2),ts=all.map(p=>(p[0]-x1)*ux+(p[1]-y1)*uy).sort((a,b)=>a-b),off0=0,e0=ts[0]-.25,e1=ts[ts.length-1]+.25;o.k0=[x1+ux*e0,y1+uy*e0];o.k1=[x1+ux*e1,y1+uy*e1];
        o.knife=new THREE.Mesh(new THREE.PlaneGeometry(e1-e0,.07),new THREE.MeshBasicMaterial({color:'#ffffff',toneMapped:false}));o.knife.rotation.z=Math.atan2(uy,ux);o.knife.visible=false;g.add(o.knife);
        /* el tant per cent, cap enfora de cada tros */
        o.lb=[pc,Math.round((100-pc)*10)/10].map((v,q)=>{const t=tag(dec(v),{bg:'#1f2d3d',col:'#fff',h:.42}),w=q?-1:1,mx=(o.k0[0]+o.k1[0])/2,my=(o.k0[1]+o.k1[1])/2;const pts=s[q].flat(),far=Math.max(...pts.map(p=>Math.abs((p[0]-x1)*o.nx+(p[1]-y1)*o.ny))),cm=pts.reduce((a,p)=>[a[0]+p[0]/pts.length,a[1]+p[1]/pts.length],[0,0]);t.position.set(cm[0]+w*o.nx*far*.22,cm[1]+w*o.ny*far*.22,DP+.25);t.visible=false;g.add(t);return t})}
      else g.add(solid(id,[f.pts]));
      c.tot=Math.round((c.tot+c.dev)*10)/10;const nt=tag(c.p.name,{bg:c.p.color||'#3a86ff',col:'#fff',h:.4});nt.position.set(0,-1.42,.3);g.add(nt);
      o.res=tag(s?(c.dev?'Error: '+dec(c.dev)+' %':'Exacte!'):'No ha tallat',{bg:s&&c.dev<=2?'#a5ec8f':s&&c.dev<=8?'#ffd166':'#ff8a80',h:.4});o.res.position.set(0,-1.8,.3);o.res.visible=false;g.add(o.res);cells.push(o)});
    hud();const best=Math.min(...cs.map(c=>c.dev)),bs=cs.filter(c=>c.dev===best);await wait(1300+n*320);
    if(best<50&&n>1){A.sfx('good');const o=title(st,bs.length===1?'Millor tall: '+A.esc(bs[0].p.name)+'!':'Empat al millor tall!');const e=$('#s3 .ttl3');e.style.top='5%';e.style.fontSize=st.H*.065+'px';await wait(3200);o()}else await wait(2200)}
  const ord=[...cs].sort((a,b)=>a.tot-b.tot);ord.forEach(c=>{c.p.mgLabel=c.p.mgRes=dec(c.tot)+' % d\'error';if(c.tot<50)c.p.mgRec={v:c.tot}});
  if(!PR0)cs.forEach(c=>A.mg(c.p,{g:'msg',msg:c.tot===ord[0].tot?'Quin pols! Mira la tele':'Mira la tele'}));
  await results(st,onlyOrder(ord.map(c=>c.p)),PR0?2000:4200,tick);return ord.map(c=>c.p)}

/* cinemàtica dels equips (uns 3 s), abans de tots els jocs per equips: la pantalla es parteix en diagonal, cada equip cau de cop i tot junt al seu color, i VS.
   par: jocs de parelles (dos o tres equips); si no, dues meitats */
const EQC=['#ff5a5f','#3a86ff','#2eb872'],EQF=['#a3262f','#1b4fae','#157a48'],EQN=['Equip vermell','Equip blau','Equip verd'];
async function equips(list,obre,par){
  let TM;if(par)TM=pairsOf(list);else{const L=teamsOf(list);TM=[0,1].map(e=>L.filter(p=>p.mgEq===e))}
  const nt=TM.length;if(nt<2||TM.some(t=>!t.length))return;
  const THREE=T(),M=Math.max(...TM.map(t=>t.length)),SP=M>2||nt>2?1.5:1.75,GAP=nt>2?.75:1.1,st=stage({flat:1,sky:'#12324a',fov:26}),{S,C}=st,noms=t=>t.map(p=>p.name).join(', ').replace(/, ([^,]*)$/,' i $1');
  /* el fons: un sol rectangle que pinta els colors, tallats en diagonal. k = quant ha entrat cada equip */
  const rgb=h=>new THREE.Vector3(...[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255)),U={n:{value:nt},h:{value:.24},t:{value:0},a:{value:1.7},k:{value:new THREE.Vector3()},c:{value:EQC.map(rgb)},d:{value:EQF.map(rgb)}};
  const fons=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:U,depthTest:false,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}',
    fragmentShader:`varying vec2 v;uniform float n,t,a,h;uniform vec3 k,c[3],d[3];
void main(){float x=v.x+(v.y-.5)*.16,y=v.y;vec3 o=vec3(.07,.2,.29);
  for(int i=0;i<3;i++){float f=float(i);if(f>=n)break;float l=f/n,r=(f+1.)/n,q=i==0?k.x:i==1?k.y:k.z;if(q<=0.)continue;
    if(i==0){l=-1.;r*=q;if(q<1.)r-=.1*(1.-q);}else if(f>n-1.5){r=2.;l=1.-(1.-l)*q+.1*(1.-q);}
    float in_=step(l,x)*step(x,r);if(i==1&&n>2.5)in_*=step(1.-q,y);if(in_<.5)continue;
    float w=(v.x-(f+.5)/n)*n,g=exp(-(w*w*1.3+(y-.5)*(y-.5)*5.));
    o=mix(d[i],c[i],.45+.55*g);o+=.05*smoothstep(.47,.5,abs(fract((x+y*.35/a)*7.-t*.35)-.5));
    o=mix(o*.72,o,smoothstep(h-.004,h+.004,y));
    float e=min(i==0?9.:x-l,f>n-1.5?9.:r-x);o=mix(vec3(1.),o,smoothstep(.0035,.005,e));}
  gl_FragColor=vec4(o,1.);}`}));fons.frustumCulled=false;fons.renderOrder=-20;S.add(fons);
  const cs=TM.flatMap((t,e)=>t.map((p,i)=>{const a=actor(S,A.charOf(p),{bare:1}),sh=blob(.95),nm=tag(p.name,{h:.42}),z=t.length>2&&i===0?.7:0,k=t.length>2?[0,-1,1][i]??i-1:i-(t.length-1)/2; /* si són tres, el primer (el capità, als duels) va al mig i davant */
    const mx=SP*.96;if(nm.scale.x>mx)nm.scale.multiplyScalar(mx/nm.scale.x);nm.visible=false;const an=new THREE.Mesh(new THREE.RingGeometry(.82,1,40),new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,depthWrite:false}));an.rotation.x=-Math.PI/2;an.visible=false;S.add(sh,nm,an);return{p,e,i,a,g:a.g,sh,nm,an,z,k}}));
  /* cada equip toca a terra a LA[e]; el VS cau poc després i tot queda un instant congelat */
  const LA=TM.map((_,e)=>.62+e*.45),VS=LA[nt-1]+.42,STOP=.14,END=VS+1.45,TF=Math.tan(C.fov*Math.PI/360),dn=TM.map(()=>false);let tt=0,xoc=0,vs=false;

  const tick=dt=>{tt+=dt;const gel=tt>VS&&tt<VS+STOP?0:dt;U.t.value+=gel;U.a.value=C.aspect;
    const D=Math.max(nt*(M*SP+GAP)/2/TF/C.aspect,5.5/2/TF)*(1.05-.05*ease(clamp(tt/VS,0,1))),VW=2*D*TF*C.aspect;xoc*=Math.exp(-dt*9);
    C.position.set(0,1.5+Math.sin(tt*70)*xoc*.13,D+.3);C.lookAt(0,1.42+Math.sin(tt*70)*xoc*.13,0);
    TM.forEach((t,e)=>{const u=e?clamp((tt-LA[e]+.5)/.26,0,1):1; /* el primer color ja hi és quan s'obre el cercle: si no, s'obria sobre una pantalla fosca i buida */U.k.value.setComponent(e,1-Math.pow(1-u,3));
      if(!dn[e]&&tt>=LA[e]){dn[e]=true;xoc=1;A.sfx('fall');cs.filter(c=>c.e===e).forEach(c=>{c.nm.visible=true});
        st.add(`<div class="eqN" style="left:${((e?e/nt-.064:0)+(e<nt-1?(e+1)/nt-.064:1))*50}%;--relleu:0 .03em ${EQF[e]},0 .06em ${EQF[e]},0 .09em ${EQF[e]},0 .15em .14em rgba(9,34,52,.45);font-size:min(${nt>2?3.9:6}vw,11vh)">${EQN[e]}</div>`);
        t.forEach(p=>A.mg(p,{g:'msg',msg:EQN[e]+'! '+(t.length>1?'Vas amb '+noms(t.filter(x=>x!==p)):'')}))}});
    if(!vs&&tt>=VS){vs=true;xoc=1.5;A.sfx('cop');for(let i=1;i<nt;i++)st.add(`<div class="eqV" style="left:${i/nt*100-(nt>2?3:0)}%;font-size:min(${nt>2?7:11}vw,24vh)${nt>2?';top:31%':''}">VS</div>`)}
    cs.forEach(c=>{const x=((c.e+.5)/nt-.5+.012)*VW+c.k*SP,b=tt-LA[c.e],f=clamp(-b/.42,0,1),q=c.a.m.spr;
      const s=b>0&&b<.34?Math.sin(b/.34*Math.PI)*.26*(1-b/.5):0,w=tt-VS-STOP-c.i*.07,j=w>0?Math.abs(Math.sin(w*7.5))*.3:0;
      c.g.visible=b>-.42;c.g.position.set(x,(1-(1-f)*(1-f))*7+j,c.z);c.g.scale.set(1+s*.55,1-s,1+s*.55);q.air=b<0?1:0;if(w>0)c.a.pose('win');
      c.g.rotation.y=((c.e+.5)/nt-.5)*-.9;c.a.step(gel,0);
      c.sh.position.set(x,.02,c.z);c.sh.visible=c.g.visible;c.sh.scale.setScalar(1-f*.7-j*.5);c.nm.position.set(x,-.42,c.z+.2);
      /* l'ona del cop, arran de terra */const o=b/.4;c.an.visible=o>0&&o<1;if(c.an.visible){c.an.position.set(x,.04,c.z);c.an.scale.setScalar(.7+o*1.3);c.an.material.opacity=.8*(1-o)}});
    C.updateMatrixWorld();U.h.value=.5+new THREE.Vector3(0,0,-2.2).project(C).y/2;
    st.render()};
  A.mgAll(list,{g:'msg',msg:'Es fan els equips! Mira la tele'});tick(0);
  for(let i=0;i<40&&!st.warm();i++)await play(100,()=>st.render()); /* que tot estigui a punt abans d'obrir el cercle */
  obre();await play(END*1000+300,(dt,el)=>{if(el>120)tick(dt);else st.render()})}

/* =============== ESTIRAR LA CORDA: dos equips sobre els núvols i, al mig, un drac amb la boca oberta que es menja qui cau. S'ha de tocar el mòbil a cada cop de tambor; el ritme es va accelerant i qui va a destemps rellisca. Al millor de tres =============== */
/* cada parella: [al començament de la ronda, al màxim]; totes les rondes són iguals. PER = ritme inicial, MIN = el més ràpid, OK/BE = marge (ms) per a «Perfecte!» i «Bé!»,
   CAN = quant s'accelera a cada canvi de ritme, CADA = cada quants cops canvia. Fins als FACIL segons és ben fàcil i, durant els PUJA següents, puja a poc a poc fins al màxim */
const CORDA={PER:820,MIN:[640,320],ACC:[.997,.98],OK:[60,23],BE:[135,43],CAN:[.9,.66],CADA:[6,3],FACIL:2,PUJA:23,SECS:30};
/* els equips de la corda: els fa la cinemàtica d'abans de la prova (p.mgEq); si no n'hi ha, a l'atzar */
const teamsOf=list=>{const h=Math.ceil(list.length/2);if(list.filter(p=>p.mgEq===0).length!==h||list.filter(p=>p.mgEq===1).length!==list.length-h)A.shuffle([...list]).forEach((p,k)=>p.mgEq=k<h?0:1);return[...list].sort((a,b)=>a.mgEq-b.mgEq)};
/* el cap del drac mirant cap a la càmera. up i lo són les dues barres (giren pel darrere); open(k): 0 tancada, 1 ben oberta */
function dracBoca(){const kit=K(),THREE=T(),g=new THREE.Group(),up=new THREE.Group(),lo=new THREE.Group(),C1='#2fae8f',C2='#f6d98a',C3='#1d7d68',IN='#8f2340',PZ=-1.6,b=kit.ball(26,18),s8=kit.ball(12,9);
  const N=kit.Part();N.add(kit.tube([[0,-.1,-1.5,1.25],[0,-1.4,-2.6,1.15],[0,-4,-3.2,1.3],[0,-8,-3.4,1.6]],{seg:20,sub:6}),(x,y,z)=>z>-2.1&&Math.abs(x)<.8?C2:C1);N.add(b,'#4a0f22',[0,-.1,-1.05],{s:[1.15,.95,.7]});g.add(N.mesh());
  const U=kit.Part(),L=kit.Part();
  U.add(b,C1,[0,.62,-.55-PZ],{s:[1.6,1.02,1.4]});U.add(b,kit.tone(C1,.08),[0,.5,1-PZ],{s:[1.28,.62,1.42]});U.add(b,IN,[0,.16,.72-PZ],{s:[1.16,.26,1.5]});
  L.add(b,(x,y,z)=>y<-.62?C2:C1,[0,-.42,.55-PZ],{s:[1.38,.52,1.75]});L.add(b,IN,[0,-.14,.55-PZ],{s:[1.18,.26,1.52]});L.add(b,'#ff7d95',[0,.02,.75-PZ],{s:[.62,.2,1.2]});L.add(s8,'#e8607c',[0,.17,.7-PZ],{s:[.06,.07,.95]});
  for(let i=0;i<11;i++){const a=(i/10-.5)*2.5,x=Math.sin(a)*1.12,z=.72+Math.cos(a)*1.42,h=i===3||i===7?.72:.42;U.add(cone(.15,h,8),'#fffbea',[x,.2-h/2,z-PZ],{r:[Math.PI,0,0]});if(i%2)L.add(cone(.14,.44,8),'#fffbea',[x*1.02,.18,z*.98-PZ])}
  for(const s of[-1,1]){U.add(s8,'#ffffff',[s*.74,1.42,.05-PZ],{s:[.44,.5,.4]});U.add(s8,'#ffb400',[s*.72,1.44,.33-PZ],{s:[.26,.31,.17]});U.add(s8,'#1f2d3d',[s*.71,1.44,.46-PZ],{s:[.1,.24,.08]});U.add(s8,'#fff',[s*.66,1.55,.53-PZ],{s:.055});
    U.add(b,C3,[s*.76,1.78,.08-PZ],{s:[.5,.2,.46],r:[.25,0,s*-.38]});U.add(s8,kit.tone(C1,.16),[s*.46,1,2.0-PZ],{s:[.26,.2,.24]});U.add(s8,'#12332c',[s*.47,1.04,2.2-PZ],{s:[.12,.1,.08]});
    U.add(kit.tube([[s*.8,1.35,-.8-PZ,.3],[s*1.25,2.1,-1.2-PZ,.22],[s*1.35,2.8,-1.1-PZ,.13],[s*1.2,3.3,-.8-PZ,.03]],{seg:12,sub:5}),C2);U.add(cone(.42,1.25,4),'#ff9d5c',[s*1.72,.95,-.7-PZ],{r:[0,0,s*-1.15],s:[1,1,.35]})}
  for(let i=0;i<4;i++)U.add(cone(.26-.03*i,.62-.08*i,4),'#ff7a45',[0,1.62-.12*i*i*.55,-.9+i*.5-PZ],{s:[.45,1,1]});
  up.position.z=lo.position.z=PZ;up.add(U.mesh());lo.add(L.mesh());g.add(up,lo);g.open=k=>{up.rotation.x=-.52*k;lo.rotation.x=.72*k+.02};g.open(1);return g}
/* un núvol per posar-s'hi a sobre: tou pels costats i pla de dalt (y=0) */
function nuvolPla(x0,x1,s){const THREE=T(),b=new THREE.SphereGeometry(1,18,14),A=b.attributes.position,p=[],c=[],ix=[],lo=new THREE.Color('#a9c9ee'),hi=new THREE.Color('#ffffff'),q=new THREE.Color(),L=[];
  for(let x=x0,i=0;x<x1;x+=1.25,i++)for(const z of[-2.3,-.3,1.7]){const r=1.55+((i*7+z*5)%3)*.18;L.push([x+((i+z)%2)*.25,-.95-(i%3)*.12,z,r])}for(let x=x0+.8;x<x1;x+=2.1)L.push([x,-2.3,-.2,1.9]);
  for(const[a,h,d,r]of L){const o=p.length/3;for(let i=0;i<A.count;i++){let y=h+A.getY(i)*r;if(y>0)y*=.05;p.push(s*(a+A.getX(i)*r),y,d+A.getZ(i)*r);q.copy(lo).lerp(hi,clamp(1+y*.3,0,1));c.push(q.r,q.g,q.b)}for(let k=0;k<b.index.count;k+=3){const[u,v,w]=[0,1,2].map(j=>b.index.array[k+j]+o);ix.push(u,...(s<0?[w,v]:[v,w]))}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals();const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,emissive:0xbfdcf0,emissiveIntensity:.28}));m.receiveShadow=true;return m}
async function corda(list){
  const THREE=T(),kit=K(),PR0=MG3D.q<1,CO=['#ff5a5f','#3a86ff'],NM=['Equip vermell','Equip blau'],mixed=teamsOf(list),half=Math.ceil(list.length/2),
    st=stage({shadow:15,sky:'#6fc3f7',fog:[60,190],fov:34,sun:[-8,18,14]}),{S,C}=st,fx=sparks(S),RV=2.5,PUF=['#ffffff','#dff1ff','#bfe0ff'],MY=-3.7,MZ=-1.5;
  /* el cel: un núvol gros per equip, núvols lluny i a sota, i el drac al mig */
  S.add(nuvolPla(RV+1,RV+20,-1),nuvolPla(RV+1,RV+20,1));
  const drift=[];for(let i=0;i<9;i++)drift.push(cloud(S,-52+i*13,9+(i*5)%4*4,-48-(i%3)*9,2.4+i%3));for(let i=0;i<20;i++)drift.push(cloud(S,-38+(i%7)*12.5+rnd(-3,3),-11-(i%3)*2,8-Math.floor(i/7)*17+rnd(-3,3),rnd(2.6,4)));
  const dr=dracBoca();dr.position.set(0,-3.6,-3);dr.scale.setScalar(1.12);S.add(dr);let bite=0,full=0,cam=0;
  /* el tambor, damunt d'un núvol darrere del drac: l'anella es tanca just a cada cop */
  const drum=new THREE.Group();drum.position.set(0,3.1,-6.5);cloud(drum,0,-.75,-.3,.95);S.add(drum);{const P=kit.Part();P.add(cyl(1.02,1.02,1.1,30),'#b5382f',[0,.95,-.2],{r:[Math.PI/2-.42,0,0]});P.add(cyl(1.08,1.08,.16,30),'#ffc93c',[0,1.13,.24],{r:[Math.PI/2-.42,0,0]});drum.add(P.mesh())}
  const skin=new THREE.Mesh(new THREE.CircleGeometry(.96,36),new THREE.MeshBasicMaterial({color:'#fff3dc'}));skin.position.set(0,1.17,.34);skin.rotation.x=-.42;drum.add(skin);
  const ring=new THREE.Mesh(new THREE.RingGeometry(.93,1.07,48),new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,depthTest:false}));ring.position.set(0,1.18,.4);ring.rotation.x=-.42;ring.renderOrder=8;drum.add(ring);
  const chT=[['Més ràpid!','#ff7a45'],['Més lent!','#58b9ff']].map(([t,bg])=>{const q=tag(t,{bg,col:'#fff',h:.7});q.position.set(0,-.55,1.6);q.visible=false;drum.add(q);return q});
  const mall=[-1,1].map(s=>{const g=new THREE.Group(),P=kit.Part();P.add(cyl(.06,.07,1.5,8),'#8a5a35',[0,.75,0]);P.add(kit.ball(12,8),'#fff8e8',[0,1.55,0],{s:.24});g.add(P.mesh());g.position.set(s*1.75,.5,1);g.rotation.z=s*.55;drum.add(g);return g});
  /* ---- jugadors: el primer de cada equip és el que té més a prop el drac ---- */
  const cs=mixed.map((p,k)=>{const e=k<half?0:1,i=e?k-half:k,s=e?1:-1,a=actor(S,A.charOf(p)),g=a.g,x0=s*(RV+1.75+i*1.95);
    const rg=new THREE.Mesh(new THREE.RingGeometry(.7,.94,32),new THREE.MeshBasicMaterial({color:CO[e]}));rg.rotation.x=-Math.PI/2;rg.position.y=.06;g.add(rg);
    const nm=tag(p.name,{bg:CO[e],col:'#fff',h:.55});nm.position.y=3.15;g.add(nm);const say=[['Perfecte!','#a5ec8f'],['Bé!','#ffe27a'],['Rellisca!','#ff8a80']].map(([t,bg])=>{const q=tag(t,{bg,h:.62});q.position.y=3.85;q.visible=false;g.add(q);return q});
    return{p,a,g,rg,nm,say,sy:0,e,i,s,x0,bias:p.bot?0:90,off:1e15,ok:0,hv:0,slip:0,n:0,skill:rnd(36,56),bt:[],fall:-1}}),of=new Map(cs.map(c=>[c.p,c])),size=[0,1].map(e=>cs.filter(c=>c.e===e).length);
  /* la corda, amb un mocador al mig */
  const RY=1.02,rope=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,1,10),new THREE.MeshStandardMaterial({color:'#fff0cf',roughness:.9}));rope.rotation.z=Math.PI/2;rope.castShadow=true;S.add(rope);
  const flag=new THREE.Group();{const P=kit.Part();P.add(kit.ball(10,8),'#7b3ff2',[0,0,0],{s:.27});P.add(box(.5,.8,.07),'#7b3ff2',[0,-.5,0]);P.add(box(.5,.14,.08),'#ffffff',[0,-.62,0]);flag.add(P.mesh());S.add(flag)}
  const wins=[0,0];st.add(`<div id="tw0" style="position:absolute;left:16px;top:16px"></div>`);st.add(`<div id="tw1" style="position:absolute;right:124px;top:16px"></div>`);
  const hud=()=>[0,1].forEach(e=>{const q=$('#tw'+e);if(q)q.innerHTML=`<div style="display:flex;align-items:center;gap:8px;flex-direction:${e?'row-reverse':'row'};padding:6px 14px;border-radius:99px;border:4px solid #1f2d3d;background:${CO[e]};color:#fff;font:400 26px 'Titols';box-shadow:0 4px 0 rgba(31,45,61,.35)">${cs.filter(c=>c.e===e).map(c=>A.headHTML(c.p,40)).join('')}${PR0?'':`<span style="letter-spacing:4px">${'★'.repeat(wins[e])}${'☆'.repeat(2-wins[e])}</span>`}</div>`});hud();
  /* ---- el ritme: tot va amb l'hora real, no amb els fotogrames ---- */
  const now=()=>performance.now();let per=CORDA.PER,tp=per,up=null,past=[],cnt=0,beatOn=false,last=-1e9,run=false,xT=0,x=0,beats=0,t0=0,lost=-1,tt=0,ev=0,chg=0,chS=0;
  /* dificultat, de 0 a 1: a cada ronda torna a començar fàcil i puja amb una corba suau, sense esglaons */
  const dif=()=>PR0||!run?0:ease(clamp(((now()-t0)/1000-CORDA.FACIL)/CORDA.PUJA,0,1)),dv=k=>lerp(CORDA[k][0],CORDA[k][1],dif());
  /* nou: mentre s'agafa un ritme nou. S'anuncia i té una mica més de marge */
  const mk=(t,nou)=>{up={t,nou,live:cnt>=4,got:new Map()};cs.forEach(c=>{if(!c.p.bot)return;const hard=(1.9-.8*dif())*(nou?1.3:1);if(Math.random()>.04*hard)c.bt.push(t+(Math.random()+Math.random()+Math.random()-1.5)*c.skill*1.75*hard)})},
    beatsGo=p=>{per=tp=p;cs.forEach(c=>c.bt=[]);cnt=0;past=[];beatOn=true;ev=6;chg=0;mk(now()+800)},
    /* el so es programa un quart de segon abans: així el ritme és clavat encara que la imatge s'encalli un moment */
    beat=()=>{const t=now();if(!beatOn)return;if(!up.snd&&up.t-t<260){up.snd=true;A.sfx('tambor',Math.max(0,up.t-t)/1000)}while(t>=up.t){last=t;past.push(up);if(past.length>4)past.shift();if(up.live)beats++;cnt++;
      /* cada uns quants cops el ritme canvia, més ràpid o més lent: es diu en un rètol i es veu en l'anella */
      if(cnt>4&&--ev<=0){const f=dv('CAN')*rnd(.96,1.04),mn=dv('MIN'),mx=CORDA.PER,a=tp;tp=clamp(tp*f<mn||(tp<mx*.85&&Math.random()<.45)?tp/f:tp*f,mn,mx);ev=Math.round(dv('CADA'))+int(-1,1);chg=1.1;chS=tp<a?0:1}
      else if(cnt>4)tp=Math.max(Math.min(tp,dv('MIN')),tp*dv('ACC'));
      /* el ritme nou s'agafa en uns tres cops, no de cop */
      const nou=Math.abs(tp-per)>per*.06;per+=(tp-per)*.45;mk(t-up.t>1500?t+per:up.t+per,nou)}
      cs.forEach(c=>{if(c.bt[0]<=t)tap(c,c.bt.shift())})};
  const say=(c,k)=>{c.say.forEach((q,i)=>q.visible=i===k);c.sy=.42};
  function tap(c,ts){if(!beatOn||c.fall>=0)return;const L=[...past,up],e0=b=>ts-b.t-c.bias,b=L.reduce((a,q)=>Math.abs(e0(q))<Math.abs(e0(a))?q:a),err=e0(b),ae=Math.abs(err);
    /* s'ajusta a poc a poc al retard de cadascú (mòbil, xarxa i so de la tele) */
    /* de pressa els primers tocs i molt poc després: si no, el joc perdonaria qui va tard */
    if(!c.p.bot&&!b.nou&&ae<(c.n<8?320:200))c.bias=clamp(c.bias+err*(c.n++<8?.35:.06),-60,300);
    if(!b.live){c.hv=.7;return}if(!run||c.slip>.3)return;
    const G=.155*(.6+2*dif())/size[c.e]; /* al tros fàcil es guanya poc terreny: la ronda es decideix quan es complica */
    if(b.got.has(c)||ae>Math.min(dv('BE')*(b.nou?1.4:1),per*.34)){/* tocar dos cops al mateix compàs anul·la l'encert: picar com un boig no pot sortir a compte */
      const had=b.got.get(c)||0;if(had)c.ok--;c.slip=.6;xT-=c.s*(had+G*.7);say(c,2);A.sfx('hop');A.mg(c.p,{g:'buzz'});b.got.set(c,0);return}
    const q=ae<=dv('OK'),w=G*(q?1:.65);b.got.set(c,w);c.ok++;c.hv=1;xT+=c.s*w;say(c,q?0:1)}
  A.listen((p,d)=>{const c=of.get(p);if(!c||!Array.isArray(d.v))return;if(d.a!=='aim'&&d.a!=='cop')return;const ts=+d.v[0],t=now();if(!isFinite(ts))return;
    /* l'hora del mòbil passada a la de la tele: el missatge més ràpid és el que marca la diferència, i així una xarxa irregular no fa anar a destemps */
    c.off=Math.min(c.off,t-ts);if(d.a==='cop')tap(c,Math.min(t,ts+c.off))});
  const tick=dt=>{tt+=dt;beat();x+=(xT-x)*Math.min(1,dt*7);drift.forEach((d,i)=>{d.position.x+=dt*(.25+i%3*.12);if(d.position.x>62)d.position.x=-62});const t=now(),k=clamp(1-(up?up.t-t:per)/per,0,1),h=Math.exp(-(t-last)/110);
    ring.visible=beatOn;ring.scale.setScalar(2.5-1.5*k);ring.material.opacity=(.4+.6*k); /* l'anella arriba al tambor just quan s'ha de tocar */
    ring.material.color.set(k>.84?'#e8303a':'#1f2d3d');chg=Math.max(0,chg-dt);[0,1].forEach(i=>chT[i].visible=beatOn&&chg>0&&chS===i);
    skin.material.color.set(h>.35?'#ffd23c':'#fff3dc');drum.scale.setScalar(1.25*(1+.07*h));mall.forEach((m,i)=>{const on=(cnt+i)%2;m.rotation.z=(i?1:-1)*(on?.55+.5*h:.62);m.rotation.x=on?-.5*h:0});
    const RG=RV+.35;let lo=0,hi=0;cs.forEach(c=>{c.hv=Math.max(0,c.hv-dt*3.2);c.slip=Math.max(0,c.slip-dt);c.sy-=dt;if(c.sy<=0)c.say.forEach(q=>q.visible=false);const r=c.a.m.root,q=c.a.m.spr;
      let px=c.x0+x*RG,py=0,pz=-.22;
      if(c.fall>=0){c.fall+=dt;const f=c.fall-c.i*.55;if(f>0){const u=Math.min(1,f/.75);if(!c.fx){c.fx=c.lx;A.sfx('whoosh')}px=lerp(c.fx,0,ease(u));py=lerp(0,MY,u*u)+Math.sin(u*Math.PI)*2.3;pz=lerp(-.22,MZ,u);c.g.scale.setScalar(1-.3*u*u); /* salta directe a la boca */
        if(u>=1&&!c.gone){c.gone=true;bite=.42;full++;fx.burst(0,-2.4,-.4,12,PUF,1.1);A.sfx('mos');if(full===size[c.e])A.sfx('glup',.45)}}else px=c.lx}
      else c.lx=px;
      c.g.visible=!c.gone;c.g.position.set(px,py,pz);c.g.rotation.y=lost>=0&&c.e!==lost?lerp(c.g.rotation.y,0,Math.min(1,dt*5)):-c.s*1.2;
      const won=lost>=0&&c.e!==lost,fly=c.fall-c.i*.55>0;q.act=won||fly?null:{kind:c.slip>0?'slide':'pull',h:c.hv,tilt:-.25};c.a.pose(fly?'tied':won?'win':c.slip>0?'sad':'');c.a.step(dt,0);if(won)c.g.position.y=Math.abs(Math.sin(tt*8+c.i))*.35;
      r.rotation.x=fly?-(c.fall-c.i*.55)*6:won?0:c.slip>0?-.75*Math.min(1,c.slip*4):-(.2+.3*c.hv);c.rg.visible=!fly;c.nm.visible=!fly;
      if(c.fall<0||!fly){lo=Math.min(lo,px);hi=Math.max(hi,px)}});
    /* el drac: obre més la boca com més a prop té algú, mossega a cada un que cau i al final se'ls empassa */
    {bite=Math.max(0,bite-dt);const ate=full&&full>=size[lost],nx=lost>=0?0:-x,wide=Math.min(1,.62+Math.abs(x)*.45)+Math.sin(tt*2.3)*.05,to=ate||bite>.24?0:lost>=0?1.1:wide,o=dr.o===undefined?wide:dr.o;dr.o=o+(to-o)*Math.min(1,dt*(to<o?26:14));dr.open(dr.o);
      dr.t=ate?(dr.t||0)+dt:0;const gl=ate&&dr.t<1.3?Math.abs(Math.sin(dr.t*9))*(1.3-dr.t):0;dr.rotation.y+=(nx*.45-dr.rotation.y)*Math.min(1,dt*4);dr.rotation.z=Math.sin(tt*1.3)*.03;dr.position.y=-3.6+Math.sin(tt*1.7)*.1+(lost>=0&&!ate?.25:0)+gl*.25;dr.scale.set(1.12*(1+gl*.14),1.12*(1-gl*.08),1.12)}
    const drop=lost>=0;if(drop){const w=cs.filter(c=>c.e!==lost).map(c=>c.lx),l=cs.filter(c=>c.e===lost&&c.fall-c.i*.55<=0).map(c=>c.lx),all=[...w,...l,0];lo=Math.min(...all);hi=Math.max(...all)}
    rope.scale.y=Math.max(.1,hi-lo+.9);rope.position.set((lo+hi)/2,RY,0);flag.position.set(x*RG,RY,.04);flag.rotation.z=Math.sin(tt*5)*.12;
    fx.step(dt);const n=Math.max(...size),wide=(RV+1.75+(n-1)*1.95+3.4)/Math.tan(C.fov*Math.PI/360)/C.aspect,Dm=Math.max(19,wide);const cx=x*(1.6+(drop?.9:0));cam+=(cx-cam)*Math.min(1,dt*5);C.position.set(cam,Dm*.4,Dm*.93);C.lookAt(cam,1.25,0);st.render()},wait=ms=>play(ms,tick);
  cs.forEach(c=>{if(!c.p.bot)A.mg(c.p,{g:'corda',eq:NM[c.e],col:CO[c.e]})});
  const RN=PR0?1:3;
  for(let r=0;r<RN&&Math.max(...wins)<2;r++){
    x=xT=0;lost=-1;run=false;bite=full=0;cs.forEach(c=>{c.fall=-1;c.fx=0;c.g.scale.setScalar(1);c.gone=false;c.slip=c.hv=0});A.sfx('ready');
    let off=title(st,`${PR0?'Escolteu el tambor!':'Ronda '+(r+1)}<small>Toqueu el mòbil a cada cop</small>`);$('#s3 .ttl3').style.top='84%';beatsGo(CORDA.PER);
    /* quatre cops de prova per agafar el ritme */
    await play(9000,dt=>{tick(dt);return cnt<4});off();run=true;t0=now();A.sfx('go');off=title(st,'Estireu!');$('#s3 .ttl3').style.top='84%';const SEC=PR0?16:CORDA.SECS,clk=clock(st);
    await play(SEC*1000,(dt,el)=>{if(off&&el>900){off();off=null}clk(SEC-el/1000);tick(dt);return Math.abs(xT)<1});if(off)off();$('#s3 .clk')?.remove();run=beatOn=false;
    if(!xT)xT=pick([-1,1])*1e-3;const w=xT<0?0:1;wins[w]++;xT=w?1.12:-1.12;await wait(420);lost=1-w;cs.forEach(c=>{if(c.e===lost)c.fall=0});hud();
    await wait(1000);A.sfx('good');const o2=title(st,`${NM[w]}!<small>${PR0||wins[w]>1?'Ha guanyat':'Guanya la ronda'}</small>`);$('#s3 .ttl3').style.top='17%';await wait(PR0?1800:2300);o2()}
  A.stop();const W=wins[0]>wins[1]?0:1,pc=c=>Math.round(c.ok/Math.max(1,beats)*100);
  /* guanya l'equip sencer; dins de cada equip, l'ordre només diu qui ha anat més a temps */
  const ord=[...cs].sort((a,b)=>(a.e===W?0:1)-(b.e===W?0:1)||pc(b)-pc(a));ord.forEach(c=>{c.p.mgRes=pc(c)+' %';c.p.mgLabel=c.e===W?'Guanya':'Perd';/* tot l'equip té els mateixos daus: els millors o els pitjors, sense desempat */if(!PR0)c.p.mgDau=c.e===W?[6,6]:[6]});
  if(!PR0)cs.forEach(c=>A.mg(c.p,{g:'msg',msg:c.e===W?'Heu guanyat! Mira la tele':'Ai, que el drac se us menja! Mira la tele'}));
  await results(st,ord.map(c=>({p:c.p,txt:(c.e===W?'★ ':'')+c.p.mgRes+' a temps',n:c.e===W?1:2})),PR0?2000:4200,tick);return Object.assign(ord.map(c=>c.p),{team:true})}

/* =============== EL CEC I EL GUIA: per parelles. Un corre pel laberint a les fosques (a la tele només es veu el tros que té al voltant) i l'altre té el mapa al mòbil i l'ha de guiar cridant.
   Una sola ronda curta; guanya qui hi arriba abans i, si s'acaba el temps, qui s'ha quedat més a prop =============== */
/* N: caselles per costat; LLARG: passos del camí més curt; FORATS: grups de quatre; DRECERES: camins de més; VEL: caselles per segon; TORNA: caselles que es perden en caure */
const CEC={N:17,LLARG:[42,54],FORATS:8,DRECERES:6,VEL:2.5,TORNA:8,SECS:60};
const seg=v=>v.toFixed(1).replace('.',','),D4=[[0,-1],[1,0],[0,1],[-1,0]],DIR=['Amunt!','Dreta!','Avall!','Esquerra!'];
/* el laberint és igual si es gira 90°: així cada equip, des de la seva cantonada, té exactament el mateix camí fins al tresor del mig.
   op[casella]: quins costats són oberts (bits de D4); ds[casella]: passos fins al tresor sense passar per cap forat */
function labyrinth(N,len,np,nl){
  const c=(N-1)/2,id=(x,z)=>z*N+x,inn=(x,z)=>x>=0&&z>=0&&x<N&&z<N,sh=A.shuffle;let best=null;
  const t0=performance.now();for(let go=0;go<400&&(!best||performance.now()-t0<1500);go++){/* gairebé sempre surt a la primera o a la segona; el límit és només per si la tele va molt lenta */const op=new Uint8Array(N*N),pit=new Set(),orb=(x,z)=>{const o=[];for(let k=0;k<4;k++){o.push(id(x,z));[x,z]=[N-1-z,x]}return o},
      open=(x,z,d)=>{for(let k=0;k<4;k++){op[id(x,z)]|=1<<d;op[id(x+D4[d][0],z+D4[d][1])]|=1<<(d+2)%4;[x,z]=[N-1-z,x];d=(d+1)%4}},
      dist=(x,z)=>{const D=new Int16Array(N*N).fill(-1),q=[[x,z]];D[id(x,z)]=0;for(const[a,b]of q)D4.forEach(([u,v],d)=>{const n=id(a+u,b+v);if(op[id(a,b)]&1<<d&&D[n]<0&&!pit.has(n)){D[n]=D[id(a,b)]+1;q.push([a+u,b+v])}});return D};
    /* s'excava des del tresor, sempre endavant fins que no es pot més: surten passadissos llargs */
    const seen=new Uint8Array(N*N),stk=[[c,c]];seen[id(c,c)]=1;while(stk.length){const[x,z]=stk[stk.length-1],o=sh([0,1,2,3]).find(d=>inn(x+D4[d][0],z+D4[d][1])&&!seen[id(x+D4[d][0],z+D4[d][1])]);if(o===undefined){stk.pop();continue}const X=x+D4[o][0],Z=z+D4[o][1];open(x,z,o);orb(X,Z).forEach(i=>seen[i]=1);stk.push([X,Z])}
    const l0=dist(c,c)[0];if(best&&(l0<len[0]||l0>len[1]+8))continue;
    const E=[];for(let z=0;z<N;z++)for(let x=0;x<N;x++)for(const d of[1,2])if(inn(x+D4[d][0],z+D4[d][1]))E.push([x,z,d]);
    /* algun camí de més, que faci dubtar */
    let k=0;for(const[x,z,d]of sh(E)){if(k>=nl)break;if(op[id(x,z)]&1<<d)continue;if(dist(x,z)[id(x+D4[d][0],z+D4[d][1])]>=8){const sv=op.slice();open(x,z,d);if(dist(c,c)[0]<len[0])op.set(sv);else k++}}
    /* els forats, a tocar del camí bo i sense tapar-lo mai */
    const D=dist(c,c),way=new Set();{let x=0,z=0;for(let g=0;g<N*N&&D[id(x,z)]>0;g++){way.add(id(x,z));const d=D4.findIndex(([u,v],i)=>op[id(x,z)]&1<<i&&D[id(x+u,z+v)]===D[id(x,z)]-1);x+=D4[d][0];z+=D4[d][1]}}
    const near=(x,z)=>D4.some(([u,v],d)=>op[id(x,z)]&1<<d&&orb(x+u,z+v).some(i=>way.has(i))),free=sh(E.map(e=>[e[0],e[1]])).filter(([x,z])=>!(x===c&&z===c)&&!orb(x,z).some(i=>way.has(i))).sort((a,b)=>near(...b)-near(...a));
    const S0=dist(0,0);k=0;for(const[x,z]of free){if(k>=np)break;const o=orb(x,z);if(pit.has(o[0])||o.some(i=>S0[i]<3))continue;o.forEach(i=>pit.add(i));if(dist(c,c)[0]<0){o.forEach(i=>pit.delete(i));continue}k++}
    const ds=dist(c,c),L=ds[0],off=L<len[0]?len[0]-L:L>len[1]?L-len[1]:0,m={N,c,op,pit,ds,L};if(k===np&&!off)return m;const w=off+(np-k)*5;if(!best||w<best.w)best=Object.assign(m,{w})}
  return best}
/* parelles a l'atzar (p.mgEq). Els que juguen amb mòbil van junts, perquè es puguin cridar; si són senars, un equip té dos guies */
const pairsOf=list=>{const Q=Math.max(1,Math.floor(list.length/2)),ok=list.every(p=>p.mgEq>=0&&p.mgEq<Q)&&Array.from({length:Q},(_,e)=>list.filter(p=>p.mgEq===e).length).every(n=>n>=2||list.length<2);
  if(!ok)A.shuffle([...list]).sort((a,b)=>!!a.bot-!!b.bot).forEach((p,k)=>p.mgEq=Math.min(k>>1,Q-1));return Array.from({length:Q},(_,e)=>list.filter(p=>p.mgEq===e))};
/* peces del laberint, ni pelades ni recarregades (en Jan el vol net): parets de blocs grans amb coronament, rajoles amb la vora arrodonida i pous de debò */
function pedres(U){const kit=K(),THREE=T(),bx=(w,h,d)=>new THREE.BoxGeometry(w,h,d),A0='#3d4a9c',A1='#6474d2',A2='#c6cffa',G=P=>P.mesh().geometry,F=kit.Part(),W=kit.Part(),C=kit.Part(),H=kit.Part(),TE='#f0dcb4',R=.68;
  F.add(bx(U,.1,U),'#b89a6c',[0,-.2,0],{flat:1});F.add(box(U-.05,.2,U-.05),TE,[0,-.1,0],{flat:1});
  const w=U-.46;W.add(bx(w,.9,.26),A0,[0,.45,0],{flat:1});for(const x of[-1,1])W.add(box(w/2-.04,.44,.36),A1,[x*w/4,.23,0],{flat:1});W.add(box(w/2-.04,.42,.36),kit.tone(A1,.08),[0,.69,0],{flat:1});for(const x of[-1,1])W.add(box(w/4-.04,.42,.36),kit.tone(A1,.04),[x*w*.375,.69,0],{flat:1});W.add(box(w+.02,.17,.46),A2,[0,.99,0],{flat:1});
  C.add(box(.46,.94,.46),kit.tone(A1,-.06),[0,.46,0],{flat:1});C.add(box(.54,.2,.54),A2,[0,1.01,0],{flat:1});
  /* el pou: la rajola foradada, un brocal i les parets que es van enfosquint cap avall */
  {const sh=new THREE.Shape(),h=U/2;sh.moveTo(-h,-h);sh.lineTo(h,-h);sh.lineTo(h,h);sh.lineTo(-h,h);sh.closePath();const q=new THREE.Path();q.absarc(0,0,R,0,TAU,true);sh.holes.push(q);H.add(new THREE.ExtrudeGeometry(sh,{depth:.2,bevelEnabled:false,curveSegments:20}),TE,[0,-.2,0],{r:[-Math.PI/2,0,0],flat:1});
    H.add(new THREE.TorusGeometry(R+.03,.075,8,40),'#ff7a6b',[0,.01,0],{r:[Math.PI/2,0,0],flat:1});
    const c0=new THREE.Color('#a98a5e'),c1=new THREE.Color('#05060d');for(let k=0;k<4;k++)for(let i=0;i<16;i++){const a=(i+(k%2)*.5)/16*TAU,t=k/3.4,c='#'+c0.clone().lerp(c1,Math.min(1,t)).getHexString();H.add(bx(.265,.4,.08),c,[Math.sin(a)*(R+.02),-.24-k*.42,Math.cos(a)*(R+.02)],{r:[0,a,0],flat:1})}
    H.add(new THREE.CircleGeometry(R+.05,32),'#020308',[0,-1.75,0],{r:[-Math.PI/2,0,0],flat:1})}
  return{F:G(F),W:G(W),C:G(C),H:G(H)}}
async function cec(list){
  const THREE=T(),kit=K(),PR0=MG3D.q<1,CO=['#ff5a5f','#3a86ff','#2eb872'],NM=['Equip vermell','Equip blau','Equip verd'],TM=pairsOf(list),nt=TM.length,CR=nt===2?[0,2]:[0,1,2],U=2,HW=.31,
    st=stage({sky:'#010103',flat:1,fov:30,shadow:20}),{S,C}=st,fx=sparks(S),hemi=S.children.find(o=>o.isHemisphereLight),esc=A.esc;st.sun.castShadow=false;st.sun.intensity=0;st.sun.position.set(-9,20,8);hemi.intensity=.05;
  const raw=(p,m)=>{if(!p.bot&&p.conn&&p.conn.open)try{p.conn.send(Object.assign({t:'gps'},m))}catch(e){}}; /* el mapa del guia: no passa per ui(), que tornaria a dibuixar tota la pantalla del mòbil */
  /* cada equip té el seu quadre al costat de la cantonada d'on surt */
  const card=TM.map((_,e)=>st.add(`<div style="position:absolute;${CR[e]===0?'left:14px;top:14px':CR[e]===1?'right:14px;top:112px':'right:14px;bottom:20%'};width:19vw;max-width:330px;box-sizing:border-box;border:4px solid #1f2d3d;border-radius:22px;overflow:hidden;background:#fff8e8;color:#1f2d3d;box-shadow:0 5px 0 rgba(0,0,0,.4);font:400 clamp(15px,1.6vw,26px) 'Titols'"></div>`));
  const cs=TM.map((mem,e)=>({mem,e,tot:0})),of=new Map();let L=null,G=null,run=false,tt=0,rt=0,lit=0,gt=0,nit=0;
  const hud=()=>cs.forEach(c=>{card[c.e].innerHTML=`<div style="background:${CO[c.e]};color:#fff;padding:4px 12px;display:flex;justify-content:space-between"><span>${NM[c.e]}</span><span>${c.in?seg(c.in)+' s':''}</span></div>${[[c.p,'🕹️'],...c.gs.map(g=>[g,'🗺️'])].map(([p,i])=>`<div style="display:flex;align-items:center;gap:8px;padding:5px 10px">${A.headHTML(p,34)}<span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(p.name)}</span><span>${i}</span></div>`).join('')}`});
  /* corredors: es fan un sol cop per jugador */
  const AC=new Map(),actOf=(p,e)=>{let a=AC.get(p);if(!a){a=actor(S,A.charOf(p),{bare:1});a.g.scale.setScalar(1.12);const rg=new THREE.Mesh(new THREE.RingGeometry(.72,.96,32),new THREE.MeshBasicMaterial({color:CO[e]}));rg.rotation.x=-Math.PI/2;rg.position.y=.06;a.g.add(rg);
      {const f=fanal();f.scale.setScalar(1.7);f.position.set(1.05,.95,.75);a.g.add(f)}a.g.traverse(o=>{if(o.isMesh)o.castShadow=false});const nm=tag(p.name,{bg:CO[e],col:'#fff',h:1.15});nm.position.y=4.9;a.g.add(nm);a.say=DIR.map(t=>{const q=tag(t,{bg:'#ffd166',h:1.4});q.position.y=6.6;q.visible=false;a.g.add(q);return q});AC.set(p,a)}return a};
  /* la llanterna: l'única llum que hi ha. Les parets la tapen de debò (ombres) i només arriba a la casella del costat */
  const lamp=cs.map(()=>{const l=new THREE.PointLight('#ffe0b0',0,U*2.6,1.2);l.castShadow=true;l.shadow.mapSize.set(512,512);l.shadow.camera.near=.12;l.shadow.camera.far=U*2.5;l.shadow.bias=-.004;l.shadow.normalBias=.03;S.add(l);return l});
  const fanal=()=>{const P=kit.Part();P.add(cyl(.17,.2,.07,10),'#3a3f4c',[0,0,0]);P.add(cone(.2,.16,10),'#3a3f4c',[0,.44,0]);for(let i=0;i<4;i++)P.add(cyl(.018,.018,.36,5),'#3a3f4c',[Math.cos(i*TAU/4)*.15,.2,Math.sin(i*TAU/4)*.15]);P.add(ringG(kit),'#3a3f4c',[0,.57,0]);const g=P.mesh(),f=new THREE.Mesh(kit.ball(10,8),new THREE.MeshBasicMaterial({color:'#ffe2a0',toneMapped:false}));g.castShadow=false;f.scale.set(.1,.14,.1);f.position.y=.2;g.add(f);return g};
  /* el tresor: es veu sempre, perquè tothom sàpiga cap on va */
  const gem=new THREE.Group();{const P=kit.Part();P.add(new THREE.OctahedronGeometry(.62,0),(x,y)=>y>.1?'#fff3b0':'#ffc021',[0,0,0],{s:[1,1.25,1]});const m=P.mesh();m.material=new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false});gem.add(m);
    const h=new THREE.Sprite(new THREE.SpriteMaterial({map:canvasTex(128,128,g=>{const q=g.createRadialGradient(64,64,4,64,64,63);q.addColorStop(0,'rgba(255,214,102,.75)');q.addColorStop(1,'rgba(255,190,60,0)');g.fillStyle=q;g.fillRect(0,0,128,128)}),transparent:true,depthWrite:false,toneMapped:false}));h.scale.setScalar(3.6);gem.add(h);gem.position.y=1.3;S.add(gem)}
  const cofre=new THREE.Group();{const P=kit.Part(),w='#8a4f2a',d='#6b3a1e',o='#e0a92e';P.add(box(.9,.36,.56),w,[0,.32,0]);for(const x of[-.36,0,.36])P.add(box(.08,.38,.6),o,[x,.32,0]);P.add(box(.94,.06,.6),d,[0,.5,0]);P.add(box(.9,.12,.5),w,[0,.72,-.36],{r:[-1.15,0,0]});for(const x of[-.36,.36])P.add(box(.08,.14,.52),o,[x,.72,-.35],{r:[-1.15,0,0]});for(let i=0;i<22;i++)P.add(cyl(.085,.085,.03,10),i%3?'#ffd23f':'#ffb52e',[rnd(-.36,.36),.53+rnd(0,.1),rnd(-.2,.2)],{r:[rnd(-.5,.5),0,rnd(-.5,.5)]});const m=P.mesh();m.castShadow=false;cofre.add(m);S.add(cofre)}
  const gl=new THREE.PointLight('#ffc84a',5,U*1.5,1.4);gl.position.set(0,1.5,.3);S.add(gl);
  /* fora del laberint, un fons llis: només es veu al final, quan s'encén tot */
  const prat=new THREE.Mesh(new THREE.CircleGeometry(70,48),new THREE.MeshLambertMaterial({color:'#2f3a78',flatShading:true}));prat.rotation.x=-Math.PI/2;prat.position.y=-2.2;prat.visible=false;S.add(prat);const peu=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshLambertMaterial({color:'#4a58ad',flatShading:true}));/* el gruix de tot el laberint: quatre costats, i a dins buit pels pous */const peus=[0,1,2,3].map(()=>{const m=peu.clone();m.visible=false;S.add(m);return m});const PE=pedres(U);
  const wx=x=>(x-L.c)*U;
  /* ---- munta el laberint d'una ronda: terra i parets són instàncies, i el color de cadascuna diu si es veu ---- */
  function build(){
    if(G){S.remove(G.g);G.g.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.isMesh&&!o.userData.keep)o.geometry.dispose()})}
    L=PR0?labyrinth(9,[10,24],1,2):labyrinth(CEC.N,CEC.LLARG,CEC.FORATS,CEC.DRECERES);const{N,op}=L,g=new THREE.Group(),M=new THREE.Matrix4(),walls=[];
    for(let z=0;z<N;z++)for(let x=0;x<N;x++)for(let d=0;d<4;d++){if(op[z*N+x]&1<<d)continue;const[u,v]=D4[d],a=x+u,b=z+v,inn=a>=0&&b>=0&&a<N&&b<N;if(inn&&(d===0||d===3))continue;/* la de dalt i la de l'esquerra ja les posa la casella veïna */walls.push({x:x+u/2,z:z+v/2,h:!u,cs:inn?[z*N+x,b*N+a]:[z*N+x]})}
    /* flatShading: treu la vora de llum que tenen tots els models (figures.js), que a les fosques delataria les parets */
    const mat=()=>new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true}),gir=[0,1,2,3].map(k=>new THREE.Matrix4().makeRotationY(k*Math.PI/2)),q=new THREE.Color(0),mt=mat(),IT=[];
    /* cada grup d'instàncies: geometria, llista de {posició, gir, caselles d'on es veu} */
    const posa=(geo,l)=>{if(!l.length)return;const m=new THREE.InstancedMesh(geo,mt,l.length);l.forEach((o,i)=>{m.setMatrixAt(i,M.makeTranslation(wx(o.x),0,wx(o.z)).multiply(gir[o.r&3]));m.setColorAt(i,q)});m.frustumCulled=false;m.receiveShadow=true;g.add(m);IT.push({m,l})};
    const cel=[],pil=[];for(let i=0;i<N*N;i++){const x=i%N,z=Math.floor(i/N);cel.push({x,z,r:0,cs:[i],to:((x+z)%2?.92:1)*rnd(.97,1.03)})}
    for(let z=0;z<=N;z++)for(let x=0;x<=N;x++){const c=[];for(const[u,v]of[[0,0],[-1,0],[0,-1],[-1,-1]]){const a=x+u,b=z+v;if(a>=0&&b>=0&&a<N&&b<N)c.push(b*N+a)}if(walls.some(w=>w.h?w.z===z-.5&&Math.abs(w.x-x+.5)===.5:w.x===x-.5&&Math.abs(w.z-z+.5)===.5))pil.push({x:x-.5,z:z-.5,r:0,cs:c})}
    posa(PE.F,cel);walls.forEach(w=>w.r=w.h?0:1);posa(PE.W,walls);posa(PE.C,pil);
    /* les ombres les fan unes caixes simples i invisibles */
    const om=new THREE.InstancedMesh(new THREE.BoxGeometry(U+.3,1.1,.26),new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false}),walls.length);walls.forEach((w,i)=>om.setMatrixAt(i,M.makeTranslation(wx(w.x),.55,wx(w.z)).multiply(gir[w.h?0:1])));om.castShadow=true;om.frustumCulled=false;g.add(om);
    /* els forats no es veuen fins que algú hi cau: llavors la rajola desapareix i s'obre el pou */
    const pits=new Map(),ter=IT[0].m;for(const i of L.pit){const h=new THREE.Mesh(PE.H,mt);h.receiveShadow=true;h.position.set(wx(i%N),0,wx(Math.floor(i/N)));h.visible=false;h.userData.obre=()=>{if(h.visible)return;h.visible=true;ter.setMatrixAt(i,M.makeScale(0,0,0));ter.instanceMatrix.needsUpdate=true};g.add(h);pits.set(i,h)}
    S.add(g);peus.forEach((m,k)=>{const D=N*U/2+.1;m.scale.set(k<2?N*U+.5:.3,2,k<2?.3:N*U+.5);m.position.set(k<2?0:(k===2?-D:D),-1.22,k<2?(k?-D:D):0)});G={g,IT,mt,pits,B:new Float32Array(N*N),K:new Float32Array(N*N)};lit=0}
  const cell=c=>Math.round(c.z)*L.N+Math.round(c.x),opn=(i,d)=>!!(L.op[i]&1<<d);
  const place=(c,i)=>{c.x=i%L.N;c.z=Math.floor(i/L.N);c.at=i;c.tg=null};
  /* què es veu: la casella on ets i, més fosques, les del costat que hi estan obertes. Res més: ni tan sols s'endevina on hi ha paret (ho vol en Jan: molta menys llum) */
  const light=dt=>{const{N}=L,Kk=G.K,n=N*N,q=light.q||(light.q=new THREE.Color());Kk.fill(lit);Kk[L.c*N+L.c]=1;
    cs.forEach(c=>{if(c.gone)return;const i=cell(c);Kk[i]=1;for(let d=0;d<4;d++)if(opn(i,d)){const a=i+D4[d][1]*N+D4[d][0];Kk[a]=Math.max(Kk[a],.9)}});
    for(let i=0;i<n;i++)G.B[i]+=(Kk[i]-G.B[i])*Math.min(1,dt*(lit?2.4:7));
    G.IT.forEach(({m,l})=>{l.forEach((o,i)=>{let b=0;for(const j of o.cs)b=Math.max(b,G.B[j]);m.setColorAt(i,q.setScalar(b*(o.to||1)))});m.instanceColor.needsUpdate=true})};
  /* les parets empenyen el corredor cap enfora: rellisca pel costat sense encallar-se a les cantonades */
  const solid=c=>{const{N}=L;for(let k=0;k<2;k++){const X=Math.round(c.x),Z=Math.round(c.z);for(let z=Z-1;z<=Z+1;z++)for(let x=X-1;x<=X+1;x++){if(x<0||z<0||x>=N||z>=N)continue;for(let d=0;d<4;d++){if(opn(z*N+x,d))continue;const[u,v]=D4[d],px=u?x+u/2:clamp(c.x,x-.5,x+.5),pz=v?z+v/2:clamp(c.z,z-.5,z+.5),dx=c.x-px,dz=c.z-pz,q=Math.hypot(dx,dz);if(q<HW&&q>1e-6){c.x=px+dx/q*HW;c.z=pz+dz/q*HW}}}}};
  const say=(c,d)=>{c.a.say.forEach((q,i)=>q.visible=i===d)};
  /* corredor sense mòbil: va de casella en casella. Amb un guia de debò, obeeix les fletxes del mòbil; amb un guia bot, segueix el camí i de vegades s'equivoca */
  const botGo=(c,dt)=>{c.jx=c.jz=0;if(c.wait>0){c.wait-=dt;return}const i=cell(c),{N}=L;
    if(c.tg===null){if(c.gh){const d=c.want>=0&&opn(i,c.want)?c.want:c.cur>=0&&opn(i,c.cur)?c.cur:-1;c.cur=d;if(d<0)return;c.tg=i+D4[d][1]*N+D4[d][0]}
      else{const o=D4.map((_,d)=>d).filter(d=>opn(i,d)),to=d=>i+D4[d][1]*N+D4[d][0],good=o.find(d=>L.ds[to(d)]>=0&&L.ds[to(d)]===L.ds[i]-1),bad=o.filter(d=>d!==good);let d=good;if(o.length>2){c.wait=rnd(.3,1.3);if(bad.length&&Math.random()<.13)d=pick(bad)}if(d===undefined)d=pick(o);c.tg=to(d);if(c.wait>0)return}}
    const X=c.tg%N,Z=Math.floor(c.tg/N),dx=X-c.x,dz=Z-c.z,q=Math.hypot(dx,dz);if(q<.07){c.tg=null;return botGo(c,0)}const k=c.gh?.9:.8,m=Math.min(k,q/(CEC.VEL*Math.max(dt,.001)));c.jx=dx/q*m;c.jz=dz/q*m};
  const back=c=>Math.max(0,c.trail.length-1-CEC.TORNA); /* on torna qui cau */
  const fall=(c,i)=>{c.fall=.9;c.falls++;G.pits.get(i).userData.obre();c.x=i%L.N;c.z=Math.floor(i/L.N);say(c,-1);A.sfx('bad');[c.p,...c.gs].forEach(p=>raw(p,{b:1}))};
  const step=dt=>{tt+=dt;if(run)rt+=dt;
    cs.forEach(c=>{c.v=0;if(c.in){return}
      if(c.fall>0){c.fall-=dt;if(c.fall<=0){/* torna unes quantes caselles enrere */const k=back(c);c.trail.length=k+1;place(c,c.trail[k]);c.stun=.5;c.want=c.cur=c.sgAt=-1;c.ask=true;fx.burst(wx(c.x),.6,wx(c.z),6,['#ffffff',CO[c.e]],.7)}return}
      if(!run)return;if(c.stun>0){c.stun-=dt;return}if(c.p.bot)botGo(c,dt);
      const j=Math.hypot(c.jx,c.jz);if(j>.05){const k=Math.min(1,j)/j,vx=c.jx*k*CEC.VEL,vz=c.jz*k*CEC.VEL,i=cell(c),ax=Math.abs(vx),az=Math.abs(vz);
        /* si vas dret cap a un passadís obert, t'hi va centrant: girar no demana punteria */
        const cx=Math.round(c.x),cz=Math.round(c.z);if(ax>az*1.6&&opn(i,vx>0?1:3))c.z+=clamp(cz-c.z,-dt*1.6,dt*1.6);else if(az>ax*1.6&&opn(i,vz>0?2:0))c.x+=clamp(cx-c.x,-dt*1.6,dt*1.6);
        const x0=c.x,z0=c.z;c.x+=vx*dt;c.z+=vz*dt;solid(c);c.v=Math.hypot(c.x-x0,c.z-z0)/Math.max(dt,.001)*1.5;const w=Math.atan2(c.jx,c.jz);c.yaw+=Math.atan2(Math.sin(w-c.yaw),Math.cos(w-c.yaw))*Math.min(1,dt*14)}
      const i=cell(c);if(i!==c.at){c.at=i;const b=c.trail.indexOf(i);if(b>=0)c.trail.length=b+1;else if(!L.pit.has(i))c.trail.push(i)}
      if(L.pit.has(i)&&Math.hypot(c.x-i%L.N,c.z-Math.floor(i/L.N))<.36){fall(c,i);return}
      /* guia bot i corredor amb mòbil: el guia «crida» amb un rètol, només on es pot triar (o en sortir i després de caure), amb mig segon de retard i algun error */
      if(c.gb){const o=D4.map((_,d)=>d).filter(d=>opn(i,d)),to=d=>i+D4[d][1]*L.N+D4[d][0];if(i!==c.sgAt){c.sgAt=i;say(c,-1);c.sgT=o.length>(c.ask?1:2)?.5:0;c.ask=false}
        if(c.sgT>0&&(c.sgT-=dt)<=0){const good=o.find(d=>L.ds[to(d)]>=0&&L.ds[to(d)]===L.ds[i]-1),bad=o.filter(d=>d!==good&&!L.pit.has(to(d)));say(c,bad.length&&Math.random()<.13?pick(bad):good)}}
      if(i===L.c*L.N+L.c&&Math.hypot(c.x-L.c,c.z-L.c)<.42){c.in=rt;c.first=!cs.some(o=>o!==c&&o.in);say(c,-1);A.sfx('fanfare');fx.burst(wx(c.x),1.4,wx(c.z),18,['#ffd166','#ffffff',CO[c.e]],1);hud();[c.p,...c.gs].forEach(p=>A.mg(p,{g:'msg',msg:'Heu trobat el tresor! Mira la tele'}))}});
    /* el guia veu al mòbil on és la parella */
    if((gt-=dt)<=0){gt=.16;cs.forEach(c=>{if(!c.in)c.gs.forEach(p=>raw(p,{v:[Math.round(c.x*100)/100,Math.round(c.z*100)/100]}))})}};
  const draw=dt=>{light(dt);nit+=(lit-nit)*Math.min(1,dt*2.4);hemi.intensity=.05+nit*1.75;st.sun.intensity=nit*2.2;prat.visible=nit>.02;peus.forEach(m=>m.visible=nit>.02);gem.rotation.y+=dt*1.6;gem.position.y=(cs.some(c=>c.in)?2.9:1.35)+Math.sin(tt*2.2)*.15;
    cs.forEach(c=>{const g=c.a.g,u=c.fall>0?clamp((.9-c.fall)/.55,0,1):0,k=c.in?(c.e-(nt-1)/2)*.62:0;g.visible=u<1;let X=wx(c.x),Z=wx(c.z);if(c.in){X=lerp(X,k*U*.75,Math.min(1,(c.gl=(c.gl||0)+dt)*3));Z=lerp(Z,.25,Math.min(1,c.gl*3));c.yaw+=(0-c.yaw)*Math.min(1,dt*6)}
      g.position.set(X,-2.4*u*u+(c.in&&(run||lit)?Math.abs(Math.sin(tt*8+c.e))*.3:0),Z);g.scale.setScalar(1.12*(1-.5*u));g.rotation.y=c.yaw;c.a.pose(u?'tied':c.in?'win':'');c.a.step(dt,c.v);const l=lamp[c.e];l.position.set(X,2.3,Z+.6);l.intensity=(u?6:32)*(1+.06*Math.sin(tt*11+c.e*2)+.04*Math.sin(tt*23+c.e))});
    fx.step(dt);const M=L.N*U,t=Math.tan(C.fov*Math.PI/360),Dm=Math.max(M*.53/t,M*.6/t/C.aspect);C.position.set(0,Dm*.9,Dm*.46-.1);C.lookAt(0,0,-.35);st.render()},tick=dt=>{step(dt);draw(dt)},wait=ms=>play(ms,tick);
  A.listen((p,d)=>{const c=of.get(p);if(!c)return;if(d.a==='mv'&&p===c.p&&Array.isArray(d.v)){c.jx=clamp(+d.v[0]||0,-1,1);c.jz=clamp(+d.v[1]||0,-1,1)}if(d.a==='dir'&&p!==c.p&&c.p.bot&&D4[d.v])c.want=+d.v});
  const SECS=CEC.SECS,sh=PR0?(cec.k=(cec.k||0)+1):0; /* a la prova, cada volta es canvien els papers */
  {
    build();rt=0;run=false;AC.forEach(a=>a.g.visible=false);of.clear();
    cs.forEach(c=>{const n=c.mem.length;/* de debò corre qui l'última vegada va guiar (p.cecR: 1 va córrer, -1 va guiar); si van iguals, a l'atzar */c.p=PR0?c.mem[sh%n]:A.shuffle([...c.mem]).sort((a,b)=>(a.cecR||0)-(b.cecR||0))[0];c.gs=c.mem.filter(p=>p!==c.p);if(!PR0)c.mem.forEach(p=>p.cecR=p===c.p?1:-1);c.mem.forEach(p=>of.set(p,c));c.gh=c.gs.some(p=>!p.bot);c.gb=!c.p.bot&&!c.gh;c.a=actOf(c.p,c.e);say(c,-1);
      Object.assign(c,{in:0,gl:0,fall:0,stun:0,falls:0,jx:0,jz:0,yaw:0,wait:0,want:-1,cur:-1,v:0,first:false,sgAt:-1,sgT:0,ask:true});place(c,[0,L.N-1,L.N*L.N-1][CR[c.e]]);c.trail=[c.at]});hud();
    const map={N:L.N,op:[...L.op].map(v=>v.toString(16)).join(''),pit:[...L.pit]};
    cs.forEach(c=>{A.mg(c.p,{g:'cec',bot:c.gb?1:0,nm:c.gs.map(p=>p.name).join(' i '),col:CO[c.e]});c.gs.forEach(p=>A.mg(p,{g:'guia',nm:c.p.name,col:CO[c.e],at:[c.x,c.z],bot:c.p.bot?1:0,...map}))});
    const off=title(st,`Trobeu el tresor!<small>El mapa és al mòbil del guia: escolta'l!</small>`);await wait(PR0?2200:4200);off();await count(st,tick);
    /* amb dos equips s'acaba quan n'arriba un; amb tres, quan n'arriben dos (o quan s'acaba el temps) */
    run=true;let left=SECS,warn=false;const FI=Math.max(1,cs.length-1),clk=clock(st);
    await play((SECS+1)*1000,dt=>{tick(dt);left-=dt;const k=cs.filter(c=>c.in).length;if(!warn&&k&&k<FI){warn=true;const o=title(st,'<small>Encara queda el segon lloc!</small>');$('#s3 .ttl3').style.top='10%';setTimeout(o,1700)}clk(left);return left>0&&k<FI});
    run=false;$('#s3 .clk')?.remove();
    /* qui no hi ha arribat suma els segons que li faltarien pel camí que li queda */
    cs.forEach(c=>{const d=L.ds[c.fall>0?c.trail[back(c)]:cell(c)],k=Math.max(1,d<0?L.L:d);/* amb un decimal, com a la pantalla: si es veu igual, és empat */c.tot=c.in?+c.in.toFixed(1):rt+k;c.res=c.in?seg(c.in)+' s':`a ${k} ${k>1?'passos':'pas'}`;if(!c.in)[c.p,...c.gs].forEach(p=>A.mg(p,{g:'msg',msg:'S\'ha acabat el temps! Mira la tele'}))});
    /* s'encenen els llums: ara tothom veu el laberint i els forats */
    lit=1;G.pits.forEach(h=>h.userData.obre());A.sfx('good');const w=cs.find(c=>c.first),o2=title(st,w?`<small>${NM[w.e]}: ${seg(w.in)} segons!</small>`:'<small>Ningú no ha trobat el tresor!</small>');$('#s3 .ttl3').style.top='10%';await wait(PR0?1800:3600);o2()}
  A.stop();const ord=[...cs].sort((a,b)=>a.tot-b.tot),out=ord.flatMap(c=>c.mem),lv=[...new Set(ord.map(c=>c.tot))];ord.forEach(c=>c.n=lv.indexOf(c.tot));
  /* tot l'equip té els mateixos daus, sense desempat; dos equips empatats també tenen els mateixos */
  ord.forEach(c=>c.mem.forEach(p=>{p.mgRes=c.res;p.mgLabel=(c.n+1)+'';if(!PR0)p.mgDau=c.n===0?[6,6]:c.n===lv.length-1?[6]:[6,3]}));
  if(!PR0)ord.forEach(c=>c.mem.forEach(p=>A.mg(p,{g:'msg',msg:c.n?'Mira la tele':'Heu guanyat! Mira la tele'})));
  await results(st,ord.flatMap(c=>c.mem.map(p=>({p,n:c.n+1,txt:p.mgRes}))),PR0?1800:4200,tick);return Object.assign(out,{team:true})}

/* =============== EL COTXE BOIG: curses per parelles amb pantalla partida. Un condueix (el cotxe accelera sol) i l'altre llança objectes; a mitja cursa es canvien els papers.
   Dos cotxes d'ogres fan nosa, però no compten. El circuit fa la volta a l'illa: platja, moll, jungla (amb una drecera per un pont estret), volcà i salt per sobre del riu de lava =============== */
/* velocitats en metres per segon. W: mitja amplada de la pista; WD: de la drecera; VORA: metres d'herba fins al límit; GIR/DER: gir normal i derrapant (rad/s) */
const KART={VOLTES:2,W:6.5,WD:3.3,VORA:4,VMAX:25,TURBO:35,HERBA:12,GIR:1.32,DER:.3,G:24,SECS:210};
/* punts [x,z,alçada]. Si es toquen, s'han de repassar els trams de KZ, que van per número de mostra (una cada 2,5 m) */
const PISTA=[[-70,96,2],[-10,100,2],[50,98,2],[104,84,2.6],[134,50,3.4],[146,16,3.8],[163,-7,4.6],[190,-15,5.4],[211,-36,6.4],[206,-65,7.2],[182,-82,7.6],[154,-75,7.6],[130,-54,7],[102,-28,6],[66,-4,6],[50,24,6],[22,42,6.5],[-6,36,7.5],[-20,10,9],[-4,-20,11.5],[30,-40,15],[42,-70,18.5],[20,-98,23],[-24,-104,27],[-66,-100,25.5],[-94,-84,22.5],[-103,-56,18.8],[-104.5,-34,16],[-114,-14,13.4],[-133,-5,11.6],[-152,1,10],[-166,14,8.8],[-168,32,7.8],[-156,46,6.6],[-136,51,5.4],[-118,65,4],[-102,85,2.8]],
  /* dreceres. w: mitja amplada; e: tram de pista per on s'hi entra; a i b: mostres de la pista on comença i on acaba.
     El pont (aigua) és estret i s'hi pot caure. A les altres dues s'hi va a pas de tortuga (v) si no portes turbo: la de l'ogre és la forta (cal un bolet) i la del blat de moro, la suau (n'hi ha prou amb un bon derrapatge) */
  DRECERES=[{id:'pont',w:3.3,aigua:1,e:[212,234],a:206,b:278,tx:'DRECERA',c:'#2eb872',pts:[[96,-22,6],[78,-11,6],[60,-6,6.1],[43,-1,6.6],[27,6,7.2],[11,9,8],[-3,4,9.2],[-11,-5,10.3],[-14,-13,11]]},
    {id:'ogre',w:5,v:4.5,e:[103,124],a:99,b:211,pan:19,tx:'TURBO!',c:'#e8303a',pts:[[143,26,3.7],[147,6,4.3],[146,-8,4.8],[139,-21,5.3],[126,-28,5.7],[110,-27,6],[92,-20,6],[78,-12,6]]},
    {id:'blat',w:5,v:8.5,e:[400,424],a:392,b:464,tx:'TURBO!',c:'#ff8a2b',pts:[[-103,-46,17.6],[-104,-28,15.4],[-109,-8,12.8],[-116,12,10.2],[-121,30,7.8],[-120,46,5.7],[-114,66,3.9]]}],
  KZ={START:14,MOLL:[74,104],COVA:[104,206],JUNGLA:[206,291],VOLCA:[291,399],CAMP:[399,459],SALT:[350,357],TRONC:[230,242],TUNEL:[154,170],BOCA:296,TURBO:[70,146,342],CAIXES:[36,82,182,262,322,362]},VC=[-30,-44];
const ang=a=>Math.atan2(Math.sin(a),Math.cos(a)),sm=(a,b,v)=>ease(clamp((v-a)/(b-a),0,1));
/* un camí: mostres amb la posició, la direcció (tx,tz) i la dreta (nx,nz) */
function cami(pts,tanca){const THREE=T(),cv=new THREE.CatmullRomCurve3(pts.map(q=>new THREE.Vector3(q[0],q[2],q[1])),tanca,'centripetal');cv.arcLengthDivisions=1200;
  const L=cv.getLength(),n=Math.round(L/2.5),q=cv.getSpacedPoints(n);if(tanca)q.pop();const N=q.length,I=i=>tanca?(i%N+N)%N:clamp(i,0,N-1);
  const s=q.map((p,i)=>{const a=q[I(i-1)],b=q[I(i+1)],l=Math.hypot(b.x-a.x,b.z-a.z)||1,tx=(b.x-a.x)/l,tz=(b.z-a.z)/l;return{x:p.x,y:p.y,z:p.z,tx,tz,nx:-tz,nz:tx}});
  const P={s,N,ds:L/n,tanca,I,at:i=>s[I(i)],
    /* punt a la posició u (en mostres) i a d metres cap a la dreta */
    pos(u,d){const i=Math.floor(u),f=u-i,a=s[I(i)],b=s[I(i+1)];return{x:lerp(a.x+a.nx*d,b.x+b.nx*d,f),y:lerp(a.y,b.y,f),z:lerp(a.z+a.nz*d,b.z+b.nz*d,f),yaw:Math.atan2(a.tx,a.tz)}},
    /* mostra més propera, buscant només a prop de l'última: així no salta mai a un altre tros de pista */
    lloc(x,z,i){const D=j=>{const p=s[I(j)];return(p.x-x)**2+(p.z-z)**2};let b=D(i);for(let k=0;k<40;k++){const m=D(i+1),w=D(i-1);if(m<b&&m<=w){b=m;i++}else if(w<b){b=w;i--}else break}if(!tanca)i=clamp(i,0,N-1);
      const p=s[I(i)],f=clamp(((x-p.x)*p.tx+(z-p.z)*p.tz)/P.ds,-.6,.6),o=s[I(i+(f>0?1:-1))];return{i,u:i+f,d:(x-p.x)*p.nx+(z-p.z)*p.nz,y:lerp(p.y,o.y,Math.abs(f)),yaw:Math.atan2(p.tx,p.tz)}}};
  return P}
/* tot el món del cotxe boig (terreny, pista i decorat). Es fa un cop i serveix per a la prova i per a la partida */
let KM=null;
function mon(){
  if(KM)return KM;const THREE=T(),kit=K(),M=cami(PISTA,true),SH=DRECERES.map(q=>Object.assign(cami(q.pts,false),{sh:q})),D=SH[0],{W,WD}=KART,G=new THREE.Group(),[GA,GB]=KZ.SALT,r0=A.rng(77),R=(a,b)=>a+r0()*(b-a);
  /* la rampa del salt */for(let k=0;k<5;k++)M.at(GA-k).y+=1.9*(1-k/5)**1.3;
  /* les dreceres amples surten i arriben a l'alçada de la pista; la de l'ogre puja per la panxa (13 m de llarg a cada banda del melic) */
  for(const P of SH)for(const q of P.s){let b=1e9,y=0;for(const o of M.s){const e=(o.x-q.x)**2+(o.z-q.z)**2;if(e<b){b=e;y=o.y}}q.m=Math.sqrt(b);if(P!==D)q.y=lerp(y,q.y,sm(W,W+12,q.m))}
  const OG=SH[1],BH=4.8,panxa=t=>Math.abs(t)<13?BH*.5*(1+Math.cos(Math.PI*t/13)):0,oc=OG.at(OG.sh.pan),ob=oc.y;OG.s.forEach((q,i)=>{const h=panxa((i-OG.sh.pan)*OG.ds);q.h=h;if(h)q.y=lerp(q.y,ob,h/BH);q.y0=q.y});for(const q of SH[2].s)q.y0=q.y;
  const aire=i=>i>=KZ.MOLL[0]&&i<=KZ.MOLL[1]||i>GA&&i<GB,con=r=>50*Math.pow(Math.max(0,1-r/46),1.25);
  /* riu de lava: del cràter al mar, passant per sota del salt */
  const gp=M.pos((GA+GB)/2,0),lx=gp.x-VC[0],lz=gp.z-VC[1],ll=Math.hypot(lx,lz),dx=lx/ll,dz=lz/ll,LV=r=>Math.max(con(r)-.3,lerp(13,-1.6,clamp((r-30)/62,0,1)));
  const pont=D.s.filter(q=>q.m>W+5);
  function terra(x,z){const q=Math.hypot((x-20)/228,z/134)*(1+.035*Math.sin(Math.atan2(z,x)*5+1)),bay=sm(.82,1.16,Math.hypot((x-160)/56,(z-62)/50)),land=sm(1.03,.86,q)*bay,rv=Math.hypot(x-VC[0],z-VC[1]);
    let h=-3+land*(4.6+3.4*sm(.75,.35,q)+.7*Math.sin(x*.07+z*.03)*Math.cos(z*.06)),v=con(rv);if(rv<8)v=36.5;h=Math.max(h,0)+(h<0?h:0)+v;
    let b=1e9,sw=0,sy=0;for(let i=0;i<M.N;i++){if(aire(i))continue;const p=M.s[i],e=(p.x-x)**2+(p.z-z)**2;if(e<b)b=e;if(e<1600){const w=1/(e+2)**4;sw+=w;sy+=w*p.y}}
    for(let k=1;k<3;k++)for(const p of SH[k].s){const e=(p.x-x)**2+(p.z-z)**2;if(e<b)b=e;if(e<1600){const w=1/(e+2)**4;sw+=w;sy+=w*p.y0}}
    b=Math.sqrt(b);if(sw)h=lerp(h,sy/sw-.32,1-sm(W+5,W+20,b));
    /* la llacuna de sota el pont */
    let l=1e9;for(const p of pont)l=Math.min(l,(p.x-x)**2+(p.z-z)**2);l=Math.sqrt(l);h=lerp(Math.min(h,1.8),h,Math.max(sm(8,15,l),1-sm(W+3,W+9,b)));
    const a=(x-VC[0])*dx+(z-VC[1])*dz,c=Math.abs((x-VC[0])*dz-(z-VC[1])*dx);if(a>7)h=lerp(Math.min(h,LV(a)-.7),h,sm(4,8.5,c));
    return{h,b,rv,l}}
  /* ---- terreny ---- */
  const X0=-216,Z0=-150,CS=3,NX=157,NZ=101,H=new Float32Array(NX*NZ);
  {const p=[],c=[],uv=[],ix=[],INF=[];for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const x=X0+i*CS,z=Z0+j*CS,t=terra(x,z);H[j*NX+i]=t.h;INF.push(t);p.push(x,t.h,z);uv.push(x/5.5,z/5.5);if(i&&j){const a=j*NX+i;ix.push(a-NX-1,a-1,a-NX,a-NX,a-1,a)}}
    const g=geoOf(p,null,ix),n=g.attributes.normal,q=new THREE.Color(),C=s=>new THREE.Color(s),sor=C('#f3dca2'),mol=C('#d9b77c'),gA=C('#6fb84c'),gB=C('#97cf62'),ter=C('#8d6a45'),ro=C('#5b5262'),roB=C('#79697a');
    for(let k=0;k<INF.length;k++){const{h,rv}=INF[k],x=p[k*3],z=p[k*3+2],w=.5+.3*Math.sin(x*.13+Math.sin(z*.1)*2)+.2*Math.sin(z*.21);q.copy(gA).lerp(gB,w);q.lerp(ter,sm(.86,.66,n.getY(k)));q.lerp(sor,sm(3.6,2.5,h));q.lerp(mol,sm(.7,-.4,h));
      const v=sm(74,54,rv+w*9)*sm(6,12,h);if(v){q.lerp(w>.55?roB:ro,v)}c.push(q.r,q.g,q.b)}
    g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));lawn(new THREE.Group(),4,4,0,0,0);G.add(new THREE.Mesh(g,lawn.m))}
  const alt=(x,z)=>{const u=clamp((x-X0)/CS,0,NX-1.01),v=clamp((z-Z0)/CS,0,NZ-1.01),i=Math.floor(u),j=Math.floor(v),k=j*NX+i;return lerp(lerp(H[k],H[k+1],u-i),lerp(H[k+NX],H[k+NX+1],u-i),v-j)};
  /* ---- pista: tires de color, amb vorada de ratlles ---- */
  const TI=()=>{const p=[],c=[],ix=[];return{q(a,b,d,e,col){const k=p.length/3,C=new THREE.Color(col);p.push(...a,...b,...d,...e);for(let i=0;i<4;i++)c.push(C.r,C.g,C.b);ix.push(k,k+1,k+2,k+2,k+1,k+3)},
    mesh(basic){const g=geoOf(p,p.map((_,i)=>i%3===1?1:0),ix);g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));return new THREE.Mesh(g,basic?new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,toneMapped:false}):new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}))}}};
  const zona=i=>i>=KZ.MOLL[0]&&i<KZ.MOLL[1]?1:i>=KZ.JUNGLA[0]&&i<KZ.JUNGLA[1]?2:i>=KZ.VOLCA[0]&&i<KZ.VOLCA[1]?3:i>=KZ.CAMP[0]&&i<KZ.CAMP[1]?2:i>=KZ.COVA[0]&&i<KZ.COVA[1]?4:0;
  {const t=TI(),COL=[['#e3c184','#dcb878'],['#b98552','#a87443'],['#a8764c','#a06f46'],['#514a5a','#4a4453'],['#7c8f9e','#748795']],CB=[['#ff5a5f','#fff6e6'],['#7d5231','#7d5231'],['#ffd166','#3f8f45'],['#ff8a2b','#2a2530'],['#49d6e0','#fff6e6']];
    for(let i=0;i<M.N;i++){if(i>=GA&&i<GB)continue;const z=zona(i),a=M.at(i),b=M.at(i+1),V=(s,d,y)=>[s.x+s.nx*d,s.y+(y||0),s.z+s.nz*d],mid=(d,f)=>{const u=V(a,d),v=V(b,d);return u.map((q,k)=>lerp(q,v[k],f))},E=W+.8;
      if(z===1)for(let k=0;k<3;k++)t.q(mid(-W,k/3),mid(W,k/3),mid(-W,(k+.93)/3),mid(W,(k+.93)/3),COL[1][(i+k)&1]);else t.q(V(a,-W),V(a,W),V(b,-W),V(b,W),COL[z][i&1]);
      for(const s of[-1,1]){t.q(V(a,s*W,.03),V(a,s*E,.1),V(b,s*W,.03),V(b,s*E,.1),CB[z][i&1]);t.q(V(a,s*E,.1),V(a,s*E,-1.1),V(b,s*E,.1),V(b,s*E,-1.1),kit.tone(CB[z][i&1],-.35))}
      if(z!==1&&i%4<2)t.q(V(a,-.16,.03),V(a,.16,.03),V(b,-.16,.03),V(b,.16,.03),z===3?'#ffb347':'#fff3d6')}
    /* els dos llavis del salt */for(const i of[GA,GB]){const a=M.at(i);t.q([a.x-a.nx*W,a.y,a.z-a.nz*W],[a.x+a.nx*W,a.y,a.z+a.nz*W],[a.x-a.nx*W,a.y-6,a.z-a.nz*W],[a.x+a.nx*W,a.y-6,a.z+a.nz*W],'#3a3441')}
    /* la drecera: taulons separats */
    for(let j=0;j<D.N-1;j++)for(let k=0;k<3;k++){const o=D.pos(j+k/3,0);if(M.s.some(p=>(p.x-o.x)**2+(p.z-o.z)**2<(W+.6)**2))continue;/* damunt de la pista, sense taulons */const a=D.pos(j+k/3,-WD),b=D.pos(j+k/3,WD),c=D.pos(j+(k+.8)/3,-WD),e=D.pos(j+(k+.8)/3,WD),y=D.at(j).m<W+2?-.12:.04;t.q([a.x,a.y+y,a.z],[b.x,b.y+y,b.z],[c.x,c.y+y,c.z],[e.x,e.y+y,e.z],['#c99559','#b98348','#d6a468'][(j+k)%3])}
    /* les dreceres amples: herba alta fins a la panxa i terra llaurada al blat de moro */
    for(let k=1;k<3;k++){const P=SH[k],w=P.sh.w;for(let j=0;j<P.N-1;j++){const a=P.at(j),b=P.at(j+1);if(a.m<W-1||a.h||b.h)continue;for(let n=0;n<6;n++){const y=a.m<W+6?-.16:.02,d=-w+n*w/3,V=(q,d)=>[q.x+q.nx*d,q.y0+y,q.z+q.nz*d];t.q(V(a,d),V(a,d+w/3),V(b,d),V(b,d+w/3),k===1?['#4f9a3d','#5fae49'][(n+j)&1]:['#8a5f3a','#a87647'][n&1])}}}
    G.add(t.mesh());
    /* fletxes de turbo i línia de sortida */
    const f=TI();for(const u of KZ.TURBO)for(let k=0;k<3;k++)for(const s of[-1,1]){const a=M.pos(u+k*.9+.8,0),b=M.pos(u+k*.9,s*3.6),c=M.pos(u+k*.9+1.3,0),e=M.pos(u+k*.9+.5,s*3.6);f.q(...[a,b,c,e].map(q=>[q.x,q.y+.09,q.z]),k%2?'#ffe45c':'#37e0ff')}
    for(let k=0;k<2;k++)for(let i=0;i<12;i++){const w=W/6,a=[0,1].flatMap(v=>[0,1].map(h=>M.pos(KZ.START+(k+v)*.45,-W+(i+h)*w)));f.q(...a.map(q=>[q.x,q.y+.07,q.z]),(i+k)&1?'#1f2d3d':'#ffffff')}
    G.add(f.mesh(1))}
  /* ---- lava i aigua ---- */
  const lava=new THREE.MeshBasicMaterial({toneMapped:false,map:canvasTex(128,256,(g,w,h)=>{g.fillStyle='#ff5a14';g.fillRect(0,0,w,h);for(let i=0;i<70;i++){const x=R(0,w),y=R(0,h),r=R(5,20);for(const o of[-h,0,h]){g.fillStyle=i%3?'#ff9a1f':i%2?'#ffd84a':'#d8330c';g.beginPath();g.ellipse(x,y+o,r*.6,r*1.5,0,0,7);g.fill()}}})});lava.map.wrapS=lava.map.wrapT=THREE.RepeatWrapping;
  {const p=[],uv=[],ix=[];for(let i=0;i<=40;i++){const r=6+i*2.2,y=LV(r)+.35;for(const s of[-1,1])p.push(VC[0]+dx*r+dz*s*5.6,y,VC[1]+dz*r-dx*s*5.6),uv.push(s*.5+.5,i*.16);if(i){const k=i*2;ix.push(k-2,k-1,k,k,k-1,k+1)}}const g=geoOf(p,null,ix);g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));lava.side=THREE.DoubleSide;G.add(new THREE.Mesh(g,lava));
    const c=new THREE.Mesh(new THREE.CircleGeometry(9.5,28),lava);c.rotation.x=-Math.PI/2;c.position.set(VC[0],37.6,VC[1]);G.add(c)}
  const wv=waves();wv.repeat.set(70,70);const sea=new THREE.Mesh(new THREE.PlaneGeometry(1300,1300),mar(new THREE.MeshStandardMaterial({color:'#35b4d6',roughness:.3,normalMap:wv,normalScale:new THREE.Vector2(.35,.35)})));sea.rotation.x=-Math.PI/2;G.add(sea);
  {const l=new THREE.Mesh(new THREE.PlaneGeometry(84,42),new THREE.MeshStandardMaterial({color:'#3fc7c0',roughness:.25}));l.rotation.x=-Math.PI/2;l.position.set(24,3.3,1);G.add(l)}
  /* ---- decorat, a trossos: cada finestra només dibuixa els que té al davant ---- */
  const TR=new Map(),B=(x,z)=>{const k=Math.floor(x/62)+','+Math.floor(z/62);if(!TR.has(k))TR.set(k,kit.Part());return TR.get(k)};
  const lliure=(x,z,m)=>{for(const p of M.s)if((p.x-x)**2+(p.z-z)**2<m*m)return false;for(const P of SH)for(const p of P.s)if((p.x-x)**2+(p.z-z)**2<(m-3)**2)return false;{const n=clamp((x-oc.x)*oc.nx+(z-oc.z)*oc.nz,-24,30);if(Math.hypot(x-oc.x-oc.nx*n,z-oc.z-oc.nz*n)<15)return false}return Math.abs((x-VC[0])*dz-(z-VC[1])*dx)>9||(x-VC[0])*dx+(z-VC[1])*dz<0};
  const FR=ramp('#256f41','#3f9d47','#8fce58'),palmera=(x,z,h,q)=>{const P=B(x,z),y=alt(x,z),a=R(0,6),cx=Math.cos(a)*q,cz=Math.sin(a)*q;P.add(kit.tube([[0,-.6,0,.55],[cx*.1,.5,cz*.1,.38],[cx*.35,h*.5,cz*.35,.29],[cx,h,cz,.22]],{seg:8,sub:6}),(u,b)=>Math.sin(b*7)>.35?'#7d5231':at(ramp('#96653b','#c29560'),b/h),[x,y,z]);
    for(let k=0;k<9;k++)P.add(frondG(),(u,b)=>at(FR,(k<3?.55:.12)+u*.14),[x+cx,y+h+(k<3?.12:-.05),z+cz],{r:[0,k*(k<3?2.1:1.05)+a,k<3?.42:.02],s:1.15});for(let k=0;k<3;k++)P.add(kit.ball(8,6),'#7a4a28',[x+cx+Math.cos(k*2.1)*.36,y+h-.35,z+cz+Math.sin(k*2.1)*.36],{s:.3})};
  const roca=(P,x,y,z,s,c)=>P.add(new THREE.DodecahedronGeometry(1,0),(u,v)=>at(ramp(kit.tone(c,-.2),c,kit.tone(c,.25)),.5+v*.5),[x,y,z],{s:[s,s*.75,s*.9],r:[R(0,3),R(0,3),0],flat:1});
  for(let k=0,n=0;k<1300&&n<84;k++){const x=R(-200,240),z=R(-128,128),h=alt(x,z);if(h>.7&&h<3.6&&lliure(x,z,W+7)){palmera(x,z,R(6.5,10),R(.6,2.6));n++}}
  for(let k=0,n=0;k<2400&&n<185;k++){const x=R(-185,215),z=R(-90,84),h=alt(x,z);if(h>4&&h<16&&Math.hypot(x-VC[0],z-VC[1])>52&&lliure(x,z,W+7.5)){tree(B(x,z),x,h-.2,z,R(1.15,2.1),k,lliure(x,z,W+14)?1:0);n++}}
  /* la vora de la pista es veu: mates a la jungla, pedres a la platja, basalt i cristalls al volcà */
  for(let i=0;i<M.N;i+=2){const z=zona(i);if(z===1||i>GA-2&&i<GB+2)continue;for(const s of[-1,1]){const p=M.pos(i+R(-.4,.4),s*(W+KART.VORA+R(1.4,2.6))),P=B(p.x,p.z);if(!lliure(p.x,p.z,W+KART.VORA+.5))continue;const y=alt(p.x,p.z);
      if(z===2){if(i%6)P.add(puffG(i&3,1),(u,v,w)=>at(ramp(...TREE[(i>>1)&3]),.35+.3*v+clamp((u*u+v*v+w*w-1)*.6,-.08,.26)),[p.x,y+.5,p.z],{s:[R(1.1,1.7),R(.9,1.3),R(1.1,1.7)]});else{const q=R(.8,1.4);P.add(kit.loft([[0,.3,.3],[.8,.24,.24],[1,.26,.26]],{seg:9,sub:2}),'#fff3df',[p.x,y,p.z],{s:q});P.add(kit.loft([[.8,.4,.4],[.85,1,1],[1.2,.85,.85],[1.55,.4,.4],[1.6,.02,.02]],{seg:14,sub:2}),(u,v,w)=>Math.sin(u*7)*Math.sin(w*7)>.45?'#fff':'#ff4d5e',[p.x,y,p.z],{s:q})}}
      else if(z===4){if(i%4)roca(P,p.x,y+.3,p.z,R(.9,1.6),'#8796a3');else for(let k=0;k<3;k++)P.add(cone(.38,R(1.4,2.8),6),['#5fe3ee','#ff8fd0','#b79bff'][k],[p.x+R(-.7,.7),y+.7,p.z+R(-.7,.7)],{r:[R(-.4,.4),0,R(-.4,.4)],flat:1})}
      else if(z===3){if(i%6)roca(P,p.x,y+.3,p.z,R(1,1.7),'#5d5466');else for(let k=0;k<3;k++)P.add(cone(.36,R(1.4,2.6),5),k%2?'#ff7a3d':'#ffb347',[p.x+R(-.6,.6),y+.7,p.z+R(-.6,.6)],{r:[R(-.35,.35),0,R(-.35,.35)],flat:1})}
      else roca(P,p.x,y+.2,p.z,R(.7,1.2),i%4?'#d8bd8c':'#c9a877')}}
  /* moll: pilons, corda i fanals */
  for(let i=KZ.MOLL[0];i<=KZ.MOLL[1];i+=2)for(const s of[-1,1]){const p=M.pos(i,s*(W+.9)),n=M.pos(i+2,s*(W+.9)),P=B(p.x,p.z);P.add(cyl(.3,.34,p.y+5.4,9),'#7d5231',[p.x,(p.y+1.4-4)/2,p.z]);P.add(kit.ball(9,7),'#fff3df',[p.x,p.y+1.45,p.z],{s:.36});if(i<KZ.MOLL[1]-1)P.add(kit.tube([[p.x,p.y+1.1,p.z,.09],[(p.x+n.x)/2,(p.y+n.y)/2+.65,(p.z+n.z)/2,.09],[n.x,n.y+1.1,n.z,.09]],{seg:6,sub:3}),'#e9d3a0')}
  /* pont de la drecera: pals i corda baixa */
  for(let j=4;j<D.N-4;j+=3)for(const s of[-1,1]){if(D.at(j).m<W+3)continue;const p=D.pos(j,s*(WD+.15)),P=B(p.x,p.z);P.add(cyl(.13,.16,p.y+1,7),'#6b4426',[p.x,(p.y+.6)/2,p.z])}
  /* tronc gegant buit, per on es passa per dins */
  {const[a,b]=KZ.TRONC,P=B(M.at(a).x,M.at(a).z),SG=22,mk=(r,inn)=>{const p=[],ix=[];for(let i=a;i<=b;i++){const o=M.at(i);for(let k=0;k<=SG;k++){const t=-.32+k/SG*(Math.PI+.64),q=r*(1+.03*Math.sin(t*9+i)+(inn?0:.05*Math.sin(t*3+i*.7)));p.push(o.x+o.nx*Math.cos(t)*q,o.y+Math.sin(t)*q*.92,o.z+o.nz*Math.cos(t)*q);if(i>a&&k){const w=(i-a)*(SG+1)+k,v=w-SG-1;inn?ix.push(v-1,v,w-1,w-1,v,w):ix.push(v-1,w-1,v,v,w-1,w)}}}return geoOf(p,null,ix)};
    P.add(mk(W+4.2),(x,y,z)=>at(ramp('#4f3521','#7d5735','#a67c4e'),.5+.4*Math.sin(x*1.7+z*1.3+Math.sin(y)*.8)));P.add(mk(W+3,1),(x,y,z)=>at(ramp('#6b4527','#94663c'),.5+.5*Math.sin(y*2.1+x*.3)),undefined,{flat:1});
    for(const i of[a,b]){const o=M.at(i),p=[];for(let k=0;k<=14;k++){const t=-.3+k/14*(Math.PI+.6),r=W+3.6;p.push([o.x+o.nx*Math.cos(t)*r,o.y+Math.sin(t)*r*.92,o.z+o.nz*Math.cos(t)*r,.72])}P.add(kit.tube(p,{seg:8,sub:2}),'#e2b57c')}
    for(let k=0;k<9;k++){const o=M.at(a+1+k*(b-a-2)/8|0),t=R(.7,2.4),r=W+4.3;P.add(puffG(k&3,1),(u,v)=>at(ramp(...TREE[k&3]),.45+.3*v),[o.x+o.nx*Math.cos(t)*r,o.y+Math.sin(t)*r*.92,o.z+o.nz*Math.cos(t)*r],{s:[2,1,2]})}}
  /* cova de cristalls: s'hi entra i se'n surt travessant una cascada */
  const aigua=new THREE.MeshBasicMaterial({transparent:true,opacity:.8,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,map:canvasTex(128,128,(g,w,h)=>{g.fillStyle='#7fdcf2';g.fillRect(0,0,w,h);for(let i=0;i<46;i++){const x=R(0,w),y=R(0,h),l=R(20,60);g.fillStyle=i%3?'#ffffff':'#4fc0e2';for(const o of[-h,0,h])g.fillRect(x,y+o,R(1.5,5),l)}})});aigua.map.wrapS=aigua.map.wrapT=THREE.RepeatWrapping;aigua.map.repeat.set(2,1);
  {const[a,b]=KZ.TUNEL,o0=M.at((a+b)>>1),P=B(o0.x,o0.z),SG=20,CR=['#5fe3ee','#ff8fd0','#b79bff','#fff0a8'],mk=(r,inn)=>{const p=[],ix=[];for(let i=a;i<=b;i++){const o=M.at(i);for(let k=0;k<=SG;k++){const t=-.3+k/SG*(Math.PI+.6),q=r*(1+(inn?.05:.13)*Math.sin(t*7+i*1.7)*Math.cos(i*.9+t*2));p.push(o.x+o.nx*Math.cos(t)*q,o.y+Math.sin(t)*q*.95,o.z+o.nz*Math.cos(t)*q);if(i>a&&k){const w=(i-a)*(SG+1)+k,v=w-SG-1;inn?ix.push(v-1,v,w-1,w-1,v,w):ix.push(v-1,w-1,v,v,w-1,w)}}}return geoOf(p,null,ix)};
    P.add(mk(W+5.6),(x,y,z)=>at(ramp('#6d7c89','#8fa0ad','#7cc06a'),clamp((y-o0.y-3)/11,0,1)),undefined,{flat:1});P.add(mk(W+3.2,1),(x,y,z)=>at(ramp('#4a4f7a','#7a6fb0'),.5+.5*Math.sin(y*1.3+x*.4)),undefined,{flat:1});
    for(let i=a+1;i<b;i++)for(let k=0;k<4;k++){const o=M.at(i),t=[.12,.75,2.4,3.02][k]+R(-.15,.15),q=W+2.9,l=R(1.2,2.5);P.add(cone(R(.3,.55),l,6),CR[(i+k)&3],[o.x+o.nx*Math.cos(t)*q,o.y+Math.sin(t)*q*.95,o.z+o.nz*Math.cos(t)*q],{r:[R(-.5,.5)+(Math.sin(t)>.5?Math.PI:0),0,R(-.5,.5)],flat:1})}
    for(const i of[a,b]){const o=M.at(i),w=new THREE.Mesh(new THREE.PlaneGeometry(2*W+4,10.4),aigua);w.position.set(o.x,o.y+4.6,o.z);w.rotation.y=Math.atan2(-o.tx,-o.tz);w.renderOrder=3;G.add(w);for(let k=0;k<=12;k++){const t=-.15+k/12*(Math.PI+.3),q=W+4.6;roca(P,o.x+o.nx*Math.cos(t)*q,o.y+Math.sin(t)*q*.95,o.z+o.nz*Math.cos(t)*q,R(1.5,2.3),k%3?'#8796a3':'#74916c')}}}
  /* l'ogre gegant que dorm al mig del revolt: la drecera li passa per sobre de la panxa. Si algú hi passa, obre els ulls */
  const og=Fig.ogre(),dorm={t:0};{const E=1.5,g=og.g,p=[],ix=[],n=26;if(og.club)og.club.visible=false;g.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=false});g.scale.setScalar(E);g.matrixAutoUpdate=true;const Y=new THREE.Vector3(oc.nx,0,oc.nz),Z=new THREE.Vector3(0,1,0),X=new THREE.Vector3().crossVectors(Y,Z);g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X,Y,Z));g.position.set(oc.x-oc.nx*12.8*E,ob+BH-7.7*E,oc.z-oc.nz*12.8*E);
    og.arms.forEach((a,i)=>{a.rotation.set(-.25,0,(i?1:-1)*2.45)});og.legs.forEach((l,i)=>l.rotation.set(-.12,0,(i?1:-1)*.22));og.buckle.visible=false;for(const o of[og.head,...og.arms,...og.legs])o.position.z+=4.6;og.head.rotation.set(.15,.55,0);G.add(g);
    for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){const t=-13+i,d=-13+j,h=panxa(t)*(1-sm(6,13,Math.abs(d)));p.push(oc.x+oc.tx*t+oc.nx*d,h-.12,oc.z+oc.tz*t+oc.nz*d);if(i&&j){const a=i*(n+1)+j;ix.push(a-n-2,a-n-1,a-1,a-1,a-n-1,a)}}
    const P=kit.Part();P.add(geoOf(p,null,ix),(x,y,z)=>{const t=(x-oc.x)*oc.tx+(z-oc.z)*oc.tz,d=(x-oc.x)*oc.nx+(z-oc.z)*oc.nz,m=Math.hypot(t,d);return m<1.1?'#7f9a45':kit.mix('#86b84a','#c3d67c',1-sm(4,11,m))});dorm.b=P.mesh();dorm.b.material=dorm.b.material.clone();dorm.b.material.side=THREE.DoubleSide;dorm.b.castShadow=false;dorm.b.position.y=ob;G.add(dorm.b);
    dorm.z=[0,1,2].map(()=>{const z=new THREE.Sprite(new THREE.SpriteMaterial({transparent:true,depthWrite:false,map:canvasTex(96,96,(q,w)=>{q.font='900 84px "Titols",sans-serif';q.textAlign='center';q.textBaseline='middle';q.lineWidth=12;q.strokeStyle='#1f2d3d';q.strokeText('Z',w/2,w/2+4);q.fillStyle='#fff';q.fillText('Z',w/2,w/2+4)})}));G.add(z);return z})}
  /* camp de blat de moro: les plantes s'ajeuen quan hi passa un cotxe */
  const bl=(()=>{const P=kit.Part(),C=SH[2],l=[];P.add(kit.tube([[0,-.3,0,.07],[.03,1.2,0,.06],[0,2.3,0,.03]],{seg:5,sub:2}),'#6fa83a');for(let k=0;k<5;k++){const a=k*2.4,c=Math.cos(a),q=Math.sin(a),y=.4+k*.32;P.add(kit.tube([[0,y,0,.05],[c*.4,y+.45,q*.4,.11],[c*.85,y+.25,q*.85,.02]],{seg:4,sub:2,flat:.3}),k%2?'#7fbf45':'#5f9f38')}P.add(kit.ball(7,6),'#ffd23f',[.16,1.35,.05],{s:[.13,.32,.13]});P.add(cone(.12,.5,5),'#e8c777',[0,2.45,0]);
    for(let i=4;i<C.N-3;i++)for(let k=0;k<11;k++){const q=C.pos(i+R(-.35,.35),-9+k*1.8+R(-.4,.4));if(M.s.some(o=>(o.x-q.x)**2+(o.z-q.z)**2<(W+2)**2))continue;l.push({x:q.x,y:alt(q.x,q.z),z:q.z,a:R(0,6),s:R(.85,1.2),f:0,yaw:0})}
    const g=P.mesh(),Q=Math.ceil(l.length/5),ms=[0,1,2,3,4].map(k=>new THREE.InstancedMesh(g.geometry,g.material,Math.min(Q,l.length-k*Q)))/* a trossos, seguint el camí: el camp que queda fora de la finestra no es dibuixa */,e=new THREE.Matrix4(),q1=new THREE.Quaternion(),q2=new THREE.Quaternion(),ax=new THREE.Vector3(),up=new THREE.Vector3(0,1,0),v=new THREE.Vector3(),sc=new THREE.Vector3(),
      put=(o,i)=>{const k=clamp(o.f/.5,0,1);q1.setFromAxisAngle(up,o.a);q2.setFromAxisAngle(ax.set(Math.cos(o.yaw),0,-Math.sin(o.yaw)),k*1.4);ms[i/Q|0].setMatrixAt(i%Q,e.compose(v.set(o.x,o.y,o.z),q2.multiply(q1),sc.setScalar(o.s)))};l.forEach(put);ms.forEach(m=>{m.computeBoundingSphere();if(window.Lod)Lod.add(m,[.5]);G.add(m)});
    return(cs,dt,fx)=>{const c2=cs.filter(c=>c.P===C&&!c.air);let ch=0;l.forEach((o,i)=>{let h=0;for(const c of c2)if((c.x-o.x)**2+(c.z-o.z)**2<3){h=1;if(o.f<=0&&i%3===0)fx.burst(o.x,o.y+1.4,o.z,3,['#7fbf45','#ffd23f'],.7);o.yaw=c.yaw}if(h)o.f=5;else if(o.f>0)o.f=Math.max(0,o.f-dt);else return;put(o,i);ch|=1<<(i/Q|0)});ms.forEach((m,k)=>{if(ch>>k&1)m.instanceMatrix.needsUpdate=true})}})();
  /* cap d'ogre de pedra: s'hi entra per la boca, cap al volcà */
  {const o=M.at(KZ.BOCA),g=new THREE.Group(),P=kit.Part(),V='#7f9a58',Vd='#647d45',E=W+1.6;for(const s of[-1,1]){P.add(kit.loft([[-2,2.4,2.6],[2,2.6,2.8],[6,2.3,2.6],[9,2.9,2.8],[11,1.6,2]],{seg:14,sub:3}),(x,y)=>kit.mix(Vd,V,clamp(y/9,0,1)),[s*(E+1.6),0,0]);P.add(kit.ball(14,10),V,[s*(E+4.4),11.5,0],{s:[2.6,1.5,.9],r:[0,0,s*.45]});
      P.add(kit.ball(16,12),'#ffe9a8',[s*3.3,13,2.7],{s:[1.75,1.5,.9]});P.add(kit.ball(12,9),'#1f1a22',[s*3,12.9,3.5],{s:[.7,.85,.4]});P.add(kit.tube([[s*1.2,14.2,3.2,.35],[s*3.2,15.1,3.2,.6],[s*5.4,14.6,2.8,.3]],{seg:8}),'#3f4f2b');P.add(cone(.75,2.6,10),'#fff3df',[s*(W-1.2),8.4,1.6],{r:[Math.PI,0,0]})}
    P.add(kit.ball(26,18),(x,y)=>kit.mix(Vd,V,clamp(y+.6,0,1)),[0,12.7,0],{s:[E+2.4,4.4,3.1]});P.add(kit.ball(16,12),kit.tone(V,.1),[0,11.6,3.2],{s:[1.8,1.35,1.3]});for(let k=-2;k<3;k++)P.add(cone(.5,1.3,8),'#fff3df',[k*1.9,8.2,1.4],{r:[Math.PI,0,0]});for(let k=0;k<5;k++)P.add(puffG(k&3,1),(u,v)=>at(ramp(...TREE[0]),.45+.3*v),[(k-2)*2.4,16.6-Math.abs(k-2)*.5,0],{s:[1.7,1.1,1.6]});
    const m=P.mesh();g.add(m);g.position.set(o.x,o.y,o.z);g.rotation.y=Math.atan2(-o.tx,-o.tz);G.add(g)}
  /* arc de sortida */
  {const o=M.at(KZ.START),g=new THREE.Group(),P=kit.Part();for(const s of[-1,1]){P.add(kit.tube([[s*(W+1.6),-1,0,.6],[s*(W+1.4),4,0,.48],[s*(W+1),9.6,0,.4]],{seg:10}),(x,y)=>Math.sin(y*4)>.3?'#7d5231':'#b98552');for(let k=0;k<8;k++)P.add(frondG(),(u)=>at(FR,.2+u*.14),[s*(W+1),9.8,0],{r:[0,k*.79,.1],s:.9})}
    g.add(P.mesh());const t=new THREE.Mesh(new THREE.PlaneGeometry(2*W+1.4,2.7),new THREE.MeshBasicMaterial({toneMapped:false,side:THREE.DoubleSide,map:canvasTex(1024,200,(q,w,h)=>{q.fillStyle='#1f2d3d';q.fillRect(0,0,w,h);for(let i=0;i<32;i++)for(let j=0;j<2;j++){q.fillStyle=(i+j)&1?'#fff':'#1f2d3d';q.fillRect(i*32,j?h-22:0,32,22)}q.font='400 118px "Titols",sans-serif';q.textAlign='center';q.textBaseline='middle';q.fillStyle='#ffd166';q.fillText('SAMBA CUP',w/2,h/2+6)})}));t.position.y=7.9;g.add(t);g.position.set(o.x,o.y,o.z);g.rotation.y=Math.atan2(-o.tx,-o.tz);G.add(g)}
  /* cartells: fletxes als revolts forts i la drecera */
  const cart=(p,yaw,tx,bg)=>{const g=new THREE.Group(),P=kit.Part();for(const s of[-1,1])P.add(cyl(.14,.17,3.2,7),'#6b4426',[s*1.5,1.2,0]);g.add(P.mesh());const m=new THREE.Mesh(new THREE.PlaneGeometry(4.4,1.7),new THREE.MeshBasicMaterial({toneMapped:false,side:THREE.DoubleSide,map:canvasTex(352,136,(q,w,h)=>{q.fillStyle='#1f2d3d';q.fillRect(0,0,w,h);q.fillStyle=bg;q.fillRect(8,8,w-16,h-16);q.fillStyle='#fff';q.font=`400 ${tx.length>4?66:100}px "Titols",sans-serif`;q.textAlign='center';q.textBaseline='middle';q.fillText(tx,w/2,h/2+4)})}));m.position.y=2.7;g.add(m);g.position.set(p.x,alt(p.x,p.z),p.z);g.rotation.y=yaw;G.add(g)};
  for(let i=6;i<M.N;i+=9){const a=M.at(i-4),b=M.at(i+4),t=ang(Math.atan2(b.tx,b.tz)-Math.atan2(a.tx,a.tz));if(Math.abs(t)<.72||zona(i)===1||DRECERES.some(q=>i>q.e[0]-4&&i<q.e[1])||i>KZ.TUNEL[0]-3&&i<KZ.TUNEL[1]+1||i>GA-8&&i<GB+8)continue;const s=t>0?1:-1,p=M.pos(i+2,s*(W+KART.VORA+1)),q=M.at(i-5);cart(p,Math.atan2(q.x-p.x,q.z-p.z),t>0?'‹‹‹':'›››','#ff5a5f')}
  /* a l'entrada de cada drecera, al costat de fora. TURBO! vol dir que sense turbo no surt a compte */
  for(const P of SH){const h=P.sh,k=P.s.findIndex((o,i)=>i>3&&M.s.every(m=>(m.x-o.x)**2+(m.z-o.z)**2>(W+3)**2)),o=P.at(k),m=M.at(M.lloc(o.x,o.z,h.a+k).i),l=Math.sign((m.x-o.x)*o.nx+(m.z-o.z)*o.nz)||1,p=P.pos(k+1,-l*(h.w+2.6)),q=M.at(h.e[0]-6);cart(p,Math.atan2(q.x-p.x,q.z-p.z),h.tx,h.c)}
  /* para-sols i tovalloles a la platja */
  for(let k=0;k<11;k++){const p=M.pos(R(4,66),(k%2?1:-1)*R(W+8,W+15)),h=alt(p.x,p.z);if(h<.5||h>4||!lliure(p.x,p.z,W+6))continue;const P=B(p.x,p.z),c=pick(['#ff5a5f','#3a86ff','#ffd166','#ff8fd0']);P.add(cyl(.08,.08,3.4,6),'#fff3df',[p.x,h+1.6,p.z],{r:[.12,0,0]});P.add(cone(2.1,1,12),(x,y,z)=>Math.floor((Math.atan2(z,x)/TAU+1)*12)%2?c:'#fffaf0',[p.x,h+3.4,p.z+.2],{r:[.12,0,0]});P.add(box(1.1,.08,2.4),kit.tone(c,.3),[p.x+1.9,h+.06,p.z])}
  TR.forEach(P=>{const m=P.mesh();m.castShadow=m.receiveShadow=false;if(window.Lod)Lod.add(m,[.25,.6,1.4]);/* de lluny, menys triangles (com al tauler) */G.add(m)});
  const fum=[];for(let k=0;k<6;k++){const c=cloud(G,VC[0],44,VC[1],3);c.k=k/6;fum.push(c)}for(let i=0;i<16;i++){const a=i/16*TAU;cloud(G,Math.cos(a)*R(210,270),R(48,85),Math.sin(a)*R(190,250),R(6,10))}
  let tt=0;const viu=new Set([...fum,...dorm.z,dorm.b]);og.g.traverse(o=>viu.add(o));G.traverse(o=>{if(o.isMesh)o.userData.keep=1;o.updateMatrix();if(!viu.has(o))o.matrixAutoUpdate=false});
  return KM={M,D,SH,G,alt,bl,desperta(){dorm.t=2.6},step(dt){tt+=dt;
    /* l'ogre respira: la panxa (i la drecera) puja i baixa, la boca s'obre i surten les Z */
    {const re=Math.sin(tt*1.5),d=dorm.t=Math.max(0,dorm.t-dt),k=1+re*.05;dorm.b.scale.y=k;OG.s.forEach(q=>{if(q.h)q.y=q.y0+q.h*k});og.pain.visible=d<=0;og.jaw.rotation.x=d>0?.45:.12+.12*re;og.brows.forEach(b=>b.position.y=2.15+(d>0?.6:0));og.head.rotation.z=d>0?Math.sin(d*14)*.05:0;
      dorm.z.forEach((z,i)=>{const f=(tt*.33+i/3)%1;z.visible=d<=0;z.position.set(oc.x+oc.nx*(20+f*4),ob+7+f*9,oc.z+oc.nz*(20+f*4));z.scale.setScalar(1.5+f*2.6);z.material.opacity=Math.min(1,(1-f)*2.5)})}
    aigua.map.offset.y=tt*.9;lava.map.offset.y=-tt*.22;wv.offset.set(tt*.01,tt*.016);fum.forEach(c=>{c.k=(c.k+dt*.09)%1;c.position.set(VC[0]+c.k*9,40+c.k*32,VC[1]);c.scale.setScalar(2.2+c.k*5)})}}}
/* el cotxe: una bestiola amb rodes, ulls saltons i una plataforma al darrere per al copilot */
function cotxe(col){const THREE=T(),kit=K(),g=new THREE.Group(),P=kit.Part(),dk=kit.tone(col,-.3),lt=kit.tone(col,.35),sq=a=>1/Math.pow(Math.pow(Math.abs(Math.cos(a)),5)+Math.pow(Math.abs(Math.sin(a)),5),.2),wheel=(Q,x,y,z,r,w)=>{Q.add(cyl(r,r,w,18),'#2a2d38',[x,y,z],{r:[0,0,Math.PI/2]});Q.add(cyl(r*.55,r*.55,w+.06,12),'#ffd166',[x,y,z],{r:[0,0,Math.PI/2]})};
  P.add(kit.loft([[.34,.72,1.5,.1],[.46,.92,1.85,.1],[.8,.98,1.95,.12],[1,.9,1.8,.1],[1.06,.7,1.5,.1]],{seg:36,sub:3,mod:sq}),(x,y)=>y<.55?dk:col);P.add(kit.ball(20,14),col,[0,.82,1.75],{s:[.86,.5,.75]});P.add(kit.ball(16,10),dk,[0,1.05,.25],{s:[.62,.12,.8]});
  P.add(box(1.7,.16,1.05),'#b98552',[0,.86,-1.75]);P.add(box(.5,.05,1.4),lt,[0,1.26,1.75],{r:[.12,0,0]});
  /* barra on s'agafa el copilot, volant i tubs d'escapament */
  P.add(kit.tube([[-.72,.9,-1.25,.06],[-.7,1.75,-1.2,.06],[0,1.85,-1.18,.06],[.7,1.75,-1.2,.06],[.72,.9,-1.25,.06]],{seg:7}),'#fff3df');P.add(new THREE.TorusGeometry(.27,.055,7,18),'#2a2d38',[0,1.5,1.02],{r:[-.5,0,0]});for(const s of[-1,1]){P.add(cyl(.15,.18,.7,10),'#c9d2dc',[s*.5,.6,-2.05],{r:[Math.PI/2,0,0]});wheel(P,s*1.06,.52,-1.2,.52,.42);
    P.add(kit.tube([[s*.42,1.1,1.8,.09],[s*.5,1.6,1.85,.08]],{seg:7}),col);P.add(kit.ball(14,10),'#ffffff',[s*.52,1.78,1.9],{s:.3});P.add(kit.ball(10,8),'#1f2d3d',[s*.5,1.8,2.13],{s:[.15,.17,.1]});P.add(kit.ball(8,6),lt,[s*.98,.8,.4],{s:[.1,.22,.75]})}
  P.add(kit.tube([[-.42,.72,2.42,.05],[0,.62,2.52,.07],[.42,.72,2.42,.05]],{seg:6}),'#1f2d3d');const m=P.mesh();m.castShadow=false;g.add(m);
  const rd=[-1,1].map(s=>{const Q=kit.Part(),h=new THREE.Group();wheel(Q,0,0,0,.44,.36);const w=Q.mesh();w.castShadow=false;h.add(w);h.position.set(s*1.02,.44,1.3);g.add(h);return h});
  const fl=[-1,1].map(s=>{const f=new THREE.Mesh(cone(.24,1.5,9),new THREE.MeshBasicMaterial({color:'#37a6ff',toneMapped:false}));f.rotation.x=-Math.PI/2;f.position.set(s*.5,.6,-2.9);f.visible=false;g.add(f);return f});
  return{g,rd,fl}}
async function kart(list){
  const THREE=T(),kit=K(),PR0=MG3D.q<1,CO=['#ff5a5f','#3a86ff','#2eb872'],NM=['Equip vermell','Equip blau','Equip verd'],TM=pairsOf(list),nt=TM.length,OB={platan:'🍌',coco:'🥥',bolet:'🍄'},{W,WD}=KART,esc=A.esc;
  const st=stage({sky:'#7fd0f5',fog:[120,430],fov:58}),{S,C}=st,m0=mon(),{M,D,SH}=m0,fx=sparks(S),[GA,GB]=KZ.SALT;S.add(m0.G);
  /* a la partida de debò, en acabar el món es llença; a la prova es guarda */if(!PR0){m0.G.traverse(o=>{if(o.isMesh)o.userData.keep=0;/* i els cartells: si no, comptarien com a compartits i es quedarien a la gràfica */for(const m of[].concat(o.material||[]))for(const k in m)if(m[k]&&m[k].isTexture)VIST.delete(m[k])});KM=null}
  const VOL=KART.VOLTES,FI=KZ.START+M.N*VOL,CANVI=KZ.START+M.N; /* també a la prova: el conductor no canvia fins que ha fet una volta sencera */
  const raw=(p,m)=>{if(!p.bot&&p.conn&&p.conn.open)try{p.conn.send(Object.assign({t:'gps'},m))}catch(e){}};
  /* ---- finestres: dues columnes, o quatre quadres si hi ha tres equips (al quart, el mapa) ---- */
  const VW=nt===1?[[0,0,1,1]]:nt===2?[[0,0,.5,1],[.5,0,.5,1]]:[[0,0,.5,.5],[.5,0,.5,.5],[0,.5,.5,.5]],pc=v=>v*100+'%',petit=nt===3;C.fov=nt===2?64:54;C.far=520;
  const hud=VW.slice(0,nt).map((v,e)=>{const d=st.add(`<div style="position:absolute;left:${pc(v[0])};top:${pc(v[1])};width:${pc(v[2])};height:${pc(v[3])};box-sizing:border-box;border:4px solid ${CO[e]};overflow:hidden;color:#fff;font-family:'Titols'">
      <div class="po" style="position:absolute;left:16px;top:8px;font-size:${petit?52:78}px;line-height:1;text-shadow:var(--relleu)"></div><div class="vo" style="position:absolute;left:18px;top:${petit?66:92}px;font-size:${petit?30:36}px;text-shadow:var(--relleu)"></div>
      <div class="ob" style="position:absolute;right:16px;top:14px;width:${petit?70:104}px;height:${petit?70:104}px;border-radius:24px;background:#fff8e8;border:5px solid #1f2d3d;display:grid;place-items:center;font-size:${petit?42:64}px;line-height:1;box-shadow:0 5px 0 rgba(31,45,61,.4)"></div>
      <div class="qu" style="position:absolute;${e===1&&nt===2?'right':'left'}:14px;bottom:${e===(nt===2?0:2)?74:14}px;display:grid;gap:6px;justify-items:${e===1&&nt===2?'end':'start'}"></div>
      <div class="ms" style="position:absolute;left:0;right:0;top:24%;text-align:center;font-size:clamp(28px,${petit?3:3.6}vw,66px);line-height:1.05;text-shadow:var(--relleu)"></div></div>`),q=s=>d.querySelector(s);return{d,po:q('.po'),vo:q('.vo'),ob:q('.ob'),qu:q('.qu'),ms:q('.ms')}});
  const put=(el,t)=>{if(el._t!==t){el._t=t;el.innerHTML=t}},diu=(c,t,s)=>{if(!c.h)return;put(c.h.ms,t);c.mT=s||1.4;c.h.ms.animate([{transform:'scale(.4)'},{transform:'scale(1)'}],{duration:240,easing:'cubic-bezier(.2,1.6,.4,1)'})};
  const mapa=(()=>{const s=petit?'right:0;bottom:0;width:50%;height:50%;background:#7fd0f5':nt===2?'left:50%;bottom:12px;width:21vw;height:13.55vw;transform:translateX(-50%)':'right:14px;bottom:14px;width:21vw;height:13.55vw',cv=st.add(`<canvas width="620" height="${petit?349:400}" style="inset:auto;${s}"></canvas>`),g=cv.getContext('2d'),w=cv.width,h=cv.height,k=Math.min((w-50)/392,(h-50)/226),X=x=>w/2+(x-23)*k,Y=z=>h/2+(z+2)*k,bg=document.createElement('canvas');bg.width=w;bg.height=h;const b=bg.getContext('2d');
    const via=(P,l,c)=>{b.beginPath();P.s.forEach((p,i)=>i?b.lineTo(X(p.x),Y(p.z)):b.moveTo(X(p.x),Y(p.z)));if(P.tanca)b.closePath();b.lineWidth=l;b.strokeStyle=c;b.stroke()};b.lineJoin=b.lineCap='round';SH.forEach(P=>via(P,12,'#1f2d3d'));via(M,24,'#1f2d3d');SH.forEach(P=>via(P,6,P.sh.c));via(M,14,'#fff8e8');b.fillStyle='#ff5a14';b.beginPath();b.arc(X(VC[0]),Y(VC[1]),15,0,7);b.fill();const o=M.at(KZ.START);b.fillStyle='#ff5a5f';b.fillRect(X(o.x)-4,Y(o.z)-14,8,28);
    return()=>{g.clearRect(0,0,w,h);g.drawImage(bg,0,0);[...cs].reverse().forEach(c=>{g.beginPath();g.arc(X(c.x),Y(c.z),c.ogre?11:17,0,7);g.fillStyle=c.ogre?'#6f9a44':CO[c.e];g.fill();g.lineWidth=5;g.strokeStyle='#1f2d3d';g.stroke()})}})();
  /* ---- cotxes ---- */
  const SEU=[[0,.72,.35],[0,.95,-1.75],[.62,.95,-1.75]],cs=[];
  const nou=(e,o)=>{const k=cotxe(o?'#8a5a34':CO[e]),b=blob(2.3);b.scale.set(.75,1.15,1);b.position.y=.06;k.g.add(b);S.add(k.g);k.g.rotation.order='YXZ';return Object.assign({e,k,g:k.g,ogre:o,h:o?null:hud[e],x:0,z:0,y:0,vy:0,yaw:0,v:0,jx:0,jT:0,db:0,der:0,car:0,boost:0,spin:0,inv:0,fall:0,air:false,P:M,i:0,u:0,d:0,it:null,ru:0,auto:0,lane:0,laT:0,sk:rnd(.9,.965),vis:0,cy:0,mT:0,rev:0,fi:0,ph:rnd(0,9)},{})};
  TM.forEach((mem,e)=>{const c=nou(e);c.mem=[...mem];c.A=new Map(mem.map(p=>{const a=actor(S,A.charOf(p),{bare:1});S.remove(a.g);c.g.add(a.g);a.g.scale.setScalar(.66);a.m.root.traverse(o=>{if(o.isMesh)o.castShadow=false});a.s=0;return[p,a]}));cs.push(c)});
  for(let i=0;i<2;i++){const c=nou(9+i,true),o=Fig.ogre();o.g.scale.setScalar(.098);o.g.position.set(0,.1,-.55);if(o.club)o.club.visible=false;o.g.traverse(q=>{if(q.isMesh)q.castShadow=false});c.g.add(o.g);c.o=o;c.sk=i?.86:.9;c.mem=[];cs.push(c)}
  const eq=cs.filter(c=>!c.ogre),of=new Map();eq.forEach(c=>c.mem.forEach(p=>of.set(p,c)));
  /* qui condueix primer: qui l'última vegada no ho va fer; si van iguals, a l'atzar. A la prova, cada volta comença un altre */
  const sh=PR0?(kart.k=(kart.k||0)+1):0;eq.forEach(c=>{const l=PR0?c.mem:A.shuffle([...c.mem]).sort((a,b)=>(a.kaR||0)-(b.kaR||0));c.ord=l.map((_,i)=>l[(i+sh)%l.length]);if(!PR0)c.mem.forEach(p=>p.kaR=p===c.ord[0]?1:-1)});
  const rols=c=>{c.dr=c.ord[0];c.cp=c.ord.slice(1);c.jx=c.db=0;put(c.h.qu,[[c.dr,'🕹️'],...c.cp.map(p=>[p,'🎯'])].map(([p,i])=>`<div class="pill" style="position:static;font-size:${petit?24:28}px">${A.headHTML(p,petit?40:48)}<span>${esc(p.name)} ${i}</span></div>`).join(''));
    A.mg(c.dr,{g:'kart',r:'c',nm:c.cp.map(p=>p.name).join(' i '),col:CO[c.e]});c.cp.forEach(p=>A.mg(p,{g:'kart',r:'p',nm:c.dr.name,col:CO[c.e],it:c.it}))};
  const objecte=c=>c.cp.forEach(p=>raw(p,{it:c.ru>0?'?':c.it||''}));
  /* ---- caixes, plàtans i cocos ---- */
  const CX=[],cg=new THREE.BoxGeometry(1.7,1.7,1.7),cm=new THREE.InstancedMesh(cg,new THREE.MeshLambertMaterial({emissive:'#5a3c00',map:canvasTex(128,128,(g,w)=>{g.fillStyle='#1f2d3d';g.fillRect(0,0,w,w);g.fillStyle='#ffc93c';g.fillRect(8,8,w-16,w-16);g.font='400 100px "Titols",sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineWidth=14;g.strokeStyle='#1f2d3d';g.strokeText('?',w/2,w/2+6);g.fillStyle='#fff';g.fillText('?',w/2,w/2+6)})}),KZ.CAIXES.length*4);cm.frustumCulled=false;S.add(cm);
  KZ.CAIXES.forEach(u=>[-4.3,-1.45,1.45,4.3].forEach(d=>{const p=M.pos(u,d);CX.push({x:p.x,y:p.y+1.35,z:p.z,off:0})}));
  const plG=(()=>{const P=kit.Part();for(let k=0;k<4;k++){const a=k*TAU/4+.4;P.add(kit.tube([[0,.95,0,.13],[Math.cos(a)*.3,.62,Math.sin(a)*.3,.2],[Math.cos(a)*.75,.16,Math.sin(a)*.75,.17],[Math.cos(a)*1.02,.09,Math.sin(a)*1.02,.05]],{seg:7,sub:3}),'#ffd93b')}P.add(cyl(.08,.13,.35,7),'#7d5231',[0,1.05,0]);return P.mesh()})(),coG=(()=>{const P=kit.Part();P.add(kit.ball(14,10),(x,y)=>Math.sin(x*14+y*5)>.3?'#7a4a28':'#5f381d',[0,0,0],{s:.72});for(const q of[[-.22,.2],[.22,.2],[0,-.12]])P.add(kit.ball(7,5),'#2a1810',[q[0],q[1],.64],{s:.12});return P.mesh()})();
  const TERRA=[],posa=(tp,o)=>{const l=TERRA.filter(q=>q.tp===tp);if(l.length>11)treu(l[0]);const m=(tp==='platan'?plG:coG).clone();m.userData.keep=1;m.castShadow=false;S.add(m);TERRA.push(Object.assign({tp,m,t:0},o))},treu=q=>{const i=TERRA.indexOf(q);if(i>=0)TERRA.splice(i,1);S.remove(q.m)};
  for(const m of[plG,coG]){m.position.y=-60;S.add(m)} /* fora de la vista: ja queden preparats */
  let run=false,rt=0,tt=0,mt=0;const prog=c=>c.fi?1e6-c.fi:c.u,avui=()=>[...eq].sort((a,b)=>prog(b)-prog(a));
  function cop(c,qui){if(c.inv>0||c.spin>0||c.fall>0||c.fi)return false;c.spin=1.1;c.inv=2.8;c.v*=.35;c.boost=0;c.der=c.car=0;A.sfx('cop');fx.burst(c.x,c.y+1.4,c.z,12,['#ffd166','#ffffff','#ff5a5f'],1);if(c.mem.length){diu(c,qui,1.2);c.mem.forEach(p=>raw(p,{b:1}))}return true}
  function usa(c,s){const it=c.it;if(!it||c.ru>0||c.fall>0||c.fi||!run)return;c.it=null;objecte(c);if(c.A)c.cp.forEach(p=>c.A.get(p).thr=.5);
    if(it==='bolet'){c.boost=Math.max(c.boost,1.7);A.sfx('whoosh');diu(c,'Turbo!',.8);return}
    const d=clamp(c.d,-c.w()+.5,c.w()-.5),cu=c.P.tanca?c.u:c.i;A.sfx('hop');if(it==='coco')posa('coco',{c,P:c.P,u:cu+s*1.6,d,s,v:s>0?46:30});
    else{const u=s>0?cu+11:cu-1.7,q=c.P.pos(c.P.tanca?u:clamp(u,0,c.P.N-1),d);posa('platan',{c,x:q.x,y:q.y,z:q.z,x0:c.x,y0:c.y+2,z0:c.z,vol:s>0?.65:.16})}}
  function cau(c,on){c.fall=1.7;c.fo=on;c.v=0;c.boost=0;c.der=c.car=0;c.air=false;A.sfx(on==='lava'?'crash':'splash');fx.burst(c.x,c.y+1,c.z,16,on==='lava'?['#ff8a1f','#ffd84a','#ff4a14']:['#ffffff','#8fe9ff'],1.1);diu(c,on==='lava'?'A la lava!':'A l\'aigua!',1.5);c.mem.forEach(p=>raw(p,{b:1}))}
  const torna=c=>{const u=c.fo==='lava'?GB+3:D.sh.a+8,b=Math.floor((c.fo==='lava'?c.u:c.mu)/M.N)*M.N+u,p=M.pos(u,0);Object.assign(c,{P:M,i:b,u:b,d:0,x:p.x,y:p.y+3,z:p.z,yaw:p.yaw,cy:p.yaw,v:11,vy:0,air:true,inv:2,fall:0})};
  /* conductor automàtic: bots, ogres, i uns segons quan es canvien els papers */
  function pilot(c,dt){if((c.laT-=dt)<=0){c.laT=rnd(1.2,3);c.lane=rnd(-4.2,4.2)}let l=c.lane;for(const q of TERRA)if(q.tp==='platan'&&!q.vol&&Math.hypot(q.x-c.x,q.z-c.z)<20){const a=c.P.lloc(q.x,q.z,Math.round(c.u));if(a.u>c.u&&Math.abs(a.d-l)<2)l=a.d+(a.d>0?-3:3)}
    if(c.P!==M)l=0;const g=M.I(Math.round(c.u));if(c.P===M&&g>GA-16&&g<GB+4)l*=.3;const u=(c.P===M?c.u:c.i)+3.4+c.v*.11,p=c.P.pos(c.P.tanca?u:Math.min(u,c.P.N-1),l);return clamp(-ang(Math.atan2(p.x-c.x,p.z-c.z)-c.yaw)*2.6,-1,1)}
  /* metres de vora: gairebé cap al moll (hi ha barana) i pocs dins dels túnels */const dins=(g,z,m)=>g>=z[0]-m&&g<=z[1]+m,marge=g=>dins(g,KZ.MOLL,0)?.3:dins(g,KZ.TUNEL,1)||dins(g,KZ.TRONC,1)?1.4:KART.VORA;
  const step=(c,dt)=>{
    c.inv=Math.max(0,c.inv-dt);c.auto=Math.max(0,c.auto-dt);c.boost=Math.max(0,c.boost-dt);if(c.ru>0&&(c.ru-=dt)<=0){objecte(c);A.sfx('tick');c.bT=rnd(1,3.2)}
    if(c.fall>0){c.fall-=dt;c.y-=dt*(c.fo==='lava'?5:3);if(c.fall<=0)torna(c);return}
    if(!run&&!c.fi){c.v=0;return}
    const bot=c.ogre||c.fi||c.auto>0||c.dr.bot;if(c.db>0)c.db-=dt;let s=bot?pilot(c,dt):c.jx,b=!bot&&c.db>0;/* el volant va cap on és el dit a poc a poc, i torna al centre una mica més ràpid: es pot aguantar el joystick tot el revolt sense anar a tocs */{const o=c.st||0;c.st=o+(s-o)*Math.min(1,dt*(bot?12:s*o<0||Math.abs(s)<Math.abs(o)?12:8))}s=c.st;
    /* copilot bot */
    if(c.it&&c.ru<=0&&!c.ogre&&c.cp.length&&c.cp.every(p=>p.bot)&&(c.bT-=dt)<=0){const pr=cs.some(o=>o!==c&&o.u-c.u>1&&o.u-c.u<14);usa(c,c.it==='platan'?-1:pr?1:-1)}
    const camp=c.P!==M&&!c.P.sh.aigua,fora=!c.air&&(camp||Math.abs(c.d)>c.w()+.4);
    let tg=c.boost>0?KART.TURBO:fora?(camp?c.P.sh.v:KART.HERBA):KART.VMAX*(bot?c.sk:1);if(c.ogre){/* els ogres no s'escapen mai gaire */const f=avui()[0];tg*=clamp(1+(f.u-c.u)*.004,.8,1.08)}if(c.fi)tg=c.ogre?tg:9;if(c.spin>0){c.spin-=dt;tg=5;s=0;b=false}
    c.v+=(tg-c.v)*Math.min(1,dt*(c.boost>0?5:tg>c.v?1.35:fora?3.2:1.6));
    /* derrapatge: mantens el botó i gires. Com més estona, més turbo quan el deixes anar */
    if(b&&!c.der&&Math.abs(s)>.25&&c.v>13&&!c.air){c.der=s>0?1:-1;c.car=0;c.hop=.28;A.sfx('hop')}
    if(c.der&&(!b||c.v<10)){if(c.car>=.75&&c.spin<=0){c.boost=c.car>=1.6?1.6:1;A.sfx('whoosh')}c.der=c.car=0}
    if(c.der)c.car+=dt*(.65+.45*Math.max(0,s*c.der));
    /* com més apartat vas ja de la direcció del camí, menys gira: mantenint el joystick a fons no fas mai la volta sencera. I una part del revolt la fa el cotxe sol */
    c.dk=c.der?Math.min(1,(c.dk||0)+dt*3):0;/* rP, rI: el camí que guia l'ajuda. Si t'acostes a l'entrada d'una drecera, ja és el de la drecera */let rP=c.P,rI=c.i;if(c.P===M){const g=M.I(c.i);for(const P of SH){const h=P.sh;if(g<h.e[0]-3||g>h.e[1]||Math.abs(c.d)<3)continue;const a=P.lloc(c.x,c.z,Math.max(3,g-h.a));if(Math.abs(a.d)<h.w+(h.aigua?2.4:4)){rP=P;rI=a.i;break}}}
    const rA=rP.at(rI),dy=ang(Math.atan2(rA.tx,rA.tz)-c.yaw)||0,cap=(w,a,b)=>w*(1-sm(a,b,dy*Math.sign(w)));
    let w=bot?s*1.7*Math.min(1,c.v/8):c.der?cap(c.der*(KART.DER+s*c.der*.75)*c.dk+s*KART.GIR*(1-c.dk),.6,1.25):cap(s*KART.GIR*Math.min(1,c.v/8),.75,1.45);
    /* l'ajuda no porta mai la contrària: només empeny si el joystick és quiet o ja gira cap allà mateix. A l'entrada d'una drecera, gens: hi mana el jugador */
    const pas=c.P===M&&SH.some(P=>{const g=M.I(c.i);return g>=P.sh.e[0]-8&&g<=P.sh.e[1]}),so=c.jx;
    if(!bot&&!(c.spin>0)&&Math.abs(dy)<1&&(c.der||!pas)){const o=rP.at(rI-1),n=rP.at(rI+2),k=-ang(Math.atan2(n.tx,n.tz)-Math.atan2(o.tx,o.tz))/(3*c.P.ds)*c.v;if(c.der?k*c.der>0:k*so>=0)w+=(c.der?.7:.3)*k}
    if(c.air)w*=.45;c.yaw-=w*dt;
    /* amb el joystick quiet, o si ja el redreces tu, el cotxe es posa en la direcció de la pista a poc a poc */
    if(!bot&&!c.der&&!pas&&Math.abs(dy)<.8&&(Math.abs(so)<.04||dy*so<0))c.yaw+=dy*Math.min(1,dt*1.3);if(Math.abs(dy)>1.9){if((c.rev+=dt)>1)c.auto=.9}else c.rev=0;
    c.x+=Math.sin(c.yaw)*c.v*dt;c.z+=Math.cos(c.yaw)*c.v*dt;
    let q=c.P.lloc(c.x,c.z,c.i),lim=c.P===D?0:W+KART.VORA;
    /* entrar a una drecera i tornar-ne */
    if(c.P===M){const g=M.I(q.i);for(const P of SH){const h=P.sh;if(g<h.e[0]||g>h.e[1]||Math.abs(q.d)<(h.aigua?W-1:W+.4))continue;const a=P.lloc(c.x,c.z,Math.max(5,g-h.a));/* només si el cotxe va més encarat a la drecera que a la pista */if(a.i>2&&a.i<26&&Math.abs(a.d)<h.w+(h.aigua?2.4:4)&&Math.abs(ang(a.yaw-c.yaw))<Math.abs(ang(q.yaw-c.yaw))){c.mu=q.u;c.P=P;c.lx=Math.abs(a.d);q=a;break}}}
    else{const h=c.P.sh,B=Math.floor(c.mu/M.N)*M.N,ini=q.i<c.P.N/2,a=M.lloc(c.x,c.z,B+(ini?h.a+q.i:h.b-(c.P.N-1-q.i)));if(Math.abs(a.d)<(ini?h.aigua?W-1.6:W:W+.4)&&a.i-B<h.b+12&&a.i-B>h.a-6){c.P=M;q=a}}
    /* l'entrada és un embut: qui hi arriba una mica desviat s'hi va encarrilant */lim=c.P===M?W+marge(M.I(q.i)):Math.max(c.P.sh.w+.45,c.lx=(c.lx||0)-dt*4);
    /* la panxa de l'ogre fa de trampolí */
    if(c.P.sh&&c.P.sh.pan&&!c.air&&c.i<c.P.sh.pan&&q.i>=c.P.sh.pan){m0.desperta();if(c.v>17){c.air=true;c.vy=7;c.y=q.y;A.sfx('hop');diu(c,'Boing!',.9)}}
    if(c.P===D&&Math.abs(q.d)>lim&&D.at(q.i).m>W+7){cau(c,'aigua');return}
    if(lim&&Math.abs(q.d)>lim){const k=q.d-Math.sign(q.d)*lim,p=c.P.at(q.i);c.x-=p.nx*k;c.z-=p.nz*k;q.d-=k;c.v-=c.v*Math.min(1,dt*1.6);c.yaw+=ang(q.yaw-c.yaw)*Math.min(1,dt*5)}
    c.i=q.i;c.d=q.d;c.ty=q.yaw;c.u=c.P===M?q.u:Math.floor(c.mu/M.N)*M.N+lerp(c.P.sh.a,c.P.sh.b,q.u/(c.P.N-1));
    /* salt */
    const g=c.P===M?((q.u%M.N)+M.N)%M.N:-1,buit=g>GA&&g<GB;
    if(!c.air){if(buit){c.air=true;c.vy=c.v>14?7.5:2;if(c.v>14){A.sfx('whoosh');diu(c,'Uooo!',.8)}}else{const k=q.y-c.y;c.y=k<-.9?(c.air=true,c.vy=0,c.y):q.y}}
    if(c.air){c.vy-=KART.G*dt;c.y+=c.vy*dt;if(buit){if(c.y<q.y-7){cau(c,'lava');return}}else if(c.y<=q.y){if(c.y<q.y-3.2){cau(c,'lava');return}c.y=q.y;c.air=false;if(c.vy<-6){c.boost=Math.max(c.boost,.5);A.sfx('land')}}}
    if(!c.air&&KZ.TURBO.some(u=>g>=u-.5&&g<=u+3)&&Math.abs(c.d)<4.4){if(c.boost<.3)A.sfx('whoosh');c.boost=Math.max(c.boost,.9)}
    /* caixes sorpresa: qui va últim té més bolets */
    if(!c.it&&!c.fi&&!c.ogre)for(const b of CX)if(b.off<=0&&(b.x-c.x)**2+(b.z-c.z)**2<4.4&&Math.abs(b.y-c.y)<3){b.off=3;const l=nt>1&&avui()[nt-1]===c,r=Math.random();c.it=r<(l?.5:.24)?'bolet':r<(l?.82:.62)?'coco':'platan';c.ru=.8;c.bT=2;fx.burst(b.x,b.y,b.z,8,['#ffc93c','#ffffff'],.8);A.sfx('coin');objecte(c);break}
    /* canvi de papers i meta */
    if(!c.ogre&&!c.fi){if(!c.can&&c.u>CANVI-24&&c.mem.length>1){const n=Math.ceil((CANVI-c.u)/9);if(n>0&&n!==c.cn){c.cn=n;diu(c,`Canvi d'aquí a ${n}`,1)}if(n<=0){c.can=true;c.ord.push(c.ord.shift());c.auto=2.2;diu(c,'Canvi de conductor!',1.8);A.sfx('swap');rols(c);c.mem.forEach(p=>raw(p,{b:1}))}}
      if(c.u>=FI){c.fi=rt;c.n0=eq.filter(o=>o.fi).length;A.sfx('fanfare');fx.burst(c.x,c.y+2,c.z,20,['#ffd166','#ffffff',CO[c.e]],1.1);diu(c,c.n0===1?'Heu arribat primers!':'Meta!',99);c.it=null;c.mem.forEach(p=>A.mg(p,{g:'msg',msg:c.n0===1?'Heu guanyat! Mira la tele':'Heu arribat! Mira la tele'}))}}};
  const temps=t=>`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')},${Math.floor(t*10%10)}`;
  const mou=dt=>{tt+=dt;if(run)rt+=dt;m0.step(dt);cs.forEach(c=>step(c,dt));m0.bl(cs,dt,fx);
    /* els cotxes s'empenyen */
    for(let i=0;i<cs.length;i++)for(let j=0;j<i;j++){const a=cs[i],b=cs[j];if(a.fall>0||b.fall>0||a.P!==b.P||Math.abs(a.y-b.y)>2)continue;const x=a.x-b.x,z=a.z-b.z,q=Math.hypot(x,z);if(q<2.7&&q>.01){const k=(2.7-q)/2/q;a.x+=x*k;a.z+=z*k;b.x-=x*k;b.z-=z*k}}
    for(const q of[...TERRA]){q.t+=dt;
      if(q.tp==='platan'){const f=q.vol?Math.min(1,q.t/q.vol):1;if(f>=1)q.vol=0;q.m.position.set(lerp(q.x0,q.x,f),lerp(q.y0,q.y,f)+(f<1?Math.sin(f*Math.PI)*3:0),lerp(q.z0,q.z,f));q.m.rotation.y+=dt*(f<1?12:.6);if(f<1)continue;
        for(const c of cs)if((c.x-q.x)**2+(c.z-q.z)**2<3.4&&Math.abs(c.y-q.y)<1.5&&!c.fall&&!(c===q.c&&q.t<.8)){if(cop(c,'Pell de plàtan!')||c.inv>0){treu(q);break}}}
      else{if(q.s>0)for(const c of cs)if(c!==q.c&&c.P===q.P&&!c.fall){const a=c.P===M?c.u-q.u:c.i-q.u;if(a>0&&a<10&&Math.abs(c.d-q.d)<6)q.d+=clamp(c.d-q.d,-dt*7,dt*7)}q.u+=q.s*q.v*dt/q.P.ds;if(q.t>2.6||!q.P.tanca&&(q.u<0||q.u>q.P.N-1)){fx.burst(q.m.position.x,q.m.position.y,q.m.position.z,7,['#7a4a28','#fff3df'],.8);treu(q);continue}
        const p=q.P.pos(q.u,q.d);q.m.position.set(p.x,p.y+.75+Math.abs(Math.sin(q.t*9))*.35,p.z);q.m.rotation.set(q.t*q.s*14,p.yaw,0,'YXZ');for(const c of cs)if(!(c===q.c&&q.t<.6)&&!c.fall&&(c.x-p.x)**2+(c.z-p.z)**2<5&&Math.abs(c.y-p.y)<2.6){cop(c,'Cop de coco!');fx.burst(p.x,p.y+1,p.z,8,['#7a4a28','#fff3df'],.9);treu(q);break}}}
    if((mt-=dt)<=0){mt=1;eq.forEach(c=>{if(!c.fi)objecte(c)})}}; /* es repeteix per si el mòbil n'ha perdut un avís */
  const e4=new THREE.Matrix4(),eu=new THREE.Euler(),qq=new THREE.Quaternion(),v1=new THREE.Vector3(),v2=new THREE.Vector3();
  const pinta=dt=>{
    CX.forEach((b,i)=>{b.off=Math.max(0,b.off-dt);const k=b.off>0?Math.max(0,1-b.off/.35):1;qq.setFromEuler(eu.set(.5,tt*1.7+i,.4));cm.setMatrixAt(i,e4.compose(v1.set(b.x,b.y+Math.sin(tt*2.4+i)*.15,b.z),qq,v2.setScalar(Math.max(.001,k))))});cm.instanceMatrix.needsUpdate=true;
    cs.forEach(c=>{const g=c.g,k=c.k;c.hop=Math.max(0,(c.hop||0)-dt);const p=c.P.at(c.i),n=c.P.at(c.i+2),sl=c.air?clamp(-c.vy*.03,-.3,.35):-Math.atan2(n.y-p.y,2*c.P.ds)*Math.cos(ang((c.ty||0)-c.yaw));c.pt=(c.pt||0)+(sl-(c.pt||0))*Math.min(1,dt*9);
      c.vis+=((c.der?-c.der*.5:0)-c.vis)*Math.min(1,dt*9);g.position.set(c.x,c.y+(c.hop?Math.sin((1-c.hop/.28)*Math.PI)*.6:0)+(c.v>4&&!c.air?Math.sin(tt*31+c.ph)*.025:0),c.z);g.rotation.set(c.pt,c.yaw+c.vis+(c.spin>0?(1.1-c.spin)/1.1*TAU*2:0),(c.st||0)*.07*Math.min(1,c.v/15));
      g.visible=!(c.fall>0&&c.fall<1)&&!(c.inv>0&&c.spin<=0&&!c.air&&Math.sin(tt*30)>.35);k.rd.forEach(r=>r.rotation.y=-(c.st||0)*.45);
      const lv=c.der?c.car>=1.6?2:c.car>=.75?1:0:0,on=c.boost>0||lv;k.fl.forEach((f,i)=>{f.visible=!!on;if(on){f.material.color.set(c.boost>0?'#ff9a1f':lv===2?'#ff5ad0':'#37c6ff');const s=(c.boost>0?1.25:.55)*(1+.3*Math.sin(tt*50+i*2));f.scale.set(1,s,1);f.position.z=-2.35-.7*s}});
      if(c.o){c.o.arms.forEach((a,i)=>a.rotation.set(-.75,0,(i?1:-1)*-.25+(c.st||0)*.2));if(c.spin>0)c.o.g.rotation.z=Math.sin(tt*20)*.15;else c.o.g.rotation.z=(c.st||0)*-.08}
      if(c.A)c.ord.forEach((p,i)=>{const a=c.A.get(p),q=SEU[Math.min(i,2)];if(!a.o)a.o=q.slice();const d=Math.hypot(q[0]-a.o[0],q[2]-a.o[2]);for(let j=0;j<3;j++)a.o[j]+=clamp(q[j]-a.o[j],-dt*3.2,dt*3.2);a.g.position.set(a.o[0]+(d>.1?Math.sin(clamp(d/2.1,0,1)*Math.PI)*(i?.9:-.9):0),a.o[1]+(d>.1?Math.sin(clamp(d/2.1,0,1)*Math.PI)*1.5:0),a.o[2]);
        a.thr=Math.max(0,(a.thr||0)-dt);a.m.spr.bum=i===0&&d<.2?1:0;a.m.spr.air=c.air?1:0;a.pose(c.spin>0||c.fall>0?'tied':c.fi||a.thr>0?'win':'');a.step(dt,0);a.g.rotation.z=i?(c.st||0)*.12:0});
      /* càmera */
      if(c.h){c.cy+=ang(c.yaw-(c.der?c.der*.12:0)-c.cy)*Math.min(1,dt*(c.fall>0?1:4.5));c.cyy=c.cyy===undefined?c.y:c.cyy+(c.y-c.cyy)*Math.min(1,dt*(c.fall>0?1:c.air?5:11));c.fv=(c.fv||0)+((c.boost>0?1:0)-(c.fv||0))*Math.min(1,dt*5)}});
    fx.step(dt);if(!st.warm())return;const f0=nt===2?64:54,B=petit?7.6:8.8,ord=avui();/* entre finestra i finestra només es mou la càmera: el lloc de cada peça es calcula un sol cop */S.updateMatrixWorld();S.matrixWorldAutoUpdate=false;
    eq.forEach((c,i)=>{const s=Math.sin(c.cy),z=Math.cos(c.cy),v=VW[i];C.fov=f0+c.fv*9;C.position.set(c.x-s*B,c.cyy+(petit?3.9:4.6),c.z-z*B);const mn=m0.alt(C.position.x,C.position.z)+1.4;if(C.position.y<mn&&c.P===M&&!c.air)C.position.y=mn;C.lookAt(c.x+s*7,c.cyy+1.1,c.z+z*7);st.view(...v);
      if(c.mT>0&&(c.mT-=dt)<=0)put(c.h.ms,'');put(c.h.po,nt>1&&(run||c.fi)?['1r','2n','3r'][ord.indexOf(c)]:'');put(c.h.vo,c.fi?temps(c.fi):!run?'':`Volta ${clamp(Math.floor((c.u-KZ.START)/M.N)+1,1,VOL)}/${VOL}`);put(c.h.ob,c.ru>0?Object.values(OB)[Math.floor(tt*12)%3]:OB[c.it]||'');c.h.ob.style.opacity=c.it?1:run?.45:0});
    S.matrixWorldAutoUpdate=true;if(petit){R.setScissor(st.W/2,0,st.W/2,st.H/2)}R.setScissorTest(false);mapa()},tick=dt=>{mou(dt);pinta(dt)};
  A.listen((p,d)=>{const c=of.get(p);if(!c||c.fi)return;if(p===c.dr){if(d.a==='mv'&&Array.isArray(d.v)){const x=clamp(+d.v[0]||0,-1,1);c.jx=Math.sign(x)*Math.pow(Math.abs(x),1.3)}if(d.a==='dr')c.db=d.v?.7:0}else if(d.a==='obj')usa(c,d.v>0?1:-1)});
  /* graella de sortida: els equips davant, tots a la mateixa alçada; els ogres, darrere */
  eq.forEach((c,i)=>{const u=KZ.START-3,d=(i-(nt-1)/2)*4.2,p=M.pos(u,d);Object.assign(c,{x:p.x,y:p.y,z:p.z,yaw:p.yaw,cy:p.yaw,ty:p.yaw,i:Math.round(u),u,d,lane:d,laT:1.5})});cs.filter(c=>c.ogre).forEach((c,i)=>{const u=KZ.START-7,d=i?3:-3,p=M.pos(u,d);Object.assign(c,{x:p.x,y:p.y,z:p.z,yaw:p.yaw,ty:p.yaw,i:Math.round(u),u,d,lane:d,laT:2})});
  cs.forEach(c=>c.w=()=>c.P===M?W:c.P.sh.w);eq.forEach(rols);
  const off=title(st,`${PR0?'Proveu el cotxe!':'Cotxe boig!'}<small>2 voltes: a la segona us canvieu els papers</small>`);await play(PR0?1600:3200,tick);off();await count(st,tick);
  run=true;let left=null,o2=null;await play(KART.SECS*1000,dt=>{tick(dt);const k=eq.filter(c=>c.fi).length;if(k===nt)return false;/* quan arriba el primer, els altres tenen 15 segons */if(k&&left===null){left=15;o2=clock(st);$('#s3 .clk').style.cssText+=`left:${petit?75:50}%;right:auto;top:${petit?'54%':'16px'};transform:translateX(-50%)`}if(left!==null){left-=dt;o2(left);if(left<=0)return false}});
  await play(PR0?700:1600,tick);run=false;$('#s3 .clk')?.remove();
  /* qui no ha arribat: els metres que li falten */
  A.stop();eq.forEach(c=>{const m=Math.max(1,Math.round((FI-c.u)*M.ds));c.tot=c.fi?Math.floor(c.fi*10)/10:1e4+m;c.res=c.fi?temps(c.fi):`a ${m} m`});
  const ord=[...eq].sort((a,b)=>a.tot-b.tot),lv=[...new Set(ord.map(c=>c.tot))];ord.forEach(c=>{c.n=lv.indexOf(c.tot);c.mem.forEach(p=>{p.mgRes=c.res;p.mgLabel=(c.n+1)+'';if(!PR0){p.mgDau=c.n===0?[6,6]:c.n===lv.length-1?[6]:[6,3];A.mg(p,{g:'msg',msg:c.n?'Mira la tele':'Heu guanyat! Mira la tele'})}})});
  await results(st,ord.flatMap(c=>c.mem.map(p=>({p,n:c.n+1,txt:p.mgRes}))),PR0?1800:4200,dt=>{mou(dt);pinta(dt)});return Object.assign(ord.flatMap(c=>c.mem),{team:true})}

/* =============== VÒLEI PLATJA: dos equips a la sorra. Tants tocs com jugadors té l'equip: dos (rebre i rematar) o tres (rebre, passar i rematar). El joystick mou i un sol botó ho fa tot; quan toca rematar o treure, el ninot hi va sol i el joystick només mou la diana.
   Una anella es tanca al lloc on cau la pilota: com més just es prem, millor surt. No es pot tocar dues vegades seguides i la pilota no surt mai fora: s'entén de seguida =============== */
/* L, W: mitja pista (m) amb 4 i amb 6; NET: alçada de la xarxa; OK, BE: marge (s) de «Perfecte!» i «Bé!»; MOLT: com d'aviat es pot prémer; TOCA, CAP: a quina distància s'hi arriba dret i capbussant-se;
   ACC: cada toc va una mica més de pressa, fins a MIN; T: segons de vol de cada cop */
const VOLEI={L:[12,13.4],W:[6.3,7],NET:2.9,PUNTS:5,SECS:200,VEL:9,OK:.09,BE:.23,MOLT:.5,TOCA:1.6,CAP:2.7,ACC:.967,MIN:.62,T:{treu:1.65,rep:1.36,passa:1.36,globus:1.55,remat:1,foc:.77}};
async function volei(list){
  const THREE=T(),kit=K(),PR0=MG3D.q<1,CO=['#ff5a5f','#3a86ff'],NM=['Equip vermell','Equip blau'],mixed=teamsOf(list),half=Math.ceil(list.length/2),q6=half>2?1:0,L=VOLEI.L[q6],W=VOLEI.W[q6],NET=VOLEI.NET,PT=PR0?2:VOLEI.PUNTS,
    st=stage({shadow:21,sky:'#86d3f7',fog:[70,230],fov:32,sun:[-9,24,13]}),{S,C}=st,fx=sparks(S),SORRA=['#f7e2ab','#e9c98a','#fff3d0'],FOC=['#ffd23c','#ff9a2b','#ff5a2b'],SUC=['#ff4d6a','#ff7d90','#e8304f','#2f9a4a'];
  /* ---- la platja, la pista i la xarxa ---- */
  {const B=new THREE.Group();B.position.set(0,.46,-3.5);beach(B);S.add(B);const P=kit.Part(),lb='#2f7fe0';for(const s of[-1,1]){P.add(box(2*L+.16,.05,.16),lb,[0,.03,s*W]);P.add(box(.16,.05,2*W),lb,[s*L,.03,0]);
      P.add(cyl(.13,.15,NET+.5,12),'#ffc93c',[0,(NET+.5)/2,s*(W+.55)]);P.add(kit.ball(12,9),'#ff5a5f',[0,NET+.6,s*(W+.55)],{s:.24});P.add(cyl(.2,.24,1.2,12),'#ff7a45',[0,.6,s*(W+.55)])}
    P.add(box(.17,.2,2*W+1.1),'#ffffff',[0,NET-.05,0]);P.add(box(.12,.1,2*W+1.1),'#ffffff',[0,NET-1.25,0]);for(let i=0;i<=16;i++)P.add(box(.05,1.15,.05),'#e9f2f7',[0,NET-.66,(i/16-.5)*(2*W+1)]);for(let i=1;i<4;i++)P.add(box(.05,.05,2*W+1),'#e9f2f7',[0,NET-.05-i*.3,0]);
    /* grades de fusta amb l'afició */
    for(let i=0;i<3;i++){P.add(box(15.5,.5+i*.75,1.5),i%2?'#c98a4b':'#dba05e',[0,(.5+i*.75)/2,-W-3.1-i*1.5]);P.add(box(15.7,.12,1.56),'#f0c48a',[0,.52+i*.75,-W-3.1-i*1.5])}
    for(const[x,z,c]of[[-L-4.2,-W-1.5,'#ff5a5f'],[L+4.4,-W-2,'#3a86ff']]){P.add(cyl(.07,.07,3.6,8),'#f4f4f4',[x,1.8,z]);for(let k=0;k<8;k++)P.add(cone(2.1,.9,8),k?c:'#fff',[x,3.7-k*.004,z],{s:k?[.999,1,.999]:[1.03,.9,1.03]});P.add(box(1.1,.1,2.3),'#ffd166',[x+.5,.12,z+1.4])}
    const m=P.mesh();m.castShadow=m.receiveShadow=true;S.add(m)}
  const afic=[];for(let i=0;i<5;i++){const o=Fig.ogre(),r=i%3;o.g.scale.setScalar(.085+.01*(i%2));if(o.jaw)o.jaw.rotation.x=.35;if(o.club)o.club.visible=false;o.g.position.set(-6+i*3,.58+r*.75,-W-3-r*1.5);o.g.traverse(q=>{if(q.isMesh)q.castShadow=false});S.add(o.g);afic.push({o,g:o.g,a:0,y:o.g.position.y,k:rnd(0,9)})}
  /* ---- les tres pilotes ---- */
  const bola=new THREE.Group(),PIL={};S.add(bola);{const g=new THREE.SphereGeometry(.46,24,18),mk=(k,f)=>{const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({roughness:.65,map:canvasTex(256,128,f)}));m.castShadow=true;m.visible=false;bola.add(m);return PIL[k]=m};
    mk('normal',(c,w,h)=>{['#fff8e8','#ffc93c','#3a86ff','#fff8e8','#ffc93c','#3a86ff'].forEach((q,i)=>{c.fillStyle=q;c.fillRect(i*w/6,0,w/6+1,h)});c.strokeStyle='rgba(31,45,61,.55)';c.lineWidth=3;for(let i=0;i<6;i++)line(c,i*w/6,0,i*w/6,h)});
    mk('coco',(c,w,h)=>{c.fillStyle='#7a4d2b';c.fillRect(0,0,w,h);for(let i=0;i<700;i++){c.strokeStyle=i%2?'rgba(50,26,10,.45)':'rgba(200,150,95,.4)';c.lineWidth=1.5;const x=Math.random()*w,y=Math.random()*h;line(c,x,y,x+rnd(-4,4),y+rnd(5,13))}c.fillStyle='#2b1608';for(const[x,y]of[[118,56],[138,56],[128,72]]){c.beginPath();c.arc(x,y,6,0,TAU);c.fill()}});
    mk('sindria',(c,w,h)=>{c.fillStyle='#49b35a';c.fillRect(0,0,w,h);c.fillStyle='#1d6b36';for(let i=0;i<8;i++){c.beginPath();for(let y=0;y<=h;y+=8)c.lineTo(i*w/8+8+Math.sin(y*.16+i)*4,y);for(let y=h;y>=0;y-=8)c.lineTo(i*w/8+20+Math.sin(y*.13+i*2)*4,y);c.fill()}})}
  const omb=blob(.62);omb.position.y=.07;S.add(omb);
  /* l'anella: la de dins és el lloc; la de fora es tanca i hi arriba just quan s'ha de prémer */
  const RG=(a,b)=>{const m=new THREE.Mesh(new THREE.RingGeometry(a,b,44),new THREE.MeshBasicMaterial({color:'#fff',transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;S.add(m);return m},an0=RG(.86,1.1),an1=RG(.95,1.09),disc=new THREE.Mesh(new THREE.CircleGeometry(.86,36),new THREE.MeshBasicMaterial({color:'#fff',transparent:true,opacity:.28,depthWrite:false}));disc.rotation.x=-Math.PI/2;S.add(disc);an0.position.y=an1.position.y=.09;disc.position.y=.075;
  /* la diana i els punts que hi porten */
  const dia=new THREE.Mesh(new THREE.PlaneGeometry(3,3),new THREE.MeshBasicMaterial({map:ringTex(),transparent:true,depthWrite:false}));dia.rotation.x=-Math.PI/2;dia.position.y=.1;S.add(dia);const PTS=Array.from({length:9},()=>{const m=new THREE.Mesh(kit.ball(10,8),new THREE.MeshBasicMaterial({color:'#ffffff'}));m.scale.setScalar(.13);S.add(m);return m});
  /* ---- jugadors ---- */
  const HOME=half>2?[[4.5,0],[9.6,-3.7],[9.6,3.7]]:[[5.6,-2.9],[8.8,2.5]];
  const cs=mixed.map((p,k)=>{const e=k<half?0:1,i=e?k-half:k,s=e?1:-1,a=actor(S,A.charOf(p)),g=a.g,h=HOME[i]||[5,0];
    const rg=new THREE.Mesh(new THREE.RingGeometry(.62,.82,32),new THREE.MeshBasicMaterial({color:CO[e]}));rg.rotation.x=-Math.PI/2;rg.position.y=.06;g.add(rg);
    const nm=tag(p.name,{bg:CO[e],col:'#fff',h:.55});nm.position.y=3.15;g.add(nm);const say=[['Perfecte!','#a5ec8f'],['Bé!','#ffe27a'],['Torta!','#ffb08a'],['Remat de foc!','#ff7a45']].map(([t,bg])=>{const q=tag(t,{bg,h:.62});q.position.y=3.85;q.visible=false;g.add(q);return q});
    const[tv,ta]=[['Teva!','#ffd23c'],['Apunta i remata!','#ff9a2b']].map(([t,bg])=>{const q=tag(t,{bg,h:.72});q.position.y=3.95;q.visible=false;g.add(q);return q});
    return{p,a,g,rg,nm,say,tv,ta,af:null,ax:0,az:0,e,i,s,hx:s*h[0],hz:h[1],x:s*h[0],z:h[1],y:0,jx:0,jz:0,mt:0,yaw:-s*Math.PI/2,v:0,sy:0,off:1e15,bias:.05,arm:null,wait:0,sw:0,sk:'pull',stun:0,cap:0,win:0,sad:0,tocs:0,bons:0,bp:null,re:0}}),of=new Map(cs.map(c=>[c.p,c])),team=e=>cs.filter(c=>c.e===e);
  const raw=(p,m)=>{if(!p.bot&&p.conn&&p.conn.open)try{p.conn.send(Object.assign({t:'gps'},m))}catch(e){}},lab=(c,k)=>{if(c.p.bot||c.lb===k)return;c.lb=k;raw(c.p,{vb:k})};
  /* ---- marcador ---- */
  const pts=[0,0];st.add('<div id="tw0" style="position:absolute;left:16px;top:16px"></div>');st.add('<div id="tw1" style="position:absolute;right:16px;top:16px"></div>');
  const hud=()=>[0,1].forEach(e=>{const q=$('#tw'+e);if(q)q.innerHTML=`<div style="display:flex;align-items:center;gap:10px;flex-direction:${e?'row-reverse':'row'};padding:6px 16px;border-radius:99px;border:4px solid #1f2d3d;background:${CO[e]};color:#fff;font:400 40px/1 'Titols';box-shadow:0 4px 0 rgba(31,45,61,.35)">${team(e).map(c=>A.headHTML(c.p,44)).join('')}<span style="min-width:32px;text-align:center">${pts[e]}</span></div>`});hud();
  /* ---- la pilota: cada vol va d'un punt a un altre en un temps fixat; així l'anella no enganya mai ---- */
  const b={x:0,y:-9,z:0,k:'normal',f:null};let tt=0,run=false,tc=0,lt=null,ral=0,dead=null,shake=0,cam=0,serv=null;
  const al=(f,t)=>{let u=t/f.T;if(f.coco)u=u<.74?u/.74*.5:.5+(u-.74)/.26*.5;return[lerp(f.a[0],f.b[0],u),lerp(f.a[1],f.b[1],u)+4*f.B*u*(1-u),lerp(f.a[2],f.b[2],u)]};
  const quan=(f,y,t)=>{for(;t<f.T+3;t+=.01)if(al(f,t)[1]<=y)return t;return t};
  const LOW=1.25,vel=()=>PR0?1.12:Math.max(VOLEI.MIN,Math.pow(VOLEI.ACC,ral));
  /* o: a,b,T,B,e (costat que l'ha de tocar), alt (remat a dalt), foc, to (a qui va) */
  function vola(o){const f=Object.assign({t:0},o);f.T*=vel();f.coco=b.k==='coco'&&!f.foc;if(f.a[0]*f.b[0]<0){const u=f.a[0]/(f.a[0]-f.b[0]);while(lerp(f.a[1],f.b[1],u)+4*f.B*u*(1-u)<NET+.62&&f.B<9)f.B+=.1}
    f.tl=f.alt?quan(f,LOW,f.T):f.T;f.tg=quan(f,.44,f.tl);b.f=f;const p=al(f,f.T),pl=al(f,f.tl);f.p=p;f.pl=pl;
    cs.forEach(c=>{c.arm=null;c.bp=null;c.re=rnd(.08,.22);c.tv.visible=c.ta.visible=false});
    const L0=team(f.e).filter(c=>pot(c));if(!f.to||!L0.includes(f.to))f.to=L0.sort((m,n)=>Math.hypot(m.x-p[0],m.z-p[2])+(m.stun>0?6:0)-Math.hypot(n.x-p[0],n.z-p[2])-(n.stun>0?6:0))[0];
    const n=tc+1;cs.forEach(c=>lab(c,c===f.to?(n>=team(c.e).length?'REMATA!':n>1?'PASSA!':'REP!'):'TOCA!'));if(f.to&&!f.to.p.bot){(f.alt?f.to.ta:f.to.tv).visible=true;f.to.sy=0;f.to.say.forEach(q=>q.visible=false)}
    /* els bots: qui hi va decideix quan prem; s'equivoquen més com més ràpid va tot */
    team(f.e).forEach(c=>{if(!c.p.bot)return;const mal=(f.foc?.34:f.remat?.17:.025)+ral*.007,g=(Math.random()+Math.random()+Math.random()-1.5)/1.5;c.bp=Math.random()<mal?99:f.T+g*(.2+ral*.006)})}
  const pot=c=>c!==lt||team(c.e).length<2;
  const dins=(e,x,z,m)=>{const s=e?1:-1;return[s*clamp(s*x,.9,L+(m||0)),clamp(z,-W-(m||0),W+(m||0))]};
  /* la diana: el joystick la porta directament a qualsevol racó del camp contrari, i s'hi queda si es deixa anar */
  const diana=c=>[-c.s*L*.55+c.ax*L*.38,c.az*W*.9];
  const mira=(c,k0)=>{/* on va el cop cap a l'altre camp */const k=-c.s;if(!c.p.bot&&c.af&&c.af===k0)return diana(c);if(c.p.bot){const R=team(1-c.e);let bs=-1,r=[k*L*.6,0];for(let i=0;i<4;i++){const x=k*rnd(2,L*.93),z=rnd(-W,W)*.9,d=Math.min(...R.map(o=>Math.hypot(o.x-x,o.z-z)));if(d>bs){bs=d;r=[x,z]}}return r}
    const j=Math.hypot(c.jx,c.jz)>.25;return[k*L*clamp(.6+(j?c.jx*k*.36:0),.2,.93),j?c.jz*W*.92:rnd(-.35,.35)*W]};
  const diu=(c,i)=>{c.say.forEach((q,k)=>q.visible=k===i);c.sy=.75;c.tv.visible=c.ta.visible=false};
  function toca(c,err,alt,cap){const f=b.f,d=Math.abs(err),q=cap?2:d<=VOLEI.OK?0:d<=VOLEI.BE?1:2,n=tc+1,p=[b.x,Math.max(b.y,.8),b.z],T0=VOLEI.T,NT=team(c.e).length;ral++;c.tocs++;if(!q)c.bons++;c.arm=null;c.sw=.34;
    if(!c.p.bot){if(!cap&&d<.35)c.bias=clamp(c.bias+err*.15,-.04,.18);raw(c.p,{b:q?0:1})}
    lt=c;fx.burst(p[0],p[1],p[2],q?4:9,b.k==='sindria'?SUC:q?['#ffffff']:['#ffffff','#ffd23c'],.6);
    if(f.foc&&q>1){c.stun=1.15;c.cap=0;shake=.35;A.sfx('crash')}else A.sfx(q?'cop':'boing');
    if(n>=NT){/* cap a l'altre camp */const[x,z]=mira(c,f),foc=alt&&!q;tc=0;c.sk='press';diu(c,foc?3:q);if(foc){shake=.3;A.sfx('whoosh')}
      vola({a:p,b:[x,LOW,z],e:1-c.e,B:!alt||q>1?3.2:.1,T:!alt||q>1?T0.globus:foc?T0.foc:T0.remat,foc,remat:alt&&q<2,by:c});return}
    tc=n;diu(c,q);const mt=team(c.e).filter(o=>o!==c).sort((x,y)=>(x.stun>0)-(y.stun>0)||x.tocs-y.tocs||Math.random()-.5)[0],r=q>1?(f.foc?rnd(2.6,3.6):rnd(1.7,2.8)):q?.6:0,an=rnd(0,TAU),ox=Math.cos(an)*r,oz=Math.sin(an)*r;
    if(n<NT-1){c.sk='pull';const[x,z]=dins(c.e,lerp(mt.x,c.s*3,.35)+ox,mt.z*.85+oz,.9);vola({a:p,b:[x,LOW,z],e:c.e,B:2.8,T:T0.rep*(q>1?1.15:1),to:mt,by:c});return}
    c.sk=n>1?'dive':'pull';const[x,z]=dins(c.e,c.s*1.9+c.s*Math.abs(ox),clamp(mt.z*.7,-W*.7,W*.7)+oz,.5);vola({a:p,b:[x,3.85,z],e:c.e,B:2.6,T:T0.passa*(q>1?1.12:1),alt:true,to:mt,by:c})}
  /* prémer: abans d'hora queda preparat i el cop surt quan la pilota arriba; una mica tard, encara s'hi és a temps */
  function prem(c,edat){if(!run||c.stun>0)return;if(serv===c){treu();return}const f=b.f;if(!f||dead||c.e!==f.e||!pot(c)||c.arm||c.wait>0)return;const t=f.t-edat-(c.p.bot?0:c.bias),alt=f.alt&&t<=f.T+VOLEI.BE,ev=alt?f.T:f.tl,err=t-ev;
    if(err<-VOLEI.MOLT*1.15){c.wait=.28;c.sw=.25;c.sk='pull';return}c.arm={ev,err:Math.max(err,-VOLEI.MOLT),alt};if(alt)c.y0=c.y}
  A.listen((p,d)=>{const c=of.get(p);if(!c||!Array.isArray(d.v))return;if(d.a==='mv'){c.jx=clamp(+d.v[0]||0,-1,1);c.jz=clamp(+d.v[1]||0,-1,1);c.mt=tt}
    if(d.a==='cop'){const ts=+d.v[0],t=performance.now();if(!isFinite(ts))return;c.off=Math.min(c.off,t-ts);prem(c,clamp((t-ts-c.off)/1000,0,.25))}});
  function treu(){const c=serv;if(!c)return;serv=null;const m=c.p.bot||!c.af?.86:1,[x,z]=mira(c,'treu');c.ta.visible=false;c.sw=.34;c.sk='press';A.sfx('cop');lt=null;tc=0;ral=0;vola({a:[b.x,b.y,b.z],b:[x*m,LOW,z*m],e:1-c.e,B:3.3,T:VOLEI.T.treu,by:c})}
  const cau=()=>{const f=b.f;dead={e:1-f.e,f,x:b.x,z:b.z};run=false;cs.forEach(c=>{c.tv.visible=c.ta.visible=false;c.arm=null});shake=f.foc?.4:.12;fx.burst(b.x,.2,b.z,f.foc?22:12,SORRA,1);A.sfx('fall');
    if(b.k==='sindria'){fx.burst(b.x,.6,b.z,34,SUC,1.5);A.sfx('splash');bola.visible=false;cs.forEach(c=>{if(Math.hypot(c.x-b.x,c.z-b.z)<2.6)c.stun=1.2});
      const e=st.add(`<div style="position:absolute;inset:0;overflow:hidden;pointer-events:none;transition:opacity .7s">${Array.from({length:9},()=>{const r=rnd(6,17);return`<i style="position:absolute;left:${rnd(2,92)}%;top:${rnd(4,84)}%;width:${r}vmin;height:${r*rnd(.8,1.15)}vmin;border-radius:${int(40,60)}% ${int(40,60)}% ${int(45,65)}% ${int(38,58)}%;background:radial-gradient(circle at 38% 34%,#ff96a6,#ff4d6a 60%,#e8304f);box-shadow:0 ${r*.35}vmin 0 -${r*.36}vmin #ff4d6a"></i>`}).join('')}</div>`);setTimeout(()=>e.style.opacity=0,900);setTimeout(()=>e.remove(),1700)}};
  /* ---- moviment ---- */
  const step=dt=>{tt+=dt;const f=b.f;if(f&&!dead){f.t+=dt;const p=al(f,Math.min(f.t,f.tg));b.x=p[0];b.y=Math.max(.44,p[1]);b.z=p[2];if(f.foc)fx.burst(b.x,b.y,b.z,1,FOC,.75)}
    else if(serv){b.x=serv.x-serv.s*.55;b.z=serv.z+.1;b.y=1.9+Math.abs(Math.sin(tt*3))*.35}
    const ev=f?(f.alt&&f.t<=f.T+VOLEI.BE?f.T:f.tl):0,P=f?(ev===f.T?f.p:f.pl):null;
    cs.forEach(c=>{c.wait=Math.max(0,c.wait-dt);c.sw=Math.max(0,c.sw-dt);c.stun=Math.max(0,c.stun-dt);c.cap=Math.max(0,c.cap-dt);c.sy-=dt;if(c.sy<=0)c.say.forEach(q=>q.visible=false);
      let mx=0,mz=0;const meva=f&&!dead&&c.e===f.e&&pot(c),dx=P?P[0]-c.x:0,dz=P?P[2]-c.z:0,d=Math.hypot(dx,dz);
      const apunta=!c.p.bot&&(c===serv?'treu':meva&&f.alt&&f.to===c?f:null);if(apunta){if(c.af!==apunta){c.af=apunta;c.ax=c.az=0}if(tt-c.mt<=1.5&&Math.hypot(c.jx,c.jz)>.15){const k=Math.min(1,dt*13);c.ax+=(c.jx-c.ax)*k;c.az+=(c.jz-c.az)*k}}
      if(c.stun>0||c===serv);
      else if(apunta){if(d>.12){const k=Math.min(1,d/.5);mx=dx/d*k;mz=dz/d*k}}
      else if(c.p.bot){let gx=c.hx,gz=c.hz;
        if(meva&&f.t>c.re){const T0=f.to,ell=T0&&T0!==c?(Math.hypot(P[0]-T0.x,P[2]-T0.z)-VOLEI.TOCA)/VOLEI.VEL>ev-f.t+.05&&d<Math.hypot(P[0]-T0.x,P[2]-T0.z):true;if(ell){gx=P[0];gz=P[2];if(f.t>=c.bp){c.bp=99;prem(c,0)}}}
        else if(f&&!dead&&c.e===f.e)gx=lerp(c.hx,c.s*3.4,.5);
        const l=Math.hypot(gx-c.x,gz-c.z);if(l>.12){const k=Math.min(1,l/.7);mx=(gx-c.x)/l*k;mz=(gz-c.z)/l*k}}
      else{if(tt-c.mt>1.5)c.jx=c.jz=0;const j=Math.hypot(c.jx,c.jz);if(!c.arm){mx=c.jx;mz=c.jz;if(j>1){mx/=j;mz/=j}}
        /* l'última passa la fa sol si ja hi és a prop, però mai en contra del joystick */
        if(meva&&(c.arm||ev-f.t<.42)&&d<2.4&&d>.15&&(c.arm||j<.15||(c.jx*dx+c.jz*dz)/(j*d)>.3)){const k=Math.min(1,d/.5);mx=dx/d*k;mz=dz/d*k}}
      const v=run||dead||c.p.bot?VOLEI.VEL*(c.arm&&c.arm.alt?.9:1):0;c.x+=mx*v*dt;c.z+=mz*v*dt;if(c!==serv){c.x=c.s*clamp(c.s*c.x,.62,L+2.2);c.z=clamp(c.z,-W-1.6,W+1.9)}c.v=Math.hypot(mx,mz)*v;
      const w=c.v>.8&&!c.arm?Math.atan2(mx,mz):Math.atan2(b.x-c.x,b.z-c.z+.6);c.yaw+=Math.atan2(Math.sin(w-c.yaw),Math.cos(w-c.yaw))*Math.min(1,dt*12);
      /* salt de la rematada: a dalt de tot just quan arriba la pilota */
      let ty=0;if(c.arm&&c.arm.alt&&f){const r=c.arm.ev-f.t;ty=r<.3?1.25*(1-Math.pow(clamp(r/.3,0,1),2)):0}c.y=c.arm&&c.arm.alt?Math.max(c.y,ty):Math.max(0,c.y-(c.vy=(c.vy||0)+13*dt)*dt);if(c.y<=0||c.arm)c.vy=0;
      if(c.arm&&f&&!dead&&f.t>=c.arm.ev){const r=c.arm;c.arm=null;if(d<VOLEI.TOCA&&b.y>.3)toca(c,r.err,r.alt);else if(d<VOLEI.CAP&&!r.alt){c.cap=.55;c.dx=dx;c.dz=dz;c.x+=dx*.45;c.z+=dz*.45;toca(c,r.err,false,true)}else{c.wait=.2;c.sw=.25}}});
    /* els de cada equip no es trepitgen */
    for(let i=0;i<cs.length;i++)for(let k=0;k<i;k++){const m=cs[i],n=cs[k];if(m.e!==n.e)continue;const x=n.x-m.x,z=n.z-m.z,d=Math.hypot(x,z)||.01;if(d<1.15&&m!==serv&&n!==serv){const q=(1.15-d)/2/d;m.x-=x*q;m.z-=z*q;n.x+=x*q;n.z+=z*q}}
    /* un xic de marge perquè un toc just de temps arribi des del mòbil */
    if(b.f&&!dead&&b.f.t>=b.f.tg+.1)cau()};
  const draw=dt=>{const f=b.f,act=f&&!dead;shake=Math.max(0,shake-dt);bola.position.set(b.x,b.y,b.z);bola.rotation.x+=dt*5;bola.rotation.z-=dt*(f?Math.sign(f.b[0]-f.a[0]||1)*7:2);omb.visible=bola.visible;omb.position.set(b.x,.07,b.z);omb.scale.setScalar(clamp(1.25-b.y*.09,.5,1.2));
    const ev=act?(f.alt&&f.t<=f.T+VOLEI.BE?f.T:f.tl):0;an0.visible=an1.visible=disc.visible=!!act;if(act){const p=ev===f.T?f.p:f.pl,r=ev-f.t,k=clamp(r/Math.max(.8,f.T),0,1);[an0,an1,disc].forEach(m=>{m.position.x=p[0];m.position.z=p[2]});an1.scale.setScalar(1+k*1.7);an0.material.color.set(CO[f.e]);disc.material.color.set(CO[f.e]);const ja=Math.abs(r)<VOLEI.BE*.75;an1.material.color.set(ja?'#ffe03c':'#ffffff');disc.material.opacity=ja?.6:.26}
    {const c=dead?null:cs.find(c=>!c.p.bot&&c.stun<=0&&c.af&&c.af===(c===serv?'treu':act&&f.to===c?f:0));dia.visible=!!c;PTS.forEach(m=>m.visible=!!c);if(c){const[x,z]=diana(c),o=c===serv?[b.x,b.y,b.z]:ev===f.T?f.p:f.pl,B=c===serv?3:.5;dia.position.x=x;dia.position.z=z;dia.scale.setScalar(1+.08*Math.sin(tt*9));PTS.forEach((m,i)=>{const u=(i+.35+(tt*2)%1)/9.6;m.position.set(lerp(o[0],x,u),lerp(o[1],.2,u)+4*B*u*(1-u),lerp(o[2],z,u))})}}
    cs.forEach(c=>{const q=c.a.m.spr,r=c.a.m.root,m=act&&f.to===c&&!c.arm&&ev-f.t<.55;c.g.position.set(c.x,c.y,c.z);c.g.rotation.y=c.yaw;
      q.act=c.stun>0?null:c.cap>0?{kind:'dive'}:c.sw>0?{kind:c.sk,w:1,h:clamp(c.sw/.2,0,1),side:1}:c.arm?{kind:c.arm.alt?'press':'pull',w:1,h:0,side:1}:m?{kind:f.alt?'press':'pull',w:.6,h:0,side:1}:null;
      c.a.pose(c.stun>0?'tied':c.win>0?'win':c.sad>0?'sad':'');c.a.step(dt,c.v);if(c.stun>0){const k=Math.min(1,(1.2-c.stun)*7,c.stun*5);r.rotation.x=-1.45*k;r.position.y=.35*k}else if(c.cap>0){r.rotation.x=1.25*Math.min(1,c.cap*6);r.position.y=.3}
      if(c.win>0){c.win-=dt;c.g.position.y=Math.abs(Math.sin(tt*8+c.i))*.5}if(c.sad>0)c.sad-=dt;c.nm.visible=!(c.stun>0)});
    afic.forEach((o,i)=>{const h=o.h>0?(o.h-=dt,Math.abs(Math.sin(tt*9+o.k))*.7):Math.abs(Math.sin(tt*2.2+o.k))*.08;o.g.position.y=o.y+h;o.a+=((o.h>0?1:0)-o.a)*Math.min(1,dt*8);for(let j=0;j<2;j++){o.o.arms[j].rotation.x=lerp(-.35,-2.7+Math.sin(tt*12+j+o.k)*.25,o.a);o.o.el[j].rotation.x=lerp(-1,-.3,o.a)}o.g.rotation.y=clamp(b.x*.07,-.6,.6)+Math.sin(tt*1.4+o.k)*.12});
    fx.step(dt);const k=Math.tan(C.fov*Math.PI/360),D=Math.max((L+1.7)/k/C.aspect,17.5)+W*.9; /* que hi càpiga sencera la vora de davant */cam+=(b.x*.1-cam)*Math.min(1,dt*3);
    C.position.set(cam+Math.sin(tt*61)*shake*.5,D*.47+Math.sin(tt*47)*shake*.4,D*.89);C.lookAt(cam*.8,1.75,-.2);st.render()};
  const tick=dt=>{step(dt);draw(dt)},wait=ms=>play(ms,tick);
  /* ---- el partit ---- */
  cs.forEach(c=>{if(!c.p.bot)A.mg(c.p,{g:'volei',eq:NM[c.e],col:CO[c.e]})});
  PIL.normal.visible=true;const torn=[0,0];let qui=int(0,1),np=0,sor=int(1,2);const prepara=()=>{dead=null;b.f=null;run=false;bola.visible=true;serv=team(qui)[torn[qui]++%team(qui).length];cs.forEach(c=>{c.stun=c.cap=c.sw=c.win=c.sad=0;c.arm=null;c.y=0;if(c===serv){c.x=c.s*(L+.5);c.z=.4}else{c.x=c.hx;c.z=c.hz}c.yaw=-c.s*Math.PI/2;lab(c,c===serv?'TREU!':'TOCA!');c.af=null;c.tv.visible=false;c.ta.visible=c===serv&&!c.p.bot})};
  prepara();{const o=title(st,`${PR0?'Proveu-ho!':'Vòlei platja!'}<small>${PR0?'Prem quan es tanqui l\'anella':'Guanya qui faci '+PT+' punts'}</small>`);await wait(PR0?1500:2600);o()}if(!PR0)await count(st,tick);
  const t0=tt,SEC=PR0?50:VOLEI.SECS;
  for(;;){
    if(np)prepara();
    /* pilota sorpresa: cada dos o tres punts, mai dues seguides */
    b.k='normal';if(!PR0&&np>=sor){b.k=pick(['coco','sindria']);sor=np+int(2,3)}for(const k in PIL)PIL[k].visible=k===b.k;
    if(b.k!=='normal'){A.sfx('ready');const o=title(st,b.k==='coco'?'Un coco!<small>Pesa molt: cau de cop</small>':'Una síndria!<small>Si toca a terra, esclata</small>');$('#s3 .ttl3').style.top='26%';await wait(1500);o()}
    run=true;const sv=serv;let w=sv.p.bot?rnd(.7,1.1):4;await play(90000,dt=>{if(serv&&(w-=dt)<=0)treu();tick(dt);return!dead});
    const e=dead.e,f=dead.f;pts[e]++;np++;qui=e;hud();cs.forEach(c=>{lab(c,'TOCA!');if(c.e===e)c.win=2.6;else c.sad=2.6});afic.forEach(o=>o.h=1.8);
    const fi=Math.max(...pts)>=PT||tt-t0>SEC&&pts[0]!==pts[1];A.sfx('good');const o=title(st,`<span style="color:${CO[e]}">Punt!</span><small>${f.foc?'Remat de foc de '+A.esc(f.by.p.name)+'!':ral>9?ral+' tocs seguits!':NM[e]}</small>`);$('#s3 .ttl3').style.top='26%';await wait(PR0?1000:1300);o();
    if(fi)break}
  A.stop();run=false;const G=pts[0]>pts[1]?0:1;cs.forEach(c=>{c.v=0;if(c.e===G)c.win=20;else c.sad=20});afic.forEach(o=>o.h=9);{A.sfx('fanfare');const o=title(st,`<span style="color:${CO[G]}">${NM[G]}!</span><small>${pts[G]} a ${pts[1-G]}</small>`);$('#s3 .ttl3').style.top='24%';await wait(PR0?1300:2400);o()}
  /* tot l'equip té els mateixos daus, com a la corda */
  const ord=[...cs].sort((x,y)=>(x.e===G?0:1)-(y.e===G?0:1)||y.bons-x.bons);ord.forEach(c=>{const n=pts[c.e];c.p.mgRes=n+(n===1?' punt':' punts');c.p.mgLabel=c.e===G?'Guanya':'Perd';if(!PR0)c.p.mgDau=c.e===G?[6,6]:[6]});
  if(!PR0)cs.forEach(c=>A.mg(c.p,{g:'msg',msg:c.e===G?'Heu guanyat! Mira la tele':'Heu perdut! Mira la tele'}));
  await results(st,ord.map(c=>({p:c.p,txt:(c.e===G?'★ ':'')+c.tocs+' tocs · '+c.bons+' perfectes',n:c.e===G?1:2})),PR0?1800:4200,tick);return Object.assign(ord.map(c=>c.p),{team:true})}

/* =============== TIRAXINES: dos equips damunt d'un moll i una diana de dards gegant que gira al mig de la badia. Es tira en dos tocs: el primer para la línia que va d'un costat a l'altre (direcció)
   i el segon para la marca que corre amunt i avall per la línia (força). S'hi cau exactament on era la marca, però mentrestant la diana ha girat una mica.
   Surten de dos en dos, un de cada equip. Qui cau a la diana s'hi queda fins al final de la ronda i els punts es compten llavors. Un company que li caigui a sobre li dobla els punts; els rivals no es fan res =============== */
/* R: radi (m) de la diana; F: radi del forat del mig, que és aigua i no val res; Z: radis del triple (de, a) i el doble (de, a), i més enfora no val res; SEC: els números en l'ordre dels dards; LL: distància de la diana; T, H: segons i alçada del vol; AIM: segons per a cada toc;
   DIR, FOR: segons que triguen la línia i la marca a anar i tornar; TORRE: a quina distància puja damunt d'un company;
   RON: les rondes (w: radiants per segon que gira la diana, v: velocitat de la línia i la marca, mou: metres que es desplaça la diana, per: cada quants segons, x: valor dels punts) */
const TIRA={R:22,F:4.9,Z:[9.9,12.5,16.1,18.6],SEC:[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5],LL:46,T:1.8,H:11,AIM:9,DIR:3.3,FOR:3,TORRE:2.4,RON:[{x:1,w:.2,v:1},{x:1,w:-.34,v:1.15},{x:2,w:.3,v:1.25,mou:2.6,per:8}]};
async function tira(list){
  const THREE=T(),kit=K(),PR0=MG3D.q<1,CO=['#ff5a5f','#3a86ff'],NM=['Equip vermell','Equip blau'],mixed=teamsOf(list),half=Math.ceil(list.length/2),DY=2.2,BY=.62,
    st=stage({shadow:17,sky:'#86d3f7',fog:[85,270],fov:38,sun:[-7,30,12]}),{S,C}=st,fx=sparks(S),GOTES=['#ffffff','#bdeffb','#7fd8ee'];
  /* ---- la badia: el mar, el moll i les illes del fons ---- */
  const wv=waves();wv.repeat.set(50,34);{const sea=new THREE.Mesh(new THREE.PlaneGeometry(640,420),mar(new THREE.MeshStandardMaterial({roughness:.3,normalMap:wv,normalScale:new THREE.Vector2(.32,.32),map:canvasTex(4,256,(g,w,h)=>{const q=g.createLinearGradient(0,h,0,0);q.addColorStop(0,'#63dcd6');q.addColorStop(.42,'#4fd0d2');q.addColorStop(.6,'#2ba9cd');q.addColorStop(1,'#1f7fbf');g.fillStyle=q;g.fillRect(0,0,w,h)})})));sea.rotation.x=-Math.PI/2;sea.position.z=-60;S.add(sea)}
  {const P=kit.Part(),W=half>2?20:15.5,FR=ramp('#256f41','#3f9d47','#8fce58');
    for(let i=0;i<8;i++)P.add(box(W,.3,.8),i%2?'#c98a4b':'#d99c5c',[0,DY-.15,-1.1+i*.84]);for(let i=0;i<=4;i++)for(const z of[-1.1,4.6]){const x=(i/4-.5)*(W-.8);P.add(cyl(.24,.28,3.6,10),'#8a5a35',[x,DY-1.75,z]);P.add(cyl(.3,.3,.16,10),'#f4f4f4',[x,DY-.32,z])}
    /* dues illes amb palmeres a banda i banda, i un volcà al fons */
    for(const[x,z,r]of[[-43,-42,10],[45,-50,12],[-52,-92,17],[56,-104,20]]){P.add(kit.ball(26,12),(a,b)=>b>.25?'#8fce58':'#f2d79b',[x,-.6,z],{s:[r,2.6,r*.7]});
      for(let i=0;i<3;i++){const X=x+(i-1)*r*.42,Z=z+(i%2?1.6:-1),h=6.5+i*1.2,q=(i-1)*1.2;P.add(kit.tube([[0,0,0,.5],[q*.3,h*.5,0,.32],[q,h,0,.25]],{seg:8,sub:7}),(a,b)=>Math.sin(b*7)>.35?'#7d5231':'#ae7c4c',[X,1.4,Z]);for(let k=0;k<9;k++)P.add(frondG(),(a,b)=>at(FR,.2+(k<3?.35:0)+a*.14),[X+q,1.4+h,Z],{r:[0,k*.7+i,k<3?.4:0]})}}
    P.add(kit.loft([[0,30,30],[5,24,24],[13,14,14],[22,7.5,7.5],[27,5.4,5.4],[26.2,3.6,3.6]],{seg:28}),(a,b)=>b>23?'#ff7a2b':at(ramp('#5fae58','#8a7358','#6b4b3e'),b/24),[4,-1,-158]);
    const m=P.mesh();m.castShadow=m.receiveShadow=true;S.add(m)}for(let i=0;i<8;i++)cloud(S,-78+i*22,24+(i%3)*8,-125,4+i%3*1.3);
  /* ---- la bassa amb la diana ---- */
  const bassa=new THREE.Group();S.add(bassa);{const P=kit.Part(),R=TIRA.R;P.add(new THREE.LatheGeometry([[R,-.15],[R+.2,.55],[TIRA.F,.55],[TIRA.F,-.3]].map(q=>new THREE.Vector2(...q)),64),'#c98a4b');P.add(new THREE.TorusGeometry(TIRA.F+.1,.2,10,48),'#ffffff',[0,.56,0],{r:[Math.PI/2,0,0]});for(let i=0;i<44;i++){const a=i/44*TAU;P.add(kit.ball(12,9),i%2?'#ffffff':'#ff5a5f',[Math.cos(a)*(R+.4),.18,Math.sin(a)*(R+.4)],{s:[.85,.62,.85]})}const m=P.mesh();m.castShadow=true;bassa.add(m);
    const Z=TIRA.Z,d=new THREE.Mesh(new THREE.RingGeometry(TIRA.F,R,64),new THREE.MeshBasicMaterial({map:canvasTex(2048,2048,g=>{g.scale(2,2);const c=512,m=c/R,cel=(i,a,b,q)=>{const u=(i*18-99)*Math.PI/180;g.fillStyle=q;g.beginPath();g.arc(c,c,b*m,u,u+Math.PI/10);g.arc(c,c,a*m,u+Math.PI/10,u,true);g.fill()};g.fillStyle='#1d2026';g.fillRect(0,0,1024,1024);
      TIRA.SEC.forEach((v,i)=>{const p=i%2,q=p?'#1fa35a':'#e8343f';cel(i,0,Z[3],p?'#fbeecb':'#2b2f37');cel(i,Z[0],Z[1],q);cel(i,Z[2],Z[3],q);const a=(i*18-90)*Math.PI/180,l=(Z[3]+R)/2*m-3;g.save();g.translate(c+Math.cos(a)*l,c+Math.sin(a)*l);g.rotate(a+(Math.sin(a)>.01?-Math.PI/2:Math.PI/2));g.fillStyle='#fff';g.font='400 76px "Titols"';g.textAlign='center';g.textBaseline='middle';g.fillText(v,0,5);g.restore()});
      g.strokeStyle='#d9dde2';g.lineWidth=3;for(let i=0;i<20;i++){const a=(i*18-99)*Math.PI/180;line(g,c+Math.cos(a)*TIRA.F*m,c+Math.sin(a)*TIRA.F*m,c+Math.cos(a)*Z[3]*m,c+Math.sin(a)*Z[3]*m)}for(const q of Z){g.beginPath();g.arc(c,c,q*m,0,7);g.stroke()}})}));d.rotation.x=-Math.PI/2;d.position.y=.565;bassa.add(d)}
  /* ---- taurons: tres volten la bassa; un altre per jugador, que surt darrere de qui cau ---- */
  const tauG=()=>{const P=kit.Part(),b='#5d7f9b';P.add(kit.ball(20,14),(x,y)=>y<-.18?'#f4f8fb':b,[0,0,0],{s:[.72,.66,1.9]});P.add(kit.ball(14,10),'#7a1f2b',[0,-.16,1.42],{s:[.5,.26,.5]});for(let i=0;i<7;i++){const a=(i/6-.5)*2.1;P.add(cone(.07,.18,5),'#fff',[Math.sin(a)*.46,-.02,1.42+Math.cos(a)*.44],{r:[Math.PI,0,0]})}
    P.add(cone(.5,1.15,4),b,[0,.95,-.15],{s:[.26,1,1],r:[-.35,0,0]});for(const s of[-1,1]){P.add(cone(.34,1.1,4),b,[s*.85,-.2,.25],{s:[1,1,.3],r:[.3,0,-s*1.9]});P.add(cone(.3,1,4),b,[0,s*.42+.1,-2.05],{s:[.25,1,1],r:[s>0?-.7:-2.5,0,0]});P.add(kit.ball(10,8),'#fff',[s*.5,.3,1.12],{s:.17});P.add(kit.ball(8,6),'#1f2933',[s*.57,.31,1.22],{s:.09})}return P.mesh()};
  const T0=tauG();T0.castShadow=false;const tau=()=>{const m=T0.clone();S.add(m);return m},volta=[0,1,2].map(i=>{const m=tau();m.scale.setScalar(.8);return{m,k:i*TAU/3}});
  /* ---- jugadors, cadascú amb el seu tiraxines ---- */
  const mBand=new THREE.MeshStandardMaterial({color:'#7a2f1d',roughness:.8}),gBand=new THREE.CylinderGeometry(.075,.075,1,8),UP=new THREE.Vector3(0,1,0),V1=new THREE.Vector3(),V2=new THREE.Vector3();
  const clar=c=>{return new THREE.Color(c).convertLinearToSRGB().toArray().reduce((n,v,i)=>n+v*[.3,.59,.11][i],0)>.62};
  const cs=mixed.map((p,k)=>{const e=k<half?0:1,i=e?k-half:k,s=e?1:-1,sx=s*(1.75+i*2.7),a=actor(S,A.charOf(p),{bare:1}),g=a.g,cj=p.color||CO[e];
    const F=kit.Part();F.add(cyl(.2,.26,1.3,12),'#8a5a35',[0,.6,0]);for(const q of[-1,1]){F.add(kit.tube([[0,1.1,0,.2],[q*.5,1.5,0,.17],[q*.78,2.25,0,.14]],{seg:8,sub:5}),'#a06a3c');F.add(cyl(.18,.18,.3,10),CO[e],[q*.76,2.1,0])}const fm=F.mesh();fm.castShadow=true;fm.position.set(sx,DY,0);S.add(fm);
    const bands=[-1,1].map(()=>{const m=new THREE.Mesh(gBand,mBand);S.add(m);return m});
    const nm=tag(p.name,{bg:CO[e],col:'#fff',h:.62});nm.position.y=3.1;g.add(nm);const ap=tag('Et toca!',{bg:cj,col:clar(cj)?'#1f2d3d':'#fff',h:.8});ap.position.y=3;ap.visible=false;g.add(ap);
    /* l'ombra: marca exactament on cauria en picat */
    const om=new THREE.Group(),d=new THREE.Mesh(new THREE.CircleGeometry(.62,28),new THREE.MeshBasicMaterial({color:'#12323f',transparent:true,opacity:.62,depthWrite:false})),r=new THREE.Mesh(new THREE.RingGeometry(.6,1,32),new THREE.MeshBasicMaterial({color:cj,transparent:true,depthWrite:false,toneMapped:false}));for(const m of[d,r]){m.rotation.x=-Math.PI/2;m.renderOrder=4;om.add(m)}r.position.y=.01;const w=new THREE.Mesh(new THREE.RingGeometry(1,1.16,32),new THREE.MeshBasicMaterial({color:'#fff',transparent:true,depthWrite:false,toneMapped:false})),v=new THREE.Mesh(new THREE.RingGeometry(1.16,1.32,32),new THREE.MeshBasicMaterial({color:'#1f2d3d',transparent:true,depthWrite:false}));for(const m of[w,v]){m.rotation.x=-Math.PI/2;m.renderOrder=4;om.add(m)}om.visible=false;S.add(om);
    /* la línia de la direcció, del moll fins a l'altra banda de la diana */
    const lin=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({color:cj,transparent:true,depthWrite:false,toneMapped:false})),li2=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({color:'#1f2d3d',transparent:true,opacity:.28,depthWrite:false}));{const h=lin.material.color.getHSL({});if(h.h>.42&&h.h<.54)lin.material.color.multiplyScalar(.42)}/* un turquesa es perdria damunt del mar */for(const m of[li2,lin]){m.rotation.order='YXZ';m.rotation.x=-Math.PI/2;m.renderOrder=2;m.visible=false;S.add(m)}lin.renderOrder=3;const sk=tau();sk.visible=false;
    return{p,a,g,cj,nm,ap,om,lin,li2,sk,bands,e,i,s,sx,st:'espera',ang:0,pw:0,pas:1,tp:0,a1:0,x:sx,y:DY,z:.95,yaw:Math.PI,lx:0,lz:0,h:0,mul:1,t:0,off:1e15,tot:0,mil:0,n:0,vals:{},win:0,sad:0,hop:0,sq:0,bt:null}}),of=new Map(cs.map(c=>[c.p,c])),team=e=>cs.filter(c=>c.e===e);
  const raw=(p,m)=>{if(!p.bot&&p.conn&&p.conn.open)try{p.conn.send(Object.assign({t:'gps'},m))}catch(e){}},es=(c,k)=>{c.es=k;raw(c.p,{es:k,k:c.n})};
  /* ---- marcador ---- */
  const pts=[0,0];st.add('<div id="tw0" style="position:absolute;left:16px;top:16px"></div>');st.add('<div id="tw1" style="position:absolute;right:16px;top:16px"></div>');
  const hud=()=>[0,1].forEach(e=>{const q=$('#tw'+e);if(q)q.innerHTML=`<div style="display:flex;align-items:center;gap:10px;flex-direction:${e?'row-reverse':'row'};padding:6px 16px;border-radius:99px;border:4px solid #1f2d3d;background:${CO[e]};color:#fff;font:400 40px/1 'Titols';box-shadow:0 4px 0 rgba(31,45,61,.35)">${team(e).map(c=>A.headHTML(c.p,44)).join('')}<span style="min-width:32px;text-align:center">${pts[e]}</span></div>`});hud();
  /* ---- el vol ---- */
  let tt=0,run=false,RO=TIRA.RON[0],g0=0,b0=[0,-TIRA.LL],kc=0,shake=0,tR=0;
  const onB=t=>RO.mou?[b0[0]+RO.mou*Math.sin(TAU*(t-tR)/RO.per),b0[1]+RO.mou*.3*Math.sin(TAU*(t-tR)/RO.per*1.3)]:b0;
  /* la diana gira: d'un punt del món a un de la diana (lo) i al revés (mon), a l'instant t */
  const gir=t=>g0+RO.w*(t-tR),lo=(x,z,t)=>{const[bx,bz]=onB(t),a=gir(t),c=Math.cos(a),q=Math.sin(a),X=x-bx,Z=z-bz;return[X*c-Z*q,X*q+Z*c]},mon=(x,z,t)=>{const[bx,bz]=onB(t),a=gir(t),c=Math.cos(a),q=Math.sin(a);return[bx+x*c+z*q,bz-x*q+z*c]};
  const surt=(c,a,p)=>[c.sx-Math.sin(a)*p*2.5,DY+.25,.95+Math.cos(a)*p*2.5];
  /* la línia i la marca van i tornen sempre a la mateixa velocitat; surten del centre i de la vora de prop. eix: angle i distància fins al centre de la diana */
  const zig=t=>{const u=((t%1)+1)%1;return u<.25?u*4:u<.75?2-u*4:u*4-4},eix=c=>{const x=b0[0]-c.sx,z=.95-b0[1];return[Math.atan2(x,z),Math.hypot(x,z)]};
  const dirA=(c,t)=>{const[a,d]=eix(c);return a+Math.atan((TIRA.R+.6)/d)*zig(t*RO.v/TIRA.DIR)*(c.e?1:-1)},forD=(c,t)=>eix(c)[1]+(TIRA.R+1)*zig(t*RO.v/TIRA.FOR-.25),cau=(c,a,d)=>[c.sx+Math.sin(a)*d,.95-Math.cos(a)*d];
  /* el vol: arriba damunt del lloc quan falta una mica i llavors cau en picat, recte avall */
  const PIC=.8,vol=(o,t)=>{const u=Math.min(1,t/TIRA.T),h=Math.min(1,u/PIC);return[lerp(o.p0[0],o.P[0],h),lerp(o.p0[1],BY,u)+4*TIRA.H*u*(1-u),lerp(o.p0[2],o.P[1],h)]};
  function llanca(c,d){c.f={p0:surt(c,c.a1,c.pw),P:cau(c,c.a1,d),a:c.a1};c.st='vola';c.t=0;c.yaw=Math.PI-c.a1;es(c,'wait');A.sfx('whoosh');fx.burst(c.x,DY+1,c.z,8,['#fff8e8','#ffd23c'],.8)}
  /* edat: segons que fa que s'ha tocat; compta el que es veia llavors */
  function toc(c,edat){if(c.st!=='apunta'||c.tp<.15)return;const t=Math.max(0,c.tp-edat);c.ap.visible=false;if(c.pas===1){c.a1=dirA(c,t);c.pas=2;c.tp=0;c.t=0;es(c,'for');A.sfx('tick')}else llanca(c,forD(c,t))}
  A.listen((p,d)=>{const c=of.get(p);if(!c||d.a!=='toc'||!Array.isArray(d.v))return;const now=performance.now(),ts=+d.v[0];if(!isFinite(ts))return;c.off=Math.min(c.off,now-ts);if(run&&+d.v[1]===c.pas)toc(c,clamp((now-ts-c.off)/1000,0,.25)+.04)});
  /* com als dards: [punts, nom] del lloc on s'ha caigut */
  const dard=(x,z)=>{const l=Math.hypot(x,z),Z=TIRA.Z;if(l>Z[3])return[0,'Fora!'];const v=TIRA.SEC[Math.floor(((Math.atan2(z,x)*180/Math.PI+99+720)%360)/18)];return l>=Z[0]&&l<=Z[1]?[v*3,'Triple '+v+'!']:l>=Z[2]?[v*2,'Doble '+v+'!']:[v,'']},val=c=>c.st==='bassa'?dard(c.lx,c.lz)[0]*c.mul*RO.x:0;
  const mostra=c=>{const v=val(c),t=c.st==='bassa'?dard(c.lx,c.lz)[1]+(v?' +'+v:''):'';for(const k in c.vals)c.vals[k].visible=k===t;if(t&&!c.vals[t]){const q=c.vals[t]=tag(t.trim(),{bg:v>=40?'#ff9a2b':v?'#ffe27a':'#c9d3dc',h:.95});q.position.y=4;c.g.add(q)}};
  function aigua(c){c.st='aigua';c.t=0;c.y=0;c.mul=1;c.h=0;mostra(c);c.dir=c.x>=onB(tt)[0]?1:-1;c.nm.visible=false;fx.burst(c.x,.3,c.z,26,GOTES,1.5);A.sfx('splash');c.sk.visible=true;es(c,'wait')}
  /* surt volant en la direcció a i sempre cau fora de la diana, encara que l'hagi de travessar */
  const bota=(o,a)=>{const[bx,bz]=onB(tt),x=o.x-bx,z=o.z-bz,q=Math.sin(a),k=Math.cos(a),b=x*q+z*k,D=-b+Math.sqrt(Math.max(0,b*b+(TIRA.R+2.5)**2-x*x-z*z)),t=Math.max(.95,D/21);o.st='fora';o.t=0;o.vx=q*D/t;o.vz=k*D/t;o.vy=12*t};
  function aterra(c){[c.lx,c.lz]=lo(c.x,c.z,tt);const l=Math.hypot(c.lx,c.lz);if(l>TIRA.R)return;
    /* al forat del mig: s'enfonsa i l'aigua l'escup a fora */
    if(l<TIRA.F){c.st='forat';c.t=0;c.y=.3;mostra(c);es(c,'wait');fx.burst(c.x,.4,c.z,30,GOTES,1.6);A.sfx('splash');return}
    c.y=BY;c.mul=1;c.h=0;c.sq=.35;c.t=0;
    c.st='bassa';c.mil=Math.max(c.mil,val(c));shake=.3;A.sfx('crash');fx.burst(c.x,BY+.2,c.z,16,['#ffffff','#ffd23c',c.cj],1.1);raw(c.p,{b:1});
    /* si hi ha un company a sota, s'hi puja a sobre */
    const M=cs.filter(o=>o!==c&&o.st==='bassa'&&o.e===c.e&&Math.hypot(o.lx-c.lx,o.lz-c.lz)<TIRA.TORRE).sort((m,n)=>n.h-m.h)[0];if(M){c.lx=M.lx;c.lz=M.lz;c.h=M.h+1;M.mul=2;mostra(M);A.sfx('coin')}
    mostra(c)}
  /* ---- els bots: trien un lloc de la diana, calculen on serà i s'equivoquen una mica a cada toc ---- */
  const gs=()=>(Math.random()+Math.random()+Math.random()-1.5)/1.5;
  function pensa(c){if(!c.bt){const u=(pick([0,2,9,11])*18-90)*Math.PI/180;c.bt={l:[Math.cos(u)*11.2,Math.sin(u)*11.2],w:rnd(.6,1.6)}}
    const[X,Z]=mon(...c.bt.l,tt+TIRA.T+(c.pas===1?1.2:0)),x=X-c.sx,z=.95-Z,v=c.pas===1?dirA(c,c.tp)-Math.atan2(x,z):forD(c,c.tp)-Math.hypot(x,z),q=c.bt.v;c.bt.v=v;
    if(c.tp>c.bt.w&&q!==undefined&&q*v<=0){c.bt.v=undefined;c.bt.w=.5;if(c.pas===1){toc(c,0);c.a1+=gs()*.11}else llanca(c,forD(c,c.tp)+gs()*6.2)}}
  const step=dt=>{tt+=dt;const[bx,bz]=onB(tt);
    for(const c of cs){c.t+=dt;c.sq=Math.max(0,c.sq-dt);
      if(c.st==='apunta'){c.tp+=dt;if(run){if(c.p.bot)pensa(c);else if(c.t>TIRA.AIM)toc(c,0);if(c.st!=='apunta')continue}
        c.ang=c.pas===1?dirA(c,c.tp):c.a1;const g=c.pas===1?.3:.3+.35*(1+(forD(c,c.tp)-eix(c)[1])/(TIRA.R+1));c.pw+=(g-c.pw)*Math.min(1,dt*14);[c.x,c.y,c.z]=surt(c,c.ang,c.pw);c.y=DY;c.yaw=Math.PI-c.ang}
      else if(c.st==='vola'){[c.x,c.y,c.z]=vol(c.f,c.t);if(c.t>=TIRA.T){aterra(c);if(c.st==='vola'){c.y=BY-(c.t-TIRA.T)*14;if(c.y<=0)aigua(c)}}}
      else if(c.st==='forat'){c.y=.3-c.t*7;if(c.t>.55){c.y=.2;bota(c,(Math.random()<.5?1:-1)*rnd(1,1.9));fx.burst(c.x,.5,c.z,34,GOTES,1.9);shake=.3;A.sfx('boing');A.sfx('splash')}}
      else if(c.st==='fora'){c.vy-=24*dt;c.x+=c.vx*dt;c.y+=c.vy*dt;c.z+=c.vz*dt;if(c.y<=0)aigua(c)}
      else if(c.st==='aigua'){const v=4+c.t*5;c.x+=c.dir*v*dt;c.z+=2.4*dt;if(Math.random()<dt*22)fx.burst(c.x,.2,c.z,2,GOTES,.8);if(c.t>2.3){c.st='sec';c.sk.visible=false}}
      if(c.st==='bassa')[c.x,c.z]=mon(c.lx,c.lz,tt)}};
  const draw=dt=>{const[bx,bz]=onB(tt),by=Math.sin(tt*1.6)*.05;shake=Math.max(0,shake-dt);wv.offset.set(tt*.012,tt*.02);bassa.position.set(bx,by,bz);bassa.rotation.y=gir(tt);
    volta.forEach((o,i)=>{const a=o.k+tt*.42,r=27+Math.sin(tt*.7+i*2);o.m.position.set(bx+Math.cos(a)*r,-.52+.1*Math.sin(tt*2+i),bz+Math.sin(a)*r*.8);o.m.rotation.y=Math.atan2(-Math.sin(a),Math.cos(a)*.8)});
    for(const c of cs){const r=c.a.m.root,q=c.a.m.spr,f=c.st,air=f==='vola',pic=air&&c.t>TIRA.T*PIC;c.hop=Math.max(0,c.hop-dt);c.g.visible=f!=='sec';
      const wy=f==='aigua'?-.95+Math.abs(Math.sin(c.t*11))*.35:0;c.g.position.set(c.x,c.y+(f==='bassa'?by+c.h*1.15:0)+wy+Math.sin(Math.min(1,c.hop/.35)*Math.PI)*1.1+(c.win>0?Math.abs(Math.sin(tt*8+c.i))*.5:0),c.z);
      const w=f==='bassa'?0:f==='aigua'?c.dir*Math.PI/2:f==='fora'?c.yaw+dt*9:c.win>0||c.sad>0?0:c.yaw;c.g.rotation.y=f==='fora'?(c.yaw=w):w;
      q.act=air||f==='fora'?{kind:'dive'}:null;c.a.pose(f==='fora'||f==='forat'||f==='aigua'?'tied':c.win>0?'win':c.sad>0?'sad':'');c.a.step(dt,f==='aigua'?7:0);
      if(air){const k=pic?Math.min(1,(c.t-TIRA.T*PIC)*9):0;r.rotation.x=lerp(1.35,3,k);r.position.y=lerp(.7,1.9,k)}else if(f==='fora'){r.rotation.x=-1.2;r.position.y=.6}
      const k=c.sq>0?Math.sin(c.sq/.35*Math.PI)*.35:0;c.g.scale.set(1+k*.6,1-k,1+k*.6);c.nm.visible=f!=='aigua'&&f!=='sec'&&f!=='fora'&&f!=='forat'&&c.h===0&&f!=='apunta'&&!(run&&f==='espera');
      /* la marca: on es caurà. Es queda quieta mentre es vola, i així es veu com la diana hi passa per sota */
      const ma=f==='apunta'&&c.pas===2;c.om.visible=air||ma;if(c.om.visible){const P=air?c.f.P:cau(c,c.a1,forD(c,c.tp));c.om.position.set(P[0],Math.hypot(P[0]-bx,P[1]-bz)<TIRA.R?.68:.08,P[1]);c.om.scale.setScalar(ma?1.35:1.15)}
      const ll=f==='apunta',L=eix(c)[1]+TIRA.R+1;for(const[m,w]of[[c.li2,.46],[c.lin,.28]]){m.visible=ll;if(ll){const P=cau(c,c.ang,L/2+1);m.position.set(P[0],.67,P[1]);m.rotation.y=-c.ang;m.scale.set(w,L-2,1)}}
      if(c.sk.visible){c.sk.position.set(c.x-c.dir*(3.6-Math.min(1.2,c.t*.6)),-.12+.16*Math.sin(tt*9),c.z);c.sk.rotation.set(-.12,c.dir*Math.PI/2,0)}
      /* les gomes: del tiraxines a l'esquena mentre s'estira; si no, soltes al mig */
      const ap=f==='apunta',h=ap?DY+.95:DY+1.75,X=ap?c.x:c.sx,Z=ap?c.z+.35:.25+(f==='vola'?Math.sin(c.t*42)*.5*Math.exp(-c.t*5):0);c.bands.forEach((m,i)=>{V1.set(c.sx+(i?1:-1)*.78,DY+2.1,0);V2.set(X+(i?1:-1)*(ap?.34:0),h,Z).sub(V1);const l=V2.length();m.position.copy(V1).addScaledVector(V2,.5);m.scale.set(1,l,1);m.quaternion.setFromUnitVectors(UP,V2.divideScalar(l))});
    }
    fx.step(dt);
    /* la càmera: des del moll per apuntar, i cap a la bassa amb qui vola */
    const vv=cs.filter(c=>['vola','fora','forat'].includes(c.st)),ap=cs.some(c=>c.st==='apunta'&&!c.p.bot),g=vista?1:vv.length?Math.min(...vv.map(c=>c.st==='vola'?clamp((-c.z-6)/38,0,.8):1)):cs.some(c=>c.st==='apunta')?0:cs.some(c=>c.st==='aigua')?1:kc>.5?1:0;al+=((vv.some(c=>c.st==='vola')?1.4:0)-al)*Math.min(1,dt*3);kc+=((ap?Math.min(g,.3):g)-kc)*Math.min(1,dt*(g>kc?3.6:2.6));const s=kc*kc*(3-2*kc),k=Math.max(1,1.78/C.aspect);
    C.position.set(bx*.35*s+Math.sin(tt*61)*shake*.4,lerp(16.5,26,s)+Math.sin(tt*47)*shake*.3,lerp(16*k,b0[1]+39*k,s));C.lookAt(bx*.6*s,lerp(-1.5,1.1,s)+al,lerp(-20.5,b0[1]+2,s));st.render()};
  let vista=false,al=0;const tick=dt=>{step(dt);draw(dt)},wait=ms=>play(ms,tick);
  /* ---- les rondes ---- */
  cs.forEach(c=>{if(!c.p.bot)A.mg(c.p,{g:'tira',eq:NM[c.e],col:CO[c.e],cj:c.cj,ct:clar(c.cj)?'#1f2d3d':'#fff'})});
  /* es repeteix l'estat cada segon: si es perd un missatge, el mòbil es posa al dia sol */
  let av=0;const viu=dt=>{if((av+=dt)>1){av=0;cs.forEach(c=>c.es&&raw(c.p,{es:c.es,k:c.n}))}tick(dt)};
  const moll=()=>cs.forEach(c=>{Object.assign(c,{st:'espera',x:c.sx,y:DY,z:.95,yaw:Math.PI,ang:0,pw:0,pas:1,tp:0,h:0,mul:1,bt:null,win:0,sad:0});c.sk.visible=c.ap.visible=false;mostra(c);es(c,'wait')});
  async function ronda(r,q){RO=TIRA.RON[r];tR=tt;g0=rnd(0,TAU);b0=[(Math.random()<.5?-1:1)*(rnd(0,1.5)),-TIRA.LL+rnd(-1.5,1.5)];vista=false;moll();
    if(!PR0){const o=title(st,q||(r===2?'Ronda final!<small>La diana es mou i tot val doble</small>':`Ronda ${r+1}${r?'<small>La diana gira més de pressa!</small>':''}`));await wait(r?1700:1300);o()}if(!r&&!PR0)await count(st,tick);
    const N=Math.max(...[0,1].map(e=>team(e).length)),TORN=PR0?[cs]:Array.from({length:N},(_,i)=>[0,1].map(e=>team(e)[(i+r)%N]).filter(Boolean));
    for(const pr of TORN){pr.forEach(c=>{c.st='apunta';c.t=0;c.n++;c.bt=null;c.pas=1;c.tp=0;c.ap.visible=!c.p.bot;es(c,'dir');raw(c.p,{b:1})});run=true;let q=0;
      await play(40000,dt=>{viu(dt);q=pr.every(c=>['bassa','sec'].includes(c.st)||c.st==='aigua'&&c.t>1)?q+dt:0;return q<.55});run=false}
    /* els punts, un per un */
    vista=true;const L=cs.filter(c=>val(c)>0).sort((m,n)=>m.e-n.e||m.h-n.h);await wait(500);
    if(!L.length){A.sfx('bad');const o=title(st,'Ningú a la diana!');await wait(1200);o()}else for(const c of L){pts[c.e]+=val(c);c.tot+=val(c);c.hop=.35;A.sfx('coin');hud();await wait(420)}
    await wait(500);}
  for(const r of PR0?[0,1]:[0,1,2])await ronda(r);
  if(!PR0&&pts[0]===pts[1])await ronda(2,'Desempat!<small>Una ronda més</small>');
  A.stop();moll();vista=false;kc=0;const mil=e=>Math.max(...team(e).map(c=>c.mil)),G=pts[0]!==pts[1]?(pts[0]>pts[1]?0:1):mil(0)!==mil(1)?(mil(0)>mil(1)?0:1):int(0,1);cs.forEach(c=>{if(c.e===G)c.win=20;else c.sad=20});{A.sfx('fanfare');const o=title(st,`<span style="color:${CO[G]}">${NM[G]}!</span><small>${pts[G]} a ${pts[1-G]}</small>`);$('#s3 .ttl3').style.top='24%';await wait(PR0?1300:2400);o()}
  /* tot l'equip té els mateixos daus, com a la corda */
  const ord=[...cs].sort((x,y)=>(x.e===G?0:1)-(y.e===G?0:1)||y.tot-x.tot);ord.forEach(c=>{c.p.mgRes=pts[c.e]+' punts';c.p.mgLabel=c.e===G?'Guanya':'Perd';if(!PR0)c.p.mgDau=c.e===G?[6,6]:[6]});
  if(!PR0)cs.forEach(c=>A.mg(c.p,{g:'msg',msg:c.e===G?'Heu guanyat! Mira la tele':'Heu perdut! Mira la tele'}));
  await results(st,ord.map(c=>({p:c.p,txt:(c.e===G?'★ ':'')+c.tot+' punts',n:c.e===G?1:2})),PR0?1800:4200,tick);return Object.assign(ord.map(c=>c.p),{team:true})}

/* =============== LA COMBA GEGANT: una sola corda superllarga amb un ogre a cada punta i tots dos equips a dins, un a cada meitat. Un sol botó: saltar just quan la corda arriba als peus.
   Cadascú té les seves vides i no se'n recuperen. Guanya l'equip que té algú dret quan l'altre ja no té ningú =============== */
/* H: alçada de les mans dels ogres; T0, ACC, MIN: segons de la primera volta, quant s'escurça cada volta i fins on; TRAM: a quina volta comencen les trampes; PT: probabilitat de trampa al principi i al final;
   FOC: volta en què s'encén la corda; TF, AF, MF: el mateix que T0, ACC i MIN amb la corda de foc; J: segons que dura un salt; BE: segons abans de la corda en què val haver saltat (de, a); MAX: segons de partida */
const COMBA={VIDES:3,H:3.1,T0:1.9,ACC:.968,MIN:.98,TRAM:4,PT:[.24,.5],FOC:26,TF:.92,AF:.975,MF:.58,J:.5,BE:[.05,.46],MAX:95};
async function comba(list){
  const THREE=T(),kit=K(),PR0=MG3D.q<1,CO=['#ff5a5f','#3a86ff'],NM=['Equip vermell','Equip blau'],mixed=teamsOf(list),half=Math.ceil(list.length/2),L=half>2?8.8:7,SEP=half>2?1.95:2.3,MIG=half>2?1.35:1.6,H=COMBA.H,
    st=stage({shadow:20,sky:'#86d3f7',fog:[70,230],fov:30,sun:[-7,26,12]}),{S,C}=st,fx=sparks(S),FOC=['#ffd23c','#ff9a2b','#ff5a2b'],SORRA=['#f7e2ab','#e9c98a','#fff3d0'];
  /* l'ombra era gairebé la meitat del que gastava la gràfica: el mapa només cobreix el tros on es juga, amb la mateixa nitidesa i un terç dels punts */
  {const sh=st.sun.shadow;sh.mapSize.set(1536,864);Object.assign(sh.camera,{left:-16,right:16,top:9,bottom:-9});sh.camera.updateProjectionMatrix()}
  /* ---- la platja i una catifa per equip ---- */
  {const B=new THREE.Group();B.position.set(0,.46,-1.5);beach(B);S.add(B);const P=kit.Part();
    {const w=MIG+SEP*(half-1)+1.15;for(const e of[0,1]){const x=(e?1:-1)*(w/2+.08);P.add(box(w,.06,4.1),CO[e],[x,.02,0]);P.add(box(w-.3,.08,3.8),'#fff3d8',[x,.025,0]);for(let i=0;i<4;i++)P.add(box(w-.3,.085,.38),kit.tone(CO[e],.32),[x,.026,-1.43+i*.95])}}
    for(const[x,z,c]of[[-L-1.5,-7,'#ff5a5f'],[L+1.5,-7.5,'#3a86ff'],[0,-8.5,'#ffc93c']]){P.add(cyl(.07,.07,3.6,8),'#f4f4f4',[x,1.8,z]);for(let k=0;k<8;k++)P.add(cone(2.1,.9,8),k?c:'#fff',[x,3.7-k*.004,z],{s:k?[.999,1,.999]:[1.03,.9,1.03]});P.add(box(1.1,.1,2.3),'#ffd166',[x+.5,.12,z+1.4])}
    const m=P.mesh();m.castShadow=m.receiveShadow=true;S.add(m)}
  /* ---- els ogres: un a cada punta. La mà que agafa la corda marca on comença ---- */
  const ogs=[];for(const s of[-1,1]){const o=Fig.ogre(),x=s*(L+1.3),j=s<0?0:1;o.club.visible=false;o.g.scale.setScalar(.19);o.g.position.set(x,.08,-1.2);o.g.rotation.y=-s*Math.PI/2;const ma=new THREE.Object3D();ma.position.y=-5.4;o.el[j].add(ma);S.add(o.g);if(window.Lod)o.g.traverse(m=>{if(m.isMesh&&!m.isSkinnedMesh&&!m.userData.noLod&&m.geometry.attributes.position.count>1500)Lod.add(m,[.18])});
    const dit=tag('Hi, hi, hi!',{bg:'#fff',h:.62});dit.position.set(x,6.2,-.6);dit.frustumCulled=false;S.add(dit);ogs.push({o,s,j,ma,dit,x,k:rnd(0,9),p:new THREE.Vector3()})}
  /* ---- la corda: trossos curts en un sol dibuix ---- */
  const N=48,corda=(()=>{const m=new THREE.InstancedMesh(new THREE.CylinderGeometry(.13,.13,1,8),new THREE.MeshStandardMaterial({roughness:.7}),N);m.frustumCulled=false;S.add(m);/* sense ombra del sol: a terra ja hi ha la franja que avisa, i dues ombres confonien */
    /* l'ombra que s'acosta per terra */
    const om=new THREE.Mesh(new THREE.PlaneGeometry(1.6*L,.36),new THREE.MeshBasicMaterial({color:'#1f2d3d',transparent:true,depthWrite:false}));om.rotation.x=-Math.PI/2;om.position.y=.085;S.add(om);return{m,om}})();
  const pinta=foc=>{const c=corda,q=new THREE.Color();for(let i=0;i<N;i++)c.m.setColorAt(i,q.set(foc?['#ffb400','#ff5a00','#e82200'][i%3]:i%4<2?'#ffffff':CO[i<N/2?0:1]));c.m.instanceColor.needsUpdate=true;c.m.material.emissive.set(foc?'#ff3000':'#000000');c.m.material.emissiveIntensity=foc?.55:0;c.om.material.color.set(foc?'#c8380f':'#1f2d3d')};pinta(false);
  /* ---- jugadors ---- */
  const cs=mixed.map((p,k)=>{const e=k<half?0:1,i=e?k-half:k,n=e?mixed.length-half:half,a=actor(S,A.charOf(p)),g=a.g,cj=p.color||CO[e],x=e?MIG+i*SEP:-MIG-(n-1-i)*SEP;
    const rg=new THREE.Mesh(new THREE.RingGeometry(.66,.86,32),new THREE.MeshBasicMaterial({color:cj,toneMapped:false}));rg.rotation.x=-Math.PI/2;rg.position.set(x,.09,0);S.add(rg);
    const nm=tag(p.name,{bg:CO[e],col:'#fff',h:.5});nm.position.y=3.05;g.add(nm);const mal=tag('−1 vida',{bg:'#ff5a5f',col:'#fff',h:.6});mal.position.y=3.7;mal.frustumCulled=false;g.add(mal);
    return{p,a,g,rg,nm,mal,cj,e,i,x,z:0,x0:x,v:COMBA.VIDES,jt:-9,j0:-9,jv:-9,buf:0,st:'dins',t:0,im:-1,sal:0,off:1e15,bt:null,k:rnd(.75,1.25),win:0,sad:0,yaw:0}}),of=new Map(cs.map(c=>[c.p,c])),team=e=>cs.filter(c=>c.e===e),viu=e=>team(e).filter(c=>c.v>0);
  const raw=(p,m)=>{if(!p.bot&&p.conn&&p.conn.open)try{p.conn.send(Object.assign({t:'gps'},m))}catch(e){}};
  /* ---- marcador: les vides de cadascú sota la seva cara ---- */
  st.add('<div id="tw0" style="position:absolute;left:16px;top:16px"></div>');st.add('<div id="tw1" style="position:absolute;right:16px;top:16px"></div>');
  const hud=()=>[0,1].forEach(e=>{const q=$('#tw'+e);if(q)q.innerHTML=`<div style="display:flex;gap:14px;padding:7px 18px;border-radius:26px;border:4px solid #1f2d3d;background:${CO[e]};box-shadow:0 4px 0 rgba(31,45,61,.35)">${team(e).map(c=>`<div style="display:grid;justify-items:center;gap:2px;">${A.headHTML(c.p,48)}<span class="cv" style="font:900 clamp(21px,1.5vw,56px)/1 Nunito,sans-serif;letter-spacing:1px;color:#fff"></span></div>`).join('')}</div>`});hud();
  /* en perdre una vida només canvien els seus cors: refer tot el marcador tornava a carregar les cares */
  const cors=c=>{const q=$('#tw'+c.e),b=q&&q.firstElementChild.children[c.i];if(!b)return;b.querySelector('.cv').innerHTML='♥'.repeat(c.v)+`<span style="color:rgba(31,45,61,.4)">${'♥'.repeat(COMBA.VIDES-c.v)}</span>`;if(c.v<1)b.style.opacity=.4};cs.forEach(cors);
  /* ---- la corda. Una volta va de dalt a dalt (u de 0 a 1) i passa pels peus a u=.5; tc és l'instant exacte en què hi passa ---- */
  let tt=0,run=false,nv=0,foc=false,dir=1,V=null,truc=null,fi=null,t1=0;const J=COMBA.J;
  const per=n=>PR0?1.75:n<COMBA.FOC?Math.max(COMBA.MIN,COMBA.T0*COMBA.ACC**n):Math.max(COMBA.MF,COMBA.TF*COMBA.AF**(n-COMBA.FOC));
  function volta(){const T=per(nv),k=truc;truc=null;let p=T,h=0,d=.3*T;
    if(k==='rapida')p=Math.max(.62,T*.62);if(k==='frena'){h=rnd(.35,.85);d=Math.max(.42,.3*T)}if(k==='gira'){h=.5;dir=-dir}
    V={t0:tt,p,k,h,d,fet:false};V.tc=tt+(k==='frena'?.2*p+h+d:h+p/2);V.fi=V.tc+p/2;
    cs.forEach(c=>{c.bt=null;if(!c.p.bot||c.v<1||PR0&&Math.random()<.2)return;/* els bots: com més ràpid i amb més trampes, més s'equivoquen */
      const mal=Math.random()<c.k*(.02+nv*.0035+(k?.13:0)+(foc?.06:0));c.bt=mal?(k==='frena'?tt+p/2-.2:V.tc+pick([-.62,.03])):V.tc-rnd(.17,.34)})}
  const U=t=>{const q=t-V.t0,p=V.p;if(V.k==='ini')return lerp(.62,1,clamp(q/p,0,1));if(V.k==='frena'){if(q<.2*p)return q/p;if(q<.2*p+V.h)return .2+.006*Math.sin(q*55);const r=(q-.2*p-V.h)/V.d;return r<1?.2+.3*(.55*r+.45*r*r):.5+(t-V.tc)/p}return q<V.h?.008*Math.sin(q*50):(q-V.h)/p};
  let ang=TAU*.62;
  /* ---- saltar. edat: segons que fa que s'ha tocat ---- */
  function salta(c,edat){if(c.v<1)return;/* a terra el botó també respon: s'aixeca d'un salt */if(c.st==='cau'){c.up=1;return}if(c.st!=='dins')return;const t=tt-edat,lliure=c.jt+J;if(t<lliure){if(t>lliure-.14)c.buf=lliure;return}c.j0=c.jt;c.jt=t;c.jv=tt;c.buf=0;A.sfx('hop')}
  A.listen((p,d)=>{const c=of.get(p);if(!c||d.a!=='salt'||!Array.isArray(d.v))return;const now=performance.now(),ts=+d.v[0];if(!isFinite(ts))return;c.off=Math.min(c.off,now-ts);if(run)salta(c,clamp((now-ts-c.off)/1000,0,.25)+.03)});
  const be=(c,j)=>V.tc-j>=COMBA.BE[0]&&V.tc-j<=COMBA.BE[1];
  /* es mira una mica després que la corda hagi passat: així també compten els tocs que han trigat a arribar */
  function jutja(){V.fet=true;if(V.k==='ini')return;let toc=0;
    for(const c of cs){if(c.v<1||c.st!=='dins'||V.tc<c.im)continue;if(be(c,c.jt)||be(c,c.j0)){c.sal++;continue}
      toc=1;if(!PR0)c.v--;c.up=0;c.st='cau';c.t=0;c.buf=0;c.jt=c.j0=-9;c.im=V.tc+1.45;c.mal.visible=!PR0;fx.burst(c.x,.7,0,8,['#ffffff','#ffd23c',c.cj],1);cors(c);raw(c.p,{b:1,vi:c.v})}
    if(toc)A.sfx('bad');
    nv++;if(!PR0&&nv===COMBA.FOC){foc=true;pinta(true);A.sfx('ready');const o=title(st,'Corda de foc!');$('#s3 .ttl3').style.top='26%';setTimeout(o,1300)}
    if(viu(0).length&&viu(1).length&&(PR0||tt-t1<COMBA.MAX)){/* la trampa es decideix ara i els ogres riuen fins que arriba */
      const r=clamp((nv-COMBA.TRAM)/16,0,1);if(nv>=(PR0?3:COMBA.TRAM)&&!V.k&&Math.random()<lerp(...COMBA.PT,r)){truc=pick(foc?['frena','gira']:['frena','frena','rapida','gira']);A.sfx('glup')}}else fi=1}
  const step=dt=>{tt+=dt;
    if(run){if(tt>=V.tc+.12&&!V.fet)jutja();if(tt>=V.fi&&!fi)volta();ang=dir*TAU*U(tt);if(V.k!=='ini'&&!V.so&&tt>=V.tc){V.so=1;A.sfx('whoosh');for(let i=0;i<5;i++)fx.burst(rnd(-.7,.7)*L,.12,rnd(-.3,.3),1,foc?FOC:SORRA,.6)}}
    for(const c of cs){c.t+=dt;if(c.st==='dins'){if(run&&c.bt!==null&&tt>=c.bt){c.bt=null;salta(c,0)}if(c.buf&&tt>=c.buf){const b=c.buf;c.buf=0;salta(c,Math.max(0,tt-b-.001))}}
      else if(c.st==='cau'&&c.t>(c.up?.35:.95)){c.mal.visible=false;c.t=0;if(c.v>0){c.st='dins';if(c.up)salta(c,0)}else{c.st='fora';c.rg.visible=false;raw(c.p,{vi:0})}}
      if(c.st==='fora')c.z+=(-3.3-c.z)*Math.min(1,dt*3.2)}};
  /* ---- dibuix ---- */
  const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),UP=new THREE.Vector3(0,1,0),A1=new THREE.Vector3(),A2=new THREE.Vector3(),D1=new THREE.Vector3(),E1=new THREE.Vector3();
  const draw=dt=>{const ca=Math.cos(ang),sa=Math.sin(ang);
    ogs.forEach(q=>{const o=q.o,w=o.arms[q.j],b=o.arms[1-q.j],riu=!!truc||!!V&&!!V.k&&V.k!=='ini'&&tt<V.tc;q.r=(q.r||0)+((riu?1:0)-(q.r||0))*Math.min(1,dt*12);
      w.rotation.set(-1.02-.2*ca,0,q.s*(.02+.2*sa*-q.s));o.el[q.j].rotation.x=-.5-.14*ca;b.rotation.set(-.35-.5*q.r,0,-q.s*(.35+.15*q.r));o.el[1-q.j].rotation.x=-1.1-.4*q.r;
      o.jaw.rotation.x=.08+q.r*(.4+.12*Math.sin(tt*26));o.brows.forEach((m,i)=>m.rotation.z=(i?-1:1)*lerp(.25,-.55,q.r));o.head.rotation.z=q.r*.22*Math.sin(tt*9);o.head.rotation.y=q.s*(.55-.1*Math.sin(tt*1.3+q.k));o.body.rotation.z=.03*Math.sin(tt*2+q.k);o.g.position.y=.08+Math.abs(Math.sin(tt*11))*.1*q.r;
      q.dit.visible=riu&&run||st.dr<3;q.dit.position.y=st.dr<3?-60:6.2; /* els rètols es carreguen al primer dibuix, sota terra: així no hi ha estrebada quan surten */q.ma.getWorldPosition(q.p)});
    {const c=corda,a=ogs[0].p,b=ogs[1].p,P=(u,v)=>{const w=1-Math.abs(2*u-1)**5,x=lerp(a.x,b.x,u),y=lerp(a.y,b.y,u),z=lerp(a.z,b.z,u);return v.set(x,Math.max(.12,lerp(y,H+(H-.12)*ca,w)),lerp(z,H*sa,w))};
      P(0,A1);for(let i=0;i<N;i++){P((i+1)/N,A2);D1.subVectors(A2,A1);const l=D1.length();Q.setFromUnitVectors(UP,D1.divideScalar(l));E1.addVectors(A1,A2).multiplyScalar(.5);M.compose(E1,Q,V1.set(foc?1.5:1,l*1.06,foc?1.5:1));c.m.setMatrixAt(i,M);A1.copy(A2)}c.m.instanceMatrix.needsUpdate=true;
      const baix=clamp((.25-ca)/1.25,0,1);c.om.position.z=H*sa;c.om.material.opacity=.62*baix;c.om.scale.y=1.7-.7*baix;
      if(foc&&Math.random()<dt*12){P(rnd(.2,.8),A1);fx.burst(A1.x,A1.y,A1.z,1,FOC,.7)}}
    for(const c of cs){/* es dibuixa des de terra encara que el toc hagi arribat una mica tard (compta l'hora del toc, no la de l'arribada) */const u=(tt-c.jv)/Math.max(.3,c.jt+J-c.jv),air=c.st==='dins'&&u>=0&&u<1,r=c.a.m.root,q=c.a.m.spr,cau=c.st==='cau',out=c.st==='fora';let y=air?5.2*u*(1-u):0;if(c.win>0)y=Math.abs(Math.sin(tt*8+c.i))*.6;else if(out&&!c.sad)y=Math.abs(Math.sin(tt*5+c.x))*.22;
      c.g.position.set(c.x,.08+y,c.z);c.g.rotation.y=c.yaw;q.air=air?Math.sin(u*Math.PI):0;c.a.pose(cau?'tied':c.win>0?'win':c.sad>0?'sad':'');c.a.step(dt,0);
      if(cau){const k=Math.min(1,c.t*8,(.95-c.t)*6);r.rotation.x=-1.35*k;r.position.y=.35*k+.5*Math.sin(Math.min(1,c.t/.3)*Math.PI)}
      const s=air?0:clamp(1-(tt-c.jt-J)/.14,0,1)*(c.jt>0?1:0);c.g.scale.set(1+.12*s,1-.16*s,1+.12*s);
      if(st.dr<3){c.mal.visible=true;c.mal.position.y=-60}else{if(c.st!=='cau')c.mal.visible=false;c.mal.position.y=3.7+Math.min(.5,c.t*.8)}}
    fx.step(dt);const k=Math.tan(C.fov*Math.PI/360),D=Math.max((L+3.6)/k/C.aspect,17);C.position.set(0,D*.27+1,D*.97);C.lookAt(0,3.7,0);st.render()};
  const V1=new THREE.Vector3();
  const tic=dt=>{step(dt);draw(dt)},wait=ms=>play(ms,tic);
  /* ---- la partida ---- */
  cs.forEach(c=>{if(!c.p.bot)A.mg(c.p,{g:'comba',eq:NM[c.e],col:CO[c.e],cj:c.cj,vi:PR0?0:COMBA.VIDES})});
  await wait(PR0?500:900);if(!PR0)await count(st,tic);
  V={t0:tt,p:.75,k:'ini',tc:tt,fi:tt+.75,h:0,d:0,fet:false};t1=tt;run=true;
  /* es repeteix cada segon: si es perd un missatge, el mòbil es posa al dia sol */
  let av=0;await play(PR0?45000:(COMBA.MAX+20)*1000,dt=>{if((av+=dt)>1){av=0;if(!PR0)cs.forEach(c=>raw(c.p,{vi:c.st==='cau'&&c.v<1?1:c.v}))}tic(dt);return!fi});run=false;
  /* si cauen tots alhora o s'acaba el temps: més vides, més salts i, si encara empaten, a sorts */
  A.stop();const sum=(e,k)=>team(e).reduce((n,c)=>n+c[k],0),dif=['v','sal'].map(k=>sum(0,k)-sum(1,k)).find(n=>n)||rnd(-1,1),G=dif>0?0:1;await wait(700);
  cs.forEach(c=>{c.st=c.st==='cau'?(c.v>0?'dins':'fora'):c.st;c.mal.visible=false;c.im=-1;if(c.e===G)c.win=20;else c.sad=20});{A.sfx('fanfare');const o=title(st,`<span style="color:${CO[G]}">${NM[G]}!</span><small>${viu(1-G).length?'Aguanten més':'Encara '+(viu(G).length===1?'en queda un':'en queden '+viu(G).length)+' a la corda'}</small>`);if(!viu(G).length)$('#s3 .ttl3 small').textContent='Per ben poc!';$('#s3 .ttl3').style.top='26%';await wait(PR0?1300:2400);o()}
  /* tot l'equip té els mateixos daus, com a la corda */
  const ord=[...cs].sort((x,y)=>(x.e===G?0:1)-(y.e===G?0:1)||y.v-x.v||y.sal-x.sal);ord.forEach(c=>{c.p.mgRes=c.sal+(c.sal===1?' salt':' salts');c.p.mgLabel=c.e===G?'Guanya':'Perd';if(!PR0)c.p.mgDau=c.e===G?[6,6]:[6]});
  if(!PR0)cs.forEach(c=>A.mg(c.p,{g:'msg',msg:c.e===G?'Heu guanyat! Mira la tele':'Heu perdut! Mira la tele'}));
  await results(st,ord.map(c=>({p:c.p,txt:(c.e===G?'★ ':'')+c.sal+(c.sal===1?' salt':' salts'),n:c.e===G?1:2})),PR0?1800:4200,tic);return Object.assign(ord.map(c=>c.p),{team:true})}

/* =============== CASTELLERS: cadascú aixeca la seva torre. Un casteller penja d'una corda i va d'un costat a l'altre; amb un toc al mòbil es deixa caure.
   Cada un empeny la torre cap on ha caigut: empenta = desviament x pes x alçada. La inclinació creix sola i s'ha de compensar tirant cap a l'altra banda.
   S'ensorra si s'inclina massa o si el que cau no toca les espatlles del de sota. No hi ha límit de pisos: cada un és més difícil que l'anterior, fins i tot per a qui no falla mai. Guanya el castell més alt =============== */
/* BE: desviament màxim (m) per tocar les espatlles; EMP: quant inclina (sobre 100) un metre de desviament d'un casteller normal al desè pis; PES: prim, normal i gros; CREIX: com de pressa se'n va sola (per segon, al desè pis);
   PER: segons d'anada i tornada, al primer pis i al desè (després continua baixant fins a PMIN); PIS: el pis on es calibra tot, no és cap límit; AMP: fins on arriba la corda; LAG: retard de la tele i la xarxa (ms) */
const CAST={PIS:10,SECS:60,BE:.64,EMP:280,PES:[.5,1,1.8],CREIX:.3,PER:[3.7,1.9],PMIN:1.1,AMP:1.7,LAG:60,H:1.5,HIP:.78,LLIURES:2,QUIET:15};
/* LLIURES: castellers del principi que es poden fallar sense que s'ensorri res; QUIET: segons sense tocar i la torre es dona per acabada */
/* el retard de cada tele és diferent: a la prova es mira si la gent toca tard (p.castS, en segons) i a la partida es corregeix. La tele és la mateixa per a tothom, per això les mostres de tots ajuden les de cadascú */
const castRetard=(p,list)=>{const md=a=>a.length?[...a].sort((x,y)=>x-y)[a.length>>1]:0,all=list.flatMap(q=>q.castS||[]),me=p.castS||[],g=md(all)*all.length/(all.length+4);return clamp(g+(md(me)-g)*me.length/(me.length+8),-CAST.LAG/1000,.15)};
/* peces d'un casteller, amb els peus a 0 i les espatlles a 1,5: pantalons blancs, faixa i camisa del color de la colla. v tria la cara i el cabell; v<0, sense cap. b: 0 prim, 1 normal, 2 gros */
function castPeces(col,v,skin,b0){const g3=b0===undefined?1:b0,wx=[.56,1,1.95][g3],wz=[.6,1,2.2][g3],hx=[.8,1,1.2][g3],ax=[.58,1,1.65][g3],kit=K(),P=kit.Part(),b=kit.ball(20,16),s8=kit.ball(12,9),s6=kit.ball(8,6),sk=skin||['#f2bd94','#d99a6c','#f6cba6','#a86f48'][v&3],hr=['#3a241a','#1f1a1c','#c98a3a','#6b3a20'][v&3],W='#fbf7ee',F=v===9?'#c2303c':'#15131a';
  P.add(kit.loft([[.64,.1*wx,.1*wz],[.69,.21*wx,.16*wz],[.8,.24*wx,.18*wz]],{seg:18,sub:3}),W);
  {const m=(k,q)=>1+(q-1)*k; /* les espatlles gairebé no canvien: el pes es veu a la panxa */P.add(kit.loft([[.8,.24*wx,.18*wz],[1,.27*wx,.19*wz,g3>1?.05:0],[1.2,.34*m(.75,wx),.2*m(.8,wz),g3>1?.04:0],[1.36,.42*m(.22,wx),.2*m(.5,wz)],[1.45,.39*m(.2,wx),.18*m(.4,wz)],[1.5,.24,.14],[1.52,.1,.1]],{seg:20,sub:3}),col)}
  P.add(kit.loft([[.75,.23*wx,.17*wz],[.77,.27*wx,.205*wz],[1.02,.285*wx,.21*wz,g3>1?.05:0],[1.04,.25*wx,.18*wz,g3>1?.05:0]],{seg:20,sub:2}),F);
  P.add(kit.tube([[.2*wx,.95,.17*wz,.05],[.28*wx,.8,.2*wz,.055],[.3*wx,.62,.17*wz,.05]],{seg:8,flat:.5}),F);
  P.add(kit.tube([[-.1,1.5,.12,.03],[0,1.4,.2,.035],[.1,1.5,.12,.03]],{seg:6}),kit.tone(col,-.3));P.add(kit.loft([[1.44,.09,.09],[1.62,.085,.085]],{seg:12}),sk);
  if(v>=0){const y=1.85,z=.05;P.add(b,sk,[0,y,z],{s:[.29*hx,.3,.28]});if(g3>1){P.add(b,sk,[0,y-.13,z+.03],{s:[.35,.2,.29]});P.add(s8,kit.tone(sk,-.08),[0,y-.26,z+.12],{s:[.17,.07,.12]})}for(const s of[-1,1]){P.add(s6,sk,[s*.29*hx,y-.02,z],{s:[.05,.075,.05]});P.add(s6,'#1f2d3d',[s*.1,y+.03,z+.265],{s:[.032,.045,.02],flat:1});P.add(s6,'#ffffff',[s*.1+.012,y+.047,z+.284],{s:.011,flat:1});P.add(s6,'#f08a78',[s*.175,y-.07,z+.22],{s:[.045,.03,.02]});P.add(kit.tube([[s*.05,y+.1,z+.265,.008],[s*.1,y+.118,z+.262,.012],[s*.15,y+.1,z+.245,.006]],{seg:6}),hr)}
    P.add(s8,kit.tone(sk,-.08),[0,y-.03,z+.285],{s:[.035,.03,.03]});P.add(kit.tube([[-.07,y-.105,z+.262,.008],[0,y-.135,z+.268,.014],[.07,y-.105,z+.262,.008]],{seg:6}),'#8f2f38');
    /* v=9: l'enxaneta, amb casc. Els altres, cabell curt, cua o mocador al cap */
    if(v===9){P.add(kit.loft([[y+.06,.315,.31],[y+.1,.33,.325],[y+.22,.28,.28],[y+.33,.13,.13],[y+.345,.01,.01]],{seg:20,sub:3}),(x,q)=>q<y+.1?'#1f2d3d':'#fff8e8',[0,0,z]);for(const s of[-1,1])P.add(kit.tube([[s*.29,y+.08,z+.08,.014],[s*.22,y-.16,z+.12,.014],[0,y-.29,z+.12,.014]],{seg:6}),'#1f2d3d')}
    else{P.add(kit.loft([[y-.12,.2,.12,-.14],[y,.3,.2,-.09],[y+.13,.305,.26,-.035],[y+.24,.225,.215,-.01],[y+.32,.08,.08,0],[y+.325,.01,.01,0]],{seg:18,sub:3}),v===3||v===4?(x,q)=>q>y+.03?(Math.sin(x*30)*Math.sin(q*34)>.62?'#ffffff':'#d8323c'):hr:hr,[0,0,z]);
      if(v===2)P.add(kit.tube([[0,y+.05,z-.27,.07],[0,y-.08,z-.4,.085],[0,y-.3,z-.38,.02]],{seg:10}),hr);else if(v<2)P.add(kit.tube([[-.2,y+.16,z+.16,.05],[0,y+.22,z+.2,.07],[.17,y+.17,z+.17,.03]],{seg:9}),hr)}}
  const arm=[-1,1].map(s=>{const Q=kit.Part();Q.add(kit.tube([[0,-.33,.01,.075],[0,-.26,.01,.1],[0,-.05,0,.115],[-s*.04,.05,0,.09],[-s*.06,.08,0,.02]],{seg:12}),col);Q.add(kit.tube([[0,-.62,.03,.05],[0,-.5,.03,.058],[0,-.3,.01,.066]],{seg:10}),sk);Q.add(s8,sk,[0,-.68,.035],{s:[.066,.085,.06]});return Q.mesh().geometry.scale(ax,1,ax)});
  return{body:P.mesh().geometry,arm,b:g3}}
/* les dues cames, penjades del maluc. En ajupir-se s'escurcen, i els peus no es mouen de lloc */
function castCames(b){const q=[.6,1,1.6][b],kit=K(),THREE=T(),P=kit.Part(),H=CAST.HIP;for(const s of[-1,1]){P.add(kit.tube([[s*.375,-H+.06,0,.075*(q+1)/2],[s*.395,-.52,0,.09*q],[s*.385,-.36,.02,.105*q],[s*.24*(q+1)/2,-.1,0,.135*q],[s*.12*q,.04,0,.13*q]],{seg:12}),'#fbf7ee');P.add(kit.ball(14,10),'#f0dfba',[s*.385,-H+.05,.05],{s:[.09,.055,.16]});P.add(ringG(kit),'#25232c',[s*.378,-H+.11,0],{r:[Math.PI/2,0,0]})}
  return P.mesh().geometry}
const ringG=kit=>kit.ring(.078,.016,14);
/* un casteller: els peus a l'origen. flex(d) l'ajup; pose = 'hold' (aguanta el de sobre), 'free' (a dalt, fent equilibris), 'hang', 'fall', 'sit' i 'ala' (l'enxaneta aixeca la mà) */
/* tots els cossos, braços i cames de la plaça es dibuixen d'un sol cop: abans eren unes 200 peces soltes per fotograma, i d'aquí venia el lag */
let CASM=null;
function colla(S){const THREE=T(),L=[],ids=new Map();let b=null,cap=0;
  const nou=o=>{const g=o.userData.geo;let k=ids.get(g);if(k===undefined)ids.set(g,k=b.addGeometry(g));if(b.instanceCount>=cap)b.setInstanceCount(cap*=2);o.userData.id=b.addInstance(k)},
    build=()=>{const G=new Set(L.map(o=>o.userData.geo));let v=0,x=0;G.forEach(g=>{v+=g.attributes.position.count;x+=g.index.count});cap=L.length*2;b=new THREE.BatchedMesh(cap,v,x,CASM||(CASM=K().Part().mesh().material.clone()));b.castShadow=b.receiveShadow=true;b.frustumCulled=false;b.sortObjects=false;S.add(b);L.forEach(nou);G.forEach(g=>g.dispose())};
  return{peca(geo,p){const o=new THREE.Object3D();o.userData.geo=geo;p.add(o);L.push(o);if(b)nou(o);return o},
    /* després de moure-ho tot i abans de dibuixar */
    sync(){if(!b)build();for(const o of L){let v=true,q=o;for(;q&&q!==S;q=q.parent)if(!q.visible){v=false;break}v=v&&q===S;b.setVisibleAt(o.userData.id,v);if(v)b.setMatrixAt(o.userData.id,o.matrixWorld)}}}}
function casteller(ps,cames,B){const THREE=T(),mk=(g,p)=>B.peca(g,p),g=new THREE.Group(),up=new THREE.Group();g.add(up);mk(ps.body,up);
  const arms=ps.arm.map((a,i)=>{const q=mk(a,up);q.position.set((i?1:-1)*.42,1.36,0);return q}),legs=mk(cames[ps.b],g),c={g,up,arms,legs,pose:'free',az:[1.4,1.4],ax:[0,0],lx:0,ph:Math.random()*9,d:0,sit:0};
  c.step=(dt,t,un)=>{const k=Math.min(1,dt*11),w=t*7+c.ph,sit=c.pose==='sit',up1=c.pose==='ala';c.sit+=((sit?1:0)-c.sit)*Math.min(1,dt*16);
    for(let i=0;i<2;i++){const z=c.pose==='hold'?2.72:c.pose==='hang'?1.15+Math.sin(w+i*2)*.3:c.pose==='fall'?2.1+Math.sin(w*3+i*2)*.7:sit?.5:up1?(i?2.75+Math.sin(t*9)*.16:.5):1.35+Math.sin(w*(.6+un)+i*3)*(.12+un*.6),x=sit?.5:c.pose==='hang'?Math.sin(w*.8+i)*.25:0;c.az[i]+=(z-c.az[i])*k;c.ax[i]+=(x-c.ax[i])*k;arms[i].rotation.set(c.ax[i],0,(i?1:-1)*c.az[i])}
    const lx=c.pose==='hang'?Math.sin(w*.7)*.22:c.pose==='fall'?Math.sin(w*2.4)*.5:0;c.lx+=(lx-c.lx)*k;legs.rotation.x=c.lx-1.45*c.sit;legs.scale.set(1+c.d*.35,1-c.d/CAST.HIP,1+c.d*.5);const dn=c.d+.63*c.sit;up.position.y=-dn;legs.position.y=CAST.HIP-dn;up.rotation.x=c.d*.5};
  legs.position.y=CAST.HIP;return c}
/* plaça major: façanes de colors amb balcons i senyeres, campanar, turons i terra de llosa */
function placa(S,w){const THREE=T(),kit=K(),COL=['#f2c98a','#e99b77','#f6e3b8','#d9a5a0','#c9d6b4','#f0b86a','#e8cfc0'],ZF=-15,arc=new THREE.TorusGeometry(.92,.1,8,20,Math.PI),far=[],LM=new THREE.MeshLambertMaterial({vertexColors:true}) /* pedra i guix no brillen, i així costa molt menys de dibuixar */;
  {const tx=canvasTex(512,512,(g,W)=>{g.fillStyle='#a08c74';g.fillRect(0,0,W,W);const C=['#d9c5a6','#cfba9a','#e2d0b3','#d4bf9f','#c9b494'];for(let r=0;r<8;r++)for(let i=-1;i<4;i++){g.fillStyle=C[(r*3+i*2+5)%5];g.beginPath();g.roundRect(i*128+(r%2)*64+3,r*64+3,122,58,7);g.fill()}for(let i=0;i<2600;i++){g.fillStyle=i%2?'rgba(255,255,255,.08)':'rgba(70,45,20,.08)';g.fillRect(Math.random()*W,Math.random()*W,3,3)}});tx.wrapS=tx.wrapT=THREE.RepeatWrapping;tx.repeat.set(36,18);const m=new THREE.Mesh(new THREE.PlaneGeometry(180,90),new THREE.MeshLambertMaterial({map:tx}));m.rotation.x=-Math.PI/2;m.position.z=15;m.receiveShadow=true;S.add(m)}
  const X=Math.max(40,w/2+16) /* prou ampla per a la foto d'un castell molt alt */;let x=-X,i=0;
  while(x<X){const W=[7.4,8.6,6.6,9][i%4],fl=3+(i*5)%3,H=3.9+fl*3.1,P=kit.Part(),c=COL[(i*3)%7],d=kit.tone(c,-.22),sh=['#3f7d6e','#7a4a30','#3d6b8f'][i%3],cx=W/2,n=W>8?3:2;
    P.add(box(W-.04,H,6),c,[cx,H/2,-3]);P.add(box(W+.1,.42,6.5),'#fbf0da',[cx,H+.1,-2.9]);P.add(box(W+.3,.3,7),'#b9583c',[cx,H+.42,-2.8]);P.add(box(W-.02,.24,.16),'#fbf0da',[cx,3.75,.06]);P.add(box(W-.02,.8,.12),d,[cx,.4,.04]);
    for(let k=0;k<n;k++){const px=(k+.5)*W/n;
      /* porxo a baix */P.add(box(1.7,2.2,.14),'#4a3428',[px,1.1,.04]);P.add(cyl(.85,.85,.14,26),'#4a3428',[px,2.2,.04],{r:[Math.PI/2,0,0]});P.add(arc,'#fbf0da',[px,2.2,.1]);for(const s of[-1,1])P.add(box(.2,2.2,.2),'#fbf0da',[px+s*.92,1.1,.1]);
      for(let f=0;f<fl;f++){const y=5+f*3.1;P.add(box(1.36,2.1,.12),'#fbf0da',[px,y+.25,.04]);P.add(box(1.06,1.85,.14),(a,b)=>b>.1?'#7fb0c8':'#4c7489',[px,y+.22,.07]);P.add(box(.07,1.85,.17),'#fbf0da',[px,y+.22,.08]);P.add(box(1.06,.07,.17),'#fbf0da',[px,y+.45,.08]);for(const s of[-1,1])P.add(box(.5,1.95,.1),sh,[px+s*.88,y+.22,.13]);
        if((f+k+i)%2===0){P.add(box(2.1,.14,.85),'#e9d9bb',[px,y-.85,.42]);P.add(box(2.1,.07,.07),'#2b2f38',[px,y-.02,.8]);for(let q=0;q<9;q++)P.add(cyl(.02,.02,.8,5),'#2b2f38',[px-1+q*.25,y-.42,.8]);
          if((f*2+k+i)%3===0){/* senyera penjada */P.add(box(1.3,.95,.05),'#ffcf33',[px,y-.5,.88]);for(let q=0;q<4;q++)P.add(box(.15,.96,.06),'#d8232f',[px-.45+q*.3,y-.5,.885])}else for(let q=0;q<4;q++){P.add(kit.ball(8,6),'#4c9a3a',[px-.7+q*.46,y+.06,.72],{s:.2});P.add(kit.ball(7,5),['#ff6b8a','#ffd166','#ffffff'][(q+i)%3],[px-.7+q*.46,y+.2,.8],{s:.1})}}}}
    const m=P.mesh();m.material=LM;m.castShadow=false;m.position.set(x,0,ZF);S.add(m);x+=W;i++}
  /* campanar i turons al darrere */
  {const P=kit.Part(),bx=3;P.add(box(6,24,6),'#e6cfa4',[bx,12,-26]);P.add(box(6.6,.6,6.6),'#fbf0da',[bx,18,-26]);P.add(box(6.6,.7,6.6),'#fbf0da',[bx,24,-26]);for(const s of[-1,1]){P.add(box(1.3,3,.2),'#5b4334',[bx+s*1.4,20.3,-22.95]);P.add(cyl(.65,.65,.2,18),'#5b4334',[bx+s*1.4,21.8,-22.95],{r:[Math.PI/2,0,0]})}P.add(cone(4.3,6,4),'#b9583c',[bx,27.3,-26],{r:[0,Math.PI/4,0]});P.add(cyl(1.5,1.5,.2,30),'#fffaf0',[bx,15,-22.95],{r:[Math.PI/2,0,0]});P.add(box(.14,1.1,.1),'#1f2d3d',[bx,15.4,-22.8]);P.add(box(.8,.14,.1),'#1f2d3d',[bx+.3,15,-22.8]);
    for(let k=0;k<11;k++)P.add(kit.ball(20,12),hillC(k),[-90+k*18,-4,-75-(k%3)*10],{s:[20,rnd(14,24),14]});const m=P.mesh();m.castShadow=false;S.add(m);far.push(m)}
  for(let k=0;k<11;k++)far.push(cloud(S,-60+k*12,21+(k%4)*5,-58-(k%3)*6,2.4+k%3));return far}
async function castellers(list){
  const THREE=T(),kit=K(),PR0=MG3D.q<1,n=list.length,PIS=PR0?4:1/0 /* només la prova té final */,SECS=PR0?45:CAST.SECS,H=CAST.H,st=stage({shadow:Math.max(18,n*5.4),sky:'#86cdf4',fov:24,sun:[-15,27,21]}),{S,C}=st,fx=sparks(S),now=()=>performance.now()/1000,PUF=['#efe2cb','#ffffff','#d9c5a6'];
  let G=9;const far=placa(S,n*G);const B=colla(S),cames=[0,1,2].map(castCames),ropeG=new THREE.CylinderGeometry(.035,.035,1,7),ropeM=new THREE.MeshStandardMaterial({color:'#d8b06a',roughness:.9}),TAN=Math.tan(C.fov*Math.PI/360);ropeG.translate(0,.5,0);
  /* l'ordre dels pesos és a l'atzar però igual per a tothom; el primer és normal. pes(k): el del casteller k, i en treu més quan en calen */
  const PES=PR0?[1,2,0]:[1],pes=k=>{while(PES.length<k)PES.push(...A.shuffle([0,0,1,1,2,2,2]));return PES[k-1]},UP=k=>.3+.7*(PR0?(k-2)/2:(k-2)/(CAST.PIS-2));
  const cs=list.map((p,i)=>{const g=new THREE.Group(),col=p.color||'#3a86ff',ks={};S.add(g);
    /* el de baix porta el cap del jugador; la resta, quatre cares que es repeteixen. L'enxaneta corona el castell de la prova i, al final, el del guanyador */
    const m=Mii3D.make(A.charOf(p)||{face:'huma',look:'normal',color:col},1),hd=m.head.root,vs=(v,b)=>ks[v+'_'+b]||(ks[v+'_'+b]=castPeces(col,v,null,b)),L=[casteller(castPeces(col,-1,m.head.skin),cames,B)];hd.removeFromParent();const hh=new THREE.Group();hh.scale.setScalar(.4);hh.position.y=1.53;hh.add(hd);L[0].up.add(hh);hd.traverse(o=>{if(o.isMesh)o.castShadow=(o.geometry.index||o.geometry.attributes.position).count>1500}); /* les pestanyes i els detalls no fan ombra */
    const enx=casteller(castPeces(col,9),cames,B);enx.g.scale.setScalar(.8);enx.g.visible=false;
    /* els deu primers ja són fets; els de més amunt es fan quan toca, amb una figura del mateix pes que ja hi és, perquè no hi hagi cap batzegada */
    const mes=k=>{const b=pes(k),f=Object.keys(ks).filter(q=>q.endsWith('_'+b)),q=PR0&&k===PIS-1?enx:casteller(k>9&&f.length?ks[f[k%f.length]]:vs((k+i)%4,b),cames,B);L.push(q);g.add(q.g)};
    for(let k=1;k<(PR0?PIS:10);k++)mes(k);g.add(L[0].g,enx.g);
    const rope=new THREE.Mesh(ropeG,ropeM);g.add(rope);g.add(Object.assign(blob(.9),{renderOrder:1}));
    return{p,i,g,m,L,mes,enx,rope,col,best:0,tr:1,lt:0,rt:PR0?0:castRetard(p,list),off:1e15,cy:0,shake:0,sk:rnd(.08,.14),cp:rnd(.5,1)}}),of=new Map(cs.map(c=>[c.p,c]));
  const reset=c=>{Object.assign(c,{N:1,xs:[0],of:[0],X:0,amp:0,ex:0,lean:0,lv:0,top:0,ty:H,mode:'wait',next:now()+.5,side:pick([-1,1]),out:false,done:false,t:0,land:-9,lk:0,again:0,rag:null,rx:0,ry:30});c.L.forEach((q,k)=>{q.g.visible=k===0;q.pose='free';q.d=0;q.g.rotation.set(0,0,0);q.g.position.set(0,0,0);q.sit=0});c.m.spr.material.map=''};cs.forEach(reset);
  /* ---- pantalla partida: una columna per jugador ---- */
  cs.forEach((c,i)=>{if(i)st.add(`<div class="cst" style="position:absolute;left:${i/n*100}%;top:0;bottom:0;width:6px;margin-left:-3px;background:#1f2d3d"></div>`);
    c.pl=st.add(`<div class="cst" style="position:absolute;left:${i/n*100}%;width:${100/n}%;bottom:16px;display:grid;justify-items:center;gap:6px"><div class="cn" style="font:400 ${n>4?46:58}px/1 'Titols';color:#fff;text-shadow:var(--relleu)"></div><div class="pill" style="position:static;max-width:92%;box-sizing:border-box;font-size:${n>4?18:22}px">${A.headHTML(c.p,n>4?32:40)}<span style="overflow:hidden;text-overflow:ellipsis">${A.esc(c.p.name)}</span></div></div>`);
    c.say=st.add(`<div class="cst" style="position:absolute;left:${i/n*100}%;width:${100/n}%;top:${n>4?13:11}%;text-align:center;font:400 ${n>4?30:46}px/1.05 'Titols';color:#fff;paint-order:stroke fill;-webkit-text-stroke:8px #1f2d3d"></div>`)});
  const pis=v=>v+(v===1?' pis':' pisos'),hud=c=>{c.pl.firstElementChild.innerHTML=(c.tr>1?`<div style="font-size:.5em;text-align:center;color:#ffe27a">Millor: ${Math.max(c.best,c.N)}</div>`:'')+pis(c.N)};cs.forEach(hud);
  const say=(c,t,col,s)=>{c.say.textContent=t;c.say.style.color=col;c.sy=s||.9;c.say.style.animation='none';void c.say.offsetWidth;c.say.style.animation='t3s .25s cubic-bezier(.2,1.6,.4,1)'};st.add('<style>@keyframes t3s{from{transform:scale(.3)}}</style>');
  /* ---- moviment: tot surt de l'hora, així un toc es pot jutjar al moment exacte en què s'ha fet ---- */
  const W0=2.5,xTop=(c,t)=>c.X+c.amp*Math.sin(t*W0+c.i),xRope=(c,t)=>c.xc+CAST.AMP*c.side*Math.cos((t-c.t0)/c.P*TAU),cap=c=>.3+.15*Math.min(c.N,10) /* fins on se'n va el de dalt de tot quan la torre és a punt de caure */,perOf=k=>PR0?CAST.PER[0]:Math.max(CAST.PMIN,lerp(CAST.PER[0],CAST.PER[1],(k-1)/(CAST.PIS-2)));
  const hang=c=>{const t=now();c.mode='swing';c.t0=t;c.xc=c.X*.7;c.P=perOf(c.N);c.side*=-1;if(!c.L[c.N])c.mes(c.N);const q=c.h=c.L[c.N];q.g.visible=true;q.pose='hang';q.d=0;
    if(c.p.bot){/* el bot espera que passi pel mig (de vegades deixa passar una volta) i s'equivoca una mica en el temps */const go=clamp(-c.cp*c.lean/(CAST.EMP*CAST.PES[pes(c.N)]*UP(c.N+1)),-.4,.4),f=u=>xRope(c,t+u)-xTop(c,t+u)-go;let w=Math.random()<.2?1:0,a=f(.35);c.bt=t+c.P;for(let u=.36;u<c.P*2;u+=.01){const b=f(u);if(a*b<=0&&!w--){c.bt=t+u;break}a=b}c.bt+=(Math.random()+Math.random()+Math.random()-1.5)*c.sk}};
  const drop=(c,tm)=>{if(c.mode!=='swing'||tm<c.t0+.12)return;const t=now();c.mode='fall';c.e=xRope(c,tm)-xTop(c,tm);c.f0=t;c.fx=xRope(c,t);c.h.pose='fall';A.sfx('hop')};
  const crash=c=>{c.best=Math.max(c.best,c.N);const un=!PR0&&run&&c.tr===1&&fiT-now()>5; /* encara té la segona torre */c.mode='rag';c.out=true;c.done=!un;c.top=0;c.shake=.5;c.cr=now();const d=Math.sign(Math.abs(c.lean)>=100?c.lean:c.e||0)||1,sl=A.shuffle(Array.from({length:Math.max(12,c.N+1)},(_,k)=>[(k%4-1.5)*1.08+((k/4|0)%2?.3:-.1),[-1.3,.2,1.6][k/4|0]??1.7-1.5*(k/4|0)]));c.m.spr.material.map='sad';
    c.rag=c.L.slice(0,c.N+(c.h?1:0)).map((q,k,a)=>{const p=q.g.position,y=p.y;q.pose='fall';return{q,x:p.x,y,z:p.z,r:q.g.rotation.z,tx:k?sl[k][0]:rnd(-.4,.4),tz:k?sl[k][1]-.4:2.2,dl:(a.length-1-k)*.045,T:.32+Math.sqrt(y/9),sp:k>1?-d*TAU*(k>5?2:1):0,ry:rnd(-.6,.6)}});c.h=null;if(un)c.again=c.cr+Math.max(...c.rag.map(r=>r.dl+r.T))+.7;
    A.sfx('crash');say(c,Math.abs(c.lean)>=100?'Massa inclinat!':'No l\'ha tocat!','#ff8a80',1.8);if(!PR0&&!un){A.mg(c.p,{g:'buzz'});A.mg(c.p,{g:'msg',msg:`S'ha ensorrat! El teu millor castell: ${pis(c.best)}. Mira la tele`})}else A.mg(c.p,{g:'buzz'})};
  const landed=c=>{const t=now(),e=c.e,ae=Math.abs(e);const lliure=c.N<=CAST.LLIURES;
    /* als primers, si no toca, cau només ell i es torna a provar */
    if(ae>CAST.BE&&lliure){const g=c.h.g.position;c.mode='miss';c.ms=t;c.mp=[g.x,g.y,Math.sign(e)];c.on=0;c.h.pose='fall';A.sfx('bad');say(c,'Torna-hi!','#ffb45c',1.2);return}
    if(ae>CAST.BE){crash(c);return}
    /* l'empenta: desviament x pes x alçada. Als primers pisos gairebé no es nota */
    const b=pes(c.N),em=e*CAST.EMP*CAST.PES[b]*UP(c.N+1),L0=Math.abs(c.lean);c.lean+=em;if(lliure)c.lean=clamp(c.lean,-60,60);const L1=Math.abs(c.lean);
    if(L1>=100){c.lean=clamp(c.lean,-100,100);crash(c);return}
    c.h=null;c.xs.push(e);c.of.push(e*.35);c.N++;c.land=t;c.ex=.05*CAST.PES[b];c.mode='wait';c.next=t+.6;hud(c);
    fx.burst(c.g.position.x+xTop(c,t),c.ty-.1,.2,3+b*4,PUF,.45+b*.12);
    if(c.N===PIS){c.done=true;c.mode='fet';c.top=1;A.sfx('good');say(c,'Molt bé!','#ffd166',1.4)}
    else if(L0>18&&L1<L0-8){A.sfx('coin',c.N-2);say(c,'Ben compensat!','#a5ec8f')}else if(L1<14){A.sfx('coin',c.N-2);say(c,'Perfecte!','#a5ec8f')}
    else{A.sfx('boing',b);say(c,L1>62?'Que cau!':L1>L0+12?'S\'inclina!':'Bé!',L1>62?'#ff8a80':L1>L0+12?'#ffb45c':'#ffe27a')}};
  let T0=now(),fiT=0,run=false,tt=0,fin=0,cam=null;
  A.listen((p,d)=>{const c=of.get(p);if(!c||!Array.isArray(d.v)||(d.a!=='aim'&&d.a!=='anar'))return;const ts=+d.v[0],t=performance.now();if(!isFinite(ts))return;
    /* l'hora del mòbil passada a la de la tele (com a la corda), i mai més de 0,4 s enrere */
    c.off=Math.min(c.off,t-ts);if(d.a!=='anar'||!run)return;c.lt=t/1000;const tm=Math.max(t-400,Math.min(t,ts+c.off)-CAST.LAG-c.rt*1000)/1000;
    /* a la prova: quants segons ha tocat tard o d'hora respecte del mig. Els tocs molt lluny del mig no diuen res */
    if(PR0&&c.mode==='swing'&&tm>=c.t0+.12){const f=u=>xRope(c,u)-xTop(c,u),v=(f(tm+.01)-f(tm-.01))/.02,q=f(tm)/v;if(Math.abs(v)>1&&Math.abs(q)<.25)p.castS=[...(p.castS||[]),q].slice(-12)}
    drop(c,tm)});
  const step=(c,dt)=>{const t=now();
    if(run&&c.again&&t>=c.again){reset(c);c.tr=2;c.lt=t;hud(c);say(c,'Segona torre!','#ffe27a',1.4)}
    /* qui no toca (o ha perdut la connexió) no fa esperar els altres */
    if(run&&!PR0&&!c.p.bot&&c.mode==='swing'){const q=t-Math.max(c.lt,T0);if(q>CAST.QUIET){c.done=true;c.mode='fi';c.h.g.visible=false;c.h=null;A.mg(c.p,{g:'msg',msg:`Fa estona que no toques: torre acabada, amb ${pis(Math.max(c.best,c.N))}. Mira la tele`})}else if(q>CAST.QUIET-6&&c.sy<=0)say(c,'Toca el mòbil!','#ffe27a',.9)}c.sy=(c.sy||0)-dt;if(c.sy<=0&&c.say.textContent)c.say.textContent='';
    c.ex*=Math.exp(-dt/.7);c.amp+=(.015+c.ex+.05*Math.abs(c.lean)/100-c.amp)*Math.min(1,dt*5);
    /* la torre se'n va sola cap on s'inclina, més de pressa com més alta és. Si arriba al límit, s'ensorra encara que en baixi un altre */
    if(run&&!c.done&&c.mode!=='rag'&&c.N>1){c.lean*=Math.exp(CAST.CREIX*UP(c.N)**2*dt);if(Math.abs(c.lean)>=100&&c.mode!=='fall'){c.lean=clamp(c.lean,-100,100);crash(c)}else if(Math.abs(c.lean)>72&&c.sy<=0)say(c,'Que cau!','#ff8a80',.5)}else if(c.mode==='fet')c.lean*=Math.exp(-dt*.8);
    c.lv+=(c.lean-c.lv)*Math.min(1,dt*5);{let o=0;for(let k=1;k<c.N;k++){c.xs[k]+=(c.of[k]-c.xs[k])*Math.min(1,dt*5);o+=c.xs[k]}c.X=o+c.lv/100*cap(c)}c.shake=Math.max(0,c.shake-dt);
    if(run&&c.mode==='wait'&&t>=c.next&&!c.done)hang(c);if(run&&c.p.bot&&c.mode==='swing'&&t>=c.bt)drop(c,c.bt);
    if(c.mode==='rag'){const u0=t-c.cr;c.rag.forEach(r=>{const q=r.q,u=u0-r.dl,g=q.g;if(u<=0)return;const k=Math.min(1,u/r.T);
        if(k<1){g.position.set(lerp(r.x,r.tx,k),r.y*(1-k*k)+.9*Math.sin(k*Math.PI),lerp(r.z,r.tz,k));g.rotation.z=r.r+(r.sp-r.r)*k}
        else{if(!r.on){r.on=1;q.pose='sit';fx.burst(c.g.position.x+r.tx,.15,r.tz,4,PUF,.6);if(r.y>2||r===c.rag[0])A.sfx('hop')}const b=(u-r.T)/.42;g.position.set(r.tx,b<1?Math.sin(b*Math.PI)*.45:b<1.6?Math.sin((b-1)/.6*Math.PI)*.12:0,r.tz);g.rotation.z=b<1?Math.sin(b*Math.PI)*.25*Math.sign(r.sp||1):0;g.rotation.y+=(r.ry-g.rotation.y)*Math.min(1,dt*8)}});
      c.rag.forEach(r=>r.q.step(dt,t,1))}
    else{/* la torre es vincla: cada casteller s'inclina cap a on té els peus el de sobre */
      const sw=c.amp*Math.sin(t*W0+c.i),M=Math.max(1,c.N-1),un=clamp(Math.abs(c.lean)/85,0,1),cl=c.lv/100*cap(c),xk=[];let s=0;for(let k=0;k<c.N;k++){s+=c.xs[k];xk.push(s+(sw+cl)*Math.pow(k/M,1.4))}let y=0,a=0;
      for(let k=0;k<c.N;k++){const q=c.L[k];if(k<c.N-1)a=Math.atan((xk[k+1]-xk[k]-c.xs[k+1]*.45)/H);
        /* en caure-hi algú, els genolls cedeixen: l'ona baixa pis a pis */
        const u=(t-c.land-(c.N-1-k)*.05)/.4;q.d=u>0&&u<1?Math.sin(u*Math.PI)*(k===c.N-1?.26:.17*Math.pow(.86,c.N-2-k)):0;
        q.pose=k<c.N-1||c.cor?'hold':k===PIS-1?'ala':'free';q.g.position.set(xk[k],y,0);q.g.rotation.z=-a;q.step(dt,t,un);y+=H*Math.cos(a)-q.d}
      c.ty=y;
      if(c.h){const g=c.h.g;if(c.mode==='swing'){const w=t-c.t0,x=xRope(c,t),k=ease(Math.min(1,w/.3));g.position.set(x,y+1.05+(1-k)*3.5,0);g.rotation.z=x*.06;c.rx=x;c.ry=0}
        else if(c.mode==='fall'){const u=Math.min(1,(t-c.f0)/.3),k=ease(Math.min(1,u*1.6));g.position.set(lerp(c.fx,xTop(c,t)+c.e,k),y+1.05*(1-u*u),0);g.rotation.z*=1-Math.min(1,dt*12);if(u>=1){landed(c)}}
        else if(c.mode==='miss'){const u=(t-c.ms)/.5,k=Math.min(1,u);g.position.set(c.mp[0]+c.mp[2]*.9*k,c.mp[1]*(1-k*k)+(u>1?Math.max(0,Math.sin((u-1)*5)*.3*(u<1.63)):0),1.5*k);g.rotation.z*=1-Math.min(1,dt*8);
          if(u>=1&&!c.on){c.on=1;c.h.pose='sit';fx.burst(c.g.position.x+g.position.x,.15,1.5,4,PUF,.6);A.sfx('hop')}if(u>=2.4){g.visible=false;c.h=null;c.mode='wait';c.next=t}}
        if(c.h)c.h.step(dt,t,1)}}
    /* la corda surt de l'esquena; quan el deixa anar, torna cap amunt */
    if(c.mode!=='swing')c.ry+=dt*(6+c.ry*7);const ro=c.rope;ro.visible=c.ry<16&&(c.mode==='swing'||c.ry>0);if(ro.visible){ro.position.set(c.rx,(c.mode==='swing'?c.h.g.position.y:c.ty+1.05)+1.28+c.ry,-.2);ro.scale.y=18;ro.rotation.z=c.rx/16}
    c.m.anim(tt+c.i,0)};
  S.matrixWorldAutoUpdate=false; /* les posicions, un cop per fotograma i no un per columna */
  const tick=dt=>{tt+=dt;cs.forEach(c=>{c.g.position.x=(c.i-(n-1)/2)*G;step(c,dt)});fx.step(dt);S.updateMatrixWorld();B.sync();
    if(fin){far.forEach(o=>o.visible=true);st.render();return}
    if(st.fr++%2===0||st.fr<6)R.shadowMap.needsUpdate=true;
    const asp=st.W/n/st.H,vh=Math.max(8.4,4.9/asp),D=vh/2/TAN;
    cs.forEach((c,i)=>{const gy=c.mode==='rag'?vh*.3:Math.max(vh*.3,c.ty+(c.top?1.7:3.4)-vh/2);if(!c.cy)c.cy=gy;c.cy+=(gy-c.cy)*Math.min(1,dt*(c.mode==='rag'?2.6:4));c.cx=(c.cx||0)+((c.mode==='rag'?0:c.X*.65)-(c.cx||0))*Math.min(1,dt*3);const X=c.g.position.x+c.cx,s=c.shake>0?Math.sin(tt*70)*c.shake*.22:0;C.position.set(X+s,c.cy+1.1,D);C.lookAt(X+s,c.cy,0);/* els núvols i els turons, només si la columna mira per sobre de les teulades */const alt=!st.ok||c.cy+vh/2*(D+15)/D>12;far.forEach(o=>o.visible=alt);st.view(i/n,0,1/n,1)})};
  const wait=ms=>play(ms,tick);A.sfx('ready');
  cs.forEach(c=>{if(!c.p.bot)A.mg(c.p,{g:'anar',col:c.col})});
  const off=title(st,`${PR0?'Proveu-ho!':'Aixequeu el castell!'}<small>Toca el mòbil quan el tinguis just a sobre</small>`);await wait(PR0?1400:2400);off();if(!PR0)await count(st,tick);
  T0=now();fiT=T0+SECS;run=true;cs.forEach(c=>c.next=T0);const clk=PR0?()=>{}:clock(st);
  /* el rellotge, damunt d'una ratlla de separació: així no tapa cap casteller */
  {const e=$('#s3 .clk');if(e)Object.assign(e.style,{right:'auto',left:Math.ceil(n/2)/n*100+'%',transform:'translateX(-50%)'})}
  await play(SECS*1000,(dt,el)=>{clk(SECS-el/1000);tick(dt);if(PR0){cs.forEach(c=>{if(c.done&&now()-(c.cr>c.land?c.cr:c.land)>2.4){reset(c);hud(c)}});return true}return!cs.every(c=>c.done)});
  run=false;if(PR0){A.stop();return list}
  /* s'ha acabat el temps: qui ja queia, acaba de caure; els que encara penjaven, se'ls enduu la corda */
  await play(700,dt=>{tick(dt);return cs.some(c=>c.mode==='fall')});cs.forEach(c=>{if(c.h){c.mode='fi';c.h.g.visible=false;c.h=null}});A.stop();$('#s3 .clk')?.remove();cs.forEach(c=>{if(!c.done)A.mg(c.p,{g:'msg',msg:`Temps! El teu millor castell: ${pis(Math.max(c.best,c.N))}. Mira la tele`})});await wait(Math.max(1300,...cs.filter(c=>c.rag).map(c=>(c.cr+Math.max(...c.rag.map(r=>r.dl+r.T))+.7-now())*1000)));
  /* de les dues torres compta la més alta: si no és la que té dreta, es refà per a la foto */
  cs.forEach(c=>{if(c.best>c.N){c.N=c.best;c.out=true}});
  /* desenllaç: tots els castells de costat, i cadascú amb els seus pisos */
  const ord=[...cs].sort((a,b)=>b.N-a.N),best=ord[0],tops=cs.filter(c=>c.N===best.N) /* mateixos pisos = empat, i es tira el dau (ho vol en Jan) */;st.hud.querySelectorAll('.cst').forEach(e=>e.style.display='none');
  /* qui s'ha ensorrat torna a tenir dret, per a la foto, el castell que havia fet */
  cs.forEach(c=>{if(c.out){c.rag=c.h=null;c.mode='fi';c.ry=99;c.L.forEach((q,k)=>{q.g.visible=k<c.N;q.sit=0;q.g.rotation.set(0,0,0)})}c.xs=Array(c.N).fill(0);c.of=Array(c.N).fill(0);c.lean=c.lv=clamp(c.lean,-18,18);c.X=c.lv/100*cap(c);c.ex=c.amp=0;c.m.spr.material.map=''});
  G=4.7;fin=1;st.full();const mx=Math.max(...cs.map(c=>c.N)),tall=mx*H+(best.N>1?5:3.6),vh=Math.max(tall+1.6,(n*G+1.5)/(st.W/st.H)),D=vh/2/TAN;
  cs.forEach(c=>{const nm=tag(c.p.name,{bg:c.col,col:'#fff',h:vh*.042});nm.position.set(0,-.1,3.2);c.g.add(nm);const q=c.q=tag(pis(c.N),{bg:c.N===best.N?'#ffd166':'#fff8e8',h:vh*(c.N===best.N?.07:.055)});q.position.set(c.X,H*c.N+(c.N===best.N&&c.N>1?2.5:1.25)+vh*.02,.5);q.visible=false;c.g.add(q)});
  A.sfx('whoosh');const L2=[...ord].reverse(),t1=1100+n*350;
  /* quan ja es veuen tots els pisos, l'enxaneta s'enfila pel davant del castell més alt (o dels que hi empaten) i, a dalt, aixeca la mà */
  const puja=(el,dt)=>tops.forEach(c=>{const ex=c.enx,g=ex.g;if(c.N<2||el<t1)return;const u=Math.min(1,(el-t1)/1500),k=ease(u),q=c.L[c.N-1].g,T1=q.position,z=Math.min(1,(1-u)*7);c.cor=1;g.visible=true;if(u<1){ex.pose='hold';const y=k*T1.y,j=Math.min(c.N-1,Math.floor(y/H));g.position.set(c.L[j].g.position.x+Math.sin(el/70)*.07,k*(T1.y+H),.62*z);g.rotation.z=Math.sin(el/70)*.12}
    else{if(ex.pose!=='ala'){ex.pose='ala';if(c===tops[0])A.sfx('good');c.m.spr.material.map='win'}g.position.set(T1.x,T1.y+H*Math.cos(q.rotation.z),0);g.rotation.z=0}ex.step(dt,now(),0)});
  await play(t1+3300,(dt,el)=>{puja(el,dt);const k=ease(Math.min(1,el/1500));L2.forEach((c,j)=>{if(!c.q.visible&&el>900+j*350){c.q.visible=true;A.sfx('hop')}});const z=lerp(.85,1,k),cy=lerp(vh*.36,vh/2-1.4,k);C.position.set(0,cy+2.2,D*z);C.lookAt(0,cy,0);tick(dt)});
  ord.forEach(c=>{c.p.mgLabel=c.p.mgRes=pis(c.N);c.p.mgTie=String(c.N);if(c.N>1)c.p.mgRec={v:c.N}});A.mgAll(list,{g:'msg',msg:'Mira la tele!'});
  await results(st,ord.map(c=>({p:c.p,txt:pis(c.N),n:ord.findIndex(q=>q.N===c.N)+1})),4200,dt=>{puja(1e9,dt);tick(dt)});return ord.map(c=>c.p)}

/* =============== MINIGOLF: cadascú amb la seva pilota i tots alhora. Al mòbil s'estira el dit enrere per apuntar i triar la força, i en deixar-lo anar surt el xut.
   Les pilotes xoquen entre elles. Tres rondes en tres camps a l'atzar, que no es repeteixen fins que han sortit tots: punts segons l'ordre d'arribada al forat (o qui hi és més a prop).
   Camps nets: passadissos de gespa sobre un prat llis i un sol tipus d'obstacle protagonista, que s'entengui només de veure'l.
   Tots tenen la mateixa dificultat: una zona ampla i fàcil, un pas estret amb una cosa que es mou i una altra zona ampla amb el forat.
   Cada camp és un tauler de 40x22 quadres d'1,25 m, buit, on es pinten rectangles [lletra,f1,c1,f2,c2]: '.' gespa, '~' aigua (la pilota hi cau i torna).
   s: sortida [f,c] (3x3), h: forat [f,c] (2x2). o: obstacles, amb files i columnes:
   m molí amb túnel [f,c,velocitat]: cantonada de baix al mig del túnel, de 2x2 quadres; les aspes el tapen quan passen · v barrera que puja i baixa [c,f1,f2] · k porta que va i ve [f,c,'h'|'v',mitja llargada,recorregut,segons]
   j rampa [f1,c1,f2,c2]: si hi arribes amb embranzida, voles fins a l'altra banda · f pont que es passeja pel riu [f,c1,c2,mitja amplada,recorregut,segons]
   c segadores que creuen el camp de dalt a baix [c,f1,f2,sentit,velocitat]
   b barra que gira al voltant d'un pal [f,c,mitja llargada,velocitat]: cantonada del mig; els 2x2 quadres del pal es pinten amb 'O'
   w bola de demolició que es balanceja de dalt a baix [c,f,recorregut,segons] =============== */
const GOLF=[
  {n:'El molí',s:[16,3],h:[3,33],r:[['.',13,2,20,27],['.',11,16,12,21],['.',9,18,10,19],['.',8,16,8,21],['.',1,11,7,37]],o:{m:[[11,19,.65]]}},
  {n:'El pont que es mou',t:"Creua'l d'una tirada: si t'hi quedes, caus",s:[15,4],h:[4,33],r:[['.',2,2,19,13],['.',8,14,13,16],['~',2,17,19,22],['.',2,23,19,37]],o:{f:[[11,17,22,2.4,3.2,5.6]]}},
  {n:'La rampa',s:[12,3],h:[12,33],r:[['.',2,2,17,10],['.',4,11,8,17],['~',2,18,17,24],['.',2,25,17,37]],o:{j:[[6,16,6,27]],k:[[6,13,'v',.95,1.95,3.4]]}},
  {n:'Les portes',s:[4,4],h:[15,33],r:[['.',2,2,16,12],['.',10,13,14,27],['.',5,28,20,37]],o:{k:[[12,17,'v',.9,2,4.2],[12,23,'v',.9,2,3.6]]}},
  {n:'Les segadores',s:[5,4],h:[14,33],r:[['.',3,2,18,11],['.',10,12,12,16],['.',4,17,17,23],['.',3,24,18,37]],o:{c:[[18.5,4,17,1,7],[21.5,4,17,-1,9]]}},
  {n:'Les barreres',s:[15,4],h:[11,33],r:[['.',9,2,19,16],['.',2,9,8,16],['.',2,9,6,26],['.',2,27,16,37]],o:{v:[[17,2,6],[23,2,6]]}},
  {n:'El rellotge',t:'La barra no para mai: si t\'enxampa, t\'empeny',s:[10,3],h:[5,34],r:[['.',7,2,14,8],['.',9,9,12,11],['.',3,12,18,27],['O',10,19,11,20],['.',9,28,12,30],['.',3,31,14,37]],o:{b:[[11,20,7.8,.8]]}},
  {n:'Els dos ponts',t:"Creua'ls d'una tirada i no et passis de l'illa",s:[15,3],h:[13,33],r:[['.',2,2,19,9],['~',2,10,19,14],['.',2,15,19,21],['~',2,22,19,26],['.',2,27,19,37]],o:{f:[[14,10,14,2.3,2.8,5.4],[7,22,26,2.3,2.8,4.6]]}},
  {n:'Les boles de demolició',t:"Si et toquen, a l'aigua!",s:[6,4],h:[14,33],r:[['.',5,2,16,10],['~',5,11,16,26],['.',9,11,12,26],['.',3,27,18,37]],o:{w:[[15,10.5,4.3,3.4],[22,10.5,4.3,2.9]]}}];
/* colors: cel, prat del voltant, dues franges de la gespa, fusta (dos tons), tapa i aigua */
const TH={sky:'#a9dcf5',gr:['#7fb95a','#a3cf6c'],a:'#3aa655',b:'#4cb962',w:['#c98a4b','#9d6233'],top:'#eec78f',st:['#b9b2a4','#8f8a80','#a59c8b'],wat:'#2f93cc',deep:'#1d6fa8'};
/* camps que encara no han sortit (es recorda encara que es recarregui la tele). Quan se n'acaben, es tornen a barrejar sense que els últims surtin de seguida */
const golfQ=()=>{let q=[];try{q=JSON.parse(localStorage.getItem('sp-golf'))||golfQ.m||[]}catch(e){q=golfQ.m||[]}q=Array.isArray(q)?[...new Set(q)].filter(i=>GOLF[i]):[];
    if(q.length<3)q=[...q,...A.shuffle(GOLF.map((_,i)=>i).filter(i=>!q.includes(i)&&!golfQ.l.includes(i))),...A.shuffle(golfQ.l.filter(i=>!q.includes(i)))];golfQ.save(q);return q};
golfQ.l=[];golfQ.save=q=>{try{localStorage.setItem('sp-golf',JSON.stringify(q))}catch(e){}golfQ.m=q};
async function golf(list){
  const THREE=T(),n=list.length,prac=MG3D.q<1,one=GOLF[(window.GOLF_N??+new URLSearchParams(location.search).get('recorregut'))-1], /* per provar-ne un: ?recorregut=3 */
    q=golfQ(),prox=q.slice(0,3),maps=one?[one]:prac?[GOLF[pick(GOLF.map((_,i)=>i).filter(i=>!prox.includes(i)))]] /* a la prova, mai un dels que vindran */:prox.map(i=>GOLF[i]),pts=new Map(list.map(p=>[p,0])),nm=v=>v+(v===1?' punt':' punts');let rk;
  if(!prac&&!one){golfQ.l=prox;golfQ.save(q.slice(3))}
  for(let i=0;i<maps.length;i++){
    const{st,tick,rk:cs}=await hole(list,maps[i],i+1,maps.length);
    /* 5 punts al primer, 4 al segon... */
    const won=new Map(cs.map((c,k)=>[c.p,Math.max(0,5-k)]));won.forEach((a,p)=>pts.set(p,pts.get(p)+a));
    rk=[...cs.map(c=>c.p)].sort((a,b)=>pts.get(b)-pts.get(a));rk.forEach(p=>p.mgLabel=nm(pts.get(p)));
    const last=i===maps.length-1;let h=0;await results(st,onlyOrder(rk,p=>maps.length>1?`+${won.get(p)}  =  ${pts.get(p)}`:nm(pts.get(p))),last?4200:4600,dt=>{
      if(!h&&!(last&&A.podi()))h=st.add(`<div class="pill" style="left:50%;top:14px;transform:translateX(-50%);font-size:30px;padding:6px 26px;background:#ffd166">${last?'Resultat final':`Ronda ${i+1} de ${maps.length}`}</div>`);tick(dt)},!last)}
  return rk}
async function hole(list,map,num,of3){
  const THREE=T(),kit=K(),n=list.length,CS=1.25,BR=.68,O=map.o,RW=22,CW=40,GR=Array.from({length:RW},()=>Array(CW).fill('#')),fill=(k,a,b,c,d)=>{for(let r=a;r<=c;r++)for(let q=b;q<=d;q++)GR[r][q]=k};
  map.r.forEach(q=>fill(...q));fill('S',map.s[0],map.s[1],map.s[0]+2,map.s[1]+2);fill('G',map.h[0],map.h[1],map.h[0]+1,map.h[1]+1);
  const ch=(r,c)=>r<0||c<0||r>=RW||c>=CW?' ':GR[r][c],bp=(r,c)=>'.SG~O'.includes(ch(r,c)),dry=(r,c)=>'.SG'.includes(ch(r,c)),pp=(r,c)=>'.S'.includes(ch(r,c));
  const WX=c=>(c-CW/2)*CS,WZ=r=>(r-RW/2)*CS,CX=c=>WX(c+.5),CZ=r=>WZ(r+.5),cellOf=(x,z)=>[Math.floor(z/CS+RW/2),Math.floor(x/CS+CW/2)];
  const W=CW*CS,H=RW*CS,GY=1.7/* alçada del camp sobre el prat */,st=stage({shadow:Math.max(W,H)/2+3,sky:TH.sky,fog:[70,190],fov:36,sun:[-20,30,13]}),{S,C}=st;
  /* rampes: d'on surten i on deixen la pilota */
  const vias=(O.j||[]).map(([r1,c1,r2,c2])=>{const x=CX(c1),z=CZ(r1),X=CX(c2),Z=CZ(r2),l=Math.hypot(X-x,Z-z),up=(1.6+l*.13)*1.25;
    return{x,z,X,Z,ux:(X-x)/l,uz:(Z-z)/l,a:[r1,c1],b:[r2,c2],d:3,T:l/17,cv:new THREE.CubicBezierCurve3(new THREE.Vector3(x,1.1,z),new THREE.Vector3(lerp(x,X,.3),up,lerp(z,Z,.3)),new THREE.Vector3(lerp(x,X,.7),up,lerp(z,Z,.7)),new THREE.Vector3(X,0,Z)),col:'#ff4fa3'}});
  /* ponts que es passegen amunt i avall pel riu: qui hi és a sobre no es mulla i va amb ells */
  const rafts=(O.f||[]).map(([r,c1,c2,w,A2,per])=>{const ph=rnd(0,TAU),z0=CZ(r),k=TAU/per;return{x1:WX(c1),x2:WX(c2+1),w,z0,z:z0,v:0,at:t=>z0+Math.sin(t*k+ph)*A2,va:t=>Math.cos(t*k+ph)*A2*k,a:[Math.floor(r),c1-1],b:[Math.floor(r),c2+1],d:c2-c1+2}}),links=[...vias,...rafts],onRaft=(x,z)=>rafts.find(f=>x>f.x1-.2&&x<f.x2+.2&&Math.abs(z-f.z)<f.w+.1);
  /* ---- distància fins al forat pel camí (quadre a quadre); les rampes i els ponts hi compten com a passos ---- */
  const D=Array.from({length:RW},()=>new Array(CW).fill(1e9)),NB=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
  {const q=[],put=(r,c,d)=>{if(d<D[r][c]){D[r][c]=d;q.push([r,c])}};for(let r=0;r<RW;r++)for(let c=0;c<CW;c++)if(ch(r,c)==='G')put(r,c,0);
    while(q.length){let bi=0;for(let i=1;i<q.length;i++)if(D[q[i][0]][q[i][1]]<D[q[bi][0]][q[bi][1]])bi=i;const[r,c]=q.splice(bi,1)[0];
      links.forEach(v=>{if(v.b[0]===r&&v.b[1]===c)put(v.a[0],v.a[1],D[r][c]+v.d)});
      for(const[dr,dc]of NB){const rr=r+dr,cc=c+dc;if(!dry(rr,cc)||(dr&&dc&&!(dry(r+dr,c)&&dry(r,c+dc))))continue;put(rr,cc,D[r][c]+(dr&&dc?1.414:1))}}}
  const ok=(r,c)=>dry(r,c)&&D[r][c]<1e8,viaAt=(r,c)=>links.find(v=>v.a[0]===r&&v.a[1]===c&&Math.abs(D[v.b[0]][v.b[1]]+v.d-D[r][c])<.01);
  const down=(r,c)=>{let b=null,bd=D[r][c];for(const[dr,dc]of NB){const rr=r+dr,cc=c+dc;if(!ok(rr,cc)||(dr&&dc&&!(ok(r+dr,c)&&ok(r,c+dc))))continue;if(D[rr][cc]<bd){bd=D[rr][cc];b=[rr,cc]}}return b};
  /* el quadre vàlid més proper (per si una pilota és just a la vora) */
  const near0=(x,z)=>{let[r,c]=cellOf(x,z);if(ok(r,c))return[r,c];let b=null,bd=1e9;for(let dr=-3;dr<=3;dr++)for(let dc=-3;dc<=3;dc++)if(ok(r+dr,c+dc)){const d=Math.hypot(CX(c+dc)-x,CZ(r+dr)-z);if(d<bd){bd=d;b=[r+dr,c+dc]}}return b};
  /* metres que li falten a una pilota */
  const left=(x,z)=>{const q=near0(x,z);if(!q)return 99;const[r,c]=q,nx=down(r,c);let v=D[r][c]*CS;if(nx){const dx=CX(nx[1])-CX(c),dz=CZ(nx[0])-CZ(r),l=Math.hypot(dx,dz);v-=((x-CX(c))*dx+(z-CZ(r))*dz)/l}return Math.max(0,v)};
  /* cap on ha d'anar una pilota: uns quants quadres més avall pel camí */
  const aim=(x,z)=>{let q=near0(x,z);if(!q)return[0,0];for(let i=0;i<3&&!viaAt(...q);i++){const nx=down(q[0],q[1]);if(!nx)break;q=nx}const tx=CX(q[1]),tz=CZ(q[0]),l=Math.hypot(tx-x,tz-z);return l<.05?[0,0]:[(tx-x)/l,(tz-z)/l]};
  /* ---- parets: vores entre quadres on es pot i on no es pot passar ---- */
  const segs=f=>{const L=[];for(let r=0;r<=RW;r++){let s=null;for(let c=0;c<=CW;c++){const e=c<CW&&f(r-1,c)!==f(r,c);if(e&&s===null)s=c;if(!e&&s!==null){L.push([WX(s),WZ(r),WX(c),WZ(r)]);s=null}}}
    for(let c=0;c<=CW;c++){let s=null;for(let r=0;r<=RW;r++){const e=r<RW&&f(r,c-1)!==f(r,c);if(e&&s===null)s=r;if(!e&&s!==null){L.push([WX(c),WZ(s),WX(c),WZ(r)]);s=null}}}return L};
  const BW=segs(bp);
  const mills=(O.m||[]).map(([r,c,w])=>({x:WX(c),z:WZ(r),w,a:rnd(0,TAU),shut:false})),
    gates=(O.v||[]).map(([c,r1,r2])=>({x1:CX(c),x2:CX(c),z1:WZ(r1),z2:WZ(r2+1),k:0,ph:rnd(0,4)})),
    doors=(O.k||[]).map(([r,c,o,L,A2,per])=>({x0:CX(c),z0:CZ(r),h:o==='h',L,A:A2*CS*.8,w:TAU/per,ph:rnd(0,TAU),x:0,z:0,v:0})),
    /* dues segadores per carril: surten d'un cobert, creuen i entren al del davant */
    mows=(O.c||[]).flatMap(([c,r1,r2,s,v])=>{const a=WZ(r1)-2.4,l=WZ(r2+1)+2.4-a,o=rnd(0,l);return[0,1].map(k=>({x:CX(c),a,l,s,v:v*s,z:0,o:o+k*l/2}))});
  const bars=(O.b||[]).map(([r,c,L,w])=>({x:WX(c),z:WZ(r),L,w:w*pick([-1,1]),a:rnd(0,TAU)})),
    /* bola penjada d'una corda de WL metres; als extrems puja i les pilotes hi passen per sota */
    WL=5.4,WR=1,wrecks=(O.w||[]).map(([c,r,A2,per])=>({x:CX(c),z0:CZ(r),A:A2,w:TAU/per,ph:rnd(0,TAU),z:0,v:0,up:0}));
  /* requadre que ocupa el camp: la càmera s'hi ajusta */
  let c0=99,c1=0,r0=99,r1=0;for(let r=0;r<RW;r++)for(let c=0;c<CW;c++)if(bp(r,c)){c0=Math.min(c0,c);c1=Math.max(c1,c+1);r0=Math.min(r0,r);r1=Math.max(r1,r+1)}
  const MX=(WX(c0)+WX(c1))/2,MZ=(WZ(r0)+WZ(r1))/2,MW=(c1-c0)*CS,MH=(r1-r0)*CS;
  /* material de les peces que brillen (rampes, anelles) */
  const glow=o=>new THREE.MeshBasicMaterial(Object.assign({toneMapped:false},o));
  const wood=(l,sd)=>{const o=(sd||0)*1.7;return(x,y)=>kit.mix(TH.w[0],TH.w[1],.5+.5*Math.sin((x+l/2)*2.1+o+Math.sin(x*.8+y*6+o)*2.2))},wbox=(l,h,d)=>new THREE.BoxGeometry(l,h,d,Math.max(1,Math.ceil(l/.3)),2,1);
  const RS=2.45,DP=.42,/* pendent: comença a RS metres del forat i baixa DP */HO=1.05,dip=d=>d>=RS?0:DP*Math.pow(1-Math.max(0,d-HO)/(RS-HO),1.6),GX=WX(map.h[1]+1),GZ=WZ(map.h[0]+1); /* HO: a quina distància del centre cau la pilota */
  /* ---- decorat ---- */
  {const P=kit.Part(),Z=kit.Part();
    /* prat: pla a tocar del camp i amb turons suaus al voltant; el camp hi queda aixecat sobre murs de pedra */
    const ns=(x,z)=>Math.sin(x*.13+1)*Math.cos(z*.17)+.5*Math.sin(x*.31+z*.23+2)+.3*Math.sin(z*.6-x*.4),far=(x,z)=>Math.hypot(Math.max(0,Math.abs(x-MX)-MW/2-3),Math.max(0,Math.abs(z-MZ)-MH/2-3)),gh=(x,z)=>{const d=far(x,z);return-GY+Math.min(1,d/9)*(1+ns(x,z))*.9+(z<MZ?Math.max(0,d-14)*.16:0)};
    {const g=new THREE.PlaneGeometry(260,200,150,116);g.rotateX(-Math.PI/2);const q=g.attributes.position,c=new Float32Array(q.count*3);for(let i=0;i<q.count;i++){const x=q.getX(i),z=q.getZ(i);q.setY(i,gh(x,z));const k=kit.mix(TH.gr[0],TH.gr[1],clamp(.5+ns(x*1.7,z*1.7)*.32+rnd(-.1,.1),0,1));c.set([k.r,k.g,k.b],i*3)}
      g.setAttribute('color',new THREE.BufferAttribute(c,3));g.computeVertexNormals();const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}));m.receiveShadow=true;S.add(m);
      /* mates d'herba al prat, mai al camp */
      const bl=new THREE.ConeGeometry(.055,.5,3);bl.translate(0,.25,0);const N=1500,im=new THREE.InstancedMesh(bl,new THREE.MeshStandardMaterial({roughness:1}),N),o=new THREE.Object3D(),cc=new THREE.Color();let k=0;
      for(let w=0;k<N&&w<6000;w++){const x=rnd(MX-MW/2-16,MX+MW/2+16),z=rnd(MZ-MH/2-14,MZ+MH/2+10),[r,c]=cellOf(x,z);if([[0,0],[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>bp(r+a,c+b)))continue;for(let i=0;i<4&&k<N;i++){const u=x+rnd(-.22,.22),v=z+rnd(-.22,.22);o.position.set(u,gh(u,v)-.03,v);o.rotation.set(rnd(-.35,.35),rnd(0,3),rnd(-.35,.35));o.scale.setScalar(rnd(.6,1.1));o.updateMatrix();im.setMatrixAt(k,o.matrix);im.setColorAt(k++,cc.set(pick(['#a9d873','#b8e285','#9ccd68'])))}}
      {const q=bl.attributes.normal;for(let i=0;i<q.count;i++)q.setXYZ(i,0,1,0)}im.count=k;S.add(im)}
    let bowl;const px=48,tx=canvasTex(CW*px,RW*px,(g,w,h)=>{
      for(let k=-RW-1,j=0;k<CW+RW;k+=2,j++){g.fillStyle=j%2?TH.a:TH.b;g.beginPath();g.moveTo(k*px,0);g.lineTo((k+2)*px,0);g.lineTo((k+2-RW)*px,h);g.lineTo((k-RW)*px,h);g.closePath();g.fill()}
      /* taques suaus i brins d'herba curta */
      for(let i=0;i<70;i++){const x=Math.random()*w,y=Math.random()*h,r=rnd(80,260),q=g.createRadialGradient(x,y,0,x,y,r),c=i%2?'255,255,190':'0,50,30';q.addColorStop(0,`rgba(${c},.09)`);q.addColorStop(1,`rgba(${c},0)`);g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2)}
      g.lineWidth=1.5;for(const c of['rgba(220,255,170,.16)','rgba(0,45,25,.16)']){g.strokeStyle=c;g.beginPath();for(let i=0;i<CW*RW*14;i++){const x=Math.random()*w,y=Math.random()*h;g.moveTo(x,y);g.lineTo(x+rnd(-3,3),y-rnd(4,9))}g.stroke()}
      const each=(t,f)=>{for(let r=0;r<RW;r++)for(let c=0;c<CW;c++)if(t.includes(ch(r,c)))f(c*px,r*px,r,c)};
      each('SG',(X,Y)=>{g.fillStyle='rgba(255,255,255,.18)';g.fillRect(X,Y,px+1,px+1)});
      each('.SG',(X,Y,r,c)=>{
        const sh=(x,y,ww,hh,a,b,c2,d)=>{const q=g.createLinearGradient(a,b,c2,d);q.addColorStop(0,'rgba(5,35,25,.34)');q.addColorStop(1,'rgba(5,35,25,0)');g.fillStyle=q;g.fillRect(x,y,ww,hh)};
        if(!bp(r-1,c))sh(X,Y,px,12,0,Y,0,Y+12);if(!bp(r+1,c))sh(X,Y+px-12,px,12,0,Y+px,0,Y+px-12);if(!bp(r,c-1))sh(X,Y,12,px,X,0,X+12,0);if(!bp(r,c+1))sh(X+px-12,Y,12,px,X+px,0,X+px-12,0);
        /* riba clara a tocar de l'aigua: es veu d'un cop d'ull on cau la pilota */
        g.fillStyle='#fff6dc';if(ch(r-1,c)==='~')g.fillRect(X,Y,px+1,8);if(ch(r+1,c)==='~')g.fillRect(X,Y+px-8,px+1,8);if(ch(r,c-1)==='~')g.fillRect(X,Y,8,px+1);if(ch(r,c+1)==='~')g.fillRect(X+px-8,Y,8,px+1)});
      g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=4;g.setLineDash([12,8]);const ln=(a,b,c2,d)=>{g.beginPath();g.moveTo(a,b);g.lineTo(c2,d);g.stroke()};each('S',(X,Y,r,c)=>{if(ch(r-1,c)!=='S')ln(X,Y+3,X+px,Y+3);if(ch(r+1,c)!=='S')ln(X,Y+px-3,X+px,Y+px-3);if(ch(r,c-1)!=='S')ln(X+3,Y,X+3,Y+px);if(ch(r,c+1)!=='S')ln(X+px-3,Y,X+px-3,Y+px)});
      each('~# ',(X,Y)=>g.clearRect(X,Y,px,px));
      /* el forat és un forat de debò */
      const k=RS/CS*px,hx=(map.h[1]+1)*px,hy=(map.h[0]+1)*px;bowl=canvasTex(512,512,q=>{q.drawImage(g.canvas,hx-k,hy-k,k*2,k*2,0,0,512,512);
        /* el pendent es veu: s'enfosqueix cap al forat i té corbes de nivell */
        const o=q.createRadialGradient(256,256,256*HO/RS,256,256,256);o.addColorStop(0,'rgba(0,40,22,.62)');o.addColorStop(.55,'rgba(0,45,25,.3)');o.addColorStop(1,'rgba(0,50,30,0)');q.fillStyle=o;q.fillRect(0,0,512,512);
        const l=q.createLinearGradient(0,0,0,512);l.addColorStop(0,'rgba(0,30,20,.25)');l.addColorStop(.5,'rgba(0,0,0,0)');l.addColorStop(1,'rgba(235,255,170,.28)');q.fillStyle=l;q.fillRect(0,0,512,512);
        q.lineWidth=4;for(const[r,al]of[[.985,.6],[.8,.38],[.62,.3]]){q.strokeStyle=`rgba(255,255,255,${al})`;q.beginPath();q.arc(256,256,256*r-2,0,TAU);q.stroke()}});
      g.save();g.globalCompositeOperation='destination-out';g.beginPath();g.arc(hx,hy,k,0,TAU);g.fill();g.restore()});
    {const g=new THREE.RingGeometry(HO,RS+.03,64,10);g.rotateX(-Math.PI/2);const q=g.attributes.position;for(let i=0;i<q.count;i++)q.setY(i,.012-dip(Math.hypot(q.getX(i),q.getZ(i))));const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,.5+q.getX(i)/RS/2,.5-q.getZ(i)/RS/2);g.computeVertexNormals();const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:bowl,roughness:.9}));m.position.set(GX,0,GZ);m.receiveShadow=true;S.add(m)}
    const cp=new THREE.Mesh(new THREE.PlaneGeometry(W,H),new THREE.MeshStandardMaterial({map:tx,roughness:.9,transparent:true,alphaTest:.5}));cp.rotation.x=-Math.PI/2;cp.position.y=.01;cp.receiveShadow=true;S.add(cp);
    /* aigua: enfonsada, amb onades que es mouen (mapa de normals) i ribes de terra */
    {const wr=map.r.filter(q=>q[0]==='~');if(wr.length){const Q=128,hf=(x,y)=>{const u=x/Q*TAU,v=y/Q*TAU;return Math.sin(u*2+Math.sin(v))+.7*Math.sin(v*3+Math.sin(u*2)*1.2)+.45*Math.sin(u*5-v*4)+.3*Math.sin(u*7+v*6)},nt=canvasTex(Q,Q,g=>{const d=g.createImageData(Q,Q);for(let y=0;y<Q;y++)for(let x=0;x<Q;x++){const a=(hf(x-1,y)-hf(x+1,y))*1.6,b=(hf(x,y-1)-hf(x,y+1))*1.6,l=Math.hypot(a,b,1),i=(y*Q+x)*4;d.data.set([(a/l*.5+.5)*255,(b/l*.5+.5)*255,(1/l*.5+.5)*255,255],i)}g.putImageData(d,0,0)});nt.colorSpace=THREE.NoColorSpace;
      const ct=canvasTex(256,256,g=>{g.fillStyle=TH.wat;g.fillRect(0,0,256,256);for(let i=0;i<26;i++){const x=rnd(30,226),y=rnd(30,226),r=rnd(18,30),q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,i%3?'rgba(20,90,150,.35)':'rgba(140,220,240,.3)');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2)}g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=2.5;for(let i=0;i<9;i++){g.beginPath();g.arc(rnd(20,236),rnd(20,236),rnd(8,16),.3,1.6);g.stroke()}});
      [nt,ct].forEach(x=>{x.wrapS=x.wrapT=THREE.RepeatWrapping});st.wtx=[nt,ct];
      const wm=new THREE.MeshStandardMaterial({map:ct,normalMap:nt,normalScale:new THREE.Vector2(.55,.55),roughness:.16,metalness:.05});wr.forEach(([,a,b,c,d])=>{const w=(d-b+1)*CS,h=(c-a+1)*CS,g=new THREE.PlaneGeometry(w,h),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/7,uv.getY(i)*h/7);const m=new THREE.Mesh(g,wm);m.rotation.x=-Math.PI/2;m.position.set(WX(b)+w/2,-.55,WZ(a)+h/2);m.receiveShadow=true;S.add(m)});
      segs((r,c)=>ch(r,c)==='~').forEach(([a,b,c,d])=>{const l=Math.hypot(c-a,d-b),o={r:[0,-Math.atan2(d-b,c-a),0]};P.add(kit.block(l,.95,.22,.04),'#8d6a45',[(a+c)/2,-.48,(b+d)/2],o)})}}
    /* vores: sòcol, llistó, tapa i pals a les cantonades */
    const ends=new Map(),ST=kit.block(1,1,1,.1);BW.forEach(([a,b,c,d],i)=>{const l=Math.hypot(c-a,d-b)+.4,ry=-Math.atan2(d-b,c-a),x=(a+c)/2,z=(b+d)/2,o={r:[0,ry,0]};
      P.add(box(l-.3,GY+.2,.42),'#6f6a61',[x,-GY/2-.05,z],o);
      const sx=(c-a)/(l-.4),sz=(d-b)/(l-.4);for(let k=0;k<3;k++){let u=-(l-.2)/2-(k%2)*.5;while(u<(l-.2)/2){const w=rnd(.8,1.35),m=clamp(u+w/2,-(l-.2)/2+.2,(l-.2)/2-.2);P.add(ST,pick(TH.st),[x+sx*m,-.3-k*.56,z+sz*m],{r:o.r,s:[Math.min(w-.05,l),.52,.6+rnd(0,.1)]});u+=w}}
      P.add(wbox(l,.56,.4),wood(l,i),[x,.27,z],o);P.add(kit.block(l+.04,.12,.54,.05),TH.top,[x,.6,z],o);
      for(const[u,v]of[[a,b],[c,d]])ends.set(u.toFixed(2)+','+v.toFixed(2),[u,v])});
    ends.forEach(([x,z])=>{P.add(kit.block(.66,.95+GY,.66,.08),TH.w[1],[x,(.95-GY)/2-.05,z]);P.add(kit.block(.82,.14,.82,.05),TH.top,[x,.94,z])});
    /* molí: dos peus de pedra amb el túnel al mig, torre de fusta blanca, finestres i teulada; les aspes van a part perquè giren */
    mills.forEach(m=>{const D=CS*2,z=m.z-D/2;for(const q of[-1,1]){P.add(box(1.5,2.9+GY,D+.1),'#a59c8b',[m.x+q*2.02,(2.1-GY)/2-.4,z]);for(let k=0;k<4;k++)for(let i=0;i<2;i++)P.add(ST,pick(TH.st),[m.x+q*(1.62+i*.8),.27+k*.5,m.z+.04],{s:[.76,.46,.3]});for(let k=0;k<4;k++)for(let i=0;i<3;i++)P.add(ST,pick(TH.st),[m.x+q*2.78,.27+k*.5,z+(i-1)*.82],{s:[.3,.46,.78]})}
      P.add(box(5.5,.5,D+.2),'#a59c8b',[m.x,2.3,z]);P.add(kit.block(2.9,.34,.36,.06),TH.top,[m.x,2.22,m.z+.12]);P.add(kit.block(5.6,.2,D+.05,.06),TH.w[1],[m.x,2.62,z-.1]);
      P.add(cyl(1.35,1.95,2.5,8),(x,y)=>Math.abs((y*2.2+9)%1-.5)>.44?'#d9cbb0':'#fbf3e2',[m.x,3.95,z],{r:[0,Math.PI/8,0],flat:1});P.add(cyl(1.5,1.5,.2,8),TH.w[1],[m.x,5.2,z],{r:[0,Math.PI/8,0]});P.add(cone(1.85,1.5,8),'#c8503f',[m.x,6.02,z],{r:[0,Math.PI/8,0],flat:1});P.add(kit.ball(10,8),'#ffd166',[m.x,6.85,z],{s:.16})});
    /* rampes: falca amb franges, i una diana on s'aterra */
    vias.forEach(v=>{const ry=Math.atan2(v.ux,v.uz);const N=11,hh=k=>.05+1.05*Math.pow(k/N,1.35);for(let k=0;k<N;k++){const a=hh(k),b=hh(k+1),u=(k-N/2+.5)*.26,o={r:[-Math.atan2(b-a,.26),ry,0,'YXZ']},cx=v.x+v.ux*u,cz=v.z+v.uz*u;P.add(box(2.5,(a+b)/2,.27),'#8a5a35',[cx,(a+b)/4,cz],{r:[0,ry,0]});P.add(kit.block(2.6,.1,.25,.03),k%2?'#e2ab6c':'#d3965a',[cx,(a+b)/2+.03,cz],{r:[0,ry,0]});
        for(const q of[-1,1])P.add(kit.block(.18,.24,.29,.04),v.col,[cx+v.uz*q*1.32,(a+b)/2+.1,cz-v.ux*q*1.32],{r:[0,ry,0]})}
      for(const[r,c]of[[1.25,v.col],[.75,'#ffffff']])Z.add(new THREE.TorusGeometry(r,.07,6,28),c,[v.X,.04,v.Z],{r:[Math.PI/2,0,0]})});
    /* coberts d'on surten les segadores, amb la franja de gespa segada entre l'un i l'altre */
    (O.c||[]).forEach(([c,r1,r2])=>{const x=CX(c),l=(r2-r1+1)*CS;P.add(new THREE.PlaneGeometry(2.3,l),'#63c873',[x,.02,(WZ(r1)+WZ(r2+1))/2],{r:[-Math.PI/2,0,0],flat:1});
      for(const[z,k]of[[WZ(r1),-1],[WZ(r2+1),1]]){for(const q of[-1,1])P.add(box(.3,2.1,3.4),TH.w[0],[x+q*1.4,1.05,z+k*1.4]);P.add(box(3.1,2.1,.3),TH.w[0],[x,1.05,z+k*3]);for(const q of[-1,1])P.add(box(2.15,.2,3.9),'#c8503f',[x+q*.92,2.62,z+k*1.4],{r:[0,0,-q*.5]});P.add(kit.block(.3,.22,4,.06),'#a63d30',[x,3.12,z+k*1.4]);P.add(box(2.6,1.7,.1),'#2a211a',[x,.95,z+k*2.7])}});
    /* arbres i arbustos al voltant, mai a davant de la càmera */
    for(let i=0,w=0;i<26&&w<400;w++){const x=rnd(MX-MW/2-22,MX+MW/2+22),z=rnd(MZ-MH/2-30,MZ+MH/2-2),d=far(x,z);if(d<4||z>MZ&&d<8)continue;(i%3?tree:pine)(P,x,gh(x,z)-.1,z,rnd(1.2,2),i);i++}
    for(let i=0,w=0;i<7&&w<300;w++){const x=rnd(MX-MW/2-12,MX+MW/2+12),z=rnd(MZ-MH/2-10,MZ+MH/2+4),[r,c]=cellOf(x,z);let ok2=true;for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)if(bp(r+a,c+b))ok2=false;if(!ok2)continue;const y=gh(x,z);for(const[a,b,q]of[[0,0,.8],[.7,.2,.55],[-.6,.25,.6]])P.add(kit.ball(12,9),pick(['#4f9a3f','#5fab48','#458c3c']),[x+a,y+q*.6,z+b],{s:[q,q*.85,q]});i++}
    const m=P.mesh();m.receiveShadow=true;m.castShadow=true;S.add(m);const zm=Z.mesh();zm.material=glow({vertexColors:true});S.add(zm);}
  /* forat i bandera */
  const flag=new THREE.Group();
  {const fl=(g,c,y)=>{const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:c}));m.rotation.x=-Math.PI/2;m.position.set(GX,y,GZ);S.add(m)};fl(new THREE.CircleGeometry(HO,40),'#07100b',-1.1-DP);{const c=new THREE.CylinderGeometry(HO,HO,1.1,40,4,true),m=new THREE.Mesh(c,new THREE.MeshBasicMaterial({map:canvasTex(4,64,g=>{const q=g.createLinearGradient(0,0,0,64);q.addColorStop(0,'#dfe6e2');q.addColorStop(.3,'#5d6f66');q.addColorStop(1,'#0b1510');g.fillStyle=q;g.fillRect(0,0,4,64)}),side:THREE.BackSide}));m.position.set(GX,-.55-DP,GZ);S.add(m)}fl(new THREE.RingGeometry(HO-.02,HO+.13,40),'#ffffff',.035-DP);
    const P=kit.Part();for(let k=0;k<6;k++)P.add(cyl(.07,.07,.6,10),k%2?'#e8484f':'#ffffff',[0,.3+k*.6,0]);P.add(kit.ball(10,8),'#ffd166',[0,3.65,0],{s:.14});const m=P.mesh();m.castShadow=true;m.position.set(GX,-DP,GZ-HO);S.add(m);
    const sh=new THREE.Shape();sh.moveTo(0,0);sh.lineTo(1.9,-.55);sh.lineTo(0,-1.1);sh.closePath();const f=new THREE.Mesh(new THREE.ShapeGeometry(sh),glow({color:'#ff3b5c',side:THREE.DoubleSide}));f.castShadow=true;flag.add(f);flag.position.set(GX,3.5-DP,GZ-HO);S.add(flag)}
  /* ---- peces que es mouen ---- */
  const stripes=(P,l,h,d,y,c)=>{const nS=Math.max(3,Math.round(l/.6)),sw=l/nS;for(let k=0;k<nS;k++)P.add(box(sw,h,d),k%2?'#ffffff':c,[-l/2+sw*(k+.5),y,0])};
  const millG=mills.map(m=>{const g=new THREE.Group(),P=kit.Part();for(let i=0;i<4;i++){const a=i*TAU/4,u=Math.sin(a),v=-Math.cos(a),o={r:[0,0,a]},at=(l,w)=>[u*l+Math.cos(a)*w,v*l+Math.sin(a)*w,0];P.add(kit.block(.16,3.1,.14,.04),'#7a4c2c',at(1.6,-.42),o);P.add(kit.block(.95,2.2,.06,.03),i%2?'#fff8e8':'#e8484f',at(2.02,.12),o);for(let k=0;k<5;k++)P.add(box(1.05,.07,.12),'#7a4c2c',at(.95+k*.54,.1),o)}
    P.add(cyl(.34,.34,.5,14),'#7a4c2c',[0,0,-.1],{r:[Math.PI/2,0,0]});P.add(kit.ball(12,10),'#ffd166',[0,0,.2],{s:.24});const q=P.mesh();q.castShadow=true;g.add(q);g.position.set(m.x,3.4,m.z+.55);S.add(g);return g});
  const gateG=gates.map(q=>{const l=Math.hypot(q.x2-q.x1,q.z2-q.z1),x=(q.x1+q.x2)/2,z=(q.z1+q.z2)/2,ry=q.x1===q.x2?Math.PI/2:0,P=kit.Part();stripes(P,l,.5,.28,0,'#e8484f');const m=P.mesh();m.castShadow=true;m.position.set(x,.3,z);m.rotation.y=ry;S.add(m);
    const Q=kit.Part();for(const s of[-1,1])Q.add(kit.block(.34,3.3,.34,.05),TH.w[1],[s*l/2,1.65,0]);Q.add(wbox(l+.6,.3,.36),wood(l,1),[0,3.35,0]);Q.add(kit.block(l+.7,.08,.44,.03),TH.top,[0,3.54,0]);const g=Q.mesh();g.castShadow=true;g.position.set(x,0,z);g.rotation.y=ry;S.add(g);return m});
  const doorG=doors.map((q,i)=>{const P=kit.Part();stripes(P,q.L*2,.62,.42,.34,['#ff9f1c','#7b61ff'][i%2]);for(const s of[-1,1])P.add(cyl(.27,.27,.74,12),'#1f2d3d',[s*q.L,.37,0]);P.add(kit.ball(12,9),'#ffd166',[0,.82,0],{s:.2});const m=P.mesh();m.castShadow=true;m.rotation.y=q.h?0:Math.PI/2;S.add(m);
    const r=new THREE.Mesh(new THREE.PlaneGeometry(q.h?(q.A+q.L)*2:.16,q.h?.16:(q.A+q.L)*2),new THREE.MeshBasicMaterial({color:'#1f2d3d',transparent:true,opacity:.35,depthWrite:false}));r.rotation.x=-Math.PI/2;r.position.set(q.x0,.025,q.z0);S.add(r);return m});
  const mowG=mows.map((m,i)=>{const P=kit.Part(),c=m.s>0?'#ff9f1c':'#3a86ff';P.add(kit.block(1.35,.55,1.7,.12),c,[0,.62,-.1]);P.add(kit.block(1.7,.3,.6,.08),'#e4e9ef',[0,.3,1]);P.add(kit.block(.8,.6,.25,.08),'#1f2d3d',[0,1.15,-.6]);P.add(kit.block(.8,.16,.6,.06),'#1f2d3d',[0,.97,-.3]);P.add(cyl(.05,.05,.6,8),'#1f2d3d',[0,1.1,.4],{r:[.4,0,0]});P.add(new THREE.TorusGeometry(.26,.05,6,18),'#1f2d3d',[0,1.4,.3],{r:[-1.1,0,0]});
    for(const x of[-.72,.72]){P.add(cyl(.42,.42,.26,14),'#1f2d3d',[x,.42,-.6],{r:[0,0,Math.PI/2]});P.add(cyl(.28,.28,.24,14),'#1f2d3d',[x,.28,.45],{r:[0,0,Math.PI/2]})}const g=P.mesh();g.castShadow=true;g.rotation.y=m.s>0?0:Math.PI;g.position.x=m.x;S.add(g);return g});
  const raftG=rafts.map(f=>{const P=kit.Part(),l=f.x2-f.x1,n=Math.round(l/.62);for(let i=0;i<n;i++)P.add(box(l/n-.05,.2,f.w*2),i%2?'#e0a868':'#d39a58',[f.x1+l*(i+.5)/n,-.06,0]);for(const k of[-1,1])P.add(box(l,.07,.16),'#fff6dc',[(f.x1+f.x2)/2,.06,k*(f.w-.08)]);const m=P.mesh();m.receiveShadow=true;S.add(m);return m});
  const barG=bars.map(q=>{const P=kit.Part();stripes(P,q.L*2,.62,.44,.36,'#ff9f1c');for(const s of[-1,1])P.add(cyl(.3,.3,.74,12),'#1f2d3d',[s*q.L,.37,0]);P.add(cyl(1.12,1.25,.9,24),TH.w[1],[0,.45,0]);P.add(cyl(1.24,1.24,.14,24),TH.top,[0,.95,0]);P.add(kit.ball(14,10),'#ffd166',[0,1.15,0],{s:.42});const m=P.mesh();m.castShadow=true;m.position.set(q.x,0,q.z);S.add(m);return m});
  const wreckG=wrecks.map(q=>{const H2=WL+WR+.15,Q=kit.Part();for(const s of[-1,1]){Q.add(kit.block(.42,H2+1.6,.42,.05),TH.w[1],[q.x,(H2-1.6)/2,q.z0+s*5.3]);Q.add(kit.block(.6,.14,.6,.05),TH.top,[q.x,H2+.35,q.z0+s*5.3])}Q.add(box(.36,.36,10.9),TH.w[0],[q.x,H2,q.z0]);const f=Q.mesh();f.castShadow=true;S.add(f);
    const P=kit.Part();P.add(cyl(.07,.07,WL-.6,8),'#1f2d3d',[0,-(WL-.6)/2,0]);P.add(kit.ball(24,16),'#39465a',[0,-WL,0],{s:WR});P.add(new THREE.TorusGeometry(WR*.99,.1,8,30),'#ff9f1c',[0,-WL,0],{r:[Math.PI/2,0,0]});P.add(cyl(.24,.34,.4,12),'#ffd166',[0,-WL+WR+.1,0]);const g=P.mesh();g.castShadow=true;g.position.set(q.x,H2,q.z0);S.add(g);return g});
  const SX=CX(map.s[1]+1),SZ=CZ(map.s[0]+1),PATH=D[map.s[0]+1][map.s[1]+1]*CS,SEC=clamp(Math.round(PATH*1.2/5)*5,60,80);
  const COLS=['#ff5a5f','#3a86ff','#ffb400','#2ec4b6','#9a63f5','#ff8fd0'];
  /* ---- pilotes: una pilota per a cadascú. Totes surten exactament del mateix punt (ho vol en Jan): tee vol dir que encara hi és, i no xoca amb ningú.
     lap: parelles que encara no s'han separat mai; així tampoc no xoquen en sortir juntes, però de seguida que se separen ja sí ---- */
  const lap=new Set(),pk=(i,k)=>Math.min(i,k)*9+Math.max(i,k),atTee=(b,i)=>{b.tee=true;for(let k=0;k<n;k++)if(k!==i)lap.add(pk(i,k))};
  const POW=22, /* velocitat del xut més fort */
    /* fins on arriba una pilota que surt a velocitat v, i a l'inrevés */
    reach=v=>(v-Math.log(1+.9*v)/.9)/.9,vFor=d=>{let a=0,b=POW;for(let i=0;i<18;i++){const m=(a+b)/2;if(reach(m)<d)a=m;else b=m}return b},pow=k=>2+(POW-2)*Math.pow(k,1.25);
  const ord=A.shuffle([...list]);
  const cs=ord.map((p,i)=>{const col=p.color||COLS[i%6],b={x:SX,z:SZ,tee:true,vx:0,vz:0,ox:0,oz:0,tt:0,y:0,via:null,wet:0};
    const tx=canvasTex(128,64,(g,w,h)=>{g.fillStyle=col;g.fillRect(0,0,w,h);g.fillStyle='#ffffff';g.fillRect(0,h*.42,w,h*.16);g.fillRect(w*.23,0,w*.06,h);g.fillRect(w*.73,0,w*.06,h)});
    b.m=new THREE.Mesh(new THREE.SphereGeometry(BR,24,16),new THREE.MeshStandardMaterial({map:tx,roughness:.35}));b.m.castShadow=true;S.add(b.m);b.sh=blob(.65);S.add(b.sh);
    b.tr=Array.from({length:10},()=>{const q=new THREE.Mesh(kit.ball(8,6),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:0,depthWrite:false}));q.userData.keep=1;q.visible=false;S.add(q);return{q,l:0}});
    b.rx=b.x;b.rz=b.z; /* últim lloc on ha reposat: hi torna si cau a l'aigua */
    /* la cara de cadascú, sempre de cara a la càmera i dreta; al voltant se'n veu la bola del seu color, que roda */
    const ft=canvasTex(128,128,g=>{g.fillStyle='#fff8e8';g.beginPath();g.arc(64,64,62,0,TAU);g.fill();g.fillStyle=col;g.font='400 76px "Titols"';g.textAlign='center';g.textBaseline='middle';g.fillText((p.name||'?')[0].toUpperCase(),64,70)}),chr=A.charOf(p);
    if(chr&&chr.round){const im=new Image();im.onload=()=>{const g=ft.image.getContext('2d');g.clearRect(0,0,128,128);g.save();g.beginPath();g.arc(64,64,62,0,TAU);g.clip();g.drawImage(im,0,0,128,128);g.restore();ft.needsUpdate=true};im.src=chr.round}
    b.f=new THREE.Sprite(new THREE.SpriteMaterial({map:ft,transparent:true,toneMapped:false}));b.f.scale.setScalar(BR*1.48);b.f.renderOrder=4;S.add(b.f);
    /* nom a sobre, només a la presentació i als primers segons */
    const nm=tag(p.name,{bg:col,col:'#fff',h:.5});nm.renderOrder=5;S.add(nm);
    /* fletxa a terra des de la pilota: més llarga i més vermella com més fort */
    const ar=new THREE.Group(),am=new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.62,toneMapped:false,depthWrite:false,side:THREE.DoubleSide}),sg=new THREE.PlaneGeometry(.34,1);sg.rotateX(-Math.PI/2);sg.translate(0,0,.5);const shaft=new THREE.Mesh(sg,am),hs=new THREE.Shape();hs.moveTo(-.55,0);hs.lineTo(0,.95);hs.lineTo(.55,0);hs.closePath();const hg=new THREE.ShapeGeometry(hs);hg.rotateX(Math.PI/2);const head=new THREE.Mesh(hg,am);ar.add(shaft,head);ar.renderOrder=shaft.renderOrder=head.renderOrder=2;ar.visible=false;S.add(ar);
    atTee(b,i);return{p,b,i,col,nm,ar,am,shaft,head,aim:null,q:null,qt:0,sw:9,done:false,place:0,time:0,sink:0,bt:rnd(.3,1.4)}}),of=new Map(cs.map(c=>[c.p,c]));
  /* ---- xocs ---- */
  const near=(px,pz,a,b,c,d)=>{const dx=c-a,dz=d-b,l=dx*dx+dz*dz||1e-6,u=clamp(((px-a)*dx+(pz-b)*dz)/l,0,1);return[a+dx*u,b+dz*u]};
  const solid=o=>{
    const hit=(cx,cz,rr,vx,vz,e)=>{let dx=o.x-cx,dz=o.z-cz,d=Math.hypot(dx,dz);if(d>=rr+BR)return;if(d<1e-4){dx=1;dz=0;d=1}const nx=dx/d,nz=dz/d;o.x=cx+nx*(rr+BR);o.z=cz+nz*(rr+BR);
      const u=(o.vx-vx)*nx+(o.vz-vz)*nz;if(u<0){o.vx-=nx*u*(1+e);o.vz-=nz*u*(1+e);if(-u>2.5)A.sfx('tick')}};
    BW.forEach(s=>{if(Math.abs(o.x-(s[0]+s[2])/2)>Math.abs(s[2]-s[0])/2+1.5||Math.abs(o.z-(s[1]+s[3])/2)>Math.abs(s[3]-s[1])/2+1.5)return;const[cx,cz]=near(o.x,o.z,s[0],s[1],s[2],s[3]);hit(cx,cz,.2,0,0,.65)});
    mills.forEach(m=>{if(!m.shut)return;const[cx,cz]=near(o.x,o.z,m.x-1.25,m.z+.55,m.x+1.25,m.z+.55);hit(cx,cz,.15,0,0,.6)});
    doors.forEach(q=>{const[cx,cz]=near(o.x,o.z,q.x-(q.h?q.L:0),q.z-(q.h?0:q.L),q.x+(q.h?q.L:0),q.z+(q.h?0:q.L));hit(cx,cz,.24,q.h?q.v:0,q.h?0:q.v,.5)});
    mows.forEach(m=>{const[cx,cz]=near(o.x,o.z,m.x,m.z-.75,m.x,m.z+.75);hit(cx,cz,.75,0,m.v,.4)});
    bars.forEach(q=>{const u=Math.cos(q.a)*q.L,v=Math.sin(q.a)*q.L,[cx,cz]=near(o.x,o.z,q.x-u,q.z-v,q.x+u,q.z+v);hit(cx,cz,.26,-q.w*(cz-q.z),q.w*(cx-q.x),.35);hit(q.x,q.z,1.2,0,0,.5)});
    wrecks.forEach(q=>{if(q.up<.7)hit(q.x,q.z,WR,0,q.v,.6)});
    gates.forEach(q=>{if(q.k>.55)return;const[cx,cz]=near(o.x,o.z,q.x1,q.z1,q.x2,q.z2);hit(cx,cz,.18,0,0,.5)})};
  /* camí lliure en línia recta (amb l'amplada w) per quadres que compleixen f */
  const clear=(ax,az,bx,bz,w,f)=>{const dx=bx-ax,dz=bz-az,l=Math.hypot(dx,dz)||1e-6,k=Math.ceil(l/.3);for(let i=0;i<=k;i++)for(const o of[-w,0,w]){const[r,c]=cellOf(ax+dx*i/k-dz/l*o,az+dz*i/k+dx/l*o);if(!f(r,c))return false}return true};
  /* sobre el pont tampoc: s'ha de passar d'una tirada */
  const wob=b=>!b.via&&!(b.wet>0)&&ch(...cellOf(b.x,b.z))==='~'&&onRaft(b.x,b.z);
  /* volant o a l'aigua no es pot xutar */
  const spd=c=>c.b.via||c.b.wet>0?99:Math.hypot(c.b.vx,c.b.vz),still=c=>spd(c)<.5&&!wob(c.b),/* metres fins al forat; volant o a l'aigua, els de l'últim lloc on ha reposat */
    lack=c=>{const f=c.b.via||c.b.wet>0||!near0(c.b.x,c.b.z),x=f?c.b.rx:c.b.x,z=f?c.b.rz:c.b.z;return Math.max(0,left(x,z)+Math.min(HO,Math.hypot(x-GX,z-GZ))-.1)};
  const shoot=(c,ux,uz,k)=>{const v=pow(k);c.b.vx=ux*v;c.b.vz=uz*v;c.sw=0;c.aim=c.q=null;A.sfx(k>.6?'cop':'hop');puff(c.b.x,.2,c.b.z,'#ffffff',4,2)};
  /* ---- marcador: metres que falten ---- */
  if(of3>1)st.add(`<div class="pill" style="left:16px;top:16px;padding:6px 20px;font-size:26px;background:#ffd166">Ronda ${num} de ${of3}</div>`);
  st.add(`<div class="scb" style="left:50%;transform:translateX(-50%);display:flex;gap:10px;zoom:${Math.min(1,(innerWidth-430)/(cs.length*168))}">${cs.map((c,i)=>`<div class="pill" style="border-color:${c.col};border-width:4px;font-size:26px">${A.headHTML(c.p,46)}<span id="gs${i}" style="min-width:74px;text-align:center"></span></div>`).join('')}</div>`);
  const hud=()=>cs.forEach((c,i)=>{const e=$('#gs'+i);if(e)e.textContent=c.done?c.place+'r ⛳'.replace('r',['','r','n','r','t','è','è'][c.place]||'è'):Math.ceil(lack(c))+' m'});
  const fm={},fx=[],bg=kit.ball(8,6),puff=(x,y,z,c,k,v)=>{for(let i=0;i<k;i++){const m=new THREE.Mesh(bg,fm[c]||(fm[c]=new THREE.MeshBasicMaterial({color:c})));m.userData.keep=1;m.position.set(x,y,z);m.scale.setScalar(rnd(.07,.18));S.add(m);const u=v||3;fx.push({m,v:new THREE.Vector3(rnd(-u,u),rnd(2,7),rnd(-u,u)),l:rnd(.5,1)})}};
  let run=false,fi=false/* s'ha acabat el temps: només roden les que ja anaven */,tt=0,rt=0,placed=0,ht=0,cheer=0,end=SEC,intro=1,offG=null;
  const goal=c=>{c.done=true;c.place=++placed;c.time=rt;c.sink=.35;c.aim=c.q=null;cheer=3;A.sfx(placed===1?'fanfare':'good');puff(GX,.6,GZ,c.col,12,5);
    A.mg(c.p,{g:'buzz'});A.mg(c.p,{g:'msg',msg:'Al forat! Mira la tele'});hud();
    /* quan arriba el primer, als altres els queden 40 segons, encara que passi del temps del camp (Jan volia més temps) */
    if(offG)offG();const more=placed===1&&n>2&&!fi;if(more)end=rt+40;const o=title(st,`<small>${A.esc(c.p.name)}, al forat!${more?' Queden '+Math.ceil(end-rt)+' segons':''}</small>`);$('#s3 .ttl3:last-of-type').style.top='14%';offG=o;setTimeout(o,1900)};
  /* ---- bots: miren fins on poden xutar recte pel camí, amb una mica d'error ---- */
  const way=(b,x,z)=>clear(b.x,b.z,x,z,BR*.95,dry);
  const think=(c,dt)=>{if(c.done||c.q||!still(c)&&!(c.sw>6&&!c.b.via&&!(c.b.wet>0)))return;if((c.bt-=dt)>0)return;
    if(!c.aim){const b=c.b;let q=near0(b.x,b.z),t=null,far=0;c.raft=null;for(let i=0;q&&i<60;i++){const x=CX(q[1]),z=CZ(q[0]);if(way(b,x,z)){t=[x,z];far=0}const v=viaAt(...q);if(v){if(t&&t[0]===x&&t[1]===z){far=9;if(v.at)c.raft=v}break}const nx=down(q[0],q[1]);if(!nx)break;q=nx}
      /* al pont, primer es posen rectes davant i després creuen */
      if(c.raft){const x=t[0],o=b.z-c.raft.z0;if(Math.abs(o)<1.4){t=[Math.max(x,b.x+1),b.z];far=11}else{const z=c.raft.z0+Math.sign(o)*rnd(0,1);c.raft=null;far=0;if(way(b,x-3.5,z))t=[x-3.5,z]}}
      if(way(b,GX,GZ)){t=[GX,GZ];far=0;c.raft=null}let dx,dz;if(t&&Math.hypot(t[0]-b.x,t[1]-b.z)>.6){dx=t[0]-b.x;dz=t[1]-b.z}else{const d=aim(b.x,b.z);dx=d[0]*4;dz=d[1]*4}
      const l=Math.hypot(dx,dz)||1,w=Math.atan2(dx,dz)+(Math.random()+Math.random()-1)*(c.raft?.08:.17),k=clamp(Math.pow(Math.max(0,vFor(l+.8+far)*rnd(.88,1.12)-2)/(POW-2),.8),.05,1);c.aim=[Math.sin(w),Math.cos(w),k,0];c.bt=rnd(.6,1.1);return}
    c.q=c.aim;c.qt=0;c.bt=rnd(.5,1.5)};
  const step=dt=>{tt+=dt;if(run)rt+=dt;/* una aspa tapa el túnel mentre és a menys de 15 graus de baix de tot */
    mills.forEach((m,i)=>{m.a+=m.w*dt;const q=TAU/4,k=((m.a%q)+q)%q;m.shut=Math.min(k,q-k)<.27;millG[i].rotation.z=m.a});
    gates.forEach((q,i)=>{const t=(tt+q.ph)%6,k=t<2.4?0:t<3?(t-2.4)/.6:t<5.4?1:1-(t-5.4)/.6; /* tancada 2,4 s de cada 6 */q.k=k;gateG[i].position.y=.3+ease(k)*2.6});
    doors.forEach((q,i)=>{const a=tt*q.w+q.ph,d=Math.sin(a)*q.A;q.v=Math.cos(a)*q.A*q.w;q.x=q.x0+(q.h?d:0);q.z=q.z0+(q.h?0:d);doorG[i].position.set(q.x,0,q.z)});
    bars.forEach((q,i)=>{q.a+=q.w*dt;barG[i].rotation.y=-q.a});
    wrecks.forEach((q,i)=>{const a=tt*q.w+q.ph,d=Math.sin(a)*q.A;q.v=Math.cos(a)*q.A*q.w;q.z=q.z0+d;q.up=WL-Math.sqrt(WL*WL-d*d);wreckG[i].rotation.x=-Math.asin(d/WL)});
    rafts.forEach((f,i)=>{f.z=f.at(tt);f.v=f.va(tt);raftG[i].position.z=f.z});
    mows.forEach((m,i)=>{m.o=(m.o+Math.abs(m.v)*dt)%m.l;m.z=m.s>0?m.a+m.o:m.a+m.l-m.o;mowG[i].position.z=m.z});
    cs.forEach(c=>{c.sw+=dt;c.sink=Math.max(0,c.sink-dt);if(!run)return;if(c.p.bot&&!fi)think(c,dt);
      /* si has deixat anar el dit amb la pilota encara en marxa, el xut surt quan s'atura (o al cap de 3 s, si un molí la va empenyent) */
      if(c.q&&!c.done){c.qt+=dt;if(c.raft&&c.qt<9&&Math.abs(c.raft.at(tt+.8)-c.raft.z0)>1)return;if(still(c)||c.qt>3&&!c.b.via&&!(c.b.wet>0)&&!wob(c.b))shoot(c,...c.q)}
      const b=c.b;
      if(b.via){const v=b.via;b.vt+=dt/v.T;const k=Math.min(1,b.vt),p=v.cv.getPoint(k);b.x=p.x+v.uz*b.off;b.z=p.z-v.ux*b.off;b.y=Math.max(0,p.y-1.1*(1-k));
        if(k>=1){b.via=null;b.y=0;b.ox=b.x;b.oz=b.z;b.vx=v.ux*7;b.vz=v.uz*7;A.sfx('fall');puff(b.x,.3,b.z,v.col,10,4)}}
      else if(b.wet>0){b.wet-=dt;if(b.wet<=0){b.x=b.ox=b.rx;b.z=b.oz=b.rz;b.y=3;b.wet=0;b.drop=1;b.vx=b.vz=0;if(Math.hypot(b.x-SX,b.z-SZ)<.05)atTee(b,c.i)}}
      else{if(b.y>0)b.y=Math.max(0,b.y-dt*9);if(!c.done&&spd(c)<.3&&dry(...cellOf(b.x,b.z))){b.rx=b.x;b.rz=b.z}}});
    const act=cs.filter(c=>!c.done),N=Math.max(2,Math.ceil(dt/.007)),h=dt/N;
    for(let ss=0;ss<N;ss++){
      act.forEach(c=>{const b=c.b;if(c.done||b.via||b.wet>0)return;b.ox=b.x;b.oz=b.z;const f0=wob(b);
        /* si s'hi queda, el pont se l'endú fins que canvia de sentit: llavors la pilota segueix recte i cau */
        if(!f0)b.dir=b.slip=0;else{const s=Math.sign(f0.v);if(Math.hypot(b.vx,b.vz)<2.5&&!b.slip){if(b.dir&&s&&s!==b.dir)b.slip=b.dir;b.dir=s||b.dir}if(b.slip)b.vz+=b.slip*13*h}
        b.x+=b.vx*h;b.z+=(b.vz+(f0&&!b.slip?f0.v:0))*h;
        const sp=Math.hypot(b.vx,b.vz),f=sp>0?Math.max(0,sp-(1+sp*.9)*h)/sp:0;b.vx*=f;b.vz*=f});
      for(let i=0;i<act.length;i++)for(let k=0;k<i;k++){const a=act[i].b,b=act[k].b;if(act[i].done||act[k].done||a.via||b.via||a.wet>0||b.wet>0)continue;const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz)||.01;if(d>=BR*2){if(!a.tee&&!b.tee)lap.delete(pk(act[i].i,act[k].i))}else if(!a.tee&&!b.tee&&!lap.has(pk(act[i].i,act[k].i))){const m=(BR*2-d)/2,nx=dx/d,nz=dz/d;a.x-=nx*m;a.z-=nz*m;b.x+=nx*m;b.z+=nz*m;const u=(b.vx-a.vx)*nx+(b.vz-a.vz)*nz;if(u<0){if(u<-2)A.sfx('tick');a.vx+=nx*u*.95;a.vz+=nz*u*.95;b.vx-=nx*u*.95;b.vz-=nz*u*.95}}}
      act.forEach(c=>{const b=c.b;if(c.done||b.via||b.wet>0)return;if(b.tee&&Math.hypot(b.x-SX,b.z-SZ)>BR*2)b.tee=false;solid(b);
        /* cap pilota surt mai del recorregut: si passa, torna on era */
        if(!bp(...cellOf(b.x,b.z))){b.x=b.ox;b.z=b.oz;b.vx*=-.4;b.vz*=-.4}
        /* el pendent fa rodar la pilota cap al forat; si va massa ràpida, hi passa per sobre */
        if(!run)return;if(ch(...cellOf(b.x,b.z))==='~'&&!onRaft(b.x,b.z)){b.wet=1;b.vx=b.vz=0;b.dir=b.slip=0;c.q=null;A.sfx('splash');for(const k of['#ffffff',TH.wat])puff(b.x,.1,b.z,k,9,3);return}
        for(const v of vias){const dx=v.x-b.x,dz=v.z-b.z;
          if(Math.abs(dx*v.ux+dz*v.uz)<.9&&Math.abs(dx*v.uz-dz*v.ux)<1.15&&b.vx*v.ux+b.vz*v.uz>5){b.via=v;b.vt=0;b.off=clamp((b.x-v.x)*v.uz-(b.z-v.z)*v.ux,-1,1);b.vx=b.vz=0;c.aim=null;A.sfx('whoosh');return}}
        const dx=GX-b.x,dz=GZ-b.z,d=Math.hypot(dx,dz),sp=Math.hypot(b.vx,b.vz);if(d<HO&&sp<11)goal(c);else if(d<RS){const a=3+5*(RS-d)/(RS-HO);b.vx+=dx/d*a*h;b.vz+=dz/d*a*h}})}
    for(let i=fx.length-1;i>=0;i--){const f=fx[i];f.l-=dt;f.m.position.addScaledVector(f.v,dt);f.v.y-=12*dt;if(f.l<=0){S.remove(f.m);fx.splice(i,1)}}
    cheer=Math.max(0,cheer-dt);if((ht+=dt)>.2){ht=0;hud()}};
  const q=new THREE.Quaternion(),ax=new THREE.Vector3();
  const draw=dt=>{/* càmera inclinada: la distància justa perquè hi càpiguen les quatre cantonades del camp sota el marcador */
    if(st.asp!==C.aspect){st.asp=C.aspect;const v=new THREE.Vector3();for(let d=26;d<140;d*=1.02){st.D=d;C.position.set(MX,d*.76,MZ+d*.65);C.lookAt(MX,0,MZ-.8);C.updateMatrixWorld();if([[-1,-1],[1,-1],[-1,1],[1,1]].every(([a,b])=>{v.set(MX+a*(MW/2+.5),b<0?1.6:-1,MZ+b*(MH/2+.5)).project(C);return Math.abs(v.x)<.96&&v.y<.8&&v.y>-.9}))break}}
    const D2=st.D;
    /* presentació: el forat, després les boles de prop amb els noms, i al final tot el camp */
    const e1=ease(clamp((intro-.12)/.2,0,1)),e2=ease(clamp((intro-.74)/.26,0,1)),mx=(a,b,c)=>lerp(lerp(a,b,e1),c,e2);
    C.position.set(mx(GX,SX,MX),mx(8,8,D2*.76),mx(GZ+11,SZ+7,MZ+D2*.65));C.lookAt(mx(GX,SX,MX),0,mx(GZ,SZ-.6,MZ-.8));
    /* les que esperen a la sortida són al mateix lloc: se'n veu una i es van tornant */
    const tq=cs.filter(c=>c.b.tee&&!c.done&&Math.hypot(c.b.vx,c.b.vz)<.05),top=tq[Math.floor(tt/.7)%(tq.length||1)];
    cs.forEach(c=>{const b=c.b,A3=c.aim||c.q,ti=tq.indexOf(c);
      if(c.ar.visible=run&&!!A3&&!c.done){const k=A3[2],L=.8+reach(pow(k))*.38;c.ar.position.set(b.x,.07,b.z);c.ar.rotation.y=Math.atan2(A3[0],A3[1]);c.shaft.position.z=BR+.1;c.shaft.scale.set(1+k*.5,1,L);c.head.position.z=BR+.1+L;c.am.opacity=c.q&&c.p.bot!==true?.35:.62}
      const sp=Math.hypot(b.vx,b.vz);if(sp>.01){ax.set(b.vz/sp,0,-b.vx/sp);q.setFromAxisAngle(ax,sp*dt/BR);b.m.quaternion.premultiply(q)}
      if(c.done){const k=c.sink/.35;b.m.visible=k>0;b.sh.visible=false;b.x+=(GX-b.x)*Math.min(1,dt*16);b.z+=(GZ-b.z)*Math.min(1,dt*16);b.m.position.set(b.x,BR-DP-(1-k)*(1-k)*1.3,b.z)}else{const w=b.wet>0,dp=b.via?0:dip(Math.hypot(b.x-GX,b.z-GZ));b.m.visible=!w||b.wet>.75;b.sh.visible=!w;b.m.position.set(b.x,BR+b.y-dp-(w?(1-b.wet)*6:0),b.z);b.sh.position.set(b.x,.06-dp,b.z)}
      if(ti>=0&&c!==top)b.m.visible=b.sh.visible=false;
      b.f.visible=b.m.visible;b.f.position.copy(C.position).sub(b.m.position).setLength(BR*1.3).add(b.m.position);
      /* el nom, més gros quan la càmera és lluny */
      const no=clamp(4-rt,0,1);c.nm.visible=no>0&&!c.done&&e1>.5;if(c.nm.visible){const s=1+e2*1.1;c.nm.material.opacity=no;if(!c.ns)c.ns=c.nm.scale.clone();c.nm.scale.copy(c.ns).multiplyScalar(s);const tw=tq.length>3&&ti>=0,k=Math.max(0,ti);c.nm.position.set(b.x+(tw?(k%2?1.25:-1.25)*s:0),b.y+BR*2+(.35+(tw?k>>1:k)*.8)*s,b.z)}
      /* estela del color de la pilota quan va ràpida */
      b.tt-=dt;if((sp>3.5||b.via)&&b.tt<=0&&!c.done){b.tt=.035;const t=b.tr.find(o=>o.l<=0);if(t){t.l=.35;t.q.visible=true;t.q.position.set(b.x,BR+b.y,b.z)}}
      b.tr.forEach(t=>{if(t.l<=0)return;t.l-=dt;const k=Math.max(0,t.l/.35);t.q.material.opacity=k*.55;t.q.scale.setScalar(BR*.9*k+.02);if(t.l<=0)t.q.visible=false})});
    flag.rotation.y=Math.sin(tt*2.2)*.25+(cheer>0?Math.sin(tt*14)*.3:0);
    if(st.wtx){st.wtx[0].offset.set(tt*.05,tt*.035);st.wtx[1].offset.set(tt*.02,-tt*.012)}
    st.render()};
  const tick=dt=>{step(dt);draw(dt)},clk=clock(st);hud();
  /* el mòbil envia cap on anirà el xut i amb quina força (llargada de 0 a 1): 'aim' mentre s'estira i 'putt' en deixar anar */
  A.listen((p,d)=>{const c=of.get(p);if(!c||c.done||!run||fi||(d.a!=='aim'&&d.a!=='putt'))return;const v=Array.isArray(d.v)?d.v:[0,0],x=+v[0]||0,z=+v[1]||0,l=Math.hypot(x,z);
    if(l<.05){c.aim=null;return}const s=[x/l,z/l,Math.min(1,l)];if(d.a==='aim'){c.aim=s;c.q=null}else{c.aim=null;c.q=s;c.qt=0}});
  A.mgAll(list,{g:'msg',msg:'Mira la tele i busca la teva bola'});
  {const off=title(st,`${of3>1?`<small>Ronda ${num} de ${of3}</small>`:''}${A.esc(map.n)}${map.t?`<small>${A.esc(map.t)}</small>`:''}`);$('#s3 .ttl3:last-of-type').style.top=map.t?'74%':'80%';A.sfx('ready');await play(5400,(dt,el)=>{intro=clamp(el/5200,0,1);tick(dt)});intro=1;off()}
  cs.forEach(c=>A.mg(c.p,{g:'putt',c:c.col}));await count(st,tick);
  const falten=()=>cs.filter(c=>!c.done).length>(n>1?1:0);run=true;await play((SEC+40)*1000,dt=>{tick(dt);clk(end-rt);return rt<end&&falten()});
  /* les boles que ja roden quan s'acaba el temps acaben el seu camí (3 s com a molt), però ja no es pot xutar */
  if(falten()){fi=true;cs.forEach(c=>{c.aim=c.q=null;if(!c.done)A.mg(c.p,{g:'msg',msg:'Temps! Mira la tele'})});await play(3000,dt=>{tick(dt);clk(0);return falten()&&cs.some(c=>!c.done&&!(c.b.wet>0)&&(c.b.via||spd(c)>.3))})}run=false;
  A.stop();cs.forEach(c=>c.aim=c.q=null);hud();
  /* classificació: primer els que l'han ficada (per ordre), després qui és més a prop del forat pel camí */
  const rk=[...cs].sort((a,b)=>(a.done?a.place:99)-(b.done?b.place:99)||lack(a)-lack(b)),w=rk[0];
  cheer=3;rk.forEach((c,i)=>A.mg(c.p,{g:'msg',msg:i?'Mira la tele':of3>1?'Has guanyat la ronda!':'Has guanyat!'}));
  A.sfx('good');{const off=title(st,`<small>${A.esc(w.p.name)} guanya ${of3>1?'la ronda':''}!</small>`);$('#s3 .ttl3:last-of-type').style.top='14%';await play(2600,tick);off()}
  return{st,tick,rk}}

/* =============== EL TREN =============== */
/* tres trens: el del mig és el de sempre, i el difícil porta els mateixos passatgers però va més de pressa i amb més canvis. n: passatgers; v: velocitat; m: vagons on algú canvia de finestra; bot: de quants s'equivoquen els bots */
const TRENS=[{t:'Fàcil',n:[9,13],v:12.5,m:0,bot:[0,0,0,0,1,-1]},{t:'Mitjà',n:[15,21],v:15.5,m:5,bot:[0,0,0,1,-1,2,-2]},{t:'Difícil',n:[15,21],v:20,m:9,bot:[0,0,1,-1,2,-2,3,-3]}],MAXERR=10; /* no respondre, o equivocar-se de més, compta 10 */
async function tren(list){
  const THREE=T(),n=list.length,st=stage({shadow:26,fog:[55,170],sky:'#a9def7',fov:38,sun:[-10,24,22]}),{S,C}=st,kit=K(),WL=6.9,SL=ramp('#dcc7a2','#efdfc0'),BL=ramp('#8b7d69','#b3a58e','#cfc4b0'),PB=kit.ball(5,4),TV=ramp('#5f3b20','#8a5a34');
  {const P=kit.Part();lawn(S,300,140,0,-.3,-40);P.add(box(300,.3,3.4),'#b9a68c',[0,-.2,0]);for(let i=0;i<90;i++)P.add(box(.4,.14,2.6),at(TV,.5+.5*Math.sin(i*5.3)),[-54+i*1.2,.02,0]);for(const s of[-.8,.8])P.add(box(300,.16,.14),'#c6ced8',[0,.15,s]);
    P.add(box(300,.84,4.9),'#b9a583',[0,0,6.2]);for(let i=0;i<46;i++)for(let k=0;k<3;k++)P.add(box(1.56,.12,1.42),at(SL,.5+.5*Math.sin(i*2.3+k*4.1)),[-36+i*1.6+(k%2)*.8,.4,4.95+k*1.46]);for(let i=0;i<420;i++)P.add(PB,at(BL,Math.random()),[rnd(-36,36),-.04,rnd(-1.85,1.85)],{s:[rnd(.1,.2),rnd(.07,.13),rnd(.1,.19)],r:[0,rnd(0,3),0]});P.add(box(300,.12,.5),'#ffd166',[0,.47,4]);for(let i=0;i<40;i++)(i%3?tree:pine)(P,rnd(-60,60),-.2,-rnd(7,30),rnd(1,2),i);for(let i=0;i<12;i++)P.add(kit.ball(22,12),hillC(i),[-70+i*13,-4,-48],{s:[14,rnd(9,17),9]});
    for(let i=0;i<26;i++){P.add(box(.16,1.2,.16),'#fff3d8',[-38+i*3,.4,-3.4]);P.add(box(3,.14,.1),'#fff3d8',[-36.5+i*3,.75,-3.4])}for(const s of[-1,1]){P.add(cyl(.12,.16,5.4,10),'#39434f',[s*10.5,2.7,4.6]);P.add(kit.ball(14,10),'#fff2b8',[s*10.5,5.5,4.6],{s:.42})}S.add(P.mesh());for(let i=0;i<8;i++)cloud(S,-50+i*14,14+(i%3)*4,-40,2+i%3*.7)}
  /* u=0: enganxats a les finestres (passa el tren); u=1: de lluny (recompte amb els números) */
  const view=u=>{C.position.set(0,lerp(3.2,4.4,u),lerp(8,15.2,u));C.lookAt(0,lerp(2.85,3.1,u),0)};view(0);
  const COL=['#ff5a5f','#3a86ff','#ffb400','#2ec4b6','#9a63f5','#ff8fd0'],FC=Persona.FACES.filter(f=>f.id!=='foto'),LK=Object.keys(Persona.WEAR);
  const loco=()=>{const P=kit.Part();P.add(kit.tube([[-1.6,1.9,0,1.02],[0,1.9,0,1.05],[2.1,1.9,0,1.02]],{seg:28}),x=>Math.abs(x-.4)<.12||Math.abs(x-1.5)<.12?'#ffd166':'#e8484f');P.add(cyl(1.08,1.08,.25,28),'#ffd166',[2.2,1.9,0],{r:[0,0,Math.PI/2]});P.add(box(2,3,2.3),'#e8484f',[-2.4,2.2,0]);P.add(box(2.5,.25,2.8),'#1f2d3d',[-2.4,3.85,0]);P.add(box(1.1,1,2.36),'#bfe9fb',[-2.4,2.9,0]);P.add(box(6,.5,2),'#39434f',[-.5,.75,0]);P.add(cyl(.3,.22,1.1,14),'#39434f',[1.4,3.3,0]);P.add(cyl(.46,.3,.35,14),'#ffd166',[1.4,3.95,0]);P.add(kit.ball(14,10),'#ffd166',[.1,3,0],{s:.42});P.add(kit.ball(12,10),'#fff2b8',[2.45,2.6,0],{s:.3});P.add(cone(1,1.2,4),'#39434f',[2.7,.5,0],{r:[0,Math.PI/4,-Math.PI/2],s:[.7,1,1]});for(const s of[-1,1])for(const x of[-2.2,-.6,1])P.add(cyl(.62,.62,.2,22),'#ffd166',[x,.72,s*1.05],{r:[Math.PI/2,0,0]});return P.mesh()};
  /* vagó cobert: només es veuen per les tres finestres */
  const wagon=c=>{const P=kit.Part(),d=kit.tone(c,-.15);P.add(box(6.4,.3,2.9),'#39434f',[0,.85,0]);P.add(box(6.4,3.3,.14),'#ffe9c4',[0,2.6,-1.4]);P.add(box(6.4,1.1,.16),c,[0,1.5,1.35]);P.add(box(6.4,.42,.16),c,[0,4.1,1.35]);for(const x of[-3.07,-1.05,1.05,3.07])P.add(box(.26,2,.16),c,[x,3,1.35]);for(const s of[-1,1])P.add(box(.16,3.4,2.8),d,[s*3.13,2.6,0]);
    P.add(box(6.5,.12,.3),'#fff3d8',[0,2.05,1.4]);P.add(box(6.5,.12,.22),'#fff3d8',[0,3.9,1.4]);P.add(box(6.7,.22,3.2),'#fff3d8',[0,4.4,0]);P.add(box(6.3,.2,2.2),d,[0,4.6,0]);for(const s of[-1,1])for(const x of[-2.1,2.1])P.add(cyl(.45,.45,.18,20),'#ffd166',[x,.55,s*1.2],{r:[Math.PI/2,0,0]});P.add(box(.7,.14,.2),'#39434f',[3.45,.85,0]);return P.mesh()};
  const err=new Map(list.map(p=>[p,0])),some=new Set(),RS=MG3D.q<1?TRENS.slice(0,1):TRENS,errs=e=>e+(e===1?' error':' errors');let off=null,nr=0; /* err: de quantes persones s'equivoca cadascú, sumant els trens */
  /* un personatge per fotograma: fer-los tots de cop aturava la imatge mig segon */
  const build=async tot=>{const g=new THREE.Group();g.add(loco());const ps=[];let x=-3.4-WL/2,w=0;while(ps.length<tot){const c=Math.min(tot-ps.length,int(1,3)),m=wagon(COL[w++%6]),sl=A.shuffle([-1,0,1]),car=[];m.position.x=x;g.add(m);for(let j=0;j<c;j++){const a=actor(g,{face:pick(FC).id,look:pick(LK),color:pick(COL)},{bare:1});a.g.scale.setScalar(1.1);a.cx=x;a.sl=sl[j];a.car=car;car.push(a);a.g.position.set(x+a.sl*2.1,1,.35);a.g.rotation.y=rnd(-.3,.3);a.pose(pick(['','win','']));ps.push(a);if(st.ok===undefined){S.add(g);st.warm();S.remove(g)}await play(60,()=>{st.render();return false})}x-=WL}g.len=-x;S.add(g);return{g,ps}};
  for(const R of RS){
    nr++;off=title(st,`<small>${RS.length>1?`Tren ${nr} de ${RS.length} · ${R.t}<br>`:''}<span class="rt">Compta els passatgers!</span></small>`);view(0);await play(60,()=>{});
    const right=int(...R.n),V=R.v,{g,ps}=await build(right),ans=new Map(),sent=new Set(),X=13;
    /* tot el tren es carrega mentre es llegeix el títol, fora de pantalla i un passatger per fotograma: si no, la imatge es quedava gelada quan apareixia */
    let up=0;g.position.x=-X-6;ps.forEach(a=>a.g.visible=false);g.children.forEach(m=>{if(m.isMesh)m.frustumCulled=false});
    A.mgAll(list,{g:'msg',msg:'Compta els passatgers del tren!'});await play(9000,(dt,el)=>{if(st.ok&&up<ps.length)ps[up++].g.visible=true;st.render();return up<ps.length||el<2700});off();off=null;
    g.children.forEach(m=>{if(m.isMesh)m.frustumCulled=true});
    /* només es mouen i es dibuixen els passatgers que es veuen */
    const crowd=dt=>{const w=Math.tan(C.fov*Math.PI/360)*C.position.z*C.aspect+3;ps.forEach(a=>{if(!(a.g.visible=Math.abs(a.g.position.x+g.position.x)<w))return;a.ph+=dt;a.m.anim(a.ph,a.mv?.8:0)})};
    const dist=X*2+g.len+4,tp=dist/V*1000;
    /* per liar: en alguns vagons, just quan són davant teu, un passatger passa a la finestra del costat per darrere del que hi hagi */
    const cars=A.shuffle([...new Set(ps.map(a=>a.car))]).sort((a,b)=>(b.length>1)-(a.length>1)).slice(0,R.m).map(c=>({c,x:rnd(-4.8,-3.2)-Math.max(0,V-15.5)*.3})),go=(a,to,back)=>{a.mv={x0:a.sl*2.1,x1:to*2.1,k:0,back};a.sl=to},mix=dt=>{cars.forEach(q=>{if(q.ok||q.c[0].cx+g.position.x<q.x)return;q.ok=1;
        const op=q.c.flatMap(a=>[-1,1].map(d=>({a,to:a.sl+d,o:q.c.find(b=>b.sl===a.sl+d)}))).filter(m=>Math.abs(m.to)<2),m=pick(op.some(m=>m.o)?op.filter(m=>m.o):op);if(m.o)go(m.o,m.a.sl,false);go(m.a,m.to,true)});
      ps.forEach(a=>{const m=a.mv;if(!m)return;m.k=Math.min(1,m.k+dt/.6);const u=m.k*m.k*(3-2*m.k);a.g.position.x=a.cx+lerp(m.x0,m.x1,u);a.g.position.z=.35-(m.back?1.1:0)*Math.sin(Math.PI*u);a.g.rotation.y=Math.sign(m.x1-m.x0)*.8*Math.sin(Math.PI*u);if(m.k===1)a.mv=null})};A.sfx('rumble');const sm=[];let ls=0;
    const steam=dt=>{ls-=dt;if(ls<0){ls=.09;const c=new THREE.Mesh(cloud.b,cloud.m);c.userData.keep=1;c.position.set(g.position.x+1.4,4.3,0);c.scale.setScalar(.3);S.add(c);sm.push({c,l:1})}for(let i=sm.length-1;i>=0;i--){const s=sm[i];s.l-=dt;s.c.position.y+=dt*2;s.c.scale.addScalar(dt*.9);if(s.l<0){S.remove(s.c);sm.splice(i,1)}}};
    await play(tp,(dt,el)=>{g.position.x=-X+dist*el/tp;g.position.y=Math.abs(Math.sin(el/70))*.04;crowd(dt);mix(dt);steam(dt);st.render()});g.visible=false;sm.forEach(s=>S.remove(s.c));
    off=title(st,`<small><span class="rt">Quants passatgers hi havia?</span></small>`);
    /* val l'últim número posat, encara que no s'hagi enviat, i es pot corregir fins al final. k: número de la ronda; un missatge endarrerit d'un altre tren no compta */
    const k0=int(1,1e9);list.forEach(p=>A.mg(p,{g:'count',title:'Quants passatgers?',secs:12,k:k0}));A.listen((p,d)=>{if(!err.has(p)||!Array.isArray(d.v)||d.v[1]!==k0)return;const v=d.v[0];
      if(d.a==='nprev'){sent.delete(p);if(Number.isFinite(v))ans.set(p,clamp(Math.round(v),0,99));else ans.delete(p)}
      if(d.a==='number'&&Number.isFinite(v)){ans.set(p,clamp(Math.round(v),0,99));if(!sent.has(p)){sent.add(p);A.sfx('ready')}}});
    list.filter(p=>p.bot).forEach(p=>setTimeout(()=>{ans.set(p,Math.max(0,right+pick(R.bot)));sent.add(p)},rnd(1200,4500)));const clk=clock(st);await play(12000,(dt,el)=>{clk(12-el/1000);st.render();return sent.size<n});await play(350,()=>st.render());A.stop();off();off=null;clk.fora();
    list.forEach(p=>A.mg(p,{g:'msg',msg:'Mira la tele: ara els comptem!'}));
    /* recompte: el tren torna a poc a poc i cada passatger rep el seu número */
    g.visible=true;g.position.y=0;let k=0;ps.forEach(a=>{a.mv=null;a.g.position.set(a.cx+a.sl*2.1,1,.35);a.g.rotation.y=0});ps.sort((a,b)=>b.g.position.x-a.g.position.x);const cnt=st.add('<div class="ttl3" style="top:14%">0</div>'),ms=2000+ps.length*150;const x1=g.len-6;
    await play(ms,(dt,el)=>{const u=Math.min(1,el/(ms-500));g.position.x=lerp(2,x1,u);view(Math.min(1,el/500));crowd(dt);const w=ps[k];if(w&&w.g.position.x+g.position.x>-2){k++;{w.pose('win');const c=k,t=tag(String(c),{bg:'#ffd166',h:.8});t.position.set(0,4.4,0);w.g.add(t);cnt.textContent=c;A.sfx('hop')}}st.render()});cnt.textContent=right;
    const E=new Map(list.map(p=>[p,ans.has(p)?Math.min(MAXERR,Math.abs(ans.get(p)-right)):MAXERR]));
    list.forEach(p=>{if(ans.has(p))some.add(p);err.set(p,err.get(p)+E.get(p));A.mg(p,{g:'msg',msg:(ans.has(p)?E.get(p)?`Has dit ${ans.get(p)} i n'hi havia ${right}`:`Exacte! N'hi havia ${right}`:`No has respost. N'hi havia ${right}`)+(nr>1?` · portes ${errs(err.get(p))}`:'')})});A.sfx('good');
    /* de cadascú: què ha dit, de quants s'ha equivocat en aquest tren i quants errors porta */
    const pan=st.add(`<div style="position:absolute;left:0;right:0;bottom:24px;display:flex;gap:12px;justify-content:center;flex-wrap:wrap;zoom:${Math.max(1,Math.min(innerWidth/1440,innerWidth*.94/(list.length*205)))}">${list.map(p=>{const a=ans.get(p),e=E.get(p);return `<div class="pill" style="position:static;background:${a===right?'#6fd34e':'#fff8e8'}">${A.headHTML(p,44)}<span style="display:grid;line-height:1.1;text-align:left"><span style="font-size:28px">${a==null?'—':a}<small style="font-size:20px;color:${e?'#d9303e':'#1f2d3d'}"> ${e?'+'+errs(e):'exacte!'}</small></span>${nr>1?`<small style="font-size:19px;opacity:.8">total: ${errs(err.get(p))}</small>`:''}</span></div>`}).join('')}</div>`);
    await play(3400,dt=>{crowd(dt);st.render()});pan.remove();cnt.remove();g.traverse(o=>{if(o.isMesh&&!o.userData.keep)o.geometry.dispose()});S.remove(g)}
  const ord=[...list].sort((a,b)=>err.get(a)-err.get(b));ord.forEach(p=>{p.mgLabel='±'+err.get(p);p.mgRes=some.has(p)?errs(err.get(p)):'—'});await results(st,onlyOrder(ord),3400,()=>st.render());return ord}

/* =============== EL PLATÓ: els concursos, amb els ninots de debò darrere de faristols ===============
   Va per sota de l'HTML dels jocs (pregunta, mapa, dibuix…): foot() de minigames.js li diu com està cadascú. */
let P3=null;
/* peces comunes: confeti i fum, i el gest de prémer el botó (0..0,5 s) */
const PARTY=['#ff5a5f','#ffd166','#2ec4b6','#3a86ff','#ff8fd0','#ffffff'];
let MOS=null;function mostres(){if(MOS)return MOS;const THREE=T();MOS=new THREE.Group();cloud(MOS,0,0,0,1);MOS.add(new THREE.Mesh(cloud.b,new THREE.MeshBasicMaterial()),new THREE.Mesh(cloud.b,cloud.m),tag('0'));return MOS}
function sparks(S){const THREE=T(),b=K().ball(8,6),ms={},L=[];
  return{burst(x,y,z,n,cols,v){for(let i=0;i<n;i++){const c=pick(cols||PARTY),m=new THREE.Mesh(b,ms[c]||(ms[c]=new THREE.MeshBasicMaterial({color:c})));m.position.set(x,y,z);const s=rnd(.07,.17)*(v||1);m.scale.set(s,s*.5,s);S.add(m);L.push({m,x:rnd(-4,4)*(v||1),y:rnd(3,9),z:rnd(-2,4),l:rnd(.7,1.3)})}},
    step(dt){for(let i=L.length-1;i>=0;i--){const f=L[i];f.l-=dt;f.y-=13*dt;f.m.position.x+=f.x*dt;f.m.position.y+=f.y*dt;f.m.position.z+=f.z*dt;f.m.rotation.x+=dt*9;if(f.l<=0){S.remove(f.m);L.splice(i,1)}}}}}
const HIT=.5,press=t=>({kind:'press',side:1,w:Math.min(1,t/.14),h:t<.14?0:t<.2?(t-.14)/.06:t<.36?1:Math.max(0,1-(t-.36)/.14)});
const button=()=>{const THREE=T(),g=new THREE.Group(),P=K().Part();P.add(cyl(.4,.46,.16,24),'#1f2d3d',[0,.08,0]);g.add(P.mesh());const Q=K().Part();Q.add(K().loft([[0,.33,.33],[.12,.33,.33],[.2,.26,.26],[.24,.1,.1],[.245,.01,.01]],{seg:24}),'#ff3b45');g.cap=Q.mesh();g.cap.position.y=.14;g.add(g.cap);return g};
/* fulla de palmera: nervi que cau i folíols a banda i banda */
const frondG=()=>memo('frond',()=>{const p=[],ix=[],N=11,Y=u=>.75*Math.sin(u*2.2)-1.75*u*u,X=u=>3.5*u*(1-.12*u);for(let i=0;i<N;i++){const u=(i+.4)/N,w=.95*Math.sin(Math.PI*Math.min(1,u*.86+.14))+.1;for(const s of[-1,1]){const b=p.length/3;p.push(X(u-.045),Y(u-.045),0,X(u+.06),Y(u+.06),0,X(u+.13),Y(u+.13)-w*.42,s*w);ix.push(b,b+1,b+2,b,b+2,b+1)}}
  const g=geoOf(p,null,ix),n=g.attributes.normal;for(let i=0;i<n.count;i++)n.setXYZ(i,.15,.98,0);return g});
function beach(S){const THREE=T(),kit=K(),P=kit.Part();
  {const g=new THREE.PlaneGeometry(400,60,120,20);g.rotateX(-Math.PI/2);const p=g.attributes.position,c=new Float32Array(p.count*3),q=new THREE.Color(),a=new THREE.Color('#f7e2ab'),b=new THREE.Color('#e9c98a'),w=new THREE.Color('#cfa56c');for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i)-5;q.copy(a).lerp(b,clamp(.5+.4*Math.sin(x*.5+Math.sin(z*.8)*1.5)+rnd(-.2,.2),0,1)).lerp(w,clamp((-17-z)/5,0,.8));c.set([q.r,q.g,q.b],i*3);p.setY(i,.05*Math.sin(x*.9+z*.6))}g.setAttribute('color',new THREE.BufferAttribute(c,3));g.computeVertexNormals();const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true}));m.position.set(0,-.5,-5);m.receiveShadow=true;S.add(m)}
  /* mar: turquesa a la riba i blau endins, amb onades i escuma que ressegueix la sorra */
  const wv=waves();wv.repeat.set(60,20);const sea=new THREE.Mesh(new THREE.PlaneGeometry(600,200),mar(new THREE.MeshStandardMaterial({roughness:.3,normalMap:wv,normalScale:new THREE.Vector2(.3,.3),map:canvasTex(4,256,(g,w,h)=>{const q=g.createLinearGradient(0,h,0,0);q.addColorStop(0,'#8fe9dd');q.addColorStop(.05,'#4fd0d2');q.addColorStop(.2,'#2ba9cd');q.addColorStop(1,'#1f7fbf');g.fillStyle=q;g.fillRect(0,0,w,h)})})));sea.rotation.x=-Math.PI/2;sea.position.set(0,-.4,-118);S.add(sea);
  sea.onBeforeRender=()=>{const t=performance.now()/1000;wv.offset.set(t*.012,t*.02)};
  {const p=[],ix=[];for(let i=0;i<=160;i++){const x=-120+i*1.5,z=-18.6+.5*Math.sin(x*.45)+.3*Math.sin(x*1.1+1);p.push(x,-.36,z-.55-.2*Math.sin(x*1.9),x,-.36,z);if(i<160){const a=i*2;ix.push(a,a+1,a+2,a+2,a+1,a+3)}}const m=new THREE.Mesh(geoOf(p,null,ix),new THREE.MeshBasicMaterial({color:'#f4fdff',side:THREE.DoubleSide}));S.add(m)}
  const FR=ramp('#256f41','#3f9d47','#8fce58');
  for(let i=0;i<6;i++){const s=i%2?1:-1,x=s*(13+i*2.2),z=-7-(i%3)*3,h=9+i%3*1.6,q=s*-1.4;P.add(kit.tube([[0,-.5,0,.62],[q*.08,.5,0,.42],[q*.3,h*.5,0,.32],[q,h,0,.25]],{seg:10,sub:9}),(a,b)=>Math.sin(b*7)>.35?'#7d5231':at(ramp('#96653b','#c29560'),b/h),[x,0,z]);
    for(let k=0;k<11;k++)P.add(frondG(),(a,b)=>at(FR,(k<4?.55:.12)+a*.14),[x+q,h+(k<4?.12:-.05),z],{r:[0,k*(k<4?1.57:.9)+i,k<4?.42:.02],s:k<4?.85:1});for(let k=0;k<4;k++)P.add(kit.ball(12,9),at(ramp('#6b4023','#8d5a35'),k/3),[x+q+Math.cos(k*1.7)*.36,h-.35-(k%2)*.12,z+Math.sin(k*1.7)*.36],{s:.3})}
  {const m=P.mesh();S.add(m)}for(let i=0;i<8;i++)cloud(S,-42+i*12,11+(i%3)*5,-52,2+i%3*.7)}

function open(list,o){
  o=o||{};const THREE=T(),kit=K(),n=list.length,ph=o.ph||.35,st=stage({host:1,shadow:15,sky:'#8fd8f7',fov:26,sun:[-9,24,22]}),{S,C}=st,fx=sparks(S),box3=$('#mgBody');
  box3.style.margin=`5vh 5.5vw ${ph*100}vh`;beach(S);
  {const P=kit.Part();P.add(cyl(26,26.4,.4,72),'#e8b56a',[0,-.2,-3]);P.add(cyl(25,25,.06,72),'#ff7a59',[0,.01,-3]);P.add(cyl(21,21,.07,72),'#fff3d8',[0,.02,-3]);P.add(cyl(20.4,20.4,.08,72),'#2aa79b',[0,.03,-3]);S.add(P.mesh())}
  /* pantalla gegant: el text dels jocs hi cau a sobre */
  const pan=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:canvasTex(64,64,(g)=>{const q=g.createRadialGradient(32,24,4,32,32,46);q.addColorStop(0,'#2b4f86');q.addColorStop(1,'#14264a');g.fillStyle=q;g.fillRect(0,0,64,64)}),toneMapped:false}));S.add(pan);
  const bar=c=>{const P=kit.Part();P.add(new THREE.BoxGeometry(1,1,1),c);const m=P.mesh();m.castShadow=true;S.add(m);return m},fr=[0,1,2,3].map(()=>bar('#ffc93c')),legs=[0,1].map(()=>bar('#8a5a35')),bulbs=[0,1].map(()=>{const m=new THREE.InstancedMesh(kit.ball(10,8),new THREE.MeshBasicMaterial({toneMapped:false}),28);m.frustumCulled=false;S.add(m);return m}),bm4=new THREE.Matrix4(); /* 56 bombetes en dos dibuixos */
  const seats=list.map((p,i)=>{const g=new THREE.Group(),col=p.color||'#3a86ff',P=kit.Part(),s={p,g,ph:i*.7,y:0,vy:0,hit:9,jump:9,cls:'',txt:null};
    /* atrezzo segons el joc: polsador, calculadora, globus, cavallet o només un cartell */
    const desk=['btn','keys','globe'].includes(o.prop);
    if(desk){P.add(kit.loft([[0,1.12,.62],[.1,1.16,.66],[.16,1.0,.5],[.9,.98,.48],[1.02,1.16,.64]],{seg:40,sub:1,mod:a=>1/Math.pow(Math.pow(Math.abs(Math.cos(a)),6)+Math.pow(Math.abs(Math.sin(a)),6),1/6)}),col);P.add(box(2.3,.14,1.34),'#fff3d8',[0,1.08,0])}
    else{P.add(box(2.06,.8,.14),col,[0,.4,.5]);for(const q of[-.7,.7])P.add(box(.12,.5,.5),kit.tone(col,-.2),[q,.22,.3])}
    s.pod=P.mesh();s.pod.position.z=1.15;g.add(s.pod);
    s.lamp=new THREE.Mesh(desk?box(2.36,.07,1.4):box(2.12,.08,.2),new THREE.MeshBasicMaterial({color:'#ffd166'}));s.lamp.position.set(0,desk?1.0:.84,desk?1.15:1.65);g.add(s.lamp);
    const c=document.createElement('canvas');c.width=420;c.height=190;s.cv=c.getContext('2d',{willReadFrequently:true}); /* a la memòria normal: si és a la gràfica, cada canvi de punts fa una estrebada */s.tex=new THREE.CanvasTexture(c);s.tex.colorSpace=THREE.SRGBColorSpace;s.tex.anisotropy=4;const pl=new THREE.Mesh(new THREE.PlaneGeometry(1.82,desk?.82:.72),new THREE.MeshBasicMaterial({map:s.tex,toneMapped:false}));pl.position.set(0,desk?.55:.4,desk?1.83:1.73);g.add(pl);
    const X=s.obj=new THREE.Group(),B=kit.Part();g.add(X);
    if(o.prop==='btn'){s.btn=button();X.add(s.btn);X.position.set(.55,1.15,1.2)}
    else if(o.prop==='keys'){B.add(box(.95,.1,.8),'#2b3442',[0,.05,0]);B.add(box(.8,.04,.2),'#b9f3c1',[0,.11,-.25]);for(let r=0;r<3;r++)for(let k=0;k<4;k++)B.add(box(.15,.06,.12),k===3?'#ff9d3c':'#fff3d8',[-.3+k*.2,.12,-.03+r*.16]);X.add(B.mesh());X.position.set(.5,1.15,1.15);X.rotation.x=.28}
    else if(o.prop==='globe'){B.add(cyl(.26,.32,.08,20),'#7a4a28',[0,.04,0]);B.add(cyl(.05,.05,.2,8),'#ffc93c',[0,.15,0]);B.add(new THREE.TorusGeometry(.47,.035,8,30,Math.PI),'#ffc93c',[0,.68,0],{r:[0,0,-Math.PI/2+.3]});X.add(B.mesh());const E=kit.Part();E.add(kit.ball(24,18),(a,b,c)=>Math.sin(a*8+b*5)+Math.sin(c*9-b*6)+Math.sin(b*11+a*3)>.55?'#6fc95c':'#3aa5e8',[0,0,0],{s:.41});s.glb=E.mesh();s.glb.position.y=.68;s.glb.rotation.z=.3;X.add(s.glb);X.position.set(.62,1.15,1.15)}
    else if(o.prop==='easel'){for(const q of[-.5,.5])B.add(box(.09,2.6,.09),'#a5713f',[q,1.2,.05],{r:[-.1,0,q>0?.1:-.1]});B.add(box(.09,2.4,.09),'#8a5a35',[0,1.15,-.4],{r:[.25,0,0]});B.add(box(1.5,.1,.2),'#a5713f',[0,1.02,.16]);B.add(box(1.42,1.3,.08),'#fff3d8',[0,1.72,.1]);X.add(B.mesh());s.cloth=new THREE.Mesh(new THREE.PlaneGeometry(1.26,1.14),new THREE.MeshBasicMaterial({color:'#ffffff',toneMapped:false}));s.cloth.position.set(0,1.72,.15);X.add(s.cloth);
      /* la taca de pintura ja està feta i amagada: en pintar només creix (res de textures noves a mitja partida, que feien estrebades) */
      {const m=new THREE.MeshBasicMaterial({color:'#ffffff',toneMapped:false}),B2=(l,f)=>{const p=[],ix=[];l.forEach(q=>f(q,p,ix));return new THREE.Mesh(geoOf(p,null,ix),m)},disc=([x,y,r],p,ix)=>{const b=p.length/3;p.push(x,y,0);for(let k=0;k<=24;k++){const a=k/24*Math.PI*2;p.push(x+Math.cos(a)*r,y+Math.sin(a)*r,0);if(k)ix.push(b,b+k,b+k+1)}},bl=[[0,0,.42]];
        for(let k=0;k<11;k++){const a=k*.571+rnd(-.2,.2),r=rnd(.06,.17);bl.push([Math.cos(a)*rnd(.3,.59-r),Math.sin(a)*rnd(.28,.44-r*.5),r])}
        const dr=[0,1,2,3].map(k=>[-.33+k*.22+rnd(-.05,.05),rnd(.024,.045),rnd(.42,.6)]);
        s.taca=new THREE.Group();s.taca.position.set(0,1.77,.16);s.gota=B2(dr,([x,r,h],p,ix)=>{const b=p.length/3;p.push(x-r,0,0,x+r,0,0,x-r,-h+r,0,x+r,-h+r,0);ix.push(b,b+2,b+1,b+1,b+2,b+3);disc([x,-h+r,r],p,ix)});s.gota.scale.y=.01;s.taca.add(B2(bl,disc),s.gota);s.taca.scale.setScalar(.001);X.add(s.taca)}
      X.position.set(.78,0,.45)}
    const Q=kit.Part();Q.add(cyl(.95,1.02,.34,30),kit.tone(col,.25),[0,.17,0]);s.step=Q.mesh();g.add(s.step);
    s.hole=new THREE.Mesh(new THREE.CircleGeometry(1.05,30),new THREE.MeshBasicMaterial({color:'#120a14'}));s.hole.rotation.x=-Math.PI/2;s.hole.position.y=.09;s.hole.visible=false;g.add(s.hole);
    s.a=actor(g,A.charOf(p),{bare:1});s.a.g.scale.setScalar(1.15);s.ax=o.prop==='easel'?-.5:0;s.a.g.position.x=s.step.position.x=s.hole.position.x=s.ax;S.add(g);return s}),of=new Map(seats.map(s=>[s.p,s]));
  let art=null,lad=null;
  const plate=(s,t,c)=>{const k=t+'|'+(c||'');if(s.txt===k)return;s.txt=k;const g=s.cv;g.fillStyle=c||'#14264a';g.fillRect(0,0,420,190);g.textAlign='center';g.textBaseline='middle';const wr=(x,y,f,col)=>{g.font=`400 ${f}px "Titols",sans-serif`;const w=g.measureText(x).width;if(w>390)g.font=`400 ${Math.floor(f*390/w)}px "Titols",sans-serif`;g.lineWidth=9;g.lineJoin='round';g.strokeStyle='#101a30';g.strokeText(x,210,y);g.fillStyle=col;g.fillText(x,210,y)};wr(s.p.name,t?58:98,66,'#fff');if(t)wr(t,134,56,'#ffd166');s.tex.needsUpdate=true};
  seats.forEach(s=>plate(s,''));
  const fit=()=>{const H=3.95/ph,W=H*st.W/st.H,D=H/2/Math.tan(C.fov*Math.PI/360),cy=H/2-.62,z=-3.4,k=(D-z)/D,q=box3.getBoundingClientRect(),e=st.el.getBoundingClientRect();C.position.set(0,cy,D);C.rotation.set(0,0,0);
    const w=q.width/e.width*W*k,h=q.height/e.height*H*k,x=((q.left+q.width/2-e.left)/e.width-.5)*W*k,y=cy+(.5-(q.top+q.height/2-e.top)/e.height)*H*k,t=.34;pan.position.set(x,y,z);pan.scale.set(w+.1,h+.1,1);
    fr.forEach((m,i)=>{const v=i<2,s=i%2?1:-1;m.scale.set(v?t:w+t*2,v?h+t*2:t,.5);m.position.set(x+(v?s*(w+t)/2:0),y+(v?0:s*(h+t)/2),z)});legs.forEach((m,i)=>{const b=y-h/2;m.scale.set(.5,Math.max(.1,b+.2),.5);m.position.set(x+(i?1:-1)*w*.4,b/2-.1,z-.3)});
    const L=2*(w+h+2*t);for(let i=0;i<56;i++){let d=i/56*L;const a=w+t,b=h+t;let px,py;if(d<a){px=-a/2+d;py=b/2}else if((d-=a)<b){px=a/2;py=b/2-d}else if((d-=b)<a){px=a/2-d;py=-b/2}else{d-=a;px=-a/2;py=-b/2+d}bulbs[i%2].setMatrixAt(i>>1,bm4.makeScale(.1,.1,.1).setPosition(x+px,y+py,z+.3))}bulbs.forEach(m=>m.instanceMatrix.needsUpdate=true);
    const V=seats.filter(s=>s!==art),N=V.length,sp=Math.min(4.4,W*.94/N),sc=Math.min(1,sp/(o.prop==='easel'?3.3:2.75));V.forEach((s,i)=>{s.x=(i-(N-1)/2)*sp;s.g.position.set(s.x,0,0);s.g.scale.setScalar(sc)});
    /* qui dibuixa s'enfila a l'escala, al costat del llenç */
    if(art){art.x=x-w*.405;lad.h=y-h/2+.5;lad.g.position.set(art.x,0,-2);lad.g.scale.set(1,lad.h,1);art.g.position.set(0,0,0);art.g.scale.setScalar(1);art.a.g.position.set(art.x,lad.h,-2);art.a.g.scale.setScalar(Math.min(2.1,h*.22));art.a.g.rotation.set(0,.75,0)}};
  const sz=st.size;st.size=()=>{sz();fit()};st.size();
  let tt=0;
  const step=dt=>{tt+=dt;
    bulbs[0].material.color.set(Math.floor(tt*2.4)%2?'#fff6cf':'#ff9d3c');bulbs[1].material.color.set(Math.floor(tt*2.4)%2?'#ff9d3c':'#fff6cf');
    seats.forEach(s=>{const a=s.a,m=a.m;a.ph+=dt;s.hit+=dt;s.jump+=dt;if(s.pt)drip(s,dt);m.spr.act=s.hit<HIT?press(s.hit):null;if(s===art){s.br=Math.max(0,s.br-dt);const u=s.br>0?1:0;s.bx+=(s.tx-s.bx)*Math.min(1,dt*10);s.by+=(s.ty-s.by)*Math.min(1,dt*10);m.spr.act={kind:'paint',x:s.bx*.5+Math.sin(tt*15)*.07*u,y:s.by*.8+Math.cos(tt*13)*.1*u}}
      if(s.btn)s.btn.cap.position.y=.14-(s.hit>.16&&s.hit<.36?.1:0);if(s.glb)s.glb.rotation.y+=dt*(s.hit<2?9*(1-s.hit/2):.25);
      let y=.34;if(s.jump<1.6)y+=Math.abs(Math.sin(s.jump*Math.PI*2.5))*.75*(1-s.jump/2);
      m.spr.air=s.jump<1.6?.35:0;
      if(s.out==='drop'){s.vy-=20*dt;s.y+=s.vy*dt;y+=s.y;a.g.rotation.y+=dt*4;if(s.y<-5)a.g.visible=false}
      a.g.position.y=s===art?y-.34+lad.h:y;m.anim(a.ph,0)});
    fx.step(dt);st.render()};
  const drip=(s,dt)=>{const t=s.pt.t+=dt,u=clamp(t/.28,0,1),v=clamp((t-.2)/1.1,0,1);s.taca.scale.setScalar(Math.max(.001,1+2.7*(u-1)**3+1.7*(u-1)**2));s.gota.scale.y=Math.max(.01,1-(1-v)**2);if(v>=1)s.pt=null};
  const reset=s=>{s.out=null;s.y=s.vy=0;s.hole.visible=false;s.step.visible=true;s.a.g.visible=true;s.a.g.position.set(s.ax,.34,0);s.a.g.rotation.set(0,0,0)};
  const go=(s,k)=>{if(!s||s.out)return;s.out=k;s.y=s.vy=0;s.a.pose('tied');if(k==='drop'){s.hole.visible=true;s.step.visible=false;s.vy=2.5}};
  let last=performance.now();const tick=now=>{if(CUR!==st)return;step(Math.min(.05,Math.max(0,(now-last)/1000)));last=now;requestAnimationFrame(tick)};requestAnimationFrame(tick);
  return P3={
    foot(l,cls,extra){l.forEach(p=>{const s=of.get(p);if(!s)return;const c=cls?cls(p):'';const t=extra?String(extra(p)):'';plate(s,t,s.paint||({'✓':'#1d8a3c','✗':'#c62f3a'})[t[0]]);s.lamp.material.color.set(c==='ok'?'#4be05c':c==='bad'?'#ff3b45':c==='out'?'#4a5468':'#ffd166');
      if(c==='out')go(s,'drop');else{if(s.out)reset(s);s.a.pose(s===art?'':c==='ok'?'win':c==='bad'?'sad':'')}s.cls=c})},
    hit(p){const s=of.get(p);if(s&&!s.out&&s.hit>=HIT)s.hit=0},
    cheer(ps){ps.forEach(p=>{const s=of.get(p);if(!s||s.out)return;s.jump=0;s.a.pose('win');fx.burst(s.x,3.4,.6,26)})},
    drop(ps){ps.forEach(p=>go(of.get(p),'drop'))},
    /* sense color, tela blanca; amb color, la taca creix i regalima. El canvas passa el color a hexadecimal: THREE no entén hsl() amb espais */
    paint(p,c){const s=of.get(p);if(!s||!s.cloth)return;s.hit=0;s.gota.scale.y=.01;s.taca.scale.setScalar(.001);s.pt=null;if(!c)return;s.cv.fillStyle=c;const h=s.cv.fillStyle,k=s.g.scale.x;s.taca.children[0].material.color.set(h);s.pt={t:0};fx.burst(s.g.position.x+.78*k,1.9*k,1.2,14,[h],.8)},
    /* el dibuixant del torn: pinzell a la mà, sense cartell ni atrezzo de concursant */
    painter(p){const all=s=>[s.pod,s.lamp,s.step,s.obj].concat(s.g.children.filter(c=>c.isMesh&&c.material.map===s.tex));if(art){all(art).forEach(m=>m.visible=true);art.brush.parent.remove(art.brush);art.a.g.scale.setScalar(1.15);const o=art;art=null;reset(o)}
      const s=of.get(p);if(!lad){const P=kit.Part();for(const q of[-.8,.8])P.add(box(.16,1,.16),'#a5713f',[q,.5,.5]),P.add(box(.16,1,.16),'#8a5a35',[q,.5,-.4]);for(let i=1;i<6;i++)P.add(box(1.6,.025,.2),'#c98f56',[0,i/6,.5]);P.add(box(2.3,.04,1.5),'#ffc93c',[0,.98,0]);lad={g:P.mesh(),h:1};S.add(lad.g)}
      const P=kit.Part();P.add(kit.tube([[0,0,0,.05],[0,-.95,0,.04]],{seg:8}),'#a5713f');P.add(cyl(.075,.06,.16,10),'#c6ced8',[0,-1,0]);P.add(kit.loft([[-1.4,.01,.01],[-1.25,.08,.08],[-1.07,.08,.08]],{seg:10}),'#ff5a5f');
      const W=s.a.m.head.wear,b=s.brush=P.mesh();W.arms[W.fixArm?0:1].add(b);b.position.set(0,-.35,0);all(s).forEach(m=>m.visible=false);Object.assign(s,{br:0,bx:0,by:0,tx:0,ty:0});art=s;fit()},
    stroke(x,y){if(art){art.br=.35;art.tx=x-.5;art.ty=y-.5}}}}

/* =============== LA BOLA DEL MÓN del GeoGuesser: gira mentre la gent busca i, a l'hora de corregir, la càmera s'hi acosta d'un sol cop ===============
   Fa de plató (P3): foot(), hit() i cheer() de minigames.js hi funcionen igual. */
const GR=10,geoV=(lat,lon,r)=>{const a=lat*Math.PI/180,b=lon*Math.PI/180;return new (T().Vector3)(Math.cos(a)*Math.cos(b),Math.sin(a),-Math.cos(a)*Math.sin(b)).multiplyScalar(r||1)};
let WORLD=null;
/* pinta un tros de món en un llenç de w×h (de cap per avall, com el vol la gràfica): lo i la són la cantonada de dalt a l'esquerra, k els punts per grau.
   svg: el text de world.svg (4 punts per grau, de 80 N a 58 S). S'executa en un fil a part, així la tele no s'encalla: no pot fer servir res de fora */
function paintWorld(svg,g,w,h,lo,la,k){
  const M=paintWorld.m||(paintWorld.m={ld:new Path2D(/id="ld" d="([^"]+)"/.exec(svg)[1]),L:[...svg.slice(svg.indexOf('<g stroke="#fff"')).matchAll(/<path d="([^"]+)" fill="([^"]+)"/g)].map(m=>[new Path2D(m[1]),m[2]]),
      N:[...svg.matchAll(/<text x="([\d.]+)" y="([\d.]+)" font-size="([\d.]+)">([^<]+)</g)].map(m=>[+m[1],+m[2],+m[3],m[4]])}),
    s=k/4,y0=(la-80)*k,H=552*s,W=(a,px)=>Math.min(a,px/s); /* de prop, les vores no s'engreixen */
  g.setTransform(1,0,0,-1,0,h);const sea=g.createLinearGradient(0,y0,0,y0+H);sea.addColorStop(0,'#6cc2e3');sea.addColorStop(.5,'#7fcbe8');sea.addColorStop(1,'#5ab4dc');g.fillStyle=sea;g.fillRect(0,0,w,h);g.lineJoin='round';
  /* el món es repeteix a banda i banda (Rússia passa 10 graus de la vora: 372). Primer les ombres de totes les còpies i després els països: si no, l'ombra d'una còpia enfosquia la punta de Rússia de l'altra */
  const C=[-360,0,360].map(o=>(-180+o-lo)*k).filter(x=>x<w&&x+372*k>0);
  for(const x of C){g.setTransform(s,0,0,-s,x,h-y0);
    g.strokeStyle='rgba(255,255,255,.18)';g.lineWidth=W(.6,3);g.beginPath();for(let a=120;a<1440;a+=120){g.moveTo(a,0);g.lineTo(a,552)}for(let b=80;b<552;b+=120){g.moveTo(0,b);g.lineTo(1440,b)}g.stroke();
    g.strokeStyle='rgba(191,233,246,.8)';g.lineWidth=W(4,40);g.stroke(M.ld);g.translate(W(.8,8),W(1.2,12));g.fillStyle='rgba(29,78,107,.35)';g.fill(M.ld)}
  for(const x of C){g.setTransform(s,0,0,-s,x,h-y0);
    g.strokeStyle='#fff';g.lineWidth=W(.45,4);for(const[p,c]of M.L){g.fillStyle=c;g.fill(p);g.stroke(p)}g.strokeStyle='#9a8656';g.stroke(M.ld);
    g.fillStyle='rgba(31,95,132,.7)';g.textAlign='center';for(const[a,b,z,t]of M.N){g.font=`italic ${z}px Georgia,serif`;g.fillText(t,a,b)}}
  /* els pols: gel, que tapa el tall del mapa */
  g.setTransform(1,0,0,-1,0,h);const wv=l=>1.5*Math.sin(l*Math.PI/18)+1.1*Math.sin(l*Math.PI/7.5+1);
  for(const[c,d]of[['#d3ecf8',1.6],['#ffffff',0]]){g.fillStyle=c;for(const n of[1,-1]){g.beginPath();const e=n>0?-20:h+20;g.moveTo(-9,e);for(let x=-9;x<=w+9;x+=4){const l=lo+x/k;g.lineTo(x,(la-(n>0?80.5-d+wv(l)*.5:-69+d+wv(l)))*k)}g.lineTo(w+9,e);g.fill()}}}
/* torna una funció (w,h,lo,la,k) → imatge pintada. Si el navegador no pot pintar en un fil a part, es fa aquí mateix */
async function painter(){const svg=await(await fetch('world.svg')).text(),here=async(w,h,...a)=>{const c=document.createElement('canvas');c.width=w;c.height=h;paintWorld(svg,c.getContext('2d'),w,h,...a);return c};
  /* willReadFrequently: que ho pinti el processador d'aquest fil. Si no, ho fa la gràfica, i la tele es quedava congelada fins a mig segon a cada ciutat */try{const u=URL.createObjectURL(new Blob([`const paintWorld=${paintWorld};let svg;onmessage=e=>{const d=e.data;if(d.svg){svg=d.svg;return}try{const c=new OffscreenCanvas(d.a[0],d.a[1]);paintWorld(svg,c.getContext('2d',{willReadFrequently:true}),...d.a);const b=c.transferToImageBitmap();postMessage({i:d.i,b},[b])}catch(x){postMessage({i:d.i})}}`],{type:'text/javascript'})),w=new Worker(u),Q=new Map();let n=0;
    w.postMessage({svg});w.onmessage=e=>{const f=Q.get(e.data.i);Q.delete(e.data.i);f(e.data.b)};w.onerror=()=>{Q.forEach(f=>f(null));Q.clear()};
    return async(...a)=>await new Promise(r=>{const i=++n;Q.set(i,r);w.postMessage({i,a})})||here(...a)}catch(e){return here}}
/* es prepara ja a la sala (worldWarm): abans, pintar el món en obrir el joc aturava la pantalla uns segons */
function loadWorld(){return WORLD||(WORLD=(async()=>{const THREE=T(),paint=await painter(),tex=im=>{const t=new THREE.Texture(im);t.colorSpace=THREE.SRGBColorSpace;t.flipY=false;t.anisotropy=8;t.needsUpdate=true;return t};
  /* retalls al voltant de la ciutat (d: graus d'ample), cada cop més nítids: així el zoom no es veu borrós */
  const all=tex(await paint(4096,2048,-180,90,4096/360));VIST.set(all,-1); /* es queda a la gràfica: tornar-lo a pujar després de la prova congelava la tele fins a 0,4 s */
  return{paint,tex,all,cut:[66,27,12]}})().catch(e=>{WORLD=null;throw e}))}
/* quins punts del mapa (0 a 1) són terra: els bots no marquen al mar */
async function worldLand(){const w=await loadWorld(),c=document.createElement('canvas');c.width=1440;c.height=552;const g=c.getContext('2d',{willReadFrequently:true});g.setTransform(1,0,0,-1,0,552);g.drawImage(w.all.image,0,2048*32/180,4096,2048*138/180,0,0,1440,552);const d=g.getImageData(0,0,1440,552).data;
  return(x,y)=>{const i=4*(Math.min(551,Math.floor(y*552))*1440+Math.min(1439,Math.floor(x*1440)));return d[i]>d[i+2]&&d[i+2]<235}}
async function globe(list){
  const WD=await loadWorld(),THREE=T(),kit=K(),V3=THREE.Vector3,st=stage({fov:40,flat:1,sky:'#0c1a40'}),{S,C}=st,n=list.length,TN=Math.tan(20*Math.PI/180),UP=new V3(0,1,0);
  st.sun.intensity=3.2;S.add(C);let vo=0;const off=()=>C.setViewOffset(st.W,st.H,0,st.H*vo,st.W,st.H),sz=st.size;st.size=()=>{sz();off()};st.size();
  /* el món, els dos retalls nítids i l'atmosfera */
  const ball=(g,t,r)=>{const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({map:t}));m.scale.setScalar(r);S.add(m);return m};
  ball(new THREE.SphereGeometry(1,128,96),WD.all,GR);R.initTexture(WD.all);
  /* gairebé arran del món: si anessin més enlaire, el mapa es veuria mogut respecte dels punts */const cuts=WD.cut.map((d,i)=>{const m=ball(new THREE.PlaneGeometry(.01,.01),null,GR+.003*(i+1));m.visible=false;return m});
  {const m=new THREE.Mesh(new THREE.SphereGeometry(GR*1.1,64,48),new THREE.ShaderMaterial({side:THREE.BackSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:'varying vec3 n,p;void main(){n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);p=q.xyz;gl_Position=projectionMatrix*q;}',
    fragmentShader:'varying vec3 n,p;void main(){float d=clamp(dot(normalize(n),normalize(p))/.45,0.,1.);gl_FragColor=vec4(vec3(.35,.72,1.)*d*d*.95,1.);}'}));S.add(m)}
  /* estrelles i lluna */
  for(const[N,z,c]of[[700,1.6,'#9fb8ea'],[170,3.2,'#ffffff']]){const p=[];for(let i=0;i<N;i++){const v=new V3().randomDirection().multiplyScalar(260);p.push(v.x,v.y,v.z)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));S.add(new THREE.Points(g,new THREE.PointsMaterial({color:c,size:z,sizeAttenuation:false})))}
  {const P=kit.Part(),cr=[[.5,.3,.8,.3],[-.4,.5,.75,.22],[.1,-.5,.86,.26],[-.7,-.2,.65,.2],[.8,-.3,-.4,.3],[-.5,.1,-.85,.3]];P.add(kit.ball(36,26),(x,y,z)=>cr.some(q=>Math.hypot(x-q[0],y-q[1],z-q[2])<q[3])?'#c9c6d8':'#f2eee0',[0,0,0],{s:4});const m=P.mesh();m.position.set(-34,17,-46);S.add(m)}
  /* tot el que ha de tenir sempre la mateixa mida (ninots, logos, xinxeta) penja de la càmera, davant del món */
  const near=new THREE.Group();C.add(near);
  /* l'agulla, plana: la punta (a baix, al mig) toca el lloc exacte */
  const pin=new THREE.Sprite(new THREE.SpriteMaterial({map:canvasTex(208,272,g=>{g.scale(8,8);g.translate(1,1);const q=new Path2D('M12 32C10 24 2 19 2 11a10 10 0 0 1 20 0c0 8-8 13-10 21z');g.fillStyle='#ff1f2d';g.strokeStyle='#fff';g.lineWidth=2;g.lineJoin='round';g.fill(q);g.stroke(q);g.fillStyle='#fff';g.beginPath();g.arc(12,11,4,0,7);g.fill()}),depthTest:false,transparent:true,toneMapped:false}));pin.center.set(.5,1/34);pin.renderOrder=8;pin.visible=false;near.add(pin);
  /* línies planes, dibuixades davant de la càmera */
  const flat=new THREE.PlaneGeometry(1,1),line=c=>{const m=new THREE.Mesh(flat,new THREE.MeshBasicMaterial({color:c||'#ffffff',toneMapped:false}));m.visible=false;near.add(m);return m},
    draw=(m,ax,ay,bx,by,w,z)=>{toCam((ax+bx)/2,(ay+by)/2,z,m.position);const k=2*z*TN/st.H;m.scale.set(Math.max(.0001,Math.hypot(bx-ax,by-ay)*k),w*k,1);m.rotation.z=Math.atan2(ay-by,bx-ax)};
  const TR='position:absolute;left:0;right:0;',pk=Math.min(1,(innerWidth-80)/(list.length*(list.length>5?255:300))),pills=st.add(`<div style="${TR}bottom:14px;display:flex;gap:10px;justify-content:center;padding:0 12px">${list.map(p=>`<div class="pill" style="position:relative;flex:0 1 ${list.length>5?245:290}px;min-width:0;box-sizing:border-box;padding:4px 12px 4px 5px;border-width:4px">${A.headHTML(p,Math.round(54*pk*pk))}<span style="min-width:0;display:grid;line-height:1.1;font-size:${Math.round(25*pk)}px"><span style="overflow:hidden;text-overflow:ellipsis">${A.esc(p.name)}</span><small style="font-size:${Math.round(22*pk)}px;color:#c2571a;overflow:hidden;text-overflow:ellipsis"></small></span></div>`).join('')}</div>`),
    top=st.add(`<div style="${TR}top:12px;display:grid;justify-items:center;gap:6px;font:400 26px 'Titols';color:#fff;paint-order:stroke fill;-webkit-text-stroke:7px #1f2d3d"></div>`);
  const seats=list.map((p,i)=>{const g=new THREE.Group(),a=actor(g,A.charOf(p),{bare:1}),way=line(p.color);near.add(g);
    const f=face(p,1),stem=line(p.color),dot=new THREE.Sprite(new THREE.SpriteMaterial({map:canvasTex(64,64,g=>{for(const[c,r]of[['#1f2d3d',31],['#ffffff',27],[p.color,18]]){g.fillStyle=c;g.beginPath();g.arc(32,32,r,0,7);g.fill()}}),depthTest:false,transparent:true,toneMapped:false}));near.add(f,dot);f.visible=dot.visible=false;dot.renderOrder=10;return{p,g,a,way,f,stem,dot,el:pills.children[i],at:null,on:0,v:0,hv:1,ox:0,oy:0,jump:9,hit:9,tag:null}}),of=new Map(seats.map(s=>[s.p,s]));
  const cam={n:geoV(18,-20),h:30};let spin=1,sLon=-20,tt=0,city=null,shown=0,fly=null,job=null;
  const nd=new V3(),b0=new V3(),b1=new V3();
  const slerp=(a,b,k)=>{const w=a.angleTo(b);if(w<1e-4)return b.clone();if(w>3.12)return a.clone().lerp(b,k).add(new V3(0,.02,0)).normalize();const s=Math.sin(w);return a.clone().multiplyScalar(Math.sin((1-k)*w)/s).addScaledVector(b,Math.sin(k*w)/s).normalize()};
  /* de píxels a l'espai de la càmera, a una unitat de distància */
  const toCam=(x,y,z,o)=>{o.set(x/st.W*2-1,1-y/st.H*2,.5).applyMatrix4(C.projectionMatrixInverse);return o.multiplyScalar(-z/o.z)};
  const proj=(v,o)=>{o.copy(v).multiplyScalar(GR).project(C);const x=(o.x+1)/2*st.W,y=(1-o.y)/2*st.H;return{x,y,ok:v.dot(C.position)>GR*1.01&&x>-20&&x<st.W+20&&y>0&&y<st.H*.98}};
  const step=dt=>{tt+=dt;
    if(spin){sLon-=dt*9;const e=1-Math.exp(-dt*2.6);cam.n.copy(slerp(cam.n,geoV(16,sLon),e));cam.h=Math.exp(lerp(Math.log(cam.h),Math.log(31),e))}
    else if(fly){fly.u=Math.min(1,fly.u+dt*1000/fly.ms);const k=ease(fly.u);cam.n.copy(slerp(fly.a,fly.n,k));cam.h=Math.exp(lerp(Math.log(fly.h0),Math.log(fly.h),k));if(fly.u>=1)fly=null}
    /* en corregir, tot baixa una mica: a dalt hi ha el títol */
    {const v=spin?-.012:-.075;if(Math.abs(v-vo)>1e-4){vo+=(v-vo)*Math.min(1,dt*4);off()}}
    b0.copy(UP).addScaledVector(cam.n,-cam.n.y).normalize();C.position.copy(cam.n).multiplyScalar(GR+cam.h);C.up.copy(b0);C.lookAt(b1.copy(cam.n).multiplyScalar(GR));C.updateMatrixWorld();C.matrixWorldInverse.copy(C.matrixWorld).invert();
    st.sun.position.set(-9,13,16).applyQuaternion(C.quaternion);
    cuts.forEach((m,i)=>m.visible=!!city&&!!m.ok&&cam.h<[13,6,2.4][i]);
    const H=st.H,z=1,u=2*z*TN/H,busy=[];
    let cp=null;pin.visible=false;if(shown){cp=proj(city.v,nd);if(cp.ok){pin.visible=true;toCam(cp.x,cp.y,z,pin.position);pin.scale.set(H*.13*26/34*u,H*.13*u,1);busy.push([cp.x,cp.y-H*.075,H*.055])}}
    seats.forEach(s=>{s.jump+=dt;s.hit+=dt;s.on=s.at?Math.min(1,s.on+dt/.35):0;s.pt=null;if(s.at&&cp){s.b=proj(s.v0,nd);
      /* qui ha marcat molt lluny surt de la pantalla amb el zoom: el logo no es veu i la línia se'n va cap allà on és, fins a l'horitzó si és a l'altra cara */
      if(s.b.ok){s.pt=s.b;busy.push([s.b.x,s.b.y,H*.008])}else if(s.v0.dot(C.position)<=GR*1.01){let a=0,b=1;for(let i=0;i<14;i++){const k=(a+b)/2;slerp(city.v,s.v0,k).dot(C.position)>GR*1.01?a=k:b=k}s.b=proj(slerp(city.v,s.v0,a),nd)}}});
    /* el punt és SEMPRE on ha marcat cadascú, sense moure'l ni un píxel. El que s'aparta és el logo, que penja del punt amb un pal: es tria el costat on no tapa ningú */
    seats.forEach(s=>{if(!s.pt)return;let best=null;for(let q=0;q<24;q++){const a=(q%8+1>>1)*(q%2?1:-1)*Math.PI/4,l=H*[.085,.14,.2][q>>3],x=s.pt.x+Math.sin(a)*l,y=s.pt.y-Math.cos(a)*l;let c=l*.12+Math.abs(a)*H*.002-(s.q===q?H*.008:0);
        for(const[X,Y,r]of busy)c+=Math.max(0,r+H*.058-Math.hypot(x-X,y-H*.012-Y));c+=Math.max(0,H*.2-y)+Math.max(0,y-H*.84)+Math.max(0,H*.06-x)+Math.max(0,x-st.W+H*.06);if(!best||c<best.c)best={c,q,x,y}}
      s.q=best.q;s.hd=best;busy.push([best.x,best.y-H*.012,H*.058])});
    seats.forEach(s=>{const el=s.el,hx=pills.offsetLeft+el.offsetLeft+el.offsetWidth/2;let hy=pills.offsetTop+el.offsetTop+3;
      /* mentre es busca, els ninots s'esperen a baix; quan la càmera s'acosta, només queden els logos al mapa */
      s.hv+=((spin?1:0)-s.hv)*Math.min(1,dt*10);if(s.jump<1.8)hy-=Math.abs(Math.sin(s.jump*Math.PI*2.4))*H*.05*(1-s.jump/2);toCam(hx,hy,z,s.g.position);s.g.visible=s.hv>.03;s.g.scale.setScalar(Math.max(.0001,H*u*.056*s.hv));
      if(s.g.visible){s.a.m.spr.act=s.hit<HIT?press(s.hit):null;s.a.ph+=dt;s.a.m.anim(s.a.ph,0)}
      if(s.pt){const e=Math.min(1,dt*(s.on<.9?30:9));s.ox+=(s.hd.x-s.b.x-s.ox)*e;s.oy+=(s.hd.y-s.b.y-s.oy)*e}else s.ox=s.oy=0;const w=!!(s.at&&cp&&s.b),x=w?s.b.x+s.ox:hx,y=w?s.b.y+s.oy:hy;
      s.v+=((s.pt?1:0)-s.v)*Math.min(1,dt*9);s.f.visible=!!s.at&&s.v>.03;if(s.f.visible){toCam(x,y,z,s.f.position);s.f.scale.setScalar(H*.088*u*s.v*(1+.25*Math.sin(Math.PI*s.on)))}
      /* una sola línia recta, del punt a la punta de l'agulla, i el pal del logo */
      s.way.visible=w;if(w)draw(s.way,s.b.x,s.b.y,cp.x,cp.y,H*.006,z*1.004);s.stem.visible=s.dot.visible=s.f.visible&&!!s.pt;if(s.dot.visible){draw(s.stem,x,y,s.b.x,s.b.y,H*.01,z*1.002);toCam(s.b.x,s.b.y,z,s.dot.position);s.dot.scale.setScalar(H*.024*u)}
      if(s.tag){s.tag.visible=s.f.visible;toCam(x,y-H*.066,z*.95,s.tag.position)}});
    st.render()};
  const untag=s=>{if(s.tag){near.remove(s.tag);s.tag.material.map.dispose();s.tag.material.dispose();s.tag=null}};
  const to=(v,h,ms)=>{spin=0;fly={a:cam.n.clone(),n:v.clone(),h0:cam.h,h,ms,u:0}};
  const altOf=a=>Math.max(.9,GR*Math.cos(a)+GR*Math.sin(a)/(TN*.5)-GR);
  let last=performance.now();const tick=now=>{if(CUR!==st)return;step(Math.min(.05,Math.max(0,(now-last)/1000)));last=now;requestAnimationFrame(tick)};requestAnimationFrame(tick);
  return P3={
    foot(l,cls,extra){l.forEach(p=>{const s=of.get(p);if(!s)return;const c=cls?cls(p):'';s.el.style.borderColor=c==='ok'?'#2fbf4a':'#1f2d3d';s.el.style.background=c==='ok'?'#dcffd9':'#fff8e8';s.el.querySelector('small').textContent=extra?String(extra(p)):'';if(c!==s.cls){s.a.pose(c==='ok'?'win':'');s.cls=c}})},
    hit(p){const s=of.get(p);if(s&&s.hit>=HIT)s.hit=0},
    cheer(ps){ps.forEach(p=>{const s=of.get(p);if(s){s.jump=0;s.a.pose('win')}})},
    title(h){top.innerHTML=h},
    /* comença una ciutat: els ninots tornen a baix i el món gira. Els retalls nítids es pinten mentrestant, en un fil a part */
    ask(lat,lon){shown=0;const me={};job=me;fly=null;spin=1;sLon=lon+rnd(90,270);city={v:geoV(lat,lon),lat,lon};seats.forEach(s=>{s.at=null;s.a.pose('');untag(s)});
      (async()=>{for(let i=0;i<cuts.length;i++)cuts[i].ok=0;for(let i=0;i<cuts.length;i++){const m=cuts[i],d=WD.cut[i],w=2400,h=1600,k=w/d,la=clamp(lat+h/k/2,-90,90),lo=lon-d/2,im=await WD.paint(w,h,lo,la,k);if(job!==me||CUR!==st)return;
        const t=WD.tex(im),old=m.material.map;m.material.map=t;if(!old)m.material.needsUpdate=true;else old.dispose();R.initTexture(t);m.geometry.dispose();m.geometry=new THREE.SphereGeometry(1,64,48,(lo+180)*Math.PI/180,d*Math.PI/180,(90-la)*Math.PI/180,h/k*Math.PI/180);m.ok=1}})().catch(e=>console.warn(e))},
    /* d'un sol cop: surten l'agulla, els logos on ha marcat cadascú (Map jugador → {ll:[lat,lon],txt}) i les línies, i la càmera s'acosta a la ciutat
       fins que hi caben els que han marcat a menys de 3.000 km; els altres surten de la pantalla. Si algú ha anat molt a prop, el zoom s'acosta més perquè es vegi per quant ha fallat (sempre hi caben els de menys de 1.000 km) */
    reveal(m,ms){shown=1;let w=0,mn=9;m.forEach((q,p)=>{const s=of.get(p);s.v0=geoV(...q.ll);s.at=1;s.on=s.v=s.ox=s.oy=0;untag(s);s.tag=tag(q.txt,{h:.034*2*TN});near.add(s.tag);
        const a=city.v.angleTo(s.v0);mn=Math.min(mn,a);if(a<.48)w=Math.max(w,a,.02)});w=Math.min(w,Math.max(.16,mn*10));to(city.v,altOf(w||.25),ms)}}}

/* =============== ATURA EL TEMPS =============== */
/* cadascú dalt d'una torre amb el seu cronòmetre: al segon 3 baixa la persiana i s'ha de comptar de cap */
const DIG=new Map();
function digit(ch,c){const key=ch+c;if(DIG.has(key))return DIG.get(key);const cv=document.createElement('canvas');cv.width=170;cv.height=300;DIG.set(key,cv);const g=cv.getContext('2d',{willReadFrequently:true})/* com el marcador on es copien: si no, a cada fotograma s'havien de tornar a llegir de la gràfica */,SG={0:63,1:6,2:91,3:79,4:102,5:109,6:125,7:7,8:127,9:111,' ':0},W=84,H=104,q=11,x=40,y=40,
    hs=(x,y)=>{g.beginPath();g.moveTo(x+4,y);g.lineTo(x+4+q,y-q);g.lineTo(x+W-4-q,y-q);g.lineTo(x+W-4,y);g.lineTo(x+W-4-q,y+q);g.lineTo(x+4+q,y+q);g.fill()},vs=(x,y)=>{g.beginPath();g.moveTo(x,y+4);g.lineTo(x+q,y+4+q);g.lineTo(x+q,y+H-4-q);g.lineTo(x,y+H-4);g.lineTo(x-q,y+H-4-q);g.lineTo(x-q,y+4+q);g.fill()},
    on=o=>{g.fillStyle=o?c:'rgba(255,255,255,.055)';g.shadowColor=c;g.shadowBlur=o?22:0};
  if(ch===','){on(1);g.fillRect(x-5,y+2*H-8,20,20)}else{const m=SG[ch];[()=>hs(x,y),()=>vs(x+W,y),()=>vs(x+W,y+H),()=>hs(x,y+2*H),()=>vs(x,y+H),()=>vs(x,y),()=>hs(x,y+H)].forEach((f,i)=>{on(m>>i&1);f()})}return cv}
/* tres rondes, sempre de 5 a 10 segons; l'última, amb decimals (ho vol en Jan). Se suma l'error, 3 s per ronda com a màxim */
const ATURA={R:[{bot:900},{bot:900},{bot:1300,dec:1}],MAX:3};
async function atura(list){
  const THREE=T(),kit=K(),n=list.length,NR=MG3D.q<1?1:ATURA.R.length,SP=3.7,st=stage({shadow:16,sky:'#8fd8f7',fov:28,sun:[-9,24,22]}),{S,C}=st,fx=sparks(S),f2=v=>v.toFixed(2).replace('.',',');
  beach(S);{const P=kit.Part();P.add(cyl(24,24.4,.4,72),'#e8b56a',[0,-.2,-2]);P.add(cyl(18,18,.06,72),'#ff7a59',[0,.01,-2]);P.add(cyl(17.2,17.2,.07,72),'#fff3d8',[0,.02,-2]);S.add(P.mesh())}
  const sq=a=>1/Math.pow(Math.pow(Math.abs(Math.cos(a)),8)+Math.pow(Math.abs(Math.sin(a)),8),1/8);
  /* teló de vellut: dues meitats amb plecs de debò, que s'arruguen als costats quan és obert, i una faldilla a dalt */
  const vel=(w,h,nf,am,hem)=>{const nx=nf*10,ny=14,p=[],k=[],ix=[],lo=new THREE.Color('#6d0c22'),hi=new THREE.Color('#d92a48'),au=new THREE.Color('#ffc93c'),ad=new THREE.Color('#c98a1c'),q=new THREE.Color();
      for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const u=i/nx,v=j/ny,s=Math.sin(u*nf*TAU+Math.sin(v*2+u*9)*.25),H=h(u);p.push(u*w,-v*H,s*am*(.5+.5*v));const g=v*H>H-hem;q.copy(g?ad:lo).lerp(g?au:hi,.5+.5*s);k.push(q.r,q.g,q.b)}
      for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+nx+1;ix.push(a,b,a+1,b,b+1,a+1)}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(k,3));g.setIndex(ix);g.computeVertexNormals();return g},
    vm=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.62,side:THREE.DoubleSide}),half=vel(1.4,()=>2.2,6,.085,.16),fald=vel(2.76,u=>.34+.2*Math.abs(Math.sin(u*Math.PI*5)),15,.04,.07);
  const tw=list.map((p,i)=>{const g=new THREE.Group(),P=kit.Part(),col=p.color||'#3a86ff',x=(i-(n-1)/2)*SP;g.position.x=x;
    P.add(kit.loft([[0,1.5,1.2],[.2,1.5,1.2],[.26,1.36,1.06],[3,1.36,1.06],[3.06,1.5,1.2],[3.26,1.5,1.2],[3.27,.1,.1]],{seg:44,sub:1,mod:sq}),(a,y)=>y<.23||y>3.03?'#ffc93c':col);P.add(box(2.34,1.7,.16),'#1f2d3d',[0,1.66,1.06]);P.add(cyl(.07,.07,2.9,14),'#ffc93c',[0,2.98,1.42],{r:[0,0,Math.PI/2]});for(const s of[-1,1])P.add(kit.ball(14,10),'#ffc93c',[s*1.5,2.98,1.42],{s:.14});S.add(g);g.add(P.mesh());
    const c=document.createElement('canvas');c.width=512;c.height=340;const cx=c.getContext('2d',{willReadFrequently:true}),tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.generateMipmaps=false;tex.minFilter=THREE.LinearFilter;const d=new THREE.Mesh(new THREE.PlaneGeometry(2.14,1.42),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}));d.position.set(0,1.66,1.15);g.add(d);
    const f=new THREE.Mesh(fald,vm);f.position.set(-1.38,2.98,1.56);f.castShadow=true;g.add(f);
    const cu=[-1,1].map(s=>{const q=new THREE.Mesh(half,vm);q.position.set(s*1.34,2.92,1.36+(s>0?.05:0));q.castShadow=true;g.add(q);return q}),qm=tag('?',{bg:'#ffc93c',h:1});qm.position.set(0,1.66,1.7);qm.w=qm.scale.x;g.add(qm);
    const b=button();b.position.set(.55,3.27,.62);g.add(b);const lm=new THREE.Mesh(kit.ball(14,10),new THREE.MeshBasicMaterial({color:'#ff3b45',toneMapped:false}));lm.scale.setScalar(.17);lm.position.set(-.85,3.42,.8);g.add(lm);
    const a=actor(g,A.charOf(p),{bare:1});a.g.scale.setScalar(1.05);a.g.position.set(0,3.27,-.25);const nm=tag(p.name,{bg:col,col:'#fff',h:.62});nm.position.set(0,.33,1.5);g.add(nm);
    return{p,g,cx,tex,d,cu,qm,sw:9,b,lm,a,x,nm,bot:null,res:null,tot:0,hit:9,jump:9,shut:0,want:0,txt:''}}),of=new Map(tw.map(t=>[t.p,t]));
  const dial=(t,s,col)=>{const k=s==null?'':f2(s);if(t.txt===k+(col||''))return;t.txt=k+(col||'');const g=t.cx;g.fillStyle='#0b1016';g.fillRect(0,0,512,340);
    /* marcador digital de set segments: els apagats es veuen molt fluixos. Cada xifra es dibuixa un sol cop i després es copia
       (la resplendor, feta a cada fotograma i per a cada jugador, encallava la pantalla) */
    const c=col||'#ff4b3e',str=s==null?'0,00':k,W=84,w=[...str].reduce((a,q)=>a+(q===','?40:W+42),-42),z=Math.min(1.3,430/w);let x=(512-w*z)/2;for(const ch of str){g.drawImage(digit(ch,c),x-40*z,170-144*z,170*z,300*z);x+=(ch===','?40:W+42)*z}t.tex.needsUpdate=true};
  /* mentre el temps corre, tots els marcadors ensenyen la mateixa imatge: es dibuixa un sol cop i així pot canviar a cada fotograma sense encallar-se */
  const live={txt:null};{const c=document.createElement('canvas');c.width=512;c.height=340;live.cx=c.getContext('2d',{willReadFrequently:true});live.tex=new THREE.CanvasTexture(c);live.tex.colorSpace=THREE.SRGBColorSpace;live.tex.generateMipmaps=false;live.tex.minFilter=THREE.LinearFilter}
  const own=(t,s,col)=>{dial(t,s,col);t.d.material.map=t.tex};dial(live,null);tw.forEach(t=>t.d.material.map=live.tex);
  let tt=0;const tick=dt=>{tt+=dt;tw.forEach(t=>{const m=t.a.m;t.a.ph+=dt;t.hit+=dt;t.jump+=dt;m.spr.act=t.hit<HIT?press(t.hit):null;t.b.cap.position.y=.14-(t.dn&&t.hit>.16?.11:0);const j=t.jump<2.2?Math.abs(Math.sin(t.jump*Math.PI*2.2))*.8:0;m.spr.air=j>.02?.35:0;t.a.g.position.y=3.27+j;m.anim(t.a.ph,0);
      t.shut+=clamp(t.want-t.shut,-dt*2.6,dt*4.2);
      /* es tanca de cop i el vellut es gronxa una mica; en obrir-se, els plecs queden arrugats als costats */
      if(t.shut>=1)t.sw+=dt;else t.sw=0;const e=ease(t.shut),w=t.shut>=1?Math.exp(-t.sw*5)*Math.sin(t.sw*22):0;t.cu.forEach((q,i)=>{q.scale.set((i?-1:1)*(lerp(.09,1,e)-w*.03),1+w*.012,lerp(1.5,1,e)*(1+w*.5))});
      const k=clamp((t.shut-.8)*5,0,1);t.qm.visible=k>0;t.qm.scale.set(t.qm.w*k*(1+w*.2),k*(1+w*.2),1)});fx.step(dt);
    const H=Math.max(9.9,(n*SP+1.2)*st.H/st.W),D=H/2/Math.tan(C.fov*Math.PI/360);C.position.set(0,H/2-.2,D);C.lookAt(0,H/2-.65,0);st.render()}; /* una mica avall: els noms tocaven la vora de la pantalla */
  const tgt=v=>String(v).replace('.',','),r2=v=>Math.round(v*100)/100,seen=[];
  for(let r=0;r<NR;r++){const Q=ATURA.R[r],fi=r===NR-1,key=int(1,1e9);let TG;do{TG=Q.dec?int(51,100)/10:int(5,11)}while(seen.includes(TG)||(Q.dec&&TG%1===0));seen.push(TG);
    tw.forEach(t=>{t.res=null;t.dn=0;t.hit=t.jump=9;t.want=0;t.bot=t.p.bot?TG*1000+(Math.random()+Math.random()-1)*Q.bot:null;t.lm.material.color.set('#ff3b45');t.a.pose('');t.d.material.map=live.tex});dial(live,null);
    const sign=st.add(`<div class="pill" style="left:50%;top:14px;transform:translateX(-50%);font-size:clamp(26px,3.4vw,52px);padding:8px 34px;gap:14px;white-space:nowrap">${NR>1?`<small style="font-size:.55em;opacity:.7">Ronda ${r+1} de ${NR}</small>`:''}<span>Atureu el temps a <span style="color:#ff3b45">${tgt(TG)} s</span></span></div>`);
    A.mgAll(list,{g:'msg',msg:'Atura el temps a '+tgt(TG)+' s · prepara\'t!'});await play(1800,tick);await count(st,tick);
    /* ningú no ha de saber quan prem cadascú: ni so, ni llum, ni gest fins que tothom ha acabat */
    const go=performance.now();A.mgAll(list,{g:'stopwatch',target:TG,k:key});A.listen((p,d)=>{const t=of.get(p),v=Array.isArray(d.v)&&d.v[1]===key?+d.v[0]:0;if(d.a==='swstop'&&t&&t.res==null&&v>0&&v<=performance.now()-go+250)t.res=v});let cov=false;
    await play((TG+ATURA.MAX)*1000+400,dt=>{const ms=performance.now()-go;tw.forEach(t=>{if(t.bot!=null&&t.res==null&&ms>=t.bot)t.res=Math.round(t.bot)});if(!cov||tw.some(t=>t.shut<1))dial(live,ms/1000);if(!cov&&ms>=3000){cov=true;A.sfx('whoosh');tw.forEach(t=>t.want=1)}tick(dt);return tw.some(t=>t.res==null)});
    A.stop();tw.forEach(t=>{t.want=1;if(t.res!=null){t.dn=1;t.hit=0;t.lm.material.color.set('#4be05c')}});A.sfx('hop');A.mgAll(list,{g:'msg',msg:'Objectiu: '+tgt(TG)+' s · mira la tele!'});await play(900,tick);
    /* els telons s'obren un a un: del que s'ha equivocat més al que ho ha clavat */
    tw.forEach(t=>{t.diff=t.res==null?99:r2(Math.abs(t.res/1000-TG));t.er=Math.min(ATURA.MAX,t.diff);t.tot=r2(t.tot+t.er);if(!r&&t.res!=null)t.p.mgRec={v:Math.round(Math.abs(t.res/1000-TG)*1000)/1000}});
    const ord=[...tw].sort((a,b)=>a.diff-b.diff);for(const t of[...ord].reverse()){const w=t===ord[0]&&t.res!=null;if(w){A.sfx('ready');await play(700,tick)}own(t,t.res==null?null:t.res/1000,t.diff<.3?'#4dff7c':t.diff<1?'#ffd23c':'#ff4b3e');t.want=0;t.a.pose(w?'win':t.diff<.6?'':'sad');A.sfx(w?'good':'hop');if(w){t.jump=0;fx.burst(t.x,6.4,.6,60)}
      /* error que porta, sobre el cap */
      if(t.q)t.g.remove(t.q);t.q=tag((r?'Total: ':'')+f2(t.tot)+' s',{bg:'#fff8e8',h:.6});t.q.position.set(0,6.75,.3);t.g.add(t.q);
      A.mg(t.p,{g:'msg',msg:(t.res==null?`No has premut: comptes ${ATURA.MAX} s d'error.`:`Has parat a ${f2(t.res/1000)} s. Error: ${f2(t.diff)} s${t.diff>ATURA.MAX?` (compten ${ATURA.MAX})`:''}.`)+(r?` En total, ${f2(t.tot)} s`:'')});
      await play(w?(fi?2400:2600):fi?850:500,tick)}
    sign.remove()}
  const L=[...tw].sort((a,b)=>a.tot-b.tot);L.forEach((t,i)=>{t.a.pose(i?(i===n-1?'sad':''):'win');t.p.mgLabel=t.p.mgRes=f2(t.tot)+' s'});L[0].jump=0;
  await results(st,onlyOrder(L.map(t=>t.p),p=>p.mgRes+' d\'error'),4000,tick);return L.map(t=>t.p)}

/* =============== MEMORY =============== */
/* parelles: 2 seguides com a molt i passa el torn; la d'or val 2 punts. A la prova, poques cartes i només tiren les persones */
let MEMK=0;
async function memory(list){
  const THREE=T(),kit=K(),n=list.length,prac=MG3D.q<1,OR='👑',MAX=prac?1:2,SECS=7,hum=list.filter(p=>!p.bot),ord=prac&&hum.length?hum:list,NP=prac?4:n<=2?8:n<=4?10:12,pu=v=>v+(v===1?' punt':' punts'),FACES=A.shuffle(['🐶','🐱','🦊','🐸','🐵','🐧','🦁','🐼','🐙','🦄','🐝','🐢','🍕','🍉','⚽','🎸','🚀','🌵','🍩','🎈','🐳','🦖','🍓','🎩','🐞','🌈','🍔','🎲','🦒','🐘','🦋','🍒','🍦','🏀','🚲','⭐','🦀','🍄','🌻','🐨']).slice(0,NP-1).concat(OR),N=NP*2,ROWS=prac?2:4,COLS=N/ROWS,CW=2.35,CH=1.75,GP=.2;
  const st=stage({shadow:15,sky:'#8fd8f7',fov:26,sun:[-9,24,22]}),{S,C}=st,fx=sparks(S),pts=new Map(list.map(p=>[p,0])),par=new Map(pts),seen=new Map();beach(S);
  {const P=kit.Part(),w=COLS*CW+(COLS+1)*GP,h=ROWS*CH+(ROWS+1)*GP;P.add(cyl(24,24.4,.4,72),'#e8b56a',[0,-.2,-2]);P.add(cyl(18,18,.06,72),'#ff7a59',[0,.01,-2]);P.add(cyl(17.2,17.2,.07,72),'#fff3d8',[0,.02,-2]);P.add(box(w+.7,h+.7,.4),'#ffc93c',[0,3.25+h/2,-1.5]);P.add(box(w+.1,h+.1,.2),'#1f6f78',[0,3.25+h/2,-1.36]);for(const s of[-1,1])P.add(box(.6,4,.4),'#8a5a35',[s*w*.36,1.6,-1.7]);S.add(P.mesh())}
  const rr=(()=>{const s=new THREE.Shape(),a=CW/2,b=CH/2,r=.22;s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);return new THREE.ExtrudeGeometry(s,{depth:.14,bevelEnabled:false}).translate(0,0,-.07)})(),pg=new THREE.PlaneGeometry(CW-.2,CH-.2);
  const bt=canvasTex(256,192,(g,w,h)=>{g.fillStyle='#e8484f';g.fillRect(0,0,w,h);g.fillStyle='rgba(255,255,255,.16)';for(let i=-4;i<14;i++){g.save();g.translate(i*36,0);g.rotate(.5);g.fillRect(0,-100,14,420);g.restore()}g.fillStyle='#ffd166';g.beginPath();g.arc(w/2,h/2,50,0,7);g.fill();g.fillStyle='#e8484f';g.font='400 72px "Titols"';g.textAlign='center';g.textBaseline='middle';g.fillText('S',w/2,h/2+4)}),bm=new THREE.MeshBasicMaterial({map:bt}),em=new THREE.MeshStandardMaterial({color:'#fff8e8',roughness:.6}),fm={};
  FACES.forEach(f=>fm[f]=new THREE.MeshBasicMaterial({map:canvasTex(256,192,(g,w,h)=>{g.fillStyle=f===OR?'#ffc93c':'#fffdf6';g.fillRect(0,0,w,h);if(f===OR){g.strokeStyle='#fff3b0';g.lineWidth=16;g.strokeRect(12,12,w-24,h-24)}g.font='130px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(f,w/2,h/2+10)})}));
  const cards=A.shuffle([...FACES,...FACES]).map((f,i)=>{const g=new THREE.Group(),b=new THREE.Mesh(pg,bm),q=new THREE.Mesh(pg,fm[f]),e=new THREE.Mesh(rr,em);e.castShadow=true;b.position.z=.08;q.position.z=-.08;q.rotation.y=Math.PI;g.add(e,b,q);const x=(i%COLS-(COLS-1)/2)*(CW+GP),y=3.25+GP+CH/2+(ROWS-1-Math.floor(i/COLS))*(CH+GP);g.position.set(x,y,-1.1);S.add(g);return{f,g,x,y,up:0,k:0,by:null}});
  const who=list.map((p,i)=>{const g=new THREE.Group(),P=kit.Part(),col=p.color||'#3a86ff',sp=Math.min(3.6,18/n);g.position.set((i-(n-1)/2)*sp,0,1);P.add(cyl(1.05,1.15,.4,32),col,[0,.2,0]);P.add(cyl(1.1,1.1,.08,32),'#fff3d8',[0,.42,0]);g.add(P.mesh());S.add(g);const a=actor(g,A.charOf(p),{bare:1});a.g.scale.setScalar(.92);const s={p,g,a,x:g.position.x,hit:9,jump:9,z:1};s.tg=v=>{if(s.t)g.remove(s.t);s.t=tag(p.name+' · '+v,{bg:col,col:'#fff',h:.52});s.t.position.set(0,.2,1.3);g.add(s.t)};s.tg(0);return s}),of=new Map(who.map(s=>[s.p,s]));
  const pill=st.add('<div class="pill" style="left:14px;top:16px;max-width:15.5vw;box-sizing:border-box;white-space:normal;text-align:center;border-radius:26px;font-size:clamp(18px,2vw,32px);padding:10px 18px"></div>'),left=st.add('<div class="pill" style="right:14px;top:16px;font-size:clamp(16px,1.8vw,28px);padding:8px 18px"></div>');
  let cur=prac?MEMK++%ord.length:Math.floor(Math.random()*n),msg='',lim=0,run=0,ls=9;const tick=dt=>{const p=ord[cur],q0=list.indexOf(p);cards.forEach(c=>{c.k+=clamp(c.up-c.k,-dt*3.6,dt*3.6);const q=ease(c.k);c.g.rotation.y=q*Math.PI;if(!c.by)c.g.position.z=-1.1+Math.sin(Math.PI*q)*1.2;else if(c.fly<1){c.fly=Math.min(1,c.fly+dt/.8);const u=ease(c.fly),w=of.get(c.by);c.g.position.set(lerp(c.x,w.x,u),lerp(c.y,2.2,u)+Math.sin(Math.PI*u)*1.2,lerp(-1.1,1.8,u));c.g.scale.setScalar(1-u*.85);if(c.fly===1){c.g.visible=false;fx.burst(w.x,2.6,1.6,14)}}});
    who.forEach((s,i)=>{s.hit+=dt;s.jump+=dt;s.a.ph+=dt;s.z+=((i===q0?1.7:.5)-s.z)*Math.min(1,dt*6);s.g.position.z=s.z;s.a.m.spr.act=s.hit<HIT?press(s.hit):null;s.a.g.position.y=.46+(s.jump<1.3?Math.abs(Math.sin(s.jump*Math.PI*2.3))*.6:i===q0?Math.abs(Math.sin(s.a.ph*4))*.08:0);s.a.m.anim(s.a.ph,0)});
    const rs=lim?Math.ceil((lim-performance.now())/1000):9,t=msg||'Torn de '+p.name+(rs<=3?' · '+Math.max(0,rs):'');if(rs<=3&&rs>0&&rs!==ls)A.sfx('tick');ls=rs;if(pill.textContent!==t)pill.textContent=t;pill.style.background=msg?'#ffd166':rs<=3?'#ff8a7a':'#fff8e8';fx.step(dt);const H=Math.max(13,17.5*st.H/st.W),D=H/2/Math.tan(C.fov*Math.PI/360);C.position.set(0,H/2-.45,D);C.lookAt(0,H/2-1.1,0);st.render()}; /* el cartell de qui juga (surt endavant) ha de cabre sencer a baix */
  const rest=()=>cards.map((c,i)=>i).filter(i=>!cards[i].by);
  while(cards.some(c=>!c.by)){const p=ord[cur],s=of.get(p),nx=ord[(cur+1)%ord.length],picks=[],free=()=>rest().filter(i=>!picks.includes(i));left.textContent='Queden '+rest().length/2;s.a.pose('');
    /* el tauler del mòbil: sel són les cartes destapades ara. Sense «n»: és el número de missatge (send, a game.js) */
    const tauler=(hd,secs)=>A.mg(p,{g:'mem',cols:COLS,rows:ROWS,hd,secs,or:OR,pu:pu(pts.get(p)),sel:picks.filter(i=>cards[i].up).map(i=>[i,cards[i].f]),done:cards.map(c=>c.by?c.f:'')});
    tauler(run?'Torna a tirar!':'Et toca! Tria una carta',SECS);list.forEach(q=>{if(q!==p)A.mg(q,{g:'msg',msg:(q===nx?'Ets el següent! ':'')+'Juga '+p.name+(prac?'':'. Portes '+pu(pts.get(q)))})});
    A.listen((q,d)=>{if(q===p&&d.a==='pick'){const i=+d.v;if(Number.isInteger(i)&&i>=0&&i<N&&!cards[i].by&&!picks.includes(i)&&picks.length<2)picks.push(i)}});
    for(let k=0;k<2;k++){
      if(p.bot){/* el bot recorda algunes cartes vistes */const kn=[...seen].filter(([i])=>!cards[i].by&&!picks.includes(i));let c=null;
        if(k){const m=kn.find(([i,f])=>f===cards[picks[0]].f);if(m&&Math.random()<.7)c=m[0]}else{const q=kn.find(([i,f])=>kn.some(([j,g])=>j!==i&&g===f));if(q&&Math.random()<.6)c=q[0]}
        if(c==null){const fr=free(),nw=fr.filter(i=>!seen.has(i));c=pick(nw.length?nw:fr)}await play(750,tick);picks.push(c)}
      else{lim=performance.now()+SECS*1000;await play(SECS*1000,dt=>{tick(dt);return picks.length<=k});lim=0}
      if(picks.length<=k){picks.push(pick(free()));msg='Temps! Carta a l\'atzar'}const i=picks[k];s.hit=0;cards[i].up=1;seen.set(i,cards[i].f);A.sfx('tick');if(!k&&!p.bot)tauler('Ara, la parella!',SECS);await play(msg?900:330,tick);msg=''}
    A.stop();await play(350,tick);const[a,b]=picks.map(i=>cards[i]);
    if(a.f===b.f){a.by=b.by=p;a.fly=b.fly=0;const v=a.f===OR?2:1;pts.set(p,pts.get(p)+v);par.set(p,par.get(p)+1);run++;const mes=cards.some(c=>!c.by),pas=mes&&run>=MAX;A.sfx('good');if(v>1){A.sfx('ready');fx.burst(a.x,a.y,.2,50);fx.burst(b.x,b.y,.2,50)}msg=(v>1?'Parella d\'or! +2. ':'Parella! ')+(!mes?'':pas?(MAX>1?'2 seguides: passa el torn':'Passa el torn'):p.name+' torna a tirar');tauler(v>1?'Parella d\'or! +2 punts':'Parella! +1 punt');s.a.pose('win');s.jump=0;await play(v>1||pas?1900:1250,tick);s.tg(pts.get(p));s.a.pose('');msg='';if(pas){run=0;cur=(cur+1)%ord.length}}
    else{run=0;tauler('No fan parella');A.sfx('bad');msg='No! Passa el torn';s.a.pose('sad');await play(2300,tick);/* destapades prou estona per memoritzar-les */a.up=b.up=0;await play(350,tick);s.a.pose('');msg='';cur=(cur+1)%ord.length}}
  const fin=[...list].sort((a,b)=>pts.get(b)-pts.get(a));of.get(fin[0]).a.pose('win');of.get(fin[0]).jump=0;fin.forEach(p=>p.mgLabel=p.mgRes=pu(pts.get(p)));
  fin.forEach(p=>{const l=fin.findIndex(q=>pts.get(q)===pts.get(p))+1,k=par.get(p),e=fin.filter(q=>pts.get(q)===pts.get(p)).length>1;A.mg(p,{g:'msg',msg:k+(k===1?' parella':' parelles')+', '+pu(pts.get(p))+'.'+(prac?'':(e?' Empat al lloc ':' Lloc ')+l+' de '+n)})});
  await results(st,onlyOrder(fin),3400,tick);return fin}

/* =============== LA MÀQUINA DE GANXO: un contra tots. El sol porta el ganxo i els altres són els peluixos de dins, que corren perquè no els agafi =============== */
/* HX, HZ: meitat de l'amplada i de la fondària; Y: alçada del ganxo; SP: metres per segon dels peluixos; VG: del ganxo; VJ: del ganxo amb el joystick a fons; FRE: quant frena empènyer peluixos; R: fins on agafa, segons quants n'hi ha a dins;
   sense límit d'intents, només el temps (ho vol en Jan); CAU: segons que triga a caure; CX, CZ: mida del forat dels premis (cantonada de davant a l'esquerra) */
const GANXO={HX:7.6,HZ:4.1,Y:8.3,SECS:40,SP:3.9,VG:7.5,VJ:6.2,FRE:.6,R:[1.3,1.3,.95,1.2,1.28,1.36],CAU:.5,CX:2.5,CZ:2.3};
/* qui juga sol: qui ha caigut a la casella (p.mgSol) o, a la sala de proves, un cop cadascú (amb un sol mòbil, un cop tu i un cop un bot). A l'enllaç, &soc=peluix o &soc=ganxo fixa el paper de qui juga amb mòbil */
let SOLN=0;const solOf=list=>{let s=list.find(p=>p.mgSol);if(!s){const h=list.filter(p=>!p.bot),b=list.filter(p=>p.bot),soc=new URLSearchParams(location.search).get('soc'),L=soc==='peluix'&&b.length?b:h.length>1||soc==='ganxo'&&h.length?h:[...h,...b.slice(0,1)];s=L[SOLN++%L.length];s.mgSol=1}return s};
/* caputxa de peluix: orelles d'ós, costura al mig i l'etiqueta del color del jugador */
function peluix(a,col){const f=a.m.head;if(!f||!f.g)return;const THREE=T(),kit=K(),P=kit.Part(),h=f.hat||{y:0,s:1},C='#c98d5b',L='#f0cfa4';
  P.add(new THREE.SphereGeometry(1,24,12,0,TAU,0,Math.PI/2),C,[0,.34,-.05],{s:[1.13,.9,1.13]});P.add(kit.tube(Array.from({length:25},(_,k)=>{const q=k/24*TAU;return[Math.cos(q)*1.12,.35,Math.sin(q)*1.12-.05,.12]}),{seg:8}),L);
  for(const s of[-1,1]){P.add(kit.ball(16,12),C,[s*.78,1.12,-.05],{s:[.4,.4,.22]});P.add(kit.ball(12,9),L,[s*.78,1.12,.12],{s:[.24,.24,.1]})}
  for(let i=0;i<5;i++){const q=.32+i*.26;P.add(box(.24,.05,.05),'#6b4226',[0,.34+Math.sin(q)*.92,Math.cos(q)*1.15-.05],{r:[-q,0,0]})}
  P.add(box(.5,.62,.07),'#ffffff',[1.2,.02,-.1],{r:[0,Math.PI/2,.18]});P.add(box(.4,.36,.09),col,[1.2,-.04,-.1],{r:[0,Math.PI/2,.18]});
  const m=P.mesh();m.scale.setScalar(h.s);m.position.y=h.y;f.g.add(m)}
/* els peluixos de veritat: ós, conill i ànec, asseguts. El cos és clar perquè cada un agafa el seu color */
function ninotG(k){const kit=K(),P=kit.Part(),b=kit.ball(18,13),s8=kit.ball(10,8),A='#ffffff',B='#fff3df',D='#2b2430';
  P.add(b,A,[0,.42,0],{s:[.46,.44,.42]});P.add(b,B,[0,.42,.2],{s:[.3,.3,.26]});P.add(b,A,[0,1.08,.04],{s:[.44,.4,.4]});
  for(const s of[-1,1]){P.add(s8,D,[s*.16,1.14,.41],{s:[.055,.07,.04]});P.add(b,A,[s*.3,.14,.42],{s:[.17,.17,.26]});P.add(s8,B,[s*.3,.15,.66],{s:[.11,.12,.04]});P.add(b,A,[s*.48,.56,.12],{s:[.13,.26,.14],r:[-.4,0,s*.5]})}
  if(k===0){for(const s of[-1,1]){P.add(b,A,[s*.33,1.42,0],{s:[.16,.16,.1]});P.add(s8,B,[s*.33,1.42,.08],{s:[.09,.09,.05]})}P.add(b,B,[0,1,.38],{s:[.18,.14,.12]});P.add(s8,D,[0,1.05,.5],{s:[.06,.045,.04]})}
  else if(k===1){for(const s of[-1,1]){P.add(b,A,[s*.17,1.72,-.02],{s:[.12,.4,.09],r:[0,0,-s*.14]});P.add(s8,'#ffc9d6',[s*.17,1.72,.06],{s:[.06,.28,.04],r:[0,0,-s*.14]})}P.add(s8,'#ff8fab',[0,1.03,.44],{s:[.06,.045,.04]});P.add(b,B,[0,.3,-.42],{s:.15})}
  else{P.add(b,'#ffab2e',[0,1,.46],{s:[.2,.07,.2]});P.add(cone(.09,.26,8),A,[0,1.55,0],{r:[-.4,0,0]});P.add(cone(.15,.36,8),A,[0,.42,-.48],{r:[-1.9,0,0]})}
  return P.mesh()}
async function ganxo(list){
  const THREE=T(),kit=K(),{HX,HZ,Y,CX,CZ,SECS}=GANXO,PR0=MG3D.q<1,sol=solOf(list),pel=list.filter(p=>p!==sol),n=pel.length,RA=GANXO.R[n]||1.4,SC=sol.color||'#ff5a5f',
    st=stage({shadow:13,sky:'#2a1f55',fov:32,flat:1,sun:[-7,24,13]}),{S,C}=st,fx=sparks(S);
  /* ---- la fira de nit, al darrere: un sol quadre de llums desenfocats ---- */
  {const m=new THREE.Mesh(new THREE.PlaneGeometry(90,45),new THREE.MeshBasicMaterial({toneMapped:false,map:canvasTex(1024,512,(g,w,h)=>{const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#1d1547');q.addColorStop(.6,'#4a2f7d');q.addColorStop(1,'#8a4a8f');g.fillStyle=q;g.fillRect(0,0,w,h);
      for(let i=0;i<70;i++){const x=rnd(0,w),y=rnd(h*.1,h),r=rnd(6,26),c=pick(['255,201,60','255,120,140','120,200,255','255,240,200']),k=g.createRadialGradient(x,y,r*.6,x,y,r);k.addColorStop(0,`rgba(${c},${rnd(.12,.34)})`);k.addColorStop(1,`rgba(${c},0)`);g.fillStyle=k;g.beginPath();g.arc(x,y,r,0,7);g.fill()}})}));m.position.set(0,2,-22);S.add(m)}
  /* ---- la màquina: terra encoixinat, moble vermell, vidres i rail ---- */
  {const t=canvasTex(256,256,(g,w)=>{g.fillStyle='#ffe3c2';g.fillRect(0,0,w,w);const q=g.createRadialGradient(128,128,10,128,128,150);q.addColorStop(0,'rgba(255,255,255,.75)');q.addColorStop(1,'rgba(240,170,120,.4)');g.fillStyle=q;g.fillRect(0,0,w,w);g.strokeStyle='rgba(206,122,84,.55)';g.lineWidth=7;g.strokeRect(0,0,w,w);g.fillStyle='#e8795a';for(const a of[0,w])for(const b of[0,w]){g.beginPath();g.arc(a,b,15,0,7);g.fill()}});
    t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(8,4.3);const m=new THREE.Mesh(new THREE.PlaneGeometry(HX*2,HZ*2),new THREE.MeshStandardMaterial({map:t,roughness:.95}));m.rotation.x=-Math.PI/2;m.receiveShadow=true;S.add(m)}
  const V0='#e23d4b',V1='#a81f38',OR='#ffc93c',TOP=Y+2.1;
  {const P=kit.Part(),fx0=HX+.35,fz=HZ+.35;
    P.add(box(HX*2+1.6,3,.7),V0,[0,-1.45,fz],{});P.add(box(HX*2+1.6,.22,.8),OR,[0,.08,fz]);for(const s of[-1,1]){P.add(box(.7,3,HZ*2+.9),V1,[s*fx0,-1.45,0]);P.add(box(.7,.22,HZ*2+.9),OR,[s*fx0,.08,0]);
      P.add(box(.62,TOP+.2,.62),V0,[s*fx0,TOP/2,fz]);P.add(box(.5,TOP+.2,.5),V1,[s*fx0,TOP/2,-fz]);P.add(box(.5,.5,HZ*2+.6),V1,[s*fx0,TOP,0])}
    P.add(box(HX*2+1.2,.42,.5),V1,[0,.05,-fz]);P.add(box(HX*2+1.2,.6,.5),V1,[0,TOP,-fz]);P.add(box(HX*2+1.6,1.15,.7),V0,[0,TOP+.25,fz]);
    /* forat dels premis: brocal groc i fons fosc */
    const x=-HX+CX/2,z=HZ-CZ/2;P.add(box(CX,.55,.16),OR,[x,.27,z-CZ/2]);P.add(box(.16,.55,CZ),OR,[x+CX/2,.27,z]);
    const m=P.mesh();m.receiveShadow=true;S.add(m);const f=new THREE.Mesh(new THREE.PlaneGeometry(CX,CZ),new THREE.MeshBasicMaterial({color:'#2a1030'}));f.rotation.x=-Math.PI/2;f.position.set(x,.03,z);S.add(f);
    const fl=new THREE.Mesh(new THREE.ConeGeometry(.42,.8,3),new THREE.MeshBasicMaterial({color:OR}));fl.rotation.set(Math.PI,0,0);fl.position.set(x,1.4,z);S.add(fl);st.fl=fl;
    /* vidre del darrere i reflexos al del davant */
    const gm=new THREE.MeshBasicMaterial({color:'#bfe4ff',transparent:true,opacity:.1,depthWrite:false}),bg=new THREE.Mesh(new THREE.PlaneGeometry(HX*2+.6,TOP),gm);bg.position.set(0,TOP/2,-fz);S.add(bg);
    const re=new THREE.Mesh(new THREE.PlaneGeometry(HX*2,TOP),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,map:canvasTex(512,256,(g,w,h)=>{g.fillStyle='rgba(255,255,255,.11)';for(const[a,b]of[[.04,.07],[.125,.02],[.86,.05]]){g.beginPath();g.moveTo((a+.1)*w,0);g.lineTo((a+.1+b)*w,0);g.lineTo((a+b)*w,h);g.lineTo(a*w,h);g.fill()}})}));re.position.set(0,TOP/2,fz);re.renderOrder=5;S.add(re)}
  /* bombetes que corren pel marc */
  const BL=[];{const x=HX+.35,z=HZ+.75;for(let i=0;i<9;i++)BL.push([-x,.9+i*1.02,z]);for(let i=0;i<19;i++)BL.push([-x+i*(2*x/18),TOP+.25,z]);for(let i=8;i>=0;i--)BL.push([x,.9+i*1.02,z])}
  const bl=new THREE.InstancedMesh(kit.ball(12,9),new THREE.MeshBasicMaterial({toneMapped:false}),BL.length),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),V1_=new THREE.Vector3(),V2=new THREE.Vector3(),cA=new THREE.Color('#fff6c8'),cB=new THREE.Color('#e08a1e');
  BL.forEach((p,i)=>{bl.setMatrixAt(i,M.makeScale(.17,.17,.17).setPosition(...p));bl.setColorAt(i,cB)});bl.frustumCulled=false;S.add(bl);
  /* ---- el ganxo ---- */
  const met=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.28,metalness:.25}),G={x:0,z:0,jx:0,jz:0,vx:0,vz:0,y:Y,s:'lliure',t:0,tx:0,tz:0,ob:1,g:new THREE.Group(),dits:[],qui:[],nin:null};
  {const P=kit.Part();P.add(kit.loft([[-.35,.3,.3],[-.2,.52,.52],[.2,.56,.56],[.45,.3,.3],[.8,.16,.16]],{seg:22,sub:3}),'#d7dee8');P.add(cyl(.6,.6,.16,22),V0,[0,.02,0]);const m=P.mesh();m.material=met;G.g.add(m);
    for(let i=0;i<4;i++){const h=new THREE.Group(),d=new THREE.Group(),q=kit.Part();q.add(kit.tube([[0,0,.3,.13],[0,-.35,1,.13],[0,-1.25,1.35,.12],[0,-2.2,1.05,.1],[0,-2.75,.35,.05]],{seg:9,sub:5}),(x,y)=>y<-2.3?'#8894a5':'#e6ebf2');q.add(kit.ball(12,9),'#8894a5',[0,-.35,1],{s:.2});const e=q.mesh();e.material=met;d.add(e);d.position.y=-.1;h.rotation.y=i*Math.PI/2+Math.PI/4;h.add(d);G.g.add(h);G.dits.push(d)}
    G.cab=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,1,8),new THREE.MeshStandardMaterial({color:'#5a6475',roughness:.4}));G.cab.geometry.translate(0,.5,0);S.add(G.cab,G.g);
    const R1=kit.Part();R1.add(box(.42,.3,HZ*2),'#77839a',[0,0,0]);G.rail=R1.mesh();G.rail.position.y=TOP-.1;const R2=kit.Part();R2.add(box(1.3,.6,1.3),V0,[0,0,0]);R2.add(box(1.4,.16,1.4),OR,[0,-.2,0]);G.car=R2.mesh();G.car.position.y=TOP-.35;S.add(G.rail,G.car);
    /* ombra a terra: on caurà. Es torna vermella quan cau */
    G.om=new THREE.Mesh(new THREE.CircleGeometry(RA+.35,40),new THREE.MeshBasicMaterial({color:'#5a2a4a',transparent:true,opacity:.3,depthWrite:false}));G.an=new THREE.Mesh(new THREE.RingGeometry(RA+.2,RA+.4,44),new THREE.MeshBasicMaterial({color:SC,transparent:true,depthWrite:false,toneMapped:false}));for(const[m,y]of[[G.om,.035],[G.an,.045]]){m.rotation.x=-Math.PI/2;m.position.y=y;S.add(m)}}
  /* ---- qui porta el ganxo, enorme, mirant pel vidre del darrere ---- */
  const geg=actor(S,A.charOf(sol),{bare:1}),GS=5;geg.g.scale.setScalar(GS);geg.g.traverse(m=>{m.castShadow=false});
  const mans=b=>b.arms.forEach((a,i)=>{if(!(b.fix&&i))a.rotation.set(-1.95+(geg.pica||0)*.25*Math.sin(tt*22+i*2),0,(i?1:-1)*.42)});geg.m.spr.ball=mans;
  /* ---- peluixos solts: s'empenyen i frenen ---- */
  const NK=3,NT=32,tint=['#ff9fb4','#8fd0ff','#ffd766','#b6e388','#d3b0ff'],nin=[],dins=(x,z,r)=>x<-HX+CX+r&&z>HZ-CZ-r;
  for(let i=0;i<NT;i++){let x,z,k=0;do{x=rnd(-HX+.7,HX-.7);z=rnd(-HZ+.7,HZ-.7)}while(k++<60&&(dins(x,z,.7)||nin.some(o=>Math.hypot(o.x-x,o.z-z)<1.15)));nin.push({x,z,y:0,vx:0,vz:0,vy:0,k:i%NK,a:rnd(-.9,.9),s:rnd(.72,.88),c:new THREE.Color(tint[(i*2+(i/5|0))%5]),r:0})}
  const nm=Array.from({length:NK},(_,k)=>{const m=ninotG(k),L=nin.filter(o=>o.k===k),o=new THREE.InstancedMesh(m.geometry,m.material,L.length);o.castShadow=o.receiveShadow=true;o.frustumCulled=false;L.forEach((q,i)=>o.setColorAt(i,q.c));S.add(o);return{o,L}});
  /* ---- jugadors ---- */
  const cs=pel.map((p,i)=>{const a=actor(S,A.charOf(p)),col=p.color||'#3a86ff',g=a.g,h=i/n*TAU+.6;peluix(a,col);
    const rg=new THREE.Mesh(new THREE.RingGeometry(.62,.82,32),new THREE.MeshBasicMaterial({color:col,toneMapped:false}));rg.rotation.x=-Math.PI/2;rg.position.y=.05;g.add(rg);const nt=tag(p.name,{bg:col,col:'#fff',h:.62});nt.position.y=3.75;g.add(nt);
    return{p,a,g,rg,nt,x:Math.cos(h)*4+.6,z:Math.sin(h)*2,y:0,vy:0,vx:0,vz:0,jx:0,jz:0,yaw:0,s:'dins',v:0,rk:rnd(.16,.42),th:0,wx:0,wz:0,out:0}}),of=new Map(cs.map(c=>[c.p,c])),lliures=()=>cs.filter(c=>c.s==='dins');
  nin.forEach(o=>cs.forEach(c=>{const d=Math.hypot(o.x-c.x,o.z-c.z);if(d<1.1){o.x+=1.2;o.x=Math.min(HX-.6,o.x)}}));
  const raw=(p,m)=>{if(!p.bot&&p.conn&&p.conn.open)try{p.conn.send(Object.assign({t:'gps'},m))}catch(e){}};
  /* ---- marcador ---- */
  st.add(`<div class="scb">${cs.map((c,i)=>`<div class="pill" id="gx${i}" style="font-size:24px">${A.headHTML(c.p,50)}<span></span></div>`).join('')}</div>`);
  st.add(`<div class="pill" id="gxs" style="right:112px;top:20px;font-size:24px;background:${SC};color:#fff">${A.headHTML(sol,54)}<span></span></div>`);
  const hud=()=>{cs.forEach((c,i)=>{const e=$('#gx'+i);if(e){e.lastElementChild.textContent=c.s==='dins'?'':'agafat';e.style.opacity=c.s==='dins'?1:.45}});const e=$('#gxs');if(e)e.lastElementChild.textContent=(n-lliures().length)+' de '+n};
  const avisa=()=>raw(sol,{ga:G.s==='lliure'&&run?1:0,ag:n-lliures().length});
  let tt=0,rt=0,run=false,xoc=0,alegre=0;
  const lim=(x,z)=>[clamp(x,-HX+.9,HX-.9),clamp(z,-HZ+.9,HZ-.9)],
    deixa=()=>{if(!run||G.s!=='lliure')return;G.s='va';G.t=0;avisa()};
  A.listen((p,d)=>{if(p===sol&&d.a==='fire'){[G.tx,G.tz]=[G.x,G.z];deixa();return}const ok=Array.isArray(d.v)&&isFinite(d.v[0])&&isFinite(d.v[1]);if(!ok)return;const c=of.get(p)||(p===sol?G:null);
    if(c&&d.a==='mv'){c.jx=clamp(+d.v[0],-1,1);c.jz=clamp(+d.v[1],-1,1)}});
  /* ---- bots ---- */
  const B={t:1,q:null,ex:0,ez:0,h:0};
  const pensaSol=dt=>{if(G.s!=='lliure')return;const L=lliures();if(!L.length)return;
    if(!B.q||B.q.s!=='dins'){B.q=L.map(c=>[c,Math.hypot(c.x-G.x,c.z-G.z)*.5-L.filter(o=>o!==c&&Math.hypot(o.x-c.x,o.z-c.z)<1.7).length*2.5+rnd(0,2)]).sort((a,b)=>a[1]-b[1])[0][0];B.t=rnd(1.3,3.2);const a=rnd(0,TAU),r=rnd(0,1.1);B.ex=Math.cos(a)*r;B.ez=Math.sin(a)*r;B.h=rnd(.2,.55)}
    const c=B.q;[G.tx,G.tz]=lim(c.x+c.vx*B.h+B.ex,c.z+c.vz*B.h+B.ez);B.t-=dt;if(B.t<=0&&Math.hypot(G.x-G.tx,G.z-G.tz)<.7){B.q=null;deixa()}};
  const pensa=(c,dt)=>{c.th-=dt;const cau=G.s==='cau'||G.s==='va',dx=c.x-G.x,dz=c.z-G.z,d=Math.hypot(dx,dz)||.01;c.al=cau?(c.al||0)+dt:0;
    if(c.th<=0){c.th=rnd(.5,1.3);let k=0;do{c.wx=rnd(-HX+1,HX-1);c.wz=rnd(-HZ+1,HZ-1)}while(k++<20&&(dins(c.wx,c.wz,1)||Math.hypot(c.wx-G.x,c.wz-G.z)<3));c.qt=Math.random()<.22}
    let ax=c.wx-c.x,az=c.wz-c.z;const l=Math.hypot(ax,az)||1;let k=l<.5||c.qt&&d>2.6?0:.75;ax/=l;az/=l;
    if(d<(cau&&c.al>c.rk?3.2:2.1)&&(!cau||c.al>c.rk)){const f=cau?3:1.3;ax+=dx/d*f;az+=dz/d*f;k=cau?1:.85;/* contra la paret, s'escapa de costat */if(Math.abs(c.x)>HX-1.1)az+=(c.z>G.z?1:-1)*1.6;if(Math.abs(c.z)>HZ-1.1)ax+=(c.x>G.x?1:-1)*2.2}
    const q=Math.hypot(ax,az)||1;c.jx=ax/q*k;c.jz=az/q*k};
  /* parets i forat: r és el radi */
  const topa=(o,r)=>{o.x=clamp(o.x,-HX+r,HX-r);o.z=clamp(o.z,-HZ+r,HZ-r);if(dins(o.x,o.z,r)){const a=-HX+CX+r-o.x,b=o.z-(HZ-CZ-r);if(a<b)o.x+=a;else o.z-=b}};
  const fase=(s)=>{G.s=s;G.t=0;G.vx=G.vz=0;avisa()};
  const FX=-HX+CX/2,FZ=HZ-CZ/2;
  const mouG=dt=>{G.t+=dt;const va=(x,z,v)=>{const dx=x-G.x,dz=z-G.z,d=Math.hypot(dx,dz),m=Math.min(d,v*dt);if(d>.001){G.x+=dx/d*m;G.z+=dz/d*m}return d-m<.03};
    if(G.s==='lliure'){if(sol.bot){if(run)va(G.tx,G.tz,GANXO.VG)}else{/* respon també durant el compte enrere: si no, semblava que el joystick no anés. Arrenca i frena de seguida, però sense estrebades */const k=Math.min(1,dt*14);G.vx+=(G.jx*GANXO.VJ-G.vx)*k;G.vz+=(G.jz*GANXO.VJ-G.vz)*k;[G.x,G.z]=lim(G.x+G.vx*dt,G.z+G.vz*dt)}}
    else if(G.s==='va'){if(va(G.tx,G.tz,GANXO.VG)){fase('cau');A.sfx('whoosh')}}
    else if(G.s==='cau'){const k=clamp(G.t/GANXO.CAU,0,1);G.y=lerp(Y,2.85,k*k);if(k===1){xoc=1;A.sfx('cop');fx.burst(G.x,.3,G.z,10,['#ffffff','#ffe3c2','#ffc9d6'],.9);
        G.qui=lliures().filter(c=>c.y<.6&&Math.hypot(c.x-G.x,c.z-G.z)<RA);G.qui.forEach((c,i)=>{c.s='ganxo';c.out=rt;c.k=G.qui.length>1?(i/G.qui.length*TAU):null;c.nt.visible=c.rg.visible=false;c.jx=c.jz=0;A.mg(c.p,{g:'buzz'})});
        G.nin=null;if(!G.qui.length){let b=RA;nin.forEach(o=>{const d=Math.hypot(o.x-G.x,o.z-G.z);if(d<b){b=d;G.nin=o}})}
        fase('tanca');hud()}}
    else if(G.s==='tanca'){G.ob=Math.max(G.qui.length?.62:G.nin?.45:.1,1-G.t/.16);if(G.t>.3){fase('puja');if(G.qui.length){A.sfx('good');alegre=2.2;if(!PR0)G.qui.forEach(c=>A.mg(c.p,{g:'msg',msg:'T\'ha agafat! Mira la tele'}))}else{A.sfx('bad');geg.trist=1.5}}}
    else if(G.s==='puja'){const k=clamp(G.t/(G.qui.length?.75:.6),0,1);G.y=lerp(2.85,Y,ease(k));/* un peluix de veritat rellisca a mig camí */if(G.nin&&G.nin.g&&k>.55){const o=G.nin;o.g=0;o.vy=0;o.vx=rnd(-1,1);o.vz=rnd(-1,1);G.nin=null}else if(G.nin)G.nin.g=1;if(!G.qui.length)G.ob=Math.min(1,G.ob+(k>.5?dt*4:0));if(k===1){if(G.qui.length)fase('porta');else{G.ob=1;B.q=null;fase('lliure')}}}
    else if(G.s==='porta'){if(va(FX,FZ,9.5))fase('obre')}
    else if(G.s==='obre'){G.ob=Math.min(1,.62+G.t*4);if(G.qui.length&&G.t>.08){A.sfx('fall');G.qui.forEach(c=>{c.s='cau';c.vy=0});G.qui=[];hud()}if(G.t>.45){B.q=null;[G.tx,G.tz]=lim(G.x,G.z);fase('lliure')}}};
  const step=dt=>{tt+=dt;if(run)rt+=dt;xoc*=Math.exp(-dt*9);alegre=Math.max(0,alegre-dt);geg.trist=Math.max(0,(geg.trist||0)-dt);
    if(run&&sol.bot)pensaSol(dt);mouG(dt);
    for(const c of cs){if(c.s==='ganxo'){const o=c.k===null?0:.55;c.x=G.x+Math.cos(c.k||0)*o;c.z=G.z+Math.sin(c.k||0)*o;c.y=Math.max(0,G.y-3.05);c.v=0;continue}
      if(c.s==='cau'){c.vy-=22*dt;c.y+=c.vy*dt;if(c.y<-4.5){A.sfx('boing');if(PR0){/* a la prova es torna a caure a dins: ningú no es queda sense joystick */c.s='dins';c.x=G.x>0?rnd(-3,-1):rnd(2,5);c.z=rnd(-2,1);c.y=6;c.vy=0;c.nt.visible=c.rg.visible=true;hud()}else{c.s='fora';c.g.visible=false}}continue}if(c.s==='fora')continue;
      if(run&&c.p.bot)pensa(c,dt);if(c.y>0){c.vy-=22*dt;c.y=Math.max(0,c.y+c.vy*dt);if(!c.y)A.sfx('boing')}const j=Math.min(1,Math.hypot(c.jx,c.jz)),sp=GANXO.SP*(c.fre>0?GANXO.FRE:1),k=Math.min(1,dt*13);c.fre=Math.max(0,(c.fre||0)-dt);
      const w=j>.08;c.vx+=((w?c.jx:0)*sp-c.vx)*k;c.vz+=((w?c.jz:0)*sp-c.vz)*k;c.x+=c.vx*dt;c.z+=c.vz*dt;c.v=Math.hypot(c.vx,c.vz);if(w){const a=Math.atan2(c.jx,c.jz);c.yaw+=Math.atan2(Math.sin(a-c.yaw),Math.cos(a-c.yaw))*Math.min(1,dt*14)}
      for(const o of nin){if(o.g||o.y>.5)continue;const dx=o.x-c.x,dz=o.z-c.z,d=Math.hypot(dx,dz)||.01;if(d<1.02){const m=1.02-d;o.x+=dx/d*m*.8;o.z+=dz/d*m*.8;c.x-=dx/d*m*.2;c.z-=dz/d*m*.2;if(c.v>.6){c.fre=.09;o.vx+=dx/d*c.v*dt*5;o.vz+=dz/d*c.v*dt*5;o.r=Math.min(.35,o.r+dt*3)}}}
      topa(c,.55)}
    const L=lliures();for(let i=0;i<L.length;i++)for(let k=0;k<i;k++){const a=L[i],b=L[k],dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz)||.01;if(d<1.05){const m=(1.05-d)/2/d;a.x-=dx*m;a.z-=dz*m;b.x+=dx*m;b.z+=dz*m;topa(a,.55);topa(b,.55)}}
    for(const o of nin){o.r*=Math.exp(-dt*5);if(o.g){o.x=G.x;o.z=G.z;o.y=Math.max(0,G.y-2.3);continue}if(o.y>0||o.vy){o.vy-=22*dt;o.y+=o.vy*dt;if(o.y<=0){o.y=0;o.vy=0;o.r=.35}}o.vx*=Math.exp(-dt*5);o.vz*=Math.exp(-dt*5);o.x+=o.vx*dt;o.z+=o.vz*dt}
    for(let i=0;i<NT;i++){const a=nin[i];for(let k=0;k<i;k++){const b=nin[k];if(a.g||b.g)continue;const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz)||.01;if(d<1.05){const m=(1.05-d)/2/d;a.x-=dx*m;a.z-=dz*m;b.x+=dx*m;b.z+=dz*m}}if(!a.g)topa(a,.5)}};
  /* ---- dibuix ---- */
  let fi=null;const draw=dt=>{
    G.g.position.set(G.x,G.y,G.z);G.g.rotation.z=clamp((G.lx===undefined?0:(G.x-G.lx)/Math.max(dt,.004))*-.02,-.16,.16)*.35+(G.g.rotation.z||0)*.65;G.lx=G.x;G.dits.forEach(d=>d.rotation.x=lerp(.42,-.2,G.ob));
    G.cab.position.set(G.x,G.y+.7,G.z);G.cab.scale.y=Math.max(.1,TOP-.5-G.y-.7);G.rail.position.x=G.car.position.x=G.x;G.car.position.z=G.z;
    const cau=G.s==='cau'||G.s==='va',ba=G.s==='lliure'||cau;G.om.position.x=G.an.position.x=G.x;G.om.position.z=G.an.position.z=G.z;G.om.visible=G.an.visible=ba||G.s==='tanca';G.om.material.opacity=G.s==='cau'?.55:.28;G.an.material.color.set(cau?'#ff2a3c':SC);G.an.scale.setScalar(cau?1:1+.05*Math.sin(tt*6));
    if(st.fl){st.fl.position.y=1.7+Math.abs(Math.sin(tt*4))*.45;st.fl.visible=G.s==='porta'||G.s==='puja'&&G.qui.length>0}
    nm.forEach(({o,L})=>{L.forEach((q,i)=>{const w=1+q.r*.5;E.set(0,q.a,Math.sin(tt*14+i)*q.r*.4);o.setMatrixAt(i,M.compose(V1_.set(q.x,q.y,q.z),Q.setFromEuler(E),V2.set(q.s*w,q.s*(1-q.r*.7),q.s*w)))});o.instanceMatrix.needsUpdate=true});
    cs.forEach((c,i)=>{const q=c.a.m.spr,p=c.s==='ganxo';if(c.s==='fora')return;let y=c.y;if(fi==='pel'&&c.s==='dins'){y=Math.abs(Math.sin(tt*8+i))*.6;c.a.pose('win')}else c.a.pose(p||c.s==='cau'?'sad':'');
      if(p||c.s==='cau')q.hang=Math.sin(tt*15+i*2)*.9;else delete q.hang;c.g.position.set(c.x,y,c.z);c.g.rotation.set(0,p?Math.sin(tt*3+i)*.5:c.yaw,p?Math.sin(tt*9+i)*.12:0);c.a.step(dt,c.v)});
    /* el gegant segueix el ganxo amb el cos i els ulls */
    {const g=geg.g,win=alegre>0||fi==='sol';geg.gx=lerp(geg.gx||0,G.x*.34,Math.min(1,dt*3));g.position.set(geg.gx,-5.6+(win?Math.abs(Math.sin(tt*9))*.5:0),-HZ-3.6);geg.pose(win?'win':geg.trist>0||fi==='pel'?'sad':'');geg.m.spr.ball=win?null:mans;geg.pica=geg.trist>0||fi==='pel'?1:0;geg.m.spr.look=clamp((G.x-geg.gx)*.09,-.5,.5)||.001;g.rotation.x=.1;geg.step(dt,0)}
    if((tt*7|0)!==st.bk){st.bk=tt*7|0;const f=alegre>0||fi;for(let i=0;i<BL.length;i++)bl.setColorAt(i,(f?st.bk%2:(i+st.bk)%3===0)?cA:cB);bl.instanceColor.needsUpdate=true}
    fx.step(dt);const k=Math.tan(C.fov*Math.PI/360),D=Math.max(6.4/k,(HX+1.05)/k/C.aspect);C.position.set(0,4.6+D*.36+Math.sin(tt*60)*xoc*.12,HZ+D*.93);C.lookAt(0,4.15,0);st.render()};
  const tic=dt=>{step(dt);draw(dt)},wait=ms=>play(ms,tic);
  /* ---- la partida ---- */
  pel.forEach(p=>A.mg(p,{g:'golf'}));A.mg(sol,{g:'ganxo',tot:n,col:SC});hud();
  if(!PR0){const o=title(st,`${A.esc(sol.name)} porta el ganxo!<small>${n>1?'Els altres, correu!':A.esc(pel[0].name)+', corre!'}</small>`);A.sfx('ready');await wait(1900);o();await count(st,tic)}else await wait(500);
  run=true;avisa();const clk=PR0?()=>{}:clock(st);let av=0;/* la prova no s'acaba: tornar-la a començar treia el joystick de sota el dit */
  await play(PR0?1e9:(SECS+12)*1000,dt=>{tic(dt);clk(SECS-rt);if((av+=dt)>1){av=0;avisa()}if(PR0)return;
    /* s'acaba el temps: si el ganxo ja baixava o en porta un, acaba el viatge */const quiet=G.s==='lliure'||G.s==='puja'&&!G.qui.length;return!(rt>=SECS&&quiet||!lliures().length&&!cs.some(c=>c.s==='ganxo'||c.s==='cau'))});
  run=false;A.stop();avisa();const V=lliures(),W=!V.length;fi=W?'sol':'pel';cs.forEach(c=>c.jx=c.jz=0);
  A.mg(sol,{g:'msg',msg:W?'Has guanyat! Mira la tele':'T\'has quedat sense! Mira la tele'});A.mgAll(pel,{g:'msg',msg:W?'Us ha agafat a tots! Mira la tele':'Heu guanyat! Mira la tele'});
  A.sfx('fanfare');{const o=title(st,W?`${A.esc(sol.name)} guanya!<small>${n>1?'Els ha agafat a tots':'Ha agafat '+A.esc(pel[0].name)}</small>`:`${n>1?'Guanyen els peluixos!':A.esc(pel[0].name)+' guanya!'}<small>${V.length===1?A.esc(V[0].p.name)+' s\'ha escapat':'Se n\'han escapat '+V.length}</small>`);await wait(PR0?1500:2600);o()}
  const ag=n-V.length;sol.mgRes=ag+(ag===1?' agafat':' agafats');cs.forEach(c=>c.p.mgRes=c.s==='dins'?'Escapat':'Agafat als '+Math.max(1,Math.round(c.out))+' s');
  const P0=[...cs].sort((a,b)=>(b.s==='dins'?1e9:b.out)-(a.s==='dins'?1e9:a.out)).map(c=>c.p),ord=W?[sol,...P0]:[...P0,sol];ord.forEach(p=>{const w=(p===sol)===W;p.mgLabel=w?'Guanya':'Perd';if(!PR0)p.mgDau=w?[6,6]:[6]});
  await results(st,ord.map(p=>({p,txt:((p===sol)===W?'★ ':'')+p.mgRes,n:(p===sol)===W?1:2})),PR0?1800:4000,tic);return Object.assign(ord,{team:true})}

/* =============== L'ALLAU: un contra tots. El sol, un gegant, tira troncs pels 4 carrils; els altres pugen sols i canvien de carril amb dues fletxes. Quan pugen, ell recula; quan tomba el primer, avança. Si el fan caure al cràter abans de 40 segons, guanyen ells =============== */
/* CY, CB: alçada de la càmera i metres per darrere; TY, TD: on mira; L: metres que se l'ha de fer recular; DG: metres entre el gegant i qui va primer, sempre els mateixos (així hi ha el mateix temps per esquivar a baix que a dalt); LW: amplada d'un carril; AN: pendent; VU: metres per segon pujant, segons quants pugen; VL: dels troncs; VR: de la roca; ENR: metres que es cau; CD: segons entre tronc i tronc, segons quants pugen; PRE: segons que el tronc vola abans de tocar terra */
const ALLAU={L:24,DG:14,LW:2.9,AN:.62,SECS:40,VU:[.9,.9,.77,.76,.72,.71],VL:11,VR:8.5,ENR:6,CD:[1.1,1,.76,.62,.52,.44],PRE:.28,CY:7.4,CB:11.8,TY:2.7,TD:8.5,COL:['#3a86ff','#ffc93c','#2ea84f','#ff6fae']};
async function allau(list){
  const THREE=T(),kit=K(),{L,DG,LW,AN,SECS,VL,VR,ENR,PRE,COL}=ALLAU,PR0=MG3D.q<1,sol=solOf(list),pug=list.filter(p=>p!==sol),n=pug.length,CD=ALLAU.CD[n]||.44,VU=ALLAU.VU[n]||.71,SC=sol.color||'#ff5a5f',HW=LW*2,LR=L+DG,
    st=stage({shadow:33,sky:'#6fc3f0',fov:46,fog:[60,150],sun:[-13,30,15]}),{S,C}=st,fx=sparks(S),H=new THREE.Group();H.rotation.x=AN;S.add(H);{const q=[0,(LR*.5)*Math.sin(AN),-(LR*.5)*Math.cos(AN)];st.sun.target.position.set(...q);st.sun.position.set(q[0]-13,q[1]+30,q[2]+15);S.add(st.sun.target)}
  /* tot el que és al pendent va dins de H: x de costat, y cap enfora, z=-d (d: metres pujats). on() ho passa al món */
  const sA=Math.sin(AN),cA=Math.cos(AN),on=(x,y,d)=>[x,y*cA+d*sA,y*sA-d*cA],lx=i=>(i-1.5)*LW;
  /* ---- la muntanya: quatre canals excavats, amb un marge de jungla a cada banda. Tota igual de baix a dalt (ho vol en Jan) ---- */
  const soroll=(x,d)=>.5*Math.sin(x*1.7+d*.9)+.3*Math.sin(d*2.3-x*1.1)+.2*Math.sin(x*3.9+d*3.1),
    cresta=(x,d)=>{const f=(x+HW+.16*Math.sin(d*.8+x*.4))/LW,q=Math.abs((f-Math.floor(f))*2-1);return Math.pow(q,4)},
    ter=(x,d)=>{const e=Math.abs(x)-HW;if(e<0)return cresta(x,d)*(.62+.14*soroll(x,d))+.05*soroll(x*2,d*2);const b=.68+2.1*(1-Math.exp(-e*.42))-Math.max(0,e-6)*.34;return b+(.32*soroll(x*.8,d*.7))*Math.min(1,e)};
  {const X=[];for(let x=-HW-.8;x<=HW+.81;x+=.17)X.push(x);for(let k=1;k<=20;k++){const e=.5*k+.06*k*k;X.unshift(-HW-.8-e);X.push(HW+.8+e)}
    const D0=-15,D1=LR+2.8,ND=150,NX=X.length,p=[],c=[],u=[],ix=[],K1=['#d79a5c','#b9763f','#8d5630','#5f9e3f','#8cc653'].map(q=>new THREE.Color(q)),q=new THREE.Color(),Z=new THREE.Color('#4a3038');
    for(let j=0;j<=ND;j++){const d=D0+(D1-D0)*j/ND;X.forEach(x=>{const e=Math.abs(x)-HW,r=e<0?cresta(x,d):1,s=soroll(x*1.3,d*1.3);p.push(x,ter(x,d),-d);u.push(x/3.4,d/3.4);
        q.copy(K1[0]).lerp(K1[1],clamp(.45+.5*s,0,1)).lerp(K1[2],clamp((r-.12)*2.6,0,1));const g=clamp((e<0?(r-.72)*3.4:1.2)+.5*s,0,1);q.lerp(K1[3],g*(e<0?.8:1));if(e>0)q.lerp(K1[4],clamp(.35+.55*s,0,.8));q.lerp(Z,clamp((d-LR+.6)/2.4,0,.9));c.push(q.r,q.g,q.b)})}
    for(let j=0;j<ND;j++)for(let i=0;i<NX-1;i++){const a=j*NX+i,b=a+NX;ix.push(a,a+1,b,a+1,b+1,b)}
    const g=geoOf(p,null,ix);g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));
    const t=canvasTex(512,512,(g,w)=>{g.fillStyle='#e6e2dc';g.fillRect(0,0,w,w);for(let i=0;i<2600;i++){const x=rnd(0,w),y=rnd(0,w),r=rnd(1.5,7),v=Math.random();g.fillStyle=v<.5?'rgba(120,96,80,.2)':v<.93?'rgba(255,255,250,.3)':'rgba(84,60,50,.4)';for(const a of[0,x<9?w:-w])for(const b of[0,y<9?w:-w]){g.beginPath();g.ellipse(x+a,y+b,r,r*.62,v*9,0,7);g.fill()}}});t.wrapS=t.wrapT=THREE.RepeatWrapping;
    const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true,map:t}));m.receiveShadow=true;H.add(m)}
  /* roca de cares planes, amb una mica de molsa a dalt */
  const rocG=k=>memo('alr'+k,()=>{const g=new THREE.IcosahedronGeometry(1,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),s=1+.2*Math.sin(x*4.1+k*2)+.16*Math.sin(y*5.3+z*3.7+k);p.setXYZ(i,x*s,y*s*.82,z*s)}g.computeVertexNormals();return g}),
    roc=(P,x,y,z,s,mol)=>{const k=(Math.abs(x*7+z*3)|0)%4,a=ramp('#4d4350','#7f7382','#b3a6ac'),v=ramp('#4f8f3a','#86c552');P.add(rocG(k),(u,w)=>mol&&w>.42?at(v,.4+w*.5):at(a,.42+w*.5),[x,y,z],{s,r:[0,x*3+z,0],flat:1})};
  /* al món, drets: arbres, palmeres, mates i torxes. V: peça de vegetació */
  const FO=[];{const V=kit.Part(),R=kit.Part(),FR=ramp('#256f41','#3f9d47','#8fce58'),mon=(x,d,y)=>on(x,ter(x,d)+(y||0),d),
      palma=(x,d,h,q)=>{const[a,b,c]=mon(x,d,-.3),t=rnd(0,TAU),cx=Math.cos(t)*q,cz=Math.sin(t)*q;V.add(kit.tube([[0,-.6,0,.42],[cx*.35,h*.5,cz*.35,.26],[cx,h,cz,.19]],{seg:8,sub:6}),(u,v)=>Math.sin(v*8)>.3?'#7d5231':at(ramp('#96653b','#c29560'),v/h),[a,b,c]);for(let k=0;k<9;k++)V.add(frondG(),(u,v)=>at(FR,(k<3?.55:.12)+u*.14),[a+cx,b+h+(k<3?.12:-.05),c+cz],{r:[0,k*(k<3?2.1:1.05)+t,k<3?.42:.02],s:.95})},
      mata=(x,d,s,k,lo)=>{const[a,b,c]=mon(x,d,s*.35);V.add(puffG(k&3,lo),(u,v,w)=>at(ramp(...TREE[k&3]),.32+.34*v+clamp((u*u+v*v+w*w-1)*.6,-.08,.26)),[a,b,c],{s:[s*1.15,s*.85,s]})},
      falg=(x,d,s)=>{const[a,b,c]=mon(x,d,.1),t=rnd(0,TAU);for(let k=0;k<7;k++)V.add(frondG(),u=>at(FR,.3+u*.18),[a,b,c],{r:[0,t+k*.9,.75],s:s*.3})};
    for(const s of[-1,1]){for(let d=-9,k=0;d<LR-4;d+=1.5,k++){const x=s*(HW+rnd(1.5,2.6));k%3===0?falg(x,d,rnd(1.1,1.6)):k%3===1?mata(x,d,rnd(.7,1.1),k):roc(R,...mon(x,d,.15),rnd(.5,.95),1);
          if(k%2)mata(s*(HW+rnd(3.4,5)),d+rnd(-.5,.5),rnd(1.2,1.9),k+1,1);falg(s*(HW+rnd(3,5.5)),d+.7,rnd(1.3,2))}
      for(let d=-5,k=0;d<LR-2;d+=3.4,k++){const x=s*(HW+rnd(5.2,7));if((k+(s>0?1:0))%2)palma(x,d,rnd(4.4,6.4),rnd(.5,1.7)*1);else{const[a,b,c]=mon(x+s*1.2,d,-.3);tree(V,a,b,c,rnd(1,1.35),k+(s>0?2:0),1)}}
      for(let d=-3,k=0;d<LR+3;d+=6.8,k++){const T0=mon(s*(HW+.95),d),y=T0[1];R.add(kit.tube([[0,-.4,0,.13],[.03,1.3,0,.11],[0,2.5,0,.14]],{seg:8,sub:3}),(u,v)=>Math.sin(v*9)>.2?'#6b4426':'#8a5a34',T0);R.add(cyl(.3,.2,.42,10),'#3a2c2a',[T0[0],y+2.62,T0[2]]);R.add(cyl(.25,.2,.12,10),'#ff9a2e',[T0[0],y+2.82,T0[2]]);FO.push([3,T0[0],y+3.2,T0[2],4.6,4.6,k*.3],[0,T0[0],y+2.72,T0[2],1.05,1.7,k*.31+.1+s*.05]);for(let i=0;i<3;i++)FO.push([1,T0[0],y+3,T0[2],.12,2.6,i/3+k*.11])}}
    /* crestes entre canals: pedres, arrels i brins */
    for(let i=0;i<=4;i++)for(let d=-7;d<LR;d+=rnd(.75,1.25)){const x=lx(i)-LW/2-.16*Math.sin(d*.8+(lx(i)-LW/2)*.4)+rnd(-.12,.12),q=Math.random();if(q<.42)roc(R,...mon(x,d,.02),rnd(.2,.4),q<.2);else if(q<.86||i%4===0){const[a,b,c]=mon(x,d,.12);for(let k=0;k<5;k++)V.add(cone(.055,.5,4),at(FR,rnd(.35,.95)),[a+rnd(-.17,.17),b+.12,c+rnd(-.17,.17)],{r:[rnd(-.45,.45),0,rnd(-.45,.45)]})}
        else{const w=rnd(.5,.9);R.add(kit.tube([mon(x-w,d,-.02).concat(.05),mon(x-w*.4,d+.2,.12).concat(.11),mon(x+w*.4,d-.1,.12).concat(.1),mon(x+w,d+.25,-.03).concat(.04)],{seg:7,sub:4}),'#7a4d2b')}}
    /* boca del cràter: roques grosses i fosques, amb la lava que se n'escapa pels dos costats */
    for(let i=0;i<19;i++){const x=(i-9)*1.32,s=rnd(1.15,1.7)*(Math.abs(x)<HW?.8:1.25),q=mon(x,LR+2.2,-.15);R.add(rocG(i&3),(u,v)=>v>.55?'#7b5a5c':at(ramp('#2f2430','#5a4550','#7b5f63'),.5+v*.45),q,{s:[s,s*1.05,s],r:[0,i*1.7,0],flat:1})}
    const v=V.mesh(),r=R.mesh();r.castShadow=v.castShadow=true;S.add(v,r)}
  const lt=canvasTex(128,256,(g,w,h)=>{g.fillStyle='#ff7a1f';g.fillRect(0,0,w,h);for(let i=0;i<60;i++){const x=rnd(0,w),y=rnd(0,h),r=rnd(6,20);for(const o of[-h,0,h]){g.fillStyle=i%3?'rgba(255,220,84,.6)':'rgba(205,44,16,.55)';g.beginPath();g.ellipse(x,y+o,r*.5,r*1.5,0,0,7);g.fill()}}});lt.wrapS=lt.wrapT=THREE.RepeatWrapping;
  for(const s of[-1,1]){const p=[],u=[],ix=[],N=26,LL=6.5;for(let j=0;j<=N;j++){const k=j/N,d=LR+3-k*LL,x=s*(HW+2.5+.6*Math.sin(d*1.1)),w=(1.25-.6*k)*Math.sqrt(1-k*k*.98);for(const q of[-1,0,1]){p.push(x+q*w,ter(x+q*w,d)+(q?.02:.2),-d);u.push((q+1)/2,-k*1.6)}if(j<N){const a=j*3;ix.push(a,a+3,a+1,a+1,a+3,a+4,a+1,a+4,a+2,a+2,a+4,a+5)}}
    const g=geoOf(p,null,ix);g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));H.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:lt,side:THREE.DoubleSide,toneMapped:false})));const q=on(s*(HW+3),1.2,LR+.5);FO.push([3,...q,9,9,.4])}
  {const q=on(0,1.5,LR+7);for(let i=0;i<5;i++)FO.push([2,q[0]+(i-2)*3.4,q[1]+2,q[2]-3,10,16,i/5]);for(let i=0;i<34;i++)FO.push([1,(i%2?1:-1)*rnd(3,11),q[1]-1,q[2]+3,.5,13,i/34])}
  const foc=Board3D.foc.mesh(FO);S.add(foc);
  /* claror del cràter, darrere del gegant */
  {const q=on(0,2,LR+10),m=new THREE.Mesh(new THREE.PlaneGeometry(56,34),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,fog:false,toneMapped:false,map:canvasTex(256,256,g=>{const k=g.createRadialGradient(128,128,8,128,128,126);k.addColorStop(0,'rgba(255,214,110,.95)');k.addColorStop(.35,'rgba(255,150,70,.6)');k.addColorStop(1,'rgba(255,130,60,0)');g.fillStyle=k;g.fillRect(0,0,256,256)})}));m.position.set(0,q[1]+3,q[2]-7);S.add(m)}
  for(const[x,y,z,s]of[[-34,30,-62,4],[36,34,-66,4.6],[-15,43,-80,3.4],[20,47,-84,3]])cloud(S,x,y,z,s);
  /* banderes: el color i el número de cada carril, com als botons del mòbil */
  const BN=COL.map((c,i)=>{const g=new THREE.PlaneGeometry(1.75,1.2,10,1);g.translate(.875,0,0);const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({side:THREE.DoubleSide,map:canvasTex(256,176,(g,w,h)=>{g.fillStyle=c;g.fillRect(0,0,w,h);g.fillStyle='rgba(255,255,255,.28)';g.fillRect(0,0,w,14);g.fillRect(0,h-14,w,14);g.font='400 128px "Titols",sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineWidth=16;g.strokeStyle='#1f2d3d';g.lineJoin='round';g.strokeText(i+1,w/2,h/2+8);g.fillStyle='#fff';g.fillText(i+1,w/2,h/2+8)})})),q=on(lx(i)-.75,0,LR+.7),P=kit.Part();P.add(cyl(.09,.11,3,8),'#8a5a34',[q[0],q[1]+1.2,q[2]]);P.add(kit.ball(10,8),'#ffd34d',[q[0],q[1]+2.76,q[2]],{s:.17});S.add(P.mesh());m.position.set(q[0]+.06,q[1]+2.02,q[2]);S.add(m);return m});
  /* números pintats a terra, de tant en tant, perquè sempre se'n vegi algun */
  COL.forEach((c,i)=>{const t=canvasTex(160,160,(g,w)=>{g.fillStyle=c;g.beginPath();g.arc(80,80,72,0,7);g.fill();g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=7;g.stroke();g.font='400 104px "Titols",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';g.fillText(i+1,80,88)}),mt=new THREE.MeshLambertMaterial({map:t,transparent:true,opacity:.85,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),g=new THREE.PlaneGeometry(1.35,1.35);for(const d of[4.2,12.2,20.2,28.2]){const m=new THREE.Mesh(g,mt);m.rotation.x=-Math.PI/2;m.position.set(lx(i)-.16*Math.sin(d*.8+lx(i)*.4),.16,-d);m.receiveShadow=true;H.add(m)}});
  /* ---- qui tira, enorme, al mig del camí: recula quan pugen i avança quan tomba el primer ---- */
  const geg=actor(S,A.charOf(sol),{bare:1}),GS=3.5;geg.g.scale.setScalar(GS);let tir=0,enf=0,cara=0;
  /* braços: amb el tronc per sobre del cap mentre espera, i un cop de braços endavant quan el llança */
  const alca=b=>{const k=tir>0?1-tir/.4:0,x=tir>0?(k<.3?lerp(-2.9,-3.25,k/.3):lerp(-3.25,-.95,ease((k-.3)/.7))):lerp(-.95,-2.9,ease(clamp(1-Math.max(0,cd)/(CD*.4),0,1)));b.arms.forEach((a,i)=>{if(!(b.fix&&i))a.rotation.set(x+.06*Math.sin(tt*5+i),0,(i?1:-1)*.3)});b.body.rotation.x=tir>0?lerp(-.18,.34,k):-.06+.05*Math.sin(tt*2.6);b.hp.rotation.x=.16;b.hp.rotation.y=cara;geg.b=b;geg.bx=x};const mans=()=>{const b=geg.b,v=new THREE.Vector3(),r=new THREE.Vector3();if(!b)return null;b.arms.forEach(a=>{if(a.ll===undefined){const B=new THREE.Box3().setFromObject(a),m=[];a.traverse(o=>{if(o.isMesh){o.geometry.computeBoundingBox();m.push(o.geometry.boundingBox.min.y)}});a.ll=m.length?Math.min(...m):-1}a.updateWorldMatrix(true,false);r.add(a.localToWorld(v.set(0,a.ll,0)))});return r.multiplyScalar(.5)};geg.m.spr.ball=alca;
  /* ---- troncs i roques: es reaprofiten ---- */
  const LT=LW-.45,tG=(()=>{const P=kit.Part(),N=20,n=8,p=[],ix=[],r=(a,u)=>.56*(1+.07*Math.sin(a*7)+.045*Math.sin(a*3+u*5)+.05*Math.sin(u*4));for(let j=0;j<=n;j++)for(let i=0;i<N;i++){const a=i/N*TAU,u=(j/n-.5)*LT,q=r(a,u);p.push(u,Math.sin(a)*q,Math.cos(a)*q)}for(let j=0;j<n;j++)for(let i=0;i<N;i++){const k=(i+1)%N,a=j*N+i,b=j*N+k;ix.push(a,a+N,b,b,a+N,b+N)}
      P.add(geoOf(p,null,ix),(x,y,z)=>{const a=Math.atan2(y,z);return a>.7&&a<2.1&&Math.sin(x*5)>-.35?at(ramp('#4f8f3a','#86c552'),.5+.4*Math.sin(x*9)):at(ramp('#4f301c','#7d4e2c','#a56d40'),.5+.5*Math.sin(a*7+Math.sin(x*3)))});
      for(const s of[-1,1])for(const[q,c,o]of[[.55,'#c08a50',0],[.47,'#f0cf97',.012],[.34,'#d6a566',.024],[.27,'#f0cf97',.036],[.12,'#c08a50',.048]])P.add(new THREE.CircleGeometry(q,20),c,[s*(LT/2+o),0,0],{r:[0,s*Math.PI/2,0],flat:1});
      P.add(kit.tube([[.35,.4,0,.17],[.45,.85,.05,.13],[.62,1.05,.1,.12]],{seg:8,sub:3}),'#7d4e2c');P.add(new THREE.CircleGeometry(.12,10),'#f0cf97',[.63,1.07,.1],{r:[-1.1,.5,0]});P.add(kit.tube([[-.5,-.35,.25,.15],[-.6,-.75,.45,.11]],{seg:8,sub:3}),'#6b4024');return P.mesh()})(),
    rG=(()=>{const P=kit.Part(),g=new THREE.IcosahedronGeometry(1,3),p=g.attributes.position,f=(x,y,z)=>Math.sin(x*3.1+y*2.2)+Math.sin(z*3.4-x*1.7)+Math.sin(y*3.9+z*2);for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),e=Math.abs(f(x,y,z)),s=1+.05*f(x*1.7,y*1.7,z*1.7)-(e<.3?.08:0);p.setXYZ(i,x*s,y*s,z*s)}g.computeVertexNormals();P.add(g,(x,y,z)=>{const e=Math.abs(f(x,y,z));return e<.2?'#ffd34d':e<.36?'#ff7a1f':at(ramp('#3a2c38','#65505c','#8b737a'),.45+.4*Math.sin(x*5+z*4))},[0,0,0],{s:[LW*.93,1.95,1.95],flat:1});return P.mesh()})(),
    TR=[],pool={t:[],r:[]};let id=0;
  const fes=k=>{const b=k==='r'?rG:tG,m=new THREE.Mesh(b.geometry,b.material);m.castShadow=m.receiveShadow=true;m.position.y=-60;H.add(m);return m},nou=k=>pool[k].pop()||fes(k);
  /* ja hi són des del principi, sota terra: crear-los o pujar-los a la gràfica a mitja partida faria estrebades */
  for(let i=0;i<7;i++)pool.t.push(fes('t'));pool.r.push(fes('r'));
  /* el tronc que el gegant té a les mans */
  const ma=new THREE.Mesh(tG.geometry,tG.material);ma.castShadow=true;S.add(ma);
  /* pols: boles que s'inflen i s'encongeixen */
  const NP=70,PO=Array.from({length:NP},()=>({t:1,x:0,y:0,d:0,vx:0,vy:0,s:0})),po=new THREE.InstancedMesh(kit.ball(9,7),new THREE.MeshLambertMaterial({color:'#f0d3a8',transparent:true,opacity:.5,depthWrite:false}),NP),M4=new THREE.Matrix4();let ip=0;po.frustumCulled=false;H.add(po);
  const pols=(x,y,d,n,s)=>{for(let i=0;i<n;i++){const o=PO[ip=(ip+1)%NP];o.t=0;o.x=x+rnd(-.9,.9);o.y=y;o.d=d+rnd(-.3,.3);o.vx=rnd(-1.2,1.2);o.vy=rnd(.8,2.4);o.s=s*rnd(.45,.95)}};
  /* ---- els que pugen ---- */
  const cs=pug.map((p,i)=>{const a=actor(H,A.charOf(p),{bare:1}),col=p.color||'#3a86ff',g=a.g;g.scale.setScalar(1.12);
    const rg=new THREE.Mesh(new THREE.RingGeometry(.62,.86,32),new THREE.MeshBasicMaterial({color:col,toneMapped:false}));rg.rotation.x=-Math.PI/2;H.add(rg);const nt=tag(p.name,{bg:col,col:'#fff',h:.52});nt.position.y=3.5;g.add(nt);
    const l=n===1?1:n===2?1+i:i%4;return{p,a,g,rg,nt,l,of:n>1?(i/(n-1)-.5)*(n>3?1.5:1.2):0,x:lx(l),d:i>3?-.9:0,top:0,s:'puja',t:0,d0:0,yw:Math.PI,f:0,gir:0,a0:0,rr:1,ry:0,lv:1,lr:1,inv:0,hits:0,th:rnd(1,3),vist:0,rk:0}}),of=new Map(cs.map(c=>[c.p,c]));
  const raw=(p,m)=>{if(!p.bot&&p.conn&&p.conn.open)try{p.conn.send(Object.assign({t:'gps'},m))}catch(e){}};
  /* ---- marcador ---- */
  st.add(`<div class="scb">${cs.map((c,i)=>`<div class="pill" id="ax${i}" style="font-size:24px">${A.headHTML(c.p,50)}<span></span></div>`).join('')}</div>`);
  st.add(`<div class="pill" id="axs" style="right:112px;top:20px;font-size:24px;background:${SC};color:#fff">${A.headHTML(sol,54)}<span></span></div>`);
  let tt=0,rt=0,run=false,cd=0,roca=1,xoc=0,fi=null,cau=0,tomb=0,gua=null,gd=DG,gv=0;
  const hud=()=>{cs.forEach((c,i)=>{const e=$('#ax'+i),v=Math.max(0,Math.floor(c.d))+' m';if(e&&c.tx!==v){c.tx=v;e.lastElementChild.textContent=v}});const e=$('#axs'),v='Cràter a '+Math.max(0,Math.ceil(LR-gd))+' m';if(e&&e.tx!==v){e.tx=v;e.lastElementChild.textContent=v}};
  const avisa=()=>raw(sol,{al:run&&cd<=0?1:0,rq:roca});
  const tira=(l,r)=>{if(!run||cd>0||!(l>=0&&l<4))return;r=r&&roca?1:0;if(r){roca=0;l=Math.min(l,2)}cd=CD*(r?1.4:1);tir=.4;A.sfx(r?'rumble':'whoosh');TR.push({id:++id,l,r,x:r?(lx(l)+lx(l+1))/2:lx(l),w:r?LW:LW/2,d:gd-.8,g0:gd,y:7.5,t:0,rot:0,m:nou(r?'r':'t')});avisa()},
    pas=(c,k)=>{if(c.s!=='puja'||fi)return;const l=clamp(c.l+k,0,3);if(l!==c.l){c.l=l;if(!c.p.bot)A.sfx('hop')}};
  A.listen((p,d)=>{if(p===sol){if(d.a==='tira'&&Array.isArray(d.v))tira(d.v[0]|0,d.v[1]);return}const c=of.get(p);if(c&&d.a==='pas')pas(c,+d.v<0?-1:1)});
  /* ---- bots ---- */
  const toca=(o,l)=>o.r?l===o.l||l===o.l+1:l===o.l,perill=(c,l)=>{let b=9;for(const o of TR)if(toca(o,l)&&o.d>c.d-.9)b=Math.min(b,(o.d-c.d)/((o.r?VR:VL)+VU)+Math.max(0,PRE-o.t));return b};
  let bt=rnd(.6,1.2);const botSol=dt=>{if(cd>0)return;bt-=dt;if(bt>0)return;const Q=cs.filter(c=>c.s==='puja');bt=rnd(.03,.4);if(!Q.length)return;const c=Q.map(c=>[c,c.d+rnd(0,7)+Q.filter(o=>o!==c&&o.l===c.l).length*3]).sort((a,b)=>b[1]-a[1])[0][0];
      let l=c.l;if(Math.random()<.3)l=clamp(l+(Math.random()<.5?-1:1),0,3);if(roca&&(c.d>L*.6||rt>28)&&Math.random()<.5)tira(clamp(l-(Math.random()<.5?1:0),0,2),1);else tira(l,0)},
    botPuja=(c,dt)=>{if(c.s!=='puja')return;const o=TR.filter(o=>toca(o,c.l)&&o.d>c.d-.5).sort((a,b)=>a.d-b.d)[0];
      if(o){if(c.vist!==o.id){c.vist=o.id;c.rk=rnd(.24,.62);c.err=Math.random()<.1}c.rk-=dt;if(c.rk<=0&&!c.err){const k=[-1,1].filter(k=>c.l+k>=0&&c.l+k<4).map(k=>[k,perill(c,c.l+k)+rnd(0,.25)]).sort((a,b)=>b[1]-a[1])[0];if(k[1]>perill(c,c.l)){pas(c,k[0]);c.rk=.25}}}
      else if((c.th-=dt)<0){c.th=rnd(1.5,4);const k=Math.random()<.5?-1:1;if(perill(c,clamp(c.l+k,0,3))>1.2)pas(c,k)}};
  const step=dt=>{tt+=dt;if(run)rt+=dt;xoc*=Math.exp(-dt*7);tir=Math.max(0,tir-dt);enf=Math.max(0,enf-dt);if(cd>0&&(cd-=dt)<=0)avisa();
    if(run&&sol.bot)botSol(dt);
    for(let i=TR.length-1;i>=0;i--){const o=TR[i],R0=o.r?1.8:.55;o.t+=dt;if(o.t<PRE){const k=o.t/PRE;o.d=lerp(o.g0-.8,o.g0-3,k);o.y=lerp(7.5,R0,k*k)}else{const v=o.r?VR:VL;if(o.y!==R0){o.y=R0;pols(o.x,.1,o.d,o.r?12:5,o.r?1:.6);xoc=Math.max(xoc,o.r?1:.35);A.sfx(o.r?'crash':'cop')}o.d-=v*dt;o.rot+=v/R0*dt;{const a=o.vj||0,b=o.vj=a+v*dt*1.15;if(Math.floor(a/Math.PI)!==Math.floor(b/Math.PI)){pols(o.x,.1,o.d,o.r?6:3,o.r?.8:.45);if(o.r)xoc=Math.max(xoc,.7)}}if(o.d<-9){o.m.position.y=-60;pool[o.r?'r':'t'].push(o.m);TR.splice(i,1);continue}}
      if(run&&o.t>=PRE)for(const c of cs)if(c.s==='puja'&&c.inv<=0&&Math.abs(c.d-o.d)<(o.r?1.7:.8)&&Math.abs(c.x-o.x)<o.w+.1){c.s='rod';c.t=0;c.f=0;c.d0=c.d;c.log=o;c.gir=0;c.a0=-.9;c.rr=o.r?2:.95;c.ry=R0;c.lv=o.r?VR:VL;c.lr=R0;pols(c.x,.6,c.d,6,.6);c.hits++;tomb++;enf=1;xoc=Math.max(xoc,.7);A.sfx('bad');fx.burst(...on(c.x,1,c.d),8,['#e2b98c','#ffffff','#8a5530'],.9);A.mg(c.p,{g:'buzz'})}}
    /* el gegant segueix qui va primer: recula de seguida (mai no s'hi acosten més de DG) i torna a baixar més a poc a poc */
    {const v=clamp(cs.reduce((a,c)=>Math.max(a,c.d),0)+DG-gd,-2.6*dt,4*dt);gd+=v;gv+=(v/Math.max(dt,.001)-gv)*Math.min(1,dt*8)}
    for(const c of cs){c.inv=Math.max(0,c.inv-dt);const dx=lx(c.l)+c.of-c.x;c.vx=dx*Math.min(1,dt*17)/Math.max(dt,.001);c.x+=c.vx*dt;
      if(c.s==='rod'){c.t+=dt;if(c.f<1){/* baixa enganxat al tronc */c.d-=c.lv*dt;c.gir+=c.lv/c.lr*dt;if(c.d<=Math.max(0,c.d0-ENR)){c.d=Math.max(Math.min(0,c.d0),c.d0-ENR);c.f=1;c.t=0;A.sfx('boing')}}else if(c.f<2){if(c.t>.38){c.f=2;c.t=0;pols(c.x,.1,c.d,6,.5)}}else if(c.t>.3){c.s='puja';c.inv=.7}}
      else if(run){if(c.p.bot)botPuja(c,dt);c.d+=VU*dt;c.top=Math.max(c.top,c.d);if(c.d>=L){if(PR0){c.d=0;c.top=0;c.inv=1;A.sfx('coin')}else if(!gua){c.d=L;c.s='dalt';gua=c}}}}
    if(PR0&&!roca&&!TR.some(o=>o.r)){roca=1;avisa()}};
  /* ---- dibuix ---- */
  let cam=0;const draw=dt=>{lt.offset.y+=dt*.1;Board3D.foc.t.value=tt;
    for(const o of TR){o.m.position.set(o.x,o.y+(o.t>PRE?Math.abs(Math.sin(o.vj||0))*(o.r?.22:.42):0),-o.d);o.m.rotation.set(o.rot,0,o.r?0:.05*Math.sin(o.vj||0));o.m.scale.setScalar(o.t<PRE?lerp(o.r?1:1.45,1,o.t/PRE):1)}
    PO.forEach((o,i)=>{o.t+=dt*1.5;const k=Math.min(1,o.t),s=k<1?o.s*Math.sin(Math.PI*Math.sqrt(k)):0;o.x+=o.vx*dt;o.y+=o.vy*dt*(1-k);po.setMatrixAt(i,M4.makeScale(s,s*.85,s).setPosition(o.x,o.y,-o.d))});po.instanceMatrix.needsUpdate=true;
    BN.forEach((m,i)=>{const p=m.geometry.attributes.position;for(let j=0;j<p.count;j++){const x=p.getX(j);p.setZ(j,Math.sin(x*3.2-tt*5+i)*.16*x)}p.needsUpdate=true;m.geometry.computeVertexNormals()});
    cs.forEach((c,i)=>{const w=fi==='pug',r=c.s==='rod',g=c.g,q=c.a.m.spr,R=c.a.m.root;c.a.pose(w&&cau>2.1?'win':r||fi==='sol'?'sad':'');q.bum=0;delete q.ball;
      if(r&&c.f<1){/* enganxat al tronc: dona voltes amb ell */const a=c.a0+c.gir,k=c.rr;g.position.set(c.x,c.ry+Math.cos(a)*k-.9,-c.d+Math.sin(a)*k);g.rotation.set(a-AN*.2,Math.PI,0,'XYZ')}
      else if(r&&c.f<2){const k=clamp(c.t/.38,0,1);g.position.set(c.x,Math.sin(k*Math.PI)*1.6,-c.d);g.rotation.set(-AN+k*TAU,0,0)}
      else{const salt=Math.min(1,Math.abs(c.vx||0)/7),y=Math.max(ter(c.x,c.d),0)+salt*.75;g.position.set(c.x,w&&cau>2.1?Math.abs(Math.sin(tt*8+i))*.8:y,-c.d);
        c.yw+=((w&&cau>2.1||fi==='sol'||r?0:Math.PI-clamp((c.vx||0)*.07,-.7,.7))-c.yw)*Math.min(1,dt*12);g.rotation.set(-AN,c.yw,0);if(r)q.bum=1}
      const puja=!fi&&c.s==='puja';if(puja){/* s'enfila de quatre grapes, mirant amunt */const f=c.fa=(c.fa||i)+dt*(run?9:2.5);q.ball=b=>{b.arms.forEach((a,k)=>{if(!(b.fix&&k))a.rotation.set(-1.75-.62*Math.sin(f+(k?Math.PI:0)),0,(k?1:-1)*.22)});b.legs.forEach((l,k)=>l.rotation.set(-.32-.55*Math.sin(f+(k?0:Math.PI)),0,(k?1:-1)*.12));b.hp.rotation.x=-.5}}
      g.visible=!(c.inv>0&&puja&&(tt*12|0)%2);c.rg.position.set(c.x,Math.max(.1,ter(c.x,c.d)+.22),-c.d);c.rg.visible=!r;c.nt.visible=!r;c.a.step(dt,0);if(puja){R.rotation.x=.66;R.position.y=.05+Math.abs(Math.sin((c.fa||0)))*.09}else R.rotation.x=0});
    {const g=geg.g,win=fi==='sol',q=fi==='pug'?(cau+=dt):0,fu=run?clamp((gd-DG-L*.6)/(L*.4),0,1):0,tomba=q>1.6?q-1.6:0;
      /* al caire: els talons a l'aire i els braços com un molinet; després cau d'esquena al cràter */
      g.position.set(...on(0,.35,gd+(q>0?Math.min(1.6,q*3):0)));g.position.x+=Math.sin(tt*31)*fu*.07;g.position.y+=win?Math.abs(Math.sin(tt*7))*1.1:Math.abs(Math.sin(tt*6))*Math.min(.22,Math.abs(gv)*.12)-tomba*tomba*15;g.position.z-=tomba*5;
      g.rotation.x=q>0?-.12-.16*Math.sin(q*9)*(tomba?0:1)-tomba*1.5:gv>.2?-.05:.03;g.visible=tomba<1.5;
      cara+=((TR.length?clamp(TR[TR.length-1].x*.07,-.4,.4):Math.sin(tt*.9)*.25)-cara)*Math.min(1,dt*6);geg.pose(win||enf>0&&!fi?'win':fi==='pug'?'sad':'');
      geg.m.spr.ball=win?null:q>0?b=>b.arms.forEach((a,i)=>{if(!(b.fix&&i))a.rotation.set(-tt*13+(i?Math.PI:0),0,(i?1:-1)*.7)}):alca;
      if(tomba>.75&&!st.xof){st.xof=1;A.sfx('splash');xoc=1;fx.burst(...on(0,1.5,LR+2.6),60,['#ff7a1f','#ffd64a','#ff4a1f'],3.4)}geg.step(dt,fi?0:Math.min(2.4,Math.abs(gv)*1.6));if(Math.abs(gv)>.3&&(tt*2.2|0)!==st.pg){st.pg=tt*2.2|0;pols(st.pg%2?1.3:-1.3,.4,gd-.4,2,.7)}
      /* el tronc nou li puja a les mans quan ja en pot tirar un altre */
      const pu=ease(clamp(1-Math.max(0,cd)/(CD*.4),0,1));ma.visible=!fi&&tir<=0&&pu>.02;ma.scale.setScalar(1.45*lerp(.5,1,pu));{const h=mans();if(h)ma.position.set(h.x,h.y+1,h.z+.3)}ma.rotation.set(.3,0,.05*Math.sin(tt*4))}
    hud();fx.step(dt);
    /* la càmera va darrere de l'últim i puja amb ells, però sempre amb el gegant a dalt */
    const mn=run||fi?cs.reduce((a,c)=>Math.min(a,c.d),99):0,mx=cs.reduce((a,c)=>Math.max(a,c.d),0),cd0=fi==='pug'?L+4:mn;/* si cau, s'hi acosta */cam+=(clamp(cd0,0,fi==='pug'?L+4:L-3)-cam)*(1-Math.exp(-dt*(fi?3.2:1.7)));const e=clamp(1.78/C.aspect,1,1.5),[a,b,c]=on(0,ALLAU.CY*e,cam-ALLAU.CB*e),t=on(0,ALLAU.TY,cam+ALLAU.TD);
    C.position.set(a+Math.sin(tt*55)*xoc*.14,b+Math.sin(tt*60)*xoc*.18,c);C.lookAt(...t);st.render()};
  const tic=dt=>{step(dt);draw(dt)},wait=ms=>play(ms,tic);
  /* ---- la partida ---- */
  pug.forEach(p=>A.mg(p,{g:'dosb',col:p.color||'#3a86ff'}));A.mg(sol,{g:'allau',cols:COL,col:SC});hud();
  if(!PR0){const o=title(st,`${A.esc(sol.name)} us barra el pas!<small>${n>1?'Feu-lo':'Fes-lo'} recular fins al cràter</small>`);A.sfx('ready');await wait(1900);o();await count(st,tic)}else await wait(500);
  run=true;avisa();const clk=PR0?()=>{}:clock(st);let av=0;
  await play(PR0?1e9:(SECS+3)*1000,dt=>{tic(dt);if((av+=dt)>1){av=0;avisa()}if(PR0)return;clk(SECS-rt);return!(gua||rt>=SECS)});
  run=false;A.stop();const W=!gua;fi=W?'sol':'pug';cs.forEach(c=>{if(c.s==='rod')c.s='puja'});
  A.mg(sol,{g:'msg',msg:W?'Has guanyat! Mira la tele':'T\'han fet caure! Mira la tele'});A.mgAll(pug,{g:'msg',msg:W?'No ha caigut! Mira la tele':'Heu guanyat! Mira la tele'});
  if(!W){/* primer es veu com cau; el rètol, després */A.sfx('whoosh');await wait(2700)}A.sfx('fanfare');{const o=title(st,W?`${A.esc(sol.name)} guanya!<small>No l'han fet caure al cràter</small>`:`${n>1?'Guanyen els que pugen!':A.esc(gua.p.name)+' guanya!'}<small>${A.esc(sol.name)} ha caigut al cràter</small>`);await wait(2500);o()}
  sol.mgRes=tomb+(tomb===1?' tombat':' tombats');cs.forEach(c=>c.p.mgRes=c===gua?'Primer!':Math.max(0,Math.floor(c.top))+' m');
  const P0=[...cs].sort((a,b)=>(b===gua?1e9:b.top)-(a===gua?1e9:a.top)).map(c=>c.p),ord=W?[sol,...P0]:[...P0,sol];ord.forEach(p=>{const w=(p===sol)===W;p.mgLabel=w?'Guanya':'Perd';if(!PR0)p.mgDau=w?[6,6]:[6]});
  await results(st,ord.map(p=>({p,txt:((p===sol)===W?'★ ':'')+p.mgRes,n:(p===sol)===W?1:2})),PR0?1800:4000,tic);return Object.assign(ord,{team:true})}

/* =============== EL POP ENFADAT: un contra tots. El sol és un pop gegant i tria al mòbil quina fusta del rai vol trencar; els altres hi corren amb el joystick. Qui és a la fusta quan cau el tentacle, a l'aigua. Si en queda un de dret als 40 segons, guanyen ells =============== */
/* W: costat d'una fusta; AV: segons que la fusta es veu fosca abans del cop; CD: segons entre cop i cop, segons quants corren (al final va més de pressa, fins a FI vegades); REG: segons que triga a tornar a surar una fusta trencada; VP: metres per segon dels que corren */
const POPE={W:3,SECS:40,AV:.82,CD:[1.95,1.95,1.95,1.55,1.35,1.36],FI:.7,REG:7,VP:4.6};
async function popEnfadat(list){
  const THREE=T(),kit=K(),{W,SECS,AV,FI,REG,VP}=POPE,PR0=MG3D.q<1,sol=solOf(list),pug=list.filter(p=>p!==sol),n=pug.length,CD=POPE.CD[n]||1.36,SC=sol.color||'#ff5a5f',HB2=W*2,PZ=-11.5,
    st=stage({shadow:17,sky:'#6cc6ee',fov:32,fog:[70,210],sun:[-13,28,14]}),{S,C}=st,fx=sparks(S);
  const cx=i=>((i&3)-1.5)*W,cz=i=>((i>>2)-1.5)*W,V=(x,y,z)=>new THREE.Vector3(x,y,z);
  /* ---- el mar, amb escuma al voltant del rai i del pop ---- */
  const wv=waves();wv.repeat.set(46,46);
  {const m=new THREE.Mesh(new THREE.PlaneGeometry(520,520),mar(new THREE.MeshStandardMaterial({roughness:.28,normalMap:wv,normalScale:new THREE.Vector2(.36,.36),map:canvasTex(8,512,(g,w,h)=>{const q=g.createLinearGradient(0,h,0,0);q.addColorStop(0,'#1f9fc4');q.addColorStop(.47,'#23a6c8');q.addColorStop(.56,'#1c8fc0');q.addColorStop(1,'#1a78b4');g.fillStyle=q;g.fillRect(0,0,w,h)})})));m.rotation.x=-Math.PI/2;m.position.y=-.75;m.receiveShadow=true;S.add(m)}
  const escT=canvasTex(512,512,(g,w)=>{const q=g.createRadialGradient(256,256,110,256,256,250);q.addColorStop(0,'rgba(120,235,235,.75)');q.addColorStop(.6,'rgba(110,225,232,.45)');q.addColorStop(1,'rgba(110,225,232,0)');g.fillStyle=q;g.fillRect(0,0,w,w);g.lineCap='round';for(let k=0;k<3;k++)for(let i=0;i<54;i++){const a=i/54*TAU+rnd(-.05,.05),r=(182+k*24)*(1+.03*Math.sin(a*5+k*2));g.strokeStyle=`rgba(255,255,255,${[.85,.5,.25][k]*rnd(.5,1)})`;g.lineWidth=rnd(3,[13,8,5][k]);g.beginPath();g.arc(256,256,r,a,a+rnd(.05,.12));g.stroke()}}),
    esc=[[0,0,24,24],[0,PZ,17,15]].map(([x,z,a,b],i)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(a,b),new THREE.MeshBasicMaterial({map:escT,transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(x,-.7+i*.015,z);m.renderOrder=1;S.add(m);return m});
  /* ---- decorat: dues illes amb palmeres, roques, un vaixell enfonsat i trastos que suren ---- */
  {const P=kit.Part(),FR=ramp('#256f41','#3f9d47','#8fce58'),ro=ramp('#4d4350','#7f7382','#b3a6ac'),roc=(x,y,z,s,k)=>{const g=memo('popr'+k,()=>{const g=new THREE.IcosahedronGeometry(1,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),q=1+.2*Math.sin(x*4.1+k*2)+.16*Math.sin(y*5.3+z*3.7+k);p.setXYZ(i,x*q,y*q*.9,z*q)}g.computeVertexNormals();return g});P.add(g,(u,w)=>at(ro,.4+w*.5),[x,y,z],{s,r:[0,x*3+z,0],flat:1})};
    for(const[x,z,r]of[[-33,-40,11],[35,-46,13],[-62,-78,20],[70,-92,24]]){P.add(kit.ball(28,14),(a,b)=>b>.34?at(ramp('#58a844','#8fd05a'),b):'#f3dca6',[x,-1.6,z],{s:[r*1.25,r*.3,r*.8]});for(let i=0;i<5;i++)P.add(puffG(i&3,1),(u,v)=>at(ramp(...TREE[i&3]),.4+.34*v),[x+(i-2)*r*.32,r*.24-.6,z-1.5+(i%2)*1.4],{s:[r*.2,r*.17,r*.18]});
      for(let i=0;i<4;i++){const X=x+(i-1.5)*r*.45,Z=z+(i%2?1.8:-1),h=r*(.62+i%3*.12),q=(i-1.5)*r*.09,s=r/10;P.add(kit.tube([[0,-1,0,.55*s],[q*.3,h*.5,0,.34*s],[q,h,0,.25*s]],{seg:8,sub:7}),(a,b)=>Math.sin(b*7/s)>.35?'#7d5231':'#ae7c4c',[X,r*.18,Z]);for(let k=0;k<9;k++)P.add(frondG(),a=>at(FR,.2+(k<3?.35:0)+a*.14),[X+q,r*.18+h,Z],{r:[0,k*(k<3?2.1:1.05)+i,k<3?.42:.02],s:1.15*s})}}
    [[-17,-15,2.3],[-19.6,-13,1.3],[18.5,-17,2.6],[21.3,-14.6,1.4],[-14.8,3.5,.9],[-16,6,1.3],[16.4,4.5,1.2],[15,7.2,.7],[-24,-26,3.4],[27,-27,3]].forEach(([x,z,s],i)=>roc(x,-.7+s*.12,z,s,i&3));
    /* proa d'un vaixell que el pop ja ha enfonsat */
    {const g=kit.Part(),fu=(x,y)=>Math.sin(y*5)>.75?'#4a2f22':'#8a5a37';for(const s of[-1,1])for(let j=0;j<6;j++)g.add(kit.tube([[-4.5,j*.62,s*(1.5+j*.12),.33],[0,j*.68,s*(1.35+j*.12),.33],[3.2,j*.8+.25,s*(.75+j*.05),.32],[5,j*.92+.7,0,.3]],{seg:7,sub:5}),j===5?'#c9503c':j%2?'#8a5a37':'#7a4d2f');g.add(box(7,.25,2.7),'#a8764a',[-1.2,3,0]);g.add(kit.tube([[-.5,2.5,0,.3],[-.7,9,0,.22]],{seg:8}),'#6b4527');g.add(kit.tube([[-.65,7.2,-2.4,.13],[-.65,7.2,2.4,.13]],{seg:6}),'#6b4527');g.add(kit.tube([[4.6,5.2,0,.22],[8,6.8,0,.1]],{seg:7}),'#6b4527');
      const m=g.mesh();m.position.set(-22,-1.9,-24);m.rotation.set(.22,-.5,.42);m.castShadow=true;S.add(m);const vl=new THREE.Mesh(new THREE.PlaneGeometry(4.2,3.6,8,6),new THREE.MeshLambertMaterial({color:'#fff3df',side:THREE.DoubleSide}));{const p=vl.geometry.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,.5*Math.cos(p.getX(i)*.7)*(1-.3*p.getY(i)));vl.geometry.computeVertexNormals()}vl.rotation.y=Math.PI/2;vl.position.set(-.5,5.2,0);m.add(vl)}
    const m=P.mesh();m.receiveShadow=true;S.add(m);for(const[x,y,z,s]of[[-34,20,-80,4],[30,25,-86,4.6],[-4,31,-100,5],[56,17,-90,3.6],[-64,28,-96,4.4]])cloud(S,x,y,z,s)}
  const sura=[];{const bar=kit.Part();bar.add(kit.loft([[-.8,.5,.5],[-.4,.62,.62],[.4,.62,.62],[.8,.5,.5],[.81,.01,.01]],{seg:14,sub:3}),(x,y)=>Math.abs(Math.abs(y)-.45)<.08?'#4a4f5c':'#a8683a');const cai=kit.Part();cai.add(box(1.3,1.1,1.1),'#c98d4e');for(const y of[-.42,.42])cai.add(box(1.38,.2,1.18),'#8a5a37',[0,y,0]);const G=[bar.mesh(),cai.mesh()];
    [[-12.2,5.2,0],[12.4,-5.4,1],[-12.4,-5.5,1],[13.2,2.5,0],[9.5,9.8,0]].forEach(([x,z,k],i)=>{const o=new THREE.Mesh(G[k].geometry,G[k].material);o.castShadow=true;o.position.set(x,-.6,z);S.add(o);sura.push({o,i})})}
  /* ---- el rai: 16 fustes lligades ---- */
  const fuG=[0,1,2,3].map(k=>{const P=kit.Part(),t=[['#d89a5b','#c98848'],['#cf8f50','#dda467'],['#e0a868','#cb8c4e'],['#d29455','#c28145']][k];for(let j=0;j<3;j++){P.add(box(W/3-.07,.42,W-.12),(x,y,z)=>y<0?'#7a4a29':Math.sin((x*9+j*3+k)+Math.sin(z*1.7+j+k)*1.1)>.72?kit.tone?kit.tone(t[j&1],-.1):t[j&1]:t[j&1],[(j-1)*W/3,0,0]);for(const z of[-1,1])P.add(cyl(.07,.07,.05,8),'#5b3a22',[(j-1)*W/3,.22,z*(W/2-.62)])}
      for(const z of[-1,1]){P.add(box(W-.08,.1,.24),'#f0dfb4',[0,.21,z*(W/2-.62)]);P.add(kit.tube([[-W/2+.05,-.32,z*(W/2-.62),.24],[W/2-.05,-.32,z*(W/2-.62),.24]],{seg:9}),'#6b4527')}return P.mesh()}),
    F=Array.from({length:16},(_,i)=>{const q=fuG[(i*7+(i>>2))&3],m=new THREE.Mesh(q.geometry,q.material);m.castShadow=m.receiveShadow=true;m.position.set(cx(i),0,cz(i));m.rotation.y=(i+(i>>2))%2?Math.PI/2:0;S.add(m);return{i,s:0,t:0,y:0,v:0,m}});/* s: 0 bé · 1 a punt de rebre · 2 trencada · 3 torna a surar */
  /* mitges fustes que salten quan es trenca */
  const TROS=(()=>{const g=[-1,1].map(s=>{const P=kit.Part();for(let j=0;j<3;j++){const l=W*.5-.1-(j===1?.35:.1);P.add(box(W/3-.07,.4,l),j%2?'#c98848':'#d89a5b',[(j-1)*W/3,0,s*(W/2-l/2)]);P.add(cone(.3,.5,5),'#f3cf94',[(j-1)*W/3,0,s*(W/2-l-.12)],{r:[-s*Math.PI/2,0,0]})}return P.mesh()});return Array.from({length:10},(_,i)=>{const o=new THREE.Mesh(g[i&1].geometry,g[i&1].material);o.castShadow=true;o.visible=false;S.add(o);return{o,t:9,s:i&1?1:-1}})})();let tk0=0;
  /* avís: l'ombra del tentacle i un anell que es tanca */
  const omT=canvasTex(128,128,g=>{const q=g.createRadialGradient(64,64,16,64,64,84);q.addColorStop(0,'rgba(30,8,40,.95)');q.addColorStop(1,'rgba(70,14,60,.62)');g.fillStyle=q;g.beginPath();g.roundRect(4,4,120,120,14);g.fill()}),
    OM=Array.from({length:5},()=>{const a=new THREE.Mesh(new THREE.PlaneGeometry(W-.06,W-.06),new THREE.MeshBasicMaterial({map:omT,transparent:true,depthWrite:false})),b=new THREE.Mesh(new THREE.RingGeometry(.84,1,40),new THREE.MeshBasicMaterial({color:'#ff3b45',transparent:true,depthWrite:false,toneMapped:false}));for(const m of[a,b]){m.rotation.x=-Math.PI/2;m.visible=false;m.renderOrder=2;S.add(m)}return{a,b}});
  /* anelles d'aigua */
  const ON=Array.from({length:8},()=>{const m=new THREE.Mesh(new THREE.RingGeometry(.86,1,40),new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.y=-.62;m.visible=false;S.add(m);return{m,t:9}});let on0=0;
  const xof=(x,z,k)=>{const o=ON[on0++%8];o.t=0;o.k=k;o.m.position.x=x;o.m.position.z=z;fx.burst(x,-.3,z,Math.round(12*k),['#ffffff','#bff1f7','#7fdcf2'],1.3*k)};
  /* ---- el pop: el mateix cos i els mateixos tentacles que el de la sortida del tauler, i el jugador que mana assegut al cap ---- */
  const B=new THREE.Group(),PS=.37,TS=.4,{eyes,mouth}=Board3D.popPeces.cos(B),NA=8,{G:tG,NB,bones,inv}=Board3D.popPeces.bracos(NA);S.add(B);B.traverse(m=>{if(m.isMesh)m.castShadow=true});eyes.forEach(e=>e.e.traverse(m=>m.castShadow=false));
  /* celles d'enfadat */
  const cel=[-1,1].map(s=>{const m=new THREE.Mesh(kit.ball(14,10),new THREE.MeshStandardMaterial({color:'#8f2430',roughness:.6}));m.scale.set(3.5,.95,1.3);m.position.set(s*5,24.2,9.9);B.add(m);return m});
  const geg=actor(B,A.charOf(sol),{bare:1});geg.g.scale.setScalar(4.9);geg.g.position.set(0,30.6,-4.6);
  const tm=new THREE.SkinnedMesh(tG,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5,side:THREE.DoubleSide}));tm.bind(new THREE.Skeleton(bones,inv),new THREE.Matrix4());tm.frustumCulled=false;tm.castShadow=tm.receiveShadow=true;S.add(tm);
  /* cada tentacle va d'una postura a una altra (4 punts d'una corba); la punta hi arriba amb retard, com un fuet */
  const up=V(0,1,0),br=Array.from({length:NA},(_,i)=>{const k=i-3.5,b=V(k*1.8,-1.6,PZ+4.3-Math.abs(k)*1.15),q=()=>[b.clone(),V(),V(),V()];return{i,k,b,a:q(),z:q(),t:1,T:1,s:'lliure',sw:1}});
  const quiet=(A0,o)=>{const k=A0.k,s=Math.sign(k),h=1.9+Math.abs(k)*1.15+(A0.i%2)*.5;o[1].copy(A0.b).add(a0.set(k*.55,h*.7,1.6));o[2].copy(A0.b).add(a0.set(k*1.05+s*.6,h*1.25,1.2));o[3].copy(A0.b).add(a0.set(k*1.15+s*2.2,h*1.1,2.1))},
    a0=V(),d0=V(),
    alcat=(A0,o,x,z)=>{d0.set(x-A0.b.x,0,z-A0.b.z);o[1].copy(A0.b).add(a0.set(0,7,-.4));o[2].copy(A0.b).addScaledVector(d0,.12).add(a0.set(0,13.5,0));o[3].copy(A0.b).addScaledVector(d0,.62).add(a0.set(0,11.5,0))},
    baix=(A0,o,x,z)=>{d0.set(x-A0.b.x,0,z-A0.b.z);const L=d0.length();d0.divideScalar(L);o[1].copy(A0.b).addScaledVector(d0,L*.2).add(a0.set(0,9.5,0));o[2].set(x,4.2,z).addScaledVector(d0,-3.2);o[3].set(x,.62,z).addScaledVector(d0,1.15)},
    va=(A0,T,f,x,z)=>{const k=clamp(A0.t/A0.T,0,1);if(k>=.5)A0.a.forEach((v,i)=>v.copy(A0.z[i]));f(A0,A0.z,x,z);A0.t=0;A0.T=T};
  br.forEach(b=>{quiet(b,b.a);quiet(b,b.z)});
  const pt=Array.from({length:NB},()=>V()),tn=V(),nn=V(),xx=V(),sd=V(),bez=(o,f,v)=>{const q=1-f;return v.set(0,0,0).addScaledVector(o[0],q*q*q).addScaledVector(o[1],3*q*q*f).addScaledVector(o[2],3*q*f*f).addScaledVector(o[3],f*f*f)},p1=V(),p2=V();
  const doblega=(b,dt)=>{b.t+=dt;const k=b.t/b.T,D=1-sub;b.sw+=((b.s==='lliure'?1:b.s==='alcat'?.35:0)-b.sw)*Math.min(1,dt*(b.s==='cop'?40:6));
    for(let j=0;j<NB;j++){const f=j/(NB-1),w=ease(clamp(k*1.35-.35*f,0,1));bez(b.a,f,p1);bez(b.z,f,p2);pt[j].copy(p1).lerp(p2,w);const s=b.sw*f;pt[j].x+=Math.sin(tt*2.1+b.i*1.7-f*3.2)*1.15*s;pt[j].y+=Math.sin(tt*2.8+b.i-f*2.4)*.5*s-D*14;pt[j].z+=Math.cos(tt*1.7+b.i*2.3-f*3)*.7*s;
      /* la punta s'enrosca quan no pega */if(f>.62&&b.sw>.05){const u=(f-.62)/.38,r=1.15*b.sw*u,g=u*4.2;pt[j].x+=Math.sign(b.k)*(Math.cos(g)-1)*r;pt[j].y+=Math.sin(g)*r*.9}}
    a0.copy(b.z[3]).sub(b.b).setY(0);if(a0.lengthSq()<.01)a0.set(0,0,1);a0.normalize();sd.set(-a0.z,0,a0.x);
    for(let j=0;j<NB;j++){tn.copy(pt[Math.min(NB-1,j+1)]).sub(pt[Math.max(0,j-1)]).normalize();nn.crossVectors(sd,tn);if(nn.lengthSq()<1e-3)nn.copy(up);nn.normalize();xx.crossVectors(tn,nn).normalize();xx.multiplyScalar(TS);nn.multiplyScalar(TS);tn.multiplyScalar(TS);bones[b.i*NB+j].matrixWorld.makeBasis(xx,tn,nn).setPosition(pt[j])}};
  /* ---- els que corren ---- */
  const TOR=new THREE.TorusGeometry(.95,.34,12,28),torT=canvasTex(256,16,(g,w,h)=>{for(let i=0;i<8;i++){g.fillStyle=i%2?'#ffffff':'#ff4d5e';g.fillRect(i*w/8,0,w/8+1,h)}}),torM=new THREE.MeshStandardMaterial({map:torT,roughness:.5});
  const cs=pug.map((p,i)=>{const a=actor(S,A.charOf(p)),col=p.color||'#3a86ff',g=a.g,f=[5,6,9,10,0][i];g.scale.setScalar(1.06);
    const rg=new THREE.Mesh(new THREE.RingGeometry(.62,.84,32),new THREE.MeshBasicMaterial({color:col,toneMapped:false}));rg.rotation.x=-Math.PI/2;rg.position.y=.06;g.add(rg);const nt=tag(p.name,{bg:col,col:'#fff',h:.68});nt.position.y=3.7;g.add(nt);const to=new THREE.Mesh(TOR,torM);to.rotation.x=Math.PI/2;to.position.y=.75;to.visible=false;g.add(to);
    return{p,a,g,rg,nt,to,x:cx(f),z:cz(f),y:.22,vx:0,vz:0,jx:0,jz:0,yaw:0,s:'viu',t:0,out:0,vist:0,rk:0,wf:f,th:rnd(.4,1.4),k:i}}),of=new Map(cs.map(c=>[c.p,c])),vius=()=>cs.filter(c=>c.s==='viu');
  const raw=(p,m)=>{if(!p.bot&&p.conn&&p.conn.open)try{p.conn.send(Object.assign({t:'gps'},m))}catch(e){}};
  /* ---- marcador ---- */
  st.add(`<div class="scb">${cs.map((c,i)=>`<div class="pill" id="px${i}" style="font-size:24px">${A.headHTML(c.p,50)}<span></span></div>`).join('')}</div>`);
  st.add(`<div class="pill" id="pxs" style="right:112px;top:20px;font-size:24px;background:${SC};color:#fff">${A.headHTML(sol,54)}<span></span></div>`);
  const hud=()=>{cs.forEach((c,i)=>{const e=$('#px'+i),v=c.s==='viu'?'':'a l\'aigua';if(e&&c.tx!==v){c.tx=v;e.lastElementChild.textContent=v;e.style.opacity=v?.5:1}});const e=$('#pxs'),v=(n-vius().length)+' de '+n;if(e&&e.tx!==v){e.tx=v;e.lastElementChild.textContent=v}};
  let tt=0,rt=0,run=false,cd=0,xoc=0,sub=1,fi=null,riu=0,tomb=0,sq=0,sv=0,mira=null;const HT=[];
  const cel4=(x,z)=>{const c=Math.floor(x/W+2),r=Math.floor(z/W+2);return c<0||c>3||r<0||r>3?-1:r*4+c},ferm=i=>i>=0&&F[i].s<2,
    avisa=()=>raw(sol,{al:run&&cd<=0?1:0,f:F.map(f=>f.s).join('')});
  const pica=i=>{if(!run||cd>0||!(i>=0&&i<16)||F[i].s)return;const L=br.filter(b=>b.s==='lliure');if(!L.length)return;const x=cx(i),z=cz(i),b=L.sort((a,b)=>Math.abs(a.b.x-x*.8)-Math.abs(b.b.x-x*.8))[0];
      cd=CD*lerp(1,FI,clamp(rt/SECS,0,1));F[i].s=1;F[i].t=0;b.s='alcat';va(b,.5,alcat,x,z);HT.push({i,b,t:0,x,z,p:0});A.sfx('whoosh');avisa()},
    fora=c=>{c.s='vola';c.t=0;c.x0=c.x;c.z0=c.z;c.out=rt;tomb++;riu=1.3;const s=c.x===0?(c.k%2?1:-1):Math.sign(c.x);c.x1=s*(HB2+2.5);c.z1=-2.6+cs.filter(o=>o!==c&&o.s!=='viu'&&Math.sign(o.x1)===s).length*2.5;c.jx=c.jz=c.vx=c.vz=0;A.sfx('bad');A.mg(c.p,{g:'buzz'});if(!PR0)A.mg(c.p,{g:'msg',msg:'A l\'aigua! Mira la tele'})},
    cop=h=>{const f=F[h.i];f.s=2;f.t=0;f.m.visible=false;xoc=1;sv-=1.6;A.sfx('crash');xof(h.x,h.z,1.5);fx.burst(h.x,.6,h.z,14,['#d89a5b','#8a5a37','#f3cf94'],1.4);
      for(let k=0;k<2;k++){const q=TROS[tk0++%10];q.t=0;q.x=h.x;q.z=h.z;q.r=f.m.rotation.y;q.vy=rnd(6,8.5);q.w=rnd(3,6)}
      F.forEach(g=>{if(g!==f)g.v-=5.5/(1+Math.hypot(cx(g.i)-h.x,cz(g.i)-h.z)*.45)});for(const c of cs)if(c.s==='viu'&&cel4(c.x,c.z)===h.i)fora(c);avisa()};
  A.listen((p,d)=>{if(p===sol){if(d.a==='pica')pica(+d.v|0);return}const c=of.get(p);if(c&&d.a==='mv'&&Array.isArray(d.v)&&isFinite(d.v[0])&&isFinite(d.v[1])){c.jx=clamp(+d.v[0],-1,1);c.jz=clamp(+d.v[1],-1,1)}});
  /* ---- bots ---- */
  const veins=i=>[[-1,0],[1,0],[0,-1],[0,1]].map(([a,b])=>{const c=(i&3)+a,r=(i>>2)+b;return c<0||c>3||r<0||r>3?-1:r*4+c}).filter(i=>i>=0),sort=i=>veins(i).filter(j=>F[j].s===0).length;
  let bt=.8;const botSol=dt=>{if(cd>0)return;bt-=dt;if(bt>0)return;bt=rnd(.03,.25);const L=vius();if(!L.length)return;
      /* busca el que té menys sortides o els que van junts; de vegades li talla el pas en lloc d'anar-hi de dret */
      const c=L.map(c=>{const i=cel4(c.x,c.z);return[i,sort(i)-L.filter(o=>cel4(o.x,o.z)===i).length*1.5+rnd(0,2)]}).sort((a,b)=>a[1]-b[1])[0];if(c[0]<0)return;const v=veins(c[0]).filter(j=>F[j].s===0);pica(Math.random()<.25&&v.length?pick(v):F[c[0]].s?(v.length?pick(v):-1):c[0])},
    botCorre=(c,dt)=>{const i=cel4(c.x,c.z);if(i<0)return;const h=HT.find(h=>h.i===i&&!h.p);
      if(h){if(c.vist!==h){c.vist=h;c.rk=rnd(.16,.36);c.err=Math.random()<.04}c.rk-=dt;if(c.rk<=0&&!c.err&&(c.wf===i||!ferm(c.wf)||F[c.wf].s)){const v=veins(i).filter(j=>F[j].s===0);if(v.length)c.wf=v.map(j=>[j,sort(j)+rnd(0,1.5)]).sort((a,b)=>b[1]-a[1])[0][0]}}
      else{if(F[c.wf].s&&c.wf!==i)c.wf=i;if((c.th-=dt)<0){c.th=rnd(1,2.8);const v=veins(i).filter(j=>F[j].s===0).map(j=>[j,sort(j)+rnd(0,2)]).sort((a,b)=>b[1]-a[1]);if(v.length&&v[0][1]>sort(i))c.wf=v[0][0]}}
      const o=((c.k%3)-1)*.55,dx=cx(c.wf)+o-c.x,dz=cz(c.wf)+((c.k&1)-.5)*.7-c.z,d=Math.hypot(dx,dz);const k=d<.15?0:Math.min(1,d*1.5);c.jx=d?dx/d*k:0;c.jz=d?dz/d*k:0};
  const step=dt=>{tt+=dt;if(run)rt+=dt;xoc*=Math.exp(-dt*7);riu=Math.max(0,riu-dt);if(cd>0&&(cd-=dt)<=0)avisa();if(run&&sol.bot)botSol(dt);
    for(let i=HT.length-1;i>=0;i--){const h=HT[i];h.t+=dt;if(h.p===0&&h.t>AV-.17){h.p=1;h.b.s='cop';va(h.b,.17,baix,h.x,h.z)}if(h.p===1&&h.t>=AV){h.p=2;cop(h)}if(h.p===2&&h.t>AV+.38){h.b.s='torna';va(h.b,.6,quiet);h.p=3}if(h.p===3&&h.t>AV+.85){h.b.s='lliure';HT.splice(i,1)}}
    for(const f of F){f.t+=dt;f.v+=(-70*f.y-7*f.v)*dt;f.y+=f.v*dt;if(f.s===2&&f.t>REG){f.s=3;f.t=0;f.m.visible=true}else if(f.s===3&&f.t>.9){f.s=0;f.t=0;f.v+=1.2;avisa()}}
    for(const c of cs){if(c.s==='viu'){if(run&&c.p.bot)botCorre(c,dt);const l=Math.max(1,Math.hypot(c.jx,c.jz)),k=Math.min(1,dt*13);c.vx+=(c.jx/l*VP-c.vx)*k;c.vz+=(c.jz/l*VP-c.vz)*k;
        /* les vores i els forats aturen: només et tomba el tentacle */
        const M=.34,L=HB2-.45;let x=clamp(c.x+c.vx*dt,-L,L),z=clamp(c.z+c.vz*dt,-L,L);if(!ferm(cel4(x+Math.sign(c.vx)*M,c.z))&&Math.abs(x+Math.sign(c.vx)*M)<HB2)x=c.x;if(!ferm(cel4(x,z+Math.sign(c.vz)*M))&&Math.abs(z+Math.sign(c.vz)*M)<HB2)z=c.z;if(ferm(cel4(x,z))){c.x=x;c.z=z}}
      else{c.t+=dt;if(c.s==='vola'){const k=clamp(c.t/1.05,0,1);c.x=lerp(c.x0,c.x1,k);c.z=lerp(c.z0,c.z1,k);c.y=lerp(.3,-1.5,k)+Math.sin(k*Math.PI)*6.5;if(k===1){c.s='mar';c.t=0;c.to.visible=true;A.sfx('splash');xof(c.x,c.z,1.2)}}
        else if(PR0&&c.t>1.6){const L=F.filter(f=>f.s===0);if(L.length){const f=pick(L);c.x=cx(f.i);c.z=cz(f.i);c.wf=f.i;c.s='viu';c.to.visible=false}}}}
    /* que no es posin l'un a sobre de l'altre */
    for(const a of cs)for(const b of cs)if(a.k<b.k&&a.s==='viu'&&b.s==='viu'){const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz)||.01;if(d<.95){const m=(.95-d)*.5;for(const[c,s]of[[a,-1],[b,1]]){const x=c.x+dx/d*m*s,z=c.z+dz/d*m*s;if(cel4(x,z)===cel4(c.x,c.z)&&Math.abs(x)<HB2-.4&&Math.abs(z)<HB2-.4){c.x=x;c.z=z}}}}};
  /* ---- dibuix ---- */
  const lk=V();let cau=0;
  const draw=dt=>{wv.offset.set(tt*.012,tt*.018);esc.forEach((m,i)=>{m.scale.setScalar(1+.025*Math.sin(tt*1.6+i*2));m.rotation.z=Math.sin(tt*.2+i)*.1});sura.forEach(({o,i})=>{o.position.y=-.62+Math.sin(tt*1.5+i*2)*.16;o.rotation.set(Math.sin(tt*1.1+i)*.22,i*1.3+tt*.06,1.2+Math.cos(tt*1.3+i*3)*.2)});
    F.forEach(f=>{const o=Math.sin(tt*1.6+cx(f.i)*.32+cz(f.i)*.22)*.09,k=f.s===3?ease(clamp(f.t/.9,0,1)):1,tr=f.s===1?Math.sin(tt*46)*.035*f.t:0;f.alt=o+f.y-(1-k)*2.2;f.m.position.set(cx(f.i)+tr,f.alt,cz(f.i));f.m.rotation.x=Math.cos(tt*1.6+cz(f.i)*.22)*.012+(1-k)*.35;f.m.rotation.z=Math.cos(tt*1.6+cx(f.i)*.32)*.016});
    TROS.forEach(q=>{q.t+=dt;q.o.visible=q.t<1.5;if(!q.o.visible)return;const s=q.s;q.o.position.set(q.x+Math.sin(q.r)*s*q.t*2.6,.1+q.vy*q.t-11*q.t*q.t,q.z+Math.cos(q.r)*s*q.t*2.6);q.o.rotation.set(s*q.t*q.w,q.r,q.t*q.w*.4)});
    ON.forEach(o=>{o.t+=dt;const k=o.t/.9;o.m.visible=k<1;if(k<1){o.m.scale.setScalar(1+k*4.5*o.k);o.m.material.opacity=(1-k)*.8}});
    OM.forEach((q,i)=>{const h=HT[i],v=!!h&&h.p<2;q.a.visible=q.b.visible=v;if(!v)return;const k=clamp(h.t/AV,0,1),y=F[h.i].alt+.29;q.a.position.set(h.x,y,h.z);q.a.material.opacity=lerp(.45,1,k);q.b.position.set(h.x,y+.02,h.z);q.b.scale.setScalar(lerp(1.75,.35,k));q.b.material.opacity=.6+.4*Math.sin(tt*24)});
    cs.forEach((c,i)=>{const w=fi==='pug',v=Math.hypot(c.vx,c.vz),g=c.g;let y=c.y;if(c.s==='viu'){const f=F[cel4(c.x,c.z)];y=(f?f.alt:0)+.24+(w?Math.abs(Math.sin(tt*8+i))*.8:0);c.y=y}else if(c.s==='mar')y=-1.45+Math.sin(tt*2+i)*.12;
      c.a.pose(w?'win':c.s!=='viu'?'sad':'');const ty=c.s==='mar'?Math.atan2(-c.x,PZ*.3-c.z):w||fi?0:v>.4?Math.atan2(c.vx,c.vz):c.yaw;c.yaw+=Math.atan2(Math.sin(ty-c.yaw),Math.cos(ty-c.yaw))*Math.min(1,dt*13);g.position.set(c.x,y,c.z);g.rotation.set(c.s==='vola'?c.t*9:0,c.yaw,c.s==='vola'?c.t*4:0);c.rg.visible=c.s==='viu';c.nt.visible=c.s!=='vola';c.a.step(dt,c.s==='viu'?v*.8:0)});
    /* el pop: respira, mira on pica, s'aixafa amb cada cop; si perd, s'enfonsa */
    if(fi==='pug')cau+=dt;const f0=fi==='pug'?clamp((cau-.9)/1.5,0,1):0;sub=1-f0*f0;for(let k=0;k<2;k++){sv+=(-150*sq-9*sv)*dt/2;sq+=sv*dt/2}const bt5=tt*3.4,win=fi==='sol',jo=win||riu>0;
    B.position.set(0,-3+Math.sin(bt5*.5)*.25+(win?Math.abs(Math.sin(tt*6))*1.1:0)-(1-sub)*17,PZ);const h=HT.length?HT[HT.length-1]:null;B.rotation.set(.1+(h&&h.p<1?-.09:h&&h.p<3?.1:0)*1,clamp((h?h.x:0)*.028,-.2,.2),Math.sin(bt5*.5)*.03);const pu=1+Math.sin(bt5)*.012-sq*.5;B.scale.set(PS*pu,PS*(1+sq),PS*pu);B.updateMatrixWorld();
    lk.set(h?h.x:Math.sin(tt*.8)*5,.5,h?h.z:3);eyes.forEach((e,i)=>{p1.copy(lk);B.worldToLocal(p1).sub(e.e.position);const ax=clamp(-Math.atan2(p1.y,Math.hypot(p1.x,p1.z)),-.6,.5),ay=clamp(Math.atan2(p1.x,p1.z),-.6,.6),k=Math.min(1,dt*14);e.lk.rotation.x+=(ax-e.lk.rotation.x)*k;e.lk.rotation.y+=(ay-e.lk.rotation.y)*k;e.lid.rotation.x=-.42+(tt%3.7<.13&&!h?1.7:0);e.lid.rotation.z=fi==='pug'?0:(i?1:-1)*.2;cel[i].rotation.z=(i?1:-1)*(fi==='pug'?-.3:jo?.15:.42);cel[i].position.y=fi==='pug'||jo?25.2:23.9+(h&&h.p<1?-.4:0)});
    mouth.scale.set(jo?1.35:.85,jo?1.4+Math.sin(tt*18)*.25:h&&h.p<1?.35:.55,1);geg.pose(jo?'win':fi==='pug'?'sad':'');geg.step(dt,0);br.forEach(b=>doblega(b,dt));
    hud();fx.step(dt);const k=Math.tan(C.fov*Math.PI/360),D=Math.max(12.1/k,11/k/C.aspect);C.position.set(Math.sin(tt*55)*xoc*.14,3+D*.5+Math.sin(tt*60)*xoc*.2,-6+D*.866);C.lookAt(0,3,-6);st.render()};
  const tic=dt=>{step(dt);draw(dt)},wait=ms=>play(ms,tic);
  /* ---- la partida ---- */
  pug.forEach(p=>A.mg(p,{g:'golf'}));A.mg(sol,{g:'popf',col:SC});hud();
  if(!PR0){const o=title(st,`${A.esc(sol.name)} és el pop!<small>${n>1?'Els altres, no us quedeu quiets!':A.esc(pug[0].name)+', no et quedis quiet!'}</small>`);A.sfx('ready');await wait(1900);o();await count(st,tic)}else await wait(500);
  run=true;avisa();const clk=PR0?()=>{}:clock(st);let av=0;
  await play(PR0?1e9:(SECS+3)*1000,dt=>{tic(dt);if((av+=dt)>1){av=0;avisa()}if(PR0)return;clk(SECS-rt);return!(rt>=SECS||!vius().length)});
  run=false;A.stop();const Wn=!vius().length;cs.forEach(c=>c.jx=c.jz=c.vx=c.vz=0);HT.forEach(h=>{if(h.p<2){F[h.i].s=0;va(h.b,.6,quiet);h.b.s='lliure'}});if(!Wn)HT.length=0;
  if(Wn)await wait(1100);fi=Wn?'sol':'pug';
  A.mg(sol,{g:'msg',msg:Wn?'Has guanyat! Mira la tele':'S\'han salvat! Mira la tele'});A.mgAll(pug,{g:'msg',msg:Wn?'Tots a l\'aigua! Mira la tele':'Heu guanyat! Mira la tele'});
  if(!Wn){A.sfx('whoosh');await wait(1500);xof(0,PZ+3,2.2);A.sfx('splash');await wait(700)}A.sfx('fanfare');{const L=vius(),o=title(st,Wn?`${A.esc(sol.name)} guanya!<small>${n>1?'Tots a l\'aigua':A.esc(pug[0].name)+' és a l\'aigua'}</small>`:`${n>1?'Guanyen els del rai!':A.esc(pug[0].name)+' guanya!'}<small>${L.length===1?A.esc(L[0].p.name)+' ha aguantat dret':L.length+' han aguantat drets'}</small>`);await wait(2600);o()}
  sol.mgRes=tomb+' a l\'aigua';cs.forEach(c=>c.p.mgRes=c.s==='viu'?'Dret!':Math.round(c.out)+' s');
  const P0=[...cs].sort((a,b)=>(b.s==='viu'?1e9:b.out)-(a.s==='viu'?1e9:a.out)).map(c=>c.p),ord=Wn?[sol,...P0]:[...P0,sol];ord.forEach(p=>{const w=(p===sol)===Wn;p.mgLabel=w?'Guanya':'Perd';if(!PR0)p.mgDau=w?[6,6]:[6]});
  await results(st,ord.map(p=>({p,txt:((p===sol)===Wn?'★ ':'')+p.mgRes,n:(p===sol)===Wn?1:2})),PR0?1800:4000,tic);return Object.assign(ord,{team:true})}

/* ---------- comandaments del mòbil ---------- */
let PONG=null;const buzz=v=>{try{navigator.vibrate(v)}catch(e){}};
/* dits sobre un requadre. A cada avís, el mòbil diu quins dits hi ha de debò a la pantalla: així cap dit es queda enganxat ni es perd.
   down/move(p) amb p={id,x,y}; up(p,ok): ok és fals si el sistema ha tallat el toc. Torna els dits que hi ha ara, de més vell a més nou */
/* amb la pantalla dreta, el CSS (game.js) gira tot el comandament 90°. El dit i els requadres es donen sempre com es veuen amb el mòbil de costat */
const turned=()=>document.body.classList.contains('playing')&&!document.body.classList.contains('dret')&&matchMedia('(orientation:portrait)').matches,
  rect=el=>{const r=el.getBoundingClientRect();return turned()?{left:r.top,right:r.bottom,top:innerWidth-r.right,bottom:innerWidth-r.left,width:r.height,height:r.width}:r};
function fingers(el,on){const F=new Map(),
  /* posició des del document i no des de la finestra: a l'iPhone, després del teclat, la finestra pot quedar desplaçada i el toc sortia més amunt del dit */
  X=t=>t.pageX+document.documentElement.getBoundingClientRect().left,Y=t=>t.pageY+document.documentElement.getBoundingClientRect().top,live=()=>document.body.contains(el),f=(k,...a)=>on[k]&&live()&&on[k](...a);el.style.touchAction='none';
  const mine=e=>el.contains(e.target)&&!e.target.closest('button'); /* els botons de dins van a part */
  const put=(id,x,y)=>{if(turned())[x,y]=[y,innerWidth-x];const o=F.get(id);if(!o){const p={id,x,y};F.set(id,p);f('down',p)}else if(o.x!==x||o.y!==y){o.x=x;o.y=y;f('move',o)}},drop=(id,ok)=>{const p=F.get(id);if(p){F.delete(id);f('up',p,ok)}};
  const sync=e=>{if(e.cancelable&&mine(e))e.preventDefault();const now=[...e.touches].filter(mine),end=e.type==='touchend'?[...e.changedTouches]:[];
    for(const t of end)if(F.has(t.identifier))put(t.identifier,X(t),Y(t));
    for(const id of[...F.keys()])if(id!=='m'&&!now.some(t=>t.identifier===id))drop(id,end.some(t=>t.identifier===id));for(const t of now)put(t.identifier,X(t),Y(t))};
  for(const t of['touchstart','touchmove','touchend','touchcancel'])el.addEventListener(t,sync,{passive:false});
  /* ratolí, per provar-ho a l'ordinador */
  const ms=g=>e=>{if(e.pointerType==='mouse'&&mine(e))g(e)};el.addEventListener('pointerdown',ms(e=>{e.preventDefault();try{el.setPointerCapture(e.pointerId)}catch(_){}put('m',e.clientX,e.clientY)}));el.addEventListener('pointermove',ms(e=>{if(F.has('m'))put('m',e.clientX,e.clientY)}));
  el.addEventListener('pointerup',ms(()=>drop('m',true)));el.addEventListener('pointercancel',ms(()=>drop('m',false)));return F}
/* joystick flotant: el centre és allà on poses el dit. cb(x,y) de -1 a 1, i es repeteix per si se'n perd cap */
function joy(pad,cb,hx,gr){hx=hx||.5; /* gr: mida del joystick; més gran vol dir més recorregut i, per tant, més suau */ /* hx: on descansa el joystick, d'esquerra (0) a dreta (1); tocant, surt on hi ha el dit */
  const ll=pad.closest('.lnd'),R=Math.min(innerWidth,innerHeight)*.16*(gr||1);Object.assign(pad.style,{position:'relative',borderRadius:'26px',border:'4px solid #1f2d3d',background:'radial-gradient(circle,#fff,#dbe7ee)',touchAction:'none',overflow:'hidden'});
  const c=(s,css)=>`<i style="position:absolute;width:${s*2}px;height:${s*2}px;margin:-${s}px 0 0 -${s}px;border-radius:50%;left:50%;top:50%;pointer-events:none;${css}"></i>`;pad.innerHTML=c(R,'background:#c4d3dd;border:4px solid #1f2d3d;box-sizing:border-box')+c(R*.5,'background:#ff5a5f;border:5px solid #fff;box-shadow:0 4px 0 rgba(0,0,0,.3);box-sizing:border-box');
  const[b,k]=pad.children;let x=0,y=0,id=null,ox=0,oy=0,lx=0,ly=0,lt=0,tm=null;
  const show=()=>{if(id===null){for(const e of[b,k]){e.style.left=hx*100+'%';e.style.top='50%'}return} /* en tant per cent: segueix al seu lloc si es gira el mòbil */const r=rect(pad),w=pad.clientLeft,X=ox-r.left-w,Y=oy-r.top-w;b.style.left=X+'px';b.style.top=Y+'px';k.style.left=X+x*R+'px';k.style.top=Y+y*R+'px'};
  /* cada canvi s'envia de seguida (com a molt un cada 45 ms; si no, just quan toca) */
  show();const push=f=>{const n=performance.now(),X=Math.round(x*100)/100,Y=Math.round(y*100)/100;if(!f&&X===lx&&Y===ly&&n-lt<300)return;if(f||n-lt>=45){clearTimeout(tm);tm=null;lx=X;ly=Y;lt=n;cb(X,Y)}else if(!tm)tm=setTimeout(()=>{tm=null;push(1)},45-(n-lt))};
  /* el centre és exactament on toques: posar-hi el dit no mou mai el ninot */
  const full=R*.8,start=p=>{id=p.id;ox=p.x;oy=p.y;mov(p)};
  /* recorregut que cal per anar a tota velocitat en la direcció (ux,uy): menys si la vora de la pantalla és a prop.
     La direcció és sempre la del dit: abans, a prop de les vores, es torçava cap a la vora i el ninot s'hi quedava encallat */
  const cal=(ux,uy)=>{const[W,H]=turned()?[innerHeight,innerWidth]:[innerWidth,innerHeight],t=(o,u,M)=>u>.001?(M-o)/u:u<-.001?-o/u:1e9;return clamp(Math.min(t(ox,ux,W),t(oy,uy,H))-8,full*.35,full)};
  const mov=p=>{let dx=p.x-ox,dy=p.y-oy;const l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;
    /* si el dit va més enllà del cercle, el centre el segueix: en canviar de sentit respon a l'instant */
    const q=l===1&&p.x===ox&&p.y===oy?0:Math.min(1,l/cal(dx,dy));if(l>full){ox=p.x-dx*full;oy=p.y-dy*full}
    /* zona morta petita, i a partir d'allà puja des de zero, sense salt */
    const g=q<.1?0:(q-.1)/.9;x=dx*g;y=dy*g;show();push()};
  const free=()=>{id=null;x=y=0;show();push(1)};
  /* mana l'últim dit que ha tocat: un dit que només aguanta el mòbil no bloqueja el joystick. Si s'aixeca, hi torna el que encara hi sigui */
  /* apaïsat, respon tota la pantalla menys els botons: les vores i les cantonades del requadre també */
  const F=fingers(ll||pad,{down(p){start(p);buzz(10)},move(p){if(p.id===id)mov(p)},up(p){if(p.id!==id)return;const o=[...F.values()].pop();if(o)start(o);else free()}});
  /* si l'app passa a segon pla, el joystick torna al centre */
  const bye=()=>{if(!document.body.contains(pad)){removeEventListener('blur',bye);document.removeEventListener('visibilitychange',bye);return}F.clear();if(id!==null||x||y)free()};addEventListener('blur',bye);document.addEventListener('visibilitychange',bye);
  const iv=setInterval(()=>document.body.contains(pad)?push():clearInterval(iv),40)}
let GPS=null,RUN=null;
function phone(d,send,box){GPS=null;if(d.g==='msg'&&FIGS[d.fig])figure(d.fig); /* la figura de la ronda es va carregant mentre es llegeix el missatge */
  const q=s=>box.querySelector(s),live=e=>document.body.contains(e);
  if(d.g==='pong'){PONG&&PONG(d.v);return true}
  if(d.g==='buzz'){buzz([80,40,120]);return true}
  if(d.g==='run'){
    /* joystick: a fons, ràpid; una mica, a poc a poc. El botó t'atura a l'instant i, si el mantens mig segon, ja no et mous més.
       La pantalla d'espera i la de córrer són la mateixa: si ja tens el dit posat, arrenques de seguida */
    if(!d.wait&&RUN&&RUN.k===d.k&&live(RUN.el)){RUN.go();return true}
    box.innerHTML=`<div class="lnd" style="grid-template-rows:auto 1fr;gap:10px"><b style="grid-column:1/-1;text-align:center;font:400 24px 'Titols';color:#1f2d3d">Atura't als ${+d.target} metres <span id="rs"></span></b><div id="rj"></div>
      <button id="rend" style="position:relative;overflow:hidden;touch-action:none;opacity:.5"><i style="position:absolute;inset:0;width:0;background:#2e9e4f"></i><span style="position:relative">✋<br>JA HI SÓC!<small style="display:block;font:800 clamp(12px,4vmin,18px) Nunito,sans-serif;margin-top:6px">Mantén premut mig segon</small></span></button></div>`;
    const el=q('.lnd'),rb=q('#rend'),bar=rb.firstElementChild;let dist=0,v=0,z=0,done=false,on=false,hold=0,last=0,ls=0,t0=0;
    joy(q('#rj'),(x,y)=>{const m=Math.min(1,Math.hypot(x,y));z=Math.abs(x)<.12?0:Math.sign(x)*m});
    const fin=()=>{if(done)return;done=true;buzz(60);send('runend',[Math.round(dist*10)/10,0,d.k]);box.innerHTML='<h2>T\'has aturat!</h2><p>Mira la tele per veure on ets</p>'};
    rb.addEventListener('pointerdown',e=>{e.preventDefault();if(!on)return;try{rb.setPointerCapture(e.pointerId)}catch(_){}hold=performance.now();buzz(20)});for(const k of['pointerup','pointercancel','lostpointercapture'])rb.addEventListener(k,()=>{hold=0});
    const f=now=>{if(done||!live(el))return;const dt=Math.min(.1,(now-last)/1000);last=now;
      const h=hold?(now-hold)/500:0;bar.style.width=Math.max(0,Math.min(1,h))*100+'%';if(h>=1){fin();return}
      /* fang i trossos ràpids. Per sota de mig joystick es va a poc a poc */
      const g=(d.z||[]).find(q=>dist>=q[0]&&dist<q[1]),w=hold?0:Math.sign(z)*Math.pow(Math.abs(z),1.6)*d.speed*(g?g[2]:1);v+=(w-v)*Math.min(1,dt*(hold?16:8));if(Math.abs(v)<.05)v=0;dist=Math.max(0,Math.min(160,dist+v*dt));
      if(now-ls>100){ls=now;send('dist',[Math.round(dist*10)/10,dist>0||v>0?Math.round(v*10)/10:0,d.k])}
      const s=d.secs-(now-t0)/1000,e=q('#rs'),tx='· '+Math.max(0,Math.ceil(s))+' s';if(e.textContent!==tx)e.textContent=tx;if(s<=0){fin();return}requestAnimationFrame(f)};
    RUN={k:d.k,el,go(){if(on)return;on=true;rb.style.opacity=1;t0=last=performance.now();requestAnimationFrame(f)}};if(!d.wait)RUN.go();return true}
  if(d.g==='sides'){
    /* tota la pantalla són dues fletxes: la meitat esquerra i la dreta. Es pot passar d'una a l'altra sense aixecar el dit */
    box.innerHTML=`<h2>${d.title}</h2><p>Mantén premuda una fletxa. Saltes sol!</p><div id="sd" class="fill" style="display:grid;grid-template-columns:1fr 1fr;gap:12px;touch-action:none">${['◀','▶'].map((t,i)=>`<b style="display:grid;place-items:center;border-radius:28px;border:4px solid #1f2d3d;background:${i?'#3a86ff':'#ff5a5f'};color:#fff;font-size:clamp(70px,26vmin,130px);line-height:1;pointer-events:none">${t}\ufe0e</b>`).join('')}</div>`;
    const pad=q('#sd'),bs=[...pad.children];let v=0;const set=()=>{const p=[...F.values()].pop(),r=rect(pad),n=p?(p.x<r.left+r.width/2?-1:1):0;if(n===v)return;v=n;bs.forEach((b,i)=>{const on=v===i*2-1;b.style.transform=on?'scale(.95)':'';b.style.filter=on?'brightness(.8)':''});if(v)buzz(10);send('mv',[v,0])},F=fingers(pad,{down:set,move:set,up:set});
    /* es repeteix per si se'n perd cap */
    const iv=setInterval(()=>{if(!live(pad)){clearInterval(iv);return}send('mv',[v,0])},120),off=()=>{if(!live(pad)){removeEventListener('blur',off);return}F.clear();set()};addEventListener('blur',off);return true}
  if(d.g==='gots'){ /* trilero: els gots en una sola fila, com a la tele */
    const c0=Date.now();box.innerHTML=`<div class="lnd" style="grid-template-columns:repeat(${+d.N},1fr);grid-template-rows:auto 1fr auto;gap:10px"><b style="grid-column:1/-1;text-align:center;font:400 26px 'Titols';color:#1f2d3d">On és la teva bola? <span id="gs"></span></b>${Array.from({length:+d.N},(_,i)=>`<button data-i="${i}" style="background:#d92f45;border:6px solid #ffd166;border-radius:26px 26px 14px 14px">${i+1}</button>`).join('')}<b id="gt" style="grid-column:1/-1;text-align:center;font:400 20px 'Titols';color:#1f2d3d">Toca el got</b></div>`;
    const bs=[...box.querySelectorAll('[data-i]')],tk=()=>{const e=q('#gs');if(!e||!live(e))return clearInterval(iv);e.textContent=Math.max(0,Math.ceil((d.secs||12)-(Date.now()-c0)/1000))+' s'},iv=setInterval(tk,250);tk();
    bs.forEach(b=>b.addEventListener('pointerdown',e=>{e.preventDefault();bs.forEach(x=>{const y=x===b;x.style.background=y?'#2e9e4f':'#d92f45';x.style.opacity=y?1:.55});q('#gt').textContent=`Has triat el ${+b.dataset.i+1}. Encara el pots canviar`;buzz(25);send('got',[+b.dataset.i,d.k])}));return true}
  if(d.g==='foto'){
    /* la teva foto, amb els punts. (t, u i n no es poden fer servir: són de la connexió) */
    const ok=/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(d.im||''),s=+d.s||0;
    box.innerHTML=`<div class="sd"${ok?'':' style="grid-template-columns:minmax(0,1fr)"'}>${ok?`<img src="${d.im}" alt="" style="width:100%;max-height:100%;object-fit:contain;border:8px solid #fff;border-radius:8px;box-shadow:0 4px 14px rgba(0,0,0,.3);box-sizing:border-box">`:''}<div class="col"><b style="font:400 64px/1 'Titols';color:${s>50?'#2ea84f':s?'#e08a00':'#e8484f'}">+${s}</b><h2 id="fm"></h2>${d.sum==null?'':`<p>Total: ${+d.sum} punts</p>`}</div></div>`;q('#fm').textContent=d.msg||'';return true}
  if(d.g==='snap'){
    box.innerHTML=`<div class="sd"><div class="col"><h2>${+d.de>1?`Foto ${+d.k+1} de ${+d.de}`:'Foto al drac!'}</h2><p>Prem quan el drac sigui just al mig${d.k===1?'. No et deixis enganyar!':''}</p></div><button id="snb" style="width:62vmin;max-width:340px;aspect-ratio:1;padding:0;border-radius:50%;margin:0 auto;display:block;background:radial-gradient(circle,#fff 0 52%,#1f2d3d 53% 58%,#ff5a5f 59%);border:8px solid #1f2d3d;touch-action:manipulation;font:400 30px 'Titols';color:#1f2d3d">FOTO!</button></div>`;
    /* es mesura el retard de la connexió perquè la foto surti de l'instant del toc, no de quan arriba a la tele */
    let best=400,k=0;const b=q('#snb');PONG=t=>{best=Math.min(best,(performance.now()-t)/2)};const iv=setInterval(()=>{if(!live(b)||k++>7){clearInterval(iv);return}send('ping',performance.now())},260);
    b.addEventListener('pointerdown',e=>{e.preventDefault();send('snap',[Math.round(best===400?60:best),d.k]);buzz(30);box.innerHTML='<h2>Clic!</h2><p>Mira la tele</p>'},{once:true});return true}
  if(d.g==='putt'){
    /* tirador: estires el dit enrere des d'on toques i el xut surt cap a l'altra banda; com més lluny, més fort */
    box.innerHTML=`<div class="lnd" style="grid-template-columns:1fr"><div id="sl" style="position:relative;border-radius:26px;border:4px solid #1f2d3d;background:#55c76b;overflow:hidden;touch-action:none"><svg style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none"><g id="sg" style="display:none"><circle id="sr" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="4" stroke-dasharray="10 10"/><line id="sb" stroke="#1f2d3d" stroke-width="8" stroke-linecap="round"/><line id="sa" stroke-width="16" stroke-linecap="round"/><polygon id="sh"/><circle id="sf" r="26" fill="#fff" stroke="#1f2d3d" stroke-width="5"/></g><circle id="so" r="26" fill="${/^#[0-9a-f]{3,8}$/i.test(d.c)?d.c:'#fff'}" stroke="#1f2d3d" stroke-width="5"/></svg><b id="st" style="position:absolute;left:0;right:0;bottom:14px;text-align:center;font:400 clamp(18px,6vmin,28px) 'Titols';color:#fff;text-shadow:0 2px 0 rgba(0,0,0,.3);pointer-events:none">Estira enrere i deixa anar</b></div></div>`;
    const pad=q('#sl'),R=Math.min(innerWidth,innerHeight)*.3,set=(s,o)=>{for(const k in o)q(s).setAttribute(k,o[k])};let id=null,ox=0,oy=0,x=0,y=0,lt=0,tm=null,full=false;
    const loc=(X,Y)=>{const r=rect(pad),w=pad.clientLeft;return[X-r.left-w,Y-r.top-w]};
    const rest=()=>{q('#sg').style.display='none';q('#st').style.opacity=1;set('#so',{cx:pad.clientWidth/2,cy:pad.clientHeight/2})};rest();
    const show=()=>{const[X,Y]=loc(ox,oy),k=Math.hypot(x,y),c=`hsl(${Math.round(50-50*k)} 100% 58%)`,L=30+k*R*.8,ux=k?-x/k:0,uy=k?-y/k:0,hx=X+ux*L,hy=Y+uy*L;q('#sg').style.display=k<.12?'none':'';q('#st').style.opacity=0;set('#so',{cx:X,cy:Y});set('#sr',{cx:X,cy:Y,r:R});set('#sb',{x1:X,y1:Y,x2:X+x*R,y2:Y+y*R});set('#sf',{cx:X+x*R,cy:Y+y*R});
      set('#sa',{x1:X,y1:Y,x2:hx,y2:hy,stroke:c});set('#sh',{points:`${hx+ux*34},${hy+uy*34} ${hx-uy*22},${hy+ux*22} ${hx+uy*22},${hy-ux*22}`,fill:c})};
    /* els primers mil·límetres no compten: així un toc sense voler no xuta */
    const val=()=>{const k=Math.hypot(x,y);if(k<.12)return[0,0];const s=-(k-.09)/.91/k;return[Math.round(x*s*1000)/1000,Math.round(y*s*1000)/1000]};
    const push=()=>{const now=performance.now();if(now-lt>=45){lt=now;send('aim',val())}else if(!tm)tm=setTimeout(()=>{tm=null;if(id!==null)push()},45-(now-lt))};
    const mov=e=>{let dx=(e.x-ox)/R,dy=(e.y-oy)/R;const m=Math.hypot(dx,dy),f=m>=1;if(m>1){dx/=m;dy/=m}if(f&&!full)buzz(15);full=f;x=dx;y=dy;show();push()};
    /* deixar anar xuta; si el sistema talla el toc (una trucada, un avís), no */
    fingers(pad,{down(p){if(id!==null)return;id=p.id;ox=p.x;oy=p.y;mov(p);buzz(10)},move(p){if(p.id===id)mov(p)},
      up(p,ok){if(p.id!==id)return;id=null;clearTimeout(tm);tm=null;const v=val(),go=ok&&(v[0]||v[1]);send(go?'putt':'aim',go?v:[0,0]);if(go)buzz(30);x=y=0;rest()}});return true}
  if(d.g==='tira'){
    /* dos tocs: 'dir' para la direcció i 'for' para la força. Cada toc porta l'hora exacta i de quin pas és, perquè un doble toc no compti dues vegades */
    box.innerHTML=`<div class="lnd" style="grid-template-columns:1fr;grid-template-rows:auto minmax(0,1fr)"><h2 id="th" style="background:${d.col};color:#fff;border-radius:18px;padding:6px;margin:0"></h2><button id="vb" style="font-size:clamp(34px,17vmin,84px)"></button></div>`;
    const b=q('#vb');let E='',l=-1e9;const posa=e=>{if(e===E)return;E=e;b.textContent=e==='dir'?'DIRECCIÓ!':e==='for'?'FORÇA!':'Mira la tele';b.style.background=e==='dir'?'#2ea84f':e==='for'?'#ff8a2b':'#8a99a8';const h=q('#th'),w=e!=='dir'&&e!=='for';h.textContent=e==='dir'?'Para la teva línia, la d\'aquest color':e==='for'?'Toca quan la marca sigui on vols caure':d.eq;h.style.background=w?d.col:d.cj||d.col;h.style.color=w?'#fff':d.ct||'#fff'};posa('wait');
    b.addEventListener('pointerdown',e=>{e.preventDefault();const t=performance.now();if(E==='wait'||t-l<90)return;l=t;send('toc',[Math.round(t),E==='dir'?1:2]);buzz(25);b.style.transform='scale(.97)';setTimeout(()=>b.style.transform='',90)});b.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
    GPS=m=>{if(m.es&&live(b))posa(m.es)};return true}
  if(d.g==='golf'){box.innerHTML=`<div class="lnd" style="grid-template-columns:1fr"><div id="rj"></div></div>`;joy(q('#rj'),(x,y)=>send('mv',[x,y]),.24);return true} /* només joystick: dibuixat a l'esquerra, però respon a tota la pantalla */
  if(d.g==='ganxo'){
    /* joystick per moure el ganxo i botó per fer-lo caure allà on és. GPS diu si està a punt (ga) i quants n'ha agafat (ag) */
    box.innerHTML=`<div class="lnd" style="grid-template-rows:auto minmax(0,1fr)"><h2 id="gh" style="grid-column:1/-1;color:#fff;border-radius:18px;padding:6px;margin:0"></h2><div id="rj"></div><button id="rf">AGAFA!</button></div>`;
    const h=q('#gh'),b=q('#rf');let ok=0;h.style.background=d.col;const posa=(a,n)=>{ok=a;h.textContent='Agafats: '+n+' de '+d.tot;b.style.background=a?'':'#8a99a8'};posa(0,0);
    joy(q('#rj'),(x,y)=>send('mv',[x,y]));b.addEventListener('pointerdown',e=>{e.preventDefault();if(!ok)return;send('fire',1);buzz(35)});
    GPS=m=>{if(m.ga!==undefined&&live(b))posa(m.ga,m.ag)};return true}
  if(d.g==='allau'){
    /* un botó per carril, del mateix color que a la tele, i la roca: es toca ROCA i després el carril. GPS: al = pot tirar, rq = li queda la roca */
    box.innerHTML=`<div class="lnd" style="grid-template-columns:repeat(4,1fr);grid-template-rows:minmax(0,1fr) minmax(0,.42fr)">${d.cols.map((c,i)=>`<button class="ac" data-i="${i}" style="font-size:clamp(40px,20vmin,96px);text-shadow:0 3px 0 rgba(31,45,61,.45)">${i+1}</button>`).join('')}<button id="ro" style="grid-column:1/-1;font-size:clamp(22px,8vmin,44px)"></button></div>`;
    const B=[...box.querySelectorAll('.ac')],r=q('#ro');let ok=0,rq=1,arm=0;const posa=()=>{B.forEach((b,i)=>b.style.background=ok?d.cols[i]:'#8a99a8');r.textContent=!rq?'Roca gastada':arm?'Ara tria el carril!':'ROCA GEGANT';r.style.background=!rq?'#8a99a8':arm?'#1f2d3d':'#ff5a5f'};posa();
    B.forEach((b,i)=>b.addEventListener('pointerdown',e=>{e.preventDefault();if(!ok)return;send('tira',[i,arm]);buzz(arm?60:25);ok=0;if(arm){arm=0;rq=0}posa()}));
    r.addEventListener('pointerdown',e=>{e.preventDefault();if(!rq)return;arm=arm?0:1;buzz(15);posa()});
    GPS=m=>{if(m.al!==undefined&&live(r)){ok=m.al;rq=m.rq;if(!rq)arm=0;posa()}};return true}
  if(d.g==='dosb'){
    /* dues fletxes: canviar de carril */
    const f=s=>`<svg viewBox="0 0 100 100" style="height:62%;max-width:70%;pointer-events:none"><path d="${s<0?'M70 14 24 50 70 86Z':'M30 14 76 50 30 86Z'}" fill="#fff" stroke="#fff" stroke-width="12" stroke-linejoin="round"/></svg>`;
    box.innerHTML=`<div class="lnd" style="grid-template-columns:1fr 1fr">${[-1,1].map(s=>`<button class="db" data-s="${s}" aria-label="${s<0?'Esquerra':'Dreta'}" style="background:${d.col};display:grid;place-items:center">${f(s)}</button>`).join('')}</div>`;
    box.querySelectorAll('.db').forEach(b=>b.addEventListener('pointerdown',e=>{e.preventDefault();send('pas',+b.dataset.s);buzz(20);b.style.transform='scale(.96)';setTimeout(()=>b.style.transform='',90)}));return true}
  if(d.g==='popf'){
    /* el rai vist des de dalt, com a la tele: es toca la fusta que es vol trencar. GPS: al = pot picar, f = com està cada fusta (0 bé, 1 a punt, 2 i 3 trencada) */
    box.innerHTML=`<div class="lnd" style="grid-template-columns:repeat(4,1fr);grid-template-rows:repeat(4,minmax(0,1fr));gap:6px;background:#1f9fc4">${Array.from({length:16},(_,i)=>`<button class="pf" data-i="${i}" aria-label="Fusta ${i+1}" style="min-height:0;padding:0;margin:0;border-radius:12px"></button>`).join('')}</div>`;
    const B=[...box.querySelectorAll('.pf')];let ok=0,f='0'.repeat(16);const posa=()=>B.forEach((b,i)=>{const s=+f[i];b.style.background=s>1?'transparent':s===1?'#4a1a4a':ok?'repeating-linear-gradient(90deg,#e0a868 0 31%,#a86f3c 31% 33.3%)':'repeating-linear-gradient(90deg,#a99b8c 0 31%,#857868 31% 33.3%)';b.style.boxShadow=s>1?'inset 0 0 0 3px rgba(255,255,255,.35)':'';b.style.borderColor=s>1?'transparent':''});posa();
    B.forEach((b,i)=>b.addEventListener('pointerdown',e=>{e.preventDefault();if(!ok||f[i]!=='0')return;send('pica',i);buzz(35);ok=0;f=f.slice(0,i)+'1'+f.slice(i+1);posa()}));
    GPS=m=>{if(m.f!==undefined&&live(B[0])){ok=m.al;f=m.f;posa()}};return true}
  if(d.g==='comba'){
    /* un sol botó; cada toc porta l'hora exacta. A dalt, les vides que queden (a vi: el camp n el fa servir la connexió per numerar els missatges) */
    box.innerHTML=`<div class="lnd" style="grid-template-columns:1fr;grid-template-rows:auto minmax(0,1fr)"><h2 style="background:${d.col};color:#fff;border-radius:18px;padding:6px;margin:0"><span>${d.eq.replace(/</g,'&lt;')}</span> <span id="vv" style="font-family:Nunito,sans-serif;letter-spacing:3px"></span></h2><button id="vb" style="font-size:clamp(38px,20vmin,96px);background:${d.cj};color:#fff;text-shadow:0 3px 0 rgba(31,45,61,.45)">SALTA!</button></div>`;
    const b=q('#vb');let l=-1e9,vi=-1;const vides=n=>{if(n===vi)return;vi=n;q('#vv').textContent='♥'.repeat(n);if(!n&&d.vi){b.textContent='Anima el teu equip!';b.style.background='#8a99a8';b.style.fontSize='clamp(26px,10vmin,48px)'}};vides(d.vi);
    b.addEventListener('pointerdown',e=>{e.preventDefault();const t=performance.now();if(d.vi&&!vi||t-l<90)return;l=t;send('salt',[Math.round(t),0]);buzz(18);b.style.filter='brightness(1.25)';b.style.transform='scale(.97)';setTimeout(()=>{b.style.filter=b.style.transform=''},90)});b.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
    GPS=m=>{if(m.vi!==undefined&&live(b)&&d.vi)vides(m.vi)};return true}
  if(d.g==='volei'){
    /* joystick i un sol botó: el nom diu què farà. Cada toc porta l'hora exacta, com a la corda */
    box.innerHTML=`<div class="lnd" style="grid-template-rows:auto minmax(0,1fr)"><h2 style="grid-column:1/-1;background:${d.col};color:#fff;border-radius:18px;padding:6px;margin:0" id="vh">${d.eq.replace(/</g,'&lt;')}</h2><div id="rj"></div><button id="vb" style="font-size:clamp(30px,12vmin,58px)">TOCA!</button></div>`;
    joy(q('#rj'),(x,y)=>send('mv',[x,y]));const b=q('#vb');let l=-1e9;
    b.addEventListener('pointerdown',e=>{e.preventDefault();const t=performance.now();if(t-l<90)return;l=t;send('cop',[Math.round(t),0]);buzz(18);b.style.filter='brightness(1.3)';b.style.transform='scale(.97)';setTimeout(()=>{b.style.filter=b.style.transform=''},90)});b.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
    GPS=m=>{if(m.vb&&live(b)){b.textContent=m.vb;const meu=m.vb!=='TOCA!',ap=m.vb==='REMATA!'||m.vb==='TREU!';q('#vh').textContent=ap?'Mou la diana amb el joystick!':d.eq;q('#vh').style.background=ap?'#ff8a2b':d.col;b.style.background=meu?'#ff8a2b':'#8a99a8';if(meu)buzz(25)}};b.style.background='#8a99a8';return true}
  if(d.g==='kart'&&d.r==='c'){
    /* conductor: joystick a l'esquerra i DERRAPA a la dreta, que s'ha de mantenir premut */
    box.innerHTML=`<div class="lnd" style="grid-template-rows:auto minmax(0,1fr)"><h2 style="grid-column:1/-1;background:${d.col};color:#fff;border-radius:18px;padding:6px;margin:0">Condueixes! Accelera sol</h2><div id="rj"></div><button id="rf">DERRAPA!<small style="display:block;font:800 clamp(12px,4vmin,18px) Nunito,sans-serif;margin-top:6px">Mantén i gira. Deixa anar: turbo!</small></button></div>`;
    joy(q('#rj'),(x,y)=>send('mv',[x,y]),.5,1.4);const b=q('#rf');let on=0;const set=v=>{if(v===on)return;on=v;b.style.filter=v?'brightness(.8)':'';b.style.transform=v?'scale(.97)':'';send('dr',v);if(v)buzz(20)};
    b.addEventListener('pointerdown',e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch(_){}set(1)});for(const k of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(k,()=>set(0));
    /* es repeteix mentre es manté: si es perd la connexió, el cotxe deixa de derrapar */
    const iv=setInterval(()=>{if(!live(b))return clearInterval(iv);if(on)send('dr',1)},200);return true}
  if(d.g==='kart'){
    /* copilot: l'objecte que té i cap on el llança */
    const N={platan:['🍌','Plàtan'],coco:['🥥','Coco'],bolet:['🍄','Bolet: turbo!'],'?':['🎁','Obrint...']};
    box.innerHTML=`<div class="lnd" style="grid-template-columns:1fr 1.25fr;grid-template-rows:auto minmax(0,1fr)"><h2 style="grid-column:1/-1;background:${d.col};color:#fff;border-radius:18px;padding:6px;margin:0">Copilot! Tu llances els objectes</h2><div style="display:grid;place-content:center;justify-items:center;text-align:center;border:4px solid #1f2d3d;border-radius:26px;background:#fff"><span id="ko" style="font-size:clamp(70px,30vmin,150px);line-height:1.1"></span><b id="kn" style="font:400 clamp(18px,6vmin,28px) 'Titols';color:#1f2d3d"></b></div><div id="kb" style="display:grid;gap:12px;min-height:0"></div></div>`;
    let it=null;const pinta=v=>{if(v===it)return;it=v;const o=N[v],t=v==='bolet'?[[1,'TURBO!','#e8303a']]:[[1,'▲\ufe0e ENDAVANT','#3a86ff'],[-1,'▼\ufe0e ENRERE','#ff8a2b']];q('#ko').textContent=o?o[0]:'📦';q('#kn').textContent=o?o[1]:'Passeu per una caixa';
      q('#kb').innerHTML=t.map(([s,x,c])=>`<button data-s="${s}" style="background:${c};font-size:clamp(24px,9vmin,46px);opacity:${o&&v!=='?'?1:.35}">${x}</button>`).join('');if(o&&v!=='?')buzz(30);
      q('#kb').querySelectorAll('button').forEach(b=>b.addEventListener('pointerdown',e=>{e.preventDefault();if(!N[it]||it==='?')return;send('obj',+b.dataset.s);buzz(40);pinta('')}))};
    pinta(d.it||'');GPS=m=>{if(m.it!==undefined&&live(q('#ko')))pinta(m.it)};return true}
  if(d.g==='cec'){
    /* el que corre a les fosques: només joystick, i el mapa el té la parella */
    box.innerHTML=`<div class="lnd" style="grid-template-columns:1fr;grid-template-rows:auto 1fr;gap:8px"><h2 style="background:${d.col};color:#fff;border-radius:18px;padding:8px">El mapa el té ${d.nm.replace(/</g,'&lt;')||'ningú'}. ${d.bot?'Para\'t a les cruïlles i t\'ho dirà!':'Fes-li cas!'}</h2><div id="rj"></div></div>`;joy(q('#rj'),(x,y)=>send('mv',[x,y]),.24);return true}
  if(d.g==='guia'){
    /* el guia: el mapa sencer, en la mateixa posició que a la tele, amb els forats i la parella. Si la parella és un bot, no et sent: se'l mou amb fletxes */
    const N=d.N,nm=d.nm.replace(/</g,'&lt;');box.innerHTML=`<div class="sd"><div id="gm" class="fill" style="position:relative"><canvas style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%)"></canvas></div><div class="col"><h2 style="background:${d.col};color:#fff;border-radius:18px;padding:8px">Guia ${nm}!</h2><p>${d.bot?'És un bot: mou-lo amb les fletxes.':'Crida-li per on ha d\'anar.'} <b style="color:#e8303a">✖ = forat</b></p>${d.bot?`<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">${['▲','◀','▼','▶'].map((t,i)=>`<button data-d="${[0,3,2,1][i]}" style="${i?'':'grid-column:2;'}background:${d.col};min-height:56px;padding:0;font-size:30px;touch-action:none">${t}\ufe0e</button>${i?'':'<i></i>'}`).join('')}</div>`:''}</div></div>`;
    box.querySelectorAll('[data-d]').forEach(b=>b.addEventListener('pointerdown',e=>{e.preventDefault();send('dir',+b.dataset.d);buzz(15)}));
    const w=q('#gm'),cv=w.querySelector('canvas'),g=cv.getContext('2d'),op=[...d.op].map(v=>parseInt(v,16)),pit=new Set(d.pit);let P=d.at.slice(),to=d.at.slice();
    GPS=m=>{if(m.v){to=m.v}};
    const f=()=>{if(!live(cv))return;const css=Math.floor(Math.min(w.clientWidth,w.clientHeight)),k=Math.min(3,devicePixelRatio||1),W=Math.round(css*k);if(css>20&&cv.width!==W){cv.width=cv.height=W;cv.style.width=cv.style.height=css+'px'}
      /* si ha caigut en un forat, la parella salta enrere de cop */
      const far=Math.hypot(to[0]-P[0],to[1]-P[1])>2;P=P.map((v,i)=>far?to[i]:v+(to[i]-v)*.18);
      const m=W*.02,s=(W-2*m)/N,X=v=>m+(v+.5)*s;g.fillStyle='#fff8e8';g.fillRect(0,0,W,W);g.fillStyle='#ffe08a';g.fillRect(X((N-1)/2)-s/2,X((N-1)/2)-s/2,s,s);
      g.strokeStyle='#1f2d3d';g.lineWidth=Math.max(3,s*.16);g.lineCap='round';g.beginPath();op.forEach((o,i)=>{const x=X(i%N),y=X(Math.floor(i/N)),h=s/2;if(!(o&1)){g.moveTo(x-h,y-h);g.lineTo(x+h,y-h)}if(!(o&8)){g.moveTo(x-h,y-h);g.lineTo(x-h,y+h)}if(!(o&2)&&i%N===N-1){g.moveTo(x+h,y-h);g.lineTo(x+h,y+h)}if(!(o&4)&&i>=N*(N-1)){g.moveTo(x-h,y+h);g.lineTo(x+h,y+h)}});g.stroke();
      g.strokeStyle='#e8303a';g.lineWidth=s*.17;g.beginPath();pit.forEach(i=>{const x=X(i%N),y=X(Math.floor(i/N)),h=s*.22;g.moveTo(x-h,y-h);g.lineTo(x+h,y+h);g.moveTo(x+h,y-h);g.lineTo(x-h,y+h)});g.stroke();
      g.textAlign='center';g.textBaseline='middle';g.font=s*.72+'px sans-serif';g.fillStyle='#1f2d3d';g.fillText('💎',X((N-1)/2),X((N-1)/2)+s*.04);
      const u=1+.12*Math.sin(performance.now()/180);g.beginPath();g.arc(X(P[0]),X(P[1]),s*.32*u,0,TAU);g.fillStyle=d.col;g.fill();g.lineWidth=s*.09;g.strokeStyle='#1f2d3d';g.stroke();requestAnimationFrame(f)};f();return true}
  if(d.g==='corda'){
    /* un sol botó gegant. Cada toc porta l'hora exacta, i de tant en tant s'envia l'hora sola perquè la tele sàpiga el retard */
    box.innerHTML=`<h2 style="margin:0">${d.eq.replace(/</g,'&lt;')}</h2><p style="margin:0">Toca a cada cop de tambor</p><button id="tb" style="flex:1;min-height:0;border-radius:36px;background:${d.col};color:#fff;font-size:64px;touch-action:none">TOCA!</button>`;
    const b=q('#tb'),hr=()=>[Math.round(performance.now()),0];let l=-1e9;
    b.addEventListener('pointerdown',e=>{e.preventDefault();const t=performance.now();if(t-l<70)return;l=t;send('cop',hr());buzz(18);b.style.filter='brightness(1.35)';b.style.transform='scale(.97)';setTimeout(()=>{b.style.filter=b.style.transform=''},90)});b.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
    send('aim',hr());const iv=setInterval(()=>live(b)?send('aim',hr()):clearInterval(iv),300);return true}
  if(d.g==='anar'){
    /* un sol botó gegant, amb l'hora exacta de cada toc (com a la corda) */
    box.innerHTML=`<h2 style="margin:0">Castellers</h2><p style="margin:0">Toca quan el tinguis just a sobre</p><button id="tb" style="flex:1;min-height:0;border-radius:36px;background:${d.col};color:#fff;font-size:52px;line-height:1.05;touch-action:none">DEIXA'L<br>ANAR!</button>`;
    const b=q('#tb'),hr=()=>[Math.round(performance.now()),0];let l=-1e9;
    b.addEventListener('pointerdown',e=>{e.preventDefault();const t=performance.now();if(t-l<150)return;l=t;send('anar',hr());buzz(22);b.style.filter='brightness(1.35)';b.style.transform='scale(.96)';setTimeout(()=>{b.style.filter=b.style.transform=''},120)});b.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
    send('aim',hr());const iv=setInterval(()=>live(b)?send('aim',hr()):clearInterval(iv),300);return true}
  if(d.g==='talla'){
    /* la mateixa figura que a la tele: la ratlla es fa amb el dit i s'allarga fins a les vores. S'envia mentre es fa: compta sempre l'última, sense confirmar res, encara que s'acabi el temps amb el dit a la pantalla.
       Es pot repetir fins que s'acaba el temps; el botó només és per acabar abans. d.one (última ronda): una sola ratlla, i en aixecar el dit ja està tallat */
    box.innerHTML=`<div id="tw" style="display:flex;gap:10px;align-items:center;justify-content:center;touch-action:none;-webkit-user-select:none;user-select:none"><div style="text-align:center"><h2 style="margin:0">Talla per la meitat! <b id="ts" style="color:#e8484f"></b></h2><p id="tm" style="margin:4px 0 0">${d.one?'Una sola ratlla: quan aixequis el dit, ja està tallat!':'Fes una ratlla amb el dit. Compta sola!'}</p></div><canvas id="tc" style="touch-action:none;background:#fff8e8;border:4px solid #1f2d3d;border-radius:24px;box-sizing:border-box"></canvas><button id="tb" class="big" style="background:#2ec4b6;margin:0;min-height:72px;width:auto;font-size:26px;padding:0 20px${d.one?';display:none':''}" disabled>JA ESTÀ!</button></div>`;
    const cv=q('#tc'),g=cv.getContext('2d'),f=figure(d.fig),bt=q('#tb'),art=document.createElement('canvas');art.width=art.height=720;figDraw(art.getContext('2d'),720,d.fig,1);cv.width=cv.height=720;
    /* més marge al voltant de la figura que a la tele: així la ratlla pot començar a fora */
    const V=1.3,lay=()=>{const o=getComputedStyle(box),W=box.clientWidth-parseFloat(o.paddingLeft)-parseFloat(o.paddingRight),H=box.clientHeight-parseFloat(o.paddingTop)-parseFloat(o.paddingBottom);cv.style.width=cv.style.height='0px';const s=Math.min(H,W*.5);cv.style.width=cv.style.height=Math.floor(Math.max(150,s))+'px'};lay();
    let l=null,cur=null,id=null,end=false,ls=0;const good=k=>Math.hypot(k[2]-k[0],k[3]-k[1])>.25&&slice(f.pts,k),rnd3=k=>k.map(v=>Math.round(v*1000)/1000),X=v=>360+v*360/V,Y=v=>360-v*360/V;
    const show=()=>{g.clearRect(0,0,720,720);const w=720*FM/V;g.drawImage(art,360-w/2,360-w/2,w,w);const k=cur||l;if(!k)return;const L=Math.hypot(k[2]-k[0],k[3]-k[1]);if(L<.02)return;const ux=(k[2]-k[0])/L*4,uy=(k[3]-k[1])/L*4;g.lineCap='round';g.setLineDash([]);g.strokeStyle='#fff';g.lineWidth=13;line(g,X(k[0]-ux),Y(k[1]-uy),X(k[2]+ux),Y(k[3]+uy));g.strokeStyle='#e8303a';g.lineWidth=6;g.setLineDash([18,14]);line(g,X(k[0]-ux),Y(k[1]-uy),X(k[2]+ux),Y(k[3]+uy))};show();f.ok.then(()=>{if(!live(cv))return;const a=art.getContext('2d');a.clearRect(0,0,720,720);figDraw(a,720,d.fig,1);show()});
    const pt=p=>{const r=rect(cv),w=cv.clientLeft;return[((p.x-r.left-w)/cv.clientWidth*2-1)*V,(1-(p.y-r.top-w)/cv.clientHeight*2)*V]},keep=()=>{const k=cur;cur=null;id=null;if(k&&good(k)){l=rnd3(k);send('tall',l);bt.disabled=false;q('#tm').textContent='Ja compta! Si vols, la pots repetir';buzz(20)}else if(k){if(l)send('tall',l);q('#tm').textContent=Math.hypot(k[2]-k[0],k[3]-k[1])<=.25?'Fes la ratlla més llarga':'La ratlla ha de travessar la figura'}show()};
    fingers(cv,{down(p){if(end||id!==null)return;id=p.id;const a=pt(p);cur=[...a,...a];show()},move(p){if(p.id!==id||end)return;const a=pt(p);cur[2]=a[0];cur[3]=a[1];show();const t=performance.now();if(t-ls>120&&good(cur)){ls=t;send('tall',rnd3(cur))}},
      /* si el sistema talla el toc, la ratlla també val; però a l'última ronda encara es pot repetir */
      up(p,ok){if(p.id!==id||end)return;const k=good(cur);keep();if(d.one&&ok&&k)fin()}});
    const fin=()=>{if(end)return;if(cur)keep();end=true;removeEventListener('resize',lay);if(l)send('fet',1);box.innerHTML=l?'<h2>Tallat!</h2><p>Mira la tele</p>':'<h2>S\'ha acabat el temps!</h2><p>Mira la tele</p>'};bt.onclick=()=>{if(l){buzz(40);fin()}};addEventListener('resize',lay);
    const t0=performance.now(),iv=setInterval(()=>{if(end||!live(cv)){clearInterval(iv);removeEventListener('resize',lay);return}const s=d.secs-(performance.now()-t0)/1000;q('#ts').textContent=Math.max(0,Math.ceil(s));if(s<=0)fin()},100);return true}
  if(d.g==='tronc'){
    /* l'ogre l'ha enxampat: un sol salt, just abans que el tronc arribi als peus */
    box.innerHTML=`<div class="lnd"><div style="display:grid;place-content:center;gap:12px;text-align:center;font:400 clamp(20px,7vmin,34px)/1.15 'Titols';color:#1f2d3d"><div style="color:#e8484f">T'ha enxampat!</div><div>Salta just abans<br>que t'arribi el tronc</div></div><button id="rf" style="background:#8a5a35">SALTA!</button></div>`;
    const b=q('#rf');let done=false;buzz(120);b.addEventListener('pointerdown',e=>{e.preventDefault();if(done)return;done=true;send('bota',[Math.round(performance.now())]);buzz(30);b.style.transform='scale(.94)';b.style.background='#b9b3a6'});b.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});return true}
  if(d.g==='corre'){
    /* un sol botó, a la dreta: es corre mentre es manté premut. Es repeteix per si es perd algun missatge */
    box.innerHTML=`<div class="lnd"><div style="display:grid;place-content:center;gap:12px;text-align:center;font:400 clamp(20px,7vmin,34px)/1.15 'Titols';color:#1f2d3d"><div>Mantén premut<br>per córrer</div><div style="color:#e8484f">Deixa anar<br>per parar</div></div><button id="rf" style="background:#2e9e4f">CORRE!</button></div>`;
    const b=q('#rf');let id=null;const push=()=>send('mv',[id===null?0:1,0,Math.round(performance.now())]),set=v=>{if(v===id)return;id=v;b.style.background=v===null?'#2e9e4f':'#ffb400';b.style.transform=v===null?'':'scale(.96)';push()};
    b.addEventListener('pointerdown',e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch(_){}set(e.pointerId);buzz(15)});b.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
    for(const k of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(k,e=>{if(e.pointerId===id)set(null)});
    const bye=()=>{if(live(b))set(null);else{removeEventListener('blur',bye);document.removeEventListener('visibilitychange',bye)}};addEventListener('blur',bye);document.addEventListener('visibilitychange',bye);
    let z=0;const iv=setInterval(()=>{if(!live(b))return clearInterval(iv);if(id!==null){z=2;push()}else if(z){z--;push()}},250);return true}
  /* ha perdut una vida: només canvia el text, el joystick no es torna a dibuixar (el dit hi continua a sobre) */
  if((d.g==='gel'||d.g==='punys')&&d.v===1&&q('#gv')){q('#gv').textContent=(d.by?'T\'ha fet fora '+d.by+'! ':'')+'Et queda 1 vida!';q('#gv').style.background='#e8303a';q('#gv').style.color='#fff';return true}
  if(d.g==='punys'||d.g==='gel'){
    /* apaïsat: joystick per al polze esquerre, botó per al dret */
    box.innerHTML=`<div class="lnd" style="grid-template-rows:auto minmax(0,1fr)">${`<b id="gv" style="grid-column:1/-1;justify-self:center;padding:3px 20px;border-radius:99px;border:3px solid #1f2d3d;font:400 22px 'Titols';${d.v===1?'background:#e8303a;color:#fff':'background:#fff;color:#1f2d3d'}">${d.v===1?'Et queda 1 vida!':'Tens 2 vides'}</b>`}<div id="rj"></div><button id="rf">${d.g==='gel'?'SALTA!':'PUNY!'}</button></div>`;
    joy(q('#rj'),(x,y)=>send('mv',[x,y]));q('#rf').addEventListener('pointerdown',e=>{e.preventDefault();send('fire',1);buzz(25)});return true}
  if(d.g==='count'){
    /* cada tecla ja envia el número (nprev): si s'acaba el temps sense prémer «Enviar», val el que hi hagi */
    let v='',ok=false;box.innerHTML=`<div class="sd"><div class="col"><h2>${d.title.replace(/</g,'&lt;')} <small id="cs" style="font:400 24px 'Titols'"></small></h2><b id="cv" style="font:400 64px/72px 'Titols';min-height:72px;border:4px solid #1f2d3d;border-radius:20px;background:#fff"></b><button id="co" class="big" style="background:#2ec4b6;min-height:64px">Enviar</button></div><div class="pad9">${['1','2','3','4','5','6','7','8','9','C','0','⌫'].map(k=>`<button data-n="${k}" style="background:${/\d/.test(k)?'#3a86ff':'#8a99a8'}">${k}</button>`).join('')}</div></div>`;
    const up=()=>{q('#cv').textContent=v||'\u00a0';const b=q('#co');b.textContent=ok?'Enviat ✓':'Enviar';b.style.opacity=v?1:.5};up();
    box.querySelectorAll('[data-n]').forEach(b=>b.addEventListener('pointerdown',e=>{e.preventDefault();const k=b.dataset.n;v=k==='C'?'':k==='⌫'?v.slice(0,-1):(v+k).replace(/^0+(?=\d)/,'').slice(0,2);ok=false;up();buzz(10);send('nprev',[v?+v:null,d.k])}));
    q('#co').onclick=()=>{if(!v)return;ok=true;up();send('number',[+v,d.k])};
    const c0=Date.now(),cs=q('#cs');let ls=-1;const tk=()=>{if(!document.body.contains(cs)){clearInterval(iv);return}const l=Math.max(0,Math.ceil((d.secs||12)-(Date.now()-c0)/1000));if(l!==ls){ls=l;cs.textContent=l+' s';cs.style.color=l<=5?'#ff5a5f':'';if(l<=5&&l>0)buzz(60)}},iv=setInterval(tk,200);tk();return true}
  return false}

/* =============== EL PODI: les columnes pugen de l'últim al primer i cadascú hi salta ===============*/
async function podium(ranked){
  const host=document.createElement('div');host.style.cssText='position:fixed;inset:0;z-index:41;opacity:0;transition:opacity .25s';document.body.appendChild(host);
  try{
  const THREE=T(),kit=K(),n=ranked.length,st=stage({into:host,shadow:16,sky:'#8fd8f7',fov:28,sun:[-9,22,24]}),{S,C}=st,fx=sparks(S);beach(S);
  const HH=[4,3,2.35,1.6,1.45,1.3],MC=[['#ffc93c','#fff0b0'],['#cfd8e3','#ffffff'],['#e0935a','#ffd9b5']],SP=2.75,W=Math.max(3,n)*SP;
  /* escenari rodó amb catifa vermella i graons */
  {const P=kit.Part(),R0=W/2+2.6;P.add(cyl(R0+1.1,R0+1.3,.3,72),'#1f3a68',[0,-.35,0]);P.add(cyl(R0+.5,R0+.7,.3,72),'#ffc93c',[0,-.2,0]);P.add(cyl(R0,R0+.1,.3,72),'#2b4f86',[0,-.14,0]);P.add(cyl(R0-.6,R0-.6,.04,72),'#35609f',[0,.02,0]);P.add(box(2.5,.05,R0),'#e8303a',[0,.04,R0/2+.2]);for(const s of[-1,1])P.add(box(.14,.07,R0),'#ffc93c',[s*1.25,.05,R0/2+.2]);const m=P.mesh();m.receiveShadow=true;S.add(m)}
  const x=i=>(i===0?0:(i%2?-1:1)*Math.ceil(i/2))*SP,dt0=0,T0=.35; /* podi simple: tots surten alhora, sense voltes ni focs */
  const L=ranked.map((p,i)=>{const g=new THREE.Group(),h=HH[i]||.6,c=MC[i]||['#f4e4c4','#fffaf0'],P=kit.Part(),sq=a=>1/Math.pow(Math.pow(Math.abs(Math.cos(a)),8)+Math.pow(Math.abs(Math.sin(a)),8),1/8);
    P.add(kit.loft([[-1,1.12,1],[h-.3,1.12,1],[h-.3,1.26,1.14],[h-.04,1.26,1.14],[h,1.2,1.08],[h+.001,.01,.01]],{seg:48,sub:1,mod:sq}),(a,b)=>b>h-.31?c[1]:c[0]);P.add(box(2.28,.16,2.04),p.color||'#3a86ff',[0,h-.42,0]);
    const m=P.mesh();m.castShadow=m.receiveShadow=true;g.add(m);
    const ph=Math.max(.62,h-.62),face=canvasTex(420,Math.round(420*ph/2),(q,w,H)=>{q.textAlign='center';q.textBaseline='middle';q.lineJoin='round';const F=(s,t,y,col,o)=>{q.font=`400 ${s}px "Titols",sans-serif`;q.lineWidth=s*.2;q.strokeStyle='#1f2d3d';if(o)q.strokeText(t,w/2,y,w-30);q.fillStyle=col;q.fillText(t,w/2,y,w-30)};
      const big=H>330,nb=big?Math.min(250,H-190):0;if(big)F(nb,String(i+1),nb*.55+6,'#fff',1);const y=big?H-118:H*.32;F(big?84:60,(big?'':(i+1)+'. ')+p.name,y,'#fff',1);F(big?54:46,p.mgLabel||'',y+(big?76:H*.4),'#1f2d3d')});
    const f=new THREE.Mesh(new THREE.PlaneGeometry(2,ph),new THREE.MeshBasicMaterial({map:face,transparent:true,toneMapped:false}));f.position.set(0,(h-.5)/2+.0,1.02);g.add(f);g.position.set(x(i),-h-.6,i?.3:0);S.add(g);
    const a=actor(S,A.charOf(p),{bare:1});a.g.scale.setScalar(1.15);a.g.visible=false;return{p,g,a,h,x:x(i),z:i?.3:0,t:i?.6+(n-1-i)*dt0:T0,on:0,up:0}});
  /* copa d'or per al primer */
  const cup=new THREE.Group();{const P=kit.Part();P.add(kit.loft([[0,.34,.34],[.12,.34,.34],[.16,.12,.12],[.42,.09,.09],[.52,.3,.3],[.8,.44,.44],[1.15,.5,.5],[1.18,.5,.5],[1.1,.42,.42],[.8,.3,.3],[.75,.01,.01]],{seg:30}),'#ffc021');P.add(box(.8,.2,.8),'#7a4a28',[0,-.1,0]);for(const s of[-1,1])P.add(new THREE.TorusGeometry(.24,.06,8,20),'#ffd75a',[s*.56,.85,0]);const m=P.mesh();m.castShadow=true;cup.add(m);cup.visible=false;S.add(cup)}
  const ttl=st.add(`<div class="ttl3" style="top:9%;font-size:clamp(34px,5vw,78px);visibility:hidden">${A.esc(ranked[0].name)} guanya!</div>`);
  const topY=HH[0]+4.6,back=u=>1+2.7*Math.pow(u-1,3)+1.7*Math.pow(u-1,2);let tt=0,next=.5,shake=0;A.sfx('ready');requestAnimationFrame(()=>host.style.opacity=1);
  await play((T0+2.6)*1000,dt=>{tt+=dt;
    L.forEach((s,i)=>{const u=clamp((tt-s.t)/.45,0,1);if(u>0&&!s.up){s.up=1;A.sfx('swap')}s.g.position.y=u?(back(u)-1)*(s.h+.6):-s.h-.6;
      const j=clamp((tt-s.t-.15)/.6,0,1),a=s.a;a.g.visible=j>0;a.step(dt,0);
      if(j<1){a.g.position.set(s.x,-1+(s.h+1)*j+Math.sin(j*Math.PI)*2.6,s.z-3.2*(1-j));a.g.rotation.x=0;a.pose('win');return}
      if(!s.on){s.on=1;a.g.rotation.x=0;A.sfx(i?'land':'good');if(!i){A.sfx('fanfare');shake=.35;ttl.style.visibility='';ttl.style.animation='none';ttl.offsetWidth;ttl.style.animation=''}}
      const k=tt-s.t-.75,sad=n>1&&i===n-1;a.pose(i===0?'win':sad?'sad':i<3&&k<1.2?'win':'');
      const hop=i===0?Math.abs(Math.sin(k*5.5))*.42:i<3&&k<1.2?Math.abs(Math.sin(k*7))*.22:0;a.g.position.set(s.x,s.h+hop,s.z);
      if(!i){cup.visible=true;const q=clamp(k/.55,0,1);cup.position.set(s.x,s.h+hop+3.2+(1-q*q)*7,s.z);cup.rotation.y+=dt*2.2}});
        fx.step(dt);shake=Math.max(0,shake-dt);
    const as=st.W/st.H,H=Math.max(topY+2.6,(W+3.4)/as),D=H/2/Math.tan(C.fov*Math.PI/360),e=1,r=0;C.position.set(Math.sin(r)*D*1.25+(shake?rnd(-.12,.12):0),H/2+1.2+(1-e)*2,Math.cos(r)*D*(1.25-.17*e));C.lookAt(0,H/2-.9,0);st.render()});
  host.style.opacity=0;await new Promise(r=>setTimeout(r,250));
  }finally{end();host.remove()}
}
/* fila de personatges 3D dins un requadre de la tele (fons transparent): L=[{ch,dice,win,sad}], el primer a l'esquerra.
   Cada personatge ocupa la mateixa amplada, així es pot alinear amb columnes HTML a sota. S'atura sol quan el requadre surt de la pantalla. */
/* un sol dibuixant i uns sols ninots per a tota la partida: refer-los a cada podi encallava la pantalla un parell de segons */
let LU=null;
function luGet(){if(LU)return LU;const THREE=T(),r=new THREE.WebGLRenderer({antialias:true,alpha:true});r.debug.checkShaderErrors=false;r.toneMapping=THREE.NeutralToneMapping;r.setClearColor(0,0);r.domElement.style.cssText='width:100%;height:100%;display:block';
  const S=new THREE.Scene();S.add(new THREE.HemisphereLight(0xd8ebff,0xd9b98a,1.8));const sun=new THREE.DirectionalLight(0xffecc8,2.6);sun.position.set(-6,10,12);S.add(sun);const G=new THREE.Group();S.add(G);
  return LU={r,S,G,by:new Map(),tok:0,/* si ha canviat de personatge a la sala, el ninot es refà */actor(ch){const k=ch?Mii3D.key(ch):'';let a=this.by.get(ch);if(!a||a.key!==k){this.by.set(ch,a=actor(G,ch,{bare:1}));a.key=k}else G.add(a.g);return a}}}
/* es prepara mentre carrega l'illa, així el primer podi ja surt fi */
function lineupWarm(chs){const U=luGet(),C=new (T().PerspectiveCamera)(26,1,.1,200);C.position.set(0,2,30);U.r.setSize(8,8,false);U.G.clear();chs.forEach(c=>{const a=U.actor(c);a.g.position.set(0,0,0);['sad','win',''].forEach(k=>{a.pose(k);a.step(.01,0);U.r.render(U.S,C)})});U.G.clear()}
/* cara v del dau mirant a càmera (les cares van en l'ordre de LD[6]) */
const DROT={1:[0,-Math.PI/2],6:[0,Math.PI/2],3:[Math.PI/2,0],4:[-Math.PI/2,0],2:[0,0],5:[0,Math.PI]};
/* dice: daus guanyats de cada LLOC; amb opts.late no surten fins que es crida dice(). Torna els comandaments per al desempat:
   ask(i) posa un dau sobre el personatge i, roll(i,v) el tira, order(l) recol·loca tothom (l = personatges per lloc) i dice() ensenya els daus guanyats */
function lineup(el,L,drop,opts){
  const THREE=T(),n=L.length,SP=2.2,U=luGet(),{r}=U,S=U.G,tok=++U.tok,C=new THREE.PerspectiveCamera(26,1,.1,200);S.clear();r.setPixelRatio(PR());el.appendChild(r.domElement);
  const LD={6:[1,6,3,4,2,5],3:[1,1,2,2,3,3],2:[1,2,1,2,1,2]};
  const it=L.map((o,i)=>{const a=U.actor(o.ch),x=(i-(n-1)/2)*SP;a.g.position.set(x,0,0);a.g.rotation.y=-.18;
    const dz=(o.dice||[]).map((sd,k,arr)=>{const m=new THREE.Mesh(Board3D._dieGeo(),(LD[sd]||LD[6]).map(v=>Board3D._dieMat(v,k?sd:'w')));m.scale.setScalar(.11);m.position.set(x+((arr.length-1)/2-k)*-.72,3.3,0);m.rotation.set(Math.random()*6,Math.random()*6,0);S.add(m);return m});
    return{a,o,dz,x,win:o.win}});
  const X=i=>(i-(n-1)/2)*SP;let shown=opts&&opts.late?0:-1; /* 0: encara no es veuen · -1: hi són des del principi · si no, quan han sortit */
  let last=performance.now(),t0=0,warm=0;r.domElement.style.opacity=0; /* els primers fotogrames (es preparen models i textures) no es veuen: la caiguda comença quan ja va fi */
  const f=now=>{if(tok!==U.tok)return;if(!el.isConnected){S.clear();return}
    const dt=Math.min(.05,(now-last)/1000);last=now;const w=el.clientWidth||1,h=el.clientHeight||1;if(w!==f.w||h!==f.h){f.w=w;f.h=h;r.setSize(w,h,false)}C.aspect=w/h;
    if(warm===3){warm=4;t0=now;r.domElement.style.opacity=1}const cold=warm<3;if(cold){warm++;t0=now}
    const D=(n*SP/2)/(Math.tan(C.fov*Math.PI/360)*C.aspect),vis=n*SP/C.aspect,cy=Math.max(1.55,vis/2-.12);C.position.set(0,cy,D);C.lookAt(0,cy,0);C.updateProjectionMatrix();
    /* land(i): el personatge i toca a terra */if(drop&&opts&&opts.land&&!cold)it.forEach((q,i)=>{if(!q.ld&&(now-t0)/1000>=.65+i*.3){q.ld=1;opts.land(i)}});
    /* drop: cauen de dalt de la pantalla, un darrere l'altre en ordre de classificació, i reboten una mica en tocar el podi */
    it.forEach(({a,o,dz},i)=>{a.step(dt,0);const q=it[i];a.pose(q.win?'win':o.sad?'sad':'');const u=drop&&!cold?Math.min(1,Math.max(0,((now-t0)/1000-.15-i*.3)/.5)):1,b=(now-t0)/1000-.65-i*.3,fy=u<1?(1-u*u)*(cy*2+4):b<.35?Math.sin(b/.35*Math.PI)*.35:0;
      a.g.position.y=fy+(q.win&&u>=1&&b>=.35?Math.abs(Math.sin(now/180))*.18:0);
      /* canvi de lloc: un salt, i uns passen per davant i els altres per darrere */
      if(q.mv){const k=Math.min(1,(now-q.mv.t)/750),e=k*k*(3-2*k),h=Math.sin(Math.PI*k);a.g.position.x=q.mv.a+(q.mv.b-q.mv.a)*e;a.g.position.y+=h*.7;a.g.position.z=h*(q.mv.b>q.mv.a?-1:1);if(k===1){q.x=q.mv.b;q.mv=null}}
      if(q.td){const{m,t,v,out}=q.td,k=t?Math.min(1,(now-t)/950):0,z=out?Math.max(0,1-(now-out)/250):Math.min(1,(now-q.td.t0)/250),s=(1-k)*(1-k);
        m.position.set(a.g.position.x,3.55+(t?Math.sin(Math.PI*k)*1.5:Math.sin(now/260+i)*.1),.3);
        if(t){m.rotation.set(DROT[v][0]+s*15,DROT[v][1]+s*11,0)}else{m.rotation.x+=dt*2.2;m.rotation.y+=dt*1.7}
        m.scale.setScalar(.2*z*(t&&k===1?1+.18*Math.max(0,1-(now-t-950)/250):1));if(!z){S.remove(m);q.td=null}}
      const c=(now-shown)/1000-i*.18,p=!shown?(cold?1:0):shown<0?1:c<=0?0:c<.35?1-Math.pow(1-c/.35,3)+Math.sin(c/.35*Math.PI)*.25:1;
      dz.forEach((m,k)=>{m.visible=p>0;m.scale.setScalar(.11*p);m.rotation.x+=dt*2.4;m.rotation.y+=dt*1.9;m.position.y=(shown<0?fy:0)+3.3+Math.sin(now/300+k+i)*.07})});
    r.render(U.S,C);requestAnimationFrame(f)};
  requestAnimationFrame(f);
  return{
    ask(i){const m=new THREE.Mesh(Board3D._dieGeo(),LD[6].map(v=>Board3D._dieMat(v,'w')));m.scale.setScalar(0);m.rotation.set(1,.6,0);S.add(m);it[i].td={m,t0:performance.now()}},
    roll(i,v){const d=it[i].td;d.v=v;d.t=performance.now()},
    order(l){const t=performance.now();l.forEach((i,s)=>{const q=it[i];q.win=s===0;if(q.td)q.td.out=t;if(X(s)!==q.x)q.mv={a:q.x,b:X(s),t}})},
    dice(){shown=performance.now()}}}
window.MG3D={foto(){if(!CUR||!(CUR.dr>0))return null;if(!R.getScissorTest())R.render(CUR.S,CUR.C);return R.domElement}, /* el minijoc tal com es veu, per a la transició */
  worldLand,worldWarm:()=>loadWorld().catch(()=>{}),busy:()=>!!CUR&&!(CUR.dr>1), /* l'escena encara no s'ha dibuixat */init(a){A=a;return{cegues,salta,trilero,drac,tren,punys,atura,memory,gel,golf,cadires,pica,talla,corda,castellers,cec,kart,volei,tira,comba,ganxo,allau,pop:popEnfadat}},gps(m){if(m.b)buzz([80,40,120]);if(GPS)GPS(m)},equips,globe,podium,lineup,lineupWarm,phone,joy,fingers,rect,end,open,get P3(){return P3},
  HOW:{
    cegues:{d:'joy',t:['La tele diu quants metres has de córrer. Joystick a la dreta: avances.','Quan creguis que hi ets, mantén premut JA HI SÓC!','Són 2 curses. Guanya qui s\'hi acosta més.']},
    salta:{d:'tap',t:['Saltes sol! Mou-te amb les fletxes ◀ ▶.','Cau al mig daurat: saltaràs molt més amunt.','Tens 40 segons. Guanya qui arriba més amunt!']},
    trilero:{d:'choice',t:['La bola amb la teva cara queda sota un got. No la perdis de vista!','Compte: a vegades les mans fan veure que canvien dos gots.','Toca el número del teu got. Si l\'encertes: 1 punt a la primera ronda, 2 a la segona i 3 a l\'última.']},
    drac:{d:'tap',t:['Prem el botó quan el drac sigui just al mig.','Són 3 fotos, cada cop més ràpides. Que l\'ogre no t\'enganyi!','Com més centrat, més punts.']},
    punys:{d:'joy',t:['Joystick per moure\'t i botó per picar.','Pica\'l per darrere: fora de cop! De cara, només recula.','Tens 2 vides. Guanya l\'últim que queda dret!']},
    gel:{d:'joy',t:['Joystick per caminar i botó per saltar els forats.','El gel vermell està a punt de caure: marxa\'n! Quedar-se quiet també el trenca.','Tens 2 vides. Guanya l\'últim que queda dret!']},
    cadires:{d:'joy',t:['Mentre sona la música, no toquis res!','Quan pari del tot, corre cap a una cadira amb el joystick.','Compte amb els enganys: si encara sona, no val! Qui es queda dret, fora.']},
    pica:{d:'run',t:['Mantén premut el botó per córrer mentre l\'ogre pica.','Quan es gira, quiet! Si et veu, toca SALTA per esquivar el tronc.','Guanya qui toca la paret primer. L\'ogre fa trampes!']},
    corda:{d:'tap',t:['Toca el mòbil a cada cop de tambor, tot l\'equip alhora.','Com més a temps aneu, més estireu. Si falles, rellisques!','Guanya l\'equip que tira l\'altre al drac 2 vegades.']},
    comba:{d:'tap',t:['Prem SALTA! just abans que t\'arribi la corda.','Quan els ogres riuen, preparen una trampa!','Tens 3 vides. Guanya l\'equip que aguanta més.']},
    pop:{d:'joy',t:['{Un jugador} és el pop: toca una fusta al mòbil i hi clava el tentacle.','La resta correu amb el joystick. Si la fusta es fa fosca, fugiu!','Si als 40 segons en queda un de dret, el pop perd.']},
    allau:{d:'arrows',t:['{Un jugador} és el gegant: cada botó tira un tronc per un carril.','La resta pugeu sense parar: esquiveu els troncs amb les fletxes!','Si pugeu, el gegant recula. Feu-lo caure al cràter abans de 40 segons!']},
    ganxo:{d:'joy',t:['{Un jugador} porta el ganxo: el mou amb el joystick i prem AGAFA!','La resta sou peluixos: correu amb el joystick i vigileu l\'ombra!','El ganxo guanya si us agafa a tots abans de 40 segons.']},
    tira:{d:'tap',t:['Primer toc: tries la direcció.','Segon toc: tries on caus. La diana gira!','Punts com als dards. Al mig hi ha un forat amb aigua!']},
    volei:{d:'joy',t:['Ves amb el joystick fins a la rodona.','Prem el botó just quan es tanqui l\'anella.','Si remates, apunta amb el joystick. Guanya qui arriba a 5!']},
    cec:{d:'joy',t:['Un corre a les fosques amb el joystick.','L\'altre té el mapa al mòbil i li crida per on anar. Compte amb els forats!','Guanya l\'equip que troba abans el tresor del mig.']},
    kart:{d:'joy',t:['El conductor gira i manté DERRAPA als revolts: en deixar-lo, turbo!','El copilot llança plàtans, cocos i bolets.','Són 2 voltes i a la segona us canvieu els papers.']},
    castellers:{d:'tap',t:['Toca quan el casteller sigui just sobre la torre.','Si la torre s\'inclina, compensa-ho cap a l\'altra banda.','Tens 60 segons i 2 torres. Guanya la més alta!']},
    talla:{d:'talla',t:['Fes una ratlla amb el dit: han de quedar dues meitats iguals.','Tens 10 segons i la pots repetir. A l\'última ronda, només una!','Són 3 rondes. Guanya qui talla més just.']},
    golf:{d:'sling',t:['Estira el dit enrere i deixa\'l anar. Com més estires, més fort!','Jugueu tots alhora. Si caus a l\'aigua, tornes on eres.','Són 3 camps. Com abans arribis al forat, més punts.']},
    tren:{d:'tap',t:['Compta els passatgers. Alguns canvien de finestra!','Quan hagi passat, posa el número al mòbil.','Són 3 trens. Guanya qui s\'equivoca de menys.']}}};
})();
