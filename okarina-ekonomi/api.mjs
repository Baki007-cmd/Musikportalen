const TABLES=['members','memberships','entries','budgets','claims','receipts'];
export function createApi(client) {
 const pending=new Map();
 async function access(){
  const {data:{user}={},error}=await client.auth.getUser();
  if(error||!user)throw new Error('Logga in i Lärarverktyget för att fortsätta.');
  const check=await client.rpc('okarina_has_access');
  if(check.error)throw new Error('Kunde inte kontrollera din behörighet till Okarina.');
  if(check.data!==true)throw Object.assign(new Error('Okarina-modulen är inte aktiverad för ditt konto.'),{code:'OKARINA_BOARD_ONLY'});
  return user;
 }
 async function all(table,yearId){
  const rows=[];
  for(let offset=0;;offset+=1000){
   let q=client.from('okarina_'+table).select('*');
   if(yearId)q=q.eq('year_id',yearId);
   q=q.order(table==='memberships'||table==='budgets'?'year_id':'id',{ascending:true});
   // A second key keeps pagination stable for rows sharing year_id.
   if(table==='memberships')q=q.order('member_id',{ascending:true});
   if(table==='budgets')q=q.order('category',{ascending:true});
   const {data,error}=await q.range(offset,offset+999);
   if(error)throw error;
   rows.push(...data);
   if(data.length<1000)break;
  }
  return rows;
 }
 async function load(preferredYear){
  const user=await access();
  const [settingsResponse,years]=await Promise.all([client.from('okarina_settings').select('*').single(),all('years')]);
  if(settingsResponse.error)throw settingsResponse.error;
  years.sort((a,b)=>b.start_date.localeCompare(a.start_date));
  const year=years.find(y=>y.id===preferredYear)||years[0]||null;
  const state={user,settings:settingsResponse.data,years,year};
  const data=await Promise.all(TABLES.map(t=>year?all(t,['memberships','entries','budgets','claims'].includes(t)?year.id:null):Promise.resolve([])));
  TABLES.forEach((t,i)=>state[t]=data[i]);
  return state;
 }
 async function mutate(action,payload){
  const fingerprint=JSON.stringify([action,payload]);
  const requestId=pending.get(fingerprint)||crypto.randomUUID();pending.set(fingerprint,requestId);
  const {data,error}=await client.rpc('okarina_mutate',{action,payload:{...payload,request_id:requestId}});
  if(error)throw error;
  pending.delete(fingerprint);
  return data;
 }
 async function attach(file,entityKey,id,userId){
  const types={'application/pdf':'pdf','image/jpeg':'jpg','image/png':'png','image/webp':'webp'};
  if(!types[file.type])throw new Error('Välj en PDF, JPG, PNG eller WebP.');
  if(file.size>10*1024*1024)throw new Error('Filen får vara högst 10 MB.');
  const path=userId+'/'+crypto.randomUUID()+'.'+types[file.type];
  const bucket=client.storage.from('okarina-receipts');
  const upload=await bucket.upload(path,file,{contentType:file.type,upsert:false});
  if(upload.error)throw upload.error;
  try {return await mutate('receipt',{[entityKey]:id,storage_path:path,original_name:file.name.slice(0,180)});}
  catch(error){await bucket.remove([path]);throw error;}
 }
 async function download(path){
  const {data,error}=await client.storage.from('okarina-receipts').download(path);
  if(error)throw error;return data;
 }
 return {access,load,mutate,attach,download};
}
