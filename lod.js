/* SambaParty · peces lleugeres de lluny (rendiment)
   Cada peça gran guarda, al mateix índex, unes quantes versions amb menys triangles. A cada dibuix es tria la més senzilla
   que no es pot distingir de l'original des d'on és la càmera; les ombres fan servir la que ja en té prou per la seva nitidesa. */
(function(){
'use strict';
/* vores de les ombres: 4 lectures ben posades que fan un degradat net (Castaño, «Shadow Mapping Summary»). El filtre de three.js en feia 5 amb soroll i sinus a cada punt:
   costava el mateix i deixava gra a les vores */
{const K=window.THREE.ShaderChunk,k='shadowmap_pars_fragment',s=K[k],a=s.indexOf('vec2 texelSize = vec2( 1.0 ) / shadowMapSize;'),b=s.indexOf(') * 0.2;',a);
  if(a>0&&b>a)K[k]=s.slice(0,a)+`vec2 tx=1./shadowMapSize,uv=shadowCoord.xy*shadowMapSize+.5,bs=floor(uv),f=uv-bs,w0=3.-2.*f,w1=1.+2.*f,o0=(2.-f)/w0-1.,o1=f/w1+1.;bs=(bs-.5)*tx;o0*=tx;o1*=tx;float z=shadowCoord.z;
    shadow=(w0.x*w0.y*texture(shadowMap,vec3(bs+o0,z))+w1.x*w0.y*texture(shadowMap,vec3(bs+vec2(o1.x,o0.y),z))+w0.x*w1.y*texture(shadowMap,vec3(bs+vec2(o0.x,o1.y),z))+w1.x*w1.y*texture(shadowMap,vec3(bs+o1,z)))*.0625;`+s.slice(b+8)}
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
const C=()=>new THREE.Vector3();let v=null,s=null;const vw=new window.THREE.Vector4();
function before(R0,S,cam){const g=this.geometry,L=g.userData.lod,e=this.matrixWorld.elements,k=Math.hypot(e[0],e[1],e[2]);v=v||C();
  s=this.boundingSphere||g.boundingSphere;v.copy(s.center).applyMatrix4(this.matrixWorld);
  const d=Math.max(cam.near,v.distanceTo(cam.position)-(this.userData.lodC?0:s.radius*k)),px=cam.projectionMatrix.elements[5]*R0.getCurrentViewport(vw).w*.5/d*k; /* alçada de la finestra on es dibuixa: amb la pantalla partida és més petita */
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
  const copy=(from,to,q)=>{const w=light.shadow.mapSize.x,h=light.shadow.mapSize.y,Q=q||[[0,0,w,h]];gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fb(from));gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,fb(to));for(const[a,b,c,d]of Q)if(c>a&&d>b)gl.blitFramebuffer(a,b,c,d,a,b,c,d,gl.DEPTH_BUFFER_BIT,gl.NEAREST);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fb(to))};
  const ver=o=>(o.geometry.attributes.position.version||0)+(o.isInstancedMesh?o.instanceMatrix.version+o.count*1e4:0);
  /* el dibuix d'un material no canvia l'ombra (cap no és retallat): sense, la gràfica no n'ha de preparar una variant a mitja partida */
  const plain=(r,o,c,sc,g,d)=>{if(!d.alphaTest)d.map=null};
  /* tros del mapa on fan ombra les peces que es mouen (userData.zona: esfera que la conté, si la peça canvia de forma): només cal restaurar aquest i el de l'última vegada, no tot el mapa */
  const M4=new THREE.Matrix4(),V=new THREE.Vector3();let was=null;
  /* peça que sempre es dibuixa (frustumCulled=false) però que no canvia de forma: la seva esfera també val. Si els seus punts es mouen (més de 3 cops), no */
  const fixa=o=>{const g=o.geometry,p=g.attributes.position,q=g._zf||(g._zf={v:-1,n:0,s:null});if(g.morphAttributes.position||q.n>3)return null;if(q.v!==(p.version||0)){q.v=p.version||0;q.n++;const r=g.boundingSphere;g.computeBoundingSphere();q.s=g.boundingSphere;g.boundingSphere=r}return q.s};
  /* trossos separats: dos només s'ajunten si el rectangle que els conté a tots dos no és gaire més gran que ells (o si ja n'hi ha massa) */
  const ar=c=>(c[2]-c[0])*(c[3]-c[1]),uni=(a,b)=>[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])];
  function posa(R,c){for(;;){let k=-1,m=1e18;for(let i=0;i<R.length;i++){const u=uni(R[i],c),d=ar(u)-ar(R[i])-ar(c);if(d<m){m=d;k=i}}if(k<0||m>2e4&&R.length<8)break;c=uni(R[k],c);R.splice(k,1)}R.push(c)}
  function zone(){const w=light.shadow.mapSize.x,h=light.shadow.mapSize.y,R=[];M4.multiplyMatrices(cam0.projectionMatrix,cam0.matrixWorldInverse);let all=false;
    scene.traverseVisible(o=>{if(all||!o.isMesh||!o.castShadow||!(o.layers.mask&4))return;const f=!o.userData.zona&&!o.isInstancedMesh&&!o.frustumCulled&&!o.isSkinnedMesh?fixa(o):null;if(!o.userData.zona&&!f&&(o.isInstancedMesh||!o.frustumCulled)){all=true;return}
      const s=o.userData.zona||f||o.boundingSphere||o.geometry.boundingSphere||(o.geometry.computeBoundingSphere(),o.geometry.boundingSphere),r=s.radius*o.matrixWorld.getMaxScaleOnAxis()*1.15;V.copy(s.center).applyMatrix4(o.matrixWorld).applyMatrix4(M4);
      const x=(V.x*.5+.5)*w,y=(V.y*.5+.5)*h,a=r/(cam0.right-cam0.left)*w+4,b=r/(cam0.top-cam0.bottom)*h+4;const c=[Math.max(0,Math.floor(x-a)),Math.max(0,Math.floor(y-b)),Math.min(w,Math.ceil(x+a)),Math.min(h,Math.ceil(y+b))];if(c[2]>c[0]&&c[3]>c[1])posa(R,c)});
    return all?null:R}
  const join=(a,b)=>{if(!a||!b)return null;const R=a.slice();for(const c of b)posa(R,c);return R};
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
/* vista general de l'illa: els trossos quiets que comparteixen material es dibuixen units, d'un sol cop per material (cada dibuix ocupa el processador, tingui la mida que tingui).
   F (opcional): punts des d'on es mirarà; els triangles que queden d'esquena a tots no s'hi posen.
   De cada tros s'agafa la versió que ja es triaria des del punt de l'òrbita més proper (V), o sigui que la imatge és la mateixa. Les ombres les continuen fent els trossos */
async function far(list,V,k,br,F){const THREE=window.THREE,by=new Map(),out=[],v=new THREE.Vector3(),n3=new THREE.Matrix3();
  for(const o of list){const e=by.get(o.material);e?e.push(o):by.set(o.material,[o])}
  for(const[mat,L]of by){if(L.length<2)continue;const P=[],N=[],K=[],I=[];
    for(const o of L){await br();const g=o.geometry,M=o.matrixWorld,z=M.getMaxScaleOnAxis(),a=g.attributes,l=g.userData.lod;let s=0,n=g.index.count;if(!g.boundingSphere)g.computeBoundingSphere();
      if(l){v.copy(g.boundingSphere.center).applyMatrix4(M);const d=Math.max(1,Math.min(...V.map(q=>q.distanceTo(v)))-g.boundingSphere.radius*z);let i=l.length-1;while(i>0&&l[i].cell*k/d*z>PX*1.45)i--;s=l[i].s;n=l[i].n}
      n3.getNormalMatrix(M);const id=new Map(),ix=g.index.array;
      const W=[C(),C(),C()],nn=C(),e2=C(),keep=j=>{for(let q=0;q<3;q++)W[q].fromBufferAttribute(a.position,ix[j+q]).applyMatrix4(M);nn.subVectors(W[1],W[0]).cross(e2.subVectors(W[2],W[0])).normalize();if(mir)nn.negate();return F.some(p=>e2.subVectors(p,W[0]).dot(nn)>-.05)},mir=M.determinant()<0,cull=F&&mat.side===THREE.FrontSide;
      for(let j=s;j<s+n;j++){if(cull&&(j-s)%3===0&&!keep(j)){j+=2;continue}let q=id.get(ix[j]);if(q===undefined){id.set(ix[j],q=P.length/3);v.fromBufferAttribute(a.position,ix[j]).applyMatrix4(M);P.push(v.x,v.y,v.z);v.fromBufferAttribute(a.normal,ix[j]).applyMatrix3(n3).normalize();N.push(v.x,v.y,v.z);K.push(a.color.getX(ix[j]),a.color.getY(ix[j]),a.color.getZ(ix[j]))}I.push(q)}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(K,3));g.setIndex(I);g.computeBoundingSphere();
    const m=new THREE.Mesh(g,mat);m.receiveShadow=true;m.matrixAutoUpdate=false;out.push([m,L])}
  return out}
/* capa 1 = la veu la càmera: fora si és massa petita (_ty) o la tapa la muntanya (_oc), o si ara surt dins d'una peça unida (_fa), o no cal des de la sortida (_in) */
function seen(o){o.layers.mask=o.layers.mask&~1|(o._ty||o._oc||o._fa||o._in?0:1)}
/* quant triga la gràfica a dibuixar un fotograma, de debò (el processador a part): se'n mesura un de cada 10. null: el navegador no ho sap dir */
function meter(R){const gl=R.getContext(),X=gl.getExtension('EXT_disjoint_timer_query_webgl2');if(!X)return null;let n=0,cur=null,L=[],V=[];
  const take=()=>{while(L.length&&L[0].q.length&&L[0]!==cur&&gl.getQueryParameter(L[0].q[L[0].q.length-1],gl.QUERY_RESULT_AVAILABLE)){const f=L.shift(),bad=gl.getParameter(X.GPU_DISJOINT_EXT);let t=0;for(const q of f.q){t+=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6;gl.deleteQuery(q)}if(!bad&&f.ok){V.push(t);if(V.length>24)V.shift()}}};
  return{next(){cur=null;take();if(++n%10===0&&L.length<4&&!gl.isContextLost())L.push(cur={q:[],ok:n>30})}, /* els primers fotogrames pugen peces: no compten */
    run(f){if(!cur||cur.q.length>11)return f();const q=gl.createQuery();gl.beginQuery(X.TIME_ELAPSED_EXT,q);try{f()}finally{gl.endQuery(X.TIME_ELAPSED_EXT);cur.q.push(q)}},
    clear(){n=0;cur=null;for(const f of L)f.q.forEach(q=>gl.deleteQuery(q));L=[];V=[]},
    ms(){if(V.length<8)return null;const s=[...V].sort((a,b)=>a-b);return s[Math.floor(s.length*.8)]}}}
/* vores fines sense l'antialias de la gràfica (MSAA), que en un ordinador amb gràfics integrats costava tant com tota la resta del dibuix (13,7 -> 6,7 ms al tauler).
   Es dibuixa l'escena tal qual, es copia i un sol repàs (FXAA) suavitza només les vores: el que no és vora queda idèntic. El temps estalviat permet dibuixar amb més resolució.
   Amb la pantalla partida, el repàs es fa un sol cop, quan ja hi són tots els requadres */
function smooth(R){const THREE=window.THREE,draw=R.render,sz=new THREE.Vector2(),vp=new THREE.Vector4(),S=new THREE.Scene(),C=new THREE.OrthographicCamera(-1,1,1,-1,0,1),U={t:{value:null},p:{value:new THREE.Vector2()},esc:{value:1},nit:{value:.5},vor:{value:0},lim:{value:new THREE.Vector2(1,1)}};let tex=null,wait=false;
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
  const q=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:U,depthTest:false,depthWrite:false,toneMapped:false,fog:false,vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`uniform sampler2D t;uniform vec2 p,lim;uniform float esc,nit,vor;
    float L(vec2 u){return dot(textureLod(t,min(u,lim),0.).rgb,vec3(.299,.587,.114));}
    void main(){vec2 u=min(gl_FragCoord.xy*p*esc,lim);vec4 c=textureLod(t,u,0.);gl_FragColor=vec4(c.rgb,1.);float m=dot(c.rgb,vec3(.299,.587,.114));
      float n=L(u+vec2(0.,p.y)),s=L(u-vec2(0.,p.y)),e=L(u+vec2(p.x,0.)),w=L(u-vec2(p.x,0.)),hi=max(m,max(max(n,s),max(e,w))),lo=min(m,min(min(n,s),min(e,w))),r=hi-lo;
      if(r<max(.035,hi*.11)){/* textura, no vora: se li torna el detall fi que es perd en estirar la imatge (surt de les mateixes lectures, no costa res) */gl_FragColor.rgb+=(m-(n+s+e+w)*.25)*nit;return;}
      float nw=L(u+vec2(-p.x,p.y)),ne=L(u+p),sw=L(u-p),se=L(u+vec2(p.x,-p.y));
      float eh=abs(nw+sw-2.*w)+2.*abs(n+s-2.*m)+abs(ne+se-2.*e),ev=abs(nw+ne-2.*n)+2.*abs(w+e-2.*m)+abs(sw+se-2.*s);bool hz=eh>=ev;
      float a=hz?s:w,b=hz?n:e,ga=abs(a-m),gb=abs(b-m),st=hz?p.y:p.x,lm,gr;if(ga>=gb){st=-st;lm=.5*(a+m);gr=ga;}else{lm=.5*(b+m);gr=gb;}gr*=.25;
      vec2 v=u,d=hz?vec2(p.x,0.):vec2(0.,p.y);if(hz)v.y+=st*.5;else v.x+=st*.5;
      vec2 A=v-d,B=v+d;float da=L(A)-lm,db=L(B)-lm;bool fa=abs(da)>=gr,fb=abs(db)>=gr;float k=1.5;
      for(int i=0;i<9;i++){if(fa&&fb)break;if(!fa){A-=d*k;da=L(A)-lm;fa=abs(da)>=gr;}if(!fb){B+=d*k;db=L(B)-lm;fb=abs(db)>=gr;}k=i<3?1.5:i<6?2.:4.;}
      float xa=hz?u.x-A.x:u.y-A.y,xb=hz?B.x-u.x:B.y-u.y;bool na=xa<xb;float o=((na?da:db)<0.)!=(m-lm<0.)?.5-min(xa,xb)/(xa+xb):0.;
      float f=clamp(abs((2.*(n+s+e+w)+nw+ne+sw+se)/12.-m)/r,0.,1.);f=smoothstep(0.,1.,f);o=max(o,f*f*.35);
      if(hz)u.y+=o*st;else u.x+=o*st;/* estirada, la vora també queda tova: se li torna el contrast amb les lectures que ja hi ha, sense passar mai del més clar ni del més fosc dels veïns (cap ratlla blanca) */vec3 z=textureLod(t,min(u,lim),0.).rgb;float y=dot(z,vec3(.299,.587,.114));gl_FragColor=vec4(z+(clamp(y+(y-(n+s+e+w)*.25)*.9,lo,hi)-y)*vor,1.);}`}));
  q.frustumCulled=false;S.add(q);
  const pass=()=>{R.getDrawingBufferSize(sz);const w=Math.round(sz.x*R.base),h=Math.round(sz.y*R.base);/* només es copia el tros on hi ha escena */if(w<2||h<2)return;if(!tex||tex.image.width!==w||tex.image.height!==h){if(tex)tex.dispose();tex=new THREE.FramebufferTexture(w,h);tex.minFilter=tex.magFilter=THREE.LinearFilter;U.t.value=tex;U.p.value.set(1/w,1/h)}
    R.copyFramebufferToTexture(tex);const ac=R.autoClear;R.autoClear=false;try{draw.call(R,S,C)}finally{R.autoClear=ac}};
  /* R.base: mida fixa de l'escena respecte del llenç (el tauler: el llenç té la mida de la pantalla i l'escena, la del graó de nitidesa; així l'estira el repàs, que la deixa nítida, i no el navegador).
     R.esc < 1: l'escena es dibuixa en un tros del llenç i el repàs l'estira a mida plena. Es pot canviar a cada fotograma sense refer res (setPixelRatio sí que ho refà tot) */
  R.esc=R.base=1;
  R.render=function(s,c){const k=R.esc*R.base,z=k<1&&!R.getRenderTarget()&&!R.getScissorTest();U.esc.value=1;U.nit.value=.5;U.vor.value=0;U.lim.value.set(1,1);
    if(z){R.getViewport(vp);R.getDrawingBufferSize(sz);const w=Math.round(sz.x*k),h=Math.round(sz.y*k),q=R.getPixelRatio();R.setViewport(0,0,w/q,h/q);try{draw.call(R,s,c)}finally{R.setViewport(vp)}U.esc.value=w/sz.x;U.nit.value=.9;U.vor.value=1;U.lim.value.set((w-.5)/Math.round(sz.x*R.base),(h-.5)/Math.round(sz.y*R.base));return pass()}
    draw.call(R,s,c);if(R.getRenderTarget())return;if(!R.getScissorTest())return pass();if(wait)return;wait=true;
    queueMicrotask(()=>{wait=false;const on=R.getScissorTest();R.getViewport(vp);R.setScissorTest(false);R.setViewport(0,0,R.domElement.width/R.getPixelRatio(),R.domElement.height/R.getPixelRatio());pass();R.setScissorTest(on);R.setViewport(vp)})};
  return R}
/* nitidesa segons el moment (R.esc, vegeu smooth): si es perden dos fotogrames gairebé seguits, un 6 % menys; quan fa estona que va fi, torna a pujar de mica en mica.
   Si pujar fa perdre fotogrames, triga cada cop més a tornar-ho a provar. Si a baix de tot (70 %) gairebé cap fotograma no arriba a temps (r), el problema no és la gràfica: mida plena i no es toca en un minut (i cada cop més: una tele a 30 Hz mai no arribaria als 60) */
function ritme(R){let last=0,r=0,m=0,ok=0,cd=0,fins=0,puja=0,espera=1500,baix=0,cau=60000;return now=>{const g=now-last;last=now;if(g>1000){/* tornem d'un minijoc: l'escena és una altra, es torna a provar amb la imatge nítida */espera=1500;m=r=ok=baix=0;fins=0;cau=60000;R.esc=Math.max(R.esc,.88);return}if(g<=0||g>90)return;const mal=g>21.5;m=m*.94+(mal?1:0);r+=((mal?1:0)-r)*.02;ok=mal?0:ok+1;if(cd>0)cd--;
    if(m>1.5&&!cd&&now>fins){if(now-puja<1500)espera=Math.min(16000,espera*2);if(R.esc>.7){R.esc=Math.max(.7,R.esc-.06);m=0;cd=10;baix=0;fins=0}else if(r<.8){/* abaixar-la sí que hi ajuda: es queda a baix. Abans es rendia aquí i les primeres tirades de tothom anaven un minut a batzegades, a mida plena */baix=0;cd=30;m=0}else if(++baix>6){R.esc=1;fins=now+cau;cau*=4;baix=0}else{cd=30;m=0}}
    else if(R.esc<1&&ok>45&&ok*16>espera&&!cd){R.esc=Math.min(1,R.esc+.02);puja=now;cd=20}}}
/* pedra petita repetida centenars de cops i vista de lluny (2 o 3 píxels): amb una quarta part dels triangles es veu igual */
function lite(g){const n=g.attributes.position.count,ix=g.index?g.index.array:Uint32Array.from({length:n},(_,i)=>i);if(ix.length<180)return g;if(!g.boundingSphere)g.computeBoundingSphere();const o=reduce(g,ix,g.boundingSphere.radius*.75);if(o.length<36||o.length>ix.length*.6)return g;
  const q=new THREE.BufferGeometry();for(const k in g.attributes)q.setAttribute(k,g.attributes[k]);q.setIndex(o);q.boundingSphere=g.boundingSphere;return q}
window.Lod={ritme,lite,add,meter,smooth,pack,hook,shadows,hill,seen,far};
})();
