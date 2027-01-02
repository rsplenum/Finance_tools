/** The tailor's things that lie on the table: a spool, a tape measure, pins, scissors and the chalk that writes. */
import * as THREE from 'three';
import { COMMON, blob, U } from './gl';

const HEAD = /* glsl */`uniform vec3 uCam, uL; uniform vec3 uSpot; float pool(vec2 p){ vec2 q=p-uSpot.xy; return .30+.70*exp(-dot(q,q)/(uSpot.z*uSpot.z)); }`;
/** A solid thing in one colour; `gloss` how sharply it shines, `metal` 1 for steel, `wind` the pitch of thread wound on it. */
export function solid(geo: THREE.BufferGeometry, c: string, o: { gloss?: number; metal?: number; wind?: number } = {}): THREE.Mesh {
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...U, uC: { value: new THREE.Color(c) }, uO: { value: new THREE.Vector3(o.gloss ?? 0.3, o.metal ?? 0, o.wind ?? 0) } },
    vertexShader: 'varying vec3 vN,vW,vP; void main(){ vP=position; vec4 W=modelMatrix*vec4(position,1.); vW=W.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*W; }',
    fragmentShader: `${HEAD} uniform vec3 uC,uO; varying vec3 vN,vW,vP; void main(){ vec3 N=normalize(vN),V=normalize(uCam-vW); if(dot(N,V)<0.) N=-N; float occ=1.; if(uO.z>0.){ float w=fract(vP.y/uO.z+vP.x*.12)-.5; float l=1.-smoothstep(.25,.8,fwidth(vP.y/uO.z)); N=normalize(N+vec3(0.,0.,0.)+w*.9*l*normalize(cross(N,vec3(.3,.7,.6)))); occ=mix(.85,.5+.5*sqrt(max(0.,1.-3.6*w*w)),l); }
      vec3 R=reflect(-V,N),H=normalize(uL+V); float k=max(dot(N,uL),0.); vec3 c=uC*(vec3(1.,.91,.77)*1.55*k+vec3(.45,.58,.80)*.2+.04)*occ; c=mix(c,uC*(mix(.12,.95,smoothstep(-.2,1.,R.z))*(.45+.55*smoothstep(.0,.25,abs(R.x+R.y*.6-.15)))),uO.y); c+=vec3(1.,.95,.86)*pow(max(dot(N,H),0.),mix(24.,90.,uO.x))*uO.x; c*=.55+.45*smoothstep(0.,.35,vW.z); gl_FragColor=vec4(c*pool(vW.xy),1.); }` }));
  m.renderOrder = 3; return m;
}
const shadow = (w: number, h: number, corner: number, k = 0.5) => { const b = blob(); b.name = 'shadow'; (b.material.uniforms.uS!.value as THREE.Vector2).set(w, h); b.material.uniforms.uCorner!.value = corner; b.material.uniforms.uK!.value = k; b.material.uniforms.uR!.value = 0.35; return b; };

/** A spool of the red thread, on its side. */
export function spool(c = '#b3212b'): THREE.Group {
  const g = new THREE.Group(), body = solid(new THREE.CylinderGeometry(0.78, 0.78, 1.9, 40, 1), c, { gloss: 0.25, wind: 0.075 }), lie = new THREE.Group();
  const end = (y: number) => { const m = solid(new THREE.LatheGeometry([[0, -0.13], [0.95, -0.13], [1.02, -0.07], [1.02, 0.07], [0.95, 0.13], [0, 0.13]].map(([x, z]) => new THREE.Vector2(x, z)), 44), '#b98a55', { gloss: 0.3 }); m.position.y = y; return m; };
  lie.add(body, end(1.05), end(-1.05)); lie.position.z = 1.02; const s = shadow(2.3, 2.6, 0.4, 0.6); s.position.set(0.45, -0.35, 0.04); g.add(s, lie); return g;
}
/** A yellow tape measure laid along a curve. */
export function tape(pts: [number, number][], wide = 1): THREE.Mesh {
  const c = document.createElement('canvas'); c.width = 2000; c.height = 100; const x = c.getContext('2d')!; x.fillStyle = '#e3b838'; x.fillRect(0, 0, 2000, 100); x.fillStyle = '#2a2118'; for (let i = 0; i < 80; i++) { const long = i % 4 === 0; x.fillRect(i * 25, 0, 3, long ? 46 : i % 2 ? 18 : 28); } x.font = '600 44px Anek'; for (let i = 0; i < 20; i++) x.fillText(String(i + 1), i * 100 + 10, 88); x.fillRect(0, 96, 2000, 2);
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; const curve = new THREE.CatmullRomCurve3(pts.map(([a, b]) => new THREE.Vector3(a, b, 0)), false, 'centripetal'), L = curve.getLength(), n = 120, pos: number[] = [], uv: number[] = [], ix: number[] = [], nor: number[] = [];
  for (let i = 0; i <= n; i++) { const u = i / n, p = curve.getPointAt(u), d = curve.getTangentAt(u), s = [-d.y, d.x], z = 0.07 + 0.05 * Math.sin(u * 9); for (const k of [-0.5, 0.5]) { pos.push(p.x + s[0]! * k * wide, p.y + s[1]! * k * wide, z + 0.03 * Math.abs(k)); uv.push(u * L / 20 / wide, k + 0.5); nor.push(0, 0, 1); } if (i < n) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(ix);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, uniforms: { ...U, tP: { value: t } }, /* it rides the table's ripples, or the cloth would rise through it */ vertexShader: `${COMMON} varying vec2 vU; varying vec3 vW; void main(){ vU=uv; vec4 W=modelMatrix*vec4(position,1.); W.z+=wave(W.xy); vW=W.xyz; gl_Position=projectionMatrix*viewMatrix*W; }`,
    fragmentShader: `${HEAD} uniform sampler2D tP; varying vec2 vU; varying vec3 vW; void main(){ vec3 c=pow(texture2D(tP,vU).rgb,vec3(2.2)); float e=min(vU.y,1.-vU.y); c*=.72+.28*smoothstep(0.,.09,e); gl_FragColor=vec4(c*1.02*pool(vW.xy)*vec3(1.,.93,.82),1.); }` })); m.renderOrder = 1; return m;
}
/** A dressmaker's pin with a coloured head, lying on the cloth. */
export function pin(c: string): THREE.Group {
  const g = new THREE.Group(), rod = solid(new THREE.CylinderGeometry(0.024, 0.012, 1.7, 8), '#c9ced6', { metal: 1, gloss: 0.9 }), ball = solid(new THREE.SphereGeometry(0.15, 20, 14), c, { gloss: 0.9 }); rod.position.set(0, -0.85, 0.12); ball.position.z = 0.15; const s = shadow(0.1, 1.9, 0.04, 0.4); s.position.set(0.1, -0.9, 0.03); g.add(s, rod, ball); return g;
}
/** Tailor's scissors, pointing along +x; `open(a)` sets the angle of each half. */
export function scissors(): THREE.Group & { open(a: number): void } {
  const g = new THREE.Group() as THREE.Group & { open(a: number): void }, half = (s: 1 | -1) => { const h = new THREE.Group(), blade = new THREE.Shape(); blade.moveTo(4.6, 0.02 * s); blade.lineTo(0, -0.06 * s); blade.lineTo(-0.9, -0.22 * s); blade.lineTo(-1, 0.18 * s); blade.lineTo(0, 0.4 * s); blade.quadraticCurveTo(2.6, 0.34 * s, 4.6, 0.02 * s);
    const ring = new THREE.Shape(), cx = -2.55, cy = -0.86 * s; ring.absellipse(cx, cy, 1.15, 0.78, 0, Math.PI * 2, false, 0.18 * s); const inner = new THREE.Path(); inner.absellipse(cx, cy, 0.78, 0.44, 0, Math.PI * 2, true, 0.18 * s); ring.holes.push(inner); const arm = new THREE.Shape(); arm.moveTo(-0.7, 0.2 * s); arm.lineTo(-0.7, -0.24 * s); arm.quadraticCurveTo(-1.5, -0.7 * s, -2, -1.0 * s); arm.lineTo(-2, -0.3 * s); arm.quadraticCurveTo(-1.3, -0.1 * s, -0.7, 0.2 * s);
    const ex = (q: THREE.Shape, d: number) => new THREE.ExtrudeGeometry(q, { depth: d, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2, curveSegments: 24 }); const b = solid(ex(blade, 0.05), '#aeb6c0', { metal: 1, gloss: 0.8 }), r = solid(ex(ring, 0.18), '#23201f', { gloss: 0.7 }), a = solid(ex(arm, 0.14), '#23201f', { gloss: 0.7 }); const sh = shadow(7.2, 0.5, 0.2, 0.35); sh.position.set(0.9, -0.16, -0.25); h.add(sh, b, r, a); h.position.z = s > 0 ? 0.42 : 0.3; return h; };
  const a = half(1), b = half(-1), screw = solid(new THREE.CylinderGeometry(0.15, 0.15, 0.1, 20), '#8d8674', { metal: 1, gloss: 0.9 }); screw.rotation.x = Math.PI / 2; screw.position.z = 0.56; g.add(a, b, screw); g.open = (k) => { a.rotation.z = k; b.rotation.z = -k; }; g.open(0.25); return g;
}
/** The flat piece of chalk that writes; its corner is at the origin. */
export function stick(): THREE.Group {
  const g = new THREE.Group(), s = new THREE.Shape(); s.moveTo(0.05, 0.02); s.quadraticCurveTo(0, 0, 0.02, 0.1); s.quadraticCurveTo(0.35, 0.95, 0.5, 1.5); s.quadraticCurveTo(0.6, 1.66, 0.8, 1.55); s.lineTo(1.6, 0.72); s.quadraticCurveTo(1.72, 0.55, 1.5, 0.45); s.quadraticCurveTo(0.9, 0.24, 0.05, 0.02);
  const m = solid(new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 3, curveSegments: 10 }), '#efe8d8', { gloss: 0.06 }); m.position.z = 0.16; const sh = shadow(1, 1, 0.3, 0.45); sh.position.set(0.95, 0.5, 0.03); g.add(sh, m); return g;
}
/** A brass ring for a cord to pull on. */
export const ring = (r = 0.3): THREE.Mesh => solid(new THREE.TorusGeometry(r, 0.07, 12, 32), '#d7a437', { metal: 1, gloss: 0.9 });
