/* SambaParty · personatges 3D dels jugadors
   ch = {face, look (skin), color, name, photoIm}. Les peces es modelen a persona.js; aquí es munten i es mouen.
   Mii3D.make(ch) torna {root, spr, update(cam,t)}. `spr` imita el Sprite d'abans (scale, position,
   material.rotation, material.map = '' | 'win' | 'sad' | 'sit' | 'tied'), així board3d.js el mou igual que sempre.
   Mii3D.shot(ch,pose,mode) en torna una foto (data URL) per als dibuixos en 2D: 'body', 'full' (amb acompanyants) o 'head'. */
(function(){
const T=()=>window.THREE;
const W0=17*368/1160,H0=17,S0=5.4; /* mida del sprite antic · escala del personatge al món del tauler */

/* el mateix personatge es munta repetint les peces ja calculades (Fig.tape, a figures.js) */
const make=(ch,raw)=>Fig.tape(keyOf(ch)+(raw?'|r':''),()=>make0(ch,raw),raw);
function make0(ch,raw){
  const THREE=T(),PS=Persona,G=()=>new THREE.Group();
  /* root (gira en horitzontal) → lift (salts) → sq (aixafar des dels peus) → piv (girs, pel mig del cos) → body */
  const root=G(),lift=G(),sq=G(),pv=G(),body=G();root.add(lift);lift.add(sq);sq.add(pv);pv.add(body);
  const f=PS.makeHead(ch,x=>(PS.WEAR[ch.look]||PS.WEAR.normal)(ch.color||'#3a86ff',x)),W=f.wear,{arms,legs}=W;body.add(W.g);
  /* personatges baixets (gnom, nadó): s'encongeix tot des dels peus */
  lift.scale.setScalar((f.size||1)*(W.size||1));
  const hp=G();const chin=PS.CHIN+(W.up||0);hp.position.y=chin;hp.add(f.root);body.add(hp);
  let tail=null;const TL=f.tail||W.tail,ta=W.tailAt||[0,0,0];if(TL){const P=Fig.kit.Part();TL.parts(P);tail=G();const m=P.mesh();tail.position.set(ta[0],.5+ta[1],-.16+ta[2]);m.position.set(0,-.5,.16);tail.add(m);(W.horse||body).add(tail)}
  /* parella agafada per l'espatlla */
  let mate=null;if(W.mate){mate=W.mate();mate.g.scale.setScalar(.42);mate.g.position.set(.62,0,-.02);body.add(mate.g)}
  /* animalons: van darrere amb un pèl de retard */
  const PO=[[.62,.18],[-.66,-.1],[.3,.5],[-.34,.52]],pets=(W.pets||[]).map((k,i)=>{const q=PS.pet(k),s=[1.15,1.05,1.15,1.1][i];q.g.scale.setScalar(s);q.s0=s;q.o=PO[i];q.g.position.set(q.o[0],0,q.o[1]);root.add(q.g);return q});
  const mid=PS.HIP+.25;pv.position.y=mid;body.position.y=-mid;root.scale.setScalar(S0);
  let pose='';const setFace=m=>{for(const k in f.mouths||{})f.mouths[k].visible=k===m;if(f.jaw)f.jaw.rotation.x=m==='happy'?.38:m==='sad'?.1:.04;f.tears.visible=m==='sad';(f.brows||[]).forEach((b,i)=>{const s=i%2?1:-1;b.rotation.z=m==='sad'?-s*.42:m==='happy'?-s*.12:b.userData.z;b.position.y=b.userData.y+(m==='happy'?.07:0)})};
  (f.brows||[]).forEach(b=>b.userData.y=b.position.y);setFace('normal');
  const spr={scale:new THREE.Vector3(W0,H0,1),position:new THREE.Vector3(),center:{set(){}},
    material:{rotation:0,needsUpdate:false,get map(){return pose},set map(v){pose=v||'';setFace(pose==='win'?'happy':pose==='sad'||pose==='tied'?'sad':'normal')}}};
  const bl=f.blink||(f.eyes?[f.eyes]:[]),b0=Math.random()*4,UP=new THREE.Vector3(0,1,0);
  /* cops i relliscades: spr.act={kind:'punch'|'kick'|'slide', side, w: agafar embranzida 0..1, h: cop clavat 0..1, tilt}; spr.face = cap on mira, en angle del món */
  /* gestos propis de la skin (gestos.js) */
  const GE=window.Gestos&&!W.horse?Gestos.rig(ch.look,{W,arms,legs,body,hp,pv,lift,sq,mid,raw,color:ch.color||'#3a86ff',skin:f.skin,spr,root,pets,top:chin+f.top}):null;if(GE){spr.calm=GE.g.calm;spr.glide=GE.g.glide;spr.snow=GE.g.snow;spr.moves=GE.g.moves;spr.ogre=GE.g.ogre;spr.diceStay=GE.g.stay;spr.dret=GE.g.dret}
  if(W.horse){spr.glide=n=>n%3?3.2:11;spr.snow='#d9c7a0';spr.diceUp=2.3;spr.ogre=[['potes',1,11,0,0,0,1.6],['potes',0,11,0,0,0,1.6],['potes',1,13,4,0,1,1.8],['coca',1,21,12,1,1]]}
  /* alçada dels ulls sobre el terra, per posar algú altre a la mateixa mida */
  spr.eyeY=()=>{root.updateWorldMatrix(true,true);const y0=root.getWorldPosition(new THREE.Vector3()).y,b=new THREE.Box3();if(f.eyes)b.setFromObject(f.eyes);return b.isEmpty()?(chin+.42)*S0*spr.k:b.getCenter(new THREE.Vector3()).y-y0};
  spr.horse=!!W.horse;spr.arms=arms;spr.k=(f.size||1)*(W.size||1);let was=false,BC=null,H0T=0;
  function act(){const A=spr.act;if(!A){if(was){was=false;[...arms,...legs].forEach(l=>l.scale.set(1,1,1))}return}was=true;const w=A.w||0,h=A.h||0,q=A.side?1:0,mix=(a,b,c)=>(a+(b-a)*w)*(1-h)+c*h;
    if(A.kind==='slide'){arms.forEach((a,i)=>{if(!(W.fixArm&&i))a.rotation.set(-.3,0,(i?1:-1)*(2.1+Math.sin(performance.now()/70+i)*.25))});legs.forEach((l,i)=>l.rotation.set(-1.4,0,(i?1:-1)*.16));body.rotation.set(A.tilt||0,0,0);return}
    /* capbussada: braços per davant del cap i cames estirades que pataleja */
    if(A.kind==='dive'){arms.forEach((a,i)=>{if(!(W.fixArm&&i))a.rotation.set(0,0,(i?1:-1)*2.9)});legs.forEach((l,i)=>l.rotation.set((i?1:-1)*Math.sin(performance.now()/45)*.35,0,0));body.rotation.set(A.tilt||0,0,0);return}
    /* coça del centaure: agafa pes al davant, aixeca la gropa i estira les potes del darrere (les potes, més avall, amb el cavall) */
    if(A.kind==='coca'){arms.forEach((a,i)=>a.rotation.set(mix(-.3,-.9,.4),0,(i?1:-1)*mix(.2,.35,1.5)));body.rotation.set(mix(0,-.16,.62),0,0);return}
    if(A.kind==='potes'){arms.forEach((a,i)=>a.rotation.set(mix(-.3,-.5,.3),0,(i?1:-1)*mix(.3,2.2,1.2)));body.rotation.set(mix(0,-.3,-.12),0,0);return}
    /* botó: braç amunt i cop avall */
    if(A.kind==='press'){const i=W.fixArm?0:q;arms[i].rotation.set(mix(-.3,-2.7,-1.1),0,0);arms[i].scale.set(1,1+.15*h,1);body.rotation.x=.3*h-.1*w*(1-h);return}
    /* estirar la corda: braços endavant i cames clavades; h = estrebada */
    if(A.kind==='pull'){arms.forEach((a,i)=>{if(!(W.fixArm&&i))a.rotation.set(-1.45+.35*h,0,(i?-1:1)*.22)});legs.forEach((l,i)=>l.rotation.set(i?-.55:-.15,0,(i?1:-1)*.1));body.rotation.x=-.12*h;return}
    /* pintar: el braç del pinzell segueix el traç */
    if(A.kind==='paint'){const i=W.fixArm?0:1;arms[i].rotation.set(-1.75+(A.y||0),0,A.x||0);return}
    /* guàrdia: punys davant */
    arms.forEach((a,i)=>{const s=i?1:-1;if(W.fixArm&&i)return;a.rotation.set(-1.25,0,-s*.12);a.scale.set(1,.82,1)});legs.forEach((l,i)=>l.rotation.set(i===q?.28:-.28,0,(i?1:-1)*.1));
    if(A.kind==='punch'){const i=W.fixArm?0:q,s=i?1:-1;arms[i].rotation.set(mix(-1.25,.75,-1.62),0,-s*mix(.12,-.25,.2));arms[i].scale.set(1+.25*h,mix(.82,.8,1.45),1+.25*h);body.rotation.set(mix(.04,-.12,.28),s*mix(0,.6,-.75),0)}
    else{const s=q?1:-1;legs[q].rotation.set(mix(.28,1.0,-1.72),0,s*.05);legs[q].scale.set(1+.2*h,mix(1,.92,1.4),1+.2*h);legs[1-q].rotation.x=mix(-.28,-.35,.3);arms.forEach((a,i)=>{if(!(W.fixArm&&i))a.rotation.set(mix(-1.25,-.6,.5),0,(i?1:-1)*mix(.1,.7,1.15))});body.rotation.set(mix(.04,.3,-.5),0,0)}}
  /* moviment de les articulacions: t = temps, mv = 0 quiet … 1 caminant */
  function anim(t,mv){
    const up=pose==='win',sad=pose==='sad',sit=pose==='sit',tied=pose==='tied',free=!up&&!tied&&!sit,k=W.walk,w=Math.sin(t*(k==='diva'?9:k==='ferro'?10:13)),ski=k==='ski',diva=k==='diva';
    arms.forEach((a,i)=>{const s=i?1:-1;if(W.fixArm&&i){a.rotation.set(0,0,0);return}
      a.rotation.set(0,0,s*(tied?spr.bound?1.57:1.55+Math.sin(t*7+i*2)*.12:up?2.6+Math.sin(t*12)*.25:sad?.05:sit?.9:.2+Math.sin(t*1.7+i)*.04));
      if(free)a.rotation.x=ski?-.35+mv*(.2+Math.sin(t*6)*.75):-s*w*(k==='ferro'?.5:.8)*mv});
    /* cames: esquiant llisquen juntes; la resta fan passes */
    legs.forEach((l,i)=>{const s=i?1:-1;l.rotation.set(ski?s*Math.sin(t*6)*.1*mv:s*w*(diva?.5:k==='ferro'?.45:.65)*mv*(sit?0:1),0,up&&!ski?s*.1:diva?s*-.03*mv:0)});
    if(spr.talk){arms[0].rotation.set(-.45-.35*Math.sin(t*3.1),0,-(.45+.3*Math.sin(t*2.3)));arms[1].rotation.set(-.95+.35*Math.sin(t*4.1),0,.7+.5*Math.sin(t*2.7));setFace(Math.sin(t*17)+Math.sin(t*11)>0?'happy':'normal')}
    /* en ple salt: braços enlaire i cames obertes */
    if(spr.air&&!tied){const j=spr.air;legs.forEach((l,i)=>{l.rotation.x=(i?.75:-.55)*j;l.rotation.z=(i?1:-1)*.12*j});arms.forEach((a,i)=>{if(!(W.fixArm&&i)){a.rotation.x*=1-j;a.rotation.z+=((i?1:-1)*2.1-a.rotation.z)*j}})}
    /* penjat d'una liana: braços amunt i les cames van al darrere (spr.hang = quant es queden enrere) */
    if(spr.hang!==undefined&&!tied){legs.forEach((l,i)=>l.rotation.set((i?.35:-.2)+spr.hang*.5,0,(i?1:-1)*.08));arms.forEach((a,i)=>{if(!(W.fixArm&&i))a.rotation.set(0,0,(i?1:-1)*(spr.grip||2.95))})}
    /* cos: l'esquiador s'ajup, el d'estil balanceja els malucs */
    body.rotation.set(ski&&free?.24*mv:0,diva&&free?Math.sin(t*9)*.22*mv+Math.sin(t*1.6)*.07:0,diva&&free?Math.sin(t*9)*.075*mv+Math.sin(t*2.2)*.03:k==='ferro'?w*.035*mv:0);
    body.position.set(diva&&free?Math.sin(t*2.2)*.02:0,-mid,0);
    act();
    /* centaure: trota amb les potes creuades i els genolls doblegats; quan guanya s'alça de potes; quiet, ensenya el cos de cavall de costat */
    if(W.horse){const K=W.knees,tr=free&&!spr.act&&!spr.air?mv:0,re=up&&!spr.air?1:0,c=Math.cos(t*13);W.hind.forEach((l,i)=>{l.rotation.copy(legs[1-i].rotation);if(re)l.rotation.set(.34,0,0)});
      legs.forEach((l,i)=>{const s=i?1:-1;if(re)l.rotation.set(-.75+Math.sin(t*9+i*2.4)*.35,0,0);K[i].rotation.x=re?1.15+Math.sin(t*9+i*2.4+1)*.4:tr*1.15*Math.max(0,-s*c)+(spr.air?.9*spr.air*i:sit?.2:0);K[2+i].rotation.x=-tr*.7*Math.max(0,s*c)});
      const ya=-.55+.35*mv;W.hind.forEach(l=>l.scale.y=1);W.horse.rotation.set(-.34*re,ya,0);W.horse.position.set(Math.sin(ya)*.3*re,.05*re,Math.cos(ya)*.3*re); /* gira per la cintura */body.position.y=-mid+.24*re+tr*.035*Math.abs(c);
      const A=spr.act;if(A&&A.kind==='coca'){const u=A.w||0,h=A.h||0,m=(b,q)=>b*u*(1-h)+q*h;W.horse.rotation.set(m(-.05,.12),0,0);W.horse.position.set(0,0,0);legs.forEach((l,i)=>{l.rotation.set(m(.2,-.85),0,0);K[i].rotation.x=m(.1,.9)});W.hind.forEach((l,i)=>{l.rotation.set(m(-.75,1.15+i*.12),0,(i?1:-1)*.06*h);K[2+i].rotation.x=m(1.1,0);l.scale.set(1,1+.35*h,1)})}}
    /* centaure: galop de casella a casella, grata a terra mentre espera el dau i, d'un bot enrere, el pica amb les ferradures; contra l'ogre, potades */
    if(W.horse){const K=W.knees,A=spr.act,S=Math.sin,C=Math.cos,P=Math.PI,cla=x=>Math.max(0,Math.min(1,x)),pose4=(rx,y,f,kf,b,kb,d=0)=>{W.horse.rotation.set(rx,0,0);W.horse.position.set(0,y,0);legs.forEach((l,i)=>{l.rotation.set(f+(i?d:-d),0,0);K[i].rotation.x=kf});W.hind.forEach((l,i)=>{l.rotation.set(b+(i?d:-d),0,0);K[2+i].rotation.x=kb})};pv.rotation.x=0;
      if(A&&A.kind==='potes'){const u=A.w||0,h=A.h||0,q=A.side?1:0,m=(b,e)=>b*u*(1-h)+e*h;pose4(m(-.5,-.3),m(.1,.06),0,0,m(.5,.3),0);body.position.y+=m(.3,.18);legs.forEach((l,i)=>{const o=i===q?1:.72;l.rotation.x=m(-.5,-1.3*o);K[i].rotation.x=m(1.5,.05+(1-o));l.scale.y=1+.2*h*o});was=true}
      else if(spr.hopK!==undefined&&free){const k=spr.hopK,j=S(k*P),c=C(k*P);pose4(-.26*c,.02,-1.15*j+.25*(1-j),1.3*(1-j)*S(cla(k*2)*P),.95*c-.1,-.9*j,.16);body.position.y+=.07*c;body.rotation.set(.16,0,0);arms.forEach((a,i)=>a.rotation.set(-.5+(i?1:-1)*.5*c,0,(i?1:-1)*.35))}
      else if(spr.dice==='wait'){const g=S(t*7);legs[1].rotation.x=-.45+.4*g;K[1].rotation.x=.55-.5*g;arms.forEach((a,i)=>a.rotation.set(.2,0,(i?1:-1)*.85));H0T=0}
      else if(spr.dice==='hit'){if(!H0T)H0T=t;const u=t-H0T,e=x=>x*x*(3-2*x),k=e(cla((u-.16)/.26))*(1-e(cla((u-.52)/.26)));pv.rotation.x=-1.5*k;pose4(0,0,-1.45*k,1.5*S(k*P)*.6,.5*k,-.5*k,.1*k);legs.forEach(l=>l.scale.y=1+.25*k);was=true;arms.forEach((a,i)=>a.rotation.set(-.3*k,0,(i?1:-1)*(.4+1.2*k)))}else H0T=0}
    hp.rotation.set(sad?.3:tied?.15:ski&&free?-.2*mv:up?-.08:0,diva&&free?Math.sin(t*1.6)*.16:Math.sin(t*.9+b0)*.07,sad?.08:tied?Math.sin(t*3)*.15:sit?Math.sin(t*5)*.12:diva&&free?Math.sin(t*2.2+1)*.06:up?Math.sin(t*8)*.06:0);
    if(GE)GE.apply(t,mv,up,sad,tied||sit||spr.talk||spr.ball||spr.hang!==undefined);
    /* portar algú a coll (spr.carry) i aplaudir (spr.clap) */
    if(spr.carry)arms.forEach((a,i)=>{if(!(W.fixArm&&i))a.rotation.set(-1.32*spr.carry,0,(i?1:-1)*(.2+.24*spr.carry))});
    if(spr.clap){const c=Math.abs(Math.sin(t*9+b0));arms.forEach((a,i)=>{if(!(W.fixArm&&i))a.rotation.set(-1.5,0,(i?-1:1)*(.42-.75*c))});body.position.y+=.05*c}
    /* assegut a terra: cames endavant i obertes, mans a terra (spr.bum: 0 dret, 1 de cul) */
    if(spr.bum&&!W.horse){const b=spr.bum;legs.forEach((l,i)=>l.rotation.set(-1.42*b,(i?1:-1)*.38*b,0));body.position.y-=Math.max(0,legs[0].position.y-.13)*b;body.rotation.x-=.1*b;arms.forEach((a,i)=>{if(!(W.fixArm&&i))a.rotation.set(.35*b,0,(i?1:-1)*.55)})}
    if(spr.ball)spr.ball(BC||(BC={arms,legs,body,hp,pv,lift,sq,mid,fix:W.fixArm})); /* balls i reaccions de la sala (ball.js) */
    if(spr.look)hp.rotation.y+=spr.look; /* mira enrere */
    {const q=(t+b0)%3.7,o=q<.13?Math.max(.08,Math.abs(q-.065)/.065):1;bl.forEach(e=>e.scale.y=o)}
    if(f.wag)f.wag.rotation.set(Math.sin(t*5)*.12+.25*mv,Math.sin(t*3.1)*.2,0);if(tail)tail.rotation.set(0,Math.sin(t*(up?14:4+6*mv))*.28,0);
    if(mate){mate.arms[0].rotation.set(.1,0,-.12);mate.arms[1].rotation.set(0,0,up?2.5+Math.sin(t*11)*.25:.16+Math.sin(t*2)*.03);mate.legs.forEach((l,i)=>l.rotation.x=(i?1:-1)*w*.5*mv)}
    pets.forEach((p,i)=>{const r=p.mv===undefined?mv:p.mv;p.legs.forEach((l,j)=>l.rotation.x=Math.sin(t*16+(j===0||j===3?0:Math.PI)+i)*.7*r);if(p.tail)p.tail.rotation.z=Math.sin(t*18)*.6;
      /* la gallina pica a terra, mou el cap quan camina i aleteja quan guanyes */if(p.neck){const f=t%4,pk=r<.1&&f<1.5?Math.max(0,Math.sin(f/1.5*Math.PI*3)):0;p.neck.rotation.x=pk*1.5+Math.sin(t*16)*.18*r;p.wings.forEach((g,j)=>g.rotation.z=(j?1:-1)*(up||r>.6?.7+Math.sin(t*28)*.6:.04))}p.g.children[0].rotation.x=r<.1?Math.sin(t*1.8+i*2)*.02:0})}
  const _q=new THREE.Quaternion(),_w=new THREE.Vector3(),_l=new THREE.Vector3(),_v=new THREE.Vector3();let mv=0,tl=0,turn=0,trail=[];
  function update(cam,t){
    root.getWorldPosition(_w);const yaw=spr.face!==undefined?spr.face:Math.atan2(cam.position.x-_w.x,cam.position.z-_w.z),dt=Math.min(.1,Math.max(.001,t-tl));tl=t;
    /* si es desplaça, camina i es gira cap on va (fins a tres quarts: la cara sempre es veu) */
    const dx=_w.x-_l.x,dz=_w.z-_l.z,vh=Math.hypot(dx,dz)/dt,go=vh>3&&vh<400;_l.copy(_w);mv+=((go?1:0)-mv)*Math.min(1,dt*10);
    const d=go&&spr.face===undefined&&Math.abs(spr.material.rotation)<.05?Math.max(-1.15,Math.min(1.15,Math.atan2(Math.sin(Math.atan2(dx,dz)-yaw),Math.cos(Math.atan2(dx,dz)-yaw)))):0;turn+=(d-turn)*Math.min(1,dt*8);
    const pw=root.parent?root.parent.getWorldQuaternion(_q):_q.identity();root.quaternion.setFromAxisAngle(UP,yaw+turn).premultiply(pw.invert());
    lift.position.y=spr.position.y/S0;const ax=spr.scale.x/W0,ay=spr.scale.y/H0;sq.scale.set(ax,ay*(1+Math.sin(t*2.4+b0)*.012),ax);pv.rotation.z=spr.material.rotation;
    anim(t,mv);
    if(pets.length){root.updateWorldMatrix(true,false);const cy=Math.cos(yaw),sy=Math.sin(yaw);
      /* de casella a casella, els animals van en fila: cadascun passa per on ha passat el pagès, un tros més enrere */
      const hop=spr.hopK!==undefined,l0=trail[0];if(!hop)trail.length=0;else if(!l0||l0.distanceToSquared(_w)>.1){if(l0&&l0.distanceTo(_w)>60)trail.length=0;trail.unshift(_w.clone());if(trail.length>160)trail.pop()}
      pets.forEach((p,i)=>{
      /* un gest se l'emporta (gestos.js): posició i gir respecte del pagès */
      const X=p.fx;if(X){p.g.scale.setScalar(p.s0*(X.s||1));p.g.position.set(X.x||0,X.y||0,X.z||0);p.g.rotation.set(X.rx||0,X.ry||0,0);p.w=root.localToWorld(p.g.position.clone());p.y=yaw+turn+(X.ry||0);p.mv=1;p.was=1;return}
      if(p.was){p.g.scale.setScalar(p.s0);p.g.rotation.set(0,0,0);p.was=0}
      _v.set(_w.x+(p.o[0]*cy+p.o[1]*sy)*S0,_w.y,_w.z+(-p.o[0]*sy+p.o[1]*cy)*S0);
      if(hop&&trail.length>1){let d=(.62+i*.5)*S0,j=1;for(;j<trail.length;j++){const s=trail[j].distanceTo(trail[j-1]);if(s>=d)break;d-=s}if(j<trail.length)_v.lerpVectors(trail[j-1],trail[j],d/(trail[j].distanceTo(trail[j-1])||1));else _v.copy(p.w||trail[trail.length-1])}
      if(!p.w||p.w.distanceTo(_v)>70)p.w=_v.clone();const px=p.w.x,pz=p.w.z;p.w.lerp(_v,1-Math.exp(-dt*(hop?14:4.5-i*.8)));p.w.y=_v.y+(p.w.y-_v.y)*.6;
      const mx=p.w.x-px,mz=p.w.z-pz,sp=Math.hypot(mx,mz)/dt;p.mv=Math.min(1,sp/8);const want=sp>2.5?Math.atan2(mx,mz):yaw+[.5,-.5,.2,-.6][i];p.y=p.y===undefined?want:p.y+Math.atan2(Math.sin(want-p.y),Math.cos(want-p.y))*Math.min(1,dt*7);
      p.g.position.copy(p.w);root.worldToLocal(p.g.position);p.g.position.y+=Math.abs(Math.sin(t*16+i))*.05*p.mv+(p.dy||0);p.g.rotation.y=p.y-yaw-turn})}}
  /* menys peces per dibuixar: totes les peces d'un mateix material van en una sola malla, i cada peça segueix el seu lloc de sempre com si fos un os */
  if(!raw)bake(root,new Set([f.tears,...Object.values(f.mouths||{})]),keyOf(ch));
  return{root,spr,update,anim,head:f,chin,lift,get wide(){return mate?.36:pets.length?.06:0}}}
/* BAKED: la malla ajuntada de cada personatge es guarda (el mateix ninot surt al tauler, a la prova, a la partida i al podi de cada joc) */
const BAKED=new Map();
function bake(root,skip,key){const THREE=T(),by=new Map();root.updateMatrixWorld(true);
  const shown=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true};
  root.traverse(o=>{const m=o.material,g=o.geometry;if(!o.isMesh||o.isSkinnedMesh||o.isInstancedMesh||skip.has(o)||o.children.length||Array.isArray(m)||!m.vertexColors||m.map||m.transparent||!g.index||Object.keys(g.attributes).join()!=='position,normal,color'||!shown(o))return;
    const k=m.uuid+(o.castShadow?1:0)+(o.receiveShadow?1:0);if(!by.has(k))by.set(k,[]);by.get(k).push(o)});
  let gi=0;for(const L of by.values()){if(L.length<2)continue;let nv=0,ni=0;L.forEach(o=>{nv+=o.geometry.attributes.position.count;ni+=o.geometry.index.count});
    const id=[key,gi++,nv,ni,L.length].join('|');let g=BAKED.get(id);const old=!!g,A=(T,n)=>old?null:new T(n),P=A(Float32Array,nv*3),N=A(Float32Array,nv*3),C=A(Float32Array,nv*3),I=A(Uint32Array,ni),SI=A(Uint16Array,nv*4),SW=A(Float32Array,nv*4),bones=[];let v=0,i=0;
    L.forEach((o,b)=>{const g=o.geometry;if(!old){const n=g.attributes.position.count,x=g.index.array;P.set(g.attributes.position.array,v*3);N.set(g.attributes.normal.array,v*3);C.set(g.attributes.color.array,v*3);
      for(let j=0;j<x.length;j++)I[i+j]=x[j]+v;for(let j=0;j<n;j++){SI[(v+j)*4]=b;SW[(v+j)*4]=1}v+=n;i+=x.length}g.dispose();
      /* al lloc de la peça hi queda un punt buit amb la mateixa posició: és el seu os */
      const q=new THREE.Object3D(),p=o.parent;q.position.copy(o.position);q.quaternion.copy(o.quaternion);q.scale.copy(o.scale);p.children[p.children.indexOf(o)]=q;q.parent=p;o.parent=null;bones.push(q)});
    if(!old){if(BAKED.size>60)BAKED.clear();BAKED.set(id,g=new THREE.BufferGeometry());g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setAttribute('skinIndex',new THREE.BufferAttribute(SI,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(SW,4));g.setIndex(new THREE.BufferAttribute(I,1))}
    const m=new THREE.SkinnedMesh(g,L[0].material);m.castShadow=L[0].castShadow;m.receiveShadow=L[0].receiveShadow;
    /* esfera generosa (hi caben braços, salts i mascotes): si el personatge no surt a la pantalla, no es dibuixa */m.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,1.5,0),6);m.userData.lodC=1;m.userData.keep=1; /* keep: en acabar un minijoc no es llença */if(ni>900)Lod.add(m,[.03,.07,.16]);root.add(m);m.bind(new THREE.Skeleton(bones,bones.map(()=>new THREE.Matrix4())),new THREE.Matrix4())}}

/* ---------- estudi de fotos: un llenç petit a part, amb la mateixa llum que l'illa ---------- */
function studio(canvas,w,h){const THREE=T(),R=new THREE.WebGLRenderer({canvas:canvas||document.createElement('canvas'),alpha:true,antialias:true,preserveDrawingBuffer:!canvas});R.debug.checkShaderErrors=false;R.setSize(w,h,false);R.toneMapping=THREE.NeutralToneMapping;
  const S=new THREE.Scene();S.add(new THREE.HemisphereLight(0xdfeaff,0xe6c49a,1.9));const a=new THREE.DirectionalLight(0xfff0d6,2.5);a.position.set(3,5,6);S.add(a);const b=new THREE.DirectionalLight(0xbfd8ff,1);b.position.set(-4,3,-4);S.add(b);
  return{R,S,C:new THREE.PerspectiveCamera(18,w/h,.1,60)}}
let ST=null;const SHOTS={};let uid=0;
const keyOf=ch=>[ch.face,ch.look,ch.color,ch.photoIm?(ch.photoIm._k=ch.photoIm._k||++uid):''].join('|');
function shot(ch,pose,mode){mode=mode||'body';const k=keyOf(ch)+'|'+(pose||'')+'|'+mode;if(SHOTS[k])return SHOTS[k];
  if(mode==='round')return SHOTS[k]=link(disc(ch,pose));
  const sm=mode.endsWith('-s');if(sm)mode=mode.slice(0,-2); /* «-s»: mida petita, per a les graelles */
  const THREE=T(),[w,h]=sm?(mode==='head'?[200,200]:[240,464]):mode==='head'?[440,440]:mode==='full'?[960,1160]:[600,1160];if(!ST)ST=studio(null,w,h);const{R,S,C}=ST;R.setSize(w,h,false);C.aspect=w/h;C.updateProjectionMatrix(); /* sense això, les figures sortien allargades */
  const m=make(ch,1);m.spr.material.map=pose||'';m.root.scale.setScalar(1);m.anim(.35,0);S.add(m.root);
  if(mode==='head'){const H=m.head,c=m.chin+H.top*.5;m.lift.scale.setScalar(1);m.root.traverse(o=>{if(o.isMesh)o.visible=false});H.root.traverse(o=>{if(o.isMesh)o.visible=true});const mo=H.mouths;if(mo)for(const q in mo)mo[q].visible=q===(pose==='win'?'happy':pose==='sad'?'sad':'normal');H.tears.visible=pose==='sad';C.position.set(0,c+.12,H.top*.62/Math.tan(.157)+.6);C.lookAt(0,c,0)}
  else{if(mode==='body')m.root.children.slice(1).forEach(o=>o.visible=false);const x=mode==='full'?m.wide:0;m.root.rotation.y=.0;/* peus a 254/290, com la figura de sempre */const H=2.94,y=H*.5-(290-284)/290*H;C.position.set(x,y+.35,H/2/Math.tan(.157));C.lookAt(x,y,0)}
  R.render(S,C);const u=R.domElement.toDataURL('image/png');S.remove(m.root);m.root.traverse(o=>{if(o.isMesh)o.geometry.dispose()});return SHOTS[k]=link(u)}
/* una adreça curta en lloc de la imatge sencera escrita en text (400.000 lletres cada cara): posar-la a la pantalla és molt més ràpid */
function link(u){try{const b=atob(u.slice(u.indexOf(',')+1)),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return URL.createObjectURL(new Blob([a],{type:'image/png'}))}catch(e){return u}}
/* foto de perfil rodona de veritat: el color omple tot el disc i el cap es retalla amb el cercle, sense franges */
function disc(ch,pose){const src=shot(ch,pose,'head'),c=document.createElement('canvas');c.width=c.height=440;const g=c.getContext('2d');g.scale(2,2);const q=g.createRadialGradient(95,80,10,110,110,125),col=new (T().Color)(ch.color||'#3a86ff');
  q.addColorStop(0,'#'+col.clone().lerp(new (T().Color)(0xffffff),.5).getHexString());q.addColorStop(1,'#'+col.getHexString());g.beginPath();g.arc(110,110,110,0,7);g.fillStyle=q;g.fill();g.clip();g.drawImage(ST.R.domElement,-2,4,224,224);return c.toDataURL('image/png')}
window.Mii3D={make,shot,studio,key:keyOf};
})();
