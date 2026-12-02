const test=require('node:test'),assert=require('node:assert/strict'),C=require('./public-core');
test('cadastro valida CPF e não aceita campos administrativos',()=>{
  const a={name:'Cliente Fictícia',cpf:'111.444.777-35',street:'Rua Exemplo',number:'1',neighborhood:'Teste',city:'Teste',state:'MG'};
  assert.equal(C.registration(a).cpf,'11144477735');
  assert.equal(C.registration({...a,role:'admin'}),null);
  assert.equal(C.registration({...a,cpf:'11111111111'}),null);
  assert.equal(C.registration({...a,name:'x'.repeat(121)}),null);
});
test('projeção mínima, fuso de Brasília, estados e isolamento entre clientes',()=>{
  const client={id:'a',name:'Clara Fictícia',cpf:'11144477735',address:'Não divulgar'};
  const base={clientId:'a',date:'2026-12-02',time:'12:00',status:'agendado',serviceId:'s',basePrice:90,addons:[{name:'Extra',price:10,qty:2,minutes:5}],privateNote:'Não divulgar'};
  const rows=[base,{...base,clientId:'b'},{...base,status:'concluido'},{...base,status:'cancelado'},{...base,time:'08:00'}];
  const now=new Date('2026-12-02T14:00:00Z');
  const result=C.upcoming(client,rows,new Map([['s',{name:'Gel',minutes:60}]]),new Map(),now);
  assert.equal(result.firstName,'Clara');assert.equal(result.appointments.length,1);
  assert.equal(result.appointments[0].total,110);assert.equal(result.appointments[0].minutes,70);
  assert.deepEqual(Object.keys(result.appointments[0]).sort(),['addons','date','minutes','service','status','time','total']);
  assert.equal(C.upcoming({...client,active:false},rows,new Map(),new Map(),now).appointments.length,0);
});
