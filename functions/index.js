'use strict';
const {initializeApp}=require('firebase-admin/app');
const {getFirestore,FieldValue,Timestamp}=require('firebase-admin/firestore');
const {onCall,HttpsError}=require('firebase-functions/v2/https');
const {defineSecret}=require('firebase-functions/params');
const {createHmac,randomUUID}=require('node:crypto');
const C=require('./public-core');
initializeApp();
const db=getFirestore(),root=db.doc('studio/admin'),records=root.collection('records');
const rateSecret=defineSecret('PUBLIC_RATE_KEY');
const options={region:'southamerica-east1',enforceAppCheck:true,secrets:[rateSecret],maxInstances:2,concurrency:10,timeoutSeconds:25,cors:['https://eulernasc.github.io']};
async function limit(req,operation){
  const ip=req.rawRequest.ip;
  if(!ip)throw new HttpsError('unavailable','Consulta indisponível.');
  const now=Date.now(),bucket=Math.floor(now/600000),day=Math.floor(now/86400000);
  const key=createHmac('sha256',rateSecret.value()).update(ip).digest('hex');
  const refs=[db.doc('publicRate/'+operation+'_'+key+'_'+bucket),db.doc('publicRate/'+operation+'_global_'+day)];
  const caps=operation==='lookup'?[12,600]:[4,120];
  await db.runTransaction(async t=>{
    const snaps=await t.getAll(...refs);
    const counts=snaps.map(s=>Number(s.data()?.count||0));
    if(counts.some((c,i)=>c>=caps[i]))throw new HttpsError('resource-exhausted','Muitas tentativas. Tente mais tarde.');
    refs.forEach((ref,i)=>t.set(ref,{count:counts[i]+1,expiresAt:Timestamp.fromMillis(now+2*86400000)}));
  });
}
function clientQuery(cpf){return records.where('value.cpf','==',cpf);}
exports.publicRegister=onCall(options,async req=>{
  await limit(req,'register');
  const item=C.registration(req.data);
  if(!item)throw new HttpsError('invalid-argument','Confira os campos obrigatórios.');
  await db.runTransaction(async tx=>{
    const meta=await tx.get(root);
    if(!meta.exists||meta.data().schema!==1)throw new HttpsError('unavailable','Cadastro indisponível.');
    const matches=await tx.get(clientQuery(item.cpf));
    if(matches.docs.some(d=>d.data().kind==='clients'))return;
    const id='id_'+randomUUID().replace(/-/g,'');
    tx.create(records.doc('clients_'+id),{kind:'clients',order:Date.now(),value:{...item,id,createdAt:new Date().toISOString(),origin:'cadastro-publico',active:true}});
    tx.update(root,{revision:randomUUID(),updatedAt:FieldValue.serverTimestamp()});
  });
  // Resposta igual para CPF novo ou existente: não confirma identidade nem sobrescreve cadastro.
  return {ok:true};
});
exports.publicLookup=onCall(options,async req=>{
  await limit(req,'lookup');
  const raw=req.data;
  if(!raw||Object.keys(raw).some(k=>k!=='cpf')||!C.cpfValid(raw.cpf))throw new HttpsError('invalid-argument','Confira o CPF.');
  const cpf=C.digits(raw.cpf);
  return await db.runTransaction(async tx=>{
    const matches=await tx.get(clientQuery(cpf));
    const clients=matches.docs.map(d=>d.data()).filter(d=>d.kind==='clients').map(d=>d.value);
    if(clients.length!==1||clients[0].active===false)return {ok:true,firstName:'',appointments:[]};
    const client=clients[0];
    const docs=await tx.get(records.where('value.clientId','==',client.id).where('value.date','>=',C.cutoff(new Date()).slice(0,10)).limit(201));
    if(docs.size>200)throw new HttpsError('resource-exhausted','Consulta temporariamente indisponível.');
    const appts=docs.docs.map(d=>d.data()).filter(d=>d.kind==='appointments').map(d=>d.value);
    const active=appts.filter(a=>['agendado','confirmado'].includes(a.status));
    const ids=[...new Set(active.map(a=>a.serviceId).filter(id=>typeof id==='string'&&/^[-_a-zA-Z0-9]{1,180}$/.test(id)))];
    const aid=[...new Set(active.flatMap(a=>(Array.isArray(a.addons)?a.addons:[]).map(x=>x.id)).filter(id=>typeof id==='string'&&/^[-_a-zA-Z0-9]{1,180}$/.test(id)))];
    const refs=[...ids.map(id=>records.doc('services_'+id)),...aid.map(id=>records.doc('addons_'+id))];
    const services=new Map(),addons=new Map();
    if(refs.length){const defs=await tx.getAll(...refs);defs.forEach(d=>{if(d.exists){const x=d.data();if(x.kind==='services')services.set(x.value.id,x.value);if(x.kind==='addons')addons.set(x.value.id,x.value);}});}
    return {ok:true,...C.upcoming(client,appts,services,addons,new Date())};
  });
});
