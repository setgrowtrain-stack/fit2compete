# Fit 2 Compete page source

The live page (`index.html` at the repo root) is built from these files:

- `v1_index.html`: the original page.
- `patch_index.py` + `patch_extra.py` + `patch_fast.py` (fast start): patch it and append the modules: `v2module.js`, `holo.js` (3D body, layers), `workout.js` (timer, warm-ups, where-mode), `wear.js` (wearables, WHOOP), `supp.js` (supplement review), `pain.js` (pain map), `setup.js` (Setup page, dark theme), `cards.js` (WHOOP detail screens, WHOOP-style scan cards, scan sheet), `water.js` (water card on Today; concatenated before wear.js), `library.js` (exercise library), `focus.js` (one exercise at a time during a workout, supersets), `family.js` (family invites on Settings, accept banner), `coachplan.js` (Coach tab: My plan as tappable rows with a detail sheet, and Ask your coach; Settings as four rows using the same sheet), `nest.js` (Today, Supps, Meals and Workouts as rows that open the same sheet; Workouts keeps one exercise at a time once a workout starts), `adapt.js` (v2.31 the plan follows the athlete: return-to-training ramp after 10+ days off, weekly volume build on plan.volume muscles through F2C_extra, eating vs target, show decision day, new scan or changed setup answers send an automatic plan update to the coach; Today card "Your plan right now" with research sources), `daily.js` (v2.30 simple daily check-off on Today: one tap per meal or supplement stack, All done as planned, late-tap time question, editable done time, Not quite sheet, 2-hour fiber spacing), `tour.js` (v2.18 guided tour: offer card, tab-by-tab spotlight with captions and voice clips in `/tour/<step id>.mp3`; replay from Settings).
- `bp3d/`: scripts that bake `vendor/anatomy.bin` and `vendor/organs.bin` from BodyParts3D (CC BY 4.0).

Build (paths inside the scripts point to /home/claude/v2; copy these files there first):

    python3 patch_index.py v1_index.html index.html v2module.js
    cp index.html site/
    B=$(grep -oE 'F2C_BUILD="[0-9]+"' index.html | head -1 | grep -oE '[0-9]{6,}'); echo "{\"v\": \"$B\"}" > site/version.json; sed -i -E "s/^const SHELL=.*$/const SHELL=\"f2c-shell-$B\";/" site/sw.js
    node -e "new (require('vm').Script)(require('fs').readFileSync('site/sw.js','utf8'))" && echo sw.js OK

version.json must match F2C_BUILD or the app blocks plan changes. Backend is `backend/Code.gs` (Apps Script).

## Exercise library data (v2.7)
`site/lib/exercises.json` and `site/lib/img/<id>/0.jpg, 1.jpg` come from Free Exercise DB (public domain, https://github.com/yuhonas/free-exercise-db).
To rebuild: `git clone --depth 1 https://github.com/yuhonas/free-exercise-db /home/claude/ext/fedb`, then `python3 -I build_lib.py` (shrinks photos to 360 px, writes the compact JSON). Copy `lib/` into the repo root.

## Tour voice (v2.18)
The clips in `/tour/` were made in Google AI Studio (aistudio.google.com/generate-speech, Gemini 3.8 Flash TTS, The Everyday Assistant template, voice Fola, style "Bright, sunny, welcoming morning greeting with a subtle vocal smile and crisp pacing"). The whole script (the STEPS text in tour.js, with <long pause> between steps) was generated as one clip, then cut at the 8 longest pauses with ffmpeg into mono 64 kbps MP3s. If you change a step's text, regenerate and recut so the voice matches the captions.

Since v2.22 each clip is named by its step id (welcome, today, workouts, meals, supps, body, pain, coach, answers, devices, settings, done). The pain, answers, devices and settings clips were generated Nov 29 as one clip and cut at the 3 longest pauses.
