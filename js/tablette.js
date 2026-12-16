// Écran de la tablette (affichage fixe à la maison)
import { sb, messageErreur } from './supa.js';
import { state, surChangement, chargerCache, viderCache, toutCharger, temps_reel, arreterTempsReel, ecrire as ecrireBase, nouvelId, membre, personnes, liensDe, urlImage, chargerAnniv } from './store.js';
import { JOURS, JOURS_COURTS, MOIS, debutJour, ajouterJours, memeJour, jourIso, debutSemaine, hhmm, isoDate, majuscule, depuis, occurrences, prochainAnniv, prochaineTache, deux, changementHeure } from './dates.js';
import { i, esc } from './icones.js';
import { ecouter, comprendre, voixDisponible, corrigerMusique } from './voix.js';
import { VERSION } from './config.js';
import { TAGS, ICONES_RECETTE, recettesTriees, recette, repasAFaire, repasDuJour, ingredients, opsCourses, prevoir, ingredientsAFaire, lireIngredients, isoJour, cleNom, chercherRecette, sansDoublons, dejaDansListe } from './repas.js';
import { avisSucre, infoSucre, sucreRecette, pastilleSucre, EMOJI, COULEUR, LIMITE_JOUR } from './sucre.js';
import { propositionsArticles, nbPropositions, optionsMenu, iconeArticle, optionsCategories, filtrerGroupes } from './catalogue.js';
import { fondType, texteType, horaires, typeDuJour } from './planning.js';
import { majPerso, masquees, ligneDe, sourceDe, verifiee, astuce as astuceId, PIECES, PRODUITS, astuceDuJour, chercherAstuces, etape, libelles, solution, produitsDe, ficheParId, resumeAvis, favorites } from './astuces.js';
import { lireAliments, ajouterAliments, categoriesTuiles, tuilesAliments, basculerAliment, cleAliment, queFaire, phraseQueFaire, lireChoix, garderChoix, TEXTE_BASES } from './frigo.js';
import { dire, direEtAttendre, enTrainDeParler, taire, heureParlee, enumerer, paroleDisponible, nbVoixFr } from './parole.js';
import { demarrerReveil, arreterReveil } from './reveil.js';
import { ficheWikipedia, definition, debutTexte } from './savoir.js';
import { RADIOS, jouerRadio, jouerYoutube, pauseMusique, reprendreMusique, suivant as musiqueSuivante, precedent as musiquePrecedente, volumeMusique, baisserMusique, tailleVideo, arreterMusique, etatMusique, quandMusiqueChange, jouerListe, videoEnCours, radioConnue } from './musique.js';
const VERSION_APPLI = VERSION;
import { EFFETS, effetDuJour, demarrerEffet, arreterEffet, effetActif } from './effets.js';
import { ecouterLocal, preparerVoixLocale, etatVoixLocale } from './voix-locale.js';
const micro = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
const voixOk = () => (reglages.voix === 'google' ? voixDisponible() : micro() || voixDisponible());

const cadre = document.getElementById('cadre');
const scene = document.getElementById('scene');
scene.innerHTML = '<div id="vue"></div><div id="batt" role="img"></div><div id="page"></div><div id="effet"></div><div id="veille"></div><div id="lecteur" aria-live="polite"><div class="video"></div><div class="barre"></div></div><div id="fen"></div><div id="alerte"></div><div id="minut" aria-live="polite"></div><div id="tst" aria-live="polite"></div><div id="voyant" role="status" aria-live="polite"></div>';
const vue = document.getElementById('vue');
const zVeille = document.getElementById('veille');
const zFen = document.getElementById('fen');
const zToast = document.getElementById('tst');
const zPage = document.getElementById('page');
const zAlerte = document.getElementById('alerte');
const zMin = document.getElementById('minut');
const zEffet = document.getElementById('effet');

// Toute écriture qui échoue affiche un message (au lieu d'échouer en silence)
const ecrire = (ops) => ecrireBase(ops).catch((x) => { toast(messageErreur(x)); throw x; });
window.addEventListener('unhandledrejection', (e) => { if (e.reason && e.reason.status) e.preventDefault(); });
const REG = 'famille-tablette';
const reglages = (() => { try { return { pleinEcran: true, veilleDebut: '22:00', veilleFin: '07:00', effet: 'auto', voix: 'google', parole: true, annonces: true, reveil: true, ...JSON.parse(localStorage.getItem(REG) || '{}') }; } catch (e) { return { pleinEcran: true, veilleDebut: '22:00', veilleFin: '07:00', effet: 'auto', v2: true, voix: 'locale', parole: true, annonces: true }; } })();
const sauverReglages = () => { try { localStorage.setItem(REG, JSON.stringify(reglages)); } catch (e) { /* ignore */ } };
if (!reglages.v2) { reglages.veilleDebut = '22:00'; reglages.veilleFin = '07:00'; reglages.effet = 'auto'; reglages.v2 = true; sauverReglages(); }
// Passage à la reconnaissance Google pour les demandes (plus rapide, connaît les noms étrangers) ; « Hé tablette » reste local
if (!reglages.v3) { reglages.voix = 'google'; reglages.v3 = true; sauverReglages(); }

const ui = { ast: { piece: null, prod: null, rep: [], id: null }, session: null, pret: false, vue: 'jour', ref: debutJour(new Date()), page: null, derniere: Date.now(), alerte: null, ecoute: false, meteo: null, photos: [], photoIdx: 0, reveilJusqua: 0, veilleForcee: false, auth: { erreur: null, info: null }, rejoindre: { erreur: null } };

// ---------- Mise à l'échelle 1280 × 800 ----------
function echelle() {
  const s = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
  scene.style.transform = `scale(${s})`;
}
window.addEventListener('resize', echelle);
echelle();
// La tablette est prévue en paysage : on essaie de bloquer l'orientation (appli installée ou plein écran)
function bloquerPaysage() { try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); } catch (e) { /* ignore */ } }
document.addEventListener('pointerdown', bloquerPaysage, { once: true });
let avertiPortrait = false; setTimeout(() => verifierPortrait(), 0);
function verifierPortrait() { if (!avertiPortrait && window.innerHeight > window.innerWidth * 1.1) { avertiPortrait = true; setTimeout(() => toast('Tourne la tablette en paysage pour un affichage en grand.'), 1500); } }
window.addEventListener('resize', verifierPortrait);

// ---------- Fond selon le moment de la journée ----------
const FONDS = { matin: '#FDEDE8', journee: '#FBF7F1', coucher: '#FCE9DC', soir: '#ECEBF7' };
function moment() {
  const m = ui.meteo; const n = new Date();
  const lever = m && m.lever ? new Date(m.lever) : (() => { const d = new Date(); d.setHours(7, 30, 0, 0); return d; })();
  const coucher = m && m.coucher ? new Date(m.coucher) : (() => { const d = new Date(); d.setHours(19, 0, 0, 0); return d; })();
  const onze = new Date(); onze.setHours(11, 0, 0, 0);
  if (n >= lever && n < onze) return 'matin';
  if (n >= onze && n < new Date(coucher.getTime() - 3600000)) return 'journee';
  if (n >= new Date(coucher.getTime() - 3600000) && n < new Date(coucher.getTime() + 45 * 60000)) return 'coucher';
  return n < lever && n.getHours() >= 5 ? 'matin' : 'soir';
}

// ---------- Météo (Open-Meteo, gratuit, sans clé) ----------
const CODES = { 0: 'Ciel dégagé', 1: 'Peu nuageux', 2: 'Éclaircies', 3: 'Couvert', 45: 'Brouillard', 48: 'Brouillard givrant', 51: 'Bruine légère', 53: 'Bruine', 55: 'Bruine forte', 61: 'Pluie faible', 63: 'Pluie', 65: 'Forte pluie', 66: 'Pluie verglaçante', 67: 'Pluie verglaçante', 71: 'Neige faible', 73: 'Neige', 75: 'Forte neige', 77: 'Grains de neige', 80: 'Averses', 81: 'Averses', 82: 'Fortes averses', 85: 'Averses de neige', 86: 'Averses de neige', 95: 'Orage', 96: 'Orage et grêle', 99: 'Orage et grêle' };
// Icône selon le code météo
const iconeMeteo = (c) => (c === 0 ? 'soleil' : c <= 2 ? 'nuage' : c === 3 ? 'couvert' : c <= 48 ? 'brouillard' : c >= 95 ? 'orage' : (c >= 71 && c <= 77) || c === 85 || c === 86 ? 'neige' : 'pluie');
const couleurMeteo = (c) => (c <= 2 ? '#D9774A' : c >= 95 ? '#7A5BC9' : c >= 51 ? '#3E7CB1' : '#7D8794');
async function chargerMeteo() {
  try { const c = JSON.parse(localStorage.getItem('famille-meteo') || 'null'); if (c && !ui.meteo) ui.meteo = c; } catch (e) { /* ignore */ }
  const cfg = state.config || { latitude: 47.2184, longitude: -1.5536, ville: 'Nantes' };
  try {
    const u = `https://api.open-meteo.com/v1/forecast?latitude=${cfg.latitude}&longitude=${cfg.longitude}&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code&hourly=temperature_2m,weather_code,precipitation_probability&daily=sunrise,sunset,weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,wind_speed_10m_max,uv_index_max&timezone=auto&forecast_days=7`;
    const r = await fetch(u); if (!r.ok) return;
    const d = await r.json();
    if (!d || !d.daily || !Array.isArray(d.daily.time) || !d.daily.time.length) return; // réponse incomplète : on garde le cache
    const dl = d.daily; const rd = (x) => (x == null ? null : Math.round(x));
    const jours = (dl.time || []).map((t, k) => ({ date: t, code: dl.weather_code[k], min: rd(dl.temperature_2m_min[k]), max: rd(dl.temperature_2m_max[k]), pluie: dl.precipitation_probability_max ? rd(dl.precipitation_probability_max[k]) : null, mm: dl.precipitation_sum ? dl.precipitation_sum[k] : null, vent: dl.wind_speed_10m_max ? rd(dl.wind_speed_10m_max[k]) : null, uv: dl.uv_index_max ? rd(dl.uv_index_max[k]) : null, lever: dl.sunrise[k], coucher: dl.sunset[k] }));
    const h = d.hourly || {};
    const heures = (h.time || []).slice(0, 48).map((t, k) => ({ t, temp: rd(h.temperature_2m[k]), code: h.weather_code[k], pluie: h.precipitation_probability ? rd(h.precipitation_probability[k]) : null }));
    const cur = d.current || {};
    ui.meteo = {
      temp: rd(cur.temperature_2m), code: cur.weather_code, ville: cfg.ville, ressenti: rd(cur.apparent_temperature), humidite: rd(cur.relative_humidity_2m), vent: rd(cur.wind_speed_10m),
      lever: dl.sunrise[0], coucher: dl.sunset[0],
      demain: jours[1] ? { min: jours[1].min, max: jours[1].max, code: jours[1].code, pluie: jours[1].pluie } : null,
      jours, heures, le: Date.now()
    };
    localStorage.setItem('famille-meteo', JSON.stringify(ui.meteo));
    rendre();
  } catch (e) { /* hors ligne */ }
}

// ---------- Outils ----------
function toast(m, annuler) {
  zToast.innerHTML = `<div class="toast" role="status"><span>${esc(m)}</span>${annuler ? '<button data-a="annuler">Annuler</button>' : ''}</div>`;
  ui.annuler = annuler || null;
  clearTimeout(ui.tm); ui.tm = setTimeout(() => { zToast.innerHTML = ''; ui.annuler = null; }, annuler ? 7000 : 4000);
}
const couleurDe = (ids) => { const p = ids.map(membre).filter((m) => m && m.type === 'personne'); return p.length === 1 ? p[0].couleur : null; };
const tous = (ids) => { const p = personnes(); return ids.length === 0 || (p.length > 1 && p.every((x) => ids.includes(x.id))); };
// RDV « toute la journée » (vacances…) : bandeaux de couleur, continus d'un jour à l'autre (même titre, mêmes personnes)
const cleJE = (o) => `${o.ev.titre.trim().toLowerCase()}|${liensDe(o.ev.id).slice().sort().join(',')}`;
function joursEntiers(j) {
  const vus = new Set();
  return occsJour(j).filter((o) => o.ev.journee_entiere && !vus.has(cleJE(o)) && vus.add(cleJE(o))).sort((a, b) => (cleJE(a) < cleJE(b) ? -1 : 1));
}
const continueLe = (k, j) => joursEntiers(j).some((o) => cleJE(o) === k);
const emojiJE = (t) => (/vacan|cong[ée]/i.test(t) ? '🏖 ' : /anniv/i.test(t) ? '🎂 ' : '');
function couleurJE(o) {
  const ids = liensDe(o.ev.id); if (tous(ids)) return 'var(--accent)';
  const c = ids.map(membre).filter((m) => m && m.type === 'personne').map((m) => m.couleur);
  return c.length > 1 ? `linear-gradient(180deg, ${c.map((x, i) => `${x} ${(i * 100) / c.length}% ${((i + 1) * 100) / c.length}%`).join(', ')})` : c[0] || 'var(--accent)';
}
const quiJE = (o) => { const ids = liensDe(o.ev.id); return tous(ids) ? 'Tous' : ids.map(membre).filter((m) => m && m.type === 'personne').map((m) => m.prenom).join(', '); };
function bandeauxJE(j, col, cls) {
  return joursEntiers(j).slice(0, 3).map((o, r) => {
    const k = cleJE(o); const av = continueLe(k, ajouterJours(j, -1)); const ap = continueLe(k, ajouterJours(j, 1));
    const texte = cls === 'je' || !av || col === 0 ? `<b>${emojiJE(o.ev.titre)}${esc(o.ev.titre)}</b>` : '';
    return `<div class="${cls} ${av ? 'av' : ''} ${ap ? 'ap' : ''}" style="--c:${couleurJE(o)};--r:${r}" title="${esc(o.ev.titre)} · ${esc(quiJE(o))}">${texte}</div>`;
  }).join('');
}

// ---------- Rendu principal ----------
function enteteHtml() {
  const n = new Date();
  const taches = state.rappels.filter((r) => r.type === 'tache').map((t) => ({ ...t, d: prochaineTache(t.jour_semaine || 1, t.fait_le) }))
    .filter((t) => (t.d - debutJour(n)) / 86400000 < 7).sort((a, b) => a.d - b.d).slice(0, 3);
  const pp = taches.map((t) => {
    const ajd = memeJour(t.d, n);
    const quand = ajd ? `ce ${t.moment || 'jour'}` : `${JOURS[jourIso(t.d) - 1].slice(0, 3)}. ${t.moment || ''}`;
    return `<span class="pp ${ajd ? 'ajd' : ''}">${i('poubelle', 14, 2)}<span class="pt" style="background:${esc(t.couleur || '#8A8A8A')}"></span>${esc(majuscule(t.titre.replace(/^poubelle\s+/i, '')))} · ${esc(quand.trim())}</span>`;
  }).join('');
  const m = ui.meteo;
  let meteo = '';
  if (m) {
    const lever = m.lever ? new Date(m.lever) : null; const coucher = m.coucher ? new Date(m.coucher) : null;
    const duree = lever && coucher ? Math.round((coucher - lever) / 60000) : null;
    meteo = `<div class="meteo clic" data-a="ouvrirPage" data-v="meteo" role="button" tabindex="0" aria-label="Ouvrir la météo">
      <div><span style="color:${couleurMeteo(m.code)}">${i(iconeMeteo(m.code), 46, 1.4)}</span><div class="col"><span class="temp">${m.temp == null ? '–' : m.temp}°</span><small class="desc">${esc(CODES[m.code] || '')} · ${esc(m.ville || '')}</small></div></div>
      <div class="sep"></div>
      ${lever ? `<div><span style="color:#D9774A">${i('lever', 34, 1.6)}</span><div class="col"><small>Lever</small><strong>${hhmm(lever)}</strong></div></div>` : ''}
      ${coucher ? `<div><span style="color:#D9774A">${i('coucher', 34, 1.6)}</span><div class="col"><small>Coucher</small><strong>${hhmm(coucher)}</strong></div></div>` : ''}
      ${duree ? `<div class="sep"></div><div class="col" style="justify-content:center"><small>Durée du jour</small><strong>${Math.floor(duree / 60)} h ${deux(duree % 60)}</strong></div>` : ''}
    </div>`;
  }
  return `<header class="haut"><div class="horloge"><span class="heure">${deux(n.getHours())}<span class="dp">:</span>${deux(n.getMinutes())}</span>
      <div class="date"><b>${majuscule(JOURS[jourIso(n) - 1])}</b><span>${n.getDate()} ${MOIS[n.getMonth()]} ${n.getFullYear()}</span>
      <div class="pastilles">${pp}${pastillesPlus()}</div></div></div>${meteo}</header>`;
}

function occsJour(jour) {
  return state.evenements.flatMap((ev) => occurrences(ev, jour, ajouterJours(jour, 1)));
}

// Planning de travail : étiquette et plage horaire d'une personne pour un jour
const etiq = (t, cls = 'pl-b') => `<span class="${cls}" style="background:${fondType(t)};color:${texteType(t)}">${esc(t.code)}</span>`;
function plagesTravail(id, jour) {
  const res = []; const k = isoDate(jour); const hier = isoDate(ajouterJours(jour, -1));
  const a = (t, base) => { const [h, m] = t.split(':').map(Number); const d = new Date(base); d.setHours(h, m, 0, 0); return d; };
  const t = typeDuJour(id, k);
  if (t && !t.repos && t.debut && t.fin) { const d = a(t.debut, jour); let f = a(t.fin, jour); if (f <= d) f = ajouterJours(debutJour(jour), 1); res.push({ t, d, f }); }
  const th = typeDuJour(id, hier); // nuit commencée la veille
  if (th && !th.repos && th.debut && th.fin && a(th.fin, jour) <= a(th.debut, jour)) res.push({ t: th, d: debutJour(jour), f: a(th.fin, jour) });
  return res;
}
function vueJour(jour, estAujourdhui) {
  const n = new Date();
  const occs = occsJour(jour);
  let h0 = 7, h1 = 23;
  occs.forEach((o) => { if (!o.ev.journee_entiere) { const a = o.debut < jour ? 0 : o.debut.getHours(); const b = o.fin > ajouterJours(jour, 1) ? 24 : o.fin.getHours() + (o.fin.getMinutes() ? 1 : 0); h0 = Math.min(h0, a); h1 = Math.max(h1, b); } });
  const travail = {}; personnes().forEach((p) => { travail[p.id] = plagesTravail(p.id, jour); travail[p.id].forEach((x) => { h0 = Math.min(h0, x.d.getHours()); h1 = Math.max(h1, x.f >= ajouterJours(debutJour(jour), 1) ? 24 : x.f.getHours() + (x.f.getMinutes() ? 1 : 0)); }); });
  const plage = (h1 - h0) * 3600000;
  const t0 = new Date(jour); t0.setHours(h0, 0, 0, 0);
  const pct = (d) => Math.max(0, Math.min(100, ((d - t0) / plage) * 100));
  const lever = ui.meteo && ui.meteo.lever ? new Date(ui.meteo.lever) : null;
  const coucher = ui.meteo && ui.meteo.coucher ? new Date(ui.meteo.coucher) : null;
  const decal = (d) => { if (!d) return null; const x = new Date(jour); x.setHours(d.getHours(), d.getMinutes(), 0, 0); return x; };
  const lv = decal(lever), cc = decal(coucher);
  const pas = h1 - h0 > 16 ? 3 : 2;
  const traits = []; for (let h = h0 + 1; h < h1; h++) traits.push(`<div class="trait-h" style="left:${((h - h0) / (h1 - h0)) * 100}%"></div>`);
  const nuit = `${lv ? `<div class="nuit" style="left:0;width:${pct(lv)}%"></div>` : ''}${cc ? `<div class="nuit" style="left:${pct(cc)}%;right:0"></div>` : ''}`;
  const lignes = [...personnes().map((p) => ({ id: p.id, nom: p.prenom, couleur: p.couleur })), { id: '_tous', nom: 'Tous', couleur: 'var(--accent)' }];
  const parLigne = {};
  lignes.forEach((l) => { parLigne[l.id] = []; });
  const journee = [];
  occs.forEach((o) => {
    const ids = liensDe(o.ev.id);
    if (o.ev.journee_entiere) { journee.push(o); return; }
    if (tous(ids)) parLigne._tous.push(o);
    else ids.forEach((id) => { if (parLigne[id]) parLigne[id].push(o); });
  });
  const pill = (o, coul, rang, nb) => {
    const passe = o.fin < n; const encours = o.debut <= n && o.fin > n;
    const g = pct(o.debut); const w = Math.max(pct(o.fin) - g, 5.5);
    const fondClair = passe;
    const style = `left:${g}%;width:${w}%;top:${nb > 1 ? 5 + rang * (44 / nb) + '%' : '5px'};${nb > 1 ? `height:${88 / nb}%` : 'bottom:5px'};background:${fondClair ? `color-mix(in srgb, ${coul} 18%, white)` : coul};color:${fondClair ? `color-mix(in srgb, ${coul} 80%, black)` : '#fff'}`;
    const prog = encours ? `<div class="prog" style="width:${((n - o.debut) / (o.fin - o.debut)) * 100}%"></div>` : '';
    const heure = `${passe ? i('coche', 12, 2.5) : ''}${hhmm(o.debut)}${o.ev.fin ? ' – ' + hhmm(o.fin) : ''}${o.ev.lieu ? ' · ' + esc(o.ev.lieu) : ''}`;
    return `<button class="rdv" style="${style}" data-a="voirRdv" data-id="${o.ev.id}">${nb > 1 ? '' : `<span>${heure}</span>`}<b>${esc(o.ev.titre)}</b>${prog}</button>`;
  };
  const couloirs = lignes.map((l) => {
    const liste = parLigne[l.id].sort((a, b) => a.debut - b.debut);
    // rangées pour les rendez-vous qui se chevauchent
    const fins = []; const rangs = liste.map((o) => { let r = fins.findIndex((f) => f <= o.debut); if (r < 0) { r = fins.length; fins.push(o.fin); } else fins[r] = o.fin; return r; });
    const nb = Math.min(Math.max(fins.length, 1), 3);
    const nbRdv = liste.length + journee.filter((o) => { const ids = liensDe(o.ev.id); return l.id === '_tous' ? tous(ids) : ids.includes(l.id) && !tous(ids); }).length;
    const tj = l.id === '_tous' ? null : typeDuJour(l.id, isoDate(jour));
    const bandes = (travail[l.id] || []).map((x) => `<div class="pl-bande" style="left:${pct(x.d)}%;width:${Math.max(pct(x.f) - pct(x.d), 1)}%;--c:${fondType(x.t)};color:${texteType(x.t) === '#FFFFFF' ? '#2F3A66' : texteType(x.t)}"><span>Travail · ${esc(x.t.nom)}</span></div>`).join('');
    return `<div class="couloir"><div class="nom"><b><i style="background:${l.couleur}"></i>${esc(l.nom)}${tj ? etiq(tj) : ''}</b><small>${l.id === '_tous' ? 'en famille' : tj ? `${esc(tj.repos ? 'Repos' : horaires(tj))}${nbRdv ? ' · ' + nbRdv + ' rdv' : ''}` : nbRdv ? nbRdv + ' rdv' : 'libre'}</small></div>
      <div class="piste">${(() => { const je = journee.filter((o) => { const ids = liensDe(o.ev.id); return l.id === '_tous' ? tous(ids) : ids.includes(l.id) && !tous(ids); }); return je.length ? `<button class="je-piste" style="--c:${l.couleur}" data-a="voirRdv" data-id="${je[0].ev.id}">${je.map((o) => `<span>${emojiJE(o.ev.titre)}${esc(o.ev.titre)}</span>`).join('')}</button>` : ''; })()}${nuit}${traits.join('')}${bandes}${liste.map((o, k) => pill(o, l.id === '_tous' ? 'var(--accent)' : (couleurDe(liensDe(o.ev.id)) || l.couleur), Math.min(rangs[k], 2), nb)).join('')}</div></div>`;
  }).join('');
  const labels = []; for (let h = h0; h <= h1; h += pas) labels.push(`<span style="left:${((h - h0) / (h1 - h0)) * 100}%;${h === h0 ? 'transform:none' : h + pas > h1 && h === h1 ? 'transform:translateX(-100%)' : ''}">${h}h</span>`);
  const soleil = `${lv && pct(lv) > 0 && pct(lv) < 100 ? `<span class="soleil" style="left:${pct(lv)}%">${i('lever', 14, 2)}${hhmm(lever)}</span>` : ''}${cc && pct(cc) > 0 && pct(cc) < 100 ? `<span class="soleil" style="left:${pct(cc)}%;color:#A8481F">${i('coucher', 14, 2)}${hhmm(coucher)}</span>` : ''}`;
  const maint = estAujourdhui && n >= t0 && pct(n) < 100 ? `<span class="maint" style="left:${pct(n)}%">MAINTENANT</span>` : '';
  const ligneMaint = estAujourdhui && n >= t0 && pct(n) < 100 ? `<div class="ligne-maint" style="left:calc(132px + (100% - 132px) * ${pct(n) / 100})"></div>` : '';
  const horsLignes = journee.filter((o) => { const ids = liensDe(o.ev.id); return !tous(ids) && !ids.some((id) => lignes.some((l) => l.id === id)); });
  const jt = horsLignes.length ? `<div style="display:flex;gap:8px;margin-left:132px;flex-wrap:wrap">${horsLignes.map((o) => `<span class="puce" style="font-size:14px;padding:4px 12px">${esc(o.ev.titre)} · journée</span>`).join('')}</div>` : '';
  const a0 = debutJour(new Date()); const autreJour = !memeJour(jour, a0) && !memeJour(jour, ajouterJours(a0, 1));
  return `${jt}<div class="axe">${autreJour ? `<b class="axe-jour">${majuscule(JOURS[jourIso(jour) - 1])}<small>${jour.getDate()} ${MOIS[jour.getMonth()]}</small></b>` : (() => { const nn = new Date(); const ec = estAujourdhui ? occsJour(jour).filter((o) => !o.ev.journee_entiere && o.debut <= nn && o.fin > nn).length : 0; return ec ? `<b class="axe-jour encours"><em><i></i>${ec} en cours</em></b>` : ''; })()}${labels.join('')}${soleil}${maint}</div><div class="couloirs">${couloirs}${ligneMaint}</div>`;
}

// Anniversaires d'un jour donné (avec l'âge fêté)
function annivsDu(j) {
  const k = `${String(j.getMonth() + 1).padStart(2, '0')}-${String(j.getDate()).padStart(2, '0')}`;
  return (state.anniv || []).filter((a) => a.mois_jour === k).map((a) => ({ nom: a.nom, age: a.annee ? j.getFullYear() - a.annee : null }));
}
function vueSemaine() {
  const lundi = debutSemaine(ui.ref); const auj = debutJour(new Date());
  return `<div class="vue-semaine">${Array.from({ length: 7 }, (_, k) => {
    const j = ajouterJours(lundi, k);
    const occs = occsJour(j).filter((o) => !o.ev.journee_entiere).sort((a, b) => a.debut - b.debut);
    const je = bandeauxJE(j, k, 'je');
    const trav = personnes().map((p) => ({ p, t: typeDuJour(p.id, isoDate(j)) })).filter((x) => x.t);
    const blocTrav = trav.length ? `<div class="pl-sem">${trav.map(({ p, t }) => `<div><i style="background:${p.couleur}"></i><span>${esc(p.prenom.slice(0, 7))}</span>${etiq(t)}<small>${esc(t.repos ? '' : horaires(t).replace(/ h /g, 'h').replace(/ h/g, 'h'))}</small></div>`).join('')}</div>` : '';
    return `<div class="j ${memeJour(j, auj) ? 'auj' : ''}" data-a="allerJour" data-v="${isoDate(j)}" role="button" tabindex="0" aria-label="Voir le ${JOURS[k]} ${j.getDate()}"><h3>${JOURS_COURTS[k]} ${j.getDate()}</h3>${je}${annivsDu(j).map((a) => `<div class="an-sem">🎂 <b>${esc(a.nom)}</b>${a.age ? ` · ${a.age} ans` : ''}</div>`).join('')}${blocTrav}
      ${occs.slice(0, 7).map((o) => { const ids = liensDe(o.ev.id); return `<div class="e"><i style="background:${tous(ids) ? 'var(--accent)' : couleurDe(ids) || 'var(--accent)'}"></i><span>${o.ev.journee_entiere ? '' : `<b style="font-weight:600">${hhmm(o.debut)}</b> `}${esc(o.ev.titre)}</span></div>`; }).join('')}
      ${occs.length > 7 ? `<span class="vide" style="font-size:12px">+${occs.length - 7} autres</span>` : ''}${!occs.length && !je ? '<span class="vide" style="font-size:13px">Libre</span>' : ''}</div>`;
  }).join('')}</div>`;
}

function vueMois() {
  const n = new Date(); const r = ui.ref; const premier = new Date(r.getFullYear(), r.getMonth(), 1);
  const debut = debutSemaine(premier);
  const cases = Array.from({ length: 42 }, (_, k) => ajouterJours(debut, k));
  const fin = cases.findIndex((d, k) => k % 7 === 0 && d.getMonth() !== r.getMonth() && d > premier);
  const visibles = fin > 0 ? cases.slice(0, fin) : cases;
  return `<div class="vue-mois">${JOURS_COURTS.map((j) => `<div class="t">${j}</div>`).join('')}${visibles.map((d, kk) => {
    const occs = occsJour(d).filter((o) => !o.ev.journee_entiere);
    return `<div class="c ${d.getMonth() !== r.getMonth() ? 'hors' : ''} ${memeJour(d, n) ? 'auj' : ''}" data-a="allerJour" data-v="${isoDate(d)}" role="button" tabindex="0" aria-label="Voir le ${d.getDate()} ${MOIS[d.getMonth()]}"><span>${d.getDate()}${(() => { const a = annivsDu(d); return a.length ? ` <em class="an-mo" title="${esc(a.map((x) => x.nom).join(', '))}">🎂</em>` : ''; })()}</span>${(() => { const tr = personnes().map((p) => ({ p, t: typeDuJour(p.id, isoDate(d)) })).filter((x) => x.t); return tr.length ? `<span class="pl-mo">${tr.map(({ p, t }) => `<span style="background:${fondType(t)};color:${texteType(t)};box-shadow:inset 0 -3px 0 ${p.couleur}" title="${esc(p.prenom)} : ${esc(t.nom)}">${esc(t.code)}</span>`).join('')}</span>` : ''; })()}<span class="pts">${occs.slice(0, 6).map((o) => { const ids = liensDe(o.ev.id); return `<i style="background:${memeJour(d, n) ? '#fff' : tous(ids) ? 'var(--accent)' : couleurDe(ids) || 'var(--accent)'}"></i>`; }).join('')}</span>${bandeauxJE(d, kk % 7, 'je-m')}</div>`;
  }).join('')}</div>`;
}

function agendaHtml() {
  const auj = debutJour(new Date()); const n = new Date();
  const enJour = ui.vue === 'jour';
  const jour = ui.ref;
  const onglet = enJour ? (memeJour(jour, auj) ? 'auj' : memeJour(jour, ajouterJours(auj, 1)) ? 'demain' : '') : ui.vue;
  const vues = [['auj', 'Aujourd\'hui'], ['demain', 'Demain'], ['semaine', 'Semaine'], ['mois', 'Mois']];
  let titre = ''; let periode = '';
  if (ui.vue === 'mois') vues[3][1] = ui.ref.getFullYear() === n.getFullYear() ? majuscule(MOIS[ui.ref.getMonth()]) : `${majuscule(MOIS[ui.ref.getMonth()].length > 4 ? MOIS[ui.ref.getMonth()].slice(0, 4) + '.' : MOIS[ui.ref.getMonth()])} ${ui.ref.getFullYear()}`;
  else if (ui.vue === 'semaine') { const l = debutSemaine(ui.ref); const d = ajouterJours(l, 6); vues[2][1] = `${memeJour(l, debutSemaine(n)) ? 'Cette semaine' : `${l.getDate()}${l.getMonth() !== d.getMonth() ? ' ' + MOIS[l.getMonth()].slice(0, 3) + '.' : ''} – ${d.getDate()} ${MOIS[d.getMonth()].slice(0, 3)}.`}`; }
  else { titre = ''; }
  const corps = ui.vue === 'semaine' ? vueSemaine() : ui.vue === 'mois' ? vueMois() : vueJour(jour, memeJour(jour, auj));
  const nom = ui.vue === 'semaine' ? 'semaine' : ui.vue === 'mois' ? 'mois' : 'jour';
  return `<section class="agenda" aria-label="Agenda de la famille">
    <div class="barre-outils"><div class="gauche"><div class="vues" role="tablist">${vues.map(([v, l]) => `<button role="tab" aria-selected="${onglet === v}" data-a="vue" data-v="${v}">${l}</button>`).join('')}</div>${periode}</div>
      <div class="outils">${titre}
        <span class="fleches"><button class="btn rond" data-a="decaler" data-v="-1" aria-label="${nom === 'semaine' ? 'Semaine précédente' : nom === 'mois' ? 'Mois précédent' : 'Jour précédent'}">${i('gauche', 22, 2)}</button><button class="btn rond" data-a="decaler" data-v="1" aria-label="${nom === 'semaine' ? 'Semaine suivante' : nom === 'mois' ? 'Mois suivant' : 'Jour suivant'}">${i('droite', 22, 2)}</button></span>
        ${voixOk() ? `<button class="btn fort ${ui.ecoute ? 'ecoute' : ''}" data-a="parler">${i('micro', 18, 2)}${ui.ecoute ? 'J\'écoute…' : 'Parler'}</button><button class="btn rond aide" data-a="ouvrirPage" data-v="aide" aria-label="Ce que je comprends à la voix">?</button><button class="btn rond reveil-btn ${reglages.reveil ? 'on' : ''}" data-a="basculeReveil" aria-pressed="${!!reglages.reveil}" aria-label="${reglages.reveil ? 'Couper' : 'Activer'} le réveil « Hé tablette »" title="« Hé tablette » ${reglages.reveil ? 'activé' : 'coupé'}">${i('micro', 18, 2)}${reglages.reveil ? '' : '<s></s>'}</button>` : ''}
        <button class="btn rond savoir-btn" data-a="ouvrirRecherche" aria-label="Rechercher (Wikipédia, définitions)">🔎</button><button class="btn rond musique-btn" data-a="ouvrirPage" data-v="musique" aria-label="Musique et radios">🎵</button><button class="btn rond repas" data-a="ouvrirPage" data-v="repas" aria-label="Repas et recettes"><span>🍽️</span></button><button class="btn rond astuces-btn" data-a="astOuvrirPage" aria-label="Astuces maison">💡</button>
        <button class="btn" data-a="ajouterRdv">${i('ajouter', 18, 2.2)}Ajouter</button>
        <button class="btn rond" data-a="reglages" aria-label="Réglages de la tablette">${i('reglages', 20)}</button></div></div>
    ${corps}</section>`;
}

function cartesHtml() {
  const courses = state.courses.filter((c) => !c.pris).sort((a, b) => a.created_at < b.created_at ? -1 : 1);
  const notes = state.notes.slice().sort((a, b) => (b.epingle - a.epingle) || (a.created_at < b.created_at ? 1 : -1)).slice(0, 2);
  const auj = debutJour(new Date());
  const rappels = state.rappels.filter((r) => r.type === 'rappel' && !r.fait_le).sort((a, b) => (a.echeance || '9') < (b.echeance || '9') ? -1 : 1).slice(0, 1);
  const adj = astuceDuJour();
  const anniv = (state.anniv || []).map((a) => ({ ...a, p: prochainAnniv(a.mois_jour, a.annee) })).filter((a) => a.p).sort((a, b) => a.p.dans - b.p.dans);
  const a0 = anniv[0]; const a1 = anniv[1];
  return `<section class="cartes">
    <div class="carte courses clic" data-a="ouvrirPage" data-v="courses" role="button" tabindex="0" aria-label="Ouvrir les courses"><h2><span>Courses <small>· ${courses.length}</small></span>${state.courses.length ? `<span class="cc-outils"><button class="cc-btn" data-a="coursesGarder" aria-label="Choisir les articles à garder" title="Garder…">📌</button><button class="cc-btn rouge" data-a="coursesVider" aria-label="Vider toute la liste" title="Vider">🗑</button></span>` : ''}</h2>${(() => { const p = repasDuJour(isoJour(new Date()))[0]; const r = p && recette(p.recette_id); if (!r) return ''; const n = ingredients(r, p.personnes).filter((x) => !x.dans).length; return `<button class="rp-soir" data-a="rpVoir" data-id="${r.id}"><span class="ic">${esc(r.icone)}</span><span class="tx"><small>CE SOIR</small><b>${esc(r.nom)}</b></span><span class="n">${n ? n + ' à acheter ›' : 'tout est là ✓'}</span></button>`; })()}
      <div class="puces">${courses.slice(0, 9).map((c) => `<span class="puce">${iconeArticle(c.nom)} ${esc(c.nom)}${c.source === 'titus' ? '<span class="etq">Titus</span>' : ''}</span>`).join('')}${courses.length > 9 ? `<span class="puce" style="color:var(--pale)">+${courses.length - 9}</span>` : ''}</div>
      ${!courses.length ? '<span class="vide">Rien à acheter</span>' : ''}</div>
    <div class="carte notes clic" data-a="ouvrirPage" data-v="notes" role="button" tabindex="0" aria-label="Ouvrir les notes"><h2>Notes</h2>
      ${notes.map((no) => { const a = membre(no.auteur); return `<div class="mininote"><span>${esc(no.texte)}</span><small style="color:${a ? a.couleur : 'var(--pale)'}">${esc(a ? a.prenom : '')} · ${esc(depuis(no.created_at))}</small></div>`; }).join('') || '<span class="vide">Aucune note</span>'}</div>
    <div class="carte rappels clic" data-a="ouvrirPage" data-v="rappels" role="button" tabindex="0" aria-label="Ouvrir les rappels"><h2>Rappels${(() => { const c = corvees().filter((x) => x.aujourdhui); return c.length ? ` <small>· tâches ${c.filter((x) => x.fait).length}/${c.length}</small>` : ''; })()}</h2>
      ${rappels.map((r) => {
        let s = ''; if (r.echeance) { const d = new Date(r.echeance + 'T00:00:00'); const k = Math.round((d - auj) / 86400000); s = k < 0 ? 'En retard' : k === 0 ? 'Aujourd\'hui' : k <= 14 ? `Dans ${k} jours` : `Avant le ${d.getDate()} ${d.toLocaleDateString('fr-FR', { month: 'short' })}`; }
        const p = r.pour ? membre(r.pour) : null;
        return `<div class="rap"><span class="ic">${i('cloche', 20)}</span><span class="tx"><b>${esc(r.titre)}</b><small${s === 'En retard' ? ' style="color:#A8481F;font-weight:500"' : ''}>${esc([s, p ? p.prenom : ''].filter(Boolean).join(' · '))}</small></span></div>`;
      }).join('') || '<span class="vide">Rien à signaler</span>'}
      <button class="ast-jour" data-a="astOuvrirPage" data-id="${adj.id}"><small>Astuce du jour</small><span>${esc(adj.titre)}</span></button></div>
    <div class="carte anniv"><h2>Anniversaires</h2>
      ${a0 ? `<div class="gros"><b>${a0.p.dans}</b><div style="display:flex;flex-direction:column"><span style="font-size:14px;color:#7A3E1E">${a0.p.dans === 0 ? 'C\'est aujourd\'hui !' : a0.p.dans === 1 ? 'jour avant' : 'jours avant'}${a0.p.age ? ` · ${a0.p.age} ans` : ''}</span><span style="font-size:19px;font-weight:500">${esc(a0.nom)}</span></div></div>
        ${a1 ? `<span style="font-size:14px;color:#7A3E1E">Puis ${esc(a1.nom)} · ${a1.p.date.getDate()} ${a1.p.date.toLocaleDateString('fr-FR', { month: 'short' })}</span>` : ''}` : '<span class="vide" style="color:#7A3E1E">Aucun anniversaire</span>'}</div>
  </section>`;
}

function accueilHtml() {
  if (!ui.session) {
    const a = ui.auth;
    return `<div class="accueil"><div class="boite"><h1>Écran Famille</h1><p>Connecte la tablette avec son compte (ou crée-le).</p>
      ${a.erreur ? `<p class="erreur">${esc(a.erreur)}</p>` : ''}${a.info ? `<p class="info">${esc(a.info)}</p>` : ''}
      <form data-form="connexion" style="display:flex;flex-direction:column;gap:14px">
        <label class="champ">E-mail du compte tablette<input type="email" name="email" required autocomplete="username"></label>
        <label class="champ">Mot de passe<input type="password" name="mdp" required minlength="8" autocomplete="current-password"></label>
        <div class="rangee"><button class="gros-btn" type="submit" name="mode" value="connexion">Se connecter</button><button class="gros-btn second" type="submit" name="mode" value="inscription">Créer le compte</button></div>
      </form></div></div>`;
  }
  const r = ui.rejoindre;
  return `<div class="accueil"><div class="boite"><h1>Relier la tablette</h1><p>Tape le code famille (visible dans « Plus » sur le téléphone d'un membre).</p>
    ${r.erreur ? `<p class="erreur">${esc(r.erreur)}</p>` : ''}
    <form data-form="code" style="display:flex;flex-direction:column;gap:14px">
      <label class="champ">Code famille<input name="code" inputmode="numeric" maxlength="6" required style="font-size:32px;letter-spacing:.5em;text-align:center"></label>
      <button class="gros-btn">Relier cette tablette</button></form>
    <button class="gros-btn danger" data-a="deconnexion">Se déconnecter</button></div></div>`;
}

// Voyant vert : le micro est ouvert, on peut parler
function majVoyant() {
  const z = document.getElementById('voyant'); if (!z) return;
  const on = !!ui.ecoute;
  if (on && !z.classList.contains('on')) z.innerHTML = '<span class="pt"></span>Parle, je t\'écoute';
  z.classList.toggle('on', on);
}
function rendre() {
  majPerso(state.perso);
  majVoyant();
  cadre.style.background = FONDS[moment()];
  if (!ui.session || !state.moi) {
    vue.innerHTML = ui.session && !ui.pret ? '<div class="accueil"><p>Chargement…</p></div>' : accueilHtml();
    zVeille.innerHTML = '';
    return;
  }
  vue.innerHTML = `<div class="ecran">${enteteHtml()}${agendaHtml()}${cartesHtml()}</div>`;
  rendrePage();
  rendreVeille();
}

// ---------- Mode veille photo ----------
const hm = (s) => { const [h, m] = (s || '0:0').split(':').map(Number); return h * 60 + m; };
// Tant que la musique joue (radio ou YouTube), pas de veille ni d'effet de repos
const musiqueActive = () => { const e = etatMusique(); return !!e.mode && !e.pause; };
function enVeille() {
  if (ui.veilleForcee) return true;
  if (musiqueActive()) return false;
  if (Date.now() < ui.reveilJusqua) return false;
  const n = new Date(); const t = n.getHours() * 60 + n.getMinutes();
  const a = hm(reglages.veilleDebut), b = hm(reglages.veilleFin);
  return a > b ? (t >= a || t < b) : (t >= a && t < b);
}
function rendreVeille() {
  if (!enVeille()) { zVeille.innerHTML = ''; return; }
  if (effetActif()) arreterEffet();
  const n = new Date(); const demain = ajouterJours(debutJour(n), 1);
  const occs = (n.getHours() < 6 ? occsJour(debutJour(n)) : occsJour(demain)).sort((a, b) => a.debut - b.debut).slice(0, 3);
  const photo = ui.photos.length ? ui.photos[ui.photoIdx % ui.photos.length] : null;
  const existante = zVeille.querySelector('.veille');
  const contenuInfo = `
    <div class="bulle" style="top:32px;right:40px;padding:10px 18px;border-radius:999px;font-size:16px;display:flex;gap:14px;align-items:center">
      ${ui.meteo ? `<span>${ui.meteo.temp}° · ${esc(CODES[ui.meteo.code] || '')}</span>` : ''}${ui.meteo && ui.meteo.demain ? `<span style="opacity:.6">|</span><span>Demain ${ui.meteo.demain.min}°/${ui.meteo.demain.max}°${ui.meteo.demain.pluie >= 50 ? ' · pluie' : ''}</span>` : ''}</div>
    <div class="bulle" style="left:40px;bottom:40px"><div class="h">${deux(n.getHours())}<span class="dp">:</span>${deux(n.getMinutes())}</div><div style="font-size:20px;font-weight:300;margin-top:6px">${majuscule(JOURS[jourIso(n) - 1])} ${n.getDate()} ${MOIS[n.getMonth()]}</div></div>
    <div class="bulle" style="right:40px;bottom:40px;width:380px;display:flex;flex-direction:column;gap:12px">
      <span style="font-size:13px;font-weight:600;letter-spacing:1.5px;color:#F4D9A8">${n.getHours() < 6 ? 'AUJOURD\'HUI' : 'DEMAIN'}</span>
      ${occs.map((o) => { const ids = liensDe(o.ev.id); return `<div style="display:flex;align-items:center;gap:12px"><span style="width:10px;height:10px;border-radius:50%;background:${tous(ids) ? '#B7ADF5' : couleurDe(ids) || '#B7ADF5'}"></span><span style="font-size:17px;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(o.ev.titre)}</span><span style="font-size:16px;font-weight:500">${o.ev.journee_entiere ? 'journée' : hhmm(o.debut)}</span></div>`; }).join('') || '<span style="font-size:16px;opacity:.8">Rien de prévu</span>'}
      <span style="font-size:13px;color:#E6DDD2">Touchez l'écran pour revenir</span></div>`;
  if (!existante) {
    zVeille.innerHTML = `<div class="veille" data-a="reveil"><div class="photo" id="ph1"><div class="fond"></div><div class="img"></div></div><div class="photo" id="ph2"><div class="fond"></div><div class="img"></div></div><div id="vinfo">${contenuInfo}</div></div>`;
    if (photo) { const p = zVeille.querySelector('#ph1'); poserPhoto(p, photo); p.classList.add('vis'); }
  } else {
    zVeille.querySelector('#vinfo').innerHTML = contenuInfo;
  }
}
// La photo entière est affichée (« ajuster ») ; le vide autour est rempli par la même photo floutée
// Cadrage : une photo en paysage remplit l'écran (léger rognage, visages plutôt en haut) ;
// une photo en portrait ou très allongée est affichée en entier sur un fond flouté
function cadrerPhoto(img, r) {
  const remplir = r >= 1.25 && r <= 2.1;
  img.style.backgroundSize = remplir ? 'cover' : 'contain';
  img.style.backgroundPosition = remplir ? 'center 35%' : 'center';
}
function poserPhoto(el, url) {
  const u = `url('${String(url).replace(/'/g, '%27')}')`; const img = el.querySelector('.img');
  el.querySelector('.fond').style.backgroundImage = u; img.style.backgroundImage = u; img.dataset.u = url; cadrerPhoto(img, 0);
  const test = new Image(); test.onload = () => { if (img.dataset.u === url) cadrerPhoto(img, test.naturalWidth / test.naturalHeight); }; test.src = url;
  img.style.animation = 'none'; void el.offsetWidth; img.style.animation = '';
}
function photoSuivante() {
  if (!enVeille() || ui.photos.length < 2) return;
  ui.photoIdx = (ui.photoIdx + 1) % ui.photos.length;
  const a = zVeille.querySelector('#ph1'); const b = zVeille.querySelector('#ph2'); if (!a || !b) return;
  const [vis, cache] = a.classList.contains('vis') ? [a, b] : [b, a];
  poserPhoto(cache, ui.photos[ui.photoIdx]);
  cache.classList.add('vis'); vis.classList.remove('vis');
}
async function chargerPhotos() {
  const { data } = await sb.storage.from('photos').list('', { limit: 100 });
  const noms = (data || []).filter((f) => f.name && !f.name.startsWith('.')).map((f) => f.name);
  const urls = [];
  for (const nom of noms) { const u = await urlImage('photos', nom); if (u) urls.push(u); }
  for (let k = urls.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [urls[k], urls[j]] = [urls[j], urls[k]]; }
  ui.photos = urls;
}

// ---------- Fenêtres ----------
function fenetre(titre, corps) {
  zFen.innerHTML = `<div class="voile" data-a="fermerVoile"><div class="fen" role="dialog" aria-modal="true"><h2>${esc(titre)}<button class="btn rond" data-a="fermer" aria-label="Fermer">${i('fermer')}</button></h2>${corps}</div></div>`;
}
const fermer = () => { zFen.innerHTML = ''; ui.codeVisible = false; };

function formRdv(pre = {}, ev = null) {
  const d = ev ? new Date(ev.debut) : pre.debut || (() => { const x = new Date(ui.ref); const h = new Date().getHours(); x.setHours(Math.min(h + 1, 21), 0, 0, 0); return x; })();
  const f = ev && ev.fin ? new Date(ev.fin) : pre.fin || new Date(d.getTime() + 3600000);
  const journee = ev ? ev.journee_entiere : !!pre.journee;
  const qui = ev ? liensDe(ev.id) : pre.qui || [];
  const rep = ev ? ev.repetition || 'aucune' : 'aucune';
  fenetre(ev ? 'Modifier le rendez-vous' : 'Nouveau rendez-vous', `<form data-form="rdv" data-id="${ev ? ev.id : ''}" style="display:flex;flex-direction:column;gap:14px">
    <label class="champ">Titre<input name="titre" required maxlength="120" value="${esc(ev ? ev.titre : pre.titre || '')}"></label>
    <div class="rangee"><label class="champ">Date<input type="date" name="date" value="${isoDate(d)}" required></label>
      <label class="champ">Jusqu'au<input type="date" name="date2" value="${journee && f - d > 86400000 ? isoDate(ajouterJours(f, -1)) : ''}"></label>
      <label class="champ">Début<input type="time" name="h1" value="${journee ? '' : hhmm(d)}"></label><label class="champ">Fin<input type="time" name="h2" value="${journee ? '' : hhmm(f)}"></label></div>
    <label style="display:flex;gap:10px;align-items:center;font-size:17px;min-height:44px"><input type="checkbox" name="journee" ${journee ? 'checked' : ''} style="width:24px;height:24px;accent-color:var(--accent)">Toute la journée <small style="color:var(--pale);font-size:14px">· vacances sur plusieurs jours : remplis « Jusqu'au »</small></label>${ev && ev.repetition && ev.repetition !== 'aucune' ? '<p style="margin:-6px 0 0;font-size:13px;color:var(--pale)">Rendez-vous répété : la date est celle du premier de la série, la changer déplace toute la série.</p>' : ''}
    <div class="champ">Qui ? <span style="font-weight:400;color:var(--pale);font-size:13px">(« Tous » = toute la famille)</span><div class="choix">${personnes().map((p) => `<label><input type="checkbox" name="qui" value="${p.id}" data-c="quiPersonne" ${qui.includes(p.id) ? 'checked' : ''}><span style="width:12px;height:12px;border-radius:50%;background:${p.couleur}"></span>${esc(p.prenom)}</label>`).join('')}
      <label style="border-color:var(--accent)"><input type="checkbox" name="tous" data-c="quiTous" ${personnes().length && personnes().every((p) => qui.includes(p.id)) ? 'checked' : ''}><span style="width:12px;height:12px;border-radius:50%;background:var(--accent)"></span>Tous</label></div></div>
    <div class="rangee"><label class="champ">Lieu<input name="lieu" maxlength="120" value="${esc(ev && ev.lieu || '')}" placeholder="Facultatif"></label>
      <label class="champ">Répétition<select name="repetition">${[['aucune', 'Aucune'], ['jour', 'Tous les jours'], ['semaine', 'Chaque semaine'], ['mois', 'Tous les mois'], ['annee', 'Tous les ans']].map(([v, l]) => `<option value="${v}" ${rep === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
    ${ev && rep !== 'aucune' ? '<p style="margin:0;font-size:14px;color:var(--doux)">Ce rendez-vous se répète : la modification s\'applique à toutes les fois.</p>' : ''}
    <div class="rangee"><button class="gros-btn">Enregistrer</button>${ev ? `<button type="button" class="gros-btn danger" data-a="supprRdv" data-id="${ev.id}">Supprimer</button>` : ''}<button type="button" class="gros-btn second" data-a="fermer">Annuler</button></div></form>`);
}

// Retire plusieurs articles d'un coup (avec « Annuler »)
function supprimerCourses(l, gardes = 0) {
  const copies = l.map((c) => ({ ...c }));
  ecrire(copies.map((c) => ({ cle: 'courses', op: 'delete', ligne: { id: c.id } })))
    .then(() => toast(`${copies.length} article${copies.length > 1 ? 's' : ''} retiré${copies.length > 1 ? 's' : ''}${gardes ? `, ${gardes} gardé${gardes > 1 ? 's' : ''}` : ''}.`, () => ecrire(copies.map((c) => ({ cle: 'courses', op: 'insert', ligne: c })))))
    .catch(() => {});
}

function confirmer(titre, texte, libelle, action) {
  fenetre(titre, `<p style="margin:0;font-size:18px">${esc(texte)}</p>
    <div class="rangee"><button class="gros-btn" style="background:#B3261E" data-a="confirmerOui">${esc(libelle)}</button><button class="gros-btn second" data-a="fermer">Annuler</button></div>`);
  ui.confirmation = action;
}

// ---------- Pages (courses, notes, rappels) ----------
function pageCourses() {
  const aPrendre = state.courses.filter((c) => !c.pris).sort((a, b) => a.created_at < b.created_at ? -1 : 1);
  const pris = state.courses.filter((c) => c.pris).sort((a, b) => (a.pris_le || '') > (b.pris_le || '') ? -1 : 1);
  const ligne = (c) => { const m = membre(c.ajoute_par); return `<div class="ligne-p ${c.pris ? 'fait' : ''}">
    <label><input type="checkbox" data-c="prendre" data-id="${c.id}" ${c.pris ? 'checked' : ''}><span class="ic-article" aria-hidden="true">${iconeArticle(c.nom)}</span><span class="tx"><b>${esc(c.nom)}${(() => { const s = infoSucre(c.nom); return s ? ' ' + pastilleSucre(s.niveau) : ''; })()}</b>${c.quantite ? `<small>${esc(c.quantite)}</small>` : ''}</span></label>
    ${c.source === 'titus' ? '<span class="etq">Titus</span>' : m ? `<span class="pt" style="background:${m.couleur}" title="${esc(m.prenom)}"></span>` : ''}
    <button class="btn rond" data-a="modifCourse" data-id="${c.id}" aria-label="Modifier ${esc(c.nom)}">${i('modifier', 20)}</button>
    <button class="btn rond rouge" data-a="supprCourse" data-id="${c.id}" aria-label="Supprimer ${esc(c.nom)}">${i('poubelle', 20)}</button></div>`; };
  return { titre: `Courses <small>· ${aPrendre.length} à prendre</small>`, outils: `${voixOk() ? `<button class="btn fort ${ui.ecoute ? 'ecoute' : ''}" data-a="parler">${i('micro', 18, 2)}Parler</button>` : ''}`,
    corps: `<form class="ajout-p" data-form="ajoutCourse" autocomplete="off"><input name="nom" maxlength="120" placeholder="Ajouter un article (plusieurs : séparés par des virgules)" aria-label="Nouvel article" list="liste-articles"><button class="gros-btn">${i('ajouter', 20, 2.2)} Ajouter</button></form>${(() => { const tousG = propositionsArticles(aPrendre); const tous = tousG.flatMap((x) => x.articles); const g = filtrerGroupes(tousG, ui.catCourses); return `<datalist id="liste-articles">${tous.map((x) => `<option value="${esc(x.nom)}"></option>`).join('')}</datalist><div class="menus-articles"><select class="menu-articles cat" data-c="choixCategorie" aria-label="Catégorie">${optionsCategories(tousG, ui.catCourses, esc)}</select><select class="menu-articles" data-c="choixArticle" aria-label="Choisir un article dans la liste"><option value="" selected>🛒 Choisir un article (${nbPropositions(g)})…</option><option value="__ecrire">✏️ Écrire un autre article…</option>${optionsMenu(g, esc, !ui.catCourses)}</select></div>`; })()}
    ${blocHabituels(aPrendre)}
    <div class="colonnes"><div><h3>À prendre</h3>${aPrendre.map(ligne).join('') || '<p class="vide">La liste est vide.</p>'}</div>
      <div><h3>Déjà pris</h3>${pris.map(ligne).join('') || '<p class="vide">Rien pour l\'instant.</p>'}${pris.length ? '<button class="gros-btn danger" data-a="viderPris">Vider les articles pris</button>' : ''}</div></div>` };
}
function pageNotes() {
  const notes = state.notes.slice().sort((a, b) => (b.epingle - a.epingle) || (a.created_at < b.created_at ? 1 : -1));
  return { titre: `Notes <small>· ${notes.length}</small>`, outils: `${voixOk() ? `<button class="btn ${ui.ecoute ? 'ecoute' : ''}" data-a="parler" data-v="note">${i('micro', 18, 2)}Dicter une note</button>` : ''}<button class="btn fort" data-a="nouvelleNote">${i('ajouter', 18, 2.2)}Nouvelle note</button>`,
    corps: `<div class="grille-notes">${notes.map((n) => { const a = membre(n.auteur); const p = n.pour ? membre(n.pour) : null; return `<article class="note-p">
      <div class="haut-n"><small style="color:${a ? a.couleur : 'var(--pale)'}">${esc(a ? a.prenom : '')} · ${esc(depuis(n.created_at))}</small>
        <button class="btn rond ${n.epingle ? 'actif' : ''}" data-a="epingler" data-id="${n.id}" aria-pressed="${n.epingle}" aria-label="${n.epingle ? 'Désépingler' : 'Épingler'}">${i('epingle', 18, n.epingle ? 2.4 : 1.8)}</button></div>
      <p>${esc(n.texte)}</p>
      <div class="bas-n"><span class="etiq">Pour : ${esc(p ? p.prenom : 'Tous')}</span><span><button class="btn rond" data-a="modifNote" data-id="${n.id}" aria-label="Modifier la note">${i('modifier', 18)}</button><button class="btn rond rouge" data-a="supprNote" data-id="${n.id}" aria-label="Supprimer la note">${i('poubelle', 18)}</button></span></div>
    </article>`; }).join('') || '<p class="vide">Aucune note. Touche « Nouvelle note » pour en ajouter une.</p>'}</div>` };
}
function pageRappels() {
  const auj = debutJour(new Date());
  const taches = state.rappels.filter((r) => r.type === 'tache').map((t) => ({ ...t, d: prochaineTache(t.jour_semaine || 1, t.fait_le) })).sort((a, b) => a.d - b.d);
  const rappels = state.rappels.filter((r) => r.type === 'rappel').sort((a, b) => (!!a.fait_le - !!b.fait_le) || ((a.echeance || '9') < (b.echeance || '9') ? -1 : 1));
  const quand = (d) => { const k = Math.round((d - auj) / 86400000); return k === 0 ? 'aujourd\'hui' : k === 1 ? 'demain' : `dans ${k} jours`; };
  const lt = taches.map((t) => `<div class="ligne-p"><label><input type="checkbox" data-c="tacheFaite" data-id="${t.id}" data-v="${isoDate(t.d)}"><span class="pt" style="background:${esc(t.couleur || 'var(--accent)')};width:14px;height:14px"></span><span class="tx"><b>${esc(t.titre)}</b><small>${JOURS[(t.jour_semaine || 1) - 1]}${t.moment ? ' ' + esc(t.moment) : ''} · ${quand(t.d)}</small></span></label>
    <button class="btn rond" data-a="modifRappel" data-id="${t.id}" aria-label="Modifier ${esc(t.titre)}">${i('modifier', 20)}</button><button class="btn rond rouge" data-a="supprRappel" data-id="${t.id}" aria-label="Supprimer ${esc(t.titre)}">${i('poubelle', 20)}</button></div>`).join('');
  const lr = rappels.map((r) => { const p = r.pour ? membre(r.pour) : null; let e = ''; if (r.echeance) { const d = new Date(r.echeance + 'T00:00:00'); const k = Math.round((d - auj) / 86400000); e = k < 0 ? 'en retard' : `avant le ${d.getDate()} ${MOIS[d.getMonth()]}${k <= 14 ? ` · ${quand(d)}` : ''}`; }
    return `<div class="ligne-p ${r.fait_le ? 'fait' : ''}"><label><input type="checkbox" data-c="rappelFait" data-id="${r.id}" ${r.fait_le ? 'checked' : ''}><span class="tx"><b>${esc(r.titre)}</b><small>${esc([e, p ? 'pour ' + p.prenom : ''].filter(Boolean).join(' · '))}</small></span></label>
    <button class="btn rond" data-a="modifRappel" data-id="${r.id}" aria-label="Modifier ${esc(r.titre)}">${i('modifier', 20)}</button><button class="btn rond rouge" data-a="supprRappel" data-id="${r.id}" aria-label="Supprimer ${esc(r.titre)}">${i('poubelle', 20)}</button></div>`; }).join('');
  const lc = corvees().map((c) => { const p = c.pour ? membre(c.pour) : null; return `<div class="ligne-p ${c.fait ? 'fait' : ''}"><label><input type="checkbox" data-c="corveeFaite" data-id="${c.id}" data-v="${c.cle}" ${c.fait ? 'checked' : ''}><span class="pt" style="background:${p ? p.couleur : 'var(--accent)'};width:14px;height:14px"></span><span class="tx"><b>${esc(c.titre)}</b><small>${esc([p ? p.prenom : 'Tout le monde', c.quand].join(' · '))}</small></span></label>
    <button class="btn rond" data-a="modifRappel" data-id="${c.id}" aria-label="Modifier ${esc(c.titre)}">${i('modifier', 20)}</button><button class="btn rond rouge" data-a="supprRappel" data-id="${c.id}" aria-label="Supprimer ${esc(c.titre)}">${i('poubelle', 20)}</button></div>`; }).join('');
  return { titre: 'Rappels et maison', outils: '',
    corps: `<div class="colonnes"><div><h3>Tâches de chacun</h3>${lc || '<p class="vide">Aucune tâche attribuée.</p>'}<button class="gros-btn second" data-a="nouveauRappel" data-v="corvee">${i('ajouter', 20, 2.2)} Ajouter une tâche pour quelqu'un</button>
      <h3 style="margin-top:18px">Poubelles et tâches de la semaine</h3>${lt || '<p class="vide">Aucune tâche.</p>'}<button class="gros-btn second" data-a="nouveauRappel" data-v="tache">${i('ajouter', 20, 2.2)} Ajouter une tâche de la semaine</button></div>
      <div><h3>Rappels</h3>${lr || '<p class="vide">Aucun rappel.</p>'}<button class="gros-btn second" data-a="nouveauRappel" data-v="rappel">${i('ajouter', 20, 2.2)} Ajouter un rappel</button></div></div>` };
}
function pageAide() {
  const bloc = (ic, coul, titre, debut, ex, plus = '') => `<div class="acarte"><h2><span style="color:${coul}">${i(ic, 26, 1.8)}</span>${titre}</h2>
    ${debut ? `<p class="adeb">Commence par : <b>${debut}</b></p>` : ''}<ul>${ex.map((x) => `<li>« ${x} »</li>`).join('')}</ul>${plus ? `<p class="aplus">${plus}</p>` : ''}</div>`;
  const corps = `<div class="aide-grille">
    ${bloc('courses', '#2E8B57', 'Courses', 'ajoute, rajoute, mets, achète, il faut, il manque, on n\'a plus de', ['Ajoute du pain et des œufs', 'Il manque du café', 'Lait'], 'Aussi : faut, il faut acheter, on a plus de, y a plus de, on a besoin de, pense à acheter, n\'oublie pas d\'acheter, prends, courses… Un mot seul est ajouté aux courses.')}
    ${bloc('notes', '#C9822B', 'Notes', 'note, nouvelle note, prends note, écris', ['Note : appeler le plombier', 'Écris acheter un cadeau pour mamie'], 'Aussi : mémo, pense-bête, retiens que, n\'oublie pas que, souviens-toi que.')}
    ${bloc('agenda', '#6D5BD0', 'Rendez-vous', 'rendez-vous, rdv, prends rendez-vous, réunion, rappelle-moi, j\'ai… — ou un jour + une heure', ['Rendez-vous chez le dentiste demain à 14 heures 30', 'Foot de Lucas samedi à 10 heures', 'Piscine demain de 14 h à 16 h', 'Réunion jeudi à 9 h pendant 2 heures', 'Dentiste à 9 h 30 (aujourd\'hui)'], 'Jours : aujourd\'hui, ce soir, demain, après-demain, lundi… dimanche, le 12 novembre.<br>Heures : 14 h, quatorze heures trente, et quart, et demie, moins le quart, midi.<br>Un prénom de la famille est coché tout seul. Sans heure : journée entière.')}
    ${bloc('cloche', '#C8446F', 'Minuteur', 'minuteur, minuterie, chrono, sonne dans, préviens-moi dans', ['Minuteur 10 minutes', 'Mets un minuteur de 5 minutes pour les pâtes', 'Minuteur une heure et demie', 'Combien de temps reste le minuteur ?', 'Arrête le minuteur'], 'Aussi : un quart d\'heure, une demi-heure, 45 secondes. Il sonne sur la tablette ; « +1 » ajoute une minute, la croix l\'arrête.')}
    ${bloc('micro', '#6D5BD0', 'Hé tablette', 'hé tablette, puis la demande', ['Hé tablette… → « Je t\'écoute » → Nouvelle note → « Je note quoi ? »', 'Hé tablette… → Courses → « Qu\'est-ce que j\'ajoute ? »', 'Hé tablette… → Rendez-vous → « C\'est quoi ? » puis « Quel jour, à quelle heure ? »', 'Hé tablette… → Message, Rappel, Minuteur, ou une question'], 'Sans toucher l\'écran. À la fin, la tablette demande « Modifier, annuler ou valider ? ». L\'écoute reste sur la tablette (rien n\'est envoyé sur Internet). Se règle dans Réglages.')}
    ${bloc('chercher', '#2F80ED', 'Savoir', 'c\'est qui, c\'est quoi, définition de', ['C\'est qui Claude François ?', 'C\'est quoi un ornithorynque ?', 'Définition de procrastiner', 'Parle-moi de la Bretagne'], 'Une fenêtre s\'ouvre avec la fiche Wikipédia (photo + résumé) ou la définition du dictionnaire, lue à voix haute. Aussi avec le bouton 🔎 de l\'accueil.')}
    ${bloc('notes', '#2F80ED', 'Messages', 'dis à, préviens, rappelle à, message pour', ['Dis à Lucas de sortir le chien', 'Préviens tout le monde que le repas est prêt', 'Message pour Morgane : appelle mamie', 'Est-ce que j\'ai des messages ?'], 'Le message s\'affiche sur la tablette (pastille en haut) et sur le téléphone de la personne.')}
    ${bloc('courses', '#C2410C', 'Repas', 'ajoute les ingrédients de, on mange quoi, montre les recettes', ['Ajoute les ingrédients des lasagnes', 'Qu\'est-ce qu\'on mange ce soir ?', 'On mange quoi demain ?', 'Montre les recettes'], 'Bouton 🍽️ à côté de « Ajouter » : choisis une recette, coche ce qu\'il faut acheter, puis « Ajouter aux courses ». « Prévoir » met le repas dans « À cuisiner », avec ou sans jour. Le repas du soir s\'affiche en haut et dans la carte Courses.')}
    ${bloc('courses', '#0E9F6E', 'Avec ce qu\'il reste', 'qu\'est-ce que je peux faire avec, recettes avec, j\'ai … qu\'est-ce qu\'on peut faire', ['Qu\'est-ce que je peux faire avec des œufs, du jambon et du fromage ?', 'Que faire avec du riz et du poulet ?', 'J\'ai des pâtes et du thon, qu\'est-ce qu\'on peut cuisiner ?'], 'Page Repas, bouton 🧊 : choisis les aliments dans la liste ou écris-les. Tu vois ✅ ce qu\'on peut faire tout de suite, 🟡 ce qu\'il manque à 1 ou 2 ingrédients près (bouton pour les ajouter aux courses), 🔸 le reste. Sel, poivre, huile, beurre, épices, herbes et bouillon sont supposés être là. Les moins sucrées d\'abord.')}
    ${bloc('coche', '#D3392F', 'Sucre', 'c\'est bon pour moi, je peux manger, je peux boire, combien de sucre', ['Est-ce que le Coca c\'est bon pour moi ?', 'Je peux manger une banane ?', 'Combien de sucre dans les lasagnes ?', 'Le thé glacé est-il bon pour moi ?'], 'Réponse : 🟢 peu sucré, 🟠 avec modération, 🔴 à éviter. Les pastilles s\'affichent aussi dans les recettes et les courses. Pour un produit de marque inconnu, la tablette cherche sur Open Food Facts (Internet). Ce sont des estimations : ton médecin reste la référence.')}
    ${bloc('soleil', '#D9774A', 'Le point du jour', '', ['Bonjour', 'Le point de la journée', 'C\'est quoi ma journée ?'], 'Donne la météo et les rendez-vous du jour, seulement quand tu le demandes.')}
    ${bloc('coche', '#1F8A4C', 'Tâches', '', ['Qu\'est-ce qu\'il y a comme tâches ?', 'C\'est quand la prochaine poubelle ?'], 'Les tâches de chacun se gèrent dans la carte Rappels. Le planning de travail (Matin, Nuit…) se remplit depuis l\'onglet Agenda du téléphone et s\'affiche ici à côté des prénoms.<br>Astuce : commence par « montre-moi » ou « affiche » (la météo, les courses, les notes, les messages, l\'agenda de demain…) pour ouvrir la page en plus de la réponse.')}
    ${bloc('soleil', '#D9774A', 'Questions', 'qu\'est-ce que, on a quoi, quand, quel, est-ce que, il va, dis-moi', ['Qu\'est-ce qu\'on a demain ?', 'On a quoi cette semaine ?', 'Quel temps fait-il ?', 'Météo pour demain', 'Montre-moi la météo de la semaine', 'Est-ce qu\'il va pleuvoir mardi ?', 'Qu\'est-ce qu\'il y a sur la liste ?', 'Quelles sont les notes ?', 'C\'est quand la prochaine poubelle ?', 'C\'est quand l\'anniversaire de Morgane ?', 'Quelle heure est-il ?', 'Qui travaille demain ?', 'Lucas travaille samedi ?', 'Quelles tâches demain ?'])}
  </div>
  <p style="margin:0;color:var(--pale);font-size:15px">Tu peux ajouter « tablette », « tu peux », « s'il te plaît », « je voudrais »… ils sont ignorés. Parle normalement, près de la tablette. Appuie une 2e fois sur « Parler » pour arrêter l'écoute.</p>`;
  return { titre: 'Ce que je comprends <small>· à la voix</small>', outils: voixOk() ? `<button class="btn fort" data-a="parlerAide">${i('micro', 18, 2)}Parler</button>` : '', corps };
}

// ---------- Repas et recettes ----------
ui.rp = { id: null, pers: null, coches: new Set(), filtre: 'tous' };
const libJourT = (iso) => { if (!iso) return 'sans jour'; const d = new Date(iso + 'T12:00:00'); const a = debutJour(new Date()); return memeJour(d, a) ? 'ce soir' : memeJour(d, ajouterJours(a, 1)) ? 'demain' : `${JOURS[jourIso(d) - 1]} ${d.getDate()}`; };
// ---------------- Savoir : Wikipédia et définitions ----------------
function fenRecherche(q = '') {
  fenetre('Rechercher', `<form class="sv-form" data-form="savoir" autocomplete="off">
      <input name="q" maxlength="100" value="${esc(q)}" placeholder="Une personne, un lieu, un animal, un mot…" aria-label="Que chercher ?">
      <div class="rangee"><button class="gros-btn" name="mode" value="wiki">📖 Wikipédia</button><button class="gros-btn second" name="mode" value="def">🔤 Définition</button></div>
    </form>
    <p class="fr-aide" style="margin:0">À la voix : « Hé tablette, c'est qui Claude François ? », « c'est quoi un ornithorynque ? », « définition de procrastiner ».</p>`);
  setTimeout(() => { const i = zFen.querySelector('.sv-form input'); if (i) i.focus(); }, 50);
}
async function afficherSavoir(mode, q, lire = true) {
  if (!q) return fenRecherche();
  fenetre(mode === 'def' ? 'Définition' : 'Wikipédia', `<p class="vide" style="margin:0">Je cherche « ${esc(q)} »…</p>`);
  let r = null;
  try { r = mode === 'def' ? await definition(q) : await ficheWikipedia(q); } catch (e) { r = null; }
  if (!r && mode === 'def') { try { const f = await ficheWikipedia(q); if (f) { mode = 'wiki'; r = f; } } catch (e) { /* rien */ } }
  if (!r) { fenetre('Rien trouvé', `<p style="margin:0;font-size:18px">Je n'ai rien trouvé pour « ${esc(q)} ».</p><div class="rangee"><button class="gros-btn" data-a="ouvrirRecherche" data-v="${esc(q)}">Chercher autre chose</button><button class="gros-btn second" data-a="fermer">Fermer</button></div>`); if (lire) parlerSi(`Je n'ai rien trouvé pour ${q}.`); return; }
  if (mode === 'def') {
    ui.savoirTexte = `${r.mot}. ` + r.sens.map((x) => `${x.nature} : ${x.definitions[0]}`).join(' ');
    fenetre(`🔤 ${esc(r.mot)}`, `<div class="sv-def">${r.sens.map((x) => `<h3>${esc(x.nature)}</h3><ol>${x.definitions.map((d) => `<li>${esc(d)}</li>`).join('')}</ol>`).join('')}</div>
      <p class="sv-source">Source : Wiktionnaire</p>
      <div class="rangee"><button class="gros-btn" data-a="savoirLire">🔊 Lire</button><button class="gros-btn second" data-a="ouvrirRecherche">🔎 Autre recherche</button><button class="gros-btn second" data-a="fermer">Fermer</button></div>`);
  } else {
    ui.savoirTexte = `${r.titre}. ${debutTexte(r.texte, 3)}`;
    fenetre(`📖 ${esc(r.titre)}`, `<div class="sv-fiche">${r.image ? `<img src="${esc(r.image)}" alt="" referrerpolicy="no-referrer">` : ''}<div>${r.sousTitre ? `<p class="sv-sous">${esc(r.sousTitre)}</p>` : ''}<p class="sv-texte">${esc(r.texte)}</p></div></div>
      <p class="sv-source">Source : Wikipédia</p>
      <div class="rangee"><button class="gros-btn" data-a="savoirLire">🔊 Lire</button><button class="gros-btn second" data-a="ouvrirRecherche">🔎 Autre recherche</button><button class="gros-btn second" data-a="fermer">Fermer</button></div>`);
  }
  if (lire) parlerSi(mode === 'def' ? ui.savoirTexte : `${r.titre}. ${debutTexte(r.texte, 2)}`);
}

// ---------------- Musique : radios et YouTube ----------------
const zLecteur = document.getElementById('lecteur');
function majLecteur() {
  const e = etatMusique();
  zLecteur.className = e.mode ? `on ${e.mode} ${e.mode === 'yt' ? e.taille : ''}` : '';
  if (!e.mode) { zLecteur.querySelector('.barre').innerHTML = ''; return; }
  zLecteur.querySelector('.barre').innerHTML = `<span class="lc-ic" aria-hidden="true">${e.ic || '♪'}</span>
    <span class="lc-tx"><b>${esc(e.titre)}</b><small>${esc(e.erreur || e.sous || '')}</small></span>
    ${e.mode === 'yt' ? `<button class="lc-b" data-a="musPrec" aria-label="Précédent">⏮</button>` : ''}
    <button class="lc-b" data-a="${e.pause ? 'musReprendre' : 'musPause'}" aria-label="${e.pause ? 'Reprendre' : 'Pause'}">${e.pause ? '▶' : '⏸'}</button>
    ${e.mode === 'yt' ? `<button class="lc-b" data-a="musSuiv" aria-label="Suivant">⏭</button>` : ''}
    <button class="lc-b" data-a="musVol" data-v="-15" aria-label="Moins fort">🔉</button><button class="lc-b" data-a="musVol" data-v="15" aria-label="Plus fort">🔊</button>
    ${e.mode === 'yt' ? `<button class="lc-b coeur" data-a="musCoeur" aria-label="Enregistrer dans les favoris">♥</button>` : ''}
    ${e.mode === 'yt' ? `<button class="lc-b" data-a="musTaille" aria-label="${e.taille === 'grand' ? 'Réduire la vidéo' : 'Agrandir la vidéo'}">${e.taille === 'grand' ? '↘' : '⤢'}</button>` : ''}
    ${voixOk() ? `<button class="lc-b micro" data-a="parler" aria-label="Parler à la tablette">🎤</button>` : ''}
    <button class="lc-b stop" data-a="musStop" aria-label="Arrêter la musique">✕</button>`;
}
quandMusiqueChange(() => { majLecteur(); if (ui.page === 'musique') rendre(); rendreVeille(); });
// Lance une radio ou une recherche YouTube ; renvoie la phrase à dire
async function lancerMusique(q, radio) {
  try {
    if (radio) { const nom = await jouerRadio(q); return `Je mets ${nom}.`; }
    toast(`Je cherche « ${q} » sur YouTube…`);
    const titre = await jouerYoutube(q, zLecteur.querySelector('.video'));
    return `Je mets ${titre.replace(/\(.*?\)|\[.*?\]/g, '').trim()}.`;
  } catch (e) {
    if (e && e.name === 'NotAllowedError') return 'Touche l\'écran une fois, puis redemande : la tablette bloque le son tant que personne ne l\'a touchée.';
    return (e && e.message) || 'Je n\'arrive pas à lancer la musique.';
  }
}
// Favoris musique par personne
const favorisDe = (id) => state.favoris.filter((f) => f.membre === id).sort((a, b) => (a.created_at < b.created_at ? -1 : 1));
async function enregistrerFavori(p) {
  const v = videoEnCours();
  if (!v) return etatMusique().mode === 'radio' ? 'Je ne peux enregistrer que les musiques YouTube, pas la radio.' : 'Aucune musique YouTube en cours.';
  if (state.favoris.some((f) => f.membre === p.id && f.video_id === v.id)) return `Elle est déjà dans les favoris de ${p.prenom}.`;
  await ecrire([{ cle: 'favoris', op: 'insert', ligne: { id: crypto.randomUUID(), membre: p.id, video_id: v.id, titre: v.titre.slice(0, 200), chaine: (v.chaine || '').slice(0, 120) || null } }]);
  return `C'est enregistré dans les favoris de ${p.prenom}.`;
}
async function retirerFavori(p) {
  const v = videoEnCours(); if (!v) return 'Aucune musique YouTube en cours.';
  const f = state.favoris.find((x) => x.membre === p.id && x.video_id === v.id);
  if (!f) return `Elle n'est pas dans les favoris de ${p.prenom}.`;
  await ecrire([{ cle: 'favoris', op: 'delete', ligne: { id: f.id } }]);
  return `Retirée des favoris de ${p.prenom}.`;
}
function jouerFavoris(p, depart = 0) {
  const l = favorisDe(p.id).map((f) => ({ id: f.video_id, titre: f.titre, chaine: f.chaine || '' }));
  if (!l.length) return `${p.prenom} n'a pas encore de musique préférée. Pendant une musique, dis : enregistre-la sous ${p.prenom}.`;
  jouerListe(l, zLecteur.querySelector('.video'), `Favoris de ${p.prenom}`, depart);
  return `Je mets la musique préférée de ${p.prenom}.`;
}
const personneParPrenom = (x) => personnes().find((p) => p.prenom === x) || null;
const IDEES_YT = ['Tubes des années 80', 'Tubes des années 90', 'Tubes des années 2000', 'Rap 90s', 'Dorothée', 'Claude François', 'Rock 80s', 'Disco', 'Funk', 'Variété française des années 80 à aujourd\'hui', 'Musique relaxante', 'Rock classique', 'Hits du moment'];
function pageMusique() {
  const e = etatMusique();
  return {
    titre: 'Musique <small>· radios en direct et YouTube</small>',
    outils: `${voixOk() ? `<button class="btn fort" data-a="parler">${i('micro', 18, 2)}Parler</button>` : ''}`,
    corps: `<div class="mu-grille">
      <section><h3 class="fr-titre">📻 Radios</h3><div class="mu-radios">${RADIOS.map((r) => `<button class="mu-radio ${e.mode === 'radio' && e.titre === r.nom ? 'on' : ''}" data-a="musRadio" data-v="${esc(r.nom)}"><i>${r.ic}</i><span>${esc(r.nom)}</span></button>`).join('')}</div></section>
      <section><h3 class="fr-titre">▶️ YouTube</h3>
        <div class="mu-onglets" role="tablist">${[['raccourcis', '⭐ Raccourcis', '']].concat(personnes().map((p) => [p.id, `♥ ${p.prenom}`, p.couleur])).map(([id, nom, coul]) => `<button role="tab" aria-selected="${(ui.muOnglet || 'raccourcis') === id}" class="${(ui.muOnglet || 'raccourcis') === id ? 'on' : ''}" data-a="muOnglet" data-v="${esc(id)}" ${coul ? `style="--c:${esc(coul)}"` : ''}>${esc(nom)}${id !== 'raccourcis' ? ` <small>${favorisDe(id).length}</small>` : ''}</button>`).join('')}</div>
        <form class="ajout-p" data-form="musique" autocomplete="off"><input name="q" maxlength="100" placeholder="Chanteur, groupe, chanson, année…" aria-label="Rechercher sur YouTube"><button class="gros-btn" aria-label="Chercher" style="font-size:22px">🔍</button></form>
        ${(ui.muOnglet || 'raccourcis') === 'raccourcis' ? `<div class="mu-idees">${IDEES_YT.map((x) => `<button class="puce" data-a="musYt" data-v="${esc(x)}">${esc(x)}</button>`).join('')}</div>` : (() => { const p = personnes().find((x) => x.id === ui.muOnglet); if (!p) return ''; const l = favorisDe(p.id); return l.length ? `<button class="gros-btn" data-a="musFavTout" data-v="${p.id}">▶ Tout écouter (${l.length})</button><div class="mu-favs">${l.map((f, k) => `<div class="mu-fav"><button class="tx" data-a="musFavJouer" data-v="${p.id}" data-k="${k}"><b>${esc(f.titre)}</b><small>${esc(f.chaine || '')}</small></button><button class="x" data-a="musFavSuppr" data-id="${f.id}" aria-label="Retirer ${esc(f.titre)}">✕</button></div>`).join('')}</div>` : `<p class="vide">Pas encore de musique préférée pour ${esc(p.prenom)}.<br>Pendant une musique YouTube, touche ♥ ou dis « Hé tablette, enregistre-la sous ${esc(p.prenom)} ».</p>`; })()}
        <p class="fr-aide">À la voix : « Hé tablette, mets NRJ », « joue Indochine », « mets les tubes des années 80 », puis « suivant », « pause », « plus fort », « stop la musique ».<br>Favoris : « enregistre-la sous Michael », « mets la musique de Lucas ».<br>YouTube peut afficher des publicités, et la vidéo doit rester visible (en grand ou dans le coin).</p>
      </section></div>`,
  };
}

// ---------------- Qu'est-ce que je peux faire ? ----------------
ui.frigo = lireChoix();
function pageFrigo() {
  const ch = ui.frigo; const res = queFaire(ch); const pris = new Set(ch.map(cleAliment));
  const cat = ui.frigoCat || 'courants'; const tuiles = tuilesAliments(cat);
  const carte = (x, groupe) => { const tot = x.avec.length + x.manque.length; return `<div class="fr-carte ${groupe}">
    <button class="fr-tete" data-a="rpVoir" data-id="${x.r.id}" data-retour="frigo"><span class="fr-ic">${esc(x.r.icone)}</span><span class="fr-nom"><b>${esc(x.r.nom)}</b><small>${x.r.duree ? esc(x.r.duree) + ' · ' : ''}${EMOJI[x.sucre.niveau] || ''} ${x.sucre.niveau === 'vert' ? 'peu sucré' : x.sucre.niveau === 'rouge' ? 'très sucré' : 'sucré'}</small></span><span class="fr-fl">›</span></button>
    <div class="fr-ings">${x.avec.map((n) => `<span class="ch ok">✓ ${esc(n.toLowerCase())}</span>`).join('')}${x.manque.map((m) => `<span class="ch ko">+ ${esc(m.nom.toLowerCase())}</span>`).join('')}</div>
    <div class="fr-barre" aria-label="${x.avec.length} sur ${tot} ingrédients"><i style="width:${Math.round(x.avec.length / tot * 100)}%"></i></div>
    ${x.manque.length && groupe !== 'plus' ? `<button class="btn fr-ajout" data-a="frigoManque" data-id="${x.r.id}">${i('ajouter', 18, 2.2)} Ajouter ${x.manque.length > 1 ? `les ${x.manque.length}` : 'le manquant'} aux courses</button>` : ''}</div>`; };
  const bloc = (titre, l, groupe, vide) => `<h3 class="fr-titre">${titre} <small>· ${l.length}</small></h3>${l.length ? `<div class="fr-cartes">${l.map((x) => carte(x, groupe)).join('')}</div>` : `<p class="vide">${vide}</p>`}`;
  const gauche = `<div class="rp-gauche fr-gauche">
    <div class="fr-cats">${categoriesTuiles().map((c) => `<button class="${c.id === cat ? 'on' : ''}" data-a="frigoCat" data-v="${esc(c.id)}">${c.icone} ${esc(c.nom)}</button>`).join('')}</div>
    <div class="fr-tuiles">${tuiles.map((t) => `<button class="fr-tuile ${pris.has(cleAliment(t.nom)) ? 'on' : ''}" data-a="frigoTuile" data-v="${esc(t.nom)}" aria-pressed="${pris.has(cleAliment(t.nom))}"><i>${t.icone}</i><span>${esc(t.nom)}</span></button>`).join('')}<button class="fr-tuile autre" data-a="frigoAutre"><i>✏️</i><span>Autre…</span></button></div>
    <form class="ajout-p fr-ecrire" data-form="frigo" autocomplete="off"><input name="t" maxlength="300" placeholder="Écrire : œufs, jambon…" aria-label="Écrire des aliments"><button class="gros-btn" aria-label="Ajouter">${i('ajouter', 20, 2.2)}</button></form>
    ${ch.length ? `<div class="fr-choix"><b>Dans le frigo :</b>${ch.map((n, k) => `<button class="puce" data-a="frigoRetirer" data-k="${k}" aria-label="Retirer ${esc(n)}">${esc(n)} ✕</button>`).join('')}<button class="puce fr-vider" data-a="frigoVider">Tout effacer</button></div>` : ''}</div>`;
  const droite = `<div class="rp-droite fr-droite">${!ch.length ? `<div class="fr-accueil"><span>🧊</span><b>Touche ce qu'il y a dans le frigo</b><p>Je te montre ce qu'on peut cuisiner, les recettes les moins sucrées d'abord.<br>Tu peux aussi dire : « qu'est-ce que je peux faire avec des œufs et du jambon ? »</p><small>${TEXTE_BASES}</small></div>` : `
    ${res.tout.length ? bloc('✅ Tout est là', res.tout, 'tout', '') : `<p class="vide" style="margin:0">${res.peu.length || res.plus.length ? 'Pas de recette complète : voici les plus proches.' : 'Aucune recette trouvée avec ça.'}</p>`}
    ${res.peu.length ? bloc('🟡 Il manque 1 ou 2 choses', res.peu, 'peu', '') : ''}
    ${res.plus.length ? bloc('🔸 Il manque plus', res.plus, 'plus', '') : ''}
    <small class="fr-aide">${TEXTE_BASES}</small>`}</div>`;
  return { titre: `Qu'est-ce que je peux faire ? <small>· avec ce qu’il reste à la maison</small>`, outils: `<button class="btn" data-a="ouvrirPage" data-v="repas">‹ Repas</button>${voixOk() ? `<button class="btn fort" data-a="parler">${i('micro', 18, 2)}Parler</button>` : ''}`, corps: `<div class="rp-grille fr-grille">${gauche}${droite}</div>` };
}
function pageRepas() {
  const f = ui.rp.filtre; let l = recettesTriees();
  if (f === 'mes') l = l.filter((r) => r.cree_par); else if (f !== 'tous') l = l.filter((r) => (r.tags || []).includes(f));
  const af = repasAFaire();
  const gauche = `<div class="rp-gauche"><input class="rp-cherche" data-rp-cherche placeholder="🔎 Écrire le nom d'une recette…" aria-label="Chercher une recette" autocomplete="off">
    <div class="sucre-legende" role="note"><b>Sucre par portion :</b><span>${pastilleSucre('vert')} peu sucré</span><span>${pastilleSucre('orange')} avec modération</span><span>${pastilleSucre('rouge')} à éviter</span></div>
    <div class="rp-filtres">${[['tous', 'Tous'], ['mes', '★ Mes recettes'], ...TAGS].map(([v, t]) => `<button class="${f === v ? 'on' : ''}" data-a="rpFiltre" data-v="${v}">${esc(t)}</button>`).join('')}</div>
    <div class="rp-liste">${l.map((r) => `<button class="rp-item ${ui.rp.id === r.id ? 'on' : ''}" data-a="rpVoir" data-id="${r.id}" data-nom="${esc(cleNom(r.nom))}"><span class="ic">${esc(r.icone)}</span><span class="tx"><b>${esc(r.nom)} ${pastilleSucre(sucreRecette(r).niveau)}</b><small>${(r.ingredients || []).length} ingrédients${r.duree ? ' · ' + esc(r.duree) : ''}</small></span></button>`).join('')}
      <p class="vide rp-aucun" hidden>Aucune recette : touche « + Nouvelle recette » pour la créer.</p></div>
    <button class="gros-btn second" data-a="rpNouvelle">${i('ajouter', 20, 2.2)} Nouvelle recette</button></div>`;
  let droite;
  const r = recette(ui.rp.id);
  if (r) {
    const pers = ui.rp.pers || r.personnes; const ing = ingredients(r, pers); const n = ing.filter((x) => !x.dans && ui.rp.coches.has(x.k)).length;
    droite = `<div class="rp-droite"><div class="rp-tete"><span class="grand">${esc(r.icone)}</span><div class="tx"><h2>${esc(r.nom)}</h2><small>${ing.length} ingrédients${r.duree ? ' · ' + esc(r.duree) : ''} · coche ce qu'il faut acheter</small></div>
      <div class="rp-pers"><button data-a="rpPers" data-v="-1" aria-label="Moins de personnes">−</button><b>${pers} personnes</b><button data-a="rpPers" data-v="1" aria-label="Plus de personnes">+</button></div></div>
      ${(() => { const s = sucreRecette(r); return `<button class="sucre-ligne ${s.niveau}" data-a="rpSucre" style="border:none;font:inherit;text-align:left">${EMOJI[s.niveau]} Sucre : environ ${s.total} g par portion${s.ajoute ? `, dont ${s.ajoute} g ajouté` : ', sans sucre ajouté'} <span style="margin-left:auto">›</span></button>`; })()}
      <div class="rp-ing">${ing.map((x) => `<label class="${x.dans ? 'dans' : ''}"><input type="checkbox" data-c="rpCoche" data-k="${x.k}" ${x.dans ? 'disabled' : ''} ${ui.rp.coches.has(x.k) && !x.dans ? 'checked' : ''}><span class="ic-article">${iconeArticle(x.nom)}</span><span class="nm">${esc(x.nom)}${(() => { const s = infoSucre(x.nom); return s && s.niveau !== 'vert' ? ' ' + pastilleSucre(s.niveau) : ''; })()}</span><small>${x.dans ? 'déjà dans la liste' : esc(x.q)}</small></label>`).join('') || '<p class="vide">Aucun ingrédient.</p>'}</div>
      <div class="rp-bas"><button class="gros-btn second" data-a="rpToutCocher">Tout cocher</button><button class="gros-btn second" data-a="rpPrevoir">${i('agenda', 20)} Prévoir</button><button class="gros-btn second" data-a="rpModifier">${i('modifier', 20)} Modifier</button><button class="gros-btn" data-a="rpAjouter" ${n ? '' : 'disabled'}>${n ? `Ajouter (${n}) aux courses` : 'Coche des articles'}</button></div></div>`;
  } else {
    const nb = ingredientsAFaire().length;
    droite = `<div class="rp-droite"><h2 style="margin:0;font-size:26px;font-weight:500">À cuisiner</h2>
      ${af.length ? `<div class="rp-afaire">${af.map((p) => { const rr = recette(p.recette_id); return `<div class="ligne-p"><button class="rp-item" data-a="rpVoir" data-id="${rr.id}" style="flex:1"><span class="ic">${esc(rr.icone)}</span><span class="tx"><b>${esc(rr.nom)}</b><small>${esc(libJourT(p.jour))} · ${p.personnes} pers.</small></span></button>
        <button class="btn rond" data-a="rpFait" data-id="${p.id}" aria-label="Repas fait">${i('coche', 20, 2.4)}</button><button class="btn rond rouge" data-a="rpRetirer" data-id="${p.id}" aria-label="Retirer">${i('fermer', 20)}</button></div>`; }).join('')}</div>
        ${nb ? `<button class="gros-btn" data-a="rpToutAjouter">Ajouter tous les ingrédients (${nb}) aux courses</button>` : '<p class="vide">Tous les ingrédients sont déjà dans la liste.</p>'}`
        : '<p class="vide" style="font-size:18px">Aucun repas prévu. Choisis une recette à gauche, puis « Prévoir » (avec ou sans jour).</p>'}</div>`;
  }
  return { titre: `Repas <small>· ${state.recettes.length} recette${state.recettes.length > 1 ? 's' : ''} · vers la liste de courses</small>`, outils: `${r && ui.rp.retour === 'frigo' ? '<button class="btn" data-a="ouvrirPage" data-v="frigo">‹ Avec ce que j’ai</button>' : ''}${r ? '<button class="btn" data-a="rpAccueil">À cuisiner</button>' : ''}<button class="btn frigo" data-a="ouvrirPage" data-v="frigo"><span>🧊</span>Qu'est-ce que je peux faire ?</button>${voixOk() ? `<button class="btn fort" data-a="parler">${i('micro', 18, 2)}Parler</button>` : ''}`, corps: `<div class="rp-grille">${gauche}${droite}</div>` };
}
function formRecetteT(r, nom = '') {
  const liste = r ? (r.ingredients || []) : [];
  fenetre(r ? `Modifier « ${r.nom} »` : 'Nouvelle recette', `<form data-form="recette" data-id="${r ? r.id : ''}" style="display:flex;flex-direction:column;gap:12px">
    <div class="rangee"><label class="champ">Nom du repas<input name="nom" required maxlength="80" value="${esc(r ? r.nom : nom)}"></label><label class="champ" style="max-width:140px">Personnes<input name="personnes" type="number" min="1" max="20" value="${r ? r.personnes : 4}"></label><label class="champ" style="max-width:140px">Durée<input name="duree" maxlength="30" value="${esc(r ? r.duree || '' : '')}"></label></div>
    <div class="champ">Icône<div class="rp-icones">${ICONES_RECETTE.map((c, k) => `<label><input type="radio" name="icone" value="${c}" class="sr" ${(r ? r.icone === c : k === ICONES_RECETTE.length - 1) ? 'checked' : ''}><span>${c}</span></label>`).join('')}</div></div>
    <div class="rp-tags">${TAGS.map(([v, t]) => `<label><input type="checkbox" name="tags" value="${v}" ${r && (r.tags || []).includes(v) ? 'checked' : ''}> ${esc(t)}</label>`).join('')}</div>
    <label class="champ">Ingrédients (un par ligne, « nom, quantité »)<textarea name="ingredients" rows="6" maxlength="4000">${esc(liste.map((x) => x.q ? `${x.nom}, ${x.q}` : x.nom).join('\n'))}</textarea></label>
    <div class="rangee"><button class="gros-btn">Enregistrer</button>${r ? `<button type="button" class="gros-btn danger" data-a="rpSupprimer">Supprimer</button>` : ''}<button type="button" class="gros-btn second" data-a="fermer">Annuler</button></div></form>`);
}
function ingredientsCochesT() { const r = recette(ui.rp.id); if (!r) return []; return ingredients(r, ui.rp.pers || r.personnes).filter((x) => !x.dans && ui.rp.coches.has(x.k)); }

function pageMeteo() {
  const m = ui.meteo; const vue = ui.meteoVue || '2j';
  const outils = `<div class="vues" role="tablist"><button role="tab" aria-selected="${vue === '2j'}" data-a="meteoVue" data-v="2j">Aujourd'hui et demain</button><button role="tab" aria-selected="${vue === 'sem'}" data-a="meteoVue" data-v="sem">Semaine</button></div>`;
  if (!m || !m.jours) return { titre: 'Météo', outils, corps: '<p class="vide" style="font-size:20px">Météo indisponible pour le moment (pas d\'Internet ?).</p>' };
  const titre = `Météo <small>· ${esc(m.ville || '')}</small>`;
  const ico = (c, t) => `<span style="color:${couleurMeteo(c)}">${i(iconeMeteo(c), t, 1.5)}</span>`;
  const nomJour = (iso, k) => { const d = new Date(iso + 'T12:00:00'); return k === 0 ? 'Aujourd\'hui' : k === 1 ? 'Demain' : `${majuscule(JOURS[jourIso(d) - 1])} ${d.getDate()}`; };
  const maj = `<p style="margin:0;color:var(--pale);font-size:14px">Mise à jour à ${hhmm(new Date(m.le))} · source Open-Meteo</p>`;
  if (vue === 'sem') {
    const corps = `<div class="meteo-sem">${m.jours.map((j, k) => `<div class="mj ${k === 0 ? 'auj' : ''}">
      <b>${nomJour(j.date, k)}</b>${ico(j.code, 56)}<span class="desc">${esc(CODES[j.code] || '')}</span>
      <span class="mm"><strong>${j.max}°</strong> <span>${j.min}°</span></span>
      <small>${i('goutte', 15)} ${j.pluie ?? '–'} %</small><small>${i('vent', 15)} ${j.vent ?? '–'} km/h</small></div>`).join('')}</div>${maj}`;
    return { titre, outils, corps };
  }
  const maintenant = Date.now();
  const bloc = (k) => {
    const j = m.jours[k]; if (!j) return '';
    const debut = new Date(j.date + 'T00:00:00').getTime(); const fin = debut + 86400000;
    const hs = (m.heures || []).filter((x) => { const t = new Date(x.t).getTime(); return t >= debut && t < fin && t >= maintenant - 3600000 && new Date(x.t).getHours() >= 6 && new Date(x.t).getHours() % 2 === 0; }).slice(0, 9);
    const lever = j.lever ? hhmm(new Date(j.lever)) : '–'; const coucher = j.coucher ? hhmm(new Date(j.coucher)) : '–';
    const actuel = k === 0 && m.temp != null;
    return `<div class="mcarte">
      <div class="mhaut">${ico(actuel ? m.code : j.code, 92)}<div class="col"><h2>${nomJour(j.date, k)}</h2>
        <span class="grand">${actuel ? m.temp + '°' : j.max + '°'}</span><span class="desc">${esc(CODES[actuel ? m.code : j.code] || '')}</span></div>
        <div class="infos">
          <span>${i('thermo', 20)} Max <b>${j.max}°</b> · Min <b>${j.min}°</b></span>
          ${actuel && m.ressenti != null ? `<span>${i('thermo', 20)} Ressenti <b>${m.ressenti}°</b></span>` : ''}
          <span>${i('goutte', 20)} Pluie <b>${j.pluie ?? '–'} %</b>${j.mm ? ` · ${String(Math.round(j.mm * 10) / 10).replace('.', ',')} mm` : ''}</span>
          <span>${i('vent', 20)} Vent <b>${actuel && m.vent != null ? m.vent : j.vent ?? '–'} km/h</b></span>
          ${actuel && m.humidite != null ? `<span>${i('goutte', 20)} Humidité <b>${m.humidite} %</b></span>` : ''}
          <span>${i('lever', 20)} ${lever} · ${i('coucher', 20)} ${coucher}</span>
        </div></div>
      ${hs.length ? `<div class="mheures">${hs.map((x) => `<div><small>${new Date(x.t).getHours()} h</small>${ico(x.code, 30)}<b>${x.temp}°</b><small>${x.pluie ?? 0} %</small></div>`).join('')}</div>` : ''}
    </div>`;
  };
  return { titre, outils, corps: `<div class="meteo-2j">${bloc(0)}${bloc(1)}</div>${maj}` };
}

// ---------- Astuces maison ----------
function ficheAstuceT(a) {
  const av = resumeAvis(state.avis, a.id);
  const mien = (state.avis || []).find((x) => x.astuce === a.id && x.membre === state.moi.id);
  const noms = (l) => l.map((x) => membre(x.membre)).filter(Boolean).map((m) => m.prenom).join(', ');
  const so = sourceDe(a); const sur = /^tache-/.test(a.id);
  return `<div class="ast-fiche"><h2>${esc(a.titre)}</h2>
    <p class="ast-source ${verifiee(a) ? 'ok' : ''}">${verifiee(a) ? '✓ Vérifiée · ' : ''}${esc(so.nom)}${so.detail ? ` <small>(${esc(so.detail)})</small>` : ''}${a.modifiee ? ' · <b>modifiée par la famille</b>' : ''}</p>
    <p class="ast-besoin">Il vous faut : <b>${esc(a.besoin)}</b>${produitsDe(a).length ? ` <button class="btn" data-a="astCourses" data-id="${esc(a.id)}">${i('ajouter', 18, 2.2)}Aux courses</button>` : ''}</p>
    <ol class="ast-etapes">${a.etapes.map((e) => `<li>${esc(e)}</li>`).join('')}</ol>
    <div class="ast-attention"><b>Attention :</b> ${esc(a.attention)}</div>
    <div class="ast-avis"><b>Ça a marché ?</b>
      <button class="btn ${mien && mien.avis === 'ok' ? 'fort' : ''}" data-a="astAvis" data-id="${esc(a.id)}" data-v="ok" aria-pressed="${!!(mien && mien.avis === 'ok')}">Oui, nickel</button>
      <button class="btn ${mien && mien.avis === 'ko' ? 'fort' : ''}" data-a="astAvis" data-id="${esc(a.id)}" data-v="ko" aria-pressed="${!!(mien && mien.avis === 'ko')}">Pas vraiment</button>
      <small>${av.ok.length ? `Ça a marché pour ${esc(noms(av.ok))}.` : 'Pas encore testée par la famille.'}</small></div>
    ${sur ? '' : `<div class="ast-gestion"><button class="btn" data-a="astModifier" data-id="${esc(a.id)}">${i('modifier', 18)}Modifier</button>${a.modifiee ? `<button class="btn" data-a="astOriginal" data-id="${esc(a.id)}">Remettre l’original</button>` : ''}<button class="btn" style="color:#B3261E" data-a="astSupprimer" data-id="${esc(a.id)}">Supprimer</button></div>`}</div>`;
}
function formAstuceT(a) {
  fenetre(a ? 'Modifier l’astuce' : 'Nouvelle astuce', `<form data-form="astuce" data-id="${a ? esc(a.id) : ''}" style="display:flex;flex-direction:column;gap:14px">
    <label class="champ">Titre<input name="titre" required maxlength="120" value="${esc(a ? a.titre : '')}"></label>
    <div class="rangee"><label class="champ">Pièce<select name="cat">${PIECES.map(([v, l, ic]) => `<option value="${v}" ${(a ? a.cat : 'divers') === v ? 'selected' : ''}>${ic} ${esc(l)}</option>`).join('')}</select></label>
      <label class="champ">Il vous faut<input name="besoin" maxlength="200" value="${esc(a && a.besoin !== '—' ? a.besoin : '')}"></label></div>
    <label class="champ">Étapes (une par ligne)<textarea name="etapes" rows="5" maxlength="3600" required style="padding:12px 16px;border-radius:14px;border:1px solid #DCD2C3;font-size:18px">${esc(a ? a.etapes.join('\n') : '')}</textarea></label>
    <label class="champ">Attention (facultatif)<input name="attention" maxlength="300" value="${esc(a ? a.attention : '')}"></label>
    <div class="rangee"><button class="gros-btn">Enregistrer</button><button type="button" class="gros-btn second" data-a="fermer">Annuler</button></div></form>`);
}
function pageAstuces() {
  const st = ui.ast; const rep = st.rep; const e = etape(rep);
  let gauche;
  if (st.id) {
    const a = ficheParId(st.id);
    gauche = `<button class="btn" data-a="astNouveau">${i('gauche', 18, 2)}J'ai un problème</button>${a ? ficheAstuceT(a) : '<p class="vide">Astuce introuvable.</p>'}`;
  } else if (e.fini) {
    const a = solution(rep);
    gauche = `<div class="ast-haut"><button class="btn" data-a="astRetour">${i('gauche', 18, 2)}Retour</button><span class="ast-puces">${libelles(rep).map((x) => `<span>${esc(x)}</span>`).join('')}</span></div>
      ${a ? ficheAstuceT(a) : '<p class="vide">Pas d’astuce pour ce cas.</p>'}<button class="gros-btn second" data-a="astNouveau">Autre problème</button>`;
  } else {
    gauche = `<div class="ast-haut">${rep.length ? `<button class="btn" data-a="astRetour">${i('gauche', 18, 2)}Retour</button>` : ''}<small>Question ${e.n}${e.total ? ` sur ${e.total}` : ''}</small></div>
      <h2 class="ast-question">${esc(e.question)}</h2>
      <div class="ast-choix">${e.choix.map(([v, l]) => `<button data-a="astRep" data-v="${v}">${esc(l)}</button>`).join('')}</div>
      ${!rep.length ? `<p class="ast-dire">${voixOk() ? 'Ou appuyez sur <b>Parler</b> et dites : « j’ai une tache de vin sur le canapé ».' : ''}</p>` : ''}`;
  }
  const l = chercherAstuces('', st.piece, st.prod); const fav = favorites(state.avis); const adj = astuceDuJour();
  const ligne = (a) => `<button class="ast-ligne ${st.id === a.id ? 'on' : ''}" data-a="astOuvrir" data-id="${esc(a.id)}"><span>${(PIECES.find((p) => p[0] === a.cat) || ['', '', '💡'])[2]}</span><b>${esc(a.titre)}</b>${verifiee(a) ? '<em class="ast-ok">✓</em>' : a.src === 'famille' ? '<em class="ast-fam">Famille</em>' : ''}</button>`;
  const droite = `<button class="ast-jour grand" data-a="astOuvrir" data-id="${adj.id}"><small>Astuce du jour</small><span>${esc(adj.titre)}</span></button>
    ${fav.length ? `<h3>Les favorites de la famille</h3>${fav.map(ligne).join('')}` : ''}
    <div class="ast-filtres">${PIECES.map(([v, n, ic]) => `<button class="${st.piece === v ? 'on' : ''}" data-a="astPiece" data-v="${v}" aria-pressed="${st.piece === v}">${ic} ${esc(n)}</button>`).join('')}</div>
    <div class="ast-filtres">${PRODUITS.map((v) => `<button class="${st.prod === v ? 'on' : ''}" data-a="astProd" data-v="${esc(v)}" aria-pressed="${st.prod === v}">${esc(v)}</button>`).join('')}</div>
    <h3>${st.piece || st.prod ? 'Résultats' : 'Toutes les astuces'} · ${l.length}</h3>${l.map(ligne).join('') || '<p class="vide">Aucune astuce.</p>'}
    ${masquees().length ? `<h3>Astuces supprimées · ${masquees().length}</h3>${masquees().map((m) => `<div class="ast-ligne"><b>${esc(m.a.titre)}</b><button class="btn" style="margin-left:auto" data-a="astRemettre" data-v="${m.ligne}">Remettre</button></div>`).join('')}` : ''}
    <p class="ast-rappel">✓ = vérifiée par un organisme officiel (ADEME, Anses, Santé.fr) ou un test Que Choisir.</p>`;
  return { titre: 'Astuces maison <small>· nettoyage et grand-mère</small>', outils: `<button class="btn" data-a="astAjouter">${i('ajouter', 18, 2.2)}Ajouter une astuce</button>`,
    corps: `<div class="ast-page"><div class="ast-gauche">${gauche}</div><div class="ast-droite">${droite}</div></div>
      <p class="ast-rappel">Ne jamais mélanger javel et vinaigre (ou un autre acide) : ça dégage un gaz toxique.</p>` };
}

function rendrePage() {
  if (!ui.page) { zPage.innerHTML = ''; return; }
  const act = document.activeElement;
  if (act && zPage.contains(act) && act.tagName === 'INPUT' && act.type === 'text' && act.value) return; // on ne coupe pas une saisie
  const p = ui.page === 'courses' ? pageCourses() : ui.page === 'notes' ? pageNotes() : ui.page === 'meteo' ? pageMeteo() : ui.page === 'aide' ? pageAide() : ui.page === 'messages' ? pageMessages() : ui.page === 'repas' ? pageRepas() : ui.page === 'frigo' ? pageFrigo() : ui.page === 'musique' ? pageMusique() : ui.page === 'astuces' ? pageAstuces() : pageRappels();
  const garder = zPage.querySelector('.page-corps'); const defil = garder ? garder.scrollTop : 0;
  zPage.innerHTML = `<div class="page" role="dialog" aria-modal="true" aria-label="${ui.page}"><header><h1>${p.titre}</h1><div class="outils">${p.outils}<button class="btn rond grand" data-a="fermerPage" aria-label="Fermer et revenir à l'accueil">${i('fermer', 26, 2.2)}</button></div></header><div class="page-corps">${p.corps}</div></div>`;
  const c = zPage.querySelector('.page-corps'); if (c) c.scrollTop = defil;
}

function formCourse(c) {
  fenetre('Modifier l\'article', `<form data-form="course" data-id="${c.id}" style="display:flex;flex-direction:column;gap:14px">
    <label class="champ">Article<input name="nom" required maxlength="120" value="${esc(c.nom)}"></label>
    <label class="champ">Quantité ou précision<input name="quantite" maxlength="60" value="${esc(c.quantite || '')}" placeholder="Facultatif"></label>
    <div class="rangee"><button class="gros-btn">Enregistrer</button><button type="button" class="gros-btn second" data-a="fermer">Annuler</button></div></form>`);
}
function formNote(n) {
  fenetre(n ? 'Modifier la note' : 'Nouvelle note', `<form data-form="note" data-id="${n ? n.id : ''}" style="display:flex;flex-direction:column;gap:14px">
    <label class="champ">Note<textarea name="texte" required maxlength="2000" rows="4" style="padding:12px 16px;border-radius:14px;border:1px solid #DCD2C3;font-size:18px">${esc(n ? n.texte : '')}</textarea></label>${voixOk() ? `<button type="button" class="gros-btn second" data-a="parler" data-v="champNote" style="align-self:flex-start;display:inline-flex;align-items:center;gap:8px">${i('micro', 20, 2)} Dicter le texte</button>` : ''}
    <div class="rangee"><label class="champ">Pour<select name="pour"><option value="">Tous</option>${personnes().map((p) => `<option value="${p.id}" ${n && n.pour === p.id ? 'selected' : ''}>${esc(p.prenom)}</option>`).join('')}</select></label>
      <div class="champ">&nbsp;<div class="choix"><label><input type="checkbox" name="epingle" ${n && n.epingle ? 'checked' : ''}>Épingler</label></div></div></div>
    <div class="rangee"><button class="gros-btn">Enregistrer</button><button type="button" class="gros-btn second" data-a="fermer">Annuler</button></div></form>`);
}
function formRappel(r, type) {
  type = r ? r.type : type; const tache = type === 'tache';
  if (type === 'corvee') {
    return fenetre(r ? 'Modifier la tâche' : 'Nouvelle tâche pour quelqu\'un', `<form data-form="rappel" data-id="${r ? r.id : ''}" data-type="corvee" style="display:flex;flex-direction:column;gap:14px">
    <label class="champ">Tâche<input name="titre" required maxlength="200" value="${esc(r ? r.titre : '')}" placeholder="Vaisselle, aspirateur, ranger sa chambre…"></label>
    <div class="rangee"><label class="champ">Pour<select name="pour"><option value="">Tout le monde</option>${personnes().map((p) => `<option value="${p.id}" ${r && r.pour === p.id ? 'selected' : ''}>${esc(p.prenom)}</option>`).join('')}</select></label>
      <label class="champ">Quand<select name="jour"><option value="0" ${r && !r.jour_semaine ? 'selected' : ''}>Tous les jours</option>${JOURS.map((j, k) => `<option value="${k + 1}" ${r && r.jour_semaine === k + 1 ? 'selected' : ''}>Chaque ${j}</option>`).join('')}</select></label></div>
    <div class="rangee"><button class="gros-btn">Enregistrer</button><button type="button" class="gros-btn second" data-a="fermer">Annuler</button></div></form>`);
  }
  fenetre(r ? (tache ? 'Modifier la tâche' : 'Modifier le rappel') : (tache ? 'Nouvelle tâche' : 'Nouveau rappel'), `<form data-form="rappel" data-id="${r ? r.id : ''}" data-type="${type}" style="display:flex;flex-direction:column;gap:14px">
    <label class="champ">${tache ? 'Tâche' : 'Rappel'}<input name="titre" required maxlength="200" value="${esc(r ? r.titre : '')}" placeholder="${tache ? 'Poubelle jaune, arroser…' : 'Contrôle technique, facture…'}"></label>
    ${tache ? `<div class="rangee"><label class="champ">Jour<select name="jour">${JOURS.map((j, k) => `<option value="${k + 1}" ${r && r.jour_semaine === k + 1 ? 'selected' : ''}>${majuscule(j)}</option>`).join('')}</select></label>
      <label class="champ">Moment<select name="moment">${['soir', 'matin', 'midi', ''].map((v) => `<option value="${v}" ${r && (r.moment || '') === v ? 'selected' : ''}>${v ? majuscule(v) : '—'}</option>`).join('')}</select></label></div>
      <div class="champ">Couleur<div class="choix">${[['#D8B84A', 'Jaune'], ['#3B6FD8', 'Bleu'], ['#1F8A4C', 'Vert'], ['#8A8A8A', 'Gris'], ['#C8446F', 'Rose'], ['#D9774A', 'Orange']].map(([c, l], k) => `<label><input type="radio" name="couleur" value="${c}" ${(r ? r.couleur === c : k === 0) ? 'checked' : ''}><span style="width:16px;height:16px;border-radius:50%;background:${c}"></span>${l}</label>`).join('')}</div></div>`
    : `<div class="rangee"><label class="champ">Avant le<input type="date" name="echeance" value="${esc(r && r.echeance || '')}"></label>
      <label class="champ">Pour<select name="pour"><option value="">Tous</option>${personnes().map((p) => `<option value="${p.id}" ${r && r.pour === p.id ? 'selected' : ''}>${esc(p.prenom)}</option>`).join('')}</select></label></div>`}
    <div class="rangee"><button class="gros-btn">Enregistrer</button><button type="button" class="gros-btn second" data-a="fermer">Annuler</button></div></form>`);
}

// ---------- Tâches de chacun (type « corvee ») ----------
function corvees() {
  const auj = debutJour(new Date()); const ji = jourIso(auj); const lundi = debutSemaine(auj);
  return state.rappels.filter((r) => r.type === 'corvee').map((r) => {
    const jour = r.jour_semaine ? ajouterJours(lundi, r.jour_semaine - 1) : auj;
    const cle = isoDate(jour);
    const aujourdhui = !r.jour_semaine || r.jour_semaine === ji;
    const quand = !r.jour_semaine ? 'tous les jours' : aujourdhui ? 'aujourd\'hui' : `chaque ${JOURS[r.jour_semaine - 1]}`;
    return { ...r, cle, fait: r.fait_le === cle, aujourdhui, quand };
  }).sort((a, b) => (b.aujourdhui - a.aujourdhui) || (a.fait - b.fait) || ((membre(a.pour) || {}).prenom || '~').localeCompare((membre(b.pour) || {}).prenom || '~'));
}

// ---------- Articles habituels ----------
function blocHabituels(aPrendre) {
  const dans = new Set(aPrendre.map((c) => (c.nom || '').trim().toLowerCase()));
  const l = state.habituels.filter((h) => !h.masque && h.nb >= 2 && !dans.has(h.cle)).sort((a, b) => b.nb - a.nb || (a.dernier < b.dernier ? 1 : -1)).slice(0, 18);
  if (!l.length && !ui.gererHab) return '';
  return `<div class="habituels"><div class="hab-tete"><h3>Souvent achetés <small>· un appui pour ajouter</small></h3><button class="btn" data-a="gererHabituels">${ui.gererHab ? 'Terminé' : 'Gérer'}</button></div>
    <div class="hab-liste">${l.map((h) => ui.gererHab ? `<span class="hab gere">${esc(h.nom)}<button data-a="masquerHabituel" data-id="${h.id}" aria-label="Ne plus proposer ${esc(h.nom)}">${i('fermer', 16, 2.2)}</button></span>` : `<button class="hab" data-a="ajoutHabituel" data-id="${h.id}">${iconeArticle(h.nom)} ${esc(h.nom)}</button>`).join('') || '<span class="vide">Rien à proposer.</span>'}</div></div>`;
}

// ---------- Messages pour la famille ----------
function pastillesPlus() {
  const nl = state.messages.filter((m) => !m.lu_le).length;
  const al = new Date().getHours() >= 16 ? alerteDemain() : null;
  const ch = changementHeure();
  const heure = ch ? `<span class="pp heure-ch" title="Changement d'heure">⏰ ${ch.demain ? 'Cette nuit' : 'Aujourd\'hui'} : heure d'${ch.sens < 0 ? 'hiver' : 'été'}, ${ch.sens < 0 ? '−1 h' : '+1 h'} (${ch.avant} → ${ch.apres})</span>` : '';
  const soir = repasDuJour(isoJour(new Date()))[0]; const rs = soir && recette(soir.recette_id);
  const pSoir = rs ? `<span class="pp soir" data-a="rpVoir" data-id="${rs.id}" role="button">${esc(rs.icone)} Ce soir : ${esc(rs.nom)}</span>` : '';
  const pRes = !state.enLigne ? '<span class="pp hl" role="status">📶 Hors connexion</span>' : state.enAttente ? `<span class="pp hl" role="status">⏳ Envoi en attente (${state.enAttente})</span>` : '';
  return `${pRes}${heure}${pSoir}${nl ? `<span class="pp msg" data-a="ouvrirPage" data-v="messages" role="button">${i('notes', 14, 2)}${nl} message${nl > 1 ? 's' : ''}</span>` : ''}${al ? `<span class="pp alerte" data-a="ouvrirPage" data-v="meteo" role="button">⚠ ${esc(al.court)}</span>` : ''}`;
}
function pageMessages() {
  const l = state.messages.slice().sort((a, b) => (!!a.lu_le - !!b.lu_le) || (a.created_at < b.created_at ? 1 : -1));
  const carte = (m) => { const p = m.pour ? membre(m.pour) : null; const d = m.de ? membre(m.de) : null;
    return `<article class="msg-p ${m.lu_le ? 'lu' : ''}" style="border-left-color:${p ? p.couleur : 'var(--accent)'}"><div class="msg-haut"><b>Pour ${esc(p ? p.prenom : 'tout le monde')}</b><small>${esc([d ? (d.type === 'appareil' ? 'depuis la tablette' : 'de ' + d.prenom) : '', depuis(m.created_at)].filter(Boolean).join(' · '))}</small></div>
      <p>${esc(m.texte)}</p><div class="msg-bas"><button class="btn ${m.lu_le ? '' : 'fort'}" data-a="msgLu" data-id="${m.id}">${i('coche', 18, 2.4)}${m.lu_le ? 'Lu' : 'Marquer comme lu'}</button><button class="btn rond rouge" data-a="supprMessage" data-id="${m.id}" aria-label="Supprimer">${i('poubelle', 20)}</button></div></article>`; };
  return { titre: `Messages <small>· ${l.filter((m) => !m.lu_le).length} non lu${l.filter((m) => !m.lu_le).length > 1 ? 's' : ''}</small>`,
    outils: `${l.some((m) => m.lu_le) ? '<button class="btn" data-a="viderLus">Effacer les lus</button>' : ''}<button class="btn fort" data-a="nouveauMessage">${i('ajouter', 18, 2.2)}Nouveau message</button>`,
    corps: l.length ? `<div class="grille-msg">${l.map(carte).join('')}</div>` : '<p class="vide" style="font-size:20px">Aucun message. Dis par exemple « dis à Lucas de sortir le chien ».</p>' };
}
function formMessage() {
  fenetre('Nouveau message', `<form data-form="message" style="display:flex;flex-direction:column;gap:14px">
    <label class="champ">Pour<select name="pour"><option value="">Tout le monde</option>${personnes().map((p) => `<option value="${p.id}">${esc(p.prenom)}</option>`).join('')}</select></label>
    <label class="champ">Message<textarea name="texte" required maxlength="500" rows="3" placeholder="Sortir le chien, le repas est prêt…"></textarea></label>
    <div class="rangee"><button class="gros-btn">Envoyer</button><button type="button" class="gros-btn second" data-a="fermer">Annuler</button></div></form>`);
}
// Annonce des nouveaux messages arrivés des téléphones
function verifierMessages() {
  if (!ui.msgVus) return;
  const neufs = state.messages.filter((m) => !ui.msgVus.has(m.id));
  neufs.forEach((m) => ui.msgVus.add(m.id));
  const recents = neufs.filter((m) => !m.lu_le && Date.now() - new Date(m.created_at).getTime() < 15 * 60000);
  if (!recents.length) return;
  const m = recents[recents.length - 1]; const p = m.pour ? membre(m.pour) : null; const d = m.de ? membre(m.de) : null;
  const t = `Nouveau message pour ${p ? p.prenom : 'tout le monde'}${d && d.type === 'personne' ? ', de ' + d.prenom : ''} : ${m.texte}`;
  toast(t);
  if (reglages.annonces && !veilleOuMuet()) dire(t);
}

// ---------- Alerte météo pour demain ----------
function alerteDemain() {
  const j = ui.meteo && ui.meteo.jours && ui.meteo.jours[1]; if (!j) return null;
  const c = j.code; const parts = []; const courts = [];
  if (c >= 95) { parts.push('risque d\'orage'); courts.push('orage'); }
  if ((c >= 71 && c <= 77) || c === 85 || c === 86) { parts.push('de la neige est prévue'); courts.push('neige'); }
  else if (j.pluie != null && j.pluie >= 60) { parts.push(`risque de pluie à ${j.pluie} %, pensez au parapluie`); courts.push(`pluie ${j.pluie} %`); }
  if (j.min != null && j.min <= 1) { parts.push(`risque de gel, ${j.min} degré${Math.abs(j.min) > 1 ? 's' : ''} au plus bas, pensez à la voiture`); courts.push(`gel ${j.min}°`); }
  if (j.vent != null && j.vent >= 60) { parts.push(`vent fort jusqu'à ${j.vent} kilomètres heure`); courts.push(`vent ${j.vent} km/h`); }
  if (!parts.length) return null;
  return { court: 'Demain : ' + courts.join(', '), long: 'Alerte météo pour demain : ' + parts.join(', ') + '.' };
}

// ---------- Minuteurs (sur la tablette) ----------
const MIN_CLE = 'famille-minuteurs';
ui.minuteurs = (() => { try { return JSON.parse(localStorage.getItem(MIN_CLE) || '[]').filter((m) => m.fin > Date.now() - 3 * 60000); } catch (e) { return []; } })();
const sauverMin = () => { try { localStorage.setItem(MIN_CLE, JSON.stringify(ui.minuteurs)); } catch (e) { /* ignore */ } };
const fmtMin = (s) => { const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60); const x = s % 60; return h ? `${h}:${deux(m)}:${deux(x)}` : `${m}:${deux(x)}`; };
function dureeParlee(s) {
  const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60); const x = s % 60; const p = [];
  if (h) p.push(`${h} heure${h > 1 ? 's' : ''}`); if (m) p.push(`${m} minute${m > 1 ? 's' : ''}`); if (x && !h) p.push(`${x} seconde${x > 1 ? 's' : ''}`);
  return p.join(' ') || '0 seconde';
}
function commandeMinuteur(c) {
  const actifs = ui.minuteurs.filter((m) => !m.sonne);
  if (c.action === 'lancer') {
    ui.minuteurs.push({ id: nouvelId(), nom: c.nom || '', fin: Date.now() + c.secondes * 1000, total: c.secondes, sonne: false });
    sauverMin(); rendreMin();
    return `Minuteur${c.nom ? ' ' + c.nom.toLowerCase() : ''} de ${dureeParlee(c.secondes)} lancé.`;
  }
  if (c.action === 'stop') {
    if (!ui.minuteurs.length) return 'Aucun minuteur en cours.';
    const sonnent = ui.minuteurs.filter((m) => m.sonne);
    ui.minuteurs = sonnent.length ? ui.minuteurs.filter((m) => !m.sonne) : []; sauverMin(); rendreMin();
    return sonnent.length ? 'Minuteur arrêté.' : (actifs.length > 1 ? 'Tous les minuteurs sont arrêtés.' : 'Minuteur arrêté.');
  }
  if (c.action === 'reste') {
    if (!actifs.length) return 'Aucun minuteur en cours.';
    return actifs.map((m) => `Il reste ${dureeParlee(Math.max(1, Math.round((m.fin - Date.now()) / 1000)))}${m.nom ? ' pour ' + m.nom.toLowerCase() : ''}`).join('. ') + '.';
  }
  return 'Combien de temps ? Dis par exemple : minuteur 10 minutes.';
}
function rendreMin() {
  if (!ui.minuteurs.length) { if (zMin.innerHTML) zMin.innerHTML = ''; return; }
  zMin.innerHTML = ui.minuteurs.map((m) => {
    const r = Math.max(0, Math.ceil((m.fin - Date.now()) / 1000)); const pc = m.sonne ? 100 : Math.round((1 - r / m.total) * 100);
    return `<div class="minut ${m.sonne ? 'sonne' : ''}" style="--pc:${pc}%"><span class="ic">${i('cloche', 22, 2)}</span><span class="mn">${esc(m.nom || 'Minuteur')}</span><b>${m.sonne ? 'Terminé !' : fmtMin(r)}</b>
      ${m.sonne ? `<button class="btn fort" data-a="minStop" data-id="${m.id}">Arrêter</button>` : `<button class="btn rond" data-a="minPlus" data-id="${m.id}" aria-label="Une minute de plus">+1</button><button class="btn rond" data-a="minStop" data-id="${m.id}" aria-label="Arrêter le minuteur">${i('fermer', 18, 2.2)}</button>`}</div>`;
  }).join('');
}
let audioCtx = null;
document.addEventListener('pointerdown', () => { try { if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)(); if (audioCtx.state === 'suspended') audioCtx.resume(); } catch (e) { /* ignore */ } }, { capture: true });
function bip() {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const t0 = audioCtx.currentTime;
    [0, 0.25, 0.5].forEach((dt) => { const o = audioCtx.createOscillator(); const g = audioCtx.createGain(); o.type = 'sine'; o.frequency.value = 880; g.gain.setValueAtTime(0.0001, t0 + dt); g.gain.exponentialRampToValueAtTime(0.6, t0 + dt + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + 0.18); o.connect(g); g.connect(audioCtx.destination); o.start(t0 + dt); o.stop(t0 + dt + 0.2); });
  } catch (e) { /* ignore */ }
}
let dernierBip = 0;
function tickMinuteurs() {
  if (!ui.minuteurs.length) return;
  const now = Date.now(); let change = false;
  for (const m of ui.minuteurs) {
    if (!m.sonne && m.fin <= now) { m.sonne = true; change = true; if (reglages.parole) setTimeout(() => dire(`Le minuteur${m.nom ? ' ' + m.nom.toLowerCase() : ''} de ${dureeParlee(m.total)} est terminé !`), 1200); }
  }
  const avant = ui.minuteurs.length;
  ui.minuteurs = ui.minuteurs.filter((m) => !(m.sonne && now - m.fin > 3 * 60000)); // la sonnerie s'arrête seule après 3 minutes
  if (change || avant !== ui.minuteurs.length) sauverMin();
  if (ui.minuteurs.some((m) => m.sonne) && now - dernierBip > 1500) { dernierBip = now; bip(); }
  rendreMin();
}

// ---------- Retour automatique à l'accueil ----------
const horsAccueil = () => !!ui.page || !!zFen.innerHTML; // Aujourd'hui, Demain, Semaine et Mois comptent comme l'accueil
function retourAccueil() {
  ui.page = null; ui.vue = 'jour'; ui.ref = debutJour(new Date()); ui.alerte = null;
  zFen.innerHTML = ''; zAlerte.innerHTML = ''; rendre();
}
// Écran de repos : effet du jour après 10 min sans toucher l'écran (sur l'accueil)
function infosHud() {
  const n = new Date(); const prochain = occsJour(debutJour(n)).filter((o) => !o.ev.journee_entiere && o.debut > n).sort((a, b) => a.debut - b.debut)[0];
  const m = ui.meteo; const nonLus = state.messages.filter((x) => !x.lu_le).length; const nc = state.courses.filter((x) => !x.pris).length;
  return { heure: `${deux(n.getHours())}:${deux(n.getMinutes())}`, date: `${JOURS[jourIso(n) - 1]} ${n.getDate()} ${MOIS[n.getMonth()]}`, temp: m && m.temp != null ? `${m.temp}° ${(CODES[m.code] || '').toLowerCase()}` : '',
    ligne: [m && m.temp != null ? `${m.temp}°` : '', prochain ? `Prochain : ${hhmm(prochain.debut)} ${prochain.ev.titre}` : 'Plus rien aujourd\'hui'].filter(Boolean).join(' · '),
    gauche: [`SYS ▸ FAMILLE OK`, m ? `MÉTÉO ▸ ${m.temp}°C ${(CODES[m.code] || '').toUpperCase()}` : 'MÉTÉO ▸ —'], droite: [`COURSES ▸ ${nc} ARTICLE${nc > 1 ? 'S' : ''}`, `MESSAGES ▸ ${nonLus} NON LU${nonLus > 1 ? 'S' : ''}`] };
}
function fetesDuJour() { return (state.anniv || []).filter((a) => { const p = prochainAnniv(a.mois_jour, a.annee); return p && p.dans === 0; }).map((a) => a.nom); }
function lancerEffet(n) {
  const noms = fetesDuJour();
  const choix = n || (noms.length ? 'confettis' : reglages.effet === 'auto' || !reglages.effet ? effetDuJour() : Number(reglages.effet));
  zFen.innerHTML = ''; if (etatMusique().mode === 'yt') tailleVideo('petit'); demarrerEffet(zEffet, choix, { infos: infosHud, noms, page: vue });
}
// Un toucher arrête l'effet sans déclencher le bouton qui est dessous
let avalerClic = false;
document.addEventListener('pointerdown', (e) => { if (effetActif()) { e.preventDefault(); e.stopPropagation(); avalerClic = true; setTimeout(() => { avalerClic = false; }, 600); arreterEffet(); ui.derniere = Date.now(); } }, { capture: true });
document.addEventListener('pointerup', () => { if (avalerClic) setTimeout(() => { avalerClic = false; }, 60); }, { capture: true });
document.addEventListener('click', (e) => { if (avalerClic) { e.preventDefault(); e.stopPropagation(); avalerClic = false; } }, { capture: true });
function verifierInactivite() {
  if (!state.moi || enVeille()) return;
  if (musiqueActive()) { ui.derniere = Date.now(); return; }
  // Réveil silencieux au début de chaque heure, de 7 h à 21 h : retour à l'accueil normal
  const maint = new Date(); const cle = `${isoDate(maint)}-${maint.getHours()}`;
  if (effetActif() && maint.getMinutes() === 0 && maint.getHours() >= 7 && maint.getHours() <= 21 && ui.reveilHeure !== cle) {
    ui.reveilHeure = cle; arreterEffet(); ui.derniere = Date.now(); return;
  }
  const calme = Date.now() - ui.derniere;
  if (!effetActif() && !ui.alerte && !horsAccueil() && reglages.effet !== 'aucun' && calme > 10 * 60000) { lancerEffet(); return; }
  if (ui.alerte) { if (Date.now() - ui.alerte > 60000) retourAccueil(); return; }
  if (horsAccueil() && calme > 4 * 60000) {
    ui.alerte = Date.now();
    zAlerte.innerHTML = `<div class="voile" style="z-index:50"><div class="fen" role="alertdialog" aria-modal="true" style="width:520px;align-items:center;text-align:center">
      <h2 style="justify-content:center">Toujours là ?</h2><p style="margin:0;font-size:18px;color:var(--doux)">Sans réponse, l'écran revient à l'accueil dans une minute.</p>
      <div class="rangee" style="width:100%"><button class="gros-btn" data-a="toujoursLa">Oui, je continue</button><button class="gros-btn second" data-a="retourAccueil">Revenir à l'accueil</button></div></div></div>`;
  }
}
['pointerdown', 'keydown'].forEach((t) => document.addEventListener(t, () => { ui.derniere = Date.now(); }, { capture: true }));

function fenReglages() {
  fenetre(`Réglages · version ${VERSION_APPLI}`, `
    <div><div style="font-size:15px;color:var(--pale);text-align:center">Code famille</div><div class="code ${ui.codeVisible ? '' : 'flou'}" ${ui.codeVisible ? '' : 'aria-label="Code masqué"'}>${ui.codeVisible ? esc(state.config ? state.config.code : '') : '888888'}</div>
      <p style="margin:0;text-align:center;color:var(--pale)">À taper dans l'appli téléphone pour créer un compte.</p></div>
    <div class="rangee"><button class="gros-btn second" data-a="basculeCode">${ui.codeVisible ? 'Masquer le code' : 'Afficher le code'}</button>
      <button class="gros-btn second" data-a="nouveauCode" ${ui.codeVisible ? '' : 'disabled'}>Changer le code</button></div>
    <div class="rangee"><label class="champ">Photos de nuit de<input type="time" value="${esc(reglages.veilleDebut)}" data-c="veilleDebut"></label><label class="champ">à<input type="time" value="${esc(reglages.veilleFin)}" data-c="veilleFin"></label></div>
    <div class="rangee"><label class="champ">Écran de repos (après 10 min)<select data-c="choixEffet"><option value="auto" ${reglages.effet === 'auto' || !reglages.effet ? 'selected' : ''}>Un effet au hasard chaque jour</option>${EFFETS.map((e) => `<option value="${e.id}" ${String(reglages.effet) === String(e.id) ? 'selected' : ''}>${e.id} · ${esc(e.nom)}</option>`).join('')}<option value="aucun" ${reglages.effet === 'aucun' ? 'selected' : ''}>Aucun effet</option></select></label>
      <button class="gros-btn second" data-a="voirEffet" style="align-self:flex-end">Voir l'effet</button></div>
    <label class="champ">Reconnaissance vocale<select data-c="modeVoix"><option value="locale" ${reglages.voix !== 'google' ? 'selected' : ''}>Locale sur la tablette (Vosk, sans Internet)</option><option value="google" ${reglages.voix === 'google' ? 'selected' : ''}>Google (plus précise, besoin d'Internet)</option></select></label>
    <label class="champ">Réveil à la voix « Hé tablette »<select data-c="reveilVoix"><option value="1" ${reglages.reveil ? 'selected' : ''}>Activé (micro en écoute, tout reste sur la tablette)</option><option value="0" ${reglages.reveil ? '' : 'selected'}>Désactivé</option></select></label>
    <div class="rangee"><label class="champ">Voix de la tablette<select data-c="parole"><option value="1" ${reglages.parole ? 'selected' : ''}>Activée</option><option value="0" ${reglages.parole ? '' : 'selected'}>Coupée (muet)</option></select></label>
      <label class="champ">Annonces automatiques<select data-c="annonces"><option value="1" ${reglages.annonces ? 'selected' : ''}>Oui (rdv, poubelles, anniv.)</option><option value="0" ${reglages.annonces ? '' : 'selected'}>Non</option></select></label></div>
    <div class="rangee">${paroleDisponible() ? `<button class="gros-btn second" data-a="testerVoix">${i('micro', 20)} Test voix</button>` : ''}<button class="gros-btn second" data-a="veilleMaintenant">${i('lune', 20)} Veille</button><button class="gros-btn second" data-a="pleinEcran">${i('plein', 20)} Plein écran</button></div>
    <p style="margin:0;text-align:center;color:var(--pale);font-size:13px">Version ${VERSION_APPLI}</p>
    <a class="gros-btn second" href="./" style="display:flex;align-items:center;justify-content:center;text-decoration:none">Ouvrir l'appli téléphone</a>
    <button class="gros-btn danger" data-a="deconnexion">Déconnecter la tablette</button>`);
}

// ---------- Voix ----------
// Écoute une phrase (voix locale Vosk ou Google selon les réglages)
async function ecouterTexte({ long = false } = {}) {
  if (reglages.voix !== 'google' && micro()) {
    if (etatVoixLocale() !== 'pret') toast('Préparation de la voix… (la 1re fois, environ 40 Mo)');
    try { return await ecouterLocal({ onPartiel: (p) => toast('… ' + p), dureeMax: long ? 40000 : 12000, pause: long ? 3000 : 900 }); }
    catch (e) {
      if (e && (e.name === 'NotAllowedError' || e.name === 'NotFoundError')) throw new Error(e.name === 'NotFoundError' ? 'Aucun micro trouvé.' : 'Autorise le micro pour utiliser la voix.');
      if (e && /rien entendu|arrêtée/.test(e.message) || !voixDisponible()) throw e;
      toast('Voix locale indisponible, j\'utilise Google.'); return await ecouter();
    }
  }
  // Google ; sans Internet (ou si Google échoue), on repasse sur la voix de la tablette
  if (!navigator.onLine && micro()) return ecouterLocal({ dureeMax: long ? 40000 : 12000, pause: long ? 3000 : 900 });
  try { return await ecouter({ long, onPartiel: (p) => toast('… ' + p) }); }
  catch (e) {
    if (e && e.code === 'network' && micro()) { toast('Pas d\'Internet : j\'utilise la voix de la tablette.'); return ecouterLocal({ dureeMax: long ? 40000 : 12000, pause: long ? 3000 : 900 }); }
    throw e;
  }
}

async function parler(d) {
  const contexte = d && d.v;
  if (enDialogue) return;
  if (ui.ecoute) { [ecouterLocal.arreter, ecouter.arreter].forEach((a) => a && a()); return; }
  arreterReveil(); baisserMusique(true);
  ui.ecoute = true; rendre();
  let t;
  try { t = await ecouterTexte({ long: contexte === 'note' || contexte === 'champNote' }); } catch (e) { ui.ecoute = false; baisserMusique(false); rendre(); relancerReveil(); return toast(e.message); }
  ui.ecoute = false; zToast.innerHTML = ''; rendre();
  try {
    if (contexte === 'champNote') { const ta = zFen.querySelector('form[data-form=note] textarea'); if (ta) { ta.value = `${ta.value.trim() ? ta.value.trim() + ' ' : ''}${majuscule(t.trim())}`.slice(0, 2000); ta.focus(); } return; }
    let c = comprendre(t, personnes().map((p) => p.prenom));
    if (contexte === 'note' && c.type !== 'note') c = { type: 'note', texte: majuscule(t.trim()) };
    journaliser(contexte === 'note' ? 'bouton-note' : 'parler', t, c);
    await agir(c, t);
  } finally { baisserMusique(false); relancerReveil(); }
}

// Journal de ce que la tablette entend (14 jours, pour corriger la compréhension)
function journaliser(source, texte, compris) {
  if (!texte || !state.moi) return;
  const resume = typeof compris === 'string' ? compris : compris ? [compris.type, compris.action, compris.sujet, compris.q, compris.noms && compris.noms.join(','), compris.texte && compris.type === 'note' ? compris.texte : '', compris.devine ? 'devine' : ''].filter(Boolean).join(' | ') : '';
  sb.from('voix_journal').insert({ source, texte: String(texte).slice(0, 500), compris: resume.slice(0, 300) || null }).then(() => {}, () => {});
}

// Exécute une demande comprise
async function agir(c, t) {
  if (c.type === 'savoir') { await afficherSavoir(c.mode, c.q); return; }
  if (c.type === 'ecran') {
    if (c.action === 'fermer') { if (zFen.innerHTML) fermer(); else if (ui.page) retourAccueil(); return; }
    if (c.action === 'accueil') { if (zFen.innerHTML) fermer(); retourAccueil(); return; }
    if (c.action === 'lire') { if (ui.savoirTexte && zFen.innerHTML) dire(ui.savoirTexte); else toast('Rien à lire.'); return; }
  }
  if (c.type === 'musique') {
    const e = etatMusique();
    if (c.action === 'favori' || c.action === 'defavori' || c.action === 'jouerFavoris') {
      let p = c.prenom ? personneParPrenom(c.prenom) : null;
      if (!p && enDialogue) { const r = normer(await demander('Sous quel prénom ?')); p = personnes().find((x) => r.includes(normer(x.prenom))) || null; }
      if (!p) { repondreA('Dis le prénom, par exemple : enregistre-la sous Michael.'); return; }
      const r = c.action === 'favori' ? await enregistrerFavori(p) : c.action === 'defavori' ? await retirerFavori(p) : jouerFavoris(p);
      repondreA(r); return;
    }
    if (c.action === 'jouer' && !c.q) {
      // « écoute la radio », « mets de la musique » sans préciser : on ouvre la page Musique et on demande
      ui.page = 'musique'; ui.muOnglet = 'raccourcis'; rendre();
      if (!enDialogue) { repondreA(c.radio ? 'Quelle radio ? Touche une tuile, ou dis par exemple : mets NRJ.' : 'Qu\'est-ce que tu veux écouter ? Touche un raccourci, ou dis par exemple : joue Claude François.'); return; }
      const x = await demander(c.radio ? 'Quelle radio ?' : 'Qu\'est-ce que tu veux écouter ?');
      if (!x) { toast('Je n\'ai rien entendu.'); return; }
      const c2 = comprendre(x, personnes().map((p) => p.prenom));
      if (c2.type === 'musique' && c2.action === 'jouer' && c2.q) { const r = await lancerMusique(c2.q, c2.radio); repondreA(r); return; }
      if (c2.type === 'musique' && c2.action === 'jouerFavoris') { await agir(c2, x); return; }
      const nom = x.replace(/^(la |radio )+/i, '').trim(); const estRadio = c.radio || !!radioConnue(nom);
      const r = await lancerMusique(estRadio ? nom : corrigerMusique(nom), estRadio); repondreA(r); return;
    }
    if (c.action === 'jouer') { const r = await lancerMusique(c.q, c.radio); toast(`« ${t} » → ${r}`); if (!etatMusique().mode || etatMusique().mode === 'radio') parlerSi(r); return; }
    if (!e.mode) { toast('Aucune musique en cours.'); return; }
    if (c.action === 'pause') pauseMusique(); else if (c.action === 'reprendre') reprendreMusique(); else if (c.action === 'stop') arreterMusique();
    else if (c.action === 'suivant') musiqueSuivante(); else if (c.action === 'precedent') musiquePrecedente();
    else if (c.action === 'plus' || c.action === 'moins') toast(`Volume ${volumeMusique(c.action === 'plus' ? 20 : -20)} %`);
    return;
  }
  if (c.type === 'course') {
    const { nouveaux, deja } = sansDoublons(c.noms);
    if (!nouveaux.length) { toast(`Déjà dans la liste : ${deja.join(', ')}`); parlerSi(`${enumerer(deja)}, c'est déjà dans la liste.`); return; }
    c.noms = nouveaux;
    const lignes = c.noms.map((nom) => ({ id: nouvelId(), nom: nom.slice(0, 120), source: 'tablette', ajoute_par: state.moi.id, pris: false, created_at: new Date().toISOString() }));
    await ecrire(lignes.map((l) => ({ cle: 'courses', op: 'insert', ligne: l })));
    parlerSi(`J'ai ajouté ${enumerer(c.noms)} aux courses.${deja.length ? ` ${enumerer(deja)}, c'était déjà dans la liste.` : ''}`);
    toast(`« ${t} » → ajouté aux courses : ${c.noms.join(', ')}${deja.length ? ` (déjà là : ${deja.join(', ')})` : ''}`, () => ecrire(lignes.map((l) => ({ cle: 'courses', op: 'delete', ligne: { id: l.id } }))));
  } else if (c.type === 'note') {
    const l = { id: nouvelId(), texte: c.texte.slice(0, 2000), auteur: state.moi.id, created_at: new Date().toISOString() };
    await ecrire({ cle: 'notes', op: 'insert', ligne: l });
    parlerSi('Note enregistrée.');
    toast(`« ${t} » → note ajoutée.`, () => ecrire({ cle: 'notes', op: 'delete', ligne: { id: l.id } }));
  } else if (c.type === 'rdv') {
    const qui = c.qui.map((p) => personnes().find((x) => x.prenom === p)).filter(Boolean).map((p) => p.id);
    formRdv({ titre: c.titre, debut: c.debut, fin: c.fin || undefined, journee: c.journee, qui });
    toast(`« ${t} » → rendez-vous à vérifier.`);
    parlerSi(`Rendez-vous ${c.titre}, ${jourParle(debutJour(c.debut))}${c.journee ? '' : ' à ' + heureParlee(c.debut)}. Vérifie et appuie sur Enregistrer.`);
  } else if (c.type === 'astuce') {
    ui.ast = { ...ui.ast, rep: c.reponses, id: null }; ui.page = 'astuces'; rendre();
    const e = etape(c.reponses);
    if (e.fini) { const a = solution(c.reponses); toast(`« ${t} » → ${a ? a.titre : 'astuce'}`); if (a) parlerSi(`${a.titre}. ${a.etapes.join(' ')}`); }
    else { toast(`« ${t} » → ${e.question}`); parlerSi(e.question); }
  } else if (c.type === 'frigo') {
    const al = lireAliments(c.liste);
    if (!al.length) { toast('Je n’ai pas compris les aliments.'); return; }
    ui.frigo = ajouterAliments([], al); garderChoix(ui.frigo); ui.page = 'frigo'; rendre();
    const p = phraseQueFaire(queFaire(ui.frigo));
    toast(`« ${t} » → ${p}`); parlerSi(p);
  } else if (c.type === 'sucre') {
    toast(`« ${t} » → je regarde le sucre…`);
    const r = await avisSucre(c.nom);
    zToast.innerHTML = '';
    fenetre('Sucre', `<div class="sucre-avis ${r.niveau || ''}"><span class="gros">${r.niveau ? EMOJI[r.niveau] : '❔'}</span><p>${esc(r.texte)}</p></div>
      <p style="margin:0;font-size:13px;color:var(--pale)">Estimation indicative. Limite conseillée : ${LIMITE_JOUR} g de sucres ajoutés par jour. Ton médecin reste la référence.</p>
      <div class="rangee"><button class="gros-btn" data-a="fermer">OK</button></div>`);
    parlerSi(r.texte.replace(/\(d'après Open Food Facts\)/, ''));
  } else if (c.type === 'repas') {
    const r = chercherRecette(c.nom);
    if (!r) { toast(`Je ne connais pas la recette « ${c.nom} ». Ajoute-la dans Repas.`); parlerSi(`Je ne connais pas la recette ${c.nom}.`); return; }
    const ops = opsCourses(ingredients(r, r.personnes), 'tablette', state.moi.id);
    if (!ops.length) { toast(`Tous les ingrédients de « ${r.nom} » sont déjà dans la liste.`); parlerSi('Tout est déjà dans la liste.'); return; }
    await ecrire(ops); const ids = ops.map((o) => o.ligne.id);
    toast(`« ${t} » → ${ops.length} ingrédients de ${r.nom} ajoutés aux courses.`, () => ecrire(ids.map((id) => ({ cle: 'courses', op: 'delete', ligne: { id } }))));
    parlerSi(`J'ai ajouté ${ops.length} ingrédient${ops.length > 1 ? 's' : ''} pour ${r.nom}.`);
  } else if (c.type === 'minuteur') {
    const r = commandeMinuteur(c); toast(`« ${t} » → ${r}`); parlerSi(r);
  } else if (c.type === 'message') {
    const p = c.pour ? personnes().find((x) => x.prenom === c.pour) : null;
    const l = { id: nouvelId(), de: state.moi.id, pour: p ? p.id : null, texte: c.texte.slice(0, 500), source: 'tablette', created_at: new Date().toISOString() };
    ui.msgVus.add(l.id);
    await ecrire({ cle: 'messages', op: 'insert', ligne: l });
    const r = `Message pour ${p ? p.prenom : 'tout le monde'} : ${c.texte}`;
    toast(`« ${t} » → ${r}`, () => ecrire({ cle: 'messages', op: 'delete', ligne: { id: l.id } })); parlerSi(`C'est noté, message pour ${p ? p.prenom : 'tout le monde'}.`);
  } else if (c.type === 'question') {
    if (c.montrer) {
      if (c.sujet === 'meteo') { ui.page = 'meteo'; ui.meteoVue = c.semaine || (c.date && (debutJour(c.date) - debutJour(new Date())) / 86400000 > 1) ? 'sem' : '2j'; }
      else if (['courses', 'notes', 'messages', 'repas'].includes(c.sujet)) { ui.page = c.sujet; if (c.sujet === 'repas') ui.rp.id = null; }
      else if (c.sujet === 'taches' || c.sujet === 'poubelle') ui.page = 'rappels';
      else if (c.sujet === 'reglages') { rendre(); fenReglages(); }
      else if (c.sujet === 'planning') { ui.page = null; ui.vue = 'jour'; ui.ref = debutJour(c.date || new Date()); }
      else if (c.sujet === 'agenda') { ui.page = null; if (c.semaine) { ui.vue = 'semaine'; ui.ref = debutJour(c.date || new Date()); } else { ui.vue = 'jour'; ui.ref = debutJour(c.date || new Date()); } }
      rendre();
    }
    const r = repondre(c); toast(`« ${t} » → ${r}`); parlerSi(r);
  } else if (c.raison === 'date') { parlerSi('Cette date n\'existe pas.'); toast(`« ${t} » : cette date n'existe pas.`);
  } else { parlerSi('Je n\'ai pas compris.'); toast(`Je n'ai pas compris : « ${t} ». Essaie « ajoute du pain » ou « note : … ».`); }
}

// ---------- « Hé tablette » : réveil à la voix et petite conversation ----------
let enDialogue = false;
function relancerReveil() {
  if (!reglages.reveil || enDialogue || ui.ecoute || !state.moi || document.visibilityState !== 'visible') return;
  // On attend que la tablette ait fini de parler (ouvrir le micro coupe la voix sur Android)
  if (enTrainDeParler()) { setTimeout(relancerReveil, 400); return; }
  demarrerReveil((reste, brut) => { journaliser('mot-reveil', brut || 'tablette', ''); conversation(reste); }, { souple: () => !!etatMusique().mode && !etatMusique().pause }).catch((e) => { if (!ui.erreurReveilDite) { ui.erreurReveilDite = true; journaliser('erreur-reveil', String((e && (e.name + ' ' + e.message)) || e).slice(0, 200), ''); } });
}
const normer = (x) => (x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[?!.,;]/g, ' ').replace(/\s+/g, ' ').trim();
// Pose une question à voix haute (et à l'écran), puis écoute la réponse
async function demander(question, long = false) {
  zToast.innerHTML = `<div class="toast dialogue">🗣️ ${esc(question)}</div>`;
  if (reglages.parole && paroleDisponible()) await direEtAttendre(question); else await new Promise((ok) => setTimeout(ok, 600));
  ui.ecoute = true; rendre();
  try { const t = (await ecouterTexte({ long }) || '').trim(); if (t && question !== 'Je t\'écoute') journaliser('reponse', t, question.slice(0, 60)); return t || null; }
  catch (e) { return null; }
  finally { ui.ecoute = false; rendre(); }
}
const repondreA = (texte) => { toast(texte); parlerSi(texte); };
// « Modifier, annuler ou valider ? » → 'valider' | 'modifier' | 'annuler'
async function choixFinal(resume) {
  for (let k = 0; k < 2; k++) {
    const r = normer(await demander(k ? 'Dis valider, modifier ou annuler.' : `${resume}. Modifier, annuler ou valider ?`));
    if (!r) continue;
    if (/annul|^non\b|laisse|stop|oublie/.test(r)) return 'annuler';
    if (/modif|change|corrig|recommenc|refai/.test(r)) return 'modifier';
    if (/valid|^oui|ok|d'?accord|c'?est bon|parfait|vas[- ]y|confirm|enregistr|go\b/.test(r)) return 'valider';
  }
  return 'annuler';
}
async function conversation(reste = '') {
  if (enDialogue || ui.ecoute || !state.moi) return;
  enDialogue = true; arreterReveil(); baisserMusique(true);
  if (effetActif()) arreterEffet();
  if (enVeille()) { ui.veilleForcee = false; ui.reveilJusqua = Date.now() + 5 * 60000; rendreVeille(); }
  ui.derniere = Date.now();
  try {
    // La suite de la phrase n'est gardée que si elle veut dire quelque chose (sinon c'est souvent la musique ou un bruit)
    const cr = reste && reste.length > 2 ? comprendre(reste, personnes().map((p) => p.prenom)) : null;
    const t = cr && cr.type !== 'inconnu' && !cr.devine ? reste : await demander('Je t\'écoute');
    if (!t) { toast('Je n\'ai rien entendu.'); return; }
    journaliser(reste ? 'reveil-direct' : 'reveil', t, comprendre(t, personnes().map((p) => p.prenom)));
    await traiterDemande(t);
  } catch (e) { toast(e.message || 'Erreur'); }
  finally { enDialogue = false; ui.ecoute = false; ui.derniere = Date.now(); baisserMusique(false); rendre(); setTimeout(relancerReveil, 800); }
}
async function traiterDemande(t) {
  const n = normer(t); const prenoms = personnes().map((p) => p.prenom);
  const seul = (re) => re.test(n.replace(/^(je veux |je voudrais |on fait |fais |faire |cree |creer |ajoute |ajouter )/, ''));
  // Nouvelle note
  if (seul(/^(une |la )?(nouvelle )?note$|^(prends|prendre|ecris|ecrire) (une )?note$/)) {
    for (;;) {
      const x = await demander('Je note quoi ?', true); if (!x) return repondreA('Je n\'ai rien entendu, j\'annule.');
      const ch = await choixFinal(`Je note : ${x}`);
      if (ch === 'valider') return agir({ type: 'note', texte: majuscule(x) }, x);
      if (ch === 'annuler') return repondreA('D\'accord, j\'annule.');
    }
  }
  // Courses
  if (seul(/^(les |des )?courses?$|^(un |nouvel )?article$|^(aux|a la liste de|dans les) courses$/)) {
    for (;;) {
      const x = await demander('Qu\'est-ce que j\'ajoute aux courses ?'); if (!x) return repondreA('Je n\'ai rien entendu, j\'annule.');
      let c = comprendre(`ajoute ${x}`, prenoms); if (c.type !== 'course') c = { type: 'course', noms: [majuscule(x)] };
      const ch = await choixFinal(`J'ajoute ${enumerer(c.noms)}`);
      if (ch === 'valider') return agir(c, x);
      if (ch === 'annuler') return repondreA('D\'accord, j\'annule.');
    }
  }
  // Message
  if (seul(/^(un |nouveau )?message$|^(envoie|envoyer|laisse|laisser) un message$/)) {
    for (;;) {
      const q = normer(await demander('C\'est pour qui ?')); if (!q) return repondreA('Je n\'ai rien entendu, j\'annule.');
      const p = personnes().find((x) => q.includes(normer(x.prenom)));
      const x = await demander('Quel est le message ?', true); if (!x) return repondreA('Je n\'ai rien entendu, j\'annule.');
      const ch = await choixFinal(`Message pour ${p ? p.prenom : 'tout le monde'} : ${x}`);
      if (ch === 'valider') return agir({ type: 'message', pour: p ? p.prenom : null, texte: majuscule(x) }, x);
      if (ch === 'annuler') return repondreA('D\'accord, j\'annule.');
    }
  }
  // Rendez-vous
  if (seul(/^(un |nouveau )?(rendez[- ]vous|rdv)$/)) {
    for (;;) {
      const titre = await demander('C\'est quoi, le rendez-vous ?'); if (!titre) return repondreA('Je n\'ai rien entendu, j\'annule.');
      const quand = await demander('Quel jour, et à quelle heure ?'); if (!quand) return repondreA('Je n\'ai rien entendu, j\'annule.');
      const c = comprendre(`rendez-vous ${titre} ${quand}`, prenoms);
      if (c.type !== 'rdv') { formRdv({ titre: majuscule(titre) }); return repondreA('Je n\'ai pas compris la date. Complète à l\'écran puis appuie sur Enregistrer.'); }
      const qui = c.qui.map((p) => personnes().find((x) => x.prenom === p)).filter(Boolean).map((p) => p.id);
      formRdv({ titre: c.titre, debut: c.debut, fin: c.fin || undefined, journee: c.journee, qui });
      const ch = await choixFinal(`Rendez-vous ${c.titre}, ${jourParle(debutJour(c.debut))}${c.journee ? '' : ' à ' + heureParlee(c.debut)}`);
      if (ch === 'valider') { const f = zFen.querySelector('form[data-form=rdv]'); if (f) f.requestSubmit(); return parlerSi('Rendez-vous enregistré.'); }
      fermer(); if (ch === 'annuler') return repondreA('D\'accord, j\'annule.');
    }
  }
  // Rappel
  if (seul(/^(un |nouveau )?rappel$|^rappelle[- ]moi$/)) {
    for (;;) {
      const x = await demander('Je te rappelle quoi ?', true); if (!x) return repondreA('Je n\'ai rien entendu, j\'annule.');
      const ch = await choixFinal(`Rappel : ${x}`);
      if (ch === 'valider') { formRappel(null, 'rappel'); const f = zFen.querySelector('form[data-form=rappel]'); if (f) { f.querySelector('[name=titre]').value = majuscule(x).slice(0, 200); f.requestSubmit(); } return parlerSi('Rappel enregistré.'); }
      if (ch === 'annuler') return repondreA('D\'accord, j\'annule.');
    }
  }
  // Minuteur
  if (seul(/^(un |le )?minuteur$|^(lance|mets|met) (un |le )?minuteur$/)) {
    const x = await demander('Pour combien de temps ?'); if (!x) return repondreA('Je n\'ai rien entendu, j\'annule.');
    const c = comprendre(`minuteur ${x}`, prenoms); return agir(c, x);
  }
  // Phrase complète (« ajoute du lait », « note : … », question…)
  const c = comprendre(t, prenoms);
  // Un ou deux mots sans verbe (« NTI », « musique de… » mal entendu) : pas de course devinée en conversation
  if (c.type === 'course' && c.devine) return repondreA(`Je n'ai pas compris « ${t} ». Pour les courses, dis : ajoute… ; pour la radio : mets la radio…`);
  if (c.type === 'course') {
    const ch = await choixFinal(`J'ajoute ${enumerer(c.noms)}`);
    return ch === 'valider' ? agir(c, t) : repondreA(ch === 'modifier' ? 'D\'accord. Redis « hé tablette » pour recommencer.' : 'D\'accord, j\'annule.');
  }
  if (c.type === 'note' || c.type === 'message') {
    const ch = await choixFinal(c.type === 'note' ? `Je note : ${c.texte}` : `Message pour ${c.pour || 'tout le monde'} : ${c.texte}`);
    return ch === 'valider' ? agir(c, t) : repondreA(ch === 'modifier' ? 'D\'accord. Redis « hé tablette » pour recommencer.' : 'D\'accord, j\'annule.');
  }
  if (c.type === 'rdv') {
    await agir(c, t);
    const ch = await choixFinal('Je l\'ai mis à l\'écran');
    if (ch === 'valider') { const f = zFen.querySelector('form[data-form=rdv]'); if (f) f.requestSubmit(); return parlerSi('Rendez-vous enregistré.'); }
    if (ch === 'annuler') { fermer(); return repondreA('D\'accord, j\'annule.'); }
    return repondreA('Modifie à l\'écran puis appuie sur Enregistrer.');
  }
  if (c.type === 'inconnu' || !c.type) return repondreA('Je n\'ai pas compris. Tu peux dire : nouvelle note, courses, rendez-vous, message, rappel, minuteur, ou poser une question.');
  return agir(c, t);
}

// ---------- La tablette parle ----------
const veilleOuMuet = () => !reglages.parole || enVeille();
function parlerSi(t) { if (reglages.parole) dire(t); }
function jourParle(d) {
  const auj = debutJour(new Date());
  if (memeJour(d, auj)) return 'aujourd\'hui';
  if (memeJour(d, ajouterJours(auj, 1))) return 'demain';
  if (memeJour(d, ajouterJours(auj, 2))) return 'après-demain';
  return `${JOURS[jourIso(d) - 1].toLowerCase()} ${d.getDate() === 1 ? '1er' : d.getDate()} ${MOIS[d.getMonth()]}`;
}
function quiParle(ev) {
  const ids = liensDe(ev.id); const ps = personnes();
  if (!ids.length || (ps.length && ps.every((p) => ids.includes(p.id)))) return '';
  return ' pour ' + enumerer(ids.map((id) => membre(id)).filter(Boolean).map((m) => m.prenom));
}
function rdvParles(occs, jour) {
  // Seulement ceux qui commencent ce jour-là (plus ceux sur la journée) ; aujourd'hui : ceux qui ne sont pas finis
  if (jour) { const n = new Date(); const fj = ajouterJours(jour, 1); occs = occs.filter((o) => (o.ev.journee_entiere || (o.debut >= jour && o.debut < fj)) && (!memeJour(jour, n) || o.fin > n)); }
  return occs.sort((a, b) => a.debut - b.debut).map((o) => `${o.ev.journee_entiere ? 'toute la journée' : 'à ' + heureParlee(o.debut)}, ${o.ev.titre}${quiParle(o.ev)}`);
}
function repondre(c) {
  const auj = debutJour(new Date());
  const sansAcc = (x) => (x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (c.sujet === 'resume') {
    const h = new Date().getHours();
    const bonjour = h < 5 || h >= 18 ? 'Bonsoir !' : 'Bonjour !';
    const m = ui.meteo; const j0 = m && m.jours && m.jours[0];
    const met = j0 ? ` Météo : ${m.temp != null ? `${m.temp} degrés en ce moment, ` : ''}${(CODES[j0.code] || '').toLowerCase()}, maximum ${j0.max}, minimum ${j0.min}${j0.pluie != null ? `, ${j0.pluie} % de risque de pluie` : ''}.` : '';
    const n = new Date();
    const o = occsJour(auj).filter((x) => x.ev.journee_entiere || x.fin > n);
    const rdv = o.length ? ` Aujourd'hui, ${o.length} rendez-vous : ${rdvParles(o).join(' ; ')}.` : ' Pas de rendez-vous aujourd\'hui.';
    const ch = changementHeure();
    const chg = ch ? ` Attention, cette nuit ${ch.demain ? 'c\'est' : 'c\'était'} le passage à l'heure d'${ch.sens < 0 ? 'hiver' : 'été'} : ${ch.sens < 0 ? 'on recule' : 'on avance'} d'une heure, pensez aux horloges du four et de la voiture.` : '';
    return bonjour + met + rdv + chg;
  }
  if (c.sujet === 'messages') {
    const l = state.messages.filter((x) => !x.lu_le).sort((a, b) => (a.created_at < b.created_at ? -1 : 1));
    if (!l.length) return 'Aucun nouveau message.';
    return `${l.length} message${l.length > 1 ? 's' : ''} : ` + l.slice(0, 5).map((x) => { const p = x.pour ? membre(x.pour) : null; const d = x.de ? membre(x.de) : null; return `pour ${p ? p.prenom : 'tout le monde'}${d && d.type === 'personne' ? ', de ' + d.prenom : ''} : ${x.texte}`; }).join('. ') + '.';
  }
  if (c.sujet === 'heure') return `Il est ${heureParlee(new Date())}.`;
  if (c.sujet === 'date') { const d = new Date(); return `Nous sommes ${JOURS[jourIso(d) - 1]} ${d.getDate() === 1 ? 'premier' : d.getDate()} ${MOIS[d.getMonth()]} ${d.getFullYear()}.`; }
  if (c.sujet === 'rappels') {
    const l = state.rappels.filter((r) => r.type === 'rappel' && !r.fait_le).sort((a, b) => ((a.echeance || '9') < (b.echeance || '9') ? -1 : 1));
    if (!l.length) return 'Aucun rappel en cours.';
    return `${l.length} rappel${l.length > 1 ? 's' : ''} : ` + l.slice(0, 6).map((r) => { if (!r.echeance) return r.titre; const j = debutJour(new Date(r.echeance + 'T12:00:00')); const k = Math.round((j - auj) / 86400000); return `${r.titre}, ${k < 0 ? 'en retard' : k === 0 ? 'aujourd\'hui' : k === 1 ? 'demain' : `dans ${k} jours`}`; }).join(' ; ') + '.';
  }
  if (c.sujet === 'reglages') return 'Voici les réglages.';
  if (c.sujet === 'planning') {
    const j = debutJour(c.date || auj); const q = sansAcc(c.texte); const vises = personnes().filter((p) => new RegExp(`\\b${sansAcc(p.prenom).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(q));
    const l = (vises.length ? vises : personnes()).map((p) => ({ p, t: typeDuJour(p.id, isoDate(j)) })).filter((x) => x.t || vises.length);
    if (vises.length) return l.map(({ p, t }) => `${p.prenom} ${jourParle(j)} : ${!t ? 'rien de prévu au planning' : t.repos ? 'repos' : t.nom + (t.debut ? ' de ' + heureParlee(new Date('2000-01-01T' + t.debut)) + ' à ' + heureParlee(new Date('2000-01-01T' + t.fin)) : '')}`).join('. ') + '.';
    if (!l.length) return `Aucun planning de travail ${jourParle(j)}.`;
    return `${majuscule(jourParle(j))} : ` + l.map(({ p, t }) => `${p.prenom}, ${t.repos ? 'repos' : t.nom + (t.debut ? ' de ' + heureParlee(new Date('2000-01-01T' + t.debut)) + ' à ' + heureParlee(new Date('2000-01-01T' + t.fin)) : '')}`).join(' ; ') + '.';
  }
  if (c.sujet === 'taches' && c.date && !memeJour(debutJour(c.date), auj)) {
    const j = debutJour(c.date); const ji = jourIso(j);
    const l = state.rappels.filter((r) => r.type === 'corvee' && (!r.jour_semaine || r.jour_semaine === ji)).map((x) => `${x.titre}${x.pour ? ' pour ' + (membre(x.pour) || {}).prenom : ''}`)
      .concat(state.rappels.filter((r) => r.type === 'tache' && memeJour(prochaineTache(r.jour_semaine || 1, r.fait_le), j)).map((x) => x.titre));
    return l.length ? `${majuscule(jourParle(j))}, à faire : ${l.join(', ')}.` : `Aucune tâche ${jourParle(j)}.`;
  }
  if (c.sujet === 'taches') {
    const l = corvees().filter((x) => x.aujourdhui && !x.fait);
    if (!l.length) return 'Toutes les tâches du jour sont faites.';
    return 'À faire aujourd\'hui : ' + l.map((x) => `${x.titre}${x.pour ? ' pour ' + (membre(x.pour) || {}).prenom : ''}`).join(', ') + '.';
  }
  if (c.sujet === 'minuteur') return commandeMinuteur({ action: 'reste' });
  if (c.sujet === 'meteo') {
    const m = ui.meteo;
    if (!m || !m.jours) return 'Je n\'ai pas la météo pour le moment.';
    const dit = (j, k) => `${k === 0 ? 'Aujourd\'hui' : k === 1 ? 'Demain' : majuscule(JOURS[jourIso(new Date(j.date + 'T12:00:00')) - 1])} : ${(CODES[j.code] || '').toLowerCase()}, maximum ${j.max} degrés, minimum ${j.min}${j.pluie != null ? `, ${j.pluie} % de risque de pluie` : ''}`;
    if (c.semaine) {
      const prochaine = /semaine (prochaine|suivante|qui arrive)|prochaine semaine/.test(sansAcc(c.texte));
      const debut = prochaine ? ajouterJours(auj, ((8 - jourIso(auj)) % 7) || 7) : auj;
      const l = m.jours.map((j, k) => ({ j, k })).filter(({ j }) => new Date(j.date + 'T12:00:00') >= debut);
      if (!l.length) return 'Je n\'ai la météo que pour les 7 prochains jours.';
      return (prochaine ? 'La semaine prochaine. ' : '') + l.map(({ j, k }) => dit(j, k)).join('. ') + '.' + (prochaine && l.length < 7 ? ' Je n\'ai pas encore la suite.' : '');
    }
    const k = c.date ? Math.round((debutJour(c.date) - auj) / 86400000) : 0;
    const j = m.jours[k];
    if (!j) return 'Je n\'ai la météo que pour les 7 prochains jours.';
    if (k === 0 && m.temp != null) return `En ce moment à ${m.ville || 'la maison'}, il fait ${m.temp} degrés, ${(CODES[m.code] || '').toLowerCase()}. ${dit(j, 0)}.`;
    return dit(j, k) + '.';
  }
  if (c.sujet === 'courses') {
    const l = state.courses.filter((x) => !x.pris).map((x) => x.nom);
    if (!l.length) return 'La liste de courses est vide.';
    return `Sur la liste, il y a ${l.length} article${l.length > 1 ? 's' : ''} : ${enumerer(l.slice(0, 15))}${l.length > 15 ? ', et d\'autres' : ''}.`;
  }
  if (c.sujet === 'notes') {
    const l = [...state.notes].sort((a, b) => (a.created_at < b.created_at ? 1 : -1)).slice(0, 3);
    if (!l.length) return 'Il n\'y a aucune note.';
    return `${l.length > 1 ? 'Les dernières notes' : 'La dernière note'} : ${l.map((x) => x.texte).join('. ')}.`;
  }
  if (c.sujet === 'repas' && c.semaine) {
    const l = repasAFaire().map((p) => `${recette(p.recette_id).nom}${p.jour ? ' ' + jourParle(debutJour(new Date(p.jour + 'T12:00:00'))) : ''}`);
    return l.length ? `Repas prévus : ${enumerer(l.slice(0, 7))}.` : 'Aucun repas prévu cette semaine. Choisis des recettes dans Repas.';
  }
  if (c.sujet === 'repas') {
    const iso = isoJour(c.date ? debutJour(c.date) : auj); const qd = memeJour(c.date || auj, auj) ? 'Ce soir' : majuscule(jourParle(debutJour(c.date)));
    const l = repasDuJour(iso).map((p) => recette(p.recette_id).nom);
    if (l.length) return `${qd}, on mange : ${enumerer(l)}.`;
    const af = repasAFaire().map((p) => recette(p.recette_id).nom);
    return af.length ? `Rien de prévu pour ${qd.toLowerCase()}. À cuisiner : ${enumerer(af.slice(0, 4))}.` : `Aucun repas prévu. Choisis une recette dans Repas.`;
  }
  if (c.sujet === 'poubelle') {
    const l = state.rappels.filter((r) => r.type === 'tache').map((t) => ({ ...t, d: prochaineTache(t.jour_semaine || 1, t.fait_le) })).sort((a, b) => a.d - b.d);
    if (!l.length) return 'Aucune poubelle n\'est programmée.';
    return l.slice(0, 2).map((t) => `${memeJour(t.d, auj) ? (t.moment ? 'Ce ' + t.moment : 'Aujourd\'hui') : (memeJour(t.d, ajouterJours(auj, 1)) ? 'Demain' : majuscule(JOURS[jourIso(t.d) - 1])) + (t.moment ? ' ' + t.moment : '')}, ${t.titre.toLowerCase()}`).join('. ') + '.';
  }
  if (c.sujet === 'anniv') {
    const l = (state.anniv || []).map((a) => ({ ...a, p: prochainAnniv(a.mois_jour, a.annee) })).filter((a) => a.p).sort((a, b) => a.p.dans - b.p.dans);
    if (!l.length) return 'Je ne connais aucun anniversaire.';
    const q = sansAcc(c.texte);
    const vise = l.find((a) => sansAcc(a.nom).split(/\s+/).some((mot) => mot.length > 2 && new RegExp(`\\b${mot.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(q)));
    const phrase = (a) => `l'anniversaire de ${a.nom}, ${a.p.dans === 0 ? 'c\'est aujourd\'hui' : a.p.dans === 1 ? 'c\'est demain' : `c'est ${jourParle(a.p.date)}, dans ${a.p.dans} jours`}${a.p.age ? `, pour ses ${a.p.age} ans` : ''}`;
    if (vise) return majuscule(phrase(vise)) + '.';
    return 'Le prochain, ' + l.slice(0, 3).map(phrase).join('. Ensuite, ') + '.';
  }
  // Agenda
  if (c.semaine) {
    const l = debutSemaine(c.date || auj); const parties = [];
    for (let k = 0; k < 7; k++) { const j = ajouterJours(l, k); if (j < auj) continue; const o = rdvParles(occsJour(j), j); if (o.length) parties.push(`${majuscule(jourParle(j))} : ${o.join(' ; ')}`); }
    return parties.length ? parties.join('. ') + '.' : 'Rien de prévu cette semaine.';
  }
  const j = debutJour(c.date || auj);
  const o = rdvParles(occsJour(j), j);
  if (!o.length) return memeJour(j, auj) ? 'Plus rien de prévu aujourd\'hui.' : `Rien de prévu ${jourParle(j)}.`;
  return `${majuscule(jourParle(j))}, ${o.length} rendez-vous : ${o.join(' ; ')}.`;
}

// Annonces automatiques : rendez-vous, poubelles, anniversaires
const DEJA = 'famille-annonces';
function dejaAnnonce(cle) {
  let l = []; try { l = JSON.parse(localStorage.getItem(DEJA) || '[]'); } catch (e) { l = []; }
  if (l.includes(cle)) return true;
  l.push(cle); try { localStorage.setItem(DEJA, JSON.stringify(l.slice(-200))); } catch (e) { /* ignore */ }
  return false;
}
function annonces() {
  if (!state.moi || !reglages.annonces || veilleOuMuet()) return;
  const n = new Date(); const auj = debutJour(n); const jourCle = isoDate(auj);
  // Rendez-vous : 15 min avant (ou le rappel choisi)
  for (const o of occsJour(auj)) {
    if (o.ev.journee_entiere) continue;
    const avance = (o.ev.rappel_minutes != null && o.ev.rappel_minutes >= 0 ? o.ev.rappel_minutes : 15) * 60000;
    if (n >= o.debut - avance && n < o.debut && !dejaAnnonce(`rdv:${o.ev.id}:${o.debut.getTime()}`)) {
      const mn = Math.max(1, Math.round((o.debut - n) / 60000));
      dire(`Rappel : ${o.ev.titre}${quiParle(o.ev)}, dans ${mn} minute${mn > 1 ? 's' : ''}, à ${heureParlee(o.debut)}.`); return;
    }
  }
  // Poubelles : le soir à 19 h, le matin à 7 h 30
  for (const t of state.rappels.filter((r) => r.type === 'tache')) {
    const d = prochaineTache(t.jour_semaine || 1, t.fait_le);
    if (!memeJour(d, auj)) continue;
    const h = /matin/i.test(t.moment || '') ? 7.5 : /midi/i.test(t.moment || '') ? 11.5 : 19;
    if (n.getHours() + n.getMinutes() / 60 >= h && !dejaAnnonce(`tache:${t.id}:${jourCle}`)) {
      dire(`${/soir/i.test(t.moment || '') || h === 19 ? 'Ce soir' : 'Aujourd\'hui'}, ${/poubelle|^(la\s+)?(jaune|bleue?|verte?|grise?|noire?|marron|rouge|orange|ordures?|tri|verre|recyclage|compost)$/i.test(t.titre.trim()) ? 'pensez à sortir la ' + (/poubelle/i.test(t.titre) ? '' : 'poubelle ') + t.titre.toLowerCase().replace(/^la\s+/, '').trim() : 'pensez à : ' + t.titre.toLowerCase()}.`); return;
    }
  }
  // Alerte météo pour demain, à 19 h 30
  const al = alerteDemain();
  if (al && n.getHours() * 60 + n.getMinutes() >= 19 * 60 + 30 && !dejaAnnonce(`meteo:${jourCle}`)) { dire(al.long); return; }
  // Anniversaires du jour, à 9 h
  if (n.getHours() >= 9) {
    for (const a of (state.anniv || [])) {
      const p = prochainAnniv(a.mois_jour, a.annee);
      if (p && p.dans === 0 && !dejaAnnonce(`anniv:${a.nom}:${jourCle}`)) { dire(`Aujourd'hui, c'est l'anniversaire de ${a.nom}${p.age ? `, ${p.age} ans` : ''} !`); return; }
    }
  }
}

// ---------- Actions ----------
const actions = {
  astAjouter() { formAstuceT(null); },
  astModifier(d) { const a = astuceId(d.id); if (a) formAstuceT(a); },
  astSupprimer(d) {
    const a = astuceId(d.id); if (!a) return;
    confirmer('Supprimer l’astuce ?', `« ${a.titre} » sera supprimée pour toute la famille.`, 'Supprimer', async () => {
      const r = ligneDe(a.id);
      if (a.base === null && r) await ecrire({ cle: 'perso', op: 'delete', ligne: { id: r.id } });
      else if (r) await ecrire({ cle: 'perso', op: 'update', ligne: { id: r.id, masquee: true } });
      else await ecrire({ cle: 'perso', op: 'insert', ligne: { id: nouvelId(), base: a.id, cat: a.cat, titre: a.titre, besoin: a.besoin, etapes: a.etapes, attention: a.attention, masquee: true, auteur: state.moi.id, created_at: new Date().toISOString() } });
      ui.ast.id = null; rendre();
    });
  },
  astOriginal(d) { const r = ligneDe(d.id); if (r) confirmer('Remettre l’original ?', 'Les modifications de la famille seront effacées.', 'Remettre', () => ecrire({ cle: 'perso', op: 'delete', ligne: { id: r.id } })); },
  astRemettre(d) { return ecrire({ cle: 'perso', op: 'delete', ligne: { id: d.v } }).then(() => toast('Astuce remise.')); },
  astOuvrirPage(d) { ui.ast = { ...ui.ast, rep: [], id: d.id || null }; ui.page = 'astuces'; rendre(); },
  astNouveau() { ui.ast.rep = []; ui.ast.id = null; rendre(); },
  astRep(d) { ui.ast.rep = [...ui.ast.rep, d.v]; ui.ast.id = null; rendre(); const e = etape(ui.ast.rep); if (e.fini) { const a = solution(ui.ast.rep); if (a) parlerSi(`${a.titre}. ${a.etapes.join(' ')}`); } },
  astRetour() { ui.ast.rep = ui.ast.rep.slice(0, -1); rendre(); },
  astOuvrir(d) { ui.ast.id = d.id; rendre(); const c = zPage.querySelector('.page-corps'); if (c) c.scrollTop = 0; },
  astPiece(d) { ui.ast.piece = ui.ast.piece === d.v ? null : d.v; rendre(); },
  astProd(d) { ui.ast.prod = ui.ast.prod === d.v ? null : d.v; rendre(); },
  astCourses(d) {
    const a = ficheParId(d.id); if (!a) return;
    const ops = opsCourses(produitsDe(a).map((nom) => ({ nom })), 'tablette', state.moi.id);
    if (!ops.length) return toast('Déjà dans la liste de courses.');
    return ecrire(ops).then(() => toast(`${ops.length} article${ops.length > 1 ? 's' : ''} ajouté${ops.length > 1 ? 's' : ''} aux courses.`, () => ecrire(ops.map((o) => ({ cle: 'courses', op: 'delete', ligne: { id: o.ligne.id } })))));
  },
  async astAvis(d) {
    const ex = (state.avis || []).find((x) => x.astuce === d.id && x.membre === state.moi.id);
    if (ex && ex.avis === d.v) await ecrire({ cle: 'avis', op: 'delete', ligne: { id: ex.id } });
    else if (ex) await ecrire({ cle: 'avis', op: 'update', ligne: { id: ex.id, avis: d.v } });
    else await ecrire({ cle: 'avis', op: 'insert', ligne: { id: nouvelId(), membre: state.moi.id, astuce: String(d.id).slice(0, 80), avis: d.v, created_at: new Date().toISOString() } });
    if (d.v === 'ok' && !(ex && ex.avis === 'ok')) toast('Merci ! L’astuce monte dans les favorites de la famille.');
    else if (d.v === 'ko' && !(ex && ex.avis === 'ko')) toast('Noté. Essayez une autre piste avec « J’ai un problème ».');
    rendre();
  },
  annuler() { if (ui.annuler) ui.annuler(); zToast.innerHTML = ''; },
  vue(d) { const auj = debutJour(new Date()); if (d.v === 'auj') { ui.vue = 'jour'; ui.ref = auj; } else if (d.v === 'demain') { ui.vue = 'jour'; ui.ref = ajouterJours(auj, 1); } else { ui.vue = d.v; ui.ref = auj; } rendre(); },
  parler,
  basculeReveil() { reglages.reveil = !reglages.reveil; sauverReglages(); if (reglages.reveil) { relancerReveil(); toast('« Hé tablette » activé.'); } else { arreterReveil(); toast('« Hé tablette » coupé. Le bouton Parler marche toujours.'); } rendre(); },
  ajouterRdv() { formRdv(); },
  voirRdv(d) {
    const ev = state.evenements.find((x) => x.id === d.id); if (!ev) return;
    const gens = liensDe(ev.id).map(membre).filter(Boolean);
    const lib = { jour: 'Tous les jours', semaine: 'Chaque semaine', mois: 'Tous les mois', annee: 'Tous les ans' }[ev.repetition];
    fenetre(ev.titre, `<p style="margin:0;font-size:20px">${ev.journee_entiere ? 'Toute la journée' : `${hhmm(new Date(ev.debut))}${ev.fin ? ' – ' + hhmm(new Date(ev.fin)) : ''}`}${ev.lieu ? ' · ' + esc(ev.lieu) : ''}</p>
      <p style="margin:0;font-size:17px;color:var(--doux)">${esc(gens.length ? gens.map((g) => g.prenom).join(', ') : 'Toute la famille')}${lib ? ' · ' + lib : ''}</p>${ev.note ? `<p style="margin:0;white-space:pre-wrap;font-size:17px">${esc(ev.note)}</p>` : ''}
      <div class="rangee"><button class="gros-btn" data-a="modifRdv" data-id="${ev.id}">${i('modifier', 20)} Modifier</button><button class="gros-btn danger" data-a="supprRdv" data-id="${ev.id}">${i('poubelle', 20)} Supprimer</button><button class="gros-btn second" data-a="fermer">Fermer</button></div>`);
  },
  modifRdv(d) { const ev = state.evenements.find((x) => x.id === d.id); if (ev) formRdv({}, ev); },
  supprRdv(d) {
    const ev = state.evenements.find((x) => x.id === d.id); if (!ev) return;
    confirmer('Supprimer ce rendez-vous ?', ev.repetition && ev.repetition !== 'aucune' ? `« ${ev.titre} » se répète : toutes les fois seront supprimées.` : `« ${ev.titre} » sera supprimé pour toute la famille.`, 'Supprimer',
      async () => { await ecrire({ cle: 'evenements', op: 'delete', ligne: { id: ev.id } }); state.liens = state.liens.filter((l) => l.evenement_id !== ev.id); rendre(); toast('Rendez-vous supprimé.'); });
  },
  async confirmerOui() { const a = ui.confirmation; ui.confirmation = null; fermer(); if (a) await a(); },
  decaler(d) {
    const k = Number(d.v);
    if (ui.vue === 'semaine') ui.ref = ajouterJours(ui.ref, 7 * k);
    else if (ui.vue === 'mois') ui.ref = new Date(ui.ref.getFullYear(), ui.ref.getMonth() + k, 1);
    else ui.ref = ajouterJours(ui.ref, k);
    rendre();
  },
  allerJour(d) { const [y, m, j] = d.v.split('-').map(Number); ui.ref = new Date(y, m - 1, j); ui.vue = 'jour'; rendre(); },
  ouvrirPage(d) { ui.page = d.v; if (d.v === 'meteo') { ui.meteoVue = '2j'; if (!ui.meteo || Date.now() - (ui.meteo.le || 0) > 20 * 60000) chargerMeteo(); } rendre(); },
  meteoVue(d) { ui.meteoVue = d.v; rendre(); },
  rpVoir(d) { if (ui.rp.id !== d.id) { ui.rp.coches = new Set(); ui.rp.pers = null; } ui.rp.id = d.id; ui.rp.retour = d.retour || null; ui.page = 'repas'; rendre(); },
  async musRadio(d) { toast(`Je lance ${d.v}…`); const r = await lancerMusique(d.v, true); toast(r); },
  async musYt(d) { const r = await lancerMusique(d.v, false); toast(r); },
  musPause() { pauseMusique(); },
  musReprendre() { reprendreMusique(); },
  musSuiv() { musiqueSuivante(); },
  musPrec() { musiquePrecedente(); },
  musVol(d) { const v = volumeMusique(Number(d.v)); toast(`Volume ${v} %`); },
  musTaille() { tailleVideo(); },
  musStop() { arreterMusique(); },
  ouvrirRecherche(d) { fenRecherche(d && d.v ? d.v : ''); },
  savoirLire() { if (ui.savoirTexte) dire(ui.savoirTexte); },
  muOnglet(d) { ui.muOnglet = d.v; rendre(); },
  musFavTout(d) { const p = personnes().find((x) => x.id === d.v); if (p) toast(jouerFavoris(p)); },
  musFavJouer(d) { const p = personnes().find((x) => x.id === d.v); if (p) toast(jouerFavoris(p, Number(d.k))); },
  musFavSuppr(d) { const f = state.favoris.find((x) => x.id === d.id); if (!f) return; ecrire([{ cle: 'favoris', op: 'delete', ligne: { id: f.id } }]).then(() => toast('Retirée des favoris.', () => ecrire([{ cle: 'favoris', op: 'insert', ligne: { ...f } }]))).catch(() => {}); },
  musCoeur() { const v = videoEnCours(); if (!v) return; fenetre('Enregistrer dans les favoris', `<p style="margin:0;font-size:17px">${esc(v.titre)}</p><div class="rangee">${personnes().map((p) => `<button class="gros-btn" style="background:${esc(p.couleur || '#6D5BD0')}" data-a="musCoeurPour" data-v="${p.id}">♥ ${esc(p.prenom)}</button>`).join('')}</div><button class="gros-btn second" data-a="fermer">Annuler</button>`); },
  async musCoeurPour(d) { const p = personnes().find((x) => x.id === d.v); fermer(); if (p) toast(await enregistrerFavori(p)); },
  frigoRetirer(d) { ui.frigo.splice(Number(d.k), 1); garderChoix(ui.frigo); rendre(); },
  frigoVider() { ui.frigo = []; garderChoix(ui.frigo); rendre(); },
  frigoCat(d) { ui.frigoCat = d.v; rendre(); },
  frigoTuile(d) { ui.frigo = basculerAliment(ui.frigo, d.v); garderChoix(ui.frigo); rendre(); },
  frigoAutre() { const inp = zPage.querySelector('form[data-form=frigo] input'); if (inp) inp.focus(); },
  frigoManque(d) { const r = queFaire(ui.frigo); const x = [...r.tout, ...r.peu].find((y) => y.r.id === d.id); if (!x) return; const ops = opsCourses(x.manque, 'tablette', state.moi.id); if (!ops.length) return toast('Déjà dans la liste de courses.'); ecrire(ops).then(() => toast(`${ops.length} article${ops.length > 1 ? 's' : ''} ajouté${ops.length > 1 ? 's' : ''} aux courses.`, () => ecrire(ops.map((o) => ({ cle: 'courses', op: 'delete', ligne: { id: o.ligne.id } }))))).catch(() => {}); },
  rpSucre() { const r = recette(ui.rp.id); if (!r) return; avisSucre(r.nom).then((a) => { fenetre('Sucre', `<div class="sucre-avis ${a.niveau || ''}"><span class="gros">${a.niveau ? EMOJI[a.niveau] : '❔'}</span><p>${esc(a.texte)}</p></div><p style="margin:0;font-size:13px;color:var(--pale)">Estimation calculée à partir des ingrédients. Limite conseillée : ${LIMITE_JOUR} g de sucres ajoutés par jour.</p><div class="rangee"><button class="gros-btn" data-a="fermer">OK</button></div>`); parlerSi(a.texte); }); },
  rpAccueil() { ui.rp.id = null; rendre(); },
  rpFiltre(d) { ui.rp.filtre = d.v; rendre(); },
  rpPers(d) { const r = recette(ui.rp.id); if (!r) return; ui.rp.pers = Math.min(20, Math.max(1, (ui.rp.pers || r.personnes) + Number(d.v))); rendre(); },
  rpToutCocher() { const r = recette(ui.rp.id); if (!r) return; const l = ingredients(r, ui.rp.pers || r.personnes).filter((x) => !x.dans); const tous = l.every((x) => ui.rp.coches.has(x.k)); ui.rp.coches = tous ? new Set() : new Set(l.map((x) => x.k)); rendre(); },
  rpAjouter() { const ops = opsCourses(ingredientsCochesT(), 'tablette', state.moi.id); if (!ops.length) return; ui.rp.coches = new Set(); ecrire(ops).then(() => toast(`${ops.length} article${ops.length > 1 ? 's' : ''} ajouté${ops.length > 1 ? 's' : ''} aux courses.`)); },
  rpPrevoir() {
    const r = recette(ui.rp.id); if (!r) return; const n = ingredientsCochesT().length; const a = debutJour(new Date());
    fenetre(`Prévoir « ${r.nom} »`, `<form data-form="prevoir" style="display:flex;flex-direction:column;gap:14px"><label class="champ">Quand ?<select name="jour"><option value="">Sans jour (juste « à cuisiner »)</option>${Array.from({ length: 8 }, (_, k) => ajouterJours(a, k)).map((d, k) => `<option value="${isoJour(d)}">${k === 0 ? 'Ce soir' : k === 1 ? 'Demain' : majuscule(JOURS[jourIso(d) - 1]) + ' ' + d.getDate()}</option>`).join('')}</select></label>
      ${n ? `<label style="display:flex;gap:10px;align-items:center;font-size:18px"><input type="checkbox" name="avec" checked style="width:24px;height:24px;accent-color:var(--accent)">Ajouter aussi les ${n} ingrédients cochés aux courses</label>` : ''}
      <div class="rangee"><button class="gros-btn">Prévoir</button><button type="button" class="gros-btn second" data-a="fermer">Annuler</button></div></form>`);
  },
  rpFait(d) { ecrire({ cle: 'repas', op: 'update', ligne: { id: d.id, fait: true } }); toast('Bon appétit !'); },
  rpRetirer(d) { ecrire({ cle: 'repas', op: 'delete', ligne: { id: d.id } }); },
  rpToutAjouter() { const ops = opsCourses(ingredientsAFaire(), 'tablette', state.moi.id); if (!ops.length) return toast('Rien à ajouter.'); ecrire(ops).then(() => toast(`${ops.length} articles ajoutés aux courses.`)); },
  rpNouvelle() { const c = zPage.querySelector('[data-rp-cherche]'); formRecetteT(null, c ? c.value.trim() : ''); },
  rpModifier() { const r = recette(ui.rp.id); if (r) formRecetteT(r); },
  rpSupprimer() { const r = recette(ui.rp.id); if (!r) return; confirmer('Supprimer ?', `« ${r.nom} » sera supprimée pour toute la famille.`, 'Supprimer', () => { ui.rp.id = null; return ecrire({ cle: 'recettes', op: 'delete', ligne: { id: r.id } }); }); },
  minPlus(d) { const m = ui.minuteurs.find((x) => x.id === d.id); if (m) { m.fin += 60000; m.total += 60; sauverMin(); rendreMin(); } },
  minStop(d) { ui.minuteurs = ui.minuteurs.filter((x) => x.id !== d.id); sauverMin(); rendreMin(); },
  ajoutHabituel(d) { const h = state.habituels.find((x) => x.id === d.id); if (!h) return; if (dejaDansListe(h.nom)) return toast(`« ${h.nom} » est déjà dans la liste.`); const l = { id: nouvelId(), nom: h.nom, source: 'tablette', ajoute_par: state.moi.id, pris: false, created_at: new Date().toISOString() }; ecrire({ cle: 'courses', op: 'insert', ligne: l }); toast(`Ajouté : ${h.nom}`, () => ecrire({ cle: 'courses', op: 'delete', ligne: { id: l.id } })); },
  gererHabituels() { ui.gererHab = !ui.gererHab; rendre(); },
  masquerHabituel(d) { ecrire({ cle: 'habituels', op: 'update', ligne: { id: d.id, masque: true } }); },
  nouveauMessage() { formMessage(); },
  msgLu(d) { const m = state.messages.find((x) => x.id === d.id); if (m) ecrire({ cle: 'messages', op: 'update', ligne: { id: m.id, lu_le: m.lu_le ? null : new Date().toISOString() } }); },
  supprMessage(d) { confirmer('Supprimer ce message ?', 'Il sera supprimé pour toute la famille.', 'Supprimer', () => ecrire({ cle: 'messages', op: 'delete', ligne: { id: d.id } })); },
  viderLus() { confirmer('Effacer les messages lus ?', 'Les messages déjà lus seront supprimés.', 'Effacer', () => ecrire(state.messages.filter((m) => m.lu_le).map((m) => ({ cle: 'messages', op: 'delete', ligne: { id: m.id } })))); },
  parlerAide() { ui.page = null; rendre(); parler(); },
  fermerPage() { ui.page = null; rendre(); },
  toujoursLa() { ui.alerte = null; ui.derniere = Date.now(); zAlerte.innerHTML = ''; },
  retourAccueil,
  testerVoix() {
    if (!reglages.parole) return toast('La voix est coupée : choisis « Activée » juste au-dessus.');
    let parti = false;
    dire('Bonjour ! Je suis la tablette de la famille.', { onDebut: () => { parti = true; }, onErreur: (e) => toast(`La voix n'a pas pu parler (${e}). Vérifie le volume et la synthèse vocale d'Android.`) });
    setTimeout(() => { if (!parti) { const tout = window.speechSynthesis ? speechSynthesis.getVoices() : []; toast(`Pas de son : ${nbVoixFr()} voix française sur ${tout.length} voix vues par Chrome${tout.length ? ' (' + [...new Set(tout.map((v) => v.lang))].slice(0, 6).join(', ') + ')' : ''}.`); } }, 2500);
  },
  modifCourse(d) { const c = state.courses.find((x) => x.id === d.id); if (c) formCourse(c); },
  supprCourse(d) { const c = state.courses.find((x) => x.id === d.id); if (c) confirmer('Supprimer cet article ?', `« ${c.nom} » sera retiré de la liste.`, 'Supprimer', () => ecrire({ cle: 'courses', op: 'delete', ligne: { id: c.id } })); },
  coursesVider() {
    const l = [...state.courses]; if (!l.length) return;
    confirmer('Vider toute la liste ?', `Les ${l.length} article${l.length > 1 ? 's' : ''} de la liste de courses seront retirés.`, 'Tout vider', () => supprimerCourses(l));
  },
  coursesGarder() {
    const l = [...state.courses].sort((a, b) => a.nom.localeCompare(b.nom, 'fr', { sensitivity: 'base' })); if (!l.length) return;
    fenetre('Garder quels articles ?', `<p style="margin:0;font-size:16px;color:var(--doux)">Coche ce que tu veux <b>garder</b>. Tout le reste sera retiré de la liste.</p>
      <div class="cc-liste">${l.map((c) => `<label><input type="checkbox" name="garder" value="${c.id}"><span class="ic-article" aria-hidden="true">${iconeArticle(c.nom)}</span><span class="tx">${esc(c.nom)}${c.quantite ? ` <small>${esc(c.quantite)}</small>` : ''}</span></label>`).join('')}</div>
      <div class="rangee"><button class="gros-btn" style="background:#B3261E" data-a="coursesGarderOk">Retirer les autres</button><button class="gros-btn second" data-a="fermer">Annuler</button></div>`);
  },
  coursesGarderOk() {
    const garder = new Set([...zFen.querySelectorAll('input[name=garder]:checked')].map((x) => x.value));
    const l = state.courses.filter((c) => !garder.has(c.id)); fermer();
    if (!l.length) return toast('Rien à retirer : tout est gardé.');
    supprimerCourses(l, garder.size);
  },
  viderPris() { const pris = state.courses.filter((c) => c.pris); confirmer('Vider les articles pris ?', `${pris.length} article(s) seront retirés de la liste.`, 'Vider', () => ecrire(pris.map((c) => ({ cle: 'courses', op: 'delete', ligne: { id: c.id } })))); },
  nouvelleNote() { formNote(null); },
  modifNote(d) { const n = state.notes.find((x) => x.id === d.id); if (n) formNote(n); },
  epingler(d) { const n = state.notes.find((x) => x.id === d.id); if (n) ecrire({ cle: 'notes', op: 'update', ligne: { id: n.id, epingle: !n.epingle } }); },
  supprNote(d) { confirmer('Supprimer cette note ?', 'Elle disparaîtra pour toute la famille.', 'Supprimer', () => ecrire({ cle: 'notes', op: 'delete', ligne: { id: d.id } })); },
  nouveauRappel(d) { formRappel(null, d.v); },
  modifRappel(d) { const r = state.rappels.find((x) => x.id === d.id); if (r) formRappel(r); },
  supprRappel(d) { const r = state.rappels.find((x) => x.id === d.id); if (r) confirmer('Supprimer ?', `« ${r.titre} » sera supprimé pour toute la famille.`, 'Supprimer', () => ecrire({ cle: 'rappels', op: 'delete', ligne: { id: r.id } })); },
  reglages() { ui.codeVisible = false; fenReglages(); },
  fermer,
  fermerVoile(d, el, e) { if (e.target === el) fermer(); },
  basculeCode() { ui.codeVisible = !ui.codeVisible; fenReglages(); },
  nouveauCode() {
    if (!ui.codeVisible) return toast('Affiche d\'abord le code.');
    confirmer('Changer le code famille ?', 'L\'ancien code ne marchera plus. Les comptes déjà inscrits ne sont pas touchés.', 'Changer le code', async () => {
      const { data, error } = await sb.rpc('nouveau_code_famille'); if (error) return toast(messageErreur(error));
      state.config = { ...state.config, code: data }; ui.codeVisible = true; fenReglages(); toast('Nouveau code : ' + data);
    });
  },
  veilleMaintenant() { ui.veilleForcee = true; ui.reveilJusqua = 0; fermer(); rendre(); },
  pleinEcran() { reglages.pleinEcran = true; sauverReglages(); allerPleinEcran(true); fermer(); },
  voirEffet() { fermer(); setTimeout(() => { avalerClic = false; lancerEffet(reglages.effet === 'auto' || reglages.effet === 'aucun' ? effetDuJour() : Number(reglages.effet)); }, 200); },
  reveil() { ui.veilleForcee = false; ui.reveilJusqua = Date.now() + 5 * 60000; zVeille.innerHTML = ''; rendre(); },
  async deconnexion() { arreterTempsReel(); await sb.auth.signOut(); viderCache(); ui.session = null; ui.pret = false; fermer(); rendre(); }
};
const changements = {
  frigoChoix(el) { const v = el.value; el.value = ''; if (!v) return; ui.frigo = ajouterAliments(ui.frigo, [v]); garderChoix(ui.frigo); rendre(); },
  prendre(el) { ecrire({ cle: 'courses', op: 'update', ligne: { id: el.dataset.id, pris: el.checked, pris_le: el.checked ? new Date().toISOString() : null } }); },
  tacheFaite(el) { const t = state.rappels.find((x) => x.id === el.dataset.id); const avant = t ? t.fait_le || null : null; ecrire({ cle: 'rappels', op: 'update', ligne: { id: el.dataset.id, fait_le: el.dataset.v } }); toast('Bien joué ! C\'est noté pour cette semaine.', () => ecrire({ cle: 'rappels', op: 'update', ligne: { id: el.dataset.id, fait_le: avant } })); },
  rpCoche(el) { const k = Number(el.dataset.k); if (el.checked) ui.rp.coches.add(k); else ui.rp.coches.delete(k); rendre(); },
  choixCategorie(el) { ui.catCourses = el.value; rendre(); },
  choixArticle(el) {
    const v = el.value; el.value = '';
    if (!v) return;
    if (v === '__ecrire') { const inp = zPage.querySelector('form[data-form=ajoutCourse] input[name=nom]'); if (inp) inp.focus(); return; }
    if (dejaDansListe(v)) return toast(`« ${v} » est déjà dans la liste.`);
    const l = { id: nouvelId(), nom: v.slice(0, 120), source: 'tablette', ajoute_par: state.moi.id, pris: false, created_at: new Date().toISOString() };
    ecrire({ cle: 'courses', op: 'insert', ligne: l });
    toast(`Ajouté : ${v}`, () => ecrire({ cle: 'courses', op: 'delete', ligne: { id: l.id } }));
  },
  corveeFaite(el) { ecrire({ cle: 'rappels', op: 'update', ligne: { id: el.dataset.id, fait_le: el.checked ? el.dataset.v : null } }); },
  rappelFait(el) { ecrire({ cle: 'rappels', op: 'update', ligne: { id: el.dataset.id, fait_le: el.checked ? isoDate(new Date()) : null } }); },
  quiTous(el) { el.form.querySelectorAll('input[name=qui]').forEach((x) => { x.checked = el.checked; }); },
  quiPersonne(el) { const c = [...el.form.querySelectorAll('input[name=qui]')]; el.form.querySelector('input[name=tous]').checked = c.length > 0 && c.every((x) => x.checked); },
  veilleDebut(el) { reglages.veilleDebut = el.value; sauverReglages(); },
  choixEffet(el) { reglages.effet = el.value; sauverReglages(); },
  veilleFin(el) { reglages.veilleFin = el.value; sauverReglages(); },
  parole(el) { reglages.parole = el.value === '1'; sauverReglages(); if (!reglages.parole) taire(); },
  annonces(el) { reglages.annonces = el.value === '1'; sauverReglages(); },
  reveilVoix(el) { reglages.reveil = el.value === '1'; sauverReglages(); if (reglages.reveil) relancerReveil(); else arreterReveil(); },
  modeVoix(el) { reglages.voix = el.value; sauverReglages(); if (el.value === 'locale') preparerVoixLocale().catch(() => {}); rendre(); }
};
const formulaires = {
  async astuce(f) {
    const fd = new FormData(f);
    const titre = (fd.get('titre') || '').toString().trim().slice(0, 120);
    const etapes = (fd.get('etapes') || '').toString().split('\n').map((x) => x.trim().replace(/^\d+[.)-]\s*/, '')).filter(Boolean).slice(0, 12).map((x) => x.slice(0, 300));
    if (!titre || !etapes.length) return toast('Il faut au moins un titre et une étape.');
    const champs = { titre, cat: PIECES.some((p) => p[0] === fd.get('cat')) ? fd.get('cat') : 'divers', besoin: (fd.get('besoin') || '').toString().trim().slice(0, 200), etapes, attention: (fd.get('attention') || '').toString().trim().slice(0, 300) };
    const id = f.dataset.id; const a = id ? astuceId(id) : null; const r = a ? ligneDe(a.id) : null;
    if (r) await ecrire({ cle: 'perso', op: 'update', ligne: { id: r.id, ...champs, masquee: false } });
    else if (a) await ecrire({ cle: 'perso', op: 'insert', ligne: { id: nouvelId(), base: a.id, ...champs, masquee: false, auteur: state.moi.id, created_at: new Date().toISOString() } });
    else { const nid = nouvelId(); await ecrire({ cle: 'perso', op: 'insert', ligne: { id: nid, base: null, ...champs, masquee: false, auteur: state.moi.id, created_at: new Date().toISOString() } }); ui.ast.id = 'p-' + nid; }
    fermer(); toast(a ? 'Astuce modifiée pour toute la famille.' : 'Astuce ajoutée pour toute la famille.'); rendre();
  },
  savoir(form, bouton) { const q = String(new FormData(form).get('q') || '').trim(); if (!q) return; return afficherSavoir(bouton && bouton.value === 'def' ? 'def' : 'wiki', q, false); },
  async musique(form) { const q = String(new FormData(form).get('q') || '').trim(); if (!q) return; form.reset(); const r = await lancerMusique(q, false); toast(r); },
  frigo(form) { const l = lireAliments(new FormData(form).get('t')); if (!l.length) return; ui.frigo = ajouterAliments(ui.frigo, l); garderChoix(ui.frigo); form.reset(); rendre(); },
  async connexion(form, sub) {
    const fd = new FormData(form); const email = (fd.get('email') || '').trim(); const mdp = fd.get('mdp') || '';
    const mode = sub && sub.value === 'inscription' ? 'inscription' : 'connexion';
    ui.auth = { erreur: null, info: null };
    const r = mode === 'connexion' ? await sb.auth.signInWithPassword({ email, password: mdp })
      : await sb.auth.signUp({ email, password: mdp, options: { emailRedirectTo: location.href, data: { app: 'famille' } } });
    if (r.error) ui.auth.erreur = messageErreur(r.error);
    else if (mode === 'inscription' && !r.data.session) ui.auth.info = 'Compte créé. Ouvre le lien reçu par e-mail, puis reviens te connecter ici.';
    rendre();
  },
  async code(form) {
    const code = (new FormData(form).get('code') || '').trim();
    const { error } = await sb.rpc('rejoindre_famille', { p_code: code, p_prenom: 'Maison' });
    if (error) { ui.rejoindre.erreur = messageErreur(error); return rendre(); }
    await demarrerDonnees();
  },
  async rdv(form) {
    const fd = new FormData(form); const titre = (fd.get('titre') || '').trim(); if (!titre) return toast('Donne un titre au rendez-vous.');
    const [y, m, j] = fd.get('date').split('-').map(Number);
    const d2 = fd.get('date2') ? fd.get('date2').split('-').map(Number) : null;
    const debut = new Date(y, m - 1, j); let fin;
    const finJours = d2 ? new Date(d2[0], d2[1] - 1, d2[2]) : null;
    const plusieurs = finJours && finJours > debut; // plusieurs jours → toute la journée, du premier au dernier jour
    const journee = plusieurs || !fd.get('h1') || !!fd.get('journee');
    if (journee) fin = ajouterJours(plusieurs ? finJours : debut, 1);
    else { const [a, b] = fd.get('h1').split(':').map(Number); debut.setHours(a, b, 0, 0); fin = new Date(debut.getTime() + 3600000); if (fd.get('h2')) { const [c, e] = fd.get('h2').split(':').map(Number); const f2 = new Date(debut); f2.setHours(c, e, 0, 0); if (f2 > debut) fin = f2; else if (f2 < debut && ajouterJours(f2, 1) - debut <= 12 * 3600000) fin = ajouterJours(f2, 1); } }
    const rep = fd.get('repetition') || 'aucune';
    const id = form.dataset.id || nouvelId();
    const ancien = form.dataset.id ? state.evenements.find((x) => x.id === id) : null;
    const ligne = { id, titre, debut: debut.toISOString(), fin: fin.toISOString(), journee_entiere: journee, lieu: (fd.get('lieu') || '').trim() || null, repetition: rep,
      jours_semaine: rep === 'semaine' ? (ancien && ancien.repetition === 'semaine' && ancien.jours_semaine && !(ancien.jours_semaine.length === 1 && ancien.jours_semaine[0] === jourIso(new Date(ancien.debut))) ? ancien.jours_semaine : [jourIso(debut)]) : null };
    const qui = fd.getAll('qui'); const avant = ancien ? liensDe(id) : [];
    const ops = [ancien ? { cle: 'evenements', op: 'update', ligne } : { cle: 'evenements', op: 'insert', ligne: { ...ligne, cree_par: state.moi.id, created_at: new Date().toISOString() } }];
    avant.filter((x) => !qui.includes(x)).forEach((mid) => ops.push({ cle: 'liens', op: 'delete', ligne: { evenement_id: id, membre_id: mid } }));
    qui.filter((x) => !avant.includes(x)).forEach((mid) => ops.push({ cle: 'liens', op: 'insert', ligne: { evenement_id: id, membre_id: mid } }));
    fermer();
    await ecrire(ops);
    toast(ancien ? 'Rendez-vous modifié.' : 'Rendez-vous ajouté.');
  },
  async ajoutCourse(form) {
    const input = form.querySelector('input[name=nom]');
    const tous = (input.value || '').split(/\s*,\s*/).map((x) => x.trim()).filter(Boolean); if (!tous.length) return;
    input.value = ''; input.blur();
    const { nouveaux: noms, deja } = sansDoublons(tous);
    if (deja.length) toast(`Déjà dans la liste : ${deja.join(', ')}`);
    if (!noms.length) return;
    await ecrire(noms.map((nom) => ({ cle: 'courses', op: 'insert', ligne: { id: nouvelId(), nom: majuscule(nom).slice(0, 120), source: 'tablette', ajoute_par: state.moi.id, pris: false, created_at: new Date().toISOString() } })));
    rendre();
  },
  async course(form) {
    const fd = new FormData(form); const nom = (fd.get('nom') || '').trim(); if (!nom) return;
    fermer(); await ecrire({ cle: 'courses', op: 'update', ligne: { id: form.dataset.id, nom: nom.slice(0, 120), quantite: (fd.get('quantite') || '').trim() || null } });
  },
  async note(form) {
    const fd = new FormData(form); const texte = (fd.get('texte') || '').trim(); if (!texte) return toast('La note est vide.');
    const ligne = { texte, pour: fd.get('pour') || null, epingle: !!fd.get('epingle') };
    fermer();
    if (form.dataset.id) await ecrire({ cle: 'notes', op: 'update', ligne: { id: form.dataset.id, ...ligne } });
    else await ecrire({ cle: 'notes', op: 'insert', ligne: { id: nouvelId(), auteur: state.moi.id, created_at: new Date().toISOString(), ...ligne } });
  },
  async recette(form) {
    const fd = new FormData(form); const nom = (fd.get('nom') || '').trim(); if (!nom) return toast('Donne un nom au repas.');
    const ligne = { nom: nom.charAt(0).toUpperCase() + nom.slice(1), icone: fd.get('icone') || '🍽️', duree: (fd.get('duree') || '').trim() || null, personnes: Math.min(20, Math.max(1, Number(fd.get('personnes')) || 4)), tags: fd.getAll('tags'), ingredients: lireIngredients(fd.get('ingredients')) };
    fermer();
    if (form.dataset.id) await ecrire({ cle: 'recettes', op: 'update', ligne: { id: form.dataset.id, ...ligne } });
    else { const id = nouvelId(); await ecrire({ cle: 'recettes', op: 'insert', ligne: { id, cree_par: state.moi.id, created_at: new Date().toISOString(), ...ligne } }); ui.rp.id = id; ui.rp.coches = new Set(); ui.rp.pers = null; rendre(); }
  },
  async prevoir(form) {
    const fd = new FormData(form); const r = recette(ui.rp.id); if (!r) return;
    const ops = fd.get('avec') ? opsCourses(ingredientsCochesT(), 'tablette', state.moi.id) : [];
    fermer();
    await prevoir(r.id, fd.get('jour') || null, ui.rp.pers || r.personnes, state.moi.id); if (ops.length) await ecrire(ops);
    ui.rp.coches = new Set(); ui.rp.id = null; rendre(); toast(`« ${r.nom} » prévu${fd.get('jour') ? ' ' + libJourT(fd.get('jour')) : ''}.${ops.length ? ` ${ops.length} articles ajoutés aux courses.` : ''}`);
  },
  async message(form) {
    const fd = new FormData(form); const texte = (fd.get('texte') || '').trim(); if (!texte) return toast('Écris un message.');
    fermer();
    const l = { id: nouvelId(), de: state.moi.id, pour: fd.get('pour') || null, texte: texte.slice(0, 500), source: 'tablette', created_at: new Date().toISOString() };
    ui.msgVus.add(l.id);
    await ecrire({ cle: 'messages', op: 'insert', ligne: l }); toast('Message envoyé.');
  },
  async rappel(form) {
    const fd = new FormData(form); const titre = (fd.get('titre') || '').trim(); if (!titre) return toast('Donne un titre.');
    const type = form.dataset.type;
    const ligne = type === 'corvee' ? { titre, type, pour: fd.get('pour') || null, jour_semaine: Number(fd.get('jour')) || null }
      : type === 'tache' ? { titre, type, jour_semaine: Number(fd.get('jour')), moment: fd.get('moment') || null, couleur: fd.get('couleur') || null }
      : { titre, type, echeance: fd.get('echeance') || null, pour: fd.get('pour') || null };
    fermer();
    if (form.dataset.id) await ecrire({ cle: 'rappels', op: 'update', ligne: { id: form.dataset.id, ...ligne } });
    else await ecrire({ cle: 'rappels', op: 'insert', ligne: { id: nouvelId(), cree_par: state.moi.id, created_at: new Date().toISOString(), ...ligne } });
  }
};

scene.addEventListener('click', (e) => {
  reveillerSiBesoin();
  const el = e.target.closest('[data-a]'); if (!el || !actions[el.dataset.a]) return;
  if (el.dataset.a === 'fermerVoile' && e.target !== el) return;
  e.preventDefault();
  Promise.resolve(actions[el.dataset.a](el.dataset, el, e)).catch((x) => toast(messageErreur(x)));
});
scene.addEventListener('change', (e) => { const el = e.target.closest('[data-c]'); if (el && changements[el.dataset.c]) changements[el.dataset.c](el); });
scene.addEventListener('submit', (e) => {
  const f = e.target.closest('form[data-form]'); if (!f || !formulaires[f.dataset.form]) return;
  e.preventDefault();
  Promise.resolve(formulaires[f.dataset.form](f, e.submitter)).catch((x) => toast(messageErreur(x)));
});

// ---------- Batterie (petit indicateur discret en haut à droite) ----------
async function suivreBatterie() {
  const z = document.getElementById('batt'); if (!z || !navigator.getBattery) return;
  try {
    const b = await navigator.getBattery();
    const maj = () => {
      const p = Math.round(b.level * 100); const larg = Math.max(1, Math.round(b.level * 18));
      z.className = !b.charging && p <= 20 ? 'faible' : b.charging ? 'charge' : '';
      z.setAttribute('aria-label', `Batterie ${p} %${b.charging ? ', en charge' : ''}`);
      z.innerHTML = `<svg width="26" height="13" viewBox="0 0 26 13" aria-hidden="true"><rect x=".75" y=".75" width="21.5" height="11.5" rx="3" fill="none" stroke="currentColor" stroke-width="1.5"/><rect x="23.3" y="4" width="2" height="5" rx="1" fill="currentColor"/><rect x="2.5" y="2.5" width="${larg}" height="8" rx="1.5" fill="currentColor"/></svg><span>${b.charging ? '⚡' : ''}${p} %</span>`;
    };
    ['levelchange', 'chargingchange'].forEach((e) => b.addEventListener(e, maj)); maj();
  } catch (e) { /* non disponible */ }
}

// ---------- Écran toujours allumé + plein écran ----------
let verrou = null;
async function garderAllume() {
  try { if ('wakeLock' in navigator && !verrou) { verrou = await navigator.wakeLock.request('screen'); verrou.addEventListener('release', () => { verrou = null; }); } } catch (e) { /* refusé */ }
}
function allerPleinEcran(force) {
  if ((reglages.pleinEcran || force) && !document.fullscreenElement && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
}
function reveillerSiBesoin() { garderAllume(); allerPleinEcran(false); }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { garderAllume(); if (ui.session) demarrerDonnees(); setTimeout(relancerReveil, 1500); } else arreterReveil(); });

// ---------- Démarrage ----------
async function demarrerDonnees() {
  try { await toutCharger(ui.session.user.id); ui.pret = true; temps_reel(); } catch (e) { ui.pret = state.membres.length > 0; }
  chargerMeteo(); chargerPhotos();
  rendre();
}
async function demarrer() {
  chargerCache();
  const { data } = await sb.auth.getSession();
  ui.session = data.session;
  if (ui.session) { state.userId = ui.session.user.id; chargerCache(); ui.pret = state.membres.length > 0; }
  ui.msgVus = new Set(state.messages.map((m) => m.id));
  surChangement(() => { rendre(); verifierMessages(); });
  sb.auth.onAuthStateChange((evt, s) => {
    const avant = ui.session && ui.session.user.id; ui.session = s;
    if (s && s.user.id !== avant) { state.userId = s.user.id; demarrerDonnees(); } else if (!s) rendre();
  });
  rendre();
  if (ui.session) demarrerDonnees();
  // horloge et mises à jour régulières
  let derniereMinute = -1;
  setInterval(() => { const m = new Date().getMinutes(); if (m !== derniereMinute) { derniereMinute = m; if (!zFen.innerHTML) rendre(); else rendreVeille(); } }, 5000);
  setInterval(chargerMeteo, 30 * 60000);
  setInterval(() => { chargerAnniv(); chargerPhotos(); }, 6 * 3600000);
  setInterval(photoSuivante, 5 * 60000); // une photo toutes les 5 minutes la nuit
  setInterval(verifierInactivite, 10000);
  // Le verrou « écran allumé » peut être relâché par Android (économie d'énergie, appel…) : on le redemande toutes les 30 s
  suivreBatterie(); setTimeout(relancerReveil, 3000); setInterval(relancerReveil, 60000);
  garderAllume(); setInterval(() => { if (document.visibilityState === 'visible') garderAllume(); }, 30000);
  setInterval(annonces, 20000);
  setInterval(tickMinuteurs, 1000); rendreMin();
  // recharge complète chaque nuit pour récupérer les mises à jour de l'appli
  setInterval(() => { const n = new Date(); if (n.getHours() === 4 && n.getMinutes() === 0 && !musiqueActive()) rechargerPropre(); }, 60000);
  // Mémoire : si la page tourne trop longtemps, Chrome peut la fermer (écran « Aïe aïe aïe »).
  // On la recharge toutes les 4 h, seulement quand personne ne s'en sert (10 min sans toucher, pas de musique ni de fenêtre).
  setInterval(() => {
    const calme = !musiqueActive() && !enDialogue && !ui.ecoute && !zFen.innerHTML && Date.now() - (ui.derniere || 0) > 10 * 60000;
    if (calme && Date.now() - DEBUT_PAGE > 4 * 3600000) rechargerPropre();
  }, 60000);
  // Journal des plantages : un « battement » chaque minute ; au démarrage, si la page s'était arrêtée sans recharge prévue, on le note
  try {
    const b = JSON.parse(localStorage.getItem('famille-battement') || 'null');
    if (b && !b.propre && Date.now() - b.t > 3 * 60000) setTimeout(() => journaliser('plantage', `Page arrêtée vers ${new Date(b.t).toLocaleString('fr-FR')} après ${Math.round(b.duree / 60000)} min (mémoire ${b.mem || '?'} Mo)`, ''), 8000);
  } catch (e) { /* ignore */ }
  battement(); setInterval(battement, 60000);
  window.addEventListener('pagehide', () => battement(true));
}
const DEBUT_PAGE = Date.now();
function battement(propre = false) {
  const mem = performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : null;
  try { localStorage.setItem('famille-battement', JSON.stringify({ t: Date.now(), duree: Date.now() - DEBUT_PAGE, mem, propre })); } catch (e) { /* ignore */ }
}
function rechargerPropre() { battement(true); location.reload(); }

// Mises à jour automatiques : on vérifie toutes les 15 min et on recharge dès qu'une nouvelle version est prête
if ('serviceWorker' in navigator) {
  const avaitVersion = !!navigator.serviceWorker.controller;
  let recharge = false;
  // Jamais pendant la musique, une conversation ou une fenêtre ouverte : on attend que ce soit calme
  const rechargerQuandCalme = () => { if (musiqueActive() || enDialogue || ui.ecoute || zFen.innerHTML) { setTimeout(rechargerQuandCalme, 30000); return; } rechargerPropre(); };
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (avaitVersion && !recharge) { recharge = true; rechargerQuandCalme(); } });
  navigator.serviceWorker.register('sw.js').then((reg) => { setInterval(() => reg.update().catch(() => {}), 15 * 60000); }).catch(() => {});
}
demarrer();

// Prépare la voix locale en arrière-plan pour que le 1er « Parler » soit rapide
if (reglages.voix !== 'google' && micro()) setTimeout(() => preparerVoixLocale().catch(() => {}), 8000);

// Recherche de recette en direct (sans redessiner la page pour garder le clavier)
scene.addEventListener('input', (e) => {
  if (!e.target.matches('[data-rp-cherche]')) return;
  const q = cleNom(e.target.value); let n = 0;
  zPage.querySelectorAll('.rp-liste .rp-item').forEach((b) => { const ok = !q || b.dataset.nom.includes(q); b.hidden = !ok; if (ok) n++; });
  const v = zPage.querySelector('.rp-aucun'); if (v) v.hidden = n > 0;
});
