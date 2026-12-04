
import { registerPlugin } from '@capacitor/core';
import type { FichierJoint } from '../types/taches';

interface DownloadsPlugin {
  downloadFile(options: {
    fileName: string;
    mimeType: string;
    dataBase64: string;
  }): Promise<{
    uri: string;
    fileName: string;
  }>;
}

const Downloads = registerPlugin<DownloadsPlugin>('Downloads');

export async function telechargerFichierAndroid(
  fichier: FichierJoint
): Promise<void> {
  if (!fichier.contenu || fichier.contenu.length === 0) {
    throw new Error('Le fichier ne contient aucune donnée.');
  }

  // Convertir les données du fichier en Uint8Array
  const octets = Uint8Array.from(fichier.contenu);

  // Convertir les octets en chaîne binaire par blocs
  // pour éviter de dépasser la limite de paramètres JavaScript.
  let binaire = '';
  const tailleBloc = 0x8000;

  for (let i = 0; i < octets.length; i += tailleBloc) {
    const bloc = octets.subarray(i, i + tailleBloc);
    binaire += String.fromCharCode(...bloc);
  }

  // Encoder en Base64
  const dataBase64 = btoa(binaire);

  // Envoyer le fichier au plugin Android
  await Downloads.downloadFile({
    fileName: fichier.nom,
    mimeType: fichier.type_mime || 'application/octet-stream',
    dataBase64,
  });
}
