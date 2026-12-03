<script setup lang="ts">
import type { Projet } from '@/types/taches';
import type { StatsProjet } from '@/types/taches';
import { formatDuree } from '@/utils/format';

defineProps<{
  projet: Projet;
  stats: StatsProjet;
}>();

const emit = defineEmits<{
  (e: 'selectionner', id: string): void;
  (e: 'archiver', id: string): void;
  (e: 'supprimer', id: string): void;
}>();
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
          class="icone "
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

    <div class="barre-fond">
      <div
        class="barre-remplissage"
        :style="{ width: stats.avancement + '%' }"
      ></div>
    </div>

    <div class="carte-meta">
      <span>{{ formatDuree(stats.tempsPasse) }} / {{ formatDuree(stats.dureeEstimee) }}</span>
      <span>{{ stats.nbTachesRacines }} tâche(s)</span>
      <span v-if="stats.debut || stats.fin">
        {{ stats.debut || '...' }} → {{ stats.fin || '...' }}
      </span>
    </div>

    <div class="carte-actions" @click.stop>
      <button type="button" class="btn-mini" @click="emit('archiver', projet.id)">
        Archiver
      </button>
      <button type="button" class="btn-mini" @click="emit('supprimer', projet.id)">
        Supprimer
      </button>
    </div>
  </article>
</template>

<style scoped>
.carte-projet {
  border: 1px solid #d4d4d8;
  background: #ffffff;
  padding: 14px;
  border-radius: 4px;
  cursor: pointer;
}

.carte-projet:hover {
  border-color: #18181b;
}

.carte-haut {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.nom-projet {
  font-size: 15px;
  font-weight: 600;
  color: #18181b;
}

.pourcent {
  font-size: 14px;
  font-weight: 600;
  color: #18181b;
  font-variant-numeric: tabular-nums;
}

.barre-fond {
  height: 4px;
  background: #e4e4e7;
  margin: 8px 0;
  border-radius: 2px;
  overflow: hidden;
}

.barre-remplissage {
  height: 100%;
  background: #18181b;
  transition: width 0.2s;
}

.carte-meta {
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 12px;
  color: #52525b;
  font-variant-numeric: tabular-nums;
}

.carte-actions {
  display: flex;
  gap: 6px;
  margin-top: 10px;
}

.btn-mini {
  background: #ffffff;
  color: #18181b;
  border: 1px solid #d4d4d8;
  padding: 3px 8px;
  font-size: 11px;
  border-radius: 3px;
  cursor: pointer;
}

.btn-mini:hover {
  background: #f4f4f5;
}
</style>