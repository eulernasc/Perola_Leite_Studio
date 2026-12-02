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
  root.PLSCloudCore={rows:rows,restore:restore,diff:diff,clone:clone};
})(typeof window!=='undefined'?window:globalThis);
