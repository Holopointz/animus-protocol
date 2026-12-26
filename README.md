# ANIMUS PROTOCOL

A modern 3D take on classic Asteroids starring the **Animus** deep space ship, with eight sectors from the Sun to Uranus. Built with three.js. No build step.

## Play it

Run `node serve.mjs` in this folder and open http://localhost:8420.

Jump straight to a sector with `?level=1` to `?level=8`, for example http://localhost:8420/?level=8.

## Controls

A D or arrows rotate, W S thrust and brake, Space fires, Shift or B boosts, Q E R F or mouse drag looks around, V switches between the chase and overhead views, hold C for controls, P or Esc pauses.

## Where things are

| Path | What it is |
| --- | --- |
| `js/main.js` | Game flow, camera, collisions, lightspeed jump, sector arrivals |
| `js/sky.js` | Nebulas, black hole, stars, planets |
| `js/fx.js` | Explosions, smoke, sparks, lasers, engines, shield |
| `js/assets.js` | Loading and the hull and rock materials |
| `js/comms.js` | Ani's Neural Link monitor: slide in, signal lock, her clip, tube switch-off, slide out. `LINK` at the top sets size, position and timing (`middle` is its height on screen; the arrival title moves aside for it on its own) |
| `js/lettering.js` | Planet names for the arrival title, as shapes |
| `js/audio.js` | Drum sequencer and sound effects. `VOL` near the top sets the level of each Braindance Studio sound (`animus_engines`, `asteroid_explosion`, `launch_button`, `player_destroyed`, `ship_thrusters` in `assets/sounds`) |
| `js/gfx.js` | Renderer, bloom, lens and film look |
| `js/lens.js` | Out-of-focus grit and dust thrown at the camera by close blasts and hits. `LENS.strength` at the top sets how much (0 is off, 1 is the default) |
| `assets/video` | Ani's transmissions, one per sector, copied unchanged from the finished renders |

## Ani's transmissions

| Sector | Planet | Clip in `assets/video` | Line |
| --- | --- | --- | --- |
| 1 | Sun | `ani_01_sun.mp4` | This is the ANIMUS, is anybody out there? Current trajectory is an asteroid field, I've got no choice but to try to navigate through it. |
| 2 | Mercury | `ani_02_mercury.mp4` | Still no response on any frequency. Sensors are picking up a debris field ahead, looks like something didn't survive whatever's out here. |
| 3 | Venus | `ani_03_venus.mp4` | Three days of silence now. I'm rerouting power to long-range comms, but honestly, I don't know if anyone's listening anymore. |
| 4 | Earth | `ani_04_earth.mp4` | Fuel reserves are lower than I'd like and I still don't have a fix on where 'home' even is from here. One system at a time, Ani. One system at a time. |
| 5 | Mars | `ani_05_mars.mp4` | I talked to my own ship for six hours straight yesterday just to hear a voice. That's probably not a good sign. |
| 6 | Jupiter | `ani_06_jupiter.mp4` | Something's wrong with the hull integrity readings—minor for now, but I don't have the parts to fix it if it gets worse. I need to keep my eyes peeled for metals. |
| 7 | Saturn | `ani_07_saturn.mp4` | I don't remember the last time I slept properly. If anyone out there can hear this, please, I just need a response—anyone! |
| 8 | Uranus | `ani_08_uranus.mp4` | The nav computer just went dark! I'm flying blind now. If I can just get through this damn asteroid field, I can reroute power from shields to boost the signal. |

Lines, caption timing and per-clip volume are in `ANI` in `js/config.js`. Each entry names its planet, and the browser console reports it if that ever stops matching the sector.

To replace a clip, keep the file name, then update its caption times. The clips play as they are: the radio effect on her voice is added live by the game, so the files need no filter or transitions baked in.

Sound settings near the top of `js/audio.js`:

- `RADIO`: her volume, the static, how narrow and gritty the radio is, and how far music and effects dip while she talks.
- `CHARGE`: the pipe organ wind-up before a jump, and how far the ship's engines step back for it.

## The title lettering

"ANIMUS PROTOCOL" is the Open Star typeface (by Ryomiscie), stored as two shapes in `index.html` (`t-animus`, `t-protocol`). The menu stacks them and the loading screen sets them in one line. The planet names in the arrival titles use the same typeface, stored in `js/lettering.js`; a name missing there falls back to the interface font. No font file is loaded or shipped.
