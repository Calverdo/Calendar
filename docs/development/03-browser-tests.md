# Browser-Tests

Die Browser-Tests in `e2e/` spielen die Abläufe der Oberfläche durch: Registrieren, Anmelden, Passwort zurücksetzen, Konto ändern und löschen, lokaler Modus, Termine und Serien anlegen, ändern, verschieben und löschen (auch per Ziehen und mit dem Finger), Teams, Freigaben, öffentliche Links und Abos, Import und Export, Kategorien, Suche, Feiertage, Erinnerungen, Chat, Aufgaben und Planer, Buchungsseiten, Terminumfragen, Live-Updates mit mehreren Nutzern, Barrierefreiheit und Tastaturbedienung.

**Browser:** Alle Tests laufen in Chromium. Die Tests mit dem Tag `@engines` laufen zusätzlich in Firefox und WebKit (Safari): Datums- und Zeitfelder, Ziehen und Touch, Tastatur, Datei-Upload und -Download, Live-Verbindung. Wer nur Chromium will: `npx playwright test --project=chromium`. Ein neuer Test, der von der Browser-Engine abhängen kann, bekommt `{ tag: '@engines' }`.

**Handy:** `e2e/mobile.spec.ts` öffnet den Kalender als Pixel 7 (Chromium) bzw. iPhone 15 (WebKit) und prüft, dass keine Ansicht, kein Dialog und keine Einstellungsseite seitlich überläuft oder Text abschneidet, dass Tippen Vorschau und Schnelleingabe öffnet und dass Halten und Ziehen mit dem Finger Termine verschiebt. Firefox kann kein Handy nachbilden und überspringt die Datei.

`e2e/features.spec.ts` prüft die Feature-Schalter: Für jeden Schalter mit sichtbarer Oberfläche steht in `PROBES`, woran man ihn erkennt (Menüeintrag, Tab, Feld, Überschrift). Die Tests öffnen dafür die Seite `e2e/harness/features.html`, die das Widget mit den Schaltern aus der URL startet (`?features=auth,search` schaltet nur diese beiden ein, `?features=all` alle, `&path=/settings` öffnet eine Seite). Pro Schalter wird geprüft, dass er allein seine Bedienelemente zeigt und dass sie ohne ihn fehlen; außerdem, dass Termine mit allen Zusatzfunktionen aus weiter angelegt werden können. Neue Schalter mit eigener Oberfläche bekommen dort einen Eintrag.

**Einmalig:**

```bash
npm install
npx playwright install
cd ../TestBE && npm install
```

**Starten:** `npm run test:e2e`. Playwright startet dafür selbst ein TestBE (Port 3998) und baut die App samt `e2e/harness/features.html` einmal fertig (`vite build` mit `E2E_HARNESS=true`, ausgeliefert mit `vite preview` auf Port 5198), jeweils mit eigenen, leeren Daten in einem temporären Ordner. Getestet wird also der Stand, der auch ausgeliefert wird, und Firefox muss nicht Hunderte einzelne Dateien des Entwicklungsservers laden. Service Worker sind in den Tests gesperrt, damit nichts aus einem Zwischenspeicher kommt. Laufende Server auf 3999 und 5173 stören nicht, `data.json` des TestBE bleibt unberührt.

| Variable | Standard | Bedeutung |
| --- | --- | --- |
| `E2E_BACKEND_DIR` | `../TestBE` | Ordner des TestBE |
| `E2E_API_PORT` / `E2E_APP_PORT` | `3998` / `5198` | Ports der beiden Server |
| `E2E_DEBUG` | – | Zeigt auch die Ausgaben des Entwicklungsservers |

**Mit einem eigenen Backend:** `E2E_BACKEND_DIR` auf dessen Ordner setzen. Playwright startet dort `npx tsx src/server.ts`; wird das Backend anders gestartet, den Befehl unter `webServer` in `playwright.config.ts` anpassen. Das Backend muss `PORT`, `APP_URL`, `DATA_FILE` und `ATTACHMENTS_DIR` aus der Umgebung lesen. Es läuft mit `TZ=UTC` wie ein typischer Server, der Browser mit `Europe/Berlin`; so fallen Stellen auf, die mit der Zeitzone des Servers statt der des Nutzers rechnen. Außerdem lesen die Tests die Bestätigungs-E-Mails über `GET /api/dev/mails` aus. Diesen Endpunkt gibt es nur im TestBE und nur mit `DEV_ROUTES=true` (setzt `playwright.config.ts`), er gehört nicht zur API in `api/openapi.yaml`. Ein eigenes Backend braucht für die Tests also einen solchen Entwicklungs-Endpunkt (Antwort: Liste von `{ to, subject, link }`) oder muss neue Konten in der Testumgebung direkt als bestätigt anlegen. Tests für zeitgesteuerte Abläufe (Erinnerungen, Tagesübersicht) stoßen diese über weitere `/dev/`-Endpunkte an, die in der README des TestBE stehen.

Schlägt ein Test fehl, liegt unter `test-results/` ein Trace, den `npx playwright show-trace <Datei>` Schritt für Schritt abspielt. Jeder Test legt eigene Nutzer mit zufälliger E-Mail an, die Tests laufen deshalb unabhängig voneinander und parallel.

**Browserfenster in Tests:** Eigene Fenster nur über `openAs` (angemeldet, Kalender geladen) oder `newPageAs` (angemeldet, mit eigenen Optionen wie `viewport`) aus `e2e/helpers.ts` öffnen, nicht mit `browser.newContext()`. Nur dann schließt die automatische Fixture `closesOpenPages` sie nach jedem Test, auch wenn er fehlschlägt. Aufräumen gehört in eine Fixture, nicht in ein `test.afterEach` in einer Hilfsdatei: Playwright hängt so einen Hook nur an die erste Testdatei, die die Hilfsdatei lädt. Offene Fenster sammeln sich sonst an, machen die Tests langsam und lassen Chromium irgendwann abstürzen.

---

[← Zurück](02-embedding.md) · [Inhalt](../../DEVELOPMENT.md) · [Weiter →](04-publishing.md)
