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
} from '../../shared/motore-ical-e-dati.ts';
import { BRAND_INFO } from '../../src/CONTENUTI_ALLOGGI.ts';
import {
  IMPOSTAZIONI_EMAIL,
  inviaEmailAccessoMember,
  inviaEmailConfermaResend,
} from '../../src/EMAIL_CONFERMA.ts';
import type {
  AppLanguage,
  BookingRecord,
  CommunityPost,
  CommunityTopic,
  CommunityUser,
  GeoCoordinates,
  SuiteLocation,
  WaitlistEntry,
} from '../../src/types.ts';

interface KVNamespaceLike {
  get(key: string): Promise<string | null>;
  put(key: string, value: string): Promise<void>;
}

interface CloudflareEnv {
  MODO_DB?: KVNamespaceLike;
  MAISON_DB?: KVNamespaceLike;
  HOST_ACCESS_CODE?: string;
  SESSION_SECRET?: string;
  STRIPE_SECRET_KEY?: string;
  STRIPE_WEBHOOK_SECRET?: string;
  GOOGLE_MAPS_API_KEY?: string;
  VITE_GOOGLE_MAPS_API_KEY?: string;
  APP_URL?: string;
  GMAIL_WEBHOOK_URL?: string;
  GMAIL_WEBHOOK_SECRET?: string;
  RESEND_API_KEY?: string;
  EMAIL_FROM?: string;
  HOST_NOTIFICATION_EMAIL?: string;
}

interface PagesEventContext {
  request: Request;
  env: CloudflareEnv;
  params: Record<string, string | string[]>;
}

const KV_STATE_KEY = 'modo_stays_state_v1';
let memoryFallbackState: DatabaseState | null = null;

function getKv(env: CloudflareEnv): KVNamespaceLike | undefined {
  return env.MODO_DB || env.MAISON_DB;
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

async function loadState(env: CloudflareEnv): Promise<DatabaseState> {
  const kv = getKv(env);
  if (kv) {
    try {
      const raw = await kv.get(KV_STATE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as DatabaseState;
        if (parsed && Array.isArray(parsed.suites) && Array.isArray(parsed.locations)) {
          if (reconcileCatalogState(parsed)) {
            await kv.put(KV_STATE_KEY, JSON.stringify(parsed));
          }
          return parsed;
        }
      }
    } catch {
      // Fallback to seed state
    }
    const seed = createSeedState();
    await kv.put(KV_STATE_KEY, JSON.stringify(seed));
    return seed;
  }

  if (!memoryFallbackState) {
    memoryFallbackState = createSeedState();
  }
  return memoryFallbackState;
}

async function saveState(env: CloudflareEnv, state: DatabaseState): Promise<void> {
  const kv = getKv(env);
  if (kv) {
    await kv.put(KV_STATE_KEY, JSON.stringify(state));
  } else {
    memoryFallbackState = state;
  }
}

async function getSigningKey(
  state: DatabaseState,
  env: CloudflareEnv
): Promise<string> {
  const fromEnv = (env.SESSION_SECRET || '').trim();
  if (fromEnv.length >= 16) return fromEnv;
  if (!state.sessionSigningKey) {
    state.sessionSigningKey = generateRandomHexKey(32);
    await saveState(env, state);
  }
  return state.sessionSigningKey;
}

async function authenticateMember(
  request: Request,
  state: DatabaseState,
  env: CloudflareEnv
): Promise<CommunityUser | null> {
  const authHeader = request.headers.get('authorization') || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;
  const key = await getSigningKey(state, env);
  const payload = await verifyMemberToken(token, key);
  if (!payload) return null;
  return (state.users || []).find((u) => u.id === payload.sub) || null;
}

function resolveAppBaseUrl(request: Request, env: CloudflareEnv): string {
  if (env.APP_URL && env.APP_URL !== 'MY_APP_URL') {
    return env.APP_URL.replace(/\/+$/, '');
  }
  const url = new URL(request.url);
  return `${url.protocol}//${url.host}`;
}

async function geocodeLocationViaGoogle(
  loc: SuiteLocation,
  env: CloudflareEnv
): Promise<GeoCoordinates | null> {
  if (loc.coordinates) return loc.coordinates;
  const apiKey = env.GOOGLE_MAPS_API_KEY || env.VITE_GOOGLE_MAPS_API_KEY || '';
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
      return {
        lat: first.location.latitude,
        lng: first.location.longitude,
        placeId: first.placeId,
        formattedAddress: first.formattedAddress,
      };
    }
  } catch {
    // Fallback handled client-side
  }
  return null;
}

async function verifyStripeSignature(
  rawBody: string,
  sigHeader: string,
  secret: string
): Promise<boolean> {
  const parts = Object.fromEntries(
    sigHeader.split(',').map((item) => {
      const [k, v] = item.split('=');
      return [k, v];
    })
  );
  if (!parts.t || !parts.v1) return false;
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBytes = await crypto.subtle.sign(
    'HMAC',
    key,
    encoder.encode(`${parts.t}.${rawBody}`)
  );
  const computedHex = Array.from(new Uint8Array(sigBytes))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return computedHex === parts.v1;
}

function isHostAuthorized(request: Request, env: CloudflareEnv): boolean {
  const expected = env.HOST_ACCESS_CODE || '2026';
  const provided = request.headers.get('x-host-code') || '';
  return Boolean(provided) && provided === expected;
}

export async function onRequest(context: PagesEventContext): Promise<Response> {
  const { request, env } = context;
  const url = new URL(request.url);
  const pathname = url.pathname;
  const method = request.method.toUpperCase();

  if (pathname === '/api/health' && method === 'GET') {
    return jsonResponse({
      status: 'ok',
      brand: 'Modo Stays',
      runtime: 'cloudflare-pages',
      kvConnected: Boolean(getKv(env)),
      timestamp: new Date().toISOString(),
    });
  }

  if (pathname === '/api/webhooks/stripe' && method === 'POST') {
    const rawBody = await request.text();
    if (!env.STRIPE_SECRET_KEY || !env.STRIPE_WEBHOOK_SECRET) {
      return jsonResponse({ received: true, mode: 'sandbox_unverified' });
    }
    const sig = request.headers.get('stripe-signature') || '';
    const valid = await verifyStripeSignature(rawBody, sig, env.STRIPE_WEBHOOK_SECRET);
    if (!valid) {
      return new Response('Invalid signature', { status: 400 });
    }
    const event = JSON.parse(rawBody) as {
      type?: string;
      data?: { object?: { id?: string; metadata?: { bookingId?: string } } };
    };
    if (event.type === 'checkout.session.completed') {
      const bookingId = event.data?.object?.metadata?.bookingId;
      if (bookingId) {
        const state = await loadState(env);
        const found = state.bookings.find((b) => b.id === bookingId);
        if (found) {
          found.paymentStatus = 'paid';
          found.stripeSessionId = event.data?.object?.id;
          await saveState(env, state);
        }
      }
    }
    return jsonResponse({ received: true });
  }

  // ============================================================================
  // MEMBER AUTHENTICATION
  // ============================================================================

  if (pathname === '/api/auth/register' && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as {
      name?: string;
      email?: string;
      password?: string;
      city?: string;
      roleLabel?: string;
      bio?: string;
      preferredLanguage?: AppLanguage;
    };

    const cleanName = String(body.name || '').trim();
    const cleanEmail = String(body.email || '').trim().toLowerCase();
    const cleanPassword = String(body.password || '');
    const lang: AppLanguage =
      body.preferredLanguage === 'fr' || body.preferredLanguage === 'it'
        ? body.preferredLanguage
        : 'en';

    if (cleanName.length < 2) {
      return jsonResponse({ error: 'Please enter your full name.' }, 400);
    }
    if (!isValidEmail(cleanEmail)) {
      return jsonResponse({ error: 'Please enter a valid email address.' }, 400);
    }
    if (cleanPassword.length < 6) {
      return jsonResponse(
        { error: 'Password must be at least 6 characters long.' },
        400
      );
    }

    const state = await loadState(env);
    const users = (state.users ||= []);
    if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      return jsonResponse(
        { error: 'An account with this email already exists. Please sign in.' },
        409
      );
    }

    const passwordHash = await hashPassword(cleanPassword);
    const newUser: CommunityUser = {
      id: `USR-${Date.now().toString(36)}-${Math.floor(100 + Math.random() * 899)}`,
      name: cleanName.slice(0, 80),
      email: cleanEmail,
      passwordHash,
      city: String(body.city || '').trim().slice(0, 80),
      roleLabel: String(body.roleLabel || 'Community Member').trim().slice(0, 80),
      bio: String(body.bio || '').trim().slice(0, 400),
      createdAt: new Date().toISOString(),
    };

    users.push(newUser);
    await saveState(env, state);

    const token = await createMemberToken(newUser, await getSigningKey(state, env));
    const emailStatus = await inviaEmailAccessoMember({
      gmailWebhookUrl: env.GMAIL_WEBHOOK_URL,
      gmailWebhookSecret: env.GMAIL_WEBHOOK_SECRET,
      resendApiKey: env.RESEND_API_KEY,
      fromEmail: env.EMAIL_FROM,
      hostNotificationEmail: env.HOST_NOTIFICATION_EMAIL,
      name: newUser.name,
      email: newUser.email,
      eventType: 'register',
      lang,
    });

    return jsonResponse(
      { token, user: toPublicCommunityUser(newUser), emailStatus },
      201
    );
  }

  if (pathname === '/api/auth/login' && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as {
      email?: string;
      password?: string;
      preferredLanguage?: AppLanguage;
    };
    const cleanEmail = String(body.email || '').trim().toLowerCase();
    const cleanPassword = String(body.password || '');
    const lang: AppLanguage =
      body.preferredLanguage === 'fr' || body.preferredLanguage === 'it'
        ? body.preferredLanguage
        : 'en';

    if (!isValidEmail(cleanEmail) || !cleanPassword) {
      return jsonResponse({ error: 'Enter your email and password.' }, 400);
    }

    const state = await loadState(env);
    const found = (state.users || []).find(
      (u) => u.email.toLowerCase() === cleanEmail
    );
    if (!found || !(await verifyPassword(cleanPassword, found.passwordHash))) {
      return jsonResponse({ error: 'Invalid email or password.' }, 401);
    }

    const token = await createMemberToken(found, await getSigningKey(state, env));
    const emailStatus = await inviaEmailAccessoMember({
      gmailWebhookUrl: env.GMAIL_WEBHOOK_URL,
      gmailWebhookSecret: env.GMAIL_WEBHOOK_SECRET,
      resendApiKey: env.RESEND_API_KEY,
      fromEmail: env.EMAIL_FROM,
      hostNotificationEmail: env.HOST_NOTIFICATION_EMAIL,
      name: found.name,
      email: found.email,
      eventType: 'login',
      lang,
    });

    return jsonResponse({
      token,
      user: toPublicCommunityUser(found),
      emailStatus,
    });
  }

  if (pathname === '/api/auth/me' && method === 'GET') {
    const state = await loadState(env);
    const member = await authenticateMember(request, state, env);
    if (!member) {
      return jsonResponse({ error: 'Not signed in.' }, 401);
    }
    return jsonResponse({ user: toPublicCommunityUser(member) });
  }

  // ============================================================================
  // MODO COMMUNITY
  // ============================================================================

  if (pathname === '/api/community/posts' && method === 'GET') {
    const state = await loadState(env);
    const posts = [...(state.communityPosts || [])].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
    return jsonResponse({ posts });
  }

  if (pathname === '/api/community/posts' && method === 'POST') {
    const state = await loadState(env);
    const member = await authenticateMember(request, state, env);
    if (!member) {
      return jsonResponse(
        { error: 'Please sign in to write in Modo Community.' },
        401
      );
    }

    const body = (await request.json().catch(() => ({}))) as {
      cityTag?: 'nice' | 'milano' | 'general';
      topic?: CommunityTopic;
      title?: string;
      body?: string;
    };

    const allowedCities = new Set(['nice', 'milano', 'general']);
    const allowedTopics = new Set(['tips', 'work', 'housing', 'meetup']);
    const cleanTitle = String(body.title || '').trim();
    const cleanBody = String(body.body || '').trim();

    if (cleanBody.length < 2) {
      return jsonResponse({ error: 'Please write a message before sending.' }, 400);
    }

    const newPost: CommunityPost = {
      id: `POST-${Date.now().toString(36).toUpperCase()}`,
      authorId: member.id,
      authorName: member.name,
      authorRole:
        member.roleLabel && member.city
          ? `${member.roleLabel} · ${member.city}`
          : member.roleLabel || member.city || 'Community Member',
      cityTag: allowedCities.has(String(body.cityTag))
        ? (body.cityTag as 'nice' | 'milano' | 'general')
        : 'nice',
      topic: allowedTopics.has(String(body.topic))
        ? (body.topic as CommunityTopic)
        : 'tips',
      title: cleanTitle.slice(0, 140),
      body: cleanBody.slice(0, 2000),
      replies: [],
      createdAt: new Date().toISOString(),
    };

    const posts = (state.communityPosts ||= []);
    posts.unshift(newPost);
    await saveState(env, state);
    return jsonResponse({ post: newPost }, 201);
  }

  const communityReplyMatch = pathname.match(
    /^\/api\/community\/posts\/([^/]+)\/replies$/
  );
  if (communityReplyMatch && method === 'POST') {
    const state = await loadState(env);
    const member = await authenticateMember(request, state, env);
    if (!member) {
      return jsonResponse({ error: 'Please sign in to reply.' }, 401);
    }

    const postId = decodeURIComponent(communityReplyMatch[1]);
    const post = (state.communityPosts || []).find((p) => p.id === postId);
    if (!post) {
      return jsonResponse({ error: 'Post not found.' }, 404);
    }

    const body = (await request.json().catch(() => ({}))) as { body?: string };
    const cleanBody = String(body.body || '').trim();
    if (cleanBody.length < 2) {
      return jsonResponse({ error: 'Reply cannot be empty.' }, 400);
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
    await saveState(env, state);
    return jsonResponse({ reply, post }, 201);
  }

  const communityDeleteMatch = pathname.match(/^\/api\/community\/posts\/([^/]+)$/);
  if (communityDeleteMatch && method === 'DELETE') {
    const state = await loadState(env);
    const postId = decodeURIComponent(communityDeleteMatch[1]);
    const posts = state.communityPosts || [];
    const post = posts.find((p) => p.id === postId);
    if (!post) {
      return jsonResponse({ error: 'Post not found.' }, 404);
    }

    const isHost = isHostAuthorized(request, env);
    const member = await authenticateMember(request, state, env);
    if (!isHost && (!member || member.id !== post.authorId)) {
      return jsonResponse({ error: 'You can only delete your own posts.' }, 403);
    }

    state.communityPosts = posts.filter((p) => p.id !== postId);
    await saveState(env, state);
    return jsonResponse({ deleted: true });
  }

  // ============================================================================
  // LOCATIONS, SUITES & PUBLIC AVAILABILITY
  // ============================================================================

  if (pathname === '/api/locations' && method === 'GET') {
    const state = await loadState(env);
    let mutated = false;
    const enriched = await Promise.all(
      state.locations.map(async (loc) => {
        if (loc.coordinates) return loc;
        const coords = await geocodeLocationViaGoogle(loc, env);
        if (coords) {
          loc.coordinates = coords;
          mutated = true;
        }
        return { ...loc, coordinates: coords ?? null };
      })
    );
    if (mutated) await saveState(env, state);
    return jsonResponse({
      locations: enriched,
      mapEmbedUrl: convertiLinkMyMaps(state.mapEmbedUrl ?? BRAND_INFO.mappaMyMapsUrl),
    });
  }

  if (pathname === '/api/suites' && method === 'GET') {
    const state = await loadState(env);
    return jsonResponse({ suites: state.suites });
  }

  const availMatch = pathname.match(/^\/api\/suites\/([^/]+)\/availability$/);
  if (availMatch && method === 'GET') {
    const state = await loadState(env);
    const suite = findSuiteInState(state, decodeURIComponent(availMatch[1]));
    if (!suite) return jsonResponse({ error: 'Suite not found' }, 404);

    const syncOutcome = await syncSuiteIcsIfNeeded(state, suite, false);
    if (syncOutcome.mutated) {
      await saveState(env, state);
    }

    const blockedRanges = state.bookings
      .filter((b) => b.suiteId === suite.id && isCalendarBlockingBooking(b))
      .sort((a, b) => a.checkIn.localeCompare(b.checkIn))
      .map((b) => ({
        bookingId: b.id,
        checkIn: b.checkIn,
        checkOut: b.checkOut,
      }));
    return jsonResponse({
      suiteId: suite.id,
      blockedRanges,
      autoSynced: syncOutcome.ran,
      lastAutoSyncAt: suite.lastAutoSyncAt || null,
    });
  }

  const suiteMatch = pathname.match(/^\/api\/suites\/([^/]+)$/);
  if (suiteMatch && method === 'GET') {
    const state = await loadState(env);
    const suite = findSuiteInState(state, decodeURIComponent(suiteMatch[1]));
    if (!suite) return jsonResponse({ error: 'Suite not found' }, 404);
    return jsonResponse({ suite });
  }

  // ============================================================================
  // TENANT STAY REQUEST (NON-BLOCKING)
  // ============================================================================

  if (pathname === '/api/bookings/request' && method === 'POST') {
    const state = await loadState(env);
    const member = await authenticateMember(request, state, env);
    if (!member) {
      return jsonResponse(
        { error: 'Please create an account or sign in before submitting your request.' },
        401
      );
    }

    const body = (await request.json().catch(() => ({}))) as {
      suiteId?: string;
      checkIn?: string;
      checkOut?: string;
      guestPhone?: string;
      guestsCount?: number;
      stayPurpose?: string;
      applicantBio?: string;
      preferredLanguage?: AppLanguage;
    };

    if (
      !body.suiteId ||
      !body.checkIn ||
      !body.checkOut ||
      !isSafeIsoDate(body.checkIn) ||
      !isSafeIsoDate(body.checkOut)
    ) {
      return jsonResponse(
        { error: 'Please select valid move-in and move-out dates.' },
        400
      );
    }

    const suite = findSuiteInState(state, body.suiteId);
    if (!suite) return jsonResponse({ error: 'Apartment not found.' }, 404);
    if (suite.status !== 'open') {
      return jsonResponse(
        {
          error:
            'This apartment is in development. Join the waitlist for opening notifications.',
        },
        400
      );
    }

    const syncOutcome = await syncSuiteIcsIfNeeded(state, suite, false);
    if (syncOutcome.mutated) {
      await saveState(env, state);
    }

    const nights = diffNights(body.checkIn, body.checkOut);
    if (!isAtLeastOneMonth(body.checkIn, body.checkOut)) {
      return jsonResponse(
        { error: 'Our minimum rental period is 1 month (at least 28 nights).' },
        400
      );
    }

    if (hasDateOverlap(state, suite.id, body.checkIn, body.checkOut)) {
      return jsonResponse(
        { error: 'The selected period overlaps dates already blocked by the Host.' },
        409
      );
    }

    const cleanBio = String(body.applicantBio || '').trim();
    if (cleanBio.length < 8) {
      return jsonResponse(
        { error: 'Please tell us briefly about yourself and the purpose of your stay.' },
        400
      );
    }

    const lang: AppLanguage =
      body.preferredLanguage === 'fr' || body.preferredLanguage === 'it'
        ? body.preferredLanguage
        : 'en';
    const monthlyRate = suite.monthlyPriceEur || 900;
    const depositEur = monthlyRate * Math.max(1, suite.depositMonths || 1);
    const bookingId = `REQ-${new Date().getFullYear()}-${Math.floor(
      1000 + Math.random() * 8999
    )}`;

    const newRequest: BookingRecord = {
      id: bookingId,
      suiteId: suite.id,
      channel: 'direct',
      checkIn: body.checkIn,
      checkOut: body.checkOut,
      guestName: member.name,
      guestEmail: member.email,
      guestPhone: String(body.guestPhone || '').trim().slice(0, 40),
      guestsCount: Math.min(Math.max(Number(body.guestsCount) || 1, 1), suite.maxGuests),
      totalAmountEur: monthlyRate,
      monthlyRateEur: monthlyRate,
      depositEur,
      stayPurpose: String(body.stayPurpose || 'Relocation / Work').trim().slice(0, 120),
      applicantBio: cleanBio.slice(0, 1000),
      userId: member.id,
      preferredLanguage: lang,
      paymentStatus: 'requested',
      notes: `${String(body.stayPurpose || '').trim()} — ${cleanBio.slice(0, 200)}`,
      createdAt: new Date().toISOString(),
    };

    state.bookings.push(newRequest);

    const location = state.locations.find((l) => l.id === suite.locationId);
    const emailStatus = await inviaEmailConfermaResend({
      gmailWebhookUrl: env.GMAIL_WEBHOOK_URL,
      gmailWebhookSecret: env.GMAIL_WEBHOOK_SECRET,
      resendApiKey: env.RESEND_API_KEY,
      fromEmail: env.EMAIL_FROM,
      hostNotificationEmail: env.HOST_NOTIFICATION_EMAIL,
      booking: newRequest,
      suite,
      location,
      lang,
    });

    if (emailStatus.sent) {
      newRequest.confirmationEmailSentAt = new Date().toISOString();
    }

    await saveState(env, state);
    return jsonResponse(
      {
        booking: newRequest,
        nights,
        calendarBlocked: false,
        emailStatus,
      },
      201
    );
  }

  if (pathname === '/api/waitlist' && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as {
      locationId?: string;
      suiteId?: string;
      name?: string;
      email?: string;
      preferredPeriod?: string;
    };
    if (!body.locationId || !body.name || !body.email || !isValidEmail(body.email)) {
      return jsonResponse({ error: 'Please enter a valid name and email address.' }, 400);
    }
    const state = await loadState(env);
    const entry: WaitlistEntry = {
      id: `WL-${Date.now().toString(36)}`,
      locationId: body.locationId,
      suiteId: body.suiteId,
      name: body.name.trim().slice(0, 80),
      email: body.email.trim().toLowerCase(),
      preferredPeriod: body.preferredPeriod?.trim().slice(0, 120) || '',
      createdAt: new Date().toISOString(),
    };
    state.waitlist.push(entry);
    await saveState(env, state);
    return jsonResponse({ entry }, 201);
  }

  const icalMatch = pathname.match(/^\/api\/ical\/([^/]+)$/);
  if (icalMatch && method === 'GET') {
    const state = await loadState(env);
    const suite = findSuiteInState(state, decodeURIComponent(icalMatch[1]));
    if (!suite) {
      return new Response('Suite not found', { status: 404 });
    }
    const bookings = state.bookings.filter((b) => b.suiteId === suite.id);
    const icsPayload = generateSuiteIcsFeed(suite, bookings);
    return new Response(icsPayload, {
      status: 200,
      headers: {
        'Content-Type': 'text/calendar; charset=utf-8',
        'Content-Disposition': `inline; filename="${suite.slug}.ics"`,
        'Cache-Control': 'no-cache, no-store, must-revalidate',
      },
    });
  }

  if (pathname === '/api/host/auth' && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as { code?: string };
    const expected = env.HOST_ACCESS_CODE || '2026';
    if (String(body.code || '') === expected) {
      return jsonResponse({ authenticated: true });
    }
    return jsonResponse({ error: 'Invalid owner passcode.' }, 401);
  }

  if (pathname.startsWith('/api/host/')) {
    if (!isHostAuthorized(request, env)) {
      return jsonResponse({ error: 'Host access unauthorized.' }, 401);
    }

    if (pathname === '/api/host/calendar' && method === 'GET') {
      const state = await loadState(env);
      let anyMutated = false;
      for (const suite of state.suites) {
        const outcome = await syncSuiteIcsIfNeeded(state, suite, false);
        if (outcome.mutated) anyMutated = true;
      }
      if (anyMutated) await saveState(env, state);

      const sortedBookings = [...state.bookings].sort((a, b) =>
        a.checkIn.localeCompare(b.checkIn)
      );
      return jsonResponse({
        suites: state.suites,
        bookings: sortedBookings,
        conflicts: detectConflicts(state),
        waitlist: state.waitlist,
        users: (state.users || []).map(toPublicCommunityUser),
        communityPosts: [...(state.communityPosts || [])].sort((a, b) =>
          b.createdAt.localeCompare(a.createdAt)
        ),
        integrationStatus: {
          stripeConfigured: Boolean(env.STRIPE_SECRET_KEY),
          stripeMode: env.STRIPE_SECRET_KEY ? 'live_or_test_api' : 'sandbox_preview',
          appBaseUrl: resolveAppBaseUrl(request, env),
          autoSyncIntervalMinutes: AUTO_SYNC_INTERVAL_MINUTES,
          mapEmbedUrl: convertiLinkMyMaps(state.mapEmbedUrl ?? BRAND_INFO.mappaMyMapsUrl),
          emailConfigured: Boolean(env.GMAIL_WEBHOOK_URL || env.RESEND_API_KEY),
          emailProvider: env.GMAIL_WEBHOOK_URL
            ? 'gmail_webhook'
            : env.RESEND_API_KEY
            ? 'resend'
            : 'none',
          hostNotificationConfigured: Boolean(
            (
              env.HOST_NOTIFICATION_EMAIL ||
              IMPOSTAZIONI_EMAIL.emailNotificaHost ||
              ''
            ).trim()
          ),
        },
      });
    }

    if (pathname === '/api/host/map-url' && method === 'PUT') {
      const state = await loadState(env);
      const body = (await request.json().catch(() => ({}))) as { mapEmbedUrl?: string };
      state.mapEmbedUrl = convertiLinkMyMaps(body.mapEmbedUrl || '');
      await saveState(env, state);
      return jsonResponse({ mapEmbedUrl: state.mapEmbedUrl });
    }

    const hostSuiteEditMatch = pathname.match(/^\/api\/host\/suites\/([^/]+)$/);
    if (hostSuiteEditMatch && method === 'PUT') {
      const state = await loadState(env);
      const suite = findSuiteInState(state, decodeURIComponent(hostSuiteEditMatch[1]));
      if (!suite) return jsonResponse({ error: 'Suite not found.' }, 404);
      const patch = (await request.json().catch(() => ({}))) as SuiteUpdatePatch;
      applySuitePatch(suite, patch || {});
      await saveState(env, state);
      return jsonResponse({ suite });
    }

    const icsConfigMatch = pathname.match(/^\/api\/host\/suites\/([^/]+)\/ics-config$/);
    if (icsConfigMatch && method === 'PUT') {
      const state = await loadState(env);
      const suite = findSuiteInState(state, decodeURIComponent(icsConfigMatch[1]));
      if (!suite) return jsonResponse({ error: 'Suite not found.' }, 404);
      const body = (await request.json().catch(() => ({}))) as {
        airbnbIcsUrl?: string;
        bookingIcsUrl?: string;
      };
      suite.airbnbIcsUrl = (body.airbnbIcsUrl || '').trim();
      suite.bookingIcsUrl = (body.bookingIcsUrl || '').trim();
      await saveState(env, state);
      return jsonResponse({ suite });
    }

    const syncMatch = pathname.match(/^\/api\/host\/suites\/([^/]+)\/sync-ics$/);
    if (syncMatch && method === 'POST') {
      const state = await loadState(env);
      const suite = findSuiteInState(state, decodeURIComponent(syncMatch[1]));
      if (!suite) return jsonResponse({ error: 'Suite not found.' }, 404);
      if (!suite.airbnbIcsUrl && !suite.bookingIcsUrl) {
        return jsonResponse(
          { error: 'Enter at least one .ics link first.' },
          400
        );
      }

      const results = await syncSuiteIcsIfNeeded(state, suite, true);
      await saveState(env, state);
      return jsonResponse({
        results,
        bookings: [...state.bookings].sort((a, b) => a.checkIn.localeCompare(b.checkIn)),
        conflicts: detectConflicts(state),
      });
    }

    const rawImportMatch = pathname.match(/^\/api\/host\/suites\/([^/]+)\/import-ics-raw$/);
    if (rawImportMatch && method === 'POST') {
      const state = await loadState(env);
      const suite = findSuiteInState(state, decodeURIComponent(rawImportMatch[1]));
      if (!suite) return jsonResponse({ error: 'Suite not found.' }, 404);

      const body = (await request.json().catch(() => ({}))) as {
        channel?: 'airbnb' | 'booking';
        rawIcs?: string;
        sampleMode?: boolean;
        sampleCheckIn?: string;
        sampleCheckOut?: string;
        sampleGuest?: string;
      };

      if (body.channel !== 'airbnb' && body.channel !== 'booking') {
        return jsonResponse({ error: 'Specify airbnb or booking.' }, 400);
      }

      const icsToParse = body.sampleMode
        ? buildSampleExternalIcs(
            suite.name,
            body.channel,
            body.sampleCheckIn || '2026-12-18',
            body.sampleCheckOut || '2026-12-22',
            body.sampleGuest || 'Test Resident'
          )
        : body.rawIcs || '';

      if (!icsToParse.includes('BEGIN:VCALENDAR')) {
        return jsonResponse({ error: 'Invalid .ics content.' }, 400);
      }

      const parsed = parseIcsFeed(icsToParse);
      const importedCount = replaceChannelBookingsInState(
        state,
        suite,
        body.channel,
        parsed
      );
      suite.lastAutoSyncAt = new Date().toISOString();

      await saveState(env, state);
      return jsonResponse({
        importedCount,
        parsedIcsPreview: icsToParse,
        bookings: [...state.bookings].sort((a, b) => a.checkIn.localeCompare(b.checkIn)),
        conflicts: detectConflicts(state),
      });
    }

    if (pathname === '/api/host/blocks' && method === 'POST') {
      const body = (await request.json().catch(() => ({}))) as {
        suiteId?: string;
        checkIn?: string;
        checkOut?: string;
        notes?: string;
      };
      if (
        !body.suiteId ||
        !body.checkIn ||
        !body.checkOut ||
        !isSafeIsoDate(body.checkIn) ||
        !isSafeIsoDate(body.checkOut) ||
        body.checkOut <= body.checkIn
      ) {
        return jsonResponse({ error: 'Invalid dates or apartment.' }, 400);
      }
      const state = await loadState(env);
      const block: BookingRecord = {
        id: `BLK-${Date.now().toString(36).toUpperCase()}`,
        suiteId: body.suiteId,
        channel: 'manual',
        checkIn: body.checkIn,
        checkOut: body.checkOut,
        guestName: body.notes?.trim() || 'Host Manual Calendar Block',
        guestsCount: 0,
        totalAmountEur: 0,
        paymentStatus: 'blocked',
        notes: body.notes?.trim() || 'Blocked manually by owner',
        createdAt: new Date().toISOString(),
      };
      state.bookings.push(block);
      await saveState(env, state);
      return jsonResponse({ block, conflicts: detectConflicts(state) }, 201);
    }

    const approveMatch = pathname.match(/^\/api\/host\/bookings\/([^/]+)\/approve$/);
    if (approveMatch && method === 'POST') {
      const id = decodeURIComponent(approveMatch[1]);
      const state = await loadState(env);
      const found = state.bookings.find((b) => b.id === id);
      if (!found) return jsonResponse({ error: 'Request not found.' }, 404);
      found.paymentStatus = 'paid';

      const suite = state.suites.find((s) => s.id === found.suiteId);
      const location = suite
        ? state.locations.find((l) => l.id === suite.locationId)
        : undefined;

      let emailStatus: { sent: boolean; reason?: string; recipient?: string } = {
        sent: false,
        recipient: found.guestEmail,
      };
      if (suite && found.guestEmail) {
        emailStatus = await inviaEmailConfermaResend({
          gmailWebhookUrl: env.GMAIL_WEBHOOK_URL,
          gmailWebhookSecret: env.GMAIL_WEBHOOK_SECRET,
          resendApiKey: env.RESEND_API_KEY,
          fromEmail: env.EMAIL_FROM,
          hostNotificationEmail: env.HOST_NOTIFICATION_EMAIL,
          booking: found,
          suite,
          location,
          lang: found.preferredLanguage || 'en',
        });
        if (emailStatus.sent) {
          found.confirmationEmailSentAt = new Date().toISOString();
        }
      }

      await saveState(env, state);
      return jsonResponse({
        booking: found,
        emailStatus,
        conflicts: detectConflicts(state),
      });
    }

    const sendEmailMatch = pathname.match(
      /^\/api\/host\/bookings\/([^/]+)\/send-confirmation$/
    );
    if (sendEmailMatch && method === 'POST') {
      const id = decodeURIComponent(sendEmailMatch[1]);
      const state = await loadState(env);
      const found = state.bookings.find((b) => b.id === id);
      if (!found) return jsonResponse({ error: 'Record not found.' }, 404);
      if (!found.guestEmail) {
        return jsonResponse(
          { error: 'No applicant email address on this record.' },
          400
        );
      }
      const suite = state.suites.find((s) => s.id === found.suiteId);
      if (!suite) return jsonResponse({ error: 'Apartment not found.' }, 404);
      const location = state.locations.find((l) => l.id === suite.locationId);
      const emailStatus = await inviaEmailConfermaResend({
        gmailWebhookUrl: env.GMAIL_WEBHOOK_URL,
        gmailWebhookSecret: env.GMAIL_WEBHOOK_SECRET,
        resendApiKey: env.RESEND_API_KEY,
        fromEmail: env.EMAIL_FROM,
        hostNotificationEmail: env.HOST_NOTIFICATION_EMAIL,
        booking: found,
        suite,
        location,
        lang: found.preferredLanguage || 'en',
      });
      if (emailStatus.sent) {
        found.confirmationEmailSentAt = new Date().toISOString();
        await saveState(env, state);
      }
      return jsonResponse({ booking: found, emailStatus });
    }

    if (pathname === '/api/host/test-email' && method === 'POST') {
      const body = (await request.json().catch(() => ({}))) as {
        testEmail?: string;
      };
      const targetEmail = (
        body.testEmail ||
        env.HOST_NOTIFICATION_EMAIL ||
        IMPOSTAZIONI_EMAIL.emailNotificaHost ||
        ''
      ).trim();

      if (!targetEmail || !isValidEmail(targetEmail)) {
        return jsonResponse(
          { error: 'Enter a valid email address for the test.' },
          400
        );
      }

      const state = await loadState(env);
      const suite = state.suites.find((s) => s.status === 'open') || state.suites[0];
      if (!suite) {
        return jsonResponse({ error: 'No suite available for testing.' }, 404);
      }
      const location = state.locations.find((l) => l.id === suite.locationId);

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
        gmailWebhookUrl: env.GMAIL_WEBHOOK_URL,
        gmailWebhookSecret: env.GMAIL_WEBHOOK_SECRET,
        resendApiKey: env.RESEND_API_KEY,
        fromEmail: env.EMAIL_FROM,
        hostNotificationEmail: env.HOST_NOTIFICATION_EMAIL,
        booking: testBooking,
        suite,
        location,
        lang: 'en',
      });

      const emailProvider = env.GMAIL_WEBHOOK_URL
        ? 'gmail_webhook'
        : env.RESEND_API_KEY
        ? 'resend'
        : 'none';

      return jsonResponse({
        emailProvider,
        hostNotificationConfigured: Boolean(
          (
            env.HOST_NOTIFICATION_EMAIL ||
            IMPOSTAZIONI_EMAIL.emailNotificaHost ||
            ''
          ).trim()
        ),
        emailStatus,
      });
    }

    const deleteHostUserMatch = pathname.match(/^\/api\/host\/community\/users\/([^/]+)$/);
    if (deleteHostUserMatch && method === 'DELETE') {
      const id = decodeURIComponent(deleteHostUserMatch[1]);
      const state = await loadState(env);
      const users = state.users || [];
      const before = users.length;
      state.users = users.filter((u) => u.id !== id);
      if (state.users.length === before) {
        return jsonResponse({ error: 'Member not found.' }, 404);
      }
      await saveState(env, state);
      return jsonResponse({ deleted: true });
    }

    const deleteHostPostMatch = pathname.match(/^\/api\/host\/community\/posts\/([^/]+)$/);
    if (deleteHostPostMatch && method === 'DELETE') {
      const id = decodeURIComponent(deleteHostPostMatch[1]);
      const state = await loadState(env);
      const posts = state.communityPosts || [];
      const before = posts.length;
      state.communityPosts = posts.filter((p) => p.id !== id);
      if (state.communityPosts.length === before) {
        return jsonResponse({ error: 'Message not found.' }, 404);
      }
      await saveState(env, state);
      return jsonResponse({ deleted: true });
    }

    const deleteHostReplyMatch = pathname.match(
      /^\/api\/host\/community\/posts\/([^/]+)\/replies\/([^/]+)$/
    );
    if (deleteHostReplyMatch && method === 'DELETE') {
      const postId = decodeURIComponent(deleteHostReplyMatch[1]);
      const replyId = decodeURIComponent(deleteHostReplyMatch[2]);
      const state = await loadState(env);
      const post = (state.communityPosts || []).find((p) => p.id === postId);
      if (!post) {
        return jsonResponse({ error: 'Message not found.' }, 404);
      }
      const before = post.replies.length;
      post.replies = post.replies.filter((r) => r.id !== replyId);
      if (post.replies.length === before) {
        return jsonResponse({ error: 'Reply not found.' }, 404);
      }
      await saveState(env, state);
      return jsonResponse({ deleted: true });
    }

    const deleteBookingMatch = pathname.match(/^\/api\/host\/bookings\/([^/]+)$/);
    if (deleteBookingMatch && method === 'DELETE') {
      const id = decodeURIComponent(deleteBookingMatch[1]);
      const state = await loadState(env);
      const before = state.bookings.length;
      state.bookings = state.bookings.filter((b) => b.id !== id);
      if (state.bookings.length === before) {
        return jsonResponse({ error: 'Record not found.' }, 404);
      }
      await saveState(env, state);
      return jsonResponse({ deleted: true, conflicts: detectConflicts(state) });
    }
  }

  return jsonResponse({ error: 'Endpoint not found.' }, 404);
}
