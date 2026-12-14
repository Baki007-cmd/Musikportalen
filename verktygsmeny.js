"use strict";

const workspaceMenu = document.getElementById("teacherTools");
const dropdown = document.querySelector(".tool-menu");
const menu = workspaceMenu || dropdown?.querySelector("nav");

if (menu) {
 const links = [
  ["Min arbetsyta", "arbetsyta.html"],
  ["Klassrumstavla", "klassrumstavla.html"],
  ["Ordmoln", "ordmoln.html"],
  ["Klassmaster – demo", "klassmotet-demo.html"],
  ["Lektionsplanering", "mina-planeringar.html"],
  ["Musikövningar", "ovningar.html"],
  ["Musikverkstaden", "musikverkstaden.html"],
  ["Musikkort – QR-läsare", "musikkort.html"],
  ["Undervisningsmaterial", "undervisningsmaterial.html"],
  ["Fler lärarverktyg", "fler-lararverktyg.html"],
  ["Resultatuppföljning", "resultatuppfoljning-demo.html"]
 ];
 const currentPage = location.pathname.split("/").pop();
 for (const [label, url] of links) {
  if (workspaceMenu && url === "arbetsyta.html") continue;
  const link = document.createElement("a");
  link.textContent = label;
  link.href = url;
  if (url === currentPage) link.setAttribute("aria-current", "page");
  if(url==="klassmotet-demo.html"){
   link.hidden=true;
   link.style.display="none";
   window.addEventListener("load",async()=>{try{const c=await getMusikportalenSupabase();const {data:{user}}=await c.auth.getUser();if(!user)return;const {data:p}=await c.from("portal_users").select("role,klassmaster_access").eq("id",user.id).single();if(p&&(p.role==="admin"||(p.role==="teacher"&&p.klassmaster_access===true))){link.hidden=false;link.style.removeProperty("display");}}catch(e){}});
  }
  menu.append(link);
 }
}

if (dropdown) {
 document.addEventListener("click", event => {
  if (dropdown.open && !dropdown.contains(event.target)) dropdown.open = false;
 });
 dropdown.addEventListener("keydown", event => {
  if (event.key !== "Escape" || !dropdown.open) return;
  dropdown.open = false;
  dropdown.querySelector("summary").focus();
 });
}

if (["gitarrverkstaden.html","basverkstaden.html","pianoverkstaden.html","trumverkstaden.html","latverkstaden.html","musikkort.html"].includes(location.pathname.split("/").pop())) {const a=document.createElement("a");a.href="musikverkstaden.html";a.textContent="← Musikverkstaden";a.style.cssText="display:inline-block;margin:8px 12px;color:inherit;font-weight:600";document.querySelector("header .brand")?.after(a);}
