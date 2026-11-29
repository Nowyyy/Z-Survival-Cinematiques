// Lot 14b (partie C) — Poses et gestes des personnages de la cinématique (pur : ni Three.js, ni DOM, ni horloge, ni hasard du navigateur ; arguments
// jamais modifiés ; même entrée → même pose). Docs/ref/cinematique.md §13.2.
// - Poses nommées (data/cinematique/poses.json → poses) : base (animation de la copie, ou « neutre »), héritage (depuis), angles (côté gauche,
//   le droit en miroir sauf s'il est donné), décalages, mains (cinématique inverse vers une cible nommée, un point du personnage ou un point d'un
//   de ses os, puis prise des doigts).
// - Gestes (poses.json → gestes) : clés de poses ou d'angles sur une durée (boucle ou non, additif ou non), bruit décoratif par rng.js (spasme).
// - État d'un acteur de la timeline (geste ou animation de la copie, fondu depuis le mouvement précédent, calques additifs, visage) → pose.
import { createRng, nextFloat } from '../rng.js';
import { CYCLIC, PLAYER_ANIMS, ZOMBIE_ANIMS, addPose, armIK, blendPoses, poseAt, touche } from '../pose-v2.js';
import { jointMatrices } from '../character-parts.js';
import { fusionnerPoses, poseVisage, prise } from './visages.js';

const obj = (v) => (v !== null && typeof v === 'object' && !Array.isArray(v) ? v : {});
const fini = (v) => typeof v === 'number' && Number.isFinite(v);
const vec3 = (v) => Array.isArray(v) && v.length === 3 && v.every(fini);
const borne = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const frac = (x) => x - Math.floor(x);
const douce = (u) => u * u * (3 - 2 * u);
const droit = (id) => (/L$/.test(id) ? `${id.slice(0, -1)}R` : null);
const miroir = (a) => [a[0], -a[1], -a[2]];
const PROFONDEUR = 8;
export const FONDU_DEFAUT = 0.15; // secondes, comme durations.blend de la copie
export const COURBES = Object.freeze(['douce', 'lineaire', 'coupe']);
export const COTES = Object.freeze(['L', 'R']);

// Angles d'une table : côté gauche recopié en miroir à droite, puis les angles du côté droit donnés (ils l'emportent).
export function anglesCotes(table) {
  const out = {};
  const t = obj(table);
  for (const [id, a] of Object.entries(t)) {
    if (!vec3(a)) continue;
    out[id] = [...a];
    const r = droit(id);
    if (r && !(r in t)) out[r] = miroir(a);
  }
  return out;
}

// Pose nommée résolue (héritage compris) : { base, phase, angles, offsets, mains: { L, R } } ; inconnue (ou boucle d'héritage) : null.
export function resoudrePose(poses, nom, profondeur = 0) {
  const p = obj(obj(poses).poses)[nom];
  if (!p || String(nom).startsWith('_') || profondeur > PROFONDEUR) return null;
  const parent = typeof p.depuis === 'string' ? resoudrePose(poses, p.depuis, profondeur + 1) : null;
  if (typeof p.depuis === 'string' && !parent) return null;
  const mains = { ...(parent?.mains ?? {}) };
  for (const c of COTES) if (c in obj(p.mains)) mains[c] = p.mains[c] === null ? null : { ...p.mains[c] };
  return {
    base: typeof p.base === 'string' ? p.base : parent?.base ?? 'neutre',
    phase: fini(p.phase) ? p.phase : parent?.phase ?? 0,
    angles: { ...(parent?.angles ?? {}), ...anglesCotes(p.angles) },
    offsets: { ...(parent?.offsets ?? {}), ...Object.fromEntries(Object.entries(obj(p.offsets)).filter(([, v]) => vec3(v)).map(([k, v]) => [k, [...v]])) },
    mains,
  };
}

// Validation des poses et des gestes (poses.json) contre les os du squelette étendu et les animations de la copie : liste d'erreurs.
export function erreursGestes(poses, joints) {
  const erreurs = [];
  const os = Array.isArray(joints) ? joints : [];
  const anims = ['neutre', ...PLAYER_ANIMS, ...ZOMBIE_ANIMS];
  const p = obj(poses);
  const prises = Object.keys(obj(p.prises));
  for (const [nom, def] of Object.entries(obj(p.poses))) {
    if (nom.startsWith('_')) continue;
    const d = obj(def);
    if (d.depuis !== undefined && !resoudrePose(p, nom)) erreurs.push(`pose ${nom} : héritage introuvable ou en boucle (${d.depuis})`);
    if (d.base !== undefined && !anims.includes(d.base)) erreurs.push(`pose ${nom} : base inconnue (${d.base})`);
    if (d.depuis === undefined && d.base === undefined) erreurs.push(`pose ${nom} : base ou depuis attendu`);
    for (const g of ['angles', 'offsets']) for (const [id, v] of Object.entries(obj(d[g]))) if (!os.includes(id) || !vec3(v)) erreurs.push(`pose ${nom} : ${g}.${id}`);
    for (const [c, m] of Object.entries(obj(d.mains))) {
      if (!COTES.includes(c)) erreurs.push(`pose ${nom} : main ${c}`);
      if (m === null) continue;
      const o = obj(m);
      const cible = typeof o.cible === 'string' || vec3(o.cible) || (os.includes(o.os) && vec3(o.point));
      if (!cible) erreurs.push(`pose ${nom} : main ${c} sans cible`);
      if (o.prise !== undefined && !prises.includes(o.prise)) erreurs.push(`pose ${nom} : prise inconnue (${o.prise})`);
      if (o.decalage !== undefined && !vec3(o.decalage)) erreurs.push(`pose ${nom} : décalage de la main ${c}`);
    }
  }
  for (const [nom, def] of Object.entries(obj(p.objets))) {
    if (nom.startsWith('_')) continue;
    const o = obj(def);
    if (!os.includes(o.os) || !vec3(o.position) || !vec3(o.rotation)) erreurs.push(`objet ${nom} : { os, position, rotation }`);
  }
  for (const [nom, def] of Object.entries(obj(p.gestes))) {
    if (nom.startsWith('_')) continue;
    const g = obj(def);
    if (!fini(g.duree) || g.duree <= 0) erreurs.push(`geste ${nom} : durée`);
    const cles = Array.isArray(g.cles) ? g.cles : [];
    if (cles.length === 0) erreurs.push(`geste ${nom} : clés`);
    let avant = -1;
    for (const [i, k] of cles.entries()) {
      const o = obj(k);
      if (!fini(o.t) || o.t < avant || o.t < 0 || o.t > 1) erreurs.push(`geste ${nom}[${i}] : t de 0 à 1, trié`);
      avant = fini(o.t) ? o.t : avant;
      if (typeof o.pose === 'string' ? !resoudrePose(p, o.pose) : !obj(o.angles) || g.additif !== true) erreurs.push(`geste ${nom}[${i}] : pose connue (ou angles d'un geste additif)`);
      for (const [id, v] of Object.entries(obj(o.angles))) if (!os.includes(id) || !vec3(v)) erreurs.push(`geste ${nom}[${i}] : angles.${id}`);
      if (o.courbe !== undefined && !COURBES.includes(o.courbe)) erreurs.push(`geste ${nom}[${i}] : courbe`);
    }
    const b = g.bruit;
    if (b !== undefined && !(fini(obj(b).amplitude) && fini(obj(b).frequence) && Array.isArray(obj(b).os) && b.os.every((id) => os.includes(id)))) erreurs.push(`geste ${nom} : bruit { amplitude, frequence, os }`);
  }
  return erreurs;
}

// Noms des mouvements de la cinématique (gestes et poses nommées) : pour la validation de la timeline.
export function nomsMouvements(poses) {
  const p = obj(poses);
  return [...Object.keys(obj(p.gestes)), ...Object.keys(obj(p.poses))].filter((n) => !n.startsWith('_'));
}

// Bruit lisse dans [-1, 1] (valeurs tirées par rng.js aux instants entiers, interpolées) : même graine, même x → même valeur.
function bruit(graine, x) {
  const i = Math.floor(x);
  const v = (n) => nextFloat(createRng((Math.imul(graine | 0, 7919) + Math.imul(n | 0, 104729)) >>> 0)).value * 2 - 1;
  return v(i) + (v(i + 1) - v(i)) * douce(x - i);
}

// --- Cinématique inverse des mains ----------------------------------------------------------------------------------------------------
// ctx : { rig (rigOf + rigCorps de la copie : upper, fore), joints (articulations effectives du personnage, squelette étendu), echelles (échelles
// du corps long), cibles: { nom: [x, y, z] } (repère du personnage, unités du personnage) }.
function pointCible(ctx, pose, spec) {
  if (vec3(spec.cible)) return spec.cible;
  if (typeof spec.cible === 'string') return vec3(obj(ctx.cibles)[spec.cible]) ? ctx.cibles[spec.cible] : null;
  if (typeof spec.os === 'string' && vec3(spec.point)) {
    const m = jointMatrices(ctx.joints, { ...pose, scales: { ...obj(ctx.echelles), ...obj(pose.scales) } }, 1)[spec.os];
    if (!m) return null;
    const q = spec.point;
    return [m.m[0] * q[0] + m.m[1] * q[1] + m.m[2] * q[2] + m.t[0], m.m[3] * q[0] + m.m[4] * q[1] + m.m[5] * q[2] + m.t[1], m.m[6] * q[0] + m.m[7] * q[1] + m.m[8] * q[2] + m.t[2]];
  }
  return null;
}
// Bras d'un côté vers un point (repère du personnage) : écrit les angles de l'épaule et du coude dans pose (copie). Renvoie la nouvelle pose.
export function mainVers(ctx, pose, cote, point) {
  if (!vec3(point)) return pose;
  const joints = Array.isArray(ctx.joints) ? ctx.joints : [];
  const m = jointMatrices(joints, { ...pose, scales: { ...obj(ctx.echelles), ...obj(pose.scales) } }, 1).chest;
  const epaule = joints.find((j) => j.id === `shoulder${cote}`);
  if (!m || !epaule) return pose;
  // Repère de la poitrine (rotation pure : sa transposée l'inverse), puis épaule à l'origine.
  const d = [point[0] - m.t[0], point[1] - m.t[1], point[2] - m.t[2]];
  const local = [m.m[0] * d[0] + m.m[3] * d[1] + m.m[6] * d[2], m.m[1] * d[0] + m.m[4] * d[1] + m.m[7] * d[2], m.m[2] * d[0] + m.m[5] * d[1] + m.m[8] * d[2]];
  const v = [local[0] - epaule.offset[0], local[1] - epaule.offset[1], local[2] - epaule.offset[2]];
  const [sh, el] = armIK(obj(ctx.rig).upper ?? 12, obj(ctx.rig).fore ?? 10.8, v);
  return { ...pose, angles: { ...pose.angles, [`shoulder${cote}`]: sh, [`elbow${cote}`]: el } };
}
// Position du poignet d'un côté (repère du personnage) pour une pose : pour les tests et la mesure de la page.
export function poignet(ctx, pose, cote) {
  const m = jointMatrices(ctx.joints, { ...pose, scales: { ...obj(ctx.echelles), ...obj(pose.scales) } }, 1)[`wrist${cote}`];
  return m ? [...m.t] : null;
}

// --- Évaluation -----------------------------------------------------------------------------------------------------------------------
// Animation de la copie au genre de l'animation (même squelette pour les deux genres) ; « touché » : repos ou attente plus le recul additif.
function poseCopie(ctx, anim, phase) {
  if (anim === 'neutre' || typeof anim !== 'string') return { angles: {}, offsets: {}, scales: {} };
  // Genre de l'animation : celui du personnage (ctx.genre) s'il la connaît (marche : les deux genres), sinon l'autre.
  const propre = ctx.genre === 'zombie' ? ZOMBIE_ANIMS : PLAYER_ANIMS;
  const genre = propre.includes(anim) ? (ctx.genre === 'zombie' ? 'zombie' : 'player') : PLAYER_ANIMS.includes(anim) ? 'player' : 'zombie';
  const rig = { ...obj(ctx.rig), kind: genre };
  if (anim === 'touche') {
    const base = poseAt(rig, genre === 'player' ? 'repos' : 'attente', 0, {}, ctx.posesJeu);
    return addPose(base, touche(rig, borne(fini(phase) ? phase : 0, 0, 1), {}, ctx.posesJeu), 1);
  }
  return poseAt(rig, anim, fini(phase) ? phase : 0, {}, ctx.posesJeu);
}

// Pose nommée prête : base de la copie, angles et décalages, puis mains (cibles externes d'abord, points des os ensuite) et prises.
function poseNommeeA(ctx, nom) {
  const r = resoudrePose(ctx.posesCine, nom);
  if (!r) return null;
  let pose = fusionnerPoses(poseCopie(ctx, r.base, r.phase), { angles: r.angles, offsets: r.offsets });
  const ordre = COTES.filter((c) => r.mains[c]).sort((a, b) => (r.mains[a].os ? 1 : 0) - (r.mains[b].os ? 1 : 0));
  for (const c of ordre) {
    const spec = r.mains[c];
    const p = pointCible(ctx, pose, spec);
    const dec = vec3(spec.decalage) ? spec.decalage : [0, 0, 0];
    if (p) pose = mainVers(ctx, pose, c, [p[0] + dec[0], p[1] + dec[1], p[2] + dec[2]]);
    if (spec.prise) {
      const doigts = prise(ctx.posesCine, spec.prise);
      for (const id of ['thumb', 'index', 'digits']) pose.angles[`${id}${c}`] = doigts[`${id}${c}`];
    }
  }
  return pose;
}

// Mains de la clé dominante d'un mouvement au temps donné (geste : clé de début ou de fin du segment selon l'avancée ; pose nommée : la sienne).
export function mainsActives(posesCine, m) {
  const o = obj(m);
  if (typeof o.geste !== 'string') return {};
  const g = obj(obj(posesCine).gestes)[o.geste];
  if (!g) return resoudrePose(posesCine, o.geste)?.mains ?? {};
  const x = fini(o.depuis) ? o.depuis : 0;
  const u = g.boucle === true ? frac(x / g.duree) : borne(x / g.duree, 0, 1);
  let i = 0;
  while (i + 1 < g.cles.length && g.cles[i + 1].t <= u) i += 1;
  const k0 = g.cles[i];
  const k1 = g.cles[Math.min(g.cles.length - 1, i + 1)];
  const k = k1.t > k0.t && (u - k0.t) / (k1.t - k0.t) >= 0.5 ? k1 : k0;
  return typeof k.pose === 'string' ? resoudrePose(posesCine, k.pose)?.mains ?? {} : {};
}

// Pose d'un geste à un temps (secondes depuis son début). graine : hasard décoratif (bruit) ; reduit : bruit nul.
export function poseGeste(ctx, nom, depuis, { graine = 1, reduit = false } = {}) {
  const g = obj(obj(ctx.posesCine).gestes)[nom];
  if (!g) {
    const fixe = poseNommeeA(ctx, nom);
    return fixe ?? { angles: {}, offsets: {}, scales: {} };
  }
  const x = fini(depuis) ? depuis : 0;
  const u = g.boucle === true ? frac(x / g.duree) : borne(x / g.duree, 0, 1);
  const cles = g.cles;
  let i = 0;
  while (i + 1 < cles.length && cles[i + 1].t <= u) i += 1;
  const k0 = cles[i];
  const k1 = cles[Math.min(cles.length - 1, i + 1)];
  const brut = k1.t > k0.t ? (u - k0.t) / (k1.t - k0.t) : 0;
  const c = k1.courbe ?? 'douce';
  const w = c === 'coupe' ? 0 : c === 'lineaire' ? borne(brut, 0, 1) : douce(borne(brut, 0, 1));
  const de = (k) => (typeof k.pose === 'string' ? poseNommeeA(ctx, k.pose) : { angles: anglesCotes(k.angles), offsets: {}, scales: {} });
  let pose = k0 === k1 ? de(k0) : blendPoses(de(k0), de(k1), w);
  const b = g.bruit;
  if (b && !reduit) {
    const angles = { ...pose.angles };
    b.os.forEach((id, n) => {
      const a = angles[id] ?? [0, 0, 0];
      const f = x * b.frequence;
      angles[id] = [a[0] + b.amplitude * bruit(graine + n * 31, f), a[1] + b.amplitude * 0.6 * bruit(graine + n * 31 + 7, f), a[2] + b.amplitude * 0.5 * bruit(graine + n * 31 + 13, f)];
    });
    pose = { ...pose, angles };
  }
  return pose;
}

// Pose d'un mouvement : { geste, depuis } (geste ou pose nommée de la cinématique) ou { pose, phase } (animation de la copie).
export function poseMouvement(ctx, m, options) {
  const o = obj(m);
  if (typeof o.geste === 'string') return poseGeste(ctx, o.geste, o.depuis, options);
  const anim = typeof o.pose === 'string' ? o.pose : 'repos';
  const phase = CYCLIC.includes(anim) ? frac(fini(o.phase) ? o.phase : 0) : borne(fini(o.phase) ? o.phase : 0, 0, 1);
  return poseCopie(ctx, anim, phase);
}

// Pose complète d'un acteur de la timeline (état d'etatA) : mouvement, fondu depuis le précédent, calques additifs, visage. Renvoie
// { pose, peau }. ctx.zombie : le personnage a des yeux de zombie (camarade). options : { graine, reduit }.
export function poseActeur(ctx, acteur, { graine = 1, reduit = false } = {}) {
  const a = obj(acteur);
  const opt = { graine: graine + 977 * (fini(a.cle) ? a.cle : 0), reduit };
  let pose = poseMouvement(ctx, a, opt);
  if (a.precedent && fini(a.fondu) && a.fondu < 1) pose = blendPoses(poseMouvement(ctx, a.precedent, opt), pose, borne(a.fondu, 0, 1));
  for (const c of Array.isArray(a.calques) ? a.calques : []) {
    const poids = fini(c.poids) ? c.poids : 1;
    if (poids !== 0) pose = addPose(pose, poseGeste(ctx, c.geste, c.depuis, opt), poids);
  }
  // Les mains reviennent sur leurs cibles après les fondus et les calques (mélanger deux solutions de cinématique inverse les en écarte).
  if (!a.precedent || !fini(a.fondu) || a.fondu >= 1) {
    const mains = mainsActives(ctx.posesCine, a);
    for (const c of COTES.filter((x) => mains[x]).sort((x, y) => (mains[x].os ? 1 : 0) - (mains[y].os ? 1 : 0))) {
      const spec = mains[c];
      const p = pointCible(ctx, pose, spec);
      const dec = vec3(spec.decalage) ? spec.decalage : [0, 0, 0];
      if (p) pose = mainVers(ctx, pose, c, [p[0] + dec[0], p[1] + dec[1], p[2] + dec[2]]);
    }
  }
  const v = obj(a.visage);
  const visage = poseVisage(ctx.posesCine, { expression: v.expression ?? 'neutre', paupieres: v.paupieres ?? 0, yeux: v.yeux ?? 0, zombie: ctx.zombie === true });
  // Marteau de la réparation (os tool) caché sauf si la pose le montre, comme les animations du joueur de la copie.
  const outil = Number.isFinite(pose.scales?.tool) ? {} : { scales: { tool: 0 } };
  return { pose: fusionnerPoses(pose, outil, visage), peau: v.peau === 'zombie' ? 'zombie' : 'humain' };
}
