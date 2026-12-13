# 3. Features

Everything beyond the core calendar (views, creating, editing, moving and deleting events, colors, all-day events) can be switched off. A feature that is off disappears from the interface and the component makes no calls for it, so your backend does not have to provide it.

```jsx
<Calendar storageMode="remote" features={{ auth: true, chat: false, subscriptions: false }} views={['week', 'month']} />
```

```html
<calendar-widget storage-mode="remote" feature-auth feature-chat="false" feature-subscriptions="false" views="week month"></calendar-widget>
```

Your backend only needs the endpoints of the features that are on, plus a small core (see [Backend](10-backend.md)).

| Feature | Attribute | Default | What it covers | Your backend needs |
| --- | --- | --- | --- | --- |
| `auth` | `feature-auth` | off | Sign-in and accounts | `/auth/me`, `/auth/login`, `/auth/logout`, `/auth/me/password`, `/auth/password-reset*`, `/auth/verify-email*` |
| `teams` | `feature-teams` | on | Team calendars, members, roles, invitations, moving events between calendars | `POST /calendars`, `DELETE /calendars/:id`, `PUT /calendars/:id/display`, `POST /events/:id/move`, `/teams/*`, `/invitations/*` |
| `chat` | `feature-chat` | on | Chat per event in team calendars | Chat endpoints and the WebSocket, see [Event chat](11-event-chat.md) |
| `attendees` | `feature-attendees` | on | Inviting members to events, replies | `POST /events/:id/response`, `POST /events/email-response` |
| `recurrence` | `feature-recurrence` | on | Creating and editing recurring events | – |
| `reminders` | `feature-reminders` | on | Reminders and their notifications | `PUT /events/:id/reminders` for members without edit rights |
| `links` | `feature-links` | on | Website and other links on events | – |
| `mapLinks` | `feature-map-links` | on | Opening a location in a map service | – |
| `holidays` | `feature-holidays` | on | Public holidays and their setting | `GET /holidays` only with `holidaySource="backend"` |
| `search` | `feature-search` | on | Event search | `GET /events/search` |
| `undo` | `feature-undo` | on | Undo after moving or deleting | – |
| `duplicate` | `feature-duplicate` | on | Duplicating events | – |
| `shortcuts` | `feature-shortcuts` | on | Keyboard shortcuts | – |
| `subscriptions` | `feature-subscriptions` | on | Subscription links in the calendar settings | `/calendars/:id/feed`, `/feeds/:token.ics` |
| `importExport` | `feature-import-export` | on | iCalendar import and export | – |
| `emailNotifications` | `feature-email-notifications` | on | E-mail settings of a signed-in user | Sending the e-mails |
| `timeZones` | `feature-time-zones` | on | Time zone per event and in the settings, and an optional second time column in the day and week views (Settings › General), see [Second time zone](35-second-time-zone.md) | `showSecondTimeZone`, `secondTimeZone` in `/preferences` |
| `customColors` | `feature-custom-colors` | on | Own event colors | `/colors` |
| `categories` | `feature-categories` | on | Categories per calendar and the filter, see [Categories](13-categories.md) | `/categories`, `/calendars/:id/categories` |
| `attachments` | `feature-attachments` | on | Files on events, see [Attachments](17-attachments.md). Not in local mode | `/events/:id/attachments`, `/attachments/:id` |
| `liveUpdates` | `feature-live-updates` | on | Changes by others, or in other tabs, show up at once, see [Live updates](18-live-updates.md) | WebSocket `/chat/socket` with `event.changed` messages |
| `trash` | `feature-trash` | on | Trash in the calendar settings, see [Trash](19-trash.md) | `GET`/`DELETE /calendars/:id/trash`, `DELETE /calendars/:id/trash/:eventId`, `/events/:id/restore` |
| `dataExport` | `feature-data-export` | on | "Data" tab in the settings to download one's own data, see [Data export](20-data-export.md) | `GET /auth/me/export` |
| `registration` | `feature-registration` | on | Sign-up page and the link to it on the sign-in page | `POST /auth/register` |
| `publicLinks` | `feature-public-links` | on | Public read-only links and the page they open, see [Public links](14-read-only-mode-and-public-links.md) | `/calendars/:id/share`, `/shared/:token` |
| `twoFactor` | `feature-two-factor` | on | Two-factor sign-in: the page `/two-factor` and a code step after the password or after Google or Microsoft, see [Two-factor sign-in](22-two-factor-sign-in-and-devices.md). Not in local mode or with `getUserToken` | `POST /auth/login/two-factor`, `/auth/two-factor*` |
| `socialSignIn` | `feature-social-sign-in` | on | Signing in and up with Google or Microsoft, optionally connecting that account's calendars right away, and linking these accounts under Settings › Security, see [Sign-in with Google and Microsoft](38-sign-in-with-google-and-microsoft.md). Not in local mode or with `getUserToken` | `/auth/oauth*`, `/auth/identities*` |
| `externalCalendars` | `feature-external-calendars` | on | Subscribing to calendars of other services, shown read-only, see [Subscribed calendars](23-subscribed-calendars.md). Not in local mode | `/external-calendars*` |
| `history` | `feature-history` | on | "History" tab of events in team calendars, see [Change history](24-change-history.md). Not in local mode | `GET /events/:id/history` |
| `notifications` | `feature-notifications` | on | Bell with notifications, see [Notifications](25-notifications.md). Not in local mode | `/notifications*`, `notification.created` over the WebSocket |
| `caldav` | `feature-caldav` | on | Using the calendars in other programs over CalDAV with app passwords, see [CalDAV](26-caldav.md). Not in local mode | `/auth/app-passwords*`, `GET /caldav`, the CalDAV server from `api/caldav.md` |
| `caldavAccounts` | `feature-caldav-accounts` | on | Connecting Google, Microsoft and other CalDAV accounts and editing their calendars, see [CalDAV](26-caldav.md). Not in local mode | `/caldav-accounts*`, `/caldav-calendars*` |
| `meetingLinks` | `feature-meeting-links` | on | A switch in the event dialog that adds a Google Meet or Microsoft Teams link, and unlocking online meetings for connected accounts, see [Online meetings](39-online-meetings.md). Needs `caldavAccounts`; not in local mode | `meeting` of `/events`, `meetings` of `/caldav-accounts*` |
| `resources` | `feature-resources` | on | Bookable rooms, vehicles, devices and other resources of teams and of the host: a picker in the event dialog, **Resource bookings** in the menu, a team settings tab, booking requests and resources on booking pages, see [Resources](40-resources.md). Not in local mode | `/resources*`, `/resource-requests*`, `/teams/{teamId}/resource*`, `resources` of `/events`, `resourceIds` of `/booking-pages` |
| `overlapWarnings` | `feature-overlap-warnings` | on | A note in the event dialog when the time overlaps other events of the shown calendars | – |
| `print` | `feature-print` | on | An entry in the calendar menu that prints the visible range or saves it as PDF | – |
| `bookingPages` | `feature-booking-pages` | on | Public pages where others book a free time, see [Booking pages](27-booking-pages.md). Not in local mode | `/calendars/:id/booking-pages`, `/booking-pages/*`, `/booking/*`, `/bookings/*` |
| `personalSharing` | `feature-personal-sharing` | on | Showing the personal calendar to invited people, who see private events only as busy time and can request events, see [Sharing the personal calendar](28-sharing-the-personal-calendar.md). Not in local mode | `/personal-sharing*`, `/peer-calendars*`, `/events/:id/request/*` |
| `tasks` | `feature-tasks` | on | Tasks with status, priority, due date, effort and checklist, on their day and in the task view, assignable in team calendars, plannable into free time with the settings tab **Planning**, see [Tasks](29-tasks.md) | `/tasks*`, `task.changed` over the WebSocket |
| `freeBusy` | `feature-free-busy` | on | **Find a common time** in the event dialog: suggests free times from the busy time of the attendees, without any details of their events, see [Finding a common time](30-finding-a-common-time.md). Needs `attendees`. Not in local mode | `POST /free-busy` |
| `push` | `feature-push` | on | Push notifications of the bell on the user's devices, also while the calendar is closed, switched on per device under Settings › Notifications, see [App and push notifications](31-app-and-push-notifications.md). Needs `notifications` and a service worker on the page. Not in local mode | `/push/*` |
| `dailyDigest` | `feature-daily-digest` | on | **Daily overview** under Settings › Notifications: every morning the day's events, overlaps and due tasks by push and/or email at a chosen time, sent by the backend, see [Templates and daily overview](32-templates-and-daily-overview.md). Not in local mode | `dailyDigest`, `dailyDigestTime` in `/preferences` |
| `templates` | `feature-templates` | on | Templates for events and tasks: **Save as template** in the dialogs, chips in the quick entry and the dialogs for new entries, Settings › **Templates**, see [Templates and daily overview](32-templates-and-daily-overview.md) | `/templates*` |
| `polls` | `feature-polls` | on | **Scheduling polls** in the calendar menu: suggest times, let others answer through a link and fix the time, see [Scheduling polls and time statistics](33-polls-and-time-statistics.md). Not in local mode | `/polls*`, `/poll/*` |
| `timeStats` | `feature-time-stats` | on | **Time statistics** in the calendar menu: scheduled time by calendar, category and day, see [Scheduling polls and time statistics](33-polls-and-time-statistics.md) | – |
| `hostEvents` | `feature-host-events` | on | Events the host announces for all users, read-only in the personal calendar, hidden under Settings › General and added to an own calendar with one click, see [Host events](37-host-events.md). Not in local mode | `/host-events` |
| `absence` | `feature-absence` | on | **Away** in the calendar menu and under Settings › Notifications: for a day, a week, until a date or until turned off, team calendars send no emails or push notifications and team members cannot invite the person to events in that time, see [Away status](36-away-status.md). Not in local mode | `/absence`, `absence` in `/teams/:id/members` |
| `tips` | `feature-tips` | on | A guided tour on first use: it highlights the grid, **+**, the arrows, the title, the calendar badge, the views, **Tasks**, the menu, the bell and the account one after another and explains each, including tasks and automatic planning. Steps whose control is not there are left out. Shown once per user and device, again from **Tour** in the calendar menu | – |

Good to know:

- `chat`, `attendees` and `absence` need `teams`. Without teams they are off, whatever you set.
- With `undo` off, deleting an event asks for confirmation first.
- With `recurrence`, `links` or `reminders` off, existing data is kept when an event is saved. It is only no longer shown or editable.
- With `timeZones` off, the calendar always uses the automatic zone (your `timeZone`, otherwise the browser's).
- With a single entry in `views`, the view switch disappears.
- With `tasks` off, the `tasks` view is dropped from `views` as well.

---

[← Previous](02-options.md) · [Contents](../../DEVELOPER_GUIDE.md) · [Next →](04-configuration-file.md)
