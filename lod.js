/* SambaParty · peces lleugeres de lluny (rendiment)
   Cada peça gran guarda, al mateix índex, unes quantes versions amb menys triangles. A cada dibuix es tria la més senzilla
   que no es pot distingir de l'original des d'on és la càmera; les ombres fan servir la que ja en té prou per la seva nitidesa. */
(function(){
'use strict';
const PX=2.4; /* error permès, en píxels de pantalla: per sota d'això no es nota */
/* ajunta els punts que cauen al mateix dau d'espai (i miren cap al mateix costat i tenen el mateix color) i treu els triangles que queden plans */
function reduce(g,ix,cell){
  const p=g.attributes.position.array,n=g.attributes.normal&&g.attributes.normal.array,c=g.attributes.color,b=g.attributes.skinIndex,ca=c&&c.array,cs=c&&c.itemSize;
  let ax=1e9,ay=1e9,az=1e9;for(let i=0;i<p.length;i+=3){if(p[i]<ax)ax=p[i];if(p[i+1]<ay)ay=p[i+1];if(p[i+2]<az)az=p[i+2]}
  const rep=new Int32Array(p.length/3).fill(-1),M=new Map(),k=1/cell,q=v=>v<0?0:v>1?7:Math.floor(v*7.99);
  const of=v=>{let r=rep[v];if(r>=0)return r;const i=v*3;
    let h=(Math.floor((p[i]-ax)*k)*2048+Math.floor((p[i+1]-ay)*k))*2048+Math.floor((p[i+2]-az)*k);
    h=h*27+(n?(Math.round(n[i])+1)*9+(Math.round(n[i+1])+1)*3+Math.round(n[i+2])+1:0);
    h=h*64+(ca?(q(ca[v*cs])>>1)*16+(q(ca[v*cs+1])>>1)*4+(q(ca[v*cs+2])>>1):0);
    if(b)h=h+'_'+b.array[v*4];
    r=M.get(h);if(r===undefined)M.set(h,r=v);return rep[v]=r};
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
function shade(R0,o,cam,sc){const g=this.geometry,L=g.userData.lod,e=this.matrixWorld.elements,k=Math.hypot(e[0],e[1],e[2]),tx=(sc.right-sc.left)/3072*3.2/k;
  let i=L.length-1;while(i>0&&L[i].cell>tx)i--;at(g,L[i])}
function hook(m){m.onBeforeRender=before;m.onBeforeShadow=shade}
/* cells: mides de dau, en unitats de la mateixa peça */
function add(m,cells){const g=m.geometry;
  if(!g.userData.lod){const n=g.attributes.position.count;let ix=g.index?g.index.array:null;if(!ix){ix=new Uint32Array(n);for(let i=0;i<n;i++)ix[i]=i}
    if(!g.boundingSphere)g.computeBoundingSphere();
    const L=[];let last=ix.length;for(const c of cells){const r=reduce(g,ix,c);if(r.length<last*.78){L.push([c,r]);last=r.length}}
    if(!L.length)return;pack(g,ix,L)}
  hook(m)}
window.Lod={add,pack,hook};
})();
