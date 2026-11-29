// Lot 14b (parties B et C) — Personnages de la cinématique dans la page (planche des visages et cinématique) : chargement et validation des
// données (data/cinematique/poses.json, visages.json, persos.json, visages-choix.json, plus la copie du jeu), kits v2 de la copie (createV2Kit,
// jamais modifié) avec les variantes de js/core/cinematique/persos.js et le squelette étendu, atlas de 256 px par tuile au gros plan, yeux de
// zombie en --perso-yeux, peau changée par la tenue, poseur d'os (poseur.js). Docs/ref/cinematique.md §13.
import * as THREE from 'three';
import { createV2Kit } from '../game/character-v2.js';
import { slotsWithEpoch } from '../core/persos-variants.js';
import { rigOf } from '../core/pose-v2.js';
import { jointsOf } from '../core/character-parts.js';
import { echellesCorps, lireCorps, rigCorps } from '../core/gabarit.js';
import { createPersoTexture, persoSpec } from '../core/texgen-persos.js';
import { lireChoixVisage, squeletteCine, validerPoses, validerVisages } from '../core/cinematique/visages.js';
import { ajouterVariantes, indiceTenue, validerPersos, variantePerso } from '../core/cinematique/persos.js';
import { erreursGestes } from '../core/cinematique/poses.js';
import { creerPoseur } from './poseur.js';

const json = (chemin) => fetch(chemin).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`${chemin} : ${r.status}`))));
const jsonFacultatif = (chemin) => fetch(chemin).then((r) => (r.ok ? r.json() : null)).catch(() => null);

// Données validées : { characters, posesJeu, epoque, zombieIds, posesCine, skeletons, idSquelette, visages, persos, slotsEpoque, choix, corps }.
export async function chargerDonneesCine() {
  const [characters, posesJeu, epoque, zombieVariants, posesBrut, visagesBrut, persosBrut, choixBrut] = await Promise.all([
    json('data/game/characters-v2.json'), json('data/game/poses-v2.json'), json('data/game/persos-epoque.json'), json('data/game/zombie-variants.json'),
    json('data/cinematique/poses.json'), json('data/cinematique/visages.json'), json('data/cinematique/persos.json'), jsonFacultatif('data/cinematique/visages-choix.json'),
  ]);
  const vp = validerPoses(posesBrut, posesJeu.skeletons);
  if (!vp.ok) throw new Error(vp.erreurs.slice(0, 3).join(' ; '));
  const posesCine = vp.valeur;
  const skeletons = squeletteCine(posesJeu.skeletons, posesCine);
  const idSquelette = posesCine.squelette.id;
  const os = skeletons[idSquelette].joints.map((j) => j.id);
  const eg = erreursGestes(posesCine, os);
  if (eg.length) throw new Error(eg.slice(0, 3).join(' ; '));
  const vv = validerVisages(visagesBrut, os);
  if (!vv.ok) throw new Error(vv.erreurs.slice(0, 3).join(' ; '));
  const slotsEpoque = slotsWithEpoch(characters.slots, epoque);
  const vpe = validerPersos(persosBrut, slotsEpoque);
  if (!vpe.ok) throw new Error(vpe.erreurs.slice(0, 3).join(' ; '));
  return {
    characters, posesJeu, epoque, zombieIds: zombieVariants.zombie.variants.map((v) => v.id), posesCine, skeletons, idSquelette,
    visages: vv.valeur, persos: vpe.valeur, slotsEpoque, choix: lireChoixVisage(choixBrut), corps: lireCorps(characters.corps),
  };
}

// Usine de personnages. options : { donnees, lookup, palette, variantes: [{ id, niveau, variante }] (variantes à construire), sang, seed, sill }.
// instance(id, niveau, variante, { pistolet }) : nouvel exemplaire { cle, id, niveau, variante, perso, root, poseur, rig, joints, ctx, zombie,
// peau(quelle), habiller(), triangles() }. kit(pistolet) : kit v2 (aussi pour les zombies du jeu).
export function creerUsine({ donnees: D, lookup, palette, variantes, sang = true, seed = 1, sill = 16 }) {
  const construites = new Map();
  for (const v of variantes) {
    const cle = `${v.id}:${v.niveau}:${v.variante}`;
    if (!construites.has(cle)) construites.set(cle, variantePerso({ slots: D.slotsEpoque, persos: D.persos, visages: D.visages, id: v.id, niveau: v.niveau, variante: v.variante, sang, squelette: D.idSquelette }));
  }
  const slots = ajouterVariantes(D.slotsEpoque, [...construites.values()]);
  const characters = { ...D.characters, slots };
  const kits = new Map();
  const kit = (pistolet = false) => {
    if (!kits.has(pistolet)) kits.set(pistolet, createV2Kit({ characters, poses: { ...D.posesJeu, skeletons: D.skeletons }, lookup, hit: palette.hit, zombieIds: D.zombieIds, seed, wear: () => 0, sill, sansPistolet: !pistolet }));
    return kits.get(pistolet);
  };
  const couleur = (jeton) => {
    const rgb = lookup(jeton) ?? [128, 128, 128];
    return new THREE.Color().setRGB(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255, THREE.SRGBColorSpace);
  };
  const matYeux = new THREE.MeshBasicMaterial({ color: couleur('--perso-yeux') });
  const sangRgb = [lookup('--sang-frais'), lookup('--sang-sec')];
  const textures = new Map();
  const echelles = echellesCorps(D.corps);
  function textureGrosPlan(emplacement, zombie) {
    if (textures.has(emplacement)) return textures.get(emplacement);
    // Atlas de 256 px par tuile : joueur 256 en une tuile, zombie 512 en 2 × 2 tuiles (même disposition relative que l'atlas du kit).
    const spec = persoSpec({ size: zombie ? 512 : 256, tiles: zombie ? 2 : 1, seed: 11 + slots.findIndex((s) => s.id === emplacement) * 17, blood: sangRgb, epoque: true });
    const img = createPersoTexture(spec);
    const tex = new THREE.DataTexture(new Uint8Array(img.data.buffer), img.width, img.height, THREE.RGBAFormat);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    const m = { mat: new THREE.MeshLambertMaterial({ map: tex, vertexColors: true }), octets: img.bytes };
    textures.set(emplacement, m);
    return m;
  }
  let n = 0;
  function instance(id, niveau, variante, { pistolet = false } = {}) {
    const x = construites.get(`${id}:${niveau}:${variante}`);
    if (!x) throw new Error(`variante non construite : ${id} ${niveau} ${variante}`);
    const zombie = x.variante.kind === 'zombie';
    const tenueDepart = zombie ? indiceTenue(x.variante, 'humain') : indiceTenue(x.variante, D.persos.persos.pilote.tenue);
    const k = kit(pistolet);
    const perso = k.create(zombie ? 'zombie' : 'player', zombie ? Math.max(0, D.zombieIds.indexOf(x.emplacement)) : 0, { choice: x.variante.id, outfit: tenueDepart, wear: 0 });
    const res = k.resolved(x.emplacement, x.variante.id, tenueDepart, 0);
    const rig = rigCorps(rigOf(res, D.skeletons), D.corps);
    const joints = jointsOf(res, D.skeletons);
    const grosPlan = niveau === 'gros-plan' ? textureGrosPlan(x.emplacement, zombie) : null;
    const tenues = { humain: tenueDepart, zombie: zombie ? indiceTenue(x.variante, 'zombie') : tenueDepart };
    const p = {
      cle: `${id}:${niveau}:${variante}:${n}`, id, niveau, variante: x.variante.cine.variante, perso, root: perso.root, poseur: creerPoseur(perso, D.corps), rig, joints, zombie, peauActuelle: 'humain',
      ctx: { rig, joints, echelles, posesJeu: D.posesJeu, posesCine: D.posesCine, zombie, cibles: {} },
      habiller() {
        // Matières : atlas de 256 px au gros plan ; yeux de zombie en --perso-yeux (matière glow propre au camarade). setOutfit du kit les remet.
        const actuelle = perso.body.material;
        const liste = Array.isArray(actuelle) ? [...actuelle] : [actuelle];
        if (grosPlan) liste[0] = grosPlan.mat;
        if (zombie && liste.length > 1) liste[1] = matYeux;
        perso.body.material = liste.length === 1 ? liste[0] : liste;
      },
      peau(quelle) {
        if (!zombie || p.peauActuelle === quelle) return;
        p.peauActuelle = quelle;
        perso.setOutfit(tenues[quelle], 0);
        p.habiller();
      },
      triangles: () => perso.readPose().triangles,
    };
    n += 1;
    p.habiller();
    return p;
  }
  return {
    kit,
    instance,
    octetsTextures: () => [...textures.values()].reduce((s, x) => s + x.octets, 0) + [...kits.values()].reduce((s, k) => s + k.textureBytes(), 0),
  };
}
