/* Only known music-card destinations may be opened from a scanned code. */
(function (root) {
  "use strict";
  function musicCardTarget(value) {
    if (typeof value !== "string" || value.length > 1000) return null;
    const text = value.trim();
    const uri = /^spotify:track:([a-zA-Z0-9]{22})$/.exec(text);
    if (uri) return { url: "https://open.spotify.com/track/" + uri[1], service: "spotify" };
    let url;
    try { url = new URL(text); } catch { return null; }
    if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
    if (url.hostname === "open.spotify.com" && /^\/(?:intl-[a-z]{2}\/)?track\/[a-zA-Z0-9]{22}\/?$/.test(url.pathname)) {
      return { url: "https://open.spotify.com/track/" + url.pathname.split("/").filter(Boolean).pop(), service: "spotify" };
    }
    if (url.hostname === "app.hitsternordics.com" && /^\/resources\/songs\/[0-9]{1,10}\/?$/.test(url.pathname)) {
      return { url: url.origin + url.pathname, service: "hitster-nordics" };
    }
    return null;
  }
  if (typeof module !== "undefined" && module.exports) module.exports = musicCardTarget;
  else root.musicCardTarget = musicCardTarget;
})(globalThis);
