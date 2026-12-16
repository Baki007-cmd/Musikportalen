"use strict";
const status=document.getElementById("status"),panel=document.getElementById("adminPanel"),tbody=document.getElementById("users");
const roles={pending:"Väntar på godkännande",teacher:"Lärare",student:"Elev",admin:"Administratör"};
let client,currentUser;
async function loadUsers(){
 status.textContent="Hämtar användare…";
 const {data,error}=await client.from("portal_users").select("id,email,role,created_at,klassmaster_access").order("created_at",{ascending:false});
 if(error)throw error;
 // The owner check here only controls presentation. Both Okarina RPCs enforce ownership in the database.
 const board=await Promise.resolve(client.rpc("okarina_board_role")).catch(()=>null);
 const permissions=board?.data==="owner"&&!board.error?await Promise.resolve(client.rpc("okarina_board_permissions")).catch(()=>null):null;
 const canManageOkarina=Array.isArray(permissions?.data)&&!permissions.error;
 const okarinaUsers=new Map(canManageOkarina?permissions.data.map(grant=>[grant.user_id,grant.email]):[]);
 document.getElementById("okarinaHeading").hidden=!canManageOkarina;
 tbody.replaceChildren();
 for(const user of data||[]){
  const tr=document.createElement("tr"),email=document.createElement("td"),role=document.createElement("td"),change=document.createElement("td"),action=document.createElement("td");
  email.textContent=user.email;role.textContent=roles[user.role]||user.role;
  if(user.id===currentUser.id){change.textContent="Ditt konto";action.textContent="—";}
  else {
   const select=document.createElement("select");
   for(const [value,label] of Object.entries(roles)){const option=document.createElement("option");option.value=value;option.textContent=label;select.append(option);}
   select.value=user.role;
   const button=document.createElement("button");button.type="button";button.textContent="Spara";button.disabled=true;
   select.addEventListener("change",()=>button.disabled=select.value===user.role);
   button.addEventListener("click",async()=>{
    if(!confirm("Ändra behörighet för "+user.email+" till "+roles[select.value]+"?"))return;
    button.disabled=true;
    const {error}=await client.from("portal_users").update({role:select.value,klassmaster_access:false}).eq("id",user.id);
    if(error){status.textContent="Kunde inte ändra behörighet: "+error.message;button.disabled=false;return;}
    try{await loadUsers();}catch(e){status.textContent=e.message;}
   });
   change.append(select);action.append(button);
  }
  const access=document.createElement("td");
  if(user.role==="admin"){access.textContent="Alltid tillgång";}
  else if(user.role!=="teacher"){access.textContent="Ingen tillgång";}
  else {const box=document.createElement("input");box.type="checkbox";box.checked=user.klassmaster_access===true;box.setAttribute("aria-label","Klassmaster för "+user.email);box.addEventListener("change",async()=>{box.disabled=true;const {data,error}=await client.from("portal_users").update({klassmaster_access:box.checked}).eq("id",user.id).select("klassmaster_access").single();if(error){box.checked=!box.checked;status.textContent="Kunde inte spara: "+error.message;}else{box.checked=data.klassmaster_access;status.textContent="Klassmaster-behörigheten är sparad.";}box.disabled=false;});access.append(box);}
  tr.append(email,role,change,action,access);
  if(canManageOkarina){
   const okarina=document.createElement("td");
   const hasAccess=okarinaUsers.has(user.id)&&okarinaUsers.get(user.id)===user.email?.trim().toLowerCase();
   if(user.id===currentUser.id)okarina.textContent="Ägare";
   else if(hasAccess)okarina.textContent="Har styrelsetillgång";
   else if(user.role==="pending"){
    const approve=document.createElement("button");
    approve.type="button";approve.className="secondary";approve.textContent="Endast Okarina";
    approve.addEventListener("click",async()=>{
     if(!confirm("Ge "+user.email+" tillgång endast till Okarinas styrelsesida?"))return;
     approve.disabled=true;
     try{
      const {error}=await client.rpc("okarina_board_grant_pending",{p_user:user.id});
      if(error)throw error;
      await loadUsers();
      status.textContent="Styrelsetillgång till Okarina sparad. Ingen lärar- eller ekonomibehörighet tilldelades.";
     }catch(e){status.textContent="Kunde inte ge Okarina-tillgång: "+e.message;approve.disabled=false;}
    });
    okarina.append(approve);
   }else okarina.textContent="—";
   tr.append(okarina);
  }
  tbody.append(tr);
 }
 status.textContent="Användarlistan är uppdaterad.";
}
(async()=>{
 try{
  client=await getMusikportalenSupabase();
  const {data:{user},error}=await client.auth.getUser();
  if(error||!user){location.replace("login.html");return;}
  currentUser=user;
  const {data:profile,error:profileError}=await client.from("portal_users").select("role").eq("id",user.id).single();
  if(profileError)throw profileError;
  if(profile.role!=="admin"){status.textContent="Du har inte administratörsbehörighet.";return;}
  panel.hidden=false;
  await loadUsers();
 }catch(e){status.textContent="Kunde inte läsa behörigheter: "+e.message+" Kontrollera att BEHORIGHETER-SUPABASE.sql har körts.";}
})();
document.getElementById("refresh").addEventListener("click",()=>loadUsers().catch(e=>status.textContent=e.message));