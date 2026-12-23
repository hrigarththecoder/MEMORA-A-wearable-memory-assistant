# MEMORA companion app
By Hrigarth Yadav

## Product brief

Students can lose track of deadlines and decisions buried in lecture or meeting notes. MEMORA lets them save a short typed memory and find it later. The screen shows Add memory, a search field, a Starred filter and a newest-first timeline with timestamps and categories. This prototype uses local browser storage. It does not connect to hardware or record audio.

## Antigravity prompt

Work on gadget-upgrade. Inspect app/index.html and preserve the existing README. Build on the current single-page prototype with plain HTML, CSS and JavaScript. Keep the dark green header, lime action button and responsive cards. Tapping Add memory opens a form for a title, category and note. Save rejects blank input and inserts a timestamped card at the top. Cancel closes the form without saving. Search should filter as you type across titles, notes and categories. Star toggles a favourite and Starred filters the timeline. Confirm before deleting. Persist changes in localStorage and label sample data. Add a category filter that works alongside search and stars. Test at mobile and desktop sizes. Fix errors and rerun tests. Commit only verified changes to gadget-upgrade.

## Try it

Open app/index.html in a browser. Add a lecture titled Python with the note “Report due Friday”. Star it, refresh, search for Friday and toggle Starred. Confirm that the lecture remains visible. Delete it and refresh to verify removal.

The initial prototype was built with Codex. Event handlers passed a Node test with simulated browser controls and storage. Browser layout and real storage still need verification.
