# Lab 6: Meeting Follow-up Tracker

A self-contained take-home. Nothing in this folder depends on the rest of the repo.

| File | Purpose |
|------|---------|
| `index.html` | The Follow-up Tracker. Shows overdue, due-today and upcoming follow-ups, and writes a natural reminder message to copy in one click. Data stays in the browser (localStorage). |
| `lab.html` | The participant guide for Lab 6 (demo, AI extraction, load and remind, take-home prompt). |
| `sample-meeting-notes.txt` | Mock AI meeting notes for the exercise. All names are fictional. |

Plain HTML, no build step, no external scripts (only Google Fonts).

## Where it lives here

This folder sits in `public/followup-tracker/`, so the live deck server serves it as static files:

- Tracker: `/followup-tracker/index.html`
- Participant guide: `/followup-tracker/lab.html`
- Sample notes: `/followup-tracker/sample-meeting-notes.txt`

Use the full `index.html` path (the server does not resolve bare folder URLs). It is independent of the live deck: no WebSocket, no shared state.

## Notes

- The tracker stores no phone numbers and opens no messaging app. Reminders are copied and sent by the person.
- Sample data dates are relative to today, so the demo always has overdue, due-today and upcoming items. Settings > "Reset to sample data" restores it.
