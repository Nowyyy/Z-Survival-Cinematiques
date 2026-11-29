// Lot 14b (partie B) — Planche des visages (planche-visages.html, page technique ; Docs/ref/cinematique.md §13.3 et §13.4) : pilote, camarade
// humain et camarade zombie, trois variantes de visage (A proche des avatars du menu, B plus détaillée, C relief sculpté), mains en 3 blocs,
// gros plan qui tourne (immobile en mouvement réduit), éclairages du cockpit et de la nuit, transition des yeux humain → zombie jouable,
// triangles et appels affichés. Personnages du kit v2 de la copie (createV2Kit, jamais modifié) avec les variantes de js/core/cinematique/
// (persos.js, visages.js) et le squelette étendu ; poses appliquées par le poseur propre (poseur.js). Rien n'est écrit dans le stockage ; aucune
// requête externe ; aucun son. ?test=1 : window.__zsPlanche (état, réglages). ?sang=0|reduit|1 (levelOf de blood.js) : tache de sang ou de boue.
import * as THREE from 'three';
import { translate } from '../i18n.js';
import { pageSearch } from '../menu/adresse.js';
import { createV2Kit } from '../game/character-v2.js';
import { createTokenLookup, readPalette } from '../game/palette.js';
import { slotsWithEpoch } from '../core/persos-variants.js';
import { poseAt, rigOf } from '../core/pose-v2.js';
import { lireCorps, rigCorps } from '../core/gabarit.js';
import { createPersoTexture, persoSpec } from '../core/texgen-persos.js';
import { levelOf } from '../core/blood.js';
import { VARIANTES_VISAGE, etatTransition, fusionnerPoses, lireChoixVisage, poseNommee, poseVisage, prise, squeletteCine, validerPoses, validerVisages } from '../core/cinematique/visages.js';
import { NIVEAUX_PERSO, ajouterVariantes, indiceTenue, validerPersos, variantePerso } from '../core/cinematique/persos.js';
import { creerPoseur } from './poseur.js';

const query = new URLSearchParams(pageSearch());
const testMode = query.get('test') === '1';
const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (id) => document.getElementById(id);
const json = (chemin) => fetch(chemin).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`${chemin} : ${r.status}`))));
const jsonFacultatif = (chemin) => fetch(chemin).then((r) => (r.ok ? r.json() : null)).catch(() => null);
const fmt = (text, params) => String(text).replace(/\{(\w+)\}/g, (_, k) => String(params?.[k] ?? ''));
const n1 = (v) => (Math.round(v * 10) / 10).toFixed(1).replace('.', ',');
const erreurs = [];
window.addEventListener('error', (e) => erreurs.push(String(e?.message ?? e)));
window.addEventListener('unhandledrejection', (e) => erreurs.push(String(e?.reason?.message ?? e?.reason ?? e)));

const ROLES = ['pilote', 'camarade', 'camarade-zombie'];
const AFFICHAGES = ['un', 'visages', 'persos'];
const VUES = ['visage', 'buste', 'mains', 'pied'];
const ECLAIRAGES = ['cockpit', 'nuit'];
const PRISES = ['ouverte', 'poing', 'manche', 'pistolet', 'planche', 'griffe'];
// Cadrage de chaque vue : point visé (repère de l'os, ou du personnage), demi-hauteur montrée et écart entre deux personnages (unités), hauteur de
// la caméra (part de la distance : négative, vue un peu par en dessous, qui montre le visage sous le casque, même tête baissée).
const CADRAGE = {
  visage: { os: 'head', point: [0, 3.2, 3], demi: 6, ecart: 15, hauteur: -0.14 },
  buste: { os: 'chest', point: [0, 3, 0], demi: 16, ecart: 30, hauteur: 0 },
  mains: { os: 'mains', point: [0, -2.5, 0.5], demi: 9, ecart: 32, hauteur: 0.06 },
  pied: { os: null, point: [0, 31, 0], demi: 34, ecart: 32, hauteur: 0.06 },
};
const CHAMP = 30; // champ vertical de la caméra (degrés)

const dict = await json('data/i18n/cinematique.json');
const t = (key, params) => fmt(translate(dict, key), params);
for (const node of document.querySelectorAll('[data-i18n]')) node.textContent = t(node.dataset.i18n);
for (const node of document.querySelectorAll('[data-i18n-label]')) node.setAttribute('aria-label', t(node.dataset.i18nLabel));
$('app').hidden = false;
const dire = (texte) => {
  $('planche-statut').textContent = texte;
};
dire(t('dev.planche.chargement'));

const hook = { pret: false, erreur: null };
if (testMode) window.__zsPlanche = { getState: () => ({ pret: false, erreur: hook.erreur, erreurs: [...erreurs] }) };

try {
  await demarrer();
} catch (e) {
  hook.erreur = String(e?.message ?? e);
  dire(t('dev.planche.erreur', { texte: hook.erreur }));
}

async function demarrer() {
  const [characters, posesJeu, epoque, zombieVariants, posesCineBrut, visagesBrut, persosBrut, choixBrut] = await Promise.all([
    json('data/game/characters-v2.json'), json('data/game/poses-v2.json'), json('data/game/persos-epoque.json'), json('data/game/zombie-variants.json'),
    json('data/cinematique/poses.json'), json('data/cinematique/visages.json'), json('data/cinematique/persos.json'), jsonFacultatif('data/cinematique/visages-choix.json'),
  ]);
  const vp = validerPoses(posesCineBrut, posesJeu.skeletons);
  if (!vp.ok) throw new Error(vp.erreurs.slice(0, 3).join(' ; '));
  const posesCine = vp.valeur;
  const skeletons = squeletteCine(posesJeu.skeletons, posesCine);
  const idSquelette = posesCine.squelette.id;
  const vv = validerVisages(visagesBrut, skeletons[idSquelette].joints.map((j) => j.id));
  if (!vv.ok) throw new Error(vv.erreurs.slice(0, 3).join(' ; '));
  const slotsEpoque = slotsWithEpoch(characters.slots, epoque);
  const vpe = validerPersos(persosBrut, slotsEpoque);
  if (!vpe.ok) throw new Error(vpe.erreurs.slice(0, 3).join(' ; '));
  const choix = lireChoixVisage(choixBrut);
  const sang = levelOf(query.get('sang') ?? '1') !== '0';
  $('planche-retenu').textContent = t('dev.planche.retenu', { v: choix });

  // Toutes les variantes de la planche (2 personnages × gros plan A, B, C + normal riche et simple), données une fois au kit.
  const variantes = new Map();
  for (const id of ['pilote', 'camarade']) {
    for (const niveau of NIVEAUX_PERSO) {
      for (const v of niveau === 'gros-plan' ? VARIANTES_VISAGE : ['A']) {
        const x = variantePerso({ slots: slotsEpoque, persos: vpe.valeur, visages: vv.valeur, id, niveau, variante: v, sang, squelette: idSquelette });
        variantes.set(`${id}:${niveau}:${v}`, x);
      }
    }
  }
  const slots = ajouterVariantes(slotsEpoque, [...variantes.values()]);
  const zombieIds = zombieVariants.zombie.variants.map((v) => v.id);
  const lookup = createTokenLookup();
  const palette = readPalette();
  const corps = lireCorps(characters.corps);
  const kit = createV2Kit({ characters: { ...characters, slots }, poses: { ...posesJeu, skeletons }, lookup, hit: palette.hit, zombieIds, seed: 1942, wear: () => 0, sansPistolet: true });
  const couleur = (jeton) => {
    const rgb = lookup(jeton) ?? [128, 128, 128];
    return new THREE.Color().setRGB(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255, THREE.SRGBColorSpace);
  };

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: testMode });
  } catch {
    throw new Error(t('dev.cinematique.webgl'));
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.domElement.setAttribute('aria-hidden', 'true');
  $('planche-scene').append(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(CHAMP, 1, 1, 2000);

  // Éclairages : cockpit au crépuscule (lumière basse du couchant, rebond chaud par en dessous) ; nuit de la carte (valeurs de world.js du jeu).
  const lumieres = {
    cockpit: { fond: couleur('--game-ciel-bas'), groupe: new THREE.Group() },
    nuit: { fond: couleur('--game-fog'), groupe: new THREE.Group() },
  };
  {
    const soleil = new THREE.DirectionalLight(couleur('--game-ciel-soleil'), 2.6);
    soleil.position.set(-60, 50, 70);
    const rebond = new THREE.DirectionalLight(couleur('--game-ciel-horizon'), 0.9);
    rebond.position.set(10, -30, 60);
    lumieres.cockpit.groupe.add(new THREE.AmbientLight(couleur('--game-ciel-haut'), 1.6), soleil, rebond);
    const lune = new THREE.DirectionalLight(couleur('--game-sun'), 3.5);
    lune.position.set(-90, 120, 37);
    lumieres.nuit.groupe.add(new THREE.AmbientLight(couleur('--game-ambient'), 2.3), lune);
  }
  for (const l of Object.values(lumieres)) scene.add(l.groupe);

  // Personnages créés à la demande : clé rôle:niveau:variante (le camarade humain et le camarade zombie sont deux exemplaires de la même variante).
  const sangRgb = [lookup('--sang-frais'), lookup('--sang-sec')];
  const matYeux = new THREE.MeshBasicMaterial({ color: couleur('--perso-yeux') });
  const textures = new Map();
  const persos = new Map();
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
  function personnage(role, niveau, variante) {
    const id = role === 'pilote' ? 'pilote' : 'camarade';
    const cle = `${role}:${niveau}:${niveau === 'gros-plan' ? variante : 'A'}`;
    if (persos.has(cle)) return persos.get(cle);
    const x = variantes.get(`${id}:${niveau}:${niveau === 'gros-plan' ? variante : 'A'}`);
    const zombie = x.variante.kind === 'zombie';
    const tenue = zombie ? indiceTenue(x.variante, 'humain') : indiceTenue(x.variante, vpe.valeur.persos.pilote.tenue);
    const perso = kit.create(zombie ? 'zombie' : 'player', zombie ? Math.max(0, zombieIds.indexOf(x.emplacement)) : 0, { choice: x.variante.id, outfit: tenue, wear: 0 });
    const res = kit.resolved(x.emplacement, x.variante.id, tenue, 0);
    const rig = rigCorps(rigOf(res, skeletons), corps);
    const p = { cle, role, id, niveau, variante: x.variante.cine.variante, perso, rig, zombie, poseur: creerPoseur(perso, corps), peau: 'humain', tenues: { humain: tenue, zombie: indiceTenue(x.variante, 'zombie') }, grosPlan: niveau === 'gros-plan' ? textureGrosPlan(x.emplacement, zombie) : null };
    habiller(p);
    perso.root.visible = false;
    scene.add(perso.root);
    persos.set(cle, p);
    return p;
  }
  // Matières : atlas de 256 px au gros plan ; yeux de zombie en --perso-yeux (matière glow propre au camarade). setOutfit du kit les remet.
  function habiller(p) {
    const actuelle = p.perso.body.material;
    const liste = Array.isArray(actuelle) ? [...actuelle] : [actuelle];
    if (p.grosPlan) liste[0] = p.grosPlan.mat;
    if (p.zombie && liste.length > 1) liste[1] = matYeux;
    p.perso.body.material = liste.length === 1 ? liste[0] : liste;
  }
  function peau(p, quelle) {
    if (!p.zombie || p.peau === quelle) return;
    p.peau = quelle;
    p.perso.setOutfit(p.tenues[quelle], 0);
    habiller(p);
  }

  // ---------- réglages ----------
  const reglages = { perso: 'pilote', visage: choix, affichage: 'visages', vue: 'visage', niveau: 'gros-plan', eclairage: 'cockpit', prise: 'ouverte', rotation: !reduit, angle: 0, yeux: 0 };
  const selects = {
    perso: [$('ctl-perso'), ROLES, (v) => t(`dev.planche.perso.${v}`)],
    visage: [$('ctl-visage'), VARIANTES_VISAGE, (v) => t(`dev.planche.visage.${v}`) + (v === choix ? t('dev.planche.visage.retenu') : '')],
    affichage: [$('ctl-affichage'), AFFICHAGES, (v) => t(`dev.planche.affichage.${v}`)],
    vue: [$('ctl-vue'), VUES, (v) => t(`dev.planche.vue.${v}`)],
    niveau: [$('ctl-niveau'), NIVEAUX_PERSO, (v) => t(`dev.planche.niveau.${v}`)],
    eclairage: [$('ctl-eclairage'), ECLAIRAGES, (v) => t(`dev.planche.eclairage.${v}`)],
    prise: [$('ctl-prise'), PRISES, (v) => t(`dev.planche.prise.${v}`)],
  };
  for (const [cle, [el, valeurs, libelle]] of Object.entries(selects)) {
    for (const v of valeurs) {
      const o = document.createElement('option');
      o.value = v;
      o.textContent = libelle(v);
      el.append(o);
    }
    el.value = reglages[cle];
    el.addEventListener('change', () => regler({ [cle]: el.value }));
  }
  const btnRotation = $('ctl-rotation');
  const angle = $('ctl-angle');
  const yeux = $('ctl-yeux');
  const btnTransition = $('ctl-transition');
  if (reduit) {
    $('planche-reduit').hidden = false;
    btnRotation.disabled = true;
  }
  btnRotation.addEventListener('click', () => regler({ rotation: !reglages.rotation }));
  angle.addEventListener('input', () => regler({ angle: Number(angle.value) }));
  yeux.addEventListener('input', () => regler({ yeux: Number(yeux.value), transition: null }));
  let transition = null; // { debut } : temps réel de la page au départ
  btnTransition.addEventListener('click', () => regler({ transition: 'jouer' }));

  function regler(r = {}) {
    for (const [k, v] of Object.entries(r)) {
      if (k === 'transition') continue;
      const liste = selects[k]?.[1];
      if (liste && !liste.includes(v)) continue;
      if (k === 'rotation') reglages.rotation = !reduit && v === true;
      else if (k === 'angle' || k === 'yeux') reglages[k] = Number.isFinite(v) ? v : reglages[k];
      else if (k in reglages) reglages[k] = v;
    }
    if ('perso' in r && r.yeux === undefined) reglages.yeux = 0;
    if (r.transition === 'jouer') transition = { debut: tReel };
    else if ('transition' in r || 'perso' in r || 'yeux' in r) transition = null;
    for (const [k, [el]] of Object.entries(selects)) el.value = reglages[k];
    btnRotation.setAttribute('aria-pressed', String(reglages.rotation));
    angle.value = String(reglages.angle);
    yeux.value = String(reglages.yeux);
    const camarade = liste().some((e) => e.role === 'camarade');
    yeux.disabled = !camarade;
    btnTransition.disabled = !camarade;
    dessiner();
  }

  // Personnages montrés : un seul, les trois visages d'un rôle, ou les trois rôles d'une variante.
  function liste() {
    const { perso, visage, affichage, niveau } = reglages;
    if (affichage === 'visages') return (niveau === 'gros-plan' ? VARIANTES_VISAGE : ['A']).map((v) => ({ role: perso, variante: v }));
    if (affichage === 'persos') return ROLES.map((role) => ({ role, variante: visage }));
    return [{ role: perso, variante: visage }];
  }

  // ---------- rendu ----------
  const vueEl = $('planche-scene');
  function taille() {
    const w = Math.max(1, vueEl.clientWidth);
    const h = Math.max(1, vueEl.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(taille).observe(vueEl);
  taille();

  const tmp = new THREE.Vector3();
  const mesure = { calls: 0, triangles: 0, ips: 0, max: { calls: 0, triangles: 0 } };
  let montres = [];
  let tReel = 0;
  // Camarade zombie : état final de la transition ; camarade : transition jouée, sinon curseur des yeux (0 humain, 1 zombie).
  function etatCamarade(role) {
    if (role === 'camarade-zombie') return etatTransition(posesCine, posesCine.transitionYeux.duree, { reduit });
    if (transition) return etatTransition(posesCine, tReel - transition.debut, { reduit });
    const k = reglages.yeux;
    return { peau: k > 0 ? 'zombie' : 'humain', yeux: k, paupieres: 0, expression: k > 0 ? 'zombie' : 'douleur' };
  }
  function dessiner() {
    for (const p of persos.values()) p.perso.root.visible = false;
    for (const [id, l] of Object.entries(lumieres)) l.groupe.visible = id === reglages.eclairage;
    scene.background = lumieres[reglages.eclairage].fond;
    const cadre = CADRAGE[reglages.vue];
    const voulus = liste();
    montres = voulus.map((v, i) => {
      const p = personnage(v.role, reglages.niveau, v.variante);
      const cam = p.role === 'pilote' ? null : etatCamarade(p.role);
      peau(p, cam ? cam.peau : 'humain');
      // Pose : animation de la copie (repos du joueur, attente du zombie ; respiration figée en mouvement réduit), prise des mains, visage.
      // Vue des mains : bras tendus vers la caméra (pose « planche-mains »), mains écartées, pour les trois personnages.
      const fixe = reglages.vue === 'mains' ? poseNommee(posesCine, 'planche-mains') : null;
      const zombieDebout = p.role === 'camarade-zombie' && !fixe;
      const rig = zombieDebout ? p.rig : { ...p.rig, kind: 'player' };
      const base = poseAt(rig, fixe ? fixe.base : zombieDebout ? 'attente' : 'repos', reduit ? 0 : tReel / 3, {}, posesJeu);
      const visage = poseVisage(posesCine, cam ? { ...cam, zombie: true } : { expression: 'neutre' });
      p.poseur.poser(fusionnerPoses(base, fixe ? { angles: fixe.angles } : null, { angles: prise(posesCine, reglages.prise) }, visage));
      const root = p.perso.root;
      root.visible = true;
      root.position.set((i - (voulus.length - 1) / 2) * cadre.ecart, 0, 0);
      root.rotation.y = ((reglages.rotation ? tReel * 0.6 : 0) + (reglages.angle * Math.PI) / 180) % (Math.PI * 2);
      return { p, cam };
    });
    // Caméra : point visé sur le premier personnage (repère sans rotation), assez loin pour que tous tiennent dans l'image.
    const premier = montres[0].p;
    const root = premier.perso.root;
    root.updateMatrixWorld(true);
    // Point d'un os (repère de l'os) ramené dans le repère du personnage sans sa rotation, à l'échelle du monde.
    const local = (nom) => {
      const os = premier.poseur.os.find((b) => b.name === nom);
      if (!os) return new THREE.Vector3(...cadre.point);
      tmp.set(...cadre.point);
      os.localToWorld(tmp);
      return root.worldToLocal(tmp.clone()).multiply(root.scale);
    };
    let cible;
    if (cadre.os === 'mains') cible = local('wristL').add(local('wristR')).multiplyScalar(0.5);
    else if (cadre.os) cible = local(cadre.os);
    else cible = new THREE.Vector3(...cadre.point);
    cible.x = 0;
    const demiLargeur = montres.length > 1 ? (montres.length * cadre.ecart) / 2 : 0;
    const demi = Math.max(cadre.demi, demiLargeur / Math.max(0.3, camera.aspect));
    const d = demi / Math.tan((CHAMP * Math.PI) / 360);
    // Point visé au-dessus du centre de l'image : la mesure, en bas de la scène, laisse les visages dégagés.
    const bas = demi * 0.22;
    camera.position.set(0, cible.y - bas + d * cadre.hauteur, cible.z + d);
    camera.lookAt(0, cible.y - bas, cible.z);
    renderer.render(scene, camera);
    mesure.calls = renderer.info.render.calls;
    mesure.triangles = renderer.info.render.triangles;
    mesure.max.calls = Math.max(mesure.max.calls, mesure.calls);
    mesure.max.triangles = Math.max(mesure.max.triangles, mesure.triangles);
  }
  function afficherMesure() {
    $('mesure-ips').textContent = n1(mesure.ips);
    $('mesure-appels').textContent = String(mesure.calls);
    $('mesure-triangles').textContent = mesure.triangles.toLocaleString('fr-FR');
    const ul = $('mesure-persos');
    const textes = montres.map(({ p }) => t('dev.planche.mesure.perso', { nom: t(`dev.planche.perso.${p.role}`), variante: p.niveau === 'gros-plan' ? p.variante : '–', niveau: t(`dev.planche.niveau.court.${p.niveau}`), n: p.perso.readPose().triangles.toLocaleString('fr-FR') }));
    if (ul.dataset.textes !== textes.join('|')) {
      ul.dataset.textes = textes.join('|');
      ul.replaceChildren(...textes.map((x) => {
        const li = document.createElement('li');
        li.textContent = x;
        return li;
      }));
    }
  }

  let avant = null;
  let fenetre = { debut: null, images: 0 };
  function boucle(now) {
    requestAnimationFrame(boucle);
    if (document.hidden) {
      avant = null;
      return;
    }
    tReel += avant === null ? 0 : Math.min(0.1, (now - avant) / 1000);
    avant = now;
    fenetre.debut ??= now;
    fenetre.images += 1;
    if (now - fenetre.debut >= 500) {
      mesure.ips = (fenetre.images * 1000) / (now - fenetre.debut);
      fenetre = { debut: now, images: 0 };
      afficherMesure();
    }
    dessiner();
  }
  regler({});
  afficherMesure();
  dire('');
  requestAnimationFrame(boucle);

  hook.pret = true;
  if (testMode) {
    const etat = () => ({
      pret: true, erreur: null, erreurs: [...erreurs], reduit, choix, sang, reglages: { ...reglages }, transition: transition ? { t: tReel - transition.debut } : null,
      render: { calls: mesure.calls, triangles: mesure.triangles, max: { ...mesure.max } },
      persos: montres.map(({ p, cam }) => ({ cle: p.cle, role: p.role, niveau: p.niveau, variante: p.variante, triangles: p.perso.readPose().triangles, peau: p.peau, tenue: p.perso.outfit, yeux: cam ? cam.yeux : 0, paupieres: cam ? cam.paupieres : 0, angle: p.perso.root.rotation.y, echelles: Object.fromEntries(['eyeL', 'eyeZL', 'zombie'].map((id) => [id, p.poseur.os.find((b) => b.name === id)?.scale.x ?? null])) })),
      textures: [...textures.values()].reduce((s, x) => s + x.octets, 0) + kit.textureBytes(),
    });
    window.__zsPlanche = {
      getState: etat,
      regler(r) {
        regler(r);
        afficherMesure();
        return etat();
      },
      // Temps de la transition imposé (test : sans attendre l'horloge).
      transitionA(x) {
        transition = { debut: tReel - x };
        dessiner();
        afficherMesure();
        return etat();
      },
    };
  }
}
