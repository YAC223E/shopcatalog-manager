/**
 * Tous les textes affichés dans l'interface, en français.
 *
 * Le français est la seule langue de l'application : il n'y a pas de
 * sélecteur de langue. Les textes sont regroupés par écran pour rester
 * faciles à relire et à corriger. Le ton est simple, chaleureux et s'adresse
 * au commerçant avec « vous ».
 */

export function plural(count, singular, pluralForm) {
  return `${count} ${count === 1 ? singular : pluralForm}`
}

export function remainingCount(count) {
  return `${count} restant${count === 1 ? '' : 's'}`
}

export const strings = {
  app: {
    name: 'ShopCatalog Manager',
    brand: 'ShopCatalog',
    managerTag: 'gestion',
    version: 'Version 1',
    builtFor: 'Pensé pour les petites boutiques qui voient grand.',
    yourShopYourData: 'Votre boutique, vos données.',
    skipToContent: 'Aller au contenu',
    homeLink: 'Accueil de ShopCatalog Manager',
    description:
      'ShopCatalog Manager est un tableau de bord simple pour gérer les produits, le stock et les prix de votre boutique, directement depuis votre téléphone.',
  },

  nav: {
    main: 'Navigation principale',
    dashboard: 'Accueil',
    products: 'Produits',
    add: 'Ajouter',
    addProduct: 'Ajouter un produit',
    signOut: 'Se déconnecter',
    signingOut: 'Déconnexion…',
    signedOutTitle: 'Déconnexion réussie.',
    signedOutDescription:
      'Votre boutique reste en sécurité jusqu’à votre prochaine visite.',
  },

  common: {
    cancel: 'Annuler',
    save: 'Enregistrer',
    delete: 'Supprimer',
    keepIt: 'Garder',
    close: 'Fermer',
    optional: 'Facultatif',
    retry: 'Réessayer',
    viewAll: 'Tout voir',
    previous: 'Précédent',
    next: 'Suivant',
    loading: 'Chargement…',
    justNow: 'à l’instant',
  },

  status: {
    in_stock: 'En stock',
    low_stock: 'Stock faible',
    out_of_stock: 'Rupture de stock',
  },

  stockFilters: {
    all: 'Tout',
    in_stock: 'En stock',
    low_stock: 'Stock faible',
    out_of_stock: 'Rupture de stock',
  },

  sortOptions: {
    newest: 'Plus récents',
    oldest: 'Plus anciens',
    name_asc: 'Nom : A à Z',
    price_asc: 'Prix croissant',
    price_desc: 'Prix décroissant',
    stock_asc: 'Stock croissant',
  },

  auth: {
    brand: {
      headline: 'Sachez ce qui se trouve sur vos étagères.',
      paragraph:
        'Un bureau d’inventaire tranquille pour les petites boutiques. Gardez chaque produit, prix et quantité au même endroit — sur le téléphone que vous avez déjà en main.',
      features: [
        'Voyez le stock faible ou épuisé avant qu’un client ne le demande.',
        'Enregistrez une vente d’un simple geste, depuis la liste des produits.',
        'Gardez vos photos prêtes pour votre futur catalogue en ligne.',
      ],
      footer: 'Pensé pour les petites boutiques qui voient grand.',
    },

    login: {
      pageTitle: 'Connexion',
      title: 'Content de vous revoir.',
      subtitle:
        'Connectez-vous pour retrouver votre boutique là où vous l’avez laissée.',
      sessionExpired:
        'Votre session a pris fin pour votre sécurité. Reconnectez-vous pour continuer.',
      email: 'Adresse e-mail',
      emailPlaceholder: 'vous@votreboutique.com',
      password: 'Mot de passe',
      passwordPlaceholder: 'Votre mot de passe',
      submit: 'Se connecter',
      newHere: 'Vous découvrez ShopCatalog ?',
      createShop: 'Créer votre boutique',
      errors: {
        emailRequired: 'Indiquez votre adresse e-mail.',
        emailInvalid: 'Indiquez une adresse e-mail valide.',
        passwordRequired: 'Indiquez votre mot de passe.',
        fallback: 'Connexion impossible. Veuillez réessayer.',
      },
    },

    register: {
      pageTitle: 'Créer votre boutique',
      title: 'Créez votre boutique.',
      subtitle:
        'Un seul compte, un endroit tranquille pour vos produits et votre stock.',
      shopName: 'Nom de la boutique',
      shopNamePlaceholder: 'ex. Boutique Awa',
      email: 'Adresse e-mail',
      emailPlaceholder: 'vous@votreboutique.com',
      password: 'Mot de passe',
      passwordPlaceholder: 'Créez un mot de passe solide',
      confirm: 'Confirmer le mot de passe',
      confirmPlaceholder: 'Saisissez-le une seconde fois',
      submit: 'Créer ma boutique',
      haveAccount: 'Vous avez déjà un compte ?',
      signIn: 'Se connecter',
      privacy:
        'Les informations sur vos produits et votre stock restent privées et liées à votre compte.',
      welcomeTitle: (shopName) => `Bienvenue, ${shopName}`,
      welcomeDescription:
        'Ajoutez votre premier produit pour mettre vos étagères en ordre.',
      errors: {
        shopNameMin: 'Indiquez le nom de votre boutique.',
        shopNameMax: 'Utilisez 120 caractères ou moins.',
        emailRequired: 'Indiquez votre adresse e-mail.',
        emailMax: 'Utilisez 255 caractères ou moins.',
        emailInvalid: 'Indiquez une adresse e-mail valide.',
        confirmRequired: 'Confirmez votre mot de passe.',
        confirmMismatch: 'Les deux mots de passe ne correspondent pas.',
        fallback: 'Impossible de créer votre boutique. Veuillez réessayer.',
      },
    },

    password: {
      hint: 'Au moins 8 caractères, avec une lettre, un chiffre et un symbole.',
      checks: {
        length: '8 caractères ou plus',
        letter: 'Une lettre',
        number: 'Un chiffre',
        symbol: 'Un symbole',
      },
      strength: 'Robustesse du mot de passe',
      levels: {
        weak: 'Faible',
        fair: 'Moyen',
        good: 'Bon',
        strong: 'Fort',
      },
      show: 'Afficher le mot de passe',
      hide: 'Masquer le mot de passe',
      errors: {
        empty: 'Choisissez un mot de passe.',
        tooShort: 'Utilisez au moins 8 caractères.',
        tooLong: 'Utilisez 128 caractères ou moins.',
        letter: 'Ajoutez au moins une lettre.',
        number: 'Ajoutez au moins un chiffre.',
        symbol: 'Ajoutez au moins un symbole.',
      },
    },
  },

  dashboard: {
    pageTitle: 'Tableau de bord',
    greetings: {
      morning: 'Bonjour',
      afternoon: 'Bon après-midi',
      evening: 'Bonsoir',
    },
    subtitle: (shopName) =>
      `Aujourd’hui dans ${shopName} : un aperçu tranquille de votre stock.`,
    loadErrorTitle: 'Votre tableau de bord fait une pause',
    loadErrorMessage: 'Vérifiez votre connexion et rechargez la page.',
    emptyTitle: 'Mettez votre premier produit en rayon',
    emptyDescription:
      'Ajoutez un nom, un prix et une quantité. Votre tableau de bord vous dira ensuite ce qui demande votre attention.',
    emptyAction: 'Ajouter votre premier produit',
    restockSuccessTitle: 'Stock mis à jour',
    restockSuccessDescription: (name) =>
      `Une unité de ${name} a été ajoutée au stock.`,
    restockErrorTitle: 'Impossible de mettre à jour le stock',
    loadingLabel: 'Chargement de votre tableau de bord',

    attention: {
      title: 'À surveiller',
      nothing: 'Rien à signaler',
      toCheck: (count) => `${plural(count, 'produit', 'produits')} à vérifier`,
      viewAll: 'Tout voir',
      allGoodTitle: 'Tout est bien approvisionné',
      allGoodDescription:
        'Chaque produit a assez de stock pour la prochaine vente.',
      paused: 'En pause',
      noStock: 'Plus de stock',
      remaining: (count) => remainingCount(count),
      editProduct: (name) => `Modifier ${name}`,
      addOne: (name) => `Ajouter une unité de stock à ${name}`,
      addOneTitle: 'Ajouter 1 au stock',
    },

    overview: {
      title: 'Aperçu du stock',
      productCount: (count) => plural(count, 'produit', 'produits'),
      segments: {
        in_stock: 'En stock',
        low_stock: 'Stock faible',
        out_of_stock: 'Rupture de stock',
      },
      viewSegment: (label, count) =>
        `Voir les produits « ${label.toLowerCase()} » (${count})`,
      barLabel: (inStock, lowStock, outOfStock) =>
        `${inStock} en stock, ${lowStock} en stock faible, ${outOfStock} en rupture de stock`,
      inCatalog: 'dans votre catalogue',
      fromCatalog: 'Depuis votre catalogue',
      stockHealth: 'Santé du stock',
      allHealthy: 'Toutes les étagères sont en bon état',
      healthyOf: (healthy, total) =>
        `${healthy} sur ${total} en bon état`,
      unitsOnHand: 'Unités en stock',
      stockValue: 'Valeur du stock',
      restockLabel: (count) =>
        count === 0 ? 'tout est approvisionné' : 'à réapprovisionner',
      updatedLive: 'Mis à jour en direct',
    },

    recent: {
      title: 'Ajoutés récemment',
      subtitle: 'Les derniers produits de votre catalogue',
      viewAll: 'Tout voir',
      added: (relative) => `Ajouté ${relative}`,
    },
  },

  products: {
    pageTitle: 'Produits',
    description:
      'Tous les articles de vos étagères, avec des noms, des prix et des stocks fiables.',
    add: 'Ajouter un produit',
    searchLabel: 'Rechercher un produit',
    searchSectionLabel: 'Rechercher et filtrer les produits',
    searchPlaceholder: 'Rechercher par nom, catégorie ou description',
    clearSearch: 'Effacer la recherche',
    filtersButton: 'Filtres',
    filterTitle: 'Filtres',
    closeFilters: 'Fermer les filtres',
    categoryLabel: 'Catégorie',
    allCategories: 'Toutes les catégories',
    stockLabel: 'Stock',
    sortLabel: 'Trier par',
    filterByStock: 'Filtrer par statut du stock',
    filterByCategory: 'Filtrer par catégorie',
    sortProducts: 'Trier les produits',
    resetFilters: 'Réinitialiser',
    applyFilters: 'Afficher les produits',
    clearFilters: 'Effacer les filtres',
    clearSearchAndFilters: 'Effacer la recherche et les filtres',
    catalogTitle: 'Catalogue de produits',
    columns: {
      product: 'Produit',
      price: 'Prix',
      stock: 'Stock',
    },
    loading: 'Chargement…',
    loadingProducts: 'Chargement des produits…',
    count: (count, filtering) =>
      `${count} ${
        filtering
          ? count === 1
            ? 'résultat'
            : 'résultats'
          : count === 1
            ? 'produit'
            : 'produits'
      }`,
    loadErrorTitle: 'Impossible de charger vos produits',
    loadErrorMessage: 'Vérifiez votre connexion et réessayez.',
    empty: {
      filteredTitle: 'Aucun produit trouvé',
      filteredDescription:
        'Essayez une autre recherche, ou effacez les filtres pour voir toute votre boutique.',
      emptyTitle: 'Votre catalogue est vide',
      emptyDescription:
        'Ajoutez votre premier produit pour garder un œil sur ce qui est en rayon.',
      addFirst: 'Ajouter votre premier produit',
    },
    pagination: {
      showing: 'Affichage de',
      of: 'sur',
      previous: 'Précédent',
      next: 'Suivant',
      previousPage: 'Page précédente',
      nextPage: 'Page suivante',
      pageOf: (page, pages) => `Page ${page} sur ${pages}`,
    },
    row: {
      edit: (name) => `Modifier ${name}`,
      noDescription: 'Aucune description pour le moment.',
      sellingPrice: 'prix de vente',
      addStockToSell: 'Ajoutez du stock pour vendre',
      tapAfterSale: 'Touchez − après une vente',
    },
    menu: {
      edit: 'Modifier',
      markUnavailable: 'Marquer indisponible',
      markAvailable: 'Marquer disponible',
      delete: 'Supprimer le produit',
      open: (name) => `Actions pour ${name}`,
      defaultLabel: 'produit',
    },
    stockStepper: {
      group: 'Ajuster la quantité en stock',
      decrease: 'Enregistrer une vente et retirer un article du stock',
      decreaseTitle: 'Retirer 1 du stock (enregistrer une vente)',
      increase: 'Ajouter un au stock',
      increaseTitle: 'Ajouter 1 au stock',
      updating: 'Mise à jour du stock',
      remaining: 'restants',
    },
    toasts: {
      saleRecorded: 'Vente enregistrée',
      stockAdded: 'Stock ajouté',
      stockDescription: (name, stock) =>
        `${name} · ${remainingCount(stock)} sur l’étagère.`,
      stockErrorTitle: 'Impossible de mettre à jour le stock',
      availableTitle: 'Produit disponible',
      pausedTitle: 'Annonce en pause',
      availableDescription: (name) =>
        `${name} est de retour dans votre catalogue.`,
      pausedDescription: (name) =>
        `${name} est marqué comme en rupture de stock.`,
      availabilityErrorTitle: 'Impossible de modifier la disponibilité',
      deletedTitle: 'Produit supprimé',
      deletedDescription: (name) =>
        `${name} ne fait plus partie de votre catalogue.`,
      deleteErrorTitle: 'Impossible de supprimer le produit',
    },
    deleteDialog: {
      title: 'Supprimer ce produit ?',
      description: (name) =>
        `${name} sera retiré de votre catalogue. Cette action est définitive.`,
      confirm: 'Supprimer le produit',
    },
    whatsapp: {
      copy: 'Copier pour WhatsApp',
      copyLabel: (name) => `Copier pour WhatsApp ${name}`,
      copiedTitle: 'Copié pour WhatsApp',
      copiedDescription: (name) =>
        `Le message de ${name} est prêt à être collé.`,
      errorTitle: 'Impossible de copier',
      errorDescription:
        'Votre navigateur a bloqué le presse-papiers. Réessayez ou copiez le texte manuellement.',
    },
  },

  form: {
    title: 'Détails du produit',
    subtitle:
      'Un nom clair, une photo et un stock à jour facilitent la gestion.',
    close: 'Fermer le formulaire produit',
    loading: 'Chargement du produit',
    loadErrorTitle: 'Impossible de charger ce produit',
    loadErrorMessage:
      'Il a peut-être été supprimé, ou votre connexion a été interrompue.',
    photo: 'Photo du produit',
    optional: 'Facultatif',
    photoAlt: (name) => `Photo de ${name || 'ce produit'}`,
    currentPhoto: 'Photo actuelle',
    change: 'Changer',
    addPhoto: 'Ajouter une photo',
    photoFormats: (maxMb) => `JPG, PNG ou WebP · jusqu’à ${maxMb} Mo`,
    name: 'Nom du produit',
    namePlaceholder: 'ex. Sac de marché tissé',
    price: 'Prix de vente',
    stock: 'Quantité en stock',
    category: 'Catégorie',
    categoryPlaceholder: 'ex. Sacs',
    categoryHint:
      'Facultatif. Laissez vide pour classer le produit dans « Autre ».',
    description: 'Description',
    descriptionPlaceholder:
      'Qu’est-ce que c’est, et pourquoi vaut-il la peine d’être acheté ?',
    descriptionHint: (length) => `Facultatif. ${length}/2000 caractères.`,
    cancel: 'Annuler',
    save: 'Enregistrer les modifications',
    create: 'Ajouter le produit',
    defaultCategory: 'Autre',
    errors: {
      imageFile: 'Choisissez un fichier image.',
      imageType: 'Choisissez une image JPG, PNG ou WebP.',
      imageSize: (maxMb) =>
        `L’image est trop volumineuse. Utilisez une image de moins de ${maxMb} Mo.`,
      nameMin: 'Donnez un nom d’au moins 2 caractères à ce produit.',
      nameMax: 'Le nom du produit doit contenir 160 caractères ou moins.',
      priceRequired: 'Indiquez un prix de vente.',
      priceInvalid: 'Indiquez un prix valide, égal ou supérieur à 0.',
      priceMax: 'Ce prix est trop élevé.',
      stockWhole:
        'Le stock doit être un nombre entier, égal ou supérieur à 0.',
      stockMax: 'Cette quantité de stock est trop élevée.',
      categoryMax: 'La catégorie doit contenir 80 caractères ou moins.',
      descriptionMax:
        'La description doit contenir 2000 caractères ou moins.',
      fallback: 'Impossible d’enregistrer ce produit. Veuillez réessayer.',
    },
    toasts: {
      savedTitle: 'Modifications enregistrées',
      addedTitle: 'Produit ajouté',
      savedDescription: (name) => `${name} a été mis à jour.`,
      addedDescription: (name) => `${name} est maintenant dans votre catalogue.`,
    },
  },

  errors: {
    generic: 'Une erreur est survenue. Veuillez réessayer.',
    network:
      'Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.',
    sessionEnded: 'Votre session a pris fin. Veuillez vous reconnecter.',
    nothingToCopy: 'Il n’y a rien à copier.',
    clipboardUnavailable: 'Le navigateur a bloqué l’accès au presse-papiers.',
    loadTitle: 'Impossible de charger cette page',
    loadMessage: 'Vérifiez votre connexion et réessayez.',
    retry: 'Réessayer',
  },

  ui: {
    closeDialog: 'Fermer la fenêtre',
    dismissNotification: 'Fermer la notification',
    productImagePlaceholder: (alt) => `${alt} — image indisponible`,
    fullPageLoader: 'Ouverture de votre boutique',
    preparing: 'Préparation de votre espace',
    errorBoundaryTitle: 'Quelque chose est tombé de l’étagère.',
    errorBoundaryDescription:
      'La page a rencontré une erreur inattendue. La recharger suffit généralement à tout remettre en ordre. Vos données de boutique n’ont pas été modifiées.',
    reload: 'Recharger la page',
  },

  notFound: {
    pageTitle: 'Page introuvable',
    title: 'Cette étagère est vide.',
    description:
      'La page que vous cherchez n’existe pas ou a été déplacée.',
    backDashboard: 'Retour au tableau de bord',
    backSignIn: 'Retour à la connexion',
  },
}
