(function () {
  'use strict';
  var P=window.PL, E=P.esc;
  P.page='inicio';
  P.agendaDate=P.today();
  P.agendaMode=window.innerWidth<820?'dia':'semana';
  P.catalogType='services';
  P.financeTab='recebimentos';
  P.financeMonth=P.monthKey();
  P.reportMonth=P.monthKey();
  P.clientSearch='';
  P.studioLogo=function(compact){return '<div class="brand '+(compact?'brand-compact':'')+'"><svg class="brand-mark" viewBox="0 0 80 54" aria-hidden="true"><path d="M40 26C31 4 15 4 16 18c2 10 12 15 24 15-8 4-18 10-16 18 7 3 15-6 16-19 1 13 9 22 16 19 2-8-8-14-16-18 12 0 22-5 24-15 1-14-15-14-24 8Z"/><path d="M40 27v18M37 23l-5-7M43 23l5-7"/></svg><span class="brand-script">Pérola Leite</span><span class="brand-studio">Studio</span><span class="brand-caption">SEU ESPAÇO DE GESTÃO</span></div>';};
  P.navItems=[['inicio','home','Visão geral'],['agenda','calendar','Agenda'],['clientes','users','Clientes'],['catalogo','sparkle','Serviços'],['financeiro','wallet','Financeiro'],['relatorios','file','Relatórios'],['ajustes','settings','Configurações']];
  P.menu=function(mobile){var items=P.navItems;return items.map(function(x){return '<button class="'+(mobile?'mobile-tab':'nav-item')+(P.page===x[0]?' active':'')+'" data-action="page" data-page="'+x[0]+'" type="button">'+P.icon(x[1])+'<span>'+(mobile&&x[0]==='ajustes'?'Ajustes':x[2])+'</span></button>';}).join('');};
  P.head=function(label,title,subtitle,action){return '<div class="page-heading"><div><div class="eyebrow">'+P.esc(label)+'</div><h1>'+title+'</h1><p class="subtitle">'+subtitle+'</p></div>'+(action?'<div class="actions">'+action+'</div>':'')+'</div>';};
  P.button=function(text,action,icon,klass,extra){return '<button type="button" class="btn '+(klass||'')+'" data-action="'+action+'" '+(extra||'')+'>'+(icon?P.icon(icon):'')+text+'</button>';};
  P.empty=function(icon,title,subtitle,action){return '<div class="empty"><div class="empty-icon">'+P.icon(icon)+'</div><strong>'+P.esc(title)+'</strong><p>'+P.esc(subtitle)+'</p>'+(action||'')+'</div>';};
  P.stat=function(label,value,icon,note){return '<div class="card stat"><div class="stat-icon">'+P.icon(icon)+'</div><div class="stat-label">'+label+'</div><div class="stat-value">'+value+'</div><div class="stat-note">'+(note||'')+'</div></div>';};
  P.summaryFor=function(month){var payments=P.db.payments.filter(function(p){return !p.voided&&P.monthKey(p.date)===month;});var expenses=P.db.expenses.filter(function(e){return !e.voided&&P.monthKey(e.date)===month;});var received=payments.reduce(function(s,x){return s+Number(x.amount);},0);var spent=expenses.reduce(function(s,x){return s+Number(x.amount);},0);var atend=P.db.appointments.filter(function(a){return a.status==='concluido'&&P.monthKey(a.date)===month;});return {payments:payments,expenses:expenses,received:received,spent:spent,balance:received-spent,appointments:atend};};
  P.render=function(){if(P.cloudEnabled&&!P.cloudReady)return;var app=document.getElementById('app');if(!app)return;var active=P.navItems.find(function(x){return x[0]===P.page;})||P.navItems[0];app.innerHTML='<div class="shell"><aside class="sidebar">'+P.studioLogo(false)+'<nav class="nav" aria-label="Menu principal">'+P.menu(false)+'</nav><div class="side-foot">'+(P.cloudEnabled?'<strong>Ambiente protegido</strong>Dados sincronizados com o Firebase.':'<strong>Ambiente de demonstração</strong>Dados salvos somente neste navegador. Sem servidor ou sincronização.')+'</div></aside><main class="main"><header class="topbar"><div class="crumb">Painel administrativo / <b>'+active[2]+'</b></div><div class="top-actions"><span class="pill">'+(P.cloudEnabled?'Firebase conectado':'Modo local de testes')+'</span>'+P.button('Cadastrar cliente','new-client','users','soft')+P.button('Novo agendamento','new-appt','plus','primary')+P.button('Instalar app','install-app','download','soft')+''+(P.cloudEnabled?'<button type="button" class="btn soft" data-cloud-logout>Sair</button>':'<span class="avatar">P</span>')+'</div></header><div class="mobile-top">'+P.studioLogo(true)+''+(P.cloudEnabled?'<button type="button" class="btn soft" data-cloud-logout>Sair</button>':'<div class="avatar">P</div>')+'</div><div class="content" id="page-root">'+P.renderPage()+'</div></main><nav class="mobile-tabs" aria-label="Navegação">'+P.menu(true)+'</nav><button class="mobile-fab" aria-label="Novo agendamento" data-action="new-appt" type="button">'+P.icon('plus')+'</button></div>';P.setupAgendaSticky();};
  P.renderContent=function(){if(P.cloudEnabled&&!P.cloudReady)return;var el=document.getElementById('page-root');if(el){el.innerHTML=P.renderPage();P.setupAgendaSticky();}};
  P.setupAgendaSticky=function(){
    if(P.page!=='agenda'||P.agendaMode!=='semana')return;
    var grid=document.getElementById('week-calendar-grid');
    var headers=document.getElementById('week-sticky-scroll');
    var strip=document.getElementById('mobile-week-sticky');
    if(!grid||!headers||!strip)return;
    var topbar=document.querySelector('.mobile-top');
    if(topbar)strip.style.top=Math.ceil(topbar.getBoundingClientRect().height)+'px';
    var syncing=false;
    function synchronize(source,destination){
      if(syncing||Math.abs(destination.scrollLeft-source.scrollLeft)<1)return;
      syncing=true;destination.scrollLeft=source.scrollLeft;syncing=false;
    }
    grid.addEventListener('scroll',function(){synchronize(grid,headers);},{passive:true});
    headers.addEventListener('scroll',function(){synchronize(headers,grid);},{passive:true});
    function slightlyFasterSwipe(element){
      var lastX=0,lastY=0,axis='';
      element.addEventListener('touchstart',function(event){
        if(!event.touches||event.touches.length!==1)return;
        lastX=event.touches[0].clientX;lastY=event.touches[0].clientY;axis='';
      },{passive:true});
      element.addEventListener('touchmove',function(event){
        if(!event.touches||event.touches.length!==1)return;
        var x=event.touches[0].clientX,y=event.touches[0].clientY;
        var dx=x-lastX,dy=y-lastY;
        if(!axis && (Math.abs(dx)>5||Math.abs(dy)>5))axis=Math.abs(dx)>Math.abs(dy)*1.2?'horizontal':'vertical';
        if(axis==='horizontal' && Math.abs(dx)<90 && Math.abs(dx)>0.5){
          element.scrollLeft-=dx*0.22;
        }
        lastX=x;lastY=y;
      },{passive:true});
    }
    if(window.matchMedia&&window.matchMedia('(max-width: 820px)').matches){
      slightlyFasterSwipe(grid);
      slightlyFasterSwipe(headers);
    }
    if(window.matchMedia&&window.matchMedia('(max-width: 820px)').matches){
      var dayIndex=(new Date(P.agendaDate+'T12:00:00').getDay()+6)%7;
      var dayWidth=875/7,visible=Math.max(0,grid.clientWidth-58);
      var intended=Math.max(0,58+(dayIndex+.5)*dayWidth-grid.clientWidth/2);
      grid.scrollLeft=intended;headers.scrollLeft=intended;
    }
  };
  P.renderPage=function(){switch(P.page){case 'agenda':return P.agendaPage();case 'clientes':return P.clientsPage();case 'catalogo':return P.catalogPage();case 'financeiro':return P.financePage();case 'relatorios':return P.reportsPage();case 'ajustes':return P.settingsPage();default:return P.homePage();}};
  P.homePage=function(){var t=P.today(),month=P.monthKey(t),sum=P.summaryFor(month),todayAppts=P.db.appointments.filter(function(a){return a.date===t&&a.status!=='cancelado';}).sort(function(a,b){return a.time.localeCompare(b.time);});var unpaid=P.db.appointments.filter(function(a){return a.status==='concluido'&&P.remaining(a)>0.009;});var next=P.db.appointments.filter(function(a){return a.status!=='cancelado'&&a.status!=='concluido'&&a.date>=t;}).sort(function(a,b){return (a.date+a.time).localeCompare(b.date+b.time);}).slice(0,6);
    var items=next.length?next.map(function(a){return '<button class="mini-item" style="width:100%;text-align:left;cursor:pointer" data-action="show-appt" data-id="'+a.id+'"><span class="time-pill">'+P.esc(a.time)+'</span><span class="grow"><strong>'+P.esc(P.clientLabel(a.clientId))+'</strong><small>'+P.date(a.date)+' · '+P.esc(a.serviceName||((P.find('services',a.serviceId)||{}).name)||'Serviço')+'</small></span>'+P.badge(a.status)+'</button>';}).join(''):P.empty('calendar','Agenda livre por enquanto','Seus próximos atendimentos aparecerão aqui.',P.button('Criar agendamento','new-appt','plus','soft sm'));
    var todayCount=todayAppts.length;
    return P.head('BEM-VINDA AO SEU ESPAÇO','Sua rotina, com mais leveza.','Organize seus atendimentos e acompanhe as finanças do estúdio em um só lugar.',P.button('Cadastrar cliente','new-client','users','soft')+P.button('Novo agendamento','new-appt','plus','primary'))+
      '<section class="hero card"><div><div class="eyebrow">Pérola Leite Studio · Painel particular</div><h2>Beleza nos detalhes, <em>controle em cada etapa.</em></h2><p>Da agenda ao fechamento do mês, tudo preparado para você dedicar mais tempo ao que ama fazer.</p>'+'<div class="actions">'+P.button('Abrir minha agenda','page','calendar','primary','data-page="agenda"')+P.button('Instalar aplicativo','install-app','download','soft')+'</div></div><div class="hero-ornament">'+P.studioLogo(true)+'</div></section>'+
      '<section class="stats">'+P.stat('Atendimentos hoje',todayCount,'calendar','Agenda de '+P.date(t))+P.stat('Recebido no mês',P.money(sum.received),'wallet','Recebimentos efetivos')+P.stat('A receber',P.money(unpaid.reduce(function(s,a){return s+P.remaining(a);},0)),'clock','Atendimentos concluídos')+P.stat('Clientes cadastradas',P.db.clients.filter(function(c){return c.active!==false;}).length,'users','Seu histórico em crescimento')+'</section>'+
      '<div class="two-col"><section class="card card-pad"><div class="section-head"><div><h2 class="section-title">Próximos atendimentos</h2><p class="section-sub">Sua agenda organizada por horário</p></div>'+P.button('Ver agenda','page','arrow','sm','data-page="agenda"')+'</div><div class="mini-list">'+items+'</div></section><section class="card card-pad"><div class="section-head"><div><h2 class="section-title">Resumo financeiro</h2><p class="section-sub">'+P.monthLong(month)+'</p></div>'+P.icon('trending')+'</div><div class="mini-item"><div class="grow"><strong>Entradas recebidas</strong><small>Pagamentos confirmados</small></div><b style="color:var(--green)">'+P.money(sum.received)+'</b></div><div class="mini-item"><div class="grow"><strong>Despesas</strong><small>Gastos cadastrados</small></div><b style="color:var(--red)">'+P.money(sum.spent)+'</b></div><div class="mini-item"><div class="grow"><strong>Saldo do período</strong><small>Recebido menos despesas</small></div><b>'+P.money(sum.balance)+'</b></div><div style="margin-top:17px">'+P.button('Ver financeiro','page','arrow','soft','data-page="financeiro"')+'</div></section></div>';
  };
  P.agendaPage=function(){
    var monday=P.weekStart(P.agendaDate),days=Array.from({length:7},function(_,i){return P.addDays(monday,i);});
    var showWeek=P.agendaMode==='semana',start=P.clockMins(P.db.settings.start),end=P.clockMins(P.db.settings.end);
    var height=Math.max(400,(end-start)*1.3);
    var appts=P.db.appointments.filter(function(a){return showWeek?days.includes(a.date):a.date===P.agendaDate;});
    var top=P.head('AGENDAMENTOS','Minha agenda','Atendimentos, horários bloqueados e status, com visualização adaptada ao celular.',P.button('Novo agendamento','new-appt','plus','primary')+P.button('Bloquear horário','new-block','clock','soft'));
    var nav='<div class="toolbar"><div class="toolbar-left"><button class="btn square" type="button" data-action="date-prev">'+P.icon('chevronLeft')+'</button><span class="date-title">'+(showWeek?P.date(days[0])+' a '+P.date(days[6]):P.dateLong(P.agendaDate))+'</span><button class="btn square" type="button" data-action="date-next">'+P.icon('chevronRight')+'</button>'+P.button('Hoje','date-today','','sm')+'</div><div class="toolbar-right"><div class="segmented"><button class="'+(showWeek?'active':'')+'" data-action="agenda-mode" data-mode="semana">Semana</button><button class="'+(!showWeek?'active':'')+'" data-action="agenda-mode" data-mode="dia">Dia</button></div>'+P.button('Bloquear','new-block','clock','sm')+'</div></div>';
    var legend='<div class="tab-row"><span class="status agendado">Agendado</span><span class="status confirmado">Confirmado</span><span class="status concluido">Concluído</span><span class="status cancelado">Cancelado</span></div>';
    var content='';
    if(showWeek){
      var labels='';
      for(var h=start;h<end;h+=60)labels+='<span class="time-label" style="top:'+((h-start)*1.3+2)+'px">'+P.clock(h)+'</span>';
      var headings=days.map(function(d){return '<button class="day-col '+(d===P.agendaDate?'selected':'')+'" data-action="select-day" data-date="'+d+'"><div class="day-name">'+P.weekday(d,true)+'</div><div class="day-number">'+Number(d.slice(-2))+'</div></button>';}).join('');
      var cols=days.map(function(d){
        var bookings=appts.filter(function(a){return a.date===d;}).sort(function(a,b){return a.time.localeCompare(b.time);});
        var blocks=P.db.blocks.filter(function(b){return b.date===d;});
        var booked=bookings.map(function(a){
          var y=Math.max(0,(P.clockMins(a.time)-start)*1.3),h=Math.max(37,P.duration(a)*1.3-4),service=a.serviceName||((P.find('services',a.serviceId)||{}).name)||'Serviço';
          return '<button class="booking time-booking '+(a.status==='concluido'?'done':a.status==='cancelado'?'cancel':'')+'" style="top:'+y+'px;height:'+h+'px" data-action="show-appt" data-id="'+a.id+'"><small>'+E(a.time)+' · '+P.duration(a)+'min</small><strong>'+E(P.clientLabel(a.clientId))+'</strong><div class="book-service">'+E(service)+'</div></button>';
        }).join('');
        var blocked=blocks.map(function(b){var y=Math.max(0,(P.clockMins(b.start)-start)*1.3),h=Math.max(34,(P.clockMins(b.end)-P.clockMins(b.start))*1.3-4);return '<button class="booking time-booking block" style="top:'+y+'px;height:'+h+'px" data-action="show-block" data-id="'+b.id+'"><small>'+E(b.start)+'–'+E(b.end)+'</small><strong>Bloqueado</strong><div class="book-service">'+E(b.note||'Indisponível')+'</div></button>';}).join('');
        return '<div class="day-grid-column" style="height:'+height+'px">'+booked+blocked+'</div>';
      }).join('');
      content='<div class="week-calendar" id="week-calendar-grid" aria-label="Grade semanal de horários"><div class="week-time-column"><div class="week-time-title">HORÁRIO</div><div class="week-time-track" style="height:'+height+'px">'+labels+'</div></div><div class="week-days"><div class="agenda-days">'+headings+'</div><div class="week-columns">'+cols+'</div></div></div>';
    }else{
      var arr=appts.map(function(a){return {type:'appt',id:a.id,time:a.time,item:a};}).concat(P.db.blocks.filter(function(b){return b.date===P.agendaDate;}).map(function(b){return {type:'block',id:b.id,time:b.start,item:b};})).sort(function(a,b){return a.time.localeCompare(b.time);});
      content='<div class="single-day">'+(arr.length?arr.map(function(row){var a=row.item;return '<button class="day-booking" data-action="'+(row.type==='appt'?'show-appt':'show-block')+'" data-id="'+row.id+'"><span class="at">'+P.esc(row.time)+'</span><span class="grow"><strong>'+P.esc(row.type==='appt'?P.clientLabel(a.clientId):'Horário bloqueado')+'</strong><small>'+P.esc(row.type==='appt'?(a.serviceName||((P.find('services',a.serviceId)||{}).name)||'Serviço')+' · '+P.duration(a)+' min':a.note||'Indisponível')+'</small></span>'+(row.type==='appt'?P.badge(a.status):P.badge('bloqueado'))+P.icon('chevronRight')+'</button>';}).join(''):P.empty('calendar','Nenhum horário marcado','Escolha um serviço e uma cliente para começar.',P.button('Agendar agora','new-appt','plus','primary')))+'</div>';
    }
    var stickyDays=showWeek?'<div class="mobile-week-sticky" id="mobile-week-sticky" aria-label="Dias fixos da semana"><div class="mobile-week-time-title">HORÁRIO</div><div class="mobile-week-days-viewport" id="week-sticky-scroll"><div class="agenda-days">'+headings+'</div></div></div>':'';
    return top+nav+legend+stickyDays+'<div class="agenda-card card">'+content+'</div>';
  };
  P.publicRegistrationLink='https://eulernasc.github.io/Perola_Leite_Studio/cadastro.html?convite=1';
  P.registrationSharePanel=function(){
    var url=P.publicRegistrationLink;
    var message='Olá! ✨ Seja bem-vinda ao Pérola Leite Studio. Pelo link abaixo, você pode preencher seu cadastro ou consultar seus próximos atendimentos. Caso já tenha cadastro, não é necessário preencher novamente. Esperamos você com carinho!\n\n'+url;
    return '<section class="card card-pad signup-share-panel" aria-labelledby="share-register-title">'+
      '<div class="section-head"><div><div class="eyebrow">CADASTRO DAS CLIENTES</div><h2 class="section-title" id="share-register-title">Link para enviar às clientes</h2><p class="subtitle">Copie ou compartilhe o endereço exclusivo do formulário, sem menus administrativos.</p></div></div>'+
      '<div class="signup-share-input-row"><input class="signup-share-url" type="text" readonly aria-label="Link de cadastro das clientes" value="'+P.esc(url)+'">'+
      P.button('Copiar link','copy-signup-link','file','primary')+'</div>'+
      '<div class="signup-share-actions"><a class="btn soft" href="https://wa.me/?text='+encodeURIComponent(message)+'" target="_blank" rel="noopener noreferrer">'+P.icon('arrow')+'Enviar pelo WhatsApp</a>'+
      '<a class="btn soft" href="./cadastro.html" target="_blank" rel="noopener noreferrer">'+P.icon('users')+'Visualizar formulário</a></div>'+
      '<p class="signup-share-warning">'+(P.cloudEnabled?'<strong>Cadastro integrado:</strong> novas solicitações são processadas automaticamente com o painel conectado. CPF existente não é duplicado nem alterado. Aguarde a validação final antes de compartilhar com clientes reais.':'<strong>Ambiente local de testes:</strong> cadastros feitos em outro celular ainda não aparecem neste ADM. Não utilize dados reais.')+'</p>'+
      '</section>';
  };
  P.clientsPage=function(){
    var active=P.db.clients.filter(function(c){return c.active!==false;}).sort(function(a,b){return a.name.localeCompare(b.name,'pt-BR');});
    var inactive=P.db.clients.filter(function(c){return c.active===false;}).sort(function(a,b){return a.name.localeCompare(b.name,'pt-BR');});
    var rows=active.map(function(c){
      var n=P.db.appointments.filter(function(a){return a.clientId===c.id;}).length;
      return '<tr data-client-filter="'+P.esc(P.norm(c.name+' '+c.cpf))+'"><td><strong>'+P.esc(c.name)+'</strong></td><td>'+P.esc(P.cpfFormat(c.cpf))+'</td><td>'+P.esc(P.phoneFormat(c.phone)||'—')+'</td><td>'+P.esc(P.formatAddress(c)||'—')+'</td><td>'+n+'</td><td><div class="client-actions">'+P.button('Histórico','history-client','clock','sm','data-id="'+c.id+'"')+P.button('Editar','edit-client','edit','sm','data-id="'+c.id+'"')+P.button('Desativar','deactivate-client','minus','sm','data-id="'+c.id+'"')+P.button('Excluir','delete-client','trash','sm danger','data-id="'+c.id+'"')+'</div></td></tr>';
    }).join('');
    var inactiveRows=inactive.map(function(c){
      return '<div class="mini-item"><span class="grow"><strong>'+P.esc(c.name)+'</strong><small>'+P.esc(P.cpfFormat(c.cpf))+' · Cadastro desativado · não aparece nos novos agendamentos</small></span>'+P.button('Ativar','restore-client','check','soft sm','data-id="'+c.id+'"')+P.button('Excluir definitivamente','delete-client','trash','sm danger','data-id="'+c.id+'"')+'</div>';
    }).join('');
    return P.head('CADASTRO','Minhas clientes','Desative para impedir novos agendamentos; exclua definitivamente para remover o cadastro e seus dados pessoais.',P.button('Cadastrar cliente','new-client','plus','primary')+'<a class="btn soft" href="./cadastro.html" target="_blank" rel="noopener noreferrer">'+P.icon('users')+'Página de cadastro</a>')+
    P.registrationSharePanel()+'<div class="card card-pad"><div class="toolbar"><div class="toolbar-left"><div class="search">'+P.icon('search')+'<input type="search" data-filter="clients" placeholder="Buscar por nome ou CPF..." autocomplete="off" aria-label="Buscar clientes"></div></div><div class="toolbar-right"><span class="pill">'+active.length+' ativas</span>'+P.button('Nova cliente','new-client','plus','soft sm')+'</div></div>'+
    (active.length?'<div class="table-scroller"><table class="list-table"><thead><tr><th>Cliente</th><th>CPF</th><th>Telefone</th><th>Endereço</th><th>Agendamentos</th><th>Ações</th></tr></thead><tbody>'+rows+'</tbody></table></div>':P.empty('users','Nenhuma cliente ativa','Cadastre uma cliente ou ative uma das desativadas.',P.button('Cadastrar cliente','new-client','plus','primary')))+
    '</div>'+
    (inactive.length?'<section class="card card-pad" style="margin-top:17px"><div class="section-head"><div><h2 class="section-title">Clientes desativadas ('+inactive.length+')</h2><p class="section-sub">Cadastros preservados e reversíveis. Use Ativar ou Excluir definitivamente.</p></div></div><div class="mini-list">'+inactiveRows+'</div></section>':'');
  };
  P.catalogPage=function(){var services=P.catalogType==='services';var rows=P.db[P.catalogType].slice().sort(function(a,b){return Number(b.active)-Number(a.active)||a.name.localeCompare(b.name);});return P.head('CATÁLOGO','Serviços e complementos','Personalize preços, tempo de atendimento, fotos e adicionais. Valores podem ser ajustados ao concluir.',P.button('Adicionar '+(services?'serviço':'complemento'),'new-item','plus','primary'))+'<div class="tab-row"><button class="tab '+(services?'active':'')+'" data-action="catalog-tab" data-type="services">Serviços ('+P.db.services.length+')</button><button class="tab '+(!services?'active':'')+'" data-action="catalog-tab" data-type="addons">Complementos ('+P.db.addons.length+')</button></div><div class="catalog-grid">'+rows.map(function(item){return '<article class="card catalog-card"><div class="catalog-img">'+(item.image?'<img src="'+P.esc(item.image)+'" alt="Foto de '+P.esc(item.name)+'">':P.icon('sparkle'))+'</div><h3>'+P.esc(item.name)+'</h3><p>'+P.esc(item.description||(services?'Serviço principal do catálogo':'Adicional de atendimento'))+'</p><div class="price">'+(item.startingAt?'A partir de ':'')+P.money(item.price)+(item.perUnit?' /unidade':'')+'</div><div class="meta">'+(services?item.minutes+' min':item.minutes?'+ '+item.minutes+' min':'Duração flexível')+(item.active?'':' · Inativo')+'</div><div class="footer"><span class="pill">'+(item.active?'Disponível':'Inativo')+'</span>'+P.button('Editar','edit-item','edit','sm','data-id="'+item.id+'"')+'</div></article>';}).join('')+'</div>';
  };
  P.financePage=function(){var month=P.financeMonth,sum=P.summaryFor(month),unpaid=P.db.appointments.filter(function(a){return a.status==='concluido'&&P.remaining(a)>0.009;});var receivedRows=sum.payments.slice().sort(function(a,b){return b.date.localeCompare(a.date)||b.createdAt.localeCompare(a.createdAt);});var expenseRows=sum.expenses.slice().sort(function(a,b){return b.date.localeCompare(a.date);});var tab=P.financeTab;
    var head=P.head('CONTROLE FINANCEIRO','Financeiro do estúdio','Pagamentos por atendimento, despesas e valores ainda pendentes de recebimento.',P.button('Nova despesa','new-expense','plus','primary'));
    var filters='<div class="toolbar"><div class="toolbar-left">'+P.monthControl("finance-month",month)+'</div><div class="toolbar-right">'+P.button('Nova despesa','new-expense','plus','soft sm')+'</div></div>';
    var stats='<div class="finance-summary"><div class="card stat"><div class="fin-label">Recebido no mês</div><div class="fin-total positive">'+P.money(sum.received)+'</div><small>'+sum.payments.length+' lançamento(s)</small></div><div class="card stat"><div class="fin-label">Despesas</div><div class="fin-total negative">'+P.money(sum.spent)+'</div><small>'+sum.expenses.length+' despesa(s)</small></div><div class="card stat"><div class="fin-label">Saldo do mês</div><div class="fin-total">'+P.money(sum.balance)+'</div><small>Regime de caixa</small></div></div>';
    var tabs='<div class="tab-row"><button class="tab '+(tab==='recebimentos'?'active':'')+'" data-action="finance-tab" data-tab="recebimentos">Recebimentos</button><button class="tab '+(tab==='pendencias'?'active':'')+'" data-action="finance-tab" data-tab="pendencias">A receber ('+unpaid.length+')</button><button class="tab '+(tab==='despesas'?'active':'')+'" data-action="finance-tab" data-tab="despesas">Despesas</button></div>';
    var content='';
    if(tab==='recebimentos'){content=receivedRows.length?'<div class="table-scroller"><table class="list-table"><thead><tr><th>Recebido em</th><th>Cliente / CPF</th><th>Serviço</th><th>Pagamento</th><th>Valor</th><th>Ações</th></tr></thead><tbody>'+receivedRows.map(function(p){var snap=p.snapshot||{};return '<tr><td>'+P.date(p.date)+'</td><td><strong>'+P.esc(snap.clientName||'Cliente')+'</strong><br><small>'+P.esc(P.cpfFormat(snap.cpf))+'</small></td><td>'+P.esc(snap.serviceText||'Atendimento')+'</td><td>'+P.esc(p.method)+'</td><td class="money">+ '+P.money(p.amount)+'</td><td><div class="finance-actions">'+P.button('Editar','edit-payment','edit','sm','data-id="'+p.id+'"')+P.button('Excluir','void-payment','trash','sm danger','data-id="'+p.id+'"')+'</div></td></tr>';}).join('')+'</tbody></table></div>':P.empty('money','Nenhum recebimento neste mês','Ao concluir um atendimento e registrar o pagamento, ele aparecerá aqui.');}
    else if(tab==='pendencias'){content=unpaid.length?'<div class="table-scroller"><table class="list-table"><thead><tr><th>Atendimento</th><th>Cliente</th><th>Serviço</th><th>Falta receber</th><th></th></tr></thead><tbody>'+unpaid.map(function(a){return '<tr><td>'+P.date(a.date)+'</td><td><strong>'+P.esc(P.clientLabel(a.clientId))+'</strong></td><td>'+P.esc(a.serviceName||'Atendimento')+'</td><td class="money">'+P.money(P.remaining(a))+'</td><td>'+P.button('Receber','receive','plus','sm primary','data-id="'+a.id+'"')+'</td></tr>';}).join('')+'</tbody></table></div>':P.empty('check','Tudo em dia','Não há pagamentos pendentes registrados.');}
    else{content=expenseRows.length?'<div class="table-scroller"><table class="list-table"><thead><tr><th>Data</th><th>Descrição</th><th>Categoria</th><th>Pagamento</th><th>Valor</th><th></th></tr></thead><tbody>'+expenseRows.map(function(x){return '<tr><td>'+P.date(x.date)+'</td><td><strong>'+P.esc(x.title)+'</strong></td><td>'+P.esc(x.category||'Outras')+'</td><td>'+P.esc(x.method||'—')+'</td><td style="color:var(--red);font-weight:800">- '+P.money(x.amount)+'</td><td><div class="finance-actions">'+P.button('Editar','edit-expense','edit','sm','data-id="'+x.id+'"')+P.button('Excluir','void-expense','trash','sm danger','data-id="'+x.id+'"')+'</div></td></tr>';}).join('')+'</tbody></table></div>':P.empty('wallet','Nenhuma despesa cadastrada','Cadastre materiais, aluguel e outros custos para acompanhar seu saldo.',P.button('Adicionar despesa','new-expense','plus','soft'));}
    return head+filters+stats+tabs+'<div class="card card-pad">'+content+'</div>';
  };
  P.reportsPage=function(){var sum=P.summaryFor(P.reportMonth);return P.head('FECHAMENTO MENSAL','Relatório para contador','Resumo profissional e relação cronológica de cada recebimento, incluindo CPF, endereço e serviço.',P.button('Gerar PDF','pdf','file','primary'))+'<div class="report-cover"><div><div class="eyebrow">Documento contábil de apoio</div><h2>Fechamento de '+P.monthLong(P.reportMonth)+'</h2><p>O PDF traz uma visão geral do mês e, em seguida, todos os lançamentos individuais. A mesma cliente pode aparecer em várias linhas.</p></div><span class="seal">Pérola Leite</span></div><section class="stats">'+P.stat('Total recebido',P.money(sum.received),'wallet',sum.payments.length+' recebimentos')+P.stat('Despesas',P.money(sum.spent),'minus',sum.expenses.length+' despesas')+P.stat('Saldo',P.money(sum.balance),'trending','Entradas menos saídas')+P.stat('Atendimentos',String(sum.appointments.length),'calendar','Realizados no mês')+'</section><div class="card card-pad"><div class="section-head"><h2 class="section-title">Preparar relatório</h2></div><div class="field-grid"><label class="field"><span style="display:block;font-size:11px;font-weight:800;margin-bottom:7px">Competência</span>'+P.monthControl("report-month",P.reportMonth)+'</label></div><div class="report-checks"><div class="checkline">'+P.icon('check')+'<div><strong>Identificação completa da cliente</strong><small>Nome, CPF e endereço no detalhamento de cada recebimento.</small></div></div><div class="checkline">'+P.icon('check')+'<div><strong>Lançamentos em ordem cronológica</strong><small>Data do atendimento, data do pagamento, serviço, forma e valor.</small></div></div><div class="checkline">'+P.icon('check')+'<div><strong>Resumo e despesas</strong><small>Total recebido por forma de pagamento, despesas e resultado do período.</small></div></div></div><div class="actions">'+P.button('Baixar PDF','pdf','download','primary')+P.button('Exportar CSV','csv','download','soft')+'</div><div class="notice" style="margin-top:18px"><strong>Importante</strong>O PDF é um relatório gerencial para apoiar o contador, não substitui documento fiscal ou escrituração obrigatória. Dados de CPF e endereço devem ser tratados com cuidado.</div></div>';
  };
  P.settingsPage=function(){return P.head('PREFERÊNCIAS','Configurações','Controle os dados do estúdio, horários e cópias de segurança.')+'<div class="two-col"><div class="card card-pad"><div class="section-head"><h2 class="section-title">Dados do estúdio</h2></div><form data-form="settings" class="form-stack"><div class="field"><label for="studioName">Nome</label><input id="studioName" name="studio" required value="'+P.esc(P.db.settings.studio)+'"></div><div class="field-grid"><div class="field"><label>Início do expediente</label><input type="time" name="start" value="'+P.esc(P.db.settings.start)+'"></div><div class="field"><label>Fim do expediente</label><input type="time" name="end" value="'+P.esc(P.db.settings.end)+'"></div></div><button class="btn primary" type="submit">'+P.icon('check')+'Salvar preferências</button></form></div><div class="card card-pad"><div class="section-head"><h2 class="section-title">Cópia de segurança</h2></div><p class="subtitle" style="margin-bottom:18px">'+(P.cloudEnabled?'Os registros administrativos são salvos na nuvem. Exporte backups periodicamente e guarde-os em local seguro.':'Os registros permanecem neste navegador. Faça backups frequentes enquanto testamos, pois limpar os dados do navegador apaga o conteúdo.')+'</p><div class="actions">'+P.button('Instalar aplicativo','install-app','download','primary')+P.button('Exportar backup','backup','download','soft')+'<label class="btn">'+P.icon('upload')+'Importar backup<input type="file" accept="application/json,.json" id="importBackup" style="display:none"></label>'+(P.cloudEnabled?'':P.button('Limpar dados locais','reset','','danger'))+'</div><hr class="form-divider"><div class="notice"><strong>Cadastro e consulta de clientes</strong><a href="./cadastro.html" target="_blank" rel="noopener noreferrer">Abrir página pública de cadastro</a>. A página permite cadastrar clientes e consultar atendimentos pelo CPF, sem acesso ao painel administrativo. Aguarde a validação final antes do uso real.</div><hr class="form-divider"><div class="notice">'+(P.cloudEnabled?'<strong>Acesso administrativo restrito</strong>Não compartilhe o login administrativo. Mantenha cópias de segurança em local protegido.':'<strong>Versão de demonstração, sem login real</strong>Não insira CPF ou endereço de clientes reais. O repositório é público e os dados locais não possuem autenticação nem sincronização. Implementaremos a proteção quando houver backend.')+'</div></div></div>';
  };
  // Recebe cadastros criados pela página pública em outra aba do mesmo navegador.
  function updateFromLocalPublicRegistration(){
    if(!P.importPublicRegistrations)return;
    var count=P.importPublicRegistrations();
    if(count){
      P.renderContent();
      if(P.toast)P.toast(count===1?'Nova cliente recebida do cadastro público.':count+' novas clientes recebidas do cadastro público.');
    }
  }
  if(window.addEventListener){
    window.addEventListener('storage',function(event){if(event.key===P.publicInboxKey)updateFromLocalPublicRegistration();});
    window.addEventListener('focus',updateFromLocalPublicRegistration);
  }
  P.render();
})();