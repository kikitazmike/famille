// Astuces maison : nettoyage, taches, odeurs, insectes, astuces de grand-mère (sans IA, sans réseau)

export const PIECES = [
  ['cuisine', 'Cuisine', '🍳'], ['bain', 'Salle de bain', '🛁'], ['linge', 'Linge & taches', '👕'],
  ['sols', 'Sols & vitres', '🪟'], ['insectes', 'Insectes', '🐜'], ['divers', 'Divers', '✨']
];
export const PRODUITS = ['Vinaigre blanc', 'Bicarbonate', 'Percarbonate', 'Savon noir', 'Savon de Marseille', 'Citron', 'Cristaux de soude', 'Sel', 'Lavande'];

// Sources : astuces vérifiées par un organisme officiel ou un test de laboratoire, sinon « astuce de grand-mère »
export const SOURCES = {
  ademe: { nom: 'ADEME', detail: 'Agence de la transition écologique', url: 'https://agirpourlatransition.ademe.fr/particuliers/amenager-maison/entretenir/ingredients-base-menage-ecologique' },
  anses: { nom: 'Anses', detail: 'Agence nationale de sécurité sanitaire', url: 'https://www.anses.fr/fr/content/desherbant-fait-maison-ne-jamais-melanger-javel-et-vinaigre' },
  sante: { nom: 'Santé.fr', detail: 'Service public d’information en santé', url: 'https://www.sante.fr/enbref-6-conseils-pour-faire-vos-produits-maison-en-toute-securite' },
  qc: { nom: 'Que Choisir', detail: 'tests en laboratoire', url: 'https://www.quechoisir.org/conseils-lessives-conseils-n6091/' },
  fabricant: { nom: 'Mode d’emploi des fabricants', detail: 'dosages indiqués sur les paquets', url: null },
  gm: { nom: 'Astuce de grand-mère', detail: 'non vérifiée par un organisme', url: null },
  famille: { nom: 'Astuce de la famille', detail: '', url: null }
};
export const sourceDe = (a) => SOURCES[(a && a.src) || 'gm'] || SOURCES.gm;
export const verifiee = (a) => ['ademe', 'anses', 'sante', 'qc'].includes(a && a.src);

const A = (id, cat, prods, titre, besoin, etapes, attention, src = 'gm') => ({ id, cat, prods, titre, besoin, etapes, attention, src });

const BASE = [
  // Cuisine
  A('bouilloire', 'cuisine', ['Vinaigre blanc'], 'Détartrer la bouilloire', 'Vinaigre blanc',
    ['Remplir la bouilloire moitié eau, moitié vinaigre blanc.', 'Faire bouillir, puis laisser agir 1 heure, bouilloire débranchée.', 'Vider, rincer, puis faire bouillir une fois de l’eau claire et la jeter.'],
    'aérer pendant l’ébullition. Pas sur une bouilloire en aluminium.'),
  A('four', 'cuisine', ['Bicarbonate', 'Vinaigre blanc'], 'Four très sale', 'Bicarbonate, vinaigre blanc',
    ['Faire une pâte avec du bicarbonate et un peu d’eau.', 'L’étaler à l’intérieur du four froid et laisser toute la nuit.', 'Retirer avec une éponge humide, finir avec un peu de vinaigre blanc.'],
    'ne pas mettre de pâte sur les résistances.'),
  A('microondes', 'cuisine', ['Citron'], 'Micro-ondes sale ou qui sent', 'Un citron, un bol d’eau',
    ['Mettre un bol d’eau avec le jus et les moitiés d’un citron.', 'Chauffer 3 minutes, laisser la porte fermée 5 minutes.', 'Essuyer : la vapeur a décollé les salissures.'],
    'le bol est brûlant : utiliser une manique.'),
  A('hotte', 'cuisine', ['Cristaux de soude'], 'Filtre de hotte gras', 'Cristaux de soude, eau très chaude',
    ['Remplir l’évier d’eau très chaude.', 'Ajouter 3 cuillères à soupe de cristaux de soude.', 'Laisser tremper le filtre 15 minutes, brosser, rincer.'],
    'porter des gants. Pas plus de 15 minutes sur un filtre en aluminium.'),
  A('plaques', 'cuisine', ['Bicarbonate'], 'Plaques de cuisson grasses', 'Bicarbonate, liquide vaisselle',
    ['Saupoudrer de bicarbonate.', 'Frotter avec une éponge douce et un peu de liquide vaisselle.', 'Rincer et sécher.'],
    'plaques froides seulement. Pas d’éponge grattante sur la vitrocéramique.'),
  A('poele', 'cuisine', ['Bicarbonate'], 'Poêle ou casserole brûlée', 'Bicarbonate, eau',
    ['Couvrir le fond d’eau et ajouter 2 cuillères à soupe de bicarbonate.', 'Faire bouillir 10 minutes.', 'Laisser refroidir puis frotter.'],
    'pas de grattoir sur une poêle antiadhésive.'),
  A('frigo', 'cuisine', ['Bicarbonate', 'Vinaigre blanc'], 'Frigo qui sent', 'Bicarbonate, vinaigre blanc',
    ['Jeter l’aliment en cause.', 'Nettoyer les parois avec un peu de vinaigre blanc dilué dans de l’eau.', 'Poser une coupelle avec 2 ou 3 cuillères à soupe de bicarbonate, à changer chaque mois.'],
    'ne jamais mélanger vinaigre et javel.'),
  A('planche', 'cuisine', ['Citron', 'Sel'], 'Planche à découper qui sent', 'Gros sel, un demi-citron',
    ['Saupoudrer la planche de gros sel.', 'Frotter avec le demi-citron.', 'Rincer à l’eau chaude et laisser sécher debout.'],
    'pas de planche en bois au lave-vaisselle.'),
  A('evier', 'cuisine', ['Cristaux de soude'], 'Évier ou canalisation qui sent', 'Cristaux de soude, eau chaude',
    ['Verser 2 cuillères à soupe de cristaux de soude dans l’évacuation.', 'Verser un litre d’eau très chaude par-dessus.', 'Laisser agir 30 minutes puis rincer.'],
    'porter des gants, les cristaux irritent la peau. Ne pas mélanger avec la javel.'),
  A('inox', 'cuisine', ['Vinaigre blanc'], 'Inox terne (évier, électroménager)', 'Vinaigre blanc, chiffon microfibre',
    ['Vaporiser un peu de vinaigre blanc.', 'Essuyer dans le sens du brossé de l’inox.', 'Finir avec un chiffon sec.'],
    'ne pas utiliser d’éponge grattante, elle raye l’inox.'),
  // Salle de bain
  A('robinet', 'bain', ['Vinaigre blanc'], 'Calcaire sur le robinet', 'Vinaigre blanc',
    ['Imbiber un chiffon de vinaigre blanc.', 'L’enrouler autour du robinet 30 minutes à 1 heure.', 'Frotter, rincer et essuyer.'],
    'pas de vinaigre sur la pierre naturelle (marbre) : il l’abîme.'),
  A('pommeau', 'bain', ['Vinaigre blanc'], 'Pommeau de douche entartré', 'Vinaigre blanc, un sac plastique',
    ['Remplir un sac plastique de vinaigre blanc.', 'L’attacher autour du pommeau pour qu’il trempe toute la nuit.', 'Rincer en faisant couler l’eau chaude.'],
    'sur un pommeau doré ou fragile, limiter à 1 heure.'),
  A('wc', 'bain', ['Vinaigre blanc'], 'Tartre dans les WC', 'Vinaigre blanc chaud',
    ['Vider l’eau de la cuvette avec la brosse.', 'Verser un litre de vinaigre blanc chaud (pas bouillant).', 'Laisser toute la nuit puis frotter.'],
    'jamais avec de la javel ou un autre produit WC dans la cuvette.'),
  A('paroi', 'bain', ['Vinaigre blanc'], 'Paroi de douche blanchie', 'Vinaigre blanc, raclette',
    ['Vaporiser du vinaigre blanc pur.', 'Laisser agir 15 minutes.', 'Rincer et passer la raclette.'],
    'passer la raclette après chaque douche évite que ça revienne.'),
  A('joints', 'bain', ['Bicarbonate'], 'Joints noircis', 'Bicarbonate, vieille brosse à dents',
    ['Faire une pâte : bicarbonate et un peu d’eau.', 'L’étaler sur les joints, laisser 30 minutes.', 'Frotter à la brosse à dents et rincer.'],
    'si les joints restent noirs (moisissure en profondeur), il faut les refaire.'),
  A('miroir', 'bain', ['Vinaigre blanc'], 'Miroir sans traces', 'Eau, vinaigre blanc, chiffon microfibre',
    ['Mélanger moitié eau, moitié vinaigre blanc dans un vaporisateur.', 'Vaporiser légèrement.', 'Essuyer avec un chiffon microfibre sec.'],
    'ne pas vaporiser sur le bord du miroir : ça abîme le tain.'),
  // Linge
  A('col', 'linge', ['Savon de Marseille'], 'Col de chemise jauni', 'Savon de Marseille',
    ['Mouiller le col.', 'Frotter avec du savon de Marseille et laisser agir 30 minutes.', 'Laver en machine comme d’habitude.'],
    'tester d’abord sur un tissu de couleur.'),
  A('frotter', 'linge', ['Savon de Marseille'], 'Taches : frotter, puis laver à 40 °C', 'Savon de Marseille',
    ['Mouiller la tache et la frotter avec du savon de Marseille.', 'Laver en machine à 40 °C, voire 30 °C : c’est suffisant avec les lessives actuelles.', 'Garder le 60 °C pour le linge de maison et le linge de bébé.'],
    'le bicarbonate est quasiment sans effet sur les taches grasses, de café ou de vin (test Que Choisir).', 'qc'),
  A('blanc', 'linge', ['Percarbonate'], 'Raviver le linge blanc', 'Percarbonate de soude',
    ['En machine : 1 à 2 cuillères à soupe de percarbonate dans le tambour, avec la lessive.', 'Lancer un lavage à 40 °C minimum (60 °C pour le meilleur résultat).', 'Linge très gris : le faire tremper une nuit dans 3 litres d’eau chaude (40 °C) avec 2 cuillères à soupe.'],
    'gants conseillés. Pas sur la laine ni la soie. Couleurs : 30 minutes de trempage maximum. Ne pas mélanger avec du vinaigre ni de la javel.', 'fabricant'),
  A('adoucissant', 'linge', ['Vinaigre blanc'], 'Adoucissant naturel', 'Vinaigre blanc',
    ['Verser un petit verre de vinaigre blanc dans le bac à adoucissant.', 'Lancer le lavage normal : l’odeur disparaît au séchage.'],
    'ne pas mettre en même temps qu’un produit javellisé.'),
  // Sols & vitres
  A('carrelage', 'sols', ['Savon noir'], 'Lavage des sols carrelés', 'Savon noir',
    ['Diluer une cuillère à soupe de savon noir dans un seau d’eau chaude.', 'Laver à la serpillière bien essorée.', 'Pas besoin de rincer.'],
    'pas sur le parquet vitrifié : trop d’eau l’abîme.', 'ademe'),
  A('vitres', 'sols', ['Vinaigre blanc'], 'Vitres sans traces', 'Eau, vinaigre blanc, papier journal',
    ['Mélanger moitié eau, moitié vinaigre blanc.', 'Laver la vitre avec une éponge, puis passer la raclette.', 'Finir les traces au papier journal froissé.'],
    'éviter de faire les vitres en plein soleil : ça sèche trop vite et laisse des traces.'),
  A('parquet', 'sols', ['Savon noir'], 'Entretenir un parquet', 'Savon noir',
    ['Diluer une cuillère à café de savon noir dans 5 litres d’eau tiède.', 'Passer une serpillière très bien essorée.', 'Laisser sécher en aérant.'],
    'jamais de seau d’eau directement sur le parquet.'),
  A('moquette', 'sols', ['Bicarbonate'], 'Moquette ou tapis qui sent', 'Bicarbonate',
    ['Saupoudrer le tapis de bicarbonate.', 'Laisser toute la nuit.', 'Passer l’aspirateur.'],
    'tester d’abord sur un coin caché si le tapis est foncé.'),
  // Insectes
  A('fourmis', 'insectes', ['Vinaigre blanc'], 'Fourmis dans la maison', 'Vinaigre blanc',
    ['Repérer leur chemin et le laver au vinaigre blanc : elles perdent leur piste.', 'Boucher le point d’entrée.', 'Ne laisser ni miettes ni sucre à portée.'],
    'recommencer plusieurs jours de suite.'),
  A('mites', 'insectes', ['Lavande'], 'Mites dans l’armoire', 'Lavande ou clous de girofle',
    ['Vider et aspirer l’armoire, coins compris.', 'Laver les vêtements touchés à 60 °C si possible.', 'Poser des sachets de lavande ou de clous de girofle.'],
    'les sachets éloignent les mites mais ne tuent pas les larves : le lavage compte d’abord.'),
  A('moucherons', 'insectes', [], 'Moucherons dans la cuisine', 'Vinaigre de cidre, liquide vaisselle',
    ['Remplir un petit verre de vinaigre de cidre.', 'Ajouter une goutte de liquide vaisselle.', 'Le poser près des fruits ou de la poubelle.'],
    'jeter les fruits trop mûrs, ce sont eux qui les attirent.'),
  A('pucerons', 'insectes', ['Savon noir'], 'Pucerons sur les plantes', 'Savon noir',
    ['Diluer une cuillère à soupe de savon noir liquide dans un litre d’eau.', 'Vaporiser sur les feuilles, dessous compris.', 'Recommencer 2 ou 3 jours plus tard.'],
    'vaporiser le soir, pas en plein soleil.'),
  A('moustiques', 'insectes', ['Citron'], 'Éloigner les moustiques', 'Citron, clous de girofle',
    ['Piquer quelques clous de girofle dans un demi-citron.', 'Le poser près de la fenêtre ou du lit.', 'Le changer tous les 2 ou 3 jours.'],
    'ça éloigne, mais une moustiquaire reste le plus efficace.'),
  // Divers
  A('poubelle', 'divers', ['Vinaigre blanc', 'Bicarbonate'], 'Poubelle qui sent', 'Vinaigre blanc, bicarbonate',
    ['Laver la poubelle au vinaigre blanc et la laisser sécher.', 'Saupoudrer un peu de bicarbonate au fond avant de mettre le sac.'],
    'ne jamais mélanger vinaigre et javel.'),
  A('chaussures', 'divers', ['Bicarbonate'], 'Chaussures qui sentent', 'Bicarbonate',
    ['Saupoudrer une cuillère de bicarbonate dans chaque chaussure.', 'Laisser toute la nuit.', 'Secouer le matin.'],
    'sur le cuir foncé, tester d’abord : le bicarbonate peut laisser des traces blanches.'),
  A('argenterie', 'divers', ['Bicarbonate'], 'Couverts en argent noircis', 'Papier aluminium, bicarbonate, eau chaude',
    ['Tapisser un bac de papier aluminium.', 'Ajouter de l’eau très chaude et 2 cuillères à soupe de bicarbonate.', 'Plonger les couverts 5 minutes, rincer et sécher.'],
    'pas pour les objets seulement plaqués argent très abîmés.'),
  A('lavelinge', 'divers', ['Vinaigre blanc'], 'Lave-linge qui sent', 'Vinaigre blanc',
    ['Verser 1 litre de vinaigre blanc dans le tambour vide.', 'Lancer un programme à 60 °C sans linge.', 'Nettoyer aussi le joint de la porte.'],
    'une fois par mois suffit, pas plus souvent.'),
  // Vérifiées (ADEME, Anses, Santé.fr, Que Choisir)
  A('four-citron', 'cuisine', ['Citron'], 'Four qui sent ou un peu sale', 'Deux citrons',
    ['Presser le jus de deux citrons dans un plat allant au four.', 'Mettre le plat dans le four allumé pendant 20 minutes.', 'Éteindre, laisser reposer, puis essuyer les parois avec un chiffon humide.'],
    'attendre que le four ait un peu refroidi avant d’essuyer.', 'ademe'),
  A('cafetiere', 'cuisine', ['Vinaigre blanc'], 'Détartrer la cafetière', 'Vinaigre blanc',
    ['Remplir le réservoir moitié eau, moitié vinaigre blanc.', 'Faire passer comme un café, sans café.', 'Faire passer ensuite deux fois de l’eau claire.'],
    'vérifier la notice : certaines machines à capsules demandent leur propre détartrant.', 'ademe'),
  A('casseroles', 'cuisine', ['Vinaigre blanc'], 'Casseroles ternes ou tachées de calcaire', 'Vinaigre blanc',
    ['Verser un fond de vinaigre blanc dans la casserole.', 'Laisser agir 30 minutes.', 'Frotter, puis rincer à l’eau.'],
    'pas sur l’aluminium ni la fonte brute.', 'ademe'),
  A('marc-cafe', 'divers', [], 'Mauvaises odeurs dans un placard ou le frigo', 'Marc de café bien sec',
    ['Faire sécher le marc de café.', 'Le mettre dans une coupelle ouverte.', 'Le poser dans le placard ou le frigo, à changer chaque semaine.'],
    'le marc humide peut moisir : bien le sécher avant.', 'ademe'),
  A('canalisation', 'bain', [], 'Évier ou lavabo bouché', 'Une ventouse, un furet',
    ['Enlever l’eau stagnante et ce qui est visible dans la bonde.', 'Pomper fort avec la ventouse, en bouchant le trop-plein avec un chiffon.', 'Si ça résiste, passer un furet dans le tuyau.'],
    'éviter les déboucheurs chimiques : ils sont corrosifs et dangereux à mélanger.', 'ademe'),
  A('bois', 'divers', [], 'Nourrir un meuble en bois', 'Huile de lin',
    ['Dépoussiérer le meuble.', 'Appliquer un peu d’huile de lin avec un chiffon, dans le sens du bois.', 'Laisser pénétrer puis essuyer l’excédent.'],
    'les chiffons imbibés d’huile de lin peuvent s’enflammer seuls : les laisser sécher à plat dehors ou les mettre dans un bocal d’eau fermé.', 'ademe'),
  A('vapeur', 'sols', [], 'Nettoyer sans produit', 'Un nettoyeur vapeur',
    ['Passer le nettoyeur vapeur sur les sols carrelés et les vitres.', 'La vapeur dégraisse sans produit chimique.', 'Essuyer les vitres avec une microfibre sèche.'],
    'pas de vapeur sur le parquet ni sur les sols plastiques collés.', 'ademe'),
  A('javel-vinaigre', 'divers', ['Vinaigre blanc'], 'Ne jamais mélanger javel et vinaigre', '—',
    ['Javel + vinaigre (ou un détartrant) dégage du chlore gazeux, très toxique.', 'Rincer à l’eau claire entre deux produits différents.', 'Ne jamais diluer la javel dans de l’eau chaude.'],
    'en cas de malaise : aérer, sortir de la pièce et appeler le 15, le 112 ou un centre antipoison (01 45 42 59 59).', 'anses'),
  A('contenant', 'divers', [], 'Bien ranger ses produits ménagers', 'Les flacons d’origine, des étiquettes',
    ['Garder chaque produit dans son flacon d’origine.', 'Si vous faites un produit maison, l’étiqueter clairement, jamais dans une bouteille alimentaire.', 'Ranger les produits hors de portée des enfants, jamais au frigo.'],
    'beaucoup d’intoxications viennent d’un produit transvasé dans une bouteille d’eau ou de soda.', 'anses'),
  A('produits-maison', 'divers', [], 'Faire ses produits maison en sécurité', 'Gants, lunettes, un endroit aéré',
    ['Porter des gants (et des lunettes avec les cristaux de soude).', 'Aérer pendant le ménage.', 'Garder peu d’ingrédients et respecter les doses : ne jamais surdoser.'],
    'pas d’huiles essentielles dans les produits de ménage : elles irritent les voies respiratoires et peuvent donner des allergies.', 'sante'),
  A('lavage-40', 'linge', [], 'Bien laver sans gaspiller', 'Lessive habituelle',
    ['Laver le linge courant à 30 ou 40 °C.', 'Remplir le tambour (sans tasser) pour économiser l’eau et l’électricité.', 'Trier : ne pas mélanger le blanc avec des couleurs vives.'],
    'réduire un peu la lessive si la machine n’est pas pleine.', 'qc')
];


// ---------- Astuces de la famille (ajoutées, modifiées, supprimées) ----------
// Lignes de la table astuces_perso : base = id d'une astuce d'origine (modifiée ou masquée), sinon astuce ajoutée
let PERSO = [];
export let ASTUCES = BASE.slice();
const deLigne = (r) => ({ id: r.base || 'p-' + r.id, ligne: r.id, base: r.base || null, cat: r.cat || 'divers', titre: r.titre || 'Sans titre', besoin: r.besoin || '',
  etapes: Array.isArray(r.etapes) ? r.etapes : [], attention: r.attention || '', src: r.base ? 'famille' : 'famille', modifiee: !!r.base,
  prods: PRODUITS.filter((p) => (r.besoin || '').toLowerCase().includes(p.toLowerCase())) });
export function majPerso(lignes) {
  PERSO = Array.isArray(lignes) ? lignes : [];
  const parBase = new Map(PERSO.filter((r) => r.base).map((r) => [r.base, r]));
  const liste = [];
  for (const a of BASE) { const r = parBase.get(a.id); if (!r) liste.push(a); else if (!r.masquee) liste.push({ ...deLigne(r), src: a.src, original: a }); }
  PERSO.filter((r) => !r.base && !r.masquee).sort((x, y) => (x.created_at < y.created_at ? -1 : 1)).forEach((r) => liste.push(deLigne(r)));
  ASTUCES = liste;
}
// Astuces d'origine supprimées (pour pouvoir les remettre)
export const masquees = () => PERSO.filter((r) => r.base && r.masquee).map((r) => ({ ligne: r.id, a: BASE.find((b) => b.id === r.base) })).filter((x) => x.a);
export const ligneDe = (id) => { const a = astuce(id); return a && a.ligne ? PERSO.find((r) => r.id === a.ligne) || null : null; };
export const origine = (id) => BASE.find((b) => b.id === id) || null;

export const astuce = (id) => ASTUCES.find((a) => a.id === id) || null;

const sa = (t) => (t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export function chercherAstuces(q, piece, produit) {
  const mots = sa(q).split(/\s+/).filter((w) => w.length > 2);
  return ASTUCES.filter((a) => (!piece || a.cat === piece) && (!produit || a.prods.includes(produit)) &&
    mots.every((w) => sa([a.titre, a.besoin, a.etapes.join(' '), a.prods.join(' ')].join(' ')).includes(w)));
}

// Même astuce pour toute la famille, change chaque jour
export function astuceDuJour(d = new Date()) {
  const n = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  return ASTUCES[((n % ASTUCES.length) + ASTUCES.length) % ASTUCES.length];
}

// ---------- « J'ai un problème » ----------
export const PROBLEMES = [['tache', 'Une tache'], ['odeur', 'Une mauvaise odeur'], ['calcaire', 'Du calcaire'], ['insectes', 'Des insectes'], ['gras', 'C’est gras, encrassé']];
export const QUESTIONS = {
  tache: [
    ['C’est une tache de quoi ?', [['vin', 'Vin rouge'], ['gras', 'Gras, huile, beurre'], ['sang', 'Sang'], ['cafe', 'Café ou thé'], ['herbe', 'Herbe ou fruit']]],
    ['Sur quoi ?', [['linge', 'Vêtement en coton ou synthétique'], ['delicat', 'Laine ou soie'], ['canape', 'Canapé, tapis, moquette']]],
    ['Elle date de quand ?', [['frais', 'À l’instant'], ['sec', 'Elle a séché']]]
  ],
  odeur: [['Où ça sent ?', [['frigo', 'Le frigo'], ['evier', 'L’évier, les canalisations'], ['chaussures', 'Les chaussures'], ['poubelle', 'La poubelle'], ['microondes', 'Le micro-ondes'], ['lavelinge', 'Le lave-linge'], ['moquette', 'Un tapis, une moquette']]]],
  calcaire: [['Où est le calcaire ?', [['robinet', 'Robinet, mitigeur'], ['pommeau', 'Pommeau de douche'], ['bouilloire', 'Bouilloire'], ['wc', 'Cuvette des WC'], ['paroi', 'Paroi de douche']]]],
  insectes: [['Quels insectes ?', [['fourmis', 'Des fourmis'], ['mites', 'Des mites (vêtements)'], ['moucherons', 'Des moucherons'], ['pucerons', 'Des pucerons (plantes)'], ['moustiques', 'Des moustiques']]]],
  gras: [['Qu’est-ce qui est encrassé ?', [['four', 'Le four'], ['hotte', 'Le filtre de hotte'], ['plaques', 'Les plaques de cuisson'], ['poele', 'Une poêle ou casserole']]]]
};

// État du questionnaire à partir des réponses déjà données
export function etape(rep) {
  if (!rep.length) return { fini: false, n: 1, total: 0, question: 'Quel est votre problème ?', choix: PROBLEMES };
  const qs = QUESTIONS[rep[0]] || [];
  const total = qs.length + 1;
  if (rep.length >= total) return { fini: true, n: total, total };
  const [question, choix] = qs[rep.length - 1];
  return { fini: false, n: rep.length + 1, total, question, choix };
}

// Libellés des réponses données (pour les rappeler en haut du résultat)
export function libelles(rep) {
  return rep.map((v, k) => (k === 0 ? PROBLEMES : (QUESTIONS[rep[0]] || [])[k - 1][1]).find((x) => x[0] === v)?.[1] || v);
}

const NOMS_TACHE = { vin: 'Tache de vin rouge', gras: 'Tache de gras', sang: 'Tache de sang', cafe: 'Tache de café ou de thé', herbe: 'Tache d’herbe ou de fruit' };
// Résultat final : une astuce (avec un id stable pour les avis)
export function solution(rep) {
  if (rep[0] !== 'tache') return astuce(rep[1]);
  const [, q, s, f] = rep;
  const id = `tache-${q}-${s}-${f}`;
  const nom = NOMS_TACHE[q] || 'Tache';
  if (s === 'delicat') {
    return { id, cat: 'linge', prods: [], src: 'gm', titre: `${nom} sur laine ou soie`, besoin: 'Eau froide, un linge blanc',
      etapes: ['Tamponner doucement avec un linge blanc, sans frotter.', 'Humidifier à l’eau froide et tamponner encore.', 'Si la tache reste, l’emmener au pressing sans attendre.'],
      attention: 'pas d’eau chaude, de vinaigre ni de bicarbonate sur ces matières.' };
  }
  const besoin = { vin: 'Eau froide, savon de Marseille', gras: 'Liquide vaisselle', sang: 'Eau froide, savon de Marseille', cafe: 'Eau froide, savon de Marseille', herbe: 'Savon de Marseille, vinaigre blanc' }[q];
  let e;
  if (q === 'gras') e = [f === 'frais' ? 'Retirer l’excès en tamponnant avec du papier absorbant.' : 'Humidifier légèrement la tache.', 'Déposer une goutte de liquide vaisselle, frotter doucement et laisser agir 15 minutes.'];
  else if (q === 'sang') e = ['Rincer à l’eau FROIDE, par l’envers du tissu.', f === 'frais' ? 'Frotter avec du savon de Marseille.' : 'Laisser tremper 1 heure dans de l’eau froide salée, puis savon de Marseille.'];
  else if (q === 'herbe') e = ['Frotter avec du savon de Marseille humide.', 'Si besoin, tamponner un peu de vinaigre blanc.'];
  else e = [f === 'frais' ? 'Éponger aussitôt sans frotter, puis rincer à l’eau froide.' : 'Humidifier la tache à l’eau froide.', 'Frotter avec du savon de Marseille et laisser agir 15 minutes.'];
  e.push(s === 'canape' ? 'Rincer en tamponnant avec une éponge à peine humide, puis laisser sécher.' : 'Laver en machine comme d’habitude.');
  const attention = q === 'sang' ? 'jamais d’eau chaude : elle fixe la tache.' : s === 'canape' ? 'tester d’abord sur un coin caché du tissu.' : 'pas de sèche-linge tant que la tache n’est pas partie : la chaleur la fixe.';
  return { id, cat: 'linge', prods: [], src: 'gm', titre: `${nom} ${s === 'canape' ? 'sur canapé ou tapis' : 'sur un vêtement'}`, besoin, etapes: e, attention };
}

// Produits à mettre aux courses à partir de « Il vous faut »
export function produitsDe(a) {
  if (!a.besoin || a.besoin === '—') return [];
  return (a.besoin || '').split(',').map((x) => x.split(' ou ')[0].trim()).filter((x) => x && !/^(eau|un |une |la |le |les |des |vieille|papier journal|chiffon|raclette|marc de caf|gants|lessive habituelle|lunettes)/i.test(x))
    .map((x) => x.replace(/^(du|de la|des)\s+/i, '').replace(/^./, (c) => c.toUpperCase()));
}

// ---------- Lecture d'une phrase (voix) ----------
// « J'ai une tache de vin sur le canapé » → ['tache', 'vin', 'canape', 'frais']
// Renvoie null si la phrase ne parle pas d'un problème de maison.
export function lirePhrase(texte) {
  const t = sa(texte).replace(/[?!.,]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!t) return null;
  // On ne vole pas les phrases de courses (« achète de l'anticalcaire »)
  if (/^(ajoute|rajoute|mets|met|achete|acheter|il faut|il manque|n'oublie|pense a|note|nouvelle note|prends? (une )?note|rendez[- ]vous|rdv|rappelle|rappel|message|dis a|dit a|ecris a|envoie)\b/.test(t)) return null;
  const has = (re) => re.test(t);
  if (has(/\btaches? (de |d'|du )?(vin|gras|graisse|huile|beurre|sang|cafe|the|herbe|fruits?|fraises?|myrtilles?)\b/) || has(/\b(j'ai|on a|il y a|enlever|retirer|faire partir|ravoir) (fait )?(une |des |la |cette )?taches?\b/)) {
    const r = ['tache'];
    const q = has(/\bvin\b/) ? 'vin' : has(/\b(gras|graisse|huile|beurre)\b/) ? 'gras' : has(/\bsang\b/) ? 'sang' : has(/\b(cafe|the)\b/) ? 'cafe' : has(/\b(herbe|fruits?|fraises?|myrtilles?)\b/) ? 'herbe' : null;
    if (!q) return r; r.push(q);
    const s = has(/\b(laine|soie|cachemire|pull en laine)\b/) ? 'delicat' : has(/\b(canape|fauteuil|tapis|moquette|coussin|matelas)\b/) ? 'canape' : has(/\b(chemise|pantalon|t-shirt|tee-shirt|tshirt|jean|robe|pull|vetement|nappe|drap|linge|haut|jupe)\b/) ? 'linge' : null;
    if (!s) return r; r.push(s);
    const f = has(/\b(seche|sechee|vieille|ancienne|incrustee|depuis)\b/) ? 'sec' : has(/\b(a l'instant|tout de suite|maintenant|vient|viens|renverse|renversee|fraiche|frais)\b/) ? 'frais' : null;
    if (f) r.push(f);
    return r;
  }
  if (has(/\b(calcaire|tartre|detartrer|entartre|entartree)\b/)) {
    const o = has(/\bbouilloire\b/) ? 'bouilloire' : has(/\b(pommeau|douchette)\b/) ? 'pommeau' : has(/\b(wc|toilettes?|cuvette)\b/) ? 'wc' : has(/\b(paroi|vitre de (la )?douche|douche)\b/) ? 'paroi' : has(/\b(robinet|mitigeur)\b/) ? 'robinet' : null;
    return o ? ['calcaire', o] : ['calcaire'];
  }
  if (has(/\b(fourmis|mites?|moucherons?|pucerons?|moustiques?)\b/)) {
    const o = has(/\bfourmis\b/) ? 'fourmis' : has(/\bmites?\b/) ? 'mites' : has(/\bmoucherons?\b/) ? 'moucherons' : has(/\bpucerons?\b/) ? 'pucerons' : 'moustiques';
    return ['insectes', o];
  }
  if (has(/\b(sent mauvais|sentent mauvais|pue|puent|mauvaises? odeurs?|odeurs? (de |d')|sent (le |la )?(moisi|renferme|egout|pourri|brule|transpiration))\b/)) {
    const o = has(/\b(frigo|refrigerateur)\b/) ? 'frigo' : has(/\b(evier|canalisations?|siphon|lavabo)\b/) ? 'evier' : has(/\b(chaussures?|baskets?)\b/) ? 'chaussures' : has(/\bpoubelles?\b/) ? 'poubelle' : has(/\bmicro[- ]?ondes?\b/) ? 'microondes' : has(/\b(lave[- ]linge|machine a laver)\b/) ? 'lavelinge' : has(/\b(tapis|moquette)\b/) ? 'moquette' : null;
    return o ? ['odeur', o] : ['odeur'];
  }
  if (has(/\b(encrasse|encrassee|graisse|gras|brule|brulee|crame|cramee)\b/) && has(/\b(four|hotte|filtre|plaques?|poele|casserole)\b/)) {
    const o = has(/\bfour\b/) ? 'four' : has(/\b(hotte|filtre)\b/) ? 'hotte' : has(/\bplaques?\b/) ? 'plaques' : 'poele';
    return ['gras', o];
  }
  return null;
}

// ---------- Avis de la famille ----------
// avis : lignes { membre, astuce, avis: 'ok'|'ko' }
export function resumeAvis(avis, id) {
  const l = (avis || []).filter((a) => a.astuce === id);
  return { ok: l.filter((a) => a.avis === 'ok'), ko: l.filter((a) => a.avis === 'ko') };
}
// Astuces qui ont marché pour la famille (les plus « ok » d'abord)
export function favorites(avis, n = 3) {
  const score = new Map();
  (avis || []).forEach((a) => score.set(a.astuce, (score.get(a.astuce) || 0) + (a.avis === 'ok' ? 1 : -1)));
  return [...score.entries()].filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).map(([id]) => ficheParId(id)).filter(Boolean).slice(0, n);
}
// Retrouve une fiche, y compris une réponse « tache » (id tache-quoi-sur-quand)
export function ficheParId(id) {
  if (!id) return null;
  if (id.startsWith('tache-')) { const r = ['tache', ...id.split('-').slice(1)]; return r.length === 4 ? solution(r) : null; }
  return astuce(id);
}
