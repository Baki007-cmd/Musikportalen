const $=id=>document.getElementById(id);
let client,version=0,busy=false;
const fmt=new Intl.NumberFormat('sv-SE',{style:'currency',currency:'SEK'});
const node=(tag,text)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;return n;};
const status=t=>{$('status').textContent=t;};
const money=v=>v==null?'Ej angivet':fmt.format(Number(v));
function clear(){
 version++;$('summary').hidden=true;$('manage').hidden=true;
 $('years').replaceChildren();$('members').replaceChildren();$('email').value='';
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
 if(!rows.length)$('members').append(node('li','Ingen har fått läsrätt ännu.'));
 for(const row of rows){
  const item=node('li',row.email+' '),b=node('button','Ta bort läsrätt');
  b.type='button';b.className='secondary';
  b.onclick=()=>change('okarina_board_revoke',{p_user:row.user_id},'Läsrätten har tagits bort.');
  item.append(b);$('members').append(item);
 }
}
async function refresh(message=''){
 clear();const run=version;
 const {data:{user}={}}=await client.auth.getUser();
 if(run!==version)return;
 $('logout').hidden=!user;$('login').hidden=Boolean(user);$('register').hidden=Boolean(user);
 if(!user){status('Logga in för att visa Okarinas ekonomi.');return;}
 try{
  const years=await rpc('okarina_board_overview');
  if(run!==version)return;
  drawYears(years);$('summary').hidden=false;
  status(message||'Du är inloggad.');
  const {data:owner,error}=await client.rpc('okarina_has_access');
  if(run!==version)return;
  if(error)throw error;
  if(owner===true){
   const rows=await rpc('okarina_board_list');
   if(run!==version)return;
   drawMembers(rows);$('manage').hidden=false;
  }
 }catch(e){if(run===version){clear();status(e.code==='42501'?'Du saknar behörighet. Be Okarinas ägare ge ditt konto läsrätt.':'Styrelsesidan kunde inte laddas. Försök igen.');}}
}
async function change(name,args,message){
 if(busy)return;
 busy=true;$('save').disabled=true;
 try{await rpc(name,args);await refresh(message);}
 catch(e){status(e.message||'Kunde inte spara.');}
 finally{busy=false;$('save').disabled=false;}
}
$('grant').addEventListener('submit',e=>{
 e.preventDefault();change('okarina_board_grant',{p_email:$('email').value.trim()},'Läsrätten har sparats.');
});
$('logout').onclick=async()=>{clear();await client.auth.signOut();location.assign('../login.html?next=okarina');};
document.addEventListener('visibilitychange',()=>{
 if(client&&document.visibilityState==='visible'&&!busy)refresh().catch(()=>{clear();status('Styrelsesidan kunde inte laddas.');});
});
try {
 client=await window.getMusikportalenSupabase();
 client.auth.onAuthStateChange(event=>{
  if(event==='SIGNED_OUT'){clear();$('logout').hidden=true;$('login').hidden=false;$('register').hidden=false;status('Du är utloggad.');}
 });
 await refresh();
}catch{clear();status('Styrelsesidan kunde inte laddas.');}
