"use strict";const $=id=>document.getElementById(id);const key="musikportalen-board-v1";const bgKey="musikportalen-board-background";function setBackground(value){const allowed=["blue","staff","white","green","dark"];const choice=allowed.includes(value)?value:"blue";document.body.dataset.bg=choice;$("board").dataset.bg=choice;$("background").value=choice;try{localStorage.setItem(bgKey,choice);}catch{}}try{setBackground(localStorage.getItem(bgKey)||"blue");}catch{setBackground("blue");}const backgroundToggle=$("backgroundToggle"),backgroundOptions=$("backgroundOptions");
function showBackgroundOptions(show){
 backgroundOptions.hidden=!show;
 backgroundToggle.setAttribute("aria-expanded",String(show));
 if(show)$("background").focus();
}
backgroundToggle.addEventListener("click",()=>showBackgroundOptions(backgroundOptions.hidden));
$("background").addEventListener("change",e=>{
 setBackground(e.target.value);
 showBackgroundOptions(false);
 backgroundToggle.focus();
});
backgroundOptions.addEventListener("keydown",e=>{
 if(e.key!=="Escape")return;
 e.preventDefault();
 showBackgroundOptions(false);
 backgroundToggle.focus();
});let timer=null,remaining=600,running=false,metro=null,audio=null,beat=0;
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
function persist(){try{localStorage.setItem(key,JSON.stringify({boardTitle,goals:$("goals").innerText,instructions:$("instructions").innerText,goalsHtml:$("goals").innerHTML,instructionsHtml:$("instructions").innerHTML,ending:$("ending").innerText,endingHtml:$("ending").innerHTML,visibleTiles:getVisibleTiles(),light:document.querySelector(".light.active")?.dataset.light}));}catch{}}
const endingTile=document.querySelector('[data-tile="activities"]').cloneNode(true);
endingTile.dataset.tile="ending";
endingTile.id="endingTile";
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
for(const tile of document.querySelectorAll("#tiles .tile")){
 const header=document.createElement("div");
 header.className="tile-header";
 header.append(tile.querySelector("h2"),tile.querySelector(".move-handle"));
 tile.prepend(header);
}
const baseTileIds=["goals","activities","ending"];
let boardTitle="";
function askBoardTitle(currentTitle=""){
 const title=window.prompt("Skriv tavlans namn",currentTitle);
 return title===null?null:title.trim().slice(0,100);
}
try{const saved=JSON.parse(localStorage.getItem(key)||"{}");boardTitle=typeof saved.boardTitle==="string"?saved.boardTitle:"";setEditor("goals",saved.goalsHtml,saved.goals);setEditor("instructions",saved.instructionsHtml,saved.instructions);setEditor("ending",saved.endingHtml,saved.ending);if(saved.light)chooseLight(saved.light);}catch{}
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
const dockToggle=$("dockToggle"),dock=document.querySelector(".bottom-dock");
dockToggle.addEventListener("click",()=>{
 const collapsed=dock.classList.toggle("collapsed");
 dockToggle.setAttribute("aria-expanded",String(!collapsed));
 dockToggle.textContent=collapsed?"Verktyg ‹":"Dölj meny ›";
 dockToggle.title=collapsed?"Visa verktygsmenyn":"Dölj verktygsmenyn";
 for(const tool of Object.values(floatingTools))tool.fit();
});
if(window.matchMedia("(max-width:700px)").matches){dock.classList.add("collapsed");dockToggle.setAttribute("aria-expanded","false");dockToggle.textContent="Verktyg ‹";dockToggle.title="Visa verktygsmenyn";}
$("reset").onclick=()=>{if(!confirm("Nollställ anteckningar, timer och arbetsro?"))return;stopTimer();stopMetro();$("goals").replaceChildren();$("instructions").replaceChildren();$("ending").replaceChildren();resizeTextAreas();$("minutes").value=10;setMinutes();chooseLight("green");persist();};
display();

let cloudClient=null,cloudUser=null,openedBoardId=null;
let boardSchedule={};
let savedBoardItems=[];
function boardStatus(s){$("boardStatus").textContent=s;}
const titledTiles=document.querySelectorAll("#tiles [data-tile], #floatingMetronome");
function getTileTitles(){const titles={};titledTiles.forEach(tile=>{titles[tile.dataset.tile]=tile.querySelector("h2")?.textContent||"";});return titles;}
function restoreTileTitles(titles){titledTiles.forEach(tile=>{const title=tile.querySelector("h2");if(title)title.textContent=typeof titles?.[tile.dataset.tile]==="string"&&titles[tile.dataset.tile].trim()?titles[tile.dataset.tile].trim():defaultTileTitles[tile.dataset.tile];});}
const defaultTileTitles={};titledTiles.forEach(tile=>{defaultTileTitles[tile.dataset.tile]=tile.querySelector("h2")?.textContent||"";const button=document.createElement("button");button.type="button";button.className="rename-tile";button.textContent="Byt rubrik";button.title="Ändra namnet på denna ruta";button.addEventListener("click",()=>{const heading=tile.querySelector("h2");const next=prompt("Nytt namn på rutan:",heading.textContent);if(next===null)return;const name=next.trim().slice(0,70);if(name)heading.textContent=name;});tile.querySelector("h2")?.after(button);});
function boardSnapshot(){return {newTools:snapshotNewTools(),tileTitles:getTileTitles(),...boardSchedule,background:$("background").value,goals:$("goals").innerText,instructions:$("instructions").innerText,goalsHtml:$("goals").innerHTML,instructionsHtml:$("instructions").innerHTML,ending:$("ending").innerText,endingHtml:$("ending").innerHTML,light:document.querySelector(".light.active")?.dataset.light||"green",minutes:Number($("minutes").value)||10,remaining,timerDuration,bpm:Number($("bpm").value)||80,tilePositions:getTilePositions(),visibleTiles:getVisibleTiles(),visibleExtras:getVisibleExtras()};}
function restoreBoard(data){restoreTileTitles(data.tileTitles);boardSchedule={grade:data.grade,day:data.day,lessonTime:data.lessonTime,start:data.start,end:data.end};syncScheduleFields();stopTimer();stopMetro();setBackground(data.background||"blue");setEditor("goals",data.goalsHtml,data.goals);setEditor("instructions",data.instructionsHtml,data.instructions);setEditor("ending",data.endingHtml,data.ending);chooseLight(["red","yellow","green"].includes(data.light)?data.light:"green");$("minutes").value=Math.max(1,Math.min(180,Number(data.minutes)||10));remaining=Math.max(0,Math.min(10800,Number.isFinite(Number(data.remaining))?Number(data.remaining):600));timerDuration=Math.max(remaining,Math.round(clamp(Number(data.timerDuration)||Number($("minutes").value)*60,60,10800)));$("bpm").value=Math.max(40,Math.min(220,Number(data.bpm)||80));display();applyTilePositions(data.tilePositions||{});setVisibleTiles(data.visibleTiles);persist();persistPositions();setVisibleExtras(Array.isArray(data.visibleExtras)?data.visibleExtras:[]);resizeTextAreas();restoreNewTools(data.newTools);}
async function listBoards(){const {data,error}=await cloudClient.from("classroom_boards").select("id,title,content,updated_at").eq("owner_id",cloudUser.id).order("updated_at",{ascending:false});if(error)throw error;const root=$("savedBoards");root.replaceChildren();const filtered=data||[];savedBoardItems=filtered;refreshBoardScheduleList();if(!filtered.length)root.textContent="Du har inga sparade tavlor ännu.";for(const item of filtered){const open=document.createElement("button");open.textContent="Öppna: "+item.title+" ("+[item.content?.day,item.content?.grade?"åk "+item.content.grade:"",item.content?.lessonTime].filter(Boolean).join(", ")+")";open.onclick=()=>{openedBoardId=item.id;boardTitle=item.title;restoreBoard(item.content||{});$("updateBoard").hidden=false;boardStatus("Tavlan öppnad. Välj Uppdatera öppnad tavla för att ändra originalet eller Spara som ny tavla för en kopia.");};const remove=document.createElement("button");remove.className="secondary";remove.textContent="Ta bort";remove.onclick=async()=>{if(!confirm("Ta bort den sparade klassrumstavlan?"))return;const {error}=await cloudClient.from("classroom_boards").delete().eq("id",item.id).eq("owner_id",cloudUser.id);if(error){boardStatus(error.message);return;}if(openedBoardId===item.id){openedBoardId=null;$("updateBoard").hidden=true;}await listBoards();boardStatus("Tavlan togs bort.");};root.append(open,remove);}}
async function saveBoardCopy(updateExisting){
 if(!cloudUser){boardStatus("Logga in för att spara.");return;}
 if(updateExisting&&!openedBoardId){boardStatus("Öppna först en sparad tavla för att uppdatera den.");return;}
 let title=boardTitle;
 if(!updateExisting&&(!title||openedBoardId)){
  title=askBoardTitle(title);
  if(title===null)return;
 }
 const btn=$(updateExisting?"updateBoard":"saveBoard");
 btn.disabled=true;
 try{
  const row={owner_id:cloudUser.id,title:title||"Min klassrumstavla",content:await snapshotBoardWithMedia()};
  const query=updateExisting
   ?cloudClient.from("classroom_boards").update(row).eq("id",openedBoardId).eq("owner_id",cloudUser.id).select("id").single()
   :cloudClient.from("classroom_boards").insert(row).select("id").single();
  const {data,error}=await query;
  if(error)throw error;
  openedBoardId=data.id;
  boardTitle=row.title;
  persist();
  $("updateBoard").hidden=false;
  await listBoards();
  boardStatus(updateExisting?"Den öppnade tavlan har uppdaterats.":"En ny tavla har sparats under Mina sparade klassrumstavlor. Tidigare tavlor finns kvar.");
 }catch(e){boardStatus("Kunde inte spara tavlan: "+e.message);}
 finally{btn.disabled=false;}
}
$("saveBoard").onclick=()=>saveBoardCopy(false);
$("updateBoard").onclick=()=>saveBoardCopy(true);
$("newBoard").onclick=()=>{
 const title=askBoardTitle();
 if(title===null)return;
 openedBoardId=null;
 $("updateBoard").hidden=true;
 boardTitle=title;
 restoreBoard({background:"blue",goals:"",instructions:"",visibleTiles:[],light:"green",minutes:10,remaining:600,bpm:80});
 boardStatus("Ny tavla. Spara när du vill behålla den.");
};
(async()=>{try{cloudClient=await getMusikportalenSupabase();const {data:{user},error}=await cloudClient.auth.getUser();if(error||!user){location.replace("login.html");return;}const {data:profile,error:roleError}=await cloudClient.from("portal_users").select("role").eq("id",user.id).single();if(roleError||!["teacher","admin"].includes(profile?.role)){boardStatus("Du saknar lärarbehörighet. Kontakta administratören.");return;}cloudUser=user;boardStatus("Inloggad. Du kan spara klassrumstavlan.");await listBoards();}catch(e){boardStatus("Kunde inte läsa sparade tavlor: "+e.message);}})();




const tiles=$("tiles"),positionsKey="musikportalen-tile-positions";
const tileEls=[...tiles.querySelectorAll("[data-tile]")];
const defaultPositions={
 goals:{x:2,y:2},
 activities:{x:51,y:2},
 ending:{x:2,y:45}
};
const isMobileBoard=()=>window.matchMedia("(max-width:700px)").matches;
let tilePositionCache={};
function clamp(n,min,max){return Math.min(max,Math.max(min,n));}
function getTilePositions(){
 const result={};
 for(const tile of tileEls){
  const id=tile.dataset.tile;
  if(tile.hidden){
   result[id]={...tilePositionCache[id]};
   continue;
  }
  result[id]={
   x:+(tile.offsetLeft/tiles.clientWidth*100).toFixed(3),
   y:+(tile.offsetTop/tiles.clientHeight*100).toFixed(3),
   w:+(tile.offsetWidth/tiles.clientWidth*100).toFixed(3),
   h:tile.offsetHeight
  };
 }
 tilePositionCache=JSON.parse(JSON.stringify(result));
 return result;
}
function applyTilePositions(saved){
 const previous=JSON.parse(JSON.stringify(saved||{}));
 tilePositionCache={};
 const canvasWidth=Math.max(1,tiles.clientWidth),canvasHeight=Math.max(200,tiles.clientHeight);
 tileEls.forEach((tile,index)=>{
  const id=tile.dataset.tile,p=previous[id]||{};
  const fallback=isMobileBoard()?{x:2,y:2+index*32}:defaultPositions[id]||{x:0,y:0};
  const defaultWidth=isMobileBoard()?96:id==="ending"?48:47;
  const width=clamp(Number(p.w)>0?Number(p.w):defaultWidth,Math.min(240,canvasWidth)/canvasWidth*100,100);
  const height=clamp(Number(p.h)>0?Number(p.h):id==="ending"?260:350,200,canvasHeight);
  const x=clamp(Number.isFinite(Number(p.x))?Number(p.x):fallback.x,0,100-width);
  const y=clamp(Number.isFinite(Number(p.y))?Number(p.y):fallback.y,0,Math.max(0,100-height/canvasHeight*100));
  tile.style.width=width+"%";
  tile.style.height=height+"px";
  tile.style.left=x+"%";
  tile.style.top=y+"%";
  tilePositionCache[id]={x,y,w:width,h:height};
 });
}
function persistPositions(){try{localStorage.setItem(positionsKey,JSON.stringify(getTilePositions()));}catch{}}
let initialPositions={};try{initialPositions=JSON.parse(localStorage.getItem(positionsKey)||"{}");}catch{}
applyTilePositions(initialPositions);
let gesture=null;
function changeTile(tile,kind,rect,dx,dy){
 if(kind==="move"){
  tile.style.left=clamp(rect.left+dx,0,Math.max(0,tiles.clientWidth-tile.offsetWidth))/tiles.clientWidth*100+"%";
  tile.style.top=clamp(rect.top+dy,0,Math.max(0,tiles.clientHeight-tile.offsetHeight))/tiles.clientHeight*100+"%";
 }else{
  const maxWidth=Math.max(1,tiles.clientWidth-rect.left);
  tile.style.width=clamp(rect.width+dx,Math.min(240,maxWidth),maxWidth)/tiles.clientWidth*100+"%";
  tile.style.height=clamp(rect.height+dy,200,Math.max(200,tiles.clientHeight-rect.top))+"px";
 }
}
function tileRectangle(tile){
 return {left:tile.offsetLeft,top:tile.offsetTop,width:tile.offsetWidth,height:tile.offsetHeight};
}
tileEls.forEach(tile=>{
 for(const [selector,kind] of [[".move-handle","move"],[".resize-handle","resize"]]){
  const handle=tile.querySelector(selector);
  if(!handle)continue;
  handle.title=kind==="move"?"Dra eller använd piltangenterna för att flytta rutan":"Dra eller använd piltangenterna för att ändra bredd och höjd";
  handle.addEventListener("pointerdown",e=>{
   if(gesture||(e.pointerType==="mouse"&&e.button!==0))return;
   e.preventDefault();
   gesture={tile,kind,id:e.pointerId,x:e.clientX,y:e.clientY,...tileRectangle(tile)};
   tile.classList.add("moving");
   handle.setPointerCapture(e.pointerId);
  });
  handle.addEventListener("pointermove",e=>{
   if(!gesture||gesture.tile!==tile||gesture.id!==e.pointerId||gesture.kind!==kind)return;
   changeTile(tile,kind,gesture,e.clientX-gesture.x,e.clientY-gesture.y);
  });
  const finish=e=>{
   if(!gesture||gesture.tile!==tile||gesture.id!==e.pointerId)return;
   tile.classList.remove("moving");gesture=null;persistPositions();
  };
  handle.addEventListener("pointerup",finish);
  handle.addEventListener("pointercancel",finish);
  handle.addEventListener("lostpointercapture",finish);
  handle.addEventListener("keydown",e=>{
   const step=e.shiftKey?30:10;
   const directions={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]};
   if(!directions[e.key])return;
   e.preventDefault();
   changeTile(tile,kind,tileRectangle(tile),...directions[e.key]);
   persistPositions();
  });
 }
});
window.addEventListener("resize",()=>applyTilePositions(Object.keys(tilePositionCache).length?tilePositionCache:getTilePositions()));
function setEditMode(enabled){
 document.body.classList.toggle("editing",enabled);
 $("editMode").textContent=enabled?"Klar – visa tavlan":"Redigera tavlan";
 $("editMode").setAttribute("aria-pressed",String(enabled));
 for(const id of ["goals","instructions","ending"])$(id).contentEditable="true";
}
$("editMode").addEventListener("click",()=>setEditMode(!document.body.classList.contains("editing")));
setEditMode(false);

// Keep floating tools in the viewport and preserve their layout on this device.
function setupFloatingTool(panel,drag,resize,storageKey,minWidth,maxWidth,previousKey){
 let geometry={},gesture=null;
 try{geometry=JSON.parse(localStorage.getItem(storageKey)||(previousKey&&localStorage.getItem(previousKey))||"null")||{};}catch{}
 function position(x,y){
  const rightEdge=innerWidth>700&&!dock.classList.contains("collapsed")?dock.getBoundingClientRect().left-12:innerWidth;
  panel.style.left=clamp(x,0,Math.max(0,rightEdge-panel.offsetWidth))+"px";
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
 function setWidth(width){
  geometry.w=clamp(width,minWidth,maxWidth);
  fit();
  save();
 }
 return {panel,fit,setWidth};
}
const floatingTools={
 timer:setupFloatingTool($("floatingTimer"),$("timerDrag"),$("timerResize"),"musikportalen-floating-timer-geometry",150,360),
 quiet:setupFloatingTool($("floatingQuiet"),$("quietDrag"),$("quietResize"),"musikportalen-floating-quiet-geometry",95,310),
 clock:setupFloatingTool($("floatingClock"),$("clockDrag"),$("clockResize"),"musikportalen-floating-clock-geometry",130,310,"musikportalen-floating-clock-position"),
 metronome:setupFloatingTool($("floatingMetronome"),$("metroDrag"),$("metroResize"),"musikportalen-floating-metronome-geometry",150,360),
 wheel:setupFloatingTool($("floatingWheel"),$("wheelDrag"),$("wheelResize"),"musikportalen-floating-wheel-geometry",200,1000)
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
function getVisibleTiles(){
 return baseTileIds.filter(id=>!document.querySelector('#tiles [data-tile="'+id+'"]').hidden);
}
function setVisibleTiles(ids){
 const selected=Array.isArray(ids)?ids:baseTileIds;
 for(const tile of tileEls)tile.hidden=!selected.includes(tile.dataset.tile);
 document.querySelectorAll(".tile-toggle").forEach(button=>{
  button.setAttribute("aria-pressed",String(selected.includes(button.dataset.base)));
 });
 applyTilePositions(tilePositionCache);
 resizeTextAreas();
 updateHideToolsButton();
}
function updateHideToolsButton(){
 $("hideExtras").hidden=getVisibleTiles().length===0&&getVisibleExtras().length===0;
}
document.querySelectorAll(".tile-toggle").forEach(button=>button.addEventListener("click",()=>{
 getTilePositions();
 const id=button.dataset.base,visible=getVisibleTiles();
 const showing=!visible.includes(id);
 setVisibleTiles(showing?[...visible,id]:visible.filter(value=>value!==id));
 if(showing&&isMobileBoard())document.querySelector('#tiles [data-tile="'+id+'"]').scrollIntoView({block:"nearest"});
 persistPositions();
 persist();
}));
for(const id of ["noise","groups","draw","image","video"]){floatingTools[id]=setupFloatingTool($("new-"+id),$("drag-"+id),$("resize-"+id),"musikportalen-new-tool-"+id,180,850);}
let noiseStream,noiseContext,noiseFrame,noiseGeneration=0;
const extraIds=Object.keys(floatingTools);
const extrasKey="musikportalen-visible-extras";
function getVisibleExtras(){return extraIds.filter(id=>!floatingTools[id].panel.hidden);}
function setVisibleExtras(ids){
 const selected=Array.isArray(ids)?ids:[];
 for(const id of extraIds){
  const tool=floatingTools[id];
  tool.panel.hidden=!selected.includes(id);
  if(id==="noise"&&tool.panel.hidden)stopBoardNoise();
  if(id==="video"&&tool.panel.hidden)$("boardVideo").pause();
  tool.fit();
 }
 try{localStorage.setItem(extrasKey,JSON.stringify(getVisibleExtras()));}catch{}
 document.querySelectorAll(".extra-toggle").forEach(button=>button.setAttribute("aria-pressed",String(selected.includes(button.dataset.extra))));
 updateHideToolsButton();
}
document.querySelectorAll(".extra-toggle").forEach(button=>button.addEventListener("click",()=>{const id=button.dataset.extra;const visible=getVisibleExtras();setVisibleExtras(visible.includes(id)?visible.filter(x=>x!==id):[...visible,id]);}));
$("hideExtras").addEventListener("click",()=>{
 getTilePositions();
 setVisibleTiles([]);
 setVisibleExtras([]);
 persistPositions();
 persist();
});

const wheelCanvas=$("wheelCanvas"),wheelOptions=$("wheelOptions");
const spinWheel=$("spinWheel"),wheelMessage=$("wheelMessage");
const wheelWinnerDialog=$("wheelWinnerDialog"),wheelWinnerName=$("wheelWinnerName");
const wheelContext=wheelCanvas.getContext("2d");
$("wheelLarger").addEventListener("click",()=>floatingTools.wheel.setWidth(floatingTools.wheel.panel.offsetWidth+120));
$("wheelSmaller").addEventListener("click",()=>floatingTools.wheel.setWidth(floatingTools.wheel.panel.offsetWidth-120));
const wheelColors=["#244869","#d5e6f4","#37665c","#f2da9c"];
let wheelItems=[],wheelRotation=0,wheelWinnerIndex=-1;
function drawWheel(){
 if(!wheelContext)return;
 const center=wheelCanvas.width/2,radius=center-4;
 const count=Math.max(1,wheelItems.length);
 const slice=2*Math.PI/count;
 wheelContext.clearRect(0,0,wheelCanvas.width,wheelCanvas.height);
 for(let index=0;index<count;index++){
  const start=-Math.PI/2+index*slice;
  const middle=start+slice/2;
  const colorIndex=index%wheelColors.length;
  wheelContext.beginPath();
  wheelContext.moveTo(center,center);
  wheelContext.arc(center,center,radius,start,start+slice);
  wheelContext.closePath();
  wheelContext.fillStyle=wheelItems.length?wheelColors[colorIndex]:"#e2e8f0";
  wheelContext.fill();
  wheelContext.strokeStyle="#f8fafc";
  wheelContext.lineWidth=3;
  wheelContext.stroke();
  if(!wheelItems[index])continue;
  const flip=Math.cos(middle)<0;
  wheelContext.save();
  wheelContext.translate(center,center);
  wheelContext.rotate(middle);
  wheelContext.translate(radius*.62,0);
  if(flip)wheelContext.rotate(Math.PI);
  wheelContext.fillStyle=colorIndex%2?"#172554":"#fff";
  wheelContext.font="700 "+Math.min(35,Math.max(14,330/count))+"px system-ui";
  wheelContext.textAlign="center";
  wheelContext.textBaseline="middle";
  const label=wheelItems[index];
  wheelContext.fillText(label.length>18?label.slice(0,17)+"…":label,0,0,radius*.65);
  wheelContext.restore();
 }
 wheelContext.beginPath();
 wheelContext.arc(center,center,16,0,2*Math.PI);
 wheelContext.fillStyle="#172554";
 wheelContext.fill();
}
function updateWheel(){
 const options=wheelOptions.value.split(/\r?\n/).map(line=>line.trim()).filter(Boolean);
 wheelItems=options.length<=40?options:[];
 spinWheel.disabled=wheelItems.length<2;
 wheelMessage.textContent=options.length>40?"Ange högst 40 alternativ.":"";
 wheelRotation=0;
 wheelCanvas.style.transition="none";
 wheelCanvas.style.transform="rotate(0deg)";
 drawWheel();
}
async function getWheelAudio(){
 try{
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)return null;
  audio ||= new Audio();
  await audio.resume();
  return audio.state==="running"?audio:null;
 }catch{return null;}
}
function playWheelTone(context,time,frequency,length,volume){
 const tone=context.createOscillator(),gain=context.createGain();
 tone.frequency.setValueAtTime(frequency,time);
 gain.gain.setValueAtTime(.0001,time);
 gain.gain.exponentialRampToValueAtTime(volume,time+.004);
 gain.gain.exponentialRampToValueAtTime(.0001,time+length);
 tone.connect(gain);gain.connect(context.destination);
 tone.start(time);tone.stop(time+length);
}
function playWheelFinish(context){
 const start=context.currentTime;
 [523.25,659.25,783.99].forEach((note,index)=>{
  playWheelTone(context,start+index*.085,note,.19,.075);
 });
}
wheelOptions.addEventListener("input",updateWheel);
wheelWinnerDialog.addEventListener("close",()=>{
 if(wheelWinnerDialog.returnValue==="remove"&&wheelWinnerIndex>=0){
  wheelOptions.value=wheelItems.filter((_,index)=>index!==wheelWinnerIndex).join("\n");
  updateWheel();
  floatingTools.wheel.fit();
 }
 wheelWinnerIndex=-1;
 (spinWheel.disabled?wheelOptions:spinWheel).focus({preventScroll:true});
});
spinWheel.addEventListener("click",()=>{
 if(spinWheel.disabled)return;
 const selected=Math.floor(Math.random()*wheelItems.length);
 const angle=360-(selected+.5)*360/wheelItems.length;
 const remainingAngle=(angle-wheelRotation%360+360)%360;
 wheelRotation+=4*360+remainingAngle;
 const duration=matchMedia("(prefers-reduced-motion: reduce)").matches?0:2300;
 spinWheel.disabled=true;
 wheelOptions.readOnly=true;

 const started=performance.now();
 let wheelAudio=null,finished=false;
 getWheelAudio().then(context=>{
  if(!context)return;
  wheelAudio=context;
  if(finished){playWheelFinish(context);return;}
  const elapsed=performance.now()-started;
  const now=context.currentTime;
  for(let offset=45;offset<duration-90;offset+=55+225*(offset/duration)**2){
   if(offset<elapsed)continue;
   playWheelTone(context,now+(offset-elapsed)/1000,880,.033,.055);
  }
 });
 wheelCanvas.style.transition="transform "+duration+"ms cubic-bezier(.15,.65,.15,1)";
 wheelCanvas.style.transform="rotate("+wheelRotation+"deg)";
 const showResult=()=>{
  wheelWinnerIndex=selected;
  wheelWinnerName.textContent=wheelItems[selected];
  wheelWinnerDialog.returnValue="";
  wheelWinnerDialog.showModal();
  finished=true;
  if(wheelAudio)playWheelFinish(wheelAudio);
  spinWheel.disabled=false;
  wheelOptions.readOnly=false;
  floatingTools.wheel.fit();
 };
 if(duration)setTimeout(showResult,duration);
 else showResult();
});
updateWheel();

// Tavlan börjar tom. Rutor och verktyg väljs från menyn till höger.
setVisibleExtras([]);
document.querySelectorAll(".format-bar button").forEach(b=>{b.addEventListener("mousedown",e=>e.preventDefault());b.addEventListener("click",()=>{const el=b.closest(".tile").querySelector(".rich-editor");el.focus();document.execCommand(b.dataset.format,false,null);persist();resizeTextAreas();});});
document.querySelectorAll(".font-size").forEach(s=>s.addEventListener("change",()=>{const el=s.closest(".tile").querySelector(".rich-editor");const selection=window.getSelection();if(!selection.rangeCount||selection.isCollapsed||!el.contains(selection.anchorNode)){s.value="";return;}const range=selection.getRangeAt(0);const span=document.createElement("span");span.style.fontSize=s.value+"px";span.append(range.extractContents());range.insertNode(span);selection.removeAllRanges();el.focus();persist();resizeTextAreas();s.value="";}));
function resizeTextAreas(){
 for(const id of ["goals","instructions","ending"]){
  const el=$(id);
  el.style.height="auto";
  // Fixed panel sizes keep long text inside the scrollable editor.
 }
}
for(const id of ["goals","instructions","ending"])$(id).addEventListener("input",resizeTextAreas);
setVisibleTiles([]);

// Recalculate editable content heights when switching between desktop and mobile.
window.addEventListener("resize",resizeTextAreas);

$("leftToggle").addEventListener("click",()=>{const el=$("leftTools");el.hidden=!el.hidden;$("leftToggle").setAttribute("aria-expanded",String(!el.hidden));$("leftToggle").textContent=el.hidden?"Verktyg ›":"‹ Dölj meny";});

function stopBoardNoise(){noiseGeneration++;cancelAnimationFrame(noiseFrame);noiseStream?.getTracks().forEach(t=>t.stop());noiseStream=null;noiseContext?.close().catch(()=>{});noiseContext=null;$("noiseMeter").value=0;$("noiseStatus").textContent="Mikrofon avstängd.";}
$("noiseStart").onclick=async()=>{stopBoardNoise();const generation=noiseGeneration;try{const stream=await navigator.mediaDevices.getUserMedia({audio:true});if(generation!==noiseGeneration||$("new-noise").hidden){stream.getTracks().forEach(t=>t.stop());return;}noiseStream=stream;noiseContext=new (window.AudioContext||window.webkitAudioContext)();const analyser=noiseContext.createAnalyser();noiseContext.createMediaStreamSource(stream).connect(analyser);const samples=new Float32Array(analyser.fftSize);function tick(){analyser.getFloatTimeDomainData(samples);let sum=0;for(const x of samples)sum+=x*x;$("noiseMeter").value=Math.min(100,Math.sqrt(sum/samples.length)*350);noiseFrame=requestAnimationFrame(tick);}tick();$("noiseStatus").textContent="Relativ ljudnivå – inget ljud spelas in eller skickas.";}catch(e){if(generation===noiseGeneration){stopBoardNoise();$("noiseStatus").textContent="Mikrofonen kunde inte startas.";}}};
$("noiseStop").onclick=stopBoardNoise;
window.addEventListener("pagehide",stopBoardNoise);
$("groupRun").onclick=()=>{const names=$("groupNames").value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);const count=Math.min(names.length,Math.max(1,Math.min(30,Math.floor(Number($("groupCount").value)||1))));for(let i=names.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[names[i],names[j]]=[names[j],names[i]];}const groups=Array.from({length:count},()=>[]);names.forEach((name,i)=>groups[i%count].push(name));$("groupResult").replaceChildren(...groups.map((g,i)=>{const p=document.createElement("p");p.textContent="Grupp "+(i+1)+": "+g.join(", ");return p;}));};
const drawCanvas=$("boardDraw"),drawCtx=drawCanvas.getContext("2d");let drawPointer=null;function drawPoint(e){const r=drawCanvas.getBoundingClientRect();return [(e.clientX-r.left)*drawCanvas.width/r.width,(e.clientY-r.top)*drawCanvas.height/r.height];}
drawCanvas.addEventListener("pointerdown",e=>{if(drawPointer!==null)return;drawPointer=e.pointerId;drawCanvas.setPointerCapture(e.pointerId);drawCtx.beginPath();drawCtx.moveTo(...drawPoint(e));drawCtx.strokeStyle=$("drawColor").value;drawCtx.lineWidth=4;drawCtx.lineCap="round";});
drawCanvas.addEventListener("pointermove",e=>{if(e.pointerId!==drawPointer)return;drawCtx.lineTo(...drawPoint(e));drawCtx.stroke();});for(const event of ["pointerup","pointercancel","lostpointercapture"])drawCanvas.addEventListener(event,e=>{if(e.pointerId===drawPointer)drawPointer=null;});$("drawClear").onclick=()=>drawCtx.clearRect(0,0,drawCanvas.width,drawCanvas.height);
for(const [input,target] of [["boardImageInput","boardImage"],["boardVideoInput","boardVideo"]]){let url;$ (input).addEventListener("change",()=>{const file=$(input).files[0];if(!file)return;if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(file);$(target).src=url;$(target).hidden=false;});}

function snapshotNewTools(){
 const geometry={};for(const id of ["noise","groups","draw","image","video"]){const p=floatingTools[id].panel;geometry[id]={x:p.offsetLeft,y:p.offsetTop,w:p.offsetWidth};}
 return {geometry,groupCount:Number($("groupCount").value)||4,drawColor:$("drawColor").value,drawing:drawCanvas.toDataURL("image/png"),wheelOptions:wheelOptions.value};
}
const mediaFiles={};let mediaEpoch=0;
for(const [id,input] of [["image","boardImageInput"],["video","boardVideoInput"]])$(input).addEventListener("change",()=>{mediaFiles[id]=$(input).files[0]||null;});
function readBoardMedia(file){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(new Error("Kunde inte läsa mediefilen."));reader.readAsDataURL(file);});}
async function snapshotBoardWithMedia(){
 const snapshot=boardSnapshot(),media={};let total=0;
 for(const id of ["image","video"]){const file=mediaFiles[id];if(!file)continue;total+=file.size;if(total>2*1024*1024)throw new Error("Bilder och videor får tillsammans vara högst 2 MB för att sparas med tavlan. Välj mindre filer.");media[id]=await readBoardMedia(file);}
 snapshot.newTools.media=media;return snapshot;
}
function restoreNewTools(data){
 const epoch=++mediaEpoch;stopBoardNoise();$("groupNames").value="";$("groupResult").replaceChildren();$("groupCount").value=Math.max(1,Math.min(30,Number(data?.groupCount)||4));$("drawColor").value=/^#[0-9a-f]{6}$/i.test(data?.drawColor||"")?data.drawColor:"#172554";drawCtx.clearRect(0,0,drawCanvas.width,drawCanvas.height);
 if(typeof data?.drawing==="string"&&data.drawing.startsWith("data:image/png;base64,")){const img=new Image();img.onload=()=>{if(epoch===mediaEpoch)drawCtx.drawImage(img,0,0,drawCanvas.width,drawCanvas.height);};img.src=data.drawing;}
 wheelOptions.value=typeof data?.wheelOptions==="string"?data.wheelOptions.slice(0,3000):"Rytm\nSång\nLyssna\nSpela";updateWheel();
 for(const [id,target,input] of [["image","boardImage","boardImageInput"],["video","boardVideo","boardVideoInput"]]){
 const el=$(target);if(id==="video")el.pause();el.removeAttribute("src");if(id==="video")el.load();else el.hidden=true;$(input).value="";mediaFiles[id]=null;
 const value=data?.media?.[id];if(typeof value==="string"&&value.startsWith("data:"+id+"/")&&value.includes(";base64,")){try{const [header,body]=value.split(",");const mime=header.slice(5,-7);const bytes=Uint8Array.from(atob(body),c=>c.charCodeAt(0));mediaFiles[id]=new Blob([bytes],{type:mime});el.src=value;el.hidden=false;}catch{}}
 }
 for(const id of ["noise","groups","draw","image","video"]){const p=floatingTools[id].panel,g=data?.geometry?.[id];if(!g||!g.w)continue;floatingTools[id].setWidth(g.w);p.style.left=clamp(Number(g.x)||0,0,Math.max(0,innerWidth-p.offsetWidth))+"px";p.style.top=clamp(Number(g.y)||0,0,Math.max(0,innerHeight-p.offsetHeight))+"px";}
}

const schedulePanel=document.createElement("section");schedulePanel.style.cssText="display:grid;gap:7px;padding:8px;background:#fff;border-radius:10px;color:#172554";
schedulePanel.innerHTML='<strong>Lektionsstruktur</strong><label>Klass <input id="scheduleGrade" placeholder="8A" maxlength="30"></label><label>Veckodag <select id="scheduleDay"><option value="">Välj dag</option><option>Måndag</option><option>Tisdag</option><option>Onsdag</option><option>Torsdag</option><option>Fredag</option></select></label><label>Start <input id="scheduleStart" type="time"></label><label>Slut <input id="scheduleEnd" type="time"></label><button id="scheduleApply" type="button">Koppla till tavlan</button><button id="scheduleNow" type="button">Öppna aktuell lektion</button><label><input id="scheduleAuto" type="checkbox"> Öppna automatiskt vid sidstart</label><strong>Återanvänd tavla</strong><select id="scheduleTemplate"><option value="">Välj sparad tavla</option></select><button id="scheduleCopy" type="button">Använd som mall</button><p id="scheduleStatus" role="status"></p>';
$("leftTools").append(schedulePanel);
function refreshBoardScheduleList(){
 const select=$("scheduleTemplate");if(!select)return;select.replaceChildren(new Option("Välj sparad tavla",""));for(const item of savedBoardItems)select.add(new Option(item.title,item.id));
 if($("scheduleAuto").checked&&!scheduleAutoChecked){scheduleAutoChecked=true;openCurrentLesson(false);}
}
let scheduleAutoChecked=false;
try{$("scheduleAuto").checked=localStorage.getItem("board-schedule-auto")==="true";}catch{}
$("scheduleAuto").onchange=()=>{try{localStorage.setItem("board-schedule-auto",String($("scheduleAuto").checked));}catch{}};
function syncScheduleFields(){ $("scheduleGrade").value=boardSchedule.grade||"";$("scheduleDay").value=boardSchedule.day||"";$("scheduleStart").value=boardSchedule.start||"";$("scheduleEnd").value=boardSchedule.end||"";}
$("scheduleApply").onclick=()=>{const grade=$("scheduleGrade").value.trim(),day=$("scheduleDay").value,start=$("scheduleStart").value,end=$("scheduleEnd").value;if(!grade||!day||!start||!end||start>=end){$("scheduleStatus").textContent="Ange klass, dag och giltig start- och sluttid.";return;}boardSchedule={grade,day,start,end,lessonTime:start+"–"+end};$("scheduleStatus").textContent="Kopplad. Spara tavlan för att behålla schemat.";};
function openScheduledItem(item,copy){if(copy){const title=askBoardTitle(item.title+" – kopia");if(title===null)return;boardTitle=title;openedBoardId=null;}else{boardTitle=item.title;openedBoardId=item.id;}restoreBoard(item.content||{});if(copy){boardSchedule={};syncScheduleFields();}$("updateBoard").hidden=copy;boardStatus(copy?"Mall öppnad som ny tavla. Spara för att behålla kopian.":"Schemalagd tavla öppnad.");}
function openCurrentLesson(manual){const now=new Date(),day=["Söndag","Måndag","Tisdag","Onsdag","Torsdag","Fredag","Lördag"][now.getDay()],time=String(now.getHours()).padStart(2,"0")+":"+String(now.getMinutes()).padStart(2,"0");const matches=savedBoardItems.filter(item=>{const c=item.content||{};return c.day===day&&c.start&&c.end&&c.start<=time&&time<c.end;});if(matches.length===1){if(manual&&!confirm("Öppna aktuell lektion? Osparade ändringar kan försvinna."))return;openScheduledItem(matches[0],false);}else if(manual)$("scheduleStatus").textContent=matches.length?"Flera lektioner matchar. Välj tavla manuellt.":"Ingen sparad lektion matchar aktuell tid.";}
$("scheduleNow").onclick=()=>openCurrentLesson(true);
$("scheduleCopy").onclick=()=>{const item=savedBoardItems.find(x=>x.id===$("scheduleTemplate").value);if(item)openScheduledItem(item,true);};
