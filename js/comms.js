// NEURAL LINK: Ani's sector transmissions on a physical monitor that rides in on a ram, locks signal, plays her clip and dies like an old tube set.
// The monitor is its own small 3D scene, lit by the sector's sky and sun and by whatever is on its screen, and is laid over the finished film frame.
// Her clips are shown untouched: no tone mapping, no resampling beyond fitting the glass. The effects ride on top and fall to zero while she talks.
import * as THREE from 'three';
import { LEVELS, ANI, clamp, smooth, mix, rand } from './config.js';
import { dress } from './assets.js';

export const LINK = {
  height: .245,        // screen height as a share of the window height
  maxWidth: .37,       // the whole housing never takes more than this share of the window width
  left: 26,            // gap to the window's left edge, in CSS pixels
  middle: .447,        // height of its centre, as a share of the window height from the top: just above centre, clear of the ship when it turns
  slideIn: 1.05, lock: .96, lost: .95, slideOut: .85
};
const HX = 1280 / 736 / 2, HY = .5, BOX = { l: -1.118, r: 1.345, b: -.71, t: .75 }, ZS = -.044;      // screen half size and housing extents, in screen heights
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches ? .35 : 1;

// Same film curve as the game's final pass, so the metal sits in the same picture.
const FILM = /* glsl */`
vec3 film(vec3 v){v=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*v;vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.4329510)+.238081;v=clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);
 return mix(v*12.92,1.055*pow(max(v,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,v));}\n`;
// The screen as an area light: soft light plus a blurred mirror image of the clip on the bezel, sampled from the video's own mip levels.
const SPILL_PARS = /* glsl */`
varying vec3 vLP;uniform sampler2D uV;uniform vec3 uGlow;uniform float uLive,uLum;uniform mat3 uV2L;
vec3 scr(vec2 p,float l){vec2 q=clamp(p/vec2(${HX.toFixed(4)},.5)*.5+.5,.02,.98);return mix(uGlow,pow(textureLod(uV,q,l).rgb,vec3(2.2)),uLive)*uLum;}\n`;
const SPILL = /* glsl */`
{vec3 P=vLP,Nl=normalize(uV2L*normal),Vl=normalize(uV2L*normalize(vViewPosition));vec2 hs=vec2(${HX.toFixed(4)},.5);
 vec3 L=vec3(clamp(P.xy*.86,-hs,hs),${ZS})-P;float d2=dot(L,L);L/=sqrt(d2+1e-5);float E=max(dot(Nl,L)*.8+.2*step(P.z,.05)*max(-L.z,0.),0.)*max(-L.z+.12,0.)*.34/(d2+.05);
 reflectedLight.directDiffuse+=scr(P.xy,6.)*E*(material.diffuseColor+.05);
 vec3 R=reflect(-Vl,Nl);float k=smoothstep(.25,-.05,R.z);float t=clamp((${ZS}-P.z)/min(R.z,-.05),0.,1.6);vec2 q=P.xy+R.xy*t,c=clamp(q,-hs,hs);float o=length(q-c),r2=material.roughness*material.roughness;
 reflectedLight.directSpecular+=scr(c,3.+4.*material.roughness)*material.specularColor*k*exp(-o*o/(.004+.5*r2))*(1.-.45*material.roughness)*1.9;}`;

const SCREEN = /* glsl */`
varying vec2 vU;uniform sampler2D uV,uX;uniform float uT,uPow,uLive,uGl,uRoll,uStream,uTxt,uSx,uSy,uHot,uDot,uPx,uSnow;uniform vec3 uTint;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(vec2(i,3.)),h(vec2(i+1.,3.)),f);}
void main(){
 vec2 c=vU-.5,u=.5+c*(1.+dot(c,c)*.030),q=.5+(u-.5)/vec2(max(uSx,.002),max(uSy,.002));vec2 fw=max(fwidth(q),vec2(1e-5)),ee=smoothstep(vec2(.5)+fw,vec2(.5)-fw*.5,abs(q-.5));float in_=uSx+uSy>1.999?1.:ee.x*ee.y;
 float f1=floor(uT*24.),b=floor(q.y*19.+n(uT*7.)*4.),tear=(h(vec2(b,f1))-.5)*step(.58,h(vec2(b*1.7+9.,floor(uT*15.)))),jit=h(vec2(floor(q.y*uPx*.5),floor(uT*60.)))-.5;
 float hold=exp(-pow((fract(q.y*.5+uT*.9)-.5)*9.,2.));float x=q.x+uGl*(tear*.34+jit*.045+.05*sin(q.y*8.+uT*27.)*hold),y=fract(q.y+uRoll),ab=uGl*.016;
 vec3 pic=texture2D(uV,vec2(x,y),-.5).rgb;if(uGl>.003){pic.r=texture2D(uV,vec2(x+ab,y),-.5).r;pic.b=texture2D(uV,vec2(x-ab,y),-.5).b;}
 vec2 px=floor(q*vec2(uPx*1.739,uPx)/max(1.5,uPx/300.));float s=h(px+vec2(fract(uT*7.13)*311.,fract(uT*3.7)*173.));s*=s;float bar=.30+.70*n(q.y*4.5-uT*2.6)*n(q.y*1.3+uT*.8+7.);
 vec3 snow=vec3(s)*bar*mix(vec3(1.),uTint,.35)*.62;
 vec3 col=mix(snow,pic+(s-.32)*uGl*.55,uLive)+snow*uSnow;
 if(uStream>.003){vec2 g=vec2(46.,22.);float row=floor(q.y*g.y),sp=mix(10.,46.,h(vec2(row,5.)))*(h(vec2(row,8.))>.5?1.:-1.);vec2 w=vec2(q.x*g.x+floor(uT*sp),q.y*g.y),id=floor(w),sb=floor(fract(w)*vec2(4.,6.));
  float glyph=step(.46,h(id*3.1+sb+floor(uT*9.+h(id)*6.)))*step(sb.x,2.5)*step(sb.y,4.5)*step(.5,sb.y);float hot=step(.93,h(id+floor(uT*20.)));float on=step(.30+.5*(1.-uStream),h(id*1.3+2.));
  col=mix(col,(uTint*glyph*.85+hot*vec3(.9,1.,1.)*.75)*on+snow*.12,min(1.,uStream*1.25));}
 vec4 t=texture2D(uX,q);col=mix(col,t.rgb/max(t.a,.001),t.a*uTxt);
 col*=1.-.026*(.5+.5*cos(vU.y*uPx/3.*6.28318));float r=dot(c*vec2(1.25,1.15),c*vec2(1.25,1.15));col*=1.-.34*smoothstep(.16,.80,r);
 col=mix(col,vec3(.86,.95,1.),uHot)*in_;
 vec2 e=(vU-.5)*vec2(1.739,1.);float dl=max(abs(e.y)-uSy*.5,0.),dw=max(abs(e.x)-uSx*.87,0.);col+=vec3(.42,.66,1.)*uHot*exp(-(dl*dl+dw*dw)*900.)*.55;
 col+=(vec3(.75,.90,1.)*exp(-dot(e,e)*5200.)+vec3(.20,.42,.80)*exp(-dot(e,e)*160.)*.45)*uDot;
 gl_FragColor=vec4(col*uPow+vec3(.0065,.0085,.011),1.);}`;
const COMP = /* glsl */`
varying vec2 vU;uniform sampler2D t;uniform float uT,uEdge;float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec4 c=textureLod(t,vU,0.);vec3 g=textureLod(t,vU,3.).rgb*.30+textureLod(t,vU,4.5).rgb*.36+textureLod(t,vU,6.).rgb*.34;g=max(g-.10,0.);float sh=smoothstep(.0,.95,textureLod(t,vU+vec2(-.006,.022),5.).a)*.50*smoothstep(0.,.10,min(vU.y,min(1.-vU.y,1.-vU.x)));
 c.rgb+=(1.-c.rgb)*g*.20;c.rgb+=(h(gl_FragCoord.xy+fract(uT*7.1)*417.)-.5)*.022*c.a;gl_FragColor=vec4(c.rgb,c.a+(1.-c.a)*sh);}`;
const VS = 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', FS = 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}';
const spring = (o, k, to, w, z, dt) => { const v = o[k + 'v'] || 0, a = w * w * (to - (o[k] || 0)) - 2 * z * w * v; o[k + 'v'] = v + a * dt; o[k] = (o[k] || 0) + o[k + 'v'] * dt; };
const settle = p => { p = clamp(p); if (p >= .86) { const q = (p - .86) / .14; return 1 + .012 * Math.sin(q * Math.PI * 2) * (1 - q); } const q = p / .86; return 1 - Math.pow(1 - q, 2.6); };        // glide, meet the stop, rock once

export class Comms {
  constructor(gfx, assets, audio, hud) { Object.assign(this, { g: gfx, A: assets, audio, hud }); this.st = 'off'; this.t = this.T = this.clk = 0; this.clips = {}; this.s = {}; this.jolts = 0; this.off = 1; this.vu = 0; this.paused = false; }

  async init() {
    const v = this.v = document.createElement('video'); v.playsInline = true; v.preload = 'auto'; v.disablePictureInPicture = true; document.addEventListener('visibilitychange', () => this.hold());
    const vt = this.vt = new THREE.VideoTexture(v); vt.colorSpace = THREE.NoColorSpace; vt.generateMipmaps = true; vt.minFilter = THREE.LinearMipmapLinearFilter; vt.magFilter = THREE.LinearFilter; vt.anisotropy = this.A.aniso;
    const c = this.cv = document.createElement('canvas'); c.width = 1280; c.height = 736; this.cx = c.getContext('2d'); const xt = this.xt = new THREE.CanvasTexture(c); xt.colorSpace = THREE.NoColorSpace; xt.anisotropy = this.A.aniso; xt.premultiplyAlpha = true;
    const S = this.scene = new THREE.Scene(), cam = this.cam = new THREE.PerspectiveCamera(30, 1, .5, 60), rig = this.rig = new THREE.Group(); S.add(cam); cam.add(rig);
    this.gl = {}; for (const n of ['s1', 's2', 's3', 's4', 's5', 'tx']) this.gl['glow_' + n] = new THREE.MeshBasicMaterial({ color: 0x101010 });
    const m = (await this.A.model('monitor')).clone(true); await dress(this.A, m, 'monitor_mask.webp', this.gl, { fixed: true, decals: 'monitor_decals.png', over: { graphite: { color: [.62, .64, .68], metal: .55, rough: .74, bump: .5, wear: 1, ns: .42 }, mech: { color: [.80, .80, .84], rough: .85, bump: .6, wear: 1, ns: .42 } } });
    this.sp = { uV: { value: vt }, uGlow: { value: new THREE.Color() }, uLive: { value: 0 }, uLum: { value: 0 }, uV2L: { value: new THREE.Matrix3() } }; const done = new Set();
    m.traverse(o => { if (!o.isMesh || o.material.isMeshBasicMaterial || done.has(o.material)) return; const k = o.material; done.add(k); const hull = k.name && k.name !== '', prev = k.onBeforeCompile; k.onBeforeCompile = s => { if (hull) prev.call(k, s); if (hull) { Object.assign(s.uniforms, this.sp); s.vertexShader = 'varying vec3 vLP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLP=position;'); s.fragmentShader = SPILL_PARS + s.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + SPILL); } s.fragmentShader = FILM + s.fragmentShader.replace('#include <dithering_fragment>', 'gl_FragColor.rgb=film(gl_FragColor.rgb);'); }; k.customProgramCacheKey = () => 'link' + (hull ? 1 : 0); });
    rig.add(m); this.mesh = m;
    const U = this.u = {}; for (const k of ['uT', 'uPow', 'uLive', 'uGl', 'uRoll', 'uStream', 'uTxt', 'uHot', 'uDot', 'uSnow']) U[k] = { value: 0 }; U.uSx = { value: 1 }; U.uSy = { value: 1 }; U.uPx = { value: 300 }; U.uV = { value: vt }; U.uX = { value: xt }; U.uTint = { value: new THREE.Vector3(.4, .8, 1) };
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(HX * 2, 1), new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: SCREEN, uniforms: U })); scr.position.z = ZS; rig.add(scr);
    // front glass: black, so all it adds is what it reflects
    const gm = new THREE.MeshStandardMaterial({ color: 0x000000, roughness: .22, metalness: 0, envMapIntensity: 1.3, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor }); gm.onBeforeCompile = s => { s.fragmentShader = FILM + s.fragmentShader.replace('#include <dithering_fragment>', 'gl_FragColor.rgb=film(gl_FragColor.rgb*.40);'); }; gm.customProgramCacheKey = () => 'linkglass'; const glass = new THREE.Mesh(new THREE.PlaneGeometry(HX * 2, 1), gm); glass.position.z = ZS + .012; glass.renderOrder = 4; rig.add(glass);
    const key = this.key = new THREE.SpotLight(0xfff4e6, 125, 14, .62, .7, 2); key.position.set(-1.9, 3.0, 2.7); key.target = rig; key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.camera.near = 1.5; key.shadow.camera.far = 9; key.shadow.bias = -.0006; key.shadow.normalBias = .006; key.shadow.radius = 3; rig.add(key);
    const P = (c, i, x, y, z) => { const l = new THREE.PointLight(c, i, 12, 2); l.position.set(x, y, z); rig.add(l); return l; }; this.rim = P(0x88bbff, 9, 2.7, 1.2, .35); P(0xeaf2ff, 6.5, -2.25, .30, 2.9); P(0xd6e4ff, 4.2, 1.2, -1.9, 1.2); this.sun = new THREE.DirectionalLight(0xffffff, 1); S.add(this.sun, this.sun.target);
    this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: FS, fragmentShader: COMP, uniforms: { t: { value: null }, uT: U.uT }, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); this.q.frustumCulled = false; this.qs = new THREE.Scene(); this.qs.add(this.q);
    this.audio.radio(v);
  }
  async warm(sky, cam) { this.light(sky, 0); this.layout(); this.off = 0; this.pose(cam, 0, {}); await this.g.r.compileAsync(this.scene, this.cam); this.draw(true); this.off = 1; }        // build every shader behind the loading screen, not mid-flight

  // Clips arrive as whole files in memory, so a slow disk or network can never stall her mid-sentence.
  load(i) {
    if (this.clips[i]) return this.clips[i]; const p = this.clips[i] = fetch(`assets/video/${ANI[i].clip}`).then(r => { if (!r.ok) throw Error(r.status); return r.blob(); }).then(b => { p.url = URL.createObjectURL(b.type === 'video/mp4' ? b : new Blob([b], { type: 'video/mp4' })); return p.url; }).catch(e => { console.warn('transmission missing', ANI[i].clip, e); delete this.clips[i]; return null; });
    for (const k of Object.keys(this.clips)) if (+k !== i && +k !== (i + 7) % 8 && +k !== (i + 1) % 8) { const o = this.clips[k]; delete this.clips[k]; o.then(u => u && URL.revokeObjectURL(u)); } return p;
  }
  // ---------- sequence: in -> seek -> lock -> live -> lost -> out ----------
  open(i, wait, lockAt) { this.i = i; this.clk = -wait; this.lockAt = lockAt - wait; this.cue = -1; this.ready = false; this.go('in'); this.snd = 0; this.set(this.u, { uPow: 0, uLive: 0, uGl: 0, uRoll: 0, uStream: 0, uTxt: 0, uHot: 0, uDot: 0, uSnow: 0, uSx: 1, uSy: 1 }); this.t = -wait; this.off = 1; const T = new THREE.Color(LEVELS[i].tint); this.u.uTint.value.set(T.r, T.g, T.b).lerp(new THREE.Vector3(.55, .85, 1), .45); this.rim.color.set(LEVELS[i].tint).lerp(new THREE.Color(.8, .9, 1), .6); this.load(i).then(url => { if (this.i !== i || this.st === 'off') return; if (!url) { this.lockAt = 1e9; this.dead = this.clk + 2.5; return; } this.dead = 0; this.v.src = url; this.v.muted = false; this.v.onloadeddata = () => { this.ready = true; this.vt.needsUpdate = true; }; this.v.load(); }); }
  close() { this.i = this.st === 'off' ? this.i : -1; if (this.st === 'in' && this.t < .6) this.go(this.t < 0 ? 'off' : 'out'); else if (this.st === 'in' || this.st === 'seek' || this.st === 'lock' || this.st === 'live') this.go('lost'); }
  go(s) {
    const a = this.audio; this.st = s; this.t = 0; if (s === 'seek') a.hiss(.55); else if (s === 'lock') { a.play('link_lock', 1.9, 1, -.25, 0, a.com); this.txt = null; } else if (s === 'live') { a.voice(true, ANI[this.i].gain); this.v.currentTime = 0; const p = this.v.play(); p?.catch(() => { this.v.muted = true; this.v.play().catch(() => { }); }); this.stall = 0; }
    else if (s === 'lost') { this.v.pause(); a.voice(false); a.hiss(0); a.play('link_lost', .55, 1, -.25, 0, a.com); this.hud.caption(''); } else if (s === 'out') { a.play('link_out', .34, 1, -.4, 0, a.com); a.hiss(0); } else if (s === 'off') { this.v.pause(); this.v.removeAttribute('src'); this.v.load(); this.hud.caption(''); this.ready = false; }
  }
  jolt(k) { this.jolts = Math.min(1, this.jolts + k); this.s.ryv = (this.s.ryv || 0) + rand(-1, 1) * k * 1.6; this.s.rxv = (this.s.rxv || 0) + rand(-1, 1) * k * 1.2; this.s.dyv = (this.s.dyv || 0) + rand(-1, 1) * k * .9; }      // hits shake the unit and break up the picture
  hold(on = this.paused) { this.paused = on; if (this.st !== 'live') return; if (on || document.hidden) this.v.pause(); else this.v.play().catch(() => { }); }
  set(u, o) { for (const k in o) u[k].value = o[k]; }

  update(dt, cam, sky, o) {
    if (o.paused !== this.paused) this.hold(o.paused); if (this.st === 'off') return false; if (o.paused) dt = 0; const u = this.u, t = this.t += dt; this.T += dt; this.clk += dt; u.uT.value = this.T % 300; this.jolts *= Math.exp(-4.5 * dt); const J = this.jolts * calm;
    if (this.st === 'in') {
      if (t > 0 && !this.snd) { this.snd = 1; this.audio.play('link_in', .42, 1, -.4, 0, this.audio.com); } this.off = 1 - settle(t / LINK.slideIn); const p = smooth(.70, .82, t); this.set(u, { uPow: p, uSy: mix(.004, 1, smooth(.74, .92, t)), uHot: .62 * (1 - smooth(.78, .90, t)) * p, uTxt: smooth(.94, 1.0, t) }); if (t >= LINK.slideIn) this.go('seek'); this.text();
    } else if (this.st === 'seek') { this.off = 0; this.set(u, { uPow: 1, uSy: 1, uHot: 0, uTxt: 1, uLive: 0, uGl: .4 * calm }); this.text(); if (this.clk >= this.lockAt && this.ready) this.go('lock'); else if (this.dead && this.clk > this.dead || this.clk > this.lockAt + 8) this.go('lost'); }
    else if (this.st === 'lock') {
      const p = t / LINK.lock; this.set(u, { uStream: smooth(0, .16, p) * (1 - smooth(.90, .99, p)), uTxt: p < .10 ? 1 - p * 10 : p > .30 ? 1 : 0, uLive: p > .5 && Math.sin(p * 47) > .35 ? .8 : 0, uGl: calm, uRoll: .31 * (1 - p) }); this.text(); if (p >= 1) this.go('live');
    } else if (this.st === 'live') {
      const c = this.v.currentTime, L = ANI[this.i], k = Math.exp(-t * 5.2), fr = Math.floor(c * 24); if (fr !== this.fr) { this.fr = fr; if (this.v.readyState > 1) this.vt.needsUpdate = true; } this.set(u, { uLive: 1, uStream: 0, uGl: Math.min(1, (k + (t < .08 ? .6 : 0)) * calm + J * .85 + this.crackle(t)), uRoll: -.16 * k * Math.cos(t * 11), uHot: .55 * Math.exp(-t * 16) * calm, uTxt: 1, uSnow: J * .5 }); if (u.uGl.value < .012) u.uGl.value = 0; this.text();
      let n = -1; for (let j = 0; j < L.at.length; j++) if (c >= L.at[j] - .06) n = j; if (n !== this.cue) { this.cue = n; this.hud.caption(n < 0 ? '' : L.say[n]); } this.stall = c === this.lc && !o.paused && !document.hidden ? this.stall + dt : 0; this.lc = c; if (this.v.ended || this.v.duration - c < .05 || this.stall > 3) this.go('lost');
    } else if (this.st === 'lost') {
      const a = clamp(t / .17), b = smooth(.17, .31, t), c = smooth(.31, .47, t), d = t > .40 ? Math.exp(-(t - .40) * 5.5) : 0; this.set(u, { uGl: calm * (.35 + .65 * a), uSnow: a * .6, uSy: mix(1, .005, b), uSx: mix(1, .004, c), uHot: smooth(.17, .26, t) * (1 - smooth(.36, .50, t)), uDot: smooth(.36, .44, t) * d, uTxt: 1 - a, uRoll: .10 * a * a, uStream: 0, uPow: 1 }); if (t >= LINK.lost) this.go('out');
    } else if (this.st === 'out') { const p = clamp(t / LINK.slideOut); this.off = p < .12 ? -.010 * Math.sin(p / .12 * Math.PI) : Math.pow((p - .12) / .88, 2.3); u.uDot.value *= Math.exp(-6 * dt); u.uPow.value = 1 - smooth(.3, .8, t); if (p >= 1) { this.go('off'); return false; } }
    this.leds(dt); this.light(sky, dt); this.layout(); this.pose(cam, dt, o); return true;
  }
  crackle(t) { if (t > (this.nx ?? 0) + 6 || t < .1) this.nx = t + rand(1.8, 3.6); if (t < this.nx) return 0; const d = t - this.nx; if (d > .16) { this.nx = t + rand(1.8, 4.2); return 0; } return .16 * calm * Math.sin(d / .16 * Math.PI); }      // now and then the link hiccups
  leds(dt) {
    const G = this.gl, on = (n, c) => G['glow_' + n].color.setRGB(...c), s = this.st, dim = [.035, .045, .05], T = this.T, bl = Math.sin(T * 14) > 0; let lv = 0, c = [1, .62, .16];
    if (s === 'live') { this.vu = mix(this.vu, clamp(this.audio.level() * 5.2) * 5, 1 - Math.exp(-dt * 18)); lv = 1 + this.vu; c = [.36, 1, .74]; } else if (s === 'lock') { lv = 5 * this.t / LINK.lock; c = [.45, .92, 1]; } else if (s === 'seek' || s === 'in' && this.t > .8) lv = (T * 7 % 5) + .6; if (s === 'seek' || s === 'in') { for (let i = 1; i <= 5; i++) on('s' + i, Math.abs(i - lv) < .8 ? c : dim); } else for (let i = 1; i <= 5; i++) { const k = clamp(lv - i + 1); on('s' + i, dim.map((d, j) => mix(d, c[j], k))); }
    on('tx', s === 'live' ? [.36, 1, .74] : s === 'lost' ? (bl ? [1, .16, .08] : dim) : s === 'out' ? dim : bl ? [1, .62, .16] : dim);
  }
  light(sky, dt) {
    this.scene.environment = sky.env?.texture ?? null; this.scene.environmentIntensity = 1.0; const L = sky.level; if (L) { this.sun.color.setRGB(...L.sun.color); this.sun.intensity = L.sun.power * .30; this.sun.position.copy(sky.sunDir).multiplyScalar(10); }
    const s = this.u, g = this.sp, col = g.uGlow.value; g.uLive.value = this.st === 'live' ? 1 : 0; if (s.uDot.value > .02 || s.uHot.value > .02) { col.setRGB(.55, .75, 1); g.uLive.value *= 1 - s.uHot.value; } else col.setRGB(s.uTint.value.x, s.uTint.value.y, s.uTint.value.z).multiplyScalar(.10 + .10 * s.uStream.value + .03 * Math.sin(this.T * 31)); g.uLum.value = s.uPow.value * Math.max(.02, Math.sqrt(s.uSx.value * s.uSy.value)) * (1 + 2.2 * s.uHot.value) * 2.3;
  }
  layout() {
    const W = innerWidth || 1280, H = innerHeight || 720, d = this.g.max, k = W + 'x' + H + 'x' + d; if (this.lk === k) return; this.lk = k; const small = W < 820, w = BOX.r - BOX.l, S = this.S = Math.min(H * LINK.height, W * (small ? .60 : LINK.maxWidth) / w), left = small ? 12 : LINK.left;
    this.cxp = left - BOX.l * S; this.cyp = H * LINK.middle + (BOX.t + BOX.b) / 2 * S; const pad = .30 * S, x1 = Math.min(W, Math.ceil(this.cxp + BOX.r * S + pad)), y0 = Math.max(0, Math.floor(this.cyp - BOX.t * S - pad)), y1 = Math.min(H, Math.ceil(this.cyp - BOX.b * S + pad)); this.R = { x: 0, y: y0, w: x1, h: y1 - y0, W, H }; document.documentElement.style.setProperty('--lk', Math.ceil(this.cxp + BOX.r * S) + 'px');
    this.cam.aspect = W / H; this.cam.setViewOffset(W, H, 0, y0, x1, y1 - y0); this.D = H / (2 * Math.tan(15 * Math.PI / 180) * S); this.rt?.dispose(); this.rt = new THREE.WebGLRenderTarget(Math.round(x1 * d), Math.round((y1 - y0) * d), { samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, colorSpace: THREE.NoColorSpace }); this.q.material.uniforms.t.value = this.rt.texture; this.u.uPx.value = S * d;
  }
  pose(cam, dt, o) {
    const s = this.s, { W, H } = this.R, S = this.S, T = this.T, h = Math.min(dt, .033), tr = o.turn || 0, tz = (o.trauma || 0) ** 2; spring(s, 'ry', tr * .050, 9, .55, h); spring(s, 'rx', (o.boost || 0) * .045 - (o.thrust || 0) * .010, 9, .55, h); spring(s, 'dx', -tr * .022, 8, .6, h); spring(s, 'dy', -(o.boost || 0) * .03, 8, .5, h); spring(s, 'rz', tr * .012, 8, .55, h);
    const f = this.off, far = (this.cxp + BOX.r * S) / S + .25, n = k => Math.sin(T * 41 + k * 9) * Math.sin(T * 23 + k * 5) * tz; this.cam.quaternion.copy(cam.quaternion); this.rig.position.set((this.cxp - W / 2) / S - f * far + s.dx + n(1) * .016, (H / 2 - this.cyp) / S + s.dy + n(2) * .016 + Math.sin(T * .9) * .0022, -this.D + f * .35);
    this.rig.rotation.set(s.rx + n(3) * .010 + Math.sin(T * .7) * .0018, s.ry + n(4) * .012 + f * .42 + Math.sin(T * .53) * .0024, s.rz - f * .05); this.cam.updateMatrixWorld(true); this.sp.uV2L.value.setFromMatrix4(new THREE.Matrix4().multiplyMatrices(this.cam.matrixWorldInverse, this.rig.matrixWorld)).transpose();
  }
  draw(warm) {
    if (this.st === 'off' && !warm) return; const r = this.g.r, R = this.R, a = r.getClearAlpha(), ac = r.autoClear, cc = r.getClearColor(new THREE.Color()); r.setClearColor(0, 0); r.setRenderTarget(this.rt); r.autoClear = true; r.render(this.scene, this.cam); r.setClearColor(cc, a);
    r.autoClear = false; r.setRenderTarget(null); if (!warm) { r.setViewport(R.x, R.H - R.y - R.h, R.w, R.h); r.render(this.qs, this.g.oc); r.setViewport(0, 0, R.W, R.H); } r.autoClear = ac;
  }
  // ---------- what the unit prints on its own screen ----------
  text() {
    const s = this.st, L = LEVELS[this.i], k = s === 'live' ? 'v' + (this.v.currentTime * 4 | 0) : s === 'lock' ? 'k' + (this.t * 16 | 0) : 's' + (this.T * 14 | 0); if (!L || this.txt === k) return; this.txt = k; const c = this.cx, W = 1280, H = 736, F = (z, w = 400) => { c.font = `${w} ${z}px Bahnschrift,"DIN Alternate","Segoe UI",sans-serif`; }, sp = v => { if ('letterSpacing' in c) c.letterSpacing = v + 'px'; }, P = (t, x, y, al = 'left') => { c.textAlign = al; c.fillText(t, x, y); }, sec = `SECTOR ${String(this.i + 1).padStart(2, '0')}  ${L.name.toUpperCase()}`; c.clearRect(0, 0, W, H); c.textBaseline = 'middle'; const ink = 'rgba(226,240,246,.94)', tint = L.tint; c.shadowColor = 'rgba(0,0,0,.75)'; c.shadowBlur = 7;
    c.strokeStyle = 'rgba(226,240,246,.42)'; c.lineWidth = 3; for (const [x, y, a, b] of [[34, 34, 1, 1], [W - 34, 34, -1, 1], [34, H - 34, 1, -1], [W - 34, H - 34, -1, -1]]) { c.beginPath(); c.moveTo(x + a * 30, y); c.lineTo(x, y); c.lineTo(x, y + b * 30); c.stroke(); }
    if (s === 'live') {
      const q = this.v.currentTime, z = v => String(v | 0).padStart(2, '0'); F(29); sp(5); c.fillStyle = (q * 1.4 | 0) % 2 ? 'rgba(255,72,48,.35)' : '#ff4830'; c.beginPath(); c.arc(64, 66, 9, 0, 7); c.fill(); c.fillStyle = ink; P('ANI', 88, 68); P(sec, W - 54, 68, 'right'); sp(3); F(25); c.fillStyle = 'rgba(226,240,246,.72)'; P('NEURAL LINK', 56, H - 62); P(`00:${z(q)}:${z(q % 1 * 24)}`, W - 56, H - 62, 'right');
    } else {
      const lock = s === 'lock', p = lock ? clamp(this.t / LINK.lock) : 0, on = p > .84; F(36); sp(10); c.fillStyle = ink; P('NEURAL LINK', 58, 76); F(30); sp(6); P(sec, W - 58, 76, 'right'); F(64, 300); sp(12); c.fillStyle = lock ? '#eafcff' : ink; const m = on ? 'SIGNAL LOCKED' : lock ? 'DECODING' : 'ACQUIRING SIGNAL'; if (lock) { c.fillStyle = 'rgba(0,6,10,.72)'; c.fillRect(270, 296, 740, 178); c.fillStyle = on ? tint : '#eafcff'; } P(m, W / 2 + 6, 350, 'center');
      const bw = 560, bx = W / 2 - bw / 2, f = lock ? p : (this.T * .55) % 1; c.fillStyle = 'rgba(226,240,246,.20)'; c.fillRect(bx, 410, bw, 8); c.fillStyle = lock ? tint : ink; if (lock) c.fillRect(bx, 410, bw * Math.min(1, p / .84), 8); else c.fillRect(bx + f * (bw - 90), 410, 90, 8); F(30); sp(5); c.fillStyle = 'rgba(226,240,246,.80)'; P(`${(lock ? 243 : 243 + 38 * Math.sin(this.T * 5.3) + rand(-3, 3)).toFixed(3)} MHz`, W / 2, 452, 'center');
    } this.xt.needsUpdate = true;
  }
}
