/* SambaParty · personatges
   h = alçada en cm (fa el cos més llarg o més curt)
   skin = to de pell dels braços i el coll
   Afegir un personatge = una línia nova */
var CHARS=[
  {id:'torres', name:'Torres', img:'heads/torres.png', color:'#ff5a5f', h:158, skin:'#f3b286', hc:0.953, ha:0.734},
  {id:'sole',   name:'Solé',   img:'heads/sole.png',   color:'#ffb400', h:168, skin:'#f3b184', hc:0.882, ha:0.798},
  {id:'paula',  name:'Paula',  img:'heads/paula.png',  color:'#2ec4b6', h:168, skin:'#f2b083', hc:0.913, ha:0.91},
  {id:'carol',  name:'Carol',  img:'heads/carol.png',  color:'#7b61ff', h:158, skin:'#f0ae80', hc:1.0, ha:0.827},
  {id:'jan',    name:'Jan',    img:'heads/jan.png',    color:'#3a86ff', h:180, skin:'#f2b083', hc:1.0, ha:0.805},
  {id:'oualid', name:'Oualid', img:'heads/oualid.png', color:'#ff8fab', h:174, skin:'#f2a96e', hc:1.0, ha:0.84},
  {id:'mariona',name:'Mariona',img:'heads/mariona.png',color:'#06d6a0', h:165, skin:'#f5b07c', hc:0.923, ha:0.848},
  {id:'pau',    name:'Pau',    img:'heads/pau.png',    color:'#f77f00', h:180, skin:'#f2b27f', hc:1.0, ha:0.885},
  {id:'deiv',   name:'Deiv',   img:'heads/deiv.png',   color:'#8ac926', h:167, skin:'#f0b083', hc:1.0, ha:0.789},
  {id:'fer',    name:'Fer',    img:'heads/fer.png',    color:'#b5179e', h:200, skin:'#f0b285', hc:1.0, ha:0.759},
  {id:'lis',    name:'Lis',    img:'heads/lis.png',    color:'#00b4d8', h:168, skin:'#f3b184', hc:0.852, ha:0.968}
];

/* Skins: roba que es posa damunt del cos. De moment, la bàsica. */
var SKINS={
  base:{name:'Bàsica', shirt:null, pants:'#2b3a55', shoes:'#ffffff'}
};

var _figId=0;
function _escTxt(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}

/* Dibuixa el personatge de cos sencer. Tots fan servir el mateix marc (80x260),
   així els alts es veuen més alts que els baixos quan es posen un al costat de l'altre. */
function charSVG(c,opts){
  opts=opts||{};
  var s=Object.assign({},SKINS.base,SKINS[opts.skin]||{},c.outfit||{});
  var shirt=s.shirt||c.color, skin=c.skin||'#dca083', h=c.h||172;
  var G=254, body=150+(h-180)*1.5, legs=body*0.56, torso=body-legs;
  var pose=opts.pose||'';
  /* assegut: el cos baixa i les cames (cap a nosaltres) es veuen curtes */
  var down=pose==='sit'?legs*0.55:0;
  var hip=G-legs+down, sh=hip-torso;
  var img=opts.img!==undefined?opts.img:c.img;
  /* cap gros (cabezón): la barbeta es posa just a sobre del coll i
     tots els caps tenen la mateixa alçada del capdamunt a la barbeta */
  var F=78, chinY=sh+4, hc=c.hc||1, ha=c.ha||0.85;
  var IH=F/hc, IW=IH*ha; if(IW>84){IW=84;IH=IW/ha}
  var head=img
    ? '<image href="'+img+'" x="'+(40-IW/2)+'" y="'+(chinY-IH*hc)+'" width="'+IW+'" height="'+IH+'" preserveAspectRatio="none"/>'
    : '<circle cx="40" cy="'+(chinY-36)+'" r="34" fill="'+c.color+'" stroke="#fff" stroke-width="2.5"/>'+
      '<text x="40" y="'+(chinY-24)+'" text-anchor="middle" font-family="Lilita One,sans-serif" font-size="34" fill="#fff">'+_escTxt((c.name||'?')[0].toUpperCase())+'</text>';
  var OL='#1f2d3d', st=' stroke="'+OL+'" stroke-width="2" stroke-linejoin="round"';
  var armL=torso*0.8, ax1=19, ax2=61, ay=sh+4;
  /* angle dels braços per pose: guanya = amunt, trist = penjant, assegut = recolzat enrere */
  var aa={win:165,sad:3,sit:26}[pose]; if(aa===undefined)aa=10;
  var lh=G-(hip-6)-8, top=chinY-F; /* alçada de cama visible; capdamunt del cap */
  var arm=function(x,a){return '<g transform="rotate('+a+' '+x+' '+ay+')"><rect x="'+(x-5)+'" y="'+ay+'" width="10" height="'+armL+'" rx="5" fill="'+skin+'"'+st+'/><circle cx="'+x+'" cy="'+(ay+armL+2)+'" r="6.5" fill="'+skin+'"'+st+'/></g>'};
  var leg=function(x){return '<rect x="'+x+'" y="'+(hip-6)+'" width="14" height="'+lh+'" rx="6" fill="'+s.pants+'"'+st+'/>'+
    '<path d="M'+(x+4)+' '+(hip+2)+' L'+(x+4)+' '+(hip-8+lh)+'" stroke="rgba(255,255,255,.18)" stroke-width="3" stroke-linecap="round"/>'};
  var shoe=function(d,o){return '<path d="'+d+'" fill="'+s.shoes+'"'+st+(o?' transform="'+o+'"':'')+'/>'};
  var sitO=pose==='sit'; /* assegut: les sabates s'obren cap enfora */
  var extra='';
  if(pose==='sad') /* núvol de pluja sobre el cap */
    extra='<g opacity=".95"><ellipse cx="32" cy="'+(top-14)+'" rx="12" ry="8" fill="#9aa7b4"/><ellipse cx="46" cy="'+(top-16)+'" rx="13" ry="10" fill="#8796a5"/><ellipse cx="40" cy="'+(top-10)+'" rx="17" ry="7" fill="#9aa7b4"/>'+
      [30,40,50].map(function(x,i){return '<path d="M'+x+' '+(top-1+i%2*4)+' q-2.5 4 0 6 q2.5-2 0-6Z" fill="#4cc3ff"/>'}).join('')+'</g>';
  else if(pose==='sit') /* estrelletes de mareig */
    extra=[[22,-6],[40,-12],[58,-6]].map(function(p){return '<path d="M'+p[0]+' '+(top+p[1]-5)+' l1.8 3.4 3.7.6-2.7 2.6.7 3.7-3.5-1.8-3.5 1.8.7-3.7-2.7-2.6 3.7-.6Z" fill="#ffd166" stroke="'+OL+'" stroke-width="1"/>'}).join('');
  else if(pose==='win') /* confeti */
    extra=[[6,10,'#ff5a5f'],[74,4,'#2ec4b6'],[14,-8,'#ffd166'],[66,-14,'#7b61ff']].map(function(p){return '<rect x="'+p[0]+'" y="'+(top+p[1])+'" width="5" height="3" rx="1" fill="'+p[2]+'" transform="rotate(35 '+p[0]+' '+(top+p[1])+')"/>'}).join('');
  /* cap: trist, una mica cot */
  if(pose==='sad')head='<g transform="translate(0 3) rotate(-7 40 '+chinY+')">'+head+'</g>';
  return '<svg class="fig" viewBox="-6 -30 92 290" role="img" aria-label="'+_escTxt(c.name)+'">'+
    '<ellipse cx="40" cy="'+(G+1)+'" rx="25" ry="4.5" fill="rgba(11,60,93,.22)"/>'+
    /* cames */
    leg(25.5)+leg(40.5)+
    /* sabates (amb sola) */
    shoe('M22 '+(G-1)+' Q21 '+(G-10)+' 30 '+(G-10)+' Q38 '+(G-10)+' 39 '+(G-4)+' Q39 '+(G-1)+' 36 '+(G-1)+' Z',sitO?'rotate(-25 30 '+(G-5)+')':'')+
    shoe('M58 '+(G-1)+' Q59 '+(G-10)+' 50 '+(G-10)+' Q42 '+(G-10)+' 41 '+(G-4)+' Q41 '+(G-1)+' 44 '+(G-1)+' Z',sitO?'rotate(25 50 '+(G-5)+')':'')+
    (sitO?'':'<path d="M23 '+(G-2.5)+' L38 '+(G-2.5)+' M42 '+(G-2.5)+' L57 '+(G-2.5)+'" stroke="rgba(31,45,61,.35)" stroke-width="2"/>')+
    /* coll */
    '<rect x="34" y="'+(chinY-8)+'" width="12" height="'+(sh-chinY+14)+'" rx="4" fill="'+skin+'"'+st+'/>'+
    /* braços i mans */
    arm(ax1,aa)+arm(ax2,-aa)+
    /* samarreta */
    '<path d="M23 '+(sh+4)+' L11 '+(sh+18)+' L20 '+(sh+25)+' L25 '+(sh+19)+' Z" fill="'+shirt+'"'+st+'/>'+
    '<path d="M57 '+(sh+4)+' L69 '+(sh+18)+' L60 '+(sh+25)+' L55 '+(sh+19)+' Z" fill="'+shirt+'"'+st+'/>'+
    '<path d="M22 '+(sh+10)+' Q22 '+sh+' 32 '+sh+' L48 '+sh+' Q58 '+sh+' 58 '+(sh+10)+' L58 '+(hip-1)+' Q58 '+(hip+3)+' 54 '+(hip+3)+' L26 '+(hip+3)+' Q22 '+(hip+3)+' 22 '+(hip-1)+' Z" fill="'+shirt+'"'+st+'/>'+
    '<path d="M50 '+(sh+3)+' Q56 '+(sh+4)+' 56 '+(sh+12)+' L56 '+(hip+1)+' L48 '+(hip+1)+' Z" fill="rgba(0,0,0,.12)"/>'+
    '<path d="M26 '+(sh+8)+' L26 '+(hip-2)+'" stroke="rgba(255,255,255,.35)" stroke-width="3" stroke-linecap="round"/>'+
    /* coll de la samarreta i cinturó */
    '<path d="M34 '+(sh+.5)+' L40 '+(sh+7)+' L46 '+(sh+.5)+' Z" fill="'+skin+'"'+st+'/>'+
    '<rect x="22.5" y="'+(hip-2)+'" width="35" height="4.5" rx="2" fill="'+OL+'"/><rect x="37" y="'+(hip-2.5)+'" width="6" height="5.5" rx="1.2" fill="#ffd166" stroke="'+OL+'" stroke-width="1.2"/>'+
    /* cap */
    head+extra+
    '</svg>';
}
if(typeof module!=='undefined')module.exports={CHARS:CHARS,SKINS:SKINS,charSVG:charSVG};
