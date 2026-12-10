# 39. Online meetings

Events can get a Google Meet or Microsoft Teams link, created with one of the user's connected Google or Microsoft accounts (feature `meetingLinks`, needs `caldavAccounts`). A link is only created when the user asks for it in the event dialog, never automatically.

**For users**

- Under **Settings › Connections › Calendar accounts** every Google and Microsoft account shows its state for online meetings. **Enable online meetings** sends the user to the provider once more to allow creating meetings; afterwards the card says that meetings can be added. Calendars connected before keep working unchanged, the permission is only asked for on this button.
- Personal Microsoft accounts (outlook.com, hotmail.com …) cannot create Teams meetings; Microsoft only offers them for work and school accounts. Their card says so and shows no button.
- In the event dialog, tab **Details**, the switch **Add online meeting** adds a link when the event is saved. With more than one enabled account a list chooses the account. A saved meeting shows **Join Google Meet** or **Join Microsoft Teams** in the dialog and in the event preview. Turning the switch off removes the link when the event is saved; choosing another account replaces it.
- Without an enabled account the details tab only shows a hint where to enable online meetings.
- Detached occurrences of a series keep the link of the series. Moving an event to another calendar keeps its link. Duplicates get a new link of the same account.
- Members of a team calendar see and use the link of a team event, also when another member created it; they can only create new links with their own accounts.
- Disconnecting a Google or Microsoft account, or deleting the user, removes the links of that account from all events, also from team events.
- Public links never show the link. Calendar feeds contain it as `CONFERENCE`, invitation mails as an own line.

**For the host**

With `tenant` and the public backend everything is set up. With your own backend, extend the apps from [Sign-in with Google and Microsoft](38-sign-in-with-google-and-microsoft.md):

- **Google Cloud:** turn on the **Google Meet REST API** and add the scope `https://www.googleapis.com/auth/meetings.space.created` to the OAuth consent screen. It is a sensitive scope, so a published app needs Google's verification.
- **Microsoft Entra:** add the delegated permission `OnlineMeetings.ReadWrite`. It works for work and school accounts only.

| Request | Meaning |
| --- | --- |
| `GET /caldav-accounts` | `meetings` per account: `ready`, `available`, `unsupported` or `null` |
| `POST /caldav-accounts/oauth` | With `accountId` and `meetings: true` asks for the meeting permission |
| `POST /events`, `PUT /events/{id}` | `meeting`: left out keeps the meeting, `null` removes it, `{ accountId }` creates or keeps one |

Events return `meeting` as `{ provider, accountId, joinUrl }` or `null`. The backend creates Google Meet spaces (`POST /spaces`) and Teams meetings (`POST /me/onlineMeetings`) with the stored, encrypted tokens of the account; the browser never sees them. A Teams meeting that no event and no trash entry uses any more is deleted at Microsoft. Disconnecting an account or deleting the user removes the meetings of that account from all events and trash entries and deletes its Teams meetings first, while the access is still valid. Google Meet spaces cannot be deleted through the API and expire at Google. Error codes: `meetingUnsupported`, `meetingScopeMissing` and `meetingFailed`. Details are in the [REST contract](../../api/openapi.yaml).

Not available in local mode. Turn it off with `features: { meetingLinks: false }`; tenants can turn it off for their users in the dashboard.

---

[← Previous](38-sign-in-with-google-and-microsoft.md) · [Contents](../../DEVELOPER_GUIDE.md) · [Next →](40-resources.md)
