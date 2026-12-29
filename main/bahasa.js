// Pilihan bahasa dan grafis. Naskah asli bahasa Indonesia; bahasa Inggris dipasang di lapisan tampilan.
import { EN } from './kamus.js?v=5e1b35f3';
const baca = k => { try { return JSON.parse(localStorage.getItem('rojali-' + k)); } catch { return null; } }, tulis = (k, v) => { try { localStorage.setItem('rojali-' + k, JSON.stringify(v)); } catch { } };
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const TEPAT = new Map(Object.entries(EN)), POLA = [];
for (const [a, b] of TEPAT) if (/\{\d\}/.test(a)) {
  // Lubang yang berdempetan digabung, lalu dipecah lagi waktu diterjemahkan
  const G = [], src = a.replace(/(?:\{\d\})+/g, m => '\u0001' + (G.push(m) - 1) + '\u0002'), lit = a.replace(/\{\d\}/g, '');
  let en = b; G.forEach((g, i) => { en = en.split(g).join('\u0001' + i + '\u0002'); }); if (/\{\d\}/.test(en)) { console.warn('pola', a); continue; }
  POLA.push({ re: new RegExp('^' + esc(src).replace(/\u0001\d+\u0002/g, '([\\s\\S]*?)') + '$'), en, n: lit.length });
}
POLA.sort((a, b) => b.n - a.n);
const isi = new Map(), kenal = (s, m = 0) => { const e = TEPAT.get(s); if (e !== undefined) return e; for (const p of POLA) { if (p.n < m) break; const q = p.re.exec(s); if (q) return p.en.replace(/\u0001(\d+)\u0002/g, (_, i) => tr(q[+i + 1])); } };
export function tr(s) {
  if (bhs !== 'en' || !s || !/[a-zA-Z]{2}/.test(s)) return s; let e = isi.get(s); if (e !== undefined) return e; e = kenal(s); if (e === undefined && /\s$/.test(s)) { const q = s.trimEnd(), r = tr(q); if (r !== q) e = r + s.slice(q.length); }
  if (e === undefined) for (let i = 1; i < s.length; i++) if (/[ ,.]/.test(s[i]) || /[.!?…] $/.test(s.slice(0, i))) { const r = kenal(s.slice(i), 4); if (r !== undefined) { e = tr(s.slice(0, i)) + r; break; } }
  if (e === undefined) { const m = /^([\s\S]*?[.!?…] )([\s\S]+)$/.exec(s), l = m && kenal(m[1].trimEnd(), 4); if (l !== undefined && l !== null) e = l + ' ' + tr(m[2]); else { e = s; window.__asing?.add(s); } }
  if (isi.size > 4000) isi.clear(); isi.set(s, e); return e;
}
let bhs = baca('bahasa') || (window.BAHASA_OTOMATIS && !/^(id|ms|jv|su)/i.test(navigator.language || 'id') ? 'en' : 'id');
export const bahasa = () => bhs;
const asal = new WeakMap(), hasil = new WeakMap(), AT = ['aria-label', 'placeholder', 'title'];
const simpul = n => { if (hasil.get(n) === n.data) return; asal.set(n, n.data); const t = tr(n.data); hasil.set(n, t); if (t !== n.data) n.data = t; };
const atr = e => { for (const k of AT) if (e.hasAttribute(k)) { const d = '_' + k; if (e[d] === undefined) e[d] = e.getAttribute(k); e.setAttribute(k, tr(e[d])); } };
const jalan = r => { if (r.nodeType === 3) return simpul(r); if (r.nodeType !== 1 || /^(STYLE|SCRIPT)$/.test(r.tagName)) return; atr(r); for (const c of r.childNodes) jalan(c); };
const pantau = new MutationObserver(l => { for (const m of l) if (m.type === 'characterData') simpul(m.target); else m.addedNodes.forEach(jalan); });
function balik(r) { if (r.nodeType === 3) { if (hasil.get(r) === r.data && asal.has(r)) r.data = asal.get(r); hasil.delete(r); return; } if (r.nodeType !== 1) return; for (const k of AT) if (r['_' + k] !== undefined) r.setAttribute(k, r['_' + k]); r.childNodes.forEach(balik); }
function pasang() { pantau.disconnect(); isi.clear(); balik(document.body); document.documentElement.lang = bhs; if (bhs === 'en') { jalan(document.body); pantau.observe(document.body, { childList: true, characterData: true, subtree: true }); } segar(); }
export function ganti(b) { bhs = b; tulis('bahasa', b); pasang(); dispatchEvent(new Event('bahasa')); }
export function segar() { const g = String(baca('grafis') || 0); document.querySelectorAll('#bhs button').forEach(b => b.setAttribute('aria-checked', b.dataset.v === bhs)); document.querySelectorAll('#grf button').forEach(b => b.setAttribute('aria-checked', b.dataset.v === g)); const l = document.getElementById('lang'); if (l) l.textContent = bhs === 'en' ? 'Language: English' : 'Bahasa: Indonesia'; }
document.getElementById('bhs').onclick = e => { const b = e.target.closest('button'); if (b) ganti(b.dataset.v); };
document.getElementById('grf').onclick = e => { const b = e.target.closest('button'); if (b) { tulis('grafis', +b.dataset.v); segar(); dispatchEvent(new CustomEvent('grafis', { detail: +b.dataset.v })); } };
document.getElementById('lang').onclick = () => ganti(bhs === 'en' ? 'id' : 'en');
pasang(); window.__bhs = { tr, ganti, TEPAT };
