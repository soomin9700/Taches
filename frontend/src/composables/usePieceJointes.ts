import { computed, onBeforeUnmount, onMounted, ref, toValue, type MaybeRefOrGetter } from "vue";
import { Capacitor } from "@capacitor/core";
import { telechargerFichierAndroid } from "@/services/downloads";
import type { FichierJoint } from "@/types/taches";

export function usePieceJointes(
  fichiersSource: MaybeRefOrGetter<FichierJoint[] | null | undefined>,
  modifier: (fichiers: FichierJoint[]) => void,
) {
  const fichiers = computed(() => toValue(fichiersSource) ?? []);
  const erreur = ref("");
  const chargement = ref(false);
  const telechargementEnCours = ref(false);
  const apercu = ref<FichierJoint | null>(null);
  const contenuTexte = ref("");
  const chargementTexte = ref(false);
  const urlCache = new Map<string, string>();

  const creerId = () => {
    if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
      return crypto.randomUUID();
    }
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

  const libererUrl = (id: string) => {
    const url = urlCache.get(id);
    if (url) URL.revokeObjectURL(url);
    urlCache.delete(id);
  };

  const typeFichier = (fichier: FichierJoint) =>
    (fichier.type_mime || "").toLowerCase();

  const extensionFichier = (fichier: FichierJoint) =>
    fichier.nom.split(".").pop()?.toLowerCase() ?? "";

  const estImage = (fichier: FichierJoint) =>
    typeFichier(fichier).startsWith("image/");

  const estVideo = (fichier: FichierJoint) =>
    typeFichier(fichier).startsWith("video/");

  const estAudio = (fichier: FichierJoint) =>
    typeFichier(fichier).startsWith("audio/");

  const estPdf = (fichier: FichierJoint) =>
    typeFichier(fichier) === "application/pdf" ||
    extensionFichier(fichier) === "pdf";

  const estTexte = (fichier: FichierJoint) =>
    typeFichier(fichier).startsWith("text/") ||
    ["json", "xml", "csv", "md", "log"].includes(extensionFichier(fichier));

  const ouvrirApercu = async (fichier: FichierJoint) => {
    apercu.value = fichier;
    contenuTexte.value = "";

    if (!estTexte(fichier)) return;

    chargementTexte.value = true;

    try {
      const reponse = await fetch(obtenirUrl(fichier));
      const texte = await reponse.text();
      if (apercu.value?.id === fichier.id) contenuTexte.value = texte;
    } catch {
      if (apercu.value?.id === fichier.id) {
        contenuTexte.value = "Impossible d’afficher le contenu de ce fichier.";
      }
    } finally {
      if (apercu.value?.id === fichier.id) chargementTexte.value = false;
    }
  };

  const fermerApercu = () => {
    apercu.value = null;
    contenuTexte.value = "";
    chargementTexte.value = false;
  };

  const gererTouche = (evenement: KeyboardEvent) => {
    if (evenement.key === "Escape" && apercu.value) fermerApercu();
  };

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
          throw new Error(
            `« ${fichier.name} » dépasse la limite recommandée de 700 Ko.`,
          );
        }
        const tampon = await fichier.arrayBuffer();
        nouveaux.push({
          id: creerId(),
          nom: fichier.name,
          type_mime: fichier.type || "application/octet-stream",
          contenu: Array.from(new Uint8Array(tampon)),
        });
      }
      modifier([...fichiers.value, ...nouveaux]);
    } catch (e) {
      erreur.value =
        e instanceof Error ? e.message : "Impossible d’ajouter le fichier.";
    } finally {
      chargement.value = false;
      cible.value = "";
    }
  };

  const supprimerFichier = (id: string) => {
    if (apercu.value?.id === id) fermerApercu();
    libererUrl(id);
    modifier(fichiers.value.filter((fichier) => fichier.id !== id));
  };

  const telechargerFichier = async (fichier: FichierJoint) => {
    if (telechargementEnCours.value) return;

    erreur.value = "";
    telechargementEnCours.value = true;

    try {
      if (Capacitor.getPlatform() === "android") {
        await telechargerFichierAndroid(fichier);
      } else {
        const lien = document.createElement("a");
        lien.href = obtenirUrl(fichier);
        lien.download = fichier.nom;
        document.body.appendChild(lien);
        lien.click();
        lien.remove();
      }
    } catch (e) {
      erreur.value =
        e instanceof Error ? e.message : "Impossible de télécharger le fichier.";
    } finally {
      telechargementEnCours.value = false;
    }
  };

  onMounted(() => window.addEventListener("keydown", gererTouche));

  onBeforeUnmount(() => {
    window.removeEventListener("keydown", gererTouche);
    urlCache.forEach((url) => URL.revokeObjectURL(url));
    urlCache.clear();
  });

  return {
    fichiers,
    erreur,
    chargement,
    telechargementEnCours,
    apercu,
    contenuTexte,
    chargementTexte,
    obtenirUrl,
    estImage,
    estVideo,
    estAudio,
    estPdf,
    estTexte,
    ouvrirApercu,
    fermerApercu,
    ajouterFichiers,
    supprimerFichier,
    telechargerFichier,
  };
}
