/** The cloth, the thread, the needle and the light of the film "One thread" (FILM-REPORT): three.js, every picture a function of the second alone. */
import * as THREE from 'three';

export const U = { uT: { value: 0 }, uCam: { value: new THREE.Vector3() }, uL: { value: new THREE.Vector3(-0.66, 0.52, 0.54).normalize() }, uRip: { value: [new THREE.Vector4(0, 0, 1e6, 0), new THREE.Vector4(0, 0, 1e6, 0), new THREE.Vector4(0, 0, 1e6, 0)] },
  /** The seam that is pulled: its height y, the middle and the width of the opening, how far it opens; then how far the lower cloth is dragged. */
  uGap: { value: new THREE.Vector4(0, 0, 1, 0) }, uGap2: { value: new THREE.Vector4(0, 0, 0, 0) },
  /** The pool of light: where it falls and how wide. */
  uSpot: { value: new THREE.Vector3(0, 0, 20) } };

export const COMMON = /* glsl */`
uniform float uT; uniform vec3 uCam, uL; uniform vec4 uRip[3]; uniform vec4 uGap, uGap2; uniform vec3 uSpot;
float pool(vec2 p){ vec2 q=p-uSpot.xy; return .30+.70*exp(-dot(q,q)/(uSpot.z*uSpot.z)); }
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return noise(p)*.5+noise(p*2.1+7.)*.25+noise(p*4.3+3.)*.125; }
float wave(vec2 p){
  float w=.05*sin(p.x*.34+uT*.55)+.045*sin(p.y*.41-uT*.47+p.x*.2)+.02*sin(p.x*.9-p.y*.7+uT*.8);
  for(int i=0;i<3;i++){ vec4 r=uRip[i]; float d=length(p-r.xy), f=(uT-r.z)*11.; if(uT>r.z) w+=r.w*exp(-pow((d-f)/1.7,2.))*exp(-d*.035); }
  return w; }
vec3 waveN(vec2 p){ float e=.06, a=wave(p); return normalize(vec3((a-wave(p+vec2(e,0)))/e,(a-wave(p+vec2(0,e)))/e,1.)); }
/** The opening of the pulled seam at x: the lower cloth goes down and the upper a little up, most at the edge. */
vec2 gap(vec2 p, float side){ float g=uGap.w*exp(-pow((p.x-uGap.y)/uGap.z,2.)); float d=abs(p.y-uGap.x); float fall=exp(-d*.55); return vec2(0., side<0. ? -g*fall*.8 : (side>0. ? g*fall*.25 : 0.)); }
vec3 lit(vec3 base, vec3 n, float ao){ float k=max(dot(n,uL),0.); vec3 key=vec3(1.0,.91,.77)*1.55, fill=vec3(.45,.58,.80)*.17; return base*(key*k*ao+fill*(.55+.45*n.z)*ao+vec3(.035,.03,.028)); }
`;
const PATCH = /* glsl */`
uniform vec2 uHalf; uniform float uPuff;
float surf(vec2 p){ vec2 e=uHalf-abs(p); float d=max(min(e.x,e.y),0.); return uPuff*(1.-exp(-d*1.5)); }
vec3 surfN(vec2 p){ float e=.03,a=surf(p); return vec3((a-surf(p+vec2(e,0)))/e,(a-surf(p+vec2(0,e)))/e,1.); }
`;

/* ------------------------------------------------------------------ cloth */
export type Weave = 'canvas' | 'navy' | 'khaki' | 'sky' | 'gingham' | 'flannel' | 'maroon' | 'green' | 'lining' | 'charcoal';
const WEAVES: Record<Weave, { kind: number; a: string; b: string }> = {
  canvas: { kind: 0, a: '#a19279', b: '#7d6f5b' }, navy: { kind: 1, a: '#2a3658', b: '#18213d' }, khaki: { kind: 1, a: '#a98b58', b: '#7f663a' }, sky: { kind: 0, a: '#8fb0cc', b: '#d3dfe8' },
  gingham: { kind: 2, a: '#9c2a31', b: '#e9dfcd' }, flannel: { kind: 3, a: '#8b8d92', b: '#6c6f76' }, maroon: { kind: 1, a: '#6d1f31', b: '#4d1322' }, green: { kind: 3, a: '#23523f', b: '#173b2d' }, lining: { kind: 0, a: '#f1e9d8', b: '#dfd2b8' }, charcoal: { kind: 3, a: '#3c4048', b: '#2b2e35' },
};
const lin = (c: string) => new THREE.Color(c);
export function cloth(w: number, h: number, weave: Weave, o: { puff?: number; pinked?: boolean; side?: number; segs?: number; hem?: number; cut?: HTMLCanvasElement } = {}): THREE.Mesh {
  const k = WEAVES[weave], s = o.segs ?? 5, geo = new THREE.PlaneGeometry(w, h, Math.max(2, Math.round(w * s)), Math.max(2, Math.round(h * s)));
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...U, uHalf: { value: new THREE.Vector2(w / 2, h / 2) }, uPuff: { value: o.puff ?? 0.1 }, uA: { value: lin(k.a) }, uB: { value: lin(k.b) }, uKind: { value: k.kind }, uPink: { value: o.pinked ? 1 : 0 }, uSide: { value: o.side ?? 0 }, uHem: { value: o.hem ?? 1 }, uDim: { value: 1 }, uCut: { value: o.cut ? new THREE.CanvasTexture(o.cut) : null }, uIsCut: { value: o.cut ? 1 : 0 } },
    vertexShader: `${COMMON}${PATCH} uniform float uSide; varying vec2 vP; varying vec3 vN, vW; 
      void main(){ vP=position.xy; vec3 q=position; q.z+=surf(q.xy); vec4 w=modelMatrix*vec4(q,1.); w.xy+=gap(w.xy,uSide); if(uSide<0.) w.y-=uGap2.x; w.z+=wave(w.xy); vW=w.xyz;
        mat3 R=mat3(modelMatrix); vec3 n=normalize(R*normalize(surfN(position.xy))); vec3 wn=waveN(w.xy); vN=normalize(n+vec3(wn.xy,0.)*sign(n.z)); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${COMMON}${PATCH} uniform vec3 uA,uB; uniform float uKind,uPink,uHem,uDim,uIsCut; uniform sampler2D uCut; varying vec2 vP; varying vec3 vN, vW;
      void main(){ vec2 e=uHalf-abs(vP); float d=min(e.x,e.y); if(uIsCut>.5){ float a=texture2D(uCut,vP/(uHalf*2.)+.5).r; if(a<.5) discard; d=(a-.5)*.34; }
        if(uPink>.5){ float z=.16; float a=abs(fract(vP.x/z)-.5)*z*1.5, b=abs(fract(vP.y/z)-.5)*z*1.5; if(e.y<a||e.x<b) discard; }
        vec3 n=normalize(vN)*(gl_FrontFacing?1.:-1.); if(n.z<0.) n.z=abs(n.z);
        float s=.07; vec2 g=vP/s; vec2 fw=fwidth(g); float lod=1.-smoothstep(.13,.32,max(fw.x,fw.y));
        vec3 base=uA; vec2 tilt=vec2(0.); float occ=1.;
        vec2 c=floor(g), f=fract(g)-.5; float over=mod(c.x+c.y,2.);
        if(uKind<.5){ vec2 q=over>.5?f:f.yx; float round_=sqrt(max(0.,1.-3.2*q.y*q.y)); tilt=(over>.5?vec2(f.x*1.3,f.y*2.1):vec2(f.x*2.1,f.y*1.3)); occ=.62+.38*round_; vec3 av=mix(uA,uB,.35); base=mix(av,mix(uA,uB,over*.7),lod); }
        else if(uKind<1.5){ float r=fract((g.x+g.y)*.5); float tw=r-.5; tilt=vec2(tw,tw)*1.7; occ=.66+.34*sqrt(max(0.,1.-3.6*tw*tw)); base=mix(mix(uA,uB,.35),mix(uA,uB,smoothstep(.32,.5,abs(tw))),lod); tilt+=vec2(0.,f.y*.5); }
        else if(uKind<2.5){ float q=1.1; float vx=step(.5,fract(vP.x/q+.25)), vy=step(.5,fract(vP.y/q+.25)); float m_=vx*.5+vy*.5; vec3 chk=mix(uB,uA,m_); float stripe=over>.5?vx:vy; base=mix(chk,mix(uB,uA,stripe),lod*.55); tilt=(over>.5?vec2(f.x*1.2,f.y*2.):vec2(f.x*2.,f.y*1.2)); occ=.72+.28*(1.-3.*min(f.x*f.x,f.y*f.y)); }
        else { float h=fbm(vP*vec2(9.,26.))+fbm(vP*vec2(31.,11.)+4.); base=mix(uA,uB,clamp(h*1.1-.25,0.,1.)); tilt=vec2(noise(vP*38.)-.5,noise(vP*38.+9.)-.5)*1.1; }
        float fz=fbm(vP*3.1); base*=.93+.17*fz; float slub=noise(vec2(vP.x*1.3,vP.y*19.)); base*=1.-.07*slub;
        n=normalize(n+vec3(tilt*.42*lod,0.)); occ=mix(.84,occ,lod);
        float hem=smoothstep(0.,.10,d); occ*=mix(1.,.55+.45*hem,uHem); if(uHem>.5&&uIsCut<.5){ float ro=1.-smoothstep(0.,.13,d); vec2 out_=e.x<e.y?vec2(sign(vP.x),0.):vec2(0.,sign(vP.y)); n=normalize(n+vec3(out_*ro*.9,0.)); }
        vec3 V=normalize(uCam-vW); float rim=pow(1.-max(dot(n,V),0.),3.)*.18; vec3 col=(lit(base,n,occ)*uDim+base*rim)*pool(vW.xy); gl_FragColor=vec4(col,1.); }` });
  return new THREE.Mesh(geo, m);
}

/* ------------------------------------------------------------------ thread */
/** One stitch: from a to b on its cloth, in units; width; the second it is sewn and the second it is pulled out. */
export interface Stitch { ax: number; ay: number; bx: number; by: number; w: number; c: string; at: number; out?: number; up?: number; dz?: number; txt?: { text: string; x0: number; x1: number; y0: number; y1: number; at: number; end: number; out?: number; bar?: [number, number, number] } }
const SEG = 7, RAD = 5;
function halfTube(): THREE.InstancedBufferGeometry {
  const g = new THREE.InstancedBufferGeometry(), p: number[] = [], ix: number[] = [];
  for (let i = 0; i <= SEG; i++) for (let j = 0; j <= RAD; j++) p.push(i / SEG, j / RAD, 0);
  for (let i = 0; i < SEG; i++) for (let j = 0; j < RAD; j++) { const a = i * (RAD + 1) + j, b = a + RAD + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g;
}
function quad(): THREE.InstancedBufferGeometry { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; }
const ATTR = /* glsl */`attribute vec4 iAB; attribute vec4 iP; attribute vec4 iQ; attribute vec3 iC;
  float grow(){ float d=max(iP.w,.02); float a=clamp((uT-iP.y)/d,0.,1.); float b=clamp((uT-iP.z)/.16,0.,1.); return a*(1.-b); }`;
const THREAD_FRAG = /* glsl */`
  vec3 fibre(vec3 base, vec3 N, vec3 T, vec3 V, float s, float th, float len, float w, float shine){
    float ph=s*len/(w*1.5)+th*2.6; float fw=fwidth(ph); float lod=1.-smoothstep(.25,1.1,fw); float ply=abs(fract(ph)-.5)*2.;
    vec3 S=normalize(cross(N,T)); N=normalize(N+(S*.3+T*.75)*(ply-.5)*.75*lod);
    float tl=dot(T,uL); float dif=sqrt(max(0.,1.-tl*tl))*max(0.,.25+.75*dot(N,uL)); vec3 H=normalize(uL+V); float th_=dot(T,H); float sp=pow(sqrt(max(0.,1.-th_*th_)),70.)*max(0.,dot(N,uL))*shine;
    float crease=mix(.86,.55+.45*smoothstep(0.,.45,ply),lod);
    return base*(vec3(1.,.91,.77)*1.75*dif+vec3(.45,.58,.80)*.2*(.5+.5*N.z)+vec3(.035,.03,.028))*crease+mix(vec3(1.,.95,.86),base,.35)*sp; }`;
export interface Thread extends THREE.Group { set(a: Stitch[]): void }
/** All the stitches of one piece of cloth: the threads and the soft shadow each lets fall. */
export function thread(list: Stitch[], half: [number, number] = [1e3, 1e3], o: { puff?: number; shine?: number; lift?: number; back?: boolean; cap?: number; live?: boolean } = {}): Thread {
  const grp = new THREE.Group() as Thread, n = o.cap ?? Math.max(1, list.length), uni = { ...U, uHalf: { value: new THREE.Vector2(...half) }, uPuff: { value: o.puff ?? 0.1 }, uShine: { value: o.shine ?? 0.55 }, uLift: { value: o.lift ?? 0 } };
  const ab = new Float32Array(n * 4), ip = new Float32Array(n * 4), iq = new Float32Array(n * 4), ic = new Float32Array(n * 3), col = new Map<string, THREE.Color>(), made = [halfTube(), quad()];
  const fill = (a: Stitch[]) => { a.forEach((s, i) => { let c = col.get(s.c); if (!c) col.set(s.c, c = new THREE.Color(s.c)); const j = 0.9 + 0.2 * (((i * 7919) % 101) / 101); ab.set([s.ax, s.ay, s.bx, s.by], i * 4); ip.set([s.w, s.at, s.out ?? 1e6, 0.09], i * 4); iq.set([s.up ?? 0.55, s.dz ?? 0, ((i * 31) % 17) / 17, 0], i * 4); ic.set([c.r * j, c.g * j, c.b * j], i * 3); }); made.forEach((g) => { g.instanceCount = a.length; for (const k of ['iAB', 'iP', 'iQ', 'iC']) { const at = g.getAttribute(k) as THREE.BufferAttribute | undefined; if (at) at.needsUpdate = true; } }); };
  for (const g of made) { const use = o.live ? THREE.DynamicDrawUsage : THREE.StaticDrawUsage, A = (arr: Float32Array, k: number) => { const at = new THREE.InstancedBufferAttribute(arr, k); at.setUsage(use); return at; }; g.setAttribute('iAB', A(ab, 4)); g.setAttribute('iP', A(ip, 4)); g.setAttribute('iQ', A(iq, 4)); g.setAttribute('iC', A(ic, 3)); }
  fill(list);
  const body = new THREE.Mesh(made[0], new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: uni,
    vertexShader: `${COMMON}${PATCH}${ATTR} uniform float uLift; varying vec3 vN,vT,vW,vC; varying vec4 vS;
      void main(){ float k=grow(); vec2 A=iAB.xy,B=mix(iAB.xy,iAB.zw,k); float len=length(iAB.zw-iAB.xy); vec2 d=len>1e-5?(iAB.zw-iAB.xy)/len:vec2(1,0); vec2 sd=vec2(-d.y,d.x); float s=position.x, th=position.y*3.14159265; float w=iP.x;
        vec2 c=mix(A,B,s); float prof=pow(max(0.,4.*s*(1.-s)),.42); float arch=iQ.x*w*prof; float taper=.55+.45*pow(max(0.,4.*s*(1.-s)),.3); vec2 xy=c+sd*cos(th)*w*.56*taper; float z=surf(c)+iQ.y+uLift+arch+sin(th)*w*.5*taper-w*.16;
        if(k<=0.) { xy=A; z=-9.; } vec4 W=modelMatrix*vec4(xy,z,1.); W.z+=wave(W.xy); vW=W.xyz; mat3 R=mat3(modelMatrix); float ds=(1.-2.*s)*iQ.x*w*2.4/max(len,.05); vT=normalize(R*vec3(d,ds)); vN=normalize(R*(vec3(sd*cos(th),sin(th))+vec3(-d*ds,0.))+vec3(waveN(W.xy).xy,0.)); vC=iC; vS=vec4(s,position.y,len,w); gl_Position=k<=0.?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*W; }`,
    fragmentShader: `${COMMON}${THREAD_FRAG} uniform float uShine; varying vec3 vN,vT,vW,vC; varying vec4 vS;
      void main(){ vec3 N=normalize(vN), T=normalize(vT), V=normalize(uCam-vW); if(dot(N,V)<0.) N=-N; vec3 c=fibre(vC,N,T,V,vS.x,vS.y,vS.z,vS.w,uShine); float e=min(vS.x,1.-vS.x)*vS.z/vS.w; c*=.42+.58*smoothstep(0.,.9,e); float side=sin(vS.y*3.14159); c*=.5+.5*smoothstep(0.,.55,side); gl_FragColor=vec4(c*pool(vW.xy),1.); }` }));
  const shade = new THREE.Mesh(made[1], new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: uni,
    vertexShader: `${COMMON}${PATCH}${ATTR} uniform float uLift; varying vec2 vQ; varying vec2 vL; varying float vW_;
      void main(){ float k=grow(); vec2 A=iAB.xy,B=mix(iAB.xy,iAB.zw,k); float len=length(B-A); vec2 d=len>1e-5?(B-A)/len:vec2(1,0); vec2 sd=vec2(-d.y,d.x); float w=iP.x, r=w*1.15; vec2 off=-uL.xy/uL.z*(w*.5+(iQ.y+uLift)*1.)*mat2(1.,0.,0.,1.); vec2 c=(A+B)*.5+off; vec2 q=position.xy*vec2(len*.5+r,r); vQ=q; vL=vec2(len*.5,r); vW_=w; vec2 xy=c+d*q.x+sd*q.y; vec4 W=modelMatrix*vec4(xy,surf(xy)+.003,1.); W.z+=wave(W.xy); gl_Position=k<=0.?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*W; }`,
    fragmentShader: `varying vec2 vQ; varying vec2 vL; varying float vW_; void main(){ float d=length(vec2(max(abs(vQ.x)-vL.x+vW_*.3,0.),vQ.y)); float a=1.-smoothstep(vW_*.25,vL.y,d); gl_FragColor=vec4(.05,.03,.02,a*.5); }` }));
  shade.renderOrder = 1; body.renderOrder = 2; body.frustumCulled = shade.frustumCulled = false; grp.add(shade, body);
  grp.set = fill; return grp;
}

/** A free length of thread through points in the air: rebuilt for each picture. */
export function cord(color: string, w: number, n = 90): THREE.Mesh & { put(p: THREE.Vector3[]): void } {
  const R = 7, geo = new THREE.BufferGeometry(), N = (n + 1) * (R + 1), pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), tan = new Float32Array(N * 3), st = new Float32Array(N * 2), ix: number[] = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < R; j++) { const a = i * (R + 1) + j, b = a + R + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
  geo.setIndex(ix); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('aT', new THREE.BufferAttribute(tan, 3)); geo.setAttribute('aS', new THREE.BufferAttribute(st, 2));
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...U, uC: { value: new THREE.Color(color) }, uW: { value: w } },
    vertexShader: 'attribute vec3 aT; attribute vec2 aS; varying vec3 vN,vT,vW; varying vec2 vS; void main(){ vec4 W=modelMatrix*vec4(position,1.); vW=W.xyz; vN=normalize(mat3(modelMatrix)*normal); vT=normalize(mat3(modelMatrix)*aT); vS=aS; gl_Position=projectionMatrix*viewMatrix*W; }',
    fragmentShader: `${COMMON}${THREAD_FRAG} uniform vec3 uC; uniform float uW; varying vec3 vN,vT,vW; varying vec2 vS; void main(){ vec3 N=normalize(vN),V=normalize(uCam-vW); gl_FragColor=vec4(fibre(uC,N,normalize(vT),V,vS.x,vS.y*2.,1.,uW,.7),1.); }` })) as unknown as THREE.Mesh & { put(p: THREE.Vector3[]): void };
  m.frustumCulled = false; m.renderOrder = 3;
  m.put = (p) => { if (p.length < 2) { m.visible = false; return; } m.visible = true; const c = new THREE.CatmullRomCurve3(p, false, 'centripetal'), len = c.getLength(), up = new THREE.Vector3(0, 0, 1), P = new THREE.Vector3(), T = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), o = new THREE.Vector3();
    for (let i = 0; i <= n; i++) { const u = i / n; c.getPoint(u, P); c.getTangent(u, T); A.crossVectors(T, up); if (A.lengthSq() < 1e-4) A.set(1, 0, 0); A.normalize(); B.crossVectors(A, T).normalize(); for (let j = 0; j <= R; j++) { const th = j / R * Math.PI * 2, k = i * (R + 1) + j; o.copy(A).multiplyScalar(Math.cos(th)).addScaledVector(B, Math.sin(th)); nor.set([o.x, o.y, o.z], k * 3); pos.set([P.x + o.x * w / 2, P.y + o.y * w / 2, P.z + o.z * w / 2], k * 3); tan.set([T.x, T.y, T.z], k * 3); st.set([u * len, j / R], k * 2); } }
    for (const k of ['position', 'normal', 'aT', 'aS']) (geo.getAttribute(k) as THREE.BufferAttribute).needsUpdate = true; };
  return m;
}

/* ------------------------------------------------------------------ soft shadows of bigger things */
export function blob(): THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 30, 20), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, uniforms: { ...U, uS: { value: new THREE.Vector2(1, 1) }, uR: { value: 0.3 }, uK: { value: 0.5 }, uCorner: { value: 0.05 } },
    vertexShader: `${COMMON} uniform vec2 uS; uniform float uR; varying vec2 vQ; void main(){ vQ=position.xy*(uS+uR*2.); vec4 W=modelMatrix*vec4(vQ,0.,1.); W.z+=wave(W.xy); gl_Position=projectionMatrix*viewMatrix*W; }`,
    fragmentShader: 'uniform vec2 uS; uniform float uR,uK,uCorner; varying vec2 vQ; void main(){ vec2 q=abs(vQ)-(uS*.5-uCorner-uR*.5); float d=length(max(q,0.))+min(max(q.x,q.y),0.)-uCorner; float a=1.-smoothstep(-uR*.5,uR*1.1,d); gl_FragColor=vec4(.05,.03,.025,a*a*uK); }' }));
  m.renderOrder = 0; return m;
}

/* ------------------------------------------------------------------ the needle */
export function needle(len = 3.1): THREE.Group {
  const g = new THREE.Group(), pts: THREE.Vector2[] = [], r = 0.052;
  for (let i = 0; i <= 60; i++) { const u = i / 60, k = u < 0.16 ? Math.pow(u / 0.16, 0.8) : u > 0.97 ? Math.sqrt(Math.max(0, 1 - ((u - 0.97) / 0.03) ** 2)) : 1; pts.push(new THREE.Vector2(Math.max(0.0005, r * k * (u > 0.86 ? 1.12 : 1)), u * len)); }
  const geo = new THREE.LatheGeometry(pts, 20); geo.rotateX(Math.PI / 2);
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...U, uLen: { value: len } },
    vertexShader: 'uniform float uLen; varying vec3 vN,vW,vP; void main(){ vec3 p=position; float u=p.z/uLen; float fl=smoothstep(.84,.90,u); p.y*=1.-.42*fl; p.x*=1.+.5*fl*(1.-smoothstep(.975,1.,u)); vP=position; vec4 W=modelMatrix*vec4(p,1.); vW=W.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*W; }',
    fragmentShader: `${COMMON} uniform float uLen; varying vec3 vN,vW,vP; void main(){ float u=vP.z/uLen; vec2 q=vec2(vP.x/.021,(u-.925)/.030); if(dot(q,q)<1.) discard; float rim=1.-smoothstep(1.,1.9,dot(q,q)); vec3 N=normalize(vN),V=normalize(uCam-vW); if(dot(N,V)<0.) N=-N; vec3 R=reflect(-V,N); float sky=smoothstep(-.25,.95,R.z); float band=smoothstep(.1,.4,R.x+.25)*smoothstep(.95,.3,R.x+.1); float horizon=smoothstep(.0,.12,abs(R.z-.28)); vec3 c=mix(vec3(.05,.045,.045),vec3(.34,.38,.44),sky*sky)*(.35+.65*horizon)+vec3(1.,.93,.82)*band*.10; c+=vec3(.30,.25,.17)*smoothstep(.1,-.6,R.z)*.5; float sp=pow(max(dot(R,uL),0.),42.); c+=vec3(1.,.95,.85)*sp*3.2; c*=1.-rim*.45; c+=.02*noise(vP.xz*vec2(90.,4.)); gl_FragColor=vec4(c,1.); }` }));
  m.renderOrder = 3; g.add(m); return g;
}

/* ------------------------------------------------------------------ the camera's lens: what is near the focus is sharp */
export class Lens {
  rt: THREE.WebGLRenderTarget; scene = new THREE.Scene(); cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); mat: THREE.ShaderMaterial;
  constructor(public r: THREE.WebGLRenderer, w: number, h: number) {
    this.rt = new THREE.WebGLRenderTarget(w, h, { samples: 4, type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(w, h) });
    this.mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tC: { value: this.rt.texture }, tD: { value: this.rt.depthTexture }, uPx: { value: new THREE.Vector2(1 / w, 1 / h) }, uN: { value: 1 }, uF: { value: 100 }, uFocus: { value: 10 }, uAp: { value: 0 }, uMax: { value: h / 60 }, uT: U.uT, uFade: { value: 1 } },
      vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `uniform sampler2D tC,tD; uniform vec2 uPx; uniform float uN,uF,uFocus,uAp,uMax,uT,uFade; varying vec2 vU;
        float dep(vec2 u){ float d=texture2D(tD,u).x; return uN*uF/(uF-d*(uF-uN)); } float coc(float z){ return clamp(abs(z-uFocus)/z*uAp,0.,1.)*uMax; }
        float h(vec2 p){ p=fract(p*vec2(443.897,441.423)); p+=dot(p,p.yx+19.19); return fract((p.x+p.y)*p.x); }
        void main(){ float z=dep(vU), c0=coc(z); vec3 s=texture2D(tC,vU).rgb; float w=1.; float a=.6; 
          if(uAp>0.) for(int i=1;i<34;i++){ float f=float(i); float r=sqrt(f/33.)*uMax; vec2 o=vec2(cos(a+f*2.39996),sin(a+f*2.39996))*r; vec2 u=vU+o*uPx; float zz=dep(u), c=coc(zz); float k=smoothstep(r-1.,r+1.,zz>z+.05?min(c,c0):c); s+=texture2D(tC,u).rgb*k; w+=k; }
          vec3 c=s/w; c*=.86; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); vec2 q=vU-.5; c*=1.-.55*pow(length(q*vec2(1.05,1.05)),2.2); c=pow(clamp(c,0.,1.),vec3(1./2.2)); c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.08); c+=(h(vU*991.+fract(uT*7.13))-.5)*.022; gl_FragColor=vec4(c*uFade,1.); }` });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); q.frustumCulled = false; this.scene.add(q);
  }
  shoot(s: THREE.Scene, c: THREE.PerspectiveCamera, focus: number, ap: number, fade = 1): void {
    const m = this.mat.uniforms; m.uN!.value = c.near; m.uF!.value = c.far; m.uFocus!.value = focus; m.uAp!.value = ap; m.uFade!.value = fade;
    this.r.setRenderTarget(this.rt); this.r.render(s, c); this.r.setRenderTarget(null); this.r.render(this.scene, this.cam);
  }
}

/* ------------------------------------------------------------------ tailor's chalk: drawn in red for how much, in green for when */
export function chalk(w: number, h: number, draw: (c: CanvasRenderingContext2D, when: (a: number, b: number, x0: number, x1: number) => CanvasGradient) => void, o: { t0: number; t1: number; c?: string; px?: number }): THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> {
  const px = o.px ?? 110, cv = Object.assign(document.createElement('canvas'), { width: Math.round(w * px), height: Math.round(h * px) }), c = cv.getContext('2d')!; c.fillStyle = '#000'; c.fillRect(0, 0, cv.width, cv.height); c.setTransform(px, 0, 0, -px, cv.width / 2, cv.height / 2); c.lineCap = c.lineJoin = 'round';
  draw(c, (a, b, x0, x1) => { const g = c.createLinearGradient(x0, 0, x1, 0), k = (t: number) => Math.round(255 * Math.min(1, Math.max(0, (t - o.t0) / (o.t1 - o.t0)))); g.addColorStop(0, `rgb(255,${k(a)},0)`); g.addColorStop(1, `rgb(255,${k(b)},0)`); return g; });
  const tex = new THREE.CanvasTexture(cv); tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h, Math.round(w * 3), Math.round(h * 3)), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms: { ...U, tM: { value: tex }, uC: { value: new THREE.Color(o.c ?? '#f4ecd8') }, uSpan: { value: new THREE.Vector2(o.t0, o.t1) }, uGone: { value: 0 }, uSize: { value: new THREE.Vector2(w, h) } },
    vertexShader: `${COMMON} varying vec2 vU,vP; varying vec3 vW; void main(){ vU=uv; vP=position.xy; vec4 W=modelMatrix*vec4(position,1.); W.z+=wave(W.xy)+.012; vW=W.xyz; gl_Position=projectionMatrix*viewMatrix*W; }`,
    fragmentShader: `${COMMON} uniform sampler2D tM; uniform vec3 uC; uniform vec2 uSpan; uniform float uGone; uniform vec2 uSize; varying vec2 vU,vP; varying vec3 vW; void main(){ vec2 q=vU+(vec2(noise(vP*16.),noise(vP*16.+7.))-.5)*.034/uSize; vec2 m=texture2D(tM,q).rg; if(m.r<.04) discard; float when=mix(uSpan.x,uSpan.y,clamp(m.g/m.r,0.,1.)); float on=smoothstep(0.,.07,uT-when); float g=noise(vP*26.)*.55+noise(vP*61.)*.45; float a=smoothstep(.16,.52,g+m.r*.34)*smoothstep(.1,.6,m.r)*on*(1.-uGone); gl_FragColor=vec4(uC*pool(vW.xy)*1.25,a*.93); }` }));
  m.renderOrder = 1; return m;
}
/* ------------------------------------------------------------------ a sheet of the printed report */
export function sheet(url: string, w: number, h: number): THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> {
  const t = new THREE.TextureLoader().load(url); t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h, 12, 16), new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...U, tP: { value: t }, uBend: { value: 0.06 }, uHalf: { value: new THREE.Vector2(w / 2, h / 2) } },
    vertexShader: `${COMMON} uniform float uBend; uniform vec2 uHalf; varying vec2 vU; varying vec3 vN,vW; void main(){ vU=uv; vec3 p=position; float k=p.x/uHalf.x; p.z+=uBend*(k*k-.3); vec4 W=modelMatrix*vec4(p,1.); W.z+=wave(W.xy)*.6; vW=W.xyz; vN=normalize(mat3(modelMatrix)*vec3(-2.*uBend*k/uHalf.x,0.,1.)+vec3(waveN(W.xy).xy*.6,0.)); gl_Position=projectionMatrix*viewMatrix*W; }`,
    fragmentShader: `${COMMON} uniform sampler2D tP; varying vec2 vU; varying vec3 vN,vW; void main(){ vec3 c=pow(texture2D(tP,vU).rgb,vec3(2.2)); vec3 n=normalize(vN); if(!gl_FrontFacing){ c=vec3(.8); n=-n; } gl_FragColor=vec4(lit(c*.82,n,1.)*pool(vW.xy),1.); }` }));
}
/* ------------------------------------------------------------------ a shirt button: four holes, and a rim that takes the light */
export function button(c: string, r = 0.34): THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), new THREE.ShaderMaterial({ uniforms: { ...U, uC: { value: new THREE.Color(c) }, uR: { value: r } },
    vertexShader: `${COMMON} varying vec2 vP; varying vec3 vW,vN; void main(){ vP=position.xy; vec4 W=modelMatrix*vec4(position,1.); W.z+=wave(W.xy)+.09; vW=W.xyz; vN=normalize(mat3(modelMatrix)*vec3(0,0,1)); gl_Position=projectionMatrix*viewMatrix*W; }`,
    fragmentShader: `${COMMON} uniform vec3 uC; uniform float uR; varying vec2 vP; varying vec3 vW,vN; void main(){ vec2 q=vP/uR; float d=length(q); if(d>1.) discard; vec2 h=abs(q)-.2; if(length(h)<.095) { gl_FragColor=vec4(vec3(.03,.022,.02),1.); return; } float e=smoothstep(.66,.74,d); float slope=(smoothstep(.62,.70,d)-smoothstep(.70,.78,d))*.9-smoothstep(.86,1.,d)*1.6; vec2 dir=q/max(d,.001); vec3 n=normalize(vN+vec3(-dir*slope,0.)); vec3 V=normalize(uCam-vW),H=normalize(uL+V); float sp=pow(max(dot(n,H),0.),60.); gl_FragColor=vec4((lit(uC*(.86+.14*e),n,1.)+vec3(1.,.95,.86)*sp*.5)*pool(vW.xy),1.); }` }));
  m.renderOrder = 2; return m;
}
