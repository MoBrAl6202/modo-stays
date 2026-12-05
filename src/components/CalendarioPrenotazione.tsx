import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarCheck2,
  ChevronLeft,
  ChevronRight,
  Mail,
  Send,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { localizeLocation } from '../CONTENUTI_ALLOGGI';
import { generaEmailConferma } from '../EMAIL_CONFERMA';
import { TRANSLATIONS } from '../i18n';
import type {
  AppLanguage,
  AvailabilityBlock,
  BookingRecord,
  PublicCommunityUser,
  Suite,
  SuiteLocation,
} from '../types';

interface CalendarioPrenotazioneProps {
  suite: Suite;
  location?: SuiteLocation;
  lang: AppLanguage;
  member: PublicCommunityUser | null;
  token: string | null;
  onAuthSuccess: (token: string, user: PublicCommunityUser) => void;
}

function toIsoDate(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

function getTodayIso(): string {
  const now = new Date();
  return toIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
}

function addMonthsToIso(iso: string, monthsToAdd: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + monthsToAdd, d));
  return dt.toISOString().slice(0, 10);
}

function countNights(checkIn: string, checkOut: string): number {
  const a = Date.parse(`${checkIn}T00:00:00Z`);
  const b = Date.parse(`${checkOut}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b) || b <= a) return 0;
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}

function formatReadableDate(iso: string, months: string[]): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return `${d} ${months[(m - 1) % 12]} ${y}`;
}

export function CalendarioPrenotazione({
  suite,
  location,
  lang,
  member,
  token,
  onAuthSuccess,
}: CalendarioPrenotazioneProps) {
  const t = TRANSLATIONS[lang];
  const todayIso = useMemo(() => getTodayIso(), []);
  const [viewYear, setViewYear] = useState<number>(() => new Date().getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(() => new Date().getMonth());

  const [blockedRanges, setBlockedRanges] = useState<AvailabilityBlock[]>([]);
  const [loadingAvail, setLoadingAvail] = useState(true);

  const [checkIn, setCheckIn] = useState<string>('');
  const [checkOut, setCheckOut] = useState<string>('');
  const [calendarHint, setCalendarHint] = useState<string>('');

  // Inline Member Account Gate (if not yet signed in)
  const [authMode, setAuthMode] = useState<'register' | 'login'>('register');
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authCity, setAuthCity] = useState('');
  const [authRole, setAuthRole] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState('');

  // Application Request Fields
  const [guestPhone, setGuestPhone] = useState('');
  const [guestsCount, setGuestsCount] = useState(1);
  const [stayPurpose, setStayPurpose] = useState(
    t.booking.purposeOptions[0] || 'Relocation / Work'
  );
  const [applicantBio, setApplicantBio] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [submittedRequest, setSubmittedRequest] = useState<BookingRecord | null>(null);
  const [emailStatus, setEmailStatus] = useState<{
    sent: boolean;
    hostNotified?: boolean;
    reason?: string;
    recipient?: string;
  } | null>(null);
  const [showEmailPreview, setShowEmailPreview] = useState(false);

  // Waitlist for Milan
  const [wlName, setWlName] = useState('');
  const [wlEmail, setWlEmail] = useState('');
  const [wlPeriod, setWlPeriod] = useState('');
  const [wlSubmitted, setWlSubmitted] = useState(false);

  useEffect(() => {
    setStayPurpose(t.booking.purposeOptions[0] || 'Relocation / Work');
  }, [lang, t.booking.purposeOptions]);

  const fetchAvailability = useCallback(async () => {
    setLoadingAvail(true);
    try {
      const res = await fetch(`/api/suites/${suite.id}/availability`);
      if (res.ok) {
        const data = (await res.json()) as { blockedRanges: AvailabilityBlock[] };
        setBlockedRanges(data.blockedRanges || []);
      }
    } finally {
      setLoadingAvail(false);
    }
  }, [suite.id]);

  useEffect(() => {
    fetchAvailability();
    setCheckIn('');
    setCheckOut('');
    setSubmittedRequest(null);
    setCalendarHint('');
    setWlSubmitted(false);
  }, [fetchAvailability]);

  const isDateOccupied = useCallback(
    (iso: string) =>
      blockedRanges.some((b) => iso >= b.checkIn && iso < b.checkOut),
    [blockedRanges]
  );

  const rangeHasOccupiedNight = useCallback(
    (startIso: string, endIso: string) =>
      blockedRanges.some((b) => b.checkIn < endIso && b.checkOut > startIso),
    [blockedRanges]
  );

  const handleDayClick = (iso: string) => {
    setCalendarHint('');
    setFormError('');
    if (iso < todayIso) return;

    if (!checkIn || (checkIn && checkOut)) {
      if (isDateOccupied(iso)) {
        setCalendarHint(t.booking.errOccupied);
        return;
      }
      setCheckIn(iso);
      setCheckOut('');
      return;
    }

    if (iso <= checkIn) {
      if (isDateOccupied(iso)) {
        setCalendarHint(t.booking.errOccupied);
        return;
      }
      setCheckIn(iso);
      setCheckOut('');
      return;
    }

    if (rangeHasOccupiedNight(checkIn, iso)) {
      setCalendarHint(t.booking.errOccupied);
      return;
    }

    const pickedNights = countNights(checkIn, iso);
    if (pickedNights < 28) {
      setCalendarHint(t.booking.errMinStay);
    }
    setCheckOut(iso);
  };

  const handleQuickDuration = (monthsToAdd: number) => {
    const start = checkIn || todayIso;
    if (!checkIn && !isDateOccupied(todayIso)) {
      setCheckIn(todayIso);
    }
    const candidateEnd = addMonthsToIso(start, monthsToAdd);
    if (rangeHasOccupiedNight(start, candidateEnd)) {
      setCalendarHint(t.booking.errOccupied);
      return;
    }
    setCalendarHint('');
    setFormError('');
    setCheckOut(candidateEnd);
  };

  const nights = useMemo(() => {
    if (!checkIn || !checkOut) return 0;
    return countNights(checkIn, checkOut);
  }, [checkIn, checkOut]);

  const monthlyRent = suite.monthlyRentBaseEur ?? 800;
  const billsAmount = suite.billsAmountEur ?? 100;
  const monthlyTotal = suite.monthlyPriceEur ?? monthlyRent + billsAmount;
  const depositTotal = monthlyTotal * Math.max(1, suite.depositMonths || 1);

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

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleInlineAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSubmitting(true);
    try {
      const endpoint = authMode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const body =
        authMode === 'register'
          ? {
              name: authName,
              email: authEmail,
              password: authPassword,
              city: authCity,
              roleLabel: authRole,
              preferredLanguage: lang,
            }
          : { email: authEmail, password: authPassword, preferredLanguage: lang };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as {
        token?: string;
        user?: PublicCommunityUser;
        error?: string;
      };
      if (!res.ok || !data.token || !data.user) {
        setAuthError(data.error || 'Authentication failed.');
        return;
      }
      onAuthSuccess(data.token, data.user);
      setAuthPassword('');
    } catch {
      setAuthError('Connection error.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!checkIn || !checkOut) {
      setFormError(t.booking.errSelectDates);
      return;
    }
    if (nights < 28) {
      setFormError(t.booking.errMinStay);
      return;
    }
    if (rangeHasOccupiedNight(checkIn, checkOut)) {
      setFormError(t.booking.errOccupied);
      return;
    }
    if (!member || !token) {
      setFormError(t.booking.errNeedAccount);
      return;
    }
    if (applicantBio.trim().length < 8) {
      setFormError(t.booking.errAboutYou);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/bookings/request', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          suiteId: suite.id,
          checkIn,
          checkOut,
          guestPhone,
          guestsCount,
          stayPurpose,
          applicantBio,
          preferredLanguage: lang,
        }),
      });
      const data = (await res.json()) as {
        booking?: BookingRecord;
        emailStatus?: {
          sent: boolean;
          hostNotified?: boolean;
          reason?: string;
          recipient?: string;
        };
        error?: string;
      };
      if (!res.ok || !data.booking) {
        setFormError(data.error || 'Unable to submit request.');
        return;
      }
      setSubmittedRequest(data.booking);
      setEmailStatus(data.emailStatus || null);
      setApplicantBio('');
    } catch {
      setFormError('Network error while submitting request.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleWaitlistSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!wlName.trim() || !wlEmail.includes('@')) {
      setFormError(t.booking.errNeedAccount);
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          locationId: suite.locationId,
          suiteId: suite.id,
          name: wlName,
          email: wlEmail,
          preferredPeriod: wlPeriod,
        }),
      });
      if (res.ok) {
        setWlSubmitted(true);
      } else {
        const d = (await res.json()) as { error?: string };
        setFormError(d.error || 'Unable to save.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (suite.status === 'development') {
    const locText = location ? localizeLocation(location, lang) : null;
    const cityLabel = locText?.city || 'Milan';
    const openingLabel =
      suite.openingDateTranslations?.[lang] ||
      suite.openingDateLabel ||
      locText?.openingEstimate ||
      'August 2027';

    return (
      <div className="border border-[#E6E2DA] bg-[#FFFFFF] p-7">
        <div className="text-xs text-[#9A7B4F] font-semibold mb-2">
          {openingLabel} · €{monthlyTotal} {t.booking.perMonth} ({t.suitesSection.billsIncluded})
        </div>
        <h3 className="font-serif text-2xl font-medium text-[#1C1A17]">
          {t.booking.waitlistTitle} {cityLabel}
        </h3>
        <p className="text-sm text-[#666158] mt-2 leading-relaxed">
          {t.booking.waitlistDesc}
        </p>

        {wlSubmitted ? (
          <div className="mt-6 p-5 bg-[#F3F1EC] border border-[#D8D3C8]">
            <p className="font-medium text-sm text-[#2C3E35]">
              {t.booking.waitlistDoneTitle} {cityLabel}
            </p>
            <p className="text-xs text-[#666158] mt-1">
              {t.booking.waitlistDoneDesc}{' '}
              <span className="font-medium">{wlEmail}</span>.
            </p>
          </div>
        ) : (
          <form onSubmit={handleWaitlistSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#4B4740] mb-1.5">
                {t.booking.fullName}
              </label>
              <input
                type="text"
                required
                value={wlName}
                onChange={(e) => setWlName(e.target.value)}
                placeholder="Lorenzo Conti"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#D8D3C8] focus:outline-none focus:border-[#2C3E35]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4B4740] mb-1.5">
                {t.booking.email}
              </label>
              <input
                type="email"
                required
                value={wlEmail}
                onChange={(e) => setWlEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#D8D3C8] focus:outline-none focus:border-[#2C3E35]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4B4740] mb-1.5">
                {t.booking.waitlistPeriod}
              </label>
              <input
                type="text"
                value={wlPeriod}
                onChange={(e) => setWlPeriod(e.target.value)}
                placeholder={openingLabel}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#D8D3C8] focus:outline-none focus:border-[#2C3E35]"
              />
            </div>
            {formError && <p className="text-xs text-[#B84A39]">{formError}</p>}
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 px-5 bg-[#2C3E35] text-[#FAF9F6] text-sm font-medium hover:bg-[#1F2D26] transition-colors cursor-pointer disabled:opacity-60"
            >
              {t.booking.waitlistCta}
            </button>
          </form>
        )}
      </div>
    );
  }

  return (
    <div className="border border-[#E6E2DA] bg-[#FFFFFF] p-6 sm:p-7">
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[#E6E2DA]">
        <div>
          <span className="font-serif text-3xl font-medium text-[#1C1A17] tabular-nums">
            €{monthlyTotal}
          </span>
          <span className="text-sm text-[#666158]"> {t.booking.perMonth}</span>
          <div className="text-xs text-[#2C3E35] font-medium mt-0.5">
            {t.booking.billsIncludedDetail} · + 1 month deposit (€{depositTotal})
          </div>
        </div>
        <span className="text-xs text-[#666158] font-medium">
          {t.booking.hostManagedCalendar}
        </span>
      </div>

      {submittedRequest && (
        <div className="mt-5 p-5 bg-[#E9EFEA] border border-[#C6D5CA] text-[#1C1A17]">
          <div className="flex items-start gap-3">
            <CalendarCheck2 className="w-5 h-5 text-[#2C3E35] shrink-0 mt-0.5" />
            <div className="flex-1">
              <h4 className="font-serif text-xl font-semibold text-[#1C1A17]">
                {t.booking.requestSentTitle}
              </h4>
              <p className="text-xs text-[#3D3A34] mt-1">
                {t.booking.requestSentRef}{' '}
                <span className="font-mono font-medium">{submittedRequest.id}</span>
              </p>
              <p className="text-sm text-[#1C1A17] mt-2">
                {formatReadableDate(submittedRequest.checkIn, t.months)} —{' '}
                {formatReadableDate(submittedRequest.checkOut, t.months)} ·{' '}
                <span className="font-semibold tabular-nums">
                  €{monthlyTotal} {t.booking.perMonth}
                </span>
              </p>
              <p className="text-xs text-[#4B4740] mt-2 leading-relaxed">
                {t.booking.requestSentBody}
              </p>
              <p className="text-[11px] text-[#2C3E35] mt-2 font-medium leading-relaxed">
                {t.booking.calendarNotBlockedNotice}
              </p>

              <div className="mt-3 pt-3 border-t border-[#C6D5CA] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <span className="text-xs flex items-center gap-1.5 text-[#2C3E35]">
                  <Mail className="w-3.5 h-3.5 shrink-0" />
                  {emailStatus?.sent
                    ? `${emailStatus.recipient}`
                    : submittedRequest.guestEmail}
                </span>
                <button
                  type="button"
                  onClick={() => setShowEmailPreview(true)}
                  className="text-xs font-semibold text-[#2C3E35] underline underline-offset-4 hover:text-[#1A2620] cursor-pointer whitespace-nowrap shrink-0 text-left"
                >
                  {t.booking.viewConfirmationEmail}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Availability Calendar (View Host-Controlled Blocks) */}
      <div className="mt-5">
        <div className="flex items-center justify-between mb-3">
          <button
            type="button"
            onClick={handlePrevMonth}
            aria-label={t.booking.prevMonth}
            className="p-2 border border-[#E6E2DA] hover:bg-[#F3F1EC] text-[#1C1A17] transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="font-serif text-lg font-medium text-[#1C1A17]">
            {t.months[viewMonth]} {viewYear}
          </span>
          <button
            type="button"
            onClick={handleNextMonth}
            aria-label={t.booking.nextMonth}
            className="p-2 border border-[#E6E2DA] hover:bg-[#F3F1EC] text-[#1C1A17] transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-[#666158] mb-1.5">
          {t.weekdays.map((w) => (
            <div key={w} className="py-1">
              {w}
            </div>
          ))}
        </div>

        {loadingAvail ? (
          <div className="h-52 flex items-center justify-center bg-[#FAF9F6] text-xs text-[#666158]">
            ...
          </div>
        ) : (
          <div className="grid grid-cols-7 gap-1">
            {calendarCells.map((cell, idx) => {
              if (!cell.day || !cell.iso) {
                return <div key={`empty-${idx}`} className="h-9" />;
              }
              const iso = cell.iso;
              const isPast = iso < todayIso;
              const occupied = isDateOccupied(iso);
              const isCheckIn = checkIn === iso;
              const isCheckOut = checkOut === iso;
              const isInRange =
                Boolean(checkIn && checkOut) && iso > checkIn && iso < checkOut;

              const canBeCheckoutOnly =
                Boolean(checkIn && !checkOut && iso > checkIn) &&
                !rangeHasOccupiedNight(checkIn, iso);

              const disabled = isPast || (occupied && !canBeCheckoutOnly);

              let cellStyle =
                'bg-[#FAF9F6] text-[#1C1A17] border-[#E6E2DA] hover:border-[#2C3E35]';
              if (isPast) {
                cellStyle =
                  'bg-[#F7F5F0] text-[#B8B1A3] border-transparent cursor-not-allowed';
              } else if (occupied && !canBeCheckoutOnly) {
                cellStyle =
                  'bg-[#EFECE6] text-[#8E877B] border-transparent line-through cursor-not-allowed';
              } else if (isCheckIn || isCheckOut) {
                cellStyle =
                  'bg-[#2C3E35] text-[#FAF9F6] border-[#2C3E35] font-semibold';
              } else if (isInRange) {
                cellStyle = 'bg-[#E9EFEA] text-[#1C1A17] border-[#C6D5CA]';
              }

              return (
                <button
                  key={iso}
                  type="button"
                  disabled={disabled}
                  onClick={() => handleDayClick(iso)}
                  className={`h-9 text-xs border transition-colors tabular-nums flex items-center justify-center ${cellStyle} ${
                    disabled ? '' : 'cursor-pointer'
                  }`}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-4 text-[11px] text-[#666158]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 border border-[#E6E2DA] bg-[#FAF9F6] inline-block" />
            {t.booking.available}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 bg-[#EFECE6] inline-block" />
            {t.booking.occupied}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 bg-[#2C3E35] inline-block" />
            {t.booking.selected}
          </span>
        </div>

        {/* Quick 1 / 2 / 3 month stay length helpers */}
        <div className="mt-3 pt-3 border-t border-[#E6E2DA] flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-[#666158]">{t.booking.quickDuration}</span>
          <div className="flex items-center gap-1.5">
            {[
              { label: t.booking.month1, m: 1 },
              { label: t.booking.months2, m: 2 },
              { label: t.booking.months3, m: 3 },
            ].map((opt) => (
              <button
                key={opt.m}
                type="button"
                onClick={() => handleQuickDuration(opt.m)}
                className="px-2.5 py-1 text-[11px] font-medium border border-[#D8D3C8] bg-[#FAF9F6] text-[#1C1A17] hover:border-[#2C3E35] cursor-pointer"
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {calendarHint && (
          <p className="mt-2.5 text-xs text-[#9A7B4F]">{calendarHint}</p>
        )}
      </div>

      {/* Selected Dates & Transparent Monthly Price Breakdown */}
      <div className="mt-4 p-4 bg-[#FAF9F6] border border-[#E6E2DA]">
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <span className="text-[#666158] block">{t.booking.checkIn}</span>
            <span className="font-medium text-[#1C1A17] mt-0.5 block">
              {checkIn ? formatReadableDate(checkIn, t.months) : t.booking.selectDate}
            </span>
          </div>
          <div>
            <span className="text-[#666158] block">{t.booking.checkOut}</span>
            <span className="font-medium text-[#1C1A17] mt-0.5 block">
              {checkOut ? formatReadableDate(checkOut, t.months) : t.booking.selectDate}
            </span>
          </div>
        </div>

        <div className="mt-3 pt-3 border-t border-[#E6E2DA] space-y-1.5 text-xs text-[#3D3A34] tabular-nums">
          <div className="flex justify-between">
            <span>{t.booking.summaryRent}</span>
            <span>€{monthlyRent}</span>
          </div>
          <div className="flex justify-between">
            <span>{t.booking.summaryBills}</span>
            <span>€{billsAmount}</span>
          </div>
          <div className="flex justify-between pt-1.5 border-t border-[#E6E2DA] font-semibold text-[#1C1A17]">
            <span>{t.booking.summaryMonthlyTotal}</span>
            <span>€{monthlyTotal}</span>
          </div>
          <div className="flex justify-between text-[#2C3E35]">
            <span>{t.booking.summaryDeposit}</span>
            <span className="font-medium">€{depositTotal}</span>
          </div>
          <p className="text-[11px] text-[#666158] pt-1">{t.booking.summaryNoTax}</p>
        </div>
      </div>

      {/* Account Gate OR Application Request Form */}
      {!member ? (
        <div className="mt-5 p-5 border border-[#D8D3C8] bg-[#FAF9F6] space-y-4">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#2C3E35]">
              <UserPlus className="w-4 h-4" />
              <span>{t.booking.accountRequiredTitle}</span>
            </div>
            <p className="text-xs text-[#666158] mt-1 leading-relaxed">
              {t.booking.accountRequiredDesc}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-1 p-1 bg-[#FFFFFF] border border-[#E6E2DA]">
            <button
              type="button"
              onClick={() => {
                setAuthMode('register');
                setAuthError('');
              }}
              className={`py-1.5 text-xs font-medium cursor-pointer ${
                authMode === 'register'
                  ? 'bg-[#2C3E35] text-[#FAF9F6]'
                  : 'text-[#666158] hover:text-[#1C1A17]'
              }`}
            >
              {t.booking.tabCreateAccount}
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setAuthError('');
              }}
              className={`py-1.5 text-xs font-medium cursor-pointer ${
                authMode === 'login'
                  ? 'bg-[#2C3E35] text-[#FAF9F6]'
                  : 'text-[#666158] hover:text-[#1C1A17]'
              }`}
            >
              {t.booking.tabLogin}
            </button>
          </div>

          <form onSubmit={handleInlineAuth} className="space-y-2.5">
            {authMode === 'register' && (
              <>
                <input
                  type="text"
                  required
                  value={authName}
                  onChange={(e) => setAuthName(e.target.value)}
                  placeholder={t.booking.fullName}
                  className="w-full px-3 py-2 text-xs bg-[#FFFFFF] border border-[#D8D3C8]"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={authCity}
                    onChange={(e) => setAuthCity(e.target.value)}
                    placeholder={t.booking.cityOrigin}
                    className="w-full px-3 py-2 text-xs bg-[#FFFFFF] border border-[#D8D3C8]"
                  />
                  <input
                    type="text"
                    value={authRole}
                    onChange={(e) => setAuthRole(e.target.value)}
                    placeholder={t.booking.roleLabel}
                    className="w-full px-3 py-2 text-xs bg-[#FFFFFF] border border-[#D8D3C8]"
                  />
                </div>
              </>
            )}
            <input
              type="email"
              required
              value={authEmail}
              onChange={(e) => setAuthEmail(e.target.value)}
              placeholder={t.booking.email}
              className="w-full px-3 py-2 text-xs bg-[#FFFFFF] border border-[#D8D3C8]"
            />
            <input
              type="password"
              required
              minLength={6}
              value={authPassword}
              onChange={(e) => setAuthPassword(e.target.value)}
              placeholder={t.booking.password}
              className="w-full px-3 py-2 text-xs bg-[#FFFFFF] border border-[#D8D3C8]"
            />
            {authError && <p className="text-xs text-[#B84A39]">{authError}</p>}
            <button
              type="submit"
              disabled={authSubmitting}
              className="w-full py-2.5 px-4 bg-[#2C3E35] text-[#FAF9F6] text-xs font-medium hover:bg-[#1F2D26] cursor-pointer disabled:opacity-60"
            >
              {authMode === 'register'
                ? t.booking.tabCreateAccount
                : t.booking.tabLogin}
            </button>
          </form>
        </div>
      ) : (
        <form onSubmit={handleRequestSubmit} className="mt-5 space-y-3.5">
          <div className="p-3 bg-[#E9EFEA] border border-[#C6D5CA] flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-[#1F2D26]">
              <UserCheck className="w-4 h-4 text-[#2C3E35] shrink-0" />
              <span>
                <strong>{member.name}</strong> · {member.email}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#4B4740] mb-1">
                {t.booking.phone}
              </label>
              <input
                type="tel"
                value={guestPhone}
                onChange={(e) => setGuestPhone(e.target.value)}
                placeholder="+33 / +39 ..."
                className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D8D3C8] focus:outline-none focus:border-[#2C3E35]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4B4740] mb-1">
                {t.booking.guestsCount} (max {suite.maxGuests})
              </label>
              <select
                value={guestsCount}
                onChange={(e) => setGuestsCount(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D8D3C8] focus:outline-none focus:border-[#2C3E35]"
              >
                {Array.from({ length: suite.maxGuests }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4B4740] mb-1">
              {t.booking.purposeLabel}
            </label>
            <select
              value={stayPurpose}
              onChange={(e) => setStayPurpose(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D8D3C8] focus:outline-none focus:border-[#2C3E35]"
            >
              {t.booking.purposeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4B4740] mb-1">
              {t.booking.aboutYouLabel}
            </label>
            <textarea
              rows={3}
              required
              value={applicantBio}
              onChange={(e) => setApplicantBio(e.target.value)}
              placeholder={t.booking.aboutYouPlaceholder}
              className="w-full px-3 py-2 text-xs bg-[#FAF9F6] border border-[#D8D3C8] focus:outline-none focus:border-[#2C3E35]"
            />
          </div>

          {formError && <p className="text-xs text-[#B84A39]">{formError}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 px-5 bg-[#2C3E35] text-[#FAF9F6] text-sm font-medium hover:bg-[#1F2D26] transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <Send className="w-4 h-4" />
            {submitting ? t.booking.submitting : t.booking.submitRequest}
          </button>

          <p className="text-[11px] text-[#666158] text-center leading-relaxed">
            {t.booking.calendarNotBlockedNotice}
          </p>
        </form>
      )}

      {showEmailPreview && submittedRequest && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#D8D3C8] max-w-2xl w-full shadow-xl flex flex-col max-h-[90vh]">
            <div className="p-4 border-b border-[#E6E2DA] flex items-center justify-between gap-4">
              <div>
                <div className="text-[11px] font-mono text-[#666158]">
                  src/EMAIL_CONFERMA.ts ({lang.toUpperCase()})
                </div>
                <div className="text-sm font-medium text-[#1C1A17]">
                  {
                    generaEmailConferma({
                      booking: submittedRequest,
                      suite,
                      location,
                      lang,
                    }).subject
                  }
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowEmailPreview(false)}
                className="p-1.5 text-[#666158] hover:text-[#1C1A17] cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <iframe
              title="Email Preview"
              srcDoc={
                generaEmailConferma({
                  booking: submittedRequest,
                  suite,
                  location,
                  lang,
                }).html
              }
              className="w-full h-[520px] border-0 bg-[#FAF9F6]"
            />
          </div>
        </div>
      )}
    </div>
  );
}
