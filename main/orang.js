// Orang berkulit-tulang. Badan dasar: MakeHuman (CC0). Baju, tekstur, dan gerak dibuat khusus untuk game ini.
import * as T from 'three';
const Q = () => new T.Quaternion(), DN = new T.Vector3(0, -1, 0), { sin, cos, max, min, abs } = Math;
const PAR = { hip: null, spine: 'hip', head: 'spine', uaR: 'spine', faR: 'uaR', haR: 'faR', uaL: 'spine', faL: 'uaL', haL: 'faL', thR: 'hip', shR: 'thR', foR: 'shR', thL: 'hip', shL: 'thL', foL: 'shL' }, ORD = Object.keys(PAR);
export function patchMat(m) { // peta gabungan: RG = normal, B = kekasaran
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', 'vec3 nr=texture2D(normalMap,vNormalMapUv).xyz;float roughnessFactor=roughness*nr.b;').replace('#include <normal_fragment_maps>', 'vec2 nq=nr.xy*2.-1.;vec3 mapN=vec3(nq*normalScale,sqrt(max(.02,1.-dot(nq,nq))));normal=normalize(tbn*mapN);'); }; m.customProgramCacheKey = () => 'nr'; return m; }
export const biner = u => fetch(u).then(r => { if (!r.ok) throw Error(u); return r.json(); }).then(j => { const s = atob(j.b64), a = new Uint8Array(s.length); for (let i = 0; i < a.length; i++) a[i] = s.charCodeAt(i); return a.buffer; });
export async function muat(name, onb) {
  const tl = new T.TextureLoader(), t = u => new Promise((r, j) => tl.load(new URL(u, import.meta.url).href, x => { onb?.(); r(x); }, undefined, j));
  const [ab, c, n] = await Promise.all([biner(new URL(`a/${name}.json`, import.meta.url)), t(`a/${name}_c.jpg`), t(`a/${name}_n.jpg`)]);
  c.colorSpace = T.SRGBColorSpace; c.anisotropy = n.anisotropy = 4;
  const hl = new DataView(ab).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 4, hl))), A = (K, k) => new K(ab, 4 + hl + h.a[k][0], h.a[k][1]);
  const geo = (p, nn, w, j, i) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(A(Float32Array, p), 3)); const nr = A(Int8Array, nn); for (let q = 0; q < nr.length; q += 3) if (!nr[q] && !nr[q + 1] && !nr[q + 2]) nr[q + 1] = 127; g.setAttribute('normal', new T.BufferAttribute(nr, 3, true)); g.setAttribute('skinIndex', new T.BufferAttribute(A(Uint8Array, j), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(A(Uint8Array, w), 4, true)); g.setIndex(new T.BufferAttribute(A(Uint16Array, i), 1)); g.boundingSphere = new T.Sphere(new T.Vector3(0, .9, 0), 1.4); return g; };
  const g = geo('p', 'n', 'w', 'j', 'i'); g.setAttribute('uv', new T.BufferAttribute(A(Uint16Array, 'u'), 2, true)); const l = geo('lp', 'ln', 'lw', 'lj', 'li'); l.setAttribute('color', new T.BufferAttribute(A(Uint8Array, 'lc'), 3, true));
  const m = patchMat(new T.MeshStandardMaterial({ map: c, normalMap: n, roughness: 1, envMapIntensity: .9 })); const lm = new T.MeshStandardMaterial({ vertexColors: true, roughness: .85 }); lm.color.setScalar(1); lm.onBeforeCompile = s => s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb*=pow(vColor,vec3(2.2));');
  const B = h.bones, V = k => new T.Vector3(...B[k]), dir = (a, b) => V(b).sub(V(a)).normalize(), H = {}; for (const k of ORD) H[k] = Q();
  for (const s of 'RL') { const o = s === 'R' ? -1 : 1; H['ua' + s].setFromUnitVectors(dir('ua' + s, 'fa' + s), new T.Vector3(.11 * o, -1, -.03).normalize()); H['fa' + s].setFromUnitVectors(dir('fa' + s, 'ha' + s), new T.Vector3(.02 * o, -1, .1).normalize()); H['ha' + s].setFromUnitVectors(dir('ha' + s, 't' + s), new T.Vector3(-.12 * o, -1, .12).normalize()); const tw = new T.Quaternion().setFromAxisAngle(DN, o * .55); H['fa' + s].premultiply(tw); H['ha' + s].premultiply(tw); H['th' + s].setFromUnitVectors(dir('th' + s, 'sh' + s), new T.Vector3(.02 * o, -1, .02).normalize()); H['sh' + s].setFromUnitVectors(dir('sh' + s, 'fo' + s), new T.Vector3(.01 * o, -1, -.03).normalize()); }
  return { g, l, m, lm, B, H };
}
export function buat(d) {
  const root = new T.Group(), J = {}, bone = {}, hi = d.B.hip[1];
  for (const k of ORD) { const b = bone[k] = new T.Bone(), p = PAR[k]; b.position.set(...d.B[k]); if (p) { b.position.sub(new T.Vector3(...d.B[p])); bone[p].add(b); } J[k] = { rotation: new T.Euler(0, 0, 0, 'YXZ') }; }
  const body = new T.Group(); body.add(bone.hip); root.add(body); root.updateMatrixWorld(true); const sk = new T.Skeleton(ORD.map(k => bone[k]));
  const a = new T.SkinnedMesh(d.g, d.m), b = new T.SkinnedMesh(d.l, d.lm); for (const m of [a, b]) { m.bind(sk, new T.Matrix4()); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; body.add(m); } b.visible = false;
  J.y = 0; Object.assign(root, { J, bone, hi, a, b, d, sk }); return root;
}
export function pegang(m, k, obj, x = 0, y = -.075, z = .02) { const g = new T.Group(); g.quaternion.copy(m.d.H[k]).invert(); obj.position.set(x, y, z); g.add(obj); m.bone[k].add(g); return obj; }
const L = (o, k, v, a = .25) => { o.rotation[k] += (v - o.rotation[k]) * a; }, q1 = Q(), q2 = Q();
export function pose(m, st, t, v = 0, k = 0, turn = 0) {
  const J = m.J, w = v > .2, run = v > 3, f = t * (run ? 9.2 : 5.6), A = w ? (run ? .82 : .42) : 0, S = sin(f), Cc = cos(f); let y = 0, lean = 0, hy = 0, sx = 0, sy = 0, hx = 0, hdy = turn, fR = null, fL = null;
  const legs = (a, b, c, d, z = 0) => { L(J.thR, 'x', a); L(J.thL, 'x', b); L(J.shR, 'x', c); L(J.shL, 'x', d); L(J.thR, 'z', -z); L(J.thL, 'z', z); }, arms = (a, b, c, d, z = 0, zz = 0) => { L(J.uaR, 'x', a); L(J.uaL, 'x', b); L(J.faR, 'x', c); L(J.faL, 'x', d); L(J.uaR, 'z', -z); L(J.uaL, 'z', z); L(J.faR, 'y', zz); L(J.faL, 'y', -zz); };
  if (st === 'ride') { y = -.12; lean = -.02; sx = .22; hx = -.16; legs(-1.36, -1.36, 1.42, 1.42, .16); arms(-.98, -.98, -.42, -.42, .14); fR = fL = -.02; }
  else if (st === 'hit') { y = -.01; hy = -.2 + k * .35; sy = -.25 + k * .5; sx = k * .16; legs(-.28, .22, .16, .12, .05); arms(-2.35 + k * 1.15, -.45, -1.25 + k * .95, -.75, .12); hx = -.05; }
  else if (st === 'crouch') { y = -.5; lean = .12; sx = .5; hx = -.25; legs(-2.05, -1.1, 2.2, 2.15, .12); arms(-1.05 + sin(t * 21) * .06, -1.15, -.55 + sin(t * 21) * .05, -.35, .05); fL = .9; fR = -.15; }
  else if (st === 'surrender') { y = -.44; sx = -.03; hx = .28; legs(-.06, -.06, 1.66, 1.66, .08); arms(-2.5, -2.5, -1.25, -1.25, .42, .5); fR = fL = .5; }
  else if (st === 'sit') { y = -.38; sx = .12; legs(-1.5, -1.5, 1.45, 1.45, .12); arms(-.55, -.55, -.7, -.7); }
  else if (st === 'point') { sx = .06; legs(-.12, .1, .06, .06); arms(-1.5, .05, -.05, -.25); }
  else if (st === 'sapu') { const w2 = sin(t * 4.2); y = -.03; hy = w2 * .22; sx = .3; hx = -.12; legs(-.22, .24, .22, .14, .07); arms(-1.0 + w2 * .12, -.72 + w2 * .12, -.35, -.75, -.16); }
  else if (st === 'pungut') { y = -.34; sx = .85; hx = -.3; lean = .15; legs(-1.35, -.75, 1.45, 1.25, .1); arms(-1.15, -.55, -.1, -.5, .04); fL = .5; }
  else if (st === 'siram') { y = -.02; hy = -.35 + k * .7; sx = .12 + k * .12; legs(-.35, .3, .25, .15, .06); arms(-.75 - k * .75, -.75 - k * .75, -.75 + k * .55, -.75 + k * .55, -.08); }
  else if (st === 'semprot') { sx = .1; legs(-.3, .3, .25, .2, .08); arms(-1.05, -1.2, -.55, -.25, -.18); }
  else if (st === 'bicara') { const g = sin(t * 2.3), h2 = sin(t * 1.4); y = -.004; sx = .02; hx = g * .05; legs(0, 0, .05, .05, .045); arms(-.35 - max(0, g) * .3, -.12, -1.2 - g * .25, -.35 - max(0, h2) * .8, .05, .2); }
  else if (st === 'pegang') { sx = .12; legs(-.3, .3, .3, .2, .08); arms(-1.15, -1.0, -.35, -.5, -.1); }
  else { const br = sin(t * 1.7); y = w ? -.012 - A * .05 + abs(Cc) * (run ? .055 : .02) : -.004; lean = run ? .1 : w ? .03 : 0; sx = run ? .14 : w ? .05 : .015 * br + .01; hy = S * A * .22; sy = -S * A * .42; hx = -sx * .6 + (w ? 0 : sin(t * .5) * .04); hdy += w ? 0 : sin(t * .37) * .25;
    legs((-S - .12) * A, (S - .12) * A, w ? .1 + max(0, Cc + .2) * A * (run ? 1.7 : 1.15) : .05, w ? .1 + max(0, -Cc + .2) * A * (run ? 1.7 : 1.15) : .05, w ? 0 : .045); const sw = m.senter && !run ? .45 : 0; arms(S * A * .95, -S * A * .95 * (sw ? .2 : 1) - sw, run ? -1.35 : -.2 - A * .3, run ? -1.35 : -.2 - A * .3 - sw * .9, w ? 0 : .02); }
  J.y += (y - J.y) * .3; m.bone.hip.position.y = m.hi + J.y; L(J.hip, 'x', lean); L(J.hip, 'y', hy); L(J.spine, 'x', sx); L(J.spine, 'y', sy); L(J.head, 'x', hx); L(J.head, 'y', hdy - (hy + sy) * .8, .1);
  for (const s of 'RL') { const g = s === 'R' ? fR : fL, tot = J.hip.rotation.x + J['th' + s].rotation.x + J['sh' + s].rotation.x; L(J['fo' + s], 'x', g !== null ? g - tot : w ? -tot * .75 : -tot, .4); }
  for (const b of ORD) { const p = PAR[b]; q1.setFromEuler(J[b].rotation).multiply(m.d.H[b]); if (p) q1.premultiply(q2.copy(m.d.H[p]).invert()); m.bone[b].quaternion.copy(q1); }
}
