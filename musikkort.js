(function () {
  "use strict";
  const el = id => document.getElementById(id);
  const video = el("camera");
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d", { willReadFrequently: true });
  let stream = null;
  let frame = null;
  let epoch = 0;
  let lastScan = 0;
  let authorized = false;
  let storageKey = null;
  let savedTracks = Object.create(null);
  let currentCard = null;

  function status(message) { el("scanStatus").textContent = message; }
  function stopCamera() {
    epoch++;
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    if (stream) stream.getTracks().forEach(track => track.stop());
    stream = null;
    video.pause();
    video.srcObject = null;
    video.hidden = true;
    el("scanGuide").hidden = true;
    el("cameraPlaceholder").hidden = false;
    el("stopCamera").hidden = true;
    el("startCamera").disabled = false;
    el("chooseImage").disabled = false;
  }
  function clearResult() {
    el("scanResult").hidden = true;
    currentCard = null;
    el("openSong").removeAttribute("href");
    el("openSongWeb").removeAttribute("href");
    el("openSong").hidden = true;
    el("openSongWeb").hidden = true;
    el("playbackNote").hidden = true;
    el("cardLinkForm").hidden = true;
    el("editCardLink").hidden = true;
    el("spotifyLink").value = "";
    el("spotifyLink").setCustomValidity("");
  }
  function showPlayback(target) {
    el("resultTitle").textContent = "Kortet är läst";
    el("resultDescription").textContent = "Öppna låten direkt i Spotify.";
    el("openSong").href = target.appUrl;
    el("openSongWeb").href = target.url;
    el("openSong").hidden = false;
    el("openSongWeb").hidden = false;
    el("playbackNote").hidden = false;
    el("cardLinkForm").hidden = true;
    el("editCardLink").hidden = currentCard === null;
    el("scanResult").hidden = false;
    status("QR-koden är läst. Tryck på Öppna Spotify-appen eller välj Spotify-länken.");
    el("openSong").focus();
  }
  function showLinkForm() {
    if (currentCard === null) return;
    el("resultTitle").textContent = "Koppla kortet till Spotify";
    el("resultDescription").textContent = "Kort " + currentCard + ": välj rätt Spotify-länk. Kortets gamla webbadress används inte.";
    for (const id of ["openSong", "openSongWeb", "playbackNote", "editCardLink"]) {
      el(id).hidden = true;
    }
    el("openSong").removeAttribute("href");
    el("openSongWeb").removeAttribute("href");
    el("cardLinkForm").hidden = false;
    el("scanResult").hidden = false;
    status("Kortet är läst men behöver kopplas till rätt låt en gång.");
    el("spotifyLink").focus();
  }
  function acceptCode(value) {
    const target = window.musicCardTarget(value, savedTracks);
    if (!target) {
      status("Koden känns inte igen. Använd ett nordiskt Hitster-kort eller en QR-kod till en Spotify-låt.");
      return false;
    }
    stopCamera();
    clearResult();
    currentCard = target.cardId || null;
    if (target.service === "spotify") showPlayback(target);
    else showLinkForm();
    return true;
  }
  function decode(source, width, height) {
    const scale = Math.min(1, 1500 / Math.max(width, height));
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    context.drawImage(source, 0, 0, canvas.width, canvas.height);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
    return window.jsQR(pixels.data, pixels.width, pixels.height, { inversionAttempts: "attemptBoth" });
  }
  function scanFrame(time, operation) {
    if (operation !== epoch || !stream) return;
    if (time - lastScan > 250 && video.readyState >= 2 && video.videoWidth) {
      lastScan = time;
      try {
        const code = decode(video, video.videoWidth, video.videoHeight);
        if (code && acceptCode(code.data)) return;
      } catch {
        stopCamera();
        status("Kamerabilden kunde inte läsas. Försök igen eller välj Läs från bild.");
        return;
      }
    }
    frame = requestAnimationFrame(time => scanFrame(time, operation));
  }
  async function startCamera() {
    if (!authorized) return;
    stopCamera();
    clearResult();
    if (!navigator.mediaDevices?.getUserMedia || !window.isSecureContext) {
      status("Kameran kan inte öppnas här. Öppna sidan via https i Safari eller Chrome, eller välj Läs från bild.");
      return;
    }
    if (!context || typeof window.jsQR !== "function") {
      status("QR-läsaren kunde inte laddas. Ladda om sidan och försök igen.");
      return;
    }
    const operation = epoch;
    el("startCamera").disabled = true;
    el("stopCamera").hidden = false;
    status("Väntar på kameraåtkomst …");
    try {
      const acquired = await navigator.mediaDevices.getUserMedia({ audio: false, video: {
        facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 960 }
      } });
      if (operation !== epoch || document.hidden) {
        acquired.getTracks().forEach(track => track.stop());
        return;
      }
      stream = acquired;
      video.srcObject = stream;
      video.hidden = false;
      el("cameraPlaceholder").hidden = true;
      el("scanGuide").hidden = false;
      await video.play();
      if (operation !== epoch) return;
      el("cameraStage").scrollIntoView({ block: "center" });
      status("Rikta kameran mot kortets QR-kod.");
      lastScan = 0;
      frame = requestAnimationFrame(time => scanFrame(time, operation));
    } catch (error) {
      if (operation !== epoch) return;
      stopCamera();
      status(error.name === "NotAllowedError"
        ? "Kameraåtkomst saknas. Tillåt kameran i webbläsarens inställningar eller välj Läs från bild."
        : "Kameran kunde inte starta. Stäng andra appar som använder kameran och försök igen, eller välj Läs från bild.");
    }
  }
  async function readImage(file) {
    if (!authorized || !file) return;
    stopCamera();
    clearResult();
    if (!context || typeof window.jsQR !== "function") {
      status("QR-läsaren kunde inte laddas. Ladda om sidan och försök igen.");
      return;
    }
    const operation = epoch;
    el("chooseImage").disabled = true;
    status("Läser QR-koden i bilden …");
    const objectUrl = URL.createObjectURL(file);
    try {
      const image = new Image();
      await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = reject;
        image.src = objectUrl;
      });
      if (operation !== epoch) return;
      const code = decode(image, image.naturalWidth, image.naturalHeight);
      if (code) acceptCode(code.data);
      else status("Ingen QR-kod hittades. Ta en tydlig bild av hela koden, gärna i bättre ljus.");
    } catch {
      if (operation === epoch) status("Bilden kunde inte läsas. Välj ett foto av QR-koden i JPEG- eller PNG-format.");
    } finally {
      URL.revokeObjectURL(objectUrl);
      el("imageFile").value = "";
      if (operation === epoch) el("chooseImage").disabled = false;
    }
  }
  el("startCamera").addEventListener("click", startCamera);
  el("nextCard").addEventListener("click", startCamera);
  el("stopCamera").addEventListener("click", () => { stopCamera(); status("Kameran är stoppad."); });
  el("chooseImage").addEventListener("click", () => el("imageFile").click());
  el("imageFile").addEventListener("change", event => readImage(event.target.files[0]));
  el("editCardLink").addEventListener("click", showLinkForm);
  el("spotifyLink").addEventListener("input", () => el("spotifyLink").setCustomValidity(""));
  el("cardLinkForm").addEventListener("submit", event => {
    event.preventDefault();
    if (!authorized || currentCard === null) return;
    const target = window.musicCardTarget(el("spotifyLink").value);
    if (!target || target.service !== "spotify" || target.cardId) {
      el("spotifyLink").setCustomValidity("Klistra in en länk till en låt från Spotify, inte till ett musikkort eller en spellista.");
      el("spotifyLink").reportValidity();
      return;
    }
    savedTracks[currentCard] = target.url.split("/").pop();
    let persisted = false;
    try { localStorage.setItem(storageKey, JSON.stringify(savedTracks)); persisted = true; } catch {}
    showPlayback(target);
    status(persisted ? "Kopplingen är sparad. Du kan nu öppna låten i Spotify."
      : "Låten är redo, men kopplingen kunde inte sparas i webbläsaren. Den används tills du lämnar sidan.");
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && (stream || el("startCamera").disabled)) {
      stopCamera();
      status("Kameran är pausad. Tryck på Starta kameran när du vill fortsätta.");
    }
  });
  window.addEventListener("pagehide", stopCamera);
  (async () => {
    try {
      const client = await getMusikportalenSupabase();
      const { data: { user }, error } = await client.auth.getUser();
      if (error) throw error;
      if (!user) { location.replace("login.html"); return; }
      const { data: profile, error: profileError } = await client.from("portal_users").select("role").eq("id", user.id).single();
      if (profileError) throw profileError;
      if (!["teacher", "admin"].includes(profile?.role)) throw Error("Godkänd lärarbehörighet krävs.");
      storageKey = "musikkort.spotify." + user.id;
      try {
        const stored = JSON.parse(localStorage.getItem(storageKey) || "{}");
        if (stored && typeof stored === "object" && !Array.isArray(stored)) {
          for (const [id, track] of Object.entries(stored)) {
            if (/^(0|[1-9][0-9]{0,9})$/.test(id) && typeof track === "string" && /^[a-zA-Z0-9]{22}$/.test(track)) savedTracks[id] = track;
          }
        }
      } catch {}
      authorized = true;
      el("authStatus").hidden = true;
      el("scannerApp").hidden = false;
    } catch (error) {
      el("authStatus").textContent = "Kunde inte öppna QR-läsaren: " + error.message;
    }
  })();
})();
