// Lot 14a — Plateau de vol de la cinématique (plans 1 à 4 ; P1 : avion intact à 35 unités par mètre, sans repère à l'échelle du jeu) : ciel du
// crépuscule (dôme à couleurs de sommet, jetons --cine-ciel-*), campagne sous la brume (sol d'herbe du jeu qui défile : l'avion reste au centre du
// plateau, c'est le sol qui recule), lumières basses du soleil couchant. Campagne provisoire (aucun relief, aucune haie).
// Lot 14b (partie C) : traînée de fumée de l'avion en piqué (bouffées de js/core/cinematique/fumee.js, points dessinés comme js/game/fire.js,
// jeton --game-smoke, 1 appel).
import * as THREE from 'three';
import { bouffees } from '../core/cinematique/fumee.js';
import { campagne, crepuscule } from '../core/cinematique/decor.js';

const BOUFFEES = 64;
const POINT_VERTEX = `
attribute float aSize;
attribute float aAlpha;
uniform float uScale;
varying float vAlpha;
void main() {
  vAlpha = aAlpha;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = aSize * uScale / max(-mv.z, 1.0);
  gl_Position = projectionMatrix * mv;
}`;
const POINT_FRAGMENT = `
uniform vec3 uColor;
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float a = vAlpha * smoothstep(1.0, 0.2, d);
  if (a < 0.01) discard;
  gl_FragColor = vec4(uColor, a);
}`;

const couleur = (lookup, jeton) => {
  const rgb = lookup(jeton) ?? [128, 128, 128];
  return new THREE.Color().setRGB(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255, THREE.SRGBColorSpace);
};
const COTE_SOL = 60000;

export function creerVol({ textures, lookup, timeline = null, renderer = null }) {
  const scene = new THREE.Scene();
  scene.name = 'plateau-vol';
  const haut0 = couleur(lookup, '--cine-ciel-haut');
  const horizon0 = couleur(lookup, '--cine-ciel-horizon');
  const haut1 = couleur(lookup, '--cine-ciel-haut-tard');
  const horizon1 = couleur(lookup, '--cine-ciel-horizon-tard');
  const haut = haut0.clone();
  const horizon = horizon0.clone();
  const bas = couleur(lookup, '--cine-ciel-bas');
  scene.background = horizon.clone();
  scene.fog = new THREE.Fog(horizon.clone(), 1500, 9000);
  // Lot 14b (partie F) : le couchant s'éteint du plan 1 au plan 4 (fin du plateau de vol).
  const finVol = timeline ? timeline.plans.filter((p) => p.decor === 'vol').reduce((m, p) => Math.max(m, p.debut + p.duree), 0) : 1;

  // Dôme : dégradé par sommets (haut → horizon → bas), sans brume, dessiné derrière tout (1 appel).
  const dome = new THREE.SphereGeometry(18000, 24, 12);
  const pos = dome.attributes.position;
  const cols = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  dome.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const colorerDome = () => {
    for (let i = 0; i < pos.count; i += 1) {
      const y = pos.getY(i) / 18000;
      if (y >= 0) c.copy(horizon).lerp(haut, Math.min(1, y * 1.6) ** 0.7);
      else c.copy(horizon).lerp(bas, Math.min(1, -y * 4));
      cols.set([c.r, c.g, c.b], i * 3);
    }
    dome.attributes.color.needsUpdate = true;
  };
  colorerDome();
  const ciel = new THREE.Mesh(dome, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  ciel.name = 'ciel';
  ciel.renderOrder = -1;
  scene.add(ciel);

  // Soleil bas (disque et halo) et bandes de nuages, dans le repère du dôme (suivent la caméra) : une géométrie à couleurs RGBA, 1 appel.
  const DIR_SOLEIL = new THREE.Vector3(-5000, 900, 1800).normalize();
  const disque = couleur(lookup, '--cine-soleil-disque');
  const nuage = couleur(lookup, '--cine-nuage');
  const ptsCiel = [];
  const colsCiel = [];
  const triangle = (a, b, d, ca, cb, cd) => {
    ptsCiel.push(...a, ...b, ...d);
    colsCiel.push(...ca, ...cb, ...cd);
  };
  {
    const centre = DIR_SOLEIL.clone().multiplyScalar(16000);
    const droite = new THREE.Vector3(0, 1, 0).cross(DIR_SOLEIL).normalize();
    const hautS = DIR_SOLEIL.clone().cross(droite).normalize();
    const point = (r, a) => centre.clone().addScaledVector(droite, Math.cos(a) * r).addScaledVector(hautS, Math.sin(a) * r).toArray();
    const N = 24;
    for (let k = 0; k < N; k += 1) {
      const a0 = (k / N) * Math.PI * 2;
      const a1 = ((k + 1) / N) * Math.PI * 2;
      const plein = [disque.r, disque.g, disque.b, 1];
      const halo = [disque.r, disque.g, disque.b, 0.35];
      const vide = [disque.r, disque.g, disque.b, 0];
      triangle(centre.toArray(), point(420, a0), point(420, a1), plein, plein, plein);
      triangle(point(420, a0), point(1400, a0), point(1400, a1), halo, vide, vide);
      triangle(point(420, a0), point(1400, a1), point(420, a1), halo, vide, halo);
    }
    // Bandes de nuages basses, à contre-jour, de part et d'autre du soleil.
    for (const [decal, haute, longueur] of [[-0.35, 0.03, 9000], [0.25, 0.055, 7000], [0.6, 0.02, 11000], [-0.8, 0.045, 6000], [2.7, 0.04, 10000], [3.3, 0.025, 12000], [3.9, 0.06, 8000]]) {
      const axe = DIR_SOLEIL.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), decal);
      const m = axe.clone().setY(0).normalize().multiplyScalar(15500).setY(15500 * haute);
      const l = new THREE.Vector3(0, 1, 0).cross(axe).setY(0).normalize().multiplyScalar(longueur / 2);
      const e = 260;
      const A = m.clone().sub(l).setY(m.y - e).toArray();
      const B = m.clone().add(l).setY(m.y - e).toArray();
      const C = m.clone().add(l).setY(m.y + e).toArray();
      const D = m.clone().sub(l).setY(m.y + e).toArray();
      const M0 = m.clone().setY(m.y - e).toArray();
      const M1 = m.clone().setY(m.y + e).toArray();
      const bord = [nuage.r, nuage.g, nuage.b, 0];
      const coeur = [nuage.r, nuage.g, nuage.b, 0.7];
      triangle(A, M0, M1, bord, coeur, coeur);
      triangle(A, M1, D, bord, coeur, bord);
      triangle(M0, B, C, coeur, bord, bord);
      triangle(M0, C, M1, coeur, bord, coeur);
    }
  }
  const gCiel = new THREE.BufferGeometry();
  gCiel.setAttribute('position', new THREE.Float32BufferAttribute(ptsCiel, 3));
  gCiel.setAttribute('color', new THREE.Float32BufferAttribute(colsCiel, 4));
  const decorCiel = new THREE.Mesh(gCiel, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }));
  decorCiel.name = 'soleil-nuages';
  decorCiel.renderOrder = -1;
  decorCiel.frustumCulled = false;
  ciel.add(decorCiel);

  // Campagne sous la brume : tuile de bocage (parcelles, haies, bosquets : js/core/cinematique/decor.js) répétée 3 × 3, qui défile avec le sol.
  const tuile = campagne(timeline?.graine ?? 1942);
  const lin = new Map();
  const teinte = (jeton) => {
    if (!lin.has(jeton)) {
      const k = couleur(lookup, jeton);
      lin.set(jeton, [k.r, k.g, k.b]);
    }
    return lin.get(jeton);
  };
  const ptsC = [];
  const nrmC = [];
  const colC = [];
  const v1 = new THREE.Vector3();
  const v2 = new THREE.Vector3();
  for (let ti = -1; ti <= 1; ti += 1) {
    for (let tj = -1; tj <= 1; tj += 1) {
      for (const tr of tuile.triangles) {
        const p = tr.p.map((q) => [q[0] + ti * tuile.cote, q[1], q[2] + tj * tuile.cote]);
        v1.set(p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]);
        v2.set(p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]);
        const n = v1.cross(v2).normalize();
        if (n.y < 0) n.negate();
        const col = teinte(tr.couleur);
        for (const q of p) {
          ptsC.push(...q);
          nrmC.push(n.x, n.y, n.z);
          colC.push(...col);
        }
      }
    }
  }
  const gC = new THREE.BufferGeometry();
  gC.setAttribute('position', new THREE.Float32BufferAttribute(ptsC, 3));
  gC.setAttribute('normal', new THREE.Float32BufferAttribute(nrmC, 3));
  gC.setAttribute('color', new THREE.Float32BufferAttribute(colC, 3));
  gC.computeBoundingSphere();
  const bocage = new THREE.Mesh(gC, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  bocage.name = 'bocage';
  bocage.position.y = 2;
  scene.add(bocage);

  // Campagne : sol d'herbe du jeu (copie de la texture : son décalage propre), répété ; il défile sous l'avion.
  const herbe = textures.texture('herbe')?.clone() ?? null;
  const repete = Math.max(1, textures.repeat('herbe'));
  if (herbe) {
    herbe.wrapS = THREE.RepeatWrapping;
    herbe.wrapT = THREE.RepeatWrapping;
    herbe.repeat.set(COTE_SOL / repete, COTE_SOL / repete);
    herbe.needsUpdate = true;
  }
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(COTE_SOL, COTE_SOL), new THREE.MeshLambertMaterial({ map: herbe, color: couleur(lookup, '--cine-campagne') }));
  sol.name = 'campagne';
  sol.rotation.x = -Math.PI / 2;
  sol.receiveShadow = false;
  scene.add(sol);

  scene.add(new THREE.AmbientLight(couleur(lookup, '--game-ambient'), 1.5));
  const soleil = new THREE.DirectionalLight(couleur(lookup, '--cine-ciel-soleil'), 2.4);
  soleil.position.set(-5000, 1100, 1800);
  soleil.target.position.set(0, 1200, 0);
  scene.add(soleil, soleil.target);

  // Traînée de fumée : points à capacité fixe, réécrits à chaque image (même t → mêmes bouffées).
  const gFumee = new THREE.BufferGeometry();
  gFumee.setAttribute('position', new THREE.BufferAttribute(new Float32Array(BOUFFEES * 3), 3));
  gFumee.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(BOUFFEES), 1));
  gFumee.setAttribute('aAlpha', new THREE.BufferAttribute(new Float32Array(BOUFFEES), 1));
  gFumee.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  const matFumee = new THREE.ShaderMaterial({ vertexShader: POINT_VERTEX, fragmentShader: POINT_FRAGMENT, uniforms: { uScale: { value: 400 }, uColor: { value: couleur(lookup, '--game-smoke') } }, transparent: true, depthWrite: false });
  const fumee = new THREE.Points(gFumee, matFumee);
  fumee.name = 'fumee-avion';
  fumee.frustumCulled = false;
  fumee.visible = false;
  scene.add(fumee);
  const mesure = { fumee: 0, crepuscule: -1, bocage: gC.attributes.position.count / 3 };
  const hauteur = new THREE.Vector2();

  let brumeAvant = '';
  return {
    scene,
    mesure,
    // État de la timeline : brume du plan, défilement du sol (parcours en unités depuis le début du plan), dôme centré sur la caméra.
    appliquer(etat, cam) {
      const b = etat.plan.brume;
      const cle = `${b.pres}:${b.loin}`;
      if (cle !== brumeAvant) {
        brumeAvant = cle;
        scene.fog.near = b.pres;
        scene.fog.far = b.loin;
      }
      ciel.position.copy(cam.position);
      // Couchant qui s'éteint : couleurs du dôme et de la brume recalculées seulement quand l'avancée change d'un centième.
      const k = Math.round(crepuscule(etat.t, 0, finVol) * 100) / 100;
      if (k !== mesure.crepuscule) {
        mesure.crepuscule = k;
        haut.copy(haut0).lerp(haut1, k);
        horizon.copy(horizon0).lerp(horizon1, k);
        scene.background.copy(horizon);
        scene.fog.color.copy(horizon);
        colorerDome();
      }
      bocage.position.x = -(((etat.plan.parcours % tuile.cote) + tuile.cote) % tuile.cote);
      const liste = timeline ? bouffees(timeline, etat.plan.index, etat.plan.t).slice(-BOUFFEES) : [];
      mesure.fumee = liste.length;
      fumee.visible = liste.length > 0;
      if (fumee.visible) {
        const pos = gFumee.attributes.position;
        const taille = gFumee.attributes.aSize;
        const alpha = gFumee.attributes.aAlpha;
        for (let i = 0; i < BOUFFEES; i += 1) {
          const b = liste[i];
          pos.setXYZ(i, b ? b.x : 0, b ? b.h : 0, b ? b.y : 0);
          taille.setX(i, b ? b.taille : 0);
          alpha.setX(i, b ? b.alpha * 0.55 : 0);
        }
        pos.needsUpdate = true;
        taille.needsUpdate = true;
        alpha.needsUpdate = true;
        if (renderer) renderer.getDrawingBufferSize(hauteur);
        matFumee.uniforms.uScale.value = (hauteur.y || 400) / (2 * Math.tan((cam.fov * Math.PI) / 360));
      }
      if (herbe) herbe.offset.x = ((etat.plan.parcours / repete) % 1 + 1) % 1;
    },
  };
}
