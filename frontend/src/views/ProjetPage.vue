<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from "vue";
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButton,
  IonInput,
  IonItem,
  IonToast,
} from "@ionic/vue";
import { signInWithPopup, signInAnonymously, signOut } from "firebase/auth";
import { auth, googleProvider } from "@/services/firebase";
import { useProjetsInjecte } from "@/composables/useProjets";
import { useTachesInjecte } from "@/composables/useTaches";
import CarteProjet from "@/components/CarteProjet.vue";
import { statsParDefaut } from "@/types/taches";
import { useRouter } from "vue-router";
import {
  activerNotifications,
  activerNotificationsAndroid,
  enregistrerTokenUtilisateur,
  ecouterNotifications,
} from "@/services/notifications";
import { Capacitor } from "@capacitor/core";

const router = useRouter();
const projetsStoreRef = useProjetsInjecte();
const tachesStoreRef = useTachesInjecte();

const projetActifId = ref<string | null>(null);
const nouveauProjetNom = ref("");

const chargementTestAuth = ref(false);
const resultatTestAuth = ref("");

const chargementTestFirestore = ref(false);
const resultatTestFirestore = ref("");

const chargementNotifications = ref(false);
const messageNotifications = ref("");
const erreurNotifications = ref("");

const chargementTestNotification = ref(false);
const resultatTestNotification = ref("");

const activerMesNotifications = async () => {
  chargementNotifications.value = true;
  messageNotifications.value = "";
  erreurNotifications.value = "";

  try {
    const user = auth.currentUser;

    if (!user) {
      throw new Error("Vous devez être connecté.");
    }

    // const token = await activerNotifications();
    const plateforme = Capacitor.isNativePlatform() ? "android" : "web";

    const token =
      plateforme === "android"
        ? await activerNotificationsAndroid()
        : await activerNotifications();

    if (!token) {
      messageNotifications.value = "Vous avez refusé les notifications.";
      return;
    }

    console.log("UID utilisateur :", user.uid);
    console.log("Enregistrement du token FCM...");

    await enregistrerTokenUtilisateur(user.uid, token, plateforme);

    console.log("Token FCM enregistré dans Firestore !");

    messageNotifications.value = "Notifications activées avec succès !";
  } catch (error) {
    console.error("Erreur notifications :", error);

    erreurNotifications.value =
      error instanceof Error
        ? error.message
        : "Impossible d’activer les notifications.";
  } finally {
    chargementNotifications.value = false;
  }
};

const estConnecte = computed(() =>
  Boolean(projetsStoreRef.value && tachesStoreRef.value),
);

const projetsVisibles = computed(() => {
  return projetsStoreRef.value?.projetsActifs ?? [];
});

const ouvrirProjet = (projetId: string) => {
  router.push(`/tabs/projets/${projetId}`);
};

const creerProjet = async () => {
  const pStore = projetsStoreRef.value;
  if (!pStore || !nouveauProjetNom.value.trim()) return;
  const id = await pStore.ajouterProjet(nouveauProjetNom.value.trim());
  nouveauProjetNom.value = "";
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

const testerAuthentificationBackend = async () => {
  chargementTestAuth.value = true;
  resultatTestAuth.value = "";

  try {
    const user = auth.currentUser;

    if (!user) {
      throw new Error("Aucun utilisateur connecté.");
    }

    // Récupérer le token d'identification Firebase
    const idToken = await user.getIdToken();

    // Appeler notre route protégée CodeIgniter
    const response = await fetch(
      `${import.meta.env.VITE_API_URL}/api/test-auth`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${idToken}`,
        },
      },
    );

    const resultat = await response.json();

    if (!response.ok) {
      throw new Error(resultat.message || "Authentification refusée.");
    }

    resultatTestAuth.value = `Authentification réussie ! UID : ${resultat.uid}`;
  } catch (error) {
    console.error("Erreur test authentification :", error);

    resultatTestAuth.value =
      error instanceof Error ? error.message : "Erreur inconnue.";
  } finally {
    chargementTestAuth.value = false;
  }
};

const testerLectureFirestore = async () => {
  chargementTestFirestore.value = true;
  resultatTestFirestore.value = "";

  try {
    const user = auth.currentUser;

    if (!user) {
      throw new Error("Aucun utilisateur connecté.");
    }

    // Récupérer le token d'identification Firebase
    const idToken = await user.getIdToken();

    // Appeler la route protégée qui lit Firestore
    const response = await fetch(
      `${import.meta.env.VITE_API_URL}/api/test-firestore`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${idToken}`,
        },
      },
    );

    const resultat = await response.json();

    if (!response.ok) {
      throw new Error(resultat.message || "Échec de la lecture Firestore.");
    }

    resultatTestFirestore.value =
      `Lecture réussie ! Nombre de tokens : ${resultat.nombreTokens}. ` +
      `Plateforme(s) : ${resultat.plateformes.join(", ") || "aucune"}.` +
      `
      Message : ${resultat.message}` +
      `
      UID: ${resultat.uid}`;
  } catch (error) {
    console.error("Erreur test Firestore :", error);

    resultatTestFirestore.value =
      error instanceof Error ? error.message : "Erreur inconnue.";
  } finally {
    chargementTestFirestore.value = false;
  }
};

const testerEnvoiNotification = async () => {
  chargementTestNotification.value = true;
  resultatTestNotification.value = "";

  try {
    const user = auth.currentUser;

    if (!user) {
      throw new Error("Aucun utilisateur connecté.");
    }

    // Récupérer le token d'identification Firebase
    const idToken = await user.getIdToken();

    // Envoyer la demande au backend
    const response = await fetch(
      `${import.meta.env.VITE_API_URL}/api/test-notification`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${idToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          titre: "Gargote Mobile",
          corps: "Bravo ! Ta première notification FCM est en cours de test.",
        }),
      },
    );

    // const resultat = await response.json();
    const texte = await response.text();

    console.log("Statut HTTP :", response.status);
    console.log("URL appelée :", response.url);
    console.log("Type de réponse :", response.headers.get("content-type"));
    console.log("Réponse brute du backend :", texte);

    // if (!response.ok) {
    //   throw new Error(
    //     resultat.message || "Échec de l’envoi de la notification.",
    //   );
    // }

    // resultatTestNotification.value = `${resultat.message} Nombre d'appareils ciblés : ${resultat.nombreEnvoyes}.`;
  } catch (error) {
    console.error("Erreur test notification :", error);

    resultatTestNotification.value =
      error instanceof Error ? error.message : "Erreur inconnue.";
  } finally {
    chargementTestNotification.value = false;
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
        <div class="bloc-notifications">
          <ion-button
            expand="block"
            fill="outline"
            :disabled="chargementTestAuth"
            @click="testerAuthentificationBackend"
          >
            {{
              chargementTestAuth
                ? "Vérification..."
                : "Tester authentification Backend"
            }}
          </ion-button>
          <ion-button
            expand="block"
            fill="outline"
            :disabled="chargementTestFirestore"
            @click="testerLectureFirestore"
          >
            {{
              chargementTestFirestore
                ? "Lecture en cours..."
                : "Tester lecture Firestore"
            }}
          </ion-button>

          <ion-button
            expand="block"
            color="success"
            :disabled="chargementTestNotification"
            @click="testerEnvoiNotification"
          >
            {{
              chargementTestNotification
                ? "Envoi en cours..."
                : "Tester envoi notification FCM"
            }}
          </ion-button>

          <p v-if="resultatTestNotification">
            {{ resultatTestNotification }}
          </p>

          <p v-if="resultatTestFirestore">
            {{ resultatTestFirestore }}
          </p>

          <p v-if="resultatTestAuth">
            {{ resultatTestAuth }}
          </p>
          <ion-button
            expand="block"
            :disabled="chargementNotifications"
            @click="activerMesNotifications"
          >
            {{
              chargementNotifications
                ? "Activation en cours..."
                : "Activer les notifications"
            }}
          </ion-button>

          <p v-if="messageNotifications">
            {{ messageNotifications }}
          </p>

          <p v-if="erreurNotifications" class="erreur">
            {{ erreurNotifications }}
          </p>
        </div>
        <form class="form-nouveau-projet" @submit.prevent="creerProjet">
          <ion-item>
            <ion-input
              v-model="nouveauProjetNom"
              placeholder="Nom du nouveau projet..."
              clear-input
            />
            <ion-button
              slot="end"
              type="submit"
              :disabled="!nouveauProjetNom.trim()"
            >
              Créer
            </ion-button>
          </ion-item>
        </form>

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
      </template>
    </ion-content>
  </ion-page>
</template>
