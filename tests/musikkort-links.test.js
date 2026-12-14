const test = require("node:test");
const assert = require("node:assert/strict");
const target = require("../musikkort-links.js");

test("the owner's confirmed card opens Britney Spears directly, never the dead host or an inferred Adele mapping", () => {
  assert.deepEqual(target("https://app.hitsternordics.com/resources/songs/417"), {
    url: "https://open.spotify.com/track/6naxalmIoLFWR0siv8dnQQ", appUrl: "spotify:track:6naxalmIoLFWR0siv8dnQQ", service: "spotify", cardId: "417"
  });
});

test("unknown legacy cards require a verified connection rather than a broken redirect or guessed track", () => {
  assert.deepEqual(target("https://app.hitsternordics.com/resources/songs/418"), { service: "hitster-nordics", cardId: "418" });
});

test("saved links apply only to their own card, and can correct the built-in connection", () => {
  const saved = { "418": "4uLU6hMCjMI75M1A2tKUQC", "417": "2tex5GELzJlOFxlBhIiYQ9" };
  assert.equal(target("https://app.hitsternordics.com/resources/songs/418", saved).appUrl, "spotify:track:4uLU6hMCjMI75M1A2tKUQC");
  assert.equal(target("https://app.hitsternordics.com/resources/songs/00418/", saved).cardId, "418");
  assert.equal(target("https://app.hitsternordics.com/resources/songs/417", saved).appUrl, "spotify:track:2tex5GELzJlOFxlBhIiYQ9");
  assert.equal(target("https://app.hitsternordics.com/resources/songs/419", saved).service, "hitster-nordics");
  assert.equal(target("https://app.hitsternordics.com/resources/songs/418", { "418": "javascript:alert(1)" }).url, undefined);
  assert.equal(target("https://app.hitsternordics.com/resources/songs/418", Object.create({ "418": saved["418"] })).url, undefined);
});

test("opens Spotify tracks from links and app URIs with tracking removed", () => {
  const id = "4uLU6hMCjMI75M1A2tKUQC";
  for (const value of ["spotify:track:" + id, "https://open.spotify.com/track/" + id + "?si=tracking", "https://open.spotify.com/intl-sv/track/" + id + "/"]) {
    assert.deepEqual(target(value), { url: "https://open.spotify.com/track/" + id, appUrl: "spotify:track:" + id, service: "spotify" });
  }
});

test("rejects unrelated QR codes, executable URLs and disguised hosts", () => {
  for (const value of [undefined, null, {}, "", "x".repeat(1001), "javascript:alert(1)", "data:text/html,test", "https://example.com", "http://app.hitsternordics.com/resources/songs/417", "https://app.hitsternordics.com.evil.example/resources/songs/417", "https://app.hitsternordics.com@evil.example/resources/songs/417", "https://user:password@app.hitsternordics.com/resources/songs/417", "https://app.hitsternordics.com:8443/resources/songs/417", "https://app.hitsternordics.com/resources/songs/../../evil", "https://app.hitsternordics.com/resources/songs/not-a-card", "https://open.spotify.com/playlist/4uLU6hMCjMI75M1A2tKUQC"]) {
    assert.equal(target(value), null, String(value));
  }
});
