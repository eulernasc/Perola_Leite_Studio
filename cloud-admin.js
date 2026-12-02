(function(){
  'use strict';
  var P=window.PL,C=window.PLSCloudCore;
  if(!P||!P.cloudEnabled)return;
  var app=document.getElementById('app'),lock=document.getElementById('cloud-lock');
  var adminUid='tF61j4eGOGUA5GvBhWE85HSOZ9E3';
  var auth,firestore,F,A,root,records,revision=null,baseline=new Map(),pending=null,busy=false,blocked=false,unsub=null,epoch=0,refreshing=false,remoteChanged=false;
  var originalToast=P.toast,notice='',publicBaseline=new Map(),publicRevision=null,publicDocs,inbox,inboxUnsub=null,inboxDirty=false,importing=false;
  function button(text,handler){var b=document.createElement('button');b.type='button';b.className='btn soft';b.textContent=text;b.addEventListener('click',handler);return b;}
  function screen(title,text){
    P.cloudReady=false;app.innerHTML='<main class="cloud-screen">'+P.studioLogo(false)+'<section class="cloud-card"><h1></h1><p></p><div class="cloud-content"></div></section></main>';
    app.querySelector('h1').textContent=title;app.querySelector('.cloud-card p').textContent=text;return app.querySelector('.cloud-content');
  }
  function overlay(text,actions){
    lock.replaceChildren();var box=document.createElement('div');box.className='cloud-card';var p=document.createElement('p');p.textContent=text;box.append(p);
    (actions||[]).forEach(function(b){box.append(b);});lock.append(box);lock.hidden=false;
  }
  function unlock(){lock.hidden=true;lock.replaceChildren();}
  function download(data,label){var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download='perola-'+label+'-'+P.today()+'.json';a.click();setTimeout(function(){URL.revokeObjectURL(a.href);},2000);}
  function errorText(e){return e&&e.code==='permission-denied'?'Acesso negado. Confira o UID e as regras do Firestore.':e&&e.message==='REVISION_CONFLICT'?'Outro aparelho alterou os dados. Exporte sua alteração antes de recarregar.':'Não foi possível confirmar a operação. Verifique sua conexão e tente novamente.';}
  function failure(e){
    busy=false;blocked=true;console.warn('Falha na sincronização',e&&e.code||e&&e.message);
    overlay(errorText(e),[button('Exportar alterações não salvas',function(){download(pending||P.db,'recuperacao');}),button('Tentar novamente',function(){blocked=false;busy=true;overlay('Salvando…');flush();}),button('Recarregar dados da nuvem',function(){if(confirm('Descartar as alterações não confirmadas deste aparelho? Exporte uma cópia antes.'))location.reload();})]);
  }
  P.toast=function(msg,type){if((busy||pending)&&type!=='error'){notice=msg;return originalToast('Sincronizando com o Firebase…');}return originalToast(msg,type);};
  P.save=function(){
    if(!P.cloudReady||blocked||!auth||!auth.currentUser||auth.currentUser.uid!==adminUid)return false;
    pending=C.clone(P.db);
    if(!busy){busy=true;overlay('Salvando com segurança…');queueMicrotask(flush);}
    return true;
  };
  async function write(target,expected,before,consumed=[]){
    var after=C.rows(target),changes=C.diff(before,after),projection=await C.projections(target),publicChanges=C.diff(publicBaseline,projection),size=0;
    changes.concat(publicChanges).forEach(function(c){if(!c.remove){var bytes=new TextEncoder().encode(JSON.stringify(c.value)).length;if(bytes>750000)throw Error('Registro muito grande.');size+=bytes;}});
    if(changes.length+publicChanges.length+consumed.length>450||size>7500000)throw Error('Alteração grande demais para uma transação segura.');
    if(!changes.length&&!publicChanges.length&&!consumed.length&&expected!==null&&publicRevision===expected)return {revision:expected,rows:after,projection};
    var next=crypto.randomUUID();
    await F.runTransaction(firestore,async function(tx){
      var meta=await tx.get(root),current=meta.exists()?meta.data().revision:null;
      if(current!==expected)throw Error('REVISION_CONFLICT');
      changes.forEach(function(c){var ref=F.doc(records,c.key);if(c.remove)tx.delete(ref);else tx.set(ref,c.value);});
      publicChanges.forEach(c=>{var ref=F.doc(publicDocs,c.key);if(c.remove)tx.delete(ref);else tx.set(ref,c.value);});
      consumed.forEach(id=>tx.delete(F.doc(inbox,id)));
      tx.set(root,{revision:next,publicRevision:next,schema:1,updatedAt:F.serverTimestamp()});
    });
    return {revision:next,rows:after,projection};
  }
  async function flush(){
    if(!pending){busy=false;unlock();return;}
    var session=epoch,target=pending;
    try{
      var result=await write(target,revision,baseline);
      if(session!==epoch)return;
      baseline=result.rows;revision=result.revision;publicBaseline=result.projection;publicRevision=revision;
      if(pending!==target){queueMicrotask(flush);return;}
      pending=null;busy=false;blocked=false;unlock();originalToast(notice||'Dados salvos na nuvem.');notice='';checkRemote();importInbox();
    }catch(e){if(session===epoch)failure(e);}
  }
  async function readStable(){
    for(var i=0;i<4;i++){
      var first=await F.getDocFromServer(root);
      if(!first.exists())return null;
      var r=first.data().revision;
      if(typeof r!=='string'||first.data().schema!==1)throw Error('Formato de banco desconhecido.');
      var docs=await F.getDocsFromServer(records),pub=await F.getDocsFromServer(publicDocs);
      var second=await F.getDocFromServer(root);
      if(second.exists()&&second.data().revision===r){
        var data=C.restore(docs.docs.map(function(d){return d.data();}));
        return {db:data,revision:r,rows:C.rows(data),projection:new Map(pub.docs.map(d=>[d.id,d.data()])),publicRevision:second.data().publicRevision||null};
      }
    }
    throw Error('Banco ocupado. Tente novamente.');
  }
  function modalOpen(){return !!document.getElementById('modal-root').children.length;}
  async function checkRemote(){
    if(!P.cloudReady||busy||blocked||refreshing||modalOpen()||!remoteChanged)return;
    refreshing=true;var session=epoch;
    try{
      var loaded=await readStable();
      if(session!==epoch||busy||blocked||modalOpen()||!P.cloudReady)return;
      if(!loaded)throw Error('Banco removido.');
      remoteChanged=false;
      if(loaded.revision!==revision){P.db=loaded.db;revision=loaded.revision;baseline=loaded.rows;publicBaseline=loaded.projection;publicRevision=loaded.publicRevision;P.render();originalToast('Dados sincronizados.');if(publicRevision!==revision||publicBaseline.get(C.registrationIndexKey)?.registrationIndexVersion!==2)P.save();}
    }catch(e){if(session===epoch)originalToast('Não foi possível atualizar os dados agora.','error');}
    finally{refreshing=false;importInbox();}
  }
  function watch(){
    if(unsub)unsub();
    unsub=F.onSnapshot(root,{includeMetadataChanges:true},function(s){
      if(s.metadata.fromCache||s.metadata.hasPendingWrites)return;
      if(!s.exists()||s.data().revision!==revision){remoteChanged=true;checkRemote();}
    },function(){originalToast('Sincronização interrompida. Confira a conexão.','error');});
  }
  function openPanel(loaded){
    P.db=loaded.db;baseline=loaded.rows;revision=loaded.revision;publicBaseline=loaded.projection||new Map();publicRevision=loaded.publicRevision||null;P.cloudReady=true;blocked=false;busy=false;pending=null;unlock();P.render();watch();
    if(publicRevision!==revision||publicBaseline.get(C.registrationIndexKey)?.registrationIndexVersion!==2)P.save();
    if(inboxUnsub)inboxUnsub();
    inboxUnsub=F.onSnapshot(F.query(inbox,F.limit(40)),{includeMetadataChanges:true},s=>{if(!s.metadata.fromCache){inboxDirty=!s.empty;importInbox();}},()=>originalToast('Não foi possível consultar novos cadastros.','error'));
  }
  async function importInbox(){
    if(!P.cloudReady||busy||blocked||refreshing||importing||modalOpen()||!inboxDirty)return;
    importing=true;busy=true;var session=epoch;overlay('Conferindo novos cadastros…');
    try{
      const docs=await F.getDocsFromServer(F.query(inbox,F.limit(40)));
      if(session!==epoch)return;
      const target=C.clone(P.db),ids=[];let added=0;
      docs.docs.forEach(d=>{const c=C.inboxClient(d.data(),target.clients,d.id,new Date().toISOString());if(c&&P.cpfValid(c.cpf)){target.clients.push(c);added++;}ids.push(d.id);});
      if(ids.length){const result=await write(target,revision,baseline,ids);if(session!==epoch)return;P.db=target;baseline=result.rows;revision=result.revision;publicBaseline=result.projection;publicRevision=revision;P.render();if(added)originalToast(added+' novo(s) cadastro(s) recebido(s).');}
      inboxDirty=docs.size===40;
    }catch(e){if(session===epoch){inboxDirty=true;originalToast('Cadastros recebidos aguardam sincronização.','error');}}
    finally{if(session===epoch){busy=false;importing=false;unlock();checkRemote();}}
  }
  function initializeScreen(){
    var host=screen('Bem-vinda ao seu estúdio','O banco ainda está vazio. Escolha como deseja iniciar.');
    async function initialize(db){
      var session=epoch;overlay('Preparando o banco de dados…');
      try{var written=await write(db,null,new Map());if(session!==epoch)return;openPanel({db:db,rows:written.rows,revision:written.revision,projection:written.projection,publicRevision:written.revision});}
      catch(e){if(session!==epoch)return;unlock();if(e.message==='REVISION_CONFLICT'){loadPanel();return;}var msg=document.createElement('p');msg.textContent='Não foi possível iniciar o banco. Verifique a conexão, os dados e as permissões.';host.append(msg);}
    }
    host.append(button('Começar com catálogo padrão',function(){initialize(C.clone(P.defaults()));}));
    var raw;try{raw=localStorage.getItem(P.key);}catch(e){}
    if(raw)host.append(button('Migrar dados deste navegador',function(){
      try{var data=JSON.parse(raw);C.rows(data);if(!confirm('Importar os dados locais para a nuvem? Confirme que são os registros que deseja conservar. Uma cópia será baixada antes da importação.'))return;download(data,'backup-local');initialize(data);}catch(e){originalToast('Dados locais inválidos.','error');}
    }));
    host.append(button('Sair',function(){A.signOut(auth);}));
  }
  async function loadPanel(){
    var session=epoch;screen('Carregando seus dados','Conectando ao banco protegido…');
    try{var loaded=await readStable();if(session!==epoch)return;if(loaded)openPanel(loaded);else initializeScreen();}
    catch(e){if(session!==epoch)return;var host=screen('Não foi possível conectar',errorText(e));host.append(button('Tentar novamente',loadPanel),button('Sair',function(){A.signOut(auth);}));}
  }
  function login(){
    var host=screen('Bem-vinda, Pérola!','Entre com seu e-mail e senha para acessar a gestão do estúdio.');
    host.innerHTML='<form id="cloud-login" class="form-stack"><div class="field"><label for="cloud-email">E-mail</label><input id="cloud-email" type="email" autocomplete="username" required></div><div class="field"><label for="cloud-password">Senha</label><input id="cloud-password" type="password" autocomplete="current-password" required></div><button class="btn primary" type="submit">Entrar</button><button class="btn soft" id="cloud-reset-password" type="button">Esqueci minha senha</button><p id="cloud-message" role="status"></p></form>';
    var form=host.querySelector('form'),email=host.querySelector('#cloud-email'),password=host.querySelector('#cloud-password'),msg=host.querySelector('#cloud-message'),submit=form.querySelector('[type=submit]');
    form.addEventListener('submit',async function(e){e.preventDefault();submit.disabled=true;msg.textContent='Entrando…';try{await A.signInWithEmailAndPassword(auth,email.value.trim(),password.value);}catch(err){msg.textContent='Não foi possível entrar. Confira e-mail, senha e conexão.';}finally{submit.disabled=false;password.value='';}});
    host.querySelector('#cloud-reset-password').addEventListener('click',async function(){if(!email.reportValidity())return;try{await A.sendPasswordResetEmail(auth,email.value.trim());}catch(e){}msg.textContent='Se o e-mail estiver cadastrado, você receberá instruções para redefinir a senha.';});
  }
  document.addEventListener('click',function(e){var b=e.target.closest('[data-cloud-logout]');if(!b||!auth||busy||blocked)return;if(confirm('Deseja sair do painel?'))A.signOut(auth);});
  window.addEventListener('beforeunload',function(e){if(pending){e.preventDefault();e.returnValue='';}});
  window.addEventListener('focus',function(){remoteChanged=true;inboxDirty=true;checkRemote();importInbox();});
  new MutationObserver(function(){if(!modalOpen()){checkRemote();importInbox();}}).observe(document.getElementById('modal-root'),{childList:true});
  // Bloqueia ações administrativas enquanto uma gravação está em andamento.
  ['click','submit','change','keydown'].forEach(function(type){document.addEventListener(type,function(e){if((busy||blocked)&&!lock.contains(e.target)){e.preventDefault();e.stopImmediatePropagation();}},true);});
  async function boot(){
    try{
      var sdk='https://www.gstatic.com/firebasejs/12.11.0/';
      var modules=await Promise.all([import(sdk+'firebase-app.js'),import(sdk+'firebase-auth.js'),import(sdk+'firebase-firestore.js')]);
      var firebase=modules[0].initializeApp({apiKey:'AIzaSyDHEoX4sk5eFtiR2ikJ6u9cGZAkprjnCdo',authDomain:'perola-leite-studio.firebaseapp.com',projectId:'perola-leite-studio',storageBucket:'perola-leite-studio.firebasestorage.app',messagingSenderId:'496917209654',appId:'1:496917209654:web:dba99cf76e3d157c9a6e97'});
      A=modules[1];F=modules[2];auth=A.getAuth(firebase);firestore=F.getFirestore(firebase);
      root=F.doc(firestore,'studio','admin');records=F.collection(root,'records');publicDocs=F.collection(firestore,'publicAppointments');inbox=F.collection(firestore,'publicRegistrations');
      await A.setPersistence(auth,A.browserSessionPersistence);
      A.onAuthStateChanged(auth,function(user){
        epoch++;if(inboxUnsub){inboxUnsub();inboxUnsub=null;}inboxDirty=false;importing=false;publicBaseline=new Map();publicRevision=null;if(unsub){unsub();unsub=null;}P.cloudReady=false;busy=false;blocked=false;pending=null;remoteChanged=false;revision=null;baseline=new Map();unlock();
        if(P.closeModal)P.closeModal();P.db=C.clone(P.defaults());document.getElementById('toast-root').innerHTML='';
        if(!user){login();return;}
        if(user.uid!==adminUid){A.signOut(auth).then(function(){originalToast('Esta conta não possui acesso administrativo.','error');});return;}
        loadPanel();
      });
    }catch(e){var host=screen('Conexão indisponível','Não foi possível iniciar o Firebase. Confira sua internet e recarregue.');host.append(button('Recarregar',function(){location.reload();}));}
  }
  boot();
})();
