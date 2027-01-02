/* SambaParty · gestos propis de cada skin
   Gestos[skin] = {glide, moves, ogre, hop, dice, win, sad, idle, act}. mii3d.js el crida a cada fotograma DESPRÉS de la postura de sempre:
     hop(c,k,n)   salt de casella a casella (k 0..1, n = quants en porta) · glide = llisca arran de terra en lloc de saltar (alçada de l'arc, o funció de la casella)
     dice(c,u,hit) esperant el dau i picant-lo · win/sad(c,u) celebrar i perdre (u = segons que fa) · idle(c,t,mv) quiet o caminant
     act[kind](c,w,h,q) cops: w agafar embranzida, h cop clavat, q costat (0/1)
     ogre = [[cop, costat, alçada, salt, gros, cap enrere, distància, quant més lluny s'hi planta]…] · moves = quin cop fa servir quan el joc li demana 'punch', 'kick' o 'big'
   c porta les ajudes: A braç, L cama, bow inclinar-se des del maluc, E colze, H canell, tool espasa o ceptre, spin girar, prop peça que només surt al gest,
   hold peça agafada amb la mà, pets animals (fx: on els porta el gest), board si és al tauler. stay = pica el dau de lluny, sense saltar. */
(function(){
const T=()=>window.THREE,K=Fig.kit,{loft,tube,Part,ball,ring,block,tone,gmat}=K,PI=Math.PI,TAU=PI*2,sin=Math.sin,cos=Math.cos;
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),sm=x=>{x=cl(x);return x*x*(3-2*x)},lp=(a,b,k)=>a+(b-a)*k;
/* fotogrames clau: [[segon, valor]…] */
const kf=(u,L)=>{if(u<=L[0][0])return L[0][1];for(let i=1;i<L.length;i++)if(u<L[i][0])return lp(L[i-1][1],L[i][1],sm((u-L[i-1][0])/(L[i][0]-L[i-1][0])));return L[L.length-1][1]};
/* un cop: de la guàrdia (a) a l'embranzida (b) i d'allà al cop (c) */
const hit=(w,h,a,b,c)=>lp(lp(a,b,w),c,h);
const GO='#e8b53c';

/* ---------- peces que només surten durant el gest ---------- */
const P3={
  catifa:c=>{const g=Part();g.add(block(.98,1.4,.03,.01),GO,[0,.018,.2],{r:[-PI/2,0,0]});g.add(block(.88,1.3,.03,.01),c.col,[0,.026,.2],{r:[-PI/2,0,0]});g.add(block(.7,1.1,.03,.01),tone(c.col,-.35),[0,.033,.2],{r:[-PI/2,0,0]});
    /* arc al capdamunt de la catifa */g.add(block(.42,.6,.03,.01),'#f3e6c8',[0,.04,.22],{r:[-PI/2,0,0]});g.add(ball(20,8),'#f3e6c8',[0,.04,.52],{s:[.21,.016,.17]});
    for(let k=0;k<14;k++)for(const z of[-.54,.94])g.add(tube([[-.45+k*.069,.015,z,.012],[-.45+k*.069,.012,z+(z<0?-.07:.07),.009]],{seg:5,sub:2}),'#fff3df');return g.mesh()},
  lotus:c=>{const g=Part();for(let r=0;r<2;r++)for(let k=0;k<10;k++){const a=(k+r*.5)/10*TAU,x=sin(a),z=cos(a),R=r?.34:.5,h=r?.17:.1;g.add(tube([[x*R*.4,.03,z*R*.4,.05],[x*R*.8,h*.45,z*R*.8,.12],[x*R*1.05,h,z*R*1.05,.075],[x*R*1.12,h+.06,z*R*1.12,.006]],{seg:10,flat:.45}),r?'#ffd9e8':'#f58fb8')}g.add(ball(18,10),'#ffe08a',[0,.05,0],{s:[.24,.05,.24]});return g.mesh()},
  aura:()=>{const g=Part();g.add(ring(.62,.022,48),'#ffd23a',[0,0,0],{flat:1});for(let k=0;k<16;k++){const a=k/16*TAU;g.add(tube([[sin(a)*.68,cos(a)*.68,0,.022],[sin(a)*(k%2?.76:.84),cos(a)*(k%2?.76:.84),0,.003]],{seg:6,sub:2}),'#ffb52e',[0,0,0],{flat:1})}return g.mesh()},
  /* cames creuades del monjo */
  creuades:c=>{const g=Part(),O='#f08c1e';for(const s of[-1,1])g.add(tube([[s*.1,0,0,.13],[s*.36,-.03,.12,.13],[s*.3,-.06,.3,.11],[s*-.02,-.07,.36+s*.03,.085]],{seg:14}),O).add(ball(12,10),c.skin,[s*-.12,-.07,.37+s*.03],{s:[.12,.055,.07]});return g.mesh()},
  bola:()=>{const g=Part();g.add(ball(24,18),'#ffe27a',[0,0,0],{s:.2,flat:1});for(let k=0;k<3;k++)g.add(ring(.27,.018,32),'#fff6c8',[0,0,0],{r:[k*1.05,k*.9,0],flat:1});return g.mesh()},
  moneda:()=>{const m=Part().add(loft([[-.014,.06,.06],[-.012,.075,.075],[.012,.075,.075],[.014,.06,.06]],{seg:18,sub:2}),'#ffcf45').mesh();m.material=gmat();return m},
  cor:()=>{const s=new (T().Shape)(),r=.09;s.moveTo(0,-r);s.bezierCurveTo(-r*1.8,r*.1,-r*1.1,r*1.3,0,r*.45);s.bezierCurveTo(r*1.1,r*1.3,r*1.8,r*.1,0,-r);return Part().add(new (T().ExtrudeGeometry)(s,{depth:.03,bevelEnabled:true,bevelThickness:.012,bevelSize:.012,bevelSegments:1,curveSegments:8}),'#ff4f8b',[0,0,0],{flat:1}).mesh()},
  sonall:c=>{const g=Part();g.add(tube([[0,.02,0,.02],[0,-.2,0,.02]],{seg:8,sub:2}),'#fffaf0');g.add(ring(.045,.016,16),c.col,[0,.05,0]);g.add(ball(18,14),(x,y)=>Math.abs(y)<.25?'#ffffff':c.col,[0,-.28,0],{s:.1});return g.mesh()},
  llum:()=>{const g=Part();for(let k=0;k<4;k++){const a=k/4*TAU;g.add(tube([[0,0,0,.035],[sin(a)*.12,cos(a)*.12,0,.018],[sin(a)*.3,cos(a)*.3,0,.002]],{seg:6,sub:3}),'#ffffff',[0,0,0],{flat:1})}return g.mesh()},
  /* pilota de pentàgons foscos */
  pilota:()=>{const V=[],f=(1+Math.sqrt(5))/2,l=Math.hypot(1,f);for(const a of[-1,1])for(const b of[-f,f])V.push([0,a/l,b/l],[a/l,b/l,0],[b/l,0,a/l]);return Part().add(ball(44,30),(x,y,z)=>V.some(v=>v[0]*x+v[1]*y+v[2]*z>.925)?'#1d2230':'#ffffff',[0,0,0],{s:.2}).mesh()},
  forca:()=>{const g=Part(),M='#aeb8c6';g.add(tube([[0,-.62,0,.03],[0,.66,0,.027]],{seg:8,sub:2}),'#9a6434');g.add(tube([[0,.6,0,.036],[0,.72,0,.036]],{seg:8,sub:2}),M);g.add(tube([[-.17,.74,0,.024],[.17,.74,0,.024]],{seg:8,sub:2}),M);for(let k=0;k<4;k++){const x=-.165+k*.11;g.add(tube([[x,.74,0,.022],[x,.9,.025,.02],[x,1.12,0,.004]],{seg:7}),M)}return g.mesh()},
  /* bastó del ball de bastons, amb cintes del color del jugador */
  basto:c=>{const g=Part();g.add(loft([[-.14,.02,.02],[-.13,.042,.042],[.62,.042,.042],[.64,.02,.02]],{seg:12,sub:2}),'#d9a45f');for(const y of[.1,.5])g.add(loft([[y,.045,.045],[y+.005,.05,.05],[y+.065,.05,.05],[y+.07,.045,.045]],{seg:12,sub:2}),y<.3?'#c8252f':c.col);return g.mesh()},
  /* calçot gegant, agafat per les fulles: la punta és la part blanca, una mica socarrimada */
  calcot:()=>{const g=Part();g.add(tube([[0,.35,0,.1],[0,.9,.02,.12],[0,1.5,0,.13],[0,1.85,0,.19],[0,2.05,0,.15],[0,2.12,0,.03]],{seg:18,sub:6}),(x,y)=>y<.95?'#5d9a35':y<1.2?'#b9d67c':sin(x*40+y*23)+sin(y*31)>1.25?'#3a2f2a':'#fbf7e8');for(let k=0;k<5;k++){const a=k/5*TAU,x=sin(a),z=cos(a);g.add(tube([[x*.03,.5,z*.03,.07],[x*.07,.05,z*.07,.06],[x*.2,-.35,z*.2,.05],[x*.34,-.55,z*.34,.005]],{seg:8,flat:.5}),k%2?'#3f7d2a':'#6aa83e')}for(let k=0;k<6;k++){const a=k/6*TAU;g.add(tube([[sin(a)*.05,2.08,cos(a)*.05,.012],[sin(a)*.1,2.25,cos(a)*.1,.003]],{seg:5,sub:3}),'#cdb98a')}return g.mesh()},
  /* tetera daurada: agafada per la nansa (l'origen), amb el broc cap endavant */
  tetera:c=>{const g=Part(),D='#c9922a',z=.25;g.add(loft([[-.2,.09,.09],[-.185,.1,.1],[-.16,.075,.075],[-.1,.15,.15],[0,.18,.18],[.08,.14,.14],[.15,.085,.085],[.18,.1,.1],[.19,.08,.08]],{seg:28,sub:4}),GO,[0,0,z]);g.add(ring(.178,.014,32),c.col,[0,0,z],{r:[PI/2,0,0]});
    g.add(loft([[.185,.095,.095],[.21,.085,.085],[.28,.03,.03],[.3,.012,.012]],{seg:22,sub:4}),D,[0,0,z]);g.add(ball(12,10),c.col,[0,.32,z],{s:.032});
    g.add(tube([[0,-.05,z+.13,.055],[0,-.02,z+.23,.045],[0,.1,z+.29,.03],[0,.17,z+.37,.022]],{seg:12}),GO);g.add(tube([[0,.15,z-.09,.02],[0,.19,.05,.022],[0,.11,-.03,.024],[0,-.03,-.01,.024],[0,-.08,z-.15,.018]],{seg:9}),D);const m=g.mesh();m.material=gmat();return m},
  raig:()=>{const g=Part();g.add(tube([[0,0,0,.022],[.006,.3,0,.034],[-.006,.65,0,.04],[0,.94,0,.05],[0,1,0,.008]],{seg:9,sub:5}),(x,y)=>x>.012?'#f0b052':'#c8741c',[0,0,0],{flat:1});return g.mesh()},
  /* bastó d'esquí, amb la punta amunt */
  pal:c=>Part().add(tube([[0,-.16,0,.022],[0,1,0,.02],[0,1.16,0,.004]],{seg:8,sub:2}),'#dfe6ee').add(tube([[0,-.14,0,.034],[0,.06,0,.034]],{seg:8,sub:2}),'#22262e').add(ring(.085,.02,20),c.col,[0,.98,0],{r:[PI/2,0,0]}).mesh(),
  /* estela del tall de l'espasa */
  estela:()=>Part().add(tube(Array.from({length:17},(_,k)=>{const q=k/16,a=q*2.3-1.15;return[sin(a)*1.25,0,cos(a)*1.25,.004+.15*Math.pow(sin(q*PI),.8)*(.35+.65*q)]}),{seg:8,flat:.25}),(x,y,z)=>z>.9?'#ffffff':'#bfe3ff',[0,0,0],{flat:1}).mesh(),
  /* companys de sardana: un home i una dona petits, amb barretina o mocador */
  balla:(c,s)=>{const o=s<0?{skin:'#f0c39c',top:'#fbf8f1',bottom:'#26262e',shoe:'#efe3c4',belt:'#c8252f',hair:'#5a3a22',style:'curt'}:{skin:'#eebb92',fem:1,top:'#fbf8f1',bottom:'#c8252f',dress:1,shoe:'#efe3c4',hair:'#3d2618',style:'llarg',scarf:'#ffd23a'};
    const p=Persona.person(o);p.g.scale.setScalar(.36);p.g.userData.p=p;return p.g}
};
/* pluja de peces: n còpies que surten disparades i cauen, en bucle */
function rain(c,name,n,u,o){for(let i=0;i<n;i++){const D=o.dur||1.5,v=u-i*(o.gap||.12);if(v<0)continue;const k=v%D/D,a=i*2.4,m=c.prop(name,i);const R=(o.r||.7)*(.6+.4*sin(i*7.3));
  if(o.up)m.position.set(sin(a)*R+sin(v*3+i)*.06,o.y+k*o.up,cos(a)*R*.6+.2);else m.position.set(sin(a)*R*k,o.y+2.6*k-3.9*k*k,cos(a)*R*k+.1);
  m.rotation.set(o.up?0:v*7+i,o.up?sin(v*4+i)*.5:v*5,0);m.scale.setScalar(sin(Math.min(1,k*5)*PI/2)*(k>.8?(1-k)*5:1))}}

/* ---------- les skins ---------- */
const G={};

/* ESQUIADOR: baixa lliscant, ajupit, fent essses i clavant els bastons */
{const esq=(c,ph,e,n)=>{const l=sin(ph)*e,p=.5+.5*cos(ph*2);
   c.L(0,.0,.05);c.L(1,.0,.05);c.bow(.72*e,-.07*e,-.06*e);c.body.rotation.z=-l*.3;c.body.position.x=l*.1;
   for(let i=0;i<2;i++)c.A(i,lp(.7,-1.45,p)*e-.25*(1-e),.32+.12*e,.92);
   c.lift.rotation.y=l*.45;c.head(-.6*e,-l*.3,l*.18)};
 /* cop d'esquí: recull la cama i planta l'esquí dret, amb la sola per davant */
 const pla=(c,i,w,h,x)=>{c.bow(hit(w,h,0,.16,-.3));c.L(i,hit(w,h,0,-.75,x),.04,1+.12*h);c.L(1-i,hit(w,h,0,.12,.22),.05);for(let a=0;a<2;a++)c.A(a,hit(w,h,-.3,-.7,a===i?.7:-.9),hit(w,h,.35,.6,1.2));c.head(hit(w,h,0,-.05,.15),0,0)};
 G.esquiador={glide:n=>n%3?.3:10,snow:1,
   /* llisca i, cada tres caselles, salt amb gir sencer i esquís creuats */
   hop(c,k,n){if(n%3){esq(c,(n+k)*PI,1);return}const q=cl((k-.1)/.8),j=sin(q*PI);c.spin(sm(q)*TAU);c.bow(.3+.25*j);c.L(0,-.55*j,.05);c.L(1,-.55*j,.05);c.legs.forEach((l,i)=>l.rotation.y=(i?-1:1)*.35*j);for(let i=0;i<2;i++)c.A(i,lp(-.4,.5,j),.35+1.1*j,.92);c.head(-.35,0,0)},
   idle(c,t,mv){const e=c.ease('e',mv);if(e>.02)esq(c,t*5,e);else{for(let i=0;i<2;i++)c.A(i,-.25,.3+sin(t*1.7+i)*.03)}},
   dice(c,u,h){if(h){/* salta i el punxa amb el bastó */const k=kf(u,[[0,0],[.2,.1],[.42,1],[.6,1],[.9,0]]);c.A(1,lp(-.5,-2.2,k),lp(.3,.3,k),1+.15*k);c.hold('pal',1,lp(1.1,.02,k),0,.2*k).scale.set(1.9,1+.1*k,1.9);c.A(0,lp(-.3,.5,k),.35+.5*k);c.L(0,-.35*k,.05);c.L(1,-.35*k,.05);c.head(-.25*k,0,-.14*k);return}
     c.bow(.22+.05*sin(u*5),-.02+.02*sin(u*5));for(let i=0;i<2;i++)c.A(i,-.5+.2*sin(u*5),.35);c.head(-.3,0,0)},
   /* celebra fent godille: salts curts amb els esquís d'una banda a l'altra i els bastons enlaire */
   win(c,u){const b=u/.34,q=Math.floor(b),f=b-q,s=q%2?1:-1,y=lp(-s,s,sm(f*1.4));c.lift.rotation.y=y*.5;c.y+=sin(cl(f*1.4)*PI)*.13;c.bow(.1,-.03);c.body.rotation.z=-y*.12;for(let i=0;i<2;i++)c.A(i,-.3,2.35+.25*sin(u*9+i))},
   act:{esq0(c,w,h){pla(c,0,w,h,-1.3)},esq1(c,w,h){pla(c,1,w,h,-1.3)},esqalt(c,w,h){pla(c,1,w,h,-1.75)},
     /* salt mortal enrere i, en sortir-ne, els dos esquís plantats a la cara */
     mortal(c,w,h){const q=sm(cl(h/.85)),t=sm(cl((h-.45)/.5)),g=sin(q*PI);c.flip(-q*(TAU+.75));c.bow(.35*w*(1-h));for(let i=0;i<2;i++){c.L(i,-.35*w*(1-h)-1.0*g*(1-t)-.85*t,.05,1+.12*t);c.A(i,lp(.7*w,-.5,h),.4+1.3*h)}c.head(-.2*w*(1-h)+.3*t,0,0)}},
   ogre:[['esq1',1,11,10,0,0,1.4,2],['esq0',0,11,10,0,0,1.4,2],['esqalt',1,13,14,0,1,2.6,2],['mortal',1,21,19,1,1,2.6]]}}

/* FUTBOLISTA: la pilota sempre al peu. Corre conduint-la i, cada tres caselles, tombarella amb la pilota per damunt */
{const pil=(c,x,y,z,r)=>{const m=c.prop('pilota',0);m.position.set(x,y,z);m.rotation.set(r||0,0,0);return m};
 G.futbol={calm:1,stay:1,glide:n=>n%3?1.6:9,
   idle(c,t,mv){if(c.board())pil(c,.16,.2,.42+.1*mv,mv>.1?t*9:0)},
   hop(c,k,n){if(n%3){const w=sin((n+k)*TAU);for(let i=0;i<2;i++){const s=i?1:-1;c.L(i,s*w*.95,.04);c.A(i,-s*w*.9,.3)}c.bow(.14);c.head(-.1,0,0);c.y+=.04*Math.abs(w);pil(c,.06,.2+.05*Math.abs(w),.5+.16*Math.abs(w),(n+k)*9)}
     else{const q=cl((k-.14)/.72),j=sin(q*PI);c.flip(sm(q)*TAU);c.L(0,-1.1*j,.1);c.L(1,-1.1*j,.1);for(let i=0;i<2;i++)c.A(i,-1.1*j,.4+.5*j);c.head(.3*j,0,0);
       /* la pilota li passa per damunt, de darrere a davant */pil(c,.06,.2+2.9*j,lp(-.45,.5,q),q*14)}},
   dice(c,u,h){if(h){/* xut amunt: toca el dau a .44 s, i la pilota torna a baixar */
       const e=kf(u,[[0,0],[.16,1],[.3,0]]),x=kf(u,[[.14,0],[.3,1],[.5,1],[.8,0]]);c.bow(.16*e-.3*x);c.L(1,.9*e*(1-x)-1.9*x,.04,1+.12*x);c.L(0,.1*x,.05);c.A(0,-.5*x,.3+1.1*x);c.A(1,.7*x,.3+.8*x);c.head(-.35*x,0,0);
       const y=u<.26?.2:u<.44?lp(.2,c.dau(.54),(u-.26)/.18):Math.max(.2,c.dau(.54)-9.5*(u-.44)**2-2*(u-.44));pil(c,.1*(1-x),y,u<.26?.42:u<.44?lp(.5,.3,(u-.26)/.18):.3+(u-.44)*1.1,u*16);return}
     /* mentre espera, tocs amb el genoll */
     const b=u*1.7,q=Math.floor(b)%2,f=b%1,k=Math.max(0,cos(f*TAU));c.L(q,-1.25*k*(f<.5?1:0)-1.25*k*(f>=.5?0:0),.06);if(f>=.5)c.L(1-q,-1.25*k,.06);for(let i=0;i<2;i++)c.A(i,-.2,.75+.1*sin(u*5));c.bow(-.05);c.head(.16-.1*sin(f*PI),0,0);const s=q?1:-1;pil(c,lp(s,-s,f)*.13,.68+.38*4*f*(1-f),.5,u*5)},
   /* celebra fent tocs de cap amb els braços oberts */
   win(c,u){const f=u*1.5%1,y=4*f*(1-f),k=Math.max(0,cos(f*TAU));for(let i=0;i<2;i++)c.A(i,-.15,1.45+.18*sin(u*6+i));c.L(0,-.12*k,.14);c.L(1,-.12*k,.14);c.y+=.1*k;c.head(-.22+.14*k,0,.06*sin(u*3));pil(c,0,c.top+.24+.75*y,.12,u*5)},
   sad(c,u){const k=sm(u/.4);c.A(0,.05,.08);c.A(1,.05,.08);c.bow(.16*k);c.head(.34*k,.06*sin(u*2),0);if(c.board())pil(c,.3,.2,.5)},
   act:{/* xut ras a la panxa */
     xut(c,w,h){xut(c,w,h,2.25,2.2)},xutalt(c,w,h){xut(c,w,h,3.3,2.15)},
     /* xilena: d'esquena a l'aire, amb la cama ben amunt */
     xilena(c,w,h){c.flip(-2.15*h);c.bow(.25*w*(1-h));c.L(1,hit(w,h,.3,.8,-1.5),.05,1+.2*h);c.L(0,hit(w,h,-.3,-.7,.5),.08);c.A(0,.3*h,.5+1.0*h);c.A(1,.3*h,.5+1.0*h);c.head(.3*h,0,0);
       pil(c,0,h?lp(2.1,1.5/c.spr.k,h):lp(.2,2.1,w),h?lp(.6,1.75/c.spr.k,h):.5,(w+h)*7)}},
   ogre:[['xut',1,10,0,0,0,1.2,7],['xut',1,11,0,0,0,1.2,7],['xutalt',1,13,0,0,1,1.2,7],['xilena',1,21,12,1,1,-4]]};
 function xut(c,w,h,y,z){c.bow(hit(w,h,0,.18,-.26));c.L(1,hit(w,h,.2,1.15,-1.65),.04,1+.15*h);c.L(0,hit(w,h,-.15,-.3,.15),.06);c.A(0,hit(w,h,-.2,-.6,-.5),hit(w,h,.4,1.0,1.4));c.A(1,hit(w,h,.1,.2,.8),hit(w,h,.4,.7,1.0));c.head(-.1,0,0);pil(c,.06,lp(.2,y/c.spr.k,h),lp(.45,z/c.spr.k,h),h*12)}}

/* GRANGER: la forca a la mà i els animals en fila al darrere; la gallina li pica el dau i, contra l'ogre, acaba muntat a la vaca */
{const forca=(c,x,z)=>c.hold('forca',1,x||0,0,z||0);
 G.granger={stay:1,dret:1/* muntat a la vaca, torna sense tombarella */,
   idle(c,t,mv){if(!c.board())return;c.A(1,-.5,.38,.95);forca(c,.04*sin(t*13)*mv)},
   hop(c,k,n){const j=sin(cl(k*1.1)*PI);c.A(1,-.5-1.0*j,.4);c.A(0,-.3*j,.3+1.5*j);c.L(0,-.75*j,.1);c.L(1,.55*j,.1);c.head(-.1*j,0,0);forca(c,.25*j)},
   dice(c,u,h){const H=c.pets[3];if(h){/* l'assenyala i la gallina s'hi enfila: pica a .44 s i baixa planant */
       const k=kf(u,[[0,0],[.18,1],[.6,1],[.9,0]]);c.A(0,-2.75*k,.2);c.A(1,-.5,.38,.95);c.head(-.35*k,0,0);forca(c);
       if(H){const q=u<.44?sm(u/.44):1-sm((u-.5)/.4);H.fx={x:lp(-.5,-.1,q),y:3.45*q,z:lp(.5,.5,q),ry:lp(.2,.1,q),rx:u>.36&&u<.56?-.75+.9*sin(cl((u-.36)/.12)*PI):-.55*q,s:1+.35*q}}return}
     c.A(1,-.5,.38,.95);c.A(0,-1.5+.2*sin(u*6),.25);c.head(.05,-.25,0);forca(c);if(H)H.dy=.16*Math.abs(sin(u*7))},
   win(c,u){c.A(1,-2.85+.12*sin(u*9),.3);c.A(0,-.1,2.5+.2*sin(u*9));c.head(-.12,0,.05*sin(u*6));forca(c,.1*sin(u*9));c.pets.forEach((p,i)=>p.dy=.22*Math.abs(sin(u*7+i*.8)))},
   act:{/* punxada de forca a dues mans */
     forca(c,w,h,q){const s=q?1:-1;c.bow(hit(w,h,.05,-.12,.3));c.L(0,hit(w,h,-.2,-.1,-.75),.08);c.L(1,hit(w,h,.25,.3,.65),.1);c.A(1,hit(w,h,-1.0,.15,-1.5),-.05,1+.15*h);c.A(0,hit(w,h,-1.3,-.95,-1.6),-.5,1+.1*h);c.head(-.12,0,0);c.hold('forca',1,lp(lp(1.35,1.5,w),1.2,h),-.12,0,lp(0,.25,h))},
     forcalt(c,w,h){c.bow(hit(w,h,.05,.22,-.16));c.L(0,hit(w,h,-.2,-.3,-.6),.08);c.L(1,hit(w,h,.25,.3,.5),.1);c.A(1,hit(w,h,-1.0,-.1,-2.1),-.05,1+.15*h);c.A(0,hit(w,h,-1.3,-.8,-2.2),-.45,1+.1*h);c.head(-.25*h,0,0);c.hold('forca',1,hit(w,h,1.3,1.75,.72),-.1,0,lp(0,.25,h))},
     /* muntat a la vaca, que envesteix amb les banyes */
     vaca(c,w,h){const V=c.pets[1];c.bow(hit(w,h,0,-.25,.25));c.y+=.72;c.L(0,-.35,.95);c.L(1,-.35,.95);c.A(0,-1.2,.1);c.A(1,hit(w,h,-1.5,-2.6,-2.0),.3);c.head(-.15,0,0);c.hold('forca',1,hit(w,h,.3,0,1.0),0,0);if(V)V.fx={x:0,y:.06*w*(1-h),z:.02,rx:hit(w,h,0,-.3,.22),s:2.05}}},
   ogre:[['forca',1,11,0,0,0,1.4,4.5],['forca',0,11,0,0,0,1.4,4.5],['forcalt',1,13,1,0,1,1.4,4],['vaca',1,20,11,1,1,-1.5]]}}

/* AMB ESTIL: una diva de passarel·la. Mà a la cintura, canell trencat, piruetes i petons */
{const cintura=(c,i,j)=>{c.A(i,.12,.95);c.E(i,-.15,-2.1);c.H(i,0,-.5)},
   canell=(c,i,t,o=0)=>{c.A(i,-.4,1.12+o+sin(t*2.1)*.08);c.E(i,-.3,1.3+sin(t*2.6)*.12);c.H(i,.1,1.75+sin(t*5.2)*.35)},
   ballet=(c,k)=>{for(let i=0;i<2;i++){c.A(i,-.25,lp(1.1,2.45,k));c.E(i,-.2,lp(.35,.85,k));c.H(i,0,lp(-.7,.5,k))}};
 const POSA=[
   (c,u)=>{cintura(c,0);canell(c,1,u*2,.25);c.body.rotation.z=.12;c.head(-.05,-.35,-.16)},
   (c,u)=>{/* emmarca la cara */for(let i=0;i<2;i++){c.A(i,-.7,1.75);c.E(i,-.5,1.55);c.H(i,0,-.9)}c.body.rotation.z=-.1;c.head(-.12,.3,.18)},
   (c,u)=>{/* mà al clatell i maluc enfora */c.A(0,.15,2.35);c.E(0,.2,2.0);cintura(c,1);c.body.rotation.z=-.16;c.head(-.1,.4,.12)},
   (c,u,f)=>{/* un petó volador */cintura(c,0);const k=sm((f-.3)*2.5);c.A(1,lp(-1.5,-1.45,k),lp(.1,.5,k));c.E(1,lp(-1.75,-.25,k),0);c.H(1,lp(.2,-.6,k),0);c.body.rotation.z=.08;c.head(lp(.08,-.1,k),0,-.12)}];
 G.estilos={
   idle(c,t,mv){const e=c.ease('e',mv),q=Math.floor(t/3.4)%2;cintura(c,q);canell(c,1-q,t);
     if(e>.05){const w=sin(t*9);for(let i=0;i<2;i++){const s=i?1:-1;c.A(i,-s*w*.45*e,1.0);c.E(i,-.3,1.2+.25*sin(t*9+i));c.H(i,0,1.6+.4*sin(t*9+i*2))}c.body.rotation.z=w*.1*e;c.body.rotation.y=w*.28*e}
     else{c.body.rotation.z=(q?-1:1)*.06+sin(t*2.2)*.025;c.L(q,0,.0);c.L(1-q,-.22,.14);c.head(-.04,sin(t*1.6)*.2,(q?1:-1)*.1+sin(t*2.2)*.04)}},
   /* una casella, salt de ballet; la següent, pirueta de puntetes */
   hop(c,k,n){const j=sin(cl(k*1.1)*PI);if(n%2){c.spin(sm(cl((k-.12)/.75))*TAU);ballet(c,j);c.L(0,0,0);c.L(1,-.5*j,.1,1-.25*j);c.head(-.12*j,0,0)}
     else{const s=n%4?1:-1;c.L(0,s*1.2*j,.08);c.L(1,-s*1.2*j,.08);ballet(c,.15*j);c.bow(.12*j);c.L(0,s*1.2*j,.08);c.L(1,-s*1.2*j,.08);c.head(-.3*j,0,s*.16*j)}},
   dice(c,u,h){if(h){const k=cl(u/.45);c.spin(sm(k)*TAU);c.A(1,-.2,2.75);c.E(1,0,.1);c.H(1,0,1.2);cintura(c,0);c.L(1,-.7*sin(k*PI),.1);return}
     /* s'impacienta: ditet que diu que no, cop de maluc i cop de cabell */
     cintura(c,0);const f=u%2.6;if(f<1.7){c.A(1,-.5,1.15);c.E(1,-.4,1.75);c.H(1,0,sin(u*11)*.75)}else{const k=sin((f-1.7)/.9*PI);c.A(1,-.3,lp(.9,2.2,k));c.E(1,-.2,1.7);c.H(1,0,lp(.8,-.8,k));c.head(-.25*k,.5*k,-.2*k)}
     c.body.rotation.z=.1*sin(u*5.5);c.L(1,-.2,.15);if(f<1.7)c.head(0,sin(u*5.5)*.18,-.12)},
   win(c,u){const B=.62,q=Math.floor(u/B),f=u/B-q,i=q%5;c.y+=.05*sin(cl(f*2.5)*PI);
     if(i===4){c.spin(sm(f)*TAU);ballet(c,1);c.L(1,-.5,.1,.8)}else{POSA[i](c,u,f);c.L(i%2,-.28,.16)}rain(c,'cor',5,u,{y:1.1,up:1.1,r:.85,gap:.35,dur:1.75})},
   /* perd: es desmaia amb el dors de la mà al front */
   sad(c,u){const k=sm(u/.5);c.A(1,-.75*k,1.75*k);c.E(1,-.7*k,1.7*k);c.H(1,0,.6*k);c.A(0,.2,.7);c.E(0,0,.3);c.H(0,0,1);c.bow(-.2*k+.03*sin(u*3));c.head(-.32*k,-.3*k,.2*k)},
   act:{bufa(c,w,h,q){const s=q?1:-1;cintura(c,1-q);c.A(q,-1.35,hit(w,h,.4,1.35,-.75));c.E(q,hit(w,h,-.8,-.4,-.1),0);c.H(q,hit(w,h,-.4,-1.0,.5),0);c.body.rotation.y=s*hit(w,h,0,.75,-.85);c.L(q,-.25,.1);c.L(1-q,.2,.1);c.head(-.12,-s*.3*h,s*.18)},
     maluc(c,w,h,q){const s=q?1:-1;c.spin(-s*PI/2*sm(Math.max(w,h)));for(let i=0;i<2;i++){c.A(i,-.3,1.7);c.E(i,0,1.3);c.H(i,0,1.1)}c.body.rotation.z=s*hit(w,h,0,.28,-.4);c.body.position.x=s*hit(w,h,0,-.12,.22);c.L(0,0,.1);c.L(1,0,.1);c.head(-.1,s*.7,0)},
     estrella(c,w,h,q){const s=q?1:-1;ballet(c,h);c.L(q,hit(w,h,.3,1.0,-1.85),0,1+.35*h);c.L(1-q,hit(w,h,-.3,-.3,.45));c.body.rotation.x=hit(w,h,0,.3,-.45);c.spin((1-w)*(1-h)*0-w*(1-h)*.5);c.head(-.2*h,0,s*.2);if(h>.3)rain(c,'cor',5,1.2,{y:1,up:.8,r:.9,gap:.1})}},
   moves:{punch:'bufa',kick:'maluc',big:'estrella'},
   ogre:[['bufa',1,12,0],['bufa',0,12,0],['bufa',1,13,1,0,0],['maluc',1,9,0,0,0,5],['estrella',1,21,12,1,1]]}}

/* CAVALLER: tot amb l'espasa */
{const estela=(c,h,rx,rz,y,s)=>{c.W.tool.scale.setScalar(1+.45*h);if(h<.15)return;const m=c.prop('estela',0);m.position.set(0,y,.15);m.rotation.set(rx,0,rz);m.scale.set(s*(.75+.35*h),1,.75+.35*h)};
 const guard=c=>{c.A(0,-1.05,-.25,.85);c.L(0,-.25,.1);c.L(1,.3,.12)};
 G.cavaller={
   hop(c,k){const j=sin(cl(k*1.1)*PI);c.A(1,-2.2*j,.35,1);c.tool(lp(1.15,.2,j)-c.arms[1].rotation.x);c.A(0,-1.0*j,.1,.9)},
   /* saluda amb la fulla davant la cara; en picar el dau, estocada amunt */
   dice(c,u,h){if(h){const k=sin(cl(u/.5)*PI);c.A(1,lp(-1.5,-3.0,k),lp(-.35,.1,k),lp(.8,1.05,k));c.tool(-c.arms[1].rotation.x);c.A(0,-.9,.2,.9);return}
     const b=.03*sin(u*3);c.A(1,-1.5+b,-.42,.78);c.tool(-c.arms[1].rotation.x);c.A(0,-.35,.3);c.head(-.12,0,0)},
   /* gira l'espasa, l'alça al cel, i s'agenolla amb la fulla clavada a terra */
   win(c,u){const f=u<3.6?u:(u-3.6)%3.6,kn=kf(f,[[1.6,0],[2,1],[3.3,1],[3.6,0]]);
     c.y+=.07*Math.abs(sin(f*7))*(1-kn)*(f>.45?1:0);const up=kf(f,[[0,0],[.45,1]])*(1-kn);c.A(1,lp(lp(-.6,-.85,kn),-.3,up),lp(lp(.3,-.42,kn),2.5+.12*sin(f*14),up));c.tool(lp(lp(1.4,PI+.85,kn),PI-.12-kf(f,[[0,TAU],[.6,0]])*(f<.6?1:0),up));
     c.A(0,lp(-1.0,-.9,kn),lp(-.2,-.35,kn),.9);c.L(0,-1.15*kn,.08,1-.25*kn);c.L(1,1.05*kn,.08,1-.1*kn);c.bow(.14*kn,-.2*kn);c.head(lp(-.2,.3,kn),0,0);
     if(f>.45&&f<1.7){const g=c.prop('llum',0,c.W.tool);g.position.set(0,.7,.02);g.rotation.z=f*3;g.scale.setScalar(.5+.5*sin((f-.45)*9)**2)}},
   sad(c,u){/* recolzat a l'espasa */c.A(1,-.75,-.3);c.tool(PI+.05-c.arms[1].rotation.x);c.bow(.16)},
   act:{/* tall creuat: d'un costat a l'altre amb la fulla plana */
     creuat(c,w,h,q){const s=q?1:-1;guard(c);c.A(1,-1.45,s>0?hit(w,h,.2,1.5,-.65):hit(w,h,.2,-.75,1.25));c.tool(PI-.2);c.body.rotation.y=s*hit(w,h,0,.75,-.8);c.head(0,-s*hit(w,h,0,.5,-.5),0);estela(c,h,0,s*.25,.95,-s)},
     escut(c,w,h){guard(c);c.A(0,hit(w,h,-1.05,-.5,-1.55),hit(w,h,-.2,.1,-.15),hit(w,h,.85,.7,1.3));c.A(1,.3,.5);c.tool(1.3);c.body.rotation.y=-hit(w,h,0,.5,-.5);c.bow(.2*h)},
     /* per damunt del cap, amb salt */
     tall(c,w,h){guard(c);c.A(1,hit(w,h,-1.2,-3.25,-1.0),-.12,1+.15*h);c.tool(hit(w,h,.4,-.9,1.75)-c.arms[1].rotation.x);c.A(0,hit(w,h,-1,-2.6,.4),.15);c.bow(hit(w,h,0,-.3,.4));c.L(0,hit(w,h,-.2,-.7,-.9),.1);c.L(1,hit(w,h,.3,.7,.8),.1);estela(c,h,0,PI/2,1.0,1)}},
   moves:{punch:'creuat',kick:'escut',big:'tall'},
   ogre:[['creuat',1,10,0,0,0,2.2],['creuat',0,11,0,0,0,2.2],['escut',0,12,1,0,0,4],['creuat',1,13,2.5,0,1,2.2],['tall',1,20,12,1,1,3]]}}

/* HALAL: porta la mà al cor per saludar, demana sort amb els palmells amunt i, quan guanya, dona gràcies resant a la catifa */
{const pot=(c,x,z,s)=>{const m=c.hold('tetera',0,x||0,0,z||0);if(s)m.scale.setScalar(s);return m},
   /* el te surt del broc i va fins a b: se'n veu el tros de k0 a k1 */
   raig=(c,m,b,k0,k1,g=1)=>{if(k1-k0<.02)return;const V=T().Vector3,a=c.at(m,new V(0,.17,.62)),d=new V(...b).sub(a),l=d.length(),r=c.prop('raig',0),w=m.scale.x*g;r.position.copy(a).addScaledVector(d,k0);r.quaternion.setFromUnitVectors(new V(0,1,0),d.multiplyScalar(1/l));r.scale.set(w,l*(k1-k0),w)};
 G.gilaba={calm:1,stay:1,dret:1,
   idle(c,t,mv){const f=t%8;if(mv<.1&&f<1.8){const k=kf(f,[[0,0],[.4,1],[1.3,1],[1.8,0]]);c.A(1,-1.0*k,lp(.2,-.85,k),lp(1,.72,k));c.bow(.16*k);c.head(.14*k,0,0)}
     if(c.board()){c.A(0,-.95,.22,.9);pot(c,.03*sin(t*13)*mv)}},
   /* salta amb la tetera ben alta i dreta, sense vessar ni una gota */
   hop(c,k,n){const j=sin(cl(k*1.1)*PI);c.A(0,-1.35-.45*j,.25);c.A(1,-.1,.35+1.3*j);c.L(0,-.6*j,.07);c.L(1,.4*j,.07);c.head(-.08*j,.3*j,0);pot(c,.1*sin(k*TAU))},
   dice(c,u,h){if(h){/* raig de te amunt: toca el dau a .44 s */
       const w=kf(u,[[0,0],[.16,1],[.26,0]]),k=kf(u,[[.1,0],[.24,1],[.62,1],[.88,0]]);c.A(0,lp(-.95,-1.55,k)+.35*w,.3,.95);c.A(1,-.2*k,.3+1.1*k);c.bow(.1*w-.14*k);c.head(-.34*k,0,-.1*k);const m=pot(c,.35*w-.95*k);raig(c,m,[0,c.dau(.46),.1],cl((u-.56)/.16),cl((u-.24)/.2));return}
     /* demana sort amb el palmell amunt i remena el te */
     c.A(1,-1.05+.03*sin(u*2),-.18,.82);c.A(0,-1.05,.25,.9);c.head(-.14+.08*sin(u*1.6),0,0);pot(c,.14*sin(u*5),.14*cos(u*5))},
   win(c,u){const f=u<4.4?u:1+(u-1)%3.4,kn=kf(u,[[.1,0],[.55,1]]),th=kf(f,[[.55,.04],[1.05,.06],[1.45,1.12],[2.15,1.12],[2.6,.06],[4.4,.06]]),d=cl(th/1.1);
     c.prop('catifa',0);c.kneel(kn);for(let i=0;i<2;i++)c.A(i,lp(-1.1,-1.95,d),lp(-.16,.12,d),lp(.82,1,d));c.bow(th,-.29*kn,-.12*kn-.12*d);c.head(lp(.1,.2,d),0,0)},
   act:{/* cop de tetera de costat */
     tetera(c,w,h){c.body.rotation.y=-hit(w,h,0,.6,-.65);c.bow(.1*h);c.L(0,hit(w,h,.15,.3,-.3),.08);c.L(1,hit(w,h,-.15,-.3,.3),.08);c.A(0,hit(w,h,-1.0,-.5,-1.5),hit(w,h,.2,1.2,-.1),1+.15*h);c.A(1,-.5,.6);c.head(-.06,hit(w,h,0,-.3,.4),0);pot(c,hit(w,h,0,-.3,.15),0,1+.35*h)},
     /* de baix a dalt, a la barbeta */
     amunt(c,w,h){c.bow(hit(w,h,.05,.28,-.16));c.L(0,-.3,.08);c.L(1,.3,.08);c.A(0,hit(w,h,-1.0,.2,-2.05),.08,1+.15*h);c.A(1,hit(w,h,-.3,.3,.5),.5);c.head(-.25*h,0,0);pot(c,hit(w,h,0,.4,-.5),0,1+.35*h)},
     /* la tetera es fa gegant i l'hi buida a la cara */
     buida(c,w,h){const e=Math.max(w,h);c.bow(hit(w,h,0,-.2,.06));c.L(0,hit(w,h,-.1,-.4,-.7),.1);c.L(1,hit(w,h,.1,.4,.6),.1);for(let i=0;i<2;i++)c.A(i,hit(w,h,-1,-2.1,-2.3),-.1,1.15);c.head(-.1,0,0);const m=pot(c,hit(w,h,0,-.5,.3),0,1+2.8*sm(e));raig(c,m,[0,-1.1,2.8],0,cl((h-.6)/.4),1.5)}},
   ogre:[['tetera',0,11,0,0,0,.8],['tetera',0,11,0,0,0,.8],['amunt',0,13,2,0,1,.8],['buida',0,21,16,1,1,-10.5]]}}

/* REI: camina saludant el poble, dona ordres amb el ceptre i fa ploure monedes */
{const saluda=(c,t)=>{c.A(0,-.45,2.0+.1*sin(t*3),.95);c.arms[0].rotation.y=sin(t*6)*.5};
 G.rei={
   idle(c,t,mv){if(mv>.1||t%7<2.4)saluda(c,t);c.A(1,-.55,.12,.95);c.tool(-c.arms[1].rotation.x+.05);c.head(-.1,sin(t*1.1)*.2,0)},
   hop(c,k,n){saluda(c,(n+k)*1.2);const j=sin(cl(k*1.1)*PI);c.A(1,-1.2*j-.4,.3);c.tool(.1-c.arms[1].rotation.x);c.head(-.16,0,0);c.L(0,-.7*j,.06);c.L(1,.5*j,.06)},
   dice(c,u,h){if(h){const k=sin(cl(u/.45)*PI);c.A(1,lp(-1.2,-3.0,k),.05,1.05);c.tool(-c.arms[1].rotation.x);return}
     /* li ordena al dau quin número ha de sortir */c.A(0,.15,.6,.8);const b=Math.max(0,sin(u*4.5));c.A(1,-2.35-.2*b,.1);c.tool(.35+.35*b-c.arms[1].rotation.x);c.head(-.22,0,0)},
   /* tres cops de ceptre a terra i pluja de monedes, saludant */
   win(c,u){const f=u%3.4,k=f<1.05?Math.abs(sin(f/.35*PI)):0;if(f<1.05){c.A(1,-.75-.45*k,.15);c.tool(-c.arms[1].rotation.x);c.A(0,.1,.75,.8)}else{c.A(1,-2.85+.12*sin(u*9),.2);c.tool(-c.arms[1].rotation.x);saluda(c,u);c.y+=.05*Math.abs(sin(u*6))}
     c.head(-.16,sin(u*2)*.25,0);rain(c,'moneda',12,u,{y:1.3,r:1.25,gap:.1})},
   act:{ceptre(c,w,h,q){c.A(0,.2,.7,.85);c.A(1,hit(w,h,-1.2,-2.95,-1.15),-.1,1+.12*h);c.tool(hit(w,h,.1,-.7,1.6)-c.arms[1].rotation.x);c.body.rotation.y=hit(w,h,0,.35,-.4);c.bow(hit(w,h,0,-.14,.24));c.L(0,-.25,.08);c.L(1,.28,.08);c.head(-.1,0,0);if(h>.4)rain(c,'moneda',6,.5+h*.1,{y:1.4,r:1.5,gap:.05})},
     /* prou: amb un dit li mana que marxi */
     mana(c,w,h){c.A(1,-.5,.15);c.tool(-c.arms[1].rotation.x);c.A(0,hit(w,h,-1,-2.6,-1.55),hit(w,h,0,.3,-.2),1+.2*h);c.bow(hit(w,h,0,-.18,.12));c.L(0,-.3*h,.08);c.L(1,.3*h,.08);c.head(-.2,0,0);rain(c,'moneda',8,.6+h*.2,{y:1.4,r:1.6,gap:.05})}},
   moves:{punch:'ceptre',big:'ceptre'},
   ogre:[['ceptre',1,14,1,0,0,2.4],['ceptre',1,14,1,0,0,2.4],['kick',0,9,0],['ceptre',1,16,5,0,1,2.4],['ceptre',1,21,12,1,1,3]]}}

/* CATALÀ: balla la sardana agafat de les mans: quatre passos cap a una banda i quatre cap a l'altra */
{const pas=(b,legs)=>{const q=Math.floor(b),f=b-q,j=q%4,d=(q>>2)%2?1:-1;return[0,1].map(i=>{const mou=(j%2?1:0)===(d>0?i:1-i),k=sin(f*PI);return{x:mou?-.5*k-(j===3?.2*k:0):0,o:mou?(j>1?-.22:.22)*k+.03:.03}})};
 const B2=(c,a,b)=>{c.hold('basto',0,a[0],0,-(a[1]||0));c.hold('basto',1,b[0],0,b[1]||0)};
 G.catala={calm:1,glide:3.4,
   idle(c,t,mv){if(!c.board())return;for(let i=0;i<2;i++)c.A(i,-.55+(i?1:-1)*.5*sin(t*13)*mv,.28);B2(c,[.7,.25],[.7,.25])},
   /* puntejat de sardana: un peu es creua i l'altre s'estira, amb els braços enlaire */
   hop(c,k,n){const j=sin(k*PI),q=n%2;c.L(q,-.75*j,-.2*j);c.L(1-q,.35*j,.12*j);for(let i=0;i<2;i++)c.A(i,-.25,1.95+.16*j);c.body.rotation.z=(q?1:-1)*.07*j;c.head(-.08,(q?1:-1)*.22*j,0);c.y+=.1*Math.abs(sin(k*TAU));B2(c,[0,0],[0,0])},
   win(c,u){const b=u/.36,q=Math.floor(b),f=b-q,d=(q>>2)%2?1:-1,h=sin(f*PI),x=lp(-d,d,((q%4)+sm(f))/4)*.13,L=pas(b);
     for(let i=0;i<2;i++){c.A(i,-.2,1.95+.07*h);c.L(i,L[i].x,L[i].o)}c.y+=.07*h;c.body.position.x=x;c.body.rotation.z=-d*.04*h;c.head(-.06,d*.22,d*.05);
     if(!c.raw)for(const s of[-1,1]){const m=c.prop('balla',s),p=m.userData.p;m.position.set(s*.86+x,.07*h,-.04);m.rotation.y=-s*.38;p.arms.forEach((a,i)=>a.rotation.set(-.2,0,(i?1:-1)*(2.05+.07*h)));if(p.legs)p.legs.forEach((l,i)=>l.rotation.set(L[i].x,0,(i?1:-1)*L[i].o))}},
   dice(c,u,h){if(h){/* cop de bastó al dau, tot saltant */const k=kf(u,[[0,0],[.18,.15],[.42,1],[.6,1],[.9,0]]),w=kf(u,[[0,0],[.18,1],[.4,0]]);c.A(1,lp(-1.1,-2.75,k)+.9*w,.28,1+.25*k);c.A(0,-.3,.6+.9*k);c.L(0,-.7*k,.1);c.L(1,.4*k,.1);c.head(-.1*k,0,-.18*k);c.hold('basto',1,lp(.9,.16,k)-.9*w,0,.34*k).scale.setScalar(1+.6*k);c.hold('basto',0,.7,0,-.25);return}
     /* pica els bastons, creuats davant del pit */const k=Math.abs(sin(u*5));for(let i=0;i<2;i++)c.A(i,-1.35,lp(-.12,.5,k),.85);B2(c,[.25,lp(.85,-.1,k)],[.25,lp(.85,-.1,k)])},
   act:{basto(c,w,h,q){const s=q?1:-1,o=1-q;c.body.rotation.y=s*hit(w,h,0,.55,-.6);c.bow(.12*h);c.L(0,-.25,.1);c.L(1,.28,.12);c.A(q,hit(w,h,-1.1,-2.3,-1.35),hit(w,h,.1,.7,-.1),1+.15*h);c.A(o,-1.0,.15,.9);c.head(-.06,-s*hit(w,h,0,.4,-.4),0);c.hold('basto',q,hit(w,h,.3,-.7,1.45),0,0);c.hold('basto',o,.35,0,0)},
     /* els dos bastons alhora, de baix a dalt */
     creuats(c,w,h){c.bow(hit(w,h,.05,.3,-.15));c.L(0,-.3,.1);c.L(1,.3,.12);for(let i=0;i<2;i++)c.A(i,hit(w,h,-1.1,.3,-1.95),hit(w,h,.1,.3,-.12),1+.15*h);c.head(-.25*h,0,0);B2(c,[hit(w,h,.4,1.7,.75),.4*h],[hit(w,h,.4,1.7,.75),.4*h])},
     /* un calçot gegant, a dues mans, de darrere del cap cap avall */
     calcot(c,w,h){c.bow(hit(w,h,0,-.3,.4));c.L(0,hit(w,h,-.2,-.6,-.9),.12);c.L(1,hit(w,h,.3,.6,.8),.12);for(let i=0;i<2;i++)c.A(i,hit(w,h,-1.2,-2.75,-1.45),-.2,1.1);c.head(.1*h,0,0);const m=c.hold('calcot',1,hit(w,h,.2,-.75,.7),0,0);m.scale.setScalar(.35+.75*Math.max(w,h))}},
   ogre:[['basto',1,11,0,0,0,.8],['basto',0,11,0,0,0,.8],['creuats',1,13,2,0,1,.8],['calcot',1,21,11,1,1,-6.5]]}}

/* MONJO: va d'una casella a l'altra levitant en posició de lotus; tot ho fa amb calma */
{const namaste=(c,b=0)=>{for(let i=0;i<2;i++)c.A(i,-1.2,-.7,.8);c.bow(b);c.head(.12+b*.4,0,0)},
   lotus=(c,e,t,alt)=>{c.kneel(e,1);if(e>.5){const m=c.prop('creuades',0,c.body);m.position.set(0,Persona.HIP-.02,.02)}c.bow(0,(-.3+alt+.03*sin(t*2.2))*e);for(let i=0;i<2;i++)c.A(i,lp(0,-.75,e),lp(.2,.3,e),lp(1,.9,e));c.head(.06*e,0,0)};
 G.monjo={calm:1,glide:3,
   hop(c,k,n){lotus(c,1,n+k,.28);const a=c.prop('aura',0,c.body);a.position.set(0,1.45,-.35);a.rotation.z=(n+k)*.8},
   idle(c,t,mv){if(mv<.1&&t%7<2.2)namaste(c,.1*sin(t%7/2.2*PI))},
   dice(c,u,h){if(h){const k=sin(cl(u/.45)*PI);c.A(1,-3.0*k,-.05,1.05);c.A(0,-1.2,-.7,.8);return}namaste(c,.05+.05*sin(u*2))},
   win(c,u){const e=sm(u/.5);lotus(c,e,u,.42);const l=c.prop('lotus',0);l.position.y=.02;l.rotation.y=u*.5;l.scale.setScalar(.2+.95*sm(u/.7));const a=c.prop('aura',0,c.body);a.position.set(0,1.45,-.35);a.rotation.z=u*.6;a.scale.setScalar(e*(1+.05*sin(u*4))+.001)},
   act:{palma(c,w,h,q){const s=q?1:-1;c.A(1-q,-1.2,-.7,.8);c.A(q,hit(w,h,-1.2,-.4,-1.6),hit(w,h,-.2,.3,-.15),hit(w,h,.75,.6,1.35));c.body.rotation.y=s*hit(w,h,0,.45,-.6);c.head(0,-s*hit(w,h,0,.3,-.4),0)},
     /* aplega l'energia entre les mans i l'empeny */
     energia(c,w,h){for(let i=0;i<2;i++)c.A(i,hit(w,h,-1.1,-.75,-1.5),hit(w,h,-.5,-.35,-.4),hit(w,h,.8,.75,1.25));c.bow(hit(w,h,0,-.12,.18));const b=c.prop('bola',0);b.position.set(0,lp(.78,.95,h),lp(.5,1.35,h));b.rotation.set(w*5,h*4,0);b.scale.setScalar(.15+w*.9*(1-h)+h*1.7)}},
   moves:{punch:'palma',kick:'palma',big:'energia'},
   ogre:[['palma',1,10,0,0,0,4],['palma',0,11,0,0,0,4],['palma',1,13,0,0,1,4],['energia',1,12,0,1,1,1]]}}

/* NADÓ: camina fent tentines, salta de cul picant de mans i, si perd, fa una rabieta */
{const son=(c,x=0)=>{const m=c.prop('sonall',0,c.arms[1]);m.position.set(.145,-.4,.06);m.rotation.x=-1.2+x;return m},
   seu=(c,e)=>{c.L(0,-1.3*e,.32);c.L(1,-1.3*e,.32);c.bow(-.04*e,-.29*e)};
 G.nado={calm:1,stay:1,
   idle(c,t,mv){son(c);const e=c.ease('e',mv);if(e>.03){const w=sin(t*11);for(let i=0;i<2;i++){c.A(i,-.9*e,.75+.2*sin(t*11+i*2));c.L(i,(i?1:-1)*w*.4,.12)}c.body.rotation.z=w*.17*e;c.head(0,0,-w*.1*e)}else if(t%5<1.3)c.A(1,-1.1+.5*sin(t*16),.35)},
   hop(c,k,n){son(c);const j=sin(cl(k*1.1)*PI),s=n%2?1:-1;for(let i=0;i<2;i++){c.A(i,-.6*j,.4+1.5*j);c.L(i,-.5*j,.45*j)}c.body.rotation.z=s*.2*j;c.head(-.15*j,0,-s*.14*j)},
   /* el dau: braços amunt, obrint i tancant les mans perquè l'hi donin */
   dice(c,u,h){if(h){/* li tira el sonall, que hi pica a .44 s i li torna a la mà */
       const w=kf(u,[[0,0],[.14,1],[.28,0]]),x=kf(u,[[.14,0],[.28,1],[.5,1],[.8,1],[.9,.3]]);c.A(1,lp(-1.1,-2.8,x)+1.3*w,.2);c.A(0,-2.2*x,.4);c.bow(.16*w-.12*x);c.head(-.34*x,0,0);
       if(u<.26||u>.8){son(c,-.4*w);return}const q=u<.44?(u-.26)/.18:1-((u-.44)/.36)**2,m=c.prop('sonall',1);m.position.set(lp(.36,.05,q),lp(1.75,c.dau(.62),q),.3);m.rotation.set(u*20,0,PI);m.scale.setScalar(1+1.1*sin(cl((u-.26)/.54)*PI)**.5);return}
     son(c);for(let i=0;i<2;i++)c.A(i,-2.7+.18*sin(u*10+i*1.5),.12);c.y+=.05*Math.abs(sin(u*6));c.body.rotation.z=.07*sin(u*6);c.head(-.28,0,0)},
   win(c,u){const e=sm(u/.35),b=Math.abs(sin(u*6.3));son(c,.5*sin(u*20));seu(c,e);c.y+=.16*b*e;const k=.5+.5*sin(u*12.6);for(let i=0;i<2;i++)c.A(i,-1.45,lp(-.32,.35,k),.95);c.legs.forEach((l,i)=>l.rotation.x-=.15*sin(u*12.6+i*PI));c.head(-.08,0,.1*sin(u*6.3))},
   sad(c,u){const e=sm(u/.4);if(c.raw){seu(c,1);for(let i=0;i<2;i++)c.A(i,-1.9,-.35,.8);return}
     /* rabieta: d'esquena a terra picant de peus i de mans */
     c.L(0,-.7*e-.5*sin(u*17)*e,.25);c.L(1,-.7*e+.5*sin(u*17)*e,.25);c.bow(-1.05*e,-.2*e);for(let i=0;i<2;i++)c.A(i,-.6*e+.7*sin(u*17+i*PI)*e,1.1);c.lift.rotation.y=.5*e;c.head(.2*e,.3*sin(u*9)*e,0)},
   act:{sonall(c,w,h,q){son(c,.6*h);c.A(0,-.6,.8);c.A(1,hit(w,h,-1.1,-2.9,-1.0),-.05,1+.2*h);c.body.rotation.y=hit(w,h,0,.4,-.45);c.body.rotation.z=.1*(w-h);c.L(0,-.25,.15);c.L(1,.25,.15)},
     panxa(c,w,h){son(c);for(let i=0;i<2;i++)c.A(i,hit(w,h,0,-.5,.7),1.1);c.L(0,hit(w,h,0,.2,.35),.15);c.L(1,hit(w,h,0,-.2,.35),.15);c.bow(hit(w,h,0,.25,-.45),0,.2*h)},
     /* salt i cop de cul */
     culada(c,w,h){son(c);c.spin(PI*sm(Math.max(w,h)));for(let i=0;i<2;i++){c.A(i,-1.0*h,1.6);c.L(i,-1.35*Math.max(h,.3*w),.35)}c.bow(hit(w,h,0,.2,.45),-.1*h,-.15*h);c.head(-.1,.5,0)}},
   moves:{punch:'sonall',kick:'panxa',big:'culada'},
   ogre:[['sonall',1,11,0],['sonall',1,12,0],['panxa',0,9,1,0,0,5.5],['sonall',1,13,3,0,1],['culada',1,20,12,1,1]]}}

/* ---------- motor: el munta mii3d.js per a cada personatge ---------- */
function rig(look,o){const g=G[look];if(!g)return null;const THREE=T(),{W,arms,legs,body,hp,pv,lift,sq,mid,raw,color,skin,spr,root,pets,top}=o,HIP=Persona.HIP,elb=W.elbows||[],wri=W.wrists||[],PR={},ez={};
  const parts=[...arms,...legs,...elb,...wri,body,hp,pv,lift,...(W.tool?[W.tool]:[]),...(W.skirt?[W.skirt]:[])],snap=parts.map(()=>({p:new THREE.Vector3(),q:new THREE.Quaternion(),s:new THREE.Vector3()})),q0=new THREE.Quaternion();
  let key='',t0=0,bl=1,tl=0,dt=.016,bow=0;
  const IQ=new THREE.Quaternion(),EU=new THREE.Euler();
  const c={W,arms,legs,body,lift,raw,spr,/* alçada del dau, d per sota del centre */dau:d=>(23/5.4-d)/spr.k,col:color,skin,y:0,pets:pets||[],top,board:()=>raw||root.scale.x>2,
    /* peça agafada amb la mà i: el gir és respecte del cos, faci el que faci el braç; d = quant s'avança */
    hold(name,i,x,y,z,d){const m=c.prop(name,i,arms[i]);m.quaternion.copy(IQ.copy(arms[i].quaternion).invert()).multiply(IQ.setFromEuler(EU.set(x,y||0,z||0)));m.position.set((i?1:-1)*.01,-.45,.02);m.scale.setScalar(1);if(d)m.translateY(d);return m},
    flip(x){pv.rotation.x=x},
    /* on cau un punt d'una peça, en mides del ninot */at(m,v){m.updateWorldMatrix(true,false);return sq.worldToLocal(m.localToWorld(v))},
    A(i,x,out,len){arms[i].rotation.set(x,0,(i?1:-1)*out);arms[i].scale.set(1,len===undefined?1:len,1)},
    L(i,x,out,len){legs[i].rotation.set(x-bow,0,(i?1:-1)*(out||0));if(!c.k)legs[i].scale.set(1,len===undefined?1:len,1)},
    E(i,x,z){if(elb[i])elb[i].rotation.set(x,0,(i?1:-1)*z)},H(i,x,z){if(wri[i])wri[i].rotation.set(x,0,(i?1:-1)*z)},
    /* inclina el tronc des del maluc: les cames i les faldilles es queden dretes */
    bow(th,dy,dz){body.rotation.x=th;body.position.y=-mid+HIP+(dy||0)-HIP*cos(th);body.position.z=(dz||0)-HIP*sin(th);legs.forEach(l=>l.rotation.x+=bow-th);if(W.skirt)W.skirt.rotation.x=-th;bow=th},
    /* agenollat (o assegut amb les cames creuades): la túnica s'aplega a terra i amaga les cames */
    kneel(e,seu){c.k=e>.02;if(W.skirt)W.skirt.scale.set(1+.25*e,1-(seu?.75:.56)*e,1+.45*e);legs.forEach(l=>l.scale.setScalar(Math.max(.05,1-(seu?.95:.62)*e)))},
    head(x,y,z){hp.rotation.set(x,y,z)},tool(x){if(W.tool)W.tool.rotation.x=x},spin(y){pv.rotation.y=y},
    ease(k,v){return ez[k]=(ez[k]||0)+(v-(ez[k]||0))*Math.min(1,dt*8)},
    prop(name,i,par){const k=name+(i||0);let m=PR[k];if(!m){m=PR[k]=P3[name](c,i);(par||sq).add(m)}m.visible=true;return m}};
  return{g,apply(t,mv,up,sad,off){dt=cl(t-tl,.001,.1);tl=t;for(const k in PR)PR[k].visible=false;c.pets.forEach(p=>{p.fx=null;p.dy=0});
    /* tot torna a lloc: després cada gest mou el que vol */
    c.y=0;c.k=false;bow=0;/* els tres eixos: en passar suau des de mitja volta, el gir pot quedar escrit a x i z, i es quedava cap per avall */pv.rotation.set(0,0,spr.material.rotation);lift.rotation.set(0,0,0);elb.forEach(e=>e.rotation.set(0,0,0));wri.forEach(e=>e.rotation.set(0,0,0));if(W.tool){W.tool.rotation.x=W.toolR;W.tool.scale.setScalar(1)}if(W.skirt){W.skirt.rotation.x=0;W.skirt.scale.set(1,1,1)}
    const A=spr.act,H=spr.hopK!==undefined,k=A?(g.act&&g.act[A.kind]?'a':'A'):off?'o':H&&g.hop?'h':spr.dice&&g.dice?spr.dice:up&&g.win?'w':sad&&g.sad?'s':(spr.air||up||sad)?'x':'i';
    if(!A){arms.forEach(a=>a.scale.set(1,1,1));legs.forEach(l=>l.scale.set(1,1,1))}
    if(k!==key){bl=key?0:1;key=k;t0=t}
    const u=raw?1.35:t-t0;
    if(k==='a')g.act[A.kind](c,A.w||0,A.h||0,A.side?1:0);else if(k==='h')g.hop(c,spr.hopK,spr.hopN||0);else if(k==='wait')g.dice(c,u,0);else if(k==='hit')g.dice(c,u,1);else if(k==='w')g.win(c,u);else if(k==='s')g.sad(c,u);else if(k==='i'&&g.idle)g.idle(c,t,mv);
    body.position.y+=c.y;
    /* de postura a postura hi passa suau, sense salts */
    bl=raw?1:Math.min(1,bl+dt/(A?.07:.2));if(bl<1){const e=sm(bl);parts.forEach((o,i)=>{const s=snap[i];o.quaternion.copy(q0.copy(s.q).slerp(o.quaternion,e));if(o!==pv&&o!==lift)o.position.lerpVectors(s.p,o.position,e);if(o===W.skirt||arms.includes(o)||legs.includes(o))o.scale.lerpVectors(s.s,o.scale,e)})}
    else parts.forEach((o,i)=>{const s=snap[i];s.p.copy(o.position);s.q.copy(o.quaternion);s.s.copy(o.scale)})}}}
window.Gestos={of:look=>G[look],rig};
})();
