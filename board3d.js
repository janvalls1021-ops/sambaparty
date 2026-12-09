/* SambaParty · tauler 3D (three.js)
   Illa-muntanya amb 5 zones, camí en espiral fins al volcà, personatges com a figures que salten. */
(function(){
'use strict';
const T=()=>window.THREE;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;

/* ---------- Relleu ---------- */
function noise(x,z){return Math.sin(x*.081+1.3)*Math.cos(z*.067-.4)*1.6+Math.sin((x+z)*.043)*1.2+Math.cos((x-z)*.11)*.6}
function H(x,z){
  const r=Math.hypot(x,z);
  if(r>175)return -10-(r-175)*.05;
  if(r>150)return -10+(175-r)/25*8;          /* fons de mar fins a la vora */
  if(r>136)return -2+(150-r)/14*4.5;          /* platja */
  const t=1-r/136;
  let h=2.5+96*Math.pow(t,1.45);
  if(r>8&&r<132)h+=noise(x,z)*Math.min(1,(132-r)/20)*Math.min(1,(r-8)/10);
  return h;
}

/* ---------- Camí ---------- */
let PATH=null;
function buildPath(n){
  const dense=[];
  for(let i=0;i<=3000;i++){
    const t=i/3000,a=-Math.PI/2+t*Math.PI*2*2.45,r=124-108*t;
    dense.push([Math.cos(a)*r,Math.sin(a)*r]);
  }
  const L=[0];for(let i=1;i<dense.length;i++)L.push(L[i-1]+Math.hypot(dense[i][0]-dense[i-1][0],dense[i][1]-dense[i-1][1]));
  const out=[];let j=0;
  for(let k=0;k<n-1;k++){const tg=L[L.length-1]*k/(n-2);while(j<L.length-1&&L[j]<tg)j++;const [x,z]=dense[j];out.push({x,z,y:H(x,z)+1.2})}
  out.push({x:0,z:0,y:H(0,0)+1.6});
  return out;
}

/* ---------- Textures ---------- */
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new (T().CanvasTexture)(c);t.colorSpace=T().SRGBColorSpace;t.anisotropy=4;return t}
function tileTex(type,label,fill){
  return canvasTex(256,256,(g,w,h)=>{
    g.fillStyle=fill;g.fillRect(0,0,w,h);
    g.beginPath();g.arc(128,128,112,0,Math.PI*2);g.lineWidth=10;g.strokeStyle='rgba(255,255,255,.55)';g.stroke();
    g.textAlign='center';g.textBaseline='middle';
    if(label){g.font='bold 108px "Lilita One", Arial Black, sans-serif';g.lineWidth=16;g.strokeStyle='#1f2d3d';g.strokeText(label,128,136);g.fillStyle='#fff';g.fillText(label,128,136)}
  });
}
function blobTex(){return canvasTex(128,128,(g)=>{const r=g.createRadialGradient(64,64,4,64,64,62);r.addColorStop(0,'rgba(0,0,0,.45)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,128,128)})}
function stripeTex(){const t=canvasTex(64,256,(g,w,h)=>{g.fillStyle='#3fc9e0';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=32){g.fillStyle='rgba(255,255,255,.75)';g.fillRect(6+(y%64?20:0),y,22,14)}});t.wrapS=t.wrapT=T().RepeatWrapping;return t}
async function toDataURL(src){
  const b=await fetch(src).then(r=>r.blob());
  return await new Promise(res=>{const f=new FileReader();f.onload=()=>res(f.result);f.readAsDataURL(b)});
}
async function figureTex(c){
  let svg=charSVG(c,{img:c.img?await toDataURL(c.img):undefined});
  svg=svg.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="368" height="1160" ');
  const img=new Image();
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  await img.decode();
  return canvasTex(368,1160,g=>g.drawImage(img,0,0,368,1160));
}

/* ---------- Escena ---------- */
let R,S,C,clock,root,players=[],tiles=[],waterTex,ocean,smokes=[],clouds=[],active=null;
const cam={pos:null,look:null,tpos:null,tlook:null,orbit:0,mode:'over'};
const ZCOL=[0xf2d38a,0x3f9f50,0x6cbf5a,0x8a949a,0x5a3b2e];

function terrain(bounds){
  const THREE=T();
  const g=new THREE.PlaneGeometry(380,380,190,190);g.rotateX(-Math.PI/2);
  const pos=g.attributes.position,col=[];
  const c=new THREE.Color();
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i),y=H(x,z);pos.setY(i,y);
    let k=y<bounds[0]?0:y<bounds[1]?1:y<bounds[2]?2:y<bounds[3]?3:4;
    if(y<-1)c.set(0xe0c07a);else c.set(ZCOL[k]);
    const j=(Math.sin(x*12.9898+z*78.233)*43758.5453)%1*0.06;c.offsetHSL(0,0,j);
    col.push(c.r,c.g,c.b);
  }
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  g.computeVertexNormals();
  const m=new THREE.Mesh(g.toNonIndexed(),new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.95}));
  m.geometry.computeVertexNormals();
  m.receiveShadow=true;return m;
}
function nearPath(x,z,d){return PATH.some(p=>Math.hypot(p.x-x,p.z-z)<d)}
function palm(x,z,s){
  const THREE=T(),g=new THREE.Group(),y=H(x,z);
  const trunkM=new THREE.MeshStandardMaterial({color:0x8a5a2b,flatShading:true});
  let px=0,py=0;const lean=(Math.random()-.5)*.5;
  for(let i=0;i<5;i++){const seg=new THREE.Mesh(new THREE.CylinderGeometry(.55-.06*i,.65-.06*i,2.4,6),trunkM);seg.position.set(px,py+1.2,0);seg.rotation.z=lean*i*.25;seg.castShadow=true;g.add(seg);px+=Math.sin(lean*i*.25)*-2.4*.5;py+=2.3}
  const leafM=new THREE.MeshStandardMaterial({color:0x2e9e4f,flatShading:true,side:THREE.DoubleSide});
  for(let i=0;i<7;i++){const lf=new THREE.Mesh(new THREE.ConeGeometry(1.1,6,4,1),leafM);lf.position.set(px,py+.6,0);lf.rotation.z=Math.PI/2.3;lf.rotation.y=i/7*Math.PI*2;lf.geometry.translate(0,3,0);lf.castShadow=true;g.add(lf)}
  const coco=new THREE.MeshStandardMaterial({color:0x6b4226});for(let i=0;i<3;i++){const b=new THREE.Mesh(new THREE.SphereGeometry(.45,6,5),coco);b.position.set(px+Math.cos(i*2)*.6,py+.1,Math.sin(i*2)*.6);g.add(b)}
  g.position.set(x,y,z);g.scale.setScalar(s);g.rotation.y=Math.random()*6;g.userData.sway=Math.random()*6;return g;
}
function tree(x,z,s){
  const THREE=T(),g=new THREE.Group(),y=H(x,z);
  const t=new THREE.Mesh(new THREE.CylinderGeometry(.5,.8,3,6),new THREE.MeshStandardMaterial({color:0x6b4226,flatShading:true}));t.position.y=1.5;t.castShadow=true;g.add(t);
  const greens=[0x1f7a3c,0x25904a,0x3cb35c];
  for(let i=0;i<3;i++){const b=new THREE.Mesh(new THREE.IcosahedronGeometry(2.6-i*.5,0),new THREE.MeshStandardMaterial({color:greens[i],flatShading:true}));b.position.set((i-1)*.9,4+i*1.4,(i%2)*.8);b.castShadow=true;g.add(b)}
  g.position.set(x,y,z);g.scale.setScalar(s);return g;
}
function rock(x,z,s){const THREE=T(),m=new THREE.Mesh(new THREE.DodecahedronGeometry(2.2,0),new THREE.MeshStandardMaterial({color:0x7d8a93,flatShading:true}));m.position.set(x,H(x,z)+.8,z);m.scale.set(s,s*.7,s);m.rotation.set(Math.random(),Math.random(),Math.random());m.castShadow=true;m.receiveShadow=true;return m}

function river(){
  const THREE=T(),ang=Math.PI*0.18,w=5,steps=60,pos=[],uv=[],idx=[];
  for(let i=0;i<=steps;i++){
    const r=48+i*(118/steps),x=Math.cos(ang)*r,z=Math.sin(ang)*r,nx=-Math.sin(ang),nz=Math.cos(ang);
    for(const s of [-1,1]){const px=x+nx*w*s,pz=z+nz*w*s;pos.push(px,Math.max(H(px,pz),H(x,z))+.35,pz);uv.push(s<0?0:1,i/6)}
    if(i<steps){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  waterTex=stripeTex();
  const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:waterTex,roughness:.3,transparent:true,opacity:.92,side:THREE.DoubleSide}));
  return m;
}
function volcanoTop(){
  const THREE=T(),g=new THREE.Group(),y=H(0,0);
  const plat=new THREE.Mesh(new THREE.CylinderGeometry(9,10,2.4,10),new THREE.MeshStandardMaterial({color:0xffd166,flatShading:true}));plat.position.y=y+.6;plat.receiveShadow=true;plat.castShadow=true;g.add(plat);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(11.5,1.2,6,24),new THREE.MeshStandardMaterial({color:0xff6a00,emissive:0xff4500,emissiveIntensity:1.4}));ring.rotation.x=Math.PI/2;ring.position.y=y-.4;g.add(ring);
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(.35,.35,16,6),new THREE.MeshStandardMaterial({color:0x1f2d3d}));pole.position.set(-4,y+9,-4);g.add(pole);
  const flag=new THREE.Mesh(new THREE.PlaneGeometry(8,5,6,1),new THREE.MeshStandardMaterial({color:0xff5a5f,side:THREE.DoubleSide}));flag.position.set(0,y+14.5,-4);flag.userData.flag=true;g.add(flag);
  const light=new THREE.PointLight(0xff7a1a,80,60);light.position.set(0,y+4,0);g.add(light);
  /* rius de lava */
  for(const a of [0.9,2.6,4.4]){
    const pts=[];for(let r=11;r<46;r+=3){const x=Math.cos(a+r*.012)*r,z=Math.sin(a+r*.012)*r;pts.push(new THREE.Vector3(x,H(x,z)+.4,z))}
    const tb=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),30,.9,5),new THREE.MeshStandardMaterial({color:0xff7a1a,emissive:0xff4500,emissiveIntensity:1}));g.add(tb);
  }
  return g;
}
function cloud(x,y,z,s){const THREE=T(),g=new THREE.Group(),m=new THREE.MeshStandardMaterial({color:0xffffff,flatShading:true,transparent:true,opacity:.95});for(let i=0;i<5;i++){const b=new THREE.Mesh(new THREE.IcosahedronGeometry(5+Math.random()*4,0),m);b.position.set(i*6-12,Math.random()*3,Math.random()*4);g.add(b)}g.position.set(x,y,z);g.scale.setScalar(s);return g}

function tileMesh(p,i,type,info){
  const THREE=T(),r=i===0?7:5.2;
  const side=new THREE.MeshStandardMaterial({color:info.side,flatShading:true});
  const top=new THREE.MeshStandardMaterial({map:tileTex(type,info.label!==undefined?info.label:String(i),info.fill)});
  const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r*1.08,1.8,28),[side,top,side]);
  m.position.set(p.x,p.y-.4,p.z);m.castShadow=true;m.receiveShadow=true;
  m.rotation.y=Math.atan2(p.z,-p.x);
  return m;
}

/* ---------- API ---------- */
window.Board3D={
  ready:false,
  async init(container,list,layout,typeInfo,zoneStarts){
    const THREE=T();
    PATH=buildPath(layout.length);
    R=new THREE.WebGLRenderer({antialias:true});
    R.setPixelRatio(Math.min(2,devicePixelRatio));R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
    R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.05;
    container.prepend(R.domElement);R.domElement.style.cssText='position:absolute;inset:0;width:100%;height:100%';
    S=new THREE.Scene();S.background=new THREE.Color(0x8fdcf5);S.fog=new THREE.Fog(0x8fdcf5,320,700);
    C=new THREE.PerspectiveCamera(42,1,1,2000);
    S.add(new THREE.HemisphereLight(0xdff6ff,0x5a7a3a,1.2));
    const sun=new THREE.DirectionalLight(0xfff1d6,2.4);sun.position.set(120,220,90);sun.castShadow=true;
    sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-170,right:170,top:170,bottom:-170,near:10,far:500});sun.shadow.bias=-.0006;S.add(sun);
    root=new THREE.Group();S.add(root);
    const bounds=zoneStarts.slice(1).map(i=>PATH[i].y-1.5);
    root.add(terrain(bounds));
    /* mar */
    const og=new THREE.PlaneGeometry(1600,1600,80,80);og.rotateX(-Math.PI/2);
    ocean=new THREE.Mesh(og,new THREE.MeshStandardMaterial({color:0x19b5c9,transparent:true,opacity:.86,roughness:.15,metalness:.1,flatShading:true}));
    ocean.position.y=-.4;ocean.receiveShadow=true;root.add(ocean);
    const foam=new THREE.Mesh(new THREE.RingGeometry(147,153,64),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.55}));foam.rotation.x=-Math.PI/2;foam.position.y=0;foam.userData.foam=true;root.add(foam);
    /* camí: pedres sota les caselles */
    for(let i=0;i<PATH.length-2;i++){
      const a=PATH[i],b=PATH[i+1];
      for(let k=1;k<4;k++){const t=k/4,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;const st=new THREE.Mesh(new THREE.CylinderGeometry(1.6,1.8,.6,7),new THREE.MeshStandardMaterial({color:0xf3dca6,flatShading:true}));st.position.set(x,H(x,z)+.4,z);st.receiveShadow=true;root.add(st)}
    }
    /* caselles */
    layout.split('').forEach((ty,i)=>{if(ty==='F')return;const m=tileMesh(PATH[i],i,ty,typeInfo[ty]);tiles.push(m);root.add(m)});
    root.add(volcanoTop());
    root.add(river());
    /* decorat per zones */
    let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
    for(let k=0;k<26;k++){const a=rnd()*Math.PI*2,r=138+rnd()*9,x=Math.cos(a)*r,z=Math.sin(a)*r;if(!nearPath(x,z,10))root.add(palm(x,z,.9+rnd()*.5))}
    for(let k=0;k<70;k++){const a=rnd()*Math.PI*2,r=82+rnd()*48,x=Math.cos(a)*r,z=Math.sin(a)*r;if(!nearPath(x,z,9)&&Math.abs(Math.atan2(z,x)-Math.PI*.18)>.1)root.add(tree(x,z,.8+rnd()*.6))}
    for(let k=0;k<40;k++){const a=rnd()*Math.PI*2,r=28+rnd()*30,x=Math.cos(a)*r,z=Math.sin(a)*r;if(!nearPath(x,z,8))root.add(rock(x,z,.7+rnd()*.9))}
    for(let k=0;k<7;k++)clouds.push(cloud(Math.cos(k)*260,120+k*8,Math.sin(k*1.7)*220,1+k%3*.3));clouds.forEach(c=>root.add(c));
    /* fum del volcà */
    const sm=new THREE.MeshStandardMaterial({color:0xd9d4cf,transparent:true,opacity:.7,flatShading:true});
    for(let k=0;k<10;k++){const s=new THREE.Mesh(new THREE.IcosahedronGeometry(3,0),sm.clone());s.userData.t=k/10;smokes.push(s);root.add(s)}
    /* personatges */
    const blob=blobTex();
    players=list;
    for(const p of list){
      const c=(window.CHARS||[]).find(c=>c.id===p.char)||{name:p.name,color:p.color,h:172,skin:'#f0b083'};
      const tex=await figureTex(c);
      const spr=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true}));
      spr.center.set(.5,.02);spr.scale.set(17*368/1160,17,1);
      const sh=new THREE.Mesh(new THREE.PlaneGeometry(7,7),new THREE.MeshBasicMaterial({map:blob,transparent:true,depthWrite:false}));sh.rotation.x=-Math.PI/2;
      const g=new THREE.Group();g.add(spr);g.add(sh);sh.position.y=.15;
      const ring=new THREE.Mesh(new THREE.RingGeometry(3.4,4.2,32),new THREE.MeshBasicMaterial({color:0xffd166,transparent:true,opacity:0}));ring.rotation.x=-Math.PI/2;ring.position.y=.3;g.add(ring);
      p.g=g;p.spr=spr;p.ring=ring;root.add(g);
    }
    this.place();
    clock=new THREE.Clock();
    const P0=PATH[0];
    cam.pos=new THREE.Vector3(P0.x*2.4,140,P0.z*2.4);cam.look=new THREE.Vector3(0,30,0);
    cam.tpos=cam.pos.clone();cam.tlook=cam.look.clone();
    const resize=()=>{const w=container.clientWidth,h=container.clientHeight;R.setSize(w,h,false);C.aspect=w/h;C.updateProjectionMatrix()};
    resize();new ResizeObserver(resize).observe(container);
    const loop=()=>{this._frame();requestAnimationFrame(loop)};loop();
    this.ready=true;
  },
  _frame(){
    const THREE=T(),dt=Math.min(.05,clock.getDelta()),t=clock.elapsedTime;
    /* mar */
    const p=ocean.geometry.attributes.position;
    for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setY(i,Math.sin(x*.05+t*1.2)*.6+Math.cos(z*.06+t)*.5)}
    p.needsUpdate=true;
    if(waterTex)waterTex.offset.y-=dt*1.6;
    S.traverse(o=>{if(o.userData.flag){const a=o.geometry.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i);a.setZ(i,Math.sin(x*.9+t*6)*(x+4)*.12)}a.needsUpdate=true}if(o.userData.sway!==undefined)o.rotation.z=Math.sin(t*1.3+o.userData.sway)*.03;if(o.userData.foam)o.material.opacity=.4+Math.sin(t*2)*.15});
    smokes.forEach(s=>{s.userData.t=(s.userData.t+dt*.12)%1;const k=s.userData.t;s.position.set(Math.sin(k*5+s.id)*4+k*10,H(0,0)+6+k*45,Math.cos(k*4+s.id)*4);s.scale.setScalar(.6+k*2.4);s.material.opacity=.7*(1-k)});
    clouds.forEach((c,i)=>{c.position.x+=dt*(2+i*.3);if(c.position.x>320)c.position.x=-320});
    players.forEach(q=>{if(q.ring)q.ring.material.opacity=q===active?.7+Math.sin(t*6)*.3:0});
    /* càmera */
    if(cam.mode==='over'){cam.orbit+=dt*.06;const r=270;cam.tpos.set(Math.cos(cam.orbit)*r,175,Math.sin(cam.orbit)*r);cam.tlook.set(0,32,0)}
    const k=1-Math.pow(.025,dt);
    cam.pos.lerp(cam.tpos,k);cam.look.lerp(cam.tlook,k);
    C.position.copy(cam.pos);C.lookAt(cam.look);
    R.render(S,C);
  },
  tile(i){return PATH[i]},
  slot(p){
    const here=players.filter(q=>q.pos===p.pos),k=here.indexOf(p),n=here.length,P=PATH[p.pos];
    if(n<2)return {x:P.x,y:P.y+.5,z:P.z};
    const a=k/n*Math.PI*2;return {x:P.x+Math.cos(a)*3.4,y:P.y+.5,z:P.z+Math.sin(a)*3.4};
  },
  place(){players.forEach(p=>{const s=this.slot(p);p.g.position.set(s.x,s.y,s.z)})},
  focus(p,zoom){
    const THREE=T(),P=PATH[p.pos],out=new THREE.Vector2(P.x,P.z);
    const d=out.length()<5?new THREE.Vector2(0,1):out.clone().normalize();
    const z=zoom||1;
    cam.mode='follow';
    cam.tpos.set(P.x+d.x*78/z,P.y+46/z,P.z+d.y*78/z);
    cam.tlook.set(P.x,P.y+6,P.z);
  },
  overview(){cam.mode='over'},
  setActive(p){active=p},
  async hop(p,to,h,ms){
    const a=p.g.position.clone();p.pos=to;const b=this.slot(p);
    const d=ms||320,t0=performance.now();
    this.focus(p);
    while(true){
      const k=Math.min(1,(performance.now()-t0)/d),e=ease(k);
      p.g.position.set(a.x+(b.x-a.x)*e,a.y+(b.y-a.y)*e+Math.sin(k*Math.PI)*(h||5),a.z+(b.z-a.z)*e);
      const sq=k<.15?1-k*1.2:k>.85?1-(1-k)*1.2:1.05;p.spr.scale.set(17*368/1160*(2-sq),17*sq,1);
      if(k>=1)break;await new Promise(requestAnimationFrame);
    }
    p.spr.scale.set(17*368/1160,17,1);
    players.forEach(q=>{if(q!==p&&q.pos===p.pos){const s=this.slot(q);q.g.position.set(s.x,s.y,s.z)}});
  },
  async swap(a,b){
    const THREE=T(),A=PATH[a.pos],B=PATH[b.pos];
    cam.mode='follow';const mid=new THREE.Vector3((A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2);
    const out=new THREE.Vector2(mid.x,mid.z).normalize();
    cam.tpos.set(mid.x+out.x*110,mid.y+70,mid.z+out.y*110);cam.tlook.copy(mid);
    await sleep(900);
    const pa=a.pos;await Promise.all([this.hop(a,b.pos,30,1300),this.hop(b,pa,30,1300)]);
    this.place();
  },
  async celebrate(p){
    for(let i=0;i<6;i++){const s=p.g.position.clone();const t0=performance.now();while(true){const k=Math.min(1,(performance.now()-t0)/380);p.g.position.y=s.y+Math.sin(k*Math.PI)*6;if(k>=1)break;await new Promise(requestAnimationFrame)}}
  }
};
})();
