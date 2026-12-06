# DayOS

A private, password-locked day planner. One page, no backend, no build step.

- **Today** – a drag-and-drop timeline built from weekday and weekend templates, plus Today's mission from the roadmap. Ticking a block ticks its roadmap item.
- **Roadmap** – a 16-week, day-by-day plan (ML foundations, transformers, an audio sound-event-detection model, LLM pre/post-training, audio LMs, interviews) with levels and XP per skill track.
- **Day templates** – the weekday and weekend schedules each new day is filled from (Today → Templates).
- **Focus Board** – one board with a block per track (office, papers, ML theory, courses, LLM, audio build, DSA, system design, career, books, life). Each track opens into four priority blocks. Quick add asks track, priority, timer length and due date up front.
- **Timer** – 45-minute focus blocks; when one ends you choose a break or Skip break (both lengths adjustable). Start a timer from any task or learning item; every session is logged against it, so you can see time spent per task, per area, per day and per week.
- **Learning** – courses, papers, articles, books with checklists and progress.
- **Analytics** – where you stand per track against weekly targets, written insights (biggest gap, most skipped block, best day), a month sheet of every day × every track with CSV export, plus trends.
- **Settings** – change password, areas, day range, auto-lock, export/import backup.

## Privacy model

Everything you enter is encrypted in your browser with AES-256-GCM, using a key derived from your password with PBKDF2 (250k iterations). The encrypted blob lives only in that browser's `localStorage`. Nothing is sent anywhere and nothing is stored in this repository. If you forget the password the data cannot be recovered, so export a backup from Settings now and then.

Because the data never leaves the browser, each browser/device has its own copy. Use Export / Import to move it.

## Run it

- **GitHub Pages**: Settings → Pages → Deploy from branch `main`, folder `/ (root)`. Open the Pages URL.
- **Locally**: open `index.html` directly, or serve the folder (`python3 -m http.server`) and open `http://localhost:8000`.

The Web Crypto API needs a secure context (https, localhost or a local file), which all of the above satisfy.

## Shortcuts

`1`–`7` switch sections · `Space` start / pause timer · `R` restart timer · `N` new block / task · `T` theme · `L` lock · `←` `→` change day

## Files

- `index.html` – shell and lock screen
- `styles.css` – design tokens, dark and light themes
- `app.js` – state, encryption, Today, timer, learning, analytics charts, settings
- `plan.js` – tracks, day templates, roadmap engine, levels/XP, Focus Board, insights, month sheet
- `roadmap-data.js` – the 16-week curriculum (pure data)
