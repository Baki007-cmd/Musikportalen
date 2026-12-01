"use strict";const $=id=>document.getElementById(id);const key="musikportalen-board-v1";const bgKey="musikportalen-board-background";function setBackground(value){const allowed=["blue","staff","white","green","dark"];const choice=allowed.includes(value)?value:"blue";document.body.dataset.bg=choice;$("board").dataset.bg=choice;$("background").value=choice;try{localStorage.setItem(bgKey,choice);}catch{}}try{setBackground(localStorage.getItem(bgKey)||"blue");}catch{setBackground("blue");}$("background").addEventListener("change",e=>setBackground(e.target.value));let timer=null,remaining=600,running=false,metro=null,audio=null,beat=0;
const clockFace=$("clockFace"),clockView=$("clockView");
const clockHands=[$("hourHand"),$("minuteHand"),$("secondHand")];
const timeFormat=new Intl.DateTimeFormat("sv-SE",{hour:"2-digit",minute:"2-digit",second:"2-digit"});
const dateFormat=new Intl.DateTimeFormat("sv-SE",{weekday:"long",day:"numeric",month:"long"});
for(let hour=1;hour<=12;hour++){
 const angle=hour*Math.PI/6;
 const number=document.createElement("span");
 number.className="clock-number";
 number.textContent=String(hour);
 number.style.left=50+39*Math.sin(angle)+"%";
 number.style.top=50-39*Math.cos(angle)+"%";
 clockFace.append(number);
}
function updateClock(){
 const now=new Date();
 const seconds=now.getSeconds(),minutes=now.getMinutes()+seconds/60;
 const angles=[(now.getHours()%12+minutes/60)*30,minutes*6,seconds*6];
 clockHands.forEach((hand,index)=>{hand.style.transform="translateX(-50%) rotate("+angles[index]+"deg)";});
 const time=timeFormat.format(now);
 $("clock").textContent=time;
 $("today").textContent=dateFormat.format(now);
 clockFace.setAttribute("aria-label","Analog klocka, "+time);
}
updateClock();
setInterval(updateClock,1000);

const timerFace=$("timerFace"),countdown=$("countdown"),timerDone=$("timerDone");
let timerDuration=600;
function display(){
 const minutes=Math.floor(remaining/60),seconds=remaining%60;
 const time=String(minutes).padStart(2,"0")+":"+String(seconds).padStart(2,"0");
 countdown.textContent=time;
 timerFace.style.setProperty("--time-left",Math.min(100,remaining/timerDuration*100)+"%");
 timerFace.setAttribute("aria-label","Tid kvar: "+time);
 const message=remaining===0?"Tiden är slut!":"";
 if(timerDone.textContent!==message)timerDone.textContent=message;
}
function stopTimer(){running=false;if(timer!==null)clearInterval(timer);timer=null;}
function setMinutes(){
 timerDuration=Math.round(Math.max(1,Math.min(180,Number($("minutes").value)||10))*60);
 remaining=timerDuration;
 display();
}
$("minutes").onchange=()=>{if(!running)setMinutes();};
$("timerStart").onclick=()=>{
 if(running)return;
 if(remaining<=0)setMinutes();
 running=true;
 const end=Date.now()+remaining*1000;
 timer=setInterval(()=>{
  remaining=Math.max(0,Math.ceil((end-Date.now())/1000));
  display();
  if(remaining===0)stopTimer();
 },200);
};
$("timerPause").onclick=stopTimer;
$("timerReset").onclick=()=>{stopTimer();setMinutes();};
function setEditor(id,html,plain){const el=$(id);if(typeof html!=="string"){el.innerText=plain||"";return;}const t=document.createElement("template");t.innerHTML=html;const allowed=new Set(["B","STRONG","I","EM","U","UL","OL","LI","P","DIV","BR","SPAN"]);function clean(root){for(const n of [...root.childNodes]){if(n.nodeType===1){clean(n);if(!allowed.has(n.tagName)){n.replaceWith(...n.childNodes);continue;}const size=n.style.fontSize;for(const a of [...n.attributes])n.removeAttribute(a.name);if(n.tagName==="SPAN"&&["16px","20px","24px","28px","32px","40px"].includes(size))n.style.fontSize=size;}else if(n.nodeType!==3)n.remove();}}clean(t.content);el.innerHTML=t.innerHTML;}
function persist(){try{localStorage.setItem(key,JSON.stringify({goals:$("goals").innerText,instructions:$("instructions").innerText,goalsHtml:$("goals").innerHTML,instructionsHtml:$("instructions").innerHTML,ending:$("ending").innerText,endingHtml:$("ending").innerHTML,light:document.querySelector(".light.active")?.dataset.light}));}catch{}}
const endingTile=document.querySelector('[data-tile="activities"]').cloneNode(true);
endingTile.dataset.tile="ending";
endingTile.querySelector("h2").textContent="AVSLUT";
endingTile.querySelector(".move-handle").setAttribute("aria-label","Flytta AVSLUT");
const endingEditor=endingTile.querySelector(".rich-editor");
endingEditor.id="ending";endingEditor.dataset.placeholder="Sammanfatta lektionen och reflektera";
document.querySelector('[data-tile="activities"]').after(endingTile);
const endingStyle=document.createElement("style");
endingStyle.textContent='#tiles [data-tile="ending"]{min-height:165px;height:175px}#tiles [data-tile="ending"] .rich-editor{min-height:55px}#tiles [data-tile="ending"] h2{font-size:clamp(1.3rem,2vw,1.9rem)}';
endingStyle.textContent+='#tiles [data-tile="ending"]{display:grid;grid-template-columns:auto 1fr;align-content:start;column-gap:14px}#tiles [data-tile="ending"] h2{grid-column:1;grid-row:1;align-self:center;margin:0}#tiles [data-tile="ending"] .format-bar{grid-column:2;grid-row:1;align-self:center;margin:0}#tiles [data-tile="ending"] .rich-editor{grid-column:1/-1;grid-row:2}#tiles [data-tile="ending"] .move-handle,#tiles [data-tile="ending"] .resize-handle{grid-column:1/-1}';
endingStyle.textContent+="#tiles [data-tile=\"goals\"],#tiles [data-tile=\"activities\"]{display:grid;grid-template-columns:auto minmax(0,1fr);align-content:start;column-gap:14px}#tiles [data-tile=\"goals\"] h2,#tiles [data-tile=\"activities\"] h2{grid-column:1;grid-row:1;align-self:center;margin:0}#tiles [data-tile=\"goals\"] .format-bar,#tiles [data-tile=\"activities\"] .format-bar{grid-column:2;grid-row:1;align-self:center;margin:0;min-width:0}#tiles [data-tile=\"goals\"] .rich-editor,#tiles [data-tile=\"activities\"] .rich-editor{grid-column:1/-1;grid-row:2}#tiles [data-tile=\"goals\"] .move-handle,#tiles [data-tile=\"activities\"] .move-handle,#tiles [data-tile=\"goals\"] .resize-handle,#tiles [data-tile=\"activities\"] .resize-handle{grid-column:1/-1}";
document.head.append(endingStyle);
try{const saved=JSON.parse(localStorage.getItem(key)||"{}");setEditor("goals",saved.goalsHtml,saved.goals);setEditor("instructions",saved.instructionsHtml,saved.instructions);setEditor("ending",saved.endingHtml,saved.ending);if(saved.light)chooseLight(saved.light);}catch{}
for(const id of ["goals","instructions","ending"]){$(id).addEventListener("input",persist);$(id).addEventListener("paste",e=>{e.preventDefault();document.execCommand("insertText",false,e.clipboardData.getData("text/plain"));});}
function chooseLight(value){document.querySelectorAll(".light").forEach(b=>b.classList.toggle("active",b.dataset.light===value));$("lightLabel").textContent=({red:"Röd – tyst arbete",yellow:"Gul – låg samtalsnivå",green:"Grön – samarbete"})[value]||"";}
document.querySelectorAll(".light").forEach(b=>b.onclick=()=>{chooseLight(b.dataset.light);persist();});
const metroFace=$("metroFace");
function stopMetro(){
 if(metro!==null)clearInterval(metro);
 metro=null;
 $("metro").textContent="Starta metronom";
 $("beat").textContent="♩";
 metroFace.style.setProperty("--metro-beat-duration","0ms");
 metroFace.style.setProperty("--metro-angle","0deg");
 metroFace.setAttribute("aria-label","Metronomens pendel, stoppad");
}
function tick(){
 const currentBeat=beat++%4+1;
 $("beat").textContent="♩ "+currentBeat;
 metroFace.style.setProperty("--metro-angle",currentBeat%2?"-27deg":"27deg");
 metroFace.setAttribute("aria-label","Metronomens pendel, taktslag "+currentBeat);
 if(!audio)return;
 const osc=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime;
 osc.frequency.value=currentBeat===1?880:620;
 gain.gain.setValueAtTime(.0001,now);
 gain.gain.exponentialRampToValueAtTime(.15,now+.01);
 gain.gain.exponentialRampToValueAtTime(.0001,now+.1);
 osc.connect(gain);gain.connect(audio.destination);
 osc.start(now);osc.stop(now+.11);
}
$("metro").onclick=()=>{
 if(metro!==null){stopMetro();return;}
 const Audio=window.AudioContext||window.webkitAudioContext;
 if(Audio){audio ||= new Audio();audio.resume();}
 const bpm=Math.max(40,Math.min(220,Number($("bpm").value)||80));
 $("bpm").value=bpm;
 const interval=60000/bpm;
 metroFace.style.setProperty("--metro-beat-duration",interval+"ms");
 beat=0;tick();
 metro=setInterval(tick,interval);
 $("metro").textContent="Stoppa metronom";
};
$("bpm").onchange=()=>{if(metro!==null){stopMetro();$("metro").click();}};
$("fullscreen").onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else $("board").requestFullscreen?.();};
const dockToggle=$("dockToggle"),dock=document.querySelector(".bottom-dock");dockToggle.addEventListener("click",()=>{const collapsed=dock.classList.toggle("collapsed");dockToggle.setAttribute("aria-expanded",String(!collapsed));dockToggle.textContent=collapsed?"Verktyg ⌃":"Dölj ⌄";dockToggle.title=collapsed?"Visa verktygsfältet":"Dölj verktygsfältet";});
if(window.matchMedia("(max-width:700px)").matches){dock.classList.add("collapsed");dockToggle.setAttribute("aria-expanded","false");dockToggle.textContent="Verktyg ⌃";dockToggle.title="Visa verktygsfältet";}
$("reset").onclick=()=>{if(!confirm("Nollställ anteckningar, timer och arbetsro?"))return;stopTimer();stopMetro();$("goals").replaceChildren();$("instructions").replaceChildren();$("ending").replaceChildren();resizeTextAreas();$("minutes").value=10;setMinutes();chooseLight("green");persist();};
display();

let cloudClient=null,cloudUser=null,openedBoardId=null;
function boardStatus(s){$("boardStatus").textContent=s;}
const titledTiles=document.querySelectorAll("#tiles [data-tile], #floatingMetronome");
function getTileTitles(){const titles={};titledTiles.forEach(tile=>{titles[tile.dataset.tile]=tile.querySelector("h2")?.textContent||"";});return titles;}
function restoreTileTitles(titles){titledTiles.forEach(tile=>{const title=tile.querySelector("h2");if(title)title.textContent=typeof titles?.[tile.dataset.tile]==="string"&&titles[tile.dataset.tile].trim()?titles[tile.dataset.tile].trim():defaultTileTitles[tile.dataset.tile];});}
const defaultTileTitles={};titledTiles.forEach(tile=>{defaultTileTitles[tile.dataset.tile]=tile.querySelector("h2")?.textContent||"";const button=document.createElement("button");button.type="button";button.className="rename-tile";button.textContent="Byt rubrik";button.title="Ändra namnet på denna ruta";button.addEventListener("click",()=>{const heading=tile.querySelector("h2");const next=prompt("Nytt namn på rutan:",heading.textContent);if(next===null)return;const name=next.trim().slice(0,70);if(name)heading.textContent=name;});tile.querySelector("h2")?.after(button);});
function boardSnapshot(){return {tileTitles:getTileTitles(),grade:$("boardGrade").value,day:$("boardDay").value,lessonTime:$("boardTime").value,background:$("background").value,goals:$("goals").innerText,instructions:$("instructions").innerText,goalsHtml:$("goals").innerHTML,instructionsHtml:$("instructions").innerHTML,ending:$("ending").innerText,endingHtml:$("ending").innerHTML,light:document.querySelector(".light.active")?.dataset.light||"green",minutes:Number($("minutes").value)||10,remaining,timerDuration,bpm:Number($("bpm").value)||80,tilePositions:getTilePositions(),visibleExtras:getVisibleExtras()};}
function restoreBoard(data){restoreTileTitles(data.tileTitles);$("boardGrade").value=String(data.grade||$("boardGrade").value);if(data.day)$("boardDay").value=data.day;if(data.lessonTime)$("boardTime").value=data.lessonTime;stopTimer();stopMetro();setBackground(data.background||"blue");setEditor("goals",data.goalsHtml,data.goals);setEditor("instructions",data.instructionsHtml,data.instructions);setEditor("ending",data.endingHtml,data.ending);chooseLight(["red","yellow","green"].includes(data.light)?data.light:"green");$("minutes").value=Math.max(1,Math.min(180,Number(data.minutes)||10));remaining=Math.max(0,Math.min(10800,Number.isFinite(Number(data.remaining))?Number(data.remaining):600));timerDuration=Math.max(remaining,Math.round(clamp(Number(data.timerDuration)||Number($("minutes").value)*60,60,10800)));$("bpm").value=Math.max(40,Math.min(220,Number(data.bpm)||80));display();persist();applyTilePositions(data.tilePositions||{});persistPositions();setVisibleExtras(Array.isArray(data.visibleExtras)?data.visibleExtras:[]);resizeTextAreas();}
async function listBoards(){const {data,error}=await cloudClient.from("classroom_boards").select("id,title,content,updated_at").eq("owner_id",cloudUser.id).order("updated_at",{ascending:false});if(error)throw error;const root=$("savedBoards");root.replaceChildren();const filtered=data||[];if(!filtered.length)root.textContent="Du har inga sparade tavlor ännu.";for(const item of filtered){const open=document.createElement("button");open.textContent="Öppna: "+item.title+" ("+[item.content?.day,item.content?.grade?"åk "+item.content.grade:"",item.content?.lessonTime].filter(Boolean).join(", ")+")";open.onclick=()=>{openedBoardId=item.id;$("boardName").value=item.title;restoreBoard(item.content||{});$("updateBoard").hidden=false;boardStatus("Tavlan öppnad. Välj Uppdatera öppnad tavla för att ändra originalet eller Spara som ny tavla för en kopia.");};const remove=document.createElement("button");remove.className="secondary";remove.textContent="Ta bort";remove.onclick=async()=>{if(!confirm("Ta bort den sparade klassrumstavlan?"))return;const {error}=await cloudClient.from("classroom_boards").delete().eq("id",item.id).eq("owner_id",cloudUser.id);if(error){boardStatus(error.message);return;}if(openedBoardId===item.id){openedBoardId=null;$("updateBoard").hidden=true;}await listBoards();boardStatus("Tavlan togs bort.");};root.append(open,remove);}}
// PDF via webbläsarens utskriftsdialog; välj "Spara som PDF".
const pdfButton=$("exportPdf");
pdfButton.addEventListener("click",()=>{
 const title=$("boardName").value.trim()||"Klassrumstavla";
 const grade="Åk "+$("boardGrade").value;
 const day=$("boardDay").value;
 const time=$("boardTime").value.trim();
 const oldTitle=document.title;
 document.title=(title+" - "+grade+" - "+day).replace(/[\\/:*?"<>|]/g,"-");
 let heading=document.getElementById("pdfPrintHeading");
 if(!heading){heading=document.createElement("div");heading.id="pdfPrintHeading";heading.style.cssText="display:none";$("tiles").before(heading);}
 heading.textContent=[title,grade,day,time].filter(Boolean).join(" · ");
 const style=document.createElement("style");
 style.id="pdfPrintHeadingStyle";
 style.textContent="@media print{#pdfPrintHeading{display:block!important;font-size:14pt;font-weight:700;margin:0 0 12px}.toolbar h1{display:none!important}}";
 document.head.append(style);
 const cleanup=()=>{document.title=oldTitle;style.remove();heading.remove();window.removeEventListener("afterprint",cleanup);};
 window.addEventListener("afterprint",cleanup);
 window.print();
});
async function saveBoardCopy(updateExisting){
 if(!cloudUser){boardStatus("Logga in för att spara.");return;}
 if(updateExisting&&!openedBoardId){boardStatus("Öppna först en sparad tavla för att uppdatera den.");return;}
 const btn=$(updateExisting?"updateBoard":"saveBoard");
 btn.disabled=true;
 try{
  const row={owner_id:cloudUser.id,title:$("boardName").value.trim()||"Min klassrumstavla",content:boardSnapshot()};
  const query=updateExisting
   ?cloudClient.from("classroom_boards").update(row).eq("id",openedBoardId).eq("owner_id",cloudUser.id).select("id").single()
   :cloudClient.from("classroom_boards").insert(row).select("id").single();
  const {data,error}=await query;
  if(error)throw error;
  openedBoardId=data.id;
  $("updateBoard").hidden=false;
  await listBoards();
  boardStatus(updateExisting?"Den öppnade tavlan har uppdaterats.":"En ny tavla har sparats under Mina sparade klassrumstavlor. Tidigare tavlor finns kvar.");
 }catch(e){boardStatus("Kunde inte spara tavlan: "+e.message);}
 finally{btn.disabled=false;}
}
$("saveBoard").onclick=()=>saveBoardCopy(false);
$("updateBoard").onclick=()=>saveBoardCopy(true);
function updateBoardName(){const now=new Date();const date=String(now.getFullYear()).slice(-2)+String(now.getMonth()+1).padStart(2,"0")+String(now.getDate()).padStart(2,"0");$("boardName").value="ÅK"+$("boardGrade").value+" "+$("boardDay").value.toLowerCase()+" "+date;}
function suggestLessonTime(){
 const day=$("boardDay").value,grade=$("boardGrade").value;
 const times={
  "Fredag|8":"14:20–15:10",
  "Torsdag|4":"09:15–09:55",
  "Torsdag|6":"10:35–11:15",
  "Torsdag|7":"11:40–12:30"
 };
 const suggested=times[day+"|"+grade];
 if(suggested)$("boardTime").value=suggested;
 else if(day==="Fredag"&&grade==="5")$("boardTime").value="09:40–10:20";
 else $("boardTime").value="";
}
for(const id of ["boardGrade","boardDay","boardTime"])$(id).addEventListener("change",()=>{if(id!=="boardTime")suggestLessonTime();if(id!=="boardTime")updateBoardName();openedBoardId=null;$("updateBoard").hidden=true;if(cloudClient&&cloudUser)listBoards().catch(e=>boardStatus("Kunde inte visa tavlor: "+e.message));});
suggestLessonTime();
function detectScheduledLesson(){
 const now=new Date();
 const weekdays=["Söndag","Måndag","Tisdag","Onsdag","Torsdag","Fredag","Lördag"];
 const day=weekdays[now.getDay()];
 const schedules={
  "Måndag":[["10:45","11:30","3"],["12:30","13:15","3"],["13:25","14:10","3"]],
  "Torsdag":[["09:15","09:55","4"],["10:35","11:15","6"],["11:40","12:30","7"],["13:20","14:10","7"]],
  "Fredag":[["09:40","10:20","5"],["10:30","11:10","5"],["11:20","12:00","5"],["14:20","15:10","8"]]
 };
 const slots=schedules[day]||[];
 if(!slots.length)return;
 const current=now.getHours()*60+now.getMinutes();
 const mins=s=>{const [h,m]=s.split(":").map(Number);return h*60+m;};
 const active=slots.find(([start,end])=>current>=mins(start)&&current<mins(end));
 const upcoming=slots.find(([start])=>current<mins(start));
 const match=active||upcoming;
 if(!match)return;
 $("boardDay").value=day;
 $("boardGrade").value=match[2];
 $("boardTime").value=match[0]+"–"+match[1];
 boardStatus((active?"Pågående lektion":"Nästa lektion")+": "+day+", åk "+match[2]+", "+$("boardTime").value+". Välj en sparad tavla nedan.");
}
detectScheduledLesson();
updateBoardName();
$("newBoard").onclick=()=>{openedBoardId=null;$("updateBoard").hidden=true;$("boardName").value="Min klassrumstavla";updateBoardName();restoreBoard({grade:$("boardGrade").value,day:$("boardDay").value,lessonTime:$("boardTime").value,background:"blue",goals:"",instructions:"",light:"green",minutes:10,remaining:600,bpm:80});boardStatus("Ny tavla. Spara när du vill behålla den.");};
(async()=>{try{cloudClient=await getMusikportalenSupabase();const {data:{user},error}=await cloudClient.auth.getUser();if(error||!user){location.replace("login.html");return;}const {data:profile,error:roleError}=await cloudClient.from("portal_users").select("role").eq("id",user.id).single();if(roleError||!["teacher","admin"].includes(profile?.role)){boardStatus("Du saknar lärarbehörighet. Kontakta administratören.");return;}cloudUser=user;boardStatus("Inloggad. Du kan spara klassrumstavlan.");await listBoards();}catch(e){boardStatus("Kunde inte läsa sparade tavlor: "+e.message);}})();




const tiles=$("tiles"),positionsKey="musikportalen-tile-positions";
const tileEls=[...tiles.querySelectorAll("[data-tile]")];
const defaultPositions={
 goals:{x:2,y:2},
 activities:{x:51,y:2},
 ending:{x:2,y:45}
};
const isMobileBoard=()=>window.matchMedia("(max-width:700px)").matches;
let desktopTilePositions={};
function clamp(n,min,max){return Math.min(max,Math.max(min,n));}
function getTilePositions(){
 if(isMobileBoard())return JSON.parse(JSON.stringify(desktopTilePositions));
 const result={};
 for(const tile of tileEls)result[tile.dataset.tile]={
  x:+(tile.offsetLeft/tiles.clientWidth*100).toFixed(3),
  y:+(tile.offsetTop/tiles.clientHeight*100).toFixed(3),
  w:+(tile.offsetWidth/tiles.clientWidth*100).toFixed(3),
  h:tile.offsetHeight
 };
 desktopTilePositions=JSON.parse(JSON.stringify(result));
 return result;
}
function applyTilePositions(saved){
 desktopTilePositions=JSON.parse(JSON.stringify(saved||{}));
 tileEls.forEach(tile=>{
  const tileId=tile.dataset.tile;
  const p=saved?.[tileId]||{};
  const fallback=defaultPositions[tileId]||{x:0,y:0};
  const defaultWidth=tile.dataset.tile==="ending"?48:["goals","activities"].includes(tile.dataset.tile)?47:30;
  const width=Number.isFinite(Number(p.w))&&Number(p.w)>0?Number(p.w):defaultWidth;
  tile.style.width=clamp(width,18,100)+"%";
  tile.style.height=tile.dataset.tile==="ending"&&!p.h?"175px":"";
  if(Number.isFinite(Number(p.h))&&Number(p.h)>0)tile.style.height=clamp(Number(p.h),135,1200)+"px";
  const x=Number.isFinite(Number(p.x))?Number(p.x):fallback.x;
  const y=Number.isFinite(Number(p.y))?Number(p.y):fallback.y;
  tile.style.left=clamp(x,0,Math.max(0,100-tile.offsetWidth/tiles.clientWidth*100))+"%";
  tile.style.top=clamp(y,0,Math.max(0,100-tile.offsetHeight/tiles.clientHeight*100))+"%";
 });
}
function persistPositions(){try{localStorage.setItem(positionsKey,JSON.stringify(getTilePositions()));}catch{}}
let initialPositions={};try{initialPositions=JSON.parse(localStorage.getItem(positionsKey)||"{}");}catch{}
applyTilePositions({});
let gesture=null;
tileEls.forEach(tile=>{
 for(const [selector,kind] of [[".move-handle","move"],[".resize-handle","resize"]]){
  const handle=tile.querySelector(selector);
  if(!handle)continue;
  handle.addEventListener("pointerdown",e=>{
   if(!document.body.classList.contains("editing")||(e.pointerType==="mouse"&&e.button!==0))return;
   e.preventDefault();
   gesture={tile,kind,id:e.pointerId,x:e.clientX,y:e.clientY,left:tile.offsetLeft,top:tile.offsetTop,width:tile.offsetWidth,height:tile.offsetHeight};
   tile.classList.add("moving");
   handle.setPointerCapture(e.pointerId);
  });
  handle.addEventListener("pointermove",e=>{
   if(!gesture||gesture.tile!==tile||gesture.id!==e.pointerId)return;
   const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;
   if(gesture.kind==="move"){
    tile.style.left=clamp(gesture.left+dx,0,Math.max(0,tiles.clientWidth-tile.offsetWidth))/tiles.clientWidth*100+"%";
    tile.style.top=clamp(gesture.top+dy,0,Math.max(0,tiles.clientHeight-tile.offsetHeight))/tiles.clientHeight*100+"%";
   }else{
    tile.style.width=clamp(gesture.width+dx,220,tiles.clientWidth-gesture.left)/tiles.clientWidth*100+"%";
    tile.style.height=clamp(gesture.height+dy,135,Math.max(135,tiles.clientHeight-gesture.top))+"px";
   }
  });
  const finish=e=>{if(!gesture||gesture.tile!==tile||gesture.id!==e.pointerId)return;tile.classList.remove("moving");gesture=null;persistPositions();};
  handle.addEventListener("pointerup",finish);
  handle.addEventListener("pointercancel",finish);
  handle.addEventListener("lostpointercapture",()=>{if(gesture?.tile===tile){tile.classList.remove("moving");gesture=null;persistPositions();}});
 }
});
window.addEventListener("resize",()=>{if(isMobileBoard())return;const positions=Object.keys(desktopTilePositions).length?desktopTilePositions:getTilePositions();applyTilePositions(positions);});
function setEditMode(enabled){
 document.body.classList.toggle("editing",enabled);
 $("editMode").textContent=enabled?"Klar – visa tavlan":"Redigera tavlan";
 $("editMode").setAttribute("aria-pressed",String(enabled));
 for(const id of ["goals","instructions","ending"])$(id).contentEditable="true";
 $("boardName").readOnly=!enabled;
}
$("editMode").addEventListener("click",()=>setEditMode(!document.body.classList.contains("editing")));
setEditMode(false);

// Keep floating tools in the viewport and preserve their layout on this device.
function setupFloatingTool(panel,drag,resize,storageKey,minWidth,maxWidth,previousKey){
 let geometry={},gesture=null;
 try{geometry=JSON.parse(localStorage.getItem(storageKey)||(previousKey&&localStorage.getItem(previousKey))||"null")||{};}catch{}
 function position(x,y){
  panel.style.left=clamp(x,0,Math.max(0,innerWidth-panel.offsetWidth))+"px";
  panel.style.top=clamp(y,0,Math.max(0,innerHeight-panel.offsetHeight))+"px";
  panel.style.right="auto";
 }
 function fit(){
  if(panel.hidden||!panel.offsetWidth)return;
  if(Number.isFinite(geometry.w))panel.style.width=clamp(geometry.w,minWidth,maxWidth)+"px";
  const rect=panel.getBoundingClientRect();
  position(Number.isFinite(geometry.x)?geometry.x:rect.left,Number.isFinite(geometry.y)?geometry.y:rect.top);
 }
 function save(){
  geometry={x:panel.offsetLeft,y:panel.offsetTop,w:panel.offsetWidth};
  try{localStorage.setItem(storageKey,JSON.stringify(geometry));}catch{}
 }
 function change(kind,rect,dx,dy){
  if(kind==="resize")panel.style.width=clamp(rect.width+dx,minWidth,maxWidth)+"px";
  position(rect.left+(kind==="move"?dx:0),rect.top+(kind==="move"?dy:0));
 }
 for(const [handle,kind] of [[drag,"move"],[resize,"resize"]]){
  handle.addEventListener("pointerdown",e=>{
   if(gesture||(e.pointerType==="mouse"&&e.button!==0))return;
   e.preventDefault();
   gesture={id:e.pointerId,kind,x:e.clientX,y:e.clientY,rect:panel.getBoundingClientRect()};
   handle.setPointerCapture(e.pointerId);
  });
  handle.addEventListener("pointermove",e=>{
   if(gesture?.id!==e.pointerId||gesture.kind!==kind)return;
   change(kind,gesture.rect,e.clientX-gesture.x,e.clientY-gesture.y);
  });
  const finish=e=>{if(gesture?.id!==e.pointerId)return;gesture=null;save();};
  handle.addEventListener("pointerup",finish);
  handle.addEventListener("pointercancel",finish);
  handle.addEventListener("lostpointercapture",finish);
  handle.addEventListener("keydown",e=>{
   const directions={ArrowLeft:[-10,0],ArrowRight:[10,0],ArrowUp:[0,-10],ArrowDown:[0,10]};
   const step=directions[e.key];
   if(!step||(kind==="resize"&&!step[0]))return;
   e.preventDefault();
   change(kind,panel.getBoundingClientRect(),...step);
   save();
  });
 }
 window.addEventListener("resize",fit);
 return {panel,fit};
}
const floatingTools={
 timer:setupFloatingTool($("floatingTimer"),$("timerDrag"),$("timerResize"),"musikportalen-floating-timer-geometry",150,360),
 quiet:setupFloatingTool($("floatingQuiet"),$("quietDrag"),$("quietResize"),"musikportalen-floating-quiet-geometry",95,310),
 clock:setupFloatingTool($("floatingClock"),$("clockDrag"),$("clockResize"),"musikportalen-floating-clock-geometry",130,310,"musikportalen-floating-clock-position"),
 metronome:setupFloatingTool($("floatingMetronome"),$("metroDrag"),$("metroResize"),"musikportalen-floating-metronome-geometry",150,360)
};
function setupToolView(select,analog,digital,tool,storageKey){
 function apply(){
  analog.hidden=select.value==="digital";
  digital.hidden=select.value==="analog";
  tool.fit();
 }
 try{
  const saved=localStorage.getItem(storageKey);
  if(["both","analog","digital"].includes(saved))select.value=saved;
 }catch{}
 apply();
 select.addEventListener("change",()=>{
  apply();
  try{localStorage.setItem(storageKey,select.value);}catch{}
 });
}
setupToolView(clockView,clockFace,$("digitalClock"),floatingTools.clock,"musikportalen-floating-clock-view");
setupToolView($("timerView"),timerFace,countdown,floatingTools.timer,"musikportalen-floating-timer-view");
setupToolView($("metroView"),metroFace,$("beat"),floatingTools.metronome,"musikportalen-floating-metronome-view");
const extraIds=Object.keys(floatingTools);
const extrasKey="musikportalen-visible-extras";
function getVisibleExtras(){return extraIds.filter(id=>!floatingTools[id].panel.hidden);}
function setVisibleExtras(ids){
 const selected=Array.isArray(ids)?ids:[];
 for(const id of extraIds){
  const tool=floatingTools[id];
  tool.panel.hidden=!selected.includes(id);
  tool.fit();
 }
 try{localStorage.setItem(extrasKey,JSON.stringify(getVisibleExtras()));}catch{}
 document.querySelectorAll(".extra-toggle").forEach(button=>button.setAttribute("aria-pressed",String(selected.includes(button.dataset.extra))));
 $("hideExtras").hidden=getVisibleExtras().length===0;
}
document.querySelectorAll(".extra-toggle").forEach(button=>button.addEventListener("click",()=>{const id=button.dataset.extra;const visible=getVisibleExtras();setVisibleExtras(visible.includes(id)?visible.filter(x=>x!==id):[...visible,id]);}));
$("hideExtras").addEventListener("click",()=>setVisibleExtras([]));
// Extra verktyg är dolda när tavlan öppnas. De väljs via knapparna i verktygsfältet.
setVisibleExtras([]);
document.querySelectorAll(".format-bar button").forEach(b=>{b.addEventListener("mousedown",e=>e.preventDefault());b.addEventListener("click",()=>{const el=b.closest(".tile").querySelector(".rich-editor");el.focus();document.execCommand(b.dataset.format,false,null);persist();resizeTextAreas();});});
document.querySelectorAll(".font-size").forEach(s=>s.addEventListener("change",()=>{const el=s.closest(".tile").querySelector(".rich-editor");const selection=window.getSelection();if(!selection.rangeCount||selection.isCollapsed||!el.contains(selection.anchorNode)){s.value="";return;}const range=selection.getRangeAt(0);const span=document.createElement("span");span.style.fontSize=s.value+"px";span.append(range.extractContents());range.insertNode(span);selection.removeAllRanges();el.focus();persist();resizeTextAreas();s.value="";}));
function resizeTextAreas(){
 for(const id of ["goals","instructions","ending"]){
  const el=$(id);
  el.style.height="auto";
  const minHeight=window.matchMedia("(max-width:700px)").matches?68:260;
  el.style.height=Math.max(minHeight,el.scrollHeight+4)+"px";
 }
}
for(const id of ["goals","instructions"])$(id).addEventListener("input",resizeTextAreas);
resizeTextAreas();

// Recalculate editable content heights when switching between desktop and mobile.
window.addEventListener("resize",resizeTextAreas);
