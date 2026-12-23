/* SambaParty · connexió tele ↔ mòbils
   Fa servir un servidor públic de missatges (MQTT per WebSocket): funciona amb wifi, 4G o 5G,
   sense que tele i mòbils hagin de ser a la mateixa xarxa. */
(function(){
'use strict';
const BROKERS=['wss://broker.hivemq.com:8884/mqtt','wss://broker.emqx.io:8084/mqtt'];
const T=code=>'sambaparty/v2/'+code;
/* el que s'envia moltes vegades per segon va sense confirmació i no fa cua: si la connexió s'encalla, val més l'últim valor que una pila de vells (retard al joystick) */
const LIVE=new Set(['mv','aim','dist','ping','baim','bpow']),qos=m=>m.t==='ping'||m.t==='act'&&LIVE.has(m.a)?0:1;
/* tocs únics que no es poden perdre: van per tots dos camins alhora (drecera i servidor) i la tele es queda només el primer que arriba */
const TWICE=new Set(['putt','fire','anar','dir']);
const rid=()=>Math.random().toString(36).slice(2,10);

function mkConn(sendFn){
  const ev={};
  return {
    open:false,
    on(n,f){(ev[n]=ev[n]||[]).push(f);return this},
    emit(n,a){(ev[n]||[]).forEach(f=>{try{f(a)}catch(e){console.error(e)}})},
    send(m){sendFn(m)}
  };
}
/* obre tots els servidors alhora: si un falla o és lent, l'altre continua (abans tele i mòbil podien anar a parar a servidors diferents i no trobar-se) */
const all=(opts,onUp)=>BROKERS.map(u=>{const c=mqtt.connect(u,Object.assign({reconnectPeriod:700,connectTimeout:6000,keepalive:20,clean:true,queueQoSZero:false},opts));c.on('connect',()=>onUp(c));c.on('error',e=>console.warn(u,e&&e.message));return c});

/* drecera: si tele i mòbil es veuen a la mateixa wifi, el joystick va directe de l'un a l'altre (WebRTC), sense passar per internet. Si no es pot, tot segueix pel servidor */
const RTC=window.RTCPeerConnection,gather=p=>new Promise(r=>{if(p.iceGatheringState==='complete')return r();const t=setTimeout(r,1500);p.addEventListener('icegatheringstatechange',()=>{if(p.iceGatheringState==='complete'){clearTimeout(t);r()}})});

window.SPNet={
  /* TELE: crea la sala a tots els servidors */
  host(code,{onConn,onReady,onError}){
    const conns=new Map(),seen=new Map(),pcs=new Map();let ready=false;
    /* un missatge que arriba tard pel servidor no pot trepitjar-ne un de més nou que ja ha vingut directe */
    const give=(k,d)=>{if(d.u){const L=k.us||(k.us=[]);if(L.includes(d.u))return;L.push(d.u);if(L.length>40)L.shift()}if(d.q){if(d.q<=(k.q||0))return;k.q=d.q}k.emit('data',d)};
    const link=async(id,sdp)=>{if(!RTC)return;try{const old=pcs.get(id);if(old)old.close();const p=new RTC();pcs.set(id,p);
      p.ondatachannel=e=>{const c=e.channel;let at=0;c.onmessage=m=>{const k=conns.get(id),n=Date.now();if(!k)return;/* encara que el servidor doni el mòbil per perdut, si la drecera va, el que toca compta */if(n-at>300){at=n;try{c.send('k')}catch(x){}}seen.set(id,n);try{give(k,JSON.parse(m.data))}catch(x){}}};
      await p.setRemoteDescription({type:'offer',sdp});await p.setLocalDescription(await p.createAnswer());await gather(p);const k=conns.get(id);if(k&&pcs.get(id)===p)k.send({t:'rtc',sdp:p.localDescription.sdp})}catch(e){console.warn('rtc',e&&e.message)}};
    const say=c=>c.publish(T(code)+'/tv','on',{retain:true,qos:1});
    const cs=all({clientId:'sptv_'+code+'_'+rid(),will:{topic:T(code)+'/tv',payload:'',retain:true,qos:1}},c=>{
      c.subscribe(T(code)+'/up/+',{qos:1});say(c);
      if(!ready){ready=true;onReady&&onReady()}
    });
    cs.forEach(c=>c.on('message',(topic,buf)=>{
      const id=topic.split('/').pop();let d;
      try{d=JSON.parse(buf.toString())}catch(e){return}
      let k=conns.get(id);
      if(d.t==='bye'){if(k&&k.open&&k.cl===c){k.open=false;k.emit('close')}return}
      seen.set(id,Date.now());
      if(!k||!k.open){
        k=mkConn(m=>k.cl.publish(T(code)+'/down/'+id,JSON.stringify(m),{qos:1}));
        k.id=id;k.cl=c;k.open=true;conns.set(id,k);onConn(k);
      }
      k.cl=c; /* es respon pel servidor per on parla el mòbil */
      if(d.t==='rtc'){link(id,String(d.sdp));return}
      if(d.t!=='ping')give(k,d);
    }));
    setTimeout(()=>{if(!ready&&onError)onError({type:'network'})},12000);
    /* es torna a anunciar sovint, per si un servidor ha oblidat la sala; i si un mòbil no dona senyals en 30 s, es marca desconnectat */
    setInterval(()=>cs.forEach(c=>{if(c.connected)say(c)}),2500);
    setInterval(()=>{const now=Date.now();conns.forEach((k,id)=>{if(k.open&&now-(seen.get(id)||0)>30000){k.open=false;k.emit('close')}})},5000);
    /* pagehide i no beforeunload: si es demana confirmació i es queden, la sala no s'ha de tancar */
    window.addEventListener('pagehide',()=>cs.forEach(c=>{try{c.publish(T(code)+'/tv','',{retain:true,qos:1})}catch(e){}}));
  },
  /* MÒBIL: busca la sala a tots els servidors i es queda amb el primer que la té */
  join(code,id){
    let cl=null,found=false,up=false,dead=false,pc=null,dc=null,ack=0,q=0,lost=false;const heard=new Map(); /* quan s'ha sentit la tele per cada servidor */
    const k=mkConn(m=>{if(!cl)return;
      if(m.t==='act'&&LIVE.has(m.a)&&m.a!=='ping'){m.q=q=Math.max(q+1,Date.now());
        /* mentre la tele contesta per la drecera, n'hi ha prou; si no, també pel servidor */
        if(dc&&dc.readyState==='open'){try{dc.send(JSON.stringify(m));if(Date.now()-ack<1000)return}catch(e){}}}
      if(m.t==='act'&&TWICE.has(m.a)){m.u=rid();if(dc&&dc.readyState==='open')try{dc.send(JSON.stringify(m))}catch(e){}}
      cl.publish(T(code)+'/up/'+id,JSON.stringify(m),{qos:qos(m)})});
    const direct=async()=>{if(!RTC||dead||(pc&&(pc.connectionState==='connected'||pc.connectionState==='connecting')))return;try{if(pc)pc.close();const p=pc=new RTC();dc=p.createDataChannel('live',{ordered:true,maxRetransmits:0});dc.onmessage=()=>{ack=Date.now()};
      await p.setLocalDescription(await p.createOffer());await gather(p);if(pc===p&&!dead)k.send({t:'rtc',sdp:p.localDescription.sdp})}catch(e){console.warn('rtc',e&&e.message)}};
    const cs=all({keepalive:8,clientId:'spph_'+id+'_'+rid(),will:{topic:T(code)+'/up/'+id,payload:JSON.stringify({t:'bye'}),qos:1}},c=>{
      up=true;c.subscribe([T(code)+'/down/'+id,T(code)+'/tv'],{qos:1});
      if(c===cl&&found){k.send({t:'hello',id});direct()}
    });
    const take=c=>{if(dead||found||(cl&&c!==cl))return;cl=c;found=true;k.open=true;k.emit('open');direct()};
    /* els dos servidors queden oberts. La tele hi diu «soc aquí» cada 2,5 s: si pel que fem servir no se sent (l'ha perdut la tele o el mòbil), es passa a l'altre; i quan el primer es recupera, s'hi torna, que perd menys missatges */
    const watch=()=>{if(!cl||dead)return;const now=Date.now(),ok=c=>c.connected&&now-(heard.get(c)||0)<7000,o=cs.find(ok);
      if(o&&o!==cl){cl=o;found=true;k.open=true;k.emit('open');direct()}
      const l=!o&&now-ack>7000;if(l!==lost){lost=l;k.emit('lost',l)}};
    const wt=setInterval(watch,1000);
    cs.forEach(c=>c.on('message',(topic,buf)=>{
      if(topic.endsWith('/tv')){if(buf.length)heard.set(c,Date.now());else heard.delete(c)}
      if(cl&&c!==cl)return;
      if(topic.endsWith('/tv')){
        /* el segon servidor perd més de la meitat dels missatges del joystick: només es fa servir si el primer no contesta */
        if(buf.length&&!found){if(cl||c===cs[0])take(c);else setTimeout(()=>take(c),2000)}
        else if(!buf.length&&found){found=false;k.open=false;k.emit('close');watch()}
        return;
      }
      let d;try{d=JSON.parse(buf.toString())}catch(e){return}
      if(d.t==='rtc'){if(pc&&pc.signalingState==='have-local-offer')pc.setRemoteDescription({type:'answer',sdp:d.sdp}).catch(()=>{});return}
      k.emit('data',d);
    }));
    /* l'avís no atura la cerca: si la sala apareix més tard, hi entra igualment */
    const tm=setTimeout(()=>{if(!found)k.emit('error',{type:up?'peer-unavailable':'network'})},12000);
    const iv=setInterval(()=>{if(cl&&found)k.send({t:'ping'})},8000);
    k.close=()=>{dead=true;if(pc)pc.close();clearTimeout(tm);clearInterval(iv);clearInterval(wt);cs.forEach(c=>{try{c.end()}catch(e){}})};
    return k;
  }
};
})();
