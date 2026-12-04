<script setup lang="ts">
import { ref, computed, nextTick } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButton,
  IonBackButton,
  IonButtons,
  IonFab,
  IonFabButton,
  IonIcon,
  IonModal,
} from '@ionic/vue';
import { add, attachOutline } from 'ionicons/icons';
import { signInWithPopup, signInAnonymously, signOut, signInWithRedirect } from 'firebase/auth';
import { auth, googleProvider } from '@/services/firebase';
import { useProjetsInjecte } from '@/composables/useProjets';
import { useTachesInjecte } from '@/composables/useTaches';
import { formatDuree } from '@/utils/format';
import TachesNoeud from '@/components/TachesNoeud.vue';
import PieceJointes from '@/components/PieceJointes.vue';
import type { FichierJoint } from '@/types/taches';

const route = useRoute();
const router = useRouter();

const projetsStoreRef = useProjetsInjecte();
const tachesStoreRef = useTachesInjecte();

const projetId = computed(() => String(route.params.id ?? ''));

const nouvelleTacheTitre = ref('');
const nouvelleTacheDuree = ref(60);
const nouvelleTacheDebut = ref('');
const nouvelleTacheFin = ref('');
const erreurTache = ref('');

// Formulaire d'ajout : n'est affiché qu'après un clic sur le bouton +
const formulaireOuvert = ref(false);
const champTitre = ref<HTMLInputElement | null>(null);

const estConnecte = computed(
  () => Boolean(projetsStoreRef.value && tachesStoreRef.value)
);

const projetActif = computed(() => {
  if (!projetsStoreRef.value || !projetId.value) return null;
  return (
    projetsStoreRef.value.projets.find((p) => p.id === projetId.value) ?? null
  );
});

const statsProjetActif = computed(() => {
  if (!projetsStoreRef.value || !projetId.value) return null;
  return projetsStoreRef.value.getStatsProjet(projetId.value);
});

const tachesRacinesProjet = computed(() => {
  if (!tachesStoreRef.value || !projetId.value) return [];
  return tachesStoreRef.value.tachesRacines.value.filter(
    (t) => t.projet_id === projetId.value
  );
});

const piecesProjetOuvert = ref(false);

const ouvrirFormulaire = () => {
  nouvelleTacheTitre.value = '';
  nouvelleTacheDuree.value = 60;
  nouvelleTacheDebut.value = '';
  nouvelleTacheFin.value = '';
  erreurTache.value = '';
  formulaireOuvert.value = true;
};

const fermerFormulaire = () => {
  formulaireOuvert.value = false;
};

// Donne le focus au titre dès que la modale est affichée
const focusTitre = async () => {
  await nextTick();
  champTitre.value?.focus();
};

const creerTacheRacine = async () => {
  const tStore = tachesStoreRef.value;
  if (!tStore || !projetId.value || !nouvelleTacheTitre.value.trim()) return;

  erreurTache.value = '';

  try {
    await tStore.ajouterTache({
      projet_id: projetId.value,
      parent_id: null,
      titre: nouvelleTacheTitre.value.trim(),
      date_debut: nouvelleTacheDebut.value || null,
      date_fin: nouvelleTacheFin.value || null,
      duree_estimee_min: Number(nouvelleTacheDuree.value) || 0,
      temps_passe_min: 0,
      avancement: 0,
      statut: 'A_FAIRE',
    });

    nouvelleTacheTitre.value = '';
    nouvelleTacheDebut.value = '';
    nouvelleTacheFin.value = '';
    // Succès : on referme la modale. En cas d'erreur, elle reste ouverte avec le message.
    formulaireOuvert.value = false;
  } catch (error) {
    console.error('Erreur lors de la création de la tâche :', error);
    erreurTache.value =
      error instanceof Error ? error.message : 'Une erreur est survenue.';
  }
};

const retourProjets = () => {
  router.push('/tabs/projets');
};

const connexionGoogle = async () => {
  try {
    const resultat = await signInWithPopup(auth, googleProvider);

    console.log('Connexion Google réussie !');
    console.log('UID :', resultat.user.uid);
    console.log('Email :', resultat.user.email);

  } catch (error: any) {
    console.error('Erreur de connexion Google :', error);
    console.error('Code Firebase :', error.code);
    console.error('Message :', error.message);
  }
};

const modifierFichiersProjet = async (fichiers: FichierJoint[]) => {
  if (!projetActif.value) return;
  await projetsStoreRef.value?.modifierProjet(projetActif.value.id, { fichiers });
};
</script>

<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button default-href="/tabs/projets" />
        </ion-buttons>
        <ion-title>{{ projetActif ? projetActif.nom : 'Tâches' }}</ion-title>
        <ion-button v-if="estConnecte" slot="end" fill="clear" @click="signOut(auth)">
          Déconnexion
        </ion-button>
        <button
            type="button"
            class="bouton-pieces-projet"
            aria-label="Pièces jointes du projet"
            @click="piecesProjetOuvert = true"
          >
            <ion-icon :icon="attachOutline" />
            <span>{{ projetActif?.fichiers?.length ?? 0 }}</span>
          </button>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div v-if="!estConnecte" class="bloc-auth">
        <p>Connectez-vous pour accéder aux tâches de ce projet.</p>
        <div class="ligne-gap">
          <ion-button @click="connexionGoogle">
            Continuer avec Google
          </ion-button>
          <ion-button fill="outline" @click="signInAnonymously(auth)">
            Accès rapide
          </ion-button>
        </div>
      </div>

      <div v-else-if="!projetActif" class="vide">
        <p>Projet introuvable ou chargement en cours.</p>
        <button type="button" class="btn-primaire" @click="retourProjets">
          Retour aux projets
        </button>
      </div>

      <div v-else class="conteneur">
        <section v-if="statsProjetActif" class="resume-projet">
          <div class="resume-ligne">
            <span>
              Avancement : <strong>{{ statsProjetActif.avancement }}%</strong>
            </span>
            <span>
              Temps :
              <strong>
                {{ formatDuree(statsProjetActif.tempsPasse) }} /
                {{ formatDuree(statsProjetActif.dureeEstimee) }}
              </strong>
            </span>
            <span v-if="statsProjetActif.debut || statsProjetActif.fin">
              {{ statsProjetActif.debut || '...' }} → {{ statsProjetActif.fin || '...' }}
            </span>
          </div>
          <div class="barre-fond">
            <div
              class="barre-remplissage"
              :style="{ width: statsProjetActif.avancement + '%' }"
            ></div>
          </div>

          
        </section>

        <div v-if="!tachesRacinesProjet.length" class="vide">
          Aucune tâche dans ce projet. Appuie sur + pour en ajouter une.
        </div>

        <TachesNoeud
          v-for="tache in tachesRacinesProjet"
          :key="tache.id"
          :tache="tache"
        />
      </div>

      <!-- Bouton flottant + : ouvre le formulaire d'ajout de tâche -->
      <ion-fab
        v-if="estConnecte && projetActif"
        slot="fixed"
        vertical="bottom"
        horizontal="end"
      >
        <ion-fab-button aria-label="Ajouter une tâche" @click="ouvrirFormulaire">
          <ion-icon :icon="add" />
        </ion-fab-button>
      </ion-fab>

      <!-- Formulaire d'ajout, affiché en feuille modale -->
      <ion-modal
        v-if="estConnecte && projetActif"
        :is-open="formulaireOuvert"
        :initial-breakpoint="0.7"
        :breakpoints="[0, 0.7, 0.95]"
        @didPresent="focusTitre"
        @didDismiss="fermerFormulaire"
      >
        <ion-header>
          <ion-toolbar>
            <ion-title>Nouvelle tâche</ion-title>
            <ion-buttons slot="end">
              <ion-button @click="fermerFormulaire">Annuler</ion-button>
            </ion-buttons>
          </ion-toolbar>
        </ion-header>

        <ion-content class="ion-padding">
          <div v-if="erreurTache" class="message-erreur" role="alert">
            {{ erreurTache }}
          </div>

          <form class="form-tache" @submit.prevent="creerTacheRacine">
            <label class="champ">
              <span class="champ-label">Titre</span>
              <input
                ref="champTitre"
                v-model="nouvelleTacheTitre"
                type="text"
                placeholder="Nouvelle tâche..."
                required
              />
            </label>

            <label class="champ">
              <span class="champ-label">Durée estimée (minutes)</span>
              <input
                v-model.number="nouvelleTacheDuree"
                type="number"
                min="0"
                placeholder="Min"
              />
            </label>

            <div class="ligne-dates">
              <label class="champ">
                <span class="champ-label">Début</span>
                <input v-model="nouvelleTacheDebut" type="date" />
              </label>
              <label class="champ">
                <span class="champ-label">Fin</span>
                <input v-model="nouvelleTacheFin" type="date" />
              </label>
            </div>

            <button type="submit" class="btn-primaire">Ajouter la tâche</button>
          </form>
        </ion-content>
      </ion-modal>

      <!-- Pièces jointes du projet -->
      <ion-modal
        v-if="estConnecte && projetActif"
        :is-open="piecesProjetOuvert"
        :initial-breakpoint="0.75"
        :breakpoints="[0, 0.75, 1]"
        @didDismiss="piecesProjetOuvert = false"
      >
        <ion-header>
          <ion-toolbar>
            <ion-title>Pièces jointes du projet</ion-title>
            <ion-buttons slot="end">
              <ion-button @click="piecesProjetOuvert = false">Fermer</ion-button>
            </ion-buttons>
          </ion-toolbar>
        </ion-header>

        <ion-content class="ion-padding">
          <PieceJointes
            :fichiers="projetActif.fichiers"
            @modifier="modifierFichiersProjet"
          />
        </ion-content>
      </ion-modal>
    </ion-content>
  </ion-page>
</template>

<style scoped>
.conteneur {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  max-width: 900px;
  margin: 0 auto;
  /* Laisse de la place pour que le bouton + ne cache pas la dernière tâche */
  padding-bottom: 88px;
}

.message-erreur {
  margin-bottom: 0.75rem;
  padding: 0.75rem 1rem;
  border-radius: 8px;
  background: #fee2e2;
  border: 1px solid #fca5a5;
  color: #b91c1c;
  font-size: 0.9rem;
  font-weight: 500;
}

/* Bloc authentification & état vide */
.bloc-auth,
.vide {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 0.75rem;
  padding: 2rem 1.25rem;
  border-radius: 12px;
  background: var(--ion-card-background, var(--ion-background-color, #fff));
  border: 1px solid var(--ion-border-color, rgba(0, 0, 0, 0.08));
  color: var(--ion-color-step-600, #555);
}

.ligne-gap {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.5rem;
}

/* Résumé du projet */
.resume-projet {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
  padding: 1rem;
  border-radius: 12px;
  background: var(--ion-card-background, var(--ion-background-color, #fff));
  border: 1px solid var(--ion-border-color, rgba(0, 0, 0, 0.08));
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
}

.resume-ligne {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 1rem;
  font-size: 0.9rem;
}

.barre-fond {
  width: 100%;
  height: 8px;
  border-radius: 999px;
  background: var(--ion-color-step-150, #e5e7eb);
  overflow: hidden;
}

.barre-remplissage {
  height: 100%;
  border-radius: 999px;
  background: var(--ion-color-primary, #3880ff);
  transition: width 0.25s ease;
}

/* Formulaire d'ajout de tâche (dans la modale) */
.form-tache {
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
}

.champ {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  flex: 1;
  min-width: 0;
}

.champ-label {
  font-size: 0.8rem;
  font-weight: 500;
  color: var(--ion-color-step-600, #555);
}

.ligne-dates {
  display: flex;
  gap: 0.6rem;
}

.form-tache input {
  width: 100%;
  min-height: 40px;
  padding: 0.5rem 0.75rem;
  border-radius: 8px;
  border: 1px solid var(--ion-color-step-250, #cbd5e1);
  background: var(--ion-background-color, #ffffff);
  color: var(--ion-text-color, #111827);
  font-size: 0.92rem;
  box-sizing: border-box;
}

.form-tache input:focus {
  outline: none;
  border-color: var(--ion-color-primary, #3880ff);
  box-shadow: 0 0 0 2px rgba(56, 128, 255, 0.15);
}

.btn-primaire {
  min-height: 40px;
  padding: 0.5rem 1rem;
  border: none;
  border-radius: 8px;
  background: var(--ion-color-primary, #3880ff);
  color: var(--ion-color-primary-contrast, #ffffff);
  font-weight: 600;
  font-size: 0.92rem;
  cursor: pointer;
  transition: opacity 0.15s ease, transform 0.1s ease;
}

.btn-primaire:hover {
  opacity: 0.92;
}

.btn-primaire:active {
  transform: scale(0.98);
}

.bouton-pieces-projet {
  position: absolute;
  top: 10px;
  right: 10px;
  width: 42px;
  height: 42px;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: var(--accent-violet);
  color: #fff;
  cursor: pointer;
}

.bouton-pieces-projet span {
  position: absolute;
  right: -3px;
  top: -3px;
  min-width: 16px;
  height: 16px;
  display: grid;
  place-items: center;
  border-radius: 99px;
  background: #ff7b67;
  color: #fff;
  font-size: 0.62rem;
}
</style>