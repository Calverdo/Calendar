# Bekannte Einschränkungen

- Ohne Anmeldung und ohne Backend liegen die Daten nur im Browser. Sie werden nicht zwischen Geräten abgeglichen und gehen mit den Browserdaten verloren.
- Serien in verbundenen CalDAV-Kalendern (auch Google und Microsoft) werden Schritt für Schritt geändert, weil diese Dienste mehrere Änderungen nicht gemeinsam speichern können. Dasselbe gilt für eigene Backends ohne `POST /events/batch`. Bricht das Speichern dort mittendrin ab, kann eine Serie teilweise geändert sein.
- Auf Geräten mit Touch-Bedienung öffnen Datums- und Zeitfelder die Auswahl des Geräts, also in der Sprache des Geräts
- Meldungen zu ungültigen Eingaben (`invalidInput`), die erst der Server erkennt, zeigt die App im Wortlaut des Servers, beim TestBE auf Englisch. Der Vertrag sieht das so vor, weil nur der Server weiß, was genau nicht stimmt.

---

[← Zurück](10-project-structure.md) · [Inhalt](../../DEVELOPMENT.md) · [Weiter →](12-next-steps.md)
