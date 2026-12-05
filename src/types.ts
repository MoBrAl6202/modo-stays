export type AppLanguage = 'en' | 'fr' | 'it';

export type LocationStatus = 'open' | 'development';

export type BookingChannel = 'direct' | 'airbnb' | 'booking' | 'manual';

export type PaymentStatus = 'requested' | 'paid' | 'pending' | 'external' | 'blocked';

export interface GeoCoordinates {
  lat: number;
  lng: number;
  placeId?: string;
  formattedAddress?: string;
}

export interface LocalizedText {
  en: string;
  fr: string;
  it: string;
}

export interface SuiteLocation {
  id: string;
  city: string;
  cityTranslations?: LocalizedText;
  country: string;
  countryTranslations?: LocalizedText;
  regionLabel: string;
  regionLabelTranslations?: LocalizedText;
  address: string;
  postalCity: string;
  geocodeQuery: string;
  status: LocationStatus;
  statusLabel: string;
  statusLabelTranslations?: LocalizedText;
  openingEstimate?: string;
  openingEstimateTranslations?: LocalizedText;
  headline: string;
  headlineTranslations?: LocalizedText;
  story: string;
  storyTranslations?: LocalizedText;
  neighborhoodHighlights: string[];
  neighborhoodHighlightsTranslations?: {
    en: string[];
    fr: string[];
    it: string[];
  };
  coordinates?: GeoCoordinates | null;
}

export interface Suite {
  id: string;
  slug: string;
  locationId: string;
  name: string;
  subtitle: string;
  subtitleTranslations?: LocalizedText;
  status: LocationStatus;
  openingDateLabel?: string;
  openingDateTranslations?: LocalizedText;
  monthlyPriceEur: number;
  monthlyRentBaseEur: number;
  billsAmountEur: number;
  depositMonths: number;
  minStayMonths: number;
  /** Maintained for backward compatibility with existing Host controls */
  pricePerNight: number;
  cleaningFee: number;
  cityTaxPerNight: number;
  maxGuests: number;
  sizeSqm: number;
  bedrooms: number;
  bathrooms: number;
  floor: string;
  floorTranslations?: LocalizedText;
  description: string;
  descriptionTranslations?: LocalizedText;
  designNotes: string;
  designNotesTranslations?: LocalizedText;
  amenities: string[];
  amenitiesTranslations?: {
    en: string[];
    fr: string[];
    it: string[];
  };
  houseRules: string[];
  houseRulesTranslations?: {
    en: string[];
    fr: string[];
    it: string[];
  };
  airbnbIcsUrl: string;
  bookingIcsUrl: string;
  lastAirbnbSync?: string | null;
  lastBookingSync?: string | null;
  lastAutoSyncAt?: string | null;
  lastSyncSummary?: string | null;
}

export interface BookingRecord {
  id: string;
  suiteId: string;
  channel: BookingChannel;
  checkIn: string;
  checkOut: string;
  guestName: string;
  guestEmail?: string;
  guestPhone?: string;
  guestsCount: number;
  totalAmountEur: number;
  monthlyRateEur?: number;
  depositEur?: number;
  stayPurpose?: string;
  applicantBio?: string;
  userId?: string;
  preferredLanguage?: AppLanguage;
  paymentStatus: PaymentStatus;
  stripeSessionId?: string;
  externalUid?: string;
  notes?: string;
  confirmationEmailSentAt?: string | null;
  createdAt: string;
}

export interface WaitlistEntry {
  id: string;
  locationId: string;
  suiteId?: string;
  name: string;
  email: string;
  preferredPeriod?: string;
  createdAt: string;
}

export interface CommunityUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  city: string;
  roleLabel: string;
  bio: string;
  createdAt: string;
}

export interface PublicCommunityUser {
  id: string;
  name: string;
  email: string;
  city: string;
  roleLabel: string;
  bio: string;
  createdAt: string;
}

export type CommunityTopic = 'tips' | 'work' | 'housing' | 'meetup';

export interface CommunityReply {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: string;
  body: string;
  createdAt: string;
}

export interface CommunityPost {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: string;
  cityTag: 'nice' | 'milano' | 'general';
  topic: CommunityTopic;
  title: string;
  body: string;
  replies: CommunityReply[];
  createdAt: string;
}

export interface AvailabilityBlock {
  checkIn: string;
  checkOut: string;
  bookingId: string;
}

export interface BookingConflict {
  suiteId: string;
  bookingA: BookingRecord;
  bookingB: BookingRecord;
  overlapStart: string;
  overlapEnd: string;
}

export interface SystemIntegrationStatus {
  stripeConfigured: boolean;
  stripeMode: 'live_or_test_api' | 'sandbox_preview';
  appBaseUrl: string;
  autoSyncIntervalMinutes: number;
  mapEmbedUrl?: string;
  emailConfigured?: boolean;
  emailProvider?: 'gmail_webhook' | 'resend' | 'none';
  hostNotificationConfigured?: boolean;
}
