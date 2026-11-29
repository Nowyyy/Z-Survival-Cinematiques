// Lot 14b (partie F) — Décor de la cinématique (pur : ni Three.js, ni DOM, ni horloge ; hasard par rng.js ; même entrée → même sortie).
// Docs/ref/cinematique.md §13.6.
// - campagne(graine) : une tuile de bocage vue d'avion (parcelles, haies, bosquets) en triangles à couleur nommée, répétée par la page.
// - crepuscule(t, debut, fin) : avancée du couchant sur le plateau de vol (0 au début du plan 1, 1 à la fin du plan 4).
// - voilesPlan(tl, i) : voiles de brume verticaux d'un plan (caméras basses), placés autour de la cible de sa première caméra.
// - lueurFeu(t, graine) : vacillement de la lumière du feu de l'épave (0,75 à 1,25), lisse.
import { createRng, nextFloat } from '../rng.js';

const fini = (v) => typeof v === 'number' && Number.isFinite(v);
const borne = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const douce = (u) => u * u * (3 - 2 * u);
function tireur(graine) {
  let rng = createRng(graine >>> 0);
  return () => {
    const r = nextFloat(rng);
    rng = r.rng;
    return r.value;
  };
}

export const TUILE_CAMPAGNE = 6000; // côté d'une tuile (unités du plateau de vol : 35 par mètre, soit 171 m)
export const COULEURS_CAMPAGNE = Object.freeze(['--cine-champ-1', '--cine-champ-2', '--cine-champ-3', '--cine-champ-4', '--cine-haie']);

// Tuile de bocage centrée sur l'origine (x, z au sol ; y en haut, repère de Three.js de la page) : { triangles: [{ p: [[x,y,z]×3], couleur }] }.
// options : { parcelles (par côté), haie: { hauteur, epaisseur, part (part des bords plantés) }, bosquets (nombre) }.
export function campagne(graine = 1942, { parcelles = 6, haie = { hauteur: 90, epaisseur: 45, part: 0.7 }, bosquets = 10 } = {}) {
  const tirer = tireur(graine * 131 + 7);
  const T = TUILE_CAMPAGNE;
  const n = Math.max(2, Math.min(12, Math.floor(parcelles)));
  const pas = T / n;
  const tris = [];
  const quad = (a, b, c, d, couleur) => {
    tris.push({ p: [a, b, c], couleur }, { p: [a, c, d], couleur });
  };
  // Grille légèrement déformée (sommets intérieurs déplacés), bords de la tuile droits pour que les tuiles se raccordent.
  const sommet = [];
  for (let i = 0; i <= n; i += 1) {
    sommet[i] = [];
    for (let j = 0; j <= n; j += 1) {
      const bord = i === 0 || j === 0 || i === n || j === n;
      sommet[i][j] = [-T / 2 + i * pas + (bord ? 0 : (tirer() - 0.5) * pas * 0.35), 0, -T / 2 + j * pas + (bord ? 0 : (tirer() - 0.5) * pas * 0.35)];
    }
  }
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < n; j += 1) {
      const c = COULEURS_CAMPAGNE[Math.floor(tirer() * 4)];
      quad(sommet[i][j], sommet[i][j + 1], sommet[i + 1][j + 1], sommet[i + 1][j], c);
    }
  }
  // Haies : prismes bas le long d'une partie des bords des parcelles.
  const h = haie.hauteur;
  const e = haie.epaisseur / 2;
  const prisme = (a, b) => {
    const dx = b[0] - a[0];
    const dz = b[2] - a[2];
    const l = Math.hypot(dx, dz) || 1;
    const nx = (-dz / l) * e;
    const nz = (dx / l) * e;
    const A = [a[0] + nx, 0, a[2] + nz];
    const B = [b[0] + nx, 0, b[2] + nz];
    const C = [b[0] - nx, 0, b[2] - nz];
    const D = [a[0] - nx, 0, a[2] - nz];
    const haut = (p, k) => [p[0] - nx * k, h, p[2] - nz * k];
    quad(A, B, haut(B, 1), haut(A, 1), '--cine-haie');
    quad(C, D, haut(D, -1), haut(C, -1), '--cine-haie');
  };
  for (let i = 0; i <= n; i += 1) {
    for (let j = 0; j < n; j += 1) {
      if (tirer() < haie.part) prisme(sommet[i][j], sommet[i][j + 1]);
      if (tirer() < haie.part) prisme(sommet[j][i], sommet[j + 1][i]);
    }
  }
  // Bosquets : houppiers arrondis (anneau de pied, anneau large à mi-hauteur, sommet ; quatre côtés), groupés par trois.
  for (let b = 0; b < bosquets; b += 1) {
    const cx = (tirer() - 0.5) * T * 0.9;
    const cz = (tirer() - 0.5) * T * 0.9;
    for (let k = 0; k < 3; k += 1) {
      const x = cx + (tirer() - 0.5) * 300;
      const z = cz + (tirer() - 0.5) * 300;
      const r = 120 + tirer() * 90;
      const haut = 200 + tirer() * 120;
      const anneau = (rr, y, a0) => [0, 1, 2, 3].map((q) => [x + Math.cos(a0 + (q * Math.PI) / 2) * rr, y, z + Math.sin(a0 + (q * Math.PI) / 2) * rr]);
      const a0 = tirer() * Math.PI;
      const pied = anneau(r * 0.45, 0, a0);
      const milieu = anneau(r, haut * 0.45, a0 + Math.PI / 4);
      const top = [x, haut, z];
      for (let q = 0; q < 4; q += 1) {
        const q1 = (q + 1) % 4;
        quad(pied[q], pied[q1], milieu[q1], milieu[q], '--cine-haie');
        tris.push({ p: [milieu[q], milieu[q1], top], couleur: '--cine-haie' });
      }
    }
  }
  return { cote: T, triangles: tris };
}

// Avancée du couchant (0 → 1) au temps global t entre debut et fin (adoucie).
export function crepuscule(t, debut, fin) {
  if (!fini(t) || !fini(debut) || !fini(fin) || fin <= debut) return 0;
  return douce(borne((t - debut) / (fin - debut), 0, 1));
}

// Voiles d'un plan : [{ x, y, h (pied), largeur, hauteur, opacite, phase }] (repère de la timeline). plan.voiles : { nombre, distance: [min, max]
// (de la caméra), hauteur, largeur, opacite } ; aucun voile si le plan n'en demande pas.
export function voilesPlan(tl, i) {
  const plan = tl?.plans?.[i];
  const v = plan?.voiles;
  if (!v || !plan.cameras?.length) return [];
  const cam = plan.cameras[0];
  const tirer = tireur(((tl.graine ?? 1) * 977 + i * 61) >>> 0);
  const dx = cam.cible[0] - cam.position[0];
  const dy = cam.cible[1] - cam.position[1];
  const base = Math.atan2(dy, dx);
  const out = [];
  for (let k = 0; k < Math.min(16, v.nombre); k += 1) {
    // Dans un cône de 70° autour de l'axe de la caméra, entre les distances données.
    const a = base + (tirer() - 0.5) * 1.2;
    const d = v.distance[0] + tirer() * (v.distance[1] - v.distance[0]);
    out.push({ x: cam.position[0] + Math.cos(a) * d, y: cam.position[1] + Math.sin(a) * d, h: 0, largeur: v.largeur * (0.7 + 0.6 * tirer()), hauteur: v.hauteur * (0.8 + 0.4 * tirer()), opacite: v.opacite * (0.6 + 0.4 * tirer()), phase: tirer() * 10 });
  }
  return out;
}

// Vacillement de la lueur du feu au temps t (secondes) : valeurs tirées par rng.js aux instants du pas (1/12 s), interpolées.
export function lueurFeu(t, graine = 1) {
  const x = (fini(t) ? t : 0) * 12;
  const i = Math.floor(x);
  const v = (n) => nextFloat(createRng((Math.imul(graine | 0, 7919) + Math.imul(n | 0, 104729)) >>> 0)).value;
  return 0.75 + 0.5 * (v(i) + (v(i + 1) - v(i)) * douce(x - i));
}
