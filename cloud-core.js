(function(root){
  'use strict';
  var kinds=['clients','services','addons','appointments','payments','expenses','auditLog','blocks'];
  function clone(x){return JSON.parse(JSON.stringify(x));}
  function rows(db){
    if(!db||typeof db!=='object'||!db.settings||typeof db.settings!=='object')throw Error('Backup sem configurações válidas.');
    var result=new Map(),header={};
    Object.keys(db).forEach(function(k){if(kinds.indexOf(k)<0)header[k]=db[k];});
    result.set('header',{kind:'header',value:clone(header),order:0});
    kinds.forEach(function(kind){
      var list=db[kind];if(kind==='auditLog'&&list==null)list=[];
      if(!Array.isArray(list))throw Error('Coleção inválida: '+kind);
      list.forEach(function(item,index){
        if(!item||typeof item.id!=='string'||!/^[-_a-zA-Z0-9]{1,180}$/.test(item.id))throw Error('Identificador inválido em '+kind);
        var key=kind+'_'+item.id;
        if(result.has(key))throw Error('Identificador duplicado em '+kind);
        result.set(key,{kind:kind,value:clone(item),order:index});
      });
    });
    return result;
  }
  function restore(entries){
    var header=entries.find(function(r){return r.kind==='header';});
    if(!header)throw Error('Banco sem cabeçalho. Nenhum dado foi substituído.');
    var db=clone(header.value);
    kinds.forEach(function(kind){db[kind]=entries.filter(function(r){return r.kind===kind;}).sort(function(a,b){return a.order-b.order;}).map(function(r){return clone(r.value);});});
    rows(db);return db;
  }
  function diff(before,after){
    var changes=[];
    after.forEach(function(value,key){if(!before.has(key)||JSON.stringify(before.get(key))!==JSON.stringify(value))changes.push({key:key,value:value});});
    before.forEach(function(value,key){if(!after.has(key))changes.push({key:key,remove:true});});
    return changes;
  }
  var registrationIndexKey='0'.repeat(64);
  async function projections(db){
    var result=new Map(),clients=new Map(),duplicates=new Set(),services=new Map(db.services.map(x=>[x.id,x])),addons=new Map(db.addons.map(x=>[x.id,x]));
    var digits=x=>String(x||'').replace(/\D/g,'');
    var number=v=>v!=null&&v!==''&&Number.isFinite(Number(v))?Number(v):null;
    db.clients.forEach(c=>{var cpf=digits(c.cpf);if(cpf.length!==11)return;if(clients.has(cpf))duplicates.add(cpf);clients.set(cpf,c);});
    var grouped=new Map();db.appointments.forEach(a=>{if(!['agendado','confirmado'].includes(a.status)||!/^\d{4}-\d{2}-\d{2}$/.test(a.date)||!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(a.time))return;if(!grouped.has(a.clientId))grouped.set(a.clientId,[]);grouped.get(a.clientId).push(a);});
    for(var [cpf,c] of clients){var key=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(cpf)))).map(v=>v.toString(16).padStart(2,'0')).join('');
      var appointments=(duplicates.has(cpf)||c.active===false?[]:(grouped.get(c.id)||[])).map(a=>{var s=services.get(a.serviceId),total=number(a.priceOverride??a.basePrice??s?.price),minutes=number(a.serviceMinutes??s?.minutes);
        var extras=(Array.isArray(a.addons)?a.addons:[]).map(x=>{var qty=Number(x.qty)||1,price=number(x.specialTotal??x.price);total=total===null||price===null?null:total+price*(x.specialTotal!=null?1:qty);if(minutes!==null)minutes+=(Number(x.minutes)||0)*qty;return {name:String(x.name||addons.get(x.id)?.name||'Complemento'),qty};});
        total=number(a.finalTotal)??(total===null?null:Math.max(0,total-Number(a.discount||0)));
        return {date:a.date,time:a.time,service:String(a.serviceName||s?.name||'Serviço não informado'),addons:extras,total:Number.isFinite(total)?total:null,minutes:Number.isFinite(minutes)&&minutes>0?minutes:null,status:a.status};}).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
      result.set(key,{registered:true,firstName:appointments.length?String(c.name||'').trim().split(/\s+/)[0]:'',appointments});
    }
    result.set(registrationIndexKey,{registrationIndexVersion:2});
    return result;
  }
  function inboxClient(d,existing,id,now){
    var cpf=String(d.cpf||'').replace(/\D/g,'');
    if(cpf.length!==11||!d.name||!d.street||!d.number||!d.neighborhood||!d.city||!d.state||existing.some(c=>String(c.cpf||'').replace(/\D/g,'')===cpf))return null;
    var a={};['name','phone','street','number','neighborhood','city','state','complement'].forEach(k=>a[k]=String(d[k]||'').trim());
    return {...a,cpf,id:'id_public_'+id,address:[a.street+', '+a.number+(a.complement?', '+a.complement:''),a.neighborhood,a.city+'/'+a.state].join(' - '),createdAt:now,origin:'cadastro-publico',active:true};
  }
  root.PLSCloudCore={rows:rows,restore:restore,diff:diff,clone:clone,projections:projections,inboxClient:inboxClient,registrationIndexKey:registrationIndexKey};
})(typeof window!=='undefined'?window:globalThis);
