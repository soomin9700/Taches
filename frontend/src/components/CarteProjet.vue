<script setup lang="ts">
import type { Projet, StatsProjet } from '@/types/taches';
import { formatDuree } from '@/utils/format';
import { computed } from 'vue';

const props = defineProps<{
  projet: Projet;
  stats: StatsProjet;
}>();

const emit = defineEmits<{
  (e: 'selectionner', id: string): void;
  (e: 'archiver', id: string): void;
  (e: 'supprimer', id: string): void;
}>();

const avancement = computed(() =>
  Math.min(100, Math.max(0, props.stats.avancement || 0))
);
const tempsRestant = computed(
  () => props.stats.dureeEstimee - props.stats.tempsPasse
);
const depasse = computed(() => tempsRestant.value < 0);
const periode = computed(() => {
  const { debut, fin } = props.stats;
  if (!debut && !fin) return 'Sans dates';
  return `${debut || '…'} à ${fin || '…'}`;
});
</script>

<template>
  <article class="card">
    <header class="card-haut">
      <h3 class="titre">
        <button
          type="button"
          class="titre-lien"
          :title="projet.nom"
          @click="emit('selectionner', projet.id)"
        >
          {{ projet.nom }}
        </button>
      </h3>
      <div class="actions">
        <button
          type="button"
          class="icone"
          :aria-label="`Archiver ${projet.nom}`"
          @click="emit('archiver', projet.id)"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 8v13H3V8M1 3h22v5H1zM10 12h4" /></svg>
        </button>
        <button
          type="button"
          class="icone icone-danger"
          :aria-label="`Supprimer ${projet.nom}`"
          @click="emit('supprimer', projet.id)"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6" /></svg>
        </button>
      </div>
    </header>

    <div class="card-corps">
      <!-- Anneau en CSS pur (conic-gradient) -->
      <div
        class="anneau"
        role="progressbar"
        :aria-valuenow="avancement"
        aria-valuemin="0"
        aria-valuemax="100"
        :aria-label="`Avancement de ${projet.nom}`"
        :style="{ '--p': avancement }"
      >
        <span class="anneau-texte">{{ avancement }}%</span>
      </div>

      <dl class="chiffres">
        <div class="chiffre">
          <dt>Tâches</dt>
          <dd>{{ stats.nbTachesRacines }}</dd>
        </div>
        <!-- <div class="chiffre">
          <dt> passé</dt>
          <dd>{{ formatDuree(stats.tempsPasse) }}</dd>
        </div>
        <div class="chiffre">
          <dt>{{ depasse ? 'Dépassement' : 'Restant' }}</dt>
          <dd :class="{ depasse }">{{ formatDuree(Math.abs(tempsRestant)) }}</dd>
        </div> -->
      </dl>
    </div>

    <footer class="card-pied">
      <!-- <span class="pastille" :class="{ fini: avancement >= 100 }" /> -->
      <!-- <span>{{ avancement >= 100 ? 'Terminé' : 'En cours' }}</span> -->
      <span class="periode">{{ periode }}</span>
    </footer>
  </article>
</template>

<style scoped>
.card {
  --encre: var(--ion-text-color);
  --encre-douce: var(--text-doux);
  --accent: var(--ion-color-primary);
  --alerte: var(--ion-color-danger);

  position: relative;
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 16px 16px 12px;
  background: var(--fond-carte);
  border: 1px solid var(--bordure);
  border-radius: 12px;
  color: var(--encre);
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
  width: 47%;
}
.card:hover { border-color: var(--bordure-forte); box-shadow: var(--ombre-carte); }
.card:focus-within { border-color: var(--accent); }

/* En-tête */
.card-haut { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.titre { margin: 0; min-width: 0; font-size: 1rem; font-weight: 650; }
.titre-lien {
  all: unset;
  display: block;
  cursor: pointer;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
/* Toute la carte est cliquable */
.titre-lien::after { content: ''; position: absolute; inset: 0; border-radius: 12px; }
.titre-lien:focus-visible::after { outline: 2px solid var(--accent); outline-offset: 2px; }

.actions { position: relative; z-index: 1; display: flex; gap: 2px; opacity: 0; transition: opacity 0.15s ease; }
.card:hover .actions, .card:focus-within .actions { opacity: 1; }
@media (hover: none) { .actions { opacity: 1; } }

.icone {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  padding: 0;
  color: var(--encre-douce);
  background: transparent;
  border: 0;
  border-radius: 6px;
  cursor: pointer;
}
.icone svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.icone:hover { background: var(--surface-douce); color: var(--encre); }
.icone-danger:hover { background: var(--erreur-fond); color: var(--alerte); }
.icone:focus-visible { outline: 2px solid var(--accent); }

/* Corps */
.card-corps { display: flex; align-items: center; gap: 18px; }

.anneau {
  --p: 0;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  width: 68px;
  height: 68px;
  border-radius: 50%;
  background: conic-gradient(var(--accent) calc(var(--p) * 1%), var(--surface-douce) 0);
}
.anneau-texte {
  display: grid;
  place-items: center;
  width: 52px;
  height: 52px;
  border-radius: 50%;
  background: var(--fond-carte);
  font-size: 0.9rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.chiffres {
  flex: 1;
  min-width: 0;
  /* display: grid; */
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  margin: 0;
}
.chiffre dt { font-size: 0.72rem; color: var(--encre-douce); }
.chiffre dd {
  margin: 2px 0 0;
  font-size: 0.92rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.chiffre dd.depasse { color: var(--alerte); }

/* Pied */
.card-pied {
  display: flex;
  align-items: center;
  gap: 6px;
  padding-top: 10px;
  border-top: 1px solid var(--bordure);
  font-size: 0.76rem;
  color: var(--encre-douce);
}
.pastille { width: 7px; height: 7px; border-radius: 50%; background: var(--ion-color-warning); }
.pastille.fini { background: var(--accent); }
.periode { margin-left: auto; font-variant-numeric: tabular-nums; }

@media (prefers-reduced-motion: reduce) {
  .card, .actions { transition: none; }
}
</style>