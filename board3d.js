/* SambaParty · tauler 3D (three.js)
   Illa en pisos: cada zona és una plataforma amb penya-segats, barreres entre zones
   i un element especial per zona (surf, liana, barca, vagoneta, guèiser). */
(function(){
'use strict';
const T=()=>window.THREE;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
const elastic=t=>t<=0?0:t>=1?1:Math.pow(2,-10*t)*Math.sin((t*10-.75)*2*Math.PI/3)+1; /* molla que es passa i torna */
const frame=()=>new Promise(requestAnimationFrame); /* torna l'hora exacta del fotograma: moure amb aquesta hora (i no amb la de quan toca calcular) fa el moviment regular */
const BITS=[]; /* boletes de les espurnes ja gastades, per tornar-les a fer servir (crear-les a cada cop aturava la imatge) */
let animating=0; /* mentre hi ha alguna animació, les ombres es recalculen; si no, són estàtiques */
async function anim(ms,fn){const t0=performance.now();let n=t0;animating++;try{while(true){const k=Math.min(1,(n-t0)/ms);fn(k);if(k>=1)break;n=Math.max(t0,await frame())}}finally{animating--}}

/* ---------- Camí i relleu ---------- */
/* L'illa ja no són pisos: és una muntanya volcànica amb costa irregular, turons i un camí
   excavat que puja en espiral. Tot es calcula un cop en una graella d'alçades. */
/* recorregut: una ruta que serpenteja per una illa gran, de la platja fins al volcà (que no és al centre) */
const ROUTE=[[-290,130],[-235,172],[-160,192],[-85,186],[-20,160],[30,118],[25,62],[-30,28],[-105,30],[-175,10],[-225,-40],
 [-215,-110],[-150,-150],[-75,-140],[-15,-95],[45,-135],[115,-185],[200,-185],[270,-130],[300,-50],
 [285,40],[225,95],[150,95],[100,45],[105,-25],[160,-55],[215,-25],[215,30],[175,45],[150,20],[168,-5],[185,10]];
const VC={x:185,z:10};
let CURVE=null; /* punts del camí repartits per igual al llarg de la ruta */
function buildCurve(){
  const raw=[];const P=ROUTE;
  for(let i=0;i<P.length-1;i++){const p0=P[Math.max(0,i-1)],p1=P[i],p2=P[i+1],p3=P[Math.min(P.length-1,i+2)];
    for(let k=0;k<60;k++){const t=k/60,t2=t*t,t3=t2*t;raw.push([.5*((2*p1[0])+(-p0[0]+p2[0])*t+(2*p0[0]-5*p1[0]+4*p2[0]-p3[0])*t2+(-p0[0]+3*p1[0]-3*p2[0]+p3[0])*t3),.5*((2*p1[1])+(-p0[1]+p2[1])*t+(2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*t2+(-p0[1]+3*p1[1]-3*p2[1]+p3[1])*t3)])}}
  raw.push(P[P.length-1]);
  const L=[0];for(let i=1;i<raw.length;i++)L.push(L[i-1]+Math.hypot(raw[i][0]-raw[i-1][0],raw[i][1]-raw[i-1][1]));
  const N=3000,out=[];let j=0;for(let i=0;i<=N;i++){const tg=L[L.length-1]*i/N;while(j<L.length-2&&L[j+1]<tg)j++;const u=(tg-L[j])/((L[j+1]-L[j])||1);out.push([raw[j][0]+(raw[j+1][0]-raw[j][0])*u,raw[j][1]+(raw[j+1][1]-raw[j][1])*u])}
  CURVE=out;
}
const SPIRAL=t=>{if(!CURVE)buildCurve();const f=Math.max(0,Math.min(1,t))*(CURVE.length-1),i=Math.floor(f),u=f-i,a=CURVE[i],b=CURVE[Math.min(CURVE.length-1,i+1)];return[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u]};
let PATH=null,GATE_IDX=[],ZS=[];
function sstep(e0,e1,x){const t=Math.min(1,Math.max(0,(x-e0)/(e1-e0)));return t*t*(3-2*t)}
/* soroll de valors amb hash (orgànic, no regular) */
function hash2(i,j){let h=(i*374761393+j*668265263)|0;h=(h^(h>>>13))*1274126177|0;return((h^(h>>>16))>>>0)/4294967295}
function vn(x,z){const i=Math.floor(x),j=Math.floor(z),fx=x-i,fz=z-j,u=fx*fx*(3-2*fx),v=fz*fz*(3-2*fz);
  const a=hash2(i,j),b=hash2(i+1,j),c=hash2(i,j+1),d=hash2(i+1,j+1);return(a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v)*2-1}
function fbm(x,z,o){let s=0,a=1,f=1,n=0;for(let k=0;k<(o||4);k++){s+=vn(x*f+k*17.3,z*f-k*9.1)*a;n+=a;a*=.5;f*=2.03}return s/n}
function noise(x,z){return fbm(x*.03,z*.03,3)*2}
function vnoise(x,z){return fbm(x*.02+50,z*.02-30,3)*1.3}
function coastR(a){const c=Math.cos(a),sn=Math.sin(a),e=1/Math.sqrt((c/385)**2+(sn/272)**2);return e*(1+.045*Math.sin(a*3+.7)+.03*Math.sin(a*5-1.1)+.02*Math.sin(a*9+2)+.012*Math.sin(a*14-.4))}
/* la costa vista des d'un punt; als punts de la graella (es demanen moltes vegades en carregar) el resultat es guarda */
let CR=null;
function coastAt(x,z){const i=(x-G0)/GC,j=(z-G0)/GC;if(!(i>=0&&j>=0&&i<GN&&j<GN)||i%1||j%1)return coastR(Math.atan2(z,x));CR=CR||new Float64Array(GN*GN);const k=j*GN+i;return CR[k]||(CR[k]=coastR(Math.atan2(z,x)))}
function baseH(x,z){
  const r=Math.hypot(x,z),u=r/coastAt(x,z),land=1-u;
  if(land<0)return Math.max(-12,-1.2+land*90+fbm(x*.05,z*.05,2)*1.5);
  const wx=x+fbm(x*.01,z*.01,2)*40,wz=z+fbm(x*.01+9,z*.01-4,2)*40,dv=Math.hypot(x-VC.x,z-VC.z);
  let h=-1.2+3.5*sstep(0,.025,land)+28*sstep(.025,.32,land);
  /* el volcà: un con suau amb el cim desplaçat */
  h+=92*Math.pow(Math.max(0,1-dv/155),1.75);
  /* turons i valls */
  h+=fbm(wx*.016,wz*.016,4)*(1+9*sstep(.05,.3,land));
  /* serralada rocosa al nord-est (zona de les coves) */
  const dc=Math.hypot(x-170,z+150);h+=Math.pow(Math.max(0,fbm(wx*.035+3,wz*.035,3)),1.5)*26*(1-sstep(40,120,dc));
  /* relleu natural: només un toc de cingles (abans eren pisos marcats i feien dents de serra) */
  const st=17,hw=h+fbm(wx*.015+5,wz*.015,3)*8,k=Math.floor(hw/st),f=hw/st-k,hT=(k+sstep(.55,.98,f))*st;
  return h+(hT-h)*sstep(3,8,h)*.35;
}
/* graelles precalculades */
const GN=421,GC=2,G0=-420;let HG=null,PG=null,DG=null,LG=null;
let COVE=null;const coveD=(x,z)=>segD(x,z,COVE.c.x,COVE.c.z,COVE.O.x,COVE.O.z)[0],inCove=(x,z,r)=>COVE&&coveD(x,z)<r;
let HP=null,TF=null,SUM=0,PIT=null,CAVEP=null,TRAP=null;
function gs(A,x,z){if(!A)return 0;let fx=(x-G0)/GC,fz=(z-G0)/GC;if(fx<0||fz<0||fx>=GN-1||fz>=GN-1)return A===HG?-12:A===DG?99:0;
  const i=Math.floor(fx),j=Math.floor(fz),u=fx-i,v=fz-j,k=j*GN+i;return A[k]*(1-u)*(1-v)+A[k+1]*u*(1-v)+A[k+GN]*(1-u)*v+A[k+GN+1]*u*v}
/* alçada del terreny com si no hi hagués el forat de la liana */
function H0(x,z){return PIT?gs(PIT.H0,x,z):H(x,z)}
function H(x,z){return HG?gs(HG,x,z):baseH(x,z)}
function zoneP(x,z){return gs(PG,x,z)}
function zoneAt(x,z){const p=zoneP(x,z);let k=0;for(let i=1;i<ZS.length;i++)if(p>=ZS[i]-.5)k=i;return k}
function roadD(x,z){return gs(DG,x,z)}
function hpAt(t){if(t>=1)return HP[HP.length-1];const f=t*(HP.length-1),i=Math.floor(f),u=f-i;return HP[i]*(1-u)+HP[Math.min(HP.length-1,i+1)]*u}
function tfAt(t){if(t>=1)return TF[TF.length-1]+.5;const f=t*(TF.length-1),i=Math.floor(f),u=f-i;return TF[i]*(1-u)+TF[Math.min(TF.length-1,i+1)]*u}
function segD(px,pz,ax,az,bx,bz){const dx=bx-ax,dz=bz-az,L=dx*dx+dz*dz,q=L?Math.max(0,Math.min(1,((px-ax)*dx+(pz-az)*dz)/L)):0;return[Math.hypot(px-ax-dx*q,pz-az-dz*q),q]}
async function buildPath(n,zoneStarts,gateIdx,br){
  GATE_IDX=gateIdx||[];ZS=zoneStarts;buildCurve();
  const N=CURVE.length-1,dense=CURVE;
  TF=dense.map((_,i)=>i/N*(n-1));
  /* alçada del camí: perfil natural suavitzat i sempre de pujada */
  let h=dense.map(([x,z])=>baseH(x,z));
  for(let pass=0;pass<5;pass++){const o=h.slice();for(let i=0;i<=N;i++){let s=0,c=0;for(let k=-80;k<=80;k+=4){const j=i+k;if(j>=0&&j<=N){s+=o[j];c++}}h[i]=s/c}}
  for(let i=1;i<=N;i++)h[i]=Math.max(h[i],h[i-1]+.003);
  HP=h.map(v=>Math.max(2.2,v));SUM=HP[N]+3;
  const out=[];for(let k=0;k<n;k++){const t=k/(n-1),[x,z]=SPIRAL(t);out.push({x,z,t})}
  const LY=window.__LAYOUT||'';
  const li=LY.indexOf('L');
  if(li>=0&&li<n-1)PIT={x:(out[li].x+out[li+1].x)/2,z:(out[li].z+out[li+1].z)/2,y:(hpAt(out[li].t)+hpAt(out[li+1].t))/2,a:out[li],b:out[li+1]};
  HG=new Float32Array(GN*GN);PG=new Float32Array(GN*GN);DG=new Float32Array(GN*GN).fill(99);LG=new Float32Array(GN*GN);
  const TG=new Float32Array(GN*GN).fill(-1);
  /* distància al camí (estampant cercles al voltant de cada punt) */
  const RS=18,rc=Math.ceil(RS/GC);
  for(let i=0;i<=N;i++){const [px,pz]=dense[i],ci=Math.round((px-G0)/GC),cj=Math.round((pz-G0)/GC);
    for(let dj=-rc;dj<=rc;dj++)for(let di=-rc;di<=rc;di++){const gi=ci+di,gj=cj+dj;if(gi<0||gj<0||gi>=GN||gj>=GN)continue;const k=gj*GN+gi,d=Math.hypot(G0+gi*GC-px,G0+gj*GC-pz);if(d<DG[k]){DG[k]=d;TG[k]=i/N}}}
  /* zona (progrés) en una graella gruixuda */
  const CN=106,CC=8,PC=new Float32Array(CN*CN);
  for(let cj=0;cj<CN;cj++)for(let ci=0;ci<CN;ci++){const x=G0+ci*CC,z=G0+cj*CC;let best=1e9,bt=0;for(let i=0;i<=N;i+=10){const d=(dense[i][0]-x)**2+(dense[i][1]-z)**2;if(d<best){best=d;bt=i}}PC[cj*CN+ci]=TF[bt]}
  for(let gj=0;gj<GN;gj++){await br();for(let gi=0;gi<GN;gi++){
    const x=G0+gi*GC,z=G0+gj*GC,k=gj*GN+gi;let hh=baseH(x,z);
    const d=DG[k];if(TG[k]>=0){const hr=hpAt(TG[k]),w=1-sstep(4.8,15,d);hh=hh*(1-w)+(hr-.35)*w}
    const r=Math.hypot(x-VC.x,z-VC.z);if(r<26){const ws=1-sstep(10,26,r);hh=hh*(1-ws)+Math.max(hh,SUM-1.2)*ws;if(r<11)hh=SUM-1.2}
    /* el cim és el punt més alt: res de vores de cràter al voltant de la plataforma */
    if(r<70)hh=Math.min(hh,SUM-1.2-Math.max(0,r-11)*.32);
    HG[k]=hh;
    const fx=(x-G0)/CC,fz=(z-G0)/CC,ci=Math.min(CN-2,Math.floor(fx)),cj=Math.min(CN-2,Math.floor(fz)),u=fx-ci,v=fz-cj,q=cj*CN+ci;
    PG[k]=(TG[k]>=0&&d<14?TF[Math.round(TG[k]*N)]:PC[q]*(1-u)*(1-v)+PC[q+1]*u*(1-v)+PC[q+CN]*(1-u)*v+PC[q+CN+1]*u*v)+fbm(x*.03,z*.03,3)*5+fbm(x*.11,z*.11,2)*1.6; /* frontera de zones irregular, no recta */
  }}
  const xi=LY.indexOf('X');
  if(xi>0&&xi<n-1){const A=out[xi-1],C=out[xi],B=out[xi+1],hr=hpAt(C.t);TRAP={a:A,b:B,c:C,y:hr};
    const ox=C.x-VC.x,oz=C.z-VC.z,ol=Math.hypot(ox,oz);TRAP.out={x:ox/ol,z:oz/ol};
    for(let gj=0;gj<GN;gj++)for(let gi=0;gi<GN;gi++){const x=G0+gi*GC,z=G0+gj*GC,k=gj*GN+gi;
      const [d1]=segD(x,z,A.x,A.z,C.x,C.z),[d2]=segD(x,z,C.x,C.z,B.x,B.z),d=Math.min(d1,d2);if(d>30)continue;
      const side=(x-C.x)*TRAP.out.x+(z-C.z)*TRAP.out.z;
      if(side>0)HG[k]=Math.min(HG[k],hr-.35-40*sstep(2.6,5.5,d));
      else{const w=1-sstep(10,17,Math.hypot(x-C.x+TRAP.out.x*13,z-C.z+TRAP.out.z*13));HG[k]=HG[k]*(1-w)+Math.min(HG[k],hr-.35)*w} /* replà per al canó */}
    /* buidat a la muntanya per a la cova petita (casella després del precipici, banda de dins) */
    if(xi+2<n){const P=out[xi+1],Q=out[xi+2],dx=Q.x-P.x,dz=Q.z-P.z,L=Math.hypot(dx,dz)||1;let sx=-dz/L,sz=dx/L;if(sx*(VC.x-P.x)+sz*(VC.z-P.z)<0){sx=-sx;sz=-sz}
      const fy=hpAt(P.t)-.6;CAVEP={x:P.x+sx*20,z:P.z+sz*20,y:fy,sx,sz};
      for(let gj=0;gj<GN;gj++)for(let gi=0;gi<GN;gi++){const x=G0+gi*GC,z=G0+gj*GC,k=gj*GN+gi,d=Math.hypot(x-CAVEP.x,z-CAVEP.z);if(d<26){const w=1-sstep(13,25,d);HG[k]=HG[k]*(1-w)+Math.min(HG[k],fy)*w}}}}
  /* cala del pop, darrere la sortida: replà de sorra excavat al turó amb una bassa al mig (vegeu pop) */
  {const S0=Object.assign({},out[0]),l=Math.hypot(S0.x,S0.z),o={x:S0.x/l,z:S0.z/l},at=(d,w)=>({x:S0.x+o.x*d-o.z*w,z:S0.z+o.z*d+o.x*w}),y=hpAt(0)-.35;COVE={o,at,y,c:at(-12,13),O:at(-43,14),H0:HG.slice()};
    for(let gj=0;gj<GN;gj++)for(let gi=0;gi<GN;gi++){const x=G0+gi*GC,z=G0+gj*GC,k=gj*GN+gi,d=coveD(x,z);if(d>48)continue;const w=(1-sstep(28,44,d+fbm(x*.08,z*.08,2)*3))*sstep(4.8,9,DG[k]);HG[k]=HG[k]*(1-w)+(y-3*(1-sstep(13.5,20.5,Math.hypot(x-COVE.O.x,z-COVE.O.z))))*w}}
  if(PIT){PIT.H0=HG.slice();for(let gj=0;gj<GN;gj++)for(let gi=0;gi<GN;gi++){const x=G0+gi*GC,z=G0+gj*GC,k=gj*GN+gi,d=Math.hypot(x-PIT.x,z-PIT.z);if(d<16){const w=1-sstep(13.2,14.8,d);HG[k]=HG[k]*(1-w)+(PIT.y-40)*w;LG[k]=w}}}
  out.forEach(p=>{p.y=hpAt(p.t)+1.2});{const a=out[0],b=out[1],k=5/Math.hypot(b.x-a.x,b.z-a.z);a.x+=(b.x-a.x)*k;a.z+=(b.z-a.z)*k;a.y-=1.2} /* sense casella: qui juga aterra a les primeres fustes */out[n-1].y=SUM-1.2+1.6;
  return out;
}
/* ---------- Textures ---------- */
/* k: punts de debò per cada punt del dibuix. Els dibuixos de fins a 512 es pinten al doble (les coordenades no canvien); els que es fan punt a punt (createImageData) han de passar k=1 */
function canvasTex(w,h,draw,k){k=k||(Math.min(w,h)>95&&Math.max(w,h)<513?2:1);const c=document.createElement('canvas'),g=c.getContext('2d');c.width=w*k;c.height=h*k;g.scale(k,k);draw(g,w,h);const t=new (T().CanvasTexture)(c);t.colorSpace=T().SRGBColorSpace;t.anisotropy=4;return t}
/* icones pròpies de les caselles: formes planes amb vora, dibuixades en un quadre de 100×100 */
const elp=(x,y,a,b=a)=>`M${x-a} ${y}a${a} ${b} 0 1 0 ${2*a} 0a${a} ${b} 0 1 0 ${-2*a} 0Z`;
const ICON={
  up:[['#ffffff','M50 4L80 38H62V56H38V38H20Z'],['#ffd166',elp(50,68,34,10)],['#ff5a5f',elp(50,66,24,6)]],
  mono:[['#3d3d4a',elp(21,42,10)+elp(79,42,10)+elp(50,42,30,32)],['#e0ac8a',elp(39,36,12,13)+elp(61,36,12,13)+elp(50,56,23,16)],['#1f2d3d',elp(41,38,4,5.5)+elp(59,38,4,5.5)+elp(45,51,2.4)+elp(55,51,2.4)+'M34 60q16 10 32 0-16 15-32 0Z'],['#26262f','M24 28q12-9 24 0M52 28q12-9 24 0']],
  VS:[['#eef3f8','M14 12l14 3 46 50-9 9-48-48Z'],['#eef3f8','M86 12l-14 3-46 50 9 9 48-48Z'],['#ffc93c','M54 74l20-20 7 7-5 6 12 12-8 8-12-12-7 6ZM46 74L26 54l-7 7 5 6-12 12 8 8 12-12 7 6Z']],
  /* un de gros contra tres de petits */
  TOTS:[['#ffd166','M26 62Q28 38 50 38T74 62Z'+elp(50,22,17)],['#ffffff','M4 96q2-19 15-19t15 19Z'+elp(19,70,9)+'M35 96q2-19 15-19t15 19Z'+elp(50,70,9)+'M66 96q2-19 15-19t15 19Z'+elp(81,70,9)]],
  '?':[['#fff3b0','M50 2l5 13 14 1-11 9 4 13-12-7-12 7 4-13-11-9 14-1Z'],['#a8642f','M14 56h72v28a6 6 0 0 1-6 6H20a6 6 0 0 1-6-6Z'],['#cf8646','M14 56q0-24 36-24t36 24Z'],['#ffc93c','M41 48h18v22H41Z'],['#1f2d3d',elp(50,56,3.6)+'M48 57h4v8h-4Z']],
  LIMO:[['#ffd24a','M4 64V48q1-7 10-8l10-2 9-14h38l12 14 10 3q5 2 4 9v14Z'],['#c8f0ff','M29 40l8-11h11v11ZM52 29h16l8 11H52Z'],['#2a3342',elp(24,66,11)+elp(76,66,11)],['#ffffff',elp(24,66,4.5)+elp(76,66,4.5)]],
  ARC:[['#ff4d4d','M4 78A46 46 0 0 1 96 78H87A37 37 0 0 0 13 78Z'],['#ffd23a','M13 78A37 37 0 0 1 87 78H78A28 28 0 0 0 22 78Z'],['#4ecb5c','M22 78A28 28 0 0 1 78 78H69A19 19 0 0 0 31 78Z'],['#3f8ff0','M31 78A19 19 0 0 1 69 78H60A10 10 0 0 0 40 78Z'],['#ffffff',elp(14,80,13,9)+elp(86,80,13,9)]],
  BRUIXA:[['#2d1650','M6 74q44-18 88 0 4 10-8 13-36 9-72 0-12-3-8-13Z'],['#7c43c4','M25 70L46 10q14-3 25 12l-12 2 16 46q-25-10-50 0Z'],['#ff9f1c','M29 58q21-8 42 0l4 12q-25-10-50 0Z'],['#fff3b0','M44 57h13v11H44Z']],
  OVNI:[['#fff0a0','M34 56L16 94H84L66 56Z'],['#c8f4ff','M30 38q0-28 20-28t20 28Z'],['#e8edf4',elp(50,46,42,14)],['#ff5a5f',elp(22,46,5)+elp(78,46,5)],['#ffc93c',elp(50,51,5.5)]],
  FERES:[['#e8862a',elp(50,66,21,18)+elp(24,40,8.5,10.5)+elp(41,25,8.5,10.5)+elp(59,25,8.5,10.5)+elp(76,40,8.5,10.5)]],
  LIANA:[['#b7ec6a','M42 2h14q10 20 2 36t10 56H54q-18-30-8-54T42 2Z'],['#5fb83c','M55 30q24-18 38 2-20 14-38-2ZM47 52Q22 36 8 54q20 16 39-2ZM60 78q18-16 32 0-14 14-32 0Z']],
  PRECIPICI:[['#1f2d3d',elp(86,18,9)],['#4d5870','M16 54L60 18q16-4 19 12 1 12-6 18L34 78Q12 76 16 54Z'],['#e8b33c','M52 24l20 27-8 6L44 31Z'],['#b97a3f',elp(38,74,18)],['#ffc93c',elp(38,74,6)]],
  OGRE:[['#86b84a','M25 46L2 24q0 30 22 34ZM75 46l23-22q0 30-22 34Z'+elp(50,52,31,34)],['#ffffff',elp(38,44,8)+elp(62,44,8)],['#1f2d3d',elp(40,45,3.4)+elp(60,45,3.4)],['#8a3b22','M24 32l24 6-2 7-24-6ZM76 32l-24 6 2 7 24-6Z'],['#6f9a3a',elp(50,56,10,7.5)],['#4a1620','M32 68q18 8 36 0-4 12-18 12T32 68Z'],['#fff3d1','M34 72l4-14 6 15ZM66 72l-4-14-6 15Z']],
  GO:[['#8a5230','M18 6h9v88h-9Z'],['#ff5a5f','M27 10h60L74 29l13 19H27Z'],['#ffffff','M27 24h50v10H27Z']]
};
function drawIcon(g,k,x,y,s){g.save();g.translate(x-s/2,y-s/2);g.scale(s/100,s/100);g.lineJoin='round';g.lineCap='round';
  for(const [,d] of ICON[k]){g.lineWidth=11;g.strokeStyle='#1f2d3d';g.stroke(new Path2D(d))}for(const [c,d] of ICON[k]){const p=new Path2D(d);g.lineWidth=4.5;g.strokeStyle='#1f2d3d';g.stroke(p);g.fillStyle=c;g.fill(p)}g.restore()}
const TTX={}; /* les caselles repetides comparteixen dibuix */
function tileTex(label,fill){const id=label+'|'+fill;
  return TTX[id]||(TTX[id]=canvasTex(256,256,(g,w,h)=>{
    /* disc amb volum: més clar al mig i un cercle enfonsat a la vora */
    const c=new (T().Color)(fill),lt='#'+c.clone().lerp(new (T().Color)(0xffffff),.28).getHexString(),dk='#'+c.clone().lerp(new (T().Color)(0x1a1020),.16).getHexString(),gr=g.createRadialGradient(112,96,10,128,128,140);gr.addColorStop(0,lt);gr.addColorStop(.6,fill);gr.addColorStop(1,dk);g.fillStyle=gr;g.fillRect(0,0,w,h);
    g.beginPath();g.arc(128,128,108,0,7);g.lineWidth=6;g.strokeStyle='rgba(255,255,255,.65)';g.stroke();
    if(!label){/* casella normal: una flor de sorra ben suau, sense cap número */g.fillStyle='rgba(205,160,85,.3)';for(let k=0;k<8;k++){g.save();g.translate(128,128);g.rotate(k*Math.PI/4);g.beginPath();g.ellipse(0,-46,15,30,0,0,7);g.fill();g.restore()}g.beginPath();g.arc(128,128,13,0,7);g.fill();return}
    const n=/^([+−])(\d+)$/.exec(label),jump={LIMO:'+10',ARC:'−10'}[label],txt=n?label:jump,ic=n?(n[1]==='+'?'up':'mono'):ICON[label]?label:null;
    if(ic)drawIcon(g,ic,128,txt?100:128,txt?124:158);
    if(txt||!ic){const s=txt||label,fs=ic?76:s.length<3?112:60;g.font=`bold ${fs}px "Titols", Arial Black, sans-serif`;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=14;g.strokeStyle='#1f2d3d';const y=ic?200:136;g.strokeText(s,128,y);g.fillStyle='#fff';g.fillText(s,128,y)}
  }));
}
function blobTex(){return canvasTex(128,128,(g)=>{const r=g.createRadialGradient(64,64,4,64,64,62);r.addColorStop(0,'rgba(0,0,0,.45)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,128,128)})}
function fallTex(){const t=canvasTex(64,256,(g,w,h)=>{const gr=g.createLinearGradient(0,0,w,0);gr.addColorStop(0,'#7fe0f0');gr.addColorStop(.5,'#e6fbff');gr.addColorStop(1,'#5fd0e6');g.fillStyle=gr;g.fillRect(0,0,w,h);for(let y=0;y<h;y+=24){g.fillStyle='rgba(255,255,255,.8)';g.fillRect(8+(y%48?24:0),y,14,12)}});t.wrapS=t.wrapT=T().RepeatWrapping;return t}

/* ---------- Escena ---------- */
let R,S,C,root,players=[],ocean,sky,fallTexs=[],smokes=[],clouds=[],active=null,gates=[],anims=[];
const parts=[],tileMeshes=[];let LAYOUT_TYPES='';
const cam={shake:0,oa:0,os:.3,od:60,oh:30,oc:null,pos:null,look:null,tpos:null,tlook:null,orbit:0,mode:'over'};
/* pisos: platja, jungla, riu, coves, volcà */
const GROUND=[0xf4d48c,0x2f7d3a,0x86d36b,0x4f5566,0x2e2424];
const CLIFF=[0xc9a46a,0x7a5a3a,0x8d8f86,0x35394a,0x5a1e12];
const M=(c,o)=>new (T().MeshStandardMaterial)(Object.assign({color:c,flatShading:false,roughness:.85},o||{}));

/* ---------- Textures del terreny ---------- */
/* colors per zona: [clar, fosc, roca, camí] */
const ZPAL=[[0xf6dc9c,0xe9c178,0xcfb384,0xd9b273],[0x86c43a,0x55a02c,0xb89a72,0xcfa866],[0xbdb2a6,0x9c9492,0x8f8783,0xc4b59c]]; /* zona 3: muntanya de roca grisa */
const GTONE=ZPAL.map(z=>[z[0],z[1]]),CTONE=ZPAL.map(z=>[z[2],z[2]]);
function zoneMix(x,z,c,c2,i){/* color segons la zona, amb transició suau */
  const p=zoneP(x,z);let k=0;for(let q=1;q<ZS.length;q++)if(p>=ZS[q])k=q;
  const nx=k+1<ZS.length?ZS[k+1]:1e9,f=sstep(nx-1.2,nx+.3,p);c.setHex(ZPAL[k][i]);if(f>0&&k<4)c.lerp(c2.setHex(ZPAL[k+1][i]),f);return c}
/* soroll suau repetible (32 cel·les) en una textura: molt més barat que calcular-lo a cada píxel */
function noiseTex(){const THREE=T(),n=256,d=new Uint8Array(n*n*4),f=t=>t*t*(3-2*t);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const a=x/8,b=y/8,i=a|0,j=b|0,u=f(a-i),v=f(b-j),h=(p,q)=>hash2(p%32+50,q%32+90),k=(y*n+x)*4;for(let c=0;c<4;c++){const g=(p,q)=>h(p+c*11,q+c*7);d[k+c]=255*((g(i,j)*(1-u)+g(i+1,j)*u)*(1-v)+(g(i,j+1)*(1-u)+g(i+1,j+1)*u)*v)}}
  const t=new THREE.DataTexture(d,n,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=2;t.needsUpdate=true;return t}
const cellOf=(x,z)=>Math.floor((x+500)/170)*10+Math.floor((z+500)/170);
/* colors fixos ja convertits: només es llegeixen */
const HXC=new Map(),HX=h=>{let c=HXC.get(h);if(!c)HXC.set(h,c=new (T().Color)(h));return c};
/* detall fi del terra, vist de prop: R = brins d'herba, G = gra de roca i sorra. Es repeteix cada 16 unitats; de lluny les versions petites el deixen pla */
function detallTex(){const THREE=T(),n=512,c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d',{willReadFrequently:true});let q=0;const r=(a,b)=>a+(b-a)*hash2(++q%977+3,(q/977|0)+11);
  g.fillStyle='#808080';g.fillRect(0,0,n,n);g.lineCap='round';
  for(let i=0;i<4200;i++){const x=r(0,n),y=r(0,n),l=r(9,24),d=r(-8,8),v=r(0,1);g.strokeStyle=v<.5?'rgba(40,40,40,.34)':'rgba(225,225,225,.34)';g.lineWidth=r(1.1,2.5);for(const ox of[0,x<32?n:x>n-32?-n:0])for(const oy of[0,y<32?n:y>n-32?-n:0]){g.beginPath();g.moveTo(x+ox,y+oy);g.quadraticCurveTo(x+ox+d*.2,y+oy-l*.6,x+ox+d,y+oy-l);g.stroke()}}
  const D=g.getImageData(0,0,n,n).data,f=t=>t*t*(3-2*t),vn=(x,y,p,s)=>{const a=x*p/n,b=y*p/n,i=a|0,j=b|0,u=f(a-i),v=f(b-j),h=(k,l)=>hash2(k%p+s,l%p+s*3);return(h(i,j)*(1-u)+h(i+1,j)*u)*(1-v)+(h(i,j+1)*(1-u)+h(i+1,j+1)*u)*v};
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)D[(y*n+x)*4+1]=255*(.3*vn(x,y,24,7)+.35*vn(x,y,72,19)+.35*vn(x,y,200,31));
  const t=new THREE.DataTexture(new Uint8Array(D.buffer),n,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t}
async function terrain(br){
  const THREE=T(),g=new THREE.PlaneGeometry(840,840,420,420);g.rotateX(-Math.PI/2);
  const pos=g.attributes.position;
  for(let i=0;i<pos.count;i++)pos.setY(i,H(pos.getX(i),pos.getZ(i)));
  g.computeVertexNormals();
  const n=g.attributes.normal,col=new Float32Array(pos.count*3),c=new THREE.Color(),c2=new THREE.Color(),cc=new THREE.Color(),c3=new THREE.Color();
  for(let i=0;i<pos.count;i++){if(i%2105===0)await br();
    const x=pos.getX(i),z=pos.getZ(i),y=pos.getY(i),r=Math.hypot(x,z),ny=n.getY(i),u=r/coastAt(x,z);
    const v=fbm(x*.02,z*.02,2)*.25+.5,zk=zoneAt(x,z);
    zoneMix(x,z,cc,c3,0);zoneMix(x,z,c,c3,1);c.lerp(cc,v);
    /* clapes de color (prats, molsa, cendra) */
    /* la platja només a tocar del mar: terra endins, prat */
    if(zk===0){c.lerp(HX(0x5fae3c),sstep(.9,.82,u)*.97);c.lerp(HX(0x7cc046),sstep(.4,.62,v)*sstep(.9,.82,u)*.7)}
    /* roca als pendents, amb estrats */
    const steep=sstep(.86,.6,ny)*(zk===0&&u<.86?.25:1);
    if(steep>0){zoneMix(x,z,cc,c3,2);cc.multiplyScalar(.95);c.lerp(cc,steep)}
    /* ombra a la base dels penya-segats */
    {let up=0;for(const [dx,dz] of[[4,0],[-4,0],[0,4],[0,-4]])up=Math.max(up,H(x+dx,z+dz)-y);if(up>3)c.multiplyScalar(1-.1*sstep(3,12,up)*(1-steep))}
    /* vores del camí: terra trepitjada */
    const rd=roadD(x,z);if(rd<7.5){zoneMix(x,z,cc,c3,3);cc.multiplyScalar(.85);c.lerp(cc,(1-sstep(5,7.5,rd))*.4*(1-steep))}
    /* forat de la liana */
    if(LG){const lw=gs(LG,x,z);if(lw>0)c.lerp(HX(0x2a1d14),lw*.9)}
    /* platja i fons marí */
    if(u>.9||(y<1.4&&(zk||u>.84))){const k=Math.max(sstep(.9,.96,u),sstep(1.4,.2,y));c.lerp(HX(0xf3d79a),k*.9)}
    if(y<.3)c.lerp(HX(0xd6b47c),sstep(.3,-1.2,y));
    if(y<-1.5&&u>.8)c.lerp(HX(0x7fd0c4),sstep(-1.5,-7,y)*.75);
    /* clapes naturals: herba alta, terra nua i prats; i el volcà per capes (cendra a dalt, colades fosques) */
    {const p2=fbm(x*.045+7,z*.045-3,3),p3=fbm(x*.12+1,z*.12,2);
      if(zk===1&&u<.9){if(p2>.22)c.lerp(HX(0x3a8a2c),Math.min(1,(p2-.22)*3)*.6);else if(p2<-.3)c.lerp(HX(0xa8925e),Math.min(1,(-.3-p2)*4)*.5);if(p3>.35)c.lerp(HX(0xc9d86a),.25)}
      if(zk===0&&u<.86&&p2>.25)c.lerp(HX(0x449637),Math.min(1,(p2-.25)*3)*.45);
      if(zk===2){c.lerp(HX(0xc9c4ba),sstep(55,90,y)*.5);if(p2>.25&&y<45)c.lerp(HX(0x7a9a56),Math.min(1,(p2-.25)*3)*.45);const rd=1-Math.abs(fbm(x*.03+3,z*.03-8,3));if(rd>.82)c.lerp(HX(0x5d5852),Math.min(1,(rd-.82)*5)*.6)}}
    /* cala del pop: sorra, més fosca i molla a tocar de la bassa */
    if(inCove(x,z,42)){const k=1-sstep(26,34,coveD(x,z)+fbm(x*.1,z*.1,2)*6);c.lerp(HX(0xf3d79a),k*.95*(1-steep*.6));c.lerp(HX(0xc99f63),k*(1-sstep(18,25,Math.hypot(x-COVE.O.x,z-COVE.O.z)))*.8)}
    col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b;
  }
  g.setAttribute('color',new THREE.BufferAttribute(col,3));
  const mat=TERR_MAT=new THREE.MeshLambertMaterial({vertexColors:true}); /* mat: sense brillantor es veu igual i costa menys */
  mat.onBeforeCompile=sh=>{sh.uniforms.nz={value:noiseTex()};sh.uniforms.dt={value:detallTex()};
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;varying vec3 vWN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWP=(modelMatrix*vec4(position,1.)).xyz;vWN=normalize(mat3(modelMatrix)*normal);');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;varying vec3 vWN;float rk=0.;vec3 tilt=vec3(0.);uniform sampler2D nz,dt;').replace('#include <color_fragment>',`#include <color_fragment>
      float stp=1.-smoothstep(.5,.82,vWN.y);
      {vec2 q=vWP.xz;vec4 a1=texture2D(nz,q*(.38/32.));vec2 a3=texture2D(nz,q*(.09/32.)+.12).rg;float n1=a1.r,n3=a3.r;vec2 dd=texture2D(dt,q/16.).rg;
      diffuseColor.rgb*=.9+.1*n1+.16*n3;
      float gr=smoothstep(.02,.12,diffuseColor.g-max(diffuseColor.r,diffuseColor.b));
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.14,1.1,.85),gr*smoothstep(.5,.8,a1.g));
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.8,.88,.82),gr*smoothstep(.5,.85,a1.b));
      diffuseColor.rgb*=1.+mix((dd.g-.5)*.5,(dd.r-.5)*.75,gr); /* brins a l'herba, gra a la roca i la sorra */
      /* roca: lloses planes, cadascuna amb el seu to i la seva inclinació, i esquerda fosca */
      float mx=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)),mn=min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b));
      rk=(1.-smoothstep(.2,.36,(mx-mn)/max(mx,.001)))*step(1.,vWP.y);
      /* roca: un sol to amb taques suaus, sense peces */
      if(rk>.01)diffuseColor.rgb*=mix(1.,.94+.12*a3.g,rk);}
      float band=sin(vWP.y*.9+sin(vWP.x*.11)*1.2+sin(vWP.z*.09)*1.2);
      diffuseColor.rgb*=mix(1.,1.1+.04*band,stp); /* penya-segats: una mica més clars (reben menys llum) perquè lliguin amb la resta de la roca */
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.12,smoothstep(.86,.95,vWN.y)*(1.-smoothstep(.95,1.,vWN.y)));`).replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(normal+mat3(viewMatrix)*tilt);')};
  const tg=new THREE.Group();
  {const ix=g.index.array,out={},far=k=>{const x=pos.getX(k),z=pos.getZ(k);return Math.hypot(x,z)/coastAt(x,z)>1.12};for(let i=0;i<ix.length;i+=3)if(!far(ix[i])||!far(ix[i+1])||!far(ix[i+2]))(out[cellOf(pos.getX(ix[i]),pos.getZ(ix[i]))]||=[]).push(ix[i],ix[i+1],ix[i+2]);
    /* versió de lluny: la graella de dos en dos. Els punts que comparteixen dos trossos no es toquen mai: així no s'obren esquerdes */
    const own=new Int32Array(pos.count).fill(-1),lk=new Uint8Array(pos.count);{let id=0;for(const k in out){for(const j of out[k]){if(own[j]>=0&&own[j]!==id)lk[j]=1;own[j]=id}id++}}
    const thin=(L,st)=>{const r=j=>{if(lk[j])return j;const x=j%421,z=(j-x)/421;return Math.min(420,Math.round(z/st)*st)*421+Math.min(420,Math.round(x/st)*st)},o=[];for(let i=0;i<L.length;i+=3){const a=r(L[i]),b=r(L[i+1]),c=r(L[i+2]);if(a!==b&&b!==c&&a!==c)o.push(a,b,c)}return o};
    for(const k in out){const q=new THREE.BufferGeometry(),bb=new THREE.Box3(),pa=pos.array,mn=bb.min,mx=bb.max;for(const n in g.attributes)q.setAttribute(n,g.attributes[n]);q.setIndex(out[k]);for(const j of out[k]){const X=pa[j*3],Y=pa[j*3+1],Z=pa[j*3+2];if(X<mn.x)mn.x=X;if(X>mx.x)mx.x=X;if(Y<mn.y)mn.y=Y;if(Y>mx.y)mx.y=Y;if(Z<mn.z)mn.z=Z;if(Z>mx.z)mx.z=Z}q.boundingSphere=bb.getBoundingSphere(new THREE.Sphere());Lod.pack(q,out[k],[[.6,thin(out[k],2)],[2.2,thin(out[k],4)]]);
      const m=new THREE.Mesh(q,mat);Lod.hook(m);m.receiveShadow=true;m.matrixAutoUpdate=false;tg.add(m)}}
  return tg;
}
/* gespa i flors amb instàncies. THIN: les mates que, de lluny, es dibuixen de mica en mica més clares (no es nota i estalvia molta feina) */
const THIN=[];
const thinGrass=p=>THIN.forEach(([m,n,far])=>{const s=m.boundingSphere,d=p.distanceTo(s.center)-s.radius;if(far){m.visible=d<far;return}m.count=Math.ceil(n*thinK(d))}),thinK=d=>Math.max(.4,Math.min(1,1-(d-110)/350)),GRASS=new Set();
function grass(){
  const THREE=T(),g=new THREE.Group(),d=new THREE.Object3D(),c=new THREE.Color();let s=91;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647};
  const G=[],B=[];
  const good=(x,z,m)=>roadD(x,z)>m&&slope(x,z)<.6&&H(x,z)>1.5&&!(PIT&&Math.hypot(x-PIT.x,z-PIT.z)<20)&&Math.hypot(x,z)/coastR(Math.atan2(z,x))<.86;
  /* mates de gespa, més a prop del camí, que és on mira la càmera */
  for(let t=0;t<26000&&G.length<3800;t++){const x=(rnd()-.5)*780,z=(rnd()-.5)*560;if(!good(x,z,6.5))continue;const b=zoneAt(x,z);if(b===0||b===2&&(rnd()<.85||H(x,z)>40))continue;if(roadD(x,z)>40&&rnd()<.6)continue;G.push([x,z])}
  /* flors en clapes d'un o dos colors, com parterres */
  const FC=[0xff4f6d,0xffc22e,0xffffff,0xff7fc0,0xb06bff,0xff8a2a];
  for(let t=0;t<4000&&B.length<2600;t++){const x=(rnd()-.5)*780,z=(rnd()-.5)*560;if(!good(x,z,7)||roadD(x,z)>34)continue;const b=zoneAt(x,z);if(b===2&&(H(x,z)>34||rnd()<.6))continue;
    const a=Math.floor(rnd()*6),b2=rnd()<.5?2:Math.floor(rnd()*6),R0=2+rnd()*3.5;for(let k=0,n=10+rnd()*14;k<n;k++){const an=rnd()*6.28,r=Math.sqrt(rnd())*R0,fx=x+Math.cos(an)*r,fz=z+Math.sin(an)*r;if(good(fx,fz,6.4))B.push([fx,fz,FC[rnd()<.7?a:b2]])}}
  const blades=n=>{const p=[];for(let i=0;i<n;i++){const a=i/n*6.283,w=.2,l=.55,cx=Math.cos(a),sz=Math.sin(a);p.push(-sz*w,0,cx*w,sz*w,0,-cx*w,cx*l,1.5+(i%2)*.5,sz*l);p.push(...p.slice(-9,-6),...p.slice(-3),...p.slice(-6,-3))}const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(p,3));const nn=new Float32Array(p.length);for(let i=1;i<nn.length;i+=3)nn[i]=1;q.setAttribute('normal',new THREE.BufferAttribute(nn,3));return q};
  const put=(geo,all,mat,f,thin)=>{const by={};all.forEach(e=>inCove(e[0],e[1],31)||(by[Math.floor((e[0]+500)/85)*20+Math.floor((e[1]+500)/85)]||=[]).push(e));for(const q in by)put1(geo,by[q],mat,f,thin)},put1=(geo,list,mat,f,thin)=>{const im=new THREE.InstancedMesh(geo,mat,list.length);list.forEach((e,k)=>{f(e,k);d.updateMatrix();im.setMatrixAt(k,d.matrix);im.setColorAt(k,c)});im.receiveShadow=true;im.matrixAutoUpdate=false;im.computeBoundingSphere();if(thin)THIN.push([im,list.length,thin>1&&thin]);GRASS.add(im);g.add(im)};
  const gm=new THREE.MeshLambertMaterial();
  put(blades(6),G,gm,([x,z])=>{const q=1+rnd()*1.1;d.position.set(x,H(x,z)-.1,z);d.rotation.set(0,rnd()*6,0);d.scale.set(q,q*(.8+rnd()*.5),q);c.setHex([0x6fb02c,0x8cc63c,0x4f9427,0xa4cf48][Math.floor(rnd()*4)])},420);
  B.forEach(e=>e.push(.8+rnd()*.7));
  put(blades(4),B,gm,([x,z,,q])=>{d.position.set(x,H(x,z)-.1,z);d.rotation.set(0,x*9,0);d.scale.set(q*.9,q*.8,q*.9);c.setHex(0x4f9a30)},260);
  /* flor: copa oberta de sis pètals amb el cor groc */
  const fp=[],fc=[];for(let i=0;i<6;i++){const a=i/6*6.283,w=.42,x=Math.cos(a),z=Math.sin(a);const v=[[0,0,0],[x*.5-z*w*.6,.22,z*.5+x*w*.6],[x*.95,.3,z*.95],[0,0,0],[x*.95,.3,z*.95],[x*.5+z*w*.6,.22,z*.5-x*w*.6]];v.forEach(q=>{fp.push(...q);fc.push(1,1,1)})}
  for(let i=0;i<4;i++){const a=i/4*6.283,b=(i+1)/4*6.283;[[0,.34,0],[Math.cos(b)*.24,.14,Math.sin(b)*.24],[Math.cos(a)*.24,.14,Math.sin(a)*.24]].forEach(q=>{fp.push(...q);fc.push(1,.75,.1)})}
  const fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.Float32BufferAttribute(fp,3));fg.setAttribute('color',new THREE.Float32BufferAttribute(fc,3));{const nn=new Float32Array(fp.length);for(let i=1;i<nn.length;i+=3)nn[i]=1;fg.setAttribute('normal',new THREE.BufferAttribute(nn,3))}
  put(fg,B,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}),([x,z,col,q])=>{d.position.set(x,H(x,z)+1.15*q,z);d.rotation.set((rnd()-.5)*.7,rnd()*6,(rnd()-.5)*.7);d.scale.setScalar(q);c.setHex(col)});
  /* prat de la sortida: mates espesses de brins corbats, fosques a la base i clares a la punta, que el vent mou (ho fa la targeta gràfica) */
  {const L=[],p=[],cl=[],n=8;for(let i=0;i<n;i++){const a=i/n*6.283+(i%2)*.35,ca=Math.cos(a),sa=Math.sin(a),h=1.25+(i*5%4)*.28,o=.18+(i%3)*.16,w=.21,lean=.4+(i*3%5)*.13;
      const q=(t,k)=>[ca*(o+lean*t*t)-sa*w*k,h*t,sa*(o+lean*t*t)+ca*w*k],A=q(0,-1),B=q(0,1),D=q(.55,.75),E=q(.55,-.75),F=q(1,0);
      [[A,B,D],[A,D,E],[E,D,F]].forEach(tr=>tr.forEach(v=>{p.push(...v);const k=v[1]/h;cl.push(.62+.62*k,.72+.42*k,.6+.3*k)}))}
    const tg=new THREE.BufferGeometry();tg.setAttribute('position',new THREE.Float32BufferAttribute(p,3));tg.setAttribute('color',new THREE.Float32BufferAttribute(cl,3));{const nn=new Float32Array(p.length);for(let i=1;i<nn.length;i+=3)nn[i]=1;tg.setAttribute('normal',new THREE.BufferAttribute(nn,3))}
    let nr=0,fr=0;for(let t=0;t<160000&&(nr<11000||fr<3500);t++){const x=(rnd()-.5)*780,z=(rnd()-.5)*560,rd=roadD(x,z);if(rd<18?nr>=11000:fr>=3500)continue;if(rd<6.3||zoneAt(x,z)!==0||!good(x,z,6.3))continue;
      if(fbm(x*.09+3,z*.09,2)+rnd()*.6<.3)continue;if(rd<18)nr++;else fr++;L.push([x,z])}
    const m=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
    m.onBeforeCompile=sh=>{sh.uniforms.sT=SWAY_T;sh.vertexShader='uniform float sT;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{vec3 ip=instanceMatrix[3].xyz;transformed.xz+=vec2(.13,.07)*sin(sT*1.7+ip.x*.13+ip.z*.09)*position.y*position.y;}');
      sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);')};
    put(tg,L,m,([x,z])=>{const q=.85+rnd()*.75;d.position.set(x,H(x,z)-.12,z);d.rotation.set(0,rnd()*6.28,0);d.scale.set(q*1.15,q*(.75+rnd()*.5),q*1.15);c.setHex([0x5fae3c,0x74bf45,0x4f9f38,0x86c94c][Math.floor(rnd()*4)])},1)}
  return g;
}
function slope(x,z){const e=1.5;return Math.hypot(H(x+e,z)-H(x-e,z),H(x,z+e)-H(x,z-e))/(2*e)}

/* cel amb degradat i halo de sol */
const SKYN={value:0}; /* 0 de dia, 1 cap al tard: els focs del final */
function skyDome(){
  const THREE=T(),mat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{nit:SKYN,nt:{value:noiseTex()},sun:{value:new THREE.Vector3(220,300,160).normalize()}},
    vertexShader:'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    /* núvols de conte: bancs de boles amb la vora neta, blancs a dalt i blavosos a baix */
    fragmentShader:`uniform vec3 sun;uniform float nit;uniform sampler2D nt;varying vec3 vP;
      vec3 fosc(vec3 c){float l=dot(c,vec3(.3,.5,.2));return mix(c,mix(vec3(.05,.06,.2),vec3(.36,.24,.5),pow(1.-clamp(vP.y*1.6,0.,1.),3.))*(.55+.75*l),nit);}
      float h1(float n){return fract(sin(n*127.1)*43758.5453);}
      vec4 bank(float a,float e,float N,float base,float sz,float seed){
        if(e<base-sz*.4||e>base+sz*1.05)return vec4(0.); /* fora de la franja d'aquest banc no hi pot haver cap núvol */
        /* vora de cotó: el soroll empeny els contorns, i les boles es fonen entre elles sense talls */
        vec2 t=vec2(a*N*.25,e/sz*.28+seed*.13);vec4 n1=textureLod(nt,t*.5,0.),n2=textureLod(nt,t*1.5+.37,0.);vec2 wq=(n1.rg-.5)*.34+(n2.rg-.5)*.17;
        float u=a*N,id=floor(u),d=-1.,sh=0.,sw=0.,ww;vec2 nq=vec2(0.);
        for(int k=-2;k<=2;k++){float i=mod(id+float(k)+N,N),env=.35+.65*smoothstep(.25,.75,.5+.5*sin(i/N*6.283*3.+seed)+.35*(h1(i+seed)-.5));
          float r=sz*env*(.55+.6*h1(i*1.7+seed)),cx=(id+float(k)+.5+(h1(i+seed*3.)-.5)*.7)/N*6.283;
          vec2 q=vec2(a*6.283-cx,e-base)+wq*r;q.y*=q.y<0.?3.:1.15;float m=1.-length(q)/r;d=max(d,m);ww=exp(m*7.);sw+=ww;nq+=ww*q/r;/* als de dalt (seed 4), que van solts, dues boles petites als costats: una de sola semblava un ou */if(seed==4.&&abs(q.x)<r*1.7&&abs(q.y)<r){float z=h1(i*2.3+seed),l=.5+.22*z,g=.72-.2*z;m=(1.-length(q-vec2(-.88*r,0.))/(r*l))*l;d=max(d,m);ww=exp(m*7.);sw+=ww;nq+=ww*(q-vec2(-.88*r,0.))/(r*l);m=(1.-length(q-vec2(.92*r,0.))/(r*g))*g;d=max(d,m);ww=exp(m*7.);sw+=ww;nq+=ww*(q-vec2(.92*r,0.))/(r*g);}}
        /* volum: cada bola es pinta com una bola de debò, amb la llum de dalt a l'esquerra */nq=nq/max(sw,1e-4)+(n1.ba-.5)*.5+(n2.ba-.5)*.25;sh=.14+.62*nq.y-.26*nq.x+.26*sqrt(max(0.,1.-dot(nq,nq)));return vec4(smoothstep(0.,.11,d),clamp(sh,0.,1.),d,1.);}
      void main(){if(vP.y<-.1){gl_FragColor=vec4(fosc(vec3(.6,.84,.93)),1.);return;} /* sota l'horitzó tot és d'un color, i el tapa el mar */
      float e=asin(clamp(vP.y,-1.,1.)),a=atan(vP.z,vP.x)/6.28318+.5,h=max(vP.y,0.);
      vec3 c=mix(vec3(.62,.85,.97),vec3(.1,.42,.86),pow(h,.5));
      float s=max(dot(vP,sun),0.);c+=vec3(1.,.85,.55)*(pow(s,90.)*.8+pow(s,8.)*.14);
      vec3 lo=vec3(.6,.75,.92),hi=vec3(1.,.99,.95);
      vec4 b=bank(a,e,22.,.3,.13,4.);c=mix(c,mix(lo,hi,smoothstep(.0,.55,b.y)),b.x*.9);
      b=bank(a,e,30.,.05,.24,1.);c=mix(c,mix(lo,hi,smoothstep(.1,.75,b.y))*.97,b.x*.95);
      b=bank(a,e,44.,.0,.13,7.);c=mix(c,mix(vec3(.74,.88,.96),hi,smoothstep(.1,.8,b.y)),b.x);
      c=mix(vec3(.6,.84,.93),c,smoothstep(-.1,.02,vP.y));gl_FragColor=vec4(fosc(c),1.);}`});
  const m=new THREE.Mesh(new THREE.SphereGeometry(2600,32,16),mat);m.renderOrder=1;return m; /* després del que és opac: només es pinta el cel que es veu */
}
function nearPath(x,z,d){return roadD(x,z)<d}
/* repartim decorats dins una zona, lluny del camí i del riu */
function scatterZ(zone,count,minPath,fn,seed,opt){
  opt=opt||{};let s=seed||7;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647};
  let n=0,tries=0;const hg=HG;if(COVE)HG=COVE.H0; /* amb el relleu d'abans de la cala: així la resta de l'illa queda igual */
  while(n<count&&tries<count*60){tries++;const x=(rnd()-.5)*800,z=(rnd()-.5)*560,u=Math.hypot(x,z)/coastR(Math.atan2(z,x));
    if(zoneAt(x,z)!==zone||roadD(x,z)<minPath)continue;
    if(opt.coast?(u<.86||u>1.02):(u>.92))continue;if(slope(x,z)>(opt.slope||.75))continue;if(Math.hypot(x,z)<(opt.rmin||0))continue;
    if(PIT&&Math.hypot(x-PIT.x,z-PIT.z)<20)continue;if(opt.maxY&&H(x,z)>opt.maxY)continue;
    (DECOR||root).add(fn(x,z,rnd));(Board3D._deco||=[]).push([fn.name,x,z]);n++}
  HG=hg;
}
const LP=(c,o)=>M(c,o); /* estil net i arrodonit, com un joc de Wii */
/* massa facetada (fulles o pedra) amb el degradat pintat als vèrtexs: clar i càlid a dalt, fosc i blavós a baix */
const LUMPS={};
/* fulles encavallades en gris (fosques al fons, clares a sobre): el color el posa cada arbre */
let FUL=null;function fullesTex(){if(FUL)return FUL;const THREE=T(),n=512,c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d',{willReadFrequently:true});let q=0;const r=(a,b)=>a+(b-a)*hash2(++q%977+5,(q/977|0)+23);
  g.fillStyle='#2c2c2c';g.fillRect(0,0,n,n);const N=1100;for(let i=0;i<N;i++){const x=r(0,n),y=r(0,n),l=r(20,34),a=r(0,6.283),v=Math.round(50+150*i/N+r(-22,30)),w=l*.36;
    for(const ox of[0,x<40?n:x>n-40?-n:0])for(const oy of[0,y<40?n:y>n-40?-n:0]){g.setTransform(Math.cos(a),Math.sin(a),-Math.sin(a),Math.cos(a),x+ox,y+oy);for(const s of[-1,1]){const k=v+s*16;g.fillStyle=`rgb(${k},${k},${k})`;g.beginPath();g.moveTo(-l/2,0);g.quadraticCurveTo(0,s*w,l/2,0);g.fill()}}}
  FUL=new THREE.DataTexture(new Uint8Array(g.getImageData(0,0,n,n).data.buffer),n,n);FUL.wrapS=FUL.wrapT=THREE.RepeatWrapping;FUL.magFilter=THREE.LinearFilter;FUL.minFilter=THREE.LinearMipmapLinearFilter;FUL.generateMipmaps=true;FUL.anisotropy=2;FUL.needsUpdate=true;return FUL}
/* material de fulles: la textura es projecta des del costat que mira cada cara (una sola lectura). k: repeticions per unitat */
const FMAT={};function fulla(k){if(FMAT[k])return FMAT[k];const m=FMAT[k]=new (T().MeshLambertMaterial)({vertexColors:true});m.customProgramCacheKey=()=>'fulla'+k;
  m.onBeforeCompile=sh=>{sh.uniforms.fu={value:fullesTex()};sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 fP,fN;').replace('#include <begin_vertex>','#include <begin_vertex>\nfP=(modelMatrix*vec4(position,1.)).xyz;fN=mat3(modelMatrix)*normal;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 fP,fN;uniform sampler2D fu;').replace('#include <color_fragment>',`#include <color_fragment>
      {vec3 w=abs(fN);vec2 q=w.y>w.x&&w.y>w.z?fP.xz:w.x>w.z?fP.zy:fP.xy;float l=texture2D(fu,q*${k.toFixed(3)}).r;diffuseColor.rgb*=mix(vec3(.5,.56,.62),vec3(1.5,1.42,1.12),l);}`)};return m}
/* mata de fulles: una bola per dins i puntes de fulla que en surten, perquè el contorn no sigui llis */
function fullaGeo(v,small){const key='F'+v+small;if(LUMPS[key])return LUMPS[key];const p=[],n=[],c=[],ix=[],W=small?7:9,L=small?4:6,M2=small?46:92,hw=small?.27:.2,f=(x,y,z)=>1+.1*Math.sin(x*5+v*2)*Math.cos(z*5-v)+.06*Math.sin(y*7+x*4+v),col=(y,e)=>{const t=sstep(-.85,.9,y);c.push((.46+.7*t)*e,(.56+.54*t)*e,(.7+.2*t)*e)};
  for(let i=0;i<=L;i++)for(let j=0;j<W;j++){const a=i/L*Math.PI,b=(j+(i%2)/2)/W*6.28318,x=Math.sin(a)*Math.cos(b),y=Math.cos(a),z=Math.sin(a)*Math.sin(b),r=f(x,y,z)*.97;p.push(x*r,y*r,z*r);n.push(x,y,z);col(y,.94)}
  for(let i=0;i<L;i++)for(let j=0;j<W;j++){const A=i*W+j,B=i*W+(j+1)%W,C=A+W,D=B+W;i%2?ix.push(A,B,D,A,D,C):ix.push(A,B,C,B,D,C)}
  for(let i=0;i<M2;i++){const y=1-2*(i+.5)/M2,q=Math.sqrt(1-y*y),a=i*2.4+v,N=[q*Math.cos(a),y,q*Math.sin(a)],U=[-Math.sin(a),0,Math.cos(a)],V=[y*Math.cos(a),-q,y*Math.sin(a)],r=f(...N),t=Math.sin(i*7.1)*.14,b=p.length/3;
    for(const[u,w,o]of[[-hw,-.06,.96],[hw,-.06,.96],[t,.3,1.16]]){for(let k=0;k<3;k++)p.push(N[k]*o*r+U[k]*u+V[k]*w);n.push(...N);col(y,o>1?1.14:.9)}ix.push(b,b+1,b+2)}
  const g=new (T().BufferGeometry)();g.setAttribute('position',new (T().Float32BufferAttribute)(p,3));g.setAttribute('normal',new (T().Float32BufferAttribute)(n,3));g.setAttribute('color',new (T().Float32BufferAttribute)(c,3));g.setIndex(ix);return LUMPS[key]=g}
function lumpGeo(v,stone,small){const key=(stone?'s':small?'m':'f')+v;if(LUMPS[key])return LUMPS[key];const THREE=T(),g=new THREE.IcosahedronGeometry(1,stone||small?1:2),p=g.attributes.position,c=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),q=n=>Math.round(n*40),h=hash2(q(x)*7+v*991,q(y)*131+q(z)*17),k=stone?.74+h*.42:.86+h*.24;p.setXYZ(i,x*k,(stone&&y<-.3?-.3:y)*k,z*k);
    const t=sstep(-.8,.9,y);c[i*3]=stone?.66+.42*t:.5+.72*t;c[i*3+1]=stone?.66+.4*t:.6+.52*t;c[i*3+2]=stone?.76+.24*t:.72+.2*t}
  g.setAttribute('color',new THREE.BufferAttribute(c,3));g.computeVertexNormals();return LUMPS[key]=g}
function lump(r,col,rnd,stone){const v=Math.floor(rnd()*4),m=new (T().Mesh)(stone?lumpGeo(v,stone):fullaGeo(v,r<4),M(col,stone?{flatShading:true,roughness:.95}:{roughness:.8,userData:{fulla:1}}));m.scale.setScalar(r);m.rotation.y=rnd()*6.28;m.castShadow=true;return m}
/* tronc corbat que s'eixampla a la base */
function trunk(h,r,col,lean){const THREE=T(),g=new THREE.CylinderGeometry(r*.6,r,h,7,4),p=g.attributes.position;for(let i=0;i<p.count;i++){const t=p.getY(i)/h+.5,f=1+Math.pow(1-t,4)*.9;p.setXYZ(i,p.getX(i)*f+t*t*lean,p.getY(i)+h/2,p.getZ(i)*f)}g.computeVertexNormals();const m=new THREE.Mesh(g,M(col,{flatShading:true,roughness:.95}));m.castShadow=true;return m}
function rock(x,z,rnd,col){const THREE=T(),g=new THREE.Group(),c=new THREE.Color(col||0x8d8f86);for(let i=0,n=2+Math.floor(rnd()*3);i<n;i++){const r=(i?1.2:2.6)+rnd()*1.8,m=lump(r,c.clone().multiplyScalar(.9+rnd()*.2).getHex(),rnd,true),a=rnd()*6.28;m.position.set(i?Math.cos(a)*3.2:0,r*.2,i?Math.sin(a)*3.2:0);m.scale.set(r*(1+rnd()*.4),r*(.75+rnd()*.4),r);g.add(m)}g.position.set(x,H(x,z),z);return g}
function tiki(x,z,rnd){const THREE=T(),g=new THREE.Group(),{Part,loft,tube,ball,ring,block,tone}=Fig.kit,TAU=Math.PI*2,P=Part(),bam=(x,y,z)=>Math.abs(Math.sin(y*2.4))<.12?'#8a6a2a':'#c9a24e';
  /* quatre pals de bambú una mica tortes */
  for(const [px,pz] of[[-2.5,-2.5],[2.5,-2.5],[-2.5,2.5],[2.5,2.5]])P.add(tube([[px,0,pz,.38],[px+.1,2.5,pz-.06,.34],[px-.05,5.2,pz+.05,.32]],{seg:8}),bam);
  /* teulada de palla amb serrell irregular i tres nivells */
  const fr=(a)=>1+.05*Math.sin(a*23)+.03*Math.sin(a*37);
  P.add(loft([[4.7,5.6,5.6],[5,5.8,5.8],[5.4,5,5],[6.8,3.2,3.2],[8.2,1.2,1.2],[8.7,.2,.2]],{seg:30,mod:fr}),(x,y)=>tone('#d9b45a',(y-4.7)*.05-.08+.06*Math.sin(Math.atan2(x,0.01+Math.abs(y))*40)));
  P.add(ring(4.2,.14,30),'#a07a32',[0,6.2,0],{r:[Math.PI/2,0,0]});
  /* barra de bambú amb taulell i tres cocos amb canyeta */
  P.add(block(5.4,.35,1.6,.12),'#8a5a2b',[0,2.05,2.4]);for(let k=-2;k<=2;k++)P.add(tube([[k*1.1,0,2.9,.3],[k*1.1,1.9,2.9,.3]],{seg:8}),bam);
  for(const k of[-1.6,0,1.5]){P.add(ball(12,10),'#6b4226',[k,2.6,2.3],{s:.42});P.add(tube([[k+.1,2.9,2.3,.04],[k+.25,3.5,2.2,.04]],{seg:4}),'#ff5a8a')}
  /* torxes als costats */
  for(const s of[-1,1]){P.add(tube([[s*3.6,0,3.4,.14],[s*3.6,3.6,3.4,.12]],{seg:6}),'#6b4226');P.add(ball(10,8),'#f0a02e',[s*3.6,3.95,3.4],{s:[.3,.45,.3]})}
  g.add(P.mesh());g.position.set(x,H(x,z),z);g.rotation.y=rnd()*6;return g}
function sandcastle(x,z,rnd){const THREE=T(),g=new THREE.Group(),{Part,loft,tube,ball,ring,block,tone}=Fig.kit,TAU=Math.PI*2,P=Part(),sd=(x,y,z)=>tone('#e8c98a',.06*Math.sin(x*5+z*4)-.04*(y<.5));
  /* muralla amb merlets, quatre torres rodones amb cucurulla i la del mig més alta, amb bandera */
  P.add(loft([[0,3,3],[1.4,2.8,2.8],[1.6,2.6,2.6]],{seg:4,sub:1}),sd,[0,0,0],{r:[0,Math.PI/4,0]});
  for(let k=0;k<12;k++){const t=k/12*4,sd2=Math.floor(t),u=t-sd2,cs=[[-1.9,-1.9],[1.9,-1.9],[1.9,1.9],[-1.9,1.9]],A=cs[sd2],B=cs[(sd2+1)%4];P.add(block(.5,.5,.5,.1),sd,[A[0]+(B[0]-A[0])*u,1.8,A[1]+(B[1]-A[1])*u])}
  for(const [px,pz] of[[-1.9,-1.9],[1.9,-1.9],[-1.9,1.9],[1.9,1.9]]){P.add(loft([[0,.85,.85],[2.6,.75,.75],[2.8,.88,.88],[3.1,.88,.88]],{seg:16}),sd,[px,0,pz]);P.add(loft([[3.1,.8,.8],[3.6,.55,.55],[4.4,.05,.05]],{seg:16}),sd,[px,0,pz])}
  P.add(loft([[1.4,1.2,1.2],[3.8,1.05,1.05],[4.1,1.2,1.2]],{seg:18}),sd);P.add(loft([[4.1,1.1,1.1],[4.9,.7,.7],[5.8,.05,.05]],{seg:18}),sd);
  P.add(block(.8,1.1,.3,.12),'#a8875a',[0,1.9,1.2]);P.add(tube([[0,5.6,0,.05],[0,7,0,.05]],{seg:4}),'#6b4226');P.add(tube([[0,6.9,0,.04],[.6,6.75,0,.22],[1.1,6.6,0,.04]],{seg:6,flat:.15}),'#ff5a5f');
  /* galleda i pala */
  P.add(loft([[0,.45,.45],[.9,.6,.6],[.95,.62,.62]],{seg:14}),'#2ec4b6',[3.6,0,1.4]);P.add(tube([[3,0,-2.6,.12],[4.2,.15,-2.2,.1]],{seg:5}),'#ffd23a');P.add(ball(10,6),'#ffd23a',[4.5,.12,-2.1],{s:[.45,.1,.35]});
  g.add(P.mesh());g.position.set(x,H(x,z),z);g.rotation.y=rnd()*6;return g}
function fern(x,z,rnd){const THREE=T(),g=new THREE.Group(),c=[0x2a9a4a,0x1f7a3c,0x3cb35c][Math.floor(rnd()*3)];
  for(let i=0;i<7;i++){const l=new THREE.Mesh(new THREE.ConeGeometry(.9,5.5,3,1),LP(c,{side:THREE.DoubleSide}));l.geometry.translate(0,2.75,0);l.scale.z=.25;l.rotation.z=1.05+rnd()*.3;l.rotation.y=i/7*Math.PI*2;const w=new THREE.Group();w.add(l);w.rotation.y=i/7*Math.PI*2;g.add(w)}
  g.position.set(x,H(x,z),z);g.scale.setScalar(.8+rnd()*.7);return g}
function totem(x,z,rnd){const THREE=T(),g=new THREE.Group(),{Part,loft,tube,ball,ring,block,tone}=Fig.kit,TAU=Math.PI*2,P=Part(),W=['#9a6233','#7c4a28','#b0733a'],D='#2a1a14';
  /* tres caps tallats en un tronc: cada un amb ulls grossos, nas, boca de dents i un color de pintura */
  const paint=['#2ec4b6','#e8434a','#ffd23a'];
  for(let i=0;i<3;i++){const y=i*2.7;P.add(loft([[y,1.45,1.35],[y+.3,1.5,1.4],[y+1.4,1.4,1.32],[y+2.5,1.48,1.38],[y+2.7,1.4,1.3]],{seg:20}),W[i]);
    P.add(ring(1.47,.12,24),paint[i],[0,y+2.55,0],{r:[Math.PI/2,0,0]});
    for(const s of[-.55,.55]){P.add(ball(12,10),'#fff1cc',[s,y+1.85,1.28],{s:[.42,.42,.2]});P.add(ball(10,8),D,[s,y+1.85,1.43],{s:[.2,.22,.1]});P.add(tube([[s-.4*Math.sign(s)*-1,y+2.3,1.3,.08],[s,y+2.42,1.38,.1],[s+.45*Math.sign(s),y+2.25,1.3,.06]],{seg:6}),D)}
    if(i===1)P.add(tube([[0,y+1.75,1.4,.22],[0,y+1.2,1.9,.28],[0,y+.95,1.55,.1]],{seg:10}),'#f0a02e');else P.add(ball(10,8),tone(W[i],-.15),[0,y+1.35,1.38],{s:[.26,.3,.25]});
    P.add(loft([[0,.55,.2],[.2,.6,.22],[.42,.55,.2]],{seg:16}),D,[0,y+.55,1.32],{s:[1.3,1,1]});for(let t=-2;t<=2;t++)P.add(block(.18,.22,.1,.03),'#fff1cc',[t*.22,y+.86,1.58])}
  /* ales pintades a dalt i un sol tallat al capdamunt */
  for(const s of[-1,1])P.add(tube([[s*1.3,7.4,0,.5],[s*2.6,7.9,0,.45],[s*3.6,8.6,0,.15]],{seg:8,flat:.35}),'#2ec4b6');
  P.add(loft([[8.1,1.3,1.2],[8.6,1.1,1],[9.2,.4,.4]],{seg:16}),'#ffd23a');
  g.add(P.mesh());g.position.set(x,H(x,z),z);g.lookAt(VC.x,H(x,z),VC.z);return g}
function ruin(x,z,rnd){const THREE=T(),g=new THREE.Group(),m=LP(0xa7a28e);
  for(let i=0;i<4;i++){const h=2+rnd()*7,c=new THREE.Mesh(new THREE.CylinderGeometry(.9,1,h,7),m);c.position.set((i%2)*6-3,h/2,Math.floor(i/2)*6-3);c.castShadow=true;g.add(c)}
  const lin=new THREE.Mesh(new THREE.BoxGeometry(8,1,2),m);lin.position.set(0,1,-3.5);lin.rotation.z=.25;g.add(lin);
  const moss=new THREE.Mesh(new THREE.IcosahedronGeometry(1.4,0),LP(0x2f8f3f));moss.position.set(3,1,3);g.add(moss);
  g.position.set(x,H(x,z)-.3,z);g.rotation.y=rnd()*6;return g}
function roundTree(x,z,rnd){const THREE=T(),g=new THREE.Group(),s=.85+rnd()*.6,ln=(rnd()-.5)*2;g.add(trunk(6,.75,0x7a5236,ln));
  const c=[[0x6fae34,0x86c23e],[0x7fb93a,0x98cc48],[0x549632,0x6eae3a],[0xe38a3c,0xf0a648]][Math.floor(rnd()*(rnd()<.88?3:4))];
  for(let i=0;i<6;i++){const a=i*1.25+rnd(),r=i?2.3+rnd()*.7:3.3,b=lump(r,c[i%2],rnd);b.scale.y*=.82;b.position.set(ln+(i?Math.cos(a)*2.6:0),i?6.6+(i%3)*1.1:8.8,i?Math.sin(a)*2.6:0);g.add(b)}
  g.position.set(x,H(x,z),z);g.scale.setScalar(s);return g}
/* arbre del prat: capçada per pisos, fosca i blavosa a baix i clara a dalt, amb cares grans */
function meadowTree(x,z,rnd){const THREE=T(),g=new THREE.Group(),s=.95+rnd()*.5,ln=(rnd()-.5)*2;g.add(trunk(6.5,.95,0x8a5c3a,ln));
  const c=[[0x3c8f45,0x5fae3c,0x93cf4e],[0x3a8a4c,0x55a544,0x82c455],[0x4a9a38,0x74b83c,0xa9d653]][Math.floor(rnd()*3)],o=rnd()*6;
  for(const [n,R0,y,r,k] of[[5,2.9,6.3,2.5,0],[5,2.1,8.5,2.6,1],[3,1,10.6,2.2,2]])for(let i=0;i<n;i++){const a=o+k*.6+i/n*6.283,q=r*(.9+rnd()*.25),b=lump(q,c[k],rnd);b.scale.y*=.86;b.position.set(ln+Math.cos(a)*R0,y+rnd()*.5,Math.sin(a)*R0);g.add(b)}
  {const b=lump(3.3,c[1],rnd);b.position.set(ln,8,0);g.add(b)}
  g.position.set(x,H(x,z),z);g.scale.setScalar(s);g._mt=1;return g}
/* arbre nou al lloc exacte d'un de vell: gasta els mateixos números a l'atzar que gastava el vell, així la resta del bosc no es mou */
const onHiHavia=old=>(x,z,rnd)=>{old(x,z,rnd);let q=Math.abs(Math.round(x*7919+z*10473))%2147483646+1;return meadowTree(x,z,()=>{q=(q*16807)%2147483647;return q/2147483647})};
/* xiprer: fus alt i facetat */
function pine(x,z,rnd){const THREE=T(),g=new THREE.Group(),s=.9+rnd()*.8;g.add(trunk(2.5,.5,0x6b4a30,0));const c=[0x2f7a4a,0x3a8a50,0x2a6d48][Math.floor(rnd()*3)];
  for(let i=0;i<3;i++){const b=lump(1,c,rnd);b.scale.set(2.1-i*.5,4.2-i*.5,2.1-i*.5);b.position.y=4.6+i*3;g.add(b)}g.position.set(x,H(x,z),z);g.scale.setScalar(s);return g}
function mine(x,z,rnd){const THREE=T(),g=new THREE.Group(),{Part,loft,tube,ball,ring,block,tone}=Fig.kit,TAU=Math.PI*2,P=Part(),wd='#8a5a2b';
  /* turó de roca amb boca de mina, bigues de fusta, fanal, vies i una vagoneta amb pedres */
  const h=new THREE.IcosahedronGeometry(9,3),q=h.attributes.position;for(let i=0;i<q.count;i++){const v=new THREE.Vector3().fromBufferAttribute(q,i),k=1+.08*Math.sin(v.x*.9)+.06*Math.sin(v.z*1.3+v.y);q.setXYZ(i,v.x*k,v.y*k*.75,v.z*k*.8)}h.computeVertexNormals();
  P.add(h,(x,y,z)=>y>5.5?'#6f9e4a':tone(Math.floor(y*.7)%2?'#8e94a4':'#7f8595',.04*Math.sin(x)),[0,2,0]);
  P.add(loft([[0,3.4,3.4],[.1,3.4,3.4]],{seg:20}),'#0b0b10',[0,0,7.1],{r:[Math.PI/2,0,0],s:[1,1,1]});
  for(const s of[-1,1])P.add(tube([[s*3.6,0,7.4,.4],[s*3.5,5.2,7.4,.36]],{seg:8}),wd);P.add(block(8.6,.8,.9,.2),wd,[0,5.1,7.4]);P.add(block(.6,.6,.5,.1),wd,[-2,4.4,7.6],{r:[0,0,.7]});P.add(block(.6,.6,.5,.1),wd,[2,4.4,7.6],{r:[0,0,-.7]});
  for(const s of[-1,1])P.add(block(.3,.25,10,.08),'#7b7b80',[s*1.1,.15,11]);for(let k=0;k<6;k++)P.add(block(3.2,.2,.5,.08),'#6b4226',[0,.05,7.5+k*1.6]);
  P.add(loft([[.5,1.3,.9],[1.9,1.6,1.1],[2,1.7,1.2]],{seg:4,sub:1}),'#5a5f6a',[0,0,13],{r:[0,Math.PI/4,0]});for(const [a,b] of[[-.5,.2],[.4,-.2],[0,.3]])P.add(ball(8,6),'#a7a9b4',[a,2,13+b],{s:.5});
  for(const s of[-1,1])for(const t of[-1,1])P.add(ring(.35,.1,14),'#2a2a30',[s*1.05,.45,13+t*.6],{r:[0,Math.PI/2,0]});
  g.add(P.mesh());
  const lamp=new THREE.Mesh(new THREE.SphereGeometry(.45,12,10),new THREE.MeshStandardMaterial({color:0xffd166,emissive:0xffb400,emissiveIntensity:2}));lamp.position.set(2.8,4.2,7.9);g.add(lamp);
  g.position.set(x,H(x,z)-1,z);g.lookAt(VC.x,H(x,z)-1,VC.z);g.rotateY(Math.PI);return g}
/* --- poblet: cases de colors, plaça amb font, parada de mercat i vilatans passejant --- */
function house(x,z,rnd,face){const THREE=T(),g=new THREE.Group(),w=6.4+rnd()*2.6,d=6+rnd()*2.5,h=5.2+rnd()*2.6;
  const walls=[0xe9a06a,0xf3d9a4,0xf7ead0,0xe58f78,0xf0c069,0xdfe3d2][Math.floor(rnd()*6)],shut=[0x2f7a5a,0x2c7f96,0x3f6fae,0x8a4a3a][Math.floor(rnd()*4)],roofC=[0xc95a34,0xd56a3c,0xb94e30][Math.floor(rnd()*3)],aw=[0xe5484d,0x2c9c8f,0xf0a02e][Math.floor(rnd()*3)];
  const B=(bw,bh,bd,c,px,py,pz,o)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(bw,bh,bd),M(c,o));m.position.set(px,py,pz);m.castShadow=true;m.receiveShadow=true;g.add(m);return m};
  B(w,h,d,walls,0,h/2,0);B(w+.4,.9,d+.4,0xb9aa94,0,.45,0);
  for(const sx of[-1,1])for(let k=0;k<4;k++)B(.75,.55,.2,0xcdbd9f,sx*(w/2-.28+(k%2)*.1),1.3+k*1.1,d/2+.05);
  /* teulada a dues aigües amb fileres de teules */
  const rh=h*.42,hw=w/2+.8,sl=Math.hypot(hw,rh),an=Math.atan2(rh,hw),sh=new THREE.Shape();sh.moveTo(-w/2,0);sh.lineTo(w/2,0);sh.lineTo(0,rh*.95);sh.closePath();
  const gb=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:d,bevelEnabled:false}),M(walls));gb.position.set(0,h,-d/2);gb.castShadow=true;g.add(gb);
  const rc=new THREE.Color();for(const s of[-1,1])for(let k=0;k<5;k++){const t=(k+.5)/5,m=B(sl/5+.25,.34,d+1.4,rc.setHex(roofC).multiplyScalar(k%2?.86:1.04).getHex(),s*hw*(1-t),h+rh*t+.12,0,{roughness:.8});m.rotation.z=-s*(an-.13)}
  B(.7,.5,d+1.5,0xa8452a,0,h+rh+.2,0);
  /* porta amb arc i tendal de ratlles */
  B(2.1,3.2,.25,0xe8dcc2,0,1.6,d/2+.06);B(1.5,2.8,.3,0x7a4a2c,0,1.4,d/2+.14);B(.2,.2,.2,0xf2c14e,.45,1.4,d/2+.34);
  for(let k=0;k<6;k++){const m=B(.56,.14,1.7,k%2?0xfff6e6:aw,-1.4+k*.56,3.85,d/2+.85);m.rotation.x=.42;B(.56,.4,.1,k%2?0xfff6e6:aw,-1.4+k*.56,3.3,d/2+1.62)}
  /* finestres amb porticons i jardineres florides */
  const win=(px,py,q=1)=>{B(1.5,1.8,.2,0xf7efdc,px,py,q*(d/2+.04));B(1.15,1.45,.25,0x3f6f86,px,py,q*(d/2+.08),{roughness:.2});B(.1,1.45,.3,0xf7efdc,px,py,q*(d/2+.1));for(const s of[-1,1])B(.6,1.75,.22,shut,px+s*1.02,py,q*(d/2+.1));
    B(1.8,.45,.6,0xa8673c,px,py-1.15,q*(d/2+.35));for(let k=0;k<5;k++){const f=lump(.3+rnd()*.12,k%2?0x5fa030:[0xff4f8a,0xffc22e,0xff5a3c][Math.floor(rnd()*3)],rnd);f.position.set(px-.7+k*.35,py-.8,q*(d/2+.4));g.add(f)}};
  for(const s of[-1,1]){win(s*w*.31,h-1.35);win(s*w*.27,h-1.5,-1)}
  if(rnd()<.6){B(1,2.2,1,0xd9c9b0,w*.25,h+rh*.75,-d*.15);B(1.3,.3,1.3,0xb94e30,w*.25,h+rh*.75+1.2,-d*.15)}
  /* test gran i enfiladissa a un costat */
  {const s=rnd()<.5?-1:1,pt=new THREE.Mesh(new THREE.CylinderGeometry(.75,.5,1.1,9),M(0x3a8f98));pt.position.set(s*1.95,.55,d/2+1);pt.castShadow=true;g.add(pt);for(let k=0;k<3;k++){const b=lump(.65,k?0x5fa030:0xff4f8a,rnd);b.position.set(s*1.95+(k-1)*.4,1.4+(k%2)*.4,d/2+1);g.add(b)}
   if(rnd()<.6)for(let k=0;k<8;k++){const b=lump(.55+rnd()*.35,k%3===1?0xd94fb0:0x5a9a34,rnd);b.position.set(-s*(w/2+.05),1+k*h/8.5,d/2-.3+(rnd()-.5)*.8);g.add(b)}}
  g.position.set(x,H(x,z)-.2,z);g.rotation.y=face;return g}
function villager(x,z,rnd,walk){const THREE=T(),g=new THREE.Group(),F=Fig.villager(rnd),inner=F.g;g.add(inner);
  g.scale.setScalar((.95+rnd()*.25)*VS);g.position.set(x,H(x,z),z);g.rotation.y=rnd()*6;
  g.userData.villager={x,z,ph:rnd()*6,a:rnd()*6,len:walk?(4+rnd()*6)*VS:0,inner,arms:F.arms,legs:F.legs};return g}
/* braços i cames: w = passa, up = braços enlaire */
function limbs(v,w,up){[-1,1].forEach((s,i)=>{v.arms[i].rotation.set(up?0:-s*w*.7,0,s*(up||.17));v.legs[i].rotation.x=s*w*.6})}
/* fanals al voltant de la plaça units amb banderoles */
function plazaLights(g,c,y0){const THREE=T(),N=6,R0=25,col=[0xe5484d,0xffc22e,0x2c9c8f,0xfff6e6,0x3f7fd0],P=[],ir=M(0x26343c,{roughness:.5});
  for(let k=0;k<N;k++){const a=k/N*6.283+.3,x=c.x+Math.cos(a)*R0,z=c.z+Math.sin(a)*R0,y=H(x,z);P.push(new THREE.Vector3(x,y+12.6,z));
    const add=(geo,m,h)=>{const q=new THREE.Mesh(geo,m);q.position.set(x,y+h,z);q.castShadow=true;g.add(q)};
    add(new THREE.CylinderGeometry(.6,.85,1.4,8),ir,.7);add(new THREE.CylinderGeometry(.2,.28,11,7),ir,6.5);add(new THREE.CylinderGeometry(.95,.6,2,6),M(0xfff0b8,{emissive:0xffd98a,emissiveIntensity:.45}),13);add(new THREE.ConeGeometry(1.25,1,6),ir,14.5)}
  for(let k=0;k<N;k++){const A=P[k],B=P[(k+1)%N],n=9,at=t=>A.clone().lerp(B,t).add(new THREE.Vector3(0,-Math.sin(t*Math.PI)*2.4,0)),yaw=-Math.atan2(B.z-A.z,B.x-A.x);
    for(let i=0;i<n;i++){const a=at(i/n),b=at((i+1)/n),st=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,a.distanceTo(b),3),ir);st.position.copy(a).lerp(b,.5);st.lookAt(b);st.rotateX(Math.PI/2);g.add(st);
      const f=new THREE.Mesh(new THREE.CircleGeometry(1,3),M(col[(i+k)%5],{side:THREE.DoubleSide}));f.rotation.set(0,yaw,-Math.PI/2,'YXZ');f.scale.set(1.1,.85,1);f.position.copy(a).lerp(b,.5);f.position.y-=.55;g.add(f)}}}
/* FOC: flames, espurnes, fum i resplendor en una sola peça. Tot es mou a la gràfica (soroll que puja), sense llums ni textures.
   L = [mena, x, y, z, ample, alt, llavor]; menes: 0 flama · 1 espurna · 2 fum · 3 resplendor · 4 claror a terra */
const FIRE={uT:{value:0},mat:null};
function fireMat(){if(FIRE.mat)return FIRE.mat;const THREE=T();return FIRE.mat=new THREE.ShaderMaterial({uniforms:{uT:FIRE.uT},transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
  vertexShader:`uniform float uT;attribute vec4 aC;attribute vec2 aK;varying vec2 vU;varying vec3 vK;
void main(){float s=length(modelMatrix[1].xyz),m=aK.x,q=aK.y,l=0.;vec4 b=modelMatrix*vec4(position,1.);vec2 c=aC.xy;float w=aC.z,h=aC.w;
vec3 R=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0])),U=vec3(0.,1.,0.);
if(m<.5){h*=.88+.14*sin(uT*6.+q*17.)+.08*sin(uT*13.+q*31.);}
else{if(m<3.5)U=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
if(m<1.5){l=fract(uT*(.38+.3*fract(q*7.3))+q);b.xyz+=s*vec3(sin(uT*2.3+q*40.)*1.1*l+(fract(q*13.7)-.5)*w*9.*l,h*l,cos(uT*1.9+q*23.)*1.1*l);w*=1.-l*.75;h=w;}
else if(m<2.5){l=fract(uT*.22+q);b.xyz+=s*vec3(sin(uT*.8+q*20.)*1.2*l+3.5*l*l,h*l,0.);w*=.45+1.3*l;h=w;}
else if(m>3.5){R=vec3(1.,0.,0.);U=vec3(0.,0.,1.);}
else{float f=1.+.06*sin(uT*11.+q)+.04*sin(uT*23.);w*=f;h*=f;}}
b.xyz+=s*(R*c.x*w+U*c.y*h);vU=c;vK=vec3(m,q,l);gl_Position=projectionMatrix*viewMatrix*b;}`,
  fragmentShader:`uniform float uT;varying vec2 vU;varying vec3 vK;
float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1.,0.)),f.x),mix(hs(i+vec2(0.,1.)),hs(i+vec2(1.,1.)),f.x),f.y);}
void main(){float m=vK.x,q=vK.y,l=vK.z,a=0.,k=1.;vec3 c=vec3(1.);
if(m<.5){float y=vU.y,t=uT*(1.5+.5*fract(q*3.7));vec2 p=vec2(vU.x*3.+q*19.,y*2.3-t);
float n=ns(p)*.65+ns(p*2.3+7.)*.35,x=vU.x+(n-.5)*.55*y+sin(y*5.-uT*4.+q*9.)*.06*y;
float w=.44*pow(max(0.,1.-y),.72)*smoothstep(-.12,.2,y);float e=1.-abs(x)/max(w,.001);float d=e+(n-.52)*1.5*y;
a=smoothstep(.02,.16,d)*smoothstep(0.,.07,y);float t2=clamp(d*1.15-y*.55+.12,0.,1.);
c=mix(vec3(.93,.17,.03),vec3(1.,.45,.04),smoothstep(.08,.3,t2));c=mix(c,vec3(1.,.77,.16),smoothstep(.34,.52,t2));c=mix(c,vec3(1.,.96,.68),smoothstep(.66,.85,t2));k=.82;}
else{float r=length(vU)*2.;
if(m<1.5){a=smoothstep(1.,.25,r)*(1.-l)*smoothstep(0.,.08,l);c=mix(vec3(1.,.9,.5),vec3(1.,.35,.05),l);k=.6;}
else if(m<2.5){float n=ns(vU*4.+q*30.-vec2(0.,uT*.4));a=smoothstep(1.,.35,r+(n-.5)*.8)*.34*smoothstep(0.,.25,l)*(1.-l);c=mix(vec3(.45,.36,.33),vec3(.7),l);}
else{a=pow(max(0.,1.-r),m>3.5?1.4:2.)*(m>3.5?.6:.42)*(.93+.07*sin(uT*17.+q*5.));c=vec3(1.,.5,.1);k=.12;}}
if(a<.004)discard;gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
gl_FragColor=vec4(gl_FragColor.rgb*a,a*k);}`})}
function fireMesh(L){const THREE=T(),P=[],C=[],K=[],I=[];L.forEach(([m,x,y,z,w,h,q],i)=>{for(const[u,v]of[[-.5,0],[.5,0],[.5,1],[-.5,1]]){P.push(x,y,z);C.push(u,m<.5?v:v-.5,w,h);K.push(m,q)}const b=i*4;I.push(b,b+1,b+2,b,b+2,b+3)});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('aC',new THREE.Float32BufferAttribute(C,4));g.setAttribute('aK',new THREE.Float32BufferAttribute(K,2));g.setIndex(I);
  const o=new THREE.Mesh(g,fireMat());o.frustumCulled=false;o.renderOrder=3;o.userData.noRay=1;return o}
/* foguera de la bruixa al mig de la plaça: rotllana de pedres, pila de troncs en tipi amb feixos de palla, i una creu feta a mida: el travesser
   queda a l'alçada dels braços de qui hi lliguen (fit). Cordes i foc, amagats fins que toca. Davant = +z */
const BAR=14; /* alçada del travesser */
function stakeMesh(x,z,i,rot){const THREE=T(),{Part,loft,tube,ball,ring,block,tone,mix}=Fig.kit,g=new THREE.Group(),Q=Part(),PI=Math.PI;
  const W1='#8a5a32',W2='#6f4527',W3='#a8743f',CUT='#e0b47c',RP='#d9b27a',R2='#b98d55',grain=(a,b)=>(x,y,z)=>mix(a,b,.5+.5*Math.sin(Math.atan2(z,x)*7+y*.35+Math.sin(y*.9)*1.2));let s=5;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647};
  /* tronc entre dos punts, amb els caps serrats de color clar */
  const Y=new THREE.Vector3(0,1,0),log=(A,B,r,c,c2)=>{const a=new THREE.Vector3(...A),b=new THREE.Vector3(...B),d=b.clone().sub(a),L=d.length(),e=new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(Y,d.normalize())),o={r:[e.x,e.y,e.z]};
    Q.add(loft([[0,r*.9,r*.9],[.12,r*1.05,r*1.05],[L*.35,r*.96,r],[L*.7,r*.92,r*.9],[L-.1,r*.9,r*.9],[L,r*.78,r*.78]],{seg:12,sub:2,mod:q=>1+.05*Math.sin(q*5+A[0])}),grain(c,c2||tone(c,-.22)),A,o);
    for(const p of[[A,-1],[B,1]])Q.add(new THREE.CylinderGeometry(r*.72,r*.72,.06,12),CUT,[p[0][0]+d.x*.03*p[1],p[0][1]+d.y*.03*p[1],p[0][2]+d.z*.03*p[1]],o)};
  for(let k=0;k<18;k++){const a=k/18*PI*2;Q.add(new THREE.DodecahedronGeometry(1.15,1),mix('#a7a196','#7d776e',rnd()),[Math.cos(a)*7.7,.4,Math.sin(a)*7.7],{s:[1,.62+rnd()*.25,1],r:[0,k*2,0]})}
  for(let k=0;k<9;k++){const a=k/9*PI*2+.2,c=Math.cos(a),q=Math.sin(a),y=.7+(k%2)*.55;log([c*5-q*3,y,q*5+c*3],[c*5+q*3,y,q*5-c*3],.58,k%2?W1:W2)}
  for(let k=0;k<13;k++){const a=k/13*PI*2+.24,c=Math.cos(a),q=Math.sin(a);log([c*5.3,.1,q*5.3],[c*1.35,7.6+(k%3)*.5,q*1.35],.46+rnd()*.1,[W1,W3,W2][k%3])}
  /* palla: grapats de brins lligats */
  for(let k=0;k<6;k++){const a=k/6*PI*2+.6,c=Math.cos(a),q=Math.sin(a);for(let j=0;j<11;j++){const u=rnd()*6.3,v=rnd()*.75,x0=c*4.7+Math.cos(u)*v,z0=q*4.7+Math.sin(u)*v;Q.add(tube([[x0*1.12,.1,z0*1.12,.1],[x0*.97,1.7,z0*.97,.14],[x0*1.02+Math.cos(u)*.5,3.1+rnd()*.8,z0*1.02+Math.sin(u)*.5,.02]],{seg:5,sub:2}),j%3?'#e8c35e':'#c99a3a')}}
  /* creu: pal i travesser de fusta amb ferros i un nus de corda a l'encreuament */
  log([0,0,-.25],[0,30,-.25],.95,W1,W2);log([-8.2,BAR,.35],[8.2,BAR,.35],.74,W3,W1);
  for(const y of[21.5,28.6])Q.add(ring(.93,.13,20),'#4a4e58',[0,y,-.25],{r:[PI/2,0,0]});for(const q of[-1,1])Q.add(ring(.7,.12,18),'#4a4e58',[q*7.3,BAR,.35],{r:[0,PI/2,0]});
  for(const q of[-1,1])for(let k=-1;k<2;k++)Q.add(tube([[-1.05,BAR-1.05*q+k*.2,.5,.13],[0,BAR+k*.2,1.2,.14],[1.05,BAR+1.05*q+k*.2,.5,.13]],{seg:6,sub:3}),k?RP:R2);
  g.add(Q.mesh());
  /* repeu: puja o baixa segons qui hi lliguen */
  const rest=new THREE.Group(),E=Part();E.add(block(4.2,.6,2.7,.12),grain(W3,W1),[0,-.3,1.75]);for(const q of[-1,1])E.add(tube([[q*1.3,-.5,2.5,.22],[q*.9,-1.6,1.2,.22],[q*.4,-2.6,.5,.2]],{seg:7}),W2);rest.add(E.mesh());g.add(rest);
  /* cordes: canells, pit, cintura i turmells; cada una és un grup que s'estreny (fit les posa on toca) */
  const ropes=new THREE.Group();ropes.visible=false;const coil=(rx,rz,n,t,tail)=>{const o=new THREE.Group(),P=Part(),v=[];for(let k=0;k<=n*18;k++){const a=k/18*PI*2;v.push([Math.cos(a)*rx,(k/(n*18)-.5)*t*2.1*n,Math.sin(a)*rz,t])}P.add(tube(v,{seg:6,sub:1}),(x,y,z)=>Math.sin((Math.atan2(z,x)*9)+y*8)>0?RP:R2);
    P.add(ball(10,8),RP,[rx*.35,0,rz+.05],{s:t*1.9});for(const q of[-1,1])P.add(tube([[rx*.35,0,rz+.1,t*.85],[rx*.35+q*t*2,-t*3,rz+.25,t*.8],[rx*.35+q*t*2.6,-t*(tail||7),rz+.12,t*.5]],{seg:6}),R2);o.add(P.mesh());ropes.add(o);return o};
  const wr=[-1,1].map(()=>{const o=coil(.72,1.02,3,.15);o.rotation.set(0,0,PI/2);return o}),chest=coil(1.95,2.6,2,.19),waist=coil(1.95,2.65,2,.19),ank=coil(1.35,1.7,3,.17);g.add(ropes);
  /* foc: les flames del davant, baixes, perquè es vegi qui hi ha lligat; les de darrere, altes */
  const fire=new THREE.Group();fire.visible=false;const F=[[4,0,.35,0,30,30,1],[3,0,6,-.5,27,25,2]];
  for(let k=0;k<13;k++){const a=k/13*PI*2+.24,c=Math.cos(a),q=Math.sin(a),b=.5-.5*q;F.push([0,c*(4.6-.6*b),.2,q*4.6,5.2+b*1.6,6.2+b*7.5+(k%3)*1.1,k*.137+.05])}
  for(let k=0;k<6;k++){const a=k/6*PI*2;F.push([0,Math.cos(a)*2.4,1,Math.sin(a)*2-.8,5,7.5+(k%2)*1.6,k*.21+.4])}
  for(let k=0;k<30;k++)F.push([1,Math.sin(k*2.4)*3.6,2,Math.cos(k*2.4)*3.2,.42+(k%4)*.1,20+(k%5)*2.5,k/30]);for(let k=0;k<7;k++)F.push([2,Math.sin(k*2)*1.4,11,-2.6,8.5,20,k/7]);
  fire.add(fireMesh(F));
  /* brases */
  {const B=Part();for(let k=0;k<34;k++){const a=k*2.4,q=1.2+Math.sqrt(k/34)*5;B.add(new THREE.DodecahedronGeometry(.42,0),['#ff7a1a','#ffb02e','#e8401a'][k%3],[Math.cos(a)*q,.45,Math.sin(a)*q],{s:[1.2,.6,1],r:[0,k,0],flat:1})}const m=B.mesh();m.material=new THREE.MeshBasicMaterial({vertexColors:true});m.castShadow=m.receiveShadow=false;fire.add(m)}
  g.add(fire); /* sense llum pròpia: encendre'n una obligava a recompilar tota l'illa i penjava el joc */
  g.position.set(x,H(x,z),z);g.rotation.y=rot;g.fire=fire;g.ropes=ropes;g.tile=i;
  /* on queda el jugador lligat: d'esquena al pal i amb les espatlles a l'alçada del travesser. Cada personatge té les seves mides */
  g.spot={x:x+Math.sin(rot)*1.75,y:H(x,z)+8.9,z:z+Math.cos(rot)*1.75};
  g.fit=p=>{const k=p.spr.k*5.4,A=p.spr.arms,sh=A[0].position,y=BAR-sh.y*k,wx=(Math.abs(sh.x)+.375)*k,d=1.75;g.spot.y=g.position.y+y;rest.position.y=y;
    wr.forEach((o,j)=>{o.position.set((j?1:-1)*wx,BAR,.95);o.children[0].scale.set(1.15*Math.max(.8,p.spr.k),1,1.05)});
    chest.position.set(0,y+.82*k,d*.42);waist.position.set(0,y+.6*k,d*.42);ank.position.set(0,y+.17*k,d*.4);for(const o of[chest,waist])o.children[0].scale.set(p.spr.k*1.02,1,.62+.42*p.spr.k);ank.children[0].scale.set(p.spr.k*.92,1,1)};
  g.bind=(p,on)=>{if(on){g.fit(p);p.spr.bound=1;p.spr.face=rot}else if(p.spr.bound){delete p.spr.bound;delete p.spr.face}};
  return g}
/* vilatà enfadat per a la cinemàtica: els quatre primers porten les mans buides (són els que agafen el jugador); després, dos amb torxa i un amb forca */
function mob(x,z,rnd,k){const v=villager(x,z,rnd,false),inner=v.userData.villager.inner,THREE=T(),{Part,loft,tube,ball,ring,mix}=Fig.kit;v.lb=v.userData.villager;delete v.userData.villager;
  if(k>3){const P=Part(),pr=new THREE.Group(),wood=(x,y)=>mix('#7a4d2b','#5b371e',.5+.5*Math.sin(y*9+x*30));
    if(k<6){/* torxa: mànec, drap embenat amb quitrà, cistella de ferro i brases a dalt */
      P.add(tube([[0,-1.5,0,.09],[.02,0,0,.12],[0,1.5,0,.13],[0,2.2,0,.15]],{seg:9}),wood);P.add(loft([[1.75,.14,.14],[1.85,.27,.27],[2.15,.33,.33],[2.45,.36,.36],[2.65,.3,.3],[2.7,.1,.1]],{seg:14,sub:2}),(x,y,z)=>mix('#d8c49a','#5a4632',.5+.5*Math.sin(y*22+Math.atan2(z,x)*2)));
      for(const y of[1.95,2.4])P.add(ring(.37,.045,16),'#3d4048',[0,y,0],{r:[Math.PI/2,0,0]});for(let j=0;j<5;j++){const a=j/5*6.283;P.add(tube([[Math.cos(a)*.16,1.65,Math.sin(a)*.16,.04],[Math.cos(a)*.38,2.1,Math.sin(a)*.38,.04],[Math.cos(a)*.44,2.75,Math.sin(a)*.44,.03]],{seg:5}),'#3d4048')}for(let j=0;j<6;j++)P.add(ball(7,5),j%2?'#ff9a2a':'#ff5a1a',[Math.cos(j)*.18,2.68,Math.sin(j)*.18],{s:.13,flat:1});
      const F=[[3,0,3.2,0,4.6,4.6,k]];for(let j=0;j<4;j++)F.push([0,[0,.16,-.16,0][j],2.5,[.1,-.08,-.06,.16][j],[1.5,1.05,1.05,.8][j],[2.5,1.8,1.7,1.3][j],j*.23+k*.31]);for(let j=0;j<7;j++)F.push([1,0,2.9,0,.11,3.2,j/7+k*.1]);pr.add(fireMesh(F))}
    else{/* forca: mànec i pues corbades de ferro */
      P.add(tube([[0,-2,0,.09],[0,0,0,.11],[0,2.1,0,.1]],{seg:9}),wood);P.add(loft([[1.9,.13,.13],[2.35,.14,.14],[2.4,.09,.09]],{seg:10,sub:2}),'#767c8c');for(const o of[-.52,0,.52])P.add(tube([[0,2.3,0,.07],[o*.75,2.42,0,.07],[o,2.75,.04,.06],[o,3.65,.1,.01]],{seg:7}),'#a9afbf')}
    pr.add(P.mesh());pr.position.set(.02,-1.2,.08);pr.rotation.z=-2.35;v.lb.arms[1].add(pr);v.prop=pr}
  v.inner=inner;return actor(v)}
/* escala del poble: a mida dels jugadors (els Miis fan ~17 d'alt) */
const VS=3;let VILL=null,STAKE=null;
function village(root){
  const THREE=T();if(ZS.length<2)return;
  /* centre: el lloc més pla vora la casella de la bruixa (o, si no n'hi ha, al principi de la selva) */
  const yi=(window.__LAYOUT||'').indexOf('Y');
  let best=null,bs=-1;const a0=yi>0?Math.max(0,yi-1):ZS[1],a1=yi>0?Math.min(PATH.length-2,yi+1):Math.min(PATH.length-2,ZS[2]?ZS[2]-1:a0+12);
  for(let i=a0;i<=a1;i++){const p=PATH[i],q=PATH[i+1],dx=q.x-p.x,dz=q.z-p.z,L=Math.hypot(dx,dz)||1;
    for(const s of[-1,1])for(const off of[50,62]){const cx=p.x-dz/L*off*s,cz=p.z+dx/L*off*s;let sc=0;
      for(let k=0;k<30;k++){const r=8+(k%3)*13,an=k*2.4,x=cx+Math.cos(an)*r,z=cz+Math.sin(an)*r;if(roadD(x,z)>14&&slope(x,z)<.45&&Math.hypot(x,z)/coastR(Math.atan2(z,x))<.88)sc++}
      if(sc>bs){bs=sc;best={x:cx,z:cz}}}}
  if(!best)return;VILL=best;const g=new THREE.Group();let s=77;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647};
  /* foguera de la bruixa: al costat de la casella, cap al poble */
  let sp=null;if(yi>0){const P=PATH[yi];sp={x:best.x,z:best.z};STAKE=stakeMesh(sp.x,sp.z,yi,Math.atan2(P.x-sp.x,P.z-sp.z));root.add(STAKE)}
  const ok=(x,z,m)=>roadD(x,z)>m&&slope(x,z)<.55&&Math.hypot(x,z)/coastR(Math.atan2(z,x))<.9&&(!sp||Math.hypot(x-sp.x,z-sp.z)>16);
  /* plaça: terra clar i una font al mig */
  const c0=H(best.x,best.z);
  const pz=new THREE.Mesh(new THREE.CircleGeometry(27,48),M(0xe8d9b5,{roughness:.95,polygonOffset:true,polygonOffsetFactor:-2}));pz.rotation.x=-Math.PI/2;pz.position.set(best.x,c0+.08,best.z);pz.receiveShadow=true;g.add(pz);
  if(!sp){const fb=new THREE.Mesh(new THREE.CylinderGeometry(5.4,6,2.2,28),M(0xcfc6b8));fb.position.set(best.x,c0+1.1,best.z);fb.castShadow=true;g.add(fb); /* sense bruixa: font */
  const fw=new THREE.Mesh(new THREE.CylinderGeometry(4.7,4.7,.3,28),M(0x5fd0e6,{roughness:.1}));fw.position.set(best.x,c0+2,best.z);g.add(fw);
  const fc=new THREE.Mesh(new THREE.CylinderGeometry(.8,1,5,12),M(0xcfc6b8));fc.position.set(best.x,c0+3.6,best.z);g.add(fc)}
  /* cartell del poble: SAMBA, vora el camí */
  {let ni=0,nd=1e9;PATH.forEach((p,i)=>{const d=Math.hypot(p.x-best.x,p.z-best.z);if(d<nd&&i!==yi){nd=d;ni=i}});const P=PATH[ni],dx=best.x-P.x,dz=best.z-P.z,L=Math.hypot(dx,dz),x=P.x+dx/L*11+dz/L*7,z=P.z+dz/L*11-dx/L*7;
    const sg=new THREE.Group();for(const o of[-3.6,3.6]){const po=new THREE.Mesh(new THREE.CylinderGeometry(.35,.4,9,6),M(0x8a5a32));po.position.set(o,4.5,0);sg.add(po)}
    const tx=canvasTex(512,192,(c,w,h)=>{c.fillStyle='#b97a4b';c.fillRect(0,0,w,h);c.strokeStyle='#7a4b2a';c.lineWidth=14;c.strokeRect(7,7,w-14,h-14);c.font='bold 110px "Lilita One", Arial Black, sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineWidth=10;c.strokeStyle='#3a2414';c.strokeText('SAMBA',w/2,h/2+6);c.fillStyle='#fff3d1';c.fillText('SAMBA',w/2,h/2+6)});
    const bd=new THREE.Mesh(new THREE.BoxGeometry(9,3.4,.5),[M(0x8a5a32),M(0x8a5a32),M(0x8a5a32),M(0x8a5a32),new THREE.MeshStandardMaterial({map:tx,roughness:.8}),new THREE.MeshStandardMaterial({map:tx,roughness:.8})]);bd.position.y=7.4;bd.castShadow=true;sg.add(bd);
    sg.position.set(x,H(x,z),z);sg.rotation.y=Math.atan2(P.x-x,P.z-z);root.add(sg)}
  /* cases en cercle mirant a la plaça */
  let n=0;for(let k=0;k<90&&n<9;k++){const an=k*2.399,r=38+(k%4)*8+rnd()*4,x=best.x+Math.cos(an)*r,z=best.z+Math.sin(an)*r;if(!ok(x,z,34))continue;
    if(g.children.some(o=>o.userData.house&&Math.hypot(o.position.x-x,o.position.z-z)<20))continue;
    const h=house(x,z,rnd,Math.atan2(best.x-x,best.z-z));h.scale.setScalar(2);h.userData.house=1;g.add(h);n++}
  /* parada de mercat */
  {const mx=best.x+13,mz=best.z-11;if(ok(mx,mz,12)){const st=new THREE.Group();const tb=new THREE.Mesh(new THREE.BoxGeometry(4,1.2,2),M(0xa0612c));tb.position.y=.6;st.add(tb);
    for(const s2 of[-1,1]){const p=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,3.4,5),M(0x6b4226));p.position.set(s2*1.9,1.7,-.9);st.add(p)}
    const aw=new THREE.Mesh(new THREE.BoxGeometry(4.6,.2,2.8),M(0xff5a5f));aw.position.set(0,3.4,-.2);aw.rotation.x=.2;st.add(aw);
    for(let k=0;k<5;k++){const fr=new THREE.Mesh(new THREE.SphereGeometry(.3,8,6),M([0xffb400,0xff5a5f,0x7cc95a][k%3]));fr.position.set(-1.5+k*.75,1.4,.2);st.add(fr)}
    st.position.set(mx,H(mx,mz),mz);st.rotation.y=Math.atan2(best.x-mx,best.z-mz);st.scale.setScalar(2);g.add(st)}}
  /* vilatans: uns quiets a la plaça i altres passejant */
  for(let k=0,m=0;k<80&&m<5;k++){const an=rnd()*6.28,r=16+rnd()*20,x=best.x+Math.cos(an)*r,z=best.z+Math.sin(an)*r;if(!ok(x,z,12))continue;g.add(villager(x,z,rnd,m%2===0));m++}
  /* arbres i flors al voltant */
  for(let k=0,m=0;k<40&&m<8;k++){const an=rnd()*6.28,r=62+rnd()*14,x=best.x+Math.cos(an)*r,z=best.z+Math.sin(an)*r;if(!ok(x,z,12))continue;g.add(rnd()<.5?roundTree(x,z,rnd):bush(x,z,rnd));m++}
  /* els bosquets no poden envair la plaça ni les cases */
  const near=o=>(o.position.x||o.position.z)&&Math.hypot(o.position.x-best.x,o.position.z-best.z)<66;
  if(DECOR)for(const ch of DECOR.children.slice()){if(near(ch)){DECOR.remove(ch);continue}if(!ch.position.x&&!ch.position.z)for(const t of ch.children.slice())if(near(t))ch.remove(t)}
  plazaLights(g,best,c0);
  /* tot el poble va als decorats perquè s'ajunti; els vilatans es mouen i queden a part */
  for(const ch of g.children.slice())(DECOR||root).add(ch)}/* --- vida a l'illa: ocells, peixos, velers i papallones (tot lent, perquè no distregui) --- */
function life(root){
  const THREE=T();let s=313;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647};
  /* gavines fent cercles alts */
  const wingG=new THREE.BoxGeometry(2.4,.12,.9);wingG.translate(1.2,0,0);const wm=M(0xffffff,{roughness:.6});
  for(let k=0;k<9;k++){const b=new THREE.Group(),body=new THREE.Mesh(new THREE.CapsuleGeometry(.35,1.2,3,6),wm);body.rotation.x=Math.PI/2;b.add(body);
    const wl=new THREE.Mesh(wingG,wm),wr=new THREE.Mesh(wingG,wm);wr.rotation.y=Math.PI;b.add(wl);b.add(wr);
    const flock=k%3,cx=[-120,60,200][flock],cz=[60,-150,120][flock];
    b.userData.bird={cx:cx+(rnd()-.5)*30,cz:cz+(rnd()-.5)*30,r:50+rnd()*40,h:70+rnd()*30,sp:(.12+rnd()*.06)*(flock%2?1:-1),ph:rnd()*6,wl,wr};root.add(b)}
  /* peixos que salten vora la costa */
  const fg=new THREE.SphereGeometry(.7,10,6);fg.scale(2,.7,.6);
  for(let k=0;k<8;k++){const a=rnd()*6.28,r=coastR(a)+18+rnd()*40,f=new THREE.Mesh(fg,M([0xff8a3d,0x3fa9f5,0xffd166][k%3],{roughness:.3}));
    f.userData.fish={x:Math.cos(a)*r,z:Math.sin(a)*r,d:rnd()*6.28,ph:rnd()*20};f.visible=false;root.add(f)}
  /* velers navegant a poc a poc */
  for(let k=0;k<3;k++){const v=new THREE.Group(),hull=new THREE.Mesh(new THREE.BoxGeometry(3,1.4,9),M(0xffffff));hull.position.y=.5;v.add(hull);
    const mast=new THREE.Mesh(new THREE.CylinderGeometry(.15,.15,10,5),M(0x8a5a32));mast.position.y=5.5;v.add(mast);
    const sh=new THREE.Shape();sh.moveTo(0,0);sh.lineTo(0,8);sh.lineTo(5,0);sh.closePath();
    const sail=new THREE.Mesh(new THREE.ShapeGeometry(sh),M([0xff5a5f,0xffb400,0x3a86ff][k],{side:THREE.DoubleSide}));sail.position.set(0,1.6,0);sail.rotation.y=Math.PI/2;v.add(sail);
    v.userData.sail={r:1.35+k*.18,sp:(.012+k*.004)*(k%2?-1:1),ph:k*2.1};v.scale.setScalar(1.3);root.add(v)}
  /* papallones a la selva */
  const pg=new THREE.PlaneGeometry(.9,.7);pg.translate(.45,0,0);
  for(let k=0,n=0;k<200&&n<16;k++){const x=(rnd()-.5)*700,z=(rnd()-.5)*500;if(zoneAt(x,z)!==1||Math.hypot(x,z)/coastR(Math.atan2(z,x))>.9||roadD(x,z)<4)continue;
    const b=new THREE.Group(),col=[0xff8fab,0xffd166,0x7b61ff,0x3fe0ff][n%4],m=new THREE.MeshBasicMaterial({color:col,side:THREE.DoubleSide});
    const l=new THREE.Mesh(pg,m),r=new THREE.Mesh(pg,m);r.rotation.y=Math.PI;b.add(l);b.add(r);
    b.userData.fly={x,z,y:H(x,z)+2.5,ph:rnd()*6,l,r};root.add(b);n++}
}/* rendiment: els decorats que no es mouen s'ajunten en poques peces (una per material), i els que es mouen
   (palmeres, cristalls...) s'ajunten dins el seu propi grup. Passa de ~1500 peces a poques desenes. */
let DECOR=null;
/* el color va dins el model (colors per vèrtex): així cada grup queda en una sola peça per tipus de material */
function matKey(m){return[Math.round(m.roughness*3),m.metalness,m.side,m.flatShading,m.emissive.getHex(),m.emissiveIntensity,!!m.polygonOffset].join('|')+(m.userData.fulla?'|fulla':'')}
const MERGED_MATS=new Map();
/* rendiment: el mar i el gronxar de les palmeres els calcula la targeta gràfica (abans el processador movia milers de punts cada fotograma) */
const OCEAN_T={value:0},SWAY_T={value:0};
function oceanWaves(m,fora){m.customProgramCacheKey=()=>'mar'+!!fora;m.onBeforeCompile=sh=>{sh.uniforms.oT=OCEAN_T;sh.uniforms.oN={value:noiseTex()};sh.fragmentShader='uniform float oT;uniform sampler2D oN;'+(fora?'varying vec2 vOx;':'')+'\n'+sh.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
/* ones petites que corren en dos sentits: trenquen el reflex del sol i fan clapes clares */
float oF=1./(1.+pow(length(fwidth(vOx))*.9,2.)); /* de lluny s'esvaeix: si no, faria gra i pampalluguejaria */
vec4 o1=texture2D(oN,vOx*.011+vec2(oT*.006,oT*.004)),o2=texture2D(oN,vOx.yx*.023-vec2(oT*.009,oT*.005));vec2 oR=(o1.rg+o2.ba-1.);normal=normalize(normal+mat3(viewMatrix)*vec3(oR.x,0.,oR.y)*.34*oF);`).replace('#include <color_fragment>',`#include <color_fragment>
{float n=texture2D(oN,vOx*.016+vec2(oT*.005,-oT*.003)).r+texture2D(oN,vOx*.021-vec2(oT*.006,oT*.002)).g;float ca=1.-smoothstep(0.,.085,abs(n-1.));diffuseColor.rgb*=.93+.14*n*.5;diffuseColor.rgb+=vec3(.16,.26,.24)*ca/(1.+pow(length(fwidth(vOx))*.6,2.))*(1.-smoothstep(.2,.62,diffuseColor.b-diffuseColor.g+.35));}`);if(!fora)sh.uniforms.oP={value:PIT?new (T().Vector2)(PIT.x,PIT.z):new (T().Vector2)(9999,9999)};if(!fora)sh.fragmentShader='uniform vec2 oP;varying vec2 vOx;\n'+sh.fragmentShader.replace('void main() {','void main() {\nif(distance(vOx,oP)<15.)discard;');sh.vertexShader='uniform float oT;varying vec2 vOx;\n'+sh.vertexShader
  .replace('#include <beginnormal_vertex>','float wa=position.x*.05+oT*1.2,wb=position.z*.06+oT,wc=(position.x+position.z)*.11+oT*2.1;vOx=position.xz;vec3 objectNormal=normalize(vec3(-(.03*cos(wa)+.0198*cos(wc)),1.,-(-.03*sin(wb)+.0198*cos(wc))));')
  .replace('#include <begin_vertex>','vec3 transformed=vec3(position);transformed.y+=sin(wa)*.6+cos(wb)*.5+sin(wc)*.18;')};return m}
function swayMat(m){m.onBeforeCompile=sh=>{sh.uniforms.sT=SWAY_T;sh.vertexShader='uniform float sT;attribute vec4 sw;attribute vec3 sax;\nvec3 swr(vec3 r,float a){return r*cos(a)+cross(sax,r)*sin(a)+sax*dot(sax,r)*(1.-cos(a));}\n'+sh.vertexShader
  .replace('#include <beginnormal_vertex>','float sa=dot(sax,sax)>0.?sin(sT*1.3+sw.w)*.03:0.;vec3 objectNormal=swr(normal,sa);')
  .replace('#include <begin_vertex>','vec3 transformed=sw.xyz+swr(position-sw.xyz,sa);')};m.customProgramCacheKey=()=>'sway';return m}
/* ajunta les peces sense repetir vèrtexs (geometria indexada): la targeta gràfica en calcula unes quatre vegades menys */
const pieceGeo=o=>{const g=o.geometry.clone();if(!g.attributes.normal){const q=g.index?g.toNonIndexed():g;q.computeVertexNormals();return q}return g};
const pushIdx=(I,g,b)=>{const n=g.attributes.position.count;if(g.index){const a=g.index.array;for(let i=0;i<a.length;i++)I.push(a[i]+b)}else for(let i=0;i<n;i++)I.push(b+i);return b+n};
function mergeMeshes(list,inv){const THREE=T(),by=new Map();
  for(const o of list){const m=o.material;const k=matKey(m);if(!by.has(k))by.set(k,{m,p:[],n:[],c:[],s:[],I:[],nv:0});const e=by.get(k);e.s.push(o.userData._sw||null);
    const g=pieceGeo(o);g.deleteAttribute('uv');
    const mx=o.matrixWorld.clone();if(inv)mx.premultiply(inv);g.applyMatrix4(mx);e.p.push(g.attributes.position.array);e.n.push(g.attributes.normal.array);e.c.push([m.color,g.attributes.color&&g.attributes.color.array]);e.nv=pushIdx(e.I,g,e.nv);g.dispose()}
  const out=[];for(const e of by.values()){const L=e.p.reduce((s,a)=>s+a.length,0),P=new Float32Array(L),N=new Float32Array(L);const CA=new Float32Array(L);let off=0;e.p.forEach((a,i)=>{P.set(a,off);N.set(e.n[i],off);const [cl,vc]=e.c[i];for(let j=0;j<a.length;j+=3){CA[off+j]=cl.r*(vc?vc[j]:1);CA[off+j+1]=cl.g*(vc?vc[j+1]:1);CA[off+j+2]=cl.b*(vc?vc[j+2]:1)}off+=a.length});
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('color',new THREE.BufferAttribute(CA,3));g.setIndex(e.I);g.computeBoundingSphere();
    /* peces que es gronxen (palmeres): cada vèrtex sap on és la seva base, l'eix i la fase, i el gronxa la targeta gràfica */
    const sw=e.s.some(Boolean);if(sw){const n=L/3,SW=new Float32Array(n*4),AX=new Float32Array(n*3);let v=0;e.p.forEach((a,i)=>{const q=e.s[i]||[0,0,0,0,0,0,0];for(let j=0;j<a.length/3;j++,v++){SW.set(q.slice(0,4),v*4);AX.set(q.slice(4,7),v*3)}});g.setAttribute('sw',new THREE.BufferAttribute(SW,4));g.setAttribute('sax',new THREE.BufferAttribute(AX,3))}
    const k=matKey(e.m)+(sw?'|sway':'');if(e.m.userData.fulla&&!sw)MERGED_MATS.set(k,fulla(.14));if(!MERGED_MATS.has(k)){const m=e.m;MERGED_MATS.set(k,(sw?swayMat:x=>x)(new THREE[!(m.roughness<.8||m.metalness)?'MeshLambertMaterial':'MeshStandardMaterial']({vertexColors:true,...(!(m.roughness<.8||m.metalness)?{}:{roughness:m.roughness,metalness:m.metalness}),side:m.side,flatShading:m.flatShading,emissive:m.emissive,emissiveIntensity:m.emissiveIntensity,polygonOffset:m.polygonOffset,polygonOffsetFactor:m.polygonOffsetFactor})))}
    const mesh=new THREE.Mesh(g,MERGED_MATS.get(k));mesh.castShadow=true;mesh.receiveShadow=true;out.push(mesh)}
  return out}
const OCC=[],SLIDE=[];
/* ombra suau on les coses toquen a terra (arbres, cases, roques): es pinta un sol cop al color del terreny i després no costa res */
function contacte(){const t=root.children[0].children[0];if(!t)return;const a=t.geometry.attributes.color,K=new Float32Array(421*421).fill(1),c=new (T().Vector3)();
  DECOR.traverse(o=>{if(!o.isMesh||o.isInstancedMesh)return;const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();c.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld);const r=g.boundingSphere.radius*o.matrixWorld.getMaxScaleOnAxis();if(r<.9||r>26)return;const gap=c.y-r-H(c.x,c.z),f=.34*Math.max(0,1-Math.max(0,gap)/11);if(f<.03)return;
    const R=Math.min(r,9)*1.25+1.5,i0=Math.max(0,Math.ceil((c.x-R+420)/2)),i1=Math.min(420,Math.floor((c.x+R+420)/2)),j0=Math.max(0,Math.ceil((c.z-R+420)/2)),j1=Math.min(420,Math.floor((c.z+R+420)/2));
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const d=Math.hypot(i*2-420-c.x,j*2-420-c.z)/R;if(d<1)K[j*421+i]*=1-f*(1-d*d)*(1-d*d)}});
  for(let i=0;i<K.length;i++)if(K[i]<1){const k=Math.max(.5,K[i]);a.setXYZ(i,a.getX(i)*k,a.getY(i)*(k*.94+.06),a.getZ(i)*(k*.8+.2))}a.needsUpdate=true}
async function flattenDecor(br){const THREE=T();if(!DECOR)return;
  {const hit=o=>(o.position.x||o.position.z)&&(SLIDE.some(p=>Math.hypot(p.x-o.position.x,p.z-o.position.z)<9)||TRAP&&Math.hypot(o.position.x-TRAP.c.x-TRAP.out.x*21,o.position.z-TRAP.c.z-TRAP.out.z*21)<34&&H(o.position.x,o.position.z)<TRAP.y-25); /* ni al tobogan ni dins de la lava */for(const ch of DECOR.children.slice()){if(hit(ch))DECOR.remove(ch);else if(!ch.position.x&&!ch.position.z)for(const t of ch.children.slice())if(hit(t))ch.remove(t)}}
  DECOR.updateMatrixWorld(true);
  /* el viatge de la limusina es veu de costat: cap arbre enganxat al camí en aquest tros */
  if(LIMO){const THREE=T(),b=new THREE.Box3(),z=new THREE.Vector3(),c=new THREE.Vector3(),out=[],way=[],near=o=>{b.setFromObject(o);if(b.isEmpty())return false;b.getSize(z);b.getCenter(c);if(z.y<8||Math.max(z.x,z.z)<6||Math.max(z.x,z.z)>45)return false;
      for(const[P,n]of way){const x=c.x-P.x,y=c.z-P.z,l=-(x*n.x+y*n.z);if(l>3&&l<46&&Math.abs(-x*n.z+y*n.x)<12+Math.max(z.x,z.z)/2)return true}return false},
      walk=o=>{for(const ch of o.children){if(ch.userData.villager||ch.userData.house)continue;if(near(ch)&&!ch.children.some(q=>q.children.length||q.position.x||q.position.z))out.push(ch);else walk(ch)}};
    /* la càmera no canvia de costat encara que el camí giri */
    for(let i=LIMO.at,n0=null;i<=Math.min(PATH.length-1,LIMO.at+10);i++){const{P,n}=LIMO.spot(i);if(n0&&n.dot(n0)<0)n.negate();n0=n;way.push([P,n])}walk(DECOR);out.forEach(o=>o.parent.remove(o))}
  DECOR.traverse(o=>{if(!o.isMesh)return;if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();const b=o.geometry.boundingSphere.clone().applyMatrix4(o.matrixWorld);if(b.radius>1.6)OCC.push([b.center,b.radius*.8])});
  const ok=o=>o.isMesh&&!o.isInstancedMesh&&!o.material.map&&!o.material.transparent&&!Array.isArray(o.material);
  const hasUD=o=>{let r=false;o.traverse(q=>{for(const k in q.userData){r=true;break}});return r};
  const stat=[],keep=[];
  /* palmeres: totes les d'una zona en una sola peça; el gronxar el fa la targeta gràfica (swayMat) */
  {const sws=[];DECOR.traverse(o=>{if(o.userData.sway!==undefined&&!o.userData.villager)sws.push(o)});const by={},v=new THREE.Vector3(),ax=new THREE.Vector3();
    for(const o of sws){o.rotation.z=0;o.updateMatrixWorld(true);v.setFromMatrixPosition(o.matrixWorld);ax.setFromMatrixColumn(o.matrixWorld,2).normalize();const d=[v.x,v.y,v.z,o.userData.sway,ax.x,ax.y,ax.z];
      o.traverse(q=>{if(ok(q)){q.userData._sw=d;(by[cellOf(v.x,v.z)]||=[]).push(q)}else if(q.isMesh||q.isInstancedMesh)keep.push(q)});o.parent.remove(o)}
    const inv=DECOR.matrixWorld.clone().invert();for(const k in by){mergeMeshes(by[k],inv).forEach(m=>{m.matrixAutoUpdate=false;DECOR.add(m)});await br()}}
  /* grup animat (o amb fills animats, com un bosquet de palmeres): cada grup animat s'ajunta dins el seu propi espai */
  const own=o=>{for(const k in o.userData)return true;return false};
  const mergeIn=ch=>{if(ch.userData.villager)return;const kids=[];
    const walk=o=>{for(const k of o.children.slice()){if(!k.isMesh&&own(k)){mergeIn(k);continue}if(ok(k)&&!own(k))kids.push(k);walk(k)}};walk(ch);
    if(kids.length<2)return;const inv=ch.matrixWorld.clone().invert();kids.forEach(o=>o.parent.remove(o));mergeMeshes(kids,inv).forEach(m=>{m.matrixAutoUpdate=false;ch.add(m)})};
  for(const ch of DECOR.children.slice()){
    if(!hasUD(ch)){ch.traverse(o=>{if(ok(o))stat.push(o);else if(o.isMesh||o.isInstancedMesh)keep.push(o)});DECOR.remove(ch);continue}
    if(ch.userData.house)continue;
    mergeIn(ch)}
  /* les cases del poble també són estàtiques */
  DECOR.traverse(o=>{if(o.userData.house){o.traverse(q=>{if(ok(q))stat.push(q)})}});
  DECOR.children.filter(ch=>ch.userData.house).forEach(ch=>DECOR.remove(ch));
  {const by={},v=new THREE.Vector3();stat.forEach(o=>{v.setFromMatrixPosition(o.matrixWorld);(by[cellOf(v.x,v.z)]||=[]).push(o)});const inv=DECOR.matrixWorld.clone().invert();for(const k in by){mergeMeshes(by[k],inv).forEach(m=>{m.matrixAutoUpdate=false;DECOR.add(m)});await br()}}
  keep.forEach(o=>{const mx=o.matrixWorld.clone();o.parent&&o.parent.remove(o);mx.premultiply(DECOR.matrixWorld.clone().invert());mx.decompose(o.position,o.quaternion,o.scale);DECOR.add(o)})}/* --- fites que es veuen de lluny i decorats més naturals --- */
function lighthouse(x,z,rnd){const THREE=T(),g=new THREE.Group(),{Part,loft,tube,ball,ring,block,tone}=Fig.kit,TAU=Math.PI*2,P=Part(),D='#1f2d3d';
  /* roca irregular on s'aguanta el far */
  P.add(loft([[-1.5,8.8,8.4],[0,9,8.6],[1.5,8.2,7.8],[2.6,6.2,6],[3.2,4.2,4.2]],{seg:18,mod:a=>1+.08*Math.sin(a*5)+.05*Math.sin(a*11+1)}),(x,y)=>y>1.8?'#a59a86':'#8b816f');
  /* torre en franges, una mica cònica, amb sòcol i cornisa */
  P.add(loft([[2.6,4,4],[3.4,4,4],[3.6,3.65,3.65]],{seg:28}),'#e9e1cf');
  for(let k=0;k<5;k++){const y0=3.6+k*5.3,y1=y0+5.3,r=y=>3.55-(y-3.6)*.04;P.add(loft([[y0,r(y0),r(y0)],[y1,r(y1),r(y1)]],{seg:28,sub:1}),k%2?'#e8434a':'#fffdf6')}
  P.add(loft([[30,2.5,2.5],[30.4,3.7,3.7],[31,3.8,3.8],[31.2,3.5,3.5]],{seg:28}),D);
  /* barana de la galeria */
  P.add(ring(3.45,.1,40),D,[0,32.4,0],{r:[Math.PI/2,0,0]});for(let k=0;k<14;k++){const a=k/14*TAU;P.add(tube([[Math.cos(a)*3.45,31.1,Math.sin(a)*3.45,.09],[Math.cos(a)*3.45,32.4,Math.sin(a)*3.45,.09]],{seg:5}),D)}
  /* marcs de la llanterna i cúpula vermella amb bola */
  for(let k=0;k<6;k++){const a=k/6*TAU;P.add(tube([[Math.cos(a)*2,31.2,Math.sin(a)*2,.12],[Math.cos(a)*2,33.8,Math.sin(a)*2,.12]],{seg:5}),D)}
  P.add(loft([[33.6,2.5,2.5],[33.9,2.6,2.6],[34.8,2.2,2.2],[35.8,1.3,1.3],[36.4,.35,.35],[36.5,.05,.05]],{seg:24}),'#e8434a');P.add(ball(12,10),'#ffd23a',[0,36.9,0],{s:.55});
  /* porta i finestretes */
  P.add(block(2,3.2,.6,.25),'#7a4a2a',[0,5.2,3.45]);P.add(loft([[0,1,1],[.2,1,1]],{seg:12}),'#7a4a2a',[0,6.8,3.3],{r:[Math.PI/2,0,0],s:[1,1,.6]});
  for(const [y,a] of[[12,.3],[19,2.4],[25,-.5]])P.add(block(.9,1.4,.4,.15),D,[Math.sin(a)*(3.55-(y-3.6)*.04),y,Math.cos(a)*(3.55-(y-3.6)*.04)],{r:[0,a,0]});
  g.add(P.mesh());
  const lamp=new THREE.Mesh(new THREE.CylinderGeometry(1.9,1.9,2.6,20),new THREE.MeshStandardMaterial({color:0xfff1b0,emissive:0xffd166,emissiveIntensity:1.4,roughness:.2}));lamp.position.y=32.5;g.add(lamp);
  g.position.set(x,H(x,z),z);g.userData.glow=1;return g}
function ruins(x,z,rnd){const THREE=T(),g=new THREE.Group(),{Part,loft,tube,ball,ring,block,tone}=Fig.kit,TAU=Math.PI*2,P=Part(),st=(x,y,z)=>tone('#b3b39c',.06*Math.sin(x*1.7+z*1.3)+.05*Math.sin(y*2.1)),moss='#5f9a45';
  /* plataforma de dos graons, rodona de vuit costats */
  P.add(loft([[-.6,16.5,16.5],[.6,16.4,16.4],[.8,15.6,15.6],[1.6,15.4,15.4]],{seg:8,sub:1}),st,[0,0,0],{r:[0,Math.PI/8,0]});
  /* columnes estriades, trencades a alçades diferents, amb capitell les que queden senceres */
  const fl=a=>1+.07*Math.abs(Math.sin(a*6));
  for(let k=0;k<7;k++){const a=k/7*TAU,h=4+rnd()*11,cx=Math.cos(a)*12,cz=Math.sin(a)*12;
    P.add(block(3.4,.9,3.4,.25),st,[cx,2.05,cz]);P.add(loft([[2.4,1.35,1.35],[2.4+h*.5,1.22,1.22],[2.4+h,1.15,1.15]],{seg:20,mod:fl}),st,[cx,0,cz]);
    if(h>11)P.add(block(3.2,.9,3.2,.25),st,[cx,2.9+h,cz]);else P.add(ball(10,6),moss,[cx,2.4+h,cz],{s:[1.3,.45,1.3]})}
  P.add(tube([[-4.5,0,0,1.25],[4.5,0,0,1.15]],{seg:18}),st,[4,2.8,9],{r:[0,.6,0]});P.add(block(3,1,3,.25),st,[-7,2.1,-6],{r:[.2,.5,.15]});
  /* cap de pedra adormit, mig colgat: front, galtes, nas, celles, ulls tancats i boca */
  const hd=new THREE.SphereGeometry(7,28,20),p=hd.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i)/7,zz=p.getZ(i)/7;p.setXYZ(i,p.getX(i)*(1-.14*Math.max(0,-y)),p.getY(i)*1.15,p.getZ(i)*(.9+.08*Math.max(0,zz)*(1-y*y)))}hd.computeVertexNormals();
  P.add(hd,(x,y,z)=>y>4.2+Math.sin(x*1.3)*.8?moss:st(x,y,z),[0,6,0]);
  P.add(tube([[0,9.4,6.2,.55],[0,7.4,6.9,.9],[0,5.8,7.3,1.15]],{seg:12}),st);
  for(const s of[-1,1]){P.add(tube([[s*.9,9.6,6.1,.4],[s*2.6,10,5.5,.45],[s*4,9.5,4.6,.3]],{seg:8}),st);P.add(tube([[s*1.3,8.6,6.25,.14],[s*2.6,8.3,6,.16],[s*3.8,8.6,5.2,.12]],{seg:6}),'#5a5c4e')}
  P.add(tube([[-2,4.3,6.3,.3],[0,4.6,6.6,.45],[2,4.3,6.3,.3]],{seg:8}),'#6d6f5e');
  g.add(P.mesh());g.position.set(x,H(x,z)-.4,z);g.rotation.y=rnd()*6;return g}
/* porta de roca: dos pilars gruixuts de lloses apilades, desiguals, i un pont de pedra ample a sobre amb herba i liquen. De dalt es veu el forat i les dues potes */
function stoneArch(x,z,rnd){const THREE=T(),g=new THREE.Group(),{Part,ball,tone}=Fig.kit,P=Part();
  const R=(cx,cy,cz,sx,sy,sz,sd)=>{const b=new THREE.IcosahedronGeometry(1,2),q=b.attributes.position;for(let i=0;i<q.count;i++){const a=q.getX(i),d=q.getY(i),e=q.getZ(i),k=1+.16*Math.sin(a*3.1+sd)+.13*Math.sin(e*3.7+sd*2)+.1*Math.sin(d*4.3+sd*3),c=v=>Math.sign(v)*Math.pow(Math.abs(v),.72);q.setXYZ(i,c(a)*k,c(d)*k,c(e)*k)}b.computeVertexNormals();
    P.add(b,(u,v,w)=>v>.72&&cy>11?tone('#6fa648',.08*Math.sin(u*9+w*7)):tone(['#a59c8e','#968d80','#b0a797'][Math.abs(Math.round(sd))%3],.06*Math.sin(v*5+sd)),[cx,cy,cz],{s:[sx,sy,sz],r:[0,sd,0],flat:1})};
  for(const m of[-1,1]){R(m*10.5,1,0,5.4,3,5,1+m);R(m*10.2,5,.3*m,4.4,2.7,4.3,4+m);R(m*9.6,8.8,-.2*m,4.1,2.5,3.9,7+m)}
  R(-5.6,12.4,.2,5,2.5,4.1,10);R(5.6,12.6,-.2,5.2,2.4,4.2,12);R(0,13.3,0,5,2.3,4.3,15);
  R(-16.5,.4,3.2,2.3,1.6,2,20);R(15.8,.4,-3.6,2.6,1.7,2.2,23);R(5,.1,4.4,1.3,.9,1.2,26);
  const m=P.mesh();g.add(m);g.position.set(x,H(x,z)-.4,z);g.rotation.y=Math.atan2(VC.x-x,VC.z-z);return g} /* el forat mira a la muntanya: es veu des del camí */
function lagoon(x,z,rnd){const THREE=T(),g=new THREE.Group(),y=H(x,z);
  const sd=new THREE.Mesh(new THREE.CircleGeometry(24,36),M(0xf1d9a0,{roughness:.95,polygonOffset:true,polygonOffsetFactor:-2}));sd.rotation.x=-Math.PI/2;sd.position.y=.25;g.add(sd);
  const wt=new THREE.Mesh(new THREE.CircleGeometry(18,36),new THREE.MeshStandardMaterial({color:0x4fd8e6,roughness:.08,metalness:.1,polygonOffset:true,polygonOffsetFactor:-4}));wt.rotation.x=-Math.PI/2;wt.position.y=.4;g.add(wt);
  g.position.set(x,y,z);for(let k=0;k<4;k++){const a=k*1.7+rnd(),px=x+Math.cos(a)*22,pz=z+Math.sin(a)*22;const pm=palm(px,pz,rnd);pm.position.set(Math.cos(a)*22,H(px,pz)-y,Math.sin(a)*22);g.add(pm)}return g}
function corals(root){const THREE=T();let s=555;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647};const cols=[0xff6f91,0xffb400,0x9b7bff,0x3fe0ff,0xff8a3d];
  for(let k=0;k<46;k++){const a=rnd()*6.28,r=coastR(a)+6+rnd()*26,x=Math.cos(a)*r,z=Math.sin(a)*r,y=Math.min(H(x,z),-2.6);const g=new THREE.Group();
    for(let j=0;j<3;j++){const cl=cols[Math.floor(rnd()*cols.length)],m=j%2?new THREE.Mesh(new THREE.ConeGeometry(.7,2.6,6),M(cl,{roughness:.5})):new THREE.Mesh(new THREE.SphereGeometry(1+rnd(),10,8),M(cl,{roughness:.5}));m.position.set((rnd()-.5)*3,j%2?1.2:.4,(rnd()-.5)*3);g.add(m)}
    g.position.set(x,y,z);(DECOR||root).add(g)}}
/* bosquets: arbres de mides diferents agrupats, amb arbustos a sota (a la natura creixen junts) */
function grove(zone,fns,per,spread,under,coast){return(x,z,rnd)=>{const THREE=T(),g=new THREE.Group();
  for(let k=0,n=0;k<per*6&&n<per;k++){const a=rnd()*6.28,r=rnd()*spread,tx=x+Math.cos(a)*r,tz=z+Math.sin(a)*r,u=Math.hypot(tx,tz)/coastR(Math.atan2(tz,tx));
    if(zoneAt(tx,tz)!==zone||roadD(tx,tz)<9||slope(tx,tz)>.8||(coast?(u<.84||u>1.01):u>.93))continue;if(PIT&&Math.hypot(tx-PIT.x,tz-PIT.z)<20)continue;
    const t=fns[Math.floor(rnd()*fns.length)](tx,tz,rnd);t.scale.multiplyScalar(.7+rnd()*.7);g.add(t);n++;
    if(under&&rnd()<.6){const bx=tx+(rnd()-.5)*8,bz=tz+(rnd()-.5)*8;if(roadD(bx,bz)>7)g.add(under(bx,bz,rnd))}}
  return g}}function deadTree(x,z,rnd){const THREE=T(),g=new THREE.Group(),m=LP(0x2a201e);const tr=new THREE.Mesh(new THREE.CylinderGeometry(.3,.7,7,5),m);tr.position.y=3.5;g.add(tr);
  for(let i=0;i<3;i++){const b=new THREE.Mesh(new THREE.CylinderGeometry(.15,.3,3.5,4),m);b.position.set(0,4.5+i*1.1,0);b.rotation.z=(i%2?1:-1)*(.7+rnd()*.4);b.rotation.y=rnd()*6;b.translateY(1.4);g.add(b)}
  g.position.set(x,H(x,z),z);g.rotation.y=rnd()*6;return g}
function vent(x,z,rnd){const THREE=T(),g=new THREE.Group(),{Part,loft,tube,ball,ring,block,tone}=Fig.kit,TAU=Math.PI*2,P=Part();
  /* boca de fumarola: con de roca fosca amb vora esquerdada i brillantor de lava al fons */
  P.add(loft([[0,3.4,3.4],[1,2.6,2.6],[2.2,1.7,1.7],[2.4,1.55,1.55],[2.3,1.3,1.3],[1.9,1.2,1.2]],{seg:18,mod:a=>1+.1*Math.sin(a*7)}),(x,y)=>y>2.1?'#3a2a26':tone('#2a1e1e',.04*Math.sin(x*3)));
  for(let k=0;k<5;k++){const a=k/5*TAU+rnd();P.add(tube([[Math.cos(a)*2.9,.1,Math.sin(a)*2.9,.1],[Math.cos(a)*1.8,2.1,Math.sin(a)*1.8,.08]],{seg:4}),'#ff6a00')}
  g.add(P.mesh());
  const l=new THREE.Mesh(new THREE.CircleGeometry(1.25,16),new THREE.MeshStandardMaterial({color:0xff6a00,emissive:0xff4500,emissiveIntensity:1.6}));l.rotation.x=-Math.PI/2;l.position.y=2;g.add(l);g.userData.glow=rnd()*6;g.userData.vent=rnd()*6;
  g.position.set(x,H(x,z),z);return g}
/* camí: cinta de terra amb vores de pedres, i ponts de fusta on el terra queda per sota */
function road(){
  const THREE=T(),g=new THREE.Group(),pts=[];
  for(let i=0;i<=2000;i++){const t=i/2000,[x,z]=SPIRAL(t);pts.push({x,z,y:t>.995?Math.max(hpAt(t),SUM-1.2):hpAt(t)})}
  /* passeig continu i una mica aixecat: fusta a la platja, llambordes a la selva, roca fosca al volcà */
  const W=4.4,pos=[],col=[],idx=[],aL=[],aK=[],aS=[],c=new THREE.Color(),c2=new THREE.Color();
  const planks=[],stones=[],posts=[];let vi=0,along=0;
  /* material per zona (0 platja, 1 selva, 2 volcà), suavitzat perquè el canvi no sigui sobtat */
  let kind=pts.map(p=>Math.min(2,zoneAt(p.x,p.z)));for(let pass=0;pass<3;pass++){const o=kind.slice();for(let i=0;i<kind.length;i++){let s=0,n=0;for(let k=-6;k<=6;k++){const j=i+k;if(j>=0&&j<o.length){s+=o[j];n++}}kind[i]=s/n}}
  for(let i=0;i<pts.length;i++){
    const p=pts[i],q=pts[Math.min(pts.length-1,i+1)],o=pts[Math.max(0,i-1)];let tx=q.x-o.x,tz=q.z-o.z;const L=Math.hypot(tx,tz)||1;tx/=L;tz/=L;const nx=-tz,nz=tx;
    if(i)along+=Math.hypot(p.x-pts[i-1].x,p.z-pts[i-1].z);
    const ground=H0(p.x,p.z),pit=PIT&&Math.hypot(p.x-PIT.x,p.z-PIT.z)<12,bridge=!pit&&ground<p.y-1.4;
    p.nx=nx;p.nz=nz;p.br=bridge;p.pit=pit;
    const Wp=TRAP&&Math.hypot(p.x-TRAP.c.x,p.z-TRAP.c.z)<26?2:W; /* camí estret */
    /* secció: vora baixa, cantell, superfície, cantell, vora baixa */
    for(const [s,dy,e] of[[-1.12,-.35,0],[-1,.3,1],[1,.3,1],[1.12,-.35,0]]){pos.push(p.x+nx*Wp*s,p.y+dy,p.z+nz*Wp*s);aL.push(along);aK.push(kind[i]);aS.push(e?s:s*2);col.push(1,1,1)}
    if(i>0&&!pts[i-1].br&&!p.br&&!pts[i-1].pit&&!pit){const a=vi-4;for(let k=0;k<3;k++)idx.push(a+k,vi+k,a+k+1,a+k+1,vi+k,vi+k+1)}
    vi+=4;
    if(bridge&&!pit&&i%2===0)planks.push(p);
    if(!bridge&&!pit&&i%3===0&&kind[i]>.5)for(const s of[-1,1])stones.push([p.x+nx*(Wp*1.12+.4)*s,p.y-.2,p.z+nz*(Wp*1.12+.4)*s,i*7+s]);
    if(!bridge&&!pit&&i%10===0&&kind[i]<=.5)for(const s of[-1,1])posts.push([p.x+nx*(Wp*1.12+.3)*s,p.y,p.z+nz*(Wp*1.12+.3)*s]);
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  geo.setAttribute('aL',new THREE.Float32BufferAttribute(aL,1));geo.setAttribute('aK',new THREE.Float32BufferAttribute(aK,1));geo.setAttribute('aS',new THREE.Float32BufferAttribute(aS,1));geo.setIndex(idx);geo.computeVertexNormals();
  const rmat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2});
  rmat.onBeforeCompile=sh=>{
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float aL;attribute float aK;attribute float aS;varying float vL;varying float vK;varying float vS;').replace('#include <begin_vertex>','#include <begin_vertex>\nvL=aL;vK=aK;vS=aS;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vL;varying float vK;varying float vS;float hh(float x){return fract(sin(x*12.9898)*43758.5453);}').replace('#include <color_fragment>',`#include <color_fragment>
      /* fusta: taulons travessers amb junta fosca */
      float pl=vL/1.5,pf=fract(pl),pid=floor(pl);
      vec3 wood=vec3(.5,.26,.1)*(.72+.42*hh(pid))*(.92+.08*sin(vS*38.+hh(pid)*30.))*mix(.45,1.,smoothstep(0.,.07,pf)*smoothstep(1.,.93,pf));
      /* llambordes irregulars: cantons arrodonits, junta fosca, cantell il·luminat i cada pedra d'un to */
      float row=floor((vS+1.)*2.),rw=2.2,ofs=hh(row+3.)*2.+.12*sin(vL*.9+row*2.),cl=vL/2.9+ofs,ci=floor(cl);
      vec2 lp=vec2((fract(cl)-.5)*2.9,(fract((vS+1.)*2.)-.5)*rw),hb=vec2(1.45,rw*.5)-.13;
      float rr=.32+.2*hh(ci+row*7.),sd=length(max(abs(lp)-hb+rr,0.))-rr,id=hh(ci*1.3+row*31.),mort=1.-smoothstep(-.1,.02,sd);
      vec3 st=mix(vec3(.66,.56,.42),vec3(.5,.47,.44),id)*(.82+.34*hh(id*57.));st=mix(st,vec3(.68,.47,.34),step(.86,hh(id*91.))*.5);
      st*=1.+.22*smoothstep(-.34,-.08,sd)*sign(lp.y*.6+lp.x*.4)*step(sd,0.);
      vec3 cob=mix(vec3(.2,.15,.11),st,mort);
      /* muntanya: les mateixes lloses, més fredes */
      vec3 rock=mix(vec3(.12,.11,.11),mix(vec3(.42,.4,.4),vec3(.3,.3,.33),id)*(.85+.3*hh(id*57.)),mort);
      vec3 top=vK<1.?mix(wood,cob,vK):mix(cob,rock,vK-1.);
      float edge=smoothstep(1.,1.3,abs(vS));
      diffuseColor.rgb=mix(top,top*.7,edge);`)};
  const rm=new THREE.Mesh(geo,rmat);rm.receiveShadow=true;g.add(rm);
  /* pals de fusta a la platja */
  {const pg2=new THREE.CylinderGeometry(.28,.32,1.6,6),pmi=new THREE.InstancedMesh(pg2,M(0x8a5a32),posts.length),d2=new THREE.Object3D();
    posts.forEach(([x,y,z],k)=>{d2.position.set(x,y+.4,z);d2.rotation.set(0,k,0);d2.updateMatrix();pmi.setMatrixAt(k,d2.matrix)});pmi.castShadow=true;g.add(pmi)}
  /* pedres de la vora */
  const sg=new THREE.IcosahedronGeometry(.75,1); /* pedretes: amb menys cares es veuen igual i la gràfica en dibuixa 4 vegades menys */{const q=sg.attributes.position;for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i),z=q.getZ(i),k=1+.12*Math.sin(x*6+z*4)+.08*Math.sin(y*7);q.setXYZ(i,x*k,y*k,z*k)}sg.computeVertexNormals()}const d=new THREE.Object3D(),smt=new THREE.MeshStandardMaterial({roughness:.8}),sc={};
  /* per trossos: les que queden fora de la pantalla no es dibuixen (abans sempre es dibuixaven totes) */
  for(const q of stones)(sc[cellOf(q[0],q[2])]||=[]).push(q);
  for(const k0 in sc){const sm=new THREE.InstancedMesh(sg,smt,sc[k0].length);sc[k0].forEach(([x,y,z,sd],k)=>{const r=hash2(sd,3);d.position.set(x,y+.1,z);d.rotation.set(r*6,r*13,0);d.scale.set(1+r*.6,.6+r*.4,1);d.updateMatrix();sm.setMatrixAt(k,d.matrix);
    zoneMix(x,z,c,c2,2);c.lerp(c2.setHex(0xffffff),.25).multiplyScalar(.9+r*.25);sm.setColorAt(k,c)});sm.computeBoundingSphere();sm.matrixAutoUpdate=false;GRASS.add(sm);g.add(sm)} /* tan petites que la seva ombra no es veu */
  /* ponts */
  const pg=new THREE.BoxGeometry(1.1,.4,W*2+1.2),pm=new THREE.InstancedMesh(pg,M(0xa8743f),planks.length);
  planks.forEach((p,k)=>{d.position.set(p.x,p.y+.15,p.z);d.rotation.set(0,Math.atan2(p.nx,p.nz),0);d.scale.set(1,1,1);d.updateMatrix();pm.setMatrixAt(k,d.matrix)});pm.castShadow=true;g.add(pm);
  planks.forEach((p,k)=>{if(k%3)return;for(const s of[-1,1]){const po=new THREE.Mesh(new THREE.CylinderGeometry(.25,.3,3.6,5),M(0x6b4226));po.position.set(p.x+p.nx*(W+.7)*s,p.y+1.2,p.z+p.nz*(W+.7)*s);g.add(po)}});
  for(let i=1;i<planks.length;i++){const a=planks[i-1],b=planks[i];if(Math.hypot(a.x-b.x,a.z-b.z)>4)continue;for(const s of[-1,1]){const A=new THREE.Vector3(a.x+a.nx*(W+.7)*s,a.y+2.6,a.z+a.nz*(W+.7)*s),B=new THREE.Vector3(b.x+b.nx*(W+.7)*s,b.y+2.6,b.z+b.nz*(W+.7)*s),r=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,A.distanceTo(B),4),M(0xc8a165));r.position.copy(A).add(B).multiplyScalar(.5);r.lookAt(B);r.rotateX(Math.PI/2);g.add(r)}}
  {const l=g.children.filter(o=>o!==rm&&!o.isInstancedMesh);l.forEach(o=>o.updateMatrixWorld());mergeMeshes(l).forEach(m=>g.add(m));l.forEach(o=>g.remove(o))}
  return g;
}
/* el forat de la liana: un avenc fosc amb roques i arrels a la vora, i un arbre gegant (tronc retorçat, arrels d'esperó i capçada enorme)
   que hi estén una branca. D'allà penja una liana de veritat: una corda de punts amb física (verlet) que es corba, es gronxa i té fulles */
let LIANA=null;
function pitMesh(){
  if(!PIT)return null;const THREE=T(),g=new THREE.Group(),{Part,tube,loft,ball,block,mix,smooth}=Fig.kit,V=(x,y,z)=>new THREE.Vector3(x,y,z),TAU=Math.PI*2;
  const a=PIT.a,b=PIT.b,dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz),nx=-dz/L,nz=dx/L,side=(PIT.x*nx+PIT.z*nz)>0?-1:1; /* arbre cap a la muntanya, perquè la càmera el vegi darrere el forat */
  const bx=nx*side,bz=nz*side; /* del forat cap a l'arbre */
  let sd=5;const rr=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
  const tx=PIT.x+bx*25,tz=PIT.z+bz*25,ty=H(tx,tz)-1,top=V(PIT.x,PIT.y+40,PIT.z),still=[],add=m=>{still.push(m);return m};
  /* ---- arbre gegant: tronc de cordes retorçades, arrels d'esperó, molsa a baix ---- */
  const bark=(x,y,z)=>{const w=.5+.5*Math.sin(Math.atan2(z,x)*7+y*.17+Math.sin(y*.4)*.5);return mix(mix(mix('#3d2618','#8c6240',w),'#a87c52',smooth(.8,1,w)*.6),'#5f8f35',(1-smooth(0,9,y+Math.sin(x*2+z)*2))*.75)};
  const B=Part();
  B.add(loft([[-4,11.5,10.5],[0,9.2,8.8],[5,7,6.8,.2],[13,5.9,5.6,.9],[23,5.3,5.1,-.5],[32,5.8,5.5,.2],[39,4.6,4.4,.4],[47,2,2],[52,.4,.4]],{seg:42,sub:5,mod:(q,k)=>1+.13*Math.sin(q*7+k*9.5)+.06*Math.sin(q*13-k*6)}),bark);
  for(let k=0;k<9;k++){const q=k/9*TAU+.25,c=Math.cos(q),s=Math.sin(q),l=.9+rr()*.3;if(c*-bx+s*-bz>.55)continue;B.add(tube([[c*3,10,s*3,2.4],[c*7,4.6,s*7,2.3],[c*10.5*l,1.4,s*10.5*l,1.6],[c*14*l,.2,s*14*l,.9],[c*17*l,-1.4,s*17*l,.15]],{seg:9}),bark)}
  for(const [q,l,y,r] of[[1.1,15,37,1.9],[2.6,14,40,1.7],[4.2,15,36,1.9],[5.4,12,42,1.5]]){const c=Math.cos(q),s=Math.sin(q);B.add(tube([[c*2,y-7,s*2,r*1.25],[c*l*.5,y+1,s*l*.5,r],[c*l,y+7,s*l,r*.4]],{seg:8}),bark)}
  {const m=B.mesh();m.position.set(tx,ty,tz);add(m)}
  /* arrels grosses que surten del tronc, s'agafen a la vora i cauen dins el forat */
  const RT=Part(),gy=(x,z)=>Math.max(H0(x,z),PIT.y-1.5);
  for(const [o,r,dep] of[[-13,.75,11],[-10,1.15,20],[-6.4,.6,9],[-3.6,1.35,15],[.6,.7,24],[3.4,1.1,12],[7,1.3,21],[10.2,.65,14],[13,.9,9]]){const px=-bz,pz=bx,P=[],w1=(rr()-.5)*3,w2=(rr()-.5)*.22;
    for(const [u,w,h2] of[[21,.42,2.4],[17.8,.7,.5]]){const x=PIT.x+bx*u+px*(o*w+w1*(1-w)),z=PIT.z+bz*u+pz*(o*w+w1*(1-w));P.push([x,gy(x,z)+h2,z,r*1.25])}
    const f=Math.sqrt(Math.max(1,190-o*o)),q=Math.atan2(bz*f+pz*o,bx*f+px*o),C=(rad,y,rd,t)=>[PIT.x+Math.cos(q+t)*rad,PIT.y+y,PIT.z+Math.sin(q+t)*rad,rd];
    P.push(C(13.6,.35,r,w2),C(11.6,-1.6,r*.9,0),C(11,-5,r*.75,-w2),C(10.4,-dep*.65,r*.45,w2*1.4),C(9.4,-dep,.05,0));
    RT.add(tube(P,{seg:8}),(x,y,z)=>mix(mix(mix('#5b3c26','#8c6240',.5+.5*Math.sin(x*1.7+y*.9+z*1.3)),'#6f9a3a',smooth(.55,1,Math.sin(x*.8+z*.7))*.6*smooth(-3,1,y-PIT.y)),'#1a1713',smooth(3,24,PIT.y-y)*.85))
    if(r>1)RT.add(tube([C(11.5,-2,r*.6,0),C(10.8,-5,r*.42,.16),C(10.3,-9,.22,.24),C(9.8,-12.5,.03,.2)],{seg:6}),'#5f4029')}
  for(let k=0;k<16;k++){const q=rr()*TAU,c=Math.cos(q),s=Math.sin(q),y=PIT.y,l=5+rr()*11;RT.add(tube([[PIT.x+c*12.6,y+.3,PIT.z+s*12.6,.3],[PIT.x+c*11.2,y-1.8,PIT.z+s*11.2,.27],[PIT.x+c*(10.8-rr()),y-l*.6,PIT.z+s*10.8,.17],[PIT.x+c*10.6,y-l,PIT.z+s*(10.6-rr()),.03]],{seg:5}),k%3?'#7a5434':'#6f9a3a')}
  add(RT.mesh());
  /* capçada per pisos: fosca i blavosa a baix, clara a dalt; una part va amb la branca */
  const can=[[0,50,0,11.5,1],[1,66,0,6.5,3]];for(const [n,R0,y,r,c,o] of[[8,13.5,45,7.6,0,.2],[7,10,52.5,8.2,1,.6],[5,6,60,7.2,2,.1]])for(let k=0;k<n;k++){const q=o+k/n*TAU;can.push([Math.cos(q)*R0*(.9+rr()*.2),y+rr()*2.5,Math.sin(q)*R0*(.9+rr()*.2),r*(.88+rr()*.25),c])}
  const LC=[0x3f9a48,0x5bb344,0x84cb4c,0xaee05f],leafy=(x,y,z,r,c)=>{const l=lump(r,LC[c],rr);l.scale.y*=.74;l.position.set(x,y,z);return l};
  can.forEach(([x,y,z,r,c])=>add(leafy(tx+x,ty+y,tz+z,r,c)));
  /* lianes i molsa que pengen de la capçada */
  {const MP=Part();for(let k=0;k<18;k++){const q=rr()*TAU,r=6+rr()*13,x=tx+Math.cos(q)*r,z=tz+Math.sin(q)*r,y=ty+41,l=7+rr()*12;if(Math.hypot(x-PIT.x,z-PIT.z)<9)continue;MP.add(tube([[x,y+3,z,.24],[x+.5,y-l*.5,z,.2],[x-.3,y-l,z+.4,.05]],{seg:5}),k%3?'#5b8f35':'#79ab42');for(let j=1;j<4;j++)MP.add(ball(6,4),'#6fb23e',[x+(j%2?.6:-.5),y-l*j/4,z],{s:[.75,.22,.5],r:[0,j,.3]})}add(MP.mesh())}
  /* ---- branca: peça a part, perquè es dobla quan la liana aguanta pes ---- */
  const bough=new THREE.Group(),P0=V(tx,ty+31,tz),bl=Math.hypot(top.x-tx,top.z-tz),rise=top.y+1.4-P0.y,at=(u,up)=>[-bx*bl*u,rise*u+Math.sin(Math.min(1,u)*Math.PI)*up,-bz*bl*u];bough.position.copy(P0);
  {const Q=Part();Q.add(tube([[bx*3,-3,bz*3,4],[...at(.16,3.5),3.5],[...at(.4,5.5),2.7],[...at(.7,4.2),2.1],[...at(1,0),1.3],[...at(1.14,-1),.7],[...at(1.26,-1),.12]],{seg:12,sub:6}),(x,y,z)=>mix(mix('#4a2f1d','#8c6240',.5+.5*Math.sin(x*1.1+z*1.3+y*2)),'#6f9f3a',smooth(.2,.9,Math.sin(x*.9-z*.8+1))*.5));
    Q.add(tube([[...at(.45,6),1.5],[-bx*bl*.6+bz*6,rise*.6+10,-bz*bl*.6-bx*6,.9],[-bx*bl*.65+bz*11,rise*.6+13,-bz*bl*.65-bx*11,.2]],{seg:7}),bark);
    for(const t of[-.5,.1,.7])Q.add(new THREE.TorusGeometry(1.75,.42,6,16),t>.5?'#7bb03a':'#8fc24a',[-bx*(bl+t),rise+.1,-bz*(bl+t)],{r:[0,Math.atan2(-bx,-bz),t*.3]});
    const l=[Q.mesh()];for(const [u,s2,y,r,c] of[[.42,5,9,6,0],[.55,-5,10,5.6,1],[.72,3,11,5,2],[1.2,-4.2,-1.5,4.6,2],[1.22,3.8,-1.2,4.8,1],[1.36,-.4,-2,4.2,2],[1.02,-5.8,3,4.4,1],[1,5.8,3.4,4.6,2],[1.1,.2,3.6,5,3],[.6,10.5,14,4.8,2]])l.push(leafy(-bx*bl*u+bz*s2,rise*u+y,-bz*bl*u-bx*s2,r,c));
    l.forEach(m=>m.updateMatrixWorld(true));mergeMeshes(l).forEach(m=>bough.add(m));g.add(bough)}
  const rope0=top.clone().sub(P0),bAx=V(-bz,0,bx); /* eix de la branca: girar-hi en positiu abaixa la punta */
  if(rope0.clone().applyAxisAngle(bAx,.1).y>rope0.y)bAx.negate();
  /* ---- avenc de roca: capes amb lleixes que s'enfosqueixen, vora trencada ---- */
  const rin=q=>12.1+1.5*(fbm(Math.cos(q)*2+7,Math.sin(q)*2+3,3)-.5),DEP=34;
  {const NA=72,Y=[];for(let y=0;y>-DEP;y-=1.05)Y.push(y);Y.push(-DEP);const pos=[],col=[],idx=[],c=new THREE.Color(),c2=new THREE.Color(),RK=[0xb39a78,0x8f7c66,0xa78b6a,0x7d6f62,0x9c8268];
    const push=(q,r,y,hex,k)=>{pos.push(PIT.x+Math.cos(q)*r,y,PIT.z+Math.sin(q)*r);c.setHex(hex);c.multiplyScalar(k);col.push(c.r,c.g,c.b)};
    /* de fora cap a dins: prat, terra, vora i paret */
    const RO=[[19.4,-.4,0x8fd03c],[17.3,.3,0x93d63f],[15.6,.35,0x9ac04c],[14.1,.75,0x8a6a44]],NJ=RO.length+Y.length;
    for(let i=0;i<=NA;i++){const q=(i%NA)/NA*TAU,ri=rin(q),wb=fbm(Math.cos(q)*3,Math.sin(q)*3+5,2);
      RO.forEach(([r,h2,hx],j)=>{const rq=r+(j?(wb-.5)*1.2:0),x=PIT.x+Math.cos(q)*rq,z=PIT.z+Math.sin(q)*rq;push(q,rq,H0(x,z)+h2-(r>16?smooth(.75,.9,Math.abs(Math.cos(q)*dx+Math.sin(q)*dz)/L)*1.5:0),hx,1)});
      const yr=H0(PIT.x+Math.cos(q)*ri,PIT.z+Math.sin(q)*ri)+.45;
      Y.forEach((y,j)=>{const sl=-y+wb*2.4,lay=Math.floor(sl/3.7),fr=sl/3.7-lay,n=fbm(Math.cos(q)*4+lay*3.1,Math.sin(q)*4-y*.12,3)-.5,r=ri-1.15*fr*(j?1:0)+n*1.9*Math.min(1,j*.4)-j*.035;
        const dk=1-smooth(3,25,-y)*.93;push(q,r,yr+y,j<2?0x7a5a3a:RK[(lay+5)%5],(j<2?1:.82+.3*(1-fr)+n*.5)*dk);if(j>1){const o=col.length;col[o-3]*=1-.12*(1-dk);col[o-1]*=1+.25*(1-dk)}})}
    for(let i=0;i<NA;i++)for(let j=0;j<NJ-1;j++){const A=i*NJ+j,D=A+NJ;idx.push(A,D,A+1,A+1,D,D+1)}
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));geo.setIndex(idx);
    const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,flatShading:true,side:THREE.DoubleSide}));m.receiveShadow=true;g.add(m)}
  /* roques a la vora, sense tapar el camí, i falgueres que hi pengen */
  for(let k=0;k<18;k++){const q=k/18*TAU+rr()*.2,c=Math.cos(q),s=Math.sin(q);if(Math.abs(c*dx/L+s*dz/L)>.86)continue;const r=13.6+rr()*1.6,x=PIT.x+c*r,z=PIT.z+s*r,m=lump(1.1+rr()*1.5,[0x9a8a74,0x857664,0xb09c80][k%3],rr,true);m.scale.y*=.75;m.position.set(x,H0(x,z)+.7,z);add(m)}
  {const fm=[0x4fa03a,0x6bb840,0x3b8c44].map(c=>M(c,{side:THREE.DoubleSide,flatShading:true}));
    for(let k=0;k<15;k++){const q=k/15*TAU+.12+rr()*.2,c=Math.cos(q),s=Math.sin(q);if(Math.abs(c*dx/L+s*dz/L)>.86)continue;const low=k%4===3,r=low?10.6:13.2,x=PIT.x+c*r,z=PIT.z+s*r,y=low?PIT.y-5-rr()*4:H0(x,z)+.8;
      for(let j=0;j<6;j++){const f=new THREE.Mesh(frond2(),fm[(k+j)%3]);f.position.set(x,y,z);f.rotation.y=-q+Math.PI+(j-2.5)*(low?.45:1.05);f.rotation.z=.2+rr()*.3;f.scale.setScalar(.42+rr()*.16);add(f)}}}
  /* cartell de perill */
  {const S1=Part();S1.add(tube([[0,-1,0,.3],[.1,4.6,0,.24]],{seg:7}),'#7a5230');const sh=new THREE.Shape();sh.moveTo(-1.9,0);sh.lineTo(1.9,0);sh.lineTo(0,3.2);const ex=(k,z)=>{const e=new THREE.ExtrudeGeometry(sh,{depth:.25,bevelEnabled:false});e.translate(0,-1.1,0);e.scale(k,k,1);e.translate(0,4.6,z);return e};S1.add(ex(1.22,.1),'#5e3d27');S1.add(ex(.95,.25),'#ffc83d');S1.add(block(.36,1.05,.2,.05),'#3a2418',[0,4.95,.52]);S1.add(ball(8,6),'#3a2418',[0,4.05,.55],{s:[.23,.23,.12]});
    const m=S1.mesh(),x=PIT.x+bx*10+dx/L*14.5,z=PIT.z+bz*10+dz/L*14.5;m.position.set(x,H0(x,z),z);m.rotation.y=Math.atan2(-bx,-bz);add(m)}
  still.forEach(m=>m.updateMatrixWorld(true));mergeMeshes(still).forEach(m=>g.add(m));
  /* ---- fons: negre, boira que gira a poc a poc i dos parells d'ulls que miren cap amunt ---- */
  const fx=[],flat=(geo,m,y)=>{const o=new THREE.Mesh(geo,m);o.rotation.x=-Math.PI/2;o.position.set(PIT.x,PIT.y+y,PIT.z);o.userData.noRay=1;g.add(o);return o};
  flat(new THREE.CircleGeometry(13,32),new THREE.MeshBasicMaterial({color:0x04090a,fog:false}),-DEP+1);
  const mt=canvasTex(256,256,(c,w,h)=>{c.clearRect(0,0,w,h);for(let k=0;k<46;k++){const q=rr()*TAU,d=Math.sqrt(rr())*78,x=w/2+Math.cos(q)*d,y=h/2+Math.sin(q)*d,r=20+rr()*28,e=c.createRadialGradient(x,y,0,x,y,r);e.addColorStop(0,'rgba(255,255,255,.17)');e.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=e;c.fillRect(0,0,w,h)}});
  for(const [y,o,s] of[[-15.5,.34,.09],[-19,.42,-.06],[-23,.5,.04]])fx.push([flat(new THREE.CircleGeometry(12.4,32),new THREE.MeshBasicMaterial({map:mt,color:0x8fc9bd,transparent:true,opacity:o,depthWrite:false,fog:false}),y),s,o]);
  const eyes=[];for(const [o,y,s,ph] of[[-3.2,-12.2,1,0],[4.8,-15.4,.72,2.3]]){const e=new THREE.Group(),em=new THREE.MeshBasicMaterial({color:0xffd23a,fog:false,toneMapped:false}),pm=new THREE.MeshBasicMaterial({color:0x120a05,fog:false}),hm=new THREE.MeshBasicMaterial({color:0x050807,fog:false});
    const hd=new THREE.Mesh(new THREE.SphereGeometry(1,16,12),hm);hd.scale.set(3.1,2.3,1.4);hd.position.z=-1;e.add(hd);const lid=new THREE.Group();e.add(lid);
    for(const k of[-1,1]){const w=new THREE.Mesh(new THREE.SphereGeometry(.92,14,10),em),p=new THREE.Mesh(new THREE.SphereGeometry(.4,10,8),pm);w.scale.set(1,1.1,.5);w.position.set(k*1.2,0,.4);p.scale.set(.55,1.25,.4);p.position.set(k*1.15,0,.85);lid.add(w,p)}
    e.position.set(PIT.x+bx*8.6-bz*o,PIT.y+y,PIT.z+bz*8.6+bx*o);e.lookAt(PIT.x-bx*22,PIT.y+20,PIT.z-bz*22);e.scale.setScalar(s);e.traverse(q=>q.userData.noRay=1);g.add(e);eyes.push([lid,ph])}
  /* ---- la liana: dues tiges trenades, amb física (verlet). 'pin' lliga la punta; 'str' l'estira i 'load' (0–1) doblega la branca ---- */
  const N=20,len=28,seg0=len*1.04/(N-1),pts=[],prev=[];for(let i=0;i<N;i++){pts.push(V(top.x,top.y-i*seg0,top.z));prev.push(pts[i].clone())}
  const RS=76,RD=7,vp=new Float32Array(2*(RS+1)*RD*3),vn=new Float32Array(vp.length),vc=new Float32Array(vp.length),vi=[],cA=new THREE.Color(0x5f9632),cB=new THREE.Color(0x9acb4c);
  for(let s=0;s<2;s++)for(let i=0;i<=RS;i++)for(let j=0;j<RD;j++){const o=((s*(RS+1)+i)*RD+j)*3,k=.8+.25*Math.sin(i*1.9+s*2),c=s?cB:cA;vc[o]=c.r*k;vc[o+1]=c.g*k;vc[o+2]=c.b*k;if(i<RS){const A=(s*(RS+1)+i)*RD+j,D=(s*(RS+1)+i)*RD+(j+1)%RD;vi.push(A,A+RD,D,D,A+RD,D+RD)}}
  const vg=new THREE.BufferGeometry();vg.setAttribute('position',new THREE.BufferAttribute(vp,3));vg.setAttribute('normal',new THREE.BufferAttribute(vn,3));vg.setAttribute('color',new THREE.BufferAttribute(vc,3));vg.setIndex(vi);
  const vine=new THREE.Mesh(vg,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.75,side:THREE.DoubleSide}));vine.castShadow=true;vine.frustumCulled=false;vine.userData.noRay=1;vine.userData.noLod=1;g.add(vine);
  const lfG=new THREE.BufferGeometry();lfG.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,.9,.18,.62,1.05,-.05,0, 1.05,-.05,0,.9,.18,.62,2.3,-.25,0, 0,0,0,1.05,-.05,0,.9,.18,-.62, 1.05,-.05,0,2.3,-.25,0,.9,.18,-.62],3));lfG.computeVertexNormals();
  const NL=26,NF=16,lm=new THREE.MeshStandardMaterial({roughness:.7,side:THREE.DoubleSide}),lvs=new THREE.InstancedMesh(lfG,lm,NL),fal=new THREE.InstancedMesh(lfG,lm,NF);[lvs,fal].forEach(m=>{m.frustumCulled=false;m.userData.noRay=1;g.add(m)});lvs.castShadow=true;
  for(let i=0;i<NL;i++)lvs.setColorAt(i,new THREE.Color([0x5fb63c,0x86cc4c,0x479f3c][i%3]));for(let i=0;i<NF;i++)fal.setColorAt(i,new THREE.Color([0x7cc244,0xa8d653,0xe0c24a][i%3]));
  const knot=new THREE.Mesh(new THREE.TorusKnotGeometry(.62,.3,36,7),new THREE.MeshStandardMaterial({color:0x86bb45,roughness:.8}));knot.castShadow=true;knot.userData.noRay=1;g.add(knot);
  /* zona: esfera on és ara mateix. Serveix per no fer-li ombra ni refer-ne la forma quan no surt a la pantalla. _om: sempre compta com de les que es mouen (Lod.shadows) */
  const zb=new THREE.Box3(),zona=new THREE.Sphere(),onEs=()=>{zb.setFromPoints(pts).getBoundingSphere(zona);zona.radius+=5};onEs();
  for(const m of[vine,lvs,knot]){m.userData.zona=zona;m._om={m:new THREE.Matrix4(),v:0,k:2,n:0,p:0,r:0,b:3,on:false}}
  const F=Array.from({length:NF},(_,i)=>({t:i<4?-i*2.5:1e9,p:V(0,0,0),v:V(0,0,0),r:rr()*6}));
  const gv=V(0,-70,0),tmp=V(0,0,0),tan=V(0,0,0),bn=V(0,0,0),q0=V(0,0,0),q1=V(0,0,0),ob=new THREE.Object3D(),crv=new THREE.CatmullRomCurve3(pts),rot=V(nx,0,nz);let acc=0,bend=0,bv=0,blink=0;
  LIANA={top,dir:V(dx/L,0,dz/L),rot,back:V(bx,0,bz),len,busy:false,pin:null,pts,str:1,load:0,
    /* fuetada en deixar-se anar: la punta rep una empenta contrària i el tros de baix es recargola */
    whip(v){for(let i=1;i<N;i++)prev[i].addScaledVector(v,-Math.pow(i/(N-1),3))},
    leaves(n){for(const f of F)if(n>0&&(f.t>4||f.t<0)){f.t=0;n--;f.p.set(top.x+(rr()-.5)*16,top.y+4+rr()*5,top.z+(rr()-.5)*16);f.v.set((rr()-.5)*5,-2-rr()*4,(rr()-.5)*5)}},
    blink(s){blink=s},
    vine,tick(dt,t,veu){
      /* la branca és una molla: baixa amb el pes i rebota quan queda lliure */
      const n0=Math.max(1,Math.ceil(dt/.012));for(let k=0;k<n0;k++){const h=dt/n0;bv+=((this.load*.085+(this.busy?0:Math.sin(t*.9)*.006))-bend)*190*h;bv*=Math.exp(-7*h);bend+=bv*h}
      bough.quaternion.setFromAxisAngle(bAx,bend);top.copy(rope0).applyAxisAngle(bAx,bend).add(P0);
      const seg=seg0*this.str;acc=Math.min(acc+dt,.1);const h=1/60;
      while(acc>=h){acc-=h;const gust=this.busy?0:Math.sin(t*1.05)*11+Math.sin(t*2.7)*4,cr=this.busy?0:Math.sin(t*.7+1)*5;
        for(let i=1;i<N;i++){const p=pts[i],q=prev[i];tmp.copy(p).sub(q).multiplyScalar(.988);q.copy(p);p.add(tmp).addScaledVector(gv,h*h).addScaledVector(this.dir,gust*h*h*(i/N)).addScaledVector(rot,cr*h*h*(i/N))}
        for(let it=0;it<18;it++){pts[0].copy(top);if(this.pin)pts[N-1].copy(this.pin);
          for(let i=0;i<N-1;i++){const p=pts[i],q=pts[i+1];tmp.copy(q).sub(p);const d=tmp.length()||1e-4,e=(d-seg)/d;
            if(i===0)q.addScaledVector(tmp,-e);else if(i===N-2&&this.pin)p.addScaledVector(tmp,e);else{p.addScaledVector(tmp,e*.5);q.addScaledVector(tmp,-e*.5)}}}}
      onEs();if(!veu&&!this.busy&&!this.pin)return; /* no es veu: la física segueix, però no cal refer la malla */
      const thin=1/Math.sqrt(this.str);
      for(let i=0;i<=RS;i++){const u=i/RS,x=u*(N-1),k=Math.min(N-2,Math.floor(x)),f=x-k,pa=pts[Math.max(0,k-1)],pb=pts[k],pc=pts[k+1],pd=pts[Math.min(N-1,k+2)];
        for(const c of['x','y','z']){const A=pa[c],B2=pb[c],C2=pc[c],D=pd[c];q0[c]=.5*(2*B2+(C2-A)*f+(2*A-5*B2+4*C2-D)*f*f+(3*B2-A-3*C2+D)*f*f*f);tan[c]=.5*((C2-A)+2*(2*A-5*B2+4*C2-D)*f+3*(3*B2-A-3*C2+D)*f*f)}
        tan.normalize();bn.crossVectors(tan,rot).normalize();q1.crossVectors(bn,tan);
        const w=(.95-.42*u)*thin;for(let s=0;s<2;s++){const tw=u*46+s*Math.PI,ox=Math.cos(tw)*.52*w,oy=Math.sin(tw)*.52*w;
          for(let j=0;j<RD;j++){const an=j/RD*TAU,cx=Math.cos(an),cy=Math.sin(an),o=((s*(RS+1)+i)*RD+j)*3,r=.6*w;for(let c=0;c<3;c++){const B3=bn.getComponent(c),Q3=q1.getComponent(c);vn[o+c]=B3*cx+Q3*cy;vp[o+c]=q0.getComponent(c)+B3*(ox+cx*r)+Q3*(oy+cy*r)}}}}
      vg.attributes.position.needsUpdate=vg.attributes.normal.needsUpdate=true;
      for(let i=0;i<NL;i++){const x=(.06+.9*i/NL)*(N-1),k=Math.floor(x),f=x-k;ob.position.copy(pts[k]).lerp(pts[k+1],f);ob.rotation.set(0,i*2.4,-.35+Math.sin(t*2.2+i)*.12);ob.scale.setScalar(.75+.45*((i*7)%5)/5);ob.updateMatrix();lvs.setMatrixAt(i,ob.matrix)}lvs.instanceMatrix.needsUpdate=true;
      knot.position.copy(pts[N-1]);tmp.copy(pts[N-1]).sub(pts[N-2]).normalize();knot.quaternion.setFromUnitVectors(q0.set(0,-1,0),tmp);
      /* fulles que cauen: unes poques sempre, i un grapat quan la branca rebota */
      F.forEach((f,i)=>{f.t+=dt;if(i<4&&(f.t>6.5||f.t>=0&&f.p.y===0)){f.t=0;f.p.set(top.x+(rr()-.5)*24,top.y+3,top.z+(rr()-.5)*24);f.v.set(1.5,-4.5,1)}
        const on=f.t>=0&&f.t<(i<4?6.5:4);if(on){f.p.addScaledVector(f.v,dt);f.p.x+=Math.sin(t*2.4+f.r)*dt*5;f.p.z+=Math.cos(t*2+f.r)*dt*4;f.v.y=Math.max(-9,f.v.y-dt*6)}
        ob.position.copy(f.p);ob.rotation.set(t*2+f.r,f.r*3+t,Math.sin(t*3+f.r));ob.scale.setScalar(on?.7:0);ob.updateMatrix();fal.setMatrixAt(i,ob.matrix)});fal.instanceMatrix.needsUpdate=true;
      fx.forEach(([m,s])=>m.rotation.z=t*s);
      blink=Math.max(0,blink-dt);eyes.forEach(([l,ph])=>{const c=(t+ph)%4.6;l.scale.y=blink>0?(Math.sin(t*26)>0?1.25:.08):c<.16?Math.max(.06,Math.abs(c-.08)/.08):1})}};
  return g;
}
/* anell de muntanyes verdes a l'horitzó i illots de roca a la llacuna */
function horizon(){
  const THREE=T(),g=new THREE.Group(),geo=new THREE.RingGeometry(1150,1750,160,8);
  {const sea=new THREE.Mesh(new THREE.RingGeometry(1100,2590,64,1),new THREE.MeshBasicMaterial({color:0x1b6fb4,toneMapped:false}));sea.rotation.x=-Math.PI/2;sea.position.y=-3;g.add(sea)}geo.rotateX(-Math.PI/2);
  const p=geo.attributes.position,col=new Float32Array(p.count*3),c=new THREE.Color();
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),r=Math.hypot(x,z),a=Math.atan2(z,x),k=(r-1150)/600,y=Math.min(150,260*(fbm(Math.cos(a)*2.6+4,Math.sin(a)*2.6,3)-.12))*Math.sin(Math.min(1,k*1.6)*Math.PI/2)-8;
    p.setY(i,y-6);c.setHex(k<.03?0xe9d7a8:0x5f9a52).lerp(new THREE.Color(0x6f9aa8),Math.min(1,k*1.3));col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b}
  geo.setAttribute('color',new THREE.BufferAttribute(col,3));geo.computeVertexNormals();
  g.add(new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1})));
  [[520,-330,26],[-560,-300,20],[640,240,18],[-470,330,24],[120,430,16],[-700,40,22]].forEach(([x,z,sz],i)=>{
    /* illots de roca naturals: pedra irregular amb un cim verd i una platgeta */
    const geo=new THREE.IcosahedronGeometry(sz,3),pp=geo.attributes.position;for(let j=0;j<pp.count;j++){const vx=pp.getX(j),vy=pp.getY(j),vz=pp.getZ(j),n=.75+.5*fbm(vx*.12+i*7,vz*.12+vy*.1,3);pp.setXYZ(j,vx*n,Math.max(-sz*.2,vy*n*.7),vz*n)}geo.computeVertexNormals();
    const rk=new THREE.Mesh(geo,M(0xa89a86,{roughness:.95}));rk.position.set(x,0,z);rk.rotation.y=i;rk.castShadow=true;g.add(rk);
    const bs=new THREE.Mesh(new THREE.CylinderGeometry(sz*1.25,sz*1.4,1.2,24),M(0xf1d9a0));bs.position.set(x,-.2,z);g.add(bs);
    if(i%2===0){const top=new THREE.Mesh(new THREE.SphereGeometry(sz*.7,16,10,0,Math.PI*2,0,1.1),M(0x5cb848,{roughness:.9}));top.position.set(x,sz*.35,z);top.scale.y=.55;g.add(top)}});
  return g;
}
/* barrera del Volcà: un mur de roca amb un tòtem que diu quin número cal treure, i una bola de pinxos al damunt */
let WALL=null;
function numTex(n){return canvasTex(256,256,(c,w,h)=>{c.textAlign='center';c.textBaseline='middle';c.font="900 190px 'Titols',sans-serif";
  c.fillStyle='rgba(40,30,20,.55)';c.fillText(n,118,146); /* el solc gravat */
  const g=c.createLinearGradient(0,40,0,220);g.addColorStop(0,'#fff1a8');g.addColorStop(.45,'#ffc93c');g.addColorStop(1,'#c27a12');c.fillStyle=g;c.lineWidth=8;c.strokeStyle='#5a3a10';c.strokeText(n,112,138);c.fillText(n,112,138);
  c.font="900 90px 'Titols',sans-serif";c.strokeText('+',196,82);c.fillText('+',196,82)})}
/* L'OGRE: plantat al mig del camí amb el garrot d'or. Cal treure el número del cartell. Al costat té el seu tron de pedra. */
let OGRE=null,CAVE=null;
const angd=a=>Math.atan2(Math.sin(a),Math.cos(a));
/* postures dels braços: [espatlla dreta, colze dret, espatlla esquerra, colze esquerre, garrot] */
const OP={idle:[-.35,-1.1,.1,-.35,.92],roar:[-2.9,-.3,-.7,-.9,3.0],run:[-2.5,-.6,-.4,-.8,2.6],sit:[-.55,-.95,-.55,-.95,2.6],reach:[-.35,-1.1,-1.6,-.05,.92],sad:[.1,-.2,.1,-.2,2.84]};
function opGet(o){return[o.arms[1].rotation.x,o.el[1].rotation.x,o.arms[0].rotation.x,o.el[0].rotation.x,o.club.rotation.x]}
function opSet(o,p){o.arms[1].rotation.x=p[0];o.el[1].rotation.x=p[1];o.arms[0].rotation.x=p[2];o.el[0].rotation.x=p[3];o.club.rotation.x=p[4]}
function opTo(o,p,ms){const a=opGet(o);return anim(ms,k=>{const e=ease(k);opSet(o,a.map((v,i)=>v+(p[i]-v)*e))})}
function uphill(c,d,r){const s=new (T().Vector3)(-d.z,0,d.x);return H(c.x+s.x*r,c.z+s.z*r)>=H(c.x-s.x*r,c.z-s.z*r)?s:s.negate()}
function ogreMesh(){const o=Fig.ogre();opSet(o,OP.idle);return o}
function wallMesh(i){const THREE=T(),g=new THREE.Group(),A=PATH[i],B=PATH[Math.min(PATH.length-1,i+1)];
  const d=new THREE.Vector3(B.x-A.x,0,B.z-A.z).normalize(),c=new THREE.Vector3((A.x+B.x)/2,0,(A.z+B.z)/2);c.y=H(c.x,c.z);
  g.position.copy(c);g.rotation.y=Math.atan2(d.x,d.z);
  const sd=uphill(c,d,18),sx=new THREE.Vector3(d.z,0,-d.x).dot(sd)>0?-1:1;
  /* cartell amb el número que cal treure, a l'altra banda del camí */
  /* tauleta de pedra amb el número gravat en or, a l'altra banda del camí */
  {const sh=new THREE.Shape();sh.moveTo(-3.6,0);sh.lineTo(3.6,0);sh.lineTo(3.6,7.2);sh.absarc(0,7.2,3.6,0,Math.PI,false);sh.lineTo(-3.6,0);
    const tb=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:1.3,bevelEnabled:true,bevelSize:.35,bevelThickness:.35,bevelSegments:2,curveSegments:16}),M(0x9d978b,{roughness:.9}));tb.position.set(sx*8.5,.2,-6.8);tb.castShadow=true;g.add(tb);
    const bs=new THREE.Mesh(new THREE.BoxGeometry(9.4,1.2,3.4),M(0x7f7a72,{roughness:.95,flatShading:true}));bs.position.set(sx*8.5,.4,-6.2);g.add(bs);
    for(const q of[-2.6,2.2]){const mo=new THREE.Mesh(new THREE.SphereGeometry(1.1,7,5),M(0x6aa83a,{flatShading:true}));mo.scale.y=.4;mo.position.set(sx*8.5+q,10.4-Math.abs(q)*.6,-6.2);g.add(mo)}}
  const disc=new THREE.Mesh(new THREE.PlaneGeometry(6.6,6.6),new THREE.MeshBasicMaterial({map:numTex(5),transparent:true}));disc.position.set(sx*8.5,6.6,-7.25);disc.rotation.y=Math.PI;g.add(disc);
  /* el tron, a la banda de muntanya i mirant el camí */
  /* lluny del castell i de les caselles */
  let tp=null,best=-1e9;for(const a of[0,-8,-16,-24,-32])for(const s of[16,20,24,-14,-17,-20]){const q=new THREE.Vector3(c.x+d.x*a+sd.x*s,0,c.z+d.z*a+sd.z*s),dc=CASTLE?Math.hypot(q.x-CASTLE.g.position.x,q.z-CASTLE.g.position.z):99;let dp=1e9;PATH.forEach(P=>{dp=Math.min(dp,Math.hypot(q.x-P.x,q.z-P.z))});const sc=Math.min(dc-34,dp-14)-Math.abs(a)*.05;if(sc>best){best=sc;tp=q}}
  tp.y=Math.min(H(tp.x,tp.z),c.y+6);
  const th=Fig.throne(),tf=new THREE.Vector3(c.x-tp.x,0,c.z-tp.z).normalize();th.position.copy(tp);th.rotation.y=Math.atan2(tf.x,tf.z);
  const o=ogreMesh();o.g.position.set(c.x+d.x*2,c.y,c.z+d.z*2);o.g.rotation.y=Math.atan2(-d.x,-d.z);o.home={p:o.g.position.clone(),r:o.g.rotation.y};OGRE=o;
  for(const q of[o.pain,o.dizzy,o.stars])actor(q);
  WALL={g,disc,i,d,ogre:o,tp,th,sit:tp.clone().addScaledVector(tf,3.2),sitR:th.rotation.y};
  const grp=new THREE.Group();grp.add(g);grp.add(th);grp.add(o.g);return grp}
let TERR_MAT=null; /* material del terreny: la cova fa servir la mateixa roca que la muntanya */
/* cova on s'amaguen els qui fugen de l'ogre (ell no hi cap): una sola cara de roca de la muntanya on la boca s'enfonsa cap endins i es fa fosca; des de fora es veu qui hi ha a dins */
/* el mateix color que la roca dels penya-segats del terreny en aquell punt (vegeu terrain()) */
function rockCol(x,y,z,c){const t=new (T().Color)();zoneMix(x,z,c,t,2);c.multiplyScalar(.95);if(zoneAt(x,z)===2){const p2=fbm(x*.045+7,z*.045-3,3);c.lerp(t.setHex(0xc9c4ba),sstep(55,90,y)*.5);if(p2>.25&&y<45)c.lerp(t.setHex(0x7a9a56),Math.min(1,(p2-.25)*3)*.45);const rd=1-Math.abs(fbm(x*.03+3,z*.03-8,3));if(rd>.82)c.lerp(t.setHex(0x5d5852),Math.min(1,(rd-.82)*5)*.6)}return c}
function caveMesh(ti){if(!CAVEP)return null;const THREE=T(),V=(x,y,z)=>new THREE.Vector3(x,y,z),sd=V(CAVEP.sx,0,CAVEP.sz),g=new THREE.Group(),m=V(CAVEP.x,CAVEP.y,CAVEP.z);
  g.position.copy(m);g.rotation.y=Math.atan2(-sd.x,-sd.z);let s=11;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647};
  const W=6.8,HH=12.5,DEP=14,ss=(a,b,x)=>{const q=Math.max(0,Math.min(1,(x-a)/(b-a)));return q*q*(3-2*q)};
  /* distància a la boca (negativa a dins): rectangle baix + mig cercle a dalt */
  const hole=(x,y)=>y<HH-W?Math.max(Math.abs(x)-W,-y-3):Math.hypot(x,y-(HH-W))-W;
  const bump=(x,y)=>(Math.sin(x*.21+y*.14)*1.1+Math.sin(x*.4-y*.3)*.5)*.6-Math.pow(Math.abs(x)/28,2)*13-Math.pow(Math.max(0,y-14)/18,2)*9;
  const zAt=(x,y)=>{const h=hole(x,y),k=1-ss(-1.6,.9,h);return bump(x,y)*(1-k)+(-DEP+Math.sin(x*.8+y)*.6)*k};
  const NX=64,NY=40,X0=-30,X1=30,Y0=-3,Y1=33,pos=[],col=[],idx=[],c=new THREE.Color(),R1=new THREE.Color(ZPAL[2][2]),LT=new THREE.Color(0xd6d1c6) /* la paret és vertical i rep menys llum: més clara perquè lligui amb la muntanya */,DK=new THREE.Color(0x120f0c);
  for(let j=0;j<=NY;j++)for(let i=0;i<=NX;i++){const x=X0+(X1-X0)*i/NX,y=Y0+(Y1-Y0)*j/NY,z=zAt(x,y);pos.push(x,y,z);
    {const w=V(x,y,z+1).applyAxisAngle(V(0,1,0),g.rotation.y).add(m);rockCol(w.x,w.y,w.z,c)}c.lerp(DK,(1-ss(-1.6,.9,hole(x,y)))*Math.min(1,Math.max(0,-z-1.5)/(DEP-3))); /* només és fosc a dins del forat */col.push(c.r,c.g,c.b)}
  for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const a=j*(NX+1)+i,b=a+1,d=a+NX+1,e=d+1;idx.push(a,b,d,b,e,d)}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));geo.setIndex(idx);geo.computeVertexNormals();
  const face=new THREE.Mesh(geo,TERR_MAT||new THREE.MeshStandardMaterial({vertexColors:true,roughness:.93}));face.position.z=1;face.receiveShadow=true;g.add(face);
  /* terra fosc a dins */
  const fl=new THREE.Mesh(new THREE.PlaneGeometry(W*2+2,DEP+2),M(0x221c17,{roughness:1}));fl.rotation.x=-Math.PI/2;fl.position.set(0,.45,-DEP/2+1);g.add(fl);
  /* estalactites a la boca, heures que pengen del damunt i pedres al peu */
  const st=M(0x6f665d,{flatShading:true}),lf=M(0x4f8f2f,{roughness:.9});
  for(let k=0;k<7;k++){const x=(k/6-.5)*W*1.5,y=Math.sqrt(Math.max(0,W*W-x*x))+HH-W,cn=new THREE.Mesh(new THREE.ConeGeometry(.45+rnd()*.4,1.6+rnd()*2.4,5),st);cn.rotation.x=Math.PI;cn.position.set(x,y-.9,-1-rnd()*3);g.add(cn)}
  for(let k=0;k<8;k++){const x=(k/7-.5)*(W*2+4),y0=Math.sqrt(Math.max(0,(W+2)*(W+2)-x*x))+HH-W+.5,L=3+rnd()*6,z0=zAt(x,y0)+1.6,vn=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(x,y0,z0),V(x+(rnd()-.5),y0-L*.5,z0+.4),V(x+(rnd()-.5)*1.4,y0-L,z0+.3)]),10,.15,5),lf);g.add(vn);
    for(let j=0;j<4;j++){const l=new THREE.Mesh(new THREE.SphereGeometry(.42,6,4),lf);l.scale.set(1,.5,.8);l.position.set(x+(rnd()-.5)*1.1,y0-L*(j+1)/5,z0+.4);g.add(l)}}
  for(let k=0;k<7;k++){const sx=rnd()<.5?-1:1,b=lump(.9+rnd()*1.6,0x8d887f,rnd,true),x=sx*(W+2+rnd()*9);b.position.set(x,.3,zAt(x,0)+2+rnd()*3);g.add(b)}
  g.traverse(o=>{if(o.isMesh&&o!==face)o.castShadow=true});
  CAVE={g,m,f:sd.clone().negate(),ti,mouth:1};return g}
/* LAVA VIVA: crosta fosca amb esquerdes que brillen, tot a la gràfica (una textura cuita i dues lectures). aB = [x, z, llavor] fa bombolles que s'inflen i peten; uK = [velocitat amunt, calor] */
const LAV={tx:null};
function crustTex(){if(LAV.tx)return LAV.tx;const n=256,K=30,s=[];let r=11;const rn=()=>{r=(r*16807)%2147483647;return r/2147483647};for(let i=0;i<K;i++)s.push([rn()*n,rn()*n,rn()]);const W=Math.PI*2/n;
  const t=canvasTex(n,n,g=>{const d=g.createImageData(n,n);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const wx=x+7*Math.sin(y*W*3)+4*Math.sin(x*W*5+1),wy=y+7*Math.sin(x*W*2+2)+4*Math.sin(y*W*6);let a=1e9,b=1e9,c=0;for(const[u,v,q]of s){let dx=Math.abs(wx-u),dy=Math.abs(wy-v);if(dx>=n)dx-=n;if(dy>=n)dy-=n;dx=Math.min(dx,n-dx);dy=Math.min(dy,n-dy);const e=dx*dx+dy*dy;if(e<a){b=a;a=e;c=q}else if(e<b)b=e}
      const k=(y*n+x)*4,m=.5+.2*Math.sin(x*W*7+3*Math.sin(y*W*4))+.2*Math.sin(y*W*9+2*Math.sin(x*W*6))+.1*Math.sin((x+y)*W*16);d.data[k]=255*Math.min(1,(Math.sqrt(b)-Math.sqrt(a))/26);d.data[k+1]=255*c;d.data[k+2]=255*Math.max(0,Math.min(1,m));d.data[k+3]=255}g.putImageData(d,0,0)},1);
  t.wrapS=t.wrapT=T().RepeatWrapping;t.colorSpace=T().NoColorSpace;return LAV.tx=t}
function lavaMat(up,hot){const THREE=T();return new THREE.ShaderMaterial({uniforms:{uT:FIRE.uT,uM:{value:crustTex()},uK:{value:new THREE.Vector2(up,hot)}},side:THREE.DoubleSide,
  vertexShader:`uniform float uT;attribute vec3 aB;varying vec2 vU;varying vec2 vS;
void main(){vec3 q=position;vU=uv;vS=vec2(0.);if(aB.z>0.){float l=fract(uT*(.3+.2*fract(aB.z*5.3))+aB.z*7.3),k=l<.86?smoothstep(0.,.86,l):0.;q=vec3(aB.x,0.,aB.y)+position*vec3(k,k*(.6+.5*l),k);vS=vec2(1.,position.y);}
gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}`,
  fragmentShader:`uniform float uT;uniform sampler2D uM;uniform vec2 uK;varying vec2 vU;varying vec2 vS;
void main(){vec2 p=vU-vec2(0.,uT*uK.x);vec3 w=texture2D(uM,p*.55+vec2(uT*.012,-uT*.008)).rgb;vec3 m=texture2D(uM,p+(w.bg-.5)*.09+vec2(uT*.006,0.)).rgb;
float g=1.-smoothstep(.04,.5+uK.y,m.r+(w.b-.5)*.28+.05*sin(uT*1.7+m.g*20.));g=max(g,uK.y*.75*w.b);
if(vS.x>.5)g=.55+.45*smoothstep(.9,.1,vS.y)*w.b;
vec3 c=mix(vec3(.13,.05,.045),vec3(.27,.12,.09),m.b*.7+m.g*.3);c=mix(c,vec3(.75,.09,.02),smoothstep(.02,.3,g));c=mix(c,vec3(1.,.36,.03),smoothstep(.25,.6,g));c=mix(c,vec3(1.,.8,.25),smoothstep(.62,.97,g));
gl_FragColor=vec4(c*c,1.);
#include <colorspace_fragment>
}`})}
function bubbleGeo(L){const THREE=T(),P=[],U=[],B=[],I=[];L.forEach(([x,z,R,q])=>{const o=new THREE.SphereGeometry(R,14,7,0,Math.PI*2,0,Math.PI/2),a=o.attributes.position,n=P.length/3;for(let i=0;i<a.count;i++){P.push(a.getX(i),a.getY(i),a.getZ(i));U.push(x/26+a.getX(i)*.04,z/26+a.getZ(i)*.04);B.push(x,z,q)}for(const i of o.index.array)I.push(i+n)});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('aB',new THREE.Float32BufferAttribute(B,3));g.setIndex(I);return g}
const noB=g=>{g.setAttribute('aB',new (T().Float32BufferAttribute)(new Float32Array(g.attributes.position.count*3),3));return g};
/* efectes del canó i de l'avenc: fogonada, fum que queda, corona de l'esquitx, raig de lava i cul fumejant */
function gunFx(){const THREE=T(),g=new THREE.Group(),big=fireMesh([[3,0,0,0,17,17,.2],[3,0,0,0,9,9,.7],[0,0,-3,0,6,8,.1],[0,-2,-2.4,1,4.5,6,.5],[0,2,-2.6,-1,4.5,6.5,.8]]),
    smoke=fireMesh(Array.from({length:9},(_,i)=>[2,Math.cos(i*2.4)*1.6,(i%3)*.8,Math.sin(i*2.4)*1.6,5+i%3,9,i*.111+.03])),
    tail=fireMesh([[0,0,-1,0,2.6,3.6,.3],[0,.7,-.8,.2,1.8,2.6,.7],...Array.from({length:14},(_,i)=>[2,(i%3-1)*.6,1,0,4.2,11,i/14+.02])]);
  /* corona: llengües arrodonides de mides diferents que s'obren cap enfora */
  const cg=noB(new THREE.CylinderGeometry(1,1,1,120,10,true)),q=cg.attributes.position,cu=cg.attributes.uv;for(let i=0;i<q.count;i++){const y=q.getY(i)+.5,a=Math.atan2(q.getZ(i),q.getX(i)),l=Math.pow(Math.abs(Math.cos(a*5.5+.6*Math.sin(a*2))),.7),h=(.45+.4*l+.18*Math.sin(a*3+1))*y,R=.78+.62*y*y+.1*l*y;q.setXYZ(i,Math.cos(a)*R,h,Math.sin(a)*R);cu.setXY(i,(a/Math.PI+1)*1,h*.45)}
  const crown=new THREE.Mesh(cg,lavaMat(.5,.32)),jet=new THREE.Mesh(noB(new THREE.LatheGeometry([[4.6,0],[3.9,14],[3.5,30],[3.2,44],[3.5,52],[4.7,56.5],[5.6,58.6],[5.2,60],[3,60.6],[0,60.8]].map(v=>new THREE.Vector2(...v)),30)),lavaMat(1.7,.3));
  {const u=jet.geometry.attributes.uv,p=jet.geometry.attributes.position;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i),p.getY(i)/26)}
  g.add(big,smoke,tail,crown,jet);g.children.forEach(o=>{o.frustumCulled=false;o.visible=false;o.userData.noRay=1});return{g,big,smoke,tail,crown,jet}}
let GUN=null;const gunMat=()=>GUN||(GUN=new (T().MeshStandardMaterial)({vertexColors:true,roughness:.38,metalness:.35}));
/* el mini ogre és un nadó: cara rodona, ulls grossos, un rínxol, galtes rosades, xumet i pitet (cap nou damunt del cos de l'ogre) */
function babyFace(mo){const {Part,ball,tube,ring,mix,smooth,tone}=Fig.kit,hd=mo.head;hd.children.forEach(c=>c.visible=false);
  const SK='#a7dc6e',LT='#cfeea0',H=Part();
  {const q=ball(34,26),p=q.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);p.setXYZ(i,x*4.7,y*4.4+.6,z*4.3+.3)}q.computeVertexNormals();H.add(q,(x,y,z)=>mix(SK,LT,smooth(1.5,4.4,z)*.6))}
  const EY=Part();for(const s of[-1,1]){H.add(ball(14,10),SK,[s*4.6,.9,0],{s:[.9,1.3,.7]});H.add(ball(10,8),'#f0a0a0',[s*4.75,.9,.25],{s:[.45,.8,.3]});
    EY.add(ball(18,14),'#ffffff',[s*1.75,1.5,3.75],{s:[1.25,1.4,.8],flat:1});EY.add(ball(14,10),'#2a1c14',[s*1.65,1.3,4.35],{s:[.78,.92,.4],flat:1});EY.add(ball(8,6),'#ffffff',[s*1.4,1.75,4.72],{s:.26,flat:1});EY.add(ball(8,6),'#ffffff',[s*1.9,.95,4.7],{s:.12,flat:1});
    H.add(ball(12,8),'#f49a9a',[s*3,-.6,3.55],{s:[.9,.55,.3],flat:1});H.add(tube([[s*.9,3.4,3.7,.1],[s*1.7,3.7,3.6,.16],[s*2.5,3.45,3.25,.08]],{seg:7}),'#6a8a3a')}
  H.add(ball(10,8),tone(SK,-.12),[0,.1,4.55],{s:[.55,.4,.35]});
  H.add(tube(Array.from({length:14},(_,i)=>{const a=i*.55,r=1.3-i*.07;return[Math.cos(a)*r*.7,5+i*.12+Math.sin(a)*r*.6,.6+Math.sin(a)*r*.3,.42-i*.025]}),{seg:7,sub:2}),'#e2702a');
  const hm=H.mesh();hd.add(hm);
  /* el que es queda net quan li peta el canó a la cara: els ulls. I la boca de la rebequeria, amagada rere el xumet */
  const em=EY.mesh();hd.add(em);const MO=Part();MO.add(ball(18,12),'#5a1626',[0,0,0],{s:[1.7,1.35,.5],flat:1});MO.add(ball(12,8),'#e8707c',[0,-.6,.3],{s:[1,.55,.3],flat:1});const cm=MO.mesh();cm.position.set(0,-1.5,4.0);cm.visible=false;hd.add(cm);mo.cry=cm;
  const pc=Part();pc.add(ball(16,12),'#ff7eb6',[0,0,0],{s:[1.9,1.25,.4]});pc.add(ball(10,8),'#ffffff',[0,0,.36],{s:[.55,.5,.25]});pc.add(ring(.95,.24,20),'#ffd23a',[0,-.15,.85]);
  const pa=pc.mesh();pa.position.set(0,-1.4,4.25);hd.add(pa);mo.paci=pa;mo.paciZ=4.25;
  const bib=Part();bib.add(ball(20,14),'#ffffff',[0,0,0],{s:[3.4,2.6,.5]});bib.add(ring(3.2,.26,30),'#5ec8f0',[0,0,.15],{s:[1,.78,1]});bib.add(ball(10,8),'#f0a0a0',[0,-.3,.45],{s:[.8,.8,.2]});
  const bm=bib.mesh();bm.position.set(0,15.2,6.4);bm.rotation.x=-.15;mo.body.add(bm);
  /* sutge (0 net, 1 negre): el cos porta una còpia pròpia del material */
  const cp=new Map();mo.g.traverse(o=>{if(!o.isMesh||o===em||o===cm)return;const m=o.material;if(!m.vertexColors||m===mo.jelly)return;if(!cp.has(m)){if(o.material.onBeforeCompile!==T().Material.prototype.onBeforeCompile)cp.set(m,m);else cp.set(m,m.clone())}o.material=cp.get(m)});
  mo.soot=v=>cp.forEach(m=>m.color.setRGB(1-.87*v,1-.92*v,1-.88*v))}
function trapMesh(){
  if(!TRAP)return null;const THREE=T(),g=new THREE.Group(),C=TRAP.c,o=TRAP.out;
  /* el mini ogre, assegut damunt del seu canó, a la banda de muntanya i apuntant a qui passa */
  const {Part,loft,tube,ball,ring,block}=Fig.kit,cn=new THREE.Group(),CD=13.5,cx=C.x-o.x*CD,cz=C.z-o.z*CD,iron=Part(),wood=Part();
  iron.add(loft([[0,1,1],[.3,2,2],[1.4,2.5,2.5],[2,2.3,2.3],[6.5,1.9,1.9],[9.2,1.75,1.75],[9.4,2.2,2.2],[10.4,2.25,2.25],[10.6,1.5,1.5],[8.5,1.35,1.35]],{seg:26,sub:3}),'#4a5264',[0,4.1,-4],{r:[Math.PI/2,0,0]});iron.add(ball(12,10),'#4a5264',[0,4.1,-4.5],{s:.9});
  for(const z of[-1.6,2.2,5.2])iron.add(ring(2.15-(z+1.6)*.04,.22,26),'#e8b33c',[0,4.1,z]);iron.add(ball(14,10),'#14161c',[0,4.1,5],{s:[1.36,1.36,.4],flat:1});
  wood.add(block(3.4,1.6,9,.3),'#8a5230',[0,2.2,-1.4]);for(const s of[-1,1]){wood.add(ring(2.5,.42,26),'#8a5230',[s*2.9,2.6,.6],{r:[0,Math.PI/2,0]});wood.add(ball(10,8),'#e8b33c',[s*3.1,2.6,.6],{s:.6});for(let k=0;k<3;k++)wood.add(block(.5,4.8,.4,.1),'#a86a3e',[s*2.9,2.6,.6],{r:[k*Math.PI/3,0,0]})}
  wood.add(tube([[0,6.3,-3.4,.14],[.2,7.2,-3.8,.12],[-.2,7.9,-4.3,.1]],{seg:6}),'#e9dcb4');
  const im=iron.mesh();im.material=gunMat();cn.add(im,wood.mesh());
  const mo=Fig.ogre();mo.g.scale.setScalar(.4);mo.g.position.set(0,2.6,-1.4);mo.club.visible=false;opSet(mo,[-.9,-.5,-.9,-.5,0]);mo.legs.forEach((l,i)=>{l.rotation.x=-1.15;l.rotation.z=(i?1:-1)*.45});cn.add(mo.g);babyFace(mo);
  const spark=new THREE.Mesh(new THREE.SphereGeometry(.6,8,6),new THREE.MeshBasicMaterial({color:0xffd94a}));spark.position.set(-.2,8,-4.4);spark.visible=false;cn.add(spark);
  cn.position.set(cx,TRAP.y-.2,cz);cn.rotation.y=Math.atan2(o.x,o.z);cn.scale.setScalar(1.15);g.add(cn);Object.assign(TRAP,{cn,mo,spark});
  /* peanya de roca sota el canó i lava al fons de l'avenc */
  const base=Part();base.add(loft([[-9,11,11],[-3,9,9],[-.6,7.6,7.6],[.2,7,7]],{seg:22,sub:2,mod:a=>1+.06*Math.sin(a*5)}),'#8f8a82');const bm=base.mesh();bm.position.set(cx,TRAP.y-.2,cz);g.add(bm);
  const lg=noB(new THREE.CircleGeometry(30,36).rotateX(-Math.PI/2)),lp=lg.attributes.position;for(let i=0;i<lp.count;i++)lg.attributes.uv.setXY(i,lp.getX(i)/26,lp.getZ(i)/26);
  const lm=lavaMat(0,0),lv=new THREE.Mesh(lg,lm),bb=new THREE.Mesh(bubbleGeo(Array.from({length:11},(_,i)=>{const a=i*2.4,q=4+Math.sqrt(i)*5.6;return[Math.cos(a)*q,Math.sin(a)*q,1.1+(i*7%5)*.35,.07+i*.083]})),lm);
  lv.position.set(C.x+o.x*21,TRAP.y-33,C.z+o.z*21);bb.position.copy(lv.position);bb.frustumCulled=false;bb.userData.noLod=1; /* les bombolles tenen totes el mateix centre fins que les mou la gràfica: simplificades, es barrejaven en una taca */ for(const m of[lv,bb]){m.userData.noRay=1;m.userData.live=1;g.add(m)}TRAP.lava=lv.position;
  return g;
}
const SLIDES={};
/* peces que només surten a les cinemàtiques i esperen amagades: les ombres les tracten sempre com de les que es mouen, i ni la mida ni la muntanya
   (Lod.hill, _tiny) no les poden amagar. Si no, com que esperen dins de la muntanya, el primer cop no es veien */
const actor=g=>{const M4=T().Matrix4;g.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o._om={m:new M4(),v:0,k:2,n:0,p:0,r:0,b:3,on:false}}});return g};
/* el follet de l'arc de Sant Martí: casaca verda amb faldons, armilla, mitges de ratlles, sabates de sivella, barba arrissada i un barret que es treu */
function elfMesh(){const THREE=T(),V='#2f9e44',V2='#1f7a35',O='#e2702a',O2='#f39347',O3='#c2571b',GO='#ffc93a',DK='#1b1a1f',HY=3.98,PI=Math.PI,{Part,loft,tube,ball,block,ring}=Fig.kit;
  const m=Fig.kit.person({skin:'#f6bf98',hair:O,brow:'#b84e16',eye:'#2f9a45',style:'curt',top:V,bottom:V2,belt:'#2a1a14',shoe:'#2a2018',collar:'#ffffff',trim:GO,extra:B=>{
    /* barba: tres pisos de rínxols que s'afinen cap a la punta, i bigoti */
    for(const[n,w,y,l,R,z]of[[13,1.5,-.3,.62,.17,.8],[10,1.15,-.62,.62,.17,.9],[7,.75,-.95,.6,.15,.92]])for(let k=0;k<n;k++){const u=k/(n-1)*2-1,q=u*w,x=Math.sin(q)*.84,c=Math.cos(q),yy=HY+y-.16*c+.28*Math.abs(u),s=k%2?1:-1;
      B.add(tube([[x,yy+.14,c*z*.8,R*.6],[x*1.02+s*.05,yy-.1,c*z+.02,R],[x*.92-s*.04,yy-.1-l*.45,c*z*.98,R*.82],[x*.8+s*.06,yy-.1-l*.85,c*z*.93,.03]],{seg:8}),[O,O2,O3][(k*2+n)%3])}
    for(const s of[-1,1]){B.add(tube([[0,HY-.24,.86,.07],[s*.2,HY-.3,.9,.13],[s*.42,HY-.3,.8,.1],[s*.6,HY-.16,.68,.02]],{seg:9}),O2);
      /* orelles de punxa */
      B.add(tube([[s*.74,HY-.06,0,.13],[s*1.0,HY+.1,-.04,.12],[s*1.3,HY+.34,-.1,.015]],{seg:9,flat:.5}),'#f0b088');
      /* faldons de la casaca i solapes */
      B.add(tube([[s*.3,1.8,-.34,.3],[s*.36,1.35,-.5,.32],[s*.42,.85,-.62,.2],[s*.42,.7,-.64,.02]],{seg:12,flat:.3}),V);B.add(tube([[s*.36,2.9,.24,.06],[s*.3,2.5,.42,.13],[s*.2,1.95,.46,.03]],{seg:8,flat:.4}),'#39b552')}
    /* armilla, llacet i sivella grossa */
    B.add(tube([[0,2.85,.3,.1],[0,2.5,.38,.22],[0,1.95,.4,.22],[0,1.82,.4,.05]],{seg:14,flat:.3}),'#ffe9b0');for(const y of[2.55,2.3,2.05])B.add(ball(8,6),GO,[0,y,.47],{s:.05});
    B.add(block(.44,.36,.1,.05),GO,[0,1.76,.48]);B.add(block(.24,.17,.12,.02),DK,[0,1.76,.49])}});
  /* barret de copa: va a part perquè se'l pugui treure */
  const h=Part(),hat=new THREE.Group();h.add(loft([[-.03,1.2,1.16],[0,1.42,1.36],[.07,1.46,1.4],[.13,1.36,1.3],[.15,.9,.86],[.7,.82,.79],[1.25,.93,.9],[1.32,.9,.87],[1.34,.3,.3]],{seg:36,mod:(q,k)=>k<.4?1+.025*Math.cos(q*2):1}),V);
  h.add(loft([[.16,.92,.88],[.18,.96,.92],[.45,.91,.87],[.47,.85,.81]],{seg:36,sub:2}),DK);h.add(block(.44,.38,.1,.05),GO,[0,.32,.92]);h.add(block(.24,.2,.12,.02),DK,[0,.32,.93]);
  for(let k=0;k<4;k++){const q=k*PI/2+.78;h.add(ball(10,8),'#7be08a',[.62+Math.cos(q)*.13,.62+Math.sin(q)*.13,.62],{s:[.12,.12,.05],r:[0,.75,0]})}
  hat.add(h.mesh());hat.position.set(0,HY+.48,0);hat.rotation.x=-.06;m.g.add(hat);
  /* mitges de ratlles, sivelles i puntes arrissades */
  m.legs.forEach(l=>{const P=Part();for(let k=0;k<5;k++)P.add(new THREE.CylinderGeometry(.232,.228,.13,16),k%2?'#ffffff':'#46b85a',[0,-.68-k*.13,.03]);P.add(block(.24,.2,.07,.03),GO,[0,-1.27,.34],{r:[-.75,0,0]});P.add(tube([[0,-1.38,.3,.15],[0,-1.33,.56,.1],[0,-1.17,.66,.07],[0,-1.08,.57,.03]],{seg:8}),'#2a2018');l.add(P.mesh())});
  m.hat=hat;m.g.scale.setScalar(2.1);actor(m.g);return m}
const ARCO=.62;
function rainbow(i,to){
  const THREE=T(),g=new THREE.Group(),P=PATH[i],E=PATH[to],{loft,ball,Part}=Fig.kit;
  /* cap enfora de la muntanya, perpendicular al camí */
  const out=j=>{const p=PATH[j],q=PATH[Math.max(0,j-1)],dx=q.x-p.x,dz=q.z-p.z,L=Math.hypot(dx,dz)||1,n=new THREE.Vector3(-dz/L,0,dx/L);return n.x*(p.x-VC.x)+n.z*(p.z-VC.z)<0?n.negate():n},al=(a,b)=>new THREE.Vector3(PATH[b].x-PATH[a].x,0,PATH[b].z-PATH[a].z).normalize(),o1=out(i),o2=out(to),a1=al(i,i-1),a2=al(to,to+1),e=o1.clone().multiplyScalar(11).addScaledVector(a1,14).normalize();
  /* els peus van al costat de la casella, no al davant, perquè no tapin qui hi ha */
  const A=new THREE.Vector3(P.x+e.x*19,0,P.z+e.z*19),B=new THREE.Vector3(E.x+o2.x*8+a2.x*11,0,E.z+o2.z*8+a2.z*11);A.y=H(A.x,A.z);B.y=H(B.x,B.z);
  const D=Math.hypot(A.x-B.x,A.z-B.z);let top=Math.max(34,D*.5);const at=u=>new THREE.Vector3(A.x+(B.x-A.x)*(1-Math.cos(Math.PI*u))/2,A.y+(B.y-A.y)*u+Math.sin(Math.PI*u)*top-1,A.z+(B.z-A.z)*(1-Math.cos(Math.PI*u))/2);
  for(let k=0;k<12&&[.15,.25,.35,.5,.65,.75,.85].some(u=>{const q=at(u);return q.y<H(q.x,q.z)+9});k++)top+=6;
  const pts=Array.from({length:33},(_,k)=>at(k/32)),curve=new THREE.CatmullRomCurve3(pts),sd=new THREE.Vector3(B.z-A.z,0,A.x-B.x).normalize();
  /* a prop de terra l'arc no ha de travessar arbres ni cases */
  for(let k=0;k<=80;k++){const q=curve.getPointAt(k/80);if(q.y<H(q.x,q.z)+16)SLIDE.push(q)}
  /* cinta gruixuda amb els set colors, tant per sobre com pels costats */
  const N=96,w=3.3,h=2,pos=[],uv=[],ix=[];for(const[[ax,ay],[bx,by]]of[[[-w,h],[w,h]],[[w,h],[w,-h]],[[-w,-h],[-w,h]],[[w,-h],[-w,-h]]]){const o=pos.length/3;for(let k=0;k<=N;k++){const c=curve.getPointAt(k/N),tg=curve.getTangentAt(k/N),up=new THREE.Vector3().crossVectors(tg,sd).normalize();if(up.y<0)up.negate();for(const[x,y,u]of[[ax,ay,ay<by?1:0],[bx,by,ay<by?0:1]]){pos.push(c.x+sd.x*x+up.x*y,c.y+up.y*y,c.z+sd.z*x+up.z*y);uv.push(u,k/N)}if(k){const a=o+(k-1)*2;ix.push(a,a+1,a+2,a+1,a+3,a+2)}}}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(ix);geo.computeVertexNormals();
  const tex=canvasTex(224,8,c=>['#ff4d4d','#ff9a2e','#ffe03a','#4ecb5c','#35b8f0','#3f6fe8','#9a55e0'].forEach((q,k)=>{c.fillStyle=q;c.fillRect(k*32,0,32,8)}));
  const band=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map:tex,emissive:0xffffff,emissiveMap:tex,emissiveIntensity:.45,roughness:.4,side:THREE.DoubleSide,transparent:true,opacity:ARCO}));
  /* l'arc no hi és mai: només surt, creixent de punta a punta i mig transparent, quan algú cau a la casella */
  const arc=new THREE.Group(),grow={value:0};arc.visible=false;g.add(arc);g.userData.noRay=1;band.material.onBeforeCompile=s=>{s.uniforms.uG=grow;s.fragmentShader='uniform float uG;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(vMapUv.y>uG)discard;')};arc.add(band);
  /* núvols als dos peus */
  const N2=Part();[A,B].forEach((c,j)=>[[0,1.4,0,3.4],[3.2,.9,1,2.5],[-3.1,.8,.6,2.6],[1,.7,-2.8,2.4],[-1.2,.6,2.9,2.3]].forEach(([x,y,z,r])=>N2.add(ball(18,14),'#ffffff',[c.x+x*(j?.75:1),c.y+y,c.z+z*(j?.75:1)],{s:r*(j?.75:1)})));const cl=N2.mesh();cl.castShadow=false;cl.material=cl.material.clone();Object.assign(cl.material,{transparent:true,opacity:0});arc.add(cl);
  /* el calder d'or */
  const K=new THREE.Vector3(P.x+e.x*9.5,0,P.z+e.z*9.5);K.y=H(K.x,K.z);const pot=new THREE.Group();pot.position.copy(K);const Q=Part(),Au=Part(),{tube,ring}=Fig.kit;Q.add(loft([[.1,1.1,1.1],[.5,1.9,1.9],[1.7,2.45,2.45],[2.6,2.0,2.0],[2.85,2.15,2.15],[3,2.42,2.42],[3.2,2.42,2.42],[3.26,2.05,2.05],[2.6,1.85,1.85]],{seg:36}),'#2b2d38');for(const s of[-1,1])Q.add(ring(.5,.14,18),'#4a4e5e',[s*2.5,2.15,0]);for(const a of[0,2.1,4.2])Q.add(tube([[Math.cos(a)*1.2,.6,Math.sin(a)*1.2,.4],[Math.cos(a)*1.6,-.1,Math.sin(a)*1.6,.25],[Math.cos(a)*1.75,-.35,Math.sin(a)*1.75,.05]],{seg:8}),'#2b2d38');
  /* monedes d'or que brillen de debò, unes quantes vessades a terra */
  const coin=(x,y,z,rx,rz)=>{Au.add(new THREE.CylinderGeometry(.44,.44,.12,18),'#ffc21f',[x,y,z],{r:[rx,0,rz]});Au.add(new THREE.TorusGeometry(.4,.05,5,18),'#ffe07a',[x,y,z],{r:[rx+Math.PI/2,0,0]})};
  for(let k=0;k<38;k++){const a=k*2.4,q=Math.sqrt(k/38)*1.8;coin(Math.cos(a)*q,3+(1.8-q)*.62,Math.sin(a)*q,Math.sin(k*3)*.6,Math.cos(k*5)*.35)}for(let k=0;k<7;k++){const a=k*.9+.4,q=2.7+(k%3)*.5;coin(Math.cos(a)*q,.35,Math.sin(a)*q,Math.sin(k*2)*.2,.1)}
  const gold=new THREE.MeshStandardMaterial({vertexColors:true,envMap:shine(),metalness:.75,roughness:.22,envMapIntensity:1.2,emissive:0x5a3500,emissiveIntensity:.5}),au=Au.mesh();au.material=gold;au.castShadow=false;pot.add(Q.mesh(),au);g.add(pot);
  /* monedes que salten quan surt el follet: una sola peça */
  const NC=16,cg=new THREE.CylinderGeometry(.55,.55,.16,16);cg.setAttribute('color',new THREE.BufferAttribute(new Float32Array(cg.attributes.position.count*3).map((_,i)=>[1,.62,.05][i%3]),3));const coins=new THREE.InstancedMesh(cg,gold,NC),cm=new THREE.Object3D();coins.visible=false;coins.frustumCulled=false;g.add(coins);
  const toss=k=>{coins.visible=k>0&&k<1;if(!coins.visible)return;for(let j=0;j<NC;j++){const a=j*2.4,v=3+(j%4)*1.5,t=k*1.15,up=17+(j%5)*2.6,y=3+up*t-26*t*t;cm.position.set(K.x+Math.cos(a)*v*t*1.6,K.y+Math.max(.2,y),K.z+Math.sin(a)*v*t*1.6);cm.rotation.set(t*11+j,j,t*7);cm.scale.setScalar(k>.8?(1-k)*5:1);cm.updateMatrix();coins.setMatrixAt(j,cm.matrix)}coins.instanceMatrix.needsUpdate=true};
  const elf=elfMesh();elf.g.visible=false;g.add(elf.g);arc.traverse(o=>{if(o.isMesh)o.frustumCulled=false});
  SLIDES[i]={curve,K,e,elf,pot,arc,coins,toss,B,show(k){grow.value=k;cl.material.opacity=Math.min(.8,k*3)},fade(k){band.material.opacity=ARCO*k;cl.material.opacity=.8*k}};return g;
}
function coastFoam(){
  const THREE=T(),pos=[],col=[],idx=[],N=360,W=[[-5,1],[1,.66],[7,.33],[13,0]],M=W.length;
  /* on la sorra de veritat entra a l'aigua, venint de mar endins; suavitzat perquè la franja no faci esglaons */
  let R=Array.from({length:N},(_,i)=>{const a=i/N*Math.PI*2,c=Math.cos(a),s=Math.sin(a),r0=coastR(a);let r=r0*1.12;while(r>r0*.8&&H(c*r,s*r)<-.35)r-=.5;return r});
  for(let k=0;k<3;k++)R=R.map((r,i)=>(R[(i+N-1)%N]+r*2+R[(i+1)%N])/4);
  for(let i=0;i<=N;i++){const a=i/N*Math.PI*2,r=R[i%N];for(const[o,k]of W){pos.push(Math.cos(a)*(r+o),.95 /* just per sobre de l'onada més alta */,Math.sin(a)*(r+o));col.push(1,1,1,k)}
    if(i)for(let j=0;j<M-1;j++){const b=(i-1)*M+j;idx.push(b,b+1,b+M,b+1,b+M+1,b+M)}}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(col,4));geo.setIndex(idx);
  const fm=new THREE.MeshBasicMaterial({color:0xffffff,vertexColors:true,transparent:true,opacity:.95,side:THREE.DoubleSide,depthWrite:false});
  /* l'onada va i ve i es desfà en puntes: w és la distància a la sorra, de 0 (terra) a 1 (mar) */
  fm.onBeforeCompile=sh=>{sh.uniforms.oT=OCEAN_T;sh.uniforms.oN={value:noiseTex()};sh.vertexShader='varying vec2 eP;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\neP=position.xz;');
    sh.fragmentShader='uniform float oT;uniform sampler2D oN;varying vec2 eP;\n'+sh.fragmentShader.replace('#include <color_fragment>',`float n=texture2D(oN,eP*.03+oT*.004).r,n2=texture2D(oN,eP*.09-oT*.008).g,w=1.-vColor.a,t=oT*.55+n*5.,c=.38+.26*sin(t);
      float l=smoothstep(c+.16,c,w+.3*(n2-.5))*smoothstep(c-.34,c,w+.3*(n2-.5)),r=smoothstep(.12,0.,abs(w-.82+.2*(n-.5)+.05*sin(t*.7)))*.45*smoothstep(.35,.6,n2);diffuseColor.a*=clamp(l+r,0.,1.)*smoothstep(1.,.9,w)*smoothstep(0.,.05,w);`)};fm.customProgramCacheKey=()=>'escuma';
  const m=new THREE.Mesh(geo,fm);m.userData.foam=true;return m;
}

/* --- decorats --- */
let FROND=null;
function frondGeo(){if(FROND)return FROND;const THREE=T(),p=[],c=[],n=6,at=t=>[t*6.4,1.9*Math.sin(t*2.3)-t*t*3.6],w=t=>.12+1.25*Math.sin(Math.PI*Math.min(1,t*.86+.12));
  for(let i=0;i<n;i++){const a=i/n,b=(i+1)/n,[x0,y0]=at(a),[x1,y1]=at(b),w0=w(a),w1=i===n-1?0:w(b);for(const s of[-1,1]){const q=[[x0,y0,0],[x1,y1,0],[x1-.5,y1-.5*w1,s*w1],[x0,y0,0],[x1-.5,y1-.5*w1,s*w1],[x0-.5,y0-.5*w0,s*w0]];if(s>0)q.reverse();const sh=(s>0?1.1:.82)*(i%2?1:.88);q.forEach(v=>{p.push(...v);c.push(sh,sh,sh)})}}
  FROND=new THREE.BufferGeometry();FROND.setAttribute('position',new THREE.Float32BufferAttribute(p,3));FROND.setAttribute('color',new THREE.Float32BufferAttribute(c,3));FROND.computeVertexNormals();return FROND}
function palm(x,z,rnd){
  const THREE=T(),g=new THREE.Group(),s=.95+rnd()*.55,ln=1+rnd()*3.5;
  const pm=c=>M(c,{side:THREE.DoubleSide,flatShading:true}),tk=trunk(12,.72,0xa07a4e,ln);tk.material=pm(0xa07a4e);g.add(tk);
  for(let i=1;i<6;i++){const t=i/6,r=new THREE.Mesh(new THREE.CylinderGeometry(.78-.28*t,.6-.2*t,.35,7),pm(0x7d5a38));r.position.set(t*t*ln,t*12,0);g.add(r)}
  const gr=[0x4f9a2e,0x66b038,0x3f8a34];
  for(let i=0;i<9;i++){const lf=new THREE.Mesh(frondGeo(),pm(gr[i%3]));lf.position.set(ln,12,0);lf.rotation.y=i/9*6.283+rnd()*.3;lf.rotation.z=(i%2?.28:-.05)+rnd()*.12;lf.scale.setScalar(.9+rnd()*.25);lf.castShadow=true;g.add(lf)}
  for(let i=0;i<3;i++){const b=new THREE.Mesh(new THREE.SphereGeometry(.5,7,5),pm(0x6b4226));b.position.set(ln+Math.cos(i*2)*.6,11.5,Math.sin(i*2)*.6);g.add(b)}
  g.position.set(x,H(x,z),z);g.scale.setScalar(s);g.rotation.y=rnd()*6;g.userData.sway=rnd()*6;return g;
}
/* palmera del prat: tronc anellat i corbat, i fulles dentades que cauen, clares a la punta */
let FROND2=null;
function frond2(){if(FROND2)return FROND2;const THREE=T(),p=[],c=[],n=9,at=t=>[t*6.9,2.1*Math.sin(t*2.4)-t*t*4.6],w=t=>.15+1.5*Math.sin(Math.PI*Math.min(1,t*.84+.13));
  for(let i=0;i<n;i++){const a=i/n,b=(i+1)/n,[x0,y0]=at(a),[x1,y1]=at(b),w0=w(a)*.62,w1=i===n-1?0:w(b);for(const s of[-1,1]){const q=[[x0,y0,0],[x1,y1,0],[x1+.35,y1-.5*w1,s*w1],[x0,y0,0],[x1+.35,y1-.5*w1,s*w1],[x0+.1,y0-.45*w0,s*w0]];if(s>0)q.reverse();const k=s>0?1.08:.88;q.forEach(v=>{const t=v[0]/6.9;p.push(...v);c.push((.62+.75*t)*k,(.74+.42*t)*k,(.72+.15*t)*k)})}}
  FROND2=new THREE.BufferGeometry();FROND2.setAttribute('position',new THREE.Float32BufferAttribute(p,3));FROND2.setAttribute('color',new THREE.Float32BufferAttribute(c,3));FROND2.computeVertexNormals();return FROND2}
function meadowPalm(x,z,rnd){const THREE=T(),g=new THREE.Group(),s=.95+rnd()*.5,ln=1.2+rnd()*3.2,{Part,tube,ball,mix,smooth}=Fig.kit,P=Part(),N=9;
  for(let i=0;i<N;i++){const a=i/N,b=(i+1.12)/N,r=1.05-.5*a+(i?0:.35);P.add(tube([[a*a*ln,a*12-.3,0,r*.83],[b*b*ln,b*12-.3,0,r*.93]],{seg:8,sub:1}),i%2?'#a67c50':'#b98e5e')}
  for(let i=0;i<4;i++)P.add(ball(9,7),i%2?'#7a4a28':'#8f5a30',[ln+Math.cos(i*1.6)*.75,11.3,Math.sin(i*1.6)*.75],{s:[.62,.68,.62]});
  const tk=P.mesh();g.add(tk);const gr=[0x4fa03a,0x62b341,0x3f9140],m=gr.map(c=>M(c,{side:THREE.DoubleSide,flatShading:true}));
  for(let i=0;i<11;i++){const lf=new THREE.Mesh(frond2(),m[i%3]);lf.position.set(ln,11.9,0);lf.rotation.y=i/11*6.283+rnd()*.25;lf.rotation.z=[.42,.05,-.16][i%3]+rnd()*.1;lf.scale.setScalar(.85+rnd()*.25);lf.castShadow=true;g.add(lf)}
  g.position.set(x,H(x,z),z);g.scale.setScalar(s);g.rotation.y=rnd()*6;g.userData.sway=rnd()*6;g._mt=1;return g}
/* cap arbre del prat entre la càmera (que mira des de fora) i una casella */
/* arbres que taparien el jugador: al prat de la sortida s'aparten tots els de davant; a la resta del camí, només els que hi són a tocar */
function clearView(){const L=[];DECOR.traverse(o=>{if(o._mt&&PATH.some((p,i)=>{const w=i<21&&o._mt<2||'TI'.includes((window.__LAYOUT||'')[i]||'-'); /* a les feres i a l'OVNI, la càmera del dau és lluny: res al mig */const r=Math.hypot(p.x,p.z),ux=p.x/r,uz=p.z/r,dx=o.position.x-p.x,dz=o.position.z-p.z,a=dx*ux+dz*uz;return a>4&&a<(w?58:26)&&Math.abs(dx*uz-dz*ux)<(w?11+a*.12:7)}))L.push(o)});L.forEach(o=>o.parent.remove(o));
  /* i res on viu el pop (els grups del bosc tenen els arbres a dins) */
  for(const q of DECOR.children.slice(1))for(const o of q.position.x||q.position.z?[q]:q.children.slice())if(inCove(o.position.x,o.position.z,46))o.parent.remove(o)}
/* detalls al costat del camí del prat: testos, banderetes, fanals amb flors, caixes i cartells. Els alts van sempre al costat de dins,
   perquè la càmera mira des de fora i així no tapen mai cap casella */
function wayside(){const THREE=T(),g=new THREE.Group(),{Part,loft,tube,ball,ring,block,tone}=Fig.kit,n=PATH.length,FC=['#ff5a7d','#ffc22e','#ffffff','#c06bff','#ff8a3a'];let sd=77;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
  /* punt a `off` del mig del camí, a dins (+) o a fora (−); ry encara la peça cap enfora */
  const at=(i,off)=>{const t=i/(n-1),[x,z]=SPIRAL(t),[a,b]=SPIRAL(Math.max(0,t-.003)),[c,d]=SPIRAL(t+.003),L=Math.hypot(c-a,d-b)||1,tx=(c-a)/L,tz=(d-b)/L;let nx=-tz,nz=tx;if(nx*x+nz*z>0){nx=-nx;nz=-nz}const X=x+nx*off,Z=z+nz*off;return{x:X,z:Z,y:H(X,Z),ry:Math.atan2(-nx,-nz),dir:tx*-nz+tz*nx>0?1:-1}};
  const put=(P,q,s)=>{const m=P.mesh();m.position.set(q.x,q.y,q.z);m.rotation.y=q.ry;m.scale.setScalar(s||1.35);g.add(m);return m};
  const flowers=(P,x,y,z,r,k)=>{for(let i=0;i<5;i++){const a=i*1.257;P.add(ball(7,5),i%2?'#3f9140':'#5bb045',[x+Math.cos(a)*r*.55,y,z+Math.sin(a)*r*.55],{s:[r*.6,r*.5,r*.6]})}
    for(let i=0;i<11;i++){const a=i*2.4,q=r*(.25+.08*i),X=x+Math.cos(a)*q,Z=z+Math.sin(a)*q,Y=y+r*(.62-.04*i);P.add(ball(6,5),FC[(k+(i%3?0:1))%5],[X,Y,Z],{s:[r*.24,r*.17,r*.24]});P.add(ball(5,4),'#ffd23a',[X,Y+r*.13,Z],{s:[r*.09,r*.09,r*.09]})}};
  const pot=(P,x,z,r,col,k)=>{P.add(loft([[0,r*.62,r*.62],[r*.5,r*.82,r*.82],[r*1.25,r,r]],{seg:14,sub:2}),col,[x,0,z]);P.add(ring(r*1.02,r*.13,16),tone(col,.22),[x,r*1.25,z],{r:[Math.PI/2,0,0]});P.add(new THREE.CylinderGeometry(r*.95,r*.95,.1,14),'#5a3c28',[x,r*1.2,z]);flowers(P,x,r*1.5,z,r*1.05,k)};
  const pots=(i,off,k)=>{const P=Part();pot(P,0,0,1.55,['#2f8f8a','#c9693f','#3f6fa8'][k%3],k);pot(P,2.7,.7,1.05,['#c9693f','#e0b04a','#2f8f8a'][k%3],k+2);put(P,at(i,off))};
  const crates=(i,off)=>{const P=Part(),box=(x,y,z,w,ry)=>{P.add(block(w,w*.8,w,.12),'#a8743f',[x,y+w*.4,z],{r:[0,ry,0]});for(const h of[.12,.4,.68])P.add(block(w*1.05,w*.17,w*1.05,.06),'#c99557',[x,y+w*h,z],{r:[0,ry,0]})};
    box(0,0,0,2.6,.15);box(2.9,0,.5,2.2,-.25);for(let j=0;j<9;j++)P.add(ball(8,6),j%3?'#ff9a2e':'#ffb545',[-.75+(j%3)*.75,2.35+(j===4?.35:0),-.75+Math.floor(j/3)*.75],{s:[.45,.45,.45]});
    P.add(loft([[0,1,1],[1.1,1.28,1.28],[2.6,1,1]],{seg:14,sub:3}),'#8a5a32',[-3,0,.2]);for(const y of[.5,2.1])P.add(ring(1.17,.09,18),'#4a5560',[-3,y,.2],{r:[Math.PI/2,0,0]});put(P,at(i,off))};
  const lamp=(i,off,k)=>{const P=Part(),D='#26343c';P.add(loft([[0,.85,.85],[.5,.8,.8],[1,.34,.34],[10,.22,.22]],{seg:10,sub:2}),D);P.add(tube([[0,8.6,0,.13],[1.1,9.1,0,.12],[2.1,8.7,0,.1]],{seg:6}),D);P.add(tube([[2.1,8.7,0,.05],[2.1,7.4,0,.05]],{seg:4}),D);P.add(ball(12,8),'#8a5a32',[2.1,6.9,0],{s:[1,.7,1]});flowers(P,2.1,7.2,0,1.05,k);
    P.add(new THREE.CylinderGeometry(.85,.55,1.7,6),'#fff0b8',[0,10.9,0]);for(let j=0;j<6;j++){const a=j/6*6.283;P.add(tube([[Math.cos(a)*.6,10,Math.sin(a)*.6,.06],[Math.cos(a)*.9,11.8,Math.sin(a)*.9,.06]],{seg:4}),D)}P.add(new THREE.ConeGeometry(1.25,1,6),D,[0,12.2,0]);P.add(ball(8,6),D,[0,12.8,0],{s:[.2,.2,.2]});put(P,at(i,off))};
  const bunting=(list,off)=>{const Q=list.map(i=>at(i,off)),top=12.5,col=[0xe5484d,0xffc22e,0x2c9c8f,0xfff6e6,0x3f7fd0];
    Q.forEach((q,k)=>{const P=Part();P.add(loft([[0,.5,.5],[.6,.3,.3],[top/1.35,.2,.2]],{seg:8,sub:2}),'#8a5a32');P.add(ball(9,7),'#ffc22e',[0,top/1.35+.2,0],{s:[.42,.42,.42]});put(P,q)});
    for(let k=0;k<Q.length-1;k++){const A=new THREE.Vector3(Q[k].x,Q[k].y+top,Q[k].z),B=new THREE.Vector3(Q[k+1].x,Q[k+1].y+top,Q[k+1].z),m=Math.max(4,Math.round(A.distanceTo(B)/2.9)),yaw=-Math.atan2(B.z-A.z,B.x-A.x),pt=t=>A.clone().lerp(B,t).add(new THREE.Vector3(0,-Math.sin(t*Math.PI)*2,0));
      const pts=[];for(let i=0;i<=m;i++){const v=pt(i/m);pts.push([v.x,v.y,v.z,.06])}const P=Part();P.add(tube(pts,{seg:4,sub:1}),'#5e3d27');g.add(P.mesh());
      for(let i=0;i<m;i++){const v=pt((i+.5)/m),f=new THREE.Mesh(new THREE.CircleGeometry(1,3),M(col[(i+k)%5],{side:THREE.DoubleSide}));f.rotation.set(0,yaw,-Math.PI/2,'YXZ');f.scale.set(1.45,1.15,1);f.position.set(v.x,v.y-.8,v.z);g.add(f)}}};
  const sign=(i,off,txt)=>{const q=at(i,off),P=Part(),w=8.6,h=2.5,o=new THREE.Group();P.add(loft([[0,.42,.42],[8.4,.32,.32]],{seg:8,sub:2}),'#7a5230');P.add(ball(8,6),'#7a5230',[0,8.4,0],{s:[.34,.25,.34]});
    const arrow=(k,z)=>{const e=w/2,a=h/2+k,sh=new THREE.Shape();sh.moveTo(-e-k,-a);sh.lineTo(e-1,-a);sh.lineTo(e+.7+k,0);sh.lineTo(e-1,a);sh.lineTo(-e-k,a);sh.lineTo(-e+.7-k,0);const G=new THREE.ExtrudeGeometry(sh,{depth:.3,bevelEnabled:false});G.translate(0,0,z);return G};
    P.add(arrow(.22,.3),'#7a5230',[0,6.4,0],{r:[0,0,q.dir>0?0:Math.PI]});P.add(arrow(0,.42),'#f0d9a8',[0,6.4,0],{r:[0,0,q.dir>0?0:Math.PI]});o.add(P.mesh());
    const tx=canvasTex(512,150,(c,W,H2)=>{c.clearRect(0,0,W,H2);c.font="700 92px 'Titols',sans-serif";c.textAlign='center';c.textBaseline='middle';c.fillStyle='#5a371f';c.fillText(txt,W/2,H2/2+4,W*.94)}),pl=new THREE.Mesh(new THREE.PlaneGeometry(6.8,2),new THREE.MeshStandardMaterial({map:tx,transparent:true,roughness:.9}));pl.position.set(0,6.4,.76);o.add(pl);
    o.position.set(q.x,q.y,q.z);o.rotation.y=q.ry;o.scale.setScalar(1.3);g.add(o)};
  bunting([1.4,2.3],11);sign(2.75,10,'La Platja');pots(3.5,9.5,0);lamp(4.4,10,0);crates(6.5,10.5);bunting([7.4,8.5],11);pots(9.5,9.5,1);lamp(10.5,10,3);crates(12.5,10.5);bunting([13.4,14.55],11);pots(15.5,9.5,2);lamp(18.7,10,1);sign(17.6,10,'La Jungla');
  pots(1.5,-9.5,2);pots(5.5,9.5,1);pots(7.5,-9.5,1);crates(10,11);pots(11.5,-9.5,2);pots(13,-9.5,0);pots(16,-9.5,1);
  return g}
/* para-sol de lona: vuit gallons de dos colors amb la vora ondulada, pal inclinat, bola a dalt i una tovallola ratllada */
function umbrella(x,z,rnd){const THREE=T(),g=new THREE.Group(),{Part,tube,ball,block}=Fig.kit,P=Part(),C=[['#ff5a5f','#fffdf6'],['#ffb400','#fffdf6'],['#2ec4b6','#fffdf6'],['#7b61ff','#ffe9a8']][Math.floor(rnd()*4)],N=8,K=4,M2=5;
  const v=[],n=N*K,ix=[],col=[];for(let r=0;r<=M2;r++)for(let k=0;k<=n;k++){const a=k/n*6.283,t=r/M2,f=Math.abs(Math.sin(a*N/2)),R=4.3*Math.sin(t*1.45)*(1-.05*t*(1-f)),y=2.05*Math.cos(t*1.5)+(r===M2?-.35*f:0)+.14*f*t;v.push(Math.cos(a)*R,y,Math.sin(a)*R)}
  const geo=q=>{const G=new THREE.BufferGeometry(),I=[];for(let r=0;r<M2;r++)for(let k=0;k<n;k++)if(Math.floor(k/K)%2===q){const a=r*(n+1)+k,b=a+1,c=a+n+1,d=c+1;I.push(a,b,c,b,d,c,a,c,b,b,c,d)}G.setAttribute('position',new THREE.Float32BufferAttribute(v,3));G.setIndex(I.filter((_,i)=>i%12<6));G.computeVertexNormals();return G};
  const tl=[.16,0,.1];
  for(const q of[0,1])P.add(geo(q),C[q],[.95,5.7,0],{r:tl});
  P.add(tube([[0,-.6,0,.17],[.5,3,0,.16],[1.15,7.4,0,.12]],{seg:7}),'#f3ead8');P.add(ball(8,6),C[0],[1.2,7.85,0],{s:.3});
  P.add(block(2.5,.14,4.8,.06),C[0],[-2.6,.16,1.2],{r:[0,.35,0]});for(const k of[-1.5,0,1.5])P.add(block(2.52,.16,.55,.06),C[1],[-2.6+Math.sin(.35)*k,.18,1.2+Math.cos(.35)*k],{r:[0,.35,0]});
  const m=P.mesh();m.material=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});g.add(m);g.position.set(x,H(x,z),z);g.rotation.y=rnd()*6.28;return g}
function jungleTree(x,z,rnd){
  const THREE=T(),g=new THREE.Group(),s=1.05+rnd()*.9,ln=(rnd()-.5)*3;
  g.add(trunk(9,1.15,0x6b4a30,ln));
  const greens=[[0x3d8a2c,0x529e34,0x6cb43c],[0x2f7c34,0x43923a,0x5aaa40],[0x5a9a2c,0x74b238,0x90c644]][Math.floor(rnd()*3)];
  /* copa ampla: masses aplanades en dos pisos, més clares a dalt */
  for(let i=0;i<8;i++){const top=i>4,a=i*(top?2.1:1.257)+rnd()*.5,R0=top?1.8:3.9,b=lump(2.5+rnd()*.9,greens[top?2:i%2],rnd);b.scale.y*=.72;b.position.set(ln+Math.cos(a)*R0,(top?11.6:9.3)+rnd()*.9,Math.sin(a)*R0);g.add(b)}
  for(let k=0;k<3;k++)if(rnd()<.6){const a=rnd()*6.28,L=3+rnd()*4,v=new THREE.Mesh(new THREE.CylinderGeometry(.07,.1,L,3),M(0x4a8a30));v.position.set(ln+Math.cos(a)*4.2,9-L/2,Math.sin(a)*4.2);g.add(v)}
  g.position.set(x,H(x,z),z);g.scale.setScalar(s);g.rotation.y=rnd()*6;g._mt=2;return g;
}
function bush(x,z,rnd){const THREE=T(),g=new THREE.Group(),c=[[0x5fa030,0x7cbc3a],[0x4a9034,0x64aa3c]][Math.floor(rnd()*2)];
  for(let i=0;i<4;i++){const a=i*2.1+rnd(),r=i?1.2+rnd()*.5:1.9,b=lump(r,c[i%2],rnd);b.scale.y*=.8;b.position.set(i?Math.cos(a)*1.7:0,r*.55,i?Math.sin(a)*1.7:0);g.add(b)}
  if(rnd()<.7){const fl=[0xff4f8a,0xffc22e,0xc05bff,0xff6a4a][Math.floor(rnd()*4)];for(let i=0;i<9;i++){const a=i*2.4,r=.5+(i%4)*.5,f=new THREE.Mesh(new THREE.IcosahedronGeometry(.3+rnd()*.15,0),M(fl,{flatShading:true}));f.position.set(Math.cos(a)*r*1.1,2.05-r*.42+rnd()*.2,Math.sin(a)*r*1.1);g.add(f)}}
  g.position.set(x,H(x,z),z);return g}
function reed(x,z,rnd){const THREE=T(),g=new THREE.Group();for(let i=0;i<5;i++){const r=new THREE.Mesh(new THREE.CylinderGeometry(.08,.1,3+rnd()*2,3),M(0x6b8e23));r.position.set((rnd()-.5)*1.6,1.6,(rnd()-.5)*1.6);r.rotation.z=(rnd()-.5)*.3;g.add(r)}g.position.set(x,H(x,z),z);return g}
function spire(x,z,rnd){const THREE=T(),s=.8+rnd()*1.2,m=new THREE.Mesh(new THREE.CylinderGeometry(1.2,2.8,9,10),M(0x9ca2b2));m.geometry.translate(0,4.5,0);m.position.set(x,H(x,z)-.5,z);m.scale.set(s,s*(1+rnd()),s);m.rotation.y=rnd()*6;m.castShadow=true;return m}
/* geoda: prismes de sis cares amb punxa, de mides diferents, que surten en ventall d'una base de roca */
function crystal(x,z,rnd){const THREE=T(),g=new THREE.Group(),c=rnd()<.5?['#8a63ff','#c9b3ff']:['#22b8e8','#b6f3ff'],{Part,ball,tone,mix}=Fig.kit,P=Part(),Q=Part();
  for(let i=0;i<7;i++){const a=i*2.4+rnd(),d=i?1+.5*rnd():0,h=i?2.2+rnd()*2.4:6,r=i?.5+rnd()*.25:.95,b=new THREE.CylinderGeometry(r*.92,r,h*.74,6).toNonIndexed(),t=new THREE.ConeGeometry(r*.92,h*.26,6).toNonIndexed();b.translate(0,h*.37,0);t.translate(0,h*.87,0);b.computeVertexNormals();t.computeVertexNormals();
    const o={r:[Math.sin(a)*(i?.42:0),0,-Math.cos(a)*(i?.42:.06)],flat:1},at=[Math.cos(a)*d,.2,Math.sin(a)*d],f=(u,v)=>mix(c[0],c[1],Math.min(1,v/h));P.add(b,f,at,o);P.add(t,f,at,o)}
  for(let i=0;i<6;i++){const a=i*1.05+rnd()*.4;Q.add(new THREE.DodecahedronGeometry(1,0),tone('#8d857a',.1*rnd()),[Math.cos(a)*2.1,.15,Math.sin(a)*2.1],{s:[1+rnd()*.5,.7+rnd()*.3,.9+rnd()*.4],r:[0,a,0],flat:1})}
  const m=P.mesh();m.material=new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.25,emissive:c[0],emissiveIntensity:.35});g.add(m,Q.mesh());
  g.position.set(x,H(x,z),z);g.scale.setScalar(1.15);return g}
function obsidian(x,z,rnd){const THREE=T(),m=new THREE.Mesh(new THREE.IcosahedronGeometry(2,2),M(0x5a3424,{roughness:.5}));m.position.set(x,H(x,z)+.6,z);m.scale.set(1+rnd(),.8+rnd()*.8,1+rnd());m.rotation.set(rnd(),rnd(),rnd());m.castShadow=true;return m}
function lavaPool(x,z,rnd){const THREE=T(),m=new THREE.Mesh(new THREE.CylinderGeometry(2.5+rnd()*2.5,2.8+rnd()*2.5,.4,12),new THREE.MeshStandardMaterial({color:0xff6a00,emissive:0xff4500,emissiveIntensity:1.3}));m.position.set(x,H(x,z)+.15,z);m.userData.glow=rnd()*6;return m}
function lake(x,z,rnd){const THREE=T(),m=new THREE.Mesh(new THREE.CylinderGeometry(5+rnd()*4,5+rnd()*4,.3,16),new THREE.MeshStandardMaterial({color:0x2fbfd6,roughness:.1,metalness:.1,transparent:true,opacity:.9}));m.position.set(x,H(x,z)+.25,z);m.receiveShadow=true;
  const g=new THREE.Group();g.add(m);for(let i=0;i<3;i++){const l=new THREE.Mesh(new THREE.CylinderGeometry(.9,.9,.1,8),M(0x3cb35c));l.position.set(x+Math.cos(i*2)*3,H(x,z)+.45,z+Math.sin(i*2)*3);g.add(l)}return g}
function cloud(x,y,z,s){const THREE=T(),g=new THREE.Group(),m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,transparent:true,opacity:.92,emissive:0xffffff,emissiveIntensity:.25});for(let i=0;i<6;i++){const b=new THREE.Mesh(new THREE.IcosahedronGeometry(5+Math.random()*4,2),m);b.scale.y=.7;b.position.set(i*6-12,Math.random()*3,Math.random()*4);g.add(b)}g.position.set(x,y,z);g.scale.setScalar(s);return g}
/* barca de pesca (la proa mira a +x): buc de fusta corbat amb franges, bancs, cabina, vela inflada a ratlles, banderí i salvavides */
function boat(){const THREE=T(),g=new THREE.Group(),{Part,loft,tube,ball,ring,block,tone}=Fig.kit,P=Part();
  const h=new THREE.SphereGeometry(1,28,14,0,Math.PI*2,Math.PI/2,Math.PI/2),q=h.attributes.position;for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i),z=q.getZ(i),f=x>0?1-.45*x*x:1-.12*x*x;q.setXYZ(i,x*8.6,y*3.1*(1-.15*Math.abs(x))+(x>0?x*x*1.7:x*x*.6)*(1+y),z*3.3*f)}h.computeVertexNormals();
  P.add(h,(x,y)=>y>-.35?'#fff3d8':y>-1.15?'#e8484f':y>-1.4?'#fff3d8':'#2f6f9f',[0,2.6,0]);
  P.add(new THREE.CylinderGeometry(1,1,.2,28),'#c98f55',[-.3,2.05,0],{s:[7.4,1,2.7]});
  for(const m of[-1,1]){const R=[];for(let i=0;i<=8;i++){const x=-1+i/4,f=x>0?1-.45*x*x:1-.12*x*x;R.push([x*8.5,2.65+(x>0?x*x*1.7:x*x*.6),m*3.25*f*Math.sqrt(Math.max(0,1-x*x)),.24])}P.add(tube(R,{seg:7}),'#8a5a35')}
  for(const x of[-1.2,3.4])P.add(block(1,.3,5.2,.1),'#a5713f',[x,2.75,0]);
  P.add(block(3.2,2.7,3.2,.35),'#fff3d8',[-4.4,3.5,0]);P.add(block(3.9,.45,3.9,.2),'#e8484f',[-4.4,5,0]);P.add(block(.2,1,1.7,.1),'#3a7ca5',[-2.8,3.9,0]);for(const m of[-1,1])P.add(block(1.5,1,.2,.1),'#3a7ca5',[-4.4,3.9,m*1.6]);
  P.add(tube([[.8,2,0,.24],[.8,8,0,.2],[.8,14.2,0,.12]],{seg:8}),'#8a5a35');P.add(tube([[.8,4.6,0,.13],[-3.2,6.2,0,.1]],{seg:6}),'#8a5a35');P.add(ball(8,6),'#ffc93c',[.8,14.3,0],{s:.28});
  P.add(ring(.8,.26,20),(x,y)=>Math.sin(Math.atan2(y,x)*4)>0?'#ff7a3d':'#ffffff',[3,2.1,2.75],{r:[.35,0,0]});
  g.add(P.mesh());
  /* vela triangular inflada pel vent */
  const n=8,v=[],c=[],ix=[],A=new THREE.Color('#fffdf6'),B=new THREE.Color('#ff5a5f');for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){const u=i/n,w=j/n,L=6.8*(1-u);v.push(1.1+L*w,4.4+u*9.4,Math.sin(w*Math.PI)*Math.sin((u*.8+.15)*Math.PI)*1.5);const k=i%4<2?A:B;c.push(k.r,k.g,k.b)}
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){const a=i*(n+1)+j;ix.push(a,a+1,a+n+1,a+1,a+n+2,a+n+1)}
  const vg=new THREE.BufferGeometry();vg.setAttribute('position',new THREE.Float32BufferAttribute(v,3));vg.setAttribute('color',new THREE.Float32BufferAttribute(c,3));vg.setIndex(ix);vg.computeVertexNormals();const sail=new THREE.Mesh(vg,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}));sail.castShadow=true;g.add(sail);
  g.position.set(255,0,40);g.userData.boat=true;return g}
/* --- caselles, barreres i elements especials --- */
function tileMesh(p,i,info){
  const THREE=T(),r=i===0?7:LAYOUT_TYPES[i]==='X'?3.4:5.2; /* la casella del camí estret és petita */
  /* estil joguina: base de vora arrodonida, tapa plana amb la icona i un anell blanc */
  const prof=[[0,-.9],[r*1.07,-.9],[r*1.07,.2],[r*1.04,.62],[r*.97,.9],[0,.9]].map(([x,y])=>new THREE.Vector2(x,y));
  const m=new THREE.Mesh(new THREE.LatheGeometry(prof,40),M(info.side,{roughness:.6}));
  const top=new THREE.Mesh(new THREE.CircleGeometry(r*.97,40),new THREE.MeshStandardMaterial({map:tileTex(info.label,info.fill),roughness:.6}));top.rotation.x=-Math.PI/2;top.position.y=.91;top.receiveShadow=true;top.userData.tkey=info.label+'|'+info.fill;m.add(top);
  m.position.set(p.x,p.y-.4,p.z);m.castShadow=true;m.receiveShadow=true;m.rotation.y=Math.atan2(p.z,-p.x);
  const rim=new THREE.Mesh(new THREE.TorusGeometry(r*.97,.3,6,36),M(0xffffff,{roughness:.4}));rim.rotation.x=Math.PI/2;rim.position.y=.92;rim.updateMatrix();
  /* base i anell en una sola malla */
  const q=new THREE.Mesh(m.geometry,m.material),one=mergeMeshes([q,Object.assign(rim,{matrixWorld:rim.matrix.clone()})])[0];one.position.copy(m.position);one.rotation.copy(m.rotation);one.add(top);return one;
}
/* rendiment: totes les caselles en poques peces (les bases en una, i les tapes en una per cada dibuix).
   El bot en trepitjar-ne una el fa la targeta gràfica: cada vèrtex sap el centre i el número de la seva casella */
const TILE_SQ={id:{value:-1},s:{value:0}};
function tileSquash(m){m.onBeforeCompile=sh=>{sh.uniforms.tsId=TILE_SQ.id;sh.uniforms.tsS=TILE_SQ.s;sh.vertexShader='uniform float tsId,tsS;attribute vec4 tc;\n'+sh.vertexShader
  .replace('#include <begin_vertex>','#include <begin_vertex>\nif(abs(tc.w-tsId)<.5){vec3 r=transformed-tc.xyz;r.xz*=1.+tsS*.08;r.y*=1.-tsS*.22;transformed=tc.xyz+r;transformed.y-=tsS*.5;}')};m.customProgramCacheKey=()=>'tile';return m}
function mergeTiles(list){const THREE=T(),out=new THREE.Group(),by=new Map();
  for(const tm of list){tm.updateMatrixWorld(true);const c=tm.position,id=tm.userData.tid;
    tm.traverse(o=>{if(!o.isMesh)return;const k=o.userData.tkey||'base';if(!by.has(k))by.set(k,{o,p:[],n:[],c:[],u:[],t:[],I:[],nv:0});const e=by.get(k);
      const g=pieceGeo(o);g.applyMatrix4(o.matrixWorld);e.nv=pushIdx(e.I,g,e.nv);const n=g.attributes.position.count;
      e.p.push(g.attributes.position.array);e.n.push(g.attributes.normal.array);if(g.attributes.color)e.c.push(g.attributes.color.array);if(g.attributes.uv)e.u.push(g.attributes.uv.array);
      const t=new Float32Array(n*4);for(let j=0;j<n;j++)t.set([c.x,c.y,c.z,id],j*4);e.t.push(t);g.dispose()})}
  const cat=(L,sz)=>{const a=new Float32Array(L.reduce((s,x)=>s+x.length,0));let o=0;L.forEach(x=>{a.set(x,o);o+=x.length});return new THREE.BufferAttribute(a,sz)};
  for(const [k,e] of by){const g=new THREE.BufferGeometry();g.setAttribute('position',cat(e.p,3));g.setAttribute('normal',cat(e.n,3));g.setAttribute('tc',cat(e.t,4));g.setIndex(e.I);
    if(e.c.length===e.p.length)g.setAttribute('color',cat(e.c,3));if(e.u.length===e.p.length)g.setAttribute('uv',cat(e.u,2));g.computeBoundingSphere();
    const m0=e.o.material,mat=tileSquash(k==='base'?new THREE.MeshStandardMaterial({vertexColors:true,roughness:m0.roughness,metalness:m0.metalness}):new THREE.MeshStandardMaterial({map:m0.map,roughness:m0.roughness}));
    const mesh=new THREE.Mesh(g,mat);mesh.receiveShadow=true;mesh.castShadow=k==='base';mesh.matrixAutoUpdate=false;out.add(mesh)}
  return out}
const GATE_STYLE=[
  {post:0x8a5a2b,door:0xa0612c,ball:0x8d8f86,name:'fusta'},
  {post:0x4f8f2f,door:0x7cbf3a,ball:0x6b4226,name:'bambú'},
  {post:0x8d8f86,door:0x6b7a85,ball:0x4f5566,name:'pedra'},
  {post:0x1a1416,door:0x5a1e12,ball:0xff5a1f,name:'lava'}
];
/* ÀLIGA (davant = +z): cos de plomes, cap blanc amb collar esflocat i cella ferotge, bec groc ganxut, ales de plomes (cobertores, secundàries i primàries obertes com dits), cua en ventall i potes grogues amb urpes */
/* cofre del tresor: fusta amb taulons, cèrcols i cantoneres daurades, pany i tapa corbada que gira per darrere */
function eagleMesh(){const THREE=T(),{Part,loft,tube,ball,mix,smooth}=Fig.kit,g=new THREE.Group(),BR='#4f321d',BR2='#7a5233',BR3='#3a2414',WH='#f7f3ea',YE='#f4b81f',DK='#1d1612',PI=Math.PI;
  /* cos: plomes en escates, més clares al pit */
  const B=Part(),bcol=(x,y,z)=>{const u=Math.atan2(x,z)*5,v=y*1.5,o=Math.floor(v)%2?.5:0,f=v-Math.floor(v),w=Math.abs((u+o)%1+(u+o<0?1:0)-.5)*2;return mix(mix(BR,BR2,smooth(-.5,2.6,z)*.55+.3*(1-f)),BR3,smooth(.72,1,f*.55+w*.5)*.75)};
  B.add(loft([[-6,.9,.6,-.2],[-4.5,2.2,1.9,0],[-2,3,2.8,.3],[1,3,2.9,.3],[3,2.5,2.4,0],[4.4,2.1,2.1,-.4],[5.2,1.5,1.5,-.5]],{seg:60,sub:8}),bcol);
  const bm=B.mesh();bm.rotation.x=PI/2;g.add(bm);
  /* cap a part: gira i obre el bec per xisclar */
  const hd=new THREE.Group();hd.position.set(0,.3,3.6);g.add(hd);const Hq=Part(),Hr=(P,q)=>{const m=P.mesh();m.rotation.x=PI/2;m.position.set(0,-.3,-3.6);q.add(m)};
  Hq.add(loft([[3.4,1.9,1.9,-.1],[4.4,2.15,2.15,-.4],[5.6,2.25,2.2,-.7],[6.8,2.05,1.95,-.8],[7.8,1.35,1.3,-.7],[8.4,.4,.4,-.6]],{seg:36,sub:4}),(x,y,z)=>mix(WH,'#e0d9ca',.35*smooth(.3,1,Math.sin(y*6+Math.sin(Math.atan2(x,z)*6)))));
  Hq.add(ball(14,10),YE,[0,8,-.45],{s:[.95,.75,.85]});Hq.add(tube([[0,8.1,-.4,.74],[0,9.2,-.35,.6],[0,9.95,.2,.4],[0,10.15,1,.14],[0,9.85,1.45,.03]],{seg:14}),(x,y,z)=>mix(YE,'#d99a12',smooth(-.2,.6,z)));for(const q of[-1,1])Hq.add(ball(6,5),DK,[q*.5,8.75,-.72],{s:[.12,.22,.1],flat:1});
  for(const s of[-1,1]){Hq.add(ball(12,10),YE,[s*1.38,7.1,-.55],{s:.46,flat:1});Hq.add(ball(8,6),DK,[s*1.6,7.14,-.58],{s:.27,flat:1});Hq.add(ball(6,4),'#ffffff',[s*1.72,7.27,-.72],{s:.09,flat:1});
    Hq.add(tube([[s*.7,6.3,-1.7,.22],[s*1.5,7.05,-1.25,.38],[s*1.72,8,-.85,.16]],{seg:8}),'#e9e2d3')}
  for(let j=0;j<2;j++)for(let k=0;k<14;k++){const a=(k+j*.5)/14*PI*2,c=Math.cos(a),q=Math.sin(a),y=4.9-j*.7;Hq.add(tube([[c*1.85,y,q*1.85-.3,.42],[c*(2.4+j*.15),y-.9,q*(2.4+j*.15)-.2,.34],[c*(2.6+j*.2),y-1.7-(k%2)*.4,q*(2.6+j*.2)-.1,.03]],{seg:6}),j?'#e8e1d2':WH)}
  Hr(Hq,hd);const jaw=new THREE.Group();jaw.position.set(0,-.05,4);hd.add(jaw);{const J=Part();J.add(tube([[0,0,-.2,.5],[0,-.05,1,.42],[0,.05,1.75,.12]],{seg:10,flat:.55}),'#dd9d17');J.add(ball(8,6),'#d2575f',[0,.2,.7],{s:[.26,.1,.8]});jaw.add(J.mesh())}
  /* cua: ventall en dues capes */
  const tail=new THREE.Group();tail.position.set(0,0,-5);g.add(tail);{const C=Part();for(let k=-4;k<=4;k++)C.add(tube([[k*.22,Math.abs(k)*-.05,.4,.5],[k*.85,Math.abs(k)*-.07,-2.8,.76],[k*1.3,Math.abs(k)*-.1,-5.6,.55],[k*1.38,Math.abs(k)*-.1,-6.3,.04]],{seg:8,flat:.22}),k%2?WH:'#ddd5c5');for(let k=-2;k<=2;k++)C.add(tube([[k*.4,.3,.6,.6],[k*.8,.3,-1.6,.6],[k*.95,.25,-2.8,.05]],{seg:8,flat:.35}),k%2?BR:BR2);tail.add(C.mesh())}
  /* plomes: canó clar al mig i punta fosca */
  const fz=(L,w)=>tube([[0,0,0,w*.8],[0,0,-L*.45,w],[0,0,-L*.85,w*.6],[0,0,-L,.04]],{seg:10,flat:.16}),fc=(c,L)=>(x,y,z)=>Math.abs(y)<.07&&z>-L*.8?'#a98760':mix(c,BR3,smooth(-L*.5,-L,z)*.8);
  /* ala en dos trams (braç i mà) perquè es doblegui en batre */
  const tips=[],wings=[-1,1].map(s=>{const W=Part(),X=Part(),el=7.6;
    W.add(ball(20,12),BR,[s*3.4,.15,.5],{s:[4.6,.85,2.9]});W.add(tube([[s*1,0,1.7,1.15],[s*4.4,.22,2.2,1],[s*8,.18,2.1,.84]],{seg:12}),BR2);
    X.add(ball(12,10),BR2,[0,.1,1.9],{s:.9});X.add(tube([[0,.1,1.95,.86],[s*3.6,.05,1.6,.7],[s*6.6,0,.9,.36]],{seg:12}),BR2);X.add(ball(16,10),BR,[s*2.4,.1,.6],{s:[3.2,.6,2]});
    for(let j=0;j<3;j++)for(let k=0;k<11;k++){const x=1.6+k*1.12+(j%2)*.5,Q=x<el?W:X;Q.add(ball(8,6),[BR2,'#69472b',BR][j],[s*(x<el?x:x-el),.42-j*.12,1.5-j*.85],{s:[.72,.26,.95]})}
    for(let k=0;k<9;k++){const x=1.8+k*1.28,Q=x<el?W:X,L=5.6-k*.1;Q.add(fz(L,.8),fc(k%2?BR:'#442a18',L),[s*(x<el?x:x-el),-.1-(k%2)*.05,.8],{r:[0,-s*k*.02,PI/2*0]})}
    for(let k=0;k<7;k++){const L=7-Math.abs(k-2)*.4;X.add(fz(L,.6),fc(k%2?BR3:'#402715',L),[s*(5.2+k*.34),-.02*k,1.2-k*.3],{r:[0,-s*(.3+k*.21),0]})}
    const w=new THREE.Group();w.position.set(s*2,.8,.6);w.add(W.mesh());g.add(w);const t=new THREE.Group();t.position.set(s*el,0,0);t.add(X.mesh());w.add(t);tips.push(t);return w});
  const legs=[-1,1].map(s=>{const L=Part();L.add(ball(14,10),BR,[0,-.7,0],{s:[1.25,1.6,1.25]});for(let k=0;k<8;k++){const a=k/8*PI*2;L.add(tube([[Math.cos(a)*.95,-.9,Math.sin(a)*.95,.42],[Math.cos(a)*1.05,-2.3,Math.sin(a)*1.05+.1,.03]],{seg:5}),k%2?BR2:BR)}
    L.add(tube([[0,-1.6,.1,.44],[0,-4.4,.15,.38]],{seg:10}),YE);for(let k=0;k<7;k++)L.add(ball(6,4),'#e2a218',[0,-1.9-k*.36,.5],{s:[.35,.12,.12]});
    /* urpes tancades: aferren les mans del jugador */
    for(const k of[-1,0,1]){L.add(tube([[0,-4.4,.2,.36],[k*.6,-4.65,1,.27],[k*.72,-5.35,1.35,.22],[k*.6,-5.9,1,.18]],{seg:8}),YE);L.add(tube([[k*.6,-5.8,1.1,.18],[k*.55,-6.2,.6,.12],[k*.5,-6.2,.1,.02]],{seg:6}),DK)}
    L.add(tube([[0,-4.4,.1,.32],[0,-4.9,-.6,.24],[0,-5.6,-.65,.16],[0,-6,-.2,.02]],{seg:7}),DK);
    const l=new THREE.Group();l.position.set(s*1.2,-1.9,1);l.add(L.mesh());g.add(l);return l});
  g.scale.setScalar(1.3);g.traverse(m=>m.userData.noRay=1);actor(g);return{g,hd,jaw,tail,wings,tips,legs}}
/* TIGRE DE BENGALA (davant = +z): espatlles i malucs marcats, ratlles que s'aprimen cap a la panxa blanca, galtes de pèl blanc, coixinets dels bigotis, ulls verds, orelles amb la taca blanca al darrere, potes amb dits i cua amb anelles i punta negra */
function tigerMesh(){const THREE=T(),{Part,loft,tube,ball,mix,smooth}=Fig.kit,g=new THREE.Group(),rig=new THREE.Group(),O1='#d9741f',O2='#f59c3d',WH='#fbf4e6',BK='#1b1513',PK='#d97d86';g.add(rig);
  const orange=z=>mix(O1,O2,smooth(-3,1.5,z));
  /* l'esquena es doblega: mig cos penja de F (espatlles) i mig de K (malucs), que giren per la cintura */
  const F=new THREE.Group(),K=new THREE.Group();F.position.set(0,10.4,0);K.position.set(0,10.4,0);rig.add(F,K);const inF=o=>{o.position.y-=10.4;F.add(o);return o},inK=o=>{o.position.y-=10.4;K.add(o);return o};
  const B=Part();B.add(loft([[-8.5,1.2,1.2,-.3],[-7.6,3,3.3,-.2],[-5.8,3.6,4.2,0],[-2,2.9,3.4,.35],[2.5,3.5,4.6,.45],[5.2,3.85,4.5,0],[7.2,3,3.4,-.9],[8.6,2.5,2.6,-1.9],[9.5,1.2,1.2,-2.3]],{seg:84,sub:13}),
    (x,y,z)=>{const w=smooth(1.5,3,z),a=Math.abs(x);if(w>.92)return WH;const v=Math.sin(y*1.75+Math.sin(z*.9)*.9+a*.22+Math.sin(a*2.3+y)*.25),th=.52+.44*smooth(-2.5,2.6,z);return mix(mix(orange(z),WH,w),BK,smooth(th-.05,th+.05,v))});
  const bm=(()=>{const q=B.mesh(),G=q.geometry;G.rotateX(Math.PI/2);G.translate(0,10.2,0);const n=G.attributes.position.count,I=new Uint16Array(n*4),W=new Float32Array(n*4);for(let i=0;i<n;i++){const w=smooth(-3.6,3.6,G.attributes.position.getZ(i));I[i*4+1]=1;W[i*4]=w;W[i*4+1]=1-w}
    G.setAttribute('skinIndex',new THREE.BufferAttribute(I,4));G.setAttribute('skinWeight',new THREE.BufferAttribute(W,4));const m=new THREE.SkinnedMesh(G,q.material);m.castShadow=m.receiveShadow=true;rig.add(m);g.updateMatrixWorld(true);m.bind(new THREE.Skeleton([F,K]));return m})();
  const hd=new THREE.Group();hd.position.set(0,14.2,10.6);inF(hd);const Hp=Part();
  for(const s of[-1,1])Hp.add(tube([[s*.5,1.05,3.05,.2],[s*1.3,1.5,2.95,.3],[s*2.3,2.05,2.1,.1]],{seg:8}),BK); /* celles enfadades */
  Hp.add(ball(64,48),(x,y,z)=>{if(z>1.9&&y<.1)return WH;if(y>1.1&&z>-1&&Math.sin(x*3.4)>.5&&Math.abs(x)<2.2)return BK;if(Math.abs(x)>2.3&&Math.sin(y*3.6+z*.8)>.62)return BK;return orange(-y)},[0,.4,0],{s:[3.4,3,3.15]});
  for(const s of[-1,1]){for(let k=0;k<4;k++)Hp.add(tube([[s*2.4,-.1-k*.45,.9-k*.1,.85],[s*3.6,-.5-k*.6,.3,.55],[s*4.6,-.7-k*.75,-.5,.04]],{seg:8,flat:.55}),k%2?WH:'#f2e8d6');
    Hp.add(ball(16,12),WH,[s*.9,-1.15,3.05],{s:[1.2,.95,1]});for(let k=0;k<3;k++)Hp.add(ball(6,4),'#6b5a4a',[s*(.6+k*.35),-1+k*.12,3.95],{s:.08});
    for(const q of[-.25,0,.25])Hp.add(tube([[s*1.6,-1.15+q,3.6,.06],[s*3.6,-1.3+q*2,3.7,.04],[s*5.2,-1.6+q*3,3.3,.015]],{seg:4}),'#ffffff');
    Hp.add(ball(12,10),BK,[s*1.38,.78,2.55],{s:[.82,.62,.34],flat:1});Hp.add(ball(12,10),'#d4e163',[s*1.38,.78,2.7],{s:[.66,.5,.3],flat:1});Hp.add(ball(8,6),BK,[s*1.38,.75,2.96],{s:[.18,.42,.12],flat:1});Hp.add(ball(6,4),'#ffffff',[s*1.22,.98,3.02],{s:.09,flat:1});
    Hp.add(ball(10,8),WH,[s*1.3,1.6,2.45],{s:[.62,.3,.28]});
    Hp.add(ball(14,10),O1,[s*2.3,2.75,-.4],{s:[1.15,1.25,.55]});Hp.add(ball(10,8),WH,[s*2.3,2.6,-.1],{s:[.62,.78,.3]});Hp.add(ball(12,8),BK,[s*2.3,2.75,-.78],{s:[1,1.1,.3]});Hp.add(ball(8,6),WH,[s*2.3,2.75,-1],{s:[.36,.36,.12]});
    Hp.add(tube([[s*.62,-1.7,3.35,.24],[s*.62,-2.55,3.25,.03]],{seg:6}),'#fffbe9');Hp.add(tube([[0,-1.1,3.95,.07],[s*.5,-1.45,3.85,.06],[s*1,-1.55,3.55,.05]],{seg:5}),BK)}
  Hp.add(tube([[0,1.6,2.4,.95],[0,.5,3.4,.8],[0,-.1,3.8,.58]],{seg:12}),O2);Hp.add(ball(12,10),PK,[0,-.25,3.98],{s:[.78,.5,.42]});Hp.add(tube([[0,-.62,4.05,.07],[0,-1.1,3.98,.07]],{seg:5}),BK);
  hd.add(Hp.mesh());const J=Part();J.add(ball(16,10),WH,[0,0,1.5],{s:[1.55,.6,1.85]});J.add(ball(12,8),'#5a1d22',[0,.35,1.75],{s:[1.3,.25,1.5]});J.add(ball(10,8),'#e06a78',[0,.42,1.8],{s:[.85,.15,1.05]});
  for(const s of[-1,1])J.add(tube([[s*.68,.2,2.95,.2],[s*.68,.95,2.95,.03]],{seg:6}),'#fffbe9');const jaw=new THREE.Group();jaw.position.set(0,-1.75,1.2);jaw.add(J.mesh());hd.add(jaw);
  const legC=(x,y,z)=>mix(z>.6&&y<-6.5?mix(O2,WH,.5):orange(z*.6-.8),BK,y>-7.6?smooth(.66,.8,Math.sin(y*2.1+x*.6+Math.sin(z*1.4)*.5)):0);
  /* potes en tres trams: cuixa, canya i peu amb dits i urpes */
  const knees=[],paws=[],legs=[[-1,1],[1,1],[-1,-1],[1,-1]].map(([s,f])=>{const L=Part(),N=Part(),Q=Part(),ky=-4.6,py=-9.4,at=(P,pts,y0)=>P.add(tube(pts.map(p=>[p[0],p[1]-y0,p[2],p[3]]),{seg:22,sub:7}),(x,y,z)=>legC(x,y+y0,z));
    if(f>0){at(L,[[0,1.6,-.2,2.1],[0,-1.8,.4,1.75],[0,-4.6,.2,1.3],[0,-5.1,.2,.9]],0);at(N,[[0,-3.9,.2,.9],[0,-4.6,.2,1.3],[0,-7.4,.1,1.06],[0,-9.6,.2,1.08],[0,-10,.3,.7]],ky)}
    else{at(L,[[0,1.6,-.4,2.6],[0,-1.6,.9,2.2],[0,-4.4,.2,1.45],[0,-5,0,1]],0);at(N,[[0,-3.9,.3,.9],[0,-4.6,.1,1.42],[0,-6.8,-.7,1.06],[0,-9.6,-.1,1.03],[0,-10,0,.7]],ky)}
    Q.add(ball(18,12),O2,[0,-.9,.6],{s:[1.4,.8,1.7]});for(let k=0;k<4;k++){const x=(k-1.5)*.64,z=1.95-Math.abs(k-1.5)*.24;Q.add(ball(12,8),WH,[x,-1.1,z],{s:[.38,.38,.48]});Q.add(tube([[x,-1.05,z+.35,.11],[x,-1.25,z+.72,.08],[x,-1.6,z+.85,.01]],{seg:6}),'#2b2320')}
    const l=new THREE.Group(),n=new THREE.Group(),q=new THREE.Group();l.position.set(s*2.65,10.8,f>0?5.6:-5.9);n.position.y=ky;q.position.y=py-ky;l.add(L.mesh(),n);n.add(N.mesh(),q);q.add(Q.mesh());knees.push(n);paws.push(q);(f>0?inF:inK)(l);return l});
  /* cua en tres trams, que fueteja */
  const tail=new THREE.Group(),tc=(x,y,z0)=>0,tp=[[0,0,0,1],[0,-1.8,-3,.86],[0,-2.2,-6.2,.74],[0,-1,-9.5,.64],[0,1.4,-11.4,.56],[0,3.6,-12.2,.5],[0,4.6,-12.2,.26]],tails=[tail];tail.position.set(0,11.4,-8);inK(tail);
  {let q=tail,o=[0,0,0];[[0,2],[2,4],[4,6]].forEach(([i,j],n)=>{const p0=tp[i],P=Part();if(n){const h=new THREE.Group();h.position.set(0,p0[1]-o[1],p0[2]-o[2]);q.add(h);q=h;tails.push(h);P.add(ball(14,10),(x,y,z)=>Math.sin((z*p0[3]+p0[2])*1.6)>.35?BK:O1,[0,0,0],{s:p0[3]})}o=p0;
    P.add(tube(tp.slice(i,j+1).map(a=>[0,a[1]-p0[1],a[2]-p0[2],a[3]]),{seg:16,sub:10}),(x,y,z)=>n===2&&y>1.2?BK:mix(O1,BK,smooth(.25,.45,Math.sin((z+p0[2])*1.6))));q.add(P.mesh())})}
  /* galop: ph marca el pas i a la força (0 dret, 1 a tota). Es plega amb l'esquena arquejada i s'estira amb les quatre potes enlaire */
  const run=(ph,a)=>{const e=Math.sin(ph),d=Math.cos(ph);F.rotation.x=.24*e*a;K.rotation.x=-.3*e*a;rig.position.y=(-.3-1.5*e)*a;rig.rotation.x=.1*d*a;hd.rotation.x=(-.2*e-.08*d+.05)*a;
    legs.forEach((l,i)=>{const f=i<2,p=ph+(i%2?.55:0),q=Math.sin(p),w=Math.cos(p);l.rotation.x=(f?-.18+.95*q:.12-1.05*q)*a;knees[i].rotation.x=(f?.95*Math.max(0,-w)+.15:.95*Math.max(0,w)+.12)*a;paws[i].rotation.x=(f?.75*Math.max(0,-w):.6*Math.max(0,w)-.2)*a});
    tails.forEach((t,i)=>t.rotation.set((i?.12:.45)*a+Math.sin(ph-1-i*.8)*.22*a,0,0))};
  g.traverse(m=>m.userData.noRay=1);actor(g);return{g,rig,F,K,hd,jaw,legs,knees,paws,tail,tails,run}}
function rexMesh(){
  const THREE=T(),rex=new THREE.Group(),mat=M(0x4f8f2f),dark=M(0x2f6b1f);
  const body=new THREE.Mesh(new THREE.BoxGeometry(10,7,6),mat);body.position.y=11;body.rotation.z=.25;rex.add(body);
  const head=new THREE.Mesh(new THREE.BoxGeometry(7,4.5,5),mat);head.position.set(6,17,0);rex.add(head);
  const jaw=new THREE.Mesh(new THREE.BoxGeometry(6,1.4,4.6),dark);jaw.position.set(6.5,14.4,0);rex.add(jaw);
  for(const z of[-1.4,1.4]){const e=new THREE.Mesh(new THREE.SphereGeometry(.5,6,5),M(0xffd166));e.position.set(8,18.4,z*1.3);rex.add(e)}
  for(const z of[-2,2]){const l=new THREE.Mesh(new THREE.BoxGeometry(2.4,8,2.4),dark);l.position.set(-1,4,z);rex.add(l)}
  const tail=new THREE.Mesh(new THREE.ConeGeometry(2.6,12,6),mat);tail.rotation.z=Math.PI/2+.25;tail.position.set(-10,9,0);rex.add(tail);
  const arm=new THREE.Mesh(new THREE.BoxGeometry(2,.8,.8),dark);arm.position.set(3.6,10.6,2.4);rex.add(arm);
  return {rex,jaw,head};
}
/* reflex del cel per a la pintura, els vidres i els cromats de la limusina. Només el porten els seus materials: posat a tota l'illa costava uns 3 ms per fotograma */
let SHINE=null;
function shine(){if(SHINE)return SHINE;const THREE=T(),sc=new THREE.Scene(),g=new THREE.SphereGeometry(50,32,24),p=g.attributes.position,c=new Float32Array(p.count*3),q=new THREE.Color(),mixc=(a,b,k)=>q.set(a).lerp(new THREE.Color(b),k);
  for(let i=0;i<p.count;i++){const y=p.getY(i)/50;if(y>0)mixc(0xf4fbff,0x3f93dc,Math.min(1,y*1.6));else mixc(0xb9c98a,0x4f7a35,Math.min(1,-y*2.5));c.set([q.r,q.g,q.b],i*3)}
  g.setAttribute('color',new THREE.BufferAttribute(c,3));sc.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide})));
  /* dos núvols molt clars: són els brillants que corren per la carrosseria */
  for(const[x,y,z,w,h]of[[22,26,18,26,9],[-26,22,-14,30,8],[0,34,-20,22,10]]){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(4,4,3.8),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);sc.add(m)}
  const G=new THREE.PMREMGenerator(R);SHINE=G.fromScene(sc,.02).texture;G.dispose();return SHINE}
/* limusina (el morro mira a +x): carrosseria arrodonida, vidres transparents amb seients vermells a dins, sostre obert, portes, fars i rodes que giren.
   Només n'hi ha una a tota l'illa: l'aparcada al costat de la casella és la que et recull */
let LIMO=null;const LS=1.35;
function limoMesh(){const THREE=T(),g=new THREE.Group(),body=new THREE.Group(),{Part,loft,ball,ring,block,tube}=Fig.kit,P=Part(),Q=Part(),I=Part(),PI=Math.PI,
  W='#f4efe6',W2='#d9d1c4',G='#ffc23a',CR='#dfe6ee',RD='#c8283a',RD2='#8f1828',DK='#22252d',
  turn=new THREE.Matrix4().set(0,1,0,0,0,0,1,0,1,0,0,0,0,0,0,1),
  /* volum estirat de cua a morro: [x, mitja amplada, mitja alçada, alçada del centre], amb els cantons arrodonits */
  hull=(L,n)=>loft(L,{seg:40,sub:5,mod:a=>Math.pow(Math.abs(Math.cos(a))**n+Math.abs(Math.sin(a))**n,-1/n)}).applyMatrix4(turn),
  std=(o)=>new THREE.MeshStandardMaterial({envMap:shine(),...o});
  g.rotation.order='YZX';g.add(body);
  /* carrosseria, faldó i capó */
  P.add(hull([[-10,1.5,.55,2.25],[-9.6,2.1,.9,2.25],[-8.4,2.36,1.08,2.22],[-4,2.42,1.12,2.2],[1,2.42,1.12,2.2],[5.6,2.42,1.1,2.18],[8.4,2.3,.98,2.08],[9.7,2,.8,1.98],[10.1,1.5,.55,1.95]],4.5),W);
  P.add(hull([[5,1.2,.3,3.05],[6,1.5,.34,3.05],[8.2,1.3,.3,2.9],[9.4,.8,.18,2.7]],3),W);
  P.add(hull([[-9.6,1.9,.3,1.15],[-8,2.4,.36,1.12],[0,2.44,.36,1.1],[8,2.36,.36,1.1],[9.7,1.85,.3,1.15]],4),W2);
  /* sostre en dues peces: al mig hi ha el sostre obert */
  P.add(hull([[-7.9,1.5,.1,4.86],[-7.2,1.88,.2,4.98],[-5,1.95,.24,5.04],[-2.5,1.95,.24,5.05],[-2.25,1.9,.2,5.05]],4),W);P.add(hull([[1.15,1.9,.2,5.05],[1.4,1.95,.24,5.05],[3,1.92,.23,5.02],[4.1,1.8,.18,4.93],[4.6,1.45,.09,4.84]],4),W);
  for(const m of[-1,1]){P.add(block(3.6,.3,.34,.1),W,[-.55,5.04,m*1.75]);
    /* muntants */
    for(const[x0,x1,r]of[[6,4.35,.13],[1.25,1.25,.17],[-2.35,-2.35,.17],[-5.1,-5.1,.13],[-8.9,-7.6,.18]])P.add(tube([[x0,3.15,m*2.12,r],[(x0+x1)/2,4.05,m*2.04,r],[x1,4.95,m*1.82,r]],{seg:8,sub:2}),W);
    /* filet d'or, passos de roda, mirall i manetes */
    Q.add(tube([[-9.3,2.52,m*2.2,.05],[-8,2.5,m*2.44,.07],[0,2.5,m*2.47,.07],[7.6,2.42,m*2.42,.07],[9.3,2.3,m*2.1,.05]],{seg:6}),G);
    for(const x of[-6.3,6.5]){I.add(new THREE.CylinderGeometry(1.58,1.58,.1,28),'#14161b',[x,1.42,m*2.42],{r:[PI/2,0,0]});Q.add(new THREE.TorusGeometry(1.6,.09,6,28,PI),CR,[x,1.42,m*2.46])}
    Q.add(tube([[5,3.3,m*2.2,.07],[5.1,3.55,m*2.6,.07]],{seg:6}),CR);P.add(ball(14,10),W,[5.1,3.7,m*2.72],{s:[.24,.32,.4]});
    Q.add(block(.62,.13,.12,.05),G,[-5.8,2.8,m*2.46])}
  /* morro: graella, para-xocs, figureta; cua: para-xocs i matrícula */
  Q.add(block(.3,1,2.1,.12),CR,[10.02,1.98,0]);for(let k=-4;k<=4;k++)I.add(block(.1,.78,.1,.03),'#3a4049',[10.18,1.98,k*.21]);
  Q.add(tube([[8.9,1.12,-2.4,.16],[10.2,1.08,-1.7,.22],[10.5,1.08,0,.24],[10.2,1.08,1.7,.22],[8.9,1.12,2.4,.16]],{seg:10}),CR);Q.add(tube([[-9,1.2,-2.4,.16],[-10.1,1.2,-1.7,.22],[-10.3,1.2,0,.24],[-10.1,1.2,1.7,.22],[-9,1.2,2.4,.16]],{seg:10}),CR);
  Q.add(tube([[9,3.05,0,.16],[9.05,3.4,0,.1],[8.85,3.75,0,.05]],{seg:8}),G);Q.add(ball(10,8),G,[9.1,3.5,0],{s:[.2,.2,.2]});
  for(const m of[-1,1])Q.add(ring(.5,.1,24),CR,[9.86,2.2,m*1.58],{r:[0,PI/2,0]});
  /* interior: terra, seients vermells encoixinats, volant i minibar */
  I.add(block(13.4,.2,3.7,.08),RD2,[-1.4,3.3,0]);
  for(const x of[-6.9,-3.6,2.7]){I.add(block(.55,1.35,3.2,.22),RD,[x,3.95,0],{r:[0,0,.12]});for(const z of[-1,0,1])I.add(ball(10,8),'#e24a58',[x+.28,3.95,z],{s:[.14,.5,.42]})}
  I.add(ring(.42,.07,18),DK,[4,3.85,-.9],{r:[0,PI/2,0]});I.add(block(.8,.5,3.3,.12),DK,[4.9,3.45,0]);
  const dark=M(0xffffff,{vertexColors:true,roughness:.7}),paint=std({vertexColors:true,roughness:.2,metalness:.12,envMapIntensity:.55}),metal=std({vertexColors:true,roughness:.16,metalness:.85,envMapIntensity:1.15}),
    glass=std({color:0x16283c,roughness:.04,metalness:.2,envMapIntensity:1.1,transparent:true,opacity:.42,depthWrite:false}),
    put=(p,m,to)=>{const o=p.mesh();o.material=m;(to||body).add(o);return o};
  /* portes (una a cada banda, davant del sostre obert): el forat fosc és a la carrosseria i la porta el tapa */
  const doors=[-1,1].map(m=>{I.add(block(2.9,2,.06,.02),RD2,[-.55,2.35,m*2.425]);const d=new THREE.Group(),A=Part(),B=Part();d.position.set(.95,0,m*2.46);
    A.add(block(2.95,2.02,.16,.07),W,[-1.5,2.35,0]);A.add(tube([[-.05,3.3,-m*.2,.12],[-.12,4.2,-m*.32,.11],[-.25,4.85,-m*.55,.1],[-2.75,4.85,-m*.55,.1],[-2.88,4.2,-m*.32,.11],[-2.95,3.3,-m*.2,.12]],{seg:8}),W);
    B.add(block(2.85,.13,.1,.04),G,[-1.5,2.5,m*.09]);B.add(block(.62,.13,.16,.05),G,[-2.4,2.85,m*.12]);put(A,paint,d);put(B,metal,d);body.add(d);return{d,m}});
  put(P,paint);put(Q,metal);put(I,dark);
  {const sh=new THREE.Shape([[5.75,3.2],[4.35,4.85],[-7.55,4.9],[-8.75,3.2]].map(q=>new THREE.Vector2(...q))),e=new THREE.ExtrudeGeometry(sh,{depth:3.5,bevelEnabled:true,bevelThickness:.16,bevelSize:.06,bevelSegments:2});e.translate(0,0,-1.75);const w=new THREE.Mesh(e,glass);w.renderOrder=2;body.add(w)}
  /* fars i pilots: apagats, fins que arrenca */
  const lampM=new THREE.MeshBasicMaterial({color:0xe9e2c8}),stopM=new THREE.MeshBasicMaterial({color:0xb01e26}),LP=Part(),SP=Part();
  for(const m of[-1,1]){LP.add(ball(16,10),'#ffffff',[9.86,2.2,m*1.58],{s:[.26,.46,.46]});SP.add(ball(16,10),'#ffffff',[-9.72,2.4,m*1.5],{s:[.24,.34,.62]})}put(LP,lampM);put(SP,stopM);
  /* llum dels fars: dos cons que s'esvaeixen (no són llums de veritat: canviar-ne el nombre faria preparar tots els materials) */
  const bg=new THREE.CylinderGeometry(.45,2.9,13,24,1,true);bg.translate(0,-6.5,0);bg.rotateZ(PI/2);{const p=bg.attributes.position,c=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const k=(1-Math.min(1,Math.abs(p.getX(i))/13))**1.5;c.set([k,k*.9,k*.6],i*3)}bg.setAttribute('color',new THREE.BufferAttribute(c,3))}
  const beam=new THREE.Group(),bm=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.13,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false});for(const m of[-1,1]){const b=new THREE.Mesh(bg,bm);b.position.set(10,2.2,m*1.58);beam.add(b)}beam.visible=false;body.add(beam);
  /* rodes: pneumàtic amb franja blanca, llanda de radis i botó d'or */
  const wheels=[];for(const x of[-6.3,6.5])for(const m of[-1,1]){const st=new THREE.Group(),sp=new THREE.Group(),A=Part(),B=Part();
    A.add(new THREE.LatheGeometry([[.7,-.34],[1.12,-.38],[1.26,-.24],[1.3,0],[1.26,.24],[1.12,.38],[.7,.34]].map(q=>new THREE.Vector2(...q)),30),DK,[0,0,0],{r:[PI/2,0,0]});A.add(new THREE.TorusGeometry(.93,.07,6,30),'#f7f3ea',[0,0,m*.36]);A.add(new THREE.CylinderGeometry(.72,.72,.5,24),'#3a4049',[0,0,0],{r:[PI/2,0,0]});
    B.add(new THREE.TorusGeometry(.72,.08,6,28),CR,[0,0,m*.32]);for(let k=0;k<8;k++){const a=k*PI/4;B.add(block(.62,.12,.1,.03),CR,[Math.cos(a)*.4,Math.sin(a)*.4,m*.32],{r:[0,0,a]})}B.add(ball(12,8),G,[0,0,m*.36],{s:[.2,.2,.14]});
    put(A,dark,sp);put(B,metal,sp);st.add(sp);st.position.set(x,1.3,m*2.28);g.add(st);wheels.push({st,sp,front:x>0})}
  g.scale.setScalar(LS);
  /* per a les ombres (Lod.shadows) és de les que es mouen des del principi: si no, el primer cop que arrenca es refaria l'ombra de tota l'illa */
  g.traverse(o=>{if(o.isMesh&&o.material!==paint&&!(o.material===dark&&o.parent!==body))o.castShadow=false; /* l'ombra la fan la carrosseria i les rodes: la resta queda a dins */if(o.isMesh)o._om={m:new THREE.Matrix4(),v:0,k:2,n:0,p:0,r:0,b:3,on:false}});
  return{g,body,doors,beam,lampM,stopM,wheels,
    /* la posa a (x,y,z) mirant cap a t (pot pujar o baixar) i fa rodar les rodes segons el que ha avançat */
    put(x,y,z,t,yaw){const d=(x-g.position.x)*t.x+(z-g.position.z)*t.z;if(Math.abs(d)<40)wheels.forEach(w=>w.sp.rotation.z-=d/(1.3*LS));g.position.set(x,y,z);g.rotation.set(t.roll||0,Math.atan2(-t.z,t.x)+(yaw||0),Math.atan2(t.y,Math.hypot(t.x,t.z)))},
    lights(on,stop){lampM.color.set(on?0xfffbe0:0xe9e2c8);stopM.color.set(stop?0xff4a3a:0xb01e26);beam.visible=!!on},
    /* aparcada a la banda de dins del camí, una mica abans de la casella i: així mai no tapa el jugador */
    spot(i){const A=PATH[Math.max(0,i-1)],P=PATH[i],B=PATH[Math.min(PATH.length-1,i+1)],t=new THREE.Vector3(B.x-A.x,0,B.z-A.z).normalize(),n=new THREE.Vector3(-t.z,0,t.x);if(n.x*(P.x-VC.x)+n.z*(P.z-VC.z)>0)n.negate();
      const x=P.x+n.x*14-t.x*12,z=P.z+n.z*14-t.z*12;return{P,t,n,x,z}},
    ground(x,z,t){const L=6.4*LS,w=2.3*LS,h=(a,b)=>H(x+t.x*L*a-t.z*w*b,z+t.z*L*a+t.x*w*b),A=h(1,1),B=h(1,-1),C2=h(-1,1),D=h(-1,-1),d=new THREE.Vector3(t.x,(A+B-C2-D)/(4*L),t.z);d.roll=Math.atan2(B+D-A-C2,4*w);return{y:Math.max((A+B+C2+D)/4,H(x,z)-.3)+.1,t:d}}, /* amb les quatre rodes a terra, també de costat */
    park(i){const s=this.spot(i),q=this.ground(s.x,s.z,s.t);this.put(s.x,q.y,s.z,q.t);this.lights(0,0);body.position.set(0,0,0);body.rotation.set(0,0,0);wheels.forEach(w=>w.st.rotation.y=0);doors.forEach(d=>d.d.rotation.y=0);g.visible=true}}}
/* goril·la esquena platejada (davant = +z), fet amb les peces de l'ogre: cos continu amb el pelatge pintat als vèrtexs,
   pit i cara de pell, cresta al cap, mandíbula que s'obre, i braços llargs espatlla > colze > puny per caminar amb els artells */
function gorillaMesh(){const THREE=T(),{Part,loft,tube,ball,tone,mix,smooth}=Fig.kit,g=new THREE.Group(),body=new THREE.Group();body.position.y=6.4;g.add(body);
  const FUR='#4b4852',FU2='#3a3841',SIL='#b4b3bd',SKN='#5d5759',SK2='#77706f',TOOTH='#f4ecd6';
  const bone=(P,pos,par)=>{const q=new THREE.Group();q.position.set(...pos);q.add(P.mesh());par.add(q);return q};
  const furC=(x,y,z)=>{let c=mix(FUR,FU2,.5+.5*Math.sin(x*3.1+y*2.3+z*2.7));c=mix(c,SIL,smooth(-.3,-2.6,z)*smooth(.6,2.6,y)*(1-smooth(6.4,8,y))*.85);
    return mix(c,SKN,smooth(2.2,3.5,z)*(1-smooth(2.7,3.7,Math.abs(x)))*smooth(1.2,2.2,y)*(1-smooth(6.6,7.4,y)))};
  const B=Part();
  B.add(loft([[-1.2,2.4,2.1],[-.4,3.5,3],[1.4,4.2,3.5,.2],[3.4,5.4,4.2,.6],[5.4,6.1,4.5,.8],[6.8,5.6,4,.7],[7.8,4,3,1],[8.6,2.2,2,1.3]],{seg:44,sub:5,mod:(a,k)=>1+.022*Math.sin(a*19+k*40)}),furC);
  for(const s of[-1,1])B.add(ball(16,12),SKN,[s*1.6,5.1,4.55],{s:[2,1.45,.9]});B.add(ball(16,12),SK2,[0,2,3.5],{s:[2.5,2.2,1.15]});
  bone(B,[0,0,0],body);
  /* cap: crani amb cresta, placa de cara, cella gruixuda, nas ample i ulls petits i enfonsats */
  const hd=new THREE.Group();hd.position.set(0,8.4,2.6);hd.scale.setScalar(1.22);body.add(hd);const D=Part();
  D.add(ball(24,18),furC,[0,0,0],{s:[2.3,2.4,2.2]});D.add(ball(16,12),FUR,[0,1.9,-.6],{s:[1.2,1.5,1.8]});
  D.add(ball(22,16),SKN,[0,-.1,1.35],{s:[1.95,1.95,1.25]});D.add(ball(18,14),SK2,[0,-.95,2.05],{s:[1.6,1.05,1.1]});
  D.add(tube([[-1.2,.95,2.2,.36],[0,1.0,2.4,.42],[1.2,.95,2.2,.36]],{seg:10}),tone(SKN,-.25));
  D.add(ball(14,10),tone(SKN,-.18),[0,-.4,2.95],{s:[.95,.6,.55]});
  for(const s of[-1,1]){D.add(ball(8,6),'#121016',[s*.36,-.55,3.32],{s:[.26,.18,.14]});
    const e=[s*.85,.42,2.3];D.add(ball(14,10),'#e9dcc4',e,{s:[.42,.38,.3],flat:1});D.add(ball(12,8),'#6a3a16',[e[0],e[1]-.02,e[2]+.24],{s:[.28,.29,.14],flat:1});
    D.add(ball(8,6),'#0d0a08',[e[0],e[1]-.02,e[2]+.33],{s:[.15,.17,.08],flat:1});D.add(ball(6,4),'#ffffff',[e[0]+.08,e[1]+.1,e[2]+.38],{s:.06,flat:1});
    D.add(ball(10,8),SKN,[s*2.15,.15,.35],{s:[.4,.6,.3]})}
  D.add(ball(14,10),'#4a1620',[0,-1.55,1.75],{s:[1.35,.55,1.05]});
  hd.add(D.mesh());
  /* celles, una per banda: baixen i s'inclinen quan s'enfada; i les dents de dalt, que s'ensenyen */
  const brows=[-1,1].map(s=>{const W=Part();W.add(tube([[-s*.8,-.02,.24,.34],[-s*.1,.08,.2,.52],[s*.55,.02,-.02,.44],[s*1.05,-.14,-.55,.24]],{seg:14}),tone(SKN,-.25));return bone(W,[s*.9,1.12,2.3],hd)});
  const Lp=Part();for(let k=0;k<6;k++)Lp.add(ball(10,8),TOOTH,[(k-2.5)*.35,-.03,.86-Math.abs(k-2.5)*.07],{s:[.2,.26,.14]});for(const s of[-1,1])Lp.add(tube([[s*1.05,.12,.7,.22],[s*1.06,-.3,.74,.17],[s*1.05,-.72,.72,.02]],{seg:9}),TOOTH);const teeth=bone(Lp,[0,-1.32,1.9],hd);
  const J=Part();J.add(ball(18,12),SKN,[0,-.45,.95],{s:[1.55,.75,1.35]});J.add(ball(12,8),'#c44a58',[0,-.15,.95],{s:[.9,.2,.8]});
  for(const s of[-1,1])J.add(tube([[s*.65,-.2,1.95,.17],[s*.66,.15,2,.13],[s*.66,.45,1.98,.02]],{seg:7}),TOOTH);
  const jaw=bone(J,[0,-1.25,1.05],hd);
  /* braços llargs i peluts amb punys enormes */
  const arms=[],el=[],fists=[];
  for(const s of[-1,1]){const U=Part();U.add(tube([[-s*.6,1,0,1.6],[0,0,0,2.1],[s*.2,-2.5,0,2],[0,-4.8,0,1.6],[0,-5.8,0,1.3]],{seg:18}),furC);
    const a=bone(U,[s*5.4,6,.9],body);a.rotation.z=s*.18;
    const F=Part();F.add(tube([[0,.6,0,1.4],[0,-.6,0,1.9],[0,-3,0,1.9],[0,-4.6,0,1.45],[0,-5.2,0,1.2]],{seg:18}),furC);
    for(let k=0;k<10;k++){const q=k/10*Math.PI*2,c=Math.cos(q),z=Math.sin(q);F.add(tube([[c*1.6,-1,z*1.6,.55],[c*2.15,-2.6,z*2.15,.32],[c*2.05,-4,z*2.05,.03]],{seg:6,sub:3}),k%2?FUR:FU2)}
    const e=bone(F,[0,-5.6,0],a);
    const H=Part();H.add(ball(18,14),SKN,[0,0,0],{s:[1.75,1.5,1.7]});for(let k=0;k<4;k++)H.add(ball(10,8),SK2,[(k-1.5)*.78,-1.0,1.0],{s:[.46,.42,.48]});
    H.add(tube([[-s*1.3,.3,.4,.55],[-s*1.7,-.3,1.2,.5],[-s*1.1,-.7,1.8,.35]],{seg:8}),tone(SKN,-.06));
    const h=bone(H,[0,-5.6,0],e);arms.push(a);el.push(e);fists.push(h)}
  /* cames curtes i peus amb dits */
  const legs=[-1,1].map(s=>{const L=Part();L.add(tube([[0,.8,0,2.1],[0,-1.5,.2,2.35],[0,-3.8,.3,1.75],[0,-5.4,0,1.3]],{seg:16}),furC);
    L.add(ball(14,10),SKN,[0,-6,.9],{s:[1.55,.62,2.2]});for(let k=0;k<4;k++)L.add(ball(8,6),SK2,[(k-1.5)*.6,-6.15,2.85],{s:[.32,.3,.4]});
    return bone(L,[s*2.6,6.4,-.2],g)});
  g.traverse(m=>m.userData.noRay=1);actor(g);return{g,body,head:hd,jaw,arms,el,fists,legs,brows,teeth}}
/* RAIG de l'OVNI: con de llum amb feixos que giren i anells que pugen, rotllana a terra, i herba i espurnes que s'enlairen. Una sola peça, tot a la gràfica.
   uO: força · uS: fins on ha baixat (0 dalt, 1 terra). S'escala en y a l'alçada que calgui */
const BEAM={uT:{value:0},uO:{value:0},uS:{value:0}};
function beamMesh(){const THREE=T(),P=[],C=[],K=[],I=[],TAU=Math.PI*2,R0=3,R1=7.6,v4=(x,y,z,u,v,m,q)=>{P.push(x,y,z);C.push(u,v);K.push(m,q);return P.length/3-1};
  const S=48;for(let i=0;i<=S;i++)for(const v of[0,.5,1]){const an=i/S*TAU,r=R0+(R1-R0)*v;v4(Math.cos(an)*r,-v,Math.sin(an)*r,i/S,v,0,0)}for(let i=0;i<S;i++)for(let j=0;j<2;j++){const k=i*3+j;I.push(k,k+1,k+3,k+1,k+4,k+3)}
  const D=9,o=v4(0,-1,0,0,0,1,0);for(let i=0;i<=S;i++)v4(Math.cos(i/S*TAU)*D,-1,Math.sin(i/S*TAU)*D,i/S,1,1,0);for(let i=0;i<S;i++)I.push(o,o+i+2,o+i+1);
  for(let k=0;k<54;k++){const q=(k*.618)%1,an=k*2.4,m=k%3?2:3;const n=P.length/3;for(const[u,v]of[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]])v4(Math.cos(an)*(.45+.5*((k*.37)%1)),0,Math.sin(an)*(.45+.5*((k*.37)%1)),u,v,m,q);I.push(n,n+1,n+2,n,n+2,n+3)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('aC',new THREE.Float32BufferAttribute(C,2));g.setAttribute('aK',new THREE.Float32BufferAttribute(K,2));g.setIndex(I);
  const mt=new THREE.ShaderMaterial({uniforms:BEAM,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
    vertexShader:`uniform float uT;attribute vec2 aC,aK;varying vec2 vU;varying vec4 vK;
void main(){float m=aK.x,q=aK.y,f=1.,l=0.;vec4 b;
if(m<1.5){b=modelMatrix*vec4(position,1.);vec2 n=normalize(position.xz+vec2(1e-4)),c=normalize(cameraPosition.xz-b.xz);f=abs(dot(n,c));}
else{l=fract(uT*(.55+.35*fract(q*5.3))+q);float a=uT*1.6+l*3.,r=mix(${R1.toFixed(1)},${R0.toFixed(1)},l);vec2 p=mat2(cos(a),-sin(a),sin(a),cos(a))*position.xz*r;b=modelMatrix*vec4(p.x,l-1.,p.y,1.);
float w=m<2.5?.42*(1.-.5*l):.34,h=m<2.5?w:1.25,t=m<2.5?0.:uT*5.*(q-.5)+q*20.;vec2 c=mat2(cos(t),-sin(t),sin(t),cos(t))*vec2(aC.x*w,aC.y*h);
b.xyz+=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])*c.x+vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1])*c.y;}
vU=aC;vK=vec4(m,q,l,f);gl_Position=projectionMatrix*viewMatrix*b;}`,
    fragmentShader:`uniform float uT,uO,uS;varying vec2 vU;varying vec4 vK;
void main(){float m=vK.x,l=vK.z,a=0.,k=.7;vec3 c=vec3(.35,1.,.9);
if(m<.5){float v=vU.y,e=pow(1.-vK.w,1.7),st=.5+.5*sin(vU.x*50.265+uT*3.+v*2.5),fr=fract(v*2.6+uT*1.5),rg=smoothstep(.72,.95,fr)*(1.-smoothstep(.96,1.,fr));
a=(.13+.5*e+.13*st*st+.34*rg)*(1.-.35*v)*(1.-smoothstep(uS-.06,uS,v));c=mix(c,vec3(.93,1.,.98),clamp(rg*.8+e*.35+(1.-v)*.3,0.,1.));k=.62;}
else if(m<1.5){float r=vU.y,fr=fract(r*2.-uT*1.3);a=(.5*smoothstep(1.,.55,r)+.45*smoothstep(.75,.95,fr)*(1.-smoothstep(.95,1.,fr))*(1.-r))*smoothstep(.9,1.,uS);k=.6;}
else{a=smoothstep(0.,.12,l)*smoothstep(1.,.8,l)*step(1.-l,uS);if(m<2.5){a*=smoothstep(.5,.1,length(vU));c=vec3(.9,1.,.75);k=.8;}else{a*=step(abs(vU.x),.5-abs(vU.y)*.9);c=mix(vec3(.3,.62,.13),vec3(.55,.8,.25),fract(vK.y*7.));k=1.;}}
a*=uO;if(a<.004)discard;gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
gl_FragColor=vec4(gl_FragColor.rgb*a,a*k);}`});
  const o2=new THREE.Mesh(g,mt);o2.renderOrder=3;return o2}
/* OVNI (amunt = +y): el casc gira (spin); la cabina i l'extraterrestre no (top, mira cap a +z) */
function ufoMesh(){const THREE=T(),{Part,loft,tube,ball,ring,mix,smooth}=Fig.kit,g=new THREE.Group(),spin=new THREE.Group(),top=new THREE.Group(),TAU=Math.PI*2,PI=Math.PI;g.add(spin,top);
  const fr=x=>x-Math.floor(x),metal=(o)=>new THREE.MeshStandardMaterial({vertexColors:true,envMap:shine(),metalness:.6,roughness:.24,envMapIntensity:1.15,...o});
  /* casc: planxes amb juntes, franja rosa, i panxa amb aletes de turbina */
  const P=Part();P.add(loft([[-2,2.9,2.9],[-1.75,4.7,4.7],[-1.1,7.6,7.6],[-.4,9.6,9.6],[.1,10.15,10.15],[.5,9.6,9.6],[1,7.6,7.6],[1.55,5.6,5.6],[1.85,4.7,4.7]],{seg:128,sub:4}),
    (x,y,z)=>{const an=Math.atan2(z,x)/TAU+1;if(y>-.02&&y<.26)return '#ff4f7d';if(y>.26){const j=Math.abs(fr(an*16)-.5)>.478||Math.abs(y-1.05)<.035;return j?'#5d6877':mix('#cfd8e2','#ffffff',smooth(.4,1.8,y)*.6+(Math.floor(an*16)%2)*.25)}return mix('#56617a','#aab6c8',smooth(-1.9,-.1,y)*(.55+.45*Math.sin(an*TAU*20)))});
  P.add(ring(4.75,.3,56),'#e9eef4',[0,1.85,0],{r:[PI/2,0,0]});P.add(ring(9.95,.16,72),'#ffb3c8',[0,.32,0],{r:[PI/2,0,0]});
  for(let i=0;i<32;i++){const a=(i+.5)/32*TAU;P.add(ball(6,5),'#8c98a8',[Math.cos(a)*6.7,1.27,Math.sin(a)*6.7],{s:[.13,.09,.13]})}
  for(let i=0;i<3;i++){const a=i/3*TAU;P.add(ball(18,12),'#c3ccd8',[Math.cos(a)*6.1,-1.45,Math.sin(a)*6.1],{s:[1.25,.8,1.25]});P.add(ball(10,8),'#ff4f7d',[Math.cos(a)*6.1,-2.05,Math.sin(a)*6.1],{s:[.5,.3,.5]})}
  const hull=P.mesh();hull.material=metal({emissive:0x8fa3c4,emissiveIntensity:.13});spin.add(hull);
  /* llums de la vora, en dos jocs que s'alternen */
  const lights=[0,1].map(q=>{const L=Part();for(let i=q;i<20;i+=2){const a=i/20*TAU;L.add(ball(12,8),'#ffffff',[Math.cos(a)*8.75,.78,Math.sin(a)*8.75],{s:[.5,.36,.5]})}const m=L.mesh();m.material=new THREE.MeshBasicMaterial({color:0xffd166});m.castShadow=m.receiveShadow=false;spin.add(m);return m});
  const G=Part();for(const[r,t]of[[3.1,.42],[1.7,.3]])G.add(ring(r,t,44),'#ffffff',[0,-1.95,0],{r:[PI/2,0,0]});G.add(ball(18,10),'#ffffff',[0,-1.8,0],{s:[1.1,.5,1.1]});const glow=G.mesh();glow.material=new THREE.MeshBasicMaterial({color:0x8ffff0});glow.castShadow=glow.receiveShadow=false;spin.add(glow);
  /* cabina: seient, quadre de comandaments i costelles de la cúpula */
  const Q=Part();Q.add(new THREE.CylinderGeometry(4.5,4.5,.2,40),'#39435a',[0,1.85,0]);Q.add(loft([[1.9,1.5,1.2,-1.1],[3,1.7,.55,-1.7],[4.4,1.45,.4,-1.95],[4.9,.7,.25,-1.95]],{seg:20,sub:4}),'#7b4fd0');
  Q.add(loft([[1.9,2.1,.55,2.5],[2.6,2.3,.6,2.6],[2.85,2.1,.5,2.55]],{seg:24,sub:3}),'#5d6877');for(let i=0;i<7;i++)Q.add(ball(8,6),['#ff5a5f','#ffd166','#5fe08a','#5fb8f5'][i%4],[(i-3)*.52,2.9,2.7],{s:[.17,.12,.17],flat:1});
  Q.add(tube([[0,6.55,0,.1],[0,7.4,0,.07]],{seg:8}),'#c7cfda');Q.add(ball(12,10),'#ff4f7d',[0,7.55,0],{s:.32});top.add(Q.mesh());
  /* extraterrestre: vestit platejat, cap gros, ulls enormes i somriure */
  const alien=new THREE.Group();alien.position.set(0,1.9,.1);top.add(alien);const B=Part();B.add(loft([[0,1.05,.85],[.6,1.1,.9],[1.2,.8,.68],[1.5,.42,.42]],{seg:22,sub:4}),(x,y)=>y>.25&&y<.45?'#ff4f7d':'#dfe6ee');B.add(ball(10,8),'#ffd166',[0,.85,.82],{s:[.24,.24,.1]});alien.add(B.mesh());
  const head=new THREE.Group();head.position.set(0,1.45,0);alien.add(head);const A=Part(),GR='#7ee069',GD='#4fae45';A.add(loft([[0,.55,.55,.05],[.35,1.15,1.05,.1],[1.05,1.72,1.5,.05],[1.8,1.6,1.42,-.05],[2.4,.95,.9,-.1],[2.6,.2,.2,-.1]],{seg:30,sub:5}),(x,y,z)=>mix(GR,'#b4f59a',smooth(.4,1.5,z)*.5));
  for(const q of[-1,1]){A.add(ball(20,16),'#0d1220',[q*.72,1.22,1.12],{s:[.56,.72,.42],r:[0,q*.35,q*-.28],flat:1});A.add(ball(10,8),'#ffffff',[q*.62,1.55,1.5],{s:.17,flat:1});A.add(ball(8,6),'#7fd7ff',[q*.86,.95,1.46],{s:[.16,.1,.07],flat:1});A.add(tube([[q*.6,2.2,-.1,.12],[q*.85,2.75,-.1,.08],[q*1.15,3.1,0,.06]],{seg:8}),GD);A.add(ball(12,10),'#ffd166',[q*1.17,3.18,0],{s:.24});A.add(ball(8,6),GD,[q*1.65,1.05,0],{s:[.2,.34,.3]});A.add(ball(8,6),'#ff9db0',[q*1.12,.62,1.02],{s:[.24,.13,.1],flat:1})}
  A.add(tube([[-.42,.5,1.12,.05],[-.2,.36,1.22,.08],[.2,.36,1.22,.08],[.42,.5,1.12,.05]],{seg:8}),'#2c5a28');head.add(A.mesh());
  const arms=[-1,1].map(q=>{const L=Part();L.add(tube([[0,0,0,.3],[q*.35,-.55,.3,.24],[q*.3,-.95,.75,.2]],{seg:12}),'#dfe6ee');L.add(ball(10,8),GR,[q*.3,-1,.9],{s:.27});for(const k of[-1,0,1])L.add(tube([[q*.3+k*.12,-1,1,.1],[q*.3+k*.24,-1,1.32,.11]],{seg:6}),GR);const h=new THREE.Group();h.position.set(q*.82,1.12,.1);h.add(L.mesh());alien.add(h);return h});
  const dome=new THREE.Mesh(new THREE.SphereGeometry(4.6,40,20,0,TAU,0,PI/2),new THREE.MeshStandardMaterial({color:0xbff6ff,envMap:shine(),envMapIntensity:1.1,transparent:true,opacity:.24,roughness:.05,metalness:.1,depthWrite:false}));dome.scale.y=1.04;dome.position.y=1.85;dome.castShadow=false;dome.renderOrder=2;top.add(dome);
  const beam=beamMesh();beam.position.y=-1.9;beam.visible=true;g.add(beam);g.traverse(m=>{m.userData.noRay=1;if(m.isMesh&&m!==hull){m.castShadow=false;m.receiveShadow=false}});hull.receiveShadow=false; /* l'ombra la fa el casc sol */actor(g);return{g,spin,top,beam,lights,alien,head,arms}}
function trampMesh(){const THREE=T(),g=new THREE.Group(),{Part,tube,ring,ball}=Fig.kit,P=Part(),TAU=Math.PI*2;
  /* trampolí de fira: coixí de gallons blaus i grocs, molles, sis potes en V amb peus de goma i una estrella a la tela */
  const pad=new THREE.TorusGeometry(5.55,.62,10,48);{const n=pad.attributes.position;for(let k=0;k<n.count;k++)n.setZ(k,n.getZ(k)*.72)}pad.computeVertexNormals();
  P.add(pad,(x,y)=>Math.floor((Math.atan2(y,x)/TAU+1)*12+.001)%2?'#2f7fe0':'#ffc93c',[0,2.6,0],{r:[Math.PI/2,0,0]});P.add(ring(5.6,.17,40),'#aab3bf',[0,2.05,0],{r:[Math.PI/2,0,0]});
  for(let i=0;i<24;i++){const a=i/24*TAU,c=Math.cos(a),q=Math.sin(a);P.add(tube([[c*4.55,2.6,q*4.55,.07],[c*5.1,2.6,q*5.1,.07]],{seg:4,sub:1}),'#dfe6ee')}
  for(let i=0;i<6;i++){const a=i/6*TAU;for(const d of[-.17,.17]){const b=a+d;P.add(tube([[Math.cos(a+d*.3)*5.6,2.1,Math.sin(a+d*.3)*5.6,.17],[Math.cos(b)*6,0.05,Math.sin(b)*6,.17]],{seg:6,sub:2}),'#aab3bf');P.add(ball(8,6),'#e8484f',[Math.cos(b)*6,.1,Math.sin(b)*6],{s:[.32,.2,.32]})}}
  g.add(P.mesh());
  const Q=Part(),st=new THREE.Shape();for(let k=0;k<10;k++){const a=k/10*TAU+TAU/4,r=k%2?.95:2.2;st[k?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}
  Q.add(new THREE.CylinderGeometry(4.6,4.6,.12,40),'#26324a');Q.add(new THREE.RingGeometry(3.3,3.65,40),'#5fd0ff',[0,.075,0],{r:[-Math.PI/2,0,0],flat:1});Q.add(new THREE.ShapeGeometry(st),'#ffc93c',[0,.08,0],{r:[-Math.PI/2,0,0],flat:1});
  const mat=Q.mesh();mat.position.y=2.6;g.add(mat);return{g,mat}}
const styleOf=g=>Math.max(0,Math.min(3,ZS.filter(z=>z<=g).length-2));
function gateMesh(k){
  const THREE=T(),g=GATE_IDX[k],A=PATH[g-1],B=PATH[g],st=GATE_STYLE[styleOf(g)];
  const grp=new THREE.Group();
  const mx=(A.x+B.x)/2,mz=(A.z+B.z)/2,my=Math.max(A.y,B.y);
  grp.position.set(mx,my-1,mz);grp.rotation.y=Math.atan2(B.x-A.x,B.z-A.z);
  for(const s of[-1,1]){const p=new THREE.Mesh(new THREE.BoxGeometry(1.6,12,1.6),M(st.post));p.position.set(s*6.2,6,0);p.castShadow=true;grp.add(p);
    const cap=new THREE.Mesh(new THREE.ConeGeometry(1.4,2,4),M(st.door));cap.position.set(s*6.2,13,0);grp.add(cap)}
  const top=new THREE.Mesh(new THREE.BoxGeometry(14.6,1.6,1.8),M(st.post));top.position.y=12;top.castShadow=true;grp.add(top);
  const door=new THREE.Group();
  for(let i=0;i<5;i++){const pl=new THREE.Mesh(new THREE.BoxGeometry(2.2,10.6,.7),M(st.door));pl.position.set(-4.4+i*2.2,5.4,0);pl.castShadow=true;door.add(pl)}
  const bar=new THREE.Mesh(new THREE.BoxGeometry(11,.8,.9),M(st.post));bar.position.set(0,7,0);door.add(bar);
  grp.add(door);grp.userData.door=door;
  /* cartell amb el número que cal treure */
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(6,3.2),new THREE.MeshBasicMaterial({map:tileTex('5+','#ffd166'),side:THREE.DoubleSide}));
  sign.position.set(0,14.6,0);grp.add(sign);grp.userData.sign=sign;
  /* escales del desnivell */
  const lo=Math.min(A.y,B.y),hi=Math.max(A.y,B.y),steps=6;
  for(let i=0;i<steps;i++){const t=(i+.5)/steps,x=A.x+(B.x-A.x)*t,z=A.z+(B.z-A.z)*t;const s=new THREE.Mesh(new THREE.BoxGeometry(6,1,3),M(0xd9c49a));s.position.set(x,lo+(hi-lo)*t-.8,z);s.rotation.y=grp.rotation.y;s.receiveShadow=true;root.add(s)}
  return grp;
}
function specialMesh(type,i){
  /* el decorat va al costat del camí (perpendicular), mai a sobre de cap casella */
  const THREE=T(),P=PATH[i],Q=PATH[Math.min(PATH.length-1,i+1)],O=PATH[Math.max(0,i-1)],out=new THREE.Vector2(-(Q.z-O.z),Q.x-O.x).normalize();if(out.x*(P.x-VC.x)+out.y*(P.z-VC.z)<0)out.multiplyScalar(-1);const sx=P.x+out.x*11,sz=P.z+out.y*11,g=new THREE.Group();
  if(type==='L'){ /* res: l'arbre gegant i la liana són al forat (pitMesh) */
  }else if(type==='T'){ /* niu d'àliga amb dos ous i una ploma */
    const{Part,tube,ball,ring,tone,mix,smooth}=Fig.kit,N=Part();let sd=i*97+13;const rn=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
    /* branques entrellaçades en tres pisos, cada cop més amples, i molsa a dins */
    N.add(ring(2.3,1,22),'#6b4428',[0,.85,0],{r:[Math.PI/2,0,0]});N.add(ball(16,8),'#a8894e',[0,.75,0],{s:[2.3,.5,2.3]});
    for(let k=0;k<46;k++){const a=rn()*6.283,l=.5+rn()*.45,y=.3+(k%3)*.62+rn()*.25,r=2.75+(k%3)*.32,p=u=>[Math.cos(a+u)*(r+(rn()-.5)*.45),y+(rn()-.5)*.55,Math.sin(a+u)*(r+(rn()-.5)*.45)];N.add(tube([[...p(-l),.07],[...p(0),.14],[...p(l),.06]],{seg:5,sub:2}),tone(['#8a5a35','#a5713f','#6b4428','#c08a50'][k%4],.05*rn()))}
    for(const[x,z,r]of[[-.75,.35,.25],[.8,.2,-.3],[0,-.8,.1]]){N.add(ball(16,12),(u,v,w)=>mix('#fffaf0','#ead9b8',smooth(.1,1,-v)),[x,1.75,z],{s:[.78,1.02,.78],r:[r,0,r]})}
    /* una ploma clavada a la vora */
    N.add(tube([[2.5,1.4,1,.05],[3.1,3.2,1.3,.42],[3.5,5,1.5,.02]],{seg:8,flat:.16}),(u,v)=>v>3.9?'#fffdf6':'#5a3a22');
    g.add(N.mesh());g.scale.setScalar(1.15);
    g.position.set(sx,H(sx,sz),sz);
  }else if(type==='Z'&&!LIMO){LIMO=limoMesh();LIMO.at=i;LIMO.park(i);{const s=LIMO.spot(i);for(const k of[-9,2,13])SLIDE.push({x:s.x+s.t.x*k,z:s.z+s.t.z*k})} /* cap fanal ni test a sobre del cotxe */return LIMO.g /* limusina aparcada: la mateixa que surt a la cinemàtica */
  }
  return g;
}
/* POP DE LA SORTIDA: viu en una bassa darrere la primera casella i aguanta cada jugador en un tentacle, ben separats, fins que li toca.
   Caça els jugadors quan cauen de l'avió (startCine) i els llança a la casella o els recull (popSalt). Els altres dos tentacles ballen al darrere.
   Cada tentacle és una corba (d'on surt fins a E, on s'enrosca): es calculen 24 punts i la malla la doblega la targeta gràfica */
let POP=null;
const popLloc=p=>Math.max(0,players.findIndex(q=>q.g===p.g))%6;
/* cap on va cada tentacle (graus; 0 = cap a la càmera), segons quants són: primer els dels jugadors, en ventall i tan separats com es pot, i després els que queden lliures */
const POPA=[,[0,38,-38,72,-72,100],[-21,21,-56,56,-88,88],[-33,0,33,-66,66,-98],[-44,-15,15,44,-78,78],[-52,-26,0,26,52,84],[-57,-34,-11.4,11.4,34,57]],PZ=1.27,PR=32,PC=1.7;/* mida del pop, a quina distància té els jugadors i alçada del tentacle enroscat a terra */
/* cos i tentacles, també per al minijoc «El pop enfadat» */
const PSK='#ff7657',PDP='#d9433f';
function popCos(B){
  const THREE=T(),{Part,loft,ball,mix,smooth}=Fig.kit,SK=PSK,DP=PDP,LT='#ffc9a3',mt=(c,r)=>new THREE.MeshStandardMaterial({color:c,roughness:r||.6}),mesh=(P,to)=>{const m=P.mesh();to.add(m);return m};
  {const P=Part(),dots=[[-8,25,3,2.2],[-11.5,19,1,1.9],[8.6,25,1.4,2],[-1,27,5,2],[-4.4,28.6,2.4,1.3],[11.6,17.5,0,2.2],[0,27,-12,3.6],[-8,22,-11,3],[8,20,-11,2.8]];
    P.add(loft([[-1,11,10.6],[2,9.6,9.2],[6,8.5,8,.3],[10,8.7,8.1,.3],[14,10.6,9.8,-.7],[19,12.2,11.4,-2],[24,11.6,10.8,-3.4],[28,8.8,8.3,-4.6],[30.6,4.8,4.6,-5.2],[31.6,.3,.3,-5.4]],{seg:44,sub:5,mod:(a,k)=>1+.035*(1-smooth(.08,.3,k))*Math.sin(a*8)}),(x,y,z)=>{let c=mix(SK,DP,smooth(20,32,y)*.28);c=mix(c,LT,smooth(4,8,z)*(1-smooth(13,18,y))*(1-smooth(3,9,Math.abs(x)))*.6);for(const[a,b,d,r]of dots)c=mix(c,DP,(1-smooth(r*.7,r,Math.hypot(x-a,y-b,z-d)))*.8);return c});
    for(const m of[-1,1]){P.add(ball(26,18),SK,[m*5.2,19.3,6.6],{s:[4.5,4.7,3.9]});P.add(ball(16,12),'#ff9aa0',[m*7.4,13.5,6.1],{s:[1.9,1.3,1],r:[0,m*.7,0]})}
    mesh(P,B)}
  /* ulls grossos, parpelles i boca de riure */
  const wh=mt(0xfffaf0,.3),dk=mt(0x2b2036,.3),lidM=mt(0xee6248),sp=(r,m,to,x,y,z,s)=>{const q=new THREE.Mesh(new THREE.SphereGeometry(r,24,16),m);q.position.set(x,y,z);if(s)q.scale.set(...s);to.add(q);return q},gl=new THREE.MeshBasicMaterial({color:0xffffff});
  const eyes=[-1,1].map(m=>{const e=new THREE.Group(),lk=new THREE.Group();e.position.set(m*5.2,19.5,7.6);B.add(e);e.add(lk);sp(3.75,wh,lk,0,0,0);sp(2.1,dk,lk,0,0,2.35,[1,1.12,.8]);sp(.72,gl,lk,-.75,.95,3.75,[1,1,.5]);sp(.36,gl,lk,.7,-.7,3.85,[1,1,.5]);
    const lid=new THREE.Mesh(new THREE.SphereGeometry(4.4,24,12,0,Math.PI*2,0,Math.PI/2),lidM);e.add(lid);return{e,lk,lid}});
  const mouth=new THREE.Group();mouth.position.set(0,13.9,8.7);mouth.rotation.x=.05;B.add(mouth);{const q=new THREE.Mesh(new THREE.SphereGeometry(1,24,12,0,Math.PI*2,Math.PI/2,Math.PI/2),dk);q.scale.set(3.3,2.9,1.3);mouth.add(q);const c=new THREE.Mesh(new THREE.CircleGeometry(1,24),dk);c.rotation.x=-Math.PI/2;c.scale.set(3.3,1.3,1);mouth.add(c);sp(1,mt(0xff8f98),mouth,0,-1.9,.45,[1.7,.8,.8])}
  return{eyes,mouth}}
function popBracos(nb){const THREE=T(),SK=PSK,DP=PDP;
  const NB=24,HB=2.2,SG=16,RR=2,pos=[],nor=[],col=[],si=[],sw=[],ix=[],cA=new THREE.Color(SK),cB=new THREE.Color(DP),cL=new THREE.Color('#ffd9b8'),cc=new THREE.Color(),rad=u=>u<.5?1.75+2.5*(1-u*2)**1.25:Math.max(.15,(1.75-.95*(u-.5)*2)*Math.min(1,(1-u)*9+.15));
  for(let i=0;i<nb;i++){const vtx=(x,yy,z,nx,ny,nz,c)=>{const f=Math.max(0,Math.min(NB-1,yy/HB)),j=Math.min(NB-2,Math.floor(f)),w=f-j;pos.push(x,yy,z);nor.push(nx,ny,nz);col.push(c.r,c.g,c.b);si.push(i*NB+j,i*NB+j+1,0,0);sw.push(1-w,w,0,0)},R0=(NB-1)*RR;
    const b0=pos.length/3;for(let r=0;r<=R0;r++)for(let k=0;k<SG;k++){const u=r/R0,a=k/SG*Math.PI*2,c=Math.cos(a),s=Math.sin(a),q=rad(u);cc.copy(cA).lerp(cB,.75*Math.max(0,s-.35)*(Math.sin(r*1.35+i)>.2?1:.25));if(s<-.3)cc.lerp(cL,.85);vtx(c*q,u*(NB-1)*HB,s*q*.92,c,0,s,cc)}
    for(let r=0;r<R0;r++)for(let k=0;k<SG;k++){const a=b0+r*SG+k,b=b0+r*SG+(k+1)%SG,c=a+SG,d=b+SG;ix.push(a,c,b,b,c,d)}
    /* ventoses, de dues en dues */
    for(let n=1;n<21;n++)for(const m of[-1,1]){const u=(n+.5)/22,q=rad(u),y=u*(NB-1)*HB+m*.3,r=q*.36,x=m*q*.46,z=-q*.84,b=pos.length/3;cc.set('#fff0dc');for(const[e,h]of[[1,0],[.86,.3],[.45,.12]])for(let k=0;k<8;k++){const a=k/8*Math.PI*2,c=Math.cos(a),s=Math.sin(a);if(h===.12)cc.set('#f2a58c');vtx(x+c*r*e,y+s*r*e,z-h*q*.55,c*.4*(h===.12?-1:1),s*.4*(h===.12?-1:1),-.9,cc)}
      for(let t=0;t<2;t++)for(let k=0;k<8;k++){const a=b+t*8+k,c=b+t*8+(k+1)%8;ix.push(a,a+8,c,c,a+8,c+8)}for(let k=1;k<7;k++)ix.push(b+16,b+16+k+1,b+16+k)}}
  const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));G.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));G.setAttribute('color',new THREE.Float32BufferAttribute(col,3));G.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));G.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sw,4));G.setIndex(ix);
  const bones=[],inv=[];for(let i=0;i<nb;i++)for(let j=0;j<NB;j++){const b=new THREE.Bone();b.matrixAutoUpdate=b.matrixWorldAutoUpdate=false;bones.push(b);inv.push(new THREE.Matrix4().makeTranslation(0,-j*HB,0))}
  return{G,NB,HB,bones,inv}}
function pop(){
  const THREE=T(),{Part,loft,tube,ball,mix,smooth}=Fig.kit,g=new THREE.Group(),V3=(x,y,z)=>new THREE.Vector3(x,y,z),{O,y:Y0,at}=COVE;
  const mesh=(P,to)=>{const m=P.mesh();to.add(m);return m};
  /* aigua i anelles al voltant del cos */
  const wt=new THREE.Mesh(new THREE.CircleGeometry(19.8,48),new THREE.MeshStandardMaterial({color:0x45cfe0,roughness:.12,transparent:true,opacity:.86}));wt.rotation.x=-Math.PI/2;wt.position.set(O.x,Y0-.75,O.z);wt.receiveShadow=true;g.add(wt);
  for(let k=0;k<2;k++){const m=new THREE.Mesh(new THREE.RingGeometry(14.6,15.2,48),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.4,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(O.x,Y0-.6+k*.03,O.z);m.scale.setScalar(.8);m.userData.ripple=k*.5;g.add(m)}
  /* pedres i estrelles de mar a la vora */
  {const P=Part();[[-152,2.6],[-128,3.6],[-104,2.2],[104,2.4],[127,3.4],[150,2.8],[176,3.9]].forEach(([a,r],i)=>{const q=a*Math.PI/180,p=at(-43+21*Math.cos(q),14+21*Math.sin(q));r*=1.35;P.add(lumpGeo(i%3,1),['#d8c7a2','#c9b48b','#e2d3b0'][i%3],[p.x,Y0+.3,p.z],{s:[r,r*.8,r],r:[0,i*1.7,0]})});
    [[2,34,'#ff9f45'],[-20,-10,'#ff6f91'],[6,22,'#ffd166']].forEach(([d,w,c],i)=>{const p=at(d,w);for(let k=0;k<5;k++){const a=k*1.2566+i;P.add(tube([[p.x,H(p.x,p.z)+.35,p.z,.62],[p.x+Math.cos(a)*1.1,H(p.x,p.z)+.35,p.z+Math.sin(a)*1.1,.42],[p.x+Math.cos(a)*1.9,H(p.x,p.z)+.25,p.z+Math.sin(a)*1.9,.1]],{seg:7,sub:2}),c)}});mesh(P,g).castShadow=false}
  /* cos */
  const B=new THREE.Group();B.position.set(O.x,Y0-1.8,O.z);const RY=Math.atan2(COVE.o.x,COVE.o.z);B.rotation.y=RY;g.add(B);
  const{eyes,mouth}=popCos(B),{G,NB,bones,inv}=popBracos(8);
  /* ---- tentacles: una sola malla de 8 braços rectes que segueixen els ossos ---- */
  const tm=new THREE.SkinnedMesh(G,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.55,side:THREE.DoubleSide}));tm.bind(new THREE.Skeleton(bones,inv),new THREE.Matrix4());tm.frustumCulled=false;tm.castShadow=tm.receiveShadow=true;G.boundingSphere=tm.boundingSphere=new THREE.Sphere(V3(O.x+COVE.o.x*14,Y0+17,O.z+COVE.o.z*14),52);tm.userData.zona=G.boundingSphere;g.add(tm);
  let first=true;
  const up=V3(0,1,0),a=V3(),sd=V3(),e1=V3(),Q=V3(),p1=V3(),p2=V3(),tn=V3(),nn=V3(),xx=V3(),pt=Array.from({length:NB},()=>V3()),nv=Array.from({length:NB},()=>V3()),NC=12,m4=new THREE.Matrix4();
  /* E: on és la mà del tentacle · G: la segueix amb retard (molla) i fa que el braç es doblegui amb el moviment · open: mà oberta, a punt d'agafar */
  const arms=Array.from({length:8},(_,i)=>({u:V3(),S:V3(),B:V3(),E:V3(),G:V3(),V:V3(),k:i<6?1:0,busy:0,open:0,op:0,w:V3()})),llocs=n=>{const L=POPA[Math.max(1,Math.min(6,n))].concat(-122,122);first=true;arms.forEach((A,i)=>{const r=L[i]*Math.PI/180,q=at(-43+Math.cos(r),14+Math.sin(r)),R=i<6?PR:25;A.u.set(q.x-O.x,0,q.z-O.z);A.S.set(O.x+A.u.x*R,Y0+(i<6?PC+1.6:29),O.z+A.u.z*R);A.B.set(O.x+A.u.x*10.5,Y0+1.2,O.z+A.u.z*10.5);A.E.copy(A.S);A.G.copy(A.S);A.V.set(0,0,0)})},lg=V3();
  /* k: 1 = enroscat pla (seient), 0 = punta enlaire que es belluga */
  const bend=(A,i,t)=>{const E=A.E,L=Math.max(4,Math.hypot(E.x-A.B.x,E.z-A.B.z)),hi=Math.max(0,E.y-Y0-1),ta=(1-A.k)*1.45,ct=Math.cos(ta),st=Math.sin(ta),op=A.op,R=(i>5?4.6:4.7)*(.7+.3*A.k)*(1+.22*op);a.set(E.x-A.B.x,0,E.z-A.B.z).normalize();sd.set(-a.z,0,a.x);e1.copy(sd).multiplyScalar(ct).addScaledVector(up,-st);
    lg.copy(A.G).sub(E);const ll=lg.length();if(ll>13)lg.multiplyScalar(13/ll);
    /* panxa del braç: s'arqueja enfora com una S i es queda enrere quan la mà es mou */
    const arc=4.6+hi*.1,out=Math.min(1,hi/20),yB=A.B.y-(1-POP.up)*14;Q.copy(E).addScaledVector(e1,R);p1.copy(A.B).addScaledVector(A.u,L*.34+out*9).addScaledVector(up,arc+hi*.12).addScaledVector(lg,.35);p2.copy(Q).addScaledVector(a,-L*.36-out*5).addScaledVector(up,arc*.45-hi*.34*A.k).addScaledVector(lg,.75);
    for(let j=0;j<NC;j++){const f=j/NC,q=1-f;pt[j].set(0,0,0).addScaledVector(A.B,q*q*q);pt[j].y+=(yB-A.B.y)*q*q*q;pt[j].addScaledVector(p1,3*q*q*f).addScaledVector(p2,3*q*f*f).addScaledVector(Q,f*f*f).addScaledVector(sd,Math.sin(t*3.4-j*.62+i*1.7)*(.35+out*1.5)*4*f*q);nv[j].copy(up)}
    /* la mà: enroscada fa de seient; oberta, la punta s'aixeca com una cullera. S'inclina cap on va */
    const ix=-lg.x*.05,iz=-lg.z*.05;
    for(let j=NC;j<NB;j++){const f=(j-NC)/(NB-1-NC),th=f*Math.PI*2*(1.5-.62*op),r=R*(1-(.74-.42*op)*f),c=Math.cos(th),s=Math.sin(th);pt[j].copy(E).addScaledVector(e1,r*c).addScaledVector(a,r*s);pt[j].y+=(.5*f+op*f*f*7)*A.k-((pt[j].x-E.x)*ix+(pt[j].z-E.z)*iz)*A.k;nv[j].copy(E).sub(pt[j]).normalize().multiplyScalar(st).addScaledVector(up,ct)}
    for(let j=0;j<NB;j++){tn.copy(pt[Math.min(NB-1,j+1)]).sub(pt[Math.max(0,j-1)]).normalize();nn.copy(nv[j]).addScaledVector(tn,-nv[j].dot(tn));if(nn.lengthSq()<1e-3)nn.copy(a).negate().addScaledVector(tn,a.dot(tn));nn.normalize();xx.crossVectors(tn,nn);bones[i*NB+j].matrixWorld.makeBasis(xx,tn,nn).setPosition(pt[j])}};
  g.userData.noRay=g.userData.noLod=1;g.traverse(m=>{if(m.isMesh){m.userData.noRay=1;if(m!==tm&&B.getObjectById(m.id))m._om={m:new THREE.Matrix4(),v:0,k:2,n:0,p:0,r:0,b:3,on:false}}});eyes.forEach(e=>e.e.traverse(m=>m.castShadow=false));
  const v=V3();let sq=0,sv=0,lx=0,lz=0,oh=0,eh=0;
  /* up: 0 sota l'aigua, 1 fora · eg: què mira · eh: riu · oh: boca rodona, esperant · hit(f): cop que fa de molla al cos (+ s'aixafa, − s'estira) */
  POP={g,arms,llocs:n=>llocs(n),eg:null,eh:0,oh:0,up:1,hit(f){sv-=f},
    /* esquitxos a la vora del cos */
    xof(n,sp){for(let i=0;i<n;i++){const q=i/n*Math.PI*2;Board3D.burst(O.x+Math.cos(q)*14,Y0,O.z+Math.sin(q)*14,{n:5,cols:[0xffffff,0x9fe8f2],speed:sp,up:1,g:34,size:.85,life:.8})}Board3D._wave(O.x,Y0-.4,O.z,0xffffff,24,700)},
    tick(dt,t){const near=(Board3D._w||'main')==='main'&&C.position.distanceTo(B.position)<300;tm.castShadow=near;if(!near&&!first)return;first=false; /* de lluny es queda quiet */
      const s1=1-Math.exp(-dt*8),bt=t*5.2,Up=POP.up;v.set(COVE.o.x,0,COVE.o.z);
      arms.forEach((A,i)=>{if(i>5){const m=i===6?-1:1,q=Math.sin(bt*2+(i-6)*Math.PI);A.E.copy(A.S).addScaledVector(up,q*2.2+Math.sin(bt)*m*1.8+eh*7-(1-Up)*52).addScaledVector(v,5+q*1.2)}
        else if(!A.busy){const ple=players.some(p=>p.g&&!p.pos&&!p.inV&&p!==active&&popLloc(p)===i);A.k+=((ple?1:0)-A.k)*s1;A.w.copy(A.S);if(ple)A.w.y-=1.6;else{A.w.y+=2.2+Math.sin(t*1.7+i*1.3)*1.2-(1-Up)*22;A.w.x+=-A.u.z*Math.sin(t*1.2+i*2)*2.2-A.u.x*(1-Up)*18;A.w.z+=A.u.x*Math.sin(t*1.2+i*2)*2.2-A.u.z*(1-Up)*18}A.E.lerp(A.w,ple||Up<1?1-Math.exp(-dt*14):s1)}
        A.op+=(A.open-A.op)*(1-Math.exp(-dt*(A.open>A.op?9:26))); /* s'obre a poc a poc i es tanca de cop */
        /* molla de la mà, a passos petits perquè no depengui dels fotogrames */
        for(let n=Math.max(1,Math.ceil(dt/.012)),h=dt/n;n>0;n--){A.w.copy(A.E).sub(A.G);A.V.addScaledVector(A.w,150*h).multiplyScalar(Math.exp(-13*h));A.G.addScaledVector(A.V,h)}
        bend(A,i,t)});
      /* cos: molla d'aixafar-se i estirar-se, i s'inclina cap a qui mira */
      for(let n=Math.max(1,Math.ceil(dt/.012)),h=dt/n;n>0;n--){sv+=(-230*sq-10*sv)*h;sq+=sv*h}sq=Math.max(-.28,Math.min(.3,sq));
      let wx=0,wz=0;if(POP.eg){const q=POP.eg,dx=q.x-O.x,dz=q.z-O.z,y=Math.min(1,Math.max(-1,(q.y-Y0-25)/45));wz=-Math.max(-1,Math.min(1,(dx*COVE.o.z-dz*COVE.o.x)/26))*.13;wx=-y*.13+.03}lx+=(wx-lx)*s1*.8;lz+=(wz-lz)*s1*.8;eh+=(POP.eh-eh)*s1;oh+=(POP.oh-oh)*s1;
      B.position.y=Y0-1.8+Math.abs(Math.sin(bt*.5))*(1+eh)-(1-Up)*58;B.rotation.set(lx,RY,lz+Math.sin(bt*.5)*(.035+eh*.03),'YXZ');const pu=1+Math.sin(bt)*.012-sq*.55;B.scale.set(pu*PZ,(1+sq+Math.sin(bt)*-.012)*PZ,pu*PZ);
      /* mira qui cau o qui vola; si no, la càmera. Mentre passa alguna cosa, no parpelleja */
      const l=POP.eg||C.position,bl=!POP.eg&&!POP.eh&&(t%4.1<.13||t%4.1>.3&&t%4.1<.4)?1:0;eyes.forEach(e=>{v.set(l.x,l.y,l.z);B.worldToLocal(v).sub(e.e.position);const ax=Math.max(-.6,Math.min(.4,-Math.atan2(v.y,Math.hypot(v.x,v.z)))),ay=Math.max(-.6,Math.min(.6,Math.atan2(v.x,v.z))),k=1-Math.exp(-dt*16);e.lk.rotation.x+=(ax-e.lk.rotation.x)*k;e.lk.rotation.y+=(ay-e.lk.rotation.y)*k;e.b=(e.b||0)+(bl-(e.b||0))*Math.min(1,dt*28);e.lid.rotation.x=-.75-oh*.35+e.b*2.1;e.e.scale.setScalar(1+oh*.08)});
      mouth.scale.set(1+eh*.35-oh*.42,1+eh*.5+oh*.35+Math.sin(bt)*.08,1)}};
  return g}

/* interior del volcà: una cova neta amb un cíclope que es dutxa al mig sota un xorro de lava i 9 pedres que l'envolten; si caus en una sortida, esternuda i et dispara fora */
const VI={x:2400,z:0},VTILES=[];
/* lava tranquil·la: taronja fosc amb poques taques grans i suaus (ones senceres: es repeteix sense que es vegi la junta) */
function calmLavaTex(){const n=256,t=canvasTex(n,n,g=>{const d=g.createImageData(n,n),W=Math.PI*2/n,a=[205,58,14],b=[255,132,36];for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=x*W,v=y*W,q=Math.sin(u+1.4*Math.sin(v))+Math.sin(v*2+1.1*Math.sin(u+1))+.7*Math.sin(u*2-v+2),e=sstep(1.05,1.5,q),k=(y*n+x)*4;for(let c=0;c<3;c++)d.data[k+c]=a[c]+(b[c]-a[c])*e;d.data[k+3]=255}g.putImageData(d,0,0)},1);
  t.wrapS=t.wrapT=T().RepeatWrapping;return t}
const VEXIT=i=>i===3||i===8; /* les dues sortides del volcà: la 4 i la 9 */
/* només el número (o la fletxa de sortida), clar i gros, pintat damunt la roca */
function vTileTex(i){return canvasTex(256,256,g=>{g.lineCap=g.lineJoin='round';
  if(VEXIT(i)){g.beginPath();g.moveTo(66,128);g.lineTo(128,66);g.lineTo(190,128);g.moveTo(128,76);g.lineTo(128,196);g.strokeStyle='#0f5c33';g.lineWidth=48;g.stroke();g.strokeStyle='#fff';g.lineWidth=30;g.stroke()}
  else{g.font='190px "Titols", Arial Black, sans-serif';g.textAlign='center';g.textBaseline='middle';g.strokeStyle='#d9480f';g.lineWidth=20;g.strokeText(String(i+1),128,138);g.fillStyle='#ffedc2';g.fillText(String(i+1),128,138)}})}
/* roca volcànica de cares planes i vora irregular, amb la part de dalt plana; R = files [y, radi], n = llavor */
function lavaRock(R,n,seg){const q=Fig.kit.loft(R.map(([y,a])=>[y,a,a]),{seg,sub:1,mod:(a,k)=>{const j=Math.round(a/(Math.PI*2)*seg)%seg,w=Math.round(k*(R.length-1));return(.9+.2*hash2(j+n*31,7))*(1+(hash2(j+n*17,w+40)-.5)*(w>R.length-4?.04:.16))}}).toNonIndexed();q.computeVertexNormals();return q}
/* el cíclope que es dutxa dret sobre una roca, molt content, sota un xorro de lava: es frega amb l'esponja, agafa el sabó, s'ensabona i s'esbandeix, i torna a començar.
   Fet com l'ogre (Fig.ogre): pell pintada als vèrtexs, ungles, tovallola amb serrell; els braços arriben on toca (reach).
   Saluda qui no ha caigut en una sortida (volPeek) i esternuda per disparar qui sí (fromVolcano). La cara mira cap a la càmera, o cap a `at` */
let CICLOP=null;
function ciclop(){
  const THREE=T(),g=new THREE.Group(),body=new THREE.Group(),head=new THREE.Group(),{Part,loft,tube,ball,block,mix,smooth}=Fig.kit,V3=(x,y,z)=>new THREE.Vector3(x,y,z);
  const SK='#2f9bee',LT='#b4e4fb',DP='#1c6fc4',DK='#28304e',NAIL='#f3e6c4',mt=(c,r)=>new THREE.MeshStandardMaterial({color:c,roughness:r||.72});
  /* taques més fosques escampades per la pell: [x,y,z,radi] */
  const spots=L=>(x,y,z,c0)=>{let c=c0;for(const[a,b,d,q]of L)c=mix(c,DP,(1-smooth(q*.55,q,Math.hypot(x-a,y-b,z-d)))*.75);return c};
  g.add(body);head.position.set(0,40,1);body.add(head);const add=(P,to)=>{const m=P.mesh();m.castShadow=false;to.add(m);return m};
  /* cames curtes i peus grossos amb ungles (no ballen amb el cos) */
  {const P=Part();for(const m of[-1,1]){P.add(tube([[m*9,21,0,8],[m*9.6,14,.5,8.2],[m*10,8,.5,6.6],[m*10,3.5,.5,6.2]],{seg:20}),(x,y)=>mix(SK,DP,smooth(13,4,y)*.4));P.add(ball(14,10),'#62b8f5',[m*10.2,11,6.3],{s:[3.6,3.4,2]});
      P.add(loft([[0,7,9.5,4],[1,8.2,11,4],[4,7.4,9.4,3],[7,5.8,6.2,1]],{seg:24}),SK,[m*10.6,0,0]);for(let k=0;k<3;k++){const q=k===(m>0?0:2)?3.3:2.7,x=m*10.6+(k-1)*5,z=14.2-Math.abs(k-1);P.add(ball(14,10),SK,[x,2.6,z],{s:[q,q*.95,q*1.25]});P.add(ball(10,8),NAIL,[x,3.7,z+2.4],{s:[q*.62,q*.4,q*.6]})}}add(P,g)}
  /* cos: panxa rodona i clara, pit marcat, melic, taques i pèl al pit; tovallola de ratlles amb nus i serrell */
  {const P=Part(),sp=spots([[-15,34,9,4],[17,29,8,3.4],[14,37,6,2.6],[-19,27,3,3.6],[-9,35,-13,5],[8,29,-17,5.5],[0,38,-11,3.4]]);
    P.add(loft([[11,14,13],[16,20,18.5,.5],[23,22,20.5,1.4],[29,20.6,18,1.2],[34,18.4,14.4,.6],[38,14.5,11,.2],[41,9.5,8.8,0],[44,8,8,.4]],{seg:52,sub:6}),(x,y,z)=>sp(x,y,z,mix(SK,LT,smooth(5,14,z)*(1-smooth(9,16,Math.abs(x)))*(1-smooth(33,39,y)))));
    for(const m of[-1,1])P.add(tube([[m*2,33.5,14.6,.4],[m*7.5,31.4,15.6,1.1],[m*13.5,34,10.8,.4]],{seg:9}),'#7cc4f3');P.add(ball(12,9),'#3d8fce',[0,25.2,21.4],{s:[1.3,1.6,.7]});
    for(let k=0;k<7;k++){const u=(k-3)*1.5;P.add(tube([[u,36.4-Math.abs(k-3)*.4,12.6,.9],[u*1.2,35,15.4,.8],[u*1.5+(k%2?.8:-.8),32.6-(3-Math.abs(k-3))*.5,16.8,.06]],{seg:7}),k%2?DK:'#3a4570')}
    const tw=(x,y,z)=>Math.sin(Math.atan2(z,x)*12)>0?'#fffaf0':'#ff6f91';P.add(loft([[8,20,18.5],[8.4,22.4,20.8],[14,22.8,21.4,.4],[20,23,21.6,1],[21.6,23.5,22,1.2],[22.6,22.4,20.8,1.2]],{seg:96,sub:4,mod:(q,k)=>1+.028*(1-k)*Math.sin(q*9)}),tw);
    for(let k=0;k<36;k++){const q=k/36*Math.PI*2,x=Math.cos(q),z=Math.sin(q);P.add(tube([[x*21.6,9.2,z*20,.95],[x*22.4,7.2,z*20.8,.8],[x*22.2,5.6-(k%3)*.4,z*20.6,.1]],{seg:6,sub:2}),k%2?'#fffaf0':'#ffd0da')}
    P.add(ball(16,12),'#fffaf0',[17,20,14.5],{s:[3.2,2.9,2.8]});for(const[x,y]of[[20,9],[15,8]])P.add(tube([[17,20,16,1.6],[(17+x)/2+.6,15,18.4,2.5],[x,y,18.6,2.9],[x,y-1,18.4,.3]],{seg:10,flat:.5}),'#ff6f91');add(P,body)}
  /* cap: front rodó, banya amb anelles, orelles, cella peluda (a part, es mou), nas, galtes i parpella de sota */
  const sH=spots([[-13,23,8,3],[-16,18,5,2.2],[14.5,24,5,3.2],[9,29,-6,4],[-8,26,-11,5],[12,14,-12,5]]),brow=new THREE.Group();
  {const P=Part(),q=ball(48,34),p=q.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),t=y>0?1-.06*y*y:1+.1*Math.sin(-y*3);p.setXYZ(i,x*20*t,y*17.5,z*17*t)}q.computeVertexNormals();P.add(q,(x,y,z)=>sH(x,y+14,z,mix(SK,LT,smooth(8,16,z)*(1-smooth(2,12,Math.abs(x)))*(1-smooth(-4,5,y))*.55)),[0,14,0]);
    P.add(tube([[0,28,4,5],[0,33,4.6,4],[0,38,6.6,2.4],[0,42,9.6,.2]],{seg:20,sub:8}),(x,y)=>Math.sin(y*2.3)>.55?'#d9b878':'#fbecc6');
    for(const m of[-1,1]){P.add(tube([[m*17,13,-1,4],[m*21.5,14.5,-1.6,5],[m*26,18,-2.4,3],[m*28.6,21.5,-3,.2]],{seg:16,flat:.5}),SK);P.add(tube([[m*19.5,13.8,.9,1.6],[m*22.5,15.2,.5,2.8],[m*26.4,18.6,-1,.4]],{seg:12,flat:.35}),'#f59a9a');P.add(ball(20,14),'#ff8f98',[m*13,7.4,11.6],{s:[3.3,2.4,1.6],r:[0,m*.75,0]});for(let k=0;k<2;k++)P.add(ball(8,6),DP,[m*(11.4+k*2.6),10.8-k*.5,13-k*1.6],{s:.55})}
    P.add(ball(24,18),'#57b3f5',[0,8.8,17.2],{s:[3.9,2.9,3]});for(const m of[-1,1])P.add(ball(8,6),'#1b5b9e',[m*1.5,7.4,19.3],{s:[.75,.5,.5]});
    P.add(tube([[-7.6,14.6,14.2,.5],[0,9.9+1.4,18,1.3],[7.6,14.6,14.2,.5]],{seg:12}),'#57b3f5');add(P,head);
    const B=Part();for(let k=0;k<11;k++){const u=(k-5)/5,x=u*8.6;B.add(tube([[x,0-u*u*2.4,-u*u*2.6,1.5],[x+u*1.2,1.8-u*u*2.2,.5-u*u*2.6,1.3],[x+u*2.6,3.9-u*u*2.6-(k%2)*.5,.1-u*u*2.8,.08]],{seg:8,sub:3}),k%2?DK:'#3a4570')}brow.position.set(0,27.4,15);head.add(brow);add(B,brow)}
  const eyeM=mt(0xfffaf0,.3),dkM=mt(0x232742,.35),irM=mt(0xf2a12e,.4),whM=new THREE.MeshBasicMaterial({color:0xffffff}),lidM=mt(0x2478cc);
  const eye=new THREE.Group(),look=new THREE.Group();eye.position.set(0,18.2,11.2);head.add(eye);eye.add(look);
  const sph=(r,m,z,sz,to)=>{const q=new THREE.Mesh(new THREE.SphereGeometry(r,28,20),m);q.position.z=z;q.scale.z=sz;to.add(q);return q};
  sph(8.2,eyeM,0,1,look);sph(4.6,irM,5.3,.72,look);sph(3.7,mt(0xffd25a,.4),6.25,.7,look);sph(2.9,dkM,7,.7,look);{const q=sph(1,whM,8.6,.6,look);q.position.x=-1.5;q.position.y=1.7}
  const lid=new THREE.Mesh(new THREE.SphereGeometry(9.35,30,14,0,Math.PI*2,0,Math.PI/2),lidM);eye.add(lid);
  /* boca de riure: mitja lluna fosca amb dues dents i llengua */
  const mouth=new THREE.Group();mouth.position.set(0,6.4,14.4);mouth.rotation.x=.3;head.add(mouth);
  {const h=new THREE.Mesh(new THREE.SphereGeometry(1,28,14,0,Math.PI*2,Math.PI/2,Math.PI/2),dkM);h.scale.set(7.4,6,2.6);mouth.add(h);const c=new THREE.Mesh(new THREE.CircleGeometry(1,28),dkM);c.rotation.x=-Math.PI/2;c.scale.set(7.4,2.6,1);mouth.add(c);
    const P=Part();for(const m of[-1,1]){P.add(block(2.7,2.7,1,.35),'#fffaf0',[m*1.7,-1.1,2.45]);P.add(block(1.9,1.8,.9,.3),NAIL,[m*4.5,-.8,1.9])}P.add(tube([[-8.6,.9,-.6,.5],[-6.6,.2,1.6,.95],[0,.1,3,.8],[6.6,.2,1.6,.95],[8.6,.9,-.6,.5]],{seg:10}),'#57b3f5');P.add(ball(18,12),'#f0707e',[0,-4.1,1.2],{s:[3.6,1.5,1.4]});add(P,mouth)}
  /* braços de dues peces: el colze es calcula perquè la mà arribi on toca */
  const L=18.5,arms=[-1,1].map(m=>{const S=V3(m*17.5,35,1),sA=spots([[m*4,7,2,2.6],[-m*2,13,4,2],[m*3,15,-3,2.4]]),seg=(R)=>add(Part().add(loft(R,{seg:22,sub:4}),(x,y,z)=>sA(x,y,z,SK)),body);
    const H=Part();H.add(ball(22,16),SK,[0,2.2,0],{s:[4.6,4.7,3.5]});for(let k=0;k<4;k++){const x=(k-1.5)*2.35;H.add(tube([[x*.9,4.6,0,1.4],[x,7,.7,1.5],[x,8.9,2,1.2],[x,9.4,2.4,.2]],{seg:9,sub:3}),k%2?SK:'#3fa5f0');H.add(ball(8,6),NAIL,[x,8.9,1.2],{s:[.85,.95,.5]})}H.add(tube([[-m*3,1.4,.6,1.5],[-m*5.6,3.2,1.8,1.6],[-m*5.6,5.4,3,1.2],[-m*5.4,5.9,3.3,.2]],{seg:9}),'#3fa5f0');
    return{m,S,up:seg([[-5,.3,.3],[-3.4,4.6,4.6],[0,6,5.8],[6,5.7,5.5],[13,4.2,4.2],[L,4.1,4.1],[L+3,2.6,2.6],[L+4,.2,.2]]),lo:seg([[-4,.3,.3],[-2.6,3.2,3.2],[0,4.2,4.2],[5,5.2,5],[11,4.2,4],[L-2,3.1,3],[L+1,2.9,2.8]]),h:add(H,body),p:V3(m*26,20,16)}});
  /* esponja: sempre a la mà esquerra */
  {const P=Part();P.add(block(10,6.4,4.6,1.5),'#ffd23f',[0,4.6,4.4]);for(let k=0;k<11;k++)P.add(ball(8,6),'#dc9f1c',[Math.sin(k*2.4)*3.9,4.6+Math.cos(k*1.7)*2.3,6.6],{s:[.6,.6,.28]});add(P,arms[1].h)}
  const Y=V3(0,1,0),d=V3(),pole=V3(),E=V3(),v=V3();
  const reach=(A)=>{d.copy(A.p).sub(A.S);const n=Math.max(6,Math.min(2*L-.6,d.length()));d.normalize();pole.set(A.m,-.55,-.15);pole.addScaledVector(d,-pole.dot(d)).normalize();E.copy(A.S).addScaledVector(d,n/2).addScaledVector(pole,Math.sqrt(L*L-n*n/4));
    v.copy(E).sub(A.S).normalize();A.up.position.copy(A.S);A.up.quaternion.setFromUnitVectors(Y,v);const w=A.S.clone().addScaledVector(d,n);v.copy(w).sub(E).normalize();A.lo.position.copy(E);A.lo.quaternion.setFromUnitVectors(Y,v);A.h.position.copy(w);A.h.quaternion.copy(A.lo.quaternion)};
  /* sabó i escuma */
  const sP=Part();sP.add(block(9.5,5.2,6.4,1.5),'#ff8fc0');sP.add(block(5.4,.8,2.6,.3),'#ffd0e4',[0,2.7,0]);const soap=add(sP,body),SOAP=V3(-27,2.8,17);
  const foam=(L2,to,x,y,z)=>{const P=Part();L2.forEach(q=>P.add(ball(16,12),'#ffffff',[q[0],q[1],q[2]],{s:q[3],flat:1}));const m=add(P,to);m.position.set(x,y,z);m.scale.setScalar(.001);return m};
  /* barba d'escuma, espatlles i panxa */
  const foams=[foam([[0,-1,1,4.6],[-6,.6,-.4,4.2],[6,.6,-.4,4.2],[-10.5,4,-3.4,3.4],[10.5,4,-3.4,3.4],[-2.8,-4.6,.8,3.6],[3,-4.8,.6,3.4],[0,-8,.6,2.6]],head,0,-.6,13),foam([[0,0,0,4.8],[5,-2,0,3.8],[-5,1,1,4],[1,3.4,-1,3.4],[-1,-2,4,3.6]],body,16,38.5,3),foam([[0,0,0,4.6],[-5,-2,0,3.8],[5,1,1,4],[-1,-2,4,3.6]],body,-16,38.5,3),foam([[0,0,0,5],[7,1,-1,4.2],[-6.5,1.5,-1,4.4],[1,-5,.2,3.6],[-4,5,-1.6,3.4],[5,5.4,-1.8,3.2]],body,-1,27,20)];
  const bubM=new THREE.MeshStandardMaterial({color:0xffffff,transparent:true,opacity:.4,roughness:.08,depthWrite:false}),bubG=new THREE.SphereGeometry(1,16,12),bubs=[0,1,2,3,4].map(k=>{const b=new THREE.Mesh(bubG,bubM);body.add(b);return b});
  /* el xorro de lava: cau del sostre damunt del cap, el cobreix com una gorra i regalima per les espatlles; les gotes salten del cap */
  const lt=canvasTex(128,256,(x,w,h)=>{x.fillStyle='#ff7314';x.fillRect(0,0,w,h);for(let k=0;k<26;k++){const u=(k*47)%w,y=(k*83)%h,l=60+(k*29)%90,q=5+(k*7)%9;x.fillStyle=k%3?'rgba(255,205,80,.8)':'rgba(232,64,12,.75)';for(const dx of[-w,0,w])for(const dy of[-h,0,h]){x.beginPath();x.ellipse(u+dx,y+dy,q,l/2,0,0,7);x.fill()}}});lt.wrapS=lt.wrapT=THREE.RepeatWrapping;fallTexs.push(lt);
  const uv=(q,sy)=>{const p=q.attributes.position,U=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){U[i*2]=(Math.atan2(p.getZ(i),p.getX(i))/Math.PI+1);U[i*2+1]=p.getY(i)*sy}q.setAttribute('uv',new THREE.BufferAttribute(U,2));return q},lavM=new THREE.MeshBasicMaterial({map:lt,side:THREE.DoubleSide});
  const cyl=(a,b,h,y,m)=>{const q=new THREE.CylinderGeometry(a,b,h,28,12,true),p=q.attributes.position;for(let i=0;i<p.count;i++){const an=Math.atan2(p.getZ(i),p.getX(i)),w=1+.07*Math.sin(an*3+p.getY(i)*.12);p.setX(i,p.getX(i)*w);p.setZ(i,p.getZ(i)*w)}const o=new THREE.Mesh(q,m);o.position.set(0,y,-3);g.add(o);return o};
  const jet=cyl(13,11.5,170,154,lavM),glow=cyl(16.5,15,170,154,new THREE.MeshBasicMaterial({color:0xff7a20,transparent:true,opacity:.2,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));lt.repeat.set(1,1);{const p=jet.geometry.attributes.uv;for(let i=0;i<p.count;i++)p.setXY(i,p.getX(i)*2,p.getY(i)*3.4)}
  {const q=new THREE.SphereGeometry(1,64,20,0,Math.PI*2,0,Math.PI/2),p=q.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),an=Math.atan2(z,x),front=smooth(.1,.9,z),low=(1-y)*(1-y),drip=(.5+.5*Math.sin(an*9+1))*(1-front*.7),y1=31.6*y+(1-y)*(front*26.4+(1-front)*12)-low*drip*7,Y0=Math.max(-1,Math.min(1,(y1-14)/17.5)),k=Math.sqrt(1-Y0*Y0)+.055,n=Math.hypot(x,z)||1;p.setXYZ(i,x/n*20*k*(n>.001?1:0),y1+.7,z/n*17*k)}q.computeVertexNormals();const o=new THREE.Mesh(uv(q,.022),lavM);head.add(o)}
  for(const m of[-1,1]){const o=new THREE.Mesh(uv(tube([[m*14,47,-8,2.6],[m*15.5,41,-6,3],[m*19,36,-6.5,3],[m*20.5,29,-5,2.6],[m*22,23,-3,2.2],[m*23.2,15,-3,1.8],[m*23,10,-3,.2]],{seg:10}),.022),lavM);body.add(o)}
  const ND=30,drops=new THREE.InstancedMesh(bubG,new THREE.MeshBasicMaterial({color:0xffa02e}),ND),M4=new THREE.Matrix4();g.add(drops);
  const FI=17,tg=[V3(),V3()],eo=V3();
  const G={g,head,at:null,mo:.5,tilt:0,puff:0,mode:'',ry:0,u:0,f:0,ek:1,eg:null,
    face:V3(0,6,18), /* la boca, vista des del cap: d'on surt l'esternut */
    tick(dt,t){const q=G.at||{x:C.position.x,z:C.position.z},want=Math.atan2(q.x-VI.x,q.z-VI.z),dd=Math.atan2(Math.sin(want-G.ry),Math.cos(want-G.ry));
      G.ry+=t-(G.lt||-9)>.4?dd:dd*Math.min(1,dt*(G.at?6:2.2));G.lt=t;g.rotation.y=G.ry;
      if(!G.mode)G.u=(G.u+dt)%FI;const u=G.u,s=Math.sin(t*7),c=Math.cos(t*7),[a,b]=tg;let held=false,sq=0,rinse=0,rate=7;
      /* 0-5 es frega la panxa i el cap · 5-6 agafa el sabó · 6-12 s'ensabona · 12-13 el deixa · 13-17 s'esbandeix amb lava */
      if(G.mode==='adeu'){a.set(-25,17,17);b.set(30+Math.sin(t*11)*5,58,12);rate=12}
      else if(G.mode==='atxim'){a.set(-28,16,14);b.set(28,16,14)}
      else if(u<5){a.set(-19+s*2,56+c*4,9+s*3);b.set(2+c*8,29+s*5,25);sq=.1}
      else if(u<6){a.copy(SOAP).add(v.set(3,6,0));b.set(18+s*3,24+c*3,20)}
      else if(u<12){held=true;const z=u-6;if(z<2){a.set(-3+c*8,29+s*5,25);b.set(20+s*2,57+c*4,9)}else if(z<4){a.set(13+s*3,40+c*3,14);b.set(16+s*3,23+c*3,21)}else{a.set(-9+c*7,37+s*3,23);b.set(-3-c*6,26+s*5,25)}sq=.05}
      else if(u<13){a.copy(SOAP).add(v.set(3,6,0));held=u<12.6;b.set(4+c*7,29+s*5,25)}
      else{const w=s*3;a.set(-17,63+w,10);b.set(17,63-w,10);rinse=1;sq=1}
      arms.forEach((A,i)=>{A.p.lerp(tg[i],1-Math.exp(-dt*rate));reach(A)});
      if(held){soap.position.copy(arms[0].h.position).add(v.set(0,2.2,3).applyQuaternion(arms[0].h.quaternion));soap.rotation.set(.4,s*.25,.3)}else{const k=1-Math.exp(-dt*9);soap.position.lerp(v.copy(SOAP).setY(SOAP.y+Math.sin(t*1.8)*.7),k);soap.rotation.set(Math.sin(t*1.3)*.12,.5,Math.sin(t*1.7)*.14)}
      /* l'escuma creix per on passa el sabó i marxa quan s'esbandeix */
      const fz=u<6?0:u<13?1:u<14?1:Math.max(0,1-(u-14)/1.6);foams.forEach((f,i)=>{const st=[10,8,8.6,6.3][i],k=u<13?Math.max(0,Math.min(1,(u-st)/1.7)):fz;f.scale.setScalar(Math.max(.001,k*(1+Math.sin(t*5+i)*.03)));f.visible=k>.01});
      const bk=u>7&&u<13;bubs.forEach((m,i)=>{const k=(t*.28+i*.2)%1;m.visible=(bk||m.scale.x>.05)&&k<.96;if(k<.04)m.userData.ok=bk;if(!m.userData.ok)m.visible=false;m.position.set(Math.sin(i*2.6)*29+Math.sin(t*1.4+i)*2,34+k*40,14+Math.cos(i*2.6)*8);m.scale.setScalar((1.1+i%3*.6)*Math.min(1,k*8))});
      for(let i=0;i<ND;i++){const k=(t*(1.05+i%4*.09)+i*.377)%1,an=i*2.4,sp=15+i%5*4.5;const z=(1.6+i%3*.6)*(1-k*.35);M4.makeScale(z,z*1.25,z);M4.setPosition(Math.cos(an)*(12+sp*k),70+k*24-k*k*92,-2+Math.sin(an)*(10+sp*k));drops.setMatrixAt(i,M4)}drops.instanceMatrix.needsUpdate=true;
      jet.rotation.y=Math.sin(t*.9)*.3;jet.scale.x=jet.scale.z=1+Math.sin(t*9)*.025;glow.scale.x=glow.scale.z=1+Math.sin(t*6)*.05;
      /* balla mentre es renta; el riure i l'ull */
      const E1=1-Math.exp(-dt*8),still=G.mode==='atxim';body.rotation.z=still?0:Math.sin(t*3.5)*.045;body.position.y=still?0:Math.abs(Math.sin(t*3.5))*.9;brow.position.y+=(27.4+(G.mode==='adeu'?2.2:rinse?-1.6:Math.sin(t*3.5)*.5)-brow.position.y)*E1;G.nod=(G.nod||0)+((rinse&&!G.mode?-.2:0)-(G.nod||0))*Math.min(1,dt*6);head.rotation.set(G.tilt+G.nod,0,still?0:Math.sin(t*3.5+.6)*.07);
      body.scale.set(1+G.puff*.05,1+G.puff*.05,1+G.puff*.05);const m=G.mo;mouth.scale.set(1-(still?.25*m:0),.62+m*.75+(still?0:Math.sin(t*5)*.07),1);
      const bl=t%4.3<.14?0:1,wk=still?0:G.mode?1:bl*(1-sq);G.ek+=(wk-G.ek)*Math.min(1,dt*(bl?11:40));lid.rotation.x=Math.PI/2-(.03+G.ek*.97)*2.5;
      if(G.eg){eo.set(G.eg.x,G.eg.y+5,G.eg.z);head.worldToLocal(eo).sub(eye.position);v.set(Math.max(-.4,Math.min(.4,-Math.atan2(eo.y,Math.hypot(eo.x,eo.z)))),Math.max(-.65,Math.min(.65,Math.atan2(eo.x,eo.z))),0)}else v.set(held?.14:-.05,Math.sin(t*.8)*.25,0);
      look.rotation.x+=(v.x-look.rotation.x)*E1;look.rotation.y+=(v.y-look.rotation.y)*E1}};
  g.scale.setScalar(.52);g.position.y=3.6;g.userData.tick=(dt,t)=>{G.tick(dt,t);VTILES.forEach(V=>V.t.rotation.z=Math.atan2(cam.pos.x-V.x,cam.pos.z-V.z))}; /* els números, sempre drets per a la càmera */
  soap.position.copy(SOAP);arms.forEach(reach);g.traverse(o=>o.frustumCulled=false); /* no: _tiny amagaria per sempre l'escuma, que comença petita */return G}
function volcanoWorld(){
  const THREE=T(),g=new THREE.Group(),{Part,loft,ball,mix,smooth}=Fig.kit;
  /* parets: roca llisa, de granat a lila */
  {const w=new THREE.CylinderGeometry(1,1,190,64,20,true),p=w.attributes.position,col=new Float32Array(p.count*3),c=new THREE.Color();
    for(let i=0;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i)),y=p.getY(i)+90,n=fbm(Math.cos(a)*1.3+9,Math.sin(a)*1.3+y*.012,2),r=122+n*13;p.setXYZ(i,Math.cos(a)*r,y,Math.sin(a)*r);
      c.set(0x9c3a2c).lerp(new THREE.Color(0x64304a),smooth(0,30,y)).lerp(new THREE.Color(0x3c2a58),smooth(30,100,y));col.set([c.r,c.g,c.b],i*3)}
    w.setAttribute('color',new THREE.BufferAttribute(col,3));w.computeVertexNormals();g.add(new THREE.Mesh(w,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,side:THREE.BackSide})))}
  const lm=calmLavaTex();lm.repeat.set(3,3);const lake=new THREE.Mesh(new THREE.CircleGeometry(136,48),new THREE.MeshBasicMaterial({map:lm}));lake.rotation.x=-Math.PI/2;lake.userData.flow=.006;g.add(lake);
  /* sis roques grans arran de paret, darrere d'on passa la càmera */
  {const P=Part();for(let k=0;k<6;k++){const a=k*1.05+.35,s=13+(k*7%5)*2;P.add(ball(18,12),(x,y)=>mix('#a8402a','#553050',smooth(-.2,.7,y)),[Math.cos(a)*129,0,Math.sin(a)*129],{s:[s,s*(k%2?1.5:.9),s],r:[0,a,0]})}const m=P.mesh();m.castShadow=false;g.add(m)}
  CICLOP=ciclop();g.add(CICLOP.g);
  /* la roca on es dutxa, i les ones que fa a la lava */
  {const P=Part();P.add(lavaRock([[-4,21.5],[0,20.5],[1.5,19],[2.8,19.4],[3.6,18],[3.7,.1]],77,18),(x,y)=>mix('#ff7a26','#6d5664',smooth(0,2.2,y)));const m=P.mesh();m.castShadow=false;g.add(m)}
  for(let k=0;k<2;k++){const o=new THREE.Mesh(new THREE.RingGeometry(20.5,21.8,56),new THREE.MeshBasicMaterial({color:0xffc060,transparent:true,opacity:.4,depthWrite:false}));o.rotation.x=-Math.PI/2;o.position.y=.2;o.userData.ripple=k*.5;g.add(o)}
  /* només 8 espurnes */
  {const G=new THREE.SphereGeometry(.5,8,6),M8=new THREE.MeshBasicMaterial({color:0xffb347});for(let k=0;k<8;k++){const e=new THREE.Mesh(G,M8),a=k*2.4;e.userData.ember=k/12;e.position.set(Math.cos(a)*(62+k*3),k*13,Math.sin(a)*(62+k*3));g.add(e)}}
  [[0,22,74,0xffa05a,900],[68,26,-42,0xffa05a,900],[-68,26,-42,0xffa05a,900],[0,100,0,0xffe9dc,1500]].forEach(([x,y,z,c,i])=>{const l=new THREE.PointLight(c,i*4.5,280);l.position.set(x,y,z);g.add(l)});
  /* les 9 pedres al voltant del cíclope: roques del volcà amb el número gran; les sortides, verdes i amb un raig de llum */
  const halo=canvasTex(128,128,c=>{const q=c.createRadialGradient(64,64,30,64,64,64);q.addColorStop(0,'rgba(255,205,110,.75)');q.addColorStop(1,'rgba(255,160,60,0)');c.fillStyle=q;c.fillRect(0,0,128,128)}),haloM=new THREE.MeshBasicMaterial({map:halo,transparent:true,depthWrite:false}),haloG=new THREE.PlaneGeometry(31,31);
  const beam=canvasTex(4,128,c=>{const q=c.createLinearGradient(0,0,0,128);q.addColorStop(0,'rgba(150,255,190,0)');q.addColorStop(1,'rgba(150,255,190,.28)');c.fillStyle=q;c.fillRect(0,0,4,128)}),beamM=new THREE.MeshBasicMaterial({map:beam,transparent:true,depthWrite:false,fog:false}),beamG=new THREE.CylinderGeometry(7.6,7.4,24,32,1,true),topG=new THREE.CircleGeometry(7.4,40);
  for(let i=0;i<9;i++){const a=Math.PI*.8+i*.6,r=52,x=Math.cos(a)*r,z=Math.sin(a)*r,y=6+i*.9,G=VEXIT(i),s=new THREE.Group(),P=Part();s.position.set(x,0,z);
    /* fosca i roent a tocar de la lava; les sortides, amb el damunt verd */
    const pt=(px,py)=>{const n=hash2(Math.round(px*3)+i*9,Math.round(py*3))*.3,c=mix(mix('#3f323d','#685460',n+.7*smooth(y*.4,y+.8,py)),'#ff7a26',.95*(1-smooth(.2,3.4,py)));return G?mix(c,'#2fbf69',smooth(y-1.6,y+.2,py)):c};
    P.add(lavaRock([[-6,10.4],[0,10],[y*.42,8.7],[y-1.3,9.2],[y+.2,8.8],[y+.8,7.7],[y+.81,.1]],i+1,11),pt);
    for(let k=0;k<2;k++){const b=a+1.9+k*2.3+i,h=2.2+k*1.3;P.add(lavaRock([[-3,3.6],[0,3.3],[h*.6,2.6],[h,1.5],[h+.3,.1]],i*3+k+20,7),(px,py)=>mix('#ff7a26','#5d4955',smooth(0,2.2,py)),[Math.cos(b)*10.2,0,Math.sin(b)*10.2])}
    const m=P.mesh();m.castShadow=false;s.add(m);
    const t=new THREE.Mesh(topG,new THREE.MeshBasicMaterial({map:vTileTex(i),transparent:true,depthWrite:false}));t.rotation.x=-Math.PI/2;t.position.y=y+.95;s.add(t);
    if(G){const b=new THREE.Mesh(beamG,beamM);b.position.y=y+13;s.add(b)}g.add(s);
    const h=new THREE.Mesh(haloG,haloM);h.rotation.x=-Math.PI/2;h.position.set(x,.25,z);g.add(h);VTILES.push({x:VI.x+x,y:y+1,z:VI.z+z,a,s,t})}
  g.position.set(VI.x,0,VI.z);return g;
}
/* cim: el castell. Qui guanya hi rescata el príncep o la princesa */
let CASTLE=null;
/* FOCS ARTIFICIALS: una sola malla de punts que mou la targeta gràfica. Cada coet escriu el seu tros de la llista: cua que puja i esclat
   (esfera doble, palmera, anell o cor). Els puntets de darrere surten un pèl més tard: fan l'estela */
const FW={uT:{value:0},uH:{value:700},N:7200,i:0,mesh(){const THREE=T(),g=new THREE.BufferGeometry(),A=(n,k)=>{const a=new THREE.BufferAttribute(new Float32Array(this.N*k),k);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(n,a);return a};
    this.o=A('position',3);this.d=A('aD',3);this.c=A('aC',3);this.k=A('aK',4);for(let i=0;i<this.N;i++)this.k.array[i*4]=-99;
    const m=new THREE.ShaderMaterial({uniforms:{uT:this.uT,uH:this.uH},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:`attribute vec3 aD,aC;attribute vec4 aK;uniform float uT,uH;varying vec4 vC;
void main(){float a=uT-aK.x,q=a/aK.y;if(q<0.||q>1.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;vC=vec4(0.);return;}
vec3 p=position+aD*(1.-exp(-2.8*a))-vec3(0.,aK.z*a*a,0.);vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;float tw=.75+.25*sin(a*31.+position.x+aD.x*9.+aD.y*5.);
gl_PointSize=max(1.5,aK.w*2.1*(1.-.45*q)*uH/-v.z);vC=vec4(aC,(1.-q*q)*mix(1.,tw,smoothstep(.35,.8,q)));}`,fragmentShader:`varying vec4 vC;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float c=smoothstep(.5,.0,r),h=pow(1.-r,1.6);gl_FragColor=vec4((vC.rgb*h*1.35+vec3(c*.38))*vC.a,1.);}`});
    const p=this.p=new THREE.Points(g,m);p.frustumCulled=false;p.renderOrder=6;p.visible=false;p.userData.noRay=1;return p},
  put(x,y,z,dx,dy,dz,c,t,life,gr,sz){const i=this.i;this.i=(i+1)%this.N;this.o.setXYZ(i,x,y,z);this.d.setXYZ(i,dx,dy,dz);this.c.setXYZ(i,c.r,c.g,c.b);this.k.setXYZW(i,t,life,gr,sz)},
  /* x,y,z = on esclata; dreta = eix horitzontal de la pantalla, perquè el cor i l'anell es vegin de cara */
  shoot(x,y,z,right,kind,c1,c2,R){const THREE=T(),t0=this.uT.value+.02,up=.62,A=new THREE.Color(c1),B=new THREE.Color(c2),W=new THREE.Color(0xffe2a0),t=t0+up,rr=Math.random;
    for(let k=0;k<26;k++){const q=k/26;this.put(x+(rr()-.5)*.8,y-46*(1-q)*(1-q)-1,z,(rr()-.5)*2,-3,(rr()-.5)*2,W,t0+up*q,.34,1,1.1)}
    const st=(dx,dy,dz,c,l,g,s,n)=>{for(let e=0;e<(n||3);e++)this.put(x,y,z,dx,dy,dz,c,t+e*.045,l,g,s*(1-e*.24))};
    if(kind==='cor')for(let k=0;k<84;k++){const a=k/84*Math.PI*2,u=16*Math.pow(Math.sin(a),3)/16*R,v=(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))/16*R,m=k%3?1:.6;st(right.x*u*m,v*m,right.z*u*m,k%3?A:B,1.9,1.6,1.9)}
    else if(kind==='palmera')for(let k=0;k<13;k++){const a=k/13*Math.PI*2+rr()*.3,h=.35+rr()*.6;for(let j=0;j<9;j++){const q=.35+j/9*.75;st(Math.cos(a)*R*q,h*R*q+6,Math.sin(a)*R*q,j>5?B:A,1.7+q*.5,6.5,2.1,2)}}
    else{const n=kind==='anell'?70:100;for(let k=0;k<n;k++){const v=1-2*(k+.5)/n,a=k*2.39996,h=Math.sqrt(1-v*v);st(h*Math.cos(a)*R,v*R,h*Math.sin(a)*R,A,1.75,3,1.9)}
      if(kind==='anell')for(let k=0;k<54;k++){const a=k/54*Math.PI*2,u=Math.cos(a)*R*1.55,v=Math.sin(a)*R*.45;st(right.x*u,v+u*.25,right.z*u,B,1.7,3,1.9)}else for(let k=0;k<44;k++){const v=1-2*(k+.5)/44,a=k*2.39996,h=Math.sqrt(1-v*v);st(h*Math.cos(a)*R*.5,v*R*.5,h*Math.sin(a)*R*.5,B,1.4,2.4,1.9)}}
    for(const q of[this.o,this.d,this.c,this.k])q.needsUpdate=true}};
function volcanoTop(){
  const THREE=T(),g=new THREE.Group(),y=H(VC.x,VC.z),N=PATH.length-1,A=PATH[N-1],B=PATH[N];
  const plat=Fig.dais();plat.position.set(VC.x,y+.6,VC.z);g.add(plat);
  /* el castell va al costat del cim on queda més lluny del camí; la porta mira cap al cim */
  const CD=22;let best=-1,f=null;for(let k=0;k<36;k++){const a=k/36*Math.PI*2,ux=Math.cos(a),uz=Math.sin(a);let mn=1e9;for(let j=Math.max(0,N-14);j<N;j++)mn=Math.min(mn,Math.hypot(B.x+ux*CD-PATH[j].x,B.z+uz*CD-PATH[j].z));if(mn>best){best=mn;f=new THREE.Vector3(-ux,0,-uz)}}
  const cg=new THREE.Group();cg.position.set(B.x-f.x*CD,y-.2,B.z-f.z*CD);cg.rotation.y=Math.atan2(f.x,f.z);cg.scale.setScalar(.8);g.add(cg);const K=Fig.castle();cg.add(K.g);
  CASTLE={g:cg,door:K.door,f,royal:null,k:K.g,bits:K.bits,shards:K.shards,glow:K.glow,gate:K.gate};g.add(FW.mesh());
  return g;
}
/* el príncep o la princesa (davant = +z) */
function royalMesh(kind){const R=Fig.royal(kind);R.g.scale.setScalar(3.5);return R}

/* gala de presentació (show.js): mentre és `on`, es dibuixa el teatre en lloc de l'illa */
let SHOW=null;

/* models que surten a mitja partida (àliga, tigre, goril·la, OVNI): es fan un sol cop, mentre carrega l'illa, i es tornen a fer servir.
   Cada cop surten tal com eren acabats de fer */
const KEEP={eagle:()=>eagleMesh(),tiger:()=>tigerMesh(),gorilla:()=>gorillaMesh(),ufo:()=>ufoMesh(),gun:()=>gunFx()},KEPT={};
function kept(k){let e=KEPT[k];if(!e){const o=KEEP[k](),L=[];(o.g||o).traverse(n=>L.push([n,n.position.clone(),n.quaternion.clone(),n.scale.clone(),n.visible]));e=KEPT[k]={o,L}}
  else e.L.forEach(([n,p,q,z,v])=>{n.position.copy(p);n.quaternion.copy(q);n.scale.copy(z);n.visible=v});return e.o}
/* ---------- API ---------- */
const QL={'-2':1.3,'-1':1.15,0:1,1:.84,2:.7,3:.58};
window.Board3D={fulla, /* material de fulles, també per als minijocs */
  popPeces:{cos:popCos,bracos:popBracos},
  foc:{mesh:fireMesh,t:FIRE.uT}, /* flames, espurnes i fum, també per als minijocs */
  ready:false,_tsq:TILE_SQ, /* per a proves: el bot de les caselles */
  /* resolució: la de la pantalla (fins a 2×); si l'ordinador no pot, baixa a poc a poc però mai fins a veure's borrós */
  pr(w){const b=Math.min(2,devicePixelRatio||1);return Math.max(Math.min(b,.85,918/innerHeight),b*QL[this._quality(w||'b').lvl])}, /* 918: en una tele 4K sense escalar, .85 encara eren 6 milions de punts */
  /* el tauler: llenç a la mida de la pantalla (fins a 1080 línies) i l'escena a la del graó; lod.js l'estira sense que quedi borrosa */
  _mida(){const p=this.pr(),l=Math.max(p,Math.min(2,devicePixelRatio||1,1080/innerHeight));R.base=p<l?p/l*.95:1;/* .95: paga el repàs a mida plena; així costa igual que abans */if(R.getPixelRatio()!==l)R.setPixelRatio(l)},
  /* nitidesa automàtica (w: 'b' tauler, 'm-…' cada minijoc, cadascú amb el seu graó). Tornar a crear el llenç congela la imatge entre 80 i 280 ms:
     al tauler el graó es tria a la sala, mesurant-lo (_bench), i si després va lent només es canvia amb la pantalla tapada (settle).
     lvl: graó · next: el que toca posar quan no es vegi · fix: baixar la nitidesa no hi ajuda */
  _quality(w){const A=this._q||(this._q={});if(A[w])return A[w];let l=NaN;try{l=parseInt(localStorage.getItem('sp-qual5-'+w),10)}catch(e){}
    if(!(l>=-2&&l<=3)){if(w!=='b'){l=this._quality('b').lvl;if(l<2)l=/^m-(castellers|memory|cadires|gel)$/.test(w)?1:0/* els minijocs pesen molt menys que l'illa: comencen a mida plena, menys els quatre més carregats. Si la gràfica va sobrada, fit ja els puja */}else{const b=Math.min(2,devicePixelRatio||1),px=innerWidth*innerHeight*b*b;l=0;while(l<2&&px*QL[l]*QL[l]>3e6)l++}}
    let mig=0;try{mig=+localStorage.getItem('sp-mig4-'+w)||0}catch(e){}return A[w]={mig,n:0,t0:performance.now(),prev:0,lvl:l,bad:0}},
  _setQ(w,l){const q=this._quality(w);q.lvl=l;q.next=null;q.n=q.bad=0;q.t0=performance.now();try{localStorage.setItem('sp-qual5-'+w,l)}catch(e){}},
  /* dos trams seguits de 2 s per sota de 45 imatges per segon: un graó menys. Una batzegada sola (carregar un model, un altre programa) no compta */
  tune(w,apply,ms){const q=this._quality(w),now=performance.now(),gap=now-q.prev;q.prev=now;
    if(document.hidden||gap>500){q.n=0;q.t0=now;return}if(gap>90){q.t0+=gap;return}q.n++;if(now-q.t0<2000)return;
    const fps=q.n*1000/(now-q.t0);q.n=0;q.t0=now;if(q.fix||q.next!=null)return;/* si dibuixar per sobre de la pantalla no va fi, es deixa de fer de seguida i no s'hi torna */if(w!=='b'&&q.lvl<0&&fps<57){q.top=0;this._setQ(w,0);apply();return}
    /* a mida plena, si dos trams de 2 s no arriben a 59 (un tram bo en descompta un) i la gràfica va carregada, aquest joc, i només aquest, baixa un graó i s'hi queda */
    if(w!=='b'&&q.lvl===0&&ms){q.fl=fps<59&&ms>8?(q.fl||0)+1:Math.max(0,(q.fl||0)-1);if(q.fl>1){q.fl=0;/* primer, l'ombra a mitges (mg3d.js); si no n'hi ha prou, un graó menys de nitidesa */if(!q.mig){q.mig=1;try{localStorage.setItem('sp-mig4-'+w,1)}catch(e){}return}q.top=1;this._setQ(w,1);apply();return}}
    if(ms&&ms<12)return; /* la gràfica va sobrada: si va lent és pel processador, i fer-ho borrós no hi ajudaria */q.bad=fps<45?q.bad+1:0;if(q.bad<2||q.lvl>2)return;
    if(w==='b')q.next=q.lvl+1;else{q.top=q.lvl+1;this._setQ(w,q.top);if(fps<24)apply()}}, /* a un minijoc, a mitja partida només si va molt lent; si no, el proper cop que s'obri */
  /* a partir del que ha trigat la gràfica (ms) amb una resolució (r), la nitidesa més alta que hi cap amb marge. Per sobre de la pantalla (graons negatius) els contorns i els rètols queden més fins */
  fit(w,ms,r){if(!ms||!r)return;const q=this._quality(w),b=Math.min(2,devicePixelRatio||1),px=innerWidth*innerHeight;let l=q.top||(q.top===0?0:-2);
    while(l<3&&(ms*(b*QL[l]/r)**2>(l<0?8:13)||l<0&&px*(b*QL[l])**2>3.7e6))l++;
    /* la prova es dibuixa petita i, amb poca feina, la gràfica va a mig gas: el càlcul surt massa alt. Pot fer el joc més nítid, mai més borrós; d'abaixar-la ja se n'ocupa tune, amb la partida de debò */
    if(l>0)l=Math.min(l,q.top||q.lvl<2?q.lvl:q.lvl-1); /* si va quedar molt abaixada un altre dia (potser per culpa d'un altre programa), es torna a provar un graó més */if(l!==q.lvl)this._setQ(w,l)},
  /* la pantalla està tapada (cercle negre): ara es pot canviar la nitidesa del tauler sense que es noti */
  settle(){const q=this._q&&this._q.b;if(!this.ready||!q||q.next==null)return;this._setQ('b',q.next);this._mida()},
  /* a la sala, amb l'illa acabada: quant triga a dibuixar-se la vista general amb cada nitidesa. Es queda la més alta que va fluida */
  async _bench(br){const gl=R.getContext(),px=new Uint8Array(4),q=this._quality('b'),A=C.aspect,T=[],go=()=>{R.shadowMap.needsUpdate=true;const t=performance.now();R.render(S,C);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);return performance.now()-t};
    C.position.set(560,340,0);C.lookAt(0,10,0);C.aspect=innerWidth/innerHeight;C.updateProjectionMatrix();this._farStep();
    for(let l=0;l<4;l++){q.lvl=l;this._mida();R.setSize(innerWidth,innerHeight,false);go();await br();const t=[];for(let k=0;k<5;k++){t.push(go());await br();if(this._hurry)break}T.push(Math.min(...t));if(T[l]<=18||this._hurry)break}
    const n=T.length-1,ok=T[n]<=18;q.fix=!ok&&n===3&&T[3]>T[0]*.8;this._lite=!ok;this._setQ('b',q.fix?1:n); /* fix: triga gairebé igual amb totes les mides. A mida plena es perden 1-2 imatges per segon (28-12-2026) */this._mida();this._bt=T;C.aspect=A;C.updateProjectionMatrix()},
  /* L'illa es construeix a trossets mentre la gent entra a la sala (abans, tot de cop en prémer «Començar»: la pantalla es quedava congelada uns 10 s).
     Entre tros i tros es deixa respirar la pàgina; si ja s'ha premut (_hurry), només el just perquè el navegador no la doni per penjada */
  prepare(layout,typeInfo,zoneStarts,gateIdx){return this._prep||(this._prep=this._build(layout,typeInfo,zoneStarts,gateIdx))},
  async _build(layout,typeInfo,zoneStarts,gateIdx){
    const THREE=T();let tb=performance.now();const br=async()=>{if(performance.now()-tb<(this._hurry?120:12))return;await sleep(this._hurry?0:30);tb=performance.now()};
    window.__LAYOUT=layout;this._wallI=layout.indexOf('Q')>0?layout.indexOf('Q'):0;PATH=await buildPath(layout.length,zoneStarts,gateIdx,br);await br();
    R=Lod.smooth(new THREE.WebGLRenderer({antialias:false,powerPreference:'high-performance'}));
    this._mida();R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;R.shadowMap.autoUpdate=false;R.debug.checkShaderErrors=false; /* comprovar cada material atura el joc uns 0,4 s */
    R.toneMapping=THREE.NeutralToneMapping;R.toneMappingExposure=1; /* manté els colors vius (ACES els rentava) */
    S=new THREE.Scene();S.fog=new THREE.Fog(0x99d4ee,380,1700);sky=skyDome();S.add(sky);
    /* sense reflex del cel (environment): el que hi havia sortia negre i costava uns 3 ms per fotograma */
    C=new THREE.PerspectiveCamera(42,1,1,3400);
    S.add(new THREE.HemisphereLight(0xb2d2ff,0xd9b27c,1.5)); /* cel blau a dalt, rebot càlid de sorra a baix */
    const sun=new THREE.DirectionalLight(0xffdfa8,3.3);sun.position.set(260,330,190);sun.castShadow=true;
    sun.shadow.mapSize.set(3072,3072);Object.assign(sun.shadow.camera,{left:-430,right:430,top:430,bottom:-430,near:10,far:1200});sun.shadow.intensity=.78;sun.shadow.bias=-.0006;sun.shadow.normalBias=.8;S.add(sun);
    root=new THREE.Group();S.add(root);
    for(const f of[terrain,grass]){const m=await f(br);m.userData.noRay=1;root.add(m);await br()}
    const og=new THREE.PlaneGeometry(2600,2600,110,110);og.rotateX(-Math.PI/2);
    {const op=og.attributes.position,oc=new Float32Array(op.count*4),c1=new THREE.Color(0x35c9c4),c2=new THREE.Color(0x0f6fb8),cx=new THREE.Color();for(let i=0;i<op.count;i++){const x=op.getX(i),z=op.getZ(i),r=Math.hypot(x,z)/coastR(Math.atan2(z,x));cx.copy(c1).lerp(c2,sstep(1,1.9,r));oc[i*4]=cx.r;oc[i*4+1]=cx.g;oc[i*4+2]=cx.b;oc[i*4+3]=x*x>401*401||z*z>401*401?1:.42+.58*sstep(.97,1.09,r)}og.setAttribute('color',new THREE.BufferAttribute(oc,4));og.userData.base=Float32Array.from(op.array)}
    ocean=new THREE.Mesh(og,oceanWaves(new THREE.MeshStandardMaterial({vertexColors:true,transparent:true,roughness:.16,metalness:0})));ocean.position.y=-.4;ocean.userData.noRay=1;root.add(ocean);
    /* mar endins l'aigua és del tot opaca: aquest tros va a part, sense barrejar-se, sense mirar el forat de la lava i abans del cel (que així no es pinta a sota). Ocupa mitja pantalla i costava més que tota la resta del decorat */
    {const a=og.attributes.color,ix=og.index.array,I=[],O=[];for(let i=0;i<ix.length;i+=6){let op=true;for(let j=0;j<6;j++)if(a.getW(ix[i+j])<1)op=false;(op?O:I).push(...ix.slice(i,i+6))}og.setIndex(I);
      const g=new THREE.BufferGeometry();for(const k of['position','normal','color'])g.setAttribute(k,og.attributes[k]);g.setIndex(O);const m=new THREE.Mesh(g,oceanWaves(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.16,metalness:0}),1));m.renderOrder=.5;m.userData.noRay=1;m.userData.noLod=1;ocean.add(m)}
    await br();root.add(coastFoam());{const hz=horizon();hz.userData.noRay=1;root.add(hz)}
    root.add(boat());
    {const rd=road();rd.userData.noRay=1;root.add(rd)}await br();root.add(volcanoTop());await br(); /* noRay: el camí i les caselles són a terra i no tapen mai la càmera; comprovar-los (120.000 triangles) feia perdre un fotograma a cada passa */if(this._wallI)root.add(wallMesh(this._wallI));for(const f of[()=>caveMesh(layout.indexOf('X')+1),trapMesh,pitMesh]){await br();const m=f();if(m)root.add(m)}await br();
    LAYOUT_TYPES=layout;{const tl=[];layout.split('').forEach((ty,i)=>{if(i&&ty!=='F'){/* a l'inici no hi ha casella: hi ha el pop */const tm=tileMesh(PATH[i],i,typeInfo[ty]);tm.userData.tid=i;tileMeshes[i]=tm;tl.push(tm)}});const mt=mergeTiles(tl);mt.userData.noRay=1;root.add(mt)}await br();
    {const vw=volcanoWorld();vw.visible=false;this._volW=vw;root.add(vw)}await br(); /* l'interior del volcà (i les seves 4 llums) només hi és quan s'hi entra: si no, la gràfica calcula aquestes llums a tota l'illa */
    for(let i=0;i<layout.length;i++){const ty=layout[i];if(ty==='W')root.add(rainbow(i,Math.max(0,i-10)));else if('OBVGKTPZ'.includes(ty))root.add(specialMesh(ty,i));else continue;await br()}
    gates=GATE_IDX.map((g,k)=>{const m=gateMesh(k);root.add(m);return m});
    /* decorats per zona */
    /* pocs decorats i grans: l'illa ha de semblar sòlida i neta */
    DECOR=new THREE.Group();root.add(DECOR);
    DECOR.add(wayside());await br();scatterZ(0,7,10,grove(0,[meadowPalm],4,12,null,true),21,{coast:true});await br();scatterZ(0,5,10,(x,z,r)=>rock(x,z,r,0xd8c7a2),13,{coast:true});await br();scatterZ(0,4,10,meadowPalm,12);
    await br();scatterZ(1,13,16,grove(1,[jungleTree,onHiHavia(jungleTree),jungleTree,onHiHavia(roundTree),pine],9,24,bush),31);await br();scatterZ(1,4,10,onHiHavia(roundTree),41);
    await br();scatterZ(2,12,9,(x,z,r)=>rock(x,z,r,0x8f8a82),61,{slope:1.6,rmin:16});await br();scatterZ(2,7,10,pine,63,{slope:1.2,rmin:16});
    /* personalitat de cada zona */
    await br();scatterZ(0,7,10,umbrella,17,{coast:true});await br();scatterZ(0,2,12,tiki,19,{coast:true});await br();scatterZ(0,4,9,sandcastle,23,{coast:true});
    await br();scatterZ(1,14,8,bush,37);await br();scatterZ(1,5,8,pine,43);
    await br();scatterZ(2,6,9,(x,z,r)=>rock(x,z,r,0xa29d94),69,{slope:1.6,rmin:16});await br();scatterZ(2,4,9,crystal,71,{slope:1.6,rmin:16});
    await br();scatterZ(0,1,26,lighthouse,5,{coast:true});await br();scatterZ(1,1,28,ruins,47,{slope:.5});await br();scatterZ(2,1,24,stoneArch,77,{slope:1.4,rmin:40});await br();scatterZ(0,1,34,lagoon,9,{slope:.22});await br();scatterZ(0,6,16,grove(0,[meadowPalm,meadowTree],5,16,bush),15);
    await br();scatterZ(2,8,9,bush,73,{slope:1.2,maxY:34});await br();scatterZ(2,5,10,onHiHavia(roundTree),79,{slope:1.2,maxY:30});await br();corals(root);
    clearView();await br();root.add(pop());await br();village(root);await br();DECOR.updateMatrixWorld(true);contacte();await br();await flattenDecor(br);await br();life(root);await br();
    if(STAKE&&VILL){let s=991;const r=()=>{s=(s*16807)%2147483647;return s/2147483647};this._mobs=Array.from({length:7},(_,k)=>{const m=mob(VILL.x,VILL.z,r,k);m.visible=false;root.add(m);return m})} /* fets d'entrada: res de parades a mitja partida */
    /* versions lleugeres de les peces grosses (lod.js); fora la liana i la bandera, que canvien de forma */
    {const no=new Set();root.traverse(o=>{if(o.userData.flag||o.userData.noLod)o.traverse(q=>no.add(q))});root.updateMatrixWorld(true);
      const L=[];root.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||no.has(o)||Array.isArray(o.material)||o===ocean||o.geometry.groups.length>1)return;const g=o.geometry,n=g.index?g.index.count:g.attributes.position.count;if(n>=900)L.push(o)});
      for(const o of L){if(o.geometry.userData.lod)continue;const k=o.matrixWorld.getMaxScaleOnAxis();Lod.add(o,[.15,.4,1,2.4].map(c=>c/k));await br()}}
    await br();await this._mkFar(br);await br();
    for(let k=0;k<6;k++)clouds.push(cloud(Math.cos(k)*520,190+k*10,Math.sin(k*1.7)*420,1.5+k%3*.35));clouds.forEach(c=>root.add(c));
    const sm=M(0xd9d4cf,{transparent:true,opacity:.7});
    /* sense fum al cim: ara és una muntanya de roca */
    cam.pos=new THREE.Vector3(PATH[0].x*2.2,200,PATH[0].z*2.2);cam.look=new THREE.Vector3(0,30,0);cam.tpos=cam.pos.clone();cam.tlook=cam.look.clone();
    /* els materials de l'illa, per grups: tots de cop aturaven la pàgina un parell de segons. Els de dins del volcà es preparen a init, amb els jugadors */
    let mii=null;try{const W=this._samples();mii=Mii3D.make({name:'',color:'#3a86ff'}).root;const m=mii;this._avio();await br();root.updateMatrixWorld(true);for(const o of[...root.children,W,m]){if(this._hurry)break; /* ja s'ha premut: init ho fa tot alhora, que és més ràpid */if(o===this._volW)continue;await R.compileAsync(o,C,S);await br()}
      /* i amb les llums de dins del volcà */
      const vw=this._volW,ll=[],sc=new THREE.Scene();[S,vw].forEach(q=>q.children.forEach(o=>{if(o.isLight)ll.push(o.clone())}));sc.fog=S.fog;sc.background=S.background;sc.add(...ll);
      const tm=R.toneMapping;R.toneMapping=THREE.ACESFilmicToneMapping; /* com _world('vol') */
      try{for(const o of[...vw.children.filter(o=>!o.isLight),W,m]){if(this._hurry)break;await R.compileAsync(o,C,sc);await br()}}finally{R.toneMapping=tm}}catch(e){console.warn(e)}
    /* i un primer dibuix de cada peça, amb la seva ombra, en un llenç que no es veu: així totes ja són a la gràfica quan comença la partida */
    {const L=root.children.filter(o=>o!==this._volW&&o.visible);L.forEach(o=>o.visible=false);
      try{for(const o of L){if(this._hurry)break;const F=[];o.traverse(m=>{if(!m.isMesh)return;if(!m.isInstancedMesh&&!m.isSkinnedMesh&&!m.geometry.boundingBox)m.geometry.computeBoundingBox();if(m.frustumCulled){m.frustumCulled=false;F.push(m)}});o.visible=true;R.shadowMap.needsUpdate=true;
        try{R.render(S,C)}finally{o.visible=false;F.forEach(m=>m.frustumCulled=true)}await br()}}catch(e){console.warn(e)}finally{L.forEach(o=>o.visible=true)}}
    if(this._pl)this._pl.g.visible=false;this._sun=sun;
    if(!this._hurry)try{await this._mkInici(br)}catch(e){console.warn(e)}
    if(!this._hurry)try{this.mesura=true;/* la platja de la sala s'atura mentre es mesura */await this._bench(br)}catch(e){console.warn(e)}finally{this.mesura=false}
    /* la cabina de l'avió de la intro: muntar-la en començar congelava la pantalla uns 4 s */
    if(!this._hurry)try{const s=this._show=this._mkShow();await br();if(mii)s.st.add(mii);for(const o of s.st.children.slice()){if(this._hurry)break;await R.compileAsync(o,s.C,s.S);await br()}
      if(!this._hurry)for(const q of['pilot','pantalla']){s.shot(q);s.frame(.001,16/9);await br()}s.shot('pilot');if(mii)s.st.remove(mii)}catch(e){console.warn(e);this._show=null}
  },
  async init(container,list,layout,typeInfo,zoneStarts,gateIdx){
    const THREE=T(),ld=document.createElement('div');ld.style.cssText='position:absolute;inset:0;display:grid;place-content:center;background:#35a9d8;color:#fff;font:400 44px "Titols",sans-serif;text-shadow:0 4px 0 #1f2d3d;z-index:3';ld.textContent='Preparant l\'illa…';container.appendChild(ld);await sleep(60); /* que es vegi l'avís abans de posar-se a treballar */
    this._hurry=true;await this.prepare(layout,typeInfo,zoneStarts,gateIdx);const sun=this._sun;this._c=container;
    container.prepend(R.domElement);R.domElement.style.cssText='position:absolute;inset:0;width:100%;height:100%';
    const fd=document.createElement('div');fd.style.cssText='position:absolute;inset:0;background:#000;opacity:0;transition:opacity .5s ease-in-out;pointer-events:none;z-index:2';container.querySelector('canvas').after(fd);this._fade=fd;
    /* personatges */
    const blob=blobTex();players=list;
    for(const p of list){
      const c=(window.CHARS||[]).find(c=>c.id===p.char)||{name:p.name,color:p.color};
      /* personatge 3D (mii3d.js); el seu `spr` s'usa igual que l'antic Sprite */
      const mii=Mii3D.make(c),spr=mii.spr;p.mii=mii;
      const sh=new THREE.Mesh(new THREE.PlaneGeometry(7,7),new THREE.MeshBasicMaterial({map:blob,transparent:true,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.y=.15;
      const ring=new THREE.Mesh(new THREE.RingGeometry(3.4,4.2,32),new THREE.MeshBasicMaterial({color:0xffd166,transparent:true,opacity:0}));ring.rotation.x=-Math.PI/2;ring.position.y=.3;
      const g=new THREE.Group();g.add(mii.root);g.add(sh);g.add(ring);p.g=g;p.spr=spr;p.ring=ring;p.sh=sh;root.add(g);
      p.tex={'':'',win:'win',sad:'sad',sit:'sit',tied:'tied'};p._c=c;
    }
    if(POP)POP.llocs(players.length);this.place();
    const resize=()=>{const w=container.clientWidth,h=container.clientHeight;R.setSize(w,h,false);C.aspect=w/h;C.updateProjectionMatrix()};
    resize();new ResizeObserver(resize).observe(container);
    /* tots els materials es preparen alhora abans del primer fotograma (un per un, la pantalla s'encallava). També els de dins del volcà, que tenen unes altres llums */
    try{const vw=this._volW,W=this._samples();root.add(W);await R.compileAsync(S,C);root.remove(vw,W);
      /* i ara, amb les llums de dins del volcà: el volcà, els jugadors, els daus i els efectes */
      this._world('vol');vw.visible=true;const V=new THREE.Group(),back=players.map(p=>p.g);back.forEach(g=>root.remove(g));V.add(vw,W,...back);await R.compileAsync(V,C,Object.assign(new THREE.Scene(),{fog:S.fog,background:S.background}).add(...S.children.filter(o=>o.isLight).map(l=>l.clone()))); /* les llums de dins ja les porta el volcà */
      this._world('main');vw.visible=false;root.add(vw,...back)}catch(e){console.warn(e);this._world('main');if(!this._volW.parent)root.add(this._volW);players.forEach(p=>root.add(p.g))}
    try{await this._mkInici(async()=>{})}catch(e){console.warn(e)} /* si s'ha premut Començar abans d'hora, encara no s'havia fet */
    this._sh=Lod.shadows(R,sun,S,(o,cam)=>this._castCull(o,cam));
    {const mv=new Set([ocean,sky,...clouds]);players.forEach(p=>p.g.traverse(o=>mv.add(o)));this._volW.traverse(o=>mv.add(o));this._hill=Lod.hill(root,H,o=>mv.has(o)||o.userData.noRay&&o.material.transparent);this._cp=new THREE.Vector3()}
    const loop=now=>{this._frame(now);requestAnimationFrame(loop)};
    /* el primer fotograma, amb un dau que fa ombra i unes espurnes: així el seu material d'ombra ja queda preparat (si no, la primera tirada s'aturava) */
    {const d=new THREE.Mesh(this._dieGeo(),this._dieMat(6,'w')),P=PATH[0];d.position.set(P.x,P.y+20,P.z);d.castShadow=true;d.frustumCulled=false;root.add(d);let d2=null;root.traverse(o=>{if(!d2&&o.isMesh&&!o.isInstancedMesh&&!o.isSkinnedMesh&&o.castShadow&&o.material.side===2&&!o.material.map)d2=o});if(d2){d2=new THREE.Mesh(d2.geometry,d2.material);d2.position.copy(d.position);d2.castShadow=true;d2.frustumCulled=false;d2._om={m:d2.matrixWorld.clone(),v:0,k:2,n:0,p:0,r:0,b:3,on:false};root.add(d2)} /* i una de dues cares, que es mou i va just darrere dels personatges: three.js només torna a triar el material d'ombra quan canvia la mena de peça, i si no aquest es preparava a mig torn (57 ms) */
      /* el follet, l'arc i les monedes també: així ja són a la gràfica quan toca que surtin */const wm=[];for(const k in SLIDES){const q=SLIDES[k];wm.push(q.elf.g,q.arc,q.coins)}if(OGRE)wm.push(OGRE.pain,OGRE.dizzy,OGRE.stars,WALL.th.userData.crack);if(STAKE&&this._mobs)wm.push(STAKE.fire,STAKE.ropes,...this._mobs);wm.forEach(o=>o.visible=true);for(let k=0;k<2;k++)this.burst(P.x,P.y,P.z,{n:20,life:.01});loop(performance.now());root.remove(d);if(d2)root.remove(d2);wm.forEach(o=>o.visible=false)}ld.remove();
    this.ready=true;
  },
  /* una mostra de cada material que surt a mitja partida. Es guarda per sempre: si es llencés, la gràfica l'hauria de tornar a preparar */
  _samples(){if(this._smp)return this._smp;const THREE=T(),g=this._smp=new THREE.Group(),geo=new THREE.SphereGeometry(1,6,5),tx=canvasTex(4,4,()=>{}),add=(m,o)=>{const q=new THREE.Mesh(geo,m);Object.assign(q,o||{});g.add(q)};
    for(const k in KEEP){const o=kept(k);g.add((o.g||o).clone())}
    if(window.Ball)g.add(Ball.mostres());
    if(CASTLE){const a=FW.p.clone(),b=CASTLE.gate.clone();a.visible=b.visible=true;g.add(a,b)}
    add(new THREE.MeshBasicMaterial({transparent:true,fog:false}));add(new THREE.MeshBasicMaterial({transparent:true,side:THREE.DoubleSide,depthWrite:false}));add(new THREE.MeshStandardMaterial({transparent:true}));
    g.add(new THREE.Sprite(new THREE.SpriteMaterial({map:tx,transparent:true,depthTest:false,depthWrite:false})),new THREE.Sprite(new THREE.SpriteMaterial({map:tx,transparent:true,depthWrite:false})));
    for(const v of[1,2,3,4,5,6])add(this._dieMat(v,'w'));for(const k of[6,3,2])for(const v of k===6?[1,2,3,4,5,6]:k===3?[1,2,3]:[1,2])add(this._dieMat(v,k));
    add(M(0xffffff));add(M(0xffffff),{receiveShadow:true});
    /* i les seves imatges, ja a la gràfica: la primera tirada s'aturava mentre hi pujaven */g.traverse(o=>{for(const m of[].concat(o.material||[]))if(m.map&&m.map.image)R.initTexture(m.map)});return g},
  /* una peça que es mou només fa ombra si ella o el tros de terra on cau són a la vista (i fa prou píxels). La de les peces quietes ja està guardada (Lod.shadows) */
  _castCull(o,cam){if(o._in===2)return false;/* vilatà que no es veu: la seva ombra tampoc */const THREE=T(),q=this._cs||(this._cs=new THREE.Sphere()),c=this._cc||(this._cc=new THREE.Vector3());
    if(this._cn!==this._fr){this._cn=this._fr;this._cf=(this._cf||new THREE.Frustum()).setFromProjectionMatrix((this._cm=this._cm||new THREE.Matrix4()).multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))}
    if(o.userData.zona)q.copy(o.userData.zona);else{if(!o.frustumCulled||o.isInstancedMesh)return true;if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();
    q.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld)}c.copy(q.center);if(q.radius*cam.projectionMatrix.elements[5]*R.domElement.height*R.base*.5<=5*c.distanceTo(cam.position))return false; /* l'ombra d'una peça de menys de 5 píxels no es veu */
    /* el sol ve de (260,330,190): per cada unitat que es baixa, l'ombra se'n va .79 i .58 */
    for(let k=0,h=Math.min(90,Math.max(0,c.y+q.radius));k<4;k++){const t=h*k/3;q.center.set(c.x-.788*t,c.y-t,c.z-.576*t);if(this._cf.intersectsSphere(q))return true}
    return false},
  /* vista general (canvi de ronda, classificació): el decorat quiet, la gespa del prat i les flors, units en pocs dibuixos (Lod.far) */
  async _mkFar(br){const THREE=T(),V=[],G=new THREE.Group(),L=[],by=new Map();for(let i=0;i<24;i++){const a=i/24*Math.PI*2;V.push(new THREE.Vector3(Math.cos(a)*560,340,Math.sin(a)*470))}
    const own=o=>{for(;o&&o!==DECOR;o=o.parent)for(const k in o.userData)return true;return false};root.updateMatrixWorld(true);
    DECOR.traverse(o=>{const m=o.material,a=o.isMesh&&o.geometry.attributes;if(a&&!o.isInstancedMesh&&!o.isSkinnedMesh&&!o.matrixAutoUpdate&&o.receiveShadow&&!Array.isArray(m)&&!m.map&&!m.transparent&&o.geometry.index&&a.color&&a.color.itemSize===3&&!a.sw&&!own(o))L.push(o)});
    const F=this._far=await Lod.far(L,V,1/Math.tan(21*Math.PI/180)*.5*Math.max(1080,R.domElement.height),br);
    /* i el terreny i les peces fixes de cada fita (mur, trampa, precipici, castell...), fita per fita. X: on eren; si alguna es mou o s'amaga, aquell grup torna a sortir a trossos */
    for(const ch of root.children.slice()){if(ch===DECOR||ch===ocean||ch===this._volW||Object.keys(ch.userData).some(k=>k!=='noRay'))continue;const Q=[];
      ch.traverseVisible(o=>{const m=o.material,a=o.isMesh&&o.geometry.attributes;if(a&&!o.isInstancedMesh&&!o.isSkinnedMesh&&o.receiveShadow&&!Array.isArray(m)&&m.vertexColors&&!m.map&&!m.transparent&&o.geometry.index&&a.color&&a.color.itemSize===3&&!a.aL&&!Object.keys(o.userData).some(k=>k!=='noRay'))Q.push(o)});
      if(Q.length>1)for(const e of await Lod.far(Q,V,1/Math.tan(21*Math.PI/180)*.5*Math.max(1080,R.domElement.height),br)){e.push(e[1].map(o=>o.matrixWorld.clone()));F.push(e)}}
    /* les mates que de lluny s'amaguen (THIN amb distància) continuen a trossos */
    const th=new Map(THIN.map(e=>[e[0],e]));for(const o of GRASS){const e=th.get(o);if(e&&e[2])continue;const l=by.get(o.geometry);l?l.push(o):by.set(o.geometry,[o])}
    for(const l of by.values()){await br();const n=l.map(o=>{const e=th.get(o);if(!e)return o.count;const s=o.boundingSphere,d=Math.min(...V.map(q=>q.distanceTo(s.center)))-s.radius;return Math.ceil(e[1]*thinK(d))}),m=new THREE.InstancedMesh(Lod.lite(l[0].geometry),l[0].material,n.reduce((a,b)=>a+b,0));let k=0;
      m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(m.count*3),3);l.forEach((o,i)=>{m.instanceMatrix.array.set(o.instanceMatrix.array.subarray(0,n[i]*16),k*16);m.instanceColor.array.set(o.instanceColor.array.subarray(0,n[i]*3),k*3);k+=n[i]});m.computeBoundingSphere();m.receiveShadow=true;m.matrixAutoUpdate=false;F.push([m,l])}
    F.forEach(([m])=>{m.userData.noRay=1;G.add(m)});G.userData.noRay=1;root.add(G);this._farG=G},
  /* vista de la sortida (primeres tirades de tothom): la càmera hi va sempre pel mateix lloc, de p0 (focus) a p1 (diceShow), amb mitja illa de cara. Era la vista més pesada del joc.
     A la sala es pregunta a la gràfica quines peces fixes no hi ensenyen ni un punt (no es dibuixaran) i les altres s'uneixen (Lod.far), sense les cares d'esquena */
  async _mkInici(br){if(this._ini||!COVE)return;const THREE=T(),V=(x,y,z)=>new THREE.Vector3(x,y,z),P=PATH[0],o=V(P.x,0,P.z).normalize(),a=COVE.at(62,2),b=COVE.at(-18,8),up=V(0,1,0),
      p0=V(a.x,P.y+18,a.z),p1=V(P.x+o.x*55,P.y+15.5,P.z+o.z*55),l0=V(b.x,P.y+16.5,b.z),l1=V(P.x,P.y+11.5,P.z),sd=V(-o.z,0,o.x),K=[];
    for(let i=0;i<5;i++){const p=p0.clone().lerp(p1,i/4),l=l0.clone().lerp(l1,i/4);K.push([p,l]);if(i%4===0&&!this._hurry)for(const[x,y]of[[1.6,0],[-1.6,0],[0,1.6],[0,-1.6]])K.push([p.clone().addScaledVector(sd,x).addScaledVector(up,y),l])}
    /* peces que no es mouen mai: el decorat, la gespa, el terreny i el camí */
    const fix=new Set(GRASS);DECOR.traverse(q=>{if(q.isMesh&&!q.isSkinnedMesh&&!q.matrixAutoUpdate)fix.add(q)});
    ocean.traverse(q=>fix.add(q));for(const ch of root.children)if(ch!==this._farG&&Object.keys(ch.userData).join()==='noRay')ch.traverse(q=>{if(q.isMesh&&!q.isSkinnedMesh&&!Object.keys(q.userData).some(k=>k!=='noRay'))fix.add(q)});
    root.updateMatrixWorld(true);
    /* les que es poden moure sense anar lluny (ogre, trampes...): es pregunta per una capsa amb marge. Els vilatans, a cada punt de mira en un lloc diferent del seu passeig */
    const VL=[],cx=new Map(),bx=new THREE.Box3(),bg=new THREE.BoxGeometry(1,1,1),bm=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:THREE.DoubleSide}),Bx=new THREE.Group(),G0=this._farG,lluny=['bird','sail','fly','fish','boat','ember','sd','zzz','bubble'];
    const caixa=q=>{const u=q.userData;if(u.villager&&q.visible){VL.push(q);q.traverse(c=>{if(c.isMesh){fix.add(c);cx.set(c,[c,c.matrixWorld.clone(),6+(u.villager.len||0)*2,1])}});return}if(!q.visible||u.noLod||lluny.some(k=>k in u)||q===this._volW||q===G0||clouds.includes(q)||players.some(p=>p.g===q))return;
      if(q.isMesh&&!q.isSkinnedMesh&&!q.isInstancedMesh&&!fix.has(q)){if(!q.geometry.boundingBox)q.geometry.computeBoundingBox();bx.copy(q.geometry.boundingBox).applyMatrix4(q.matrixWorld);const m=3;bx.expandByScalar(m);
        const b=new THREE.Mesh(bg,bm);bx.getCenter(b.position);bx.getSize(b.scale);Bx.add(b);fix.add(b);cx.set(b,[q,q.matrixWorld.clone(),m])}
      for(const c of q.children)caixa(c)};caixa(root);root.add(Bx);Bx.updateMatrixWorld(true);
    const gl=R.getContext(),rb=R.renderBufferDirect,ac=R.autoClear,vis=new Set(),drawn=new Set(),pos=C.position.clone(),qt=C.quaternion.clone(),asp=C.aspect,fov=C.fov,lay=new Map(),W=innerWidth/innerHeight;let Q=null;
    const hide=()=>S.traverse(q=>{if((q.isMesh||q.isSprite||q.isPoints)&&!fix.has(q)&&q!==sky){lay.set(q,q.layers.mask);q.layers.mask&=~1}}),show=()=>{lay.forEach((m,q)=>q.layers.mask=m);lay.clear()};
    const back=()=>{show();R.renderBufferDirect=rb;R.autoClear=ac;C.position.copy(pos);C.quaternion.copy(qt);C.aspect=asp;C.fov=fov;C.updateProjectionMatrix();C.updateMatrixWorld();thinGrass(C.position)};
    C.position.copy(p0);this._farStep(); /* la mesura de la sala (_bench) deixa posada la vista general, que amaga les peces */
    let nk=0;try{for(const[p,l]of K){const f=Math.cos(Math.PI*(nk++*5%K.length)/(K.length-1));VL.forEach(q=>{const w=q.userData.villager;if(w.len){const x=w.x+Math.cos(w.a)*w.len*f,z=w.z+Math.sin(w.a)*w.len*f;q.position.set(x,H(x,z)+1,z)}q.updateMatrixWorld(true)});hide();C.position.copy(p);C.lookAt(l);C.aspect=W;C.fov=46;C.updateProjectionMatrix();C.updateMatrixWorld();thinGrass(p);R.shadowMap.needsUpdate=false;
        R.renderBufferDirect=function(cam,sc,g,m,q,gr){if(!Q||cam!==C||!fix.has(q))return rb.call(R,cam,sc,g,m,q,gr);const z=gl.createQuery();gl.beginQuery(gl.ANY_SAMPLES_PASSED,z);rb.call(R,cam,sc,g,m,q,gr);gl.endQuery(gl.ANY_SAMPLES_PASSED);Q.push([q,z])};
        R.render(S,C);Q=[];R.autoClear=false;R.render(S,C);const L=Q;Q=null;back();gl.flush();
        for(let n=0;L.length&&!gl.getQueryParameter(L[L.length-1][1],gl.QUERY_RESULT_AVAILABLE);n++){if(n>300)throw Error('sense resposta de la gràfica');await sleep(5)}
        for(const[q,z]of L){drawn.add(q);if(gl.getQueryParameter(z,gl.QUERY_RESULT))vis.add(q);gl.deleteQuery(z)}await br()}}finally{Q=null;back();root.remove(Bx);bg.dispose();bm.dispose()}
    const amb=[...drawn].filter(q=>!vis.has(q)),cap=amb.filter(q=>!cx.has(q)),mou=amb.filter(q=>cx.has(q)).map(q=>cx.get(q)),un=[...vis].filter(q=>{if(cx.has(q)||q===ocean||q.parent===ocean)return false;const m=q.material,t=q.geometry.attributes;return!q.isInstancedMesh&&q.receiveShadow&&!Array.isArray(m)&&!m.map&&!m.transparent&&m.vertexColors&&q.geometry.index&&t.color&&t.color.itemSize===3&&!t.sw&&!t.aL}),G=new THREE.Group(),pts=K.map(k=>k[0]);
    const U=await Lod.far(un,pts,1/Math.tan(21*Math.PI/180)*.5*Math.max(1080,R.domElement.height),br,pts);
    /* la gespa i les flors: juntes per forma i sense les mates que cauen fora de la imatge o que el terreny tapa */
    {const by=new Map(),th=new Map(THIN.map(e=>[e[0],e])),cs=K.map(([p,l])=>{const c=new THREE.PerspectiveCamera(48,W,1,3400);c.position.copy(p);c.lookAt(l);c.updateMatrixWorld();return new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse))}),M=new THREE.Matrix4(),sf=new THREE.Sphere(),v=V(0,0,0);
      for(const q of vis){const e=th.get(q);if(!GRASS.has(q)||e&&e[2])continue;const l=by.get(q.geometry);l?l.push(q):by.set(q.geometry,[q])}
      const tapa=(p,x,y,z)=>{for(let i=1;i<24;i++){const k=i/24;if(H(p.x+(x-p.x)*k,p.z+(z-p.z)*k)>p.y+(y-p.y)*k+1)return true}return false};
      for(const[g,L]of by){await br();if(L.length<2)continue;if(!g.boundingSphere)g.computeBoundingSphere();if(!g.boundingBox)g.computeBoundingBox();const A=[],B=[];
        for(const q of L){await br();const e=th.get(q),d=Math.min(...pts.map(p=>p.distanceTo(q.boundingSphere.center)))-q.boundingSphere.radius,n=e?Math.ceil(e[1]*thinK(d)):q.count;
          for(let i=0;i<n;i++){M.fromArray(q.instanceMatrix.array,i*16);sf.copy(g.boundingSphere).applyMatrix4(M);sf.radius+=2;const y=sf.center.y+sf.radius;v.copy(sf.center);
            if(!cs.some((c,j)=>c.intersectsSphere(sf)&&!tapa(pts[j],v.x,y,v.z)))continue;for(let j=0;j<16;j++)A.push(q.instanceMatrix.array[i*16+j]);if(q.instanceColor)for(let j=0;j<3;j++)B.push(q.instanceColor.array[i*3+j])}}
        const m=new THREE.InstancedMesh(g,L[0].material,A.length/16);m.instanceMatrix.array.set(A);if(B.length)m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(B),3);m.computeBoundingSphere();m.receiveShadow=L[0].receiveShadow;m.matrixAutoUpdate=false;U.push([m,L])}}
    U.forEach(e=>{e[0].userData.noRay=1;e.push(e[1].map(q=>q.matrixWorld.clone()));G.add(e[0])});G.userData.noRay=1;root.add(G);
    this._ini={G,U,cap,mou,p0,p1,l0,l1,W,on:false};
    /* un primer dibuix, perquè ja siguin a la gràfica */C.position.copy(p1);C.lookAt(l1);C.updateMatrixWorld();G.children.forEach(m=>m.frustumCulled=false);R.render(S,C);G.children.forEach(m=>m.frustumCulled=true);G.visible=false;back()},
  _iniStep(){const I=this._ini;if(!I)return;let on=false;if((this._w||'main')==='main'&&C.aspect<I.W*1.03&&C.position.distanceToSquared(I.p1)<400){
      const v=this._iv||(this._iv=[0,0,0].map(()=>new (T().Vector3)())),d=v[0].subVectors(I.p1,I.p0),t=Math.max(0,Math.min(1,v[1].subVectors(C.position,I.p0).dot(d)/d.lengthSq()));
      if(v[1].copy(I.p0).addScaledVector(d,t).distanceToSquared(C.position)<2.9){v[1].lerpVectors(I.l0,I.l1,t).sub(C.position).normalize();on=C.getWorldDirection(v[2]).dot(v[1])>.9988}}
    if(on===I.on)return;I.on=on;I.G.visible=on;
    for(const o of I.cap){o._in=on;Lod.seen(o)}
    for(const[o,M,m,vi]of I.mou){const a=o.matrixWorld.elements,b=M.elements,ok=on&&Math.hypot(a[12]-b[12],a[13]-b[13],a[14]-b[14])<m*.7;if(!!o._in!==ok){o._in=ok&&(vi?2:1);Lod.seen(o)}} /* si n'hi ha cap que ha canviat de lloc, es torna a dibuixar */
    const shown=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true};
    for(const[m,L,X]of I.U){const ok=on&&L.every((o,i)=>o.matrixWorld.equals(X[i])&&shown(o));m.visible=ok;for(const o of L)if(!!o._in!==ok){o._in=ok;Lod.seen(o)}}},
  _farStep(){const on=(this._w||'main')==='main'&&C.position.y>300&&Math.hypot(C.position.x,C.position.z)>440;this._farG.visible=on;if(on===!!this._farOn&&!(on&&this._fr%12===0))return;this._farOn=on;
    const shown=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true};
    for(const[m,L,X]of this._far){const ok=on&&(!X||L.every((o,i)=>o.matrixWorld.equals(X[i])&&shown(o)));m.visible=ok;for(const o of L)if(!!o._fa!==ok){o._fa=ok;Lod.seen(o)}}},
  /* peces que, des d'on és la càmera, no arriben a dos píxels: no es dibuixen (des de dalt n'hi ha centenars) */
  _tiny(){const THREE=T();if(!this._tn){const L=[],b=new THREE.Vector3();root.updateMatrixWorld(true);root.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||!o.frustumCulled)return;if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();
        const r=o.geometry.boundingSphere.radius*o.matrixWorld.getMaxScaleOnAxis();if(r<4)L.push([o,r])});this._tn=L;this._tv=b}
    const k=C.projectionMatrix.elements[5]*R.domElement.height*.5,v=this._tv,lim=this._farOn?4:this._lite?2.6:1.7;for(const[o,r]of this._tn){v.setFromMatrixPosition(o.matrixWorld);const y=r*k/v.distanceTo(C.position)<lim;if(y!==!!o._ty){o._ty=y;Lod.seen(o)}}},
  /* el que es veu ara mateix, per a la transició (vegeu iris a minigames.js). tapat: la transició ja l'ensenya en foto i no cal dibuixar a sota */
  foto(){if(!this.ready||(SHOW&&SHOW.on))return null;R.render(S,C);return R.domElement},
  _frame(now){if(this.paused||this.covered||this.tapat){this._ft=0;return}(this._rit||(this._rit=Lod.ritme(R)))(now);
    const dt=Math.min(.05,Math.max(0,(now-(this._ft||now))/1000)),t=this._t=(this._t||0)+dt;this._ft=now;
    if(SHOW&&SHOW.on){SHOW.frame(dt,C.aspect);return}
    OCEAN_T.value=t;this._fr=(this._fr||0)+1; /* les onades les mou la targeta gràfica (oceanWaves) */
    SWAY_T.value=t;FIRE.uT.value=t%600;if(FW.p&&FW.p.visible){FW.uT.value+=dt;FW.uH.value=R.domElement.height*R.base}
    fallTexs.forEach(f=>f.offset.y+=dt*1.8);
    /* llista d'objectes animats: es refà cada segon en lloc de recórrer tota l'escena cada fotograma */
    if(!this._animObjs||this._fr%60===1){const L=[];root.traverse(o=>{const u=o.userData;for(const k in u){L.push(o);break}});this._animObjs=L}
    this._animObjs.forEach(o=>{const u=o.userData;
      if(u.flag){const a=o.geometry.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i);a.setZ(i,Math.sin(x*.9+t*6)*(x+4)*.12)}a.needsUpdate=true}
      if(u.sway!==undefined)o.rotation.z=Math.sin(t*1.3+u.sway)*.03;
      if(u.tick&&this._w==='vol')u.tick(dt,t);
      if(u.flow){const q=o.material.map.offset;q.x+=dt*u.flow;q.y+=dt*u.flow*.6}
      if(u.foam)o.material.opacity=.95;
      if(u.glow!==undefined)o.traverse(m=>{if(m.material&&m.material.emissive)m.material.emissiveIntensity=1+Math.sin(t*2+u.glow)*.4});
      if(u.bob)o.position.y+=Math.sin(t*2)*.01;
      if(u.zzz){const z=u.zzz,k=(t*.35+z.ph)%1;o.position.set(z.x+k*4,z.y+k*9,z.z+k*2);o.material.opacity=k<.2?k*5:1-(k-.2)/.8;o.scale.setScalar(.6+k*.8);o.lookAt(C.position)}
      if(u.bird){const b=u.bird,a=t*b.sp+b.ph;o.position.set(b.cx+Math.cos(a)*b.r,b.h+Math.sin(t*.7+b.ph)*3,b.cz+Math.sin(a)*b.r);o.rotation.y=-a+(b.sp>0?0:Math.PI);const fl=Math.sin(t*6+b.ph)*.5;b.wl.rotation.z=fl;b.wr.rotation.z=-fl}
      if(u.fish){const f=u.fish,k=(t+f.ph)%9;if(k<1.2){const q=k/1.2;o.visible=true;o.position.set(f.x+Math.cos(f.d)*(q-.5)*8,-.4+Math.sin(q*Math.PI)*4,f.z+Math.sin(f.d)*(q-.5)*8);o.rotation.set(0,-f.d,Math.cos(q*Math.PI)*.9)}else o.visible=false}
      if(u.sail){const v=u.sail,a=t*v.sp+v.ph;o.position.set(Math.cos(a)*385*v.r,Math.sin(t*1.2+v.ph)*.4,Math.sin(a)*272*v.r);o.rotation.y=-a+(v.sp>0?Math.PI:0);o.rotation.z=Math.sin(t*.9+v.ph)*.05}
      if(u.fly){const f=u.fly;o.position.set(f.x+Math.sin(t*.5+f.ph)*4,f.y+Math.sin(t*1.7+f.ph)*.8,f.z+Math.cos(t*.4+f.ph)*4);o.rotation.y=t*.5+f.ph;const fl=Math.sin(t*14+f.ph)*1.1;f.l.rotation.y=fl;f.r.rotation.y=Math.PI-fl}
      if(u.villager){const v=u.villager,near=players.some(q=>q.g&&Math.hypot(q.g.position.x-o.position.x,q.g.position.z-o.position.z)<45);
        if(near){v.inner.position.y=Math.abs(Math.sin(t*7+v.ph))*1.1;v.inner.rotation.z=Math.sin(t*9+v.ph)*.1;limbs(v,Math.sin(t*7+v.ph)*.35,2.5+Math.sin(t*14+v.ph)*.35)}else /* aplaudeixen i salten quan hi passa un jugador */
        if(v.len){const k=Math.sin(t*.25+v.ph)*v.len,x=v.x+Math.cos(v.a)*k,z=v.z+Math.sin(v.a)*k;o.position.set(x,H(x,z),z);o.rotation.y=Math.atan2(Math.cos(v.a),Math.sin(v.a))+(Math.cos(t*.25+v.ph)<0?Math.PI:0);v.inner.position.y=Math.abs(Math.sin(t*5+v.ph))*.14;v.inner.rotation.z=0;limbs(v,Math.sin(t*5+v.ph),0)}else{v.inner.position.y=0;v.inner.rotation.z=Math.sin(t*1.5+v.ph)*.035;limbs(v,0,0);v.arms[1].rotation.x=-.25-Math.sin(t*1.1+v.ph)*.2}}
      if(u.ember!==undefined){o.position.y+=dt*(6+u.ember*8);if(o.position.y>110)o.position.y=0}
      if(u.rope)o.rotation.z=Math.sin(t*1.5)*.15;
      if(u.ripple!==undefined){const k=(t*.45+u.ripple)%1;o.scale.setScalar(1+k*.7);o.material.opacity=.5*(1-k)}
      if(u.bubble!==undefined){const k=((t*.6+u.bubble)%2)/2;o.position.y=-1+k*3;o.scale.setScalar(k<.85?1:Math.max(.01,(1-k)*6.6))}
      if(u.boat){o.position.x=460*Math.cos(t*.02);o.position.z=345*Math.sin(t*.02);o.rotation.y=-t*.03;o.position.y=Math.sin(t*1.4)*.5}
    });
    smokes.forEach(s=>{s.userData.t=(s.userData.t+dt*.12)%1;const k=s.userData.t;s.position.set(VC.x+Math.sin(k*5+s.id)*4+k*10,H(VC.x,VC.z)+6+k*45,VC.z+Math.cos(k*4+s.id)*4);s.scale.setScalar(.6+k*2.4);s.material.opacity=.7*(1-k)});
    clouds.forEach((c,i)=>{c.position.x+=dt*(2+i*.3);if(c.position.x>650)c.position.x=-650;/* si la càmera hi passa a prop, el núvol s'esvaeix: si no, tapava mitja pantalla */const o=.92*Math.max(0,Math.min(1,(c.position.distanceTo(C.position)-150)/130)),m=c.children[0].material;if(m.opacity!==o){m.opacity=o;c.visible=o>.01}});
    if(POP)POP.tick(dt,t);
    if(LIANA){LIANA.tick(dt,t,this._fr<5||this._castCull(LIANA.vine,C));this._cn=-1} /* _cn: la càmera encara s'ha de moure; les ombres la tornen a mirar */
    if(window.Ball){Ball.tic(dt,this);if(this._fr%24===0&&window.Game&&Game.emoTic)Game.emoTic()}
    players.forEach(q=>{if(q.ring)q.ring.material.opacity=q===active?.7+Math.sin(t*6)*.3:0;if(q.mii)q.mii.update(C,t)});
    if(cam.mode==='orbitAt'){cam.oa+=dt*cam.os;cam.tpos.set(cam.oc.x+Math.cos(cam.oa)*cam.od,cam.oc.y+cam.oh,cam.oc.z+Math.sin(cam.oa)*cam.od);cam.tlook.set(cam.oc.x,cam.oc.y+6,cam.oc.z)}
    for(let i=parts.length-1;i>=0;i--){const q=parts[i];q.life-=dt;q.m.position.addScaledVector(q.v,dt);q.v.y-=q.g*dt;q.m.material.opacity=Math.max(0,q.life/q.l0);if(q.grow)q.m.scale.multiplyScalar(1+dt*q.grow);if(q.life<=0){root.remove(q.m);if(q.m.geometry===this._bitG&&BITS.length<200)BITS.push(q.m);parts.splice(i,1)}}
    if(cam.mode==='over'){cam.orbit+=dt*.05;cam.tpos.set(Math.cos(cam.orbit)*560,340,Math.sin(cam.orbit)*470);cam.tlook.set(0,10,0)}
    /* vol (canvi de torn i daus): durada fixa, arrenca i frena suau; si algú altre mou la càmera, es deixa córrer */
    const w=cam.fly;if(w&&(cam.mode!=='follow'||!cam.tpos.equals(w.p1)||!cam.tlook.equals(w.l1)))cam.fly=null;
    if(cam.fly){const u=Math.min(1,Math.max(0,now-w.t0)/w.ms),e=u*u*u*(u*(u*6-15)+10);this._around(cam.pos,w.p0,w.p1,e);this._around(cam.look,w.l0,w.l1,e);cam.pos.y+=w.up*Math.sin(e*Math.PI);if(u>=1)cam.fly=null}
    else{const k=1-Math.pow(.025,dt);cam.pos.lerp(cam.tpos,k);cam.look.lerp(cam.tlook,k)}
    /* que la muntanya no tapi mai la càmera: si el terreny talla la línia de visió, la pugem */
    {let lift=0;if(cam.pos.x<1500&&HG){for(let s2=.25;s2<=1.001;s2+=.125){const x=cam.look.x+(cam.pos.x-cam.look.x)*s2,z=cam.look.z+(cam.pos.z-cam.look.z)*s2,y=cam.look.y+(cam.pos.y-cam.look.y)*s2,need=H(x,z)+6-y;if(need>0)lift=Math.max(lift,need/s2)}}
     cam.lift=(cam.lift||0)+(lift-(cam.lift||0))*Math.min(1,dt*5)}
    C.position.copy(cam.pos);C.position.y+=cam.lift;this._cp.copy(C.position);if(cam.shake>0){cam.shake=Math.max(0,cam.shake-dt*2.2);C.position.x+=Math.sin(t*41)*cam.shake*1.5;C.position.y+=Math.sin(t*53+1)*cam.shake*1.5}C.lookAt(cam.look);this._farStep();this._iniStep();if(this._fr%6===0){thinGrass(C.position);this._tiny()}
    this.tune('b',()=>R.setPixelRatio(this.pr()));
    if((this._w||'main')==='main')this._hill.step(this._cp);else this._hill.off();
    const wd=this._w||'main',was=this._fw;this._fw=wd;/* a la vista general les ombres que es mouen són de pocs píxels: n'hi ha prou de tant en tant */if(wd==='main'&&was!=='vol'&&(this._fr<5||this._fr%(this._farOn?6:(animating?1:2)*(this._lite?2:1))===0))R.shadowMap.needsUpdate=true; /* el sol no arriba dins del volcà; i en sortir-ne, un fotograma després, que les llums de dins ja no comptin */R.render(S,C);
  },
  /* el jugador es veu a la meitat dreta de la pantalla? */
  dreta(p){return p.g.position.clone().project(C).x>0},
  slot(p){
    if(p.stake&&STAKE&&p.pos===STAKE.tile)return {x:STAKE.spot.x,y:STAKE.spot.y,z:STAKE.spot.z};
    if(!p.pos&&POP&&!(active&&active.g===p.g)){const q=POP.arms[popLloc(p)].S;return{x:q.x,y:q.y,z:q.z}} /* a l'inici cadascú s'espera al seu tentacle; a la casella només hi ha qui juga */
    const here=players.filter(q=>q.g===p.g||p.pos&&q.pos===p.pos&&!q.inV&&!(q.stake&&q.pos===(STAKE&&STAKE.tile))),n=here.length,P=PATH[p.pos];
    if(n<2)return {x:P.x,y:P.y+.5,z:P.z};
    const a=this._ang(here,p,Math.atan2(P.z,P.x)),rr=3.4+Math.max(0,n-4)*.6;return {x:P.x+Math.cos(a)*rr,y:P.y+.5,z:P.z+Math.sin(a)*rr};
  },
  /* angle de cadascú en una casella compartida: qui juga va davant de tot, de cara a la càmera (angle a0), i els altres en arc al darrere */
  _ang(here,p,a0){const n=here.length,ai=active?here.findIndex(q=>q.g===active.g):-1,k=here.findIndex(q=>q.g===p.g);if(ai<0)return k/n*Math.PI*2;const j=(k-ai+n)%n;return j?a0+(n===2?2.2:1.25+(j-1)/(n-2)*3.78):a0},
  vslot(p){const here=players.filter(q=>q.inV&&q.inV.step===p.inV.step),n=here.length,P=VTILES[Math.min(8,p.inV.step)];if(n<2)return{x:P.x,y:P.y,z:P.z};const a=this._ang(here,p,P.a+.42);return{x:P.x+Math.cos(a)*2.4,y:P.y,z:P.z+Math.sin(a)*2.4}},
  place(){players.forEach(p=>{if(p.spr.bound&&!(p.stake&&p.pos===STAKE.tile))STAKE.bind(p,0);const s=p.inV?this.vslot(p):this.slot(p);p.g.position.set(s.x,s.y,s.z);p.g.rotation.set(0,0,0);p.spr.material.rotation=0})},
  /* la càmera volta amb qui juga, des de la paret i amb el cíclope al fons */
  focusVolcano(snap){if(this._world('vol'))snap=true;const p=active&&active.inV?active:players.find(q=>q.inV),V=VTILES[Math.min(8,p?p.inV.step:0)],a=V.a+.42,y=V.y;cam.mode='follow';cam.tpos.set(VI.x+Math.cos(a)*112,y+36,VI.z+Math.sin(a)*112);cam.tlook.set(VI.x+Math.cos(V.a)*34,y+7,VI.z+Math.sin(V.a)*34);if(snap){cam.pos.copy(cam.tpos);cam.look.copy(cam.tlook)}},
  async toVolcano(p){
    const THREE=T(),a=p.g.position.clone();await this.cine(1);
    const flash=new THREE.PointLight(0xffd166,300,50);flash.position.copy(a);root.add(flash);this.focus(p,.8);
    await anim(300,k=>{flash.intensity=300*(1-k)});root.remove(flash);
    const top=new THREE.Vector3(VC.x,H(VC.x,VC.z)+12,VC.z);
    cam.mode='follow';cam.tpos.set(a.x*.6+80,140,a.z*.6+80);cam.tlook.set(a.x*.4,40,a.z*.4);
    await anim(1800,k=>{const e=ease(k);p.g.position.set(a.x+(top.x-a.x)*e,a.y+(top.y-a.y)*e+Math.sin(k*Math.PI)*70,a.z+(top.z-a.z)*e);p.spr.material.rotation=k*Math.PI*4});
    p.spr.material.rotation=0;
    await this.fade(1);
    this.focusVolcano(true);
    const s=this.vslot(p);p.g.position.set(s.x,s.y+90,s.z);
    await this.fade(0);
    await anim(1100,k=>{p.g.position.y=s.y+90*(1-k*k);p.spr.material.rotation=Math.sin(k*20)*.3});
    cam.shake=1;this.place();await this.cine(0);
  },
  async vHop(p,step){
    this.focusVolcano();
    while(p.inV.step<step){const a=p.g.position.clone();p.inV.step++;this.focusVolcano();const b=this.vslot(p);
      await anim(430,k=>{const e=ease(k);p.g.position.set(a.x+(b.x-a.x)*e,a.y+(b.y-a.y)*e+Math.sin(k*Math.PI)*5,a.z+(b.z-a.z)*e)});this._vSink(p)}
    this.place();
  },
  /* la pedra s'enfonsa una mica quan hi cauen, i torna; qui hi és a sobre, també */
  _vSink(p){const V=VTILES[Math.min(8,p.inV.step)];return anim(320,k=>{const d=-Math.sin(k*Math.PI)*1.1*(1-k*.4);V.s.position.y=k<1?d:0;players.forEach(q=>{if(q.inV&&VTILES[Math.min(8,q.inV.step)]===V&&(q!==p||p.g.position.y<V.y+.6))q.g.position.y=V.y+(k<1?d:0)})})},
  /* no ha caigut en una sortida: el cíclope se'l mira, el saluda content i segueix amb el bany */
  async volPeek(p){const G=CICLOP;if(!G||!p.inV)return;G.eg=p.g.position;G.mode='adeu';await anim(1400,k=>{G.mo=.5+.5*Math.sin(k*Math.PI)});G.mo=.5;G.mode='';G.eg=null;await sleep(150)},
  /* SORTIDA, uns 4 s: el cíclope agafa aire i s'infla mentre el jugador s'agafa a la roca, atxim! surt disparat cap a la càmera,
     i un raig de lava el treu de l'avenc fins al camí estret, amb el cul fumejant */
  async fromVolcano(p){
    const THREE=T(),V=(x,y,z)=>new THREE.Vector3(x,y,z),sm=k=>{k=Math.max(0,Math.min(1,k));return k*k*(3-2*k)},play=n=>window.Sfx&&Sfx.play(n),sp=p.spr,W0=17*368/1160,a=p.g.position.clone(),G=CICLOP,X=kept('gun'),yk=sp.k||1;
    const u=V(a.x-VI.x,0,a.z-VI.z).normalize(),t=V(-u.z,0,u.x),set=(c,l)=>{cam.pos.copy(c);cam.look.copy(l);cam.tpos.copy(c);cam.tlook.copy(l)},mates=players.filter(q=>q!==p&&q.inV&&q.inV.step===p.inV.step);
    const c0=cam.pos.clone(),l0=cam.look.clone(),c1=V(a.x+u.x*34+t.x*13,a.y+15,a.z+u.z*34+t.z*13),l1=V(a.x-u.x*22-t.x*2,a.y+14,a.z-u.z*22-t.z*2);
    mates.forEach((q,i)=>q.g.position.addScaledVector(t,-2.6-i*3));
    /* 1. s'infla i xucla l'aire: el jugador, agafat a la roca, tremola i les espurnes li van cap a la boca */
    cam.mode='follow';G.mode='atxim';G.at=a;this.pose(p,'sad',0);let n=0;const yF=Math.atan2(c1.x-a.x,c1.z-a.z);
    await anim(820,k=>{const e=sm(k);G.tilt=-.26*e;G.puff=2.6*e;G.mo=.6*e;G.head.scale.setScalar(1+.2*e+.012*Math.sin(k*60)*e);sp.face=yF;sp.act={kind:'slide',side:1,w:e,h:0,tilt:-.5*e};
      p.g.position.set(a.x-u.x*2.2*e+t.x*Math.sin(k*75)*.16,a.y,a.z-u.z*2.2*e+t.z*Math.sin(k*75)*.16);
      if(k*12>n){n++;const h=Math.random()*5-2.5,q=V(a.x+t.x*h*3,a.y+3+Math.random()*9,a.z+t.z*h*3);this.burst(q.x,q.y,q.z,{n:1,col:0xffd9a0,speed:0,g:0,size:.35,life:.5});const b=parts[parts.length-1],m=G.head.localToWorld(G.face.clone()).sub(q);b.v.copy(m.multiplyScalar(1.7))}
      set(c0.clone().lerp(c1,sm(k*1.5)),l0.clone().lerp(l1,sm(k*1.5)))});
    await anim(150,()=>set(c1,l1));
    /* 2. atxim! */
    play('atxim');cam.shake=1.6;const f=G.head.localToWorld(G.face.clone()),b0=p.g.position.clone(),e1=c1.clone().add(V(0,3.5-8*yk,0)).addScaledVector(u,-7);
    this.burst(f.x,f.y,f.z,{n:26,cols:[0xffffff,0xffe9c9,0xd8f0ff],speed:17,g:0,size:1.7,life:.6,grow:2});parts.slice(-26).forEach((q,i)=>{const w=26+i*3.2;q.v.x+=u.x*w;q.v.z+=u.z*w;q.v.y-=w*.28});this._wave(b0.x,b0.y+.6,b0.z,0xffffff,12,300);
    anim(170,k=>{G.tilt=-.26+.5*k;G.puff=2.6-3.6*k;G.mo=.6+.4*k;G.head.scale.setScalar(1.2-.28*k)}).then(()=>anim(500,k=>{const e=ease(k);G.tilt=.24*(1-e);G.puff=-1*(1-e);G.mo=1-.5*e;G.head.scale.setScalar(.92+.08*e)}));
    sp.act=null;
    await anim(430,k=>{const e=k*k*.45+k*.55;p.g.position.lerpVectors(b0,e1,e);p.g.position.y+=Math.sin(k*Math.PI)*7;sp.material.rotation=k*Math.PI*2;sp.air=.6+.4*Math.sin(k*30);set(c1,l1);if(k>.72&&n>=0){n=-1;this._flash(1,110)}});
    await sleep(40);sp.material.rotation=0;G.mode='';G.at=null;G.tilt=G.puff=0;G.mo=.5;G.head.scale.setScalar(1);
    /* 3. a fora: la lava de l'avenc s'infla i un raig el treu enlaire */
    p.inV=null;this._world('main');const s=PATH[p.pos],S0=V(s.x,s.y+.5,s.z); /* al mig de la casella: els companys s'aparten */
    if(!TRAP){p.g.position.copy(S0);sp.air=0;delete sp.face;await this._flash(0,200);this.place();return}
    const o=TRAP.out,L=TRAP.lava,sd=this._ledSide(),J=V(S0.x+o.x*17,L.y,S0.z+o.z*17),cs=(y,d,w)=>V(J.x+sd.x*(d||26)+o.x*(w||0),y,J.z+sd.z*(d||26)+o.z*(w||0));this._ledMates(p);
    root.add(X.g);const j=X.jet,tl=X.tail;j.visible=true;j.scale.set(1,1,1);const top=y=>{j.position.set(J.x,y-61,J.z);p.g.position.set(J.x,y-.6,J.z)};top(L.y-6);delete sp.face;this.pose(p,'');
    const boil=(q,v)=>this.burst(J.x,L.y+1,J.z,{n:q,cols:[0xff3d00,0xff8a1a,0xffd25a],speed:v,up:1,g:34,size:1.3,life:.9});
    set(cs(L.y+19),V(J.x,L.y+6,J.z));this._flash(0,160);play('rumble');cam.shake=.8;let bb=0;
    await anim(300,k=>{top(L.y-6+4*k);if(k*3>bb){bb++;boil(6,14)}set(cs(L.y+19),V(J.x,L.y+6,J.z))});
    play('crash');play('whoosh');cam.shake=1.5;boil(30,36);X.crown.visible=true;const yT=S0.y+15;
    anim(620,k=>{const c=X.crown;c.position.set(J.x,L.y-.3,J.z);c.scale.set(5+7*k,Math.max(.01,Math.sin(Math.min(1,k*1.05)*Math.PI)*10),5+7*k)}).then(()=>X.crown.visible=false);
    await anim(780,k=>{const e=1-Math.pow(1-k,2.6),y=L.y-2+(yT-L.y+2)*e+Math.sin(k*26)*.5*k;top(y);sp.air=.7+.3*Math.sin(k*40);sp.material.rotation=Math.sin(k*17)*.28;const w=1+.05*Math.sin(k*44);j.scale.set(w,1,w);if(k*7>bb-3){bb++;this.burst(J.x,y-2,J.z,{n:3,cols:[0xff5a10,0xffb02a],speed:15,g:30,size:.9,life:.7})}
      const q=sm(k);set(cs(L.y+19+(yT-L.y-10)*q,26+9*q,13*q),V(J.x-o.x*7*q,L.y+6+(yT-L.y-1)*q,J.z-o.z*7*q))});
    /* 4. salta del raig al camí mentre la lava torna avall */
    const r0=p.g.position.clone(),c4=cam.pos.clone(),l4=cam.look.clone(),c5=V(S0.x+sd.x*24+o.x*22,S0.y+12,S0.z+sd.z*24+o.z*22),l5=V(S0.x,S0.y+7,S0.z);tl.visible=true;play('whoosh');
    const smk=v=>{const u=V(cam.pos.z-cam.look.z,0,cam.look.x-cam.pos.x).normalize();tl.position.copy(p.g.position).addScaledVector(u,2.5*yk);tl.position.y+=3.2*yk;tl.scale.setScalar(.95*v)};
    anim(560,k=>{j.position.y=r0.y-61-(r0.y-L.y+4)*k*k}).then(()=>{j.visible=false;boil(8,16)});
    await anim(520,k=>{p.g.position.lerpVectors(r0,S0,k);p.g.position.y+=4*k*(1-k)*7;sp.air=1-k*k;sp.material.rotation=-Math.PI*2*sm(k);smk(1);set(c4.clone().lerp(c5,sm(k)),l4.clone().lerp(l5,sm(k)))});
    sp.air=0;sp.material.rotation=0;p.g.position.copy(S0);play('land');cam.shake=.9;this._wave(S0.x,S0.y+.3,S0.z,0xffffff,9,280);this.burst(S0.x,S0.y+.8,S0.z,{n:14,col:0xd9c7a0,speed:12,up:1,g:6,size:1.1,life:.6,grow:.8});this.pose(p,'win',700);
    await anim(620,k=>{const b=Math.sin(Math.min(1,k*2.6)*Math.PI);sp.scale.set(W0*(1+.22*b),17*(1-.24*b),1);smk(1-sm(k*1.4-.4)*.95);set(c5,l5)});sp.scale.set(W0,17,1);
    tl.visible=false;tl.scale.setScalar(1);root.remove(X.g);this.place();this.focus(p,.8);
  },
  /* de quin costat del camí estret es mira: cap a la casella següent, que l'altra banda és el túnel */
  _ledSide(){const l=Math.hypot(TRAP.b.x-TRAP.a.x,TRAP.b.z-TRAP.a.z)||1;return new (T().Vector3)((TRAP.b.x-TRAP.a.x)/l,0,(TRAP.b.z-TRAP.a.z)/l)},
  /* els companys de casella fan lloc pel camí, a l'altra banda de la càmera */
  _ledMates(p){const P=PATH[p.pos],sd=this._ledSide();players.filter(q=>q!==p&&q.pos===p.pos&&!q.inV&&!q.stake).forEach((q,i)=>{const d=13+i*7,x=P.x-sd.x*d,z=P.z-sd.z*d;q.g.position.set(x,Math.max(P.y-4,H(x,z))+.4,z)})},
  _ledShot(P){const sd=this._ledSide(),o=TRAP.out,V=T().Vector3;return[new V(P.x+sd.x*27+o.x*10,P.y+10,P.z+sd.z*27+o.z*10),new V(P.x-o.x*6.5,P.y+6.2,P.z-o.z*6.5)]},
  cannonCam(p){if(!TRAP)return;this._world('main');const m=TRAP.mo;m.soot(0);m.cry.visible=false;const T0=PATH[p.pos];p.g.position.set(T0.x,T0.y+.5,T0.z);const P=p.g.position.clone(),[c,l]=this._ledShot(P);this._ledMates(p);cam.mode='follow';cam.tpos.copy(c);cam.tlook.copy(l);
    p.spr.face=Math.atan2(cam.tpos.x-P.x-TRAP.out.x*14,cam.tpos.z-P.z-TRAP.out.z*14)},
  /* el que comparteixen el tret i el tret fallit: metxa encesa, canó inflat i postures del baby ogre */
  _gun(p){const THREE=T(),V=(x,y,z)=>new THREE.Vector3(x,y,z),sm=k=>{k=Math.max(0,Math.min(1,k));return k*k*(3-2*k)},X=kept('gun'),c=TRAP.cn,m=TRAP.mo,o=TRAP.out,s0=1.15,c0=c.position.clone(),a0=opGet(m),pz=m.paciZ||4.25;root.add(X.g);
    const mz=c0.clone().addScaledVector(V(o.x,0,o.z),8.4);mz.y+=4.7;const sd=this._ledSide(),br=V(c0.x+o.x*3+sd.x*6,c0.y+9,c0.z+o.z*3+sd.z*6),P=p.g.position.clone(),[c1,l1]=this._ledShot(P),set=(q,l)=>{cam.pos.copy(q);cam.look.copy(l);cam.tpos.copy(q);cam.tlook.copy(l)};
    const swell=(e,w)=>{c.scale.set(s0*(1+.2*e+w),s0*(1+.13*e-w),s0*(1-.12*e));c.position.set(c0.x-o.x*1.5*e,c0.y,c0.z-o.z*1.5*e)},fuse=k=>{const q=TRAP.spark;q.visible=true;q.scale.setScalar(1+Math.sin(k*50)*.5);q.position.y=8-k*1.7;if(k*8>(fuse.n||0)){fuse.n=(fuse.n||0)+1;const g=q.getWorldPosition(V(0,0,0));TRAP.cn.parent.localToWorld(V(0,0,0));this.burst(g.x,g.y,g.z,{n:2,cols:[0xffe27a,0xff8a1a],speed:9,g:16,size:.32,life:.3})}};
    const boom=(at,z)=>{X.big.position.copy(at).addScaledVector(sd,2.5);X.big.visible=true;anim(300,k=>X.big.scale.setScalar(Math.max(.01,z*(k<.1?.6+k*4:1-(k-.1)/.9)))).then(()=>X.big.visible=false);
      X.smoke.position.copy(at);X.smoke.visible=true;anim(1500,k=>X.smoke.scale.setScalar(Math.max(.01,z*Math.min(1,k*6)*(1-sm((k-.55)/.45))))).then(()=>X.smoke.visible=false)};
    const end=()=>{c.scale.setScalar(s0);c.position.copy(c0);opSet(m,a0);m.body.position.y=0;m.body.rotation.x=m.head.rotation.x=m.head.rotation.y=0;TRAP.spark.visible=false;m.paci.position.set(0,-1.4,pz);m.paci.rotation.set(0,0,0);m.cry.visible=false;m.legs.forEach(q=>q.rotation.x=-1.15)};
    return{V,sm,X,c,m,o,c0,a0,pz,mz,br,P,c1,l1,set,swell,fuse,boom,end}},
  /* ha perdut: vol disparar igualment, però el canó fa pffff i li peta a la cara. Negre de sutge i amb el xumet penjant, fa una rebequeria */
  async cannonSulk(p){if(!TRAP)return;const A=this._gun(p),{V,sm,X,c,m,o,c0,pz,mz,br,c1,l1,set,swell,fuse,boom}=A,play=n=>window.Sfx&&Sfx.play(n);cam.mode='follow';
    const l2=l1.clone().lerp(V(c0.x,c0.y+9,c0.z),.25).add(V(0,1.2,0)),c2=c1.clone().lerp(l2,-.04),s0=cam.pos.clone(),q0=cam.look.clone();opTo(m,[-2.6,-.2,-2.6,-.2,0],200);
    await anim(480,k=>{fuse(k);m.body.position.y=Math.abs(Math.sin(k*15))*1.2;m.paci.position.z=pz+Math.abs(Math.sin(k*30))*.4;set(s0.clone().lerp(c1,sm(k*1.6)),q0.clone().lerp(l1,sm(k*1.6)))});
    TRAP.spark.visible=false;play('rumble');opTo(m,[-1.2,-.6,-1.2,-.6,0],220);let n=0;
    await anim(520,k=>{const e=sm(k);swell(e*1.25,Math.sin(k*60)*.035*e);m.body.position.y=0;m.body.rotation.x=.42*sm(k*1.6);m.head.rotation.x=.3*sm(k*1.6);if(k*4>n){n++;this.burst(mz.x,mz.y,mz.z,{n:3,col:0xc9c9d2,speed:3,g:-4,size:.8,life:.6,grow:1})}set(c1.clone().lerp(c2,e),l1.clone().lerp(l2,e))});
    play('crash');cam.shake=1.4;boom(br,1.35);m.soot(1);this.burst(br.x,br.y,br.z,{n:16,cols:[0x3a3436,0x5a5254,0x8a8286],speed:17,g:3,size:1.1,life:.7,grow:1.2});this.pose(p,'win',1400);
    await anim(170,k=>{swell(-.9*(1-k),0);c.position.y=c0.y+Math.sin(k*Math.PI)*1.6;m.body.rotation.x=.42-.75*k;m.head.rotation.x=-.2*k;set(c2,l2)});c.position.copy(c0);
    /* xumet penjant, parpelleja un moment quiet... i a plorar */
    m.paci.position.set(.9,-4.1,3.6);m.paci.rotation.set(.9,0,.5);await anim(230,k=>{swell(0,0);m.body.rotation.x=-.33*(1-k);m.head.rotation.x=-.2*(1-k);set(c2,l2)});m.cry.visible=true;play('bad');n=0;
    await anim(950,k=>{const t=k*Math.PI*7,s=Math.sin(t);opSet(m,[-1.5-.9*s,-.7,-1.5+.9*s,-.7,0]);m.legs.forEach((q,i)=>q.rotation.x=-1.15+(i?-1:1)*.5*s);m.body.position.y=Math.abs(s)*.9;m.head.rotation.x=-.28;m.head.rotation.y=.16*Math.sin(t*.5);m.cry.scale.setScalar(.85+.2*Math.abs(Math.cos(t)));m.paci.rotation.z=.5+.3*s;
      if(k*9>n){n++;m.head.updateWorldMatrix(true,false);for(const q of[-1,1]){const g=m.head.localToWorld(V(q*2.6,.8,4.2));this.burst(g.x,g.y,g.z,{n:1,col:0x7fd0ff,speed:1,g:22,size:.42,life:.6});const b=parts[parts.length-1].v,x=-o.z*q,z=o.x*q;b.set(-x*7+o.x*4,9,-z*7+o.z*4)}}set(c2,l2)});
    A.end();m.cry.scale.setScalar(1);X.smoke.visible=false;delete p.spr.face;root.remove(X.g);this.place()},
  /* ÀLIGA, uns 4 s: ve de cara en picat, frena amb les ales obertes, agafa el jugador per les mans i se l'enduu volant fins a la casella.
     Sempre es mira de davant i de sota: així les ales queden als costats i mai el tapen */
  async eagle(p,to){
    const THREE=T(),V=(x,y,z)=>new THREE.Vector3(x,y,z),from=p.pos,a=p.g.position.clone(),s=p.spr,play=(n,o)=>window.Sfx&&Sfx.play(n,o);p.pos=to;const b=this.slot(p);p.pos=from;
    const E=kept('eagle'),G=E.g,k0=(s.k||1)*5.4,SC=1.3;root.add(G);cam.mode='follow';
    const N=PATH[from+1],fl=V(N.x-a.x,0,N.z-a.z).normalize(),sd=V(-fl.z,0,fl.x);if(sd.x*(a.x-VC.x)+sd.z*(a.z-VC.z)<0)sd.negate(); /* sd: cap al mar */
    const set=(c,l)=>{cam.pos.copy(c);cam.pos.y=Math.max(c.y,H(c.x,c.z)+3.5);cam.look.copy(l);cam.tpos.copy(cam.pos);cam.tlook.copy(l)};
    /* ales: el braç mana i la mà el segueix amb retard */
    const flap=(t,amp,off)=>E.wings.forEach((w,i)=>{const q=i?1:-1;w.rotation.z=q*(Math.sin(t)*amp+(off||0));w.rotation.x=-Math.cos(t)*amp*.22;E.tips[i].rotation.z=q*(Math.sin(t-1)*amp*.95-.08+(off||0)*.25)});
    /* on són les mans del jugador, per posar-hi les urpes. Cada personatge té les seves mides */
    const GR=2.45,A=s.arms,sh=A?A[0].position:{x:.25,y:.93},hx=(Math.abs(sh.x)+.47*Math.sin(Math.PI-GR))*k0,hy=(sh.y+.47*Math.cos(Math.PI-GR))*k0,LL=Math.max(1.15,(k0*1.72-hy+8)/(6*SC)),sp=Math.asin(Math.max(0,Math.min(.6,(hx/SC-1.2)/(5.8*LL)))),HO=(1.9+5.6*LL*Math.cos(sp))*SC+hy;
    const claw=(k,q)=>E.legs.forEach((l,i)=>{l.rotation.set(-.95*(1-k)*(q||0),0,(i?1:-1)*sp*k);l.scale.set(1,.55+(LL-.55)*k,1)});
    const hang=()=>{p.g.position.set(G.position.x+fl.x*1.3,G.position.y-HO,G.position.z+fl.z*1.3)};
    const HG=HO+1,hv=V(a.x,a.y+HG,a.z),st=V(a.x-fl.x*125,a.y+74,a.z-fl.z*125),ct=V(a.x-fl.x*34,a.y+HG-7,a.z-fl.z*34),bz=k=>V(0,0,0).addScaledVector(st,(1-k)*(1-k)).addScaledVector(ct,2*k*(1-k)).addScaledVector(hv,k*k);
    const c0=cam.pos.clone(),l0=cam.look.clone(),c1=V(a.x+fl.x*44+sd.x*17,a.y+13,a.z+fl.z*44+sd.z*17),l1=V(a.x,a.y+15,a.z),yF=Math.atan2(fl.x,fl.z);
    try{
      /* 1. ve en picat des de darrere, de cara a nosaltres, xisclant; el jugador se la mira i s'ajup */
      play('whoosh');set(c1,l1);let up=0;this.pose(p,'sad');claw(0,0);
      await anim(950,k=>{const u=k<.8?k*1.08:.864+(k-.8)*.68,q=bz(u),n=bz(Math.min(1,u+.03));G.position.copy(q);const br=Math.max(0,(k-.72)/.28);if(br<=0)G.lookAt(n);else{G.rotation.set(0,yF,0);G.rotateX(-.5*Math.sin(br*Math.PI*.6))}
        if(k<.72){flap(0,.0,.12+Math.sin(k*40)*.04);E.wings.forEach((w,i)=>w.rotation.y=(i?1:-1)*.42*(1-Math.max(0,(k-.5)/.22)))}else{E.wings.forEach(w=>w.rotation.y=0);flap(br*7,.42,.3)}
        E.jaw.rotation.x=k>.18&&k<.62?.62*Math.sin((k-.18)/.44*Math.PI):0;E.hd.rotation.x=.25*(1-br);claw(0,Math.max(0,(k-.5)*2));
        s.scale.y=17*(1-.14*Math.sin(Math.min(1,k*1.3)*Math.PI));cam.shake=Math.max(cam.shake,.35*Math.max(0,k-.6));set(c1.clone().addScaledVector(fl,k*3),l1.clone().add(V(0,(1-k)*3+k*3,0)));
        if(k>.75&&!up){up=1;this.pose(p,'win');this.burst(a.x,a.y+1,a.z,{n:8,col:0xe9dcb8,speed:14,g:4,size:.8,life:.5,grow:1})}});
      /* 2. salta, l'àliga l'agafa per les mans i s'enfonsa amb el pes */
      s.scale.set(17*368/1160,17,1);s.grip=GR;s.face=yF;play('hop');const f0=G.position.clone();
      await anim(210,k=>{const e=ease(k);s.air=1-k;s.hang=.3*k;G.position.lerpVectors(f0,hv,e);G.rotation.set(0,yF,0);G.rotateX(-.45*(1-k));claw(e,1-e);const y=G.position.y-HO;p.g.position.set(a.x+fl.x*1.3*e,a.y+(y-a.y)*e,a.z+fl.z*1.3*e);flap(7+k*2,.4,.3)});
      s.air=0;play('tick');const c2=cam.pos.clone(),l2=cam.look.clone();
      await anim(170,k=>{G.position.y=hv.y-Math.sin(k*Math.PI)*2.4;claw(1);hang();s.hang=.3+.4*Math.sin(k*Math.PI);flap(9+k*2.4,.55,.25)});
      /* 3. vola seguint el camí, amb la càmera al davant */
      const pts=[];for(let i=from;i<=to;i++){const q=PATH[i];pts.push(V(q.x,q.y+HG,q.z))}pts[0]=G.position.clone();pts[pts.length-1]=V(b.x,b.y+HG,b.z);
      const cv=new THREE.CatmullRomCurve3(pts),nT=to-from;let lastT=0,yaw=yF,py=yF,bank=0;const cs=V(0,0,0),ls=V(0,0,0);
      await anim(1850,k=>{const u=ease(k),q=cv.getPointAt(u);q.y+=Math.sin(k*Math.PI)*13+Math.sin(k*28-1)*.9;const tg=cv.getTangentAt(Math.min(.999,u)),ty=Math.atan2(tg.x,tg.z),dy=angd(ty-py);py=ty;bank+=(Math.max(-.45,Math.min(.45,-dy*9))-bank)*.15;yaw=ty;
        G.position.copy(q);G.rotation.set(0,ty,0);G.rotateX(-.18*Math.cos(k*Math.PI));G.rotateZ(bank);flap(k*28+11,.62-.2*Math.sin(k*Math.PI),.2);E.tail.rotation.set(Math.sin(k*28)*.1,0,-bank*.8);E.hd.rotation.y=Math.sin(k*7)*.18;E.jaw.rotation.x=k>.42&&k<.62?.6*Math.sin((k-.42)/.2*Math.PI):0;
        s.face=ty;s.hang=.55*Math.cos(k*9)*.6+.35;fl.set(tg.x,0,tg.z).normalize();hang();s.material.rotation=Math.sin(k*9+1)*.05;
        const ti=Math.floor(u*nT+.01);if(ti>lastT){lastT=ti;play('coin',ti)}
        const s2=V(-fl.z,0,fl.x);if(s2.x*(q.x-VC.x)+s2.z*(q.z-VC.z)<0)s2.negate();cs.set(q.x+fl.x*42+s2.x*33,q.y-HO+13,q.z+fl.z*42+s2.z*33);ls.set(q.x,q.y-HO*.48,q.z);
        const e=Math.min(1,k/.22),m=e*e*(3-2*e);if(m<1){cs.lerpVectors(c2,cs,m);ls.lerpVectors(l2,ls,m)}set(cs,ls)});
      /* 4. el deixa anar: cau donant una volta mentre l'àliga remunta per sobre nostre */
      const h0=p.g.position.clone(),g0=G.position.clone(),fe=fl.clone(),c3=cam.pos.clone(),l3=cam.look.clone(),s3=V(-fe.z,0,fe.x);if(s3.x*(b.x-VC.x)+s3.z*(b.z-VC.z)<0)s3.negate();const c4=V(b.x+fe.x*32+s3.x*26,b.y+15,b.z+fe.z*32+s3.z*26),l4=V(b.x,b.y+11.5,b.z);
      delete s.hang;delete s.grip;s.air=1;E.jaw.rotation.x=.5;
      anim(900,k=>{G.position.set(g0.x+fe.x*62*k-s3.x*30*k*k,g0.y+10*k+46*k*k,g0.z+fe.z*62*k-s3.z*30*k*k);G.rotation.set(0,Math.atan2(fe.x,fe.z),0);G.rotateX(-.55*Math.min(1,k*2));G.rotateZ(.35*k);claw(1-Math.min(1,k*3));flap(k*24,.8,.2)}).then(()=>root.remove(G));
      await anim(360,k=>{p.g.position.lerpVectors(h0,b,k*k);p.g.position.y=h0.y+(b.y-h0.y)*k*k+Math.sin(k*Math.PI)*2;s.material.rotation=-Math.PI*2*ease(k);const e=ease(k);set(c3.clone().lerp(c4,e),l3.clone().lerp(l4,e))});
    }finally{delete s.hang;delete s.grip;delete s.face;s.air=0;s.material.rotation=0;s.scale.set(17*368/1160,17,1)}
    play('fall');cam.shake=.4;this._wave(b.x,b.y+.5,b.z,0xffffff,7,300);this.burst(b.x,b.y+1,b.z,{n:7,col:0xe9dcb8,speed:9,g:6,size:.8,life:.5,grow:1});p.pos=to;this.place();
    this._pop('+'+(to-from),b.x,b.y+17,b.z,{col:'#ffd166',size:7,ms:900});await anim(420,k=>{const q=Math.exp(-k*4)*Math.cos(k*16)*.2;s.scale.y=17*(1-q);s.scale.x=17*368/1160*(1+q*.7)});s.scale.set(17*368/1160,17,1);this.focus(p);
  },
  /* TIGRE DE BENGALA, uns 4 s: salta d'entre l'herba, s'ajup, rugeix a la cara i persegueix el jugador camí enrere, amb la càmera baixa davant de tots dos */
  async tiger(p,to){
    const THREE=T(),V=(x,y,z)=>new THREE.Vector3(x,y,z),from=p.pos,P=p.g.position.clone(),TG=kept('tiger'),G=TG.g,s=p.spr,W0=17*368/1160,play=n=>window.Sfx&&Sfx.play(n),b=(()=>{p.pos=to;const q=this.slot(p);p.pos=from;return V(q.x,q.y,q.z)})();cam.mode='follow';
    const set=(c,l)=>{cam.pos.copy(c);cam.pos.y=Math.max(c.y,H(c.x,c.z)+3.5);cam.look.copy(l);cam.tpos.copy(cam.pos);cam.tlook.copy(l)};
    const N=PATH[Math.min(PATH.length-1,from+1)],fw=V(N.x-P.x,0,N.z-P.z).normalize(),sd=V(-fw.z,0,fw.x);if(sd.x*(P.x-VC.x)+sd.z*(P.z-VC.z)<0)sd.negate(); /* fw: cap al tigre · sd: cap al mar */
    const T0=V(P.x+fw.x*25,0,P.z+fw.z*25),S0=V(P.x+fw.x*62-sd.x*26,0,P.z+fw.z*62-sd.z*26);T0.y=H(T0.x,T0.z);S0.y=H(S0.x,S0.z);
    const c1=V(P.x+fw.x*5+sd.x*40,P.y+11,P.z+fw.z*5+sd.z*40),l1=V(P.x+fw.x*13,P.y+10,P.z+fw.z*13),c2=V(P.x+fw.x*1+sd.x*32,P.y+8,P.z+fw.z*1+sd.z*32),l2=V(P.x+fw.x*9,P.y+11,P.z+fw.z*9),yP=Math.atan2(fw.x,fw.z);
    const dust=(x,z,n)=>this.burst(x,H(x,z)+.8,z,{n,col:0xd9c7a0,speed:9,up:1,g:7,size:1,life:.45,grow:1}),stand=(q,e)=>TG.legs.forEach((l,i)=>{const f=i<2;l.rotation.x=(f?-.55:-.5)*q;TG.knees[i].rotation.x=(f?.95:1.0)*q;TG.paws[i].rotation.x=(f?-.4:-.5)*q});
    root.add(G);TG.run(0,0);
    try{
      /* 1. salt des de l'herba: estirat a l'aire i plegat en caure */
      play('whoosh');set(c1,l1);
      await anim(480,k=>{G.position.lerpVectors(S0,T0,k);G.position.y+=Math.sin(k*Math.PI)*11;G.lookAt(P.x,G.position.y,P.z);TG.run(k<.6?-Math.PI/2+.3*k:-Math.PI/2+(k-.6)/.4*2.2,1);TG.jaw.rotation.x=.35;s.face=undefined;delete s.face});
      play('land');cam.shake=.5;dust(T0.x,T0.z,10);G.position.copy(T0);this.pose(p,'sad');
      /* 2. s'ajup i remena els malucs: a punt de saltar */
      const f0=Math.atan2(cam.pos.x-P.x,cam.pos.z-P.z),f1=f0+angd(yP-f0)*.45;
      await anim(400,k=>{const e=ease(Math.min(1,k*2));TG.run(0,0);stand(e);TG.rig.position.y=-2.5*e;TG.F.rotation.x=.12*e;TG.K.rotation.x=.06*e;TG.K.rotation.z=Math.sin(k*26)*.09*e;TG.hd.rotation.x=.05*e;TG.jaw.rotation.x=.12;TG.tails.forEach((t,i)=>t.rotation.set(.3*e,Math.sin(k*20-i*.9)*.35,0));s.face=f0+(f1-f0)*e;set(c1.clone().lerp(c2,ease(k)),l1.clone().lerp(l2,ease(k)))});
      /* 3. rugit: s'alça, avança el cap i obre tota la boca; el jugador recula tremolant */
      play('rumble');cam.shake=1;
      await anim(640,k=>{const e=k<.16?ease(k/.16):1,o=k>.84?1-(k-.84)/.16:1,tr=Math.sin(k*90)*.03;stand(1-e*.85);TG.rig.position.y=-2.5*(1-e);TG.F.rotation.x=.12-.32*e;TG.K.rotation.set(.06*(1-e),0,0);TG.hd.rotation.set(.12*e+tr,tr*2,0);TG.hd.position.z=10.6+1.6*e*o;TG.jaw.rotation.x=.12+1.0*e*o+tr*2;TG.tails.forEach((t,i)=>t.rotation.set(.75*e,tr*3,0));
        cam.shake=Math.max(cam.shake,.45*o);const h=Math.sin(Math.min(1,k*3)*Math.PI);p.g.position.set(P.x-fw.x*2.6*e+Math.sin(k*80)*.18,P.y+h*3.5,P.z-fw.z*2.6*e);s.air=h>.02?h:.25;s.material.rotation=0;s.scale.set(W0*(1-.1*e*o),17*(1+.07*e*o),1);set(c2,l2)});
      TG.hd.position.z=10.6;s.scale.set(W0,17,1);s.air=0;delete s.face;
      /* qui sigui a la casella d'arribada s'aparta cap a la muntanya, que no tapi */
      const mates=players.filter(q=>q!==p&&q.pos===to&&!q.inV&&!q.stake),mv=V(VC.x-b.x,0,VC.z-b.z).normalize();this._walk(mates.map((q,i)=>{const x=PATH[to].x+mv.x*(14+i*7),z=PATH[to].z+mv.z*(14+i*7);return[q,{x,y:H(x,z)+.3,z}]}),500);
      /* 4. persecució: tots dos corren cap a la càmera, que recula davant seu; el tigre va retallant distància i clava queixalades */
      const pts=[V(T0.x,T0.y,T0.z),p.g.position.clone()];for(let i=from-1;i>to;i--)pts.push(V(PATH[i].x,PATH[i].y+.5,PATH[i].z));pts.push(b.clone());const e0=pts.length-1;for(let i=to-1;i>=Math.max(0,to-3);i--)pts.push(V(PATH[i].x,PATH[i].y+.5,PATH[i].z));
      const cv=new THREE.CatmullRomCurve3(pts,false,'centripetal');cv.arcLengthDivisions=400;const Ls=cv.getLengths(),TL=cv.getLength(),dAt=i=>Ls[Math.round(i/(pts.length-1)*400)],d0=dAt(1),d1=dAt(e0),at=(d,o)=>{if(d>=TL){const q=cv.getPointAt(1,o),t=cv.getTangentAt(1);return q.addScaledVector(t.setY(0),d-TL)}return cv.getPointAt(Math.max(0,d/TL),o)};
      const c3=cam.pos.clone(),l3=cam.look.clone(),qp=V(0,0,0),qt=V(0,0,0),qn=V(0,0,0),cc=V(0,0,0),lc=V(0,0,0),gap0=d0;let ph=-1.2,lk=0,st=0;this.pose(p,'sad');
      const sideAt=d=>{const q=at(d-3,V(0,0,0)),r=at(d+3,V(0,0,0)),t=r.sub(q).setY(0).normalize(),x=V(-t.z,0,t.x);if(x.x*(q.x-VC.x)+x.z*(q.z-VC.z)<0)x.negate();return{t,x}};
      await anim(1750,k=>{const e=k<.15?k*k/.3:(k-.075)/.925,d=d0+(d1-d0)*e;at(d,qp);const gap=gap0-(gap0-19)*Math.min(1,k*1.4)+Math.sin(k*11)*1.4;at(d-gap,qt);at(d-gap+5,qn);
        s.air=.42+Math.sin(k*52)*.3;p.g.position.set(qp.x,qp.y+Math.abs(Math.sin(k*26))*1.7,qp.z);s.material.rotation=Math.sin(k*26)*.045;s.look=Math.max(0,Math.sin(k*Math.PI*2.6-.4))*1.05*lookS(k);
        ph=-1.2+k*34;TG.run(ph,1);const f=Math.floor((ph+1.2-1.57)/6.283);if(f>lk){lk=f;dust(qt.x,qt.z,3);cam.shake=Math.max(cam.shake,.16)}
        G.position.set(qt.x,H(qt.x,qt.z)+.4,qt.z);G.rotation.set(0,Math.atan2(qn.x-qt.x,qn.z-qt.z),0);const sn=Math.max(0,Math.sin(k*21-1.5));TG.jaw.rotation.x=.25+.75*sn;TG.hd.position.z=10.6+.9*sn;
        const i=Math.min(from,Math.max(to,from-Math.floor(e*(from-to)+.35)));if(i!==p.pos){p.pos=i;st=i;TILE_SQ.id.value=i;anim(300,q=>{if(TILE_SQ.id.value===i)TILE_SQ.s.value=Math.sin(q*Math.PI)})}
        const {t,x}=sideAt(d+16);cc.set(qp.x+t.x*32+x.x*19,qp.y+9,qp.z+t.z*32+x.z*19);lc.set(qp.x-t.x*6,qp.y+8.5,qp.z-t.z*6);const m=Math.min(1,k/.2),w=m*m*(3-2*m);if(w<1){cc.lerpVectors(c3,cc,w);cc.addScaledVector(x,Math.sin(w*Math.PI)*8);lc.lerpVectors(l3,lc,w)}set(cc,lc)});
      function lookS(k){const dx=G.position.x-p.g.position.x,dz=G.position.z-p.g.position.z,y=Math.atan2(cam.pos.x-p.g.position.x,cam.pos.z-p.g.position.z);return angd(Math.atan2(dx,dz)-y)>0?1:-1}
      /* 5. el tigre frena clavant les potes, fa l'última queixalada a l'aire i se'n va d'un salt cap a l'herba */
      TILE_SQ.s.value=0;p.pos=to;s.look=0;s.material.rotation=0;s.air=0;p.g.position.copy(b);const s1=G.position.clone(),yG=G.rotation.y,df=V(Math.sin(yG),0,Math.cos(yG)),ex=V(-df.z,0,df.x);if(ex.x*(s1.x-VC.x)+ex.z*(s1.z-VC.z)>0)ex.negate();const s2=s1.clone().addScaledVector(df,3.5),s4=s2.clone().addScaledVector(ex,58);s4.y=H(s4.x,s4.z);
      dust(s1.x,s1.z,8);play('land');this._pop(String(to-from),b.x,b.y+17,b.z,{col:'#ff5a5f',size:7,ms:900});const c5=cam.pos.clone(),l5=cam.look.clone(),c6=c5.clone().addScaledVector(V(c5.x-b.x,0,c5.z-b.z).normalize(),9).add(V(0,3,0)),l6=V(b.x,b.y+12,b.z),out=e=>set(c5.clone().lerp(c6,e),l5.clone().lerp(l6,e));
      await anim(300,k=>{const e=1-(1-k)*(1-k);G.position.lerpVectors(s1,s2,e);G.position.y=H(G.position.x,G.position.z);TG.run(0,0);TG.F.rotation.x=.16*(1-k);TG.K.rotation.x=.1*(1-k);TG.legs.forEach((l,i)=>l.rotation.x=-.5*(1-k*.6));TG.hd.position.z=10.6+1.2*Math.sin(k*Math.PI);TG.jaw.rotation.x=k<.55?.95*Math.sin(k/.55*Math.PI):0;s.air=.3+Math.sin(k*40)*.2;p.g.position.y=b.y+Math.sin(k*Math.PI)*4;out(ease(k))});
      p.g.position.copy(b);s.air=0;p.pos=to;this._walk(mates.map(q=>[q,this.slot(q)]),500);play('whoosh');const y2=Math.atan2(ex.x,ex.z);
      anim(620,k=>{const e=k<.2?0:(k-.2)/.8;G.position.lerpVectors(s2,s4,e);G.position.y=H(G.position.x,G.position.z)+Math.sin(e*Math.PI)*10;G.rotation.y=yG+angd(y2-yG)*ease(Math.min(1,k*3));TG.run(k<.2?1.57:1.57-3.14*Math.min(1,e*2)+(e>.6?(e-.6)*6:0),1);TG.jaw.rotation.x=.1}).then(()=>root.remove(G));
      await anim(520,()=>out(1));
    }finally{s.look=0;s.air=0;delete s.face;s.material.rotation=0;s.scale.set(W0,17,1);TG.hd.position.z=10.6;TILE_SQ.s.value=0;p.pos=to}
    this.place();this.focus(p);
  },
  _world(w){if((this._w||'main')===w)return false;this._w=w;if(this._volW)this._volW.visible=w==='vol';const THREE=T();
    /* a dins del volcà, tota l'illa fora: no es veu, i amb les llums de dins la gràfica n'havia de preparar els materials de nou (s'aturava la imatge) */
    if(w==='vol'){const me=new Set(players.map(p=>p.g));this._hidI=this._sh?root.children.filter(c=>c.visible&&c!==this._volW&&!me.has(c)&&!parts.some(q=>q.m===c)):[];this._hidI.forEach(c=>c.visible=false)}else if(this._hidI){this._hidI.forEach(c=>c.visible=true);this._hidI=null}R.toneMapping=w==='vol'?THREE.ACESFilmicToneMapping:THREE.NeutralToneMapping; /* amb el to neutre la lava surt rosa */if(w==='vol'){S.background=new THREE.Color(0x1a0805);S.fog=new THREE.Fog(0x2a0c05,120,420);if(sky)sky.visible=false;}else{S.background=null;S.fog=new THREE.Fog(0x99d4ee,380,1700);if(sky)sky.visible=true;}return true},
  burst(x,y,z,o){o=o||{};const THREE=T(),n=o.n||30;for(let i=0;i<n;i++){const col=o.cols?o.cols[i%o.cols.length]:(o.col||0xffd166);const m=BITS.pop()||new THREE.Mesh(this._bitG||(this._bitG=new THREE.SphereGeometry(1,6,5)),new THREE.MeshBasicMaterial({transparent:true,fog:false}));m.material.color.set(col);m.material.opacity=1;m.scale.setScalar(o.size||.8);m.position.set(x,y,z);const a=Math.random()*Math.PI*2,b=Math.acos(o.up?Math.random():Math.random()*2-1),sp=(o.speed||25)*(.5+Math.random()*.6);const v=new THREE.Vector3(Math.sin(b)*Math.cos(a)*sp,Math.cos(b)*sp,Math.sin(b)*Math.sin(a)*sp);root.add(m);const l=(o.life||1.4)*(.7+Math.random()*.5);parts.push({m,v,g:o.g==null?18:o.g,life:l,l0:l,grow:o.grow})}},
  orbitAt(x,y,z,dist,h,speed){cam.mode='orbitAt';cam.oc=new (T().Vector3)(x,y,z);cam.od=dist||60;cam.oh=h||30;cam.os=speed==null?.3:speed;const dx=cam.pos.x-x,dz=cam.pos.z-z;cam.oa=Math.atan2(dz,dx)},
  async erupt(ms){const P=new (T().Vector3)(VC.x,H(VC.x,VC.z)+6,VC.z);cam.shake=1.4;const t0=performance.now();while(performance.now()-t0<(ms||1500)){this.burst(P.x,P.y,P.z,{n:6,cols:[0xff4500,0xff7a1a,0xffd166],speed:40,up:1,g:30,size:1.4,life:1.6});await sleep(90)}},
  async fireworks(ms){const S0=PATH[PATH.length-1],t0=performance.now();const cols=[[0xff5a5f,0xffd166],[0x2ec4b6,0xffffff],[0x7b61ff,0xff8fab],[0x3a86ff,0xffd166]];while(performance.now()-t0<ms){this.burst(S0.x+(Math.random()-.5)*70,S0.y+30+Math.random()*30,S0.z+(Math.random()-.5)*70,{n:40,cols:cols[Math.floor(Math.random()*cols.length)],speed:22,g:6,size:.7,life:1.6});await sleep(450+Math.random()*300)}},
  async summit(p){await this.cine(1,false);const P=PATH[PATH.length-1];cam.pos.set(P.x+70,P.y+25,P.z+70);this.orbitAt(P.x,P.y,P.z,48,16,.45);this.burst(P.x,P.y+8,P.z,{n:50,cols:[0xffd166,0xff5a5f,0x2ec4b6],speed:24,g:10,life:1.8});await this.celebrate(p);await sleep(700);await this.cine(0);this.focus(p)},
/* celebració: vista aèria de cara al castell, la parella al terrat, focs artificials al darrere i tothom aplaudint. No s'atura fins que es marxa */
  async victory(p){this.cine(1,false);const P=PATH[PATH.length-1],C0=CASTLE;if(!C0){this.orbitAt(P.x,P.y,P.z,62,26,.25);this.fireworks(60000);return}
    const THREE=T(),f=C0.f,sd=new THREE.Vector3(-f.z,0,f.x),o=C0.g.position,sp=p.spr,R=C0.royal,pa=p.g.position.clone(),ra=R&&R.g.position.clone(),rnd=Math.random;this._dusk(1);this._lights();
    players.forEach(q=>{if(q!==p&&!q.inV){this.pose(q,'');q.spr.clap=1}});sp.face=Math.atan2(f.x,f.z);
    cam.mode='follow';const t0=performance.now();anim(120000,k=>{if(cam.mode!=='follow')return;const t=k*120,e=Math.min(1,t/1.6),a=Math.sin(t*.32)*.42,D=112-16*ease(e),c=Math.cos(a),n=Math.sin(a);
      cam.tpos.set(o.x+(f.x*c+sd.x*n)*D,o.y+42+4*Math.sin(t*.4),o.z+(f.z*c+sd.z*n)*D);cam.tlook.set(o.x,o.y+39,o.z);
      /* salten tots dos alhora i el castell encara es mou una mica al ritme */const b=t*2.1,h=Math.abs(Math.sin(b*Math.PI/2));p.g.position.y=pa.y+h*4.5;if(R){R.g.position.y=ra.y+Math.abs(Math.sin(b*Math.PI/2+.5))*4.5;R.arms.forEach((q,j)=>q.rotation.z=(j?1:-1)*(1.9+.6*Math.sin(t*9+j)))}
      
      if(OGRE&&WALL&&WALL.broken){OGRE.arms[0].rotation.x=-2.5+Math.sin(t*8)*.35;OGRE.jaw.rotation.x=.35+.2*Math.sin(t*8)}});
    const K=['bola','palmera','cor','anell'],L=[[0xff4f6a,0xffe08a],[0xffc23a,0xfff2c0],[0xff3f86,0xffa6d0],[0x4fd8ff,0xb48aff],[0x5ef08a,0xfff08a],[0xb06bff,0x6fe6ff]];FW.p.visible=true;
    for(let n=0;n<260&&cam.mode==='follow';n++){const s=n%2?1:-1,w=n%5===2?(rnd()-.5)*16:s*(26+rnd()*34),d=-14-rnd()*34,kd=K[n%4];
      FW.shoot(o.x+sd.x*w+f.x*d,o.y+(n%5===2?78:50)+rnd()*20,o.z+sd.z*w+f.z*d,sd,kd,...L[(n*5+(n>>2))%6],kd==='cor'?20:19+rnd()*8);if(n%2===0&&n<24)window.Sfx&&Sfx.play('whoosh');await sleep(n<4?210:330+rnd()*260)}},
  /* capvespre per als focs: baixa l'exposició i el sol es torna blavós (0 de dia … 1 de nit) */
  _dusk(k){const THREE=T(),U=this._nitdu||(this._nitdu=S.children.filter(q=>q.isLight).map(q=>({q,i:q.intensity,c:q.color.clone()})));SKYN.value=k;R.toneMappingExposure=1-.3*k;if(!this._nitdf)this._nitdf=S.fog.color.clone();S.fog.color.copy(this._nitdf).lerp(this._nitdg||(this._nitdg=new THREE.Color(0x4a3a78)),k);if(clouds[0])clouds.forEach(c=>c.children[0].material.color.setScalar(1-.6*k));U.forEach(u=>{u.q.intensity=u.i*(1-(u.q.isDirectionalLight?.45:.15)*k);u.q.color.copy(u.c).lerp(this._nitdc||(this._nitdc=new THREE.Color(0x9aa0ff)),.5*k)})},
  /* finestres i portal encesos, de color càlid, quan es fa fosc */
  _lights(){for(const m of[...CASTLE.glow,CASTLE.gate])m.visible=true},
  /* TRAMPOLÍ, ràpid i net: surt de terra, un bot, el salt amb tombarella (cada casella fa una nota) i aterra amb el +N */
  async trampoline(p,to,n){
    const THREE=T(),a=p.g.position.clone(),from=p.pos,{g,mat}=trampMesh(),s=p.spr,W=17*368/1160,V=(x,y,z)=>new THREE.Vector3(x,y,z),Y0=a.y+2.6;
    g.position.set(a.x,a.y-.4,a.z);g.scale.setScalar(.01);root.add(g);cam.mode='follow';
    p.pos=to;const b=this.slot(p);p.pos=from;
    const fl=V(b.x-a.x,0,b.z-a.z).normalize(),sd=V(-fl.z,0,fl.x);if(sd.dot(V(cam.pos.x-a.x,0,cam.pos.z-a.z))<0)sd.negate();
    const shot=(px,py,pz,lx,ly,lz)=>{cam.pos.set(px,py,pz);cam.look.set(lx,ly,lz);cam.tpos.copy(cam.pos);cam.tlook.copy(cam.look)},c0=cam.pos.clone(),l0=cam.look.clone(),D=36+n*3,
      CY=(x,z,y)=>Math.max(y,H(x,z)+15), /* la càmera mai dins un turó */
      near=V(a.x+sd.x*32,0,a.z+sd.z*32),nl=V(a.x,a.y+8,a.z);near.y=CY(near.x,near.z,a.y+15);
    /* surt el trampolí i el jugador hi puja d'un saltiró, mentre la càmera es posa de costat */
    Sfx.play('boing',0);await anim(420,k=>{g.scale.setScalar(.01+elastic(k)*.99);const e=ease(k);shot(c0.x+(near.x-c0.x)*e,c0.y+(near.y-c0.y)*e,c0.z+(near.z-c0.z)*e,l0.x+(nl.x-l0.x)*e,l0.y+(nl.y-l0.y)*e,l0.z+(nl.z-l0.z)*e);
      p.g.position.y=a.y+Math.sin(k*Math.PI)*5+(Y0-a.y)*k});
    /* dos bots cada cop més alts: la tela s'enfonsa i el jugador s'arrauleix (anticipació) */
    const bounce=async(h,ms,last)=>{const dip=last?2:1.2;await anim(ms*.3,k=>{const q=Math.sin(k*Math.PI/2);mat.position.y=2.6-q*dip;p.g.position.y=Y0-q*dip;s.scale.set(W*(1+q*.12),17*(1-q*.18),1)});
      Sfx.play('boing',last?3:1);if(last)return;await anim(ms*.2,k=>{const q=Math.cos(k*Math.PI/2);mat.position.y=2.6-q*dip;s.scale.set(W*(1+q*.12),17*(1-q*.18),1);p.g.position.y=Y0-q*dip+(1-q)*.1});
      s.scale.set(W,17,1);s.air=1;await anim(ms*.5,k=>{p.g.position.y=Y0+Math.sin(k*Math.PI)*h});s.air=0};
    p.g.position.y=Y0;await bounce(5,520);await bounce(8,620);await bounce(0,420,1);
    /* el salt amb un mortal endavant net: gira sobre el seu centre, sense deformar-se */
    Sfx.play('whoosh');this._wave(a.x,Y0,a.z,0xffffff,10,350);mat.position.y=2.6;s.scale.set(W,17,1);s.air=1;
    const fw=V(b.x,b.y,b.z).project(C).x>V(a.x,a.y,a.z).project(C).x?-1:1,top=16+n*2.5,HC=17*.48;let lit=0;
    s.center.set(.5,.5);s.position.y=HC;
    await anim(1050,k=>{const e=k*(2-k)*.35+k*.65,f=Math.min(1,Math.max(0,(k-.12)/.62)),x=a.x+(b.x-a.x)*e,y=Y0+(b.y-Y0)*e+Math.sin(k*Math.PI)*top,z=a.z+(b.z-a.z)*e;
      p.g.position.set(x,y,z);s.material.rotation=fw*(f*f*(3-2*f))*Math.PI*2;g.scale.setScalar(Math.max(.01,1-Math.max(0,k-.3)*2.5));
      while(lit<n&&e>=(lit+.6)/n){Sfx.play('coin',lit);lit++}
      const u=Math.min(1,k*3),dd=32+(D-32)*u,px=x+sd.x*dd,pz=z+sd.z*dd;shot(px,CY(px,pz,y+7+8*(1-u)),pz,x,y+3+5*(1-u),z)});
    /* aterra de peus i s'ajup un instant */
    s.material.rotation=0;s.center.set(.5,.02);s.position.y=0;s.air=0;root.remove(g);p.pos=to;this.place();
    Sfx.play('fall');cam.shake=.3;this._wave(b.x,b.y+.5,b.z,0xffd166,12,420);this.burst(b.x,b.y+1,b.z,{n:6,col:0xe8d2a0,speed:6,g:6,size:.8,life:.45});
    await anim(220,k=>{const q=Math.sin(k*Math.PI)*.2;s.scale.set(W*(1+q*.6),17*(1-q),1)});s.scale.set(W,17,1);
    this._pop('+'+n,b.x,b.y+20,b.z,{col:'#ffd166',size:7,ms:850});this.pose(p,'win');await sleep(450);this.focus(p);
  },
  /* ona de xoc plana que s'eixampla i s'esvaeix (no s'espera) */
  _wave(x,y,z,col,R,ms){const THREE=T(),m=new THREE.Mesh(new THREE.RingGeometry(.82,1,56),new THREE.MeshBasicMaterial({color:col,transparent:true,side:THREE.DoubleSide,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(x,y,z);m.userData.noRay=1;root.add(m);
    anim(ms||500,k=>{const e=1-Math.pow(1-k,3);m.scale.setScalar(1+e*(R-1));m.material.opacity=1-k}).then(()=>{root.remove(m);m.geometry.dispose();m.material.dispose()})},
  /* text de còmic que surt amb molla, puja i s'esvaeix (no s'espera) */
  _pop(txt,x,y,z,o){o=o||{};const THREE=T(),tx=canvasTex(512,256,(q,w,h)=>{q.font='150px "Titols",sans-serif';q.textAlign='center';q.textBaseline='middle';q.lineJoin='round';q.lineWidth=30;q.strokeStyle='#1f2d3d';q.strokeText(txt,w/2,h/2+8);q.fillStyle=o.col||'#fff';q.fillText(txt,w/2,h/2+8);q.lineWidth=6;q.strokeStyle='rgba(255,255,255,.75)';q.strokeText(txt,w/2,h/2+2)}),
    m=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,transparent:true,depthTest:false,depthWrite:false}));m.renderOrder=999;m.userData.noRay=1;m.position.set(x,y,z);root.add(m);const S=o.size||6,ms=o.ms||900;
    anim(ms,k=>{const e=k<.3?elastic(k/.3):1;m.scale.set(S*2*e,S*e,1);m.position.y=y+k*6;m.material.opacity=k<.7?1:1-(k-.7)/.3}).then(()=>{root.remove(m);tx.dispose();m.material.dispose()})},
  /* BRUIXA, uns 5 s: els vilatans de Samba envolten el jugador, quatre l'agafen i se l'enduen a pes de braços, el lliguen a la creu i els de les torxes hi calen foc */
  async witchHunt(p){
    const THREE=T();if(!STAKE||!this._mobs)return;const V=(x,y,z)=>new THREE.Vector3(x,y,z),S0=STAKE.position,P=p.g.position.clone(),mobs=this._mobs,s=p.spr,rot=STAKE.rotation.y,play=n=>window.Sfx&&Sfx.play(n),sm=k=>k*k*(3-2*k);
    const v=V(S0.x-P.x,0,S0.z-P.z).normalize(),sd=V(-v.z,0,v.x),F=sd,at=(o,a,l)=>({x:o.x+v.x*a+sd.x*l,z:o.z+v.z*a+sd.z*l}),yv=Math.atan2(v.x,v.z); /* v cap a la foguera, sd de costat (d'on mira la càmera) */
    const shot=(c,l,cut)=>{cam.tpos.copy(c);cam.tpos.y=Math.max(c.y,H(c.x,c.z)+4);cam.tlook.copy(l);if(cut){cam.pos.copy(cam.tpos);cam.look.copy(l)}};
    const walk=(m,i,k,hop,q)=>{const w=Math.sin(k*hop+i*1.3);m.inner.position.y=Math.abs(w)*.4*(q===undefined?1:q);m.inner.rotation.z=w*.07;limbs(m.lb,w*(q===undefined?1:q),0);if(m.prop)m.lb.arms[1].rotation.set(-.2,0,2.35+Math.sin(k*hop*.7+i)*.18)},
      put=(m,x,z,yaw)=>{const dx=x-m.position.x,dz=z-m.position.z;if(yaw!==undefined)m.rotation.y=yaw;else if(Math.hypot(dx,dz)>.01)m.rotation.y=Math.atan2(dx,dz);m.position.set(x,H(x,z),z)},
      run=(ms,to,hop,extra)=>{const fr=mobs.map(m=>m.position.clone());return anim(ms,k=>{const e=sm(k);mobs.forEach((m,i)=>{const b=to(i);put(m,fr[i].x+(b.x-fr[i].x)*e,fr[i].z+(b.z-fr[i].z)*e);walk(m,i,k,hop)});extra&&extra(k,e)})},
      hold=(m,k)=>{m.lb.arms.forEach((a,j)=>a.rotation.set(-2.45*k,0,(j?1:-1)*.12))}; /* mans amunt i endavant: aguanten el jugador */
    mobs.forEach((m,i)=>{const q=at(P,56+(i%3)*6,(i-3)*5.5);m.position.set(q.x,H(q.x,q.z),q.z);m.visible=true});
    try{
      /* 1. se sent la gentada: el jugador fa un bot d'espant i tremola mentre l'envolten */
      shot(V(P.x-v.x*25+sd.x*16,P.y+13,P.z-v.z*25+sd.z*16),V(P.x+v.x*12,P.y+6,P.z+v.z*12),1);play('rumble');this.pose(p,'sad');
      const T0=i=>i<4?at(P,[7.5,7.5,-2.5,-2.5][i],[-6,6,-8,8][i]):at(P,[15,16,19][i-4],[-11,-4,-8][i-4]);
      await run(1000,T0,22,k=>{p.g.position.set(P.x+Math.sin(k*60)*.22*k,P.y+(k<.2?Math.sin(k/.2*Math.PI)*4:0),P.z);s.air=k<.2?1:.35+Math.sin(k*40)*.2;cam.shake=Math.max(cam.shake,k*.2)});
      /* 2. quatre l'agafen, dos per banda, i amunt! Queda estirat, amb el cap endavant i de cara a la càmera */
      const mid=4.2*s.k,HC=14.2,grip=(i,c)=>at(c,i<2?3.4:-3.2,i%2?4.7:-4.7),yaw=i=>yv+(i%2?1:-1)*.95,fr=mobs.map(m=>m.position.clone()),yw=mobs.map(m=>m.rotation.y),f0=Math.atan2(cam.pos.x-P.x,cam.pos.z-P.z),yF=Math.atan2(F.x,F.z),df=angd(yF-f0),RL=-Math.PI/2;
      shot(V(P.x+sd.x*31+v.x*9,P.y+28,P.z+sd.z*31+v.z*9),V(P.x+v.x*3,P.y+9,P.z+v.z*3),1);s.air=0;s.act={kind:'dive',tilt:0};s.face=f0;play('hop');
      await anim(520,k=>{const e=sm(Math.min(1,k/.42)),u=k<.42?0:elastic((k-.42)/.58);mobs.forEach((m,i)=>{const b=i<4?grip(i,P):T0(i);put(m,fr[i].x+(b.x-fr[i].x)*e,fr[i].z+(b.z-fr[i].z)*e,i<4?yw[i]+angd(yaw(i)-yw[i])*e:yv+Math.PI);walk(m,i,k,14,i<4?1-e:1);if(i<4){hold(m,Math.min(1,.45*e+.55*Math.min(1,u)));m.inner.position.y=k<.42?-.0:-.35*Math.sin(Math.min(1,(k-.42)*4)*Math.PI)}});
        s.face=f0+df*e;s.material.rotation=RL*Math.min(1.12,e*.35+u*.65);p.g.position.set(P.x,P.y+(HC-mid)*(.12*e+.88*u),P.z);if(k>.42&&cam.shake<.1)cam.shake=.25});
      /* 3. cap a la foguera a pes de braços: ell pataleja i ells corren tots alhora */
      const E=at(S0,-10.5,0),a0=V(P.x,0,P.z);
      await anim(1050,k=>{const e=k<.12?k*k*2:Math.min(1,.0288+(k-.12)/.88*.9712),cx=a0.x+(E.x-a0.x)*e,cz=a0.z+(E.z-a0.z)*e,c={x:cx,z:cz},g0=H(cx,cz),b=Math.abs(Math.sin(k*20));
        mobs.forEach((m,i)=>{const q=i<4?grip(i,c):at(c,[14,-13,5][i-4],[-7,-7,-14][i-4]);put(m,q.x,q.z,i<4?yaw(i):yv);walk(m,i<4?0:i,k,20);if(i<4){hold(m,1);m.inner.position.y=b*.45}});
        p.g.position.set(cx,g0+HC-mid+b*1.3+.2,cz);s.material.rotation=RL+Math.sin(k*20)*.09;shot(V(cx+sd.x*31+v.x*(9+k*3),g0+28-k*3,cz+sd.z*31+v.z*(9+k*3)),V(cx+v.x*3,g0+9.5,cz+v.z*3),1)});
      /* 4. el llancen a la creu: tombarella i d'esquena al pal */
      const c0=p.g.position.clone();p.stake=1;STAKE.fit(p);const b=this.slot(p),fd=angd(rot-yF),fb=V(S0.x-v.x*33+sd.x*9,b.y+13,S0.z-v.z*33+sd.z*9),fl=V(S0.x,b.y+4.2,S0.z);play('whoosh');
      const h4=mobs.map(m=>m.position.clone()),T1=i=>i<4?at(S0,i<2?1:8,(i%2?1:-1)*(i<2?11.5:14)):at(S0,[-5,-5,14][i-4],[15.5,-15.5,7.5][i-4]);
      shot(fb,fl,1);await anim(430,k=>{const e=sm(k);p.g.position.set(c0.x+(b.x-c0.x)*k,c0.y+(b.y-c0.y)*k+Math.sin(k*Math.PI)*8,c0.z+(b.z-c0.z)*k);s.material.rotation=RL+(-Math.PI*2-RL)*e;s.face=yF+fd*e;
        mobs.forEach((m,i)=>{const q=T1(i);put(m,h4[i].x+(q.x-h4[i].x)*e,h4[i].z+(q.z-h4[i].z)*e,k>.6?Math.atan2(S0.x-m.position.x,S0.z-m.position.z):undefined);walk(m,i,k,14,1-k);if(i<4)hold(m,Math.max(0,1.15-k*2))})});
      s.material.rotation=0;s.act=null;this.pose(p,'tied');STAKE.bind(p,1);p.g.position.set(b.x,b.y,b.z);p.sh.visible=p.ring.visible=false;cam.shake=.55;play('land');this.burst(b.x,b.y,b.z,{n:6,col:0xd9c7a0,speed:7,g:6,size:.9,life:.5});
      /* les cordes giren i s'estrenyen, una darrere l'altra, mentre dos vilatans estiren */
      STAKE.ropes.visible=true;const RO=STAKE.ropes.children;play('tick');
      await anim(430,k=>{RO.forEach((o,i)=>{const q=Math.min(1,Math.max(0,(k*1.5-i*.1))),e=q<.8?sm(q/.8):1-.07*Math.sin((q-.8)/.2*Math.PI);o.visible=q>0;o.children[0].rotation.y=(1-Math.min(1,q/.8))*5;o.scale.setScalar(1+(1-e)*1.5)});mobs.forEach((m,i)=>{if(i<4){const w=Math.sin(k*18+i);m.lb.arms.forEach((a,j)=>a.rotation.set(-1.5+w*.35*(j?1:-1),0,0));m.inner.rotation.x=-.12-.06*w}})});
      RO.forEach(o=>{o.scale.setScalar(1);o.children[0].rotation.y=0});
      /* 5. les torxes toquen la pila i s'encén d'una revifada */
      const j0=[4,5].map(i=>mobs[i].position.clone()),FI=STAKE.fire;
      await anim(300,k=>{const e=sm(k);[4,5].forEach((i,n)=>{const m=mobs[i],q=at(S0,-.5,n?-12:12);m.position.set(j0[n].x+(q.x-j0[n].x)*e,0,j0[n].z+(q.z-j0[n].z)*e);m.position.y=H(m.position.x,m.position.z);m.rotation.y=Math.atan2(S0.x-m.position.x,S0.z-m.position.z);m.lb.arms[1].rotation.set(-1.25*e,0,2.35-2.3*e);m.prop.rotation.z=-2.35-.75*e;m.inner.rotation.x=.16*e})});
      play('zone');FI.visible=true;FI.scale.setScalar(.01);cam.shake=.4;const ca=Math.atan2(cam.tpos.z-S0.z,cam.tpos.x-S0.x),j1=[4,5].map(i=>mobs[i].position.clone());
      await anim(1350,k=>{const g=k<.3?1.18*(1-Math.pow(1-k/.3,3)):1+.18*Math.exp(-(k-.3)*9)*Math.cos((k-.3)*20);FI.scale.set(Math.max(.01,Math.min(1,g*1.05)),Math.max(.01,g),Math.max(.01,Math.min(1,g*1.05)));
        const q=ca-k*.3;shot(V(S0.x+Math.cos(q)*(34-k*3),b.y+13-k*2,S0.z+Math.sin(q)*(34-k*3)),fl);
        mobs.forEach((m,i)=>{const w=Math.sin(k*17+i*.8),y=Math.min(1,k*5);if(i===4||i===5){const n=i-4,t=at(S0,-3,n?-17:17),e=sm(Math.min(1,k*3));m.position.set(j1[n].x+(t.x-j1[n].x)*e,0,j1[n].z+(t.z-j1[n].z)*e);m.position.y=H(m.position.x,m.position.z);m.prop.rotation.z=-3.1+.75*Math.min(1,k*6)}
          m.inner.rotation.x*=1-y;m.inner.position.y=Math.abs(w)*1.5*y;m.inner.rotation.z=w*.09;limbs(m.lb,w*.4,2.3+Math.sin(k*27+i)*.35)})});
      /* 6. i cap a casa */
      await run(520,i=>at(S0,46,(i-3)*7),12);
    }finally{mobs.forEach(m=>{m.visible=false;m.inner.rotation.set(0,0,0);m.inner.position.y=0});p.stake=1;s.act=null;s.air=0;s.material.rotation=0;s.scale.set(17*368/1160,17,1);STAKE.bind(p,1);this.pose(p,'tied');STAKE.ropes.visible=STAKE.fire.visible=true;STAKE.fire.scale.setScalar(1)}
    p.sh.visible=p.ring.visible=true;this.place();this.focus(p);
  },
  /* s'apaga el foc i el jugador baixa de la creu (quiet: només apagar, si ja l'han mogut d'allà) */
  async witchFree(p,quiet){
    if(!STAKE)return;STAKE.fire.visible=false;STAKE.ropes.visible=false;const S0=STAKE.spot;
    this.burst(S0.x,S0.y+2,S0.z,{n:18,col:0x9a9a9a,speed:6,g:-3,size:1.6,life:1.2,grow:1});
    const a=p.g.position.clone();p.stake=null;STAKE.bind(p,0);this.pose(p,'');if(quiet){this.place();return}
    const b=this.slot(p);await anim(800,k=>{const e=ease(k);p.g.position.set(a.x+(b.x-a.x)*e,a.y+(b.y-a.y)*e+Math.sin(k*Math.PI)*8,a.z+(b.z-a.z)*e)});this.place();
  },
  /* per quin costat es veu bé cada pla del goril·la i del vol: prova les dues bandes amb rajos i en guarda el resultat */
  _gorSide(from,to,a,dir,stop,side){const c=this._gs||(this._gs={}),key=from+'>'+to;const THREE=T(),V=(x,y,z)=>new THREE.Vector3(x,y,z);let R=c[key];
    if(!R){const rc=new THREE.Raycaster(),skip=new Set(players.map(p=>p.g)),L=[],o=V(a.x,a.y+9,a.z),w=V(0,0,0),P=PATH[to],b=V(P.x,P.y,P.z);
      root.children.forEach(q=>{if(!q.visible||q.userData.noRay||skip.has(q)||clouds.includes(q)||q===DECOR)return;q.traverse(m=>{if(!m.isMesh||m.userData.noRay||m.material.transparent)return;if(!m.geometry.boundingSphere)m.geometry.computeBoundingSphere();const r=m.geometry.boundingSphere.radius*m.matrixWorld.getMaxScaleOnAxis();w.copy(m.geometry.boundingSphere.center).applyMatrix4(m.matrixWorld);if(m.isInstancedMesh||Math.min(w.distanceTo(o),w.distanceTo(b))<r+55){const l=m.geometry.userData.lod;if(l){const e=l[l.length-1];m.geometry.setDrawRange(e.s,e.n)}L.push(m)}})});
      const bad=(C,A)=>{C.y=Math.max(C.y,H(C.x,C.z)+3.5);const d=A.clone().sub(C),len=d.length();d.normalize();rc.set(C,d);rc.near=0;rc.far=len-4;let n=OCC.some(([q,r])=>{const t=q.clone().sub(C).dot(d);return t>-r&&t<len-4&&rc.ray.distanceSqToPoint(q)<r*r})?1:0;return n+(rc.intersectObjects(L,false).length?2:0)};
      const tv=V(b.x-a.x,0,b.z-a.z).normalize(),tq=V(-tv.z,0,tv.x),gor=V(stop.x,stop.y+14,stop.z),me=V(a.x,a.y+8,a.z),S=u=>{const q=(d,k,y)=>V(a.x+dir.x*d+side.x*k*u,a.y+y,a.z+dir.z*d+side.z*k*u);return bad(q(-7,45,13),me)+bad(q(-7,45,13),gor)+bad(q(-19,33,12),gor)+bad(q(-19,33,12),me)+bad(q(6,37,11),me)+bad(q(6,37,11),gor)};
      const F=u=>[.35,.65,1].reduce((n,k)=>{const q=a.clone().lerp(b,k);q.y+=4*k*(1-k)*(13+(from-to)*2);return n+bad(V(q.x+tv.x*27+tq.x*15*u,q.y+7,q.z+tv.z*27+tq.z*15*u),V(q.x,q.y+7,q.z))},0);
      const s1=S(1),s2=S(-1),u=tq.dot(side)*(s2<s1?-1:1)<0?-1:1,f1=F(u),f2=F(-u);R=c[key]={v:side.clone().multiplyScalar(s2<s1?-1:1),f:f2<f1?-u:u,n:[s1,s2,f1,f2]}}
    return{s:R.v.dot(side)<0?-1:1,f:R.f}},
  /* GORIL·LA, uns 4 s: arriba corrent amb els artells, rugeix i es pica el pit, fa mala cara de prop traient fum pel nas,
     cop de puny amb un instant congelat, i el jugador surt volant cap a la càmera mentre ell celebra al fons */
  async gorilla(p,to){
    const THREE=T(),V=(x,y,z)=>new THREE.Vector3(x,y,z),a=p.g.position.clone(),P=PATH[p.pos],nx=PATH[Math.min(PATH.length-1,p.pos+1)],from=p.pos,S=1.25,sp=p.spr,W0=17*368/1160,play=n=>window.Sfx&&Sfx.play(n),sm=k=>{k=Math.max(0,Math.min(1,k));return k*k*(3-2*k)};
    const G=kept('gorilla'),{g,body,head,jaw,arms,el,legs,brows,teeth}=G;g.scale.setScalar(S);cam.mode='follow';
    const dir=V(nx.x-P.x,0,nx.z-P.z).normalize(),fw=dir.clone().negate(),xw=V(fw.z,0,-fw.x),off=xw.clone().multiplyScalar(-4.6*S);
    const stop=V(a.x+dir.x*22+off.x,0,a.z+dir.z*22+off.z),start=V(stop.x+dir.x*44,0,stop.z+dir.z*44),yF=Math.atan2(fw.x,fw.z);stop.y=H(stop.x,stop.z);
    /* postura: inclinació, gir, braços [x,z] i colzes, mandíbula, cap i mal geni (mad: 0 content, 1 furiós) */
    const pose=o=>{body.rotation.x=o.lean||0;body.rotation.y=o.tw||0;body.position.y=6.4+(o.dn||0);[0,1].forEach(i=>{const s=i?1:-1;arms[i].rotation.x=o.sx[i];arms[i].rotation.z=s*.18+s*(o.sz?o.sz[i]:0);el[i].rotation.x=o.ex[i]});jaw.rotation.x=o.jaw||0;head.rotation.x=o.hx||0;head.rotation.y=o.hy||0;
      const m=o.mad||0;brows.forEach((b,i)=>{b.rotation.z=(i?1:-1)*(.42*m-.1);b.position.y=1.12-.34*m});teeth.position.y=-1.32-.2*(o.sn||0);teeth.scale.set(1,.7+.55*(o.sn||0),1)};
    const mixp=(A,B2,k)=>{const l=(x,y)=>(x||0)+((y||0)-(x||0))*k,L=(x,y)=>[0,1].map(i=>l(x&&x[i],y&&y[i])),r={};for(const q of['lean','tw','dn','jaw','hx','hy','mad','sn'])r[q]=l(A[q],B2[q]);for(const q of['sx','sz','ex'])r[q]=L(A[q],B2[q]);return r};
    const yt=11*(sp.k||1),RUN={lean:.75,dn:-.8,sx:[-.9,-.9],ex:[.2,.2],hx:-.6,mad:.7},ROAR={lean:-.25,dn:.4,sx:[-.45,-.45],sz:[-.6,-.6],ex:[-1.55,-1.55],jaw:.8,hx:-.35,mad:1,sn:.8},
      MAD={lean:.3,tw:.12,dn:-.7,sx:[.15,.3],sz:[.35,.4],ex:[-.7,-.8],jaw:.16,hx:.02,mad:1,sn:1},WIND={lean:-.02,tw:1.05,dn:-1.3,sx:[-1.05,1.15],sz:[-.15,.5],ex:[-1.45,-1.95],jaw:.25,hx:.1,hy:-.75,mad:1,sn:1},HIT={lean:.36,tw:-.75,dn:-.6,sx:[.6,-1.42+(11-yt)/15],sz:[.15,-.1],ex:[-1.6,0],jaw:.65,hx:.1,hy:.5,mad:1,sn:1},JOY={lean:-.2,dn:.4,sx:[-.45,-.45],sz:[-.6,-.6],ex:[-1.55,-1.55],jaw:.6,hx:-.3,mad:-.3,sn:.3};
    /* el braç que pega busca l'angle just perquè el puny acabi a la cara, sigui quina sigui l'alçada del jugador */
    {const T0=V(a.x+dir.x*2.2,a.y+yt,a.z+dir.z*2.2),w=V(0,0,0),X=[HIT.sx[1],HIT.sz[1],HIT.tw,0],stp=[.3,.3,.3,2.5];g.rotation.set(0,yF,0);
      const cost=()=>{g.position.set(stop.x+fw.x*(4.25+X[3]),stop.y,stop.z+fw.z*(4.25+X[3]));HIT.sx[1]=X[0];HIT.sz[1]=X[1];HIT.tw=X[2];pose(HIT);g.updateMatrixWorld(true);return G.fists[1].getWorldPosition(w).distanceTo(T0)+Math.abs(X[2]+.75)*1.5+Math.abs(X[3])*.12};
      let c=cost();for(let n=0;n<7;n++){for(let q=0;q<4;q++)for(const d of[1,-1]){X[q]+=d*stp[q];const e=cost();if(e<c){c=e;break}X[q]-=d*stp[q]}for(let q=0;q<4;q++)stp[q]*=.72}cost();G.lunge=4.25+X[3];G.miss=G.fists[1].getWorldPosition(w).distanceTo(T0)}
    const beat=(o,k,n)=>{const w=Math.sin(k*Math.PI*n),q={...o};q.sx=[o.sx[0]-Math.max(0,w)*.75,o.sx[1]-Math.max(0,-w)*.75];q.ex=[o.ex[0]-Math.max(0,-w)*.35,o.ex[1]-Math.max(0,w)*.35];return q};
    /* càmera del costat del mar, una mica darrere del jugador: se li veu la cara al goril·la */
    const side=V(-dir.z,0,dir.x);if(side.dot(V(cam.pos.x-a.x,0,cam.pos.z-a.z))<0)side.negate();
    const seen=this._gorSide(from,to,a,dir,stop,side);side.multiplyScalar(seen.s);
    const set=(c,l)=>{cam.pos.copy(c);cam.pos.y=Math.max(c.y,H(c.x,c.z)+3.5);cam.look.copy(l);cam.tpos.copy(cam.pos);cam.tlook.copy(l)},pt=(d,s,y)=>V(a.x+dir.x*d+side.x*s,a.y+y,a.z+dir.z*d+side.z*s);
    const c0=cam.pos.clone(),l0=cam.look.clone(),c1=pt(-7,45,13),l1=pt(12,0,11),c2=pt(-19,33,12),l2=pt(12,0,12.5),c4=pt(6,37,11),l4=pt(8,0,11);
    p.pos=to;const b=this.slot(p);p.pos=from;const B=V(b.x,b.y,b.z),tv=V(b.x-a.x,0,b.z-a.z).normalize();
    /* la càmera del vol, pel costat lliure; qui sigui a la casella d'arribada s'aparta cap a l'altre */
    const tq=V(-tv.z,0,tv.x).multiplyScalar(seen.f),mates=players.filter(q=>q!==p&&q.pos===to&&!q.inV&&!q.stake);
    if(mates.length)this._walk(mates.map((q,i)=>{const Q=PATH[to];let x=Q.x-tq.x*(17+i*7)-tv.x*4,z=Q.z-tq.z*(17+i*7)-tv.z*4;if(Math.abs(H(x,z)-Q.y)>6){x=Q.x-tv.x*(15+i*7);z=Q.z-tv.z*(15+i*7)}return[q,{x,y:H(x,z)+.3,z}]}),500);
    g.position.set(start.x,H(start.x,start.z),start.z);g.rotation.set(0,yF,0);pose(RUN);root.add(g);
    try{
      /* 1. arriba corrent amb els artells; el terra tremola a cada passa */
      play('rumble');let st=0;
      await anim(620,k=>{const x=start.x+(stop.x-start.x)*k,z=start.z+(stop.z-start.z)*k,ph=k*Math.PI*6;g.position.set(x,H(x,z)+Math.abs(Math.sin(ph))*1.2,z);const o={...RUN,sx:[-.9+Math.sin(ph)*.6,-.9-Math.sin(ph)*.6],lean:.75+Math.cos(ph*2)*.06};pose(o);legs[0].rotation.x=-Math.sin(ph)*.7;legs[1].rotation.x=Math.sin(ph)*.7;
        const f=Math.floor(k*6);if(f>st){st=f;cam.shake=Math.max(cam.shake,.22);this.burst(x+fw.x*5,H(x,z)+.6,z+fw.z*5,{n:3,col:0xd9c7a0,speed:8,up:1,g:7,size:.9,life:.4,grow:1})}const e=sm(k*1.6);set(c0.clone().lerp(c1,e),l0.clone().lerp(l1,e))});
      legs.forEach(l=>l.rotation.x=0);
      /* 2. s'aixeca rugint i es pica el pit; el jugador fa un bot d'espant */
      play('rumble');cam.shake=.6;this.pose(p,'sad');
      await anim(190,k=>{pose(mixp(RUN,ROAR,sm(k)));p.g.position.y=a.y+Math.sin(k*Math.PI)*3;sp.air=Math.sin(k*Math.PI);set(c1.clone().lerp(c2,k*.4),l1.clone().lerp(l2,k*.4))});p.g.position.y=a.y;sp.air=0;let bt=0;
      await anim(430,k=>{pose(beat(ROAR,k,5));const f=Math.floor(k*5);if(f>bt){bt=f;cam.shake=Math.max(cam.shake,.3)}p.g.position.x=a.x+Math.sin(k*70)*.15;set(c1.clone().lerp(c2,.4+k*.6),l1.clone().lerp(l2,.4+k*.6))});p.g.position.x=a.x;
      /* 3. primer pla: arrufa les celles, ensenya les dents i treu fum pel nas */
      pose(MAD);g.updateMatrixWorld(true);const hp=head.localToWorld(V(0,-.1,1)),cf=V(hp.x+fw.x*17+side.x*14,hp.y+1.2,hp.z+fw.z*17+side.z*14),cg=V(hp.x+fw.x*14+side.x*10,hp.y+.4,hp.z+fw.z*14+side.z*10);let pf=0;
      await anim(560,k=>{const o=mixp({...ROAR,mad:.2,sn:.2,jaw:.3},MAD,sm(k*2.6));o.hx+=Math.sin(k*70)*.012;o.hy=.12*Math.sin(k*5);pose(o);if(k>[.34,.62,9][pf]){pf++;play('tick');for(const s of[-1,1]){const q=head.localToWorld(V(s*.5,-.7,3.75));this.burst(q.x,q.y,q.z,{n:4,col:0xf1f0f5,speed:4.5,g:-3,size:.42,life:.45,grow:1})}}set(cf.clone().lerp(cg,sm(k*1.2)),hp)});
      /* 4. carrega el puny enrere girant tot el cos, un instant quiet, i cop */
      p.g.position.copy(a);await anim(230,k=>{const e=1-Math.pow(1-k,3);pose(mixp(MAD,WIND,e));sp.scale.set(W0*(1+.06*e),17*(1-.1*e),1);set(c4,l4)});await anim(110,k=>{pose({...WIND,tw:1.05+.06*k});set(c4,l4)});
      play('whoosh');const g0=g.position.clone(),h0=stop.y;
      await anim(95,k=>{const e=k*k;pose(mixp(WIND,HIT,e));g.position.set(g0.x+fw.x*G.lunge*e,h0,g0.z+fw.z*G.lunge*e);legs[1].rotation.x=-.5*e;legs[0].rotation.x=.45*e;set(c4,l4)});
      /* 5. impacte: el puny l'aixafa i tot queda congelat un moment */
      play('crash');cam.shake=1.5;sp.face=Math.atan2(cam.pos.x-a.x,cam.pos.z-a.z);const hy=a.y+yt,c5=c4.clone().lerp(l4,.16);this._wave(a.x,a.y+1,a.z,0xffffff,11,320);this.burst(a.x+dir.x,hy,a.z+dir.z,{n:9,cols:[0xffffff,0xffe08a],speed:20,g:0,size:.6,life:.25});
      await anim(150,k=>{sp.scale.set(W0*(.62+.05*k),17*1.12,1);sp.material.rotation=0;p.g.position.set(a.x+fw.x*(1+k*.6),a.y+.8,a.z+fw.z*(1+k*.6));set(c5,l4)});delete sp.face;
      /* 6. vol: la càmera recula davant seu i al fons el goril·la es pica el pit, content */
      const N=from-to,ms=900+N*35,f0=p.g.position.clone(),HGT=13+N*2,cc=V(0,0,0),lc=V(0,0,0);play('whoosh');
      await anim(ms,k=>{const e=k*.75+.25*sm(k),q=p.g.position;q.set(f0.x+(B.x-f0.x)*e,f0.y+(B.y-f0.y)*e+4*k*(1-k)*HGT,f0.z+(B.z-f0.z)*e);sp.material.rotation=Math.PI*4*(1-Math.pow(1-k,1.35));sp.air=.6+Math.sin(k*34)*.4;const r=sm(k/.12);sp.scale.set(W0*(.67+.33*r),17*(1.12-.12*r),1);
        pose(beat(mixp(HIT,JOY,sm(k*4)),k,ms/85));legs.forEach(l=>l.rotation.x*=.85);body.position.y+=Math.abs(Math.sin(k*20))*.4;
        cc.set(q.x+tv.x*27+tq.x*15,q.y+7-4*k*(1-k)*3,q.z+tv.z*27+tq.z*15);lc.set(q.x-tv.x*3,q.y+7.5,q.z-tv.z*3);const w=sm(k/.3);if(w<1){const u=w;cc.lerpVectors(c5,cc,u).addScaledVector(side,Math.sin(u*Math.PI)*17);lc.lerpVectors(l4,lc,sm(k/.13))}set(cc,lc)});
      /* 7. cau de cul, rebota i surt el -N; el goril·la se'n va d'un salt */
      p.pos=to;sp.material.rotation=0;sp.air=0;sp.scale.set(W0,17,1);p.g.position.copy(B);this.pose(p,'sit');sp.bum=1;play('fall');cam.shake=.7;this.burst(b.x,b.y+1,b.z,{n:11,col:0xd9c7a0,speed:11,up:1,g:7,size:1,life:.55,grow:1});this._wave(b.x,b.y+.5,b.z,0xffffff,8,300);this._pop(String(to-from),b.x,b.y+17,b.z,{col:'#ff5a5f',size:7,ms:900});
      const g1=g.position.clone(),g2=g1.clone().addScaledVector(side,-60);g2.y=H(g2.x,g2.z);const y2=Math.atan2(-side.x,-side.z);
      anim(700,k=>{const e=sm((k-.15)/.85);g.position.lerpVectors(g1,g2,e);g.position.y=H(g.position.x,g.position.z)+Math.abs(Math.sin(e*Math.PI*2))*6;g.rotation.y=yF+angd(y2-yF)*sm(k*3.5);pose({...RUN,sx:[-.9+Math.sin(k*22)*.6,-.9-Math.sin(k*22)*.6]})}).then(()=>root.remove(g));
      const c7=cam.pos.clone(),l7=cam.look.clone(),c8=c7.clone().addScaledVector(tv,5).add(V(0,3,0)),l8=V(b.x,b.y+10.5,b.z);
      await anim(620,k=>{const q=Math.exp(-k*4)*Math.cos(k*13);sp.scale.set(W0*(1+q*.2),17*(1-q*.24),1);p.g.position.y=B.y+(k<.45?Math.sin(k/.45*Math.PI)*2.6:0);const e=sm(k*1.8);set(c7.clone().lerp(c8,e),l7.clone().lerp(l8,e))});
    }finally{p.pos=to;delete sp.face;sp.air=0;sp.bum=0;sp.material.rotation=0;sp.scale.set(W0,17,1)}
    this.focus(p);{const h=b;p.g.position.set(h.x,h.y,h.z)}await this._walk(mates.map(q=>[q,this.slot(q)]),300);this.place();
  },
  /* OVNI, uns 5 s: arriba i se l'endú A amb el raig, vola fins a B, al mateix raig puja B i baixa A i es creuen,
     torna, deixa B on era A, l'extraterrestre saluda i se'n va. Càmera baixa i a prop */
  async ufoSwap(a,b){
    const THREE=T(),V=(x,y,z)=>new THREE.Vector3(x,y,z),{g,spin,top,beam,lights,alien,head,arms}=kept('ufo'),play=(n,o)=>window.Sfx&&Sfx.play(n,o),W0=17*368/1160,sm=k=>{k=Math.max(0,Math.min(1,k));return k*k*(3-2*k)};
    if(a.pos!==b.pos){this._aside(a,1);this._aside(b,1)}
    const A=a.g.position.clone(),B=b.g.position.clone(),pa=a.pos,pb=b.pos,HOV=25,hy=P=>P.y+HOV;BEAM.uO.value=BEAM.uS.value=0;beam.visible=false;root.add(g);cam.mode='follow';
    let hi=Math.max(A.y,B.y);for(let k=0;k<=20;k++)hi=Math.max(hi,H(A.x+(B.x-A.x)*k/20,A.z+(B.z-A.z)*k/20));const cruise=hi+38;
    const set=(c,l)=>{cam.pos.copy(c);cam.pos.y=Math.max(c.y,H(c.x,c.z)+3.5);cam.look.copy(l);cam.tpos.copy(cam.pos);cam.tlook.copy(l)};
    /* pla de cada lloc: des de fora de l'illa, baix; si hi ha res al mig, més amunt */
    const view=(P,i)=>{const o=V(P.x,0,P.z);if(o.length()<5)o.set(0,0,1);o.normalize();const s=V(-o.z,0,o.x),Q=PATH[i],el=this._clearEl(Q.x,Q.y,Q.z,new THREE.Vector2(o.x,o.z),40),e=el<.6?.17:el*.62,D=53;
      const c=V(P.x+(o.x*Math.cos(e)+s.x*.16)*D,P.y+9+Math.sin(e)*D*.8,P.z+(o.z*Math.cos(e)+s.z*.16)*D);return{o,c,l:V(P.x,P.y+15.5,P.z),r:V(c.z-P.z,0,P.x-c.x).normalize(),yaw:Math.atan2(c.x-P.x,c.z-P.z)}};
    const vA=view(A,pa),vB=view(B,pb);
    /* la nau: s'inclina cap a on va; la cabina mira sempre a la càmera */
    const Y=V(0,1,0),ax=V(1,0,0);let lx=0,lz=0,wave=0,pull=0;const t0=performance.now();
    const lean=(d,q)=>{lx=d.x*q;lz=d.z*q},tick=()=>{const t=(performance.now()-t0)/1000,q=Math.hypot(lx,lz);BEAM.uT.value=t%600;if(q>1e-4)ax.set(lz/q,0,-lx/q);g.quaternion.setFromAxisAngle(ax,q);spin.rotation.y=t*2.6;top.rotation.y=Math.atan2(cam.pos.x-g.position.x,cam.pos.z-g.position.z);
      const f=Math.floor(t*7)%2;lights[0].material.color.setHex(f?0xffe08a:0xff5d8f);lights[1].material.color.setHex(f?0x5df2e0:0xffffff);
      head.rotation.set(.1+.16*pull+Math.sin(t*3)*.05,Math.sin(t*2.1)*.22*(1-wave),Math.sin(t*(wave?9:2.6))*(.07+.09*wave));arms[0].rotation.set(-.25+Math.sin(t*16)*.22*pull,0,0);arms[1].rotation.set((-.25-Math.sin(t*16)*.22*pull)*(1-wave)-.15*wave,0,wave*(2.1+Math.sin(t*15)*.38));arms[1].scale.setScalar(1+.95*wave);arms[1].position.x=.82+.35*wave}; /* saluda amb el braç ben estirat, que el cap no el tapi */
    const dust=(P,n)=>this.burst(P.x,P.y+.6,P.z,{n,col:0xe3efcf,speed:12,up:1,g:4,size:.8,life:.5,grow:1});
    const beamOn=async(on,ms)=>{beam.scale.y=HOV-1.9;if(on){BEAM.uO.value=1;beam.visible=true}await anim(ms||130,k=>{BEAM.uS.value=on?k*1.07:(1-k)*1.07;tick()});if(!on){BEAM.uO.value=0;beam.visible=false}};
    /* un jugador dins el raig: u alçada (0 terra, 1 dins la nau), th angle dins el con, rad distància al centre, w voltes */
    const ride=(p,P,u,th,rad,w,v,k)=>{const s=p.spr,q=1-.68*sm((u-.7)/.3);p.g.position.set(P.x+v.r.x*Math.cos(th)*rad+v.o.x*Math.sin(th)*rad,P.y+u*(HOV-5),P.z+v.r.z*Math.cos(th)*rad+v.o.z*Math.sin(th)*rad);
      s.face=v.yaw+w;s.air=.55+Math.sin(k*30+(p===a?0:2))*.4;s.material.rotation=Math.sin(k*8+(p===a?0:1.5))*.28*Math.min(1,u*6);s.scale.set(W0*q,17*q,1)};
    const rest=p=>{const s=p.spr;delete s.face;s.air=0;s.material.rotation=0;s.scale.set(W0,17,1);p.g.visible=true};
    const squash=p=>anim(300,k=>{const q=Math.exp(-k*4)*Math.cos(k*14)*.2;p.spr.scale.set(W0*(1+q*.7),17*(1-q),1)});
    try{
      /* 1. arriba inclinada, frena sobre A i s'hi queda gronxant; A la mira espantat */
      const c0=cam.pos.clone(),l0=cam.look.clone(),dA=V(-vA.o.x*.45+vA.r.x*.9,0,-vA.o.z*.45+vA.r.z*.9).normalize(),fr=V(A.x-dA.x*105,hy(A)+34,A.z-dA.z*105);play('zone');
      await anim(520,k=>{const e=1-Math.pow(1-k,3);g.position.set(fr.x+(A.x-fr.x)*e,fr.y+(hy(A)-fr.y)*e-Math.sin(k*Math.PI)*4,fr.z+(A.z-fr.z)*e);lean(dA,k<.55?.42:.42-.75*sm((k-.55)/.25)+.33*sm((k-.8)/.2));const c=sm(k*1.7);set(c0.clone().lerp(vA.c,c),l0.clone().lerp(vA.l,c));tick();if(k>.4&&a.spr.material.map!=='sad')this.pose(a,'sad')});
      /* 2. el raig l'aixeca: primer tremola a terra, després puja giravoltant i pataleant */
      play('whoosh');await beamOn(1);dust(A,8);pull=1;cam.shake=.3;const c1=vA.c.clone().lerp(vA.l,.12);
      await anim(540,k=>{const u=k<.2?.05*(k/.2)+Math.sin(k*150)*.012:.05+.95*Math.pow((k-.2)/.8,1.7);ride(a,A,u,0,0,Math.max(0,k-.2)*7.8,vA,k*1.2);lean(vA.r,Math.sin(k*9)*.05);set(vA.c.clone().lerp(c1,sm(k)),vA.l);tick()});
      a.g.visible=false;play('tick');await beamOn(0,100);pull=0;
      /* 3. vol: la càmera va al costat de la nau */
      const fly=async(F,G2,v2,ms)=>{const f=V(F.x,hy(F),F.z),e2=V(G2.x,hy(G2),G2.z),d=V(e2.x-f.x,0,e2.z-f.z);if(d.length()<1)d.set(1,0,0);d.normalize();const sd=V(-d.z,0,d.x),m=V((f.x+e2.x)/2,0,(f.z+e2.z)/2);if(sd.dot(m)<0)sd.negate();
        const cc=cam.pos.clone(),ll=cam.look.clone(),c=V(0,0,0),l=V(0,0,0);let n=0;play('whoosh');
        await anim(ms,k=>{const e=ease(k),up=Math.sin(k*Math.PI);g.position.set(f.x+(e2.x-f.x)*e,f.y+(e2.y-f.y)*e+up*(cruise-Math.max(f.y,e2.y)),f.z+(e2.z-f.z)*e);lean(d,.5*Math.sin(k*Math.PI*2)*(k<.5?1:.75));const q=g.position;
          if(k*9>n&&k<.85){n++;this.burst(q.x-d.x*8,q.y-1,q.z-d.z*8,{n:2,cols:[0x8ffff0,0xffffff],speed:5,g:2,size:.6,life:.5})}
          c.set(q.x+sd.x*41+d.x*13,q.y+8,q.z+sd.z*41+d.z*13);l.set(q.x,q.y+1,q.z);const w=sm(k*2.8);if(w<1){c.lerpVectors(cc,c,w);l.lerpVectors(ll,l,w)}const w2=sm((k-.58)/.42);c.lerp(v2.c,w2);l.lerp(v2.l,w2);set(c,l);tick()});lean(d,0)};
      const far=Math.min(1,Math.hypot(B.x-A.x,B.z-A.z)/300);this.pose(b,'sad');await fly(A,B,vB,540+140*far);
      /* 4. al mateix raig, B puja i A baixa: fan mitja volta l'un al voltant de l'altre i es creuen de costat */
      a.pos=pb;b.pos=pa;const sB=this.slot(a),sA=this.slot(b);await beamOn(1,110);dust(B,8);pull=1;a.g.visible=true;play('swap');const c2=vB.c.clone().lerp(vB.l,.1);
      await anim(840,k=>{const u=k<.12?.04*(k/.12):.04+.96*sm((k-.12)/.88),r=4.7*Math.pow(Math.sin(k*Math.PI),.7),th=(k-.5)*2.6;ride(b,B,u,th,r,th*1.5,vB,k*1.6);const A2={x:B.x+(sB.x-B.x)*sm(k*1.2),y:sB.y,z:B.z+(sB.z-B.z)*sm(k*1.2)};ride(a,A2,1-sm(k/.94),th+Math.PI,r,-th*1.5,vB,k*1.6);set(vB.c.clone().lerp(c2,Math.sin(k*Math.PI)),vB.l);tick()});
      b.g.visible=false;rest(a);a.g.position.set(sB.x,sB.y,sB.z);dust(sB,6);play('land');squash(a);await beamOn(0,100);pull=0;
      /* 5. torna i deixa B on era A */
      await fly(B,A,vA,460+130*far);await beamOn(1,100);b.g.visible=true;pull=1;
      await anim(400,k=>{ride(b,sA,1-k*k*(1.6-.6*k),0,0,(1-k)*5.5,vA,k);set(vA.c,vA.l);tick()});rest(b);b.g.position.set(sA.x,sA.y,sA.z);dust(sA,8);cam.shake=.35;play('fall');squash(b);beamOn(0,120);pull=0;
      /* 6. l'extraterrestre s'inclina cap a nosaltres i saluda; se'n va disparat per sobre la càmera */
      const g0=g.position.clone(),tc=V(vA.c.x-g0.x,0,vA.c.z-g0.z).normalize();
      const c4=vA.c.clone().lerp(g0,.17),l4=V(A.x,A.y+16.2,A.z);await anim(560,k=>{const w=sm(k*2.2);wave=sm(k*5);alien.position.y=1.9+.55*w;lean(tc,.34*sm(k*3));g.position.set(g0.x+tc.x*5*sm(k*2),g0.y-3*sm(k*2)+Math.sin(k*12)*.4,g0.z+tc.z*5*sm(k*2));set(vA.c.clone().lerp(c4,w),vA.l.clone().lerp(l4,w));tick()});
      play('whoosh');const g1=g.position.clone(),dv=vA.r.clone().multiplyScalar(-1).addScaledVector(tc,.35).normalize();
      anim(420,k=>{set(c4.clone().lerp(vA.c,sm(k*1.6)),l4.clone().lerp(vA.l,sm(k*1.6)));const e=k<.22?-.03*Math.sin(k/.22*Math.PI):Math.pow((k-.22)/.78,2);wave=1-k;lean(dv,k<.22?-.25*sm(k*5):.55);g.position.set(g1.x+dv.x*170*e,g1.y+62*e,g1.z+dv.z*170*e);tick()}).then(()=>{root.remove(g);BEAM.uO.value=0});await sleep(300);
    }finally{rest(a);rest(b)}
    this.place();this.focus(b);
  },

  /* ---- daus: primer pla del jugador, que salta i colpeja els blocs amb el cap ---- */
  /* cantells i puntes rodons de veritat: el cub es corba cap a una esfera només a la vora */
  _dieGeo(){if(this._dg)return this._dg;const THREE=T(),n=14,h=2.5,r=.78,q=h-r,g=new THREE.BoxGeometry(5,5,5,n,n,n),p=g.attributes.position,u=g.attributes.uv,w=x=>Math.sign(x)*(Math.abs(x)<.01?0:Math.pow(Math.sin(Math.abs(x)*Math.PI/2),.8)),v=new THREE.Vector3(),c=new THREE.Vector3(),N=[];
    for(let i=0;i<p.count;i++){v.set(w(p.getX(i)/h)*h,w(p.getY(i)/h)*h,w(p.getZ(i)/h)*h);c.copy(v).clampScalar(-q,q);v.sub(c).normalize();N.push(v.x,v.y,v.z);c.addScaledVector(v,r);p.setXYZ(i,c.x,c.y,c.z);u.setXY(i,(w(u.getX(i)*2-1)+1)/2,(w(u.getY(i)*2-1)+1)/2)}
    g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));return this._dg=g},
  /* dau normal, blanc; el dau extra és d'or (d6), de plata (d3) o de bronze (d2) */
  _dieMat(v,kind){this._dt=this._dt||{};const key=v+':'+kind;if(this._dt[key])return this._dt[key];const THREE=T(),col={w:'#ffffff',6:'#f6bf2f',3:'#cdd6e2',2:'#cf8247'}[kind];
    const t=canvasTex(256,256,(g,w,h)=>{g.fillStyle=col;g.fillRect(0,0,w,h);const A=72,B=128,D=184,P={1:[[B,B]],2:[[A,A],[D,D]],3:[[A,A],[B,B],[D,D]],4:[[A,A],[D,A],[A,D],[D,D]],5:[[A,A],[D,A],[B,B],[A,D],[D,D]],6:[[A,A],[D,A],[A,B],[D,B],[A,D],[D,D]]}[v];
      for(const [x,y] of P){const r=v===1?34:24,q=g.createRadialGradient(x,y+r*.45,r*.2,x,y,r);q.addColorStop(0,'#3c5270');q.addColorStop(1,'#152030');g.fillStyle=q;g.beginPath();g.arc(x,y,r,0,7);g.fill();g.lineWidth=3;g.strokeStyle='rgba(255,255,255,.55)';g.beginPath();g.arc(x,y+1.5,r,.25,2.9);g.stroke()}});
    return this._dt[key]=new THREE.MeshStandardMaterial({map:t,roughness:.22,metalness:kind==='w'?0:.35,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.5})},
  /* cares especials (OVNI i dinosaures): fons de color i la imatge al damunt */
  async faceMats(list){const THREE=T(),c={};return Promise.all(list.map(f=>c[f.img]||(c[f.img]=new Promise(r=>{const im=new Image(),mk=()=>{const map=canvasTex(512,512,(g,w,h)=>{g.scale(2,2);w=h=256;const gr=g.createRadialGradient(128,110,20,128,128,180);gr.addColorStop(0,f.color);gr.addColorStop(1,'#'+new THREE.Color(f.color).lerp(new THREE.Color(0x1a1020),.22).getHexString());g.fillStyle=gr;g.fillRect(0,0,w,h);const S=f.txt?168:212,cy=f.txt?104:128;if(im.naturalWidth){const k=Math.min(S/im.naturalWidth,S/im.naturalHeight),a=im.naturalWidth*k,b=im.naturalHeight*k;g.drawImage(im,128-a/2,cy-b/2,a,b)}
      /* vora blanca i, si n'hi ha, el número gros a baix */g.lineWidth=12;g.strokeStyle='rgba(255,255,255,.9)';g.beginPath();g.roundRect(14,14,228,228,34);g.stroke();if(f.txt){g.font="400 76px 'Titols',sans-serif";g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=14;g.strokeStyle='#1f2d3d';g.strokeText(f.txt,128,206);g.fillStyle='#fff';g.fillText(f.txt,128,206)}});r(new THREE.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.5,roughness:.3}))};im.onload=mk;im.onerror=mk;im.src=f.img})))) },
  /* dice: llista de cares (6, 3, 2) o un sol dau amb {mats:[6 materials]} */
  async diceShow(p,dice){
    const THREE=T(),L={6:[1,6,3,4,2,5],3:[1,1,2,2,3,3],2:[1,2,1,2,1,2]};
    const P=p.g.position.clone(),n=dice.length,blocks=[];
    const o=p.inV?new THREE.Vector2(P.x-VI.x,P.z-VI.z):new THREE.Vector2(P.x,P.z);if(o.length()<.01)o.set(1,0);o.normalize();
    const side=new THREE.Vector3(-o.y,0,o.x);
    dice.forEach((sd,i)=>{const mats=sd.mats||(L[sd]||L[6]).map(v=>this._dieMat(v,i?sd:'w'));
      const m=new THREE.Mesh(this._dieGeo(),mats);const off=((n-1)/2-i)*6.4;m.position.set(P.x+side.x*off,P.y+23,P.z+side.z*off);m.castShadow=true;m.userData.sd=sd;m.userData.spin=true;root.add(m);blocks.push(m)});
    /* pla del dau: personatge sencer (per damunt del rètol de baix) i daus a dalt; s'hi acosta suau */
    cam.mode='follow';cam.tpos.set(P.x+o.x*55,P.y+15,P.z+o.y*55);cam.tlook.set(P.x,P.y+11,P.z);this._fly(600);
    const B={p,P,o,blocks,live:true};
    (async()=>{let l=await frame();while(B.live){const n=await frame(),f=Math.min(3,(n-l)/16.67);l=n;blocks.forEach((m,i)=>{if(m.userData.spin){m.rotation.x+=(.21+i*.03)*f;m.rotation.y+=.17*f;m.position.y=P.y+23+Math.sin(n/260+i)*.6}})}})(); /* gira segons el temps que ha passat: abans, si es perdia un fotograma, el dau s'encallava */
    p.spr.dice='wait';await sleep(650);return B;
  },
  async diceHit(B,vals){
    const THREE=T(),{p,P,o,blocks}=B,face=[1,6,3,4,2,5],J=p.spr.diceStay?0:p.spr.diceUp||1/* hi ha skins que el piquen de lluny, sense saltar */,sides={6:[1,6,3,4,2,5],3:[1,1,2,2,3,3],2:[1,2,1,2,1,2]};
    p.spr.dice='hit';setTimeout(()=>{delete p.spr.dice},900);
    /* ajup-se i salta */
    await anim(180,k=>{p.g.position.y=P.y-k*.8*J;p.spr.scale.y=17*(1-k*.12*Math.min(1,J))});
    await anim(260,k=>{p.g.position.y=P.y+(-.8+6.2*Math.sin(k*Math.PI/2))*J;p.spr.air=k*Math.min(1,J);p.spr.scale.y=17*(J?.88+.24*k:1)});
    cam.shake=.5;
    /* cop: els blocs salten i mostren el número cap a la càmera */
    const target=new THREE.Vector3(P.x+o.x*55,P.y+15,P.z+o.y*55);
    blocks.forEach((m,i)=>{m.userData.spin=false;const sd=m.userData.sd,list=sides[sd]||sides[6],opts=list.map((v,k)=>v===vals[i]?k:-1).filter(k=>k>=0),fi=sd.mats?vals[i]:opts[Math.floor(Math.random()*opts.length)];
      /* orientació: la cara fi (ordre BoxGeometry: +x,-x,+y,-y,+z,-z) mirant a la càmera */
      /* cara fi cap a la càmera i dreta (sense inclinar) */
      const FE=[[0,-Math.PI/2,0],[0,Math.PI/2,0],[Math.PI/2,0,0],[-Math.PI/2,0,0],[0,0,0],[0,Math.PI,0]][fi];
      const want=target.clone().sub(m.position);const yaw=Math.atan2(want.x,want.z);
      const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(0,yaw,0)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...FE)));
      m.userData.q0=m.quaternion.clone();m.userData.q1=q;m.userData.y0=m.position.y;
      this.burst(m.position.x,m.position.y,m.position.z,{n:18,col:0xffd166})});
    await Promise.all([
      anim(260,k=>{p.g.position.y=P.y+5.4*(1-k*k)*J;p.spr.air=(1-k)*Math.min(1,J);p.spr.scale.y=17}),
      anim(520,k=>{blocks.forEach(m=>{m.quaternion.copy(m.userData.q0).slerp(m.userData.q1,ease(k));m.position.y=m.userData.y0+Math.sin(k*Math.PI)*3.5;m.scale.setScalar(1+.25*Math.sin(k*Math.PI))})})]);
    p.g.position.y=P.y;p.spr.scale.y=17;
    await anim(250,k=>blocks.forEach(m=>m.scale.setScalar(1+.3*Math.sin(k*Math.PI))));
  },
  diceHide(B){B.live=false;delete B.p.spr.dice;const bl=B.blocks;(async()=>{await anim(300,k=>bl.forEach(m=>m.scale.setScalar(Math.max(.01,1-k))));bl.forEach(m=>root.remove(m))})()},
  /* la trampa de pedra empeny el jugador pel precipici i acaba dins el volcà */
  /* el mur rebenta per a tothom: els blocs surten volant i en queda només la runa */
  /* algú supera l'ogre: li clava dues puntades i un cop de puny; l'ogre, derrotat i trist, se'n va a seure al seu tron (el pas queda obert per a tothom) */
  /* un cop: agafa embranzida, colpeja (amb un instant congelat) i torna a la guàrdia. d = cap on pega */
  async blow(p,st,d,{kind,side,up=0,reach=3.4,big,on}){const s=p.spr,A=s.act={kind:s.moves&&s.moves[big?'big':kind]||kind,side,w:0,h:0},back=st.clone().addScaledVector(d,big?-5:-1.6),hit=st.clone().addScaledVector(d,reach);
    /* de perfil, però una mica girat cap a la càmera */const y0=Math.atan2(d.x,d.z),yc=Math.atan2(C.position.x-st.x,C.position.z-st.z);s.face=y0+angd(yc-y0)*.22;
    await anim(big?420:190,k=>{A.w=ease(k);p.g.position.lerpVectors(st,back,ease(k))});
    await anim(big?210:90,k=>{A.h=k*k;p.g.position.lerpVectors(back,hit,k);p.g.position.y+=Math.sin(k*Math.PI/2)*up});A.h=1;on();await sleep(big?170:70);
    await anim(big?420:170,k=>{A.h=1-k;A.w=0;p.g.position.lerpVectors(hit,st,ease(k));p.g.position.y+=up*(1-k*k)})},
  /* L'OGRE SOGRE, uns 5 s: rugit a la cara, tres cops ràpids (cadascun des d'un angle), puntada voladora congelada i l'ogre, atordit, cau assegut al tron, que s'esquerda */
  async wallBreak(p){if(!WALL||WALL.broken)return;WALL.broken=true;WALL.g.visible=false;const THREE=T(),V=(x,y,z)=>new THREE.Vector3(x,y,z),o=OGRE,P0=o.home.p.clone(),d=WALL.d,b=WALL.sit,play=n=>window.Sfx&&Sfx.play(n),crack=WALL.th.userData.crack;
    const seated=()=>{o.g.position.set(b.x,b.y,b.z);o.g.rotation.set(0,WALL.sitR,0);opSet(o,OP.sit);o.body.position.y=-.1;o.body.rotation.set(0,0,0);o.legs.forEach(l=>l.rotation.set(-1.3,0,0));o.head.rotation.set(.6,0,0);o.jaw.rotation.x=0;o.jelly.value.set(0,0,0);o.buckle.position.z=6.35;o.pain.visible=o.dizzy.visible=o.stars.visible=false;o.brows.forEach((q,i)=>q.rotation.z=(i?1:-1)*.4);crack.visible=WALL.th.visible=true;WALL.th.scale.set(1,1,1)};
    cam.mode='follow';if(!p){seated();this.focus(players[0]);return}
    /* l'ogre i el tron passen a les ombres que es mouen tots de cop: si no, l'ombra de tota l'illa es refà a cada peça que es belluga i fa estrebades */
    for(const g of[o.g,WALL.th])g.traverse(m=>{if(m._om){m._om.k=2;m._om.r=0}});if(this._sh)this._sh.redo();
    const S=uphill(P0,d,18).negate(),s=p.spr,W=17*368/1160,pt=(a,l,h)=>V(P0.x+d.x*a+S.x*l,P0.y+h,P0.z+d.z*a+S.z*l),shot=(c,l)=>{cam.pos.copy(c);cam.pos.y=Math.max(c.y,H(c.x,c.z)+3);cam.look.copy(l);cam.tpos.copy(cam.pos);cam.tlook.copy(l)},yF=Math.atan2(d.x,d.z),
      from=p.g.position.clone(),st=pt(-10.5,0,0);st.y=H(st.x,st.z)+1.2;
    /* l'ogre encaixa: cap i cos reculen i tornen, cara de dolor i la panxa fa onades. Cada cop nou talla l'anterior */
    let hn=0;const hurt=({belly,up,side,big})=>{const n=++hn;o.pain.visible=true;return anim(big?620:460,k=>{if(n!==hn)return;const v=k<.12?k/.12:Math.pow(1-(k-.12)/.88,2)*Math.cos((k-.12)*7);
      o.body.rotation.x=(belly?.2:-(big?.5:.2))*v;o.head.rotation.set((belly?.4:up?-.85:-.3)*v,side*(up?.15:.5)*v,-side*.25*v);o.jaw.rotation.x=.25+.5*Math.abs(v);o.brows.forEach((q,i)=>q.rotation.z=(i?1:-1)*.4);
      const j=belly?1:.35;o.jelly.value.set(j*2.1*Math.max(-.4,k<.12?k/.12:Math.exp(-(k-.12)*5)*Math.cos((k-.12)*17)),j*.5*Math.sin(Math.min(1,k*6)*Math.PI/2)*(1-k),k);o.buckle.position.z=6.35-.75*o.jelly.value.x})};
    const boom=(y,big)=>{const q=pt(-5.5,0,y);cam.shake=big?1.5:.6;this._wave(q.x,q.y,q.z,0xffffff,big?10:5,big?320:200);play(big?'crash':'cop')};
    /* un cop: embranzida curta, cop, instant congelat i torna */
    const G0=s.ogre||[['punch',1,10,0],['punch',0,11,0],['punch',1,13,2.5,0,1],['kick',1,21,12,1,1]],big=G0.find(q=>q[4])||G0[G0.length-1],sm=G0.filter(q=>!q[4]),up3=sm.find((q,i)=>i>1&&q[5])||sm[sm.length-1];
    const strike=async(m,cam1,o2)=>{const[kind,side,,up=0]=m,reach=m[6]||3.6,A=s.act={kind:s.moves&&s.moves[kind]||kind,side,w:0,h:0},lluny=m[7]||0/* els que peguen de lluny (xuts, forca) s'hi planten més enrere */,s0=st.clone().addScaledVector(d,-lluny),bk=s0.clone().addScaledVector(d,-1.8),ht=s0.clone().addScaledVector(d,reach);ht.y+=up;
      const yc=Math.atan2(cam1[0].x-st.x,cam1[0].z-st.z);s.face=yF+angd(yc-yF)*.22;shot(...cam1);
      await anim(130,k=>{A.w=ease(k);p.g.position.lerpVectors(s0,bk,ease(k))});await anim(75,k=>{A.h=k*k;p.g.position.lerpVectors(bk,ht,k)});A.h=1;hurt(o2);boom(o2.belly?12:19);await sleep(65);
      await anim(130,k=>{A.h=1-k;A.w=0;p.g.position.lerpVectors(ht,s0,ease(k))})};
    p._rx=(p._rx||0)+1;this.pose(p,'');s.face=yF;s.scale.set(W,17,1);
    try{
      /* 1. s'hi planta al davant i l'ogre li rugeix a la cara: el vent se l'emporta enrere */
      WALL.th.visible=false; /* el tron taparia la càmera: torna a sortir a l'últim pla */shot(pt(-37,24,10),pt(-6,0,13));opTo(o,[-2.9,-.3,.45,-.7,3.0],260);
      await anim(280,k=>{p.g.position.lerpVectors(from,st,ease(k));p.g.position.y+=Math.sin(k*Math.PI)*4;o.head.rotation.x=-.45*ease(k);o.body.rotation.x=-.12*ease(k)});play('rumble');cam.shake=1.1;s.act={kind:'dive',tilt:0};
      const c1=pt(-37,24,10),c2=pt(-33,21,9),l1=pt(-6,0,13),r1=st.clone().addScaledVector(d,-3.5);let puff=0;
      await anim(720,k=>{const e=Math.min(1,k*6),w=1-Math.max(0,(k-.8)/.2);o.head.rotation.x=-.45+.38*e;o.head.rotation.z=Math.sin(k*46)*.05*w;o.jaw.rotation.x=1.05*e*w;o.body.rotation.x=-.12+.34*e*w;o.jelly.value.set(0,.16*w,k*1.5);
        s.act.tilt=(-.42+Math.sin(k*70)*.05)*e*w;p.g.position.lerpVectors(st,r1,ease(Math.min(1,k*1.4)));if(k*4>puff){puff++;this.burst(p.g.position.x,p.g.position.y+.8,p.g.position.z,{n:3,col:0xe6d8b8,speed:8,g:4,size:.8,life:.4})}shot(c1.clone().lerp(c2,k),l1)});
      s.act=null;opTo(o,OP.idle,200);
      /* 2. panxa, panxa i barbeta: de costat, per sobre l'espatlla de l'ogre i des de terra */
      await strike(sm[0],[pt(-9,41,9),pt(-5,0,12)],{belly:1,side:1});
      await strike(sm[1]||sm[0],[pt(10,37,22),pt(-7,0,10)],{belly:1,side:-1});
      await strike(up3,[pt(-21,30,4),pt(-4,0,15)],{up:1,side:1});
      /* 3. embranzida i puntada voladora: quiets un instant a l'impacte */
      /* el centaure es gira d'esquena i li clava una coça */const hs=s.horse,A=s.act={kind:hs?'coca':s.moves&&s.moves.big||big[0],side:big[1],w:0,h:0},bk=st.clone().addScaledVector(d,hs?-5:-8),ht=st.clone().addScaledVector(d,hs?2.6:big[6]||3.6),K1=pt(-10,48,11),L1=pt(-6,0,14);ht.y+=Math.max(8,big[3]||12);
      const yS=Math.atan2(S.x,S.z),y0=yF+angd(yS-yF)*.2,y1=yF+Math.PI+angd(yS-yF-Math.PI)*.12,dy=angd(y1-y0);s.face=y0;shot(K1,L1);await anim(hs?330:260,k=>{A.w=ease(k);if(hs)s.face=y0+dy*ease(Math.min(1,k*1.4));p.g.position.lerpVectors(st,bk,ease(k));s.scale.set(W*(1+.1*k),17*(1-.13*k),1)});play('whoosh');s.scale.set(W,17,1);
      await anim(200,k=>{A.h=k*k;p.g.position.lerpVectors(bk,ht,k);p.g.position.y+=Math.sin(k*Math.PI)*5});A.h=1;
      hn++;o.pain.visible=true;o.head.rotation.set(-.7,.35,-.3);o.body.rotation.x=-.25;o.jaw.rotation.x=.8;o.jelly.value.set(-.5,.3,.1);boom(21,1);cam.shake=.4;shot(K1.clone().lerp(L1,.24),pt(-5,0,17));await sleep(170);cam.shake=1.3;
      /* 4. fa tentines d'esquena fins al tron, amb estrelles i ulls d'espiral; el jugador cau dret amb una tombarella */
      o.pain.visible=false;o.dizzy.visible=o.stars.visible=true;const tf=V(Math.sin(WALL.sitR),0,Math.cos(WALL.sitR)),tr=V(tf.z,0,-tf.x);
      const og=o.g.position.clone(),r0=o.g.rotation.y,dr=angd(WALL.sitR-r0),bk0=opGet(o),pre=b.clone().addScaledVector(tf,5),sg=tr.x*(st.x-b.x)+tr.z*(st.z-b.z)<0?-1:1,pl=b.clone().addScaledVector(tf,12).addScaledVector(tr,-sg*19);pl.y=H(pl.x,pl.z)+1.2;pre.y=Math.max(b.y,H(pre.x,pre.z));
      const TC=b.clone().addScaledVector(tf,49).addScaledVector(tr,-sg*25),TL=b.clone().addScaledVector(tf,5).addScaledVector(tr,-sg*6);TC.y=Math.max(b.y+33,H(TC.x,TC.z)+12);TL.y+=15;let cut=0;
      anim(1900,k=>{o.stars.rotation.y=k*13;o.stars.scale.setScalar(Math.min(1,k*8))});
      await anim(860,k=>{const e=ease(k),w=1-k*.5;o.g.position.lerpVectors(og,pre,e);o.g.position.y+=Math.abs(Math.sin(k*13))*.7;o.g.rotation.y=r0+dr*ease(Math.min(1,k*1.5));o.g.rotation.z=Math.sin(k*13)*.13*w;o.legs[0].rotation.x=Math.sin(k*13)*.6;o.legs[1].rotation.x=-Math.sin(k*13)*.6;
        opSet(o,[-1.5+Math.sin(k*15)*.9,-.4,-1.5-Math.sin(k*15)*.9,-.4,bk0[4]]);o.head.rotation.set(-.3*(1-k),Math.sin(k*13)*.3,Math.cos(k*13)*.25);o.jaw.rotation.x=.35;o.body.rotation.x=-.25*(1-k);o.jelly.value.set(0,.3*(1-k),k);
        const f=Math.min(1,k/.42);p.g.position.lerpVectors(ht,st,f);p.g.position.y+=Math.sin(f*Math.PI)*5;s.material.rotation=f<1&&!hs&&!s.dret?f*Math.PI*2:0;if(hs)A.h=1-f;if(k>.42&&!cut){cut=1;s.act=null;s.material.rotation=0;play('land')}
        if(cut){WALL.th.visible=true;p.g.position.copy(pl);s.face=undefined;shot(TC,TL)}});
      /* 5. cau assegut: el tron s'esquerda i salten pedres */
      const o1=o.g.position.clone(),a1=opGet(o);await anim(230,k=>{const e=k*k;o.g.position.lerpVectors(o1,b,e);o.g.position.y+=Math.sin(k*Math.PI)*3;o.g.rotation.z=0;o.legs.forEach(l=>l.rotation.x=-1.3*e);o.body.rotation.x=-.2*k;o.body.position.y=-.1*k;opSet(o,a1.map((v,i)=>v+(OP.sit[i]-v)*e))});
      crack.visible=true;cam.shake=1.5;play('crash');for(const q of[-1,1]){const x=b.x+tr.x*q*9,z=b.z+tr.z*q*9;this.burst(x,b.y+6,z,{n:7,col:0xa39a8e,speed:20,g:45,size:1.1,life:.7,up:1})}this._wave(b.x+tf.x*4,H(b.x+tf.x*4,b.z+tf.z*4)+1,b.z+tf.z*4,0xe6d8b8,17,420);this.pose(p,'win');
      const j0=o.jaw.rotation.x;await anim(900,k=>{const q=Math.exp(-k*5)*Math.cos(k*22);WALL.th.scale.set(1+.03*q,1-.05*q,1+.03*q);o.body.rotation.x=.12*q-.2*(1-Math.min(1,k*3));o.jelly.value.set(1.3*Math.exp(-k*4)*Math.cos(k*18),.45*(1-k),k);o.buckle.position.z=6.35-.75*o.jelly.value.x;
        o.head.rotation.set(.6*ease(k),Math.sin(k*11)*.3*(1-k),Math.cos(k*11)*.2*(1-k));o.jaw.rotation.x=j0*(1-k);p.g.position.y=pl.y+Math.abs(Math.sin(k*Math.PI*2))*4});
    }finally{seated();hn++;s.act=null;delete s.face;s.material.rotation=0;s.scale.set(W,17,1)}
    this.place();this.focus(p)},
  async wallOpen(){},
  /* partida continuada: deixa l'illa tal com era (ogre vençut al seu tron, número de la muralla, foguera i cadascú al seu lloc), sense cap animació */
  restore({open,need}){if(WALL&&open&&!WALL.broken){const o=OGRE,b=WALL.sit;WALL.broken=true;WALL.g.visible=false;WALL.th.userData.crack.visible=true;o.brows.forEach((r,i)=>r.rotation.z=(i?1:-1)*.4);o.g.position.set(b.x,b.y,b.z);o.g.rotation.y=WALL.sitR;opSet(o,OP.sit);o.body.position.y=-.1;o.legs.forEach(l=>l.rotation.x=-1.3);o.head.rotation.x=.6}
    else if(need)this.wallNum(need);
    const q=STAKE&&players.find(p=>p.burn&&p.pos===STAKE.tile);if(q){q.stake=1;STAKE.bind(q,1);STAKE.ropes.visible=STAKE.fire.visible=true;STAKE.fire.scale.setScalar(1);this.pose(q,'tied')}
    this.place()},
  wallNum(n){if(!WALL)return;WALL.disc.material.map=numTex(n);WALL.disc.material.needsUpdate=true},
  /* falla: l'ogre s'enfada i persegueix muntanya avall tothom qui és al tram; s'amaguen a la cova petita, on l'ogre no hi cap */
  async wallBoulder(victims,to){
    const THREE=T();if(!WALL)return;const V=(x,y,z)=>new THREE.Vector3(x,y,z);
    const o=OGRE,wi=WALL.i,d=WALL.d,side=uphill(o.home.p,d,18).negate(),P0=o.home.p,C=CAVE;
    cam.mode='follow';cam.tpos.set(P0.x-d.x*34+side.x*22,P0.y+20,P0.z-d.z*34+side.z*22);cam.tlook.set(P0.x,P0.y+14,P0.z);
    /* rugit amb el garrot enlaire */
    opTo(o,OP.roar,400);await anim(800,k=>{const s=Math.min(1,k*2.5);o.head.rotation.x=-.4*s;o.jaw.rotation.x=.7*s;o.g.position.y=P0.y+Math.abs(Math.sin(k*30))*.3*s});cam.shake=1.2;if(window.Sfx)Sfx.play('rumble');
    await opTo(o,OP.run,250);
    /* persecució seguida, sense talls: tots corren camí avall i es fiquen a la cova; l'ogre els empaita fins a la boca */
    let m=null,f=null,sdc=null;if(C){C.g.updateMatrixWorld(true);m=C.m;f=C.f;sdc=V(-f.z,0,f.x)}
    const op=[];for(let i=wi;i>=to;i--)op.push(V(PATH[i].x,0,PATH[i].z));if(C)op.push(V(m.x+f.x*(C.mouth+14),0,m.z+f.z*(C.mouth+14)));op.forEach(q=>q.y=H(q.x,q.z));
    const oc=new THREE.CatmullRomCurve3(op.length>1?op:[op[0],op[0].clone().add(V(.1,0,0))]),n=victims.length;
    const vr=victims.map((p,j)=>{const pts=[p.g.position.clone()];for(let i=p.pos-1;i>=to;i--)pts.push(V(PATH[i].x,H(PATH[i].x,PATH[i].z)+1.2,PATH[i].z));
      let inn=null;if(C){const lx=(j-(n-1)/2)*4;pts.push(C.g.localToWorld(V(lx*.4,.4,C.mouth+4)));inn=C.g.localToWorld(V(lx,.4,-5-Math.abs(lx)*.3));pts.push(inn)}
      return{p,cv:pts.length>1?new THREE.CatmullRomCurve3(pts):null,inn}});
    const cen=V(0,0,0);op.forEach(q=>cen.add(q));cen.multiplyScalar(1/op.length);const ou=V(cen.x-VC.x,0,cen.z-VC.z).normalize(),CH=V(cen.x+ou.x*75,cen.y+85,cen.z+ou.z*75);
    let CV=CH;if(C){const cA=V(m.x+f.x*52+sdc.x*36,0,m.z+f.z*52+sdc.z*36),cB=V(m.x+f.x*52-sdc.x*36,0,m.z+f.z*52-sdc.z*36),hA=H(cA.x,cA.z),hB=H(cB.x,cB.z);CV=hA<hB?cA:cB;CV.y=Math.max(m.y+26,H(CV.x,CV.z)+12)} /* davant la cova i de biaix, pel cantó on el terreny és més baix */
    const L=wi-to,dur=1500+L*230;let hid=false;
    await anim(dur,k=>{const uo=k<.85?ease(k/.85):1,q=oc.getPointAt(Math.min(1,uo)),tq=oc.getTangentAt(Math.min(.999,uo)),run=k<.85;
      o.g.position.set(q.x,q.y+(run?Math.abs(Math.sin(k*70))*.8:0),q.z);o.g.rotation.y=Math.atan2(tq.x,tq.z);
      const w=run?Math.sin(k*70):0;o.legs[0].rotation.x=w*.8;o.legs[1].rotation.x=-w*.8;o.arms[1].rotation.x=OP.run[0]+w*.35;o.arms[0].rotation.x=OP.run[2]-w*.6;o.jaw.rotation.x=.3+Math.sin(k*20)*.3;
      vr.forEach(v=>{if(!v.cv)return;const u=Math.min(1,k*1.3),pq=v.cv.getPointAt(ease(u));v.p.g.position.copy(pq);if(u<1)v.p.g.position.y+=Math.abs(Math.sin(k*80+v.p.pos))*1.3});
      if(!hid&&k>.77){hid=true;vr.forEach(v=>this.pose(v.p,'sad',0))}
      const e=Math.max(0,Math.min(1,(k-.6)/.28)),lk=V(q.x+tq.x*22,q.y+5,q.z+tq.z*22);if(C)lk.lerp(V(m.x+f.x*5,m.y+9,m.z+f.z*5),e);
      const bx=q.x-tq.x*40,bz=q.z-tq.z*40,bh=V(bx,Math.max(q.y+26,H(bx,bz)+12),bz); /* darrere l'ogre, empaitant-los */
      cam.tpos.copy(bh).lerp(CV,ease(e));cam.tlook.copy(lk)});
    o.legs.forEach(l=>l.rotation.x=0);
    if(C){/* l'ogre no hi cap: enfadat, aixeca el garrot i pica dos cops a terra davant la cova */
      const og=o.g.position.clone(),SM=[-.75,-.1,-.5,-.5,1.75];
      for(let r=0;r<2;r++){await opTo(o,OP.roar,r?220:320);await sleep(r?60:120);await opTo(o,SM,110);
        cam.shake=1.1;if(window.Sfx)Sfx.play('crash');const fw=V(Math.sin(o.g.rotation.y),0,Math.cos(o.g.rotation.y)),hp=og.clone().addScaledVector(fw,8);this._wave(hp.x,H(hp.x,hp.z)+.4,hp.z,0xd9c7a0,9,320);
        await anim(140,k=>{o.g.position.y=og.y-Math.sin(k*Math.PI)*.6});await sleep(160)}
      /* rugit cap a la cova */
      opTo(o,OP.roar,300);await anim(650,k=>{o.jaw.rotation.x=.7*Math.min(1,k*3);o.head.rotation.x=-.4*Math.min(1,k*3)});cam.shake=.8;if(window.Sfx)Sfx.play('rumble');
      await sleep(300)}
    await this.fade(1);
    victims.forEach(p=>{p.pos=to;this.pose(p,'',1)});this.place();victims.forEach(p=>{const b=this.slot(p);p.g.position.set(b.x,b.y,b.z)});
    o.g.position.copy(o.home.p);o.g.rotation.y=o.home.r;o.head.rotation.set(0,0,0);o.jaw.rotation.x=0;o.body.rotation.x=0;o.body.position.y=0;o.legs.forEach(l=>l.rotation.x=0);opSet(o,OP.idle);
    this.focusAt(PATH[to].x,PATH[to].y,PATH[to].z,.7);await this.fade(0);
  },
  /* FINAL, uns 10 s: rebenta la porta a trossos, el príncep o la princesa li salta als braços, fan una volta, un petó, entren al castell,
     que tremola una mica amb cors que surten per les finestres, i apareixen d'un salt al terrat */
  async rescue(p,kind){const THREE=T(),C0=CASTLE;if(!C0)return;this.cine(1,false);C0.g.updateMatrixWorld(true);
    const V=(x,y,z)=>new THREE.Vector3(x,y,z),f=C0.f,sd=V(-f.z,0,f.x),sp=p.spr,a=p.g.position.clone(),W=17*368/1160,play=(n,k)=>window.Sfx&&Sfx.play(n,k),sm=k=>{k=Math.max(0,Math.min(1,k));return k*k*(3-2*k)};
    /* canvia la cara i els braços sense els bots de la celebració */
    const look=m=>{p._rx=(p._rx||0)+1;clearTimeout(p._pt);sp.material.map=m;sp.position.y=0;sp.scale.set(W,17,1)};
    const at=(x,y,z)=>C0.g.localToWorld(V(x,y,z)),yk=sp.k||1,fi=f.clone().negate(),yIn=Math.atan2(fi.x,fi.z),yOut=Math.atan2(f.x,f.z);
    /* el castell passa a les ombres que es mouen abans de començar: res de refer l'ombra de l'illa a mitja festa */
    C0.g.traverse(m=>{if(m._om){m._om.k=2;m._om.r=0}});if(this._sh)this._sh.redo();
    /* costat de la càmera: el més net, lluny de l'ogre */
    let u=1,bs=-1e9;for(const s of[1,-1]){const q=at(30*s,9,24),o=WALL?Math.hypot(q.x-WALL.tp.x,q.z-WALL.tp.z):60,sc=Math.min(o,45)-Math.max(0,H(q.x,q.z)+3-q.y)*4;if(sc>bs){bs=sc;u=s}}
    const set=(c,l)=>{cam.pos.copy(c);cam.pos.y=Math.max(c.y,H(c.x,c.z)+3.5);cam.look.copy(l);cam.tpos.copy(cam.pos);cam.tlook.copy(l)},cut=(c0,l0,c1,l1,k)=>set(c0.clone().lerp(c1,k),l0.clone().lerp(l1,k));cam.mode='follow';
    /* els altres fan de públic a l'altra banda i aplaudeixen */
    this._walk(players.filter(q=>q!==p&&!q.inV&&(q.spr.clap=1,this.pose(q,''),1)).map((q,i)=>{const s=at(-u*(19+(i%3)*8),0,45+(i>2?9:0)+(i%2)*3);s.y=H(s.x,s.z)+.3;return[q,s]}),500);
    const front=at(0,0,18),D=at(0,.4,11.4);front.y=a.y;
    /* 1. corre cap a la porta, dos cops de puny que l'esquerden i la puntada que la rebenta */
    const c1=at(u*37,12,33),l1=at(0,11,17),c2=at(u*33,11,31),l2=at(0,11,16),sh=C0.shards;sp.face=yIn;
    await anim(480,k=>{p.g.position.lerpVectors(a,front,k);p.g.position.y+=Math.abs(Math.sin(k*Math.PI*3))*1.4;set(c1,l1)});
    const near=front.clone().addScaledVector(f,-1.6),chip=(y,n)=>this.burst(D.x+f.x*1.5,D.y+y,D.z+f.z*1.5,{n,cols:[0x8a5a32,0x5e3d27,0xd9b48a],speed:n>20?22:12,g:18,size:n>20?.9:.6,life:.9});
    const crack=n=>{C0.door.visible=false;C0.bits.visible=true;sh.forEach((q,i)=>{const h=q.userData.home,w=Math.sin(i*7.3+n);q.position.set(h.x+w*.12*n,h.y+Math.cos(i*3.1)*.12*n,h.z-Math.abs(Math.sin(i*5.7))*.7*n);q.rotation.set(Math.sin(i*2.9)*.05*n,0,w*.045*n)});play('crash');cam.shake=.6+.2*n};
    p.g.position.copy(near);let zoom=0;const zm=anim(900,k=>{zoom=sm(k);cut(c1,l1,c2,l2,zoom)});
    await this.blow(p,near,fi,{kind:'punch',side:1,reach:2.2,on:()=>{crack(1);chip(8,8)}});await this.blow(p,near,fi,{kind:'punch',side:0,reach:2.2,on:()=>{crack(2);chip(9,10)}});await zm;
    const fly=sh.map((q,i)=>({q,p0:null,v:V((Math.sin(i*4.7))*9,6+Math.abs(Math.sin(i*2.3))*13,i%3===0?16+(i%5)*3:-16-(i%4)*5),w:V(Math.sin(i*3)*9,Math.cos(i*5)*7,Math.sin(i*7)*9)}));
    await this.blow(p,near,fi,{kind:'kick',side:1,reach:2.6,up:4,big:1,on:()=>{play('crash');cam.shake=1.5;chip(8,30);this.burst(D.x,D.y+3,D.z,{n:14,col:0xd8cdb8,speed:12,up:1,g:3,size:1.6,life:.9,grow:1});fly.forEach(e=>{e.p0=e.q.position.clone()});
      anim(1000,k=>{const t=k*1.0;fly.forEach(e=>{e.q.position.set(e.p0.x+e.v.x*t,Math.max(.4,e.p0.y+e.v.y*t-26*t*t),e.p0.z+e.v.z*t);const q=e.q.position.y>.5?1:.2;e.q.rotation.x+=e.w.x*.016*q;e.q.rotation.z+=e.w.z*.016*q;e.q.scale.setScalar(k<.75?1:Math.max(.01,1-(k-.75)*4))})}).then(()=>C0.bits.visible=false)}});
    sp.act=null;
    /* 2. surt corrent, s'ajup i li salta als braços: les cames s'aixequen endavant i cau d'esquena sobre els seus braços. Fa la mateixa alçada que qui guanya (els participants tenen el cap més gros: per això l'1.15) */
    const st=at(0,0,31);st.y=a.y;const yc=Math.atan2(at(u*30,0,46).x-st.x,at(u*30,0,46).z-st.z),up=V(0,1,0);
    sp.face=yIn;look('win');const eye=sp.eyeY?sp.eyeY():14*yk,Q=royalMesh(kind),qs=eye/4.01*1.15,kk=qs/3.5;actor(Q.g);Q.g.scale.setScalar(qs);C0.royal=Q;
    const r0=at(0,.4,8),r1=at(0,0,21.5);r1.y=a.y;Q.g.rotation.set(0,yOut,0);Q.g.position.copy(r0);root.add(Q.g);
    const F0=V(Math.sin(yc),0,Math.cos(yc)),side=V(Math.cos(yc),0,-Math.sin(yc)).dot(fi)<0?-1:1;
    /* estirat sobre els braços: el cap cap al costat d'on ve, una mica alçat, i la cara amunt i cap a la càmera. x = costat de Q que toca qui l'aguanta */
    const hold=(yaw,lift)=>{const F=V(Math.sin(yaw),0,Math.cos(yaw)),h=V(Math.cos(yaw),0,-Math.sin(yaw)).multiplyScalar(side),Y=h.multiplyScalar(.88).addScaledVector(up,.47).normalize(),Z=up.clone().multiplyScalar(.9).addScaledVector(F,.32);Z.addScaledVector(Y,-Z.dot(Y)).normalize();const X=Y.clone().cross(Z);
      return{near:X.dot(F)<0?1:0,q:new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X,Y,Z)),p:p.g.position.clone().addScaledVector(F,4.3*kk).addScaledVector(up,8.1*kk+(lift||0)).addScaledVector(Y,-6.6*kk)}};
    const run=(k,n)=>Q.legs.forEach((l,i)=>l.rotation.x=(i?1:-1)*Math.sin(k*Math.PI*n)*.7),armsUp=v=>Q.arms.forEach((q,j)=>q.rotation.set(0,0,(j?1:-1)*v)),nb=hold(yc).near;
    /* un braç al coll de qui l'aguanta i l'altre enlaire */
    const hug=(e,w)=>Q.arms.forEach((q,j)=>q.rotation.set(0,0,(j?1:-1)*(j===nb?2+.35*e-.35:2.2+(w||0))));
    const cz=at(u*25,12,56),lz=at(0,7+3*kk,29),cb=at(u*35,11,43),lb=at(0,9,24.5);
    /* qui guanya recula fins al mig de la plaça, es gira i obre els braços mentre l'altre arriba corrent */
    await anim(620,k=>{const e=sm(k*1.3);p.g.position.lerpVectors(front,st,e);p.g.position.y+=Math.abs(Math.sin(e*Math.PI*2))*.9;const x=k*k*(1.6-.6*k);Q.g.position.lerpVectors(r0,r1,x);Q.g.position.y+=Math.abs(Math.sin(k*Math.PI*4))*1.1*kk;run(k,5);armsUp(1.9+Math.sin(k*20)*.3);cut(c2,l2,cb,lb,sm(k*1.2))});
    p.g.position.copy(st);run(0,0);
    /* s'ajup per agafar embranzida; l'altre para els braços */
    await anim(170,k=>{const e=sm(k);Q.g.scale.set(qs*(1+.08*e),qs*(1-.16*e),qs*(1+.08*e));Q.arms.forEach((q,j)=>q.rotation.set(.8*e,0,(j?1:-1)*(1.9-1.5*e)));sp.carry=e*.75;sp.face=yIn+angd(yc-yIn)*e;set(cb,lb)});
    const q0=Q.g.quaternion.clone(),h0=hold(yc);play('whoosh');
    await anim(470,k=>{const e=sm((k-.18)/.82);Q.g.scale.setScalar(qs);Q.g.quaternion.copy(q0).slerp(h0.q,e);Q.g.position.lerpVectors(r1,h0.p,k);Q.g.position.y+=4*k*(1-k)*5.5*kk;Q.legs.forEach((l,i)=>l.rotation.x=-.9*Math.sin(k*Math.PI)*(i?1:.7)-.3*k);armsUp(1.6+.7*Math.sin(k*Math.PI));sp.carry=.75+.25*k;cut(cb,lb,cz,lz,sm(k)*.35)});
    /* l'agafa: el pes li fa doblegar les cames, i aguanta un instant */
    play('good');this.burst(st.x,st.y+.5,st.z,{n:6,col:0xe8d8b0,speed:7,up:1,g:6,size:.7,life:.4,grow:1});
    const drop=k=>-1.7*kk*Math.exp(-k*4.5)*Math.cos(k*9);await anim(360,k=>{const d=drop(k)*Math.min(1,k*7),h=hold(yc,d);sp.scale.set(W*(1-d*.05),17*(1+d*.06),1);Q.g.quaternion.copy(h.q);Q.g.position.copy(h.p);Q.legs.forEach((l,i)=>l.rotation.x=-.3-.25*Math.sin(k*9+i));hug(k);cut(cb,lb,cz,lz,.35+.25*sm(k))});
    sp.scale.set(W,17,1);
    /* i fan la volta sencera, amb les cames onejant */
    await anim(1250,k=>{const e=sm(k),y=yc+Math.PI*2*e,w=Math.sin(k*Math.PI),h=hold(y,w*.9);sp.face=y;p.g.position.y=st.y+Math.abs(Math.sin(k*Math.PI*3))*.7;Q.g.quaternion.copy(h.q);Q.g.position.copy(h.p);Q.legs.forEach((l,i)=>l.rotation.x=-.35-.35*w+Math.sin(k*16+i*2)*.3);hug(1,.35*Math.sin(k*14));cut(cb,lb,cz,lz,.6+.4*sm(k))});
    /* 3. la deixa a terra, es miren de perfil i petó */
    const rt=F0,ax=V(Math.cos(yc),0,-Math.sin(yc)).multiplyScalar(-side).negate(),pk=st.clone().addScaledVector(ax,-4.1*kk),qk=st.clone().addScaledVector(ax,4.1*kk),yP=Math.atan2(ax.x,ax.z),h1=hold(yc),qe=new THREE.Quaternion().setFromEuler(new THREE.Euler(0,yP+Math.PI,0));
    const ck=st.clone().addScaledVector(rt,16+11*kk).add(V(0,eye*.92,0)),lk=st.clone().add(V(0,eye*.78,0)),c3=cam.pos.clone(),l3=cam.look.clone();look('');
    await anim(420,k=>{const e=sm(k);sp.carry=1-e;sp.face=yc+angd(yP-yc)*e;p.g.position.lerpVectors(st,pk,e);Q.g.quaternion.copy(h1.q).slerp(qe,e);Q.g.position.lerpVectors(h1.p,qk,e);Q.legs.forEach(l=>l.rotation.x=-.35*(1-e));armsUp(1.9*(1-e)+.2);cut(c3,l3,ck,lk,e)});sp.carry=0;
    const mid=st.clone().add(V(0,eye+3.5*kk,0));let kd=0;
    await anim(900,k=>{const e=k<.35?sm(k/.35):k>.82?1-sm((k-.82)/.18)*.6:1;p.g.position.copy(pk).addScaledVector(ax,1.0*kk*e);Q.g.position.copy(qk).addScaledVector(ax,-.5*kk*e);Q.g.rotation.set(0,yP+Math.PI,0);Q.g.rotateX(.07*e);Q.legs[1].rotation.x=1.1*e;Q.arms.forEach((q,j)=>q.rotation.set(-.8*e,0,(j?1:-1)*.2));
      if(k>.33&&!kd){kd=1;play('good');this.burst(mid.x,mid.y,mid.z,{n:10,cols:[0xff5a8a,0xff8fab,0xffffff],speed:9,g:-2,size:.5,life:.8});for(let i=0;i<6;i++)setTimeout(()=>this.heart(mid.x+ax.x*(Math.random()-.5)*7,mid.y-1,mid.z+ax.z*(Math.random()-.5)*7),i*90)}cut(ck,lk,ck.clone().addScaledVector(rt,-2),lk,sm(k))});
    /* 4. entren corrent al castell i la càmera recula fins a veure'l sencer */
    const cw=at(u*20,32,112),lw=at(0,30,0),ck2=cam.pos.clone(),p5=p.g.position.clone(),q5=Q.g.position.clone(),pi=at(-u*2.6,0,6),qi=at(u*2.6,0,6);sp.face=yIn;Q.g.rotation.set(0,yIn,0);look('win');
    await anim(720,k=>{for(const[o,A,B,d]of[[p.g,p5,pi,0],[Q.g,q5,qi,.4]]){o.position.lerpVectors(A,B,k);o.position.y=Math.max(A.y+(B.y-A.y)*k,a.y-1.2)+Math.abs(Math.sin(k*Math.PI*4+d))*1.3}run(k,5);armsUp(1.9);cut(ck2,lk,cw,lw,sm(k*.95+.05))});
    p.g.visible=Q.g.visible=false;await sleep(330);
    /* 5. el castell batega com un cor, tremola una mica i surten cors per les finestres, mentre es fa fosc */
    const K=C0.k,nado=p.look==='nado';let bt=-1; /* amb el nadó, ni tremola ni surten cors: només es fa fosc */
    await anim(nado?900:1900,k=>{this._dusk(sm(k));if(nado){set(cw.clone().addScaledVector(sd,Math.sin(k*2)*4),lw);return}const b=k*4,q=b%1,h=q<.22?Math.sin(q/.22*Math.PI):q<.5?.6*Math.sin((q-.22)/.28*Math.PI):0;K.scale.set(1+.022*h,1+.035*h,1+.022*h);K.rotation.z=Math.sin(k*95)*.007*Math.sin(k*Math.PI);
      const n=Math.floor(b);if(n!==bt&&n<4){bt=n;cam.shake=Math.max(cam.shake,.2);play('tambor',0);for(let i=0;i<3;i++){const v=at([-15.5,15.5,-9.6,9.6,0][(n*3+i)%5],[23.5,23.5,21.2,21.2,36.5][(n*3+i)%5],17);this.heart(v.x,v.y,v.z,1.7)}}
      set(cw.clone().addScaledVector(sd,Math.sin(k*2)*4),lw)});
    /* 6. l'últim bot: surten disparats al terrat i cauen drets rere els merlets */
    K.rotation.set(0,0,0);K.scale.set(1,1,1);play('whoosh');window.Sfx&&Sfx.track('victoria');const pr=at(-u*3.6,26.9,8.8),qr=at(u*5.4,26.9,5.6);p.g.visible=Q.g.visible=true;sp.face=yOut;Q.g.rotation.set(0,yOut,0);run(0,0);armsUp(2.4);
    await anim(620,k=>{for(const[o,B]of[[p.g,pr],[Q.g,qr]]){o.position.copy(B).addScaledVector(f,-6*(1-Math.min(1,k*2.5)));o.position.y=B.y-16*(1-k)*(1-k)*(1-k)+Math.sin(k*Math.PI)*17}sp.air=Math.sin(k*Math.PI);K.scale.y=1+.09*Math.exp(-k*5)*Math.cos(k*16)});sp.air=0;K.scale.y=1;p.g.position.copy(pr);Q.g.position.copy(qr);play('fall');
  },
  /* càmera de costat del duel (eix d): l'angle més de perfil, i millor de cara a l'ogre, des d'on ni el terreny, ni el tron ni el castell tapen cap dels punts 'pts' */
  duelCam(tg,d,pts){const THREE=T(),ob=[[WALL.tp,17,WALL.tp.y+35]];if(CASTLE)ob.push([CASTLE.g.position,24,1e9]);let best=null,bs=-1e9;
    const hit=(x,y,z)=>H(x,z)>y-1||ob.some(([o,r,t])=>y<t&&Math.hypot(x-o.x,z-o.z)<r);
    for(const dist of[50,58,66])for(const h of[6,12,20,32])for(let i=0;i<36;i++){const a=i*Math.PI/18,c=Math.cos(a),n=Math.sin(a),q=new THREE.Vector3(tg.x+c*dist,tg.y+h,tg.z+n*dist);
      let sc=2*Math.abs(c*d.z-n*d.x)-1.3*Math.max(-.6,c*d.x+n*d.z)-h*.02-dist*.012;for(const p of pts)for(let k=0;k<18;k++){const t=k/20;if(hit(q.x+(p.x-q.x)*t,q.y+(p.y-q.y)*t,q.z+(p.z-q.z)*t)){sc-=2;break}}
      if(sc>bs){bs=sc;best=q}}return best},
  heart(x,y,z,k0){k0=k0||1;const THREE=T();if(!this._ht)this._ht=canvasTex(128,128,c=>{c.fillStyle='#ff3b6b';c.beginPath();c.moveTo(64,112);c.bezierCurveTo(8,72,8,22,40,20);c.bezierCurveTo(56,19,64,32,64,40);c.bezierCurveTo(64,32,72,19,88,20);c.bezierCurveTo(120,22,120,72,64,112);c.fill();c.lineWidth=6;c.strokeStyle='#fff';c.stroke()});
    const s=new THREE.Sprite(new THREE.SpriteMaterial({map:this._ht,transparent:true,depthWrite:false}));s.position.set(x,y,z);s.scale.setScalar(3*k0);root.add(s);
    anim(1600,k=>{s.position.y=y+k*12;s.scale.setScalar((3+k*2)*k0);s.material.opacity=1-k}).then(()=>root.remove(s))},
  /* expressions: 'win' (braços amunt), 'sad' (trist, núvol), 'sit' (de cul); ms=0 la deixa posada */
  /* balls i reaccions (ball.js): lliure = la partida no fa servir el ninot; veu = a més, surt a la tele prou gros */
  lliure(p){const s=p.spr;return !!(this.ready&&s&&p.g.visible&&!(active&&active.g===p.g)&&!this._cin&&!(SHOW&&SHOW.on)&&!s.act&&!s.air&&!s.bound&&!s.clap&&!s.carry&&!s.bum&&!s.talk&&s.hang===undefined)},
  veu(p){if(this.paused||this.covered||this.tapat||!this.lliure(p))return false;const v=(this._ev||(this._ev=new (T().Vector3)())).copy(p.g.position);v.y+=8;const d=v.distanceTo(C.position);v.project(C);return v.z<1&&Math.abs(v.x)<.94&&Math.abs(v.y)<.92&&17/(2*d*Math.tan(C.fov*Math.PI/360))>.06},
  pose(p,kind,ms){if(!p||!p.tex)return;if(window.Ball)Ball.treu(p);if(p.stake&&STAKE&&p.pos===STAKE.tile){kind='tied';ms=0}const t=p.tex[kind||'']||p.tex[''];p.spr.material.map=t;p.spr.material.needsUpdate=true;clearTimeout(p._pt);
    /* reacció amb el cos: només mou el sprite (no el grup), així no xoca amb els desplaçaments del tauler */
    const s=p.spr,W=17*368/1160,id=(p._rx=(p._rx||0)+1);const sq=(x,y)=>s.scale.set(W*x,17*y,1);
    if(kind&&ms)p._pt=setTimeout(()=>{p.spr.material.map=p.tex[''];p.spr.material.needsUpdate=true;if(p._rx===id){s.position.y=0;sq(1,1)}},ms);
    (async()=>{
      if(kind==='win'&&s.calm);else if(kind==='win')for(let i=0;i<3&&p._rx===id;i++){await anim(110,k=>sq(1+.12*k,1-.14*k));await anim(330,k=>{s.position.y=Math.sin(k*Math.PI)*5;sq(1-.06*Math.sin(k*Math.PI),1+.08*Math.sin(k*Math.PI))})}
      else if(kind==='sad')await anim(900,k=>sq(1+.05*Math.sin(k*Math.PI),1-.08*Math.sin(k*Math.PI*.5)));
      else if(kind==='sit')await anim(380,k=>{s.position.y=(1-k)*4;sq(1+.18*Math.sin(k*Math.PI),1-.2*Math.sin(k*Math.PI))});
      if(p._rx===id){s.position.y=0;if(kind!=='sad')sq(1,1)}
    })()},
  /* EL CANÓ, uns 4 s i de costat: metxa, canó que s'infla i BUM; la bala se t'enduu per la panxa, la càmera cau amb tu fins a la lava
     i, sense espera, caus de cul a la primera roca de dins amb el cul fumejant */
  async ledgeFall(p){
    const THREE=T();if(!TRAP)return this.toVolcano(p);
    const A=this._gun(p),{V,sm,X,c,m,o,c0,pz,mz,P,c1,l1,set,swell,fuse,boom}=A,play=n=>window.Sfx&&Sfx.play(n),sp=p.spr,W0=17*368/1160,yk=sp.k||1,sd=this._ledSide(),L=TRAP.lava,s0=cam.pos.clone(),q0=cam.look.clone(),yG=Math.atan2(-o.x,-o.z),yL=yG+Math.atan2(Math.sin(Math.atan2(sd.x,sd.z)-yG),Math.cos(Math.atan2(sd.x,sd.z)-yG))*.55;
    cam.mode='follow';this._ledMates(p);
    /* 1. el baby ogre riu i encén la metxa; el jugador tremola, mig girat cap al canó */
    this.pose(p,'sad',0);opTo(m,[-2.8,-.2,-2.8,-.2,0],250);
    await anim(640,k=>{fuse(k);m.body.position.y=Math.abs(Math.sin(k*18))*1.4;m.paci.position.z=pz+Math.abs(Math.sin(k*34))*.45;sp.face=yL;p.g.position.set(P.x+sd.x*Math.sin(k*80)*.22,P.y,P.z+sd.z*Math.sin(k*80)*.22);set(s0.clone().lerp(c1,sm(k*1.8)),q0.clone().lerp(l1,sm(k*1.8)))});
    /* 2. el canó s'infla com una galta */
    TRAP.spark.visible=false;play('rumble');opTo(m,[-1.4,-1.9,-1.4,-1.9,0],160);
    await anim(330,k=>{const e=sm(k*1.2);swell(e,Math.sin(k*45)*.025*e);sp.act={kind:'slide',side:0,w:.45*e,h:0,tilt:-.2*e};sp.scale.set(W0*(1+.05*e),17*(1-.1*e),1);p.g.position.set(P.x+sd.x*Math.sin(k*50)*.25,P.y,P.z+sd.z*Math.sin(k*50)*.25);set(c1,l1)});
    /* 3. BUM */
    play('crash');cam.shake=1.3;boom(mz,1.35);this._wave(mz.x,mz.y-3.5,mz.z,0xffffff,10,280);this.burst(mz.x,mz.y,mz.z,{n:10,cols:[0xffe27a,0xff8a1a,0xffffff],speed:24,g:6,size:.6,life:.35});
    const bl=new THREE.Mesh(this._ballG||(this._ballG=new THREE.SphereGeometry(1.7,20,16)),this._ballM||(this._ballM=M(0x23262e,{roughness:.35})));bl.userData.noRay=1;bl.castShadow=true;root.add(bl);const yb=P.y+4*yk,hx=()=>bl.position.set(p.g.position.x-o.x*4.3*yk+sd.x*1.2,p.g.position.y+4*yk,p.g.position.z-o.z*4.3*yk+sd.z*1.2);
    await anim(75,k=>{bl.position.set(mz.x+(P.x-o.x*2.6-mz.x)*k,mz.y+(yb-mz.y)*k,mz.z+(P.z-o.z*2.6-mz.z)*k);swell(-.5*k,0);set(c1,l1)});
    anim(420,k=>{const e=Math.exp(-k*4)*Math.cos(k*11);c.scale.setScalar(1.15);c.position.set(c0.x-o.x*3*e*(1-k),c0.y+Math.max(0,Math.sin(k*Math.PI*2))*.7*(1-k),c0.z-o.z*3*e*(1-k))}).then(()=>{c.position.copy(c0);opTo(m,[-2.8,-.2,-2.8,-.2,0],160)});
    /* 4. la bala s'enfonsa a la panxa: es plega i tot queda quiet un instant, més a prop */
    play('cop');cam.shake=1.2;const lh=V(P.x,P.y+6,P.z),c2=c1.clone().lerp(lh,.34);sp.face=yG+(yL-yG)*.35;sp.act={kind:'slide',side:0,w:1,h:0,tilt:.42};p.g.position.set(P.x+o.x*.8,P.y+.9,P.z+o.z*.8);
    await anim(150,k=>{sp.scale.set(W0*1.06,17*.9,1);hx();set(c2,lh)});sp.scale.set(W0,17,1);
    /* 5. se l'enduu cap a l'avenc i es queda un moment penjat a l'aire */
    play('whoosh');const h0=p.g.position.clone(),h1=V(P.x+o.x*17,P.y+7,P.z+o.z*17),cf=(q,e)=>V(q.x+sd.x*(24+2*e)-o.x*2*e,q.y+7+9*e,q.z+sd.z*(24+2*e)-o.z*2*e);
    await anim(430,k=>{const e=1-Math.pow(1-k,2.4),q=p.g.position;q.lerpVectors(h0,h1,e);q.y=h0.y+(h1.y-h0.y)*Math.sin(e*Math.PI/2);sp.act.tilt=.42*(1-sm(k*1.3-.3));hx();if(k>.6)bl.position.y-=(k-.6)*9;const w=sm(k*1.3);set(c2.clone().lerp(cf(q,0),w),lh.clone().lerp(V(q.x,q.y+6*yk,q.z),w));m.body.position.y=Math.abs(Math.sin(k*14))}); 
    /* 6. mira avall, i avall: braços i cames a tota velocitat */
    sp.act=null;delete sp.face;const f0=h1.clone(),fb=bl.position.clone(),dy=f0.y-L.y;
    await anim(720,k=>{const e=k*k*.92+k*.08,q=p.g.position;q.set(f0.x+(L.x-f0.x)*k,f0.y-dy*e,f0.z+(L.z-f0.z)*k);sp.air=.75+.25*Math.sin(k*46);sp.material.rotation=.5*Math.sin(k*9)+Math.PI*sm(k*1.25-.25)*.9;bl.position.set(fb.x+(L.x-fb.x)*k+o.x*3*k,Math.max(L.y-3,fb.y-(fb.y-L.y+3)*Math.min(1,e*1.35+k*.1)),fb.z+(L.z-fb.z)*k+o.z*3*k);
      const v=sm(k);set(cf(V(q.x,Math.max(q.y,L.y+3),q.z),v),V(q.x,q.y+6*yk*(1-k),q.z))});
    /* 7. esquitx gros: corona de lava, gotes, i la pantalla queda tenyida un instant */
    play('splash');cam.shake=1.5;p.g.visible=false;bl.visible=false;sp.material.rotation=0;const cr=X.crown;cr.visible=true;cr.position.set(L.x,L.y-.3,L.z);this.burst(L.x,L.y+1,L.z,{n:34,cols:[0xff3d00,0xff8a1a,0xffd25a],speed:34,up:1,g:42,size:1.5,life:.9});this._wave(L.x,L.y+.5,L.z,0xffd25a,16,380);let fl=0;
    await anim(400,k=>{cr.scale.set(4.5+8*k,Math.max(.01,Math.sin(Math.min(1,k*.75+.12)*Math.PI)*13),4.5+8*k);if(k>.62&&!fl){fl=1;this._flash(1,130)}});
    cr.visible=false;root.remove(bl);A.end();X.smoke.visible=X.big.visible=false;
    /* 8. ja és a dins: cau de cul a la primera roca, rebota i li fumeja */
    p.g.visible=true;active=p;this.focusVolcano(true);X.g.visible=true;this.place();const s2=this.vslot(p),B=V(s2.x,s2.y,s2.z),ce=cam.pos.clone(),le=cam.look.clone(),cn=ce.clone().lerp(V(B.x,B.y+8,B.z),.5),ln=le.clone().lerp(V(B.x,B.y+13,B.z),.72),tl=X.tail;tl.visible=true;
    const rt=V(ce.z-le.z,0,le.x-ce.x).normalize(),smk=()=>{tl.position.copy(p.g.position).addScaledVector(rt,2.6*yk);tl.position.y+=.6*yk};p.g.position.set(B.x,B.y+24,B.z);set(cn,ln);this._flash(0,150);
    await anim(330,k=>{p.g.position.set(B.x,B.y+24*(1-k*k),B.z);sp.air=.7+.3*Math.sin(k*30);sp.bum=sm(k*2-1);smk();set(cn,ln)});
    sp.air=0;sp.bum=1;p.g.position.copy(B);cam.shake=.9;play('land');this._vSink(p);this._wave(B.x,B.y+.4,B.z,0xffc070,8,280);this.burst(B.x,B.y+.6,B.z,{n:12,cols:[0x6a5550,0xffa040,0x8a7268],speed:12,up:1,g:14,size:.8,life:.5});
    await anim(860,k=>{const b=Math.max(0,Math.sin(Math.min(1,k*3)*Math.PI));sp.scale.set(W0*(1+.2*b*(1-k)),17*(1-.22*b*(1-k)),1);tl.scale.setScalar(1-.9*sm(k*1.5-.5));smk();sp.bum=1-sm(k*4-3);const e=sm(k);set(cn.clone().lerp(ce,e),ln.clone().lerp(le,e))});
    sp.scale.set(W0,17,1);sp.bum=0;tl.visible=false;tl.scale.setScalar(1);root.remove(X.g);this.place();
  },
  /* inici a la platja: la càmera arriba des del mar i els jugadors salten a la sortida */
  /* la partida comença saltant de l'avió: surten per la porta i cauen sense paracaigudes fins a la sortida */
  async startCine(){
    POP.up=0; /* el pop encara és sota l'aigua */
    const THREE=T(),S0=PATH[0],o=new THREE.Vector2(S0.x,S0.z).normalize(),V=(d,h,w)=>new THREE.Vector3(S0.x+o.x*d-o.y*w,h,S0.z+o.y*d+o.x*w),pl=this._avio(),a=V(230,168,0),b=V(95,160,0),n=players.length,pas=Math.min(.34,1.7/n),D1=700+n*pas*1000+900;
    this.cine(1,false);cam.mode='follow';pl.banner.visible=false;players.forEach(q=>{q.g.visible=q.sh.visible=q.ring.visible=false;this.pose(q,'win')});
    /* la porta queda al costat de la càmera */
    const out=new THREE.Vector3(),J=players.map(()=>null);let fet=0;
    await anim(D1,k=>{const t=k*D1/1000;this._volar(a,b,k,t);pl.g.updateMatrixWorld(true);const g=pl.g.position;out.set(-1,0,0).applyQuaternion(pl.g.quaternion);
      players.forEach((q,i)=>{const u=t-.55-i*pas;if(u<0)return;if(!J[i]){J[i]=pl.door.clone().applyMatrix4(pl.g.matrixWorld);q.g.visible=true;Sfx&&Sfx.play(i%2?'hop':'whoosh')}const w=J[i];q.g.position.set(w.x+out.x*(4+16*u)-o.x*22*u,w.y-3+10*u-26*u*u,w.z+out.z*(4+16*u)-o.y*22*u);q.spr.material.rotation=u*5.5*(i%2?1:-1)});
      const e=ease(k);cam.pos.set(g.x+out.x*(74-8*e)-o.x*(22-14*e),g.y+4-10*e,g.z+out.z*(74-8*e)-o.y*(22-14*e));cam.look.set(g.x+out.x*8*e,g.y-4-14*e,g.z+out.z*8*e);cam.tpos.copy(cam.pos);cam.tlook.copy(cam.look)});
    pl.g.visible=false;
    /* caiguda lliure: donen voltes amb braços i cames enlaire i el pop els caça al vol, un per tentacle; el tentacle cedeix fins a terra i rebota */
    /* el pop surt de l'aigua, obre els tentacles i els caça al vol, un per un; el tentacle cedeix fins a terra i rebota. Quan els té tots, fan l'ona */
    const K0=COVE.at(-18,12),T0=.55,T2=1.45,PS=.19,HC=16,cl=x=>Math.max(0,Math.min(1,x)),TO=T0+T2+(n-1)*PS+1.0,X=players.map((q,i)=>{const s=this.slot(q),r=i/n*Math.PI*2;q.g.rotation.set(0,0,0);this.pose(q,'');q.spr.air=1;const A=POP.arms[popLloc(q)];A.busy=1;A.k=1;A.open=1;return{q,s,A,dx:Math.cos(r)*(12+n*2),dz:Math.sin(r)*(12+n*2),t0:T0+i*PS,ok:0,sp:(i%2?1:-1)*(2.6+i*.4)}}),D2=(TO+(n-1)*.09+.95)*1000;let surt=0;
    await anim(D2,k=>{const t=k*D2/1000;let nx=null;
      /* sortida de l'aigua: es passa una mica i torna */
      {const u=cl((t-.5)/.62),c=u-1;POP.up=u<=0?0:1+2.1*c*c*c+1.1*c*c;if(!surt&&u>.12){surt=1;POP.xof(9,30);POP.hit(-2.6);cam.shake=.5;Sfx&&Sfx.play('fall')}}
      X.forEach((x,i)=>{const q=x.q,A=x.A,E=A.E,u=cl((t-x.t0)/T2),w=1-u,y0=x.s.y-1.6;
        if(u<1){if(!nx)nx=q;
          /* la mà surt de la bassa, puja a buscar-lo i al final es llança a trobar-lo */
          const r=cl((t-.62-i*.05)/.75),e=r*r*(3-2*r),d=cl((u-.8)/.2);E.set(x.s.x-A.u.x*20*(1-e)+x.dx*w*.35*e+Math.sin(t*4+i*2)*1.6*e*(1-d),y0-20*(1-e)+(HC-6*Math.sin(d*Math.PI*.5)*(1-d)*2)*e,x.s.z-A.u.z*20*(1-e)+x.dz*w*.35*e+Math.cos(t*3.6+i)*1.6*e*(1-d));
          q.g.position.set(x.s.x+x.dx*w,x.s.y+HC+150*(1-u*u),x.s.z+x.dz*w);q.spr.material.rotation=x.sp*w*w*Math.PI;return}
        if(!x.ok){x.ok=t;A.open=0;q.spr.air=0;q.spr.material.rotation=0;POP.hit(.9);Sfx&&Sfx.play('hop')}
        const v=t-x.ok,f=cl(v/.4),g=cl((v-.4)/.42),o=cl((t-TO-i*.09)/.62),sw=Math.sin(v*10)*Math.exp(-v*3.2)*2.6*(i%2?1:-1),h=HC*(1-f)**2.1+4*4*g*(1-g)+8*4*o*(1-o);
        E.set(x.s.x-A.u.z*sw,y0+h,x.s.z+A.u.x*sw);
        /* després del cop s'enlaira una mica de la mà i hi torna */
        q.g.position.set(E.x,E.y+1.6+(g>.2&&g<1?2.4*Math.sin((g-.2)/.8*Math.PI):0)+(o>.35&&o<1?3*Math.sin((o-.35)/.65*Math.PI):0),E.z);q.spr.air=o>.35&&o<.95?Math.sin((o-.35)/.6*Math.PI):0;
        if(f>=1&&!x.terra){x.terra=1;this.burst(x.s.x,COVE.y+.6,x.s.z,{n:10,col:0xf2d08c,speed:12,up:1,g:9,size:1,life:.6});this._wave(x.s.x,COVE.y+.5,x.s.z,0xffffff,8,320);cam.shake=.38;q.sh.visible=true;Sfx&&Sfx.play('land')}
        const b=Math.sin(f*Math.PI)*.8-(g>0&&g<1?.35*Math.sin(g*Math.PI):0)+(o>0&&o<.3?.45*Math.sin(o/.3*Math.PI):0);q.g.scale.set(1+.28*b,1-.36*b,1+.28*b);if(g>.3&&q.spr.material.map!=='win')this.pose(q,'win')});
      POP.eg=nx?nx.g.position:null;POP.oh=nx&&t>1.1?1:0;POP.eh=nx?0:1; /* els mira caure amb la boca oberta i, quan els té tots, riu content */
      if(t>TO&&surt<2){surt=2;POP.hit(2.2);Sfx&&Sfx.play('good')}
      /* la càmera baixa abans que ells, per veure sortir el pop, i s'hi va acostant */
      const c=new THREE.Vector3();X.forEach(x=>c.add(x.q.g.position));c.divideScalar(n);const e=ease(cl((t-.1)/.85)),z=1-.14*ease(cl((t-1.1)/(TO-.6)));
      cam.pos.set(c.x+o.x*40,c.y+8,c.z+o.y*40).lerp(new THREE.Vector3(K0.x+o.x*94*z,S0.y+22*z,K0.z+o.y*94*z),e);cam.look.copy(c).lerp(new THREE.Vector3(K0.x,S0.y+20.5,K0.z),e);cam.tpos.copy(cam.pos);cam.tlook.copy(cam.look)});
    X.forEach(x=>{x.q.g.scale.set(1,1,1);x.q.spr.air=0;x.A.busy=x.A.open=0});POP.eh=0;POP.up=1;POP.oh=0;players.forEach(q=>{q.ring.visible=true;this.pose(q,'')});await sleep(200);this.place();await this.cine(0);
  },
  /* LIANA. Jugador i càmera, tot seguit i sense talls (uns 4 s):
     ok=true: agafa impuls enrere, gran gronxada amb la càmera arran del forat, un instant congelat a dalt i surt disparat fins a 'to'.
     ok=false: al mig li rellisca la mà, es queda un moment a l'aire, cau a la boira, i la liana baixa i el torna a dalt d'una estirada */
  async lianaSwing(p,ok,to){
    const THREE=T();if(!LIANA||!PIT){if(ok)return this.fly(p,to,34,1300);return this.fall(p,to)}
    const V=(x,y,z)=>new THREE.Vector3(x,y,z),Lv=LIANA,rot=Lv.rot,s=p.spr,W=s.scale.x,HH=s.scale.y,up0=V(PIT.x,PIT.y+40,PIT.z),end=(th,l)=>V(0,-Lv.len*(l||1),0).applyAxisAngle(rot,th).add(up0);Lv.busy=true;Lv.str=1;
    const cs=Lv.back.clone().negate(),sr=rot.dot(cs)>0?1:-1,from=p.pos,s0=p.g.position.clone(),sg=end(.7).distanceTo(s0)<end(-.7).distanceTo(s0)?1:-1,thA=.7*sg,thP=.98*sg,thB=-1.08*sg,ax=th=>Math.sin(th)*-1; /* ax: signe del costat */
    const shot=(P,Q)=>{cam.pos.copy(P);cam.look.copy(Q);cam.tpos.copy(P);cam.tlook.copy(Q)},a0=V(0,0,0),b0=V(0,0,0),go=(A,B,P,Q,e)=>shot(a0.copy(A).lerp(P,e),b0.copy(B).lerp(Q,e)),cut=()=>[cam.pos.clone(),cam.look.clone()];cam.mode='follow';
    const view=(d,h,x)=>V(PIT.x,PIT.y+h,PIT.z).addScaledVector(cs,d).addScaledVector(Lv.dir,x||0);
    /* penjat: el cos segueix la liana, amb les mans a la punta */
    const hang=(th,l)=>{const e2=end(th,l),dn=V(0,-1,0).applyAxisAngle(rot,th*.75),m=7;Lv.pin=e2;Lv.str=Math.max(1,l||1);p.g.position.copy(e2).addScaledVector(dn,14.2-m);p.g.position.y-=m;s.material.rotation=sr*th*.75};
    try{
      /* 1. la liana ve cap al jugador, que s'ajup; la càmera es posa de costat, amb tot l'arbre a la vista */
      let [c,l]=cut();const e0=Lv.pts[Lv.pts.length-1].clone();Lv.pin=e0.clone();const W1=view(66,17),L1=view(0,17);
      await anim(520,k=>{const e=ease(k);Lv.pin.lerpVectors(e0,end(thA),e);go(c,l,W1,L1,e);const q=Math.max(0,k-.6)/.4;s.scale.set(W*(1+.12*q),HH*(1-.2*q),1)});
      /* 2. salta i s'hi agafa; el pes doblega la branca */
      hang(thA,1);const gp=p.g.position.clone(),gr=s.material.rotation;Sfx.play('hop');s.scale.set(W,HH,1);s.air=1;
      await anim(260,k=>{const e=k*(2-k);p.g.position.lerpVectors(s0,gp,e);p.g.position.y+=Math.sin(k*Math.PI)*3;s.material.rotation=gr*e});
      s.air=0;s.hang=0;Lv.load=.7;Lv.leaves(5);
      /* 3. agafa impuls enrere */
      const pull=ok?thP:.85*sg;await anim(300,k=>{const e=Math.sin(k*Math.PI/2);hang(thA+(pull-thA)*e,1+.03*e);s.hang=-.5*e});
      Sfx.play('whoosh');
      if(ok){
        /* 4. la gran gronxada: s'estira al fons de l'arc i la càmera hi va enganxada, arran del forat */
        [c,l]=cut();const q=V(0,0,0);
        await anim(880,k=>{const u=.5-.5*Math.cos(k*Math.PI),low=Math.sin(k*Math.PI);hang(pull+(thB-pull)*u,1+.13*low*low);Lv.load=.35+.65*low;s.hang=.9*low-.5*(1-k);q.copy(p.g.position);
          const x=q.clone().sub(up0).dot(Lv.dir);go(c,l,view(47-6*low,15-7*low,x*.5),V(q.x,q.y+9+2*low,q.z),ease(Math.min(1,k*2.4)))});
        /* 5. a dalt de tot, un instant congelat */
        [c,l]=cut();s.material.map='win';const fz=p.g.position.clone();await anim(190,k=>{hang(thB,1);s.hang=.6;p.g.position.y=fz.y+Math.sin(k*Math.PI/2)*1.1;cam.pos.lerpVectors(c,l,.1*k);cam.tpos.copy(cam.pos)});
        /* 6. surt disparat; la branca rebota i la liana fa la fuetada */
        Lv.pin=null;Lv.load=0;Lv.str=1;Lv.whip(V(0,.9,0).addScaledVector(Lv.dir,(end(thB).sub(up0).dot(Lv.dir)>0?-1:1)*1.5));Lv.leaves(12);s.hang=undefined;s.air=1;
        const f=p.g.position.clone(),T2=this.slot(Object.assign({},p,{pos:to})),tt=V(T2.x,T2.y,T2.z),r0=s.material.rotation,sp=-Math.sign(r0||1)*Math.PI*2,D=f.distanceTo(tt),ms=Math.min(1050,760+D*2.4),h=12+D*.06,sdv=V(tt.x-f.x,0,tt.z-f.z).normalize();[c,l]=cut();
        const cd=V(-sdv.z,0,sdv.x);if(cd.dot(cs)<0)cd.negate();cd.addScaledVector(sdv,-.35).normalize();Sfx.play('whoosh');this._wave(f.x,f.y+7,f.z,0xffffff,9,320);
        await anim(ms,k=>{const e=k*(2-k)*.45+k*.55,x=V(0,0,0).lerpVectors(f,tt,e);x.y+=Math.sin(k*Math.PI)*h;p.g.position.copy(x);const u=ease(Math.min(1,k/.8));s.material.rotation=r0*(1-u)+sp*u;
          const cx=V(x.x+cd.x*44,0,x.z+cd.z*44);cx.y=Math.max(x.y+9,H(cx.x,cx.z)+13);const mv=x.clone().sub(f);go(c.clone().add(mv),l.clone().add(mv),cx,V(x.x,x.y+6,x.z),ease(Math.min(1,k*1.6)))});
        s.air=0;s.material.rotation=0;p.pos=to;cam.shake=.45;Sfx.play('fall');this.burst(tt.x,tt.y+1,tt.z,{n:9,col:0xd9c7a0,speed:8,g:6,size:.9,life:.5});this._pop('+'+(to-from),tt.x,tt.y+20,tt.z,{col:'#ffd166',size:8,ms:900});
        await anim(260,k=>{const q2=Math.sin(k*Math.PI);s.scale.set(W*(1+.16*q2),HH*(1-.22*q2),1)});
      }else{
        /* 4. arriba al mig i li rellisca la mà */
        [c,l]=cut();await anim(560,k=>{const u=ease(k);hang(pull*(1-u),1+.12*u);Lv.load=.5+.5*u;s.hang=.7*Math.sin(k*Math.PI);go(c,l,view(42,17),V(PIT.x,PIT.y+10,PIT.z),u)});
        Lv.pin=null;Lv.load=0;Lv.str=1;Lv.whip(V(0,1.4,0).addScaledVector(Lv.dir,-sg*.7));Lv.leaves(10);s.hang=undefined;s.material.map='sad';s.air=1;Sfx.play('hop');
        /* 5. un moment a l'aire, pedalant */
        const f=p.g.position.clone();[c,l]=cut();await anim(430,k=>{p.g.position.copy(f);p.g.position.y+=Math.sin(k*Math.PI)*1.6;s.air=.45+.55*Math.sin(k*30);s.material.rotation=Math.sin(k*22)*.1;go(c,l,view(33,19),V(PIT.x,PIT.y+8,PIT.z),ease(k))});
        /* 6. cau a la boira; la càmera s'aboca al forat */
        [c,l]=cut();const A2=view(25,33),B2=view(-5,-13);Sfx.play('whoosh');await anim(470,k=>{p.g.position.set(f.x+(PIT.x-f.x)*k,f.y-(f.y-PIT.y+36)*k*k,f.z+(PIT.z-f.z)*k);s.air=1;s.material.rotation=k*Math.PI*1.4;go(c,l,A2,B2,ease(Math.min(1,k*1.25)))});
        cam.shake=.6;this._wave(PIT.x,PIT.y-15,PIT.z,0xbfe8dd,10,520);Lv.blink(.75);await sleep(480);
        /* 7. la liana baixa a buscar-lo i el treu d'una estirada */
        const e1=Lv.pts[Lv.pts.length-1].clone(),bot=V(PIT.x,PIT.y-15,PIT.z),hi=V(PIT.x,PIT.y+19,PIT.z);Lv.pin=e1.clone();s.material.rotation=0;s.air=0;s.hang=0;Sfx.play('whoosh');
        const st=y=>Math.max(1,(up0.y-y)/Lv.len);await anim(230,k=>{Lv.pin.lerpVectors(e1,bot,ease(k));Lv.str=st(Lv.pin.y);p.g.position.set(PIT.x,bot.y-14.2,PIT.z)});
        Lv.load=1;[c,l]=cut();const T2=this.slot(Object.assign({},p,{pos:to})),tt=V(T2.x,T2.y,T2.z);
        await anim(480,k=>{const e=k*k*(3-2*k);Lv.pin.lerpVectors(bot,hi,e);Lv.str=st(Lv.pin.y);p.g.position.set(PIT.x,Lv.pin.y-14.2,PIT.z);s.scale.set(W*(1-.1*Math.sin(k*Math.PI)),HH*(1+.16*Math.sin(k*Math.PI)),1);go(c,l,view(46,19),V(PIT.x,PIT.y+9,PIT.z),e)});
        s.scale.set(W,HH,1);Lv.pin=null;Lv.load=0;Lv.str=1;Lv.whip(V(0,-1,0));s.hang=undefined;s.air=1;const b1=p.g.position.clone();Sfx.play('hop');
        await anim(430,k=>{const e=k*.6+k*k*.4;p.g.position.lerpVectors(b1,tt,e);p.g.position.y+=Math.sin(k*Math.PI)*6;s.material.rotation=Math.sin(k*Math.PI)*.4*sg*sr});
        s.air=0;s.material.rotation=0;p.pos=to;cam.shake=.4;Sfx.play('fall');this.burst(tt.x,tt.y+1,tt.z,{n:7,col:0xd9c7a0,speed:7,g:6,size:.9,life:.45});
        await anim(240,k=>{const q2=Math.sin(k*Math.PI);s.scale.set(W*(1+.16*q2),HH*(1-.22*q2),1)});
      }
    }finally{Lv.busy=false;Lv.pin=null;Lv.load=0;Lv.str=1;s.hang=undefined;s.air=0;s.scale.set(W,HH,1);s.material.rotation=0;s.material.map='';p.pos=to}
    this.place();this.focus(p);
  },
  /* LIMUSINA, uns 4 s: l'aparcada engega i derrapa fins al jugador, hi entra de cap per la porta, viatja amb mig cos fora del sostre i la frenada el dispara fins a la casella */
  async limo(p,to){
    const THREE=T(),V=(x,y,z)=>new THREE.Vector3(x,y,z);if(!LIMO){LIMO=limoMesh();root.add(LIMO.g)}
    const L=LIMO,{g,body,doors,wheels}=L,from=p.pos,s=p.spr,W=17*368/1160,a=p.g.position.clone(),id=L.run=(L.run||0)+1,{P,t,n}=L.spot(from),sd=n.clone().negate();L.park(from);const st=g.position.clone(); /* la càmera, sempre a l'altra banda del cotxe */
    const shot=(px,py,pz,lx,ly,lz)=>{cam.pos.set(px,Math.max(py,H(px,pz)+4),pz);cam.look.set(lx,ly,lz);cam.tpos.copy(cam.pos);cam.tlook.copy(cam.look)},mood=m=>{p._rx=(p._rx||0)+1;s.position.y=0;s.scale.set(W,17,1);s.material.map=p.tex[m]},
      c0=cam.pos.clone(),l0=cam.look.clone(),D=37,near=V(P.x+sd.x*D+t.x*2,P.y+10,P.z+sd.z*D+t.z*2),nl=V(P.x+n.x*4-t.x*2,P.y+6,P.z+n.z*4-t.z*2),
      go=e=>shot(c0.x+(near.x-c0.x)*e,c0.y+(near.y-c0.y)*e,c0.z+(near.z-c0.z)*e,l0.x+(nl.x-l0.x)*e,l0.y+(nl.y-l0.y)*e,l0.z+(nl.z-l0.z)*e);cam.mode='follow';
    /* 1. encén els fars, s'arronsa per agafar embranzida i surt derrapant fins al costat del jugador */
    L.lights(1,0);Sfx.play('whoosh');mood('');const e1=V(P.x+n.x*9+t.x*1.2,0,P.z+n.z*9+t.z*1.2);
    await anim(210,k=>{go(ease(k*.32));body.rotation.z=.05*Math.sin(k*Math.PI/2);body.position.x=-.35*k;body.position.y=Math.sin(k*50)*.05});
    let sk=0;await anim(620,k=>{const e=1-(1-k)**2.4,x=st.x+(e1.x-st.x)*e,z=st.z+(e1.z-st.z)*e,q=L.ground(x,z,t),dr=Math.sin(Math.min(1,k*1.15)*Math.PI)*.5*Math.sign(t.x*n.z-t.z*n.x);
      L.put(x,q.y,z,q.t,dr);wheels.forEach(w=>w.front&&(w.st.rotation.y=-dr*.9));body.position.x=-.35*(1-e);body.rotation.x=-dr*.16;body.rotation.z=k<.45?.05*(1-k/.45):-.05*Math.sin((k-.45)/.55*Math.PI);go(ease(.32+.68*k));
      if(k>.45&&!sk){sk=1;L.lights(1,1);Sfx.play('land');for(const w of[-1,1])this.burst(x-t.x*8+n.x*w*3,q.y+.6,z-t.z*8+n.z*w*3,{n:4,col:0xe8dcc0,speed:6,g:3,size:1.1,life:.5,grow:.8})}});
    /* 2. s'obre la porta i el jugador hi entra de cap; el cotxe s'enfonsa amb el pes */
    const dz=Math.sign(V(0,0,1).applyQuaternion(g.quaternion).dot(sd))||1,door=doors.find(d=>d.m===dz),lp=(x,y,z)=>g.localToWorld(V(x,y,z)),into=lp(-.55,1.1,dz*1.2),back=()=>{p.sh.visible=p.ring.visible=true;p.g.visible=true;s.act=null;s.air=0;delete s.face;s.material.rotation=0;s.scale.set(W,17,1)};
    try{
      const swing=k=>door.d.rotation.y=dz*1.25*k;anim(170,k=>swing(ease(k)));s.face=Math.atan2(n.x,n.z);
      await anim(170,k=>s.scale.set(W*(1+.14*k),17*(1-.2*k),1)); /* s'ajup */
      Sfx.play('hop');p.sh.visible=p.ring.visible=false;s.act={kind:'dive',tilt:0};
      await anim(330,k=>{s.act.tilt=1.5*ease(Math.min(1,k*1.5));const u=k>.6?1-(k-.6)/.4*.45:1;s.scale.set(W*u,17*u,1);p.g.position.set(a.x+(into.x-a.x)*k,a.y+(into.y-a.y)*k+Math.sin(k*Math.PI)*6.5,a.z+(into.z-a.z)*k)});
      p.g.visible=false;s.act=null;mood('win');Sfx.play('land');cam.shake=.25;
      await anim(230,k=>{const q=Math.sin(k*Math.PI*2)*(1-k);body.position.y=-.5*Math.sin(Math.min(1,k*1.6)*Math.PI)*(1-k*.4);body.rotation.x=dz*.07*q;swing(1-ease(Math.min(1,k*1.4)))});
      /* 3. arrenca aixecant el morro; el jugador treu mig cos pel sostre obert, braços enlaire. Frena abans de la casella */
      const pts=[g.position.clone()];for(let i=from+1;i<=to;i++)pts.push(V(PATH[i].x,PATH[i].y+.4,PATH[i].z));if(pts.length<2)pts.push(pts[0].clone().addScaledVector(t,30));
      const cv=new THREE.CatmullRomCurve3(pts,false,'centripetal'),len=cv.getLength(),end=Math.max(.35,1-19/len),nT=to-from,ms=Math.min(1550,Math.max(1100,len*7)),cl=[cam.pos.clone(),cam.look.clone()],ch=V(0,0,0),q=V(0,0,0),tg=V(0,0,0);let lit=0,out=0,stop=0,roll=0,sN=sd.clone();const r0=g.rotation.x;
      /* si un arbre queda entre la càmera i el cotxe, la càmera s'acosta (a poc a poc) i li passa per davant */
      const N=40,free=Array.from({length:N+1},(_,i)=>{const q=cv.getPointAt(i/N*end),d0=cv.getTangentAt(Math.min(.999,i/N*end)),sx=V(-d0.z,0,d0.x).normalize();if(sx.dot(sd)<0)sx.negate();let d=34;for(const o of[-7,0,7]){const ax=q.x+d0.x*o,ay=q.y+d0.y*o+6,az=q.z+d0.z*o;for(const[c,r]of OCC){const ex=c.x-ax,ez=c.z-az,l=ex*sx.x+ez*sx.z;if(l>9&&l<36+r){const ey=c.y-ay;if(ex*ex+ey*ey+ez*ez-l*l<(r+1.5)**2)d=Math.min(d,l-r-1.5)}}}return Math.max(27,d)}),
        low=free.map((_,i)=>Math.min(...free.slice(Math.max(0,i-4),i+5))),room=low.map((_,i)=>{const w=low.slice(Math.max(0,i-4),i+5);return w.reduce((x,y)=>x+y,0)/w.length});
      Sfx.play('whoosh');L.lights(1,0);this.burst(g.position.x-t.x*9,g.position.y+.6,g.position.z-t.z*9,{n:6,col:0xe8dcc0,speed:8,g:3,size:1.2,life:.5,grow:.8});
      await anim(ms,k=>{const v=end*(k<.25?2.548*k*k:k>.82?1-3.539*(1-k)*(1-k):1.274*(k-.125));cv.getPointAt(v,q);cv.getTangentAt(Math.min(.999,v),tg);cv.getTangentAt(Math.min(.999,v+.05),ch);
        const cu=tg.x*ch.z-tg.z*ch.x;roll+=(Math.max(-.11,Math.min(.11,-cu*.5))-roll)*.2;if(k<.18){const m=k/.18;tg.lerpVectors(t,tg.clone(),ease(m)).normalize();tg.roll=r0*(1-ease(m))}else tg.roll=0;
        L.put(q.x,q.y,q.z,tg);body.rotation.x=roll;wheels.forEach(w=>w.front&&(w.st.rotation.y=Math.max(-.45,Math.min(.45,-cu*2))));
        body.rotation.z=k<.3?.1*Math.sin(k/.3*Math.PI):k>.8?-.07*Math.sin((k-.8)/.2*Math.PI/2):0;body.position.set(0,.04*Math.sin(k*70),0);
        if(k>.8&&!stop){stop=1;L.lights(1,1);Sfx.play('land')}
        if(k>.1){if(!out){out=1;p.g.visible=true;Sfx.play('hop')}const h=elastic(Math.min(1,(k-.1)/.28));s.scale.set(W*(1.12-.12*h),17*Math.max(.3,.3+.7*h),1);g.updateMatrixWorld(true);p.g.position.copy(body.localToWorld(ch.set(-.55,1.7,0)));
          s.material.rotation=0;const yt=Math.atan2(tg.x,tg.z),yc=Math.atan2(sN.x,sN.z);s.face=yt+angd(yc-yt)*.5}
        while(lit<nT&&v/end>=(lit+1)/nT-.001){Sfx.play('coin',Math.min(7,lit));lit++}
        const sg=V(-tg.z,0,tg.x).normalize();if(sg.dot(sN)<0)sg.negate();sN.lerp(sg,.25).normalize();
        const m=ease(Math.min(1,k*3)),ri=v/end*N,i0=Math.min(N-1,Math.floor(ri)),d=room[i0]+(room[i0+1]-room[i0])*(ri-i0),fx=q.x+sN.x*d+tg.x*8,fz=q.z+sN.z*d+tg.z*8;shot(cl[0].x+(fx-cl[0].x)*m,cl[0].y+(q.y+8-cl[0].y)*m,cl[0].z+(fz-cl[0].z)*m,cl[1].x+(q.x+tg.x*4-cl[1].x)*m,cl[1].y+(q.y+7-cl[1].y)*m,cl[1].z+(q.z+tg.z*4-cl[1].z)*m)});
      /* 4. la frenada el dispara pel sostre: una tombarella i cau dret a la casella */
      p.pos=to;const b=this.slot(p),h0=p.g.position.clone(),cp=cam.pos.clone(),ck=cam.look.clone(),t2=tg.clone().setY(0).normalize(),pz=body.rotation.z,cs=V(b.x+sN.x*33,b.y+9,b.z+sN.z*33);
      s.scale.set(W,17,1);s.air=1;Sfx.play('whoosh');const dir=V(b.x,b.y,b.z).project(C).x>h0.clone().project(C).x?-1:1;
      anim(420,k=>{if(L.run===id)body.rotation.z=pz*(1-k)*Math.cos(k*9)});
      await anim(560,k=>{p.g.position.lerpVectors(h0,b,k);p.g.position.y+=Math.sin(k*Math.PI)*11;s.material.rotation=dir*ease(Math.min(1,Math.max(0,(k-.08)/.74)))*Math.PI*2;const e=ease(k)*.8;shot(cp.x+(cs.x-cp.x)*e,cp.y+(cs.y-cp.y)*e,cp.z+(cs.z-cp.z)*e,ck.x+(b.x-t2.x*5-ck.x)*e,ck.y+(b.y+8-ck.y)*e,ck.z+(b.z-t2.z*5-ck.z)*e)});
      back();this.place();Sfx.play('fall');cam.shake=.3;this._wave(b.x,b.y+.5,b.z,0xffd166,12,420);this._pop('+'+(to-from),b.x,b.y+20,b.z,{col:'#ffd166',size:8,ms:900});
      /* el cotxe esquiva el jugador per darrere, marxa i torna a l'aparcament quan ja no se'l veu */
      {const r=[g.position.clone(),V(b.x-sN.x*10,0,b.z-sN.z*10),V(b.x-sN.x*9+t2.x*34,0,b.z-sN.z*9+t2.z*34),V(b.x-sN.x*9+t2.x*75,0,b.z-sN.z*9+t2.z*75)],cg=new THREE.CatmullRomCurve3(r);
        L.lights(1,0);anim(1000,k=>{if(L.run!==id)return;const u=k*k*.6+k*.4,q2=cg.getPointAt(u),d=cg.getTangentAt(Math.min(.999,u)).setY(0).normalize(),gr=L.ground(q2.x,q2.z,d),y=k<.25?g.position.y+(gr.y-g.position.y)*k*4:gr.y;L.put(q2.x,y,q2.z,k<.25?d:gr.t);body.rotation.z=.05*(1-k)}).then(()=>{if(L.run===id){if(L.at===undefined)g.visible=false;else L.park(L.at)}})}
      await anim(220,k=>{const q3=Math.sin(k*Math.PI)*.2;s.scale.set(W*(1+q3*.6),17*(1-q3),1)});this.pose(p,'win');await sleep(200);
    }finally{back()}
    this.focus(p);
  },
  /* ARC DE SANT MARTÍ, uns 4 s: el follet salta del calder, pica l'esquena del jugador, quan es gira ja és a l'altra banda, puntada al cul i arc avall amb la càmera al davant */
  async slide(p,to){
    const THREE=T(),S=SLIDES[p.pos],from0=p.pos;if(!S){p.pos=to;this.place();return}
    const{curve,K,e,elf,pot,arc,B}=S,s=p.spr,W=17*368/1160,G=elf.g,hat=elf.hat,L=elf.legs[1],P0=p.g.position.clone(),V=(x,y,z)=>new THREE.Vector3(x,y,z),at=o=>{const x=P0.x+e.x*o,z=P0.z+e.z*o;return V(x,Math.max(H(x,z),P0.y-2),z)},yE=Math.atan2(e.x,e.z),sd=V(-e.z,0,e.x),play=(n,k)=>window.Sfx&&Sfx.play(n,k),
      shot=(c,l)=>{cam.pos.copy(c);cam.pos.y=Math.max(c.y,H(c.x,c.z)+4);cam.look.copy(l);cam.tpos.copy(cam.pos);cam.tlook.copy(l)},face=m=>s.material.map=p.tex[m],arms=(a,b)=>{elf.arms[0].rotation.set(0,0,-a);elf.arms[1].rotation.set(0,0,b===undefined?a:b)},hop=async(a,b,h,ms,fn)=>anim(ms,k=>{G.position.lerpVectors(a,b,k);G.position.y+=Math.sin(k*Math.PI)*h;fn&&fn(k)});
    /* càmera de costat, per la banda on el terreny no tapa */
    const hi=g=>{let w=-99;for(let k=4;k<=34;k+=5)w=Math.max(w,H(P0.x+sd.x*g*k,P0.z+sd.z*g*k)-P0.y);return w};if(hi(-1)<hi(1))sd.negate();
    const yS=Math.atan2(sd.x,sd.z),to3=(y,k)=>y+angd(yS-y)*k,yF=to3(yE,.38),yB=to3(yE+Math.PI,.38); /* de tres quarts: sempre se'ls veu la cara */
    const c0=cam.pos.clone(),l0=cam.look.clone(),c1=at(3).addScaledVector(sd,31),l1=at(3);c1.y=P0.y+9;l1.y=P0.y+7;cam.mode='follow';
    p._rx=(p._rx||0)+1;s.position.y=0;s.scale.set(W,17,1);face('');s.face=yB;S.fade(1);S.show(0);arc.visible=true;hat.position.set(0,4.46,0);hat.rotation.set(-.06,0,0);G.rotation.set(0,0,0);
    try{
      /* 1. el calder tremola i el follet en surt disparat entre monedes, fins darrere del jugador */
      play('chest');anim(1000,k=>S.show(ease(k)));await anim(240,k=>{const q=ease(k);shot(c0.clone().lerp(c1,q),l0.clone().lerp(l1,q));pot.rotation.z=Math.sin(k*30)*.1*k;pot.scale.set(1+.1*k,1-.14*k,1+.1*k)});
      pot.rotation.z=0;anim(260,k=>{const q=1-elastic(k);pot.scale.set(1+.1*q,1-.14*q,1+.1*q)});anim(900,k=>S.toss(k));play('hop');
      const k0=V(K.x,K.y+2,K.z),f0=at(6.2);G.visible=true;L.rotation.x=0;G.rotation.y=to3(yE+Math.PI,.3);
      await hop(k0,f0,10,430,k=>{G.scale.setScalar(2.1*Math.min(1,.35+k*2.2));arms(2.7-1.6*k)});G.scale.setScalar(2.1);play('land');
      /* 2. toc-toc a l'esquena */
      for(let i=0;i<2;i++){play('tick');await anim(125,k=>{const q=Math.sin(k*Math.PI);arms(.25);elf.arms[0].rotation.set(-1.15-.35*q,0,.25);G.position.copy(f0).addScaledVector(e,-1.1*q);s.scale.set(W,17*(1-.03*q),1)})}
      /* 3. el jugador es gira i el follet ja li ha saltat per sobre */
      const b0=at(-6.4),g0=G.rotation.y;play('whoosh');await hop(f0,b0,17,360,k=>{arms(2.5);G.rotation.x=-k*Math.PI*2;s.face=yB+angd(yF-yB)*ease(Math.min(1,Math.max(0,k*1.7-.35)))});
      G.rotation.x=0;G.rotation.y=yF;s.face=yF;arms(.35);
      /* …i no hi ha ningú: mira a banda i banda mentre el follet agafa embranzida */
      const b1=at(-9);await anim(260,k=>{s.face=yF+Math.sin(k*Math.PI*2)*.5;G.position.lerpVectors(b0,b1,ease(k));L.rotation.x=1.15*ease(k);G.rotation.x=.16*k;arms(.35+.8*k)});
      /* 4. puntada al cul */
      const b2=at(-4.2);await anim(95,k=>{G.position.lerpVectors(b1,b2,k);G.position.y+=1.4*Math.sin(k*Math.PI/2);L.rotation.x=1.15-2.85*k;G.rotation.x=.16-.5*k});
      play('crash');cam.shake=.9;this._wave(P0.x-e.x*1.5,P0.y+4,P0.z-e.z*1.5,0xffffff,8,280);face('sad');s.act={kind:'slide',tilt:-.5};s.scale.set(W*1.3,17*.75,1);await sleep(90);s.scale.set(W,17,1);
      const bg=b2.clone();anim(420,k=>{L.rotation.x=-1.7*(1-k);G.rotation.x=-.34*(1-k);G.position.y=bg.y+1.4*(1-k)*(1-k)}).then(()=>anim(500,k=>{G.position.y=bg.y+Math.abs(Math.sin(k*9))*1.5;arms(2.3+Math.sin(k*28)*.35)})).then(()=>{G.visible=false});
      /* 5. vola fins a l'arc, hi puja d'una revolada i baixa: la càmera va al davant i se li veu la cara */
      p.sh.visible=p.ring.visible=false;const A=curve.getPointAt(0),Z=curve.getPointAt(1),al=Z.clone().sub(A).setY(0).normalize(),si=V(-al.z,0,al.x),m=curve.getPointAt(.5);if(si.x*(m.x-VC.x)+si.z*(m.z-VC.z)<0)si.negate();
      const s0=curve.getPointAt(.03),ST=2.2,D=A.distanceTo(Z),q=V(0,0,0),t=V(0,0,0),cc=V(0,0,0),lk=V(0,0,0),
        ride=u=>{curve.getPointAt(u,q);curve.getTangentAt(Math.min(.999,u),t);p.g.position.set(q.x-t.x*t.y*ST,q.y+(t.x*t.x+t.z*t.z)*ST,q.z-t.z*t.y*ST);s.face=Math.atan2(t.x,t.z);s.act.tilt=-Math.asin(t.y)-.2};
      play('whoosh');await anim(260,k=>{p.g.position.lerpVectors(P0,s0,k);p.g.position.y+=ST*k+Math.sin(k*Math.PI)*7;s.material.rotation=-k*Math.PI*2});s.material.rotation=0;
      const ms=Math.min(1400,Math.max(1150,D*10)),far=Math.min(34,24+D*.06);let top=0;
      await anim(ms,k=>{const u=k<.36?.03+.47*(1-(1-k/.36)**1.7):.5+.48*(((k-.36)/.64)**1.75);ride(u);if(k>.36&&!top){top=1;play('whoosh');face('win')}
        cc.copy(q).addScaledVector(al,far*.8).addScaledVector(si,far*.62);cc.y=Math.max(q.y+5,H(cc.x,cc.z)+6);lk.copy(p.g.position);lk.y+=5;shot(cc,lk)}); /* tall de càmera: si hi anés volant, passaria per sota de l'arc i perdria el jugador */
      /* 6. núvol i rebot fins a la casella; el follet treu el cap pel núvol i saluda amb el barret */
      this.burst(Z.x,Z.y+2,Z.z,{n:7,col:0xffffff,speed:10,g:3,size:1.3,life:.6,grow:.9});face('sad');s.act=null;s.air=1;p.pos=to;const c=this.slot(p),d=p.g.position.clone(),ce=cam.pos.clone(),le=cam.look.clone(),v=V(B.x-c.x,0,B.z-c.z).normalize(),n=V(-v.z,0,v.x);if(n.dot(V(ce.x-c.x,0,ce.z-c.z))<0)n.negate();
      const cf=V((c.x+B.x)/2+n.x*32,c.y+10,(c.z+B.z)/2+n.z*32),lf=V((c.x+B.x)/2,c.y+6,(c.z+B.z)/2),yN=Math.atan2(n.x,n.z);s.face=yN;
      await anim(380,k=>{p.g.position.lerpVectors(d,c,ease(k));p.g.position.y+=Math.sin(k*Math.PI)*8;s.material.rotation=-k*Math.PI*2;const q3=ease(k);shot(ce.clone().lerp(cf,q3),le.clone().lerp(lf,q3))});
      s.material.rotation=0;s.air=0;p.sh.visible=p.ring.visible=true;this.place();play('fall');cam.shake=.35;this._wave(c.x,c.y+.5,c.z,0xffffff,9,320);this._pop(String(to-from0),c.x,c.y+13.5,c.z,{col:'#ff5a5f',size:8,ms:900});this.pose(p,'sit');
      G.visible=true;G.scale.setScalar(2.1);G.rotation.set(0,yN,0);L.rotation.x=0;const ex=B.x+n.x*5+v.x*1.5,ez=B.z+n.z*5+v.z*1.5,gy=H(ex,ez);anim(520,k=>S.fade(1-k)).then(()=>arc.visible=false); /* l'arc s'esvaeix i deixa veure el follet */
      await anim(560,k=>{const up=Math.min(1,k/.25),dn=Math.max(0,(k-.82)/.18),w=Math.sin(Math.min(1,Math.max(0,(k-.2)/.55))*Math.PI);G.position.set(ex,gy-12+12.3*(ease(up)-dn),ez);arms(.4,.4+2.35*w);hat.position.set(.75*w,4.46+1.15*w,0);hat.rotation.z=-.45*w});
    }finally{G.visible=false;S.coins.visible=false;s.act=null;s.air=0;s.material.rotation=0;delete s.face;p.sh.visible=p.ring.visible=true;s.scale.set(W,17,1);pot.scale.set(1,1,1)}
    arc.visible=false;this.focus(p,.85);
  },
  async cine(on,bars=true){this._cin=!!on;if(!this._bars){const mk=t=>{const d=document.createElement('div');d.style.cssText=`position:absolute;left:0;right:0;${t}:0;height:0;background:#000;transition:height .45s cubic-bezier(.4,0,.2,1);pointer-events:none;z-index:3`;this._c.querySelector('canvas').after(d);return d};this._bars=[mk('top'),mk('bottom')]}this._bars.forEach(b=>b.style.height=on&&bars?'11%':'0');['#hRank','#hRoundW','#hZoneW'].forEach(q=>{const e=document.querySelector(q);if(e){e.style.transition='opacity .3s';e.style.opacity=on?0:1}});const hm=document.querySelector('#hMsg');if(hm)hm.style.opacity=on?0:'';await sleep(460)},
  /* tall ràpid tenyit de lava: la pantalla no es queda mai buida */
  async _flash(on,ms){const f=this._fade;if(!f)return;f.style.transition='opacity '+ms+'ms linear';f.style.background='#ff7a1c';f.style.opacity=on?1:0;await sleep(ms+20);if(!on){f.style.transition='opacity .5s ease-in-out';f.style.background='#000'}},
  async fade(on){if(this._fade){this._fade.style.opacity=on?1:0;await sleep(520)}},
  /* angle d'elevació lliure d'obstacles (tobogan, arbres, cases); es recorda per lloc perquè el raig és car */
  _clearEl(x,y,z,d,D){const c=this._els||(this._els={}),k=[x,y,z,D].map(Math.round).join();if(c[k])return c[k];const THREE=T(),rc=new THREE.Raycaster(),o=new THREE.Vector3(x,y+9,z),v=new THREE.Vector3(),sd=new THREE.Vector3(-d.y,0,d.x);
    const skip=new Set(players.map(p=>p.g)),L=[];root.children.forEach(q=>{if(q===DECOR||!q.visible||q.userData.noRay||skip.has(q)||clouds.includes(q))return;q.traverse(m=>{if(!m.isMesh||m.userData.noRay)return;if(!m.geometry.boundingSphere)m.geometry.computeBoundingSphere();
      /* només el que és a prop, i amb la versió més lleugera de cada peça */v.setFromMatrixPosition(m.matrixWorld);if(m.isInstancedMesh||m.geometry.boundingSphere.radius*m.matrixWorld.getMaxScaleOnAxis()+D*1.3+14>v.copy(m.geometry.boundingSphere.center).applyMatrix4(m.matrixWorld).distanceTo(o)){const l=m.geometry.userData.lod;if(l){const e=l[l.length-1];m.geometry.setDrawRange(e.s,e.n)}L.push(m)}})});
    for(const el of[.56,.8,1.05,1.25]){v.set(x+d.x*D*Math.cos(el)*1.2,y+D*Math.sin(el)*1.2,z+d.y*D*Math.cos(el)*1.2);let ok=true;
      for(const [off,h] of[[0,3],[-2.5,-3],[2.5,-3]]){const a=o.clone().addScaledVector(sd,off);a.y+=h;const w=v.clone().sub(a);rc.far=w.length();rc.set(a,w.normalize());rc.near=3;
        if(OCC.some(([p,r])=>{const t=p.clone().sub(a).dot(w);return t>6&&t<rc.far+r&&rc.ray.distanceSqToPoint(p)<r*r})||rc.intersectObjects(L,false).length){ok=false;break}}
      if(ok)return c[k]=el}
    return c[k]=.9},
  focusAt(x,y,z,zoom,dist){const sw=this._world('main');const THREE=T(),out=new THREE.Vector2(x,z);const d=out.length()<5?new THREE.Vector2(0,1):out.normalize();const zz=zoom||1,D=dist||40;cam.mode='follow';const el=this._clearEl(x,y,z,d,D/zz);cam.tpos.set(x+d.x*D*Math.cos(el)*1.2/zz,y+D*Math.sin(el)*1.2/zz,z+d.y*D*Math.cos(el)*1.2/zz);cam.tlook.set(x,y+9,z);if(sw){cam.pos.copy(cam.tpos);cam.look.copy(cam.tlook)}},
  focus(p,zoom){const P=PATH[p.pos];if(!p.pos&&COVE){const sw=this._world('main'),a=COVE.at(62,2),b=COVE.at(-18,8);cam.mode='follow';cam.tpos.set(a.x,P.y+18,a.z);cam.tlook.set(b.x,P.y+16.5,b.z);if(sw){cam.pos.copy(cam.tpos);cam.look.copy(cam.tlook)}return} /* inici: més enrere i més avall, perquè es vegi el pop gegant al darrere */
    this.focusAt(P.x,P.y,P.z,zoom)},
  /* de a a b voltant l'illa (angle i radi) en lloc de travessar-la: així la càmera mai es gira de cop. A prop del centre, en línia recta */
  _around(o,a,b,e){const ra=Math.hypot(a.x,a.z),rb=Math.hypot(b.x,b.z);if(Math.min(ra,rb)<25)return o.lerpVectors(a,b,e);
    const aa=Math.atan2(a.z,a.x);let d=Math.atan2(b.z,b.x)-aa;d=Math.atan2(Math.sin(d),Math.cos(d));const r=ra+(rb-ra)*e,q=aa+d*e;return o.set(Math.cos(q)*r,a.y+(b.y-a.y)*e,Math.sin(q)*r)},
  /* vola des d'on és la càmera fins a on ja apunten tpos i tlook; acaba quan hi ha arribat */
  async _fly(ms,up=0){const f=cam.fly={p0:cam.pos.clone(),l0:cam.look.clone(),p1:cam.tpos.clone(),l1:cam.tlook.clone(),t0:performance.now(),ms,up};while(cam.fly===f&&performance.now()-f.t0<ms+500)await frame()},
  /* canvi de torn: entre 1 i 1,5 s segons la distància. Entrar o sortir del volcà és un altre escenari: tall curt de color lava, com quan s'hi cau */
  async glideTo(p){
    if((this._w==='vol')!==!!p.inV){await this._flash(1,240);if(p.inV)this.focusVolcano(true);else this.focus(p);for(let i=0;i<3;i++)await frame();await this._flash(0,300);return}
    if(p.inV)this.focusVolcano();else this.focus(p);
    const d=cam.pos.distanceTo(cam.tpos);if(d<4)return Promise.all([sleep(400),this._salt]); /* ja hi som */
    await Promise.all([this._fly(1000+400*Math.min(1,d/300),Math.min(45,d*.14)),this._salt])},
  /* inici, 1 s: el tentacle s'arronsa, fa de fona i llança el jugador a la casella (go); o el jugador hi salta i el tentacle el recull */
  async popSalt(p,go){
    const A=POP.arms[popLloc(p)],s=p.spr,P=PATH[0],S=A.S,y0=S.y-1.6,W=17*368/1160,a=p.g.position.clone(),tx=P.x-S.x,tz=P.z-S.z,sq=q=>s.scale.set(W*(2-q),17*q,1),put=()=>p.g.position.set(A.E.x,A.E.y+1.6,A.E.z),play=n=>window.Sfx&&Sfx.play(n),ok=()=>!p.pos&&!p.inV,cl=x=>Math.max(0,Math.min(1,x));
    A.busy=1;A.k=1;A.open=0;POP.eg=p.g.position;let fet=0;s.air=0;
    try{if(go)await anim(1300,k=>{if(!ok())return;const t=k*1.3;
      /* 1) s'arronsa enrere i avall, amb un petit tremolor de força, i el pop agafa aire */
      if(t<.4){const e=1-(1-t/.4)**3,tr=t>.24?Math.sin(t*95)*.22:0;if(!fet){fet=1;POP.hit(2.1);POP.oh=1}A.E.set(S.x-tx*.3*e+tr,y0+1.5*e,S.z-tz*.3*e+tr);sq(1-.26*e);put();return}
      /* 2) fuetada */
      const u=cl((t-.4)/.13),e=u*u;if(fet<2){fet=2;play('whoosh');POP.hit(-3.4);POP.oh=0;POP.eh=1}
      A.E.set(S.x+tx*(-.3+.62*e),y0+1.5+21*Math.sin(e*Math.PI/2),S.z+tz*(-.3+.62*e));if(u<1){sq(.74+.5*u);put();a.copy(p.g.position);return}
      /* 3) la mà continua, s'obre i cau per inèrcia */
      A.open=1;const w=cl((t-.53)/.75);A.E.x+=tx*.16*Math.sin(w*Math.PI);A.E.z+=tz*.16*Math.sin(w*Math.PI);A.E.y-=w*w*13;
      const T=.6,f=cl((t-.53)/T);if(f<1){const g=1-(1-f)**1.6,r=f*f*(3-2*f);p.g.position.set(a.x+(P.x-a.x)*g,a.y+(P.y+.5-a.y)*f+44*f*(1-f),a.z+(P.z-a.z)*g);s.air=1;s.material.rotation=-Math.PI*2*r;sq(1.16-.14*Math.sin(f*Math.PI));return}
      if(fet<3){fet=3;s.air=0;s.material.rotation=0;p.g.position.set(P.x,P.y+.5,P.z);play('land');cam.shake=.25;this.burst(P.x,P.y+.6,P.z,{n:9,col:0xf3e3bd,speed:10,up:1,g:9,size:.8,life:.5,grow:1});this._wave(P.x,P.y+.6,P.z,0xffffff,7,300)}
      const z=cl((t-1.13)/.17);sq(1-Math.sin(z*Math.PI)*.28*(1-z*.4))});
    else await anim(1150,k=>{if(!ok())return;const t=k*1.15,D=.58,h=13;
      if(t<D){const f=t/D,r=Math.min(1,f*1.5);A.open=1;A.E.set(S.x,y0+h*r*r*(3-2*r),S.z);p.g.position.set(a.x+(S.x-a.x)*f,a.y+(y0+1.6+h-a.y)*f+44*f*(1-f),a.z+(S.z-a.z)*f);s.air=Math.sin(f*Math.PI);return}
      if(!fet){fet=1;s.air=0;A.open=0;play('hop');POP.hit(1.2);POP.eh=1}
      const f=cl((t-D)/.3),g=cl((t-D-.3)/.27);A.E.set(S.x,y0+h*(1-f)**2.2+3*4*g*(1-g),S.z);put();if(g>0&&g<1)p.g.position.y+=1.4*Math.sin(g*Math.PI);sq(1-Math.sin(f*Math.PI)*.26)})}
    finally{A.busy=A.open=0;POP.eg=null;POP.eh=POP.oh=0;s.air=0;s.material.rotation=0;sq(1);if(ok()){const q=this.slot(p);p.g.position.set(q.x,q.y,q.z)}}
  },
  focusTile(i,zoom){const P=PATH[i];this.focusAt(P.x,P.y,P.z,zoom)},
  /* cop: hi salta de cop, sense viatge (amb la pantalla tapada) */
  overview(cop){if(this._world('main')||cop){cam.pos.set(Math.cos(cam.orbit)*560,340,Math.sin(cam.orbit)*470);cam.look.set(0,10,0);if(cop){C.position.copy(cam.pos);C.lookAt(cam.look)}}cam.mode='over'},
  setActive(p){if(active===p)return;if(p&&window.Ball)Ball.treu(p);const was=active;active=p;if(!this.ready)return;
    /* a l'inici: el pop llança qui juga a la casella, i recull qui hi torna */
    const E=[was,p].filter(q=>q&&q.g&&!q.pos&&!q.inV);if(E.length)this._salt=Promise.all(E.map(q=>this.popSalt(q,q===p)));
    /* canvi de torn: a les caselles compartides, qui juga passa al davant */
    this._walk(players.filter(q=>q.g).map(q=>[q,q.inV?this.vslot(q):this.slot(q)]).filter(([q,s])=>{const d=q.g.position.distanceTo(s);return !E.includes(q)&&d>.05&&d<30}),300)},
  /* camina cap a un lloc; si mentrestant algú canvia de casella, ja no el toca */
  _walk(L,ms){if(!L.length)return;const M2=L.map(([q,s])=>({q,s,a:q.g.position.clone(),pos:q.pos,v:q.inV}));
    return anim(ms,k=>{const e=ease(k);M2.forEach(({q,s,a,pos,v})=>{if(q.pos===pos&&q.inV===v)q.g.position.set(a.x+(s.x-a.x)*e,a.y+(s.y-a.y)*e+Math.sin(k*Math.PI)*1.5,a.z+(s.z-a.z)*e)})})},
  /* cinemàtiques: els companys de casella s'aparten a l'altra banda del camí, lluny de la càmera; en acabar, place() els torna a lloc */
  _aside(p,along){const P=PATH[p.pos],A=PATH[Math.max(0,p.pos-1)],B=PATH[Math.min(PATH.length-1,p.pos+1)],L=Math.hypot(B.x-A.x,B.z-A.z)||1,t={x:(B.x-A.x)/L,z:(B.z-A.z)/L},s={x:-t.z,z:t.x};
    if(s.x*(cam.pos.x-P.x)+s.z*(cam.pos.z-P.z)>0){s.x*=-1;s.z*=-1}
    const M2=players.filter(q=>q!==p&&q.pos===p.pos&&!q.inV&&!q.stake);
    this._walk(M2.map((q,i)=>{const u=(i-(M2.length-1)/2)*6,sx=P.x+s.x*12+t.x*u,sz=P.z+s.z*12+t.z*u,st=along&&Math.abs(H(sx,sz)-P.y)>6,x=st?P.x+t.x*(15+i*7):sx,z=st?P.z+t.z*(15+i*7):sz; /* si al costat hi ha paret o precipici, camí enllà */return[q,{x,y:Math.max(H(x,z),P.y-6)+.3,z}]}),300)},
  async hop(p,to,h,ms){
    const a=p.g.position.clone();p.pos=to;const b=this.slot(p),s=p.spr,W=17*368/1160,sq=q=>s.scale.set(W*(2-q),17*q,1),gl=typeof s.glide==='function'?s.glide(to):s.glide,up=(gl||h||8)+Math.max(0,b.y-a.y)*.5;
    this.focus(p,.7); /* mentre avança, la càmera més lluny: es veu on va */
    s.hopN=to;clearTimeout(s._hop);let sn=0;
    /* hi ha skins que no salten: llisquen o leviten arran de terra (gestos.js) */
    if(gl)await anim(ms||500,k=>{p.g.position.set(a.x+(b.x-a.x)*k,a.y+(b.y-a.y)*k+4*k*(1-k)*up,a.z+(b.z-a.z)*k);s.hopK=k;if(s.snow&&k>sn){sn+=.25;const q=p.g.position;this.burst(q.x,q.y+.4,q.z,{n:4,col:s.snow===1?0xffffff:s.snow,speed:6,up:1,g:8,size:.6,life:.45})}});
    /* s'ajup, salta estirat amb braços i cames oberts i amorteix la caiguda */
    else await anim(ms||500,k=>{s.hopK=k;if(k<.16){sq(1-Math.sin(k/.16*Math.PI/2)*.2);return}
      const f=Math.min(1,(k-.16)/.66),e=f*f*(3-2*f)*.35+f*.65;p.g.position.set(a.x+(b.x-a.x)*e,a.y+(b.y-a.y)*e+4*f*(1-f)*up,a.z+(b.z-a.z)*e);s.air=Math.sin(Math.min(1,f*1.15)*Math.PI);
      sq(k>.82?1-Math.sin((k-.82)/.18*Math.PI)*.18:1+.13*Math.sin(f*Math.PI*2)*(f<.5?1:.4))});
    s._hop=setTimeout(()=>{delete s.hopK},160);s.air=0;sq(1);if(!gl)this.burst(b.x,b.y,b.z,{n:5,col:0xf3e3bd,speed:6,up:1,g:6,size:.6,life:.45,grow:1});
    if(tileMeshes[to]){TILE_SQ.id.value=to;anim(320,k=>{if(TILE_SQ.id.value===to)TILE_SQ.s.value=Math.sin(k*Math.PI)}).then(()=>{if(TILE_SQ.id.value===to)TILE_SQ.s.value=0})} /* la casella rebota en trepitjar-la */
    players.forEach(q=>{if(q!==p&&q.pos===p.pos&&!q.inV){const s=this.slot(q);q.g.position.set(s.x,s.y,s.z)}});
  },
  /* vol llarg (liana, guèiser, surf...) */
  async fly(p,to,height,ms){
    const a=p.g.position.clone();p.pos=to;const b=this.slot(p);
    const mid=new (T().Vector3)((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);this.focusAt(mid.x,mid.y,mid.z,.75);
    await anim(ms||1400,k=>{const e=ease(k);p.g.position.set(a.x+(b.x-a.x)*e,a.y+(b.y-a.y)*e+Math.sin(k*Math.PI)*(height||25),a.z+(b.z-a.z)*e);p.spr.material.rotation=Math.sin(k*Math.PI*2)*.4});
    p.spr.material.rotation=0;this.place();this.focus(p);
  },
  /* caure (liana fallida): cau avall, esquitx i torna a aparèixer */
  async fall(p,to){
    const a=p.g.position.clone();this.focus(p,.9);
    await anim(900,k=>{p.g.position.set(a.x,a.y+Math.sin(k*Math.PI*.6)*6-k*k*30,a.z);p.spr.material.rotation=k*3});
    await this.splash(a.x,a.y-22,a.z);
    p.pos=to;this.place();
    p.g.position.y-=12;const s=this.slot(p);
    await anim(700,k=>{p.g.position.y=s.y-12+12*ease(k)});
    this.place();
  },
  async splash(x,y,z){
    const THREE=T(),drops=[];
    for(let i=0;i<14;i++){const d=new THREE.Mesh(new THREE.SphereGeometry(.6,6,5),new THREE.MeshStandardMaterial({color:0x8fe3f2,transparent:true}));d.position.set(x,y,z);d.userData.v=new THREE.Vector3((Math.random()-.5)*14,10+Math.random()*10,(Math.random()-.5)*14);root.add(d);drops.push(d)}
    await anim(800,k=>{drops.forEach(d=>{d.position.addScaledVector(d.userData.v,.016);d.userData.v.y-=0.9;d.material.opacity=1-k})});
    drops.forEach(d=>root.remove(d));
  },
  async swap(a,b){
    const A=PATH[a.pos],B=PATH[b.pos];this.focusAt((A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2,.6);
    await sleep(900);const pa=a.pos;await Promise.all([this.hop(a,b.pos,30,1300),this.hop(b,pa,30,1300)]);this.place();
  },
  /* barreres */
  setGateNeed(k,need){const s=gates[k].userData.sign;s.material.map=tileTex(need+'+','#ffd166');s.material.needsUpdate=true},
  async openGate(k){
    const THREE=T(),gi=GATE_IDX[k],gate=gates[k],d=gate.userData.door,G=gate.position;
    await this.cine(1);
    const F=PATH[Math.min(PATH.length-1,gi+4)],B=PATH[Math.max(0,gi-2)];
    /* pla baix, de costat */
    const side=new THREE.Vector3(G.x,0,G.z).normalize();
    cam.mode='follow';cam.tpos.set(G.x+side.x*58+(B.x-G.x)*.6,G.y+16,G.z+side.z*58+(B.z-G.z)*.6);cam.tlook.set(G.x+(F.x-G.x)*.3,G.y+12,G.z+(F.z-G.z)*.3);cam.pos.copy(cam.tpos);cam.look.copy(cam.tlook);
    const {rex,jaw,head}=rexMesh();rex.scale.setScalar(1.5);root.add(rex);
    const run=(A,Bp,ms)=>anim(ms,q=>{const x=A.x+(Bp.x-A.x)*q,z=A.z+(Bp.z-A.z)*q;rex.position.set(x,H(x,z)+Math.abs(Math.sin(q*18))*1.4,z)});
    const face=(to)=>{rex.lookAt(to.x,rex.position.y,to.z);rex.rotateY(-Math.PI/2)};
    rex.position.set(F.x,H(F.x,F.z),F.z);face(G);
    /* rugit llunyà */
    await anim(900,q=>{jaw.position.y=14.4-Math.sin(q*Math.PI*4)*1.6;head.rotation.z=Math.sin(q*Math.PI*4)*.25});
    cam.shake=.6;
    const hit={x:G.x+(F.x-G.x)*.18,z:G.z+(F.z-G.z)*.18};
    await run({x:F.x,z:F.z},hit,1100);
    /* cop! */
    cam.shake=1.6;
    const parts=[...d.children];parts.forEach(pp=>pp.userData.v=new THREE.Vector3((Math.random()-.5)*14,10+Math.random()*10,(Math.random()-.5)*14));
    const dust=[];for(let i=0;i<14;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(1.5+Math.random()*2,6,5),new THREE.MeshStandardMaterial({color:0xd9c7a0,transparent:true,opacity:.8}));m.position.set(G.x+(Math.random()-.5)*8,G.y+2+Math.random()*4,G.z+(Math.random()-.5)*8);m.userData.v=new THREE.Vector3((Math.random()-.5)*8,3+Math.random()*4,(Math.random()-.5)*8);root.add(m);dust.push(m)}
    await anim(1300,q=>{parts.forEach(pp=>{pp.position.addScaledVector(pp.userData.v,.016);pp.userData.v.y-=.5;pp.rotation.x+=.12;pp.rotation.z+=.09});
      dust.forEach(m=>{m.position.addScaledVector(m.userData.v,.016);m.scale.setScalar(1+q*2);m.material.opacity=.8*(1-q)})});
    dust.forEach(m=>root.remove(m));gate.remove(d);gate.remove(gate.userData.sign);
    /* rugit de victòria i marxa */
    cam.tpos.set(hit.x+side.x*44,G.y+12,hit.z+side.z*44);cam.tlook.set(hit.x,G.y+14,hit.z);
    await anim(1000,q=>{jaw.position.y=14.4-Math.sin(q*Math.PI*4)*1.8;head.rotation.z=Math.sin(q*Math.PI*4)*.3;rex.position.y=H(rex.position.x,rex.position.z)+Math.sin(q*Math.PI)*3});
    cam.shake=.8;
    const off={x:hit.x+side.x*60,z:hit.z+side.z*60};face(off);
    await run(hit,off,1000);root.remove(rex);
    this.focusTile(gi,.8);await this.cine(0);
  },
  async boulder(k,victims,back){
    const THREE=T(),g=GATE_IDX[k],st=GATE_STYLE[styleOf(g)],from=g-1,to=Math.max(0,g-1-back);
    const ball=new THREE.Mesh(new THREE.IcosahedronGeometry(5,1),styleOf(g)===3?new THREE.MeshStandardMaterial({color:0xff5a1f,emissive:0xff3300,emissiveIntensity:1.2,flatShading:true}):M(st.ball));
    ball.castShadow=true;const G=gates[k].position;ball.position.set(G.x,G.y+14,G.z);root.add(ball);
    const P0=PATH[from],P1=PATH[to];this.focusAt((P0.x+P1.x)/2,(P0.y+P1.y)/2,(P0.z+P1.z)/2,.55);
    const door=gates[k].userData.door;
    await anim(500,k2=>{door.position.y=k2*9;ball.position.y=G.y+14-k2*8});
    const pts=[];for(let i=from;i>=to;i--)pts.push(PATH[i]);
    const at=f=>{f=Math.max(0,Math.min(pts.length-1,f));const i=Math.floor(f),t=f-i,a=pts[i],b=pts[Math.min(pts.length-1,i+1)];return{x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t}};
    const run=victims.map(v=>({v,f0:from-v.pos,f1:from-Math.max(0,v.pos-back)}));
    await anim(900+pts.length*300,k2=>{
      const fb=k2*(pts.length-1),q=at(fb);
      ball.position.set(q.x,q.y+4.5,q.z);ball.rotation.x+=.25;ball.rotation.z+=.1;
      run.forEach(r=>{const f=Math.max(r.f0,Math.min(r.f1,fb+1.4)),p=at(f),moving=f>r.f0&&f<r.f1;
        r.v.g.position.set(p.x,p.y+.5+(moving?Math.abs(Math.sin(k2*60))*2.5:0),p.z);r.v.spr.material.rotation=moving?Math.sin(k2*40)*.15:0});
    });
    await anim(500,k2=>{ball.scale.setScalar(1-k2);door.position.y=9*(1-k2)});
    root.remove(ball);
    victims.forEach(v=>{v.spr.material.rotation=0;v.pos=Math.max(0,v.pos-back)});
    this.place();
  },
  /* intro a l'avió: plans de dins (la cabina, show.js) i de fora (volant cap a l'illa) */
  showOn(vid){SHOW=this._show||this._mkShow();this._show=null;SHOW.seat(players,vid);SHOW.on=true;SHOW.frame(.001,C.aspect);SHOW.on=false;this.cine(1,false);this._avio()},
  _mkShow(){return Show.make(R,()=>this._dieGeo(),(v,k)=>this._dieMat(v,k))},
  _avio(){if(!this._pl){const p=this._pl=Show.plane();root.add(p.g);p.g.traverse(o=>o.castShadow=false)}this._pl.g.visible=true;return this._pl},
  _volar(a,b,k,t){const p=this._pl;p.g.position.lerpVectors(a,b,k);p.g.lookAt(b.x+(b.x-a.x),p.g.position.y,b.z+(b.z-a.z));p.g.rotateZ(Math.sin(t*1.6)*.05);p.g.position.y+=Math.sin(t*2.2)*.8;p.update(t)},
  showFora(q,ms){const s=SHOW;if(!s)return;s.on=false;cam.mode='follow';const V=(x,y,z)=>new (T().Vector3)(x,y,z),S0=PATH[0],l=Math.hypot(S0.x,S0.z)||1,ox=S0.x/l,oz=S0.z/l,L=PATH[PATH.length-1],f=CASTLE?CASTLE.f:{x:1,z:0},at=(d,h,w)=>V(S0.x+ox*d-oz*(w||0),h,S0.z+oz*d+ox*(w||0));
    /* [avió: d'on a on] i càmera i mirada respecte de l'avió (o fixes) */
    const D={nom:{a:at(330,104,150),b:at(330,100,-30),c:()=>[at(88,26,-72),at(76,15,-40)],m:()=>[at(-40,-8,12),at(-40,-10,4)],rel:1},
      puja:{a:at(400,120),b:at(285,104),hide:1,suau:1,arc:30,c:()=>{const k=CASTLE?CASTLE.g.position:L;return[V(ox*560-oz*260,210,oz*560+ox*260),V(k.x+f.x*95+f.z*30,k.y+48,k.z+f.z*95-f.x*30)]},m:()=>{const k=CASTLE?CASTLE.g.position:L;return[V(0,0,0),V(k.x,k.y+20,k.z)]}}}[q];
    this._pl.banner.visible=q==='nom';this._pl.g.visible=!D.hide;const c=D.c(),m=D.m(),z=at(0,0),id=s.pla=(s.pla||0)+1,t0=performance.now();anim(ms,k=>{if(SHOW!==s||s.on||s.pla!==id)return;this._volar(D.a,D.b,k,(performance.now()-t0)/1000);const e=D.suau?k*k*(3-2*k):k*(2-k);cam.pos.lerpVectors(c[0],c[1],e);cam.pos.y+=Math.sin(e*Math.PI)*(D.arc||0);cam.look.lerpVectors(m[0],m[1],e);if(D.rel){const g=this._pl.g.position;cam.pos.sub(z).add(g);cam.look.sub(z).add(g)}cam.tpos.copy(cam.pos);cam.tlook.copy(cam.look)})},
  /* "Abans de cada tirada": el Tronc (sense disfressa) tira el dau a la sortida de l'illa i surt un 6 */
  showDau(){const s=SHOW;if(!s)return;const THREE=T(),V=(x,y,z)=>new THREE.Vector3(x,y,z),S0=PATH[0],o=V(S0.x,0,S0.z).normalize(),w=V(-o.z,0,o.x),id=s.pla=(s.pla||0)+1;s.on=false;cam.mode='follow';this._pl.g.visible=false;
    if(!this._tr){const m=this._tr=Mii3D.make({face:'tronc',look:'normal',color:'#2ec4b6'});m.root.traverse(q=>{if(q.isMesh)q.castShadow=true});root.add(m.root);
      const d=this._td=new THREE.Mesh(this._dieGeo(),[3,4,6,1,2,5].map(v=>this._dieMat(v,'w')));d.scale.setScalar(.5);d.castShadow=true;root.add(d)}
    const tr=this._tr,td=this._td,P0=V(S0.x,S0.y,S0.z),A=P0.clone().addScaledVector(o,1.5),B2=P0.clone().addScaledVector(o,9).addScaledVector(w,-1.5),b=1.25,L=(a,c,k)=>a+(c-a)*k,cl=x=>Math.max(0,Math.min(1,x)),ss=(a,c,x)=>{x=cl((x-a)/(c-a));return x*x*(3-2*x)};
    tr.root.position.copy(P0);tr.root.visible=td.visible=true;tr.spr.material.map='';delete tr.spr.face;
    anim(2600,k=>{if(SHOW!==s||s.on||s.pla!==id)return;const u=k*2.6,q=cl((u-.33)/.7),e=1-(1-q)**3,c=1-(1-Math.min(1,u/1.3))**3;
      tr.spr.act=u<.25?{kind:'press',side:1,w:ss(0,.25,u),h:0}:u<.55?{kind:'press',side:1,w:1,h:ss(.25,.36,u)}:null;if(u>.95&&!tr.spr.material.map)tr.spr.material.map='win';
      td.visible=u>.33;const y=q<.45?L(8.2,b,q/.45)+Math.sin(q/.45*Math.PI)*4.5:q<.75?b+Math.sin((q-.45)/.3*Math.PI)*2.2:b+Math.sin((q-.75)/.25*Math.PI)*.6;td.position.copy(A).lerp(B2,e);td.position.y=S0.y+y;td.rotation.set((1-e)*11,.45+(1-e)*7,(1-e)*5);
      cam.pos.copy(P0).addScaledVector(o,L(34,24,c)).addScaledVector(w,L(10,7,c));cam.pos.y=S0.y+L(14,9,c);cam.look.set(S0.x+o.x*3,S0.y+5,S0.z+o.z*3);cam.tpos.copy(cam.pos);cam.tlook.copy(cam.look);tr.update(C,u)})},
  showDins(q){const s=SHOW;if(!s)return;s.on=true;s.shot(q)},
  showTalk(v){if(SHOW)SHOW.host.talk=v},
  showOff(salt){const s=SHOW;if(!s)return;SHOW=null;s.end();if(this._tr){root.remove(this._tr.root,this._td);this._tr=null}this._pl.g.visible=false;players.forEach(p=>this.pose(p,''));if(!salt){this.place();this.cine(0)}},
  /* "Us estimo!": la intro acaba amb tothom saltant de l'avió */
  showSalt(){this.showOff(1);return this.startCine()},
  /* "guanya!": focs damunt del castell */
  showFesta(){if(!CASTLE)return;const k=CASTLE.g.position,cols=[0xff5a5f,0xffd166,0x2ec4b6,0x7b61ff,0xffffff];[0,260,520].forEach((w,i)=>setTimeout(()=>this.burst(k.x+(i-1)*14,k.y+44+i*6,k.z,{n:36,cols,speed:22,g:9,size:1.1,life:1.5}),w))},
  async celebrate(p){const s=p.g.position.clone(),cols=[0xff5a5f,0xffd166,0x2ec4b6,0x7b61ff,0xffffff];for(let i=0;i<5;i++){if(i%2===0)this.burst(s.x,s.y+12,s.z,{n:14,cols,speed:13,g:12,size:.6,life:1.1});await anim(400,k=>{p.g.position.y=s.y+Math.sin(k*Math.PI)*(i%2?4:7);p.spr.material.rotation=Math.sin(k*Math.PI)*.2*(i%2?1:-1)})}p.spr.material.rotation=0;p.g.position.copy(s)}
};
for(const k of['summit','trampoline','gorilla','eagle','tiger','witchHunt','limo','slide','wallBreak','lianaSwing']){const f=Board3D[k];Board3D[k]=function(p,...a){this._aside(p);return f.call(this,p,...a)}}
})();
