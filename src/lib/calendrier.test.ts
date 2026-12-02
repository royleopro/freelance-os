// Tests de src/lib/calendrier.ts. Lancer : node --test src/lib/calendrier.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ajouterJours,
  bornesMois,
  bornesTrimestre,
  corpsEvenement,
  corpsEvenementConge,
  doitBloquer,
  restesDuMois,
  resteSurMois,
  soldeLibres,
  repartitionEquitable,
  plagesSeChevauchent,
  repartitionValide,
  premierJourLibreDuMois,
  grilleMois,
  lundiDe,
  conflitCreneau,
  estEnConge,
  estWeekend,
  formatJours,
  planifierPlage,
  statsPeriode,
  valeurCreneau,
  type Conge,
  type JourCalendrier,
} from "./calendrier.ts";

const entree = (id: string, date: string, creneau: JourCalendrier["creneau"], projet = "p1"): JourCalendrier => ({
  id,
  projet_id: projet,
  date,
  creneau,
  lieu: "distance",
  bloque_agenda: false,
  note: "",
});

test("valeur : journée = 1, demi-journée = 0,5", () => {
  assert.equal(valeurCreneau("jour"), 1);
  assert.equal(valeurCreneau("matin"), 0.5);
  assert.equal(valeurCreneau("apres_midi"), 0.5);
});

test("week-ends détectés (2026-11-28 = samedi, 2026-11-30 = lundi)", () => {
  assert.equal(estWeekend("2026-11-28"), true);
  assert.equal(estWeekend("2026-11-29"), true);
  assert.equal(estWeekend("2026-11-30"), false);
});

test("ajout de jours sans décalage de fuseau", () => {
  assert.equal(ajouterJours("2026-12-31", 1), "2027-01-01");
  assert.equal(ajouterJours("2026-03-01", -1), "2026-02-28");
});

test("un jour entier exclut tout autre créneau à la même date", () => {
  const entrees = [entree("a", "2026-12-07", "jour")];
  assert.ok(conflitCreneau(entrees, "2026-12-07", "matin"));
  assert.ok(conflitCreneau(entrees, "2026-12-07", "apres_midi"));
  assert.ok(conflitCreneau(entrees, "2026-12-07", "jour"));
});

test("matin et après-midi peuvent appartenir à deux projets différents", () => {
  const entrees = [entree("a", "2026-12-07", "matin", "p1")];
  assert.equal(conflitCreneau(entrees, "2026-12-07", "apres_midi"), null);
  assert.ok(conflitCreneau(entrees, "2026-12-07", "matin"));
});

test("un jour entier ne conflit pas avec le jour suivant", () => {
  const entrees = [entree("a", "2026-12-07", "jour")];
  assert.equal(conflitCreneau(entrees, "2026-12-08", "jour"), null);
});

test("modification : l'entrée elle-même n'est pas un conflit", () => {
  const entrees = [entree("a", "2026-12-07", "matin")];
  assert.equal(conflitCreneau(entrees, "2026-12-07", "matin", "a"), null);
});

test("plage : les week-ends sont sautés et les créneaux pris comptés comme ignorés", () => {
  // Lundi 30 nov → vendredi 4 déc : 5 jours ouvrés. Lundi 30 déjà pris.
  const entrees = [entree("a", "2026-11-30", "jour")];
  const { ajoutees, ignorees } = planifierPlage(entrees, "2026-11-28", "2026-12-06", "jour");
  assert.deepEqual(ajoutees, ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"]);
  assert.equal(ignorees, 1);
});

test("congés : détection d'une date couverte", () => {
  const conges: Conge[] = [{ id: "c", type: "conges", date_debut: "2026-12-21", date_fin: "2026-12-23", libelle: "" }];
  assert.equal(estEnConge(conges, "2026-12-22"), true);
  assert.equal(estEnConge(conges, "2026-12-24"), false);
});

test("stats : consacrés incluent les week-ends, libres les excluent", () => {
  // Période : lun 7 → dim 13 déc. 2026, aujourd'hui = lun 7 déc.
  const entrees = [
    entree("a", "2026-12-07", "jour"), // lun, 1 j
    entree("b", "2026-12-12", "matin"), // sam, 0,5 j
  ];
  const s = statsPeriode(entrees, [], "2026-12-07", "2026-12-13", "2026-12-07");
  assert.equal(s.consacres, 1.5);
  assert.equal(s.consacresAVenir, 0.5);
  // Jours ouvrés à partir d'aujourd'hui : lun→ven = 5 ; moins le lundi pris (1) = 4
  assert.equal(s.libres, 4);
});

test("stats : les congés retirent des jours libres et sont comptés à part", () => {
  const conges: Conge[] = [{ id: "c", type: "conges", date_debut: "2026-12-09", date_fin: "2026-12-10", libelle: "" }];
  const s = statsPeriode([], conges, "2026-12-07", "2026-12-13", "2026-12-07");
  assert.equal(s.congesJours, 2);
  // Ouvrés 7, 8, 9, 10, 11 ; congés le 9 et le 10 ; libres = 7, 8, 11
  assert.equal(s.libres, 3);
});

test("stats : aucun libre avant aujourd'hui", () => {
  const s = statsPeriode([], [], "2026-11-30", "2026-12-04", "2026-12-04");
  assert.equal(s.libres, 1); // seul vendredi 4 est à partir d'aujourd'hui
});

test("formatage français : 17,5 j", () => {
  assert.equal(formatJours(17.5), "17,5 j");
  assert.equal(formatJours(1), "1 j");
  assert.equal(formatJours(0.5), "0,5 j");
});

test("lundi de la semaine : 2026-12-06 (dimanche) → 2026-11-30", () => {
  assert.equal(lundiDe("2026-12-06"), "2026-11-30");
  assert.equal(lundiDe("2026-11-30"), "2026-11-30");
});

test("bornes du mois, y compris février bissextile", () => {
  assert.deepEqual(bornesMois("2026-12-15"), { debut: "2026-12-01", fin: "2026-12-31" });
  assert.deepEqual(bornesMois("2028-02-10"), { debut: "2028-02-01", fin: "2028-02-29" });
});

test("grille du mois : semaines complètes lun→dim contenant tout le mois", () => {
  const grille = grilleMois("2026-12-15");
  assert.ok(grille.every((s) => s.length === 7));
  assert.equal(grille[0][0], "2026-11-30"); // lundi
  assert.equal(grille[grille.length - 1][6], "2027-01-03"); // dimanche
  const tous = grille.flat();
  assert.ok(tous.includes("2026-12-01") && tous.includes("2026-12-31"));
});

test("trimestre glissant : trois mois à partir du mois courant", () => {
  const t = bornesTrimestre("2026-10-15");
  assert.deepEqual(t.mois, ["2026-10-01", "2026-11-01", "2026-12-01"]);
  assert.equal(t.debut, "2026-10-01");
  assert.equal(t.fin, "2026-12-31");
  assert.equal(t.libelle, "octobre – décembre 2026");
});

test("trimestre glissant : un mois de plus fait glisser la fenêtre, et l'année change", () => {
  const t = bornesTrimestre("2026-12-15");
  assert.deepEqual(t.mois, ["2026-12-01", "2027-01-01", "2027-02-01"]);
  assert.equal(t.fin, "2027-02-28");
  assert.equal(t.libelle, "décembre 2026 – février 2027");
});

test("règle de blocage : présentiel toujours, distance seulement si coché", () => {
  assert.equal(doitBloquer({ lieu: "presentiel", bloque_agenda: false }), true);
  assert.equal(doitBloquer({ lieu: "distance", bloque_agenda: true }), true);
  assert.equal(doitBloquer({ lieu: "distance", bloque_agenda: false }), false);
});

test("événement Google : journée entière, ou demi-journée à Paris sans la note", () => {
  const jour = corpsEvenement({ date: "2026-12-07", creneau: "jour", lieu: "presentiel" }, "Suriia");
  assert.deepEqual(jour.start, { date: "2026-12-07" });
  assert.deepEqual(jour.end, { date: "2026-12-08" });
  assert.equal(jour.summary, "Occupé · Suriia");
  const matin = corpsEvenement({ date: "2026-12-07", creneau: "matin", lieu: "distance" }, "Suriia");
  assert.deepEqual(matin.start, { dateTime: "2026-12-07T09:00:00", timeZone: "Europe/Paris" });
  assert.deepEqual(matin.end, { dateTime: "2026-12-07T13:00:00", timeZone: "Europe/Paris" });
  assert.ok(!JSON.stringify(matin).includes("note"));
});

test("événement Google d'un congé : journées entières, sans libellé privé", () => {
  const corps = corpsEvenementConge({ type: "conges", date_debut: "2026-12-21", date_fin: "2026-12-23" });
  assert.equal(corps.summary, "Congés");
  assert.deepEqual(corps.start, { date: "2026-12-21" });
  assert.deepEqual(corps.end, { date: "2026-12-24" });
  assert.equal(corpsEvenementConge({ type: "indisponible", date_debut: "2026-12-21", date_fin: "2026-12-21" }).summary, "Indisponible");
});

// ── Jours à placer ──
const ligne = (projet: string, mois: string, jours: number) => ({ engagement_id: `e-${projet}`, projet_id: projet, mois, jours });

test("reste par mois : prévus − posés, plancher à 0, demi-journées comptées", () => {
  const lignes = [ligne("p1", "2027-01-01", 3)];
  const entrees = [entree("a", "2027-01-05", "matin", "p1"), entree("b", "2027-01-06", "matin", "p1")];
  const r = restesDuMois(lignes, entrees, "2027-01-01", "2026-12-01");
  assert.equal(r[0].poses, 1);
  assert.equal(r[0].reste, 2);
  const trop = restesDuMois([ligne("p1", "2027-01-01", 0.5)], [entree("a", "2027-01-05", "jour", "p1")], "2027-01-01", "2026-12-01");
  assert.equal(trop[0].reste, 0);
});

test("mois entièrement passés ignorés : ni reste, ni déduction", () => {
  const lignes = [ligne("p1", "2026-11-01", 5)];
  assert.deepEqual(restesDuMois(lignes, [], "2026-11-01", "2026-12-02"), []);
  assert.equal(resteSurMois(lignes, [], ["2026-11-01"], "2026-12-02"), 0);
});

test("le mois en cours compte en entier (aujourd'hui dans le mois)", () => {
  const r = restesDuMois([ligne("p1", "2026-12-01", 4)], [], "2026-12-01", "2026-12-15");
  assert.equal(r[0].reste, 4);
});

test("jours libres peuvent devenir négatifs", () => {
  assert.equal(soldeLibres(2, 5), -3);
  assert.equal(soldeLibres(10, 4), 6);
});

test("répartition équitable au pas de 0,5 : 40 j sur 6 mois", () => {
  const v = repartitionEquitable(40, 6);
  assert.deepEqual(v, [7, 7, 6.5, 6.5, 6.5, 6.5]);
  assert.equal(v.reduce((s, x) => s + x, 0), 40);
  assert.deepEqual(repartitionEquitable(3, 2), [1.5, 1.5]);
});

test("chevauchement de plages de mois détecté (bornes incluses)", () => {
  assert.equal(plagesSeChevauchent({ debut: "2027-01-01", fin: "2027-03-01" }, { debut: "2027-03-01", fin: "2027-05-01" }), true);
  assert.equal(plagesSeChevauchent({ debut: "2027-01-01", fin: "2027-02-01" }, { debut: "2027-03-01", fin: "2027-05-01" }), false);
});

test("validation de répartition : pas de 0,5, pas de négatif, au moins 1 jour", () => {
  assert.equal(repartitionValide([1, 0.5]), null);
  assert.ok(repartitionValide([0.3]));
  assert.ok(repartitionValide([-1, 2]));
  assert.ok(repartitionValide([0, 0]));
});

test("premier jour libre du mois : saute week-ends, réservations et congés", () => {
  // 2027-01-01 vendredi réservé, 02-03 week-end, 04 lundi réservé, 05 mardi congé, 06 mercredi libre
  const entrees = [entree("a", "2027-01-01", "jour", "p1"), entree("b", "2027-01-04", "jour", "p1")];
  const conges = [{ id: "c", type: "conges" as const, date_debut: "2027-01-05", date_fin: "2027-01-05", libelle: "" }];
  assert.equal(premierJourLibreDuMois("2027-01-01", "2026-12-01", entrees, conges), "2027-01-06");
  // À partir d'aujourd'hui : 8 janvier 2027 est un vendredi libre
  assert.equal(premierJourLibreDuMois("2027-01-01", "2027-01-08", [], []), "2027-01-08");
});
