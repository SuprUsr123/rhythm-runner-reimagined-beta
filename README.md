# rhythm-runner-reimagined-beta
# GDR replay diagnostic

For a local diagnostic, serve the repository (for example, `python3 -m http.server 8787`) and run `node tools/replay-gdr.js /path/to/Dash.gdr.json`. This optional tool requires Playwright and Chromium; set `CHROMIUM_PATH` if Chromium is not at `/usr/bin/chromium`. An optional URL and 240 Hz tick offset can be supplied as the second and third arguments.

The diagnostic loads the named bundled level and replays player-one jump inputs with collisions enabled. It reports the first failure and the nearby recorded checkpoint. Input edges are replayed at the engine's 240 Hz physics substeps (rounded to the closest substep for other recording rates). Channel direction triggers are checked at each physics substep; other triggers and camera update at 60 Hz. Time-warped gameplay can change the number of physics substeps per frame. Recorded checkpoints are reference data and are not applied to the player.
