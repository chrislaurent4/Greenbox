# GreenBox · Revue de la page « Mon abonnement »

**À Karim Belhadj — proposition de livraison locale**

La page permet de consulter son panier, de changer la fréquence des livraisons, de gérer ses favoris et de revoir ses cinq dernières commandes. L’API Node.js simulée reste la source des données métier. PostgreSQL conserve les comptes locaux, les sessions associées et les favoris. La page utilise une seule identité fictive, Camille Martin, associée au compte métier 42.

## 1. Architecture et robustesse

| Élément | Rendu | Données et choix |
| --- | --- | --- |
| Layout de l’espace client | Serveur | Titre et déconnexion via Auth.js. La navigation partagée ne demande aucun état local. |
| Page | Serveur | Vérifie la session, retrouve l’identité métier dans PostgreSQL et compose trois zones indépendantes. |
| Plan | Serveur | Lit GET /api/subscriptions/:userId avec le JWT. Affiche formule, statut, tarif et prochaine livraison ou fin de pause. |
| FrequencyForm | Client | Reçoit la fréquence seule. useOptimistic met à jour le libellé immédiatement. useActionState gère confirmation, erreurs et attente. |
| Favorites | Serveur | Charge en parallèle GET /api/products et les favoris Prisma filtrés par utilisateur. Croise les identifiants pour calculer chaque état. |
| FavoriteButton | Client | Reçoit l’identifiant du produit, son nom accessible et un booléen. Gère le clic, le retour d’erreur et le bouton désactivé pendant l’envoi. |
| History | Serveur | Lit GET /api/orders/:userId?limit=5 avec le JWT. Formate les dates et les montants sans état navigateur. |

Chaque section asynchrone possède son propre Suspense. La page vérifie d’abord l’identité. Le détail peut ensuite apparaître alors que l’historique affiche encore son squelette. Une erreur de contrat remplace uniquement la section concernée par un message générique. Une redirection reste prioritaire.

Les deux composants clients sont des feuilles. Le parent fournit des valeurs sérialisables. Les actions exportées par app/actions.ts sont référencées directement depuis ces feuilles. Les accès Prisma et API importent server-only. Les objets internes contenant le jeton circulent exclusivement entre fonctions et composants serveur. Aucun secret ne doit être transmis en props client, même avec server-only.

Dans lib/schema.ts, Subscription est dérivé avec z.infer. Les dates de pause autorisées sont une date ISO ou un horodatage ISO avec fuseau. nullable().optional() accepte aussi null et l’absence du champ. Une date impossible est refusée. Les réponses passent par safeParse avant affichage. En cas d’écart, seuls les chemins des champs en erreur sont journalisés.

## 2. Sécurité

Une Server Action peut recevoir un POST direct. Masquer un formulaire ne contrôle aucun droit. Next.js compare Origin et Host ou X-Forwarded-Host pour limiter le risque CSRF et chiffre les valeurs capturées par les fermetures. L’équipe doit fournir authentification, autorisation, validation et limitation de débit.

1. **Authentifier.** updateFrequency appelle identity(), dont la première opération est auth(). Une session absente produit un refus typé. La couche d’accès recherche la ligne de session non expirée par son identifiant et celui du compte authentifié. Le JWT métier reste côté serveur dans cette ligne pendant une heure. Le cookie Auth.js et le JWT métier ont des usages distincts.
2. **Autoriser.** Le serveur déduit le compte métier de la session. Il relit l’abonnement sans cache, contrôle son propriétaire et son statut actif. Il refuse un userId ou subscriptionId ajouté au formulaire. Un identifiant d’abonnement ne doit jamais être comparé directement à un identifiant utilisateur.
3. **Valider.** Une seule valeur de frequency est admise. Le schéma z.object({ frequency: z.enum(["weekly", "biweekly", "monthly"]) }) est appliqué avec safeParse. Une valeur absente, répétée ou hors liste produit une erreur de champ avant écriture.
4. **Modifier.** Le serveur appelle PATCH /api/subscriptions/:userId/frequency avec Authorization Bearer et uniquement la fréquence validée. Il vérifie la fréquence retournée. Le serveur métier doit aussi imposer la propriété au moment de la mutation. Un 401 redirige vers /connexion. Un 403 renvoie « Accès refusé ». Sur erreur réseau ou 500, la page reste utilisable et le libellé optimiste revient à sa valeur précédente.
5. **Actualiser.** Après succès, revalidateTag("subscription") invalide les lectures marquées et revalidatePath rafraîchit la page. Pour un déploiement à grande échelle, affiner le tag par utilisateur afin de limiter les invalidations.

Le retour contient success, éventuellement errors et message. Les messages sont annoncés avec aria-live. aria-describedby et aria-invalid relient le champ à son erreur. Aucune réponse brute ni trace serveur ne doit parvenir au client.

Les favoris sont toujours écrits pour le compte local authentifié. L’ajout exige un produit du catalogue. La suppression utilise la clé composée userId et productId. La base empêche les doublons.

## 3. Tests

**Playwright.** Lancer le build de production puis la suite. Le projet setup vérifie la redirection, connecte le compte de démonstration et sauvegarde storageState dans un répertoire ignoré par Git. Les scénarios réutilisent cette session.

1. Vérifier la fréquence hebdomadaire et la présence de cinq commandes.
2. Choisir Mensuelle puis enregistrer. Attendre la confirmation et vérifier le libellé.
3. Recharger et contrôler que le sélecteur conserve la fréquence mensuelle.
4. Dans un scénario distinct, choisir la fréquence toutes les deux semaines. L’API de test renvoie 500. Vérifier l’erreur, le retour du libellé initial et la valeur après rechargement.
5. Sur mobile, inverser un favori, recharger, vérifier sa persistance puis rétablir son état initial.
6. Invalider les jetons de l’API de test et soumettre le formulaire. Vérifier la redirection vers la connexion.

Le navigateur communique avec Next.js. Les GET et PATCH métier partent du serveur. page.route() ne peut donc pas intercepter ces échanges. Le serveur de test écoute sur le port 4057 avec des données en mémoire. Le port 4056 reste réservé à la démonstration. La suite utilise la base de démonstration et doit rester hors production.

**Vitest.** vi.mock remplace Prisma. Les tests contrôlent le filtre de findMany, les données de create, la clé composée de delete et le rejet des valeurs invalides avant tout accès. Les tests de contrat couvrent pausedUntil. Les appels directs à la fonction de mutation vérifient quatre cas sans interface, dont une identité fournie par le client et une fréquence inconnue. Ces appels isolés ne vérifient pas le transport HTTP. La suite navigateur vérifie la chaîne réelle jusqu’à l’API simulée.

## 4. Documentation et conditions de livraison

Le README anglais utilise des phrases courtes et des commandes séparées. La même configuration .env est lue par Compose, Prisma et Next.js. Un script crée les secrets locaux à partir de .env.example sans écraser un fichier existant. Cette démarche évite de distribuer un mot de passe commun. Les illustrations SVG et les captures mobile et ordinateur sont incluses.

**Avant production**, confirmer les valeurs de fréquence et les réponses PATCH avec le back-end, remplacer le fournisseur de démonstration par le fournisseur réel, protéger le stockage des jetons au repos, limiter le débit par compte et contrôler les droits sur plusieurs comptes. Vérifier le schéma déjà en place avant de préparer une migration incrémentale. La migration initiale fournie cible une base neuve. Le build Vercel exécute migrate deploy. Ne jamais le lancer sur la base de l’entreprise sans rapprochement préalable des migrations.

### Références

- [Next.js 15 · Sécurité](https://nextjs.org/docs/15/app/guides/data-security)
- [Playwright · Réseau](https://playwright.dev/docs/network)
- [Aperçu mobile](mobile.png)
