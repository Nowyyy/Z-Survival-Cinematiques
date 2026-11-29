// Lot 14a, puis 14b (partie C) — Acteurs de la cinématique : personnages de la cinématique (pilote et camarade : visages du menu, gros plan ou
// normal selon la taille de la tête à l'écran, poses et gestes de data/cinematique/poses.json par le poseur d'os, mains au manche par cinématique
// inverse), zombies du jeu (kit v2, animations de la copie), P-51 intact (js/core/cinematique/avion.js : sièges, manche qui pivote, hélice qui
// tourne), Colt couché (kit des armes), blocs gris « provisoire ». Géométries et matières créées une fois au chargement ; à chaque image, seules
// les transformations et les poses changent.
import * as THREE from 'three';
import { SUFFIXE_SIMPLE } from '../core/persos-variants.js';
import { CYCLIC } from '../core/pose-v2.js';
import { MATIERES, atlasEpoque, couleursEpoque } from '../core/decor-epoque.js';
import { avionIntact, poigneeManche } from '../core/cinematique/avion.js';
import { etatA } from '../core/cinematique/timeline.js';
import { choisirNiveaux, fractionTete } from '../core/cinematique/visages.js';
import { mainsActives, poignet, poseActeur, resoudrePose } from '../core/cinematique/poses.js';
import { chargerArmes } from '../game/armes-chargement.js';
import { creerKitArmes } from '../armes/rendu.js';
import { creerUsine } from './persos-cine.js';
import { creerPoseur } from './poseur.js';
import { rigOf } from '../core/pose-v2.js';
import { jointsOf } from '../core/character-parts.js';
import { echellesCorps, rigCorps } from '../core/gabarit.js';

const DEG = Math.PI / 180;
const NIVEAUX = ['gros-plan', 'normal'];
const TETE_ASSIS = 34; // hauteur de la tête au-dessus de la racine (assis, unités), pour la taille à l'écran
const TETE_SOL = 40; // personnage au sol (debout, à genoux ou à terre : moyenne)
const json = (chemin) => fetch(chemin).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`${chemin} : ${r.status}`))));
const couleur = (lookup, jeton) => {
  const rgb = lookup(jeton) ?? [128, 128, 128];
  return new THREE.Color().setRGB(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255, THREE.SRGBColorSpace);
};
const lineaire = (rgb) => {
  const c = new THREE.Color().setRGB(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255, THREE.SRGBColorSpace);
  return [c.r, c.g, c.b];
};
// [x, y, h] de la timeline → (x, h, y) de Three.js.
const poser = (obj, p) => obj.position.set(p[0], p[2], p[1]);

// Géométrie d'une liste de triangles { p, n, uv, mat } ; teinte de sommet par matière (couleurs du décor d'époque, gris provisoire).
function geometrie(tris, teinte) {
  const n = tris.length * 3;
  const pos = new Float32Array(n * 3);
  const nor = new Float32Array(n * 3);
  const uv = new Float32Array(n * 2);
  const col = new Float32Array(n * 3);
  tris.forEach((t, i) => {
    const c = teinte(t.mat);
    for (let k = 0; k < 3; k += 1) {
      const v = i * 3 + k;
      pos.set(t.p[k], v * 3);
      nor.set(t.n, v * 3);
      uv.set(t.uv[k], v * 2);
      col.set(c, v * 3);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeBoundingSphere();
  return g;
}

export async function creerActeurs({ timeline: tl, settings, palette, lookup, scenes, render, reduit, donnees: D, maxFigurants = null, sang = true }) {
  const [decorEpoque, armes] = await Promise.all([json('data/game/decor-epoque.json'), chargerArmes(null)]);
  const simple = settings.load.personnages !== 'choix';
  const niveauNormal = simple ? 'simple' : 'riche';
  const visage = D.choix;
  const usine = creerUsine({
    donnees: D, lookup, palette, sang, seed: tl.graine, sill: render.sillHeight,
    variantes: ['pilote', 'camarade'].flatMap((id) => [{ id, niveau: 'gros-plan', variante: visage }, { id, niveau: niveauNormal, variante: visage }]),
  });
  const choix = (variante) => (simple ? `${variante}${SUFFIXE_SIMPLE}` : variante);
  const tenueIndex = (slotId, variante, tenue) => {
    if (Number.isInteger(tenue)) return tenue;
    const v = (D.slotsEpoque.find((s) => s.id === slotId)?.variants ?? []).find((x) => x.id === choix(variante));
    return Math.max(0, (v?.outfits ?? []).findIndex((o) => o.id === tenue));
  };

  // Avion : matières partagées par les deux échelles (atlas du décor d'époque, verre transparent, disque de l'hélice).
  const couleurs = couleursEpoque(decorEpoque.couleurs ?? {}, lookup);
  const gris = lineaire(lookup('--cine-provisoire') ?? [138, 138, 138]);
  const teinte = (mat) => {
    if (mat === 'provisoire') return gris;
    const cle = MATIERES[mat]?.teinte;
    return cle && cle !== 'neutre' && couleurs[cle] ? lineaire(couleurs[cle]) : [1, 1, 1];
  };
  const img = atlasEpoque({ couleurs });
  const atlas = new THREE.DataTexture(new Uint8Array(img.data.buffer), img.width, img.height, THREE.RGBAFormat);
  atlas.colorSpace = THREE.SRGBColorSpace;
  atlas.generateMipmaps = true;
  atlas.minFilter = THREE.LinearMipmapLinearFilter;
  atlas.magFilter = THREE.LinearFilter;
  atlas.needsUpdate = true;
  const matAvion = new THREE.MeshLambertMaterial({ map: atlas, vertexColors: true });
  const matVerre = new THREE.MeshLambertMaterial({ color: couleur(lookup, '--game-wreck-glass'), transparent: true, opacity: 0.45, depthWrite: false });
  const matDisque = new THREE.MeshBasicMaterial({ color: couleur(lookup, '--game-wreck-metal'), transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
  const matBloc = new THREE.MeshLambertMaterial({ color: couleur(lookup, '--cine-provisoire') });
  const kitArmes = armes ? creerKitArmes({ donnees: armes.donnees, palette: armes.palette }) : null;

  // Deux planches tenues (jeton --game-plank), dans le repère de l'os qui les porte : une géométrie, un appel.
  const matPlanche = new THREE.MeshLambertMaterial({ color: couleur(lookup, '--game-plank') });
  function planchesTenues(o) {
    const [l, h, e] = o.dimensions ?? [84, 7, 2.4];
    const g = new THREE.BoxGeometry(l, h, e);
    const geoms = Array.from({ length: o.planches ?? 2 }, (_, i) => g.clone().translate(0, (i - ((o.planches ?? 2) - 1) / 2) * (o.ecart ?? 9), 0));
    const pos = geoms.flatMap((x) => [...x.toNonIndexed().attributes.position.array]);
    const nor = geoms.flatMap((x) => [...x.toNonIndexed().attributes.normal.array]);
    const f = new THREE.BufferGeometry();
    f.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    f.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    return new THREE.Mesh(f, matPlanche);
  }

  function avion(def) {
    const a = avionIntact({ echelle: def.echelle, cockpit: def.cockpit !== false });
    const root = new THREE.Group();
    root.rotation.order = 'YZX';
    const corps = new THREE.Mesh(geometrie(a.corps.filter((t) => t.mat !== 'verre'), teinte), matAvion);
    corps.castShadow = true;
    const verre = new THREE.Mesh(geometrie(a.corps.filter((t) => t.mat === 'verre'), teinte), matVerre);
    verre.renderOrder = 2;
    const helice = new THREE.Group();
    poser(helice, [a.helice.moyeu[0], a.helice.moyeu[2], a.helice.moyeu[1]]);
    helice.add(new THREE.Mesh(geometrie(a.helice.pales, teinte), matAvion));
    const disque = new THREE.Mesh(geometrie(a.helice.disque, teinte), matDisque);
    disque.renderOrder = 3;
    root.add(corps, verre, helice, disque);
    disque.position.copy(helice.position);
    // Manche : maillage à part, au pied du manche, qui pivote vers l'avant (angle de la timeline).
    let manche = null;
    if (a.manche) {
      manche = new THREE.Mesh(geometrie(a.manche.triangles, teinte), matAvion);
      manche.position.set(...a.manche.pied);
      root.add(manche);
    }
    root.userData = { places: a.places, helice, manche, gaz: a.gaz, echelle: a.echelle, stats: a.stats };
    return root;
  }

  // Décor de chaque acteur : celui des plans où il paraît (un seul par acteur dans les données).
  const decorDe = new Map();
  for (const p of tl.plans) for (const id of Object.keys(p.acteurs)) if (!decorDe.has(id)) decorDe.set(id, p.decor);
  const objets = new Map();
  const ordre = Object.entries(tl.acteurs).sort(([, a], [, b]) => (a.attache ? 1 : 0) - (b.attache ? 1 : 0));
  for (const [id, def] of ordre) {
    if (!decorDe.has(id)) continue;
    let root;
    let perso = null;
    let cine = null;
    if (def.modele === 'avion-intact') root = avion(def);
    else if ((def.modele === 'perso' || def.modele === 'zombie') && def.cine) {
      // Personnage de la cinématique : un exemplaire par niveau (gros plan, normal), dans un groupe qui porte la position.
      root = new THREE.Group();
      cine = {};
      for (const n of NIVEAUX) {
        const inst = usine.instance(def.cine, n === 'gros-plan' ? 'gros-plan' : niveauNormal, visage, { pistolet: def.pistolet === true });
        inst.ctx.genre = def.modele === 'zombie' ? 'zombie' : 'player';
        inst.root.visible = false;
        root.add(inst.root);
        // Objets tenus (lot 14b, parties D et E) : Colt du kit des armes (pose « main ») et deux planches, accrochés à un os, montrés quand la
        // timeline le dit (clé objet).
        inst.objets = {};
        if (def.cine === 'pilote') {
          for (const [nom, o] of Object.entries(D.posesCine.objets ?? {})) {
            if (nom.startsWith('_')) continue;
            const m = nom === 'colt' ? (kitArmes ? kitArmes.mesh('m1911', 'a', 'main') : null) : nom === 'planches' ? planchesTenues(o) : null;
            if (!m) continue;
            m.position.set(...o.position);
            m.rotation.set(...o.rotation);
            m.visible = false;
            inst.poseur.os.find((b) => b.name === o.os)?.add(m);
            inst.objets[nom] = m;
          }
        }
        cine[n] = inst;
      }
    } else if (def.modele === 'perso' || def.modele === 'zombie') {
      const z = def.modele === 'zombie';
      const k = usine.kit(def.pistolet === true);
      const slot = z ? def.type : 'joueur';
      const outfit = tenueIndex(slot, def.variante, def.tenue);
      perso = k.create(z ? 'zombie' : 'player', z ? Math.max(0, D.zombieIds.indexOf(def.type)) : 0, { choice: choix(def.variante), outfit, wear: 0 });
      root = perso.root;
      // Gestes de la cinématique pour un personnage du jeu (silhouettes du plan 9 qui se redressent) : poseur et contexte créés au premier geste.
      perso.cine = () => {
        if (!perso.ctxCine) {
          const res = k.resolved(slot, choix(def.variante), outfit, 0);
          const rig = rigCorps(rigOf(res, D.skeletons), D.corps);
          perso.ctxCine = { ctx: { rig, joints: jointsOf(res, D.skeletons), echelles: echellesCorps(D.corps), posesJeu: D.posesJeu, posesCine: D.posesCine, zombie: false, genre: z ? 'zombie' : 'player', cibles: {} }, poseur: creerPoseur(perso, D.corps) };
        }
        return perso.ctxCine;
      };
    } else if (def.modele === 'arme') root = kitArmes ? kitArmes.mesh(def.arme, def.variante ?? 'a', 'caisse') : new THREE.Mesh(new THREE.BoxGeometry(8, 3, 4), matBloc);
    else {
      const [w, d, h] = def.dimensions;
      const g = new THREE.BoxGeometry(w, h, d);
      g.translate(0, h / 2, 0);
      root = new THREE.Mesh(g, matBloc);
    }
    root.name = `acteur-${id}`;
    root.visible = false;
    const parent = def.attache ? objets.get(def.attache.parent)?.root : null;
    (parent ?? scenes[decorDe.get(id)]).add(root);
    objets.set(id, { id, def, root, perso, cine, parent, place: def.attache && parent ? parent.userData.places[def.attache.place] : null });
  }

  // Taille des têtes à l'écran, décidée pour tout un segment de caméra (8 instants entre deux clés) : le niveau ne change qu'à une clé ou une coupe.
  const calcul = new THREE.Object3D();
  calcul.rotation.order = 'YZX';
  const tmp = new THREE.Vector3();
  function tete(es, a) {
    const o = objets.get(a.id);
    if (o?.place) {
      const av = es.acteurs.find((x) => x.id === o.def.attache.parent);
      if (!av) return null;
      calcul.position.set(av.position[0], av.position[2], av.position[1]);
      calcul.rotation.set(av.roulis * DEG, -av.cap * DEG, av.tangage * DEG);
      calcul.updateMatrix();
      tmp.set(o.place[0] + a.position[0], o.place[1] + a.position[2] + TETE_ASSIS, o.place[2] + a.position[1]).applyMatrix4(calcul.matrix);
      return [tmp.x, tmp.z, tmp.y];
    }
    return [a.position[0], a.position[1], a.position[2] + TETE_SOL];
  }
  const niveauxCache = new Map();
  function niveauxA(etat) {
    const i = etat.plan.index;
    const plan = tl.plans[i];
    let k = 0;
    while (k + 1 < plan.cameras.length && plan.cameras[k + 1].t <= etat.plan.t) k += 1;
    const cle = `${i}:${k}`;
    if (niveauxCache.has(cle)) return niveauxCache.get(cle);
    const t0 = plan.cameras[k].t;
    const t1 = plan.cameras[k + 1]?.t ?? plan.duree;
    const fractions = {};
    for (let s = 0; s < 8; s += 1) {
      // Instants du segment, sans atteindre la fin du plan (elle appartient au plan suivant).
      const ts = Math.min(plan.duree - 1e-3, t0 + ((t1 - t0) * s) / 7);
      const es = etatA(tl, plan.debut + ts, { reduit, maxFigurants });
      for (const a of es.acteurs) {
        if (!a.visible || !objets.get(a.id)?.cine) continue;
        const h = tete(es, a);
        if (h) fractions[a.id] = Math.max(fractions[a.id] ?? 0, fractionTete(es.camera, h));
      }
    }
    const r = choisirNiveaux(fractions);
    niveauxCache.set(cle, r);
    return r;
  }

  // Cibles des mains (repère de la racine de l'exemplaire) : manche et manette de l'avion, épaules du pilote (pour le camarade).
  const monde = (o, p) => tmp.set(p[0], p[1], p[2]).applyMatrix4(o.matrixWorld);
  const local = (inst, v) => {
    const q = inst.root.worldToLocal(v.clone());
    return [q.x, q.y, q.z];
  };
  const mesure = { mainManche: null, niveaux: {}, peau: {}, manche: 0, tetes: {}, objets: {} };
  const focus = { x: 0, y: 0, h: 0 };
  return {
    objets,
    mesure,
    // État de la timeline : transformations, poses et visibilité ; renvoie le point suivi (premier personnage visible) pour la carte.
    appliquer(etat) {
      for (const o of objets.values()) o.root.visible = false;
      let suivi = false;
      const cines = [];
      for (const a of etat.acteurs) {
        const o = objets.get(a.id);
        if (!o) continue;
        o.root.visible = a.visible;
        if (!a.visible) continue;
        if (o.place) {
          o.root.position.set(o.place[0] + a.position[0], o.place[1] + a.position[2], o.place[2] + a.position[1]);
          o.root.rotation.y = Math.PI / 2;
        } else {
          poser(o.root, a.position);
          if (o.def.modele === 'avion-intact') {
            o.root.rotation.set(a.roulis * DEG, -a.cap * DEG, a.tangage * DEG);
            o.root.userData.helice.rotation.x = reduit ? 0 : (etat.t * 31) % (Math.PI * 2);
            if (o.root.userData.manche) o.root.userData.manche.rotation.z = -(a.manche ?? 0) * DEG;
            mesure.manche = a.manche ?? 0;
          } else if (o.perso || o.cine) o.root.rotation.y = Math.PI / 2 - a.cap * DEG;
          else o.root.rotation.y = -a.cap * DEG;
        }
        if (o.cine) cines.push({ a, o });
        else if (o.perso && a.geste) {
          const c = o.perso.cine();
          c.poseur.poser(poseActeur(c.ctx, a, { graine: tl.graine, reduit }).pose);
        } else if (o.perso) {
          const phase = CYCLIC.includes(a.pose) ? a.phase - Math.floor(a.phase) : Math.min(1, Math.max(0, a.phase));
          o.perso.setAnim(a.pose, a.pose === 'touche' ? a.phase - Math.floor(a.phase) : phase, {}, etat.t);
        }
        if ((o.perso || o.cine) && !suivi && !o.place && etat.plan.decor === 'carte') {
          focus.x = a.position[0];
          focus.y = a.position[1];
          focus.h = a.position[2];
          suivi = true;
        }
      }
      if (cines.length) {
        const niveaux = niveauxA(etat);
        mesure.niveaux = niveaux;
        // Ordre : un personnage dont les mains vont aux épaules de l'autre est posé après lui ; sinon le pilote d'abord.
        const versEpaules = (a) => Object.values(mainsActives(D.posesCine, a)).some((m) => m && /^epaule/.test(m.cible ?? ''));
        cines.sort((x, y) => (versEpaules(x.a) ? 1 : 0) - (versEpaules(y.a) ? 1 : 0) || (x.o.def.cine === 'pilote' ? 0 : 1) - (y.o.def.cine === 'pilote' ? 0 : 1));
        for (const { o } of cines) (o.parent ?? o.root).updateMatrixWorld(true);
        let epaules = null;
        const colt = objets.get('colt');
        mesure.mainManche = null;
        for (const { a, o } of cines) {
          const n = niveaux[a.id] ?? 'normal';
          for (const m of NIVEAUX) o.cine[m].root.visible = m === n;
          const inst = o.cine[n];
          const cibles = {};
          const av = o.parent;
          if (av && o.def.cine === 'pilote' && av.userData.manche) {
            cibles.manche = local(inst, monde(av, poigneeManche(av.userData.echelle, mesure.manche)));
            cibles.gaz = local(inst, monde(av, av.userData.gaz));
          }
          if (epaules) {
            cibles.epauleG = local(inst, epaules.G);
            cibles.epauleD = local(inst, epaules.D);
          }
          if (colt?.root.visible && o.def.cine === 'pilote') {
            colt.root.updateMatrixWorld(true);
            cibles.colt = local(inst, colt.root.localToWorld(new THREE.Vector3(0, 1.5, 0)));
          }
          for (const m of NIVEAUX) for (const [nom, obj3] of Object.entries(o.cine[m].objets ?? {})) obj3.visible = a.objet === nom;
          if (o.def.cine === 'pilote') mesure.objets[a.id] = a.objet ?? null;
          inst.ctx.cibles = cibles;
          const r = poseActeur(inst.ctx, a, { graine: tl.graine, reduit });
          inst.peau(r.peau);
          inst.poseur.poser(r.pose);
          inst.root.updateMatrixWorld(true);
          mesure.peau[a.id] = r.peau;
          const t = inst.poseur.os.find((x) => x.name === 'head')?.localToWorld(new THREE.Vector3(0, 4.5, 0.5));
          if (t) mesure.tetes[a.id] = [Math.round(t.x * 10) / 10, Math.round(t.z * 10) / 10, Math.round(t.y * 10) / 10];
          {
            const os = (nom) => inst.poseur.os.find((b) => b.name === nom);
            epaules = { G: os('shoulderL').localToWorld(new THREE.Vector3(0, 1.5, 0)), D: os('shoulderR').localToWorld(new THREE.Vector3(0, 1.5, 0)) };
          }
          if (o.def.cine === 'pilote') {
            // Mesure : écart entre le poignet droit et sa cible au manche (unités), si la pose y met la main.
            const geste = a.geste ? resoudrePose(D.posesCine, D.posesCine.gestes?.[a.geste]?.cles?.[0]?.pose ?? a.geste) : null;
            const spec = geste?.mains?.R;
            if (spec?.cible === 'manche' && cibles.manche) {
              const w = poignet(inst.ctx, r.pose, 'R');
              const c = cibles.manche.map((v, i) => v + (spec.decalage?.[i] ?? 0));
              mesure.mainManche = Math.hypot(w[0] - c[0], w[1] - c[1], w[2] - c[2]);
            }
          }
        }
      }
      if (!suivi) {
        focus.x = etat.camera.cible[0];
        focus.y = etat.camera.cible[1];
        focus.h = etat.camera.cible[2];
      }
      return focus;
    },
  };
}
