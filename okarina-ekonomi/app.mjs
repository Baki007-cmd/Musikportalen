import {CATEGORIES,money,parseAmount,sums,memberState,budgetRows,monthRows,claimPaid,safeExcel,csv} from './domain.mjs';
import {STATUTES,ADOPTION,ASSOCIATION_FACTS,ANNUAL_DATES} from './statutes.mjs';
import {validateCalendarYear} from './domain.mjs';
import {createApi} from './api.mjs';

const $=id=>document.getElementById(id);
let api,client,state,loadVersion=0,editorSubmit,busy=false;
let page=0,search='',printing=false;
const PAGE_SIZE=50;
const viewNames={overview:'Översikt',members:'Medlemmar',ledger:'Kassabok',budget:'Budget',claims:'Utlägg',association:'Föreningen',statutes:'Stadgar',settings:'Inställningar'};
function el(tag,attrs={},...children){
 const node=document.createElement(tag);
 for(const [key,value] of Object.entries(attrs)){
  if(value===null||value===undefined||value===false)continue;
  if(key==='class')node.className=value;
  else if(key==='value')node.value=value;
  else if(key==='checked'||key==='disabled'||key==='required')node[key]=Boolean(value);
  else node.setAttribute(key,String(value));
 }
 for(const child of children.flat(Infinity)){if(child!==null&&child!==undefined)node.append(child instanceof Node?child:document.createTextNode(String(child)));}
 return node;
}
const button=(text,action,id,secondary=false)=>el('button',{type:'button','data-action':action,'data-id':id,class:secondary?'secondary':''},text);
const minor=(text,action,id)=>el('button',{type:'button','data-action':action,'data-id':id,class:'link-button'},text);
const badge=(text,kind='')=>el('span',{class:'badge '+kind},text);
const amount=n=>n===null||n===undefined?'Ej angivet':money(n);
const blank=v=>v===null||v===undefined?'':String(v);
function notify(text,error=false){$('notice').textContent=text;$('notice').className=error?'error':'';$('notice').hidden=false;}
function gate(message){loadVersion++;state=null;$('content').replaceChildren();$('yearSelect').replaceChildren();$('account').textContent='';if($('modal').open)$('modal').close();$('app').hidden=true;$('gate').hidden=false;$('gateMessage').textContent=message;}
function rowsForMembers(){return state.memberships.map(p=>memberState(state.members.find(m=>m.id===p.member_id)||{id:p.member_id,name:'Okänd medlem'},p,state.year,state.entries));}
function header(title,description,actions=[]){return el('section',{class:'page-heading'},el('div',{},el('p',{class:'eyebrow'},'SVERIGE, SEK'),el('h1',{},title),el('p',{},description)),el('div',{class:'actions'},actions));}
function panel(title,body,actions=[]){return el('section',{class:'panel'},el('div',{class:'panel-heading'},el('h2',{},title),el('div',{class:'actions'},actions)),body);}
function table(headers,rows){
 const t=el('table',{},el('thead',{},el('tr',{},headers.map(h=>el('th',{scope:'col',class:h.number?'number':''},h.label||h)))));
 const body=el('tbody');
 if(!rows.length)body.append(el('tr',{},el('td',{colspan:headers.length,class:'empty-row'},'Inga poster ännu.')));
 for(const row of rows)body.append(el('tr',{},row.map((cell,i)=>el('td',{class:headers[i]?.number?'number':''},cell))));
 t.append(body);return el('div',{class:'table-wrap'},t);
}
function pagedTable(headers,allRows,mapper){
 const n=allRows.length;page=Math.max(0,Math.min(page,Math.max(0,Math.ceil(n/PAGE_SIZE)-1)));
 const wrap=el('div',{},table(headers,(printing?allRows:allRows.slice(page*PAGE_SIZE,(page+1)*PAGE_SIZE)).map(mapper)));
 if(n>PAGE_SIZE)wrap.append(el('div',{class:'pager'},button('Föregående','page-prev',null,true),el('span',{},`${page+1} av ${Math.ceil(n/PAGE_SIZE)}`),button('Nästa','page-next',null,true)));
 return wrap;
}
function toolbar(placeholder,count){return el('div',{class:'toolbar'},el('input',{id:'search',type:'search',value:search,placeholder,'aria-label':placeholder}),el('span',{class:'count'},count+' poster'));}
function printingHeader(){return el('div',{class:'print-heading'},el('img',{src:'logo.jpeg',alt:'Okarina'}),el('div',{},el('strong',{},state.settings.organization_name),el('p',{},state.year?state.year.start_date+' – '+state.year.end_date:'')));}
function render(){
 if(!state)return;
 const view=viewNames[location.hash.slice(1)]?location.hash.slice(1):'overview';
 document.querySelectorAll('.sidebar nav a').forEach(a=>{if(a.hash==='#'+view)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
 const content=$('content');content.replaceChildren(printingHeader());
 if(!state.year&&!['settings','association','statutes'].includes(view)){content.append($('emptyYear').content.cloneNode(true));return;}
 if(view==='overview')overview(content);
 else if(view==='members')members(content);
 else if(view==='ledger')ledger(content);
 else if(view==='budget')budget(content);
 else if(view==='claims')claims(content);
 else if(view==='association')association(content);
 else if(view==='statutes')statutes(content);
 else settings(content);
}
function overview(content){
 const totals=sums(state.entries),year=state.year,closing=year.opening_balance===null?null:Math.round((Number(year.opening_balance)+totals.net)*100)/100;
 const members=rowsForMembers();
 const missingFees=members.filter(m=>m.fee===null).length;
 const outstanding=members.reduce((n,m)=>n+Math.round((m.due||0)*100),0)/100;
 const noReceipt=state.entries.filter(e=>!e.correction_of&&!e.receipt_reference&&!state.receipts.some(r=>r.entry_id===e.id)).length;
 const openClaims=state.claims.filter(c=>!claimPaid(c,state.entries));
 content.append(header('Ekonomisk översikt',year.name+' · '+year.start_date+' – '+year.end_date,[button('Exportera Excel','export'),button('Skriv ut / PDF','print',null,true)]));
 if(missingFees)content.append(el('p',{class:'warning-box'},`${missingFees} medlemmar har ännu ingen beslutad avgift. Summan kvar att betala omfattar avgifter som är angivna.`));
 if(year.opening_balance===null)content.append(el('p',{class:'warning-box'},'Ange ingående bankmedel och kontanter i Inställningar för att beräkna utgående saldo.'));
 const cards=[['Inbetalningar',totals.incoming,'Registrerat under perioden'],['Utbetalningar',totals.outgoing,'Registrerat under perioden'],['Utgående saldo',closing,'Bank och kontanter'],['Kvar att betala',outstanding,members.length+' registrerade medlemmar']];
 content.append(el('div',{class:'cards'},cards.map(([label,n,detail])=>el('article',{class:'card'},el('div',{class:'label'},label),el('div',{class:'amount'},amount(n)),el('div',{class:'detail'},detail)))));
 const months=monthRows(year,state.entries);
 const reconciliation=el('div',{},
  stat('Ingående saldo',amount(year.opening_balance)),stat('Betalningsöverskott',money(totals.net)),stat('Utgående saldo',amount(closing)),
  stat('Kontrollerat saldo',amount(year.verified_balance)),
  stat('Differens',closing===null||year.verified_balance===null?'Ej avstämt':money(Math.round((closing-Number(year.verified_balance))*100)/100)),
  el('p',{class:'help'},'Stäm av mot bankkonton och kontanter vid periodslut.'),minor('Uppdatera saldo','edit-year',year.id));
 content.append(el('div',{class:'columns'},panel('Månadsöversikt',table(['Månad',{label:'In',number:true},{label:'Ut',number:true},{label:'Netto',number:true}],months.map(m=>[m.month,money(m.incoming),money(m.outgoing),money(m.net)]))),panel('Avstämning',reconciliation)));
 content.append(el('div',{class:'columns'},panel('Att följa upp',el('div',{},stat('Utlägg att ersätta',String(openClaims.length)),stat('Utan underlagsreferens eller fil',String(noReceipt)),stat('Avgift ej beslutad',String(missingFees)),el('p',{class:'help'},'Översikten följer in- och utbetalningar. Moms, periodiseringar och bokslutsverifikationer hanteras separat.'))),panel('Senaste betalningarna',table(['Ver.nr','Beskrivning',{label:'Belopp',number:true}],sortedEntries().slice(0,5).map(e=>[minor(e.voucher_number,'entry-details',e.id),e.description,(e.direction==='out'?'−':'')+money(e.amount)])))));
}
function stat(label,value){return el('div',{class:'stats-row'},el('span',{},label),el('strong',{},value));}
function members(content){
 const all=rowsForMembers().sort((a,b)=>a.member_number.localeCompare(b.member_number,'sv'));
 const filtered=all.filter(m=>[m.name,m.member_number,m.contact_name,m.email,m.status].join(' ').toLocaleLowerCase('sv').includes(search.toLocaleLowerCase('sv')));
 content.append(header('Medlemmar','Medlemsavgifter och betalningsstatus för '+state.year.name,[button('Lägg till medlem','new-member'),button('Befintlig medlem','enrol',null,true),button('Excel','export',null,true)]));
 if(state.year.default_fee===null)content.append(el('p',{class:'warning-box'},'Grundavgiften är inte beslutad. Du kan lämna den tom tills beslutet är fattat.'));
 const body=el('div',{},toolbar('Sök medlem eller betalningsstatus',filtered.length),pagedTable(['Medlem','Kontakt',{label:'Årsavgift',number:true},{label:'Inbetalt',number:true},{label:'Återstår',number:true},'Status',''],filtered,m=>[
  el('div',{},el('strong',{},m.name),el('small',{},m.member_number)),
  el('div',{},m.contact_name,el('small',{},m.email)),amount(m.fee),money(m.paid),amount(m.due),badge(m.status,['Betald','Avgiftsfri'].includes(m.status)?'good':'warning'),minor('Redigera','edit-member',m.id)]));
 content.append(el('p',{class:'help'},'Betalningsstatus visar registrerade avgifter. Aktivt eller passivt medlemskap och rösträtt bedöms enligt §§ 9 och 14 i stadgarna.'),panel('Medlemsregister',body));
}
const sortedEntries=()=>[...state.entries].sort((a,b)=>b.paid_on.localeCompare(a.paid_on)||b.voucher_number.localeCompare(a.voucher_number));
function ledger(content){
 const filtered=sortedEntries().filter(e=>[e.voucher_number,e.description,e.category,e.receipt_reference].join(' ').toLocaleLowerCase('sv').includes(search.toLocaleLowerCase('sv')));
 content.append(header('Kassabok','Registrera betalningar som har genomförts. Belopp i SEK.',[button('Registrera betalning','new-entry'),button('Excel','export',null,true),button('PDF','print',null,true)]));
 content.append(panel('In- och utbetalningar',el('div',{},toolbar('Sök ver.nr, beskrivning eller kategori',filtered.length),pagedTable(['Ver.nr','Betaldatum','Beskrivning','Kategori',{label:'In (SEK)',number:true},{label:'Ut (SEK)',number:true},'Underlag',''],filtered,e=>{
  const receipts=state.receipts.filter(r=>r.entry_id===e.id);
  const reversed=state.entries.some(x=>x.correction_of===e.id);
  return [minor(e.voucher_number,'entry-details',e.id),el('span',{class:'date'},e.paid_on),el('div',{},e.description,e.correction_of?el('small',{},'Återföring'):reversed?el('small',{},'Återförd'):null),e.category,e.direction==='in'?money(e.amount):'–',e.direction==='out'?money(e.amount):'–',receipts.length?minor(receipts.length+' fil(er)','entry-details',e.id):e.receipt_reference||badge('Saknas','warning'),!e.correction_of&&!reversed?minor('Rätta','reverse',e.id):''];
 }))));
}
function budget(content){
 const rows=budgetRows(state.budgets,state.entries);
 const missing=rows.filter(r=>r.planned===null).length;
 content.append(header('Budget och utfall',state.year.name+'. Plus i avvikelsen betyder bättre än budget.',[button('Excel','export'),button('PDF','print',null,true)]));
 if(missing)content.append(el('p',{class:'warning-box'},`${missing} budgetposter saknar belopp. Ange 0 där inget planeras.`));
 content.append(panel('Årsbudget',table(['Kategori','Typ',{label:'Budget (SEK)',number:true},{label:'Utfall (SEK)',number:true},{label:'Avvikelse (SEK)',number:true},''],rows.map(r=>[
  r.category,r.direction==='in'?'Inbetalning':'Utbetalning',el('input',{class:'inline-budget',type:'text',inputmode:'decimal',value:blank(r.planned),'data-budget':r.category,'aria-label':'Budget för '+r.category}),money(r.actual),r.variance===null?'Ej angivet':el('span',{class:r.variance<0?'negative':''},money(r.variance)),minor('Spara','save-budget',r.category)
 ]))));
}
function claims(content){
 const filtered=[...state.claims].sort((a,b)=>b.claimed_on.localeCompare(a.claimed_on));
 content.append(header('Utlägg','Privata utlägg som ska ersättas av organisationen.',[button('Registrera utlägg','new-claim'),button('Excel','export',null,true)]));
 content.append(panel('Utlägg och ersättningar',pagedTable(['Datum','Namn','Ändamål',{label:'Belopp',number:true},'Status',''],filtered,c=>[
  c.claimed_on,c.claimant,el('div',{},c.description,el('div',{class:'receipt-list'},state.receipts.filter(r=>r.claim_id===c.id).map(r=>minor(r.original_name,'download',r.id))),minor('Lägg till kvitto','attach-claim',c.id)),money(c.amount),badge(claimPaid(c,state.entries)?'Utbetalt':'Att ersätta',claimPaid(c,state.entries)?'good':'warning'),claimPaid(c,state.entries)?minor('Visa betalning','entry-details',c.paid_entry_id):minor('Registrera ersättning','pay-claim',c.id)
 ])));
}
function association(content){
 content.append(header('Föreningen Okarina','Sammanfattning av stadgarna antagna den 16 mars 2025.',[button('Skriv ut / PDF','print',null,true)]));
 content.append(panel('Om föreningen',table(['Område','Enligt stadgarna'],ASSOCIATION_FACTS)));
 content.append(panel('Årets hållpunkter',table(['Händelse','Tidpunkt'],ANNUAL_DATES)));
 content.append(panel('Medlemskap och rösträtt',el('div',{},el('p',{},'Medlemskap beviljas av styrelsen och är personligt. Aktiva medlemmar betalar avgiften regelbundet. Stadgarna beskriver övergång till passivt medlemskap efter sex månaders utebliven betalning (§ 9).'),el('p',{},'Rösträtt på medlemsmöten förutsätter närvaro och regelbunden avgiftsbetalning (§ 14). Betalningsstatus i ekonomivyn är inte en automatiskt fastställd röstlängd.'),el('a',{href:'#statutes'},'Läs hela statuten'))));
}
function statutes(content){
 content.append(header('Stadgar','Antagna den 16 mars 2025 · 17 paragrafer',[button('Skriv ut / PDF','print',null,true)]));
 content.append(el('p',{class:'help'},'Föreningens tillhandahållna text. Radbrytningar och listlayout har anpassats för läsning.'));
 for(const section of STATUTES)content.append(el('section',{class:'panel statute',id:section.id},el('h2',{},section.title),el('div',{class:'statute-body'},section.body)));
 content.append(el('p',{class:'adoption'},ADOPTION));
}
function settings(content){
 const s=state.settings,y=state.year;
 content.append(header('Inställningar','Organisation, räkenskapsår och avstämning.',[button('Nytt räkenskapsår','new-year')]));
 const list=el('dl',{class:'data-list'});
 for(const [label,value] of [['Organisation',s.organization_name],['Organisationsnummer',s.organization_number],['Bankgiro',s.bankgiro],['Bank / konton',s.bank_name],['Kassör',s.treasurer]])list.append(el('dt',{},label),el('dd',{},value||'Ej angivet'));
 content.append(panel('Organisationens uppgifter',list,[button('Redigera','organization',null,true)]));
 if(y){const yl=el('dl',{class:'data-list'});for(const [label,value] of [['Period',y.start_date+' – '+y.end_date],['Beslutad medlemsavgift',y.default_fee===null?'Inte beslutad':money(y.default_fee)],['Ingående bankmedel och kontanter',amount(y.opening_balance)],['Kontrollerat saldo vid periodslut',amount(y.verified_balance)]])yl.append(el('dt',{},label),el('dd',{},value));content.append(panel(y.name,yl,[button('Redigera','edit-year',y.id,true)]));}
 content.append(panel('Spara en kopia',el('div',{},el('p',{class:'help'},'Excel-exporten innehåller organisationens uppgifter, samtliga registrerade räkenskapsår, medlemmar, betalningar, budget, utlägg och ändringshistorik. Kvittofiler hämtas separat via respektive post.'),button('Exportera alla räkenskapsår','export-all'),el('p',{class:'help'},'Utvalda sidor kan sparas som PDF via Skriv ut. Registrerade betalningar behålls och rättas med en återföring.'))));
}
function openEditor(title,spec,onSubmit,saveText='Spara'){
 $('editor').reset();$('fields').replaceChildren();$('formError').hidden=true;$('modalTitle').textContent=title;$('saveButton').textContent=saveText;$('saveButton').hidden=false;$('cancelModal').textContent='Avbryt';
 for(const f of spec){
  let input;
  const attrs={id:'f-'+f.name,name:f.name,required:!!f.required};
  if(f.type==='select'){input=el('select',attrs);for(const item of f.choices||[]){const pair=Array.isArray(item)?item:[item,item];input.append(el('option',{value:pair[0]},pair[1]));}input.value=f.value??'';}
  else if(f.type==='textarea')input=el('textarea',{...attrs,maxlength:f.max||500},f.value||'');
  else input=el('input',{...attrs,type:f.type==='amount'?'text':f.type||'text',value:f.type==='file'?undefined:blank(f.value),inputmode:f.type==='amount'?'decimal':undefined,min:f.type==='date'?state?.year?.start_date:undefined,max:f.type==='date'?state?.year?.end_date:undefined,maxlength:f.max||180,accept:f.type==='file'?'.pdf,.jpg,.jpeg,.png,.webp':undefined});
  const label=el('label',{class:'field'+(f.wide?' wide':''),for:'f-'+f.name},f.label,input,f.hint?el('small',{},f.hint):null);
  $('fields').append(label);
 }
 editorSubmit=onSubmit;$('modal').showModal();
 setTimeout(()=>$('fields').querySelector('input,select,textarea')?.focus(),0);
}
const dateToday=()=>{
 const d=new Date();const today=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
 return state.year?today<state.year.start_date?state.year.start_date:today>state.year.end_date?state.year.end_date:today:today;
};
const fileField={name:'receipt',label:'Kvitto eller faktura',type:'file',wide:true,hint:'PDF, JPG, PNG eller WebP. Högst 10 MB.'};
const getFile=()=>$('fields').querySelector('input[type=file]')?.files?.[0];
async function saveWithReceipt(action,payload,entityKey){
 const file=getFile();validateFile(file);
 const result=await api.mutate(action,payload);
 if(file){try{await api.attach(file,entityKey,result.id,state.user.id);}catch(e){return {warning:`Posten ${result.voucher_number||''} har sparats, men kvittot kunde inte laddas upp: ${e.message}. Öppna posten och lägg till filen där.`};}}
 return result;
}
function validateFile(file){if(!file)return;if(!['application/pdf','image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('Välj en PDF, JPG, PNG eller WebP.');if(file.size>10*1024*1024)throw new Error('Filen får vara högst 10 MB.');}
function newYear(){
 const now=new Date().getFullYear();
 openEditor('Nytt räkenskapsår',[
  {name:'name',label:'Namn',value:String(now),required:true,max:80},
  {name:'start_date',label:'Periodens början',type:'date',value:now+'-01-01',required:true,hint:'1 januari enligt § 10 i stadgarna.'},
  {name:'end_date',label:'Periodens slut',type:'date',value:now+'-12-31',required:true,hint:'31 december samma år.'},
  {name:'default_fee',label:'Beslutad medlemsavgift (SEK)',type:'amount',hint:'Lämna tomt tills avgiften är beslutad. 0 betyder avgiftsfritt.'},
  {name:'opening_balance',label:'Ingående bankmedel och kontanter (SEK)',type:'amount',hint:'Ange även ett faktiskt saldo på 0.'}
 ],async d=>{validateCalendarYear(d.start_date,d.end_date);const result=await api.mutate('year',{...d,default_fee:parseAmount(d.default_fee,{optional:true}),opening_balance:parseAmount(d.opening_balance,{optional:true,signed:true})});return {...result,selectYear:result.id};});
 // New periods must not inherit the currently selected year's input limits.
 $('f-start_date').removeAttribute('min');$('f-start_date').removeAttribute('max');$('f-end_date').removeAttribute('min');$('f-end_date').removeAttribute('max');
}
function editYear(){
 const y=state.year;if(!y)return;
 openEditor('Avgift och saldon för '+y.name,[
  {name:'default_fee',label:'Beslutad medlemsavgift (SEK)',type:'amount',value:y.default_fee,hint:'Tomt betyder inte beslutad. 0 betyder avgiftsfri.'},
  {name:'opening_balance',label:'Ingående bankmedel och kontanter (SEK)',type:'amount',value:y.opening_balance},
  {name:'verified_balance',label:'Kontrollerat saldo vid periodslut (SEK)',type:'amount',value:y.verified_balance,hint:'Sammanlagt saldo för de konton och kontanter som ingår.'}
 ],d=>api.mutate('year',{id:y.id,...Object.fromEntries(Object.entries(d).map(([k,v])=>[k,parseAmount(v,{optional:true,signed:k!=='default_fee'})]))}));
}
function organization(){const s=state.settings;openEditor('Organisationens uppgifter',[
 {name:'organization_name',label:'Organisationens namn',value:s.organization_name,required:true,wide:true,max:200},
 {name:'organization_number',label:'Organisationsnummer',value:s.organization_number,max:30},
 {name:'bankgiro',label:'Bankgiro',value:s.bankgiro,max:30},
 {name:'bank_name',label:'Bank / konton som ingår',value:s.bank_name,max:120},
 {name:'treasurer',label:'Kassör',value:s.treasurer,max:120}
],d=>api.mutate('settings',d));}
function editMember(id){
 const m=state.members.find(x=>x.id===id)||{},membership=state.memberships.find(x=>x.member_id===id)||{};
 openEditor(id?'Redigera medlem':'Lägg till medlem',[
  {name:'member_number',label:'Medlems-ID',value:m.member_number,required:true,max:40,hint:'Exempel: OK-001'},
  {name:'name',label:'Medlemmens namn',value:m.name,required:true},
  {name:'contact_name',label:'Kontaktperson / vårdnadshavare',value:m.contact_name,max:120},
  {name:'email',label:'E-post',type:'email',value:m.email,max:254},
  {name:'fee_override',label:'Individuell årsavgift (SEK)',type:'amount',value:membership.fee_override,hint:'Valfritt för detta räkenskapsår. Tomt använder grundavgiften. 0 är avgiftsfritt.'}
 ],d=>api.mutate('member',{...d,id:id||null,year_id:state.year.id,fee_override:parseAmount(d.fee_override,{optional:true})}));
}
function enrol(){
 const existing=state.members.filter(m=>!state.memberships.some(p=>p.member_id===m.id));
 if(!existing.length){notify('Alla befintliga medlemmar är redan registrerade för året. Lägg till en ny medlem vid behov.');return;}
 openEditor('Registrera befintlig medlem för '+state.year.name,[
 {name:'id',label:'Medlem',type:'select',choices:existing.map(m=>[m.id,m.member_number+' – '+m.name]),value:existing[0].id,required:true},
 {name:'fee_override',label:'Individuell årsavgift (SEK)',type:'amount',hint:'Tomt använder årets grundavgift.'}
 ],d=>api.mutate('enrol',{...d,year_id:state.year.id,fee_override:parseAmount(d.fee_override,{optional:true})}));
}
function entryEditor(){
 const members=rowsForMembers();
 openEditor('Registrera genomförd betalning',[
 {name:'direction',label:'Typ',type:'select',choices:[['in','Inbetalning'],['out','Utbetalning']],value:'in',required:true},
 {name:'paid_on',label:'Betaldatum',type:'date',value:dateToday(),required:true},
 {name:'category',label:'Kategori',type:'select',choices:CATEGORIES.filter(x=>x[1]==='in').map(x=>x[0]),value:'Medlemsavgifter',required:true},
 {name:'amount',label:'Belopp (SEK)',type:'amount',required:true},
 {name:'member_id',label:'Medlem vid medlemsavgift',type:'select',choices:[['','Välj medlem'],...members.map(m=>[m.id,m.member_number+' – '+m.name])]},
 {name:'payment_method',label:'Betalsätt',type:'select',choices:['Bank','Swish','Kontant'],value:'Bank',required:true},
 {name:'description',label:'Beskrivning',type:'textarea',required:true,wide:true},
 {name:'approved_by',label:'Attesterat av',value:state.settings.treasurer,max:120,hint:'Krävs vid utbetalning.'},
 {name:'receipt_reference',label:'Underlagsreferens',max:180},fileField
 ],d=>saveWithReceipt('entry',{...d,year_id:state.year.id,member_id:d.category==='Medlemsavgifter'?d.member_id||null:null,amount:parseAmount(d.amount)},'entry_id'),'Registrera betalning');
 $('f-direction').onchange=()=>{
  const dir=$('f-direction').value;
  $('f-category').replaceChildren(...CATEGORIES.filter(x=>x[1]===dir).map(([c])=>el('option',{value:c},c)));
  $('f-approved_by').required=dir==='out';
  $('f-member_id').required=dir==='in'&&$('f-category').value==='Medlemsavgifter';
 };
 $('f-category').onchange=()=>{$('f-member_id').required=$('f-category').value==='Medlemsavgifter';};
 $('f-member_id').required=true;
}
function reverse(id){
 const e=state.entries.find(x=>x.id===id);if(!e)return;
 openEditor('Återför '+e.voucher_number,[
 {name:'paid_on',label:'Datum för rättelsen',type:'date',value:dateToday(),required:true},
 {name:'description',label:'Anledning',type:'textarea',required:true,wide:true,hint:'Originalet behålls. En motpost på '+money(e.amount)+' registreras. Registrera sedan den korrekta betalningen vid behov.'},
 {name:'approved_by',label:'Attesterat av',value:state.settings.treasurer,required:true,max:120}
 ],d=>api.mutate('reverse',{...d,id}),'Registrera återföring');
}
function claimEditor(){openEditor('Registrera privat utlägg',[
 {name:'claimed_on',label:'Datum',type:'date',value:dateToday(),required:true},
 {name:'claimant',label:'Namn',required:true,max:120},
 {name:'amount',label:'Belopp (SEK)',type:'amount',required:true},
 {name:'bank_account',label:'Konto för ersättning',max:80},
 {name:'description',label:'Ändamål / aktivitet',type:'textarea',required:true,wide:true},fileField
],d=>saveWithReceipt('claim',{...d,year_id:state.year.id,amount:parseAmount(d.amount)},'claim_id'));}
function payClaim(id){
 const c=state.claims.find(x=>x.id===id);if(!c)return;
 openEditor('Registrera ersättning till '+c.claimant,[
 {name:'paid_on',label:'Utbetalt datum',type:'date',value:dateToday(),required:true,hint:money(c.amount)+' registreras i Kassabok. Banköverföringen gör du separat.'},
 {name:'category',label:'Utgiftskategori',type:'select',choices:CATEGORIES.filter(x=>x[1]==='out').map(x=>x[0]),value:'Övriga utbetalningar',required:true},
 {name:'payment_method',label:'Betalsätt',type:'select',choices:['Bank','Swish','Kontant'],value:'Bank',required:true},
 {name:'approved_by',label:'Attesterat av',value:state.settings.treasurer,required:true,max:120},
 {name:'receipt_reference',label:'Underlagsreferens',value:'Utlägg '+c.id.slice(0,8),wide:true}
 ],d=>api.mutate('pay_claim',{...d,id}),'Registrera ersättning');
}
function entryDetails(id){
 const e=state.entries.find(x=>x.id===id);if(!e)return;
 const receipts=state.receipts.filter(r=>r.entry_id===id||state.claims.some(c=>c.id===r.claim_id&&c.paid_entry_id===id));
 const linked=e.correction_of?state.entries.find(x=>x.id===e.correction_of):state.entries.find(x=>x.correction_of===e.id);
 openEditor(e.voucher_number,[],null);
 $('saveButton').hidden=true;$('cancelModal').textContent='Stäng';
 const list=el('dl',{class:'data-list'});
 for(const [label,v] of [['Betaldatum',e.paid_on],['Beskrivning',e.description],['Kategori',e.category],['Typ',e.direction==='in'?'Inbetalning':'Utbetalning'],['Belopp',money(e.amount)],['Betalsätt',e.payment_method],['Attesterat av',e.approved_by||'Ej angivet'],['Referens',e.receipt_reference||'Ej angivet']])list.append(el('dt',{},label),el('dd',{},v));
 $('fields').append(el('div',{class:'field wide'},list,linked?minor((e.correction_of?'Original: ':'Återföring: ')+linked.voucher_number,'entry-details',linked.id):null,el('div',{class:'receipt-list'},receipts.map(r=>minor(r.original_name,'download',r.id))),button('Lägg till underlag','attach-entry',id,true)));
}
function attachEditor(key,id){
 if($('modal').open)$('modal').close();
 openEditor('Lägg till underlag',[fileField],async()=>{const file=getFile();if(!file)throw new Error('Välj en fil.');validateFile(file);return api.attach(file,key,id,state.user.id);},'Ladda upp');
}
async function saveBudget(category){
 const input=[...document.querySelectorAll('[data-budget]')].find(x=>x.dataset.budget===category);
 const n=parseAmount(input.value);await api.mutate('budget',{year_id:state.year.id,category,amount:n});await reload(state.year.id);notify('Budgeten har sparats.');
}
function downloadBlob(blob,name){const url=URL.createObjectURL(blob);const a=el('a',{href:url,download:name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);}
async function download(id){const r=state.receipts.find(x=>x.id===id);if(r)downloadBlob(await api.download(r.storage_path),r.original_name);}
function workbookData(s){
 const y=s.year,totals=sums(s.entries);
 const members=s.memberships.map(p=>memberState(s.members.find(m=>m.id===p.member_id),p,y,s.entries));
 return {
 'Organisation':[['Uppgift','Värde'],['Organisation',s.settings.organization_name],['Organisationsnummer',s.settings.organization_number],['Bankgiro',s.settings.bankgiro],['Bank / konton',s.settings.bank_name],['Kassör',s.settings.treasurer],['Period',y.start_date+' – '+y.end_date],['Medlemsavgift (SEK)',y.default_fee]],
 'Ekonomirapport':[['Post','SEK'],['Ingående saldo',y.opening_balance],['Inbetalningar',totals.incoming],['Utbetalningar',totals.outgoing],['Betalningsöverskott',totals.net],['Utgående saldo',y.opening_balance===null?null:Math.round((Number(y.opening_balance)+totals.net)*100)/100],['Kontrollerat saldo',y.verified_balance],[],['Månad','In (SEK)','Ut (SEK)','Netto (SEK)'],...monthRows(y,s.entries).map(x=>[x.month,x.incoming,x.outgoing,x.net])],
 'Medlemmar':[['Medlems-ID','Medlemmens namn','Kontaktperson / vårdnadshavare','E-post','Årsavgift (SEK)','Inbetalt (SEK)','Återstår (SEK)','Överbetalt (SEK)','Status'],...members.map(m=>[m.member_number,m.name,m.contact_name,m.email,m.fee,m.paid,m.due,m.over,m.status])],
 'Kassabok':[['Ver.nr','Betaldatum','Beskrivning','Kategori','Medlems-ID','In (SEK)','Ut (SEK)','Betalsätt','Attesterat av','Referens','Återför original'],...s.entries.map(e=>[e.voucher_number,e.paid_on,e.description,e.category,s.members.find(m=>m.id===e.member_id)?.member_number||'',e.direction==='in'?Number(e.amount):0,e.direction==='out'?Number(e.amount):0,e.payment_method,e.approved_by,e.receipt_reference,s.entries.find(x=>x.id===e.correction_of)?.voucher_number||''])],
 'Budget':[['Kategori','Typ','Budget (SEK)','Utfall (SEK)','Avvikelse (SEK)'],...budgetRows(s.budgets,s.entries).map(r=>[r.category,r.direction==='in'?'Inbetalning':'Utbetalning',r.planned,r.actual,r.variance])],
 'Utlägg':[['Datum','Namn','Ändamål','Bankkonto','Belopp (SEK)','Status','Ver.nr'],...s.claims.map(c=>[c.claimed_on,c.claimant,c.description,c.bank_account,Number(c.amount),claimPaid(c,s.entries)?'Utbetalt':'Att ersätta',s.entries.find(e=>e.id===c.paid_entry_id)?.voucher_number||''])],
 'Underlag':[['Filnamn','Ver.nr','Utlägg-ID','Lagringssökväg'],...s.receipts.filter(r=>s.entries.some(e=>e.id===r.entry_id)||s.claims.some(c=>c.id===r.claim_id)).map(r=>[r.original_name,s.entries.find(e=>e.id===r.entry_id)?.voucher_number||'',r.claim_id||'',r.storage_path])]
 };
}
async function exportExcel(allYears=false){
 await api.access();
 if(!window.XLSX)throw new Error('Excel-exporten kunde inte laddas. Ladda om sidan och försök igen.');
 const book=XLSX.utils.book_new();
 const years=allYears?state.years:[state.year];
 for(let i=0;i<years.length;i++){
  const s=allYears?await api.load(years[i].id):state;
  for(const [name,rows] of Object.entries(workbookData(s))){
   const safe=rows.map(row=>row.map(safeExcel));
   const sheet=XLSX.utils.aoa_to_sheet(safe);
   sheet['!cols']=safe[0].map((_,col)=>({wch:Math.min(55,Math.max(15,...safe.map(r=>String(r[col]??'').length+2)))}));
   sheet['!autofilter']={ref:XLSX.utils.encode_range({r:0,c:0},{r:Math.max(0,safe.length-1),c:Math.max(0,safe[0].length-1)})};
   XLSX.utils.book_append_sheet(book,sheet,(allYears?(i+1)+' ':'')+name);
  }
 }
 if(allYears){
  // Read every audit row with the same stable pagination used for business data.
  const logs=[];for(let offset=0;;offset+=1000){const {data,error}=await client.from('okarina_audit_log').select('*').order('id').range(offset,offset+999);if(error)throw error;logs.push(...data);if(data.length<1000)break;}
  const sheet=XLSX.utils.aoa_to_sheet([['Tid','Åtgärd','Post-ID','Uppgifter'],...logs.map(r=>[r.created_at,r.action,r.entity_id,JSON.stringify(r.snapshot)].map(safeExcel))]);
  XLSX.utils.book_append_sheet(book,sheet,'Ändringshistorik');
 }
 const bytes=XLSX.write(book,{bookType:'xlsx',type:'array'});
 downloadBlob(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),'Okarina-Ekonomi-'+(allYears?'alla-ar':state.year.name.replace(/[^\p{L}\p{N}-]/gu,'_'))+'.xlsx');
}
async function reload(year){
 const version=++loadVersion;
 $('content').setAttribute('aria-busy','true');
 try{
  const next=await api.load(year||state?.year?.id);
  if(version!==loadVersion)return;
  state=next;$('account').textContent=state.user.email;
  $('yearSelect').replaceChildren(...state.years.map(y=>el('option',{value:y.id},y.name)));
  if(state.year)$('yearSelect').value=state.year.id;
  $('yearSelect').disabled=!state.year;
  $('gate').hidden=true;$('app').hidden=false;render();
 }catch(e){if(version===loadVersion)gate(e.message||'Kunde inte läsa ekonomimodulen.');throw e;}
 finally{$('content').removeAttribute('aria-busy');}
}
async function action(action,id){
 const map={
  'new-year':newYear,'edit-year':editYear,'organization':organization,'new-member':()=>editMember(),
  'edit-member':()=>editMember(id),'enrol':enrol,'new-entry':entryEditor,'reverse':()=>reverse(id),
  'entry-details':()=>{if($('modal').open)$('modal').close();entryDetails(id);},
  'new-claim':claimEditor,'pay-claim':()=>payClaim(id),'attach-entry':()=>attachEditor('entry_id',id),'attach-claim':()=>attachEditor('claim_id',id),
  'save-budget':()=>saveBudget(id),'download':()=>download(id),'export':()=>exportExcel(),'export-all':()=>exportExcel(true),
  'print':()=>{printing=true;render();requestAnimationFrame(()=>{window.print();printing=false;render();});},'page-prev':()=>{page--;render();},'page-next':()=>{page++;render();}
 };
 if(!map[action]||busy)return;
 try{await map[action]();}catch(e){notify(e.message||'Åtgärden kunde inte genomföras.',true);}
}
document.addEventListener('click',event=>{const target=event.target.closest('[data-action]');if(target)action(target.dataset.action,target.dataset.id);});
$('content').addEventListener('input',event=>{if(event.target.id==='search'){const position=event.target.selectionStart;search=event.target.value;page=0;render();$('search')?.focus();$('search')?.setSelectionRange(position,position);}});
function closeEditor(){if(!busy)$('modal').close();}
$('closeModal').onclick=closeEditor;$('cancelModal').onclick=closeEditor;
$('modal').addEventListener('close',()=>{if(!$('modal').open)editorSubmit=null;});
$('modal').addEventListener('cancel',e=>{if(busy)e.preventDefault();});
$('editor').addEventListener('submit',async event=>{
 event.preventDefault();if(busy||!editorSubmit)return;
 busy=true;$('saveButton').disabled=true;$('formError').hidden=true;
 try{
  const fields=Object.fromEntries(new FormData($('editor')).entries());delete fields.receipt;
  const result=await editorSubmit(fields);
  $('modal').close();await reload(result?.selectYear||state?.year?.id);
  notify(result?.warning||'Uppgifterna har sparats.',Boolean(result?.warning));
 }catch(e){$('formError').textContent=e.message||'Kunde inte spara. Kontrollera uppgifterna och försök igen.';$('formError').hidden=false;}
 finally{busy=false;$('saveButton').disabled=false;}
});
$('yearSelect').addEventListener('change',()=>{page=0;search='';reload($('yearSelect').value).catch(()=>{});});
window.addEventListener('hashchange',()=>{page=0;search='';render();});
$('logout').onclick=async()=>{gate('Du är utloggad.');await client.auth.signOut();location.assign('../login.html?next=okarina');};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&state)api.access().catch(e=>gate(e.message));});
(async()=>{
 try{
  client=await window.getMusikportalenSupabase();api=createApi(client);
  client.auth.onAuthStateChange((event,session)=>{
   if(event==='SIGNED_OUT'||(state&&session?.user?.id!==state.user.id))gate('Logga in med det konto som har tillgång till ekonomimodulen.');
  });
  await reload();
 }catch(e){if(e.code==='OKARINA_BOARD_ONLY')location.replace('styrelse.html');else gate(e.message||'Ekonomimodulen kunde inte startas.');}
})();
