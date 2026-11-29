// Lot 14b (partie B) : visages, mains et camarade zombie (js/core/cinematique/visages.js, persos.js ; data/cinematique/poses.json, visages.json,
// persos.json, visages-choix.json). Données valides, fichier de choix (absent ou invalide : A), budgets du gros plan, pureté et déterminisme.
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { BUDGET_GROS_PLAN, VARIANTES_VISAGE, etatTransition, fusionnerPoses, lireChoixVisage, piecesVisage, poseNommee, poseVisage, prise, squeletteCine, trianglesVariante, validerPoses, validerVisages, varianteVisage } from '../../js/core/cinematique/visages.js';
import { NIVEAUX_PERSO, ajouterVariantes, indiceTenue, validerPersos, variantePerso } from '../../js/core/cinematique/persos.js';
import { slotsWithEpoch } from '../../js/core/persos-variants.js';
import { jointsOf } from '../../js/core/character-parts.js';
import { avecLampeCoudee } from '../../js/core/lampe-coudee.js';

const lire = (f) => JSON.parse(readFileSync(f, 'utf8'));
const gele = (o) => {
  Object.freeze(o);
  for (const v of Object.values(o)) if (v && typeof v === 'object' && !Object.isFrozen(v)) gele(v);
  return o;
};
const posesJeu = gele(lire('data/game/poses-v2.json'));
const posesBrut = gele(lire('data/cinematique/poses.json'));
const visagesBrut = gele(lire('data/cinematique/visages.json'));
const persosBrut = gele(lire('data/cinematique/persos.json'));
const slots = gele(slotsWithEpoch(lire('data/game/characters-v2.json').slots, lire('data/game/persos-epoque.json')));
const vp = validerPoses(posesBrut, posesJeu.skeletons);
const poses = vp.valeur;
const skeletons = squeletteCine(posesJeu.skeletons, poses);
const idsOs = skeletons['cine-v2'].joints.map((j) => j.id);
const vv = validerVisages(visagesBrut, idsOs);
const visages = vv.valeur;
const vpe = validerPersos(persosBrut, slots);
const persos = vpe.valeur;
const jetonsCine = readFileSync('css/cinematique-jetons.css', 'utf8');
const jetonsJeu = readFileSync('css/tokens.css', 'utf8');

describe('données des visages (lot 14b-B)', () => {
  it('poses.json, visages.json et persos.json valides contre la copie du jeu', () => {
    expect(vp.ok, vp.erreurs.join(' ; ')).toBe(true);
    expect(vv.ok, vv.erreurs.join(' ; ')).toBe(true);
    expect(vpe.ok, vpe.erreurs.join(' ; ')).toBe(true);
  });

  it('squelette étendu : squelette v2 de la copie intact, puis les os ajoutés (parent avant enfant) ; la copie n\'est pas modifiée', () => {
    const v2 = posesJeu.skeletons.v2.joints;
    const cine = skeletons['cine-v2'].joints;
    expect(cine.slice(0, v2.length)).toEqual(v2);
    expect(cine.length).toBe(v2.length + poses.squelette.ajouts.length);
    cine.forEach((j, i) => {
      if (j.parent) expect(cine.findIndex((x) => x.id === j.parent), j.id).toBeLessThan(i);
    });
    for (const id of ['jaw', 'eyeL', 'eyeR', 'eyeZL', 'eyeZR', 'zombie', 'lidL', 'lidR', 'browL', 'browR', 'thumbL', 'indexL', 'digitsL', 'thumbR', 'indexR', 'digitsR']) expect(idsOs).toContain(id);
    expect(skeletons.v2).toEqual(posesJeu.skeletons.v2);
    // jointsOf de la copie garde les os ajoutés pour une variante qui porte le squelette étendu.
    expect(jointsOf({ skeleton: 'cine-v2' }, skeletons).map((j) => j.id)).toEqual(idsOs);
  });

  it('refuse les entrées hostiles sans lever', () => {
    for (const j of [null, 3, 'x', [], {}]) {
      expect(validerPoses(j, posesJeu.skeletons).ok).toBe(false);
      expect(validerVisages(j, idsOs).ok).toBe(false);
      expect(validerPersos(j, slots).ok).toBe(false);
    }
    const p = JSON.parse(JSON.stringify(posesBrut));
    p.squelette.ajouts.push({ id: 'chest', parent: 'head', offset: [0, 0, 0] });
    expect(validerPoses(p, posesJeu.skeletons).ok).toBe(false);
    const q = JSON.parse(JSON.stringify(posesBrut));
    q.squelette.ajouts.unshift({ id: 'avant', parent: 'jaw', offset: [0, 0, 0] });
    expect(validerPoses(q, posesJeu.skeletons).ok).toBe(false);
    const v = JSON.parse(JSON.stringify(visagesBrut));
    v.variantes.A.humain[0].joint = 'inconnu';
    expect(validerVisages(v, idsOs).ok).toBe(false);
  });

  it('couleurs : entrées de palette en jetons existants (jamais de couleur en dur)', () => {
    const jetons = (o) => (typeof o === 'string' ? [o] : o && typeof o === 'object' ? Object.values(o).flatMap(jetons) : []);
    const tous = [...jetons(visagesBrut.palette), ...jetons(persosBrut.persos.camarade.palette), ...persosBrut.persos.camarade.tenues.flatMap((t) => jetons(t.palette))];
    expect(tous.length).toBeGreaterThan(5);
    for (const j of tous.filter((x) => x.startsWith('--'))) expect(jetonsCine.includes(`${j}:`) || jetonsJeu.includes(`${j}:`), j).toBe(true);
    expect(JSON.stringify([visagesBrut, persosBrut, posesBrut])).not.toMatch(/#[0-9a-f]{3,6}\b|rgb\(/i);
  });
});

describe('fichier de choix des visages (data/cinematique/visages-choix.json)', () => {
  it('absent ou invalide : A ; A, B, C reconnus', () => {
    for (const j of [undefined, null, 3, 'B', [], {}, { visage: 'D' }, { visage: 'b' }, { visage: ['B'] }]) expect(lireChoixVisage(j)).toBe('A');
    for (const v of VARIANTES_VISAGE) expect(lireChoixVisage({ visage: v })).toBe(v);
    expect(existsSync('data/cinematique/visages-choix.json')).toBe(true);
    expect(VARIANTES_VISAGE).toContain(lireChoixVisage(lire('data/cinematique/visages-choix.json')));
  });
});

describe('variantes des personnages (gros plan et normal)', () => {
  const construire = (id, niveau, variante, sang = true) => variantePerso({ slots, persos, visages, id, niveau, variante, sang });

  it('budgets : gros plan ≤ 3 000 triangles pour chaque visage et chaque tenue ; normal : visage minimal (≤ 72 triangles de plus que la variante du jeu)', () => {
    for (const id of ['pilote', 'camarade']) {
      for (const v of VARIANTES_VISAGE) {
        const x = construire(id, 'gros-plan', v).variante;
        x.outfits.forEach((_, i) => expect(trianglesVariante(x, i), `${id} ${v} tenue ${i}`).toBeLessThanOrEqual(BUDGET_GROS_PLAN));
      }
      // Visage minimal du niveau normal (yeux de zombie compris) : au plus 72 triangles.
      expect(trianglesVariante({ parts: piecesVisage(visages, { niveau: 'normal', zombie: true }) })).toBeLessThanOrEqual(72);
      for (const n of id === 'pilote' ? ['riche', 'simple'] : []) {
        const x = construire(id, n, 'A');
        const recette = persos.persos[id].depuis.recette;
        const brute = slots.find((s) => s.id === 'joueur').variants.find((y) => y.id === `${recette}${n === 'simple' ? '-simple' : ''}`);
        const base = persos.persos[id].lampe ? avecLampeCoudee(brute) : brute;
        expect(trianglesVariante(x.variante) - trianglesVariante(base), `${id} ${n}`).toBeLessThanOrEqual(72);
      }
    }
  });

  it('pilote : Survivant epoque-A à lampe, genre joueur ; camarade : epoque-C sur un squelette de genre zombie (emplacement marcheur), bandage, tenues humain et zombie', () => {
    const p = construire('pilote', 'gros-plan', 'A');
    expect(p.emplacement).toBe('joueur');
    expect(p.variante).toMatchObject({ kind: 'player', skeleton: 'cine-v2', cine: { variante: 'A', niveau: 'gros-plan', zombie: false } });
    expect(p.variante.parts.some((x) => x.id === 'tlLentille')).toBe(true);
    expect(p.variante.parts.some((x) => x.joint === 'eyeZL')).toBe(false);
    const c = construire('camarade', 'gros-plan', 'B');
    expect(c.emplacement).toBe('marcheur');
    expect(c.variante).toMatchObject({ kind: 'zombie', skeleton: 'cine-v2', cine: { variante: 'B', zombie: true } });
    const marcheur = slots.find((s) => s.id === 'marcheur').variants.find((v) => v.id === 'riche');
    expect(c.variante.posture).toEqual(marcheur.posture);
    expect(c.variante.parts.map((x) => x.id)).toEqual(expect.arrayContaining(['bandage', 'bandageTache', 'trousse', 'm1Dome']));
    expect(c.variante.parts.some((x) => ['gunGrip', 'gunSlide', 'hammerHandle', 'hammerHead'].includes(x.id))).toBe(false);
    expect(c.variante.outfits.map((o) => o.id)).toEqual(['humain', 'zombie']);
    expect(c.variante.outfits[1].palette.peau).toBe('--cine-peau-camarade');
    expect(indiceTenue(c.variante, 'zombie')).toBe(1);
    // Gros plan : oreilles, mains en 3 blocs (moufle retirée), paupières ; normal : moufle du jeu.
    const ids = c.variante.parts.map((x) => x.id);
    expect(ids).toEqual(expect.arrayContaining(['oreilleG', 'oreilleD', 'pouceL', 'indexL', 'doigtsL', 'paupiereL']));
    expect(ids).not.toContain('fingersL');
    expect(construire('camarade', 'riche', 'A').variante.parts.map((x) => x.id)).toContain('fingersL');
  });

  it('sang : à ?sang=0, la tache du menton disparaît et celle du bandage devient de la boue', () => {
    const avec = construire('camarade', 'gros-plan', 'A', true).variante.parts;
    const sans = construire('camarade', 'gros-plan', 'A', false).variante.parts;
    expect(avec.find((x) => x.id === 'mentonTache')).toBeTruthy();
    expect(sans.find((x) => x.id === 'mentonTache')).toBeUndefined();
    expect(avec.find((x) => x.id === 'bandageTache').palette).toBe('tache');
    expect(sans.find((x) => x.id === 'bandageTache').palette).toBe('bandageSale');
  });

  it('pur et déterministe : mêmes entrées, même variante ; entrées gelées jamais modifiées ; emplacements complétés sans toucher la copie', () => {
    for (const n of NIVEAUX_PERSO) expect(construire('camarade', n, 'C')).toEqual(construire('camarade', n, 'C'));
    expect(piecesVisage(visages, { variante: 'Z' })).toEqual(piecesVisage(visages, { variante: 'A' }));
    const v = construire('pilote', 'gros-plan', 'B');
    const plus = ajouterVariantes(slots, [v]);
    expect(plus.find((s) => s.id === 'joueur').variants.at(-1)).toBe(v.variante);
    expect(slots.find((s) => s.id === 'joueur').variants.some((x) => x.id === v.variante.id)).toBe(false);
    expect(varianteVisage(null, visages, { id: 'x' }).parts.length).toBeGreaterThan(0);
  });
});

describe('poses du visage, des mains et transition des yeux', () => {
  it('prises : côté droit en miroir du gauche ; inconnue : ouverte', () => {
    const p = prise(poses, 'poing');
    expect(p.indexR).toEqual([p.indexL[0], -p.indexL[1], -p.indexL[2]]);
    expect(prise(poses, 'inconnue')).toEqual(prise(poses, 'ouverte'));
    expect(Object.keys(p).sort()).toEqual(['digitsL', 'digitsR', 'indexL', 'indexR', 'thumbL', 'thumbR']);
    const m = poseNommee(poses, 'planche-mains');
    expect(m.base).toBe('repos');
    expect(m.angles.shoulderR).toEqual([m.angles.shoulderL[0], -m.angles.shoulderL[1], -m.angles.shoulderL[2]]);
    expect(poseNommee(poses, '_note')).toBe(null);
  });

  it('visage : yeux humains (échelle 1) ou de zombie (échelle 1), jamais les deux pleins ; un personnage sans yeux de zombie les garde humains', () => {
    const h = poseVisage(poses, { yeux: 0, zombie: true });
    const z = poseVisage(poses, { yeux: 1, zombie: true });
    expect(h.scales).toMatchObject({ eyeL: 1, eyeZL: 0, zombie: 0 });
    expect(z.scales).toMatchObject({ eyeL: 0, eyeR: 0, eyeZL: 1, eyeZR: 1, zombie: 1 });
    expect(poseVisage(poses, { yeux: 1, zombie: false }).scales).toMatchObject({ eyeL: 1, eyeZL: 0 });
    expect(poseVisage(poses, { paupieres: 1 }).angles.lidL[0]).toBe(poses.paupiereFermee);
    expect(poseVisage(poses, { paupieres: 7 }).angles.lidL[0]).toBe(poses.paupiereFermee);
    expect(poseVisage(poses, { expression: '???' })).toEqual(poseVisage(poses, { expression: 'neutre' }));
  });

  it('transition : même t → même état ; paupières qui se ferment, peau pâle au spasme, yeux de 0 à 1 ; mouvement réduit : coupe franche au spasme', () => {
    const tr = poses.transitionYeux;
    for (const x of [0, 0.3, 0.8, 1, 1.2, 1.7, 3]) expect(etatTransition(poses, x)).toEqual(etatTransition(poses, x));
    expect(etatTransition(poses, 0)).toMatchObject({ peau: 'humain', yeux: 0, paupieres: 0 });
    expect(etatTransition(poses, tr.fermeture[1] + 0.05)).toMatchObject({ peau: 'humain', yeux: 0, paupieres: 1 });
    expect(etatTransition(poses, tr.spasme).peau).toBe('zombie');
    const milieu = etatTransition(poses, (tr.yeux[0] + tr.yeux[1]) / 2).yeux;
    expect(milieu).toBeGreaterThan(0);
    expect(milieu).toBeLessThan(1);
    expect(etatTransition(poses, tr.duree)).toMatchObject({ peau: 'zombie', yeux: 1, paupieres: tr.paupieresZombie, expression: 'zombie', fini: true });
    // Mouvement réduit : deux états seulement.
    const etats = new Set([0, 0.4, 0.9, 0.99, 1, 1.3, 2, 5].map((x) => JSON.stringify({ ...etatTransition(poses, x, { reduit: true }), fini: undefined })));
    expect(etats.size).toBe(2);
    expect(etatTransition(poses, 0.99, { reduit: true })).toMatchObject({ peau: 'humain', yeux: 0, paupieres: 0 });
    expect(etatTransition(poses, 1, { reduit: true })).toMatchObject({ peau: 'zombie', yeux: 1 });
    expect(etatTransition(poses, Number.NaN)).toEqual(etatTransition(poses, 0));
  });

  it('fusion de poses : les suivantes remplacent, rien n\'est partagé avec les entrées', () => {
    const a = gele({ angles: { head: [1, 0, 0], neck: [0.1, 0, 0] }, scales: { prop: 1 } });
    const b = gele({ angles: { head: [2, 0, 0] }, scales: { eyeL: 0 } });
    const f = fusionnerPoses(a, null, b);
    expect(f).toEqual({ angles: { head: [2, 0, 0], neck: [0.1, 0, 0] }, offsets: {}, scales: { prop: 1, eyeL: 0 } });
    expect(f.angles.neck).not.toBe(a.angles.neck);
  });
});
