<template>
  <ion-page>
    <ion-tabs>
      <ion-router-outlet />

      <ion-tab-bar slot="bottom" class="barre-tabs">
        <ion-tab-button tab="taches" href="/tabs/taches">
          <ion-icon :icon="checkmarkCircleOutline" />
          <ion-label>Tâches</ion-label>
        </ion-tab-button>

        <ion-tab-button tab="projets" href="/tabs/projets">
          <ion-icon :icon="folderOutline" />
          <ion-label>Projets</ion-label>
        </ion-tab-button>
      </ion-tab-bar>
    </ion-tabs>
  </ion-page>
</template>

<script setup lang="ts">
import {
  IonPage,
  IonTabs,
  IonRouterOutlet,
  IonTabBar,
  IonTabButton,
  IonIcon,
  IonLabel,
} from "@ionic/vue";
import { checkmarkCircleOutline, folderOutline } from "ionicons/icons";
</script>

<style scoped>
.barre-tabs {
  height: 68px;
  padding-bottom: env(safe-area-inset-bottom);
  --background: var(--fond-carte);
  --border: 1px solid var(--bordure);
  box-shadow: 0 -4px 16px rgba(8, 16, 31, 0.12);
}

ion-tab-button {
  --color: var(--text-doux);
  --color-selected: var(--ion-color-primary);
  font-size: 0.72rem;
}

ion-tab-button ion-icon {
  width: 21px;
  height: 21px;
}
</style>