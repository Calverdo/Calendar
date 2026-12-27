# 26. CalDAV

**Settings → Connections** collects everything that links the calendar with other services: subscribed calendars ([section 23](23-subscribed-calendars.md)), calendar accounts (Google, Microsoft and CalDAV) and the access for CalDAV programs. The tab only appears when at least one of them is available.

**Other programs use this calendar** (feature `caldav`). The section shows the server address and the user name (the email address) to enter in Apple Calendar, Thunderbird, DAVx⁵ or Outlook with a CalDAV add-in, and manages app passwords:

- Users create one app password per program (up to 20) and confirm it with their account password; accounts without a password confirm with Google or Microsoft. It is shown once, with a button to copy it; the list shows creation and last use, and each one can be revoked.
- CalDAV accepts only app passwords, never the account password, so two-factor sign-in stays effective. A new account password revokes all app passwords.
- Every calendar the user can see appears as its own collection. The role decides as in the component: viewers can only read.
- Series and their detached occurrences are one resource, reminders are those of the signed-in user, attachments and chat stay in the component.
- With the feature `tasks` every collection also holds the calendar's tasks as `VTODO`, so they show up in Apple Reminders, Thunderbird, Evolution or Tasks.org (with DAVx⁵). Title, notes, due date and time, status, priority, effort, categories and the repetition go both ways; checklist, assignee, fixed categories and planned time stay in the component and are kept when a program changes the task. Completing a repeating task there creates the next one as in the component.
- Your backend implements the protocol described in `api/caldav.md` (`PROPFIND`, `REPORT` with `calendar-query`, `calendar-multiget` and `sync-collection`, `GET`, `PUT`, `DELETE`, `/.well-known/caldav`).

**This calendar uses other services** (feature `caldavAccounts`). Users connect up to 5 calendar accounts: Google and Microsoft (Outlook.com, Microsoft 365 for work and school) with a sign-in at the provider, Nextcloud, iCloud, mailbox.org, Fastmail or any other CalDAV server with server address, user name and password (for iCloud an app-specific password):

- The backend finds the calendars itself, keeps a copy and synchronizes every 15 minutes or when the user asks. The browser never talks to the other server.
- The calendars appear in the personal calendar next to the own ones with their name and color, never in team calendars; each one can be hidden, renamed and recolored here without changing the other server.
- Events can be edited, moved, repeated, detached and deleted like own events, including undo. Every change goes to the other server at once with `If-Match`; when the event changed there in the meantime, the user sees `eventChanged` and the dialog offers to reload.
- When the component writes an event, it changes only what it knows (title, place, description, times, repetition, exceptions, attendees and their answers, links, reminders, color) and keeps everything else of the original, for example the organizer, categories, attachments or properties of other programs.
- Calendars the other server marks read-only open in a view-only dialog.
- The **Calendar** field of the event dialog lists the own calendars with the right to add events and the writable CalDAV calendars, so new events can go there directly and existing ones can move between all of them. A move between the component's calendars uses `POST /events/{eventId}/move`; a move to or from CalDAV creates the event in the target and then deletes the original (attachments and chat stay in the trash of the original).
- Repetitions the simple fields cannot describe keep their original rule in `recurrence.rule` and additional dates in `recurrence.dates`, so editing the title of such a series in the component does not change its repetition on the other server.
- Credentials are stored encrypted by the backend. Only `https`, no private networks, every redirect checked again (see [Rules for the backend](10-backend.md#rules-for-the-backend)).

**Google and Microsoft.** The buttons **Connect with Google** and **Connect with Microsoft** appear for every provider the backend lists in `GET /caldav-accounts/oauth-providers`. The browser goes to the provider's sign-in page in the same window and comes back to Settings › Connections, which shows the result:

- The backend uses the authorization code flow with PKCE and a single-use `state` bound to the signed-in user, and asks only for access to the calendars (`https://www.googleapis.com/auth/calendar` or `Calendars.ReadWrite` with `offline_access`). Tokens are stored encrypted and renewed by the backend; the browser never sees them.
- Google calendars are read with the Calendar API list and synchronized over Google's CalDAV interface. Microsoft calendars go through Microsoft Graph; the backend turns each event or series with its exceptions and cancelled occurrences into one iCalendar object, so the component treats them like CalDAV. Outlook stores no links in events, but shows the Teams link of a meeting. Repetitions Outlook cannot store (several days of the month, additional dates) are refused with `recurrenceUnsupported`.
- When the provider no longer accepts the access, the account shows `oauthExpired` and **Reconnect**, which signs in again with the same account. Disconnecting revokes the access at Google.

**Setting up Google:**

1. In the Google Cloud Console create a project, turn on the **Google Calendar API** and the **CalDAV API** (otherwise connecting fails with `providerApiDisabled`) and configure the **OAuth consent screen** (app name, support email, privacy policy link, authorized domain) with the scopes `openid`, `email` and `https://www.googleapis.com/auth/calendar`.
2. Create an **OAuth client ID** of type **Web application** with the redirect URI `<API>/caldav-accounts/oauth/callback`, for example `https://api.example.com/api/caldav-accounts/oauth/callback`.
3. Give the backend the client ID and secret (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` in the test backend).
4. The calendar scope is a sensitive scope. Until Google has verified the app, at most 100 users can sign in and they see a warning; for the verification Google checks the consent screen, the privacy policy and the domain.

**Setting up Microsoft:**

1. In Microsoft Entra ID under **App registrations** register an app for **accounts in any organizational directory and personal Microsoft accounts**.
2. Add the platform **Web** with the redirect URI `<API>/caldav-accounts/oauth/callback` and create a client secret (it expires; renew it in time).
3. Add the delegated Microsoft Graph permissions `openid`, `email`, `offline_access` and `Calendars.ReadWrite`.
4. Give the backend the application ID and secret (`MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET`). Verify the publisher (Microsoft Partner Network) so that users see your name; some organizations only allow apps after an administrator agreed.

---

[← Previous](25-notifications.md) · [Contents](../../DEVELOPER_GUIDE.md) · [Next →](27-booking-pages.md)
