# @calverdo/calendar

An embeddable calendar for React apps and any other website. It runs in three ways:

- **In the browser only:** no backend, the data stays with the visitor
- **Against your own REST backend:** you keep the data, the contract is in [`api/openapi.yaml`](api/openapi.yaml)
- **Against a shared backend for several sites:** each site gets a tenant, see [Sign-in and tenants](docs/guide/07-sign-in-and-tenants.md)

## What it can do

**Calendar**

- Day, week, month, year and agenda views on desktop and phone
- Moving and resizing events with the mouse or by holding a finger on them
- A preview on click and a quick entry right in the grid
- Recurring and all-day events, time zones with an optional second time column, reminders, locations, links and attachments
- Google Meet and Microsoft Teams links for events, created only when asked for
- Categories with a filter, public holidays for over 200 countries, search, undo and a trash
- Templates, printing, overlap warnings and keyboard shortcuts
- A short tour for new users

**Tasks and planning**

- Tasks with status, priority, due date, effort and checklist, shown in the calendar, as a list or as a board
- Placing a task's effort into the calendar by hand from the task strip
- Automatic planning of the effort into free time before the due date, keeping the legal working time rules of the chosen country, with a preview first
- Time statistics per calendar, category and day

**Working with others**

- Team calendars with roles, invitations, attendees, a chat per event, change history and notifications
- Live updates between all open windows
- Booking pages where others book a free time, confirmed by email
- Bookable rooms, vehicles, devices and other resources of teams or of the host, with fields you define, capacity, buffer, bookable hours, optional confirmation and a quick look at when a resource is booked, right from the menu or the event dialog
- Scheduling polls, finding a common time from the busy times of a team, and sharing the personal calendar with chosen people, who see busy time or the events you mark as visible
- Read-only mode and public links
- Announcements of the host for all users, such as a livestream, shown read-only in every calendar
- An away status that pauses emails and push notifications of team calendars and sends a summary afterwards

**Sync and accounts**

- Google and Outlook calendars with one sign-in, and other calendar apps over CalDAV, all in both directions
- iCalendar import and export, subscription links and subscribed calendars
- The calendar's own accounts with email confirmation, sign-in with Google or Microsoft, two-factor sign-in and a list of signed-in devices, or sign-in through your page
- A daily overview by email, push notifications and installation as an app
- A data export and fixed retention periods for privacy

**For your page**

- English, German, French, Spanish, Italian, Dutch, Polish and Portuguese built in, more through your own texts
- Styles isolated in a Shadow DOM, built for WCAG 2.2 AA, no inline scripts or styles for a strict Content-Security-Policy
- Your page can steer it (`goToDate()`, `setView()`, `openEvent()`, `createEvent()`) and match it to your design with CSS variables
- Every optional feature can be switched off, and your backend only needs the endpoints of the features that are on

## Quick start

**Any website**, React is bundled:

```html
<script type="module" src="https://cdn.jsdelivr.net/npm/@calverdo/calendar@4/dist-lib/cdn/calendar-widget.js"></script>

<calendar-widget style="height: 700px"></calendar-widget>
```

**React 19:**

```bash
npm install @calverdo/calendar
```

```tsx
import { Calendar } from '@calverdo/calendar'

<Calendar style={{ height: 700 }} />
```

Give the calendar a height, it fills its box. No CSS import is needed.

## Configuring

Options are attributes on the web component and props on the React component:

```html
<calendar-widget locale="de-DE" theme="dark" initial-view="month" style="height: 600px"></calendar-widget>

<calendar-widget storage-mode="remote" feature-auth feature-chat="false" api-base-url="https://api.example.com"></calendar-widget>
```

```tsx
<Calendar
  storageMode="remote"
  apiBaseUrl="https://api.example.com"
  features={{ auth: true, chat: false }}
  views={['week', 'month']}
  legal={{ imprintUrl: 'https://example.com/imprint', privacyUrl: 'https://example.com/privacy' }}
  onEventCreate={(event) => console.log('created', event)}
/>
```

Or keep them in a JSON or YAML file:

```html
<calendar-widget config="/calendar.config.yaml" style="height: 700px"></calendar-widget>
```

```yaml
storageMode: remote
apiBaseUrl: https://api.example.com
locale: de-DE
views: [week, month]
features:
  auth: true
  chat: false
```

Commented example files with every option: [`demo/calendar.config.yaml`](demo/calendar.config.yaml) and [`demo/calendar.config.jsonc`](demo/calendar.config.jsonc).

**With a tenant** most settings come from the backend instead, and the calendar only starts once the host has stored its imprint and privacy policy there.

## Updating

The calendar follows [Semantic Versioning](https://semver.org/). Every version in the [CHANGELOG](CHANGELOG.md) starts with **Upgrading from …**: what your page, your backend or your own adapters have to do. Read these sections for every version you skip.

**Within 3.x** a page usually keeps working without changes; the few exceptions are listed in the table below and in the CHANGELOG. A minor version may bring new features that are on by default and need new endpoints. A backend without them keeps working: the calendar shows no buttons for the missing feature, or a short hint. To hide a feature from the start, turn it off:

```html
<calendar-widget feature-meeting-links="false"></calendar-widget>
```

```tsx
<Calendar features={{ meetingLinks: false }} />
```

The REST contract carries the matching version in `info.version` of [`api/openapi.yaml`](api/openapi.yaml), so you can see which version your backend serves. With a tenant of the public Calverdo backend there is nothing to do: the backend is always up to date.

| Version | What changes |
| --- | --- |
| 4.1 | `notify: false` when saving an event: no emails and notifications to the attendees, used when importing |
| 3.6 | The theme `black` (pure black) next to `light` and `dark`: backends accept `black` for `theme` in the preferences |
| 3.5 | "About {name}" next to the legal links when `GET /provider` returns an `aboutUrl` |
| 3.4 | Resources (`resources`): resource types, resources, bookings on events and booking pages, confirmations, host resources. The package is now `@calverdo/calendar` |
| 3.3 | Online meetings (`meetingLinks`): `meeting` on events, meeting permission for Google and Microsoft accounts |
| 3.2 | Host events (`hostEvents`), sign-in with Google and Microsoft (`socialSignIn`). For your page: with `tenant` and without `apiBaseUrl` the calendar talks to `https://api.calverdo.com/v3`, own backends for several tenants set `apiBaseUrl`. For own auth adapters: `startTwoFactorSetup` and `renewRecoveryCodes` take `{ password? }` |
| 3.1 | Away (`absence`), Google and Outlook calendar accounts, a second time zone in the preferences |

**From 3.x to 4** only the license changes, see [License](#license).

**From 2.x to 3** three things change for existing pages: a click on an event opens a preview and a click in the grid the quick entry, several new features are on by default and need endpoints of their own (push, free/busy, polls, templates), and tenants need legal links and accepted terms. Details and how to keep the old behaviour are under [3.0.0 in the CHANGELOG](CHANGELOG.md#300--2026-12-03).

**Pinning a version:** the CDN address with `@4` always loads the newest 4.x. To update only when you decide, pin it, for example `@calverdo/calendar@4.1.1`, and with npm use `npm install @calverdo/calendar@4.1.1`.

## Documentation

| Document | What it covers |
| --- | --- |
| [Developer Guide](DEVELOPER_GUIDE.md) | One chapter per topic in [`docs/guide/`](docs/guide/01-embedding.md): embedding, all options and features, the configuration file, languages, sign-in and tenants, data adapters, exported types, what your backend has to provide, and one chapter per larger feature |
| [`api/openapi.yaml`](api/openapi.yaml) | The REST contract for your own backend (OpenAPI 3.1), also shipped as `@calverdo/calendar/openapi.yaml` |
| [`api/caldav.md`](api/caldav.md) | What a backend's CalDAV server has to support, for the `caldav` feature |
| [`schema/calendar-config.schema.json`](schema/calendar-config.schema.json) | JSON Schema for configuration files, also shipped as `@calverdo/calendar/config.schema.json` |
| [CHANGELOG.md](CHANGELOG.md) | Changes per version |
| [DEVELOPMENT.md](DEVELOPMENT.md) | Working on the calendar itself, chapters in [`docs/development/`](docs/development/01-quick-start.md): building, the test backend, the tests and internals (in German) |

**Demo:** [`demo/cdn.html`](demo/cdn.html) shows local mode with an event log, a dark German month view and a compact widget. Download it and open it in a browser, it loads the published package from jsDelivr.

## License

© 2026 Rokoyfa. [LGPL-3.0](LICENSE) with the [LGPL-3.0 linking exception](NOTICE), in short: **use it anywhere, share changes to the calendar itself.**

| You want to | What you have to do |
| --- | --- |
| Embed the calendar on your page, with the script or from npm, also commercially | Nothing to publish. Keep the license notice, as with any open source package, see below |
| Set it up: options, colors, own texts, own adapters and code that uses the exported functions | Nothing to publish, this is your own code |
| Run your own backend for it | Nothing to publish |
| Change the calendar itself (its files, or new files that become part of it) and only use it internally | Nothing to publish |
| Pass on a changed calendar, for example on a public page or as part of a product | Offer the source code of the changed calendar under the same license to the people who get it, and say that you changed it. Your page around it stays yours |

**The notice:** the script from the CDN carries it already, there is nothing to do. With npm, name the calendar with a link to [NOTICE](NOTICE) in the list of open source packages of your app. Many bundlers write that list for you, Vite with `build.license`. The link is enough for the notice and the copies of the licenses that section 4 a) and b) of the LGPL ask for.

The table is a summary, the texts in [LICENSE](LICENSE), [LICENSE.GPL](LICENSE.GPL) and [NOTICE](NOTICE) decide. The license does not cover the name "Calverdo" and the logo: a changed version needs its own.

Versions up to 3.10.1 were published under MIT and stay available under it.
