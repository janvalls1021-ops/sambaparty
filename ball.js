/* SambaParty · balls i reaccions a la sala d'espera
   El mòbil envia {t:'emo',k}; la tele posa el ninot 3D al lloc de la seva foto mentre dura el gest.
   Cada gest és fn(c,u): u = segons que fa. c.A braç (x endavant en negatiu, out cap enfora: 0 avall, 3 amunt), c.L cama, i body/hp/pv/lift/sq de mii3d.js */
(function(){
const S=Math.sin,PI=Math.PI,cl=x=>Math.max(0,Math.min(1,x)),sm=x=>{x=cl(x);return x*x*(3-2*x)},lp=(a,b,k)=>a+(b-a)*k,BPS=2.1;
/* passa de pressa d'una postura a la següent i s'hi atura: P = llista de posades, en temps de música */
const pas=(u,P,v,f)=>{const b=u*v,i=Math.floor(b),k=sm((b-i)*3.2),p=P[(i+P.length-1)%P.length],q=P[i%P.length];f(q.map((x,j)=>lp(i?p[j]:0,x,k)),i,b-i)};
const BALLS={
  samba:['💃','Samba',(c,u)=>{const b=u*BPS*PI,w=S(b*2);c.body.rotation.y=S(b)*.4;c.body.rotation.z=S(b)*.15;c.L(0,-.5*w,.06);c.L(1,.5*w,.06);
    c.A(0,-.3+.3*w,1.25+.5*S(b));c.A(1,-.3-.3*w,1.25-.5*S(b));c.hp.rotation.z=-S(b)*.16;c.lift.position.y=Math.abs(w)*.08;c.lift.rotation.y=u%4>3?sm(u%4-3)*PI*2:0}],
  robot:['🤖','Robot',(c,u)=>pas(u,[[-1.5,.1,0,.2,.5,.5],[-1.5,.1,-1.5,.1,0,-.6],[0,1.55,0,1.55,-.5,.6],[-2.9,.1,0,.2,0,0],[0,.2,-2.9,.1,.5,-.5],[0,1.55,-1.5,.1,-.5,0]],BPS,(p,i,f)=>{const v=f<.35?S(f*60)*.03:0;
    c.A(0,p[0]+v,p[1]);c.A(1,p[2]-v,p[3]);c.body.rotation.y=p[4];c.hp.rotation.set(0,p[5],0);c.L(0,i%2?-.25:0,.08);c.L(1,i%2?0:-.25,.08)})],
  floss:['🦷','Fil dental',(c,u)=>{const b=u*BPS*PI,s=S(b),d=S(b/2+.8)>0?1:-1;c.fix||(c.arms[1].rotation.set(.45*d,0,s*1.05));c.arms[0].rotation.set(-.45*d,0,s*1.05);c.body.rotation.z=s*.1;c.body.position.x-=s*.12;c.L(0,0,.16);c.L(1,0,.16);c.hp.rotation.z=-s*.1}],
  macarena:['🙌','Macarena',(c,u)=>{const t=u%5.6;if(t<4)pas(t,[[-1.5,.1,0,.15],[-1.5,.1,-1.5,.1],[-1.35,-.75,-1.5,.1],[-1.35,-.75,-1.35,-.75],[-2.5,-.45,-1.35,-.75],[-2.5,-.45,-2.5,-.45],[.15,.55,-2.5,-.45],[.15,.55,.15,.55]],2,p=>{c.A(0,p[0],p[1]);c.A(1,p[2],p[3]);c.body.rotation.z=S(u*2*PI)*.06});
    else{const k=t-4;c.A(0,.15,.55);c.A(1,.15,.55);c.body.rotation.z=S(k*16)*.2*(k<1?1:0);if(k>1){const j=cl((k-1)/.6);c.lift.position.y=S(j*PI)*.45;c.lift.rotation.y=sm(j)*PI*2;c.A(0,0,2.6);c.A(1,0,2.6)}}}],
  cap:['🌀','Molinet',(c,u,D)=>{const e=sm(u/.5)*sm((D-u)/.45);c.pv.rotation.z=PI*e;c.lift.position.y=.72*e+S(cl(u/.5)*PI)*.25;c.lift.rotation.y=u*u*2.2*e;c.A(0,0,lp(.2,2.3,e));c.A(1,0,lp(.2,2.3,e));const o=.35+.75*Math.abs(S(u*3));c.L(0,.4*S(u*6)*e,o*e);c.L(1,-.4*S(u*6)*e,o*e)}],
  twist:['🍸','Twist',(c,u)=>{const s=S(u*BPS*PI*1.5),d=.5+.5*S(u*1.8);c.body.rotation.y=s*.6;c.hp.rotation.y=-s*.5;c.L(0,-.25*d,.14);c.L(1,.25*d,.14);c.A(0,-.9+.5*s,.35);c.A(1,-.9-.5*s,.35);c.sq.scale.set(1+.05*d,1-.14*d,1+.05*d);c.body.rotation.x=.08}],
  gallina:['🐔','Gallina',(c,u)=>{const b=u*BPS*PI*2,f=Math.abs(S(b)),q=Math.floor(u*BPS)%2,p=Math.max(0,S(b/2));c.A(0,.2,.5+.95*f,.72);c.A(1,.2,.5+.95*f,.72);c.body.rotation.x=.22;c.hp.rotation.x=-.25+.55*p;c.L(q,-.75*f,.05);c.L(1-q,0,.05);c.lift.rotation.y=S(u*1.6)*.7;c.lift.position.y=.09*f}],
  disco:['🕺','Disco',(c,u)=>{const b=u*BPS,q=Math.floor(b/4)%2,k=.5-.5*Math.cos(b*PI),s=q?1:-1,m=c.fix?0:q;c.A(m,lp(-.7,-.1,k),lp(-.5,2.45,k));c.A(1-m,.15,.75);c.body.rotation.z=-s*lp(-.1,.14,k);c.body.rotation.y=s*lp(-.35,.2,k);c.hp.rotation.set(-.12*k,s*.35*k,0);c.L(q,0,.12+.16*k);c.L(1-q,-.3*k,.06)}]};
/* [icona, nom, gest, cara, què surt volant, so] */
const REAC={
  hola:['👋','Hola!',(c,u)=>{const i=c.fix?0:1;c.A(i,-.2,2.45+.4*S(u*13));c.A(1-i,0,.2);c.body.rotation.z=S(u*6.5)*.06;c.lift.position.y=Math.abs(S(u*6.5))*.08},'win','👋','hop'],
  peto:['😘','Petó',(c,u)=>{const t=u%1.3,k=sm((t-.45)*3.5),i=c.fix?0:1;c.A(i,lp(-2.25,-1.45,k),lp(-.45,.55,k));c.A(1-i,.15,.6);c.body.rotation.x=lp(-.06,.16,k);c.hp.rotation.set(lp(.08,-.1,k),0,-.14);c.L(1-i,.5*k,.04)},'win','💋❤️','peto'],
  riure:['😂','Riure',(c,u)=>{const j=S(u*24);c.A(0,-.95+.06*j,-.35,.85);c.A(1,-.95-.06*j,-.35,.85);c.body.rotation.x=lp(-.28,.3,.5+.5*S(u*2.6));c.body.position.y+=.035*j;c.hp.rotation.set(-.15+.05*j,0,.12*S(u*3))},'win','😂🤣','riure'],
  plorar:['😭','Plorar',(c,u)=>{const j=S(u*9);c.A(0,-2.35+.1*j,-.4,.9);c.A(1,-2.35-.1*j,-.4,.9);c.body.rotation.x=.2;c.hp.rotation.set(.28,.12*j,0);c.body.position.y+=.02*j},'sad','😭💧','plor'],
  enfadat:['😡','Enfadat',(c,u)=>{const b=u*3.2,q=Math.floor(b)%2,f=b%1,l=S(cl(f*1.3)*PI);c.L(q,-.95*l,.06);c.L(1-q,0,.06);c.A(0,.25,.75);c.A(1,.25,.75);c.body.rotation.x=.14;c.hp.rotation.set(.12,S(u*11)*.32,0);c.body.position.y+=f>.77?-.05:0},'','💢😡','rumble'],
  ensurt:['😱','Ensurt',(c,u)=>{const j=S(cl(u/.45)*PI),v=S(u*38)*.05;c.lift.position.y=.7*j;c.A(0,-.5,2.6+v);c.A(1,-.5,2.6-v);c.L(0,0,.12+.5*j);c.L(1,0,.12+.5*j);c.body.rotation.z=u>.45?v*.6:0;c.hp.rotation.x=-.18},'','😱❗','boing'],
  pet:['💨','Pet',(c,u)=>{const e=sm(u/.4),h=u>.65&&u<1.5?1:0,v=S(u*60)*.04*h;c.lift.rotation.y=1.15*e;c.body.rotation.x=.55*e+v;c.body.position.z-=.25*e;c.L(0,-.55*e+(h?-.35:0),.05);c.L(1,-.5*e,.05);c.A(0,-.9*e,.3);c.A(1,.5*e,.3);c.hp.rotation.set(-.4*e,-.8*e,0);c.lift.position.y=h*.1;},'win','💨','pet'],
  cul:['🍑','Mou el cul',(c,u,D)=>{const e=sm(u/.35)*sm((D-u)/.35),s=S(u*17);c.lift.rotation.y=PI*.86*e;c.body.rotation.x=.42*e;c.body.rotation.z=s*.2*e;c.body.position.x+=s*.09*e;c.A(0,-.6*e,.35);c.A(1,-.6*e,.35);c.L(0,-.42*e,.14);c.L(1,-.42*e,.14);c.hp.rotation.set(-.3*e,.9*e,0)},'win','🍑','boing']};
const DB=6.5,DR=2.7,MX=.45,MT=.42,MB=.08; /* durada, i quant d'espai de més al voltant de la foto (en parts de la seva mida) */
const live=new Map(),kept=new Map();let st=null,cv=null,raf=0;
const rest=c=>{c.pv.rotation.set(0,0,0);c.lift.rotation.set(0,0,0);c.lift.position.y=0;c.sq.scale.set(1,1,1);c.body.rotation.set(0,0,0);c.body.position.set(0,-c.mid,0);c.hp.rotation.set(0,0,0);c.arms.forEach(a=>a.scale.set(1,1,1));c.L(0,0,.05);c.L(1,0,.05)};
function wrap(c){if(!c.A){c.A=(i,x,o,len)=>{if(c.fix&&i)return;c.arms[i].rotation.set(x,0,(i?1:-1)*o);c.arms[i].scale.set(1,len||1,1)};c.L=(i,x,o)=>c.legs[i].rotation.set(x,0,(i?1:-1)*o)}return c}
function off(id){const o=live.get(id);if(!o)return;live.delete(id);o.slot.classList.remove('viu');st.S.remove(o.m.root)}
function frame(now){raf=0;if(!st)return;const R=st.R,dpr=Math.min(1.5,devicePixelRatio||1);
  for(const [id,o] of live){/* si la tele s'encalla un moment (encara prepara l'illa), el gest no salta endavant */o.u+=Math.min(.05,Math.max(0,now-(o.t||now))/1000);o.t=now;if(o.u>o.dur||!o.slot.isConnected||o.p.edit||!o.p.online&&!o.p.bot)off(id)}
  const g=document.getElementById('slots').getBoundingClientRect(),X=g.left-g.width*.09,Y=Math.max(0,g.top-g.height*.45),W=Math.round(g.width*1.18),H=Math.round(g.bottom-Y+8);
  if(W<20||H<20||!live.size){R.setScissorTest(false);R.clear();cv.hidden=true;[...live.keys()].forEach(off);return}
  if(cv._k!==W+'|'+H){cv._k=W+'|'+H;R.setPixelRatio(dpr);R.setSize(W,H,false);cv.style.width=W+'px';cv.style.height=H+'px'}
  cv.style.left=X+'px';cv.style.top=Y+'px';cv.hidden=false;R.setScissorTest(false);R.clear();R.setScissorTest(true);
  for(const o of live.values()){const f=o.slot.querySelector('.fig');if(!f)continue;const b=f.getBoundingClientRect(),w=b.width,h=b.height,vw=w*(1+2*MX),vh=h*(1+MT+MB),l=b.left-w*MX-X,bt=H-(b.bottom+h*MB-Y),C=st.C;
    /* mateixa càmera que la foto (Mii3D.shot 'full'): el ninot arrenca clavat al mateix lloc */
    const HH=2.94,y=HH*.5-6/290*HH,x=o.m.wide;C.aspect=w/h;C.setViewOffset(w,h,-w*MX,-h*MT,vw,vh);C.position.set(x,y+.35,HH/2/Math.tan(.157));C.lookAt(x,y,0);
    R.setViewport(l,bt,vw,vh);R.setScissor(l,bt,vw,vh);R.clearDepth();
    for(const q of live.values())q.m.root.visible=q===o;
    o.m.anim(now/1000,0);R.render(st.S,C)}
  raf=requestAnimationFrame(frame)}
function puff(slot,txt,side){const f=slot.querySelector('.fig').getBoundingClientRect(),L=[...new Intl.Segmenter().segment(txt)].map(s=>s.segment);
  for(let i=0;i<7;i++){const e=document.createElement('i');e.className='emoF';e.textContent=L[i%L.length];
    e.style.cssText=`left:${f.left+f.width*(side?.12:.2+.6*Math.random())}px;top:${f.top+f.height*(side?.5:.12+.2*Math.random())}px;font-size:${f.height*(.13+.07*Math.random())}px;--dx:${side?-f.width*(.3+.4*Math.random()):f.width*(Math.random()-.5)*.7}px;--dy:${-f.height*(side?.1+.2*Math.random():.3+.25*Math.random())}px;animation-delay:${(side?.6:.15)+i*.17}s`;
    e.addEventListener('animationend',()=>e.remove());document.body.appendChild(e)}}
function play(p,ch,slot,k){const has=(o)=>Object.prototype.hasOwnProperty.call(o,k),r=has(REAC)?REAC[k]:null,d=r||(has(BALLS)?BALLS[k]:null);
  if(!d||!slot||!ch||slot.classList.contains('drop')||!slot.querySelector('.fig')||!slot.offsetWidth)return;
  if(!st){cv=document.createElement('canvas');cv.id='ballCv';document.body.appendChild(cv);st=Mii3D.studio(cv,300,300);st.R.autoClear=false}
  off(p.id);const key=Mii3D.key(ch);let q=kept.get(p.id);if(!q||q.key!==key)kept.set(p.id,q={key,m:Mii3D.make(ch)});
  const o={m:q.m,p,slot,dur:r?DR:DB,u:0};q.m.root.scale.setScalar(1);q.m.spr.material.map=r?r[3]:'win';
  /* entra i surt suau de la postura de repòs */
  q.m.spr.ball=c=>{wrap(c);rest(c);c.A(0,0,.2);c.A(1,0,.2);const T=[...c.arms,...c.legs,c.body,c.hp],Q=T.map(x=>x.quaternion.clone()),e=Math.min(sm(o.u/.2),sm((o.dur-o.u)/.25));d[2](c,o.u,o.dur);if(e<1){T.forEach((x,i)=>x.quaternion.slerpQuaternions(Q[i],x.quaternion.clone(),e));c.lift.position.y*=e;c.lift.rotation.y=Math.atan2(S(c.lift.rotation.y),Math.cos(c.lift.rotation.y))*e}};
  slot.classList.remove('hop');slot.classList.add('viu');st.S.add(q.m.root);live.set(p.id,o);
  if(window.Sfx)Sfx.play(r?r[5]:'hop');if(r)puff(slot,r[4],k==='pet');
  if(!raf)raf=requestAnimationFrame(frame)}
/* comença la partida: fora el llenç, que no gasti */
function stop(){[...live.keys()].forEach(off);kept.clear();document.querySelectorAll('.emoF').forEach(e=>e.remove());if(!st)return;cancelAnimationFrame(raf);raf=0;st.R.dispose();st.R.forceContextLoss();cv.remove();st=cv=null}
window.Ball={BALLS,REAC,play,stop};
})();
