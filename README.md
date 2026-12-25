# Phaser Range

A Star Trek holodeck VR game for the Quest 3, built as one file: `index.html`. three.js r128, WebXR, PeerJS for a two-player subspace link, WebAudio for every sound. Served from GitHub Pages; open it in the Quest Browser and press ENTER THE HOLODECK.

Three programs run from the LCARS console on the weapon table:

- **Phaser Range** — light-targets and a training remote with a ten-cell hull, on a four-minute clock.
- **Velocity** — the disc that runs the walls and comes for you; Janeway rounds when two are linked.
- **Calisthenics** — Klingons and Nausicaans with bat'leths and long blades, in a crumbled arena at noon or on Qo'noS under the green moon.

The feel is the point: everything is gripped, holstered, thrown and caught by hand; a wrist line hauls lost weapons back; the instructions are a PADD you pick up off the table and park in the air wherever you like to read.

## Layout

| Path | What it is |
| --- | --- |
| `index.html` | The whole game. The only file GitHub Pages needs. |
| `harness/` | The offline test harness: `node harness/run.js` boots the page in a `vm` context against a behavioural three.js double (`fake-three.js`) and runs the suites (`suite-00` … `suite-22`, 761 assertions at v0.28). No browser, no GPU; a few seconds. |
| `rt/` | The real-browser rig: `serve.js` serves `index.html` with a local three.js in place of the CDN; `drive.js` walks every room in headless Chrome and collects console and page errors; `views.js` and `look*.js` take scripted screenshots. `npm run lint` extracts the script blocks and runs ESLint over them. |
| `tools/type1-decimate.py` | Quantises the Type 1 phaser mesh that is embedded in `index.html` as `TYPE1_MESH`. |

## Testing

```
node harness/run.js                      # the offline suites
cd rt && npm install                     # three@0.128.0, puppeteer-core, eslint
npm run lint                             # static pass over the page's script
node serve.js & node drive.js            # the smoke run in headless Chrome (needs Chrome; set CHROME=/path/to/chrome if it is not at /usr/bin/google-chrome)
```

`drive.js` and `views.js` write screenshots into `rt/shots/` and `rt/views/`.

## Desktop controls

Click ON A DESK. WASD moves, the mouse aims, left button fires (hold to charge, release for a bolt; hold on past a full charge and it vents as a beam), the wheel sets the power, B or 1–9 pick a weapon, 0 the PADD (`[` `]` turn its pages), X drops, T casts the line, Space dashes, P pauses, Enter begins.
