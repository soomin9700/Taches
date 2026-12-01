import { getApp } from "firebase/app";
import {
  getMessaging,
  getToken,
  isSupported,
  onMessage,
  type MessagePayload,
} from "firebase/messaging";

import { doc, setDoc, serverTimestamp, getDoc } from "firebase/firestore";
import { db } from "@/services/firebase";

import { type PluginListenerHandle } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';

export async function activerNotifications(): Promise<string | null> {
  if (!("Notification" in window) || !("serviceWorker" in navigator)) {
    throw new Error("Ce navigateur ne supporte pas les notifications.");
  }

  if (!(await isSupported())) {
    throw new Error("Firebase Messaging n’est pas supporté.");
  }

  const permission = await Notification.requestPermission();

  if (permission !== "granted") {
    return null;
  }

  // 1. Enregistrer le Service Worker
  await navigator.serviceWorker.register("/firebase-messaging-sw.js");

  // 2. Attendre qu'il soit actif
  const registration = await navigator.serviceWorker.ready;

  // 3. Initialiser Firebase Messaging
  const messaging = getMessaging(getApp());

  // 4. Récupérer le token FCM
  const token = await getToken(messaging, {
    vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY,
    serviceWorkerRegistration: registration,
  });

  if (!token) {
    throw new Error("Impossible de récupérer le token FCM.");
  }

  return token;
}

export async function activerNotificationsAndroid(): Promise<string> {

  // Vérifier la permission des notifications
  let permission = await PushNotifications.checkPermissions();

  if (permission.receive !== 'granted') {
    permission = await PushNotifications.requestPermissions();
  }

  if (permission.receive !== 'granted') {
    throw new Error('Permission de notification refusée.');
  }

  // Demander à Android d'enregistrer l'appareil auprès de FCM
  return new Promise((resolve, reject) => {

    let registrationListener: PluginListenerHandle | undefined;
    let errorListener: PluginListenerHandle | undefined;

    const nettoyerEcouteurs = () => {
      void registrationListener?.remove();
      void errorListener?.remove();
    };

    const initialiser = async () => {

      registrationListener = await PushNotifications.addListener(
        'registration',
        (token) => {
          nettoyerEcouteurs();
          console.log('Token FCM Android obtenu.');
          resolve(token.value);
        }
      );

      errorListener = await PushNotifications.addListener(
        'registrationError',
        (error) => {
          nettoyerEcouteurs();
          reject(new Error(
            `Erreur d'enregistrement FCM Android : ${JSON.stringify(error)}`
          ));
        }
      );

      await PushNotifications.register();
    };

    initialiser().catch((error) => {
      nettoyerEcouteurs();
      reject(error);
    });
  });
}

// Écouter les notifications lorsque l'application est ouverte
export async function ecouterNotifications(
  callback: (payload: MessagePayload) => void,
) {
  if (!(await isSupported())) {
    return () => {};
  }

  const messaging = getMessaging(getApp());
  return onMessage(messaging, callback);
}

export async function enregistrerTokenUtilisateur(
  uid: string,
  token: string,
  plateforme: 'web' | 'android' = 'web',
): Promise<void> {
  const tokenRef = doc(db, "users", uid, "tokens", token);

  await setDoc(
    tokenRef,
    {
      token,
      plateforme,
      dateCreation: serverTimestamp(),
    },
    { merge: true },
  );
}

// export async function enregistrerTokenUtilisateur(
//   uid: string,
//   token: string,
// ): Promise<void> {
//   const tokenRef = doc(db, 'users', uid, 'tokens', token);

//   await setDoc(tokenRef, {
//     token,
//     plateforme: 'web',
//     dateCreation: serverTimestamp(),
//   }, { merge: true });

//   // Vérifier que le document existe réellement
//   const verification = await getDoc(tokenRef);

//   console.log('Document token existe :', verification.exists());
//   console.log('Chemin vérifié :', tokenRef.path);
// }