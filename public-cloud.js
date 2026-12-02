// Adaptador preparado para ativação após App Check e deploy das Functions.
(function(){
  'use strict';
  const cfg=window.PLS_PUBLIC_CLOUD_CONFIG;
  if(!cfg||!cfg.siteKey)return;
  const sdk='https://www.gstatic.com/firebasejs/12.11.0/';
  const ready=Promise.all([import(sdk+'firebase-app.js'),import(sdk+'firebase-app-check.js'),import(sdk+'firebase-functions.js')]).then(([A,Check,F])=>{
    const app=A.initializeApp(cfg.firebase,'public-studio');
    Check.initializeAppCheck(app,{provider:new Check.ReCaptchaEnterpriseProvider(cfg.siteKey),isTokenAutoRefreshEnabled:true});
    return {F,functions:F.getFunctions(app,'southamerica-east1')};
  });
  async function call(name,data){
    try{const {F,functions}=await ready;return (await F.httpsCallable(functions,name)(data)).data;}
    catch(e){return {ok:false,error:e.code==='functions/resource-exhausted'?'Muitas tentativas. Tente mais tarde.':'Não foi possível concluir agora. Tente novamente.'};}
  }
  window.PLSRegistration={register:item=>call('publicRegister',item),consult:cpf=>call('publicLookup',{cpf})};
})();
