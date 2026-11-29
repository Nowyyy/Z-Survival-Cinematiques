// Cinématiques (lot 14a de Z-Survival) : catalogue, timeline du niveau 1 (js/core/cinematique/timeline.js), P-51 intact (js/core/cinematique/avion.js) et
// modeleAvion inchangé (empreinte relevée à la partie A du lot 14a).
import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { DUREE_PLAN_MAX, debutPlan, dureeTotale, estDebloquee, etatA, planIndexA, planPrecedent, planSuivant, sonsEntre, sonsUtilises, validerCatalogue, validerTimeline } from '../../js/core/cinematique/timeline.js';
import { BUDGET, ECHELLE_JEU, ECHELLE_PERSOS, VERRIERE_ARRIERE, avionIntact, poigneeManche } from '../../js/core/cinematique/avion.js';
import { modeleAvion } from '../../js/core/decor-epoque.js';

const lire = (f) => JSON.parse(readFileSync(f, 'utf8'));
const brut = lire('data/cinematique/niveau-1.json');
const catalogue = validerCatalogue(lire('data/cinematique/index.json'));
const lu = validerTimeline(brut);
const tl = lu.valeur;
const sha = (texte) => createHash('sha256').update(texte).digest('hex');
const gele = (o) => {
  Object.freeze(o);
  for (const v of Object.values(o)) if (v && typeof v === 'object' && !Object.isFrozen(v)) gele(v);
  return o;
};

describe('catalogue des cinématiques (data/cinematique/index.json)', () => {
  it('valide, trié par ordre ; chaque fichier existe et donne une timeline valide ; titre en clé game.* du français', () => {
    expect(catalogue.ok, catalogue.erreurs.join(' ; ')).toBe(true);
    const fr = lire('data/i18n/cinematique.json');
    for (const c of catalogue.valeur.cinematiques) {
      expect(validerTimeline(lire(`data/cinematique/${c.fichier}`)).ok, c.id).toBe(true);
      expect(c.titre.startsWith('game.'), c.id).toBe(true);
      expect(typeof fr[c.titre], c.titre).toBe('string');
    }
    expect(catalogue.valeur.cinematiques.map((c) => c.id)).toEqual(['niveau-1']);
    expect(catalogue.valeur.cinematiques[0]).toMatchObject({ ordre: 1, deblocage: { type: 'toujours' }, auPremierLancement: true });
  });

  it('refuse les entrées hostiles sans lever : id en double, fichier avec chemin, ordre absent, déblocage inconnu', () => {
    for (const j of [null, 3, 'x', [], {}, { schema: 1, cinematiques: [] }]) expect(validerCatalogue(j).ok).toBe(false);
    const e = { id: 'a', titre: 'game.x', fichier: 'a.json', ordre: 1, deblocage: { type: 'toujours' } };
    expect(validerCatalogue({ schema: 1, cinematiques: [e, { ...e, ordre: 2 }] }).ok).toBe(false);
    expect(validerCatalogue({ schema: 1, cinematiques: [{ ...e, fichier: '../jeu.json' }] }).ok).toBe(false);
    expect(validerCatalogue({ schema: 1, cinematiques: [{ ...e, fichier: 'b.json' }] }).ok).toBe(false);
    expect(validerCatalogue({ schema: 1, cinematiques: [{ ...e, ordre: undefined }] }).ok).toBe(false);
    expect(validerCatalogue({ schema: 1, cinematiques: [{ ...e, deblocage: { type: 'secret' } }] }).ok).toBe(false);
    expect(validerCatalogue({ schema: 1, cinematiques: [{ ...e, deblocage: { type: 'monde' } }] }).ok).toBe(false);
  });

  it('déblocage (lot 14d) : toujours, monde n, manche n ; jamais sans faits', () => {
    expect(estDebloquee({ deblocage: { type: 'toujours' } })).toBe(true);
    expect(estDebloquee({ deblocage: { type: 'monde', n: 2 } }, { monde: 1 })).toBe(false);
    expect(estDebloquee({ deblocage: { type: 'monde', n: 2 } }, { monde: 2 })).toBe(true);
    expect(estDebloquee({ deblocage: { type: 'manche', n: 10 } }, {})).toBe(false);
    expect(estDebloquee(null)).toBe(false);
  });
});

describe('timeline du niveau 1 (data/cinematique/niveau-1.json)', () => {
  it('valide ; les 12 plans du découpage dans l\'ordre, durées en données (76,5 s depuis les retours 1 : planches raccourcies), débuts cumulés', () => {
    expect(lu.ok, lu.erreurs.join(' ; ')).toBe(true);
    expect(tl.plans.map((p) => p.id)).toEqual(['p01-ciel', 'p02-cockpit', 'p03-camarade', 'p04-lutte', 'p05-crash', 'p06-sortie', 'p07-camarade-zombie', 'p08-colt', 'p09-silhouettes', 'p10-fenetre', 'p11-planches', 'p12-fin']);
    expect(tl.plans.map((p) => p.duree)).toEqual([6, 6, 5, 7, 4, 7, 7, 6, 7, 6, 5.5, 10]);
    expect(dureeTotale(tl)).toBe(76.5);
    let debut = 0;
    for (const p of tl.plans) {
      expect(p.debut, p.id).toBe(debut);
      expect(p.duree).toBeLessThanOrEqual(DUREE_PLAN_MAX);
      debut += p.duree;
    }
    // Textes : nom de chaque plan et pièces provisoires en clés dev.* du français.
    const fr = lire('data/i18n/cinematique.json');
    for (const p of tl.plans) for (const k of [p.nom, ...p.provisoire]) expect(typeof fr[k], k).toBe('string');
  });

  it('décors (P1) : plans 1 à 4 sur le plateau de vol, avion intact à 35 unités par mètre ; plans 5 à 12 sur la carte du jeu, avion du crash à 22', () => {
    expect(tl.plans.map((p) => p.decor)).toEqual([...Array(4).fill('vol'), ...Array(8).fill('carte')]);
    expect(tl.acteurs['avion-vol']).toMatchObject({ modele: 'avion-intact', echelle: ECHELLE_PERSOS });
    expect(tl.acteurs['avion-crash']).toMatchObject({ modele: 'avion-intact', echelle: ECHELLE_JEU });
    for (const p of tl.plans) for (const id of Object.keys(p.acteurs)) if (tl.acteurs[id].attache) expect(p.decor, `${p.id} ${id}`).toBe('vol');
  });

  it('personnages (P2) : pilote = Survivant (epoque-A, tenue standard, lampe) ; camarade = epoque-C en tenue boue, non jouable ; variantes existantes', () => {
    const recettes = lire('data/game/persos-epoque.json').variantes;
    const existe = (slot, id) => recettes.some((v) => v.slot === slot && v.id === id) || recettes.some((v) => v.id === id);
    for (const id of ['pilote', 'pilote-vol']) expect(tl.acteurs[id]).toMatchObject({ modele: 'perso', variante: 'epoque-A', tenue: 'standard', lampe: true });
    for (const id of ['camarade', 'camarade-vol']) expect(tl.acteurs[id]).toMatchObject({ variante: 'epoque-C', tenue: 'boue', cine: 'camarade' });
    // Lot 14b (partie D) : au sol, le camarade est un zombie (recette de la cinématique sur l'emplacement du marcheur).
    expect(tl.acteurs.camarade).toMatchObject({ modele: 'zombie', type: 'marcheur' });
    for (const [id, a] of Object.entries(tl.acteurs)) if (a.modele === 'perso' || a.modele === 'zombie') expect(existe(a.modele === 'zombie' ? a.type : 'joueur', a.variante), id).toBe(true);
  });

  it('fenêtre F4 (P5) : ouverte au plan 10 ; au plan 11 (retours 2), deux planches par geste de réparation, propre à la cinématique ; fenêtre à planches au plan 12', () => {
    const fenetres = lire('data/game/maps/rez-de-chaussee/world.json').windows.map((w) => w.id);
    expect(fenetres).toContain(tl.fenetreDefaut.id);
    expect(tl.fenetreDefaut.id).toBe('F4');
    const p10 = tl.plans[9];
    const p11 = tl.plans[10];
    expect(etatA(tl, p10.debut + 3).fenetre.planches).toBe(0);
    // Lot 14b-E : les deux planches paraissent quand le pilote les plaque (0,85 et 2,65 s), puis il les cloue (témoin de réparation).
    const planches = [0.5, 1, 2.2, 3, 5.4].map((x) => etatA(tl, p11.debut + x).fenetre.planches);
    expect(planches).toEqual([0, 2, 2, 4, 4]);
    expect(etatA(tl, p11.debut + 1.5).fenetre.reparation).toBeGreaterThan(0.4);
    expect(etatA(tl, 76).fenetre.planches).toBe(4);
  });

  it('feu de l\'épave (P4) : flammes pendant les plans 5 (après l\'impact) à 9, éteintes à la fin du plan 12 (fumée seule du jeu)', () => {
    for (const i of [5, 6, 7, 8]) expect(etatA(tl, tl.plans[i].debut + 1).feu, tl.plans[i].id).toBe(1);
    expect(etatA(tl, tl.plans[4].debut + 3).feu).toBe(1);
    expect(etatA(tl, tl.plans[4].debut + 0.5).feu).toBe(0);
    expect(etatA(tl, 80).feu).toBe(0);
  });

  it('épave du jeu (retours 1) : cachée au plan 5 jusqu\'à l\'impact (l\'avion de la cinématique arrive à sa place), montrée partout ailleurs', () => {
    const p5 = tl.plans[4];
    expect(etatA(tl, p5.debut + 0.5).epave).toBe(false);
    expect(etatA(tl, p5.debut + 1.4).epave).toBe(false);
    expect(etatA(tl, p5.debut + 2).epave).toBe(true);
    for (const p of tl.plans.filter((q) => q.id !== 'p05-crash')) expect(etatA(tl, p.debut + p.duree / 2).epave, p.id).toBe(true);
  });

  it('sorties de l\'épave (retours 1, puis lot 14b-D) : aucun vol ; le pilote part du rebord du cockpit et ne fait que descendre ; jamais plus haut que le rebord', () => {
    for (const i of [5, 6]) {
      const p = tl.plans[i];
      let avant = Infinity;
      for (let x = 0; x <= p.duree; x += 0.1) {
        for (const a of etatA(tl, p.debut + x).acteurs) {
          if (!a.cine) continue;
          expect(a.position[2], `${p.id} ${a.id} ${x}`).toBeLessThanOrEqual(22);
          if (a.id === 'pilote' && i === 5) {
            expect(a.position[2]).toBeLessThanOrEqual(avant + 1e-9);
            avant = a.position[2];
          }
        }
      }
    }
    expect(etatA(tl, tl.plans[5].debut + 3).acteurs.find((a) => a.id === 'pilote').position[2]).toBe(0);
  });

  it('figurants (P12) : au plus 8 silhouettes en Élevé, 10 en Moyen et Faible au plan 9', () => {
    const p9 = tl.plans[8];
    const silhouettes = (max) => etatA(tl, p9.debut + 4, { maxFigurants: max }).acteurs.filter((a) => a.id.startsWith('silhouette-') && a.visible).length;
    expect(tl.figurants).toEqual({ faible: 10, moyen: 10, eleve: 8 });
    expect(silhouettes(tl.figurants.eleve)).toBe(8);
    expect(silhouettes(tl.figurants.moyen)).toBe(10);
  });

  it('sons provisoires (P10) : ids de data/game/sounds.json, ou du menu (ouv-explosion, ouv-souffle) pour le crash ; tous marqués provisoires ; aucun avant 0', () => {
    const jeu = new Set(lire('data/game/sounds.json').sounds.map((s) => s.id));
    const menu = new Set(lire('data/menu/sons.json').sons.map((s) => s.id));
    for (const s of sonsUtilises(tl)) expect(s.source === 'menu' ? menu.has(s.son) : jeu.has(s.son), `${s.source}:${s.son}`).toBe(true);
    expect(sonsUtilises(tl).filter((s) => s.source === 'menu').map((s) => s.son).sort()).toEqual(['ouv-explosion', 'ouv-souffle']);
    const tous = sonsEntre(tl, -1, 80);
    expect(tous.length).toBeGreaterThan(20);
    expect(tous.every((s) => s.provisoire === true)).toBe(true);
    expect(tous.map((s) => s.t)).toEqual([...tous.map((s) => s.t)].sort((a, b) => a - b));
    expect(sonsEntre(tl, 0, 0)).toEqual([]);
    expect(sonsEntre(tl, -1, 0).map((s) => s.son)).toEqual(['ambiance-vent']);
    // ]t0, t1] : découpe sans double ni oubli.
    const morceaux = [];
    for (let x = -1; x < 80; x += 0.37) morceaux.push(...sonsEntre(tl, x, Math.min(80, x + 0.37)));
    expect(morceaux.length).toBe(tous.length);
  });
});

describe('évaluation pure t → état', () => {
  it('déterministe : même t → même état, quel que soit l\'ordre des appels ; ne modifie pas la timeline', () => {
    const fige = gele(structuredClone(tl));
    const temps = [0, 3.3, 11.9, 20.2, 24.7, 33, 41.5, 45.2, 52, 58.6, 66.1, 75, 80];
    const a = temps.map((x) => etatA(fige, x));
    const b = [...temps].reverse().map((x) => etatA(fige, x)).reverse();
    expect(b).toEqual(a);
    expect(etatA(fige, 12.5)).toEqual(etatA(tl, 12.5));
  });

  it('plan au temps t, navigation entre plans (précédent : début du plan, puis plan d\'avant ; suivant ; bornes)', () => {
    expect(planIndexA(tl, -5)).toBe(0);
    expect(planIndexA(tl, 6)).toBe(1);
    expect(planIndexA(tl, 80)).toBe(11);
    expect(planIndexA(tl, 76.5)).toBe(11);
    expect(planIndexA(tl, Number.NaN)).toBe(0);
    expect(planSuivant(tl, 0)).toBe(6);
    expect(planSuivant(tl, 75)).toBe(76.5);
    expect(planPrecedent(tl, 14)).toBe(12);
    expect(planPrecedent(tl, 12.2)).toBe(6);
    expect(planPrecedent(tl, 0.1)).toBe(0);
    expect(debutPlan(tl, 4)).toBe(24);
    expect(debutPlan(tl, 99)).toBe(66.5);
  });

  it('acteurs : seuls ceux du plan ; personnages attachés à l\'avion au plateau de vol ; Colt ramassé au plan 8 (le pilote armé le remplace)', () => {
    const ids = (x) => etatA(tl, x).acteurs.filter((a) => a.visible).map((a) => a.id).sort();
    expect(ids(3)).toEqual(['avion-vol', 'camarade-vol', 'pilote-vol']);
    expect(ids(30)).toEqual(['colt', 'pilote']);
    expect(ids(42 + 1)).toEqual(['camarade', 'colt', 'pilote']);
    expect(ids(42 + 4)).toEqual(['camarade', 'pilote']); // lot 14b-D : le Colt est ramassé, plus de changement de personnage
    expect(etatA(tl, 42 + 4).acteurs.find((a) => a.id === 'pilote').objet).toBe('colt');
    const p = etatA(tl, 58).acteurs.find((a) => a.id === 'pilote');
    expect(p.pose).toBe('course');
    expect(p.objet).toBe('colt');
    expect(p.position[0]).toBeGreaterThan(1612);
  });

  it('phase continue : une vitesse fait avancer la phase sans saut aux clés qui ne la redonnent pas ; sans vitesse, interpolée', () => {
    // Plan 6 (lot 14b-D) : le pilote rampe à vitesse constante depuis 4,2 s, clé de position à 6,8 s sans phase (aucun saut).
    const p6 = tl.plans[5];
    const v = brut.plans[5].acteurs.pilote.find((k) => k.pose === 'rampe').vitesse;
    const avance = [4.4, 5.4, 6.9].map((x) => etatA(tl, p6.debut + x).acteurs.find((a) => a.id === 'pilote').phase);
    expect(avance[1] - avance[0]).toBeCloseTo(v, 5);
    expect(avance[2] - avance[1]).toBeCloseTo(v * 1.5, 5);
    // Plan 8 : chute du zombie touché (mortArriere) de la phase 0 à 1 en 1,2 s.
    const mort = etatA(tl, 42 + 4.35 + 0.6).acteurs.find((a) => a.id === 'camarade');
    expect(mort.pose).toBe('mortArriere');
    expect(mort.phase).toBeCloseTo(0.5, 2);
  });

  it('mouvement réduit : aucune secousse ; un mouvement de caméra rapide devient une coupe franche', () => {
    const p3 = tl.plans[2];
    // Secousse du spasme (plan 3, de 3,2 à 3,4 s).
    const normal = etatA(tl, p3.debut + 3.3);
    const reduit = etatA(tl, p3.debut + 3.3, { reduit: true });
    expect(normal.camera.position).not.toEqual(reduit.camera.position);
    const rapide = validerTimeline({
      schema: 1, id: 'essai', acteurs: {}, reduit: { vitesseMax: 100, angleMax: 60 },
      plans: [{ id: 'p01-a', nom: 'dev.x', duree: 2, decor: 'carte', cameras: [{ t: 0, position: [0, 0, 10], cible: [100, 0, 0], focale: 35 }, { t: 1, position: [500, 0, 10], cible: [600, 0, 0], focale: 35 }] }],
    }).valeur;
    expect(etatA(rapide, 0.5).camera.position[0]).toBe(250);
    expect(etatA(rapide, 0.5, { reduit: true }).camera.position[0]).toBe(0);
    expect(etatA(rapide, 1.5, { reduit: true }).camera.position[0]).toBe(500);
  });

  it('données hostiles : aucune exception, refus motivé', () => {
    for (const j of [null, 1, 'x', [], {}, { schema: 1, id: 'a', acteurs: {}, plans: [{}] }]) {
      const r = validerTimeline(j);
      expect(r.ok).toBe(false);
      expect(r.erreurs.length).toBeGreaterThan(0);
    }
    const pose = structuredClone(brut);
    pose.plans[0].acteurs['pilote-vol'][0].pose = 'danse';
    expect(validerTimeline(pose).erreurs.join()).toMatch(/pose inconnue/);
    const desordre = structuredClone(brut);
    desordre.plans[0].cameras.reverse();
    expect(validerTimeline(desordre).ok).toBe(false);
    expect(etatA(null, 3)).toBe(null);
  });
});

describe('P-51 intact (js/core/cinematique/avion.js), à partir de modeleAvion sans le modifier', () => {
  const a = avionIntact();
  const parts = new Set(a.corps.map((t) => t.part));
  it('sans aile arrachée ni hélice tordue ; aile gauche entière (miroir de l\'aile droite) ; marquages du jeu gardés', () => {
    for (const p of ['moignon-g', 'pale-1a', 'pale-4b']) expect(parts.has(p), p).toBe(false);
    for (const p of ['fuselage-1', 'fuselage-4', 'verriere', 'aile-d', 'aile-g', 'derive', 'stab-g', 'stab-d', 'etoile-aile', 'etoile-flanc', 'numero']) expect(parts.has(p), p).toBe(true);
    const z = (id) => a.corps.filter((t) => t.part === id).flatMap((t) => t.p.map((q) => q[2]));
    expect(Math.min(...z('aile-g'))).toBeCloseTo(-Math.max(...z('aile-d')), 3);
    expect(a.corps.filter((t) => t.part === 'aile-g').length).toBe(a.corps.filter((t) => t.part === 'aile-d').length);
  });

  it('en vol : aucune coupe au sol (écope entière sous le ventre) ; verrière allongée de −1,6 à 1,0 m ; deux sièges ; hélice droite et disque', () => {
    const m = (v) => v / ECHELLE_PERSOS;
    expect(Math.min(...a.corps.flatMap((t) => t.p.map((q) => q[1])))).toBeLessThan(0);
    const xs = a.corps.filter((t) => t.part === 'verriere').flatMap((t) => t.p.map((q) => m(q[0])));
    expect(Math.min(...xs)).toBeCloseTo(VERRIERE_ARRIERE, 3);
    expect(Math.max(...xs)).toBeCloseTo(1.0, 3);
    for (const p of ['siege-pilote-assise', 'siege-arriere-assise', 'siege-arriere-dossier', 'tableau-de-bord', 'manette']) expect(parts.has(p), p).toBe(true);
    // Lot 14b (partie C) : manche à part (il pivote), poignée qui avance quand on le pousse ; places sur l'assise des sièges.
    expect(a.manche.triangles.length).toBe(12);
    expect(poigneeManche(ECHELLE_PERSOS, 20)[0]).toBeGreaterThan(poigneeManche(ECHELLE_PERSOS, 0)[0]);
    expect(poigneeManche(ECHELLE_PERSOS, 0)).toEqual([21.175, 36.75, 0]);
    expect(a.places.pilote[1]).toBeCloseTo(0.85 * ECHELLE_PERSOS, 3);
    expect(a.helice.pales.length).toBe(48);
    expect(new Set(a.helice.pales.map((t) => t.part)).size).toBe(4);
    expect(a.helice.disque.length).toBeGreaterThan(0);
    expect(a.places.arriere[0]).toBeLessThan(a.places.pilote[0]);
  });

  it('budgets : extérieur ≤ 700 triangles, avec le cockpit ≤ 1 500 ; échelle 35 (vol) et 22 (crash, épave du jeu)', () => {
    expect(a.stats.exterieur).toBeLessThanOrEqual(BUDGET.exterieur);
    expect(a.stats.total).toBeLessThanOrEqual(BUDGET.cockpit);
    const b = avionIntact({ echelle: ECHELLE_JEU, cockpit: false });
    expect(b.stats.cockpit).toBe(0);
    const span = (x) => Math.max(...x.corps.flatMap((t) => t.p.map((q) => q[2])));
    expect(span(a) / span(b)).toBeCloseTo(ECHELLE_PERSOS / ECHELLE_JEU, 2);
    expect(avionIntact()).toEqual(a); // déterministe
  });
});

describe('modeleAvion inchangé', () => {
  // Empreinte relevée à la partie A du lot 14a : le P-51 intact est construit à partir de modeleAvion, jamais modifié (l'épave de la carte du jeu ne
  // change pas). Les autres fichiers de la copie figée sont vérifiés par tests/unit/copie-jeu.test.js.
  it('modeleAvion(\'p51\') donne toujours le même modèle', () => {
    expect(sha(JSON.stringify(modeleAvion('p51')))).toBe('c6b71612a8acd862adfdf9920c2bccf231e743f6e9ff3abada62480656837caa');
  });
});
