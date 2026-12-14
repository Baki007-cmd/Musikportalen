# Musikkort - QR-läsare

`musikkort.html` is linked from Musikverkstaden and the shared tools menu. It uses the same teacher/admin role check as the other music workshops. No database changes, new credentials or Spotify developer application are needed.

The browser reads QR codes using a locally hosted, pinned jsQR 1.4.0 bundle (Apache-2.0; license in `vendor/JSQR-LICENSE.txt`, source https://github.com/cozmo/jsQR, npm package https://www.npmjs.com/package/jsqr/v/1.4.0). The bundle is copied without modification from the npm distribution. Camera frames and imported images are processed locally and are not stored or uploaded.

Supported destinations:

- Nordic printed Hitster cards: `https://app.hitsternordics.com/resources/songs/<number>`.
- Spotify track URLs, localized Spotify track URLs and `spotify:track:<id>` URIs.

The legacy Nordic host failed to resolve for the owner. It must not be used as a playback destination. The reader now offers an explicit `spotify:track:` link to the installed app and a separate HTTPS Spotify link as a fallback. Actual playback still requires Spotify, an available track, and possibly a press of Play. No autoplay is claimed.

The owner confirmed that the supplied QR, `/resources/songs/417`, belongs to Britney Spears, "Oops!... I Did It Again" (2000). Its Spotify track identity was checked against https://open.spotify.com/track/6naxalmIoLFWR0siv8dnQQ. That exact confirmed card has a built-in direct mapping. A different public catalogue suggested Adele for the same number and was rejected after the owner checked the printed card. Do not extrapolate its numbering to this deck, and do not claim that the rest of the physical deck is automatically mapped.

Other legacy cards show a connection form instead of opening the dead host. The teacher can paste a Spotify track link once. Only validated track IDs are saved in localStorage under `musikkort.spotify.<user.id>`, scoped to the current portal account and browser. These local connections can override the built-in card, can be edited with "Ändra låt", and are not synced between devices. If storage is unavailable, the current page can still open the track and clearly reports that the connection was not persisted. Invalid stored data is ignored. Direct Spotify QR codes continue to work without setup.

Other QR formats show an unsupported-code message instead of opening arbitrary links. Titles/artists are not displayed by the reader; Spotify may display them after opening. Versioned reader scripts ensure a refreshed page loads the fix.

Camera access requires HTTPS or localhost and explicit browser permission. The rear camera is preferred. Stopping, detecting a code, switching away or leaving the page releases camera tracks. Late camera permission responses after cancellation are released as well. Image import is available if camera access is unavailable.

## Validation

Run `node --test tests/musikkort-links.test.js` and `node --check musikkort.js`.

Browser checks: QR image import of the provided card reaches the confirmed Spotify URI and HTTPS URL; unknown cards cannot link to the legacy host; invalid connection links are refused; saved connections survive a reload, stay isolated between accounts and can be edited; blocked storage leaves a usable session connection; mobile layout and no page errors. The earlier camera permission and track-cleanup checks are also relevant after changes to camera code. End-to-end native Spotify launch and playback must be checked on a physical device; a headless browser cannot prove those steps.
