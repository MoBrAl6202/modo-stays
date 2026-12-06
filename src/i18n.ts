import type { AppLanguage } from './types';

export interface TranslationBundle {
  nav: {
    collection: string;
    destinations: string;
    suites: string;
    community: string;
    hostArea: string;
    applyNow: string;
    signIn: string;
    memberBadge: string;
    signOut: string;
  };
  hero: {
    kicker: string;
    headline: string;
    subtitle: string;
    ctaPrimary: string;
    ctaSecondary: string;
  };
  strip: {
    niceStatus: string;
    niceSub: string;
    milanoStatus: string;
    milanoTitle: string;
    milanoSub: string;
    termsLabel: string;
    termsTitle: string;
    termsSub: string;
  };
  vision: {
    label: string;
    headline: string;
    p1: string;
    p2: string;
    p3: string;
  };
  process: {
    label: string;
    headline: string;
    intro: string;
    calendarCardTitle: string;
    calendarCardSubtitle: string;
    calendarManagedNote: string;
    availableLabel: string;
    occupiedLabel: string;
    openBookingCta: string;
    steps: Array<{
      number: string;
      title: string;
      summary: string;
      badge?: string;
      highlight?: string;
    }>;
  };
  destinations: {
    label: string;
    headline: string;
    subtitle: string;
    clickToFocus: string;
    focusedOnMap: string;
    viewSuites: string;
    previewCity: string;
    viewAllEurope: string;
    openOnMaps: string;
    mapCaption: string;
    focusPrefix: string;
    availabilityOpen: string;
    availabilityUpcoming: string;
    loading: string;
  };
  suitesSection: {
    label: string;
    headline: string;
    viewAll: string;
    perMonth: string;
    billsIncluded: string;
    depositShort: string;
    apply: string;
    discover: string;
    openBadge: string;
    upcomingPrefix: string;
  };
  suitesDirectory: {
    kicker: string;
    title: string;
    subtitle: string;
    filterAll: string;
    filterNice: string;
    filterMilano: string;
    details: string;
    preview: string;
    backToAll: string;
    openNow: string;
    inDevelopment: string;
    maxGuests: string;
    experienceTitle: string;
    amenitiesTitle: string;
    neighborhoodTitle: string;
    rulesTitle: string;
    processTitle: string;
    processDesc: string;
  };
  booking: {
    perMonth: string;
    billsIncludedDetail: string;
    depositNote: string;
    minStayNote: string;
    hostManagedCalendar: string;
    prevMonth: string;
    nextMonth: string;
    available: string;
    occupied: string;
    selected: string;
    checkIn: string;
    checkOut: string;
    selectDate: string;
    quickDuration: string;
    month1: string;
    months2: string;
    months3: string;
    summaryRent: string;
    summaryBills: string;
    summaryMonthlyTotal: string;
    summaryDeposit: string;
    summaryNoTax: string;
    accountRequiredTitle: string;
    accountRequiredDesc: string;
    tabCreateAccount: string;
    tabLogin: string;
    fullName: string;
    email: string;
    password: string;
    cityOrigin: string;
    roleLabel: string;
    phone: string;
    guestsCount: string;
    purposeLabel: string;
    purposeOptions: string[];
    aboutYouLabel: string;
    aboutYouPlaceholder: string;
    submitRequest: string;
    submitting: string;
    requestSentTitle: string;
    requestSentRef: string;
    requestSentBody: string;
    calendarNotBlockedNotice: string;
    viewConfirmationEmail: string;
    waitlistTitle: string;
    waitlistDesc: string;
    waitlistPeriod: string;
    waitlistCta: string;
    waitlistDoneTitle: string;
    waitlistDoneDesc: string;
    errSelectDates: string;
    errMinStay: string;
    errOccupied: string;
    errNeedAccount: string;
    errAboutYou: string;
  };
  community: {
    kicker: string;
    title: string;
    subtitle: string;
    loginPanelTitle: string;
    loginPanelDesc: string;
    loginEmailNotice: string;
    loggedInAs: string;
    citiesListTitle: string;
    citiesListHint: string;
    chatTitlePrefix: string;
    chatSubtitleNice: string;
    chatSubtitleMilano: string;
    messagePlaceholderNice: string;
    messagePlaceholderMilano: string;
    sendMessage: string;
    filterNice: string;
    filterMilano: string;
    signInToInteract: string;
    deleteMessage: string;
    emptyState: string;
    messagesCount: string;
    openCityBadge: string;
    upcomingCityBadge: string;
  };
  host: {
    loginTitle: string;
    loginDesc: string;
    accessCodeLabel: string;
    accessCodePlaceholder: string;
    accessCodeHint: string;
    loginButton: string;
    consoleKicker: string;
    consoleTitle: string;
    consoleSubtitle: string;
    logout: string;
    tabCalendar: string;
    tabRequests: string;
    tabCommunity: string;
    tabSuitesQr: string;
    tabIcs: string;
    statRequests: string;
    statConfirmed: string;
    statBlocks: string;
    statWaitlist: string;
    blockDatesTitle: string;
    blockDatesDesc: string;
    addBlockBtn: string;
    approveAndBlockBtn: string;
    sendEmailBtn: string;
    resendEmailBtn: string;
    emailSentBadge: string;
    removeBtn: string;
    communityMembersTitle: string;
    communityMembersDesc: string;
    communityMembersEmpty: string;
    communityMessagesTitle: string;
    communityMessagesDesc: string;
    communityMessagesEmpty: string;
    removeMemberBtn: string;
    deleteMessageBtn: string;
  };
  footer: {
    addressesTitle: string;
    niceAddr: string;
    milanoAddr: string;
    navTitle: string;
    summary: string;
  };
  weekdays: string[];
  months: string[];
}

export const TRANSLATIONS: Record<AppLanguage, TranslationBundle> = {
  en: {
    nav: {
      collection: 'Collection',
      destinations: 'Destinations',
      suites: 'Suites',
      community: 'Modo Community',
      hostArea: 'Host Area',
      applyNow: 'Apply Now',
      signIn: 'Member Login',
      memberBadge: 'Member',
      signOut: 'Sign Out',
    },
    hero: {
      kicker: 'Mid-to-Long Term Stays · Minimum 1 Month · All Bills Included',
      headline: 'More than a place to stay. A place to belong.',
      subtitle:
        'Find your place in a new city. Discover thoughtfully designed living spaces, settle into exceptional locations and connect with a community that makes every new beginning feel easier.',
      ctaPrimary: 'Explore Apartments',
      ctaSecondary: 'How the 5 Steps Work',
    },
    strip: {
      niceStatus: 'Nice · Available',
      niceSub: 'Suite Carlone Lumière · €900 / month (bills included)',
      milanoStatus: 'Milan · In Development',
      milanoTitle: 'Opening August 2027',
      milanoSub: "Viale Beatrice d'Este, 7 · Residenza Beatrice",
      termsLabel: 'Rental Model',
      termsTitle: 'Min. 1 Month · Selected Tenants',
      termsSub: 'Monthly rent + 1-month refundable deposit · Community access',
    },
    vision: {
      label: 'Our Vision',
      headline: 'Making every new city feel like home.',
      p1: 'Moving to a new city should be an exciting experience, not a complicated one.',
      p2: 'At Modo Stays, we believe finding a home is just the beginning. We bring together thoughtfully designed apartments, well-connected locations and a community of people navigating new beginnings.',
      p3: "Whether you're moving for work, studying abroad or embracing a new chapter, we're here to make the transition feel more seamless, comfortable and connected.",
    },
    process: {
      label: 'Selection & Booking Process',
      headline: 'Five simple steps to your next home.',
      intro:
        'At Modo Stays, finding your mid-to-long term home is simple, transparent and personal. Requests never auto-lock dates—our team reviews each application and confirms availability directly.',
      calendarCardTitle: 'Live Availability — Suite Carlone Lumière (Nice)',
      calendarCardSubtitle:
        'Check free dates updated by our team, then submit your stay request.',
      calendarManagedNote:
        'Availability is updated manually by Modo Stays. Sending a request does not block dates immediately.',
      availableLabel: 'Available',
      occupiedLabel: 'Blocked / Occupied',
      openBookingCta: 'Check Live Calendar & Apply',
      steps: [
        {
          number: '01',
          title: 'Submit Your Request',
          summary:
            'Create your account, check live availability (min. 1 month stay), tell us about yourself and send your request.',
          badge: 'Login',
        },
        {
          number: '02',
          title: 'Document Review by Email',
          summary:
            'Once we review your request, we will email you the full document checklist (ID/passport, proof of income/study or parents’ statement, and a landlord/family reference).',
        },
        {
          number: '03',
          title: 'Optional Video Call',
          summary:
            'Want to meet the team and ask questions? Join an optional video call with us—even while your documents are being reviewed.',
        },
        {
          number: '04',
          title: 'Contract, Countersign & 1st Month',
          summary:
            'Once approved, we send the contract to sign and return. We countersign and send it back—then you pay your first month (bills included). Priority goes to the first completed contract.',
        },
        {
          number: '05',
          title: 'Day 1 Condition Report, Deposit & Check-Out',
          summary:
            'On Day 1 at move-in, you sign the apartment condition report and pay the 1-month refundable security deposit. At check-out, a simple condition check completes your stay.',
          highlight:
            'Circular Economy Standard: The room and apartment must be left clean and tidy—just as you originally found them, ready for the next flatmate.',
        },
      ],
    },
    destinations: {
      label: 'Modo Stays Geography',
      headline: 'Our Destinations on the Map',
      subtitle:
        'Click a city to focus the map, check live availability or join the priority waitlist for Milan.',
      clickToFocus: 'Click to center on map',
      focusedOnMap: 'Centered on map',
      viewSuites: 'Check Availability',
      previewCity: 'Preview Milan',
      viewAllEurope: 'Overview Map',
      openOnMaps: 'Open in Google Maps',
      mapCaption: 'Interactive Google My Maps — Modo Stays',
      focusPrefix: 'Focus on',
      availabilityOpen: 'Available for monthly requests',
      availabilityUpcoming: 'Opening August 2027 · Waitlist open',
      loading: 'Loading destinations...',
    },
    suitesSection: {
      label: 'Apartments & Suites',
      headline: 'Explore Our Living Spaces',
      viewAll: 'View all apartments',
      perMonth: '/ month',
      billsIncluded: 'bills included',
      depositShort: '+ 1 month refundable deposit',
      apply: 'Check Calendar & Apply',
      discover: 'Join Waitlist',
      openBadge: 'Open',
      upcomingPrefix: 'Opening',
    },
    suitesDirectory: {
      kicker: 'Modo Stays · Nice & Milan',
      title: 'Our Apartments',
      subtitle:
        'Thoughtfully designed homes for stays of 1 month or longer. Select an apartment to view availability updated by our team and submit your application.',
      filterAll: 'All',
      filterNice: 'Nice · Open',
      filterMilano: 'Milan · Aug 2027',
      details: 'View & Apply',
      preview: 'Preview',
      backToAll: 'Back to all apartments',
      openNow: 'Available · Min. 1 month stay',
      inDevelopment: 'In Development · Opening',
      maxGuests: 'guests',
      experienceTitle: 'The Living Experience',
      amenitiesTitle: 'Included Comforts & Bills',
      neighborhoodTitle: 'The Neighborhood',
      rulesTitle: 'House Guidelines',
      processTitle: '5-Step Selection Process',
      processDesc:
        'Submitting a request does not charge a card or block dates automatically. We review your profile, send the document checklist by email, offer an optional call, and finalize the contract + 1-month refundable deposit.',
    },
    booking: {
      perMonth: '/ month',
      billsIncludedDetail: 'All utilities & Wi-Fi included',
      depositNote: 'Security deposit: 1 month’s rent (refundable at check-out)',
      minStayNote: 'Minimum stay: 1 month · Calendar managed by Host',
      hostManagedCalendar: 'Live Host Calendar',
      prevMonth: 'Previous month',
      nextMonth: 'Next month',
      available: 'Available',
      occupied: 'Occupied / Blocked',
      selected: 'Selected',
      checkIn: 'Move-in date',
      checkOut: 'Move-out date',
      selectDate: 'Select date',
      quickDuration: 'Quick stay length from move-in:',
      month1: '+1 Month',
      months2: '+2 Months',
      months3: '+3 Months',
      summaryRent: 'Base monthly rent',
      summaryBills: 'Utilities, Wi-Fi & building fees',
      summaryMonthlyTotal: 'Monthly total (all included)',
      summaryDeposit: 'Refundable security deposit (1 month, before move-in)',
      summaryNoTax: 'No extra city tourist tax for mid-long term contracts.',
      accountRequiredTitle: 'Step 1 · Your Account',
      accountRequiredDesc:
        'Create your account or sign in to submit your application and access the Modo Community.',
      tabCreateAccount: 'Create Account',
      tabLogin: 'Sign In',
      fullName: 'Full Name',
      email: 'Email Address',
      password: 'Password (min. 6 chars)',
      cityOrigin: 'Current City / Moving From',
      roleLabel: 'Work / Study Profile',
      phone: 'Phone / WhatsApp',
      guestsCount: 'Occupants',
      purposeLabel: 'Purpose of stay',
      purposeOptions: [
        'Remote work / Relocation',
        'University / Study abroad',
        'Internship / Project assignment',
        'New personal chapter',
      ],
      aboutYouLabel: 'Tell us briefly about yourself & your move',
      aboutYouPlaceholder:
        'Share what brings you to the city, your daily routine, and preferred move-in timing...',
      submitRequest: 'Submit Application Request',
      submitting: 'Submitting request...',
      requestSentTitle: 'Application Request Received',
      requestSentRef: 'Reference ID:',
      requestSentBody:
        'Thank you! Your request has been sent to our team. Dates remain open until your agreement is signed. Check your email for Phase 2 document instructions.',
      calendarNotBlockedNotice:
        'Note: Dates are not blocked yet—our Host team blocks the calendar only after contract approval.',
      viewConfirmationEmail: 'Preview Confirmation Email',
      waitlistTitle: 'Priority Access for',
      waitlistDesc:
        'Residenza Beatrice opens in August 2027. Leave your contact details to be notified first when monthly applications open.',
      waitlistPeriod: 'Preferred move-in period (optional)',
      waitlistCta: 'Notify Me on Opening',
      waitlistDoneTitle: 'You are on the priority list for',
      waitlistDoneDesc: 'We will email you at',
      errSelectDates: 'Select your move-in and move-out dates on the calendar first.',
      errMinStay: 'Our minimum rental period is 1 month (at least 28 nights).',
      errOccupied: 'The selected range includes dates already blocked by the Host.',
      errNeedAccount: 'Sign in or create your account below before submitting.',
      errAboutYou: 'Please tell us a little about yourself and your stay.',
    },
    community: {
      kicker: 'Modo Community · City Chats',
      title: 'Connect with people in your city.',
      subtitle:
        'Select a city below to join its community chat, ask practical questions, and help fellow residents settle in.',
      loginPanelTitle: 'Member Access',
      loginPanelDesc:
        'Sign in or create an account to receive a confirmation email, post in city chats, and apply for apartments.',
      loginEmailNotice: 'A confirmation email has been sent to your address.',
      loggedInAs: 'Signed in as',
      citiesListTitle: 'Cities',
      citiesListHint: 'Choose a destination to open its chat.',
      chatTitlePrefix: 'Community Chat',
      chatSubtitleNice: 'Nice · Boulevard Carlone, 35 & Côte d’Azur residents',
      chatSubtitleMilano: "Milan · Viale Beatrice d'Este, 7 (Opening Aug 2027)",
      messagePlaceholderNice: 'Write a message to the Nice chat...',
      messagePlaceholderMilano: 'Write a message to the Milan chat...',
      sendMessage: 'Send',
      filterNice: 'Nice',
      filterMilano: 'Milan',
      signInToInteract: 'Sign in or create an account above to write in this city chat.',
      deleteMessage: 'Delete',
      emptyState: 'No messages in this city chat yet. Say hello!',
      messagesCount: 'messages',
      openCityBadge: 'Open',
      upcomingCityBadge: 'Aug 2027',
    },
    host: {
      loginTitle: 'Modo Stays Host Console',
      loginDesc:
        'Private area to manage monthly availability blocks, review tenant applications, moderate the Modo Community, adjust monthly rates and generate room QR codes.',
      accessCodeLabel: 'Host Access Code',
      accessCodePlaceholder: 'Enter owner passcode',
      accessCodeHint: 'Default demo code: 2026 (configurable via HOST_ACCESS_CODE).',
      loginButton: 'Enter Host Area',
      consoleKicker: 'Host Management · Mid-to-Long Term Stays',
      consoleTitle: 'Availability, Applications & Community',
      consoleSubtitle:
        'Approve tenant requests, manually block dates, moderate Modo Community members & chat messages, and update monthly pricing.',
      logout: 'Sign Out',
      tabCalendar: 'Calendar & Blocks',
      tabRequests: 'Applications & Email',
      tabCommunity: 'Community',
      tabSuitesQr: 'Suites, Rent & QR',
      tabIcs: 'Optional .ics Sync',
      statRequests: 'Pending Requests',
      statConfirmed: 'Confirmed Stays',
      statBlocks: 'Manual Blocks',
      statWaitlist: 'Milan Waitlist',
      blockDatesTitle: 'Block Dates on Calendar',
      blockDatesDesc:
        'Use this form to mark dates as occupied on the public calendar once a tenant signs or during maintenance.',
      addBlockBtn: 'Block Dates Now',
      approveAndBlockBtn: 'Approve & Block Dates',
      sendEmailBtn: 'Preview / Send Email',
      resendEmailBtn: 'Resend / Preview Email',
      emailSentBadge: 'Email Sent',
      removeBtn: 'Remove',
      communityMembersTitle: 'Registered Community Members',
      communityMembersDesc:
        'View all signed-up member emails and remove any member whose account should no longer have access.',
      communityMembersEmpty: 'No registered community members yet.',
      communityMessagesTitle: 'City Chat Messages Moderation',
      communityMessagesDesc:
        'Review messages in Nice and Milan chats and delete any content that violates community guidelines.',
      communityMessagesEmpty: 'No chat messages in this city yet.',
      removeMemberBtn: 'Remove Member',
      deleteMessageBtn: 'Delete Message',
    },
    footer: {
      addressesTitle: 'Locations',
      niceAddr: 'Nice (Open) — Boulevard Carlone, 35 · 06000 Nice, France',
      milanoAddr: "Milan (August 2027) — Viale Beatrice d'Este, 7 · 20122 Milano",
      navTitle: 'Navigation',
      summary:
        'Mid-to-long term apartments (min. 1 month) designed for effortless relocation, transparent selection and genuine local community.',
    },
    weekdays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    months: [
      'January',
      'February',
      'March',
      'April',
      'May',
      'June',
      'July',
      'August',
      'September',
      'October',
      'November',
      'December',
    ],
  },

  fr: {
    nav: {
      collection: 'Collection',
      destinations: 'Destinations',
      suites: 'Appartements',
      community: 'Modo Community',
      hostArea: 'Espace Hôte',
      applyNow: 'Postuler',
      signIn: 'Connexion Membre',
      memberBadge: 'Membre',
      signOut: 'Déconnexion',
    },
    hero: {
      kicker: 'Locations Moyen & Long Terme · Minimum 1 Mois · Charges Comprises',
      headline: 'Bien plus qu’un logement. Un lieu où se sentir chez soi.',
      subtitle:
        'Trouvez votre place dans une nouvelle ville. Découvrez des appartements pensés avec soin, installez-vous dans des quartiers d’exception et rejoignez une communauté qui facilite chaque nouveau départ.',
      ctaPrimary: 'Voir les Appartements',
      ctaSecondary: 'Les 5 Étapes de Sélection',
    },
    strip: {
      niceStatus: 'Nice · Disponible',
      niceSub: 'Suite Carlone Lumière · 900 € / mois (charges incluses)',
      milanoStatus: 'Milan · En Développement',
      milanoTitle: 'Ouverture Août 2027',
      milanoSub: "Viale Beatrice d'Este, 7 · Residenza Beatrice",
      termsLabel: 'Modèle Locatif',
      termsTitle: 'Min. 1 Mois · Sélection Transparente',
      termsSub: 'Loyer mensuel + 1 mois de dépôt de garantie · Accès communauté',
    },
    vision: {
      label: 'Notre Vision',
      headline: 'Faire de chaque nouvelle ville votre maison.',
      p1: 'S’installer dans une nouvelle ville devrait être une expérience enthousiasmante, jamais compliquée.',
      p2: 'Chez Modo Stays, trouver un appartement n’est que le début. Nous réunissons des espaces conçus avec goût, des emplacements bien connectés et une communauté de personnes vivant un nouveau chapitre.',
      p3: 'Que vous déménagiez pour le travail, vos études ou un nouveau projet de vie, nous rendons la transition fluide, confortable et humaine.',
    },
    process: {
      label: 'Processus de Sélection en 5 Phases',
      headline: 'Cinq étapes simples vers votre prochain chez-vous.',
      intro:
        'Chez Modo Stays, louer pour un mois ou plus est clair et transparent. L’envoi d’une demande ne bloque pas automatiquement le calendrier : notre équipe valide chaque dossier.',
      calendarCardTitle: 'Disponibilités — Suite Carlone Lumière (Nice)',
      calendarCardSubtitle:
        'Consultez les dates libres mises à jour par notre équipe et envoyez votre demande.',
      calendarManagedNote:
        'Le calendrier est géré manuellement par Modo Stays. Une demande ne bloque pas encore les dates.',
      availableLabel: 'Disponible',
      occupiedLabel: 'Bloqué / Occupé',
      openBookingCta: 'Voir le Calendrier & Postuler',
      steps: [
        {
          number: '01',
          title: 'Envoyez Votre Demande',
          summary:
            'Créez votre compte, consultez le calendrier (séjour min. 1 mois), présentez-vous et soumettez votre demande.',
          badge: 'Connexion',
        },
        {
          number: '02',
          title: 'Dossier par E-mail',
          summary:
            'Après examen de votre demande, nous vous envoyons par e-mail la liste détaillée des justificatifs (pièce d’identité, fiche de paie ou relevé bancaire/garant, justificatif pro/études et référence).',
        },
        {
          number: '03',
          title: 'Appel Vidéo Optionnel',
          summary:
            'Envie de rencontrer notre équipe et de poser vos questions ? Rejoignez un appel vidéo optionnel avec nous, même pendant la vérification des documents.',
        },
        {
          number: '04',
          title: 'Contrat, Contresignature & 1er Mois',
          summary:
            'Dossier approuvé ! Nous envoyons le contrat à signer et retourner. Nous le contresignons puis vous réglez le 1er mois (charges incluses). Priorité au premier contrat finalisé.',
        },
        {
          number: '05',
          title: 'État des Lieux Jour 1, Dépôt & Check-Out',
          summary:
            'Le Jour 1 à l’entrée, vous signez l’état des lieux et versez le dépôt de garantie d’1 mois. Au départ, un simple état des lieux de sortie clôture votre séjour.',
          highlight:
            'Économie circulaire : la chambre et l’appartement doivent être laissés propres et rangés, exactement comme trouvés à l’origine, prêts pour le prochain colocataire.',
        },
      ],
    },
    destinations: {
      label: 'Géographie Modo Stays',
      headline: 'Nos Destinations sur la Carte',
      subtitle:
        'Cliquez sur une ville pour centrer la carte, voir les disponibilités ou rejoindre la liste d’attente pour Milan.',
      clickToFocus: 'Cliquer pour centrer sur la carte',
      focusedOnMap: 'Centrée sur la carte',
      viewSuites: 'Voir les disponibilités',
      previewCity: 'Aperçu Milan',
      viewAllEurope: 'Vue d’ensemble',
      openOnMaps: 'Ouvrir dans Google Maps',
      mapCaption: 'Carte interactive Google My Maps — Modo Stays',
      focusPrefix: 'Zoom sur',
      availabilityOpen: 'Disponible au mois',
      availabilityUpcoming: 'Ouverture Août 2027 · Liste d’attente ouverte',
      loading: 'Chargement des destinations...',
    },
    suitesSection: {
      label: 'Collection d’Appartements',
      headline: 'Découvrir Nos Logements',
      viewAll: 'Voir tous les logements',
      perMonth: '/ mois',
      billsIncluded: 'charges incluses',
      depositShort: '+ 1 mois de dépôt remboursable',
      apply: 'Calendrier & Demande',
      discover: 'Liste d’attente',
      openBadge: 'Disponible',
      upcomingPrefix: 'Ouverture',
    },
    suitesDirectory: {
      kicker: 'Modo Stays · Nice & Milan',
      title: 'Nos Appartements',
      subtitle:
        'Logements conçus pour des séjours d’un mois minimum. Consultez les disponibilités gérées par l’hôte et déposez votre candidature.',
      filterAll: 'Tous',
      filterNice: 'Nice · Disponible',
      filterMilano: 'Milan · Août 2027',
      details: 'Voir & Postuler',
      preview: 'Aperçu',
      backToAll: 'Retour aux appartements',
      openNow: 'Disponible · Séjour min. 1 mois',
      inDevelopment: 'En Développement · Ouverture',
      maxGuests: 'personnes',
      experienceTitle: 'L’Expérience de Vie',
      amenitiesTitle: 'Équipements & Charges Incluses',
      neighborhoodTitle: 'Le Quartier',
      rulesTitle: 'Règles de la Maison',
      processTitle: 'Sélection en 5 Phases',
      processDesc:
        'La demande ne débite pas de carte et ne bloque pas les dates. Nous étudions votre profil, envoyons la liste des documents par e-mail et finalisons le contrat + dépôt d’1 mois.',
    },
    booking: {
      perMonth: '/ mois',
      billsIncludedDetail: 'Eau, électricité, fibre Wi-Fi et charges incluses',
      depositNote: 'Dépôt de garantie : 1 mois de loyer (restitué à la sortie)',
      minStayNote: 'Durée minimale : 1 mois · Calendrier géré par l’Hôte',
      hostManagedCalendar: 'Calendrier Hôte',
      prevMonth: 'Mois précédent',
      nextMonth: 'Mois suivant',
      available: 'Disponible',
      occupied: 'Occupé / Bloqué',
      selected: 'Sélectionné',
      checkIn: 'Date d’entrée',
      checkOut: 'Date de sortie',
      selectDate: 'Choisir une date',
      quickDuration: 'Durée rapide depuis l’entrée :',
      month1: '+1 Mois',
      months2: '+2 Mois',
      months3: '+3 Mois',
      summaryRent: 'Loyer mensuel de base',
      summaryBills: 'Charges, électricité & Wi-Fi fibre inclus',
      summaryMonthlyTotal: 'Total mensuel (tout compris)',
      summaryDeposit: 'Dépôt de garantie remboursable (1 mois, avant entrée)',
      summaryNoTax: 'Aucune taxe de séjour journalière sur les baux mensuels.',
      accountRequiredTitle: 'Étape 1 · Votre Compte',
      accountRequiredDesc:
        'Créez votre compte ou connectez-vous pour envoyer votre demande et accéder à la communauté.',
      tabCreateAccount: 'Créer un compte',
      tabLogin: 'Se connecter',
      fullName: 'Nom complet',
      email: 'Adresse e-mail',
      password: 'Mot de passe (min. 6 car.)',
      cityOrigin: 'Ville d’origine',
      roleLabel: 'Profil (Travail / Études)',
      phone: 'Téléphone / WhatsApp',
      guestsCount: 'Occupants',
      purposeLabel: 'Motif du séjour',
      purposeOptions: [
        'Télétravail / Mobilité professionnelle',
        'Études / Échange universitaire',
        'Stage / Mission temporaire',
        'Nouveau projet de vie',
      ],
      aboutYouLabel: 'Parlez-nous de vous et de votre séjour',
      aboutYouPlaceholder:
        'Expliquez votre projet dans la ville, votre activité et vos dates souhaitées...',
      submitRequest: 'Envoyer Ma Demande',
      submitting: 'Envoi en cours...',
      requestSentTitle: 'Demande Bien Enregistrée',
      requestSentRef: 'Référence :',
      requestSentBody:
        'Merci ! Votre demande a été transmise à notre équipe. Consultez votre boîte mail pour les instructions de la Phase 2 (documents).',
      calendarNotBlockedNotice:
        'Note : les dates ne sont pas bloquées automatiquement. L’hôte bloque le calendrier après signature du contrat.',
      viewConfirmationEmail: 'Aperçu de l’e-mail de confirmation',
      waitlistTitle: 'Accès prioritaire pour',
      waitlistDesc:
        'Residenza Beatrice ouvrira en août 2027. Laissez vos coordonnées pour être prévenu en priorité.',
      waitlistPeriod: 'Période souhaitée (optionnel)',
      waitlistCta: 'M’avertir à l’ouverture',
      waitlistDoneTitle: 'Inscription confirmée pour',
      waitlistDoneDesc: 'Nous vous contacterons à',
      errSelectDates: 'Veuillez sélectionner les dates d’entrée et de sortie.',
      errMinStay: 'La durée minimale de location est d’un mois (28 nuits minimum).',
      errOccupied: 'La période choisie inclut des dates déjà bloquées par l’hôte.',
      errNeedAccount: 'Connectez-vous ou créez votre compte ci-dessous pour postuler.',
      errAboutYou: 'Veuillez décrire brièvement votre profil et votre séjour.',
    },
    community: {
      kicker: 'Modo Community · Salons par Ville',
      title: 'Échangez dans votre nouvelle ville.',
      subtitle:
        'Choisissez une ville ci-dessous pour rejoindre son chat communautaire, poser vos questions et aider les nouveaux arrivants.',
      loginPanelTitle: 'Espace Membre',
      loginPanelDesc:
        'Connectez-vous ou créez un compte pour recevoir votre e-mail de confirmation, discuter par ville et postuler.',
      loginEmailNotice: 'Un e-mail de confirmation vient d’être envoyé à votre adresse.',
      loggedInAs: 'Connecté en tant que',
      citiesListTitle: 'Villes',
      citiesListHint: 'Sélectionnez une ville pour ouvrir son chat.',
      chatTitlePrefix: 'Chat Communauté',
      chatSubtitleNice: 'Nice · Boulevard Carlone, 35 & résidents Côte d’Azur',
      chatSubtitleMilano: "Milan · Viale Beatrice d'Este, 7 (Ouverture Août 2027)",
      messagePlaceholderNice: 'Écrivez un message dans le chat de Nice...',
      messagePlaceholderMilano: 'Écrivez un message dans le chat de Milan...',
      sendMessage: 'Envoyer',
      filterNice: 'Nice',
      filterMilano: 'Milan',
      signInToInteract:
        'Connectez-vous ou créez un compte ci-dessus pour écrire dans le chat de cette ville.',
      deleteMessage: 'Supprimer',
      emptyState: 'Aucun message dans ce chat pour le moment.',
      messagesCount: 'messages',
      openCityBadge: 'Ouvert',
      upcomingCityBadge: 'Août 2027',
    },
    host: {
      loginTitle: 'Console Hôte Modo Stays',
      loginDesc:
        'Espace privé pour bloquer le calendrier mensuel, gérer les candidatures, modérer la Modo Community et générer les QR codes.',
      accessCodeLabel: 'Code d’accès Hôte',
      accessCodePlaceholder: 'Entrez le code propriétaire',
      accessCodeHint: 'Code par défaut : 2026 (modifiable via HOST_ACCESS_CODE).',
      loginButton: 'Accéder à l’Espace Hôte',
      consoleKicker: 'Gestion Hôte · Moyen & Long Terme',
      consoleTitle: 'Calendrier, Candidatures & Communauté',
      consoleSubtitle:
        'Validez les demandes, bloquez le calendrier, modérez les membres et messages de la communauté et ajustez les loyers.',
      logout: 'Déconnexion',
      tabCalendar: 'Calendrier & Blocs',
      tabRequests: 'Demandes & E-mails',
      tabCommunity: 'Communauté',
      tabSuitesQr: 'Logements, Prix & QR',
      tabIcs: '.ics (Optionnel)',
      statRequests: 'Demandes en attente',
      statConfirmed: 'Baux confirmés',
      statBlocks: 'Blocs manuels',
      statWaitlist: 'Liste Milan',
      blockDatesTitle: 'Bloquer des Dates sur le Calendrier',
      blockDatesDesc:
        'Bloquez manuellement une période sur le calendrier public dès qu’un contrat est signé.',
      addBlockBtn: 'Bloquer ces Dates',
      approveAndBlockBtn: 'Approuver & Bloquer',
      sendEmailBtn: 'Voir / Envoyer E-mail',
      resendEmailBtn: 'Renvoyer / Voir E-mail',
      emailSentBadge: 'E-mail envoyé',
      removeBtn: 'Supprimer',
      communityMembersTitle: 'Membres Inscrits à la Communauté',
      communityMembersDesc:
        'Consultez les e-mails des personnes inscrites et retirez un membre si nécessaire.',
      communityMembersEmpty: 'Aucun membre inscrit pour le moment.',
      communityMessagesTitle: 'Modération des Chats par Ville',
      communityMessagesDesc:
        'Supprimez tout message ne respectant pas les règles de la communauté.',
      communityMessagesEmpty: 'Aucun message dans cette ville.',
      removeMemberBtn: 'Retirer le membre',
      deleteMessageBtn: 'Supprimer le message',
    },
    footer: {
      addressesTitle: 'Adresses',
      niceAddr: 'Nice (Ouvert) — Boulevard Carlone, 35 · 06000 Nice, France',
      milanoAddr: "Milan (Août 2027) — Viale Beatrice d'Este, 7 · 20122 Milan",
      navTitle: 'Navigation',
      summary:
        'Appartements moyen-long terme (min. 1 mois) pensés pour une installation sereine et une vraie communauté locale.',
    },
    weekdays: ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'],
    months: [
      'Janvier',
      'Février',
      'Mars',
      'Avril',
      'Mai',
      'Juin',
      'Juillet',
      'Août',
      'Septembre',
      'Octobre',
      'Novembre',
      'Décembre',
    ],
  },

  it: {
    nav: {
      collection: 'Collezione',
      destinations: 'Destinazioni',
      suites: 'Le Suite',
      community: 'Modo Community',
      hostArea: 'Area Host',
      applyNow: 'Prenota',
      signIn: 'Accedi / Registrati',
      memberBadge: 'Membro',
      signOut: 'Esci',
    },
    hero: {
      kicker: 'Affitto Medio-Lungo Termine · Minimo 1 Mese · Spese Incluse',
      headline: 'More than a place to stay. A place to belong.',
      subtitle:
        'Trova il tuo spazio in una nuova città. Scopri appartamenti progettati con cura in posizioni privilegiate e collegati a una community che rende ogni nuovo inizio più semplice.',
      ctaPrimary: 'Esplora gli Appartamenti',
      ctaSecondary: 'Come Funziona (5 Fasi)',
    },
    strip: {
      niceStatus: 'Nizza · Disponibile',
      niceSub: 'Suite Carlone Lumière · €900 / mese (spese incluse)',
      milanoStatus: 'Milano · In Sviluppo',
      milanoTitle: 'Apertura Agosto 2027',
      milanoSub: "Viale Beatrice d'Este, 7 · Residenza Beatrice",
      termsLabel: 'Formula Affitto',
      termsTitle: 'Min. 1 Mese · Selezione Chiara',
      termsSub: 'Canone mensile + 1 mensilità di deposito · Accesso community',
    },
    vision: {
      label: 'La Nostra Vision',
      headline: 'Far sentire casa ogni nuova città.',
      p1: 'Trasferirsi in una nuova città dovrebbe essere un’esperienza stimolante, non complicata.',
      p2: 'In Modo Stays crediamo che trovare casa sia solo l’inizio: uniamo appartamenti curati nei dettagli, quartieri ben collegati e una community di persone che vivono un nuovo inizio.',
      p3: 'Che tu ti sposti per lavoro, studio all’estero o un nuovo capitolo personale, rendiamo la transizione più fluida, confortevole e connessa.',
    },
    process: {
      label: 'Processo di Selezione in 5 Fasi',
      headline: 'Cinque passaggi semplici verso la tua nuova casa.',
      intro:
        'Il nostro processo rende chiaro ogni passo dalla prima richiesta al check-out. Le richieste non bloccano le date in automatico: il calendario viene aggiornato dal proprietario dopo l’approvazione.',
      calendarCardTitle: 'Disponibilità Live — Suite Carlone Lumière (Nizza)',
      calendarCardSubtitle:
        'Controlla sul calendario le date libere o bloccate da noi e invia la tua richiesta.',
      calendarManagedNote:
        'La disponibilità è aggiornata direttamente da Modo Stays: la richiesta non blocca ancora le date.',
      availableLabel: 'Libero',
      occupiedLabel: 'Occupato / Bloccato',
      openBookingCta: 'Vedi Calendario e Prenota',
      steps: [
        {
          number: '01',
          title: 'Invia la Richiesta',
          summary:
            'Crea il tuo account, guarda la disponibilità sul calendario (minimo 1 mese), raccontaci di te e manda la domanda.',
          badge: 'Login',
        },
        {
          number: '02',
          title: 'Documenti via Email',
          summary:
            'Esaminata la richiesta, ti manderemo un’email dettagliata con i documenti necessari (documento d’identità, busta paga/estratto conto proprio o dei genitori o lettera lavoro/studio, più referenza).',
        },
        {
          number: '03',
          title: 'Videochiamata Facoltativa',
          summary:
            'Vuoi conoscere il team e fare domande? Puoi partecipare a una videochiamata facoltativa con noi, anche mentre esaminiamo i tuoi documenti.',
        },
        {
          number: '04',
          title: 'Contratto, Controfirma e 1° Mese',
          summary:
            'Approvato! Ti inviamo il contratto: tu lo firmi e ce lo rimandi, noi lo controfirmiamo e te lo restituiamo—poi paghi il primo mese (spese incluse). Priorità a chi completa per primo.',
        },
        {
          number: '05',
          title: 'Stato di Fatto Giorno 1, Deposito e Check-out',
          summary:
            'All’ingresso (Giorno 1) firmi lo stato di fatto della casa e versi il deposito cauzionale di 1 mensilità. Al check-out facciamo un semplice controllo delle condizioni (condition check).',
          highlight:
            'Circular Economy: la camera e l’alloggio vanno lasciati puliti e in ordine esattamente come trovati all’origine, pronti per il prossimo coinquilino.',
        },
      ],
    },
    destinations: {
      label: 'Geografia Modo Stays',
      headline: 'Le Nostre Destinazioni sulla Mappa',
      subtitle:
        'Seleziona una città per centrare la mappa, verificare le date libere sul calendario o iscriverti per Milano.',
      clickToFocus: 'Clicca per centrare sulla mappa',
      focusedOnMap: 'Centrata sulla mappa',
      viewSuites: 'Vedi Disponibilità',
      previewCity: 'Anteprima Milano',
      viewAllEurope: 'Vista d’Insieme',
      openOnMaps: 'Apri su Google Maps',
      mapCaption: 'Mappa interattiva Google My Maps — Modo Stays',
      focusPrefix: 'Focus su',
      availabilityOpen: 'Disponibile per affitti mensili',
      availabilityUpcoming: 'Apertura Agosto 2027 · Lista d’attesa attiva',
      loading: 'Caricamento destinazioni...',
    },
    suitesSection: {
      label: 'Collezione Appartamenti',
      headline: 'Esplora gli Appartamenti',
      viewAll: 'Vedi tutte le suite',
      perMonth: '/ mese',
      billsIncluded: 'spese incluse',
      depositShort: '+ 1 mensilità di deposito cauzionale',
      apply: 'Vedi Calendario e Prenota',
      discover: 'Lista d’Attesa',
      openBadge: 'Aperta',
      upcomingPrefix: 'Apertura',
    },
    suitesDirectory: {
      kicker: 'Modo Stays · Nizza e Milano',
      title: 'Le Nostre Suite',
      subtitle:
        'Appartamenti curati per soggiorni di almeno un mese. Guarda la disponibilità aggiornata dal proprietario e invia la tua candidatura.',
      filterAll: 'Tutte',
      filterNice: 'Nizza · Aperta',
      filterMilano: 'Milano · Ago 2027',
      details: 'Calendario & Richiesta',
      preview: 'Anteprima',
      backToAll: 'Torna a tutte le suite',
      openNow: 'Disponibile · Minimo 1 mese',
      inDevelopment: 'In Sviluppo · Apertura',
      maxGuests: 'ospiti',
      experienceTitle: 'L’Esperienza della Casa',
      amenitiesTitle: 'Dotazioni e Spese Incluse',
      neighborhoodTitle: 'Il Quartiere',
      rulesTitle: 'Regole della Casa',
      processTitle: 'Selezione in 5 Fasi',
      processDesc:
        'La richiesta non effettua addebiti e non blocca le date sul calendario: riceverai un’email con i documenti richiesti, potrai fare una videochiamata facoltativa e bloccheremo l’alloggio alla firma del contratto + deposito (1 mensilità).',
    },
    booking: {
      perMonth: '/ mese',
      billsIncludedDetail: 'Utenze, Wi-Fi fibra e spese condominiali incluse',
      depositNote: 'Deposito cauzionale: 1 mensilità (restituita al check-out)',
      minStayNote: 'Durata minima: 1 mese · Calendario gestito dall’Host',
      hostManagedCalendar: 'Calendario Gestito Host',
      prevMonth: 'Mese precedente',
      nextMonth: 'Mese successivo',
      available: 'Libero',
      occupied: 'Occupato / Bloccato',
      selected: 'Selezionato',
      checkIn: 'Data di ingresso',
      checkOut: 'Data di uscita',
      selectDate: 'Seleziona data',
      quickDuration: 'Durata rapida dall’ingresso:',
      month1: '+1 Mese',
      months2: '+2 Mesi',
      months3: '+3 Mesi',
      summaryRent: 'Canone mensile base',
      summaryBills: 'Spese incluse (luce, acqua, Wi-Fi, condominio)',
      summaryMonthlyTotal: 'Totale mensile (tutto incluso)',
      summaryDeposit: 'Deposito cauzionale rimborsabile (1 mensilità, all’ingresso)',
      summaryNoTax: 'Nessuna tassa di soggiorno turistica per contratti mensili.',
      accountRequiredTitle: 'Fase 1 · Il Tuo Account',
      accountRequiredDesc:
        'Crea il tuo account o accedi per inviare la richiesta di soggiorno ed entrare nella Modo Community.',
      tabCreateAccount: 'Registrati',
      tabLogin: 'Accedi',
      fullName: 'Nome e Cognome',
      email: 'Indirizzo Email',
      password: 'Password (min. 6 caratteri)',
      cityOrigin: 'Città di provenienza',
      roleLabel: 'Attività (Lavoro / Studio)',
      phone: 'Telefono / WhatsApp',
      guestsCount: 'Ospiti',
      purposeLabel: 'Motivo del soggiorno',
      purposeOptions: [
        'Lavoro / Smart working / Trasferimento',
        'Studio universitario / Erasmus',
        'Stage / Progetto aziendale',
        'Nuovo capitolo personale',
      ],
      aboutYouLabel: 'Raccontaci brevemente di te e del tuo trasferimento',
      aboutYouPlaceholder:
        'Spiegaci cosa ti porta in città, la tua attività e il periodo ideale...',
      submitRequest: 'Invia Richiesta di Soggiorno',
      submitting: 'Invio richiesta...',
      requestSentTitle: 'Richiesta Inviata con Successo',
      requestSentRef: 'Codice riferimento:',
      requestSentBody:
        'Grazie! Abbiamo ricevuto la tua domanda. Controlla la tua email per i dettagli della Fase 2 (documenti).',
      calendarNotBlockedNotice:
        'Nota: le date non sono state bloccate in automatico; il calendario viene bloccato dall’Host dopo l’approvazione del contratto.',
      viewConfirmationEmail: 'Vedi Anteprima Email',
      waitlistTitle: 'Accesso prioritario per',
      waitlistDesc:
        'La dimora aprirà ad agosto 2027. Lascia i tuoi recapiti per essere avvisato appena apriamo le candidature mensili.',
      waitlistPeriod: 'Periodo di interesse (opzionale)',
      waitlistCta: 'Avvisami all’apertura',
      waitlistDoneTitle: 'Iscrizione confermata per',
      waitlistDoneDesc: 'Ti contatteremo all’indirizzo',
      errSelectDates: 'Seleziona prima le date di ingresso e uscita sul calendario.',
      errMinStay: 'Il soggiorno minimo è di 1 mese (almeno 28 notti).',
      errOccupied: 'L’intervallo scelto include date già bloccate dall’Host.',
      errNeedAccount: 'Registrati o accedi al tuo account qui sotto per inviare la domanda.',
      errAboutYou: 'Raccontaci brevemente di te e del motivo del soggiorno.',
    },
    community: {
      kicker: 'Modo Community · Chat per Città',
      title: 'Connettiti con chi vive nella tua città.',
      subtitle:
        'Scegli la città dall’elenco per entrare nella chat dedicata, fare domande e aiutare chi si trasferisce.',
      loginPanelTitle: 'Accesso Membri',
      loginPanelDesc:
        'Registrati o accedi con la tua email per ricevere l’email di conferma, scrivere nelle chat cittadine e inviare richieste.',
      loginEmailNotice: 'Email di conferma inviata al tuo indirizzo.',
      loggedInAs: 'Connesso come',
      citiesListTitle: 'Città',
      citiesListHint: 'Seleziona una città per aprire la sua chat.',
      chatTitlePrefix: 'Chat Community',
      chatSubtitleNice: 'Nizza · Boulevard Carlone, 35 & residenti Costa Azzurra',
      chatSubtitleMilano: "Milano · Viale Beatrice d'Este, 7 (Apertura Agosto 2027)",
      messagePlaceholderNice: 'Scrivi un messaggio nella chat di Nizza...',
      messagePlaceholderMilano: 'Scrivi un messaggio nella chat di Milano...',
      sendMessage: 'Invia',
      filterNice: 'Nizza',
      filterMilano: 'Milano',
      signInToInteract:
        'Accedi o registrati nella barra qui sopra per scrivere nella chat di questa città.',
      deleteMessage: 'Elimina',
      emptyState: 'Ancora nessun messaggio in questa chat. Scrivi per primo!',
      messagesCount: 'messaggi',
      openCityBadge: 'Aperta',
      upcomingCityBadge: 'Ago 2027',
    },
    host: {
      loginTitle: 'Area Riservata Host · Modo Stays',
      loginDesc:
        'Console semplificata per gestire calendario, richieste ricevute, membri e messaggi della community, prezzi mensili e QR code.',
      accessCodeLabel: 'Codice di accesso Host',
      accessCodePlaceholder: 'Inserisci il codice proprietario',
      accessCodeHint: 'Codice predefinito: 2026 (modificabile tramite HOST_ACCESS_CODE).',
      loginButton: 'Accedi all’Area Host',
      consoleKicker: 'Gestione Host · Affitto Medio-Lungo Termine',
      consoleTitle: 'Calendario, Richieste & Community',
      consoleSubtitle:
        'Blocca manualmente le date, gestisci le richieste, modera iscritti e messaggi della Modo Community e aggiorna i canoni.',
      logout: 'Esci',
      tabCalendar: 'Calendario & Blocchi',
      tabRequests: 'Richieste & Email',
      tabCommunity: 'Community',
      tabSuitesQr: 'Alloggi, Prezzo & QR',
      tabIcs: 'Link .ics (Opzionale)',
      statRequests: 'Richieste Ricevute',
      statConfirmed: 'Soggiorni Confermati',
      statBlocks: 'Blocchi Manuali',
      statWaitlist: 'Lista Milano',
      blockDatesTitle: 'Blocca Date sulla Stanza',
      blockDatesDesc:
        'Usa questo modulo per bloccare sul calendario pubblico le date confermate a un inquilino o per manutenzione.',
      addBlockBtn: 'Blocca Date Ora',
      approveAndBlockBtn: 'Approva & Blocca Calendario',
      sendEmailBtn: 'Vedi / Invia Email',
      resendEmailBtn: 'Reinvia / Vedi Email',
      emailSentBadge: 'Email Inviata',
      removeBtn: 'Rimuovi',
      communityMembersTitle: 'Persone Iscritte alla Community',
      communityMembersDesc:
        'Visualizza tutte le email degli utenti registrati e rimuovi chi non rispetta le linee guida.',
      communityMembersEmpty: 'Nessun utente registrato al momento.',
      communityMessagesTitle: 'Moderazione Messaggi Chat Città',
      communityMessagesDesc:
        'Controlla i messaggi delle chat di Nizza e Milano ed elimina quelli che violano le linee guida.',
      communityMessagesEmpty: 'Nessun messaggio presente per questa città.',
      removeMemberBtn: 'Rimuovi Utente',
      deleteMessageBtn: 'Elimina Messaggio',
    },
    footer: {
      addressesTitle: 'Indirizzi',
      niceAddr: 'Nizza (Aperta) — Boulevard Carlone, 35 · 06000 Nice, Francia',
      milanoAddr: "Milano (Agosto 2027) — Viale Beatrice d'Este, 7 · 20122 Milano",
      navTitle: 'Navigazione',
      summary:
        'Appartamenti medio-lungo termine (min. 1 mese) con selezione trasparente, spese incluse e community internazionale.',
    },
    weekdays: ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'],
    months: [
      'Gennaio',
      'Febbraio',
      'Marzo',
      'Aprile',
      'Maggio',
      'Giugno',
      'Luglio',
      'Agosto',
      'Settembre',
      'Ottobre',
      'Novembre',
      'Dicembre',
    ],
  },
};
