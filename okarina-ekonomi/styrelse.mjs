const $=id=>document.getElementById(id);
const isFinance=document.querySelector('[data-view]').dataset.view==='finance';
let client,version=0,busy=false,info={};
const infoFields=[
 ['announcements','announcementInput','Ende nuk ka njoftime.'],
 ['meetings','meetingInput','Ende nuk ka takim të shënuar.'],
 ['materials','materialInput','Ende nuk janë shtuar materiale.']
];
function renderInfo(next={}){
 info=next;
 for(const [key,input,empty] of infoFields){
  const value=info[key]||'';
  if($(key)){$(key).textContent=value||empty;$(key).dataset.empty=String(!value);}
  if($(input))$(input).value=value;
 }
}
function manageHash(){
 if($('manage')&&$('permissionsLink'))$('manage').hidden=$('permissionsLink').hidden||location.hash!=='#manage';
}
window.addEventListener('hashchange',manageHash);
const fmt=new Intl.NumberFormat('sv-SE',{style:'currency',currency:'SEK'});
const node=(tag,text)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;return n;};
const status=t=>{$('status').textContent=t;};
const money=v=>v==null?'Ej angivet':fmt.format(Number(v));
function clear(){
 version++;if($('newsPanel')){$('newsPanel').hidden=true;$('newsForm').reset();$('newsList').replaceChildren();editingNews=null;}if($('eventPanel')){$('eventPanel').hidden=true;$('eventList').replaceChildren();$('eventForm').reset();editingEvent=null;}
 for(const id of ['home','summary','manage','finance','boardMenu','permissionsLink','editInfo','infoForm','switchAccount'])if($(id))$(id).hidden=true;
 for(const id of ['years','members'])$(id)?.replaceChildren();
 if($('email'))$('email').value='';
 if(!isFinance){renderInfo();$('boardMenu').open=false;}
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
 if(!user){status(isFinance?'Logga in för att visa den här sidan.':'Hyr për t’i parë informatat e kryesisë.');return;}
 try{
  const role=await rpc('okarina_board_role');
  if(run!==version)return;
  if(!['owner','finance','member'].includes(role)){if($('switchAccount'))$('switchAccount').hidden=false;status(isFinance?'Ditt konto har inte tillgång till styrelsesidan. Kontakta Okarinas ägare.':'Llogaria jote nuk ka qasje. Kontakto përgjegjësin e Okarinës.');return;}
  if(isFinance){
   if(role==='member'){status('Du har tillgång till styrelsesidan, men inte till ekonomin.');return;}
   const years=await rpc('okarina_board_overview');
   if(run!==version)return;
   drawYears(years);$('summary').hidden=false;
  }else{
   const notes=await rpc('okarina_board_information');
   if(run!==version)return;
   renderInfo(notes[0]||{});
   $('home').hidden=false;$('boardMenu').hidden=false;
   $('finance').hidden=role==='member';$('finance').href=role==='owner'?'./':'styrelse.html';
   if(role==='owner'){
    const rows=await rpc('okarina_board_permissions');
    if(run!==version)return;
    drawMembers(rows);if($('newsPanel')){$('newsPanel').hidden=false;loadNews();}if($('eventPanel')){$('eventPanel').hidden=false;loadEvents();}$('permissionsLink').hidden=false;$('editInfo').hidden=false;manageHash();
   }
  }
  status(message||(isFinance?'Du är inloggad.':''));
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
$('permissionsLink')?.addEventListener('click',()=>{$('boardMenu').open=false;});
$('editInfo')?.addEventListener('click',()=>{renderInfo(info);$('infoForm').hidden=false;$('announcementInput').focus();});
$('cancelInfo')?.addEventListener('click',()=>{$('infoForm').hidden=true;$('editInfo').focus();});
$('infoForm')?.addEventListener('submit',async e=>{
 e.preventDefault();if(busy)return;busy=true;$('saveInfo').disabled=true;
 try{
  await rpc('okarina_board_save_info',{
   p_announcements:$('announcementInput').value,p_meetings:$('meetingInput').value,p_materials:$('materialInput').value
  });
  await refresh('Informatat u ruajtën.');
 }catch{status('Informatat nuk u ruajtën. Provo përsëri.');}
 finally{busy=false;$('saveInfo').disabled=false;}
});
const signOut=async()=>{clear();await client.auth.signOut();location.assign('../login.html?next=okarina');};
$('logout').onclick=signOut;
if($('switchAccount'))$('switchAccount').onclick=signOut;
document.addEventListener('visibilitychange',()=>{
 if(!client||document.visibilityState!=='visible'||busy)return;
 if($('infoForm')&&!$('infoForm').hidden){
  rpc('okarina_board_role').then(role=>{if(role!=='owner')return refresh();}).catch(()=>{clear();status('Qasja nuk mund të verifikohej.');});
 }else refresh().catch(()=>{clear();status('Sidan kunde inte laddas.');});
});
let editingEvent=null;
async function loadEvents(){
 const run=version;const {data,error}=await client.from('okarina_events').select('*').order('event_date');
 if(run!==version||$('eventPanel').hidden)return;
 if(error){$('eventStatus').textContent=error.message;return;}
 const list=$('eventList');list.replaceChildren();
 for(const event of data){const row=node('p',event.event_date+' · '+event.title_sq+' · '+(event.published?'Publikuar':'Draft')+' ');const edit=node('button','Ndrysho'),del=node('button','Largo');edit.type=del.type='button';edit.onclick=()=>{editingEvent=event.id;$('eventPoster').value='';for(const field of $('eventForm').elements){if(!field.name||field.type==='submit'||field.type==='button')continue;field.value=event[field.name]??'';}};del.onclick=async()=>{if(!confirm('Ta largojmë aktivitetin?'))return;const {data,error}=await client.from('okarina_events').delete().eq('id',event.id).select('id');$('eventStatus').textContent=error?.message||(data?.length?'Aktiviteti u largua.':'Nuk u largua.');await loadEvents();};row.append(edit,del);list.append(row);}
}
$('eventReset')?.addEventListener('click',()=>{editingEvent=null;$('eventForm').reset();});
$('eventForm')?.addEventListener('submit',async e=>{e.preventDefault();if(busy)return;busy=true;const form=e.target;const buttons=form.querySelectorAll('[type=submit]');buttons.forEach(b=>b.disabled=true);try{const payload=Object.fromEntries(new FormData(form));const file=$('eventPoster')?.files[0];if(file){const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[file.type];if(!ext||file.size>5242880)throw new Error('Zgjidh JPG, PNG ose WebP deri në 5 MB.');const path=crypto.randomUUID()+'.'+ext;const uploaded=await client.storage.from('okarina-event-posters').upload(path,file,{contentType:file.type,upsert:false});if(uploaded.error)throw uploaded.error;payload.poster_path=path;}payload.published=e.submitter?.value==='publish';payload.event_time=payload.event_time||null;const query=editingEvent?client.from('okarina_events').update(payload).eq('id',editingEvent):client.from('okarina_events').insert(payload);const {data,error}=await query.select('id,published');if(error||!data?.length){if(payload.poster_path)await client.storage.from('okarina-event-posters').remove([payload.poster_path]);throw error||new Error('Nuk u ruajt.');}editingEvent=null;form.reset();$('eventStatus').textContent=data[0].published?'Aktiviteti u publikua.':'Aktiviteti u ruajt si draft.';await loadEvents();}catch(e){$('eventStatus').textContent=e.message;}finally{busy=false;buttons.forEach(b=>b.disabled=false);}});
let editingNews=null;
async function loadNews(){const run=version;const {data,error}=await client.from('okarina_news').select('*').order('created_at',{ascending:false});if(run!==version||$('newsPanel').hidden)return;if(error){$('newsStatus').textContent=error.message;return;}const list=$('newsList');list.replaceChildren();for(const item of data){const row=node('p',item.title_sq+' · '+(item.published?'Publikuar':'Draft')+' '),edit=node('button','Ndrysho'),del=node('button','Largo');edit.type=del.type='button';edit.onclick=()=>{editingNews=item.id;$('newsForm').reset();for(const field of $('newsForm').elements){if(field.name)field.value=item[field.name]??'';}};del.onclick=async()=>{if(!confirm('Ta largojmë lajmin?'))return;const {data,error}=await client.from('okarina_news').delete().eq('id',item.id).select('id');$('newsStatus').textContent=error?.message||(data?.length?'Lajmi u largua.':'Nuk u largua.');await loadNews();};row.append(edit,del);list.append(row);}}
$('newsReset')?.addEventListener('click',()=>{editingNews=null;$('newsForm').reset();});
$('newsForm')?.addEventListener('submit',async e=>{e.preventDefault();if(busy)return;busy=true;const form=e.target,buttons=form.querySelectorAll('[type=submit]');buttons.forEach(b=>b.disabled=true);try{const payload=Object.fromEntries(new FormData(form));payload.published=e.submitter?.value==='publish';const file=$('newsImage').files[0];if(file){const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[file.type];if(!ext||file.size>5242880)throw new Error('Zgjidh JPG, PNG ose WebP deri në 5 MB.');const path=crypto.randomUUID()+'.'+ext;const result=await client.storage.from('okarina-news-images').upload(path,file,{contentType:file.type,upsert:false});if(result.error)throw result.error;payload.image_path=path;}const query=editingNews?client.from('okarina_news').update(payload).eq('id',editingNews):client.from('okarina_news').insert(payload);const {data,error}=await query.select('id,published');if(error||!data?.length){if(payload.image_path)await client.storage.from('okarina-news-images').remove([payload.image_path]);throw error||new Error('Nuk u ruajt.');}editingNews=null;form.reset();$('newsStatus').textContent=data[0].published?'Lajmi u publikua.':'Lajmi u ruajt si draft.';await loadNews();}catch(e){$('newsStatus').textContent=e.message;}finally{busy=false;buttons.forEach(b=>b.disabled=false);}});
try {
 client=await window.getMusikportalenSupabase();
 client.auth.onAuthStateChange(event=>{
  if(event==='SIGNED_OUT'){clear();$('logout').hidden=true;$('login').hidden=false;$('register').hidden=false;status('Du är utloggad.');}
 });
 await refresh();
}catch{clear();status('Sidan kunde inte laddas.');}
