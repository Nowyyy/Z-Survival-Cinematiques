// Lot 14a — Plateau de vol de la cinématique (plans 1 à 4 ; P1 : avion intact à 35 unités par mètre, sans repère à l'échelle du jeu) : ciel du
// crépuscule (dôme à couleurs de sommet, jetons --game-ciel-*), campagne sous la brume (sol d'herbe du jeu qui défile : l'avion reste au centre du
// plateau, c'est le sol qui recule), lumières basses du soleil couchant. Campagne provisoire (aucun relief, aucune haie).
// Lot 14b (partie C) : traînée de fumée de l'avion en piqué (bouffées de js/core/cinematique/fumee.js, points dessinés comme js/game/fire.js,
// jeton --game-smoke, 1 appel).
import * as THREE from 'three';
import { bouffees } from '../core/cinematique/fumee.js';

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
  const haut = couleur(lookup, '--game-ciel-haut');
  const horizon = couleur(lookup, '--game-ciel-horizon');
  const bas = couleur(lookup, '--game-ciel-bas');
  scene.background = horizon.clone();
  scene.fog = new THREE.Fog(horizon.clone(), 1500, 9000);

  // Dôme : dégradé par sommets (haut → horizon → bas), sans brume, dessiné derrière tout (1 appel).
  const dome = new THREE.SphereGeometry(18000, 24, 12);
  const pos = dome.attributes.position;
  const cols = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i += 1) {
    const y = pos.getY(i) / 18000;
    if (y >= 0) c.copy(horizon).lerp(haut, Math.min(1, y * 1.6) ** 0.7);
    else c.copy(horizon).lerp(bas, Math.min(1, -y * 4));
    cols.set([c.r, c.g, c.b], i * 3);
  }
  dome.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const ciel = new THREE.Mesh(dome, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  ciel.name = 'ciel';
  ciel.renderOrder = -1;
  scene.add(ciel);

  // Campagne : sol d'herbe du jeu (copie de la texture : son décalage propre), répété ; il défile sous l'avion.
  const herbe = textures.texture('herbe')?.clone() ?? null;
  const repete = Math.max(1, textures.repeat('herbe'));
  if (herbe) {
    herbe.wrapS = THREE.RepeatWrapping;
    herbe.wrapT = THREE.RepeatWrapping;
    herbe.repeat.set(COTE_SOL / repete, COTE_SOL / repete);
    herbe.needsUpdate = true;
  }
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(COTE_SOL, COTE_SOL), new THREE.MeshLambertMaterial({ map: herbe, color: couleur(lookup, '--game-campagne') }));
  sol.name = 'campagne';
  sol.rotation.x = -Math.PI / 2;
  sol.receiveShadow = false;
  scene.add(sol);

  scene.add(new THREE.AmbientLight(couleur(lookup, '--game-ambient'), 1.5));
  const soleil = new THREE.DirectionalLight(couleur(lookup, '--game-ciel-soleil'), 2.4);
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
  const mesure = { fumee: 0 };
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
