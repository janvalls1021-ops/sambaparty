/* SambaParty · IA de jutge (Gemini, nivell gratuït).
   La clau es guarda només al navegador de la tele (localStorage), mai al codi ni a GitHub. */
(function(){
'use strict';
const K='sp-gemini-key',MK='sp-gemini-model';
const get=k=>{try{return localStorage.getItem(k)||''}catch(e){return ''}};
const set=(k,v)=>{try{v?localStorage.setItem(k,v):localStorage.removeItem(k)}catch(e){}};
const BASE='https://generativelanguage.googleapis.com/v1beta/';
async function pickModel(key){
  const r=await fetch(BASE+'models?pageSize=200&key='+encodeURIComponent(key));
  if(!r.ok)throw new Error('Clau no vàlida ('+r.status+')');
  const j=await r.json();
  const ok=(j.models||[]).filter(m=>(m.supportedGenerationMethods||[]).includes('generateContent')).map(m=>m.name.replace('models/',''));
  const pref=ok.filter(n=>/flash/.test(n)&&!/image|tts|audio|live|embed|thinking-exp/.test(n));
  const lat=pref.find(n=>/flash-latest/.test(n))||pref.filter(n=>!/lite|preview|exp/.test(n)).sort().reverse()[0]||pref[0]||ok[0];
  if(!lat)throw new Error('No hi ha cap model disponible');
  return lat;
}
window.AI={
  on(){return !!get(K)},
  key(){return get(K)},
  async setKey(k){
    k=(k||'').trim();
    if(!k){set(K,'');set(MK,'');return 'off'}
    const m=await pickModel(k);set(K,k);set(MK,m);return m;
  },
  /* demana una resposta JSON; si falla, retorna null i el joc fa servir la votació */
  async json(prompt,ms){
    const key=get(K);if(!key)return null;
    let model=get(MK);
    try{
      if(!model){model=await pickModel(key);set(MK,model)}
      const ctl=new AbortController();const tm=setTimeout(()=>ctl.abort(),ms||20000);
      const r=await fetch(BASE+'models/'+model+':generateContent?key='+encodeURIComponent(key),{
        method:'POST',headers:{'Content-Type':'application/json'},signal:ctl.signal,
        body:JSON.stringify({contents:[{role:'user',parts:[{text:prompt}]}],generationConfig:{responseMimeType:'application/json',temperature:.8}})
      });
      clearTimeout(tm);
      if(!r.ok)return null;
      const j=await r.json();
      const txt=(((j.candidates||[])[0]||{}).content||{}).parts?.map(p=>p.text||'').join('')||'';
      return JSON.parse(txt.replace(/^```json|```$/g,'').trim());
    }catch(e){console.warn('IA',e);return null}
  }
};
})();
