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
    el("openSong").removeAttribute("href");
  }
  function acceptCode(value) {
    const target = window.musicCardTarget(value);
    if (!target) {
      status("Koden känns inte igen. Använd ett nordiskt Hitster-kort eller en QR-kod till en Spotify-låt.");
      return false;
    }
    stopCamera();
    el("openSong").href = target.url;
    el("openSong").textContent = target.service === "spotify" ? "Öppna i Spotify" : "Öppna låten";
    el("resultDescription").textContent = target.service === "spotify"
      ? "Låten är redo att öppnas i Spotify."
      : "Öppna kortets låt via Hitsters nordiska låttjänst.";
    el("scanResult").hidden = false;
    status("QR-koden är läst. Tryck på knappen för att öppna låten.");
    el("openSong").focus();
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
      authorized = true;
      el("authStatus").hidden = true;
      el("scannerApp").hidden = false;
    } catch (error) {
      el("authStatus").textContent = "Kunde inte öppna QR-läsaren: " + error.message;
    }
  })();
})();
