/* SambaParty · peces lleugeres de lluny (rendiment)
   Cada peça gran guarda, al mateix índex, unes quantes versions amb menys triangles. A cada dibuix es tria la més senzilla
   que no es pot distingir de l'original des d'on és la càmera; les ombres fan servir la que ja en té prou per la seva nitidesa. */
(function(){
'use strict';
const PX=2.8; /* error permès, en píxels de pantalla: per sota d'això no es nota */
/* ajunta els punts que cauen al mateix dau d'espai (i miren cap al mateix costat i tenen el mateix color) i treu els triangles que queden plans */
function reduce(g,ix,cell){
  const p=g.attributes.position.array,n=g.attributes.normal&&g.attributes.normal.array,c=g.attributes.color,b=g.attributes.skinIndex,ca=c&&c.array,cs=c&&c.itemSize;
  let ax=1e9,ay=1e9,az=1e9;for(let i=0;i<p.length;i+=3){if(p[i]<ax)ax=p[i];if(p[i+1]<ay)ay=p[i+1];if(p[i+2]<az)az=p[i+2]}
  const N=p.length/3,rep=new Int32Array(N).fill(-1),k=1/cell,q=v=>v<0?0:v>1?7:Math.floor(v*7.99);
  let Z=1;while(Z<N*2)Z*=2;const TK=new Float64Array(Z),TV=new Int32Array(Z).fill(-1);Z--;
  const of=v=>{let r=rep[v];if(r>=0)return r;const i=v*3;
    const A=Math.floor((p[i]-ax)*k)*2048+Math.floor((p[i+1]-ay)*k),B=Math.floor((p[i+2]-az)*k);
    let e=n?(Math.round(n[i])+1)*9+(Math.round(n[i+1])+1)*3+Math.round(n[i+2])+1:0;
    e=e*64+(ca?(q(ca[v*cs])>>1)*16+(q(ca[v*cs+1])>>1)*4+(q(ca[v*cs+2])>>1):0);
    if(b)e=e*128+b.array[v*4];const h=(A*2048+B)*(b?221184:1728)+e;
    /* taula pròpia de números: amb un Map, això sol era una bona part de la càrrega */
    let s=Math.imul(Math.imul(A,2048)+B|0,0x9E3779B1)^Math.imul(e,0x85EBCA6B);s=(s^s>>>15)&Z;while((r=TV[s])>=0&&TK[s]!==h)s=(s+1)&Z;if(r<0){TK[s]=h;TV[s]=r=v}return rep[v]=r};
  const out=[];for(let i=0;i<ix.length;i+=3){const a=of(ix[i]),d=of(ix[i+1]),e=of(ix[i+2]);if(a!==d&&d!==e&&a!==e)out.push(a,d,e)}return out}
/* posa les versions dins la geometria: levels=[[mida,índex],...] de més fina a més grossa */
function pack(g,ix,levels){
  const R=[{cell:0,s:0,n:ix.length}];let tot=ix.length;for(const[cell,L]of levels){R.push({cell,s:tot,n:L.length});tot+=L.length}
  const A=g.attributes.position.count>65535?new Uint32Array(tot):new Uint16Array(tot);A.set(ix);levels.forEach(([,L],i)=>A.set(L,R[i+1].s));
  g.setIndex(new THREE.BufferAttribute(A,1));g.setDrawRange(0,ix.length);return g.userData.lod=R}
const at=(g,r)=>{g.drawRange.start=r.s;g.drawRange.count=r.n};
const C=()=>new THREE.Vector3();let v=null,s=null;
function before(R0,S,cam){const g=this.geometry,L=g.userData.lod,e=this.matrixWorld.elements,k=Math.hypot(e[0],e[1],e[2]);v=v||C();
  s=this.boundingSphere||g.boundingSphere;v.copy(s.center).applyMatrix4(this.matrixWorld);
  const d=Math.max(cam.near,v.distanceTo(cam.position)-(this.userData.lodC?0:s.radius*k)),px=cam.projectionMatrix.elements[5]*R0.domElement.height*.5/d*k;
  let i=L.length-1;while(i>0&&L[i].cell*px>PX)i--;at(g,L[i])}
function shade(R0,o,cam,sc,g0,dm){if(!dm.alphaTest)dm.map=null;const g=this.geometry,L=g.userData.lod,e=this.matrixWorld.elements,k=Math.hypot(e[0],e[1],e[2]),tx=(sc.right-sc.left)/3072*3.2/k;
  let i=L.length-1;while(i>0&&L[i].cell>tx)i--;at(g,L[i])}
function hook(m){m.onBeforeRender=before;m.onBeforeShadow=shade}
/* cells: mides de dau, en unitats de la mateixa peça */
function add(m,cells){const g=m.geometry;
  if(!g.userData.lod){const n=g.attributes.position.count;let ix=g.index?g.index.array:null;if(!ix){ix=new Uint32Array(n);for(let i=0;i<n;i++)ix[i]=i}
    if(!g.boundingSphere)g.computeBoundingSphere();
    const L=[];let last=ix;for(const c of cells){const r=reduce(g,last,c);if(r.length<last.length*.78){L.push([c,r]);last=r}}
    if(!L.length)return;pack(g,ix,L)}
  hook(m)}
/* ombres en dues parts: la de tot el que està quiet es guarda i es copia; a cada fotograma només s'hi dibuixa la del que es mou.
   Una peça és «quieta» fins que es mou; llavors passa per sempre a les que es mouen i l'ombra guardada es refà un sol cop.
   Capes: 2 = quieta, 4 = es mou (la càmera d'ombres té les seves pròpies capes i no li afecta el que s'amaga a la vista) */
function shadows(R0,light,scene,cull,redone){const THREE=window.THREE,sm=R0.shadowMap,gl=R0.getContext(),base=sm.render,cam0=light.shadow.camera;let still=null,dirty=true,pass=0,stat=[],zn=null;
  const fb=rt=>R0.properties.get(rt).__webglFramebuffer;
  const copy=(from,to,q)=>{const w=light.shadow.mapSize.x,h=light.shadow.mapSize.y,[a,b,c,d]=q||[0,0,w,h];gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fb(from));gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,fb(to));if(c>a&&d>b)gl.blitFramebuffer(a,b,c,d,a,b,c,d,gl.DEPTH_BUFFER_BIT,gl.NEAREST);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fb(to))};
  const ver=o=>(o.geometry.attributes.position.version||0)+(o.isInstancedMesh?o.instanceMatrix.version+o.count*1e4:0);
  /* el dibuix d'un material no canvia l'ombra (cap no és retallat): sense, la gràfica no n'ha de preparar una variant a mitja partida */
  const plain=(r,o,c,sc,g,d)=>{if(!d.alphaTest)d.map=null};
  /* tros del mapa on fan ombra les peces que es mouen (userData.zona: esfera que la conté, si la peça canvia de forma): només cal restaurar aquest i el de l'última vegada, no tot el mapa */
  const M4=new THREE.Matrix4(),V=new THREE.Vector3();let was=null;
  function zone(){const w=light.shadow.mapSize.x,h=light.shadow.mapSize.y,R=[w,h,0,0];M4.multiplyMatrices(cam0.projectionMatrix,cam0.matrixWorldInverse);let all=false;
    scene.traverseVisible(o=>{if(all||!o.isMesh||!o.castShadow||!(o.layers.mask&4))return;if(!o.userData.zona&&(o.isInstancedMesh||!o.frustumCulled)){all=true;return}
      const s=o.userData.zona||o.boundingSphere||o.geometry.boundingSphere||(o.geometry.computeBoundingSphere(),o.geometry.boundingSphere),r=s.radius*o.matrixWorld.getMaxScaleOnAxis()*1.15;V.copy(s.center).applyMatrix4(o.matrixWorld).applyMatrix4(M4);
      const x=(V.x*.5+.5)*w,y=(V.y*.5+.5)*h,a=r/(cam0.right-cam0.left)*w+4,b=r/(cam0.top-cam0.bottom)*h+4;R[0]=Math.min(R[0],x-a);R[1]=Math.min(R[1],y-b);R[2]=Math.max(R[2],x+a);R[3]=Math.max(R[3],y+b)});
    return all?null:[Math.max(0,Math.floor(R[0])),Math.max(0,Math.floor(R[1])),Math.min(w,Math.ceil(R[2])),Math.min(h,Math.ceil(R[3]))]}
  const join=(a,b)=>!a||!b?null:a[2]<=a[0]||a[3]<=a[1]?b:b[2]<=b[0]||b[3]<=b[1]?a:[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])];
  function sort(cam){pass++;let nw=0;scene.traverseVisible(o=>{if(!o.isMesh||!o.castShadow)return;let q=o._om;
      if(!q){q=o._om={m:o.matrixWorld.clone(),v:ver(o),k:o.isSkinnedMesh?2:pass===1?0:1,n:0,p:0,r:0,b:0,on:false};if(!Object.hasOwn(o,'onBeforeShadow'))o.onBeforeShadow=plain;if(!q.k)dirty=true}
      else if(q.k<2&&(!q.m.equals(o.matrixWorld)||q.v!==ver(o))){if(q.on)dirty=true;q.k=2}
      else if(q.k===2&&!o.isSkinnedMesh&&q.b<3){if(!q.m.equals(o.matrixWorld)||q.v!==ver(o)){q.m.copy(o.matrixWorld);q.v=ver(o);q.r=0}else if(++q.r>300){q.k=1;q.n=q.r=0;q.b++}} /* la va moure un esdeveniment i ja fa estona que no es mou: torna a ser quieta (3 cops com a molt) */
      else if(q.k===1&&++q.n>90)q.k=0; /* nova però quieta: entrarà a la guardada el proper cop que es refaci */
      q.p=pass;if(q.k===0&&!q.on)nw++;const on=q.k===0&&(q.on||dirty);if(on){if(!q.on){q.on=true;stat.push(o)}o.layers.mask=o.layers.mask&1|2}else{q.on=false;o.layers.mask=o.layers.mask&1|(!cull||o.isSkinnedMesh||cull(o,cam)?4:0)}});
    /* una de quieta que ja no hi és (amagada o treta): si torna, comptarà com de les que es mouen */
    let gone=false;for(const o of stat)if(o._om.on&&o._om.p!==pass){o._om.on=false;o._om.k=2;gone=true}if(gone||nw>11)dirty=true;
    if(dirty){stat=[];scene.traverseVisible(o=>{const q=o._om;if(!q||q.p!==pass||!o.castShadow)return;if(q.k===0){q.on=true;stat.push(o);o.layers.mask=o.layers.mask&1|2}})}}
  sm.render=function(L,S,cam){if(S!==scene||!sm.enabled||!sm.needsUpdate||!L.includes(light)||R0.getContext().isContextLost())return base.call(sm,L,S,cam);
    sort(cam);
    if(dirty||!still){dirty=false;was=null;if(redone)redone();cam0.layers.mask=2;base.call(sm,L,S,cam);
      if(!still){still=new THREE.WebGLRenderTarget(light.shadow.mapSize.x,light.shadow.mapSize.y);const d=light.shadow.map.depthTexture;still.depthTexture=new THREE.DepthTexture(still.width,still.height,d.type);still.depthTexture.format=d.format;R0.initRenderTarget(still)}
      const rt=R0.getRenderTarget();R0.setRenderTarget(still);copy(light.shadow.map,still);R0.setRenderTarget(rt);sm.needsUpdate=true}
    cam0.layers.mask=4;const c=R0.clear,z=zone(),q=join(z,was);was=z;zn=q;R0.clear=()=>copy(still,light.shadow.map,q);try{base.call(sm,L,S,cam)}finally{R0.clear=c}};
  return{redo(){dirty=true},off(){sm.render=base;if(still){still.depthTexture.dispose();still.dispose();still=null}},get info(){return{zona:zn,pass,quietes:stat.length}}}}
/* peces quietes que la muntanya tapa del tot: no es dibuixen. H(x,z)=alçada del terreny.
   Per a cada peça es miren 9 punts de dalt de tot de la seva capsa; si el terreny talla la línia fins a tots, no es pot veure */
function hill(root,H,skip){const THREE=window.THREE,L=[],bx=new THREE.Box3(),M=1.5;let cur=0,left=0,px=1e9,py=0,pz=0;
  root.updateMatrixWorld(true);root.traverse(o=>{if(!o.isMesh||o.isSkinnedMesh||!o.frustumCulled||skip(o))return;
    if(o.isInstancedMesh){o.computeBoundingBox();bx.copy(o.boundingBox)}else{if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();bx.copy(o.geometry.boundingBox)}bx.applyMatrix4(o.matrixWorld);
    if(bx.isEmpty()||bx.max.x-bx.min.x>260||bx.max.z-bx.min.z>260)return;const P=new Float32Array(18);let k=0;for(const[i,j]of[[1,1],[0,0],[2,2],[0,2],[2,0],[1,0],[0,1],[2,1],[1,2]]){P[k++]=bx.min.x+(bx.max.x-bx.min.x)*i/2;P[k++]=bx.min.z+(bx.max.z-bx.min.z)*j/2}
    L.push({o,P,y:bx.max.y+1,s:new Float32Array(9),hid:false,m:o.matrixWorld.clone()})});
  const show=(e,v)=>{e.hid=!v;e.o._oc=!v;seen(e.o)};
  const at=(e,i,s,m)=>{const x=px+(e.P[i*2]-px)*s,z=pz+(e.P[i*2+1]-pz)*s;return H(x,z)>py+(e.y-py)*s+m};
  const full=e=>{for(let i=0;i<9;i++){const d=Math.hypot(e.P[i*2]-px,e.P[i*2+1]-pz),st=Math.min(.2,5/Math.max(1,d));let ok=false;for(let s=st;s<1;s+=st)if(at(e,i,s,M)){e.s[i]=s;ok=true;break}if(!ok)return false}return true};
  const quick=e=>{for(let i=0;i<9;i++){const s=e.s[i];if(!at(e,i,s,.5)&&!at(e,i,s*.98,.5)&&!at(e,i,Math.min(1,s*1.02),.5))return false}return true};
  return{L,off(){for(const e of L)if(e.hid)show(e,true);px=1e9},
    step(c){if(Math.abs(c.x-px)+Math.abs(c.y-py)+Math.abs(c.z-pz)>.05){px=c.x;py=c.y;pz=c.z;left=L.length;for(const e of L)if(e.hid&&!quick(e))show(e,true)}
      for(let n=Math.min(left,60);n>0&&L.length;n--){left--;cur=(cur+1)%L.length;const e=L[cur];if(!e.m.equals(e.o.matrixWorld)){if(e.hid)show(e,true);L.splice(cur,1);continue}
        if(!e.hid&&full(e))show(e,false)}}}}
/* càmera quieta (daus, torns): es pregunta a la gràfica quines peces quietes no han deixat ni un píxel, i no es tornen a dibuixar fins que la càmera es mou.
   El que es mou es dibuixa al final en aquell fotograma: així mai no compta que un personatge o un dau tapi res */
function still(R0,scene,root,skip){const THREE=window.THREE,gl=R0.getContext(),AS=gl.ANY_SAMPLES_PASSED_CONSERVATIVE,p0=new THREE.Vector3(1e9,0,0),l0=new THREE.Vector3();let n=0,wait=null,hid=[];
  const clear=()=>{for(const e of hid){e.o._oq=false;seen(e.o)}hid=[];if(wait){wait.forEach(e=>gl.deleteQuery(e.q));wait=null}n=0};
  return{clear,get hid(){return hid.length},
    render(cam,pos,look){
      if(p0.distanceToSquared(pos)>.01||l0.distanceToSquared(look)>.01){p0.copy(pos);l0.copy(look);if(n||hid.length||wait)clear()}else n++;
      for(let i=hid.length;i--;){const e=hid[i];if(!e.m.equals(e.o.matrixWorld)){e.o._oq=false;e.o._nq=true;seen(e.o);hid.splice(i,1)}} /* una que es mou torna a sortir ella sola, i ja no s'amaga més */
      if(wait&&gl.getQueryParameter(wait[wait.length-1].q,gl.QUERY_RESULT_AVAILABLE)){const W=wait;wait=null;for(const e of W){if(!gl.getQueryParameter(e.q,gl.QUERY_RESULT)&&e.m.equals(e.o.matrixWorld)){e.o._oq=true;seen(e.o);hid.push(e)}gl.deleteQuery(e.q)}}
      if(n!==8){R0.render(scene,cam);return}
      const L=[],up=[];let cur=null;root.traverseVisible(o=>{if(!o.isMesh)return;const m=o._om;if(o.isSkinnedMesh||o._nq||m&&!m.on||skip(o)){o.renderOrder++;up.push(o);return}
        if(!o.frustumCulled||Array.isArray(o.material)||!(o.layers.mask&1))return;L.push([o,o.onBeforeRender,o.onAfterRender]);
        const b=o.onBeforeRender,a=o.onAfterRender;o.onBeforeRender=function(...x){b.apply(this,x);cur=gl.createQuery();gl.beginQuery(AS,cur)};o.onAfterRender=function(...x){gl.endQuery(AS);W.push({o,q:cur,m:o.matrixWorld.clone()});a.apply(this,x)}});
      const W=[];try{R0.render(scene,cam)}finally{for(const[o,b,a]of L){o.onBeforeRender=b;o.onAfterRender=a}for(const o of up)o.renderOrder--}
      if(W.length)wait=W}}}
/* vista general de l'illa: els trossos quiets que comparteixen material es dibuixen units, d'un sol cop per material (cada dibuix ocupa el processador, tingui la mida que tingui).
   De cada tros s'agafa la versió que ja es triaria des del punt de l'òrbita més proper (V), o sigui que la imatge és la mateixa. Les ombres les continuen fent els trossos */
async function far(list,V,k,br){const THREE=window.THREE,by=new Map(),out=[],v=new THREE.Vector3(),n3=new THREE.Matrix3();
  for(const o of list){const e=by.get(o.material);e?e.push(o):by.set(o.material,[o])}
  for(const[mat,L]of by){if(L.length<2)continue;const P=[],N=[],C=[],I=[];
    for(const o of L){await br();const g=o.geometry,M=o.matrixWorld,z=M.getMaxScaleOnAxis(),a=g.attributes,l=g.userData.lod;let s=0,n=g.index.count;if(!g.boundingSphere)g.computeBoundingSphere();
      if(l){v.copy(g.boundingSphere.center).applyMatrix4(M);const d=Math.max(1,Math.min(...V.map(q=>q.distanceTo(v)))-g.boundingSphere.radius*z);let i=l.length-1;while(i>0&&l[i].cell*k/d*z>PX)i--;s=l[i].s;n=l[i].n}
      n3.getNormalMatrix(M);const id=new Map(),ix=g.index.array;
      for(let j=s;j<s+n;j++){let q=id.get(ix[j]);if(q===undefined){id.set(ix[j],q=P.length/3);v.fromBufferAttribute(a.position,ix[j]).applyMatrix4(M);P.push(v.x,v.y,v.z);v.fromBufferAttribute(a.normal,ix[j]).applyMatrix3(n3).normalize();N.push(v.x,v.y,v.z);C.push(a.color.getX(ix[j]),a.color.getY(ix[j]),a.color.getZ(ix[j]))}I.push(q)}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);g.computeBoundingSphere();
    const m=new THREE.Mesh(g,mat);m.receiveShadow=true;m.matrixAutoUpdate=false;out.push([m,L])}
  return out}
/* capa 1 = la veu la càmera: fora si és massa petita (_ty) o la tapa la muntanya (_oc) o una altra peça (_oq), o si ara surt dins d'una peça unida (_fa) */
function seen(o){o.layers.mask=o.layers.mask&~1|(o._ty||o._oc||o._oq||o._fa?0:1)}
window.Lod={add,pack,hook,shadows,hill,still,seen,far};
})();
