/* Only known music-card destinations may be opened from a scanned code. */
(function (root) {
  "use strict";
  // The owner confirmed the printed title for this exact legacy QR code.
  // Do not infer other legacy card mappings from differently numbered catalogues.
  const verifiedNordicTracks = Object.freeze({ "417": "6naxalmIoLFWR0siv8dnQQ" });
  const trackPattern = /^[a-zA-Z0-9]{22}$/;
  function spotifyTarget(id) {
    return { url: "https://open.spotify.com/track/" + id, appUrl: "spotify:track:" + id, service: "spotify" };
  }
  function musicCardTarget(value, savedTracks) {
    if (typeof value !== "string" || value.length > 1000) return null;
    const text = value.trim();
    const uri = /^spotify:track:([a-zA-Z0-9]{22})$/.exec(text);
    if (uri) return spotifyTarget(uri[1]);
    let url;
    try { url = new URL(text); } catch { return null; }
    if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
    if (url.hostname === "open.spotify.com" && /^\/(?:intl-[a-z]{2}\/)?track\/[a-zA-Z0-9]{22}\/?$/.test(url.pathname)) {
      return spotifyTarget(url.pathname.split("/").filter(Boolean).pop());
    }
    if (url.hostname === "app.hitsternordics.com" && /^\/resources\/songs\/[0-9]{1,10}\/?$/.test(url.pathname)) {
      const cardId = String(Number(url.pathname.split("/").filter(Boolean).pop()));
      const saved = savedTracks && Object.hasOwn(savedTracks, cardId) ? savedTracks[cardId] : null;
      const id = typeof saved === "string" && trackPattern.test(saved) ? saved : verifiedNordicTracks[cardId];
      return id ? { ...spotifyTarget(id), cardId } : { cardId, service: "hitster-nordics" };
    }
    return null;
  }
  if (typeof module !== "undefined" && module.exports) module.exports = musicCardTarget;
  else root.musicCardTarget = musicCardTarget;
})(globalThis);
