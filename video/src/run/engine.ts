import * as THREE from 'three';

/**
 * The light of the eighth film: a studio. Every frame is the average of small renders, each with the lamp moved a little,
 * the sky light from another side, the lens shifted and the clock stepped inside the shutter, so soft shadow, dark corners,
 * depth of field and motion blur all come from one plain average. A map of the rooms' colours lights each room with its
 * own walls. A frame depends on its time alone.
 */
export type V3 = [number, number, number];
export interface Cam { pos: V3; at: V3; fov: number; focus: number; lens: number; roll: number }
export interface Look { sun: number; fill: number; lamp: V3; spot: number; reach: number }
export const SUN = new THREE.Vector3(-0.40, 0.50, 0.77).normalize();

const ROOM = /* glsl */`uniform sampler2D uRooms;uniform vec4 uMap;vec3 room(vec3 p){return texture2D(uRooms,(p.xy-uMap.xy)/uMap.zw).rgb;}`;
const VERT = /* glsl */`
invariant gl_Position;attribute vec3 tint;attribute float mat;varying vec3 vP,vN,vC;varying float vM;varying vec2 vUv;
void main(){vec4 p=vec4(position,1.);vec3 n=normal;
#ifdef USE_INSTANCING
 p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
#endif
 vC=tint;
#ifdef USE_INSTANCING_COLOR
 vC*=instanceColor;
#endif
 vM=mat;vUv=uv;vec4 w=modelMatrix*p;vP=w.xyz;vN=normalize(mat3(modelMatrix)*n);gl_Position=projectionMatrix*(viewMatrix*w);}
`;
const LIGHT = /* glsl */`
precision highp sampler2DShadow;
uniform sampler2DShadow uSunMap,uSkyMap;uniform mat4 uSunMat,uSkyMat;uniform vec3 uSunDir,uSkyDir,uSunCol,uLamp;uniform float uTexel,uFill,uSpot,uReach,uOff;
float lit(sampler2DShadow m,mat4 M,vec3 p,vec3 n,vec3 d){float k=1.-max(dot(n,d),0.);vec4 q=M*vec4(p+n*uOff*(.6+2.2*k),1.);vec3 s=q.xyz*.5+.5;
 if(s.x<0.||s.y<0.||s.x>1.||s.y>1.||s.z>1.)return 1.;s.z-=.0005;float r=texture(m,s+vec3(-.5,-.5,0.)*uTexel);r+=texture(m,s+vec3(.5,-.5,0.)*uTexel);r+=texture(m,s+vec3(-.5,.5,0.)*uTexel);r+=texture(m,s+vec3(.5,.5,0.)*uTexel);return r*.25;}
vec3 light(vec3 p,vec3 n,vec3 gn){vec3 B=room(p);float sv=dot(gn,uSunDir)>0.?lit(uSunMap,uSunMat,p,gn,uSunDir):0.;
 vec3 L=uSunCol*max(dot(n,uSunDir),0.)*sv;float kd=max(dot(n,uSkyDir),0.);float kv=kd>0.?lit(uSkyMap,uSkyMat,p,gn,uSkyDir):0.;
 L+=2.*kd*mix(B*.42,vec3(.90,.93,1.),kv)*uFill;L+=(B*.34+.045)*uFill;
 vec3 q=uLamp-p;float d2=dot(q,q);L+=vec3(1.,.86,.66)*uSpot*(max(dot(n,normalize(q)),0.)*.8+.2)/(1.+d2/(uReach*uReach));return L;}
// What a shiny thing sees: two soft boxes in front, and behind them the room it stands in.
vec3 studio(vec3 R,vec3 p){vec3 B=room(p);vec3 c=mix(B*.55,vec3(.62,.66,.74),smoothstep(-.15,.75,R.z*.75+R.y*.55));
 vec3 a=normalize(vec3(-.46,.62,.64)),u=normalize(cross(vec3(0.,1.,0.),a)),v=cross(a,u);float f=dot(R,a);vec2 s=vec2(dot(R,u),dot(R,v))/max(f,.01);
 float w=step(0.,f)*smoothstep(.34,.30,abs(s.x))*smoothstep(.44,.40,abs(s.y))*(.25+.75*smoothstep(.0,.03,min(abs(s.x),abs(s.y))));
 vec3 b=normalize(vec3(.86,.18,.48));float g=dot(R,b);vec3 u2=normalize(cross(vec3(0.,1.,0.),b));float h=step(0.,g)*smoothstep(.16,.10,abs(dot(R,u2)/max(g,.01)))*smoothstep(.95,.7,abs(R.y-.1));
 return c*uFill+(w*4.2+h*1.1)*(.25+.75*uFill);}
`;
const FRAG = /* glsl */`
precision highp float;varying vec3 vP,vN,vC;varying float vM;varying vec2 vUv;uniform vec3 uTint;uniform float uEmit,uAlpha;
${ROOM}${LIGHT}
void main(){vec3 n=normalize(vN),V=normalize(cameraPosition-vP),alb=vC*uTint,c;int m=int(vM+.5);float nv=max(dot(n,V),0.);
 if(m==2){vec3 R=reflect(-V,n);c=alb*(studio(R,vP)*1.15+light(vP,n,n)*.45);}
 else if(m==3)c=alb;
 else{c=alb*light(vP,n,n);float F=m==1?.045+.75*pow(max(1.-nv,0.),5.):.012+.10*pow(max(1.-nv,0.),5.);c+=studio(reflect(-V,n),vP)*F;}
 c+=alb*uEmit;gl_FragColor=vec4(min(c,vec3(8.)),uAlpha);}
`;
const DECAL = /* glsl */`
precision highp float;varying vec3 vP,vN,vC;varying float vM;varying vec2 vUv;uniform sampler2D uTex;uniform vec3 uTint;uniform float uEmit,uAlpha,uImg,uWipe,uCrop;
${ROOM}${LIGHT}
void main(){vec4 t=texture2D(uTex,vec2(vUv.x,1.-(1.-vUv.y)*uCrop));float a=(uImg>.5?1.:t.a)*uAlpha*step(vUv.x,uWipe);if(a<.004)discard;vec3 n=normalize(vN);vec3 alb=uImg>.5?t.rgb*uTint:uTint;
 if(uImg>1.5){float hi=max(t.r,max(t.g,t.b)),lo=min(t.r,min(t.g,t.b));alb*=mix(1.,pow(dot(t.rgb,vec3(.3,.59,.11)),1.7),smoothstep(.45,.2,(hi-lo)/max(hi,.01)));} // small grey print, darkened after it is scaled down
 gl_FragColor=vec4(alb*(light(vP,n,n)+uEmit),a);}
`;
const shared = {
  uRooms: { value: null as THREE.Texture | null }, uMap: { value: new THREE.Vector4() }, uSunMap: { value: null as THREE.Texture | null }, uSkyMap: { value: null as THREE.Texture | null }, uSunMat: { value: new THREE.Matrix4() }, uSkyMat: { value: new THREE.Matrix4() },
  uSunDir: { value: new THREE.Vector3() }, uSkyDir: { value: new THREE.Vector3() }, uSunCol: { value: new THREE.Color() }, uLamp: { value: new THREE.Vector3() }, uTexel: { value: 0 }, uFill: { value: 1 }, uSpot: { value: 0 }, uReach: { value: 1 }, uOff: { value: 0.01 },
};
export const solid = (o: { emit?: number; tint?: string; alpha?: number } = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, transparent: o.alpha !== undefined, uniforms: { ...shared, uTint: { value: new THREE.Color(o.tint ?? '#fff') }, uEmit: { value: o.emit ?? 0 }, uAlpha: { value: o.alpha ?? 1 } } });
export const decal = (tex: THREE.Texture, o: { col?: string; img?: boolean; print?: boolean; emit?: number } = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: DECAL, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  uniforms: { ...shared, uTex: { value: tex }, uTint: { value: new THREE.Color(o.col ?? '#fff') }, uImg: { value: o.print ? 2 : o.img ? 1 : 0 }, uEmit: { value: o.emit ?? 0 }, uAlpha: { value: 1 }, uWipe: { value: 1.01 }, uCrop: { value: 1 } } });
/** The colours of the rooms by place, blurred a little at each wall. */
export function rooms(c: HTMLCanvasElement, x: number, y: number, w: number, h: number) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearFilter; shared.uRooms.value = t; shared.uMap.value.set(x, y, w, h); }

const DEPTH = new THREE.ShaderMaterial({ side: THREE.DoubleSide, colorWrite: false, vertexShader: `invariant gl_Position;void main(){vec4 p=vec4(position,1.);
#ifdef USE_INSTANCING
p=instanceMatrix*p;
#endif
vec4 w=modelMatrix*p;gl_Position=projectionMatrix*(viewMatrix*w);}`, fragmentShader: 'void main(){gl_FragColor=vec4(1.);}' });
const QUAD = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const BACK = /* glsl */`precision highp float;varying vec2 vUv;uniform vec3 uA,uB;void main(){vec2 q=vUv-vec2(.42,.62);gl_FragColor=vec4(mix(uA,uB,smoothstep(.0,.95,length(q*vec2(1.2,1.)))),1.);}`;
const POST = /* glsl */`precision highp float;varying vec2 vUv;uniform sampler2D uAcc,uB1,uB2;uniform float uN,uSeed;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec2 q=vUv-.5;vec3 c=texture2D(uAcc,vUv).rgb/uN;vec3 b=texture2D(uB1,vUv).rgb*.55+texture2D(uB2,vUv).rgb*.45;c+=max(b-.95,0.)*.16;c*=1.-.30*dot(q,q);
 float l=max(max(c.r,c.g),c.b)+1e-5,k=l<.62?l:.62+.38*(1.-exp(-(l-.62)/.38));c=mix(c*(k/l),vec3(k),smoothstep(1.1,5.,l)*.7); // bright paint keeps its hue
 c=pow(max(c,0.),vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.22);c+=(h(vUv*vec2(1931.,1087.)+uSeed)-.5)*.012;gl_FragColor=vec4(c,1.);}`;
const BLUR = /* glsl */`precision highp float;varying vec2 vUv;uniform sampler2D uSrc;uniform vec2 uStep;uniform float uK;
void main(){vec3 c=vec3(0.);float w=0.;for(int i=-6;i<=6;i++){float k=exp(-float(i*i)/14.);c+=min(texture2D(uSrc,vUv+uStep*float(i)).rgb*uK,vec3(6.))*k;w+=k;}gl_FragColor=vec4(c/w,1.);}`;

export class Engine {
  gl: THREE.WebGLRenderer; w: number; h: number; private hdr: THREE.WebGLRenderTarget; private acc: THREE.WebGLRenderTarget; private maps: THREE.WebGLRenderTarget[]; private blur: THREE.WebGLRenderTarget[] = [];
  private cam = new THREE.PerspectiveCamera(30, 16 / 9, 0.5, 260); private lights = [new THREE.OrthographicCamera(), new THREE.OrthographicCamera()];
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); private one = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private flat = new THREE.Scene(); private M: Record<'back' | 'add' | 'post' | 'blur', THREE.ShaderMaterial>;
  constructor(canvas: HTMLCanvasElement, w: number, h: number, shadow = 2048) {
    this.w = w; this.h = h; this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true }); this.gl.setPixelRatio(1); this.gl.setSize(w, h, false); this.gl.autoClear = false; this.gl.outputColorSpace = THREE.LinearSRGBColorSpace; this.gl.getContext().getExtension('EXT_float_blend');
    const rt = (a: number, b: number, type: THREE.TextureDataType, depth: boolean) => new THREE.WebGLRenderTarget(a, b, { type, depthBuffer: depth, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.hdr = rt(w, h, THREE.HalfFloatType, true); this.acc = rt(w, h, THREE.HalfFloatType, false);
    this.maps = [0, 1].map(() => { const t = rt(shadow, shadow, THREE.UnsignedByteType, true), d = new THREE.DepthTexture(shadow, shadow, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; t.depthTexture = d; return t; });
    shared.uTexel.value = 1.2 / shadow; shared.uSunMap.value = this.maps[0].depthTexture; shared.uSkyMap.value = this.maps[1].depthTexture; for (const k of [6, 6, 20, 20]) this.blur.push(rt(Math.ceil(w / k), Math.ceil(h / k), THREE.HalfFloatType, false));
    const m = (f: string, u: Record<string, THREE.IUniform>, more = {}) => new THREE.ShaderMaterial({ vertexShader: QUAD, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false, ...more });
    this.M = { back: m(BACK, { uA: { value: new THREE.Color('#F6EFE2') }, uB: { value: new THREE.Color('#C9D8F5') } }),
      add: m('varying vec2 vUv;uniform sampler2D uSrc;void main(){gl_FragColor=vec4(min(texture2D(uSrc,vUv).rgb,vec3(8.)),1.);}', { uSrc: { value: this.hdr.texture } }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true }),
      blur: m(BLUR, { uSrc: { value: null }, uStep: { value: new THREE.Vector2() }, uK: { value: 1 } }), post: m(POST, { uAcc: { value: this.acc.texture }, uB1: { value: this.blur[1].texture }, uB2: { value: this.blur[3].texture }, uN: { value: 1 }, uSeed: { value: 0 } }) };
    this.flat.add(this.quad); this.quad.frustumCulled = false;
  }
  private pass(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.quad.material = m; this.gl.setRenderTarget(to); this.gl.render(this.flat, this.one); }
  /** Depth alone, painted words left out: the shadow maps, and the picture before its colour, so a hidden wall is never shaded. */
  private depth(scene: THREE.Scene, cam: THREE.Camera, to: THREE.WebGLRenderTarget) {
    const hid: THREE.Object3D[] = []; scene.traverseVisible((o) => { if (o.userData.flat) hid.push(o); }); hid.forEach((o) => { o.visible = false; });
    scene.overrideMaterial = DEPTH; this.gl.setRenderTarget(to); this.gl.render(scene, cam); scene.overrideMaterial = null; hid.forEach((o) => { o.visible = true; });
  }
  private shadow(k: 0 | 1, d: THREE.Vector3, c: V3, r: number, scene: THREE.Scene) {
    const q = this.lights[k]; q.left = q.bottom = -r; q.right = q.top = r; q.near = 1; q.far = 240; q.position.set(...c).addScaledVector(d, 120); q.up.set(Math.abs(d.y) > 0.97 ? 1 : 0, Math.abs(d.y) > 0.97 ? 0 : 1, 0); q.lookAt(...c); q.updateProjectionMatrix(); q.updateMatrixWorld();
    (k ? shared.uSkyMat : shared.uSunMat).value.multiplyMatrices(q.projectionMatrix, q.matrixWorldInverse); this.gl.setRenderTarget(this.maps[k]); this.gl.clear(); this.depth(scene, q, this.maps[k]);
  }
  /** One frame: `at(t)` puts the world, the camera and the light at that instant; the shutter is half the frame. */
  frame(t: number, passes: number, fps: number, at: (t: number, held: number) => { scene: THREE.Scene; cam: Cam; look: Look }) {
    const gl = this.gl; gl.setRenderTarget(this.acc); gl.setClearColor(0, 1); gl.clear();
    for (let i = 0; i < passes; i++) {
      const r = (k: number) => (0.5 + i * k) % 1, u = (i + 0.5) / passes, s = at(t + (u - 0.5) * 0.5 / fps, t), c = this.cam; c.fov = s.cam.fov; c.aspect = this.w / this.h;
      const eye = new THREE.Vector3(...s.cam.pos), f = new THREE.Vector3(...s.cam.at).sub(eye).normalize(), right = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize(), up = new THREE.Vector3().crossVectors(right, f);
      if (s.cam.roll) { const q = new THREE.Quaternion().setFromAxisAngle(f, s.cam.roll * Math.PI / 180); right.applyQuaternion(q); up.applyQuaternion(q); }
      const fp = eye.clone().addScaledVector(f, s.cam.focus), a = Math.sqrt(r(0.5497004779)) * s.cam.lens, th = r(0.3819660113) * 6.28318; eye.addScaledVector(right, a * Math.cos(th)).addScaledVector(up, a * Math.sin(th));
      c.position.copy(eye); c.up.copy(up); c.lookAt(fp); c.setViewOffset(this.w, this.h, r(0.7548776662) - 0.5, r(0.5698402910) - 0.5, this.w, this.h); c.updateMatrixWorld();
      const span = s.cam.focus * Math.tan(s.cam.fov * Math.PI / 360) * (this.w / this.h), R = span * 1.25 + 3, mid: V3 = [s.cam.at[0], s.cam.at[1], s.cam.at[2] - 1];
      shared.uSunCol.value.setRGB(1, 0.955, 0.88).multiplyScalar(s.look.sun); shared.uFill.value = s.look.fill; shared.uLamp.value.set(...s.look.lamp); shared.uSpot.value = s.look.spot; shared.uReach.value = s.look.reach; shared.uOff.value = R / 900; shared.uSunDir.value.copy(SUN);
      const x = new THREE.Vector3(1, 0, 0).cross(SUN).normalize(), y = SUN.clone().cross(x), js = Math.sqrt(r(0.8191725134)) * 0.035, ja = r(0.6710436067) * 6.28318; this.shadow(0, SUN.clone().addScaledVector(x, js * Math.cos(ja)).addScaledVector(y, js * Math.sin(ja)).normalize(), mid, R, s.scene);
      // the sky light comes over the half of the world the rooms open on to
      const h = 0.06 + 0.94 * u, ph = i * 2.399963 + 0.7, q = Math.sqrt(1 - h * h), ax = new THREE.Vector3(-0.1, 0.52, 0.85).normalize(), bx = new THREE.Vector3(1, 0, 0).cross(ax).normalize(), by = ax.clone().cross(bx); shared.uSkyDir.value.copy(ax).multiplyScalar(h).addScaledVector(bx, Math.cos(ph) * q).addScaledVector(by, Math.sin(ph) * q);
      this.shadow(1, shared.uSkyDir.value, mid, R, s.scene); gl.setRenderTarget(this.hdr); gl.clear(); this.pass(this.M.back, this.hdr); this.depth(s.scene, c, this.hdr); gl.render(s.scene, c); this.pass(this.M.add, this.acc);
    }
    let src: THREE.Texture = this.acc.texture, k = 1 / passes; const U = this.M.blur.uniforms;
    for (let i = 0; i < 4; i += 2) { const [a, b] = [this.blur[i], this.blur[i + 1]]; U.uSrc.value = src; U.uK.value = k; U.uStep.value.set(1 / a.width, 0); this.pass(this.M.blur, a); U.uSrc.value = a.texture; U.uK.value = 1; U.uStep.value.set(0, 1 / a.height); this.pass(this.M.blur, b); src = b.texture; k = 1; }
    const P = this.M.post.uniforms; P.uN.value = passes; P.uSeed.value = (Math.round(t * fps) * 13.7) % 97; this.pass(this.M.post, null); gl.getContext().finish();
  }
}
