import dotenv from 'dotenv';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import Stripe from 'stripe';
import { createServer as createViteServer } from 'vite';
import {
  AUTO_SYNC_INTERVAL_MINUTES,
  applySuitePatch,
  buildSampleExternalIcs,
  convertiLinkMyMaps,
  createMemberToken,
  createSeedState,
  detectConflicts,
  diffNights,
  findSuiteInState,
  generateRandomHexKey,
  generateSuiteIcsFeed,
  hasDateOverlap,
  hashPassword,
  isAtLeastOneMonth,
  isCalendarBlockingBooking,
  isSafeIsoDate,
  isValidEmail,
  parseIcsFeed,
  reconcileCatalogState,
  replaceChannelBookingsInState,
  syncSuiteIcsIfNeeded,
  toPublicCommunityUser,
  verifyMemberToken,
  verifyPassword,
  type DatabaseState,
  type SuiteUpdatePatch,
} from './shared/motore-ical-e-dati.ts';
import { BRAND_INFO } from './src/CONTENUTI_ALLOGGI.ts';
import {
  IMPOSTAZIONI_EMAIL,
  inviaEmailAccessoMember,
  inviaEmailConfermaResend,
} from './src/EMAIL_CONFERMA.ts';
import type {
  AppLanguage,
  BookingRecord,
  CommunityPost,
  CommunityTopic,
  CommunityUser,
  GeoCoordinates,
  SuiteLocation,
} from './src/types.ts';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const HOST_ACCESS_CODE = process.env.HOST_ACCESS_CODE || '2026';
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || '';
const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET || '';
const stripeClient = STRIPE_SECRET_KEY ? new Stripe(STRIPE_SECRET_KEY) : null;

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'modo-stays-db.json');

function loadLocalDb(): DatabaseState {
  try {
    if (fs.existsSync(DB_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(DB_PATH, 'utf-8')) as DatabaseState;
      if (parsed && Array.isArray(parsed.suites) && Array.isArray(parsed.locations)) {
        if (reconcileCatalogState(parsed)) {
          saveLocalDb(parsed);
        }
        return parsed;
      }
    }
  } catch {
    // Regenerate seed DB if missing or corrupt
  }
  const seed = createSeedState();
  saveLocalDb(seed);
  return seed;
}

function saveLocalDb(state: DatabaseState): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(state, null, 2), 'utf-8');
  fs.renameSync(tmpPath, DB_PATH);
}

const dbState: DatabaseState = loadLocalDb();

function getSigningKey(state: DatabaseState): string {
  const fromEnv = (process.env.SESSION_SECRET || '').trim();
  if (fromEnv.length >= 16) return fromEnv;
  if (!state.sessionSigningKey) {
    state.sessionSigningKey = generateRandomHexKey(32);
    saveLocalDb(state);
  }
  return state.sessionSigningKey;
}

async function authenticateMember(
  req: express.Request,
  state: DatabaseState
): Promise<CommunityUser | null> {
  const authHeader = String(req.headers.authorization || '');
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;
  const payload = await verifyMemberToken(token, getSigningKey(state));
  if (!payload) return null;
  return (state.users || []).find((u) => u.id === payload.sub) || null;
}

function resolveAppBaseUrl(req: express.Request): string {
  if (process.env.APP_URL && process.env.APP_URL !== 'MY_APP_URL') {
    return process.env.APP_URL.replace(/\/+$/, '');
  }
  const proto = req.headers['x-forwarded-proto'] || req.protocol || 'https';
  const host = req.headers['x-forwarded-host'] || req.get('host') || `localhost:${PORT}`;
  return `${proto}://${host}`;
}

async function geocodeLocationViaGoogle(
  loc: SuiteLocation
): Promise<GeoCoordinates | null> {
  if (loc.coordinates) return loc.coordinates;

  const apiKey =
    process.env.GOOGLE_MAPS_API_KEY || process.env.VITE_GOOGLE_MAPS_API_KEY || '';
  if (!apiKey) return null;

  try {
    const url = `https://geocode.googleapis.com/v4/geocode/address/${encodeURIComponent(
      loc.geocodeQuery
    )}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask':
          'results.placeId,results.location,results.formattedAddress',
        'X-Goog-Maps-Solution-ID': 'gmp_mcp_codeassist_v1_aistudio',
      },
    });
    if (!response.ok) return null;

    const data = (await response.json()) as {
      results?: Array<{
        placeId?: string;
        formattedAddress?: string;
        location?: { latitude?: number; longitude?: number };
      }>;
    };

    const first = data.results?.[0];
    if (
      first?.location?.latitude !== undefined &&
      first?.location?.longitude !== undefined
    ) {
      const coords: GeoCoordinates = {
        lat: first.location.latitude,
        lng: first.location.longitude,
        placeId: first.placeId,
        formattedAddress: first.formattedAddress,
      };
      loc.coordinates = coords;
      saveLocalDb(dbState);
      return coords;
    }
  } catch {
    // Fallback handled client-side
  }

  return null;
}

function requireHostAuth(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): void {
  const provided = String(req.headers['x-host-code'] || '');
  if (!provided || provided !== HOST_ACCESS_CODE) {
    res.status(401).json({
      error: 'Host access unauthorized. Enter owner passcode.',
    });
    return;
  }
  next();
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);

  // Legacy Stripe webhook (kept for backward compatibility if keys are configured)
  app.post(
    '/api/webhooks/stripe',
    express.raw({ type: 'application/json' }),
    async (req, res) => {
      if (!stripeClient || !STRIPE_WEBHOOK_SECRET) {
        res.status(200).json({ received: true, mode: 'sandbox_unverified' });
        return;
      }
      const sig = req.headers['stripe-signature'];
      if (!sig || typeof sig !== 'string') {
        res.status(400).send('Missing stripe-signature');
        return;
      }
      try {
        const event = stripeClient.webhooks.constructEvent(
          req.body,
          sig,
          STRIPE_WEBHOOK_SECRET
        );
        if (event.type === 'checkout.session.completed') {
          const session = event.data.object as Stripe.Checkout.Session;
          const bookingId = session.metadata?.bookingId;
          if (bookingId) {
            const found = dbState.bookings.find((b) => b.id === bookingId);
            if (found) {
              found.paymentStatus = 'paid';
              found.stripeSessionId = session.id;
              saveLocalDb(dbState);
            }
          }
        }
        res.json({ received: true });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Webhook error';
        res.status(400).send(`Webhook Error: ${message}`);
      }
    }
  );

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', brand: 'Modo Stays', timestamp: new Date().toISOString() });
  });

  // ============================================================================
  // MEMBER AUTHENTICATION (MODO COMMUNITY + TENANT APPLICATIONS)
  // ============================================================================

  app.post('/api/auth/register', async (req, res) => {
    const { name, email, password, city, roleLabel, bio, preferredLanguage } = (req.body ||
      {}) as {
      name?: string;
      email?: string;
      password?: string;
      city?: string;
      roleLabel?: string;
      bio?: string;
      preferredLanguage?: AppLanguage;
    };

    const cleanName = String(name || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPassword = String(password || '');
    const lang: AppLanguage =
      preferredLanguage === 'fr' || preferredLanguage === 'it' ? preferredLanguage : 'en';

    if (cleanName.length < 2) {
      res.status(400).json({ error: 'Please enter your full name.' });
      return;
    }
    if (!isValidEmail(cleanEmail)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (cleanPassword.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters long.' });
      return;
    }

    const users = (dbState.users ||= []);
    if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      res.status(409).json({
        error: 'An account with this email already exists. Please sign in.',
      });
      return;
    }

    const passwordHash = await hashPassword(cleanPassword);
    const newUser: CommunityUser = {
      id: `USR-${Date.now().toString(36)}-${Math.floor(100 + Math.random() * 899)}`,
      name: cleanName.slice(0, 80),
      email: cleanEmail,
      passwordHash,
      city: String(city || '').trim().slice(0, 80),
      roleLabel: String(roleLabel || 'Community Member').trim().slice(0, 80),
      bio: String(bio || '').trim().slice(0, 400),
      createdAt: new Date().toISOString(),
    };

    users.push(newUser);
    saveLocalDb(dbState);

    const token = await createMemberToken(newUser, getSigningKey(dbState));
    const emailStatus = await inviaEmailAccessoMember({
      gmailWebhookUrl: process.env.GMAIL_WEBHOOK_URL,
      gmailWebhookSecret: process.env.GMAIL_WEBHOOK_SECRET,
      resendApiKey: process.env.RESEND_API_KEY,
      fromEmail: process.env.EMAIL_FROM,
      hostNotificationEmail: process.env.HOST_NOTIFICATION_EMAIL,
      name: newUser.name,
      email: newUser.email,
      eventType: 'register',
      lang,
    });

    res.status(201).json({
      token,
      user: toPublicCommunityUser(newUser),
      emailStatus,
    });
  });

  app.post('/api/auth/login', async (req, res) => {
    const { email, password, preferredLanguage } = (req.body || {}) as {
      email?: string;
      password?: string;
      preferredLanguage?: AppLanguage;
    };
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPassword = String(password || '');
    const lang: AppLanguage =
      preferredLanguage === 'fr' || preferredLanguage === 'it' ? preferredLanguage : 'en';

    if (!isValidEmail(cleanEmail) || !cleanPassword) {
      res.status(400).json({ error: 'Enter your email and password.' });
      return;
    }

    const found = (dbState.users || []).find(
      (u) => u.email.toLowerCase() === cleanEmail
    );
    if (!found || !(await verifyPassword(cleanPassword, found.passwordHash))) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = await createMemberToken(found, getSigningKey(dbState));
    const emailStatus = await inviaEmailAccessoMember({
      gmailWebhookUrl: process.env.GMAIL_WEBHOOK_URL,
      gmailWebhookSecret: process.env.GMAIL_WEBHOOK_SECRET,
      resendApiKey: process.env.RESEND_API_KEY,
      fromEmail: process.env.EMAIL_FROM,
      hostNotificationEmail: process.env.HOST_NOTIFICATION_EMAIL,
      name: found.name,
      email: found.email,
      eventType: 'login',
      lang,
    });

    res.json({
      token,
      user: toPublicCommunityUser(found),
      emailStatus,
    });
  });

  app.get('/api/auth/me', async (req, res) => {
    const member = await authenticateMember(req, dbState);
    if (!member) {
      res.status(401).json({ error: 'Not signed in.' });
      return;
    }
    res.json({ user: toPublicCommunityUser(member) });
  });

  // ============================================================================
  // MODO COMMUNITY FEED & REPLIES
  // ============================================================================

  app.get('/api/community/posts', (_req, res) => {
    const posts = [...(dbState.communityPosts || [])].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
    res.json({ posts });
  });

  app.post('/api/community/posts', async (req, res) => {
    const member = await authenticateMember(req, dbState);
    if (!member) {
      res.status(401).json({ error: 'Please sign in to write in Modo Community.' });
      return;
    }

    const { cityTag, topic, title, body } = (req.body || {}) as {
      cityTag?: 'nice' | 'milano' | 'general';
      topic?: CommunityTopic;
      title?: string;
      body?: string;
    };

    const allowedCities = new Set(['nice', 'milano', 'general']);
    const allowedTopics = new Set(['tips', 'work', 'housing', 'meetup']);

    const cleanTitle = String(title || '').trim();
    const cleanBody = String(body || '').trim();

    if (cleanBody.length < 2) {
      res.status(400).json({ error: 'Please write a message before sending.' });
      return;
    }

    const newPost: CommunityPost = {
      id: `POST-${Date.now().toString(36).toUpperCase()}`,
      authorId: member.id,
      authorName: member.name,
      authorRole:
        member.roleLabel && member.city
          ? `${member.roleLabel} · ${member.city}`
          : member.roleLabel || member.city || 'Community Member',
      cityTag: allowedCities.has(String(cityTag))
        ? (cityTag as 'nice' | 'milano' | 'general')
        : 'nice',
      topic: allowedTopics.has(String(topic)) ? (topic as CommunityTopic) : 'tips',
      title: cleanTitle.slice(0, 140),
      body: cleanBody.slice(0, 2000),
      replies: [],
      createdAt: new Date().toISOString(),
    };

    const posts = (dbState.communityPosts ||= []);
    posts.unshift(newPost);
    saveLocalDb(dbState);
    res.status(201).json({ post: newPost });
  });

  app.post('/api/community/posts/:id/replies', async (req, res) => {
    const member = await authenticateMember(req, dbState);
    if (!member) {
      res.status(401).json({ error: 'Please sign in to reply.' });
      return;
    }

    const post = (dbState.communityPosts || []).find((p) => p.id === req.params.id);
    if (!post) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }

    const { body } = (req.body || {}) as { body?: string };
    const cleanBody = String(body || '').trim();
    if (cleanBody.length < 2) {
      res.status(400).json({ error: 'Reply cannot be empty.' });
      return;
    }

    const reply = {
      id: `REP-${Date.now().toString(36).toUpperCase()}`,
      authorId: member.id,
      authorName: member.name,
      authorRole: member.roleLabel || 'Community Member',
      body: cleanBody.slice(0, 1000),
      createdAt: new Date().toISOString(),
    };

    post.replies.push(reply);
    saveLocalDb(dbState);
    res.status(201).json({ reply, post });
  });

  app.delete('/api/community/posts/:id', async (req, res) => {
    const posts = dbState.communityPosts || [];
    const post = posts.find((p) => p.id === req.params.id);
    if (!post) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }

    const hostCode = String(req.headers['x-host-code'] || '');
    const isHost = Boolean(hostCode) && hostCode === HOST_ACCESS_CODE;
    const member = await authenticateMember(req, dbState);

    if (!isHost && (!member || member.id !== post.authorId)) {
      res.status(403).json({ error: 'You can only delete your own posts.' });
      return;
    }

    dbState.communityPosts = posts.filter((p) => p.id !== req.params.id);
    saveLocalDb(dbState);
    res.json({ deleted: true });
  });

  // ============================================================================
  // LOCATIONS, SUITES & PUBLIC AVAILABILITY (NON-BLOCKING REQUESTS)
  // ============================================================================

  app.get('/api/locations', async (_req, res) => {
    const enriched = await Promise.all(
      dbState.locations.map(async (loc) => {
        const coords = await geocodeLocationViaGoogle(loc);
        return { ...loc, coordinates: coords ?? loc.coordinates ?? null };
      })
    );
    res.json({
      locations: enriched,
      mapEmbedUrl: convertiLinkMyMaps(dbState.mapEmbedUrl ?? BRAND_INFO.mappaMyMapsUrl),
    });
  });

  app.get('/api/suites', (_req, res) => {
    res.json({ suites: dbState.suites });
  });

  app.get('/api/suites/:id', (req, res) => {
    const suite = findSuiteInState(dbState, req.params.id);
    if (!suite) {
      res.status(404).json({ error: 'Suite not found' });
      return;
    }
    res.json({ suite });
  });

  app.get('/api/suites/:id/availability', async (req, res) => {
    const suite = findSuiteInState(dbState, req.params.id);
    if (!suite) {
      res.status(404).json({ error: 'Suite not found' });
      return;
    }

    const syncOutcome = await syncSuiteIcsIfNeeded(dbState, suite, false);
    if (syncOutcome.mutated) {
      saveLocalDb(dbState);
    }

    // Only show Host-blocked or approved/external bookings as unavailable
    const blockedRanges = dbState.bookings
      .filter((b) => b.suiteId === suite.id && isCalendarBlockingBooking(b))
      .sort((a, b) => a.checkIn.localeCompare(b.checkIn))
      .map((b) => ({
        bookingId: b.id,
        checkIn: b.checkIn,
        checkOut: b.checkOut,
      }));

    res.json({
      suiteId: suite.id,
      blockedRanges,
      autoSynced: syncOutcome.ran,
      lastAutoSyncAt: suite.lastAutoSyncAt || null,
    });
  });

  // ============================================================================
  // TENANT STAY REQUEST (MIN 1 MONTH · DOES NOT BLOCK CALENDAR AUTOMATICALLY)
  // ============================================================================

  app.post('/api/bookings/request', async (req, res) => {
    const member = await authenticateMember(req, dbState);
    if (!member) {
      res.status(401).json({
        error: 'Please create an account or sign in before submitting your request.',
      });
      return;
    }

    const {
      suiteId,
      checkIn,
      checkOut,
      guestPhone,
      guestsCount,
      stayPurpose,
      applicantBio,
      preferredLanguage,
    } = (req.body || {}) as {
      suiteId?: string;
      checkIn?: string;
      checkOut?: string;
      guestPhone?: string;
      guestsCount?: number;
      stayPurpose?: string;
      applicantBio?: string;
      preferredLanguage?: AppLanguage;
    };

    if (!suiteId || !checkIn || !checkOut || !isSafeIsoDate(checkIn) || !isSafeIsoDate(checkOut)) {
      res.status(400).json({ error: 'Please select valid move-in and move-out dates.' });
      return;
    }

    const suite = findSuiteInState(dbState, suiteId);
    if (!suite) {
      res.status(404).json({ error: 'Apartment not found.' });
      return;
    }
    if (suite.status !== 'open') {
      res.status(400).json({
        error: 'This apartment is in development. Join the waitlist for opening notifications.',
      });
      return;
    }

    const syncOutcome = await syncSuiteIcsIfNeeded(dbState, suite, false);
    if (syncOutcome.mutated) {
      saveLocalDb(dbState);
    }

    const nights = diffNights(checkIn, checkOut);
    if (!isAtLeastOneMonth(checkIn, checkOut)) {
      res.status(400).json({
        error: 'Our minimum rental period is 1 month (at least 28 nights).',
      });
      return;
    }

    if (hasDateOverlap(dbState, suite.id, checkIn, checkOut)) {
      res.status(409).json({
        error: 'The selected period overlaps dates already blocked by the Host.',
      });
      return;
    }

    const cleanBio = String(applicantBio || '').trim();
    if (cleanBio.length < 8) {
      res.status(400).json({
        error: 'Please tell us briefly about yourself and the purpose of your stay.',
      });
      return;
    }

    const lang: AppLanguage =
      preferredLanguage === 'fr' || preferredLanguage === 'it' ? preferredLanguage : 'en';
    const monthlyRate = suite.monthlyPriceEur || 900;
    const depositEur = monthlyRate * Math.max(1, suite.depositMonths || 1);
    const bookingId = `REQ-${new Date().getFullYear()}-${Math.floor(
      1000 + Math.random() * 8999
    )}`;

    const newRequest: BookingRecord = {
      id: bookingId,
      suiteId: suite.id,
      channel: 'direct',
      checkIn,
      checkOut,
      guestName: member.name,
      guestEmail: member.email,
      guestPhone: String(guestPhone || '').trim().slice(0, 40),
      guestsCount: Math.min(Math.max(Number(guestsCount) || 1, 1), suite.maxGuests),
      totalAmountEur: monthlyRate,
      monthlyRateEur: monthlyRate,
      depositEur,
      stayPurpose: String(stayPurpose || 'Relocation / Work').trim().slice(0, 120),
      applicantBio: cleanBio.slice(0, 1000),
      userId: member.id,
      preferredLanguage: lang,
      paymentStatus: 'requested',
      notes: `${String(stayPurpose || '').trim()} — ${cleanBio.slice(0, 200)}`,
      createdAt: new Date().toISOString(),
    };

    dbState.bookings.push(newRequest);

    const location = dbState.locations.find((l) => l.id === suite.locationId);
    const emailStatus = await inviaEmailConfermaResend({
      gmailWebhookUrl: process.env.GMAIL_WEBHOOK_URL,
      gmailWebhookSecret: process.env.GMAIL_WEBHOOK_SECRET,
      resendApiKey: process.env.RESEND_API_KEY,
      fromEmail: process.env.EMAIL_FROM,
      hostNotificationEmail: process.env.HOST_NOTIFICATION_EMAIL,
      booking: newRequest,
      suite,
      location,
      lang,
    });

    if (emailStatus.sent) {
      newRequest.confirmationEmailSentAt = new Date().toISOString();
    }

    saveLocalDb(dbState);
    res.status(201).json({
      booking: newRequest,
      nights,
      calendarBlocked: false,
      emailStatus,
    });
  });

  app.post('/api/waitlist', (req, res) => {
    const { locationId, suiteId, name, email, preferredPeriod } = req.body as {
      locationId?: string;
      suiteId?: string;
      name?: string;
      email?: string;
      preferredPeriod?: string;
    };
    if (!locationId || !name || !email || !isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid name and email address.' });
      return;
    }
    const entry = {
      id: `WL-${Date.now().toString(36)}`,
      locationId,
      suiteId,
      name: name.trim().slice(0, 80),
      email: email.trim().toLowerCase(),
      preferredPeriod: preferredPeriod?.trim().slice(0, 120) || '',
      createdAt: new Date().toISOString(),
    };
    dbState.waitlist.push(entry);
    saveLocalDb(dbState);
    res.status(201).json({ entry });
  });

  // Outbound .ics feed (only exports Host-blocked or approved stays)
  app.get('/api/ical/:suiteSlug', (req, res) => {
    const suite = findSuiteInState(dbState, req.params.suiteSlug);
    if (!suite) {
      res.status(404).type('text/plain').send('Suite not found');
      return;
    }
    const bookings = dbState.bookings.filter((b) => b.suiteId === suite.id);
    const icsPayload = generateSuiteIcsFeed(suite, bookings);
    res
      .status(200)
      .setHeader('Content-Type', 'text/calendar; charset=utf-8')
      .setHeader('Content-Disposition', `inline; filename="${suite.slug}.ics"`)
      .setHeader('Cache-Control', 'no-cache, no-store, must-revalidate')
      .send(icsPayload);
  });

  // ============================================================================
  // HOST CONSOLE ROUTES
  // ============================================================================

  app.post('/api/host/auth', (req, res) => {
    const { code } = req.body as { code?: string };
    if (String(code || '') === HOST_ACCESS_CODE) {
      res.json({ authenticated: true });
      return;
    }
    res.status(401).json({ error: 'Invalid owner passcode.' });
  });

  app.get('/api/host/calendar', requireHostAuth, async (req, res) => {
    let anyMutated = false;
    for (const suite of dbState.suites) {
      const outcome = await syncSuiteIcsIfNeeded(dbState, suite, false);
      if (outcome.mutated) anyMutated = true;
    }
    if (anyMutated) saveLocalDb(dbState);

    const sortedBookings = [...dbState.bookings].sort((a, b) =>
      a.checkIn.localeCompare(b.checkIn)
    );

    res.json({
      suites: dbState.suites,
      bookings: sortedBookings,
      conflicts: detectConflicts(dbState),
      waitlist: dbState.waitlist,
      users: (dbState.users || []).map(toPublicCommunityUser),
      communityPosts: [...(dbState.communityPosts || [])].sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      ),
      integrationStatus: {
        stripeConfigured: Boolean(stripeClient),
        stripeMode: stripeClient ? 'live_or_test_api' : 'sandbox_preview',
        appBaseUrl: resolveAppBaseUrl(req),
        autoSyncIntervalMinutes: AUTO_SYNC_INTERVAL_MINUTES,
        mapEmbedUrl: convertiLinkMyMaps(dbState.mapEmbedUrl ?? BRAND_INFO.mappaMyMapsUrl),
        emailConfigured: Boolean(
          process.env.GMAIL_WEBHOOK_URL || process.env.RESEND_API_KEY
        ),
        emailProvider: process.env.GMAIL_WEBHOOK_URL
          ? 'gmail_webhook'
          : process.env.RESEND_API_KEY
          ? 'resend'
          : 'none',
        hostNotificationConfigured: Boolean(
          (
            process.env.HOST_NOTIFICATION_EMAIL ||
            IMPOSTAZIONI_EMAIL.emailNotificaHost ||
            ''
          ).trim()
        ),
      },
    });
  });

  app.put('/api/host/map-url', requireHostAuth, (req, res) => {
    const { mapEmbedUrl } = (req.body || {}) as { mapEmbedUrl?: string };
    dbState.mapEmbedUrl = convertiLinkMyMaps(mapEmbedUrl || '');
    saveLocalDb(dbState);
    res.json({ mapEmbedUrl: dbState.mapEmbedUrl });
  });

  app.put('/api/host/suites/:id', requireHostAuth, (req, res) => {
    const suite = findSuiteInState(dbState, req.params.id);
    if (!suite) {
      res.status(404).json({ error: 'Suite not found.' });
      return;
    }
    applySuitePatch(suite, (req.body || {}) as SuiteUpdatePatch);
    saveLocalDb(dbState);
    res.json({ suite });
  });

  app.put('/api/host/suites/:id/ics-config', requireHostAuth, (req, res) => {
    const suite = findSuiteInState(dbState, req.params.id);
    if (!suite) {
      res.status(404).json({ error: 'Suite not found.' });
      return;
    }
    const { airbnbIcsUrl, bookingIcsUrl } = req.body as {
      airbnbIcsUrl?: string;
      bookingIcsUrl?: string;
    };
    suite.airbnbIcsUrl = (airbnbIcsUrl || '').trim();
    suite.bookingIcsUrl = (bookingIcsUrl || '').trim();
    saveLocalDb(dbState);
    res.json({ suite });
  });

  app.post('/api/host/suites/:id/sync-ics', requireHostAuth, async (req, res) => {
    const suite = findSuiteInState(dbState, req.params.id);
    if (!suite) {
      res.status(404).json({ error: 'Suite not found.' });
      return;
    }
    if (!suite.airbnbIcsUrl && !suite.bookingIcsUrl) {
      res.status(400).json({
        error: 'Enter at least one Airbnb or Booking.com .ics URL first.',
      });
      return;
    }
    const results = await syncSuiteIcsIfNeeded(dbState, suite, true);
    saveLocalDb(dbState);
    res.json({
      results,
      bookings: [...dbState.bookings].sort((a, b) => a.checkIn.localeCompare(b.checkIn)),
      conflicts: detectConflicts(dbState),
    });
  });

  app.post('/api/host/suites/:id/import-ics-raw', requireHostAuth, (req, res) => {
    const suite = findSuiteInState(dbState, req.params.id);
    if (!suite) {
      res.status(404).json({ error: 'Suite not found.' });
      return;
    }

    const { channel, rawIcs, sampleMode, sampleCheckIn, sampleCheckOut, sampleGuest } =
      req.body as {
        channel?: 'airbnb' | 'booking';
        rawIcs?: string;
        sampleMode?: boolean;
        sampleCheckIn?: string;
        sampleCheckOut?: string;
        sampleGuest?: string;
      };

    if (channel !== 'airbnb' && channel !== 'booking') {
      res.status(400).json({ error: 'Specify channel: airbnb or booking.' });
      return;
    }

    const icsToParse = sampleMode
      ? buildSampleExternalIcs(
          suite.name,
          channel,
          sampleCheckIn || '2026-12-18',
          sampleCheckOut || '2026-12-22',
          sampleGuest ||
            (channel === 'airbnb' ? 'Elena Rossi (Airbnb)' : 'Thomas Meyer (Booking)')
        )
      : rawIcs || '';

    if (!icsToParse.includes('BEGIN:VCALENDAR')) {
      res.status(400).json({ error: 'Invalid .ics file content.' });
      return;
    }

    const parsed = parseIcsFeed(icsToParse);
    const importedCount = replaceChannelBookingsInState(dbState, suite, channel, parsed);
    suite.lastAutoSyncAt = new Date().toISOString();
    saveLocalDb(dbState);

    res.json({
      importedCount,
      parsedIcsPreview: icsToParse,
      bookings: [...dbState.bookings].sort((a, b) => a.checkIn.localeCompare(b.checkIn)),
      conflicts: detectConflicts(dbState),
    });
  });

  app.post('/api/host/blocks', requireHostAuth, (req, res) => {
    const { suiteId, checkIn, checkOut, notes } = req.body as {
      suiteId?: string;
      checkIn?: string;
      checkOut?: string;
      notes?: string;
    };
    if (
      !suiteId ||
      !checkIn ||
      !checkOut ||
      !isSafeIsoDate(checkIn) ||
      !isSafeIsoDate(checkOut) ||
      checkOut <= checkIn
    ) {
      res.status(400).json({ error: 'Invalid dates or apartment.' });
      return;
    }
    const block: BookingRecord = {
      id: `BLK-${Date.now().toString(36).toUpperCase()}`,
      suiteId,
      channel: 'manual',
      checkIn,
      checkOut,
      guestName: notes?.trim() || 'Host Manual Calendar Block',
      guestsCount: 0,
      totalAmountEur: 0,
      paymentStatus: 'blocked',
      notes: notes?.trim() || 'Blocked manually by owner',
      createdAt: new Date().toISOString(),
    };
    dbState.bookings.push(block);
    saveLocalDb(dbState);
    res.status(201).json({ block, conflicts: detectConflicts(dbState) });
  });

  // Approve tenant request and lock dates on public calendar
  app.post('/api/host/bookings/:id/approve', requireHostAuth, async (req, res) => {
    const found = dbState.bookings.find((b) => b.id === req.params.id);
    if (!found) {
      res.status(404).json({ error: 'Request not found.' });
      return;
    }
    found.paymentStatus = 'paid';

    const suite = dbState.suites.find((s) => s.id === found.suiteId);
    const location = suite
      ? dbState.locations.find((l) => l.id === suite.locationId)
      : undefined;

    let emailStatus: { sent: boolean; reason?: string; recipient?: string } = {
      sent: false,
      recipient: found.guestEmail,
    };

    if (suite && found.guestEmail) {
      emailStatus = await inviaEmailConfermaResend({
        gmailWebhookUrl: process.env.GMAIL_WEBHOOK_URL,
        gmailWebhookSecret: process.env.GMAIL_WEBHOOK_SECRET,
        resendApiKey: process.env.RESEND_API_KEY,
        fromEmail: process.env.EMAIL_FROM,
        hostNotificationEmail: process.env.HOST_NOTIFICATION_EMAIL,
        booking: found,
        suite,
        location,
        lang: found.preferredLanguage || 'en',
      });
      if (emailStatus.sent) {
        found.confirmationEmailSentAt = new Date().toISOString();
      }
    }

    saveLocalDb(dbState);
    res.json({ booking: found, emailStatus, conflicts: detectConflicts(dbState) });
  });

  app.post('/api/host/bookings/:id/send-confirmation', requireHostAuth, async (req, res) => {
    const found = dbState.bookings.find((b) => b.id === req.params.id);
    if (!found) {
      res.status(404).json({ error: 'Booking not found.' });
      return;
    }
    if (!found.guestEmail) {
      res.status(400).json({ error: 'No applicant email address on this record.' });
      return;
    }
    const suite = dbState.suites.find((s) => s.id === found.suiteId);
    if (!suite) {
      res.status(404).json({ error: 'Apartment not found.' });
      return;
    }
    const location = dbState.locations.find((l) => l.id === suite.locationId);
    const emailStatus = await inviaEmailConfermaResend({
      gmailWebhookUrl: process.env.GMAIL_WEBHOOK_URL,
      gmailWebhookSecret: process.env.GMAIL_WEBHOOK_SECRET,
      resendApiKey: process.env.RESEND_API_KEY,
      fromEmail: process.env.EMAIL_FROM,
      hostNotificationEmail: process.env.HOST_NOTIFICATION_EMAIL,
      booking: found,
      suite,
      location,
      lang: found.preferredLanguage || 'en',
    });
    if (emailStatus.sent) {
      found.confirmationEmailSentAt = new Date().toISOString();
      saveLocalDb(dbState);
    }
    res.json({ booking: found, emailStatus });
  });

  app.post('/api/host/test-email', requireHostAuth, async (req, res) => {
    const { testEmail } = (req.body || {}) as { testEmail?: string };
    const targetEmail = (
      testEmail ||
      process.env.HOST_NOTIFICATION_EMAIL ||
      IMPOSTAZIONI_EMAIL.emailNotificaHost ||
      ''
    ).trim();

    if (!targetEmail || !isValidEmail(targetEmail)) {
      res.status(400).json({
        error: 'Enter a valid email address for the test.',
      });
      return;
    }

    const suite = dbState.suites.find((s) => s.status === 'open') || dbState.suites[0];
    if (!suite) {
      res.status(404).json({ error: 'No suite available for testing.' });
      return;
    }
    const location = dbState.locations.find((l) => l.id === suite.locationId);

    const testBooking: BookingRecord = {
      id: `TEST-${new Date().getFullYear()}`,
      suiteId: suite.id,
      channel: 'direct',
      checkIn: '2027-05-01',
      checkOut: '2027-06-01',
      guestName: 'Test Applicant Modo Stays',
      guestEmail: targetEmail,
      guestPhone: '+39 000 000 0000',
      guestsCount: 1,
      totalAmountEur: suite.monthlyPriceEur,
      monthlyRateEur: suite.monthlyPriceEur,
      depositEur: suite.monthlyPriceEur * (suite.depositMonths || 1),
      paymentStatus: 'requested',
      preferredLanguage: 'en',
      notes: 'Diagnostic test email sent from Host Area',
      createdAt: new Date().toISOString(),
    };

    const emailStatus = await inviaEmailConfermaResend({
      gmailWebhookUrl: process.env.GMAIL_WEBHOOK_URL,
      gmailWebhookSecret: process.env.GMAIL_WEBHOOK_SECRET,
      resendApiKey: process.env.RESEND_API_KEY,
      fromEmail: process.env.EMAIL_FROM,
      hostNotificationEmail: process.env.HOST_NOTIFICATION_EMAIL,
      booking: testBooking,
      suite,
      location,
      lang: 'en',
    });

    const emailProvider = process.env.GMAIL_WEBHOOK_URL
      ? 'gmail_webhook'
      : process.env.RESEND_API_KEY
      ? 'resend'
      : 'none';

    res.json({
      emailProvider,
      hostNotificationConfigured: Boolean(
        (
          process.env.HOST_NOTIFICATION_EMAIL ||
          IMPOSTAZIONI_EMAIL.emailNotificaHost ||
          ''
        ).trim()
      ),
      emailStatus,
    });
  });

  app.delete('/api/host/community/users/:id', requireHostAuth, (req, res) => {
    const users = dbState.users || [];
    const before = users.length;
    dbState.users = users.filter((u) => u.id !== req.params.id);
    if (dbState.users.length === before) {
      res.status(404).json({ error: 'Member not found.' });
      return;
    }
    saveLocalDb(dbState);
    res.json({ deleted: true });
  });

  app.delete('/api/host/community/posts/:id', requireHostAuth, (req, res) => {
    const posts = dbState.communityPosts || [];
    const before = posts.length;
    dbState.communityPosts = posts.filter((p) => p.id !== req.params.id);
    if (dbState.communityPosts.length === before) {
      res.status(404).json({ error: 'Message not found.' });
      return;
    }
    saveLocalDb(dbState);
    res.json({ deleted: true });
  });

  app.delete(
    '/api/host/community/posts/:postId/replies/:replyId',
    requireHostAuth,
    (req, res) => {
      const post = (dbState.communityPosts || []).find((p) => p.id === req.params.postId);
      if (!post) {
        res.status(404).json({ error: 'Message not found.' });
        return;
      }
      const before = post.replies.length;
      post.replies = post.replies.filter((r) => r.id !== req.params.replyId);
      if (post.replies.length === before) {
        res.status(404).json({ error: 'Reply not found.' });
        return;
      }
      saveLocalDb(dbState);
      res.json({ deleted: true });
    }
  );

  app.delete('/api/host/bookings/:id', requireHostAuth, (req, res) => {
    const before = dbState.bookings.length;
    dbState.bookings = dbState.bookings.filter((b) => b.id !== req.params.id);
    if (dbState.bookings.length === before) {
      res.status(404).json({ error: 'Record not found.' });
      return;
    }
    saveLocalDb(dbState);
    res.json({ deleted: true, conflicts: detectConflicts(dbState) });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Modo Stays server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
