<script setup lang="ts">
import type { Tache } from "@/types/taches";
import { formatDuree, formatChrono } from "@/utils/format";
import { useTachesNoeud } from "@/composables/useTachesNoeud";
import {
  IonModal,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonButton,
  IonContent,
} from "@ionic/vue";
import PieceJointes from "@/components/PieceJointes.vue";

const props = defineProps<{
  tache: Tache;
  niveau?: number;
}>();

const {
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
} = useTachesNoeud(() => props.tache);
</script>

<template>
  <div class="noeud">
    <article class="tache" :class="{ termine, 'en-cours': chronoEnCours }">
      <!-- Ligne principale : coche ou chevron, titre + infos, pourcentage -->
      <div class="ligne">
        <button
          v-if="!estFeuille"
          type="button"
          class="chevron"
          :class="{ ferme: !ouvert }"
          :aria-label="
            ouvert ? 'Replier les sous-tâches' : 'Déplier les sous-tâches'
          "
          :aria-expanded="ouvert"
          @click="ouvert = !ouvert"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>
        <input
          v-else
          type="checkbox"
          class="coche"
          :aria-label="`Terminer ${tache.titre}`"
          :checked="termine"
          @change="changerAvancementManuel(termine ? 0 : 100)"
        />

        <!-- Appuyer sur le titre déplie les actions -->
        <button
          type="button"
          class="zone"
          :aria-expanded="detailsOuverts"
          @click="detailsOuverts = !detailsOuverts"
        >
          <span class="titre">{{ tache.titre }}</span>
          <span class="meta">
            <!-- <span v-if="!estFeuille" class="puce">
              {{ enfants.length }} sous-tâche{{ enfants.length > 1 ? "s" : "" }}
            </span> -->
            <span :class="{ depasse }">
              {{ formatDuree(tempsPasse) }} sur {{ formatDuree(dureeEstimee) }}
            </span>
            <span v-if="plageDates.debut || plageDates.fin">
              {{ plageDates.debut || "…" }} à {{ plageDates.fin || "…" }}
            </span>
          </span>
        </button>

        <span class="pct">{{ avancement }}%</span>
      </div>

      <div class="piste">
        <div class="remplissage" :style="{ width: avancement + '%' }" />
      </div>

      <!-- Panneau d'actions, visible seulement après un appui sur la tâche -->
      <div v-if="detailsOuverts" class="details">
        <div class="actions">
          <template v-if="estFeuille">
            <button
              type="button"
              class="btn"
              :class="{ actif: chronoEnCours }"
              @click="store?.basculerChrono(tache)"
            >
              {{
                chronoEnCours
                  ? `Pause (${formatChrono(store?.secondesChrono ?? 0)})`
                  : "Chrono"
              }}
            </button>
            <button type="button" class="btn" @click="ajouterTempsRapide(20)">
              +20 min
            </button>
          </template>
          <button
            type="button"
            class="btn"
            @click="ajoutVisible = !ajoutVisible"
          >
            {{ ajoutVisible ? "Annuler" : "+ Sous-tâche" }}
          </button>
          <IonButton
            size="small"
            fill="outline"
            @click="rappelModalOuvert = true"
          >
            <template v-if="tache.rappel?.actif"> Rappel configuré </template>
            <template v-else> Rappel </template>
          </IonButton>
          <button
            type="button"
            class="btn"
            @click="piecesModalOuvert = true"
          >
            Pièces jointes
          </button>
          <button
            type="button"
            class="btn btn-danger"
            @click="store?.supprimerTache(tache.id)"
          >
            Supprimer
          </button>
        </div>

        <label v-if="estFeuille" class="curseur">
          <span class="curseur-label">Avancement</span>
          <input
            type="range"
            min="0"
            max="100"
            step="5"
            :value="avancement"
            @input="
              changerAvancementManuel(
                Number(($event.target as HTMLInputElement).value),
              )
            "
          />
        </label>

        <form
          v-if="ajoutVisible"
          class="form-enfant"
          @submit.prevent="soumettreEnfant"
        >
          <input
            v-model="nouveauTitre"
            type="text"
            class="champ champ-titre"
            placeholder="Titre de la sous-tâche"
            required
          />
          <input
            v-model.number="nouvelleDuree"
            type="number"
            min="0"
            class="champ champ-court"
            placeholder="Min"
          />
          <input
            v-model="nouvelleDebut"
            type="date"
            class="champ"
            title="Date début"
          />
          <input
            v-model="nouvelleFin"
            type="date"
            class="champ"
            title="Date fin"
          />
          <button type="submit" class="btn btn-principal">Ajouter</button>
        </form>
      </div>
    </article>

    <IonModal
      :is-open="rappelModalOuvert"
      @didDismiss="rappelModalOuvert = false"
    >
      <IonHeader>
        <IonToolbar>
          <IonTitle>Rappel de la tâche</IonTitle>
          <IonButtons slot="end">
            <IonButton @click="rappelModalOuvert = false"> Fermer </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>

      <IonContent class="ion-padding">
        <div class="rappel-modal">
          <h2>{{ tache.titre }}</h2>

          <label class="rappel-interrupteur">
            <input
              v-model="rappelActif"
              type="checkbox"
              @change="
                erreurRappel = '';
                succesRappel = '';
              "
            />
            <span>Activer le rappel</span>
          </label>

          <div v-if="rappelActif" class="rappel-champs">
            <label class="rappel-champ">
              <span>Date du rappel</span>
              <input
                v-model="rappelDate"
                type="date"
                :min="dateMinimum"
                class="champ"
                required
              />
            </label>

            <label class="rappel-champ">
              <span>Heure du rappel</span>
              <input
                v-model="rappelHeure"
                type="time"
                :min="heureMinimum"
                class="champ"
                required
              />
            </label>
          </div>

          <p v-if="termine && rappelActif" class="rappel-info">
            Cette tâche est terminée : son rappel ne sera pas programmé.
          </p>

          <p v-if="erreurRappel" class="rappel-erreur">
            {{ erreurRappel }}
          </p>

          <p v-if="succesRappel" class="rappel-succes">
            {{ succesRappel }}
          </p>

          <IonButton
            expand="block"
            :disabled="rappelEnregistrement"
            @click="enregistrerRappel"
          >
            {{
              rappelEnregistrement
                ? "Enregistrement..."
                : "Enregistrer le rappel"
            }}
          </IonButton>
        </div>
      </IonContent>
    </IonModal>

    <IonModal
      :is-open="piecesModalOuvert"
      :breakpoints="[0, 0.75, 1]"
      :initial-breakpoint="0.75"
      @didDismiss="piecesModalOuvert = false"
    >
      <IonHeader>
        <IonToolbar>
          <IonTitle>Pièces jointes de la tâche</IonTitle>
          <IonButtons slot="end">
            <IonButton @click="piecesModalOuvert = false">Fermer</IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>

      <IonContent class="ion-padding">
        <!-- Composant des pièces jointes -->
        <PieceJointes
          :fichiers="tache.fichiers"
          @modifier="modifierFichiers"
        />
      </IonContent>
    </IonModal>

    <!-- Sous-tâches : indentées avec un trait de liaison à gauche -->
    <div v-if="ouvert && enfants.length" class="enfants">
      <TachesNoeud
        v-for="enfant in enfants"
        :key="enfant.id"
        :tache="enfant"
        :niveau="(niveau || 0) + 1"
      />
    </div>
  </div>
</template>

<style scoped>
.noeud {
  --encre: var(--ion-text-color);
  --encre-douce: var(--text-doux);
  --accent: var(--ion-color-primary);
  --alerte: var(--ion-color-danger);
  margin-top: 8px;
}

/* Carte */
.tache {
  position: relative;
  padding: 10px 12px 10px 14px;
  background: var(--fond-carte);
  border: 1px solid var(--bordure);
  border-radius: 10px;
  color: var(--encre);
  overflow: hidden;
  transition: border-color 0.15s ease;
}
.tache:hover {
  border-color: var(--bordure-forte);
}
/* Liseré gauche : vert d'eau quand c'est terminé, orange quand le chrono tourne */
.tache::before {
  content: "";
  position: absolute;
  inset: 0 auto 0 0;
  width: 4px;
  background: transparent;
}
.tache.termine::before {
  background: var(--accent);
}
.tache.en-cours::before {
  background: var(--alerte);
}
.tache.termine .titre {
  color: var(--encre-douce);
  text-decoration: line-through;
}

/* Ligne principale */
.ligne {
  display: flex;
  align-items: center;
  gap: 10px;
}

.coche {
  flex-shrink: 0;
  width: 20px;
  height: 20px;
  margin: 0;
  accent-color: var(--text-principal);
  cursor: pointer;
}

.chevron {
  flex-shrink: 0;
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  padding: 0;
  color: var(--encre-douce);
  background: var(--surface-douce);
  border: 0;
  border-radius: 6px;
  cursor: pointer;
}
.chevron svg {
  width: 16px;
  height: 16px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2.4;
  stroke-linecap: round;
  stroke-linejoin: round;
  transition: transform 0.15s ease;
}
.chevron.ferme svg {
  transform: rotate(-90deg);
}

.zone {
  all: unset;
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
  cursor: pointer;
}
.zone:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 3px;
  border-radius: 4px;
}

.titre {
  font-size: 0.95rem;
  font-weight: 600;
  line-height: 1.25;
  overflow-wrap: anywhere;
}

.meta {
  display: flex;
  flex-wrap: wrap;
  gap: 2px 12px;
  font-size: 0.74rem;
  color: var(--encre-douce);
  font-variant-numeric: tabular-nums;
}
.meta .depasse {
  color: var(--alerte);
  font-weight: 600;
}
.puce {
  padding: 0 6px;
  font-weight: 600;
  color: var(--accent);
  background: color-mix(in srgb, var(--ion-color-primary) 12%, var(--fond-carte));
  border-radius: 999px;
}

.pct {
  flex-shrink: 0;
  min-width: 38px;
  text-align: right;
  font-size: 0.85rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

/* Barre fine d'avancement */
.piste {
  height: 4px;
  margin-top: 8px;
  background: var(--surface-douce);
  border-radius: 2px;
  overflow: hidden;
}
.remplissage {
  height: 100%;
  background: var(--ion-color-primary);
  border-radius: 2px;
  transition: width 0.25s ease;
}

/* Panneau d'actions */
.details {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid var(--bordure);
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.btn {
  padding: 6px 12px;
  font: inherit;
  font-size: 0.8rem;
  font-weight: 500;
  color: var(--encre);
  background: var(--fond-carte);
  border: 1px solid var(--bordure-forte);
  border-radius: 8px;
  cursor: pointer;
}
.btn:hover {
  background: var(--surface-douce);
}
.btn.actif {
  color: var(--ion-color-danger-contrast);
  background: var(--alerte);
  border-color: var(--alerte);
}
.btn-danger:hover {
  color: var(--ion-color-danger);
  background: color-mix(in srgb, var(--ion-color-danger) 12%, var(--fond-carte));
  border-color: color-mix(in srgb, var(--ion-color-danger) 35%, var(--bordure));
}
.btn-principal {
  color: var(--ion-color-primary-contrast);
  background: var(--accent);
  border-color: var(--accent);
}
.btn-principal:hover {
  background: color-mix(in srgb, var(--accent) 82%, #000000);
}
.btn:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.curseur {
  display: flex;
  align-items: center;
  gap: 10px;
}
.curseur-label {
  font-size: 0.76rem;
  color: var(--encre-douce);
}
.curseur input {
  flex: 1;
  accent-color: var(--accent);
}

/* Formulaire de sous-tâche */
.form-enfant {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.champ {
  min-height: 34px;
  padding: 4px 8px;
  font: inherit;
  font-size: 0.85rem;
  color: var(--encre);
  background: var(--fond-carte);
  border: 1px solid var(--bordure-forte);
  border-radius: 8px;
  box-sizing: border-box;
}
.champ:focus {
  outline: 2px solid var(--accent);
  outline-offset: 1px;
  border-color: var(--accent);
}
.champ-titre {
  flex: 1 1 100%;
}
.champ-court {
  width: 72px;
}

/* Sous-tâches */
.enfants {
  margin: 0 0 0 12px;
  padding-left: 10px;
  border-left: 2px solid var(--bordure);
}

@media (prefers-reduced-motion: reduce) {
  .tache,
  .remplissage,
  .chevron svg {
    transition: none;
  }
}

.rappel-modal {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.rappel-modal h2 {
  margin: 4px 0;
  font-size: 1.1rem;
  color: var(--encre);
}

.rappel-interrupteur {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 0.9rem;
}

.rappel-interrupteur input {
  width: 20px;
  height: 20px;
  accent-color: var(--accent);
}

.rappel-champs {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.rappel-champ {
  display: flex;
  flex-direction: column;
  gap: 7px;
  color: var(--encre-douce);
  font-size: 0.85rem;
}

.rappel-champ .champ {
  width: 100%;
  min-height: 42px;
}

.rappel-info,
.rappel-erreur,
.rappel-succes {
  margin: 0;
  font-size: 0.85rem;
}

.rappel-info {
  color: var(--encre-douce);
}

.rappel-erreur {
  color: var(--erreur-texte);
}

.rappel-succes {
  color: var(--ion-color-success);
}

/* Détail de la tâche */
.detail-tache {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.detail-entete {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.detail-entete h2 {
  margin: 2px 0 0;
  color: var(--text-principal);
  font-size: 1.15rem;
}

.detail-type {
  margin: 0;
  color: var(--text-doux);
  font-size: 0.72rem;
}

.detail-pct {
  min-width: 48px;
  height: 48px;
  display: grid;
  place-items: center;
  border: 4px solid var(--ion-color-primary);
  border-radius: 50%;
  color: var(--text-principal);
  font-size: 0.78rem;
  font-weight: 700;
}

.detail-piste {
  height: 7px;
  overflow: hidden;
  border-radius: 99px;
  background: var(--surface-douce);
}

.detail-piste span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--ion-color-primary);
}

.detail-infos {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.detail-infos div {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 10px;
  border: 1px solid var(--bordure);
  border-radius: 9px;
  background: var(--fond-carte);
}

.detail-infos span {
  color: var(--text-doux);
  font-size: 0.68rem;
}

.detail-infos strong {
  color: var(--text-principal);
  font-size: 0.78rem;
}

.detail-controles {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.detail-supprimer {
  align-self: flex-start;
}

/* Modale de détail */
.ion-modal {
  --ion-background-color: var(--fond-carte);
}

.detail-modal .ion-header {
  background: var(--surface-douce);
  border-bottom: 1px solid var(--bordure);
}

.detail-modal .ion-toolbar {
  padding: 0 16px;
}

.detail-modal .ion-title {
  font-size: 1.1rem;
  font-weight: 500;
  color: var(--ion-text-color);
}

.detail-modal .ion-buttons {
  margin-left: auto;
}

.detail-modal .ion-content {
  padding: 0;
}

.detail-modal .detail-tache {
  padding: 16px;
}

.detail-modal .detail-entete {
  margin-bottom: 12px;
}

.detail-modal .detail-pct {
  font-size: 0.9rem;
}

.detail-modal .detail-infos {
  grid-template-columns: 1fr;
}

.detail-modal .detail-infos div {
  flex-direction: row;
  justify-content: space-between;
}

.detail-modal .detail-controles {
  margin-top: 12px;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.detail-modal .btn-danger.detail-supprimer {
  margin-top: 0;
}
</style>
