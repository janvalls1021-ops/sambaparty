/* SambaParty · minijocs en 3D a pantalla completa: cursa a cegues, salta amunt, trilero, la foto del drac, rails i el tren.
   MG3D.init(A) rep les eines de minigames.js i torna els jocs; MG3D.phone(d,send,box) dibuixa els comandaments del mòbil. */
(function(){
'use strict';
const T=()=>window.THREE,TAU=Math.PI*2,$=s=>document.querySelector(s);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,k)=>a+(b-a)*k,ease=k=>k*k*(3-2*k),rnd=(a,b)=>a+Math.random()*(b-a),int=(a,b)=>Math.floor(rnd(a,b+1));
const pick=a=>a[Math.floor(Math.random()*a.length)],dec=v=>v.toFixed(1).replace('.',',');
let A=null,R=null,CUR=null;

/* ---------- escenari: un sol motor per a tots els jocs ---------- */
function css(){if($('#s3css'))return;const st=document.createElement('style');st.id='s3css';st.textContent=`
#s3{position:absolute;inset:0;overflow:hidden;background:#8fd3f5}#s3 canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
#s3 .hud{position:absolute;inset:0;pointer-events:none;font-family:Nunito,sans-serif}
#s3 .pill{position:absolute;display:flex;align-items:center;gap:8px;background:#fff8e8;color:#1f2d3d;border:3px solid #1f2d3d;border-radius:99px;padding:3px 14px 3px 4px;font:400 20px "Lilita One";box-shadow:0 4px 0 rgba(31,45,61,.35);white-space:nowrap}
#s3 .ttl3{position:absolute;left:50%;top:46%;transform:translate(-50%,-50%);font:400 clamp(44px,7vw,104px)/1.05 "Lilita One";color:#fff;paint-order:stroke fill;-webkit-text-stroke:12px #1f2d3d;text-align:center;width:90%;animation:t3 .45s cubic-bezier(.2,1.6,.4,1)}
#s3 .ttl3 small{display:block;font-size:.42em;color:#ffd166}
@keyframes t3{from{transform:translate(-50%,-50%) scale(.2)}}
#s3 .clk{position:absolute;right:20px;top:16px;min-width:76px;height:76px;border-radius:50%;background:#fff8e8;border:4px solid #1f2d3d;display:grid;place-items:center;font:400 34px "Lilita One";color:#1f2d3d;box-shadow:0 5px 0 rgba(31,45,61,.35)}#s3 .clk.hot{background:#ff5a5f;color:#fff}
#s3 .res{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:#fff8e8;color:#1f2d3d;border:5px solid #1f2d3d;border-radius:28px;padding:18px 26px;display:grid;gap:8px;min-width:min(560px,80vw);box-shadow:0 10px 0 rgba(31,45,61,.35);animation:t3b .4s}
@keyframes t3b{from{opacity:0;transform:translate(-50%,-30%)}}
#s3 .res div{display:grid;grid-template-columns:40px 50px 1fr auto;gap:12px;align-items:center;font:400 26px "Lilita One"}#s3 .res div:first-child{color:#e8484f;font-size:32px}
#s3 .pol{background:#fffdf6;border:3px solid #1f2d3d;border-radius:6px;padding:10px 10px 6px;box-shadow:0 10px 18px rgba(0,0,0,.35);font:400 22px "Lilita One";color:#1f2d3d;display:grid;gap:6px;animation:t3c .5s cubic-bezier(.2,1.5,.4,1) backwards}@keyframes t3c{from{transform:scale(0) rotate(40deg)}}
#s3 .flash{position:absolute;inset:0;background:#fff;animation:fl3 .35s forwards}@keyframes fl3{from{opacity:.75}to{opacity:0}}
#s3 .scb{position:absolute;left:16px;top:16px;display:grid;gap:8px}#s3 .scb .pill{position:static}`;document.head.appendChild(st)}
function end(){if(!CUR)return;const c=CUR;CUR=null;removeEventListener('resize',c.size);c.S.traverse(o=>{if(o.isMesh&&!o.userData.keep)o.geometry.dispose()});if(window.Board3D)Board3D.paused=false}
function stage(o){
  const THREE=T();end();css();A.body('<div id="s3"><div class="hud"></div></div>');const el=$('#s3');
  if(!R){R=new THREE.WebGLRenderer({antialias:true});R.setPixelRatio(Math.min(1.25,devicePixelRatio));R.toneMapping=THREE.NeutralToneMapping;R.shadowMap.type=THREE.PCFSoftShadowMap}
  R.shadowMap.enabled=!!o.shadow;R.setScissorTest(false);el.prepend(R.domElement);if(window.Board3D)Board3D.paused=true; /* el tauler no es veu: que no gasti */
  const S=new THREE.Scene(),C=new THREE.PerspectiveCamera(o.fov||40,1,.1,600),sky=new THREE.Color(o.sky||'#9edcf7');S.background=sky;if(o.fog)S.fog=new THREE.Fog(sky,o.fog[0],o.fog[1]);
  S.add(new THREE.HemisphereLight(0xd8ebff,0xd9b98a,1.7));const sun=new THREE.DirectionalLight(0xffecc8,2.7);sun.position.set(...(o.sun||[14,26,18]));S.add(sun);
  if(o.shadow){const q=o.shadow;sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-q,right:q,top:q,bottom:-q,near:1,far:120});sun.shadow.bias=-.0006;sun.shadow.normalBias=.04}
  const st={S,C,el,sun,sky,hud:el.querySelector('.hud'),W:1,H:1,
    size(){const w=el.clientWidth||1280,h=el.clientHeight||720;st.W=w;st.H=h;R.setSize(w,h,false);C.aspect=w/h;C.updateProjectionMatrix()},
    render(){R.render(S,C)},
    /* pantalla partida: un requadre per jugador (x,y,w,h en tant per 1, des de dalt a l'esquerra) */
    view(x,y,w,h){const X=x*st.W,Y=(1-y-h)*st.H;R.setScissorTest(true);R.setViewport(X,Y,w*st.W,h*st.H);R.setScissor(X,Y,w*st.W,h*st.H);C.aspect=w*st.W/(h*st.H);C.updateProjectionMatrix();R.render(S,C)},
    full(){R.setScissorTest(false);R.setViewport(0,0,st.W,st.H);C.aspect=st.W/st.H;C.updateProjectionMatrix()},
    add(h){st.hud.insertAdjacentHTML('beforeend',h);return st.hud.lastElementChild}};
  CUR=st;st.size();addEventListener('resize',st.size);return st}
const title=(st,h)=>{const e=st.add(`<div class="ttl3">${h}</div>`);return()=>e.remove()};
const play=(ms,fn)=>A.loop(ms,fn);
async function count(st,fn){for(const n of['3','2','1','Som-hi!']){A.sfx(n==='Som-hi!'?'go':'tick');const off=title(st,n);await play(n==='Som-hi!'?450:700,fn);off()}}
async function results(st,rows,ms,fn){st.hud.innerHTML='';st.add(`<div class="res">${rows.map((r,i)=>`<div><span>${i+1}</span>${A.headHTML(r.p,44)}<span>${A.esc(r.p.name)}</span><span>${A.esc(r.txt)}</span></div>`).join('')}</div>`);A.sfx('good');await play(ms,fn)}
const clock=(st)=>{const e=st.add('<div class="clk"></div>');let l=-1;return s=>{s=Math.max(0,Math.ceil(s));if(s!==l){l=s;e.textContent=s;e.classList.toggle('hot',s<=5);if(s<=5&&s>0)A.sfx('tick')}}};

/* ---------- peces compartides ---------- */
const box=(w,h,d)=>new (T().BoxGeometry)(w,h,d),cyl=(a,b,h,s)=>new (T().CylinderGeometry)(a,b,h,s||14),cone=(r,h,s)=>new (T().ConeGeometry)(r,h,s||8);
const K=()=>Fig.kit;
function tree(P,x,y,z,s,k){const c=['#4fae3f','#3d9a49','#6bbf45','#2f8d55'][(k||0)%4],b=K().ball(12,9);
  P.add(K().tube([[0,0,0,.34],[.06,1.2,0,.22],[0,2.4,0,.16]],{seg:7}),'#8a5a35',[x,y,z],{s});
  [[0,3.2,0,1.35],[-.9,2.6,.3,.95],[.9,2.7,-.2,1],[.1,2.5,.8,.85]].forEach(q=>P.add(b,K().tone(c,(q[3]-1)*.25),[x+q[0]*s,y+q[1]*s,z+q[2]*s],{s:q[3]*s}))}
function pine(P,x,y,z,s,k){P.add(cyl(.18,.28,1,7),'#7a4c2c',[x,y+.5*s,z],{s});[[1.5,1.7,1.5],[1.15,1.5,2.5],[.75,1.3,3.5]].forEach((q,i)=>P.add(cone(q[0],q[1],9),K().tone(k?'#2e8b57':'#37965a',i*.1),[x,y+q[2]*s,z],{s}))}
function cloud(S,x,y,z,s){const THREE=T(),g=new THREE.Group(),m=cloud.m||(cloud.m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,emissive:0xbfdcf0,emissiveIntensity:.35})),b=cloud.b||(cloud.b=K().ball(14,10));
  [[0,0,0,1.3],[-1.4,-.2,.1,.95],[1.4,-.15,0,1.05],[.5,.6,-.2,.95],[-.6,.5,.1,.85],[2.4,-.4,0,.6]].forEach(q=>{const o=new THREE.Mesh(b,m);o.userData.keep=1;o.position.set(q[0],q[1],q[2]);o.scale.set(q[3]*1.1,q[3]*.8,q[3]);g.add(o)});g.position.set(x,y,z);g.scale.setScalar(s);S.add(g);return g}
function canvasTex(w,h,fn){const THREE=T(),c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
/* etiqueta flotant: sempre mira la càmera */
function tag(txt,o){o=o||{};const THREE=T(),f=64,c=document.createElement('canvas'),g=c.getContext('2d'),F=`400 ${f}px "Lilita One",sans-serif`;g.font=F;const w=Math.ceil(g.measureText(txt).width)+56;c.width=w;c.height=100;g.font=F;g.fillStyle='#1f2d3d';g.beginPath();g.roundRect(0,0,w,100,46);g.fill();g.fillStyle=o.bg||'#fff8e8';g.beginPath();g.roundRect(7,7,w-14,86,40);g.fill();g.fillStyle=o.col||'#1f2d3d';g.textAlign='center';g.textBaseline='middle';g.fillText(txt,w/2,54);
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
async function cegues(list){
  const THREE=T(),U=1.7,VM=6.5,Tg=int(42,72),n=list.length,VIS=30,st=stage({fog:[45,150],sky:'#a9e0f7'}),{S,C}=st,TW=n*1.7+1.6;
  /* pista d'atletisme enmig del bosc: cartells fins als 30 m i després, a ull */
  {const P=K().Part(),X1=125*U;P.add(new THREE.PlaneGeometry(X1+140,150),'#86cf5c',[X1/2,-.03,-30],{r:[-Math.PI/2,0,0],flat:1});
    for(let i=0;i<46;i++){const x=-30+i*5.6+rnd(-2,2);(i%3?tree:pine)(P,x,0,-TW/2-rnd(5,9),rnd(.9,1.5),i)}
    for(let i=0;i<60;i++)(i%2?tree:pine)(P,rnd(-50,X1+50),0,-TW/2-rnd(12,34),rnd(1.2,2.2),i);
    for(let i=0;i<14;i++)P.add(K().ball(18,10),i%2?'#79c65a':'#69b862',[-40+i*24,-6,-70-(i%3)*12],{s:[26,rnd(14,26),16]});
    for(let i=0;i<150;i++){const x=rnd(-25,X1+25),z=i%3?-TW/2-rnd(.9,4):TW/2+rnd(.7,3);if(i%4)P.add(cone(.1,.5,4),'#5fae3e',[x,.2,z],{r:[rnd(-.3,.3),0,rnd(-.3,.3)]});else{P.add(cyl(.025,.025,.4,5),'#4c9a3a',[x,.2,z]);P.add(K().ball(7,5),pick(['#ff6b8a','#ffd166','#ffffff','#c77dff']),[x,.45,z],{s:.13})}}
    S.add(P.mesh());
    const tr=canvasTex(512,512,(g,w,h)=>{g.fillStyle='#dd6a4c';g.fillRect(0,0,w,h);for(let i=0;i<5000;i++){g.fillStyle=i%2?'rgba(255,190,150,.16)':'rgba(120,30,20,.13)';g.fillRect(Math.random()*w,Math.random()*h,3,3)}g.fillStyle='rgba(255,255,255,.9)';for(let i=0;i<=n;i++)g.fillRect(0,(i*(h-8))/n,w,8)});tr.wrapS=THREE.RepeatWrapping;tr.repeat.set(X1/8,1);
    const t=new THREE.Mesh(new THREE.PlaneGeometry(X1+60,TW),new THREE.MeshStandardMaterial({map:tr,roughness:.95}));t.rotation.x=-Math.PI/2;t.position.x=X1/2;S.add(t);
    for(let i=0;i<10;i++)cloud(S,-40+i*30,20+(i%3)*6,-58,3+i%3)}
  const board=(txt,x,col)=>{const g=new THREE.Group(),P=K().Part();P.add(cyl(.09,.11,2.2,8),'#8a5a35',[-.8,1.1,0]);P.add(cyl(.09,.11,2.2,8),'#8a5a35',[.8,1.1,0]);P.add(box(2.7,1.25,.16),'#fff8e8',[0,2.3,.05]);P.add(box(2.95,1.5,.1),col||'#1f2d3d',[0,2.3,0]);g.add(P.mesh());
    const tx=canvasTex(256,118,(q,w,h)=>{q.fillStyle='#1f2d3d';q.font='400 92px "Lilita One",sans-serif';q.textAlign='center';q.textBaseline='middle';q.fillText(txt,w/2,h/2+6,w-16)}),m=new THREE.Mesh(new THREE.PlaneGeometry(2.5,1.15),new THREE.MeshBasicMaterial({map:tx,transparent:true}));m.position.set(0,2.3,.14);g.add(m);g.position.set(x,0,-TW/2-.8);S.add(g);return g};
  board('SORTIDA',0,'#2ec4b6');for(let m=10;m<=VIS;m+=10)board(m+' m',m*U);board('?',(VIS+8)*U,'#ff5a5f');
  const act=list.map((p,i)=>{const a=actor(S,A.charOf(p));a.p=p;a.d=0;a.x=0;a.sp=0;a.z=(i-(n-1)/2)*1.7;a.g.position.z=a.z;a.g.rotation.y=.95;return a}),of=new Map(act.map(a=>[a.p,a]));
  const cols=n<=1?1:n<=4?2:n<=6?3:4,rows=Math.ceil(n/cols),last=n-(rows-1)*cols;
  const cell=i=>{const r=Math.floor(i/cols),w=r===rows-1?1/last:1/cols;return[(i%cols)*w,r/rows,w,1/rows]};
  act.forEach((a,i)=>{const[x,y,w,h]=cell(i);st.add(`<div style="position:absolute;left:${x*100}%;top:${y*100}%;width:${w*100}%;height:${h*100}%;box-sizing:border-box;border:3px solid #1f2d3d"></div>`);a.pl=st.add(`<div class="pill" style="left:calc(${x*100}% + 14px);top:calc(${y*100}% + 12px)">${A.headHTML(a.p,38)}<span>${A.esc(a.p.name)}</span><b style="font:inherit;color:#2ec46a"></b></div>`)});
  const draw=dt=>{act.forEach((a,i)=>{
      /* el mòbil envia la distància 10 cops per segon: aquí s'avança a la velocitat rebuda i es corregeix a poc a poc, sense batzegades */
      a.vx=(a.vx||0)+((a.done?0:a.sp)-(a.vx||0))*Math.min(1,dt*8);a.x+=a.vx*dt;a.x+=(a.d-a.x)*Math.min(1,dt*(a.done?9:2.2));a.step(dt,a.vx);a.g.position.x=a.x*U});
    act.forEach((a,i)=>{act.forEach(b=>b.g.visible=b===a);const c=cell(i),asp=c[2]*st.W/(c[3]*st.H),X=a.x*U+1.5,D=asp<1.2?9:7.4;C.position.set(X+1.6,2.9,a.z+D);C.lookAt(X,1.75,a.z-1);st.view(...c)})};
  const off=title(st,`Atura't als ${Tg} metres<small>Inclina el mòbil: com més, més ràpid corres</small>`);
  A.mgAll(list,{g:'run',target:Tg,speed:VM,secs:45,wait:1});await play(3400,draw);off();await count(st,draw);
  A.mgAll(list,{g:'run',target:Tg,speed:VM,secs:45});
  const fin=a=>{if(a.done)return;a.done=1;a.pl.querySelector('b').textContent='✔';A.sfx('hop')};
  A.listen((p,d)=>{const a=of.get(p);if(!a||a.done)return;if(d.a==='dist'&&Array.isArray(d.v)){a.d=clamp(+d.v[0]||0,0,120);a.sp=clamp(+d.v[1]||0,0,VM)}if(d.a==='runend'){a.d=clamp(+d.v||0,0,120);fin(a);A.mg(p,{g:'msg',msg:'T\'has aturat! Mira la tele'})}});
  act.filter(a=>a.p.bot).forEach(a=>{a.goal=clamp(Tg+(Math.random()+Math.random()-1)*13,12,115);a.k=rnd(.5,.85);a.w=rnd(.3,1)});
  const clk=clock(st);let tt=0;
  await play(47000,dt=>{tt+=dt;clk(46-tt);act.forEach(a=>{if(a.goal&&!a.done&&tt>a.w){a.sp=VM*a.k*(.85+.15*Math.sin(tt*1.3+a.w*9));a.d+=a.sp*dt;if(a.d>=a.goal)fin(a)}});draw(dt);return !act.every(a=>a.done)});
  A.stop();A.mgAll(list,{g:'msg',msg:'Objectiu: '+Tg+' m. Mira la tele!'});await play(600,draw);
  /* desenllaç: tots junts a la pista, la càmera la recorre i cau la meta */
  st.hud.innerHTML='';st.full();act.forEach(a=>{a.g.visible=true;a.x=a.d;a.g.position.x=a.x*U;a.diff=Math.abs(a.d-Tg);const q=tag(dec(a.d)+' m',{bg:a.p.color,col:'#fff',h:.62});q.position.y=3.5;a.g.add(q);q.visible=false;a.q=q});
  const ord=[...act].sort((a,b)=>a.diff-b.diff),far=Math.max(Tg,...act.map(a=>a.d))*U,arc=new THREE.Group();
  {const P=K().Part();for(const s of[-1,1])P.add(cyl(.22,.26,4.6,12),'#ff5a5f',[0,2.3,s*(TW/2+.3)]);P.add(box(.35,1.1,TW+1.2),'#fff8e8',[0,4.7,0]);for(let i=0;i<14;i++)for(let j=0;j<2;j++)if((i+j)%2)P.add(box(.37,.28,(TW+1.2)/14),'#1f2d3d',[0,4.42+j*.28,-(TW+1.2)/2+(i+.5)*(TW+1.2)/14]);P.add(box(.5,.04,TW),'#ffffff',[0,.02,0]);arc.add(P.mesh());const q=tag(Tg+' m',{bg:'#ffd166',h:1});q.position.y=6;arc.add(q);arc.position.set(Tg*U,30,0);S.add(arc)}
  const sh=dt=>{act.forEach(a=>a.step(dt,0));st.render()};
  const ms=Math.min(6500,2200+far*45);await play(ms,(dt,el)=>{const X=lerp(0,far+2,ease(Math.min(1,el/ms)));C.position.set(X-3,6.2,TW/2+10);C.lookAt(X+1.5,1,-1);act.forEach(a=>{if(!a.q.visible&&a.g.position.x<X+2){a.q.visible=true;A.sfx('hop')}});sh(dt)});
  A.sfx('whoosh');const px=C.position.clone();await play(1500,(dt,el)=>{const k=ease(Math.min(1,el/900)),b=Math.min(1,el/700);C.position.set(lerp(px.x,Tg*U-6,k),lerp(px.y,5.4,k),lerp(px.z,TW/2+9,k));C.lookAt(lerp(px.x+4.5,Tg*U,k),1.6,-1);arc.position.y=b<1?30*(1-b*b):Math.abs(Math.sin((el-700)/130))*Math.max(0,.8-(el-700)/600);if(b>=1&&!arc.hit){arc.hit=1;A.sfx('land')}sh(dt)});
  ord[0].pose('win');if(n>1)ord[n-1].pose('sad');A.sfx('fanfare');const w=title(st,`<small>${A.esc(ord[0].p.name)} s'hi ha acostat més!</small>`);$('#s3 .ttl3').style.top='12%';
  const c0=C.position.clone();await play(2600,(dt,el)=>{const k=ease(Math.min(1,el/1300)),X=ord[0].g.position.x;C.position.set(lerp(c0.x,X+2.5,k),lerp(c0.y,3,k),lerp(c0.z,ord[0].z+8.5,k));C.lookAt(lerp(Tg*U,X,k),2,lerp(-1,ord[0].z,k));sh(dt)});w();
  ord.forEach(a=>a.p.mgLabel=dec(a.d)+' m');await results(st,ord.map(a=>({p:a.p,txt:dec(a.d)+' m'})),3400,sh);return ord.map(a=>a.p)}

/* =============== SALTA AMUNT =============== */
async function salta(list){
  const THREE=T(),secs=40,n=list.length,CW=300,G=1500,JUMP=820,SPR=1400,k=1/34,st=stage({}),{S,C}=st,R1=A.rng(Math.floor(Math.random()*1e9)),pl=[{y:20,x:150,w:120,t:'n'}];
  /* les plataformes bones mai estan a més d'un salt; les de fusta esquerdada són trampes de més */
  for(let y=20;y<16000;){const h=Math.min(1,y/7000),gap=72+R1()*(40+h*55);if(R1()<.1+h*.12)pl.push({y:y+gap*.5,x:40+R1()*(CW-80),w:72,t:'b'});y+=gap;const t=R1()<.12+h*.16?'m':'n',sp=R1();pl.push({y,x:40+R1()*(CW-80),w:86-h*16,t,spring:t==='n'&&sp<.09,rocket:t==='n'&&sp>.955&&y>600,ph:R1()*6})}
  pl.sort((a,b)=>a.y-b.y);
  const X=x=>(x-CW/2)*k,Y=y=>y*k,geo={},kit=K();
  {const P=kit.Part();P.add(kit.loft([[-.75,.12,.1],[-.5,.45,.35],[-.15,.95,.62],[0,1,.68]],{seg:18,sub:2}),(x,y)=>y>-.2?'#8a5a35':'#74482a');P.add(kit.loft([[-.12,1,.68],[0,1.06,.74],[.1,1,.68],[.12,.5,.3]],{seg:18,sub:2}),'#62bf45');for(let i=0;i<5;i++)P.add(cone(.05,.2,4),'#4fa636',[-.7+i*.33,.18,(i%2)*.3]);geo.n=P.mesh().geometry}
  {const P=kit.Part(),b=kit.ball(12,9);[[0,.0,0,.6],[-.55,-.05,0,.42],[.55,-.05,0,.45],[.2,.02,.2,.4]].forEach(q=>P.add(b,'#f4fbff',[q[0],q[1]-.15,q[2]],{s:[q[3],q[3]*.5,q[3]*.8]}));P.add(box(1.7,.12,.8),'#58b9ff',[0,.02,0]);geo.m=P.mesh().geometry}
  {const P=kit.Part();P.add(box(1.9,.24,.8),'#b9814a',[0,-.1,0]);P.add(box(.06,.27,.83),'#5a3519',[.12,-.1,0],{r:[0,0,.5]});P.add(box(.05,.27,.83),'#5a3519',[-.45,-.1,0],{r:[0,0,-.4]});for(const s of[-.8,.8])P.add(cyl(.05,.05,.28,6),'#d8dde3',[s,-.1,.3]);geo.b=P.mesh().geometry}
  const shroom=()=>{const P=kit.Part();P.add(kit.loft([[0,.16,.16],[.3,.13,.13],[.36,.15,.15]],{seg:10}),'#fff3df');P.add(kit.loft([[.3,.2,.2],[.32,.48,.48],[.5,.42,.42],[.66,.2,.2],[.7,.02,.02]],{seg:18}),'#ff4d5e');[[0,.69,.06],[.28,.53,.22],[-.28,.55,.2],[0,.5,.4]].forEach(q=>P.add(kit.ball(8,6),'#fff',q,{s:[.09,.06,.09]}));return P.mesh()};
  const rocket=()=>{const P=kit.Part();P.add(kit.loft([[0,.16,.16],[.2,.24,.24],[.6,.22,.22],[.9,.1,.1],[1,.01,.01]],{seg:16}),(x,y)=>y>.62?'#ff4d5e':'#f5f7fb');for(let i=0;i<3;i++)P.add(box(.04,.34,.26),'#ff4d5e',[Math.cos(i*2.1)*.26,.12,Math.sin(i*2.1)*.26],{r:[0,-i*2.1+Math.PI/2,0]});P.add(kit.ball(10,8),'#58b9ff',[0,.55,.2],{s:.09});P.add(cone(.13,.35,8),'#ffb400',[0,-.17,0],{r:[Math.PI,0,0]});return P.mesh()};
  const mat=kit.Part().add(box(1,1,1),'#fff').mesh().material;
  pl.forEach(q=>{const m=q.m=new THREE.Mesh(geo[q.t],mat);m.scale.set(q.w*k/2,1,1);m.position.set(X(q.x),Y(q.y),0);S.add(m);if(q.spring){q.s=shroom();q.s.position.set(X(q.x),Y(q.y)+.1,0);S.add(q.s)}if(q.rocket){q.r=rocket();q.r.position.set(X(q.x),Y(q.y)+.6,0);S.add(q.r)}});
  /* decorat: selva amb un arbre gegant, després núvols i a dalt l'espai */
  {const P=kit.Part(),tr=[];for(let i=0;i<=16;i++)tr.push([Math.sin(i*.7)*1.6,-4+i*4,-9+Math.cos(i*.7)*1.2,i===16?.4:3-i*.11]);P.add(kit.tube(tr,{seg:16}),(x,y,z)=>kit.mix('#8a5f3a','#a97a4b',.5+.5*Math.sin(x*5+z*3)));
    for(let i=1;i<15;i++){const s=i%2?1:-1,y=i*4;P.add(kit.tube([[s*1.5,y,-9,.7],[s*5,y+1.6,-8.5,.4],[s*8,y+1.4,-8,.2]],{seg:8}),'#946640');for(let j=0;j<5;j++)P.add(kit.ball(10,8),pick(['#4fae3f','#3d9a49','#6bbf45']),[s*(5+j*1.2),y+1.4+Math.sin(j*2)*1.1,-8.5+Math.cos(j*3)],{s:[1.9,1.3,1.5]})}
    for(let i=0;i<26;i++)tree(P,-30+i*2.4,-4.2,-14-(i%4)*4,1.5+i%3*.4,i);P.add(new THREE.PlaneGeometry(120,60),'#7fcf55',[0,-.4,-24],{r:[-Math.PI/2,0,0],flat:1});P.add(box(14,1.2,4),'#7fcf55',[0,-.1,0]);S.add(P.mesh());
    for(let i=0;i<46;i++)cloud(S,(i%2?1:-1)*rnd(1,10),44+i*1.9,-rnd(5,16),rnd(1,2.3));
    const pt=[];for(let i=0;i<900;i++)pt.push(rnd(-60,60),rnd(95,480),-rnd(20,50));const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(pt,3));S.add(new THREE.Points(sg,new THREE.PointsMaterial({color:0xffffff,size:.34})));
    const Q=kit.Part();[[-6,140,-14,3.4,'#ff9f6b'],[7,172,-18,4.6,'#7fd1c0'],[-7,212,-16,3,'#c79bff'],[6,250,-14,3.8,'#ffd166']].forEach(([x,y,z,r,c],i)=>{Q.add(kit.ball(28,20),(a,b)=>kit.mix(c,kit.tone(c,-.25),.5+.5*Math.sin(b*9)),[x,y,z],{s:r});if(i%2)Q.add(kit.ring(1.55,.09,40),'#fff0cf',[x,y,z],{s:[r,r,r*.5],r:[1.2,.3,0]})});S.add(Q.mesh())}
  const act=list.map((p,i)=>{const a=actor(S,A.charOf(p),{bare:1});a.g.scale.setScalar(1.15);a.fl=new THREE.Mesh(cone(.32,1.3,10),new THREE.MeshBasicMaterial({color:0xffa02e}));a.fl.rotation.x=Math.PI;a.fl.position.set(0,-.6,0);a.fl.visible=false;a.g.add(a.fl);return Object.assign(a,{p,x:150,y:40,vy:0,vx:0,inp:0,best:0,cam:0,lp:0,yaw:0,sq:0,br:new Set(),rk:new Set(),boost:0,sk:rnd(.45,1)})}),of=new Map(act.map(a=>[a.p,a]));
  act.forEach((a,i)=>{st.add(`<div style="position:absolute;left:${i/n*100}%;top:0;bottom:0;width:${100/n}%;box-sizing:border-box;border:solid #1f2d3d;border-width:0 3px"></div>`);a.pl=st.add(`<div class="pill" style="left:calc(${i/n*100}% + 12px);top:12px">${A.headHTML(a.p,n>5?28:38)}<span class="m">0 m</span></div>`).querySelector('.m')});
  const px=(q,t)=>q.t==='m'?q.x+Math.sin(t*1.1+q.ph)*60:q.x,c1=new THREE.Color('#8fd8f7'),c2=new THREE.Color('#4a86e8'),c3=new THREE.Color('#1b1550');
  let tt=0;
  const step=(a,dt)=>{
    if(a.p.bot){const base=pl[a.lp].y;if(a.tg==null||pl[a.tg].y<=base){const i=pl.findIndex((q,j)=>q.t!=='b'&&q.y>base+15&&q.y<base+222&&!a.br.has(j));a.tg=i<0?null:i;a.er=rnd(-1,1)*70*(1.05-a.sk)}if(a.tg!=null)a.inp=clamp((px(pl[a.tg],tt)+a.er-a.x)/38,-1,1)*a.sk}
    a.vx+=(a.inp*430-a.vx)*Math.min(1,dt*(Math.abs(a.inp)>.05?11:8));a.x+=a.vx*dt;if(a.x<-12)a.x+=CW+24;if(a.x>CW+12)a.x-=CW+24;
    const py=a.y;if(a.boost>0){a.boost-=dt;a.vy=1250}else a.vy-=G*dt;a.y+=a.vy*dt;a.sq=Math.max(0,a.sq-dt*4.5);
    if(a.vy<0&&a.boost<=0)for(let i=0;i<pl.length;i++){const q=pl[i];if(q.y>py+1)break;if(a.y>q.y||py<q.y||a.br.has(i)||Math.abs(a.x-px(q,tt))>q.w/2+12)continue;
      if(q.t==='b'){a.br.add(i);A.sfx('crash');continue}a.y=q.y;a.vy=q.spring?SPR:JUMP;a.sq=1;a.lp=i;if(q.spring)A.sfx('whoosh');
      if(q.rocket&&!a.rk.has(i)){a.rk.add(i);a.boost=1.15;A.sfx('whoosh')}break}
    a.best=Math.max(a.best,a.y);a.cam+=(Math.max(a.cam,a.y)-a.cam)*Math.min(1,dt*6);
    if(a.y<a.cam-330){const q=pl[a.lp];a.y=q.y+30;a.x=px(q,tt);a.vy=JUMP*.6;a.cam=a.y;a.tg=null;A.sfx('bad')}};
  const draw=dt=>{tt+=dt*0;pl.forEach(q=>{if(q.t==='m')q.m.position.x=X(px(q,tt));if(q.r)q.r.rotation.y=tt*2});
    act.forEach((a,i)=>{act.forEach(b=>b.g.visible=b===a);pl.forEach((q,j)=>{if(q.t==='b')q.m.visible=!a.br.has(j);if(q.r)q.r.visible=!a.rk.has(j)});
      a.g.position.set(X(a.x),Y(a.y),.1);const want=clamp(a.vx/300,-1,1)*1.1;a.yaw+=(want-a.yaw)*Math.min(1,dt*9);a.g.rotation.y=a.yaw;a.g.scale.set(1.15*(1+a.sq*.22),1.15*(1-a.sq*.26),1.15);a.m.spr.air=clamp(.35+a.vy/900,.15,1);a.ph+=dt;a.m.anim(a.ph,0);a.fl.visible=a.boost>0;a.fl.scale.y=.8+Math.random()*.5;a.pl.textContent=Math.floor(a.best/50)+' m';
      const asp=st.W/n/st.H,vh=Math.max(14.5,9.4/asp),D=vh/2/Math.tan(C.fov*Math.PI/360),cy=Y(a.cam)+vh*.1;C.position.set(0,cy+1.2,D);C.lookAt(0,cy,0);const h=Y(a.cam);st.sky.copy(c1).lerp(c2,clamp((h-35)/55,0,1)).lerp(c3,clamp((h-85)/45,0,1));st.view(i/n,0,1/n,1)})};
  A.mgAll(list,{g:'tilt',wheel:1,title:'Salta amunt!',sub:'Inclina el mòbil a esquerra i dreta. El salt és automàtic'});A.listen((p,d)=>{if(d.a==='tilt'&&of.has(p))of.get(p).inp=clamp(+d.v||0,-1,1)});
  await count(st,draw);const clk=clock(st);$('#s3 .clk').style.cssText='right:50%;transform:translateX(50%)';let t0=0;
  await play(secs*1000,(dt,el)=>{let r=dt;while(r>0){const q=Math.min(.012,r);r-=q;tt+=q;act.forEach(a=>step(a,q))}t0=el;clk(secs-el/1000);draw(dt)});
  A.stop();A.mgAll(list,{g:'msg',msg:'Temps! Mira la tele'});const ord=[...act].sort((a,b)=>b.best-a.best);ord[0].pose('win');ord.forEach(a=>a.p.mgLabel=Math.floor(a.best/50)+' m');
  await results(st,ord.map(a=>({p:a.p,txt:a.p.mgLabel})),3600,dt=>{draw(dt)});return ord.map(a=>a.p)}

/* =============== TRILERO =============== */
async function trilero(list){
  const THREE=T(),n=list.length,N=Math.max(3,n),SP=2.5,TX=(N*SP+2.4)/2,st=stage({shadow:16,fog:[60,160],sky:'#a6dcf5',fov:34}),{S,C}=st,kit=K();
  /* parada de fira: taula amb tapet, tendal de ratlles i banderoles */
  {const P=kit.Part();P.add(box(TX*2+.5,.5,6.4),'#7a4a28',[0,-.28,0]);P.add(box(TX*2,.12,5.9),'#1f8f66',[0,0,0]);for(const s of[-1,1])P.add(box(.12,.2,5.9),'#ffd166',[s*TX,.02,0]);for(const s of[-1,1])P.add(box(TX*2,.2,.12),'#ffd166',[0,.02,s*2.95]);P.add(box(TX*2-.3,4,5.4),'#a5673a',[0,-2.5,0]);
    for(let i=0;i<Math.ceil(TX*2);i++)P.add(box(1,.12,3.4),i%2?'#fff3d8':'#ff5a5f',[-TX+i+.5,7.4,-4.6],{r:[.35,0,0]});for(const s of[-1,1])P.add(cyl(.16,.16,12,10),'#fff3d8',[s*(TX+.3),1.5,-4]);P.add(box(TX*2+6,14,.3),'#f2c98a',[0,1,-6.6]);for(let i=0;i<7;i++)P.add(box(.12,14,.34),'#d9a561',[-TX-2+i*(TX*2+4)/6,1,-6.58]);
    for(let i=0;i<Math.ceil(TX*1.6);i++)P.add(cone(.42,.8,3),['#ff5a5f','#ffd166','#2ec4b6','#7b61ff','#ff8fd0'][i%5],[-TX+i*1.25+.6,6+Math.sin(i*1.3)*.16,-3.4],{r:[Math.PI,0,0],s:[1,1,.2]});S.add(P.mesh())}
  const cupG=(()=>{const P=kit.Part();P.add(kit.loft([[0,1.02,1.02],[.1,1.06,1.06],[.22,1,1],[1.7,.74,.74],[1.95,.7,.7],[2.05,.5,.5],[2.06,.1,.1]],{seg:36,sub:4}),(x,y)=>y<.22||(y>.75&&y<1.15)?'#ffd166':'#d92f45');P.add(kit.ball(14,10),'#ffd166',[0,2.12,0],{s:.2});return P.mesh().geometry})(),mat=kit.Part().add(box(1,1,1),'#fff').mesh().material;
  const sx=i=>(i-(N-1)/2)*SP;
  const ballOf=p=>{const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d'),t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;g.fillStyle=p.color||'#3a86ff';g.fillRect(0,0,512,256);g.fillStyle='rgba(255,255,255,.28)';g.fillRect(0,22,512,14);g.fillRect(0,220,512,14);const ch=A.charOf(p);if(ch){const i=new Image();i.onload=()=>{g.fillStyle='#fff';g.beginPath();g.arc(128,128,74,0,7);g.fill();g.drawImage(i,58,58,140,140);t.needsUpdate=true};i.src=ch.round}const m=new THREE.Mesh(new THREE.SphereGeometry(.68,32,24),new THREE.MeshStandardMaterial({map:t,roughness:.35}));m.castShadow=true;return m};
  const balls=list.map(p=>{const m=ballOf(p);S.add(m);return m});
  const cups=Array.from({length:N},(_,i)=>{const m=new THREE.Mesh(cupG,mat);m.castShadow=m.receiveShadow=true;m.position.set(sx(i),6,0);S.add(m);return{m,slot:i,ball:-1}});
  const nums=Array.from({length:N},(_,i)=>{const q=tag(String(i+1),{bg:'#ffd166',h:.85});q.position.set(sx(i),.2,2.3);S.add(q);q.visible=false;return q});
  /* mans amb guant blanc i màniga */
  const hand=s=>{const g=new THREE.Group(),P=kit.Part(),b=kit.ball(16,12);P.add(b,'#ffffff',[0,.28,0],{s:[.6,.34,.62]});for(let i=0;i<4;i++)P.add(kit.tube([[-.42+i*.28,.3,.35,.17],[-.46+i*.3,.12,.82,.16],[-.44+i*.29,-.28,.98,.13]],{seg:9}),'#ffffff');P.add(kit.tube([[s*.45,.28,.1,.18],[s*.82,.06,.3,.16],[s*.86,-.25,.45,.12]],{seg:9}),'#ffffff');P.add(kit.loft([[0,.42,.42],[.3,.5,.5],[.5,.44,.44]],{seg:18}),'#ffd166',[0,.35,-.5],{r:[-1.2,0,0]});P.add(kit.tube([[0,.45,-.7,.4],[0,1,-2.2,.5],[s*.6,1.7,-5,.62]],{seg:14}),(x,y,z)=>Math.floor(-z*2)%2?'#7b3fe4':'#9a63f5');g.add(P.mesh());g.position.set(s*(TX+2),4.5,-1);S.add(g);return g};
  const H=[hand(-1),hand(1)],home=[[-(TX*.55+1),4.2,-2],[TX*.55+1,4.2,-2]],pts=new Map(list.map(p=>[p,0])),tm=new Map(list.map(p=>[p,0]));
  const D=(TX+1.2)/Math.tan(C.fov*Math.PI/360)/st.C.aspect;C.position.set(0,5.4+D*.3,Math.max(11,D*.84)+1.5);C.lookAt(0,.75,0);
  const draw=dt=>{cups.forEach(c=>{if(c.ball>=0&&!c.open){const b=balls[c.ball];b.position.x=c.m.position.x;b.position.z=c.m.position.z}});st.render()};
  const toHome=(dt)=>H.forEach((h,i)=>h.position.lerp(new THREE.Vector3(...home[i]),Math.min(1,dt*6)));
  const PL=[[7,.62,0],[12,.4,0],[20,.25,1]];
  for(let r=0;r<3;r++){
    const pos=A.shuffle(cups.map((_,i)=>i)).slice(0,n);cups.forEach((c,i)=>{c.slot=i;c.ball=pos.indexOf(i);c.open=0;c.m.position.set(sx(i),6.4,0);c.m.rotation.set(0,0,0)});balls.forEach((b,i)=>{b.position.set(sx(pos[i]),.74,0);b.rotation.set(0,0,0)});nums.forEach(q=>q.visible=false);
    A.mgAll(list,{g:'msg',msg:'Segueix la teva bola a la tele!'});const off=title(st,`<small>Ronda ${r+1} · ${['Escalfament','Més ràpid!','Bona sort...'][r]}</small>`);$('#s3 .ttl3').style.top='14%';
    await play(2400,(dt,el)=>{toHome(dt);balls.forEach((b,i)=>{b.position.y=.74+Math.abs(Math.sin(el/190+i))*.35;b.rotation.y=Math.sin(el/400+i)*.35});draw(dt)});off();
    /* tapa-les d'una en una */
    for(let i=0;i<N;i++){A.sfx('hop');await play(170,(dt,el)=>{const q=ease(Math.min(1,el/160));cups[i].m.position.y=lerp(6.4,0,q);H[i<N/2?0:1].position.lerp(new THREE.Vector3(cups[i].m.position.x,cups[i].m.position.y+2.1,0),.35);balls.forEach(b=>{b.position.y=.74;b.rotation.set(0,0,0)});draw(dt)});cups[i].m.position.y=0}
    await play(350,dt=>draw(dt));
    const[q,dur,dbl]=PL[r];let lastP='';
    for(let s=0;s<q;s++){const by=A.shuffle(cups).sort((a,b)=>0),prs=[];let a=by[0],b=by[1];if((a.slot+'-'+b.slot)===lastP||(b.slot+'-'+a.slot)===lastP)b=by[2];lastP=a.slot+'-'+b.slot;prs.push([a,b]);if(dbl&&N>=4){const o=by.filter(c=>c!==a&&c!==b);if(o.length>=2)prs.push([o[0],o[1]])}
      A.sfx('swap');const from=prs.map(([a,b])=>[a.m.position.x,b.m.position.x]),z=prs.map(([a,b])=>.75+Math.abs(a.slot-b.slot)*.28);
      await play(dur*1000,(dt,el)=>{const u=ease(Math.min(1,el/(dur*1000-12))),sn=Math.sin(u*Math.PI);prs.forEach(([a,b],i)=>{a.m.position.x=lerp(from[i][0],from[i][1],u);b.m.position.x=lerp(from[i][1],from[i][0],u);a.m.position.z=sn*z[i];b.m.position.z=-sn*z[i]});
        const[l,rr]=a.m.position.x<b.m.position.x?[a,b]:[b,a];[a,b].forEach((c,i)=>H[i].position.lerp(new THREE.Vector3(c.m.position.x,2.1,c.m.position.z),Math.min(1,dt*26)));draw(dt)});
      prs.forEach(([a,b],i)=>{a.m.position.set(from[i][1],0,0);b.m.position.set(from[i][0],0,0);const k=a.slot;a.slot=b.slot;b.slot=k})}
    /* on és la teva? */
    nums.forEach(q=>q.visible=true);const ans=new Map(),t0=performance.now(),by=p=>cups.find(c=>c.ball===list.indexOf(p)),tl=title(st,`<small>On és la teva bola?</small>`);$('#s3 .ttl3').style.top='12%';
    list.forEach(p=>A.mg(p,{g:'choice',title:'On és la teva bola?',opts:Array.from({length:N},(_,i)=>({id:String(i),name:String(i+1)}))}));
    const put=(p,i)=>{if(ans.has(p)||!(i>=0&&i<N))return;ans.set(p,i);tm.set(p,tm.get(p)+(performance.now()-t0)/1000);A.sfx('ready')};
    A.listen((p,d)=>{if(d.a==='choice'&&pts.has(p)&&!ans.has(p)){put(p,+d.v);A.mg(p,{g:'msg',msg:'Triat! Mira la tele'})}});
    list.filter(p=>p.bot).forEach(p=>setTimeout(()=>put(p,Math.random()<[.95,.7,.4][r]?by(p).slot:int(0,N-1)),rnd(900,3200)));
    const clk=clock(st);await play(12000,(dt,el)=>{toHome(dt);clk(12-el/1000);draw(dt);return ans.size<n});A.stop();$('#s3 .clk').remove();tl();await play(500,dt=>draw(dt));
    /* destapa: cada cara sobre el got que ha triat */
    const mk=[];list.forEach(p=>{if(!ans.has(p))return;const s=ans.get(p),f=face(p,.95);f.position.set(sx(s)+(mk.filter(m=>m.s===s).length*.55-.1),3.1,1.6);S.add(f);mk.push({s,f,p})});
    await play(900,dt=>draw(dt));A.sfx('whoosh');cups.forEach(c=>c.open=1);await play(800,(dt,el)=>{const u=ease(Math.min(1,el/600));cups.forEach(c=>{c.m.position.y=u*3.4;c.m.position.z=-u*1.6;c.m.rotation.x=-u*.5});mk.forEach(m=>m.f.position.y=lerp(3.1,1.95+.0,u));draw(dt)});
    const ok=list.filter(p=>ans.get(p)===by(p).slot);ok.forEach(p=>pts.set(p,pts.get(p)+r+1));mk.forEach(m=>{const g=tag(ok.includes(m.p)?'✔ +'+(r+1):'✖',{bg:ok.includes(m.p)?'#6fd34e':'#ff5a5f',col:'#fff',h:.55});g.position.copy(m.f.position);g.position.y+=.8;S.add(g);m.g=g});A.sfx(ok.length?'good':'bad');
    list.forEach(p=>A.mg(p,{g:'msg',msg:ok.includes(p)?'L\'has trobada! +'+(r+1):'Ui! La teva era al '+(by(p).slot+1)}));
    await play(2900,(dt,el)=>{ok.forEach(p=>{const b=balls[list.indexOf(p)];b.position.y=.74+Math.abs(Math.sin(el/170))*.6});draw(dt)});mk.forEach(m=>{S.remove(m.f);S.remove(m.g)});balls.forEach(b=>b.position.y=.74)}
  const ord=[...list].sort((a,b)=>pts.get(b)-pts.get(a)||tm.get(a)-tm.get(b));ord.forEach(p=>p.mgLabel=pts.get(p)+' pts · '+dec(tm.get(p))+' s');
  await results(st,ord.map(p=>({p,txt:pts.get(p)+' pts'})),3400,draw);return ord}

/* =============== LA FOTO DEL DRAC =============== */
function dragon(){const THREE=T(),kit=K(),g=new THREE.Group(),P=kit.Part(),C1='#2fae8f',C2='#f6d98a',C3='#1d7d68';
  P.add(kit.tube([[-5.2,.5,0,.05],[-4,.1,0,.22],[-2.6,.3,0,.5],[-1,.1,0,.95],[.6,0,0,1.1],[1.8,.4,0,.72],[2.7,1.1,0,.5],[3.3,1.5,0,.5]],{seg:18,sub:6}),(x,y,z)=>y<-.35?C2:Math.sin(x*5)>.75?C3:C1);
  P.add(kit.ball(20,16),C1,[3.75,1.65,0],{s:[.78,.62,.62]});P.add(kit.ball(18,12),kit.tone(C1,.12),[4.5,1.45,0],{s:[.62,.36,.44]});P.add(kit.ball(14,8),C2,[4.4,1.15,0],{s:[.55,.2,.38]});
  for(const s of[-1,1]){P.add(kit.ball(12,10),'#fff',[4,1.95,s*.42],{s:.2});P.add(kit.ball(10,8),'#1f2d3d',[4.12,1.98,s*.52],{s:.11});P.add(kit.ball(8,6),'#12332c',[4.98,1.6,s*.2],{s:.07});P.add(kit.tube([[3.5,2.1,s*.3,.15],[3.1,2.65,s*.45,.1],[2.5,2.8,s*.5,.02]],{seg:8}),C2);P.add(cone(.07,.25,5),'#fff',[4.9,1.15,s*.22],{r:[Math.PI,0,0]});P.add(kit.tube([[.9,-.6,s*.6,.34],[1.2,-1.2,s*.75,.22],[1.7,-1.35,s*.75,.16]],{seg:8}),C1);P.add(kit.tube([[-1.2,-.4,s*.6,.4],[-1.5,-1.1,s*.75,.25],[-1,-1.4,s*.75,.18]],{seg:8}),C1)}
  for(let i=0;i<11;i++)P.add(cone(.22-Math.abs(i-5)*.015,.5,4),'#ff7a45',[-3.8+i*.62,[.5,.6,.78,.95,1.05,1.12,1.18,1.2,1.25,1.5,1.95][i]+.0,0],{s:[1,1,.4]});P.add(cone(.34,.6,4),'#ff7a45',[-5.4,.55,0],{r:[0,0,1.6],s:[1,1,.35]});g.add(P.mesh());
  g.w=[-1,1].map(s=>{const W=kit.Part(),sh=new THREE.Shape();sh.moveTo(0,0);sh.lineTo(1.2,3.9);sh.quadraticCurveTo(.1,3.3,-.6,3.6);sh.quadraticCurveTo(-.7,2.5,-1.6,2.5);sh.quadraticCurveTo(-1.3,1.4,-2,.9);sh.quadraticCurveTo(-1,.5,-1.2,0);const e=new THREE.ExtrudeGeometry(sh,{depth:.06,bevelEnabled:false,curveSegments:6});W.add(e,'#ff9d5c',[0,0,0],{flat:1});W.add(kit.tube([[0,0,.03,.16],[1.2,3.9,.03,.06]],{seg:7}),C3);[[-.6,3.6],[-1.6,2.5],[-2,.9]].forEach(q=>W.add(kit.tube([[0,.1,.03,.1],[q[0],q[1],.03,.04]],{seg:6}),C3));const m=W.mesh(),h=new THREE.Group();h.add(m);h.position.set(.7,.75,s*.45);h.rotation.x=s*.8;g.add(h);h.s=s;return h});return g}
async function drac(list){
  const THREE=T(),n=list.length,st=stage({shadow:30,fog:[50,190],sky:'#bfe6f7',fov:40,sun:[-20,30,24]}),{S,C}=st,kit=K();
  /* vall tranquil·la: llac, caseta, muntanyes nevades */
  {const P=kit.Part();P.add(new THREE.PlaneGeometry(260,120),'#8fd16a',[0,-.2,-40],{r:[-Math.PI/2,0,0],flat:1});for(let i=0;i<9;i++){const x=-72+i*18+rnd(-4,4),h=rnd(24,40);P.add(cone(16,h,7),'#8ea3bd',[x,h/2-3,-82-(i%2)*14],{r:[0,i,0]});P.add(cone(16*.36,h*.36,7),'#ffffff',[x,h*.82-2.8,-82-(i%2)*14],{r:[0,i,0]})}
    for(let i=0;i<16;i++)P.add(kit.ball(18,10),['#7cc75c','#8fd16a','#6fbb59'][i%3],[-70+i*9.5,-3,-40-(i%3)*8],{s:[13,rnd(6,11),9]});for(let i=0;i<54;i++){const x=rnd(-44,44),z=-rnd(20,36);(i%2?pine:tree)(P,x,0,z,rnd(1,1.8),i)}for(const s of[-1,1])for(let i=0;i<5;i++)tree(P,s*rnd(13,20),-.1,rnd(-10,3),rnd(1,1.5),i);
    P.add(kit.loft([[-.3,17,8],[-.16,16.6,7.7],[-.1,15.8,7.2]],{seg:60,mod:a=>1+.06*Math.sin(a*3)+.03*Math.sin(a*7)}),'#f0dca8',[0,0,-9]);
    P.add(box(4.4,3,3.4),'#fff1d6',[-11,1.4,-18]);P.add(cone(3.9,2.4,4),'#e0574f',[-11,4,-18],{r:[0,Math.PI/4,0],s:[1,1,.85]});P.add(box(.9,1.7,.1),'#7a4a28',[-11,.8,-16.25]);for(const s of[-1.4,1.4])P.add(box(.8,.8,.1),'#8fd3f5',[-11+s,1.7,-16.25]);P.add(box(.6,1.6,.6),'#b9694a',[-9.8,4.4,-18.5]);
    P.add(box(1.5,.16,7),'#a5713f',[7,.35,-2]);for(let i=0;i<4;i++)for(const s of[-.65,.65])P.add(cyl(.1,.1,1,6),'#7a4a28',[7+s,.1,1-i*2.1]);
    for(let i=0;i<90;i++){const x=rnd(-20,20),z=rnd(1.5,9);P.add(cone(.09,.5,4),'#5fae3e',[x,.1,z],{r:[rnd(-.3,.3),0,rnd(-.3,.3)]});if(i%3===0)P.add(kit.ball(7,5),pick(['#ff6b8a','#ffd166','#fff','#c77dff']),[x+.2,.3,z],{s:.12})}S.add(P.mesh())}
  const lake=new THREE.Mesh(new THREE.PlaneGeometry(40,18,60,24),new THREE.MeshStandardMaterial({color:0x4fb6e0,roughness:.18,metalness:.1}));lake.geometry.rotateX(-Math.PI/2);{const a=lake.geometry.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i),z=a.getZ(i),q=Math.hypot(x/15.4,z/6.9);if(q>1){a.setX(i,x/q);a.setZ(i,z/q)}}}lake.position.set(0,.0,-9);lake.receiveShadow=true;S.add(lake);
  const cl=[0,1,2,3,4].map(i=>cloud(S,-34+i*17,15+(i%2)*4,-50,2.2+i%3*.6));
  const duck=()=>{const P=kit.Part();P.add(kit.ball(14,10),'#fff3d0',[0,.25,0],{s:[.6,.36,.4]});P.add(kit.ball(12,10),'#2e8b57',[.5,.75,0],{s:.27});P.add(cone(.1,.3,6),'#ff9f1c',[.82,.72,0],{r:[0,0,-Math.PI/2]});P.add(cone(.16,.4,5),'#fff3d0',[-.65,.42,0],{r:[0,0,1]});P.add(kit.ball(6,5),'#1f2d3d',[.64,.83,.2],{s:.05});return P.mesh()},ducks=[0,1,2].map(i=>{const d=duck();d.position.set(-5+i*2,0,-5.5-i*.8);S.add(d);return d});
  const bf=[0,1,2,3].map(i=>{const g=new THREE.Group(),m=new THREE.MeshStandardMaterial({color:['#ff8fd0','#ffd166','#7bc8ff','#ff9d5c'][i],side:THREE.DoubleSide});g.w=[-1,1].map(s=>{const w=new THREE.Mesh(new THREE.CircleGeometry(.2,10),m);w.position.x=s*.16;const h=new THREE.Group();h.add(w);g.add(h);return h});S.add(g);return g});
  const bird=new THREE.Group();{const P=kit.Part();P.add(kit.ball(10,8),'#f7f7f7',[0,0,0],{s:[.5,.2,.2]});P.add(cone(.07,.3,5),'#ff9f1c',[.6,0,0],{r:[0,0,-Math.PI/2]});P.add(box(.3,.05,1.8),'#dfe7ee',[0,.08,0]);bird.add(P.mesh());bird.visible=false;S.add(bird)}
  const dr=dragon();dr.visible=false;S.add(dr);C.position.set(0,4.2,17);C.lookAt(0,5,0);let tt=0;
  const calm=dt=>{tt+=dt;ducks.forEach((d,i)=>{const a=tt*.12+i*.5;d.position.x=Math.cos(a)*(8-i);d.position.z=-9+Math.sin(a)*3.4;d.position.y=Math.sin(tt*1.6+i)*.04;d.rotation.y=-a-Math.PI/2});bf.forEach((b,i)=>{b.position.set(-9+i*6+Math.sin(tt*.6+i*2)*1.6,2+Math.sin(tt*1.3+i)*.7,5+Math.cos(tt*.5+i));b.w.forEach((w,j)=>w.rotation.y=(j?-1:1)*Math.abs(Math.sin(tt*9+i))*1.2)});cl.forEach((c,i)=>{c.position.x+=dt*.25});const a=lake.geometry.attributes.position;for(let i=0;i<a.count;i++)a.setY(i,Math.sin(a.getX(i)*1.1+tt)*.04+Math.cos(a.getZ(i)*1.6+tt*.8)*.04);a.needsUpdate=true;lake.geometry.computeVertexNormals()};
  const pts=new Map(list.map(p=>[p,0]));
  for(let r=0;r<3;r++){
    /* el drac entra i passa pel centre al cap de ~1/4 de segon: el temps de reacció d'una persona */
    const tc=[.32,.28,.25][r],dir=pick([-1,1]),hw=Math.tan(C.fov*Math.PI/360)*15*C.aspect,L=hw+5.2,v=L/tc,dy=rnd(-.8,1.2),place=t=>{const x=-L+v*t;dr.visible=t>=0&&x<L+6;dr.position.set(x*dir,5+dy+Math.sin(t*3)*.4,2);dr.rotation.y=dir>0?0:Math.PI;dr.rotation.z=.06;dr.w.forEach(w=>w.rotation.x=w.s*(.75+Math.sin(t*26)*.55));return x};
    const snap=new Map();let t0=null,go=rnd(3.5,11),el0=0,bt=r&&Math.random()<.75?rnd(1,go-1.5):99;
    A.mgAll(list,{g:'snap'});const off=title(st,`<small>Foto ${r+1} de 3<br>Quan passi el drac... dispara!</small>`);await play(2300,dt=>{calm(dt);st.render()});off();
    const shoot=(p,at)=>{if(snap.has(p))return;snap.set(p,at);A.sfx('ready');const f=st.add('<div class="flash"></div>');setTimeout(()=>f.remove(),400)};
    A.listen((p,d)=>{if(d.a==='ping')A.mg(p,{g:'pong',v:d.v});if(d.a==='snap'&&pts.has(p))shoot(p,performance.now()-clamp(+d.v||0,0,400))});
    await play(60000,(dt,el)=>{calm(dt);const s=el/1000;if(s>bt&&s<bt+2.4){bird.visible=true;bird.position.set(lerp(-14,14,(s-bt)/2.4),8+Math.sin(s*9)*.3,0);bird.rotation.x=Math.sin(s*16)*.35}else bird.visible=false;
      if(s>=go&&t0==null){t0=performance.now();A.sfx('rumble');list.filter(p=>p.bot).forEach(p=>{const w=tc*1000+rnd(-.35,.65)*260;setTimeout(()=>shoot(p,t0+w),Math.max(30,w))})}
      if(t0!=null)place((performance.now()-t0)/1000);st.render();return !(t0!=null&&performance.now()-t0>2*tc*1000+1500)});
    A.stop();A.mgAll(list,{g:'msg',msg:'Mira les fotos a la tele!'});
    /* revelat: es torna a dibuixar l'escena a l'instant exacte de cada foto */
    const W=st.W,H=st.H,rows=list.map(p=>{const at=snap.get(p);if(at==null)return{p,s:0,msg:'Sense foto'};const t=(at-t0)/1000,x=place(t);R.setPixelRatio(1);R.setSize(520,Math.round(520/C.aspect),false);st.render();const u=R.domElement.toDataURL('image/jpeg',.82),q=dr.visible?Math.max(0,Math.round(100*(1-Math.abs(x)/(hw+3)))):0;return{p,u,s:q,msg:t<0?'Massa d\'hora!':q?q+' punts':'Ja havia passat!'}});
    R.setPixelRatio(Math.min(1.25,devicePixelRatio));st.size();dr.visible=false;rows.sort((a,b)=>b.s-a.s).forEach(q=>pts.set(q.p,pts.get(q.p)+q.s));
    const c=n<=3?n:n<=8?Math.ceil(n/2):4,w=Math.min(400,(W-80)/c-24,((H-60)/Math.ceil(n/c)-70)*C.aspect);
    const pan=st.add(`<div style="position:absolute;inset:0;background:rgba(20,40,60,.35);display:flex;flex-wrap:wrap;gap:18px;justify-content:center;align-content:center;padding:20px">${rows.map((q,i)=>`<div class="pol" style="width:${w}px;rotate:${(i%2?1:-1)*(1+i%3)}deg;animation-delay:${i*.25}s">${q.u?`<img src="${q.u}" alt="" style="width:100%;display:block">`:`<div style="aspect-ratio:${C.aspect};background:#33414f"></div>`}<span style="display:flex;align-items:center;gap:8px;justify-content:space-between"><span style="display:flex;gap:8px;align-items:center">${A.headHTML(q.p,34)}${A.esc(q.p.name)}</span><b style="font:inherit;color:${q.s>60?'#2ea84f':q.s?'#e08a00':'#e8484f'}">${q.msg}</b></span></div>`).join('')}</div>`);
    rows.forEach((q,i)=>setTimeout(()=>A.sfx('hop'),i*250));await play(4600+n*250,dt=>{calm(dt);st.render()});pan.remove()}
  const ord=[...list].sort((a,b)=>pts.get(b)-pts.get(a));ord.forEach(p=>p.mgLabel=pts.get(p)+' pts');await results(st,ord.map(p=>({p,txt:p.mgLabel})),3400,dt=>{calm(dt);st.render()});return ord}

/* =============== RAILS =============== */
async function rails(list){
  const THREE=T(),n=list.length,NX=7,NZ=4,SP=4.6,secs=60,st=stage({shadow:24,sky:'#f3c98e',fog:[60,150],fov:38,sun:[-12,30,14]}),{S,C}=st,kit=K(),DX=[0,1,0,-1],DZ=[-1,0,1,0];
  const id=(x,z)=>z*NX+x,nx=i=>(i%NX-(NX-1)/2)*SP,nz=i=>(Math.floor(i/NX)-(NZ-1)/2)*SP,adj=Array.from({length:NX*NZ},()=>[-1,-1,-1,-1]);
  /* xarxa de vies amb uns quants trams tallats, sempre simètrica i sense culs-de-sac */
  const cut=new Set(['1,0,h','4,0,h','3,1,v','0,1,v','6,1,v','2,2,h','3,1,h','1,3,h','4,3,h']);
  for(let z=0;z<NZ;z++)for(let x=0;x<NX;x++){if(x<NX-1&&!cut.has(x+','+z+',h')){adj[id(x,z)][1]=id(x+1,z);adj[id(x+1,z)][3]=id(x,z)}if(z<NZ-1&&!cut.has(x+','+z+',v')){adj[id(x,z)][2]=id(x,z+1);adj[id(x,z+1)][0]=id(x,z)}}
  {const P=kit.Part(),W=NX*SP+3,Q=NZ*SP+3;P.add(box(W+60,1,Q+60),'#d99a5b',[0,-.62,0]);P.add(kit.loft([[-.2,W*.56,Q*.6],[-.1,W*.555,Q*.595],[-.09,1,1]],{seg:60,sub:1,mod:a=>1+.03*Math.sin(a*6)}),'#e5b072');
    adj.forEach((a,i)=>[1,2].forEach(d=>{if(a[d]<0)return;const x=(nx(i)+nx(a[d]))/2,z=(nz(i)+nz(a[d]))/2,r=d===1?0:Math.PI/2;for(let k=0;k<6;k++){const o=(k-2.5)*SP/6;P.add(box(.34,.12,1.7),k%2?'#8a5a35':'#7a4c2a',[x+(d===1?o:0),0,z+(d===2?o:0)],{r:[0,r,0]})}for(const s of[-.5,.5])P.add(box(SP,.12,.11),'#c6ced8',[x+(d===2?s:0),.12,z+(d===1?s:0)],{r:[0,r,0]})}));
    adj.forEach((a,i)=>{P.add(cyl(.95,1.05,.16,20),'#9c6b40',[nx(i),0,nz(i)]);P.add(cyl(.62,.62,.2,20),'#c6ced8',[nx(i),.01,nz(i)]);P.add(cyl(.5,.5,.22,20),'#8a5a35',[nx(i),.01,nz(i)])});
    const rock=(x,z,s)=>{P.add(kit.loft([[-.4,1.3,1.1],[.5,1.15,1],[1.2,.7,.7],[1.5,.1,.1]],{seg:8,sub:1,mod:a=>1+.14*Math.sin(a*5+x)}),x*z%2>0?'#c77d46':'#b56e3c',[x,0,z],{s,r:[0,x,0]})};
    for(let i=0;i<46;i++){const a=i/46*TAU,r=rnd(1,1.35);rock(Math.cos(a)*W*.62*r,Math.sin(a)*Q*.72*r,rnd(1.2,3.2))}
    const cact=(x,z,s)=>{P.add(kit.tube([[0,0,0,.28],[0,1.1,0,.3],[0,2,0,.22],[0,2.15,0,.03]],{seg:9}),'#4e9c5a',[x,0,z],{s});for(const q of[-1,1])P.add(kit.tube([[0,1,0,.16],[q*.6,1.05,0,.17],[q*.66,1.7,0,.1]],{seg:8}),'#4e9c5a',[x,0,z],{s})};
    for(let z=0;z<NZ-1;z++)for(let x=0;x<NX-1;x++){const cx=nx(id(x,0))+SP/2,cz=nz(id(0,z))+SP/2,k=(x*3+z*5)%7;if(k===0)cact(cx,cz,1);else if(k===2)rock(cx,cz,.7);else if(k===4){for(let j=0;j<4;j++)P.add(cone(.22,rnd(.8,1.5),5),['#58d5ff','#b38bff','#ff8fd0'][j%3],[cx+Math.cos(j*1.7)*.4,.5,cz+Math.sin(j*1.7)*.4],{r:[Math.sin(j)*.4,0,Math.cos(j)*.4]})}else if(k===5){P.add(cyl(.42,.42,.9,12),'#c9503c',[cx,.45,cz]);P.add(cyl(.44,.44,.1,12),'#e8e2d4',[cx,.3,cz]);P.add(cyl(.44,.44,.1,12),'#e8e2d4',[cx,.65,cz])}}
    S.add(P.mesh())}
  const rt=ringTex();
  const cars=list.map((p,i)=>{const g=new THREE.Group(),P=kit.Part(),col=p.color||'#3a86ff';
    P.add(kit.loft([[.28,.58,.95],[.4,.68,1.08],[1,.78,1.2],[1.08,.82,1.24],[1.16,.78,1.2],[1.14,.6,1]],{seg:28,sub:2,mod:a=>1+.12*Math.pow(Math.abs(Math.sin(a*2)),2)}),(x,y,z)=>y>1.1&&Math.hypot(x/.74,z/1.14)<.97?'#3b2a22':y>1.04?'#fff3d8':y<.4?kit.tone(col,-.3):col);P.add(box(1,.1,1.6),'#3b2a22',[0,.82,0]);for(const x of[-.52,.52])for(const z of[-.6,.6])P.add(cyl(.28,.28,.14,16),'#39434f',[x,.3,z],{r:[0,0,Math.PI/2]});
    P.add(kit.tube([[0,.85,1.1,.2],[0,.9,1.75,.2],[0,.9,1.8,.25],[0,.9,1.92,.25]],{seg:14}),'#39434f');P.add(cyl(.06,.06,.5,8),'#39434f',[0,1.1,-1.3]);P.add(cyl(.78,.78,.12,28),'#fff8e8',[0,1.45,-1.34],{r:[Math.PI/2-.35,0,0]});g.add(P.mesh());
    const t=new THREE.Mesh(new THREE.CircleGeometry(.7,28),new THREE.MeshBasicMaterial({map:rt,side:THREE.DoubleSide}));t.position.set(0,1.48,-1.42);t.rotation.set(.35,Math.PI,0,'YXZ');g.add(t);const t2=t.clone();t2.position.set(0,1.5,-1.26);t2.rotation.set(-.35,0,0);t2.scale.setScalar(.001);g.add(t2);
    const a=actor(g,A.charOf(p),{bare:1});a.g.position.set(0,.55,0);a.g.scale.setScalar(.62);const nm=face(p,.9);nm.position.y=3;g.add(nm);S.add(g);
    const q=[id(0,0),id(6,3),id(6,0),id(0,3),id(3,0),id(3,3),id(2,1),id(4,2)][i%8],d=[0,1,2,3].find(d=>adj[q][d]>=0);return{p,g,a,at:q,d,s:0,want:-1,yaw:Math.atan2(DX[d],DZ[d]),hits:0,got:0,cd:0,stun:0,inv:0,spin:0,sp:4.6}}),of=new Map(cars.map(c=>[c.p,c]));
  const bul=[],bg=kit.ball(12,10),fx=[],fm={};const puff=(x,y,z,c,k)=>{for(let i=0;i<k;i++){const m=new THREE.Mesh(bg,fm[c]||(fm[c]=new THREE.MeshBasicMaterial({color:c})));m.userData.keep=1;m.position.set(x,y,z);m.scale.setScalar(rnd(.1,.26));S.add(m);fx.push({m,v:new THREE.Vector3(rnd(-4,4),rnd(2,7),rnd(-4,4)),l:rnd(.3,.7)})}};
  const sc=st.add(`<div class="scb">${cars.map((c,i)=>`<div class="pill" id="rl${i}">${A.headHTML(c.p,36)}<span>0</span></div>`).join('')}</div>`);
  const fire=c=>{if(c.cd>0||c.stun>0||!run)return;c.cd=.85;A.sfx('hop');const m=new THREE.Mesh(bg,fm[c.p.color]||(fm[c.p.color]=new THREE.MeshBasicMaterial({color:c.p.color||'#fff'})));m.userData.keep=1;m.scale.setScalar(.3);m.position.set(c.g.position.x+DX[c.d]*1.7,1.05,c.g.position.z+DZ[c.d]*1.7);S.add(m);bul.push({m,c,d:c.d,l:2.2});puff(m.position.x,1,m.position.z,'#ffffff',4)};
  /* línia de tir lliure entre dos cotxes: mateixa via i sense trams tallats */
  const clear=(a,b,d)=>{let i=a.s<.5?a.at:(adj[a.at][a.d]>=0?adj[a.at][a.d]:a.at);for(let k=0;k<NX;k++){if(Math.hypot(nx(i)-b.g.position.x,nz(i)-b.g.position.z)<SP*.9)return true;const j=adj[i][d];if(j<0)return false;i=j}return false};
  let run=false;
  const step=dt=>{
    cars.forEach(c=>{c.cd-=dt;c.inv-=dt;if(c.stun>0){c.stun-=dt;c.spin+=dt*14;if(c.stun<=0){c.spin=0;c.a.pose('')}return}
      if(!run)return;
      if(c.p.bot){c.th=(c.th||0)-dt;if(c.th<=0){c.th=rnd(.18,.4);const o=cars.filter(b=>b!==c&&b.inv<=0).map(b=>{const dx=b.g.position.x-c.g.position.x,dz=b.g.position.z-c.g.position.z;return{b,dx,dz,r:Math.hypot(dx,dz)}}).sort((a,b)=>a.r-b.r)[0];
          if(o){if(Math.random()<.8)c.want=Math.abs(o.dx)>Math.abs(o.dz)?(o.dx>0?1:3):(o.dz>0?2:0);else c.want=int(0,3)}
          if(cars.some(b=>b!==c&&b.d===c.d&&b.inv<=0&&((b.g.position.x-c.g.position.x)*DX[c.d]+(b.g.position.z-c.g.position.z)*DZ[c.d])>1.5&&Math.abs((b.g.position.x-c.g.position.x)*DZ[c.d]+(b.g.position.z-c.g.position.z)*DX[c.d])<.7&&clear(c,b,c.d))&&Math.random()<.5)fire(c)}}
      if(c.want===(c.d+2)%4&&c.s>0){const t=adj[c.at][c.d];if(t>=0){c.at=t;c.s=1-c.s;c.d=c.want;c.want=-1}}
      let t=adj[c.at][c.d];if(t<0){c.s=1;t=c.at}c.s+=c.sp*dt/SP;
      if(c.s>=1){c.at=t;c.s-=1;if(adj[c.at][c.d]<0)c.s=0;if(c.want>=0&&adj[c.at][c.want]>=0){c.d=c.want}else if(adj[c.at][c.d]<0){const o=[(c.d+1)%4,(c.d+3)%4].filter(d=>adj[c.at][d]>=0);c.d=o.length?pick(o):(c.d+2)%4}}
      const e=adj[c.at][c.d],u=e<0?0:c.s;c.x=lerp(nx(c.at),nx(e<0?c.at:e),u);c.z=lerp(nz(c.at),nz(e<0?c.at:e),u)});
    for(let i=bul.length-1;i>=0;i--){const b=bul[i],q=b.m.position;q.x+=DX[b.d]*20*dt;q.z+=DZ[b.d]*20*dt;b.l-=dt;let dead=b.l<0||Math.abs(q.x)>NX*SP/2+1||Math.abs(q.z)>NZ*SP/2+1;
      for(const c of cars){if(dead||c===b.c||c.inv>0||Math.abs(q.x-c.g.position.x)>1||Math.abs(q.z-c.g.position.z)>1)continue;dead=true;
        if(c.d===b.d){/* per darrere: diana! */b.c.hits++;c.got++;c.stun=1.1;c.inv=2.6;c.a.pose('sad');puff(q.x,1.4,q.z,'#ffd166',14);puff(q.x,1.4,q.z,'#ff5a5f',8);A.sfx('crash');b.c.cheer=1;$('#rl'+cars.indexOf(b.c)+' span').textContent=b.c.hits;const t=tag('DIANA! +1',{bg:b.c.p.color,col:'#fff',h:1});t.position.set(q.x,4,q.z);S.add(t);fx.push({m:t,v:new THREE.Vector3(0,2,0),l:1.1,g:0});A.mg(c.p,{g:'buzz'})}
        else{puff(q.x,1.2,q.z,'#c6ced8',6);A.sfx('tick')}}
      if(dead){S.remove(b.m);bul.splice(i,1)}}
    for(let i=fx.length-1;i>=0;i--){const f=fx[i];f.l-=dt;f.m.position.addScaledVector(f.v,dt);if(f.g!==0)f.v.y-=16*dt;if(f.l<=0){S.remove(f.m);fx.splice(i,1)}}};
  let tt=0;const draw=dt=>{tt+=dt;cars.forEach(c=>{if(c.x===undefined){c.x=nx(c.at);c.z=nz(c.at)}c.g.position.set(c.x,run&&c.stun<=0?Math.abs(Math.sin(tt*18+c.sp))*.04:0,c.z);const w=Math.atan2(DX[c.d],DZ[c.d]);c.yaw+=Math.atan2(Math.sin(w-c.yaw),Math.cos(w-c.yaw))*Math.min(1,dt*12);c.g.rotation.y=c.yaw+c.spin;c.g.visible=!(c.inv>0&&c.stun<=0&&Math.floor(tt*10)%2);c.cheer=Math.max(0,(c.cheer||0)-dt);if(c.stun<=0)c.a.pose(c.cheer>0?'win':'');c.a.ph+=dt;c.a.m.anim(c.a.ph,0)});
    const D=Math.max((NX*SP+3)/2/Math.tan(C.fov*Math.PI/360)/C.aspect,(NZ*SP+3)/2/Math.tan(C.fov*Math.PI/360)*.92);C.position.set(0,D*.86,D*.66);C.lookAt(0,0,.4);st.render()};
  A.mgAll(list,{g:'rails'});const off=title(st,'<small>Dispara a la diana que porten al darrere!</small>');await play(2600,dt=>{step(dt);draw(dt)});off();
  A.listen((p,d)=>{const c=of.get(p);if(!c)return;if(d.a==='dir')c.want=clamp(+d.v|0,0,3);if(d.a==='fire')fire(c)});await count(st,draw);run=true;const clk=clock(st);
  await play(secs*1000,(dt,el)=>{step(dt);clk(secs-el/1000);draw(dt)});run=false;A.stop();A.mgAll(list,{g:'msg',msg:'Temps! Mira la tele'});
  const ord=[...cars].sort((a,b)=>b.hits-a.hits||a.got-b.got);ord.forEach(c=>c.p.mgLabel=c.hits+' dianes · '+c.got+' rebudes');ord[0].cheer=9;await results(st,ord.map(c=>({p:c.p,txt:c.hits+(c.hits===1?' diana':' dianes')})),3600,dt=>{step(dt);draw(dt)});return ord.map(c=>c.p)}

/* =============== EL TREN =============== */
async function tren(list){
  const THREE=T(),n=list.length,st=stage({shadow:26,fog:[55,170],sky:'#a9def7',fov:38,sun:[-10,24,22]}),{S,C}=st,kit=K(),WL=4.9;
  {const P=kit.Part();P.add(new THREE.PlaneGeometry(300,140),'#8ccf63',[0,-.3,-40],{r:[-Math.PI/2,0,0],flat:1});P.add(box(300,.3,3.4),'#b9a68c',[0,-.2,0]);for(let i=0;i<90;i++)P.add(box(.4,.14,2.6),'#7a4c2a',[-54+i*1.2,.02,0]);for(const s of[-.8,.8])P.add(box(300,.16,.14),'#c6ced8',[0,.15,s]);
    P.add(box(300,.9,5),'#e3d2b4',[0,0,6.2]);P.add(box(300,.12,.5),'#ffd166',[0,.47,4]);for(let i=0;i<40;i++)(i%3?tree:pine)(P,rnd(-60,60),-.2,-rnd(7,30),rnd(1,2),i);for(let i=0;i<12;i++)P.add(kit.ball(18,10),i%2?'#79c65a':'#6bb95f',[-70+i*13,-4,-48],{s:[14,rnd(9,17),9]});
    for(let i=0;i<26;i++){P.add(box(.16,1.2,.16),'#fff3d8',[-38+i*3,.4,-3.4]);P.add(box(3,.14,.1),'#fff3d8',[-36.5+i*3,.75,-3.4])}for(const s of[-1,1]){P.add(cyl(.12,.16,5.4,10),'#39434f',[s*10.5,2.7,4.6]);P.add(kit.ball(14,10),'#fff2b8',[s*10.5,5.5,4.6],{s:.42})}S.add(P.mesh());for(let i=0;i<8;i++)cloud(S,-50+i*14,14+(i%3)*4,-40,2+i%3*.7)}
  C.position.set(0,4.4,15.2);C.lookAt(0,3.1,0);
  const COL=['#ff5a5f','#3a86ff','#ffb400','#2ec4b6','#9a63f5','#ff8fd0'],FC=Persona.FACES.filter(f=>f.id!=='foto'),LK=Object.keys(Persona.WEAR).filter(k=>!['seductor','seductora'].includes(k));
  const loco=()=>{const P=kit.Part();P.add(kit.tube([[-1.6,1.9,0,1.02],[0,1.9,0,1.05],[2.1,1.9,0,1.02]],{seg:28}),x=>Math.abs(x-.4)<.12||Math.abs(x-1.5)<.12?'#ffd166':'#e8484f');P.add(cyl(1.08,1.08,.25,28),'#ffd166',[2.2,1.9,0],{r:[0,0,Math.PI/2]});P.add(box(2,3,2.3),'#e8484f',[-2.4,2.2,0]);P.add(box(2.5,.25,2.8),'#1f2d3d',[-2.4,3.85,0]);P.add(box(1.1,1,2.36),'#bfe9fb',[-2.4,2.9,0]);P.add(box(6,.5,2),'#39434f',[-.5,.75,0]);P.add(cyl(.3,.22,1.1,14),'#39434f',[1.4,3.3,0]);P.add(cyl(.46,.3,.35,14),'#ffd166',[1.4,3.95,0]);P.add(kit.ball(14,10),'#ffd166',[.1,3,0],{s:.42});P.add(kit.ball(12,10),'#fff2b8',[2.45,2.6,0],{s:.3});P.add(cone(1,1.2,4),'#39434f',[2.7,.5,0],{r:[0,Math.PI/4,-Math.PI/2],s:[.7,1,1]});for(const s of[-1,1])for(const x of[-2.2,-.6,1])P.add(cyl(.62,.62,.2,22),'#ffd166',[x,.72,s*1.05],{r:[Math.PI/2,0,0]});return P.mesh()};
  const wagon=c=>{const P=kit.Part();P.add(box(4.4,.3,2.3),'#39434f',[0,.85,0]);P.add(box(4.4,.85,.16),c,[0,1.4,1.1]);P.add(box(4.4,.85,.16),c,[0,1.4,-1.1]);for(const s of[-1,1])P.add(box(.16,.85,2.3),kit.tone(c,-.15),[s*2.15,1.4,0]);P.add(box(4.5,.14,.24),'#fff3d8',[0,1.84,1.1]);for(const s of[-1,1])for(const x of[-1.35,1.35])P.add(cyl(.45,.45,.18,20),'#ffd166',[x,.55,s*1],{r:[Math.PI/2,0,0]});P.add(box(.7,.14,.2),'#39434f',[2.45,.85,0]);return P.mesh()};
  const pts=new Map(list.map(p=>[p,0]));let off=title(st,'<small>El tren passa de pressa...<br>Compta els passatgers!</small>');await play(60,()=>st.render());
  const build=(tot,tg,k)=>{const g=new THREE.Group(),L=loco();g.add(L);const ps=[],kinds=A.shuffle(Array.from({length:tot},(_,i)=>tg?i<k:false));let x=-3.4-WL/2,i=0,w=0;while(i<tot){const c=Math.min(tot-i,tot>12?int(2,4):int(1,3)),m=wagon(COL[w++%6]);m.position.x=x;g.add(m);for(let j=0;j<c;j++){const f=kinds[i]?tg:pick(tg?FC.filter(q=>q.id!==tg.id):FC),a=actor(g,{face:f.id,look:pick(LK),color:pick(COL)},{bare:1});a.g.scale.setScalar(.74);a.g.position.set(x+(j-(c-1)/2)*(c>3?1.02:1.2),1,(j%2?-.35:.35));a.g.rotation.y=rnd(-.3,.3);a.t=kinds[i];a.pose(pick(['','win','']));ps.push(a);i++}x-=WL}g.len=-x;S.add(g);return{g,ps}};
  const rounds=[{tot:int(6,9),ms:5600},{tot:int(11,15),ms:4600},{tot:int(14,17),ms:5200,tg:pick(FC),k:int(3,6)}];
  for(let r=0;r<3;r++){
    const q=rounds[r],{g,ps}=build(q.tot,q.tg,q.k),ans=new Map(),right=q.tg?q.k:q.tot;g.visible=false;if(off&&r)off();
    if(r||q.tg){off&&off();off=title(st,q.tg?`<img src="${Mii3D.shot({face:q.tg.id,look:'normal',color:'#3a86ff'},'','round')}" alt="" style="width:170px;border-radius:50%;border:6px solid #1f2d3d"><small>Ara compta només: ${A.esc(q.tg.name)}</small>`:'<small>Ara més ple i més ràpid!</small>')}
    A.mgAll(list,{g:'msg',msg:q.tg?'Compta quants '+q.tg.name+' hi ha!':'Compta els passatgers del tren!'});await play(2700,()=>st.render());off();off=null;
    const X=24,dist=X*2+g.len+4;A.sfx('rumble');g.visible=true;const sm=[];let ls=0;
    const steam=dt=>{ls-=dt;if(ls<0){ls=.09;const c=new THREE.Mesh(cloud.b,cloud.m);c.userData.keep=1;c.position.set(g.position.x+1.4,4.3,0);c.scale.setScalar(.3);S.add(c);sm.push({c,l:1})}for(let i=sm.length-1;i>=0;i--){const s=sm[i];s.l-=dt;s.c.position.y+=dt*2;s.c.scale.addScalar(dt*.9);if(s.l<0){S.remove(s.c);sm.splice(i,1)}}};
    await play(q.ms,(dt,el)=>{g.position.x=-X+dist*el/q.ms;g.position.y=Math.abs(Math.sin(el/70))*.04;ps.forEach(a=>{a.ph+=dt;a.m.anim(a.ph,0)});steam(dt);st.render()});g.visible=false;sm.forEach(s=>S.remove(s.c));
    off=title(st,`<small>${q.tg?'Quants '+A.esc(q.tg.name)+' hi havia?':'Quants passatgers hi havia?'}</small>`);
    list.forEach(p=>A.mg(p,{g:'count',title:q.tg?'Quants '+q.tg.name+'?':'Quants passatgers?'}));A.listen((p,d)=>{if(d.a==='number'&&pts.has(p)&&!ans.has(p)){ans.set(p,clamp(Math.round(+d.v)||0,0,99));A.sfx('ready');A.mg(p,{g:'msg',msg:'Enviat! Mira la tele'})}});
    list.filter(p=>p.bot).forEach(p=>setTimeout(()=>{if(!ans.has(p))ans.set(p,Math.max(0,right+pick([0,0,0,1,-1,2,-2])))},rnd(1200,4500)));const clk=clock(st);await play(12000,(dt,el)=>{clk(12-el/1000);st.render();return ans.size<n});A.stop();off();off=null;$('#s3 .clk').remove();
    /* recompte: el tren torna a poc a poc i cada passatger rep el seu número */
    g.visible=true;g.position.y=0;let k=0;ps.sort((a,b)=>b.g.position.x-a.g.position.x);const cnt=st.add('<div class="ttl3" style="top:14%">0</div>'),ms=2600+ps.length*260;const x1=g.len-6;
    await play(ms,(dt,el)=>{const u=Math.min(1,el/(ms-500));g.position.x=lerp(2,x1,u);ps.forEach(a=>{a.ph+=dt;a.m.anim(a.ph,0)});const w=ps[k];if(w&&w.g.position.x+g.position.x>-2){k++;if(!q.tg||w.t){w.pose('win');const c=ps.slice(0,k).filter(a=>!q.tg||a.t).length,t=tag(String(c),{bg:'#ffd166',h:.8});t.position.set(0,4.4,0);w.g.add(t);cnt.textContent=c;A.sfx('hop')}}st.render()});cnt.textContent=right;
    list.forEach(p=>{const a=ans.get(p),e=a==null?99:Math.abs(a-right);pts.set(p,pts.get(p)+(e===0?100:e===1?60:e===2?30:0))});A.sfx('good');
    const pan=st.add(`<div style="position:absolute;left:0;right:0;bottom:24px;display:flex;gap:12px;justify-content:center;flex-wrap:wrap">${list.map(p=>{const a=ans.get(p),ok=a===right;return `<div class="pill" style="position:static;background:${ok?'#6fd34e':'#fff8e8'}">${A.headHTML(p,44)}<span style="font-size:30px">${a==null?'—':a}</span></div>`}).join('')}</div>`);
    await play(2800,dt=>{ps.forEach(a=>{a.ph+=dt;a.m.anim(a.ph,0)});st.render()});pan.remove();cnt.remove();g.traverse(o=>{if(o.isMesh&&!o.userData.keep)o.geometry.dispose()});S.remove(g)}
  const ord=[...list].sort((a,b)=>pts.get(b)-pts.get(a));ord.forEach(p=>p.mgLabel=pts.get(p)+' pts');await results(st,ord.map(p=>({p,txt:p.mgLabel})),3400,()=>st.render());return ord}

/* ---------- comandaments del mòbil ---------- */
let PONG=null;const buzz=v=>{try{navigator.vibrate(v)}catch(e){}};
/* l'iPhone només dona els sensors si ho demanem des d'un toc: es fa en prémer «Llest!» */
function askMotion(){for(const E of[window.DeviceMotionEvent,window.DeviceOrientationEvent])if(E&&typeof E.requestPermission==='function')E.requestPermission().catch(()=>{})}
function phone(d,send,box){const q=s=>box.querySelector(s),live=e=>document.body.contains(e);
  if(d.g==='pong'){PONG&&PONG(d.v);return true}
  if(d.g==='buzz'){buzz([80,40,120]);return true}
  if(d.g==='run'){
    box.innerHTML=`<h2>Atura't als ${d.target} metres</h2><p style="font-size:15px">Inclina el mòbil endavant: com més l'inclines, més ràpid corres. O fes lliscar el dit amunt.</p>
      <div id="rpd" style="position:relative;height:min(40vh,320px);border-radius:26px;border:4px solid #1f2d3d;background:linear-gradient(#ff5a5f,#ffd166 45%,#8fd16a 80%,#e6edf0);touch-action:none;overflow:hidden"><div id="rcv" style="position:absolute;left:0;right:0;top:0;height:100%;background:#eef3f6"></div><b id="rtx" style="position:absolute;inset:0;display:grid;place-items:center;font:400 38px 'Lilita One';color:#1f2d3d">${d.wait?'Prepara\'t...':'Quiet'}</b></div>
      <button id="rend" class="big" style="background:#2ec4b6;margin-top:12px;min-height:110px"${d.wait?' disabled':''}>JA HI SÓC!</button>`;
    if(d.wait)return true;
    let dist=0,v=0,tl=0,fg=null,base=null,done=false,last=performance.now(),ls=0;const t0=last,pd=q('#rpd'),on=e=>{if(e.beta==null)return;if(base==null)base=e.beta;tl=clamp((Math.abs(e.beta-base)-7)/33,0,1)};addEventListener('deviceorientation',on);
    const mv=e=>{const r=pd.getBoundingClientRect();fg=clamp(1-(e.clientY-r.top)/r.height,.05,1)};pd.addEventListener('pointerdown',e=>{e.preventDefault();pd.setPointerCapture(e.pointerId);mv(e)});pd.addEventListener('pointermove',e=>{if(fg!==null)mv(e)});['pointerup','pointercancel'].forEach(k=>pd.addEventListener(k,()=>fg=null));
    const fin=()=>{if(done)return;done=true;removeEventListener('deviceorientation',on);buzz(40);send('runend',Math.round(dist*10)/10);box.innerHTML='<h2>T\'has aturat!</h2><p>Mira la tele per veure on ets</p>'};q('#rend').onclick=fin;
    const f=now=>{if(done)return;if(!live(pd)){removeEventListener('deviceorientation',on);return}const dt=Math.min(.1,(now-last)/1000);last=now;const w=fg??tl;v+=((w>0?1.6+w*(d.speed-1.6):0)-v)*Math.min(1,dt*7);if(v<.05)v=0;dist+=v*dt;q('#rcv').style.height=(1-v/d.speed)*100+'%';q('#rtx').textContent=v<.1?'Quiet':v<3?'Trotant':v<5?'Corrent!':'A TOTA!';if(now-ls>100){ls=now;send('dist',[Math.round(dist*10)/10,Math.round(v*10)/10])}if(now-t0>d.secs*1000){fin();return}requestAnimationFrame(f)};requestAnimationFrame(f);return true}
  if(d.g==='snap'){
    box.innerHTML=`<h2>Foto al drac!</h2><p>Només tens una foto: prem just quan passi</p><button id="snb" style="width:min(78vw,340px);aspect-ratio:1;border-radius:50%;margin:10px auto;display:block;background:radial-gradient(circle,#fff 0 52%,#1f2d3d 53% 58%,#ff5a5f 59%);border:8px solid #1f2d3d;touch-action:manipulation;font:400 30px 'Lilita One';color:#1f2d3d">FOTO!</button>`;
    /* es mesura el retard de la connexió perquè la foto surti de l'instant del toc, no de quan arriba a la tele */
    let best=400,k=0;const b=q('#snb');PONG=t=>{best=Math.min(best,(performance.now()-t)/2)};const iv=setInterval(()=>{if(!live(b)||k++>7){clearInterval(iv);return}send('ping',performance.now())},260);
    b.addEventListener('pointerdown',e=>{e.preventDefault();send('snap',Math.round(best===400?60:best));buzz(30);box.innerHTML='<h2>Clic!</h2><p>Mira la tele</p>'},{once:true});return true}
  if(d.g==='rails'){
    box.innerHTML=`<h2>Rails!</h2><p style="font-size:15px">Gira a les cruïlles i dispara a la diana que porten al darrere</p><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;width:min(80vw,300px);margin:8px auto;touch-action:none">${['','↑','','←','','→','','↓',''].map(a=>a?`<button data-k="${{'↑':0,'→':1,'↓':2,'←':3}[a]}" style="aspect-ratio:1;font-size:44px;min-height:0;padding:0;background:#3a86ff">${a}</button>`:'<i></i>').join('')}</div><button id="rf" class="big" style="background:#ff5a5f;min-height:120px;touch-action:manipulation">DISPARA!</button>`;
    const B=[...box.querySelectorAll('[data-k]')];B.forEach(b=>b.addEventListener('pointerdown',e=>{e.preventDefault();send('dir',+b.dataset.k);B.forEach(x=>x.style.background=x===b?'#ffb400':'#3a86ff');buzz(15)}));q('#rf').addEventListener('pointerdown',e=>{e.preventDefault();send('fire',1);buzz(25)});return true}
  if(d.g==='count'){let v=0;box.innerHTML=`<h2>${d.title.replace(/</g,'&lt;')}</h2><div style="display:grid;grid-template-columns:1fr 1.3fr 1fr;gap:10px;align-items:center"><button id="cm" style="font-size:54px;min-height:110px;background:#ff5a5f;touch-action:manipulation">−</button><b id="cv" style="font:400 84px 'Lilita One';text-align:center">0</b><button id="cp" style="font-size:54px;min-height:110px;background:#3a86ff;touch-action:manipulation">+</button></div><button id="co" class="big" style="background:#2ec4b6;margin-top:14px;min-height:90px">Enviar</button>`;
    const s=k=>e=>{e.preventDefault();v=clamp(v+k,0,40);q('#cv').textContent=v;buzz(10)};q('#cm').addEventListener('pointerdown',s(-1));q('#cp').addEventListener('pointerdown',s(1));q('#co').onclick=()=>send('number',v);return true}
  return false}

window.MG3D={init(a){A=a;return{cegues,salta,trilero,drac,rails,tren}},phone,askMotion,end,
  HOW:{
    cegues:{d:'tilt',t:['Inclina el mòbil per córrer: com més l\'inclines, més ràpid vas.','Hi ha cartells fins als 30 metres. A partir d\'allà, a ull!','Quan creguis que has arribat als metres que et demanen, prem JA HI SÓC. Guanya qui s\'hi acosti més.']},
    salta:{d:'tilt',t:['Saltes sol! Inclina el mòbil a esquerra i dreta per caure a les plataformes.','Els bolets et fan volar i els coets encara més. La fusta esquerdada es trenca!','Tens 40 segons. Guanya qui arribi més amunt.']},
    trilero:{d:'choice',t:['Cadascú té una bola amb la seva cara. Els gots les tapen.','Les mans barregen els gots: no perdis de vista la teva!','3 rondes, cada cop més ràpides: valen 1, 2 i 3 punts.']},
    drac:{d:'tap',t:['Tot està molt tranquil... fins que passa un drac volant a tota velocitat.','Prem el botó just quan passi. Només tens una foto per ronda!','Com més centrat surti el drac, més punts. 3 fotos.']},
    rails:{d:'arrows',t:['El teu cotxe va sobre rails. Amb les fletxes tries per on gira.','Tothom porta una diana al darrere: posa\'t-hi i dispara!','Si et toquen de cara no passa res. Guanya qui encerti més dianes en 60 segons.']},
    tren:{d:'tap',t:['Passa un tren ple de personatges. Compta\'ls!','Després, posa el número al mòbil.','3 trens: exacte són 100 punts, per un 60 i per dos 30. A l\'últim, només en comptes un tipus!']}}};
})();
