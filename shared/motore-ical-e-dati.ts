import {
  ALLOGGI_INIZIALI,
  BRAND_INFO,
  DESTINAZIONI_INIZIALI,
} from '../src/CONTENUTI_ALLOGGI.ts';
import type {
  BookingConflict,
  BookingRecord,
  CommunityPost,
  CommunityUser,
  PublicCommunityUser,
  Suite,
  SuiteLocation,
  WaitlistEntry,
} from '../src/types.ts';

export const AUTO_SYNC_INTERVAL_MINUTES = 15;
const AUTO_SYNC_INTERVAL_MS = AUTO_SYNC_INTERVAL_MINUTES * 60 * 1000;

export interface DatabaseState {
  locations: SuiteLocation[];
  suites: Suite[];
  bookings: BookingRecord[];
  waitlist: WaitlistEntry[];
  users?: CommunityUser[];
  communityPosts?: CommunityPost[];
  sessionSigningKey?: string;
  mapEmbedUrl?: string;
}

/**
 * Converte qualsiasi link di Google My Maps (/edit?mid=..., /view?mid=..., /embed?mid=...)
 * nel formato sicuro per l'inserimento nel sito.
 */
export function convertiLinkMyMaps(rawUrl: string): string {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    const mid = parsed.searchParams.get('mid');
    if (mid && parsed.hostname.includes('google.')) {
      return `https://www.google.com/maps/d/embed?mid=${encodeURIComponent(mid)}`;
    }
    return trimmed;
  } catch {
    if (/^[A-Za-z0-9_-]{15,}$/.test(trimmed)) {
      return `https://www.google.com/maps/d/embed?mid=${trimmed}`;
    }
    return trimmed;
  }
}

export interface SuiteUpdatePatch {
  name?: string;
  subtitle?: string;
  status?: 'open' | 'development';
  openingDateLabel?: string;
  monthlyPriceEur?: number;
  monthlyRentBaseEur?: number;
  billsAmountEur?: number;
  depositMonths?: number;
  minStayMonths?: number;
  pricePerNight?: number;
  cleaningFee?: number;
  cityTaxPerNight?: number;
  maxGuests?: number;
  sizeSqm?: number;
  bedrooms?: number;
  bathrooms?: number;
  floor?: string;
  description?: string;
  designNotes?: string;
  amenities?: string[];
  houseRules?: string[];
}

export const SEED_COMMUNITY_POSTS: CommunityPost[] = [
  {
    id: 'POST-SEED-NICE-1',
    authorId: 'modo-team',
    authorName: 'Modo Stays Team',
    authorRole: 'Host · Nice',
    cityTag: 'nice',
    topic: 'tips',
    title: '',
    body: 'Welcome to the Nice community chat! Ask about Boulevard Carlone, Tram Line 2 to the airport, coworking cafés or meet other residents.',
    replies: [],
    createdAt: '2026-11-15T10:00:00.000Z',
  },
  {
    id: 'POST-SEED-NICE-2',
    authorId: 'modo-member-camille',
    authorName: 'Camille Laurent',
    authorRole: 'Product Designer · Remote in Nice',
    cityTag: 'nice',
    topic: 'work',
    title: '',
    body: 'Stayed 2 months working remotely on EST hours—fiber Wi-Fi in the apartment is super reliable for calls, and Boulangerie Carlone two streets down is great in the morning.',
    replies: [],
    createdAt: '2026-11-22T15:20:00.000Z',
  },
  {
    id: 'POST-SEED-MILAN-1',
    authorId: 'modo-team',
    authorName: 'Modo Stays Team',
    authorRole: 'Host · Milan',
    cityTag: 'milano',
    topic: 'tips',
    title: '',
    body: "Welcome to the Milan chat! Residenza Beatrice (Viale Beatrice d'Este, 7 — Porta Romana / Bocconi area) opens in August 2027. Introduce yourself or share Milan tips here.",
    replies: [],
    createdAt: '2026-11-25T11:00:00.000Z',
  },
];

export function generateRandomHexKey(byteLength = 32): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function createSeedState(): DatabaseState {
  return {
    locations: structuredClone(DESTINAZIONI_INIZIALI),
    suites: structuredClone(ALLOGGI_INIZIALI),
    mapEmbedUrl: BRAND_INFO.mappaMyMapsUrl,
    sessionSigningKey: generateRandomHexKey(32),
    users: [],
    communityPosts: structuredClone(SEED_COMMUNITY_POSTS),
    bookings: [
      {
        id: 'MS-2026-101',
        suiteId: 'carlone-lumiere',
        channel: 'manual',
        checkIn: '2026-11-18',
        checkOut: '2026-11-22',
        guestName: 'Host Preparation Block',
        guestsCount: 0,
        totalAmountEur: 0,
        paymentStatus: 'blocked',
        notes: 'Initial apartment preparation & photography block',
        createdAt: '2026-11-10T09:15:00.000Z',
      },
    ],
    waitlist: [],
  };
}

export function reconcileCatalogState(state: DatabaseState): boolean {
  const allowedLocationIds = new Set(DESTINAZIONI_INIZIALI.map((l) => l.id));
  const allowedSuiteIds = new Set(ALLOGGI_INIZIALI.map((s) => s.id));
  let mutated = false;

  if (!state.sessionSigningKey) {
    state.sessionSigningKey = generateRandomHexKey(32);
    mutated = true;
  }
  if (!Array.isArray(state.users)) {
    state.users = [];
    mutated = true;
  }
  if (!Array.isArray(state.communityPosts)) {
    state.communityPosts = structuredClone(SEED_COMMUNITY_POSTS);
    mutated = true;
  } else if (
    state.communityPosts.some((p) => p.id === 'POST-SEED-1') &&
    !state.communityPosts.some((p) => p.cityTag === 'milano')
  ) {
    // Upgrade legacy seed feed into clean Nice & Milan city chats
    state.communityPosts = state.communityPosts.filter(
      (p) => p.id !== 'POST-SEED-1' && p.id !== 'POST-SEED-2'
    );
    state.communityPosts.unshift(...structuredClone(SEED_COMMUNITY_POSTS));
    mutated = true;
  }

  const nextLocations = state.locations.filter((l) => allowedLocationIds.has(l.id));
  if (nextLocations.length !== state.locations.length) {
    state.locations = nextLocations;
    mutated = true;
  }
  for (const seedLoc of DESTINAZIONI_INIZIALI) {
    const existing = state.locations.find((l) => l.id === seedLoc.id);
    if (!existing) {
      state.locations.push(structuredClone(seedLoc));
      mutated = true;
    } else if (!existing.headlineTranslations) {
      // Merge multilingual fields onto existing persisted records
      existing.cityTranslations = seedLoc.cityTranslations;
      existing.countryTranslations = seedLoc.countryTranslations;
      existing.regionLabelTranslations = seedLoc.regionLabelTranslations;
      existing.statusLabelTranslations = seedLoc.statusLabelTranslations;
      existing.openingEstimateTranslations = seedLoc.openingEstimateTranslations;
      existing.headline = seedLoc.headline;
      existing.headlineTranslations = seedLoc.headlineTranslations;
      existing.story = seedLoc.story;
      existing.storyTranslations = seedLoc.storyTranslations;
      existing.neighborhoodHighlights = seedLoc.neighborhoodHighlights;
      existing.neighborhoodHighlightsTranslations = seedLoc.neighborhoodHighlightsTranslations;
      mutated = true;
    }
  }

  const nextSuites = state.suites.filter((s) => allowedSuiteIds.has(s.id));
  if (nextSuites.length !== state.suites.length) {
    state.suites = nextSuites;
    mutated = true;
  }
  for (const seedSuite of ALLOGGI_INIZIALI) {
    const existing = state.suites.find((s) => s.id === seedSuite.id);
    if (!existing) {
      state.suites.push(structuredClone(seedSuite));
      mutated = true;
    } else if (typeof existing.monthlyPriceEur !== 'number') {
      // Migrate legacy nightly-only record to mid-to-long term monthly defaults while keeping ICS links
      existing.monthlyPriceEur = seedSuite.monthlyPriceEur;
      existing.monthlyRentBaseEur = seedSuite.monthlyRentBaseEur;
      existing.billsAmountEur = seedSuite.billsAmountEur;
      existing.depositMonths = seedSuite.depositMonths;
      existing.minStayMonths = seedSuite.minStayMonths;
      existing.pricePerNight = seedSuite.monthlyPriceEur;
      existing.cleaningFee = 0;
      existing.cityTaxPerNight = 0;
      existing.subtitle = seedSuite.subtitle;
      existing.subtitleTranslations = seedSuite.subtitleTranslations;
      existing.openingDateTranslations = seedSuite.openingDateTranslations;
      existing.floorTranslations = seedSuite.floorTranslations;
      existing.description = seedSuite.description;
      existing.descriptionTranslations = seedSuite.descriptionTranslations;
      existing.designNotes = seedSuite.designNotes;
      existing.designNotesTranslations = seedSuite.designNotesTranslations;
      existing.amenities = seedSuite.amenities;
      existing.amenitiesTranslations = seedSuite.amenitiesTranslations;
      existing.houseRules = seedSuite.houseRules;
      existing.houseRulesTranslations = seedSuite.houseRulesTranslations;
      mutated = true;
    }
  }

  const nextBookings = state.bookings.filter((b) => allowedSuiteIds.has(b.suiteId));
  if (nextBookings.length !== state.bookings.length) {
    state.bookings = nextBookings;
    mutated = true;
  }

  if (Array.isArray(state.waitlist)) {
    const nextWaitlist = state.waitlist.filter((w) =>
      allowedLocationIds.has(w.locationId)
    );
    if (nextWaitlist.length !== state.waitlist.length) {
      state.waitlist = nextWaitlist;
      mutated = true;
    }
  } else {
    state.waitlist = [];
    mutated = true;
  }

  return mutated;
}

export function findSuiteInState(
  state: DatabaseState,
  idOrSlug: string
): Suite | undefined {
  const clean = idOrSlug.replace(/\.ics$/i, '');
  return state.suites.find((s) => s.id === clean || s.slug === clean);
}

export function applySuitePatch(suite: Suite, patch: SuiteUpdatePatch): Suite {
  if (typeof patch.name === 'string' && patch.name.trim()) {
    suite.name = patch.name.trim();
  }
  if (typeof patch.subtitle === 'string') {
    suite.subtitle = patch.subtitle.trim();
  }
  if (patch.status === 'open' || patch.status === 'development') {
    suite.status = patch.status;
  }
  if (typeof patch.openingDateLabel === 'string') {
    suite.openingDateLabel = patch.openingDateLabel.trim();
  }
  if (typeof patch.monthlyRentBaseEur === 'number' && patch.monthlyRentBaseEur >= 0) {
    suite.monthlyRentBaseEur = Math.round(patch.monthlyRentBaseEur);
  }
  if (typeof patch.billsAmountEur === 'number' && patch.billsAmountEur >= 0) {
    suite.billsAmountEur = Math.round(patch.billsAmountEur);
  }
  if (typeof patch.monthlyPriceEur === 'number' && patch.monthlyPriceEur >= 0) {
    suite.monthlyPriceEur = Math.round(patch.monthlyPriceEur);
    suite.pricePerNight = suite.monthlyPriceEur;
  } else if (
    typeof patch.monthlyRentBaseEur === 'number' ||
    typeof patch.billsAmountEur === 'number'
  ) {
    suite.monthlyPriceEur = (suite.monthlyRentBaseEur || 0) + (suite.billsAmountEur || 0);
    suite.pricePerNight = suite.monthlyPriceEur;
  }
  if (typeof patch.depositMonths === 'number' && patch.depositMonths >= 0) {
    suite.depositMonths = Math.max(0, Math.round(patch.depositMonths));
  }
  if (typeof patch.minStayMonths === 'number' && patch.minStayMonths >= 1) {
    suite.minStayMonths = Math.max(1, Math.round(patch.minStayMonths));
  }
  if (typeof patch.pricePerNight === 'number' && patch.pricePerNight >= 0 && typeof patch.monthlyPriceEur !== 'number') {
    suite.pricePerNight = Math.round(patch.pricePerNight);
  }
  if (typeof patch.cleaningFee === 'number' && patch.cleaningFee >= 0) {
    suite.cleaningFee = Math.round(patch.cleaningFee);
  }
  if (typeof patch.cityTaxPerNight === 'number' && patch.cityTaxPerNight >= 0) {
    suite.cityTaxPerNight = Math.round(patch.cityTaxPerNight);
  }
  if (typeof patch.maxGuests === 'number' && patch.maxGuests >= 1) {
    suite.maxGuests = Math.round(patch.maxGuests);
  }
  if (typeof patch.sizeSqm === 'number' && patch.sizeSqm >= 1) {
    suite.sizeSqm = Math.round(patch.sizeSqm);
  }
  if (typeof patch.bedrooms === 'number' && patch.bedrooms >= 0) {
    suite.bedrooms = Math.round(patch.bedrooms);
  }
  if (typeof patch.bathrooms === 'number' && patch.bathrooms >= 1) {
    suite.bathrooms = Math.round(patch.bathrooms);
  }
  if (typeof patch.floor === 'string') {
    suite.floor = patch.floor.trim();
  }
  if (typeof patch.description === 'string') {
    suite.description = patch.description.trim();
  }
  if (typeof patch.designNotes === 'string') {
    suite.designNotes = patch.designNotes.trim();
  }
  if (Array.isArray(patch.amenities)) {
    suite.amenities = patch.amenities.map((s) => s.trim()).filter(Boolean);
  }
  if (Array.isArray(patch.houseRules)) {
    suite.houseRules = patch.houseRules.map((s) => s.trim()).filter(Boolean);
  }
  return suite;
}

export function isCalendarBlockingBooking(booking: BookingRecord): boolean {
  return (
    booking.paymentStatus === 'paid' ||
    booking.paymentStatus === 'external' ||
    booking.paymentStatus === 'blocked'
  );
}

/**
 * Controlla sovrapposizioni solo contro prenotazioni approvate/bloccate.
 * Le richieste ('requested' / 'pending') NON bloccano il calendario.
 */
export function hasDateOverlap(
  state: DatabaseState,
  suiteId: string,
  checkIn: string,
  checkOut: string
): boolean {
  return state.bookings.some(
    (b) =>
      b.suiteId === suiteId &&
      isCalendarBlockingBooking(b) &&
      b.checkIn < checkOut &&
      b.checkOut > checkIn
  );
}

export function detectConflicts(state: DatabaseState): BookingConflict[] {
  const conflicts: BookingConflict[] = [];
  for (const suite of state.suites) {
    const list = state.bookings
      .filter((b) => b.suiteId === suite.id && isCalendarBlockingBooking(b))
      .sort((a, b) => a.checkIn.localeCompare(b.checkIn));
    for (let i = 0; i < list.length; i += 1) {
      for (let j = i + 1; j < list.length; j += 1) {
        const a = list[i];
        const b = list[j];
        if (a.checkIn < b.checkOut && a.checkOut > b.checkIn) {
          conflicts.push({
            suiteId: suite.id,
            bookingA: a,
            bookingB: b,
            overlapStart: a.checkIn > b.checkIn ? a.checkIn : b.checkIn,
            overlapEnd: a.checkOut < b.checkOut ? a.checkOut : b.checkOut,
          });
        }
      }
    }
  }
  return conflicts;
}

export function diffNights(checkIn: string, checkOut: string): number {
  const start = Date.parse(`${checkIn}T00:00:00Z`);
  const end = Date.parse(`${checkOut}T00:00:00Z`);
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return 0;
  return Math.round((end - start) / (1000 * 60 * 60 * 24));
}

export function isAtLeastOneMonth(checkIn: string, checkOut: string): boolean {
  return diffNights(checkIn, checkOut) >= 28;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isSafeIsoDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value.trim());
}

export function toPublicCommunityUser(user: CommunityUser): PublicCommunityUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    city: user.city,
    roleLabel: user.roleLabel,
    bio: user.bio,
    createdAt: user.createdAt,
  };
}

// ============================================================================
// SICUREZZA WEB CRYPTO (COMPATIBILE NODE 22 + CLOUDFLARE WORKERS)
// ============================================================================

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array<ArrayBuffer> {
  const clean = hex.trim();
  const out = new Uint8Array(new ArrayBuffer(clean.length / 2));
  for (let i = 0; i < out.length; i += 1) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64url: string): string | null {
  try {
    const padded = b64url.replace(/-/g, '+').replace(/_/g, '/');
    const padLen = (4 - (padded.length % 4)) % 4;
    const binary = atob(padded + '='.repeat(padLen));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

export async function hashPassword(password: string): Promise<string> {
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations: 100_000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return `pbkdf2$${bytesToHex(salt)}$${bytesToHex(new Uint8Array(derived))}`;
}

export async function verifyPassword(
  password: string,
  storedHash: string
): Promise<boolean> {
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'pbkdf2') return false;
  const [, saltHex, expectedHex] = parts;
  if (!saltHex || !expectedHex || expectedHex.length % 2 !== 0) return false;

  const salt = hexToBytes(saltHex);
  const expected = hexToBytes(expectedHex);
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations: 100_000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return constantTimeEqual(new Uint8Array(derived), expected);
}

export interface MemberTokenPayload {
  sub: string;
  email: string;
  name: string;
  exp: number;
}

export async function createMemberToken(
  user: CommunityUser,
  signingKey: string,
  ttlSeconds = 60 * 60 * 24 * 7
): Promise<string> {
  const payload: MemberTokenPayload = {
    sub: user.id,
    email: user.email,
    name: user.name,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encodedPayload = toBase64Url(JSON.stringify(payload));
  const hmacKey = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(signingKey),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign(
    'HMAC',
    hmacKey,
    new TextEncoder().encode(encodedPayload)
  );
  return `${encodedPayload}.${bytesToBase64Url(new Uint8Array(sig))}`;
}

export async function verifyMemberToken(
  token: string,
  signingKey: string
): Promise<MemberTokenPayload | null> {
  if (!token || !signingKey) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, encodedSig] = parts;
  if (!encodedPayload || !encodedSig) return null;

  const hmacKey = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(signingKey),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const expectedSig = new Uint8Array(
    await crypto.subtle.sign(
      'HMAC',
      hmacKey,
      new TextEncoder().encode(encodedPayload)
    )
  );
  const expectedEncodedSig = bytesToBase64Url(expectedSig);

  const a = new TextEncoder().encode(encodedSig);
  const b = new TextEncoder().encode(expectedEncodedSig);
  if (!constantTimeEqual(a, b)) return null;

  const jsonStr = fromBase64Url(encodedPayload);
  if (!jsonStr) return null;
  try {
    const parsed = JSON.parse(jsonStr) as MemberTokenPayload;
    if (!parsed.sub || !parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

// ============================================================================
// MOTORE ICALENDER (.ics) RFC 5545 + AUTO-SYNC INTELLIGENTE
// ============================================================================

export interface ParsedIcsEvent {
  uid: string;
  summary: string;
  description: string;
  checkIn: string;
  checkOut: string;
}

function unfoldIcsLines(raw: string): string[] {
  const normalized = raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const rawLines = normalized.split('\n');
  const unfolded: string[] = [];

  for (const line of rawLines) {
    if ((line.startsWith(' ') || line.startsWith('\t')) && unfolded.length > 0) {
      unfolded[unfolded.length - 1] += line.slice(1);
    } else {
      unfolded.push(line);
    }
  }
  return unfolded;
}

function parseIcsDateValue(rawValue: string): string | null {
  const match = rawValue.trim().match(/^(\d{4})(\d{2})(\d{2})/);
  if (!match) return null;
  const [, year, month, day] = match;
  return `${year}-${month}-${day}`;
}

function addOneDay(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + 1));
  return dt.toISOString().slice(0, 10);
}

function unescapeIcsText(val: string): string {
  return val
    .replace(/\\n/gi, '\n')
    .replace(/\\,/g, ',')
    .replace(/\\;/g, ';')
    .replace(/\\\\/g, '\\')
    .trim();
}

export function parseIcsFeed(rawIcs: string): ParsedIcsEvent[] {
  const lines = unfoldIcsLines(rawIcs);
  const events: ParsedIcsEvent[] = [];

  let inEvent = false;
  let uid = '';
  let summary = '';
  let description = '';
  let dtStart = '';
  let dtEnd = '';

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed === 'BEGIN:VEVENT') {
      inEvent = true;
      uid = '';
      summary = '';
      description = '';
      dtStart = '';
      dtEnd = '';
      continue;
    }

    if (trimmed === 'END:VEVENT') {
      if (inEvent && dtStart) {
        const resolvedEnd = dtEnd && dtEnd > dtStart ? dtEnd : addOneDay(dtStart);
        events.push({
          uid: uid || `${dtStart}_${resolvedEnd}_${events.length}`,
          summary: summary || 'External Booking',
          description,
          checkIn: dtStart,
          checkOut: resolvedEnd,
        });
      }
      inEvent = false;
      continue;
    }

    if (!inEvent) continue;

    const colonIndex = line.indexOf(':');
    if (colonIndex === -1) continue;

    const propPart = line.slice(0, colonIndex).toUpperCase();
    const valuePart = line.slice(colonIndex + 1);
    const propName = propPart.split(';')[0];

    if (propName === 'UID') uid = valuePart.trim();
    else if (propName === 'SUMMARY') summary = unescapeIcsText(valuePart);
    else if (propName === 'DESCRIPTION') description = unescapeIcsText(valuePart);
    else if (propName === 'DTSTART') {
      const parsed = parseIcsDateValue(valuePart);
      if (parsed) dtStart = parsed;
    } else if (propName === 'DTEND') {
      const parsed = parseIcsDateValue(valuePart);
      if (parsed) dtEnd = parsed;
    }
  }

  return events;
}

function toIcsCompactDate(isoDate: string): string {
  return isoDate.replace(/-/g, '');
}

function toIcsTimestamp(isoTimestamp: string): string {
  const dt = new Date(isoTimestamp);
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${dt.getUTCFullYear()}${pad(dt.getUTCMonth() + 1)}${pad(dt.getUTCDate())}T` +
    `${pad(dt.getUTCHours())}${pad(dt.getUTCMinutes())}${pad(dt.getUTCSeconds())}Z`
  );
}

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

export function generateSuiteIcsFeed(suite: Suite, bookings: BookingRecord[]): string {
  const exportable = bookings.filter(
    (b) =>
      b.suiteId === suite.id &&
      (b.channel === 'direct' || b.channel === 'manual') &&
      (b.paymentStatus === 'paid' || b.paymentStatus === 'blocked')
  );

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Modo Stays//Channel Sync//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(`Modo Stays - ${suite.name}`)}`,
    'X-WR-TIMEZONE:Europe/Paris',
  ];

  const nowStamp = toIcsTimestamp(new Date().toISOString());

  for (const booking of exportable) {
    const summaryLabel =
      booking.channel === 'manual'
        ? 'Modo Stays - Unavailable (Host Block)'
        : `Modo Stays - Reserved (${booking.id})`;

    const descriptionText =
      booking.channel === 'manual'
        ? 'Calendar block managed manually by Modo Stays Host.'
        : `Confirmed Modo Stays lease (${booking.checkIn} -> ${booking.checkOut}).`;

    lines.push(
      'BEGIN:VEVENT',
      `UID:${booking.id}@modostays.com`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART;VALUE=DATE:${toIcsCompactDate(booking.checkIn)}`,
      `DTEND;VALUE=DATE:${toIcsCompactDate(booking.checkOut)}`,
      `SUMMARY:${escapeIcsText(summaryLabel)}`,
      `DESCRIPTION:${escapeIcsText(descriptionText)}`,
      'STATUS:CONFIRMED',
      'TRANSP:OPAQUE',
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR', '');
  return lines.join('\r\n');
}

export function buildSampleExternalIcs(
  suiteName: string,
  channel: 'airbnb' | 'booking',
  checkIn: string,
  checkOut: string,
  guestHint: string
): string {
  const summary =
    channel === 'airbnb'
      ? `Reserved - ${guestHint}`
      : `CLOSED - Booking.com (${guestHint})`;
  const description =
    channel === 'airbnb'
      ? `Reservation URL: https://www.airbnb.com/hosting/reservations/details/HM${Math.floor(100000 + Math.random() * 899999)}\\nProperty: ${suiteName}`
      : `Booking.com Reservation ID: ${Math.floor(100000000 + Math.random() * 899999999)} - ${suiteName}`;

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//${channel === 'airbnb' ? 'Airbnb Inc' : 'Booking.com'}//Calendar Sync//EN`,
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${channel}-${Date.now()}-${checkIn}@external.sync`,
    `DTSTAMP:${toIcsTimestamp(new Date().toISOString())}`,
    `DTSTART;VALUE=DATE:${toIcsCompactDate(checkIn)}`,
    `DTEND;VALUE=DATE:${toIcsCompactDate(checkOut)}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export function replaceChannelBookingsInState(
  state: DatabaseState,
  suite: Suite,
  channel: 'airbnb' | 'booking',
  events: ParsedIcsEvent[]
): number {
  state.bookings = state.bookings.filter(
    (b) => !(b.suiteId === suite.id && b.channel === channel)
  );

  const nowIso = new Date().toISOString();
  let added = 0;

  for (const ev of events) {
    if (!ev.checkIn || !ev.checkOut || ev.checkOut <= ev.checkIn) continue;
    added += 1;
    state.bookings.push({
      id: `${channel.toUpperCase()}-${Date.now().toString(36)}-${added}`,
      suiteId: suite.id,
      channel,
      checkIn: ev.checkIn,
      checkOut: ev.checkOut,
      guestName:
        ev.summary ||
        `${channel === 'airbnb' ? 'Airbnb' : 'Booking.com'} Import`,
      guestsCount: 2,
      totalAmountEur: 0,
      paymentStatus: 'external',
      externalUid: ev.uid,
      notes: `Synced automatically from ${
        channel === 'airbnb' ? 'Airbnb' : 'Booking.com'
      } .ics feed`,
      createdAt: nowIso,
    });
  }

  if (channel === 'airbnb') suite.lastAirbnbSync = nowIso;
  if (channel === 'booking') suite.lastBookingSync = nowIso;
  suite.lastSyncSummary = `Auto-Sync: ${added} events from ${
    channel === 'airbnb' ? 'Airbnb' : 'Booking.com'
  }`;

  return added;
}

export interface SyncSuiteResult {
  ran: boolean;
  mutated: boolean;
  airbnbCount: number | null;
  bookingCount: number | null;
  errors: string[];
}

export async function syncSuiteIcsIfNeeded(
  state: DatabaseState,
  suite: Suite,
  force = false
): Promise<SyncSuiteResult> {
  const hasAnyLink = Boolean(suite.airbnbIcsUrl || suite.bookingIcsUrl);
  if (!hasAnyLink) {
    return { ran: false, mutated: false, airbnbCount: null, bookingCount: null, errors: [] };
  }

  const nowMs = Date.now();
  const lastMs = suite.lastAutoSyncAt ? Date.parse(suite.lastAutoSyncAt) : 0;
  const elapsed = Number.isNaN(lastMs) ? Infinity : nowMs - lastMs;

  if (!force && elapsed < AUTO_SYNC_INTERVAL_MS) {
    return { ran: false, mutated: false, airbnbCount: null, bookingCount: null, errors: [] };
  }

  let airbnbCount: number | null = null;
  let bookingCount: number | null = null;
  const errors: string[] = [];
  let mutated = false;

  if (suite.airbnbIcsUrl) {
    try {
      const resp = await fetch(suite.airbnbIcsUrl);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const parsed = parseIcsFeed(await resp.text());
      airbnbCount = replaceChannelBookingsInState(state, suite, 'airbnb', parsed);
      mutated = true;
    } catch (err) {
      errors.push(`Airbnb .ics: ${err instanceof Error ? err.message : 'Error'}`);
    }
  }

  if (suite.bookingIcsUrl) {
    try {
      const resp = await fetch(suite.bookingIcsUrl);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const parsed = parseIcsFeed(await resp.text());
      bookingCount = replaceChannelBookingsInState(state, suite, 'booking', parsed);
      mutated = true;
    } catch (err) {
      errors.push(`Booking.com .ics: ${err instanceof Error ? err.message : 'Error'}`);
    }
  }

  suite.lastAutoSyncAt = new Date().toISOString();
  mutated = true;

  return { ran: true, mutated, airbnbCount, bookingCount, errors };
}
