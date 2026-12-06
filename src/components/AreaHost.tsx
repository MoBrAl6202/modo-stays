import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  MapPin,
  MessageSquare,
  Plus,
  RefreshCw,
  Trash2,
  Users,
} from 'lucide-react';
import { BRAND_INFO, FOTO_ALLOGGI } from '../CONTENUTI_ALLOGGI';
import { generaEmailConferma } from '../EMAIL_CONFERMA';
import { TRANSLATIONS } from '../i18n';
import { QrStanzaGenerator } from './QrStanzaGenerator';
import type {
  AppLanguage,
  BookingChannel,
  BookingConflict,
  BookingRecord,
  CommunityPost,
  PublicCommunityUser,
  Suite,
  SystemIntegrationStatus,
  WaitlistEntry,
} from '../types';

const CHANNEL_META: Record<
  BookingChannel,
  { label: string; shortLabel: string; cellClass: string; badgeClass: string }
> = {
  direct: {
    label: 'Modo Stays Request / Lease',
    shortLabel: 'Direct',
    cellClass: 'bg-[#E9EFEA] text-[#1F2D26] border-[#B7CBBC]',
    badgeClass: 'text-[#2C3E35]',
  },
  airbnb: {
    label: 'Airbnb (.ics)',
    shortLabel: 'Airbnb',
    cellClass: 'bg-[#FBF0EE] text-[#8E3528] border-[#E7C6C0]',
    badgeClass: 'text-[#B84A39]',
  },
  booking: {
    label: 'Booking.com (.ics)',
    shortLabel: 'Booking',
    cellClass: 'bg-[#EDF3F8] text-[#173D63] border-[#BED1E3]',
    badgeClass: 'text-[#1E4D7B]',
  },
  manual: {
    label: 'Host Block',
    shortLabel: 'Block',
    cellClass: 'bg-[#EFECE6] text-[#4B4740] border-[#D5CFC2]',
    badgeClass: 'text-[#5C574F]',
  },
};

function toIsoDate(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(
    2,
    '0'
  )}`;
}

interface AreaHostProps {
  lang: AppLanguage;
  onCatalogUpdated?: () => Promise<void> | void;
}

export function AreaHost({ lang, onCatalogUpdated }: AreaHostProps) {
  const t = TRANSLATIONS[lang];
  const [hostCode, setHostCode] = useState<string>(
    () => sessionStorage.getItem('modo_stays_host_code') || ''
  );
  const [codeInput, setCodeInput] = useState('');
  const [authenticated, setAuthenticated] = useState(false);
  const [authError, setAuthError] = useState('');
  const [loading, setLoading] = useState(false);

  const [suites, setSuites] = useState<Suite[]>([]);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [conflicts, setConflicts] = useState<BookingConflict[]>([]);
  const [waitlist, setWaitlist] = useState<WaitlistEntry[]>([]);
  const [communityUsers, setCommunityUsers] = useState<PublicCommunityUser[]>([]);
  const [communityPosts, setCommunityPosts] = useState<CommunityPost[]>([]);
  const [communityCityFilter, setCommunityCityFilter] = useState<'all' | 'nice' | 'milano'>(
    'all'
  );
  const [integrationStatus, setIntegrationStatus] =
    useState<SystemIntegrationStatus | null>(null);

  const [activeTab, setActiveTab] = useState<
    'calendar' | 'requests' | 'community' | 'suites' | 'ics'
  >('calendar');
  const [selectedSuiteFilter, setSelectedSuiteFilter] = useState<string>('all');
  const [selectedBooking, setSelectedBooking] = useState<BookingRecord | null>(null);

  const [viewYear, setViewYear] = useState<number>(() => new Date().getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(() => new Date().getMonth());

  const [blockSuiteId, setBlockSuiteId] = useState('carlone-lumiere');
  const [blockCheckIn, setBlockCheckIn] = useState('2027-01-01');
  const [blockCheckOut, setBlockCheckOut] = useState('2027-02-01');
  const [blockNotes, setBlockNotes] = useState('Confirmed monthly lease / Owner block');

  const [icsDrafts, setIcsDrafts] = useState<
    Record<string, { airbnbIcsUrl: string; bookingIcsUrl: string }>
  >({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [syncMessage, setSyncMessage] = useState<string>('');
  const [syncError, setSyncError] = useState<string>('');
  const [syncingSuiteId, setSyncingSuiteId] = useState<string | null>(null);

  const [editingSuiteId, setEditingSuiteId] = useState<string>('carlone-lumiere');
  const [savingSuite, setSavingSuite] = useState(false);
  const [mapUrlDraft, setMapUrlDraft] = useState<string>(BRAND_INFO.mappaMyMapsUrl);
  const [savingMapUrl, setSavingMapUrl] = useState(false);

  const [emailPreviewBooking, setEmailPreviewBooking] = useState<BookingRecord | null>(
    null
  );
  const [sendingEmailId, setSendingEmailId] = useState<string | null>(null);
  const [approvingId, setApprovingId] = useState<string | null>(null);

  const [testEmailInput, setTestEmailInput] = useState('');
  const [testingEmail, setTestingEmail] = useState(false);
  const [testEmailOutcome, setTestEmailOutcome] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const [suiteDraft, setSuiteDraft] = useState<{
    name: string;
    subtitle: string;
    status: 'open' | 'development';
    openingDateLabel: string;
    monthlyRentBaseEur: number;
    billsAmountEur: number;
    monthlyPriceEur: number;
    depositMonths: number;
    minStayMonths: number;
    maxGuests: number;
    sizeSqm: number;
    floor: string;
    description: string;
  } | null>(null);

  const fetchHostData = useCallback(
    async (code: string) => {
      setLoading(true);
      setAuthError('');
      try {
        const res = await fetch('/api/host/calendar', {
          headers: { 'x-host-code': code },
        });
        if (res.status === 401) {
          setAuthenticated(false);
          sessionStorage.removeItem('modo_stays_host_code');
          return;
        }
        if (!res.ok) throw new Error('Error loading Host data');

        const data = (await res.json()) as {
          suites: Suite[];
          bookings: BookingRecord[];
          conflicts: BookingConflict[];
          waitlist: WaitlistEntry[];
          users?: PublicCommunityUser[];
          communityPosts?: CommunityPost[];
          integrationStatus: SystemIntegrationStatus;
        };
        setSuites(data.suites);
        setBookings(data.bookings);
        setConflicts(data.conflicts);
        setWaitlist(data.waitlist);
        setCommunityUsers(data.users || []);
        setCommunityPosts(data.communityPosts || []);
        setIntegrationStatus(data.integrationStatus);
        if (data.integrationStatus?.mapEmbedUrl !== undefined) {
          setMapUrlDraft(data.integrationStatus.mapEmbedUrl);
        }
        setAuthenticated(true);

        const drafts: Record<string, { airbnbIcsUrl: string; bookingIcsUrl: string }> = {};
        for (const s of data.suites) {
          drafts[s.id] = {
            airbnbIcsUrl: s.airbnbIcsUrl || '',
            bookingIcsUrl: s.bookingIcsUrl || '',
          };
        }
        setIcsDrafts(drafts);

        const targetSuite =
          data.suites.find((s) => s.id === editingSuiteId) || data.suites[0];
        if (targetSuite) {
          setEditingSuiteId(targetSuite.id);
          setSuiteDraft({
            name: targetSuite.name,
            subtitle: targetSuite.subtitle,
            status: targetSuite.status,
            openingDateLabel: targetSuite.openingDateLabel || '',
            monthlyRentBaseEur: targetSuite.monthlyRentBaseEur ?? 800,
            billsAmountEur: targetSuite.billsAmountEur ?? 100,
            monthlyPriceEur: targetSuite.monthlyPriceEur ?? 900,
            depositMonths: targetSuite.depositMonths ?? 1,
            minStayMonths: targetSuite.minStayMonths ?? 1,
            maxGuests: targetSuite.maxGuests,
            sizeSqm: targetSuite.sizeSqm,
            floor: targetSuite.floor,
            description: targetSuite.description,
          });
        }
      } catch {
        setAuthError('Unable to reach Host backend.');
      } finally {
        setLoading(false);
      }
    },
    [editingSuiteId]
  );

  useEffect(() => {
    if (hostCode) {
      fetchHostData(hostCode);
    }
  }, [hostCode, fetchHostData]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const res = await fetch('/api/host/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: codeInput }),
    });
    if (res.ok) {
      sessionStorage.setItem('modo_stays_host_code', codeInput);
      setHostCode(codeInput);
    } else {
      setAuthError('Invalid owner code (try 2026).');
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem('modo_stays_host_code');
    setHostCode('');
    setCodeInput('');
    setAuthenticated(false);
  };

  const stats = useMemo(() => {
    const requested = bookings.filter((b) => b.paymentStatus === 'requested').length;
    const confirmed = bookings.filter((b) => b.paymentStatus === 'paid').length;
    const manualBlocks = bookings.filter((b) => b.paymentStatus === 'blocked').length;
    return { requested, confirmed, manualBlocks };
  }, [bookings]);

  const filteredCalendarBookings = useMemo(() => {
    return bookings.filter((b) => {
      if (selectedSuiteFilter !== 'all' && b.suiteId !== selectedSuiteFilter) {
        return false;
      }
      return true;
    });
  }, [bookings, selectedSuiteFilter]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(Date.UTC(viewYear, viewMonth, 1));
    const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
    const jsDay = firstDay.getUTCDay();
    const leadingEmpty = jsDay === 0 ? 6 : jsDay - 1;

    const cells: Array<{ day: number | null; iso: string | null }> = [];
    for (let i = 0; i < leadingEmpty; i += 1) {
      cells.push({ day: null, iso: null });
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      cells.push({ day: d, iso: toIsoDate(viewYear, viewMonth, d) });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const suiteNameMap = useMemo(() => {
    const rec: Record<string, string> = {};
    for (const s of suites) rec[s.id] = s.name;
    return rec;
  }, [suites]);

  const handleCreateBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setSyncMessage('');
    setSyncError('');
    const res = await fetch('/api/host/blocks', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-host-code': hostCode,
      },
      body: JSON.stringify({
        suiteId: blockSuiteId,
        checkIn: blockCheckIn,
        checkOut: blockCheckOut,
        notes: blockNotes,
      }),
    });
    if (res.ok) {
      setSyncMessage('Dates blocked on the public calendar.');
      await fetchHostData(hostCode);
    } else {
      const err = (await res.json()) as { error?: string };
      setSyncError(err.error || 'Error creating block.');
    }
  };

  const handleApproveAndBlock = async (bookingId: string) => {
    setApprovingId(bookingId);
    setSyncMessage('');
    setSyncError('');
    try {
      const res = await fetch(`/api/host/bookings/${bookingId}/approve`, {
        method: 'POST',
        headers: { 'x-host-code': hostCode },
      });
      const data = (await res.json()) as {
        error?: string;
        emailStatus?: { sent?: boolean; recipient?: string };
      };
      if (!res.ok) {
        setSyncError(data.error || 'Could not approve request.');
        return;
      }
      setSyncMessage(
        `Approved and dates locked on public calendar${
          data.emailStatus?.sent ? ` · Email sent to ${data.emailStatus.recipient}` : ''
        }.`
      );
      await fetchHostData(hostCode);
    } finally {
      setApprovingId(null);
    }
  };

  const handleDeleteBooking = async (bookingId: string) => {
    const res = await fetch(`/api/host/bookings/${bookingId}`, {
      method: 'DELETE',
      headers: { 'x-host-code': hostCode },
    });
    if (res.ok) {
      if (selectedBooking?.id === bookingId) setSelectedBooking(null);
      await fetchHostData(hostCode);
    }
  };

  const handleRemoveCommunityUser = async (userId: string) => {
    setSyncMessage('');
    setSyncError('');
    const res = await fetch(`/api/host/community/users/${userId}`, {
      method: 'DELETE',
      headers: { 'x-host-code': hostCode },
    });
    if (res.ok) {
      setSyncMessage('Member removed from Modo Community.');
      await fetchHostData(hostCode);
    } else {
      setSyncError('Failed to remove member.');
    }
  };

  const handleDeleteCommunityMessage = async (postId: string) => {
    setSyncMessage('');
    setSyncError('');
    const res = await fetch(`/api/host/community/posts/${postId}`, {
      method: 'DELETE',
      headers: { 'x-host-code': hostCode },
    });
    if (res.ok) {
      setSyncMessage('Community message deleted.');
      await fetchHostData(hostCode);
    } else {
      setSyncError('Failed to delete message.');
    }
  };

  const handleDeleteCommunityReply = async (postId: string, replyId: string) => {
    setSyncMessage('');
    setSyncError('');
    const res = await fetch(`/api/host/community/posts/${postId}/replies/${replyId}`, {
      method: 'DELETE',
      headers: { 'x-host-code': hostCode },
    });
    if (res.ok) {
      setSyncMessage('Reply deleted.');
      await fetchHostData(hostCode);
    } else {
      setSyncError('Failed to delete reply.');
    }
  };

  const handleSaveIcsUrls = async (suiteId: string) => {
    setSyncMessage('');
    setSyncError('');
    const draft = icsDrafts[suiteId] || { airbnbIcsUrl: '', bookingIcsUrl: '' };
    const res = await fetch(`/api/host/suites/${suiteId}/ics-config`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-host-code': hostCode,
      },
      body: JSON.stringify(draft),
    });
    if (res.ok) {
      setSyncMessage('.ics links saved.');
      await fetchHostData(hostCode);
    } else {
      setSyncError('Failed to save .ics links.');
    }
  };

  const handleSyncIcsNow = async (suiteId: string) => {
    setSyncMessage('');
    setSyncError('');
    setSyncingSuiteId(suiteId);
    try {
      const draft = icsDrafts[suiteId] || { airbnbIcsUrl: '', bookingIcsUrl: '' };
      await fetch(`/api/host/suites/${suiteId}/ics-config`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-host-code': hostCode,
        },
        body: JSON.stringify(draft),
      });

      const res = await fetch(`/api/host/suites/${suiteId}/sync-ics`, {
        method: 'POST',
        headers: { 'x-host-code': hostCode },
      });
      const data = await res.json();
      if (!res.ok) {
        setSyncError(data.error || 'Sync failed.');
        return;
      }
      setSyncMessage('Calendar .ics sync completed.');
      await fetchHostData(hostCode);
    } finally {
      setSyncingSuiteId(null);
    }
  };

  const handleCopyUrl = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleSelectSuiteForEdit = (suite: Suite) => {
    setEditingSuiteId(suite.id);
    setSyncMessage('');
    setSyncError('');
    setSuiteDraft({
      name: suite.name,
      subtitle: suite.subtitle,
      status: suite.status,
      openingDateLabel: suite.openingDateLabel || '',
      monthlyRentBaseEur: suite.monthlyRentBaseEur ?? 800,
      billsAmountEur: suite.billsAmountEur ?? 100,
      monthlyPriceEur: suite.monthlyPriceEur ?? 900,
      depositMonths: suite.depositMonths ?? 1,
      minStayMonths: suite.minStayMonths ?? 1,
      maxGuests: suite.maxGuests,
      sizeSqm: suite.sizeSqm,
      floor: suite.floor,
      description: suite.description,
    });
  };

  const handleSaveSuiteDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!suiteDraft || !editingSuiteId) return;
    setSavingSuite(true);
    setSyncMessage('');
    setSyncError('');
    try {
      const totalMonthly =
        Number(suiteDraft.monthlyRentBaseEur) + Number(suiteDraft.billsAmountEur);
      const res = await fetch(`/api/host/suites/${editingSuiteId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-host-code': hostCode,
        },
        body: JSON.stringify({
          name: suiteDraft.name,
          subtitle: suiteDraft.subtitle,
          status: suiteDraft.status,
          openingDateLabel: suiteDraft.openingDateLabel,
          monthlyRentBaseEur: Number(suiteDraft.monthlyRentBaseEur),
          billsAmountEur: Number(suiteDraft.billsAmountEur),
          monthlyPriceEur: totalMonthly,
          depositMonths: Number(suiteDraft.depositMonths),
          minStayMonths: Number(suiteDraft.minStayMonths),
          maxGuests: Number(suiteDraft.maxGuests),
          sizeSqm: Number(suiteDraft.sizeSqm),
          floor: suiteDraft.floor,
          description: suiteDraft.description,
        }),
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        setSyncError(err.error || 'Could not save apartment updates.');
        return;
      }
      setSyncMessage('Monthly rent and apartment details saved.');
      await fetchHostData(hostCode);
      if (onCatalogUpdated) {
        await onCatalogUpdated();
      }
    } finally {
      setSavingSuite(false);
    }
  };

  const handleSaveMapUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingMapUrl(true);
    setSyncMessage('');
    setSyncError('');
    try {
      const res = await fetch('/api/host/map-url', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-host-code': hostCode,
        },
        body: JSON.stringify({ mapEmbedUrl: mapUrlDraft }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSyncError(data.error || 'Failed to save map URL.');
        return;
      }
      setMapUrlDraft(data.mapEmbedUrl || '');
      setSyncMessage('Google My Maps URL updated.');
      if (onCatalogUpdated) {
        await onCatalogUpdated();
      }
    } finally {
      setSavingMapUrl(false);
    }
  };

  const handleSendConfirmationEmail = async (bookingId: string) => {
    setSendingEmailId(bookingId);
    setSyncMessage('');
    setSyncError('');
    try {
      const res = await fetch(`/api/host/bookings/${bookingId}/send-confirmation`, {
        method: 'POST',
        headers: { 'x-host-code': hostCode },
      });
      const data = await res.json();
      if (!res.ok) {
        setSyncError(data.error || 'Failed to send email.');
        return;
      }
      if (data.emailStatus?.sent) {
        setSyncMessage(`Email sent to ${data.emailStatus.recipient}.`);
        await fetchHostData(hostCode);
        if (emailPreviewBooking?.id === bookingId) {
          setEmailPreviewBooking(data.booking);
        }
      } else {
        setSyncError(
          data.emailStatus?.reason === 'missing_api_key'
            ? 'Configure GMAIL_WEBHOOK_URL on Cloudflare (or see CLOUDFLARE_GUIDA.md Section 7) to enable automatic sending.'
            : `Email failed: ${data.emailStatus?.reason || 'unknown error'}`
        );
      }
    } finally {
      setSendingEmailId(null);
    }
  };

  const handleSendTestEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setTestingEmail(true);
    setTestEmailOutcome(null);
    try {
      const res = await fetch('/api/host/test-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-host-code': hostCode,
        },
        body: JSON.stringify({ testEmail: testEmailInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setTestEmailOutcome({
          ok: false,
          message: data.error || 'Email test failed.',
        });
        return;
      }
      if (data.emailStatus?.sent) {
        setTestEmailOutcome({
          ok: true,
          message: `Test sent successfully to ${data.emailStatus.recipient}!`,
        });
      } else {
        const reason = data.emailStatus?.reason;
        setTestEmailOutcome({
          ok: false,
          message:
            reason === 'missing_api_key'
              ? 'GMAIL_WEBHOOK_URL not configured yet in Cloudflare Variables and Secrets.'
              : `Send failed (${data.emailProvider || 'none'}): ${reason || 'error'}`,
        });
      }
    } catch {
      setTestEmailOutcome({
        ok: false,
        message: 'Connection error calling /api/host/test-email.',
      });
    } finally {
      setTestingEmail(false);
    }
  };

  if (!authenticated) {
    return (
      <section className="max-w-lg mx-auto py-16 px-6">
        <div className="border border-[#E6E2DA] bg-[#FFFFFF] p-8">
          <div className="flex items-center gap-2 text-xs text-[#666158] mb-3">
            <Lock className="w-4 h-4 text-[#2C3E35]" />
            <span>
              {BRAND_INFO.nome} · {BRAND_INFO.sinceLabel}
            </span>
          </div>
          <h1 className="font-serif text-3xl font-medium text-[#1C1A17]">
            {t.host.loginTitle}
          </h1>
          <p className="text-sm text-[#666158] mt-3 leading-relaxed">
            {t.host.loginDesc}
          </p>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#4B4740] mb-1.5">
                {t.host.accessCodeLabel}
              </label>
              <div className="relative">
                <input
                  type="password"
                  required
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  placeholder={t.host.accessCodePlaceholder}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#D8D3C8] focus:outline-none focus:border-[#2C3E35]"
                />
                <KeyRound className="w-4 h-4 text-[#8E877B] absolute right-3 top-3" />
              </div>
              <p className="text-[11px] text-[#666158] mt-1.5">
                {t.host.accessCodeHint}
              </p>
            </div>

            {authError && <p className="text-xs text-[#B84A39]">{authError}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-5 bg-[#2C3E35] text-[#FAF9F6] text-sm font-medium hover:bg-[#1F2D26] transition-colors cursor-pointer"
            >
              {t.host.loginButton}
            </button>
          </form>
        </div>
      </section>
    );
  }

  const baseUrl =
    integrationStatus?.appBaseUrl ||
    (typeof window !== 'undefined' ? window.location.origin : '');

  return (
    <section className="max-w-7xl mx-auto px-6 py-10 space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[#E6E2DA]">
        <div>
          <div className="text-xs text-[#666158] mb-1.5">
            {BRAND_INFO.nome} · {BRAND_INFO.sinceLabel} · {t.host.consoleKicker}
          </div>
          <h1 className="font-serif text-4xl font-medium text-[#1C1A17]">
            {t.host.consoleTitle}
          </h1>
          <p className="text-sm text-[#666158] mt-2 max-w-2xl">
            {t.host.consoleSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F3F1EC] border border-[#E6E2DA]">
            {(
              [
                { key: 'calendar', label: t.host.tabCalendar },
                { key: 'requests', label: t.host.tabRequests },
                { key: 'community', label: t.host.tabCommunity },
                { key: 'suites', label: t.host.tabSuitesQr },
                { key: 'ics', label: t.host.tabIcs },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === tab.key
                    ? 'bg-[#FFFFFF] text-[#1C1A17]'
                    : 'text-[#666158] hover:text-[#1C1A17]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[#D8D3C8] bg-[#FFFFFF] text-[#4B4740] hover:bg-[#F3F1EC] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            {t.host.logout}
          </button>
        </div>
      </div>

      {/* 4 Key Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#E6E2DA] bg-[#FFFFFF] divide-y lg:divide-y-0 lg:divide-x divide-[#E6E2DA]">
        <div className="p-5">
          <div className="text-xs text-[#9A7B4F] font-medium">{t.host.statRequests}</div>
          <div className="font-serif text-3xl text-[#1C1A17] mt-1 tabular-nums">
            {stats.requested}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-[#2C3E35] font-medium">{t.host.statConfirmed}</div>
          <div className="font-serif text-3xl text-[#1C1A17] mt-1 tabular-nums">
            {stats.confirmed}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-[#5C574F] font-medium">{t.host.statBlocks}</div>
          <div className="font-serif text-3xl text-[#1C1A17] mt-1 tabular-nums">
            {stats.manualBlocks}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-[#666158] font-medium">{t.host.statWaitlist}</div>
          <div className="font-serif text-3xl text-[#1C1A17] mt-1 tabular-nums">
            {waitlist.length}
          </div>
        </div>
      </div>

      {conflicts.length > 0 && (
        <div className="p-4 bg-[#FBF0EE] border border-[#E7C6C0] flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-[#B84A39] shrink-0 mt-0.5" />
          <div className="text-xs text-[#8E3528] space-y-1">
            {conflicts.map((c, idx) => (
              <p key={idx}>
                {suiteNameMap[c.suiteId]}: {c.bookingA.guestName} & {c.bookingB.guestName}{' '}
                (<span className="font-mono">{c.overlapStart}</span> →{' '}
                <span className="font-mono">{c.overlapEnd}</span>)
              </p>
            ))}
          </div>
        </div>
      )}

      {(syncMessage || syncError) && (
        <div
          className={`p-4 border text-xs ${
            syncError
              ? 'bg-[#FBF0EE] border-[#E7C6C0] text-[#8E3528]'
              : 'bg-[#E9EFEA] border-[#C6D5CA] text-[#1F2D26]'
          }`}
        >
          {syncError || syncMessage}
        </div>
      )}

      {/* TAB 1: MASTER CALENDAR & MANUAL HOST BLOCKING */}
      {activeTab === 'calendar' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 border border-[#E6E2DA] bg-[#FFFFFF] p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E6E2DA]">
              <select
                value={selectedSuiteFilter}
                onChange={(e) => setSelectedSuiteFilter(e.target.value)}
                className="px-3 py-2 text-xs bg-[#FAF9F6] border border-[#D8D3C8] text-[#1C1A17]"
              >
                <option value="all">{t.suitesDirectory.filterAll}</option>
                {suites.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    if (viewMonth === 0) {
                      setViewMonth(11);
                      setViewYear((y) => y - 1);
                    } else {
                      setViewMonth((m) => m - 1);
                    }
                  }}
                  className="p-2 border border-[#E6E2DA] hover:bg-[#F3F1EC] cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="font-serif text-xl font-medium min-w-[150px] text-center">
                  {t.months[viewMonth]} {viewYear}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (viewMonth === 11) {
                      setViewMonth(0);
                      setViewYear((y) => y + 1);
                    } else {
                      setViewMonth((m) => m + 1);
                    }
                  }}
                  className="p-2 border border-[#E6E2DA] hover:bg-[#F3F1EC] cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 py-3 text-xs text-[#4B4740]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 border bg-[#E9EFEA] border-[#B7CBBC] inline-block" />
                Approved / Blocked Stay
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 border bg-[#FDF6E9] border-[#DEC99B] inline-block" />
                Pending Request (Non-blocking)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 border bg-[#EFECE6] border-[#D5CFC2] inline-block" />
                Host Manual Block
              </span>
            </div>

            <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-medium text-[#666158] mt-2 mb-1.5">
              {t.weekdays.map((w) => (
                <div key={w}>{w}</div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {calendarCells.map((cell, idx) => {
                if (!cell.day || !cell.iso) {
                  return (
                    <div
                      key={`empty-${idx}`}
                      className="min-h-[82px] bg-[#FAF9F6]/60 border border-[#F0EDE6]"
                    />
                  );
                }

                const dayBookings = filteredCalendarBookings.filter(
                  (b) => cell.iso! >= b.checkIn && cell.iso! < b.checkOut
                );

                return (
                  <div
                    key={cell.iso}
                    className="min-h-[82px] p-1.5 bg-[#FAF9F6] border border-[#E6E2DA] flex flex-col gap-1"
                  >
                    <span className="text-[11px] font-mono text-[#666158] tabular-nums">
                      {cell.day}
                    </span>
                    <div className="space-y-1 overflow-hidden">
                      {dayBookings.map((b) => {
                        const isRequest = b.paymentStatus === 'requested';
                        const cls = isRequest
                          ? 'bg-[#FDF6E9] text-[#785722] border-[#DEC99B]'
                          : CHANNEL_META[b.channel].cellClass;
                        return (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => setSelectedBooking(b)}
                            className={`w-full text-left px-1.5 py-0.5 text-[10px] font-medium border truncate cursor-pointer ${cls}`}
                            title={`${b.guestName} · ${suiteNameMap[b.suiteId]}`}
                          >
                            {isRequest ? 'Req' : CHANNEL_META[b.channel].shortLabel}:{' '}
                            {b.guestName}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-4 space-y-6">
            {/* Manual Block Card */}
            <div className="border border-[#E6E2DA] bg-[#FFFFFF] p-6">
              <h3 className="font-serif text-xl font-medium text-[#1C1A17]">
                {t.host.blockDatesTitle}
              </h3>
              <p className="text-xs text-[#666158] mt-1 leading-relaxed">
                {t.host.blockDatesDesc}
              </p>

              <form onSubmit={handleCreateBlock} className="mt-4 space-y-3">
                <div>
                  <select
                    value={blockSuiteId}
                    onChange={(e) => setBlockSuiteId(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#FAF9F6] border border-[#D8D3C8]"
                  >
                    {suites.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-medium text-[#4B4740] mb-1">
                      From
                    </label>
                    <input
                      type="date"
                      required
                      value={blockCheckIn}
                      onChange={(e) => setBlockCheckIn(e.target.value)}
                      className="w-full px-2.5 py-2 text-xs font-mono bg-[#FAF9F6] border border-[#D8D3C8]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#4B4740] mb-1">
                      To
                    </label>
                    <input
                      type="date"
                      required
                      value={blockCheckOut}
                      onChange={(e) => setBlockCheckOut(e.target.value)}
                      className="w-full px-2.5 py-2 text-xs font-mono bg-[#FAF9F6] border border-[#D8D3C8]"
                    />
                  </div>
                </div>
                <div>
                  <input
                    type="text"
                    value={blockNotes}
                    onChange={(e) => setBlockNotes(e.target.value)}
                    placeholder="Reason / Tenant name"
                    className="w-full px-3 py-2 text-xs bg-[#FAF9F6] border border-[#D8D3C8]"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 px-4 bg-[#2C3E35] text-[#FAF9F6] text-xs font-medium hover:bg-[#1F2D26] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {t.host.addBlockBtn}
                </button>
              </form>
            </div>

            {/* Selected Calendar Event */}
            <div className="border border-[#E6E2DA] bg-[#FFFFFF] p-6">
              <div className="flex items-center gap-2 text-xs text-[#666158] mb-2">
                <Calendar className="w-4 h-4" />
                <span>Selected Entry</span>
              </div>

              {selectedBooking ? (
                <div className="space-y-3 mt-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#2C3E35]">
                      {selectedBooking.paymentStatus.toUpperCase()}
                    </span>
                    <span className="font-mono text-[#666158]">
                      {selectedBooking.id}
                    </span>
                  </div>

                  <h4 className="font-serif text-xl font-medium text-[#1C1A17]">
                    {selectedBooking.guestName}
                  </h4>

                  <div className="p-3 bg-[#FAF9F6] border border-[#E6E2DA] text-xs space-y-1 tabular-nums">
                    <div className="flex justify-between">
                      <span className="text-[#666158]">In</span>
                      <span className="font-mono">{selectedBooking.checkIn}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#666158]">Out</span>
                      <span className="font-mono">{selectedBooking.checkOut}</span>
                    </div>
                  </div>

                  {selectedBooking.applicantBio && (
                    <p className="text-xs text-[#4B4740] leading-relaxed">
                      {selectedBooking.applicantBio}
                    </p>
                  )}

                  {selectedBooking.paymentStatus === 'requested' && (
                    <button
                      type="button"
                      disabled={approvingId === selectedBooking.id}
                      onClick={() => handleApproveAndBlock(selectedBooking.id)}
                      className="w-full py-2 px-3 bg-[#2C3E35] text-[#FAF9F6] text-xs font-medium hover:bg-[#1F2D26] flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {t.host.approveAndBlockBtn}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleDeleteBooking(selectedBooking.id)}
                    className="w-full py-2 px-3 border border-[#E7C6C0] text-[#B84A39] text-xs font-medium hover:bg-[#FBF0EE] flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {t.host.removeBtn}
                  </button>
                </div>
              ) : (
                <p className="text-xs text-[#666158]">
                  Click any entry on the calendar to approve, preview or unblock dates.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: APPLICATIONS, EMAIL & WAITLIST */}
      {activeTab === 'requests' && (
        <div className="space-y-8">
          <div className="border border-[#E6E2DA] bg-[#FFFFFF] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-xs font-medium text-[#666158]">
                  src/EMAIL_CONFERMA.ts
                </div>
                <h3 className="font-serif text-2xl font-medium text-[#1C1A17] mt-0.5">
                  Email Delivery & Diagnostics
                </h3>
              </div>
              <div className="px-3.5 py-2 border border-[#D8D3C8] bg-[#FAF9F6] text-xs font-mono text-[#1C1A17]">
                {integrationStatus?.emailProvider === 'gmail_webhook'
                  ? 'Gmail Webhook: Active'
                  : integrationStatus?.emailProvider === 'resend'
                  ? 'Resend Active'
                  : 'Preview Mode (GMAIL_WEBHOOK_URL not set)'}
              </div>
            </div>

            <form
              onSubmit={handleSendTestEmail}
              className="pt-3 border-t border-[#E6E2DA] flex flex-col sm:flex-row gap-2"
            >
              <input
                type="email"
                required
                value={testEmailInput}
                onChange={(e) => setTestEmailInput(e.target.value)}
                placeholder="test@example.com"
                className="flex-1 px-3 py-2 text-xs bg-[#FAF9F6] border border-[#D8D3C8]"
              />
              <button
                type="submit"
                disabled={testingEmail}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#2C3E35] text-[#FAF9F6] text-xs font-medium hover:bg-[#1F2D26] whitespace-nowrap cursor-pointer disabled:opacity-60"
              >
                <Mail className="w-3.5 h-3.5" />
                Send Test Email
              </button>
            </form>
            {testEmailOutcome && (
              <div
                className={`p-3 border text-xs ${
                  testEmailOutcome.ok
                    ? 'bg-[#E9EFEA] border-[#C6D5CA] text-[#1F2D26]'
                    : 'bg-[#FBF0EE] border-[#E7C6C0] text-[#8E3528]'
                }`}
              >
                {testEmailOutcome.message}
              </div>
            )}
          </div>

          <div className="border border-[#E6E2DA] bg-[#FFFFFF] overflow-x-auto">
            <div className="p-5 border-b border-[#E6E2DA]">
              <h3 className="font-serif text-2xl font-medium text-[#1C1A17]">
                Tenant Requests & Calendar Blocks
              </h3>
            </div>
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E6E2DA] bg-[#FAF9F6] text-[#666158]">
                  <th className="py-3 px-4 font-medium">Ref</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium">Applicant / Note</th>
                  <th className="py-3 px-4 font-medium">Apartment</th>
                  <th className="py-3 px-4 font-medium">Dates</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E2DA]">
                {bookings.map((b) => (
                  <tr key={b.id} className="hover:bg-[#FAF9F6] align-top">
                    <td className="py-3 px-4 font-mono text-[#4B4740] whitespace-nowrap">
                      {b.id}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap font-semibold">
                      {b.paymentStatus === 'requested' ? (
                        <span className="text-[#9A7B4F]">Pending Request</span>
                      ) : b.paymentStatus === 'paid' ? (
                        <span className="text-[#2C3E35]">Approved (Blocked)</span>
                      ) : (
                        <span className="text-[#5C574F]">{b.paymentStatus}</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-[#1C1A17] max-w-xs">
                      <div className="font-medium">{b.guestName}</div>
                      {b.guestEmail && (
                        <div className="text-[11px] text-[#666158]">{b.guestEmail}</div>
                      )}
                      {b.stayPurpose && (
                        <div className="text-[11px] text-[#2C3E35] mt-1">
                          {b.stayPurpose}
                        </div>
                      )}
                      {b.applicantBio && (
                        <div className="text-[11px] text-[#4B4740] mt-1 leading-relaxed">
                          {b.applicantBio}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-[#1C1A17]">
                      {suiteNameMap[b.suiteId] || b.suiteId}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums whitespace-nowrap">
                      {b.checkIn} → {b.checkOut}
                    </td>
                    <td className="py-3 px-4 text-right space-y-1.5 whitespace-nowrap">
                      <div className="flex items-center justify-end gap-3">
                        {b.paymentStatus === 'requested' && (
                          <button
                            type="button"
                            disabled={approvingId === b.id}
                            onClick={() => handleApproveAndBlock(b.id)}
                            className="text-[#2C3E35] font-semibold hover:underline cursor-pointer"
                          >
                            {t.host.approveAndBlockBtn}
                          </button>
                        )}
                        {b.guestEmail && (
                          <button
                            type="button"
                            onClick={() => setEmailPreviewBooking(b)}
                            className="text-[#1C1A17] font-medium hover:underline cursor-pointer"
                          >
                            {b.confirmationEmailSentAt
                              ? t.host.resendEmailBtn
                              : t.host.sendEmailBtn}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteBooking(b.id)}
                          className="text-[#B84A39] hover:underline cursor-pointer"
                        >
                          {t.host.removeBtn}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="border border-[#E6E2DA] bg-[#FFFFFF] overflow-x-auto">
            <div className="p-5 border-b border-[#E6E2DA]">
              <h3 className="font-serif text-2xl font-medium text-[#1C1A17]">
                {t.host.statWaitlist}
              </h3>
            </div>
            {waitlist.length === 0 ? (
              <div className="p-6 text-xs text-[#666158]">No entries yet.</div>
            ) : (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E6E2DA] bg-[#FAF9F6] text-[#666158]">
                    <th className="py-3 px-4 font-medium">Name</th>
                    <th className="py-3 px-4 font-medium">Email</th>
                    <th className="py-3 px-4 font-medium">Preferred Period</th>
                    <th className="py-3 px-4 font-medium">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6E2DA]">
                  {waitlist.map((w) => (
                    <tr key={w.id}>
                      <td className="py-3 px-4 font-medium">{w.name}</td>
                      <td className="py-3 px-4">{w.email}</td>
                      <td className="py-3 px-4">{w.preferredPeriod || '—'}</td>
                      <td className="py-3 px-4 font-mono">
                        {w.createdAt.slice(0, 10)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: COMMUNITY MODERATION (REGISTERED EMAILS + CHAT MESSAGES) */}
      {activeTab === 'community' && (
        <div className="space-y-8">
          {/* Registered Members */}
          <div className="border border-[#E6E2DA] bg-[#FFFFFF] overflow-x-auto">
            <div className="p-5 border-b border-[#E6E2DA] flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-[#2C3E35]">
                  <Users className="w-4 h-4" />
                  <span>{t.host.tabCommunity}</span>
                </div>
                <h3 className="font-serif text-2xl font-medium text-[#1C1A17] mt-0.5">
                  {t.host.communityMembersTitle}
                </h3>
                <p className="text-xs text-[#666158] mt-1">
                  {t.host.communityMembersDesc}
                </p>
              </div>
              <div className="px-3.5 py-2 border border-[#D8D3C8] bg-[#FAF9F6] text-xs font-mono text-[#1C1A17] tabular-nums">
                {communityUsers.length} members
              </div>
            </div>

            {communityUsers.length === 0 ? (
              <div className="p-6 text-xs text-[#666158]">
                {t.host.communityMembersEmpty}
              </div>
            ) : (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E6E2DA] bg-[#FAF9F6] text-[#666158]">
                    <th className="py-3 px-4 font-medium">Name</th>
                    <th className="py-3 px-4 font-medium">Email</th>
                    <th className="py-3 px-4 font-medium">Origin / Role</th>
                    <th className="py-3 px-4 font-medium">Joined</th>
                    <th className="py-3 px-4 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6E2DA]">
                  {communityUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-[#FAF9F6]">
                      <td className="py-3 px-4 font-medium text-[#1C1A17]">{u.name}</td>
                      <td className="py-3 px-4 font-mono text-[#2C3E35]">{u.email}</td>
                      <td className="py-3 px-4 text-[#4B4740]">
                        {u.roleLabel || 'Member'}
                        {u.city ? ` · ${u.city}` : ''}
                      </td>
                      <td className="py-3 px-4 font-mono text-[#666158]">
                        {u.createdAt.slice(0, 10)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleRemoveCommunityUser(u.id)}
                          className="inline-flex items-center gap-1 text-[#B84A39] font-medium hover:underline cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          {t.host.removeMemberBtn}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* City Chat Messages Moderation */}
          <div className="border border-[#E6E2DA] bg-[#FFFFFF]">
            <div className="p-5 border-b border-[#E6E2DA] flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-[#2C3E35]">
                  <MessageSquare className="w-4 h-4" />
                  <span>{t.community.chatTitlePrefix}</span>
                </div>
                <h3 className="font-serif text-2xl font-medium text-[#1C1A17] mt-0.5">
                  {t.host.communityMessagesTitle}
                </h3>
                <p className="text-xs text-[#666158] mt-1">
                  {t.host.communityMessagesDesc}
                </p>
              </div>

              <div className="flex items-center gap-1 p-1 bg-[#F3F1EC] border border-[#E6E2DA]">
                {(
                  [
                    { key: 'all', label: t.suitesDirectory.filterAll },
                    { key: 'nice', label: t.community.filterNice },
                    { key: 'milano', label: t.community.filterMilano },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setCommunityCityFilter(item.key)}
                    className={`px-3 py-1.5 text-xs font-medium cursor-pointer ${
                      communityCityFilter === item.key
                        ? 'bg-[#FFFFFF] text-[#1C1A17]'
                        : 'text-[#666158] hover:text-[#1C1A17]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {(() => {
              const visiblePosts = communityPosts.filter((p) => {
                if (communityCityFilter === 'all') return true;
                return p.cityTag === communityCityFilter;
              });
              if (visiblePosts.length === 0) {
                return (
                  <div className="p-6 text-xs text-[#666158]">
                    {t.host.communityMessagesEmpty}
                  </div>
                );
              }
              return (
                <div className="divide-y divide-[#E6E2DA]">
                  {visiblePosts.map((msg) => (
                    <div key={msg.id} className="p-5 space-y-2.5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="text-xs">
                          <span className="inline-block px-2 py-0.5 bg-[#E9EFEA] text-[#2C3E35] font-semibold uppercase text-[10px] mr-2">
                            {msg.cityTag === 'milano'
                              ? t.community.filterMilano
                              : msg.cityTag === 'nice'
                              ? t.community.filterNice
                              : 'General'}
                          </span>
                          <strong className="text-[#1C1A17]">{msg.authorName}</strong>{' '}
                          <span className="text-[#666158]">
                            · {msg.authorRole} · {msg.createdAt.slice(0, 16).replace('T', ' ')}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDeleteCommunityMessage(msg.id)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#B84A39] hover:underline cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          {t.host.deleteMessageBtn}
                        </button>
                      </div>

                      {msg.title && (
                        <div className="text-sm font-medium text-[#1C1A17]">
                          {msg.title}
                        </div>
                      )}
                      <p className="text-sm text-[#3D3A34] leading-relaxed whitespace-pre-line">
                        {msg.body}
                      </p>

                      {msg.replies && msg.replies.length > 0 && (
                        <div className="mt-2 pl-4 border-l border-[#D8D3C8] space-y-2">
                          {msg.replies.map((rep) => (
                            <div
                              key={rep.id}
                              className="flex items-start justify-between gap-3 text-xs"
                            >
                              <div>
                                <strong className="text-[#1C1A17]">
                                  {rep.authorName}:
                                </strong>{' '}
                                <span className="text-[#4B4740]">{rep.body}</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleDeleteCommunityReply(msg.id, rep.id)}
                                className="text-[#B84A39] hover:underline cursor-pointer shrink-0"
                              >
                                {t.host.removeBtn}
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* TAB 4: SUITES, MONTHLY RENT & ROOM QR CODE */}
      {activeTab === 'suites' && (
        <div className="space-y-8">
          <form
            onSubmit={handleSaveMapUrl}
            className="p-5 bg-[#FFFFFF] border border-[#E6E2DA] space-y-3"
          >
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-[#2C3E35] shrink-0 mt-0.5" />
              <div className="flex-1 text-xs">
                <p className="font-semibold text-[#1C1A17]">Google My Maps Embed URL</p>
                <p className="text-[#666158] mt-0.5">
                  Paste any Google My Maps link (/edit?mid=... or /embed?mid=...).
                </p>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="url"
                value={mapUrlDraft}
                onChange={(e) => setMapUrlDraft(e.target.value)}
                className="flex-1 px-3 py-2 text-xs font-mono bg-[#FAF9F6] border border-[#D8D3C8]"
              />
              <button
                type="submit"
                disabled={savingMapUrl}
                className="px-4 py-2 bg-[#2C3E35] text-[#FAF9F6] text-xs font-medium hover:bg-[#1F2D26] cursor-pointer whitespace-nowrap shrink-0"
              >
                {savingMapUrl ? '...' : 'Save Map URL'}
              </button>
            </div>
          </form>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-4 space-y-3">
              {suites.map((suite) => {
                const isSelected = editingSuiteId === suite.id;
                const suitePhotos = FOTO_ALLOGGI[suite.id] || [];
                return (
                  <button
                    key={suite.id}
                    type="button"
                    onClick={() => handleSelectSuiteForEdit(suite)}
                    className={`w-full text-left p-5 border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#FFFFFF] border-[#2C3E35]'
                        : 'bg-[#F3F1EC] border-[#E6E2DA] hover:border-[#B8B1A3]'
                    }`}
                  >
                    <div className="text-xs font-semibold text-[#2C3E35]">
                      {suite.locationId.toUpperCase()} · {suite.status}
                    </div>
                    <div className="font-serif text-xl font-medium text-[#1C1A17] mt-1">
                      {suite.name}
                    </div>
                    <div className="text-xs text-[#4B4740] mt-2 font-mono tabular-nums">
                      €{suite.monthlyRentBaseEur ?? 800} rent + €{suite.billsAmountEur ?? 100} bills = €
                      {suite.monthlyPriceEur ?? 900}/mo
                    </div>
                    <div className="text-[11px] font-mono text-[#666158] mt-1 truncate">
                      {suitePhotos[0] || ''}
                    </div>
                  </button>
                );
              })}
            </div>

            {suiteDraft && (
              <form
                onSubmit={handleSaveSuiteDetails}
                className="lg:col-span-8 border border-[#E6E2DA] bg-[#FFFFFF] p-6 sm:p-7 space-y-6"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E6E2DA]">
                  <div>
                    <div className="text-xs text-[#666158]">
                      Monthly Pricing & Deposit Configuration
                    </div>
                    <h2 className="font-serif text-2xl font-medium text-[#1C1A17] mt-0.5">
                      {suiteDraft.name}
                    </h2>
                  </div>

                  <button
                    type="submit"
                    disabled={savingSuite}
                    className="px-5 py-2.5 bg-[#2C3E35] text-[#FAF9F6] text-xs font-medium hover:bg-[#1F2D26] cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
                  >
                    {savingSuite ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#4B4740] mb-1">
                      Base Rent (€/mo)
                    </label>
                    <input
                      type="number"
                      min={0}
                      required
                      value={suiteDraft.monthlyRentBaseEur}
                      onChange={(e) =>
                        setSuiteDraft({
                          ...suiteDraft,
                          monthlyRentBaseEur: Number(e.target.value),
                        })
                      }
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#FAF9F6] border border-[#D8D3C8]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#4B4740] mb-1">
                      Bills Included (€/mo)
                    </label>
                    <input
                      type="number"
                      min={0}
                      required
                      value={suiteDraft.billsAmountEur}
                      onChange={(e) =>
                        setSuiteDraft({
                          ...suiteDraft,
                          billsAmountEur: Number(e.target.value),
                        })
                      }
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#FAF9F6] border border-[#D8D3C8]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#4B4740] mb-1">
                      Deposit (Months)
                    </label>
                    <input
                      type="number"
                      min={0}
                      required
                      value={suiteDraft.depositMonths}
                      onChange={(e) =>
                        setSuiteDraft({
                          ...suiteDraft,
                          depositMonths: Number(e.target.value),
                        })
                      }
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#FAF9F6] border border-[#D8D3C8]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#4B4740] mb-1">
                      Status
                    </label>
                    <select
                      value={suiteDraft.status}
                      onChange={(e) =>
                        setSuiteDraft({
                          ...suiteDraft,
                          status: e.target.value as 'open' | 'development',
                        })
                      }
                      className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D8D3C8]"
                    >
                      <option value="open">Open</option>
                      <option value="development">In Development</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#4B4740] mb-1">
                      Apartment Name
                    </label>
                    <input
                      type="text"
                      required
                      value={suiteDraft.name}
                      onChange={(e) => setSuiteDraft({ ...suiteDraft, name: e.target.value })}
                      className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D8D3C8]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#4B4740] mb-1">
                      Opening Date Label (if dev)
                    </label>
                    <input
                      type="text"
                      value={suiteDraft.openingDateLabel}
                      onChange={(e) =>
                        setSuiteDraft({ ...suiteDraft, openingDateLabel: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D8D3C8]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#4B4740] mb-1">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    value={suiteDraft.description}
                    onChange={(e) =>
                      setSuiteDraft({ ...suiteDraft, description: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D8D3C8]"
                  />
                </div>
              </form>
            )}
          </div>

          <QrStanzaGenerator
            suites={suites}
            baseUrl={baseUrl}
            mapEmbedUrl={mapUrlDraft}
            lang={lang}
          />
        </div>
      )}

      {/* TAB 4: OPTIONAL .ICS SYNC */}
      {activeTab === 'ics' && (
        <div className="space-y-6">
          <div className="p-6 bg-[#F3F1EC] border border-[#E6E2DA] space-y-2">
            <h2 className="font-serif text-2xl font-medium text-[#1C1A17]">
              Optional External Calendar Sync (.ics)
            </h2>
            <p className="text-sm text-[#4B4740] leading-relaxed max-w-4xl">
              Because stays are mid-to-long term and controlled directly by the Host, external .ics sync is completely optional. If needed, paste your outbound or inbound .ics URLs below.
            </p>
          </div>

          {suites.map((suite) => {
            const outboundUrl = `${baseUrl}/api/ical/${suite.slug}.ics`;
            const draft = icsDrafts[suite.id] || {
              airbnbIcsUrl: '',
              bookingIcsUrl: '',
            };
            return (
              <div
                key={suite.id}
                className="border border-[#E6E2DA] bg-[#FFFFFF] p-6 space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E6E2DA]">
                  <h3 className="font-serif text-2xl font-medium text-[#1C1A17]">
                    {suite.name}
                  </h3>
                  <button
                    type="button"
                    disabled={syncingSuiteId === suite.id}
                    onClick={() => handleSyncIcsNow(suite.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#2C3E35] text-[#FAF9F6] hover:bg-[#1F2D26] cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${
                        syncingSuiteId === suite.id ? 'animate-spin' : ''
                      }`}
                    />
                    Sync Now
                  </button>
                </div>

                <div className="p-3.5 bg-[#FAF9F6] border border-[#E6E2DA] flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs font-mono text-[#1C1A17] break-all">
                    {outboundUrl}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopyUrl(suite.id, outboundUrl)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs border border-[#D8D3C8] bg-[#FFFFFF] cursor-pointer"
                    >
                      {copiedKey === suite.id ? (
                        <Check className="w-3.5 h-3.5 text-[#2C3E35]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      Copy
                    </button>
                    <a
                      href={`/api/ical/${suite.slug}.ics`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs border border-[#D8D3C8] bg-[#FFFFFF]"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      .ics
                    </a>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <input
                    type="url"
                    value={draft.airbnbIcsUrl}
                    onChange={(e) =>
                      setIcsDrafts((prev) => ({
                        ...prev,
                        [suite.id]: { ...draft, airbnbIcsUrl: e.target.value },
                      }))
                    }
                    placeholder="Airbnb .ics URL (optional)"
                    className="w-full px-3 py-2 text-xs font-mono bg-[#FAF9F6] border border-[#D8D3C8]"
                  />
                  <input
                    type="url"
                    value={draft.bookingIcsUrl}
                    onChange={(e) =>
                      setIcsDrafts((prev) => ({
                        ...prev,
                        [suite.id]: { ...draft, bookingIcsUrl: e.target.value },
                      }))
                    }
                    placeholder="Booking.com .ics URL (optional)"
                    className="w-full px-3 py-2 text-xs font-mono bg-[#FAF9F6] border border-[#D8D3C8]"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => handleSaveIcsUrls(suite.id)}
                  className="px-4 py-2 text-xs font-medium border border-[#2C3E35] text-[#2C3E35] hover:bg-[#2C3E35] hover:text-[#FAF9F6] cursor-pointer"
                >
                  Save .ics Links
                </button>
              </div>
            );
          })}
        </div>
      )}

      {emailPreviewBooking && (() => {
        const suiteObj = suites.find((s) => s.id === emailPreviewBooking.suiteId);
        if (!suiteObj) return null;
        const preview = generaEmailConferma({
          booking: emailPreviewBooking,
          suite: suiteObj,
          lang: emailPreviewBooking.preferredLanguage || lang,
        });
        return (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-[#FFFFFF] border border-[#D8D3C8] max-w-2xl w-full shadow-xl flex flex-col max-h-[90vh]">
              <div className="p-4 border-b border-[#E6E2DA] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-mono text-[#666158]">
                    To: {emailPreviewBooking.guestEmail}
                  </div>
                  <div className="text-sm font-medium text-[#1C1A17] mt-0.5">
                    {preview.subject}
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <button
                    type="button"
                    disabled={sendingEmailId === emailPreviewBooking.id}
                    onClick={() => handleSendConfirmationEmail(emailPreviewBooking.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#2C3E35] text-[#FAF9F6] text-xs font-medium hover:bg-[#1F2D26] cursor-pointer disabled:opacity-60"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    Send Email Now
                  </button>
                  <button
                    type="button"
                    onClick={() => setEmailPreviewBooking(null)}
                    className="text-xs text-[#666158] hover:text-[#1C1A17] cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
              <iframe
                title="Host Email Preview"
                srcDoc={preview.html}
                className="w-full h-[500px] border-0 bg-[#FAF9F6]"
              />
            </div>
          </div>
        );
      })()}
    </section>
  );
}
