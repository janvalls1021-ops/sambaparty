/* SambaParty · intro: el presentador en 3D i l'avió (escena a part, no toca l'illa)
   Host.make() → {g, update(t,dt), talk, tip}   ·   Host.photo() → el retrat d'avatars/presentador.webp
   Show.make(R,players,…) → la cabina de l'avió {frame(dt,aspect), shot(nom), end()}   ·   Show.plane() → l'avió per fora */
(function(){
const T=()=>window.THREE,K=Fig.kit,{Part,loft,tube,ball,ring,tone}=K,TAU=Math.PI*2,box=(w,h,d)=>new (T().BoxGeometry)(w,h,d);
const cl=(x,a,b)=>Math.max(a,Math.min(b,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const phys=o=>new (T().MeshPhysicalMaterial)(Object.assign({vertexColors:true,roughness:.6},o));
/* llum d'estudi per als reflexos: panells clars en una sala fosca */
function studioEnv(R){const THREE=T(),s=new THREE.Scene(),p=new THREE.PMREMGenerator(R);s.background=new THREE.Color(0x15101a);
  for(const[x,y,z,w,h,c,k]of[[0,9,3,9,5,0xfff0d8,9],[-9,4,5,3,8,0xffe2b8,6],[9,4,4,3,8,0xcfe0ff,5],[0,3,-9,12,3,0xff9a70,2.5]]){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,1,0);s.add(m)}
  const t=p.fromScene(s,.03).texture;p.dispose();return t}

/* ================= EL PRESENTADOR ================= */
const HC=4.14,RX=.56,RY=.69,RZ=.58; /* centre i radis del cap */
const ROWS=[[1.74,.5,.37],[1.95,.49,.355],[2.25,.435,.32],[2.6,.5,.355],[2.92,.575,.385],[3.1,.56,.35],[3.24,.42,.28],[3.34,.2,.19]];
const prof=(y,q)=>{let i=0;while(i<ROWS.length-2&&y>ROWS[i+1][0])i++;const a=ROWS[i],b=ROWS[i+1],r=cl((y-a[0])/(b[0]-a[0]),0,1);return a[q]+(b[q]-a[q])*(ss(0,1,r)+r)/2};
const SE=2.4,chest=(x,y)=>prof(y,2)*Math.pow(Math.max(0,1-Math.pow(Math.min(1,Math.abs(x)/prof(y,1)),SE)),1/SE);
function grid(nu,nv,f,flip){const THREE=T(),p=[],ix=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)p.push(...f(i/nu,j/nv));for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;flip?ix.push(a,c,b,b,c,d):ix.push(a,b,c,b,d,c)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return g}
/* tros de roba cosit damunt del pit, entre dues vores */
const cloth=(y0,y1,a,b,off)=>grid(10,26,(u,v)=>{const y=y0+(y1-y0)*v,x=a(v)+(b(v)-a(v))*u;return[x,y,chest(x,y)+off*(.35+Math.sin(Math.PI*u)*.65)]});
const extr=(pts,d,bev,holes)=>{const THREE=T(),V=q=>new THREE.Vector2(...q),s=new THREE.Shape(pts.map(V));(holes||[]).forEach(h=>s.holes.push(new THREE.Path(h.map(V))));const g=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:!!bev,bevelThickness:bev,bevelSize:bev,bevelSegments:4,curveSegments:10});g.translate(0,0,-d/2);return g};
const star=(r,k)=>Array.from({length:10},(_,i)=>{const a=Math.PI/2+i*Math.PI/5,q=i%2?r*(k||.45):r;return[Math.cos(a)*q,Math.sin(a)*q]});
/* vidre d'ulleres: rectangle arrodonit més ample de dalt */
const lens=(w,h,s,g)=>Array.from({length:40},(_,i)=>{const a=i/40*TAU,c=Math.cos(a),q=Math.sin(a),e=.5,x=Math.sign(c)*Math.abs(c)**e*(w+g),y=Math.sign(q)*Math.abs(q)**e*(h+g);return[x*(1+.12*y/h),y+(y<0?-.015:.02*s*x/w)]});
const ga=(x,y,a,b,sx,sy)=>Math.exp(-(((x-a)/sx)**2)-(((y-b)/sy)**2));
/* cara esculpida: mandíbula, pòmuls, conques, celles, barbeta i nas en una sola superfície */
function skinAt(x,y,z){const f=ss(.1,.6,z),m=(y<0?1-.3*Math.pow(-y,2.1):1)*(1+.05*Math.exp(-(((y+.28)/.25)**2)));
  const Z=z*(y<0?1-.1*y*y:1)+f*(-.05*(ga(x,y,.38,.1,.2,.14)+ga(x,y,-.38,.1,.2,.14))+.035*Math.exp(-(((y-.33)/.1)**2))*ss(.75,.4,Math.abs(x))+.05*(ga(x,y,.48,-.22,.2,.18)+ga(x,y,-.48,-.22,.2,.18))+.1*ga(x,y,0,-.9,.26,.16)+.035*ga(x,y,0,-.5,.34,.13)
    +.13*ga(x,y,0,.02,.075,.2)+.25*ga(x,y,0,-.17,.1,.085)+.1*(ga(x,y,.115,-.2,.055,.055)+ga(x,y,-.115,-.2,.055,.055)));
  return[x*m*RX,y*RY,Z*RZ,m]}
function faceGeo(a,b){const g=new (T().SphereGeometry)(1,a,b),p=g.attributes.position;for(let i=0;i<p.count;i++){const q=skinAt(p.getX(i),p.getY(i),p.getZ(i));p.setXYZ(i,q[0],q[1],q[2])}g.computeVertexNormals();return g}
/* punt de la cara que queda just al davant de (x,y) */
const at=(x,y,d)=>{const v=cl(y/RY,-1,1),u=x/RX/skinAt(0,v,0)[3];return[x,y,skinAt(u,v,Math.sqrt(Math.max(0,1-u*u-v*v)))[2]+(d||0)]};

function make(env){const THREE=T(),G=()=>new THREE.Group(),g=G(),C3=c=>new THREE.Color(c);
  const MT={vellut:phys({roughness:.78,sheen:1,sheenRoughness:.35,sheenColor:C3(0x5a648f)}),seti:phys({roughness:.3,sheen:.5,clearcoat:.35,clearcoatRoughness:.3}),roba:phys({roughness:.82}),pell:phys({roughness:.52,sheen:.35,sheenRoughness:.5,sheenColor:C3(0xff9a7a)}),cabell:phys({roughness:.62,specularIntensity:.22}),lluent:phys({roughness:.08,clearcoat:1,clearcoatRoughness:.04}),or:phys({roughness:.22,metalness:1})};
  for(const k in MT){MT[k].side=THREE.DoubleSide;if(env){MT[k].envMap=env;MT[k].envMapIntensity=k==='or'||k==='lluent'?1.1:.45}}
  const put=(P,m,par)=>{const o=P.mesh();o.material=MT[m];par.add(o);return o};
  const N='#15172a',BL='#0c0d16',SA='#23273f',RED='#c8102e',WH='#fbfaf6',SK='#f6bd94',HR='#6a3416',GD='#ffd36b';

  /* cames i sabates */
  {const A=Part(),B=Part(),C=Part();for(const s of[-1,1]){const x=s*.24,f=s*.1;A.add(tube([[x*1.08+f*.2,.12,-.02,.165],[x*1.06,.5,-.03,.17],[x*1.04,1,.02,.19],[x,1.55,.01,.245],[x*.9,2.0,0,.27]],{seg:24,sub:8}),N);
      B.add(tube([[x*1.08+s*.168,.14,-.02,.022],[x*1.06+s*.173,.5,-.03,.022],[x*1.04+s*.192,1,.02,.022],[x+s*.244,1.55,.01,.022],[x*.9+s*.262,1.8,0,.02]],{seg:8,sub:6,flat:.6}),'#2b2f4a');
      C.add(tube([[x+f*.1,.14,-.16,.09],[x+f*.2,.15,-.04,.135],[x+f*.6,.125,.16,.13],[x+f*1.1,.1,.34,.115],[x+f*1.3,.085,.46,.05]],{seg:20,sub:6}),BL);C.add(tube([[x+f*.1,.03,-.2,.1],[x+f*.2,.03,-.02,.12],[x+f*.7,.03,.2,.12],[x+f*1.3,.03,.48,.07]],{seg:16,flat:.3}),'#050507')}
    put(A,'roba',g);put(B,'seti',g);put(C,'lluent',g)}

  /* tors: jaqueta, camisa, solapes, corbatí */
  const tor=G();tor.position.y=1.95;g.add(tor);const body=G();body.position.y=-1.95;tor.add(body);
  {const J=Part(),S=Part(),L=Part(),R=Part(),O=Part(),pw=(c,r)=>Math.sign(c)*Math.abs(c)**(2/SE)*r;
    J.add(grid(64,46,(u,v)=>{const y=ROWS[0][0]+(ROWS[7][0]-ROWS[0][0])*v,a=u*TAU,c=Math.cos(a),s=Math.sin(a),open=y<2.12&&s>0?Math.exp(-((c/.22)**2))*(2.12-y)*.5:0;return[pw(c,prof(y,1)),y+open,pw(s,prof(y,2))]},1),N);
    for(const s of[-1,1])J.add(ball(24,18),N,[s*.5,3.06,0],{s:[.17,.17,.185],r:[0,0,-s*.3]}); /* espatlles */
    const V=v=>.02+.2*Math.pow(v,.8);S.add(cloth(2.36,3.3,v=>-V(v)-.03,v=>V(v)+.03,.02),WH);
    for(const y of[2.55,2.72,2.89])O.add(ball(12,10),GD,[0,y,chest(0,y)+.022],{s:[.02,.02,.012]});
    for(const s of[-1,1]){const wide=v=>v<.62?.02+.2*ss(0,.62,v):v<.66?.22-.1*(v-.62)/.04:.12-.05*(v-.66)/.34;
      L.add(cloth(2.3,3.3,v=>s*V(v*.95),v=>s*(V(v*.95)+wide(v)),.05),SA);
      L.add(tube([[s*.205,3.31,.13,.035],[s*.2,3.37,0,.05],[s*.1,3.39,-.15,.05],[0,3.395,-.185,.05]],{seg:12}),SA);
      /* coll de la camisa, llaç i butxaques */
      S.add(tube([[s*.03,3.33,.215,.02],[s*.12,3.37,.18,.035],[s*.2,3.4,.02,.04],[s*.12,3.42,-.14,.04],[0,3.42,-.17,.04]],{seg:12}),WH);
      R.add(tube([[s*.02,3.3,.275,.04],[s*.1,3.315,.285,.075],[s*.2,3.32,.265,.105],[s*.235,3.32,.25,.02]],{seg:18,sub:6,flat:.42}),RED);
      R.add(tube([[s*.04,3.29,.29,.012],[s*.12,3.305,.325,.014],[s*.19,3.31,.31,.006]],{seg:6}),tone(RED,-.35));
      L.add(tube([[s*.27,2.12,chest(.27,2.12),.018],[s*.44,2.14,chest(.44,2.14),.018]],{seg:8,sub:2}),SA)}
    R.add(ball(18,14),RED,[0,3.3,.3],{s:[.052,.062,.04]});
    const moc=(x,h,w,c)=>R.add(tube([[x,2.86,chest(x,2.86)+.005,.02],[x+.02,2.86+h*.55,chest(x,2.94)+.02,w],[x-.01,2.86+h,chest(x,3)+.02,.006]],{seg:10,flat:.4}),c);moc(-.36,.14,.055,RED);moc(-.3,.13,.045,tone(RED,.12));
    L.add(tube([[-.38,2.85,chest(.38,2.85)+.012,.014],[-.26,2.865,chest(.26,2.865)+.012,.014]],{seg:8,sub:2}),SA);
    O.add(ball(16,12),GD,[0,2.27,chest(0,2.27)+.015],{s:[.032,.032,.018]});O.add(extr(star(.06),.015,.008),GD,[.34,2.95,chest(.34,2.95)+.03],{r:[-.1,.5,0]});
    put(J,'vellut',body);put(S,'roba',body);put(L,'seti',body);put(R,'seti',body);put(O,'or',body)}

  /* ---- cap ---- */
  const hp=G();hp.position.y=3.42;body.add(hp);const hd=G();hd.position.y=HC-3.42;hp.add(hd);
  {const P=Part(),c0=C3(SK),c1=C3('#ee8467'),c=C3(0);
    P.add(faceGeo(150,110),(x,y,z)=>{const u=x/RX,v=y/RY,f=z>.1?1:0;return c.copy(c0).lerp(c1,f*cl(.5*(ga(u,v,.55,-.26,.2,.16)+ga(u,v,-.55,-.26,.2,.16))+.3*ga(u,v,0,-.17,.12,.08),0,1))});
    P.add(tube([[0,-.95,-.03,.2],[0,-.75,-.04,.185],[0,-.5,-.05,.21]],{seg:22}),tone(SK,-.06));
    for(const s of[-1,1]){P.add(tube([[s*.54,.1,-.04,.03],[s*.6,.17,-.07,.052],[s*.645,.08,-.09,.058],[s*.625,-.06,-.07,.048],[s*.565,-.15,-.03,.035]],{seg:14,sub:6}),SK);P.add(ball(18,14),tone(SK,-.12),[s*.575,.01,-.06],{s:[.04,.13,.07]});
      P.add(ball(10,8),tone(SK,-.35),at(s*.05,-.185,-.004),{s:[.02,.011,.015],flat:1})}
    put(P,'pell',hd)}
  /* boca: vuit obertures, de somriure tancat a ben oberta */
  const mouths=[];for(let m=0;m<8;m++){const o=m/7,q=G(),A=Part(),B=Part(),W=.17-.02*o,y0=-.335,up=x=>y0+.045*(x/W)**2,dn=x=>up(x)-(.012+.15*o)*Math.pow(Math.max(0,1-(x/W)**2),.6);
    if(m){A.add(grid(18,6,(u,v)=>{const x=(u*2-1)*W;return at(x,up(x)+(dn(x)-up(x))*v,.006)}),'#4a0f18',undefined,{flat:1});
      A.add(grid(18,3,(u,v)=>{const x=(u*2-1)*W*.9,h=Math.min(.05,(up(x)-dn(x))*.55);return at(x,up(x)-h*v,.014)}),'#ffffff',undefined,{flat:1});
      if(m>3)A.add(grid(12,4,(u,v)=>{const x=(u*2-1)*W*.55,t=Math.sin(Math.PI*u)*.04*o;return at(x,dn(x)+.008+t*(1-v),.011)},1),'#e2606b',undefined,{flat:1})}
    const X=[-1,-.7,-.35,0,.35,.7,1],lip=(f,r,d)=>X.map((k,i)=>[...at(k*W,f(k*W)+d*(i%6?1:0),.004),r*[.3,.75,1,1.05,1,.75,.3][i]]);
    B.add(tube(lip(up,.018,.006),{seg:10,sub:5}),'#c9655a');B.add(tube(lip(dn,.023,-.008),{seg:10,sub:5}),'#d67468');
    if(m)put(A,'roba',q);put(B,'pell',q);q.visible=!m;hd.add(q);mouths.push(q)}
  /* celles i ulleres */
  const brows=[-1,1].map(s=>{const b=G(),P=Part();P.add(tube([[...at(s*.1,.215,.012),.02],[...at(s*.2,.262,.018),.036],[...at(s*.31,.258,.014),.03],[...at(s*.4,.2,.006),.006]],{seg:12,sub:6,flat:.6}),'#4c2813');put(P,'cabell',b);hd.add(b);return b});
  {const P=Part(),Q=Part(),z=at(.2,.07)[2]+.075;for(const s of[-1,1]){const r={r:[0,s*.2,0]},p=[s*.222,.075,z-.005];P.add(extr(lens(.165,.11,s,.026),.03,.01,[lens(.165,.11,s,-.012)]),'#08090c',p,r);Q.add(extr(lens(.165,.11,s,-.008),.012,.004),'#141a2c',p,r);
      P.add(tube([[s*.4,.12,z-.04,.02],[s*.55,.12,z-.25,.02],[s*.6,.1,-.02,.02],[s*.6,.02,-.14,.022]],{seg:8,flat:.7}),'#08090c');Q.add(ball(8,6),'#d8dcea',[s*.375,.155,z],{s:[.014,.008,.008]})}
    P.add(tube([[-.065,.1,z+.02,.016],[0,.122,z+.032,.018],[.065,.1,z+.02,.016]],{seg:10}),'#08090c');put(P,'lluent',hd);put(Q,'lluent',hd)}
  /* cabell: casquet i flocs despentinats, com el de sempre */
  {const P=Part(),hc=(x,y)=>y>.1?tone(HR,.06):y<-.2?tone(HR,-.14):HR;
    P.add(grid(48,14,(u,v)=>{const a=u*TAU,c=Math.sin(a),lim=c>.25?.95+.2*(1-c):1.1+.9*ss(.2,-.5,c),th=.02+lim*v,r=1.05+.02*Math.sin(a*9);return[Math.cos(a)*Math.sin(th)*RX*r,Math.cos(th)*RY*r,Math.sin(a)*Math.sin(th)*RZ*r-.01]},1),hc);
    const rnd=k=>{const q=Math.sin(k*127.1)*43758.5;return q-Math.floor(q)},TN=[HR,tone(HR,.04),tone(HR,-.1),tone(HR,.07)];
    for(let r=0;r<3;r++)for(let i=0;i<15-r;i++){const k=r*20+i,a=(i-(14-r)/2)*.17+(rnd(k)-.5)*.08,x=Math.sin(a),z=Math.cos(a),sw=(rnd(k+9)-.35)*.17,len=.17+.1*rnd(k+3)+r*.03,top=.43+r*.02,ed=Math.abs(a)>.95?.1:0;
      P.add(tube([[x*.44,top,z*.46,.04],[x*.57+sw*.2,top-.1,z*.585,.075],[x*.6+sw*.6,top-.1-len*.55,z*.635,.062],[x*.585+sw*1.2,top-.13-len-ed,z*.625+.015,.008]],{seg:10,sub:6,flat:.6}),TN[Math.floor(rnd(k+5)*4)])}
    for(const s of[-1,1])for(let i=0;i<7;i++){const z=.3-i*.1,h=i<2?.0:.1-i*.05;P.add(tube([[s*.5,.36,z*.8,.05],[s*.575,.24,z,.062],[s*(.585-.006*i),h+.08,z+.02,.042],[s*.565,h-.02,z+.04,.006]],{seg:9,sub:5,flat:.55}),i%2?HR:tone(HR,.09))}
    for(let i=0;i<13;i++){const a=Math.PI+(i-6)*.2,x=Math.sin(a),z=Math.cos(a);P.add(tube([[x*.5,.3,z*.5,.1],[x*.6,-.05,z*.63,.12],[x*.54,-.27,z*.6,.07],[x*.5+.03*(i%3-1),-.42,z*.55,.01]],{seg:9,sub:5,flat:.6}),i%2?HR:tone(HR,-.08))}
    put(P,'cabell',hd)}
  /* barret de copa amb la cinta vermella i l'estrella */
  const hat=G();hd.add(hat);
  {const P=Part(),S=Part(),O=Part(),pf=[[.4,.02],[.85,.0],[.885,.018],[.885,.04],[.85,.055],[.56,.055],[.535,.09],[.522,.25],[.53,.46],[.565,.68],[.56,.715],[.52,.73],[.3,.73],[.001,.73]],m=pf.length-1;
    P.add(grid(72,m*4,(u,v)=>{const q=v*m,i=Math.min(m-1,Math.floor(q)),t=q-i,r=pf[i][0]+(pf[i+1][0]-pf[i][0])*t,y=pf[i][1]+(pf[i+1][1]-pf[i][1])*t,a=u*TAU,k=y<.07?Math.max(0,(r-.5)/.38)**2:0;return[Math.cos(a)*r,y+k*(.13*Math.cos(a)**2-.03),Math.sin(a)*r*1.02]},1),'#14151f');
    S.add(loft([[.075,.545,.555],[.085,.556,.567],[.24,.545,.556],[.25,.53,.54]],{seg:64,sub:4}),RED);
    O.add(extr(star(.17),.04,.022),'#ffc93c',[.3,.45,.475],{r:[-.04,.56,-.15]});put(P,'seti',hat);put(S,'seti',hat);put(O,'or',hat)}

  /* ---- braços amb colze, guants i micròfon ---- */
  const UL=.66,FL=.6,arms=[-1,1].map(s=>{const u=G(),f=G(),h=G(),A=Part(),B=Part(),C=Part(),H=Part(),O=Part(),fist=s<0;u.position.set(s*.535,3.08,0);body.add(u);f.position.y=-UL;u.add(f);h.position.y=-FL;f.add(h);
    A.add(tube([[0,.06,0,.15],[0,-.1,0,.178],[0,-.4,0,.155],[0,-UL,0,.145]],{seg:22,sub:8}),N);A.add(ball(18,14),N,[0,-UL,0],{s:.146});B.add(tube([[0,0,0,.146],[0,-.25,0,.14],[0,-FL+.07,0,.125],[0,-FL+.05,0,.11]],{seg:22,sub:8}),N);
    C.add(tube([[0,-FL+.1,0,.112],[0,-FL,0,.114],[0,-FL-.01,0,.09]],{seg:20}),WH);O.add(ball(10,8),GD,[s*.115,-FL+.025,0],{s:.02});
    /* mà amb guant: el palmell mira cap a +z */
    H.add(tube([[0,.02,0,.085],[0,-.1,0,.125],[0,-.22,.0,.13],[0,-.28,.005,.09]],{seg:18,sub:6,flat:.62}),WH);
    for(let i=0;i<4;i++){const x=(i-1.5)*.062,l=[.16,.19,.18,.14][i];H.add(tube(fist?[[x,-.25,-.01,.04],[x,-.34,.03,.043],[x,-.34,.12,.042],[x,-.27,.15,.038],[x,-.22,.12,.025]]:[[x,-.25,0,.04],[x*1.25,-.25-l*.5,.012,.041],[x*1.45,-.25-l,.045,.036],[x*1.5,-.28-l,.06,.012]],{seg:12,sub:5}),i%2?WH:'#f3f1ea')}
    H.add(tube(fist?[[-s*.09,-.1,.02,.045],[-s*.13,-.17,.09,.046],[-s*.06,-.22,.165,.042],[0,-.23,.17,.02]]:[[-s*.08,-.08,.01,.045],[-s*.17,-.16,.03,.046],[-s*.225,-.25,.05,.038],[-s*.235,-.28,.055,.014]],{seg:12,sub:5}),WH);
    put(A,'vellut',u);put(B,'vellut',f);put(C,'roba',f);put(O,'or',f);put(H,'roba',h);return{s,u,f,h}});
  {const m=G(),P=Part(),O=Part();P.add(loft([[-.34,.035,.035],[-.32,.045,.045],[.1,.058,.058],[.16,.07,.07]],{seg:22}),'#0b0c12');O.add(ring(.078,.016,28),GD,[0,.17,0],{r:[Math.PI/2,0,0]});O.add(ring(.05,.01,24),GD,[0,-.3,0],{r:[Math.PI/2,0,0]});O.add(ball(24,18),'#ffcf6a',[0,.25,0],{s:[.1,.108,.1]});for(const y of[.2,.25,.3])O.add(ring(Math.sqrt(1-((y-.25)/.108)**2)*.1,.006,28),'#8a6420',[0,y,0],{r:[Math.PI/2,0,0]});
    put(P,'lluent',m);put(O,'or',m);m.rotation.z=Math.PI/2;m.position.set(0,-.27,.075);arms[0].h.add(m)}

  /* dos ossos: la mà va al punt que li diem i el colze es doblega sol */
  const V3=(x,y,z)=>new THREE.Vector3(x,y,z),Q=()=>new THREE.Quaternion(),D=V3(0,-1,0),v=V3(),e=V3(),w=V3(),pole=V3(),q1=Q(),q2=Q(),mx=new THREE.Matrix4(),ux=V3(),uy=V3(),uz=V3();
  const reach=(a,tx,ty,tz,palm,fing)=>{v.set(tx,ty,tz).sub(a.u.position);const d=cl(v.length(),.25,UL+FL-.01);v.normalize();const c=(UL*UL+d*d-FL*FL)/(2*UL*d),h=UL*Math.sqrt(Math.max(0,1-c*c));
    pole.set(a.s*.75,-.75,-.45);pole.addScaledVector(v,-pole.dot(v)).normalize();e.copy(v).multiplyScalar(UL*c).addScaledVector(pole,h);w.copy(v).multiplyScalar(d).sub(e).normalize();e.normalize();
    q1.setFromUnitVectors(D,e);a.u.quaternion.copy(q1);q2.setFromUnitVectors(D,w);a.f.quaternion.copy(q1).invert().multiply(q2);
    /* mà: cap on van els dits i cap on mira el palmell */
    uy.copy(fing).normalize().negate();uz.copy(palm).addScaledVector(uy,-palm.dot(uy)).normalize();ux.crossVectors(uy,uz);mx.makeBasis(ux,uy,uz);q1.setFromRotationMatrix(mx);a.h.quaternion.copy(q2).invert().multiply(q1)};
  /* gestos de la mà lliure: [lloc, palmell, dits] */
  const GS={repos:[V3(.82,2.02,.22),V3(-.6,0,.5),V3(.15,-1,.25)],obert:[V3(1.28,2.75,.6),V3(-.1,.75,.65),V3(.8,.25,.5)],ample:[V3(1.45,3.35,.3),V3(0,.2,1),V3(.75,.65,.1)],explica:[V3(.72,2.6,.82),V3(-.45,.8,.3),V3(.15,.25,1)],barret:[V3(.86,4.72,.4),V3(-.8,-.2,-.3),V3(-.55,.5,-.1)]};
  const cur=GS.repos.map(a=>a.clone()),M1=V3(.35,-.1,-1),M2=V3(.95,.22,-.1);let ges='repos',next=0,mo=0,gi=0;
  const me={g,talk:0,smile:0,gesture:null,tip:0,bow:0,
    update(t,dt){
      if(me.tip)ges='barret';else if(me.gesture)ges=me.gesture;else if(!me.talk)ges='repos';else if(t>next){ges=['obert','explica','ample','explica'][gi++%4];next=t+.75+.35*Math.abs(Math.sin(gi*7))}
      const k=1-Math.exp(-dt*8);GS[ges].forEach((a,i)=>cur[i].lerp(a,k));
      const n=Math.sin(t*5.2)*.5+Math.sin(t*3.1+1)*.5,br=Math.sin(t*1.9)*.012,tk=me.talk;
      tor.rotation.set(me.bow*.2+tk*.02*n,Math.sin(t*1.1)*.05+tk*.05*Math.sin(t*2.1),Math.sin(t*.9)*.018);tor.position.y=1.95+br;
      hp.rotation.set(me.bow*.1+tk*(.05*n-.03),Math.sin(t*.8)*.1+tk*.07*Math.sin(t*2.7),tk*.05*Math.sin(t*1.7)-me.bow*.08);
      reach(arms[1],cur[0].x,cur[0].y+tk*n*.06+br,cur[0].z,cur[1],cur[2]);reach(arms[0],-.46,3.0+br+(tk?0:-.28),.66,M1,M2);
      const h=ss(.35,1,me.tip);hat.position.set(h*.2,.43+h*.36,-.03+h*.02);hat.rotation.set(-.13+h*.1,0,-.07-h*.3);
      /* la boca segueix el ritme de la veu */
      const op=tk?cl(.42+.4*Math.sin(t*21)+.35*Math.sin(t*13.3+1)+.15*Math.sin(t*34),.04,1):me.smile?.55:0;mo+=(op-mo)*Math.min(1,dt*26);const b=Math.round(mo*7);mouths.forEach((m,i)=>m.visible=i===b);
      brows.forEach((q,i)=>{q.position.y=.018*tk*(1+Math.sin(t*2.9+i*.6))+me.tip*.03})},
    dispose(){g.traverse(o=>{if(o.isMesh)o.geometry.dispose()});for(const k in MT)MT[k].dispose()}};
  me.update(0,1);return me}

/* retrat per als comentaris: d'aquí surt avatars/presentador.webp (fer-lo al moment encallava la partida) */
let PH=null;
function photo(){if(PH)return PH;const THREE=T(),R=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});R.setSize(520,760,false);R.toneMapping=THREE.NeutralToneMapping;const S=new THREE.Scene(),C=new THREE.PerspectiveCamera(20,520/760,.1,60),env=studioEnv(R),h=make(env);
  S.add(new THREE.HemisphereLight(0xdfeaff,0xe6c49a,1.5));const a=new THREE.DirectionalLight(0xfff0d6,2.6);a.position.set(3,5,6);S.add(a);const b=new THREE.DirectionalLight(0xbfd8ff,2);b.position.set(-4,3,-4);S.add(b);
  h.gesture='obert';h.smile=1;h.update(0,9);S.add(h.g);C.position.set(.15,4.1,11);C.lookAt(.15,3.75,0);R.render(S,C);PH=R.domElement.toDataURL('image/png');h.dispose();env.dispose();R.dispose();R.forceContextLoss();return PH}
window.Host={make,photo,studioEnv};

/* ================= L'AVIÓ ================= */
const HS=3.15; /* escala del presentador a la cabina */
/* per fora: el morro mira a +z; porta al costat -x. {g, door, banner, update(t)} */
function plane(){const THREE=T(),g=new THREE.Group(),P=Part(),RED='#e8484f',CR='#fff6e2',NV='#27384f',OR='#ffb52e';
  P.add(tube([[0,2.5,-27,.6],[0,2.2,-24,2.2],[0,1.2,-15,4.6],[0,0,-4,6.6],[0,0,10,7],[0,-.3,18,6.2],[0,-.8,23,4.2],[0,-1.1,25.6,1.6],[0,-1.1,26,.2]],{seg:36,sub:8}),(x,y,z)=>y>1.5?CR:y>.2?OR:RED);
  P.add(box(66,1,10),CR,[0,4.6,6]);P.add(box(66.4,1.06,2),RED,[0,4.6,2]);for(const s of[-1,1]){P.add(ball(14,10),RED,[s*33,4.6,6],{s:[1.6,.7,5]});P.add(tube([[s*17,2.2,-1,.6],[s*17,2.4,3,2.1],[s*17,2.4,11,2.3],[s*17,2.4,13.6,1.2]],{seg:20}),NV);P.add(box(13,.7,6),CR,[s*7,4.2,-23]);
    for(let k=0;k<5;k++){P.add(ball(14,10),'#bfe9fb',[s*(6.55-Math.max(0,k-3)*.4),1.9,14-k*4.4],{s:[.5,1.25,1.25]})}}
  P.add(extr([[-3,0],[4.5,0],[7,11],[2.5,11]],.9,.15),RED,[0,3.2,-22],{r:[0,Math.PI/2,0]});
  P.add(tube([[-3.4,2.6,19.2,1.2],[0,3.6,20.4,1.5],[3.4,2.6,19.2,1.2]],{seg:14}),'#7fd0ee');
  P.add(box(.5,9,5.6),'#1b1410',[-6.5,-.6,-5.5]);P.add(box(.4,9.8,.6),OR,[-6.75,-.6,-8.5]);P.add(box(.4,9.8,.6),OR,[-6.75,-.6,-2.5]);P.add(box(.4,.6,6.4),OR,[-6.75,4.2,-5.5]);
  for(const s of[-1,1])P.add(ball(14,10),NV,[s*5,-8,9],{s:[1,2.1,2.1]});P.add(ball(14,10),NV,[0,-4.8,-19],{s:[.7,1.3,1.3]});g.add(P.mesh());
  const props=[-1,1].map(s=>{const Q=Part();Q.add(box(1,11,.35),NV);Q.add(box(11,1,.35),NV);Q.add(ball(12,10),OR,[0,0,.3],{s:1.1});const m=Q.mesh();m.position.set(s*17,2.4,14.2);g.add(m);return m});
  const c=document.createElement('canvas');c.width=1024;c.height=150;{const x=c.getContext('2d');x.fillStyle='#fff6e2';x.fillRect(0,0,1024,150);x.fillStyle=RED;x.fillRect(0,0,1024,12);x.fillRect(0,138,1024,12);x.font='118px "Lilita One",sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('SAMBAPARTY!',512,82)}
  const tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=8;const bg=new THREE.PlaneGeometry(82,12,40,1),banner=new THREE.Group(),bm=new THREE.Mesh(bg,new THREE.MeshStandardMaterial({map:tx,side:THREE.DoubleSide,roughness:.9}));bm.rotation.y=-Math.PI/2;bm.position.set(0,2,-82);banner.add(bm);
  const ro=Part();for(const s of[-1,1])ro.add(tube([[0,3,-27,.12],[0,2+s*6,-41,.12]],{seg:6}),NV);banner.add(ro.mesh());g.add(banner);
  return{g,banner,door:new THREE.Vector3(-8,-5,-5.5),update(t){props.forEach((m,i)=>m.rotation.z=t*31+i);const a=bg.attributes.position;for(let i=0;i<a.count;i++){const u=a.getX(i);a.setZ(i,Math.sin(u*.16+t*6)*(1-(u+41)/82*.0)*1.5)}a.needsUpdate=true;bg.computeVertexNormals()}}}

/* per dins: la cabina, amb els jugadors asseguts, la pantalla al fons i el presentador al mig */
function makeShow(R,players,dieGeo,dieMat,vid){const THREE=T(),S=new THREE.Scene(),st=new THREE.Group(),C=new THREE.PerspectiveCamera(36,16/9,.5,400);S.add(st);S.background=new THREE.Color(0xbfe8fb);const env=studioEnv(R);S.environment=env;S.environmentIntensity=.45;
  const std=o=>new THREE.MeshStandardMaterial(o),add=(g,m,x,y,z,p)=>{const o=new THREE.Mesh(g,m);o.position.set(x||0,y||0,z||0);(p||st).add(o);return o};
  S.add(new THREE.HemisphereLight(0xfff4e0,0xb08a66,1.5));const key=new THREE.DirectionalLight(0xfff0d4,2.3);key.position.set(9,30,36);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-30,right:30,top:34,bottom:-30,near:1,far:120});key.shadow.bias=-.0006;key.shadow.normalBias=.05;S.add(key);
  /* --- buc: plafons, costelles, finestres amb el cel que passa --- */
  const RR=19,CY=9,HL=std({vertexColors:true,roughness:.75,side:THREE.DoubleSide}),a0=-.5,a1=Math.PI+.5;
  {const g=new THREE.CylinderGeometry(RR,RR,120,64,1,true);g.rotateX(Math.PI/2);const p=g.attributes.position,c=new Float32Array(p.count*3),A=new THREE.Color('#fff1d6'),B=new THREE.Color('#3fb8ad');for(let i=0;i<p.count;i++)(p.getY(i)<-1?B:A).toArray(c,i*3);g.setAttribute('color',new THREE.BufferAttribute(c,3));add(g,HL,0,CY,15).receiveShadow=true}
  const rib=std({color:0xff8f3a,roughness:.5}),steel=std({color:0x8c9bab,roughness:.4,metalness:.4}),dk=std({color:0x27384f,roughness:.7});
  for(let z=-38;z<60;z+=11){const r=add(new THREE.TorusGeometry(RR-.15,.5,10,60,a1-a0),rib,0,CY,z);r.rotation.z=a0}
  add(new THREE.BoxGeometry(34,1,120),std({color:0xb98a5e,roughness:.8}),0,-.5,15).receiveShadow=true;const rug=add(new THREE.BoxGeometry(11,.1,118),std({color:0xe0454c,roughness:.95}),0,.05,15);rug.receiveShadow=true;for(const s of[-1,1])add(new THREE.BoxGeometry(.7,.14,118),std({color:0xffc93c,roughness:.6}),s*5.4,.06,15);
  const ct=document.createElement('canvas');ct.width=512;ct.height=128;{const x=ct.getContext('2d'),q=x.createLinearGradient(0,0,0,128);q.addColorStop(0,'#58bdf0');q.addColorStop(1,'#c9f0ff');x.fillStyle=q;x.fillRect(0,0,512,128);x.fillStyle='#fff';for(const[a,b,r]of[[80,70,22],[110,62,28],[140,74,20],[330,40,16],[352,36,20],[376,44,14]])for(const o of[0,-512,512]){x.beginPath();x.arc(a+o,b,r,0,7);x.fill()}}
  const sky=new THREE.CanvasTexture(ct);sky.colorSpace=THREE.SRGBColorSpace;sky.wrapS=THREE.RepeatWrapping;sky.repeat.set(.25,1);const wm=new THREE.MeshBasicMaterial({map:sky});
  for(let z=-32.5;z<55;z+=11)for(const s of[-1,1]){const x=s*(RR-.5);const w=add(new THREE.CircleGeometry(2.7,32),wm,x,CY+4.6,z),f=add(new THREE.TorusGeometry(2.8,.42,12,36),steel,x,CY+4.6,z);w.rotation.y=f.rotation.y=-s*Math.PI/2;w.position.x-=s*.75;f.position.x-=s*.8}
  /* --- fons: mampara, pantalla i el llum de saltar --- */
  add(new THREE.CircleGeometry(RR,64),std({color:0x3fb8ad,roughness:.8}),0,CY,-40);add(new THREE.BoxGeometry(27,15.6,.8),dk,0,15.2,-39.2);
  const lc=document.createElement('canvas');lc.width=1024;lc.height=576;{const x=lc.getContext('2d'),q=x.createLinearGradient(0,0,0,576);q.addColorStop(0,'#ff8f3a');q.addColorStop(1,'#e8484f');x.fillStyle=q;x.fillRect(0,0,1024,576);x.save();x.translate(512,288);x.fillStyle='rgba(255,255,255,.13)';for(let i=0;i<16;i++){x.rotate(TAU/16);x.beginPath();x.moveTo(0,0);x.lineTo(-60,900);x.lineTo(60,900);x.fill()}x.restore();x.font='158px "Lilita One",sans-serif';x.textAlign='center';x.textBaseline='middle';x.lineWidth=26;x.lineJoin='round';x.strokeStyle='#27384f';x.strokeText('SAMBA',512,205);x.strokeText('PARTY',512,375);x.fillStyle='#ffd166';x.fillText('SAMBA',512,205);x.fillStyle='#fff';x.fillText('PARTY',512,375)}
  const lt=new THREE.CanvasTexture(lc);lt.colorSpace=THREE.SRGBColorSpace;const sm=new THREE.MeshBasicMaterial({map:lt,toneMapped:false}),vt=vid?new THREE.VideoTexture(vid):null;if(vt)vt.colorSpace=THREE.SRGBColorSpace;add(new THREE.PlaneGeometry(25.4,14.3),sm,0,15.2,-38.7);
  const lamp=[0,1].map(i=>{const m=new THREE.MeshBasicMaterial({color:i?0x1c4a2b:0xff3b3b});add(new THREE.SphereGeometry(1,18,14),m,-2+i*4,24.6,-38.6);return m});add(new THREE.BoxGeometry(8,2.8,.6),dk,0,24.6,-39.2);
  /* --- bancs --- */
  const seat=std({color:0xe0454c,roughness:.85});for(const s of[-1,1]){add(new THREE.BoxGeometry(6,1,52),seat,s*13.6,3.6,-8).castShadow=true;add(new THREE.BoxGeometry(1,5.5,52),seat,s*16.6,6.6,-8);for(let z=-32;z<20;z+=10)add(new THREE.BoxGeometry(4.6,3.2,.8),steel,s*13.8,1.6,z)}
  /* --- presentador i jugadors --- */
  const host=make(env);host.g.scale.setScalar(HS);host.g.position.set(0,.1,6);host.g.traverse(o=>{if(o.isMesh)o.castShadow=true});st.add(host.g);
  const home=players.map(p=>p.g.parent),n=players.length,row=Math.ceil(n/2),seats=players.map((p,i)=>{const s=i%2?1:-1,v=new THREE.Vector3(s*12.2,0,-2-(i>>1)*Math.min(10,28/Math.max(1,row)));st.add(p.g);p.sh.visible=false;p.spr.face=-s*.75;p.spr.material.map='sit';return v}),pos=seats.map(v=>v.clone());
  const dice=[],s={S,C,host,t:0};let sh='amfi',u0=0,tips=0,joy=false,pod=null;
  const P=(a,b,k)=>a+(b-a)*k,eo=k=>1-(1-k)**3;
  /* plans: [posició, mirada, camp de visió] segons els segons que fa que dura */
  const SH={amfi:u=>{const k=eo(cl(u/2,0,1));return[[P(-5,-2.5,k),P(11.5,12,k),P(41,35,k)],[0,P(10.6,11.2,k),0],38]},
    pantalla:u=>{const k=eo(cl(u/1.5,0,1));return[[P(6,0,k),P(12,14,k),P(8,-9,k)],[0,15,-39],38]},
    podi:u=>{const k=eo(cl(u/1.8,0,1));return[[P(-8,0,k),P(9,11,k),P(44,40,k)],[0,7.2,6],36]},
    sis:u=>{const k=eo(cl(u/1,0,1));return[[P(5,1.5,k),P(6,7.5,k),P(46,37,k)],[0,4.4,18],34]},
    festa:u=>{const k=eo(cl(u/1.2,0,1));return[[0,P(8,10,k),P(16,22,k)],[0,P(8,8.6,k),-10],42]},
    adeu:u=>{const k=eo(cl(u/1.6,0,1));return[[P(5,2,k),12.6,P(34,27,k)],[0,P(12.6,13.4,k),6],34]}};
  const drop=(k,v,x,z,y,o)=>{const m=add(dieGeo(),[1,2,v,v,v,1].map(q=>dieMat(q,k)));m.castShadow=true;m.scale.setScalar(o.s);m.visible=false;dice.push({m,t0:s.t+(o.w||0),x,z,h:y+2.5*o.s,a:o.a||0,q:o.q||.85})},clean=()=>dice.splice(0).forEach(d=>st.remove(d.m));
  s.shot=q=>{sh=q;u0=s.t;clean();if(pod)pod.visible=false;host.g.position.z=q==='podi'?-4:6;host.g.visible=!['pantalla','sis','festa'].includes(q);
    /* podi: els tres primers amb el dau que guanyen (or, plata i bronze) · sis: un dau gegant que cau i treu un 6 */
    if(q==='podi'){if(!pod){pod=new THREE.Group();st.add(pod);[[0,5,0xffc93c],[-8.6,3.2,0xcfd8e3],[8.6,2,0xd08a4e]].forEach(([x,h,c],i)=>{const b=add(new THREE.BoxGeometry(7.6,h,6),std({color:c,metalness:.45,roughness:.35}),x,h/2,14,pod);b.castShadow=b.receiveShadow=true})}pod.visible=true;[[6,0,5],[3,-8.6,3.2],[2,8.6,2]].forEach(([k,x,h],i)=>drop(k,k,x,14,h,{s:.95,w:.65+i*.14,a:-x*.02+(i?0:.25)}))}
    if(q==='sis')drop('w',6,0,18,0,{s:1.5,a:.38,q:.8});
    joy=q==='festa';players.forEach((p,i)=>{const z=joy||q==='adeu';p.spr.material.map=z?'win':'sit';p.spr.face=z?0:-Math.sign(seats[i].x)*.75;pos[i].copy(seats[i]);if(joy)pos[i].set((i-(n-1)/2)*Math.min(9,30/n),0,-5-(i%2)*5);else if(q==='adeu')pos[i].x*=.82});
    if(q==='adeu'){host.talk=0;host.smile=1;tips=s.t;lamp[0].color.set(0x4a1414);lamp[1].color.set(0x4dff7a)}};
  s.frame=(dt,aspect)=>{const t=s.t+=dt;sm.map=sh==='pantalla'&&vt&&vid.readyState>=2?vt:lt;sky.offset.x+=dt*.22;st.rotation.z=Math.sin(t*1.1)*.012;st.position.y=Math.sin(t*2.3)*.1;
    players.forEach((p,i)=>{p.g.position.copy(pos[i]);if(p.spr.material.map==='win')p.g.position.y+=Math.abs(Math.sin(t*6+i*1.1))*2.2;p.mii.update(C,t)});
    if(tips){const u=t-tips;host.tip=ss(0,.35,u)*(1-ss(1.5,1.95,u));host.bow=ss(.3,.7,u)*(1-ss(1.3,1.7,u))}host.update(t,dt);
    dice.forEach(d=>{if(t<d.t0)return;const q=cl((t-d.t0)/d.q,0,1),e=1-eo(q),b=q<.5?1-(q/.5)**2:q<.8?Math.sin((q-.5)/.3*Math.PI)*.2:Math.sin((q-.8)/.2*Math.PI)*.05;d.m.visible=true;d.m.position.set(d.x*(1+e*.4),d.h+b*20,d.z);d.m.rotation.set(e*11,d.a+e*7,e*5)});
    const[p,l,f]=SH[sh](t-u0);C.position.set(p[0]+Math.sin(t*.7)*.12,p[1]+Math.sin(t*.9)*.08,p[2]);if(C.fov!==f||C.aspect!==aspect){C.fov=f;C.aspect=aspect;C.updateProjectionMatrix()}C.lookAt(l[0],l[1],l[2]);R.shadowMap.needsUpdate=true;R.render(S,C)};
  s.end=()=>{players.forEach((p,i)=>{home[i].add(p.g);p.sh.visible=true;delete p.spr.face;p.spr.material.map=''});clean();host.dispose();st.traverse(o=>{if(o.isMesh)o.geometry.dispose()});[env,sky,lt,vt].forEach(x=>x&&x.dispose())};
  return s}
window.Show={make:makeShow,plane};
})();
