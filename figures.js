/* SambaParty · modelador de personatges
   Cossos de superfícies contínues (no càpsules enganxades), amb el color pintat als vèrtexs i una malla per
   articulació: cos, braços i cames. Ho fan servir els vilatans, el príncep, la princesa i el cos dels Miis. */
(function(){
const T=()=>window.THREE;
/* llum de vora càlida (com Whisker Bay): els personatges i les coses es retallen del fons. Una sola vegada, per a tots els materials amb llum */
{const C=T()&&T().ShaderChunk;if(C&&!C.lights_fragment_end.includes('rimF'))C.lights_fragment_end+=`
#ifndef FLAT_SHADED
{float rimF=pow(1.-saturate(dot(normal,geometryViewDir)),3.),rimL=1.;
#if NUM_DIR_LIGHTS>0
rimL=smoothstep(-.45,.6,dot(normal,directionalLights[0].direction));
#endif
rimF*=1.-smoothstep(.45,.9,dot(normal,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz)));
reflectedLight.directDiffuse+=vec3(1.,.9,.74)*rimF*rimL*.4;}
#endif
`}
const TAU=Math.PI*2;
let MAT=null;
const mat=()=>MAT||(MAT=new (T().MeshStandardMaterial)({vertexColors:true,roughness:.72}));
const cr=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);

/* tanca una pila d'anells: V = punts per anell; els extrems es tapen amb un punt al mig */
function skinRings(rows,seg){
  const THREE=T(),p=[],ix=[],n=rows.length;
  rows.forEach(r=>r.forEach(v=>p.push(v[0],v[1],v[2])));
  for(let i=0;i<n-1;i++)for(let j=0;j<seg;j++){const a=i*seg+j,b=(i+1)*seg+j,c=i*seg+(j+1)%seg,d=(i+1)*seg+(j+1)%seg;ix.push(a,b,c,c,b,d)}
  for(const [r,up] of[[0,0],[n-1,1]]){const k=p.length/3,m=[0,0,0];rows[r].forEach(v=>v.forEach((x,q)=>m[q]+=x/seg));p.push(...m);for(let j=0;j<seg;j++){const a=r*seg+j,b=r*seg+(j+1)%seg;up?ix.push(a,k,b):ix.push(a,b,k)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return g}
/* cos vertical: anells [y, radi x, radi z, desplaçament z], de baix a dalt; mod(angle,k) fa plecs */
function loft0(R,o){o=o||{};const seg=o.seg||20,sub=o.sub||4,rows=[];
  for(let i=0;i<R.length-1;i++)for(let s=0;s<(i===R.length-2?sub+1:sub);s++){const t=s/sub,at=q=>cr((R[i-1]||R[i])[q]||0,R[i][q]||0,R[i+1][q]||0,(R[i+2]||R[i+1])[q]||0,t),y=R[i][0]+(R[i+1][0]-R[i][0])*t,rx=Math.max(.001,at(1)),rz=Math.max(.001,at(2)),z=at(3),k=(i+t)/(R.length-1),row=[];
    for(let j=0;j<seg;j++){const a=j/seg*TAU,m=o.mod?o.mod(a,k):1;row.push([Math.cos(a)*rx*m,y,Math.sin(a)*rz*m+z])}rows.push(row)}
  return skinRings(rows,seg)}
/* extremitat o floc de cabell: punts [x,y,z,radi] seguint una corba; flat aplana la secció */
function tube0(P,o){o=o||{};const THREE=T(),seg=o.seg||10,sub=o.sub||4,rows=[],pts=[];
  for(let i=0;i<P.length-1;i++)for(let s=0;s<(i===P.length-2?sub+1:sub);s++){const t=s/sub;pts.push([0,1,2,3].map(q=>cr((P[i-1]||P[i])[q],P[i][q],P[i+1][q],(P[i+2]||P[i+1])[q],t)))}
  const ref=new THREE.Vector3(0,0,1),t=new THREE.Vector3(),u=new THREE.Vector3(),v=new THREE.Vector3();
  pts.forEach((q,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];t.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();u.crossVectors(t,ref);if(u.lengthSq()<.02)u.crossVectors(t,new THREE.Vector3(1,0,0));u.normalize();v.crossVectors(u,t);
    const r=Math.max(.001,q[3]),f=o.flat||1,row=[];for(let j=0;j<seg;j++){const c=Math.cos(j/seg*TAU)*r,s=Math.sin(j/seg*TAU)*r*f;row.push([q[0]+u.x*c+v.x*s,q[1]+u.y*c+v.y*s,q[2]+u.z*c+v.z*s])}rows.push(row)});
  return skinRings(rows,seg)}
/* TAPE: el mateix personatge es munta molts cops (tauler, prova, partida i podi de cada joc) i sempre surt igual. La primera vegada es graven les peces ja fetes,
   en ordre, i després es repeteixen sense tornar-les a calcular. Fig.tape(clau,f) crida f gravant o repetint (un: potser només es fa un cop, com les miniatures; es grava a partir del segon); el que es fa fora de tape, com sempre */
let TP=null;const TAPES=new Map(),SEEN=new Set(),TMAX=12;
const gin=g=>{const a=g.attributes;return{p:a.position.array,n:a.normal&&a.normal.array,c:a.color&&a.color.array,u:a.uv&&a.uv.array,i:g.index&&g.index.array}};
const gout=(r,own)=>{const THREE=T(),g=new THREE.BufferGeometry(),at=(k,a,n)=>a&&g.setAttribute(k,new THREE.BufferAttribute(own?a.slice():a,n));at('position',r.p,3);at('normal',r.n,3);at('color',r.c,3);at('uv',r.u,2);if(r.i)g.setIndex(new THREE.BufferAttribute(r.i,1));return g};
/* les formes soltes es copien: qui les demana les pot deformar */
const taped=f=>(...a)=>{if(!TP)return f(...a);if(TP.play){const r=TP.g[TP.j++];if(!r)throw new Error('tape');return gout(r,1)}const g=f(...a),r=gin(g);for(const k in r)if(r[k]&&k!=='i')r[k]=r[k].slice();TP.g.push(r);return g};
function tape(key,f,un){if(TP)return f();let t=TAPES.get(key);if(un&&!t&&!SEEN.has(key)){if(SEEN.size>200)SEEN.clear();SEEN.add(key);return f()}
  const play=!!t;if(!t)t={g:[],m:[]};TP={g:t.g,m:t.m,play,j:0,k:0};let ok=false;
  try{const r=f();ok=!play||TP.j===t.g.length&&TP.k===t.m.length;if(ok)return r}catch(e){if(!play)throw e}finally{TP=null;TAPES.delete(key);if(ok){TAPES.set(key,t);if(TAPES.size>TMAX)TAPES.delete(TAPES.keys().next().value)}}
  return f()} /* si la gravació no quadra, es munta de nou com sempre */
const loft=taped(loft0),tube=taped(tube0);
const ball=taped((a,b)=>new (T().SphereGeometry)(1,a||16,b||12));
const ring=taped((r,t,a)=>new (T().TorusGeometry)(r,t,8,a||28));

/* una articulació: ajunta peces de colors en una sola malla */
const COLS=new Map(),colOf=s=>{let c=COLS.get(s);if(!c){if(COLS.size>20000)COLS.clear();COLS.set(s,c=new (T().Color)(s))}return c}; /* llegir un color escrit és lent: cada un, una sola vegada */
const CK=new Map(); /* o.ck: colors de cada vèrtex ja calculats, per a peces que es repeteixen moltes vegades (fulles d'arbre) */
function Part(){const THREE=T(),P=[],N=[],C=[],I=[],m=new THREE.Matrix4(),q=new THREE.Quaternion(),V=(a,d)=>a===undefined?d.clone():typeof a==='number'?new THREE.Vector3(a,a,a):new THREE.Vector3(...a);
  const nm=new THREE.Matrix3(),fr=Math.fround;
  const api={add(geo,col,pos,o){if(TP&&TP.play)return api;o=o||{};q.setFromEuler(new THREE.Euler(...(o.r||[0,0,0])));m.compose(V(pos,new THREE.Vector3()),q,V(o.s,new THREE.Vector3(1,1,1)));nm.getNormalMatrix(m);
      /* directament sobre les llistes de números: es fa milers de vegades en carregar l'illa */
      const p=geo.attributes.position.array,w=geo.attributes.normal.array,e=m.elements,h=nm.elements,b=P.length/3,n=geo.attributes.position.count,fn=typeof col==='function',c0=fn?null:colOf(col);let K=o.ck&&CK.get(o.ck);if(o.ck&&!K){K=[];for(let i=0;i<n*3;i+=3)K.push(colOf(col(p[i],p[i+1],p[i+2])));CK.set(o.ck,K)}
      for(let i=0;i<n*3;i+=3){const x=p[i],y=p[i+1],z=p[i+2],u=w[i],v=w[i+1],t=w[i+2];
        P.push(e[0]*x+e[4]*y+e[8]*z+e[12],e[1]*x+e[5]*y+e[9]*z+e[13],e[2]*x+e[6]*y+e[10]*z+e[14]);
        const a=h[0]*u+h[3]*v+h[6]*t,d=h[1]*u+h[4]*v+h[7]*t,f=h[2]*u+h[5]*v+h[8]*t,l=1/(Math.sqrt(a*a+d*d+f*f)||1),ny=fr(d*l);N.push(a*l,ny,f*l);
        const c=K?K[i/3]:fn?colOf(col(x,y,z)):c0,k=o.flat?1:.84+.16*Math.min(1,ny*.6+.75);C.push(c.r*k,c.g*k,c.b*k)}
      if(geo.index){const I0=geo.index.array;for(let i=0;i<I0.length;i++)I.push(I0[i]+b)}else for(let i=0;i<n;i++)I.push(b+i);return api},
    mesh(){let g;if(TP&&TP.play){const r=TP.m[TP.k++];if(!r)throw new Error('tape');g=gout(r)}else{g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);if(TP)TP.m.push(gin(g))}const o=new THREE.Mesh(g,mat());o.castShadow=true;o.receiveShadow=true;return o}};
  return api}
const tone=(c,k)=>'#'+new (T().Color)(c).lerp(new (T().Color)(k>0?0xffffff:0x1a1020),Math.abs(k)).getHexString();

/* ---------- cap ---------- */
const HY=3.98,HX=.8,HR=.84,HZ=.76;
const onFace=(x,y,d)=>[x,HY+y,HZ*Math.sqrt(Math.max(0,1-(x/HX)**2-(y/HR)**2))+(d||0)];
function head(P,o){const THREE=T(),sk=o.skin,f=o.fem,g=ball(26,20),p=g.attributes.position;
  /* galtes plenes i barbeta més estreta */
  for(let i=0;i<p.count;i++){const y=p.getY(i),k=y<0?1-.2*y*y:1;p.setXYZ(i,p.getX(i)*k*HX,y*HR,p.getZ(i)*(y<0?1-.08*y*y:1)*HZ)}g.computeVertexNormals();
  P.add(g,sk,[0,HY,0]);
  P.add(loft([[2.9,.24,.22],[3.1,.2,.19],[3.3,.21,.2]],{seg:14}),tone(sk,-.1));
  for(const s of[-1,1]){
    P.add(ball(10,8),sk,[s*HX*.98,HY-.06,-.02],{s:[.11,.19,.15]});P.add(ball(8,6),tone(sk,-.14),[s*HX*1.06,HY-.06,.04],{s:[.05,.11,.08]});
    /* ulls: blanc, iris, pupil·la i dues llums */
    const e=onFace(s*.29,.03,-.035),ry=[0,s*.34,0];
    P.add(ball(14,10),'#ffffff',e,{s:[.15,.172,.07],r:ry,flat:1});
    P.add(ball(12,10),o.eye||'#5a3a22',[e[0]-s*.012,e[1]-.012,e[2]+.04],{s:[.112,.14,.05],r:ry,flat:1});
    P.add(ball(10,8),'#15100e',[e[0]-s*.014,e[1]-.016,e[2]+.07],{s:[.07,.092,.03],r:ry,flat:1});
    P.add(ball(8,6),'#ffffff',[e[0]+.03,e[1]+.055,e[2]+.095],{s:[.032,.038,.02],flat:1});P.add(ball(6,5),'#ffffff',[e[0]-.03,e[1]-.06,e[2]+.09],{s:[.016,.018,.012],flat:1});
    /* parpella i celles (i pestanyes) */
    P.add(tube([[-.17,-.02,0,.012],[-.08,.075,.035,.026],[.06,.085,.035,.026],[.17,-.01,0,f?.02:.012]].map(v=>[v[0]*s,v[1],v[2],v[3]]),{seg:6}),'#2a1a16',[e[0],e[1]+.085,e[2]+.055],{r:ry,flat:1});
    if(f)P.add(tube([[0,0,0,.02],[s*.05,.04,.01,.015],[s*.1,.1,0,.003]],{seg:5}),'#2a1a16',[e[0]+s*.14,e[1]+.075,e[2]+.03],{flat:1});
    const b=onFace(s*.3,.325,.015);P.add(tube([[-.15,-.02,0,.014],[0,.035,.02,f?.026:.04],[.15,-.03,-.02,.01]].map(v=>[v[0]*s,v[1],v[2],v[3]]),{seg:7}),tone(o.brow||o.hair,-.15),b,{r:ry,flat:1});
    P.add(ball(12,8),tone(new (THREE.Color)(sk).lerp(new THREE.Color(0xff5a5a),.34).getHex(),0),onFace(s*.47,-.24,-.045),{s:[.15,.1,.06],r:[0,s*.6,0]})}
  P.add(ball(12,10),tone(sk,-.05),onFace(0,-.12,.03),{s:[.085,.075,.09]});
  /* somriure ample amb les comissures amunt */
  const sm=[[-.25,.07],[-.13,-.015],[0,-.045],[.13,-.015],[.25,.07]].map(([x,y],i)=>{const q=onFace(x,-.36+y,-.004);return[...q,[.012,f?.032:.026,f?.04:.03,f?.032:.026,.012][i]]});
  P.add(tube(sm,{seg:8}),f?'#d2505f':'#8f3f3a',[0,0,0],{flat:1});
  for(const s of[-1,1])P.add(ball(8,6),tone(sk,-.16),onFace(s*.265,-.28,-.012),{s:[.028,.028,.02],flat:1})}

/* casquet de cabell: la línia del front, les temples i el clatell són una corba segons l'angle */
function cap(front,side,back,wave,R){const rows=[],seg=40,n=9;for(let i=n+1;i>=0;i--){const row=[];for(let j=0;j<seg;j++){const a=j/seg*TAU,c=Math.sin(a),m=(c>0?side+(front-side)*c**3:side+(back-side)*(-c)**.8)+(wave?Math.sin(a*wave+1)*.06:0),th=Math.max(.02,m*Math.min(1,i/n)),r=i>n?.985:(R||1.1)+.035*Math.sin(a*7+th*2);row.push([Math.cos(a)*Math.sin(th)*HX*r,HY+Math.cos(th)*HR*r+.01,Math.sin(a)*Math.sin(th)*HZ*r])}rows.push(row)}return skinRings(rows,seg)}
function hair(P,st,col){const d=tone(col,-.16),l=tone(col,.07),shade=(x,y)=>y>HY+.62?l:y<HY-.1?d:col,lock=(pts,c,o)=>P.add(tube(pts,Object.assign({seg:9,flat:.62},o)),c||col);
  if(st==='curt'){P.add(cap(.92,1.35,1.95,9),shade);
    [[-.5,.1],[-.22,.2],[.1,.22],[.42,.12]].forEach(([x,h],i)=>lock([[x*.5,HY+.82,.1,.1],[x*.9,HY+.86+h*.4,.45,.2],[x*1.25+.1,HY+.5,.82,.015]],i%2?l:col))}
  else if(st==='tupe'){P.add(cap(.84,1.32,1.92,5),shade);[[.0,.34,0],[.14,.22,1],[.28,.06,0]].forEach(([y,z,q])=>lock([[-.6,HY+.46+y,.3+z*.5,.06],[-.3,HY+.66+y*.9,.46+z*.5,.19],[.12,HY+.72+y*.8,.46+z*.5,.21],[.52,HY+.52+y*.8,.36+z*.4,.14],[.74,HY+.2+y,.26+z*.3,.015]],q?l:col,{flat:.75}))}
  else if(st==='arrissat'){for(let k=0;k<46;k++){const y=1-k/45*1.45,a=k*2.4,r=Math.sqrt(Math.max(0,1-y*y));if(Math.sin(a)*r>.5&&y<.5)continue;P.add(ball(9,7),k%3?col:l,[Math.cos(a)*r*HX*1.06,HY+y*HR*1.06+.06,Math.sin(a)*r*HZ*1.02],{s:.26+.05*Math.sin(k*5)})}}
  else if(st==='monyo'){P.add(cap(.95,1.45,2,0),shade);P.add(ball(16,12),col,[0,HY+.98,-.3],{s:[.36,.32,.36]});P.add(ring(.22,.06),'#e8485a',[0,HY+.8,-.24],{r:[1.25,0,0]});lock([[-.15,HY+.8,.4,.1],[-.5,HY+.55,.62,.15],[-.74,HY+.1,.5,.02]]);lock([[-.05,HY+.8,.4,.1],[.4,HY+.6,.64,.17],[.74,HY+.1,.5,.02]],l)}
  else if(st==='cua'){P.add(cap(.95,1.4,1.95,0),shade);lock([[0,HY+.45,-.7,.14],[0,HY+.5,-1.1,.26],[.06,HY-.2,-1.22,.28],[0,HY-.95,-1.0,.03]],col,{flat:.9});P.add(ring(.13,.05),'#ffc22e',[0,HY+.47,-.82],{r:[.2,0,0]});lock([[-.2,HY+.82,.4,.08],[.2,HY+.62,.72,.18],[.66,HY+.2,.58,.02]],l)}
  else{ /* llarg i ondulat */
    P.add(cap(.98,1.5,2.1,0,1.12),shade);
    for(const s of[-1,1]){lock([[s*.08,HY+.86,.35,.08],[s*.48,HY+.62,.6,.2],[s*.78,HY+.05,.42,.19],[s*.78,HY-.7,.28,.2],[s*.66,HY-1.35,.36,.15],[s*.74,HY-1.8,.34,.015]],s>0?l:col);
      lock([[s*.55,HY+.3,-.45,.3],[s*.72,HY-.5,-.42,.34],[s*.55,HY-1.25,-.52,.32],[s*.66,HY-1.95,-.46,.2],[s*.5,HY-2.35,-.52,.015]],s>0?col:d,{flat:.8})}
    lock([[0,HY+.4,-.55,.35],[0,HY-.5,-.66,.46],[.08,HY-1.4,-.66,.42],[-.06,HY-2.2,-.6,.26],[.04,HY-2.6,-.64,.015]],d,{flat:.7})}}

/* ---------- extremitats ---------- */
function hand(P,y,col,s){P.add(ball(12,10),col,[s*.02,y,.03],{s:[.15,.19,.13]});P.add(tube([[-s*.06,.06,.06,.05],[-s*.14,-.02,.1,.055],[-s*.15,-.1,.1,.03]],{seg:7}),col,[s*.02,y,.03]);for(let k=0;k<3;k++)P.add(tube([[0,0,0,.055],[0,-.1,.015,.052],[0,-.15,.03,.02]],{seg:6}),col,[s*.02+(k-1)*.075,y-.1,.04])}
/* braç: sleeve 0 (sense màniga) … 1 (fins al canell); puff fa màniga de fanal */
function arm(s,o){const P=Part(),L=1.12,sl=o.sleeve===undefined?1:o.sleeve,r=o.r||.17,bend=y=>.1*Math.sin(-y/L*2.6);
  const pt=(y,q)=>[s*.02,y,bend(y),q];
  if(sl<1)P.add(tube([pt(-L-.02,.08),pt(-L*.8,.105),pt(-L*.45,.12),pt(0,.13)],{seg:12}),o.glove||o.skin);
  if(sl>0){const e=-L*sl;P.add(tube([pt(e,r*.82),pt(e*.96,r*.98),pt(e*.55,r),pt(-.06,r*1.16),pt(.07,r*.8),pt(.13,.02)],{seg:14}),o.top);P.add(ring(r*.86,.04,18),o.trim||tone(o.top,-.2),[s*.02,e+.02,bend(e)],{r:[Math.PI/2,0,0]})}
  if(o.puff)P.add(ball(18,14),o.top,[s*.06,-.1,0],{s:[.34,.3,.32]});
  hand(P,-L-.14,o.glove||o.skin,s);return P}
/* cama des del maluc (y=0) fins a terra (y=-1.5) */
function leg(s,o){const P=Part();
  if(o.bare){P.add(tube([[0,-1.35,0,.1],[0,-1.0,-.02,.14],[0,-.5,.02,.15],[0,0,0,.2]],{seg:12}),o.skin);if(o.bare<1)P.add(tube([[0,-.78,0,.27],[0,-.7,0,.28],[0,-.3,0,.28],[0,.1,0,.27]],{seg:14}),o.bottom)}
  else P.add(tube([[0,-1.36,.01,.19],[0,-1.3,.01,.215],[0,-.75,.03,.21],[0,-.3,.01,.27],[0,.1,0,.28]],{seg:14}),o.bottom);
  if(o.boot){P.add(tube([[0,-1.4,0,.2],[0,-1.15,0,.19],[0,-.8,-.01,.25],[0,-.6,-.01,.27]],{seg:14}),o.shoe);P.add(ring(.26,.055,20),tone(o.shoe,.2),[0,-.6,-.01],{r:[Math.PI/2,0,0]})}
  else if(!o.bare)P.add(ring(.195,.035,18),tone(o.bottom,-.18),[0,-1.32,.01],{r:[Math.PI/2,0,0]});
  /* sabata amb sola */
  P.add(ball(16,12),o.shoe,[0,-1.36,.12],{s:[.215,.15,.36]});P.add(loft([[-1.5,.2,.35,.12],[-1.48,.225,.375,.12],[-1.42,.225,.375,.12],[-1.4,.2,.35,.12]],{seg:18,sub:2}),o.sole||'#f2ead8');
  if(o.laces)for(let k=0;k<3;k++)P.add(tube([[-.09,0,0,.018],[0,.02,.01,.02],[.09,0,0,.018]],{seg:5,sub:2}),'#ffffff',[0,-1.235-k*.035,.18+k*.075]);
  return P}

/* ---------- persona sencera ---------- */
function person(o){const THREE=T(),g=new THREE.Group(),B=Part(),f=o.fem,w=f?.86:1;
  const band=o.stripes&&((x,y)=>Math.floor(y*5.2)%2?o.stripes:o.top);
  B.add(loft([[1.36,.44*w,.34],[1.46,.53*w,.41],[1.72,.55*w,.43],[2.08,(f?.42:.52)*w,.38],[2.5,.55*w,.42],[2.82,.56*w,.38],[2.98,.4*w,.3],[3.08,.2,.19]],{seg:24,sub:5}),band||o.top);
  if(o.dress){const n=o.pleats||9,h=o.long?.14:.72;B.add(loft([[h,o.long?1.16:.9,o.long?1.1:.84],[h+.05,o.long?1.2:.94,o.long?1.14:.88],[(h+1.6)/2,.8,.74],[1.7,.54*w,.46],[2.1,.43*w,.38]],{seg:54,sub:5,mod:(a,k)=>1+.06*(1-k)*Math.sin(a*n)}),o.bottom);B.add(loft([[h-.03,o.long?1.17:.92,o.long?1.11:.86],[h+.04,o.long?1.235:.97,o.long?1.175:.91],[h+.13,o.long?1.19:.93,o.long?1.13:.87]],{seg:54,sub:3,mod:a=>1+.06*Math.sin(a*n)}),o.trim||tone(o.bottom,.35))}
  else B.add(loft([[1.28,.4*w,.34],[1.4,.54*w,.42],[1.62,.56*w,.44],[1.72,.54*w,.42]],{seg:22}),o.bottom);
  /* cinturó, coll i botons */
  if(o.belt){B.add(loft([[1.68,.55*w,.42],[1.7,.59*w,.46],[1.82,.57*w,.45],[1.84,.52*w,.4]],{seg:24,sub:2}),o.belt);B.add(new THREE.BoxGeometry(.2,.17,.06),'#f2c14e',[0,1.76,.455])}
  B.add(ring(.24,.065,22),o.collar||tone(o.top,.3),[0,3.0,.02],{r:[Math.PI/2+.12,0,0]});
  if(o.buttons)for(let k=0;k<4;k++)B.add(ball(8,6),o.buttons,[0,2.78-k*.24,[.385,.42,.42,.405][k]],{s:[.045,.045,.03]});
  if(o.apron){B.add(tube([[0,.95,.62,.4],[0,1.4,.47,.42],[0,1.8,.4,.4],[0,2.1,.36,.32],[0,2.6,.39,.26]],{seg:16,flat:.16}),o.apron);B.add(tube([[-.16,1.2,.63,.02],[0,1.17,.66,.03],[.16,1.2,.63,.02]],{seg:6}),tone(o.apron,-.25))}
  if(o.straps)for(const s of[-1,1])B.add(tube([[s*.2,1.75,.46,.05],[s*.24,2.4,.43,.055],[s*.25,2.85,.3,.055],[s*.24,2.98,0,.055],[s*.2,2.5,-.42,.055],[s*.12,1.75,-.44,.05]],{seg:7,flat:.5}),o.straps);
  if(o.scarf){B.add(ring(.28,.1,22),o.scarf,[0,3.02,.02],{r:[Math.PI/2+.2,0,0]});B.add(tube([[0,3.0,.3,.1],[.05,2.8,.44,.12],[.1,2.6,.47,.01]],{seg:8,flat:.5}),o.scarf)}
  head(B,o);if(o.style)hair(B,o.style,o.hair);
  if(o.hat){B.add(loft([[HY+.4,1.3,1.24],[HY+.43,1.34,1.28],[HY+.5,1.1,1.05],[HY+.52,.84,.8],[HY+.85,.78,.74],[HY+1.05,.6,.57],[HY+1.1,.2,.2]],{seg:30,mod:(a,k)=>k<.35?1+.02*Math.sin(a*3):1}),o.hat);B.add(ring(.83,.07,30),o.hatband||'#e8485a',[0,HY+.6,0],{r:[Math.PI/2,0,0],s:[1,.95,1.2]})}
  if(o.extra)o.extra(B);
  g.add(B.mesh());
  const sx=.6*w,hang=(P,x,y,z)=>{const q=new THREE.Group();q.position.set(x,y,z||0);q.add(P.mesh());g.add(q);return q};
  const arms=[-1,1].map(s=>{const a=hang(arm(s,o),s*sx,2.82);a.rotation.z=s*.17;return a});
  const legs=[-1,1].map(s=>hang(leg(s,o),s*.27*w,1.5));
  return{g,arms,legs}}

/* ---------- vilatans: 12 combinacions de roba, pell i cabell ---------- */
function villager(rnd){const pick=a=>a[Math.floor(rnd()*a.length)],f=rnd()<.5;
  const o={fem:f,skin:pick(['#f6c9a4','#e9ae82','#c98a5e','#8d5a3c','#f2bb92']),hair:pick(['#2a1d16','#5a3520','#8a4a24','#d9a441','#3a2a3a','#b8b2aa']),eye:pick(['#5a3a22','#3f6b4a','#3a6390','#4a2c1c']),
    top:pick(['#e8504e','#f3b13a','#2fa79b','#4f7fd0','#f08aa8','#fff3df','#7dae48']),bottom:pick(['#35507a','#6a4a34','#4d6b52','#7a3f5a','#c9a877']),shoe:pick(['#6b4028','#8a3a34','#33404a']),sleeve:pick([1,.95,.42]),
    style:f?pick(['llarg','monyo','cua','arrissat']):pick(['curt','tupe','arrissat','curt'])};
  const k=Math.floor(rnd()*4);
  if(f){if(k<3){o.dress=1;o.bare=1;o.bottom=k===1?o.bottom:o.top;o.belt=k===1?'#7a4a2c':0}else{o.straps=o.bottom}if(k===0)o.apron='#fff6e4';if(k===2)o.scarf='#ffc22e'}
  else{if(k===0){o.straps='#6b4028';o.buttons='#fff6e0'}if(k===1){o.apron=pick(['#3a7a6a','#8a5a3a']);o.belt=0}else o.belt='#5a3a24';if(k===2)o.stripes='#fffaf0';if(k===3){o.scarf='#e8504e';o.bare=.5;o.sleeve=.42}}
  if(rnd()<.3&&o.style!=='monyo'&&o.style!=='arrissat')o.hat='#ecc877';
  return person(o)}

/* ---------- príncep i princesa ---------- */
const GOLD='#f5bd38';
function crown(P,y,r,gem,big){const n=big?8:7;P.add(loft([[y,r,r],[y+.02,r+.03,r+.03],[y+.16,r+.03,r+.03],[y+.18,r,r]],{seg:30,sub:2}),GOLD);
  for(let k=0;k<n;k++){const a=k/n*TAU+Math.PI/2,x=Math.cos(a)*r,z=Math.sin(a)*r,h=(big?.34:.2)+(k===0?.1:0);P.add(tube([[x,y+.1,z,.1],[x*1.04,y+.1+h*.6,z*1.04,.06],[x*1.08,y+.12+h,z*1.08,.012]],{seg:7}),GOLD);P.add(ball(10,8),k%2?'#fff3d0':gem,[x*1.09,y+.16+h,z*1.09],{s:.055});P.add(ball(8,6),k%2?gem:'#4fb8f0',[x*1.07,y+.09,z*1.07],{s:.05})}}
function royal(kind){const THREE=T(),pr=kind==='princep';
  const o=pr?{skin:'#f3c19a',hair:'#7a4524',eye:'#3f6fa8',style:'tupe',top:'#2f62c8',bottom:'#f5efe2',shoe:'#5a3322',sole:'#3a2418',boot:1,trim:GOLD,collar:GOLD,belt:'#5a3322',buttons:GOLD,glove:'#fffaf0'}
    :{fem:1,skin:'#f8cdac',hair:'#f0b63c',eye:'#3a8a6a',brow:'#b87a28',style:'llarg',top:'#e8558f',bottom:'#f27fb0',trim:'#ffd9e8',collar:GOLD,dress:1,long:1,pleats:13,sleeve:.16,puff:1,glove:'#fffafc',shoe:'#e8558f'};
  o.extra=B=>{
    if(pr){ /* faldó de la túnica, banda, xarreteres i espasa */
      B.add(loft([[1.08,.7,.56],[1.13,.73,.59],[1.5,.6,.48],[1.78,.53,.41]],{seg:36,mod:(a,k)=>1+.035*(1-k)*Math.sin(a*9)}),o.top);B.add(loft([[1.06,.7,.56],[1.1,.755,.61],[1.18,.72,.585]],{seg:36,sub:3,mod:a=>1+.035*Math.sin(a*9)}),GOLD);
      B.add(tube([[-.42,2.88,.24,.09],[-.2,2.55,.44,.1],[.15,2.1,.44,.1],[.46,1.82,.26,.09]],{seg:8,flat:.35}),'#d8383f');B.add(ball(12,8),GOLD,[-.2,2.5,.46],{s:[.13,.13,.05]});B.add(ball(10,8),'#5fc0f0',[-.2,2.5,.5],{s:[.06,.06,.04]});
      for(const s of[-1,1]){B.add(ball(14,10),GOLD,[s*.6,2.96,0],{s:[.24,.09,.23]});for(let k=0;k<7;k++){const a=k/6*Math.PI-Math.PI/2;B.add(tube([[0,0,0,.03],[0,-.12,0,.026],[0,-.15,0,.01]],{seg:5,sub:2}),GOLD,[s*(.6+Math.cos(a)*.21),2.93,Math.sin(a)*.21])}}
      B.add(tube([[.62,1.72,.12,.055],[.78,.95,-.25,.06],[.86,.5,-.45,.02]],{seg:8}),'#4a3428');B.add(tube([[.6,1.8,.16,.045],[.56,2.02,.26,.05]],{seg:8,sub:2}),GOLD);B.add(tube([[-.14,0,0,.035],[.14,0,0,.035]],{seg:6,sub:2}),GOLD,[.61,1.79,.16]);B.add(ball(8,6),'#d8383f',[.555,2.07,.28],{s:.06});
      crown(B,HY+.72,.5,'#e0384a',true)}
    else{ /* sobrefaldilla, cinta amb llaç, collaret i arracades */
      B.add(loft([[.95,1.0,.95],[1.0,1.02,.97],[1.45,.74,.68],[1.85,.5,.44],[2.08,.4,.37]],{seg:54,mod:(a,k)=>(1+.06*(1-k)*Math.sin(a*13+1.5))*(1-.05*(1-k)*Math.max(0,Math.sin(a)))}),'#ffb3d2');
      for(let k=0;k<26;k++){const a=k/26*TAU;B.add(ball(8,6),k%2?GOLD:'#ffffff',[Math.cos(a)*1.02,.96+.03*Math.sin(k*3),Math.sin(a)*.97],{s:.055})}
      B.add(loft([[1.98,.39,.36],[2.0,.42,.395],[2.12,.42,.395],[2.14,.39,.36]],{seg:24,sub:2}),GOLD);
      for(const s of[-1,1]){B.add(ball(12,8),GOLD,[s*.16,2.07,-.46],{s:[.19,.13,.07],r:[0,0,s*.35]});B.add(tube([[s*.05,2.05,-.45,.06],[s*.18,1.6,-.64,.08],[s*.24,1.1,-.88,.02]],{seg:7,flat:.4}),GOLD);B.add(ball(8,6),'#ffffff',[s*.85,HY-.3,.05],{s:.06});B.add(tube([[s*.08,2.72,.4,.03],[s*.27,2.86,.32,.05],[s*.4,2.95,.12,.05]],{seg:7}),'#ffd9e8')}
      for(let k=0;k<9;k++){const a=(k/8-.5)*2.4+Math.PI/2;B.add(ball(8,6),k===4?'#e0384a':'#ffffff',[Math.cos(a)*.3,2.98-Math.sin(a)*.1,Math.sin(a)*.3+.03],{s:k===4?.07:.045})}
      B.add(ball(10,8),'#e0384a',[0,2.6,.4],{s:[.08,.1,.05]});
      crown(B,HY+.76,.42,'#e0589a',false)}};
  const R=person(o);
  if(pr){ /* capa amb plecs, penjada de les espatlles */
    const p=[],ix=[],n=18,m=12;for(let i=0;i<=m;i++)for(let j=0;j<=n;j++){const v=i/m,u=j/n*2-1,wd=.56+.62*v;p.push(u*wd,2.98-2.5*v,-.3-.5*v+.28*u*u*(1-v*.6)-.075*v*Math.cos(u*13))}
    for(let i=0;i<m;i++)for(let j=0;j<n;j++){const a=i*(n+1)+j,b=a+n+1;ix.push(a,a+1,b,b,a+1,b+1)}
    const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(p,3));q.setIndex(ix);q.computeVertexNormals();const c=new THREE.Mesh(q,new THREE.MeshStandardMaterial({color:0xc22a36,side:THREE.DoubleSide,roughness:.8}));c.castShadow=true;R.g.add(c);R.cape=c}
  return R}

/* ---------- cos dels Miis: dessuadora del color del jugador, texans i vambes ----------
   unitats del Mii (1 ≈ 5,4 del tauler); k = alçada relativa. Torna el cos i les articulacions */
function miiBody(k,color,skin,pants,shoe){const THREE=T(),g=new THREE.Group(),B=Part(),legL=.5*k,hip=legL+.02,tor=.5*k,sh=hip+tor,dk=tone(color,-.2),lt=tone(color,.35),u=.36;
  /* tors amb espatlles, cintura i goma a baix */
  B.add(loft([[hip-.05,.2,.17],[hip,.245,.2],[hip+tor*.2,.265,.215],[hip+tor*.55,.275,.215],[hip+tor*.84,.275,.195],[hip+tor*.97,.2,.155],[hip+tor*1.04,.11,.105]],{seg:26,sub:5}),color);
  B.add(loft([[hip-.07,.2,.165],[hip-.055,.25,.205],[hip+.015,.258,.21],[hip+.03,.24,.195]],{seg:26,sub:3}),dk);
  B.add(loft([[hip-.14,.15,.13],[hip-.08,.225,.185],[hip,.22,.18]],{seg:22}),pants);
  /* butxaca de cangur, caputxa i cordons */
  B.add(tube([[0,hip+.05,.195,.15],[0,hip+tor*.2,.212,.15],[0,hip+tor*.36,.208,.1]],{seg:14,flat:.16}),dk);
  B.add(tube([[-.16,sh+.0,.07,.05],[-.17,sh+.04,-.06,.075],[0,sh+.0,-.17,.1],[.17,sh+.04,-.06,.075],[.16,sh+.0,.07,.05]],{seg:12}),dk);
  for(const s of[-1,1]){B.add(tube([[s*.055,sh-.005,.14,.012],[s*.065,sh-.1,.2,.012],[s*.06,sh-.19,.215,.014]],{seg:6}),'#ffffff');B.add(ball(8,6),lt,[s*.06,sh-.2,.216],{s:.02})}
  B.add(loft([[sh-.04,.085,.085],[sh+.1,.078,.078],[sh+.2,.085,.08]],{seg:14}),skin);
  g.add(B.mesh());
  const hang=(P,x,y,s)=>{const q=new THREE.Group();q.position.set(x,y,0);const m=P.mesh();m.scale.set(s,s,s);q.add(m);g.add(q);return q};
  const arms=[-1,1].map(s=>{const a=hang(arm(s,{skin,top:color,trim:dk,r:.2}),s*.255,sh-.085,u);a.children[0].scale.y=u*(.75+.25*k)*1.06;return a});
  const legs=[-1,1].map(s=>{const l=hang(leg(s,{skin,bottom:pants,shoe,laces:1,sole:'#ffffff'}),s*.112,hip,u);l.children[0].scale.y=hip/1.5;return l});
  return{g,arms,legs,hip,tor,sh}}
/* ---------- ogre ----------
   Les articulacions (cos, cap, barra, celles, espatlles, colzes, cames, garrot) són les que mouen les escenes de board3d.js */
let GMAT=null;const gmat=()=>GMAT||(GMAT=new (T().MeshStandardMaterial)({vertexColors:true,roughness:.34,metalness:.45}));
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const mix=(a,b,t)=>new (T().Color)(a).lerp(new (T().Color)(b),t);
/* pedra o biga amb cantells bisellats */
function block(w,h,d,b){const THREE=T(),s=new THREE.Shape();b=b||.2;const x=w/2-b,y=h/2-b;s.moveTo(-x,-y);s.lineTo(x,-y);s.lineTo(x,y);s.lineTo(-x,y);s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth:d-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:1});g.translate(0,0,-(d/2-b));return g}
const bone=(P,pos,par,mt)=>{const g=new (T().Group)(),m=P.mesh();if(mt)m.material=mt;g.position.set(...pos);g.add(m);if(par)par.add(g);return g};
const ogre=()=>tape('ogre',ogre0);
function ogre0(){const THREE=T(),g=new THREE.Group(),body=new THREE.Group();g.add(body);
  const SK='#86b84a',LT='#c3d67c',DK='#5f8f38',FUR='#6b4128',FU2='#8a5a34',LE='#5a3722',NAIL='#e9dcb4',HA='#8a3b22';
  const SP=[[-4.6,16.5,3.4,1],[4.9,14.2,3.2,1.3],[-5.6,12.6,2,1.1],[3.6,18.4,-2.6,1.4],[-3.2,16,-4.8,1.7],[1.8,13,-5.6,1.5],[5.6,17,.5,.9]];
  const skinC=(x,y,z)=>{let c=mix(SK,LT,smooth(.5,4,z)*(1-smooth(2.6,5,Math.abs(x)))*smooth(9,12,y)*(1-smooth(16.4,19,y))*.95);for(const [a,b,d,r] of SP)c=mix(c,DK,(1-smooth(r*.5,r,Math.hypot(x-a,y-b,z-d)))*.7);return c};
  const B=Part();
  B.add(loft([[7.6,2.6,2.4],[8.6,4.9,4.5],[11,6.1,5.6,.3],[13.6,6.6,6.1,.6],[16,6.2,5.3,.4],[18,6,4.4,0],[19.6,4.5,3.4,-.1],[20.6,2.7,2.5,0],[21.4,2,1.9,.1]],{seg:44,sub:6}),skinC);
  B.add(ball(10,8),tone(LT,-.35),[0,12.6,6.62],{s:[.36,.46,.2]});
  for(const s of[-1,1]){B.add(tube([[s*.6,16.5,5.2,.12],[s*2.4,15.9,5.3,.26],[s*4.4,16.6,4,.1]],{seg:7}),tone(SK,-.14));B.add(ball(10,8),tone(SK,-.22),[s*2.7,17,4.75],{s:[.42,.38,.18]})}
  /* faldilla de pell amb serrell, cinturó i sivella de sol */
  B.add(loft([[6.2,6.1,5.6],[6.5,6.5,6],[8.5,6.2,5.7],[10.8,6.3,5.8,.2]],{seg:48,mod:(a,k)=>1+.05*(1-k)*Math.sin(a*11)}),(x,y,z)=>mix(FUR,FU2,.5+.5*Math.sin(Math.atan2(z,x)*22+y*2)));
  for(let k=0;k<30;k++){const a=k/30*TAU,r=1+.03*Math.sin(k*3),x=Math.cos(a)*6.3*r,z=Math.sin(a)*5.8*r;B.add(tube([[x*.97,7,z*.97,.75],[x*1.03,6,z*1.03,.62],[x*1.0,4.7-(k%3)*.45,z*1.0,.03]],{seg:6,sub:3}),k%2?FUR:FU2)}
  B.add(loft([[10.2,6.2,5.7,.2],[10.3,6.65,6.15,.25],[11.5,6.8,6.3,.3],[11.6,6.3,5.9,.3]],{seg:44,sub:2}),LE);
  for(let k=0;k<16;k++){const a=k/16*TAU;if(Math.sin(a)>.9)continue;B.add(ball(8,6),'#e0b04a',[Math.cos(a)*6.75,10.9,Math.sin(a)*6.25+.25],{s:.28})}
  /* corretja creuada amb un ullal penjant i espatlleres de pell */
  B.add(tube([[-5,18.6,1.4,.8],[-3.6,17.9,4,.85],[-.8,15.6,6.05,.85],[2.6,13,6.25,.85],[5.4,11.4,4.1,.8]],{seg:10,flat:.34}),LE);
  for(const [x,y,z] of[[-2.2,16.8,5.5],[.9,14.2,6.65],[3.6,12.3,5.9]])B.add(ball(8,6),'#e0b04a',[x,y,z],{s:[.36,.36,.24]});
  for(const s of[-1,1])for(let k=0;k<15;k++){const a=k/15*TAU,c=Math.cos(a),q=Math.sin(a);B.add(tube([[s*4.9,19.9,0,.8],[s*5.6+c*1.9,19.8,q*2.1,.95],[s*6+c*3,18+(k%3)*.35,q*3,.04]],{seg:7,sub:3}),k%2?FUR:FU2)}
  for(let k=0;k<13;k++){const a=(k/12-.5)*2.7+Math.PI/2,x=Math.cos(a)*3.5,z=Math.sin(a)*3.1+.2;B.add(tube([[x*.9,19.9,z*.9,.12],[x,19.1,z+.35,.34],[x*1.02,18.1-(k%2)*.4,z+.8,.03]],{seg:7}),NAIL)}
  const bd=bone(B,[0,0,0],body).children[0];
  /* panxa de gelatina: jelly.value = [embranzida cap endins, ona, temps]; a zero no fa res */
  const jelly={value:new THREE.Vector3()},jm=mat().clone();jm.onBeforeCompile=q=>{q.uniforms.uJ=jelly;q.vertexShader='uniform vec3 uJ;\n'+q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{float jd=distance(position,vec3(0.,12.8,6.));float jw=1.-smoothstep(1.,8.,jd);transformed+=vec3(position.x*.05*uJ.x,-.12*uJ.x,-1.)*uJ.x*jw+normal*sin(jd*1.25-uJ.z*26.)*uJ.y*jw;}')};jm.customProgramCacheKey=()=>'ogreJelly';bd.material=jm;
  const buckle=bone(Part().add(loft([[-.2,1.7,1.7],[0,1.95,1.95],[.4,1.8,1.8],[.6,1.2,1.2]],{seg:24,sub:3}),'#f5bd38').add(ball(14,10),'#e0473c',[0,.55,0],{s:[.75,.35,.75]}),[0,10.9,6.35],body,gmat());buckle.rotation.x=Math.PI/2;
  /* cames amb peus grossos i ungles */
  const legs=[-1,1].map(s=>{const P=Part();P.add(tube([[0,1.2,0,1],[0,0,0,2.2],[0,-2,.1,2.35],[s*.1,-4.4,.35,1.75],[s*.1,-6.4,0,1.6],[0,-7.4,0,1.5]],{seg:18}),(x,y)=>mix(SK,DK,smooth(-2,-7,y)*.45));
    P.add(ball(12,10),tone(SK,-.08),[s*.1,-4.3,1.7],{s:[1.1,1,.6]});P.add(loft([[-8.5,1.9,2.6,.9],[-8.2,2.2,3,.95],[-7.4,2,2.6,.6],[-6.6,1.5,1.6,0]],{seg:22}),tone(SK,-.12));
    for(let k=0;k<4;k++){const x=(k-1.5)*1.08,r=k===(s>0?0:3)?.85:.66;P.add(ball(12,9),tone(SK,-.06),[x,-7.75,3.6-Math.abs(k-1.5)*.35],{s:[r,r*.9,r*1.2]});P.add(ball(8,6),NAIL,[x,-7.55,4.3-Math.abs(k-1.5)*.35],{s:[r*.6,r*.35,r*.5]})}
    P.add(loft([[-6.7,1.7,1.7],[-6.6,1.95,1.95],[-5.5,1.95,1.95,.1],[-5.4,1.7,1.7,.1]],{seg:20,sub:2}),LE);return bone(P,[s*2.5,8,0],body)});
  /* cap: front baix, barra sortida amb ullals, nas gros i orelles punxegudes */
  const hd=new THREE.Group();hd.position.set(0,21.6,.6);body.add(hd);const D=Part();
  {const q=ball(34,26),p=q.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),t=y>0?1-.22*y*y:1+.08*Math.sin(-y*3);p.setXYZ(i,x*4.05*t,y*(y>0?4.1:2.5),z*3.65*t+.15)}q.computeVertexNormals();D.add(q,(x,y,z)=>mix(SK,LT,smooth(2,3.8,z)*(1-smooth(1,3.4,Math.abs(x)))*.4))}
  D.add(ball(18,12),'#4a1620',[0,-1.5,.9],{s:[3.2,1.5,2.75]});D.add(ball(14,10),'#d8606a',[0,-1.95,2],{s:[1.6,.45,1.7]});
  for(let k=0;k<4;k++)D.add(block(.62,.75,.4,.12),NAIL,[(k-1.5)*.78,-1.15,3.35-Math.abs(k-1.5)*.16]);
  D.add(tube([[-3.1,1.55,2.2,.3],[-1.5,1.95,3.35,.75],[0,1.6,3.7,.6],[1.5,1.95,3.35,.75],[3.1,1.55,2.2,.3]],{seg:12}),tone(SK,-.1));
  D.add(ball(20,16),tone(SK,-.13),[0,-.05,3.95],{s:[1.45,1.1,1.15]});for(const s of[-1,1]){D.add(ball(14,10),tone(SK,-.16),[s*1.15,-.35,3.75],{s:[.8,.65,.75]});D.add(ball(8,6),'#33501f',[s*.62,-.75,4.6],{s:[.3,.2,.22]});
    const e=[s*1.65,.85,3.05];D.add(ball(18,14),'#fff8e0',e,{s:[.95,.9,.7],flat:1});D.add(ball(14,10),'#e2962c',[e[0]-s*.12,e[1]-.08,e[2]+.45],{s:[.5,.52,.3],flat:1});D.add(ball(10,8),'#1c120c',[e[0]-s*.13,e[1]-.08,e[2]+.64],{s:[.26,.32,.18],flat:1});D.add(ball(8,6),'#ffffff',[e[0]+.1,e[1]+.16,e[2]+.78],{s:.11,flat:1});
    D.add(tube([[s*.75,1.15,3.5,.2],[s*1.6,1.55,3.75,.42],[s*2.65,1.05,3,.16]],{seg:8}),tone(SK,-.07));D.add(tube([[s*.85,.35,3.5,.1],[s*1.65,.05,3.65,.22],[s*2.5,.45,3.05,.1]],{seg:8}),tone(SK,-.1));
    D.add(tube([[s*3.3,.1,-.3,1.15],[s*4.9,.7,-.6,1.35],[s*6.6,1.7,-1,.75],[s*7.7,2.6,-1.2,.04]],{seg:12,flat:.42}),SK);D.add(tube([[s*3.8,.3,.12,.4],[s*5,.75,-.02,.75],[s*6.6,1.7,-.55,.12]],{seg:10,flat:.35}),'#c98a7a');
    D.add(ball(8,6),tone(SK,-.2),[s*2.9,-.6,2.6],{s:.32})}
  D.add(ring(.62,.15,20),'#f5bd38',[5.9,.35,-.75],{r:[0,1.2,0]});D.add(ball(8,6),tone(SK,-.22),[-1,.75,4.25],{s:.22});
  /* monyo lligat amb un os */
  for(let k=0;k<11;k++){const a=k/11*TAU,c=Math.cos(a),q=Math.sin(a);D.add(tube([[c*1.5,3.2,q*1.3-.4,.7],[c*.5,4.4,q*.5-.5,.55],[c*1.2,5.9,q*1.1-.6,.6],[c*2.3,6.3-(k%3)*.5,q*2.1-.6,.04]],{seg:8}),k%2?HA:tone(HA,.13))}
  D.add(tube([[-1.7,4.4,-.4,.26],[1.7,4.4,-.4,.26]],{seg:8,sub:2}),NAIL);for(const s of[-1,1])for(const q of[-.22,.22])D.add(ball(10,8),NAIL,[s*1.85,4.4+q,-.4],{s:.36});
  hd.add(D.mesh());
  /* cares de recanvi, amagades: ulls estrets de dolor i ulls d'espiral d'atordit; i estrelles que li volten el cap */
  const PN=Part(),DZ=Part(),SR=Part();
  for(const s of[-1,1]){const x=s*1.65;PN.add(ball(16,12),tone(SK,.04),[x,.85,3.12],{s:[1.02,.98,.92]});for(const y of[1.5,.2])PN.add(tube([[x+s*.8,y,3.72,.1],[x+s*.1,.85+(y-.85)*.45,4.02,.17],[x-s*.62,.85,4.0,.13]],{seg:7}),'#2c3d16');
    DZ.add(ball(18,14),'#fff8e0',[x,.85,3.15],{s:[1.02,.98,.92],flat:1});DZ.add(tube(Array.from({length:20},(_,i)=>{const a=i*.62*s,R=.05+i*.038;return[x+Math.cos(a)*R,.85+Math.sin(a)*R,4.12-R*R*.55,.075]}),{seg:5,sub:2}),'#1c120c')}
  const st5=new THREE.Shape();for(let k=0;k<10;k++){const a=k/10*TAU+Math.PI/2,R=k%2?.5:1.15;k?st5.lineTo(Math.cos(a)*R,Math.sin(a)*R):st5.moveTo(Math.cos(a)*R,Math.sin(a)*R)}st5.closePath();
  for(let k=0;k<5;k++){const a=k/5*TAU;SR.add(new THREE.ExtrudeGeometry(st5,{depth:.3,bevelEnabled:true,bevelThickness:.15,bevelSize:.15,bevelSegments:2}),k%2?'#ffe27a':'#ffc21f',[Math.sin(a)*5.6,Math.sin(k*2.4)*.5,Math.cos(a)*5.6],{r:[0,a,.3]})}
  const pain=PN.mesh(),dizzy=DZ.mesh(),stars=SR.mesh();stars.material=gmat();for(const o of[pain,dizzy,stars]){o.castShadow=o.receiveShadow=false;o.visible=false;hd.add(o)}stars.position.y=5.6;
  const J=Part();{const q=ball(30,18),p=q.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);p.setXYZ(i,p.getX(i)*3.95,y>0?y*.22:y*2.45,p.getZ(i)*3.6)}q.computeVertexNormals();J.add(q,(x,y,z)=>mix(SK,LT,smooth(1,3.4,z)*.35))}
  J.add(tube([[-3,-.1,1.9,.2],[-1.6,.05,3.15,.4],[0,0,3.6,.44],[1.6,.05,3.15,.4],[3,-.1,1.9,.2]],{seg:10}),tone(SK,-.14));
  for(const s of[-1,1])J.add(tube([[s*2.05,-.1,2.85,.5],[s*2.4,.7,3.1,.4],[s*2.45,1.55,3.1,.04]],{seg:10}),NAIL);for(let k=0;k<3;k++)J.add(block(.6,.8,.4,.12),NAIL,[(k-1)*.85,.35,3.35]);
  for(let k=0;k<9;k++){const a=(k/8-.5)*2+Math.PI/2,x=Math.cos(a)*2.6,z=Math.sin(a)*2.9;J.add(tube([[x*.8,-1.6,z*.85,.5],[x,-2.4,z*1.02,.5],[x*.95,-3.5-(1-Math.abs(k-4)/4)*1.1,z*1.05,.03]],{seg:7}),k%2?HA:tone(HA,.13))}
  const jaw=bone(J,[0,-1.35,.35],hd);
  const brows=[-1,1].map(s=>{const b=bone(Part().add(tube([[-s*1,0,0,.3],[0,.22,.15,.46],[s*1.1,0,-.35,.16]],{seg:9}),HA),[s*1.6,2.15,3.75],hd);b.rotation.z=s*-.3;return b});
  /* braços: espatlla > colze > puny */
  const arms=[],el=[];let hand=null;
  for(const s of[-1,1]){const a=bone(Part().add(tube([[-s*.8,.9,0,.9],[0,.2,0,2],[s*.15,-1.8,0,2.05],[0,-3.8,0,1.55],[0,-5.2,0,1.5],[0,-6,0,.8]],{seg:18}),(x,y,z)=>mix(SK,DK,smooth(0,-2,z)*.4)),[s*6.3,18.6,0],body);a.rotation.z=s*.2;
    const e=bone(Part().add(tube([[0,.9,0,.8],[0,0,0,1.5],[s*.1,-1.9,0,1.8],[0,-3.9,0,1.35],[0,-5,0,1.2]],{seg:18}),SK).add(loft([[-4.7,1.25,1.25],[-4.6,1.6,1.6],[-2.9,1.85,1.85],[-2.8,1.5,1.5]],{seg:22,sub:2}),LE).add(ring(1.7,.2,24),'#e0b04a',[0,-3.1,0],{r:[Math.PI/2,0,0]}).add(ring(1.58,.2,24),'#e0b04a',[0,-4.45,0],{r:[Math.PI/2,0,0]}),[0,-5,0],a);
    const P=Part().add(ball(18,14),SK,[0,0,0],{s:[1.75,1.55,1.5]});for(let k=0;k<4;k++){const x=(k-1.5)*.82;P.add(tube([[x,.85,.75,.45],[x,.65,1.7,.52],[x,-.35,1.95,.5],[x,-.95,1.2,.42]],{seg:9}),tone(SK,k%2?-.05:-.01));P.add(ball(8,6),NAIL,[x,-.8,1.75],{s:[.3,.28,.2]})}
    P.add(tube([[-s*1.3,.7,.1,.6],[-s*1.9,.2,1.1,.58],[-s*1.2,-.1,2.1,.42]],{seg:9}),tone(SK,-.08));
    const h=bone(P,[0,-5.4,0],e);arms.push(a);el.push(e);if(s>0)hand=h}
  /* garrot: mànec embenat i cap d'or amb bandes i punxes */
  const club=bone(Part().add(tube([[0,-2.3,0,.62],[0,1,0,.58],[0,4.6,0,.72]],{seg:12}),'#6b4226').add(tube(Array.from({length:22},(_,i)=>[Math.cos(i*1.1)*.64,-1.7+i*.2,Math.sin(i*1.1)*.64,.13]),{seg:5,sub:2}),'#c9a06a'),[0,0,0],hand);
  const G=Part();G.add(ball(14,10),'#f5bd38',[0,-2.5,0],{s:.95});G.add(loft([[4,.7,.7],[4.4,1,1],[6.4,1.35,1.35],[9.4,2.05,2.05],[11.6,2.35,2.35],[12.9,1.7,1.7],[13.5,.5,.5]],{seg:28,sub:5,mod:a=>1+.03*Math.sin(a*8)}),'#f0b432');
  for(const [y,r] of[[5.3,1.2],[8.1,1.78],[11,2.35]])G.add(loft([[y-.4,r,r],[y-.3,r+.22,r+.22],[y+.3,r+.28,r+.28],[y+.4,r,r]],{seg:28,sub:2}),'#c9822a');
  for(let k=0;k<15;k++){const a=k*2.4,y=6.6+(k%3)*2.9,r=[1.45,1.98,2.1][k%3],c=Math.cos(a),q=Math.sin(a);G.add(tube([[c*r*.8,y,q*r*.8,.5],[c*(r+.5),y,q*(r+.5),.32],[c*(r+1.35),y+.15,q*(r+1.35),.03]],{seg:8,sub:3}),'#ffe08a')}
  club.add(bone(G,[0,0,0],null,gmat()));
  g.scale.setScalar(1.05);return{g,body,head:hd,jaw,arms,el,legs,club,brows,jelly,buckle,pain,dizzy,stars}}

/* tron de l'ogre (davant = +z): blocs de pedra, pell al seient, ullals gegants i un sol d'or */
function throne(){const THREE=T(),g=new THREE.Group(),P=Part();let n=3;const r=()=>{n=(n*16807)%2147483647;return n/2147483647},st=()=>mix('#a39a8e',r()<.5?'#857c76':'#bdb2a2',r()*.8);
  const S=(w,h,d,x,y,z,a)=>P.add(block(w,h,d,.3),st(),[x,y,z],{r:[0,(r()-.5)*.05,a||(r()-.5)*.03]});
  S(23,9,17,0,-6.2,0);for(let k=0;k<4;k++)S(5.6,2.8,5,(k-1.5)*5.6,-.3,6.6);for(let k=0;k<3;k++)S(5.9,1.5,4,(k-1)*5.8,1.8,7);
  for(let k=0;k<3;k++){S(6.2,3.6,10.4,(k-1)*6,2,0);S(6.2,3.2,10.2,(k-1)*6,5.6,0)}
  for(let j=0;j<5;j++)for(let k=0;k<3;k++)S(j===4?5:6.1,4.1,3.4,(k-1)*(j===4?4.8:6)+(j%2?.15:-.15),9.2+j*4,-4.6);
  S(8.5,3,3.6,0,28.4,-4.6);
  for(const s of[-1,1]){S(3.2,4.8,10.6,s*9.9,5,0);S(3.4,2,11.4,s*9.9,8.6,.2);P.add(ball(16,12),'#9a9086',[s*9.9,10.6,4.4],{s:[1.6,1.5,1.6]});P.add(ball(10,8),'#4a4440',[s*9.9-.6,10.9,5.65],{s:[.4,.45,.35]});P.add(ball(10,8),'#4a4440',[s*9.9+.6,10.9,5.65],{s:[.4,.45,.35]});
    P.add(tube([[s*8.6,20,-4.6,1.5],[s*12.4,23,-4.2,1.45],[s*14,28,-2.6,1],[s*12.6,32.5,-.6,.05]],{seg:14}),'#f0e4c2');P.add(ring(1.6,.4,20),'#c9822a',[s*9.9,21,-4.5],{r:[0,1.2*s,s*.6]});
    for(let k=0;k<4;k++)P.add(ball(10,8),'#6f9a3c',[s*(7+r()*5),-.2+r()*9,6+r()*2.4-k],{s:[1.1,.5,.9]})}
  /* pell estesa sobre el seient i coixí */
  const hide=(w,h,d,pos)=>{const q=new THREE.Shape(),E=[];for(let k=0;k<=8;k++)E.push([-w/2+w*k/8,-h/2+(k%2?1.3:0)]);q.moveTo(-w/2*.8,h/2);E.forEach(e=>q.lineTo(...e));q.lineTo(w/2*.8,h/2);q.closePath();P.add(new THREE.ExtrudeGeometry(q,{depth:d,bevelEnabled:true,bevelThickness:.12,bevelSize:.12,bevelSegments:1}),k=>mix('#8a5a34','#b98650',.5+.5*Math.sin(k*2.6)),pos)};
  hide(10,11,.35,[0,14.5,-2.75]);hide(10.5,5.6,.35,[0,4.8,5.3]);P.add(block(10.6,.5,8.2,.15),'#9c6a3e',[0,7.4,1.4]);
  P.add(loft([[7.5,4.4,3.4,.6],[7.8,5.2,4.1,.6],[8.6,5.2,4.1,.6],[9,4,3,.6]],{seg:26}),'#b8323e');
  g.add(P.mesh());
  const G=Part().add(loft([[-.3,2.6,2.6],[-.1,3,3],[.4,2.8,2.8],[.7,1.6,1.6]],{seg:30,sub:3}),'#f5bd38');for(let k=0;k<12;k++){const a=k/12*TAU,c=Math.cos(a),q=Math.sin(a);G.add(tube([[c*2.8,0,q*2.8,.55],[c*3.6,0,q*3.6,.45],[c*(k%2?4.4:5.2),0,q*(k%2?4.4:5.2),.04]],{seg:7,sub:2}),k%2?'#ffdf80':'#f0b432')}
  bone(G,[0,22.6,-2.8],g,gmat()).rotation.x=Math.PI/2;
  /* esquerdes i runa, amagades fins que l'ogre s'hi deixa caure */
  const K=Part(),ck=(...L)=>L.forEach(q=>K.add(tube(q.map((p,i)=>[p[0],p[1],p[2],i===q.length-1?.02:.24-.12*i/q.length]),{seg:5,sub:1}),'#2b2521'));
  for(const s of[-1,1]){ck([[s*4.4,18.5,-2.8],[s*5.6,20.3,-2.8],[s*5.2,22.6,-2.8],[s*7,24.6,-2.8],[s*6.4,27,-2.8]],[[s*5.6,20.3,-2.8],[s*7.4,19.6,-2.8],[s*8.8,20.6,-2.8]],[[s*5.4,17,-2.8],[s*6.8,15.2,-2.8],[s*6.3,13,-2.8],[s*8,11,-2.8]],[[s*1.2,27.4,-2.72],[s*2.3,28.6,-2.72],[s*1.8,30,-2.72]]);
    ck([[s*9,9.6,5.98],[s*10.2,8.3,5.98],[s*9.6,7.3,5.45],[s*10.9,5.4,5.4],[s*10.2,3.2,5.4]],[[s*9.6,7.3,5.45],[s*8.6,5.8,5.4]],[[s*4,2.6,9.06],[s*5.4,1.9,9.06],[s*6.8,1.2,9.06]])}
  for(let k=0;k<11;k++){const a=(k-5)*.3,q=11+r()*3.5,z=.8+r()*1.3;K.add(block(z,z*.8,z*.9,.15),st(),[Math.sin(a)*q,.2,Math.cos(a)*q],{r:[r()*2,r()*3,r()*2]})}
  const cm=K.mesh();cm.visible=false;g.add(cm);g.userData.crack=cm;return g}

/* ---------- castell (davant = +z) ----------
   Torna el grup, la porta (frontissa a baix) i les banderes, que board3d.js fa onejar */
function castle(){const THREE=T(),g=new THREE.Group(),P=Part(),G=Part(),flags=[],LG=[Part(),Part(),Part()];let n=11,wn=0;const r=()=>{n=(n*16807)%2147483647;return n/2147483647};
  const ST='#eadcc0',S2='#cdbb9b',S3='#f6ecd6',RF='#c63f4a',TR='#a89372',GL='#ffcf70',box=(w,h,d)=>new THREE.BoxGeometry(w,h,d),pk=()=>[S2,S3,'#dccaa6','#e2d0b4'][Math.floor(r()*4)];
  /* terrassa i basament */
  P.add(box(42,30,32),TR,[0,-15,0]);for(let k=0;k<26;k++){const a=k/26*TAU,c=Math.cos(a),q=Math.sin(a),m=Math.min(21/Math.max(.01,Math.abs(c)),16/Math.max(.01,Math.abs(q)));P.add(block(5,2.6+r()*1.4,3,.35),mix(TR,S2,r()),[c*m,-1.2-r()*.6,q*m],{r:[0,-a+Math.PI/2,0]})}
  P.add(box(30,26,22),ST,[0,13.4,0]);P.add(box(31.4,3,23.4),S2,[0,1.6,0]);P.add(box(31,1,23),S3,[0,3.5,0]);
  /* carreus que sobresurten, repartits per les quatre cares */
  for(let k=0;k<120;k++){const f=Math.floor(r()*4),w=1.8+r()*1.8,y=4.8+Math.floor(r()*13)*1.45,o={s:1};if(f<2){const x=(r()-.5)*25;if(f===0&&Math.abs(x)<9.4&&y<23.5)continue;P.add(box(w,1.2,.5),pk(),[x,y,(f?-1:1)*11.08])}else P.add(box(.5,1.2,w),pk(),[(f===2?-1:1)*15.08,y,(r()-.5)*18])}
  /* matacans i merlets */
  P.add(box(32.4,1.4,24.4),S3,[0,26.2,0]);
  for(let i=-5;i<=5;i++)for(const z of[-1,1]){P.add(block(1.3,1.8,1.6,.25),S2,[i*2.6,24.8,z*11.7]);if(i%2===0)P.add(block(3,3,1.8,.3),ST,[i*2.6,28.4,z*11.2])}
  for(let j=-3;j<=3;j++)for(const x of[-1,1]){P.add(block(1.6,1.8,1.3,.25),S2,[x*15.7,24.8,j*2.8]);if(j%2===0)P.add(block(1.8,3,3,.3),ST,[x*15.2,28.4,j*2.8])}
  /* finestra amb arc, marc i llum càlida; es posa a la cara que mira cap a l'angle a */
  const win=(x,y,z,a,w,h)=>{const q=(dx,dz)=>[x+Math.cos(a)*dx+Math.sin(a)*dz,y,z-Math.sin(a)*dx+Math.cos(a)*dz],sh=new THREE.Shape(),sf=new THREE.Shape(),arc=(s,w,h)=>{s.moveTo(-w/2,-h/2);s.lineTo(w/2,-h/2);s.lineTo(w/2,h/2);s.absarc(0,h/2,w/2,0,Math.PI,false);s.lineTo(-w/2,-h/2)};arc(sf,w+.9,h+.5);arc(sh,w,h);
    P.add(new THREE.ExtrudeGeometry(sf,{depth:.5,bevelEnabled:false,curveSegments:8}),S3,q(0,-.1),{r:[0,a,0]});P.add(new THREE.ExtrudeGeometry(sh,{depth:.2,bevelEnabled:false,curveSegments:8}),GL,q(0,.3),{r:[0,a,0],flat:1});LG[wn++%3].add(new THREE.ShapeGeometry(sh,8),'#ffffff',q(0,.53),{r:[0,a,0],flat:1});
    P.add(box(.18,h+w*.5,.16),'#6b4a30',[q(0,.56)[0],y+w*.25,q(0,.56)[2]],{r:[0,a,0]});P.add(box(w,.18,.16),'#6b4a30',q(0,.56),{r:[0,a,0]});const b=q(0,.55);P.add(box(w+1.4,.45,1),S2,[b[0],y-h/2-.3,b[2]],{r:[0,a,0]})};
  /* torre: peu eixamplat, corona volada amb merlets i teulada corba de teules */
  const tower=(x,z,R,h,rr,seed)=>{P.add(loft([[-2,R*1.3,R*1.3],[1.5,R*1.22,R*1.22],[4,R*1.03,R*1.03],[h*.5,R*.97,R*.97],[h-4.5,R,R],[h-2.6,R*1.2,R*1.2],[h,R*1.24,R*1.24],[h+.2,R*1.1,R*1.1]],{seg:30}),(a,y)=>y>h-3?S3:ST,[x,0,z]);
    P.add(loft([[h*.52,R*.98,R*.98],[h*.52+.1,R*1.07,R*1.07],[h*.52+.8,R*1.07,R*1.07],[h*.52+.9,R*.98,R*.98]],{seg:30,sub:2}),S3,[x,0,z]);
    for(let k=0;k<26;k++){const a=r()*TAU,y=5+r()*(h-11);P.add(box(1.5+r(),1.1,.5),pk(),[x+Math.cos(a)*R*.99,y,z+Math.sin(a)*R*.99],{r:[0,Math.PI/2-a,0]})}
    const m=Math.round(R*2.4);for(let k=0;k<m;k++){const a=k/m*TAU;P.add(block(R*.42,1.9,.9,.2),ST,[x+Math.cos(a)*R*1.16,h+.9,z+Math.sin(a)*R*1.16],{r:[0,Math.PI/2-a,0]})}
    const y0=h+.6,row=f=>Math.floor(f*11)%2;P.add(loft([[y0-.4,R*1.0,R*1.0],[y0,R*1.12,R*1.12],[y0+rr*.14,R*.94,R*.94],[y0+rr*.4,R*.58,R*.58],[y0+rr*.72,R*.25,R*.25],[y0+rr,.12,.12]],{seg:32,sub:7,mod:a=>1+.018*Math.sin(a*16)}),(a,y)=>row((y-y0)/rr)?tone(RF,-.2):RF,[x,0,z]);
    const t=y0+rr;G.add(ball(12,10),'#f5bd38',[x,t,z],{s:.62});G.add(tube([[x,t,z,.16],[x,t+5,z,.12]],{seg:7,sub:2}),'#d89a30');G.add(ball(8,6),'#f5bd38',[x,t+5.1,z],{s:.3});
    const fl=new THREE.Mesh(new THREE.PlaneGeometry(4.2,2.3,6,1),new THREE.MeshStandardMaterial({color:seed%2?0xffc23a:0x2f8f96,side:THREE.DoubleSide,roughness:.8}));fl.position.set(x+2.1,t+3.7,z);fl.userData.flag=true;g.add(fl);flags.push(fl)};
  let q=0;for(const sz of[-1,1])for(const sx of[-1,1]){tower(sx*15.5,sz*11,4.3,33,12,q++);const a=sz>0?0:Math.PI;win(sx*15.5,23.5,sz*(11+4.25),a,1.5,2.6);win(sx*15.5,11.5,sz*(11+4.3),a,1.3,2.2);win(sx*(15.5+4.25),18,sz*11,sx*Math.PI/2,1.4,2.4)}
  tower(0,-4,6.4,45,17,1);for(const [a,y] of[[0,36.5],[Math.PI/2,36.5],[-Math.PI/2,36.5],[Math.PI,36.5]])win(Math.sin(a)*6.35,y,-4+Math.cos(a)*6.35,a,2,3.2);
  /* façana: finestres, estendards, i portal d'arc amb dovelles */
  for(const s of[-1,1]){win(s*9.6,21.2,11,0,1.9,2.4);const b=new THREE.Shape();b.moveTo(-1.7,4.4);b.lineTo(1.7,4.4);b.lineTo(1.7,-3.4);b.lineTo(0,-5);b.lineTo(-1.7,-3.4);b.closePath();
    P.add(new THREE.ExtrudeGeometry(b,{depth:.18,bevelEnabled:false}),'#b8323e',[s*9.8,13,11.3]);P.add(box(4.1,.4,.5),'#d89a30',[s*9.8,17.5,11.5]);
    const h=new THREE.Shape();for(let k=0;k<10;k++){const a=k/10*TAU+Math.PI/2,R=k%2?.5:1.2;k?h.lineTo(Math.cos(a)*R,Math.sin(a)*R):h.moveTo(0,R)}h.closePath();P.add(new THREE.ExtrudeGeometry(h,{depth:.16,bevelEnabled:false}),'#ffcf4a',[s*9.8,13.6,11.45]);
    for(let k=0;k<6;k++)P.add(block(2.3,2.25,2.4,.28),k%2?S3:S2,[s*6.9,1.5+k*2.2,11.6]);
    /* fanals, testos i heura */
    G.add(tube([[s*8.3,10.6,11.2,.16],[s*8.4,11.2,13,.16],[s*8.4,10.6,13.4,.12]],{seg:7}),'#3a3a44');G.add(loft([[8.6,.4,.4],[8.8,.6,.6],[10,.7,.7],[10.2,.3,.3]],{seg:8,sub:2}),'#ffdf8a',[s*8.4,0,13.4]);G.add(loft([[10.1,.9,.9],[10.3,.8,.8],[10.9,.1,.1]],{seg:8,sub:2}),'#3a3a44',[s*8.4,0,13.4]);
    P.add(loft([[.2,1,1],[1.9,1.5,1.5],[2.1,1.65,1.65],[2.5,1.6,1.6]],{seg:18,sub:3}),'#2f8f96',[s*10.4,0,14.4]);for(let k=0;k<9;k++){const a=k*2.4;P.add(new THREE.IcosahedronGeometry(1,1),k%3===1?'#f04f8a':k%3?'#6aa838':'#4f9030',[s*10.4+Math.cos(a)*.9,3+(k%3)*.55,14.4+Math.sin(a)*.9],{s:.62})}
    for(let k=0;k<34;k++){const y=1+k*.62,a=1.2+Math.sin(k*1.7)*.5;P.add(new THREE.IcosahedronGeometry(1,0),k%7===3?'#e070b0':k%2?'#5c9a34':'#7ab440',[s*15.5-s*Math.cos(a)*(4.45+(y<4?.6:0)),y,11+Math.sin(a)*(4.45+(y<4?.6:0))],{s:.75-.012*k,r:[k,k*2,0]})}}
  for(let k=0;k<11;k++){const a=(k+.5)/11*Math.PI;P.add(block(2.1,2.3,2.5+(k===5?.6:0),.26),k===5?'#ffcf4a':k%2?S3:S2,[Math.cos(a)*6.9,13.2+Math.sin(a)*6.9,11.6],{r:[0,0,a-Math.PI/2]})}
  const arch=(w,h)=>{const s=new THREE.Shape();s.moveTo(-w,0);s.lineTo(w,0);s.lineTo(w,h);s.absarc(0,h,w,0,Math.PI,false);s.lineTo(-w,0);return s};
  P.add(new THREE.ExtrudeGeometry(arch(5.85,13.1),{depth:.1,bevelEnabled:false,curveSegments:14}),'#1d130e',[0,.4,11],{flat:1});
  g.add(P.mesh());const gm=G.mesh();gm.material=gmat();g.add(gm);
  /* porta */
  const D=Part();D.add(new THREE.ExtrudeGeometry(arch(5.5,12.9),{depth:.8,bevelEnabled:false,curveSegments:14}),'#8f5a30',[0,0,-.4]);
  for(let k=-4;k<=4;k++){const x=k*1.18,h=12.7+Math.sqrt(Math.max(0,30.2-x*x));D.add(box(1.0,h,.22),k%2?'#9c6636':'#85522a',[x,h/2+.1,.42])}
  for(const y of[3.4,11]){D.add(box(10.8,1,.3),'#3a3a44',[0,y,.6]);for(let k=-4;k<=4;k++)D.add(ball(8,6),'#70707c',[k*1.18,y,.78],{s:.22})}
  D.add(ring(1,.2,22),'#f5bd38',[3,7.2,.85]);D.add(ball(10,8),'#f5bd38',[3,8.2,.8],{s:.36});
  const door=bone(D,[0,.4,11.4],g);
  /* la porta feta a trossos (taulons partits amb els seus ferros): surt quan la rebenten */
  const bits=new THREE.Group(),shards=[];bits.position.set(0,.4,11.4);bits.visible=false;g.add(bits);
  for(let k=-4;k<=4;k++){const x=k*1.18,h=12.7+Math.sqrt(Math.max(0,30.2-x*x)),c=h*(.36+r()*.22);for(const [y0,y1] of[[0,c],[c,h]]){const Q=Part(),m=(y0+y1)/2,l=y1-y0;Q.add(block(1.16,l,.9,.1),k%2?'#9c6636':'#85522a');
      Q.add(new THREE.ConeGeometry(.5,1.5,4),'#c08a52',[0,(y0?-1:1)*l/2,0],{r:[y0?Math.PI:0,.78,0]});for(const y of[3.4,11])if(y>y0&&y<y1){Q.add(box(1.2,1,.3),'#3a3a44',[0,y-m,.55]);Q.add(ball(8,6),'#70707c',[0,y-m,.75],{s:.22})}const b=bone(Q,[x,m,0],bits);b.userData.home=b.position.clone();shards.push(b)}}
  /* llums de festa: vidres de colors per a cada grup de finestres i el portal */
  const glow=LG.map(q=>{const m=q.mesh();m.material=new THREE.MeshBasicMaterial({color:0xffcf70,toneMapped:false,fog:false});m.castShadow=m.receiveShadow=false;m.visible=false;g.add(m);return m}),gate=new THREE.Mesh(new THREE.ShapeGeometry(arch(5.7,13.1),14),new THREE.MeshBasicMaterial({color:0xffcf70,toneMapped:false,fog:false}));gate.position.set(0,.4,11.16);gate.visible=false;g.add(gate);
  return{g,door,flags,bits,shards,glow,gate}}
/* plaça rodona del cim: lloses i una estrella d'or */
function dais(){const THREE=T(),P=Part();P.add(loft([[-1.3,11.4,11.4],[-1.2,11.6,11.6],[.9,10.9,10.9],[1.22,10.5,10.5],[1.3,9.6,9.6]],{seg:40,sub:3}),'#c9b99a');
  for(let k=0;k<20;k++){const a=k/20*TAU;P.add(block(2.9,.5,2.6,.15),k%2?'#e6d8ba':'#b8a584',[Math.cos(a)*9,1.1,Math.sin(a)*9],{r:[0,Math.PI/2-a,0]})}
  const s=new THREE.Shape();for(let k=0;k<16;k++){const a=k/16*TAU,R=k%2?2.6:6.2;k?s.lineTo(Math.cos(a)*R,Math.sin(a)*R):s.moveTo(R,0)}s.closePath();P.add(new THREE.ShapeGeometry(s),'#e8b84a',[0,1.34,0],{r:[-Math.PI/2,0,0]});return P.mesh()}
window.Fig={tape,villager,royal,miiBody,ogre,throne,castle,dais,kit:{loft,tube,Part,ball,ring,tone,mix,block,cap,arm,leg,hand,person,head,hair,gmat,smooth}};
})();
