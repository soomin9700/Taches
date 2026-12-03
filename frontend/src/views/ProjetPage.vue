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
import { add, todayOutline, timeOutline, checkmarkCircleOutline } from "ionicons/icons";
import { signInWithPopup, signInAnonymously, signOut } from "firebase/auth";
import { auth, googleProvider } from "@/services/firebase";
import { useProjetsInjecte } from "@/composables/useProjets";
import { useTachesInjecte } from "@/composables/useTaches";
import { useRouter } from "vue-router";
import { ecouterNotifications } from "@/services/notifications";

const router = useRouter();
const projetsStoreRef = useProjetsInjecte();
const tachesStoreRef = useTachesInjecte();

const nouveauProjetNom = ref("");
const formulaireOuvert = ref(false);
const champNom = ref<InstanceType<typeof IonInput> | null>(null);

const estConnecte = computed(() =>
  Boolean(projetsStoreRef.value && tachesStoreRef.value),
);

const toutesLesTaches = computed(() => tachesStoreRef.value?.taches ?? []);
const aujourdHui = computed(() => new Date().toISOString().slice(0, 10));

const avancementTache = (tache: (typeof toutesLesTaches.value)[number]) =>
  tachesStoreRef.value?.getAvancement(tache) ?? tache.avancement ?? 0;

const progressionStyle = (tache: (typeof toutesLesTaches.value)[number]) => {
  const valeur = Math.min(100, Math.max(0, avancementTache(tache)));
  return { "--progression": `${valeur * 3.6}deg`, "--pourcentage": `${valeur}%` };
};

const tachesAujourdHui = computed(() => toutesLesTaches.value.filter((tache) =>
  tache.parent_id === null && avancementTache(tache) < 100 &&
  tache.date_debut === aujourdHui.value
));

const tachesASvenir = computed(() => toutesLesTaches.value.filter((tache) =>
  tache.parent_id === null && avancementTache(tache) < 100 &&
  tache.date_debut !== null && tache.date_debut > aujourdHui.value
));

const tachesTerminees = computed(() => toutesLesTaches.value.filter((tache) =>
  tache.parent_id === null && avancementTache(tache) >= 100
));

const nombreTotalActives = computed(() =>
  tachesAujourdHui.value.length + tachesASvenir.value.length,
);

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
    // Le focus automatique est facultatif.
  }
};

const creerProjet = async () => {
  const pStore = projetsStoreRef.value;
  if (!pStore || !nouveauProjetNom.value.trim()) return;
  const id = await pStore.ajouterProjet(nouveauProjetNom.value.trim());
  nouveauProjetNom.value = "";
  formulaireOuvert.value = false;
  if (id) router.push(`/tabs/projets/${id}`);
};

const ouvrirTache = (tache: { projet_id: string | null }) => {
  if (tache.projet_id) router.push(`/tabs/projets/${tache.projet_id}`);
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

onMounted(async () => {
  try {
    arreterEcouteNotifications = await ecouterNotifications((payload) => {
      titreNotification.value = payload.notification?.title || "Mes tâches";
      corpsNotification.value = payload.notification?.body || "Nouvelle notification reçue.";
      toastOuvert.value = true;
    });
  } catch (error) {
    console.error("Erreur écoute notifications :", error);
  }
});

onUnmounted(() => arreterEcouteNotifications?.());
</script>

<template>
  <ion-page>
    <ion-header class="entete-transparent">
      <ion-toolbar>
        <div class="titre-page">
          <ion-title>My Tasks</ion-title>
          <p>{{ nombreTotalActives }} active tasks</p>
        </div>
        <ion-buttons slot="end">
          <ion-button v-if="estConnecte" fill="clear" size="small" @click="signOut(auth)">
            Déconnexion
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content :fullscreen="true" class="contenu-taches">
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
        <ion-button expand="block" @click="signInWithPopup(auth, googleProvider)">
          Continuer avec Google
        </ion-button>
        <ion-button expand="block" fill="outline" @click="signInAnonymously(auth)">
          Mode invité (Anonyme)
        </ion-button>
      </div>

      <main v-else class="tableau-taches">
        <section class="resume">
          <article class="resume-item">
            <ion-icon :icon="todayOutline" />
            <span>Total</span>
            <strong>{{ nombreTotalActives }}</strong>
          </article>
          <article class="resume-item">
            <ion-icon :icon="timeOutline" />
            <span>Upcoming</span>
            <strong>{{ tachesASvenir.length }}</strong>
          </article>
          <article class="resume-item">
            <ion-icon :icon="checkmarkCircleOutline" />
            <span>Done</span>
            <strong>{{ tachesTerminees.length }}</strong>
          </article>
        </section>

        <section class="groupe">
          <h2>Today</h2>
          <article
            v-for="tache in tachesAujourdHui"
            :key="tache.id"
            class="ligne-tache"
            @click="ouvrirTache(tache)"
          >
            <div class="indicateur-avancement" :style="progressionStyle(tache)">
              <div class="pourcentage">{{ Math.round(avancementTache(tache)) }}%</div>
            </div>
            <div class="texte-tache">
              <strong>{{ tache.titre }}</strong>
              <span>Today</span>
            </div>
            <span class="point"></span>
          </article>
          <p v-if="!tachesAujourdHui.length" class="aucune-tache">No tasks for today</p>
        </section>

        <section class="groupe">
          <h2>Upcoming</h2>
          <article
            v-for="tache in tachesASvenir"
            :key="tache.id"
            class="ligne-tache"
            @click="ouvrirTache(tache)"
          >
            <span class="cocher" @click.stop="tachesStoreRef?.modifierTache(tache.id, { avancement: 100, statut: 'TERMINE' })"></span>
            <div class="texte-tache">
              <strong>{{ tache.titre }}</strong>
              <span>{{ tache.date_debut }}</span>
            </div>
            <span class="point"></span>
          </article>
          <p v-if="!tachesASvenir.length" class="aucune-tache">No upcoming tasks</p>
        </section>

        <section v-if="tachesTerminees.length" class="groupe groupe-termine">
          <h2>Completed</h2>
          <article
            v-for="tache in tachesTerminees"
            :key="tache.id"
            class="ligne-tache"
            @click="ouvrirTache(tache)"
          >
            <span class="cocher termine"></span>
            <div class="texte-tache">
              <strong>{{ tache.titre }}</strong>
              <span>Completed</span>
            </div>
          </article>
        </section>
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
            <ion-button class="bouton-creer" expand="block" type="submit" :disabled="!nouveauProjetNom.trim()">
              Créer le projet
            </ion-button>
          </form>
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

title,
ion-title {
  font-weight: 750;
}

.titre-page ion-title {
  --color: var(--text-principal);
  padding: 0;
  font-size: 1.05rem;
  text-align: left;
}

.titre-page p {
  margin: 2px 0 0;
  color: var(--text-doux);
  font-size: 0.78rem;
}

.contenu-taches {
  --padding-top: 8px;
  --padding-bottom: 100px;
}

.tableau-taches {
  width: 100%;
  max-width: 900px;
  margin: 0 auto;
  padding: 0 16px;
}

.resume {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  margin: 4px 0 22px;
}

.resume-item {
  min-width: 0;
  height: 82px;
  display: grid;
  grid-template-columns: 1fr;
  place-items: center;
  align-content: center;
  gap: 3px;
  border: 1px solid var(--bordure);
  border-radius: 12px;
  background: var(--fond-carte);
  box-shadow: 0 5px 16px rgba(15, 23, 42, 0.06);
}

.resume-item ion-icon {
  width: 16px;
  height: 16px;
  color: var(--accent-violet);
}

.resume-item:nth-child(3) ion-icon { color: var(--accent-vert); }
.resume-item span { color: var(--text-doux); font-size: 0.72rem; }
.resume-item strong { color: var(--text-principal); font-size: 1.08rem; }

.groupe {
  margin-bottom: 22px;
}

.groupe h2 {
  margin: 0 0 10px;
  color: var(--text-principal);
  font-size: 0.9rem;
  font-weight: 700;
}

.ligne-tache {
  min-height: 68px;
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
  padding: 10px 12px;
  border: 1px solid var(--bordure);
  border-radius: 10px;
  background: var(--fond-carte);
  box-shadow: 0 3px 12px rgba(15, 23, 42, 0.035);
  cursor: pointer;
}

.indicateur-avancement {
  position: relative;
  width: 38px;
  height: 38px;
  flex: 0 0 38px;
  border-radius: 50%;
  background: conic-gradient(
    var(--accent-violet) var(--pourcentage),
    var(--ion-color-step-150, #e5e7eb) var(--pourcentage)
  );
  display: grid;
  place-items: center;
}

.indicateur-avancement::before {
  content: "";
  position: absolute;
  inset: 4px;
  border-radius: 50%;
  background: var(--fond-carte);
}

.pourcentage {
  position: relative;
  z-index: 1;
  color: var(--text-principal);
  font-size: 0.7rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.cocher {
  width: 17px;
  height: 17px;
  flex: 0 0 17px;
  border: 1.5px solid var(--cercle);
  border-radius: 50%;
}

.cocher.termine {
  border-color: var(--accent-vert);
  background: var(--accent-vert);
  box-shadow: inset 0 0 0 4px var(--fond-carte);
}

.texte-tache {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.texte-tache strong {
  overflow: hidden;
  color: var(--text-principal);
  font-size: 0.88rem;
  line-height: 1.2;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.texte-tache span {
  color: var(--text-doux);
  font-size: 0.72rem;
}

.point {
  width: 5px;
  height: 5px;
  flex: 0 0 5px;
  border-radius: 50%;
  background: #ff7b67;
}

.groupe:nth-of-type(3) .point { background: #8fa9ff; }
.aucune-tache {
  margin: 0;
  padding: 12px;
  color: var(--text-doux);
  text-align: center;
  font-size: 0.78rem;
}

.groupe-termine .texte-tache strong {
  color: var(--text-doux);
  text-decoration: line-through;
}

.bloc-connexion,
.form-nouveau-projet {
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-width: 440px;
  margin: 24px auto;
}

ion-fab {
  bottom: 82px;
  right: 18px;
}

ion-fab-button {
  --background: #ffffff;
  --color: #111827;
  --box-shadow: 0 8px 22px rgba(15, 23, 42, 0.18);
}

@media (min-width: 700px) {
  .tableau-taches { padding: 0 28px; }
  .resume { gap: 12px; }
  .ligne-tache { min-height: 74px; }
}
</style>
