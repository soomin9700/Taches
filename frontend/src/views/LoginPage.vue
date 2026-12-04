<script setup lang="ts">
import { ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import {
  IonButton,
  IonContent,
  IonIcon,
  IonPage,
  IonSpinner,
} from "@ionic/vue";
import {
  cloudDoneOutline,
  logoGoogle,
  notificationsOutline,
  timeOutline,
} from "ionicons/icons";
import { signInAnonymously } from "firebase/auth";
import { auth } from "@/services/firebase";
import { connecterAvecGoogle } from "@/services/connexionGoogle";

const router = useRouter();
const route = useRoute();

const chargementGoogle = ref(false);
const chargementInvite = ref(false);
const erreur = ref("");

const destination = () => {
  const redirection = route.query.redirect;

  if (
    typeof redirection === "string" &&
    redirection.startsWith("/") &&
    !redirection.startsWith("//")
  ) {
    return redirection;
  }

  return "/tabs/taches";
};

const terminer = async () => {
  await router.replace(destination());
};

const messageErreur = (e: unknown, defaut: string) => {
  const code = (e as { code?: string } | null)?.code ?? "";

  if (code.includes("popup-closed-by-user")) {
    return "La fenêtre de connexion a été fermée avant la fin.";
  }

  if (code.includes("popup-blocked")) {
    return "Le navigateur a bloqué la fenêtre Google. Autorisez les pop-ups puis réessayez.";
  }

  if (code.includes("network-request-failed")) {
    return "Connexion impossible. Vérifiez votre connexion internet.";
  }

  return e instanceof Error && e.message ? e.message : defaut;
};

const connexionGoogle = async () => {
  erreur.value = "";
  chargementGoogle.value = true;

  try {
    await connecterAvecGoogle();
    await terminer();
  } catch (e) {
    console.error("Erreur connexion Google :", e);
    erreur.value = messageErreur(e, "Impossible de se connecter avec Google.");
  } finally {
    chargementGoogle.value = false;
  }
};

const connexionAnonyme = async () => {
  erreur.value = "";
  chargementInvite.value = true;

  try {
    await signInAnonymously(auth);
    await terminer();
  } catch (e) {
    console.error("Erreur connexion invité :", e);
    erreur.value = messageErreur(e, "Impossible de démarrer une session invité.");
  } finally {
    chargementInvite.value = false;
  }
};
</script>

<template>
  <ion-page class="page-connexion">
    <ion-content :fullscreen="true" class="contenu-connexion">
      <div class="fond-connexion">
        <main class="carte-connexion">
          <header class="entete-connexion">
            <div class="logo" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M9 11l3 3L22 4" />
                <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
              </svg>
            </div>

            <p class="sur-titre">Bienvenue sur To Do List</p>
            <h2>Connectez-vous</h2>
            <!-- <p class="sous-titre">
              Retrouvez vos projets, suivez vos tâches et gardez un œil sur
              votre progression, où que vous soyez.
            </p> -->
          </header>

          <!-- <ul class="avantages">
            <li>
              <span class="puce">
                <ion-icon :icon="cloudDoneOutline" aria-hidden="true" />
              </span>
              Vos projets synchronisés en toute sécurité
            </li>
            <li>
              <span class="puce">
                <ion-icon :icon="timeOutline" aria-hidden="true" />
              </span>
              Suivi du temps et de l’avancement
            </li>
            <li>
              <span class="puce">
                <ion-icon :icon="notificationsOutline" aria-hidden="true" />
              </span>
              Rappels pour ne rien oublier
            </li>
          </ul> -->

          <div class="actions-connexion">
            <ion-button
              expand="block"
              class="bouton-connexion bouton-google"
              :disabled="chargementGoogle || chargementInvite"
              @click="connexionGoogle"
            >
              <ion-spinner
                v-if="chargementGoogle"
                slot="start"
                name="crescent"
                aria-hidden="true"
              />
              <ion-icon v-else slot="start" :icon="logoGoogle" aria-hidden="true" />
              Continuer avec Google
            </ion-button>

            <div class="separateur"><span>ou</span></div>

            <ion-button
              expand="block"
              fill="outline"
              class="bouton-connexion bouton-invite"
              :disabled="chargementGoogle || chargementInvite"
              @click="connexionAnonyme"
            >
              Continuer en mode invité
            </ion-button>

            <!-- <p class="note-invite">
              Le mode invité crée un espace local. Connectez-vous avec Google
              pour synchroniser vos données entre vos appareils.
            </p> -->
          </div>

          <p v-if="erreur" class="erreur-connexion" role="alert">
            {{ erreur }}
          </p>

          <!-- <p class="pied-connexion">
            PLannifieez votre journée
          </p> -->
        </main>
      </div>
    </ion-content>
  </ion-page>
</template>

<style scoped>
.page-connexion {
  --background: var(--fond-page);
}

.contenu-connexion {
  --background:
    radial-gradient(
      circle at 12% 10%,
      color-mix(in srgb, var(--ion-color-primary) 24%, transparent),
      transparent 42%
    ),
    radial-gradient(
      circle at 88% 85%,
      color-mix(in srgb, var(--ion-color-secondary) 22%, transparent),
      transparent 45%
    ),
    linear-gradient(160deg, var(--fond-page), var(--surface-douce));
}

.fond-connexion {
  min-height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 28px 16px calc(28px + env(safe-area-inset-bottom));
}

.carte-connexion {
  width: 100%;
  max-width: 440px;
  padding: 30px 26px 24px;
  border: 1px solid var(--bordure);
  border-radius: 24px;
  background: color-mix(in srgb, var(--fond-carte) 94%, transparent);
  box-shadow: var(--ombre-carte-forte);
  backdrop-filter: blur(12px);
}

.entete-connexion {
  text-align: center;
}

.logo {
  width: 58px;
  height: 58px;
  display: grid;
  place-items: center;
  margin: 0 auto 16px;
  border-radius: 18px;
  background: color-mix(in srgb, var(--ion-color-primary) 16%, var(--fond-carte));
  color: var(--ion-color-primary);
}

.logo svg {
  width: 30px;
  height: 30px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.sur-titre {
  margin: 0 0 4px;
  color: var(--ion-color-primary);
  font-size: 0.76rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

h1 {
  margin: 0;
  color: var(--text-principal);
  font-size: 1.6rem;
  line-height: 1.2;
}

.sous-titre {
  margin: 10px auto 0;
  max-width: 340px;
  color: var(--text-doux);
  font-size: 0.88rem;
  line-height: 1.5;
}

.avantages {
  display: grid;
  gap: 10px;
  margin: 22px 0;
  padding: 0;
  list-style: none;
}

.avantages li {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--ion-text-color);
  font-size: 0.84rem;
}

.puce {
  width: 30px;
  height: 30px;
  flex: 0 0 30px;
  display: grid;
  place-items: center;
  border-radius: 9px;
  background: color-mix(in srgb, var(--ion-color-primary) 12%, var(--fond-carte));
  color: var(--ion-color-primary);
}

.puce ion-icon {
  width: 17px;
  height: 17px;
}

.actions-connexion {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.bouton-connexion {
  min-height: 48px;
  margin: 0;
  font-size: 0.92rem;
  font-weight: 600;
  text-transform: none;
  --border-radius: 12px;
  --box-shadow: none;
}

.bouton-google {
  --background: var(--ion-color-primary);
  --background-hover: var(--ion-color-primary-tint);
  --color: var(--ion-color-primary-contrast);
}

.bouton-google ion-icon {
  font-size: 20px;
}

.bouton-invite {
  --border-width: 1.5px;
  --border-color: var(--bordure-forte);
  --color: var(--ion-color-primary);
}

.separateur {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 2px 0;
  color: var(--text-doux);
  font-size: 0.68rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.separateur::before,
.separateur::after {
  content: "";
  height: 1px;
  flex: 1;
  background: var(--bordure);
}

.note-invite {
  margin: 2px 0 0;
  color: var(--text-doux);
  font-size: 0.72rem;
  line-height: 1.45;
  text-align: center;
}

.erreur-connexion {
  margin: 16px 0 0;
  padding: 10px 12px;
  border: 1px solid var(--erreur-bordure);
  border-radius: 10px;
  background: var(--erreur-fond);
  color: var(--erreur-texte);
  font-size: 0.8rem;
  line-height: 1.4;
}

.pied-connexion {
  margin: 20px 0 0;
  color: var(--text-doux);
  font-size: 0.68rem;
  line-height: 1.45;
  text-align: center;
}

@media (max-width: 380px) {
  .carte-connexion {
    padding: 24px 18px 20px;
  }

  h1 {
    font-size: 1.4rem;
  }
}
</style>
