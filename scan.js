/* SambaParty · escaneig de la cara al mòbil
   MediaPipe (al mateix mòbil, les fotos no s'envien enlloc) troba 468 punts de la cara en cada vista (de front i dels dos costats).
   Amb ells es desplega la cara com una etiqueta al voltant del cap: una textura i una graella amb el relleu real.
   Tot va junt en un sol text: «data:image/jpeg;base64,…#r=<relleu>»; persona.js (cara 'foto') el torna a muntar. */
(function(){
const V='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0',MODEL='https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
const TM=1.6,CZ=.12,N=384,GN=48; /* mig angle de la textura, centre del cap, mida de la textura i de la graella */
const OVAL=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109];
const HOLES=[[33,246,161,160,159,158,157,173,133,155,154,153,145,144,163,7],[263,466,388,387,386,385,384,398,362,382,381,380,374,373,390,249],[78,191,80,81,82,13,312,311,310,415,308,324,318,402,317,14,87,178,88,95]];
let lm=null,loading=null,TRI=null;
const load=()=>loading=loading||(async()=>{const m=await import(V+'/vision_bundle.mjs'),f=await m.FilesetResolver.forVisionTasks(V+'/wasm');
  lm=await m.FaceLandmarker.createFromOptions(f,{baseOptions:{modelAssetPath:MODEL,delegate:'CPU'},runningMode:'IMAGE',numFaces:1});
  const E=m.FaceLandmarker.FACE_LANDMARKS_TESSELATION;TRI=[];for(let i=0;i+2<E.length;i+=3)TRI.push([E[i].start,E[i+1].start,E[i+2].start]);
  HOLES.forEach((h,k)=>h.forEach((a,i)=>TRI.push([a,h[(i+1)%h.length],468+k])))})().catch(e=>{loading=null;throw e});
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nrm=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)},ss=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
/* punts en píxels, amb y amunt i z cap a qui mira; i els eixos del cap */
function detect(c){const r=lm.detect(c),L=r.faceLandmarks&&r.faceLandmarks[0];if(!L)return null;const w=c.width,h=c.height,P=L.slice(0,468).map(p=>[p.x*w,-p.y*h,-p.z*w]);
  HOLES.forEach(q=>P.push([0,1,2].map(k=>q.reduce((s,i)=>s+P[i][k],0)/q.length)));
  const X=nrm(sub(P[454],P[234])),u=sub(P[10],P[152]),Y=nrm(u.map((v,i)=>v-X[i]*dot(u,X))),Z=cross(X,Y);
  return{P,X,Y,Z,w,h,yaw:Math.atan2(X[2],Z[2]),pitch:Math.asin(Math.max(-1,Math.min(1,Y[2]))),half:Math.hypot(...sub(P[454],P[234]))/2,mid:P[10].map((v,i)=>(v+P[152][i])/2)}}
const grab=(src,w,h)=>{const k=Math.min(1,900/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);c.getContext('2d',{willReadFrequently:true}).drawImage(src,0,0,c.width,c.height);return c};
/* vistes: [{c:llenç, d:detect(c)}], la primera de front */
function bake(views){
  const F=views[0].d,mid=F.P[234].map((v,i)=>(v+F.P[454][i])/2),Q=F.P.map(p=>{const v=sub(p,mid);return[dot(v,F.X)/F.half,dot(v,F.Y)/F.half,dot(v,F.Z)/F.half+CZ]});
  const ye=(Q[33][1]+Q[133][1]+Q[263][1]+Q[362][1])/4,ky=1.1/(ye-Q[152][1]);
  const R=Q.map(q=>Math.hypot(q[0],q[2])),TH=Q.map(q=>Math.atan2(q[0],q[2])),U=TH.map(t=>.5+t/(2*TM)),W=Q.map(q=>.5-(.15+(q[1]-ye)*ky)/2);
  /* tots els triangles mirant enfora */
  const T=TRI.map(([a,b,c])=>{const n=cross(sub(Q[b],Q[a]),sub(Q[c],Q[a]));return n[0]*Q[a][0]+n[2]*Q[a][2]+n[1]*Q[a][1]*.3<0?[a,c,b]:[a,b,c]});
  /* vora difuminada: 0 al contorn, 1 a partir del tercer anell */
  const A=new Float32Array(Q.length).fill(1);{let ring=new Set(OVAL);const seen=new Set(ring);for(const al of[0,.45,.85]){ring.forEach(i=>A[i]=al);const nx=new Set();for(const t of T)if(t.some(i=>ring.has(i)))t.forEach(i=>{if(!seen.has(i)){seen.add(i);nx.add(i)}});ring=nx}}
  const VS=views.map(({c,d},k)=>{const nz=new Float32Array(Q.length),ln=Q.map(()=>[0,0,0]);for(const[a,b,e]of T){const n=cross(sub(d.P[b],d.P[a]),sub(d.P[e],d.P[a]));for(const i of[a,b,e])for(let j=0;j<3;j++)ln[i][j]+=n[j]}ln.forEach((n,i)=>nz[i]=n[2]/(Math.hypot(...n)||1));
    return{d:d.P,nz,im:c.getContext('2d').getImageData(0,0,c.width,c.height),side:k?Math.sign(F.yaw-d.yaw):0,col:new Float32Array(N*N*3),q:new Float32Array(N*N)}});
  /* el costat que mira la càmera en cada vista: el que hi surt més gros */
  VS.forEach((v,k)=>{if(k){const n=v.d[1],l=Math.hypot(n[0]-v.d[234][0],n[1]-v.d[234][1]),r=Math.hypot(n[0]-v.d[454][0],n[1]-v.d[454][1]);v.side=r>l?1:-1}});
  const raster=(S,fn)=>{for(const t of T){const[a,b,c]=t,x0=U[a]*S,y0=W[a]*S,x1=U[b]*S,y1=W[b]*S,x2=U[c]*S,y2=W[c]*S,D=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0);if(Math.abs(D)<1e-6)continue;
    for(let y=Math.max(0,Math.floor(Math.min(y0,y1,y2)));y<=Math.min(S-1,Math.max(y0,y1,y2));y++)for(let x=Math.max(0,Math.floor(Math.min(x0,x1,x2)));x<=Math.min(S-1,Math.max(x0,x1,x2));x++){const px=x+.5-x0,py=y+.5-y0,v=(px*(y2-y0)-(x2-x0)*py)/D,w=((x1-x0)*py-px*(y1-y0))/D,u=1-v-w;if(u>=-.01&&v>=-.01&&w>=-.01)fn(y*S+x,a,b,c,u,v,w)}}};
  const th=x=>((x+.5)/N-.5)*2*TM,al=new Float32Array(N*N),dep=new Float32Array(N*N);
  raster(N,(i,a,b,c,u,v,w)=>{const r=R[a]*u+R[b]*v+R[c]*w;if(r<dep[i])return;dep[i]=r;al[i]=A[a]*u+A[b]*v+A[c]*w;
    for(const s of VS){const X=s.d[a][0]*u+s.d[b][0]*v+s.d[c][0]*w,Y=-(s.d[a][1]*u+s.d[b][1]*v+s.d[c][1]*w),I=s.im,x=Math.max(0,Math.min(I.width-1.01,X)),y=Math.max(0,Math.min(I.height-1.01,Y)),xi=x|0,yi=y|0,fx=x-xi,fy=y-yi,o=(yi*I.width+xi)*4,p=o+I.width*4;
      for(let k=0;k<3;k++)s.col[i*3+k]=(I.data[o+k]*(1-fx)+I.data[o+4+k]*fx)*(1-fy)+(I.data[p+k]*(1-fx)+I.data[p+4+k]*fx)*fy;s.q[i]=Math.max(0,s.nz[a]*u+s.nz[b]*v+s.nz[c]*w)}});
  /* on cap vista no ho veu de cara, la textura sortiria estirada: hi deixem pell */
  for(let i=0;i<N*N;i++)if(al[i])al[i]*=ss(.12,.38,Math.max(...VS.map(s=>s.q[i])))*(1-ss(1.12,1.4,Math.abs(th(i%N))));
  /* mateixa llum a totes les vistes, comparant on se solapen */
  VS.forEach((s,k)=>{s.g=[1,1,1];if(!k)return;const m=[0,0,0],f=[0,0,0];for(let y=N*.35|0;y<N*.8;y++)for(let x=0;x<N;x++){const t=th(x)*s.side,i=y*N+x;if(t<.55||t>1.05||al[i]<.5||s.q[i]<.3||VS[0].q[i]<.25)continue;for(let j=0;j<3;j++){m[j]+=s.col[i*3+j];f[j]+=VS[0].col[i*3+j]}}s.g=m.map((v,j)=>v?Math.max(.6,Math.min(1.7,f[j]/v)):1)});
  const out=new Float32Array(N*N*3);for(let i=0;i<N*N;i++){if(!dep[i])continue;const t=th(i%N);let sw=0;const acc=[0,0,0];VS.forEach((s,k)=>{const has=VS.some((o,j)=>j&&o.side===Math.sign(t)),b=ss(.72,1.08,Math.abs(t));const w=(k?(s.side===Math.sign(t)?b:0):has?1-b:1)*(s.q[i]+.02);sw+=w;for(let j=0;j<3;j++)acc[j]+=w*s.col[i*3+j]*s.g[j]});for(let j=0;j<3;j++)out[i*3+j]=acc[j]/(sw||1)}
  const patch=(t0,t1,y0,y1)=>{const L=[];for(let y=(.5-y1/2)*N|0;y<(.5-y0/2)*N;y++)for(let x=(.5+t0/(2*TM))*N|0;x<(.5+t1/(2*TM))*N;x++){const i=y*N+x;if(al[i]>.6)L.push([out[i*3],out[i*3+1],out[i*3+2]])}L.sort((a,b)=>a[0]+a[1]+a[2]-b[0]-b[1]-b[2]);const m=L.slice(L.length*.3|0,Math.max(1,L.length*.8|0));return m.length?m.reduce((a,c)=>a.map((v,j)=>v+c[j]/m.length),[0,0,0]):[200,150,125]};
  const cl=patch(-.75,-.4,-.4,-.1),cr=patch(.4,.75,-.4,-.1),sk=cl.map((v,j)=>(v+cr[j])/2);
  /* color del cabell: just per sobre del front */
  const hp=[],I=VS[0].im;for(let i=-4;i<=4;i++)for(let j=0;j<6;j++){const s=F.half*(.22+j*.045),e=F.half*i*.06,x=Math.round(F.P[10][0]+F.Y[0]*s+F.X[0]*e),y=Math.round(-(F.P[10][1]+F.Y[1]*s+F.X[1]*e));if(x>=0&&y>=0&&x<I.width&&y<I.height){const o=(y*I.width+x)*4;hp.push([I.data[o],I.data[o+1],I.data[o+2]])}}
  hp.sort((a,b)=>a[0]+a[1]+a[2]-b[0]-b[1]-b[2]);const hr=hp.length>9?hp[hp.length*.35|0]:sk;
  const cv=document.createElement('canvas');cv.width=cv.height=N;const g=cv.getContext('2d'),D=g.createImageData(N,N);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,u=x/(N-1),a=y<N*.04||y>N*.985?0:al[i];for(let j=0;j<3;j++){const e=Math.min(1,Math.min(u,1-u)/.22),bg=y<N*.04?hr[j]:y>N*.985?sk[j]:sk[j]+((u<.5?cl[j]:cr[j])-sk[j])*e*(1-ss(.25,0,Math.abs(u-.5)));D.data[i*4+j]=bg+(out[i*3+j]-bg)*a}D.data[i*4+3]=255}
  g.putImageData(D,0,0);
  /* relleu: radi real a cada cel·la; on no hi ha cara s'estén el del costat */
  let G=new Float32Array(GN*GN);raster(GN,(i,a,b,c,u,v,w)=>{G[i]=Math.max(G[i],R[a]*u+R[b]*v+R[c]*w)});
  for(let n=0;n<GN*2&&G.some(v=>!v);n++){const H=G.slice();for(let y=0;y<GN;y++)for(let x=0;x<GN;x++){const i=y*GN+x;if(G[i])continue;let s=0,k=0;for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Y=y+dy;if(X>=0&&Y>=0&&X<GN&&Y<GN&&G[Y*GN+X]){s+=G[Y*GN+X];k++}}if(k)H[i]=s/k}G=H}
  let b='';for(const v of G)b+=String.fromCharCode(Math.max(0,Math.min(255,Math.round(v*150))));
  return cv.toDataURL('image/jpeg',.86)+'#r='+btoa(b)}
/* decideix quina vista toca: de front, un costat i l'altre */
function guide(){const V3=[];let last=null,hold=0,first=0;const D=180/Math.PI;
  return{views:V3,side:()=>-first,step(c){const d=detect(c);if(!d){hold=0;last=null;return{say:'No et veig la cara',p:0}}
    const y=d.yaw*D,p=d.pitch*D,still=last!==null&&Math.abs(y-last)<3;last=y;const n=V3.length,off=Math.hypot(d.mid[0]-d.w/2,d.mid[1]+d.h/2)/d.w;let say,ok;
    if(!n){say=d.half<d.w*.13?'Acosta\'t una mica':d.half>d.w*.36?'Allunya\'t una mica':off>.2?'Centra la cara':Math.abs(y)>9?'Mira recte al mòbil':'Quiet…';ok=say==='Quiet…'}
    else{const s=n===1?Math.sign(y):-first,a=y*s;say=n===1?'Gira el cap cap a un costat':'Ara cap a l\'altre costat';ok=a>26&&a<58;if(a>=58)say='No tant!';else if(ok)say='Quiet…'}
    hold=ok&&still?hold+1:0;if(hold>=4){hold=0;V3.push({c,d});if(n===1)first=Math.sign(y);return{say:'Molt bé!',got:V3.length,yaw:y}}
    return{say,yaw:y}}}}
window.Scan={load,detect,grab,bake,guide,TM,GN};
})();
