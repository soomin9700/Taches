<script setup lang="ts">
import { ref, computed, onBeforeUnmount } from "vue";
import { IonIcon } from "@ionic/vue";
import { attachOutline, documentOutline, downloadOutline, trashOutline, imageOutline } from "ionicons/icons";
import type { FichierJoint } from "@/types/taches";

const props = defineProps<{ fichiers?: FichierJoint[] | null }>();
const emit = defineEmits<{ (event: "modifier", fichiers: FichierJoint[]): void }>();

const erreur = ref("");
const chargement = ref(false);
const fichiers = computed(() => props.fichiers ?? []);
const urlCache = new Map<string, string>();

const creerId = () => {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
};

const obtenirUrl = (fichier: FichierJoint) => {
  if (!urlCache.has(fichier.id)) {
    const blob = new Blob([Uint8Array.from(fichier.contenu ?? [])], {
      type: fichier.type_mime || "application/octet-stream",
    });
    urlCache.set(fichier.id, URL.createObjectURL(blob));
  }
  return urlCache.get(fichier.id)!;
};

const estImage = (fichier: FichierJoint) =>
  fichier.type_mime?.toLowerCase().startsWith("image/");

const ajouterFichiers = async (evenement: Event) => {
  const cible = evenement.target as HTMLInputElement;
  const selection = Array.from(cible.files ?? []);
  if (!selection.length) return;

  erreur.value = "";
  chargement.value = true;

  try {
    const nouveaux: FichierJoint[] = [];
    for (const fichier of selection) {
      if (fichier.size > 700_000) {
        throw new Error(`« ${fichier.name} » dépasse la limite recommandée de 700 Ko.`);
      }
      const tampon = await fichier.arrayBuffer();
      nouveaux.push({
        id: creerId(),
        nom: fichier.name,
        type_mime: fichier.type || "application/octet-stream",
        contenu: Array.from(new Uint8Array(tampon)),
      });
    }
    emit("modifier", [...fichiers.value, ...nouveaux]);
  } catch (e) {
    erreur.value = e instanceof Error ? e.message : "Impossible d’ajouter le fichier.";
  } finally {
    chargement.value = false;
    cible.value = "";
  }
};

const supprimerFichier = (id: string) => {
  const url = urlCache.get(id);
  if (url) URL.revokeObjectURL(url);
  urlCache.delete(id);
  emit("modifier", fichiers.value.filter((fichier) => fichier.id !== id));
};

const telechargerFichier = (fichier: FichierJoint) => {
  const lien = document.createElement("a");
  lien.href = obtenirUrl(fichier);
  lien.download = fichier.nom;
  document.body.appendChild(lien);
  lien.click();
  lien.remove();
};

onBeforeUnmount(() => {
  urlCache.forEach((url) => URL.revokeObjectURL(url));
  urlCache.clear();
});
</script>

<template>
  <section class="piece-jointes">
    <div class="entete-pieces">
      <strong>Pièces jointes</strong>
      <label class="bouton-ajout" :aria-label="chargement ? 'Lecture du fichier' : 'Ajouter une pièce jointe'">
        <IonIcon :icon="attachOutline" />
        <input type="file" multiple :disabled="chargement" @change="ajouterFichiers" />
      </label>
    </div>

    <p v-if="erreur" class="erreur-piece">{{ erreur }}</p>

    <div v-if="fichiers.length" class="liste-pieces">
      <article v-for="fichier in fichiers" :key="fichier.id" class="piece">
        <button v-if="estImage(fichier)" type="button" class="apercu-image" @click="telechargerFichier(fichier)">
          <img :src="obtenirUrl(fichier)" :alt="fichier.nom" />
        </button>

        <button v-else type="button" class="fiche-document" @click="telechargerFichier(fichier)">
          <IonIcon :icon="documentOutline" />
        </button>

        <button type="button" class="infos-piece" @click="telechargerFichier(fichier)">
          <strong>{{ fichier.nom }}</strong>
          <span>
            <IonIcon :icon="downloadOutline" /> Télécharger
          </span>
        </button>

        <button
          type="button"
          class="supprimer-piece"
          :aria-label="`Supprimer ${fichier.nom}`"
          @click="supprimerFichier(fichier.id)"
        >
          <IonIcon :icon="trashOutline" />
        </button>
      </article>
    </div>

    <p v-else class="aucune-piece">Aucun fichier joint.</p>
  </section>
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
  background: var(--text-principal);
  color: #fff;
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

.erreur-piece { color: #dc2626; }

.liste-pieces {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.piece {
  min-width: 0;
  display: grid;
  grid-template-columns: 58px minmax(0, 1fr) 30px;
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
  background: color-mix(in srgb, var(--text-principal) 10%, var(--fond-carte));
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
  color: var(--accent-violet);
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

.supprimer-piece {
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

.supprimer-piece ion-icon {
  width: 15px;
  height: 15px;
}

.supprimer-piece:hover {
  background: #fee2e2;
  color: #dc2626;
}

@media (max-width: 430px) {
  .liste-pieces { grid-template-columns: 1fr; }
}
</style>
