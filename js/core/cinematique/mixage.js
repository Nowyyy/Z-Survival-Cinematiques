// Lot 14e — Mélange complet des sons de la cinématique hors temps réel (mode capture ; Docs/ref/cinematique.md §15). Pur : événements de la
// timeline (sonsEntre), échantillons fournis par l'appelant (rendus par le moteur de la copie dans la page), gain, son long (durée, boucle,
// fondu de fin) ; rééchantillonnage linéaire ; pic ramené sous le plafond ; même entrée → même mélange. Aucun Web Audio.
const fini = (v) => typeof v === 'number' && Number.isFinite(v);
export const PLAFOND = 0.95;

// options : { evenements: [{ t, gain, duree?, fondu? , ... }], echantillons(ev) → { samples (Float32Array), sampleRate, boucle } | null,
// duree (secondes), sampleRate (44 100 par défaut) }. Renvoie { samples, sampleRate, peak, places (événements placés) }.
export function mixer({ evenements = [], echantillons, duree, sampleRate = 44100 } = {}) {
  const sr = fini(sampleRate) && sampleRate > 0 ? Math.round(sampleRate) : 44100;
  const n = Math.max(0, Math.ceil((fini(duree) ? duree : 0) * sr));
  const out = new Float32Array(n);
  let places = 0;
  for (const ev of Array.isArray(evenements) ? evenements : []) {
    const src = typeof echantillons === 'function' ? echantillons(ev) : null;
    if (!src || !src.samples || src.samples.length === 0 || !fini(ev.t)) continue;
    const debut = Math.round(ev.t * sr);
    const pas = src.sampleRate / sr;
    const long = fini(ev.duree);
    const boucle = long && src.boucle === true;
    const len = long ? Math.round(ev.duree * sr) : Math.floor((src.samples.length - 1) / pas) + 1;
    const fondu = long ? Math.round(Math.min(ev.duree, Math.max(0.03, fini(ev.fondu) ? ev.fondu : 0.03)) * sr) : 0;
    const gain = fini(ev.gain) ? ev.gain : 1;
    const L = src.samples.length;
    for (let k = 0; k < len; k += 1) {
      const i = debut + k;
      if (i >= n) break;
      if (i < 0) continue;
      let p = k * pas;
      if (boucle) p %= L;
      else if (p > L - 1) break;
      const a = Math.floor(p);
      const f = p - a;
      const v = src.samples[a] + (src.samples[Math.min(L - 1, a + 1)] - src.samples[a]) * f;
      const env = long && k > len - fondu ? Math.max(0, (len - k) / fondu) : 1;
      out[i] += v * gain * env;
    }
    places += 1;
  }
  let peak = 0;
  for (let i = 0; i < n; i += 1) peak = Math.max(peak, Math.abs(out[i]));
  if (peak > PLAFOND) {
    const k = PLAFOND / peak;
    for (let i = 0; i < n; i += 1) out[i] *= k;
    peak = PLAFOND;
  }
  return { samples: out, sampleRate: sr, peak, places };
}

// WAV mono 16 bits (octets) d'un tampon : pour l'export du mode capture.
export function wav(samples, sampleRate) {
  const n = samples.length;
  const b = new Uint8Array(44 + n * 2);
  const v = new DataView(b.buffer);
  const ascii = (o, s) => {
    for (let i = 0; i < s.length; i += 1) b[o + i] = s.charCodeAt(i);
  };
  ascii(0, 'RIFF');
  v.setUint32(4, 36 + n * 2, true);
  ascii(8, 'WAVE');
  ascii(12, 'fmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, sampleRate, true);
  v.setUint32(28, sampleRate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  ascii(36, 'data');
  v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i += 1) v.setInt16(44 + i * 2, Math.max(-32767, Math.min(32767, Math.round(samples[i] * 32767))), true);
  return b;
}
