/* SambaParty · personatges dels jugadors: cares 3D, skins (roba) i acompanyants
   Tot fet amb el modelador de figures.js. Unitats del Mii: els peus a 0, les espatlles a 1,02 i el mentó a 1,12.
   Afegir una cara = una funció a FACE + una línia a FACES. Afegir una skin = una funció a WEAR + una línia a SKINS. */
(function(){
const T=()=>window.THREE,K=Fig.kit,{loft,tube,Part,ball,ring,tone,mix,block,cap,arm,leg,hand,person,head,hair,gmat,smooth}=K,TAU=Math.PI*2;
const FACES=[['foto','La teva foto'],['guineu','Guineu'],['anec','Ànec'],['iaia','Iaia Magdalena'],['ninja','Ninja'],['castor','Pereira'],['pesols','Pèsols'],['gripau','Gripau'],['tronc','Tronc'],['pressec','Préssec'],['caca','Caca'],['peix','Peix'],['sushi','Sushi'],['bolet','Bolet'],['alberginia','Albergínia'],['girasol','Gira-sol'],['gnom','Gnom']].map(([id,name])=>({id,name}));
const SKINS=[['normal','Xandall'],['futbol','Futbolista'],['esquiador','Esquiador'],['granger','Granger'],['estilos','Amb estil'],['cavaller','Cavaller'],['rei','Rei'],['gilaba','Halal'],['catala','Català'],['centaure','Centaure'],['monjo','Monjo budista'],['nado','Nadó']].map(([id,name])=>({id,name}));
const HIP=.52,SH=1.02,CHIN=1.12;

/* ================= CARES =================
   Unitats de cap: centre a 0 i radi ≈ 1. Cada cara torna {g, skin, eyes, brows, mouths:{normal,happy,sad}, jaw, hat, bottom, s, tail} */
const piv=(P,pos,par)=>{const g=new (T().Group)(),m=P.mesh();g.position.set(...pos);m.position.set(-pos[0],-pos[1],-pos[2]);g.add(m);par.add(g);return g};
function skull(X,Y,Z,jaw,wide){const g=ball(36,28),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=y<0?1-jaw*y*y:1-.06*y*y,c=1+(wide||0)*Math.exp(-((y+.35)**2)*9);p.setXYZ(i,x*X*k*c,y*Y,z*Z*(y<0?1-jaw*.5*y*y:1))}g.computeVertexNormals();return g}
/* capsa ben arrodonida (superel·lipsoide) */
function boxy(X,Y,Z){const g=ball(44,32),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=(x**4+y**4+z**4)**-.25;p.setXYZ(i,x*k*X,y*k*Y,z*k*Z)}g.computeVertexNormals();return g}
const sz=(X,Y,Z)=>(x,y,d)=>[x,y,Z*Math.sqrt(Math.max(0,1-(x/X)**2-(y/Y)**2))+(d||0)];
/* ulls de dibuix animat: blanc, iris, pupil·la i llums. Van en un grup a part perquè puguin parpellejar */
function eyes(par,at,y,x,o){const P=Part(),w=o.w||.19,h=o.h||.24;
  for(const s of[-1,1]){const e=at(s*x,y,-.03),r=[0,s*(o.turn===undefined?.35:o.turn),s*(o.tilt||0)];
    if(!o.dot)P.add(ball(18,14),o.white||'#ffffff',e,{s:[w,h,.1],r,flat:1});
    const k=o.dot?1:.68;P.add(ball(16,12),o.iris||'#5a3a22',[e[0]-s*.02,e[1]-.01,e[2]+(o.dot?.03:.055)],{s:[w*k,h*k*.95,.07],r,flat:1});P.add(ball(12,10),'#15100e',[e[0]-s*.025,e[1]-.012,e[2]+(o.dot?.05:.095)],{s:[w*k*.62,h*k*.62,.05],r,flat:1});
    P.add(ball(8,6),'#ffffff',[e[0]+.045,e[1]+h*.32,e[2]+.135],{s:[.05,.06,.03],flat:1});P.add(ball(6,5),'#ffffff',[e[0]-.05,e[1]-h*.25,e[2]+.13],{s:.024,flat:1});
    if(o.lid)P.add(tube([[-w*1.1,-.02,.02,.02],[-w*.5,h*.8,.07,.045],[w*.5,h*.85,.07,.045],[w*1.15,.04,.0,.015]].map(v=>[v[0]*s,v[1],v[2],v[3]]),{seg:7}),o.lid,e,{r,flat:1});
    if(o.lash)for(const q of[.6,1])P.add(tube([[0,0,0,.026],[s*.09*q,.09,.0,.018],[s*.16*q,.2,-.02,.004]],{seg:5}),'#2a1a16',[e[0]+s*w*q*.9,e[1]+h*(1-.5*q),e[2]+.04],{flat:1})}
  return piv(P,[0,y,0],par)}
function brows(par,at,y,x,col,th,tilt){return[-1,1].map(s=>{const e=at(s*x,y,.04),b=piv(Part().add(tube([[-.2,-.02,0,.02],[0,.06,.04,th||.05],[.2,-.03,-.03,.015]],{seg:8}),col,e,{r:[0,s*.35,0],flat:1}),e,par);b.rotation.z=b.userData.z=s*(tilt||0);return b})}
/* tres boques sobre una superfície `at`: somriure, rialla i pena */
function mouths(par,at,y,w,col,o){o=o||{};const line=(pts,r,c)=>Part().add(tube(pts.map(([x,q,k])=>[...at(x*w,y+q,o.d||.01),k*r]),{seg:8}),c||col,[0,0,0],{flat:1});
  const n=line([[-1,.07,.5],[-.5,-.02,1],[0,-.05,1.1],[.5,-.02,1],[1,.07,.5]],.035),s=line([[-.75,-.1,.5],[-.35,-.01,1],[0,.02,1.1],[.35,-.01,1],[.75,-.1,.5]],.035);
  const h=Part(),c=at(0,y-.08,o.d||.01),q=ball(20,12),p=q.attributes.position;for(let i=0;i<p.count;i++){const yy=p.getY(i);p.setXYZ(i,p.getX(i),yy>0?yy*.25:yy,p.getZ(i))}q.computeVertexNormals();
  h.add(q,'#6d1826',[c[0],c[1]+.1,c[2]-.01],{s:[w*.9,.3,.1],flat:1});h.add(ball(12,8),'#f0717f',[c[0],c[1]-.08,c[2]+.035],{s:[w*.5,.1,.06],flat:1});if(!o.noTeeth)h.add(block(w*1.25,.09,.06,.02),'#ffffff',[c[0],c[1]+.1,c[2]+.06],{flat:1});
  const M={normal:n.mesh(),happy:h.mesh(),sad:s.mesh()};for(const k in M){par.add(M[k]);M[k].visible=k==='normal';M[k].castShadow=false}return M}
const blush=(P,at,x,y,c)=>{for(const s of[-1,1])P.add(ball(12,8),c||'#f58a7a',at(s*x,y,-.04),{s:[.17,.11,.07],r:[0,s*.65,0],flat:1})};
const G=()=>new (T().Group)();

const FACE={
guineu(){const g=G(),P=Part(),O='#ee7a26',W='#fff4e4',D='#3a221a',at=sz(1.0,.92,.9);
  const white=(x,y)=>y<-.12+.5*Math.max(0,Math.abs(x)-.22);
  P.add(skull(1.0,.92,.9,.22,.12),(x,y,z)=>z>-.35&&white(x,y)?W:y>.75?tone(O,.06):O);
  for(const s of[-1,1]){ /* galtes peludes, orelles amb punta fosca */
    for(const [y,l,r] of[[-.12,.34,.2],[-.34,.36,.22],[-.54,.24,.18]])P.add(tube([[s*.72,y,.18,r],[s*(.82+l*.5),y-.05,.1,r*.75],[s*(.86+l),y-.16,.02,.01]],{seg:9,flat:.6}),W);
    P.add(tube([[s*.5,.5,-.02,.4],[s*.6,.95,-.04,.31],[s*.7,1.35,-.05,.15],[s*.74,1.62,-.05,.02]],{seg:16,flat:.42}),(x,y)=>y>1.27?D:O);
    P.add(tube([[s*.53,.66,.1,.22],[s*.61,.97,.1,.2],[s*.69,1.27,.04,.03]],{seg:12,flat:.3}),'#ffd9c2')}
  P.add(tube([[0,.86,.28,.12],[.05,1.06,.3,.1],[.16,1.2,.26,.01]],{seg:8}),O);P.add(tube([[-.08,.86,.24,.1],[-.14,1.02,.26,.08],[-.1,1.14,.24,.01]],{seg:8}),tone(O,.12));
  /* morro */
  P.add(tube([[0,-.24,.5,.44],[0,-.27,.86,.31],[0,-.28,1.14,.2],[0,-.27,1.28,.13]],{seg:20}),(x,y,z)=>y>-.2+.12*(1-Math.min(1,Math.abs(x)*4))-.06*z?O:W);
  P.add(ball(16,12),'#2a1714',[0,-.17,1.3],{s:[.15,.115,.12]});P.add(ball(8,6),'#ffffff',[-.04,-.12,1.4],{s:[.035,.02,.02],flat:1});
  g.add(P.mesh());const m=(x,y,d)=>[x,y,1.0-Math.abs(x)*1.35+(d||0)];
  return{g,skin:O,glove:D,eyes:eyes(g,at,.16,.4,{w:.17,h:.22,iris:'#d98a1c',tilt:.18,lid:D}),brows:brows(g,at,.5,.4,D,.045,.1),mouths:mouths(g,m,-.5,.26,D,{noTeeth:1}),hat:{y:0,s:1},
    tail:{parts:P2=>P2.add(tube([[0,.5,-.16,.06],[.08,.42,-.42,.14],[.2,.6,-.62,.21],[.26,.9,-.6,.17],[.2,1.12,-.5,.02]],{seg:14}),(x,y)=>y>.9?W:O)}}},

anec(){const g=G(),P=Part(),Y='#ffcf2e',B='#ff8d1f',at=sz(.95,.98,.9);
  P.add(skull(.95,.98,.9,.12,.1),Y);
  for(const [x,l,q] of[[-.12,.3,-.5],[0,.46,.1],[.12,.32,.6]])P.add(tube([[x*.5,.9,.02,.13],[x+q*.1,1.02+l*.45,.0,.1],[x+q*.42,.98+l,.02,.01]],{seg:9,flat:.6}),tone(Y,x?.14:.05));
  for(const s of[-1,1])for(let k=0;k<3;k++)P.add(tube([[s*.84,-.2-k*.17,-.1,.15],[s*1.0,-.27-k*.17,-.14,.09],[s*1.1,-.38-k*.15,-.16,.005]],{seg:8,flat:.5}),tone(Y,.1));
  blush(P,at,.62,-.16,'#ff9a3d');
  /* bec: ample, pla i amb la punta cap amunt */
  const beak=(up)=>{const q=ball(28,16),p=q.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),t=Math.max(0,z);p.setXYZ(i,x*(.46+.1*t-.02),(up?(y>0?y*(.24-.1*t):y*.05):(y<0?y*.14:y*.03))+(up?.13*t*t:.06*t*t),z*.62)}q.computeVertexNormals();return q};
  P.add(beak(1),B,[0,-.2,.78]);for(const s of[-1,1])P.add(ball(8,6),'#b85a10',[s*.12,-.02,1.12],{s:[.045,.02,.06]});
  P.add(tube([[-.46,-.17,.8,.02],[-.44,-.19,1.05,.028],[0,-.08,1.37,.032],[.44,-.19,1.05,.028],[.46,-.17,.8,.02]],{seg:7}),tone(B,-.18));
  g.add(P.mesh());const J=Part().add(beak(0),tone(B,-.1),[0,-.24,.76]).add(ball(14,8),'#c2303c',[0,-.215,1.0],{s:[.26,.03,.2]});
  return{g,skin:Y,glove:Y,eyes:eyes(g,at,.22,.34,{w:.2,h:.27,iris:'#3b6fb0',turn:.28}),brows:brows(g,at,.62,.34,'#d48a12',.045,-.12),jaw:piv(J,[0,-.24,.62],g),pac:[[0,-.12,1.36,.9]],hat:{y:.02,s:.98},
    tail:{parts:P2=>{for(const [x,q] of[[-.07,-.05],[0,.06],[.07,-.02]])P2.add(tube([[x,.56,-.14,.09],[x*1.4,.62,-.3,.08],[x*1.8,.76+q,-.4,.01]],{seg:8,flat:.6}),Y)}}}},

iaia(){const g=G(),P=Part(),S='#f2c3a0',H='#d9d3e6',at=sz(.94,.98,.88);
  P.add(skull(.94,.98,.88,.2,.08),S);for(const s of[-1,1]){P.add(ball(12,10),S,[s*.93,-.08,-.02],{s:[.12,.2,.14]});P.add(ball(10,8),'#fff8ee',[s*.97,-.34,.04],{s:.085});P.add(ball(8,6),'#f2c14e',[s*.96,-.24,.04],{s:.04})}
  /* cabell blanc lila: casquet, rinxols i monyo */
  P.add(cap(.86,1.32,1.9,9,1.1),(x,y)=>y>4.6?tone(H,.2):y<3.9?tone(H,-.12):H,[0,-3.98*1.17,0],{s:[1.18,1.17,1.16]});
  for(let k=0;k<17;k++){const a=Math.PI*(-.14+1.28*k/16),c=Math.cos(a),s=Math.sin(a),y=.52+.16*s;P.add(ball(12,9),k%2?H:tone(H,.18),[c*.96,y-(1-Math.max(0,s))*.45,s*.74],{s:.2});if(k%2)P.add(ring(.1,.03,14),tone(H,-.16),[c*1.06,y-(1-Math.max(0,s))*.45,s*.74+.15],{r:[0,c*.8,0]})}
  for(let k=0;k<9;k++){const a=Math.PI+k/8*Math.PI;P.add(ball(10,8),k%2?H:tone(H,-.06),[Math.cos(a)*.9,-.42,Math.sin(a)*.78],{s:.24})}
  P.add(ball(20,14),H,[0,1.2,-.2],{s:[.42,.36,.4]});for(const [y,r] of[[1.08,.4],[1.22,.4],[1.36,.32]])P.add(ring(r,.05,26),tone(H,-.12),[0,y,-.2],{r:[Math.PI/2+.1,0,0]});P.add(tube([[-.62,1.34,-.1,.03],[.62,1.1,-.1,.03]],{seg:6,sub:2}),'#c2475e');for(const s of[-1,1])P.add(ball(10,8),'#c2475e',[s*.64,1.22-s*.12,-.1],{s:.07});
  /* ulleres rodones, arrugues i galtones */
  for(const s of[-1,1]){const e=at(s*.35,.06,.1);P.add(ring(.275,.032,30),'#e3ae3a',e,{r:[0,s*.22,0]});P.add(tube([[s*.62,.1,e[2]-.06,.025],[s*.85,.12,.42,.025],[s*.97,.08,.0,.025]],{seg:6}),'#e3ae3a');
    for(const q of[0,1])P.add(tube([[...at(s*.66,-.02-q*.09,.0),.012],[...at(s*.78,.01-q*.14,.0),.003]],{seg:5,sub:2}),tone(S,-.28),[0,0,0],{flat:1});P.add(tube([[...at(s*.2,-.28,.02),.012],[...at(s*.36,-.42,.015),.02],[...at(s*.38,-.58,.005),.006]],{seg:5}),tone(S,-.2),[0,0,0],{flat:1})}
  P.add(tube([[...at(-.1,.1,.12),.028],[...at(0,.15,.13),.028],[...at(.1,.1,.12),.028]],{seg:6}),'#e3ae3a');for(const y of[.56,.66])P.add(tube([[...at(-.2,y-.02,.0),.004],[...at(0,y,.008),.016],[...at(.2,y-.02,.0),.004]],{seg:5}),tone(S,-.2),[0,0,0],{flat:1});
  blush(P,at,.58,-.3,'#f5888c');P.add(ball(14,10),tone(S,-.05),at(0,-.16,.06),{s:[.14,.12,.13]});
  g.add(P.mesh());return{g,skin:S,eyes:eyes(g,at,.06,.35,{w:.15,h:.18,iris:'#4a7fb5',lash:1}),brows:brows(g,at,.4,.35,'#b9b2c8',.04,-.1),mouths:mouths(g,at,-.5,.3,'#c93a52',{d:.02}),hat:{y:.04,s:1.1}}},

/* mestre ninja: cabell curt i despentinat, blanc trencat amb una metxa del color del jugador, mirada tranquil·la, cella amb cicatriu, màscara de roba i bandana amb la placa de l'illa (una palmera) */
ninja(ch){const THREE=T(),g=G(),P=Part(),S='#eebb91',D='#3d4569',C=ch.color||'#e8504e',HR='#e9e2d3',at=sz(.93,.97,.88);
  const rr=y=>Math.sqrt(Math.max(0,1-(y/.97)**2)),pt=(a,y,o)=>{const r=rr(y),k=y<0?1-.16*(y/.97)**2:1;return[Math.sin(a)*(.93*r*k+o),y,Math.cos(a)*(.88*r*k+o)]};
  P.add(skull(.93,.97,.88,.16),S);for(const s of[-1,1]){P.add(ball(14,12),S,[s*.93,.02,-.04],{s:[.1,.2,.14],r:[0,s*.3,0]});P.add(ball(10,8),tone(S,-.2),[s*.985,.02,.0],{s:[.04,.11,.07],r:[0,s*.3,0]})}
  /* closca que segueix el cap entre dues vores que depenen de l'angle (0 = davant) */
  const shell=(y0,y1,o)=>{const NU=64,NV=18,pos=[],ix=[];for(let j=0;j<=NV;j++)for(let i=0;i<=NU;i++){const a=i/NU*TAU-Math.PI,t0=Math.acos(Math.min(1,y0(a)/.97)),t1=Math.acos(Math.max(-1,y1(a)/.97)),y=.97*Math.cos(t0+(t1-t0)*j/NV);const q=pt(a,y,o*Math.min(1,rr(y)*3));q[1]+=o*y/.97;pos.push(...q)}
    for(let j=0;j<NV;j++)for(let i=0;i<NU;i++){const a=j*(NU+1)+i,b=a+1,c=a+NU+1,d=c+1;ix.push(a,c,b,b,c,d)}const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));q.setIndex(ix);q.computeVertexNormals();return q};
  /* màscara: puja pel pont del nas i cap a les orelles */
  const me=a=>-.2+.16*Math.exp(-((a/.2)**2))+.1*smooth(.5,1.3,Math.abs(a))-.3*smooth(1.7,2.6,Math.abs(a));
  P.add(shell(me,()=>-.97,.045),D);P.add(ball(18,14),D,[0,-.2,.85],{s:[.14,.2,.13],r:[-.25,0,0]});
  P.add(tube(Array.from({length:49},(_,k)=>{const a=(k/48-.5)*TAU;return[...pt(a,me(a),.045),.024]}),{seg:7,sub:2}),tone(D,.16));
  for(const s of[-1,1])for(const [y0,y1] of[[-.3,-.18],[-.46,-.4],[-.62,-.62]])P.add(tube([[...pt(s*.28,y0-.02,.045),.004],[...pt(s*.6,(y0+y1)/2-.03,.05),.016],[...pt(s*1.05,y1,.045),.003]],{seg:6}),tone(D,-.28));
  /* cabell arran de cap, tapat pel davant per la bandana */
  P.add(shell(()=>.97,a=>.6-1.0*smooth(1.45,2.0,Math.abs(a)),.05),(x,y)=>y<.2?tone(HR,-.1):HR);
  for(const s of[-1,1])for(const [a,l,w] of[[1.22,-.02,.08],[1.4,.06,.08]])P.add(tube([[...pt(s*a,.42,.03),.07],[...pt(s*a,.26,.07),w],[...pt(s*(a-.05),l,.09),.004]],{seg:9,flat:.55}),tone(HR,-.06));
  for(let q=0;q<2;q++)for(let k=0;k<9-q;k++){const a=Math.PI+(k-(8-q)/2)*.27,y=q?-.08:.3;P.add(tube([[...pt(a,y,.03),.11],[...pt(a,y-.22,.1),.14],[...pt(a+(k%2?.09:-.09),y-.46-.05*(k%3),.17),.005]],{seg:9,flat:.6}),(k+q)%2?HR:tone(HR,-.1))}
  /* bandana amb vores */
  P.add(shell(()=>.69,()=>.37,.085),C);for(const y of[.375,.69])P.add(tube(Array.from({length:41},(_,k)=>[...pt(k/40*TAU,y,.075),.026]),{seg:7,sub:2}),tone(C,-.16));
  /* placa corbada, reblons i palmera gravada */
  const plate=(o,A,y0,y1)=>{const n=20,m=5,pos=[],ix=[];for(let j=0;j<=m;j++)for(let i=0;i<=n;i++)pos.push(...pt((i/n*2-1)*A,y1+(y0-y1)*j/m,o));for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+1,c=a+n+1,d=c+1;ix.push(a,c,b,b,c,d)}const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));q.setIndex(ix);q.computeVertexNormals();return q};
  P.add(plate(.135,.66,.395,.65),'#d3dae3',[0,0,0],{flat:1});
  {const L=[];for(let k=0;k<=12;k++)L.push([...pt((k/6-1)*.66,.65,.12),.022]);for(let k=0;k<=12;k++)L.push([...pt((1-k/6)*.66,.395,.12),.022]);L.push(L[0]);P.add(tube(L,{seg:7,sub:2}),'#98a3b1')}
  for(const s of[-1,1])for(const y of[.46,.535,.61])P.add(ball(8,6),'#7d8896',pt(s*.59,y,.13),{s:.019});
  const ln=(L)=>P.add(tube(L.map(([x,y,w])=>[...pt(x,.533+y,.128),w]),{seg:6}),'#3a4454',[0,0,0],{flat:1});
  ln([[-.05,-.085,.014],[-.015,-.02,.013],[.02,.035,.011]]);for(const [x,y] of[[-.15,-.005],[-.12,.06],[.0,.095],[.13,.07],[.17,.005]])ln([[.02,.035,.008],[.02+(x-.02)*.55,.035+(y-.035)*.5+.028,.014],[x,y,.003]]);ln([[-.16,-.09,.004],[-.04,-.082,.012],[.1,-.09,.004]]);
  /* ratllades de moltes batalles */for(const [x,y,u,v] of[[.27,.09,.42,-.03],[.36,.1,.46,.03],[-.44,-.03,-.3,-.09]])P.add(tube([[...pt(x,.533+y,.127),.003],[...pt((x+u)/2,.533+(y+v)/2,.128),.009],[...pt(u,.533+v,.127),.003]],{seg:5,sub:2}),'#8792a0',[0,0,0],{flat:1});
  /* cicatriu que travessa la cella i baixa cap a la galta */P.add(tube([[...at(.47,.36,.0),.006],[...at(.5,.2,.02),.02],[...at(.53,.02,.02),.02],[...at(.55,-.1,.0),.005]],{seg:6}),'#c9786a',[0,0,0],{flat:1});
  /* parpelles mig tancades: tot sota control */for(const s of[-1,1]){const e=at(s*.35,.12,-.03),q=new THREE.SphereGeometry(1,22,10,0,TAU,0,Math.PI*.43);P.add(q,tone(S,-.05),e,{s:[.185,.18,.2],r:[0,s*.35,-s*.06]});P.add(tube([-1,-.5,0,.5,1].map(u=>[u*.18,.04,.195*Math.sqrt(Math.max(0,1-u*u)),u*u>.9?.008:.017]),{seg:6}),'#2a1f26',e,{r:[0,s*.35,-s*.06],flat:1})}
  /* nus al clatell */
  P.add(ball(14,12),C,pt(Math.PI,.52,.16),{s:[.16,.14,.12]});g.add(P.mesh());
  const N=pt(Math.PI,.52,.2),tails=piv(Part().add(tube([[.04,N[1],N[2],.08],[.26,N[1]-.1,N[2]-.24,.15],[.44,N[1]-.34,N[2]-.4,.14],[.7,N[1]-.46,N[2]-.5,.02]],{seg:12,flat:.2}),C).add(tube([[-.04,N[1],N[2],.08],[-.02,N[1]-.28,N[2]-.2,.15],[-.12,N[1]-.62,N[2]-.3,.14],[.02,N[1]-.86,N[2]-.4,.02]],{seg:12,flat:.2}),tone(C,-.12)),N,g);
  /* flocs curts, cadascun cap on vol; s'amaguen sota els barrets. Tres són la metxa del color del jugador */
  const Q=Part();Q.add(ball(24,14),tone(HR,-.1),[0,.72,-.06],{s:[.68,.3,.62]});
  for(const [m,y,h,w,off] of[[13,.7,.2,.13,0],[10,.86,.27,.15,.3],[6,.96,.3,.15,.1]])for(let k=0;k<m;k++){const a=(k+off)/m*TAU,q=Math.max(.12,rr(Math.min(.94,y))),x=Math.sin(a),z=Math.cos(a),j=Math.sin(k*4.7+m),b=q*.93+.03,L=b+(.2+.07*j)*(1-.75*Math.max(0,z)),tw=.16*Math.cos(k*3.1+m);
    Q.add(tube([[x*b*.8,y-.05,z*b*.8,w*.8],[x*(b+.04),y+h*.4,z*(b+.04),w],[x*L*.95+z*tw*.5,y+h*.85+.05*j,z*L*.95-x*tw*.5,w*.62],[x*(L+.06)+z*tw,y+h+.09+.09*j,z*(L+.06)-x*tw,.004]],{seg:9,flat:.7}),a>.25&&a<1.05?(k%2?C:tone(C,.12)):(k+m)%3?HR:tone(HR,-.08))}
  const knot=Q.mesh();g.add(knot);
  return{g,skin:S,glove:D,own:robaNinja,stem:knot,eyes:eyes(g,at,.12,.35,{w:.16,h:.155,iris:'#3f6fa8',lid:'#2a1f26',tilt:.1}),brows:brows(g,at,.335,.35,'#b9ae9a',.045,.08),wag:tails,pac:[[0,-.46,1.0,.9]],hat:{y:.03,s:1.06},up:1.45}},

castor(){const g=G(),P=Part(),B='#8a5430',L='#d9ab78',D='#4a2a18',at=sz(1.0,.94,.9);
  P.add(skull(1.0,.94,.9,.12,.14),(x,y,z)=>z>.2&&Math.hypot(x*.9,y+.02)<.0?L:y>.6?tone(B,.06):B);
  for(const s of[-1,1]){P.add(ball(16,12),B,[s*.74,.72,-.1],{s:[.26,.26,.15]});P.add(ball(12,10),L,[s*.75,.72,.0],{s:[.16,.16,.08]});
    P.add(ball(20,16),L,[s*.23,-.33,.76],{s:[.38,.33,.34]});for(let k=0;k<3;k++)P.add(ball(6,5),D,[s*(.3+(k%2)*.12),-.26-k*.09,1.06-(k%2)*.05],{s:.022,flat:1});
    for(let k=0;k<2;k++)P.add(tube([[s*.42,-.28-k*.1,1.0,.012],[s*.85,-.2-k*.17,1.02,.01],[s*1.15,-.2-k*.2,.92,.003]],{seg:5}),D,[0,0,0],{flat:1});
    for(const [y,l] of[[-.3,.2],[-.5,.16]])P.add(tube([[s*.82,y,.05,.18],[s*(.95+l*.5),y-.08,.0,.1],[s*(.98+l),y-.2,-.03,.005]],{seg:8,flat:.6}),tone(B,-.06))}
  for(const [x,q] of[[-.16,-.2],[0,.05],[.15,.28]])P.add(tube([[x,.84,.1,.15],[x+q*.3,1.04,.14,.11],[x+q,1.2,.1,.01]],{seg:9}),x?B:tone(B,.1));
  P.add(ball(18,14),'#33190f',[0,-.06,1.08],{s:[.25,.17,.15]});P.add(ball(8,6),'#ffffff',[-.08,.02,1.2],{s:[.06,.03,.02],flat:1});P.add(ball(14,10),'#5a1d20',[0,-.58,.86],{s:[.22,.13,.12],flat:1});
  for(const s of[-1,1])P.add(block(.18,.34,.1,.04),'#fffbe8',[s*.095,-.64,1.02],{flat:1});
  blush(P,at,.72,-.14,'#b86a48');g.add(P.mesh());
  const J=Part().add(ball(16,10),L,[0,-.74,.72],{s:[.3,.16,.26]});
  return{g,skin:B,glove:B,eyes:eyes(g,at,.26,.36,{w:.17,h:.22,iris:'#3a2114'}),brows:brows(g,at,.62,.36,D,.06,-.08),jaw:piv(J,[0,-.68,.45],g),pac:[[0,-.62,1.06,.9]],hat:{y:0,s:1.02},
    tail:{parts:P2=>{P2.add(tube([[0,.5,-.14,.09],[0,.4,-.3,.1],[0,.38,-.42,.08]],{seg:10}),B);P2.add(ball(20,14),(x,y,z)=>Math.abs(Math.sin(z*9+x*5))<.16||Math.abs(Math.sin(z*9-x*5))<.16?'#3d2315':'#6b4028',[0,.43,-.62],{s:[.2,.05,.32],r:[.22,0,0]})}}}},

pesols(){const g=G(),V='#4f9e2e',P=Part(),LG='#9bd34a',E=G();
  /* tavella oberta: la meitat del darrere, forrada per dins, amb vores i cuetes */
  const THREE=T(),q=THREE.MathUtils,half=(k,c,flip)=>{const s=new THREE.SphereGeometry(1,40,36,Math.PI-.42,Math.PI+.84),p=s.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),r=Math.sqrt(Math.max(0,1-y*y))||1e-3,f=(1-y*y*y*y)**.62/r;p.setXYZ(i,p.getX(i)*f*.78*k,y*1.78*k,p.getZ(i)*f*.6*k)}s.computeVertexNormals();if(flip){const ix=s.index.array;for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+1];ix[i+1]=t}const n=s.attributes.normal;for(let i=0;i<n.count;i++)n.setXYZ(i,-n.getX(i),-n.getY(i),-n.getZ(i))}P.add(s,c)};
  half(1,(x,y)=>mix(V,'#6cbb3c',.5+.5*Math.sin(x*9)));half(.94,'#c4e88a',true);
  for(const s of[-1,1])P.add(tube(Array.from({length:13},(_,k)=>{const y=Math.cos(k/12*Math.PI),r=(1-y**4)**.62,a=-.42;return[s*Math.cos(a)*.78*r,y*1.78,-Math.sin(a)*.6*r,.065*(k%12?1:.4)]}),{seg:8}),'#7cc844');
  const SP=Part();SP.add(tube([[0,1.7,0,.1],[.04,1.95,-.04,.07],[.2,2.12,-.02,.06]],{seg:8}),V);SP.add(tube(Array.from({length:12},(_,k)=>{const a=k*.75,r=.26-k*.018;return[.34+Math.cos(a)*r-.2,2.12+Math.sin(a)*r+.06,k*.012,.03]}),{seg:6}),'#6cbb3c');for(const a of[-.6,.5,1.6])P.add(tube([[0,1.74,0,.07],[Math.sin(a)*.26,1.72,Math.cos(a)*.26,.12],[Math.sin(a)*.5,1.5,Math.cos(a)*.5,.01]],{seg:8,flat:.3}),'#6cbb3c');P.add(tube([[0,-1.72,0,.07],[-.05,-1.88,.06,.01]],{seg:6}),V);
  const ys=[1.02,.0,-1.02],M={normal:G(),happy:G(),sad:G()},Br=[];
  ys.forEach((y,i)=>{const r=[.53,.6,.53][i];P.add(ball(26,20),i===1?LG:tone(LG,.08),[0,y,.22],{s:r});const at=(x,v,d)=>{const X=x*.62,Y=v*.62;return[X,y+Y,.22+Math.sqrt(Math.max(0,r*r-X*X-Y*Y))+(d||0)*.7]};
    for(const s of[-1,1])P.add(ball(10,8),'#7fb83a',at(s*.52,-.2,-.02),{s:[.085,.05,.03],r:[0,s*.6,0],flat:1});
    const e=Part();for(const s of[-1,1]){const a=at(s*.28,.14,-.01);e.add(ball(14,10),'#ffffff',a,{s:[.115,.15,.06],flat:1});e.add(ball(12,10),'#1c2a12',[a[0]-s*.015,a[1],a[2]+.035],{s:[.07,.1,.045],flat:1});e.add(ball(6,5),'#ffffff',[a[0]+.025,a[1]+.05,a[2]+.08],{s:.025,flat:1})}E.add(piv(e,[0,y+.087,0],E));
    const m=mouths(g,at,-.3,[.26,.34,.24][i],'#35601a',{noTeeth:1});for(const k in m){m[k].visible=true;M[k].add(m[k])}Br.push(...brows(g,at,.56,.28,'#4f8a26',.04,[.1,-.1,.2][i]))});
  const stem=SP.mesh();g.add(P.mesh(),stem);g.add(E);for(const k in M){g.add(M[k]);M[k].visible=k==='normal'}
  return{g,skin:LG,glove:LG,blink:E.children,brows:Br,mouths:M,stem,pac:[1.02,0,-1.02].map((y,i)=>[0,y-.2,[.72,.79,.72][i],.62]),hat:{y:1.0,s:.64},bottom:1.72,s:.385}},

/* gripau: cara ben grassona, amb galtes inflades i papada; ulls grossos a dalt de tot i boca d'orella a orella */
gripau(){const g=G(),P=Part(),V='#5fae3c',Y='#e6efa2',D='#3f8a2b',B=[[0,.02,0,1.16,.8,.94],[.6,-.32,.3,.72,.56,.66],[-.6,-.32,.3,.72,.56,.66],[0,-.52,.2,.9,.46,.76]];
  /* una sola superfície: cap, dues galtes i papada fosos (radi en cada direcció des del centre) */
  const R=(x,y,z)=>{let s=0;for(const [a,b,c,X,Y1,Z] of B){const A=(x/X)**2+(y/Y1)**2+(z/Z)**2,H=(x*a)/X**2+(y*b)/Y1**2+(z*c)/Z**2,C=(a/X)**2+(b/Y1)**2+(c/Z)**2-1,q=H*H-A*C;if(q>0){const t=(H+Math.sqrt(q))/A;if(t>0)s+=t**9}}return s**(1/9)};
  const at=(x,y,d)=>{let a=0,b=1.6;for(let k=0;k<22;k++){const m=(a+b)/2,l=Math.hypot(x,y,m)||1;l<R(x/l,y/l,m/l)?a=m:b=m}return[x,y,a+(d||0)]};
  const q=ball(64,48),p=q.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=R(x,y,z);p.setXYZ(i,x*r,y*r,z*r)}q.computeVertexNormals();
  P.add(q,(x,y,z)=>mix(y>.45?tone(V,.06):V,Y,smooth(-.3,-.42,y-.1*x*x)*smooth(-.1,.25,z)));
  for(const [x,y,r] of[[0,.52,.1],[-.2,.42,.065],[.21,.45,.075],[.95,.2,.09],[-.95,.22,.08],[1.02,.02,.06],[-1.04,.0,.065]]){const e=at(x,y,-.015);P.add(ball(12,8),D,e,{s:[r,r*.8,.035],r:[-y*.7,x*.95,0],flat:1})}
  const E=(x,y,d)=>{const dx=Math.abs(x)-.5,dy=y-.7;return[x,y,.36+Math.sqrt(Math.max(0,.16-dx*dx-dy*dy))+(d||0)]};
  for(const s of[-1,1]){P.add(ball(24,18),V,[s*.5,.7,.36],{s:.4});P.add(ball(8,6),'#2a3a18',at(s*.13,.1,.0),{s:[.035,.025,.02],flat:1});
    /* plec al final del somriure: marca la galta */P.add(tube([[...at(s*.74,-.02,.0),.006],[...at(s*.84,-.13,.008),.024],[...at(s*.82,-.27,.0),.006]],{seg:7}),tone(V,-.3),[0,0,0],{flat:1});
    P.add(ball(14,10),'#f39a8a',at(s*.98,-.2,-.03),{s:[.17,.12,.06],r:[0,s*.95,0],flat:1})}
  /* plec de la papada */P.add(tube([[...at(-.5,-.66,.0),.004],[...at(-.25,-.74,.006),.018],[...at(0,-.765,.006),.022],[...at(.25,-.74,.006),.018],[...at(.5,-.66,.0),.004]],{seg:7}),tone(Y,-.2),[0,0,0],{flat:1});
  g.add(P.mesh());
  return{g,skin:V,glove:V,eyes:eyes(g,E,.7,.5,{w:.24,h:.26,iris:'#e0b02a',turn:.25,lid:D}),brows:brows(g,E,1.04,.5,D,.045,-.08),mouths:mouths(g,at,-.2,.7,'#2a4a1a',{noTeeth:1}),hat:{y:.2,s:1.14,big:{gilaba:{y:.42,s:1.42},cavaller:{y:.44,s:1.32}}},up:1.2}},

/* tronc: un cilindre d'escorça amb el tall de dalt, anells i una branqueta amb fulla */
tronc(){const g=G(),P=Part(),B='#7a5232',W='#e8c58a',q=ball(36,28),p=q.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),d=Math.hypot(x,z)||1,k=Math.min(1,(1-Math.abs(y))*6)*.9;p.setXYZ(i,x/d*k,Math.max(-1,Math.min(1,y*1.3))*.95,z/d*k)}q.computeVertexNormals();
  P.add(q,(x,y,z)=>y>.93?(Math.sin(Math.hypot(x,z)*34)>0?W:tone(W,-.12)):Math.sin(Math.atan2(x,z)*16+Math.sin(y*6)*.8)>.55?tone(B,-.2):y>.8?tone(B,.06):B);
  P.add(tube([[.8,.3,0,.09],[1.05,.45,.05,.07],[1.2,.62,.05,.04]],{seg:8}),tone(B,-.05));P.add(ball(12,8),'#5fae3c',[1.3,.72,.08],{s:[.2,.07,.12],r:[0,0,.6]});
  g.add(P.mesh());const at=(x,y,d)=>[x,y,Math.sqrt(Math.max(0,.81-x*x))+(d||0)];
  return{g,skin:B,glove:B,eyes:eyes(g,at,.1,.32,{w:.17,h:.21,iris:'#3a2a1a'}),brows:brows(g,at,.42,.32,'#3a2414',.05,-.08),mouths:mouths(g,at,-.42,.3,'#3a1a10',{d:.02}),hat:{y:-.02,s:.98}}},

/* préssec com l'emoji: dos lòbuls a dalt amb el solc, punta suau a baix, de groc a vermell, i dues fulles */
pressec(){const g=G(),P=Part(),at=sz(1.05,1.0,.95),q=ball(40,30),p=q.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),u=x+.25*z,dip=.2*Math.exp(-((u/.22)**2))*Math.max(0,y)**2,tip=y<0?1+.16*(1-Math.min(1,Math.hypot(x,z)*1.4))*(-y):1;p.setXYZ(i,x*1.05,y*tip-dip,z*.95)}q.computeVertexNormals();
  P.add(q,(x,y)=>mix('#ffd76a','#ff5f5a',Math.max(0,Math.min(1,.55+x*.45-y*.35))));
  P.add(tube([[-.2,.86,-.1,.03],[-.55,.62,.55,.035],[-.78,.12,.62,.03],[-.66,-.4,.62,.02]],{seg:6}),'#e8504e',[0,0,0],{flat:1});
  P.add(tube([[0,.75,0,.06],[.02,1.0,0,.05]],{seg:6,sub:2}),'#6a4020');for(const [r,c] of[[.5,'#4fa83a'],[-.6,'#3f8f2e']])P.add(ball(16,8),c,[.08+r*.28,1.02,.05],{s:[.34,.06,.16],r:[0,r,r*.6]});
  blush(P,at,.58,-.22,'#ff4f6a');g.add(P.mesh());
  return{g,skin:'#ff9a6e',glove:'#ffab7a',eyes:eyes(g,at,.1,.32,{w:.17,h:.22,iris:'#5a3a22'}),brows:brows(g,at,.43,.32,'#a2503a',.04,-.06),mouths:mouths(g,at,-.42,.3,'#a13a3a'),hat:{y:-.04,s:1.02}}},

/* caca: tres pisos en espiral i la punta, amb cara simpàtica */
caca(){const g=G(),P=Part(),C='#8a5a2b',T=[[1.05,.55,1.0,-.45],[.8,.45,.78,.15],[.52,.35,.5,.62]];
  T.forEach(([X,Y,Z,c],k)=>P.add(ball(28,18),(x,y)=>y>c+Y*.4?tone(C,.12):C,[0,c,0],{s:[X,Y,Z]}));
  P.add(tube([[0,.8,0,.3],[.05,1.0,.02,.2],[.18,1.12,.08,.08],[.24,1.05,.14,.02]],{seg:10}),tone(C,.1));
  const at=(x,y,d)=>{const [X,Y,Z,c]=y<-.12?T[0]:T[1];return[x,y,Z*Math.sqrt(Math.max(0,1-(x/X)**2-((y-c)/Y)**2))+(d||0)]};
  blush(P,at,.55,-.45,'#d98a6a');g.add(P.mesh());
  return{g,skin:C,glove:C,eyes:eyes(g,at,.15,.3,{w:.17,h:.21,iris:'#3a2414'}),brows:brows(g,at,.42,.3,'#4a2a12',.045,-.06),mouths:mouths(g,at,-.42,.34,'#4a1a10'),hat:{y:.22,s:.8}}},

/* peix: cap de peix amb llavis, aletes, aleta de dalt i cua */
peix(){const g=G(),P=Part(),O='#ff8a2a',W='#fff2dc',at=sz(.95,.95,1.0);
  P.add(skull(.95,.95,1.0,.05,.05),(x,y,z)=>y<-.35&&z>0?W:Math.sin(x*14)*Math.sin(y*14+z*6)>.6?tone(O,.12):O);
  for(const s of[-1,1]){P.add(tube([[s*.85,-.1,-.1,.15],[s*1.15,-.05,-.25,.12],[s*1.35,.05,-.45,.02]],{seg:8,flat:.25}),(x,y)=>tone(O,-.1+.1*Math.sin(y*30)));P.add(tube([[s*.0,-.42,.9,.08],[s*.18,-.4,.92,.11],[s*.32,-.38,.85,.06]],{seg:8}),'#ff6f8f')}
  P.add(tube([[0,.85,.3,.08],[0,1.2,0,.22],[0,1.05,-.6,.06]],{seg:10,flat:.2}),tone(O,-.15));
  g.add(P.mesh());
  return{g,skin:O,glove:O,eyes:eyes(g,at,.18,.4,{w:.22,h:.25,iris:'#2a6ab0',turn:.4}),brows:brows(g,at,.5,.4,tone(O,-.35),.04,-.1),mouths:mouths(g,at,-.4,.24,'#c0405a',{noTeeth:1}),hat:{y:.05,s:1},
    tail:{parts:P2=>P2.add(tube([[0,.5,-.18,.08],[0,.52,-.4,.1],[0,.75,-.6,.22],[0,.3,-.62,.2]],{seg:10,flat:.15}),O)}}},

/* sushi: nigiri d'arròs amb el salmó a sobre, una cinta d'alga i una mica de wasabi */
sushi(){const g=G(),P=Part(),R='#fffaf0',S='#ff8552',at=(x,y,d)=>[x,y,.86*Math.max(0,1-(x/1.08)**4-((y+.24)/.74)**4)**.25+(d||0)];
  P.add(boxy(1.08,.74,.86),R,[0,-.24,0]);
  /* grans d'arròs que sobresurten, fora de la cara */
  for(let k=0;k<60;k++){const rn=q=>{const v=Math.sin(k*q)*43758.5;return v-Math.floor(v)},a=rn(12.99)*TAU,y=-.58+rn(78.23)*.76,c=Math.cos(a),s=Math.sin(a);if(s>.45&&Math.abs(c)<.85)continue;const q=(Math.abs(c)**4+Math.abs(s)**4+Math.abs((y+.24)/.74)**4)**-.25,m=(1-((y+.24)/.74)**4)**.25/(Math.abs(c)**4+Math.abs(s)**4)**.25;P.add(ball(8,6),k%3?'#ffffff':'#f3ead8',[c*1.07*m,y,s*.85*m],{s:[.1,.06,.07],r:[0,-a,(k%5-2)*.4]})}
  /* alga a baix */
  {const n=[],rr=(y,o)=>(1-((y+.24)/.74)**4)**.25+o;for(const [y,o] of[[-.975,.05],[-.965,.05],[-.95,.05],[-.92,.05],[-.87,.05],[-.8,.05],[-.7,.05],[-.68,-.02]])n.push([y-.03*Math.min(1,Math.max(0,(-.7-y)/.2)),1.08*rr(y,o),.86*rr(y,o)]);P.add(loft(n,{seg:56,sub:3,mod:a=>(Math.cos(a)**4+Math.sin(a)**4)**-.25}),'#1f3a2c')}
  /* tall de salmó que cau pels costats, amb les vetes blanques */
  const dr=x=>-.2*x*x,q=boxy(1.2,.27,1.0),p=q.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+dr(p.getX(i)));q.computeVertexNormals();P.add(q,S,[0,.6,0]);
  for(let k=0;k<6;k++){const x0=-.9+k*.36;P.add(tube(Array.from({length:15},(_,i)=>{const a=(i/14)*Math.PI*1.06-.03*Math.PI,c=Math.cos(a),s=Math.sin(a),x=x0-.16*c+.05*s,m=Math.max(0,1-(x/1.2)**4)**.25;return[x,.6+dr(x)+.27*m*Math.sign(s)*Math.abs(s)**.5,1.0*m*Math.sign(c)*Math.abs(c)**.5,.03]}),{seg:7,flat:.7}),'#ffd9c2',[0,0,0],{flat:1})}
  const W=Part().add(ball(14,10),'#8fc93f',[.05,.93,.1],{s:[.24,.16,.2]}).add(ball(10,8),'#a9dc5a',[.0,1.06,.08],{s:[.13,.12,.12]}).add(tube([[.02,1.1,.08,.08],[.06,1.22,.08,.04],[.12,1.25,.08,.005]],{seg:7}),'#a9dc5a').mesh();
  blush(P,at,.64,-.3,'#ff9d92');g.add(P.mesh(),W);
  return{g,skin:'#fbe9d6',stem:W,eyes:eyes(g,at,-.08,.34,{w:.16,h:.2,iris:'#3a2a22',turn:.1}),brows:brows(g,at,.19,.34,'#4a342a',.04,-.08),mouths:mouths(g,at,-.42,.24,'#8a2f2a'),hat:{y:.24,s:.95},up:1.3}},

/* bolet: peu blanc amb la cara i barret vermell amb pics blancs */
bolet(){const g=G(),P=Part(),R='#e23a35',W='#fff3e0',at=(x,y,d)=>[x,y,.8*Math.sqrt(Math.max(0,1-(x/.86)**2-((y+.14)/.88)**2))+(d||0)];
  P.add(ball(32,24),W,[0,-.14,0],{s:[.86,.88,.8]});
  const q=ball(48,32),p=q.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);p.setXYZ(i,p.getX(i)*1.42,y>0?y*.98:y*.2,p.getZ(i)*1.24)}q.computeVertexNormals();P.add(q,(x,y)=>y<-.05?'#f6dcc0':R,[0,.5,0]);
  /* làmines de sota */for(let k=0;k<28;k++){const a=k/28*TAU,c=Math.cos(a),s=Math.sin(a);P.add(tube([[c*.7,.34,s*.62,.03],[c*1.28,.41,s*1.12,.02]],{seg:5,sub:2}),'#e6c3a2')}
  for(const [lo,la,r] of[[0,.62,.3],[-.85,.35,.22],[.85,.4,.24],[1.75,.5,.27],[-1.75,.6,.27],[-.4,1.2,.2],[2.6,.45,.26],[-2.6,.5,.24],[.4,.14,.13],[-.42,.16,.12],[2.2,1.15,.22]]){const n=[Math.sin(lo)*Math.cos(la),Math.sin(la),Math.cos(lo)*Math.cos(la)],m=[n[0]/1.42,n[1]/.98,n[2]/1.24],l=Math.hypot(...m);P.add(ball(18,10),'#fffaf2',[n[0]*1.42,.5+n[1]*.98,n[2]*1.24],{s:[r,r,.06],r:[Math.atan2(-m[1]/l,m[2]/l),Math.asin(m[0]/l),0],flat:1})}
  blush(P,at,.52,-.36,'#ff9d92');g.add(P.mesh());
  return{g,skin:'#fbe3c8',eyes:eyes(g,at,-.08,.3,{w:.16,h:.21,iris:'#5a3322',turn:.3}),brows:brows(g,at,.2,.3,'#a5673a',.04,-.08),mouths:mouths(g,at,-.5,.25,'#a13a3a'),hat:{y:.86,s:.7},up:1.55}},

/* albergínia: més ampla de baix, lila fosc i lluent, amb el calze verd a dalt */
alberginia(){const g=G(),P=Part(),V='#6b3596',L='#5da43a',rr=u=>(.88-.17*u)*Math.sqrt(Math.max(0,1-u*u)),at=(x,y,d)=>[x,y,Math.sqrt(Math.max(0,rr((y-.2)/1.2)**2-x*x))+(d||0)],q=ball(36,30),p=q.attributes.position;
  for(let i=0;i<p.count;i++){const u=p.getY(i),k=.88-.17*u;p.setXYZ(i,p.getX(i)*k,u*1.2,p.getZ(i)*k)}q.computeVertexNormals();P.add(q,(x,y)=>mix('#7c42aa','#4f2577',Math.max(0,Math.min(1,.45-y*.4))),[0,.2,0]);
  /* brillantor */P.add(tube([[...at(-.5,.85,-.01),.02],[...at(-.6,.6,-.01),.055],[...at(-.66,.3,-.01),.03]],{seg:8}),'#c39be0',[0,0,0],{flat:1});
  const C=Part();C.add(ball(24,12),L,[0,1.24,0],{s:[.46,.2,.46]});for(let k=0;k<6;k++){const a=k/6*TAU+.5,s=Math.sin(a),c=Math.cos(a),e=(y,r)=>{const m=rr((y-.2)/1.2)+.03;return[s*m,y,c*m,r]};C.add(tube([[s*.1,1.38,c*.1,.14],e(1.22,.24),e(1.0,.17),e(.74,.01)],{seg:9,flat:.3}),k%2?L:tone(L,.1))}
  C.add(tube([[0,1.32,0,.17],[.02,1.58,0,.11],[.12,1.82,.02,.1],[.2,1.9,.03,.12]],{seg:10}),tone(L,-.12));const cm=C.mesh();
  blush(P,at,.52,-.3,'#d0649f');g.add(P.mesh(),cm);
  return{g,skin:'#8a55b5',stem:cm,eyes:eyes(g,at,.08,.31,{w:.17,h:.22,iris:'#3f8f3a'}),brows:brows(g,at,.42,.3,'#32154f',.045,-.06),mouths:mouths(g,at,-.42,.27,'#2c0f45'),hat:{y:.36,s:.82},up:1.85}},

/* gira-sol: la cara és el centre ple de llavors, amb dues voltes de pètals i dues fulles */
girasol(){const g=G(),P=Part(),C='#9a6230',at=sz(.94,.94,.66);
  P.add(skull(.94,.94,.66,0),(x,y)=>Math.hypot(x,y)>.74&&Math.sin(Math.atan2(x,y)*22)*Math.sin(Math.hypot(x,y)*30)>0?'#5f3718':Math.hypot(x,y)>.8?'#7a4a22':C);
  for(let q=0;q<2;q++)for(let k=0;k<17;k++){const a=(k+q*.5)/17*TAU,s=Math.sin(a),c=Math.cos(a),z=q?-.16:.04,l=q?1.62:1.5;P.add(tube([[s*.72,c*.72,z,.1],[s*1.06,c*1.06,z+.1,.2],[s*1.32,c*1.32,z+.06,.15],[s*l,c*l,z-.06,.01]],{seg:9,flat:.28}),q?'#f2a516':k%2?'#ffd02e':'#ffc21c')}
  for(let k=0;k<30;k++){const a=k/30*TAU;P.add(ball(8,6),k%2?'#5f3718':'#7a4a22',[Math.sin(a)*.84,Math.cos(a)*.84,.32],{s:.075})}
  P.add(tube([[0,-1.75,-.1,.17],[0,-1.2,-.12,.15],[0,-.7,-.2,.15]],{seg:12}),'#4f9e2e');for(const s of[-1,1])P.add(tube([[s*.08,-1.6,-.05,.05],[s*.5,-1.42,.02,.24],[s*.86,-1.5,.04,.17],[s*1.15,-1.68,.02,.01]],{seg:10,flat:.25}),s>0?'#5fb03a':'#4f9e2e');
  blush(P,at,.56,-.2,'#e08a4a');g.add(P.mesh());
  return{g,skin:'#6cbb3c',eyes:eyes(g,at,.12,.31,{w:.17,h:.22,iris:'#3a2414'}),brows:brows(g,at,.45,.3,'#4a2a12',.045,-.08),mouths:mouths(g,at,-.36,.28,'#3f1a0c'),hat:{y:.08,s:1.0},bottom:1.5,up:1.62,s:.44}},

/* gnom: nas gros, barba blanca fins al pit i barret punxegut. És baixet: `size` encongeix tot el personatge, i `ownHat` fa que cap skin li tregui el barret */
gnom(){const g=G(),P=Part(),S='#f4bd98',W='#f7f3ec',R='#d8342f',at=sz(.95,.92,.88);
  P.add(skull(.95,.92,.88,.12,.1),S);
  for(const s of[-1,1]){P.add(tube([[s*.82,-.05,-.02,.2],[s*1.08,.08,-.06,.16],[s*1.34,.3,-.1,.01]],{seg:10,flat:.45}),S);P.add(tube([[s*.86,-.03,.07,.09],[s*1.05,.07,.02,.08],[s*1.2,.18,-.02,.01]],{seg:8,flat:.4}),tone(S,-.16));
    /* cabell i patilles */for(let k=0;k<4;k++)P.add(tube([[s*.74,.45,-.1-k*.2,.16],[s*(.95-k*.1),.05,-.18-k*.22,.2],[s*(.9-k*.14),-.45,-.2-k*.2,.16],[s*(.98-k*.14),-.7,-.18-k*.2,.01]],{seg:9}),k%2?W:tone(W,-.06))}
  P.add(cap(.7,1.2,1.7,5,1.08),W,[0,-3.98*1.14,0],{s:[1.17,1.14,1.16]});
  /* barba: flocs en ventall, més llargs al mig */
  for(let r=0;r<2;r++)for(let k=0;k<9-r;k++){const u=(k-(8-r)/2)/4,l=1.0-.62*u*u-(r?.18:0),x=u*.82,z=.72*Math.sqrt(1-u*u*.72)+r*.07;P.add(tube([[x,-.3-.0*r+Math.abs(u)*.12,z*.92,.12],[x*1.02,-.68,z*1.08,.22],[x*.78,-.75-l*.55,z*1.06+.04,.2],[x*.5+.05*Math.sin(k*2.2),-.8-l,z+.06,.01]],{seg:10}),(k+r)%2?W:tone(W,-.07))}
  for(const s of[-1,1])P.add(tube([[s*.03,-.3,1.02,.1],[s*.3,-.33,1.0,.16],[s*.58,-.3,.84,.1],[s*.78,-.16,.74,.01]],{seg:10}),'#ffffff');
  P.add(ball(20,16),'#f09a80',[0,-.12,1.02],{s:[.24,.21,.22]});P.add(ball(8,6),'#ffe3d4',[-.07,-.03,1.21],{s:[.05,.035,.02],flat:1});
  blush(P,at,.56,-.14,'#f08a78');g.add(P.mesh());
  const H=Part().add(loft([[.3,1.02,.98],[.34,1.1,1.06],[.48,1.08,1.04],[.52,1.0,.96]],{seg:40,sub:3}),tone(R,-.22)).add(tube([[0,.4,0,1.0],[0,.8,-.02,.84],[.02,1.25,-.05,.55],[.1,1.7,-.12,.3],[.26,2.05,-.18,.15],[.42,2.2,-.2,.02]],{seg:28}),R).mesh();g.add(H);
  const m=(x,y,d)=>[x,y,1.1-x*x*.4+(d||0)];
  return{g,skin:S,ownHat:1,size:.72,eyes:eyes(g,at,.12,.35,{w:.15,h:.18,iris:'#3f7fc0'}),brows:brows(g,at,.34,.35,'#ffffff',.075,-.1),mouths:mouths(g,m,-.56,.2,'#8a2f2a'),hat:{y:.05,s:1.08},up:2.2,s:.6}},

/* la foto de la persona, projectada sobre un cap amb relleu de veritat (nas, celles, galtes, barbeta), amb orelles i cabell del seu color */
foto(ch){const THREE=T(),g=G(),im=ch.photoIm,X=.9,Y=1.04,Z=.88;if(!im)return FACE.huma(ch);{const H=Scan.open(im.src);if(H)return cap3D(im,H)}
  /* la llum de l'escena enfosqueix i satura: la foto es compensa abans */
  const N=512,b=document.createElement('canvas');b.width=b.height=N;const q=b.getContext('2d',{willReadFrequently:true});q.drawImage(im,0,0,N,N);
  {const D=q.getImageData(0,0,N,N),d=D.data;for(let i=0;i<d.length;i+=4){const r=255*(d[i]/255)**.64,u=255*(d[i+1]/255)**.64,v=255*(d[i+2]/255)**.64,l=r*.3+u*.59+v*.11;d[i]=l+(r-l)*.84;d[i+1]=l+(u-l)*.84;d[i+2]=l+(v-l)*.84}q.putImageData(D,0,0)}
  const avg=(x,y,w,h,lo=.3,hi=.75)=>{const d=q.getImageData(x*N|0,y*N|0,Math.max(2,w*N|0),Math.max(2,h*N|0)).data,L=[];for(let i=0;i<d.length;i+=4)L.push([d[i],d[i+1],d[i+2]]);L.sort((a,b)=>a[0]+a[1]+a[2]-b[0]-b[1]-b[2]);const m=L.slice(L.length*lo|0,Math.max(1,L.length*hi|0));return m.reduce((a,c)=>a.map((v,i)=>v+c[i]/m.length),[0,0,0])};
  const css=c=>'rgb('+c.map(v=>Math.round(v)).join()+')',hex=c=>'#'+c.map(v=>('0'+Math.round(Math.max(0,Math.min(255,v))).toString(16)).slice(-2)).join('');
  const a1=avg(.28,.52,.1,.1),a2=avg(.62,.52,.1,.1),sk=a1.map((v,i)=>(v+a2[i])/2),hr=avg(.36,.07,.28,.11,.12,.5),diff=Math.hypot(...hr.map((v,i)=>v-sk[i])),bald=diff<52;
  /* textura: pell de fons (de galta a galta) i, al mig, només la cara de la foto, amb la vora difuminada */
  const S=512,c=document.createElement('canvas');c.width=c.height=S;const t=c.getContext('2d'),lg=t.createLinearGradient(0,0,S,0),md=k=>css(k.map((v,i)=>(v+sk[i])/2));lg.addColorStop(0,css(sk));lg.addColorStop(.28,md(a1));lg.addColorStop(.72,md(a2));lg.addColorStop(1,css(sk));t.fillStyle=lg;t.fillRect(0,0,S,S);
  {const D=q.getImageData(0,0,S,S),d=D.data;for(let y=0;y<S;y++)for(let x=0;x<S;x++){const X1=(x/S-.5)/.292,Y1=(y/S-.5)/(y<S/2?.42:.455),r=Math.pow(Math.abs(X1)**2.3+Math.abs(Y1)**2.3,1/2.3),e=Math.max(0,Math.min(1,(1-r)/.24));d[(y*S+x)*4+3]=255*e*e*(3-2*e)}q.putImageData(D,0,0)}
  t.drawImage(b,0,0);
  const tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=8;
  const h=new THREE.SphereGeometry(1,64,48),p=h.attributes.position,uv=h.attributes.uv,bump=(x,y,cx,cy,rx,ry)=>Math.exp(-(((x/1.1-cx)/rx)**2+((y/1.04-cy)/ry)**2));
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=y<0?1-.2*y*y:1;let zz=z*Z*(y<0?1-.06*y*y:1);const u=x*k,f=Math.max(0,z);
    zz+=f*(.2*bump(u,y,0,-.16,.15,.17)+.09*bump(u,y,0,.1,.1,.26)+.05*(bump(u,y,-.34,.3,.28,.09)+bump(u,y,.34,.3,.28,.09))-.06*(bump(u,y,-.34,.12,.2,.11)+bump(u,y,.34,.12,.2,.11))+.04*(bump(u,y,-.44,-.2,.24,.2)+bump(u,y,.44,-.2,.24,.2))+.07*bump(u,y,0,-.5,.24,.1)-.035*bump(u,y,0,-.68,.26,.06)+.07*bump(u,y,0,-.84,.28,.14));
    p.setXYZ(i,x*X*k,y*Y,zz);if(z<-.02)uv.setXY(i,x<0?.01:.99,.5);else uv.setXY(i,.5+x*k*.373,.5+y*.47)}
  h.computeVertexNormals();const m=new THREE.Mesh(h,new THREE.MeshStandardMaterial({map:tx,roughness:.78}));m.castShadow=true;g.add(m);
  const nF=9,P=Part(),F=Part(),SK=hex(sk),HR=hex(hr);for(const s of[-1,1]){P.add(ball(14,12),SK,[s*.9,-.04,-.06],{s:[.12,.22,.16]});P.add(ball(10,8),tone(SK,-.16),[s*.97,-.04,.0],{s:[.05,.13,.09]})}
  if(!bald){P.add(cap(.62,1.38,1.95,7,1.1),(x,y)=>y>4.6?tone(HR,.08):y<3.8?tone(HR,-.14):HR,[0,-3.98*1.235,-.03],{s:[1.14,1.235,1.2]});
    /* serrell de flocs; va a part perquè els barrets que tapen el cap l'amaguen */
    for(let r=0;r<2;r++)for(let i=0;i<nF-r;i++){const a=(i-(nF-1-r)/2)*.2,w=((i*7+r*3)%5-2)*.03,x=Math.sin(a*1.15),z=Math.cos(a*1.15);F.add(tube([[x*.45,1.1+r*.02,.05+z*.1,.05],[x*.7,1.02+r*.05,.16+z*.4,.14],[x*.9+w,.8+r*.1,.08+z*.73,.125],[x*.97+w*2,.55+r*.14+Math.abs(w),.04+z*.84,.025]],{seg:10}),(i+r)%2?tone(HR,.025):HR)}}
  g.add(P.mesh());let fringe=null;if(!bald)g.add(fringe=F.mesh());return{g,skin:SK,tx,fringe,eyesAt:[.14,.39],pac:[[0,-.5,.84,.9]],hat:{y:.05,s:1.17}}},

/* cara humana de dibuix: el presentador (i si falla la foto) */
huma(ch){const g=G(),P=Part(),o={skin:'#f0b98e',hair:'#3a241a',eye:'#4a3222'},k=1.2;head(P,o);hair(P,'tupe',o.hair);const m=P.mesh();m.scale.setScalar(k);m.position.y=-3.98*k;g.add(m);return{g,skin:o.skin,pac:[[0,-.45,.84,.9]],hat:{y:.07,s:1.2},mustUse:1}}
};

/* cap escanejat (scan.js): la superfície i la textura són les de la persona; les orelles i la cabellera llarga es modelen a part */
function cap3D(im,H){const THREE=T(),g=G(),n=Scan.GN,hex=c=>'#'+c.map(v=>('0'+Math.round(v).toString(16)).slice(-2)).join('');let SK=hex(H.skin);const HR=hex(H.hair),pos=[],uv=[],ix=[];
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){pos.push(...H.node(x,y));uv.push(x/(n-1),1-y/(n-1));if(x&&y){const a=(y-1)*n+x-1,b=a+1,c=a+n,d=c+1;ix.push(a,c,b,b,c,d)}}
  const h=new THREE.BufferGeometry();h.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));h.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));h.setIndex(ix);
  /* la costura del clatell i els pols comparteixen normal */
  const norm=()=>{h.computeVertexNormals();const N=h.attributes.normal;for(let y=0;y<n;y++){const a=y*n,b=a+n-1,v=[N.getX(a)+N.getX(b),N.getY(a)+N.getY(b),N.getZ(a)+N.getZ(b)],l=Math.hypot(...v)||1;N.setXYZ(a,v[0]/l,v[1]/l,v[2]/l);N.setXYZ(b,v[0]/l,v[1]/l,v[2]/l)}for(let x=0;x<n;x++){N.setXYZ(x,0,1,0);N.setXYZ((n-1)*n+x,0,-1,0)}};norm();
  /* la foto ja porta la seva llum: mitja part brilla sola perquè l'escena no l'enfosqueixi */
  const cl=H.clean(im),tx=new THREE.Texture(cl),bp=new THREE.Texture(cl.bump);tx.needsUpdate=bp.needsUpdate=true;tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=8;
  /* la pell del cos és el color de les galtes de la textura, i la cara es il·lumina igual que el cos: així no canvien de to */
  {const q=cl.getContext('2d').getImageData(0,0,cl.width,cl.height).data,W=cl.width,L=[];for(const u0 of[.38,.56])for(let v=.5;v<.6;v+=.01)for(let u=u0;u<u0+.06;u+=.006){const o=((v*W|0)*W+(u*W|0))*4;L.push([q[o],q[o+1],q[o+2]])}
    L.sort((a,b)=>a[0]+a[1]+a[2]-b[0]-b[1]-b[2]);const M=L.slice(L.length*.3|0,L.length*.8|0);if(M.length)SK=hex([0,1,2].map(i=>M.reduce((t,c)=>t+c[i],0)/M.length))}
  const m=new THREE.Mesh(h,new THREE.MeshStandardMaterial({map:tx,roughness:.8,bumpMap:bp,bumpScale:9}));m.castShadow=true;g.add(m);
  const P=Part(),w=H.half;/* orelles: surten de la superfície del cap, amb vora, conquilla i lòbul */
  if(!H.long)for(const s of[-1,1]){const e=H.surf(s*1.62,.01),r=[.12,s*.42,s*-.1],x=e[0]+s*.015,y=e[1],z=e[2];const E=(u,v,w)=>{/* u: cap enfora, v: amunt, w: cap endavant, amb l'orella una mica oberta */const a=.42;return[x+s*(u*Math.cos(a)-w*-Math.sin(a)*1),y+v,z+w*Math.cos(a)-u*Math.sin(a)]},rim=[[.01,.02,.1],[.035,.13,.1],[.05,.2,.03],[.055,.19,-.06],[.05,.09,-.115],[.04,-.03,-.1],[.03,-.12,-.045],[.02,-.175,.01],[.01,-.15,.05]];
    P.add(tube(rim.map((q,k)=>[...E(...q),[.02,.032,.036,.036,.034,.031,.034,.04,.02][k]]),{seg:12,sub:5}),SK);P.add(ball(16,14),tone(SK,-.1),E(.012,.02,-.005),{s:[.04,.165,.1],r:[0,s*-.42,0]});P.add(ball(12,10),tone(SK,-.32),E(.035,-.01,.03),{s:[.022,.06,.035],r:[0,s*-.42,0]});P.add(ball(10,8),SK,E(.03,-.02,.075),{s:[.03,.045,.025]})}
  /* coll: de dins de la mandíbula al cos, perquè el cap no quedi penjat al davant */
  P.add(tube([[0,-1.28,.02,.2],[0,-1.12,.0,.25],[0,-.9,.02,.33],[0,-.6,.05,.4]],{seg:22,sub:5}),tone(SK,.1));
  /* cabellera llarga: dues capes de flocs ondulats */
  if(H.long)for(let q=0;q<2;q++)for(let k=0;k<19;k++){const a=((k+q*.5)/18.5-.5)*3.7,t=Math.PI+a,c=Math.cos(k*2.3+q),L=H.long*(.93+.07*c),b=.04*Math.sin(k*1.7+q*2),w1=q?.1:.12,S=(y,m,r)=>{const e=H.surf(t,y);return[e[0]*m,y,e[2]*m,r]},m=S(0,1),M=(y,f,r)=>[m[0]*f+b*(f-1)*4,y,m[2]*f,r];P.add(tube([S(.75,.9,.05),S(.45,.915,w1*.75),S(.1,.93,w1),M(-.25,.95,w1*1.05),M(-L*.6,.95,w1*1.1),M(-L*.85,.9,w1*.75),M(-L,.85,.015)],{seg:9}),(x,y)=>tone(HR,.0+.05*c+.03*q+.06*Math.exp(-(((y-.1)/.22)**2))))}
  g.add(P.mesh());
  /* amb barret, el cabell queda aixafat a dins */
  const wear=W=>{if(!W.covers)return;const p=h.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i)-.05,z=p.getZ(i);if(y<.3)continue;const k=1/Math.hypot(x/(w*1.14),y/.86,z/(w*1.36));if(k<1){const q=1+(k-1)*Math.min(1,(y-.3)/.2);p.setXYZ(i,x*q,y*q+.05,z*q)}}norm()};
  return{g,skin:SK,tx,wear2:wear,eyesAt:[.1,w*.5],pac:[(e=>[0,-.46,e[2]+.03,.75])(H.surf(0,-.46))],hat:{y:.02,s:w*1.56},s:.64,bottom:.98,up:H.top+.1}}

/* ================= SKINS ================= */
const U=.36;
const hang=(g,P,x,y,s)=>{const q=G();q.position.set(x,y,0);const m=P.mesh();m.scale.setScalar(s||U);q.add(m);g.add(q);return q};
/* peces comunes: tors, braços i cames amb les mides del xandall */
function build(o){const g=G(),B=Part();if(o.torso!==0)B.add(loft(o.rows||[[HIP-.05,.2,.17],[HIP,.25,.2],[HIP+.1,.262,.212],[HIP+.28,.275,.215],[HIP+.42,.275,.195],[HIP+.485,.2,.155],[HIP+.52,.11,.105]],{seg:28,sub:5,mod:o.mod}),o.top);
  B.add(loft([[HIP-.14,.15,.13],[HIP-.08,.225,.185],[HIP,.22,.18]],{seg:22}),o.bottom);B.add(loft([[SH-.04,.085,.085],[SH+.1,.078,.078],[SH+.2,.085,.08]],{seg:14}),o.skin);if(o.body)o.body(B,g);g.add(B.mesh());
  const arms=[-1,1].map((s,i)=>hang(g,o.armGeo&&o.armGeo[i]||arm(s,Object.assign({skin:o.skin,r:.2},o.arm)),s*.255,SH-.085));
  const legs=[-1,1].map(s=>{const P=leg(s,Object.assign({skin:o.skin,bottom:o.bottom},o.leg));if(o.legExtra)o.legExtra(P,s);const l=hang(g,P,s*(o.gap||.112),HIP);l.children[0].scale.y=HIP/1.5;return l});
  return{g,arms,legs}}
/* part de baix de les túniques, a part i penjada del maluc: es queda dreta en inclinar-se i s'aplega en agenollar-se */
const faldilla=(r,rows,col,mod)=>{const q=G(),m=Part().add(loft(rows.map(v=>[v[0]-HIP,v[1],v[2]]),{seg:36,sub:5,mod}),col).mesh();q.position.y=HIP;q.add(m);r.g.add(q);return q};
const wheel=k=>['#e8413f','#ff8f2a','#ffd23a','#3fb55a','#3f7fe0','#8a4fd0'][((k%6)+6)%6];

/* roba pròpia del ninja (la porta en lloc del xandall; amb qualsevol altra skin, va com tothom): roba fosca, armilla creuada del color del jugador amb butxaques, faixa, benes als canells i a les cames, i un pergamí gros a l'esquena */
function robaNinja(c,f){const K='#2e3350',W='#f1e8d6',BE='#e9dcc3',DC=tone(c,-.22),GO='#e8b53c',wrap=(P,x,z,y0,y1,q0,q1,n)=>{P.add(tube([[x,y0,z,q0],[x,(y0+y1)/2,z,(q0+q1)/2],[x,y1,z,q1]],{seg:16}),BE);for(let k=0;k<n;k++){const u=(k+.5)/n;P.add(ring(q0+(q1-q0)*u+.004,.014,20),tone(BE,-.2),[x,y0+(y1-y0)*u,z],{r:[Math.PI/2+(k%2?.2:-.2),0,0]})}},
  r=build({skin:f.skin,bottom:K,top:K,arm:{top:K,trim:tone(K,.15),r:.21,glove:f.glove},leg:{shoe:'#3a2c28',sole:'#1d1719'},legExtra:P=>wrap(P,0,.015,-1.28,-.82,.222,.25,5),
    body:B=>{const ob=(x,y)=>Math.abs(x)<.012+.3*Math.max(0,y-HIP-.22);
      B.add(loft([[HIP-.1,.262,.222],[HIP-.085,.292,.246],[HIP+.02,.283,.234],[HIP+.12,.284,.232],[HIP+.3,.294,.234],[HIP+.42,.292,.213],[HIP+.485,.215,.17],[HIP+.51,.13,.12]],{seg:44,sub:5}),(x,y,z)=>z>.1&&ob(x,y)?K:c);
      /* solapes creuades */for(const s of[1,-1])B.add(tube([[s*.1,SH+.035,-.05,.03],[s*.125,SH-.01,.12,.036],[s*.07,HIP+.34,.232,.036],[s*-.02,HIP+.22,.25,.036],[s*-.1,HIP+.12,.24,.03]],{seg:9,flat:.5}),s>0?W:tone(W,-.07));
      /* faixa amb nus */B.add(loft([[HIP+.02,.285,.236],[HIP+.03,.301,.252],[HIP+.12,.301,.25],[HIP+.13,.285,.234]],{seg:36,sub:2}),K);B.add(ring(.296,.012,36),GO,[0,HIP+.075,0],{r:[Math.PI/2,0,0],s:[1.025,.86,1]});B.add(ball(12,10),K,[.13,HIP+.075,.24],{s:[.045,.05,.03]});for(const q of[0,1])B.add(tube([[.13,HIP+.06,.25,.03],[.12+q*.06,HIP-.04,.265,.04],[.11+q*.1,HIP-.14,.268,.036]],{seg:8,flat:.35}),tone(K,.08));
      /* butxaques amb tapa */for(const s of[-1,1]){const o={r:[0,s*.62,0]};B.add(block(.115,.105,.05,.015),DC,[s*.185,HIP+.255,.19],o);B.add(block(.125,.04,.06,.012),tone(c,.16),[s*.187,HIP+.3,.192],o);B.add(ball(8,6),GO,[s*.206,HIP+.292,.222],{s:.012})}
      /* pergamí en diagonal, amb la seva corretja */
      const z=.75,q=[0,HIP+.32,-.31],R={r:[0,0,z]},at=k=>[q[0]-Math.sin(z)*k,q[1]+Math.cos(z)*k,q[2]];
      B.add(loft([[-.27,.075,.075],[-.262,.088,.088],[.262,.088,.088],[.27,.075,.075]],{seg:24,sub:2}),W,q,R);for(const k of[-.225,.225])B.add(loft([[k-.03,.08,.08],[k-.025,.097,.097],[k+.025,.097,.097],[k+.03,.08,.08]],{seg:24,sub:2}),c,q,R);B.add(loft([[-.035,.08,.08],[-.03,.096,.096],[.03,.096,.096],[.035,.08,.08]],{seg:24,sub:2}),DC,q,R);
      for(const s of[-1,1]){B.add(tube([[...at(s*.26),.035],[...at(s*.33),.035]],{seg:10,sub:2}),'#6b3f22');B.add(ball(12,10),GO,at(s*.345),{s:.045})}}});
  r.arms.forEach((a,i)=>{const s=i?1:-1,P=Part();wrap(P,s*.02,.055,-1.13,-.8,.185,.222,4);a.children[0].add(P.mesh())});return r}

const WEAR={
normal:(c,f)=>{if(f.own)return f.own(c,f);const F=Fig.miiBody(1,c,f.glove||f.skin,'#2f4468','#e9eef5');return F},

/* futbolista: samarreta de ratlles blaves i grana, calces blaves i mitges amb gira; el braçalet de capità i les botes són del color del jugador */
futbol(c,f){const B1='#1f3f94',GR='#a3123f',OR='#f4c430',N=14,band=(x,y,z)=>Math.floor((Math.atan2(x,z)/TAU+1)*N+.5)%2?B1:GR,
  r=build({skin:f.skin,bottom:B1,torso:0,arm:{top:GR,trim:B1,sleeve:.5,r:.215,glove:f.glove},leg:{bare:.6,shoe:c,sole:'#20242e',laces:1},
    legExtra:P=>{P.add(tube([[0,-1.34,.01,.15],[0,-1.05,-.02,.175],[0,-.9,-.02,.18]],{seg:16,sub:3}),B1);P.add(tube([[0,-.93,-.02,.188],[0,-.84,-.01,.19]],{seg:16,sub:2}),GR);P.add(ring(.27,.022,24),GR,[0,-.76,0],{r:[Math.PI/2,0,0]})},
    body:B=>{B.add(loft([[HIP-.05,.235,.195],[HIP,.265,.212],[HIP+.1,.268,.217],[HIP+.28,.278,.218],[HIP+.42,.277,.197],[HIP+.485,.2,.155],[HIP+.52,.11,.105]],{seg:N*6,sub:5}),band);
      B.add(ring(.112,.026,24),OR,[0,SH+.01,.01],{r:[Math.PI/2+.2,0,0]});
      /* escut inventat, petit, al pit */B.add(tube([[.13,HIP+.37,.205,.03],[.13,HIP+.33,.215,.034],[.13,HIP+.28,.22,.006]],{seg:10,flat:.35}),OR)}});
  r.arms[0].children[0].add(Part().add(tube([[-.02,-.3,.06,.235],[-.02,-.43,.08,.232]],{seg:18,sub:2}),c).mesh());return r},

esquiador(c,f){const N='#26344f',W='#f7f9fc',r=build({skin:f.skin,bottom:N,top:(x,y)=>y>HIP+.3?c:y>HIP+.24?W:N,mod:(a,k)=>1+.035*Math.abs(Math.sin(k*15)),arm:{top:c,trim:W,glove:N,r:.235},leg:{shoe:'#e9edf3',sole:'#c9382f',boot:1},gap:.125,
    body:B=>{B.add(tube([[0,HIP-.02,.205,.012],[0,HIP+.25,.225,.014],[0,SH-.03,.17,.012]],{seg:6}),W);B.add(ring(.125,.055,24),tone(c,-.25),[0,SH+.02,.0],{r:[Math.PI/2,0,0]});B.add(ring(.118,.045,24),tone(c,-.12),[0,SH+.075,.0],{r:[Math.PI/2,0,0]});B.add(block(.1,.13,.02,.008),'#ffd23a',[.13,HIP+.2,.215],{r:[0,.3,0]})},
    legExtra:(P,s)=>{const sk=[];for(let i=0;i<=8;i++){const t=i/8;sk.push([0,-1.6+(t>.8?(t-.8)**2*9:0),-1.9+4.3*t,.225*(t>.9?.6:1)])}P.add(tube(sk,{seg:12,flat:.26}),(x,y,z)=>Math.abs(z-.2)<.5?'#22262e':z>1?W:c)}});
  /* bastons */
  r.arms.forEach((a,i)=>{const s=i?1:-1;a.children[0].add(Part().add(tube([[0,.15,0,.03],[0,-1.5,0,.022]],{seg:7,sub:2}),'#c9d0da').add(ball(8,8),'#22262e',[0,.1,0],{s:[.06,.14,.06]}).add(ring(.12,.025,16),'#22262e',[0,-1.3,0],{r:[Math.PI/2,0,0]}).mesh());const m=a.children[0].children[0];m.position.set(s*.02,-1.2,.1);m.rotation.x=.25});
  r.walk='ski';r.covers=1;r.hat=P=>{P.add(cap(1.12,1.3,1.62,0,1),c,[0,-3.98*1.34,0],{s:[1.36,1.34,1.36]});P.add(tube(Array.from({length:25},(_,k)=>{const a=k/24*TAU,s=Math.sin(a);return[Math.cos(a)*1.02,.42-.26*(1-s)*.5,s*1.0,.1]}),{seg:8}),tone(c,-.15));P.add(new (T().IcosahedronGeometry)(1,1),W,[0,1.44,0],{s:.25});
    /* ulleres de neu, pujades al front */
    P.add(tube([[-.5,.72,.84,.19],[-.25,.74,.97,.23],[0,.72,1.0,.21],[.25,.74,.97,.23],[.5,.72,.84,.19]],{seg:14,flat:.6}),'#22262e');P.add(tube([[-.44,.73,.92,.13],[-.22,.75,1.06,.17],[0,.73,1.08,.15],[.22,.75,1.06,.17],[.44,.73,.92,.13]],{seg:14,flat:.55}),(x)=>mix('#ff8a3a','#ffd84a',.5+x),[0,0,0],{flat:1});P.add(ring(1.0,.055,40),'#22262e',[0,.62,-.03],{r:[Math.PI/2+.1,0,0]})};return r},

granger(c,f){const DN='#3f6fae',chk=(x,y,z)=>{const a=Math.floor(Math.atan2(x,z)*7)%2,b=Math.floor(y*22)%2;return a&&b?'#8f1f2a':a||b?'#cf3f45':'#f4e3d3'},ck2=(x,y)=>{const a=Math.floor(x*9+50)%2,b=Math.floor(y*8+50)%2;return a&&b?'#8f1f2a':a||b?'#cf3f45':'#f4e3d3'};
  const r=build({skin:f.skin,bottom:DN,top:chk,arm:{top:ck2,trim:'#8f1f2a',sleeve:.62,glove:f.glove},leg:{shoe:'#4f7a35',boot:1,sole:'#39521f'},
    body:B=>{B.add(loft([[HIP-.06,.215,.18],[HIP-.02,.268,.218],[HIP+.13,.28,.228],[HIP+.16,.272,.22]],{seg:28,sub:3}),DN);B.add(tube([[0,HIP+.08,.2,.17],[0,HIP+.24,.205,.165],[0,HIP+.36,.195,.15]],{seg:16,flat:.2}),DN);B.add(block(.16,.11,.02,.01),tone(DN,-.15),[0,HIP+.25,.245]);
      for(const s of[-1,1]){B.add(tube([[s*.12,HIP+.34,.225,.026],[s*.15,SH-.02,.14,.028],[s*.14,SH+.005,.0,.028],[s*.1,HIP+.3,-.21,.028],[s*.07,HIP+.12,-.215,.026]],{seg:7,flat:.5}),DN);B.add(ball(8,6),'#ffd23a',[s*.12,HIP+.33,.245],{s:.022})}
      B.add(ring(.115,.04,22),c,[0,SH+.02,.01],{r:[Math.PI/2+.2,0,0]});B.add(tube([[0,SH+.01,.12,.05],[0,SH-.08,.195,.06],[0,SH-.15,.2,.005]],{seg:8,flat:.4}),c)}});
  r.covers=1;r.hat=P=>{P.add(loft([[.44,1.55,1.5],[.47,1.62,1.57],[.54,1.3,1.26],[.56,1.0,.97],[.95,.92,.89],[1.2,.72,.7],[1.26,.25,.25]],{seg:40,mod:(a,k)=>k<.4?1+.03*Math.sin(a*3):1}),(x,y)=>Math.floor(y*24)%2?'#f0cd7a':'#e2b95f');P.add(loft([[.56,1.0,.97],[.58,1.04,1.0],[.74,1.0,.97],[.76,.95,.92]],{seg:40,sub:2}),c)};
  r.pets=['porc','vaca','gos','gallina'];return r},


estilos(c,f){const W='#fffaf2',band=(x,y)=>wheel(Math.floor((SH-y)*14)),r=build({skin:f.skin,bottom:'#f25fa8',top:W,
    leg:{shoe:'#ffffff',sole:'#8a4fd0'},legExtra:(P,s)=>{P.add(loft([[-1.42,.36,.4,.04],[-1.36,.38,.42,.04],[-1.1,.3,.31,.02],[-.8,.23,.24,.02]],{seg:22}),(x,y)=>y<-1.06?wheel(Math.floor((y+1.46)*15)):'#f25fa8')},
    body:B=>{ /* caçadora arc de Sant Martí oberta, samarreta amb cor i cinturó brillant */
      const J=loft([[HIP+.14,.285,.228],[HIP+.17,.298,.238],[HIP+.3,.295,.235],[HIP+.42,.292,.21],[HIP+.49,.215,.17],[HIP+.515,.13,.12]],{seg:40,sub:5,mod:a=>{const q=Math.abs(Math.atan2(Math.cos(a),Math.sin(a)));return q<.42?.9:1}});B.add(J,(x,y,z)=>z>.14&&Math.abs(x)<.095?W:band(x,y));
      B.add(heart(.06,.03),'#f0407a',[0,HIP+.3,.222]);B.add(loft([[HIP-.02,.25,.2],[HIP-.01,.268,.215],[HIP+.04,.27,.218],[HIP+.05,.25,.2]],{seg:26,sub:2}),'#ffd23a');B.add(ball(12,8),'#ffffff',[0,HIP+.015,.225],{s:[.045,.04,.02]});
      /* boa de plomes */
      for(let k=0;k<30;k++){const t=k/29,a=-2.6+t*5.2,d=t<.2||t>.8,y=d?SH-.02-(t<.2?(.2-t):(t-.8))*2.3:SH+.04,x=d?(t<.5?-.15:.15):Math.sin(a)*.17,z=d?.2:-Math.cos(a)*.15+.02;B.add(new (T().IcosahedronGeometry)(1,1),wheel(Math.floor(k/2)),[x+Math.sin(k*5)*.012,y,z+Math.cos(k*7)*.012],{s:.062,r:[k,k*2,0]})}}});
  /* braços amb colze i canell, per als gestos (gestos.js) */
  r.elbows=[];r.wrists=[];r.arms.forEach((a,i)=>{const s=i?1:-1,C=['#8a4fd0','#e8413f'][i],SK=f.glove||f.skin,o=a.children[0],pc=(par,y,P)=>{const q=G(),m=P.mesh();q.position.y=y;m.scale.setScalar(U);q.add(m);par.add(q);return q};a.remove(o);o.geometry.dispose();
    pc(a,0,Part().add(tube([[0,.13,0,.02],[0,.07,0,.15],[0,-.08,0,.2],[0,-.55,0,.165]],{seg:14}),C).add(ball(14,10),C,[0,-.56,0],{s:.165}));
    const e=pc(a,-.2,Part().add(tube([[0,0,0,.16],[0,-.28,0,.15],[0,-.44,0,.17]],{seg:14}),C).add(ring(.15,.05,18),'#ffd23a',[0,-.44,0],{r:[Math.PI/2,0,0]}).add(tube([[0,-.44,0,.085],[0,-.58,0,.075]],{seg:10,sub:2}),SK));r.elbows.push(e);
    const P=Part();P.add(ball(12,10),SK,[0,-.08,0],{s:[.1,.15,.13]});for(let k=0;k<4;k++)P.add(tube([[0,-.14,(k-1.5)*.062,.045],[s*.02,-.27,(k-1.5)*.085,.042],[s*(.03+k*.02),-.37+Math.abs(k-1)*.03,(k-1.5)*.1,.018]],{seg:7}),SK);P.add(tube([[0,-.04,.09,.045],[-s*.03,-.12,.19,.042],[-s*.03,-.18,.22,.015]],{seg:7}),SK);
    const w=pc(e,-.195,P);w.children[0].scale.multiplyScalar(1.3);r.wrists.push(w)});
  r.walk='diva';
  r.hat=P=>{ /* ulleres de cor pujades al cap i cabells amb purpurina */for(const s of[-1,1]){P.add(heart(.27,.12),'#f0407a',[s*.34,.82,.72],{r:[-.75,s*.2,0]});P.add(heart(.2,.1),'#ffb3d6',[s*.34,.85,.755],{r:[-.75,s*.2,0],flat:1});P.add(tube([[s*.6,.82,.66,.035],[s*.9,.5,.3,.035],[s*1.0,.3,-.05,.03]],{seg:6}),'#f0407a')}P.add(tube([[-.1,.86,.78,.035],[.1,.86,.78,.035]],{seg:6,sub:2}),'#f0407a')};return r},

cavaller(c,f){const M='#b9c2cf',DM='#8892a2',GO='#e8b53c',g0=Part(),r=build({skin:f.skin,bottom:'#5a6474',top:c,torso:0,arm:{top:'#6a7484',trim:DM,glove:M,r:.17},leg:{shoe:M,sole:DM},
    body:(B,g)=>{ /* sobrevesta del color del jugador, amb vora i escut d'or */
      B.add(loft([[HIP-.16,.3,.25],[HIP-.14,.305,.255],[HIP,.272,.222],[HIP+.1,.268,.215],[HIP+.3,.285,.225],[HIP+.43,.26,.195],[HIP+.49,.19,.15]],{seg:36,mod:(a,k)=>1+.045*(1-k)*Math.sin(a*8)}),c);B.add(loft([[HIP-.172,.3,.25],[HIP-.16,.318,.266],[HIP-.13,.31,.258]],{seg:36,sub:3,mod:a=>1+.045*Math.sin(a*8)}),GO);B.add(loft([[HIP+.05,.265,.213],[HIP+.06,.283,.23],[HIP+.1,.283,.23],[HIP+.11,.265,.213]],{seg:28,sub:2}),'#5a3522');
      const s=new (T().Shape)();for(let k=0;k<10;k++){const a=k/10*TAU+Math.PI/2,R=k%2?.04:.095;k?s.lineTo(Math.cos(a)*R,Math.sin(a)*R):s.moveTo(0,R)}s.closePath();B.add(new (T().ExtrudeGeometry)(s,{depth:.02,bevelEnabled:false}),GO,[0,HIP+.3,.222]);
      /* capa */
      B.add(tube([[0,SH+.02,-.1,.16],[0,SH-.1,-.22,.26],[0,HIP+.2,-.3,.33],[0,HIP-.2,-.37,.4],[0,.12,-.42,.42]],{seg:22,flat:.1}),tone(c,-.22))}});
  const A=Part();A.add(loft([[SH-.04,.15,.135],[SH,.19,.16],[SH+.05,.13,.125],[SH+.1,.12,.115]],{seg:24}),M);for(const s of[-1,1])for(let k=0;k<3;k++)A.add(ball(18,12),k?tone(M,-.06*k):M,[s*(.3+k*.012),SH-.06-k*.055,0],{s:[.115-k*.008,.075,.125-k*.008]});A.add(ball(10,8),GO,[0,HIP+.08,.24],{s:[.05,.045,.02]});
  const am=A.mesh();am.material=gmat();r.g.add(am);
  r.legs.forEach((l,i)=>{const m=Part().add(loft([[-1.34,.22,.23],[-1.3,.25,.26],[-.95,.27,.28],[-.8,.25,.26]],{seg:18}),M).add(ball(14,10),M,[0,-.74,.14],{s:[.22,.19,.18]}).add(ball(16,12),M,[0,-1.35,.14],{s:[.235,.17,.39]}).mesh();m.material=gmat();l.children[0].add(m)});
  r.arms.forEach((a,i)=>{const s=i?1:-1,m=Part().add(loft([[-1.12,.2,.2],[-1.08,.235,.235],[-.72,.2,.2],[-.68,.17,.17]],{seg:16}),M,[s*.02,0,.06]).mesh();m.material=gmat();a.children[0].add(m);
    if(i){ /* espasa */const w=Part().add(tube([[0,-.3,0,.07],[0,.12,0,.065]],{seg:8,sub:2}),'#5a3522').add(ball(10,8),GO,[0,-.36,0],{s:.1}).add(block(.62,.1,.12,.03),GO,[0,.17,0]).add(tube([[0,.2,0,.12],[0,1.5,0,.11],[0,1.95,0,.01]],{seg:6,sub:3,flat:.35}),'#e4eaf2').mesh();w.material=gmat();const q=r.tool=G();q.position.set(s*.02*U,-1.26*U,.12*U);w.scale.setScalar(U);q.rotation.x=r.toolR=1.15;q.add(w);a.add(q)}
    else{ /* escut */const P=Part(),q=ball(24,18),p=q.attributes.position;for(let k=0;k<p.count;k++){const y=p.getY(k);p.setXYZ(k,p.getX(k)*(y<0?Math.sqrt(1-y*y*.75):1),y*(y>0?.85:1.15),p.getZ(k))}q.computeVertexNormals();P.add(q,GO,[0,0,0],{s:[.5,.56,.1]});P.add(q,(x,y)=>(x>0)===(y>0)?c:'#fff6e4',[0,0,.04],{s:[.43,.49,.1]});P.add(ball(12,8),GO,[0,0,.14],{s:[.1,.1,.05]});const e=P.mesh();e.position.set(-.06,-1.05,.28);e.rotation.y=-.3;a.children[0].add(e)}});
  r.covers=1;r.hatMetal=P=>{P.add(cap(.98,1.5,2.1,0,1),M,[0,-3.98*1.38,0],{s:[1.4,1.38,1.4]});P.add(tube([[0,.62,1.0,.06],[0,1.12,.62,.07],[0,1.24,0,.07],[0,1.0,-.72,.06],[0,.3,-1.12,.05]],{seg:8}),GO);
    P.add(tube(Array.from({length:19},(_,k)=>{const a=-.35+k/18*(Math.PI+.7),s=Math.sin(a);return[Math.cos(a)*1.14,.5*Math.max(0,s)**1.5-.12,s*1.08,.07]}),{seg:8}),DM);
    /* visera pujada */P.add(tube([[-.8,.72,.72,.1],[-.45,.95,.96,.2],[0,1.02,1.06,.24],[.45,.95,.96,.2],[.8,.72,.72,.1]],{seg:12,flat:.4}),M);for(let k=-2;k<=2;k++)P.add(block(.05,.2,.04,.01),'#3a404c',[k*.17,1.04,1.16-Math.abs(k)*.04],{r:[-.4,0,0]});for(const s of[-1,1])P.add(ball(10,8),GO,[s*1.12,.28,.1],{s:.1})};
  r.hat=P=>{for(let k=0;k<9;k++){const t=k/8;P.add(tube([[0,1.24,-.05-t*.1,.1],[Math.sin(k*2)*.1,1.6+.3*(1-t),-.1-t*.5,.15],[Math.sin(k*3)*.16,1.55+.1*(1-t)-t*.55,-.5-t*.75,.12],[Math.sin(k*3)*.2,1.2-t*.8,-.85-t*.7,.01]],{seg:8}),k%2?c:tone(c,.18))}};
  r.walk='ferro';return r},

/* català: camisa blanca, armilla, faixa vermella, calça curta, mitges, espardenyes de vetes i barretina */
catala(c,f){const R='#c8252f',K='#26262e',r=build({skin:f.skin,bottom:K,top:(x,y,z)=>z>.12&&Math.abs(x)<.11&&y>HIP+.12?'#fbf8f1':K,arm:{top:'#fbf8f1',trim:'#e9e4d8',glove:f.glove},leg:{shoe:'#efe3c4',sole:'#c2a878'},
    legExtra:(P,s)=>{P.add(tube([[0,-.8,0,.262],[0,-1.3,.01,.205]],{seg:12,sub:2}),'#fbf8f1');for(let k=0;k<2;k++)P.add(tube(Array.from({length:13},(_,i)=>{const a=i/12*TAU*1.5+k*Math.PI;return[Math.sin(a)*.23,-1.38+i*.04,Math.cos(a)*.23,.025]}),{seg:5}),K)},
    body:B=>{B.add(loft([[HIP-.03,.262,.212],[HIP-.02,.285,.232],[HIP+.13,.29,.236],[HIP+.14,.268,.216]],{seg:30,sub:3}),R);B.add(tube([[.24,HIP+.06,.12,.04],[.28,HIP-.12,.12,.05],[.27,HIP-.26,.1,.02]],{seg:7,flat:.4}),R);
      B.add(ring(.115,.035,20),'#fbf8f1',[0,SH+.02,.01],{r:[Math.PI/2+.2,0,0]});for(let k=0;k<3;k++)B.add(ball(8,6),'#d9b54a',[.12,HIP+.2+k*.08,.222],{s:.02});B.add(block(.12,.06,.03,.01),c,[-.13,HIP+.36,.215])}});
  r.covers=1;r.hat=P=>{P.add(loft([[.55,.82,.78],[.58,.86,.82],[.78,.86,.82],[.8,.82,.78]],{seg:40,sub:2}),tone(R,-.35));
    P.add(tube([[0,.7,0,.8],[0,1.1,-.02,.74],[.04,1.42,.04,.55],[.14,1.62,.26,.36],[.26,1.6,.56,.24],[.34,1.38,.78,.13],[.36,1.22,.84,.05]],{seg:24}),R)};
  return r},

/* rei: túnica del color del jugador, capa de vellut vermell amb vora d'ermini, corona i ceptre */
rei(c,f){const GO='#e8b53c',RV='#8e1f35',erm=(x,y,z)=>Math.sin(x*41+1)*Math.sin(y*37)*Math.sin(z*29+2)>.55?'#1d1a22':'#fbf8f1',
  r=build({skin:f.skin,bottom:'#f3ecdc',top:(x,y)=>y>SH-.07?GO:c,arm:{top:c,trim:GO,glove:f.glove},leg:{shoe:'#6a3a1e',sole:'#3a2010',boot:1},
    body:B=>{B.add(loft([[HIP+.02,.262,.212],[HIP+.03,.282,.23],[HIP+.09,.282,.23],[HIP+.1,.262,.212]],{seg:28,sub:2}),GO);B.add(ball(12,8),'#c2303c',[0,HIP+.06,.235],{s:[.05,.05,.025]});
      for(let k=0;k<4;k++)B.add(ball(8,6),GO,[0,HIP+.18+k*.08,.222-k*.006],{s:.022});
      /* capa fins a terra i coll d'ermini */
      B.add(tube([[0,SH+.02,-.1,.17],[0,SH-.12,-.24,.3],[0,HIP+.1,-.32,.38],[0,HIP-.25,-.38,.45],[0,.06,-.44,.5]],{seg:24,flat:.12}),RV);
      B.add(tube([[0,.04,-.46,.52],[0,.12,-.46,.52]],{seg:24,sub:2,flat:.14}),erm);
      B.add(ring(.2,.07,30),erm,[0,SH-.0,-.02],{r:[Math.PI/2+.15,0,0],s:[1.25,1.1,1]})}});
  const CP=(Part().add(tube([[0,-.4,0,.06],[0,1.7,0,.055]],{seg:8,sub:3}),GO).add(ball(16,12),GO,[0,1.85,0],{s:.2}).add(ball(10,8),'#c2303c',[0,1.85,.17],{s:.07}).add(tube([[0,2.0,0,.04],[0,2.35,0,.04]],{seg:6,sub:2}),GO).add(tube([[-.13,2.22,0,.04],[.13,2.22,0,.04]],{seg:6,sub:2}),GO).add(ring(.1,.035,14),GO,[0,1.55,0],{r:[Math.PI/2,0,0]}).mesh());
  {const q=r.tool=G();CP.material=gmat();CP.scale.setScalar(U);q.position.set(.02*U,-1.26*U,.12*U);q.rotation.x=r.toolR=.35;q.add(CP);r.arms[1].add(q)}
  r.hatMetal=P=>{P.add(loft([[.6,.78,.74],[.63,.82,.78],[.94,.86,.82],[.97,.82,.78]],{seg:40,sub:3}),GO);
    for(let k=0;k<8;k++){const a=k/8*TAU,x=Math.sin(a),z=Math.cos(a),h=k%2?.22:.36;P.add(tube([[x*.84,.92,z*.8,.13],[x*.86,.92+h*.6,z*.82,.07],[x*.87,.92+h,z*.83,.02]],{seg:8,flat:.5}),GO);P.add(ball(10,8),GO,[x*.87,.95+h,z*.83],{s:.06});P.add(ball(10,8),k%2?'#2f6fd0':'#c2303c',[x*.86,.78,z*.82],{s:[.07,.08,.04],r:[0,a,0]})}};
  r.hat=P=>P.add(ball(24,16),RV,[0,.92,0],{s:[.76,.42,.72]});return r},

/* gilaba: túnica blanca llarga fins als peus, coll botonat, sandàlies, i mocador blanc (gutra) amb el cordó negre (agal) */
gilaba(c,f){const W='#f7f5ef',r=build({skin:f.skin,bottom:W,top:W,arm:{top:W,trim:'#e6e2d6',r:.23,glove:f.glove},leg:{shoe:'#8a5a32',sole:'#5a3a20'},
    rows:[[HIP-.06,.2,.16],[HIP-.04,.268,.222],[HIP+.06,.27,.22],[HIP+.3,.285,.225],[HIP+.43,.28,.2],[HIP+.49,.205,.16],[HIP+.515,.12,.115]],
    body:B=>{B.add(ring(.118,.03,22),'#e6e2d6',[0,SH+.02,.01],{r:[Math.PI/2+.2,0,0]});B.add(tube([[0,SH-.02,.17,.01],[0,SH-.2,.218,.012]],{seg:6}),'#e6e2d6');for(let k=0;k<4;k++)B.add(ball(8,6),'#d9d2c0',[.025,SH-.05-k*.045,.2+k*.005],{s:.015});B.add(block(.08,.05,.02,.01),c,[-.13,HIP+.36,.22])}});
  r.skirt=faldilla(r,[[.04,.3,.27],[.08,.31,.28],[HIP-.1,.285,.24],[HIP+.05,.272,.222],[HIP+.09,.2,.16]],W);
  /* gutra: una sola tela que fa de cúpula al cap, deixa la cara oberta i cau per sobre les espatlles, més llarga darrere; amb gruix i plecs */
  const cloth=(d,inv)=>{const THREE=T(),NU=56,NV=34,pos=[],ix=[],ss=(a,b,x)=>{const q=Math.max(0,Math.min(1,(x-a)/(b-a)));return q*q*(3-2*q)};
    for(let j=0;j<=NV;j++)for(let i=0;i<=NU;i++){const u=i/NU,t=j/NV;
      const yb0=-2.25,y0=1.28;let y=y0+(yb0-y0)*t;const th0=.7*ss(.72,.4,y),th=th0+u*(TAU-2*th0),back=(1-Math.cos(th))/2;
      const yb=-1.75-.55*back;y=y0+(yb-y0)*t;
      const top=y>.55?Math.sqrt(Math.max(0,1-((y-.55)/.75)**2)):1,flare=y<-.7?1+.32*ss(-.7,-2.2,y)*(.6+.4*back):1;
      const r=(1.13*top*flare+.025*Math.sin(th*9+y*2)*(y<.3?1:.3))-d;pos.push(Math.sin(th)*r,y,Math.cos(th)*r)}
    for(let j=0;j<NV;j++)for(let i=0;i<NU;i++){const a0=j*(NU+1)+i,b0=a0+1,c0=a0+NU+1,d0=c0+1;inv?ix.push(a0,b0,c0,b0,d0,c0):ix.push(a0,c0,b0,b0,c0,d0)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();return g};
  r.covers=1;r.hat=P=>{P.add(cloth(0,0),(x,y,z)=>tone('#fbfaf6',-.05+.05*Math.sin(Math.atan2(x,z)*9+y*2)));P.add(cloth(.045,1),'#e9e5da');P.add(ball(24,12),'#fbfaf6',[0,1.24,0],{s:[.34,.09,.34]});
    /* agal: dos cordons negres que aguanten la tela */
    for(const y of[.6,.74])P.add(ring(1.155-(y-.6)*.25,.075,44),'#1d1a22',[0,y,-.03],{r:[Math.PI/2+.1,0,0]})};
  return r},

/* centaure: el tronc nu té la pell de la cara que portis; de cintura en avall, un cavall castany amb la manta del color del jugador.
   `up` apuja el tronc i el cap; `horse` és el cos de cavall, que es gira una mica perquè es vegi de cara; `hind` són les potes del darrere
   i `knees` els genolls (davant, davant, darrere, darrere): mii3d.js els doblega quan trota i quan s'alça de potes */
centaure(c,f){const B='#a8642f',LB='#d9a066',K='#3b2116',GO='#e8b53c',LE='#6b3f22',H=.68,UPY=.24,TA=TAU,
  coat=(x,y,z)=>mix(tone(B,-.14*smooth(.0,-.24,z)),LB,smooth(.06,.24,z)*.75),
  r=build({skin:f.skin,bottom:B,top:f.skin,arm:{sleeve:0},rows:[[HIP-.02,.2,.16],[HIP+.06,.215,.172],[HIP+.17,.225,.178],[HIP+.3,.272,.205],[HIP+.41,.288,.2],[HIP+.485,.205,.155],[HIP+.52,.11,.105]],
    body:Q=>{ /* corretja creuada i carcaix amb fletxes a l'esquena */
      for(const z of[1,-1])Q.add(tube([[-.2,SH+.0,.05*z,.03],[-.11,SH-.12,.195*z,.034],[.06,HIP+.26,.205*z,.034],[.22,HIP+.13,.08*z,.03]],{seg:8,flat:.35}),c);Q.add(ring(.036,.012,18),GO,[-.02,HIP+.325,.222],{s:[1,1,.8]});
      const q=[-.16,HIP+.36,-.27],z=-.5;Q.add(loft([[-.24,.05,.05],[-.22,.07,.07],[.12,.085,.085],[.15,.085,.085]],{seg:20}),LE,q,{r:[0,0,-z]});for(const y of[-.17,.12])Q.add(loft([[y-.02,.07,.07],[y-.015,.09,.09],[y+.015,.092,.092],[y+.02,.07,.07]],{seg:20,sub:2}),y>0?GO:c,q,{r:[0,0,-z]});
      for(const [dx,dz,l] of[[-.03,.02,.36],[.03,-.02,.4],[.0,.035,.32]]){const a=[q[0]-Math.sin(-z)*-0+dx,q[1],q[2]+dz],T2=(k,w)=>[a[0]+Math.sin(z)*k*-1*-1,a[1]+Math.cos(z)*k,a[2],w];Q.add(tube([T2(.05,.009),T2(l-.08,.009)],{seg:6,sub:2}),'#c99a5b');Q.add(tube([T2(l-.13,.006),T2(l-.09,.032),T2(l-.03,.03),T2(l,.004)],{seg:8,flat:.3}),c)}
      /* melic */Q.add(ball(10,8),tone(f.skin,-.25),[0,HIP+.2,.18],{s:[.014,.018,.008]})}}),g=G(),h=G();
  r.legs.forEach(l=>r.g.remove(l));r.g.position.y=UPY;g.add(r.g,h);h.rotation.order='YXZ';
  /* canelleres de cuir */
  r.arms.forEach((a,i)=>{const s=i?1:-1;a.children[0].add(Part().add(loft([[-1.12,.1,.1],[-1.1,.135,.135],[-.78,.155,.155],[-.76,.12,.12]],{seg:16,sub:3}),LE,[s*.02,0,.06]).add(ring(.142,.022,18),GO,[s*.02,-1.08,.06],{r:[Math.PI/2,0,0]}).add(ring(.158,.022,18),GO,[s*.02,-.79,.06],{r:[Math.PI/2,0,0]}).mesh())});
  const P=Part();
  /* cos: pit fort, llom una mica enfonsat i gropa rodona */
  P.add(loft([[-.98,.05,.06,-.04],[-.95,.16,.15,-.04],[-.82,.25,.235,-.03],[-.62,.255,.235,-.005],[-.42,.225,.205,.025],[-.2,.235,.23,.02],[0,.245,.25,0],[.12,.225,.235,-.01],[.22,.15,.17,-.02],[.26,.03,.04,-.02]],{seg:36,sub:5}),coat,[0,H,0],{r:[Math.PI/2,0,0]});
  for(const s of[-1,1]){P.add(ball(20,16),B,[s*.135,H-.02,-.76],{s:[.145,.215,.2],r:[.25,0,0]});P.add(ball(20,16),B,[s*.125,H-.02,.05],{s:[.125,.205,.155],r:[-.2,0,0]})}
  /* pas del cavall al tronc: el pèl puja en flocs curts i fa punxa al davant */
  P.add(loft([[H,.235,.22,.0],[H+.14,.24,.215],[H+.24,.226,.186],[H+.3,.219,.178]],{seg:32,sub:4}),B);
  for(let q=0;q<2;q++)for(let k=0;k<22;k++){const a=(k+q*.5)/22*TA,x=Math.cos(a),z=Math.sin(a),v=.05*Math.max(0,z)**6+.035*Math.max(0,-z)**4,y=H+.22+q*.035+v;P.add(tube([[x*.215,y-.05,z*.17,.05],[x*.226,y+.02,z*.182,.04],[x*.226,y+.075,z*.183,.004]],{seg:8,flat:.75}),k%2?B:tone(B,.04))}
  /* crinera: de la creu cap al llom */
  for(let k=0;k<16;k++){const t=k/15,z=-.16-t*.12,y=H+.37-t*.15,s=k%2?1:-1;P.add(tube([[0,y,z,.045],[s*.05,y+.05,z-.05,.05],[s*.12,y-.02,z-.08,.04],[s*.16,y-.12,z-.09,.004]],{seg:7,flat:.6}),k%3?K:tone(K,.14))}
  /* manta: cobreix el llom i els costats, amb vora d'or i serrell */
  const a0=.58,MR=[[-.64,.25,.23,-.005],[-.63,.272,.252,-.005],[-.42,.243,.223,.025],[-.3,.247,.234,.022],[-.29,.225,.21,.022]];
  P.add(loft(MR,{seg:64,sub:4,mod:a=>Math.sin(a)>Math.sin(a0)?.88:1}),c,[0,H,0],{r:[Math.PI/2,0,0]});
  const ed=(z,rx,rz,o)=>P.add(tube(Array.from({length:21},(_,k)=>{const a=a0-k/20*(Math.PI+2*a0);return[Math.cos(a)*rx,H-Math.sin(a)*rz-o,z,.014]}),{seg:7,sub:2}),GO);ed(-.632,.274,.254,-.005);ed(-.3,.25,.237,.022);
  for(const s of[-1,1])for(let k=0;k<9;k++){const t=k/8,z=-.63+t*.33,x=s*(.232-.022*Math.sin(t*Math.PI)),y=H-.142-.01*t;P.add(ball(8,6),GO,[x,y,z],{s:.02});P.add(tube([[x,y,z,.012],[x+s*.006,y-.04,z,.016],[x+s*.004,y-.075,z,.012]],{seg:6}),k%2?GO:'#fff3df')}
  h.add(P.mesh());
  /* potes amb genoll: dalt, i canya amb peülla que penja del genoll */
  r.knees=[];
  const pota=(s,x,z,back)=>{const l=G(),kn=G(),A=Part(),L=Part(),ky=back?-.32:-.34,kz=back?-.07:.01,gr=-H-ky,cl=(q,y)=>y<gr+.17?'#fff3e0':mix(B,K,.35*smooth(.02,-.08,y));
    A.add(tube(back?[[0,.08,.02,.13],[0,-.06,.05,.13],[0,-.19,.0,.085],[0,-.3,-.065,.055],[0,-.34,-.07,.045]]:[[0,.08,0,.105],[0,-.08,.0,.1],[0,-.2,.012,.072],[0,-.32,.01,.055],[0,-.37,.01,.045]],{seg:16}),(q,y)=>mix(B,K,.35*smooth(-.18,-.34,y)));
    L.add(ball(12,10),mix(B,K,.35),[0,0,back?-.006:.008],{s:[.055,.062,.058]});L.add(tube([[0,.02,0,.05],[0,-.07,0,.041],[0,gr+.14,0,.038],[0,gr+.09,.004,.048],[0,gr+.05,.01,.05]],{seg:14}),cl);
    /* ferradura daurada, ben gruixuda */L.add(loft([[gr,.082,.094,.024],[gr+.006,.094,.106,.024],[gr+.034,.094,.106,.024],[gr+.04,.08,.09,.022]],{seg:20,sub:2}),'#f2c230');L.add(loft([[gr+.035,.078,.088,.022],[gr+.08,.06,.066,.01],[gr+.095,.04,.042,.005]],{seg:20,sub:3}),'#2e1c14');
    for(let k=0;k<11;k++){const a=k/11*TA,u=Math.cos(a),v=Math.sin(a);L.add(tube([[u*.034,gr+.15,v*.034,.018],[u*.052,gr+.1,v*.052,.02],[u*.074,gr+.045,v*.074+.008,.002]],{seg:6}),k%2?'#fffaf0':'#efe0c8')}
    l.position.set(x*s,H,z);kn.position.set(0,ky,kz);l.add(A.mesh());kn.add(L.mesh());l.add(kn);h.add(l);r.knees.push(kn);return l};
  r.legs=[-1,1].map(s=>pota(s,.13,.06));r.hind=[-1,1].map(s=>pota(s,.145,-.76,1));
  r.g=g;r.horse=h;r.up=UPY;r.size=.92;r.tailAt=[0,.28,-.8];
  /* la cua és la de la cara que portis (guineu, castor…); si no en té, de cavall */
  r.tail={parts:Q=>{for(let k=0;k<11;k++){const x=(k-5)*.017,o=(k%3)*.03,e=Math.sin(k*2.1)*.04;Q.add(tube([[x*.3,.5,-.12,.035],[x*.7,.57+o*.3,-.23,.05],[x*1.5,.42,-.36-o,.058],[x*2+e,.14,-.38-o,.055],[x*2.3-e,-.08,-.33-o,.035],[x*2+e,-.2-o,-.28,.003]],{seg:8}),k%3?K:tone(K,.16))}Q.add(ring(.052,.02,18),c,[0,.545,-.19],{r:[.35,0,0]})}};
  return r},

/* monjo budista: hàbit safrà amb una espatlla nua, faixa del color del jugador, rosari de fusta i sandàlies */
monjo(c,f){const O='#f08c1e',D='#b8481c',ln=x=>HIP+.24+(x+.28)*.71,r=build({skin:f.skin,bottom:O,top:(x,y)=>y>ln(x)?f.skin:O,
    armGeo:[arm(-1,{sleeve:0,skin:f.skin})],arm:{top:O,trim:D,r:.26},leg:{shoe:'#8a5a32',sole:'#5a3a20'},
    rows:[[HIP-.06,.2,.16],[HIP-.04,.264,.218],[HIP+.05,.268,.216],[HIP+.28,.277,.217],[HIP+.42,.275,.197],[HIP+.485,.2,.157],[HIP+.52,.11,.105]],
    body:B=>{for(const z of[1,-1]){B.add(tube([[-.285,HIP+.22,0,.045],[-.2,HIP+.29,.155*z,.05],[-.05,HIP+.4,.2*z,.052],[.08,SH-.01,.14*z,.055],[.13,SH+.03,0,.05]],{seg:10,flat:.55}),D);
        B.add(tube([[-.27,HIP+.12,.03*z,.03],[-.12,HIP+.2,.2*z,.03],[.08,HIP+.33,.215*z,.03],[.2,SH-.06,.1*z,.02]],{seg:8,flat:.5}),tone(O,-.12))}
      /* tela que penja de l'espatlla */B.add(tube([[.17,SH+.02,-.02,.09],[.19,SH-.05,.14,.1],[.18,HIP+.24,.225,.1],[.17,HIP-.02,.25,.11],[.17,HIP-.2,.265,.1]],{seg:12,flat:.22}),tone(O,.1));
      B.add(loft([[HIP+.0,.268,.22],[HIP+.01,.284,.236],[HIP+.08,.284,.234],[HIP+.09,.268,.216]],{seg:30,sub:2}),c);
      /* rosari */for(let k=0;k<30;k++){const a=k/30*TAU,s=Math.sin(a),q=Math.cos(a),d=(1+q)/2,x=s*.15,y=SH+.045-.27*d*d;B.add(ball(10,8),k%6?'#7a4522':'#a5673a',[x,y,q>0?.1+.145*Math.min(1,d*1.5-.35):-.12*-q-.0],{s:.026})}
      B.add(tube([[0,SH-.24,.25,.018],[0,SH-.32,.255,.03],[0,SH-.36,.255,.004]],{seg:7}),'#c2303c')}});
  r.skirt=faldilla(r,[[.05,.29,.26],[.09,.305,.275],[HIP-.12,.282,.237],[HIP+.04,.27,.218],[HIP+.08,.2,.16]],O,(a,k)=>1+.045*Math.max(0,1-k)*Math.sin(a*11));
  return r},

/* nadó: ben grassonet, només amb el bolquer i el xumet a la boca (`pac`, el posa makeHead); tota la pell és la de la cara que portis */
nado(c,f){const S=f.skin,W='#fbfaf6',plec=(P,x,y,z,q)=>P.add(ring(q,.03,20),tone(S,-.14),[x,y,z],{r:[Math.PI/2,0,0]}),
    r=build({skin:S,bottom:W,top:S,rows:[[HIP-.07,.25,.23],[HIP,.36,.32,.01],[HIP+.14,.415,.385,.045],[HIP+.27,.385,.33,.035],[HIP+.39,.33,.25,.01],[HIP+.475,.24,.175],[HIP+.52,.12,.11]],
    armGeo:[-1,1].map(s=>{const P=Part();P.add(tube([[-s*.05,.14,0,.05],[s*.05,.03,0,.24],[s*.24,-.25,.04,.29],[s*.36,-.5,.1,.215],[s*.4,-.68,.13,.255],[s*.4,-.92,.13,.15]],{seg:18}),S);P.add(ring(.2,.03,20),tone(S,-.14),[s*.355,-.5,.1],{r:[Math.PI/2-.2,s*.35,0]});plec(P,s*.4,-.9,.13,.135);
      hand({add:(q,k,p,o)=>P.add(q,k,[p[0]+s*.38,p[1],p[2]+.11],o)},-1.02,S,s);return P}),
    body:B=>{B.add(ball(12,10),tone(S,-.28),[0,HIP+.17,.427],{s:[.024,.028,.012]});
      /* plecs de la panxa als costats */for(const s of[-1,1])B.add(tube([[s*.39,HIP+.25,.06,.004],[s*.33,HIP+.245,.225,.014],[s*.22,HIP+.255,.308,.003]],{seg:6}),tone(S,-.14));
      /* bolquer, per sota de la panxa, amb la goma i les cintes del color del jugador */
      B.add(loft([[HIP-.24,.12,.12,.01],[HIP-.21,.24,.23,.01],[HIP-.1,.37,.335,.01],[HIP-.0,.408,.37,.02],[HIP+.06,.41,.378,.032],[HIP+.07,.38,.35,.032]],{seg:40,sub:4,mod:a=>1+.012*Math.sin(a*18)}),W);
      B.add(loft([[HIP+.035,.4,.367,.03],[HIP+.04,.419,.386,.03],[HIP+.068,.42,.388,.033],[HIP+.073,.4,.367,.033]],{seg:40,sub:2}),tone(c,.35));
      for(const s of[-1,1])B.add(block(.13,.075,.03,.012),c,[s*.25,HIP+.01,.327],{r:[0,s*.66,0]})},
    leg:{shoe:S,sole:S},gap:.19});
  r.legs.forEach((l,i)=>{const s=i?1:-1,P=Part();P.add(tube([[0,.05,0,.36],[s*.02,-.3,.03,.44],[s*.02,-.66,.03,.31],[s*.02,-.92,.03,.345],[0,-1.3,0,.2]],{seg:20}),S);plec(P,s*.02,-.68,.03,.3);plec(P,0,-1.23,.01,.215);P.add(ball(18,12),S,[0,-1.35,.12],{s:[.26,.16,.36]});for(let k=0;k<4;k++)P.add(ball(8,6),S,[s*(-.16+k*.1),-1.38,.45-k*.03],{s:.08-k*.008});
    const o=l.children[0],m=P.mesh();m.scale.copy(o.scale);l.remove(o);o.geometry.dispose();l.add(m)});
  r.pac=c;r.size=.86;return r}
};
function heart(r,d){const s=new (T().Shape)();s.moveTo(0,-r);s.bezierCurveTo(-r*1.5,-r*.1,-r*1.1,r*1.05,-r*.5,r*.9);s.bezierCurveTo(-r*.15,r*.85,0,r*.6,0,r*.45);s.bezierCurveTo(0,r*.6,r*.15,r*.85,r*.5,r*.9);s.bezierCurveTo(r*1.1,r*1.05,r*1.5,-r*.1,0,-r);return new (T().ExtrudeGeometry)(s,{depth:d*.4,bevelEnabled:true,bevelThickness:d*.3,bevelSize:d*.3,bevelSegments:2,curveSegments:8})}
/* ================= ANIMALONS DEL GRANGER =================  (davant = +z, unitats del Mii) */
function pet(k){const THREE=T(),g=G(),P=Part(),legs=[],L=(x,z,h,r,c,hf)=>{const q=G();q.position.set(x,h,z);q.add(Part().add(tube([[0,.03,0,r*1.15],[0,-h*.6,0,r],[0,-h+.03,0,r]],{seg:10}),c).add(ball(10,8),hf,[0,-h+.03,.01],{s:[r*1.1,.035,r*1.25]}).mesh());g.add(q);legs.push(q)};
  const ey=(x,y,z,r)=>{for(const s of[-1,1]){P.add(ball(10,8),'#1a1210',[s*x,y,z],{s:r,flat:1});P.add(ball(6,5),'#ffffff',[s*x+r*.3,y+r*.4,z+r*.8],{s:r*.35,flat:1})}};
  if(k==='porc'){const C='#f6a3b0';P.add(ball(22,16),C,[0,.2,-.02],{s:[.145,.135,.19]});P.add(ball(20,16),C,[0,.29,.17],{s:[.12,.115,.11]});P.add(loft([[0,.055,.045],[.02,.06,.05],[.05,.055,.045]],{seg:16,sub:2}),'#ee8296',[0,.27,.255],{r:[Math.PI/2,0,0]});for(const s of[-1,1]){P.add(ball(6,5),'#8f3a4c',[s*.02,.272,.307],{s:[.01,.016,.005]});P.add(tube([[s*.07,.37,.17,.05],[s*.1,.42,.2,.035],[s*.1,.4,.25,.005]],{seg:8,flat:.4}),'#ee8296')}ey(.055,.315,.262,.02);P.add(tube(Array.from({length:9},(_,i)=>[Math.cos(i*.9)*.03,.25+Math.sin(i*.9)*.03,-.2-i*.009,.01]),{seg:5}),'#ee8296');for(const x of[-.08,.08])for(const z of[-.1,.09])L(x,z,.12,.035,C,'#8f3a4c')}
  else if(k==='vaca'){const W='#fffaf2',D='#33292a',spot=(x,y,z)=>Math.sin(x*17+1)+Math.sin(y*19+2)+Math.sin(z*13+x*6)>.75?D:W;P.add(loft([[-.3,.06,.06],[-.27,.15,.15],[-.1,.175,.17],[.1,.165,.165],[.22,.12,.13],[.26,.06,.07]],{seg:24,sub:6}),spot,[0,.36,0],{r:[Math.PI/2,0,0]});P.add(ball(20,16),spot,[0,.54,.3],{s:[.115,.12,.115]});P.add(ball(18,14),'#f7b6b6',[0,.49,.4],{s:[.1,.075,.07]});for(const s of[-1,1]){P.add(ball(6,5),'#a55a62',[s*.035,.51,.465],{s:[.014,.018,.008]});P.add(tube([[s*.06,.63,.28,.022],[s*.1,.69,.28,.018],[s*.09,.75,.3,.004]],{seg:7}),'#e9d6a8');P.add(tube([[s*.1,.58,.27,.03],[s*.17,.58,.26,.045],[s*.22,.54,.26,.005]],{seg:8,flat:.4}),s>0?D:W)}ey(.05,.575,.398,.022);P.add(ring(.1,.018,20),'#c23a3a',[0,.43,.22],{r:[.9,0,0]});P.add(ball(10,8),'#f2c14e',[0,.35,.33],{s:[.035,.042,.035]});P.add(ball(12,8),'#f7b6b6',[0,.21,-.12],{s:[.07,.05,.07]});P.add(tube([[0,.45,-.29,.015],[.03,.3,-.35,.014],[.02,.2,-.34,.035],[.02,.15,-.34,.005]],{seg:7}),(x,y)=>y<.23?D:W);for(const x of[-.09,.09])for(const z of[-.18,.14])L(x,z,.23,.04,W,'#4a3a36')}
  else if(k==='gallina'){const C='#c9702f',D='#8f4520',R='#d8312f',OR='#f2a22e',N=Part(),nk=G();
    /* cos rodó amb el pit clar, cua de plomes enlaire i ales a part */
    P.add(loft([[-.15,.03,.03,.04],[-.11,.075,.07,.025],[0,.115,.105],[.09,.095,.1,-.01],[.14,.04,.05,-.02]],{seg:22,sub:6}),(x,y,z)=>mix(C,'#f0b469',smooth(.02,.12,z)),[0,.19,0],{r:[Math.PI/2,0,0]});
    for(let i=0;i<5;i++){const x=(i-2)*.022;P.add(tube([[x*.6,.21,-.1,.03],[x*1.3,.3,-.17,.035],[x*2,.37-Math.abs(i-2)*.02,-.2,.024],[x*2.3,.39-Math.abs(i-2)*.03,-.235,.003]],{seg:8,flat:.5}),i%2?D:'#5a2c1a')}
    nk.position.set(0,.23,.08);N.add(tube([[0,-.02,0,.07],[0,.07,.03,.055],[0,.13,.04,.045]],{seg:12}),(x,y)=>y<.05?'#e0994d':C);N.add(ball(18,14),C,[0,.15,.045],{s:[.058,.06,.06]});
    for(let i=0;i<4;i++)N.add(ball(10,8),R,[0,.215-Math.abs(i-1.3)*.008,.09-i*.028],{s:[.013,.026,.018]});N.add(tube([[0,.15,.095,.022],[0,.143,.125,.015],[0,.13,.15,.002]],{seg:8}),OR);for(const s of[-1,1]){N.add(ball(8,6),R,[s*.012,.105,.1],{s:[.012,.026,.012]});N.add(ball(10,8),'#1a1210',[s*.042,.165,.08],{s:.013,flat:1});N.add(ball(6,5),'#ffffff',[s*.046,.17,.088],{s:.005,flat:1})}
    nk.add(N.mesh());g.add(nk);g.neck=nk;g.wings=[-1,1].map(s=>{const q=G(),A=Part();for(let i=0;i<4;i++)A.add(tube([[0,0,.05-i*.02,.03],[s*.018,-.05,-.0-i*.02,.036],[s*.01,-.085+i*.012,-.06-i*.02,.004]],{seg:8,flat:.5}),i%2?C:D);q.position.set(s*.1,.235,.015);q.add(A.mesh());g.add(q);return q});
    for(const s of[-1,1]){const q=G(),F=Part();q.position.set(s*.045,.11,.01);F.add(tube([[0,.02,0,.018],[0,-.09,0,.011]],{seg:7,sub:2}),OR);for(const a of[-.55,0,.55,Math.PI])F.add(tube([[0,-.098,0,.012],[Math.sin(a)*.045,-.102,Math.cos(a)*.045,.009],[Math.sin(a)*.06,-.105,Math.cos(a)*.06,.002]],{seg:6,sub:2}),OR);q.add(F.mesh());g.add(q);legs.push(q)}}
  else{const C='#d99a52',W='#fff3df';P.add(loft([[-.17,.04,.04],[-.14,.085,.085],[.05,.1,.1],[.13,.07,.075]],{seg:20,sub:5}),(x,y,z)=>C,[0,.2,0],{r:[Math.PI/2,0,0]});P.add(ball(14,10),W,[0,.17,.09],{s:[.07,.08,.07]});P.add(ball(20,16),(x,y,z)=>Math.abs(x)<.2&&z>.3?W:C,[0,.35,.15],{s:[.105,.1,.1]});P.add(ball(14,12),W,[0,.315,.235],{s:[.055,.045,.06]});P.add(ball(10,8),'#2a1714',[0,.34,.285],{s:[.024,.018,.018]});P.add(tube([[0,.29,.27,.018],[0,.25,.285,.02],[0,.235,.28,.004]],{seg:6,flat:.4}),'#f0717f');for(const s of[-1,1])P.add(tube([[s*.07,.42,.14,.04],[s*.13,.38,.15,.05],[s*.135,.27,.17,.01]],{seg:9,flat:.45}),'#9a5f2c');ey(.045,.37,.235,.02);P.add(ring(.075,.016,18),'#3a86ff',[0,.265,.12],{r:[1.2,0,0]});for(const x of[-.055,.055])for(const z of[-.1,.08])L(x,z,.13,.027,C,W)}
  g.add(P.mesh());let tail=null;if(k==='gos'){tail=G();tail.position.set(0,.24,-.15);tail.add(Part().add(tube([[0,0,0,.025],[0,.08,-.05,.028],[0,.16,-.04,.005]],{seg:7}),'#d99a52').mesh());g.add(tail)}
  return{g,legs,tail,neck:g.neck,wings:g.wings}}

/* ================= MUNTATGE =================
   head(ch) torna el cap amb el mentó a l'origen; build(ch) tot el personatge */
/* xumet al lloc de la boca: `pac` = [[x,y,z,mida]…] a les cares que no tenen boca de dibuix; a la resta es busca on la tenen */
function xumet(f,c){const THREE=T();let L=f.pac;if(!L){f.g.parent.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(f.mouths.normal),v=b.getCenter(new THREE.Vector3());f.g.worldToLocal(v);const m=f.g.worldToLocal(b.max.clone());L=[[v.x,v.y,m.z,1]]}
  if(f.mouths){for(const k in f.mouths)f.mouths[k].parent.remove(f.mouths[k]);f.mouths=null}
  const P=Part();for(const [x,y,z,k] of L){P.add(ball(26,16),c,[x,y,z+.03*k],{s:[.31*k,.22*k,.075*k]});P.add(ball(20,14),'#ffffff',[x,y,z+.1*k],{s:[.13*k,.12*k,.06*k]});P.add(ring(.125*k,.034*k,26),tone(c,.45),[x,y-.1*k,z+.17*k],{r:[-.35,0,0]})}
  f.g.add(P.mesh())}
function makeHead(ch,dress){const f=(FACE[ch.face]||FACE.huma)(ch),wear=f.wear=dress?dress(f):null,g=G(),s=f.s||.5,b=f.bottom||.96;f.g.scale.setScalar(s);f.g.position.y=b*s;g.add(f.g);
  if(wear&&f.ownHat)wear.hat=wear.hatMetal=null;
  if(wear&&wear.pac)xumet(f,wear.pac);
  if(f.fringe&&wear&&wear.covers)f.fringe.visible=false;if(f.wear2&&wear)f.wear2(wear);
  if(f.stem&&wear&&(wear.hat||wear.hatMetal))f.stem.visible=false;const H=(f.hat.big||{})[ch.look]||f.hat;
  if(wear)for(const [fn,mt] of[[wear.hat],[wear.hatMetal,1]])if(fn){const P=Part();fn(P);const m=P.mesh();if(mt)m.material=gmat();m.scale.setScalar(H.s);m.position.y=H.y;f.g.add(m)}
  /* llàgrimes */
  const t=Part(),[ey,ex]=f.eyesAt||[.0,.4];for(const q of[-1,1])t.add(tube([[0,.16,0,.005],[0,.04,0,.05],[0,-.04,0,.065],[0,-.1,0,.02]],{seg:8}),'#6fc8ff',[q*(ex+.12),ey-.22,1.0],{flat:1});const tm=t.mesh();tm.visible=false;tm.castShadow=false;f.g.add(tm);f.tears=tm;f.root=g;f.top=(b+(f.up||(f.bottom?2:1.1)))*s;return f}
window.Persona={FACES,SKINS,HIP,SH,CHIN,WEAR,makeHead,pet,faceOf:ch=>FACE[ch.face]||FACE.huma,person};
})();
