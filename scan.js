/* SambaParty · escaneig de la cara al mòbil
   MediaPipe (al mateix mòbil, les fotos no s'envien enlloc) troba 468 punts de la cara en cada vista i on hi ha cabell.
   Amb això es munta un cap sencer amb les mides de la persona: un radi per a cada direcció i una textura que l'embolcalla.
   La foto de front mana; els costats només omplen el que ella no veu (idea de «Fresh Cut», github.com/mridulsharma2002/fresh-cut, MIT).
   Tot va junt en un sol text: «data:image/jpeg;base64,…#h=<mides i radis>»; persona.js (cara 'foto') el torna a muntar. */
(function(){
const V='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0',GM='https://storage.googleapis.com/mediapipe-models/',MODEL=GM+'face_landmarker/face_landmarker/float16/1/face_landmarker.task',HAIR=GM+'image_segmenter/hair_segmenter/float32/latest/hair_segmenter.tflite';
/* CZ i OY: centre del cap · N: mida de la textura · GN: graella de radis · TA: com més petit, més detall al davant */
const CZ=.06,OY=.05,N=640,GN=80,TA=.42,PI=Math.PI;
/* columna (0..1) ↔ angle al voltant del cap: el davant ocupa més columnes que el clatell */
const th=u=>{const v=u*2-1;return PI*(TA*v+(1-TA)*v*v*v)},uOf=t=>{let v=t/PI;for(let i=0;i<8;i++)v-=(TA*v+(1-TA)*v*v*v-t/PI)/(TA+3*(1-TA)*v*v);return(v+1)/2};
const OVAL=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109];
const HOLES=[[33,246,161,160,159,158,157,173,133,155,154,153,145,144,163,7],[263,466,388,387,386,385,384,398,362,382,381,380,374,373,390,249],[78,191,80,81,82,13,312,311,310,415,308,324,318,402,317,14,87,178,88,95]];
let lm=null,sg=null,loading=null,TRI=null;
const load=()=>loading=loading||(async()=>{const m=await import(V+'/vision_bundle.mjs'),f=await m.FilesetResolver.forVisionTasks(V+'/wasm');
  lm=await m.FaceLandmarker.createFromOptions(f,{baseOptions:{modelAssetPath:MODEL,delegate:'CPU'},runningMode:'IMAGE',numFaces:1,outputFaceBlendshapes:true});
  /* sense el model de cabell també funciona: el pentinat surt genèric */
  try{sg=await m.ImageSegmenter.createFromOptions(f,{baseOptions:{modelAssetPath:HAIR,delegate:'CPU'},runningMode:'IMAGE',outputCategoryMask:false,outputConfidenceMasks:true})}catch(e){console.warn(e)}
  const E=m.FaceLandmarker.FACE_LANDMARKS_TESSELATION;TRI=[];for(let i=0;i+2<E.length;i+=3)TRI.push([E[i].start,E[i+1].start,E[i+2].start]);
  HOLES.forEach((h,k)=>h.forEach((a,i)=>TRI.push([a,h[(i+1)%h.length],468+k])))})().catch(e=>{loading=null;throw e});
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nrm=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)},ss=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
/* punts en píxels, amb y amunt i z cap a qui mira; i els eixos del cap */
function detect(c){const r=lm.detect(c),L=r.faceLandmarks&&r.faceLandmarks[0];if(!L)return null;const B=(r.faceBlendshapes&&r.faceBlendshapes[0]||{categories:[]}).categories,bs=n=>(B.find(q=>q.categoryName===n)||{score:0}).score;const w=c.width,h=c.height,P=L.slice(0,468).map(p=>[p.x*w,-p.y*h,-p.z*w]);
  HOLES.forEach(q=>P.push([0,1,2].map(k=>q.reduce((s,i)=>s+P[i][k],0)/q.length)));
  const X=nrm(sub(P[454],P[234])),u=sub(P[10],P[152]),Y=nrm(u.map((v,i)=>v-X[i]*dot(u,X))),Z=cross(X,Y);
  return{blink:Math.max(bs('eyeBlinkLeft'),bs('eyeBlinkRight')),P,X,Y,Z,w,h,yaw:Math.atan2(X[2],Z[2]),pitch:Math.asin(Math.max(-1,Math.min(1,Y[2]))),half:Math.hypot(...sub(P[454],P[234]))/2,mid:P[10].map((v,i)=>(v+P[152][i])/2)}}
const grab=(src,w,h)=>{const k=Math.min(1,1100/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);c.getContext('2d',{willReadFrequently:true}).drawImage(src,0,0,c.width,c.height);return c};
/* vistes: [{c:llenç, d:detect(c)}], la primera de front */
function bake(views){
  const F=views[0].d,lum=c=>c[0]*.3+c[1]*.59+c[2]*.11;
  for(const v of views){v.im=v.c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,v.c.width,v.c.height);v.hair=null;if(sg)try{const r=sg.segment(v.c),m=r.confidenceMasks[r.confidenceMasks.length-1];v.hair={w:m.width,h:m.height,a:m.getAsFloat32Array().slice()};r.close&&r.close()}catch(e){console.warn(e)}
    v.mid=v.d.P[234].map((q,i)=>(q+v.d.P[454][i])/2)}
  /* punts a l'espai del cap: ulls a 0,1 i barbeta a -1, amb la mateixa escala en tots els eixos */
  const raw=F.P.map(p=>{const v=sub(p,views[0].mid);return[dot(v,F.X),dot(v,F.Y),dot(v,F.Z)]}),ye=(raw[33][1]+raw[133][1]+raw[263][1]+raw[362][1])/4,s=1.1/(ye-raw[152][1]),ey=ye*s-.1,half=F.half*s;
  const Q=raw.map(q=>[q[0]*s,q[1]*s-ey,q[2]*s+CZ]);
  for(const v of views){const k=v.d.half/half;v.px=(x,y,z)=>{const a=x,b=y+ey,c=z-CZ,d=v.d;return[v.mid[0]+k*(a*d.X[0]+b*d.Y[0]+c*d.Z[0]),-(v.mid[1]+k*(a*d.X[1]+b*d.Y[1]+c*d.Z[1]))]};
    v.hairAt=(x,y)=>{const h=v.hair;if(!h)return 0;const i=Math.round(x/v.c.width*h.w),j=Math.round(y/v.c.height*h.h);return i<0||j<0||i>=h.w||j>=h.h?0:h.a[j*h.w+i]}}
  const R=Q.map(q=>Math.hypot(q[0],q[1]-OY,q[2])),U=Q.map(q=>uOf(Math.atan2(q[0],q[2]))),W=Q.map(q=>.5-Math.atan2(q[1]-OY,Math.hypot(q[0],q[2]))/PI);
  /* vora de la cara: 0 al contorn, 1 a partir del quart anell */
  const A=new Float32Array(Q.length).fill(1);{let ring=new Set(OVAL);const seen=new Set(ring);for(const al of[0,.4,.8]){ring.forEach(i=>A[i]=al);const nx=new Set();for(const t of TRI)if(t.some(i=>ring.has(i)))t.forEach(i=>{if(!seen.has(i)){seen.add(i);nx.add(i)}});ring=nx}}
  const T=TRI.map(([a,b,c])=>{const n=cross(sub(Q[b],Q[a]),sub(Q[c],Q[a])),o=Q[a];return n[0]*o[0]+n[1]*(o[1]-OY)+n[2]*o[2]<0?[a,c,b]:[a,b,c]});
  for(const v of views){const ln=Q.map(()=>[0,0,0]);for(const[a,b,e]of T){const n=cross(sub(v.d.P[b],v.d.P[a]),sub(v.d.P[e],v.d.P[a]));for(const i of[a,b,e])for(let j=0;j<3;j++)ln[i][j]+=n[j]}v.nz=ln.map(n=>n[2]/(Math.hypot(...n)||1))}
  const raster=(S,fn)=>{const K=S-1;for(const t of T){const[a,b,c]=t,x0=U[a]*K,y0=W[a]*K,x1=U[b]*K,y1=W[b]*K,x2=U[c]*K,y2=W[c]*K,D=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0);if(Math.abs(D)<1e-6)continue;
    for(let y=Math.max(0,Math.ceil(Math.min(y0,y1,y2)));y<=Math.min(K,Math.max(y0,y1,y2));y++)for(let x=Math.max(0,Math.ceil(Math.min(x0,x1,x2)));x<=Math.min(K,Math.max(x0,x1,x2));x++){const px=x-x0,py=y-y0,v=(px*(y2-y0)-(x2-x0)*py)/D,w=((x1-x0)*py-px*(y1-y0))/D,u=1-v-w;if(u>=-.01&&v>=-.01&&w>=-.01)fn(y*S+x,a,b,c,u,v,w)}}};
  /* silueta de front (angle al voltant del nas → distància): per sota mana la mandíbula i per sobre, el cabell */
  const NP=120,ov=OVAL.map(i=>[Math.atan2(Q[i][1]-OY,Q[i][0]),Math.hypot(Q[i][0],Q[i][1]-OY)]).sort((a,b)=>a[0]-b[0]),oval=f=>{let j=ov.findIndex(o=>o[0]>f);const b=ov[j<0?0:j],a=ov[(j<0?ov.length:j||ov.length)-1];let d=b[0]-a[0],e=f-a[0];if(d<0)d+=2*PI;if(e<0)e+=2*PI;return a[1]+(b[1]-a[1])*(d?e/d:0)};
  const f0=views[0];let hit=0,tot=0,sil=Array.from({length:NP},(_,i)=>{const f=i/NP*2*PI-PI,c=Math.cos(f),n=Math.sin(f),o=oval(f),bare=1/Math.hypot(c/(half*1.06),n/1.0);if(n<-.2)return o*1.01;let last=0;for(let r=o*.8;r<1.9;r+=.015){const q=f0.px(c*r,OY+n*r,CZ);if(f0.hairAt(q[0],q[1])>.5)last=r;else if(last?r-last>.1:r>Math.max(o,bare)+.2)break}if(n>.5){tot++;if(last)hit++}return Math.max(last,n>0?Math.max(o,bare*(last?.94:1)):o)});
  const hairy=hit>tot*.5;for(let k=0;k<3;k++)sil=sil.map((v,i)=>(sil[(i+NP-1)%NP]+2*v+sil[(i+1)%NP])/4);
  const silh=f=>{const u=((f+PI)/(2*PI)*NP+NP)%NP,i=u|0;return sil[i%NP]+(sil[(i+1)%NP]-sil[i%NP])*(u-i)};
  /* cabell llarg: fins on baixa als costats del coll */
  let long=0;if(hairy)for(const g of[-1,1]){let l=0,miss=0;for(let y=-.6;y>-2.6&&miss<6;y-=.04){let any=0;for(const x of[.75,.95,1.15]){const q=f0.px(g*half*x,y,CZ);if(f0.hairAt(q[0],q[1])>.5)any=1}if(any){l=-y;miss=0}else miss++}long=Math.max(long,l)}if(long<1.1)long=0;
  /* cap rodó de base, que passa pel punt més alt del front */
  const t10=Q[10],r10=R[10],q10=t10[0]/r10,w10=(t10[1]-OY)/r10,cF=Math.min(1,Math.max(.6,(t10[2]/r10)/Math.sqrt(Math.max(.08,1/(r10*r10)-(q10*q10+w10*w10)/silh(PI/2)**2))))+(hairy?.05:0),cB=half*1.34;
  const base=(x,y,z)=>{const f=silh(Math.atan2(y,x)),q=Math.hypot(x,y),r=1/Math.hypot(q/f,z/(z>0?cF:cB));return r*(1-.3*ss(.15,.95,-y)*ss(-.1,.6,-z))};
  const dir=(u,w)=>{const t=th(u),p=(.5-w)*PI,c=Math.cos(p);return[Math.sin(t)*c,Math.sin(p),Math.cos(t)*c]};
  let G=new Float32Array(GN*GN);const gA=new Float32Array(GN*GN),gR=new Float32Array(GN*GN);raster(GN,(i,a,b,c,u,v,w)=>{const r=R[a]*u+R[b]*v+R[c]*w;if(r>gR[i]){gR[i]=r;gA[i]=A[a]*u+A[b]*v+A[c]*w}});
  for(let y=0;y<GN;y++)for(let x=0;x<GN;x++){const i=y*GN+x,d=dir(x/(GN-1),y/(GN-1)),b=base(...d);G[i]=gR[i]?b+(gR[i]-b)*ss(0,.75,gA[i]):b}
  for(let k=0;k<2;k++){const H=G.slice();for(let y=1;y<GN-1;y++)for(let x=1;x<GN-1;x++){const i=y*GN+x;if(gA[i]<.75)H[i]=(2*G[i]+G[i-1]+G[i+1]+G[i-GN]+G[i+GN])/6}G=H}
  const at=(M,u,w,m=1)=>{const X=u*(GN-1),Y=w*(GN-1),a=Math.min(GN-2,X|0),b=Math.min(GN-2,Y|0),p=X-a,q=Y-b,g=(i,j)=>M[((j*GN)+i)*m];return(g(a,b)*(1-p)+g(a+1,b)*p)*(1-q)+(g(a,b+1)*(1-p)+g(a+1,b+1)*p)*q},pt=(u,w)=>{const d=dir(u,w),r=at(G,u,w);return[d[0]*r,d[1]*r+OY,d[2]*r]};
  /* ---- textura ---- */
  const pick=(v,x,y,o)=>{const I=v.im;x=Math.max(0,Math.min(I.width-1.01,x));y=Math.max(0,Math.min(I.height-1.01,y));const a=x|0,b=y|0,p=x-a,q=y-b,i=(b*I.width+a)*4,j=i+I.width*4,D=I.data;for(let k=0;k<3;k++)o[k]=(D[i+k]*(1-p)+D[i+4+k]*p)*(1-q)+(D[j+k]*(1-p)+D[j+4+k]*p)*q;return o};
  const med=L=>{if(!L.length)return null;L.sort((a,b)=>lum(a)-lum(b));const m=L.slice(L.length*.3|0,Math.max(1,L.length*.75|0));return[0,1,2].map(k=>m.reduce((t,c)=>t+c[k],0)/m.length)};
  const cheek=v=>{const L=[];for(const i of[50,280,205,425,117,346,118,347])if(v.nz[i]>.45)for(let x=-4;x<5;x+=2)for(let y=-4;y<5;y+=2)L.push(pick(v,v.d.P[i][0]+x,-v.d.P[i][1]+y,[]));return med(L)};
  /* foto fosca: s'aclareix fins que el més clar de la cara (blanc dels ulls, brillantors) sigui clar; així no depèn del to de pell */
  const hi=[];for(let i=0;i<468;i++)if(f0.nz[i]>.3)hi.push(lum(pick(f0,f0.d.P[i][0],-f0.d.P[i][1],[])));hi.sort((a,b)=>a-b);const ga=Math.max(1,Math.min(1.6,215/(hi[hi.length*.97|0]||215)));
  const sk=(cheek(f0)||[205,155,125]).map(v=>Math.min(255,v*ga));
  /* mateixa llum a totes les vistes: es comparen els punts que es veuen bé en totes dues */
  views.forEach((v,k)=>{v.g=[ga,ga,ga];if(!k)return;const a=[0,0,0],b=[0,0,0];for(let i=0;i<468;i+=3)if(f0.nz[i]>.5&&v.nz[i]>.5){const c=pick(f0,f0.d.P[i][0],-f0.d.P[i][1],[]),d=pick(v,v.d.P[i][0],-v.d.P[i][1],[]);for(let j=0;j<3;j++){a[j]+=c[j];b[j]+=d[j]}}v.g=a.map((c,j)=>b[j]?ga*Math.max(.65,Math.min(1.55,c/b[j])):ga)});
  const hp=[];if(f0.hair)for(let i=0;i<4000;i++){const x=Math.random()*f0.c.width,y=Math.random()*f0.c.height;if(f0.hairAt(x,y)>.9)hp.push(pick(f0,x,y,[]))}
  const hr=(hairy&&med(hp)||sk.map(v=>v*.35/ga)).map(v=>Math.min(255,v*ga));
  const al=new Float32Array(N*N),acc=new Float32Array(N*N*3),sw=new Float32Array(N*N),dep=new Float32Array(N*N),tri=new Int32Array(N*N).fill(-1),bar=new Float32Array(N*N*2),tl=[];
  raster(N,(i,a,b,c,u,v,w)=>{const r=R[a]*u+R[b]*v+R[c]*w;if(r<=dep[i])return;dep[i]=r;al[i]=A[a]*u+A[b]*v+A[c]*w;if(tl.length===0||tl[tl.length-1][0]!==a||tl[tl.length-1][1]!==b||tl[tl.length-1][2]!==c)tl.push([a,b,c]);tri[i]=tl.length-1;bar[i*2]=u;bar[i*2+1]=v});
  const out=new Uint8ClampedArray(N*N*4),hh=new Float32Array(N*N),c=[0,0,0],noise=(u,w)=>.5+.5*Math.sin(u*210+Math.sin(w*9)*5+Math.sin(u*57)*3)*Math.sin(u*97+w*6);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,u=x/(N-1),w=y/(N-1),t=th(u),at0=Math.abs(t),p=pt(u,w),e=.012,pu=pt(Math.min(1,u+e),w),pw=pt(u,Math.min(1,w+e)),n=nrm(cross(sub(pw,p),sub(pu,p)));
    const bu=bar[i*2],bv=bar[i*2+1],tr=tri[i]>=0?tl[tri[i]]:null;let free=1,S=[0,0,0],sum=0;
    /* per on baixa el cabell quan no es veu: patilla, darrere l'orella i clatell */
    const line=at0<1?.66-.4*ss(.55,1,at0):.26-.95*ss(1.25,1.9,at0),hairHere=hairy?long&&at0>1.15?1:ss(line-.05,line+.05,p[1]):0;
    for(let k=0;k<views.length;k++){const v=views[k];let X,Y,q,ok=1;
      if(tr&&al[i]>.02){const bw=1-bu-bv,P=v.d.P;X=P[tr[0]][0]*bu+P[tr[1]][0]*bv+P[tr[2]][0]*bw;Y=-(P[tr[0]][1]*bu+P[tr[1]][1]*bv+P[tr[2]][1]*bw);q=v.nz[tr[0]]*bu+v.nz[tr[1]]*bv+v.nz[tr[2]]*bw}
      else{[X,Y]=v.px(...p);q=n[0]*v.d.X[2]+n[1]*v.d.Y[2]+n[2]*v.d.Z[2]}
      if(X<1||Y<1||X>v.c.width-2||Y>v.c.height-2)continue;
      let g=ss(k?.3:.2,k?.6:.5,q)*free;if(g<.004)continue;pick(v,X,Y,c);for(let j=0;j<3;j++)c[j]*=v.g[j];
      if(!(tr&&al[i]>.4)){const h=v.hairAt(X,Y),dk=Math.hypot(c[0]-sk[0],c[1]-sk[1],c[2]-sk[2]),o=Math.max(ss(.45,.8,h),(1-ss(.1,.45,h))*(1-ss(45,85,dk))*(1-ss(.95,1.05,p[1]))*ss(-.95,-.75,p[1]));g*=tr?Math.max(o,ss(.0,.4,al[i])):o}
      for(let j=0;j<3;j++)S[j]+=c[j]*g;sum+=g;free=Math.max(0,free-g);if(free<.01)break}
    hh[i]=hairHere;sw[i]=sum;acc.set(S,i*3)}
  /* pell que falta: el to s'estén des del que es veu i s'iguala amb el de les galtes */
  const M=40,K=N/M;let m=new Float32Array(M*M*4);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,o=((y/K|0)*M+(x/K|0))*4;if(sw[i]>.6&&lum([acc[i*3]/sw[i],acc[i*3+1]/sw[i],acc[i*3+2]/sw[i]])>lum(sk)*.5&&hh[i]<.5){for(let j=0;j<3;j++)m[o+j]+=acc[i*3+j]/sw[i];m[o+3]++}}
  const keep=new Uint8Array(M*M);for(let o=0;o<M*M;o++)if(m[o*4+3]>K*K*.4){keep[o]=1;for(let j=0;j<3;j++)m[o*4+j]/=m[o*4+3]}else for(let j=0;j<3;j++)m[o*4+j]=sk[j];
  for(let k=0;k<60;k++){const H=m.slice();for(let y=0;y<M;y++)for(let x=0;x<M;x++){const o=y*M+x;if(keep[o])continue;for(let j=0;j<3;j++){let t=0;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]])t+=m[(Math.max(0,Math.min(M-1,y+b))*M+(x+a+M)%M)*4+j];H[o*4+j]=t/4*.97+sk[j]*.03}}m=H}
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,X=Math.max(0,Math.min(M-1.001,x/K-.5)),Y=Math.max(0,Math.min(M-1.001,y/K-.5)),a=X|0,b=Y|0,p=X-a,q=Y-b,o=(b*M+a)*4,ns=.72+.56*noise(x/(N-1),y/(N-1));
    for(let j=0;j<3;j++){const t=(m[o+j]*(1-p)+m[o+4+j]*p)*(1-q)+(m[o+M*4+j]*(1-p)+m[o+M*4+4+j]*p)*q;out[i*4+j]=acc[i*3+j]+(t*(1-hh[i])+Math.min(255,hr[j]*ns+4)*hh[i])*Math.max(0,1-sw[i])}out[i*4+3]=255}
  const cv=document.createElement('canvas');cv.width=cv.height=N;cv.getContext('2d').putImageData(new ImageData(out,N,N),0,0);
  const B=[...sk,...hr,hairy?1:0,half*100,long*80,silh(PI/2)*100].map(v=>Math.max(0,Math.min(255,Math.round(v))));for(const r of G){const v=Math.max(0,Math.min(65535,Math.round(r*20000)));B.push(v>>8,v&255)}
  let b='';for(const v of B)b+=String.fromCharCode(v);
  return cv.toDataURL('image/jpeg',.84)+'#h='+btoa(b)}
/* línia del cabell segons l'angle: patilla davant l'orella, la volta per dalt i baixa fins al clatell */
const lineOf=a=>a<1.4?.04+.2*ss(1.12,1.4,a):a<1.74?.24:.24-.8*ss(1.72,2.3,a);
/* flocs que baixen de la coroneta: soroll per columnes a tres gruixos, una mica ondulat (0..1) */
const rn=i=>{const s=Math.sin(i*127.1+311.7)*43758.5453;return s-Math.floor(s)},n1=x=>{const i=Math.floor(x),f=x-i,k=f*f*(3-2*f);return rn(i)*(1-k)+rn(i+1)*k},strand=(u,v)=>{const w=u+.006*Math.sin(v*13+u*31)+.003*Math.sin(v*31+u*70);return .5*n1(w*46)+.3*n1(w*120+50+v*3)+.2*n1(w*290+90)};
/* torna a obrir el que ha escrit bake (null si la foto no ve d'un escaneig) */
function open(src){try{const b=atob(src.split('#h=')[1]||''),c=i=>b.charCodeAt(i);if(b.length!==10+GN*GN*2)return null;const G=new Float32Array(GN*GN);for(let i=0;i<G.length;i++)G[i]=(c(10+i*2)*256+c(11+i*2))/20000;
  /* del pols cap enrere no hi ha foto bona: cap rodó, igual a banda i banda i sense bonys */
  {const at=x=>Math.abs(th(x/(GN-1))),k=x=>ss(1.02,1.4,at(x));let M=new Float32Array(G.length);for(let y=0;y<GN;y++)for(let x=0;x<GN;x++)M[y*GN+x]=(G[y*GN+x]+G[y*GN+GN-1-x])/2;
    for(let n=0;n<24;n++){const Q=M.slice();for(let y=1;y<GN-1;y++)for(let x=0;x<GN;x++){if(at(x)<.95)continue;const o=y*GN,l=x?x-1:GN-2,r=x<GN-1?x+1:1;Q[o+x]=(2*M[o+x]+M[o+l]+M[o+r]+M[o-GN+x]+M[o+GN+x])/6}M=Q}
    for(let y=0;y<GN;y++)for(let x=0;x<GN;x++){const i=y*GN+x,w=k(x);G[i]+=(M[i]-G[i])*w}}
  /* barbeta: l'esfera de base la retallava i en quedava una altra darrere. Sota la boca es refà una mandíbula sencera, fins a y=-1 (la barbeta de debò) */
  for(let x=0;x<GN;x++){const a=Math.abs(th(x/(GN-1))),f=1-ss(1.0,1.5,a);if(!f)continue;const yt=-.6,yb=-1+.28*Math.min(1.4,(a/.95)**2);let h0=0,col=[];
    for(let y=GN>>1;y<GN;y++){const p=(.5-y/(GN-1))*PI,r=G[y*GN+x];if(Math.sin(p)*r+OY>=yt)h0=Math.cos(p)*r;else col.push([y,p])}
    for(const[y,p]of col){let lo=.2,hi=1.8;for(let k=0;k<18;k++){const r=(lo+hi)/2,H=Math.cos(p)*r/h0,V=Math.max(0,(Math.sin(p)*r+OY-yt)/(yb-yt));if(H**2.7+V**2.7<1)lo=r;else hi=r}const i=y*GN+x;if(lo>G[i])G[i]+=(lo-G[i])*f}}
  {const M=G.slice();for(let y=GN*.66|0;y<GN-1;y++)for(let x=1;x<GN-1;x++){const i=y*GN+x;G[i]=(4*M[i]+M[i-1]+M[i+1]+M[i-GN]+M[i+GN])/8}}
  const hairy=!!c(6),long=c(8)/80,skin=[c(0),c(1),c(2)],hair=[c(3),c(4),c(5)],rad=(u,w)=>{const X=u*(GN-1),Y=w*(GN-1),a=Math.min(GN-2,X|0),b=Math.min(GN-2,Y|0),p=X-a,q=Y-b;return(G[b*GN+a]*(1-p)+G[b*GN+a+1]*p)*(1-q)+(G[b*GN+GN+a]*(1-p)+G[b*GN+GN+a+1]*p)*q};
  return{/* punt de la superfície a l'angle t i alçada y */
    surf(t,y){const p=Math.atan2(y-OY,.8),r=rad(uOf(t),.5-p/PI);return[Math.sin(t)*Math.cos(p)*r,y,Math.cos(t)*Math.cos(p)*r]},
    /* la textura, amb els costats i el clatell repintats (cabell net o pell): així les orelles de la foto no surten al costat de les modelades */
    clean(im){const n=im.naturalWidth||N,k=document.createElement('canvas');k.width=k.height=n;const g=k.getContext('2d');g.drawImage(im,0,0,n,n);const I=g.getImageData(0,0,n,n),D=I.data,S=D.slice(),L=q=>q[0]*.3+q[1]*.59+q[2]*.11;
      for(const s of[-1,1]){const xr=Math.round(uOf(s*1.0)*(n-1)),row=[];
        for(let y=0;y<n;y++){const q=[0,0,0];let m=0;for(let j=-12;j<=12;j+=3)for(let e=-4;e<=4;e+=2){const o=(Math.max(0,Math.min(n-1,y+j))*n+Math.max(0,Math.min(n-1,xr+e)))*4;m++;for(let z=0;z<3;z++)q[z]+=S[o+z]}for(let z=0;z<3;z++)q[z]/=m;row.push(L(q)>L(skin)*.72&&Math.hypot(q[0]-skin[0],q[1]-skin[1],q[2]-skin[2])<95?q.map((v,z)=>v*.6+skin[z]*.4):skin)}
        for(let z=0;z<20;z++)for(let y=1;y<n-1;y++)row[y]=row[y].map((v,j)=>(row[y-1][j]+2*v+row[y+1][j])/4);
        for(let x=0;x<n;x++){const u=x/(n-1),t=th(u),a=Math.abs(t);if(t*s<0||a<1.04)continue;const w=ss(1.06,1.24,a),far=ss(1.1,2.2,a);
          for(let y=0;y<n;y++){const v=y/(n-1),h=Math.sin((.5-v)*PI)*rad(u,v)+OY,nz=Math.sin(u*n*.9+Math.sin(v*11)*2.5)*.5+Math.sin(u*n*.37+v*9)*.5;
            const st=strand(u,v),ln=lineOf(a),e=.05+.07*ss(1.8,2.3,a),H=hairy?long?1:ss(ln-e,ln+e,h+(st-.5)*.2):0,o=(y*n+x)*4,sh=(.45+.95*st)*(.9+.16*ss(-.4,.8,h))+.22*st*Math.exp(-(((h-.62-nz*.04)/.13)**2)); /* flocs, i una franja de brillantor */
            for(let j=0;j<3;j++){const sk=row[y][j]*(1-far)+skin[j]*far,f=sk*(1-H)+Math.min(255,hair[j]*sh+4+30*st*st)*H;D[o+j]=S[o+j]*(1-w)+f*w}}}}
      g.putImageData(I,0,0);
      /* relleu dels cabells: gris pla a la pell, flocs on hi ha cabell (als costats, els pintats; al davant, els de la foto) */
      const q=document.createElement('canvas');q.width=q.height=n;const z=q.getContext('2d'),J=z.createImageData(n,n);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const o=(y*n+x)*4,u=x/(n-1),v=y/(n-1),h=Math.sin((.5-v)*PI)*rad(u,v)+OY,m=hairy?(1-ss(45,95,Math.hypot(D[o]-hair[0],D[o+1]-hair[1],D[o+2]-hair[2])))*Math.max(ss(.3,.5,h),ss(1.1,1.3,Math.abs(th(u)))):0;J.data[o]=J.data[o+1]=J.data[o+2]=110+m*(30+110*(strand(u,v)-.5));J.data[o+3]=255}z.putImageData(J,0,0);k.bump=q;return k},
    skin,hair,hairy,half:c(7)/100,long,top:c(9)/100,
    node:(x,y)=>{const t=th(x/(GN-1)),p=(.5-y/(GN-1))*PI,q=Math.cos(p),a=Math.abs(t);let r=G[y*GN+x];if(hairy&&!long&&a>1.1){const h=Math.sin(p)*r+OY;r+=.05*ss(1.1,1.45,a)*ss(-.02,.2,h-lineOf(a))} /* el cabell té gruix */return[Math.sin(t)*q*r,Math.sin(p)*r+OY,Math.cos(t)*q*r]}}}catch(e){return null}}
/* nitidesa de la cara en aquest fotograma (els moguts en tenen poca) */
const sharp=(c,d)=>{const S=96,k=document.createElement('canvas');k.width=k.height=S;const g=k.getContext('2d',{willReadFrequently:true}),r=d.half*1.2;g.drawImage(c,d.mid[0]-r,-d.mid[1]-r,2*r,2*r,0,0,S,S);const D=g.getImageData(0,0,S,S).data,L=i=>D[i*4]+2*D[i*4+1]+D[i*4+2];let t=0;for(let y=1;y<S-1;y++)for(let x=1;x<S-1;x++){const i=y*S+x,v=4*L(i)-L(i-1)-L(i+1)-L(i-S)-L(i+S);t+=v*v}return t};
/* decideix quina vista toca: de front, un costat i l'altre; de cada una se'n queda el fotograma més nítid */
function guide(){const V3=[];let last=null,hold=0,first=0,best=null;const D=180/Math.PI;
  return{views:V3,side:()=>-first,step(c){const d=detect(c);if(!d){hold=0;last=null;return{say:'No et veig la cara',p:0}}
    const y=d.yaw*D,p=d.pitch*D,still=last!==null&&Math.abs(y-last)<3;last=y;const n=V3.length,off=Math.hypot(d.mid[0]-d.w/2,d.mid[1]+d.h/2)/d.w;let say,ok;
    if(!n){say=d.half<d.w*.13?'Acosta\'t una mica':d.half>d.w*.36?'Allunya\'t una mica':off>.2?'Centra la cara':Math.abs(y)>9?'Mira recte al mòbil':d.blink>.45?'Obre els ulls':'Quiet…';ok=say==='Quiet…'}
    else{const s=n===1?Math.sign(y):-first,a=y*s;say=n===1?'Gira el cap cap a un costat':'Ara cap a l\'altre costat';ok=a>20&&a<55;if(a>=55)say='No tant!';else if(ok)say='Quiet…'}
    hold=ok&&still?hold+1:0;if(!hold)best=null;else{const q=sharp(c,d);if(!best||q>best.q)best={c,d,q}}if(hold>=(n?4:7)){hold=0;V3.push({c:best.c,d:best.d});best=null;if(n===1)first=Math.sign(y);return{say:'Molt bé!',got:V3.length,yaw:y}}
    return{say,yaw:y}}}}
window.Scan={load,detect,grab,bake,open,guide,GN};
})();
