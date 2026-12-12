export function browserFixture(){
 const fixture={
  settings:{organization_name:'Albansk-svenska kulturcentret Okarina',organization_number:'',bankgiro:'',bank_name:'',treasurer:'Testkassör'},
  years:[{id:'y1',name:'2026',start_date:'2026-01-01',end_date:'2026-12-31',default_fee:600,opening_balance:1000,verified_balance:1375}],
  members:[{id:'m1',member_number:'SE-001',name:'Testmedlem',contact_name:'Testkontakt',email:'kontakt@example.test',organization_number:''},{id:'m2',member_number:'SE-002',name:'=1+1',contact_name:'',email:'',organization_number:''}],
  memberships:[{year_id:'y1',member_id:'m1',fee_override:null},{year_id:'y1',member_id:'m2',fee_override:0}],
  entries:[{id:'e1',year_id:'y1',voucher_number:'2026-0001',paid_on:'2026-12-12',description:'Årsavgift',category:'Medlemsavgifter',member_id:'m1',direction:'in',amount:500,payment_method:'Bank',approved_by:'',receipt_reference:'K1',correction_of:null},{id:'e2',year_id:'y1',voucher_number:'2026-0002',paid_on:'2026-12-12',description:'Affischer',category:'Material',member_id:null,direction:'out',amount:125,payment_method:'Bank',approved_by:'Test',receipt_reference:'K2',correction_of:null}],
  budgets:[],claims:[{id:'c1',year_id:'y1',claimed_on:'2026-12-12',claimant:'Testperson',description:'Resa',bank_account:'',amount:300,paid_entry_id:null}],receipts:[]
 };
 return `(() => {
 const data=${JSON.stringify(fixture)};let authCallback;
 window.__testData=data;
 window.__testSignOut=()=>authCallback?.('SIGNED_OUT',null);
 const denied=new URL(location.href).searchParams.has('denied');
 if(new URL(location.href).searchParams.has('empty'))data.years=[];
 const client={
  auth:{getUser:async()=>({data:{user:{id:'test-owner',email:'kassor@example.test'}}}),onAuthStateChange:fn=>{authCallback=fn;return {data:{subscription:{unsubscribe(){}}}};},signOut:async()=>({})},
  from(name){const key=name.replace('okarina_','');let filter=null;return {select(){return this;},single:async()=>({data:data.settings}),eq(k,v){filter=[k,v];return this;},order(){return this;},range:async(a,b)=>({data:(Array.isArray(data[key])?data[key]:[]).filter(r=>!filter||r[filter[0]]===filter[1]).slice(a,b+1)})};},
  async rpc(name,args){if(name==='okarina_has_access')return {data:!denied};
   const {action,payload:p}=args;window.__lastMutation={action,payload:p};
   if(action==='member'){const m={...p,id:p.id||'m-new'};data.members.push(m);data.memberships.push({member_id:m.id,year_id:p.year_id,fee_override:p.fee_override});return {data:m};}
   if(action==='budget'){const b={...p};data.budgets=data.budgets.filter(x=>x.category!==b.category);data.budgets.push(b);return {data:b};}
   return {data:{...p,id:'saved'}};
  },storage:{from(){return {download:async()=>({data:new Blob(['test'])}),upload:async()=>({data:{}}),remove:async()=>({})};}}
 };
 window.getMusikportalenSupabase=async()=>client;
 })();`;
}
