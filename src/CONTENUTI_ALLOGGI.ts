/**
 * ============================================================================
 * MODO STAYS — CONTENT, DESCRIPTIONS, MONTHLY PRICING & PHOTOS
 * ============================================================================
 */

import type { AppLanguage, Suite, SuiteLocation } from './types';

export const BRAND_INFO = {
  nome: 'Modo Stays',
  sinceLabel: 'Since 2027',
  vision: 'Thoughtfully designed apartments. Prime locations. Effortless experiences.',
  titoloHero: 'More than a place to stay. A place to belong.',
  introduzioneHero:
    'Find your place in a new city. Discover thoughtfully designed living spaces, settle into exceptional locations and connect with a community that makes every new beginning feel easier.',
  cartellaFotoSpiegazione: 'public/foto-alloggi/',
  mappaMyMapsUrl:
    'https://www.google.com/maps/d/embed?mid=13zU9re6YjwjIcuAfEz5XPhBU9IqgT-k',
};

export const FOTO_GENERALI = {
  heroPrincipale: '/foto-alloggi/hero-principale.jpg',
  dettaglioOspitalita: '/foto-alloggi/dettaglio-ospitalita.jpg',
};

export const FOTO_ALLOGGI: Record<string, string[]> = {
  'carlone-lumiere': [
    '/foto-alloggi/nizza-carlone-1.jpg',
    '/foto-alloggi/hero-principale.jpg',
    '/foto-alloggi/dettaglio-ospitalita.jpg',
    '/foto-alloggi/planimetrianizza.png',
  ],
  'beatrice-design-concept': [
    '/foto-alloggi/milano-beatrice-1.jpg',
    '/foto-alloggi/dettaglio-ospitalita.jpg',
  ],
};

export const DESTINAZIONI_INIZIALI: SuiteLocation[] = [
  {
    id: 'nice',
    city: 'Nice',
    cityTranslations: { en: 'Nice', fr: 'Nice', it: 'Nizza' },
    country: 'France',
    countryTranslations: { en: 'France', fr: 'France', it: 'Francia' },
    regionLabel: 'French Riviera · France',
    regionLabelTranslations: {
      en: 'French Riviera · France',
      fr: 'Côte d’Azur · France',
      it: 'Costa Azzurra · Francia',
    },
    address: 'Boulevard Carlone, 35',
    postalCity: '06000 Nice, France',
    geocodeQuery: '35 Boulevard Carlone, 06000 Nice, France',
    status: 'open',
    statusLabel: 'Open · Monthly Stays',
    statusLabelTranslations: {
      en: 'Open · Monthly Stays',
      fr: 'Ouvert · Séjours Mensuels',
      it: 'Aperta · Affitti Mensili',
    },
    headline: 'Bright Riviera living just steps from the Promenade des Anglais.',
    headlineTranslations: {
      en: 'Bright Riviera living just steps from the Promenade des Anglais.',
      fr: 'Lumière azuréenne à deux pas de la Promenade des Anglais.',
      it: 'La luce chiara della Riviera, a pochi passi dalla Promenade.',
    },
    story:
      'On Boulevard Carlone 35 in Nice, high Belle Époque ceilings, brushed oak and natural linen create a calm residential base for remote workers, researchers and students staying one month or longer.',
    storyTranslations: {
      en: 'On Boulevard Carlone 35 in Nice, high Belle Époque ceilings, brushed oak and natural linen create a calm residential base for remote workers, researchers and students staying one month or longer.',
      fr: 'Au 35 Boulevard Carlone à Nice, hauts plafonds Belle Époque, chêne brossé et lin naturel offrent un pied-à-terre serein pour télétravailleurs, étudiants et séjours d’un mois ou plus.',
      it: 'In Boulevard Carlone 35 a Nizza, soffitti alti in stile Belle Époque, rovere spazzolato e lino naturale offrono una base serena per chi si ferma un mese o più per lavoro o studio.',
    },
    neighborhoodHighlights: [
      '3 minutes on foot from the Promenade des Anglais and seafront',
      'Direct Tram L2 connection to Nice Airport, Port and city center',
      'Surrounded by bakeries, cafés, markets and quiet residential streets',
    ],
    neighborhoodHighlightsTranslations: {
      en: [
        '3 minutes on foot from the Promenade des Anglais and seafront',
        'Direct Tram L2 connection to Nice Airport, Port and city center',
        'Surrounded by bakeries, cafés, markets and quiet residential streets',
      ],
      fr: [
        'À 3 minutes à pied de la Promenade des Anglais et de la mer',
        'Tram L2 direct vers l’aéroport de Nice, le centre et le port',
        'Quartier résidentiel animé de boulangeries, marchés et cafés',
      ],
      it: [
        '3 minuti a piedi dalla Promenade des Anglais e dal mare',
        'Tram L2 diretto verso aeroporto di Nizza, centro e porto',
        'Quartiere residenziale Carlone / Magnan con mercati e boulangerie',
      ],
    },
    coordinates: null,
  },
  {
    id: 'milano',
    city: 'Milan',
    cityTranslations: { en: 'Milan', fr: 'Milan', it: 'Milano' },
    country: 'Italy',
    countryTranslations: { en: 'Italy', fr: 'Italie', it: 'Italia' },
    regionLabel: 'Porta Romana · Italy',
    regionLabelTranslations: {
      en: 'Porta Romana · Italy',
      fr: 'Porta Romana · Italie',
      it: 'Porta Romana · Italia',
    },
    address: "Viale Beatrice d'Este, 7",
    postalCity: '20122 Milano, Italia',
    geocodeQuery: "Viale Beatrice d'Este 7, 20122 Milano, Italy",
    status: 'development',
    statusLabel: 'Opening August 2027',
    statusLabelTranslations: {
      en: 'Opening August 2027',
      fr: 'Ouverture Août 2027',
      it: 'Apertura Agosto 2027',
    },
    openingEstimate: 'August 2027',
    openingEstimateTranslations: {
      en: 'August 2027',
      fr: 'Août 2027',
      it: 'Agosto 2027',
    },
    headline: 'Milanese courtyard architecture, travertine and quiet focus.',
    headlineTranslations: {
      en: 'Milanese courtyard architecture, travertine and quiet focus.',
      fr: 'Architecture milanaise, cour intérieure calme et matériaux nobles.',
      it: 'Architettura milanese, cortili silenziosi e materia tattile.',
    },
    story:
      "Opening August 2027 on Viale Beatrice d'Este 7: an Italian home built for mid-to-long term stays in Milan, blending travertine stone, walnut joinery and peaceful courtyard light steps from Bocconi and Porta Romana.",
    storyTranslations: {
      en: "Opening August 2027 on Viale Beatrice d'Este 7: an Italian home built for mid-to-long term stays in Milan, blending travertine stone, walnut joinery and peaceful courtyard light steps from Bocconi and Porta Romana.",
      fr: "Ouverture en août 2027 au 7 Viale Beatrice d'Este : un appartement pensé pour les séjours mensuels à Milan, entre pierre travertin, noyer et lumière sur cour à deux pas de Bocconi et Porta Romana.",
      it: "Su Viale Beatrice d'Este 7 apriremo ad agosto 2027 la nostra dimora milanese per soggiorni mensili: pietra travertino, noce canaletto e luce filtrata dai cortili interni tra Bocconi e Porta Romana.",
    },
    neighborhoodHighlights: [
      'Along the tree-lined avenues between Porta Romana and Crocetta',
      '10 minutes on foot from Bocconi University, Quadronno & Fondazione Prada',
      'Opening August 2027 · Priority waitlist open now',
    ],
    neighborhoodHighlightsTranslations: {
      en: [
        'Along the tree-lined avenues between Porta Romana and Crocetta',
        '10 minutes on foot from Bocconi University, Quadronno & Fondazione Prada',
        'Opening August 2027 · Priority waitlist open now',
      ],
      fr: [
        'Le long des boulevards arborés entre Porta Romana et Crocetta',
        'À 10 minutes à pied de l’Université Bocconi et de la Fondazione Prada',
        'Ouverture prévue Août 2027 · Liste d’attente prioritaire ouverte',
      ],
      it: [
        'Lungo gli storici bastioni alberati tra Porta Romana e Crocetta',
        'A 10 minuti a piedi da Università Bocconi, Quadronno e Fondazione Prada',
        'Apertura prevista per Agosto 2027 · Lista d’attesa attiva',
      ],
    },
    coordinates: null,
  },
];

export const ALLOGGI_INIZIALI: Suite[] = [
  {
    id: 'carlone-lumiere',
    slug: 'suite-carlone-lumiere',
    locationId: 'nice',
    name: 'Suite Carlone Lumière',
    subtitle: 'Bright master apartment with French balconies · Min. 1 month stay',
    subtitleTranslations: {
      en: 'Bright master apartment with French balconies · Min. 1 month stay',
      fr: 'Appartement lumineux avec balcons à la française · Min. 1 mois',
      it: 'Appartamento luminoso con balcone alla francese · Min. 1 mese',
    },
    status: 'open',
    monthlyPriceEur: 900,
    monthlyRentBaseEur: 800,
    billsAmountEur: 100,
    depositMonths: 1,
    minStayMonths: 1,
    pricePerNight: 900,
    cleaningFee: 0,
    cityTaxPerNight: 0,
    maxGuests: 2,
    sizeSqm: 58,
    bedrooms: 1,
    bathrooms: 1,
    floor: '3rd floor with elevator',
    floorTranslations: {
      en: '3rd floor with elevator',
      fr: '3e étage avec ascenseur',
      it: '3° piano con ascensore',
    },
    description:
      'Thoughtfully designed 58 m² apartment on the third floor of a classic Nice residence on Boulevard Carlone. Created for comfortable stays of one month or more (€800 rent + €100 all bills included = €900/month, plus 1-month refundable security deposit). Features brushed oak floors, a dedicated workspace with fiber Wi-Fi, a fully equipped kitchen and two sunlit French balconies.',
    descriptionTranslations: {
      en: 'Thoughtfully designed 58 m² apartment on the third floor of a classic Nice residence on Boulevard Carlone. Created for comfortable stays of one month or more (€800 rent + €100 all bills included = €900/month, plus 1-month refundable security deposit). Features brushed oak floors, a dedicated workspace with fiber Wi-Fi, a fully equipped kitchen and two sunlit French balconies.',
      fr: 'Appartement de 58 m² situé au 3e étage d’un immeuble classique sur le Boulevard Carlone à Nice. Conçu pour des séjours d’un mois ou plus (800 € de loyer + 100 € de charges tout compris = 900 €/mois, plus 1 mois de dépôt de garantie remboursable). Parquet en chêne, bureau dédié avec fibre optique et cuisine entièrement équipée.',
      it: 'Appartamento luminoso di 58 m² al terzo piano di un palazzo storico su Boulevard Carlone a Nizza, progettato per soggiorni medio-lunghi da almeno un mese (€800 canone + €100 spese tutte incluse = €900/mese, più 1 mensilità di deposito cauzionale rimborsabile). Parquet in rovere, postazione studio con fibra veloce e cucina completa.',
    },
    designNotes:
      'Warm chalk plaster, limestone accents, raw linen drapery and natural brass details for effortless everyday living.',
    designNotesTranslations: {
      en: 'Warm chalk plaster, limestone accents, raw linen drapery and natural brass details for effortless everyday living.',
      fr: 'Enduit chaux chaleureux, pierre calcaire, rideaux en lin brut et détails en laiton naturel.',
      it: 'Palette in gesso caldo, pietra calcarea, tende in lino grezzo e dettagli in ottone naturale per vivere con serenità ogni giorno.',
    },
    amenities: [
      'All utilities included (electricity, water, heating, building fees)',
      'High-speed Fiber Wi-Fi & dedicated remote-work desk',
      'King bed with organic washed-linen bedding',
      'Full kitchen with oven, induction hob, fridge & espresso machine',
      'Travertine walk-in shower & washer-dryer',
      'Digital self check-in 24/7 + access to Modo Community',
    ],
    amenitiesTranslations: {
      en: [
        'All utilities included (electricity, water, heating, building fees)',
        'High-speed Fiber Wi-Fi & dedicated remote-work desk',
        'King bed with organic washed-linen bedding',
        'Full kitchen with oven, induction hob, fridge & espresso machine',
        'Travertine walk-in shower & washer-dryer',
        'Digital self check-in 24/7 + access to Modo Community',
      ],
      fr: [
        'Toutes charges incluses (eau, électricité, chauffage, copropriété)',
        'Wi-Fi Fibre optique haut débit & bureau de télétravail dédié',
        'Lit King Size avec linge en lin lavé biologique',
        'Cuisine équipée (plaques induction, four, réfrigérateur, espresso)',
        'Salle de bain en travertin & lave-linge séchant',
        'Arrivée autonome 24/7 + accès à Modo Community',
      ],
      it: [
        'Tutte le spese incluse (luce, acqua, riscaldamento, condominio)',
        'Wi-Fi Fibra ad alta velocità e scrivania dedicata per lavoro/studio',
        'Letto King con biancheria in lino lavato biologico',
        'Cucina completa con induzione, forno e macchina espresso',
        'Bagno in travertino con doccia walk-in e lavasciuga',
        'Self check-in digitale 24/7 + accesso alla Modo Community',
      ],
    },
    houseRules: [
      'Minimum stay: 1 month · Security deposit: 1 month’s rent',
      'Non-smoking apartment · No parties or events',
      'Return apartment clean and in original condition at check-out',
    ],
    houseRulesTranslations: {
      en: [
        'Minimum stay: 1 month · Security deposit: 1 month’s rent',
        'Non-smoking apartment · No parties or events',
        'Return apartment clean and in original condition at check-out',
      ],
      fr: [
        'Durée minimale : 1 mois · Dépôt de garantie : 1 mois de loyer',
        'Appartement non-fumeur · Fêtes interdites',
        'Restitution propre et conforme à l’état des lieux d’entrée',
      ],
      it: [
        'Soggiorno minimo: 1 mese · Deposito cauzionale: 1 mensilità',
        'Appartamento non fumatori · Vietate feste o eventi',
        'Riconsegna al check-out pulito e nelle condizioni iniziali',
      ],
    },
    airbnbIcsUrl: '',
    bookingIcsUrl: '',
    lastAirbnbSync: null,
    lastBookingSync: null,
    lastAutoSyncAt: null,
    lastSyncSummary: 'Calendar managed manually by Host (+ optional .ics)',
  },
  {
    id: 'beatrice-design-concept',
    slug: 'residenza-beatrice-milano',
    locationId: 'milano',
    name: 'Residenza Beatrice — Milano Suite',
    subtitle: "Opening August 2027 · Viale Beatrice d'Este 7 · Min. 1 month",
    subtitleTranslations: {
      en: "Opening August 2027 · Viale Beatrice d'Este 7 · Min. 1 month",
      fr: "Ouverture Août 2027 · Viale Beatrice d'Este 7 · Min. 1 mois",
      it: "Apertura Agosto 2027 · Viale Beatrice d'Este 7 · Min. 1 mese",
    },
    status: 'development',
    openingDateLabel: 'August 2027',
    openingDateTranslations: {
      en: 'August 2027',
      fr: 'Août 2027',
      it: 'Agosto 2027',
    },
    monthlyPriceEur: 950,
    monthlyRentBaseEur: 850,
    billsAmountEur: 100,
    depositMonths: 1,
    minStayMonths: 1,
    pricePerNight: 950,
    cleaningFee: 0,
    cityTaxPerNight: 0,
    maxGuests: 2,
    sizeSqm: 65,
    bedrooms: 1,
    bathrooms: 1,
    floor: 'Raised courtyard floor',
    floorTranslations: {
      en: 'Raised courtyard floor',
      fr: 'Rez-de-jardin sur cour intérieure',
      it: 'Piano rialzato su corte interna',
    },
    description:
      "Opening in August 2027 on Viale Beatrice d'Este 7, Residenza Beatrice brings Modo Stays’ monthly living model to Milan. Overlooking a quiet private courtyard near Bocconi University and Porta Romana, it is crafted for visiting professionals, creatives and postgraduate students.",
    descriptionTranslations: {
      en: "Opening in August 2027 on Viale Beatrice d'Este 7, Residenza Beatrice brings Modo Stays’ monthly living model to Milan. Overlooking a quiet private courtyard near Bocconi University and Porta Romana, it is crafted for visiting professionals, creatives and postgraduate students.",
      fr: "Ouverture en août 2027 au 7 Viale Beatrice d'Este : la Residenza Beatrice apporte l’offre mensuelle Modo Stays à Milan. Donnant sur une cour calme près de Bocconi et Porta Romana, elle est idéale pour professionnels et étudiants.",
      it: "Con apertura prevista ad agosto 2027 in Viale Beatrice d'Este 7, la Residenza Beatrice porta a Milano la formula mensile di Modo Stays. Affacciata su un cortile verde riservato tra Bocconi e Porta Romana, è pensata per professionisti, creativi e studenti internazionali.",
    },
    designNotes:
      'Curved Italian walnut boiserie, sculptural Roman travertine hearth and slim steel-framed garden windows.',
    designNotesTranslations: {
      en: 'Curved Italian walnut boiserie, sculptural Roman travertine hearth and slim steel-framed garden windows.',
      fr: 'Boiserie courbe en noyer italien, cheminée en travertin romain et verrières sur jardin intérieur.',
      it: 'Boiserie curva in noce nazionale, camino scultoreo su basamento in travertino romano e serramenti in ferro-finestra sul giardino.',
    },
    amenities: [
      'All utilities, heating & Fiber Wi-Fi included',
      'Quiet private green courtyard view',
      'Dedicated study desk & architectural lighting',
      'Custom stone & walnut kitchen',
      'Immediate access to Metro Porta Romana / Crocetta (M3)',
    ],
    amenitiesTranslations: {
      en: [
        'All utilities, heating & Fiber Wi-Fi included',
        'Quiet private green courtyard view',
        'Dedicated study desk & architectural lighting',
        'Custom stone & walnut kitchen',
        'Immediate access to Metro Porta Romana / Crocetta (M3)',
      ],
      fr: [
        'Toutes charges, chauffage et Wi-Fi Fibre inclus',
        'Vue calme sur cour intérieure arborée',
        'Espace bureau dédié & éclairage architectural',
        'Cuisine sur mesure en pierre et noyer',
        'Accès immédiat au métro Porta Romana / Crocetta (M3)',
      ],
      it: [
        'Utenze, riscaldamento e Wi-Fi Fibra inclusi nel canone',
        'Affaccio silenzioso su corte verde privata',
        'Zona studio dedicata con illuminazione architetturale',
        'Cucina compatta su misura in pietra e legno',
        'Accesso immediato a Metro Porta Romana / Crocetta (M3)',
      ],
    },
    houseRules: [
      'Opening August 2027 · Priority waitlist open now',
      'Minimum stay: 1 month · 1 month security deposit',
      'Direct monthly applications open upon completion',
    ],
    houseRulesTranslations: {
      en: [
        'Opening August 2027 · Priority waitlist open now',
        'Minimum stay: 1 month · 1 month security deposit',
        'Direct monthly applications open upon completion',
      ],
      fr: [
        'Ouverture Août 2027 · Liste d’attente ouverte',
        'Durée minimale : 1 mois · Dépôt de garantie d’1 mois',
        'Candidatures mensuelles ouvertes dès la fin des travaux',
      ],
      it: [
        'Apertura prevista: Agosto 2027 · Lista d’attesa attiva',
        'Soggiorno minimo: 1 mese · Deposito 1 mensilità',
        'Candidature mensili attive all’apertura',
      ],
    },
    airbnbIcsUrl: '',
    bookingIcsUrl: '',
    lastAirbnbSync: null,
    lastBookingSync: null,
    lastAutoSyncAt: null,
    lastSyncSummary: 'In preparation for August 2027 opening',
  },
];

export function localizeLocation(loc: SuiteLocation, lang: AppLanguage) {
  return {
    city: loc.cityTranslations?.[lang] || loc.city,
    country: loc.countryTranslations?.[lang] || loc.country,
    regionLabel: loc.regionLabelTranslations?.[lang] || loc.regionLabel,
    statusLabel: loc.statusLabelTranslations?.[lang] || loc.statusLabel,
    openingEstimate: loc.openingEstimateTranslations?.[lang] || loc.openingEstimate,
    headline: loc.headlineTranslations?.[lang] || loc.headline,
    story: loc.storyTranslations?.[lang] || loc.story,
    highlights:
      loc.neighborhoodHighlightsTranslations?.[lang] || loc.neighborhoodHighlights,
  };
}

export function localizeSuite(suite: Suite, lang: AppLanguage) {
  return {
    subtitle: suite.subtitleTranslations?.[lang] || suite.subtitle,
    openingDateLabel:
      suite.openingDateTranslations?.[lang] || suite.openingDateLabel,
    floor: suite.floorTranslations?.[lang] || suite.floor,
    description: suite.descriptionTranslations?.[lang] || suite.description,
    designNotes: suite.designNotesTranslations?.[lang] || suite.designNotes,
    amenities: suite.amenitiesTranslations?.[lang] || suite.amenities,
    houseRules: suite.houseRulesTranslations?.[lang] || suite.houseRules,
  };
}
