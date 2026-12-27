# Projektstruktur

```
README.md                      Überblick (Englisch), Startseite auf npm und GitHub
DEVELOPER_GUIDE.md             Inhaltsverzeichnis des Developer Guide (Englisch), Kapitel in docs/guide/
DEVELOPMENT.md                 Inhaltsverzeichnis dieser Entwicklungs-Doku (Deutsch), Kapitel in docs/development/
docs/guide/                    Developer Guide: ein Kapitel je Datei (01-embedding.md …), im npm-Paket enthalten
docs/development/              Entwicklung im Detail: ein Kapitel je Datei (01-quick-start.md …)
CHANGELOG.md                   Änderungen je Version
LICENSE                        MIT
api/openapi.yaml               REST-Vertrag (OpenAPI 3.1) für restDataSource und eigene Backends
demo/embed.html                Demo-Gastgeberseite: zwei Widgets, störendes CSS (Dev-Server)
demo/local.html                Testseite für den lokalen Build (dist-lib/cdn), über einen statischen Server
demo/cdn.html                  Testseite für die veröffentlichte Version über jsDelivr
scripts/packageVersion.ts      Version aus package.json für den Build (VERSION)
scripts/collect-types.mjs      Öffentliche Typdefinitionen für das npm-Paket einsammeln
scripts/check-imports.mjs      Modulgrenzen prüfen (Teil von npm run lint, siehe „Schichten“)
scripts/check-contract.mjs     Alle $ref in api/openapi.yaml auflösbar (Teil von npm run lint)
vite.lib.config.ts             Library-Build (npm und Script-Datei)
tsconfig.lib.json              Typdefinitionen der Bibliothek erzeugen
packages/                      npm-Workspaces: eigene Pakete neben dem Widget, einzeln veröffentlicht, nicht im Widget-Paket
└─ config/                     @calverdo/config: ESLint-, Prettier- und tsconfig-Regeln für alle Calverdo-Projekte
src/
├─ data/                       Daten-Adapter: CalendarDataSource, localDataSource, restDataSource, tenantDataSource
│                              (setzen die Repositories der Features zu StorageRepositories zusammen)
├─ lib/                        Öffentliche Bibliothek
│  ├─ index.ts                 Öffentliche Exporte: Calendar, defineCalendarElement, Daten-Adapter, Typen
│  ├─ CalendarWidget.tsx       <Calendar>: Props → Konfiguration, IsolatedRoot + CalendarApp
│  ├─ CalendarApp.tsx          AuthProvider + Repositories aus dataSource.connect (je nach Sitzung) + Provider + Router je Instanz
│  ├─ IsolatedRoot.tsx         Shadow Root mit gebündelten Stilen, stellt die Wurzel per RootElementContext bereit
│  ├─ ical.ts                  Export @calverdo/calendar/ical: iCalendar, Wiederholungen und Zeitzonen für Backends
│  ├─ routes.ts                Export @calverdo/calendar/routes: Adressen des Kalenders
│  ├─ element.tsx              <calendar-widget> (Custom Element, Attribute → Props)
│  ├─ element-auto.ts          Einstieg der Script-Datei: registriert <calendar-widget>
│  ├─ options.ts               Optionen aus Props, Attributen und Konfigurationsdatei lesen und prüfen
│  ├─ configFile.ts            Konfigurationsdatei (JSON, JSONC, YAML) laden
│  ├─ tenantConfig.ts          Einstellungen des Tenant-Dienstes übernehmen
│  ├─ appearance.ts            Farben und Schrift des Gastgebers als CSS-Variablen
│  ├─ handle.ts                CalendarHandle für die Steuerung von außen
│  ├─ eventCallbacks.ts        onEventCreate/Update/Delete um das EventRepository legen
│  ├─ linkParam.ts             Startansicht aus dem Query der Gastgeberseite lesen (ältere Links)
│  ├─ version.ts               VERSION
│  └─ config.ts                CalendarProps
├─ i18n/                       Sprache und Region
│  ├─ messages/                en/ und de/ je Bereich, fr, es, it, nl, pl, pt je eine Datei; Englisch definiert den Typ, index.ts lädt nach und führt zusammen
│  ├─ I18nProvider.tsx         Wählt die Sprache (Nutzer > Gastgeber > Browser > en-US), setzt lang an der Wurzel
│  ├─ useI18n.ts               m, format, weekInfo, locale
│  ├─ format.ts                Datum, Uhrzeit, Wochentage und Listen je Locale (Intl)
│  ├─ weekInfo.ts              Erster Wochentag und Zählweise der Wochen
│  ├─ locale.ts                Unterstützte Sprachen, Auswahl und Rückfall
│  └─ errorMessage.ts          Fehler-Codes in Text übersetzen
├─ context/
│  ├─ HostContext.ts           Vorgaben des Gastgebers: features, views, theme, initialView, timeZone
│  ├─ HostBridge.ts            Verbindung zum CalendarHandle (Zustand melden, Befehle annehmen)
│  ├─ hostLink.ts              Link auf einen Pfad des Widgets über die Gastgeberseite (öffentliche Links, Buchungsseiten, Rückkehr nach OAuth)
│  ├─ TimeZoneContext.ts       Anzeige-Zeitzone: Einstellung, sonst Host, sonst System
│  └─ RootElementContext.ts    Wurzel-Element des Widgets (Theme, Modals, Tasten, Breakpoints)
├─ router.tsx                  Routen und createCalendarRouter (memory oder browser): /, /settings, /calendars/new, /login, …
├─ pages/
│  ├─ CalendarPage.tsx         Kalender mit Startansicht, Kontomenü (ohne Anmeldefunktion Einstellungen im Kalendermenü), Bestätigungsleiste und Übernahme-Abfrage
│  ├─ calendar/                Hooks der Kalenderseite: Menü, Link-Parameter, Rechte für Termine, Aufgaben-Einrichtung
│  ├─ RespondPage.tsx          Antwort aus dem Link einer Einladungs-E-Mail speichern und ändern (ohne Anmeldung)
│  ├─ BookingPage.tsx          Öffentliche Buchungsseite /book/:token: freie Zeiten, Name, E-Mail, Notiz (ohne Anmeldung)
│  ├─ BookingLinkPage.tsx      Buchung aus den E-Mail-Links bestätigen und absagen (ohne Anmeldung)
│  ├─ SharedCalendarPage.tsx   Öffentlicher Link auf einen Kalender (nur lesen)
│  ├─ SettingsPage.tsx         Einstellungen in Tabs, gruppiert (Kalender: Kalender, Teilen, Verbindungen, Einladungen; Persönlich: Allgemein, Darstellung, Planung, Vorlagen, Benachrichtigungen; Konto: Konto, Sicherheit, Daten), ab 900 px als Liste links
│  └─ useCanSetAbsence.ts      Ob Kalendermenü und Einstellungen die Abwesenheit anbieten (Feature verfügbar und mindestens ein Team)
├─ main.tsx                    Einstieg der Website: <Calendar routing="browser" /> mit Werten aus der .env
├─ env.d.ts                    Typen der Umgebungsvariablen
├─ config/
│  ├─ defaults.ts              CalendarConfig, Standardwerte und erlaubte Werte (auch für vite.config.ts, von lib/ weitergegeben)
│  ├─ parseEnv.ts              Umgebungsvariablen lesen und prüfen (auch in vite.config.ts)
│  ├─ env.ts                   Geprüfte .env-Werte für die Website (nur main.tsx)
│  ├─ calendars.ts             ID des persönlichen Kalenders
│  └─ routes.ts                Pfade, Token-Parameter und sichere Weiterleitung nach dem Login
├─ assets/
│  ├─ css/                     Styles, je Bereich eine Datei (z. B. calendars.css), Reihenfolge in lib/styleSheets.ts
│  │  └─ lazy/                 Regeln, die nur bei Bedarf geladener Code braucht (gleiche Dateinamen)
│  └─ imgs/
├─ components/                 Featureübergreifende Bausteine
│  ├─ Button.tsx               Button und ButtonLink mit Varianten (primary, secondary, outline, danger, success),
│  │                           volle Breite und Ladezustand (pendingLabel); AnchorButton und ExternalButtonLink
│  │                           für Links im Button-Stil
│  ├─ TextButton.tsx           Schaltfläche als Text: link (Akzentfarbe), subtle (klein, gedämpft), danger
│  ├─ AddChip.tsx              Gestrichelter Chip „+ Hinzufügen“
│  ├─ MoreButton.tsx           „+N weitere“ in Monats- und Wochenansicht
│  ├─ FileButton.tsx           Dateiauswahl im Button-Stil
│  ├─ IconLink.tsx             Symbol-Link in neuem Tab (Karte, Link öffnen)
│  ├─ ExternalLink.tsx         Link in neuem Tab mit rel="noopener noreferrer"
│  ├─ LinkField.tsx            Link zum Kopieren und Öffnen
│  ├─ RenamableRow.tsx         Listenzeile mit Umbenennen und Löschen
│  ├─ SettingCard.tsx          Karte in den Einstellungen mit Farbe, Titel und Zusatzzeilen
│  ├─ Input.tsx                Grundbausteine Input, TextArea, Select, Checkbox, Radio und FileInput mit den
│  │                           gemeinsamen Klassen; alle Felder bauen darauf auf
│  ├─ Form.tsx                 Formular mit einheitlichem Aufbau (noValidate, formSection)
│  ├─ Modal.tsx                Fenster (<dialog>), per Portal direkt in <body>; löst ein Fenster ein anderes
│  │                           im selben Render ab, erscheint es ohne Einblend-Animation (data-handoff)
│  ├─ FormField.tsx            Beschriftung + Feld + Fehlermeldung (label oder fieldset)
│  ├─ SelectField.tsx          Auswahlfeld aus Optionsliste
│  ├─ NumberField.tsx          Ganzzahl mit Einheit
│  ├─ DateTimeField.tsx        Datum + Uhrzeit in einer Zeile
│  ├─ DateInput.tsx            Datums- und Zeitfeld: nativ auf Touch-Geräten und bei gleicher Sprache, sonst Textfeld im Format des Kalenders
│  ├─ MonthPicker.tsx          Monatsauswahl als Popover zum Datumsfeld
│  ├─ MiniMonth.tsx            Kleiner Monat für Jahresansicht, Kalender-Vorschau, Datumssprung und Monatsauswahl
│  ├─ MonthGrid.tsx            Raster der Tage eines Monats
│  ├─ ChoiceChip.tsx           Runder Auswahl-Chip (Radio oder Checkbox)
│  ├─ IconButton.tsx           Symbol-Schaltfläche
│  ├─ AnchoredPopover.tsx      Popover an der Mausposition (Schnelleingabe, Vorschau) mit Fokusrückgabe
│  ├─ SegmentedControl.tsx     Umschalter mit mehreren Optionen
│  ├─ SegmentedField.tsx       Umschalter mit Beschriftung als Formularfeld
│  ├─ Tabs.tsx                 Tabs mit Inhalt (role=tablist/tabpanel, Pfeiltasten)
│  ├─ Switch.tsx               Ein/Aus-Schalter (Checkbox mit role=switch)
│  ├─ Stepper.tsx              Fortschritt in Schritten, erledigte Schritte anklickbar
│  ├─ TextField.tsx            Textfeld mit Beschriftung und Fehler, UrlField mit den Vorgaben für Adressen
│  ├─ PasswordField.tsx        Passwortfeld mit „Anzeigen“
│  ├─ StatusMessage.tsx        Fehler- (role="alert") und Erfolgsmeldung (role="status"), ActionFeedback für beides
│  ├─ PageLayout.tsx           Eigene Seite mit „Zum Kalender“ und Titel, als Karte (Anmeldung) oder volle Breite (Einstellungen)
│  ├─ PageSection.tsx          Abschnitt mit Überschrift und Erklärung links, Inhalt rechts, optional als Gefahrenbereich
│  ├─ ConfirmModal.tsx         Bestätigung einer gefährlichen Aktion, schließt sich nach Erfolg selbst
│  ├─ FormActions.tsx          Abbrechen und Absenden am Formularende, Standard „Speichern“
│  ├─ AsyncSwitch.tsx          Schalter, der eine asynchrone Aktion auslöst, mit Sperre und Fehlermeldung
│  ├─ CopyButton.tsx           In die Zwischenablage kopieren, zeigt „Kopiert“ bis sich der Wert ändert
│  ├─ ItemList.tsx             Liste oder Leer-Hinweis
│  ├─ LimitedAdd.tsx           Formular zum Hinzufügen oder Hinweis „Höchstzahl erreicht“
│  ├─ ManagedListSection.tsx   Abschnitt mit Liste, Hinzufügen bis zur Höchstzahl und Entfernen mit Bestätigung
│  └─ Icons.tsx                SVG-Symbole
│
│                              Schaltflächen, Links und Eingabefelder kommen immer aus diesen Bausteinen.
│                              Ein eigenes <button> steht nur dort, wo das Element selbst der Baustein ist,
│                              etwa ein Termin im Raster, ein Tag im Mini-Monat oder ein Menüeintrag.
├─ hooks/                      Featureübergreifende Hooks
│  ├─ useKeyboardShortcuts.ts  Tastenkürzel des Kalenders (Tasten in features/calendar/hooks/useCalendarShortcuts.ts)
│  ├─ useAsyncAction.ts        Asynchrone Aktion mit Ladezustand, Erfolg und Fehlermeldung
│  ├─ useAsyncResource.ts      Daten laden, neu laden, Abbruch bei Wechsel, apply() übernimmt das Ergebnis einer Änderung
│  ├─ useForm.ts               Ganzes Formular: Werte, Prüfung, Vorbereiten, Absenden mit Lade-, Erfolgs- und Fehlerzustand
│  ├─ useFormState.ts          Formularwerte, Fehler je Feld, `bind(name)` für value/error/onChange, Prüfung beim Absenden, Zurücksetzen
│  ├─ useNamedItems.ts         Liste benannter Einträge laden, anlegen, umbenennen, löschen (Kategorien, Vorlagen)
│  ├─ useRenamableRows.ts      Zustand einer Liste mit Umbenennen und Löschen, passend zu RenamableRow
│  ├─ useConfirm.ts            Ziel einer Bestätigung merken (ask/close), passend zu ConfirmModal
│  ├─ useActionError.ts        Fehler einer Aktion als Meldung, attempt(action) leert und setzt ihn
│  ├─ useLocationUrl.ts        Kartenlink zu einem Ort
│  ├─ useLinkedPath.ts         Ansicht aus einem Link hinter dem # öffnen (E-Mails, öffentliche Links)
│  ├─ useLinkToken.ts          Token eines Links lesen und aus der Adresszeile entfernen
│  ├─ useUrlResult.ts          Ergebnis aus der Adresse lesen und entfernen (z. B. nach Google oder Microsoft)
│  ├─ useOAuthRedirect.ts      Zur Seite eines Anbieters weiterleiten, mit Rückkehradresse über buildHostLink
│  └─ useRequiredContext.ts    Context lesen und Fehler werfen, wenn der Provider fehlt
├─ domain/                     Fachliches Modell ohne React und ohne Features, von allen Features genutzt
│  ├─ event.ts                 Termin-Typen, Farben, Validierung, Vorkommen eines Termins
│  ├─ recurrence.ts            Wiederholungsregeln, Berechnung der Vorkommen
│  ├─ rrule.ts                 RRULE lesen und schreiben
│  ├─ ical.ts                  .ics-Dateien des Kalenders schreiben und einlesen
│  ├─ icalEvent.ts             Ein VEVENT lesen und schreiben (auch für Backends)
│  ├─ icalText.ts              Bausteine von iCalendar: Komponenten, Texte, Zeiten, Dauern, RRULE; vtimezone.ts die Zeitzonen dazu
│  ├─ eventLimits.ts           Grenzwerte eines Termins (Längen, Anzahl)
│  ├─ category.ts              Kategorien und Kategorie-Filter
│  ├─ eventChange.ts           Änderungen eines Termins für Verlauf und Benachrichtigungen
│  ├─ overlap.ts               Überschneidungen mit anderen Terminen
│  ├─ calendarView.ts          Ansichten Tag, Woche, Monat, Jahr, Agenda, Aufgaben
│  ├─ holidays.ts              Feiertags-Region auflösen (Einstellung, Host, Sprache), Antworten des Backends prüfen
│  ├─ location.ts              Ort eines Termins als Kartenlink
│  ├─ preferences.ts           Einstellungen: Typen, Standardwerte, Prüfung, Startansicht
│  └─ absence.ts               Abwesenheit: Ende berechnen, Zeitpunkte prüfen, Antworten lesen
├─ utils/                      Allgemeine Hilfen ohne Fachwissen
│  ├─ api.ts                   API-Client (fetch mit JSON, Query, Token, Timeout, Abbruch)
│  ├─ apiError.ts, appError.ts Fehler des API-Clients und der App mit Fehler-Codes
│  ├─ classNames.ts            CSS-Klassen zusammensetzen
│  ├─ dom.ts, popover.ts       Klick-Handler ohne Weitergabe, Position von Popovers
│  ├─ color.ts                 Hex-Farben, lesbare Schriftfarbe
│  ├─ date.ts, timeZone.ts     Datums- und Zeitfunktionen, Zeitzonen
│  ├─ timestamp.ts             Zeitstempel prüfen
│  ├─ number.ts                Ganzzahl-Prüfung mit Bereich
│  ├─ object.ts                Felder übernehmen, Wert aus fester Liste prüfen (isOneOf)
│  ├─ parse.ts                 Antworten prüfen: isRecord/asRecord, textOrEmpty/textOrNull/filledTextOrNull, parseList, requireValue
│  ├─ list.ts                  Listen per id ändern (replaceById, upsertById, removeById), compact für bedingte Einträge
│  ├─ download.ts              Datei im Browser speichern (saveBlob)
│  ├─ localStorageValue.ts     Ein Wert im localStorage, localStorageList.ts eine Liste
│  ├─ liveSocket.ts            WebSocket für Live-Änderungen mit Wiederverbindung
│  ├─ logoutHooks.ts           Aufräumen beim Abmelden
│  ├─ oauth.ts                 Google und Microsoft: Anbieterliste, Anmeldeadresse prüfen, Namen der Ergebnis-Parameter
│  └─ validation.ts            Fehler je Feld, gemeinsame Prüfung „gibt es Fehler?“, E-Mail prüfen
└─ features/
   ├─ calendar/                Anzeige: Tag, Woche, Monat, Jahr
   │  │                        constants/views.ts beschreibt jede Ansicht einmal (Zeitraum, Schritt, Titel),
   │  │                        hooks/useCalendarView.ts steuert Ansicht und Datum
   │  │                        hooks/useEventEditor.ts den Termindialog (neu, bearbeiten, per Link geöffnet, fremde Änderungen),
   │  │                        hooks/useUndo.ts das Rückgängig-Angebot, utils/editorAccess.ts was im Dialog erlaubt ist,
   │  │                        hooks/useCalendarShortcuts.ts die Tastenkürzel, hooks/useTaskPlacement.tsx das Einplanen
   │  │                        aus der Aufgabenleiste, hooks/useCalendarTasks.ts Aufgaben und verfügbare Ansichten,
   │  │                        hooks/useCalendarTour.ts die Einführung
   │  ├─ components/
   │  ├─ constants/
   │  ├─ hooks/
   │  ├─ types/
   │  └─ utils/                Aufteilung mehrtägiger Termine, sichtbare Höhe, überlappende Termine,
   │                           gemeinsame Attribute von Terminblock und Termin-Chip
   ├─ events/                  Termine anlegen, bearbeiten, löschen
   │  ├─ components/           EventModal, DeleteEventModal, ColorPicker, RecurrenceFields, RecurrenceScopeModal, ScopeButtons, CustomColorSettings,
   │  │                        TimeZoneField, ReminderField, AttendeesField, LinksField
   │  ├─ constants/            Farben, Bezeichnungen der Bearbeitungsbereiche
   │  ├─ hooks/                useEvents, useCustomColors, useOverlapQuery (verzögerte Prüfung auf Überschneidungen)
   │  ├─ types/
   │  └─ utils/                Serien-Aktionen gegen das Repository, Auswahl der Bereiche, iCalendar-Import (icalExchange)
   ├─ reminders/               Erinnerungen planen und anzeigen, solange das Widget offen ist (hooks/useReminders, components/ReminderNotices,
   │                           utils/reminders: fällige Erinnerungen, utils/browserNotifications: Erlaubnis für Browser-Benachrichtigungen)
   ├─ attachments/             Anhänge: Repository, AttachmentsField, Typen und Prüfung
   ├─ bookings/                Buchungsseiten: Repository (lazy geladen), BookingPagesSection, BookingPageForm, Wochenzeiten und freie Zeiten (utils/booking)
   ├─ polls/                   Terminumfragen: Repository (lazy geladen), PollsModal mit PollForm und PollDetails (lazy), Auswertung und gemerkte Antworten (utils/poll)
   ├─ timeStats/               Zeitauswertung: TimeStatsModal (lazy), Summen nach Kalender, Kategorie, Tag und Monat (utils/timeStats)
   ├─ absence/                 Abwesenheit: Provider, Einstellungen, Banner, RemoteAbsenceRepository
   ├─ hostEvents/              Host-Termine: RemoteHostEventRepository, HostEventsProvider, HostEventsSettings, schreibgeschützte Quelle (utils/hostEvents)
   ├─ caldav/                  CalDAV: Server-Konten und App-Passwörter, CaldavProvider, CaldavEventRepository (Termine fremder Server)
   ├─ external/                Abonnierte Kalender (iCal-URL): Repository, Einstellungen, Termine als schreibgeschützte Quelle
   ├─ notifications/           Benachrichtigungen im Kalender: Repository, NotificationBell
   ├─ peers/                   Persönlichen Kalender teilen: Freigaben, Anfragen, PeerEventRepository, SharingSection
   ├─ categories/              Kategorien: CategoryField (Termin-Dialog), CategoryFilterModal, CategoriesSection (Einstellungen), useCategories
   ├─ chat/                    Chat zu Terminen: ChatPanel, ChatProvider (Ungelesen-Zähler), UnreadBadge, useChatMessages
   ├─ freebusy/                Gemeinsame Zeit finden: Repository, Slot-Suche, FindTimeModal, FreeBusySettings
   ├─ push/                    Push: Repository, Geräte-Abonnement, PushSettings, PushSync
   ├─ pwa/                     Installieren als App: installPrompt, AppInstallSettings
   ├─ tasks/                   Aufgaben: Typen, Repositories (lokal und REST), TasksProvider, TaskModal, TasksView, DayTasks, Planer (taskPlanner, workingTimeLaw, TaskPlanModal, TaskPlanningSettings)
   ├─ holidays/                Feiertage: useHolidays (Region auflösen, Quelle wählen), HolidaySettings, Bibliothek date-holidays (lazy)
   ├─ storage/                 Datenspeicherung
   │  ├─ components/           LocalImportPrompt (lazy): lokale Termine, Aufgaben und Vorlagen ins Konto übernehmen
   │  ├─ context/              StorageContext, StorageProvider (inkl. version/invalidate zum Neuladen)
   │  ├─ hooks/                useStorage, useColorRepository, usePreferencesRepository
   │  ├─ types/                storage.ts: alle Repository-Schnittstellen (Vertrag der Daten-Adapter)
   │  └─ utils/                importLocalData (lokale Daten ins Konto übernehmen, mit Fortschritt), localSettings (geänderte Einstellungen mitnehmen)
   ├─ calendars/               Kalenderauswahl (persönlich und Teams), vorbereitet für den Team-Modus
   │  ├─ components/           CalendarSwitcher (Button und Fenster), ActiveCalendarIndicator (Plakette im Kopf),
   │  │                        CalendarPreview (Monatsvorschau), InvitationList (offene Einladungen),
   │  │  ├─ settings/          CalendarSettingsPage mit Allgemein, Mitglieder, Einladungen, Import & Export (mit Abo-Link), Gefahrenbereich
   │  │                        CalendarSettings (Liste in den Einstellungen, Verlassen)
   │  │  └─ create/            CreateCalendarPage mit den Schritten Details, Farbe, Mitglieder, Überprüfen
   │  ├─ constants/            Persönlicher Kalender, Rangfolge der Rollen (Bezeichnungen in i18n)
   │  ├─ context/              CalendarsProvider (lädt Kalender und Einladungen, aktiver Kalender, verlassen), liegt in App.tsx
   │  ├─ repositories/         LocalCalendarRepository (nur „Persönlich“), RemoteCalendarRepository (API)
   │  ├─ hooks/                useCalendars, useTeam (Mitglieder und Einladungen eines Teams)
   │  ├─ types/
   │  └─ utils/                Regeln: persönlich oder Team (`kind`), wer verlassen darf, welche Kalender gerade sichtbar sind
   │                           (`visibleCalendarIds`: im persönlichen Kalender dieser plus alle Teams mit showInPersonal)
   ├─ preferences/             Einstellungen (Farbschema, Startansicht)
   │  ├─ components/           RegionSettings (Sprache, Zeitzonen), AppearanceSettings (Design, Startansicht), NotificationSettings (E-Mails zu Terminen)
   │  ├─ context/              PreferencesProvider (lädt, speichert, setzt data-theme)
   │  └─ hooks/                usePreferences
   └─ authorization/           Anmeldung, Registrierung, Abmeldung, Konto, Passwort, E-Mail
      ├─ components/           LoginPage, RegisterPage, ForgotPasswordPage, ResetPasswordPage, VerifyEmailPage,
      │                        AccountMenu, AuthGate, AuthFields, ContinueLink, ResendVerificationButton,
      │                        EmailVerificationBanner, SocialSignIn
      │  ├─ security/          Zwei-Faktor, Sitzungen, SignInMethodsSection, ReauthPrompt, StepUp*
      │  └─ account/           AccountSettings mit Profil, E-Mail, Passwort, Konto löschen
      ├─ context/              AuthContext, AuthProvider (Sitzung und alle Konto-Aktionen)
      ├─ hooks/                useAuth, useRedirectTarget, useStepUp
      ├─ repositories/         RemoteAuthRepository (/auth-Endpunkte)
      ├─ types/
      └─ utils/                Prüfung der Formulare, Datenexport, verknüpfte Konten
```

## Schichten

Jede Schicht darf nur „nach unten“ importieren. `npm run lint` prüft das mit `scripts/check-imports.mjs` (auch einzeln: `npm run lint:imports`):

| Schicht | darf nicht importieren |
| --- | --- |
| `utils/` | `domain`, `context`, `components`, `features`, `data`, `pages`, `lib` |
| `domain/` | `context`, `components`, `features`, `data`, `pages`, `lib` |
| `components/`, `hooks/` | `features`, `data`, `pages`, `lib` |
| `features/` | `pages`, `lib` |
| `data/` | `pages`, `lib` |

Zwischen Features gilt zusätzlich: Ein Feature importiert ein anderes nur über dessen `index.ts`. Was ein anderes Feature braucht, wird dort exportiert (Typen mit `export type`). Komponenten, die erst bei Bedarf geladen werden, exportiert das Feature selbst als Lazy-Komponente (z. B. `LazyEventModal`). Muss ein solches Fenster ohne Verzögerung erscheinen, etwa beim Wechsel vom neuen Termin zur neuen Aufgabe, baut das Feature es mit `preloadableLazy` aus `utils/preloadableLazy.ts` und exportiert zusätzlich die passende `preload…`-Funktion. Nach dem Vorladen rendert die Komponente direkt statt über `Suspense`, sonst blendet React sie erst rund 300 ms später ein. Alle anderen Lazy-Komponenten entstehen mit `lazyComponent` aus `utils/lazyComponent.ts`; `lazy` direkt aus React verbietet ESLint, weil nur diese beiden Hilfen auch die verzögerten Stile abwarten.

## Verzögert geladene Stile

CSS-Regeln, die nur bei Bedarf geladener Code braucht, liegen in `assets/css/lazy/` unter demselben Dateinamen wie ihr Bereich (z. B. `lazy/tasks.css` neben `tasks.css`) und zählen so nicht zum Start-Bundle. Sie gelten direkt nach den Regeln ihrer Datei, also nach allen Regeln von `tasks.css` und vor `chat.css`. Überschreibt eine Startregel weiter unten in derselben Datei eine verzögerte Regel, muss die verzögerte Regel in der Startdatei bleiben und bekommt davor `/* initial: <Grund> */`.

`npm run build:lib` prüft das am Ende mit `scripts/check-lazy-styles.mjs` (auch einzeln: `npm run check:styles`): Eine Regel gilt als verzögert, wenn jeder ihrer Selektoren eine Klasse enthält, die im Quelltext des Start-Bundles nicht vorkommt (auch nicht als zusammengesetzter Name wie `color-${…}`). Steht eine solche Regel ohne Markierung in einer Startdatei oder eine Startregel in `lazy/`, schlägt der Build fehl. Eine neue Datei in `lazy/` gehört in `lazy/index.ts`, `LAZY_STYLE_NAMES` und `lib/styleSheets.ts`.

## Regeln

- Jedes Feature ist nach `components`, `hooks`, `repositories`, `types`, `utils`, `constants` usw. aufgeteilt. Repositories liegen bei ihrem Feature, ihre Schnittstellen zentral in `features/storage/types/storage.ts`.
- Fachliche Typen und Regeln, die mehrere Features brauchen (Termin, Wiederholung, Kategorie, Einstellungen …), liegen in `domain/`. Allgemeine Hilfen ohne Fachwissen in `utils/`. Props-Typen bleiben bei ihrer Komponente.
- `calendar` zeigt nur an und kennt die Speicherung nicht. `events` enthält die Termin-Logik, `storage` den Zugang zu den Repositories.
- Große Komponenten werden in Hooks (Zustand und Aktionen) und Teil-Komponenten (Formularbereiche) zerlegt, z. B. `Calendar` mit `useCalendarOccurrences`, `useEventActions`, `usePlanPreview`, `useCalendarController` und `CalendarEventEditor`, `EventModal` mit `useEventForm`, `EventGeneralFields` und `EventDetailsFields`.
- Schaltflächen immer über `Button`/`ButtonLink`, Formulare über `useForm` + `Form`, Meldungen über `ActionFeedback`. Keine eigenen `button`-Klassen oder Lade-Texte von Hand.
- Context-Hooks nutzen `useRequiredContext`.
- Keine Doppelungen: Was an mehr als einer Stelle gebraucht wird, liegt einmal in `components/`, `hooks/`, `domain/` oder `utils/` bzw. im `utils/`-Ordner des Features. Formularfelder werden aus `FormField` und den darauf aufbauenden Feldern zusammengesetzt, Formularenden aus `FormActions`, Listen mit Leer-Hinweis aus `ItemList`, Antworten des Backends mit den Hilfen aus `utils/parse.ts` geprüft, Datumswerte nur über `utils/date.ts` geprüft und berechnet, iCalendar nur über `domain/icalText.ts` und `domain/icalEvent.ts` gelesen und geschrieben (das Test-Backend nutzt denselben Code über `@calverdo/calendar/ical`), Backend-Aufrufe nur über den API-Client aus `utils/api.ts`.
- Farben für Hell- und Dunkelmodus stehen nur einmal in `variables.css` und nutzen `light-dark()`. Terminfarben werden ausschließlich über `--event-color` und `--event-text` gesetzt, egal ob Standard- oder eigene Farbe.

---

[← Zurück](09-data-storage.md) · [Inhalt](../../DEVELOPMENT.md) · [Weiter →](11-known-limitations.md)
