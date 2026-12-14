const test = require("node:test");
const assert = require("node:assert/strict");
const target = require("../musikkort-links.js");

test("recognizes the Nordic printed-card format without disclosing song metadata", () => {
  assert.deepEqual(target("https://app.hitsternordics.com/resources/songs/417"), {
    url: "https://app.hitsternordics.com/resources/songs/417", service: "hitster-nordics"
  });
});

test("opens Spotify tracks from links and app URIs with tracking removed", () => {
  const id = "4uLU6hMCjMI75M1A2tKUQC";
  for (const value of ["spotify:track:" + id, "https://open.spotify.com/track/" + id + "?si=tracking", "https://open.spotify.com/intl-sv/track/" + id + "/"]) {
    assert.deepEqual(target(value), { url: "https://open.spotify.com/track/" + id, service: "spotify" });
  }
});

test("rejects unrelated QR codes, executable URLs and disguised hosts", () => {
  for (const value of [undefined, null, {}, "", "x".repeat(1001), "javascript:alert(1)", "data:text/html,test", "https://example.com", "http://app.hitsternordics.com/resources/songs/417", "https://app.hitsternordics.com.evil.example/resources/songs/417", "https://app.hitsternordics.com@evil.example/resources/songs/417", "https://user:password@app.hitsternordics.com/resources/songs/417", "https://app.hitsternordics.com:8443/resources/songs/417", "https://app.hitsternordics.com/resources/songs/../../evil", "https://app.hitsternordics.com/resources/songs/not-a-card", "https://open.spotify.com/playlist/4uLU6hMCjMI75M1A2tKUQC"]) {
    assert.equal(target(value), null, String(value));
  }
});
