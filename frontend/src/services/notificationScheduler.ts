import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import type { RappelTache, Tache } from "@/types/taches";

// export interface RappelTache {
//   date: string;  // YYYY-MM-DD
//   heure: string; // HH:mm
// }

const TYPE_RAPPEL = "rappel-tache";

function estAndroid(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android";
}

// Vérifie les deux autorisations nécessaires.
export async function verifierAutorisationsRappel(): Promise<void> {
  if (!estAndroid()) {
    throw new Error("Les rappels locaux sont prévus ici pour Android.");
  }

  // 1. Autorisation d'afficher les notifications.
  let affichage = await LocalNotifications.checkPermissions();

  if (affichage.display !== "granted") {
    affichage = await LocalNotifications.requestPermissions();
  }

  if (affichage.display !== "granted") {
    throw new Error("Autorisation d'affichage des notifications refusée.");
  }

  // 2. Autorisation des alarmes exactes.
  let exact = await LocalNotifications.checkExactNotificationSetting();

  if (exact.exact_alarm !== "granted") {
    await LocalNotifications.changeExactNotificationSetting();
    exact = await LocalNotifications.checkExactNotificationSetting();
  }

  if (exact.exact_alarm !== "granted") {
    throw new Error(
      "Autorisation des alarmes exactes refusée. Aucun rappel n'a été programmé.",
    );
  }
}

// Convertit la date et l'heure en date locale Android.
function convertirDateLocale(rappel: RappelTache): Date {
  if (!rappel.date || !rappel.heure) {
    throw new Error("La date et l'heure du rappel sont obligatoires.");
  }
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(rappel.date) ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(rappel.heure)
  ) {
    throw new Error("Date ou heure du rappel invalide.");
  }

  const [annee, mois, jour] = rappel.date.split("-").map(Number);
  const [heure, minute] = rappel.heure.split(":").map(Number);

  const date = new Date(annee, mois - 1, jour, heure, minute, 0, 0);

  if (
    date.getFullYear() !== annee ||
    date.getMonth() !== mois - 1 ||
    date.getDate() !== jour
  ) {
    throw new Error("La date du rappel n'existe pas.");
  }

  if (date.getTime() <= Date.now()) {
    throw new Error("La date du rappel doit être dans le futur.");
  }

  return date;
}

// Identifiant numérique stable, compatible avec Android.
function calculerIdNotification(userId: string, taskId: string): number {
  const texte = `${userId}:${taskId}`;
  let hash = 2166136261;

  for (let i = 0; i < texte.length; i++) {
    hash ^= texte.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  return (hash >>> 0) & 0x7fffffff || 1;
}

function estRappelDeTache(extra: any, userId: string, taskId: string): boolean {
  return (
    extra?.type === TYPE_RAPPEL &&
    extra?.userId === userId &&
    extra?.taskId === taskId
  );
}

// Annule uniquement les notifications appartenant à cette tâche.
export async function annulerRappelTache(
  userId: string,
  taskId: string,
): Promise<void> {
  const pending = await LocalNotifications.getPending();

  const notifications = pending.notifications
    .filter((n) => estRappelDeTache(n.extra, userId, taskId))
    .map((n) => ({ id: n.id }));

  if (notifications.length > 0) {
    await LocalNotifications.cancel({ notifications });
  }
}

// Programme ou remplace le rappel d'une tâche.
export async function programmerRappelTache(
  userId: string,
  taskId: string,
  titre: string,
  rappel: RappelTache,
): Promise<void> {
  const date = convertirDateLocale(rappel);

  await verifierAutorisationsRappel();

  const pending = await LocalNotifications.getPending();

  // Recherche les anciennes notifications de cette tâche.
  const anciennes = pending.notifications.filter((n) =>
    estRappelDeTache(n.extra, userId, taskId),
  );

  // Réutilise l'ancien ID lorsqu'il existe.
  let id = anciennes[0]?.id ?? calculerIdNotification(userId, taskId);

  // Évite d'écraser une notification appartenant à un autre élément.
  const idsUtilises = new Set(
    pending.notifications
      .filter((n) => !estRappelDeTache(n.extra, userId, taskId))
      .map((n) => n.id),
  );

  while (idsUtilises.has(id)) {
    id = id >= 2147483647 ? 1 : id + 1;
  }

  // Supprime les anciennes versions du rappel.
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

    // Sécurité supplémentaire contre un éventuel fallback approximatif.
    if (resultat.warning) {
      await LocalNotifications.cancel({
        notifications: [{ id }],
      });

      throw new Error(
        `Le rappel exact n'a pas été garanti : ${resultat.warning.message}`,
      );
    }
  } catch (error) {
    // Évite de laisser une notification partiellement programmée.
    try {
      await LocalNotifications.cancel({ notifications: [{ id }] });
    } catch {
      // Rien à annuler si la programmation a échoué.
    }

    throw error;
  }
}

// Vérifie qu'un rappel contient une date locale valide et future.
function obtenirDateRappelFuture(rappel: RappelTache): Date | null {
  if (!rappel.date || !rappel.heure) {
    return null;
  }
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(rappel.date) ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(rappel.heure)
  ) {
    return null;
  }

  const [annee, mois, jour] = rappel.date.split("-").map(Number);
  const [heure, minute] = rappel.heure.split(":").map(Number);

  const date = new Date(annee, mois - 1, jour, heure, minute, 0, 0);

  // Vérifie que la date existe réellement.
  if (
    date.getFullYear() !== annee ||
    date.getMonth() !== mois - 1 ||
    date.getDate() !== jour
  ) {
    return null;
  }

  // Un rappel passé ne doit pas être programmé.
  if (date.getTime() <= Date.now()) {
    return null;
  }

  return date;
}

// Synchronise les rappels Firestore avec les notifications Android.
export async function reconcilierRappelsTaches(
  userId: string,
  taches: Tache[],
  estTerminee: (tache: Tache) => boolean,
): Promise<void> {
  if (!estAndroid()) return;

  const pending = await LocalNotifications.getPending();

  // On ne récupère que les rappels appartenant à cet utilisateur.
  const rappelsExistants = pending.notifications.filter(
    (notification) =>
      notification.extra?.type === TYPE_RAPPEL &&
      notification.extra?.userId === userId,
  );

  // Prépare les rappels qui devraient réellement exister.
  const rappelsAttendus = new Map<string, { tache: Tache; date: Date }>();

  for (const tache of taches) {
    if (!tache.rappel || estTerminee(tache)) continue;

    const date = obtenirDateRappelFuture(tache.rappel);

    if (!date) continue;

    rappelsAttendus.set(tache.id, { tache, date });
  }

  // Identifie les notifications à conserver et celles à supprimer.
//   const idsAConserver = new Set<number>();
  const notificationsAAnnuler: { id: number }[] = [];
  const tachesDejaConservees = new Set<string>();

  for (const notification of rappelsExistants) {
    const taskId = notification.extra?.taskId;
    const rappelAttendu = rappelsAttendus.get(taskId);

    const dateProgramme = notification.schedule?.at;
    const timestampProgramme =
      dateProgramme instanceof Date ? dateProgramme.getTime() : NaN;

    const dateAttendue = rappelAttendu?.date.getTime();

    const dateIdentique =
      dateAttendue !== undefined && timestampProgramme === dateAttendue;

    // On conserve une seule notification si elle correspond exactement.
    if (rappelAttendu && dateIdentique && !tachesDejaConservees.has(taskId)) {
    //   idsAConserver.add(notification.id);
      tachesDejaConservees.add(taskId);
    } else {
      notificationsAAnnuler.push({ id: notification.id });
    }
  }

  // Supprime les rappels devenus inutiles ou modifiés.
  if (notificationsAAnnuler.length > 0) {
    await LocalNotifications.cancel({
      notifications: notificationsAAnnuler,
    });
  }

  // Programme uniquement les rappels manquants.
  for (const [taskId, rappel] of rappelsAttendus) {
    if (tachesDejaConservees.has(taskId)) continue;

    await programmerRappelTache(
      userId,
      taskId,
      rappel.tache.titre,
      rappel.tache.rappel!,
    );
  }
}
