// What reaches the camera itself: out-of-focus grit thrown past the lens, dust that sticks to the glass for a moment, and a few ember bokeh.
// Drawn small into its own quarter-size target; the final film pass uses it to defocus and dim the picture underneath.
import * as THREE from 'three';
import { clamp, rand, mix } from './config.js';

const N = 56, CHIP = 0, DUST = 1, EMBER = 2;
export const LENS = { strength: 1, maxDust: 8, clearCentre: .42 };        // strength: 0 = off. clearCentre: dust keeps this far from the middle (half screen heights) so aiming stays readable
export class Lens {
  constructor(gfx) {
    this.g = gfx; this.list = []; this.load = 0; this.lit = new THREE.Vector3(); this.calm = matchMedia('(prefers-reduced-motion:reduce)').matches ? .4 : 1;
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false });
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.at = {}; for (const k of ['aP', 'aQ']) { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); this.at[k] = a; } this.aR = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2); g.setAttribute('aR', this.aR); g.instanceCount = 0; this.geo = g;
    this.u = { uAsp: { value: 1 }, uSun: { value: new THREE.Vector2(0, 1) } };
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation,
      // aP: x, y (half screen heights), size, opacity   aQ: softness, stretch, seed, kind   aR: direction of the long axis
      vertexShader: `attribute vec4 aP,aQ;attribute vec2 aR;uniform float uAsp;varying vec2 vU,vW;varying vec4 vQ;varying float vO;void main(){vU=position.xy;vQ=aQ;vO=aP.w;vec2 q=vec2(position.x*aQ.y,position.y)*aP.z;q=vec2(q.x*aR.x-q.y*aR.y,q.x*aR.y+q.y*aR.x);vW=q/max(aP.z,1e-4);gl_Position=vec4((aP.x+q.x)/uAsp,aP.y+q.y,0.,1.);}`,
      fragmentShader: `varying vec2 vU,vW;varying vec4 vQ;varying float vO;uniform vec2 uSun;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){float r=length(vU),an=atan(vU.y,vU.x+1e-5),s=vQ.z*6.2832,so=vQ.x;float R=.62*(1.+.17*sin(an*2.+s)+.12*sin(an*3.+s*2.3)+.07*sin(an*5.+s*4.1));if(vQ.w>1.5)R=.42;float a=(1.-smoothstep(R-so*.62,R+so*.36,r))*smoothstep(1.,.80,r)*vO;
 if(vQ.w<.5)gl_FragColor=vec4(a,0.,a*clamp(.40+.75*dot(vW,uSun),0.,1.),0.);
 else if(vQ.w<1.5){float g=n(vU*2.6+vQ.z*37.)*.65+n(vU*6.5+vQ.z*91.)*.35;gl_FragColor=vec4(a*.34*smoothstep(.35,.8,g),a*(.45+.75*g),a*.10,0.);}
 else gl_FragColor=vec4(0.,0.,0.,a*a);}` })); m.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(m); this.cam = new THREE.Camera();
  }
  // k 0..1 for blasts, up to 1.6 for direct hits: how hard. at: where it happened on screen, in half screen heights from the middle. hot: explosions carry embers, scrapes do not
  burst(k, at, hot = 1) {
    k = clamp(k, 0, 1.6) * LENS.strength * this.calm; if (k < .04) return; const c = hot ? [1, .56, .26] : [.35, .70, 1]; this.lit.set(...c.map((v, i) => Math.max(v * k * 1.5, this.lit.getComponent(i))));        // the blast lights the grit it throws
    const damp = 1 / (1 + this.load * .9); this.load += k; const A = this.g.asp, n = (a, b) => Math.round((a + b * k) * damp), add = o => { if (this.list.length >= N) this.list.shift(); this.list.push(o); };
    const fly = (kind, size, soft, op, life, sp) => { const a = rand(6.283), d = [Math.cos(a), Math.sin(a) * .8 + .1], l = Math.hypot(...d); d[0] /= l; d[1] /= l; const r0 = rand(.05, .35); add({ kind, x: at.x + d[0] * r0, y: at.y + d[1] * r0, dx: d[0] * sp, dy: d[1] * sp, size, soft, op, life, t: -rand(0, .10), seed: Math.random(), st: rand(1, 1.5), spin: rand(-3, 3), a: rand(6.283), grow: rand(1.2, 2.6) }); };
    for (let i = n(4, 14); i > 0; i--) fly(CHIP, rand(.009, .034), rand(.32, .60), rand(.65, 1) * mix(.75, 1, k), rand(.45, 1.05), rand(.7, 2.2));         // small grit, nearly in focus
    for (let i = n(1.5, 5.5); i > 0; i--) fly(CHIP, rand(.07, .20), rand(.8, 1), rand(.50, .85) * mix(.65, 1, k), rand(.35, .75), rand(.9, 2.3));          // close to the glass: big, very soft, gone in a blink
    if (hot) for (let i = n(0, 5); i > 0; i--) fly(EMBER, rand(.012, .040), rand(.8, 1), rand(.25, .6), rand(.25, .6), rand(.9, 2.2));
    const stuck = this.list.filter(p => p.kind === DUST).length; for (let i = Math.min(n(.6, 6.5), LENS.maxDust - stuck); i > 0; i--) { let x, y, q = 0; do { x = rand(-A, A) * .96; y = rand(-.95, .95); } while (Math.hypot(x, y * 1.15) < LENS.clearCentre + .28 && q++ < 12); add({ kind: DUST, x, y, dx: rand(-.01, .01), dy: -rand(.005, .03), size: rand(.09, .25) * mix(.75, 1.1, k), soft: rand(.8, 1), op: rand(.55, .95) * mix(.6, 1, k), life: rand(1.6, 3.2), t: -rand(.02, .16), seed: Math.random(), st: rand(1, 1.35), spin: 0, a: rand(6.283), grow: .06 }); }
  }
  clear() { this.list = []; this.load = 0; this.lit.set(0, 0, 0); }
  // wind: 0..1, boosting blows the glass clean
  update(dt, wind, sunX, sunY) {
    this.load = Math.max(0, this.load - dt * .8); this.lit.multiplyScalar(Math.exp(-2.1 * dt)); const l = Math.hypot(sunX, sunY) || 1; this.u.uSun.value.set(sunX / l, sunY / l); this.list = this.list.filter(p => (p.t += dt * (p.kind === DUST ? 1 + wind * 4 : 1)) < p.life); let n = 0;
    for (const p of this.list) { if (p.t < 0) continue; const f = p.t / p.life, fly = p.kind !== DUST, tr = fly ? p.t * (.55 + .9 * f) : p.t * (1 + wind * 14), x = p.x + p.dx * tr, y = p.y + p.dy * tr, s = p.size * (1 + p.grow * f), v = Math.hypot(p.dx, p.dy), st = fly ? p.st + v * (p.kind === CHIP ? .22 : .9) : p.st, a = fly ? Math.atan2(p.dy, p.dx) + p.spin * .12 * f : p.a; const o = p.op * clamp(p.t / (fly ? .05 : .09)) * (fly ? clamp((1 - f) * 3.2) : Math.pow(1 - f, .8)); this.at.aP.setXYZW(n, x, y, s, o); this.at.aQ.setXYZW(n, p.soft, st, p.seed, p.kind); this.aR.setXY(n++, Math.cos(a), Math.sin(a)); }
    this.geo.instanceCount = n; this.at.aP.needsUpdate = this.at.aQ.needsUpdate = this.aR.needsUpdate = true;
  }
  render() {        // returns true when there is anything on the glass
    if (!this.geo.instanceCount) return false; const g = this.g, w = Math.max(2, g.res.x >> 2), h = Math.max(2, g.res.y >> 2); if (this.rt.width !== w || this.rt.height !== h) this.rt.setSize(w, h); this.u.uAsp.value = g.asp; const r = g.r; r.setRenderTarget(this.rt); r.setClearColor(0, 0); r.clear(); r.render(this.sc, this.cam); return true;
  }
}
