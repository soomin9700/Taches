<script setup lang="ts">
import { IonIcon } from "@ionic/vue";
import {
  attachOutline,
  closeOutline,
  documentOutline,
  downloadOutline,
  eyeOutline,
  trashOutline,
} from "ionicons/icons";
import { usePieceJointes } from "@/composables/usePieceJointes";
import type { FichierJoint } from "@/types/taches";

const props = defineProps<{ fichiers?: FichierJoint[] | null }>();
const emit = defineEmits<{
  (event: "modifier", fichiers: FichierJoint[]): void;
}>();

const {
  fichiers,
  erreur,
  chargement,
  telechargementEnCours,
  apercu,
  contenuTexte,
  chargementTexte,
  obtenirUrl,
  estImage,
  estVideo,
  estAudio,
  estPdf,
  estTexte,
  ouvrirApercu,
  fermerApercu,
  ajouterFichiers,
  supprimerFichier,
  telechargerFichier,
} = usePieceJointes(
  () => props.fichiers,
  (fichiersModifies) => emit("modifier", fichiersModifies),
);
</script>

<template>
  <section class="piece-jointes">
    <div class="entete-pieces">
      <strong>Pièces jointes</strong>
      <label
        class="bouton-ajout"
        :aria-label="
          chargement ? 'Lecture du fichier' : 'Ajouter une pièce jointe'
        "
      >
        <IonIcon :icon="attachOutline" />
        <input
          type="file"
          multiple
          :disabled="chargement"
          @change="ajouterFichiers"
        />
      </label>
    </div>

    <p v-if="erreur" class="erreur-piece">{{ erreur }}</p>

    <div v-if="fichiers.length" class="liste-pieces">
      <article v-for="fichier in fichiers" :key="fichier.id" class="piece">
        <button
          v-if="estImage(fichier)"
          type="button"
          class="apercu-image"
          :aria-label="`Ouvrir ${fichier.nom}`"
          @click="ouvrirApercu(fichier)"
        >
          <img :src="obtenirUrl(fichier)" :alt="fichier.nom" />
        </button>

        <button
          v-else
          type="button"
          class="fiche-document"
          :aria-label="`Ouvrir ${fichier.nom}`"
          @click="ouvrirApercu(fichier)"
        >
          <IonIcon :icon="documentOutline" />
        </button>

        <button
          type="button"
          class="infos-piece"
          :aria-label="`Ouvrir ${fichier.nom}`"
          @click="ouvrirApercu(fichier)"
        >
          <strong>{{ fichier.nom }}</strong>
          <span> <IonIcon :icon="eyeOutline" /> Ouvrir </span>
        </button>

        <button
          type="button"
          class="action-piece"
          :disabled="telechargementEnCours"
          :aria-label="`Télécharger ${fichier.nom}`"
          @click="telechargerFichier(fichier)"
        >
          <IonIcon :icon="downloadOutline" />
        </button>

        <button
          type="button"
          class="action-piece supprimer-piece"
          :aria-label="`Supprimer ${fichier.nom}`"
          @click="supprimerFichier(fichier.id)"
        >
          <IonIcon :icon="trashOutline" />
        </button>
      </article>
    </div>

    <p v-else class="aucune-piece">Aucun fichier joint.</p>
  </section>

  <Teleport to="body">
    <div
      v-if="apercu"
      class="apercu-overlay"
      role="dialog"
      aria-modal="true"
      :aria-label="`Aperçu de ${apercu.nom}`"
      @click.self="fermerApercu"
    >
      <section class="apercu-boite">
        <header class="apercu-entete">
          <strong :title="apercu.nom">{{ apercu.nom }}</strong>
          <div class="apercu-actions">
            <button
              type="button"
              class="apercu-action"
              :aria-label="`Télécharger ${apercu.nom}`"
              @click="telechargerFichier(apercu)"
            >
              <IonIcon :icon="downloadOutline" />
            </button>
            <button
              type="button"
              class="apercu-action"
              aria-label="Fermer l’aperçu"
              @click="fermerApercu"
            >
              <IonIcon :icon="closeOutline" />
            </button>
          </div>
        </header>

        <div class="apercu-contenu">
          <img
            v-if="estImage(apercu)"
            :src="obtenirUrl(apercu)"
            :alt="apercu.nom"
          />

          <iframe
            v-else-if="estPdf(apercu)"
            :src="obtenirUrl(apercu)"
            :title="apercu.nom"
          />

          <video
            v-else-if="estVideo(apercu)"
            :src="obtenirUrl(apercu)"
            controls
          />

          <audio
            v-else-if="estAudio(apercu)"
            :src="obtenirUrl(apercu)"
            controls
          />

          <pre v-else-if="estTexte(apercu)">{{
            chargementTexte ? "Chargement…" : contenuTexte
          }}</pre>

          <div v-else class="apercu-indisponible">
            <IonIcon :icon="documentOutline" />
            <p>Impossible d’afficher ce type de fichier dans l’application.</p>
            <button
              type="button"
              class="apercu-telecharger"
              @click="telechargerFichier(apercu)"
            >
              <IonIcon :icon="downloadOutline" />
              Télécharger
            </button>
          </div>
        </div>
      </section>
    </div>
  </Teleport>
</template>

<style scoped>
.piece-jointes {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.entete-pieces {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  color: var(--text-principal);
  font-size: 0.82rem;
}

.bouton-ajout {
  width: 38px;
  height: 38px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: var(--ion-color-primary);
  color: var(--ion-color-primary-contrast);
  cursor: pointer;
}

.bouton-ajout ion-icon {
  width: 19px;
  height: 19px;
}

.bouton-ajout input {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
}

.erreur-piece,
.aucune-piece {
  margin: 0;
  color: var(--text-doux);
  font-size: 0.76rem;
}

.erreur-piece {
  color: var(--ion-color-danger);
}

.liste-pieces {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.piece {
  min-width: 0;
  display: grid;
  grid-template-columns: 58px minmax(0, 1fr) 30px 30px;
  align-items: center;
  gap: 8px;
  min-height: 66px;
  padding: 6px;
  border: 1px solid var(--bordure);
  border-radius: 10px;
  background: var(--fond-carte);
}

.apercu-image,
.fiche-document {
  width: 58px;
  height: 52px;
  display: grid;
  place-items: center;
  overflow: hidden;
  border: 0;
  border-radius: 8px;
  background: color-mix(
    in srgb,
    var(--ion-color-primary) 10%,
    var(--fond-carte)
  );
  cursor: pointer;
}

.apercu-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.fiche-document ion-icon {
  width: 26px;
  height: 26px;
  color: var(--ion-color-primary);
}

.infos-piece {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
  border: 0;
  background: transparent;
  color: var(--text-principal);
  text-align: left;
  cursor: pointer;
}

.infos-piece strong {
  overflow: hidden;
  font-size: 0.76rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.infos-piece span {
  display: flex;
  align-items: center;
  gap: 3px;
  color: var(--text-doux);
  font-size: 0.66rem;
}

.infos-piece span ion-icon {
  width: 12px;
  height: 12px;
}

.action-piece {
  width: 30px;
  height: 30px;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--text-doux);
  cursor: pointer;
}

.action-piece ion-icon {
  width: 15px;
  height: 15px;
}

.action-piece:hover {
  background: var(--surface-douce);
  color: var(--text-principal);
}

.supprimer-piece:hover {
  background: var(--erreur-fond);
  color: var(--ion-color-danger);
}

/* --- Aperçu plein écran --- */
.apercu-overlay {
  position: fixed;
  inset: 0;
  z-index: 10000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: rgba(4, 10, 22, 0.72);
  backdrop-filter: blur(4px);
}

.apercu-boite {
  display: flex;
  flex-direction: column;
  width: min(980px, 100%);
  max-height: 100%;
  overflow: hidden;
  border: 1px solid var(--bordure);
  border-radius: 16px;
  background: var(--fond-carte);
  box-shadow: var(--ombre-carte-forte);
}

.apercu-entete {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border-bottom: 1px solid var(--bordure);
}

.apercu-entete strong {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  color: var(--text-principal);
  font-size: 0.86rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.apercu-actions {
  display: flex;
  gap: 6px;
}

.apercu-action {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: var(--surface-douce);
  color: var(--text-principal);
  cursor: pointer;
}

.apercu-action:hover {
  background: var(--surface-survol);
}

.apercu-action ion-icon {
  width: 17px;
  height: 17px;
}

.apercu-contenu {
  flex: 1;
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 12px;
  overflow: auto;
  background: var(--surface-douce);
}

.apercu-contenu img {
  max-width: 100%;
  max-height: 75vh;
  border-radius: 8px;
  object-fit: contain;
}

.apercu-contenu iframe {
  width: 100%;
  height: 75vh;
  border: 0;
  border-radius: 8px;
  background: #ffffff;
}

.apercu-contenu video {
  max-width: 100%;
  max-height: 75vh;
  border-radius: 8px;
}

.apercu-contenu audio {
  width: min(520px, 100%);
}

.apercu-contenu pre {
  width: 100%;
  max-height: 75vh;
  margin: 0;
  padding: 16px;
  overflow: auto;
  border-radius: 8px;
  background: var(--fond-carte);
  color: var(--ion-text-color);
  font-size: 0.8rem;
  line-height: 1.5;
  white-space: pre-wrap;
  word-break: break-word;
}

.apercu-indisponible {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 28px;
  color: var(--text-doux);
  text-align: center;
}

.apercu-indisponible ion-icon {
  width: 48px;
  height: 48px;
  color: var(--ion-color-primary);
}

.apercu-indisponible p {
  margin: 0;
  font-size: 0.85rem;
}

.apercu-telecharger {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 9px 16px;
  border: 0;
  border-radius: 10px;
  background: var(--ion-color-primary);
  color: var(--ion-color-primary-contrast);
  font: inherit;
  font-size: 0.84rem;
  font-weight: 600;
  cursor: pointer;
}

.apercu-telecharger ion-icon {
  width: 16px;
  height: 16px;
  color: inherit;
}

@media (max-width: 430px) {
  .liste-pieces {
    grid-template-columns: 1fr;
  }
}
</style>
