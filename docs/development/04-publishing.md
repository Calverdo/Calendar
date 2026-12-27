# Veröffentlichen

Das Paket heißt **`@calverdo/calendar`** und erscheint öffentlich auf npm unter der LGPL-3.0 mit Linking Exception (bis 3.10.1: MIT). Einbetten ist damit frei, Änderungen am Kalender selbst müssen offen bleiben, siehe `NOTICE` und „License“ in der README. Über npm ist die Script-Datei automatisch auch per CDN erreichbar.

**Einmalig:** Mitglied der npm-Organisation `calverdo` sein (sie gehört dem Konto `rokoyfa`) und auf dem Rechner `npm login` ausführen. Bis 3.3.1 hieß das Paket `@rokoyfa/calendar`; es ist mit dem Hinweis auf den neuen Namen als veraltet markiert.

**Vor dem Veröffentlichen lokal testen:**

```bash
npm run build:lib
npm pack                       # erzeugt calverdo-calendar-3.5.0.tgz
```

- In einem anderen Projekt: `npm install ../Calendar/calverdo-calendar-3.5.0.tgz`, dann `import { Calendar } from '@calverdo/calendar'`.
- Ohne npm: `demo/local.html` über einen beliebigen statischen Server öffnen (z. B. `npx serve .` im Projektordner), sie lädt `dist-lib/cdn/calendar-widget.js`.

**Veröffentlichen:**

1. Version mit `npm version patch|minor|major --no-git-tag-version` erhöhen und `CHANGELOG.md` ergänzen. Ab 1.0 gilt SemVer streng: `1.0.1` für Korrekturen, `1.1.0` für Neues, das bestehende Einbindungen nicht bricht, `2.0.0` für alles, was Props, Attribute, DOM-Events, exportierte Typen, den Daten-Adapter oder den REST-Vertrag inkompatibel ändert.
2. `npm publish`. Vorher laufen automatisch Lint, Typprüfung, Tests und `build:lib`. `publishConfig.access` ist `public`, nötig für gescopete Pakete.
3. Commit taggen, z. B. `git tag v3.0.0 && git push --tags`. Am sichersten in einem Schritt mit `npm publish && git tag v3.0.0 && git push --tags` (PowerShell 7 oder Bash), damit der Tag nur entsteht, wenn die Veröffentlichung klappt.

**Danach erreichbar**, sobald npm die Version geprüft hat (einige Minuten; ein neues Paket zeigt bis dahin nur die Platzhalter-Version `0.0.0-stage`), über das CDN kurz darauf:

| Weg | Adresse |
| --- | --- |
| npm | `npm install @calverdo/calendar` |
| jsDelivr | `https://cdn.jsdelivr.net/npm/@calverdo/calendar@4/dist-lib/cdn/calendar-widget.js` |
| unpkg | `https://unpkg.com/@calverdo/calendar@4/dist-lib/cdn/calendar-widget.js` |

`demo/cdn.html` bindet die veröffentlichte Version über jsDelivr ein und zeigt alle Einbindungsarten (lokal, mit Backend, Ereignisse, Theme). `@4` holt immer die neueste `4.x`, für feste Stände die volle Version angeben (z. B. `@4.0.0`).

**Im Paket** stehen nur `dist-lib/` (npm-Build mit Typen, CDN-Script, Source-Maps), `api/openapi.yaml`, `schema/`, die beiden Beispiel-Konfigurationen aus `demo/`, `DEVELOPER_GUIDE.md`, `CHANGELOG.md`, `README.md`, `LICENSE`, `LICENSE.GPL`, `NOTICE` und `package.json`. Die Version steht zur Laufzeit in `VERSION` (Export) bzw. `customElements.get('calendar-widget').version`.

## Pakete unter `packages/`

Die Pakete in `packages/` (z. B. `@calverdo/config`) sind npm-Workspaces. Im Calendar werden sie über einen Link im eigenen `node_modules` genutzt, Änderungen wirken also sofort, ohne Veröffentlichung. Für andere Projekte werden sie einzeln veröffentlicht; dafür braucht es die npm-Organisation `calverdo`.

1. Version im `package.json` des Pakets anheben (Semver).
2. `npm publish --workspace @calverdo/config` im Hauptordner.
3. Commit taggen, z. B. `git tag config-v0.1.0 && git push --tags`.

Das Widget-Paket `@calverdo/calendar` enthält `packages/` nicht.

---

[← Zurück](03-browser-tests.md) · [Inhalt](../../DEVELOPMENT.md) · [Weiter →](05-configuration-env.md)
