(function(){
  'use strict';
  var base='https://curlyperola-leite-api-field-55cf.studioperolaleite.workers.dev';
  async function call(path,data){
    try{var r=await fetch(base+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),cache:'no-store',credentials:'omit'});var j=await r.json();if(!r.ok||!j.ok)return {ok:false,error:j.error||'Serviço temporariamente indisponível.'};return j;}
    catch(e){return {ok:false,error:'Serviço temporariamente indisponível. Tente novamente.'};}
  }
  window.PLSRegistration={register:item=>call('/register',item),consult:cpf=>call('/lookup',{cpf})};
})();
