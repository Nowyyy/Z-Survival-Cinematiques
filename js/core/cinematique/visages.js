// Lot 14b (partie B) — Visages et mains des personnages de la cinématique (pur : ni Three.js, ni DOM, ni horloge, ni hasard ; arguments jamais
// modifiés). Docs/ref/cinematique.md §13.
// - Squelette étendu « cine-v2 » (data/cinematique/poses.json) : squelette v2 de la copie (data/game/poses-v2.json) plus les os du visage
//   (mâchoire, yeux humains et de zombie, paupières, sourcils) et des mains en 3 blocs ; construit en mémoire, la copie n'est jamais modifiée.
// - Variantes de visage A, B, C (data/cinematique/visages.json) et visage minimal du niveau normal, ajoutées aux pièces d'une variante du kit.
// - Fichier de choix (data/cinematique/visages-choix.json) : absent ou invalide → A.
// - Pose du visage (expression, paupières, yeux humain → zombie), prises des mains et transition des yeux de la planche (même t → même état).
import { PART_KINDS, expandParts, partTriangles } from '../character-parts.js';

export const VARIANTES_VISAGE = Object.freeze(['A', 'B', 'C']);
export const NIVEAUX_VISAGE = Object.freeze(['gros-plan', 'normal']);
export const BUDGET_GROS_PLAN = 3000; // triangles d'un personnage en gros plan (fiche §13.3)
const obj = (v) => (v !== null && typeof v === 'object' && !Array.isArray(v) ? v : {});
const fini = (v) => typeof v === 'number' && Number.isFinite(v);
const vec3 = (v) => Array.isArray(v) && v.length === 3 && v.every(fini);
const borne = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const copie = (v) => JSON.parse(JSON.stringify(v));
const ID = /^[A-Za-z][A-Za-z0-9-]{0,31}$/;
const MATIERES = ['body', 'glow'];
// Côté droit d'un os gauche (même règle que mirrorJoint de character-parts.js).
const droit = (id) => (/L$/.test(id) ? `${id.slice(0, -1)}R` : null);

// Visage retenu : { visage: 'A' | 'B' | 'C' } ; toute autre entrée → 'A'.
export function lireChoixVisage(json) {
  const v = obj(json).visage;
  return VARIANTES_VISAGE.includes(v) ? v : 'A';
}

// --- Squelette étendu et données des poses ----------------------------------------------------------------------------------------------
// skeletons : poses-v2.json → skeletons ; poses : data/cinematique/poses.json (validées). Renvoie une copie des squelettes avec le squelette étendu.
export function squeletteCine(skeletons, poses) {
  const sq = obj(obj(poses).squelette);
  const base = obj(obj(skeletons)[sq.base]);
  const joints = Array.isArray(base.joints) ? base.joints : [];
  const ajouts = Array.isArray(sq.ajouts) ? sq.ajouts : [];
  return { ...copie(obj(skeletons)), [sq.id]: { ...copie(base), joints: [...copie(joints), ...ajouts.map((j) => ({ id: j.id, parent: j.parent, offset: [...j.offset] }))] } };
}

// Validation de data/cinematique/poses.json contre les squelettes de la copie : { ok, erreurs, valeur } (jamais d'exception).
export function validerPoses(json, skeletons) {
  const erreurs = [];
  const j = obj(json);
  if (j.schema !== 1) erreurs.push('schema 1 attendu');
  const sq = obj(j.squelette);
  const base = obj(obj(skeletons)[sq.base]);
  if (!Array.isArray(base.joints)) erreurs.push(`squelette de base inconnu (${sq.base})`);
  if (typeof sq.id !== 'string' || !ID.test(sq.id) || sq.id === sq.base) erreurs.push('identifiant du squelette étendu');
  const connus = (Array.isArray(base.joints) ? base.joints : []).map((x) => x.id);
  const ajouts = Array.isArray(sq.ajouts) ? sq.ajouts : [];
  if (ajouts.length === 0) erreurs.push('aucun os ajouté');
  for (const [i, a] of ajouts.entries()) {
    const o = obj(a);
    if (typeof o.id !== 'string' || !ID.test(o.id) || connus.includes(o.id)) erreurs.push(`ajout ${i} : identifiant (${o.id})`);
    else if (!connus.includes(o.parent)) erreurs.push(`ajout ${o.id} : parent inconnu ou placé après (${o.parent})`);
    else if (!vec3(o.offset)) erreurs.push(`ajout ${o.id} : décalage`);
    connus.push(o.id);
  }
  const ajoutes = ajouts.map((a) => obj(a).id);
  const angles = (nom, table, groupe, vide = false) => {
    if (Object.keys(obj(table)).length === 0 && !vide) erreurs.push(`${nom} : vide`);
    for (const [os, v] of Object.entries(obj(table))) {
      if (!obj(j.groupes)[groupe]?.includes(os) || !ajoutes.includes(os)) erreurs.push(`${nom} : os ${os} hors du groupe ${groupe}`);
      if (droit(os) && !/L$/.test(os)) erreurs.push(`${nom} : ${os} (côté gauche seulement)`);
      if (!vec3(v)) erreurs.push(`${nom} : angles de ${os}`);
    }
  };
  for (const g of ['visage', 'mains']) if (!Array.isArray(obj(j.groupes)[g])) erreurs.push(`groupe ${g}`);
  if (!obj(j.prises).ouverte) erreurs.push('prise « ouverte » absente');
  for (const [nom, p] of Object.entries(obj(j.prises))) angles(`prise ${nom}`, p, 'mains');
  if (!obj(j.expressions).neutre) erreurs.push('expression « neutre » absente');
  for (const [nom, p] of Object.entries(obj(j.expressions))) angles(`expression ${nom}`, p, 'visage', nom === 'neutre');
  // Poses et gestes : validés par erreursGestes (poses.js), qui connaît l'héritage et les animations de la copie.
  if (!fini(j.paupiereFermee)) erreurs.push('paupiereFermee');
  const tr = obj(j.transitionYeux);
  const plage = (k) => Array.isArray(tr[k]) && tr[k].length === 2 && tr[k].every(fini) && tr[k][0] <= tr[k][1];
  if (!fini(tr.duree) || !fini(tr.spasme) || !fini(tr.paupieresZombie) || !['fermeture', 'yeux', 'ouverture'].every(plage)) erreurs.push('transitionYeux');
  return { ok: erreurs.length === 0, erreurs, valeur: erreurs.length === 0 ? copie(j) : null };
}

// --- Pièces des visages ------------------------------------------------------------------------------------------------------------------
// Validation de data/cinematique/visages.json : os connus du squelette étendu (liste d'identifiants), types de pièces du kit, palettes nommées.
export function validerVisages(json, joints) {
  const erreurs = [];
  const j = obj(json);
  const os = Array.isArray(joints) ? joints : [];
  if (j.schema !== 1) erreurs.push('schema 1 attendu');
  const piece = (ou, p) => {
    const o = obj(p);
    if (typeof o.id !== 'string' || !ID.test(o.id)) erreurs.push(`${ou} : identifiant`);
    if (!os.includes(o.joint)) erreurs.push(`${ou} ${o.id} : os inconnu (${o.joint})`);
    if (!PART_KINDS.includes(o.kind)) erreurs.push(`${ou} ${o.id} : type (${o.kind})`);
    if (!vec3(o.offset) || ('rotation' in o && !vec3(o.rotation))) erreurs.push(`${ou} ${o.id} : décalage ou rotation`);
    if (typeof o.palette !== 'string' || o.palette === '') erreurs.push(`${ou} ${o.id} : palette`);
    if ('material' in o && !MATIERES.includes(o.material)) erreurs.push(`${ou} ${o.id} : matière`);
    if (o.mirror === true && !droit(o.joint)) erreurs.push(`${ou} ${o.id} : miroir sur un os sans côté`);
    if (Object.values(obj(o.dims)).some((v) => !fini(v) || v <= 0)) erreurs.push(`${ou} ${o.id} : dimensions`);
  };
  const liste = (ou, l) => {
    if (!Array.isArray(l)) erreurs.push(`${ou} : liste attendue`);
    else l.forEach((p, i) => piece(`${ou}[${i}]`, p));
  };
  for (const n of NIVEAUX_VISAGE) {
    const c = obj(obj(j.commun)[n]);
    if (!Array.isArray(c.retire)) erreurs.push(`commun.${n}.retire`);
    liste(`commun.${n}.pieces`, c.pieces);
  }
  for (const v of VARIANTES_VISAGE) for (const g of ['humain', 'zombie']) liste(`variantes.${v}.${g}`, obj(obj(j.variantes)[v])[g]);
  for (const g of ['humain', 'zombie']) liste(`normal.${g}`, obj(j.normal)[g]);
  if (Object.keys(obj(j.palette)).length === 0) erreurs.push('palette');
  return { ok: erreurs.length === 0, erreurs, valeur: erreurs.length === 0 ? copie(j) : null };
}

// Pièces du visage d'un personnage : variante (A, B, C ; inconnue : A) au gros plan, visage minimal au niveau normal ; zombie : pièces des os
// de zombie en plus (camarade) ; sang false : pièces sang: true remplacées par leur palette sansSang, ou retirées.
export function piecesVisage(visages, { variante = 'A', niveau = 'gros-plan', zombie = false, sang = true } = {}) {
  const v = obj(visages);
  const src = niveau === 'normal' ? obj(v.normal) : obj(obj(v.variantes)[VARIANTES_VISAGE.includes(variante) ? variante : 'A']);
  const parts = [...(src.humain ?? []), ...(zombie ? src.zombie ?? [] : [])];
  return appliquerSang(parts, sang);
}
// Pièces marquées sang: true : gardées (sang permis), sinon remplacées par leur palette sansSang, ou retirées (copies).
export function appliquerSang(parts, sang) {
  const out = [];
  for (const p of parts) {
    if (p.sang === true && !sang) {
      if (typeof p.sansSang === 'string') out.push({ ...copie(p), palette: p.sansSang, sang: false });
      continue;
    }
    out.push(copie(p));
  }
  return out;
}

// Variante du kit avec son visage : base (variante résolue d'époque), visages validés ; options : id, variante, niveau, zombie, sang, squelette
// (identifiant du squelette étendu). La palette du visage complète celle de la variante sans la remplacer.
export function varianteVisage(base, visages, { id, variante = 'A', niveau = 'gros-plan', zombie = false, sang = true, squelette = 'cine-v2' } = {}) {
  const b = obj(base);
  const v = obj(visages);
  const n = NIVEAUX_VISAGE.includes(niveau) ? niveau : 'gros-plan';
  const commun = obj(obj(v.commun)[n]);
  const retire = new Set(Array.isArray(commun.retire) ? commun.retire : []);
  const parts = [
    ...(Array.isArray(b.parts) ? b.parts : []).filter((p) => !retire.has(p.id)).map(copie),
    ...appliquerSang(Array.isArray(commun.pieces) ? commun.pieces : [], sang),
    ...piecesVisage(v, { variante, niveau: n, zombie, sang }),
  ];
  return { ...copie(b), id: String(id ?? `${b.id}-${n}-${variante}`), skeleton: squelette, parts, palette: { ...copie(obj(v.palette)), ...copie(obj(b.palette)) }, cine: { variante: VARIANTES_VISAGE.includes(variante) ? variante : 'A', niveau: n, zombie: zombie === true } };
}

// Triangles d'une variante pour une tenue (indice) : pièces portées par cette tenue, miroirs compris (coût exact du kit).
export function trianglesVariante(variant, outfit = 0) {
  const parts = (Array.isArray(obj(variant).parts) ? variant.parts : []).filter((p) => !Array.isArray(p.outfits) || p.outfits.includes(outfit));
  return expandParts({ parts }).reduce((s, p) => s + partTriangles(p), 0);
}

// --- Poses du visage et des mains -----------------------------------------------------------------------------------------------------
const miroir = (a) => [a[0], -a[1], -a[2]];
function cotes(table) {
  const out = {};
  for (const [id, a] of Object.entries(obj(table))) {
    out[id] = [...a];
    const r = droit(id);
    if (r) out[r] = miroir(a);
  }
  return out;
}

// Angles des 3 blocs des deux mains pour une prise (inconnue : ouverte).
export function prise(poses, nom) {
  const p = obj(obj(poses).prises);
  return cotes(p[nom] ?? p.ouverte);
}

// Pose fixe nommée (poses.json → poses) : { base (animation de la copie), angles (côté gauche et miroir) } ; inconnue : null.
export function poseNommee(poses, nom) {
  const p = obj(obj(poses).poses)[nom];
  if (!p || String(nom).startsWith('_')) return null;
  return { base: p.base, angles: cotes(p.angles) };
}

// Pose du visage : { angles, scales } des os du visage. etat : { expression (neutre, douleur, effort, zombie ; inconnue : neutre), paupieres
// (0 ouvertes, 1 closes), yeux (0 humains, 1 zombie), zombie (le personnage a des yeux de zombie : sinon, yeux humains toujours) }.
export function poseVisage(poses, { expression = 'neutre', paupieres = 0, yeux = 0, zombie = false } = {}) {
  const p = obj(poses);
  const ex = obj(p.expressions);
  const angles = cotes(ex[expression] ?? ex.neutre);
  const ferme = borne(fini(paupieres) ? paupieres : 0, 0, 1) * (fini(p.paupiereFermee) ? p.paupiereFermee : 1.1);
  angles.lidL = [ferme, 0, 0];
  angles.lidR = [ferme, 0, 0];
  const k = zombie ? borne(fini(yeux) ? yeux : 0, 0, 1) : 0;
  const humain = 1 - k;
  // Paupières ouvertes : cachées (échelle 0), comme les avatars du menu qui n'en ont pas ; elles paraissent dès qu'elles se ferment.
  const lid = ferme > 0 ? 1 : 0;
  return { angles, scales: { eyeL: humain, eyeR: humain, eyeZL: k, eyeZR: k, zombie: k, lidL: lid, lidR: lid } };
}

const lisse = (t) => t * t * (3 - 2 * t);
const rampe = ([a, b], t) => (b > a ? lisse(borne((t - a) / (b - a), 0, 1)) : t >= b ? 1 : 0);
// Transition des yeux humain → zombie (planche, repère du plan 3) au temps t (secondes depuis le début) : { peau ('humain' | 'zombie'), yeux,
// paupieres, expression, fini }. Mouvement réduit : coupe franche au spasme (état humain ouvert avant, état zombie final après).
export function etatTransition(poses, t, { reduit = false } = {}) {
  const tr = obj(obj(poses).transitionYeux);
  const x = fini(t) ? t : 0;
  const spasme = fini(tr.spasme) ? tr.spasme : 1;
  const apres = x >= spasme;
  const zPaup = fini(tr.paupieresZombie) ? tr.paupieresZombie : 0;
  const finale = { peau: 'zombie', yeux: 1, paupieres: zPaup, expression: 'zombie' };
  if (reduit) return apres ? { ...finale, fini: x >= tr.duree } : { peau: 'humain', yeux: 0, paupieres: 0, expression: 'douleur', fini: false };
  const fermeture = rampe(tr.fermeture ?? [0, 0], x);
  const ouverture = rampe(tr.ouverture ?? [spasme, spasme], x);
  const paupieres = apres ? zPaup + (1 - ouverture) * (1 - zPaup) : fermeture;
  return { peau: apres ? 'zombie' : 'humain', yeux: rampe(tr.yeux ?? [spasme, spasme], x), paupieres, expression: apres ? 'zombie' : 'douleur', fini: x >= tr.duree };
}

// Fusion de poses { angles, offsets, scales } : les suivantes remplacent les articulations qu'elles donnent (nouvel objet).
export function fusionnerPoses(...poses) {
  const out = { angles: {}, offsets: {}, scales: {} };
  for (const p of poses) {
    const o = obj(p);
    for (const g of ['angles', 'offsets']) for (const [id, v] of Object.entries(obj(o[g]))) if (Array.isArray(v)) out[g][id] = [...v];
    for (const [id, v] of Object.entries(obj(o.scales))) if (fini(v)) out.scales[id] = v;
  }
  return out;
}

// --- Bascule gros plan / normal (§13.3) -----------------------------------------------------------------------------------------------
export const SEUIL_GROS_PLAN = 0.05; // part de la hauteur de l'image occupée par la tête
export const MAX_GROS_PLANS = 2;
// Part de la hauteur de l'image occupée par une tête (rayon en unités) vue par la caméra { position, cible, focale } (timeline : [x, y, h]).
export function fractionTete(camera, tete, rayon = 4.9) {
  const c = obj(camera);
  if (!vec3(c.position) || !vec3(c.cible) || !vec3(tete) || !fini(c.focale)) return 0;
  const dir = [c.cible[0] - c.position[0], c.cible[1] - c.position[1], c.cible[2] - c.position[2]];
  const n = Math.hypot(dir[0], dir[1], dir[2]) || 1;
  const d = ((tete[0] - c.position[0]) * dir[0] + (tete[1] - c.position[1]) * dir[1] + (tete[2] - c.position[2]) * dir[2]) / n;
  if (d <= 1) return 0;
  // Champ vertical 2·atan(12 / focale) : demi-hauteur visible à la distance d = d · 12 / focale.
  return rayon / ((d * 12) / c.focale);
}
// Niveau de chaque personnage : gros plan pour les MAX_GROS_PLANS plus grandes têtes au-dessus du seuil, normal sinon. fractions : { id: part }.
export function choisirNiveaux(fractions, { seuil = SEUIL_GROS_PLAN, max = MAX_GROS_PLANS } = {}) {
  const liste = Object.entries(obj(fractions)).filter(([, f]) => fini(f)).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
  return Object.fromEntries(liste.map(([id, f], i) => [id, f >= seuil && i < max ? 'gros-plan' : 'normal']));
}
