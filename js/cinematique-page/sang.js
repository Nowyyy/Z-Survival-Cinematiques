// Lot 14b (partie D) — Rendu du sang de la cinématique (carte) : particules (quadrilatères horizontaux, 1 appel) et taches au sol (atlas de formes
// de blood.js, forme et opacité par instance, 1 appel), à partir de l'état pur de js/core/cinematique/sang.js (même t → même sang). Même procédé
// que js/game/blood-fx.js de la copie (jamais modifié), sans son état : tout est réécrit depuis les événements de la timeline à chaque image.
// Niveau : ?sang= (levelOf de blood.js ; 0 : aucun sang, rien n'est dessiné). Couleur : teinte du niveau (jetons --sang-*).
import * as THREE from 'three';
import { decalAtlas, settings } from '../core/blood.js';
import { etatSang } from '../core/cinematique/sang.js';

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _c = new THREE.Color();
const HAUT = new THREE.Vector3(0, 1, 0);

export function creerSang({ scene, timeline, cfg, level, lookup }) {
  const s = settings(cfg, level);
  const couleur = (jeton) => {
    const c = lookup(jeton) ?? [122, 10, 10];
    return new THREE.Color().setRGB(c[0] / 255, c[1] / 255, c[2] / 255, THREE.SRGBColorSpace);
  };
  const capP = Math.max(1, s.maxParticles);
  const capD = Math.max(1, s.maxDecals);
  const quad = new THREE.PlaneGeometry(1, 1);
  quad.rotateX(-Math.PI / 2);
  const pMat = new THREE.MeshBasicMaterial({ color: couleur(s.tint) });
  const particules = new THREE.InstancedMesh(quad, pMat, capP);
  particules.count = 0;
  particules.frustumCulled = false;
  particules.name = 'cine-sang-particules';
  const taille = [64, 128, 256].includes(cfg.texture?.size) ? cfg.texture.size : 256;
  const atlas = decalAtlas(taille, cfg.texture?.seed ?? 31);
  const tex = new THREE.DataTexture(new Uint8Array(atlas.data.buffer), taille, taille, THREE.RGBAFormat);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  const dGeo = new THREE.PlaneGeometry(1, 1);
  dGeo.rotateX(-Math.PI / 2);
  const forme = new THREE.InstancedBufferAttribute(new Float32Array(capD), 1);
  const opacite = new THREE.InstancedBufferAttribute(new Float32Array(capD), 1);
  dGeo.setAttribute('aShape', forme);
  dGeo.setAttribute('aAlpha', opacite);
  const dMat = new THREE.MeshBasicMaterial({ map: tex, color: couleur(s.tint), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  dMat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aShape;\nattribute float aAlpha;\nvarying float vDecalAlpha;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv = vMapUv * 0.5 + vec2(mod(aShape, 2.0), floor(aShape / 2.0)) * 0.5;\n#endif\nvDecalAlpha = aAlpha;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vDecalAlpha;')
      .replace('#include <opaque_fragment>', 'diffuseColor.a *= vDecalAlpha;\n#include <opaque_fragment>');
  };
  const taches = new THREE.InstancedMesh(dGeo, dMat, capD);
  taches.count = 0;
  taches.frustumCulled = false;
  taches.renderOrder = -1;
  taches.name = 'cine-sang-taches';
  particules.visible = false;
  taches.visible = false;
  scene.add(taches, particules);
  const hauteur = cfg.decals?.y ?? 0.2;
  const mesure = { particules: 0, taches: 0 };
  return {
    mesure,
    appliquer(etat) {
      const e = etat.plan.decor === 'carte' ? etatSang(timeline, etat.t, cfg, level) : { particules: [], taches: [] };
      let n = 0;
      for (const q of e.particules) {
        if (n >= capP) break;
        _m.compose(_p.set(q.x, q.z, q.y), _q.identity(), _s.setScalar(q.size));
        particules.setMatrixAt(n, _m);
        particules.setColorAt(n, _c.setScalar(0.7 + 0.3 * q.shade));
        n += 1;
      }
      particules.count = n;
      particules.visible = n > 0;
      particules.instanceMatrix.needsUpdate = true;
      if (particules.instanceColor) particules.instanceColor.needsUpdate = true;
      let k = 0;
      for (const d of e.taches) {
        if (k >= capD) break;
        _m.compose(_p.set(d.x, hauteur, d.y), _q.setFromAxisAngle(HAUT, d.angle), _s.set(d.size, 1, d.size));
        taches.setMatrixAt(k, _m);
        forme.setX(k, d.shape);
        opacite.setX(k, d.alpha);
        k += 1;
      }
      taches.count = k;
      taches.visible = k > 0;
      taches.instanceMatrix.needsUpdate = true;
      forme.needsUpdate = true;
      opacite.needsUpdate = true;
      mesure.particules = n;
      mesure.taches = k;
    },
  };
}
