const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.join(__dirname,'..'),ctx={window:{},Map,JSON};vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(root,'cloud-core.js'),'utf8'),ctx);
const C=ctx.window.PLSCloudCore,db={settings:{studio:'Teste'},clients:[{id:'c1',name:'Fictícia'}],services:[],addons:[],appointments:[{id:'a1',clientId:'c1'}],payments:[],expenses:[],blocks:[],auditLog:[],version:1};
const initial=C.rows(db);assert.equal(initial.size,3);
assert.equal(JSON.stringify(C.restore([...initial.values()])),JSON.stringify(C.restore([...C.rows(C.restore([...initial.values()])).values()])));
const updated=C.clone(db);updated.clients[0].name='Editada';updated.appointments=[];updated.services.push({id:'s1',price:20});const changes=C.diff(initial,C.rows(updated));
assert.equal(changes.length,3);assert.ok(changes.some(c=>c.key==='appointments_a1'&&c.remove));
assert.equal(C.diff(initial,C.rows(C.clone(db))).length,0);
assert.throws(()=>C.rows({...db,clients:[db.clients[0],db.clients[0]]}),/duplicado/);
assert.throws(()=>C.rows({...db,clients:[{id:'a/b'}]}),/inválido/);
assert.throws(()=>C.restore([]),/cabeçalho/);
const admin=fs.readFileSync(path.join(root,'cloud-admin.js'),'utf8');
assert.match(admin,/current!==expected/);assert.match(admin,/runTransaction/);
assert.match(admin,/user\.uid!==adminUid/);assert.match(admin,/signInWithEmailAndPassword/);
assert.doesNotMatch(admin,/localStorage\.setItem/);
console.log('Validação da estrutura e sincronização: OK');

(async()=>{ctx.crypto=require('node:crypto').webcrypto;ctx.TextEncoder=TextEncoder;const d=C.clone(db);d.clients[0].cpf='11144477735';d.clients[0].name='Clara Teste';d.appointments[0]={id:'a1',clientId:'c1',date:'2099-01-01',time:'09:00',status:'agendado',serviceName:'Gel',basePrice:80,notes:'privado'};const p=await C.projections(d);assert.equal(p.size,2);assert.equal(p.get(C.registrationIndexKey).registrationIndexVersion,2);const x=[...p.entries()].find(([key])=>key!==C.registrationIndexKey)[1];assert.equal(x.firstName,'Clara');assert.equal(x.appointments[0].total,80);assert.equal(x.appointments[0].notes,undefined);d.appointments[0].status='concluido';const completed=await C.projections(d);assert.equal(completed.size,2);const registered=[...completed.entries()].find(([key])=>key!==C.registrationIndexKey)[1];assert.equal(registered.registered,true);assert.equal(registered.appointments.length,0);assert.equal(registered.firstName,'');d.clients[0].active=false;assert.equal((await C.projections(d)).size,2);d.clients=[];assert.equal((await C.projections(d)).size,1);d.clients=[{id:'c1',cpf:'11144477735'}];assert.equal(C.inboxClient({cpf:'11144477735'},d.clients,'abc','now'),null);console.log('Projeção pública: OK');})().catch(e=>{console.error(e);process.exitCode=1;});
