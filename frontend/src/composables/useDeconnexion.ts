import { useRouter } from "vue-router";
import { signOut } from "firebase/auth";
import { auth } from "@/services/firebase";

/**
 * Déconnecte l'utilisateur puis renvoie toujours vers la page de connexion.
 */
export const useDeconnexion = () => {
  const router = useRouter();

  return async () => {
    await signOut(auth);
    await router.replace("/login");
  };
};
