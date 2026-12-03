# rhythm-runner-reimagined-beta
# GDR replay diagnostic

For a local diagnostic, serve the repository (for example, `python3 -m http.server 8787`) and run `node tools/replay-gdr.js /path/to/Dash.gdr.json`. This optional tool requires Playwright and Chromium; set `CHROMIUM_PATH` if Chromium is not at `/usr/bin/chromium`. An optional URL and 60 Hz frame offset can be supplied as the second and third arguments.

The diagnostic loads the named bundled level and replays player-one jump inputs with collisions enabled. It reports the first failure and the nearby recorded checkpoint. Inputs are rounded to the game's 60 Hz input boundary, so a 240 Hz macro is only an approximation; recorded checkpoints are reported as reference data and are not applied to the player.
