// Asteroids, loot and the distant debris belt. Spawn, bounce, split and drop rules are the original game's.
import * as THREE from 'three';
import { ASTEROID as R, LOOT, LEVELS, WORLD_SIZE, clamp, rand } from './config.js';
import { rockMat, rockGeo, dress } from './assets.js';

export class Rocks {
  constructor(scene, A) { this.scene = scene; this.A = A; this.list = []; this.dead = []; }
  async init() { const g = await this.A.model('rocks'); this.hi = []; this.lo = []; g.traverse(o => { if (!o.isMesh) return; rockGeo(o.geometry); if (/^rock\d_?lo/.test(o.name)) this.lo.push(o.geometry); else if (/^rock\d$/.test(o.name)) this.hi.push(o.geometry); }); this.belt = null; }
  async theme(L) { this.mat = await rockMat(this.A, L.rock); this.mat.U.uTint.value.setRGB(...L.rockTint); this.mat.U.uScale.value = .62; this.kind = L.rock; for (const a of this.list) a.mesh.material = this.mat; await this.makeBelt(L); }
  async makeBelt(L) {
    if (this.belt) { for (const b of this.belt) { this.scene.remove(b.m); b.m.dispose(); } } this.belt = []; const n = 34; const mat = this.mat;
    this.lo.forEach((g, k) => { const m = new THREE.InstancedMesh(g, mat, n), it = []; for (let i = 0; i < n; i++) { const a = rand(6.283), d = 20 + Math.pow(Math.random(), .6) * 190, far = Math.random(); it.push({ p: new THREE.Vector3(Math.cos(a) * d, Math.sin(a) * d, -rand(16, 34) - d * rand(.05, .42)), v: new THREE.Vector3(rand(-1.2, 1.2), rand(-1.2, 1.2), 0), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(rand(6), rand(6), rand(6))), ax: new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize(), w: rand(.04, .4), s: new THREE.Vector3(rand(.8, 1.2), rand(.8, 1.2), rand(.7, 1.1)).multiplyScalar(far < .75 ? rand(.5, 2.2) : rand(2.5, 6.5)) }); } m.frustumCulled = false; m.receiveShadow = false; this.scene.add(m); this.belt.push({ m, it }); });
  }
  add(size, pos, vel) { const r = R.RADIUS[size], g = size === 'small' ? this.lo : this.hi, m = new THREE.Mesh(g[Math.floor(rand(g.length))], this.mat); m.castShadow = m.receiveShadow = true; m.position.copy(pos); m.rotation.set(rand(6), rand(6), rand(6)); m.scale.set(r * rand(.90, 1.10), r * rand(.90, 1.10), r * rand(.90, 1.10)); this.scene.add(m); const a = { size, radius: r, pos: m.position, vel, mesh: m, ax: new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize(), w: rand(.15, 1.1), points: R.POINTS[size] }; this.list.push(a); return a; }
  spawn(count, mult) { const B = R.BOUNDARY, m = R.SPAWN_MARGIN; for (let i = 0; i < count; i++) { const s = Math.floor(rand(4)), p = new THREE.Vector3(); if (s < 2) p.set((s ? 1 : -1) * (B.x + m), rand(-1, 1) * B.y, 0); else p.set(rand(-1, 1) * B.x, (s === 3 ? 1 : -1) * (B.y + m), 0); const a = Math.atan2(-p.y + rand(-10, 10), -p.x + rand(-10, 10)), v = rand(R.MIN_SPEED, R.MAX_SPEED) * mult; this.add('large', p, new THREE.Vector3(Math.cos(a) * v, Math.sin(a) * v, 0)); } }
  split(a) { const next = { large: 'medium', medium: 'small' }[a.size]; this.remove(a); if (next) for (let i = 0; i < 2; i++) { const t = rand(6.283), s = rand(2, 5); this.add(next, a.pos.clone(), a.vel.clone().add(new THREE.Vector3(Math.cos(t) * s, Math.sin(t) * s, 0))); } }
  remove(a) { this.scene.remove(a.mesh); this.list.splice(this.list.indexOf(a), 1); }
  update(dt, t) {
    if (this.mat) this.mat.U.uTime.value = t; const B = R.BOUNDARY, Q = this._q ??= new THREE.Quaternion(), M = this._m ??= new THREE.Matrix4(); for (const a of this.list) { a.pos.addScaledVector(a.vel, dt); if (a.pos.x > B.x) { a.pos.x = B.x; a.vel.x = -Math.abs(a.vel.x); } if (a.pos.x < -B.x) { a.pos.x = -B.x; a.vel.x = Math.abs(a.vel.x); } if (a.pos.y > B.y) { a.pos.y = B.y; a.vel.y = -Math.abs(a.vel.y); } if (a.pos.y < -B.y) { a.pos.y = -B.y; a.vel.y = Math.abs(a.vel.y); } a.mesh.quaternion.premultiply(Q.setFromAxisAngle(a.ax, a.w * dt)); }
    for (const b of this.belt || []) { b.it.forEach((x, i) => { x.p.addScaledVector(x.v, dt); x.q.premultiply(Q.setFromAxisAngle(x.ax, x.w * dt)); b.m.setMatrixAt(i, M.compose(x.p, x.q, x.s)); }); b.m.instanceMatrix.needsUpdate = true; }
  }
  showBelt(v) { for (const b of this.belt || []) b.m.visible = v; }
  clear() { for (const a of [...this.list]) this.remove(a); }
}

const KIND = { battery: { f: 'canister', c: [.25, .78, 1], s: 1.35, label: 'PLASMA' }, food: { f: 'electron', c: [.35, 1, .48], s: 1.3, label: 'ELECTRON' }, scrap: { f: 'gear', c: [1, .62, .24], s: 1.35, label: 'SCRAP' } };
export { KIND };
export class Loot {
  constructor(scene, A, fx) { this.scene = scene; this.A = A; this.fx = fx; this.items = []; this.pool = { battery: [], food: [], scrap: [] }; }
  async init() {
    this.src = {}; for (const [k, d] of Object.entries(KIND)) { const g = (await this.A.model(d.f)).clone(true); const core = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, c: { value: new THREE.Vector3(...d.c) } }, vertexShader: 'varying vec3 p,n,v;void main(){p=position;n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}', fragmentShader: `varying vec3 p,n,v;uniform float t;uniform vec3 c;void main(){float a=sin(p.x*9.+t*3.)+sin(p.y*11.-t*4.1)+sin(p.z*10.+t*2.3)+sin((p.x+p.y+p.z)*14.+t*6.);float w=pow(clamp(1.-abs(a)*.25,0.,1.),7.);float f=pow(clamp(1.-abs(dot(normalize(n),normalize(v))),0.,1.),1.6);gl_FragColor=vec4(c*(1.1+f*2.2)+mix(c,vec3(1.),.55)*w*3.4,1.);}` }); d.core = core; const glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(...d.c).multiplyScalar(3.4) }); await dress(this.A, g, o => { let n = o.name, q = o; while (q && !/^(shell|glass|core|cage|ring\d|gear)/.test(q.name)) q = q.parent; n = (q?.name || 'gear').match(/^(shell|glass|core|cage|ring\d|gear)/)[0]; return `loot/${d.f}_${n}_mask.webp`; }, { glow_core: core, glow_win: glow, glow_engine: glow, glow_alarm: glow }, { fixed: true, glass: k === 'battery' ? 0x16222c : 0x101a14, glassOpacity: .30 }); this.src[k] = g; }
    this.halo = new THREE.PlaneGeometry(1, 1);
  }
  make(type) {
    const d = KIND[type], g = new THREE.Group(), m = this.src[type].clone(true); m.scale.setScalar(d.s); g.add(m); const u = { c: { value: new THREE.Vector3(...d.c) }, t: { value: 0 }, o: { value: 1 } }; const h = new THREE.Mesh(this.halo, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 v;void main(){v=uv*2.-1.;vec4 m=modelViewMatrix*vec4(0.,0.,0.,1.);m.xy+=position.xy*6.4;m.z-=1.2;gl_Position=projectionMatrix*m;}', fragmentShader: 'varying vec2 v;uniform vec3 c;uniform float t,o;void main(){float r=length(v);float a=exp(-r*r*8.)*.75+exp(-pow((r-.52-.03*sin(t*3.))/.018,2.))*.95*(.5+.5*sin(atan(v.y,v.x)*3.+t*1.6));gl_FragColor=vec4(c*a*o*smoothstep(1.,.7,r),1.);}' })); h.renderOrder = 11; g.add(h); const rings = []; m.traverse(o => { if (/^ring\d$/.test(o.name)) rings.push(o); }); return { g, m, u, rings };
  }
  drop(pos) { const r = Math.random() * (LOOT.BATTERY_CHANCE + LOOT.FOOD_CHANCE + LOOT.SCRAP_CHANCE); this.add(r <= LOOT.BATTERY_CHANCE ? 'battery' : r <= LOOT.BATTERY_CHANCE + LOOT.FOOD_CHANCE ? 'food' : 'scrap', pos); }
  add(type, p) { const o = this.pool[type].pop() || this.make(type); this.scene.add(o.g); this.items.push({ type, o, x: p.x, y: p.y, bx: p.x, by: p.y, vx: rand(-.5, .5) * LOOT.DRIFT_SPEED, vy: rand(-.5, .5) * LOOT.DRIFT_SPEED, life: LOOT.LIFETIME, bob: rand(6.28), rx: rand(-1, 1), ry: rand(-1, 1), age: 0 }); }
  free(i) { const it = this.items[i]; this.scene.remove(it.o.g); this.pool[it.type].push(it.o); this.items.splice(i, 1); }
  update(dt, t) {
    for (const d of Object.values(KIND)) if (d.core) d.core.uniforms.t.value = t;
    for (let i = this.items.length - 1; i >= 0; i--) { const it = this.items[i], W = WORLD_SIZE; it.age += dt; it.bx += it.vx * dt; it.by += it.vy * dt; if (Math.abs(it.bx) > W) it.bx = -Math.sign(it.bx) * W; if (Math.abs(it.by) > W) it.by = -Math.sign(it.by) * W; it.bob += dt * 3; it.x = it.bx; it.y = it.by + Math.sin(it.bob) * .2; it.life -= dt; if (it.life <= 0) { this.free(i); continue; }
      let s = Math.min(1, it.age * 3.5); s = s < 1 ? 1 - Math.pow(1 - s, 3) : 1; if (it.life < LOOT.WARN_TIME && Math.sin(it.life * LOOT.WARN_BLINK_HZ * (1 + (1 - it.life / LOOT.WARN_TIME) * 1.5) * 6.283) < 0) s = .0001; it.o.g.position.set(it.x, it.y, .15 + Math.sin(it.bob * .7) * .15); it.o.g.scale.setScalar(s); it.o.u.t.value = t; const m = it.o.m; if (it.type === 'food') { m.rotation.set(.5, t * .5 + it.rx, 0); it.o.rings.forEach((r, k) => { r.rotation[['x', 'y', 'z'][k]] += dt * (1.6 + k * .7); }); } else { it.rx += dt * .9; it.ry += dt * 1.2; m.rotation.set(it.rx, it.ry, 0); } }
  }
  // swept test so a boost lunge scoops everything on its path (same as the original)
  collect(prev, pos, rad, cb) { const sx = pos.x - prev.x, sy = pos.y - prev.y, l = sx * sx + sy * sy; for (let i = this.items.length - 1; i >= 0; i--) { const it = this.items[i], t = l > 1e-6 ? clamp(((it.x - prev.x) * sx + (it.y - prev.y) * sy) / l) : 1; if (Math.hypot(it.x - prev.x - sx * t, it.y - prev.y - sy * t) < LOOT.COLLISION_RADIUS + rad) { cb(it); this.free(i); } } }
  clear() { while (this.items.length) this.free(0); }
}
