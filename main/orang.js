// Orang berkulit-tulang. Badan dasar: MakeHuman (CC0). Baju, tekstur, dan gerak dibuat khusus untuk game ini.
import * as T from 'three';
const Q = () => new T.Quaternion(), DN = new T.Vector3(0, -1, 0), { sin, cos, max, min, abs } = Math;
const PAR = { hip: null, spine: 'hip', head: 'spine', uaR: 'spine', faR: 'uaR', haR: 'faR', uaL: 'spine', faL: 'uaL', haL: 'faL', thR: 'hip', shR: 'thR', foR: 'shR', thL: 'hip', shL: 'thL', foL: 'shL', jaw: 'head', lid: 'head', f1R: 'haR', f2R: 'f1R', f1L: 'haL', f2L: 'f1L' }, ORD = Object.keys(PAR);
export function patchMat(m) { // peta gabungan: RG = normal, B = kekasaran
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', 'vec3 nr=texture2D(normalMap,vNormalMapUv).xyz;float roughnessFactor=roughness*nr.b;').replace('#include <normal_fragment_maps>', 'vec2 nq=nr.xy*2.-1.;vec3 mapN=vec3(nq*normalScale,sqrt(max(.02,1.-dot(nq,nq))));normal=normalize(tbn*mapN);'); }; m.customProgramCacheKey = () => 'nr'; return m; }
export const biner = u => fetch(u).then(r => { if (!r.ok) throw Error(u); return r.json(); }).then(j => { const s = atob(j.b64), a = new Uint8Array(s.length); for (let i = 0; i < a.length; i++) a[i] = s.charCodeAt(i); return a.buffer; });
export async function muat(name, onb) {
  const tl = new T.TextureLoader(), t = u => new Promise((r, j) => tl.load(new URL(u + '?v=5e1b35f3', import.meta.url).href, x => { onb?.(); r(x); }, undefined, j));
  const [ab, c, n] = await Promise.all([biner(new URL(`a/${name}.json` + '?v=5e1b35f3', import.meta.url)), t(`a/${name}_c.jpg`), t(`a/${name}_n.jpg`)]);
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
  J.y = 0; Object.assign(root, { J, bone, hi, a, b, d, sk, ac: Math.random() * 97, tg: { R: .3, L: .3 }, jr: { R: .3, L: .3 } }); return root;
}
// Kinematika balik: ujung lengan/kaki dikunci ke titik di ruang tokoh. Gerak jadi menempel ke tali, tiang, atau tanah.
const v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), v4 = new T.Vector3(), v5 = new T.Vector3(), M1 = new T.Matrix4(), M2 = new T.Matrix4(), q3 = Q(), q4 = Q(), q5 = Q();
const kerangka = (M, a, p) => { v4.copy(a).normalize(); v5.copy(p).addScaledVector(v4, -p.dot(v4)); if (v5.lengthSq() < 1e-8) v5.set(0, 0, 1).addScaledVector(v4, -v4.z); v5.normalize(); return M.makeBasis(v4, v5, v1.crossVectors(v4, v5)); };
const putar = (out, a0, p0, a1, p1) => out.setFromRotationMatrix(kerangka(M2, a1, p1).multiply(kerangka(M1, a0, p0).transpose()));
const V = (d, k) => { const c = d.VK ||= {}; return c[k] ||= new T.Vector3(...d.B[k]); };
function rantai(m, k, p, q) { // posisi & arah tulang k di ruang tokoh
  const L = []; for (let b = k; b; b = PAR[b]) L.unshift(b); p.set(0, 0, 0); q.identity(); for (const b of L) { const B = m.bone[b]; p.add(v1.copy(B.position).applyQuaternion(q)); q.multiply(B.quaternion); } return p; }
const pA = new T.Vector3(), pB = new T.Vector3(), tj = new T.Vector3(), ar = new T.Vector3(), tb = new T.Vector3(), a0 = new T.Vector3(), b0 = new T.Vector3();
export function kunci(m, lengan, s, target, arah, qUjung, w = 1) {
  const A = (lengan ? 'ua' : 'th') + s, B = (lengan ? 'fa' : 'sh') + s, C = (lengan ? 'ha' : 'fo') + s, d = m.d, la = v2.subVectors(V(d, B), V(d, A)).length(), lb = v2.subVectors(V(d, C), V(d, B)).length();
  rantai(m, A, pA, q3); rantai(m, PAR[A], pB, q4); if (w < 1) { rantai(m, C, pB, q5); target = tj.copy(pB).lerp(target, w); }
  ar.subVectors(target, pA); let D = ar.length(); D = min(D, (la + lb) * .999); D = max(D, abs(la - lb) * 1.02 + .02); ar.normalize(); const x = (la * la - lb * lb + D * D) / (2 * D), h = Math.sqrt(max(0, la * la - x * x)); tb.copy(arah).addScaledVector(ar, -arah.dot(ar)).normalize();
  const siku = v3.copy(pA).addScaledVector(ar, x).addScaledVector(tb, h), ujung = v2.copy(pA).addScaledVector(ar, D); a0.subVectors(siku, pA); b0.subVectors(ujung, siku);
  const r0 = lengan ? v1.set(0, -.25, -1).clone() : new T.Vector3(0, 0, 1), dA = new T.Vector3().subVectors(V(d, B), V(d, A)), dB = new T.Vector3().subVectors(V(d, C), V(d, B)), a1 = a0.clone(), b1 = b0.clone(), pl = tb.clone();
  const QA = putar(new T.Quaternion(), dA, r0, a1, pl), QB = putar(new T.Quaternion(), dB, r0, b1, pl);
  if (qUjung) { // puntiran tangan dibagi ke lengan bawah supaya pergelangan tidak terpelintir
    const r = QB.clone().invert().multiply(qUjung), n = dB.clone().normalize(), p = r.x * n.x + r.y * n.y + r.z * n.z, l = Math.hypot(p, r.w) || 1; let a2 = 2 * Math.atan2(p / l, r.w / l); if (a2 > Math.PI) a2 -= 2 * Math.PI; if (a2 < -Math.PI) a2 += 2 * Math.PI; QB.multiply(new T.Quaternion().setFromAxisAngle(n, a2 * .6)); QA.multiply(new T.Quaternion().setFromAxisAngle(dA.clone().normalize(), a2 * .12)); }
  rantai(m, PAR[A], pB, q4); m.bone[A].quaternion.copy(q4.clone().invert().multiply(QA)); m.bone[B].quaternion.copy(QA.clone().invert().multiply(QB)); if (qUjung) m.bone[C].quaternion.copy(QB.clone().invert().multiply(qUjung));
}
// Tangan menggenggam batang di titik P: sumbu = arah batang, hadap = arah telapak
const gT = {};
export function genggam(m, s, P, sumbu, hadap, arahSiku, w = 1) {
  const d = m.d, h = V(d, 'ha' + s), g = d['g' + s] ||= (() => { const f = new T.Vector3().subVectors(V(d, 't' + s), h), sb = new T.Vector3().subVectors(V(d, 'x' + s), V(d, 'y' + s)).normalize(), n = new T.Vector3().crossVectors(f, sb).normalize().multiplyScalar(s === 'R' ? -1 : 1); return { f, sb, n, o: f.clone().multiplyScalar(.98).addScaledVector(n, .030) }; })();
  const q = putar(new T.Quaternion(), g.sb, g.n, sumbu, hadap), t = g.o.clone().applyQuaternion(q).negate().add(P); kunci(m, true, s, t, arahSiku, q, w);
}
// Telapak kaki menapak: P = titik mata kaki, pitch = jinjit(+)
export function tapak(m, s, P, arahLutut, pitch = 0, yaw = 0, w = 1) { kunci(m, false, s, P, arahLutut, new T.Quaternion().setFromEuler(new T.Euler(pitch, yaw, 0, 'YXZ')), w); }
export function pegang(m, k, obj, x = 0, y = -.075, z = .02) { const g = new T.Group(); g.quaternion.copy(m.d.H[k]).invert(); obj.position.set(x, y, z); g.add(obj); m.bone[k].add(g); return obj; }
const LID = .46, L = (o, k, v, a = .25) => { o.rotation[k] += (v - o.rotation[k]) * a; }, q1 = Q(), q2 = Q();
export function pose(m, st, t, v = 0, k = 0, turn = 0) {
  const I = m.ik;
  const J = m.J, w = v > .2, run = v > 3, f = t * (run ? 9.2 : 5.6), A = w ? (run ? .82 : .42) : 0, S = sin(f), Cc = cos(f); let y = 0, hz = 0, sz = 0, hdz = 0, omong = 0, mj = 0, lean = 0, hy = 0, sx = 0, sy = 0, hx = 0, hdy = turn, fR = null, fL = null;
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
  else if (st === 'bicara') { const g = sin(t * 2.3), h2 = sin(t * 1.4); y = -.004; sx = .02; hx = g * .05; hz = .03; sz = -.03; hdz = sin(t * 1.1) * .05; omong = 1; legs(-.02, -.16, .05, .26, .05); arms(-.35 - max(0, g) * .3, -.12, -1.2 - g * .25, -.35 - max(0, h2) * .8, .05, .2); }
  else if (st === 'tabuh') { y = -.01; sx = .06; legs(-.1, .12, .1, .08, .06); arms(-.75 - (1 - k) * .75, -.8, -1.25 + k * .55, -1.35, .06, .15); }
  else if (st === 'karung') { // k<0: ancang-ancang di tanah, k 0..1: di udara
    const a = k > 0 ? sin(k * Math.PI) : 0, c = k <= 0 ? .25 + .75 * -k : k > .8 ? (k - .8) * 3 : 0; y = -.05 - .19 * c + .01 * a; mj = -.05 - .08 * c + .04 * a; lean = .16 + .30 * c + .05 * a; sx = .10 + .16 * c; hx = -.22 - .30 * c; legs(-.4, -.4, .6, .6, 0); arms(-.3, -.3, -1.2, -1.2, .1); }
  else if (st === 'tarik') { const s = (I?.x ?? .2) > 0 ? 1 : -1; y = -.17 - .09 * k; mj = -.26 - .13 * k; lean = -.36 - .20 * k; hy = s * .30; sy = s * .22; sx = .10 + .06 * k; hx = .30 + .10 * k + sin(t * 9) * .02; hdy = 0; legs(-.7, -.4, .6, .5, .08); arms(-.9, -.8, -.4, -.4, 0); }
  else if (st === 'panjat') { y = -.10 + sin(t * 2) * .006; sx = .04; hx = -.34; hdz = .10; hdy = .25; legs(-1.2, -1.2, 1.6, 1.6, .4); arms(-2.2, -2.2, -.5, -.5, 0); }
  else if (st === 'sorak') { const u = t + m.ac, c = (m.ac | 0) % 3, g = abs(sin(u * (5 + c * .6))); y = c === 1 ? -.01 : g * .07 - .03 * (g < .2); hx = -.12; hz = sin(u * 2.5) * .05; omong = 1; const kn = .1 + .35 * (1 - g); legs(-kn * .45, -kn * .45, kn, kn, .07); c === 0 ? arms(-2.6 - g * .25, -2.5 - g * .3, -.35, -.5, .25) : c === 1 ? arms(-2.55 + g * .5, -.25, -.35 - g * .5, -.5, .12) : arms(-2.3, -2.3, -1.1 + g * .7, -1.1 + g * .7, .34); }
  else if (st === 'ribut') { // adu mulut: nunjuk, nantang, maju mundur
    const u = t + m.ac, c = (m.ac | 0) % 3, g = sin(u * 6.2), h2 = sin(u * 1.9); omong = 1; y = -.03 + abs(sin(u * 4.1)) * .025; lean = .06 + h2 * .07; hx = -.10; hy = sin(u * 1.3) * .22; sx = .05; hz = sin(u * 2.1) * .04; legs(-.30 - h2 * .10, .22, .28, .12, .09); c === 0 ? arms(-1.45 + g * .12, -.35, -.25 - max(0, g) * .5, -.9, .06) : c === 1 ? arms(-.75 + g * .15, -.75 + g * .15, -.55, -.55, .55 + g * .1) : arms(-2.0 + g * .25, -.5, -1.1 - g * .3, -1.0, .18); }
  else if (st === 'lerai') { y = -.05; sx = .04; hdy = sin(t * 3.1) * .75; omong = 1; legs(-.10, .08, .16, .14, .13); arms(-.9, -.9, -.2, -.2, 1.2); }
  else if (st === 'nunduk') { y = -.006; hz = .03; sz = -.03; sx = .10; hx = .40 + sin(t * .8 + m.ac) * .05; hdy = sin(t * .5 + m.ac) * .15; legs(-.02, -.14, .05, .24, .04); arms(-.42, -.42, -.98, -.98, -.06, .62); }
  else if (st === 'sakit') { y = .165 - m.hi; mj = -.04; lean = .05; sx = .42; hx = .06 + sin(t * 1.1) * .05; hz = .02; hdy = sin(t * .7) * .12; legs(-1.9, -1.45, 1.5, .15, .12); arms(-1.1, -1.1, -.5, -.5, 0); }
  else if (st === 'kursi') { y = -.40; sx = .04; hx = .10; legs(-1.45, -1.45, 1.35, 1.0, .07); arms(-.45, -.45, -.95, -.95, .02, .2); }
  else if (st === 'bonceng') { y = -.10; lean = .04; sx = .16; hx = -.04; hdy = .35; legs(-1.30, -1.30, 1.35, 1.35, .20); arms(-1.1, -1.1, -.4, -.4, .02); fR = fL = -.02; }
  else if (st === 'markir') { y = -.006; hz = .03; sz = -.03; sx = .04; hx = -.02; sy = .06; hdy = 0; legs(-.02, -.15, .05, .24, .055); arms(-1.3, -.10 + sin(t * 1.7) * .02, -1.2, -.26, .04); }
  else if (st === 'stop') { y = -.010; sx = -.02; hy = .06; sy = .14; hdy = 0; legs(-.16, .10, .10, .06, .06); arms(-1.5, -.06, -.1, -.24, .04); }
  else if (st === 'pegang') { const g = sin(t * 7 + m.ac) * .5 + sin(t * 2.3) * .5; y = -.13 + g * .008; mj = -.10; lean = .30 + g * .012; sx = .12; hx = .20; hdy = I?.ty ?? .5; hdz = .1; legs(-.3, .1, .4, .3, .1); arms(-1.15, -1.0, -.35, -.5, -.1); }
  else if (st === 'jatuh') { const q = k < .22 ? k / .22 : k > .62 ? max(0, 1 - (k - .62) / .38) : 1, e = q * q * (3 - 2 * q); y = -.47 * e; mj = -.04; lean = 1.08 * e; sx = .30 * e; hx = -.75 * e; legs(-.3, -.3, .9, .9, 0); arms(-1.2, -1.2, -.5, -.5, .1); m.jth = e; }
  else if (st === 'tepuk') { const g = max(0, sin(t * 11 + m.ac)); y = -.004 - .012 * g; hx = -.10; hz = sin(t * 1.3 + m.ac) * .04; legs(-.02, -.1, .05, .18, .055); arms(-.95, -.95, -1.05, -1.05, -.02 + g * .16, .42 - g * .3); }
  else { const br = sin(t * 1.7); y = w ? -.012 - A * .05 + abs(Cc) * (run ? .055 : .02) : -.004; lean = run ? .1 : w ? .03 : 0; sx = run ? .14 : w ? .05 : .015 * br + .01; hy = S * A * .22; sy = -S * A * .42; hz = w ? Cc * A * .09 : 0; sz = -hz * .9; hx = -sx * .6 + (w ? 0 : sin(t * .5) * .04); hdy += w ? 0 : sin(t * .37) * .25;
    legs((-S - .12) * A, (S - .12) * A, w ? .1 + max(0, Cc + .2) * A * (run ? 1.7 : 1.15) : .05, w ? .1 + max(0, -Cc + .2) * A * (run ? 1.7 : 1.15) : .05, w ? 0 : .045); const sw = m.senter && !run ? .45 : 0; arms(S * A * .95, -S * A * .95 * (sw ? .2 : 1) - sw, run ? -1.35 : -.2 - A * .3, run ? -1.35 : -.2 - A * .3 - sw * .9, w ? 0 : .02);
    if (!w) { // berdiri santai: tumpuan kaki berganti, tangan punya kebiasaan masing-masing
      const u = t + m.ac, q = sin(u * .19) > 0 ? 1 : -1, bw = m.senter || m.alat && Object.values(m.alat).some(z => z.visible), gy = bw ? 0 : [0, 1, 0, 2, 0, 3][((u / 9 | 0) * 7 + (m.ac | 0)) % 6];
      hz = q * .045; sz = -q * .055; hdz = q * .03 + sin(u * .31) * .03; y -= .008; legs(q > 0 ? 0 : -.17, q > 0 ? -.17 : 0, q > 0 ? .02 : .32, q > 0 ? .32 : .02, .055);
      if (gy === 1) arms(.30, .30, -.62, -.62, -.02, .75); else if (gy === 2) arms(-.42, -.42, -.98, -.98, -.06, .62); else if (gy === 3) arms(.30, .30, -1.12, -1.12, .62, 1.15); else if (!bw) arms(-.02 + br * .015, .02 - br * .015, -.24, -.20, .03); } }
  J.y += (y - J.y) * .3; m.bone.hip.position.y = m.hi + J.y; J.mj = (J.mj || 0) + (mj - (J.mj || 0)) * .3; m.bone.hip.position.z = m.d.B.hip[2] + J.mj; L(J.hip, 'x', lean); L(J.hip, 'y', hy); L(J.hip, 'z', hz); L(J.spine, 'x', sx); L(J.spine, 'y', sy); L(J.spine, 'z', sz); L(J.head, 'x', hx); L(J.head, 'z', hdz);
  { const u = (t + m.ac) % 3.7, v2 = (t + m.ac) % 11.3; J.lid.rotation.x = LID * max(0, 1 - abs(u - .1) / .1, 1 - abs(v2 - .45) / .1); omong = m.omong ?? omong; L(J.jaw, 'x', omong ? .02 + .15 * abs(sin(t * 9.1) * sin(t * 5.3 + 1)) : 0, .6); } L(J.head, 'y', hdy - (hy + sy) * .8, .1);
  for (const s of 'RL') { const g = s === 'R' ? fR : fL, tot = J.hip.rotation.x + J['th' + s].rotation.x + J['sh' + s].rotation.x; L(J['fo' + s], 'x', g !== null ? g - tot : w ? -tot * .75 : -tot, .4); }
  for (const b of ORD) { const p = PAR[b]; q1.setFromEuler(J[b].rotation).multiply(m.d.H[b]); if (p) q1.premultiply(q2.copy(m.d.H[p]).invert()); m.bone[b].quaternion.copy(q1); }
  for (const s of 'RL') { m.tg[s] = TANGAN[st] ?? (w ? (run ? .7 : .30) : .20); if (m.senter?.visible || m.stick?.visible || m.alat && Object.values(m.alat).some(z => z.visible)) m.tg[s] = 1; }
  const f0 = KUNCI[st]; if (f0 && I) { m.ikw = min(1, (m.st0 === st ? m.ikw : 0) + .2); f0(m, I, t, k, m.ikw); } m.st0 = st; for (const s of 'RL') { const v = m.jr[s] += (m.tg[s] - m.jr[s]) * .35, ax = m.d['fx' + s] ||= V(m.d, 'y' + s).clone().sub(V(m.d, 'x' + s)).normalize().multiplyScalar(s === 'R' ? -1 : 1); m.bone['f1' + s].quaternion.setFromAxisAngle(ax, v * 1.05); m.bone['f2' + s].quaternion.setFromAxisAngle(ax, v * 1.45); } m.sesudah?.(t, k);
}
const U = (x, y, z) => new T.Vector3(x, y, z), ATAS = U(0, 1, 0), MAJU = U(0, 0, 1), sg = s => s === 'R' ? -1 : 1;
// Seberapa mengepal jari tiap kegiatan (0 = terbuka, 1 = menggenggam)
const TANGAN = { ride: 1, hit: 1, sapu: 1, siram: 1, semprot: 1, tabuh: 1, tarik: 1, panjat: .8, pegang: .75, karung: 1, jatuh: 0, tepuk: .04, surrender: .08, sorak: .55, point: .15, crouch: .6, bicara: .16, stop: 0, markir: .10, ribut: .45, lerai: 0, nunduk: .3, sakit: .55, kursi: .2, bonceng: .6 };
// Kunci tangan & kaki tiap kegiatan (I = data benda di ruang tokoh)
const KUNCI = {
  sakit(m, I, t, k, w) { const g = sin(t * 2.1) * .01; tapak(m, 'R', U(-.15, .075, .46), U(-.25, 1, .3), 0, -.15, w); tapak(m, 'L', U(.17, .085, .80), U(.1, 1, .1), -.75, .2, w); genggam(m, 'R', U(-.215, .24 + g, .40), ATAS, U(1, 0, .2), U(-1, -.2, -.3), w); genggam(m, 'L', U(-.085, .27 + g, .42), ATAS, U(-1, 0, .2), U(1, -.1, -.3), w); },
  bonceng(m, I, t, k, w) { for (const s of 'RL') { const q = sg(s); genggam(m, s, U(q * .175, 1.0, .47), MAJU, U(-q, 0, 0), U(q, -.6, -.2), w); } },
  markir(m, I, t, k, w) { const g = sin(t * 6.4) * .5 + .5; lambai(m, 'R', U(-.27, 1.30 + .13 * g, .44 - .17 * g), U(-1, .1, .1), U(0, .85 - .75 * g, -.45 - .5 * g), U(-.7, -1, -.1), w); m.tg.R = .08 + .30 * g; },
  lerai(m, I, t, k, w) { const g = sin(t * 9) * .02; for (const s of 'RL') { const q = sg(s); lambai(m, s, U(q * (.62 + g), 1.30 + g, .16), U(0, .1, 1), U(q, .05, 0), U(q * .2, -1, -.3), w); } },
  stop(m, I, t, k, w) { lambai(m, 'R', U(-.20, 1.47, .56), U(1, .05, 0), U(0, .12, 1), U(-1, -.5, -.1), w); },
  tarik(m, I, t, k, w) { // tali lewat di samping pinggang; kaki menancap di tanah dan melangkah kalau tergeser
    const d = I.x > 0 ? 1 : -1, dpn = d > 0 ? 'R' : 'L', blk = d > 0 ? 'L' : 'R', F = m.jk ||= { R: { a: I.s + .30, t: 1 }, L: { a: I.s + .04, t: 1 } }, dt = min(.1, max(0, t - (m.tk ?? t))); m.tk = t;
    for (const s of 'RL') { const f = F[s], r = (s === dpn ? .34 : .06), e = f.a - (I.s + r); if (f.t >= 1 && abs(e) > .17 && F[s === 'R' ? 'L' : 'R'].t >= 1) { f.t = 0; f.b = f.a; } if (abs(e) > 1.2) { f.a = I.s + r; f.t = 1; } let yk = 0; if (f.t < 1) { f.t = min(1, f.t + dt * 5); f.a = f.b + (I.s + r - Math.sign(e) * .10 - f.b) * f.t; yk = sin(f.t * Math.PI) * .07; }
      tapak(m, s, U(sg(s) * .13, .085 + yk, f.a - I.s), U(sg(s) * .15, .1, 1), -.16 + yk * 2, sg(s) * .25, w); }
    const y = I.y, z = -.06; genggam(m, dpn, U(I.x, y, z + .15), MAJU, U(-d * .3, .2, 0).setX(dpn === 'R' ? .6 : -.6), U(sg(dpn), -.5, -.4), w); genggam(m, blk, U(I.x, y, z - .10), MAJU, U(blk === 'R' ? .6 : -.6, .5, 0), U(sg(blk), -.6, -.3), w); },
  pegang(m, I, t, k, w) { const g = sin(t * 7 + m.ac) * .006; for (const s of 'RL') { const q = sg(s), f = 2.0, y = (I.y ?? 1.28) + (s === 'R' ? .07 : -.07) + g, r = I.r + .012; tapak(m, s, U(q * .17, .075, s === 'R' ? -.34 : .06), U(q * .3, 0, 1), s === 'R' ? .30 : 0, q * .2, w); genggam(m, s, U(q * sin(f) * r, y, I.z - cos(f) * r), ATAS, U(-q * sin(f), 0, cos(f)), U(q, -.35, -.2), w); } },
  panjat(m, I, t, k, w) { // tangan & kaki bergantian: menjepit tiang di tempatnya, lalu naik lagi
    const L = .50, y = I.h, gt = sin(t * 17) * .003, S = o2 => { const u = ((y / L + o2) % 1 + 1) % 1, st = u < .72; return st ? [1 - u / .72, 0] : [(u - .72) / .28, sin((u - .72) / .28 * Math.PI)]; }, sl = m.sl = (m.sl || 0) + ((I.slip ? 1 : 0) - (m.sl || 0)) * .3;
    for (const s of 'RL') { const q = sg(s); let [u, l] = S(s === 'R' ? 0 : .5), yt = 1.33 + u * .36, f = 1.95 - l * .5, r = I.r + .012 + l * .07; yt += (1.52 + q * .05 - yt) * sl; l *= 1 - sl;
      if (s === 'R' && I.lap > 0) { genggam(m, s, U(sin(t * 15) * .10, 1.66 + sin(t * 7) * .07, I.z - I.r - .025), U(1, .1, 0), MAJU, U(q, -.5, -.3), w); } else if (s === 'R' && I.raih > 0) { const e = I.raih; genggam(m, s, U(-.18 - .50 * e, 1.62 + .22 * e, I.z - .12 + .1 * e), ATAS, U(0, 0, 1), U(q, -.4, -.3), w); } else genggam(m, s, U(q * sin(f) * r, yt + gt, I.z - cos(f) * r), ATAS, U(-q * sin(f), 0, cos(f)), U(q, -.55, -.35), w);
      let [u2, l2] = S(s === 'R' ? .5 : 0), yk = .10 + u2 * .34; yk += (.24 - yk) * sl; const pj = I.pundak || 0, tx = q * (I.r + .042 + l2 * .07), tg = U(tx, yk + gt, I.z - .085 - l2 * .04); if (pj) tg.lerp(U(q * .165, .075, I.pz || 0), pj); tapak(m, s, tg, U(q * (1.25 - .85 * pj), .15, .8), .42 * (1 - pj), q * (.12 + .1 * pj), w); } },
  karung(m, I, t, k, w) { const a = k > 0 ? sin(k * Math.PI) : 0, mu = k > 0 ? sin((k - .25) * Math.PI * 1.15) : -.3; for (const s of 'RL') { const q = sg(s); tapak(m, s, U(q * .072, .072 + a * .085, .015 + (k > 0 ? -.10 * sin(k * Math.PI * 2) : 0)), U(q * .05, 0, 1), k > 0 && k < .5 ? .75 * sin(k * Math.PI * 2) : 0, 0, w); } pegangKarung(m, w); },
  jatuh(m, I, t, k, w) { const e = m.jth || 0; for (const s of 'RL') { const q = sg(s); tapak(m, s, U(q * .085, .075 + .035 * e, .015 - .50 * e), U(q * .1, -.25, 1), 1.25 * e, 0, w); if (e > .25) kunci(m, true, s, U(q * .25, .06, .50 + .06 * e), U(q, .3, -.6), new T.Quaternion().setFromEuler(new T.Euler(-1.1, 0, q * .5)), min(1, (e - .25) * 2.2) * w); } }
};
// Telapak terbuka: ibuJari = arah sisi telunjuk, hadap = arah telapak
function lambai(m, s, P, ibuJari, hadap, siku, w) { genggam(m, s, P, ibuJari, hadap, siku, w); m.tg[s] = .06; }
function pegangKarung(m, w) { const h = m.bone.hip.position; for (const s of 'RL') { const q = sg(s); genggam(m, s, U(q * .225, h.y + .075, h.z + .11), U(-q * .35, 0, 1), U(-q, -.1, 0), U(q * .8, -.2, -1), w); } }
// Karung goni lentur: mengikuti pinggang, lutut, dan mata kaki pemakainya
export function karungBaru(mat) {
  const N = 20, K = 13, g = new T.BufferGeometry(), p = new Float32Array((N + 1) * (K + 1) * 3), uv = [], ix = []; for (let j = 0; j <= K; j++) for (let i = 0; i <= N; i++) { uv.push(1 - i / N, 1 - j / K); if (i < N && j < K) { const a = j * (N + 1) + i, b = a + N + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); } }
  g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(p.length), 3)); g.setIndex(ix); const s = new T.Mesh(g, mat); s.castShadow = s.receiveShadow = true; s.frustumCulled = false; s.N = N; s.K = K; return s; }
const kA = new T.Vector3(), kB = new T.Vector3();
export function karungIkut(s, m, t, ayun = 0) {
  const { N, K } = s, h = m.bone.hip.position, P = s.geometry.attributes.position, tit = [[h.y + .085, h.z + .02], [h.y - .10, h.z + .02]]; let ky = 0, kz = 0, fy = 0, fz = 0, tz = 0, ty = 0; for (const q of 'RL') { rantai(m, 'sh' + q, kA, q5); ky += kA.y / 2; kz += kA.z / 2; rantai(m, 'fo' + q, kB, q5); fy += kB.y / 2; fz += kB.z / 2; kA.set(0, -.075, .11).applyQuaternion(q5).add(kB); ty += kA.y / 2; tz += kA.z / 2; }
  tit.push([ky, kz - .02], [(ky + fy) / 2, (kz + fz) / 2 - .005], [fy + .05, fz + .045], [min(fy, ty) - .055, (fz + tz) / 2 + .015]); const RX = [.240, .238, .218, .208, .200, .165], RZ = [.195, .212, .212, .200, .215, .205], n = tit.length - 1, cr = (a, b, c, d, u) => .5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u), T1 = q => tit[max(0, min(n, q))];
  for (let j = 0; j <= K; j++) { const f = j / K * n, a = min(n - 1, f | 0), u = f - a, y = cr(T1(a - 1)[0], T1(a)[0], T1(a + 1)[0], T1(a + 2)[0], u), z = cr(T1(a - 1)[1], T1(a)[1], T1(a + 1)[1], T1(a + 2)[1], u), rx = RX[a] + (RX[a + 1] - RX[a]) * u, rz = RZ[a] + (RZ[a + 1] - RZ[a]) * u, dy = T1(a + 1)[0] - T1(a)[0], dz = T1(a + 1)[1] - T1(a)[1], l = Math.hypot(dy, dz) || 1, ny = dz / l, nz = -dy / l, v = j / K;
    for (let i = 0; i <= N; i++) { const th = i / N * Math.PI * 2, c = cos(th), e = sin(th), lp = .010 * sin(th * 5 + v * 7 + 1) + .008 * sin(th * 8 - v * 13) + (v > .15 ? .010 * sin(v * 34 + th * 2 + t * 6 * (ayun ? 1 : 0)) * (.4 + ayun) : 0) + (j === 0 ? .008 * sin(th * 6) : 0), R1 = rx + lp, R2 = (rz + lp) * (j === K ? .85 : 1); P.setXYZ(j * (N + 1) + i, c * R1, max(-m.position.y + .012, y + e * R2 * ny * .8), z + e * R2 * nz); } }
  P.needsUpdate = true; s.geometry.computeVertexNormals(); const nr = s.geometry.attributes.normal; for (let j = 0; j <= K; j++) { const a = j * (N + 1), b = a + N, x = nr.getX(a) + nr.getX(b), y = nr.getY(a) + nr.getY(b), z = nr.getZ(a) + nr.getZ(b), l = Math.hypot(x, y, z) || 1; nr.setXYZ(a, x / l, y / l, z / l); nr.setXYZ(b, x / l, y / l, z / l); }
}
