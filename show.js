/* SambaParty · gala de presentació: el presentador en 3D i el teatre (escena a part, no toca l'illa)
   Host.make() → {g, update(t,dt), talk, tip}   ·   Host.photo() → el retrat d'avatars/presentador.webp
   Show.make(R,players,…) → {frame(dt,aspect), shot(nom), spot(), open(), dice(), bye(), end()} */
(function(){
const T=()=>window.THREE,K=Fig.kit,{Part,loft,tube,ball,ring,tone}=K,TAU=Math.PI*2;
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

/* ================= EL TEATRE ================= */
/* contorns d'una lletra de la tipografia del joc, per fer-la en relleu de veritat */
function glyph(ch){const n=220,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d',{willReadFrequently:true});x.font='170px "Lilita One","Arial Black",sans-serif';x.textAlign='center';x.fillStyle='#fff';x.fillText(ch,n/2,180);const w=x.measureText(ch).width,d=x.getImageData(0,0,n,n).data,A=(i,j)=>d[(j*n+i)*4+3]/255,seg=new Map();
  const ky=p=>Math.round(p[0]*4096)+'_'+Math.round(p[1]*4096);
  for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){const a=A(i,j),b=A(i+1,j),e=A(i+1,j+1),f=A(i,j+1),k=(a>.5)|(b>.5)<<1|(e>.5)<<2|(f>.5)<<3;if(!k||k===15)continue;const l=(p,q)=>(.5-p)/(q-p),t=[i+l(a,b),j],r=[i+1,j+l(b,e)],o=[i+l(f,e),j+1],h=[i,j+l(a,f)],S=(p,q)=>seg.set(ky(p),[p,q]);
    ({1:()=>S(h,t),2:()=>S(t,r),3:()=>S(h,r),4:()=>S(r,o),5:()=>{S(h,t);S(r,o)},6:()=>S(t,o),7:()=>S(h,o),8:()=>S(o,h),9:()=>S(o,t),10:()=>{S(t,r);S(o,h)},11:()=>S(o,r),12:()=>S(r,h),13:()=>S(r,t),14:()=>S(t,h)})[k]()}
  const loops=[];while(seg.size){let[k,s]=seg.entries().next().value;const L=[];while(s){L.push(s[0]);seg.delete(k);k=ky(s[1]);s=seg.get(k)}if(L.length>24)loops.push(L.map((p,i)=>{let X=0,Y=0;for(let m=-2;m<=2;m++){const u=L[(i+m+L.length)%L.length];X+=u[0];Y+=u[1]}return[(X/5-n/2)/170,(180-Y/5)/170]}))}
  /* punts a distància regular, sense repetits, perquè la triangulació surti neta */
  const even=L=>{const n=L.length,D=[0];for(let i=1;i<=n;i++)D.push(D[i-1]+Math.hypot(L[i%n][0]-L[i-1][0],L[i%n][1]-L[i-1][1]));const N=Math.max(16,Math.round(D[n]/.026)),o=[];let j=0;for(let k=0;k<N;k++){const d=D[n]*k/N;while(D[j+1]<d)j++;const t=(d-D[j])/(D[j+1]-D[j]||1),a=L[j],b=L[(j+1)%n];o.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}return o};
  const ar=L=>Math.abs(L.reduce((s,p,i)=>{const q=L[(i+1)%L.length];return s+p[0]*q[1]-q[0]*p[1]},0));loops.sort((a,b)=>ar(b)-ar(a));return{w:w/170,loops:loops.map(even)}}

const HS=3.15; /* escala del presentador al teatre */
function makeShow(R,players,dieGeo,dieMat){const THREE=T(),S=new THREE.Scene(),st=new THREE.Group(),C=new THREE.PerspectiveCamera(36,16/9,.5,600);S.add(st);S.background=new THREE.Color(0x0a0508);const env=studioEnv(R);S.environment=env;
  const std=o=>new THREE.MeshStandardMaterial(o),add=(g,m,x,y,z,p)=>{const o=new THREE.Mesh(g,m);o.position.set(x||0,y||0,z||0);(p||st).add(o);return o};
  /* --- llums: sense caiguda amb la distància, més fàcils de dosificar --- */
  const hemi=new THREE.HemisphereLight(0xffe6d0,0x401018,0);st.add(hemi);
  const spot=(col,x,y,z,tx,ty,tz,ang,pen)=>{const l=new THREE.SpotLight(col,0,0,ang,pen,0);l.position.set(x,y,z);l.target.position.set(tx,ty,tz);st.add(l,l.target);return l};
  const key=spot(0xfff0d8,16,46,52,0,8,6,.2,.45),rimA=spot(0x9fc0ff,-34,34,-20,0,9,6,.34,.6),rimB=spot(0xffa860,34,34,-20,0,9,6,.34,.6),wash=spot(0xffe9cc,0,52,58,0,8,-18,.62,.8);
  key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.near=20;key.shadow.camera.far=140;key.shadow.bias=-.0008;key.shadow.normalBias=.05;
  /* --- fons amb raigs daurats --- */
  const cv=document.createElement('canvas');cv.width=1024;cv.height=512;{const c=cv.getContext('2d'),r=c.createRadialGradient(512,250,20,512,250,560);r.addColorStop(0,'#7d1a2a');r.addColorStop(.4,'#3d0a1c');r.addColorStop(1,'#0c0309');c.fillStyle=r;c.fillRect(0,0,1024,512);c.translate(512,250);const q=c.createLinearGradient(0,0,0,600);q.addColorStop(0,'rgba(255,196,110,.3)');q.addColorStop(1,'rgba(255,170,70,0)');c.fillStyle=q;for(let i=0;i<32;i++){c.rotate(TAU/32);c.beginPath();c.moveTo(0,0);c.lineTo(-15,620);c.lineTo(15,620);c.fill()}}
  const bt=new THREE.CanvasTexture(cv);bt.colorSpace=THREE.SRGBColorSpace;const back=add(new THREE.PlaneGeometry(150,64),new THREE.MeshBasicMaterial({map:bt,color:0x000000}),0,30,-46);
  /* --- escenari amb esglaons, cantell daurat i bombetes --- */
  const gold=std({color:0xffc04a,metalness:1,roughness:.24}),dark=std({color:0x2a0a14,roughness:.35,metalness:.2}),lamp=new THREE.MeshBasicMaterial({color:0}),lampB=lamp.clone(),bg=new THREE.SphereGeometry(.28,10,8);
  [[27,1.6],[23.5,3.2],[20,4.8]].forEach(([r,h],i)=>{const g=new THREE.CylinderGeometry(r*1.55,r*1.55,h,96);g.scale(1,1,.5);add(g,dark,0,h/2,-22).receiveShadow=true;const t=new THREE.TorusGeometry(r*1.55,.16,8,120);t.rotateX(Math.PI/2);t.scale(1,1,.5);add(t,gold,0,h,-22);
    const n=34+i*2;for(let k=0;k<n;k++){const a=Math.PI*(k+.5)/n;add(bg,k%2?lamp:lampB,Math.cos(a)*r*1.56,h-.8,-22+Math.sin(a)*r*.78)}});
  /* --- teló i bambolina --- */
  const vel=new THREE.MeshPhysicalMaterial({color:0x9a0f20,roughness:.75,sheen:1,sheenRoughness:.4,sheenColor:new THREE.Color(0xff5a4a),side:THREE.DoubleSide});
  const fold=(w,h,n,amp,sag)=>grid(n*10,14,(u,v)=>{const a=u*n*TAU;return[u*w,h*(1-v)-(sag?sag(u)*v:0),Math.sin(a)*amp*(.75+.25*v)+Math.sin(a*.5+1)*amp*.35]},1);
  const halves=[-1,1].map(s=>{const p=new THREE.Group();p.position.set(s*46,0,1.5);st.add(p);const m=add(fold(47,48,13,1.1),vel,0,0,0,p);m.scale.x=-s;m.receiveShadow=true;add(new THREE.BoxGeometry(47,.9,2.4),gold,-s*23.5,.6,0,p);return p});
  {const sag=u=>3.2*Math.abs(Math.sin(u*Math.PI*6)),fr=new THREE.CylinderGeometry(.12,.2,1.5,6);add(fold(104,11,26,.8,sag),vel,-52,37,4.5).receiveShadow=true;for(let i=0;i<156;i++){const u=(i+.5)/156;add(fr,gold,-52+u*104,36.5-sag(u),5.3)}}
  {const co=new THREE.CylinderGeometry(2.1,2.4,52,28),bl=new THREE.SphereGeometry(.6,12,10);for(const s of[-1,1]){add(co,gold,s*48,25,6.5);for(let k=0;k<13;k++)add(bl,k%2?lamp:lampB,s*46.2,3+k*3.4,8.7)}}
  /* --- SAMBAPARTY en relleu, daurat i amb la cara encesa --- */
  const face=std({color:0xfff0cf,emissive:0xffb84a,emissiveIntensity:0,roughness:.35}),letters=new THREE.Group();st.add(letters);{const M={},L=[...'SAMBAPARTY'].map(c=>M[c]||(M[c]=glyph(c))),W=L.reduce((a,l)=>a+l.w+.05,-.05),k=10.4;let x=-W*k/2;
    L.forEach(l=>{const g=extr(l.loops[0],.2,.026,l.loops.slice(1)),u=(x+l.w*k/2)/(W*k/2);g.scale(k,k,k);const m=add(g,[face,gold],x+l.w*k/2,23.5+(1-u*u)*3.2,-27,letters);m.rotation.z=-u*.1;m.userData.y=m.position.y;x+=(l.w+.05)*k})}
  const gl=document.createElement('canvas');gl.width=gl.height=128;{const c=gl.getContext('2d'),r=c.createRadialGradient(64,64,2,64,64,64);r.addColorStop(0,'rgba(255,220,150,1)');r.addColorStop(.4,'rgba(255,170,70,.35)');r.addColorStop(1,'rgba(255,140,40,0)');c.fillStyle=r;c.fillRect(0,0,128,128)}
  const gt=new THREE.CanvasTexture(gl),halo=add(new THREE.PlaneGeometry(120,44),new THREE.MeshBasicMaterial({map:gt,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}),0,28,-30);
  /* --- feixos de llum --- */
  const beam=(x,y,z,col,r,len)=>{const g=new THREE.CylinderGeometry(.5,r,len,36,1,true);g.translate(0,-len/2,0);const b=add(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{c:{value:new THREE.Color(col)},o:{value:0}},vertexShader:'varying float h;varying vec3 n,e;void main(){h=uv.y;vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',fragmentShader:'uniform vec3 c;uniform float o;varying float h;varying vec3 n,e;void main(){float r=pow(abs(dot(normalize(n),normalize(e))),2.2);gl_FragColor=vec4(c*o*r*pow(h,1.6),1.);}'}),x,y,z);b.renderOrder=5;return b};
  const main=beam(12,40,38,0xffe2b0,6.5,52);main.quaternion.setFromUnitVectors(new THREE.Vector3(0,-1,0),new THREE.Vector3(-12,-40,-32).normalize());
  const beams=[-40,-24,-8,8,24,40].map((x,i)=>beam(x,50,-12,i%2?0xffb45a:0xff8a6a,7,70));
  /* --- confeti daurat --- */
  const CN=320,cf=new THREE.InstancedMesh(new THREE.PlaneGeometry(.55,.85),std({metalness:.75,roughness:.3,side:THREE.DoubleSide}),CN),cp=[];cf.frustumCulled=false;cf.visible=false;st.add(cf);{const c=new THREE.Color();for(let i=0;i<CN;i++){cp.push({x:0,y:-9,z:0,vx:0,vy:0,vz:0,r:Math.random()*6,s:2+Math.random()*5});cf.setColorAt(i,c.set(['#ffc93c','#ffe9a8','#ff9d2e','#e0182f','#ffffff'][i%5]))}}
  /* --- terra de laca que reflecteix: es dibuixa el món cap per avall i es barreja a sota --- */
  const rt=new THREE.WebGLRenderTarget(8,8,{type:THREE.HalfFloatType}),uR={value:new THREE.Vector2(1,1)},fm=std({color:0x1a0a10,roughness:.3,metalness:.3});fm.onBeforeCompile=s=>{s.uniforms.tR={value:rt.texture};s.uniforms.uR=uR;s.fragmentShader='uniform sampler2D tR;uniform vec2 uR;\n'+s.fragmentShader.replace('#include <opaque_fragment>','{vec2 q=gl_FragCoord.xy/uR;vec3 r=vec3(0.);for(int i=-2;i<=2;i++)r+=texture2D(tR,q+vec2(float(i)*.0011,float(i)*.0035)).rgb*.2;outgoingLight+=r*.42;}\n#include <opaque_fragment>')};
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(260,200),fm);floor.rotation.x=-Math.PI/2;floor.position.z=30;floor.receiveShadow=true;S.add(floor);
  /* --- presentador i jugadors --- */
  const host=make();host.g.scale.setScalar(HS);host.g.position.set(0,0,6);st.add(host.g);
  const home=players.map(p=>p.g.parent),n=players.length,spots=players.map((p,i)=>{const x=(i-(n-1)/2)*Math.min(11.5,56/n);st.add(p.g);p.g.position.set(x,4.8,-19);p.sh.visible=false;p.spr.face=-x*.012;return p.g.position.clone()});
  const dice=[],s={S,C,host,t:0};let sh='fosc',u0=0,on=0,lit=0,opening=false,op=0,fl=0,tips=0;
  const P=(a,b,k)=>a+(b-a)*k,eo=k=>1-(1-k)**3,io=k=>k*k*(3-2*k);
  /* plans: [posició, mirada, camp de visió] segons els segons que fa que dura */
  const SH={fosc:u=>{const k=io(cl(u/5.5,0,1));return[[P(11,3.4,k),P(5.5,11.2,k),P(52,32,k)],[0,P(8.5,11.2,k),6],30]},
    gran:u=>{const k=eo(cl(u/2.6,0,1));return[[P(0,-5,k),P(11,12.5,k),P(34,67,k)],[0,P(11,16.5,k),P(6,-12,k)],P(34,40,k)]},
    colla:u=>{const k=io(cl(u/3.1,0,1)),w=Math.max(8,spots[n-1].x+1);return[[P(-w,w,k),P(10.5,12.5,k),8],[P(-w*.9,w*.9,k),11.6,-19],34]},
    daus:u=>{const k=eo(cl(u/4,0,1));return[[P(-15,-5,k),P(3.2,6.5,k),P(44,39,k)],[0,P(7,7.6,k),8],38]},
    adeu:u=>{const k=eo(cl(u/2.4,0,1));return[[P(6,2.6,k),P(11.5,13,k),P(33,25.5,k)],[.6,P(12.6,13.2,k),6],30]}};
  s.shot=q=>{sh=q;u0=s.t};
  s.spot=()=>{on=1};
  s.open=()=>{opening=true;fl=1;cf.visible=true;cp.forEach((c,i)=>{const d=i%2?1:-1,a=.5+Math.random()*.9,v=26+Math.random()*34;c.x=d*(44+Math.random()*4);c.y=2+Math.random()*5;c.z=8+Math.random()*10;c.vx=-d*Math.cos(a)*v;c.vy=Math.sin(a)*v+14;c.vz=(Math.random()-.5)*16})};
  s.dice=()=>[['w',6],[6,5],[3,3],[2,2]].forEach(([k,v],i)=>{const m=add(dieGeo(),[1,2,v,v,v,1].map(q=>dieMat(q,k)));m.castShadow=true;m.scale.setScalar(.78);m.visible=false;dice.push({m,t0:s.t+i*.16,x:[-15,-8.6,8.6,15][i],z:[12,16,16,12][i],a:[.35,-.2,.2,-.35][i]})});
  s.bye=()=>{host.talk=0;host.smile=1;tips=s.t};
  const dm=new THREE.Object3D();
  s.frame=(dt,aspect)=>{const t=s.t+=dt;
    /* llums que s'encenen */
    lit+=(on-lit)*Math.min(1,dt*9);if(opening)op=Math.min(1,op+dt/1.5);const o=ss(0,1,op),lt=ss(.12,.55,op);fl=Math.max(0,fl-dt*.9);
    key.intensity=3.6*lit;rimA.intensity=3.4*lit;rimB.intensity=3.8*lit;wash.intensity=2.5*lt;hemi.intensity=.1+.06*lit+.55*lt;S.environmentIntensity=.08+.18*lit+.3*lt;main.material.uniforms.o.value=.32*lit*(1-.6*lt);back.material.color.setScalar(.95*lt);
    const fk=lt<1&&lt>0?(Math.sin(t*70)>-.3?1:.35):1,a=Math.sin(t*9)>0;face.emissiveIntensity=(lt+fl*1.2*lt)*fk;halo.material.opacity=lt*(.5+fl*.5)*fk;lamp.color.setRGB(1,.72,.32).multiplyScalar(lt*(a?1.5:.5));lampB.color.setRGB(1,.85,.55).multiplyScalar(lt*(a?.5:1.5));
    halves.forEach(h=>h.scale.x=1-.8*o);
    beams.forEach((b,i)=>{b.material.uniforms.o.value=.3*lt;b.rotation.set(.28+Math.sin(t*.7+i)*.12,0,Math.sin(t*.9+i*1.3)*.42)});
    letters.children.forEach((m,i)=>{const k=ss(.05+i*.045,.4+i*.045,op);m.position.y=m.userData.y+(1-k)*26-Math.sin(k*Math.PI)*1.2});
    if(cf.visible){cp.forEach((c,i)=>{const d=Math.exp(-dt*1.5);c.vx*=d;c.vz*=d;c.vy=Math.max(-7-c.s*.4,c.vy*d-22*dt);c.y=Math.max(.06,c.y+c.vy*dt);const g=c.y<.1;if(!g){c.x+=(c.vx+Math.sin(t*c.s+c.r)*2)*dt;c.z+=c.vz*dt}dm.position.set(c.x,c.y,c.z);dm.rotation.set(g?-Math.PI/2:t*c.s+c.r,g?0:t*c.s*.7,c.r);dm.updateMatrix();cf.setMatrixAt(i,dm.matrix)});cf.instanceMatrix.needsUpdate=true}
    /* jugadors: quiets a les fosques, i salten quan s'obre el teló */
    players.forEach((p,i)=>{p.g.position.copy(spots[i]);if(lt>.3)p.g.position.y+=Math.abs(Math.sin(t*4.6+i*1.1))*1.6;p.mii.update(C,t)});
    if(tips){const u=t-tips;host.tip=ss(0,.35,u)*(1-ss(1.5,1.95,u));host.bow=ss(.3,.7,u)*(1-ss(1.3,1.7,u))}
    host.g.visible=sh!=='colla';host.update(t,dt);
    dice.forEach(d=>{if(t<d.t0)return;const q=cl((t-d.t0)/1.05,0,1),e=1-eo(q),b=q<.5?1-(q/.5)**2:q<.8?Math.sin((q-.5)/.3*Math.PI)*.2:Math.sin((q-.8)/.2*Math.PI)*.05;d.m.visible=true;d.m.position.set(d.x*(1+e*.4),1.95+b*26,d.z);d.m.rotation.set(e*11,d.a+e*7,e*5)});
    const[p,l,f]=SH[sh](t-u0);C.position.set(p[0]+Math.sin(t*.7)*.12,p[1]+Math.sin(t*.9)*.08,p[2]);if(C.fov!==f||C.aspect!==aspect){C.fov=f;C.aspect=aspect;C.updateProjectionMatrix()}C.lookAt(l[0],l[1],l[2]);
    /* reflex i imatge final */
    const b=R.getDrawingBufferSize(uR.value),w=Math.max(2,b.x/3|0),h=Math.max(2,b.y/3|0);if(rt.width!==w||rt.height!==h)rt.setSize(w,h);
    floor.visible=false;st.scale.y=-1;R.setRenderTarget(rt);R.render(S,C);R.setRenderTarget(null);st.scale.y=1;floor.visible=true;R.shadowMap.needsUpdate=true;R.render(S,C)};
  s.end=()=>{players.forEach((p,i)=>{home[i].add(p.g);p.sh.visible=true;delete p.spr.face});dice.forEach(d=>st.remove(d.m));host.dispose();st.traverse(o=>{if(o.isMesh)o.geometry.dispose()});cf.dispose();rt.dispose();env.dispose();bt.dispose();gt.dispose()};
  return s}
window.Show={make:makeShow};
})();
