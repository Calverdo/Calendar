# Changelog

All notable changes to `@calverdo/calendar` (up to 3.3.1 published as `@rokoyfa/calendar`). Versions follow [Semantic Versioning](https://semver.org/). From 1.0 on, breaking changes to props, attributes, DOM events, exported types, the data adapter and the REST contract only come with a new major version.

## 4.2.0 – 2026-12-27

### Security

- **Links from emails no longer send their token to a server.** They now carry the page after the `#`: `https://your-page.example/calendar#calendarPath=%2Freset-password%3Ftoken%3D…`. Browsers keep that part to themselves, so the token of a password reset, a confirmation, an answer or a booking stays out of the logs of your website. The calendar removes it from the address bar right after reading it. Links to public calendars, booking pages and polls that the calendar creates with `routing: memory` use the same form.
- **A new app password for CalDAV needs the account password.** Accounts without a password confirm with Google or Microsoft. Before, someone with access to an open session could create a password that keeps working after the session ends.

### Changed

- Links after the `#` work with both kinds of `routing` and while the calendar is already open. Links in the older form `?calendarPath=…` keep working with `routing: memory`, and `/reset-password?token=…` with `routing: browser`.
- After confirming with Google or Microsoft, a calendar inside another page returns to the settings instead of the calendar.

### For your own backend

- REST contract 3.11: `POST /auth/app-passwords` takes `password` like the other sensitive changes and answers `403` with `wrongPassword` or `reauthRequired`. The calendar always sends it; please check it. Point the links in your emails and push notifications at the new form once your pages use 4.2.0 or newer.
- For own data adapters: `create` of `AppPasswordRepository` gets the confirmation as its second parameter.

## 4.1.1 – 2026-12-27

### Security

- **A prepared `.ics` file could freeze the calendar.** An extremely long attendee address kept the reader busy for minutes: in the browser when importing or showing a subscribed calendar, and on your server if you use `@calverdo/calendar/ical` there. Such addresses are now skipped at once. If your backend uses this package, please update it.

### Changed

- The backend guide and the REST contract (3.10.1) name more rules for a safe backend: errors of WebSockets, the exact media type of a body, IPv6 networks in rate limits, tokens in logs, limits for CalDAV requests, and email addresses that are not confirmed yet. `excludedDates` holds at most 5000 dates. Nothing changes for the component.

## 4.1.0 – 2026-12-27

### Fixed

- **Importing a file no longer sends invitations.** Attendees of the imported events used to get an email for each of them, also for past ones. The same goes for events from the browser that move into the account on the first sign-in. The import says so in the settings. Your backend has to support it: `POST /events` and `PUT /events/{eventId}` carry `notify: false` (REST contract 3.10). Backends that do not know the field send as before.

### Added

- For own data adapters: `create` and `update` of `EventRepository` get `EventSaveOptions` with `notify` as their last parameter. Adapters without it keep working.

## 4.0.0 – 2026-12-27

### Changed

- **New license: LGPL-3.0 with the LGPL-3.0 linking exception** (`LGPL-3.0-only WITH LGPL-3.0-linking-exception`) instead of MIT. Embedding the calendar stays free, also on commercial pages, and your own page, app and backend stay yours: nothing around the calendar has to be published. Whoever passes on a changed calendar has to offer the source code of that changed calendar under the same license. See "License" in the README. Versions up to 3.10.1 stay available under MIT.

Nothing else changes. Options, events, types and the REST contract are the same as in 3.10.1. To update, replace `@3` with `@4` in the address of the script, or run `npm install @calverdo/calendar@4`.

### Added

- The built files start with a license comment, and `THIRD-PARTY-LICENSES.md` next to them lists the licenses of the packages inside.

## 3.10.1 – 2026-12-27

### Changed

- The backend guide and the REST contract say how to count wrong passwords and two-factor codes: per account over all sign-ins, and before checking them. `POST /auth/login/two-factor` answers `429` with `tooManyLoginAttempts` after 5 wrong codes. The calendar already shows this message, nothing changes for the component.
- They also say how to limit registrations, password resets and invitations by email (`429` with `rateLimited`), and that only accounts with a confirmed address may invite people (`403` with `emailNotVerified`).

### Fixed

- Long words in the title of a booking page or poll ran out of the box.

## 3.10.0 – 2026-12-23

### Added

- **`@calverdo/calendar/ical` for backends.** The calendar's own code for iCalendar files, recurrences and time zones, without React or browser code, also for Node: read and write `VEVENT`, `RRULE` and `VTIMEZONE`, expand a series and convert wall times. With it a backend reads and calculates events exactly like the calendar does. See the guide, "Writing your own backend".

### Fixed

- Importing files and subscribing to calendars from Outlook: time zones that the file only defines itself (`X-LIC-LOCATION`) are recognized. Such events used to lose their time zone.
- Events with an impossible date or time (such as February 31 or 25:61) are skipped when importing instead of moving to another day.
- Changing an event of a connected CalDAV calendar wrote its visibility (`CLASS`) twice. A finer level such as `CONFIDENTIAL` is kept as long as the visibility does not change.

## 3.9.1 – 2026-12-23

### Changed

- **Save stays in sight.** In long dialogs the buttons stick to the bottom instead of sitting below the visible part, most of all on phones.
- New events start at the next full hour instead of the one that already began.
- When the configuration cannot be loaded, the calendar offers to try again.
- Opening an invitation from a notification or email shows the answer right away.
- Bigger touch targets for the views, the arrows, the menu, close buttons and links.

### Fixed

- Safari on iPhone and iPad zoomed in when a field got the focus.
- Headings in the agenda and the task view skipped a level for screen readers; the name of the active calendar has enough contrast on hover.
- On phones the finished steps of a new calendar had no name for screen readers.
- Guide: types with `|` were cut off in the tables.

## 3.9.0 – 2026-12-23

### Upgrading from 3.8

- The REST contract is version 3.9 with one new endpoint: `POST /auth/me/email`. `POST /auth/verify-email` also accepts the token of that email. Without it, changing the address shows an error; everything else works as before.
- Public links should no longer show who booked: events from booking pages appear with the title of the page only.

### Added

- **Change the email address** in Settings › Account: confirmed with the password and a link sent to the new address.
- **Settings without an account.** Visitors who use the calendar without signing in now have settings, import and export and the trash. Links to account pages lead to the sign-in and back.
- **Answer from the preview.** Yes, maybe or no right in the preview of an event, without opening the dialog.

### Changed

- The end of an event follows when the start time changes; the duration stays the same.
- New events start with the colour of their calendar, also when another calendar is chosen in the dialog.
- Someone who finished the tour before signing in does not see it again afterwards.

### Fixed

- Team members without the right to change an event got an editable dialog that failed on saving. They now see the details and can still answer, chat and set their own reminder.
- The badge for unread chat messages sat in the page corner in the agenda view.
- On narrow phones the start view setting was cut off.

## 3.8.0 – 2026-12-22

### Upgrading from 3.7

- The REST contract is version 3.8 with one new, optional endpoint: `POST /events/batch`. Without it nothing changes for your backend. Custom data adapters may add `events.batch`.

### Added

- **Series are saved in one step.** Changing or deleting "this and following" or "all", and undoing it, sends one `POST /events/batch`. Either everything is saved or nothing, so an interrupted connection no longer leaves a series half changed. Local mode works the same way. Connected CalDAV calendars still change step by step.
- **`storageName` / `storage-name`.** Gives a local calendar its own browser storage, for several calendars on one website.
- **Settings move into the account.** When local data is moved into the account after sign-in, changed settings such as theme, start view, language or time zone come along. Settings the account already changed stay as they are.

### Changed

- **Date and time fields follow the chosen language.** If the calendar's language differs from the browser's, dates and times are shown and typed in the format of the calendar, with a month picker in its language. Short input such as `3/5`, `930` or `9:30 pm` is understood. Touch devices keep their own picker.

### Fixed

- Removing the recurrence of a series with moved occurrences no longer fails with `seriesHasDetached`.
- The contract is clear about suspended tenants: they answer `403` with `tenantUnavailable`, so visitors see "not available right now" instead of a configuration error. `unknownTenant` is only for unknown or deleted ids.
- The button that shows the password on the sign-in pages is large enough to tap (WCAG 2.2).

## 3.7.0 – 2026-12-18

### Added

- **`ROUTE_PATTERNS`.** With `routing="browser"` the calendar has its own addresses (`/settings`, `/book/:token`, …). `import { ROUTE_PATTERNS } from '@calverdo/calendar/routes'` lists them as patterns, so a server can answer exactly these with the calendar page and everything else with a real 404 page instead of the calendar. The entry point has no browser code and also loads in Node, for example in a build script.

## 3.6.0 – 2026-12-16

### Upgrading from 3.5

- The REST contract is version 3.6. `theme` in the preferences may also be `black`. A backend that checks the value needs to accept it; with an older backend, choosing "Black" fails with a message and nothing else changes.

### Added

- **Black theme.** Next to light and dark there is a pure black theme for OLED screens, in the settings and as `theme="black"` / `theme: 'black'` for the host. Custom colours of the host still apply.

### Changed

- **Sign-in pages.** Sign-in, sign-up, password reset and email confirmation use an open layout without a card, with framed input fields and buttons with small rounded corners. The accent colour and the radius of the host still apply.

## 3.5.2 – 2026-12-15

### Fixed

- **REST contract.** `GET /host-events` referenced a schema `Event` that does not exist; it returns `CalendarEvent` items. `npm run lint` now checks that every `$ref` in `api/openapi.yaml` resolves.

## 3.5.1 – 2026-12-15

### Changed

- **Powered by the operator.** When the backend names an operator (`GET /provider`), the calendar shows "Powered by {name}" with the operator's logo below the legal links: in the menu, on the sign-in and sign-up pages and on public pages such as booking pages and polls. It links to the operator's about page and replaces the link "About {name}" of 3.5.0. `GET /provider` may return the `logo` as a `data:` image; it also shows when the operator has no own legal links next to the host's. Nothing shows without an operator, so local mode and own backends are unchanged.

## 3.5.0 – 2026-12-15

### Upgrading from 3.4

- The REST contract is version 3.5. `GET /provider` may return an optional `aboutUrl`; nothing else changes, a backend without it works as before.

### Added

- **About the operator.** `GET /provider` may return an `aboutUrl`. The calendar then links it as "About {name}" below the legal links, in the menu and on the sign-in pages, also on the pages of hosts.

## 3.4.0 – 2026-12-14

### Upgrading from 3.3

- **The package is now `@calverdo/calendar`.** Install it with `npm install @calverdo/calendar`, import from `@calverdo/calendar` and load the script from `https://cdn.jsdelivr.net/npm/@calverdo/calendar@3/dist-lib/cdn/calendar-widget.js`. Nothing else changes. `@rokoyfa/calendar` stays installable up to 3.3.1 but gets no further versions.
- The new feature `resources` is on by default and needs `GET /resources`, `POST /resources/occupancy`, `GET /resource-requests`, `POST /resource-requests/decide`, the team routes `/teams/{teamId}/resource-types` and `/teams/{teamId}/resources`, `resources` in `POST /events` and `PUT /events/:id` and in the returned events, `resourceIds` in the booking page settings, the notification kinds `resourceRequested`, `resourceConfirmed` and `resourceDeclined` and the error codes `resourceNotFound`, `resourceTypeNotFound`, `resourceTypeInUse`, `resourceConflict`, `resourceUnavailable`, `resourceApprovalOnBookingPage`, `resourceRequestNotFound`, `resourceTeamMismatch`, `tooManyResourceTypes` and `tooManyResources`, `bookableTeamIds` and `bookablePersonally` on every resource for the calendars it can be booked in, and `personalBooking` on host resources. A backend without the endpoints shows no field, no menu entry and no settings tab. The host API (`/host/resource-types`, `/host/resources`, `/host/resource-requests`) is only needed for resources of the host.
- The REST contract is version 3.4.
- `CalendarEvent` and `EventInput` gain an optional `resources`, `BookingPageSettings` a `resourceIds`, `DataRepositories` an optional `resources` repository (filled by `restDataSource`).

### Added

- **Resources** (feature `resources`): rooms, vehicles, devices or anything else, defined by types with own fields. Teams manage them in the settings of the team calendar, the host with the API key for all teams or chosen ones. Team resources are booked in the calendars of their team only; the personal calendar books host resources that the host allows for personal booking (`personalBooking`). Each resource has a capacity, a buffer before and after bookings, optional bookable hours and optionally needs a confirmation by a manager or the host. The event dialog books them with a live free or booked state, conflicts are refused with the resource and day named, the preview shows the booking state, **Find a time** respects them, booking pages can book them with every booking, and **Resource bookings** in the calendar menu (shortcut `O`) or the calendar symbol next to a resource in the event dialog hides the own events and shows when the resource is booked; clicking a free time books it or takes the time for the event. Others only see that a resource is booked (see section 40 of the developer guide)

### Fixed

- Events of connected Google, Microsoft and CalDAV accounts and of subscribed calendars appeared in every calendar, also in team calendars. They now only appear in the personal calendar

## 3.3.1 – 2026-12-10

### Upgrading from 3.3

- Nothing to do for pages and backends. The REST contract stays version 3.3; it now also states that disconnecting a Google or Microsoft account or deleting the user removes the online meetings of that account from all events.

### Changed

- The README has a reworked **Updating** section with what changes per 3.x version and how to pin a version, and its feature list covers everything up to 3.3

## 3.3.0 – 2026-12-10

### Upgrading from 3.2

- The REST contract is version 3.3. The new feature `meetingLinks` is on by default and needs `meeting` in `POST /events` and `PUT /events/:id` and in the returned events, `meetings` in `GET /caldav-accounts`, `meetings` in `POST /caldav-accounts/oauth` and the error codes `meetingUnsupported`, `meetingScopeMissing` and `meetingFailed`. A backend without them shows no switch. `CalendarEvent` and `EventInput` gain an optional `meeting`, `CaldavAccount` a `meetings` state.

### Added

- **Online meetings** (feature `meetingLinks`): the switch **Add online meeting** in the event dialog creates a Google Meet or Microsoft Teams link with a connected account, only when asked for. The preview and the dialog show a join button, feeds and invitation mails contain the link. Online meetings are enabled per account under Settings › Connections; Teams meetings need a work or school account (see section 39 of the developer guide)
- Events with an online meeting show a camera symbol before the title in all views; screen readers announce the meeting service

## 3.2.0 – 2026-12-10

### Upgrading from 3.1

- With `tenant` and without `apiBaseUrl` the calendar now talks to the public Calverdo backend `https://api.calverdo.com/v3` instead of `/api` on the host page. A page with its own backend for several tenants under `/api` has to set `apiBaseUrl="/api"` (or `api-base-url="/api"`) explicitly.

- The REST contract is version 3.2. The new feature `hostEvents` is on by default and needs `GET /host-events` and the preference `showHostEvents`; without the endpoint the calendar shows no host events and no settings section. The host API (`/host/events`) is only needed to fill them. `DataRepositories` gains an optional `hostEvents` repository, `StoredPreferences` an optional `showHostEvents`.

- The new feature `socialSignIn` is on by default and needs `GET /auth/oauth-providers`, `POST /auth/oauth`, `GET` and `DELETE /auth/identities` and the error codes `oauthAccountExists`, `oauthEmailUnverified`, `oauthNoAccount`, `oauthIdentityTaken`, `tooManyIdentities`, `lastSignInMethod` and `reauthRequired`, and for calendar accounts `providerApiDisabled`. A backend without the endpoints shows no buttons. The return address stays `GET /caldav-accounts/oauth/callback`. Accounts without a password report `hasPassword: false`; for them the password in `DELETE /auth/me`, `POST /auth/me/password` and the two-factor requests is left out, and `challenge` in `POST /auth/login/two-factor` may come as a cookie. `AuthRepository` gains an optional `social`, and `SecurityActions.startTwoFactorSetup` and `renewRecoveryCodes` now take `{ password? }` instead of a string.

### Added

- **Host events** (feature `hostEvents`): events the host announces for all users, for example a livestream or a sales launch, with repetitions, changed and cancelled occurrences, links and color. They appear read-only in the personal calendar, change live, send no notifications and do not count as busy. Users hide them under Settings › General › Events. The host manages them in the dashboard or with an API key over the host API, also by an own `externalId` for bots and automations (see section 37 of the developer guide)
- **Sign-in with Google and Microsoft** (feature `socialSignIn`) on the sign-in and sign-up pages, with **Connect my calendars too** to show the calendars of that account right away. New accounts need no password and no confirmation mail. Accounts are found by the provider account, never by the email address: an existing account with the same address links the provider under Settings › Security after signing in with the password. Accounts without a password set one there, and sensitive changes ask for a fresh sign-in with the provider instead of the password. Two-factor sign-in applies as well (see section 38 of the developer guide)
- **Add to my calendar** for events of host events and subscribed calendars, in the preview, the dialog and with Ctrl+D: opens a new event with the same content in an own calendar, which then gets reminders

### Changed

- The calendar needs no inline scripts or styles; [Embedding](docs/guide/01-embedding.md#content-security-policy) lists the Content-Security-Policy for host pages, and the website sends it.
- A tenant of the public Calverdo backend only needs its id: `<calendar-widget tenant="acme"></calendar-widget>`

### Fixed

- Printing works under a strict Content-Security-Policy: the print view no longer uses inline styles.
- A notification that arrives while the list is loading no longer disappears until the next reload.

## 3.1.0 – 2026-12-04

### Upgrading from 3.0

- The REST contract is version 3.1 (`info.version` in `api/openapi.yaml`). All additions are optional for a backend; nothing changes for a backend that leaves them out.
- The preferences gain `showSecondTimeZone` (default `false`) and `secondTimeZone` (IANA zone, default `UTC`), both optional in `StoredPreferences`. A backend only stores them; without them the second time column stays off.
- The new feature `absence` is on by default (with `teams`) and needs `GET`, `PUT` and `DELETE /absence`, `absence` in `GET /teams/{teamId}/members` and the error code `attendeeAbsent`. While a user is away, the backend sends no push notifications and no emails from team calendars and sends a summary when the absence ends (see section 36 of the developer guide). Without the endpoints the calendar menu and the settings show no **Away**, because `GET /absence` fails; to hide it from the start use `features: { absence: false }` or `feature-absence="false"`. `DataRepositories` gains an optional `absence` repository, and `TeamMember` an optional `absence`.

- Connecting Google and Microsoft accounts needs `GET /caldav-accounts/oauth-providers`, `POST /caldav-accounts/oauth`, the return address `GET /caldav-accounts/oauth/callback`, `provider` in `CaldavAccount` and the error codes `oauthFailed`, `oauthCancelled`, `oauthScopeMissing`, `oauthAccountMismatch`, `oauthExpired` and `recurrenceUnsupported`. A backend without the endpoints shows no sign-in buttons; CalDAV accounts with server address and password work as before. `CaldavRepository` gains `listOAuthProviders` and `startOAuth`.

### Added

- **Google and Outlook calendars** under Settings › Connections › Calendar accounts, next to CalDAV: one sign-in with Google or Microsoft (personal, work and school accounts), no password in the calendar. Their calendars work in both directions like CalDAV accounts, with repetitions, exceptions, attendees, reminders and the Teams link of Outlook meetings. When the access expires or is revoked, the account shows the error and **Reconnect**. The operator registers an app with Google and Microsoft (see section 26 of the developer guide)
- **Second time zone** under Settings › Appearance (off by default): a second column of times in the day and week views, for any IANA zone, with city and UTC offset in its header. Hidden on narrow screens
- **Away** under Settings › Notifications and in the calendar menu, for a day, a week, until a date or until turned off (feature `absence`): team calendars send no emails or push notifications meanwhile, the bell still collects everything and own reminders keep coming. A banner shows the status and ends it. Team members see **Away until …** in the member list and the attendee picker; people who are away at the start of an event cannot be invited, and **Invite all** leaves them out and names them. When the absence ends, the backend sends one summary of the missed team notifications
- Settings sections can be opened directly with `?section=` next to `?tab=`
- The REST contract recommends rate limits for a public backend: per IP address in a proxy in front of it, and per account, for writes, per IP address without sign-in, per tenant and for WebSocket connections in the backend (section **Rate limits** of `api/openapi.yaml`)

### Changed

- The settings are regrouped. On widths from 900 pixels the tabs stand as a list on the left in three groups (**Calendars**, **Personal**, **Account**) with icons; narrower they stay a bar that scrolls the active tab into view. New tabs: **Sharing** (calendars of other people and availability, before under Connections) and **General** (language, time zones, holidays and app install, before under Appearance). **Security** now holds the password and appears for every sign-in with password, also without two-factor sign-in. Links with `?tab=appearance` still open the appearance tab; language and time zone are now at `?tab=general`
- **CalDAV accounts** is now **Calendar accounts**, and events from them say **From the connected calendar …**
- New CalDAV events are stored under their `UID` as file name, as Google requires
- Faster start with a backend: calendars, templates, absence, shared and external calendars load at the same time as the preferences, and events, tasks, categories and reminders wait for the calendar list instead of loading once for the placeholder of the personal calendar and again for its real ID (5 requests and one round trip fewer)

## 3.0.0 – 2026-12-03

Version 3 asks more of a backend and of hosts on the public tenant service. In short:

- **Clicks:** a click on an event opens a preview, a click in the grid the quick entry, no longer the full dialog.
- **New features on by default** that need endpoints: push, free/busy, polls and templates. A backend without them shows a hint instead; turn them off with `features`.
- **Tenant mode** only starts with legal links in the tenant settings and accepted terms; the public tenant service refuses requests without a tenant.

Every change for an integration or a backend is listed below.

### Upgrading from 2.2

- The REST contract is now version 3 (`info.version` in `api/openapi.yaml`). No path changes, but a backend has to accept the new values and fields below; the recommended base path is `/api/v3`.
- `planningDistribution` has the new value `late`. A backend that checks the value has to accept it.
- Tasks gain `recurrence`. A backend has to store it and create the next task when a repeating task is done (see section 29 of the developer guide).
- A user keeps at most 500 notifications: a backend deletes the oldest before it stores a new one (documented now, the test backend already did it).
- Notifications gain the kinds `taskDueSoon` and `taskPlanConflict` (both with `task`, the latter also with `event`), and the preferences gain `emailTaskDue` (default `true`, optional in `StoredPreferences`). A backend that checks notification kinds or preferences has to accept them; sending them is described in section 29 of the developer guide.
- With `caldav` and `tasks`, the CalDAV collections now also contain the tasks as `VTODO` (`supported-calendar-component-set` lists both). A backend that implements `api/caldav.md` has to add this, see the new section "Tasks (VTODO)" there; tasks gain a `UID` and a resource name for it, which never appear in the JSON API.
- `push` is on by default and needs the endpoints `GET /push/key`, `POST /push/subscriptions` and `POST /push/subscriptions/remove` plus a service worker on the page; without a service worker the setting only explains that push is not set up. `DataRepositories` gains an optional `push` repository. Turn it off with `features: { push: false }` or `feature-push="false"`.
- `freeBusy` is on by default and needs the new endpoint `POST /free-busy`. Without it the dialog says that the server does not offer it; to hide the button use `features: { freeBusy: false }` or `feature-free-busy="false"`. The preferences gain `shareFreeBusy` (default `true`), optional in `StoredPreferences`, and `DataRepositories` gains an optional `freeBusy` repository (see section 30 of the developer guide).
- The preferences gain `dailyDigest` (`off`, `push`, `email`, `both`, default `off`) and `dailyDigestTime` (`HH:MM`, default `07:00`), both optional in `StoredPreferences`. The feature `dailyDigest` is on by default; sending the overview is up to the backend (see section 32 of the developer guide). Turn it off with `features: { dailyDigest: false }` or `feature-daily-digest="false"`.
- The preferences gain `detectedTimeZone` (IANA zone or `null`, optional in `StoredPreferences`): the calendar sends the browser's time zone whenever it changes. While `timeZone` is `auto`, a backend has to use it for reminders, due tasks, planning and the daily overview instead of its own time zone (see section 10 of the developer guide).
- Tasks gain `seriesDate` and `seriesTime`: when one occurrence of a repeating task is moved on its own, they keep its place in the series, and the next task is counted from them. A backend has to store both and use them when it creates the next task (see section 29 of the developer guide).
- The feature `polls` is on by default and needs the endpoints tagged "Polls" (`/polls` and the public `/poll/{token}`), plus a page route for `/poll/:token` on the host page like `/book/:token`. `DataRepositories` gains an optional `polls` repository, the data export gains `polls` and `pollAnswers`. Inviting an address of a confirmed account creates the notification `pollInvitation` with `poll` (`{ id, title }`), which the calendar opens through the new `GET /polls/{pollId}/invitation`. With `liveUpdates` the WebSocket carries `poll.changed` (`pollId`) to everyone involved. Turn it off with `features: { polls: false }` or `feature-polls="false"`. The new feature `timeStats` needs no backend.
- The feature `templates` is on by default and needs the endpoints tagged "Templates" (`/templates`). `DataRepositories` gains an optional `templates` repository, the data export gains `templates`. Turn it off with `features: { templates: false }` or `feature-templates="false"`.
- Tenant mode needs both legal links (`legal.imprintUrl` and `legal.privacyUrl`) in the tenant settings: without them the calendar shows a notice instead of starting, and the public tenant service refuses the tenant with `403` `tenantUnavailable`. The same happens until an owner has accepted the current terms and data processing agreement in the host dashboard. Requests without `X-Calendar-Tenant` get `400` `tenantRequired` there. The calendar now also calls `GET /provider` whenever it talks to a backend; a backend that runs only for its own host answers `404`.
- A click on an event now opens a preview instead of the full dialog, and a click in the grid opens the quick entry. Tests or scripts that click an event and expect the dialog have to click **Edit** in the preview first. The new feature `tips` is on by default; turn it off with `features: { tips: false }` or `feature-tips="false"`.
- The unused messages `calendar.filter.open`, `calendar.filter.openActive` and `calendar.shortcutHelp.endPlanPreview` are gone. Own translations that still set them have to drop them, otherwise TypeScript reports them.

### Added

- Teams per person: a host can limit how many teams one person may own, next to the limits of its plan. Creating another team answers `409` `userTeamLimitReached`, handing a team over to someone at the limit `409` `memberTeamLimitReached`; the calendar shows both in plain words.
- Legal links: the new option `legal` (attributes `imprint-url` and `privacy-url`, also in the tenant settings) links your legal notice and privacy policy below sign-in, registration, booking pages, polls and the settings, and at the bottom of the menu in the calendar view; registration, booking and poll forms point to the privacy policy right above their button; on the public tenant service the operator's links (from the new `GET /provider`) appear next to them, and a tenant only starts once both of its links are set. Only `https://` addresses are used
- New guide page "Privacy and data retention" with what the calendar stores where and when the public tenant service deletes it
- Repeating tasks: daily, weekly, monthly or yearly with an end; when a task is done, the next one is created with the next due date
- Calendars shared with you appear under **Shared with you** in **Switch calendar** and can be opened on their own like a team calendar; new entries there are requests to the owner
- Tasks over CalDAV: tasks appear in Apple Reminders, Thunderbird, Evolution or Tasks.org (with DAVx⁵) next to the events, with title, notes, due date, status, priority, effort, categories and repetition in both directions
- Install as an app: the demo app is a PWA with manifest, icons and a service worker that starts offline; hosts can do the same with `public/sw.js` from the package and call the new export `enableInstallPrompt()` to get **Install app** under Settings › Appearance
- New export `enablePageSync()`: the title bar of the installed app follows light and dark mode, and the page language follows the calendar's language. The demo app uses it and has a new app icon
- Push notifications (feature `push`): every notification of the bell can also arrive on the user's devices while the calendar is closed, turned on per device under Settings › Notifications, bound to the session and removed on sign-out
- Planning reminders: when a task is due within two days and its effort is not fully planned, the bell and an email (setting **When a task is due soon and not fully planned yet**) point to it and open the planning. When a new event overlaps planned time, the event dialog offers **Save and plan again**; when someone else books over planned time, the bell says so and opens the planning
- **Find a common time** in the event dialog (feature `freeBusy`): suggests free times in which the user and all attendees are free, from their busy time without any details, with duration, weekends and earlier or later suggestions. Busy time is only shared with team members and people the personal calendar is shared with, and everyone can turn it off under Settings › Connections › Availability. New endpoint `POST /free-busy` (tag "Free/busy")
- Planning distribution **As late as possible**: fills the last free time before the due date, keeping all working time rules
- Planned blocks keep 5 minutes to existing events; they go right next to an event only when the effort would not fit otherwise
- **Switch calendar** sorts calendars into the tabs **Personal**, **Teams** and **Shared**, with counts; it opens on the tab of the active calendar
- Quick switcher: a click on the calendar badge above the calendar lists all calendars by group, with keyboard navigation, a search from 8 calendars on and links to **All calendars …** and **New calendar**
- Quick switcher checkboxes show team and shared calendars in the personal calendar, so several calendars appear together
- Quick entry: a click, drag or `Enter` in the grid opens a small popover for the title, `Enter` saves, **More options** opens the full dialog; a dashed placeholder shows where the event goes
- Event preview: a click on an event shows its details at a glance with **Edit**, **Duplicate** and **Delete**
- Jump to a date from a month picker behind the title
- Swipe left or right on touch screens for the next or previous period
- `?` and **Keyboard shortcuts** in the calendar menu list all shortcuts
- More shortcuts: `P` plan tasks, `G` jump to a date, `S` switch calendar, `1`–`6` views in order, `F` filter, `R` reload, `Ctrl+K` search, `Ctrl+P` print the calendar, `Ctrl+Enter` saves any form, `Esc` cancels the planning preview, and on a focused event or in the preview `E` edit, `Ctrl+D` duplicate, `Delete` delete (`⌘` instead of `Ctrl` on Apple devices)
- Templates for events and tasks: **Save as template** in the dialogs, one click on a template chip in the quick entry or a new dialog fills in title, duration, place, reminders, checklist and more; managed under Settings › **Templates**
- Daily overview: every morning at a chosen time the day's events, overlaps and due tasks by push notification and/or email, with a link that opens the day
- **Plan tasks** in the calendar's group of the menu (`P`): a strip of open tasks with their unplanned effort above the day and week views; drag a task onto a time or select it and click a time to block that time. Fully planned tasks cannot be placed again, and a block after the due date offers to move the due date
- Signing in now also moves tasks, templates, categories and custom colors from this browser into the account, not only events; links between them stay intact, and an interrupted move continues where it stopped
- Scheduling polls (feature `polls`): **Scheduling polls** in the calendar's group of the menu suggests up to 20 times; others answer each with yes, maybe or no through a link, without an account and in their own time zone, and can change their answer later. The creator sees the results with the best times marked, sends the link by email, in a team calendar to all or chosen members with one click, and closes the poll with one time, which creates the event, invites everyone who answered yes or maybe with an email address and tells the others. Invited users with an account also find the poll under the notifications and answer it right in the calendar. Answers, changes and the chosen time show up without reloading, on the public page within 30 seconds
- Time statistics (feature `timeStats`): **Time statistics** in the calendar menu shows the scheduled time of a week, month or year in the calendars shown, by calendar, category and day or month, plus the tasks done and the time planned for tasks
- Feature `tips`: a guided tour on first use that highlights each control in turn and explains it, including tasks and automatic planning, once per user and device and again any time from **Tour** in the calendar menu

### Changed

- Smaller first load: the calendar switcher, the category filter, the planning preview, the notification list and CalDAV calendars of other providers now load when first used. The budget of `npm run check:size` is 210 KB gzip
- Updated dependencies, including fixes for security advisories in development tools (`cross-spawn`, `minimatch`). Development uses TypeScript 7 for `tsc` and Playwright 1.65 for the browser tests; run `npx playwright install` once after updating
- Holiday names in the days of the neighboring month (month view) have enough contrast in dark mode
- Opening a task again right after saving it shows the saved values at once, not the old ones until the list has reloaded
- Styles of parts that load only when opened (settings, task view, dialogs, booking pages, polls and more) load after the calendar is shown instead of with it, which takes about 5 KB gzip off the initial load
- Switching between dialogs, such as from a new event to a new task and back, no longer flickers: the new dialog replaces the old one in the same frame, without a gap and without the fade-in
- The public booking page shows the free times of one day instead of one week, with arrows for the previous and next day and a month calendar behind the date (like the calendar header) that marks days with free times; it opens on the first free day
- The developer guide is split into one file per chapter under [`docs/guide/`](docs/guide/01-embedding.md), shipped in the package; [DEVELOPER_GUIDE.md](DEVELOPER_GUIDE.md) is now its table of contents. Chapter numbers stay the same
- Internal restructuring of the source (shared model in `src/domain/`, repositories next to their features, enforced module boundaries). The public API is unchanged
- The title and the calendar badge are always centered in the header, in every language and width; the week number hangs to the right of the title. When the header is too narrow for that, the title moves to its own row
- On phones the view switcher fits all views down to 320 px in every language
- Dragging to create, swiping and keyboard entry update the calendar at once, so a quick follow-up input lands where expected
- Moving the due date of a repeating task while planning moves only this occurrence; the next one is due on the usual date again
- The daily overview, reminders and due-task emails follow the browser's time zone when the time zone setting is automatic, instead of the server's
- Rarely used parts (task view, task strip, search, keyboard shortcuts, tour, agenda and year view, printing, the import prompt, booking pages, polls and time statistics) load only when they are opened
- Browser tests run the test backend in UTC, like a typical server, so time zone mistakes show up
- Browser tests: windows opened by the helpers are closed after every test again, which removes the random crashes and timeouts in long runs
- Browser tests run against the built app instead of the development server, which halves their run time and lets Firefox load pages as fast as the others. They cover every flow of the interface, including registration, password reset, account settings, teams, public and subscription links, iCalendar import and export, categories, search, holidays, reminders, chat and dragging events, and run on a phone (Pixel 7 and iPhone 15) and, for engine-dependent flows, in Firefox and WebKit as well. The test backend gains `POST /dev/event-reminders`
- On narrow screens the day view no longer cuts off the label of the all-day row; like the week view it hides it there
- After dragging an event, it stays at its new place until the calendar has reloaded instead of jumping back for a moment, and the grid is marked `aria-busy` until then. A second drag right away no longer fails with a conflict (seen in Safari)
- The bell loads its list again whenever the live connection opens or comes back, so a notification created in between is no longer missing until the next reload. `NotificationRepository.subscribe` takes an optional second callback for that
- Internal: the keyboard shortcuts, placing tasks from the task strip, the task setup and the tour moved out of `Calendar.tsx` into their own hooks
- Keyboard entry in the grid: arrow keys always move from the focused time slot, and typing right after `Enter` goes into the quick entry instead of triggering shortcuts; `Esc` closes the quick entry even right after it opened
- Internal: text buttons, add chips, "+N more", file pickers, external and icon links and all inputs come from shared components (`TextButton`, `AddChip`, `MoreButton`, `FileButton`, `ExternalLink`, `IconLink`, `Input`, `TextArea`, `Select`, `Checkbox`, `Radio`, `FileInput`). CSS class `linkButton` is now `textButton`, `chatAction` is `textButton--subtle`, `categoryAdd` is `addChip`

## 2.2.0 – 2026-11-25

### Upgrading from 2.1

- `tasks` is on by default and needs the new `/tasks` endpoints. Without them (`404`, `405` or `501` on `GET /tasks`) the widget hides tasks on its own; to hide them from the start use `features: { tasks: false }` or `feature-tasks="false"`.
- `CalendarView` and the `views` option gain `tasks`, and the start view in the user settings may now be `tasks`. A backend that validates `defaultView` and `mobileDefaultView` has to accept it (see `CalendarView` in `api/openapi.yaml`).
- `DataRepositories` has a new optional `tasks` repository. Own adapters compile unchanged; without it tasks stay hidden.
- Events and tasks gain `builtinCategories`, events gain `taskId`, and the preferences gain `planningDistribution`, `planningCountry`, `planningDayStart` and `planningDayEnd`. The new event fields are optional in `CalendarEvent` and `EventInput`. A backend has to store and return them and, when a task is done or deleted, remove its future planned blocks (see section 29 of the developer guide). Own `PreferencesRepository` adapters may leave the planning fields out (`StoredPreferences`); the widget then uses the defaults.

### Added

- Tasks (feature `tasks`) with status (open, in progress, waiting, done), priority, optional due date and time, estimated effort, checklist and categories, all set in one dialog: checkable on their day in the day, week, month and agenda views, and a new Tasks view as a list by status or as a board with one column per status, where tasks are moved by drag and drop; each status shows its count and effort. A **Create** button at the top right of the task view and a switch between event and task when creating. In team calendars a task can be assigned to a member, who gets the notification `taskAssigned` and may change its status and tick its checklist. Kept in the browser in local mode. New endpoints `/tasks*`, live message `task.changed`, error codes `taskNotFound`, `taskChanged`, `tooManyTasks`, `invalidAssignee`, and `tasks` in the data export
- Keyboard shortcut **K** for the task view
- Fixed categories work, leisure, household, family, health, sport and learning for every event and task, next to the calendar's own categories and in the category filter
- **Plan** for tasks with an effort: spreads the effort as private blocks over free time in the personal calendar before the due date, evenly or as early as possible. It keeps the legal rest periods, daily and weekly working time, breaks, rest days and public holidays of the chosen country, counts only events with the fixed category work as work, shows a preview (also directly in the week view, with the new blocks highlighted and **Save** at the top right) and, when the effort does not fit, offers to create only the blocks that fit or to move the due date. Planning again replaces future blocks; finishing or deleting the task removes them. New settings tab **Planning** for the distribution, the country and the planning hours

### Changed

- Smaller first load: the CDN bundle loads 178 KB gzip instead of 197 KB. English texts are now loaded on demand like the other languages, and routing uses React Router's declarative routers instead of the data router

## 2.1.0 – 2026-11-24

New features; the REST contract only grows, nothing changes for existing endpoints. The new event fields `visibility` and `request` are optional in `CalendarEvent` and `EventInput`, so existing data adapters and host code compile unchanged.

### Upgrading from 2.0

- `bookingPages` and `personalSharing` are on by default and need new endpoints. If your backend does not offer them yet, switch them off (`features: { bookingPages: false, personalSharing: false }` or `feature-booking-pages="false" feature-personal-sharing="false"`). Without the endpoints the widget hides sharing on its own (`404`, `405` or `501` on `GET /peer-calendars`); the booking pages tab would show an error.
- Everything else works with a 2.0 backend. Events without `visibility` count as private, events without `request` as no request.

### Added

- Overlap warning (feature `overlapWarnings`): the event dialog notes when the time overlaps other events of the shown calendars, with up to three titles and times. Saving stays possible
- Calendar menu: a ☰ button on the left of the header opens a side panel with search, category filter, printing and, without an account menu, settings. The header keeps navigation, title, views, new event, notifications and the account menu. Below them, a group links to the settings of the active calendar (general settings, members, sharing, booking pages, import & export, trash, as far as available)
- A thin line in the view switch separates Agenda from the views Day to Year
- Printing (feature `print`): an entry in the calendar menu prints the visible day, week, month, year or agenda as a clean list, or saves it as PDF through the browser's print dialog
- Booking pages (feature `bookingPages`): in the new **Booking pages** tab of the calendar settings, members with `manage_calendars` create up to 10 pages per calendar with duration, start-time step, break, minimum notice, horizon, daily limit, time zone and weekly times. Anyone with the link books a free time at `/book/:token` without an account; the booking counts after the confirmation link from the email (`/booking/confirm`), and the second email links to `/booking/cancel`. Confirmed bookings become events in the calendar
- Endpoints `/calendars/:id/booking-pages`, `/booking-pages/:id`, `/booking-pages/:id/renew`, `/booking/:token`, `/booking/:token/slots`, `/bookings/confirm`, `/bookings/lookup`, `/bookings/cancel` (tag "Booking pages" in `api/openapi.yaml`)
- Notification kinds `bookingCreated` and `bookingCanceled` in the bell
- New error codes `tooManyBookingPages`, `bookingPageNotFound`, `bookingNotFound`, `slotUnavailable` and `bookingExpired`, translated in all languages
- Sharing the personal calendar (feature `personalSharing`): after a confirmation in the new **Sharing** tab of the personal calendar, its owner invites up to 50 people by email. They accept under Settings › Invitations and see the calendar next to their own events, private events only as busy time. Events have a new `visibility` (`private` by default, `public` shows title, time and place). Invited people can request events through **Request to …** in the event dialog; the owner accepts or declines them in the event dialog, and the person who asked can change open requests and withdraw them
- Endpoints `/personal-sharing`, `/personal-sharing/viewers`, `/peer-calendars`, `/peer-calendars/:id/events`, `/peer-calendars/:id/requests` and `/events/:id/request/accept|decline` (tag "Personal sharing" in `api/openapi.yaml`); events carry `visibility` and the read-only `request`, and iCalendar exports write `CLASS`
- Notification kinds `calendarShareInvitation`, `eventRequested`, `eventRequestAccepted`, `eventRequestDeclined` and `eventRequestWithdrawn`
- New error codes `sharingDisabled`, `alreadyShared`, `tooManyViewers`, `sharedCalendarNotFound`, `requestNotFound` and `requestAnswered`, translated in all languages

### Changed

- Repeated interface parts (accept/decline buttons, edit toggles, remove buttons, email fields, confirmations) now share one implementation each; behaviour is unchanged
- Browser tests check every feature switch with its own controls on and off

### Fixed

- Searching no longer sends the ids of connected CalDAV calendars to `GET /events/search`

## 2.0.0 – 2026-11-20

Version 2 of the REST contract. Three endpoints have clearer paths, and host tokens follow stricter rules; everything else stays compatible.

### Breaking changes

| 1.x | 2.0 |
| --- | --- |
| `DELETE /trash/:id` | `DELETE /calendars/:calendarId/trash/:eventId` |
| `POST /events/respond` | `POST /events/email-response` |
| `PUT /calendars/:calendarId/settings` | `PUT /calendars/:calendarId/display` |
| `events.purge(id)` in custom adapters | `events.purge(calendarId, id)` |
| Tenant service: host token claim `tenant`, any signing algorithm | Claims `iss` (tenant id), `aud: rokoyfa-calendar`, `iat`, `jti`, header `kid`; only `ES256`, `EdDSA`, `RS256`; at most 5 minutes valid and accepted once |

### Added

- Tenant settings from the backend: with `tenant` set, the calendar loads `GET /tenant/config`, and what it sets wins over the page settings (features, look, language, views). Storage, connection and link settings stay with the page, and sign-in is always on. With `storageMode="local"` the tenant is ignored
- New feature switch `registration` to hide the sign-up page, and the error code `featureDisabled` for features a tenant turned off
- Rate limits: a `429` from any endpoint is shown as "Too many requests" with the waiting time from `Retry-After`, new code `rateLimited`
- `x-feature` on every operation in `api/openapi.yaml` and a table in the developer guide: a self-hosted backend only needs the core endpoints and those of the features it turns on
- New error codes `uidTaken` (another event in the calendar has the same `uid`), `tenantLimitReached` (user, team or attachment limit of a tenant) and `emailNotVerified` (invitations need a confirmed address), translated in all languages
- `GET /invitations` is empty and accepting an invitation answers `403` `emailNotVerified` while the own address is not confirmed; this also applies to addresses from host tokens
- Security rules for the public tenant service in `api/openapi.yaml` (recommendations for self-hosted backends): host token checks, sessions bound to their tenant with fixed lifetimes, `Origin` check on every change, `404` for items of other tenants, rate limits on sign-in, hashed link tokens, attachments only after a malware scan
- Developer guide: how a host signs user tokens (key pair, claims, example with `jose`) and keeps its tenant safe
- `api/openapi.yaml`: table of all error codes with status and meaning, `401` on every endpoint that needs a session, consistent path parameter names (`eventId` instead of `id`), and a note on serving the API under a versioned base path such as `/api/v2`
- Two-factor sign-in (feature `twoFactor`): page `/two-factor` with QR code, key for typing in and ten recovery codes, a code step after the password, new recovery codes and turning it off again. Endpoints `POST /auth/login/two-factor` and `/auth/two-factor*`; `POST /auth/login` answers `202` with a `challenge` when a code is needed. The confirmation mail of the test backend links to the page
- Signed-in devices in **Settings → Security**: list with browser, system and last use, sign out one device or all others (`GET /auth/sessions`, `DELETE /auth/sessions/:id`, `DELETE /auth/sessions`)
- Agenda view (`agenda`): the next 30 days as a list, shortcut `A`
- Subscribed calendars (feature `externalCalendars`): up to 10 iCal addresses per user, shown read-only next to the own calendars and loaded by the backend (`/external-calendars*`)
- Change history (feature `history`): "History" tab of events in team calendars (`GET /events/:id/history`)
- Notifications (feature `notifications`): bell with invitations, changes, cancellations, replies, chat messages and reminders, live over the WebSocket (`/notifications*`, `notification.created`)
- New settings tab **Connections** with subscribed calendars, CalDAV accounts and the access for CalDAV programs. Subscribed calendars moved there from **Calendars**
- CalDAV server (feature `caldav`): app passwords for Apple Calendar, Thunderbird, DAVx⁵ and others (`/auth/app-passwords*`, `GET /caldav`), protocol in `api/caldav.md`
- CalDAV accounts (feature `caldavAccounts`): calendars of Nextcloud, iCloud and other CalDAV services next to the own ones, editable, synchronized by the backend (`/caldav-accounts*`, `/caldav-calendars*`)
- New error codes `invalidTwoFactorCode`, `twoFactorExpired`, `twoFactorAlreadyEnabled`, `twoFactorNotEnabled`, `invalidCalendarUrl`, `alreadySubscribed`, `tooManyExternalCalendars`, `externalCalendarUnavailable`, `tooManyAppPasswords`, `tooManyCaldavAccounts` and `caldavAuthFailed`, translated in all languages
- `User` carries `twoFactorEnabled` and `hasPassword`
- Repetitions from other programs that the simple fields cannot describe (for example "last working day of the month" or "on the 1st and 15th") are shown exactly and kept unchanged: `Recurrence` gains `rule` (an `RRULE` without `UNTIL` and `COUNT`) and `dates` (`RDATE`). The dialog shows them as **Custom rule** and keeps them when other details change. Import, export, CalDAV (both directions) and the test backend support them
- Calendar field in the event dialog: new events can go to any calendar with the right to add events, including writable CalDAV calendars, and existing events or whole series move to another calendar with undo. New endpoint `POST /events/{eventId}/move`, optional `EventRepository.move`
- Test backend: CalDAV also under `/dav/{tenantPublicId}/` with `TENANT_PUBLIC_ID`
- `npm run check:size`: the initial load of the CDN bundle (now 185 KB gzip) must stay under 200 KB; it runs after `build:lib`. The parsers for iCal, CalDAV objects and subscribed calendars load only when needed
- Accessibility checks with axe (WCAG 2.2 AA) for sign-in, all calendar views in light and dark, the event dialog and all settings pages in the end-to-end tests
- Exported types `Attachment`, `AttachmentRepository`, `TrashedEvent` and `EventChange` for own data adapters, and `move` as an optional method of `EventRepository`

### Changed

- Texts: the button labels for copying are now `common.copy` and `common.copied`. `caldav.server.copy`, `caldav.server.copied`, `security.twoFactor.copy`, `security.twoFactor.copied`, `calendars.share.copied` and `calendars.feed.copied` are gone; hosts that override them in `messages` use the new keys

### Fixed

- With `teams` off, the component no longer loads `GET /invitations`, so a backend without teams needs no endpoint for it
- iCal export: detached occurrences are no longer also listed as `EXDATE` (some programs hid them), `UNTIL` of zoned series is written in UTC as RFC 5545 requires, `UTC` events use the `Z` form, and every time zone used gets a `VTIMEZONE`
- iCal import: an `UNTIL` in UTC is read in the time zone of the series, so series west of UTC no longer run one day longer
- The show/hide button of password fields is translated
- `api/openapi.yaml`: `POST` and `PATCH /external-calendars` list `502` (`externalCalendarUnavailable`)
- Accessibility: events in the month view and the "more" button are at least 24 px high, links inside text are underlined, and green status badges have enough contrast
- French texts use non-breaking spaces before `? ! ; :` and inside « », Dutch calls the viewer role "Lezer"
- Copying the public link or the subscription link no longer fails silently when the browser blocks the clipboard
- The confirmations in the trash have the same button order as all other confirmations

## 1.4.0 – 2026-11-18

- Empty the trash with one button (`DELETE /calendars/:id/trash`, optional `events.emptyTrash` for custom adapters). Restore and delete for good now look different: restore in the accent color, delete in red, through the new button variant `dangerOutline`
- Keyboard: in the day and week view the time grid is reachable with `Tab`, the arrow keys pick hour and day and `Enter` creates an event there. Closing a dialog returns the focus to where it was
- Smaller start: the event dialog, settings, sign-in pages and shared calendars are loaded on demand. The npm build loads about a quarter less JavaScript at start (552 instead of 720 kB, gzip 140 instead of 169 kB). With the script tag, keep all files of `dist-lib/cdn` together
- The delete dialog no longer says "cannot be undone" when the event goes to the trash
- Browser tests with Playwright in `e2e/` (`npm run test:e2e`), run against the test backend. They are not part of the npm package

### Upgrade notes

- Backends can offer `DELETE /calendars/:id/trash` for the new "Empty trash" button. Without it the button is not shown
- With the script tag, the calendar now loads more files on demand. When hosting `dist-lib/cdn` yourself, copy the whole folder as before

## 1.3.0 – 2026-11-17

- Accessibility: arrow keys, `Home` and `End` move between events, days and month cells are labelled groups, events are announced with time, place, calendar, own response and attachments, and the period title is announced when it changes. Contrast now meets WCAG AA in both themes: darker muted text, no faded days outside the month, and dark text on event colors and the accent in dark mode (`--calendar-on-accent` defaults to dark there)
- Data export (GDPR Art. 20): a "Data" tab in the settings downloads the user's own data as JSON, from `GET /auth/me/export` when signed in or from the browser storage in local mode. New feature switch `dataExport` and optional `AuthRepository.exportData()`
- Trash: deleted events stay in the trash of their calendar for 30 days and can be restored in the calendar settings, or deleted for good. Undo after deleting now restores the event with the same id, so attachments and chat are kept. `DELETE /events/:id` moves to the trash, new endpoints `GET /calendars/:id/trash`, `POST /events/:id/restore` and `DELETE /trash/:id`, the trash is its own tab also for the personal calendar (whose settings now have tabs), with 20 entries at a time and a search from 8 entries on, new feature switch `trash` and optional `events.listTrash`, `restore` and `purge` for custom adapters
- Live updates: changes by other people, or in other tabs, show up at once. The backend sends `event.changed` over the existing WebSocket, and an open dialog says when its event was changed or deleted in the meantime. New feature switch `liveUpdates`, new `restDataSource` option `liveUpdates` and optional `events.subscribe` for custom adapters
- Protection against editing at the same time: events carry a `version`, saving and deleting send it as `If-Match`, and the backend answers `412` with `eventChanged` when someone else changed the event in the meantime. The dialog then offers to save anyway or to load the current version, and undo no longer overwrites other people's changes. Custom adapters receive the version in `events.update` and `events.remove`
- Attachments: files can be uploaded to events in the event dialog (also while creating one and by drag and drop), downloaded by everyone who can see the event and deleted by those who may edit it. Events with attachments show a paperclip. New feature switch `attachments`, new endpoints in `api/openapi.yaml`, and events carry `attachmentCount` and `createdBy`
- Categories per calendar: managed in the calendar settings, assigned in the event dialog, with a filter in the header. Events carry `categoryIds`. New feature switch `categories`
- Public read-only links: a calendar can be shared with anyone without sign-in, opened at `/shared/:token`. New feature switch `publicLinks`
- Read-only mode: `readOnly` / `read-only` shows events without letting anyone change them
- Control from the host page: `goToDate()`, `setView()`, `next()`, `previous()`, `today()`, `openEvent()`, `createEvent()`, `refresh()` and `getState()` on the element and through `ref`, plus `view-change` / `onViewChange`
- Look and feel: accent color, font, corner radius and more through `--calendar-*` CSS properties or the `appearance` option, and a compact density
- New REST endpoints for categories and sharing in `api/openapi.yaml`
- The event dialog has an Appearance tab for color and categories; categories can be created right there. The dialog is 620 px wide on larger screens
- Categories are exported to `.ics` files as `CATEGORIES` and matched by name on import, creating missing ones when allowed
- Backwards compatible with 1.2 backends: `If-Match` is only sent when the backend returns a `version` for events, undo creates a copy when `POST /events/:id/restore` is missing, and the WebSocket gives up after five failed starts

### Upgrade notes

- Backends with versions must allow `If-Match` in `Access-Control-Allow-Headers` when the calendar runs on another origin
- `DELETE /events/:id` should now move events to the trash. Without the trash endpoints, set `features: { trash: false }`; undo then falls back to creating a copy as before
- Live updates are on by default. Without a WebSocket on the backend, set `features: { liveUpdates: false }` (and `chat: false`) to avoid the connection attempts
- In dark mode, text on event colors and the accent is now dark. Set `--calendar-on-accent` to keep white text with a dark accent

## 1.2.1 – 2026-11-13

Includes the changes of 1.2.0 (2026-11-12).

- Every optional feature can be switched off through `features` or `feature-*` attributes: chat, attendees, recurrence, reminders, links, map links, holidays, search, undo, duplicate, shortcuts, subscriptions, import and export, e-mail settings, time zones and custom colors. A feature that is off makes no backend calls, so no WebSocket is opened without chat
- `views` limits the views a user can switch between
- Configuration file: `config` takes the URL of a JSON or YAML file, or an object, with all serializable options. Props and attributes win over the file. A JSON Schema is included as `@rokoyfa/calendar/config.schema.json`
- `restDataSource` and `tenantDataSource` accept `chat: false`
- Configuration files in JSON may contain comments, and `.jsonc` is recognised. Commented example files for YAML and JSON are in `demo/`
- New [Developer Guide](DEVELOPER_GUIDE.md) with embedding, options, configuration, exported types and the backend contract. The README is now a short overview
- The chat types `ChatRepository`, `ChatMessage`, `ChatKey`, `ChatPage`, `ChatUnread` and `ChatEvent` are exported
- Text overrides of the wrong type (a text where a function is expected) are ignored instead of breaking the page
- The event dialog is split into tabs: General, Repeat, Attendees and Details
- Locations and links: optional `location` and up to 10 website or other links in the Details tab. Locations are shown in the calendar, links too when the event is tall enough (with a globe icon, open in a new tab), both are searchable and exported to iCalendar
- Reminders: choose in the event dialog how long before an event to be reminded. Shown as a browser notification or a notice in the calendar while it is open. Reminders are personal per user
- Search over title, location, description and links with jump to the event. Custom adapters can implement `search`, otherwise the component searches the last and next year
- iCalendar export and import (.ics) in the calendar settings. Importing again updates events with the same `uid`, recurring events, exceptions, reminders and attendees are kept
- Attendees in team calendars with responses yes, maybe and no, plus a button to invite all members at once. Unanswered events are striped, declined ones crossed out
- The calendar you were in is restored after a reload
- Chat per event in team calendars (one per occurrence for recurring events) with live updates over a WebSocket, unread badges, edit and delete, moderation for owners, admins and managers, and optional emails to attendees with a link straight into the chat
- Public holidays for over 200 countries and their regions, computed in the browser with date-holidays (loaded only when shown) or delivered by your backend (`holiday-source="backend"`, `GET /holidays`). Region from the new `holidays` attribute, the language, or the user's setting
- Calendar subscriptions: a secret link per user and calendar for Google Calendar, Outlook or Apple Calendar (`/calendars/:id/feed`, `/feeds/:token.ics`)
- Email settings (invitations, changes, reminders) in a new Notifications tab, and a page that saves the yes / maybe / no answer from an invitation email without signing in (`POST /events/respond`)
- Members without edit rights can set their own reminders on any event (`PUT /events/:id/reminders`)
- Locations open in Google Maps from the dialog, the calendar grid and the reply page. Another map service can be set with `map-url`, locations that are web addresses open directly
- Duplicate events from the event dialog
- Undo after deleting, moving or resizing events (notice at the bottom or Ctrl+Z / ⌘Z). Single events are deleted without a confirmation, recurring ones still ask which events
- Keyboard shortcuts: `T` today, `N` new event, `/` search, `D` `W` `M` `Y` views. The header tooltips show them
- Time zone setting: automatic (zone from the host, otherwise the system, recommended) or a fixed zone. Events are shown in it and new events start in it
- Search results show times in your own time zone and open events that move to another day there
- New event fields `uid`, `location`, `links`, `reminders`, `attendees`, preference `timeZone`, new endpoints `GET /events/search` and `POST /events/:id/response`. Older events and backends without them keep working

## 1.1.0 – 2026-11-11

- Arrow keys switch to the previous or next day, week, month or year also right after loading and after closing a dialog, not only after clicking into the calendar. With several calendars on a page, the last used one reacts

## 1.0.0 – 2026-11-11

First stable release. The public API is now frozen in the sense of SemVer.

**Upgrading from 0.1:** No changes are needed on the host page. Your own backend should store the new event fields `allDay` and `timeZone` and return them; events without them are read as before. `GET /events` is now called with a range one day wider on each side.


- All-day events: `allDay` in the event format, switch in the event dialog, all-day row above the day and week grid
- Time zones: events store an IANA `timeZone` (or `null` for the same local time everywhere), the dialog has a zone picker and shows the time in the viewer's zone, new prop `timeZone` / attribute `time-zone` sets the zone the calendar is shown in
- Move events by pressing and holding them for one second, then dragging (mouse and touch). In the day and week view the lower edge changes the end time. Recurring events ask whether to change this, the following or all events
- Events without `allDay`/`timeZone` keep working as floating timed events
- The visible range sent to the backend is one day wider on each side
- French, Spanish, Italian, Dutch, Polish and Portuguese, loaded on demand. Language names in the settings appear in their own language
- `messages` prop and property to override texts or add languages
- Automated tests with Vitest (`npm test`), run before every publish

## 0.1.0 – 2026-11-10

First public release.

- `<Calendar />` React component and `<calendar-widget>` web component from one package, isolated in a Shadow DOM
- Day, week, month and year views, drag to select a time range, recurring events with "this / following / all" editing
- Data sources: `localDataSource`, `restDataSource`, `tenantDataSource` and custom adapters
- Accounts, team calendars with roles, invitations and ownership transfer when a backend is connected
- Sign-in through the host page with `getUserToken`
- English and German, region-aware week start, week numbers and time formats
- Host options `theme`, `initialView`, `features.teams`, `linkParam` and callbacks `onEventCreate`, `onEventUpdate`, `onEventDelete` (DOM events on the web component)
- REST contract as OpenAPI 3.1 in `api/openapi.yaml`
