// Lot 14b (partie D) — Sang de la cinématique selon js/core/blood.js de la copie (Docs/ref/cinematique.md §13.7) : gerbes des tirs (burst),
// gouttes et flaques au sol (impactDecals, decalsAdd), taches qui s'effacent (decalAlpha), mort à l'opposé du tireur (deathFor). Pur : les
// événements viennent de la timeline (champ sang des plans), tout se recalcule depuis eux à chaque temps (même t → même sang ; aucun état).
// Niveau : levelOf(?sang=) de blood.js (0 : aucun sang).
import { burst, deathFor, decalAlpha, decalsAdd, decalsStep, impactDecals, settings, stepParticles } from '../blood.js';
import { acteurPlanA } from './timeline.js';

const PAS = 1 / 30; // pas fixe de la simulation des particules (secondes)
const fini = (v) => typeof v === 'number' && Number.isFinite(v);
const DEG = Math.PI / 180;

// Événements de toute la timeline, en temps global : [{ tg, type, acteur, tireur, plan, t, origine: { x, y }, dir: { x, y }, facing }].
export function evenementsSang(tl) {
  const out = [];
  for (const [i, p] of (tl?.plans ?? []).entries()) {
    for (const e of p.sang ?? []) {
      const cible = acteurPlanA(tl, i, e.acteur, e.t);
      const tireur = acteurPlanA(tl, i, e.tireur, e.t);
      if (!cible || !tireur) continue;
      const dx = cible.position[0] - tireur.position[0];
      const dy = cible.position[1] - tireur.position[1];
      const l = Math.hypot(dx, dy) || 1;
      out.push({ tg: p.debut + e.t, type: e.type, acteur: e.acteur, tireur: e.tireur, plan: i, t: e.t, origine: { x: cible.position[0], y: cible.position[1], floor: 'rdc' }, dir: { x: dx / l, y: dy / l }, facing: cible.cap * DEG });
    }
  }
  return out.sort((a, b) => a.tg - b.tg);
}

// Mort d'un acteur touché (blood.js : il tombe à l'opposé du tireur) ; événement de type « mort ».
export function mortSang(tl, e, cfg) {
  return deathFor(e.facing, e.dir, (tl?.graine ?? 1) + Math.round(e.tg * 100), cfg?.corpses?.deaths);
}

// État du sang au temps global t : { particules: [{ x, y, z, size, shade }], taches: [{ x, y, size, shape, angle, alpha }] }.
export function etatSang(tl, t, cfg, level) {
  const s = settings(cfg, level);
  const vide = { particules: [], taches: [] };
  if (!fini(t) || (s.hit <= 0 && s.kill <= 0)) return vide;
  let decals = [];
  const particules = [];
  const evts = evenementsSang(tl).filter((e) => e.tg <= t);
  for (const [n, e] of evts.entries()) {
    const kind = e.type === 'mort' ? 'kill' : 'hit';
    const graine = (tl.graine ?? 1) * 7919 + n * 101;
    let parts = burst(graine, kind, e.dir, level, cfg, e.origine);
    decals = decalsAdd(decals, impactDecals(graine, kind, e.origine, e.dir, cfg), level, cfg, e.tg, graine + 1);
    // Particules : pas fixe depuis l'événement ; celles qui touchent le sol deviennent des gouttes (comme blood-fx.js).
    const dr = cfg?.decals?.dropSize ?? [1.5, 3.5];
    let temps = e.tg;
    let k = 0;
    while (parts.length && temps + PAS <= t + 1e-9) {
      const r = stepParticles(parts, PAS, cfg);
      temps += PAS;
      parts = r.particles;
      if (r.landed.length) decals = decalsAdd(decals, r.landed.map((q) => ({ ...q, size: dr[0] + (dr[1] - dr[0]) * q.shade, kind: 'goutte' })), level, cfg, temps, graine + 2 + (k += 1));
    }
    for (const q of parts) particules.push({ x: q.x, y: q.y, z: q.z, size: q.size, shade: q.shade });
  }
  decals = decalsStep(decals, t, level, cfg);
  return { particules: particules.slice(-s.maxParticles), taches: decals.map((d) => ({ x: d.x, y: d.y, size: d.size, shape: d.shape, angle: d.angle, alpha: decalAlpha(d, t, level, cfg) })).filter((d) => d.alpha > 0) };
}
