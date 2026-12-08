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
  ["Gitarrverkstaden", "gitarrverkstaden.html"],
  ["Basverkstaden", "basverkstaden.html"],
  ["Pianoverkstaden", "pianoverkstaden.html"],
  ["Trumverkstaden", "trumverkstaden.html"],
  ["Låtverkstaden", "latverkstaden.html"],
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
