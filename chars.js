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
  {id:'fer',    name:'Fer',    img:'heads/fer.png',    color:'#e63946', h:200, skin:'#f0b285', hc:1.0, ha:0.759},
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
  var hip=G-legs, sh=hip-torso;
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
  return '<svg class="fig" viewBox="-6 -30 92 290" role="img" aria-label="'+_escTxt(c.name)+'">'+
    '<ellipse cx="40" cy="'+(G+1)+'" rx="25" ry="4.5" fill="rgba(11,60,93,.22)"/>'+
    /* cames */
    '<rect x="25.5" y="'+(hip-6)+'" width="14" height="'+(legs-2)+'" rx="6" fill="'+s.pants+'"'+st+'/>'+
    '<rect x="40.5" y="'+(hip-6)+'" width="14" height="'+(legs-2)+'" rx="6" fill="'+s.pants+'"'+st+'/>'+
    /* sabates */
    '<path d="M22 '+(G-1)+' Q21 '+(G-10)+' 30 '+(G-10)+' Q38 '+(G-10)+' 39 '+(G-4)+' Q39 '+(G-1)+' 36 '+(G-1)+' Z" fill="'+s.shoes+'"'+st+'/>'+
    '<path d="M58 '+(G-1)+' Q59 '+(G-10)+' 50 '+(G-10)+' Q42 '+(G-10)+' 41 '+(G-4)+' Q41 '+(G-1)+' 44 '+(G-1)+' Z" fill="'+s.shoes+'"'+st+'/>'+
    /* braços i mans */
    '<g transform="rotate(10 '+ax1+' '+ay+')"><rect x="'+(ax1-5)+'" y="'+ay+'" width="10" height="'+armL+'" rx="5" fill="'+skin+'"'+st+'/><circle cx="'+ax1+'" cy="'+(ay+armL+2)+'" r="6" fill="'+skin+'"'+st+'/></g>'+
    '<g transform="rotate(-10 '+ax2+' '+ay+')"><rect x="'+(ax2-5)+'" y="'+ay+'" width="10" height="'+armL+'" rx="5" fill="'+skin+'"'+st+'/><circle cx="'+ax2+'" cy="'+(ay+armL+2)+'" r="6" fill="'+skin+'"'+st+'/></g>'+
    /* samarreta */
    '<path d="M23 '+(sh+4)+' L11 '+(sh+18)+' L20 '+(sh+25)+' L25 '+(sh+19)+' Z" fill="'+shirt+'"'+st+'/>'+
    '<path d="M57 '+(sh+4)+' L69 '+(sh+18)+' L60 '+(sh+25)+' L55 '+(sh+19)+' Z" fill="'+shirt+'"'+st+'/>'+
    '<path d="M22 '+(sh+10)+' Q22 '+sh+' 32 '+sh+' L48 '+sh+' Q58 '+sh+' 58 '+(sh+10)+' L58 '+(hip-1)+' Q58 '+(hip+3)+' 54 '+(hip+3)+' L26 '+(hip+3)+' Q22 '+(hip+3)+' 22 '+(hip-1)+' Z" fill="'+shirt+'"'+st+'/>'+
    '<path d="M50 '+(sh+3)+' Q56 '+(sh+4)+' 56 '+(sh+12)+' L56 '+(hip+1)+' L48 '+(hip+1)+' Z" fill="rgba(0,0,0,.12)"/>'+
    '<path d="M26 '+(sh+8)+' L26 '+(hip-2)+'" stroke="rgba(255,255,255,.35)" stroke-width="3" stroke-linecap="round"/>'+
    /* cap */
    head+
    '</svg>';
}
if(typeof module!=='undefined')module.exports={CHARS:CHARS,SKINS:SKINS,charSVG:charSVG};
