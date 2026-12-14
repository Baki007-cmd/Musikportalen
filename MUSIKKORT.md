# Musikkort - QR-läsare

`musikkort.html` is linked from Musikverkstaden and the shared tools menu. It uses the same teacher/admin role check as the other music workshops. No database changes, new credentials or Spotify developer application are needed.

The browser reads QR codes using a locally hosted, pinned jsQR 1.4.0 bundle (Apache-2.0; license in `vendor/JSQR-LICENSE.txt`, source https://github.com/cozmo/jsQR, npm package https://www.npmjs.com/package/jsqr/v/1.4.0). The bundle is copied without modification from the npm distribution. Camera frames and imported images are processed locally and are not stored or uploaded.

Supported destinations:

- Nordic printed Hitster cards: `https://app.hitsternordics.com/resources/songs/<number>`.
- Spotify track URLs, localized Spotify track URLs and `spotify:track:<id>` URIs.

Nordic cards are opened through the original publisher's URL; there is no scraping, unofficial card database, or guessed mapping to Spotify tracks. Availability and redirects depend on that third-party service. Other card editions or URL formats show an unsupported-code message instead of opening arbitrary links. The result requires a tap to open an external page, to work with mobile browser navigation restrictions. Actual Spotify autoplay is not guaranteed. Song titles/artists are not fetched by this reader; Spotify may display them after opening.

Camera access requires HTTPS or localhost and explicit browser permission. The rear camera is preferred. Stopping, detecting a code, switching away or leaving the page releases camera tracks. Late camera permission responses after cancellation are released as well. Image import is available if camera access is unavailable.

## Validation

Run `node --test tests/musikkort-links.test.js` and `node --check musikkort.js`.

Browser checks: teacher/admin access, redirect for signed-out users, refusal for pending users, camera permission denied, unavailable camera, cancellation before permission resolves, camera track cleanup, QR image import, next card and mobile viewport. End-to-end Spotify playback must be checked on a physical phone using a real printed card, including a return to the scanner.
