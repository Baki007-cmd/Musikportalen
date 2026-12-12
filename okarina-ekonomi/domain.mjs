export const CATEGORIES = [
  ['Medlemsavgifter','in'], ['Sponsring','in'], ['Bidrag','in'], ['Gåvor','in'],
  ['Aktivitetsintäkter','in'], ['Övriga inbetalningar','in'], ['Lokalhyra','out'],
  ['Resor','out'], ['Material','out'], ['Marknadsföring','out'], ['Bankavgifter','out'], ['Övriga utbetalningar','out']
];
export const money = n => new Intl.NumberFormat('sv-SE',{style:'currency',currency:'SEK'}).format(Number(n));
export function validateCalendarYear(start,end) {
  if(!/^\d{4}-01-01$/.test(start)||end!==start.slice(0,4)+'-12-31') {
    throw new Error('Enligt § 10 ska räkenskapsåret vara 1 januari–31 december samma år.');
  }
}
export function parseAmount(raw,{optional=false,signed=false}={}) {
  const s=String(raw??'').trim().replace(/\s/g,'').replace(',','.');
  if(!s && optional)return null;
  if(!(signed?/^-?\d+(\.\d{1,2})?$/:/^\d+(\.\d{1,2})?$/).test(s))throw new Error('Ange ett belopp med högst två decimaler.');
  const n=Number(s);
  if(!Number.isFinite(n)||Math.abs(n)>9999999999.99)throw new Error('Beloppet är för stort.');
  return Math.round(n*100)/100;
}
export const cents = n => Math.round(Number(n||0)*100);
export function sums(entries) {
  let incoming=0,outgoing=0;
  for(const e of entries){if(e.direction==='in')incoming+=cents(e.amount);else outgoing+=cents(e.amount);}
  return {incoming:incoming/100,outgoing:outgoing/100,net:(incoming-outgoing)/100};
}
export function memberState(member,membership,year,entries) {
  const fee=membership.fee_override===null?year.default_fee:membership.fee_override;
  const paid=entries.filter(e=>e.member_id===member.id&&e.category==='Medlemsavgifter')
    .reduce((a,e)=>a+(e.direction==='in'?1:-1)*cents(e.amount),0)/100;
  const due=fee===null?null:Math.max(cents(fee)-cents(paid),0)/100;
  const over=fee===null?null:Math.max(cents(paid)-cents(fee),0)/100;
  const status=fee===null?'Avgift ej beslutad':over>0?'Överbetalt':Number(fee)===0?'Avgiftsfri':due===0?'Betald':paid>0?'Delbetald':'Obetald';
  return {...member,fee,paid,due,over,status};
}
export function budgetRows(budgets,entries) {
  return CATEGORIES.map(([category,direction])=>{
    const b=budgets.find(x=>x.category===category);
    const actual=entries.filter(x=>x.category===category).reduce((a,x)=>a+(x.direction===direction?1:-1)*cents(x.amount),0)/100;
    const planned=b?Number(b.amount):null;
    const variance=planned===null?null:(direction==='in'?cents(actual)-cents(planned):cents(planned)-cents(actual))/100;
    return {category,direction,planned,actual,variance};
  });
}
export function monthRows(year,entries) {
  const result=[];
  let cursor=year.start_date;
  while(cursor<=year.end_date){
    const d=new Date(cursor+'T00:00:00Z');
    const next=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,1)).toISOString().slice(0,10);
    result.push({month:cursor.slice(0,7),...sums(entries.filter(e=>e.paid_on>=cursor&&e.paid_on<next&&e.paid_on<=year.end_date))});
    cursor=next;
  }
  return result;
}
export function claimPaid(claim,entries) {
  return Boolean(claim.paid_entry_id&&!entries.some(e=>e.correction_of===claim.paid_entry_id));
}
export function safeExcel(value) {
  if(typeof value==='string'&&/^[\s]*[=+@\-\t\r\n]/.test(value))return "'"+value;
  return value;
}
export function csv(rows) {
  return '\uFEFF'+rows.map(row=>row.map(v=>'"'+String(safeExcel(v??'')).replace(/"/g,'""')+'"').join(';')).join('\r\n');
}
