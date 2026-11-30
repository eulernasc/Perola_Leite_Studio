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
  }).map(function(a){return {date:a.date,time:a.time};}).sort(function(a,b){return (a.date+a.time).localeCompare(b.date+b.time);});
}
  function consult(cpf){
    try{
      var db=parse(localStorage.getItem(ADMIN),{});
      return {ok:true,appointments:lookupAppointments(db,cpf,new Date())};
    }catch(e){return {ok:false,appointments:[]};}
  }
  window.PLSRegistration = {inboxKey:INBOX,adminKey:ADMIN,register:register,consult:consult};
})();