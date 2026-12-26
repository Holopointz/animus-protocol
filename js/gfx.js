// Renderer + film pipeline: HDR MSAA scene -> physically weighted bloom chain -> lens (streak, ghosts, aberration, zoom blur) -> ACES film grade.
import * as THREE from 'three';
import { params, clamp } from './config.js';

const VS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const DOWN = /* glsl */`varying vec2 vUv;uniform sampler2D t;uniform vec2 px;uniform float first;
vec3 s(vec2 o){vec3 c=texture2D(t,vUv+o*px).rgb;return c.r+c.g+c.b>=0.?min(c,vec3(60.)):vec3(0.);}float k(vec3 c){return 1./(1.+max(c.r,max(c.g,c.b)));}
vec3 pre(vec3 c){float m=max(c.r,max(c.g,c.b));float w=smoothstep(.55,1.7,m);return c*(.018+.982*w);}
void main(){vec3 a=s(vec2(-2,2)),b=s(vec2(0,2)),c=s(vec2(2,2)),d=s(vec2(-2,0)),e=s(vec2(0)),f=s(vec2(2,0)),g=s(vec2(-2,-2)),h=s(vec2(0,-2)),i=s(vec2(2,-2)),j=s(vec2(-1,1)),l=s(vec2(1,1)),m=s(vec2(-1,-1)),n=s(vec2(1,-1));
if(first>.5){vec3 A=pre((a+b+d+e)*.25),B=pre((b+c+e+f)*.25),C=pre((d+e+g+h)*.25),D=pre((e+f+h+i)*.25),E=pre((j+l+m+n)*.25);float wa=k(A)*.125,wb=k(B)*.125,wc=k(C)*.125,wd=k(D)*.125,we=k(E)*.5;gl_FragColor=vec4((A*wa+B*wb+C*wc+D*wd+E*we)/(wa+wb+wc+wd+we),1.);}
else gl_FragColor=vec4(e*.125+(a+c+g+i)*.03125+(b+d+f+h)*.0625+(j+l+m+n)*.125,1.);}`;
const UP = /* glsl */`varying vec2 vUv;uniform sampler2D t,b;uniform vec2 px;uniform float mixv;void main(){vec3 c=texture2D(t,vUv).rgb*4.;c+=(texture2D(t,vUv+px*vec2(-1,0)).rgb+texture2D(t,vUv+px*vec2(1,0)).rgb+texture2D(t,vUv+px*vec2(0,1)).rgb+texture2D(t,vUv+px*vec2(0,-1)).rgb)*2.;c+=texture2D(t,vUv+px).rgb+texture2D(t,vUv-px).rgb+texture2D(t,vUv+px*vec2(-1,1)).rgb+texture2D(t,vUv+px*vec2(1,-1)).rgb;gl_FragColor=vec4(texture2D(b,vUv).rgb+c/16.*mixv,1.);}`;
const FINAL = /* glsl */`varying vec2 vUv;uniform sampler2D tS,tB,tL;uniform float uLens;uniform vec3 uLit;uniform vec2 uRes;uniform float uT,uCA,uBlur,uVig,uGrain,uExp,uBloom,uDmg,uFade,uWhite,uAsp,uDesat;uniform vec3 uSun,uSunC,uTint,uHole;uniform vec2 uCen;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 S(vec2 u){vec3 a=texture2D(tS,u).rgb;if(!(a.r+a.g+a.b>=0.))a=vec3(0.);float k=1.;if(uHole.z>0.){float q=length((u-uHole.xy)*vec2(uAsp,1.));k-=.9*(1.-smoothstep(uHole.z*.90,uHole.z,q))*(1.-smoothstep(.002,.05,a.r+a.g+a.b));}return min(a,vec3(200.))+texture2D(tB,u).rgb*uBloom*k;}
vec3 aces(vec3 v){v=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*v;vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.4329510)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);}
float hex(vec2 p,float r){p=abs(p);return smoothstep(r,r*.90,max(dot(p,vec2(.5,.8660254)),p.x));}
void main(){vec2 u=vUv,c=u-uCen;float r2=dot(c*vec2(uAsp,1.),c*vec2(uAsp,1.));vec3 col;float j=h(gl_FragCoord.xy+fract(uT)*91.);
 vec2 ca=c*(uCA*(.25+r2*1.8));
 if(uBlur>.001){col=vec3(0.);float W=0.;for(int i=0;i<12;i++){float f=(float(i)+j)/12.;vec2 q=u-c*f*uBlur*smoothstep(.02,.45,sqrt(r2));float w=1.-f*.5;col+=vec3(S(q+ca).r,S(q).g,S(q-ca).b)*w;W+=w;}col/=W;}
 else col=vec3(S(u+ca).r,S(u).g,S(u-ca).b);
 if(uSun.z>.002){vec2 s=uSun.xy,d=(u-s)*vec2(uAsp,1.);float L=length(d);vec3 fl=vec3(0.);fl+=vec3(.35,.60,1.)*exp(-abs(d.y)*230.)*exp(-abs(d.x)*2.6)*.55;fl+=uSunC*(exp(-L*4.2)*.07+exp(-L*15.)*.42);
  vec2 ax=vec2(.5)-s;for(int i=0;i<6;i++){float f=float(i);float k=.55+f*.31+(i>3?.35:0.);float R=.018+.020*mod(f*2.7,3.);vec2 g=(u-(s+ax*k))*vec2(uAsp,1.);vec3 tc=mix(vec3(.25,.55,1.),vec3(1.,.55,.25),fract(f*.37));fl+=tc*hex(g,R)*.010*(1.+f*.2);}
  float ring=abs(length((u-(s+ax*2.2))*vec2(uAsp,1.))-.34);fl+=vec3(.6,.8,1.)*exp(-ring*ring*4200.)*.018;col+=fl*uSun.z;}
 if(uLens>.5){vec4 gl=texture2D(tL,vUv);float dst=clamp(gl.g,0.,1.),chp=clamp(gl.r,0.,1.);if(dst+chp+gl.a>.004){vec3 b=vec3(0.);float rr=.010+.030*max(dst,chp);for(int i=0;i<12;i++){float f=float(i),q=f*2.39996+j*6.2832;vec3 x=texture2D(tS,u+vec2(cos(q)/uAsp,sin(q))*rr*sqrt((f+.5)/12.)).rgb;if(x.r+x.g+x.b>=0.)b+=min(x,vec3(6.));}b/=12.;
  vec3 lg=min(texture2D(tB,vUv).rgb*uBloom,vec3(1.5)),sl=uSunC*.6+.18;col=mix(col,b*.84+sl*.045+uLit*.075+lg*.8,dst*.92);col=mix(col,b*.12+(sl*.085+uLit*.16+lg*1.1)*(.12+1.2*gl.b/max(gl.r,.05)),chp*.90);col+=vec3(1.,.36,.09)*gl.a*.75;}}
 col*=uExp;float vg=1.-uVig*smoothstep(.10,1.05,r2*1.5);col*=vg;
 col=mix(col,vec3(dot(col,vec3(.25,.65,.10))),uDesat);
 float lum=dot(col,vec3(.2126,.7152,.0722));col*=mix(mix(vec3(1.),uTint*1.25,.07),vec3(1.02,1.0,.97),smoothstep(.02,.7,lum));
 col+=vec3(1.,.06,.02)*uDmg*(smoothstep(.14,.80,r2))*.26;
 col+=vec3(3.4,3.9,4.8)*uWhite;col=aces(col);col=mix(col*12.92,1.055*pow(max(col,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,col));
 float g=(h(gl_FragCoord.xy+fract(uT*7.13)*417.)+h(gl_FragCoord.yx*1.3+fract(uT*3.7)*211.)-1.);col+=g*uGrain*(1.-.55*smoothstep(.0,.9,lum));gl_FragColor=vec4(col*uFade,1.);}`;

export class Gfx {
  constructor(canvas) {
    canvas.addEventListener('webglcontextrestored', () => location.reload());      // a driver reset takes every texture with it: start clean
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, preserveDrawingBuffer: params.has('shot') }); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.info.autoReset = false;
    this.max = Math.min(devicePixelRatio || 1, 2); this.q = parseFloat(params.get('scale')) || 1; this.fixed = params.has('scale'); this.acc = 0; this.nf = 0; this.fs = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.fs.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.fs); this.oc = new THREE.Camera(); const M = (f, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false });
    this.down = M(DOWN, { t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } }); this.up = M(UP, { t: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() }, mixv: { value: 1 } });
    this.u = { tS: { value: null }, tB: { value: null }, uRes: { value: new THREE.Vector2() }, uT: { value: 0 }, uCA: { value: .006 }, uBlur: { value: 0 }, uVig: { value: .55 }, uGrain: { value: .030 }, uExp: { value: 1.0 }, uBloom: { value: .30 }, uDmg: { value: 0 }, uFade: { value: 0 }, uWhite: { value: 0 }, uDesat: { value: 0 }, uAsp: { value: 1 }, uSun: { value: new THREE.Vector3() }, uHole: { value: new THREE.Vector3() }, uSunC: { value: new THREE.Vector3(1, 1, 1) }, tL: { value: null }, uLens: { value: 0 }, uLit: { value: new THREE.Vector3() }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uCen: { value: new THREE.Vector2(.5, .5) } }; this.fin = M(FINAL, this.u); this.res = new THREE.Vector2(); this.size();
    addEventListener('resize', () => this.size());
  }
  size() {
    const w = innerWidth || 1280, h = innerHeight || 720, k = this.max * this.q; this.r.setPixelRatio(this.max); this.r.setSize(w, h, false); const W = Math.max(2, Math.round(w * k)), H = Math.max(2, Math.round(h * k)); this.res.set(W, H); this.asp = w / h; const o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false };
    this.main?.dispose(); this.main = new THREE.WebGLRenderTarget(W, H, { ...o, samples: 4, depthBuffer: true }); for (const x of [...(this.D || []), ...(this.U || [])]) x.dispose(); this.D = []; this.U = []; let a = W >> 1, b = H >> 1; for (let i = 0; i < 7 && Math.min(a, b) > 4; i++) { this.D.push(new THREE.WebGLRenderTarget(a, b, { ...o, depthBuffer: false })); if (i < 6) this.U.push(new THREE.WebGLRenderTarget(a, b, { ...o, depthBuffer: false })); a >>= 1; b >>= 1; } this.onsize?.(this.asp);
  }
  pass(m, rt) { this.fs.material = m; this.r.setRenderTarget(rt); this.r.render(this.sc, this.oc); }
  render(scene, cam, dt) {
    const r = this.r, D = this.D, U = this.U, u = this.u; r.info.reset(); r.setRenderTarget(this.main); r.render(scene, cam); let t = this.main.texture, w = this.res.x, h = this.res.y;
    D.forEach((d, i) => { const x = this.down.uniforms; x.t.value = t; x.px.value.set(1 / w, 1 / h); x.first.value = i ? 0 : 1; this.pass(this.down, d); t = d.texture; w = d.width; h = d.height; });
    for (let i = D.length - 2; i >= 0; i--) { const x = this.up.uniforms; x.t.value = t; x.b.value = D[i].texture; x.px.value.set(1 / w, 1 / h); x.mixv.value = i > 3 ? 1.15 : .92; this.pass(this.up, U[i]); t = U[i].texture; w = U[i].width; h = U[i].height; }
    u.tS.value = this.main.texture; u.tB.value = t; u.uLens.value = this.lens?.render() ? 1 : 0; u.tL.value = this.lens?.rt.texture ?? null; if (this.lens) u.uLit.value.copy(this.lens.lit); u.uT.value = (u.uT.value + dt) % 100; u.uAsp.value = this.asp; u.uRes.value.copy(this.res); this.pass(this.fin, null); this.adapt(dt);
  }
  adapt(dt) { if (this.fixed || dt <= 0 || dt > .2 || document.hidden) return; this.acc += dt; this.nf++; if (this.nf < 90) return; const ms = this.acc / this.nf * 1000; this.acc = this.nf = 0; this.ms = ms; if (ms <= 21 || this.capped) return;
    if (this.q0 === undefined) { this.q0 = this.q; this.ms0 = ms; this.st = 0; } else if (++this.st >= 3 && ms > this.ms0 * .9) { this.q = this.q0; this.capped = true; this.size(); return; }        // 60% fewer pixels did not help: the display is capped, so go back to full sharpness
    if (this.q > .5) { this.q = clamp(this.q * .87, .5, 1); this.size(); } }
}
