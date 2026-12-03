import type { Projet, Tache } from "@/types/taches";

export interface NotificationProjet {
  id: string;
  titre: string;
  corps: string;
  dateDebutProjet: string | null;
  dateFinProjet: string | null;
  numeroJour: number | null;
  tachesAffichees: string[];
}

function differenceEnJours(debut: string, fin: string): number {
  const [anneeDebut, moisDebut, jourDebut] = debut.split("-").map(Number);
  const [anneeFin, moisFin, jourFin] = fin.split("-").map(Number);

  const dateDebut = Date.UTC(anneeDebut, moisDebut - 1, jourDebut);
  const dateFin = Date.UTC(anneeFin, moisFin - 1, jourFin);

  return Math.floor((dateFin - dateDebut) / 86_400_000);
}

function estPrevueAujourdHui(tache: Tache, aujourdHui: string): boolean {
  if (tache.statut === "TERMINE") return false;
  if (!tache.date_debut) return false;
  if (tache.date_debut > aujourdHui) return false;

  if (tache.date_fin && tache.date_fin < aujourdHui) return false;

  return true;
}

function contientUneTacheActive(
  tache: Tache,
  toutesLesTaches: Tache[],
  aujourdHui: string,
): boolean {
  if (tache.statut === "TERMINE") return false;

  if (estPrevueAujourdHui(tache, aujourdHui)) {
    return true;
  }

  const enfants = toutesLesTaches.filter(
    (enfant) => enfant.parent_id === tache.id,
  );

  return enfants.some((enfant) =>
    contientUneTacheActive(enfant, toutesLesTaches, aujourdHui),
  );
}

export function preparerNotificationsQuotidiennes(
  projets: Projet[],
  toutesLesTaches: Tache[],
  aujourdHui: string,
): NotificationProjet[] {
  const notifications: NotificationProjet[] = [];

  for (const projet of projets) {
    if (projet.est_archive) continue;

    const tachesProjet = toutesLesTaches.filter(
      (tache) => tache.projet_id === projet.id,
    );

    const tachesPrincipales = tachesProjet.filter(
      (tache) => tache.parent_id === null,
    );

    const tachesDuJour = tachesPrincipales.filter((tache) =>
      contientUneTacheActive(tache, tachesProjet, aujourdHui),
    );

    // Aucun rappel si aucune tâche principale n'est concernée.
    if (tachesDuJour.length === 0) continue;

    const datesDebut = tachesProjet
      .map((tache) => tache.date_debut)
      .filter((date): date is string => date !== null);

    const datesFin = tachesProjet
      .map((tache) => tache.date_fin)
      .filter((date): date is string => date !== null);

    const dateDebutProjet = datesDebut.length
      ? [...datesDebut].sort()[0]
      : null;

    const dateFinProjet = datesFin.length
      ? [...datesFin].sort().reverse()[0]
      : null;

    const dateFinDepassee =
      dateFinProjet !== null && aujourdHui > dateFinProjet;

    const numeroJour = dateFinDepassee
      ? null
      : dateDebutProjet
        ? differenceEnJours(dateDebutProjet, aujourdHui) + 1
        : null;

    let progression = "Progression non datée";

    if (dateFinDepassee) {
      progression = "Date de fin prévue dépassée";
    } else if (numeroJour !== null) {
      if (dateFinProjet === aujourdHui) {
        progression = "Dernier jour du projet";
      } else {
        progression =
          numeroJour === 1
            ? "1er jour du projet"
            : `${numeroJour}e jour du projet`;
      }
    }
    const titresTaches = tachesDuJour.map((tache) => tache.titre);

    notifications.push({
      id: `rappel-projet-${projet.id}`,
      titre: projet.nom,
      corps: `${progression}\nTâches du jour :\n${titresTaches
        .map((titre) => `• ${titre}`)
        .join("\n")}`,
      dateDebutProjet,
      dateFinProjet,
      numeroJour,
      tachesAffichees: titresTaches,
    });
  }

  return notifications;
}
