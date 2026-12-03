<script setup lang="ts">
import { ref, computed, nextTick, onMounted, onUnmounted } from "vue";
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButton,
  IonButtons,
  IonInput,
  IonToast,
  IonFab,
  IonFabButton,
  IonIcon,
  IonModal,
} from "@ionic/vue";
import { add } from "ionicons/icons";
import { signInWithPopup, signInAnonymously, signOut } from "firebase/auth";
import { auth, googleProvider } from "@/services/firebase";
import { useProjetsInjecte } from "@/composables/useProjets";
import { useTachesInjecte } from "@/composables/useTaches";
import CarteProjet from "@/components/CarteProjet.vue";
import { statsParDefaut } from "@/types/taches";
import { useRouter } from "vue-router";
import { ecouterNotifications } from "@/services/notifications";
import { Capacitor } from "@capacitor/core";

const router = useRouter();
const projetsStoreRef = useProjetsInjecte();
const tachesStoreRef = useTachesInjecte();

const projetActifId = ref<string | null>(null);
const nouveauProjetNom = ref("");

// Formulaire d'ajout : n'est affiché qu'après un clic sur le bouton +
const formulaireOuvert = ref(false);
const champNom = ref<InstanceType<typeof IonInput> | null>(null);

const estConnecte = computed(() =>
  Boolean(projetsStoreRef.value && tachesStoreRef.value),
);

const projetsVisibles = computed(() => {
  return projetsStoreRef.value?.projetsActifs ?? [];
});

const ouvrirProjet = (projetId: string) => {
  router.push(`/tabs/projets/${projetId}`);
};

const ouvrirFormulaire = () => {
  nouveauProjetNom.value = "";
  formulaireOuvert.value = true;
};

const fermerFormulaire = () => {
  formulaireOuvert.value = false;
};

// Donne le focus au champ dès que la modale est affichée
const focusChampNom = async () => {
  await nextTick();
  try {
    await champNom.value?.$el.setFocus();
  } catch {
    // Le focus automatique est un confort : on ignore l'erreur éventuelle.
  }
};

const creerProjet = async () => {
  const pStore = projetsStoreRef.value;
  const nom = nouveauProjetNom.value.trim();
  if (!pStore || !nom) return;
  const id = await pStore.ajouterProjet(nom);
  nouveauProjetNom.value = "";
  formulaireOuvert.value = false;
  if (id) {
    projetActifId.value = id;
  }
};

const archiverProjet = async (projetId: string) => {
  const pStore = projetsStoreRef.value;
  if (!pStore) return;
  await pStore.archiverProjet(projetId, true);
  if (projetActifId.value === projetId) {
    projetActifId.value = null;
  }
};

const supprimerProjet = async (projetId: string) => {
  const pStore = projetsStoreRef.value;
  if (!pStore) return;
  await pStore.supprimerProjet(projetId);
  if (projetActifId.value === projetId) {
    projetActifId.value = null;
  }
};

const toastOuvert = ref(false);
const titreNotification = ref("");
const corpsNotification = ref("");

let arreterEcouteNotifications: (() => void) | undefined;
let composantDemonte = false;

onMounted(async () => {
  try {
    arreterEcouteNotifications = await ecouterNotifications((payload) => {
      console.log("Notification reçue au premier plan :", payload);

      titreNotification.value = payload.notification?.title || "Gargote Mobile";

      corpsNotification.value =
        payload.notification?.body || "Nouvelle notification reçue.";

      toastOuvert.value = true;
    });

    // Éviter de conserver un écouteur si la page a déjà été quittée.
    if (composantDemonte) {
      arreterEcouteNotifications();
    }
  } catch (error) {
    console.error("Erreur écoute notifications :", error);
  }
});

onUnmounted(() => {
  composantDemonte = true;
  arreterEcouteNotifications?.();
});
</script>

<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-title>Mes Projets</ion-title>
        <ion-button
          v-if="estConnecte"
          slot="end"
          fill="clear"
          size="small"
          @click="signOut(auth)"
        >
          Déconnexion
        </ion-button>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <!-- 1. Si non connecté, afficher les boutons de connexion -->
      <ion-toast
        :is-open="toastOuvert"
        :header="titreNotification"
        :message="corpsNotification"
        :duration="5000"
        position="top"
        @didDismiss="toastOuvert = false"
      />
      <div v-if="!estConnecte" class="bloc-connexion">
        <p>Connecte-toi pour gérer tes projets et tâches :</p>
        <ion-button
          expand="block"
          @click="signInWithPopup(auth, googleProvider)"
        >
          Continuer avec Google
        </ion-button>
        <ion-button
          expand="block"
          fill="outline"
          @click="signInAnonymously(auth)"
        >
          Mode invité (Anonyme)
        </ion-button>
      </div>

      <template v-else>
        <ion-button
          expand="block"
          fill="outline"
          @click="router.push('/test-notifications')"
        >
          Tester les notifications
        </ion-button>
        <div class="liste-projets">
          <CarteProjet
            v-for="projet in projetsVisibles"
            :key="projet.id"
            :projet="projet"
            :stats="
              projetsStoreRef?.getStatsProjet(projet.id) ?? statsParDefaut
            "
            @selectionner="ouvrirProjet"
            @archiver="archiverProjet"
            @supprimer="supprimerProjet"
          />
        </div>

        <p v-if="!projetsVisibles.length" class="vide">
          Aucun projet pour le moment. Appuie sur + pour en créer un.
        </p>
5
        <!-- Bouton flottant + : ouvre le formulaire de création -->
        <ion-fab slot="fixed" vertical="bottom" horizontal="end">
          <ion-fab-button
            aria-label="Ajouter un projet"
            @click="ouvrirFormulaire"
          >
            <ion-icon :icon="add" />
          </ion-fab-button>
        </ion-fab>

        <!-- Formulaire de création, affiché en feuille modale -->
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
                class="bouton-creer"
                expand="block"
                type="submit"
                :disabled="!nouveauProjetNom.trim()"
              >
                Créer le projet
              </ion-button>
            </form>
          </ion-content>
        </ion-modal>
      </template>
    </ion-content>
  </ion-page>
</template>

<style scoped>
.liste-projets {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 16px;
  margin-top: 5%;
  /* Laisse de la place pour que le bouton + ne cache pas la dernière carte */
  padding-bottom: 88px;
}

/* .liste-projets > * {
  flex: 1 1 300px;
  max-width: 420px;
} */

.vide {
  margin: 24px 0 0;
  padding: 24px;
  text-align: center;
  font-size: 0.9rem;
  color: var(--ion-color-medium);
  border: 1px dashed var(--ion-color-light-shade);
  border-radius: 12px;
}

.form-nouveau-projet {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.bouton-creer {
  margin: 0;
}
</style>
