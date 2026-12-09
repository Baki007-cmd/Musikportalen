const crypto=require("node:crypto");
module.exports=async(req,res)=>{
res.setHeader("Cache-Control","no-store");
const key=process.env.JAM_JAM_API_KEY, allowed=(process.env.JAM_JAM_ALLOWED_EMAILS||"").split(",").map(x=>x.trim().toLowerCase()).filter(Boolean);
const base=process.env.SUPABASE_URL, pub=process.env.SUPABASE_PUBLISHABLE_KEY, auth=req.headers.authorization;
if(!key||!base||!pub||!allowed.length)return res.status(503).json({error:"Jam Jam är inte aktiverat för något konto ännu."});
if(!auth?.startsWith("Bearer "))return res.status(401).end();
try{
const u=await fetch(base+"/auth/v1/user",{headers:{apikey:pub,Authorization:auth},signal:AbortSignal.timeout(7000)});
if(!u.ok)return res.status(401).end();
const user=await u.json();
if(!allowed.includes(String(user.email).toLowerCase()))return res.status(403).json({error:"Du har inte behörighet till Jam Jam."});
const headers={Authorization:"Bearer "+key,"Content-Type":"application/json"};
const sign=id=>crypto.createHmac("sha256",key).update(user.id+":"+id).digest("hex");
let path,options={headers,signal:AbortSignal.timeout(10000)};
if(req.method==="POST"){
const {url,rights,requestId}=req.body||{};let parsed;try{parsed=new URL(url)}catch{return res.status(400).json({error:"Ogiltig webbadress."})}
if(parsed.protocol!=="https:"||parsed.username||parsed.password||!rights||typeof requestId!=="string"||!/^[a-f0-9-]{36}$/i.test(requestId))return res.status(400).json({error:"Ange en HTTPS-länk och bekräfta rättigheterna."});
path="/jobs";options={...options,method:"POST",headers:{...headers,"Idempotency-Key":user.id+":"+requestId},body:JSON.stringify({url:parsed.href,output:"songbook",deliver:"download"})};
}else if(req.method==="GET"){
const {id,proof,result}=req.query;if(typeof id!=="string"||!/^[\w-]{1,128}$/.test(id)||proof!==sign(id))return res.status(403).end();
path="/jobs/"+id+(result==="1"?"/result/songbook":"");
}else return res.status(405).end();
const response=await fetch("https://jam-jam.org/api/v1"+path,options);
if(!response.ok){const retry=response.headers.get("Retry-After");if(retry)res.setHeader("Retry-After",retry);return res.status(response.status).json({error:response.status===429?"Jam Jam-kvoten är slut eller tjänsten begränsar anrop. Försök senare.":"Jam Jam kunde inte behandla begäran ("+response.status+")."});}
const data=await response.json();const retry=response.headers.get("Retry-After");if(retry)res.setHeader("Retry-After",retry);
return res.status(200).json(req.method==="POST"?{id:data.id,proof:sign(data.id)}:data);
}catch{return res.status(502).json({error:"Importtjänsten kunde inte nås."});}
};