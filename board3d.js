/* SambaParty · tauler 3D (three.js)
   Illa en pisos: cada zona és una plataforma amb penya-segats, barreres entre zones
   i un element especial per zona (surf, liana, barca, vagoneta, guèiser). */
(function(){
'use strict';
const T=()=>window.THREE;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
const frame=()=>new Promise(requestAnimationFrame);
async function anim(ms,fn){const t0=performance.now();while(true){const k=Math.min(1,(performance.now()-t0)/ms);fn(k);if(k>=1)break;await frame()}}

/* ---------- Camí i relleu ---------- */
const SPIRAL=t=>{const a=-Math.PI/2+t*Math.PI*2*2.45,r=170-150*t;return [Math.cos(a)*r,Math.sin(a)*r]};
let PATH=null,RB=[],GATE_IDX=[],ZS=[];
const STEP=12;
function sstep(e0,e1,x){const t=Math.min(1,Math.max(0,(x-e0)/(e1-e0)));return t*t*(3-2*t)}
function noise(x,z){return Math.sin(x*.081+1.3)*Math.cos(z*.067-.4)*1.2+Math.sin((x+z)*.043)*.9+Math.cos((x-z)*.11)*.5}
function bandOf(r){for(let k=0;k<RB.length;k++)if(r>RB[k])return k;return RB.length}
function H(x,z){
  const r=Math.hypot(x,z);
  if(r>236)return -10;
  if(r>205)return -10+(236-r)/31*8;
  let h=r>186?-2+(205-r)/19*4.5:2.5+(186-r)*.015;
  for(const b of RB)h+=STEP*sstep(b+2.4,b-2.4,r);
  if(r<RB[RB.length-1])h+=(RB[RB.length-1]-r)*1.05;
  /* relleu suau dins de cada pis, pla a prop dels penya-segats */
  if(r<184){let near=99;for(const b of RB)near=Math.min(near,Math.abs(r-b));h+=noise(x,z)*Math.min(1,Math.max(0,(near-4)/6))*1.6}
  return h;
}
function buildPath(n,zoneStarts,gateIdx){
  const dense=[];for(let i=0;i<=3000;i++)dense.push(SPIRAL(i/3000));
  const L=[0];for(let i=1;i<dense.length;i++)L.push(L[i-1]+Math.hypot(dense[i][0]-dense[i-1][0],dense[i][1]-dense[i-1][1]));
  const out=[];let j=0;
  for(let k=0;k<n-1;k++){const tg=L[L.length-1]*k/(n-2);while(j<L.length-1&&L[j]<tg)j++;const [x,z]=dense[j];out.push({x,z})}
  out.push({x:0,z:0});
  GATE_IDX=gateIdx||[];ZS=zoneStarts;
  RB=zoneStarts.slice(1).map(g=>(Math.hypot(out[g-1].x,out[g-1].z)+Math.hypot(out[g].x,out[g].z))/2);
  out.forEach((p,i)=>{p.y=H(p.x,p.z)+1.2});
  out[n-1].y=H(0,0)+1.6;
  return out;
}

/* ---------- Textures ---------- */
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new (T().CanvasTexture)(c);t.colorSpace=T().SRGBColorSpace;t.anisotropy=4;return t}
function tileTex(label,fill){
  return canvasTex(256,256,(g,w,h)=>{
    g.fillStyle=fill;g.fillRect(0,0,w,h);
    g.beginPath();g.arc(128,128,112,0,Math.PI*2);g.lineWidth=10;g.strokeStyle='rgba(255,255,255,.55)';g.stroke();
    g.textAlign='center';g.textBaseline='middle';
    if(label){const fs=label.length<=2?108:label.length<=4?70:54;g.font=`bold ${fs}px "Lilita One", Arial Black, sans-serif`;g.lineWidth=fs/7;g.strokeStyle='#1f2d3d';g.strokeText(label,128,136);g.fillStyle='#fff';g.fillText(label,128,136)}
  });
}
function blobTex(){return canvasTex(128,128,(g)=>{const r=g.createRadialGradient(64,64,4,64,64,62);r.addColorStop(0,'rgba(0,0,0,.45)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,128,128)})}
function fallTex(){const t=canvasTex(64,256,(g,w,h)=>{const gr=g.createLinearGradient(0,0,w,0);gr.addColorStop(0,'#7fe0f0');gr.addColorStop(.5,'#e6fbff');gr.addColorStop(1,'#5fd0e6');g.fillStyle=gr;g.fillRect(0,0,w,h);for(let y=0;y<h;y+=24){g.fillStyle='rgba(255,255,255,.8)';g.fillRect(8+(y%48?24:0),y,14,12)}});t.wrapS=t.wrapT=T().RepeatWrapping;return t}
async function toDataURL(src){const b=await fetch(src).then(r=>r.blob());return await new Promise(res=>{const f=new FileReader();f.onload=()=>res(f.result);f.readAsDataURL(b)})}
async function figureTex(c){
  let svg=charSVG(c,{img:c.img?await toDataURL(c.img):undefined});
  svg=svg.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="368" height="1160" ');
  const img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);await img.decode();
  return canvasTex(368,1160,g=>g.drawImage(img,0,0,368,1160));
}

/* ---------- Escena ---------- */
let R,S,C,clock,root,players=[],ocean,sky,fallTexs=[],smokes=[],clouds=[],active=null,gates=[],anims=[];
const parts=[],tileMeshes=[],bridgeParts=[];let LAYOUT_TYPES='';
const cam={shake:0,oa:0,os:.3,od:60,oh:30,oc:null,pos:null,look:null,tpos:null,tlook:null,orbit:0,mode:'over'};
/* pisos: platja, jungla, riu, coves, volcà */
const GROUND=[0xf4d48c,0x2f7d3a,0x86d36b,0x4f5566,0x2e2424];
const CLIFF=[0xc9a46a,0x7a5a3a,0x8d8f86,0x35394a,0x5a1e12];
const M=(c,o)=>new (T().MeshStandardMaterial)(Object.assign({color:c,flatShading:false,roughness:.85},o||{}));

/* soroll suau per variar colors sense fer "quadrets" */
function vnoise(x,z){return(Math.sin(x*.031+z*.017)+Math.sin(x*.011-z*.027+1.7)*.8+Math.sin(x*.067+z*.059+.3)*.45+Math.sin(x*.13-z*.11+2.1)*.25)/2.5}
const GTONE=[[0xf4dca0,0xe6c584],[0x4aa84c,0x2f7f37],[0x9bd873,0x68bd55],[0x737889,0x585d6e],[0x5e3a2c,0x3f2620]];
const CTONE=[[0xd8b278,0xb98f58],[0x9a6a42,0x6e4a2e],[0xa7a89e,0x7f8178],[0x4d5163,0x353847],[0x7a3018,0x4a1c10]];
function terrain(){
  const THREE=T(),g=new THREE.PlaneGeometry(520,520,280,280);g.rotateX(-Math.PI/2);
  const pos=g.attributes.position;
  for(let i=0;i<pos.count;i++)pos.setY(i,H(pos.getX(i),pos.getZ(i)));
  g.computeVertexNormals();
  const n=g.attributes.normal,col=new Float32Array(pos.count*3),c=new THREE.Color(),c2=new THREE.Color(),cc=new THREE.Color();
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i),y=pos.getY(i),r=Math.hypot(x,z),b=Math.min(4,bandOf(r)),ny=n.getY(i);
    const v=vnoise(x,z)*.5+.5;
    c.setHex(GTONE[b][0]).lerp(c2.setHex(GTONE[b][1]),v);
    /* penya-segats amb estrats */
    let steep=sstep(.9,.62,ny);
    if(b===4&&r<RB[RB.length-1]-3){steep*=.15;c.lerp(c2.setHex(0x2e1f1c),sstep(10,60,y-H(RB[RB.length-1]-4,0))*.6)}
    if(steep>0){const cb=Math.min(4,bandOf(r-2.5)),st=.5+.5*Math.sin(y*1.15+vnoise(x*3,z*3)*2);cc.setHex(CTONE[cb][0]).lerp(c2.setHex(CTONE[cb][1]),st);c.lerp(cc,steep)}
    /* platja i sorra mullada */
    if(y<1.2&&r>180){const k=sstep(1.2,-.2,y);c.lerp(c2.setHex(0xe9cf94),k*.8);if(y<.2)c.lerp(c2.setHex(0xcfae74),sstep(.2,-1,y))}
    if(y<-1.5)c.lerp(c2.setHex(0x8fd3c9),sstep(-1.5,-6,y)*.7);
    /* esquerdes de lava al volcà */
    if(b===4&&steep<.5){const lv=Math.abs(Math.sin(Math.atan2(z,x)*7+r*.09+vnoise(x*2,z*2)*1.5));if(lv>.965)c.lerp(c2.setHex(0xff6a1a),sstep(.965,.995,lv))}
    /* clarianes i flors al prat del riu */
    if(b===2&&steep<.3&&vnoise(x*4,z*4)>.82)c.lerp(c2.setHex(0xf5f0a0),.35);
    col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b;
  }
  g.setAttribute('color',new THREE.BufferAttribute(col,3));
  const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92,metalness:0}));
  m.receiveShadow=true;return m;
}
/* gespa i flors amb instàncies (barat i dona molta vida) */
function grass(){
  const THREE=T(),geo=new THREE.ConeGeometry(.32,1.8,3,1);geo.translate(0,.9,0);
  const N=3200,im=new THREE.InstancedMesh(geo,new THREE.MeshStandardMaterial({roughness:.9}),N);const d=new THREE.Object3D(),c=new THREE.Color();
  let k=0,s=91;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647};
  for(let t=0;t<N*6&&k<N;t++){const a=rnd()*Math.PI*2,r=20+rnd()*175,x=Math.cos(a)*r,z=Math.sin(a)*r,b=bandOf(r);
    if(!(b===1||b===2||(b===0&&r<192&&rnd()<.25)))continue;if(nearCliff(r,4)||nearPath(x,z,5.5))continue;
    d.position.set(x,H(x,z)-.1,z);d.rotation.set((rnd()-.5)*.4,rnd()*6,(rnd()-.5)*.4);const sc=.6+rnd()*.9;d.scale.set(sc,sc*(.7+rnd()*.8),sc);d.updateMatrix();im.setMatrixAt(k,d.matrix);
    c.setHex(b===1?0x2f8f3f:b===2?0x6cc452:0x9ab35a).offsetHSL((rnd()-.5)*.04,0,(rnd()-.5)*.12);im.setColorAt(k,c);k++}
  im.count=k;im.receiveShadow=true;
  const fgeo=new THREE.SphereGeometry(.38,6,4),F=500,fm=new THREE.InstancedMesh(fgeo,new THREE.MeshStandardMaterial({roughness:.6}),F),fc=[0xff5a5f,0xffd166,0xffffff,0xff8fab,0xb48cff];let j=0;
  for(let t=0;t<F*8&&j<F;t++){const a=rnd()*Math.PI*2,r=20+rnd()*170,x=Math.cos(a)*r,z=Math.sin(a)*r,b=bandOf(r);if(b!==2&&b!==1)continue;if(nearCliff(r,4)||nearPath(x,z,5))continue;
    d.position.set(x,H(x,z)+.5,z);d.rotation.set(0,0,0);d.scale.setScalar(.7+rnd()*.6);d.updateMatrix();fm.setMatrixAt(j,d.matrix);fm.setColorAt(j,c.setHex(fc[Math.floor(rnd()*fc.length)]));j++}
  fm.count=j;const g=new THREE.Group();g.add(im);g.add(fm);return g;
}
/* cel amb degradat i halo de sol */
function skyDome(){
  const THREE=T(),mat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{sun:{value:new THREE.Vector3(120,220,90).normalize()}},
    vertexShader:'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform vec3 sun;varying vec3 vP;void main(){float h=max(vP.y,0.);vec3 top=vec3(.18,.52,.86),hor=vec3(.78,.92,.97),low=vec3(.62,.84,.92);vec3 c=mix(hor,top,pow(h,.55));c=mix(low,c,smoothstep(-.12,.02,vP.y));float s=max(dot(vP,sun),0.);c+=vec3(1.,.9,.7)*(pow(s,48.)*.9+pow(s,6.)*.18);gl_FragColor=vec4(c,1.);}'});
  const m=new THREE.Mesh(new THREE.SphereGeometry(1500,32,16),mat);m.renderOrder=-1;return m;
}
function nearPath(x,z,d){return PATH.some(p=>Math.hypot(p.x-x,p.z-z)<d)}
function nearCliff(r,d){return RB.some(b=>Math.abs(r-b)<d)}
function scatter(rIn,rOut,count,minPath,fn,seed){
  let s=seed||7;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647};
  let n=0,tries=0;
  while(n<count&&tries<count*20){tries++;const a=rnd()*Math.PI*2,r=rIn+rnd()*(rOut-rIn),x=Math.cos(a)*r,z=Math.sin(a)*r;
    if(nearPath(x,z,minPath)||nearCliff(r,4))continue;root.add(fn(x,z,rnd));n++}
}
/* --- decorats --- */
function palm(x,z,rnd){
  const THREE=T(),g=new THREE.Group(),s=.9+rnd()*.5;
  let px=0,py=0;const lean=(rnd()-.5)*.6;
  for(let i=0;i<5;i++){const seg=new THREE.Mesh(new THREE.CylinderGeometry(.55-.06*i,.65-.06*i,2.4,6),M(0x8a5a2b));seg.position.set(px,py+1.2,0);seg.rotation.z=lean*i*.25;seg.castShadow=true;g.add(seg);px-=Math.sin(lean*i*.25)*1.2;py+=2.3}
  for(let i=0;i<7;i++){const lf=new THREE.Mesh(new THREE.ConeGeometry(1.1,6,4,1),M(0x2e9e4f,{side:THREE.DoubleSide}));lf.geometry.translate(0,3,0);lf.position.set(px,py+.6,0);lf.rotation.z=Math.PI/2.3;lf.rotation.y=i/7*Math.PI*2;lf.castShadow=true;g.add(lf)}
  for(let i=0;i<3;i++){const b=new THREE.Mesh(new THREE.SphereGeometry(.45,6,5),M(0x6b4226));b.position.set(px+Math.cos(i*2)*.6,py+.1,Math.sin(i*2)*.6);g.add(b)}
  g.position.set(x,H(x,z),z);g.scale.setScalar(s);g.rotation.y=rnd()*6;g.userData.sway=rnd()*6;return g;
}
function umbrella(x,z,rnd){const THREE=T(),g=new THREE.Group(),cols=[0xff5a5f,0xffb400,0x2ec4b6,0x7b61ff];
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(.15,.15,6,5),M(0xffffff));pole.position.y=3;g.add(pole);
  const top=new THREE.Mesh(new THREE.ConeGeometry(4,1.6,8),M(cols[Math.floor(rnd()*4)]));top.position.y=6.2;top.castShadow=true;g.add(top);
  const towel=new THREE.Mesh(new THREE.BoxGeometry(2.2,.1,4.2),M(cols[Math.floor(rnd()*4)]));towel.position.set(2.4,.1,0);g.add(towel);
  g.position.set(x,H(x,z),z);g.rotation.y=rnd()*6;return g}
function jungleTree(x,z,rnd){
  const THREE=T(),g=new THREE.Group(),s=1+rnd()*.9;
  const tr=new THREE.Mesh(new THREE.CylinderGeometry(.6,1,6,6),M(0x5a3a22));tr.position.y=3;tr.castShadow=true;g.add(tr);
  const greens=[0x14532d,0x1f7a3c,0x2a9a4a,0x3cb35c];
  for(let i=0;i<4;i++){const b=new THREE.Mesh(new THREE.IcosahedronGeometry(3.2-i*.4,1),M(greens[i],{roughness:.8}));b.position.set(Math.cos(i*2.1)*1.6,6.5+i*1.2,Math.sin(i*2.1)*1.6);b.castShadow=true;g.add(b)}
  if(rnd()<.4){const v=new THREE.Mesh(new THREE.CylinderGeometry(.08,.08,5,3),M(0x2f6b2a));v.position.set(1.8,4,0);g.add(v)}
  g.position.set(x,H(x,z),z);g.scale.setScalar(s);g.rotation.y=rnd()*6;return g;
}
function bush(x,z,rnd){const THREE=T(),g=new THREE.Group();const b=new THREE.Mesh(new THREE.IcosahedronGeometry(1.6,1),M(0x2f8f3f));b.position.y=1;b.castShadow=true;g.add(b);
  const fl=[0xff5a5f,0xffd166,0xff8fab][Math.floor(rnd()*3)];for(let i=0;i<4;i++){const f=new THREE.Mesh(new THREE.SphereGeometry(.35,5,4),M(fl));f.position.set(Math.cos(i*1.6)*1.3,1.6,Math.sin(i*1.6)*1.3);g.add(f)}
  g.position.set(x,H(x,z),z);return g}
function reed(x,z,rnd){const THREE=T(),g=new THREE.Group();for(let i=0;i<5;i++){const r=new THREE.Mesh(new THREE.CylinderGeometry(.08,.1,3+rnd()*2,3),M(0x6b8e23));r.position.set((rnd()-.5)*1.6,1.6,(rnd()-.5)*1.6);r.rotation.z=(rnd()-.5)*.3;g.add(r)}g.position.set(x,H(x,z),z);return g}
function spire(x,z,rnd){const THREE=T(),s=.8+rnd()*1.2,m=new THREE.Mesh(new THREE.ConeGeometry(2.4,9,5),M(0x3d4254));m.geometry.translate(0,4.5,0);m.position.set(x,H(x,z)-.5,z);m.scale.set(s,s*(1+rnd()),s);m.rotation.y=rnd()*6;m.castShadow=true;return m}
function crystal(x,z,rnd){const THREE=T(),g=new THREE.Group(),c=rnd()<.5?0x9b7bff:0x3fe0ff;
  for(let i=0;i<3;i++){const m=new THREE.Mesh(new THREE.OctahedronGeometry(1.1,0),new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.9,flatShading:true,roughness:.2}));m.scale.set(.7,2+rnd()*1.5,.7);m.position.set((i-1)*.9,1.8,(i%2)*.6);m.rotation.z=(i-1)*.35;g.add(m)}
  g.position.set(x,H(x,z),z);g.userData.glow=rnd()*6;return g}
function obsidian(x,z,rnd){const THREE=T(),m=new THREE.Mesh(new THREE.DodecahedronGeometry(2,0),M(0x1a1416,{roughness:.3}));m.position.set(x,H(x,z)+.6,z);m.scale.set(1+rnd(),.8+rnd()*.8,1+rnd());m.rotation.set(rnd(),rnd(),rnd());m.castShadow=true;return m}
function lavaPool(x,z,rnd){const THREE=T(),m=new THREE.Mesh(new THREE.CylinderGeometry(2.5+rnd()*2.5,2.8+rnd()*2.5,.4,12),new THREE.MeshStandardMaterial({color:0xff6a00,emissive:0xff4500,emissiveIntensity:1.3}));m.position.set(x,H(x,z)+.15,z);m.userData.glow=rnd()*6;return m}
function lake(x,z,rnd){const THREE=T(),m=new THREE.Mesh(new THREE.CylinderGeometry(5+rnd()*4,5+rnd()*4,.3,16),new THREE.MeshStandardMaterial({color:0x2fbfd6,roughness:.1,metalness:.1,transparent:true,opacity:.9}));m.position.set(x,H(x,z)+.25,z);m.receiveShadow=true;
  const g=new THREE.Group();g.add(m);for(let i=0;i<3;i++){const l=new THREE.Mesh(new THREE.CylinderGeometry(.9,.9,.1,8),M(0x3cb35c));l.position.set(x+Math.cos(i*2)*3,H(x,z)+.45,z+Math.sin(i*2)*3);g.add(l)}return g}
function waterfall(angle){
  const THREE=T(),b=RB[1],r0=b-3,r1=b+3,x=Math.cos(angle),z=Math.sin(angle);
  const top=H(x*r0,z*r0)+.3,bot=H(x*r1,z*r1)+.3;
  const tex=fallTex();fallTexs.push(tex);
  const g=new THREE.PlaneGeometry(9,Math.hypot(top-bot,6),1,8);
  const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:tex,transparent:true,opacity:.95,side:THREE.DoubleSide,roughness:.2}));
  m.position.set(x*b,(top+bot)/2,z*b);m.lookAt(x*b*2,(top+bot)/2,z*b*2);m.rotateX(-Math.atan2(6,top-bot)+Math.PI/2);
  const pool=new THREE.Mesh(new THREE.CylinderGeometry(6,6,.3,16),new THREE.MeshStandardMaterial({color:0x3fc9e0,roughness:.1}));pool.position.set(x*(r1+3),bot,z*(r1+3));
  const gg=new THREE.Group();gg.add(m);gg.add(pool);return gg;
}
function cloud(x,y,z,s){const THREE=T(),g=new THREE.Group(),m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,transparent:true,opacity:.92,emissive:0xffffff,emissiveIntensity:.25});for(let i=0;i<6;i++){const b=new THREE.Mesh(new THREE.IcosahedronGeometry(5+Math.random()*4,2),m);b.scale.y=.7;b.position.set(i*6-12,Math.random()*3,Math.random()*4);g.add(b)}g.position.set(x,y,z);g.scale.setScalar(s);return g}
function boat(){const THREE=T(),g=new THREE.Group();const hull=new THREE.Mesh(new THREE.BoxGeometry(12,3,5),M(0xa0612c));hull.position.y=1;g.add(hull);const mast=new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,12,5),M(0xffffff));mast.position.y=8;g.add(mast);const sail=new THREE.Mesh(new THREE.PlaneGeometry(6,8),M(0xffffff,{side:THREE.DoubleSide}));sail.position.set(2.5,8,0);sail.rotation.y=Math.PI/2;g.add(sail);g.position.set(255,0,40);g.userData.boat=true;return g}

/* --- caselles, barreres i elements especials --- */
function tileMesh(p,i,info){
  const THREE=T(),r=i===0?7:5.2;
  const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r*1.08,1.8,28),[M(info.side),new THREE.MeshStandardMaterial({map:tileTex(info.label!==undefined?info.label:String(i),info.fill)}),M(info.side)]);
  m.position.set(p.x,p.y-.4,p.z);m.castShadow=true;m.receiveShadow=true;m.rotation.y=Math.atan2(p.z,-p.x);return m;
}
const GATE_STYLE=[
  {post:0x8a5a2b,door:0xa0612c,ball:0x8d8f86,name:'fusta'},
  {post:0x4f8f2f,door:0x7cbf3a,ball:0x6b4226,name:'bambú'},
  {post:0x8d8f86,door:0x6b7a85,ball:0x4f5566,name:'pedra'},
  {post:0x1a1416,door:0x5a1e12,ball:0xff5a1f,name:'lava'}
];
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
function limoMesh(){const THREE=T(),g=new THREE.Group(),bk=M(0x14141a,{roughness:.25,metalness:.5}),gl=new THREE.MeshStandardMaterial({color:0x9fd8ff,roughness:.1,metalness:.3});
  const body=new THREE.Mesh(new THREE.BoxGeometry(16,2.2,4.4),bk);body.position.y=2;body.castShadow=true;g.add(body);
  const cab=new THREE.Mesh(new THREE.BoxGeometry(11,1.8,4),gl);cab.position.set(-.5,3.9,0);g.add(cab);
  const roof=new THREE.Mesh(new THREE.BoxGeometry(11.2,.3,4.2),bk);roof.position.set(-.5,4.9,0);g.add(roof);
  for(const x of[-5.5,5.5])for(const z of[-2.2,2.2]){const w=new THREE.Mesh(new THREE.CylinderGeometry(1,1,.6,12),M(0x222222));w.rotation.x=Math.PI/2;w.position.set(x,1,z);g.add(w)}
  const gold=M(0xffd166,{metalness:.8,roughness:.2});const st=new THREE.Mesh(new THREE.BoxGeometry(16.1,.25,4.5),gold);st.position.y=2.6;g.add(st);
  for(const z of[-1.4,1.4]){const l=new THREE.Mesh(new THREE.BoxGeometry(.2,.6,.9),new THREE.MeshBasicMaterial({color:0xfff3b0}));l.position.set(8.05,2.2,z);g.add(l)}
  return g}
function gorillaMesh(){const THREE=T(),g=new THREE.Group(),f=M(0x3b3b44),sk=M(0x7a6a6a);
  const body=new THREE.Mesh(new THREE.SphereGeometry(4,10,8),f);body.scale.set(1,1.15,.9);body.position.y=6.5;body.castShadow=true;g.add(body);
  const chest=new THREE.Mesh(new THREE.SphereGeometry(2.6,10,8),sk);chest.scale.set(1,1.1,.5);chest.position.set(0,6.5,2.9);g.add(chest);
  const head=new THREE.Mesh(new THREE.SphereGeometry(2.4,10,8),f);head.position.set(0,11.6,.6);g.add(head);
  const face=new THREE.Mesh(new THREE.SphereGeometry(1.6,10,8),sk);face.scale.set(1.1,.9,.6);face.position.set(0,11.2,2.3);g.add(face);
  for(const x of[-.7,.7]){const e=new THREE.Mesh(new THREE.SphereGeometry(.35,6,5),new THREE.MeshBasicMaterial({color:0xffffff}));e.position.set(x,12.2,2.5);g.add(e);const pu=new THREE.Mesh(new THREE.SphereGeometry(.18,6,5),new THREE.MeshBasicMaterial({color:0x111111}));pu.position.set(x,12.2,2.8);g.add(pu)}
  const brow=new THREE.Mesh(new THREE.BoxGeometry(3.2,.5,.6),f);brow.position.set(0,12.8,2.4);brow.rotation.x=.3;g.add(brow);
  const arms=[];for(const x of[-1,1]){const a=new THREE.Mesh(new THREE.CapsuleGeometry(1.1,6,4,8),f);a.geometry.translate(0,-3.5,0);a.position.set(x*4.6,9.5,0);a.rotation.z=x*.35;g.add(a);arms.push(a)}
  const legs=[];for(const x of[-1,1]){const l=new THREE.Mesh(new THREE.CapsuleGeometry(1.2,3,4,8),f);l.geometry.translate(0,-2.5,0);l.position.set(x*2,4,0);g.add(l);legs.push(l)}
  return{g,arms,legs,head}}
function ufoMesh(){const THREE=T(),g=new THREE.Group();
  const disc=new THREE.Mesh(new THREE.CylinderGeometry(9,4,2.4,24),M(0xb0bec5,{metalness:.7,roughness:.25}));g.add(disc);
  const rim=new THREE.Mesh(new THREE.TorusGeometry(8.6,.5,6,28),M(0x7b61ff,{metalness:.5,roughness:.3}));rim.rotation.x=Math.PI/2;g.add(rim);
  const dome=new THREE.Mesh(new THREE.SphereGeometry(4,16,10,0,Math.PI*2,0,Math.PI/2),new THREE.MeshStandardMaterial({color:0x9fffe0,transparent:true,opacity:.6,roughness:.1}));dome.position.y=1;g.add(dome);
  const lights=[];for(let i=0;i<10;i++){const a=i/10*Math.PI*2,l=new THREE.Mesh(new THREE.SphereGeometry(.5,6,5),new THREE.MeshBasicMaterial({color:i%2?0xffd166:0x2ec4b6}));l.position.set(Math.cos(a)*7.6,-.3,Math.sin(a)*7.6);g.add(l);lights.push(l)}
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(3,7,1,20,1,true),new THREE.MeshBasicMaterial({color:0x9fffe0,transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false}));beam.geometry.translate(0,-.5,0);g.add(beam);
  return{g,beam,lights}}
function trampMesh(){const THREE=T(),g=new THREE.Group();
  const mat=new THREE.Mesh(new THREE.CylinderGeometry(5,5,.4,20),M(0x1f2d3d));mat.position.y=2.4;g.add(mat);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(5.2,.5,6,24),M(0x2ec4b6));ring.rotation.x=Math.PI/2;ring.position.y=2.5;g.add(ring);
  for(let i=0;i<6;i++){const a=i/6*Math.PI*2,l=new THREE.Mesh(new THREE.CylinderGeometry(.25,.25,2.5,5),M(0x8a99a8));l.position.set(Math.cos(a)*5,1.2,Math.sin(a)*5);g.add(l)}
  return{g,mat}}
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
  const THREE=T(),P=PATH[i],out=new THREE.Vector2(P.x,P.z).normalize(),sx=P.x+out.x*9,sz=P.z+out.y*9,g=new THREE.Group();
  if(type==='L'){ /* arbre gegant amb liana */
    const tr=new THREE.Mesh(new THREE.CylinderGeometry(1.2,1.8,22,7),M(0x5a3a22));tr.position.y=11;tr.castShadow=true;g.add(tr);
    const br=new THREE.Mesh(new THREE.CylinderGeometry(.6,.8,14,6),M(0x5a3a22));br.rotation.z=Math.PI/2;br.position.set(-6,20,0);g.add(br);
    for(let k=0;k<5;k++){const b=new THREE.Mesh(new THREE.IcosahedronGeometry(4,0),M([0x14532d,0x1f7a3c,0x2a9a4a][k%3]));b.position.set(-8+k*3.5,23+(k%2)*2,(k%2)*2);b.castShadow=true;g.add(b)}
    const rope=new THREE.Mesh(new THREE.CylinderGeometry(.18,.18,16,5),M(0x3f6b2a));rope.geometry.translate(0,-8,0);rope.position.set(-10,20,0);g.add(rope);g.userData.rope=rope;
    g.position.set(sx,H(sx,sz),sz);g.lookAt(P.x,H(sx,sz),P.z);
  }else if(type==='O'){ /* taula de surf */
    const b=new THREE.Mesh(new THREE.CapsuleGeometry(.9,6,4,8),M(0x2ec4b6));b.position.y=4;b.rotation.z=.25;b.castShadow=true;g.add(b);
    const s=new THREE.Mesh(new THREE.BoxGeometry(.25,.25,5.5),M(0xffffff));s.position.set(0,4,.9);s.rotation.z=.25;g.add(s);
    g.position.set(sx,H(sx,sz),sz);
  }else if(type==='B'){ /* barca de troncs en un llac */
    const lk=new THREE.Mesh(new THREE.CylinderGeometry(7,7,.3,16),new THREE.MeshStandardMaterial({color:0x2fbfd6,roughness:.1}));lk.position.y=.2;g.add(lk);
    for(let k=0;k<5;k++){const lg=new THREE.Mesh(new THREE.CylinderGeometry(.5,.5,6,6),M(0xa0612c));lg.rotation.x=Math.PI/2;lg.position.set(-2+k,.8,0);lg.castShadow=true;g.add(lg)}
    g.position.set(sx,H(sx,sz),sz);g.userData.bob=true;
  }else if(type==='V'){ /* vagoneta minera */
    for(const s of[-1.2,1.2]){const r=new THREE.Mesh(new THREE.BoxGeometry(.3,.3,14),M(0x6b6b6b));r.position.set(s,.3,0);g.add(r)}
    const cart=new THREE.Mesh(new THREE.BoxGeometry(3.6,2.4,4.6),M(0x7a5a3a));cart.position.y=1.8;cart.castShadow=true;g.add(cart);
    const ore=new THREE.Mesh(new THREE.IcosahedronGeometry(1.2,0),new THREE.MeshStandardMaterial({color:0xffd166,emissive:0xffb400,emissiveIntensity:.6,flatShading:true}));ore.position.y=3.2;g.add(ore);
    g.position.set(sx,H(sx,sz),sz);g.lookAt(P.x,H(sx,sz),P.z);
  }else if(type==='K'){ /* canó que dispara al volcà */
    const base=new THREE.Mesh(new THREE.BoxGeometry(4,1.6,5),M(0x6b4226));base.position.y=.8;g.add(base);
    const tube=new THREE.Mesh(new THREE.CylinderGeometry(1.2,1.6,7,10),M(0x1f2d3d,{roughness:.4,metalness:.4}));tube.rotation.x=-Math.PI/3;tube.position.set(0,3,-1);g.add(tube);
    for(const s of[-1,1]){const w=new THREE.Mesh(new THREE.CylinderGeometry(1.6,1.6,.6,12),M(0x8a5a2b));w.rotation.z=Math.PI/2;w.position.set(s*2.3,1.2,1);g.add(w)}
    g.position.set(sx,H(sx,sz),sz);g.lookAt(0,H(sx,sz),0);g.rotateY(Math.PI);
  }else if(type==='T'){ /* ossos de dinosaure */
    for(let k=0;k<4;k++){const b=new THREE.Mesh(new THREE.CapsuleGeometry(.5,4,3,6),M(0xf5f0e1));b.rotation.z=Math.PI/2;b.rotation.y=k*.7;b.position.set(Math.cos(k)*1.5,.5,Math.sin(k)*1.5);g.add(b)}
    const sk=new THREE.Mesh(new THREE.DodecahedronGeometry(1.6,0),M(0xf5f0e1));sk.position.set(0,1.4,0);sk.scale.set(1.4,1,1);g.add(sk);
    g.position.set(sx,H(sx,sz),sz);
  }else if(type==='P'){ /* pont penjant: taulons fins a la casella següent, postes i cordes */
    const Q=PATH[Math.min(PATH.length-1,i+1)],dx=Q.x-P.x,dz=Q.z-P.z,len=Math.hypot(dx,dz),wk=new THREE.Group();
    for(let k=0;k<Math.floor(len/1.6);k++){const pl=new THREE.Mesh(new THREE.BoxGeometry(1.3,.35,7),M(k%2?0x9c6b3a:0xb8864b));pl.position.set(0,.6,0);pl.rotation.y=(Math.random()-.5)*.08;const w=new THREE.Group();w.add(pl);w.position.set(-(k+.5)*1.6,0,0);wk.add(w)}
    wk.position.set(P.x,P.y-.2,P.z);wk.rotation.y=Math.atan2(-dz,dx)+Math.PI;root.add(wk);bridgeParts.push(wk);
    for(const s2 of[-1,1]){const po=new THREE.Mesh(new THREE.CylinderGeometry(.45,.5,6,6),M(0x6b4226));po.position.set(0,3,s2*5.6);po.castShadow=true;g.add(po)}
    const r1=new THREE.Mesh(new THREE.TorusGeometry(5.6,.15,4,12,Math.PI),M(0xc8a165));r1.rotation.y=Math.PI/2;r1.position.y=5.2;r1.scale.y=.25;g.add(r1);
    g.position.set(P.x,P.y,P.z);g.lookAt(0,P.y,0);
  }else if(type==='W'){ /* tobogan d'aigua */
    const tw=new THREE.Mesh(new THREE.CylinderGeometry(1.6,1.6,10,8),M(0xff5a5f));tw.position.y=5;tw.castShadow=true;g.add(tw);
    const top=new THREE.Mesh(new THREE.CylinderGeometry(2.6,2.6,.6,12),M(0xffd166));top.position.y=10;g.add(top);
    const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(0,10,0),new THREE.Vector3(4,8,3),new THREE.Vector3(6,5,-2),new THREE.Vector3(9,2,1),new THREE.Vector3(12,.5,0)]);
    const tube=new THREE.Mesh(new THREE.TubeGeometry(curve,24,1.1,8,false),new THREE.MeshStandardMaterial({color:0x3a86ff,roughness:.3,side:THREE.DoubleSide}));tube.castShadow=true;g.add(tube);
    g.position.set(sx,H(sx,sz),sz);g.lookAt(P.x,H(sx,sz),P.z);
  }else if(type==='Z'){ /* limusina aparcada */
    const lm=limoMesh();lm.scale.setScalar(.8);g.add(lm);g.position.set(sx,H(sx,sz),sz);g.lookAt(P.x,H(sx,sz),P.z);g.rotateY(Math.PI/2);
  }else if(type==='G'){ /* guèiser de lava */
    const v=new THREE.Mesh(new THREE.ConeGeometry(4,4,8,1,true),M(0x2e2424));v.position.y=2;g.add(v);
    const glow=new THREE.Mesh(new THREE.CylinderGeometry(1.6,1.6,.3,10),new THREE.MeshStandardMaterial({color:0xff6a00,emissive:0xff4500,emissiveIntensity:1.6}));glow.position.y=3.9;g.add(glow);g.userData.glow=1;
    g.position.set(sx,H(sx,sz),sz);
  }
  return g;
}
/* interior del volcà: un món a part, amb 9 caselles de penalització */
const VI={x:2400,z:0},VTILES=[];
function volcanoWorld(){
  const THREE=T(),g=new THREE.Group();
  const wall=new THREE.Mesh(new THREE.CylinderGeometry(70,95,130,24,6,true),M(0x2a1a16,{side:THREE.BackSide}));wall.position.y=55;g.add(wall);
  for(let k=0;k<5;k++){const c=new THREE.Mesh(new THREE.TorusGeometry(88-k*4.5,.5,4,40),new THREE.MeshStandardMaterial({color:0xff6a00,emissive:0xff4500,emissiveIntensity:1.6}));c.rotation.x=Math.PI/2;c.position.y=8+k*24;c.rotation.z=k;c.userData.glow=k;g.add(c)}
  const lava=new THREE.Mesh(new THREE.CircleGeometry(96,40),new THREE.MeshStandardMaterial({color:0xff5a1f,emissive:0xff3300,emissiveIntensity:1.1,flatShading:true}));lava.rotation.x=-Math.PI/2;lava.userData.glow=1;g.add(lava);
  const sky=new THREE.Mesh(new THREE.CircleGeometry(70,32),new THREE.MeshBasicMaterial({color:0xffd9a0}));sky.rotation.x=Math.PI/2;sky.position.y=120;g.add(sky);
  [[0,30,0],[50,20,30],[-45,25,-35]].forEach(([x,y,z])=>{const l=new THREE.PointLight(0xff7a1a,600,220);l.position.set(x,y,z);g.add(l)});
  const top=new THREE.PointLight(0xffe0b0,300,250);top.position.set(0,110,0);g.add(top);
  /* camí de pilars sobre la lava */
  for(let i=0;i<9;i++){
    const a=Math.PI*.9+i*.62,r=44-i*1.5,x=Math.cos(a)*r,z=Math.sin(a)*r,y=4+i*2.4;
    const pil=new THREE.Mesh(new THREE.CylinderGeometry(5,7,y+2,7),M(0x1a1416));pil.position.set(x,(y+2)/2-2,z);pil.castShadow=true;g.add(pil);
    const t=new THREE.Mesh(new THREE.CylinderGeometry(5.4,5.4,1.4,24),[M(0x3a2a24),new THREE.MeshStandardMaterial({map:tileTex(i===8?'SURT':String(i+1),i===8?'#2ec4b6':'#5a1e12')}),M(0x3a2a24)]);
    t.position.set(x,y+.7,z);t.rotation.y=Math.atan2(78-z,-(20-x));g.add(t);VTILES.push({x:VI.x+x,y:y+1.4,z:VI.z+z});
  }
  for(let k=0;k<14;k++){const r=new THREE.Mesh(new THREE.DodecahedronGeometry(3+Math.random()*5,0),M(0x1a1416));const a=Math.random()*6.28,d=60+Math.random()*25;r.position.set(Math.cos(a)*d,1,Math.sin(a)*d);g.add(r)}
  const emb=[];for(let k=0;k<40;k++){const e=new THREE.Mesh(new THREE.SphereGeometry(.4,4,3),new THREE.MeshBasicMaterial({color:0xffb400}));e.userData.ember=Math.random();e.position.set((Math.random()-.5)*120,Math.random()*100,(Math.random()-.5)*120);g.add(e)}
  g.position.set(VI.x,0,VI.z);return g;
}
function volcanoTop(){
  const THREE=T(),g=new THREE.Group(),y=H(0,0);
  const plat=new THREE.Mesh(new THREE.CylinderGeometry(9,10,2.4,10),M(0xffd166));plat.position.y=y+.6;plat.receiveShadow=true;plat.castShadow=true;g.add(plat);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(11.5,1.2,6,24),new THREE.MeshStandardMaterial({color:0xff6a00,emissive:0xff4500,emissiveIntensity:1.4}));ring.rotation.x=Math.PI/2;ring.position.y=y-.4;g.add(ring);
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(.35,.35,16,6),M(0x1f2d3d));pole.position.set(-4,y+9,-4);g.add(pole);
  const flag=new THREE.Mesh(new THREE.PlaneGeometry(8,5,6,1),new THREE.MeshStandardMaterial({color:0xff5a5f,side:THREE.DoubleSide}));flag.position.set(0,y+14.5,-4);flag.userData.flag=true;g.add(flag);
  const light=new THREE.PointLight(0xff7a1a,120,80);light.position.set(0,y+4,0);g.add(light);
  for(const a of[.9,2.6,4.4]){const pts=[];for(let r=11;r<RB[3]-3;r+=2){const x=Math.cos(a+r*.012)*r,z=Math.sin(a+r*.012)*r;pts.push(new THREE.Vector3(x,H(x,z)+.4,z))}
    if(pts.length>2)g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),30,.9,5),new THREE.MeshStandardMaterial({color:0xff7a1a,emissive:0xff4500,emissiveIntensity:1.1})))}
  return g;
}

/* ---------- API ---------- */
window.Board3D={
  ready:false,
  async init(container,list,layout,typeInfo,zoneStarts,gateIdx){
    const THREE=T();
    PATH=buildPath(layout.length,zoneStarts,gateIdx);this._c=container;
    R=new THREE.WebGLRenderer({antialias:true});
    R.setPixelRatio(Math.min(2,devicePixelRatio));R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
    R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.05;
    container.prepend(R.domElement);R.domElement.style.cssText='position:absolute;inset:0;width:100%;height:100%';
    S=new THREE.Scene();S.fog=new THREE.Fog(0xc6e9f4,460,1250);sky=skyDome();S.add(sky);
    try{const pm=new THREE.PMREMGenerator(R),es=new THREE.Scene();es.add(skyDome());S.environment=pm.fromScene(es,.02).texture}catch(e){}
    C=new THREE.PerspectiveCamera(42,1,1,2000);
    S.add(new THREE.HemisphereLight(0xd6efff,0x6b8f4a,.7));
    const sun=new THREE.DirectionalLight(0xfff0d2,2.7);sun.position.set(120,220,90);sun.castShadow=true;
    sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-230,right:230,top:230,bottom:-230,near:10,far:600});sun.shadow.bias=-.0006;S.add(sun);
    root=new THREE.Group();S.add(root);
    root.add(terrain());root.add(grass());
    const og=new THREE.PlaneGeometry(1600,1600,80,80);og.rotateX(-Math.PI/2);
    {const op=og.attributes.position,oc=new Float32Array(op.count*3),c1=new THREE.Color(0x5fe0d6),c2=new THREE.Color(0x0f6fa6),cx=new THREE.Color();for(let i=0;i<op.count;i++){const r=Math.hypot(op.getX(i),op.getZ(i));cx.copy(c1).lerp(c2,sstep(205,420,r));oc[i*3]=cx.r;oc[i*3+1]=cx.g;oc[i*3+2]=cx.b}og.setAttribute('color',new THREE.BufferAttribute(oc,3));og.userData.base=Float32Array.from(op.array)}
    ocean=new THREE.Mesh(og,new THREE.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.9,roughness:.08,metalness:.15,envMapIntensity:1.2}));ocean.position.y=-.4;root.add(ocean);
    const foam=new THREE.Mesh(new THREE.RingGeometry(200,207,72),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.5}));foam.rotation.x=-Math.PI/2;foam.userData.foam=true;root.add(foam);
    root.add(boat());
    /* camí */
    for(let i=0;i<PATH.length-2;i++){
      if(GATE_IDX.includes(i+1))continue;
      const a=PATH[i],b=PATH[i+1];
      for(let k=1;k<4;k++){const t=k/4,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;const st=new THREE.Mesh(new THREE.CylinderGeometry(1.6,1.8,.6,7),M(0xf3dca6));st.position.set(x,H(x,z)+.4,z);st.receiveShadow=true;root.add(st)}
    }
    LAYOUT_TYPES=layout;layout.split('').forEach((ty,i)=>{if(ty!=='F'){const tm=tileMesh(PATH[i],i,typeInfo[ty]);tileMeshes[i]=tm;root.add(tm)}});
    root.add(volcanoWorld());
    const fd=document.createElement('div');fd.style.cssText='position:absolute;inset:0;background:#000;opacity:0;transition:opacity .5s;pointer-events:none;z-index:2';container.querySelector('canvas').after(fd);this._fade=fd;
    layout.split('').forEach((ty,i)=>{if('LOBVGKTPWZ'.includes(ty))root.add(specialMesh(ty,i))});
    gates=GATE_IDX.map((g,k)=>{const m=gateMesh(k);root.add(m);return m});
    root.add(volcanoTop());
    /* decorats per pis */
    const r0=RB[0],r1=RB[1],r2=RB[2],r3=RB[3];
    scatter(r0+8,200,14,18,palm,11);scatter(r0+10,192,3,16,umbrella,23);
    scatter(r1+5,r0-5,26,16,jungleTree,31);scatter(r1+5,r0-5,6,12,bush,37);
    scatter(r2+5,r1-5,4,15,lake,41);scatter(r2+5,r1-5,6,12,reed,43);
    scatter(r3+5,r2-5,7,14,spire,53);scatter(r3+5,r2-5,9,12,crystal,59);
    scatter(14,r3-4,5,12,obsidian,61);scatter(14,r3-4,4,12,lavaPool,67);
    [0.4,3.3].forEach(a=>root.add(waterfall(a)));
    for(let k=0;k<6;k++)clouds.push(cloud(Math.cos(k)*340,150+k*8,Math.sin(k*1.7)*290,1.2+k%3*.3));clouds.forEach(c=>root.add(c));
    const sm=M(0xd9d4cf,{transparent:true,opacity:.7});
    for(let k=0;k<10;k++){const s=new THREE.Mesh(new THREE.IcosahedronGeometry(3,0),sm.clone());s.userData.t=k/10;smokes.push(s);root.add(s)}
    /* personatges */
    const blob=blobTex();players=list;
    for(const p of list){
      const c=(window.CHARS||[]).find(c=>c.id===p.char)||{name:p.name,color:p.color,h:172,skin:'#f0b083'};
      const spr=new THREE.Sprite(new THREE.SpriteMaterial({map:await figureTex(c),transparent:true,depthTest:false}));spr.renderOrder=999;
      spr.center.set(.5,.02);spr.scale.set(17*368/1160,17,1);
      const sh=new THREE.Mesh(new THREE.PlaneGeometry(7,7),new THREE.MeshBasicMaterial({map:blob,transparent:true,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.y=.15;
      const ring=new THREE.Mesh(new THREE.RingGeometry(3.4,4.2,32),new THREE.MeshBasicMaterial({color:0xffd166,transparent:true,opacity:0}));ring.rotation.x=-Math.PI/2;ring.position.y=.3;
      const g=new THREE.Group();g.add(spr);g.add(sh);g.add(ring);p.g=g;p.spr=spr;p.ring=ring;p.sh=sh;root.add(g);
    }
    this.place();
    clock=new THREE.Clock();
    cam.pos=new THREE.Vector3(PATH[0].x*2.2,200,PATH[0].z*2.2);cam.look=new THREE.Vector3(0,30,0);cam.tpos=cam.pos.clone();cam.tlook=cam.look.clone();
    const resize=()=>{const w=container.clientWidth,h=container.clientHeight;R.setSize(w,h,false);C.aspect=w/h;C.updateProjectionMatrix()};
    resize();new ResizeObserver(resize).observe(container);
    const loop=()=>{this._frame();requestAnimationFrame(loop)};loop();
    this.ready=true;
  },
  _frame(){
    const dt=Math.min(.05,clock.getDelta()),t=clock.elapsedTime;
    const p=ocean.geometry.attributes.position;
    for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setY(i,Math.sin(x*.05+t*1.2)*.6+Math.cos(z*.06+t)*.5+Math.sin((x+z)*.11+t*2.1)*.18)}
    p.needsUpdate=true;this._fr=(this._fr||0)+1;if(this._fr%3===0)ocean.geometry.computeVertexNormals();
    fallTexs.forEach(f=>f.offset.y+=dt*1.8);
    root.traverse(o=>{const u=o.userData;
      if(u.flag){const a=o.geometry.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i);a.setZ(i,Math.sin(x*.9+t*6)*(x+4)*.12)}a.needsUpdate=true}
      if(u.sway!==undefined)o.rotation.z=Math.sin(t*1.3+u.sway)*.03;
      if(u.foam)o.material.opacity=.35+Math.sin(t*2)*.15;
      if(u.glow!==undefined)o.traverse(m=>{if(m.material&&m.material.emissive)m.material.emissiveIntensity=1+Math.sin(t*2+u.glow)*.4});
      if(u.bob)o.position.y+=Math.sin(t*2)*.01;
      if(u.ember!==undefined){o.position.y+=dt*(6+u.ember*8);if(o.position.y>110)o.position.y=0}
      if(u.rope)o.rotation.z=Math.sin(t*1.5)*.15;
      if(u.boat){o.position.x=255*Math.cos(t*.03);o.position.z=255*Math.sin(t*.03);o.rotation.y=-t*.03;o.position.y=Math.sin(t*1.4)*.5}
    });
    smokes.forEach(s=>{s.userData.t=(s.userData.t+dt*.12)%1;const k=s.userData.t;s.position.set(Math.sin(k*5+s.id)*4+k*10,H(0,0)+6+k*45,Math.cos(k*4+s.id)*4);s.scale.setScalar(.6+k*2.4);s.material.opacity=.7*(1-k)});
    clouds.forEach((c,i)=>{c.position.x+=dt*(2+i*.3);if(c.position.x>420)c.position.x=-420});
    players.forEach(q=>{if(q.ring)q.ring.material.opacity=q===active?.7+Math.sin(t*6)*.3:0});
    if(cam.mode==='orbitAt'){cam.oa+=dt*cam.os;cam.tpos.set(cam.oc.x+Math.cos(cam.oa)*cam.od,cam.oc.y+cam.oh,cam.oc.z+Math.sin(cam.oa)*cam.od);cam.tlook.set(cam.oc.x,cam.oc.y+6,cam.oc.z)}
    for(let i=parts.length-1;i>=0;i--){const q=parts[i];q.life-=dt;q.m.position.addScaledVector(q.v,dt);q.v.y-=q.g*dt;q.m.material.opacity=Math.max(0,q.life/q.l0);if(q.grow)q.m.scale.multiplyScalar(1+dt*q.grow);if(q.life<=0){root.remove(q.m);parts.splice(i,1)}}
    if(cam.mode==='over'){cam.orbit+=dt*.05;cam.tpos.set(Math.cos(cam.orbit)*340,215,Math.sin(cam.orbit)*340);cam.tlook.set(0,30,0)}
    const k=1-Math.pow(.025,dt);cam.pos.lerp(cam.tpos,k);cam.look.lerp(cam.tlook,k);
    C.position.copy(cam.pos);if(cam.shake>0){cam.shake=Math.max(0,cam.shake-dt*2.2);C.position.x+=(Math.random()-.5)*cam.shake*3;C.position.y+=(Math.random()-.5)*cam.shake*3}C.lookAt(cam.look);R.render(S,C);
  },
  slot(p){
    const here=players.filter(q=>q.pos===p.pos),k=here.indexOf(p),n=here.length,P=PATH[p.pos];
    if(n<2)return {x:P.x,y:P.y+.5,z:P.z};
    const a=k/n*Math.PI*2,rr=3.4+Math.max(0,n-4)*.6;return {x:P.x+Math.cos(a)*rr,y:P.y+.5,z:P.z+Math.sin(a)*rr};
  },
  vslot(p){const here=players.filter(q=>q.inV&&q.inV.step===p.inV.step),k=here.indexOf(p),n=here.length,P=VTILES[Math.min(8,p.inV.step)];if(n<2)return{x:P.x,y:P.y,z:P.z};const a=k/n*Math.PI*2;return{x:P.x+Math.cos(a)*2.4,y:P.y,z:P.z+Math.sin(a)*2.4}},
  place(){players.forEach(p=>{const s=p.inV?this.vslot(p):this.slot(p);p.g.position.set(s.x,s.y,s.z);p.g.rotation.set(0,0,0);p.spr.material.rotation=0})},
  focusVolcano(snap){if(this._world('vol'))snap=true;cam.mode='follow';cam.tpos.set(VI.x+20,62,VI.z+78);cam.tlook.set(VI.x,14,VI.z);if(snap){cam.pos.copy(cam.tpos);cam.look.copy(cam.tlook)}},
  async toVolcano(p){
    const THREE=T(),a=p.g.position.clone();await this.cine(1);
    const flash=new THREE.PointLight(0xffd166,300,50);flash.position.copy(a);root.add(flash);this.focus(p,.8);
    await anim(300,k=>{flash.intensity=300*(1-k)});root.remove(flash);
    const top=new THREE.Vector3(0,H(0,0)+12,0);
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
    while(p.inV.step<step){const a=p.g.position.clone();p.inV.step++;const b=this.vslot(p);
      await anim(340,k=>{const e=ease(k);p.g.position.set(a.x+(b.x-a.x)*e,a.y+(b.y-a.y)*e+Math.sin(k*Math.PI)*5,a.z+(b.z-a.z)*e)})}
    this.place();
  },
  async fromVolcano(p){
    await this.cine(1);
    const a=p.g.position.clone();
    await anim(900,k=>{p.g.position.y=a.y+k*k*80});
    await this.fade(1);
    p.inV=null;this._world('main');
    const top=new (T().Vector3)(0,H(0,0)+8,0);
    cam.mode='follow';cam.tpos.set(70,top.y+30,90);cam.tlook.set(0,top.y+10,0);cam.pos.copy(cam.tpos);cam.look.copy(cam.tlook);
    p.g.position.copy(top);p.g.position.y-=20;
    await this.fade(0);
    this.erupt(1600);await sleep(500);
    const s=this.slot(p);
    {const mx=(top.x+s.x)/2,mz=(top.z+s.z)/2,o=new (T().Vector2)(mx,mz);if(o.length()<1)o.set(1,0);o.normalize();cam.tpos.set(mx+o.x*130,Math.max(top.y,s.y)+45,mz+o.y*130)}
    await anim(2000,k=>{cam.tlook.copy(p.g.position);const e=ease(k);p.g.position.set(top.x+(s.x-top.x)*e,top.y-20*(1-Math.min(1,k*4))+(s.y-top.y)*e+Math.sin(k*Math.PI)*60,top.z+(s.z-top.z)*e);p.spr.material.rotation=k*Math.PI*6});
    p.spr.material.rotation=0;cam.shake=.8;this.burst(s.x,s.y+1,s.z,{n:20,col:0xd9c7a0,speed:12,g:4,size:1.2,life:.9,grow:.8});
    this.place();this.focus(p,.8);await sleep(500);await this.cine(0);
  },
  async ptero(p,to){
    const THREE=T(),bird=new THREE.Group(),mat=M(0x8a6a9a),mat2=M(0xb08ac0,{side:THREE.DoubleSide});
    const body=new THREE.Mesh(new THREE.CapsuleGeometry(1.4,5,4,8),mat);body.rotation.z=Math.PI/2;bird.add(body);
    const head=new THREE.Mesh(new THREE.ConeGeometry(1.2,6,6),mat);head.rotation.z=-Math.PI/2;head.position.set(5,1,0);bird.add(head);
    const crest=new THREE.Mesh(new THREE.ConeGeometry(.6,4,4),mat);crest.rotation.z=Math.PI/1.4;crest.position.set(2.5,2.6,0);bird.add(crest);
    const wl=new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-2,0,0),new THREE.Vector3(2,0,0),new THREE.Vector3(0,0,14)]),mat2);wl.geometry.computeVertexNormals();
    const wr=wl.clone();wr.scale.z=-1;bird.add(wl);bird.add(wr);
    const a=p.g.position.clone();bird.position.set(a.x-60,a.y+60,a.z);root.add(bird);
    await this.cine(1);
    /* pla contrapicat: veiem l'ocell arribar des del cel */
    const out0=new THREE.Vector2(a.x,a.z).normalize();cam.mode='follow';cam.tpos.set(a.x+out0.x*26,a.y+5,a.z+out0.y*26);cam.tlook.set(a.x-20,a.y+30,a.z);cam.pos.copy(cam.tpos);cam.look.copy(cam.tlook);
    await anim(1400,k=>{const e=ease(k);cam.tlook.set(bird.position.x,bird.position.y,bird.position.z);bird.position.set(a.x-60+60*e,a.y+60-46*e,a.z);bird.lookAt(a.x+20,a.y+14,a.z);bird.rotateY(-Math.PI/2);wl.rotation.x=Math.sin(k*20)*.6;wr.rotation.x=-Math.sin(k*20)*.6});
    p.pos=to;const b=this.slot(p);
    const mid=new THREE.Vector3((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);this.focusAt(mid.x,mid.y,mid.z,.55);
    await anim(2200,k=>{const e=ease(k),y=a.y+(b.y-a.y)*e+Math.sin(k*Math.PI)*40;p.g.position.set(a.x+(b.x-a.x)*e,y,a.z+(b.z-a.z)*e);bird.position.set(p.g.position.x,y+14,p.g.position.z);wl.rotation.x=Math.sin(k*30)*.7;wr.rotation.x=-Math.sin(k*30)*.7});
    this.place();this.focus(p);cam.shake=.5;this.burst(p.g.position.x,p.g.position.y+2,p.g.position.z,{n:18,col:0xd9c7a0,speed:12,g:4,size:1.2,life:.9,grow:.8});
    await anim(1000,k=>{bird.position.y+=1.2;bird.position.x+=1});root.remove(bird);await this.cine(0);
  },
  /* T-Rex que surt rugint i et fa córrer enrere */
  async trex(p,to){
    const THREE=T(),{rex,jaw,head}=rexMesh();
    const P=PATH[p.pos],out=new THREE.Vector2(P.x,P.z).normalize();
    rex.position.set(P.x-out.x*10,H(P.x-out.x*10,P.z-out.y*10),P.z-out.y*10);rex.lookAt(P.x,rex.position.y,P.z);rex.rotateY(-Math.PI/2);
    rex.scale.setScalar(.01);root.add(rex);
    await this.cine(1);
    /* pla baix davant del T-Rex */
    const R0=rex.position;cam.mode='follow';cam.tpos.set(P.x+out.x*58,P.y+20,P.z+out.y*58);cam.tlook.set(R0.x,R0.y+21,R0.z);cam.pos.copy(cam.tpos);cam.look.copy(cam.tlook);
    await anim(600,k=>rex.scale.setScalar(.01+ease(k)*1.19));
    cam.shake=1.3;this.burst(R0.x,R0.y+1,R0.z,{n:20,col:0xb8a27a,speed:14,g:4,size:1.4,life:1,grow:.8});
    await anim(1100,k=>{jaw.position.y=14.4-Math.sin(k*Math.PI*4)*1.8;head.rotation.z=Math.sin(k*Math.PI*4)*.25});
    this.focus(p,.75);await this.cine(0);
    while(p.pos>to){await this.hop(p,p.pos-1,3,170)}
    await anim(400,k=>rex.scale.setScalar(1-k));root.remove(rex);this.place();
  },
  _world(w){if((this._w||'main')===w)return false;this._w=w;const THREE=T();if(w==='vol'){S.background=new THREE.Color(0x1a0805);S.fog=new THREE.Fog(0x2a0c05,120,420);if(sky)sky.visible=false;this._env=this._env||S.environment;S.environment=null}else{S.background=null;S.fog=new THREE.Fog(0xc6e9f4,460,1250);if(sky)sky.visible=true;if(this._env)S.environment=this._env}return true},
  burst(x,y,z,o){o=o||{};const THREE=T(),n=o.n||30;for(let i=0;i<n;i++){const col=o.cols?o.cols[i%o.cols.length]:(o.col||0xffd166);const m=new THREE.Mesh(new THREE.SphereGeometry(o.size||.8,6,5),new THREE.MeshBasicMaterial({color:col,transparent:true,fog:false}));m.position.set(x,y,z);const a=Math.random()*Math.PI*2,b=Math.acos(o.up?Math.random():Math.random()*2-1),sp=(o.speed||25)*(.5+Math.random()*.6);const v=new THREE.Vector3(Math.sin(b)*Math.cos(a)*sp,Math.cos(b)*sp,Math.sin(b)*Math.sin(a)*sp);root.add(m);const l=(o.life||1.4)*(.7+Math.random()*.5);parts.push({m,v,g:o.g==null?18:o.g,life:l,l0:l,grow:o.grow})}},
  orbitAt(x,y,z,dist,h,speed){cam.mode='orbitAt';cam.oc=new (T().Vector3)(x,y,z);cam.od=dist||60;cam.oh=h||30;cam.os=speed==null?.3:speed;const dx=cam.pos.x-x,dz=cam.pos.z-z;cam.oa=Math.atan2(dz,dx)},
  async erupt(ms){const P=new (T().Vector3)(0,H(0,0)+6,0);cam.shake=1.4;const t0=performance.now();while(performance.now()-t0<(ms||1500)){this.burst(P.x,P.y,P.z,{n:6,cols:[0xff4500,0xff7a1a,0xffd166],speed:40,up:1,g:30,size:1.4,life:1.6});await sleep(90)}},
  async fireworks(ms){const S0=PATH[PATH.length-1],t0=performance.now();const cols=[[0xff5a5f,0xffd166],[0x2ec4b6,0xffffff],[0x7b61ff,0xff8fab],[0x3a86ff,0xffd166]];while(performance.now()-t0<ms){this.burst(S0.x+(Math.random()-.5)*70,S0.y+30+Math.random()*30,S0.z+(Math.random()-.5)*70,{n:40,cols:cols[Math.floor(Math.random()*cols.length)],speed:22,g:6,size:.7,life:1.6});await sleep(450+Math.random()*300)}},
  async summit(p){await this.cine(1);const P=PATH[PATH.length-1];cam.pos.set(P.x+70,P.y+25,P.z+70);this.orbitAt(P.x,P.y,P.z,48,16,.45);this.erupt(1400);this.burst(P.x,P.y+8,P.z,{n:50,cols:[0xffd166,0xff5a5f,0x2ec4b6],speed:24,g:10,life:1.8});await this.celebrate(p);await sleep(700);await this.cine(0);this.focus(p)},
  async victory(p){await this.cine(1);const P=PATH[PATH.length-1];this.orbitAt(P.x,P.y,P.z,62,26,.25);this.erupt(2500);this.fireworks(60000);(async()=>{for(let i=0;i<40;i++)await this.celebrate(p)})()},
  async trampoline(p,to,n){
    const THREE=T(),a=p.g.position.clone(),{g,mat}=trampMesh();g.position.set(a.x,a.y-.5,a.z);g.scale.setScalar(.01);root.add(g);
    this.focus(p,.85);await anim(350,k=>g.scale.setScalar(.01+ease(k)*.99));
    p.g.position.y=a.y+2.6;
    for(let b=0;b<2;b++){await anim(420,k=>{const h=Math.sin(k*Math.PI)*(6+b*5);p.g.position.y=a.y+2.6+h;mat.position.y=2.4-(k<.12||k>.88?.8:0)})}
    mat.position.y=1.6;cam.shake=.4;
    p.pos=to;const b=this.slot(p);
    const mid=new THREE.Vector3((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);this.focusAt(mid.x,mid.y,mid.z,.55);
    await anim(1500,k=>{const e=ease(k);p.g.position.set(a.x+(b.x-a.x)*e,a.y+2.6+(b.y-a.y-2.6)*e+Math.sin(k*Math.PI)*(22+n*3),a.z+(b.z-a.z)*e);p.spr.material.rotation=k*Math.PI*2});
    p.spr.material.rotation=0;mat.position.y=2.4;this.place();this.focus(p);
    this.burst(b.x,b.y+1,b.z,{n:16,cols:[0x2ec4b6,0xffd166],speed:12,g:8,size:.7,life:.8});
    await anim(300,k=>g.scale.setScalar(1-k));root.remove(g);
  },
  async gorilla(p,to){
    const THREE=T(),a=p.g.position.clone(),P=PATH[p.pos],nx=PATH[Math.min(PATH.length-1,p.pos+1)];
    const {g,arms,legs,head}=gorillaMesh();g.scale.setScalar(1.35);const dir=new THREE.Vector3(nx.x-P.x,0,nx.z-P.z).normalize();
    const start=new THREE.Vector3(P.x+dir.x*22,0,P.z+dir.z*22);g.position.set(start.x,H(start.x,start.z),start.z);g.lookAt(P.x,g.position.y,P.z);root.add(g);
    const side=new THREE.Vector3(-dir.z,0,dir.x);
    await this.cine(1);
    cam.mode='follow';cam.tpos.set(P.x+side.x*32+dir.x*8,P.y+12,P.z+side.z*32+dir.z*8);cam.tlook.set(P.x+dir.x*8,P.y+7,P.z+dir.z*8);cam.pos.copy(cam.tpos);cam.look.copy(cam.tlook);
    /* arriba corrent */
    await anim(900,k=>{const x=start.x+(P.x+dir.x*6-start.x)*k,z=start.z+(P.z+dir.z*6-start.z)*k;g.position.set(x,H(x,z)+Math.abs(Math.sin(k*14))*1.2,z);arms[0].rotation.x=Math.sin(k*14)*.8;arms[1].rotation.x=-Math.sin(k*14)*.8});
    /* es pica el pit */
    await anim(800,k=>{arms[0].rotation.x=-1.2+Math.sin(k*30)*.4;arms[1].rotation.x=-1.2-Math.sin(k*30)*.4;head.rotation.x=-.2});cam.shake=.5;
    /* puntada! */
    await anim(260,k=>{legs[1].rotation.x=-k*1.6;arms[0].rotation.x=0;arms[1].rotation.x=0});
    cam.shake=1.2;this.burst(a.x,a.y+3,a.z,{n:14,cols:[0xffffff,0xffd166],speed:16,g:4,size:.8,life:.6});
    p.pos=to;const b=this.slot(p);
    const mid=new THREE.Vector3((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);this.focusAt(mid.x,mid.y,mid.z,.55);
    await anim(1500,k=>{const e=ease(k);p.g.position.set(a.x+(b.x-a.x)*e,a.y+(b.y-a.y)*e+Math.sin(k*Math.PI)*24,a.z+(b.z-a.z)*e);p.spr.material.rotation=-k*Math.PI*3;legs[1].rotation.x=-1.6*(1-k)});
    p.spr.material.rotation=0;this.place();this.focus(p);cam.shake=.6;this.burst(b.x,b.y+1,b.z,{n:16,col:0xd9c7a0,speed:10,g:4,size:1.1,life:.8,grow:.8});
    root.remove(g);await this.cine(0);
  },
  async ufoSwap(a,b){
    const THREE=T(),{g,beam,lights}=ufoMesh();root.add(g);
    const A=a.g.position.clone(),B=b.g.position.clone(),hy=Math.max(A.y,B.y)+34;
    await this.cine(1);
    const mid=new THREE.Vector3((A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2),o=new THREE.Vector2(mid.x,mid.z);if(o.length()<1)o.set(1,0);o.normalize();
    cam.mode='follow';cam.tpos.set(A.x+o.x*75,A.y+26,A.z+o.y*75);cam.tlook.set(A.x,A.y+20,A.z);cam.pos.copy(cam.tpos);cam.look.copy(cam.tlook);
    const spin=()=>{g.rotation.y+=.08;lights.forEach((l,i)=>l.material.color.setHex((i+Math.floor(performance.now()/120))%2?0xffd166:0x2ec4b6))};
    g.position.set(A.x-90,hy+30,A.z);
    await anim(1300,k=>{const e=ease(k);g.position.set(A.x-90+90*e,hy+30-30*e,A.z);cam.tlook.set(g.position.x,(g.position.y+A.y)/2,g.position.z);spin()});
    const lift=async(pl,P0)=>{beam.scale.set(1,hy-P0.y,1);await anim(400,k=>{beam.material.opacity=.45*k;spin()});
      await anim(1100,k=>{pl.g.position.set(P0.x,P0.y+(hy-4-P0.y)*ease(k),P0.z);pl.spr.material.rotation=Math.sin(k*12)*.3;pl.spr.scale.multiplyScalar(1-.012);spin()});
      await anim(300,k=>{beam.material.opacity=.45*(1-k);spin()})};
    const sc0=a.spr.scale.clone();
    await lift(a,A);a.g.visible=false;
    cam.tpos.set(mid.x+o.x*110,mid.y+50,mid.z+o.y*110);cam.tlook.set(mid.x,mid.y+22,mid.z);
    await anim(1300,k=>{const e=ease(k);g.position.set(A.x+(B.x-A.x)*e,hy,A.z+(B.z-A.z)*e);spin()});
    await lift(b,B);b.g.visible=false;
    /* deixa cadascú al lloc de l'altre */
    const pa=a.pos;a.pos=b.pos;b.pos=pa;a.spr.scale.copy(sc0);b.spr.scale.copy(sc0);
    const drop=async(pl)=>{const s2=this.slot(pl);pl.g.visible=true;beam.scale.set(1,hy-s2.y,1);await anim(300,k=>{beam.material.opacity=.45*k;spin()});await anim(900,k=>{pl.g.position.set(s2.x,hy-4-(hy-4-s2.y)*ease(k),s2.z);pl.spr.material.rotation=0;spin()});await anim(250,k=>{beam.material.opacity=.45*(1-k);spin()})};
    g.position.set(B.x,hy,B.z);await drop(a);
    await anim(1200,k=>{const e=ease(k);g.position.set(B.x+(A.x-B.x)*e,hy,B.z+(A.z-B.z)*e);spin()});
    await drop(b);
    await anim(900,k=>{g.position.y=hy+k*120;g.position.x+=1.5;spin()});root.remove(g);
    this.place();await this.cine(0);
  },
  async limo(p,to){
    const THREE=T(),lm=limoMesh();root.add(lm);
    await this.cine(1);
    const from=p.pos,a=PATH[from],pts=[];for(let i=from;i<=to;i++)pts.push(new THREE.Vector3(PATH[i].x,PATH[i].y+.6,PATH[i].z));if(pts.length<2)pts.push(pts[0].clone().add(new THREE.Vector3(1,0,0)));
    const curve=new THREE.CatmullRomCurve3(pts);
    /* arriba la limusina */
    const t0=curve.getTangent(0),st=new THREE.Vector3(a.x-t0.x*40,0,a.z-t0.z*40);
    lm.position.set(st.x,H(st.x,st.z)+.6,st.z);lm.lookAt(a.x,lm.position.y,a.z);lm.rotateY(Math.PI/2);
    const sd=new THREE.Vector2(a.x,a.z).normalize();cam.mode='follow';cam.tpos.set(a.x+sd.x*48,a.y+24,a.z+sd.y*48);cam.tlook.set(a.x,a.y+3,a.z);cam.pos.copy(cam.tpos);cam.look.copy(cam.tlook);
    await anim(1100,k=>{const e=1-(1-k)*(1-k);lm.position.set(st.x+(a.x-st.x)*e,H(st.x+(a.x-st.x)*e,st.z+(a.z-st.z)*e)+.6,st.z+(a.z-st.z)*e)});
    this.burst(a.x,a.y+4,a.z,{n:24,cols:[0xffd166,0xffffff],speed:10,g:3,size:.5,life:1});
    await anim(500,k=>{p.g.position.y=PATH[from].y+.5+Math.sin(k*Math.PI)*5});
    /* recorregut */
    const L=curve.getLength(),ms=Math.max(2200,L*28);
    await anim(ms,k=>{const e=k<.15?k*k/.3:k>.85?1-(1-k)*(1-k)/.3:(k-.075)/.85;const u=Math.min(1,Math.max(0,e));const q=curve.getPointAt(u),tg=curve.getTangentAt(Math.min(.999,u));
      lm.position.copy(q);lm.lookAt(q.x+tg.x,q.y+tg.y,q.z+tg.z);lm.rotateY(Math.PI/2);p.g.position.set(q.x,q.y+5.2,q.z);
      const s2=new THREE.Vector3(-tg.z,0,tg.x);const ou=new THREE.Vector2(q.x,q.z).normalize();cam.tpos.set(q.x+ou.x*48-tg.x*16,q.y+26,q.z+ou.y*48-tg.z*16);cam.tlook.set(q.x,q.y+4,q.z);
      if(Math.random()<.3)this.burst(q.x-tg.x*8,q.y+1,q.z-tg.z*8,{n:1,col:0xd9c7a0,speed:3,g:1,size:.8,life:.6,grow:1})});
    p.pos=to;this.place();this.focus(p,.85);
    await anim(700,k=>{lm.position.addScaledVector(curve.getTangentAt(.999),1.4);lm.position.y+=.05});root.remove(lm);await this.cine(0);
  },
  async slide(p,to){
    const THREE=T(),from=p.pos;
    await this.cine(1);
    const pts=[];for(let i=from;i>=to;i--){const q=PATH[i],o=new THREE.Vector2(q.x,q.z).normalize();pts.push(new THREE.Vector3(q.x+o.x*6,q.y+3,q.z+o.y*6))}
    const st=pts[0].clone();pts.unshift(new THREE.Vector3(st.x,st.y+12,st.z));
    const curve=new THREE.CatmullRomCurve3(pts);
    const tube=new THREE.Mesh(new THREE.TubeGeometry(curve,Math.max(40,pts.length*8),1.6,10,false),new THREE.MeshStandardMaterial({color:0x3a86ff,transparent:true,opacity:.8,side:THREE.DoubleSide,roughness:.2}));
    root.add(tube);tube.scale.set(1,.01,1);
    const P0=PATH[from];cam.mode='follow';cam.tpos.set(P0.x*1.3+20,P0.y+40,P0.z*1.3+20);cam.tlook.set(P0.x,P0.y,P0.z);cam.pos.copy(cam.tpos);cam.look.copy(cam.tlook);
    await anim(600,k=>tube.scale.set(1,.01+ease(k)*.99,1));
    await anim(500,k=>{p.g.position.set(st.x,P0.y+(st.y+12-P0.y)*ease(k),st.z)});
    const L=curve.getLength(),ms=Math.max(2600,L*16);
    await anim(ms,k=>{const u=k*k*(1.6-.6*k);const q=curve.getPointAt(Math.min(1,u)),tg=curve.getTangentAt(Math.min(.999,u));p.g.position.set(q.x,q.y+1.5,q.z);p.spr.material.rotation=Math.sin(k*40)*.35;
      const o=new THREE.Vector2(q.x,q.z).normalize();cam.tpos.set(q.x+o.x*40-tg.x*10,q.y+20,q.z+o.y*40-tg.z*10);cam.tlook.set(q.x,q.y,q.z);
      if(Math.random()<.4)this.burst(q.x,q.y+1,q.z,{n:2,col:0x8fe3f2,speed:6,g:10,size:.5,life:.5})});
    p.spr.material.rotation=0;p.pos=to;const b=this.slot(p);
    await this.splash(b.x,b.y,b.z);this.place();this.focus(p,.85);cam.shake=.5;
    await anim(500,k=>{tube.material.opacity=.8*(1-k)});root.remove(tube);await this.cine(0);
  },
  async bridgeBreak(victims,to){
    const THREE=T(),idx=[];PATH.forEach((q,i)=>{if(LAYOUT_TYPES&&LAYOUT_TYPES[i]==='P')idx.push(i)});
    await this.cine(1);
    const c=PATH[idx[1]||idx[0]];this.focusAt(c.x,c.y,c.z,.7);cam.pos.copy(cam.tpos);cam.look.copy(cam.tlook);await sleep(700);
    cam.shake=.8;await sleep(500);cam.shake=1.4;
    const planks=[];idx.forEach(i=>{const t=tileMeshes[i];if(t){planks.push(t)}});const wk0=bridgeParts.map(w=>w.position.y);
    victims.forEach(v=>v.userData0=v.g.position.clone());
    await anim(1300,k=>{bridgeParts.forEach((w,j)=>{w.position.y=wk0[j]-k*k*45;w.rotation.z=k*(j%2?.8:-.8)});planks.forEach((t,j)=>{t.position.y=PATH[idx[j]].y-.4-k*k*40;t.rotation.z=k*(j%2?1:-1)});victims.forEach(v=>{v.g.position.y=v.userData0.y-k*k*40;v.spr.material.rotation=k*4})});
    await this.splash(c.x,c.y-30,c.z);
    victims.forEach(v=>{v.pos=to;v.spr.material.rotation=0});this.place();this.focusTile(to,.8);
    await sleep(600);
    planks.forEach((t,j)=>{t.position.y=PATH[idx[j]].y-.4;t.rotation.z=0;t.scale.setScalar(.01)});bridgeParts.forEach((w,j)=>{w.position.y=wk0[j];w.rotation.z=0;w.scale.setScalar(.01)});
    await anim(600,k=>{planks.forEach(t=>t.scale.setScalar(.01+ease(k)*.99));bridgeParts.forEach(w=>w.scale.setScalar(.01+ease(k)*.99))});
    await this.cine(0);
  },
  async cine(on){if(!this._bars){const mk=t=>{const d=document.createElement('div');d.style.cssText=`position:absolute;left:0;right:0;${t}:0;height:0;background:#000;transition:height .45s;pointer-events:none;z-index:3`;this._c.querySelector('canvas').after(d);return d};this._bars=[mk('top'),mk('bottom')]}this._bars.forEach(b=>b.style.height=on?'11%':'0');const hm=document.querySelector('#hMsg');if(hm)hm.style.opacity=on?0:'';await sleep(460)},
  async fade(on){if(this._fade){this._fade.style.opacity=on?1:0;await sleep(520)}},
  focusAt(x,y,z,zoom,dist){const sw=this._world('main');const THREE=T(),out=new THREE.Vector2(x,z);const d=out.length()<5?new THREE.Vector2(0,1):out.normalize();const zz=zoom||1,D=dist||58;cam.mode='follow';cam.tpos.set(x+d.x*D*.8/zz,y+D*.9/zz,z+d.y*D*.8/zz);cam.tlook.set(x,y+6,z);if(sw){cam.pos.copy(cam.tpos);cam.look.copy(cam.tlook)}},
  focus(p,zoom){const P=PATH[p.pos];this.focusAt(P.x,P.y,P.z,zoom)},
  focusTile(i,zoom){const P=PATH[i];this.focusAt(P.x,P.y,P.z,zoom)},
  overview(){if(this._world('main')){cam.pos.set(Math.cos(cam.orbit)*340,215,Math.sin(cam.orbit)*340);cam.look.set(0,30,0)}cam.mode='over'},
  setActive(p){active=p},
  async hop(p,to,h,ms){
    const a=p.g.position.clone();p.pos=to;const b=this.slot(p);
    this.focus(p);
    await anim(ms||320,k=>{const e=ease(k);p.g.position.set(a.x+(b.x-a.x)*e,a.y+(b.y-a.y)*e+Math.sin(k*Math.PI)*(h||5),a.z+(b.z-a.z)*e);
      const sq=k<.15?1-k*1.2:k>.85?1-(1-k)*1.2:1.05;p.spr.scale.set(17*368/1160*(2-sq),17*sq,1)});
    p.spr.scale.set(17*368/1160,17,1);
    players.forEach(q=>{if(q!==p&&q.pos===p.pos){const s=this.slot(q);q.g.position.set(s.x,s.y,s.z)}});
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
  async geyser(p){await this.cine(1);await this._geyser(p);await this.cine(0)},
  async _geyser(p){const THREE=T(),P=PATH[p.pos],col=new THREE.Mesh(new THREE.CylinderGeometry(2,3,1,10),new THREE.MeshStandardMaterial({color:0xff7a1a,emissive:0xff4500,emissiveIntensity:1.5,transparent:true}));col.position.set(P.x,P.y,P.z);root.add(col);
    await anim(700,k=>{col.scale.y=1+k*40;col.position.y=P.y+k*20;col.material.opacity=1-k*.3});setTimeout(()=>root.remove(col),900)},
  async celebrate(p){for(let i=0;i<6;i++){const s=p.g.position.clone();await anim(380,k=>{p.g.position.y=s.y+Math.sin(k*Math.PI)*6})}}
};
})();
