"use strict";

(() => {
 const byId = id => document.getElementById(id);
 const setup = byId("cloudSetup");
 const host = byId("cloudHost");
 const student = byId("cloudStudent");
 const status = byId("cloudStatus");
 const answer = byId("cloudAnswer");
 const create = byId("cloudCreate");
 const params = new URLSearchParams(location.search);
 const studentRoom = params.get("svara");
 const validId = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
 const wordPattern = /^\p{L}[\p{L}0-9-]*$/u;
 const colours = ["#17385c", "#255878", "#246253", "#72385d", "#8c431e"];
 let client;
 let roomId;
 let state;
 let previousWords;
 let joinUrl;
 let pendingRequest = Promise.resolve();
 let pollTimer;

 async function call(action, data = {}) {
  const {data: result, error} = await client.rpc("word_cloud_action", {
   p_action: action,
   p_data: data
  });
  if (error?.code === "PGRST202" || error?.code === "42883") {
   throw new Error("Ordmolnet behöver aktiveras i Supabase innan det kan användas.");
  }
  if (error?.code === "P0001") throw new Error(error.message);
  if (error) throw new Error("Kunde inte nå ordmolnet. Försök igen.");
  return result;
 }

 function renderRoom(next) {
  state = next;
  byId("hostQuestion").textContent = next.question;
  byId("cloudShow").textContent = next.showing ? "Dölj resultat" : "Visa resultat";
  byId("cloudCollect").textContent = next.accepting ? "Stäng insamlingen" : "Öppna insamlingen";
  byId("cloudWords").hidden = !next.showing || !next.words.length;
  byId("cloudWaiting").hidden = next.showing && next.words.length > 0;
  byId("cloudWaiting").textContent = next.showing ? "Inga svar att visa ännu." : "Resultatet är dolt.";
  byId("cloudJoin").hidden = !next.accepting;
  const signature = JSON.stringify(next.words);
  if (signature === previousWords) return;
  previousWords = signature;
  const words = byId("cloudWords");
  const review = byId("cloudReview");
  const focusedWord = review.contains(document.activeElement) ? document.activeElement.dataset.word : "";
  words.replaceChildren();
  review.replaceChildren();
  const max = next.words[0]?.count || 1;
  for (const [index, item] of next.words.entries()) {
   const word = document.createElement("span");
   word.className = "cloud-word";
   word.textContent = item.word;
   word.style.fontSize = (max === 1 ? 1.65 : 1.1 + 3 * Math.sqrt(item.count / max)) + "rem";
   word.style.color = colours[index % colours.length];
   word.title = item.count + " svar";
   words.append(word);

   const row = document.createElement("li");
   const label = document.createElement("span");
   label.textContent = item.word + " (" + item.count + ")";
   const remove = document.createElement("button");
   remove.type = "button";
   remove.className = "secondary";
   remove.textContent = "Dölj ord";
   remove.dataset.word = item.word;
   remove.setAttribute("aria-label", "Dölj ordet " + item.word);
   remove.addEventListener("click", () => void hostRequest("remove", {word: item.word}));
   row.append(label, remove);
   review.append(row);
   if (focusedWord === item.word) remove.focus();
  }
  if (focusedWord && !review.contains(document.activeElement)) byId("cloudModeration").querySelector("summary").focus();
 }

 function schedulePoll() {
  clearTimeout(pollTimer);
  if (roomId && !host.hidden) pollTimer = setTimeout(() => void hostRequest("host"), 2000);
 }

 function hostRequest(action, data = {}) {
  clearTimeout(pollTimer);
  const targetRoom = roomId;
  pendingRequest = pendingRequest.then(() => {
   if (targetRoom && targetRoom === roomId) return updateRoom(action, data);
  });
  return pendingRequest;
 }

 async function updateRoom(action, data) {
  try {
   const result = await call(action, {...data, id: roomId});
   if (action !== "host") status.textContent = "";
   if (action === "delete") {
    closeRoom();
    status.textContent = "Ordmolnet och svaren har raderats.";
   } else {
    renderRoom(result);
   }
  } catch (error) {
   if (error.message.includes("avslutats eller gått ut")) closeRoom();
   status.textContent = error.message;
  } finally {
   schedulePoll();
  }
 }

 function showRoom(id, data) {
  roomId = id;
  previousWords = null;
  const address = new URL(location.pathname, location.origin);
  address.searchParams.set("rum", roomId);
  history.replaceState(null, "", address);
  address.search = "";
  address.searchParams.set("svara", roomId);
  joinUrl = address.href;
  byId("cloudLink").href = joinUrl;
  const qr = byId("cloudQr");
  qr.replaceChildren();
  try {
   if (window.QRCode) new window.QRCode(qr, {text: joinUrl, width: 144, height: 144});
  } catch {
   qr.replaceChildren();
  }
  qr.hidden = !qr.childElementCount;
  setup.hidden = true;
  host.hidden = false;
  renderRoom(data);
  schedulePoll();
 }

 function closeRoom() {
  if (document.fullscreenElement === host) void document.exitFullscreen().catch(() => {});
  history.replaceState(null, "", location.pathname);
  roomId = null;
  state = null;
  host.hidden = true;
  byId("cloudModeration").open = false;
  setup.hidden = false;
 }

 function remember(key, value) {
  try {
   if (value !== undefined) sessionStorage.setItem(key, value);
   return sessionStorage.getItem(key);
  } catch {
   return null;
  }
 }

 async function initStudent() {
  if (!validId.test(studentRoom)) throw new Error("Svarslänken är ogiltig.");
  const data = await call("join", {id: studentRoom});
  const sessionKey = "word-cloud:" + studentRoom;
  let participant = remember(sessionKey);
  if (!participant) {
   participant = crypto.randomUUID();
   remember(sessionKey, participant);
  }
  const sent = sessionKey + ":sent";
  byId("studentQuestion").textContent = data.question;
  student.hidden = false;
  answer.hidden = remember(sent) === "yes" || !data.accepting;
  if (remember(sent) === "yes") status.textContent = "Tack! Ditt svar är registrerat.";
  else if (!data.accepting) status.textContent = "Läraren har stängt insamlingen.";
  answer.addEventListener("submit", async event => {
   event.preventDefault();
   const word = byId("studentWord").value.trim().normalize("NFC");
   if (!wordPattern.test(word)) {
    status.textContent = "Skriv ett ord utan mellanslag.";
    return;
   }
   const button = answer.querySelector("button");
   if (button.disabled) return;
   button.disabled = true;
   try {
    await call("answer", {id: studentRoom, participant, word});
    remember(sent, "yes");
    answer.hidden = true;
    answer.reset();
    status.textContent = "Tack! Ditt svar är registrerat.";
   } catch (error) {
    status.textContent = error.message;
   } finally {
    button.disabled = false;
   }
  });
 }

 async function initTeacher() {
  const {data: {user}} = await client.auth.getUser();
  if (!user) {
   const link = document.createElement("a");
   link.href = "login.html";
   link.textContent = "Logga in för att skapa ett ordmoln.";
   status.replaceChildren(link);
   return;
  }
  const {data: profile} = await client.from("portal_users").select("role").eq("id", user.id).single();
  if (!["teacher", "admin"].includes(profile?.role)) throw new Error("Du behöver godkänd lärarbehörighet.");
  byId("cloudTools").hidden = false;
  setup.hidden = false;
  create.addEventListener("submit", async event => {
   event.preventDefault();
   const question = byId("cloudQuestion").value.trim();
   if (!question) {
    status.textContent = "Skriv en fråga till klassen.";
    return;
   }
   const button = create.querySelector("button");
   if (button.disabled) return;
   button.disabled = true;
   try {
    const {id} = await call("create", {question});
    showRoom(id, {question, accepting: true, showing: false, words: []});
    create.reset();
    status.textContent = "";
   } catch (error) {
    status.textContent = error.message;
   } finally {
    button.disabled = false;
   }
  });
  byId("cloudShow").addEventListener("click", () => void hostRequest("show", {enabled: !state.showing}));
  byId("cloudCollect").addEventListener("click", () => void hostRequest("collect", {enabled: !state.accepting}));
  byId("cloudEnd").addEventListener("click", () => {
   if (window.confirm("Avsluta ordmolnet och radera alla svar?")) void hostRequest("delete");
  });
  byId("copyCloudLink").addEventListener("click", async () => {
   try {
    await navigator.clipboard.writeText(joinUrl);
    status.textContent = "Svarslänken är kopierad.";
   } catch {
    status.textContent = "Öppna svarslänken och kopiera adressen från webbläsaren.";
   }
  });
  const fullscreen = byId("cloudFullscreen");
  fullscreen.hidden = !document.fullscreenEnabled;
  fullscreen.addEventListener("click", async () => {
   try {
    if (document.fullscreenElement === host) await document.exitFullscreen();
    else await host.requestFullscreen();
   } catch {
    status.textContent = "Helskärm kunde inte öppnas.";
   }
  });
  document.addEventListener("fullscreenchange", () => {
   fullscreen.textContent = document.fullscreenElement === host ? "Lämna helskärm" : "Visa i helskärm";
  });

  const previousRoom = params.get("rum");
  if (previousRoom && validId.test(previousRoom)) {
   const data = await call("host", {id: previousRoom});
   showRoom(previousRoom, data);
  }
 }

 async function init() {
  client = await window.getMusikportalenSupabase();
  if (studentRoom !== null) await initStudent();
  else await initTeacher();
 }

 init().catch(error => {
  status.textContent = error.message || "Ordmolnet kunde inte laddas.";
 });
})();
