// Lot 14b (partie C) — Traînée de fumée d'un avion de la cinématique (piqué du plan 4 ; Docs/ref/cinematique.md §13.6). Pur : ni Three.js, ni
// DOM, ni horloge ; le hasard par rng.js (graine de la timeline) ; même t → mêmes bouffées. Les bouffées naissent à intervalle fixe (cadence) au
// point d'émission de l'avion (repère de l'avion, unités), à la position de l'avion au moment de leur naissance (timeline), puis restent dans l'air :
// elles reculent à la vitesse du plateau de vol (defilement, l'air défile comme le sol), montent et s'écartent, grossissent et s'effacent (vie).
import { createRng, nextFloat } from '../rng.js';
import { acteurPlanA } from './timeline.js';

const DEG = Math.PI / 180;
const fini = (v) => typeof v === 'number' && Number.isFinite(v);

// Point du repère de l'avion (x vers le nez, y en haut, z à droite) → décalage dans le repère de Three.js de la page (ordre 'YZX' : roulis,
// -cap, tangage, comme js/cinematique-page/acteurs.js).
export function pointAvion(etat, p) {
  const ax = (etat.roulis ?? 0) * DEG;
  const ay = -(etat.cap ?? 0) * DEG;
  const az = (etat.tangage ?? 0) * DEG;
  // R = Ry · Rz · Rx appliquée à p.
  const x1 = p[0];
  const y1 = p[1] * Math.cos(ax) - p[2] * Math.sin(ax);
  const z1 = p[1] * Math.sin(ax) + p[2] * Math.cos(ax);
  const x2 = x1 * Math.cos(az) - y1 * Math.sin(az);
  const y2 = x1 * Math.sin(az) + y1 * Math.cos(az);
  const z2 = z1;
  return [x2 * Math.cos(ay) + z2 * Math.sin(ay), y2, -x2 * Math.sin(ay) + z2 * Math.cos(ay)];
}

// Bouffées au temps du plan t : [{ x, y, h (repère de la timeline), taille, alpha, age }], plus anciennes d'abord. plan : plan validé (index i).
export function bouffees(tl, i, t) {
  const plan = tl?.plans?.[i];
  const f = plan?.fumee;
  if (!f || !fini(t) || t < f.debut) return [];
  const out = [];
  const n0 = Math.max(0, Math.ceil((t - f.vie - f.debut) * f.cadence));
  const n1 = Math.floor((t - f.debut) * f.cadence);
  for (let n = n0; n <= n1; n += 1) {
    const te = f.debut + n / f.cadence;
    const age = t - te;
    if (age < 0 || age > f.vie) continue;
    const a = acteurPlanA(tl, i, f.acteur, te);
    if (!a) continue;
    const off = pointAvion(a, f.point);
    let rng = createRng(((tl.graine | 0) * 31 + i * 1009 + n * 7919) >>> 0);
    const tirer = () => {
      const r = nextFloat(rng);
      rng = r.rng;
      return r.value * 2 - 1;
    };
    const k = age / f.vie;
    // Repère de Three.js : (x, h, y) ; l'air recule le long du cap de l'avion au moment de la naissance.
    const recul = (plan.defilement ?? 0) * age;
    const cap = (a.cap ?? 0) * DEG;
    const x3 = a.position[0] + off[0] - Math.cos(cap) * recul + tirer() * f.ecart * age;
    const z3 = a.position[1] + off[2] - Math.sin(cap) * recul + tirer() * f.ecart * age;
    const y3 = a.position[2] + off[1] + f.montee * age + tirer() * f.ecart * 0.5 * age;
    out.push({ x: x3, y: z3, h: y3, taille: f.taille[0] + (f.taille[1] - f.taille[0]) * k, alpha: (1 - k) * Math.min(1, age * 6), age });
  }
  return out;
}
