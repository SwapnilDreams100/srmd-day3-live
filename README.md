# SRMD Day 3 · Live deck

Session 3 of the SRMD USA AI Training (**Research, Content & Presentations**) as a live web deck.

- **Presenter** (`/present`) is the deck you share: it drives the slides and runs polls, and shows speaker notes and the next slide only when you press `N`.
- **Participants** (`/`) follow the presenter's slide on their own laptop or phone and answer polls.
- **Projector** (`/screen`) shows the current slide full-screen, with live poll results overlaid.

Everyone stays on the presenter's slide in real time over one WebSocket.

## Views

| URL | Who | What |
|---|---|---|
| `/` | Participants | Current slide + the live poll, if one is open |
| `/present` | Presenter (the window you share) | Full-screen slide with live poll results; notes, timer and help stay hidden until you open them (needs the presenter key) |
| `/screen` | Projector / Zoom share | Full-screen slide + poll results overlay |

**Presenter keys:** `←` `→` `space` `PgUp` `PgDn` to move, `N` speaker notes (with the next slide), `T` timer, `F` full screen, `G` go to slide, `?` help (also resets the current poll), `P` open or close the poll on the current slide, `R` reveal results. `/present` is safe to share as is: notes only appear when you press `N`. Use `/screen` only if you want a separate projector window.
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

The meeting follow-up tracker the deck links to lives in the Research Lab site ([`srmd-research-lab`](https://github.com/SwapnilDreams100/srmd-research-lab), served at https://srmd-research-lab.pages.dev/followup-tracker/), not in this repo.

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
