
import { Capacitor } from '@capacitor/core';

import {
  signInWithPopup,
  signInWithCredential,
  GoogleAuthProvider,
} from 'firebase/auth';

import { FirebaseAuthentication } from '@capacitor-firebase/authentication';

import { auth, googleProvider } from '@/services/firebase';

export const connecterAvecGoogle = async () => {
  if (Capacitor.isNativePlatform()) {
    const resultat = await FirebaseAuthentication.signInWithGoogle({
      skipNativeAuth: true,
    });

    const idToken = resultat.credential?.idToken;

    if (!idToken) {
      throw new Error(
        "Google n'a pas retourné de jeton d'identification."
      );
    }

    const credential = GoogleAuthProvider.credential(idToken);

    return await signInWithCredential(auth, credential);
  }

  return await signInWithPopup(auth, googleProvider);
};
