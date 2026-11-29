// Lot 14b (partie B) — Personnages de la cinématique (pur ; arguments jamais modifiés ; Docs/ref/cinematique.md §13.4) : pilote et camarade
// construits à partir des variantes d'époque de la copie (slotsWithEpoch de persos-variants.js), avec leur visage (visages.js) et le squelette
// étendu. Le camarade : recette epoque-C sur un squelette de genre zombie (emplacement marcheur), bandage taché, tenues « humain » et « zombie ».
import { SUFFIXE_SIMPLE } from '../persos-variants.js';
import { avecLampeCoudee } from '../lampe-coudee.js';
import { appliquerSang, varianteVisage } from './visages.js';

export const PERSOS_CINE = Object.freeze(['pilote', 'camarade']);
export const NIVEAUX_PERSO = Object.freeze(['gros-plan', 'riche', 'simple']); // gros plan : base riche ; riche (Élevé) et simple (Faible, Moyen) : visage minimal
const obj = (v) => (v !== null && typeof v === 'object' && !Array.isArray(v) ? v : {});
const copie = (v) => JSON.parse(JSON.stringify(v));

// Validation de data/cinematique/persos.json contre les emplacements (avec variantes d'époque) de la copie : { ok, erreurs, valeur }.
export function validerPersos(json, slots) {
  const erreurs = [];
  const j = obj(json);
  if (j.schema !== 1) erreurs.push('schema 1 attendu');
  const sl = Array.isArray(slots) ? slots : [];
  const variante = (slot, id) => sl.find((s) => s.id === slot)?.variants?.find((v) => v.id === id);
  for (const id of PERSOS_CINE) {
    const p = obj(obj(j.persos)[id]);
    const d = obj(p.depuis);
    if (!variante(d.emplacement, d.recette) || !variante(d.emplacement, `${d.recette}${SUFFIXE_SIMPLE}`)) erreurs.push(`${id} : recette inconnue (${d.emplacement}/${d.recette})`);
    if (p.emplacement !== undefined && !sl.some((s) => s.id === p.emplacement)) erreurs.push(`${id} : emplacement inconnu (${p.emplacement})`);
    for (const n of Array.isArray(p.pieces) ? p.pieces : []) if (!Array.isArray(obj(j.pieces)[n])) erreurs.push(`${id} : pièce inconnue (${n})`);
    if (p.tenues !== undefined && (!Array.isArray(p.tenues) || p.tenues.length === 0 || p.tenues.some((t) => typeof obj(t).id !== 'string'))) erreurs.push(`${id} : tenues`);
  }
  const cam = obj(obj(j.persos).camarade);
  const base = variante(obj(cam.depuis).emplacement, obj(cam.depuis).recette);
  if (base && !base.outfits?.some((o) => o.id === cam.tenueDepart)) erreurs.push(`camarade : tenue de départ inconnue (${cam.tenueDepart})`);
  return { ok: erreurs.length === 0, erreurs, valeur: erreurs.length === 0 ? copie(j) : null };
}

// Variante d'un personnage de la cinématique. options : { slots (emplacements avec variantes d'époque), persos (validés), visages (validés),
// id (pilote | camarade), niveau (gros-plan | riche | simple), variante (A, B, C), sang, squelette }. Renvoie { emplacement, variante }.
export function variantePerso({ slots, persos, visages, id, niveau = 'gros-plan', variante = 'A', sang = true, squelette = 'cine-v2' }) {
  const sl = Array.isArray(slots) ? slots : [];
  const p = obj(obj(obj(persos).persos)[id]);
  const d = obj(p.depuis);
  const simple = niveau === 'simple';
  const trouver = (slot, vid) => sl.find((s) => s.id === slot)?.variants?.find((v) => v.id === vid) ?? null;
  let base = trouver(d.emplacement, `${d.recette}${simple ? SUFFIXE_SIMPLE : ''}`);
  if (!base) return null;
  base = copie(base);
  if (p.lampe === true) base = avecLampeCoudee(base);
  const emplacement = typeof p.emplacement === 'string' ? p.emplacement : d.emplacement;
  if (p.genre === 'zombie') {
    // Genre zombie : posture, style et contacts du marcheur (riche, ou A au niveau simple) ; armes du joueur retirées ; bandage ; tenues propres.
    const zombie = trouver(emplacement, simple ? 'A' : 'riche') ?? {};
    const retire = new Set(Array.isArray(p.retire) ? p.retire : []);
    const pieces = appliquerSang((Array.isArray(p.pieces) ? p.pieces : []).flatMap((n) => copie(obj(persos).pieces?.[n] ?? [])), sang);
    const depart = (base.outfits ?? []).find((o) => o.id === p.tenueDepart) ?? base.outfits?.[0] ?? { palette: {} };
    base = {
      ...base,
      kind: 'zombie',
      posture: copie(zombie.posture ?? {}),
      style: zombie.style ?? 'A',
      contacts: copie(zombie.contacts ?? []),
      parts: [...base.parts.filter((x) => !retire.has(x.id)), ...pieces],
      palette: { ...base.palette, ...copie(obj(p.palette)) },
      outfits: (Array.isArray(p.tenues) ? p.tenues : []).map((t) => ({ id: t.id, label: t.id, palette: { ...copie(obj(depart.palette)), ...copie(obj(t.palette)) } })),
    };
  }
  const v = varianteVisage(base, visages, { id: `cine-${id}-${niveau}-${variante}`, variante, niveau: niveau === 'gros-plan' ? 'gros-plan' : 'normal', zombie: p.genre === 'zombie', sang, squelette });
  return { emplacement, variante: v };
}

// Emplacements avec des variantes ajoutées (copies ; liste [{ emplacement, variante }]) : pour createV2Kit (options.characters.slots).
export function ajouterVariantes(slots, liste) {
  return (Array.isArray(slots) ? slots : []).map((s) => {
    const plus = (Array.isArray(liste) ? liste : []).filter((x) => x && x.emplacement === s.id).map((x) => x.variante);
    return plus.length ? { ...s, variants: [...s.variants, ...plus] } : s;
  });
}

// Indice de tenue d'une variante par identifiant (inconnu : 0).
export function indiceTenue(variant, id) {
  return Math.max(0, (obj(variant).outfits ?? []).findIndex((o) => o.id === id));
}
