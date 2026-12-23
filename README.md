# MEMORA · Wearable memory assistant

**Hrigarth Yadav** · Galactic Blue companion app

During a lecture, a professor changes one deadline. Save a short note or record with permission, then search for the assignment later.

## Run locally

From the repository root with Python 3 installed, run

```sh
python -m http.server 8000 --directory app
```

Open [localhost:8000](http://localhost:8000). On Windows, use `py` if needed. For microphone access use localhost or HTTPS and allow browser permission.

## Try the timeline

1. Add a note titled “Python assignment” with “Report due Friday”.
2. Star it and search for “Friday”. Check the saved note after refreshing.
3. Open the recording studio from the glowing microphone. Confirm participant consent, record a short clip, stop and give it a title. Add descriptive notes so the recording can be found by keyword.
4. Create a reminder for the deadline.

Text and preferences use localStorage. Audio uses IndexedDB. Clearing site data can erase both. If a save fails, keep the tab open and retry before leaving. Google Fonts may be requested on startup.

## Prototype boundaries

The wearable connection is simulated. Ask MEMORA searches local text by keyword. Automated transcripts, daily AI summaries and automatic deadline extraction remain planned features.

## Checks

Run `node tests/check.cjs` using Node 18 or newer. See [test scope](docs/TEST_REPORT.md), [frontend changes](docs/FRONTEND_REPORT.md), [task plan](docs/TASK_PLAN.md) and [review](docs/FINAL_REPORT.md).
