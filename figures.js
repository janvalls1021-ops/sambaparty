/* SambaParty · modelador de personatges
   Cossos de superfícies contínues (no càpsules enganxades), amb el color pintat als vèrtexs i una malla per
   articulació: cos, braços i cames. Ho fan servir els vilatans, el príncep, la princesa i el cos dels Miis. */
(function(){
const T=()=>window.THREE;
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
function loft(R,o){o=o||{};const seg=o.seg||20,sub=o.sub||4,rows=[];
  for(let i=0;i<R.length-1;i++)for(let s=0;s<(i===R.length-2?sub+1:sub);s++){const t=s/sub,at=q=>cr((R[i-1]||R[i])[q]||0,R[i][q]||0,R[i+1][q]||0,(R[i+2]||R[i+1])[q]||0,t),y=R[i][0]+(R[i+1][0]-R[i][0])*t,rx=Math.max(.001,at(1)),rz=Math.max(.001,at(2)),z=at(3),k=(i+t)/(R.length-1),row=[];
    for(let j=0;j<seg;j++){const a=j/seg*TAU,m=o.mod?o.mod(a,k):1;row.push([Math.cos(a)*rx*m,y,Math.sin(a)*rz*m+z])}rows.push(row)}
  return skinRings(rows,seg)}
/* extremitat o floc de cabell: punts [x,y,z,radi] seguint una corba; flat aplana la secció */
function tube(P,o){o=o||{};const THREE=T(),seg=o.seg||10,sub=o.sub||4,rows=[],pts=[];
  for(let i=0;i<P.length-1;i++)for(let s=0;s<(i===P.length-2?sub+1:sub);s++){const t=s/sub;pts.push([0,1,2,3].map(q=>cr((P[i-1]||P[i])[q],P[i][q],P[i+1][q],(P[i+2]||P[i+1])[q],t)))}
  const ref=new THREE.Vector3(0,0,1),t=new THREE.Vector3(),u=new THREE.Vector3(),v=new THREE.Vector3();
  pts.forEach((q,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];t.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();u.crossVectors(t,ref);if(u.lengthSq()<.02)u.crossVectors(t,new THREE.Vector3(1,0,0));u.normalize();v.crossVectors(u,t);
    const r=Math.max(.001,q[3]),f=o.flat||1,row=[];for(let j=0;j<seg;j++){const c=Math.cos(j/seg*TAU)*r,s=Math.sin(j/seg*TAU)*r*f;row.push([q[0]+u.x*c+v.x*s,q[1]+u.y*c+v.y*s,q[2]+u.z*c+v.z*s])}rows.push(row)});
  return skinRings(rows,seg)}
const ball=(a,b)=>new (T().SphereGeometry)(1,a||16,b||12);
const ring=(r,t,a)=>new (T().TorusGeometry)(r,t,8,a||28);

/* una articulació: ajunta peces de colors en una sola malla */
function Part(){const THREE=T(),P=[],N=[],C=[],I=[],m=new THREE.Matrix4(),q=new THREE.Quaternion(),c=new THREE.Color(),V=(a,d)=>a===undefined?d.clone():typeof a==='number'?new THREE.Vector3(a,a,a):new THREE.Vector3(...a);
  const api={add(geo,col,pos,o){o=o||{};const g=geo.clone();q.setFromEuler(new THREE.Euler(...(o.r||[0,0,0])));m.compose(V(pos,new THREE.Vector3()),q,V(o.s,new THREE.Vector3(1,1,1)));const raw=geo.attributes.position;g.applyMatrix4(m);
      const a=g.attributes.position,n=g.attributes.normal,b=P.length/3;for(let i=0;i<a.count;i++){P.push(a.getX(i),a.getY(i),a.getZ(i));N.push(n.getX(i),n.getY(i),n.getZ(i));
        c.set(typeof col==='function'?col(raw.getX(i),raw.getY(i),raw.getZ(i)):col);const k=o.flat?1:.84+.16*Math.min(1,n.getY(i)*.6+.75);C.push(c.r*k,c.g*k,c.b*k)}
      if(g.index)for(let i=0;i<g.index.count;i++)I.push(g.index.getX(i)+b);else for(let i=0;i<a.count;i++)I.push(b+i);g.dispose();return api},
    mesh(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);const o=new THREE.Mesh(g,mat());o.castShadow=true;o.receiveShadow=true;return o}};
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
window.Fig={villager,royal,miiBody};
})();
