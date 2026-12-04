<script setup lang="ts">

import { ref } from 'vue';
import { IonButton } from '@ionic/vue';
import { Capacitor } from '@capacitor/core';

import {
  signInWithPopup,
  signInAnonymously,
  signInWithCredential,
  GoogleAuthProvider,
} from 'firebase/auth';

import { FirebaseAuthentication } from '@capacitor-firebase/authentication';
import { auth, googleProvider } from '@/services/firebase';

const chargement = ref(false);
const erreurMsg = ref('');

const connexionGoogle = async () => {
  erreurMsg.value = '';
  chargement.value = true;

  try {
    if (Capacitor.isNativePlatform()) {
      // 1. Connexion Google native Android
      const resultat = await FirebaseAuthentication.signInWithGoogle({
        skipNativeAuth: true,
      });

      // 2. Récupération du jeton Google
      const idToken = resultat.credential?.idToken;

      if (!idToken) {
        throw new Error(
          "Google n'a pas retourné de jeton d'identification.",
        );
      }

      // 3. Connexion à Firebase JavaScript
      const credential = GoogleAuthProvider.credential(idToken);

      await signInWithCredential(auth, credential);
    } else {
      // Navigateur : ancienne méthode conservée
      await signInWithPopup(auth, googleProvider);
    }
  } catch (err) {
    console.error('Erreur connexion Google :', err);

    erreurMsg.value =
      err instanceof Error
        ? err.message
        : 'Erreur de connexion Google.';
  } finally {
    chargement.value = false;
  }
};

const connexionAnonyme = async () => {
  erreurMsg.value = '';
  chargement.value = true;

  try {
    await signInAnonymously(auth);
  } catch (err) {
    erreurMsg.value =
      err instanceof Error
        ? err.message
        : 'Erreur d’accès rapide.';
  } finally {
    chargement.value = false;
  }
};
</script>

<template>
  <section class="bloc-connexion">
    <h2 class="titre-connexion">Connexion</h2>
    <p class="texte-connexion">
      Connectez-vous pour synchroniser vos projets et tâches sur Firestore.
    </p>

    <div class="actions-connexion">
      <ion-button :disabled="chargement" @click="connexionGoogle">
        Continuer avec Google
      </ion-button>
      <ion-button fill="outline" :disabled="chargement" @click="connexionAnonyme">
        Accès rapide
      </ion-button>
    </div>

    <p v-if="erreurMsg" class="erreur-connexion">{{ erreurMsg }}</p>
  </section>
</template>

<style scoped>
.bloc-connexion {
  max-width: 420px;
  margin: 32px auto;
  padding: 20px;
  border: 1px solid var(--bordure);
  border-radius: 4px;
  background: var(--fond-carte);
  text-align: center;
}

.titre-connexion {
  margin: 0 0 8px;
  font-size: 18px;
  font-weight: 600;
  color: var(--text-principal);
}

.texte-connexion {
  margin: 0 0 16px;
  font-size: 13px;
  color: var(--text-doux);
}

.actions-connexion {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.erreur-connexion {
  margin-top: 12px;
  font-size: 12px;
  color: var(--erreur-texte);
}
</style>