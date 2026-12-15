# SRMD Day 3 · Live deck

Session 3 of the SRMD USA AI Training (**Research, Content & Presentations**) as a live web deck.

- **Presenter** (`/present`) drives the slides, sees speaker notes and the next slide, and runs polls.
- **Participants** (`/`) follow the presenter's slide on their own laptop or phone and answer polls.
- **Projector** (`/screen`) shows the current slide full-screen, with live poll results overlaid.

Everyone stays on the presenter's slide in real time over one WebSocket.

## Views

| URL | Who | What |
|---|---|---|
| `/` | Participants | Current slide + the live poll, if one is open |
| `/present` | Presenter | Slide, next slide, notes, timer, poll controls (needs the presenter key) |
| `/screen` | Projector / Zoom share | Full-screen slide + poll results overlay |

**Presenter keys:** `←` `→` `space` to move, `P` to open or close the poll on the current slide, `R` to reveal results.
To skip the key prompt, open `/present?key=YOUR_KEY` (the key is kept for the browser tab only).

## Polls

Polls are attached to slides in [`polls.json`](polls.json):

| Slide | Poll | Type |
|---|---|---|
| 8 | Have you used Deep Research before? | choice |
| 10 | Which would help your seva team most? | choice |
| 15 | Run Deep Research 10 times: how many sources overlap? | quiz (answer: under 2%) |
| 18 | While it runs: what would you add to the drone plan? | text |
| 29 | How do you learn best? | choice |
| 36 | One question you'll research this week | text |

On a poll slide the presenter clicks **Open voting**, then **Reveal results** when ready. Results appear **on the slide itself**: each option tile gets a vote bar along its bottom edge and a percentage badge in a clear corner, the quiz answer turns green, and a live vote counter sits top-right. Text polls show the answers beside the slide. Participants can change their answer until voting closes. Text polls take up to 3 short answers per person.

Votes live in memory: restarting the server clears them, which is fine for one live session.

## Take-home: Meeting Follow-up Tracker

Lab 4's take-home (the meeting follow-up tracker) lives in [`public/followup-tracker/`](public/followup-tracker/). It is plain HTML with no build step and no external scripts (only Google Fonts), and it is independent of the live deck: no WebSocket, no shared state.

| File | Served at | Purpose |
|---|---|---|
| `index.html` | `/followup-tracker/index.html` | The tracker. Shows overdue, due-today and upcoming follow-ups, and writes a natural reminder message to copy in one click. Data stays in the browser (localStorage). |
| `lab.html` | `/followup-tracker/lab.html` | The participant guide (demo, AI extraction, load and remind, take-home prompt). |
| `sample-meeting-notes.txt` | `/followup-tracker/sample-meeting-notes.txt` | Mock AI meeting notes for the exercise. All names are fictional. |

Use the full `index.html` path: the server does not resolve bare folder URLs.

- The tracker stores no phone numbers and opens no messaging app. Reminders are copied and sent by the person.
- Sample data dates are relative to today, so the demo always has overdue, due-today and upcoming items. Settings > "Reset to sample data" restores it.

## Updating the slides

The deck is exported from `Day3A_Deep_Research.pptx` into `public/deck.json` and `public/media/`.
To refresh after editing the PowerPoint, run `python3 tools/export_deck.py path/to/Day3A_Deep_Research.pptx`, then commit and push. Render redeploys automatically.

## Run locally

```bash
npm install
PRESENTER_KEY=choose-a-key npm start   # http://localhost:3000
npm test                               # smoke test: auth, slide sync, voting
PK=<presenter key> node test/polls_live.js   # tests every poll on the live site, then resets them
```

## Deploy on Render

This repo includes a [`render.yaml`](render.yaml) blueprint (free web service, Node, health check on `/healthz`).

1. In Render: **New → Blueprint** → pick this repo → **Apply**.
2. Render generates a random `PRESENTER_KEY`. Find it under the service's **Environment** tab, or set your own.
3. Share the service URL with participants, open `/present` yourself, and put `/screen` on the projector.

Free Render services sleep after about 15 minutes idle and take up to a minute to wake. Open the site a few minutes before the session starts.

---
SRMD USA · AI Training · by SRMD Tech Team
