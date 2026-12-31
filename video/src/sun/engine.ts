import * as THREE from 'three';

/**
 * The light of the film. Every frame is the average of many small renders. Each one moves the sun a little inside its
 * disc, takes its sky light from another direction, shifts the lens and steps the clock inside the shutter, so soft
 * shadows, sky light in the corners, depth of field and motion blur all come out of one plain average, as a camera
 * gathers them. Nothing is baked, and a frame depends on its time alone.
 */
export interface Cam { pos: [number, number, number]; at: [number, number, number]; fov: number; focus?: number; lens?: number; roll?: number }
export interface Sun { az: number; el: number }
export interface Region { c: [number, number, number]; r: number }
export interface Point { p: [number, number, number]; c: [number, number, number]; r: number }
export interface Look { exposure: number; night: number; haze: number; shade?: [number, number, number] }

const DEG = Math.PI / 180;
export const lin = (hex: string) => new THREE.Color(hex);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const NOISE = /* glsl */`
float h31(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
vec4 h4(vec4 n){return fract(sin(n)*43758.547);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float n=dot(i,vec3(1.,57.,113.));vec4 a=h4(n+vec4(0.,1.,57.,58.)),b=h4(n+vec4(113.,114.,170.,171.));vec4 c=mix(a,b,f.z);vec2 d=mix(c.xz,c.yw,f.x);return mix(d.x,d.y,f.y);}
float fbm(vec3 p){return vn(p)*.60+vn(p*2.63+7.1)*.40;}
`;
const SKY = /* glsl */`
uniform vec3 uSunDir,uSunCol,uZenith,uHorizon,uGlow;uniform float uNight;
vec3 sky(vec3 d){float y=clamp(d.y,0.,1.);vec3 c=mix(uHorizon,uZenith,1.-pow(1.-y,2.6));
 float s=max(dot(d,uSunDir),0.);float low=1.-clamp(uSunDir.y*2.2,0.,1.);
 c+=uGlow*(pow(s,5.)*.35*low+pow(s,48.)*.5)*(1.-uNight*.75);return c;}
`;
const VERT = /* glsl */`
attribute vec3 tint;attribute float mat;varying vec3 vP,vN,vC,vL;varying float vM;varying vec2 vUv;
void main(){vec4 p=vec4(position,1.);vec3 n=normal;vL=position;
#ifdef USE_INSTANCING
 p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
#endif
 vC=tint;
#ifdef USE_INSTANCING_COLOR
 vC*=instanceColor;
#endif
 vM=mat;vUv=uv;vec4 w=modelMatrix*p;vP=w.xyz;vN=normalize(mat3(modelMatrix)*n);gl_Position=projectionMatrix*viewMatrix*w;}
`;
const LIGHT = /* glsl */`
precision highp sampler2DShadow;
uniform sampler2DShadow uSunMap,uSkyMap;uniform mat4 uSunMat,uSkyMat;uniform vec3 uSkyDir,uBounce,uFog,uShade;uniform float uTexel,uHaze,uTime;
uniform vec3 uPt[4];uniform vec3 uPc[4];uniform float uPr[4];
float lit(sampler2DShadow m,mat4 M,vec3 p,vec3 n,vec3 d,float off){float k=1.-max(dot(n,d),0.);vec4 q=M*vec4(p+n*off*(.6+2.2*k),1.);vec3 s=q.xyz*.5+.5;
 if(s.x<0.||s.y<0.||s.x>1.||s.y>1.||s.z>1.)return 1.;s.z-=.0006;float r=0.;
 r+=texture(m,s+vec3(-.5,-.5,0.)*uTexel);r+=texture(m,s+vec3(.5,-.5,0.)*uTexel);r+=texture(m,s+vec3(-.5,.5,0.)*uTexel);r+=texture(m,s+vec3(.5,.5,0.)*uTexel);return r*.25;}
vec3 shade(vec3 alb,vec3 p,vec3 n,vec3 gn,float off){
 float sv=dot(gn,uSunDir)>0.?lit(uSunMap,uSunMat,p,gn,uSunDir,off):0.;
 float kd=max(dot(n,uSkyDir),0.);float kv=kd>0.?lit(uSkyMap,uSkyMat,p,gn,uSkyDir,off):0.;
 vec3 L=uSunCol*max(dot(n,uSunDir),0.)*sv;
 L+=2.*kd*mix(uBounce*.62,sky(uSkyDir)*1.05,kv)*uShade;
 L+=uBounce*(.5-.5*n.y)*.85*uShade;
 for(int i=0;i<4;i++){vec3 q=uPt[i]-p;float d2=dot(q,q);L+=uPc[i]*max(dot(n,normalize(q))*.75+.25,0.)/(1.+d2/(uPr[i]*uPr[i]));}
 return alb*L;}
vec3 fogged(vec3 c,vec3 p){vec3 v=p-cameraPosition;float d=length(v);float f=1.-exp(-d*uHaze);vec3 dir=v/d;vec3 a=sky(normalize(vec3(dir.x,max(dir.y,.02),dir.z)));return mix(c,a,f*.92);}
`;
const FRAG = /* glsl */`
precision highp float;varying vec3 vP,vN,vC,vL;varying float vM;varying vec2 vUv;
uniform float uOff,uEmit,uAlpha,uFace;uniform vec3 uTint;
${NOISE}${SKY}${LIGHT}
void main(){vec3 gn=normalize(vN),n=gn,alb=vC*uTint,V=normalize(cameraPosition-vP),c;
 int m=int(vM+.5);
 if(m==0){ // lime plaster over stone: broad mottling, faint rain marks, a fine tooth
  float a=fbm(vP*.42),b=fbm(vP*2.7+9.),g=h31(floor(vP*46.));float rain=abs(gn.y)<.5?smoothstep(.52,.86,fbm(vec3(vP.x*1.5,vP.y*.09,vP.z*1.5)+4.)):0.;
  alb*=.86+.22*a+.12*(b-.5)+.035*(g-.5);alb*=1.-.13*rain;
  float e=.02;vec3 q=vP*3.1;n=normalize(gn+.11*(vec3(vn(q+vec3(e,0,0)*9.),vn(q+vec3(0,e,0)*9.+5.),vn(q+vec3(0,0,e)*9.+11.))-.5));
  c=shade(alb,vP,n,gn,uOff);}
 else if(m==1){ // marble
  float v=fbm(vP*.7+fbm(vP*1.6)*1.7);float vein=smoothstep(.035,.0,abs(v-.5));alb*=.95+.08*fbm(vP*1.3);alb=mix(alb,alb*vec3(.80,.81,.86),vein*.35);
  c=shade(alb,vP,n,gn,uOff);vec3 R=reflect(-V,n);float F=.03+.35*pow(1.-max(dot(n,V),0.),5.);c+=sky(vec3(R.x,abs(R.y),R.z))*F*.35;}
 else if(m==2){ // brass
  n=normalize(gn+.05*(vec3(vn(vP*7.),vn(vP*7.+5.),vn(vP*7.+9.))-.5));vec3 R=reflect(-V,n);vec3 e=mix(uBounce*.55,sky(vec3(R.x,max(R.y,0.),R.z)),smoothstep(-.12,.14,R.y));
  float sv=lit(uSunMap,uSunMat,vP,gn,uSunDir,uOff);e+=uSunCol*(pow(max(dot(R,uSunDir),0.),60.)*5.+pow(max(dot(R,uSunDir),0.),6.)*.30)*sv;
  c=alb*(e*1.15)+shade(alb,vP,n,gn,uOff)*.55;}
 else if(m==3){ // water: ripples run along the channel
  vec2 u=vP.xz;float t=uTime*1.7;vec3 w=vec3(vn(vec3(u*1.9+vec2(t*.6,-t),t*.4))-.5,0.,vn(vec3(u*1.7+vec2(-t*.4,-t*1.2),t*.5+8.))-.5);
  n=normalize(vec3(0.,1.,0.)*max(gn.y,.0)+gn*(1.-max(gn.y,0.))+w*.20);vec3 R=reflect(-V,n);float F=.05+.95*pow(1.-max(dot(n,V),0.),4.);
  float sv=lit(uSunMap,uSunMat,vP,gn,uSunDir,uOff);
  c=shade(alb,vP,n,gn,uOff)*.75+sky(vec3(R.x,abs(R.y),R.z))*F*.9+uSunCol*pow(max(dot(R,uSunDir),0.),90.)*.28*sv;}
 else {c=alb*1.;}
 float em=uEmit*(uFace>.5?mix(.16,1.,smoothstep(.6,.95,gn.z)):1.);if(em>0.)c=mix(c,vC*uTint*em,min(em,1.));
 if(em>1.)c+=vC*uTint*(em-1.);
 gl_FragColor=vec4(min(fogged(c,vP),vec3(4.)),uAlpha);}
`;
const DECAL = /* glsl */`
precision highp float;varying vec3 vP,vN,vC,vL;varying float vM;varying vec2 vUv;
uniform sampler2D uMap;uniform vec3 uTint;uniform float uOff,uEmit,uAlpha,uImg,uMetal,uWipe;
${NOISE}${SKY}${LIGHT}
void main(){vec4 t=texture2D(uMap,vUv);float a=(uImg>.5?1.:t.a)*uAlpha*smoothstep(uWipe,uWipe-.02,vUv.x);if(a<.004)discard;
 vec3 gn=normalize(vN),V=normalize(cameraPosition-vP);vec3 alb=uImg>.5?t.rgb*uTint:uTint*(.92+.12*fbm(vP*3.));vec3 c=shade(alb,vP,gn,gn,uOff);
 if(uMetal>.5){vec3 R=reflect(-V,normalize(gn+.06*(vec3(vn(vP*6.),0.,vn(vP*6.+4.))-.5)));c+=alb*sky(vec3(R.x,abs(R.y),R.z))*.4;}
 c+=uTint*(uImg>.5?t.rgb:vec3(1.))*uEmit;gl_FragColor=vec4(fogged(c,vP),a);}
`;

const shared = {
  uSunMap: { value: null as THREE.Texture | null }, uSkyMap: { value: null as THREE.Texture | null }, uSunMat: { value: new THREE.Matrix4() }, uSkyMat: { value: new THREE.Matrix4() },
  uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color() }, uZenith: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() },
  uNight: { value: 0 }, uShade: { value: new THREE.Color(1, 1, 1) }, uSkyDir: { value: new THREE.Vector3(0, 1, 0) }, uBounce: { value: new THREE.Color() }, uFog: { value: new THREE.Color() }, uTexel: { value: 1 / 2048 }, uHaze: { value: 0.002 }, uTime: { value: 0 }, uOff: { value: 0.03 },
  uPt: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) }, uPc: { value: [0, 1, 2, 3].map(() => new THREE.Color(0)) }, uPr: { value: [1, 1, 1, 1] },
};
/** A lit surface: its colour and kind sit on the geometry, so one material serves the whole city. */
export const solid = (o: { emit?: number; face?: boolean; tint?: THREE.Color; alpha?: number } = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, transparent: o.alpha !== undefined, uniforms: { ...shared, uEmit: { value: o.emit ?? 0 }, uFace: { value: o.face ? 1 : 0 }, uTint: { value: o.tint ?? new THREE.Color(1, 1, 1) }, uAlpha: { value: o.alpha ?? 1 } } });
/** Paint, inlay or a printed page laid on a surface. */
export const decal = (map: THREE.Texture, o: { tint?: THREE.Color; img?: boolean; metal?: boolean; emit?: number } = {}) => new THREE.ShaderMaterial({
  vertexShader: VERT, fragmentShader: DECAL, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  uniforms: { ...shared, uMap: { value: map }, uTint: { value: o.tint ?? new THREE.Color(1, 1, 1) }, uImg: { value: o.img ? 1 : 0 }, uMetal: { value: o.metal ? 1 : 0 }, uEmit: { value: o.emit ?? 0 }, uAlpha: { value: 1 }, uWipe: { value: 1.03 } } });

const DEPTH = new THREE.ShaderMaterial({ side: THREE.DoubleSide, colorWrite: false, vertexShader: `void main(){vec4 p=vec4(position,1.);
#ifdef USE_INSTANCING
p=instanceMatrix*p;
#endif
vec4 w=modelMatrix*p;gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: 'void main(){gl_FragColor=vec4(1.);}' });
const QUAD = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const SKYF = /* glsl */`precision highp float;varying vec2 vUv;uniform mat4 uInv;uniform vec3 uEye;uniform float uTime;${NOISE}${SKY}
void main(){vec4 q=uInv*vec4(vUv*2.-1.,1.,1.);vec3 d=normalize(q.xyz/q.w-uEye);vec3 c=sky(normalize(vec3(d.x,max(d.y,.0),d.z)));
 float cl=smoothstep(.50,.80,fbm(vec3(d.xz/max(d.y+.10,.05)*vec2(.55,1.3)+uTime*.006,2.)))*smoothstep(.02,.20,d.y)*smoothstep(.9,.35,d.y);
 c=mix(c,uHorizon*1.05+uGlow*.35*pow(max(dot(d,uSunDir),0.),3.),cl*.42*(1.-uNight*.8));
 float s=dot(d,uSunDir);c+=uSunCol*smoothstep(.99965,.9998,s)*7.*(1.-uNight)*step(0.,d.y);
 vec3 g=d*170.;vec3 i=floor(g);float r=h31(i);float st=smoothstep(.42,.0,length(fract(g)-.5))*step(.9905,r)*(.35+1.7*h31(i+3.));
 c+=vec3(.85,.92,1.2)*st*uNight*smoothstep(.02,.25,d.y)*1.6;gl_FragColor=vec4(c,1.);}`;
const POST = /* glsl */`precision highp float;varying vec2 vUv;uniform sampler2D uAcc,uB1,uB2,uB3;uniform float uN,uExp,uSeed,uAsp,uFade;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 film(vec3 x){ // a soft shoulder that holds the hue of a bright wall
 float l=max(max(x.r,x.g),x.b)+1e-5;float t=l*(1.+l/9.)/(1.+l);vec3 c=x*(t/l);return mix(c,vec3(t),pow(t,5.)*.55);}
void main(){vec2 q=vUv-.5;vec3 c=texture2D(uAcc,vUv).rgb/uN;vec3 b=texture2D(uB1,vUv).rgb*.40+texture2D(uB2,vUv).rgb*.35+texture2D(uB3,vUv).rgb*.25;
 c=mix(c,b,.075)+max(b-1.1,0.)*.10;c*=uExp*(1.-.34*dot(q*vec2(1.,.9),q*vec2(1.,.9))*2.);c=film(c*1.28);
 c=min(pow(max(c,0.),vec3(1./2.2)),vec3(1.));c=mix(c,c*c*(3.-2.*c),.50);float y=dot(c,vec3(.25,.65,.1));c=mix(vec3(y),c,1.10);c=mix(c,c+vec3(.012,.006,.03)*(1.-y),1.);
 c+=(h(vUv*vec2(1931.,1087.)+uSeed)-.5)*.022*(1.-.5*y);gl_FragColor=vec4(c*uFade,1.);}`;
const BLUR = /* glsl */`precision highp float;varying vec2 vUv;uniform sampler2D uSrc;uniform vec2 uStep;uniform float uK;
void main(){vec3 c=vec3(0.);float w=0.;for(int i=-6;i<=6;i++){float k=exp(-float(i*i)/14.);c+=min(texture2D(uSrc,vUv+uStep*float(i)).rgb*uK,vec3(14.))*k;w+=k;}gl_FragColor=vec4(c/w,1.);}`;

export class Engine {
  gl: THREE.WebGLRenderer; w: number; h: number;
  private hdr: THREE.WebGLRenderTarget; private acc: THREE.WebGLRenderTarget; private maps: THREE.WebGLRenderTarget[]; private blur: THREE.WebGLRenderTarget[] = [];
  private cam = new THREE.PerspectiveCamera(35, 16 / 9, 0.1, 900); private sunCam = new THREE.OrthographicCamera(); private skyCam = new THREE.OrthographicCamera();
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); private one = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private flat = new THREE.Scene();
  private skyM: THREE.ShaderMaterial; private addM: THREE.ShaderMaterial; private postM: THREE.ShaderMaterial; private blurM: THREE.ShaderMaterial;
  constructor(canvas: HTMLCanvasElement, w: number, h: number, shadow = 2048) {
    this.w = w; this.h = h;
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true }); this.gl.setPixelRatio(1); this.gl.setSize(w, h, false); this.gl.autoClear = false; this.gl.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.gl.getContext().getExtension('EXT_float_blend');
    const rt = (a: number, b: number, type: THREE.TextureDataType, depth: boolean) => new THREE.WebGLRenderTarget(a, b, { type, depthBuffer: depth, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.hdr = rt(w, h, THREE.HalfFloatType, true); this.acc = rt(w, h, THREE.HalfFloatType, false);
    this.maps = [0, 1].map(() => { const t = rt(shadow, shadow, THREE.UnsignedByteType, true); const d = new THREE.DepthTexture(shadow, shadow, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; t.depthTexture = d; return t; });
    shared.uTexel.value = 1.2 / shadow; shared.uSunMap.value = this.maps[0].depthTexture; shared.uSkyMap.value = this.maps[1].depthTexture;
    for (const k of [4, 4, 8, 8, 24, 24]) this.blur.push(rt(Math.ceil(w / k), Math.ceil(h / k), THREE.HalfFloatType, false));
    const m = (f: string, u: Record<string, THREE.IUniform>, more = {}) => new THREE.ShaderMaterial({ vertexShader: QUAD, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false, ...more });
    this.skyM = m(SKYF, { ...shared, uInv: { value: new THREE.Matrix4() }, uEye: { value: new THREE.Vector3() } });
    this.addM = m('varying vec2 vUv;uniform sampler2D uSrc;void main(){gl_FragColor=vec4(min(texture2D(uSrc,vUv).rgb,vec3(24.)),1.);}', { uSrc: { value: this.hdr.texture } }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, transparent: true });
    this.blurM = m(BLUR, { uSrc: { value: null }, uStep: { value: new THREE.Vector2() }, uK: { value: 1 } });
    this.postM = m(POST, { uAcc: { value: this.acc.texture }, uB1: { value: this.blur[1].texture }, uB2: { value: this.blur[3].texture }, uB3: { value: this.blur[5].texture }, uN: { value: 1 }, uExp: { value: 1 }, uSeed: { value: 0 }, uAsp: { value: w / h }, uFade: { value: 1 } });
    this.flat.add(this.quad); this.quad.frustumCulled = false;
  }
  private pass(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.quad.material = m; this.gl.setRenderTarget(to); this.gl.render(this.flat, this.one); }
  static dir(s: Sun) { return new THREE.Vector3(Math.sin(s.az * DEG) * Math.cos(s.el * DEG), Math.sin(s.el * DEG), Math.cos(s.az * DEG) * Math.cos(s.el * DEG)); }
  /** Depth alone, flat signs left out: the shadow maps, and the picture before its colour, so a hidden wall is never shaded. */
  private depth(scene: THREE.Scene, cam: THREE.Camera, to: THREE.WebGLRenderTarget) {
    const hid: THREE.Object3D[] = []; scene.traverseVisible((o) => { if (o.userData.noShadow) hid.push(o); }); hid.forEach((o) => { o.visible = false; });
    scene.overrideMaterial = DEPTH; this.gl.setRenderTarget(to); this.gl.render(scene, cam); scene.overrideMaterial = null; hid.forEach((o) => { o.visible = true; });
  }
  private light(cam: THREE.OrthographicCamera, d: THREE.Vector3, g: Region, map: THREE.WebGLRenderTarget, M: THREE.Matrix4, scene: THREE.Scene) {
    cam.left = cam.bottom = -g.r; cam.right = cam.top = g.r; cam.near = 1; cam.far = 460; cam.up.set(Math.abs(d.y) > 0.97 ? 1 : 0, Math.abs(d.y) > 0.97 ? 0 : 1, 0);
    cam.position.set(...g.c).addScaledVector(d, 230); cam.lookAt(...g.c); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    
    this.gl.setRenderTarget(map); this.gl.clear(); this.depth(scene, cam, map);
  }
  /** One frame: `at(t)` puts the world, the camera and the sun at that instant; the shutter is half the frame. */
  frame(t: number, passes: number, fps: number, at: (t: number, held: number) => { scene: THREE.Scene; cam: Cam; sun: Sun; region: Region; look: Look; points?: Point[]; fade?: number }) {
    const gl = this.gl; gl.setRenderTarget(this.acc); gl.setClearColor(0, 1); gl.clear(); let look: Look = { exposure: 1, night: 0, haze: 0.002 }, fade = 1;
    for (let i = 0; i < passes; i++) {
      const u = (i + 0.5) / passes, r1 = (0.5 + i * 0.7548776662) % 1, r2 = (0.5 + i * 0.5698402910) % 1, r3 = (0.5 + i * 0.8191725134) % 1, r4 = (0.5 + i * 0.6710436067) % 1, r5 = (0.5 + i * 0.5497004779) % 1, r6 = (0.5 + i * 0.3819660113) % 1;
      const s = at(t + (u - 0.5) * 0.5 / fps, t); look = s.look; fade = s.fade ?? 1;
      const c = this.cam; c.fov = s.cam.fov; c.aspect = this.w / this.h; const eye = new THREE.Vector3(...s.cam.pos), tgt = new THREE.Vector3(...s.cam.at); const f = tgt.clone().sub(eye).normalize(), right = new THREE.Vector3().crossVectors(f, Math.abs(f.y) > 0.995 ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 1, 0)).normalize(), up = new THREE.Vector3().crossVectors(right, f);
      if (s.cam.roll) { const q = new THREE.Quaternion().setFromAxisAngle(f, s.cam.roll * DEG); right.applyQuaternion(q); up.applyQuaternion(q); }
      const focus = s.cam.focus ?? eye.distanceTo(tgt), fp = eye.clone().addScaledVector(f, focus), a = Math.sqrt(r5) * (s.cam.lens ?? 0), th = r6 * 6.28318;
      eye.addScaledVector(right, a * Math.cos(th)).addScaledVector(up, a * Math.sin(th)); c.position.copy(eye); c.up.copy(up); c.lookAt(fp);
      c.setViewOffset(this.w, this.h, r1 - 0.5, r2 - 0.5, this.w, this.h); c.updateMatrixWorld();
      // the hour's colours follow the sun's height alone, so the whole film is one day
      const el = s.sun.el, day = ss(-5, 12, el), hi = ss(6, 46, el), night = ss(2, -7, el); const sd = shared;
      const S = Engine.dir(s.sun); sd.uSunDir.value.copy(S);
      const warm = new THREE.Color(1, 0.36, 0.12), gold = new THREE.Color(1, 0.66, 0.36), white = new THREE.Color(1, 0.91, 0.78);
      sd.uSunCol.value.copy(warm).lerp(gold, ss(1, 14, el)).lerp(white, hi).multiplyScalar(mix(2.2, 3.5, ss(0, 30, el)) * ss(-1.5, 2.5, el));
      sd.uZenith.value.setRGB(0.012, 0.022, 0.085).lerp(new THREE.Color(0.085, 0.13, 0.42), day).lerp(new THREE.Color(0.055, 0.19, 0.66), hi);
      sd.uHorizon.value.setRGB(0.035, 0.05, 0.16).lerp(new THREE.Color(0.95, 0.42, 0.30), day * (1 - night)).lerp(new THREE.Color(0.52, 0.66, 0.92), ss(8, 40, el));
      sd.uGlow.value.setRGB(1.5, 0.55, 0.20).lerp(new THREE.Color(0.7, 0.62, 0.5), hi).multiplyScalar(ss(-9, 1, el)); sd.uNight.value = night;
      sd.uBounce.value.setRGB(0.05, 0.05, 0.13).lerp(new THREE.Color(0.42, 0.20, 0.20), day).lerp(new THREE.Color(0.80, 0.50, 0.42), hi).multiplyScalar(0.95);
      sd.uHaze.value = s.look.haze; sd.uShade.value.setRGB(...(s.look.shade ?? [1, 1, 1])); sd.uTime.value = t; sd.uOff.value = s.region.r / 900;
      (s.points ?? []).slice(0, 4).forEach((p, k) => { sd.uPt.value[k].set(...p.p); sd.uPc.value[k].setRGB(...p.c); sd.uPr.value[k] = p.r; }); for (let k = (s.points ?? []).length; k < 4; k++) sd.uPc.value[k].setRGB(0, 0, 0);
      const soft = 0.0085, js = Math.sqrt(r3) * soft, ja = r4 * 6.28318, sx = new THREE.Vector3(1, 0, 0).cross(S).normalize(), sy = S.clone().cross(sx); const SJ = S.clone().addScaledVector(sx, js * Math.cos(ja)).addScaledVector(sy, js * Math.sin(ja)).normalize();
      this.light(this.sunCam, SJ, s.region, this.maps[0], sd.uSunMat.value, s.scene);
      const y = 0.10 + 0.90 * ((i + 0.5) / passes), ph = i * 2.399963 + 0.7, rr = Math.sqrt(1 - y * y); sd.uSkyDir.value.set(Math.cos(ph) * rr, y, Math.sin(ph) * rr);
      this.light(this.skyCam, sd.uSkyDir.value, { c: s.region.c, r: s.region.r * 1.05 }, this.maps[1], sd.uSkyMat.value, s.scene);
      gl.setRenderTarget(this.hdr); gl.clear(); this.skyM.uniforms.uInv.value.multiplyMatrices(c.matrixWorld, c.projectionMatrixInverse); this.skyM.uniforms.uEye.value.copy(c.position);
      this.pass(this.skyM, this.hdr); this.depth(s.scene, c, this.hdr); gl.render(s.scene, c); this.pass(this.addM, this.acc);
    }
    let src: THREE.Texture = this.acc.texture, k = 1 / passes;
    for (let i = 0; i < 6; i += 2) { const [a, b] = [this.blur[i], this.blur[i + 1]]; const U = this.blurM.uniforms; U.uSrc.value = src; U.uK.value = k; U.uStep.value.set(1 / a.width, 0); this.pass(this.blurM, a); U.uSrc.value = a.texture; U.uK.value = 1; U.uStep.value.set(0, 1 / a.height); this.pass(this.blurM, b); src = b.texture; k = 1; }
    const P = this.postM.uniforms; P.uN.value = passes; P.uExp.value = look.exposure; P.uSeed.value = (Math.round(t * fps) * 13.7) % 97; P.uFade.value = fade; this.pass(this.postM, null); gl.getContext().finish();
  }
}
