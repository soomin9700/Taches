import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import type { RappelTache, Tache } from "@/types/taches";

const TYPE_RAPPEL = "rappel-tache";

/**
 * Vérifie que l'application fonctionne sur Android natif.
 */
function estAndroid(): boolean {
  return (
    Capacitor.isNativePlatform() &&
    Capacitor.getPlatform() === "android"
  );
}

/**
 * Vérifie les autorisations nécessaires :
 * - affichage des notifications ;
 * - alarmes exactes Android.
 *
 * Si une autorisation est refusée, on arrête le processus.
 */
export async function verifierAutorisationsRappel(): Promise<void> {
  if (!estAndroid()) {
    throw new Error(
      "Les rappels locaux sont prévus ici pour Android.",
    );
  }

  // Autorisation d'afficher les notifications
  let affichage = await LocalNotifications.checkPermissions();

  if (affichage.display !== "granted") {
    affichage = await LocalNotifications.requestPermissions();
  }

  if (affichage.display !== "granted") {
    throw new Error(
      "Autorisation d'affichage des notifications refusée.",
    );
  }

  // Autorisation des alarmes exactes
  let exact =
    await LocalNotifications.checkExactNotificationSetting();

  if (exact.exact_alarm !== "granted") {
    await LocalNotifications.changeExactNotificationSetting();

    exact =
      await LocalNotifications.checkExactNotificationSetting();
  }

  if (exact.exact_alarm !== "granted") {
    throw new Error(
      "Autorisation des alarmes exactes refusée. Aucun rappel n'a été programmé.",
    );
  }
}

/**
 * Convertit une date et une heure en Date locale.
 * Refuse les dates invalides et les dates passées.
 */
function convertirDateLocale(rappel: RappelTache): Date {
  if (!rappel.date || !rappel.heure) {
    throw new Error(
      "La date et l'heure du rappel sont obligatoires.",
    );
  }

  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(rappel.date) ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(rappel.heure)
  ) {
    throw new Error("Date ou heure du rappel invalide.");
  }

  const [annee, mois, jour] = rappel.date
    .split("-")
    .map(Number);

  const [heure, minute] = rappel.heure
    .split(":")
    .map(Number);

  const date = new Date(
    annee,
    mois - 1,
    jour,
    heure,
    minute,
    0,
    0,
  );

  // Vérification de la validité du jour, mois et année
  if (
    date.getFullYear() !== annee ||
    date.getMonth() !== mois - 1 ||
    date.getDate() !== jour
  ) {
    throw new Error("La date du rappel n'existe pas.");
  }

  if (date.getTime() <= Date.now()) {
    throw new Error(
      "La date du rappel doit être dans le futur.",
    );
  }

  return date;
}

/**
 * Génère un identifiant numérique stable pour une tâche.
 */
function calculerIdNotification(
  userId: string,
  taskId: string,
): number {
  const texte = `${userId}:${taskId}`;

  let hash = 2166136261;

  for (let i = 0; i < texte.length; i++) {
    hash ^= texte.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  return (hash >>> 0) & 0x7fffffff || 1;
}

/**
 * Vérifie qu'une notification appartient bien
 * à un rappel de cette tâche et de cet utilisateur.
 */
function estRappelDeTache(
  extra: any,
  userId: string,
  taskId: string,
): boolean {
  return (
    extra?.type === TYPE_RAPPEL &&
    extra?.userId === userId &&
    extra?.taskId === taskId
  );
}

/**
 * Annule le rappel d'une tâche précise.
 */
export async function annulerRappelTache(
  userId: string,
  taskId: string,
): Promise<void> {
  const pending = await LocalNotifications.getPending();

  const notifications = pending.notifications
    .filter((notification) =>
      estRappelDeTache(
        notification.extra,
        userId,
        taskId,
      ),
    )
    .map((notification) => ({
      id: notification.id,
    }));

  if (notifications.length > 0) {
    await LocalNotifications.cancel({
      notifications,
    });
  }
}

/**
 * Programme ou remplace le rappel d'une tâche.
 *
 * La programmation est strictement exacte :
 * aucune notification approximative n'est acceptée.
 */
export async function programmerRappelTache(
  userId: string,
  taskId: string,
  titre: string,
  rappel: RappelTache,
): Promise<void> {
  const date = convertirDateLocale(rappel);

  await verifierAutorisationsRappel();

  const pending = await LocalNotifications.getPending();

  // Récupération de l'ancien rappel de cette tâche
  const anciennes = pending.notifications.filter(
    (notification) =>
      estRappelDeTache(
        notification.extra,
        userId,
        taskId,
      ),
  );

  let id =
    anciennes[0]?.id ??
    calculerIdNotification(userId, taskId);

  // Évite de réutiliser l'identifiant d'une autre notification
  const idsUtilises = new Set(
    pending.notifications
      .filter(
        (notification) =>
          !estRappelDeTache(
            notification.extra,
            userId,
            taskId,
          ),
      )
      .map((notification) => notification.id),
  );

  while (idsUtilises.has(id)) {
    id = id >= 2147483647 ? 1 : id + 1;
  }

  // Supprime l'ancien rappel avant de programmer le nouveau
  await annulerRappelTache(userId, taskId);

  try {
    const resultat = await LocalNotifications.schedule({
      notifications: [
        {
          id,
          title: "Rappel de tâche",
          body: `C'est le moment : ${titre}`,
          schedule: {
            at: date,
            allowWhileIdle: true,
          },
          isExactNotification: true,
          isExactMandatory: true,
          extra: {
            type: TYPE_RAPPEL,
            userId,
            taskId,
          },
        },
      ],
    });

    // Une programmation avec avertissement n'est pas acceptée
    if (resultat.warning) {
      await LocalNotifications.cancel({
        notifications: [{ id }],
      });

      throw new Error(
        `Le rappel exact n'a pas été garanti : ${resultat.warning.message}`,
      );
    }
  } catch (error) {
    // Évite de laisser une notification partiellement programmée
    try {
      await LocalNotifications.cancel({
        notifications: [{ id }],
      });
    } catch {
      // On conserve l'erreur initiale
    }

    throw error;
  }
}

/**
 * Retourne la date du rappel si elle est valide et future.
 * Sinon, retourne null.
 */
function obtenirDateRappelFuture(
  rappel: RappelTache,
): Date | null {
  if (!rappel.date || !rappel.heure) {
    return null;
  }

  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(rappel.date) ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(rappel.heure)
  ) {
    return null;
  }

  const [annee, mois, jour] = rappel.date
    .split("-")
    .map(Number);

  const [heure, minute] = rappel.heure
    .split(":")
    .map(Number);

  const date = new Date(
    annee,
    mois - 1,
    jour,
    heure,
    minute,
    0,
    0,
  );

  if (
    date.getFullYear() !== annee ||
    date.getMonth() !== mois - 1 ||
    date.getDate() !== jour
  ) {
    return null;
  }

  if (date.getTime() <= Date.now()) {
    return null;
  }

  return date;
}

/**
 * Synchronise les rappels locaux avec les tâches Firestore.
 *
 * - Supprime les rappels devenus inutiles.
 * - Conserve les rappels déjà correctement programmés.
 * - Programme les rappels manquants.
 * - Remplace les rappels dont la date ou l'heure a changé.
 */
export async function reconcilierRappelsTaches(
  userId: string,
  taches: Tache[],
  estTerminee: (tache: Tache) => boolean,
): Promise<void> {
  if (!estAndroid()) {
    return;
  }

  const pending = await LocalNotifications.getPending();

  // Notifications appartenant aux rappels de cet utilisateur
  const rappelsExistants = pending.notifications.filter(
    (notification) =>
      notification.extra?.type === TYPE_RAPPEL &&
      notification.extra?.userId === userId,
  );

  // Construction de la liste des rappels attendus
  const rappelsAttendus = new Map<
    string,
    { tache: Tache; date: Date }
  >();

  for (const tache of taches) {
    if (
      !tache.rappel ||
      !tache.rappel.actif ||
      estTerminee(tache)
    ) {
      continue;
    }

    const date = obtenirDateRappelFuture(tache.rappel);

    if (!date) {
      continue;
    }

    rappelsAttendus.set(tache.id, {
      tache,
      date,
    });
  }

  const notificationsAAnnuler: { id: number }[] = [];
  const tachesDejaConservees = new Set<string>();

  // Comparaison des notifications existantes avec Firestore
  for (const notification of rappelsExistants) {
    const taskId = notification.extra?.taskId;

    const rappelAttendu = rappelsAttendus.get(taskId);

    const dateProgramme = notification.schedule?.at;

    const timestampProgramme =
      dateProgramme instanceof Date
        ? dateProgramme.getTime()
        : NaN;

    const dateAttendue = rappelAttendu?.date.getTime();

    const dateIdentique =
      dateAttendue !== undefined &&
      timestampProgramme === dateAttendue;

    if (
      rappelAttendu &&
      dateIdentique &&
      !tachesDejaConservees.has(taskId)
    ) {
      // Le rappel est déjà correctement programmé
      tachesDejaConservees.add(taskId);
    } else {
      // Rappel inutile, modifié ou en doublon
      notificationsAAnnuler.push({
        id: notification.id,
      });
    }
  }

  // Annulation des anciens rappels inutiles
  if (notificationsAAnnuler.length > 0) {
    await LocalNotifications.cancel({
      notifications: notificationsAAnnuler,
    });
  }

  // Programmation des rappels manquants
  for (const [taskId, rappel] of rappelsAttendus) {
    if (tachesDejaConservees.has(taskId)) {
      continue;
    }

    await programmerRappelTache(
      userId,
      taskId,
      rappel.tache.titre,
      rappel.tache.rappel!,
    );
  }
}
