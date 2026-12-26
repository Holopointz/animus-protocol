// Everything beyond the play field: nebula cubemaps, lensed black hole, stars + light-speed streaks, planets, sun and flare.
import * as THREE from 'three';
import { LEVELS, clamp, smooth, mix } from './config.js';

const TAU = Math.PI * 2;
export const NOISE = /* glsl */`
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}`;

const domeVS = /* glsl */`varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}`;
const domeFS = /* glsl */`
varying vec3 vD;uniform samplerCube uSky;uniform float uTime,uGain,uTunnel,uFlash,uBH,uSeed;uniform vec3 uFwd,uUp,uBHd,uTint;
${NOISE}
vec3 sky(vec3 d){vec3 c=textureCube(uSky,d).rgb;float l=max(c.r,max(c.g,c.b));return c*(1.+1.6*l*l)*uGain;}
vec3 disk(vec3 p,float r,vec3 v,vec3 n){          // glowing accretion gas, doppler boosted
  float a=atan(dot(p,cross(n,normalize(vec3(.3,.2,1.)))),dot(p,normalize(vec3(.3,.2,1.)-n*dot(n,vec3(.3,.2,1.)))));
  float w=uTime*2.2/pow(r,1.5);float s1=fract(uTime*.05),s2=fract(uTime*.05+.5);
  float t1=fbm(vec3(cos(a+s1*20./pow(r,1.5))*r*1.1,sin(a+s1*20./pow(r,1.5))*r*1.1,r*2.6)),t2=fbm(vec3(cos(a+s2*20./pow(r,1.5))*r*1.1+9.,sin(a+s2*20./pow(r,1.5))*r*1.1,r*2.6));
  float t=mix(t1,t2,abs(s1*2.-1.));float ph=a+7.5*log(r)-w*.25;vec3 q1=vec3(cos(ph)*1.7,sin(ph)*1.7,r*3.1),q2=vec3(cos(ph*1.)*4.6+5.,sin(ph)*4.6,r*7.3);float st=fbm(q1)*.62+fbm(q2)*.38;t=smoothstep(.30,.74,st*.72+t*.34);t=t*t*1.25;
  float e=smoothstep(2.6,3.3,r)*(1.-smoothstep(7.5,13.,r));vec3 dir=normalize(cross(n,p));float dop=1./(1.-.62*dot(dir,-v)/sqrt(max(r*.45,1.)));
  float T=pow(3./r,.72)*pow(dop,.9);vec3 c=mix(vec3(1.,.28,.06),vec3(1.,.74,.42),smoothstep(.25,.75,T));c=mix(c,vec3(.86,.94,1.),smoothstep(.85,1.7,T));
  return c*e*(.10+t*1.5)*pow(dop,2.3)*pow(3./r,1.75)*2.1;}
vec3 hole(vec3 d){
  float D=2.6/uBH*1.7;vec3 o=-uBHd*D;float b=length(cross(d,uBHd))*D;float ahead=dot(d,uBHd);
  if(ahead<0.||b>17.)return sky(d);
  vec3 p=o+d*max(0.,dot(-o,d)-18.),v=d;vec3 h=cross(p,v);float h2=dot(h,h);vec3 n=normalize(vec3(.22,-.24,.945));vec3 col=vec3(0.);float tr=1.;bool fell=false;float nc=0.,edge=smoothstep(.05,.22,abs(b-2.62));
  for(int i=0;i<170;i++){float r=length(p);if(r<1.02){fell=true;break;}if(r>19.&&dot(p,v)>0.)break;
    float s=clamp(r*.062,.022,.9);vec3 q=p;v+=-1.5*h2*p/pow(r,5.)*s;p+=v*s;float a=dot(q,n),c=dot(p,n);
    if(a*c<0.){vec3 x=mix(q,p,a/(a-c));float rr=length(x);nc+=1.;if(rr>2.6&&rr<13.){col+=tr*disk(x,rr,normalize(v),n)*(nc>1.5?edge:1.);tr*=1.-.55*smoothstep(13.,6.,rr);}}}
  vec3 bg=(fell||b<2.60)?vec3(0.):sky(normalize(mix(v,d,smoothstep(9.,17.,b))))*smoothstep(2.62,2.95,b);
  float pr=exp(-pow((b-2.66)/.030,2.))+.22*exp(-pow((b-2.70)/.10,2.));return col+bg*tr+vec3(1.,.80,.58)*pr*tr*1.5;}
vec3 tunnel(vec3 d){
  vec3 R=normalize(cross(uFwd,uUp)),U=cross(R,uFwd);float z=dot(d,uFwd);vec2 q=vec2(dot(d,R),dot(d,U));float r=length(q)+1e-4,a=atan(q.y,q.x);float dep=z/r;
  vec3 c=vec3(0.);float az=a/6.2831853+.5;
  for(int k=0;k<3;k++){float n=70.+float(k)*63.;float id=floor(az*n),f=fract(az*n)-.5;float h=h31(vec3(id,float(k)*7.+uSeed,3.));float sp=9.+h*26.;float x=fract(dep*(.045+h*.05)+uTime*sp*.09+h*31.);
    float len=smoothstep(0.,.10,x)*smoothstep(1.,.25,x);float w=exp(-f*f*(26.+60.*h));c+=mix(vec3(.30,.56,1.),vec3(.95,.98,1.),h)*len*w*(.35+h*h*2.6);}
  float s=fbm(vec3(cos(a)*2.2,sin(a)*2.2,dep*.5+uTime*5.));vec3 haze=mix(vec3(.02,.06,.22),mix(vec3(.16,.42,1.),uTint,.35),smoothstep(.32,.80,s))*1.1;
  float core=exp(-r*r*7.)*step(0.,z);return (haze*.34+c*c*.50*vec3(.52,.76,1.10))*smoothstep(.05,.85,r)+(core*.42+exp(-r*r*90.)*step(0.,z)*2.0)*vec3(.46,.72,1.12)*.78;}
void main(){vec3 d=normalize(vD);vec3 c=uTunnel>.999?vec3(0.):(uBH>.001?hole(d):sky(d));if(uTunnel>.001)c=mix(c,tunnel(d),uTunnel);gl_FragColor=vec4(c+uFlash*vec3(.8,.9,1.),1.);}`;

// one instanced quad per star. Each is a capsule between A and B; at rest A==B (a point), in a jump B races outwards from the vanishing point.
const starVS = /* glsl */`
attribute vec3 aDir;attribute vec3 aCol;attribute vec2 aMag;uniform vec3 uFwd;uniform float uStretch,uPx,uGain,uFade;uniform vec2 uRes;uniform mat3 uRot;uniform vec4 uMask;varying vec2 vP;varying float vL,vW;varying vec3 vC;
void main(){mat3 V=mat3(viewMatrix)*uRot;vec3 fw=uFwd*uRot;float k=.35+aMag.y*.65;vec3 a=V*aDir,b=V*(aDir-fw*uStretch*k*(1.2+1.6*uStretch));float n=-.02;gl_Position=vec4(2.,2.,2.,1.);if(uMask.w>0.&&uStretch<.02&&dot(uRot*aDir,uMask.xyz)>uMask.w)return;
 if(a.z>n&&b.z>n)return;if(a.z>n)a=mix(b,a,(b.z-n)/(b.z-a.z));if(b.z>n)b=mix(a,b,(a.z-n)/(a.z-b.z));
 vec4 A=projectionMatrix*vec4(a,1.),B=projectionMatrix*vec4(b,1.);vec2 pa=A.xy/A.w*uRes*.5,pb=B.xy/B.w*uRes*.5;vec2 d=pb-pa;float L=length(d);
 float w=aMag.x*uPx;vec2 t=L>.5?d/L:vec2(1.,0.),m=vec2(-t.y,t.x);float ext=w*2.6;vP=vec2(mix(-ext,L+ext,position.x+.5),position.y*2.*ext);vec2 s=pa+t*vP.x+m*vP.y;
 vL=L;vW=w;vC=aCol*uGain*uFade*(1.+uStretch*uStretch*9.)/(1.+L*.0030);gl_Position=vec4(s/(uRes*.5),.99999,1.);}`;
const starFS = /* glsl */`varying vec2 vP;varying float vL,vW;varying vec3 vC;void main(){float x=vP.x-clamp(vP.x,0.,vL);float d=length(vec2(x,vP.y))/vW;float g=exp(-d*d*2.4);float tail=vL>2.?mix(1.,.18,clamp(vP.x/vL,0.,1.)):1.;gl_FragColor=vec4(vC*g*tail,1.);}`;

const planetVS = /* glsl */`varying vec2 vUv;varying vec3 vN,vP,vO;void main(){vUv=uv;vO=normal;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const planetFS = /* glsl */`
varying vec2 vUv;varying vec3 vN,vP,vO;uniform sampler2D uMap,uNrm,uAux,uRing;uniform vec3 uSun,uSunC,uAtmo,uFill,uC,uRN;uniform float uAP,uTime,uR,uSpin,uBump,uLit;uniform mat3 uM;
${NOISE}
vec3 nrm(vec2 uv){vec3 t=texture2D(uNrm,uv).xyz*2.-1.;vec3 T=normalize(cross(vec3(0.,1.,0.),vO)),B=cross(vO,T);return normalize(uM*(vO*max(t.z,.2)+(T*t.x+B*t.y)*uBump));}
void main(){vec3 V=normalize(cameraPosition-vP),G=normalize(vN),N=G;vec2 uv=vec2(fract(vUv.x+uSpin),vUv.y);vec2 dx=dFdx(vUv),dy=dFdy(vUv);
#define TX(s,u) textureGrad(s,u,dx,dy)
#ifdef GAS
 float lat=(vUv.y-.5)*3.14159;float sh=sin(lat*26.)*.6+sin(lat*11.+1.)*.4;float p1=fract(uTime*.012),p2=fract(uTime*.012+.5);vec2 q=vec2(vn(vec3(uv*vec2(60.,34.),uTime*.05)),vn(vec3(uv*vec2(60.,34.)+9.,uTime*.05)))-.5;
 vec3 a=TX(uMap,uv+vec2(sh*p1*.02,0.)+q*vec2(.0016,.0026)).rgb,b=TX(uMap,uv+vec2(sh*p2*.02,0.)+q*vec2(.0016,.0026)).rgb;vec3 alb=mix(a,b,abs(p1*2.-1.));alb*=.94+.12*vn(vec3(uv*vec2(420.,900.),1.));
#else
 vec3 alb=TX(uMap,uv).rgb;N=nrm(uv);
#endif
 float g=dot(G,uSun),l=max(dot(N,uSun),0.)*smoothstep(-.06,.10,g);vec3 c=vec3(0.);
#ifdef EARTH
 vec3 aux=TX(uAux,uv).rgb;vec2 cu=vec2(fract(vUv.x+uSpin*1.18),vUv.y);float cl=TX(uAux,cu).g;float cs=TX(uAux,cu+vec2(.0011*sign(uSun.x),-.0006)).g;l*=1.-.16*cs*(1.-cl);
 vec3 H=normalize(uSun+V);float sp=pow(max(dot(G,H),0.),70.)*aux.r*(1.-cl);alb=mix(alb*1.15,vec3(.93,.95,.98),smoothstep(.08,.85,cl));c+=uSunC*sp*1.6*vec3(1.,.9,.75);
 float night=smoothstep(-.02,-.30,g);c+=pow(aux.b,1.25)*(1.-cl*.85)*night*vec3(1.,.74,.46)*.55;
#endif
#ifdef CLOUDY
 float cl2=TX(uAux,vec2(fract(vUv.x+uSpin*2.2),vUv.y)).r;alb=mix(alb,TX(uAux,uv).rgb*1.1,.82);alb*=.88+.24*cl2;l=mix(l,max(g*.85+.12,0.)*smoothstep(-.18,.2,g),.8);
#endif
#ifdef RINGS
 float den=dot(uSun,uRN);float tt=dot(uC-vP,uRN)/den;if(tt>0.){float rr=length(vP+uSun*tt-uC)/uR;if(rr>1.24&&rr<2.30)l*=1.-.82*texture2D(uRing,vec2((rr-1.24)/1.06,.5)).a;}
#endif
 c+=alb*(uSunC*uLit*l*.62+uFill*.10*(.4+.6*max(dot(N,V),0.)));float rim=pow(1.-max(dot(G,V),0.),4.5);float day=smoothstep(-.12,.60,g);c+=uAtmo*uAP*(rim*.62+.030)*day*length(uSunC)*.28;gl_FragColor=vec4(c,1.);}`;
const atmoFS = /* glsl */`varying vec3 vP;uniform vec3 uC,uSun,uAtmo,uSunC;uniform float uR,uAP;void main(){vec3 d=normalize(vP-cameraPosition),o=uC-cameraPosition;float t=dot(o,d);vec3 q=cameraPosition+d*t-uC;float b=length(q);vec3 n=q/b;
 float h=(b-uR)/(uR*.0135);float dens=h<0.?exp(h*1.5):exp(-h*2.4);float s=dot(n,uSun);float day=pow(smoothstep(-.22,.95,s),1.4);vec3 warm=mix(vec3(1.,.42,.18),vec3(1.),smoothstep(-.18,.30,s));gl_FragColor=vec4(uAtmo*warm*dens*day*uAP*length(uSunC)*.30,1.);}`;
const sunFS = /* glsl */`varying vec3 vN,vP,vO;uniform float uTime;${NOISE}
void main(){vec3 V=normalize(cameraPosition-vP);float m=max(dot(normalize(vN),V),0.);vec3 p=vO*30.;float w=fbm(p+uTime*.03);float g=fbm(p*3.2+w*2.4+vec3(0.,uTime*.05,0.));float gr=vn(vO*260.+w*5.+uTime*.12);float cell=vn(vO*110.-uTime*.09);
 float spot=smoothstep(.60,.70,fbm(vO*3.1+4.));float h=smoothstep(.22,.80,g)*.72+gr*.16+cell*.16;h*=1.-spot*.72;float fil=pow(1.-abs(2.*fbm(vO*7.+w*3.-uTime*.02)-1.),14.);h+=fil*.22;h=.74+(h-.55)*.40;
 vec3 c=mix(vec3(.34,.035,.0),vec3(1.,.27,.03),smoothstep(.05,.45,h));c=mix(c,vec3(1.,.66,.20),smoothstep(.42,.78,h));c=mix(c,vec3(1.,.93,.72),smoothstep(.78,1.2,h));
 float limb=1.-.58*(1.-m)-.18*(1.-m)*(1.-m);vec3 lt=pow(vec3(limb),vec3(.8,1.5,2.4));gl_FragColor=vec4(c*(.70+1.30*h)*1.34*lt,1.);}`;
const coronaFS = /* glsl */`varying vec2 vUv;uniform float uTime,uK;${NOISE}
void main(){vec2 p=(vUv-.5)*2.*uK;float r=length(p),a=atan(p.y,p.x);vec3 q=vec3(cos(a),sin(a),0.);if(r<.985)discard;float e=r-1.;
 float ray=fbm(q*3.+vec3(0.,0.,e*1.2-uTime*.05)),fine=fbm(q*14.+vec3(0.,0.,e*2.5-uTime*.11));float c=exp(-e*3.4)*(.32+ray*.9)*(.6+fine*.8)+exp(-e*15.)*1.6;
 float ed=0.;for(int i=0;i<4;i++){float an=float(i)*1.71+.6;float da=atan(sin(a-an),cos(a-an));float w=.11+.05*sin(float(i)*3.1);float H=.13+.07*sin(float(i)*5.3+uTime*.05);float arch=H*(1.-pow(abs(da)/w,2.));float th=.016+.02*fine;ed+=step(abs(da),w)*exp(-pow((e-max(arch,0.))/th,2.))*(.4+fine*1.6);}
 float f=smoothstep(uK,uK*.55,r);gl_FragColor=vec4((vec3(1.,.42,.12)*c+vec3(1.,.30,.10)*ed*1.9)*f,1.);}`;
const quadVS = `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const spikeFS = /* glsl */`varying vec2 vUv;uniform vec3 uCol;uniform float uAng;void main(){vec2 p=(vUv-.5)*2.;float r=length(p);float s=0.;for(int i=0;i<4;i++){float a=i==3?0.:uAng+float(i)*1.0472;vec2 d=vec2(cos(a),sin(a));float al=abs(dot(p,d)),ac=abs(dot(p,vec2(-d.y,d.x)));s+=exp(-ac*150.)*exp(-al*(i==3?13.:6.5));}
 float g=exp(-r*r*900.)*5.+exp(-r*24.)*.7;gl_FragColor=vec4(uCol*(g+s*.9)*smoothstep(1.,.6,r),1.);}`;
const ringVS = `varying vec3 vP;varying vec2 vUv;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const ringFS = /* glsl */`varying vec3 vP;varying vec2 vUv;uniform sampler2D uRing;uniform vec3 uC,uSun,uSunC,uRN;uniform float uR;${NOISE}
void main(){vec3 q=vP-uC;float r=length(q)/uR;float u=(r-1.24)/1.06;if(u<0.||u>1.)discard;vec4 t=texture2D(uRing,vec2(u,.5));float fine=.72+.5*vn(vec3(r*420.,1.,1.))*vn(vec3(r*130.,4.,1.))+.10*vn(vec3(q.xy*.6,q.z*.6));
 float along=dot(q,uSun);float perp=length(q-uSun*along)/uR;float sh=along<0.?smoothstep(.97,1.03,perp):1.;vec3 V=normalize(cameraPosition-vP);float fwd=pow(max(dot(-V,uSun),0.),4.);
 vec3 c=pow(mix(t.rgb,vec3(.86,.78,.68),.18),vec3(1.9))*1.45*fine*(.75+1.4*fwd)*uSunC*.30*sh;gl_FragColor=vec4(c+vec3(.004),smoothstep(.04,.95,t.a)*.95);}`;
const pulsarFS = /* glsl */`varying vec2 vUv;uniform float uTime;uniform vec3 uCol;${NOISE}void main(){vec2 p=(vUv-.5)*2.;float r=length(p);float a=.42+.16*sin(uTime*.6);vec2 d=vec2(cos(a+.9),sin(a+.9));float al=dot(p,d),ac=abs(dot(p,vec2(-d.y,d.x)));float w=.006+abs(al)*.075;float n=fbm(vec3(al*9.-sign(al)*uTime*2.,ac*30.,1.));
 float jet=exp(-pow(ac/w,2.)*1.6)*exp(-abs(al)*6.2)*(.25+n*1.1);float shock=0.;float g=exp(-r*r*2600.)*18.+exp(-r*34.)*1.8;float beat=.75+.5*pow(.5+.5*sin(uTime*7.),6.);gl_FragColor=vec4(uCol*(jet*1.15+shock+g*beat)*smoothstep(1.,.7,r),1.);}`;

const add = (fs, u, extra = {}) => new THREE.ShaderMaterial({ vertexShader: quadVS, fragmentShader: fs, uniforms: u, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, ...extra });

export class Sky {
  constructor(renderer, scene, assets) {
    this.r = renderer; this.scene = scene; this.A = assets; this.group = new THREE.Group(); scene.add(this.group); this.time = 0; this.warp = { pass: 0, stretch: 0, tunnel: 0, flash: 0, fwd: new THREE.Vector3(0, 1, 0), planet: 1 }; this.sunDir = new THREE.Vector3(0, 1, .3).normalize();
    this.dome = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.ShaderMaterial({ vertexShader: domeVS, fragmentShader: domeFS, side: THREE.BackSide, depthTest: false, depthWrite: false, uniforms: { uSky: { value: null }, uTime: { value: 0 }, uGain: { value: 1 }, uTunnel: { value: 0 }, uFlash: { value: 0 }, uBH: { value: 0 }, uSeed: { value: 1 }, uFwd: { value: this.warp.fwd }, uUp: { value: new THREE.Vector3(0, 0, 1) }, uBHd: { value: new THREE.Vector3(0, 1, 0) }, uTint: { value: new THREE.Color('#58f0ff') } } }));
    this.dome.frustumCulled = false; this.dome.renderOrder = -100; scene.add(this.dome); this.makeStars(); this.makeSpikes();
    this.pm = new THREE.PMREMGenerator(renderer); this.envScene = new THREE.Scene(); this.envDome = new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { uSky: { value: null }, uSun: { value: this.sunDir }, uC: { value: new THREE.Color() }, uFill: { value: new THREE.Color() } }, vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec3 vD;uniform samplerCube uSky;uniform vec3 uSun,uC,uFill;void main(){vec3 d=normalize(vD);vec3 c=textureCube(uSky,d).rgb;float s=max(dot(d,uSun),0.);vec3 k=normalize(vec3(-.4,-.8,.7));float soft=pow(max(dot(d,k),0.),5.);gl_FragColor=vec4(mix(vec3(dot(c,vec3(.3,.5,.2))),c,.62)*2.5+mix(vec3(dot(uFill,vec3(.33))),uFill,.6)*.5+uC*(pow(s,40.)*2.4+pow(s,6.)*.16)+mix(vec3(.62,.70,.82),uFill*2.4,.6)*soft*.20,1.);}' })); this.envScene.add(this.envDome);
  }
  makeStars() {
    const N = 5200, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const d = new Float32Array(N * 3), c = new Float32Array(N * 3), m = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) {
      const z = Math.random() * 2 - 1, a = Math.random() * TAU, s = Math.sqrt(1 - z * z); d.set([s * Math.cos(a), s * Math.sin(a), z], i * 3); const b = Math.min(9, .05 + Math.pow(Math.random(), -.74) * .085), t = Math.random();
      const k = t < .45 ? [1, .95, .87] : t < .76 ? [.58, .76, 1] : t < .93 ? [1, .72, .44] : [1, .48, .26]; c.set(k.map(x => x * b), i * 3); m.set([.62 + Math.min(1.15, b * .26), Math.random()], i * 2);
    }
    g.setAttribute('aDir', new THREE.InstancedBufferAttribute(d, 3)); g.setAttribute('aCol', new THREE.InstancedBufferAttribute(c, 3)); g.setAttribute('aMag', new THREE.InstancedBufferAttribute(m, 2)); g.instanceCount = N;
    this.stars = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: starVS, fragmentShader: starFS, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true, uniforms: { uFwd: { value: this.warp.fwd }, uStretch: { value: 0 }, uPx: { value: 1 }, uGain: { value: 1 }, uFade: { value: 1 }, uRot: { value: new THREE.Matrix3() }, uMask: { value: new THREE.Vector4() }, uRes: { value: new THREE.Vector2(1, 1) } } })); this.stars.frustumCulled = false; this.stars.renderOrder = -90; this.scene.add(this.stars);
  }
  makeSpikes() {        // the few very bright foreground stars get JWST style diffraction spikes
    this.spikes = new THREE.Group(); this.scene.add(this.spikes);
    for (let i = 0; i < 16; i++) { const z = Math.random() * 1.1 - .45, a = Math.random() * TAU, s = Math.sqrt(1 - z * z), k = 60 + Math.pow(Math.random(), 3) * 190; const m = new THREE.Mesh(new THREE.PlaneGeometry(k, k), add(spikeFS, { uCol: { value: new THREE.Color().setHSL(Math.random() < .6 ? .58 : .07, .55, .72) }, uAng: { value: .5236 } }, { depthTest: true })); m.position.set(s * Math.cos(a), s * Math.sin(a), z).multiplyScalar(2600); m.userData.d = m.position.clone(); m.renderOrder = -80; this.spikes.add(m); }
  }
  up = new WeakSet();
  async prepare(i) { const L = LEVELS[i], p = L.planet, A = this.A; const j = [A.cube('sky' + (i + 1), i + 1)]; if (p.map) j.push(A.tex('planets/' + p.map + '.webp', true)); if (['rock', 'cloudy', 'earth'].includes(p.kind)) j.push(A.tex(`planets/${p.map}_n.jpg`)); if (p.kind === 'earth') j.push(A.tex('planets/earth_aux.jpg')); if (p.kind === 'cloudy') j.push(A.tex('planets/venus_clouds.webp', true)); if (p.rings) j.push(A.tex('planets/saturn_ring.png', true)); if (L.moon) j.push(A.tex('planets/mercury.webp', true), A.tex('planets/mercury_n.jpg')); const t = await Promise.all(j); for (const x of t) { if (this.up.has(x)) continue; this.up.add(x); this.r.initTexture(x); await new Promise(r => setTimeout(r, 40)); } return t; }
  async load(i) {
    const L = LEVELS[i], A = this.A; await this.prepare(i); this.level = L; const cube = await A.cube('sky' + (i + 1), i + 1); this.group.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); this.group.clear(); this.anim = [];
    this.sunDir.set(...L.sun.dir).normalize(); this.sunCol = new THREE.Color(...L.sun.color); const u = this.dome.material.uniforms; u.uSky.value = cube; u.uGain.value = L.sky; u.uTint.value.set(L.tint); u.uSeed.value = i * 3.7; u.uBH.value = L.blackhole ? L.blackhole.size : 0; if (L.blackhole) u.uBHd.value.set(...L.blackhole.dir).normalize();
    const e = this.envDome.material.uniforms; e.uSky.value = cube; e.uC.value.copy(this.sunCol).multiplyScalar(L.sun.power); e.uFill.value.setRGB(...L.fill); const old = this.env; this.env = this.pm.fromScene(this.envScene, .02, .1, 100); this.scene.environment = this.env.texture; if (old) old.dispose();
    { const M = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(i * 2.13 + .4, i * 1.37, i * 3.31)), S = this.stars.material.uniforms, bh = L.blackhole, q = bh ? new THREE.Vector3(...bh.dir).normalize() : null, c = bh ? Math.cos(bh.size * .95) : 0; S.uRot.value.setFromMatrix4(M); S.uMask.value.set(q?.x || 0, q?.y || 0, q?.z || 0, c); for (const m of this.spikes.children) { m.position.copy(m.userData.d).applyMatrix4(M); m.visible = !q || m.position.dot(q) / m.position.length() < c; } }        // every sector gets its own star field, none drawn over the black hole
    this.planetRoot = new THREE.Group(); this.group.add(this.planetRoot); await this.makePlanet(L.planet, L); if (L.moon) await this.makeMoon(L); if (L.pulsar) this.makePulsar(L.pulsar); if (L.planet.kind !== 'sun' && !L.blackhole) this.makeSunDisc(L); return L;
  }
  sunUniforms(L) { return { uSun: { value: this.sunDir }, uSunC: { value: this.sunCol.clone().multiplyScalar(L.sun.power) }, uFill: { value: new THREE.Color(...L.fill) }, uTime: { value: 0 } }; }
  async makePlanet(p, L) {
    const A = this.A, dir = new THREE.Vector3(...p.dir).normalize(), C = dir.clone().multiplyScalar(p.dist), R = p.radius; this.pl = { dir, dist: p.dist, C, R, spin: p.spin }; const root = new THREE.Group(); root.position.copy(C); this.planetRoot.add(root); this.pl.root = root; const geo = new THREE.SphereGeometry(R, 160, 96);
    if (p.kind === 'sun') {
      const m = new THREE.ShaderMaterial({ vertexShader: planetVS, fragmentShader: sunFS, uniforms: { uTime: { value: 0 } } }); root.add(new THREE.Mesh(geo, m)); const K = 2.7, c = new THREE.Mesh(new THREE.PlaneGeometry(R * 2 * K, R * 2 * K), add(coronaFS, { uTime: { value: 0 }, uK: { value: K } })); root.add(c); this.anim.push(t => { m.uniforms.uTime.value = c.material.uniforms.uTime.value = t; }, (t, cam) => c.quaternion.copy(cam.quaternion)); return;
    }
    const tilt = new THREE.Euler(Math.PI / 2 + ({ saturn: -.36, uranus: .9, jupiter: .10, earth: .35 }[p.map] ?? .2), 0, { saturn: .22, uranus: -.5, earth: -.3 }[p.map] ?? .15); const mesh = new THREE.Mesh(geo); mesh.rotation.copy(tilt); mesh.updateMatrix(); const M3 = new THREE.Matrix3().setFromMatrix4(mesh.matrix), rn = new THREE.Vector3(0, 1, 0).applyMatrix3(M3);
    const u = { ...this.sunUniforms(L), uMap: { value: await A.tex('planets/' + p.map + '.webp', true) }, uNrm: { value: null }, uAux: { value: null }, uRing: { value: null }, uAtmo: { value: new THREE.Color(...(p.atmo || [1, 1, 1])) }, uAP: { value: p.atmoPower || 0 }, uC: { value: C }, uRN: { value: rn }, uR: { value: R }, uSpin: { value: 0 }, uLit: { value: p.lit ?? .7 }, uBump: { value: { earth: 0, mars: .22, venus: 0 }[p.map] ?? .13 }, uM: { value: M3 } }, defines = {};
    if (p.kind === 'gas') defines.GAS = 1; else u.uNrm.value = await A.tex(`planets/${p.map}_n.jpg`); if (p.kind === 'earth') { defines.EARTH = 1; u.uAux.value = await A.tex('planets/earth_aux.jpg'); } if (p.kind === 'cloudy') { defines.CLOUDY = 1; u.uAux.value = await A.tex('planets/venus_clouds.webp', true); }
    if (p.rings) { defines.RINGS = 1; u.uRing.value = await A.tex('planets/saturn_ring.png', true); }
    mesh.material = new THREE.ShaderMaterial({ vertexShader: planetVS, fragmentShader: planetFS, uniforms: u, defines }); root.add(mesh); this.anim.push(t => { u.uTime.value = t; u.uSpin.value = (.12 + t * p.spin * .06) % 1; });
    if (p.atmoPower) { const a = new THREE.Mesh(new THREE.SphereGeometry(R * 1.10, 128, 80), new THREE.ShaderMaterial({ vertexShader: ringVS, fragmentShader: atmoFS, uniforms: { uC: { value: C }, uSun: u.uSun, uSunC: u.uSunC, uAtmo: u.uAtmo, uR: { value: R }, uAP: u.uAP }, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); root.add(a); }
    if (p.rings) { const r = new THREE.Mesh(new THREE.RingGeometry(R * 1.24, R * 2.30, 256, 1), new THREE.ShaderMaterial({ vertexShader: ringVS, fragmentShader: ringFS, side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { uRing: u.uRing, uC: { value: C }, uSun: u.uSun, uSunC: u.uSunC, uRN: { value: rn }, uR: { value: R } } })); r.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), rn); r.renderOrder = 2; root.add(r); }
  }
  async makeMoon(L) {
    const mars = L.name === 'Mars', d = new THREE.Vector3(...(mars ? [-.86, 1, .24] : [.62, 1, .06])).normalize().multiplyScalar(820), R = mars ? 24 : 36, m = new THREE.Mesh(new THREE.SphereGeometry(R, 64, 48)); m.rotation.set(1.3, .4, .2); m.updateMatrix(); const M3 = new THREE.Matrix3().setFromMatrix4(m.matrix); m.position.copy(d);
    m.material = new THREE.ShaderMaterial({ vertexShader: planetVS, fragmentShader: planetFS, uniforms: { ...this.sunUniforms(L), uMap: { value: await this.A.tex('planets/mercury.webp', true) }, uNrm: { value: await this.A.tex('planets/mercury_n.jpg') }, uAux: { value: null }, uRing: { value: null }, uAtmo: { value: new THREE.Color(0, 0, 0) }, uAP: { value: 0 }, uC: { value: d }, uRN: { value: new THREE.Vector3(0, 0, 1) }, uR: { value: R }, uSpin: { value: .3 }, uLit: { value: .7 }, uBump: { value: .26 }, uM: { value: M3 } } }); this.planetRoot.add(m);
  }
  makePulsar(p) { const d = new THREE.Vector3(...p.dir).normalize().multiplyScalar(2200), m = new THREE.Mesh(new THREE.PlaneGeometry(1500, 1500), add(pulsarFS, { uTime: { value: 0 }, uCol: { value: new THREE.Color(...p.color) } })); m.position.copy(d); this.group.add(m); this.anim.push((t, cam) => { m.material.uniforms.uTime.value = t; m.quaternion.copy(cam.quaternion); }); }
  makeSunDisc(L) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1100, 1100), add(/* glsl */`varying vec2 vUv;uniform vec3 uCol;void main(){vec2 p=(vUv-.5)*2.;float r=length(p);float c=smoothstep(.052,.040,r)*26.+exp(-r*26.)*3.2+exp(-r*7.)*.34;gl_FragColor=vec4(uCol*c*smoothstep(1.,.55,r),1.);}`, { uCol: { value: this.sunCol.clone() } })); m.position.copy(this.sunDir).multiplyScalar(2700); m.renderOrder = -70; this.group.add(m); this.anim.push((t, cam) => m.quaternion.copy(cam.quaternion)); }
  // 0..1 how much of the sun can be seen from the camera (planets and nearby rocks occlude it)
  sunVisible(cam, rocks) {
    if (!this.level) return 0; const o = cam.position, d = this.sunDir; const hit = (c, r) => { const x = c.x - o.x, y = c.y - o.y, z = c.z - o.z, t = x * d.x + y * d.y + z * d.z; if (t < 0) return 0; const b = Math.sqrt(Math.max(0, x * x + y * y + z * z - t * t)); return 1 - smooth(r * .86, r * 1.04, b); }; let v = 1;
    if (this.level.planet.kind !== 'sun' && this.pl) v *= 1 - hit(this.pl.C, this.pl.R); for (const a of rocks) v *= 1 - hit(a.pos, a.radius); return v;
  }
  update(dt, cam, res, pr) {
    this.time += dt; const u = this.dome.material.uniforms, s = this.stars.material.uniforms, w = this.warp; this.dome.position.copy(cam.position); u.uTime.value = this.time; u.uTunnel.value = w.tunnel; if (this.level) u.uGain.value = this.level.sky * (1 - .86 * smooth(.45, 1, w.stretch)); u.uFlash.value = w.flash; s.uStretch.value = w.stretch; s.uRes.value.copy(res); s.uPx.value = Math.max(1, res.y / 1080) * 1.12; s.uFade.value = 1 - smooth(.5, 1, w.tunnel) * .75; this.spikes.position.copy(cam.position); this.spikes.visible = w.stretch < .02 && w.tunnel < .01; for (const m of this.spikes.children) m.quaternion.copy(cam.quaternion);
    this.group.visible = w.tunnel < .98; for (const f of this.anim || []) f(this.time, cam);
    if (this.planetRoot) { const k = w.planet; this.planetRoot.scale.setScalar(1); this.planetRoot.visible = k > .001; if (this.pl) this.pl.root.position.copy(this.pl.C).multiplyScalar(1 / Math.max(k, .02)).addScaledVector(w.fwd, -(w.pass || 0) * this.pl.dist); if (this.pl?.root) this.pl.root.traverse(o => { if (o.material?.uniforms?.uC && o.material.uniforms.uC.value !== this.pl.root.position) o.material.uniforms.uC.value = this.pl.root.position; }); }
  }
}
