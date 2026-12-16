const $=id=>document.getElementById(id);
const isFinance=document.querySelector('[data-view]').dataset.view==='finance';
let client,version=0,busy=false;
const fmt=new Intl.NumberFormat('sv-SE',{style:'currency',currency:'SEK'});
const node=(tag,text)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;return n;};
const status=t=>{$('status').textContent=t;};
const money=v=>v==null?'Ej angivet':fmt.format(Number(v));
function clear(){
 version++;
 for(const id of ['home','summary','manage','finance','ledger'])if($(id))$(id).hidden=true;
 for(const id of ['years','members'])$(id)?.replaceChildren();
 if($('email'))$('email').value='';
}
async function rpc(name,args){
 const {data,error}=await client.rpc(name,args);
 if(error)throw error;
 return data;
}
function drawYears(rows){
 if(!rows.length){$('years').append(node('p','Inga räkenskapsår ännu.'));return;}
 const t=node('table'),head=t.createTHead().insertRow();
 for(const label of ['År','Inbetalningar','Utbetalningar','Utgående saldo']){
  const th=node('th',label);th.scope='col';head.append(th);
 }
 const body=t.createTBody();
 for(const row of rows){
  const tr=body.insertRow();
  for(const field of [row.year_label,money(row.incoming),money(row.outgoing),money(row.closing)])
   tr.append(node('td',field));
 }
 $('years').append(t);
}
function drawMembers(rows){
 if(!rows.length)$('members').append(node('li','Ingen har fått styrelsetillgång ännu.'));
 for(const row of rows){
  const item=node('li',row.email+' · '+(row.can_view_finance?'Ekonomi: ja':'Ekonomi: nej')+' ');
  const finance=node('button',row.can_view_finance?'Ta bort ekonomiläsrätt':'Ge ekonomiläsrätt');
  const remove=node('button','Ta bort styrelsetillgång');
  for(const btn of [finance,remove]){btn.type='button';btn.className='secondary';}
  finance.onclick=()=>change('okarina_board_finance',{p_user:row.user_id,p_allowed:!row.can_view_finance},'Ekonomibehörigheten har uppdaterats.');
  remove.onclick=()=>change('okarina_board_revoke',{p_user:row.user_id},'Styrelsetillgången och eventuell ekonomiläsrätt har tagits bort.');
  item.append(finance,remove);$('members').append(item);
 }
}
async function refresh(message=''){
 clear();const run=version;
 const {data:{user}={}}=await client.auth.getUser();
 if(run!==version)return;
 $('logout').hidden=!user;$('login').hidden=Boolean(user);$('register').hidden=Boolean(user);
 if(!user){status('Logga in för att visa den här sidan.');return;}
 try{
  const role=await rpc('okarina_board_role');
  if(run!==version)return;
  if(!['owner','finance','member'].includes(role)){status('Ditt konto har inte tillgång till styrelsesidan. Kontakta Okarinas ägare.');return;}
  if(isFinance){
   if(role==='member'){status('Du har tillgång till styrelsesidan, men inte till ekonomin.');return;}
   const years=await rpc('okarina_board_overview');
   if(run!==version)return;
   drawYears(years);$('summary').hidden=false;
  }else{
   $('home').hidden=false;$('finance').hidden=role==='member';$('ledger').hidden=role!=='owner';
   if(role==='owner'){
    const rows=await rpc('okarina_board_permissions');
    if(run!==version)return;
    drawMembers(rows);$('manage').hidden=false;
   }
  }
  status(message||'Du är inloggad.');
 }catch(e){if(run===version){clear();status(e.code==='42501'?'Du saknar behörighet till den här sidan.':'Sidan kunde inte laddas. Försök igen.');}}
}
async function change(name,args,message){
 if(busy)return;
 busy=true;$('save').disabled=true;
 try{await rpc(name,args);await refresh(message);}
 catch(e){status(e.message||'Kunde inte spara.');}
 finally{busy=false;$('save').disabled=false;}
}
$('grant')?.addEventListener('submit',e=>{
 e.preventDefault();change('okarina_board_grant',{p_email:$('email').value.trim()},'Styrelsetillgången har sparats. Ekonomiläsrätt ges separat.');
});
$('logout').onclick=async()=>{clear();await client.auth.signOut();location.assign('../login.html?next=okarina');};
document.addEventListener('visibilitychange',()=>{
 if(client&&document.visibilityState==='visible'&&!busy)refresh().catch(()=>{clear();status('Sidan kunde inte laddas.');});
});
try {
 client=await window.getMusikportalenSupabase();
 client.auth.onAuthStateChange(event=>{
  if(event==='SIGNED_OUT'){clear();$('logout').hidden=true;$('login').hidden=false;$('register').hidden=false;status('Du är utloggad.');}
 });
 await refresh();
}catch{clear();status('Sidan kunde inte laddas.');}
