// Lot 14a — Scène « carte » de la cinématique (plans 5 à 12) : le vrai monde du jeu, construit comme par js/game/main.js et game.js (mêmes
// fichiers de la carte, mêmes textures générées, buildLayouts puis buildWorld) : bâtiment, fenêtres et planches, épave exacte du P-51 (angle du L,
// cap, aile arrachée, hélice tordue, cratère, traînée, fumée), Jeep en flammes, lampes, brume. Rien n'est écrit, rien du jeu n'est modifié.
// Ajouts propres à la cinématique : les flammes de l'épave (createFire à flammes, comme la Jeep ; P4), réduites à la fumée du jeu au plan 12 ;
// l'épave du jeu (avion, cratère, traînée, fumée) cachée avant l'impact du plan 5 (retours du propriétaire) : l'épave est fusionnée avec le décor
// d'époque et le sol, donc chaque maillage qui la contient reçoit une copie sans ses triangles (mêmes matières : aucun appel de plus), échangée.
import * as THREE from 'three';
import { buildLayouts, windowsWithGaps } from '../core/layout.js';
import { doorsOpenAtStart, parseZones, zonesToWorld } from '../core/zones.js';
import { windowGeometries } from '../core/windows.js';
import { buildWorld } from '../game/world.js';
import { createFire } from '../game/fire.js';
import { lueurFeu, voilesPlan } from '../core/cinematique/decor.js';
import { createThreeTextures, generateTextureData } from '../game/textures.js';
import { objetsDeSection, specCratere } from '../core/decor-epoque.js';
import { craterTriangles, trailTriangles } from '../core/epaves.js';

const json = (chemin) => fetch(chemin).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`${chemin} : ${r.status}`))));
const jsonFacultatif = (chemin) => json(chemin).catch(() => null);
// Flammes de l'épave (P4) : deux foyers, nez (moteur) et cockpit, au centre de l'épave du jeu (1690, 1665, cap 165).
const FEU_EPAVE = Object.freeze({ id: 'cinematique-epave', x: 1660, z: 1672, y: 30, w: 110, d: 50, spots: [{ x: 1600, z: 1688, y: 26, w: 46, d: 40 }, { x: 1686, z: 1666, y: 34, w: 50, d: 36 }] });

export async function creerCarte({ renderer, settings, palette, lookup, reduit, timeline = null, preset = 'moyen', onProgress = () => {} }) {
  const [world, decor, upperWorld, zonesJson, render, texturesCfg, camera, windowsCfg, mobilier, decorInterieur, feux] = await Promise.all([
    json('data/game/maps/rez-de-chaussee/world.json'), json('data/game/maps/rez-de-chaussee/decor.json'), json('data/game/maps/rez-de-chaussee/etage.world.json'), json('data/game/maps/rez-de-chaussee/zones.json'),
    json('data/game/render.json'), json('data/game/textures.json'), json('data/game/camera.json'), json('data/game/windows.json'),
    jsonFacultatif('data/game/maps/rez-de-chaussee/mobilier.world.json'), jsonFacultatif('data/game/maps/rez-de-chaussee/decor-interieur.world.json'), jsonFacultatif('data/game/maps/rez-de-chaussee/feux.json'),
  ]);
  // Réglages du rendu : ceux que js/game/main.js pose avant buildWorld (carte complète, détail, mobilier et décor d'époque).
  render.decorInterieur = settings.load.decor !== 'reduit' ? (decorInterieur?.items ?? []) : [];
  render.mobilier = mobilier?.pieces ?? null;
  render.ceilingWalls = render.ceilingWalls === true;
  render.detailDoors = true;
  render.seeThrough = render.seeThrough ?? null;
  render.feux = feux?.feux ?? [];
  render.reducedMotion = reduit;
  render.mobilierEpoque = true;
  render.mobilierCouleurs = mobilier?.epoque?.couleurs ?? null;
  render.escaliersVariante = mobilier?.epoque?.escaliers ?? null;
  render.mobilierMurs = mobilier?.epoque?.mursActifs === true && Array.isArray(mobilier.epoque.murs) ? mobilier.epoque.murs : null;
  const textureData = await generateTextureData(texturesCfg.textures, { lookup, onProgress, detail: settings.load.texturesFines });
  const textures = createThreeTextures(textureData, renderer);
  const zones = zonesToWorld(parseZones(zonesJson), world.transform);
  const layouts = buildLayouts({ rdc: { world, decor }, etage: upperWorld ? { world: upperWorld } : null, zones }, { empty: false, slack: camera.slack });
  const layout = layouts.rdc;
  const etages = Array.isArray(layouts.floors) && layouts.floors.length ? layouts.floors : ['rdc'];
  const geoms = etages.flatMap((f) => windowGeometries(windowsWithGaps(layouts[f]), windowsCfg).map((g) => ({ ...g, floor: f })));
  const ouvertes = layout.zones ? doorsOpenAtStart(layout.zones, 1) : [];
  const portes = (layouts.doors ?? []).filter((d) => !ouvertes.includes(d.id)).map((d) => d.id);
  const w = buildWorld({ palette, layout, layouts, render, textures, windowGeoms: geoms, windowsCfg, seed: 1, closedDoors: portes, stairs: layouts.stairs ?? [], helico: null });
  w.showFloor('rdc');
  // Réglages « live » du préréglage (comme graphics-apply.js) ; lampes : décor (Faible, Moyen) ou éclairage (Élevé).
  const live = settings.live;
  w.setShadowMap(live.ombres, live.ombreTaille);
  w.setFires(live.feux);
  await w.setLamps(live.lampes, live.lumieres, { renderer, shadows: live.ombresLampes }).catch(() => {});
  const feuEpave = createFire(FEU_EPAVE, palette, { reduced: reduit, glow: live.feux?.lueur !== false, flames: true });
  feuEpave.group.name = 'feu-epave-cinematique';
  w.scene.add(feuEpave.group);
  // Lot 14b (partie F) : extinction en deux feux (le grand puis un plus petit, scale 0,6, en fondu enchaîné), jusqu'à la fumée seule du jeu (P4).
  const petitFeu = createFire({ ...FEU_EPAVE, id: 'cinematique-epave-petit' }, palette, { reduced: reduit, glow: false, flames: true, scale: 0.6 });
  petitFeu.group.name = 'feu-epave-petit';
  w.scene.add(petitFeu.group);
  // Lumière du feu sur les acteurs (Q7), en Moyen et Élevé : une PointLight présente dès le chargement (nombre de lumières fixe : aucune
  // recompilation des matières), intensité selon la courbe du feu et un vacillement pur (lueurFeu).
  const lumiereFeu = preset === 'faible' ? null : new THREE.PointLight(new THREE.Color(palette.fireEdge), 0, 520, 0);
  if (lumiereFeu) {
    lumiereFeu.position.set(FEU_EPAVE.x, 46, FEU_EPAVE.z);
    lumiereFeu.name = 'lumiere-feu-cinematique';
    w.scene.add(lumiereFeu);
  }
  // Voiles de brume verticaux (caméras basses, plans 6 à 10) : quads tournés vers la caméra autour de l'axe vertical, bruit qui dérive (immobile
  // en mouvement réduit), couleur de la brume ; tous fusionnés, 1 appel.
  const voiles = creerVoiles(lookup, reduit);
  w.scene.add(voiles.mesh);
  const sansEpave = copiesSansEpave(w.scene, decor, layout);
  const fumeeEpave = w.scene.getObjectByName('feu-fumee-avion') ?? null;
  let epaveAvant = true;
  const ids = geoms.map((g) => g.id);
  const frustum = new THREE.Frustum();
  const matrice = new THREE.Matrix4();
  let fenetreAvant = null;
  let brumeAvant = null;

  return {
    scene: w.scene,
    world: w,
    render,
    textures,
    fenetres: ids,
    // État de la timeline appliqué à la carte : fenêtre retenue (planches, réparation), flammes de l'épave, brume du plan.
    appliquer(etat, dt, cam, focus) {
      const f = etat.fenetre;
      const cle = `${f.id}:${f.planches}:${f.reparation.toFixed(3)}`;
      if (cle !== fenetreAvant) {
        fenetreAvant = cle;
        w.windowMeshes?.sync({ windows: Object.fromEntries(ids.map((id) => [id, id === f.id ? { planks: f.planches, repairProgress: f.reparation } : { planks: 4 }])) });
      }
      if (etat.epave !== epaveAvant) {
        epaveAvant = etat.epave;
        for (const c of sansEpave) c.mesh.geometry = etat.epave ? c.avec : c.sans;
        if (fumeeEpave) fumeeEpave.visible = etat.epave;
      }
      const flammes = etat.feu;
      const grand = Math.min(1, Math.max(0, (flammes - 0.55) / 0.45));
      const petit = flammes < 0.8 ? Math.min(1, flammes / 0.55) : 0;
      feuEpave.group.visible = grand > 0.01;
      if (feuEpave.group.visible) feuEpave.setOptions({ particles: Math.max(0.1, grand), glow: live.feux?.lueur !== false && grand > 0.3 });
      petitFeu.group.visible = petit > 0.01;
      if (petitFeu.group.visible) petitFeu.setOptions({ particles: Math.max(0.1, petit), glow: false });
      if (lumiereFeu) lumiereFeu.intensity = flammes * 2.6 * (reduit ? 1 : lueurFeu(etat.t, 1942));
      voiles.appliquer(timeline, etat);
      const b = etat.plan.brume;
      const brume = `${b.pres}:${b.loin}:${b.nappes}`;
      if (brume !== brumeAvant) {
        brumeAvant = brume;
        w.scene.fog.near = b.pres;
        w.scene.fog.far = b.loin;
        w.setMist(b.nappes ? live.brouillard : 'simple');
      }
      cam.updateMatrixWorld();
      frustum.setFromProjectionMatrix(matrice.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
      if (feuEpave.group.visible) feuEpave.update(dt, feuEpave.inView(frustum));
      if (petitFeu.group.visible) petitFeu.update(dt, petitFeu.inView(frustum));
      w.followSun(focus.x, focus.y, 700);
      w.frame(dt, focus.x, focus.y, cam.position, cam);
    },
    stats: () => ({ feu: feuEpave.stats(), petitFeu: petitFeu.group.visible, lumiereFeu: lumiereFeu ? lumiereFeu.intensity : null, voiles: voiles.mesure.n, epoque: w.wreckStats?.().epoque ?? null, epave: { maillages: sansEpave.length, triangles: sansEpave.reduce((n, c) => n + c.retires, 0), visible: epaveAvant } }),
  };
}

// Triangles de l'épave du jeu, recalculés par les fonctions pures qui les ont produits (js/core/decor-epoque.js, js/core/epaves.js) : avion placé,
// cratère et traînée ; reconnus dans les maillages fusionnés par leur centre (au demi-unité près). → [{ mesh, avec, sans, retires }].
function copiesSansEpave(scene, decor, layout) {
  const avion = decor?.epoque ? objetsDeSection(decor.epoque).find((o) => o.type === 'avion') : null;
  if (!avion) return [];
  const cle = (a) => a.map((v) => Math.round(v * 2)).join(':');
  const centre = (p) => cle([0, 1, 2].map((k) => (p[0][k] + p[1][k] + p[2][k]) / 3));
  const cles = new Set(avion.triangles.map((t) => centre(t.p)));
  if (avion.cratere) {
    const h = specCratere(avion);
    for (const t of [...craterTriangles(h, layout.floor ?? []), ...trailTriangles(h, layout.floor ?? [])]) cles.add(centre(t.p));
  }
  const copies = [];
  scene.traverse((m) => {
    if (!m.isMesh || m.isSkinnedMesh || m.geometry.index || !m.geometry.attributes.position) return;
    const pos = m.geometry.attributes.position;
    const garder = [];
    let retires = 0;
    for (let i = 0; i < pos.count; i += 3) {
      const c = [0, 1, 2].map((k) => (pos.getComponent(i, k) + pos.getComponent(i + 1, k) + pos.getComponent(i + 2, k)) / 3);
      if (cles.has(cle(c))) retires += 1;
      else garder.push(i);
    }
    if (retires === 0) return;
    const sans = new THREE.BufferGeometry();
    for (const [nom, attr] of Object.entries(m.geometry.attributes)) {
      const n = attr.itemSize;
      const out = new Float32Array(garder.length * 3 * n);
      garder.forEach((i, j) => out.set(attr.array.subarray(i * n, (i + 3) * n), j * 3 * n));
      sans.setAttribute(nom, new THREE.BufferAttribute(out, n));
    }
    sans.computeBoundingSphere();
    copies.push({ mesh: m, avec: m.geometry, sans, retires });
  });
  return copies;
}

// Voiles de brume verticaux (lot 14b, partie F ; positions de js/core/cinematique/decor.js, voilesPlan) : géométrie de 16 quads réécrite au
// changement de plan, billboard cylindrique et bruit dans le shader (pas de post-traitement : un maillage transparent de la scène).
const VOILE_VERTEX = `
attribute vec2 aCoin;
attribute vec3 aCentre;
attribute vec3 aTaille;
varying vec2 vCoin;
varying float vOpacite;
varying float vPhase;
void main() {
  vCoin = aCoin;
  vOpacite = aTaille.z;
  vPhase = aCentre.y;
  vec3 c = vec3(aCentre.x, 0.0, position.z);
  vec3 versCam = cameraPosition - c;
  vec3 droite = normalize(vec3(versCam.z, 0.0, -versCam.x));
  vec3 p = c + droite * (aCoin.x - 0.5) * aTaille.x + vec3(0.0, aCoin.y * aTaille.y, 0.0);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const VOILE_FRAGMENT = `
uniform vec3 uCouleur;
uniform float uTemps;
varying vec2 vCoin;
varying float vOpacite;
varying float vPhase;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float bruit(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
void main() {
  float bords = smoothstep(0.0, 0.3, vCoin.x) * smoothstep(1.0, 0.7, vCoin.x) * smoothstep(0.0, 0.15, vCoin.y) * smoothstep(1.0, 0.45, vCoin.y);
  float n = bruit(vec2(vCoin.x * 3.0 + vPhase + uTemps * 0.06, vCoin.y * 2.0 - uTemps * 0.02));
  float a = vOpacite * bords * (0.55 + 0.45 * n);
  if (a < 0.01) discard;
  gl_FragColor = vec4(uCouleur, a);
}`;
const MAX_VOILES = 16;
function creerVoiles(lookup, reduit) {
  const rgb = lookup('--game-fog') ?? [60, 70, 85];
  const g = new THREE.BufferGeometry();
  const n = MAX_VOILES * 4;
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('aCoin', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  g.setAttribute('aCentre', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('aTaille', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const idx = [];
  for (let k = 0; k < MAX_VOILES; k += 1) idx.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3);
  g.setIndex(idx);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  const mat = new THREE.ShaderMaterial({ vertexShader: VOILE_VERTEX, fragmentShader: VOILE_FRAGMENT, uniforms: { uCouleur: { value: new THREE.Color().setRGB(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255, THREE.SRGBColorSpace) }, uTemps: { value: 0 } }, transparent: true, depthWrite: false });
  const mesh = new THREE.Mesh(g, mat);
  mesh.name = 'voiles-brume';
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  mesh.visible = false;
  let planAvant = -1;
  const mesure = { n: 0 };
  return {
    mesh,
    mesure,
    appliquer(tl, etat) {
      if (!tl) return;
      if (etat.plan.index !== planAvant) {
        planAvant = etat.plan.index;
        const liste = voilesPlan(tl, planAvant);
        mesure.n = liste.length;
        const coins = [[0, 0], [1, 0], [1, 1], [0, 1]];
        for (let k = 0; k < MAX_VOILES; k += 1) {
          const v = liste[k];
          for (let q = 0; q < 4; q += 1) {
            const i = k * 4 + q;
            // position.z porte le y du jeu (profondeur de Three.js) ; aCentre.y, la phase du bruit.
            g.attributes.position.setXYZ(i, 0, 0, v ? v.y : 0);
            g.attributes.aCoin.setXY(i, coins[q][0], coins[q][1]);
            g.attributes.aCentre.setXYZ(i, v ? v.x : 0, v ? v.phase : 0, 0);
            g.attributes.aTaille.setXYZ(i, v ? v.largeur : 0, v ? v.hauteur : 0, v ? v.opacite : 0);
          }
        }
        for (const a of ['position', 'aCoin', 'aCentre', 'aTaille']) g.attributes[a].needsUpdate = true;
        mesh.visible = liste.length > 0;
      }
      if (!reduit) mat.uniforms.uTemps.value = etat.t;
    },
  };
}
