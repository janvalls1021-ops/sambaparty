/* SambaParty · connexió tele ↔ mòbils
   Fa servir un servidor públic de missatges (MQTT per WebSocket): funciona amb wifi, 4G o 5G,
   sense que tele i mòbils hagin de ser a la mateixa xarxa. */
(function(){
'use strict';
const BROKERS=['wss://broker.hivemq.com:8884/mqtt','wss://broker.emqx.io:8084/mqtt'];
const T=code=>'sambaparty/v2/'+code;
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
/* connecta al primer servidor que respongui */
function connect(opts,onUp,onFail){
  let i=0,client=null;
  const tryNext=()=>{
    if(i>=BROKERS.length){onFail&&onFail();return}
    const url=BROKERS[i++];
    const c=mqtt.connect(url,Object.assign({reconnectPeriod:2000,connectTimeout:7000,keepalive:20,clean:true},opts));
    let ok=false;
    const tm=setTimeout(()=>{if(!ok){c.end(true);tryNext()}},8000);
    c.on('connect',()=>{if(!ok){ok=true;clearTimeout(tm);client=c;onUp(c)}else onUp(c,true)});
  };
  tryNext();
}

window.SPNet={
  /* TELE: crea la sala */
  host(code,{onConn,onReady,onError}){
    const conns=new Map(),seen=new Map();
    let cl=null;
    connect({clientId:'sptv_'+code+'_'+rid(),will:{topic:T(code)+'/tv',payload:'',retain:true,qos:1}},(c,again)=>{
      cl=c;
      c.subscribe(T(code)+'/up/+',{qos:1});
      c.publish(T(code)+'/tv','on',{retain:true,qos:1});
      if(again)return;
      c.on('message',(topic,buf)=>{
        const id=topic.split('/').pop();let d;
        try{d=JSON.parse(buf.toString())}catch(e){return}
        seen.set(id,Date.now());
        let k=conns.get(id);
        if(d.t==='bye'){if(k&&k.open){k.open=false;k.emit('close')}return}
        if(!k||!k.open){
          k=mkConn(m=>{if(cl)cl.publish(T(code)+'/down/'+id,JSON.stringify(m),{qos:1})});
          k.open=true;conns.set(id,k);onConn(k);
        }
        if(d.t!=='ping')k.emit('data',d);
      });
      onReady&&onReady();
    },()=>onError&&onError({type:'network'}));
    /* si un mòbil no dona senyals en 30 s, es marca desconnectat */
    setInterval(()=>{const now=Date.now();conns.forEach((k,id)=>{if(k.open&&now-(seen.get(id)||0)>30000){k.open=false;k.emit('close')}})},5000);
    window.addEventListener('beforeunload',()=>{try{cl&&cl.publish(T(code)+'/tv','',{retain:true,qos:1})}catch(e){}});
  },
  /* MÒBIL: entra a una sala */
  join(code,id){
    let cl=null,found=false;
    const k=mkConn(m=>{if(cl)cl.publish(T(code)+'/up/'+id,JSON.stringify(m),{qos:1})});
    connect({clientId:'spph_'+id+'_'+rid(),will:{topic:T(code)+'/up/'+id,payload:JSON.stringify({t:'bye'}),qos:1}},(c,again)=>{
      cl=c;
      c.subscribe([T(code)+'/down/'+id,T(code)+'/tv'],{qos:1});
      if(again){if(found)k.send({t:'hello',id});return}
      c.on('message',(topic,buf)=>{
        if(topic.endsWith('/tv')){
          if(buf.length&&!found){found=true;k.open=true;k.emit('open')}
          else if(!buf.length&&found){found=false;k.open=false;k.emit('close')}
          return;
        }
        try{k.emit('data',JSON.parse(buf.toString()))}catch(e){}
      });
      setTimeout(()=>{if(!found)k.emit('error',{type:'peer-unavailable'})},6000);
    },()=>k.emit('error',{type:'network'}));
    setInterval(()=>{if(cl&&found)k.send({t:'ping'})},8000);
    k.close=()=>{try{cl&&cl.end(true)}catch(e){}};
    return k;
  }
};
})();
