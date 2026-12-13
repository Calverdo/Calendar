# 40. Resources

Events can book resources such as meeting rooms, desks, vehicles or devices (feature `resources`). The calendar does not decide what a resource is: whoever manages them creates **types** with their own fields (for example "Meeting room" with "Seats" and "Projector") and then the resources of these types. Resources belong either to a team or to the host.

**For users**

- Team resources are booked by events in the calendars of their team only. The personal calendar can only book resources of the host that the host allows for personal booking. In the event dialog, tab **Details**, the field **Resources** lists every resource the user may book in that calendar, grouped by owner and type, with its state for the chosen time: free, booked, or not bookable at this time. Search filters the list. A resource shows **Needs confirmation** when a manager has to confirm its bookings.
- Saving books the chosen resources. When a resource is fully booked or not bookable at that time, the dialog names the resource and the first day with the problem and keeps the event open. For a series the first two years are checked; occurrences in the past are not.
- A booking that needs a confirmation is shown as **Waiting for confirmation** until a manager confirms or declines it. The person who booked gets a notification either way. Waiting bookings already hold the resource.
- Moving an event to another time books its resources again. Ending a series earlier keeps its bookings. Detached occurrences keep the resources of the series.
- The preview lists the booked resources with their state.
- **Find a time** also takes the chosen resources into account, also without attendees.
- **Resource bookings** in the menu of the calendar (shortcut `O`) lists the resources that calendar can book, grouped by type. Choosing one hides the own events and shows when the resource is booked: solid grey blocks are fully booked, lighter ones show how many of its bookings are taken (for example "2 of 5 booked"), striped ones are outside its bookable hours. Day, week and month view work, a list in the bar switches to another resource, and **Close** or `Esc` brings the events back. Clicking a free time opens a new event with the resource already chosen; in the month view a day opens its day view first, and closed hours are only shown in the day and week view. The entry appears only in calendars with at least one such resource.
- In the event dialog the calendar symbol next to a resource shows the same for that resource; the dialog steps aside. Clicking a free time takes it for the event, keeps its length, adds the resource if it was not chosen yet and brings the dialog back; **Back to the event** returns without a change. Screen readers announce the free times as "Book the resource" or "Use this time" instead of "New event".
- Others only ever see that a resource is booked, never by which event or whom.

**For team managers**

Owners, admins and managers of a team find the tab **Resources** in the settings of the team calendar, also as **Manage resources** in the menu of the team calendar. A switch at the top changes between the resources and their types:

- **Types** with name, symbol and up to 10 fields of the kinds text, number and yes or no.
- **Resources** with name, type, description, the values of the fields, how many bookings may overlap (`capacity`, for example 1 for a room or 20 for a pool of parking spaces), a buffer before and after every booking, whether bookings need a confirmation, and optionally the times at which the resource can be booked in a chosen time zone.
- **Booking requests** of resources that need a confirmation, to confirm or decline. A new request also arrives as a notification that opens this tab.

Members who may create events in the team can book its resources in the team's calendars. An event that books resources can only move to a calendar that can book them too (`409` with `resourceTeamMismatch`). Deleting a resource removes its bookings from all events; deleting a team removes its resources.

**For the host**

The host provides resources for the calendars of all teams or only of chosen teams (`access: teams` with `teamIds`). With `personalBooking: true` they can also be booked in personal calendars: by every user with `access: all`, by the members of the chosen teams with `access: teams`. Desks, parking spaces or pool cars are typical for this. They are managed with the host API key, the same way as host events in [Host events](37-host-events.md):

| Request | Meaning |
| --- | --- |
| `GET`, `POST /host/resource-types`, `PUT`, `DELETE /host/resource-types/{id}` | Types of the host |
| `GET`, `POST /host/resources`, `PUT`, `DELETE /host/resources/{id}` | Resources of the host |
| `GET /host/resource-requests` | Open bookings of host resources that need a confirmation |
| `POST /host/resource-requests/decide` | `{ eventId, resourceId, decision: "confirmed" \| "declined" }` |

Teams use the same requests under `/teams/{teamId}/…` with a session. For all users there are `GET /resources`, `POST /resources/occupancy` (only busy times, never details), `GET /resource-requests` and `POST /resource-requests/decide`. Events book with `resources: [{ resourceId }]` in `POST /events` and `PUT /events/{id}`; left out keeps the bookings. Events return `resources` as `{ resourceId, name, icon, status }`. Conflicts answer `409` with `resourceConflict` or `resourceUnavailable` plus `resourceId` and `date`. Every change sends `{ "type": "resources.changed" }` over the live connection. Limits: 50 types and 500 resources per team and for the host, 10 resources per event. Details are in the [REST contract](../../api/openapi.yaml).

**Booking pages**

A booking page can book resources with every booking (**Book resources too**), for example the meeting room for every consultation. Only resources its calendar can book and that need no confirmation can be chosen; the page then only offers times at which all of them are free.

**Data protection**

Bookings are stored with the event. Managers who confirm bookings see the title, the time and who booked; everyone else only sees that the resource is booked. Calendar feeds contain the confirmed resources as `RESOURCES`.

Not available in local mode. Turn it off with `features: { resources: false }`; tenants can turn it off for their users in the dashboard. Without the feature the field, the menu entry, the settings tab and the booking page option are hidden.

---

[← Previous](39-online-meetings.md) · [Contents](../../DEVELOPER_GUIDE.md)
