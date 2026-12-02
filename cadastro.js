(function(){
  'use strict';
  // Esta página não carrega scripts nem rotas administrativas.
  // A API verifica o CPF no índice atualizado do Firebase antes de receber um cadastro.
  var form=document.getElementById('publicRegistration');
  var feedback=document.getElementById('formFeedback');
  var success=document.getElementById('successPanel');
  var restart=document.getElementById('restartButton');
  function digits(value){return String(value||'').replace(/\D/g,'');}
  function cpfFormat(raw){
    var d=digits(raw).slice(0,11);
    return d.replace(/^(\d{3})(\d)/,'$1.$2')
      .replace(/^(\d{3})\.(\d{3})(\d)/,'$1.$2.$3')
      .replace(/\.(\d{3})(\d)/,'.$1-$2');
  }
  function cpfValid(raw){
    var cpf=digits(raw);
    if(cpf.length!==11||/^(\d)\1+$/.test(cpf))return false;
    for(var t=9;t<=10;t++){
      var sum=0;
      for(var i=0;i<t;i++)sum+=Number(cpf[i])*(t+1-i);
      var digit=(sum*10)%11;
      if(digit===10)digit=0;
      if(digit!==Number(cpf[t]))return false;
    }
    return true;
  }
  function phoneFormat(raw){
    var d=digits(raw).slice(0,11);
    if(!d)return '';
    if(d.length<=2)return '('+d;
    var rest=d.slice(2),group=d.length===11?5:4;
    if(rest.length<=4)return '('+d.slice(0,2)+') '+rest;
    return '('+d.slice(0,2)+') '+rest.slice(0,group)+'-'+rest.slice(group);
  }
  var cpf=document.getElementById('cpf'),phone=document.getElementById('phone');
  cpf.addEventListener('input',function(){cpf.value=cpfFormat(cpf.value);cpf.removeAttribute('aria-invalid');});
  phone.addEventListener('input',function(){phone.value=phoneFormat(phone.value);phone.removeAttribute('aria-invalid');});
  form.querySelectorAll('input,select').forEach(function(el){
    el.addEventListener('change',function(){el.removeAttribute('aria-invalid');});
  });
  form.addEventListener('submit',async function(event){
    event.preventDefault();
    feedback.hidden=true;
    var values=new FormData(form),required=['name','cpf','street','number','neighborhood','city','state'];
    var incomplete=required.map(function(name){return form.elements[name];}).find(function(el){return !String(el.value||'').trim();});
    var phoneValue=digits(values.get('phone'));
    var invalidCPF=!cpfValid(values.get('cpf'));
    var invalidPhone=!!phoneValue&&phoneValue.length!==10&&phoneValue.length!==11;
    var invalidState=!/^(AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO)$/.test(String(values.get('state')||''));
    var problem=incomplete||(invalidCPF?cpf:null)||(invalidPhone?phone:null)||(invalidState?form.elements.state:null);
    if(problem){
      problem.setAttribute('aria-invalid','true');
      feedback.textContent=incomplete?'Preencha todos os campos obrigatórios.':invalidCPF?'Confira o CPF informado.':invalidPhone?'Informe um telefone com DDD (10 ou 11 dígitos).':'Selecione uma UF válida.';
      feedback.hidden=false;
      problem.focus();
      feedback.scrollIntoView({block:'nearest',behavior:'smooth'});
      return;
    }
    var item={};
    ['name','cpf','phone','street','number','neighborhood','city','state','complement'].forEach(function(key){
      item[key]=String(values.get(key)||'').trim();
    });
    var send=form.querySelector('[type=submit]');if(send.disabled)return;send.disabled=true;var result;try{result=window.PLSRegistration&&await window.PLSRegistration.register(item);}finally{send.disabled=false;}
    if(!result||!result.ok){
      feedback.textContent=result&&result.error||'Não foi possível enviar o cadastro. Tente novamente.';
      feedback.hidden=false;
      feedback.scrollIntoView({block:'nearest',behavior:'smooth'});
      return;
    }
    var status=result.status;
    if(!['already_registered','submitted','pending'].includes(status)){
      feedback.textContent='A verificação de cadastro está temporariamente indisponível. Tente novamente.';
      feedback.hidden=false;return;
    }
    var duplicate=status==='already_registered',waiting=status==='pending';
    var icon=document.getElementById('registrationIcon');
    icon.textContent=duplicate||waiting?'!':'✓';icon.classList.toggle('registration-info',duplicate||waiting);
    document.getElementById('registrationTitle').textContent=duplicate?'CPF já cadastrado!':waiting?'Cadastro em processamento':'Cadastro enviado com sucesso!';
    document.getElementById('registrationMessage').textContent=duplicate?'Você já possui cadastro no Pérola Leite Studio.':waiting?'Já recebemos um cadastro para este CPF. Aguarde a conferência do estúdio.':'Obrigada! Seu cadastro foi enviado ao estúdio.';
    document.getElementById('registrationHelp').hidden=!duplicate;
    form.reset();
    form.hidden=true;
    success.hidden=false;
    success.scrollIntoView({block:'start',behavior:'smooth'});
  });
  var lookup=document.getElementById('appointmentLookup');
  var lookupOpen=document.getElementById('openAppointmentLookup');
  var lookupClose=document.getElementById('closeAppointmentLookup');
  var lookupForm=document.getElementById('appointmentLookupForm');
  var lookupCpf=document.getElementById('lookupCpf');
  var lookupResult=document.getElementById('lookupResult');
  var successLookup=document.getElementById('successLookupButton'),lookupTrigger=lookupOpen;
  function clearLookup(){lookupForm.reset();lookupCpf.removeAttribute('aria-invalid');lookupResult.replaceChildren();lookupResult.hidden=true;}
  function lookupMessage(message){var p=document.createElement('p');p.textContent=message;lookupResult.replaceChildren(p);lookupResult.hidden=false;}
  function openLookup(trigger){
    lookupTrigger=trigger;
    clearLookup();lookup.showModal();document.documentElement.classList.add('lookup-open');
  }
  lookupOpen.addEventListener('click',function(){openLookup(lookupOpen);});
  successLookup.addEventListener('click',function(){openLookup(successLookup);});
  lookupClose.addEventListener('click',function(){lookup.close();});
  // A consulta permanece aberta até a cliente tocar no botão X.
  // Impede fechamento pelo Escape ou por solicitação nativa de cancelamento.
  lookup.addEventListener('cancel',function(e){e.preventDefault();});
  lookup.addEventListener('close',function(){document.documentElement.classList.remove('lookup-open');clearLookup();lookupTrigger.focus();});
  lookupCpf.addEventListener('input',function(){lookupCpf.value=cpfFormat(lookupCpf.value);lookupCpf.removeAttribute('aria-invalid');lookupResult.replaceChildren();lookupResult.hidden=true;});
  lookupForm.addEventListener('submit',async function(e){
    e.preventDefault();
    if(!cpfValid(lookupCpf.value)){lookupCpf.setAttribute('aria-invalid','true');lookupMessage('Confira o CPF informado.');lookupCpf.focus();return;}
    var submit=lookupForm.querySelector('[type=submit]'),requested=lookupCpf.value;if(submit.disabled)return;submit.disabled=true;lookupMessage('Consultando…');var response;try{response=window.PLSRegistration&&await window.PLSRegistration.consult(requested);}finally{submit.disabled=false;}if(!lookup.open||lookupCpf.value!==requested)return;
    if(!response||!response.ok){lookupMessage(response&&response.error||'Não foi possível consultar agora. Tente novamente.');return;}
    if(!response.appointments.length){lookupMessage('Nenhum próximo agendamento encontrado.');return;}
    lookupResult.replaceChildren();
    function el(tag,cls,value){var node=document.createElement(tag);if(cls)node.className=cls;if(value!=null)node.textContent=value;return node;}
    var multiple=response.appointments.length>1;
    var greeting=el('div','lookup-greeting');
    greeting.append(el('strong','',response.firstName?'Olá, '+response.firstName+'!':'Olá!'),el('p','',multiple?'Que bom ter você por aqui! Confira seus próximos atendimentos. Estamos esperando por você com carinho!':'Que bom ter você por aqui. Confira os detalhes do seu atendimento. Estamos esperando por você com carinho!'));
    lookupResult.append(greeting);
    var money=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'});
    function detail(card,label,value){var row=el('div','lookup-detail');row.append(el('div','lookup-detail-label',label),el('div','lookup-detail-value',value));card.append(row);}
    var accordion=[];
    if(multiple){
      var heading=el('div','lookup-list-heading');
      heading.append(el('strong','','Seus próximos atendimentos'),el('small','',response.appointments.length+' agendamentos'));
      lookupResult.append(heading);
    }
    function setExpanded(index){
      accordion.forEach(function(item,i){
        var open=i===index;
        item.button.setAttribute('aria-expanded',String(open));
        item.panel.hidden=!open;
        item.card.classList.toggle('is-expanded',open);
        item.hint.textContent=open?'Ocultar detalhes':'Ver detalhes';
      });
    }
    response.appointments.forEach(function(a,i){
      var card=el('div','lookup-item'+(multiple?' lookup-compact':''));
      var badge=el('div','lookup-status',a.status==='confirmado'?'✓ Atendimento confirmado':'✧ Atendimento agendado');
      var date=el('strong','lookup-date',a.date.split('-').reverse().join('/'));
      var time=el('span','lookup-time',a.time.replace(':','h'));
      var price=a.total===null?'A confirmar':money.format(a.total);
      var panel=el('div','lookup-details');
      if(multiple){
        var button=el('button','lookup-summary');
        button.type='button';
        button.id='lookup-summary-'+i;
        button.setAttribute('aria-controls','lookup-details-'+i);
        button.setAttribute('aria-expanded','false');
        var top=el('div','lookup-summary-top');
        var dateTime=el('div','lookup-summary-datetime');
        dateTime.append(date,time);
        var chevron=el('div','lookup-chevron');
        chevron.setAttribute('aria-hidden','true');
        top.append(dateTime,chevron);
        var bottom=el('div','lookup-summary-bottom');
        bottom.append(el('div','lookup-summary-service',a.service),el('div','lookup-summary-price',price));
        var hint=el('div','lookup-summary-hint','Ver detalhes');
        button.append(badge,top,bottom,hint);
        panel.id='lookup-details-'+i;
        panel.setAttribute('aria-labelledby',button.id);
        panel.hidden=true;
        accordion.push({button:button,panel:panel,card:card,hint:hint});
        button.addEventListener('click',function(){
          setExpanded(button.getAttribute('aria-expanded')==='true'?-1:i);
        });
        card.append(button,panel);
      }else{
        card.append(badge,date,time,panel);
        detail(panel,'Serviço',a.service);
      }
      if(a.addons.length)detail(panel,'Complementos',a.addons.map(function(x){return x.name+(x.qty>1?' × '+x.qty:'');}).join(' · '));
      if(a.minutes!==null){var h=Math.floor(a.minutes/60),m=a.minutes%60;detail(panel,'Duração prevista',[h?h+'h':'',m?m+'min':''].filter(Boolean).join(' '));}
      var cost=el('div','lookup-total');
      cost.append(el('div','','Valor previsto'),el('strong','',price));
      panel.append(cost);lookupResult.append(card);
    });
    lookupResult.append(el('p','lookup-farewell','Até breve! ✨ Pérola Leite Studio'));
    lookupResult.hidden=false;
  });
  restart.addEventListener('click',function(){
    form.reset();
    form.hidden=false;
    success.hidden=true;
    feedback.hidden=true;
    document.getElementById('fullName').focus();
  });
})();