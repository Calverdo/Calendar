# 40. Resources

Events can book resources such as meeting rooms, desks, vehicles or devices (feature `resources`). The calendar does not decide what a resource is: whoever manages them creates **types** with their own fields (for example "Meeting room" with "Seats" and "Projector") and then the resources of these types. Resources belong either to a team or to the host.

**For users**

- In the event dialog, tab **Details**, the field **Resources** lists every resource the user may book, grouped by owner and type, with its state for the chosen time: free, booked, or not bookable at this time. Search filters the list. A resource shows **Needs confirmation** when a manager has to confirm its bookings.
- Saving books the chosen resources. When a resource is fully booked or not bookable at that time, the dialog names the resource and the first day with the problem and keeps the event open. For a series the first two years are checked; occurrences in the past are not.
- A booking that needs a confirmation is shown as **Waiting for confirmation** until a manager confirms or declines it. The person who booked gets a notification either way. Waiting bookings already hold the resource.
- Moving an event to another time books its resources again. Ending a series earlier keeps its bookings. Detached occurrences keep the resources of the series.
- The preview lists the booked resources with their state.
- **Find a time** also takes the chosen resources into account, also without attendees.
- The view **Resources** (shortcut `O`) shows a day with one column per resource and where each one is booked, filtered by type. It appears only when the user can book at least one resource.
- Others only ever see that a resource is booked, never by which event or whom.

**For team managers**

Owners, admins and managers of a team find the tab **Resources** in the settings of the team calendar:

- **Types** with name, symbol and up to 10 fields of the kinds text, number and yes or no.
- **Resources** with name, type, description, the values of the fields, how many bookings may overlap (`capacity`, for example 1 for a room or 20 for a pool of parking spaces), a buffer before and after every booking, whether bookings need a confirmation, and optionally the times at which the resource can be booked in a chosen time zone.
- **Booking requests** of resources that need a confirmation, to confirm or decline. A new request also arrives as a notification that opens this tab.

Members who may create events in the team can book its resources, also for events in their personal calendar. Deleting a resource removes its bookings from all events; deleting a team removes its resources.

**For the host**

The host provides resources for all users or only for members of chosen teams (`access: teams` with `teamIds`). They are managed with the host API key, the same way as host events in [Host events](37-host-events.md):

| Request | Meaning |
| --- | --- |
| `GET`, `POST /host/resource-types`, `PUT`, `DELETE /host/resource-types/{id}` | Types of the host |
| `GET`, `POST /host/resources`, `PUT`, `DELETE /host/resources/{id}` | Resources of the host |
| `GET /host/resource-requests` | Open bookings of host resources that need a confirmation |
| `POST /host/resource-requests/decide` | `{ eventId, resourceId, decision: "confirmed" \| "declined" }` |

Teams use the same requests under `/teams/{teamId}/…` with a session. For all users there are `GET /resources`, `POST /resources/occupancy` (only busy times, never details), `GET /resource-requests` and `POST /resource-requests/decide`. Events book with `resources: [{ resourceId }]` in `POST /events` and `PUT /events/{id}`; left out keeps the bookings. Events return `resources` as `{ resourceId, name, icon, status }`. Conflicts answer `409` with `resourceConflict` or `resourceUnavailable` plus `resourceId` and `date`. Every change sends `{ "type": "resources.changed" }` over the live connection. Limits: 50 types and 500 resources per team and for the host, 10 resources per event. Details are in the [REST contract](../../api/openapi.yaml).

**Booking pages**

A booking page can book resources with every booking (**Book resources too**), for example the meeting room for every consultation. Only resources the owner of the page may book and that need no confirmation can be chosen; the page then only offers times at which all of them are free.

**Data protection**

Bookings are stored with the event. Managers who confirm bookings see the title, the time and who booked; everyone else only sees that the resource is booked. Calendar feeds contain the confirmed resources as `RESOURCES`.

Not available in local mode. Turn it off with `features: { resources: false }`; tenants can turn it off for their users in the dashboard. Without the feature the field, the view, the settings tab and the booking page option are hidden; `views` without `resources` hides only the view.

---

[← Previous](39-online-meetings.md) · [Contents](../../DEVELOPER_GUIDE.md)
