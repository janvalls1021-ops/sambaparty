/* SambaParty · Miis 3D del tauler
   Cos de joguina en 3D (del color del jugador, alçada segons h) + la cara del dibuix com un adhesiu
   amb vora blanca que sempre mira a la càmera. Cares: normal, contenta (win) i trista (sad).
   Mii3D.make(ch) torna {root, spr, update(cam,t)}. `spr` imita el Sprite d'abans (scale, position,
   material.rotation, material.map = '' | 'win' | 'sad' | 'sit'), així board3d.js el mou igual que abans. */
(function(){
const T=()=>window.THREE;
const W0=17*368/1160,H0=17,S0=5.4; /* mida del sprite antic · escala del Mii al món del tauler */

/* La cara en 3 versions (normal, contenta, trista) amb vora d'adhesiu. Es busca la boca (la fila més vermellosa
   del mig), es tapa amb el color de la pell i s'hi dibuixa la boca nova */
function faceSet(im){
  const THREE=T(),w=im.naturalWidth||im.width,h=im.naturalHeight||im.height,b=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
  b.canvas.width=w;b.canvas.height=h;b.drawImage(im,0,0);const D=b.getImageData(0,0,w,h).data;
  const px=(x,y)=>{const i=(Math.round(y)*w+Math.round(x))*4;return[D[i],D[i+1],D[i+2],D[i+3]]};
  const avg=(x0,x1,y0,y1)=>{let r=0,g=0,bb=0,n=0;for(let y=y0;y<y1;y+=2)for(let x=x0;x<x1;x+=2){const p=px(x,y);if(p[3]>200){r+=p[0];g+=p[1];bb+=p[2];n++}}return n?[r/n,g/n,bb/n]:[220,160,120]};
  let my=h*.78,best=-1e9;
  for(let y=Math.floor(h*.6);y<h*.92;y++){let s=0,n=0;for(let x=Math.floor(w*.42);x<w*.58;x++){const p=px(x,y);if(p[3]>200){s+=p[0]-(p[1]+p[2])/2;n++}}if(n>5&&s/n>best){best=s/n;my=y}}
  const skin=avg(w*.42,w*.58,my+h*.045,my+h*.075),rgb=(c,a)=>`rgba(${c.map(Math.round).join(',')},${a})`;
  const P=Math.round(w*.07);
  const mk=draw=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.drawImage(im,0,0);
    if(draw){const rg=g.createRadialGradient(w/2,my,0,w/2,my,w*.16);rg.addColorStop(0,rgb(skin,1));rg.addColorStop(.72,rgb(skin,1));rg.addColorStop(1,rgb(skin,0));
      g.save();g.translate(0,my);g.scale(1,.42);g.translate(0,-my);g.fillStyle=rg;g.beginPath();g.arc(w/2,my,w*.16,0,7);g.fill();g.restore();draw(g)}
    /* vora d'adhesiu: la silueta en blanc repetida al voltant, una ombra suau a sota i el dibuix a sobre */
    const s=document.createElement('canvas');s.width=w+2*P;s.height=h+2*P;const q=s.getContext('2d'),wh=document.createElement('canvas');wh.width=w;wh.height=h;const wg=wh.getContext('2d');
    wg.drawImage(c,0,0);wg.globalCompositeOperation='source-in';wg.fillStyle='#fff';wg.fillRect(0,0,w,h);
    q.filter='brightness(0) opacity(.22)';for(let a=0;a<24;a++)q.drawImage(wh,P+Math.cos(a/24*6.283)*P*.8,P+Math.sin(a/24*6.283)*P*.8+P*.3);q.filter='none';
    for(let a=0;a<24;a++)q.drawImage(wh,P+Math.cos(a/24*6.283)*P*.8,P+Math.sin(a/24*6.283)*P*.8);q.drawImage(c,P,P);
    const t=new THREE.CanvasTexture(s);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t};
  return{sx:(w+2*P)/w,sy:(h+2*P)/h,normal:mk(null),
    happy:mk(g=>{g.fillStyle='#7a2430';g.beginPath();g.moveTo(w*.39,my-h*.015);g.quadraticCurveTo(w/2,my-h*.03,w*.61,my-h*.015);g.quadraticCurveTo(w/2,my+h*.085,w*.39,my-h*.015);g.fill();
      g.fillStyle='#fff';g.beginPath();g.moveTo(w*.405,my-h*.013);g.quadraticCurveTo(w/2,my-h*.027,w*.595,my-h*.013);g.lineTo(w*.58,my+h*.004);g.quadraticCurveTo(w/2,my-h*.006,w*.42,my+h*.004);g.fill();
      g.fillStyle='#ff8a9a';g.beginPath();g.ellipse(w/2,my+h*.042,w*.06,h*.016,0,0,7);g.fill();
      g.fillStyle='rgba(255,110,120,.28)';[.3,.7].forEach(x=>{g.beginPath();g.ellipse(w*x,my-h*.075,w*.075,h*.032,0,0,7);g.fill()})}),
    sad:mk(g=>{g.strokeStyle='#6b3036';g.lineWidth=w*.024;g.lineCap='round';g.beginPath();g.moveTo(w*.425,my+h*.025);g.quadraticCurveTo(w/2,my-h*.028,w*.575,my+h*.025);g.stroke();
      g.fillStyle='rgba(80,185,255,.95)';const tx=w*.35,ty=my-h*.13;g.beginPath();g.moveTo(tx,ty);g.quadraticCurveTo(tx+w*.035,ty+h*.045,tx,ty+h*.06);g.quadraticCurveTo(tx-w*.035,ty+h*.045,tx,ty);g.fill()})}}
/* sense foto: un cercle del color amb la inicial */
function letterHead(ch){const c=document.createElement('canvas');c.width=c.height=200;const g=c.getContext('2d');
  g.fillStyle=ch.color||'#888';g.beginPath();g.arc(100,100,96,0,7);g.fill();g.fillStyle='#fff';g.font="400 120px 'Lilita One',sans-serif";g.textAlign='center';g.textBaseline='middle';g.fillText(((ch.name||'?')[0]||'?').toUpperCase(),100,108);return c}

function make(ch){
  const THREE=T(),k=(ch.h||172)/172;
  const mat=(c,o)=>new THREE.MeshStandardMaterial(Object.assign({color:new THREE.Color(c),roughness:.7},o||{}));
  /* root (mira a la càmera) → lift (salts) → sq (aixafar des dels peus) → piv (girs, pel mig del cos) → body */
  const root=new THREE.Group(),lift=new THREE.Group(),sq=new THREE.Group(),piv=new THREE.Group(),body=new THREE.Group();
  root.add(lift);lift.add(sq);sq.add(piv);piv.add(body);
  const skin=mat(ch.skin||'#f2b083'),shirt=mat(ch.color||'#3a86ff'),pants=mat('#2b3a55',{roughness:.8}),shoe=mat('#ffffff',{roughness:.6});
  const part=(geo,m,x,y,z,par)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;(par||body).add(o);return o};
  const legL=.42*k;
  [-.13,.13].forEach(x=>{part(new THREE.CapsuleGeometry(.11,legL,6,14),pants,x,.12+legL/2+.05,0);const s=part(new THREE.SphereGeometry(.15,16,12),shoe,x,.1,.05);s.scale.set(1,.6,1.35)});
  const hip=.2+legL,torso=.46*k;
  part(new THREE.CapsuleGeometry(.27,torso,8,18),shirt,0,hip+torso/2+.1,0).scale.set(1,1,.82);
  part(new THREE.CylinderGeometry(.272,.272,.07,24),pants,0,hip+.05,0).scale.z=.82;
  const sh=hip+torso+.12,mid=hip+torso*.5;
  const arms=[-1,1].map(sx=>{const a=new THREE.Group();a.position.set(sx*.33,sh,0);body.add(a);
    part(new THREE.CapsuleGeometry(.075,.36*k,6,12),shirt,0,-.2*k,0,a);part(new THREE.SphereGeometry(.1,14,10),skin,0,-.44*k,0,a);return a});
  part(new THREE.CylinderGeometry(.09,.1,.12,14),skin,0,sh+.08,0);
  /* cap gros: l'adhesiu, amb el mentó just a sobre del coll */
  const HH=1.05,WW=HH*(ch.ha||.8),chin=sh+.12;
  const headPivot=new THREE.Group();headPivot.position.y=chin;body.add(headPivot);
  const hg=new THREE.Group();hg.position.y=HH*(ch.hc||.95)-HH/2;headPivot.add(hg);
  const face=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshStandardMaterial({transparent:true,alphaTest:.4,roughness:.8,side:THREE.DoubleSide}));
  face.scale.set(WW,HH,1);face.castShadow=true;hg.add(face);
  piv.position.y=mid;body.position.y=-mid;
  root.scale.setScalar(S0);
  let faces={},sx=1,sy=1;
  let cur='normal';const setFace=f=>{cur=f;const t=faces[f];if(t&&face.material.map!==t){face.material.map=t;face.material.needsUpdate=true}};
  const useFaces=im=>{faces=faceSet(im);sx=faces.sx;sy=faces.sy;setFace(cur)};
  if(ch.img){const im=new Image();im.onload=()=>useFaces(im);im.src=ch.img}else useFaces(letterHead(ch));
  /* el "sprite" que fa servir board3d.js */
  let pose='';
  const spr={scale:new THREE.Vector3(W0,H0,1),position:new THREE.Vector3(),center:{set(){}},
    material:{rotation:0,needsUpdate:false,get map(){return pose},set map(v){pose=v||'';setFace(pose==='win'?'happy':pose==='sad'||pose==='tied'?'sad':'normal')}}};
  const _q=new THREE.Quaternion(),_r=new THREE.Quaternion(),_z=new THREE.Vector3(0,0,1),_w=new THREE.Vector3();
  function update(cam,t){
    /* de cara a la càmera (només gira en horitzontal) */
    root.getWorldPosition(_w);const yaw=Math.atan2(cam.position.x-_w.x,cam.position.z-_w.z);
    const pw=root.parent?root.parent.getWorldQuaternion(_q):_q.identity();
    root.quaternion.setFromAxisAngle(new THREE.Vector3(0,1,0),yaw).premultiply(pw.invert());
    lift.position.y=spr.position.y/S0;
    const ax=spr.scale.x/W0,ay=spr.scale.y/H0;sq.scale.set(ax,ay*(1+Math.sin(t*2.4+_w.x)*.012),ax);
    piv.rotation.z=spr.material.rotation;
    /* posa: braços i cap */
    const up=pose==='win',sad=pose==='sad',sit=pose==='sit',tied=pose==='tied'; /* tied: lligat a la creu, braços en creu i forcejant */
    arms.forEach((a,i)=>{const s=i?1:-1;a.rotation.set(0,0,s*(tied?1.55+Math.sin(t*7+i*2)*.12:up?2.6+Math.sin(t*12)*.25:sad?.05:sit?.9:.18+Math.sin(t*1.7)*.03))});
    headPivot.rotation.set(sad?.35:tied?.15:0,0,sad?.08:tied?Math.sin(t*3)*.15:sit?Math.sin(t*5)*.12:0);
    /* l'adhesiu sempre de cara a la càmera, però gira amb les voltetes del cos */
    face.parent.getWorldQuaternion(_q).invert();face.quaternion.copy(_q).multiply(cam.quaternion).multiply(_r.setFromAxisAngle(_z,spr.material.rotation+headPivot.rotation.z));
    face.scale.set(WW*sx,HH*sy,1)}
  return{root,spr,update}}
window.Mii3D={make};
})();
