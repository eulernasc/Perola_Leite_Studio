(function () {
  'use strict';
  // Fila de cadastros locais: compartilhada apenas entre páginas da MESMA origem
  // e do MESMO navegador/perfil. Não transmite dados pela rede.
  var INBOX = 'perola-leite-studio-public-registrations-v1';
  var ADMIN = 'perola-leite-studio-local-v1';
  function digits(s){return String(s||'').replace(/\D/g,'');}
  function parse(raw,fallback){try{var parsed=JSON.parse(raw);return parsed==null?fallback:parsed;}catch(e){return fallback;}}
  function address(c){
    var first=[c.street,c.number].filter(Boolean).join(', ');
    if(c.complement)first+=(first?', ':'')+c.complement;
    return [first,c.neighborhood,[c.city,c.state].filter(Boolean).join('/')].filter(Boolean).join(' - ');
  }
  function normalize(fields){
    var out={};
    ['name','cpf','phone','street','number','neighborhood','city','state','complement'].forEach(function(k){
      out[k]=String(fields[k]||'').trim();
    });
    out.cpf=digits(out.cpf);
    out.phone=digits(out.phone);
    out.state=out.state.toUpperCase();
    out.address=address(out);
    return out;
  }
  function register(fields){
    var item=normalize(fields);
    if(!item.name||!item.street||!item.number||!item.neighborhood||!item.city||!item.state||item.cpf.length!==11){
      return {ok:false,error:'Confira os campos obrigatórios do cadastro.'};
    }
    try {
      var main=parse(localStorage.getItem(ADMIN),{}),inbox=parse(localStorage.getItem(INBOX),[]);
      if(!Array.isArray(inbox))inbox=[];
      var existing=(Array.isArray(main.clients)?main.clients:[]).concat(inbox);
      if(existing.some(function(c){return digits(c.cpf)===item.cpf;})){
        return {ok:false,error:'Este CPF já consta nos cadastros de teste deste navegador.'};
      }
      item.id='id_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,8);
      item.createdAt=new Date().toISOString();
      item.origin='cadastro-publico-local';
      inbox.push(item);
      // Grava somente o inbox: não sobrescreve agenda, financeiro ou outros dados da ADM.
      localStorage.setItem(INBOX,JSON.stringify(inbox));
      return {ok:true,id:item.id,name:item.name};
    }catch(e){
      return {ok:false,error:'Não foi possível salvar neste navegador. Verifique espaço disponível e permissões de armazenamento.'};
    }
  }
  // Consulta de demonstração: somente leitura, no mesmo navegador, com dados fictícios.
  function publicDetails(db,a){
  var services=Array.isArray(db.services)?db.services:[],defs=Array.isArray(db.addons)?db.addons:[];
  var service=services.find(function(s){return s.id===a.serviceId;});
  var number=function(v){return v!=null&&v!==''&&Number.isFinite(Number(v))?Number(v):null;};
  var base=number(a.priceOverride!=null?a.priceOverride:a.basePrice!=null?a.basePrice:service&&service.price);
  var serviceName=String(a.serviceName||(service&&service.name)||'Serviço não informado');
  var minutes=number(a.serviceMinutes!=null?a.serviceMinutes:service&&service.minutes);
  var total=base, addons=[];
  (Array.isArray(a.addons)?a.addons:[]).forEach(function(x){
    var def=defs.find(function(d){return d.id===x.id;})||{};
    var qty=Number(x.qty)||1, price=number(x.specialTotal!=null?x.specialTotal:x.price);
    var subtotal=price===null?null:price*(x.specialTotal!=null?1:qty);
    addons.push({name:String(x.name||def.name||'Complemento'),qty:qty});
    total=total===null||subtotal===null?null:total+subtotal;
    if(minutes!==null)minutes+=(Number(x.minutes)||0)*qty;
  });
  var final=number(a.finalTotal);
  total=final!==null?final:total===null?null:Math.max(0,total-Number(a.discount||0));
  return {date:a.date,time:a.time,service:serviceName,addons:addons,total:Number.isFinite(total)?total:null,minutes:Number.isFinite(minutes)&&minutes>0?minutes:null,status:a.status};
}
  function lookupAppointments(db,cpf,now){
  var digits=function(s){return String(s||'').replace(/\D/g,'');};
  var key=digits(cpf);
  if(key.length!==11||!db||!Array.isArray(db.clients)||!Array.isArray(db.appointments))return [];
  var ids=db.clients.filter(function(c){return c&&digits(c.cpf)===key&&c.id!=null;}).map(function(c){return c.id;});
  if(ids.length!==1)return [];
  var two=function(n){return String(n).padStart(2,'0');};
  var cutoff=now.getFullYear()+'-'+two(now.getMonth()+1)+'-'+two(now.getDate())+'T'+two(now.getHours())+':'+two(now.getMinutes());
  return db.appointments.filter(function(a){
    return a&&a.clientId===ids[0]&&['agendado','confirmado'].indexOf(a.status)>=0&&/^\d{4}-\d{2}-\d{2}$/.test(a.date)&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(a.time)&&a.date+'T'+a.time>=cutoff;
  }).map(function(a){return publicDetails(db,a);}).sort(function(a,b){return (a.date+a.time).localeCompare(b.date+b.time);});
}
  function consult(cpf){
    try{
      var db=parse(localStorage.getItem(ADMIN),{});
      var appointments=lookupAppointments(db,cpf,new Date());
      var client=appointments.length?db.clients.find(function(c){return c&&digits(c.cpf)===digits(cpf);}):null;
      return {ok:true,firstName:client?String(client.name||'').trim().split(/\s+/)[0]:'',appointments:appointments};
    }catch(e){return {ok:false,appointments:[]};}
  }
  window.PLSRegistration = {inboxKey:INBOX,adminKey:ADMIN,register:register,consult:consult};
})();