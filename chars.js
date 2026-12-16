/* SambaParty · personatges de la partida
   Cada jugador en crea un al mòbil: {id, name, face, look (skin), color, photo}. Les cares i les skins són a persona.js.
   charSVG en dibuixa la figura de cos sencer i `img` és el cap: són fotos del personatge 3D (mii3d.js). */
var CHARS=[];
var BOTS=[
  {name:'Fiona',face:'guineu',look:'cavaller'},{name:'Quac',face:'anec',look:'esquiador'},{name:'Magdalena',face:'iaia',look:'granger'},
  {name:'Kiko',face:'ninja',look:'seductor'},{name:'Pereira',face:'castor',look:'estilos'},{name:'Pèsols',face:'pesols',look:'seductora'}
];
/* afegeix (o actualitza) un personatge; amb foto, espera que estigui carregada */
async function addChar(d){
  var c=CHARS.find(function(x){return x.id===d.id});
  if(!c){c={id:d.id,get img(){return Mii3D.shot(this,'','head')},get round(){return Mii3D.shot(this,'','round')}};CHARS.push(c)}
  ['name','face','look','color'].forEach(function(k){if(d[k])c[k]=d[k]});
  if(d.photo)c.photoIm=await loadPhoto(d.photo).catch(function(){return null});
  return c}
function loadPhoto(u){return new Promise(function(ok,ko){var i=new Image();i.onload=function(){ok(i)};i.onerror=ko;i.src=u})}
/* per al joc «Qui és?»: els jugadors i, per omplir, les cares que ningú fa servir */
function charPool(){var L=[],seen={};CHARS.forEach(function(c){if(c.face==='foto'||!seen[c.face]){seen[c.face]=1;L.push(c)}});
  Persona.FACES.forEach(function(f){if(f.id!=='foto'&&!seen[f.id])L.push({id:'f-'+f.id,name:f.name,img:Mii3D.shot({face:f.id,look:'normal',color:'#3a86ff'},'','head')})});return L}
function _escTxt(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
/* pose: '' | 'win' | 'sad' | 'sit'; full: amb els acompanyants de la skin */
function charSVG(c,o){o=o||{};var w=o.full?240:150;
  return '<svg class="fig" viewBox="0 0 '+w+' 290" role="img" aria-label="'+_escTxt(c.name||'')+'"><ellipse cx="'+(o.full?120:75)+'" cy="285" rx="32" ry="4.5" fill="rgba(11,60,93,.22)"/><image href="'+Mii3D.shot(c,o.pose,o.full?'full':'body')+'" width="'+w+'" height="290"/></svg>'}
