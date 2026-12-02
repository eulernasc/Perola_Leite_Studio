const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const path = require('node:path');

const project = path.join(__dirname, '..');
const nodes = {
  app: {innerHTML:''},
  'page-root': {innerHTML:''},
  'modal-root': {innerHTML:''},
  'calendar-root': {innerHTML:''},
  'time-root': {innerHTML:''},
  'toast-root': {innerHTML:''}
};
const storage = new Map();
const downloads=[];
let lastPdfBlob=null;
const document = {
  getElementById: id => nodes[id] || null,
  addEventListener: () => {},
  querySelectorAll: () => [],
  createElement: tag => ({ href:'', download:'', click(){downloads.push(this.download)}, remove(){} }),
  body: {appendChild(){}},
  documentElement: {classList:{add(){},remove(){},contains(){return false;}}}
};
const ctx = {
  window: {innerWidth: 390},
  document,
  localStorage: {
    getItem: key => storage.has(key) ? storage.get(key) : null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: key => storage.delete(key)
  },
  setTimeout: () => 0,
  clearTimeout: () => {},
  console,
  Date,
  Math,
  Number,
  String,
  Array,
  JSON,
  Intl,
  URL: {createObjectURL(blob){lastPdfBlob=blob;return 'blob:test'},revokeObjectURL(){}},
  Blob,
};
vm.createContext(ctx);
['data.js','calendar-ui.js','time-ui.js','app.js','forms.js','pdf.js'].forEach(name => {
  vm.runInContext(fs.readFileSync(path.join(project,name),'utf8'),ctx,{filename:name});
});
const P = ctx.window.PL;
assert.equal(P.db.services.length,7,'sete serviços iniciais');
assert.equal(P.db.addons.length,5,'cinco complementos iniciais');
assert.equal(P.cpfValid('529.982.247-25'),true);
assert.equal(P.cpfValid('111.111.111-11'),false);
assert.equal(P.phoneFormat('55555555555'),'(55) 55555-5555','celular brasileiro com nove dígitos');
assert.equal(P.phoneFormat('3533334444'),'(35) 3333-4444','telefone fixo com oito dígitos');
assert.equal(P.phoneFormat('(35) 99999-8888'),'(35) 99999-8888','máscara idempotente');
assert.equal(P.phoneFormat(''),'', 'telefone opcional vazio');
P.navItems.forEach(([page]) => {
  P.page=page;
  P.render();
  assert.ok(nodes.app.innerHTML.length > 1500,page+' deve renderizar');
});
assert.ok(nodes.app.innerHTML.includes('Modo local')||P.page==='ajustes');
assert.ok(P.reportsPage().includes('CPF'));
assert.ok(P.reportsPage().includes('endereço'));
assert.ok(P.reportsPage().includes('calendar-trigger'),'relatório deve usar calendário customizado');
assert.ok(P.financePage().includes('calendar-trigger'),'financeiro deve usar calendário customizado');
assert.ok(P.calendarField('date','Data',P.today(),true).includes('calendar-trigger'),'agendamentos devem usar seletor próprio');
assert.ok(P.settingsPage().includes('install-app'),'botão de instalação PWA configurado');
assert.ok(P.timeField('time','Horário','09:00',true).includes('data-time-trigger'),'seletor inteiro clicável');
assert.ok(P.homePage().includes('data-action="new-client"'),'atalho para cadastrar cliente no início');
assert.ok(P.financePage().includes('data-action="new-expense"'),'financeiro com ação de despesa');
const indexHTML=fs.readFileSync(path.join(project,'index.html'),'utf8');
assert.match(indexHTML,/property="og:image"[^>]+social-preview\.png/,'imagem social Open Graph');
assert.match(indexHTML,/site\.webmanifest/,'manifest PWA');
assert.match(indexHTML,/pwa\.js/,'script de instalação');
assert.match(indexHTML,/calendar-ui\.js/,'script de calendário');
assert.match(indexHTML,/time-ui\.js/,'script de horário');
assert.match(indexHTML,/pdf\.js/,'gerador PDF direto');
const publicHTML=fs.readFileSync(path.join(project,'cadastro.html'),'utf8');
const publicCSS=fs.readFileSync(path.join(project,'cadastro.css'),'utf8');
const publicJS=fs.readFileSync(path.join(project,'cadastro.js'),'utf8');
assert.match(publicHTML,/<form id="publicRegistration"/,'formulário público independente');
assert.match(publicHTML,/Bem-vinda ao Pérola Leite Studio/,'título profissional do formulário');
assert.match(publicHTML,/<meta property="og:title" content="Cadastro de cliente \| Pérola Leite Studio">/,'título para compartilhamento');
assert.match(publicHTML,/<meta property="og:image" content="https:\/\/eulernasc\.github\.io\/Perola_Leite_Studio\/assets\/convite-preview-v21\.png">/,'imagem publicada no preview do cadastro');
assert.match(publicHTML,/<meta property="og:image:secure_url"/,'URL de imagem HTTPS');
assert.match(publicHTML,/property="og:url" content="https:\/\/eulernasc\.github\.io\/Perola_Leite_Studio\/cadastro\.html\?convite=21"/,'URL Open Graph corresponde ao link compartilhado');
assert.match(publicHTML,/<meta property="og:image:width" content="1200">/,'imagem no formato 1200px');
assert.match(publicHTML,/<meta property="og:image:height" content="630">/,'imagem no formato 630px');
assert.match(publicHTML,/<meta name="twitter:card" content="summary_large_image">/,'prévia para redes sociais');
assert.ok(fs.statSync(path.join(project,'assets','social-preview.png')).size>10000,'arquivo de preview PNG existente e não vazio');
assert.doesNotMatch(publicHTML,/Seu cadastro, com carinho/,'remover texto infantilizado');
assert.match(publicHTML,/street/,'formulário com rua');
assert.match(publicHTML,/neighborhood/,'formulário com bairro');
assert.match(publicHTML,/cpf/,'formulário com CPF');
assert.match(publicHTML,/cadastrar|cadastro/i,'formulário de cadastro');
assert.doesNotMatch(publicHTML,/src="\.\/app\.js"|src="\.\/data\.js"|src="\.\/forms\.js"/,'não carregar scripts administrativos no formulário público');
assert.doesNotMatch(publicHTML,/href="\.\/index\.html"|href="\.\/"/,'nenhum link ao painel no cadastro público');
assert.doesNotMatch(publicHTML,/Integração em validação/i,'aviso de validação removido');
assert.match(publicHTML,/Para corrigir ou solicitar a exclusão de dados pessoais/);
const inviteImage=fs.readFileSync(path.join(project,'assets','convite-preview-v21.png'));
assert.equal(inviteImage.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
assert.equal(inviteImage.readUInt32BE(16),1200);
assert.equal(inviteImage.readUInt32BE(20),630);
assert.ok(inviteImage.length<300000);

assert.doesNotMatch(publicHTML,/src="\.\/cadastro-storage\.js"/,'página pública não lê dados locais');
assert.match(publicCSS,/font-size:16px/,'inputs sem zoom no iPhone');
assert.match(publicCSS,/\.form-grid\[hidden\]/,'conclusão esconde os campos');
assert.match(publicJS,/PLSRegistration\.register\(item\)/,'cadastro público envia à API');
assert.match(publicHTML,/CPF já cadastrado/);
assert.match(publicJS,/status==='already_registered'/);
assert.match(publicJS,/Cadastro enviado com sucesso!/);
assert.match(publicJS,/Cadastro em processamento/);
assert.match(publicHTML,/id="successLookupButton"/);
assert.match(publicJS,/successLookup\.addEventListener\('click',function\(\)\{openLookup\(successLookup\);\}\)/);
assert.doesNotMatch(publicHTML,/Solicitação recebida!/);
assert.match(P.clientsPage(),/href="\.\/cadastro\.html"/,'link de acesso ao cadastro público no painel de clientes');
const sharing=P.clientsPage();
assert.match(sharing,/Link para enviar às clientes/,'painel de compartilhamento aparece na área Clientes');
assert.match(sharing,/data-action="copy-signup-link"/,'botão Copiar link');
assert.match(sharing,/cadastro\.html\?convite=21/,'URL estável para atualizar cache de convite no WhatsApp');
assert.match(sharing,/https:\/\/wa\.me\/\?text=/,'atalho para compartilhar pelo WhatsApp');
assert.match(sharing,/cadastro\.html/,'link abre formulário correto');
assert.match(sharing,/outro celular ainda não aparecem|outros celulares ainda não aparecem/,'aviso de limitação da sincronização');
assert.match(fs.readFileSync(path.join(project,'forms.js'),'utf8'),/navigator\.clipboard\.writeText\(url\)/,'copiar link funciona com API de clipboard');
vm.runInContext(fs.readFileSync(path.join(project,'cadastro-storage.js'),'utf8'),ctx,{filename:'cadastro-storage.js'});
const publicRegistration=ctx.window.PLSRegistration;
assert.match(publicHTML,/id="appointmentLookup"/,'modal de consulta pública');
assert.match(publicJS,/PLSRegistration\.consult\(requested\)/,'consulta apenas pelo CPF');
assert.match(publicJS,/multiple=response\.appointments\.length>1/,'cards compactos somente com mais de um atendimento');
assert.match(publicJS,/panel\.hidden=true/,'múltiplos atendimentos iniciam recolhidos');
assert.match(publicJS,/item\.panel\.hidden=!open/,'somente o card selecionado fica expandido');
assert.match(publicJS,/var open=i===index/,'expansão exclusiva');
assert.match(publicJS,/aria-expanded/,'estado acessível da expansão');
assert.match(publicJS,/lookupClose\.addEventListener\('click',function\(\)\{lookup\.close\(\);\}\)/,'botão X fecha a consulta');
assert.match(publicJS,/lookup\.addEventListener\('cancel',function\(e\)\{e\.preventDefault\(\);\}\)/,'Escape e cancelamento nativo não fecham a consulta');
assert.doesNotMatch(publicJS,/lookup\.addEventListener\('click'/,'toque fora não fecha a consulta');
assert.match(publicJS,/button\.getAttribute\('aria-expanded'\)==='true'\?-1:i/,'toque novamente recolhe o card');
assert.match(publicJS,/detail\(panel,'Serviço',a\.service\)/,'atendimento único exibe o serviço completo');
assert.match(publicCSS,/\.lookup-details\[hidden\]/,'detalhes recolhidos não ocupam espaço');
const lookupBackup=ctx.localStorage.getItem(publicRegistration.adminKey);
ctx.localStorage.setItem(publicRegistration.adminKey,JSON.stringify({clients:[{id:'lookupA',name:'Mariana Teste',cpf:'11144477735'},{id:'lookupB',cpf:'52998224725'}],appointments:[{clientId:'lookupA',date:'2099-02-01',time:'14:30',status:'agendado',serviceName:'Blindagem',basePrice:80,priceOverride:90,serviceMinutes:60,addons:[{name:'Reparo',price:10,qty:2,minutes:5},{name:'Especial',price:20,qty:4,specialTotal:30,minutes:5}],discount:5,privateNote:'não divulgar'},{clientId:'lookupA',date:'2099-01-01',time:'09:00',status:'confirmado'},{clientId:'lookupA',date:'2099-01-01',time:'10:00',status:'cancelado'},{clientId:'lookupA',date:'2099-01-01',time:'11:00',status:'concluido'},{clientId:'lookupB',date:'2099-01-01',time:'12:00',status:'agendado'},{clientId:'lookupA',date:'2000-01-01',time:'09:00',status:'agendado'}]}));
const lookupBefore=ctx.localStorage.getItem(publicRegistration.adminKey);
const lookupFound=publicRegistration.consult('111.444.777-35');
assert.equal(lookupFound.ok,true);
assert.equal(lookupFound.appointments.length,2);
assert.equal(lookupFound.appointments[0].time,'09:00');
assert.equal(lookupFound.appointments[1].time,'14:30');
assert.equal(Object.keys(lookupFound.appointments[0]).sort().join(','),'addons,date,minutes,service,status,time,total');
assert.equal(lookupFound.firstName,'Mariana');
assert.equal(lookupFound.appointments[1].service,'Blindagem');
assert.equal(lookupFound.appointments[1].total,135);
assert.equal(lookupFound.appointments[1].minutes,90);
assert.equal(lookupFound.appointments[1].addons[0].qty,2);
assert.equal(lookupFound.appointments[0].total,null,'não inventa preço ausente');
assert.equal(lookupFound.appointments[1].privateNote,undefined,'não expõe observações internas');
assert.equal(publicRegistration.consult('00000000000').appointments.length,0);
assert.equal(publicRegistration.consult('52998224725').appointments[0].time,'12:00');
assert.equal(ctx.localStorage.getItem(publicRegistration.adminKey),lookupBefore,'consulta não altera dados');
if(lookupBackup===null)ctx.localStorage.removeItem(publicRegistration.adminKey);else ctx.localStorage.setItem(publicRegistration.adminKey,lookupBackup);
const reg=publicRegistration.register({name:'Cadastro Fictício Público',cpf:'11144477735',street:'Rua Teste',number:'45',neighborhood:'Centro',city:'Cidade Exemplo',state:'MG'});
assert.equal(reg.ok,true,'cadastro público válido salvo na fila');
assert.equal(P.importPublicRegistrations(),1,'cadastro importado pela administração');
assert.ok(P.clientsPage().includes('Cadastro Fictício Público'),'cliente pública aparece na administração');
assert.equal(P.importPublicRegistrations(),0,'cadastro não pode ser importado duas vezes');
assert.equal(P.removeClient(reg.id).kind,'deleted','exclusão definitiva sem histórico');
assert.ok(!P.clientsPage().includes('Cadastro Fictício Público'),'cliente excluída deixa a listagem');

const sw=fs.readFileSync(path.join(project,'sw.js'),'utf8');
assert.match(sw,/url\.pathname\.endsWith\('\/cadastro\.html'\)/,'PWA não retorna administração no lugar do cadastro público');
assert.match(fs.readFileSync(path.join(project,'styles.css'),'utf8'),/font-size:16px!important/,'campos administrativos sem zoom no iPhone');
assert.equal((indexHTML.match(/src="\.\/pdf\.js"/g)||[]).length,1,'PDF carregado apenas uma vez');
assert.equal((indexHTML.match(/src="\.\/time-ui\.js"/g)||[]).length,1,'horário carregado apenas uma vez');
const manifest=JSON.parse(fs.readFileSync(path.join(project,'site.webmanifest'),'utf8'));
assert.equal(manifest.display,'standalone');
for(const asset of [
 'assets/brand-icon.svg','assets/social-preview.png','assets/favicon-32.png',
 'assets/icon-192.png','assets/icon-512.png','assets/icon-maskable-512.png','assets/apple-touch-icon.png'
])assert.ok(fs.existsSync(path.join(project,asset)),'arquivo necessário: '+asset);
const css=fs.readFileSync(path.join(project,'styles.css'),'utf8');
assert.match(css,/image-uploader input\[type=file\]\.file-hidden/,'arquivo nativo oculto');
assert.match(css,/picker-month-grid/,'calendário mensal do estúdio');
assert.match(css,/body\.modal-open/,'trava de rolagem do fundo');
assert.match(css,/\.mobile-week-sticky\s*\{/,'faixa sticky de dias');
assert.match(css,/position:sticky;/,'sticky position no celular');
assert.match(css,/\.time-trigger/,'seletor de hora personalizado');
assert.match(css,/\.field input\[type="checkbox"\]/,'checkbox personalizado');
assert.ok(css.includes('.mobile-top .brand .brand-mark'),'borboleta acessível no topo mobile');
assert.ok(css.includes('display:block!important'),'ícone visível mesmo com regra anterior de ocultação');
const forms=fs.readFileSync(path.join(project,'forms.js'),'utf8');
assert.match(forms,/case 'install-app'/,'ação instalar');
assert.match(forms,/case 'choose-image'/,'ação escolher foto');
assert.match(forms,/case 'edit-payment'/,'editar recebimento');
assert.match(forms,/case 'void-payment'/,'excluir recebimento com auditoria');
assert.match(forms,/case 'void-expense'/,'excluir despesas com auditoria');
assert.match(forms,/case 'delete-appt'/,'excluir agendamento');
assert.match(forms,/P\.generatePDF\(\)/,'download direto do PDF');
assert.doesNotMatch(forms,/\.print\(\)/,'não deve abrir impressão');
for(const name of ['street','number','neighborhood','city','state','complement']){
 assert.ok(forms.includes(name),'campo de endereço: '+name);
}
assert.ok(P.clientsPage().includes('Lavras/MG')===false,'listagem ainda vazia antes de incluir cliente');
assert.doesNotMatch(forms,/type="date"/,'sem campos nativos de data nos formulários');

assert.ok(P.agendaPage().includes('week-calendar') || P.agendaMode==='dia','agenda semanal com grade proporcional');
P.agendaMode='semana';
P.page='agenda';
const stickyHTML=P.agendaPage();
assert.match(stickyHTML,/id="mobile-week-sticky"/,'dias da semana fixos na agenda mobile');
assert.match(stickyHTML,/id="week-sticky-scroll"/,'faixa de dias com rolagem sincronizada');
assert.match(stickyHTML,/id="week-calendar-grid"/,'grade semanal com identificador para sincronização');
assert.equal((stickyHTML.match(/data-action="select-day"/g)||[]).length,14,'sete dias no desktop e sete na faixa fixa do mobile');
const captures={};
function scrollingElement(){return {scrollLeft:0,clientWidth:390,addEventListener(type,fn){this[type]=fn;}};}
const fakeGrid=scrollingElement(),fakeDays=scrollingElement(),fakeStrip={style:{}};
nodes['week-calendar-grid']=fakeGrid;
nodes['week-sticky-scroll']=fakeDays;
nodes['mobile-week-sticky']=fakeStrip;
document.querySelector=()=>({getBoundingClientRect:()=>({height:73})});
ctx.window.matchMedia=()=>({matches:true});
P.setupAgendaSticky();
assert.equal(fakeStrip.style.top,'73px','faixa fixa respeita altura da logo');
fakeGrid.scrollLeft=250;fakeGrid.scroll();
assert.equal(fakeDays.scrollLeft,250,'cabeçalho acompanha a grade horizontal');
fakeDays.scrollLeft=105;fakeDays.scroll();
assert.equal(fakeGrid.scrollLeft,105,'grade acompanha a faixa horizontal');
fakeGrid.touchstart({touches:[{clientX:230,clientY:70}]});
fakeGrid.touchmove({touches:[{clientX:190,clientY:71}]});
assert.ok(fakeGrid.scrollLeft>110&&fakeGrid.scrollLeft<120,'gesto horizontal 22% mais ágil sem exagero');
delete nodes['week-calendar-grid'];delete nodes['week-sticky-scroll'];delete nodes['mobile-week-sticky'];
P.agendaMode='dia';P.page='inicio';

const oldClient={name:'Cadastro anterior',address:'Avenida Antiga, 50'};
assert.equal(P.formatAddress(oldClient),'Avenida Antiga, 50','endereço antigo continua acessível');
const c={id:'cliente-ficticia',name:'Cliente Fictícia',cpf:'52998224725',
  street:'Rua Exemplo',number:'100',neighborhood:'Centro',city:'Lavras',state:'MG',
  complement:'Sala 2',address:'Rua Exemplo, 100'};
assert.equal(P.formatAddress(c),'Rua Exemplo, 100, Sala 2 - Centro - Lavras/MG','endereço estruturado e bem formatado');
P.db.clients.push(c);
assert.ok(P.clientsPage().includes('Lavras/MG'),'listagem mostra endereço formatado');
c.phone='35999998888';
assert.ok(P.clientsPage().includes('(35) 99999-8888'),'listagem deve aplicar máscara');

const a={
  id:'agendamento-teste',clientId:c.id,serviceId:'serv_1',
  serviceName:'Alongamento Completo',basePrice:185,serviceMinutes:90,
  addons:[{id:'addon_4',name:'Francesinha',price:30,qty:1,minutes:15}],
  date:P.today(),time:'10:00',status:'confirmado'
};
P.db.appointments.push(a);
assert.ok(P.clientsPage().includes('data-action="delete-client"'),'excluir definitivamente está ao lado de editar');
assert.ok(P.clientsPage().includes('data-action="deactivate-client"'),'desativar é uma ação diferente');
assert.equal(P.setClientActive(c.id,false),true,'desativar cliente com histórico');
assert.equal(c.active,false,'desativar preserva o cadastro');
assert.ok(P.clientsPage().includes('data-action="restore-client"'),'cliente desativada pode ser ativada');
assert.ok(P.clientsPage().includes('data-action="delete-client"'),'cliente desativada também pode ser excluída');
assert.ok(!P.active('clients').some(function(x){return x.id===c.id;}),'desativação retira cliente de novos agendamentos');
assert.equal(P.restoreClient(c.id),true,'ativar cliente desativada');
assert.equal(c.active,true,'cadastro reativado continua íntegro');

assert.equal(P.total(a),215);
assert.equal(P.duration(a),105);
assert.equal(P.overlap(a.date,'10:30',30),true,'conflito');
assert.equal(P.overlap(a.date,'12:00',30),false,'sem conflito');
P.db.services[0].price=240;
assert.equal(P.total(a),215,'preço contratado não muda com catálogo');

a.status='concluido';a.finalTotal=215;a.snapshot=P.snapshot(a);
P.receive(a,120,'Pix',a.date);
assert.equal(P.remaining(a),95);
P.receive(a,95,'Dinheiro',a.date);
assert.equal(P.remaining(a),0);
assert.equal(P.summaryFor(P.monthKey(a.date)).received,215);
assert.equal(P.db.payments.length,2,'dois pagamentos separados');
assert.equal(P.db.payments[0].snapshot.cpf,c.cpf,'CPF preservado');
assert.equal(P.db.payments[0].snapshot.address,P.formatAddress(c),'endereço estruturado no lançamento');
assert.ok(P.financePage().includes('data-action="edit-payment"'),'financeiro exibe editar recebimento');
assert.ok(P.financePage().includes('data-action="void-payment"'),'financeiro exibe excluir recebimento');
const pdf=P.generatePDF();
assert.ok(pdf.pages>=1,'PDF tem pelo menos uma página');
assert.ok(pdf.size>1400,'PDF deve conter estrutura e lançamentos');
assert.ok(downloads.some(name=>name.endsWith('.pdf')),'PDF baixado sem abrir impressora');
assert.ok(lastPdfBlob,'PDF como Blob válido');
P.db.payments[0].voided=true;
P.auditFinance('recebimento','excluido',P.db.payments[0].id,{amount:120},{voided:true},'Teste');
assert.equal(P.paid(a.id),95,'recebimento estornado sai do saldo');
assert.equal(P.summaryFor(P.monthKey(a.date)).received,95,'estorno sai do financeiro');
assert.equal(P.remaining(a),120,'valor estornado volta a receber');
assert.ok(P.db.auditLog.some(log=>log.action==='excluido'),'auditoria de exclusão preservada');
P.db.expenses.push({id:'expense-test',title:'Material fictício',date:P.today(),amount:35,method:'Pix',category:'Materiais'});
assert.equal(P.summaryFor(P.monthKey(a.date)).spent,35,'despesa registrada entra no saldo');
P.db.expenses[0].voided=true;
assert.equal(P.summaryFor(P.monthKey(a.date)).spent,0,'despesa excluída sai do saldo');

P.save();
assert.ok(storage.get(P.key).includes('cliente-ficticia'),'persistência local antes da exclusão');

const paidBeforeDeletion=P.summaryFor(P.monthKey(a.date)).received;
const numberOfAppointments=P.db.appointments.length;
const numberOfPayments=P.db.payments.length;
const deleted=P.deleteClientPermanently(c.id);
assert.equal(deleted.ok,true,'exclusão definitiva permitida com histórico');
assert.equal(deleted.kind,'deleted','excluir não deve apenas arquivar');
assert.equal(deleted.appointments,1,'atendimento vinculado desidentificado');
assert.equal(deleted.payments,2,'pagamentos vinculados desidentificados');
assert.equal(P.find('clients',c.id),undefined,'cadastro removido de verdade');
assert.equal(P.db.appointments.length,numberOfAppointments,'atendimentos preservados');
assert.equal(P.db.payments.length,numberOfPayments,'pagamentos preservados');
assert.equal(P.summaryFor(P.monthKey(a.date)).received,paidBeforeDeletion,'total recebido não muda ao excluir cliente');
assert.equal(P.find('appointments',a.id).clientId,null,'agendamento não referencia cliente removida');
assert.equal(P.db.payments[0].snapshot.clientName,'Cliente excluída','nome removido dos históricos financeiros');
assert.equal(P.db.payments[0].snapshot.cpf,'','CPF removido dos históricos');
assert.equal(P.db.payments[0].snapshot.address,'','endereço removido dos históricos');
assert.equal(P.db.appointments.find(function(item){return item.id===a.id;}).snapshot.cpf,'','CPF removido do snapshot do agendamento');
assert.ok(!storage.get(P.key).includes('52998224725'),'CPF apagado do armazenamento principal');
assert.ok(!storage.get(P.key).includes('Cliente Fictícia'),'nome apagado do armazenamento principal');
assert.ok(!storage.get(P.key).includes('Rua Exemplo'),'endereço apagado do armazenamento principal');
assert.ok(!storage.get(P.key).includes(c.id),'identificador pessoal não permanece ligado ao cadastro');
assert.equal(P.importPublicRegistrations(),0,'cadastro excluído não é importado novamente');
assert.equal(P.deleteClientPermanently(c.id).ok,false,'exclusão repetida não recria registros');

console.log('PASSOU: desativação separada de exclusão definitiva, histórico anonimizado, saldo preservado, PDF, agenda e PWA.');

const modalForms=fs.readFileSync(path.join(project,'forms.js'),'utf8');
const modalCalendar=fs.readFileSync(path.join(project,'calendar-ui.js'),'utf8');
const modalTime=fs.readFileSync(path.join(project,'time-ui.js'),'utf8');
assert.match(modalForms,/case 'backdrop':break;/);
assert.match(modalForms,/ev.key==='Escape'&&root.innerHTML\)ev.preventDefault\(\)/);
assert.doesNotMatch(modalForms,/data-action="close-modal">(?:Cancelar|Fechar)/);
assert.doesNotMatch(modalCalendar,/calendar-shade" data-picker-close/);
assert.doesNotMatch(modalTime,/time-shade" data-time-close/);
assert.match(modalCalendar,/data-picker-close aria-label="Fechar"/);
assert.match(modalTime,/data-time-close aria-label="Fechar"/);
