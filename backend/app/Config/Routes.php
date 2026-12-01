<?php

use CodeIgniter\Router\RouteCollection;

/**
 * @var RouteCollection $routes
 */

$routes->get('/', 'Formation::index');

$routes->get('/api/test-auth', function () {
    return service('response')->setJSON([
        'message' => 'Authentification réussie !',
        'uid' => service('request')->firebaseUid
    ]);
}, ['filter' => 'firebaseAuth']);

$routes->options('/api/test-auth', function () {
    return service('response')->setStatusCode(204);
});

$routes->options('/api/test-firestore', function () {
    return service('response')->setStatusCode(204);
});

$routes->get('/api/test-firestore', function () {
    $uid = service('request')->firebaseUid;

    $firestoreService = new \App\Libraries\FirestoreService();
    $tokens = $firestoreService->recupererTokensUtilisateur($uid);

    return service('response')->setJSON([
        'message' => 'Lecture Firestore réussie.',
        'uid' => $uid,
        'nombreTokens' => count($tokens),
        'plateformes' => array_values(
            array_unique(array_column($tokens, 'plateforme'))
        ),
    ]);
}, ['filter' => 'firebaseAuth']);

// Autoriser le préflight CORS
$routes->options('/api/test-notification', function () {
    return service('response')->setStatusCode(204);
});

// Envoyer une notification à l'utilisateur connecté
$routes->post('/api/test-notification', function () {

    $request = service('request');
    $response = service('response');

    // Récupérer les données envoyées par Ionic
    $donnees = $request->getJSON(true);

    $titre = trim($donnees['titre'] ?? '');
    $corps = trim($donnees['corps'] ?? '');

    // Vérifier les données reçues
    if ($titre === '' || $corps === '') {
        return $response
            ->setStatusCode(400)
            ->setJSON([
                'message' => 'Le titre et le contenu sont obligatoires.'
            ]);
    }

    try {
        // Récupérer le UID vérifié par FirebaseAuthFilter
        $uid = $request->firebaseUid;

        // Envoyer la notification
        $notificationService = new \App\Libraries\NotificationService();

        $nombreEnvoyes = $notificationService
            ->envoyerAUtilisateur($uid, $titre, $corps);

        return $response->setJSON([
            'message' => 'Traitement de la notification terminé.',
            'nombreEnvoyes' => $nombreEnvoyes,
        ]);

    } catch (\Throwable $e) {

        log_message('error', 'Erreur envoi notification : ' . $e->getMessage());

        return $response
            ->setStatusCode(500)
            ->setJSON([
                'message' => 'Une erreur est survenue lors de l’envoi.'
            ]);
    }

}, ['filter' => 'firebaseAuth']);