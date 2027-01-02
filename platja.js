/* SambaParty · la sala d'espera de la tele en 3D: platja, mar, palmeres i els jugadors drets a la sorra.
   Platja.start() → es prepara sense aturar la pàgina i, quan és a punt, tapa el dibuix pla de #isla (si la gràfica no pot, es queda el dibuix).
   Platja.sync(llista) → un ninot per jugador; el lloc surt de la seva fitxa (.slot), així els noms sempre queden als seus peus.
   Platja.hop(id) · Platja.gest(id,k): balls i reaccions (ball.js) · Platja.stop(). Només a la tele: el mòbil conserva el dibuix. */
(function(){
'use strict';
const T=()=>window.THREE,sin=Math.sin,cos=Math.cos,cl=(x,a,b)=>Math.max(a,Math.min(b,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const CAM=[0,3.95,13.2],FOV=30,LY=2.62; /* càmera i alçada on mira (a la fila dels jugadors, z=0) */
let R=null,S=null,C=null,cv=null,raf=0,sun=null,rit=null,on=false,dead=false,U=null,last=0,nl=0,tm=0;
let gulls=[],clouds=[],boat=null,rings=[],puffs=null,pufN=0;const PUF=[],MI=new Map();let list=[];

/* ---------- la costa: la mateixa fórmula aquí i a la gràfica. d>0, mar endins ---------- */
const costa=x=>-15.5-x*.13+1.1*sin(x*.16+.9)+.35*sin(x*.43);
const COSTA='float costa(float x){return -15.5-x*.13+1.1*sin(x*.16+.9)+.35*sin(x*.43);}float terra(float d){return d>0.?-min(3.,d*.1):1.3*(1.-exp(d*.07));}\n';
function alt(x,z){const d=costa(x)-z;if(d>0)return-Math.min(3,d*.1);
  const k=ss(3,8,-d);return 1.3*(1-Math.exp(d*.07))+k*(.11*sin(x*.55+z*.3)+.07*sin(x*.9-z*.8+2)+.05*sin(z*1.3+x*.2))+ss(8,15,Math.abs(x))*.7*k}

/* ---------- peces ---------- */
function sorra(){const THREE=T(),nx=150,nz=90,g=new THREE.PlaneGeometry(1,1,nx,nz),p=g.attributes.position,c=new Float32Array(p.count*3),a=new THREE.Color('#f7d28a'),b=new THREE.Color('#fbe2ab'),w=new THREE.Color('#c99a5b'),q=new THREE.Color();
  for(let j=0,i=0;j<=nz;j++)for(let k=0;k<=nx;k++,i++){const z=-27+38*j/nz,x=(k/nx-.5)*(j<nz/2?64:46),d=costa(x)-z;p.setXYZ(i,x,alt(x,z),z);
    q.copy(a).lerp(b,.5+.5*sin(x*.5+z*.7+sin(z*.4)*2));q.lerp(w,1-ss(.5,2.6,-d));c.set([q.r,q.g,q.b],i*3)}
  g.setAttribute('color',new THREE.BufferAttribute(c,3));g.computeVertexNormals();
  /* gra fi i ones del vent, perquè de prop no sembli plàstic */
  const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95});
  m.onBeforeCompile=s=>{s.vertexShader='varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;');
    s.fragmentShader='varying vec3 vP;float hh(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float gra=hh(floor(vP.xz*38.)),lluny=smoothstep(-3.,6.,vP.z);diffuseColor.rgb*=1.+(gra-.5)*.07*lluny;
      float ona=sin(vP.z*5.2+sin(vP.x*.9)*1.3+sin(vP.x*2.3+vP.z)*.5);diffuseColor.rgb*=1.+ona*.022*smoothstep(-10.,-3.,vP.z);`)};
  const o=new THREE.Mesh(g,m);o.receiveShadow=true;return o}

function mar(){const THREE=T(),nx=120,nz=110,g=new THREE.PlaneGeometry(1,1,nx,nz),p=g.attributes.position;
  for(let j=0,i=0;j<=nz;j++)for(let k=0;k<=nx;k++,i++){const t=j/nz,z=-9.5-32*t-420*Math.pow(t,5),x=(k/nx-.5)*(60+Math.max(0,-z-30)*1.5);p.setXYZ(i,x,0,z)}
  return new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:U,transparent:true,side:THREE.DoubleSide,
    vertexShader:COSTA+`uniform float t;varying vec3 vP;varying float vC;
    /* onada que arriba: una cresta que corre cap a la sorra i creix abans de trencar */
    void main(){vec3 p=position;float d=costa(p.x)-p.z;
      float f=d*.17+t*.16+.25*sin(p.x*.21+t*.1),w=fract(f),cr=exp(-pow((w-.5)*7.,2.))*smoothstep(.3,2.5,d)*(1.-smoothstep(8.,19.,d));vC=cr;
      float y=.07*sin(p.x*.5+t*1.1)*sin(p.z*.42+t*.8)+.05*sin(p.x*.23-p.z*.5+t*1.4);
      p.y=y*smoothstep(0.,5.,d)+cr*.34;p.y=max(p.y,terra(d)+.025);vP=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:COSTA+`uniform float t;uniform vec3 cA,cB,cC,cel;varying vec3 vP;varying float vC;
    float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
    float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
    void main(){float d=costa(vP.x)-vP.z,dist=length(cameraPosition-vP);vec2 q=vP.xz;
      /* la llengua d'aigua puja i baixa per la sorra */
      float sw=-.55+.75*sin(t*.55+sin(vP.x*.3)*.8)+.35*(n2(q*.8+t*.1)-.5),e=d-sw;if(e<0.)discard;
      vec3 c=mix(cA,cB,smoothstep(0.,9.,d));c=mix(c,cC,smoothstep(7.,70.,d));
      float a=n2(q*vec2(.9,1.7)+vec2(t*.25,t*.5)),b=n2(q*vec2(2.1,3.7)-vec2(t*.4,-t*.3)),lluny=exp(-dist*.012);
      vec3 N=normalize(vec3((a-.5)*.5*lluny,1.,(b-.5)*.7*lluny)),V=normalize(cameraPosition-vP);
      float F=.03+.6*pow(1.-max(0.,dot(N,V)),4.);c=mix(c,cel,F*.55);
      c*=.95+.13*smoothstep(.35,.8,a*.6+b*.4);
      /* llum que balla al fons, on hi ha poca aigua */
      float ca=1.-abs(n2(q*1.6+t*.35)-n2(q*1.6-t*.3+7.))*3.2;c+=vec3(.5,.55,.42)*pow(max(0.,ca),7.)*.34*(1.-smoothstep(1.,9.,d));
      /* espurnes de sol, mar endins */
      float g=n2(q*vec2(1.3,4.2)+vec2(t*.5,-t*.9))*n2(q*vec2(2.9,6.1)-vec2(t*.6,0.));c+=vec3(1.,.97,.85)*smoothstep(.6,.72,g)*.75*smoothstep(5.,16.,d)*exp(-dist*.016);
      /* escuma: a la vora, a la cresta i en vetes a darrere */
      float tr=n2(q*2.6+vec2(0.,t*.25)),bo=1.-smoothstep(.05,.42+.3*tr,e),cre=smoothstep(.62,.95,vC+(tr-.5)*.45);
      float ve=smoothstep(.55,.9,1.-abs(n2(q*1.3+vec2(t*.07,t*.16))-.5)*4.5)*(1.-smoothstep(.3,4.5,e))*.55;
      float fo=clamp(max(max(bo,cre),ve),0.,1.);c=mix(c,vec3(1.,.995,.97),fo);
      float al=mix(smoothstep(0.,4.,d+.6)*.5+.45,1.,fo);
      c=mix(c,cel,smoothstep(70.,430.,dist)*.8);gl_FragColor=vec4(c,al*smoothstep(0.,.05,e));
      #include <colorspace_fragment>
    }`}))}

function cel(){const THREE=T(),m=new THREE.Mesh(new THREE.SphereGeometry(480,24,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:U,
  vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform vec3 cel,dalt;varying vec3 vD;void main(){vec3 d=normalize(vD);float k=pow(clamp(d.y/.3,0.,1.),.7);vec3 c=mix(cel,dalt,k);
    c+=vec3(1.,.85,.55)*.34*pow(max(0.,dot(d,normalize(vec3(.42,.2,-1.)))),18.);gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }`}));m.renderOrder=-2;return m}

/* fulla de palmera: nervi corbat i folíols que pengen a banda i banda */
let FUL=null;
function fulla(){if(FUL)return FUL;const THREE=T(),p=[],c=[],ix=[],A=new THREE.Color('#2c8a3c'),B=new THREE.Color('#8fce4c'),q=new THREE.Color(),L=2.7,at=t=>[L*(t-.1*t*t*t),.95*sin(t*1.9)-t*t*1.5],
  V=(x,y,z,k)=>{q.copy(A).lerp(B,k);p.push(x,y,z);c.push(q.r,q.g,q.b);return p.length/3-1};
  for(let i=0;i<10;i++){const t=i/10,u=(i+1)/10,[x,y]=at(t),[X,Y]=at(u),w=.055*(1-t)+.012,W=.055*(1-u)+.012,a=V(x,y+.02,-w,.75),b=V(x,y+.02,w,.75),d=V(X,Y+.02,-W,.8),e=V(X,Y+.02,W,.8);ix.push(a,b,d,b,e,d)}
  const N=19;for(let i=0;i<N;i++)for(const s of[-1,1]){const t=.1+.9*i/(N-1),[x,y]=at(t),l=1.02*Math.pow(sin(Math.PI*Math.min(1,t*.8+.17)),.8)+.1,w=.11,f=.35+.6*t;
    const a=V(x-w,y,0,.1),b=V(x+w,y,0,.1),m1=V(x+l*.5*f-w*.8,y+.05-l*.09,s*l*.5,.35),m2=V(x+l*.5*f+w*.8,y+.05-l*.09,s*l*.5,.5),e=V(x+l*f*1.05,y-l*.42,s*l*.86,.95);ix.push(a,b,m1,b,m2,m1,m1,m2,e)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals();return FUL=g}
let FM=null;
function fullaMat(){if(FM)return FM;const THREE=T();FM=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.62});
  FM.onBeforeCompile=s=>{s.uniforms.t=U.t;s.vertexShader='uniform float t;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    {float k=position.x*position.x*.026,f=instanceMatrix[0][0]*7.+instanceMatrix[3][0];transformed.y+=k*sin(t*1.9+f);transformed.z+=k*.7*sin(t*1.3+f*1.7+position.x);transformed.y+=abs(position.z)*.05*sin(t*5.+position.x*4.+f);}`)};return FM}
function palmera(x,z,h,lx,lz,s,gir){const THREE=T(),{Part,tube,ball}=Fig.kit,g=new THREE.Group(),P=Part(),N=15,at=a=>[lx*Math.pow(a,1.7),h*a-.25,lz*Math.pow(a,1.7)];
  for(let i=0;i<N;i++){const a=i/N,b=(i+1.15)/N,r=.27-.11*a+(i?0:.1);P.add(tube([[...at(a),r*.8],[...at(b),r]],{seg:10,sub:1}),i%2?'#a87c50':'#bd9161')}
  const [tx,ty,tz]=at(1);for(let i=0;i<4;i++)P.add(ball(12,9),i%2?'#6e4326':'#87532e',[tx+cos(i*1.7+.4)*.27,ty-.12,tz+sin(i*1.7+.4)*.27],{s:[.2,.22,.2]});
  g.add(P.mesh());const cr=new THREE.Group(),n=15,I=new THREE.InstancedMesh(fulla(),fullaMat(),n),o=new THREE.Object3D();cr.position.set(tx,ty+.08,tz);
  for(let i=0;i<n;i++){const k=i%3;o.rotation.set(0,i*2.39996+gir,[.5,.08,-.3][k]+.1*sin(i*5.1),'YXZ');o.scale.setScalar([.86,1,.95][k]*(.95+.08*sin(i*3.3)));o.position.set(0,[.1,.03,-.06][k],0);o.updateMatrix();I.setMatrixAt(i,o.matrix)}
  I.castShadow=true;I.frustumCulled=false;cr.add(I);g.add(cr);g.position.set(x,alt(x,z),z);g.scale.setScalar(s);return g}

/* núvol: boles aplanades per sota */
function nuvol(x,y,z,s,k){const THREE=T(),{Part,ball}=Fig.kit,P=Part(),B=[[0,0,0,1.5],[1.5,-.25,.2,1.1],[-1.6,-.2,0,1.15],[2.6,-.55,0,.72],[-2.7,-.55,.1,.7],[.7,.75,-.1,1.05],[-.7,.55,.2,1]];
  B.forEach(([a,b,c,r],i)=>P.add(ball(18,12),'#ffffff',[a*(1+.12*sin(k*3+i)),b,c],{s:[r*1.08,r,r],flat:1}));const o=P.mesh(),p=o.geometry.attributes.position;
  for(let i=0;i<p.count;i++)if(p.getY(i)<-.75)p.setY(i,-.75+(p.getY(i)+.75)*.18);o.geometry.computeVertexNormals();
  o.material=new THREE.MeshLambertMaterial({color:0xffffff,emissive:0xa9c9e6,emissiveIntensity:.42,fog:false});o.castShadow=o.receiveShadow=false;o.position.set(x,y,z);o.scale.setScalar(s);clouds.push(o);return o}

/* l'illa del tauler, al fons: el volcà i turons verds */
function illa(){const THREE=T(),g=new THREE.PlaneGeometry(150,60,170,70);g.rotateX(-Math.PI/2);const p=g.attributes.position,c=new Float32Array(p.count*3),q=new THREE.Color(),V=new THREE.Color('#4f9e4a'),V2=new THREE.Color('#7cc05a'),Rk=new THREE.Color('#8b6f63'),Sa=new THREE.Color('#f1d79c'),La=new THREE.Color('#ff7a3c');
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),r=Math.hypot(x/68,z/26),n=sin(x*.19+1)*sin(z*.23)+.5*sin(x*.43+z*.3),b=ss(1,.55,r),dv=Math.hypot(x+6,z*1.15),v=27*Math.pow(Math.max(0,1-dv/34),1.55);
    let h=-2+b*(5+2.2*n+5*Math.exp(-(((x-38)/15)**2))+4*Math.exp(-(((x+44)/12)**2)))+v;const cr=dv<5;if(cr)h-=(5-dv)*.9;p.setY(i,h);
    q.copy(V).lerp(V2,.5+.5*sin(x*.3+z*.5));q.lerp(Sa,ss(2.6,1.1,h));q.lerp(Rk,ss(11,17,h+n));if(cr)q.lerp(La,.9);c.set([q.r,q.g,q.b],i*3)}
  g.setAttribute('color',new THREE.BufferAttribute(c,3));g.computeVertexNormals();const o=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}));o.position.set(14,0,-205);return o}

function veler(){const THREE=T(),{Part,loft,tube}=Fig.kit,P=Part();P.add(loft([[0,1,.35],[.35,1.5,.55],[.6,1.7,.62]],{seg:18}),(x,y)=>y>.42?'#ff5a5f':'#fffdf6');P.add(tube([[0,.5,0,.05],[0,4.2,0,.035]],{seg:6}),'#8a5a33');
  const tri=(a,b,c,b2)=>{const n=8,v=[],ix=[];for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){const u=i/n,w=j/n*(1-u),k=1-u-w;v.push(a[0]*k+b[0]*w+c[0]*u,a[1]*k+b[1]*w+c[1]*u,b2*4*w*(1-w)*(1-u))}for(let i=0;i<n;i++)for(let j=0;j<n;j++){const q=i*(n+1)+j;ix.push(q,q+1,q+n+1,q+1,q+n+2,q+n+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();return g};
  P.add(tri([.1,.95,0],[1.75,.95,0],[.05,4.1,0],.3),(x,y)=>y%1.05<.5?'#ffffff':'#ffb400');P.add(tri([-.1,1,0],[-1.35,.85,0],[-.05,3.6,0],.25),'#ffffff');
  const o=P.mesh();o.material=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.8});o.castShadow=o.receiveShadow=false;o.scale.setScalar(1.5);return o}

function gavina(i){const THREE=T(),{Part,loft,tube,ball}=Fig.kit,g=new THREE.Group(),P=Part();P.add(ball(12,9),'#ffffff',[0,0,0],{s:[.16,.15,.42]});P.add(ball(10,8),'#ffffff',[0,.07,.4],{s:.13});P.add(tube([[0,.06,.5,.045],[0,.03,.66,.01]],{seg:6}),'#ffa726');P.add(tube([[0,.02,-.35,.09],[0,.03,-.62,.12]],{seg:6,flat:.2}),'#e8eef2');g.add(P.mesh());
  const W=[-1,1].map(s=>{const a=new THREE.Group(),b=new THREE.Group(),w=(x0,x1,c0,c1,c,d)=>{const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute([s*x0,0,c0,s*x0,0,-c0,s*x1,0,c1-.08,s*x1,0,-c1-.08],3));const q=new THREE.Color(c),r=new THREE.Color(d);G.setAttribute('color',new THREE.Float32BufferAttribute([q,q,r,r].flatMap(k=>[k.r,k.g,k.b]),3));G.setIndex([0,1,2,1,3,2]);G.computeVertexNormals();return new THREE.Mesh(G,GM||(GM=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.9})))};
    a.add(w(.08,.62,.2,.17,'#ffffff','#eef3f6'));b.position.x=s*.62;b.position.z=-.08;b.add(w(0,.68,.17,.03,'#dfe8ee','#4a5560'));a.add(b);g.add(a);return{a,b,s}});g.scale.setScalar(.8);gulls.push({g,W,i});return g}
let GM=null;

/* quatre coses de platja: taules de surf, para-sol amb tovallola, pilota i estrelles */
function coses(){const THREE=T(),{Part,loft,tube,ball,block}=Fig.kit,g=new THREE.Group(),P=Part(),put=(x,z)=>[x,alt(x,z),z];
  /* taules de surf clavades a la sorra */
  const taula=(x,z,a,b,rz,h)=>{const L=[[-.35,.2],[.1,.33],[.9,.42],[1.7,.42],[2.4,.3],[2.85,.1],[2.93,.02]].map(([y,w])=>[y*h,w,.05]);P.add(loft(L,{seg:44,sub:8}),(X,Y)=>Math.abs(X)<.045?'#fffdf6':Y>1.35*h&&Y<1.75*h?b:a,put(x,z),{r:[-.16,-.25,rz]})};
  taula(7.25,-5.6,'#ff5a5f','#ffd23a',-.1,1);taula(8.15,-4.4,'#2ec4b6','#fffdf6',.12,.9);
  /* estrelles de mar i petxines */
  const est=(x,z,s,r,c)=>{const [a,b,d]=put(x,z);for(let i=0;i<5;i++){const k=r+i*TAU/5;P.add(tube([[0,0,0,.15*s],[cos(k)*.24*s,.01,sin(k)*.24*s,.105*s],[cos(k)*.46*s,0,sin(k)*.46*s,.035*s]],{seg:8,flat:.5}),c,[a,b+.03,d])}};
  est(-3.3,4.7,.62,.3,'#ff7a5c');est(6.6,3,.5,1.1,'#ff9a4c');
  for(const[x,z,c,s]of[[-.4,5.3,'#fff3e6',.11],[2.9,-5.4,'#ffc9b8',.15],[-2.2,-6.2,'#fff3e6',.14]]){const q=put(x,z);P.add(ball(12,8),c,[q[0],q[1]+.02,q[2]],{s:[s*1.2,s*.6,s]})}
  /* pilota */
  const B=new THREE.SphereGeometry(.42,36,20),CO=['#ff5a5f','#ffffff','#3a86ff','#ffffff','#ffd23a','#ffffff'];{const q=put(6.3,-7.4);P.add(B,(x,y,z)=>y>.39||y<-.39?'#ffffff':CO[Math.floor((Math.atan2(z,x)/TAU+1)%1*6)%6],[q[0],q[1]+.38,q[2]],{r:[.5,.3,.5]})}
  g.add(P.mesh());
  /* para-sol, i la tovallola a sota */
  const Q=Part(),n=8,v=[],q=put(5,-11.6),K=6,Mz=6;const paral=w=>{const p=[],ix=[];for(let r=0;r<=Mz;r++)for(let k=0;k<=n*K;k++){const a=k/(n*K)*TAU,t=r/Mz,f=Math.abs(sin(a*n/2)),Rr=1.75*sin(t*1.4)*(1-.04*t*(1-f));p.push(cos(a)*Rr,.85*cos(t*1.45)-(r===Mz?.12*f:0),sin(a)*Rr)}for(let r=0;r<Mz;r++)for(let k=0;k<n*K;k++)if(Math.floor(k/K)%2===w){const a=r*(n*K+1)+k,b=a+1,c=a+n*K+1,d=c+1;ix.push(a,b,c,b,d,c)}const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(p,3));G.setIndex(ix);G.computeVertexNormals();return G};
  for(const w of[0,1])Q.add(paral(w),w?'#fffdf6':'#ff5a5f',[q[0]+.33,q[1]+2.1,q[2]],{r:[.1,0,-.16]});Q.add(tube([[0,-.2,0,.05],[.2,1.3,0,.05],[.47,2.98,0,.04]],{seg:8}),'#f3ead8',q);Q.add(ball(8,6),'#ffd23a',[q[0]+.49,q[1]+3,q[2]],{s:.09});
  {const a=put(3.1,-11.2);for(let i=0;i<8;i++)Q.add(block(.28,.05,1.05,.02),i%2?'#fffdf6':'#2ec4b6',[a[0]-1+i*.28,a[1]+.05,a[2]])}
  const o=Q.mesh();o.material=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.85});g.add(o);return g}
const TAU=Math.PI*2;

function munta(){const THREE=T();
  U={t:{value:0},cA:{value:new THREE.Color('#7ff0dc')},cB:{value:new THREE.Color('#1fc3cf')},cC:{value:new THREE.Color('#0f7fc4')},cel:{value:new THREE.Color('#c9eefb')},dalt:{value:new THREE.Color('#3aa5ee')}};
  S=new THREE.Scene();S.fog=new THREE.Fog(0xbfe6f6,45,420);C=new THREE.PerspectiveCamera(FOV,16/9,.5,900);
  S.add(new THREE.HemisphereLight(0xc4ddff,0xe6bd84,1.6));sun=new THREE.DirectionalLight(0xffe9c4,3);sun.position.set(9,15,11);sun.target.position.set(0,0,-2);S.add(sun,sun.target);
  sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);Object.assign(sun.shadow.camera,{left:-15,right:15,top:11,bottom:-11,near:1,far:50});sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;sun.shadow.intensity=.8;
  S.add(cel(),illa(),sorra(),mar(),coses());
  S.add(palmera(8.9,-5.2,5.5,-1.35,.3,1.02,.2),palmera(11.6,-11.5,6.1,-1.5,.2,1.05,1.3),palmera(-9.9,-6.5,5.9,1.5,.2,1.08,2.1),palmera(-6.2,-11.6,5,.9,0,.95,.7));
  S.add(nuvol(-22,25,-150,3.5,1),nuvol(14,30,-160,4.3,2),nuvol(58,20,-170,3.3,3),nuvol(-62,19,-175,3.6,4));
  boat=veler();S.add(boat);for(let i=0;i<3;i++)S.add(gavina(i));
  /* lloc buit: un cèrcol dibuixat a la sorra */
  {const g=new THREE.TorusGeometry(.62,.055,8,40);g.rotateX(Math.PI/2);g.scale(1,.7,.72);const m=new THREE.MeshStandardMaterial({color:0xe3b56c,roughness:1});for(let i=0;i<6;i++){const o=new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=true;o.visible=false;rings.push(o);S.add(o)}}
  puffs=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),new THREE.MeshStandardMaterial({color:0xf3d193,roughness:1}),72);puffs.frustumCulled=false;const z=new THREE.Matrix4().makeScale(0,0,0);for(let i=0;i<72;i++){puffs.setMatrixAt(i,z);PUF.push(null)}S.add(puffs);
  /* l'ombra de les palmeres i les coses es guarda feta (les fulles es gronxen a la gràfica i no la refan): a cada fotograma només s'hi pinta la dels ninots */Lod.shadows(R,sun,S)}

/* ---------- els jugadors ---------- */
const V3=()=>new (T().Vector3)();let ray=null;
/* punt de la sorra que es veu en aquest lloc de la pantalla */
function sol(px,py){const o=ray||(ray={d:V3(),p:V3()});o.d.set(px/innerWidth*2-1,1-py/innerHeight*2,.5).unproject(C).sub(C.position).normalize();if(o.d.y>-.02)o.d.y=-.02;let h=.7;for(let i=0;i<4;i++){const k=(C.position.y-h)/-o.d.y;o.p.copy(C.position).addScaledVector(o.d,k);o.p.z=Math.max(-9,o.p.z);h=alt(o.p.x,o.p.z)}o.p.y=h;return o.p}
function enfoca(t){const a=sin(t*.13)*.45;C.position.set(CAM[0]+a,CAM[1],CAM[2]);C.lookAt(a*.03,LY,0);C.updateMatrixWorld()}
/* cada ninot, als peus de la seva fitxa i amb la mida que hi tenia el dibuix */
function llocs(){if(!on||!C)return;const E=[...document.querySelectorAll('#slots>.slot')];if(!E.length||!E[0].offsetWidth)return;enfoca(0);const H=Math.max(150,Math.min(innerHeight*.38,innerWidth*.18,440)),tt=Math.tan(FOV*Math.PI/360)*2;
  const f=C.getWorldDirection(V3());let sc=0;const L=E.map(e=>{const r=e.getBoundingClientRect(),p=sol(r.left+r.width/2,r.bottom-parseFloat(getComputedStyle(e).paddingBottom)-H*.03).clone(),d=p.clone().sub(C.position).dot(f);sc=Math.max(sc,0)||H*tt*d/innerHeight/2.94;return{e,p}});
  L.forEach(({e,p},i)=>{const m=MI.get(e.dataset.id);if(m){m.p.copy(p);m.sc=sc}if(rings[i]){rings[i].visible=!m;rings[i].position.copy(p);rings[i].position.y+=.045;rings[i].scale.setScalar(sc)}})}
function treu(id){const m=MI.get(id);if(!m)return;MI.delete(id);S.remove(m.m.root)}
/* l'ombra d'un ninot surt d'una versió amb menys triangles (lod.js la tria per la mida del camp de llum; aquí se li'n diu un de més ample) */
const AMPLE={left:-38,right:38};function ombra(q){if(!q.isMesh)return;q.castShadow=true;if(q.isSkinnedMesh&&Object.hasOwn(q,'onBeforeShadow')){const f=q.onBeforeShadow;q.onBeforeShadow=function(a,b,c,d,...e){f.call(this,a,b,c,AMPLE,...e)}}}
function sync(L){list=L;if(!on)return;const ids=new Set(L.map(x=>x.id));for(const id of[...MI.keys()])if(!ids.has(id))treu(id);
  for(const x of L){const ch=CHARS.find(c=>c.id===x.char);let m=MI.get(x.id);if(!ch){continue}const k=Mii3D.key(ch);
    if(!m||m.k!==k){const o=Mii3D.make(ch);o.root.traverse(ombra);if(m){S.remove(m.m.root);m.m=o;m.k=k;m.ball=null;m.h=Math.max(m.h,m.cau?0:.001);if(!m.cau)m.v=2.2}
      else{m={m:o,k,p:V3(),sc:1,h:11,v:-3,cau:1,q:0,qv:0,f:Math.random()*9,mira:0,mi:0};MI.set(x.id,m);/* els altres es giren a mirar qui arriba */for(const q of MI.values())if(q!==m)q.mi=tm+2,q.a=m}S.add(o.root)}
    m.on=x.on}
  llocs()}
function hop(id){const m=MI.get(id);if(m&&!m.cau&&m.h<=0){m.v=4.6;m.h=.001}}
function pols(p,s){for(let i=0;i<12;i++){const a=i/12*TAU+Math.random()*.4;PUF[pufN]={x:p.x+cos(a)*.3*s,y:p.y+.05,z:p.z+sin(a)*.22*s,vx:cos(a)*(1.3+Math.random()),vy:1.2+Math.random()*1.3,vz:sin(a)*(.9+Math.random()*.6),r:(.09+Math.random()*.1)*s,u:0};pufN=(pufN+1)%72}}
let M4=null;
function ninots(dt,t){for(const m of MI.values()){const g=m.m.root,y0=m.h;
    if(m.h>0||m.v>0){m.v-=(m.cau?30:16)*dt;m.h+=m.v*dt;if(m.h<=0){m.h=0;m.qv=m.cau?-7:-2.6;m.v=0;if(m.cau){m.cau=0;pols(m.p,m.sc)}}}
    /* molla: s'aixafa en tocar terra i torna */
    m.qv+=(-210*m.q-15*m.qv)*dt;m.q=cl(m.q+m.qv*dt,-.35,.3);
    g.position.copy(m.p);g.scale.setScalar(m.sc);g.rotation.y=Math.atan2(C.position.x-m.p.x,C.position.z-m.p.z)*.75;
    const q=m.h>0?cl(Math.abs(m.v)*.008,0,.1):m.q;m.m.lift.position.y=0;m.m.spr.air=m.h>.05?1:0;const ob=m.ball&&m.ball.d;if(!ob)m.m.spr.material.map=m.on?(m.h>.05?'win':''):'sad';
    const w=tm<m.mi&&m.a?cl((m.a.p.x-m.p.x)*.3,-.85,.85):.14*sin(t*.45+m.f);m.mira+=(w-m.mira)*Math.min(1,dt*6);m.m.spr.look=ob?0:m.mira;
    if(ob)Ball.salaTic(m.ball,dt);m.m.anim(t+m.f,0);
    g.position.y=m.p.y+m.h;if(!ob){const b=1+.008*sin(t*2.3+m.f);const sq=m.m.lift.children[0];sq.scale.set(1-q*.55,(1+q)*b,1-q*.55)}}
  M4=M4||new (T().Matrix4)();let viu=0;PUF.forEach((p,i)=>{if(!p)return;viu=1;p.u+=dt;const k=p.u/.55;if(k>=1){PUF[i]=null;M4.makeScale(0,0,0)}else{p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=p.vy*dt;p.vy-=5*dt;const r=p.r*(1-k*k);M4.makeScale(r,r,r);M4.setPosition(p.x,p.y,p.z)}puffs.setMatrixAt(i,M4)});if(viu)puffs.instanceMatrix.needsUpdate=true}

/* ---------- fotograma ---------- */
function mida(){const w=innerWidth,h=innerHeight;if(cv._k===w+'|'+h)return;cv._k=w+'|'+h;R.setPixelRatio(Math.min(devicePixelRatio||1,Math.sqrt(2.1e6/(w*h))));R.setSize(w,h,false);C.aspect=w/h;C.updateProjectionMatrix();llocs()}
function mou(dt,t){U.t.value=t;
  clouds.forEach((c,i)=>{c.position.x+=dt*(.35+i*.08);if(c.position.x>85)c.position.x=-85});
  {const x=((t*.55+34)%96)-48;boat.position.set(x,.1+.1*sin(t*1.1),-62);boat.rotation.set(.03*sin(t*.9),-.25,.06*sin(t*.8))}
  gulls.forEach(({g,W,i})=>{const a=t*(.2+.03*i)+i*2.3,r=8+i*2.6;g.position.set(3+cos(a)*r,8.6+i*.7+.4*sin(t*.6+i),-20+sin(a)*r*.45);g.rotation.set(0,Math.atan2(-sin(a)*r,cos(a)*r*.45),0);g.rotation.z=.28;
    const pl=ss(-.2,.5,sin(t*.5+i*2)),f=sin(t*8.5+i)*pl;W.forEach(({a,b,s})=>{a.rotation.z=s*(.16+.5*f);b.rotation.z=s*(-.2+.45*sin(t*8.5+i-.9)*pl)})})}
function frame(now){raf=requestAnimationFrame(frame);if(!cv.isConnected){stop();return}
  /* tapat per la partida, o el tauler es mesura la nitidesa: no es dibuixa */
  if(!cv.offsetWidth||window.Board3D&&Board3D.mesura){last=0;return}
  const dt=last?Math.min(.05,(now-last)/1000):.016;last=now;tm+=dt;rit(now);mida();if(now>nl){nl=now+500;llocs()}
  const bx=document.querySelector('#tv .beach'),v=!bx||!bx.hidden;for(const m of MI.values())m.m.root.visible=v;if(!v)rings.forEach(r=>r.visible=false);
  mou(dt,tm);enfoca(tm);ninots(dt,tm);pinta()}
function pinta(){R.shadowMap.needsUpdate=true;R.render(S,C)}
async function start(){if(cv||dead||!T()||innerWidth<=760)return;const box=document.getElementById('isla');if(!box)return;
  try{const THREE=T();cv=document.createElement('canvas');cv.id='platCv';R=Lod.smooth(new THREE.WebGLRenderer({canvas:cv,antialias:false,powerPreference:'high-performance'}));R.debug.checkShaderErrors=false;R.toneMapping=THREE.NeutralToneMapping;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;R.shadowMap.autoUpdate=false;rit=Lod.ritme(R);
    cv.addEventListener('webglcontextlost',()=>{if(!dead)stop(1)});munta();box.append(cv);mida();enfoca(0);await R.compileAsync(S,C);if(dead)return;
    mou(0,0);pinta();on=true;box.classList.add('d3');document.getElementById('tv').classList.add('d3');if(window.renderTV)renderTV();raf=requestAnimationFrame(frame)}
  catch(e){console.warn(e);stop(1)}}
/* torna: la gràfica ha fallat i la sala continua amb el dibuix de sempre */
function stop(torna){if(dead)return;dead=true;on=false;cancelAnimationFrame(raf);for(const s of['isla','tv']){const e=document.getElementById(s);if(e&&torna)e.classList.remove('d3')}
  if(cv)cv.remove();MI.clear();if(R){R.dispose();R.forceContextLoss()}R=S=C=cv=FUL=FM=GM=null;if(torna&&window.renderTV)renderTV()}
/* balls i reaccions: el ninot de la sorra mateix */
function gest(id,d){const m=MI.get(id);if(!m)return;if(m.cau)return;m.ball=Ball.salaFa(m.m,m.ball,d)}
window.Platja={start,stop,sync,hop,gest,get on(){return on}};
})();
