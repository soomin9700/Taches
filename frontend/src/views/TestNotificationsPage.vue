<script setup lang="ts">
import { ref, computed, inject } from "vue";
import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import type { RefresherCustomEvent } from "@ionic/vue";
import { TachesStoreKey } from "@/composables/useTaches";
import { preparerNotificationsQuotidiennes } from "@/services/notificationLogic";

const storeTaches = inject(TachesStoreKey);

const dateTest = ref("2026-12-02");

const rafraichir = async (event: RefresherCustomEvent) => {
  try {
    await storeTaches?.value?.rafraichir();
  } catch (error) {
    console.error("Erreur lors du rafraîchissement :", error);
  } finally {
    await event.target.complete();
  }
};

const projets = computed(() => storeTaches?.value?.projets ?? []);

const taches = computed(() => storeTaches?.value?.taches ?? []);

const notifications = computed(() =>
  preparerNotificationsQuotidiennes(
    projets.value,
    taches.value,
    dateTest.value,
  ),
);

// État du test Android
const resultatTest = ref("");

async function testerNotificationLocale() {
  try {
    if (!Capacitor.isNativePlatform()) {
      resultatTest.value =
        "Ce test doit être effectué dans l'application Android.";
      return;
    }

    // Vérifier et demander l'autorisation
    let permission = await LocalNotifications.checkPermissions();

    if (permission.display !== "granted") {
      permission = await LocalNotifications.requestPermissions();
    }

    if (permission.display !== "granted") {
      resultatTest.value = "Autorisation des notifications refusée.";
      return;
    }

    // Programmer une notification dans une minute
    const resultat = await LocalNotifications.schedule({
      notifications: [
        {
          id: 987654321,
          title: "Gargote Mobile",
          body: "Bravo ! Ta première notification locale fonctionne.",
          schedule: {
            at: new Date(Date.now() + 60 * 1000),
            allowWhileIdle: true,
          },
          isExactNotification: true,
          isExactMandatory: true,
        },
      ],
    });

    resultatTest.value = resultat.warning
      ? `Notification programmée, mais attention : ${resultat.warning.message}`
      : "Notification programmée ! Attends environ une minute.";
  } catch (erreur) {
    console.error("Erreur notification locale :", erreur);
    resultatTest.value = `Erreur : ${String(erreur)}`;
  }
}
</script>

<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-title>Test des notifications</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <ion-refresher slot="fixed" @ionRefresh="rafraichir">
        <ion-refresher-content />
      </ion-refresher>

      <h2>Simulation quotidienne</h2>

      <ion-card>
        <ion-card-header>
          <ion-card-title>Test Android</ion-card-title>
        </ion-card-header>

        <ion-card-content>
          <ion-button expand="block" @click="testerNotificationLocale">
            Tester une notification dans 1 minute
          </ion-button>

          <p v-if="resultatTest">{{ resultatTest }}</p>
        </ion-card-content>
      </ion-card>

      <p>Choisis une date pour simuler les notifications.</p>

      <!-- <ion-input
        v-model="dateTest"
        type="date"
        label="Date de simulation"
        label-placement="stacked"
        fill="outline"
      /> -->
      <input
        v-model="dateTest"
        type="date"
        style="display: block; margin: 15px 0; padding: 10px; font-size: 16px"
      />
      <p>Date sélectionnée : {{ dateTest }}</p>

      <h3>Notifications préparées : {{ notifications.length }}</h3>

      <ion-card v-for="notification in notifications" :key="notification.id">
        <ion-card-header>
          <ion-card-title>{{ notification.titre }}</ion-card-title>
          <ion-card-subtitle>
            {{ notification.corps.split("\n")[0] }}
          </ion-card-subtitle>
        </ion-card-header>

        <ion-card-content>
          <p style="white-space: pre-line">
            {{ notification.corps }}
          </p>

          <p>Début : {{ notification.dateDebutProjet ?? "Non défini" }}</p>
          <p>Fin : {{ notification.dateFinProjet ?? "Non définie" }}</p>
        </ion-card-content>
      </ion-card>

      <ion-card v-if="notifications.length === 0">
        <ion-card-content>
          Aucune notification pour cette date.
        </ion-card-content>
      </ion-card>
    </ion-content>
  </ion-page>
</template>
