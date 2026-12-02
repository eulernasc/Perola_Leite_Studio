'use strict';
const digits=v=>String(v??'').replace(/\D/g,'');
function cpfValid(raw){
  if(typeof raw!=='string'||!/^[\d.\-]{11,14}$/.test(raw))return false;
  const c=digits(raw);if(c.length!==11||/^(\d)\1+$/.test(c))return false;
  for(let t=9;t<=10;t++){let sum=0;for(let i=0;i<t;i++)sum+=Number(c[i])*(t+1-i);let d=(sum*10)%11;if(d===10)d=0;if(d!==Number(c[t]))return false;}
  return true;
}
function registration(raw){
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
  const limits={name:120,cpf:14,phone:15,street:160,number:16,neighborhood:90,city:90,state:2,complement:120};
  if(Object.keys(raw).some(k=>!(k in limits)))return null;
  const item={};
  for(const [k,max] of Object.entries(limits)){
    const v=raw[k]??'';if(typeof v!=='string'||v.length>max||/[\u0000-\u001f\u007f]/.test(v))return null;item[k]=v.trim();
  }
  if(!cpfValid(item.cpf)||!['name','street','number','neighborhood','city','state'].every(k=>item[k]))return null;
  item.cpf=digits(item.cpf);item.phone=digits(item.phone);item.state=item.state.toUpperCase();
  if(item.phone&&!/^\d{10,11}$/.test(item.phone))return null;
  if(!/^(AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO)$/.test(item.state))return null;
  item.address=[item.street+', '+item.number+(item.complement?', '+item.complement:''),item.neighborhood,item.city+'/'+item.state].join(' - ');
  return item;
}
function cutoff(now){
  const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now).map(x=>[x.type,x.value]));
  return p.year+'-'+p.month+'-'+p.day+'T'+p.hour+':'+p.minute;
}
const number=v=>v!=null&&v!==''&&Number.isFinite(Number(v))?Number(v):null;
function publicAppointment(a,service,addons){
  const base=number(a.priceOverride??a.basePrice??service?.price);
  let total=base,minutes=number(a.serviceMinutes??service?.minutes);
  const extras=(Array.isArray(a.addons)?a.addons:[]).map(x=>{
    const qty=Number(x.qty)||1,price=number(x.specialTotal??x.price);
    total=total===null||price===null?null:total+price*(x.specialTotal!=null?1:qty);
    if(minutes!==null)minutes+=(Number(x.minutes)||0)*qty;
    return {name:String(x.name||addons.get(x.id)?.name||'Complemento'),qty};
  });
  total=number(a.finalTotal)??(total===null?null:Math.max(0,total-Number(a.discount||0)));
  return {date:a.date,time:a.time,service:String(a.serviceName||service?.name||'Serviço não informado'),addons:extras,total:Number.isFinite(total)?total:null,minutes:Number.isFinite(minutes)&&minutes>0?minutes:null,status:a.status};
}
function upcoming(client,appointments,services,addons,now){
  if(!client||client.active===false)return {firstName:'',appointments:[]};
  const since=cutoff(now);
  const list=appointments.filter(a=>a&&a.clientId===client.id&&['agendado','confirmado'].includes(a.status)&&/^\d{4}-\d{2}-\d{2}$/.test(a.date)&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(a.time)&&a.date+'T'+a.time>=since).map(a=>publicAppointment(a,services.get(a.serviceId),addons)).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
  return {firstName:list.length?String(client.name||'').trim().split(/\s+/)[0]:'',appointments:list};
}
module.exports={cpfValid,digits,registration,upcoming,cutoff};
