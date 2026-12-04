import { computed, ref, watch, type MaybeRefOrGetter, toValue } from "vue";
import { Capacitor } from "@capacitor/core";
import type { FichierJoint, Tache } from "@/types/taches";
import { useTachesInjecte } from "@/composables/useTaches";
import { verifierAutorisationsRappel } from "@/services/notificationScheduler";

export function useTachesNoeud(tacheSource: MaybeRefOrGetter<Tache>) {
  const store = useTachesInjecte();
  const tache = computed(() => toValue(tacheSource));

  const rappelModalOuvert = ref(false);
  const piecesModalOuvert = ref(false);
  const ouvert = ref(true);
  const detailsOuverts = ref(false);
  const ajoutVisible = ref(false);
  const nouveauTitre = ref("");
  const nouvelleDuree = ref(30);
  const nouvelleDebut = ref("");
  const nouvelleFin = ref("");

  const obtenirDateAujourdhui = () => {
    const maintenant = new Date();
    const annee = maintenant.getFullYear();
    const mois = String(maintenant.getMonth() + 1).padStart(2, "0");
    const jour = String(maintenant.getDate()).padStart(2, "0");
    return `${annee}-${mois}-${jour}`;
  };

  const obtenirHeureInitiale = () => {
    const maintenant = new Date();
    maintenant.setMinutes(maintenant.getMinutes() + 5);
    maintenant.setSeconds(0, 0);

    const heures = String(maintenant.getHours()).padStart(2, "0");
    const minutes = String(maintenant.getMinutes()).padStart(2, "0");
    return `${heures}:${minutes}`;
  };

  const rappelActif = ref(!!tache.value.rappel);
  const rappelDate = ref(tache.value.rappel?.date || obtenirDateAujourdhui());
  const rappelHeure = ref(tache.value.rappel?.heure || obtenirHeureInitiale());
  const rappelEnregistrement = ref(false);
  const erreurRappel = ref("");
  const succesRappel = ref("");

  watch(
    () => tache.value.rappel,
    (rappel) => {
      rappelActif.value = !!rappel;
      rappelDate.value = rappel?.date || obtenirDateAujourdhui();
      rappelHeure.value = rappel?.heure || obtenirHeureInitiale();
    },
    { deep: true },
  );

  const dateMinimum = computed(() => obtenirDateAujourdhui());
  const heureMinimum = computed(() =>
    rappelDate.value === obtenirDateAujourdhui()
      ? obtenirHeureInitiale()
      : "00:00",
  );

  const enfants = computed(() => store.value?.getEnfants(tache.value.id) ?? []);
  const estFeuille = computed(() => enfants.value.length === 0);
  const avancement = computed(
    () => store.value?.getAvancement(tache.value) ?? tache.value.avancement,
  );
  const dureeEstimee = computed(
    () => store.value?.getDureeEstimee(tache.value) ?? tache.value.duree_estimee_min,
  );
  const tempsPasse = computed(
    () => store.value?.getTempsPasse(tache.value) ?? tache.value.temps_passe_min,
  );
  const plageDates = computed(
    () =>
      store.value?.getPlageDates(tache.value) ?? {
        debut: tache.value.date_debut,
        fin: tache.value.date_fin,
      },
  );
  const chronoEnCours = computed(() => store.value?.chronoActifId === tache.value.id);
  const termine = computed(() => avancement.value === 100);
  const depasse = computed(
    () => dureeEstimee.value > 0 && tempsPasse.value > dureeEstimee.value,
  );

  const enregistrerRappel = async () => {
    erreurRappel.value = "";
    succesRappel.value = "";
    if (!store.value) return;

    rappelEnregistrement.value = true;

    try {
      if (!rappelActif.value) {
        await store.value.modifierTache(tache.value.id, { rappel: null });
        succesRappel.value = "Rappel désactivé.";
        return;
      }

      if (!rappelDate.value || !rappelHeure.value) {
        throw new Error("Choisis une date et une heure.");
      }

      const dateChoisie = new Date(`${rappelDate.value}T${rappelHeure.value}:00`);
      if (Number.isNaN(dateChoisie.getTime()) || dateChoisie.getTime() <= Date.now()) {
        throw new Error("Le rappel doit être programmé dans le futur.");
      }

      if (Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android") {
        await verifierAutorisationsRappel();
      }

      await store.value.modifierTache(tache.value.id, {
        rappel: {
          actif: true,
          date: rappelDate.value,
          heure: rappelHeure.value,
        },
      });

      succesRappel.value = "Rappel enregistré avec succès.";
    } catch (erreur) {
      erreurRappel.value =
        erreur instanceof Error
          ? erreur.message
          : "Impossible d’enregistrer le rappel.";
    } finally {
      rappelEnregistrement.value = false;
    }
  };

  const soumettreEnfant = async () => {
    if (!nouveauTitre.value.trim()) return;

    await store.value?.ajouterTache({
      projet_id: tache.value.projet_id,
      parent_id: tache.value.id,
      titre: nouveauTitre.value.trim(),
      date_debut: nouvelleDebut.value || null,
      date_fin: nouvelleFin.value || null,
      duree_estimee_min: Number(nouvelleDuree.value) || 0,
      temps_passe_min: 0,
      avancement: 0,
      statut: "A_FAIRE",
    });

    nouveauTitre.value = "";
    nouvelleDuree.value = 30;
    nouvelleDebut.value = "";
    nouvelleFin.value = "";
    ajoutVisible.value = false;
    ouvert.value = true;
  };

  const changerAvancementManuel = async (val: number) => {
    const v = Math.min(100, Math.max(0, val));
    await store.value?.modifierTache(tache.value.id, {
      avancement: v,
      statut: v === 100 ? "TERMINE" : v > 0 ? "EN_COURS" : "A_FAIRE",
    });
  };

  const ajouterTempsRapide = async (minutes: number) => {
    const nouveauTemps = (tache.value.temps_passe_min || 0) + minutes;
    const nouvelAvancement =
      tache.value.duree_estimee_min > 0
        ? Math.min(
            100,
            Math.round((nouveauTemps / tache.value.duree_estimee_min) * 100),
          )
        : tache.value.avancement;

    await store.value?.modifierTache(tache.value.id, {
      temps_passe_min: nouveauTemps,
      avancement: nouvelAvancement,
      statut: nouvelAvancement === 100 ? "TERMINE" : "EN_COURS",
    });
  };

  const modifierFichiers = async (fichiers: FichierJoint[]) => {
    await store.value?.modifierTache(tache.value.id, { fichiers });
  };

  return {
    store,
    rappelModalOuvert,
    piecesModalOuvert,
    ouvert,
    detailsOuverts,
    ajoutVisible,
    nouveauTitre,
    nouvelleDuree,
    nouvelleDebut,
    nouvelleFin,
    rappelActif,
    rappelDate,
    rappelHeure,
    rappelEnregistrement,
    erreurRappel,
    succesRappel,
    dateMinimum,
    heureMinimum,
    enfants,
    estFeuille,
    avancement,
    dureeEstimee,
    tempsPasse,
    plageDates,
    chronoEnCours,
    termine,
    depasse,
    enregistrerRappel,
    soumettreEnfant,
    changerAvancementManuel,
    ajouterTempsRapide,
    modifierFichiers,
  };
}
