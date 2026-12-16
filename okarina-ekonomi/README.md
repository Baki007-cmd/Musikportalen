# Okarina – Ekonomi

Privat modul i Lärarverktyget för Albansk-svenska kulturcentret Okarina. Återanvänder Rrjetis gränssnitt och testade betalningsflöden, med egna tabeller, egen ägarbindning och en separat privat kvittobucket. Ingen befintlig ekonomi eller medlemslista kopieras.

## Funktioner

- Okarinas tillhandahållna logotyp i appen och utskrivna rapporter.
- Register över enskilda medlemmar, kontaktperson eller vårdnadshavare och årsvisa avgifter.
- Kassabok, verifikationsnummer, kvitton, budget mot utfall, avstämning och privata utlägg.
- Rättelser med motposter och bevarad ändringshistorik.
- Excel-export för ett eller alla år och utskrift till PDF.
- Föreningsöversikt, årsmötesfrister och hela stadgetexten antagen 2025-03-16.
- Kalenderår 1 januari–31 december, kontrollerat både i klienten och databasen enligt § 10.

Betalningsstatus bestämmer inte automatiskt medlemskap eller rösträtt. Beslut om medlemskap fattas av föreningen enligt stadgarna. Appen följer betalningar; den gör inga banköverföringar och ersätter inte ett periodiserat bokslut.

## Åtkomst via Lärarverktyget

Öppna Okarina – Ekonomi från Min arbetsyta. Länken är relativ och stannar på samma domän som din befintliga inloggning, precis som Rrjeti – Ekonomi. Ingen separat ChatGPT-inloggning eller engångskod behövs när din Lärarverktyget-session är aktiv. Modulen använder samma Supabase-projekt och kontrollerar fortfarande `okarina_has_access` innan den läser ekonomiuppgifter.

## Aktivering

1. Kontrollera `/api/public-config` på Lärarverktygets webbplats. Det befintliga projektet var `fytdlbvddkwvoihvyxkf` vid arbetet den 12 december 2026. Använd inte Biblioteka-Rexhep-Jasharis projekt.
2. Kör hela **activate.sql** i detta projekts SQL Editor. Det installerar Okarina och återanvänder endast det redan verifierade administratörskonto som äger Rrjeti. Det krävs ingen inskriven e-postadress. Allt sker i en transaktion, och en befintlig annan Okarina-ägare ersätts aldrig.
3. Öppna `/okarina-ekonomi/` med detta konto. Länken finns även på Min arbetsyta för Okarinas ägare eller Rrjetis ägare. Att en länk visas ger ingen databasbehörighet.
4. Fyll i föreningens organisationsnummer, bankuppgifter och kassör, och skapa aktuellt kalenderår. Inga sådana uppgifter har gissats.
5. Kontrollera inloggning, en provbetalning, kvitto och export i det riktiga projektet, och kontrollera att andra konton nekas åtkomst.

Om Rrjeti saknar utsedd ägare: kör i stället `setup.sql`, följt av `owner.sql` med det verifierade administratörskontot. Spara inte kontoadressen i Git. `activate.sql` är genererad av `setup.sql` utan dess sista commit, följt av `owner-from-rrjeti.sql` utan dess begin.

## Åtkomst och lagring

Endast den särskilt utsedda ägaren får tillgång. Andra administratörer får inte läsa Okarinas ekonomi. Alla Okarina-tabeller har RLS, klienten har bara SELECT och skrivning går genom ägarkontrollerade funktioner i ett privat schema. `okarina-receipts` är privat och accepterar PDF, JPEG, PNG och WebP på högst 10 MB. Kopplade underlag kan inte skrivas över eller raderas från klienten. Ingen ekonomisk information sparas i localStorage.

## Verifiering

```sh
node --test okarina-ekonomi/tests/domain.test.mjs okarina-ekonomi/tests/api.test.mjs
PGLITE_PACKAGE_PATH=file:///absolute/path/to/pglite/dist/index.js node okarina-ekonomi/tests/sql.test.mjs
PGLITE_PACKAGE_PATH=file:///absolute/path/to/pglite/dist/index.js node okarina-ekonomi/tests/activation.test.mjs
JSDOM_PACKAGE_PATH=file:///absolute/path/to/jsdom/lib/api.js node okarina-ekonomi/tests/dom.test.mjs
PLAYWRIGHT_PACKAGE_PATH=file:///absolute/path/to/playwright/index.mjs CHROMIUM_PATH=/absolute/path/to/chrome node okarina-ekonomi/tests/ui.test.mjs
```

SQL-testet installerar båda föreningarnas moduler i en isolerad PGlite 0.6.3-databas. Det verifierar separata ägare, RLS, privata kvitton, kalenderårsgränser, rättelser och återinstallation. Aktiveringstestet verifierar ägaråteranvändning och att ägarbyte nekas. UI-testet använder endast fångade anrop med syntetiska testdata. En lokal databasmodell ersätter inte verifiering i Supabase efter aktivering.

### Genomförda kontroller vid leverans

- 12 beräknings- och API-tester godkända.
- SQL-integration och aktivering godkända i PGlite 0.6.3, inklusive isolering från Rrjeti.
- DOM-integration godkänd i jsdom 26.1.0: medlemsformulär, säker textrendering, budget, faktisk XLSX-fil, stadgar, utskriftsåtgärd, årskontroll och utloggning.
- Webbläsarens layout- och PDF-rendering kunde inte verifieras i körmiljön: Chromium blockerades av dess socket-begränsning. Playwright-testet finns för körning i en vanlig utvecklingsmiljö.
- Produktionsaktivering och kontroll med riktig inloggning återstår eftersom anslutningen saknar behörighet till Lärarverktygets Supabase-projekt.

## Styrelsens läsrätt

För en ny installation, kör `board-access.sql` därefter `board-separation.sql` därefter `board-approval.sql` och sist `board-information.sql` i samma projekt efter att Okarina-ägaren verifierats. Kör inte den första filen separat efter att uppdelningen har installerats. Inloggningen öppnar **Kryesia / Styrelsen**. Ägaren anger styrelsemedlemmens bekräftade kontoadress där. Ett medlemskonto får endast tillgång till startsidan. Ägaren kan sedan separat ge eller ta bort läsrätt till årsöversikten. Inget av dessa medlemsroller ger tillgång till detaljerad bokföring, medlemslistor, kvitton, skolfunktioner eller Rrjetis ekonomi. Full ekonomimodul är oförändrat endast för ägaren. Styrelsens startsida visar interna meddelanden, möten och arbetsmaterial. Ägaren sparar text i **Përditëso informatat**. Ekonomin öppnas från menyn, endast för behöriga. Inga konton läggs till automatiskt. Okarina-ägaren kan även godkänna ett väntande konto med **Endast Okarina** under **Hantera användare**. Det ändrar inte kontots roll i Lärarverktyget.

Säkerhetskontroller: `PGLITE_PACKAGE_PATH=... node okarina-ekonomi/tests/board.test.mjs`.
