// Loading + PBR materials. Every texture set is diffusion generated (see source/textures) and layered here with baked AO, edge wear and live damage.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { NOISE } from './sky.js';

const T = 'assets/textures/', V = '?v=8';
export class Assets {
  constructor(renderer) { this.r = renderer; this.cache = {}; this.aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy()); this.tl = new THREE.TextureLoader(); this.gl = new GLTFLoader(); const d = new DRACOLoader(); d.setDecoderPath('vendor/three/addons/libs/draco/gltf/'); this.gl.setDRACOLoader(d); this.total = 0; this.done = 0; this.onProgress = null; }
  track(p) { this.total++; const f = () => { this.done++; this.onProgress?.(this.done / this.total); }; p.then(f, f); return p; }
  // skies and planets are big: decode them off the main thread, already flipped the way GL wants them, so a sector can load in the background without a stutter
  async bits(url, flip) { const r = await fetch(url); if (!r.ok) throw Error(r.status + ' ' + url); return createImageBitmap(await r.blob(), { imageOrientation: flip ? 'flipY' : 'from-image', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); }
  async big(url) { const b = await this.bits(url, true), t = new THREE.Texture(b); t.flipY = false; t.needsUpdate = true; t.onUpdate = () => { t.onUpdate = null; b.close(); }; return t; }
  tex(f, srgb = false, repeat = false) { const k = f + srgb; return this.cache[k] ??= this.track((f.startsWith('planets/') ? this.big(T + f + V) : this.tl.loadAsync(T + f + V)).then(t => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = this.aniso; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; else { t.wrapS = THREE.RepeatWrapping; } return t; })); }
  cube(k, n) { return this.cache[k] ??= this.track(Promise.all(['px', 'nx', 'py', 'ny', 'pz', 'nz'].map(f => this.bits(`${T}sky/s${n}_${f}.webp${V}`))).then(b => { const t = new THREE.CubeTexture(b); t.needsUpdate = true; t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; })); }
  drop(k) { const p = this.cache[k]; delete this.cache[k]; p?.then(t => { t.dispose(); t.image.forEach?.(b => b.close()); }); }
  model(f) { return this.cache[f] ??= this.track(this.gl.loadAsync('assets/models/' + f + '.glb' + V).then(g => g.scene)); }
}

const pbrPars = `varying vec3 vOP;\n${NOISE}\nuniform float uDmg,uHeat;uniform vec4 uWear;vec3 pk;vec3 mk;float ember=0.;`;
const hullShared = { uDmg: { value: 0 }, uHeat: { value: 0 } };
export { hullShared };
// a = {tex, color, metal, rough, wear, tone, bump, rep}
export async function hullMat(A, name, mask, a) {
  const [alb, nr, mk] = await Promise.all([A.tex(`pbr/${a.tex}_a.webp`, true, true), A.tex(`pbr/${a.tex}_n.jpg`, false, true), A.tex(mask)]); const ao = mk.clone(); ao.channel = 1; ao.flipY = false; ao.needsUpdate = true;
  const m = new THREE.MeshStandardMaterial({ name, map: alb, normalMap: nr, aoMap: ao, aoMapIntensity: .95, color: new THREE.Color(...(a.color || [1, 1, 1])), metalness: a.metal ?? 0, roughness: a.rough ?? 1, normalScale: new THREE.Vector2(a.bump ?? 1, a.bump ?? 1), envMapIntensity: a.env ?? 1 });
  const U = { uWear: { value: new THREE.Vector4(a.wear ?? .8, a.tone ?? .22, a.rep ?? 1, a.grime ?? 1) }, uDmg: a.fixed ? { value: 0 } : hullShared.uDmg, uHeat: a.fixed ? { value: 0 } : hullShared.uHeat };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP=position*' + (a.ns || 1).toFixed(3) + ';');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + pbrPars)
      .replace('#include <map_fragment>', `vec2 uv0=vMapUv*uWear.z;vec4 tx=texture2D(map,uv0);pk=texture2D(normalMap,uv0).xyz;mk=texture2D(aoMap,vAoMapUv).rgb;vec3 bc=diffuseColor.rgb*tx.rgb;
        float n1=fbm(vOP*2.3),n2=fbm(vOP*9.+3.);bc*=1.+(mk.b-.5)*uWear.y;bc=mix(bc,bc*vec3(1.05,.98,.88),step(.72,mk.b)*.6);
        float streak=fbm(vec3(vOP.x*16.,vOP.y*1.6,vOP.z*16.));float gr=clamp((1.-smoothstep(.10,.78,mk.r+(n2-.5)*.5))*.95+smoothstep(.52,.85,streak*.6+n1*.55)*.42,0.,1.)*uWear.w;bc=mix(bc,bc*vec3(.36,.33,.30),gr);
        float ed=smoothstep(.34,.72,mk.g+(n2-.52)*.75)*uWear.x;ed=max(ed,smoothstep(.69,.74,n2*.62+fbm(vOP*31.)*.45)*.55*uWear.x);bc=mix(bc,vec3(.44,.43,.42),ed*.85);
        float so=0.;if(uDmg>.001){float f=fbm(vOP*1.25+11.)*.72+n2*.28;so=smoothstep(.80-uDmg*.42,.86-uDmg*.36,f);ember=smoothstep(.011,.0,abs(f-(.835-uDmg*.39)))*uDmg*smoothstep(.46,.66,fbm(vOP*.9+31.));bc=mix(bc,vec3(.018,.016,.015)*(.6+n2),so*.93);}
        diffuseColor.rgb=bc;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(roughness*pk.z+gr*.18-ed*.20+so*.3+(mk.b-.5)*.22+(n1-.5)*.30,.07,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=clamp(mix(metalness,.92,ed*.9)*(1.-so*.7),0.,1.);')
      .replace('#include <normal_fragment_maps>', 'vec3 mN=vec3(pk.xy*2.-1.,0.);mN.z=sqrt(max(.05,1.-dot(mN.xy,mN.xy)));mN.xy*=normalScale;normal=normalize(tbn*mN);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vec3(1.,.24,.04)*ember*(2.2+2.*uHeat);');
  };
  m.customProgramCacheKey = () => 'hull3' + (a.ns || ''); return m;
}

export const HULL = {
  white: { tex: 'hull_white', color: [.60, .59, .57], rough: .98, wear: .85, tone: .24, bump: .7 }, graphite: { tex: 'hull_graphite', color: [1.05, 1.08, 1.14], metal: .25, rough: .92, wear: .75, tone: .5, bump: .9 }, orange: { tex: 'paint_orange', color: [1, .62, .52], rough: 1, wear: 1, tone: .2, bump: .8 },
  mech: { tex: 'mech_metal', color: [1.5, 1.5, 1.56], metal: .82, rough: .95, wear: .9, tone: .7, bump: 1.1, rep: 2 }, foil: { tex: 'foil_gold', color: [1.05, .80, .45], metal: 1, rough: 1, wear: 0, tone: .2, bump: 1.3, rep: 3, grime: .5 }, nozzle: { tex: 'nozzle_burnt', color: [.95, .88, .84], metal: 1, rough: 1, wear: .4, tone: .2, bump: .7, rep: 1.6 },
  steel: { tex: 'steel_worn', color: [.57, .575, .59], metal: 1, rough: 1, wear: 1, tone: .22, bump: .55, rep: .72, grime: .55, ns: .42 }, rubber: { tex: 'hull_graphite', color: [.32, .32, .33], rough: 1.1, wear: 0, tone: .1, ns: .42 },
  radiator: { tex: 'hull_graphite', color: [.55, .56, .62], metal: .3, rough: 1, wear: .4, tone: .3 }, cargo: { tex: 'hull_white', color: [.40, .42, .435], rough: 1, wear: .9, tone: .3, bump: .7 }
};
export async function dress(A, root, mask, glow, opt = {}) {        // swap exported slots for real materials
  const maskOf = typeof mask === 'function' ? mask : () => mask, made = {}, jobs = []; root.traverse(o => { if (o.isMesh) jobs.push(o); });
  for (const o of jobs) {
    const slot = o.material.name.replace(/\.\d+$/, '');
    if (glow[slot]) { o.material = glow[slot]; o.castShadow = false; continue; }
    if (slot === 'decal') { const t = await A.tex(opt.decals || 'decals.png', true); o.material = made.decal ??= new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, roughness: .62 }); t.flipY = false; t.needsUpdate = true; o.receiveShadow = true; o.renderOrder = 1; continue; }
    if (slot === 'glass') { o.material = made.glass ??= new THREE.MeshStandardMaterial({ color: opt.glass || 0x0a1016, roughness: .04, metalness: .1, transparent: true, opacity: opt.glassOpacity ?? .5, envMapIntensity: 2.2, depthWrite: false, side: THREE.DoubleSide }); o.renderOrder = 3; continue; }
    const mk = maskOf(o); o.material = made[slot + mk] ??= await hullMat(A, slot, mk, { ...HULL[slot], ...(opt.fixed ? { fixed: true } : {}), ...(opt.over?.[slot] || {}) }); o.castShadow = o.receiveShadow = true;
  }
  return root;
}

export const rockGeo = g => { if (g.attributes.color_1) { g.setAttribute('color', g.attributes.color_1); g.deleteAttribute('color_1'); } return g; };        // COLOR_1 holds the baked cavity and variation
export async function rockMat(A, kind, instanced = false) {
  const [alb, nr] = await Promise.all([A.tex(`pbr/rock_${kind}_a.webp`, true, true), A.tex(`pbr/rock_${kind}_n.jpg`, false, true)]); const metal = { iron: .62 }[kind] || 0;
  const m = new THREE.MeshStandardMaterial({ metalness: metal, roughness: 1, vertexColors: true, envMapIntensity: .42 }); m.U = { uA: { value: alb }, uN: { value: nr }, uScale: { value: 1 }, uTint: { value: new THREE.Color(1, 1, 1) }, uTime: { value: 0 }, uLava: { value: kind === 'lava' ? 1 : 0 }, uIce: { value: kind === 'ice' ? 1 : 0 }, uSat: { value: { red: .58, ice: .42, lava: .8 }[kind] ?? .9 }, uLift: { value: { lava: 4.2, red: 1.35, ice: .74, fracture: 5.2, rubble: 3.1, iron: 2.3 }[kind] ?? 1 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, m.U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP,vON;varying mat3 vNM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP=position;vON=normal;\n#ifdef USE_INSTANCING\nvNM=normalMatrix*mat3(instanceMatrix);\n#else\nvNM=normalMatrix;\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vOP,vON;varying mat3 vNM;uniform sampler2D uA,uN;uniform float uScale,uTime,uLava,uIce,uSat,uLift;uniform vec3 uTint;float cav=1.,glow=0.;vec3 tw,tp;float trough;\n${NOISE}`)
      .replace('#include <map_fragment>', `tp=vOP*uScale;vec3 an=normalize(vON);tw=pow(abs(an),vec3(5.));tw/=tw.x+tw.y+tw.z;vec3 cA=texture2D(uA,tp.yz).rgb*tw.x+texture2D(uA,tp.xz+.37).rgb*tw.y+texture2D(uA,tp.xy+.71).rgb*tw.z;vec3 cB=texture2D(uA,tp.yz*.23+.1).rgb*tw.x+texture2D(uA,tp.xz*.23+.5).rgb*tw.y+texture2D(uA,tp.xy*.23+.8).rgb*tw.z;
        float lB=dot(cB,vec3(.33))/max(.05,dot(textureLod(uA,vec2(.5),9.).rgb,vec3(.33)));vec3 rc=cA*mix(1.,clamp(lB,.45,1.7),.65);rc=mix(vec3(dot(rc,vec3(.3,.59,.11))),rc,uSat)*uTint*uLift;`)
      .replace('#include <color_fragment>', `cav=vColor.r;float fr=vColor.g;rc*=mix(.66,1.16,smoothstep(.10,.90,cav));rc*=mix(.82,1.22,fr);
        if(uLava>.5){float hot=smoothstep(.006,.085,cA.r-cA.b*1.2);hot*=smoothstep(.95,.35,cav)*1.1+.30;glow=hot*(.75+.35*sin(uTime*1.7+vOP.x*3.));rc=mix(rc,vec3(.03),hot);}diffuseColor.rgb=rc;`)
      .replace('#include <roughnessmap_fragment>', 'trough=texture2D(uN,tp.yz).b*tw.x+texture2D(uN,tp.xz+.37).b*tw.y+texture2D(uN,tp.xy+.71).b*tw.z;float roughnessFactor=clamp(trough,mix(.62,.50,uIce),1.);')
      .replace('#include <normal_fragment_maps>', `vec3 sg=sign(vON);vec2 nx=texture2D(uN,tp.yz).xy*2.-1.,ny=texture2D(uN,tp.xz+.37).xy*2.-1.,nz=texture2D(uN,tp.xy+.71).xy*2.-1.;vec3 on=normalize(vON);vec3 pn=normalize(on+.80*(vec3(0.,nx)*tw.x+vec3(ny.x,0.,ny.y)*tw.y+vec3(nz,0.)*tw.z));normal=normalize(vNM*pn);`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vec3(1.,.26,.03)*glow*3.4;').replace('#include <aomap_fragment>', 'float ao2=mix(.50,1.,smoothstep(.1,.8,cav));reflectedLight.indirectDiffuse*=ao2;reflectedLight.indirectSpecular*=ao2;');
  };
  m.customProgramCacheKey = () => 'rock5'; return m;
}
