<script setup lang="ts">
import { computed, ref, nextTick } from "vue";
import { useRouter } from "vue-router";
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonFab,
  IonFabButton,
  IonIcon,
  IonModal,
  IonButton,
  IonButtons,
  IonInput,
  IonRefresher,
  IonRefresherContent,
} from "@ionic/vue";
import type { RefresherCustomEvent } from "@ionic/vue";
import { add, folderOutline, attachOutline, archiveOutline, refreshOutline } from "ionicons/icons";
import { useProjetsInjecte } from "@/composables/useProjets";
import { useTachesInjecte } from "@/composables/useTaches";
import PieceJointes from "@/components/PieceJointes.vue";
import type { FichierJoint } from "@/types/taches";
import { useDeconnexion } from "@/composables/useDeconnexion";

const router = useRouter();
const deconnexion = useDeconnexion();
const projetsStoreRef = useProjetsInjecte();
const tachesStoreRef = useTachesInjecte();

const estConnecte = computed(() =>
  Boolean(projetsStoreRef.value && tachesStoreRef.value),
);

const ongletActif = ref<"actifs" | "archives">("actifs");

const tousLesProjets = computed(() => projetsStoreRef.value?.projets ?? []);
const projets = computed(() =>
  tousLesProjets.value.filter((projet) =>
    ongletActif.value === "actifs" ? !projet.est_archive : projet.est_archive
  ),
);

const ouvrirProjet = (id: string) => {
  router.push(`/tabs/projets/${id}`);
};

const formulaireOuvert = ref(false);
const nouveauProjetNom = ref("");
const champNom = ref<InstanceType<typeof IonInput> | null>(null);

const ouvrirFormulaire = () => {
  nouveauProjetNom.value = "";
  formulaireOuvert.value = true;
};

const fermerFormulaire = () => {
  formulaireOuvert.value = false;
};

const focusChampNom = async () => {
  await nextTick();
  try {
    await champNom.value?.$el.setFocus();
  } catch {
    // Focus facultatif.
  }
};

const creerProjet = async () => {
  const nom = nouveauProjetNom.value.trim();
  const store = projetsStoreRef.value;
  if (!store || !nom) return;

  const id = await store.ajouterProjet(nom);
  nouveauProjetNom.value = "";
  fermerFormulaire();
  if (id) ouvrirProjet(id);
};

const progressionProjet = (projetId: string) =>
  projetsStoreRef.value?.getStatsProjet(projetId).avancement ?? 0;

const nombreTaches = (projetId: string) =>
  projetsStoreRef.value?.getStatsProjet(projetId).nbTachesRacines ?? 0;

const styleProgression = (projetId: string) => {
  const valeur = Math.min(100, Math.max(0, progressionProjet(projetId)));
  return { "--progression": `${valeur}%` };
};

const archiverProjet = async (projetId: string) => {
  await projetsStoreRef.value?.archiverProjet(projetId, true);
};

const restaurerProjet = async (projetId: string) => {
  await projetsStoreRef.value?.archiverProjet(projetId, false);
};

const modifierFichiersProjet = async (projetId: string, fichiers: FichierJoint[]) => {
  await projetsStoreRef.value?.modifierProjet(projetId, { fichiers });
};

const projetPiecesId = ref<string | null>(null);

const projetPiecesActif = computed(() =>
  tousLesProjets.value.find((projet) => projet.id === projetPiecesId.value) ?? null
);

const ouvrirPiecesProjet = (projetId: string) => {
  projetPiecesId.value = projetId;
};

const rafraichir = async (event: RefresherCustomEvent) => {
  try {
    await Promise.all([
      projetsStoreRef.value?.rafraichir(),
      tachesStoreRef.value?.rafraichir(),
    ]);
  } catch (error) {
    console.error("Erreur lors du rafraîchissement :", error);
  } finally {
    await event.target.complete();
  }
};
</script>

<template>
  <ion-page>
    <ion-header class="entete-transparent">
      <ion-toolbar>
        <div class="titre-page">
          <ion-title>Projets</ion-title>
          <p>{{ projets.length }} projet{{ projets.length > 1 ? "s" : "" }}</p>
        </div>
        <ion-buttons slot="end">
          <ion-button v-if="estConnecte" fill="clear" size="small" @click="deconnexion">
            Déconnexion
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content :fullscreen="true" class="contenu-projets">
      <ion-refresher slot="fixed" @ionRefresh="rafraichir">
        <ion-refresher-content />
      </ion-refresher>

      <div v-if="estConnecte" class="onglets-projets">
        <button
          type="button"
          :class="{ actif: ongletActif === 'actifs' }"
          @click="ongletActif = 'actifs'"
        >
          Actifs
        </button>
        <button
          type="button"
          :class="{ actif: ongletActif === 'archives' }"
          @click="ongletActif = 'archives'"
        >
          Archivés
        </button>
      </div>

      <main v-if="estConnecte" class="liste-projets">
        <article
          v-for="projet in projets"
          :key="projet.id"
          class="carte-projet"
          @click="ouvrirProjet(projet.id)"
        >
          <div class="icone-projet">
            <ion-icon :icon="folderOutline" />
          </div>

          <div class="infos-projet">
            <strong>{{ projet.nom }}</strong>
            <span>{{ nombreTaches(projet.id) }} tâche{{ nombreTaches(projet.id) > 1 ? "s" : "" }}</span>

            <div class="barre-projet">
              <span :style="{ width: progressionProjet(projet.id) + '%' }"></span>
            </div>
          </div>

          <div class="progression-projet">
            <span>{{ progressionProjet(projet.id) }}%</span>
            <div class="actions-carte">
              <button
                type="button"
                class="action-projet action-pieces"
                :aria-label="`Pièces jointes de ${projet.nom}`"
                @click.stop="ouvrirPiecesProjet(projet.id)"
              >
                <ion-icon :icon="attachOutline" />
              </button>
              <button
                v-if="ongletActif === 'actifs'"
                type="button"
                class="action-projet"
                :aria-label="`Archiver ${projet.nom}`"
                @click.stop="archiverProjet(projet.id)"
              >
                <ion-icon :icon="archiveOutline" />
              </button>
              <button
                v-else
                type="button"
                class="action-projet"
                :aria-label="`Restaurer ${projet.nom}`"
                @click.stop="restaurerProjet(projet.id)"
              >
                <ion-icon :icon="refreshOutline" />
              </button>
            </div>
          </div>
        </article>

        <p v-if="!projets.length" class="aucun-projet">
          Aucun projet pour le moment.
        </p>
      </main>

      <ion-fab v-if="estConnecte" slot="fixed" vertical="bottom" horizontal="end">
        <ion-fab-button aria-label="Ajouter un projet" @click="ouvrirFormulaire">
          <ion-icon :icon="add" />
        </ion-fab-button>
      </ion-fab>

      <ion-modal
        :is-open="formulaireOuvert"
        :initial-breakpoint="0.4"
        :breakpoints="[0, 0.4, 0.7]"
        @didPresent="focusChampNom"
        @didDismiss="fermerFormulaire"
      >
        <ion-header>
          <ion-toolbar>
            <ion-title>Nouveau projet</ion-title>
            <ion-buttons slot="end">
              <ion-button @click="fermerFormulaire">Annuler</ion-button>
            </ion-buttons>
          </ion-toolbar>
        </ion-header>

        <ion-content class="ion-padding">
          <form class="form-nouveau-projet" @submit.prevent="creerProjet">
            <ion-input
              ref="champNom"
              v-model="nouveauProjetNom"
              label="Nom du projet"
              label-placement="stacked"
              fill="outline"
              placeholder="Ex. Refonte du site"
              clear-input
              :maxlength="80"
            />
            <ion-button
              expand="block"
              type="submit"
              :disabled="!nouveauProjetNom.trim()"
            >
              Créer le projet
            </ion-button>
          </form>
        </ion-content>
      </ion-modal>

      <ion-modal
        v-if="projetPiecesActif"
        :is-open="Boolean(projetPiecesId)"
        @didDismiss="projetPiecesId = null"
        class="modal-pieces-projet"
      >
        <ion-header>
          <ion-toolbar>
            <ion-title>Pièces jointes - {{ projetPiecesActif.nom }}</ion-title>
            <ion-buttons slot="end">
              <ion-button
                @click="projetPiecesId = null"
                aria-label="Fermer"
              >
                Fermer
              </ion-button>
            </ion-buttons>
          </ion-toolbar>
        </ion-header>

        <ion-content class="ion-padding">
          <PieceJointes
            :fichiers="projetPiecesActif.fichiers"
            @modifier="modifierFichiersProjet(projetPiecesActif.id, $event)"
          />
        </ion-content>
      </ion-modal>
    </ion-content>
  </ion-page>
</template>

<style scoped>
.entete-transparent ion-toolbar {
  --background: transparent;
  --border-width: 0;
  min-height: 78px;
}

.titre-page {
  padding-left: 16px;
}

.titre-page ion-title {
  --color: var(--text-principal);
  padding: 0;
  font-size: 1.05rem;
  text-align: left;
  font-weight: 750;
}

.titre-page p {
  margin: 2px 0 0;
  color: var(--text-doux);
  font-size: 0.78rem;
}

.contenu-projets {
  --padding-bottom: 100px;
}

.onglets-projets {
  display: flex;
  justify-content: center;
  gap: 8px;
  margin: 16px 0;
}

.onglets-projets button {
  flex: 1;
  padding: 10px 0;
  color: var(--text-doux);
  font-size: 0.82rem;
  border: 1px solid transparent;
  border-radius: 8px;
  background: var(--fond-carte);
  cursor: pointer;
}

.onglets-projets button.actif {
  color: var(--text-principal);
  font-weight: 600;
  border-color: var(--ion-color-primary);
  background: color-mix(in srgb, var(--ion-color-primary) 12%, var(--fond-carte));
}

.liste-projets {
  width: 100%;
  max-width: 900px;
  margin: 0 auto;
  padding: 8px 16px 20px;
}

.carte-projet {
  min-height: 82px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  margin-bottom: 10px;
  padding: 12px;
  border: 1px solid var(--bordure);
  border-radius: 12px;
  background: var(--fond-carte);
  box-shadow: var(--ombre-carte);
  cursor: pointer;
}

.icone-projet {
  width: 46px;
  height: 46px;
  flex: 0 0 46px;
  display: grid;
  place-items: center;
  border-radius: 11px;
  background: color-mix(in srgb, var(--ion-color-primary) 12%, var(--fond-carte));
  color: var(--ion-color-primary);
}

.icone-projet ion-icon {
  width: 24px;
  height: 24px;
}

.infos-projet {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.infos-projet strong {
  overflow: hidden;
  color: var(--text-principal);
  font-size: 0.92rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.infos-projet > span {
  color: var(--text-doux);
  font-size: 0.72rem;
}

.barre-projet {
  height: 5px;
  margin-top: 4px;
  overflow: hidden;
  border-radius: 99px;
  background: var(--surface-douce);
}

.barre-projet span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--ion-color-primary);
  transition: width 0.25s ease;
}

.progression-projet {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 9px;
  color: var(--text-doux);
  font-size: 0.72rem;
}

.actions-carte {
  display: flex;
  gap: 5px;
}

.action-pieces {
  background: var(--ion-color-primary);
}

.action-projet {
  all: unset;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: var(--ion-color-primary);
  color: var(--ion-color-primary-contrast);
  cursor: pointer;
  transition: background 0.2s ease;
}

.action-projet:hover {
  background: color-mix(in srgb, var(--ion-color-primary) 80%, #000000);
}

.aucun-projet {
  padding: 24px;
  color: var(--text-doux);
  text-align: center;
  font-size: 0.82rem;
}

.form-nouveau-projet {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.zone-pieces {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 8px;
  flex-basis: 100%;
}

.modal-pieces-projet {
  --ion-padding-top: 0;
  --ion-padding-bottom: 0;
}

@media (min-width: 700px) {
  .liste-projets { padding-inline: 28px; }
  .carte-projet { min-height: 88px; }
}
</style>
