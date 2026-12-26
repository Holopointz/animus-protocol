// ANIMUS PROTOCOL v2 - configuration.
// PLAYER / ASTEROID / LOOT numbers are the original game's balance, untouched.
export const PLAYER = {
  ROTATION_SPEED: 3.2, THRUST_POWER: 18, DRAG: 0.985, MAX_SPEED: 22, SHOOT_COOLDOWN: 0.18, BULLET_SPEED: 55, BULLET_LIFETIME: 1.9,
  SHIELD_MAX: 100, HULL_MAX: 100, SHIELD_REGEN: 1, LIVES: 3, RESPAWN_INVULNERABILITY: 3, HIT_DAMAGE: 30, HIT_GRACE: 0.75, RADIUS: 1.5,
  BOOST_MULTIPLIER: 1.25, BOOST_BURST: 42, BOOST_COOLDOWN: 1.4, BOOST_DURATION: 0.28, BOOST_HOLD_DURATION: 0.7, BOOST_DISTANCE_FRACTION: 0.32,
  RUBBERBAND_STRENGTH: 5, RUBBERBAND_DAMPING: 0.97, CENTER_HOLD_RADIUS: 1.2, MAX_OFFSET: 55, MANUAL_THRUST_SCALE: 0.55
};
export const ASTEROID = {
  RADIUS: { large: 4, medium: 2, small: 1 }, POINTS: { large: 50, medium: 100, small: 200 }, MIN_SPEED: 2, MAX_SPEED: 8,
  LOOT_DROP_CHANCE: 0.35, SPAWN_MARGIN: 6, BOUNDARY: { x: 36, y: 24 }
};
export const LOOT = {
  BATTERY_CHANCE: 0.25, FOOD_CHANCE: 0.35, SCRAP_CHANCE: 0.40, BATTERY_SHIELD: 50, FOOD_SPEED_BUFF: 0.25, FOOD_DURATION: 6, FOOD_MAX_STACKS: 5,
  SCRAP_HEAL: 30, POINTS: { battery: 10, food: 5, scrap: 15 }, COLLISION_RADIUS: 2.4, DRIFT_SPEED: 1.8, LIFETIME: 28, WARN_TIME: 4, WARN_BLINK_HZ: 4
};
export const WORLD_SIZE = 100;
export const CAMERA = {
  // Chase view: low, close and behind the ship like a car's surround view. Tactical: the classic overhead framing, but nearer.
  CHASE: { dist: 10.5, height: 5.1, lookAhead: 5.2, fov: 56, yawLag: 4.2 }, TACTICAL: { dist: 23, height: 0, lookAhead: 1.5, fov: 52 },
  BOOST_FOV: 14, LOOK_SPEED: 1.6, YAW_MAX: 2.6, PITCH_MAX: 0.75, MOUSE_SENS: 0.0026
};
// sun: direction the light comes from (game space: +Y ahead at level start, +Z up). planet: direction, angular placement and size.
export const LEVELS = [
  { name: 'Sun', title: 'THE FURNACE', count: 3, speed: 0.6, bpm: 84, rock: 'lava', rockTint: [1.0, .86, .74], tint: '#ffb15a',
    planet: { kind: 'sun', dir: [.18, 1, -.10], dist: 900, radius: 330, spin: .008 }, sun: { dir: [.18, 1, -.02], color: [1, .72, .42], power: 5.2, flare: 1.0 },
    fill: [.42, .19, .08], sky: 1.0, bloom: .13, dust: [1, .55, .2] },
  { name: 'Mercury', title: 'SCORCHED CLIFFS', count: 4, speed: 0.7, bpm: 90, rock: 'fracture', rockTint: [.92, .84, .76], tint: '#5fd9d0',
    planet: { kind: 'rock', map: 'mercury', dir: [-.42, 1, -.30], dist: 900, radius: 270, spin: .012, lit: .62 }, sun: { dir: [.95, .35, .42], color: [1, .93, .82], power: 5.4, flare: .9 },
    fill: [.10, .24, .25], sky: 1.05, dust: [.5, .9, .9] },
  { name: 'Venus', title: 'PILLARS OF ACID', count: 5, speed: 0.8, bpm: 98, rock: 'rubble', rockTint: [1.05, .95, .62], tint: '#d8e05a',
    planet: { kind: 'cloudy', map: 'venus', dir: [.50, 1, -.36], dist: 900, radius: 310, spin: .01, atmo: [1, .80, .36], atmoPower: .7, lit: .34 }, sun: { dir: [-.9, .55, .45], color: [1, .93, .70], power: 5.0, flare: .85 },
    fill: [.17, .24, .10], sky: 1.1, dust: [.9, 1, .4] },
  { name: 'Earth', title: 'THE BLUE WE LEFT', count: 6, speed: 0.9, bpm: 106, rock: 'rubble', rockTint: [.95, .95, 1.0], tint: '#6db4ff',
    planet: { kind: 'earth', map: 'earth', dir: [.10, 1, -.52], dist: 900, radius: 430, spin: .006, atmo: [.22, .50, 1], atmoPower: 1.5, lit: .52 }, sun: { dir: [-.92, -.02, .40], color: [1, .96, .90], power: 5.2, flare: 1.0 },
    fill: [.08, .17, .34], sky: 1.0, bloom: .17, dust: [.6, .8, 1], moon: true },
  { name: 'Mars', title: 'CRIMSON VEIL', count: 7, speed: 1.0, bpm: 114, rock: 'red', rockTint: [1.1, .86, .74], tint: '#ff6a55',
    planet: { kind: 'rock', map: 'mars', dir: [-.46, 1, -.26], dist: 900, radius: 300, spin: .012, atmo: [1, .52, .32], atmoPower: .6, lit: .80 }, sun: { dir: [.85, .6, .35], color: [1, .86, .74], power: 5.0, flare: .9 },
    fill: [.27, .10, .10], sky: 1.2, dust: [1, .45, .35], moon: true },
  { name: 'Jupiter', title: 'GRAVEYARD OF A STAR', count: 8, speed: 1.2, bpm: 122, rock: 'iron', rockTint: [1.0, .92, .84], tint: '#7dffb0',
    planet: { kind: 'gas', map: 'jupiter', dir: [.36, 1, -.30], dist: 900, radius: 400, spin: .02, atmo: [.80, .95, .84], atmoPower: .28, lit: .62 }, sun: { dir: [-.95, .3, .35], color: [1, .95, .88], power: 5.0, flare: .8 },
    fill: [.10, .25, .17], sky: 1.25, dust: [.6, 1, .8], pulsar: { dir: [-.62, 1, .10], color: [.55, .85, 1] } },
  { name: 'Saturn', title: 'CATHEDRAL OF RINGS', count: 9, speed: 1.4, bpm: 130, rock: 'ice', rockTint: [1.0, .97, .94], tint: '#c79bff',
    planet: { kind: 'gas', map: 'saturn', dir: [-.30, 1, -.24], dist: 950, radius: 285, spin: .018, atmo: [1, .86, .62], atmoPower: .35, lit: .60, rings: true }, sun: { dir: [.9, .45, .55], color: [1, .95, .86], power: 5.2, flare: .9 },
    fill: [.19, .16, .29], sky: 1.05, dust: [.85, .75, 1] },
  { name: 'Uranus', title: 'EVENT HORIZON', count: 10, speed: 1.6, bpm: 140, rock: 'ice', rockTint: [.80, .95, 1.05], tint: '#58f0ff',
    planet: { kind: 'gas', map: 'uranus', dir: [.72, 1, -.38], dist: 900, radius: 215, spin: .012, atmo: [.45, .95, 1], atmoPower: .8, lit: 1.1 }, sun: { dir: [-.18, 1, .16], color: [1, .80, .56], power: 4.8, flare: .10 },
    fill: [.10, .16, .22], light: [-.62, .42, .60], sky: 1.35, bloom: .13, dust: [.5, .95, 1], blackhole: { dir: [-.16, 1, .02], size: .235 } }
];
// Ani's transmissions, one per sector and in sector order. `planet` must match the name in LEVELS above (checked below).
// say = her line in caption-sized pieces, at = the second in the clip each piece starts, gain = evens out the loudness of the takes.
export const ANI = [
  { planet: 'Sun', clip: 'ani_01_sun.mp4', gain: 0.76, at: [2.05, 5.4, 7.45],
    say: ["This is the ANIMUS, is anybody out there?", "Current trajectory is an asteroid field,", "I've got no choice but to try to navigate through it."] },
  { planet: 'Mercury', clip: 'ani_02_mercury.mp4', gain: 1, at: [2.35, 5.06, 7.6],
    say: ["Still no response on any frequency.", "Sensors are picking up a debris field ahead,", "looks like something didn't survive whatever's out here."] },
  { planet: 'Venus', clip: 'ani_03_venus.mp4', gain: 0.97, at: [0.54, 3.96, 6.28],
    say: ["Three days of silence now.", "I'm rerouting power to long-range comms,", "but honestly, I don't know if anyone's listening anymore."] },
  { planet: 'Earth', clip: 'ani_04_earth.mp4', gain: 0.92, at: [0.38, 2.52, 6.37, 8.53],
    say: ["Fuel reserves are lower than I'd like", "and I still don't have a fix on where 'home' even is from here.", "One system at a time, Ani.", "One system at a time."] },
  { planet: 'Mars', clip: 'ani_05_mars.mp4', gain: 1.32, at: [2.71, 6.25, 8.38],
    say: ["I talked to my own ship for six hours straight yesterday", "just to hear a voice.", "That's probably not a good sign."] },
  { planet: 'Jupiter', clip: 'ani_06_jupiter.mp4', gain: 1, at: [0.75, 4.94, 7.96],
    say: ["Something's wrong with the hull integrity readings—minor for now,", "but I don't have the parts to fix it if it gets worse.", "I need to keep my eyes peeled for metals."] },
  { planet: 'Saturn', clip: 'ani_07_saturn.mp4', gain: 0.91, at: [0.36, 4.22, 7.41],
    say: ["I don't remember the last time I slept properly.", "If anyone out there can hear this, please,", "I just need a response—anyone!"] },
  { planet: 'Uranus', clip: 'ani_08_uranus.mp4', gain: 0.93, at: [0.38, 2.58, 4.38, 7.21],
    say: ["The nav computer just went dark!", "I'm flying blind now.", "If I can just get through this damn asteroid field,", "I can reroute power from shields to boost the signal."] }
];
ANI.forEach((a, i) => { if (a.planet !== LEVELS[i].name) console.error(`Transmission ${i + 1} is labelled ${a.planet} but sector ${i + 1} is ${LEVELS[i].name}`); });
export const params = new URLSearchParams(location.search);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const mix = (a, b, t) => a + (b - a) * t;
export const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
