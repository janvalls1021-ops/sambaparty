/* SambaParty · balls i reaccions a la sala d'espera
   El mòbil envia {t:'emo',k}; la tele posa el ninot 3D al lloc de la seva foto mentre dura el gest. Tot és 3D (three.js): cap emoji.
   Cada gest: {n: nom, d: durada, r: segons reals si s'ha d'accelerar, ic: segon de la miniatura del mòbil, so: [[segon, so, k]…], f(c,u,D,b)}. u = segons que fa, b = pulsacions (els balls segueixen la cançó de la sala).
   f només depèn de u i b: així la miniatura del mòbil és el mateix gest, aturat.
   c.A braç (x endavant en negatiu, out cap enfora: 0 avall, 3 amunt, llargada), c.L cama, c.jump, c.squash, c.turn, c.head, c.big (mida del cap), c.cara ('win' | 'sad' | '')
   c.P(peça,i,x,y,z,mida,rx,ry,rz) posa una peça 3D aquest fotograma; les que no es posen no surten. Terra = 0, cap = c.hy, boca = c.my */
(function(){
const T=()=>window.THREE,PI=Math.PI,TAU=PI*2,S=Math.sin,C=Math.cos,ab=Math.abs,fl=Math.floor;
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),sm=x=>{x=cl(x);return x*x*(3-2*x)},lp=(a,b,k)=>a+(b-a)*k,fr=x=>x-fl(x);
/* arc 0→1→0 entre a i b · tram suau entre a i b · molla que passa de llarg i s'hi queda · soroll fix */
const arc=(u,a,b)=>u<=a||u>=b?0:S((u-a)/(b-a)*PI),tr=(u,a,b)=>sm((u-a)/(b-a)),spr=x=>x<=0?0:1-Math.exp(-6*x)*C(13*x),rn=i=>fr(S(i*91.7+3.1)*4375.5);
const kf=(u,L)=>{if(u<=L[0][0])return L[0][1];for(let i=1;i<L.length;i++)if(u<L[i][0])return lp(L[i-1][1],L[i][1],sm((u-L[i-1][0])/(L[i][0]-L[i-1][0])));return L[L.length-1][1]};
/* passa de cop a la postura de cada pulsació i hi rebota una mica */
const pas=(b,P)=>{const i=fl(b),k=spr(fr(b)*1.1),p=P[Math.max(0,i-1)%P.length],q=P[i%P.length];return q.map((x,j)=>lp(i?p[j]:0,x,k))};

/* ---------- peces 3D ---------- */
const MATS={};const M=(k,o)=>MATS[k]||(MATS[k]=new (T().MeshStandardMaterial)(Object.assign({vertexColors:true,roughness:.35},o)));
const COL=['#ff5a5f','#ffb400','#2ec4b6','#7b61ff','#ff6fb0','#3a86ff'];
function ext(sh,d,b){return new (T().ExtrudeGeometry)(sh,{depth:d,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:4,curveSegments:14}).translate(0,0,-d/2)}
const PECES={
  cor(){const s=new (T().Shape)(),r=.42;s.moveTo(0,-r);s.bezierCurveTo(-r*1.9,r*.15,-r*1.05,r*1.35,0,r*.5);s.bezierCurveTo(r*1.05,r*1.35,r*1.9,r*.15,0,-r);return Fig.kit.Part().add(ext(s,.1,.13),'#ff2f6d').add(Fig.kit.ball(12,8),'#ffd3e0',[-.3,.2,.19],{s:[.09,.06,.03],r:[0,0,.7],flat:1})},
  llavis(){const {Part,tube}=Fig.kit,R='#e8174e';return Part().add(tube([[-.5,0,0,.02],[-.3,.13,.09,.1],[-.1,.2,.13,.11],[0,.15,.14,.1],[.1,.2,.13,.11],[.3,.13,.09,.1],[.5,0,0,.02]],{seg:12}),R).add(tube([[-.5,0,0,.02],[-.28,-.13,.09,.12],[0,-.2,.14,.15],[.28,-.13,.09,.12],[.5,0,0,.02]],{seg:12}),'#ff3568')},
  gota(){return Fig.kit.Part().add(Fig.kit.loft([[-.1,.01,.01],[-.08,.06,.06],[-.02,.09,.09],[.05,.065,.065],[.14,.018,.018],[.18,.002,.002]],{seg:14}),'#4fb9ff',[0,0,0],{flat:1})},
  bassal(){const p=Fig.kit.Part(),b=Fig.kit.ball;for(const [x,z,r] of[[0,0,.8],[.65,.15,.42],[-.62,.2,.45],[.25,.45,.4],[-.3,-.3,.5]])p.add(b(24,8),'#5cc3ff',[x,.01,z],{s:[r,.025,r*.7],flat:1});return p},
  nuvol(){const p=Fig.kit.Part();[[0,0,0,.3],[.27,.03,.05,.22],[-.26,-.02,.04,.23],[.08,.2,0,.23],[-.12,.16,.08,.2],[.1,-.15,.1,.2]].forEach(q=>p.add(Fig.kit.ball(16,12),'#ffffff',q.slice(0,3),{s:q[3]}));return p},
  pudor(){const p=Fig.kit.Part();[[0,0,0,.3,'#9ccb3b'],[.27,.03,.05,.22,'#b5dc55'],[-.26,-.02,.04,.23,'#8dbb30'],[.08,.2,0,.23,'#b5dc55'],[-.12,.16,.08,.2,'#a6d146'],[.1,-.15,.1,.2,'#8dbb30']].forEach(q=>p.add(Fig.kit.ball(16,12),q[4],q.slice(0,3),{s:q[3]}));return p},
  estrella(){const s=new (T().Shape)();for(let k=0;k<10;k++){const a=k/10*TAU+PI/2,r=k%2?.13:.28;s[k?'lineTo':'moveTo'](C(a)*r,S(a)*r)}s.closePath();return Fig.kit.Part().add(ext(s,.05,.04),'#ffd02e')},
  exclam(){const {Part,loft,ball}=Fig.kit;return Part().add(loft([[-.12,.07,.07],[-.1,.1,.1],[.5,.2,.2],[.62,.17,.17],[.66,.05,.05]],{seg:22}),'#ff3b3b').add(ball(18,14),'#ff3b3b',[0,-.36,0],{s:.13})},
  onda(){return Fig.kit.Part().add(Fig.kit.ring(1,.035,48),'#ffffff',[0,0,0],{r:[PI/2,0,0],flat:1})},
  flama(){const {Part,tube}=Fig.kit,f=(k,c,z)=>[tube([[0,-.05*k,z,.05*k],[0,.12*k,z,.2*k],[.03*k,.36*k,z,.14*k],[-.04*k,.6*k,z,.05*k],[.03*k,.8*k,z,.004]],{seg:14}),c];const p=Part();for(const [k,c,z] of[[1,'#ff5a1f',0],[.68,'#ffae1f',.1],[.4,'#fff0a0',.17]])p.add(...f(k,c,z),[0,0,0],{flat:1});return p},
  nota(){const {Part,tube,ball}=Fig.kit,c='#ffffff';return Part().add(ball(14,10),c,[-.16,-.2,0],{s:[.12,.09,.07],r:[0,0,.4],flat:1}).add(ball(14,10),c,[.18,-.13,0],{s:[.12,.09,.07],r:[0,0,.4],flat:1}).add(tube([[-.06,-.18,0,.025],[-.06,.22,0,.025]],{seg:8,sub:1}),c,[0,0,0],{flat:1}).add(tube([[.28,-.11,0,.025],[.28,.3,0,.025]],{seg:8,sub:1}),c,[0,0,0],{flat:1}).add(tube([[-.07,.2,0,.055],[.29,.28,0,.055]],{seg:8,sub:1}),c,[0,0,0],{flat:1})},
  /* rajola de llum, bola de miralls i focus */
  rajola(){return Fig.kit.Part().add(Fig.kit.block(.56,.05,.56,.03),'#ffffff',[0,0,0],{flat:1})},
  miralls(){const p=Fig.kit.Part(),b=Fig.kit.block;p.add(Fig.kit.ball(28,20),'#7d8aa0',[0,0,0],{s:.4});for(let i=1;i<9;i++){const f=i/9*PI,n=Math.max(4,Math.round(S(f)*18));for(let j=0;j<n;j++){const a=j/n*TAU;p.add(b(.115,.115,.02,.004),['#ffffff','#cfe3ff','#aebfd8','#ffe9f4'][(i*3+j*5)%4],[S(f)*S(a)*.41,C(f)*.41,S(f)*C(a)*.41],{r:[0,a,0],flat:1})}}return p.add(Fig.kit.tube([[0,.4,0,.02],[0,4,0,.02]],{seg:6,sub:1}),'#5b6577')},
  /* ventall de plomes de samba */
  plomes(){const p=Fig.kit.Part();for(let k=0;k<13;k++){const a=(k/12-.5)*3,l=1.15+.3*C(a*.9)+(k%2?.0:.14),q=[0,.3,.62,.88,1].map((t,i)=>[S(a)*l*t,C(a)*l*t,-.03*k%.1-i*.02,[.03,.1,.17,.12,.01][i]]),c=COL[k%6];p.add(Fig.kit.tube(q,{seg:10,flat:.28}),c).add(Fig.kit.ball(12,8),'#fff3c0',[S(a)*l*.8,C(a)*l*.8,.03],{s:[.07,.07,.03],flat:1})}return p.add(Fig.kit.ball(20,14),'#ffcf45',[0,0,0],{s:[.3,.24,.1]})},
  clau(){const {Part,tube,ring}=Fig.kit,G='#ffc53a';return Part().add(tube([[0,-.25,0,.05],[0,.12,0,.05]],{seg:12,sub:1}),G).add(ring(.17,.06,24),G,[-.19,.26,0]).add(ring(.17,.06,24),G,[.19,.26,0])},
  llamp(){const s=new (T().Shape)();[[.05,.3],[-.14,-.03],[-.01,-.03],[-.07,-.32],[.15,.05],[.02,.05],[.12,.3]].forEach((q,i)=>s[i?'lineTo':'moveTo'](...q));s.closePath();return Fig.kit.Part().add(ext(s,.03,.02),'#ffe23a',[0,0,0],{flat:1})},
  ou(){return Fig.kit.Part().add(Fig.kit.loft([[0,.02,.02],[.03,.15,.15],[.15,.22,.22],[.3,.19,.19],[.42,.09,.09],[.46,.01,.01]],{seg:24}),'#fff4e0')},
  closca(){return Fig.kit.Part().add(Fig.kit.loft([[0,.02,.02],[.03,.15,.15],[.13,.215,.215],[.18,.22,.22]],{seg:20,mod:(a,k)=>k>.85?1+.09*S(a*9):1}),'#fff4e0')},
  pollet(){const {Part,ball,tube}=Fig.kit,Y='#ffd83a',p=Part().add(ball(22,16),Y,[0,.14,0],{s:[.17,.15,.16]}).add(ball(22,16),Y,[0,.33,.02],{s:.125}).add(tube([[0,.32,.13,.04],[0,.31,.22,.003]],{seg:8}),'#ff8a1f');for(const s of[-1,1])p.add(ball(8,6),'#1a1210',[s*.05,.36,.125],{s:.02,flat:1}).add(ball(12,8),'#ffc21f',[s*.165,.16,0],{s:[.04,.08,.1]});return p},
  ploma(){return Fig.kit.Part().add(Fig.kit.tube([[0,-.16,0,.008],[.02,-.05,0,.05],[.0,.08,0,.055],[-.02,.17,0,.004]],{seg:8,flat:.25}),'#ffffff')}
};
const GEO={};
/* el color blanc de la peça es pot tenyir (núvols, notes, rajoles, ones) */
function peca(n,col,llum){const k=n.split(':')[0];if(!GEO[k]){const m=PECES[k]().mesh();GEO[k]=m.geometry}
  const m=new (T().Mesh)(GEO[k],M(n+(col||'')+(llum?'l':''),Object.assign({color:col||'#ffffff'},llum?{emissive:col||'#ffffff',emissiveIntensity:.35}:null,k==='bassal'?{transparent:true,opacity:.8,depthWrite:false}:null,k==='onda'?{transparent:true,opacity:.75,depthWrite:false}:null)));return m}
function feix(col){const g=GEO.feix||(GEO.feix=new (T().ConeGeometry)(.55,4,24,1,true).translate(0,-2,0)),k='feix'+col;
  return new (T().Mesh)(g,MATS[k]||(MATS[k]=new (T().MeshBasicMaterial)({color:col,transparent:true,opacity:.2,depthWrite:false,side:2,blending:T().AdditiveBlending})))}

/* efectes que fan servir uns quants gestos */
const F={
  /* ona a terra: neix a t0 i s'obre */
  onda(c,i,u,t0,r=1.3,x=0,col){const k=(u-t0)/.5;if(k<=0||k>=1)return;const e=1-(1-k)**2,m=c.P('onda',i,x,.05,.1,1,0,0,0,col);m.scale.set(.25+r*e,(1-k)*1.6,.2+r*.62*e)},
  /* explosió de peces que surten d'un punt i cauen */
  boom(c,n,name,u,t0,o){const D=o.dur||.9,k=(u-t0)/D;if(k<=0||k>=1)return;for(let i=0;i<n;i++){const a=i/n*TAU+(o.a||0),v=(o.r||1.2)*(.7+.5*rn(i)),x=(o.x||0)+C(a)*v*(1-(1-k)**2),y=(o.y||1)+S(a)*v*.8*(1-(1-k)**2)-(o.g===undefined?1.1:o.g)*k*k;
    c.P(name,(o.id||0)+i,x,y,(o.z||.5)+.3*rn(i+9),(o.s||.6)*(1-k**3)*Math.min(1,k*8),0,k*3*(rn(i)-.5),a+k*5*(rn(i+4)-.5),o.col&&o.col[i%o.col.length])}},
  /* notes de música que pugen fent essses */
  notes(c,u,n=5){for(let i=0;i<n;i++){const v=u/2.2+i/n,k=fr(v),s=i%2?1:-1;c.P('nota',i,s*(1.0+.35*S(k*7+i*2)),.7+2.3*k,-.2+.3*S(i),.75*S(Math.min(1,k*4)*PI/2)*(k>.8?(1-k)*5:1),0,.4*S(k*6+i),.25*S(k*8+i),COL[(i*2+fl(v))%6])}},
  /* polseguera als peus */
  pols(c,u,n,x,s=.35,id=0){for(let i=0;i<n;i++){const k=fr(u*2.2+i/n),q=i%2?1:-1;c.P('nuvol',40+id+i,x+q*(.35+.75*k),.1+.3*k,.15,s*S(k*PI),0,0,i+k,'#f3dfb4')}},
  /* final de ball: salt, caiguda i postura amb els braços enlaire */
  tada(c,u,D){const t=u-(D-1.25);if(t<=0)return 0;const e=sm(t/.18);c.jump(arc(t,.08,.45)*.45);c.squash(-.16*arc(t,.42,.66)+.1*arc(t,.08,.4));F.onda(c,90,t,.45);F.boom(c,12,'estrella',t,.42,{id:60,y:1.6,r:1.7,s:.75,z:-.3,dur:.85,g:.7});return e}
};

/* ---------- reaccions ---------- */
const REAC={
  /* s'ajup, salta i saluda amb tot el cos i el braç ben llarg */
  hola:{n:'Hola!',d:3,r:2,ic:1.32,so:[[.22,'hop'],[.62,'estrellat'],[1.75,'hop']],f(c,u){c.cara('win');const i=c.fix?0:1,s=i?1:-1,w=tr(u,.55,.8)*(1-tr(u,2.65,2.95)),v=S(u*14);
    c.jump(arc(u,.2,.6)*.75+arc(u,1.7,2)*.25);c.squash(-.2*arc(u,0,.24)+.2*arc(u,.2,.48)-.2*arc(u,.58,.84)+.02*v*w);
    c.A(i,-.25,lp(.2,2.5,tr(u,.15,.4))+.5*v*w,1+.55*w);c.A(1-i,.1,lp(.25,.85,w),1.1);c.body.rotation.z=-s*(.1+.1*v)*w;c.body.position.x+=s*.06*v*w;c.head(-.1*w,s*.2*w,s*.16*v*w);c.L(1-i,0,.05+.35*w*ab(S(u*7)));
    F.onda(c,0,u,.6);F.boom(c,9,'estrella',u,.6,{y:1.7,r:1.6,s:.7})}},
  /* agafa aire, s'infla i llança un cor que creix cap a la pantalla i esclata en cors petits */
  peto:{n:'Petó',d:3.8,r:3,ic:1.62,so:[[.15,'infla'],[1,'muac'],[2.2,'pop'],[2.3,'chest']],f(c,u){c.cara(u>.95?'win':'');const g=tr(u,.05,.85)*(1-tr(u,.88,1)),x=arc(u,.9,1.4),q=tr(u,1.4,1.8);
    c.body.rotation.x=-.26*g+.4*x;c.big(1+.13*g+.04*g*S(u*40));c.squash(.1*g-.16*arc(u,.92,1.15));c.head(-.15*g+.25*x,0,lp(0,.2*S(u*4),q));c.jump(.14*arc(u,.92,1.2));
    const h=tr(u,.1,.5)*(1-tr(u,.9,1.02));for(let i=0;i<2;i++)c.A(i,-2.1*h-1.5*tr(u,.92,1.02)*(1-q)-1.75*q,.25-.6*h+.35*tr(u,.92,1.02)*(1-q)-.55*q,1.15+.4*x);
    c.L(1,.95*q*(.7+.3*S(u*5)),.05);c.body.rotation.z=.12*S(u*3.2)*q;c.body.rotation.y=.25*S(u*2.4)*q;
    /* els llavis i el cor */const k=cl((u-.98)/1.2),e=k*k*(3-2*k);if(k>0&&k<1){c.P('cor',0,-.72*Math.sin(Math.min(1,k*1.6)*PI/2)+.12*S(k*9),c.my+.55*e+.1*S(k*14),.9+3.1*e,(.3+.6*e)*(1+.13*S(u*22)),-.1,.5*S(u*7),.18*S(u*9));if(k<.42)c.P('llavis',0,-.1,c.my+.1,1+k*2.2,.75*S(k/.42*PI),0,0,-.15)}
    F.boom(c,12,'cor',u,2.18,{id:1,x:-.75,y:c.my+.55,z:2.2,r:1.0,s:.33,g:.35,dur:1.2});for(let i=0;i<5;i++){const v=u-1.7-i*.32,p=v/1.1;if(p>0&&p<1)c.P('cor',20+i,(i%2?1:-1)*(.7+.25*S(p*7)),c.hy+.2+1.1*p,.3,.3*S(p*PI),0,S(p*8)*.6,.2*S(p*9))}}},
  /* se li escapa el riure, es doblega, cau a terra i hi roda picant de peus */
  riure:{n:'Riure',d:4.6,r:3.5,ic:.98,so:[[.1,'riure'],[1.62,'fall'],[1.75,'riure',1],[3,'riure',1]],f(c,u){const h=S(u*27),t=tr(u,1.35,1.62)*(1-tr(u,3.95,4.3)),w=1-t;c.cara(fr(u*4.3)<.72?'win':'');
    const a=.5-.5*C(u*5);c.body.rotation.x=lp(-.38,.42,a)*w*tr(u,0,.25);c.body.position.y+=.035*h;c.head(lp(-.3,.25,a)*w+.09*h,.1*S(u*4),.12*S(u*6));c.squash(-.05*ab(h)-.2*arc(u,1.6,1.85));
    c.A(0,-1-.12*h,-.42+t*.3,.95);c.A(1,lp(-1-.12*h,-.4-1*ab(S(u*9)),t),lp(-.42,1.3,t),1+.3*t);
    /* de costat a terra: roda amb el cos i pica de peus */c.pv.rotation.z=1.5*t;c.jump(.17*t+.03*ab(h)*t+.3*arc(u,1.3,1.6)+.35*arc(u,3.95,4.3));c.lift.position.x=.45*t;c.body.rotation.y=t*.55*S((u-1.6)*4.2);
    for(let i=0;i<2;i++)c.L(i,lp(i?.1:-.1,-.75+.75*S(u*17+i*PI),t),.08+.15*t);F.onda(c,0,u,1.6,1.7);if(t>.9)F.pols(c,u,4,.1,.28);
    /* llàgrimes de riure, a banda i banda */for(let i=0;i<8;i++){const v=u*1.7+i/8,k=fr(v),s=i%2?1:-1;if(w>.9&&u>.35)c.P('gota',i,s*(.62+.95*k),c.hy+.2+1.0*k-1.9*k*k,.65,1.1*S(k*PI),0,0,-s*(.9+k*1.6))}}},
  /* li tremola tot, i llavors dos dolls de llàgrimes i un bassal que creix */
  plorar:{n:'Plorar',d:4.6,r:3.4,ic:2.3,so:[[.1,'plor'],[.85,'plor',1],[1.1,'splash'],[2.1,'plor',1],[3.2,'plor']],f(c,u){c.cara('sad');const p=1-tr(u,.65,.85),w=tr(u,.7,.95)*(1-tr(u,3.8,4.1)),q=tr(u,3.85,4.1),j=S(u*34);
    c.body.rotation.x=.2*p-.2*w+.16*q;c.head(.3*p-.42*w+.25*q,.12*S(u*7)*w,.04*j*p+.07*S(u*11)*w);c.squash(-.08*p+.09*w+.03*S(u*22)*w);c.big(1+.05*w);
    for(let i=0;i<2;i++){c.A(i,lp(-.9+.05*j,-2.0+.5*S(u*13+i*PI),w)-1.4*q,lp(.05,.95,w)-.7*q,1+.2*w);c.L(i,w*-.55*Math.max(0,S(u*13+i*PI)),.1+.05*w)}c.body.position.y+=.04*ab(S(u*13))*w;
    /* dolls: cada gota fa la seva paràbola */if(u>.8&&u<4.3)for(let i=0;i<34;i++){const v=(u-.8)*1.5+i/34,k=fr(v),s=i%2?1:-1;if(v-k-(i/34)+k>(u-.8)*1.5+1||(u-.8)*1.5<k)continue;const f=u>4?(4.3-u)/.3:1,vx=.78+.3*rn(i);c.P('gota',i,s*(.3+vx*k),c.hy+.05+1.75*k-(c.hy+1.8)*k*k,.75-.45*k,(1+.5*rn(i+3))*f*Math.min(1,k*9),0,0,-s*lp(.55,2.7,k))}
    const b=tr(u,1.2,3.6)*(1-tr(u,4.25,4.6));if(b>.01){const m=c.P('bassal',0,0,.0,.25,1);m.scale.set(.2+1.35*b,1,.2+1.2*b)}for(let i=0;i<4;i++){const k=fr(u*1.7+i/4);if(u>1.5&&u<4)c.P('gota',50+i,(i%2?1:-1)*(1.15+.3*rn(i+fl(u*1.7+i/4))),.05+.5*S(k*PI),.5,.6*S(k*PI))}}},
  /* s'infla com una olla, li surt fum per les orelles, pica de peus i se li encén el cap */
  enfadat:{n:'Enfadat',d:4.6,r:3.4,ic:3.35,so:[[.1,'olla'],[1.35,'cop'],[1.4,'rumble'],[1.9,'cop'],[2.35,'cop'],[2.75,'foc']],f(c,u){c.cara('');const g=tr(u,0,1.05)*(1-tr(u,1.05,1.3)),v=S(u*62),m=1-tr(u,4.2,4.5),hot=tr(u,2.7,2.95)*m;
    c.squash(-.14*g+.02*v*g);c.big(1+.2*g+.02*v*g+.05*hot);c.body.position.x+=.02*v*g;c.body.rotation.x=.12*m+.1*hot;c.head(.14*m-.35*hot,S(u*15)*.35*tr(u,1.3,1.5)*(1-hot)*m,.05*v*hot);
    for(let i=0;i<2;i++)c.A(i,lp(.1,-.5,g)-1.6*hot*m,lp(.25,.7,m)+.6*hot+.1*S(u*30+i)*hot,1.1);
    /* tres trepitjades, cada una amb la seva ona */[1.05,1.6,2.05].forEach((t,i)=>{const q=i%2,k=arc(u,t,t+.3);c.jump(k*(i?.3:.55),1);c.L(q,-1.1*k,.08);c.squash(-.17*arc(u,t+.28,t+.48));F.onda(c,i,u,t+.29,1.6,0,'#ffd9a0');F.boom(c,6,'nuvol',u,t+.28,{id:10+i*6,y:.15,r:1.3,s:.42,g:-.1,dur:.6,col:['#f3dfb4']})});
    /* fum per les orelles */for(let i=0;i<10;i++){const k=fr(u*2.1+i/10),s=i%2?1:-1;if(u>.45&&u<4.2)c.P('nuvol',i+60,s*(.9+.85*k),c.hy+.05+.9*k*k,0,(.18+.8*k)*S(Math.min(1,k*5)*PI/2)*(1-k**4)*tr(u,.45,.8),0,0,k*3*s)}
    if(hot>.02)for(let i=0;i<5;i++){const a=(i-2)*.28;c.P('flama',i,a*1.35,c.ty-.12-ab(a)*.32,i%2?.18:-.05,hot*(.95-ab(a)*.6)*(1+.18*S(u*23+i*2)),0,.2*S(u*9+i),-a*.7+.12*S(u*17+i))}}},
  /* xiula tan tranquil, surt disparat, corre en l'aire, cau i queda arrupit tremolant */
  ensurt:{n:'Ensurt',d:3.9,r:2.8,ic:2.12,so:[[.1,'tick'],[.35,'tick'],[.72,'boing',5],[.74,'crit'],[1.75,'fall'],[2,'tremola']],f(c,u){const t=u-.7,fly=t>0&&t<1.05;c.cara('');const cal=1-tr(u,.62,.7);
    c.body.rotation.z=.12*S(u*9)*cal;c.head(-.05*cal,.35*S(u*4.5)*cal,.12*S(u*9)*cal);
    const y=t<=0?0:t<.22?1-(1-t/.22)**2:t<.72?1+.03*S(t*30):Math.max(0,1-((t-.72)/.33)**2);c.jump(y*1.15);c.squash(.3*arc(t,0,.3)-.32*arc(t,1.03,1.35)-.06*arc(u,.5,.72));c.big(1+.16*(fly?1:0)*tr(t,0,.1));
    if(fly){c.A(0,-.4,2.6+.3*S(u*45),1.4);c.A(1,-.4,2.6-.3*S(u*45),1.4);c.L(0,1.0*S(t*30),.12);c.L(1,-1.0*S(t*30),.12);c.head(-.22,.06*S(u*50),0)}
    const h=tr(t,1.1,1.35)*(1-tr(t,2.85,3.15)),v=S(u*70);if(h>0){c.squash(-.13*h);c.body.position.x+=.025*v*h;c.A(0,-2.3*h,-.35*h+.2,1.1);c.A(1,-2.3*h,-.35*h+.2,1.1);c.head(.16*h,(t>1.6&&t<2.1?.6:t>=2.1&&t<2.6?-.6:0)*h,0);c.L(0,.1*v*h,.02);c.L(1,-.1*v*h,.02)}
    const e=spr((t-.04)*1.3)*(1-tr(t,1.55,1.8));for(let i=0;i<3;i++)if(e>.01)c.P('exclam',i,(i-1)*.62,c.ty+.55+y*.55-ab(i-1)*.16,.2,Math.max(0,e)*(i===1?.95:.7),0,.3*S(u*8),-(i-1)*.28+.06*S(u*24));
    F.onda(c,0,u,.7,1.1);F.onda(c,1,u,1.74,1.7);F.boom(c,8,'nuvol',u,1.72,{id:10,y:.15,r:1.4,s:.45,g:-.1,dur:.6,col:['#f3dfb4']});for(let i=0;i<5;i++){const k=fr(u*1.6+i/5);if(h>.5)c.P('gota',i,(i%2?1:-1)*(.75+.35*k),c.hy+.45+.3*k-.8*k*k,.4,.9*S(k*PI),0,0,(i%2?-1:1)*(.7+k))}}},
  /* mira que no el vegi ningú, fa força i surt propulsat com un coet; en caure, es venta */
  pet:{n:'Pet',d:4.8,r:3.6,ic:1.75,so:[[.7,'infla'],[1.5,'pet'],[2.95,'fall'],[3.2,'pet',1]],f(c,u){c.cara(u>1.45&&u<3?'win':'');const e=tr(u,.55,.95)*(1-tr(u,2.7,2.95)),f=cl((u-.95)/.5)*(u<1.5?1:0),v=S(u*66),t=u-1.5,fly=t>0&&t<1.45,o=tr(u,3.25,3.5)*(1-tr(u,4.5,4.75));
    c.head(0,.75*S(u*6.5)*(1-tr(u,.5,.65)),0);c.turn(1.25*e+.0);const y=fly?S(cl(t/1.45)*PI)**.7:0;c.jump(1.05*y);c.lift.position.x=(fly?-.55*S(t/1.45*TAU):0);
    c.body.rotation.x=.5*e+(fly?.3*S(t*9)*.4:0);c.body.position.z-=.2*e;c.squash(-.16*f+.03*v*f+.2*arc(t,0,.3)-.26*arc(t,1.44,1.75));c.big(1+.12*f);c.body.position.x+=.02*v*f;if(e>0)c.head(-.35*e+.03*v*f,-.75*e,0);
    if(fly){c.A(0,-1.2,2.0+.4*S(u*24),1.3);c.A(1,-1.2,2.0-.4*S(u*24),1.3);c.L(0,.7*S(u*26),.1);c.L(1,-.7*S(u*26),.1)}else{c.A(0,-.8*e,.25+.15*e);c.A(1,.5*e,.25+.15*e);c.L(0,-.45*e,.08);c.L(1,-.45*e,.08)}
    /* raig de núvols verds que surt del darrere (queda a l'esquerra perquè està de costat) i s'escampa */
    for(let i=0;i<22;i++){const b=i*.062,k=(t-b)/1.55;if(k<=0||k>=1)continue;const y0=1.05*S(cl(b/1.45)*PI)**.7*c.ik,x0=-.55*S(b/1.45*TAU)*c.ik;c.P('pudor',i,x0-.55-.7*(1-(1-k)**2)-.2*rn(i),y0+.55-.35*k+.5*(rn(i+5)-.3)*k,.1+.4*rn(i+2),(.3+.5*k)*(k>.6?(1-k)/.4:1),0,k*2,i+k*2)}
    const m=(u-3.2)/.8;if(m>0&&m<1)for(let i=0;i<3;i++)c.P('pudor',30+i,-.7-.5*m-.2*i,.5+.35*m+.1*i,-.1,.4*S(m*PI)*(1-.2*i),0,0,i+m);
    if(o>0){const i=c.fix?0:1;c.A(i,-1.75,-.25+.5*S(u*24),1.25);c.A(1-i,.1,.7);c.head(.05,.12*S(u*3),.1*S(u*3));c.body.rotation.z=.05*S(u*24)*o}F.onda(c,0,u,2.95,1.5)}},
  /* es gira d'un salt i mou el cul al doble de velocitat, amb tres cops de maluc que fan ona */
  cul:{n:'Mou el cul',d:4.6,r:3,ic:.78,so:[[.1,'hop'],[.55,'boing',0],[.95,'boing',1],[1.35,'boing',2],[1.75,'boing',0],[2.15,'boing',1],[2.55,'boing',2],[3.05,'tambor'],[3.45,'tambor'],[3.9,'hop']],f(c,u){c.cara('win');const e=tr(u,.08,.42)*(1-tr(u,3.85,4.2)),r=tr(u,.5,.65)*(1-tr(u,2.8,2.95)),v=u*15.7;
    c.turn(PI*.9*tr(u,.08,.42)+PI*1.1*tr(u,3.85,4.2));c.jump(.3*arc(u,.08,.42)+.4*arc(u,3.85,4.2));
    c.body.rotation.x=.55*e;c.body.position.y+=.06*ab(S(v))*r;c.body.position.x+=.17*S(v)*r;c.body.rotation.z=.3*S(v)*r;c.squash(-.1*e+.06*S(v*2)*r-.12*arc(u,4.18,4.4));c.head(-.45*e,-1.0*e,-.12*S(v)*r);
    let g=0;[[3,1],[3.4,-1]].forEach(([t,s],i)=>{const k=arc(u,t,t+.36);g+=s*k;F.boom(c,7,'estrella',u,t+.1,{id:i*8,x:-s*.75,y:.75,z:.7,r:1,s:.65,dur:.6});});c.body.position.x+=.42*g;c.body.rotation.z+=.45*g;
    c.A(0,-.75*e+.3*S(v)*r,.4+.5*ab(g),1.1);c.A(1,-.75*e-.3*S(v)*r,.4+.5*ab(g),1.1);c.L(0,-.5*e,.2*e);c.L(1,-.5*e,.2*e);
    for(let i=0;i<6;i++){const k=fr(u*2.5+i/6),s=i%2?1:-1;if(r>.5){const m=c.P('onda',10+i,s*(.55+.75*k),.78,.45,1,0,0,PI/2,COL[i]);m.scale.set(.16+.3*k,1.3*(1-k),.16+.3*k)}}F.onda(c,1,u,.4);F.onda(c,2,u,4.18)}}
};

/* ---------- balls: de 4 a 8 segons segons el que demana cadascun, amb la cançó de la sala, i acaben amb una postura ---------- */
const BALLS={
  /* plomes a l'esquena, passes ràpides, volta sencera i malucs */
  samba:{n:'Samba',d:5.2,ic:2.5,f(c,u,D,b){const q=b*PI,w=S(q*2),e=1-F.tada(c,u,D),t=tr(b,8,10)+tr(b,15,16.6);c.cara('win');c.turn(t*TAU+.4*S(q/4)*e);c.lift.position.x=.38*S(q/4)*e;
    c.body.rotation.y=.42*S(q)*e;c.body.rotation.z=.2*S(q)*e;c.body.position.x+=.07*S(q)*e;c.L(0,-.7*Math.max(0,w)*e,.08);c.L(1,-.7*Math.max(0,-w)*e,.08);c.jump(.1*ab(w)*e,1);c.squash(.05*C(q*4)*e);
    c.A(0,-.3+.4*w*e,lp(2.5,1.5+.75*S(q/2),e),1.3);c.A(1,-.3-.4*w*e,lp(2.5,1.5-.75*S(q/2),e),1.3);c.head(-.08,-.2*S(q)*e,-.2*S(q)*e);
    const p=c.P('plomes',0,0,.72,-.34,1.28*spr(u*1.5)*(1+.04*w)*(1-tr(u,D-.22,D)),-.12,0,0,null,c.body);p.rotation.z=.07*S(q);F.notes(c,u,4)}},
  /* clau de corda al cap, moviments secs a cada pulsació; es queda sense corda, i es torna a engegar */
  robot:{n:'Robot',d:6.4,ic:1.5,so:[[3.3,'apaga'],[4.45,'engega']],f(c,u,D,b){const e=1-F.tada(c,u,D),off=tr(b,8,10.2)*(1-tr(b,11,11.4)),on=1-off;c.cara(off>.5?'':'win');const B=Math.min(b,8)+Math.max(0,b-11.2);
    const p=pas(B,[[-1.55,.05,.1,.15,.5,.6,0],[-1.55,.05,-1.55,.05,0,-.7,.12],[.1,1.57,.1,1.57,-.5,.7,0],[-3,.1,.1,1.57,-.5,0,-.12],[.1,1.57,-3,.1,.5,0,.12],[-1.55,-.3,-1.55,-.3,0,.6,0],[.1,1.57,-1.55,.05,-.6,-.6,-.1],[-1.55,.05,.1,1.57,.6,.6,.1]]),v=arc(fr(b),0,.25)*.03*S(u*90);
    c.A(0,(p[0]*on-.0+v)*e,lp(2.4,lp(.12,p[1],on),e),1.15);c.A(1,(p[2]*on-v)*e,lp(2.4,lp(.12,p[3],on),e),1.15);c.turn(p[4]*on*e+PI*2*tr(b,4,5.6));c.body.rotation.x=.62*off;c.body.rotation.z=p[6]*on*e;c.head(.4*off,p[5]*on*e,0);c.squash(-.05*arc(fr(b),0,.4)*on-.08*off);
    const i=fl(b)%2;c.L(i,-.5*arc(fr(b),0,.6)*on*e,.08);c.L(1-i,0,.08);
    c.P('clau',0,0,c.head0+c.top+.12,0,.95*spr(u*2)*(1-tr(u,D-.2,D)),0,lp(u*7,30,off*.0)+(off>.5?S(u*40)*.1:0),0,null,c.hp);
    for(let k=0;k<4;k++){const t=fr(b/2+k/4),s=k%2?1:-1;c.P('llamp',k,s*(.95+.45*t),1.0+.5*(k>1)+.3*t,.3,1.0*S(t*PI)*on*e,0,0,-s*.5)}F.boom(c,10,'llamp',b,11,{y:1.8,r:1.6,s:.9,dur:2,g:.4,id:10})}},
  /* braços a banda i banda, de cara i de costat, i cada vegada més de pressa */
  floss:{n:'Floss',d:4,ic:.95,f(c,u,D,b){const t=F.tada(c,u,D),e=1-t,turbo=tr(b,4,4.6),q=PI*(b<4.5?b:4.5+(b-4.5)*2),s=S(q),d=S(q/2+.7)>0?1:-1,g=(tr(b,1.5,2)+tr(b,2.5,3)+tr(b,3.5,4)+tr(b,4.5,5));c.cara('win');c.turn(g*PI/2);
    const z=cl(s*1.5,-1,1);if(!c.fix){c.arms[1].rotation.set(.6*d*e,0,lp(2.5,z*1.15,e));c.arms[1].scale.set(1,1.4,1)}c.arms[0].rotation.set(-.6*d*e,0,lp(-2.5,z*1.15,e));c.arms[0].scale.set(1,1.4,1);
    c.body.position.x-=.2*z*e;c.body.rotation.z=.2*z*e;c.head(-.05,0,-.24*z*e);c.squash((-.07-.05*ab(z)+.06*turbo*S(q*2))*e);c.L(0,0,.16-.12*z*e);c.L(1,0,.16+.12*z*e);c.jump(.1*(arc(b,1.5,2)+arc(b,2.5,3)+arc(b,3.5,4)+arc(b,4.5,5))*2);
    for(let i=0;i<4;i++){const k=fr(u*1.8+i/4),m=turbo*e;if(m>.05){const o=c.P('onda',i+3,0,.25+1.5*k,0,1,0,0,.12*S(u*9+i),COL[i]);const r=.75+.3*S(k*PI);o.scale.set(r*m,1.5*S(k*PI),r*m)}}if(turbo<.5)F.notes(c,u,3);else F.pols(c,u,4,0,.3)}},
  /* els vuit passos de braços sobre una pista de rajoles, malucs i salt amb volta */
  macarena:{n:'Macarena',d:6,ic:2.3,f(c,u,D,b){const e=1-F.tada(c,u,D),B=b;c.cara('win');const F1=[-1.55,.1],X=[-1.45,-.75],H=[-2.55,-.5],M=[.25,.62],Z=[.05,.2];
    const L=[[Z,F1],[F1,F1],[F1,X],[X,X],[X,H],[H,H],[H,M],[M,M]],i=Math.min(7,fl(B)),k=spr(fr(B)*(i<fl(B)?9:1.2)),P=i?L[i-1]:[Z,Z],Q=L[i];for(let a=0;a<2;a++)c.A(a,lp(P[a][0],Q[a][0],k)*e,lp(2.5,lp(P[a][1],Q[a][1],k),e),1.25);
    const h=tr(B,7.6,8)*(1-tr(b,10,10.3)),w=S(b*PI*(h>.5?2:1));c.body.position.x+=(.05+.13*h)*w*e;c.body.rotation.z=(.07+.2*h)*w*e;c.head(-.05+.18*h*0,.1*w,-(.06+.12*h)*w*e);c.L(0,-.3*Math.max(0,w)*e,.12);c.L(1,-.3*Math.max(0,-w)*e,.12);
    c.jump(.5*arc(b,10.1,11));c.turn(TAU*tr(b,10,11));c.squash(-.15*arc(b,10.95,11.6)-.04*arc(fr(b),0,.5));F.onda(c,0,b,11,1.4);
    for(let x=0;x<4;x++)for(let z=0;z<2;z++){const n=x*2+z,on=(n+fl(b)*3)%5<2,s=spr(u*1.4-.06*n)*(1-tr(u,D-.3,D));c.P('rajola'+(on?':a':':b'),n+(on?20:0),(x-1.5)*.62,-.03-(on?0:.03),(z-.4)*.62-.05,Math.max(0,s),0,0,0,on?COL[(n+fl(b))%6]:'#e9e2ff',null,on)}F.notes(c,u,3)}},
  /* baixa a terra d'un salt, gira de cap cada vegada més de pressa, es queda clavat i es posa dret */
  cap:{n:'Molinet',d:8,r:5.6,ic:3,so:[[1.1,'whoosh'],[1.75,'fall'],[2.4,'whoosh'],[3.4,'whoosh'],[4.4,'whoosh'],[6.2,'whoosh']],f(c,u,D,b){const w=S(b*PI),e0=1-tr(u,1.05,1.25),e=tr(u,1.15,1.7)*(1-tr(u,6.05,6.55)),t=F.tada(c,u,D),g=u<1.7?0:u<4.9?(u-1.7)**2*2.3:0,tot=3.2**2*2.3,end=Math.ceil(tot/TAU)*TAU,G=u<4.9?g:lp(tot,end,sm((u-4.9)/.35)),fz=tr(u,4.95,5.25);c.cara('win');
    /* primer, passes creuades */c.L(0,-.7*Math.max(0,w)*e0,.15-.35*Math.max(0,w)*e0);c.L(1,-.7*Math.max(0,-w)*e0,.15-.35*Math.max(0,-w)*e0);c.body.rotation.y=.3*w*e0;c.jump(.1*ab(w)*e0,1);
    c.pv.rotation.z=PI*(e+fz*.09*0);c.lift.rotation.y=G;c.jump((.82+c.dy)*e+.75*arc(u,1.1,1.7)+.7*arc(u,6.05,6.55));c.squash(-.14*arc(u,1.68,1.95));
    const o=lp(.35+.75*ab(S(u*3.4)),.2,fz);for(let i=0;i<2;i++){c.A(i,-.25*w*e0*(i?1:-1),lp(lp(.5,2.5,t),2.45,e),1+.35*e+.2*t);if(e>.02)c.L(i,lp((i?1:-1)*.5*S(u*7),i?-1.0:.75,fz)*e,o*e+.05)}c.body.rotation.z=.1*S(u*5)*e*(1-fz)+.14*fz*e;
    F.onda(c,0,u,1.7,1.6);if(u>1.9&&u<5.1)F.pols(c,u*1.3,6,0,.42);for(let i=0;i<3;i++){const m=tr(u,2.8,3.6)*(1-tr(u,4.8,5.1)),k=fr(u*1.5+i/3);if(m>.02){const r=c.P('onda',4+i,0,.3+1.7*k,0,1,0,0,0,COL[i*2]);r.scale.set((.8+.35*k)*m,1.4*S(k*PI),(.8+.35*k)*m)}}F.boom(c,8,'estrella',u,5.2,{id:80,y:1.3,r:1.7,s:.6})}},
  /* baixa fins a terra girant els peus, puja, i un tros en un sol peu; li surt fum de les sabates */
  twist:{n:'Twist',d:4.8,ic:1.9,f(c,u,D,b){const e=1-F.tada(c,u,D),q=b*PI,s=S(q),d=(.5-.5*C(b*PI/4))*e,one=tr(b,4,4.6)*(1-tr(b,5.6,6)),o2=tr(b,6,6.6)*(1-tr(b,7.8,8.4));c.cara('win');
    c.squash(-.3*d+.03*C(q*2)*e);c.body.rotation.y=.75*s*e;c.head(.05,-.65*s*e,.1*S(q/2)*e);c.body.rotation.x=(-.16*d+.1)*e;c.body.rotation.z=(.22*one-.22*o2)*e;c.lift.position.x=(-.1*one+.1*o2);
    c.L(0,(-.35*d-1.0*one)*e,.1+.25*one);c.L(1,(-.35*d-1.0*o2)*e,.1+.25*o2);for(let i=0;i<2;i++){const m=i?1:-1;c.A(i,(-1.15-.65*m*s)*e,lp(2.5,.35+.25*ab(s),e),1.3)}
    if(e>.5)F.pols(c,u,6,0,.2+.22*d);F.notes(c,u,4)}},
  /* pica a terra, bat les ales fins a volar una mica, pon un ou i en surt un pollet que també balla */
  gallina:{n:'Gallina',d:8,ic:5.9,so:[[.2,'coc'],[.8,'coc'],[1.6,'coc'],[3.5,'infla'],[4.45,'pop'],[5.35,'closca'],[5.6,'piu'],[6.1,'piu'],[6.9,'piu']],f(c,u,D,b){c.cara('win');const q=b*PI,f=ab(S(q*2)),t=F.tada(c,u,D),e=1-t,vol=tr(b,4.4,5)*(1-tr(b,7.4,8)),seu=tr(b,8.4,9.2)*(1-tr(b,11.2,11.8)),v=S(u*60)*(b>9&&b<11?1:0),cam=(1-vol)*(1-seu)*e,pk=Math.max(0,S(q))*cam*(b<4.4?1:.35);
    for(let i=0;i<2;i++)c.A(i,.15,lp(2.4,lp(.65+.75*f,1.2+1.1*S(u*34),vol)-.3*seu,e),lp(.95,1.5,vol)*(1-.15*seu)+.3*t);
    c.lift.position.x=(-.4*S(q/4)*(b<4.4?1:0)*cam-.55*tr(b,11,12)*(1-tr(u,D-.5,D-.05)));c.turn((.8*S(q/4+.6)*(b<4.4?1:0))*cam+.5*tr(b,11.2,12)*e);c.body.rotation.x=(.3+.3*pk-.15*vol)*e;c.head(-.25+.7*pk+.1*v,.25*S(q)*cam,.1*S(q)*(vol+seu));const i=fl(b*2)%2;c.L(i,-1.0*f*cam-.4*vol,.08+.2*vol);c.L(1-i,-.4*vol*S(u*30),.08+.2*vol);
    c.jump(.7*vol+.08*S(u*34)*vol+.5*arc(b,11,11.7)+.05*f*cam,1);c.squash(-.24*seu+.035*v-.1*arc(b,8,8.5));c.big(1+.07*seu*(b<11?1:0));
    for(let k=0;k<7;k++){const z=fr(u*.75+k/7);if(b>4.6&&b<10.5)c.P('ploma',k,(k%2?1:-1)*(.6+.6*rn(k))+.25*S(z*9),2-1.9*z,.4,1.1*S(z*PI),.5,z*4,S(z*9))}
    /* l'ou i el pollet */const g=u-4.45,cr=u-5.35,ex=1-tr(u,D-.3,D);if(g>0){const x=.45*tr(g,0,.4)+.1;if(cr<0)c.P('ou',0,x,.02+.12*arc(g,.1,.35),.35,spr(g*2)*1.15,0,0,(g>.45?.16*S(u*38):0));else{const h=ab(S(q));c.P('closca',0,x,0,.35,1.15*ex);c.P('closca:t',0,x+.35*Math.min(1,cr*2.5),Math.max(0,.3+1.2*cr*2-3.6*cr*cr*2),.3,1.15*ex*(1-tr(cr,1.2,1.5)),0,0,-PI*Math.min(1,cr*2));c.P('pollet',0,x,.1+.22*h+.25*arc(cr,0,.3),.35,spr(cr*1.6)*1.25*ex,0,.6*S(q/2),.15*S(q))}}}},
  /* baixa la bola de miralls amb focus de colors; assenyala, dona voltes i acaba assenyalant el cel */
  disco:{n:'Disco',d:6.4,ic:1.02,so:[[.1,'whoosh']],f(c,u,D,b){c.cara('win');const e=1-tr(b,12.6,13.2),q=fl(Math.min(b,15)/4)%2,k=.5-.5*C(Math.min(b,13)*PI),rod=tr(b,4.6,5.4)*(1-tr(b,8.6,9.2)),g=TAU*(tr(b,3.6,4.4)+tr(b,11.2,12.6)),m=c.fix?0:q,s=m?1:-1;c.turn(g);
    const K=lp(1,k,e);c.A(m,lp(-1.0,-.15,K),lp(-.65,2.35,K),1.2+.4*K);c.A(1-m,.2,.8,1.05);
    if(rod>0){const a=b*PI;for(let i=0;i<2;i++)c.A(i,lp(c.fix&&i?0:-.9,-1.2+.45*S(a*2+i*PI),rod),lp(.6,.15+.3*C(a*2+i*PI),rod),1.2)}
    c.body.rotation.z=-s*lp(-.16,.2,K)*(1-rod);c.body.rotation.y=s*lp(-.5,.25,K)*(1-rod);c.body.position.x+=-s*.12*K;c.head(-.2*K,s*.4*K*(1-rod),.12*S(b*PI)*rod);c.L(m,0,.1+.22*K);c.L(1-m,-.4*K,.06);c.squash(-.06*arc(fr(b),0,.6)-.08*rod*ab(S(b*PI)));c.jump(.12*arc(b,3.6,4.4)+.4*arc(b,11.4,12.6));F.onda(c,0,b,12.6,1.5);F.boom(c,12,'estrella',u,5.05,{id:60,y:1.6,r:1.8,s:.7,z:-.4});
    /* la bola i els focus */const h=1-spr(u*.85)+tr(u,D-.45,D)*1.0,by=c.ty+.72+2.6*h;c.P('miralls',0,-s*0,by,-.35,1.05,0,u*2.2,0);
    if(h<.5)for(let i=0;i<5;i++)c.X(i,0,by,-.55,.42*S(b*PI/4+i*1.3)+(i-2)*.36,COL[(i+fl(b/2))%6],1-2*ab(h));
    for(let i=0;i<8;i++){const a=i/8*TAU+u*.9;c.P('rajola:c',i,C(a)*1.35,.02,S(a)*.55,.42*(1-cl(ab(h)*2))*(.75+.25*S(b*PI+i)),0,a,0,COL[i%6],null,1)}}}
};

/* ---------- motor ---------- */
const MX=.95,MT=.75,MB=.1,BPM=150,INI=.15; /* espai de més al voltant de la foto (en parts de la seva mida) · ritme de menu.mp3 i on cau la primera pulsació, mesurats */
const live=new Map(),kept=new Map();let st=null,cv=null,raf=0;
/* un ninot preparat per fer gestos */
/* mii: un ninot que ja és al tauler (els efectes van amb ell); si no, se'n fa un de nou */
function actor(ch,mii){const m=mii||Mii3D.make(ch),fx=new (T().Group)(),pool=new Map(),o={m,fx,u:0,b:0,d:null};if(mii)m.root.add(fx);else m.root.scale.setScalar(1);let q=null;
  const c={cara(k){if(m.spr.material.map!==k)m.spr.material.map=k},jump(y,mes){c.lift.position.y+=y},squash(k){c.sq.scale.y*=1+k;c.sq.scale.x*=1-k*.55;c.sq.scale.z*=1-k*.55},turn(y){c.lift.rotation.y+=y},head(x,y,z){c.hp.rotation.set(x,y,z)},big(k){c.hp.scale.setScalar(k)},
    A(i,x,out,len){if(c.fix&&i)return;c.arms[i].rotation.set(x,0,(i?1:-1)*out);c.arms[i].scale.set(1,len||1,1)},L(i,x,out){c.legs[i].rotation.set(x,0,(i?1:-1)*(out||0))},
    P(n,i,x,y,z,s,rx,ry,rz,col,par,llum){const k=n+'|'+i+'|'+(col||'');let p=pool.get(k);if(!p){pool.set(k,p=peca(n,col,llum));(par||fx).add(p)}p.visible=s>.002;p.position.set(x,y,z);p.rotation.set(rx||0,ry||0,rz||0);p.scale.setScalar(Math.max(.001,s));return p},
    X(i,x,y,z,rz,col,s){const k='feix|'+i+col;let p=pool.get(k);if(!p){pool.set(k,p=feix(col));fx.add(p)}p.visible=s>.01;p.position.set(x,y,z);p.rotation.set(0,0,rz);p.scale.set(s,1,s)}};
  o.hook=r=>{if(!q){q=r;Object.assign(c,r);const k=m.spr.k;c.top=m.head.top;c.head0=0;c.hy=m.chin+c.top*.5;c.ty=m.chin+c.top;c.my=m.chin+c.top*.22;c.ik=1/k;c.dy=(c.ty-2*c.mid)*k-.82;fx.scale.setScalar(k)}
    pool.forEach(p=>p.visible=false);c.pv.rotation.set(0,0,0);c.lift.rotation.set(0,0,0);c.lift.position.set(0,0,0);c.sq.scale.set(1,1,1);c.body.rotation.set(0,0,0);c.body.position.set(0,-c.mid,0);c.hp.rotation.set(0,0,0);c.hp.scale.setScalar(1);c.A(0,0,.2);c.A(1,0,.2);c.L(0,0,.05);c.L(1,0,.05);
    if(!o.d){if(mii)delete m.spr.ball;return}
    /* entra i surt suau de la postura de repòs; la volta sencera no es desfà */
    const P=[...c.arms,...c.legs,c.body,c.hp],Q=P.map(x=>x.quaternion.clone()),e=Math.min(sm(o.u/.15),sm((o.d.d-o.u)/.25));o.d.f(c,o.u,o.d.d,o.b);
    if(e<1){P.forEach((x,i)=>x.quaternion.slerpQuaternions(Q[i],x.quaternion.clone(),e));c.arms.forEach(a=>a.scale.y=lp(1,a.scale.y,e));c.lift.position.multiplyScalar(e);c.lift.rotation.y=Math.atan2(S(c.lift.rotation.y),C(c.lift.rotation.y))*e}};
  if(!mii)m.spr.ball=o.hook;return o}
function off(id){const o=live.get(id);if(!o)return;live.delete(id);o.slot.classList.remove('viu');st.S.remove(o.m.root,o.fx)}
/* mateixa càmera que la foto (Mii3D.shot 'full'): el ninot arrenca clavat al mateix lloc */
function camara(C,x){const H=2.94,y=H*.5-6/290*H;C.position.set(x,y+.35,H/2/Math.tan(.157));C.lookAt(x,y,0)}
/* pulsació de la cançó que sona (o null si està parada) */
function canco(){const a=window.__bgm;return a&&!a.paused&&/menu\.mp3/.test(a.src)?(a.currentTime-INI)*BPM/60:null}
function frame(now){raf=0;if(!st)return;const R=st.R,dpr=Math.min(1.5,devicePixelRatio||1),can=canco();
  for(const [id,o] of live){/* si la tele s'encalla un moment (encara prepara l'illa), el gest no salta endavant */const dt=Math.min(.05,Math.max(0,now-(o.t||now))/1000);o.u+=dt*(o.d.r?o.d.d/o.d.r:1);o.t=now;
    o.b+=dt*BPM/60;if(can!==null){let e=fr(can)-fr(o.b);e-=Math.round(e);o.b=Math.max(0,o.b+e*Math.min(1,dt*6))}
    while(o.so&&o.so.length&&o.u>=o.so[0][0]){const s=o.so.shift();if(window.Sfx)Sfx.play(s[1],s[2])}
    if(o.u>o.d.d||!o.slot.isConnected||o.p.edit||!o.p.online&&!o.p.bot)off(id)}
  const g=document.getElementById('slots').getBoundingClientRect(),X=g.left-g.width*.16,Y=Math.max(0,g.top-g.height*.8),W=Math.round(Math.min(innerWidth,g.right+g.width*.12)-X),H=Math.round(g.bottom-Y+8);
  if(g.width<20||g.height<20||!live.size){R.setScissorTest(false);R.clear();cv.hidden=true;[...live.keys()].forEach(off);return}
  if(cv._k!==W+'|'+H){cv._k=W+'|'+H;R.setPixelRatio(dpr);R.setSize(W,H,false);cv.style.width=W+'px';cv.style.height=H+'px'}
  cv.style.left=X+'px';cv.style.top=Y+'px';cv.hidden=false;R.setScissorTest(false);R.clear();R.setScissorTest(true);
  for(const o of live.values()){const f=o.slot.querySelector('.fig');if(!f)continue;const b=f.getBoundingClientRect(),w=b.width,h=b.height,vw=w*(1+2*MX),vh=h*(1+MT+MB),l=b.left-w*MX-X,bt=H-(b.bottom+h*MB-Y),C=st.C;
    C.aspect=w/h;C.setViewOffset(w,h,-w*MX,-h*MT,vw,vh);camara(C,o.m.wide);R.setViewport(l,bt,vw,vh);R.setScissor(l,bt,vw,vh);R.clearDepth();
    for(const q of live.values())q.m.root.visible=q.fx.visible=q===o;
    o.m.anim(now/1000,0);R.render(st.S,C)}
  raf=requestAnimationFrame(frame)}
const gest=k=>Object.prototype.hasOwnProperty.call(REAC,k)?REAC[k]:Object.prototype.hasOwnProperty.call(BALLS,k)?BALLS[k]:null;
function play(p,ch,slot,k){const d=gest(k);
  if(!d||!slot||!ch||slot.classList.contains('drop')||!slot.querySelector('.fig')||!slot.offsetWidth)return;
  if(!st){cv=document.createElement('canvas');cv.id='ballCv';document.body.appendChild(cv);st=Mii3D.studio(cv,300,300);st.R.autoClear=false}
  off(p.id);const key=Mii3D.key(ch);let q=kept.get(p.id);if(!q||q.key!==key)kept.set(p.id,q={key,o:actor(ch)});
  const o=q.o,can=canco();Object.assign(o,{p,slot,d,u:0,t:0,b:can===null?0:fr(can),so:(d.so||[[0,'hop']]).slice()});
  slot.classList.remove('hop');slot.classList.add('viu');st.S.add(o.m.root,o.fx);live.set(p.id,o);
  if(!raf)raf=requestAnimationFrame(frame)}
/* comença la partida: fora el llenç, que no gasti */
function stop(){[...live.keys()].forEach(off);kept.clear();if(!st)return;cancelAnimationFrame(raf);raf=0;/* les peces es queden: el tauler les fa servir */st.R.dispose();st.R.forceContextLoss();cv.remove();st=cv=null}
/* miniatures per als botons del mòbil: el teu ninot fent cada gest. Una per fotograma, i el llenç es tanca en acabar */
let icN=0;const ICS={};
async function icons(ch,L,put){const me=++icN,key=Mii3D.key(ch),falten=Object.keys(L).filter(k=>{const u=ICS[key+k];if(u)put(k,u);return!u});if(!falten.length)return;
  const s=Mii3D.studio(document.createElement('canvas'),220,220),o=actor(ch);s.S.add(o.m.root,o.fx);s.C.aspect=1;s.C.fov=21.5;s.C.updateProjectionMatrix();camara(s.C,o.m.wide*.5);
  try{for(const k of falten){await new Promise(r=>setTimeout(r,16));if(me!==icN)break;o.d=L[k];o.u=o.d.ic;o.b=o.u*BPM/60;o.m.anim(1,0);s.R.render(s.S,s.C);put(k,ICS[key+k]=s.R.domElement.toDataURL('image/png'))}}
  finally{s.R.dispose();s.R.forceContextLoss()}}
/* ---------- al tauler: el mateix gest, amb el ninot de la partida ---------- */
const host=new Map();
function tauler(p,k){const d=gest(k);if(!d||!p.mii||host.has(p))return false;let o=p._ball;if(!o||o.m!==p.mii)o=p._ball=actor(null,p.mii);
  Object.assign(o,{d,u:0,b:0,so:(d.so||[[0,'hop']]).slice(),x:p.g.position.x,z:p.g.position.z});p.spr.ball=o.hook;host.set(p,o);return true}
/* s'atura en sec: la partida necessita el ninot */
function treu(p){const o=host.get(p);if(!o)return;host.delete(p);o.d=null;p.spr.material.map=''}
function tic(dt,B){for(const [p,o] of host){o.u+=dt*(o.d.r?o.d.d/o.d.r:1);o.b+=dt*BPM/60;const g=p.g.position;
  if(o.u>o.d.d||p._mode!=='watch'||!B.lliure(p)||Math.hypot(g.x-o.x,g.z-o.z)>.3){treu(p);continue}
  while(o.so.length&&o.u>=o.so[0][0]){const s=o.so.shift();if(window.Sfx)Sfx.play(s[1],s[2])}}}
/* una de cada peça, perquè el tauler les prepari abans de començar (si no, el primer ball s'encallaria) */
function mostres(){const g=new (T().Group)();for(const k in PECES)g.add(peca(k));g.add(peca('nota',COL[0],1),feix(COL[0]));return g}
window.Ball={BALLS,REAC,play,stop,icons,tauler,treu,tic,mostres,balla:p=>host.has(p),quants:()=>host.size};
})();
