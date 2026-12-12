# Rrjeti – Ekonomi

Privat ekonomimodul för Rrjeti Global i Bizneseve Shqiptare i Sverige. Gränssnittet är på svenska och alla belopp anges i SEK.

## Funktioner

- Organisationens namn, organisationsnummer, Bankgiro och kassör.
- Flera räkenskapsår med separat grundavgift, ingående saldo och avstämning. Ett första förlängt räkenskapsår stöds.
- Medlemsregister och årsvisa medlemskap. En individuell avgift på 0 är avgiftsfri. Tom avgift betyder inte beslutad.
- In- och utbetalningar, automatiska verifikationsnummer och privata kvittofiler.
- Budget mot utfall, månadsrapport, saldokontroll och privata utlägg.
- Återföring av felregistreringar. Original, motpost och ändringshistorik behålls.
- Riktig XLSX-export för valt år eller samtliga år. PDF via webbläsarens utskrift.

Modulen följer betalningar. Den utför inga banköverföringar och ersätter inte momsredovisning eller ett periodiserat bokslut.

## Aktivering

1. Öppna SQL Editor för **Lärarverktygets** befintliga Supabase-projekt. Kontrollera projektet mot `/api/public-config`. Använd inte ett annat projekts databas.
2. Kör hela `setup.sql`. Filen installerar separata tabeller och en privat bucket. Den ändrar inte befintliga undervisningstabeller. Installationen har ingen standardägare.
3. I `owner.sql`, ersätt `DIN_EPOST` med den verifierade administratörens kontoadress och kör filen. Spara inte kontoadressen i det publika Git-arkivet. Kontrollera att SQL Editor anger att transaktionen har lyckats.
4. Logga in med det valda kontot och öppna `/rrjeti-ekonomi/`. Länken **Rrjeti – Ekonomi** visas också på Min arbetsyta för det kontot.
5. Ange organisationens uppgifter och skapa räkenskapsåret. Medlemsavgift, organisationsnummer och Bankgiro kan lämnas tomma tills uppgifterna finns.
6. Kontrollera att ett annat konto och en utloggad webbläsare inte kan öppna modulen eller läsa dess tabeller och kvittofiler.

`setup.sql` är transaktionell och kan köras igen utan att ta bort data. `owner.sql` vägrar ersätta en redan vald ägare med någon annan. Ägarbyte görs som en separat, uttrycklig administratörsåtgärd.

## Behörighet och betalningar

Endast det exakt valda användar-ID:t får läsa uppgifter. En generell administratörsroll räcker inte. Ägarregistret ligger i ett separat schema utan klientbehörighet. Publika tabeller har RLS och klienten har endast SELECT. Ägarkontrollerade databasfunktioner hanterar skrivning, verifikationsnummer och historik i samma transaktion.

Varje skrivbegäran får ett ID. En identisk begäran som skickas igen efter ett osäkert nätverkssvar återanvänder samma resultat. Originalbetalningar kan inte ändras eller raderas via klienten. En rättelse skapar en motpost. Årsvisa medlemsavgifter inkluderar både inbetalningar och återföringar.

Kvitton lagras i `rrjeti-receipts`, en privat bucket med 10 MB filgräns. Tillåtna typer är PDF, JPEG, PNG och WebP. Restriktiva bucketregler begränsar även eventuella bredare befintliga lagringspolicyer. Kopplade underlag kan inte skrivas över eller raderas från klienten. Kvitton ingår som ett register i Excel-exporten och hämtas separat via posten.

Ingen finansiell information sparas i localStorage. Uppgifterna rensas från gränssnittet vid utloggning eller kontobyte. Excel-exporten skriver användartext som text och neutraliserar formelliknande innehåll.

## Testning

Utan extra paket:

```sh
node --test rrjeti-ekonomi/tests/domain.test.mjs rrjeti-ekonomi/tests/api.test.mjs
```

Databasens behörigheter och transaktioner testas med en isolerad PGlite-databas. Testet skapar testroller och en liten modell av Supabase Auth och Storage. Det använder inga produktionsuppgifter:

```sh
# Installera @electric-sql/pglite 0.6.3 i en separat testmiljö.
PGLITE_PACKAGE_PATH=file:///absolute/path/to/pglite/dist/index.js node rrjeti-ekonomi/tests/sql.test.mjs
```

UI-testet använder Playwright 1.62.1 och Chromium. Alla anrop fångas upp och besvaras med testdata. Det kontrollerar svensk layout, medlemsskapande, 0-avgift, XSS-säker rendering, budget, dialogbyten, XLSX-filen, mobilbredd, nekad åtkomst och utloggning:

```sh
PLAYWRIGHT_PACKAGE_PATH=file:///absolute/path/to/playwright/index.mjs CHROMIUM_PATH=/absolute/path/to/chrome node rrjeti-ekonomi/tests/ui.test.mjs
```

En lokal databasmodell ersätter inte kontrollen av RLS, Storage och inloggning i det riktiga Supabase-projektet efter aktivering.

## Flytt till egen webbplats

Modulens gränssnitt, logotyp, beräkningar och databasobjekt är separata från undervisningsverktygen. Vid flytt:

1. Kopiera mappen till det nya projektet och ta med `supabase-client.js` samt serverfunktionen `api/public-config.js`.
2. Anpassa de relativa länkarna och lägg till den egna inloggningssidan. Ange det nya domännamnet bland godkända Auth redirect-URL:er.
3. Om samma Supabase-projekt används kan tabellerna och filerna ligga kvar. För en separat databas: flytta tabeller, kvittofiler och ägarbindning. Matcha ägarens nya Auth-ID i den nya databasen.
4. Testa nekad åtkomst från andra konton och verifiera totalsummor, kvittoregister och Excel-export före byte av adress.

Appen tar inte med automatiska produktionshemligheter vid en flytt. Konfigurera servermiljön separat. Endast en publishable key skickas till klienten.

## Källor

- Logotyp: https://www.rrjeti.org/ (hämtad 2026-12-12).
- RLS: https://supabase.com/docs/guides/database/postgres/row-level-security
- Privat lagring: https://supabase.com/docs/guides/storage/security/access-control
- Bibliotek och versioner: `VENDOR.md`.
